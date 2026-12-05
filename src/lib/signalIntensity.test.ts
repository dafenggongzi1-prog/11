import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildKnowledgeMapHierarchy,
  computeKnowledgeReconstructionDiagnostics,
  computeRecencyWeight,
  computeSignalIntensityMatrix,
  normalizeSignalTypeCategory,
  type DomainSummaryInput,
} from './signalIntensity';
import type { KnowledgeCompanyNode, SignalRecord } from '../types/starace';

const SAMPLE_DOMAINS: DomainSummaryInput[] = [
  {
    id: 'ai-infra',
    name: 'AI 基础设施与基础模型',
    description: '推理云、算力集群与大模型底座',
    companyCount: 120,
    claimCount: 450,
    signalCount: 42,
    avgBmCoveragePct: 74,
  },
  {
    id: 'robotics',
    name: '具身智能与机器人',
    description: '人形本体、VLA 大脑与灵巧手',
    companyCount: 80,
    claimCount: 210,
    signalCount: 18,
    avgBmCoveragePct: 38,
  },
  {
    id: 'silicon',
    name: '芯片与先进半导体',
    description: '云端 ASIC 与硅光互联',
    companyCount: 60,
    claimCount: 160,
    signalCount: 9,
    avgBmCoveragePct: 55,
  },
];

const SAMPLE_COMPANIES: KnowledgeCompanyNode[] = [
  {
    slug: 'modal',
    name: 'Modal',
    sector: 'Inference Cloud',
    macroDomain: 'AI 基础设施与基础模型',
    subSector: '推理云与 GPU 算力集群',
    hq: 'New York, US',
    country: 'US',
    aiCategory: 'AI_SOFTWARE',
    verificationTier: 'VERIFIED_CORPUS',
    techStack: ['CUDA', 'Rust'],
    oneLiner: 'Serverless GPU cloud',
    fundingRound: 'Series B',
    fundingAmountUsd: 75_000_000,
    valuationUsd: 500_000_000,
    foundedAt: '2021-09',
    fundingAnnouncedAt: '2026-11-28',
    investors: ['Accel'],
    bmCoveragePct: 80,
    coveredModules: 5,
    missingModules: ['cost_structure'],
    claimCount: 18,
    signalCount: 5,
    comparableCount: 3,
    avgScore: 4.5,
  },
  {
    slug: 'figure-ai',
    name: 'Figure AI',
    sector: 'Humanoid',
    macroDomain: '具身智能与机器人',
    subSector: '人形机器人整机',
    hq: 'Sunnyvale, US',
    country: 'US',
    aiCategory: 'AI_HARDWARE',
    verificationTier: 'VERIFIED_CORPUS',
    techStack: ['VLA', 'Actuators'],
    oneLiner: 'General-purpose humanoid robot',
    fundingRound: 'Series C',
    fundingAmountUsd: 675_000_000,
    valuationUsd: 2_600_000_000,
    foundedAt: '2022-05',
    fundingAnnouncedAt: '2026-11-30',
    investors: ['OpenAI'],
    bmCoveragePct: 35,
    coveredModules: 2,
    missingModules: ['revenue_model', 'cost_structure', 'channels'],
    claimCount: 9,
    signalCount: 4,
    comparableCount: 2,
    avgScore: 4.1,
  },
  {
    slug: 'avicena',
    name: 'Avicena',
    sector: 'Optical Interconnect',
    macroDomain: '芯片与先进半导体',
    subSector: '光互联与硅光芯片',
    hq: 'Mountain View, US',
    country: 'US',
    aiCategory: 'AI_HARDWARE',
    verificationTier: 'VERIFIED_CORPUS',
    techStack: ['MicroLED'],
    oneLiner: 'Ultra-low power optical links',
    fundingRound: 'Series B',
    fundingAmountUsd: 100_000_000,
    valuationUsd: null,
    foundedAt: '2019-01',
    fundingAnnouncedAt: '2026-08-01',
    investors: ['Tiger Global'],
    bmCoveragePct: 55,
    coveredModules: 3,
    missingModules: ['channels', 'cost_structure'],
    claimCount: 7,
    signalCount: 2,
    comparableCount: 1,
    avgScore: 3.9,
  },
];

const SAMPLE_SIGNALS: SignalRecord[] = [
  {
    id: 's1',
    companySlug: 'figure-ai',
    companyName: 'Figure AI',
    signalType: 'FUNDING',
    sourceClass: 'Tier-1 Media',
    title: 'Figure AI closes fresh strategic funding for manufacturing scale',
    sourceUrl: 'https://example.com/1',
    summary: 'Fresh funding',
    occurredAt: '2026-12-03',
    detectedAt: '2026-12-03',
    confidence: 'HIGH',
    reviewStatus: 'APPROVED',
    priorityBand: 'P0',
  },
  {
    id: 's2',
    companySlug: 'figure-ai',
    companyName: 'Figure AI',
    signalType: 'PRODUCT_LAUNCH',
    sourceClass: 'Official Blog',
    title: 'Figure 03 autonomous factory line deployment update',
    sourceUrl: 'https://example.com/2',
    summary: 'Product launch',
    occurredAt: '2026-12-01',
    detectedAt: '2026-12-01',
    confidence: 'HIGH',
    reviewStatus: 'APPROVED',
    priorityBand: 'P1',
  },
  {
    id: 's3',
    companySlug: 'modal',
    companyName: 'Modal',
    signalType: 'PRICING_CHANGE',
    sourceClass: 'Pricing Page',
    title: 'Modal updates H200 serverless per-second pricing tiers',
    sourceUrl: 'https://example.com/3',
    summary: 'Pricing update',
    occurredAt: '2026-11-22',
    detectedAt: '2026-11-22',
    confidence: 'HIGH',
    reviewStatus: 'APPROVED',
    priorityBand: 'P1',
  },
  {
    id: 's4',
    companySlug: 'avicena',
    companyName: 'Avicena',
    signalType: 'FUNDING',
    sourceClass: 'Press Release',
    title: 'Avicena older financing announcement',
    sourceUrl: 'https://example.com/4',
    summary: 'Older financing',
    occurredAt: '2026-07-10',
    detectedAt: '2026-07-10',
    confidence: 'MEDIUM',
    reviewStatus: 'APPROVED',
    priorityBand: 'P2',
  },
];

test('computeRecencyWeight decays monotonically with age and handles invalid values safely', () => {
  const w0 = computeRecencyWeight(0);
  const w7 = computeRecencyWeight(7);
  const w21 = computeRecencyWeight(21);
  const w90 = computeRecencyWeight(90);

  assert.equal(w0, 1);
  assert.ok(w0 > w7 && w7 > w21 && w21 > w90);
  assert.ok(Math.abs(w21 - 0.5) < 1e-6);
  assert.ok(Number.isFinite(computeRecencyWeight(-5)));
});

test('normalizeSignalTypeCategory classifies funding, pricing, launch, partnership, and fallback', () => {
  assert.equal(normalizeSignalTypeCategory('FUNDING'), 'FUNDING');
  assert.equal(normalizeSignalTypeCategory('pricing_update'), 'PRICING_CHANGE');
  assert.equal(normalizeSignalTypeCategory('PRODUCT_LAUNCH'), 'PRODUCT_LAUNCH');
  assert.equal(normalizeSignalTypeCategory('STRATEGIC_PARTNERSHIP'), 'PARTNERSHIP');
  assert.equal(normalizeSignalTypeCategory('GENERAL_NEWS'), 'OTHER');
});

test('computeSignalIntensityMatrix ranks domains with fresher high-priority signals highest', () => {
  const res = computeSignalIntensityMatrix({
    domains: SAMPLE_DOMAINS,
    companies: SAMPLE_COMPANIES,
    signals: SAMPLE_SIGNALS,
    windowKey: 'ALL',
    signalTypeFilter: 'ALL',
    referenceDate: '2026-12-04',
  });

  assert.equal(res.rows.length, 3);
  assert.equal(res.totalMatchedSignals, 4);
  // Robotics has two ultra-fresh signals (1 day old P0 FUNDING + 3 days old P1 LAUNCH)
  assert.equal(res.hottestDomainName, '具身智能与机器人');
  assert.equal(res.hottestIntensityScore, 100);

  const roboticsRow = res.rows.find((r) => r.domainId === 'robotics')!;
  const bucket7d = roboticsRow.cells.find((c) => c.bucketId === '0_7d')!;
  assert.equal(bucket7d.count, 2);
  assert.equal(roboticsRow.structuralHealth, 'GAP_ALERT');

  const siliconRow = res.rows.find((r) => r.domainId === 'silicon')!;
  const bucketOld = siliconRow.cells.find((c) => c.bucketId === '90d_plus')!;
  assert.equal(bucketOld.count, 1);
});

test('computeSignalIntensityMatrix respects time window and signal type filters accurately', () => {
  const only30d = computeSignalIntensityMatrix({
    domains: SAMPLE_DOMAINS,
    companies: SAMPLE_COMPANIES,
    signals: SAMPLE_SIGNALS,
    windowKey: '30d',
    signalTypeFilter: 'ALL',
    referenceDate: '2026-12-04',
  });
  // Excludes Avicena's July signal
  assert.equal(only30d.totalMatchedSignals, 3);

  const onlyPricing = computeSignalIntensityMatrix({
    domains: SAMPLE_DOMAINS,
    companies: SAMPLE_COMPANIES,
    signals: SAMPLE_SIGNALS,
    windowKey: 'ALL',
    signalTypeFilter: 'PRICING_CHANGE',
    referenceDate: '2026-12-04',
  });
  assert.equal(onlyPricing.totalMatchedSignals, 1);
  assert.equal(onlyPricing.hottestDomainName, 'AI 基础设施与基础模型');
});

test('buildKnowledgeMapHierarchy and diagnostics construct valid 3-tier hierarchy and gap priorities', () => {
  const matrix = computeSignalIntensityMatrix({
    domains: SAMPLE_DOMAINS,
    companies: SAMPLE_COMPANIES,
    signals: SAMPLE_SIGNALS,
    windowKey: 'ALL',
    signalTypeFilter: 'ALL',
    referenceDate: '2026-12-04',
  });

  const hierarchy = buildKnowledgeMapHierarchy({ matrix });
  assert.equal(hierarchy.children.length, 3);
  assert.equal(hierarchy.totalCompanies, 260);
  assert.equal(hierarchy.totalSubSectors, 3);

  const diag = computeKnowledgeReconstructionDiagnostics({ matrix });
  assert.equal(diag.totalMacroDomains, 3);
  assert.ok(diag.balanceEntropyPct > 80 && diag.balanceEntropyPct <= 100);
  assert.equal(diag.hottestDomains[0].domainName, '具身智能与机器人');
  // Robotics has lowest BM coverage (35%) AND highest intensity (100) -> #1 collection gap priority
  assert.equal(diag.priorityGapSubSectors[0].subSector, '人形机器人整机');
});

test('computeSignalIntensityMatrix handles empty signals without NaN', () => {
  const res = computeSignalIntensityMatrix({
    domains: SAMPLE_DOMAINS,
    companies: SAMPLE_COMPANIES,
    signals: [],
    windowKey: '30d',
    signalTypeFilter: 'FUNDING',
    referenceDate: '2026-12-04',
  });
  assert.equal(res.totalMatchedSignals, 0);
  assert.equal(res.hottestDomainName, null);
  for (const row of res.rows) {
    assert.ok(Number.isFinite(row.intensityScore));
    assert.equal(row.intensityScore, 0);
  }
});
