import type {
  KnowledgeCompanyNode,
  KnowledgeTreePayload,
  SignalRecord,
} from '../types/starace';

export type SignalWindowKey = '30d' | '90d' | '180d' | 'ALL';
export type SignalTypeFilter =
  | 'ALL'
  | 'FUNDING'
  | 'PRODUCT_LAUNCH'
  | 'PRICING_CHANGE'
  | 'PARTNERSHIP'
  | 'OTHER';
export type KnowledgeOverlayMetric = 'signal_intensity' | 'bm_coverage' | 'evidence_gap';

export interface SignalRecencyBucket {
  id: string;
  labelZh: string;
  labelEn: string;
  minAgeDays: number;
  maxAgeDays: number | null;
}

export const SIGNAL_RECENCY_BUCKETS: SignalRecencyBucket[] = [
  { id: '0_7d', labelZh: '近 7 天', labelEn: '≤ 7d', minAgeDays: 0, maxAgeDays: 7 },
  { id: '8_14d', labelZh: '8–14 天', labelEn: '8–14d', minAgeDays: 8, maxAgeDays: 14 },
  { id: '15_30d', labelZh: '15–30 天', labelEn: '15–30d', minAgeDays: 15, maxAgeDays: 30 },
  { id: '31_60d', labelZh: '31–60 天', labelEn: '31–60d', minAgeDays: 31, maxAgeDays: 60 },
  { id: '61_90d', labelZh: '61–90 天', labelEn: '61–90d', minAgeDays: 61, maxAgeDays: 90 },
  { id: '90d_plus', labelZh: '90 天前', labelEn: '> 90d', minAgeDays: 91, maxAgeDays: null },
];

export interface DomainSummaryInput {
  id: string;
  name: string;
  description: string;
  companyCount: number;
  claimCount: number;
  signalCount: number;
  avgBmCoveragePct: number;
}

export interface SignalHeatCell {
  domainId: string;
  domainName: string;
  bucketId: string;
  bucketLabelZh: string;
  bucketLabelEn: string;
  count: number;
  weightedScore: number;
  normalizedIntensity: number; // 0..100
  topSignals: SignalRecord[];
}

export interface SubSectorSignalStat {
  subSector: string;
  macroDomain: string;
  companyCount: number;
  claimCount: number;
  avgBmCoveragePct: number;
  totalSignals: number;
  recentSignalCount: number;
  intensityScore: number; // 0..100
  evidenceGapScore: number; // 0..100 (higher = bigger gap)
  topMissingModules: string[];
  latestSignalAt: string | null;
  recentSignals: SignalRecord[];
  topCompanies: KnowledgeCompanyNode[];
}

export interface DomainSignalIntensityRow {
  domainId: string;
  domainName: string;
  description: string;
  companyCount: number;
  claimCount: number;
  avgBmCoveragePct: number;
  corpusTotalSignals: number;
  matchedRecentSignals: number;
  rawWeightedScore: number;
  intensityScore: number; // 0..100 normalized across domains
  evidenceGapScore: number; // 0..100
  structuralHealth: 'STRONG' | 'GROWING' | 'GAP_ALERT';
  latestSignalAt: string | null;
  typeBreakdown: Record<Exclude<SignalTypeFilter, 'ALL'>, number>;
  cells: SignalHeatCell[];
  recentSignals: SignalRecord[];
  subSectors: SubSectorSignalStat[];
}

export interface SignalIntensityMatrixResult {
  referenceDateIso: string;
  windowKey: SignalWindowKey;
  signalTypeFilter: SignalTypeFilter;
  buckets: SignalRecencyBucket[];
  rows: DomainSignalIntensityRow[];
  totalMatchedSignals: number;
  hottestDomainName: string | null;
  hottestIntensityScore: number;
  maxCellCount: number;
  maxCellWeighted: number;
}

export interface KnowledgeMapLeafDatum {
  id: string;
  name: string;
  macroDomain: string;
  domainId: string;
  companyCount: number;
  claimCount: number;
  avgBmCoveragePct: number;
  signalCount: number;
  intensityScore: number;
  evidenceGapScore: number;
  topMissingModules: string[];
  latestSignalAt: string | null;
  recentSignals: SignalRecord[];
  topCompanies: KnowledgeCompanyNode[];
}

export interface KnowledgeMapDomainDatum {
  id: string;
  name: string;
  description: string;
  companyCount: number;
  claimCount: number;
  avgBmCoveragePct: number;
  signalCount: number;
  intensityScore: number;
  evidenceGapScore: number;
  structuralHealth: 'STRONG' | 'GROWING' | 'GAP_ALERT';
  latestSignalAt: string | null;
  recentSignals: SignalRecord[];
  children: KnowledgeMapLeafDatum[];
}

export interface KnowledgeMapRootDatum {
  id: 'starter-race-root';
  name: string;
  totalCompanies: number;
  totalSubSectors: number;
  totalClaims: number;
  totalSignals: number;
  avgBmCoveragePct: number;
  children: KnowledgeMapDomainDatum[];
}

export interface KnowledgeReconstructionDiagnostics {
  totalMacroDomains: number;
  totalAtomicSubSectors: number;
  totalCompanies: number;
  structuralCoverageIndex: number; // 0..100
  balanceEntropyPct: number; // 0..100 (100 = perfectly balanced across domains)
  hottestDomains: Array<{ domainName: string; intensityScore: number; matchedSignals: number }>;
  priorityGapSubSectors: Array<{
    subSector: string;
    macroDomain: string;
    companyCount: number;
    avgBmCoveragePct: number;
    evidenceGapScore: number;
    intensityScore: number;
  }>;
  reclusteredCount: number;
  reparentedSubSectorCount: number;
}

function parseIsoDayMs(value: string | undefined | null): number | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed.length === 10 ? `${trimmed}T00:00:00Z` : trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeSignalTypeCategory(
  rawType: string | undefined | null,
): Exclude<SignalTypeFilter, 'ALL'> {
  const upper = String(rawType || '').toUpperCase();
  if (upper.includes('FUND') || upper.includes('FINANC') || upper.includes('ROUND') || upper.includes('INVEST')) {
    return 'FUNDING';
  }
  if (upper.includes('PRIC') || upper.includes('PLAN') || upper.includes('TIER')) {
    return 'PRICING_CHANGE';
  }
  if (upper.includes('PRODUCT') || upper.includes('LAUNCH') || upper.includes('RELEASE') || upper.includes('MODEL')) {
    return 'PRODUCT_LAUNCH';
  }
  if (upper.includes('PARTNER') || upper.includes('CUSTOMER') || upper.includes('DEAL') || upper.includes('ACQUIR')) {
    return 'PARTNERSHIP';
  }
  return 'OTHER';
}

export function getSignalTypePriorityWeight(category: Exclude<SignalTypeFilter, 'ALL'>): number {
  switch (category) {
    case 'FUNDING':
      return 1.35;
    case 'PRICING_CHANGE':
      return 1.25;
    case 'PRODUCT_LAUNCH':
      return 1.2;
    case 'PARTNERSHIP':
      return 1.05;
    default:
      return 0.9;
  }
}

export function resolveReferenceDateMs(signals: SignalRecord[], explicitReferenceDate?: string): number {
  const explicitMs = parseIsoDayMs(explicitReferenceDate);
  if (explicitMs !== null) return explicitMs;
  let newestMs = 0;
  for (const sig of signals) {
    const ms = parseIsoDayMs(sig.detectedAt) ?? parseIsoDayMs(sig.occurredAt);
    if (ms !== null && ms > newestMs) newestMs = ms;
  }
  if (newestMs > 0) return newestMs;
  return Date.now();
}

export function computeRecencyWeight(ageDays: number, halfLifeDays = 21): number {
  const safeAge = Math.max(0, Number.isFinite(ageDays) ? ageDays : 90);
  const safeHalfLife = Math.max(1, halfLifeDays);
  return Math.exp((-Math.LN2 * safeAge) / safeHalfLife);
}

function windowMaxDays(windowKey: SignalWindowKey): number | null {
  switch (windowKey) {
    case '30d':
      return 30;
    case '90d':
      return 90;
    case '180d':
      return 180;
    default:
      return null;
  }
}

function pickRecencyBucket(ageDays: number): SignalRecencyBucket {
  const safeAge = Math.max(0, ageDays);
  for (const b of SIGNAL_RECENCY_BUCKETS) {
    if (b.maxAgeDays === null || safeAge <= b.maxAgeDays) {
      return b;
    }
  }
  return SIGNAL_RECENCY_BUCKETS[SIGNAL_RECENCY_BUCKETS.length - 1];
}

/**
 * Computes recency-weighted signal intensity across all Macro Domains and their
 * atomic Sub-Sectors, producing a D3-ready heat matrix + per-domain drilldown stats.
 */
export function computeSignalIntensityMatrix(input: {
  domains: DomainSummaryInput[];
  companies: KnowledgeCompanyNode[];
  signals: SignalRecord[];
  windowKey?: SignalWindowKey;
  signalTypeFilter?: SignalTypeFilter;
  referenceDate?: string;
}): SignalIntensityMatrixResult {
  const windowKey = input.windowKey ?? 'ALL';
  const signalTypeFilter = input.signalTypeFilter ?? 'ALL';
  const refMs = resolveReferenceDateMs(input.signals, input.referenceDate);
  const refIso = new Date(refMs).toISOString().slice(0, 10);
  const maxDays = windowMaxDays(windowKey);

  // Build slug -> company lookup
  const companyBySlug = new Map<string, KnowledgeCompanyNode>();
  const companiesByDomain = new Map<string, KnowledgeCompanyNode[]>();
  const companiesBySubSector = new Map<string, KnowledgeCompanyNode[]>();

  for (const c of input.companies) {
    companyBySlug.set(c.slug, c);
    const dList = companiesByDomain.get(c.macroDomain) ?? [];
    dList.push(c);
    companiesByDomain.set(c.macroDomain, dList);

    const subKey = `${c.macroDomain}::${c.subSector}`;
    const sList = companiesBySubSector.get(subKey) ?? [];
    sList.push(c);
    companiesBySubSector.set(subKey, sList);
  }

  // Group matched signals by domain & subSector
  interface EnrichedSig {
    signal: SignalRecord;
    category: Exclude<SignalTypeFilter, 'ALL'>;
    ageDays: number;
    weight: number;
    bucket: SignalRecencyBucket;
    macroDomain: string;
    subSector: string;
  }

  const domainSignalsMap = new Map<string, EnrichedSig[]>();
  const subSectorSignalsMap = new Map<string, EnrichedSig[]>();

  for (const sig of input.signals) {
    const comp = companyBySlug.get(sig.companySlug);
    const macroDomain = comp?.macroDomain ?? input.domains[0]?.name;
    const subSector = comp?.subSector ?? '未归类';
    if (!macroDomain) continue;

    const category = normalizeSignalTypeCategory(sig.signalType);
    if (signalTypeFilter !== 'ALL' && category !== signalTypeFilter) continue;

    const ts = parseIsoDayMs(sig.detectedAt) ?? parseIsoDayMs(sig.occurredAt) ?? refMs;
    const ageDays = Math.max(0, Math.floor((refMs - ts) / 86_400_000));
    if (maxDays !== null && ageDays > maxDays) continue;

    const priorityBoost =
      sig.priorityBand === 'P0' ? 1.3 : sig.priorityBand === 'P1' ? 1.15 : 1.0;
    const weight =
      computeRecencyWeight(ageDays, 21) *
      getSignalTypePriorityWeight(category) *
      priorityBoost;

    const enriched: EnrichedSig = {
      signal: sig,
      category,
      ageDays,
      weight,
      bucket: pickRecencyBucket(ageDays),
      macroDomain,
      subSector,
    };

    const dArr = domainSignalsMap.get(macroDomain) ?? [];
    dArr.push(enriched);
    domainSignalsMap.set(macroDomain, dArr);

    const sKey = `${macroDomain}::${subSector}`;
    const sArr = subSectorSignalsMap.get(sKey) ?? [];
    sArr.push(enriched);
    subSectorSignalsMap.set(sKey, sArr);
  }

  // First pass: calculate raw weighted scores per domain & per cell
  const rawDomainEntries = input.domains.map((dom) => {
    const domSigs = (domainSignalsMap.get(dom.name) ?? []).sort((a, b) => a.ageDays - b.ageDays);
    const typeBreakdown: Record<Exclude<SignalTypeFilter, 'ALL'>, number> = {
      FUNDING: 0,
      PRODUCT_LAUNCH: 0,
      PRICING_CHANGE: 0,
      PARTNERSHIP: 0,
      OTHER: 0,
    };

    const bucketMap = new Map<
      string,
      { count: number; weightedScore: number; signals: SignalRecord[] }
    >();
    for (const b of SIGNAL_RECENCY_BUCKETS) {
      bucketMap.set(b.id, { count: 0, weightedScore: 0, signals: [] });
    }

    let rawWeighted = 0;
    for (const item of domSigs) {
      rawWeighted += item.weight;
      typeBreakdown[item.category] += 1;
      const cell = bucketMap.get(item.bucket.id)!;
      cell.count += 1;
      cell.weightedScore += item.weight;
      if (cell.signals.length < 4) cell.signals.push(item.signal);
    }

    // Blend in corpus-level signal density baseline when filtered window has few/zero live entries
    // while strictly honoring explicit signalTypeFilter or narrow window when live signals exist
    const corpusBaseline =
      signalTypeFilter === 'ALL' && windowKey === 'ALL'
        ? Math.log1p(Math.max(0, dom.signalCount)) * 0.25
        : 0;
    const effectiveRawScore = rawWeighted + corpusBaseline;

    return {
      dom,
      domSigs,
      typeBreakdown,
      bucketMap,
      effectiveRawScore,
    };
  });

  const maxDomainScore = Math.max(
    0.0001,
    ...rawDomainEntries.map((e) => e.effectiveRawScore),
  );

  let maxCellCount = 0;
  let maxCellWeighted = 0;
  for (const entry of rawDomainEntries) {
    for (const cell of entry.bucketMap.values()) {
      if (cell.count > maxCellCount) maxCellCount = cell.count;
      if (cell.weightedScore > maxCellWeighted) maxCellWeighted = cell.weightedScore;
    }
  }
  const safeMaxCellWeighted = Math.max(0.0001, maxCellWeighted);

  // Build final domain rows + sub-sector stats
  const rows: DomainSignalIntensityRow[] = rawDomainEntries.map((entry) => {
    const { dom, domSigs, typeBreakdown, bucketMap, effectiveRawScore } = entry;
    const intensityScore =
      effectiveRawScore <= 0
        ? 0
        : Math.min(100, Math.max(4, Math.round((effectiveRawScore / maxDomainScore) * 100)));

    const evidenceGapScore = Math.max(0, Math.min(100, 100 - Math.round(dom.avgBmCoveragePct)));
    const structuralHealth: 'STRONG' | 'GROWING' | 'GAP_ALERT' =
      dom.avgBmCoveragePct >= 62
        ? 'STRONG'
        : dom.avgBmCoveragePct >= 42
          ? 'GROWING'
          : 'GAP_ALERT';

    const cells: SignalHeatCell[] = SIGNAL_RECENCY_BUCKETS.map((b) => {
      const c = bucketMap.get(b.id)!;
      const normalizedIntensity =
        c.weightedScore <= 0
          ? 0
          : Math.min(100, Math.max(12, Math.round((c.weightedScore / safeMaxCellWeighted) * 100)));
      return {
        domainId: dom.id,
        domainName: dom.name,
        bucketId: b.id,
        bucketLabelZh: b.labelZh,
        bucketLabelEn: b.labelEn,
        count: c.count,
        weightedScore: Number(c.weightedScore.toFixed(2)),
        normalizedIntensity,
        topSignals: c.signals,
      };
    });

    // Aggregate sub-sectors inside this macro domain
    const domCompanies = companiesByDomain.get(dom.name) ?? [];
    const subSectorNames = Array.from(new Set(domCompanies.map((c) => c.subSector)));
    const rawSubs = subSectorNames.map((subName) => {
      const comps = companiesBySubSector.get(`${dom.name}::${subName}`) ?? [];
      const sSigs = (subSectorSignalsMap.get(`${dom.name}::${subName}`) ?? []).sort(
        (a, b) => a.ageDays - b.ageDays,
      );
      const claimCount = comps.reduce((s, c) => s + c.claimCount, 0);
      const totalSignals = comps.reduce((s, c) => s + c.signalCount, 0);
      const avgBmCoveragePct = Math.round(
        comps.reduce((s, c) => s + c.bmCoveragePct, 0) / Math.max(1, comps.length),
      );
      const missingFreq = new Map<string, number>();
      for (const c of comps) {
        for (const m of c.missingModules) {
          missingFreq.set(m, (missingFreq.get(m) ?? 0) + 1);
        }
      }
      const topMissingModules = Array.from(missingFreq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(([k]) => k);

      const sigWeight = sSigs.reduce((s, x) => s + x.weight, 0);
      const baselineSub =
        signalTypeFilter === 'ALL' && windowKey === 'ALL'
          ? Math.log1p(Math.max(0, totalSignals)) * 0.2
          : 0;
      const effectiveSubWeight = sigWeight + baselineSub;

      return {
        subName,
        comps,
        sSigs,
        claimCount,
        totalSignals,
        avgBmCoveragePct,
        topMissingModules,
        effectiveSubWeight,
      };
    });

    const maxSubWeight = Math.max(0.0001, ...rawSubs.map((s) => s.effectiveSubWeight));
    const subSectors: SubSectorSignalStat[] = rawSubs
      .map((s) => {
        const subIntensity =
          s.effectiveSubWeight <= 0
            ? Math.round(intensityScore * 0.2)
            : Math.min(
                100,
                Math.max(8, Math.round((s.effectiveSubWeight / maxSubWeight) * 100)),
              );
        const sortedComps = [...s.comps].sort(
          (a, b) => b.signalCount - a.signalCount || b.claimCount - a.claimCount,
        );
        return {
          subSector: s.subName,
          macroDomain: dom.name,
          companyCount: s.comps.length,
          claimCount: s.claimCount,
          avgBmCoveragePct: s.avgBmCoveragePct,
          totalSignals: s.totalSignals,
          recentSignalCount: s.sSigs.length,
          intensityScore: subIntensity,
          evidenceGapScore: Math.max(0, Math.min(100, 100 - s.avgBmCoveragePct)),
          topMissingModules: s.topMissingModules,
          latestSignalAt: s.sSigs[0]?.signal.detectedAt?.slice(0, 10) ?? null,
          recentSignals: s.sSigs.slice(0, 6).map((x) => x.signal),
          topCompanies: sortedComps.slice(0, 6),
        };
      })
      .sort((a, b) => b.intensityScore - a.intensityScore || b.companyCount - a.companyCount);

    return {
      domainId: dom.id,
      domainName: dom.name,
      description: dom.description,
      companyCount: dom.companyCount,
      claimCount: dom.claimCount,
      avgBmCoveragePct: dom.avgBmCoveragePct,
      corpusTotalSignals: dom.signalCount,
      matchedRecentSignals: domSigs.length,
      rawWeightedScore: Number(effectiveRawScore.toFixed(2)),
      intensityScore,
      evidenceGapScore,
      structuralHealth,
      latestSignalAt: domSigs[0]?.signal.detectedAt?.slice(0, 10) ?? null,
      typeBreakdown,
      cells,
      recentSignals: domSigs.slice(0, 10).map((x) => x.signal),
      subSectors,
    };
  });

  const sortedByHeat = [...rows].sort(
    (a, b) =>
      b.intensityScore - a.intensityScore ||
      b.matchedRecentSignals - a.matchedRecentSignals ||
      b.corpusTotalSignals - a.corpusTotalSignals,
  );
  const hottest = sortedByHeat[0] ?? null;

  return {
    referenceDateIso: refIso,
    windowKey,
    signalTypeFilter,
    buckets: SIGNAL_RECENCY_BUCKETS,
    rows,
    totalMatchedSignals: rows.reduce((s, r) => s + r.matchedRecentSignals, 0),
    hottestDomainName: hottest && hottest.intensityScore > 0 ? hottest.domainName : null,
    hottestIntensityScore: hottest?.intensityScore ?? 0,
    maxCellCount,
    maxCellWeighted: Number(maxCellWeighted.toFixed(2)),
  };
}

/**
 * Builds the 3-level D3 hierarchical Knowledge Map structure
 * (Root -> Macro Domains -> Atomic Sub-Sectors) enriched with Signal Intensity
 * and Structural Coverage metrics for Treemap & Hierarchical Tree views.
 */
export function buildKnowledgeMapHierarchy(input: {
  matrix: SignalIntensityMatrixResult;
  tree?: KnowledgeTreePayload | null;
}): KnowledgeMapRootDatum {
  const { matrix, tree } = input;
  const children: KnowledgeMapDomainDatum[] = matrix.rows.map((row) => {
    const subLeaves: KnowledgeMapLeafDatum[] = row.subSectors.map((sub) => ({
      id: `${row.domainId}::${sub.subSector}`,
      name: sub.subSector,
      macroDomain: row.domainName,
      domainId: row.domainId,
      companyCount: Math.max(1, sub.companyCount),
      claimCount: sub.claimCount,
      avgBmCoveragePct: sub.avgBmCoveragePct,
      signalCount: sub.recentSignalCount || sub.totalSignals,
      intensityScore: sub.intensityScore,
      evidenceGapScore: sub.evidenceGapScore,
      topMissingModules: sub.topMissingModules,
      latestSignalAt: sub.latestSignalAt,
      recentSignals: sub.recentSignals,
      topCompanies: sub.topCompanies,
    }));

    return {
      id: row.domainId,
      name: row.domainName,
      description: row.description,
      companyCount: row.companyCount,
      claimCount: row.claimCount,
      avgBmCoveragePct: row.avgBmCoveragePct,
      signalCount: row.matchedRecentSignals || row.corpusTotalSignals,
      intensityScore: row.intensityScore,
      evidenceGapScore: row.evidenceGapScore,
      structuralHealth: row.structuralHealth,
      latestSignalAt: row.latestSignalAt,
      recentSignals: row.recentSignals,
      children: subLeaves,
    };
  });

  const totalCompanies =
    tree?.totalCompanies ?? matrix.rows.reduce((s, r) => s + r.companyCount, 0);
  const totalSubSectors =
    tree?.totalSubSectors ?? children.reduce((s, d) => s + d.children.length, 0);
  const totalClaims = matrix.rows.reduce((s, r) => s + r.claimCount, 0);
  const totalSignals = matrix.rows.reduce((s, r) => s + r.corpusTotalSignals, 0);
  const avgBmCoveragePct =
    tree?.avgBmCoveragePct ??
    Math.round(
      matrix.rows.reduce((s, r) => s + r.avgBmCoveragePct * Math.max(1, r.companyCount), 0) /
        Math.max(1, totalCompanies),
    );

  return {
    id: 'starter-race-root',
    name: 'Starter Race 全球硬科技知识体系',
    totalCompanies,
    totalSubSectors,
    totalClaims,
    totalSignals,
    avgBmCoveragePct,
    children,
  };
}

/**
 * Computes institutional structural diagnostics for the Knowledge System
 * Reconstruction (知识结构化体系重构) dashboard strip.
 */
export function computeKnowledgeReconstructionDiagnostics(input: {
  matrix: SignalIntensityMatrixResult;
  tree?: KnowledgeTreePayload | null;
}): KnowledgeReconstructionDiagnostics {
  const { matrix, tree } = input;
  const rows = matrix.rows;
  const totalCompanies =
    tree?.totalCompanies ?? rows.reduce((s, r) => s + r.companyCount, 0);
  const totalAtomicSubSectors =
    tree?.totalSubSectors ?? rows.reduce((s, r) => s + r.subSectors.length, 0);

  // Normalized Shannon entropy across macro domain company distribution (0..100%)
  let entropy = 0;
  const n = rows.length;
  if (n > 1 && totalCompanies > 0) {
    for (const r of rows) {
      const p = r.companyCount / totalCompanies;
      if (p > 0) entropy -= p * Math.log(p);
    }
    entropy = Math.round((entropy / Math.log(n)) * 100);
  } else if (n === 1 && totalCompanies > 0) {
    entropy = 100;
  }

  const structuralCoverageIndex =
    tree?.avgBmCoveragePct ??
    Math.round(
      rows.reduce((s, r) => s + r.avgBmCoveragePct * Math.max(1, r.companyCount), 0) /
        Math.max(1, totalCompanies),
    );

  const hottestDomains = [...rows]
    .sort((a, b) => b.intensityScore - a.intensityScore || b.matchedRecentSignals - a.matchedRecentSignals)
    .slice(0, 3)
    .map((r) => ({
      domainName: r.domainName,
      intensityScore: r.intensityScore,
      matchedSignals: r.matchedRecentSignals,
    }));

  // Sub-sectors with both high signal velocity AND low BM-DNA coverage -> top collection targets
  const priorityGapSubSectors = rows
    .flatMap((r) => r.subSectors)
    .filter((s) => s.companyCount >= 1)
    .sort((a, b) => {
      const scoreA = a.evidenceGapScore * 0.65 + a.intensityScore * 0.35;
      const scoreB = b.evidenceGapScore * 0.65 + b.intensityScore * 0.35;
      return scoreB - scoreA || b.companyCount - a.companyCount;
    })
    .slice(0, 5)
    .map((s) => ({
      subSector: s.subSector,
      macroDomain: s.macroDomain,
      companyCount: s.companyCount,
      avgBmCoveragePct: s.avgBmCoveragePct,
      evidenceGapScore: s.evidenceGapScore,
      intensityScore: s.intensityScore,
    }));

  return {
    totalMacroDomains: rows.length,
    totalAtomicSubSectors,
    totalCompanies,
    structuralCoverageIndex,
    balanceEntropyPct: Math.max(0, Math.min(100, entropy)),
    hottestDomains,
    priorityGapSubSectors,
    reclusteredCount: tree?.reclusteredCount ?? 0,
    reparentedSubSectorCount: Object.keys(tree?.subSectorParentOverrides ?? {}).length,
  };
}
