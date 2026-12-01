import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { StaraceCorpus } from '../types/starace';
import { buildKnowledgeTree, computeBmCoverage } from './knowledgeTree';

const corpusPath = path.resolve(process.cwd(), 'data/starace-corpus.json');
const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf-8')) as StaraceCorpus;

test('computeBmCoverage calculates percentage and missing modules deterministically', () => {
  const cov = computeBmCoverage({
    companySlug: 'demo',
    generatedAt: '2026-11-26',
    modules: {
      value_proposition: { status: 'COVERED', claimCount: 3, missingTypes: [] },
      customer_segments: { status: 'COVERED', claimCount: 2, missingTypes: [] },
      channels: { status: 'COVERED', claimCount: 1, missingTypes: [] },
      revenue_model: { status: 'PARTIAL', claimCount: 1, missingTypes: ['REVENUE'] },
      cost_structure: { status: 'UNKNOWN', claimCount: 0, missingTypes: ['COST'] },
      defensibility: { status: 'UNKNOWN', claimCount: 0, missingTypes: ['MOAT'] },
    },
  });
  assert.equal(cov.coveredCount, 3);
  assert.equal(cov.coveragePct, 59);
  assert.deepEqual(cov.missingModules, ['revenue_model', 'cost_structure', 'defensibility']);
});

test('buildKnowledgeTree classifies all 90 companies into 5 macro domains and supports RAG auto-reconstruction', () => {
  const baseline = buildKnowledgeTree(corpus, { useRagAutoReconstruct: false });
  assert.equal(baseline.tree.totalCompanies, corpus.companies.length);
  assert.ok(baseline.tree.totalDomains >= 4);
  assert.equal(baseline.tree.mode, 'RULE_BASELINE');

  const reconstructed = buildKnowledgeTree(corpus, { useRagAutoReconstruct: true });
  assert.equal(reconstructed.tree.totalCompanies, corpus.companies.length);
  assert.equal(reconstructed.tree.mode, 'RAG_AUTO_RECONSTRUCTED');
  assert.ok(reconstructed.tree.reconstructionLog.length >= 1);
  assert.ok(reconstructed.tree.avgBmCoveragePct > 0 && reconstructed.tree.avgBmCoveragePct <= 100);
  // Canonical sub-sector consolidation: <= 44 atomic institutional tracks instead of single-company leaves
  assert.ok(
    reconstructed.tree.totalSubSectors <= 44,
    `Expected <= 44 canonical sub-sectors, got ${reconstructed.tree.totalSubSectors}`
  );
  assert.equal(reconstructed.domainLookup.get('cursor')?.subSector, 'AI 编程与软件工程智能体');
  assert.equal(reconstructed.domainLookup.get('lambda')?.subSector, '推理云与 GPU 算力集群');
  assert.equal(reconstructed.domainLookup.get('databricks')?.subSector, '数据基础设施与现代数据库');
});

test('buildKnowledgeTree supports re-parenting a sub-sector leaf to another macro domain', () => {
  const baseline = buildKnowledgeTree(corpus, { useRagAutoReconstruct: false });
  const targetDomainName = '开发者工具与 Agent 工程';
  const movedSubSector = '数据基础设施与现代数据库';

  const beforeTarget = baseline.tree.domains.find((d) => d.name === targetDomainName);
  const beforeSource = baseline.tree.domains.find((d) => d.name === 'AI 基础设施与基础模型');
  const movedLeafBefore = beforeSource?.subSectors.find((s) => s.name === movedSubSector);
  assert.ok(movedLeafBefore && movedLeafBefore.companies.length > 0);

  const reparented = buildKnowledgeTree(corpus, {
    useRagAutoReconstruct: false,
    subSectorParentOverrides: {
      [movedSubSector]: targetDomainName,
      '__proto__': targetDomainName,
    },
  });

  const afterTarget = reparented.tree.domains.find((d) => d.name === targetDomainName);
  const movedLeafAfter = afterTarget?.subSectors.find((s) => s.name === movedSubSector);
  assert.ok(movedLeafAfter, 'Moved sub-sector should appear under target macro domain');
  assert.equal(movedLeafAfter.isReparented, true);
  assert.equal(movedLeafAfter.defaultMacroDomain, 'AI 基础设施与基础模型');
  assert.equal(movedLeafAfter.companies.length, movedLeafBefore.companies.length);
  assert.equal(
    afterTarget!.companyCount,
    (beforeTarget?.companyCount ?? 0) + movedLeafBefore.companies.length
  );
  assert.equal(reparented.domainLookup.get('databricks')?.macroDomain, targetDomainName);
  assert.deepEqual(reparented.tree.subSectorParentOverrides, {
    [movedSubSector]: targetDomainName,
  });
});

