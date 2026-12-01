import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCompanyPermalink,
  buildDossierSharePayload,
  parseCompanySlugFromSearch,
} from './dossierShare';

test('buildCompanyPermalink normalizes trailing slashes and encodes company slugs', () => {
  assert.equal(
    buildCompanyPermalink('https://starterrace.app/', 'modal'),
    'https://starterrace.app/?company=modal',
  );
  assert.equal(
    buildCompanyPermalink('http://localhost:3000', 'cn-ht-1a2b'),
    'http://localhost:3000/?company=cn-ht-1a2b',
  );
});

test('parseCompanySlugFromSearch validates safe slugs and rejects malformed input', () => {
  assert.equal(parseCompanySlugFromSearch('?company=modal'), 'modal');
  assert.equal(parseCompanySlugFromSearch('foo=1&company=varda-space_1'), 'varda-space_1');
  assert.equal(parseCompanySlugFromSearch('?company=<script>'), null);
  assert.equal(parseCompanySlugFromSearch(''), null);
});

test('buildDossierSharePayload produces concise bilingual summaries paired with permalink', () => {
  const zh = buildDossierSharePayload({
    origin: 'https://starterrace.app',
    slug: 'modal',
    displayName: 'Modal',
    subSector: 'Inference & GPU Cloud',
    fundingLabel: 'D轮 · $750M',
    compositeScore: 85,
    oneLiner: 'Serverless GPU cloud for AI inference, sandboxes, training, and batch compute.',
    locale: 'zh',
  });
  assert.equal(zh.permalink, 'https://starterrace.app/?company=modal');
  assert.ok(zh.clipboardText.includes('Modal'));
  assert.ok(zh.clipboardText.includes('Inference & GPU Cloud'));
  assert.ok(zh.clipboardText.includes('85/100'));
  assert.ok(zh.clipboardText.includes(zh.permalink));

  const en = buildDossierSharePayload({
    origin: 'https://starterrace.app',
    slug: 'varda',
    displayName: 'Varda',
    subSector: 'Aerospace, Space & Defense',
    fundingLabel: 'Undisclosed',
    compositeScore: 76,
    oneLiner: 'Building orbital space factories for microgravity manufacturing.',
    locale: 'en',
  });
  assert.ok(en.summary.includes('[Starter Race] Varda'));
  assert.ok(!en.summary.includes('Undisclosed'));
  assert.ok(en.clipboardText.endsWith('https://starterrace.app/?company=varda'));
});
