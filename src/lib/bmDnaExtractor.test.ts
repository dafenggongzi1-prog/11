import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBmDnaMatrix, stripPipelineMetaText } from './bmDnaExtractor';
import { EARLY_STAGE_AI_CATALOG, convertSeedEntryToCorpusBundle } from './earlyStageCatalog';
import { assessCompanyWithTechRag } from './techRagRules';

test('stripPipelineMetaText removes internal collection and draft prefixes cleanly', () => {
  assert.equal(
    stripPipelineMetaText('[未核对初版采集] 商业化与收费假设：按 GPU 秒级计费'),
    '按 GPU 秒级计费',
  );
  assert.equal(
    stripPipelineMetaText('[批采初稿] 平台采集情报显示，年化营收突破 $1B'),
    '年化营收突破 $1B',
  );
  assert.equal(stripPipelineMetaText('自动建档占位条目，待通过官网核验。'), '');
});

test('buildBmDnaMatrix produces 6 substantive dimensions free of collection/pipeline jargon', () => {
  const seed =
    EARLY_STAGE_AI_CATALOG.find((s) => s.slug.includes('etched')) ||
    EARLY_STAGE_AI_CATALOG[0];
  const bundle = convertSeedEntryToCorpusBundle(seed);
  const techAssessment = assessCompanyWithTechRag(
    bundle.company,
    bundle.claims,
    'AI 硬件、芯片与具身智能',
    'AI Silicon & Photonics',
  );

  const matrix = buildBmDnaMatrix({
    company: bundle.company,
    macroDomain: 'AI 硬件、芯片与具身智能',
    subSector: 'AI Silicon & Photonics',
    article: null,
    claims: bundle.claims,
    signals: bundle.signals,
    relatedCompanies: [
      { slug: 'groq', name: 'Groq', sector: 'AI Silicon', similarity: 0.84, sharedReason: '同属 AI 芯片赛道' },
    ],
    techAssessment,
  });

  assert.equal(matrix.length, 6);
  assert.deepEqual(
    matrix.map((m) => m.key),
    [
      'value_proposition',
      'customer_segments',
      'channels',
      'revenue_model',
      'cost_structure',
      'defensibility',
    ],
  );

  const seenHeadlines = new Set<string>();
  for (const dim of matrix) {
    assert.ok(dim.headline.length >= 12, `Headline for ${dim.key} should be substantive`);
    assert.ok(dim.bullets.length >= 1, `Bullets for ${dim.key} should have substantive points`);
    assert.ok(!seenHeadlines.has(dim.headline), `Duplicate headline across dimensions: ${dim.headline}`);
    seenHeadlines.add(dim.headline);
    assert.ok(
      dim.bullets.every((b) => b !== dim.headline),
      `Bullets for ${dim.key} should not repeat headline verbatim`,
    );
    const joined = `${dim.headline} ${dim.bullets.join(' ')} ${dim.tags.join(' ')}`;
    assert.ok(!/未核对初版采集|已绑定|待补维度|语义相似度|平台采集情报/.test(joined), `Meta text leaked in ${dim.key}: ${joined}`);
  }
});
