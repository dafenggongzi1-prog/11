import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCompanyNameBatch,
  resolveCompanyTargets,
  slugifyCompanyName,
} from './batchCompanyParser';
import { EARLY_STAGE_AI_CATALOG } from './earlyStageCatalog';

test('parseCompanyNameBatch splits newlines, commas, Chinese enumeration commas, and numbered lists', () => {
  const input = `
    1. Cursor
    2) Modal， ElevenLabs
    - 宇树科技、深度求索; Perplexity
    • cursor
    a
  `;
  const parsed = parseCompanyNameBatch(input);
  assert.deepEqual(parsed, [
    'Cursor',
    'Modal',
    'ElevenLabs',
    '宇树科技',
    '深度求索',
    'Perplexity',
  ]);
});

test('parseCompanyNameBatch enforces maxCount cap cleanly', () => {
  const input = Array.from({ length: 30 }, (_, i) => `Company ${i + 1}`).join('\n');
  const parsed = parseCompanyNameBatch(input, 20);
  assert.equal(parsed.length, 20);
  assert.equal(parsed[0], 'Company 1');
  assert.equal(parsed[19], 'Company 20');
});

test('slugifyCompanyName handles English, mixed CN/EN, and pure Chinese names deterministically', () => {
  assert.equal(slugifyCompanyName('Modal Labs'), 'modal-labs');
  assert.equal(slugifyCompanyName('宇树科技 (Unitree)'), 'unitree');
  const cnSlug1 = slugifyCompanyName('星尘智能');
  const cnSlug2 = slugifyCompanyName('星尘智能');
  assert.equal(cnSlug1, cnSlug2);
  assert.match(cnSlug1, /^co-[0-9a-f]{8}$/);
});

test('resolveCompanyTargets resolves existing corpus, early catalog seed, and brand-new external companies', () => {
  const existing = [
    { slug: 'cursor', name: 'Cursor', country: 'US', subSector: 'AI Coding' },
    { slug: 'unitree', name: '宇树科技 (Unitree)', country: 'CN', subSector: 'Embodied Robotics' },
  ];

  const resolved = resolveCompanyTargets(
    ['Cursor', '宇树科技', 'Orbital Materials', '星尘智能'],
    existing,
    EARLY_STAGE_AI_CATALOG,
  );

  assert.equal(resolved.length, 4);
  assert.equal(resolved[0].kind, 'EXISTING_CORPUS');
  assert.equal(resolved[0].slug, 'cursor');

  assert.equal(resolved[1].kind, 'EXISTING_CORPUS');
  assert.equal(resolved[1].slug, 'unitree');

  assert.equal(resolved[2].kind, 'EARLY_CATALOG_SEED');
  assert.equal(resolved[2].slug, 'orbital-materials');
  assert.ok(resolved[2].seedEntry);

  assert.equal(resolved[3].kind, 'NEW_EXTERNAL');
  assert.equal(resolved[3].country, 'CN');
  assert.equal(resolved[3].matchedCompanyName, '星尘智能');
});
