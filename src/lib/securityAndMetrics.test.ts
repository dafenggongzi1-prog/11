import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  issueSessionToken,
  revokeSessionToken,
  validateSafeExternalUrl,
  verifyPassword,
  verifySessionToken,
} from '../../server/security';
import {
  BM_MODULE_LABELS,
  classifyFundingStage,
  computeCompositeScore,
  formatUsd,
} from './companyMetrics';
import { buildCuratedTickerSignals, segmentTextWithAnnotations } from './annotationHighlight';

test('hashPassword and verifyPassword use salted scrypt hashes', () => {
  const h1 = hashPassword('Str0ngPass!2026');
  const h2 = hashPassword('Str0ngPass!2026');
  assert.notEqual(h1, h2, 'each hash must have a unique random salt');
  assert.equal(verifyPassword('Str0ngPass!2026', h1), true);
  assert.equal(verifyPassword('WrongPass!2026', h1), false);
});

test('session tokens verify, reject tampering, and respect revocation', () => {
  const token = issueSessionToken('usr-test-1', 'USER');
  const payload = verifySessionToken(token);
  assert.ok(payload);
  assert.equal(payload.uid, 'usr-test-1');
  assert.equal(payload.role, 'USER');

  // Tampered signature must fail
  const tampered = `${token.slice(0, -4)}aaaa`;
  assert.equal(verifySessionToken(tampered), null);

  // Revocation must invalidate token immediately
  revokeSessionToken(token);
  assert.equal(verifySessionToken(token), null);
});

test('validateSafeExternalUrl blocks internal/private/non-http URLs and allows public HTTPS', () => {
  assert.equal(
    validateSafeExternalUrl('https://cursor.com/pricing'),
    'https://cursor.com/pricing',
  );
  assert.equal(validateSafeExternalUrl(''), undefined);

  const blocked = [
    'file:///etc/passwd',
    'javascript:alert(1)',
    'http://localhost:3000/api/health',
    'http://127.0.0.1:8080/admin',
    'http://169.254.169.254/latest/meta-data/',
    'http://10.0.0.12/internal',
    'http://192.168.1.10/secret',
    'http://172.16.0.5/internal',
  ];
  for (const url of blocked) {
    assert.throws(() => validateSafeExternalUrl(url), `expected blocked URL: ${url}`);
  }
});

test('BM_MODULE_LABELS matches canonical 6 BM-DNA keys', () => {
  const keys = Object.keys(BM_MODULE_LABELS).sort();
  assert.deepEqual(keys, [
    'channels',
    'cost_structure',
    'customer_segments',
    'defensibility',
    'revenue_model',
    'value_proposition',
  ]);
});

test('classifyFundingStage, computeCompositeScore, and formatUsd behave deterministically', () => {
  assert.equal(classifyFundingStage('Seed'), 'EARLY');
  assert.equal(classifyFundingStage('Series A'), 'EARLY');
  assert.equal(classifyFundingStage('Series B'), 'GROWTH');
  assert.equal(classifyFundingStage('Series C'), 'GROWTH');
  assert.equal(classifyFundingStage('Series D'), 'LATE');
  assert.equal(classifyFundingStage('UNKNOWN'), 'UNKNOWN');

  assert.equal(formatUsd(1_500_000_000), '$1.50B');
  assert.equal(formatUsd(42_000_000), '$42M');
  assert.equal(formatUsd(null), '');

  const score = computeCompositeScore({ avgScore: 4.5, bmCoveragePct: 100, claimCount: 20 });
  assert.equal(score, 89);
});

test('segmentTextWithAnnotations splits non-overlapping exact quotes safely', () => {
  const text = 'Cursor 的合同主体是 Anysphere, Inc.，主打企业级代码 Agent 编排。';
  const anns = [
    {
      id: 'a1',
      companySlug: 'cursor',
      companyName: 'Cursor',
      anchorId: 'overview:summary',
      anchorLabel: '摘要',
      quoteText: 'Anysphere',
      comment: '核心主体',
      authorId: 'u1',
      authorName: '测试',
      authorBadge: '认证会员',
      status: 'ACTIVE' as const,
      createdAt: '2026-11-26',
      replies: [],
    },
    {
      id: 'a2',
      companySlug: 'cursor',
      companyName: 'Cursor',
      anchorId: 'overview:summary',
      anchorLabel: '摘要',
      quoteText: '代码 Agent',
      comment: '隐藏的批注',
      authorId: 'u2',
      authorName: '测试2',
      authorBadge: '认证会员',
      status: 'HIDDEN' as const,
      createdAt: '2026-11-26',
      replies: [],
    },
  ];
  const segs = segmentTextWithAnnotations(text, anns);
  assert.equal(segs.length, 3);
  assert.equal(segs[1].text, 'Anysphere');
  assert.equal(segs[1].annotation?.id, 'a1');
  assert.equal(segs.map((s) => s.text).join(''), text);
});

test('buildCuratedTickerSignals deduplicates repeated company signals, enriches blanks, and interleaves', () => {
  const raw = [
    {
      id: 's1',
      companySlug: 'anthropic',
      companyName: 'Anthropic',
      signalType: 'FUNDING',
      sourceClass: 'NEWSROOM',
      title: 'Anthropic funding update',
      summary: '',
      occurredAt: '2026-11-04',
      detectedAt: '2026-11-04T00:00:00Z',
      sourceUrl: 'https://anthropic.com/news',
      confidence: 'HIGH',
      reviewStatus: 'APPROVED',
      priorityBand: 'P1',
    },
    {
      id: 's2',
      companySlug: 'anthropic',
      companyName: 'Anthropic',
      signalType: 'FUNDING',
      sourceClass: 'NEWSROOM',
      title: 'Anthropic funding duplicate',
      summary: '',
      occurredAt: '2026-11-04',
      detectedAt: '2026-11-04T00:00:00Z',
      sourceUrl: 'https://anthropic.com/news',
      confidence: 'HIGH',
      reviewStatus: 'APPROVED',
      priorityBand: 'P1',
    },
    {
      id: 's3',
      companySlug: 'cursor',
      companyName: 'Cursor',
      signalType: 'PRICING_CHANGE',
      sourceClass: 'PRICING_PAGE',
      title: 'Cursor Pro pricing',
      summary: '$20',
      occurredAt: '2026-11-04',
      detectedAt: '2026-11-04T00:00:00Z',
      sourceUrl: 'https://cursor.com/pricing',
      confidence: 'HIGH',
      reviewStatus: 'APPROVED',
      priorityBand: 'P1',
    },
  ];
  const curated = buildCuratedTickerSignals(
    raw,
    new Set(['anthropic', 'cursor']),
    new Map([
      ['anthropic', '企业级大模型公司'],
      ['cursor', 'AI 编程 IDE'],
    ]),
    10,
  );
  assert.equal(curated.length, 2, 'duplicate blank signal must be removed');
  assert.ok(curated[0].summary.includes('企业级大模型公司'));
  assert.ok(curated[1].summary.includes('$20'));
});

