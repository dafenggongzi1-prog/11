import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MACRO_DOMAINS,
  SUB_SECTORS,
  TAXONOMY_ADVERSARIAL_DECISIONS,
  classifyCompanyByVcTaxonomy,
  classifySubSectorFirst,
} from './vcTaxonomy';
import type { CompanyRecord } from '../types/starace';

function makeCompany(partial: Partial<CompanyRecord> & { slug: string; name: string }): CompanyRecord {
  return {
    slug: partial.slug,
    name: partial.name,
    legalEntity: partial.legalEntity ?? partial.name,
    batch: partial.batch ?? '2026-test',
    sector: partial.sector ?? '',
    hq: partial.hq ?? 'San Francisco, US',
    foundedAt: partial.foundedAt ?? '2025-01-01',
    websiteUrl: partial.websiteUrl ?? 'https://example.com',
    oneLiner: partial.oneLiner ?? '',
    techStack: partial.techStack ?? [],
    funding: partial.funding ?? {},
  };
}

test('VC taxonomy defines exactly 8 institutional Macro Domains and 50 atomic MECE Sub-Sectors', () => {
  assert.equal(MACRO_DOMAINS.length, 8);
  assert.equal(SUB_SECTORS.length, 50);
  assert.ok(TAXONOMY_ADVERSARIAL_DECISIONS.length >= 5);
  const domainIds = new Set(MACRO_DOMAINS.map((d) => d.id));
  for (const sub of SUB_SECTORS) {
    assert.ok(domainIds.has(sub.macroDomainId), `Unknown domainId ${sub.macroDomainId} on ${sub.id}`);
    assert.ok(sub.name.length > 0 && sub.nameEn.length > 0);
  }
});

test('Separates AI Silicon by application layer: Cloud ASIC vs Edge NPU vs Photonics/Cooling vs EDA/Foundry', () => {
  const etched = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'etched',
      name: 'Etched',
      sector: 'AI Silicon & Photonics',
      oneLiner: 'Hardwired Transformer ASIC (Sohu) delivering 20x cloud LLM inference throughput.',
    }),
  );
  assert.equal(etched.macroDomain, '芯片与先进半导体');
  assert.equal(etched.subSector, '云端推理与训练芯片');

  const hailo = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'hailo',
      name: 'Hailo',
      sector: 'Edge AI & Spatial Hardware',
      oneLiner: 'Ultra-efficient edge AI processors (Hailo-8 / Hailo-10H) running vision & SLMs at the edge.',
    }),
  );
  assert.equal(hailo.macroDomain, '芯片与先进半导体');
  assert.equal(hailo.subSector, '端侧与边缘 AI 芯片');

  const axelera = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'axelera-ai',
      name: 'Axelera AI',
      sector: 'AI Silicon & Photonics',
      oneLiner: 'Digital in-memory computing AI inference chips bringing datacenter vision compute to the edge.',
    }),
  );
  assert.equal(axelera.macroDomain, '芯片与先进半导体');
  assert.equal(axelera.subSector, '端侧与边缘 AI 芯片');

  const ayar = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'ayar-labs',
      name: 'Ayar Labs',
      sector: 'AI Silicon & Photonics',
      oneLiner: 'Co-packaged silicon photonics optical interconnect engines replacing copper links in AI clusters.',
    }),
  );
  assert.equal(ayar.macroDomain, '芯片与先进半导体');
  assert.equal(ayar.subSector, '光互联与硅光芯片');

  const chiplet = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'baya-systems',
      name: 'Baya Systems',
      sector: 'AI Silicon & Photonics',
      oneLiner: 'Chiplet interconnect fabric and CoWoS 2.5D/3D advanced packaging architecture for multi-die AI accelerators.',
    }),
  );
  assert.equal(chiplet.macroDomain, '芯片与先进半导体');
  assert.equal(chiplet.subSector, '先进封装与 Chiplet');

  const liquidCool = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'corintis',
      name: 'Corintis',
      sector: 'AI Silicon & Photonics',
      oneLiner: 'Microfluidic direct-to-chip liquid cooling coldplates for 1000W+ AI GPU racks in hyperscale data centers.',
    }),
  );
  assert.equal(liquidCool.macroDomain, '芯片与先进半导体');
  assert.equal(liquidCool.subSector, '数据中心液冷与热管理');

  const partcl = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'partcl',
      name: 'Partcl',
      sector: 'AI Silicon & Photonics',
      oneLiner: 'Design a chip in minutes — modernizes chip design automation and EDA with GPU physics models.',
    }),
  );
  assert.equal(partcl.macroDomain, '芯片与先进半导体');
  assert.equal(partcl.subSector, '半导体 EDA 与芯片设计工具');
});

test('Separates Embodied AI & Robotics across Form Factor, Brain/VLA, Core Components, Industrial & Surgical', () => {
  const unitree = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'unitree',
      name: 'Unitree Robotics',
      sector: 'Embodied AI & Robotics',
      oneLiner: 'Cost-disruptive quadrupeds and general-purpose G1 humanoid robot powered by in-house actuators.',
    }),
  );
  assert.equal(unitree.macroDomain, '具身智能与机器人');
  assert.equal(unitree.subSector, '通用人形与仿生整机');

  const skild = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'skild-ai',
      name: 'Skild AI',
      sector: 'Embodied AI & Robotics',
      oneLiner: 'General-purpose robot foundation model brain controlling quadruped and humanoid robots.',
    }),
  );
  assert.equal(skild.macroDomain, '具身智能与机器人');
  assert.equal(skild.subSector, '具身大脑与 VLA 基础模型');

  const mosense = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'mosense',
      name: 'MoSense',
      sector: 'Embodied AI & Robotics',
      oneLiner: 'Develops full-body tactile sensing systems and force sensors for dexterous robotic hands.',
    }),
  );
  assert.equal(mosense.macroDomain, '具身智能与机器人');
  assert.equal(mosense.subSector, '灵巧手与末端执行器');

  const silica = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'silica',
      name: 'Silica',
      sector: 'Embodied AI & Robotics',
      oneLiner: 'Actuators for Physical AI — affordable actuators that sense forces directly for all robots.',
    }),
  );
  assert.equal(silica.macroDomain, '具身智能与机器人');
  assert.equal(silica.subSector, '机器人关节、传感器与核心部件');

  const foundryRobotics = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'foundry-robotics',
      name: 'Foundry Robotics',
      sector: 'AI Silicon & Photonics',
      oneLiner: 'Autonomous industrial robotics systems for factory material handling and warehouse fulfillment.',
    }),
  );
  assert.equal(foundryRobotics.macroDomain, '具身智能与机器人');
  assert.equal(foundryRobotics.subSector, '工业、物流与特种作业机器人');

  const apricity = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'apricity-robotics',
      name: 'Apricity Robotics',
      sector: 'Healthcare & Digital Health',
      oneLiner: 'Autonomous healthcare robot assisting clinicians and nurses with bedside patient care.',
    }),
  );
  assert.equal(apricity.macroDomain, '具身智能与机器人');
  assert.equal(apricity.subSector, '手术与医疗康复机器人');
});

test('Adversarial VC split cleanly separates Spatial Computing, BCI, and Autonomous Mobility into 3 independent tracks', () => {
  const spatial = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'rokid-spatial',
      name: 'XREAL Optics',
      sector: 'Edge AI & Spatial Hardware',
      oneLiner: 'Birdbath and waveguide AR smart glasses with spatial computing display optics and AI wearable assistant.',
    }),
  );
  assert.equal(spatial.macroDomain, '商业航天、能源与前沿硬科技');
  assert.equal(spatial.subSector, '空间计算、AR 光学与 AI 可穿戴');

  const bci = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'synchron-bci',
      name: 'Precision Neuro',
      sector: 'Healthcare & Neurotech',
      oneLiner: 'Minimally invasive brain-computer interface (BCI) cortical electrode array decoding neural motor signals.',
    }),
  );
  assert.equal(bci.macroDomain, '商业航天、能源与前沿硬科技');
  assert.equal(bci.subSector, '脑机接口（BCI）与神经科技');

  const mobility = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'wayve-drive',
      name: 'Wayve',
      sector: 'Autonomous & Mobility Tech',
      oneLiner: 'End-to-end embodied AI autonomous driving and L4 robotaxi navigation stack with automotive LiDAR fusion.',
    }),
  );
  assert.equal(mobility.macroDomain, '商业航天、能源与前沿硬科技');
  assert.equal(mobility.subSector, '智能出行与自动驾驶');
});

test('Separates AI4S & Healthcare cleanly: Drug Discovery vs Autonomous Wet Labs vs Physics/Materials vs Clinical', () => {
  const evo = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'evolutionaryscale',
      name: 'EvolutionaryScale',
      sector: 'Biotech, MedTech & Synthetic Bio',
      oneLiner: 'Frontier generative biology and protein language models (ESM3) for novel enzyme and drug design.',
    }),
  );
  assert.equal(evo.macroDomain, 'AI4S、生物医药与医疗健康');
  assert.equal(evo.subSector, 'AI 创新药与分子设计');

  const opentrons = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'opentrons',
      name: 'Opentrons',
      sector: 'Embodied AI & Robotics',
      oneLiner: 'AI-driven robotic laboratory automation and automated liquid handling for wet labs.',
    }),
  );
  assert.equal(opentrons.macroDomain, 'AI4S、生物医药与医疗健康');
  assert.equal(opentrons.subSector, '自主实验室与科学实验自动化');

  const lila = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'lila-sciences',
      name: 'Lila Sciences',
      sector: 'AI4S',
      oneLiner: 'Autonomous AI science factories running self-driving laboratories for materials and biology.',
    }),
  );
  assert.equal(lila.macroDomain, 'AI4S、生物医药与医疗健康');
  assert.equal(lila.subSector, '自主实验室与科学实验自动化');

  const physicsx = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'physicsx',
      name: 'PhysicsX',
      sector: 'Industrial AI',
      oneLiner: 'Large geometry neural physics simulation accelerating aerospace CFD and FEA engineering.',
    }),
  );
  assert.equal(physicsx.macroDomain, 'AI4S、生物医药与医疗健康');
  assert.equal(physicsx.subSector, 'AI4S 物理仿真与新材料发现');

  const abridge = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'abridge',
      name: 'Abridge',
      sector: 'Healthcare & Digital Health',
      oneLiner: 'Ambient clinical documentation AI integrated into hospital EHR workflows for physicians.',
    }),
  );
  assert.equal(abridge.macroDomain, 'AI4S、生物医药与医疗健康');
  assert.equal(abridge.subSector, '临床 AI 诊疗与医学影像');
});

test('Prevents noisy upstream rawSector tags from hijacking substantive oneLiner classification', () => {
  const athenaLegal = classifyCompanyByVcTaxonomy(
    makeCompany({
      slug: 'athena-circle',
      name: 'Athena',
      sector: 'AI Silicon & Photonics', // Deliberately mislabeled upstream
      oneLiner: 'Athena Circle Corp., an AI-native legal technology startup automating contract review for law firms.',
    }),
  );
  assert.equal(athenaLegal.macroDomain, '垂直行业 AI 与企业应用');
  assert.equal(athenaLegal.subSector, '法律 AI 与合同智能');

  const restricted = classifySubSectorFirst('GPU kernel optimization and serverless inference cloud', {
    restrictedDomainId: 'ai-infra',
  });
  assert.equal(restricted.macroDomainId, 'ai-infra');
  assert.equal(restricted.subSector, '推理云与 GPU 算力集群');
});
