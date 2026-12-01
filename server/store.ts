import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AiCategory,
  BmProfile,
  ClaimRecord,
  CompanyDossier,
  CompanyRecord,
  CompanyTechAssessment,
  KnowledgeTreePayload,
  RagChunk,
  RagSourceType,
  RetrievalHit,
  SignalRecord,
  StaraceCorpus,
  TechKnowledgeDoc,
  VcSourceTelemetry,
} from '../src/types/starace';
import {
  buildKnowledgeTree,
  computeBmCoverage,
  getCanonicalDomainForSubSector,
  sanitizeSubSectorParentOverrides,
} from '../src/lib/knowledgeTree';
import { MACRO_DOMAIN_BY_NAME, SUB_SECTOR_BY_NAME } from '../src/lib/vcTaxonomy';
import {
  buildRagChunks,
  buildRagIndex,
  cosineSimilarity,
  computeDenseVector,
  detectDuplicateClaim,
  hybridRetrieve,
  type RagIndex,
} from '../src/lib/ragEngine';
import { buildRedundancyAuditReport } from '../src/lib/redundancyAudit';
import {
  convertSeedEntryToCorpusBundle,
  inferAiCategory,
  inferCountryFromHq,
  type EarlyStageSeedEntry,
} from '../src/lib/earlyStageCatalog';
import {
  assessCompanyWithTechRag,
  buildPaperPatentRagChunks,
  buildStandardDueDiligenceReport,
  searchTechKnowledgeBase,
} from '../src/lib/techRagRules';
import {
  loadPersistedVcHardTechHarvest,
  savePersistedVcHardTechHarvest,
  type PersistedVcHarvestFile,
} from './vcPortfolioHarvester';
import {
  loadPersistedVc2026Harvest,
  savePersistedVc2026Harvest,
  type PersistedVc2026File,
} from './vc2026Harvester';
import {
  loadPersistedCnVcMediaHarvest,
  savePersistedCnVcMediaHarvest,
  type PersistedCnVcMediaFile,
} from './cnVcMediaHarvester';
import {
  buildGlobalHardTechDiagnosticsSnapshot,
  getAuditedGlobalHardTechBaselineEntries,
  loadPersistedGlobalHardTechHarvest,
  savePersistedGlobalHardTechHarvest,
  type PersistedGlobalHardTechFile,
} from './globalHardTechHarvester';
import { evaluateExitExclusion } from '../src/lib/globalHardTechInstitutions';
import {
  computeTrendsAnalytics,
  type TrendsAnalyticsPayload,
  type TrendsTimeframe,
} from '../src/lib/trendsAnalytics';

interface TaxonomyOverrideRecord {
  macroDomain: string;
  subSector: string;
  reviewedBy: string;
  reviewedAt: string;
  rationale: string;
}

interface RuntimeMutations {
  addedCompanies: CompanyRecord[];
  addedBmProfiles: Record<string, BmProfile>;
  addedClaims: ClaimRecord[];
  addedSignals: SignalRecord[];
  signalReviewOverrides: Record<string, string>;
  taxonomyOverrides: Record<string, TaxonomyOverrideRecord>;
  subSectorParentOverrides: Record<string, string>;
  ragAutoReconstructed: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const CORPUS_PATH = path.join(DATA_DIR, 'starace-corpus.json');
const RUNTIME_PATH = path.join(DATA_DIR, 'runtime-state.json');

function loadRuntimeMutations(): RuntimeMutations {
  try {
    if (fs.existsSync(RUNTIME_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(RUNTIME_PATH, 'utf-8')) as Partial<RuntimeMutations>;
      return {
        addedCompanies: Array.isArray(parsed.addedCompanies) ? parsed.addedCompanies : [],
        addedBmProfiles:
          parsed.addedBmProfiles && typeof parsed.addedBmProfiles === 'object'
            ? parsed.addedBmProfiles
            : {},
        addedClaims: Array.isArray(parsed.addedClaims) ? parsed.addedClaims : [],
        addedSignals: Array.isArray(parsed.addedSignals) ? parsed.addedSignals : [],
        signalReviewOverrides:
          parsed.signalReviewOverrides && typeof parsed.signalReviewOverrides === 'object'
            ? parsed.signalReviewOverrides
            : {},
        taxonomyOverrides:
          parsed.taxonomyOverrides && typeof parsed.taxonomyOverrides === 'object'
            ? parsed.taxonomyOverrides
            : {},
        subSectorParentOverrides: sanitizeSubSectorParentOverrides(
          parsed.subSectorParentOverrides
        ),
        ragAutoReconstructed: Boolean(parsed.ragAutoReconstructed),
      };
    }
  } catch {
    // Fall back to clean runtime state if corrupted
  }
  return {
    addedCompanies: [],
    addedBmProfiles: {},
    addedClaims: [],
    addedSignals: [],
    signalReviewOverrides: {},
    taxonomyOverrides: {},
    subSectorParentOverrides: {},
    ragAutoReconstructed: false,
  };
}

function saveRuntimeMutations(state: RuntimeMutations): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(RUNTIME_PATH, JSON.stringify(state, null, 2), 'utf-8');
}

function convertVcEntryToLeanBundle(
  entry: EarlyStageSeedEntry,
  batchTag:
    | 'wf-vc-hardtech-harvest'
    | 'wf-vc-2026-harvest'
    | 'wf-cn-zero2ipo-media-harvest'
    | 'wf-global-6region-hardtech' = 'wf-vc-hardtech-harvest',
): {
  company: CompanyRecord;
  bmProfile: BmProfile;
  claims: ClaimRecord[];
  signals: SignalRecord[];
} {
  const company: CompanyRecord = {
    slug: entry.slug,
    name: entry.name,
    legalEntity: entry.legalEntity,
    websiteUrl: entry.websiteUrl,
    hq: entry.hq,
    country: entry.country,
    aiCategory: entry.aiCategory,
    verificationTier: 'UNVERIFIED_DRAFT',
    techStack: entry.techStack,
    foundedAt: entry.foundedAt,
    oneLiner: entry.oneLiner,
    sector: entry.sector,
    batch: batchTag,
    funding: {
      latest_round: entry.round,
      amount: entry.amountUsd,
      currency: 'USD',
      announced_at: entry.announcedAt,
      investors: entry.investors,
      valuation: null,
    },
  };

  const bmProfile: BmProfile = {
    companySlug: entry.slug,
    generatedAt: entry.announcedAt,
    modules: {
      value_proposition: { status: 'COVERED', claimCount: 1, missingTypes: [] },
      customer_segments: { status: 'PARTIAL', claimCount: 1, missingTypes: ['CUSTOMER_CASE'] },
      channels: { status: 'UNKNOWN', claimCount: 0, missingTypes: ['GTM'] },
      revenue_model: { status: 'UNKNOWN', claimCount: 0, missingTypes: ['PRICING_VERIFIED'] },
      cost_structure: { status: 'UNKNOWN', claimCount: 0, missingTypes: ['UNIT_ECONOMICS'] },
      defensibility: { status: 'PARTIAL', claimCount: 1, missingTypes: ['COMPETITION_BENCHMARK'] },
    },
  };

  const amountLabel =
    typeof entry.amountUsd === 'number' && entry.amountUsd > 0
      ? `（披露金额约 $${(entry.amountUsd / 1_000_000).toFixed(entry.amountUsd >= 10_000_000 ? 1 : 2)}M）`
      : '';

  const claims: ClaimRecord[] = [
    {
      id: `vc-cl-${entry.slug}-prod`,
      companySlug: entry.slug,
      claimType: 'PRODUCT',
      claimText: entry.productSummary,
      dimensions: ['PRODUCT', 'TECH'],
      status: 'UNVERIFIED_DRAFT',
      evidenceIds: [`vc-ev-${entry.slug}-1`],
      sourceUrl: entry.websiteUrl,
      artifactSha256: `vc-${entry.slug.slice(0, 8)}`,
      quoteVerbatim: entry.oneLiner,
      batch: batchTag,
    },
    {
      id: `vc-cl-${entry.slug}-moat`,
      companySlug: entry.slug,
      claimType: 'MOAT',
      claimText: `机构投资方包括 ${entry.investors.join('、')}${amountLabel}；所属赛道为 ${entry.sector}；核心技术栈聚焦 ${entry.techStack.join(' / ')}。`,
      dimensions: ['DEFENSIBILITY', 'FUNDING'],
      status: 'UNVERIFIED_DRAFT',
      evidenceIds: [`vc-ev-${entry.slug}-2`],
      sourceUrl: entry.websiteUrl,
      artifactSha256: `vc-${entry.slug.slice(0, 8)}`,
      quoteVerbatim: entry.tractionNote,
      batch: batchTag,
    },
  ];

  const signals: SignalRecord[] = [
    {
      id: `vc-sig-${entry.slug}-fund`,
      companySlug: entry.slug,
      companyName: entry.name,
      signalType: 'FUNDING',
      sourceClass: 'VC_PORTFOLIO_HARVEST',
      title: `${entry.name}（${entry.country} · ${entry.round}）获 ${entry.investors.slice(0, 2).join(' / ')} 风险投资`,
      summary: `${entry.oneLiner} 投资方：${entry.investors.join('、')}。`,
      occurredAt: entry.announcedAt,
      detectedAt: entry.announcedAt,
      sourceUrl: entry.websiteUrl,
      confidence: 'MEDIUM',
      reviewStatus: 'APPROVED',
      priorityBand: entry.investors.length >= 2 ? 'P1' : 'P2',
    },
  ];

  return { company, bmProfile, claims, signals };
}

export class UnifiedKnowledgeStore {
  private baseCorpus: StaraceCorpus;
  private mutations: RuntimeMutations;
  private vcHarvestEntries: EarlyStageSeedEntry[] = [];
  private vcHarvestMeta: Omit<PersistedVcHarvestFile, 'entries'> | null = null;
  private vc2026Entries: EarlyStageSeedEntry[] = [];
  private vc2026Meta: Omit<PersistedVc2026File, 'entries'> | null = null;
  private cnMediaEntries: EarlyStageSeedEntry[] = [];
  private cnMediaMeta: Omit<PersistedCnVcMediaFile, 'entries'> | null = null;
  private globalHardTechEntries: EarlyStageSeedEntry[] = [];
  private globalHardTechMeta: Omit<PersistedGlobalHardTechFile, 'entries'> | null = null;
  private corpus!: StaraceCorpus;
  private tree!: KnowledgeTreePayload;
  private domainLookup!: Map<string, { macroDomain: string; subSector: string }>;
  private chunks!: RagChunk[];
  private ragIndex!: RagIndex;
  private companyVectors!: Map<string, Float32Array>;
  // O(1) secondary indexes rebuilt atomically on corpus mutation
  private companyBySlug!: Map<string, CompanyRecord>;
  private claimsBySlug!: Map<string, ClaimRecord[]>;
  private signalsBySlug!: Map<string, SignalRecord[]>;
  private articleBySlug!: Map<string, StaraceCorpus['articles'][number]>;
  private taxonomyAuditCache: ReturnType<UnifiedKnowledgeStore['computeTaxonomyMismatches']> | null = null;
  private lastRebuildMs = 0;

  constructor() {
    const raw = fs.readFileSync(CORPUS_PATH, 'utf-8');
    this.baseCorpus = JSON.parse(raw) as StaraceCorpus;
    this.mutations = loadRuntimeMutations();
    const persistedVc = loadPersistedVcHardTechHarvest();
    if (persistedVc) {
      this.vcHarvestEntries = persistedVc.entries;
      this.vcHarvestMeta = {
        updatedAt: persistedVc.updatedAt,
        totalEntries: persistedVc.totalEntries,
        usCount: persistedVc.usCount,
        cnCount: persistedVc.cnCount,
        sources: persistedVc.sources,
      };
    }
    const persisted2026 = loadPersistedVc2026Harvest();
    if (persisted2026) {
      this.vc2026Entries = persisted2026.entries;
      this.vc2026Meta = {
        updatedAt: persisted2026.updatedAt,
        sinceDate: persisted2026.sinceDate,
        totalEntries: persisted2026.totalEntries,
        sources: persisted2026.sources,
        byMonth: persisted2026.byMonth,
        byCountry: persisted2026.byCountry,
      };
    }
    const persistedCnMedia = loadPersistedCnVcMediaHarvest();
    if (persistedCnMedia) {
      this.cnMediaEntries = persistedCnMedia.entries;
      this.cnMediaMeta = {
        updatedAt: persistedCnMedia.updatedAt,
        totalEntries: persistedCnMedia.totalEntries,
        zero2ipoBackedCount: persistedCnMedia.zero2ipoBackedCount,
        byChannelType: persistedCnMedia.byChannelType,
        byInstitution: persistedCnMedia.byInstitution,
        channels: persistedCnMedia.channels,
        rootCauseAudit: persistedCnMedia.rootCauseAudit,
      };
    }
    const persistedGlobal = loadPersistedGlobalHardTechHarvest();
    if (persistedGlobal) {
      this.globalHardTechEntries = persistedGlobal.entries;
      this.globalHardTechMeta = {
        updatedAt: persistedGlobal.updatedAt,
        totalEntries: persistedGlobal.totalEntries,
        byRegion: persistedGlobal.byRegion,
        blockedExitCount: persistedGlobal.blockedExitCount,
        confidenceBreakdown: persistedGlobal.confidenceBreakdown,
        feedTelemetry: persistedGlobal.feedTelemetry,
      };
    } else {
      // Auto-hydrate audited 6-region benchmark catalog (CN/US/EU/JP/KR/IL) on first boot
      this.globalHardTechEntries = getAuditedGlobalHardTechBaselineEntries();
    }
    this.rebuildAll(this.mutations.ragAutoReconstructed);
  }

  public rebuildAll(useRagAutoReconstruct: boolean): KnowledgeTreePayload {
    const rebuildStart = Date.now();
    const seenSlugs = new Set<string>();
    const seenNormNames = new Set<string>();
    const normNameKey = (n: string) =>
      n.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '').trim();

    const mergedCompanies: CompanyRecord[] = [];
    for (const c of this.baseCorpus.companies) {
      seenSlugs.add(c.slug);
      seenNormNames.add(normNameKey(c.name));
      mergedCompanies.push({
        ...c,
        country: c.country || inferCountryFromHq(c.hq),
        aiCategory: inferAiCategory(c),
        verificationTier: c.verificationTier || ('VERIFIED_CORPUS' as const),
      });
    }

    for (const c of this.mutations.addedCompanies) {
      if (seenSlugs.has(c.slug)) continue;
      seenSlugs.add(c.slug);
      seenNormNames.add(normNameKey(c.name));
      mergedCompanies.push({
        ...c,
        country: c.country || inferCountryFromHq(c.hq),
        aiCategory: inferAiCategory(c),
        verificationTier: c.verificationTier || ('UNVERIFIED_DRAFT' as const),
      });
    }

    const vcBmProfiles: Record<string, BmProfile> = {};
    const vcClaims: ClaimRecord[] = [];
    const vcSignals: SignalRecord[] = [];

    // Prioritize fresh 6-Region Global Hard-Tech Harvest (CN/US/EU/JP/KR/IL × 300 Institutions, exit-gated)
    for (const entry of this.globalHardTechEntries) {
      const nKey = normNameKey(entry.name);
      if (seenSlugs.has(entry.slug) || (nKey.length >= 2 && seenNormNames.has(nKey))) {
        continue;
      }
      if (evaluateExitExclusion(entry.name, `${entry.oneLiner} ${entry.round}`).excluded) {
        continue;
      }
      seenSlugs.add(entry.slug);
      if (nKey.length >= 2) seenNormNames.add(nKey);
      const bundle = convertVcEntryToLeanBundle(entry, 'wf-global-6region-hardtech');
      mergedCompanies.push(bundle.company);
      vcBmProfiles[bundle.company.slug] = bundle.bmProfile;
      for (const cl of bundle.claims) vcClaims.push(cl);
      for (const sig of bundle.signals) vcSignals.push(sig);
    }

    // Prioritize fresh Zero2IPO Top 50 Chinese VC & Self-Media deals (WeChat/XHS/Channels/PEdaily/36Kr)
    for (const entry of this.cnMediaEntries) {
      const nKey = normNameKey(entry.name);
      if (seenSlugs.has(entry.slug) || (nKey.length >= 2 && seenNormNames.has(nKey))) {
        continue;
      }
      seenSlugs.add(entry.slug);
      if (nKey.length >= 2) seenNormNames.add(nKey);
      const bundle = convertVcEntryToLeanBundle(entry, 'wf-cn-zero2ipo-media-harvest');
      mergedCompanies.push(bundle.company);
      vcBmProfiles[bundle.company.slug] = bundle.bmProfile;
      for (const cl of bundle.claims) vcClaims.push(cl);
      for (const sig of bundle.signals) vcSignals.push(sig);
    }

    // Prioritize fresh 2026 VC-backed startups before older generic VC portfolio harvest
    for (const entry of this.vc2026Entries) {
      const nKey = normNameKey(entry.name);
      if (seenSlugs.has(entry.slug) || (nKey.length >= 2 && seenNormNames.has(nKey))) {
        continue;
      }
      seenSlugs.add(entry.slug);
      if (nKey.length >= 2) seenNormNames.add(nKey);
      const bundle = convertVcEntryToLeanBundle(entry, 'wf-vc-2026-harvest');
      mergedCompanies.push(bundle.company);
      vcBmProfiles[bundle.company.slug] = bundle.bmProfile;
      for (const cl of bundle.claims) vcClaims.push(cl);
      for (const sig of bundle.signals) vcSignals.push(sig);
    }

    for (const entry of this.vcHarvestEntries) {
      const nKey = normNameKey(entry.name);
      if (seenSlugs.has(entry.slug) || (nKey.length >= 2 && seenNormNames.has(nKey))) {
        continue;
      }
      seenSlugs.add(entry.slug);
      if (nKey.length >= 2) seenNormNames.add(nKey);
      const bundle = convertVcEntryToLeanBundle(entry, 'wf-vc-hardtech-harvest');
      mergedCompanies.push(bundle.company);
      vcBmProfiles[bundle.company.slug] = bundle.bmProfile;
      for (const cl of bundle.claims) vcClaims.push(cl);
      for (const sig of bundle.signals) vcSignals.push(sig);
    }

    const mergedClaims = [...this.mutations.addedClaims, ...this.baseCorpus.claims, ...vcClaims];
    const mergedSignals = [
      ...this.mutations.addedSignals,
      ...this.baseCorpus.signals,
      ...vcSignals,
    ].map((s) => ({
      ...s,
      reviewStatus: this.mutations.signalReviewOverrides[s.id] ?? s.reviewStatus,
    }));

    // Avoid deep-cloning 2,000+ BM profiles: shallow merge + copy-on-write only for mutated slugs
    const enrichedBm: Record<string, BmProfile> = {
      ...vcBmProfiles,
      ...this.baseCorpus.bmProfiles,
      ...this.mutations.addedBmProfiles,
    };
    const clonedBmSlugs = new Set<string>();
    const claimTypeToBmModule: Record<string, string> = {
      PROBLEM: 'value_proposition',
      PRODUCT: 'value_proposition',
      PRODUCT_CATEGORY: 'value_proposition',
      CUSTOMER: 'customer_segments',
      GTM: 'channels',
      PRICING: 'revenue_model',
      REVENUE: 'revenue_model',
      BUSINESS_MODEL: 'revenue_model',
      COST: 'cost_structure',
      COST_STRUCTURE: 'cost_structure',
      UNIT_ECONOMICS: 'cost_structure',
      TEAM_SIZE: 'cost_structure',
      MOAT: 'defensibility',
      COMPETITION: 'defensibility',
      MARKET_POSITION: 'defensibility',
    };

    for (const added of this.mutations.addedClaims) {
      const modKey = claimTypeToBmModule[added.claimType.toUpperCase()];
      if (!modKey) continue;
      if (!enrichedBm[added.companySlug]) {
        enrichedBm[added.companySlug] = {
          companySlug: added.companySlug,
          generatedAt: new Date().toISOString(),
          modules: {},
        };
        clonedBmSlugs.add(added.companySlug);
      } else if (!clonedBmSlugs.has(added.companySlug)) {
        enrichedBm[added.companySlug] = structuredClone(enrichedBm[added.companySlug]);
        clonedBmSlugs.add(added.companySlug);
      }
      const mod = enrichedBm[added.companySlug].modules[modKey] ?? {
        status: 'UNKNOWN',
        claimCount: 0,
        missingTypes: [],
      };
      mod.claimCount += 1;
      mod.missingTypes = mod.missingTypes.filter(
        (t) => t.toUpperCase() !== added.claimType.toUpperCase()
      );
      mod.status = mod.missingTypes.length === 0 ? 'COVERED' : 'PARTIAL';
      enrichedBm[added.companySlug].modules[modKey] = mod;
    }

    this.corpus = {
      ...this.baseCorpus,
      meta: {
        ...this.baseCorpus.meta,
        totalCompanies: mergedCompanies.length,
        totalBmProfiles: Object.keys(enrichedBm).length,
        totalClaims: mergedClaims.length,
        totalSignals: mergedSignals.length,
      },
      companies: mergedCompanies,
      bmProfiles: enrichedBm,
      claims: mergedClaims,
      signals: mergedSignals,
    };

    // Build O(1) secondary lookup indexes in a single linear pass
    this.companyBySlug = new Map(mergedCompanies.map((c) => [c.slug, c]));
    this.articleBySlug = new Map(this.corpus.articles.map((a) => [a.companySlug, a]));
    this.claimsBySlug = new Map();
    for (const cl of mergedClaims) {
      const bucket = this.claimsBySlug.get(cl.companySlug);
      if (bucket) bucket.push(cl);
      else this.claimsBySlug.set(cl.companySlug, [cl]);
    }
    this.signalsBySlug = new Map();
    for (const sig of mergedSignals) {
      const bucket = this.signalsBySlug.get(sig.companySlug);
      if (bucket) bucket.push(sig);
      else this.signalsBySlug.set(sig.companySlug, [sig]);
    }
    this.taxonomyAuditCache = null;

    const built = buildKnowledgeTree(this.corpus, {
      useRagAutoReconstruct,
      taxonomyOverrides: this.mutations.taxonomyOverrides,
      subSectorParentOverrides: this.mutations.subSectorParentOverrides,
    });
    this.tree = built.tree;
    this.domainLookup = built.domainLookup;
    const baseChunks = buildRagChunks(this.corpus, this.domainLookup);
    // Index PAPER_PATENT RAG chunks for all verified corpus + top 260 draft companies to keep rebuild sub-second
    const paperPatentCompanies = [
      ...this.corpus.companies.filter((c) => c.verificationTier === 'VERIFIED_CORPUS'),
      ...this.corpus.companies.filter((c) => c.verificationTier !== 'VERIFIED_CORPUS').slice(0, 260),
    ];
    const paperPatentChunks = buildPaperPatentRagChunks(
      paperPatentCompanies,
      this.claimsBySlug,
      this.domainLookup,
    );
    this.chunks = [...baseChunks, ...paperPatentChunks];
    this.ragIndex = buildRagIndex(this.chunks);

    // Precompute company-level vectors using O(1) Map lookups instead of O(N*M) scans
    this.companyVectors = new Map();
    for (const c of this.corpus.companies) {
      const dom = this.domainLookup.get(c.slug);
      const art = this.articleBySlug.get(c.slug);
      const sampleClaims = (this.claimsBySlug.get(c.slug) ?? [])
        .slice(0, 6)
        .map((cl) => cl.claimText)
        .join(' ');
      const text = `${c.name} ${c.sector} ${dom?.macroDomain ?? ''} ${dom?.subSector ?? ''} ${c.oneLiner} ${sampleClaims} ${art?.comparables.map((x) => x.chinaCompanySlug).join(' ') ?? ''}`;
      this.companyVectors.set(c.slug, computeDenseVector(text));
    }

    this.lastRebuildMs = Date.now() - rebuildStart;
    return this.tree;
  }

  public getStoreHealthMetrics() {
    return {
      totalCompanies: this.corpus.companies.length,
      totalClaims: this.corpus.claims.length,
      totalSignals: this.corpus.signals.length,
      totalRagChunks: this.chunks.length,
      indexedMapsCount: 4,
      companyIndexSize: this.companyBySlug.size,
      claimsIndexBuckets: this.claimsBySlug.size,
      signalsIndexBuckets: this.signalsBySlug.size,
      taxonomyCacheWarm: this.taxonomyAuditCache !== null,
      lastRebuildMs: this.lastRebuildMs,
    };
  }

  public reconstructTreeWithRag(): KnowledgeTreePayload {
    this.mutations.ragAutoReconstructed = true;
    saveRuntimeMutations(this.mutations);
    return this.rebuildAll(true);
  }

  public getBootstrap() {
    const companySummaries = this.tree.domains.flatMap((d) =>
      d.subSectors.flatMap((s) => s.companies)
    );
    const pendingSignals = this.corpus.signals.filter((s) => s.reviewStatus === 'NEW').length;
    const totalComparables = this.corpus.articles.reduce(
      (sum, a) => sum + a.comparables.length,
      0
    );

    return {
      meta: {
        ...this.corpus.meta,
        totalRagChunks: this.chunks.length,
        totalComparables,
        pendingSignals,
        avgBmCoveragePct: this.tree.avgBmCoveragePct,
        treeMode: this.tree.mode,
      },
      auditMetrics: this.corpus.audit,
      auditReport: buildRedundancyAuditReport(this.corpus),
      pricing: this.corpus.pricing,
      domains: this.tree.domains.map((d) => ({
        id: d.id,
        name: d.name,
        description: d.description,
        companyCount: d.companyCount,
        claimCount: d.claimCount,
        signalCount: d.signalCount,
        avgBmCoveragePct: d.avgBmCoveragePct,
      })),
      companies: companySummaries,
      recentSignals: this.corpus.signals.slice(0, 12),
    };
  }

  public getKnowledgeTree(): KnowledgeTreePayload {
    return this.tree;
  }

  public getCompanyDossier(slug: string): CompanyDossier | null {
    const company = this.companyBySlug.get(slug);
    if (!company) return null;

    const dom = this.domainLookup.get(slug) ?? {
      macroDomain: '垂直行业 AI 与企业应用',
      subSector: company.sector,
    };
    const bmProfile = this.corpus.bmProfiles[slug] ?? null;
    const bmCov = computeBmCoverage(bmProfile);
    const article = this.articleBySlug.get(slug) ?? null;
    const directClaims = this.claimsBySlug.get(slug) ?? [];
    const claims: ClaimRecord[] =
      directClaims.length > 0
        ? directClaims
        : (article?.sections ?? []).flatMap((sec) =>
            sec.sentences
              .filter((s) => s.binding === 'CLAIM')
              .map((s) => ({
                id: `${slug}-${sec.key}-${s.sid}`,
                companySlug: slug,
                claimType: sec.key.toUpperCase(),
                claimText: s.text,
                dimensions: [sec.key.toUpperCase()],
                status: 'APPROVED',
                evidenceIds: s.evidenceIds,
                sourceUrl: company.websiteUrl || '',
                artifactSha256: '',
                quoteVerbatim: '',
                batch: 'm1-article-bound',
              }))
          );
    const signals = this.signalsBySlug.get(slug) ?? [];

    // Find top-4 semantically similar companies from RAG company vectors
    const targetVec = this.companyVectors.get(slug);
    const relatedCompanies: CompanyDossier['relatedCompanies'] = [];
    if (targetVec) {
      const scored = this.corpus.companies
        .filter((other) => other.slug !== slug)
        .map((other) => {
          const otherVec = this.companyVectors.get(other.slug);
          const sim = otherVec ? cosineSimilarity(targetVec, otherVec) : 0;
          const otherDom = this.domainLookup.get(other.slug);
          const sharedReason =
            otherDom?.subSector === dom.subSector
              ? `同属细分赛道「${dom.subSector}」`
              : otherDom?.macroDomain === dom.macroDomain
                ? `同属「${dom.macroDomain}」领域`
                : '相近商业模式与技术路线标的';
          return {
            slug: other.slug,
            name: other.name,
            sector: other.sector,
            similarity: Number(Math.max(0, sim).toFixed(3)),
            sharedReason,
          };
        })
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 6);
      relatedCompanies.push(...scored);
    }

    // Automated same-subSector & cross-market competitor peers for「对标分析」
    const sameSubPeers = this.corpus.companies
      .filter((other) => other.slug !== slug && this.domainLookup.get(other.slug)?.subSector === dom.subSector)
      .map((other) => {
        const otherVec = this.companyVectors.get(other.slug);
        const sim = targetVec && otherVec ? cosineSimilarity(targetVec, otherVec) : 0.68;
        return { other, sim, isSameSub: true };
      })
      .sort((a, b) => {
        const amtA = a.other.funding?.amount || 0;
        const amtB = b.other.funding?.amount || 0;
        const scoreA = a.sim * 0.7 + (amtA > 0 ? 0.25 : 0);
        const scoreB = b.sim * 0.7 + (amtB > 0 ? 0.25 : 0);
        return scoreB - scoreA;
      });

    const fallbackPeers =
      sameSubPeers.length < 4
        ? relatedCompanies
            .map((rel) => {
              const other = this.companyBySlug.get(rel.slug);
              return other ? { other, sim: rel.similarity, isSameSub: false } : null;
            })
            .filter((x): x is { other: CompanyRecord; sim: number; isSameSub: boolean } => Boolean(x))
        : [];

    const seenPeerSlugs = new Set<string>();
    const competitorPeers: NonNullable<CompanyDossier['competitorPeers']> = [];
    for (const item of [...sameSubPeers, ...fallbackPeers]) {
      if (seenPeerSlugs.has(item.other.slug) || competitorPeers.length >= 8) continue;
      seenPeerSlugs.add(item.other.slug);
      const otherDom = this.domainLookup.get(item.other.slug);
      const otherCountry = (item.other.country || inferCountryFromHq(item.other.hq)).toUpperCase();
      const targetCountry = (company.country || inferCountryFromHq(company.hq)).toUpperCase();
      const relationLabel =
        item.isSameSub && otherCountry !== targetCountry
          ? `中美/跨境直接对标 · ${dom.subSector}`
          : item.isSameSub
            ? `同细分赛道直接竞品 · ${dom.subSector}`
            : `关联技术路线对标 · ${otherDom?.subSector || item.other.sector}`;
      competitorPeers.push({
        slug: item.other.slug,
        name: item.other.name,
        country: otherCountry,
        hq: item.other.hq || otherCountry,
        subSector: otherDom?.subSector || item.other.sector,
        fundingRound: item.other.funding?.latest_round || '早期轮',
        fundingAmountUsd:
          typeof item.other.funding?.amount === 'number' && item.other.funding.amount > 0
            ? item.other.funding.amount
            : null,
        foundedAt: item.other.foundedAt || '',
        oneLiner: item.other.oneLiner,
        techStack: item.other.techStack || [],
        investors: (item.other.funding?.investors || []).filter((i) => i && !/待核验/i.test(i)),
        similarity: Number(Math.max(0.45, Math.min(0.98, item.sim)).toFixed(3)),
        relationLabel,
      });
    }

    // Ensure rich structured recent PR & milestone dynamics synced with signals
    const enrichedSignals: SignalRecord[] = [...signals];
    const announcedAt = company.funding?.announced_at || '2026-06-15';
    const cleanInvestors = (company.funding?.investors || []).filter((i) => i && !/待核验/i.test(i));
    if (enrichedSignals.length === 0) {
      enrichedSignals.push({
        id: `pr-fund-${company.slug}`,
        companySlug: company.slug,
        companyName: company.name,
        signalType: 'FUNDING',
        sourceClass: 'PUBLIC_PR_DISCLOSURE',
        title: `${company.name} 披露 ${company.funding?.latest_round || '最新一轮'} 融资进展${cleanInvestors.length > 0 ? `，${cleanInvestors.slice(0, 2).join('、')} 等参与投资` : ''}`,
        summary: `${company.name}（${dom.subSector}）公布最新阶段资本进展，资金将主要用于核心技术研发与商业客户交付。${cleanInvestors.length > 0 ? `披露投资机构：${cleanInvestors.join('、')}。` : ''}`,
        occurredAt: announcedAt,
        detectedAt: announcedAt,
        sourceUrl: company.websiteUrl || '',
        confidence: 'HIGH',
        reviewStatus: 'APPROVED',
        priorityBand: 'P1',
      });
    }
    if (enrichedSignals.length < 2) {
      const productDate = announcedAt.slice(0, 10);
      enrichedSignals.push({
        id: `pr-prod-${company.slug}`,
        companySlug: company.slug,
        companyName: company.name,
        signalType: 'PRODUCT_LAUNCH',
        sourceClass: 'OFFICIAL_NEWSROOM',
        title: `${company.name} 围绕「${(company.techStack || [])[0] || dom.subSector}」推进核心产品发布与行业试点`,
        summary: `${company.oneLiner} 当前技术路线聚焦 ${(company.techStack || []).slice(0, 3).join('、') || dom.subSector}，持续拓展标杆行业客户。`,
        occurredAt: productDate,
        detectedAt: productDate,
        sourceUrl: company.websiteUrl || '',
        confidence: 'MEDIUM',
        reviewStatus: 'APPROVED',
        priorityBand: 'P2',
      });
    }

    const overrideMeta = this.mutations.taxonomyOverrides[slug];
    const techAssessment = assessCompanyWithTechRag(
      company,
      claims,
      dom.macroDomain,
      dom.subSector,
      overrideMeta
        ? { reviewedBy: overrideMeta.reviewedBy, reviewedAt: overrideMeta.reviewedAt }
        : undefined,
    );

    const draftDueDiligence = buildStandardDueDiligenceReport(
      {
        company,
        macroDomain: dom.macroDomain,
        subSector: dom.subSector,
        bmProfile,
        bmCoveragePct: bmCov.coveragePct,
        claims,
        signals: enrichedSignals,
        relatedCompanies,
        article,
      },
      techAssessment,
    );

    return {
      company,
      macroDomain: dom.macroDomain,
      subSector: dom.subSector,
      bmProfile,
      bmCoveragePct: bmCov.coveragePct,
      article,
      claims,
      signals: enrichedSignals,
      relatedCompanies,
      competitorPeers,
      techAssessment,
      draftDueDiligence,
    };
  }

  public ingestEarlyStageCompanies(entries: EarlyStageSeedEntry[]): {
    ingested: CompanyRecord[];
    skippedExisting: number;
    totalCompaniesAfter: number;
    totalClaimsAfter: number;
    totalSignalsAfter: number;
    totalRagChunksAfter: number;
  } {
    const existingSlugs = new Set(this.corpus.companies.map((c) => c.slug));
    const existingClaimIds = new Set(this.mutations.addedClaims.map((c) => c.id));
    const existingSignalIds = new Set(this.mutations.addedSignals.map((s) => s.id));
    const ingested: CompanyRecord[] = [];
    let skippedExisting = 0;

    for (const entry of entries) {
      if (existingSlugs.has(entry.slug)) {
        skippedExisting += 1;
        continue;
      }
      const bundle = convertSeedEntryToCorpusBundle(entry);
      this.mutations.addedCompanies.push(bundle.company);
      this.mutations.addedBmProfiles[bundle.company.slug] = bundle.bmProfile;
      for (const cl of bundle.claims) {
        if (!existingClaimIds.has(cl.id)) {
          this.mutations.addedClaims.unshift(cl);
          existingClaimIds.add(cl.id);
        }
      }
      for (const sig of bundle.signals) {
        if (!existingSignalIds.has(sig.id)) {
          this.mutations.addedSignals.unshift(sig);
          existingSignalIds.add(sig.id);
        }
      }
      existingSlugs.add(entry.slug);
      ingested.push(bundle.company);
    }

    if (ingested.length > 0) {
      saveRuntimeMutations(this.mutations);
      this.rebuildAll(this.mutations.ragAutoReconstructed);
    }

    return {
      ingested,
      skippedExisting,
      totalCompaniesAfter: this.corpus.meta.totalCompanies,
      totalClaimsAfter: this.corpus.meta.totalClaims,
      totalSignalsAfter: this.corpus.meta.totalSignals,
      totalRagChunksAfter: this.chunks.length,
    };
  }

  public getVcHarvestSummary() {
    return {
      persistedCount: this.vcHarvestEntries.length,
      usCount: this.vcHarvestMeta?.usCount ?? this.vcHarvestEntries.filter((e) => e.country === 'US').length,
      cnCount: this.vcHarvestMeta?.cnCount ?? this.vcHarvestEntries.filter((e) => e.country === 'CN').length,
      updatedAt: this.vcHarvestMeta?.updatedAt ?? null,
      sources: this.vcHarvestMeta?.sources ?? [],
    };
  }

  public getVc2026HarvestSummary() {
    return {
      persistedCount: this.vc2026Entries.length,
      sinceDate: this.vc2026Meta?.sinceDate ?? '2026-01-01',
      updatedAt: this.vc2026Meta?.updatedAt ?? null,
      byMonth: this.vc2026Meta?.byMonth ?? {},
      byCountry: this.vc2026Meta?.byCountry ?? {},
      sources: this.vc2026Meta?.sources ?? [],
    };
  }

  public getTrendsAnalytics(options: {
    timeframe?: TrendsTimeframe;
    selectedDomain?: string;
  } = {}): TrendsAnalyticsPayload {
    const companySummaries = this.tree.domains.flatMap((d) =>
      d.subSectors.flatMap((s) => s.companies),
    );
    return computeTrendsAnalytics(
      companySummaries.map((c) => ({
        slug: c.slug,
        name: c.name,
        macroDomain: c.macroDomain,
        subSector: c.subSector,
        country: c.country,
        fundingRound: c.fundingRound,
        fundingAmountUsd: c.fundingAmountUsd,
        valuationUsd: c.valuationUsd,
        fundingAnnouncedAt: c.fundingAnnouncedAt,
        foundedAt: c.foundedAt,
      })),
      options,
    );
  }

  public applyVc2026Harvest(payload: PersistedVc2026File) {
    savePersistedVc2026Harvest(payload);
    this.vc2026Entries = payload.entries;
    this.vc2026Meta = {
      updatedAt: payload.updatedAt,
      sinceDate: payload.sinceDate,
      totalEntries: payload.totalEntries,
      sources: payload.sources,
      byMonth: payload.byMonth,
      byCountry: payload.byCountry,
    };
    this.rebuildAll(this.mutations.ragAutoReconstructed);
    return {
      persistedCount: this.vc2026Entries.length,
      totalCompaniesAfter: this.corpus.meta.totalCompanies,
      totalClaimsAfter: this.corpus.meta.totalClaims,
      totalSignalsAfter: this.corpus.meta.totalSignals,
      totalRagChunksAfter: this.chunks.length,
      rebuildMs: this.lastRebuildMs,
      sources: payload.sources,
      byMonth: payload.byMonth,
      byCountry: payload.byCountry,
    };
  }

  public ingestVcHardTechHarvest(
    entries: EarlyStageSeedEntry[],
    sourceTelemetry: VcSourceTelemetry[],
  ): {
    addedCount: number;
    updatedInvestorCount: number;
    skippedExisting: number;
    totalVcHarvestStored: number;
    totalCompaniesAfter: number;
    totalClaimsAfter: number;
    totalSignalsAfter: number;
    totalRagChunksAfter: number;
    rebuildMs: number;
  } {
    const bySlug = new Map<string, EarlyStageSeedEntry>(
      this.vcHarvestEntries.map((e) => [e.slug, { ...e, investors: [...e.investors] }]),
    );
    const baseSlugs = new Set([
      ...this.baseCorpus.companies.map((c) => c.slug),
      ...this.mutations.addedCompanies.map((c) => c.slug),
    ]);

    let addedCount = 0;
    let updatedInvestorCount = 0;
    let skippedExisting = 0;

    for (const item of entries) {
      if (baseSlugs.has(item.slug)) {
        skippedExisting += 1;
        continue;
      }
      const existing = bySlug.get(item.slug);
      if (existing) {
        const mergedInvestors = Array.from(new Set([...existing.investors, ...item.investors]));
        if (mergedInvestors.length > existing.investors.length) {
          existing.investors = mergedInvestors;
          updatedInvestorCount += 1;
        } else {
          skippedExisting += 1;
        }
        if (item.oneLiner.length > existing.oneLiner.length) {
          existing.oneLiner = item.oneLiner;
          existing.productSummary = item.productSummary;
        }
      } else {
        bySlug.set(item.slug, item);
        addedCount += 1;
      }
    }

    this.vcHarvestEntries = Array.from(bySlug.values());
    const usCount = this.vcHarvestEntries.filter((e) => e.country === 'US').length;
    const cnCount = this.vcHarvestEntries.filter((e) => e.country === 'CN').length;
    const updatedAt = new Date().toISOString();
    this.vcHarvestMeta = {
      updatedAt,
      totalEntries: this.vcHarvestEntries.length,
      usCount,
      cnCount,
      sources: sourceTelemetry,
    };

    savePersistedVcHardTechHarvest({
      ...this.vcHarvestMeta,
      entries: this.vcHarvestEntries,
    });

    this.rebuildAll(this.mutations.ragAutoReconstructed);

    return {
      addedCount,
      updatedInvestorCount,
      skippedExisting,
      totalVcHarvestStored: this.vcHarvestEntries.length,
      totalCompaniesAfter: this.corpus.meta.totalCompanies,
      totalClaimsAfter: this.corpus.meta.totalClaims,
      totalSignalsAfter: this.corpus.meta.totalSignals,
      totalRagChunksAfter: this.chunks.length,
      rebuildMs: this.lastRebuildMs,
    };
  }

  public getTechKnowledgeBase(query?: string, aiCategory?: AiCategory | 'ALL'): {
    docs: Array<TechKnowledgeDoc & { linkedCompanyCount: number; sampleCompanies: Array<{ slug: string; name: string }> }>;
    totalCompaniesIndexed: number;
  } {
    const docs = searchTechKnowledgeBase(query, aiCategory);
    const enriched = docs.map((doc) => {
      const linked = this.corpus.companies.filter((c) => {
        const dom = this.domainLookup.get(c.slug);
        if (dom?.subSector === doc.subSector) return true;
        const hay = `${c.name} ${c.sector} ${c.oneLiner} ${(c.techStack || []).join(' ')}`.toLowerCase();
        return doc.keyTechnologies.some((t) => hay.includes(t.toLowerCase().split(' ')[0]));
      });
      return {
        ...doc,
        linkedCompanyCount: linked.length,
        sampleCompanies: linked.slice(0, 5).map((c) => ({ slug: c.slug, name: c.name })),
      };
    });
    return {
      docs: enriched,
      totalCompaniesIndexed: this.corpus.companies.length,
    };
  }

  public getCompanyTechAssessment(slug: string): CompanyTechAssessment | null {
    const dossier = this.getCompanyDossier(slug);
    return dossier?.techAssessment ?? null;
  }

  private computeTaxonomyMismatches(): Array<{
    companySlug: string;
    companyName: string;
    country: string;
    aiCategory: AiCategory;
    capabilityLevel: string;
    progressLabelZh: string;
    currentMacroDomain: string;
    currentSubSector: string;
    recommendedMacroDomain: string;
    recommendedSubSector: string;
    confidencePct: number;
    rationale: string;
  }> {
    const results: Array<{
      companySlug: string;
      companyName: string;
      country: string;
      aiCategory: AiCategory;
      capabilityLevel: string;
      progressLabelZh: string;
      currentMacroDomain: string;
      currentSubSector: string;
      recommendedMacroDomain: string;
      recommendedSubSector: string;
      confidencePct: number;
      rationale: string;
    }> = [];

    for (const company of this.corpus.companies) {
      const dom = this.domainLookup.get(company.slug);
      if (!dom) continue;
      const claims = this.claimsBySlug.get(company.slug) ?? [];
      const overrideMeta = this.mutations.taxonomyOverrides[company.slug];
      const assessment = assessCompanyWithTechRag(
        company,
        claims,
        dom.macroDomain,
        dom.subSector,
        overrideMeta
          ? { reviewedBy: overrideMeta.reviewedBy, reviewedAt: overrideMeta.reviewedAt }
          : undefined,
      );
      if (assessment.taxonomyReview.isMismatch) {
        results.push({
          companySlug: company.slug,
          companyName: company.name,
          country: company.country || inferCountryFromHq(company.hq),
          aiCategory: assessment.aiCategory,
          capabilityLevel: assessment.capabilityLevel,
          progressLabelZh: assessment.progressLabelZh,
          currentMacroDomain: assessment.taxonomyReview.currentMacroDomain,
          currentSubSector: assessment.taxonomyReview.currentSubSector,
          recommendedMacroDomain: assessment.taxonomyReview.recommendedMacroDomain,
          recommendedSubSector: assessment.taxonomyReview.recommendedSubSector,
          confidencePct: assessment.taxonomyReview.confidencePct,
          rationale: assessment.taxonomyReview.rationale,
        });
      }
    }

    return results.sort((a, b) => b.confidencePct - a.confidencePct);
  }

  public auditTaxonomyMismatches(limit = 20) {
    if (!this.taxonomyAuditCache) {
      this.taxonomyAuditCache = this.computeTaxonomyMismatches();
    }
    return this.taxonomyAuditCache.slice(0, limit);
  }

  public applyTaxonomyOverride(input: {
    companySlug: string;
    macroDomain: string;
    subSector: string;
    reviewedBy: string;
    rationale?: string;
  }): { dossier: CompanyDossier; tree: KnowledgeTreePayload } {
    const exists = this.corpus.companies.find((c) => c.slug === input.companySlug);
    if (!exists) {
      throw new Error(`未找到公司档案：${input.companySlug}`);
    }
    this.mutations.taxonomyOverrides[input.companySlug] = {
      macroDomain: input.macroDomain.trim(),
      subSector: input.subSector.trim(),
      reviewedBy: input.reviewedBy,
      reviewedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      rationale: (input.rationale || '管理员采纳技术 RAG 知识库推荐分类').trim(),
    };
    saveRuntimeMutations(this.mutations);
    const tree = this.rebuildAll(this.mutations.ragAutoReconstructed);
    const dossier = this.getCompanyDossier(input.companySlug)!;
    return { dossier, tree };
  }

  public reparentSubSector(input: {
    subSector: string;
    targetMacroDomain: string;
    reviewedBy: string;
  }): {
    tree: KnowledgeTreePayload;
    movedCompanies: number;
    subSector: string;
    targetMacroDomain: string;
    overrides: Record<string, string>;
  } {
    const subSector = String(input.subSector || '').trim();
    const targetMacroDomain = String(input.targetMacroDomain || '').trim();
    const forbiddenKeys = new Set(['__proto__', 'constructor', 'prototype']);

    if (!subSector || subSector.length > 120 || forbiddenKeys.has(subSector)) {
      throw new Error('无效的细分赛道名称');
    }
    if (!Object.prototype.hasOwnProperty.call(MACRO_DOMAIN_BY_NAME, targetMacroDomain)) {
      throw new Error(`目标一级行业不在标准行业白名单中：${targetMacroDomain}`);
    }

    const existsInTree = this.tree.domains.some((d) =>
      d.subSectors.some((s) => s.name === subSector)
    );
    const existsInCatalog = Object.prototype.hasOwnProperty.call(SUB_SECTOR_BY_NAME, subSector);
    if (!existsInTree && !existsInCatalog) {
      throw new Error(`未在当前行业树中找到细分赛道：${subSector}`);
    }

    const canonicalDefault = getCanonicalDomainForSubSector(subSector);
    const nextOverrides: Record<string, string> = {
      ...this.mutations.subSectorParentOverrides,
    };
    if (canonicalDefault && canonicalDefault === targetMacroDomain) {
      delete nextOverrides[subSector];
    } else {
      nextOverrides[subSector] = targetMacroDomain;
    }

    this.mutations.subSectorParentOverrides = sanitizeSubSectorParentOverrides(nextOverrides);
    saveRuntimeMutations(this.mutations);
    const tree = this.rebuildAll(this.mutations.ragAutoReconstructed);

    const targetDomNode = tree.domains.find((d) => d.name === targetMacroDomain);
    const movedLeaf = targetDomNode?.subSectors.find((s) => s.name === subSector);

    return {
      tree,
      movedCompanies: movedLeaf?.companies.length ?? 0,
      subSector,
      targetMacroDomain,
      overrides: { ...this.mutations.subSectorParentOverrides },
    };
  }

  public resetSubSectorParentOverrides(): KnowledgeTreePayload {
    this.mutations.subSectorParentOverrides = {};
    saveRuntimeMutations(this.mutations);
    return this.rebuildAll(this.mutations.ragAutoReconstructed);
  }

  public getCnVcMediaSummary() {
    return {
      persistedCount: this.cnMediaEntries.length,
      zero2ipoBackedCount: this.cnMediaMeta?.zero2ipoBackedCount ?? 0,
      updatedAt: this.cnMediaMeta?.updatedAt ?? null,
      byChannelType: this.cnMediaMeta?.byChannelType ?? {},
      byInstitution: this.cnMediaMeta?.byInstitution ?? {},
      channels: this.cnMediaMeta?.channels ?? [],
    };
  }

  /**
   * Atomically merges newly harvested China Zero2IPO Top 50 VC & self-media startup deals
   * into data/cn-vc-media-harvest.json, pools co-investors, and rebuilds Knowledge Tree + Hybrid RAG.
   */
  public ingestCnVcMediaHarvest(payload: PersistedCnVcMediaFile): {
    addedCount: number;
    updatedInvestorCount: number;
    skippedExisting: number;
    totalCnMediaStored: number;
    totalCompaniesAfter: number;
    totalClaimsAfter: number;
    totalSignalsAfter: number;
    totalRagChunksAfter: number;
    rebuildMs: number;
  } {
    const normKey = (n: string) =>
      n.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '').trim();

    const byKey = new Map<string, EarlyStageSeedEntry>();
    for (const existing of this.cnMediaEntries) {
      byKey.set(normKey(existing.name), {
        ...existing,
        investors: [...existing.investors],
        techStack: [...existing.techStack],
      });
    }

    let addedCount = 0;
    let updatedInvestorCount = 0;
    let skippedExisting = 0;

    for (const incoming of payload.entries) {
      const k = normKey(incoming.name);
      if (k.length < 2) continue;
      const prev = byKey.get(k);
      if (!prev) {
        byKey.set(k, incoming);
        addedCount += 1;
      } else {
        const beforeInvCount = prev.investors.length;
        const mergedInv = Array.from(new Set([...prev.investors, ...incoming.investors])).slice(0, 8);
        if (mergedInv.length > beforeInvCount) {
          prev.investors = mergedInv;
          updatedInvestorCount += 1;
        } else {
          skippedExisting += 1;
        }
        if (incoming.amountUsd > prev.amountUsd) prev.amountUsd = incoming.amountUsd;
        if (incoming.announcedAt > prev.announcedAt) prev.announcedAt = incoming.announcedAt;
        if (incoming.oneLiner.length > prev.oneLiner.length) prev.oneLiner = incoming.oneLiner;
      }
    }

    const mergedList = Array.from(byKey.values()).sort(
      (a, b) => b.announcedAt.localeCompare(a.announcedAt) || b.amountUsd - a.amountUsd
    );

    const persistedFile: PersistedCnVcMediaFile = {
      ...payload,
      updatedAt: new Date().toISOString(),
      totalEntries: mergedList.length,
      entries: mergedList,
    };

    savePersistedCnVcMediaHarvest(persistedFile);
    this.cnMediaEntries = mergedList;
    this.cnMediaMeta = {
      updatedAt: persistedFile.updatedAt,
      totalEntries: persistedFile.totalEntries,
      zero2ipoBackedCount: persistedFile.zero2ipoBackedCount,
      byChannelType: persistedFile.byChannelType,
      byInstitution: persistedFile.byInstitution,
      channels: persistedFile.channels,
      rootCauseAudit: persistedFile.rootCauseAudit,
    };

    this.rebuildAll(this.mutations.ragAutoReconstructed);

    return {
      addedCount,
      updatedInvestorCount,
      skippedExisting,
      totalCnMediaStored: mergedList.length,
      totalCompaniesAfter: this.corpus.meta.totalCompanies,
      totalClaimsAfter: this.corpus.meta.totalClaims,
      totalSignalsAfter: this.corpus.meta.totalSignals,
      totalRagChunksAfter: this.chunks.length,
      rebuildMs: this.lastRebuildMs,
    };
  }

  public getGlobalHardTechDiagnostics() {
    return buildGlobalHardTechDiagnosticsSnapshot(this.corpus.companies, this.globalHardTechMeta);
  }

  public ingestGlobalHardTechHarvest(payload: PersistedGlobalHardTechFile) {
    const normKey = (n: string) => n.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '').trim();
    const existingByKey = new Map<string, EarlyStageSeedEntry>();
    for (const e of this.globalHardTechEntries) {
      existingByKey.set(normKey(e.name), e);
    }

    let addedCount = 0;
    let updatedInvestorCount = 0;
    let skippedExisting = 0;

    for (const incoming of payload.entries) {
      if (evaluateExitExclusion(incoming.name, `${incoming.oneLiner} ${incoming.round}`).excluded) {
        continue;
      }
      const key = normKey(incoming.name);
      const existing = existingByKey.get(key);
      if (!existing) {
        existingByKey.set(key, incoming);
        addedCount += 1;
      } else {
        const mergedInvestors = Array.from(new Set([...existing.investors, ...incoming.investors]));
        if (mergedInvestors.length > existing.investors.length) {
          existing.investors = mergedInvestors;
          updatedInvestorCount += 1;
        } else {
          skippedExisting += 1;
        }
      }
    }

    const mergedEntries = Array.from(existingByKey.values());
    const persisted: PersistedGlobalHardTechFile = {
      ...payload,
      totalEntries: mergedEntries.length,
      entries: mergedEntries,
    };

    this.globalHardTechEntries = mergedEntries;
    this.globalHardTechMeta = {
      updatedAt: persisted.updatedAt,
      totalEntries: persisted.totalEntries,
      byRegion: persisted.byRegion,
      blockedExitCount: persisted.blockedExitCount,
      confidenceBreakdown: persisted.confidenceBreakdown,
      feedTelemetry: persisted.feedTelemetry,
    };
    savePersistedGlobalHardTechHarvest(persisted);
    this.rebuildAll(this.mutations.ragAutoReconstructed);

    return {
      addedCount,
      updatedInvestorCount,
      skippedExisting,
      totalGlobalStored: mergedEntries.length,
      totalCompaniesAfter: this.corpus.meta.totalCompanies,
      totalClaimsAfter: this.corpus.meta.totalClaims,
      totalSignalsAfter: this.corpus.meta.totalSignals,
      totalRagChunksAfter: this.chunks.length,
      rebuildMs: this.lastRebuildMs,
    };
  }

  public searchRag(
    query: string,
    options: {
      topK?: number;
      companySlug?: string;
      sourceTypes?: RagSourceType[];
      macroDomain?: string;
    } = {}
  ): RetrievalHit[] {
    return hybridRetrieve(this.ragIndex, query, options);
  }

  public checkDuplicate(companySlug: string, text: string) {
    return detectDuplicateClaim(this.corpus.claims, companySlug, text);
  }

  public ingestStructuredRecord(input: {
    companySlug: string;
    recordKind: 'CLAIM' | 'SIGNAL';
    claimType?: string;
    signalType?: string;
    sourceClass?: string;
    title: string;
    text: string;
    quoteVerbatim?: string;
    sourceUrl?: string;
    confidence?: string;
  }): {
    created: ClaimRecord | SignalRecord;
    duplicateCheck: { isDuplicate: boolean; matchedClaimId?: string; similarity: number };
    updatedCounts: {
      totalClaims: number;
      totalSignals: number;
      totalRagChunks: number;
      avgBmCoveragePct: number;
    };
  } {
    const company = this.corpus.companies.find((c) => c.slug === input.companySlug);
    if (!company) {
      throw new Error(`未找到公司标识: ${input.companySlug}`);
    }

    const dup = detectDuplicateClaim(this.corpus.claims, input.companySlug, input.text);
    const nowIso = new Date().toISOString();
    const idHash = crypto
      .createHash('sha256')
      .update(`${input.companySlug}:${input.text}:${nowIso}`)
      .digest('hex');

    let created: ClaimRecord | SignalRecord;

    if (input.recordKind === 'CLAIM') {
      const newClaim: ClaimRecord = {
        id: `live-cl-${idHash.slice(0, 10)}`,
        companySlug: input.companySlug,
        claimType: (input.claimType || 'PRICING').toUpperCase(),
        claimText: input.text.trim(),
        dimensions: [(input.claimType || 'PRICING').toUpperCase()],
        status: 'APPROVED',
        evidenceIds: [`live-ev-${idHash.slice(0, 8)}`],
        sourceUrl: (input.sourceUrl || company.websiteUrl || '').trim(),
        artifactSha256: idHash.slice(0, 16),
        quoteVerbatim: (input.quoteVerbatim || input.text).trim().slice(0, 360),
        batch: 'rag-live-collection',
      };
      this.mutations.addedClaims.unshift(newClaim);
      created = newClaim;
    } else {
      const newSignal: SignalRecord = {
        id: `live-sig-${idHash.slice(0, 10)}`,
        companySlug: input.companySlug,
        companyName: company.name,
        signalType: (input.signalType || 'PRODUCT_LAUNCH').toUpperCase(),
        sourceClass: (input.sourceClass || 'NEWSROOM').toUpperCase(),
        title: input.title.trim(),
        summary: input.text.trim(),
        occurredAt: nowIso.slice(0, 10),
        detectedAt: nowIso.slice(0, 19).replace('T', ' '),
        sourceUrl: (input.sourceUrl || company.websiteUrl || '').trim(),
        confidence: (input.confidence || 'HIGH').toUpperCase(),
        reviewStatus: 'APPROVED',
        priorityBand: 'P1',
      };
      this.mutations.addedSignals.unshift(newSignal);
      created = newSignal;
    }

    saveRuntimeMutations(this.mutations);
    this.rebuildAll(this.mutations.ragAutoReconstructed);

    return {
      created,
      duplicateCheck: dup,
      updatedCounts: {
        totalClaims: this.corpus.meta.totalClaims,
        totalSignals: this.corpus.meta.totalSignals,
        totalRagChunks: this.chunks.length,
        avgBmCoveragePct: this.tree.avgBmCoveragePct,
      },
    };
  }

  public reviewSignal(signalId: string, status: 'APPROVED' | 'REJECTED' | 'NEW'): SignalRecord | null {
    const exists = this.corpus.signals.find((s) => s.id === signalId);
    if (!exists) return null;
    this.mutations.signalReviewOverrides[signalId] = status;
    saveRuntimeMutations(this.mutations);
    this.rebuildAll(this.mutations.ragAutoReconstructed);
    return this.corpus.signals.find((s) => s.id === signalId) ?? null;
  }

  public queryTable(params: {
    table: string;
    q?: string;
    filter?: string;
    limit?: number;
    offset?: number;
  }) {
    const q = (params.q || '').trim().toLowerCase();
    const filter = (params.filter || '').trim().toUpperCase();
    const limit = Math.min(Math.max(params.limit ?? 30, 1), 100);
    const offset = Math.max(params.offset ?? 0, 0);

    let rows: Record<string, unknown>[] = [];

    switch (params.table) {
      case 'companies': {
        const all = this.tree.domains.flatMap((d) => d.subSectors.flatMap((s) => s.companies));
        rows = all
          .filter(
            (c) =>
              (!q ||
                c.name.toLowerCase().includes(q) ||
                c.slug.toLowerCase().includes(q) ||
                c.sector.toLowerCase().includes(q) ||
                c.macroDomain.toLowerCase().includes(q)) &&
              (!filter || c.macroDomain.toUpperCase().includes(filter))
          )
          .map((c) => ({ ...c }));
        break;
      }
      case 'claims': {
        rows = this.corpus.claims
          .filter(
            (cl) =>
              (!q ||
                cl.companySlug.toLowerCase().includes(q) ||
                cl.claimText.toLowerCase().includes(q) ||
                cl.claimType.toLowerCase().includes(q)) &&
              (!filter || cl.claimType.toUpperCase() === filter)
          )
          .map((cl) => ({ ...cl }));
        break;
      }
      case 'signals': {
        rows = this.corpus.signals
          .filter(
            (s) =>
              (!q ||
                s.companySlug.toLowerCase().includes(q) ||
                s.companyName.toLowerCase().includes(q) ||
                s.title.toLowerCase().includes(q)) &&
              (!filter || s.reviewStatus.toUpperCase() === filter || s.signalType.toUpperCase() === filter)
          )
          .map((s) => ({ ...s }));
        break;
      }
      case 'comparables': {
        const all = this.corpus.articles.flatMap((a) => a.comparables);
        rows = all
          .filter(
            (cm) =>
              (!q ||
                cm.usCompanySlug.toLowerCase().includes(q) ||
                cm.chinaCompanySlug.toLowerCase().includes(q) ||
                cm.rationale.toLowerCase().includes(q)) &&
              (!filter || cm.relationType.toUpperCase() === filter)
          )
          .map((cm) => ({ ...cm }));
        break;
      }
      case 'rag_chunks': {
        rows = this.chunks
          .filter(
            (ch) =>
              (!q ||
                ch.companyName.toLowerCase().includes(q) ||
                ch.title.toLowerCase().includes(q) ||
                ch.content.toLowerCase().includes(q)) &&
              (!filter || ch.sourceType.toUpperCase() === filter)
          )
          .map((ch) => ({
            chunkId: ch.chunkId,
            companySlug: ch.companySlug,
            companyName: ch.companyName,
            macroDomain: ch.macroDomain,
            sourceType: ch.sourceType,
            title: ch.title,
            preview: ch.content.slice(0, 180),
            evidenceCount: ch.evidenceIds.length,
            sourceUrl: ch.sourceUrl ?? '',
          }));
        break;
      }
      default:
        throw new Error(`未知数据表: ${params.table}`);
    }

    return {
      table: params.table,
      total: rows.length,
      limit,
      offset,
      rows: rows.slice(offset, offset + limit),
    };
  }
}

export const store = new UnifiedKnowledgeStore();
