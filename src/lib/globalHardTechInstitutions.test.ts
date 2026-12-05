import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GLOBAL_EXIT_EXCLUSION_LEDGER,
  GLOBAL_HARDTECH_TOP300,
  GLOBAL_REGISTRY_VERIFICATION_MATRIX,
  buildGlobalInstitutionCoverageGraph,
  evaluateExitExclusion,
  gradeDealConfidence,
  mapCountryToGlobalRegion,
  matchGlobalTop300Institutions,
  normalizeGlobalStage,
  parseMultiCurrencyAmountToUsd,
  type GlobalHardTechRegion,
} from './globalHardTechInstitutions';
import {
  GLOBAL_HARDTECH_BENCHMARK_CATALOG,
  convertGlobalCatalogEntryToSeedEntry,
} from './globalHardTechCatalog';

test('GLOBAL_HARDTECH_TOP300 contains exactly 300 institutions (50 per each of 6 regions)', () => {
  assert.equal(GLOBAL_HARDTECH_TOP300.length, 300);
  const regions: GlobalHardTechRegion[] = ['CN', 'US', 'EU', 'JP', 'KR', 'IL'];
  for (const r of regions) {
    const count = GLOBAL_HARDTECH_TOP300.filter((inst) => inst.region === r).length;
    assert.equal(count, 50, `Expected exactly 50 institutions for region ${r}, got ${count}`);
  }
  const uniqueIds = new Set(GLOBAL_HARDTECH_TOP300.map((i) => i.id));
  assert.equal(uniqueIds.size, 300);
});

test('matchGlobalTop300Institutions resolves bilingual aliases across all 6 regions & capital types', () => {
  const matched = matchGlobalTop300Institutions([
    'a16z',
    '红杉中国',
    '大基金三期',
    'NVIDIA NVentures',
    'Bpifrance',
    'JIC',
    'KIP',
    '三星风投',
    'Cyberstarts',
    'InNegev',
  ]);
  const ids = new Set(matched.map((m) => m.id));
  assert.ok(ids.has('us-02'), 'a16z -> Andreessen Horowitz');
  assert.ok(ids.has('cn-02'), '红杉中国 -> HongShan');
  assert.ok(ids.has('cn-12'), '大基金三期 -> 国家集成电路产业投资基金');
  assert.ok(ids.has('us-19'), 'NVIDIA NVentures');
  assert.ok(ids.has('eu-23'), 'Bpifrance');
  assert.ok(ids.has('jp-03'), 'JIC');
  assert.ok(ids.has('kr-01'), 'KIP -> Korea Investment Partners');
  assert.ok(ids.has('kr-07'), '三星风投 -> Samsung Ventures');
  assert.ok(ids.has('il-14'), 'Cyberstarts');
  assert.ok(ids.has('il-47'), 'InNegev');
});

test('evaluateExitExclusion strictly blocks all 33 audited IPO/M&A/Bankrupt entities while preserving active private flagships', () => {
  assert.ok(GLOBAL_EXIT_EXCLUSION_LEDGER.length >= 33);

  const mustExclude = [
    '宇树科技',
    'Unitree Robotics',
    '摩尔线程',
    '沐曦',
    '地平线',
    '黑芝麻智能',
    'Kioxia',
    'Synspective',
    'Cerebras',
    'Wiz',
    'Armis',
    'Run:ai',
    'Graphcore',
    'Northvolt',
    'Volocopter',
    'Lilium',
    'Sapeon',
    'Deel',
  ];
  for (const name of mustExclude) {
    const res = evaluateExitExclusion(name);
    assert.equal(res.excluded, true, `${name} MUST be excluded`);
  }

  const mustKeepActive = [
    'Figure AI',
    'Anduril Industries',
    'Mistral AI',
    'Sakana AI',
    'Rebellions',
    '智元机器人 (AgiBot)',
    '破壳机器人',
    'Tenna Systems',
    'Quantum Art',
  ];
  for (const name of mustKeepActive) {
    const res = evaluateExitExclusion(name);
    assert.equal(res.excluded, false, `${name} is an active private hard-tech company and MUST NOT be excluded`);
    assert.equal(res.category, 'ACTIVE');
  }
});

test('parseMultiCurrencyAmountToUsd normalizes all 6 currencies and fuzzy Chinese ranges accurately', () => {
  const jpy = parseMultiCurrencyAmountToUsd('135亿日元');
  assert.equal(jpy.originalCurrency, 'JPY');
  assert.equal(jpy.amountUsd, 90_000_000);

  const krw = parseMultiCurrencyAmountToUsd('251亿韩元');
  assert.equal(krw.originalCurrency, 'KRW');
  assert.ok(krw.amountUsd && krw.amountUsd > 17_000_000 && krw.amountUsd < 20_000_000);

  const gbp = parseMultiCurrencyAmountToUsd('4200万英镑');
  assert.equal(gbp.originalCurrency, 'GBP');
  assert.ok(gbp.amountUsd && gbp.amountUsd > 52_000_000 && gbp.amountUsd < 55_000_000);

  const eur = parseMultiCurrencyAmountToUsd('€1.7B');
  assert.equal(eur.originalCurrency, 'EUR');
  assert.equal(eur.amountUsd, 1_836_000_000);

  const fuzzyCn = parseMultiCurrencyAmountToUsd('数亿元');
  assert.equal(fuzzyCn.originalCurrency, 'CNY');
  assert.equal(fuzzyCn.isApproximate, true);
  assert.ok(fuzzyCn.amountUsd && fuzzyCn.amountUsd > 30_000_000);

  const usd = parseMultiCurrencyAmountToUsd('$13.5M');
  assert.equal(usd.originalCurrency, 'USD');
  assert.equal(usd.amountUsd, 13_500_000);
});

test('GLOBAL_HARDTECH_BENCHMARK_CATALOG aligns all 212 PDF projects (190 main + 22 supp), 8-country registry protocol, and >=200/300 institutions', () => {
  assert.equal(GLOBAL_HARDTECH_BENCHMARK_CATALOG.length, 212);
  const suppCount = GLOBAL_HARDTECH_BENCHMARK_CATALOG.filter((item) => item.isSupplementary).length;
  assert.equal(suppCount, 22);
  assert.equal(GLOBAL_HARDTECH_BENCHMARK_CATALOG.length - suppCount, 190);
  assert.equal(GLOBAL_REGISTRY_VERIFICATION_MATRIX.length, 8);

  const converted = GLOBAL_HARDTECH_BENCHMARK_CATALOG.map(convertGlobalCatalogEntryToSeedEntry);
  for (let i = 0; i < GLOBAL_HARDTECH_BENCHMARK_CATALOG.length; i++) {
    assert.ok(
      converted[i],
      `Catalog item ${GLOBAL_HARDTECH_BENCHMARK_CATALOG[i].name} should not be dropped by exit gate`,
    );
  }

  const graph = buildGlobalInstitutionCoverageGraph(
    converted
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .map((e) => ({
        slug: e.slug,
        name: e.name,
        country: e.country,
        hq: e.hq,
        oneLiner: e.oneLiner,
        websiteUrl: e.websiteUrl,
        batch: 'wf-global-6region-hardtech',
        funding: {
          latest_round: e.round,
          amount: e.amountUsd,
          announced_at: e.announcedAt,
          investors: e.investors,
        },
      })),
  );

  assert.equal(graph.totalInstitutions, 300);
  assert.ok(
    graph.coveredInstitutions >= 200,
    `Expected >=200 covered institutions from 212-project catalog, got ${graph.coveredInstitutions}`,
  );
  assert.equal(graph.byRegion.length, 6);
  for (const r of graph.byRegion) {
    assert.ok(r.projectCount >= 12, `Region ${r.region} should have >=12 projects, got ${r.projectCount}`);
    assert.ok(r.coveredInstitutions >= 25, `Region ${r.region} should cover >=25 institutions, got ${r.coveredInstitutions}`);
  }
  assert.ok(graph.byConfidence.A >= 100);
  assert.equal(graph.exclusionLedgerCount, 33);
  assert.equal(mapCountryToGlobalRegion('FI'), 'EU');
  assert.equal(mapCountryToGlobalRegion('KR'), 'KR');
  assert.equal(mapCountryToGlobalRegion('IL'), 'IL');

  const stage = normalizeGlobalStage('Pre-IPO/战略');
  assert.equal(stage.bucketZh, 'Pre-IPO/战略');

  const confA = gradeDealConfidence({
    hasPrimarySource: true,
    announcedAt: '2026-02-11',
    amountUsd: 13_500_000,
    matchedTop300Count: 2,
    sourceUrl: 'https://www.calcalistech.com',
  });
  assert.equal(confA.grade, 'A');
});
