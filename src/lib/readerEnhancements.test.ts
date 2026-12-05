import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCompanyComparisonMatrix } from './companyCompare';
import {
  buildSmartCollections,
  countTier1Vcs,
  deleteFilterView,
  formatCompanyBriefMarkdown,
  formatComparisonCsv,
  formatComparisonMarkdown,
  formatVerbatimQuoteCitation,
  formatWeeklyResearchDigestMarkdown,
  loadSavedFilterViews,
  MAX_SAVED_VIEWS,
  saveFilterView,
  searchGlobalPalette,
  selectDirectPeers,
  selectWeeklyGuestSampleCompany,
} from './readerEnhancements';
import type { CompanyAnnotation, CompanyDossier, KnowledgeCompanyNode, SignalRecord } from '../types/starace';

function makeCompany(overrides: Partial<KnowledgeCompanyNode>): KnowledgeCompanyNode {
  return {
    slug: 'demo-co',
    name: 'Demo Co',
    sector: 'AI Infra',
    macroDomain: 'AI 算力与云基础设施',
    subSector: '推理云与 GPU 算力集群',
    hq: 'San Francisco, US',
    country: 'US',
    aiCategory: 'AI_SOFTWARE',
    verificationTier: 'VERIFIED_CORPUS',
    techStack: ['CUDA', 'Rust'],
    oneLiner: 'Serverless GPU inference cloud for production AI workloads.',
    fundingRound: 'Series B',
    fundingAmountUsd: 80_000_000,
    foundedAt: '2024',
    fundingAnnouncedAt: '2026-03-10',
    investors: ['Sequoia Capital', 'Benchmark'],
    bmCoveragePct: 82,
    coveredModules: 7,
    missingModules: [],
    claimCount: 18,
    signalCount: 4,
    comparableCount: 1,
    avgScore: 86,
    ...overrides,
  };
}

const FIXTURE_COMPANIES: KnowledgeCompanyNode[] = [
  makeCompany({
    slug: 'modal',
    name: 'Modal',
    subSector: '推理云与 GPU 算力集群',
    macroDomain: 'AI 算力与云基础设施',
    avgScore: 88,
    claimCount: 22,
    bmCoveragePct: 90,
    signalCount: 5,
    comparableCount: 1,
    fundingAnnouncedAt: '2026-02-14',
    investors: ['Redpoint', 'Sequoia Capital'],
  }),
  makeCompany({
    slug: 'together-ai',
    name: 'Together AI',
    subSector: '推理云与 GPU 算力集群',
    macroDomain: 'AI 算力与云基础设施',
    avgScore: 85,
    claimCount: 20,
    bmCoveragePct: 85,
    signalCount: 4,
    comparableCount: 3,
    fundingAnnouncedAt: '2025-11-01',
    investors: ['Kleiner Perkins', 'Coatue'],
  }),
  makeCompany({
    slug: 'fireworks',
    name: 'Fireworks AI',
    subSector: '推理云与 GPU 算力集群',
    macroDomain: 'AI 算力与云基础设施',
    avgScore: 83,
    claimCount: 16,
    bmCoveragePct: 78,
    signalCount: 3,
    comparableCount: 2,
    fundingAnnouncedAt: '2026-01-20',
    investors: ['Benchmark', 'Sequoia Capital'],
  }),
  makeCompany({
    slug: 'neuralink-peer',
    name: 'Precision Neuro',
    macroDomain: '前沿硬件、空间计算与生命科学',
    subSector: '脑机接口与神经工程 (BCI)',
    avgScore: 81,
    claimCount: 15,
    bmCoveragePct: 75,
    signalCount: 2,
    comparableCount: 1,
    fundingAnnouncedAt: '2026-04-02',
    investors: ['a16z', 'Founders Fund'],
  }),
  makeCompany({
    slug: 'cn-robot',
    name: '星尘具身',
    country: 'CN',
    hq: 'Shenzhen, CN',
    macroDomain: '机器人、工业制造与能源',
    subSector: '具身智能与人形机器人',
    avgScore: 79,
    claimCount: 14,
    bmCoveragePct: 70,
    signalCount: 1,
    comparableCount: 4,
    fundingAnnouncedAt: '2025-09-10',
    investors: ['红杉中国'],
  }),
];

test('selectWeeklyGuestSampleCompany is deterministic within the same ISO week and selects high-evidence company', () => {
  const monday = new Date('2026-12-07T08:00:00Z');
  const friday = new Date('2026-12-11T20:00:00Z');
  const r1 = selectWeeklyGuestSampleCompany(FIXTURE_COMPANIES, monday);
  const r2 = selectWeeklyGuestSampleCompany(FIXTURE_COMPANIES, friday);

  assert.ok(r1 && r2);
  assert.equal(r1.weekKey, r2.weekKey);
  assert.equal(r1.company.slug, r2.company.slug);
  assert.ok(r1.company.claimCount >= 12);
  assert.ok(r1.company.bmCoveragePct >= 65);
  assert.equal(selectWeeklyGuestSampleCompany([]), null);
});

test('searchGlobalPalette matches companies, sub-sectors, and institutional investors accurately', () => {
  const byName = searchGlobalPalette('modal', FIXTURE_COMPANIES);
  assert.equal(byName.companies[0]?.slug, 'modal');

  const bySubSector = searchGlobalPalette('脑机', FIXTURE_COMPANIES);
  assert.equal(bySubSector.subSectors[0]?.subSector, '脑机接口与神经工程 (BCI)');
  assert.equal(bySubSector.companies[0]?.slug, 'neuralink-peer');

  const byInvestor = searchGlobalPalette('Benchmark', FIXTURE_COMPANIES);
  assert.equal(byInvestor.investors[0]?.investor, 'Benchmark');
  assert.ok(byInvestor.companies.some((c) => c.slug === 'fireworks'));

  const empty = searchGlobalPalette('', FIXTURE_COMPANIES);
  assert.ok(empty.companies.length > 0);
  assert.ok(empty.subSectors.length > 0);
  assert.ok(empty.investors.length > 0);
});

test('countTier1Vcs and buildSmartCollections produce 4 transparent rule-based collections', () => {
  assert.equal(countTier1Vcs(['Sequoia Capital', 'Benchmark', 'Unknown']), 2);
  assert.equal(countTier1Vcs(['红杉中国']), 1);

  const cols = buildSmartCollections(FIXTURE_COMPANIES);
  assert.equal(cols.length, 4);
  const y2026 = cols.find((c) => c.id === 'y2026-high-score')!;
  assert.equal(y2026.totalCount, 3);
  const cnGap = cols.find((c) => c.id === 'cn-gap-opportunity')!;
  assert.ok(cnGap.topCompanies.every((c) => c.country !== 'CN' && c.comparableCount <= 2));
});

test('Saved Filter Views CRUD enforces max limit, deduplicates by name, and handles deletion', () => {
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };
  const baseFilters = {
    query: '',
    domain: 'ALL',
    subSector: 'ALL',
    region: 'ALL',
    aiCategory: 'ALL',
    round: 'ALL',
    investor: 'ALL',
    sortBy: 'score' as const,
    onlyFollowed: false,
    only2026: true,
    onlyPreSeriesC: false,
  };

  for (let i = 1; i <= MAX_SAVED_VIEWS + 2; i += 1) {
    saveFilterView(`视图 ${i}`, baseFilters, mockStorage);
  }
  const loaded = loadSavedFilterViews(mockStorage);
  assert.equal(loaded.length, MAX_SAVED_VIEWS);
  assert.equal(loaded[0].name, `视图 ${MAX_SAVED_VIEWS + 2}`);

  const afterDel = deleteFilterView(loaded[0].id, mockStorage);
  assert.equal(afterDel.length, MAX_SAVED_VIEWS - 1);
});

test('Comparison Markdown & CSV exporters format headers, scores, and RFC-4180 escaping cleanly', () => {
  const matrix = buildCompanyComparisonMatrix(FIXTURE_COMPANIES.slice(0, 3));
  const md = formatComparisonMarkdown(matrix, 'zh');
  assert.ok(md.includes('Modal vs Together AI vs Fireworks AI'));
  assert.ok(md.includes('| 对比维度 | Modal | Together AI | Fireworks AI |'));
  assert.ok(md.includes('综合对标分'));

  const csv = formatComparisonCsv(matrix);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('公司名称,Slug,综合对标分'));
  assert.ok(csv.includes('Modal,modal,'));
});

test('Verbatim quote citation, company brief markdown, direct peers, and weekly digest work cleanly', () => {
  const cite = formatVerbatimQuoteCitation({
    companyName: 'Modal',
    claimText: 'Sub-second cold starts for serverless GPU containers',
    quoteVerbatim: 'Modal boots custom container images in under a second.',
    sourceTitle: 'Modal Docs',
    sourceUrl: 'https://modal.com/docs',
    date: '2026-02-10',
  });
  assert.ok(cite.includes('Modal boots custom container images in under a second.'));
  assert.ok(cite.includes('https://modal.com/docs'));

  const peers = selectDirectPeers('modal', '推理云与 GPU 算力集群', 'AI 算力与云基础设施', FIXTURE_COMPANIES, 2);
  assert.equal(peers.length, 2);
  assert.ok(peers.every((p) => p.slug !== 'modal' && p.subSector === '推理云与 GPU 算力集群'));

  const dossierStub = {
    company: {
      slug: 'modal',
      name: 'Modal',
      legalEntity: 'Modal Labs Inc.',
      websiteUrl: 'https://modal.com',
      sector: 'AI Infra',
      batch: '2026',
      hq: 'New York, US',
      country: 'US',
      oneLiner: 'Serverless GPU cloud.',
      foundedAt: '2021',
      funding: {
        latest_round: 'Series B',
        amount: 80_000_000,
        investors: ['Redpoint'],
      },
    },
    macroDomain: 'AI 算力与云基础设施',
    subSector: '推理云与 GPU 算力集群',
    bmProfile: {
      companySlug: 'modal',
      generatedAt: '2026-12-01',
      modules: {
        revenue_pricing: { status: 'COVERED', claimCount: 4, missingTypes: [] },
      },
    },
    bmCoveragePct: 90,
    article: null,
    claims: [
      {
        id: 'cl-1',
        claimText: '按秒计费冷启动低于 1 秒',
        quoteVerbatim: 'Sub-second container cold starts.',
        sourceUrl: 'https://modal.com',
      },
    ],
    signals: [],
    relatedCompanies: [],
  } as unknown as CompanyDossier;

  const brief = formatCompanyBriefMarkdown(dossierStub);
  assert.ok(brief.includes('# Modal · 商业模式与投研简报'));
  assert.ok(brief.includes('revenue_pricing'));
  assert.ok(brief.includes('Series B'));

  const digest = formatWeeklyResearchDigestMarkdown({
    userDisplayName: '张投研',
    followedCompanies: FIXTURE_COMPANIES.slice(0, 2),
    recentSignals: [
      {
        id: 'sig-1',
        companySlug: 'modal',
        companyName: 'Modal',
        signalType: 'PRICING_CHANGE',
        summary: '推出按量计费企业 GPU 预留阶梯折扣',
        detectedAt: '2026-12-03',
        status: 'CONFIRMED',
      } as unknown as SignalRecord,
    ],
    notes: [
      {
        id: 'ann-1',
        companySlug: 'modal',
        companyName: 'Modal',
        anchorId: 'overview',
        anchorLabel: '商业模式',
        quoteText: 'Sub-second cold starts',
        comment: '冷启动体验显著领先传统云厂商',
        annotationKind: 'COMMENT',
      } as unknown as CompanyAnnotation,
    ],
    generatedDate: '2026-12-04',
  });
  assert.ok(digest.includes('Starter Race 个人投研周报 · 2026-12-04'));
  assert.ok(digest.includes('Modal'));
  assert.ok(digest.includes('冷启动体验显著领先传统云厂商'));
});
