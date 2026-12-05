import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_SLOP_RULES,
  auditEditorialVoice,
  evaluateCorpusEditorialHealth,
  humanizeEditorialCopy,
} from './editorialVoice';

test('AI_SLOP_RULES defines at least 12 bilingual de-AI editorial rules', () => {
  assert.ok(AI_SLOP_RULES.length >= 12);
});

test('auditEditorialVoice flags AI-slop clichés and scores crisp institutional prose higher', () => {
  const sloppy =
    '值得注意的是，该公司正在以全新的姿态赋能行业，打造全链路闭环生态。综上所述，其未来发展潜力不可估量。';
  const clean =
    '公司把原本需要 6 周的芯片验证压到 48 小时，客户付费意愿直接写在 135% 的净留存率里。';

  const slopAudit = auditEditorialVoice(sloppy);
  const cleanAudit = auditEditorialVoice(clean);

  assert.ok(slopAudit.hits.length >= 3, `Expected >=3 slop hits, got ${slopAudit.hits.length}`);
  assert.equal(slopAudit.passed, false);
  assert.equal(cleanAudit.passed, true);
  assert.ok(cleanAudit.score > slopAudit.score + 20);
});

test('humanizeEditorialCopy strips AI clichés while strictly preserving verbatim quotes untouched', () => {
  const slopText = '值得注意的是，该项目实现了全链路闭环赋能行业。总而言之，值得关注。';
  const humanized = humanizeEditorialCopy(slopText, { preserveVerbatim: false });
  assert.ok(!humanized.includes('值得注意的是'));
  assert.ok(!humanized.includes('总而言之'));

  const verbatimQuote = '值得注意的是，我们正在赋能行业——原话出自 CEO 访谈。';
  const preserved = humanizeEditorialCopy(verbatimQuote, { preserveVerbatim: true });
  assert.equal(preserved, verbatimQuote);
});

test('evaluateCorpusEditorialHealth aggregates pass rates cleanly', () => {
  const summary = evaluateCorpusEditorialHealth([
    '把推理延迟压到 18ms，毛利率站上 72%。',
    '值得注意的是，打造全链路闭环赋能行业，综上所述潜力巨大。',
    '欧洲本土工业软件老牌玩家少，它直接卡住了德系车企的质检预算。',
  ]);
  assert.equal(summary.sampledCount, 3);
  assert.equal(summary.passedCount, 2);
  assert.ok(summary.passRatePct >= 66 && summary.passRatePct <= 67);
  assert.ok(summary.activeRuleCount >= 12);
});
