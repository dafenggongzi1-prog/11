import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCommentGovernanceMetrics,
  evaluateCommentGovernance,
  extractCommentFacets,
  filterAndSortAdminComments,
  toAdminManagedCommentFromAnnotation,
  toAdminManagedCommentFromDiscussion,
} from './commentGovernance';
import {
  buildFomoSpotlightCard,
  maskSensitiveCompanyName,
  maskSensitiveText,
  pickNextSpotlightIndex,
} from './fomoSpotlight';
import type {
  CompanyAnnotation,
  CompanyDiscussionTopic,
  KnowledgeCompanyNode,
} from '../types/starace';

test('evaluateCommentGovernance flags spam, personal attacks, external links, and clean text accurately', () => {
  const highSpam = evaluateCommentGovernance('免费领资料请加微信 vx: promo_888 内部返利群');
  assert.equal(highSpam.riskLevel, 'HIGH');
  assert.ok(highSpam.riskFlags.length >= 1);

  const mediumLink = evaluateCommentGovernance('参考这篇拆解 https://example.com/report-2026');
  assert.equal(mediumLink.riskLevel, 'MEDIUM');
  assert.ok(mediumLink.riskFlags.some((f) => f.includes('外部')));

  const clean = evaluateCommentGovernance(
    'Cursor 的核心护城河在于编辑器上下文索引与低延迟 Tab 补全，而非单纯套壳大模型。',
  );
  assert.equal(clean.riskLevel, 'LOW');
  assert.equal(clean.riskFlags.length, 0);
});

test('filterAndSortAdminComments orders pinned first, then active high-risk, and supports company/user filters', () => {
  const ann1: CompanyAnnotation = {
    id: 'a1',
    companySlug: 'cursor',
    companyName: 'Cursor',
    anchorId: 'overview:summary',
    anchorLabel: '概览',
    quoteText: 'AI-native code editor',
    comment: '很好的产品判断，商业化转化路径非常清晰。',
    authorId: 'u1',
    authorName: 'Alice',
    authorBadge: '投资人',
    pinned: true,
    status: 'ACTIVE',
    createdAt: '2026-03-01 10:00',
    replies: [],
  };
  const ann2: CompanyAnnotation = {
    id: 'a2',
    companySlug: 'cursor',
    companyName: 'Cursor',
    anchorId: 'overview:summary',
    anchorLabel: '概览',
    quoteText: 'Cursor',
    comment: '扫码领免费资料，加微信 vx: abc1234',
    authorId: 'u2',
    authorName: 'Spammer',
    authorBadge: '会员',
    pinned: false,
    status: 'ACTIVE',
    createdAt: '2026-03-02 10:00',
    replies: [],
  };
  const topic1: CompanyDiscussionTopic = {
    id: 'd1',
    companySlug: 'etched',
    companyName: 'Etched',
    tag: '商业模式',
    title: 'ASIC 硬化架构风险',
    content: '如果 Transformer 架构发生范式切换，硬化 ASIC 如何演进？',
    authorId: 'u1',
    authorName: 'Alice',
    authorBadge: '投资人',
    pinned: false,
    status: 'HIDDEN',
    views: 12,
    createdAt: '2026-03-03 10:00',
    updatedAt: '2026-03-03 10:00',
    replies: [],
  };

  const all = [
    toAdminManagedCommentFromAnnotation(ann2),
    toAdminManagedCommentFromDiscussion(topic1),
    toAdminManagedCommentFromAnnotation(ann1),
  ];

  const sorted = filterAndSortAdminComments(all);
  assert.equal(sorted[0].id, 'a1', 'Pinned comment should come first');
  assert.equal(sorted[1].id, 'a2', 'Active high-risk comment should follow pinned');

  const byCompany = filterAndSortAdminComments(all, { companySlug: 'etched' });
  assert.equal(byCompany.length, 1);
  assert.equal(byCompany[0].id, 'd1');

  const byUser = filterAndSortAdminComments(all, { authorId: 'u1' });
  assert.equal(byUser.length, 2);

  const flaggedOnly = filterAndSortAdminComments(all, { flaggedOnly: true });
  assert.equal(flaggedOnly.length, 1);
  assert.equal(flaggedOnly[0].id, 'a2');

  const metrics = computeCommentGovernanceMetrics(all);
  assert.equal(metrics.total, 3);
  assert.equal(metrics.active, 2);
  assert.equal(metrics.hidden, 1);
  assert.equal(metrics.pinned, 1);
  assert.equal(metrics.flaggedHigh, 1);
  assert.ok(metrics.healthScore < 100);

  const facets = extractCommentFacets(all);
  assert.equal(facets.companyOptions.length, 2);
  assert.equal(facets.userOptions.length, 2);
});

test('fomoSpotlight automatically detects and mosaic-masks company names & sensitive terms and rotates cleanly', () => {
  const maskedName = maskSensitiveCompanyName('Etched AI');
  assert.ok(maskedName.sensitiveCount >= 1);
  assert.ok(maskedName.segments.some((s) => s.masked && s.reason === 'COMPANY_NAME'));
  assert.ok(maskedName.plain.includes('▓'));

  const maskedCopy = maskSensitiveText(
    'Etched raised $120M Series A backed by Sequoia to beat NVIDIA H100.',
    'Etched',
  );
  assert.ok(maskedCopy.sensitiveCount >= 4);
  assert.ok(maskedCopy.segments.some((s) => s.masked && s.text.includes('Etched')));
  assert.ok(maskedCopy.segments.some((s) => s.masked && s.text.includes('$120M')));
  assert.ok(maskedCopy.segments.some((s) => s.masked && /Sequoia/i.test(s.text)));
  assert.ok(maskedCopy.segments.some((s) => s.masked && /NVIDIA/i.test(s.text)));

  const node: KnowledgeCompanyNode = {
    slug: 'etched',
    name: 'Etched',
    sector: 'AI Silicon & Photonics',
    macroDomain: 'AI 硬件、芯片与具身智能',
    subSector: 'AI Silicon & Photonics',
    hq: 'San Jose, CA, USA',
    country: 'US',
    aiCategory: 'AI_HARDWARE',
    verificationTier: 'UNVERIFIED_DRAFT',
    techStack: ['ASIC', 'Transformer Inference'],
    oneLiner: 'Etched builds Sohu ASIC for NVIDIA-class inference with $120M Series A.',
    fundingRound: 'Series A',
    fundingAmountUsd: 120_000_000,
    bmCoveragePct: 75,
    coveredModules: 4,
    missingModules: ['cost_structure', 'distribution'],
    claimCount: 3,
    signalCount: 1,
    comparableCount: 2,
    avgScore: 80,
  };
  const card = buildFomoSpotlightCard(node);
  assert.equal(card.companySlug, 'etched');
  assert.equal(card.countryCode, 'US');
  assert.equal(card.aiCategoryLabelZh, 'AI 硬件');
  assert.ok(card.sensitiveCount >= 2);
  assert.ok(card.maskedNameSegments.some((s) => s.masked));
  assert.ok(card.basicProfilePlainZh.includes('AI Silicon'));
  assert.equal(card.coreHighlightsPlainZh.length, 2);
  assert.equal(card.coreHighlightsSegmentsZh.length, 2);

  assert.equal(pickNextSpotlightIndex(1, 0), 0);
  assert.notEqual(pickNextSpotlightIndex(10, 3, () => 0.31), 3);
});
