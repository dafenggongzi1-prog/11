import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScienceAnalysisConclusions } from './scienceConclusions';
import type {
  CompanyRecord,
  CompanyTechAssessment,
  ScienceResearchPayload,
} from '../types/starace';

const SAMPLE_COMPANY: CompanyRecord = {
  slug: 'ayar-labs',
  name: 'Ayar Labs',
  legalEntity: 'Ayar Labs, Inc.',
  websiteUrl: 'https://ayarlabs.com',
  hq: 'San Jose, USA',
  country: 'US',
  aiCategory: 'AI_HARDWARE',
  verificationTier: 'VERIFIED_CORPUS',
  techStack: ['Silicon Photonics', 'Optical I/O', 'CPO'],
  foundedAt: '2015-06',
  oneLiner: 'In-package optical I/O chiplets replacing electrical interconnects for AI clusters.',
  sector: '光互联与硅光芯片',
  batch: 'batch-2026',
  funding: {
    latest_round: 'Series C',
    amount: 155_000_000,
    currency: 'USD',
    announced_at: '2025-12-01',
    investors: ['NVIDIA', 'AMD'],
  },
};

const SAMPLE_SCIENCE: ScienceResearchPayload = {
  companySlug: 'ayar-labs',
  companyName: 'Ayar Labs',
  subSector: '光互联与硅光芯片',
  queryUsed: 'silicon photonics optical interconnect co-packaged optics AI cluster',
  source: 'LIVE_ARXIV',
  fetchedAt: '2026-11-29 17:00',
  livePapersCount: 4,
  papers: [
    {
      id: 'arxiv:2601.01234',
      title: 'Terabit-Scale Co-Packaged Silicon Photonics for Disaggregated AI Clusters',
      authors: ['A. Researcher', 'B. Engineer'],
      publishedAt: '2026-01-18',
      source: 'arXiv',
      categories: ['physics.optics', 'cs.AR'],
      summary: 'Demonstrates 4 Tbps bidirectional optical I/O at sub-2 pJ/bit energy efficiency.',
      url: 'https://arxiv.org/abs/2601.01234',
      pdfUrl: 'https://arxiv.org/pdf/2601.01234',
    },
  ],
  technicalSynthesisZh: '已实时对接 arXiv 检索光互联前沿论文。',
  researchDirections: ['硅光共封装互联 (CPO)', '光学 I/O Chiplet'],
};

const SAMPLE_TECH: CompanyTechAssessment = {
  companySlug: 'ayar-labs',
  companyName: 'Ayar Labs',
  aiCategory: 'AI_HARDWARE',
  evaluatedAt: '2026-11-29T17:00:00Z',
  progressStage: 'ENGINEERING_PILOT',
  progressLabelZh: '工程试点与标杆客户验证期',
  progressLabelEn: 'Engineering Pilot',
  progressRationale: '已完成硅光芯粒流片验证并进入头部客户导入阶段。',
  capabilityLevel: 'L4',
  capabilityLabelZh: 'L4 · 范式定义级',
  capabilityLabelEn: 'L4 · Paradigm Definer',
  capabilityScore: 91,
  techDirections: [
    {
      docId: 'doc-cpo',
      titleZh: '硅光共封装与光互联引擎',
      titleEn: 'Silicon Photonics & CPO',
      aiCategory: 'AI_HARDWARE',
      trlRange: 'TRL 6–7',
      relevancePct: 94,
      matchedTags: ['photonics', 'CPO'],
      summaryZh: '面向超大规模集群的共封装光学互连技术。',
      summaryEn: 'Co-packaged optical interconnects for hyperscale AI.',
    },
  ],
  taxonomyReview: {
    currentMacroDomain: 'AI 芯片、光互联与先进封装',
    currentSubSector: '光互联与硅光芯片',
    recommendedMacroDomain: 'AI 芯片、光互联与先进封装',
    recommendedSubSector: '光互联与硅光芯片',
    isMismatch: false,
    confidencePct: 96,
    rationale: '分类完全一致',
    supportingTechIds: ['doc-cpo'],
  },
  paperPatentAnalysis: {
    papers: [
      {
        id: 'kb-p1',
        title: 'Monolithic Silicon Photonics for High-Radix Interconnects',
        venue: 'OFC / JLT',
        year: '2025',
        authorsOrTeam: 'MIT & UC Berkeley Optical Group',
        citationImpact: '高引核心文献',
        origin: 'DOMAIN_KB',
        coreContributionZh: '验证了单片集成微环调制器的低功耗互联可行性。',
        productRelevanceZh: '直接对应光互联 I/O 芯粒架构。',
      },
    ],
    patents: [
      {
        patentNo: 'US11892345B2',
        title: 'Multi-wavelength Optical Transceiver Chiplet',
        jurisdiction: 'US',
        status: 'GRANTED',
        filingYear: '2023',
        origin: 'DOMAIN_KB',
        coreClaimZh: '多波长激光源与硅光微环阵列的低损耗耦合结构。',
        moatAnalysisZh: '构建了晶圆级光学封装的核心结构专利壁垒。',
        riskOrWhitespaceZh: '需核查海外 FTO 自由实施范围。',
      },
    ],
    academicDepthScore: 89,
    patentMoatScore: 90,
    translationVelocityZh: '高速转化（前沿顶会论文到工程样机周期 < 12 个月）',
    ipSynthesisZh: '学术深度与专利壁垒双强。',
    ipRiskAlerts: ['核查海外 FTO 与晶圆厂封装工艺许可范围'],
  },
};

test('buildScienceAnalysisConclusions produces frontier verdict and 4 structured conclusions with live arXiv data', () => {
  const result = buildScienceAnalysisConclusions({
    company: SAMPLE_COMPANY,
    subSector: '光互联与硅光芯片',
    scienceResearch: SAMPLE_SCIENCE,
    techAssessment: SAMPLE_TECH,
  });

  assert.equal(result.verdictLevel, 'FRONTIER_BREAKTHROUGH');
  assert.ok(result.evidenceStrengthScore >= 85);
  assert.ok(result.literatureSourceLabelZh.includes('arXiv'));
  assert.ok(result.literatureRecencyLabelZh.includes('2026'));
  assert.equal(result.conclusions.length, 4);
  assert.ok(result.executiveConclusionZh.includes('Ayar Labs'));
  assert.ok(result.executiveConclusionZh.includes('Terabit-Scale'));
  assert.ok(result.keyScientificThemes.length >= 2);
  assert.ok(!/技术\s*RAG/.test(result.executiveConclusionZh));
});

test('buildScienceAnalysisConclusions gracefully degrades when live science payload is null', () => {
  const result = buildScienceAnalysisConclusions({
    company: SAMPLE_COMPANY,
    subSector: '光互联与硅光芯片',
    scienceResearch: null,
    techAssessment: null,
  });

  assert.equal(result.conclusions.length, 4);
  assert.ok(result.evidenceStrengthScore >= 45 && result.evidenceStrengthScore <= 98);
  assert.ok(result.executiveConclusionZh.length > 30);
});
