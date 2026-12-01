import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMedian,
  computeTrendsAnalytics,
  estimateImpliedValuationUsd,
  normalizeStageBucket,
  type TrendsStartupInput,
} from './trendsAnalytics';

const SAMPLE_STARTUPS: TrendsStartupInput[] = [
  {
    slug: 'alpha-chip',
    name: 'AlphaChip',
    macroDomain: '芯片与先进半导体',
    subSector: '云端推理与训练芯片',
    fundingRound: 'Seed',
    fundingAmountUsd: 8_000_000,
    fundingAnnouncedAt: '2026-02-14',
    foundedAt: '2026',
  },
  {
    slug: 'beta-edge',
    name: 'BetaEdge',
    macroDomain: '芯片与先进半导体',
    subSector: '端侧与边缘 AI 芯片',
    fundingRound: 'Series B',
    fundingAmountUsd: 60_000_000,
    fundingAnnouncedAt: '2026-08-20',
    foundedAt: '2024',
  },
  {
    slug: 'gamma-model',
    name: 'GammaModel',
    macroDomain: 'AI 基础设施与基础模型',
    subSector: '基础大模型与前沿架构',
    fundingRound: 'Series D',
    fundingAmountUsd: 400_000_000,
    valuationUsd: 8_000_000_000,
    fundingAnnouncedAt: '2026-09-10',
    foundedAt: '2023',
  },
  {
    slug: 'delta-dev',
    name: 'DeltaDev',
    macroDomain: '开发者工具与 Agent 工程',
    fundingRound: 'Pre-Seed',
    fundingAmountUsd: 2_000_000,
    fundingAnnouncedAt: '2026-02-28',
    foundedAt: '2026',
  },
  {
    slug: 'epsilon-legacy',
    name: 'EpsilonLegacy',
    macroDomain: '开发者工具与 Agent 工程',
    fundingRound: 'Series A',
    fundingAmountUsd: 20_000_000,
    fundingAnnouncedAt: '2025-05-12',
    foundedAt: '2022',
  },
];

test('normalizeStageBucket maps English and Chinese round labels into canonical stages', () => {
  assert.equal(normalizeStageBucket('Pre-Seed'), 'Pre-Seed');
  assert.equal(normalizeStageBucket('天使轮'), 'Pre-Seed');
  assert.equal(normalizeStageBucket('Seed'), 'Seed');
  assert.equal(normalizeStageBucket('Series A'), 'Series A');
  assert.equal(normalizeStageBucket('Series B'), 'Series B');
  assert.equal(normalizeStageBucket('Series C'), 'Series C');
  assert.equal(normalizeStageBucket('Series E'), 'Series D+');
  assert.equal(normalizeStageBucket('Growth round'), 'Series D+');
  assert.equal(normalizeStageBucket('未披露'), null);
});

test('estimateImpliedValuationUsd prefers disclosed valuation and otherwise applies stage multiple', () => {
  const disclosed = estimateImpliedValuationUsd({
    fundingAmountUsd: 400_000_000,
    valuationUsd: 8_000_000_000,
    fundingRound: 'Series D',
  });
  assert.equal(disclosed.valuationUsd, 8_000_000_000);
  assert.equal(disclosed.isDisclosed, true);

  const impliedSeed = estimateImpliedValuationUsd({
    fundingAmountUsd: 8_000_000,
    fundingRound: 'Seed',
  });
  assert.equal(impliedSeed.valuationUsd, 40_000_000);
  assert.equal(impliedSeed.isDisclosed, false);

  const missing = estimateImpliedValuationUsd({ fundingRound: 'Seed' });
  assert.equal(missing.valuationUsd, null);
});

test('computeTrendsAnalytics aggregates financing frequency, monthly momentum, and stage valuation ladder accurately', () => {
  const result = computeTrendsAnalytics(SAMPLE_STARTUPS, { timeframe: 'ALL' });

  assert.equal(result.summary.totalDeals, 5);
  assert.equal(result.summary.deals2026, 4);
  assert.equal(result.summary.dealsWithDisclosedAmount, 5);
  assert.equal(result.summary.explicitValuationCount, 1);
  assert.equal(result.summary.totalCapitalUsd, 490_000_000);

  // Seed median = $40M, Series B median = $312M -> 7.8x step-up
  assert.equal(result.summary.seedToSeriesBMultiple, 7.8);

  // Industry frequency sorted by dealCount
  assert.equal(result.industryFrequency.length, 3);
  const hw = result.industryFrequency.find((d) => d.domain === '芯片与先进半导体')!;
  assert.equal(hw.dealCount, 2);
  assert.equal(hw.totalCapitalM, 68);
  assert.equal(hw.stepUpMultiple, 7.8);
  assert.ok(result.subSectorFrequency.some((s) => s.subSector === '云端推理与训练芯片'));
  assert.ok(result.subSectorFrequency.some((s) => s.subSector === '端侧与边缘 AI 芯片'));

  // Monthly momentum strictly covers chronological 2026 months
  assert.deepEqual(
    result.monthlyMomentum.map((m) => m.month),
    ['2026-02', '2026-08', '2026-09'],
  );
  assert.equal(result.monthlyMomentum[0].totalDeals, 2);
  assert.equal(result.monthlyMomentum[0].totalCapitalM, 10);
  assert.equal(result.monthlyMomentum[2].medianValuationM, 8000);

  // Valuation ladder preserves Pre-Seed -> Series D+ progression
  const seedLadder = result.valuationLadder.find((s) => s.stage === 'Seed')!;
  const dLadder = result.valuationLadder.find((s) => s.stage === 'Series D+')!;
  assert.equal(seedLadder.marketMedianM, 40);
  assert.equal(dLadder.marketMedianM, 8000);
});

test('computeTrendsAnalytics respects timeframe and domain filters and handles empty inputs safely', () => {
  const only2026 = computeTrendsAnalytics(SAMPLE_STARTUPS, { timeframe: '2026' });
  assert.equal(only2026.summary.totalDeals, 4);

  const onlyH2 = computeTrendsAnalytics(SAMPLE_STARTUPS, { timeframe: 'H2_2026' });
  assert.equal(onlyH2.summary.totalDeals, 2);

  const hwOnly = computeTrendsAnalytics(SAMPLE_STARTUPS, {
    timeframe: '2026',
    selectedDomain: '芯片与先进半导体',
  });
  assert.equal(hwOnly.summary.totalDeals, 2);
  assert.equal(hwOnly.monthlyMomentum.length, 2);
  assert.equal(hwOnly.subSectorFrequency.length, 2);

  const empty = computeTrendsAnalytics([]);
  assert.equal(empty.summary.totalDeals, 0);
  assert.equal(empty.summary.medianValuationUsd, null);
  assert.equal(computeMedian([]), null);
});

test('accelerator <=$750K Seed checks bucket into Pre-Seed and corrupted Pre-Seed outliers are sanitized', () => {
  assert.equal(normalizeStageBucket('Seed', 500_000), 'Pre-Seed');
  assert.equal(normalizeStageBucket('Seed', 4_500_000), 'Seed');

  const result = computeTrendsAnalytics([
    {
      slug: 'yc-batch-co',
      name: 'YCBatchCo',
      macroDomain: '芯片与先进半导体',
      fundingRound: 'Seed',
      fundingAmountUsd: 500_000,
      fundingAnnouncedAt: '2026-02-15',
    },
    {
      slug: 'glitched-preseed',
      name: 'GlitchedPreSeed',
      macroDomain: '芯片与先进半导体',
      fundingRound: 'Pre-Seed',
      fundingAmountUsd: 145_000_000_000,
      fundingAnnouncedAt: '2026-08-05',
    },
    {
      slug: 'real-seed-co',
      name: 'RealSeedCo',
      macroDomain: '芯片与先进半导体',
      fundingRound: 'Seed',
      fundingAmountUsd: 5_000_000,
      fundingAnnouncedAt: '2026-08-12',
    },
  ]);

  // $145B pre-seed glitch must be excluded from totalCapitalUsd
  assert.equal(result.summary.totalCapitalUsd, 5_500_000);
  const preSeed = result.valuationLadder.find((s) => s.stage === 'Pre-Seed')!;
  const seed = result.valuationLadder.find((s) => s.stage === 'Seed')!;
  assert.equal(preSeed.marketMedianM, 2.8);
  assert.equal(seed.marketMedianM, 25);
});
