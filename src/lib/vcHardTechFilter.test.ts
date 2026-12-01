import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VC_SOURCE_REGISTRY,
  classifyHardTechDirection,
  inferUsOrCnCountry,
  isPreSeriesCEligible,
  mergeAndFilterVcPortfolioItems,
  type RawVcPortfolioItem,
} from './vcHardTechFilter';

test('VC_SOURCE_REGISTRY covers iconic US and China early hard-tech VCs', () => {
  assert.ok(VC_SOURCE_REGISTRY.length >= 12);
  const usCount = VC_SOURCE_REGISTRY.filter((v) => v.region === 'US' || v.region === 'US_CN').length;
  const cnCount = VC_SOURCE_REGISTRY.filter((v) => v.region === 'CN' || v.region === 'US_CN').length;
  assert.ok(usCount >= 8, `Expected >=8 US VCs, got ${usCount}`);
  assert.ok(cnCount >= 4, `Expected >=4 CN VCs, got ${cnCount}`);
});

test('isPreSeriesCEligible strictly filters out IPO, acquired, growth/C+ rounds, and large late-stage teams', () => {
  assert.equal(
    isPreSeriesCEligible({
      vcId: 'a16z',
      vcName: 'a16z',
      name: 'Anduril',
      stageRaw: 'growth',
      sourceUrl: 'https://a16z.com/portfolio/',
    }).eligible,
    false,
  );
  assert.equal(
    isPreSeriesCEligible({
      vcId: 'qiming',
      vcName: '启明创投',
      name: '小米',
      description: '已于香港主板上市',
      sourceUrl: 'https://www.qimingvc.com/portfolio',
    }).eligible,
    false,
  );
  assert.equal(
    isPreSeriesCEligible({
      vcId: 'yc',
      vcName: 'Y Combinator',
      name: 'LateStageRobotics',
      statusRaw: 'Active',
      batch: 'W23',
      teamSize: 180,
      sourceUrl: 'https://yc-oss.github.io/api/companies/all.json',
    }).eligible,
    false,
  );
  assert.equal(
    isPreSeriesCEligible({
      vcId: 'yc',
      vcName: 'Y Combinator',
      name: 'OldBatchChip',
      statusRaw: 'Active',
      batch: 'S16',
      teamSize: 20,
      sourceUrl: 'https://yc-oss.github.io/api/companies/all.json',
    }).eligible,
    false,
  );

  const good = isPreSeriesCEligible({
    vcId: 'yc',
    vcName: 'Y Combinator',
    name: 'NovaPhotonics',
    statusRaw: 'Active',
    batch: 'W24',
    teamSize: 14,
    description: 'Silicon photonics optical interconnect chips for AI clusters.',
    sourceUrl: 'https://yc-oss.github.io/api/companies/all.json',
  });
  assert.equal(good.eligible, true);
  assert.equal(good.inferredRound, 'Seed');
});

test('classifyHardTechDirection maps hardware, robotics, fusion, space, quantum, and biotech accurately', () => {
  assert.equal(
    classifyHardTechDirection({
      name: 'PhotonLink',
      description: 'Silicon photonics and optical interconnect chiplets for GPU clusters.',
    }).direction,
    'AI Silicon & Photonics',
  );
  assert.equal(
    classifyHardTechDirection({
      name: '星尘具身',
      description: '通用人形机器人与高精度灵巧手执行器研发商。',
    }).direction,
    'Embodied AI & Robotics',
  );
  assert.equal(
    classifyHardTechDirection({
      name: 'HelioCore',
      description: 'Compact stellarator nuclear fusion reactor and high-temp superconducting magnets.',
    }).direction,
    'Nuclear Fusion & Clean Energy',
  );
  assert.equal(
    classifyHardTechDirection({
      name: 'OrbitalLift',
      description: 'Reusable orbital propulsion spacecraft for low earth orbit satellites.',
    }).direction,
    'Aerospace, Space & Defense',
  );
  assert.equal(
    classifyHardTechDirection({
      name: 'SocialMemes',
      description: 'A viral dating app and influencer podcast network.',
    }).isHardTech,
    false,
  );
});

test('mergeAndFilterVcPortfolioItems merges co-investing VCs and filters strictly to US+CN Pre-C hard tech', () => {
  const raw: RawVcPortfolioItem[] = [
    {
      vcId: 'yc',
      vcName: 'Y Combinator',
      name: 'FluxSilicon',
      websiteUrl: 'https://fluxsilicon.ai',
      description: 'Custom RISC-V AI accelerator ASIC for edge robotics.',
      location: 'San Francisco, CA, USA',
      batch: 'S24',
      statusRaw: 'Active',
      teamSize: 12,
      sourceUrl: 'https://yc-oss.github.io/api/companies/all.json',
    },
    {
      vcId: 'khosla',
      vcName: 'Khosla Ventures',
      name: 'FluxSilicon Inc.',
      websiteUrl: 'https://fluxsilicon.ai',
      description: 'Custom RISC-V AI accelerator ASIC for edge robotics and autonomous drones with ultra-low power.',
      location: 'San Francisco, CA',
      sourceUrl: 'https://www.khoslaventures.com/portfolio/',
    },
    {
      vcId: 'qiming',
      vcName: '启明创投 (Qiming)',
      name: '芯光微电子',
      websiteUrl: 'https://xinguang-semi.cn',
      description: '专注第三代半导体碳化硅功率芯片与车规级传感器研发。',
      location: '上海, 中国',
      sourceUrl: 'https://www.qimingvc.com/portfolio',
    },
    {
      vcId: 'yc',
      vcName: 'Y Combinator',
      name: 'BerlinLaser',
      description: 'Industrial laser manufacturing in Europe.',
      location: 'Berlin, Germany',
      batch: 'W24',
      statusRaw: 'Active',
      teamSize: 10,
      sourceUrl: 'https://yc-oss.github.io/api/companies/all.json',
    },
  ];

  const { entries, stats } = mergeAndFilterVcPortfolioItems(raw, {
    countries: ['US', 'CN'],
    strictPreSeriesC: true,
  });

  assert.equal(stats.mergedUnique, 2);
  assert.equal(stats.multiVcOverlapCount, 1);
  assert.equal(stats.usCount, 1);
  assert.equal(stats.cnCount, 1);
  assert.equal(
    inferUsOrCnCountry({ name: 'BerlinLaser', location: 'Berlin, Germany', vcRegion: 'US_CN' }),
    'OTHER',
  );

  const flux = entries.find((e) => e.name.startsWith('FluxSilicon'));
  assert.ok(flux);
  assert.deepEqual(flux.investors.sort(), ['Khosla Ventures', 'Y Combinator']);
  assert.equal(flux.country, 'US');
  assert.equal(flux.sector, 'AI Silicon & Photonics');

  const cnChip = entries.find((e) => e.name === '芯光微电子');
  assert.ok(cnChip);
  assert.equal(cnChip.country, 'CN');
  assert.equal(cnChip.sector, 'AI Silicon & Photonics');
});

test('mergeAndFilterVcPortfolioItems classifies merged multi-VC descriptions and filters SaaS/crypto/exit noise', () => {
  const raw: RawVcPortfolioItem[] = [
    {
      vcId: 'lux',
      vcName: 'Lux Capital',
      name: 'Varda',
      description: '',
      countryHint: 'US',
      sourceUrl: 'https://www.luxcapital.com/companies',
    },
    {
      vcId: 'khosla',
      vcName: 'Khosla Ventures',
      name: 'Varda',
      description: 'Building orbital space factories for microgravity pharmaceutical manufacturing.',
      countryHint: 'US',
      sourceUrl: 'https://www.khoslaventures.com/portfolio/',
    },
    {
      vcId: 'bev',
      vcName: 'Breakthrough Energy Ventures',
      name: 'Fourth Power',
      description: 'Thermal energy storage battery system for grid-scale decarbonization.',
      countryHint: 'US',
      sourceUrl: 'https://www.breakthroughenergy.org/',
    },
    {
      vcId: 'dcvc',
      vcName: 'DCVC (Data Collective)',
      name: 'Matter Labs',
      description: 'Scaling Ethereum with ZK-rollup blockchain cryptography.',
      countryHint: 'US',
      sourceUrl: 'https://www.dcvc.com/companies/',
    },
    {
      vcId: 'yc',
      vcName: 'Y Combinator',
      name: 'JuziBot',
      description: 'Intercom for WeChat CRM and enterprise chat marketing.',
      location: 'Beijing, China',
      batch: 'W22',
      statusRaw: 'Active',
      teamSize: 15,
      sourceUrl: 'https://yc-oss.github.io/api/companies/all.json',
    },
    {
      vcId: 'dcvc',
      vcName: 'DCVC (Data Collective)',
      name: 'AcquiredPhotonics',
      description: 'Optical silicon chiplet startup.',
      countryHint: 'US',
      sourceUrl: 'https://www.dcvc.com/companies/',
    },
    {
      vcId: 'a16z',
      vcName: 'Andreessen Horowitz (a16z)',
      name: 'AcquiredPhotonics',
      description: 'Optical silicon chiplet startup.',
      hasExit: true,
      countryHint: 'US',
      sourceUrl: 'https://a16z.com/portfolio/',
    },
  ];

  const { entries } = mergeAndFilterVcPortfolioItems(raw, {
    countries: ['US', 'CN'],
    strictPreSeriesC: true,
  });

  const varda = entries.find((e) => e.name === 'Varda');
  assert.ok(varda, 'Varda should be kept');
  assert.equal(varda.sector, 'Aerospace, Space & Defense');
  assert.equal(varda.investors.length, 2);

  const fp = entries.find((e) => e.name === 'Fourth Power');
  assert.ok(fp, 'Fourth Power should be kept');
  assert.equal(fp.sector, 'Nuclear Fusion & Clean Energy');

  assert.equal(entries.find((e) => e.name === 'Matter Labs'), undefined, 'Crypto/Ethereum should be filtered out');
  assert.equal(entries.find((e) => e.name === 'JuziBot'), undefined, 'WeChat CRM should be filtered out');
  assert.equal(
    entries.find((e) => e.name === 'AcquiredPhotonics'),
    undefined,
    'Company marked exited by any VC should be disqualified',
  );
});

