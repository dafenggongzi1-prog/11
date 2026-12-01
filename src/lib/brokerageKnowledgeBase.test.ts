import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBrokerageKnowledgeSynthesis } from './brokerageKnowledgeBase';
import { SUB_SECTORS } from './vcTaxonomy';
import type { CompanyRecord, KnowledgeCompanyNode } from '../types/starace';

function makeCompany(overrides: Partial<CompanyRecord> = {}): CompanyRecord {
  return {
    slug: 'astribot',
    name: '星尘智能 (Astribot)',
    legalEntity: '深圳星尘智能科技有限公司',
    websiteUrl: 'https://www.astribot.com',
    hq: 'Shenzhen, China',
    country: 'CN',
    aiCategory: 'AI_HARDWARE',
    verificationTier: 'VERIFIED_CORPUS',
    techStack: ['绳驱传动', 'VLA', '双臂灵巧操作'],
    foundedAt: '2022-12',
    oneLiner: '研发高灵巧绳驱人形机器人整机与全身力控系统',
    sector: '通用人形与仿生整机',
    batch: 'batch-2026',
    funding: {
      latest_round: 'Series A',
      amount: 50_000_000,
      currency: 'USD',
      announced_at: '2026-02-15',
      investors: ['蚂蚁集团', '启明创投'],
    },
    ...overrides,
  };
}

function makePeer(slug: string, subSector: string, country: string, amount: number): KnowledgeCompanyNode {
  return {
    slug,
    name: slug,
    hq: country === 'CN' ? 'Beijing, China' : 'San Francisco, USA',
    country,
    aiCategory: 'AI_HARDWARE',
    verificationTier: 'VERIFIED_CORPUS',
    techStack: ['VLA'],
    sector: subSector,
    macroDomain: '具身智能与机器人',
    subSector,
    oneLiner: 'Embodied robotics company',
    foundedAt: '2023-05',
    fundingRound: 'Series A',
    fundingAmountUsd: amount,
    fundingAnnouncedAt: '2026-01-20',
    investors: ['Sequoia'],
    claimCount: 4,
    signalCount: 2,
    comparableCount: 2,
    bmCoveragePct: 67,
    coveredModules: 4,
    missingModules: ['cost_structure', 'channels'],
    avgScore: 4.2,
  };
}

test('buildBrokerageKnowledgeSynthesis returns curated institutional briefs and peer benchmarking for robotics', () => {
  const company = makeCompany();
  const peers = [
    makePeer('astribot', '通用人形与仿生整机', 'CN', 50_000_000),
    makePeer('figure-ai', '通用人形与仿生整机', 'US', 200_000_000),
    makePeer('agibot', '通用人形与仿生整机', 'CN', 40_000_000),
  ];

  const synthesis = buildBrokerageKnowledgeSynthesis({
    company,
    subSector: '通用人形与仿生整机',
    macroDomain: '具身智能与机器人',
    allCompanies: peers,
  });

  assert.equal(synthesis.subSector, '通用人形与仿生整机');
  assert.ok(synthesis.briefs.length >= 3);
  assert.ok(synthesis.briefs.some((b) => b.institution.includes('中信证券') || b.institution.includes('中金')));
  assert.ok(synthesis.briefs.some((b) => b.region === 'GLOBAL'));
  assert.equal(synthesis.valueChain.length, 3);
  assert.equal(synthesis.peerMetrics.peerCount, 3);
  assert.equal(synthesis.peerMetrics.cnCount, 2);
  assert.equal(synthesis.peerMetrics.usCount, 1);
  assert.equal(synthesis.peerMetrics.medianFundingUsd, 50_000_000);
  assert.ok(synthesis.companyPositioningZh.includes('星尘智能'));
  assert.ok(synthesis.keyRiskConsensusZh.length >= 2);
});

test('buildBrokerageKnowledgeSynthesis produces rich institutional coverage for every atomic sub-sector', () => {
  const baseCompany = makeCompany({ funding: { latest_round: 'Seed', amount: 12_000_000 } });

  for (const sub of SUB_SECTORS) {
    const synthesis = buildBrokerageKnowledgeSynthesis({
      company: baseCompany,
      subSector: sub.name,
      macroDomain: '',
      allCompanies: [],
    });

    assert.equal(synthesis.subSector, sub.name);
    assert.ok(synthesis.briefs.length >= 3, `Expected >=3 brokerage briefs for ${sub.name}`);
    assert.equal(synthesis.valueChain.length, 3, `Expected 3 value chain stages for ${sub.name}`);
    assert.ok(synthesis.consensusSummaryZh.length > 20);
    assert.ok(synthesis.companyPositioningZh.length > 20);
    assert.ok(!/技术\s*RAG|未核对初版/.test(synthesis.consensusSummaryZh));
  }
});
