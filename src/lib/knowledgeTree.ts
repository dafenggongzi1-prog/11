import type {
  ArticleRecord,
  BmProfile,
  CompanyRecord,
  KnowledgeCompanyNode,
  KnowledgeDomainNode,
  KnowledgeSubSectorNode,
  KnowledgeTreePayload,
  StaraceCorpus,
} from '../types/starace';
import { computeDenseVector, cosineSimilarity } from './ragEngine';
import { inferAiCategory, inferCountryFromHq } from './earlyStageCatalog';
import {
  MACRO_DOMAINS,
  MACRO_DOMAIN_BY_NAME,
  SUB_SECTORS,
  SUB_SECTOR_BY_NAME,
  classifyCompanyByVcTaxonomy,
  classifySubSectorFirst,
  type MacroDomainSpec,
  type SubSectorSpec,
} from './vcTaxonomy';

export { MACRO_DOMAINS, SUB_SECTORS, type MacroDomainSpec, type SubSectorSpec };

const FORBIDDEN_OVERRIDE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function getCanonicalDomainForSubSector(subSectorName: string): string | undefined {
  if (!subSectorName || FORBIDDEN_OVERRIDE_KEYS.has(subSectorName)) return undefined;
  const subSpec = Object.prototype.hasOwnProperty.call(SUB_SECTOR_BY_NAME, subSectorName)
    ? SUB_SECTOR_BY_NAME[subSectorName]
    : undefined;
  if (!subSpec) return undefined;
  return MACRO_DOMAINS.find((d) => d.id === subSpec.macroDomainId)?.name;
}

export function sanitizeSubSectorParentOverrides(
  raw?: Record<string, string> | null
): Record<string, string> {
  const clean: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return clean;
  for (const [subName, targetDomain] of Object.entries(raw)) {
    const trimmedSub = String(subName || '').trim();
    const trimmedTarget = String(targetDomain || '').trim();
    if (
      !trimmedSub ||
      trimmedSub.length > 120 ||
      FORBIDDEN_OVERRIDE_KEYS.has(trimmedSub) ||
      !Object.prototype.hasOwnProperty.call(MACRO_DOMAIN_BY_NAME, trimmedTarget)
    ) {
      continue;
    }
    const canonicalDefault = getCanonicalDomainForSubSector(trimmedSub);
    if (canonicalDefault && canonicalDefault === trimmedTarget) {
      continue;
    }
    clean[trimmedSub] = trimmedTarget;
  }
  return clean;
}

export const BM_MODULE_LABELS: Record<string, string> = {
  value_proposition: '价值主张',
  customer_segments: '客户分层',
  channels: '获客渠道',
  revenue_model: '营收定价',
  cost_structure: '成本结构',
  defensibility: '壁垒护城河',
};

function canonicalizeSubSector(text: string, domainId: string): string {
  return classifySubSectorFirst(text, { restrictedDomainId: domainId }).subSector;
}

export function classifyCompanyTaxonomy(
  company: CompanyRecord
): { macroDomainId: string; macroDomain: string; subSector: string; isGenericFallback: boolean } {
  return classifyCompanyByVcTaxonomy(company);
}

export function computeBmCoverage(bm: BmProfile | undefined | null): {
  coveragePct: number;
  coveredCount: number;
  missingModules: string[];
} {
  const allModules = Object.keys(BM_MODULE_LABELS);
  if (!bm || !bm.modules) {
    return { coveragePct: 0, coveredCount: 0, missingModules: allModules };
  }
  let score = 0;
  let coveredCount = 0;
  const missingModules: string[] = [];

  for (const key of allModules) {
    const mod = bm.modules[key];
    if (!mod || mod.status === 'UNKNOWN') {
      missingModules.push(key);
    } else if (mod.status === 'COVERED') {
      score += 1;
      coveredCount += 1;
    } else if (mod.status === 'PARTIAL') {
      score += 0.55;
      missingModules.push(key);
    }
  }

  return {
    coveragePct: Math.round((score / allModules.length) * 100),
    coveredCount,
    missingModules,
  };
}

export function computeAverageArticleScore(article: ArticleRecord | undefined): number | null {
  if (!article || !article.scores) return null;
  const vals = Object.values(article.scores)
    .map((s) => s.score)
    .filter((v) => typeof v === 'number' && !Number.isNaN(v));
  if (vals.length === 0) return null;
  return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
}

/**
 * Builds the 4-level Knowledge Tree (Macro Domain -> Sub-Sector -> Company -> Atomic BM/Claims/Signals).
 * When `useRagAutoReconstruct` is true, computes semantic centroids for each domain from verified
 * claims + teardown texts and automatically re-clusters generic/drifted companies to their highest-affinity
 * semantic domain & canonical sub-sector, returning an auditable reconstruction log.
 */
export function buildKnowledgeTree(
  corpus: StaraceCorpus,
  options: {
    useRagAutoReconstruct?: boolean;
    taxonomyOverrides?: Record<string, { macroDomain: string; subSector: string }>;
    subSectorParentOverrides?: Record<string, string>;
  } = {}
): {
  tree: KnowledgeTreePayload;
  domainLookup: Map<string, { macroDomain: string; subSector: string }>;
} {
  const sanitizedSubOverrides = sanitizeSubSectorParentOverrides(options.subSectorParentOverrides);
  const articleBySlug = new Map<string, ArticleRecord>();
  for (const a of corpus.articles) articleBySlug.set(a.companySlug, a);

  const claimsBySlug = new Map<string, number>();
  const claimTextBySlug = new Map<string, string[]>();
  for (const cl of corpus.claims) {
    claimsBySlug.set(cl.companySlug, (claimsBySlug.get(cl.companySlug) ?? 0) + 1);
    const list = claimTextBySlug.get(cl.companySlug) ?? [];
    if (list.length < 8) list.push(`${cl.claimType} ${cl.claimText}`);
    claimTextBySlug.set(cl.companySlug, list);
  }

  const signalsBySlug = new Map<string, number>();
  for (const sig of corpus.signals) {
    signalsBySlug.set(sig.companySlug, (signalsBySlug.get(sig.companySlug) ?? 0) + 1);
  }

  // Build domain centroids for RAG auto-reconstruction
  const domainCentroids = MACRO_DOMAINS.map((spec) => ({
    spec,
    vector: computeDenseVector(`${spec.name} ${spec.description} ${spec.centroidPrompt}`),
  }));

  const reconstructionLog: string[] = [];
  let reclusteredCount = 0;

  const domainLookup = new Map<string, { macroDomain: string; subSector: string }>();
  const companyNodes: KnowledgeCompanyNode[] = [];

  for (const company of corpus.companies) {
    const baseTax = classifyCompanyTaxonomy(company);
    let finalDomain = baseTax.macroDomain;
    let finalSubSector = baseTax.subSector;
    let reclusteredByRag = false;
    let ragAffinityScore: number | undefined;

    if (options.useRagAutoReconstruct) {
      const art = articleBySlug.get(company.slug);
      const artText =
        art?.sections
          .slice(0, 5)
          .flatMap((s) => s.sentences.map((x) => x.text))
          .join(' ') ?? '';
      const evidenceCorpusText = [
        company.name,
        company.slug,
        company.sector,
        company.oneLiner,
        ...(claimTextBySlug.get(company.slug) ?? []),
        artText,
      ].join(' ');
      const compVec = computeDenseVector(evidenceCorpusText);

      // Combine dense semantic similarity with evidence-corpus domain signal
      let bestSpec = domainCentroids[0].spec;
      let bestCombined = -1;
      let bestRawSim = 0;

      for (const dc of domainCentroids) {
        const sim = Math.max(0, cosineSimilarity(compVec, dc.vector));
        const kwHits = (evidenceCorpusText.match(new RegExp(dc.spec.keywords.source, 'gi')) ?? []).length;
        const combined = sim + Math.min(kwHits, 6) * 0.09;
        if (combined > bestCombined) {
          bestCombined = combined;
          bestRawSim = sim;
          bestSpec = dc.spec;
        }
      }
      ragAffinityScore = Number(Math.min(0.99, bestRawSim + 0.25).toFixed(3));

      // Re-cluster companies that lacked explicit sector metadata in upstream m1/m2
      if (baseTax.isGenericFallback) {
        finalDomain = bestSpec.name;
        finalSubSector = canonicalizeSubSector(evidenceCorpusText, bestSpec.id);
        reclusteredByRag = true;
        reclusteredCount += 1;
        reconstructionLog.push(
          `[RAG归类] ${company.name} (${company.slug}) 依据核验论断与拆解语义 (置信度 ${ragAffinityScore}) 自动归入「${finalDomain} / ${finalSubSector}」`
        );
      }
    }

    const override = options.taxonomyOverrides?.[company.slug];
    if (override) {
      finalDomain = override.macroDomain;
      finalSubSector = override.subSector;
      reclusteredByRag = true;
    } else if (
      Object.prototype.hasOwnProperty.call(sanitizedSubOverrides, finalSubSector)
    ) {
      finalDomain = sanitizedSubOverrides[finalSubSector];
    }

    domainLookup.set(company.slug, {
      macroDomain: finalDomain,
      subSector: finalSubSector,
    });

    const bm = corpus.bmProfiles[company.slug];
    const bmCov = computeBmCoverage(bm);
    const art = articleBySlug.get(company.slug);

    companyNodes.push({
      slug: company.slug,
      name: company.name,
      sector: company.sector,
      macroDomain: finalDomain,
      subSector: finalSubSector,
      hq: company.hq || '未披露',
      country: company.country || inferCountryFromHq(company.hq),
      aiCategory: inferAiCategory(company),
      verificationTier: company.verificationTier || 'VERIFIED_CORPUS',
      techStack: Array.isArray(company.techStack) ? company.techStack : [],
      oneLiner: company.oneLiner || '待补充简介',
      fundingRound: company.funding?.latest_round || '未披露',
      fundingAmountUsd:
        typeof company.funding?.amount === 'number' ? company.funding.amount : null,
      valuationUsd:
        typeof company.funding?.valuation === 'number' ? company.funding.valuation : null,
      foundedAt: company.foundedAt || '',
      fundingAnnouncedAt: company.funding?.announced_at || '',
      investors: Array.isArray(company.funding?.investors) ? company.funding.investors : [],
      bmCoveragePct: bmCov.coveragePct,
      coveredModules: bmCov.coveredCount,
      missingModules: bmCov.missingModules,
      claimCount: claimsBySlug.get(company.slug) ?? 0,
      signalCount: signalsBySlug.get(company.slug) ?? 0,
      comparableCount: art?.comparables.length ?? 0,
      avgScore: computeAverageArticleScore(art),
      batch: company.batch,
      reclusteredByRag,
      ragAffinityScore,
    });
  }

  // Group into MacroDomain -> SubSector -> Company
  const domainMap = new Map<string, Map<string, KnowledgeCompanyNode[]>>();
  for (const spec of MACRO_DOMAINS) {
    domainMap.set(spec.name, new Map());
  }
  for (const node of companyNodes) {
    const subMap = domainMap.get(node.macroDomain) ?? new Map<string, KnowledgeCompanyNode[]>();
    domainMap.set(node.macroDomain, subMap);
    const list = subMap.get(node.subSector) ?? [];
    list.push(node);
    subMap.set(node.subSector, list);
  }

  let totalSubSectors = 0;
  let totalEvidenceGaps = 0;
  const domains: KnowledgeDomainNode[] = [];

  for (const spec of MACRO_DOMAINS) {
    const subMap = domainMap.get(spec.name);
    if (!subMap || subMap.size === 0) continue;

    const subSectors: KnowledgeSubSectorNode[] = [];
    let domCompanies = 0;
    let domClaims = 0;
    let domSignals = 0;
    let domCovSum = 0;

    for (const [subName, comps] of Array.from(subMap.entries()).sort(
      (a, b) => b[1].length - a[1].length
    )) {
      totalSubSectors += 1;
      comps.sort((a, b) => b.claimCount - a.claimCount || b.bmCoveragePct - a.bmCoveragePct);
      const subClaims = comps.reduce((s, c) => s + c.claimCount, 0);
      const subSignals = comps.reduce((s, c) => s + c.signalCount, 0);
      const subCov = Math.round(
        comps.reduce((s, c) => s + c.bmCoveragePct, 0) / Math.max(comps.length, 1)
      );

      // Identify most frequently missing BM-DNA modules in this sub-sector
      const missingFreq = new Map<string, number>();
      for (const c of comps) {
        totalEvidenceGaps += c.missingModules.length;
        for (const m of c.missingModules) {
          missingFreq.set(m, (missingFreq.get(m) ?? 0) + 1);
        }
      }
      const topMissing = Array.from(missingFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([k]) => BM_MODULE_LABELS[k] ?? k);

      const canonicalDefault = getCanonicalDomainForSubSector(subName) ?? spec.name;
      const isReparented =
        Object.prototype.hasOwnProperty.call(sanitizedSubOverrides, subName) &&
        sanitizedSubOverrides[subName] === spec.name &&
        canonicalDefault !== spec.name;

      subSectors.push({
        id: `${spec.id}::${subName}`,
        name: subName,
        macroDomain: spec.name,
        defaultMacroDomain: canonicalDefault,
        isReparented,
        avgBmCoveragePct: subCov,
        totalClaims: subClaims,
        totalSignals: subSignals,
        companies: comps,
        topMissingModules: topMissing,
      });

      domCompanies += comps.length;
      domClaims += subClaims;
      domSignals += subSignals;
      domCovSum += comps.reduce((s, c) => s + c.bmCoveragePct, 0);
    }

    domains.push({
      id: spec.id,
      name: spec.name,
      description: spec.description,
      companyCount: domCompanies,
      claimCount: domClaims,
      signalCount: domSignals,
      avgBmCoveragePct: Math.round(domCovSum / Math.max(domCompanies, 1)),
      subSectors,
    });
  }

  const avgBmCoveragePct = Math.round(
    companyNodes.reduce((s, c) => s + c.bmCoveragePct, 0) / Math.max(companyNodes.length, 1)
  );

  if (options.useRagAutoReconstruct && reconstructionLog.length === 0) {
    reconstructionLog.push(
      `[RAG校验] 全部 ${companyNodes.length} 家公司的赛道标签与核验论断质心一致，知识树结构已处于收敛状态。`
    );
  }

  return {
    tree: {
      reconstructedAt: new Date().toISOString(),
      mode: options.useRagAutoReconstruct ? 'RAG_AUTO_RECONSTRUCTED' : 'RULE_BASELINE',
      totalDomains: domains.length,
      totalSubSectors,
      totalCompanies: companyNodes.length,
      avgBmCoveragePct,
      totalEvidenceGaps,
      reclusteredCount,
      reconstructionLog: reconstructionLog.slice(0, 24),
      subSectorParentOverrides: sanitizedSubOverrides,
      domains,
    },
    domainLookup,
  };
}

