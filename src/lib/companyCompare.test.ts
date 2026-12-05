import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COMPARE_COMPANIES,
  buildCompanyComparisonMatrix,
  toggleCompareSlug,
} from './companyCompare';
import type { KnowledgeCompanyNode } from '../types/starace';

function makeCompany(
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
    techStack: partial.techStack ?? ['CUDA', 'Rust'],
    coveredModules: partial.coveredModules ?? 5,
    macroDomain: partial.macroDomain ?? 'AI 基础设施与基础模型',
    subSector: partial.subSector ?? 'AI 推理引擎与异构算力优化',
    oneLiner: partial.oneLiner ?? 'High-throughput inference runtime',
    fundingRound: partial.fundingRound ?? 'SERIES_A',
    fundingAmountUsd: partial.fundingAmountUsd ?? 40_000_000,
    valuationUsd: partial.valuationUsd ?? 220_000_000,
    fundingAnnouncedAt: partial.fundingAnnouncedAt ?? '2026-03-10',
    investors: partial.investors ?? ['Sequoia Capital', 'a16z'],
    bmCoveragePct: partial.bmCoveragePct ?? 83,
    missingModules: partial.missingModules ?? [],
    claimCount: partial.claimCount ?? 15,
    signalCount: partial.signalCount ?? 4,
    comparableCount: partial.comparableCount ?? 4,
    avgScore: partial.avgScore ?? 4.5,
    reclusteredByRag: false,
    batch: partial.batch ?? 'seed',
  };
}

test('toggleCompareSlug adds, removes, and respects MAX_COMPARE_COMPANIES window', () => {
  let list: string[] = [];
  list = toggleCompareSlug(list, 'a');
  list = toggleCompareSlug(list, 'b');
  list = toggleCompareSlug(list, 'c');
  list = toggleCompareSlug(list, 'd');
  assert.deepEqual(list, ['a', 'b', 'c', 'd']);
  assert.equal(list.length, MAX_COMPARE_COMPANIES);

  // Adding a 5th shifts out the oldest
  list = toggleCompareSlug(list, 'e');
  assert.deepEqual(list, ['b', 'c', 'd', 'e']);

  // Clicking existing removes it
  list = toggleCompareSlug(list, 'c');
  assert.deepEqual(list, ['b', 'd', 'e']);
});

test('buildCompanyComparisonMatrix computes leaders, shared investors, and editorial takeaway', () => {
  const c1 = makeCompany({
    slug: 'alpha-infer',
    name: 'Alpha Infer',
    fundingAmountUsd: 80_000_000,
    bmCoveragePct: 92,
    claimCount: 22,
    avgScore: 4.8,
    investors: ['Sequoia Capital', 'Benchmark'],
  });
  const c2 = makeCompany({
    slug: 'beta-infer',
    name: 'Beta Infer',
    fundingAmountUsd: 35_000_000,
    bmCoveragePct: 75,
    claimCount: 12,
    avgScore: 4.2,
    investors: ['Sequoia Capital', 'Founders Fund'],
  });

  const matrix = buildCompanyComparisonMatrix([c1, c2]);
  assert.equal(matrix.rows.length, 2);
  assert.equal(matrix.sameSubSector, true);
  assert.equal(matrix.topScoreSlug, 'alpha-infer');
  assert.equal(matrix.topFundingSlug, 'alpha-infer');
  assert.equal(matrix.topCoverageSlug, 'alpha-infer');
  assert.deepEqual(matrix.sharedInvestors, ['Sequoia Capital']);
  assert.ok(matrix.editorialTakeawayZh.includes('Sequoia Capital'));
});
