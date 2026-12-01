export type TrendsTimeframe = 'ALL' | '2026' | 'H2_2026';

export type CanonicalStage =
  | 'Pre-Seed'
  | 'Seed'
  | 'Series A'
  | 'Series B'
  | 'Series C'
  | 'Series D+';

export const CANONICAL_STAGE_ORDER: CanonicalStage[] = [
  'Pre-Seed',
  'Seed',
  'Series A',
  'Series B',
  'Series C',
  'Series D+',
];

/**
 * Standard institutional venture post-money valuation multiples relative to round size
 * used only when a company discloses round size without an explicit post-money valuation.
 */
export const STAGE_VALUATION_MULTIPLES: Record<CanonicalStage, number> = {
  'Pre-Seed': 5.5,
  Seed: 5.0,
  'Series A': 4.8,
  'Series B': 5.2,
  'Series C': 5.8,
  'Series D+': 6.5,
};

export interface TrendsStartupInput {
  slug: string;
  name: string;
  macroDomain: string;
  subSector?: string;
  country?: string;
  fundingRound?: string;
  fundingAmountUsd?: number | null;
  valuationUsd?: number | null;
  fundingAnnouncedAt?: string;
  foundedAt?: string;
}

export interface IndustryFrequencyDatum {
  domain: string;
  dealCount: number;
  deals2026: number;
  disclosedAmountCount: number;
  totalCapitalUsd: number;
  totalCapitalM: number;
  medianRoundUsd: number | null;
  medianValuationUsd: number | null;
  medianValuationM: number | null;
  seedMedianValuationM: number | null;
  seriesBMedianValuationM: number | null;
  stepUpMultiple: number | null;
  sharePct: number;
}

export interface SubSectorFrequencyDatum {
  subSector: string;
  macroDomain: string;
  dealCount: number;
  deals2026: number;
  disclosedAmountCount: number;
  totalCapitalUsd: number;
  totalCapitalM: number;
  medianRoundUsd: number | null;
  medianValuationUsd: number | null;
  medianValuationM: number | null;
  seedMedianValuationM: number | null;
  seriesBMedianValuationM: number | null;
  stepUpMultiple: number | null;
  sharePct: number;
}

export interface MonthlyMomentumDatum {
  month: string; // YYYY-MM
  label: string; // e.g. 26/01
  totalDeals: number;
  totalCapitalM: number;
  medianValuationM: number | null;
  p75ValuationM: number | null;
  cumulativeCapitalB: number;
  byDomain: Record<string, number>;
}

export interface StageValuationLadderDatum {
  stage: CanonicalStage;
  marketMedianM: number | null;
  dealCount: number;
  byDomainMedianM: Record<string, number | null>;
}

export interface TrendsSummaryMetrics {
  totalDeals: number;
  deals2026: number;
  dealsWithDisclosedAmount: number;
  explicitValuationCount: number;
  totalCapitalUsd: number;
  medianRoundUsd: number | null;
  medianValuationUsd: number | null;
  mostActiveIndustry: string;
  mostActiveSharePct: number;
  seedToSeriesBMultiple: number | null;
  h2VsH1DealGrowthPct: number | null;
}

export interface TrendsAnalyticsPayload {
  generatedAt: string;
  timeframe: TrendsTimeframe;
  selectedDomain: string;
  availableDomains: string[];
  summary: TrendsSummaryMetrics;
  industryFrequency: IndustryFrequencyDatum[];
  subSectorFrequency: SubSectorFrequencyDatum[];
  monthlyMomentum: MonthlyMomentumDatum[];
  valuationLadder: StageValuationLadderDatum[];
}

export function normalizeStageBucket(
  round: string | undefined | null,
  fundingAmountUsd?: number | null,
): CanonicalStage | null {
  const raw = (round || '').trim().toLowerCase();
  if (!raw || raw === 'unknown' || raw === '未披露' || raw === 'undisclosed') return null;

  if (/pre[\s-]?seed|angel|天使|种子前/.test(raw)) return 'Pre-Seed';
  if (/\bseed\b|种子/.test(raw)) {
    // Standard accelerator batch checks (e.g. YC $500K SAFE) belong in Pre-Seed / Accelerator
    if (
      typeof fundingAmountUsd === 'number' &&
      fundingAmountUsd > 0 &&
      fundingAmountUsd <= 750_000
    ) {
      return 'Pre-Seed';
    }
    return 'Seed';
  }
  if (/series\s*a\b|pre[\s-]?a|\ba\+?轮\b|^a轮/.test(raw)) return 'Series A';
  if (/series\s*b\b|pre[\s-]?b|\bb\+?轮\b|^b轮/.test(raw)) return 'Series B';
  if (/series\s*c\b|\bc\+?轮\b|^c轮/.test(raw)) return 'Series C';
  if (/series\s*[d-z]\b|growth|late|pre[\s-]?ipo|ipo|public|[d-f]轮|战略/.test(raw)) {
    return 'Series D+';
  }
  return null;
}

export function sanitizeFundingAmountUsd(
  amountUsd: number | null | undefined,
  stage: CanonicalStage | null,
): number | null {
  if (typeof amountUsd !== 'number' || !Number.isFinite(amountUsd) || amountUsd <= 0) {
    return null;
  }
  // Guard against headline-parser currency/unit glitches (e.g., $145B pre-seed or $26B public IPO)
  if (stage === 'Pre-Seed' && amountUsd > 50_000_000) return null;
  if (stage === 'Seed' && amountUsd > 300_000_000) return null;
  if (amountUsd > 15_000_000_000) return null;
  return amountUsd;
}

export function estimateImpliedValuationUsd(input: {
  fundingAmountUsd?: number | null;
  valuationUsd?: number | null;
  fundingRound?: string;
}): { valuationUsd: number | null; isDisclosed: boolean } {
  if (
    typeof input.valuationUsd === 'number' &&
    Number.isFinite(input.valuationUsd) &&
    input.valuationUsd > 0
  ) {
    return { valuationUsd: Math.round(input.valuationUsd), isDisclosed: true };
  }
  const stage = normalizeStageBucket(input.fundingRound, input.fundingAmountUsd) ?? 'Series A';
  const cleanAmount = sanitizeFundingAmountUsd(input.fundingAmountUsd, stage);
  if (cleanAmount !== null) {
    const mult = STAGE_VALUATION_MULTIPLES[stage];
    return { valuationUsd: Math.round(cleanAmount * mult), isDisclosed: false };
  }
  return { valuationUsd: null, isDisclosed: false };
}

export function computePercentile(sortedAsc: number[], p: number): number | null {
  if (sortedAsc.length === 0) return null;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const clamped = Math.min(1, Math.max(0, p));
  const idx = (sortedAsc.length - 1) * clamped;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  const frac = idx - lo;
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * frac;
}

export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return computePercentile(sorted, 0.5);
}

function roundTo1(n: number): number {
  return Math.round(n * 10) / 10;
}

function extractIsoMonth(announcedAt?: string): string | null {
  const raw = (announcedAt || '').trim();
  const m = raw.match(/^(\d{4})-(\d{2})/);
  if (!m) return null;
  return `${m[1]}-${m[2]}`;
}

function matchesTimeframe(item: TrendsStartupInput, timeframe: TrendsTimeframe): boolean {
  if (timeframe === 'ALL') return true;
  const month = extractIsoMonth(item.fundingAnnouncedAt);
  const founded2026 = /^2026/.test((item.foundedAt || '').trim());
  if (timeframe === '2026') {
    return (month !== null && month.startsWith('2026-')) || founded2026;
  }
  // H2_2026: 2026-06 through 2026-12
  return month !== null && month >= '2026-06' && month <= '2026-12';
}

export function computeTrendsAnalytics(
  records: TrendsStartupInput[],
  options: {
    timeframe?: TrendsTimeframe;
    selectedDomain?: string;
  } = {},
): TrendsAnalyticsPayload {
  const timeframe: TrendsTimeframe = options.timeframe ?? 'ALL';
  const selectedDomain = (options.selectedDomain || 'ALL').trim() || 'ALL';

  // Keep consistent ordered list of all domains across the full corpus
  const globalDomainCounts = new Map<string, number>();
  for (const r of records) {
    if (!r.macroDomain) continue;
    globalDomainCounts.set(r.macroDomain, (globalDomainCounts.get(r.macroDomain) ?? 0) + 1);
  }
  const availableDomains = Array.from(globalDomainCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([d]) => d);

  const timeFiltered = records.filter((r) => matchesTimeframe(r, timeframe));
  const scoped =
    selectedDomain === 'ALL'
      ? timeFiltered
      : timeFiltered.filter((r) => r.macroDomain === selectedDomain);

  const enrichRecord = (r: TrendsStartupInput) => {
    const stage = normalizeStageBucket(r.fundingRound, r.fundingAmountUsd);
    const cleanAmountUsd = sanitizeFundingAmountUsd(r.fundingAmountUsd, stage);
    const val = estimateImpliedValuationUsd({
      fundingAmountUsd: cleanAmountUsd,
      valuationUsd: r.valuationUsd,
      fundingRound: r.fundingRound,
    });
    const month = extractIsoMonth(r.fundingAnnouncedAt);
    const is2026 = (month !== null && month.startsWith('2026-')) || /^2026/.test(r.foundedAt || '');
    return {
      ...r,
      fundingAmountUsd: cleanAmountUsd,
      stage,
      valuationUsd: val.valuationUsd,
      isDisclosedValuation: val.isDisclosed,
      month,
      is2026,
    };
  };

  // Pre-compute valuations for scoped records
  const enrichedScoped = scoped.map(enrichRecord);

  // Industry frequency is always computed over timeFiltered (so users can still compare industries)
  const enrichedTimeFiltered =
    selectedDomain === 'ALL' ? enrichedScoped : timeFiltered.map(enrichRecord);

  const totalTimeDeals = Math.max(1, enrichedTimeFiltered.length);

  const industryFrequency: IndustryFrequencyDatum[] = availableDomains.map((domain) => {
    const items = enrichedTimeFiltered.filter((x) => x.macroDomain === domain);
    const amounts = items
      .map((x) => x.fundingAmountUsd)
      .filter((v): v is number => typeof v === 'number' && v > 0);
    const valuations = items
      .map((x) => x.valuationUsd)
      .filter((v): v is number => typeof v === 'number' && v > 0);
    const seedVals = items
      .filter((x) => x.stage === 'Seed' && typeof x.valuationUsd === 'number' && x.valuationUsd > 0)
      .map((x) => x.valuationUsd as number);
    const seriesBVals = items
      .filter(
        (x) =>
          (x.stage === 'Series B' || x.stage === 'Series C') &&
          typeof x.valuationUsd === 'number' &&
          x.valuationUsd > 0,
      )
      .map((x) => x.valuationUsd as number);

    const totalCapitalUsd = amounts.reduce((acc, v) => acc + v, 0);
    const medRound = computeMedian(amounts);
    const medVal = computeMedian(valuations);
    const seedMed = computeMedian(seedVals);
    const bMed = computeMedian(seriesBVals);
    const stepUp =
      seedMed && bMed && seedMed > 0 ? roundTo1(bMed / seedMed) : null;

    return {
      domain,
      dealCount: items.length,
      deals2026: items.filter((x) => x.is2026).length,
      disclosedAmountCount: amounts.length,
      totalCapitalUsd,
      totalCapitalM: roundTo1(totalCapitalUsd / 1_000_000),
      medianRoundUsd: medRound !== null ? Math.round(medRound) : null,
      medianValuationUsd: medVal !== null ? Math.round(medVal) : null,
      medianValuationM: medVal !== null ? roundTo1(medVal / 1_000_000) : null,
      seedMedianValuationM: seedMed !== null ? roundTo1(seedMed / 1_000_000) : null,
      seriesBMedianValuationM: bMed !== null ? roundTo1(bMed / 1_000_000) : null,
      stepUpMultiple: stepUp,
      sharePct: roundTo1((items.length / totalTimeDeals) * 100),
    };
  });

  // Granular Sub-Sector breakdown (scoped to selectedDomain when filtered, or all 31 tracks when ALL)
  const scopedTotalDeals = Math.max(1, enrichedScoped.length);
  const bySubSector = new Map<string, { macroDomain: string; items: typeof enrichedScoped }>();
  for (const item of enrichedScoped) {
    const sub = (item.subSector || '').trim();
    if (!sub) continue;
    const key = `${item.macroDomain}::${sub}`;
    const bucket = bySubSector.get(key) ?? { macroDomain: item.macroDomain, items: [] };
    bucket.items.push(item);
    bySubSector.set(key, bucket);
  }

  const subSectorFrequency: SubSectorFrequencyDatum[] = Array.from(bySubSector.entries())
    .map(([key, { macroDomain, items }]) => {
      const subSector = key.slice(macroDomain.length + 2);
      const amounts = items
        .map((x) => x.fundingAmountUsd)
        .filter((v): v is number => typeof v === 'number' && v > 0);
      const valuations = items
        .map((x) => x.valuationUsd)
        .filter((v): v is number => typeof v === 'number' && v > 0);
      const seedVals = items
        .filter((x) => x.stage === 'Seed' && typeof x.valuationUsd === 'number' && x.valuationUsd > 0)
        .map((x) => x.valuationUsd as number);
      const seriesBVals = items
        .filter(
          (x) =>
            (x.stage === 'Series B' || x.stage === 'Series C') &&
            typeof x.valuationUsd === 'number' &&
            x.valuationUsd > 0,
        )
        .map((x) => x.valuationUsd as number);

      const totalCapitalUsd = amounts.reduce((acc, v) => acc + v, 0);
      const medRound = computeMedian(amounts);
      const medVal = computeMedian(valuations);
      const seedMed = computeMedian(seedVals);
      const bMed = computeMedian(seriesBVals);
      const stepUp =
        seedMed && bMed && seedMed > 0 ? roundTo1(bMed / seedMed) : null;

      return {
        subSector,
        macroDomain,
        dealCount: items.length,
        deals2026: items.filter((x) => x.is2026).length,
        disclosedAmountCount: amounts.length,
        totalCapitalUsd,
        totalCapitalM: roundTo1(totalCapitalUsd / 1_000_000),
        medianRoundUsd: medRound !== null ? Math.round(medRound) : null,
        medianValuationUsd: medVal !== null ? Math.round(medVal) : null,
        medianValuationM: medVal !== null ? roundTo1(medVal / 1_000_000) : null,
        seedMedianValuationM: seedMed !== null ? roundTo1(seedMed / 1_000_000) : null,
        seriesBMedianValuationM: bMed !== null ? roundTo1(bMed / 1_000_000) : null,
        stepUpMultiple: stepUp,
        sharePct: roundTo1((items.length / scopedTotalDeals) * 100),
      };
    })
    .sort((a, b) => b.dealCount - a.dealCount || b.totalCapitalUsd - a.totalCapitalUsd);

  // 2026 monthly series (strictly real 2026 months present in the dataset, ordered chronologically)
  const months2026 = Array.from(
    new Set(
      enrichedScoped
        .map((x) => x.month)
        .filter((m): m is string => m !== null && m.startsWith('2026-')),
    ),
  ).sort((a, b) => a.localeCompare(b));

  let runningCapitalUsd = 0;
  const monthlyMomentum: MonthlyMomentumDatum[] = months2026.map((month) => {
    const items = enrichedScoped.filter((x) => x.month === month);
    const byDomain: Record<string, number> = {};
    for (const dom of availableDomains) byDomain[dom] = 0;
    let monthCapital = 0;
    const institutionalVals: number[] = [];
    const fallbackVals: number[] = [];

    for (const item of items) {
      if (item.macroDomain) {
        byDomain[item.macroDomain] = (byDomain[item.macroDomain] ?? 0) + 1;
      }
      if (typeof item.fundingAmountUsd === 'number' && item.fundingAmountUsd > 0) {
        monthCapital += item.fundingAmountUsd;
      }
      if (typeof item.valuationUsd === 'number' && item.valuationUsd > 0) {
        fallbackVals.push(item.valuationUsd);
        // Exclude fixed $500K accelerator batch stipends so monthly valuation trend reflects priced venture rounds
        if (item.stage !== 'Pre-Seed' || (item.fundingAmountUsd ?? 0) > 750_000) {
          institutionalVals.push(item.valuationUsd);
        }
      }
    }
    runningCapitalUsd += monthCapital;
    const activeVals = institutionalVals.length >= 3 ? institutionalVals : fallbackVals;
    const sortedVals = [...activeVals].sort((a, b) => a - b);
    const medVal = computePercentile(sortedVals, 0.5);
    const p75Val = computePercentile(sortedVals, 0.75);

    return {
      month,
      label: `${month.slice(2, 4)}/${month.slice(5, 7)}`,
      totalDeals: items.length,
      totalCapitalM: roundTo1(monthCapital / 1_000_000),
      medianValuationM: medVal !== null ? roundTo1(medVal / 1_000_000) : null,
      p75ValuationM: p75Val !== null ? roundTo1(p75Val / 1_000_000) : null,
      cumulativeCapitalB: roundTo1(runningCapitalUsd / 1_000_000_000),
      byDomain,
    };
  });

  // Stage-by-stage valuation growth ladder across industries
  const valuationLadder: StageValuationLadderDatum[] = CANONICAL_STAGE_ORDER.map((stage) => {
    const stageItems = enrichedTimeFiltered.filter(
      (x) => x.stage === stage && typeof x.valuationUsd === 'number' && x.valuationUsd > 0,
    );
    const allStageVals = stageItems.map((x) => x.valuationUsd as number);
    const marketMed = computeMedian(allStageVals);

    const byDomainMedianM: Record<string, number | null> = {};
    for (const dom of availableDomains) {
      const domVals = stageItems
        .filter((x) => x.macroDomain === dom)
        .map((x) => x.valuationUsd as number);
      const med = computeMedian(domVals);
      byDomainMedianM[dom] = med !== null ? roundTo1(med / 1_000_000) : null;
    }

    return {
      stage,
      marketMedianM: marketMed !== null ? roundTo1(marketMed / 1_000_000) : null,
      dealCount: enrichedTimeFiltered.filter((x) => x.stage === stage).length,
      byDomainMedianM,
    };
  });

  // Summary metrics over scoped records
  const scopedAmounts = enrichedScoped
    .map((x) => x.fundingAmountUsd)
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const scopedVals = enrichedScoped
    .map((x) => x.valuationUsd)
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const totalCapitalUsd = scopedAmounts.reduce((a, b) => a + b, 0);
  const medRound = computeMedian(scopedAmounts);
  const medVal = computeMedian(scopedVals);

  const seedValsScoped = enrichedScoped
    .filter((x) => x.stage === 'Seed' && typeof x.valuationUsd === 'number' && x.valuationUsd > 0)
    .map((x) => x.valuationUsd as number);
  const seriesBValsScoped = enrichedScoped
    .filter((x) => x.stage === 'Series B' && typeof x.valuationUsd === 'number' && x.valuationUsd > 0)
    .map((x) => x.valuationUsd as number);
  const seedMedScoped = computeMedian(seedValsScoped);
  const seriesBMedScoped = computeMedian(seriesBValsScoped);
  const seedToSeriesBMultiple =
    seedMedScoped && seriesBMedScoped && seedMedScoped > 0
      ? roundTo1(seriesBMedScoped / seedMedScoped)
      : null;

  const h1Deals = enrichedScoped.filter(
    (x) => x.month !== null && x.month >= '2026-01' && x.month <= '2026-05',
  ).length;
  const h2Deals = enrichedScoped.filter(
    (x) => x.month !== null && x.month >= '2026-06' && x.month <= '2026-11',
  ).length;
  const h2VsH1DealGrowthPct =
    h1Deals > 0 ? roundTo1(((h2Deals - h1Deals) / h1Deals) * 100) : null;

  const topIndustry = industryFrequency[0];

  return {
    generatedAt: new Date().toISOString(),
    timeframe,
    selectedDomain,
    availableDomains,
    summary: {
      totalDeals: enrichedScoped.length,
      deals2026: enrichedScoped.filter((x) => x.is2026).length,
      dealsWithDisclosedAmount: scopedAmounts.length,
      explicitValuationCount: enrichedScoped.filter((x) => x.isDisclosedValuation).length,
      totalCapitalUsd,
      medianRoundUsd: medRound !== null ? Math.round(medRound) : null,
      medianValuationUsd: medVal !== null ? Math.round(medVal) : null,
      mostActiveIndustry: topIndustry?.domain ?? '',
      mostActiveSharePct: topIndustry?.sharePct ?? 0,
      seedToSeriesBMultiple,
      h2VsH1DealGrowthPct,
    },
    industryFrequency,
    subSectorFrequency,
    monthlyMomentum,
    valuationLadder,
  };
}
