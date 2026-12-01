import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFundingAmountUsd,
  extractFundingRound,
  extractStartupNameFromHeadline,
  extractVcInvestors,
  mergeAndDedupe2026Startups,
  parseFundingNewsArticle,
  parseYc2026Company,
} from './vc2026StartupParser';

test('parseFundingNewsArticle extracts real 2026 VC-backed startups accurately', () => {
  const rialto = parseFundingNewsArticle({
    sourceId: 'pulse2',
    sourceName: 'Pulse 2.0',
    title: 'Rialto Raises $5 Million To Expand Spot Trading For Crypto And Stock Tokens',
    excerpt:
      'Rialto has raised $5 million in a seed round co-led by Robinhood and Tandem, the venture capital arm of Offchain Labs. The New York-based company will use the investment for product expansion.',
    date: '2026-11-28T09:52:28',
    link: 'https://pulse2.com/rialto-raises-5-million',
  });
  assert.ok(rialto);
  assert.equal(rialto.name, 'Rialto');
  assert.equal(rialto.amountUsd, 5_000_000);
  assert.equal(rialto.round, 'Seed');
  assert.equal(rialto.country, 'US');
  assert.equal(rialto.hq, 'New York, NY');
  assert.equal(rialto.announcedAt, '2026-11-28');
  assert.ok(rialto.investors.includes('Robinhood'));

  const marlowe = parseFundingNewsArticle({
    sourceId: 'siliconangle',
    sourceName: 'SiliconANGLE',
    title: 'Marlowe raises $277M to build inference clusters with chips from Nvidia rivals',
    excerpt:
      'Artificial intelligence infrastructure startup Marlowe AI Inc. has closed a huge $277 million seed round led by Accel. Bessemer, Altimeter, Emergence Capital also participated.',
    date: '2026-11-24T12:00:00',
    link: 'https://siliconangle.com/2026/11/24/marlowe',
  });
  assert.ok(marlowe);
  assert.equal(marlowe.name, 'Marlowe');
  assert.equal(marlowe.amountUsd, 277_000_000);
  assert.equal(marlowe.round, 'Seed');
  assert.ok(marlowe.investors.includes('Accel'));
  assert.ok(marlowe.investors.includes('Bessemer'));

  const sequent = parseFundingNewsArticle({
    sourceId: 'siliconangle',
    sourceName: 'SiliconANGLE',
    title: 'Formal verification startup Sequent raises $2.2M to prove code obeys its safety rules',
    excerpt:
      'Formal verification startup Sequent Inc. today announced that it has raised $2.2 million in new seed funding led by Seedcamp. Founded in London in January 2026.',
    date: '2026-11-25T10:00:00',
    link: 'https://siliconangle.com/2026/11/25/sequent',
  });
  assert.ok(sequent);
  assert.equal(sequent.name, 'Sequent');
  assert.equal(sequent.country, 'UK');
  assert.equal(sequent.amountUsd, 2_200_000);
});

test('parseFundingNewsArticle strictly rejects VC fundraises, federal awards, price hikes, roundups, and pre-2026 items', () => {
  const vcFund = parseFundingNewsArticle({
    sourceId: 'pulse2',
    sourceName: 'Pulse 2.0',
    title: 'Celero Capital Raises €425 Million For Its Second Nordic Buyout Fund In Seven Months',
    excerpt: 'Celero Capital has closed its second private equity fund at €425 million.',
    date: '2026-11-26T08:00:00',
    link: 'https://pulse2.com/celero',
  });
  assert.equal(vcFund, null);

  const federalAward = parseFundingNewsArticle({
    sourceId: 'pulse2',
    sourceName: 'Pulse 2.0',
    title: 'Amentum Receives $102.68 Million In Federal Awards For Space Force Communications',
    excerpt: 'Amentum received two federal contract actions.',
    date: '2026-11-27T08:00:00',
    link: 'https://pulse2.com/amentum',
  });
  assert.equal(federalAward, null);

  const priceHike = parseFundingNewsArticle({
    sourceId: 'technode',
    sourceName: 'TechNode',
    title: 'DJI raises Pocket camera prices in China as component costs climb',
    excerpt: 'DJI raised prices for several handheld cameras in China.',
    date: '2026-11-18T08:00:00',
    link: 'https://technode.com/dji',
  });
  assert.equal(priceHike, null);

  const roundup = parseFundingNewsArticle({
    sourceId: 'alleywatch',
    sourceName: 'AlleyWatch',
    title: 'NYC Tech Week in Review: 11/15/26 – 11/21/26',
    excerpt: '13 new deals and $422M+ invested into NYC startups.',
    date: '2026-11-23T08:00:00',
    link: 'https://alleywatch.com/roundup',
  });
  assert.equal(roundup, null);

  const old2025 = parseFundingNewsArticle({
    sourceId: 'pulse2',
    sourceName: 'Pulse 2.0',
    title: 'Acme Raises $10M Seed Led By Sequoia',
    excerpt: 'Acme raised $10M seed led by Sequoia Capital.',
    date: '2025-12-31T23:59:00',
    link: 'https://pulse2.com/old',
  });
  assert.equal(old2025, null);
});

test('parseYc2026Company keeps all 2026 YC batches and excludes 2025 or inactive entries', () => {
  const w26 = parseYc2026Company({
    name: 'NovaFlow',
    slug: 'novaflow',
    website: 'https://novaflow.ai',
    all_locations: 'San Francisco, CA, USA',
    one_liner: 'Autonomous procurement agents for mid-market manufacturers',
    industry: 'B2B',
    subindustry: 'Supply Chain',
    tags: ['AI', 'Supply Chain'],
    batch: 'Winter 2026',
    status: 'Active',
  });
  assert.ok(w26);
  assert.equal(w26.foundedAt, '2026');
  assert.equal(w26.announcedAt, '2026-02-15');
  assert.deepEqual(w26.investors, ['Y Combinator']);

  const f25 = parseYc2026Company({
    name: 'OldBatchCo',
    batch: 'Fall 2025',
    status: 'Active',
  });
  assert.equal(f25, null);
});

test('mergeAndDedupe2026Startups pools co-investors and prefers direct company websites', () => {
  const fromYc = parseYc2026Company({
    name: 'Hoplite',
    slug: 'hoplite',
    website: 'https://hoplite.dev',
    all_locations: 'San Francisco, CA',
    one_liner: 'Cloud platform for running multiple AI coding agents',
    batch: 'Spring 2026',
    status: 'Active',
  });
  const fromPulse = parseFundingNewsArticle({
    sourceId: 'pulse2',
    sourceName: 'Pulse 2.0',
    title: 'Hoplite Raises $5.5 Million To Build Tools For Running Software Engineering Agents In The Cloud',
    excerpt:
      'Hoplite has raised $5.5 million in seed funding led by Accel for a cloud platform that lets developers run AI coding agents.',
    date: '2026-11-26T10:00:00',
    link: 'https://pulse2.com/hoplite-raises-5-5-million',
  });
  assert.ok(fromYc && fromPulse);

  const merged = mergeAndDedupe2026Startups([fromYc, fromPulse]);
  assert.equal(merged.entries.length, 1);
  assert.equal(merged.entries[0].websiteUrl, 'https://hoplite.dev');
  assert.equal(merged.entries[0].amountUsd, 5_500_000);
  assert.ok(merged.entries[0].investors.includes('Y Combinator'));
  assert.ok(merged.entries[0].investors.includes('Accel'));
});

test('helper extractors parse names, currencies, rounds, and investors cleanly', () => {
  assert.equal(
    extractStartupNameFromHeadline('Chinese robotics startup SynapX reportedly raises hundreds of millions of yuan'),
    'SynapX',
  );
  assert.equal(extractFundingAmountUsd('closed a €10 million Series A'), 10_800_000);
  assert.equal(extractFundingRound('raises $18.8M Series A led by Lightspeed', 18_800_000), 'Series A');
  const invs = extractVcInvestors(
    'closed a $10M round led by Volition Capital, with participation from AVP, Accel, Uber Technologies [&hellip;]',
  );
  assert.ok(invs.includes('Volition Capital'));
  assert.ok(invs.every((v) => !/hellip|\[|\]/.test(v)));
});
