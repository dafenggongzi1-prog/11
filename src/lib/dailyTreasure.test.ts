import test from 'node:test';
import assert from 'node:assert/strict';
import { selectDailyTreasureQueue } from './dailyTreasure';
import type { KnowledgeCompanyNode } from '../types/starace';

function makeNode(
  partial: Partial<KnowledgeCompanyNode> & { slug: string; name: string },
): KnowledgeCompanyNode {
  return {
    slug: partial.slug,
    name: partial.name,
    country: partial.country ?? 'US',
    hq: partial.hq ?? 'San Francisco, US',
    sector: partial.sector ?? 'AI Infrastructure',
    aiCategory: partial.aiCategory ?? 'AI_SOFTWARE',
    verificationTier: partial.verificationTier ?? 'VERIFIED_CORPUS',
    techStack: partial.techStack ?? ['CUDA', 'PyTorch'],
    coveredModules: partial.coveredModules ?? 5,
    macroDomain: partial.macroDomain ?? 'AI 基础设施与基础模型',
    subSector: partial.subSector ?? '基础大模型与多模态前沿架构',
    oneLiner: partial.oneLiner ?? 'Frontier startup',
    fundingRound: partial.fundingRound ?? 'SERIES_A',
    fundingAmountUsd: partial.fundingAmountUsd ?? 45_000_000,
    fundingAnnouncedAt: partial.fundingAnnouncedAt ?? '2025-05-01',
    investors: partial.investors ?? ['a16z', 'Sequoia Capital'],
    bmCoveragePct: partial.bmCoveragePct ?? 85,
    missingModules: partial.missingModules ?? [],
    claimCount: partial.claimCount ?? 14,
    signalCount: partial.signalCount ?? 4,
    comparableCount: partial.comparableCount ?? 5,
    avgScore: partial.avgScore ?? 4.5,
    reclusteredByRag: false,
    batch: partial.batch ?? 'seed-historical',
  };
}

test('selectDailyTreasureQueue prioritizes high-scoring newly-mined companies first', () => {
  const refDate = new Date('2026-06-15T00:00:00Z');
  const companies = [
    makeNode({
      slug: 'old-giant',
      name: 'Old Giant',
      fundingAnnouncedAt: '2024-02-01',
      avgScore: 4.9,
      claimCount: 30,
    }),
    makeNode({
      slug: 'fresh-low-score',
      name: 'Fresh Weak',
      fundingAnnouncedAt: '2026-06-12',
      avgScore: 1.5,
      bmCoveragePct: 10,
      claimCount: 1,
      fundingAmountUsd: 500_000,
      investors: [],
    }),
    makeNode({
      slug: 'fresh-gem-a',
      name: 'Fresh Gem A',
      fundingAnnouncedAt: '2026-06-10',
      avgScore: 4.6,
      bmCoveragePct: 90,
      claimCount: 16,
      batch: 'wf-global-6region-hardtech',
    }),
  ];

  const result = selectDailyTreasureQueue(companies, { referenceDate: refDate });
  assert.equal(result.hasNewDiscoveries, true);
  assert.equal(result.primary?.company.slug, 'fresh-gem-a');
  assert.equal(result.primary?.source, 'NEW_DISCOVERY');
  // Historical high-score company follows cleanly behind the newly-mined picks
  assert.ok(result.queue.some((item) => item.company.slug === 'old-giant' && item.source === 'HISTORICAL_ROTATION'));
});

test('selectDailyTreasureQueue rotates deterministically by day through historical pool when no new companies exist', () => {
  const pool = [
    makeNode({ slug: 'hist-1', name: 'Hist 1', fundingAnnouncedAt: '2024-03-01', avgScore: 4.8 }),
    makeNode({ slug: 'hist-2', name: 'Hist 2', fundingAnnouncedAt: '2024-04-01', avgScore: 4.7 }),
    makeNode({ slug: 'hist-3', name: 'Hist 3', fundingAnnouncedAt: '2024-05-01', avgScore: 4.6 }),
    makeNode({ slug: 'hist-4', name: 'Hist 4', fundingAnnouncedAt: '2024-06-01', avgScore: 4.5 }),
  ];

  const day1 = selectDailyTreasureQueue(pool, { referenceDate: new Date('2026-11-30T00:00:00Z') });
  const day2 = selectDailyTreasureQueue(pool, { referenceDate: new Date('2026-12-01T00:00:00Z') });
  const day1Again = selectDailyTreasureQueue(pool, { referenceDate: new Date('2026-11-30T12:30:00Z') });

  assert.equal(day1.hasNewDiscoveries, false);
  assert.equal(day1.primary?.source, 'HISTORICAL_ROTATION');
  assert.equal(day1.primary?.company.slug, day1Again.primary?.company.slug);
  assert.notEqual(day1.primary?.company.slug, day2.primary?.company.slug);
  assert.equal(day1.queue.length, 4);
});
