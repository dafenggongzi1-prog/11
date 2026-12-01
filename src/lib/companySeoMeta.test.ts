import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCompanySeoMetadata } from './companySeoMeta';
import type { CompanyDossier } from '../types/starace';

const MOCK_DOSSIER: CompanyDossier = {
  company: {
    slug: 'figure-ai',
    name: 'Figure AI',
    legalEntity: 'Figure AI, Inc.',
    websiteUrl: 'https://www.figure.ai',
    hq: 'San Jose, US',
    country: 'US',
    aiCategory: 'HYBRID',
    verificationTier: 'VERIFIED_CORPUS',
    techStack: ['Helix VLA', 'BotQ Mass Factory', 'Humanoid OEM'],
    foundedAt: '2022-05',
    oneLiner: '通用人形机器人 Figure 02/03 与自研 Helix VLA 具身大模型领军独角兽。',
    sector: '通用人形与仿生整机',
    batch: 'wf-global-6region-hardtech',
    funding: {
      latest_round: 'Series C',
      amount: 1_000_000_000,
      currency: 'USD',
      announced_at: '2025-09-16',
      investors: ['NVIDIA NVentures', 'Intel Capital', 'M12'],
    },
  },
  macroDomain: '具身智能与机器人',
  subSector: '通用人形与仿生整机',
  bmProfile: null,
  bmCoveragePct: 75,
  article: null,
  claims: [],
  signals: [],
  relatedCompanies: [],
};

test('buildCompanySeoMetadata creates specific Open Graph, Twitter Card, canonical URL, and Schema.org JSON-LD', () => {
  const meta = buildCompanySeoMetadata(MOCK_DOSSIER, 'https://starterrace.example.com');

  assert.ok(meta.title.includes('Figure AI'));
  assert.ok(meta.title.includes('Starter Race'));
  assert.ok(meta.title.length <= 64);

  assert.equal(meta.ogType, 'article');
  assert.equal(meta.ogSiteName, 'Starter Race');
  assert.equal(meta.ogTitle, meta.title);
  assert.equal(meta.ogUrl, 'https://starterrace.example.com/?company=figure-ai');
  assert.equal(meta.canonicalUrl, meta.ogUrl);

  assert.equal(meta.twitterCard, 'summary_large_image');
  assert.equal(meta.twitterTitle, meta.title);
  assert.ok(meta.twitterDescription.includes('Figure AI'));
  assert.ok(meta.description.length <= 160);
  assert.ok(meta.articleTags.includes('通用人形与仿生整机'));

  assert.equal(meta.jsonLd['@type'], 'Article');
  const about = meta.jsonLd.about as Record<string, unknown>;
  assert.equal(about['@type'], 'Organization');
  assert.equal(about.name, 'Figure AI');
});
