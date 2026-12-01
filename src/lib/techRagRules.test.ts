import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EARLY_STAGE_AI_CATALOG,
  convertSeedEntryToCorpusBundle,
  inferAiCategory,
  inferCountryFromHq,
} from './earlyStageCatalog';
import {
  TECH_RAG_KNOWLEDGE_BASE,
  assessCompanyWithTechRag,
  buildPaperPatentRagChunks,
  buildStandardDueDiligenceReport,
  filterHighConfidenceClaims,
} from './techRagRules';

test('EARLY_STAGE_AI_CATALOG contains 80+ global early-stage AI hardware & software companies with rounds & countries', () => {
  assert.ok(EARLY_STAGE_AI_CATALOG.length >= 80, `Expected >=80 catalog entries, got ${EARLY_STAGE_AI_CATALOG.length}`);

  const hwCount = EARLY_STAGE_AI_CATALOG.filter((s) => s.aiCategory === 'AI_HARDWARE').length;
  const swCount = EARLY_STAGE_AI_CATALOG.filter((s) => s.aiCategory === 'AI_SOFTWARE').length;
  const hybridCount = EARLY_STAGE_AI_CATALOG.filter((s) => s.aiCategory === 'HYBRID').length;
  assert.ok(hwCount >= 18, `Expected >=18 AI hardware companies, got ${hwCount}`);
  assert.ok(swCount >= 20, `Expected >=20 AI software companies, got ${swCount}`);
  assert.ok(hybridCount >= 5, `Expected >=5 hybrid companies, got ${hybridCount}`);

  const countries = new Set(EARLY_STAGE_AI_CATALOG.map((s) => s.country));
  assert.ok(countries.size >= 10, `Expected >=10 countries, got ${countries.size}`);
  assert.ok(countries.has('US') && countries.has('CN'));

  for (const seed of EARLY_STAGE_AI_CATALOG) {
    assert.ok(seed.round.length > 0, `${seed.slug} must have round`);
    const bundle = convertSeedEntryToCorpusBundle(seed);
    assert.equal(bundle.company.verificationTier, 'UNVERIFIED_DRAFT');
    assert.equal(bundle.company.country, seed.country);
    assert.equal(bundle.company.aiCategory, seed.aiCategory);
    assert.ok(bundle.claims.length >= 3);
    assert.ok(bundle.signals.length >= 1);
  }
});

test('inferCountryFromHq and inferAiCategory classify HQ strings and hardware/software cleanly', () => {
  assert.equal(inferCountryFromHq('San Francisco, CA'), 'US');
  assert.equal(inferCountryFromHq('Beijing, China'), 'CN');
  assert.equal(inferCountryFromHq('Paris, France'), 'FR');
  assert.equal(inferCountryFromHq('Munich, Germany'), 'DE');
  assert.equal(inferCountryFromHq('Tel Aviv, Israel'), 'IL');

  const etchedSeed =
    EARLY_STAGE_AI_CATALOG.find((s) => s.slug.includes('etched')) ||
    EARLY_STAGE_AI_CATALOG.find((s) => s.aiCategory === 'AI_HARDWARE')!;
  const etched = convertSeedEntryToCorpusBundle(etchedSeed).company;
  assert.equal(inferAiCategory(etched), 'AI_HARDWARE');
});

test('assessCompanyWithTechRag evaluates progress, capability level, and flags taxonomy drift', () => {
  assert.ok(TECH_RAG_KNOWLEDGE_BASE.length >= 10);

  const etchedSeed =
    EARLY_STAGE_AI_CATALOG.find((s) => s.slug.includes('etched')) ||
    EARLY_STAGE_AI_CATALOG.find((s) => s.aiCategory === 'AI_HARDWARE')!;
  const etched = convertSeedEntryToCorpusBundle(etchedSeed).company;

  // Deliberately pass a wrong taxonomy to verify drift detection
  const drifted = assessCompanyWithTechRag(
    etched,
    [],
    '垂直行业 AI 与企业应用',
    '法律、财税与专业服务 AI',
  );
  assert.equal(drifted.aiCategory, 'AI_HARDWARE');
  assert.ok(['L1', 'L2', 'L3', 'L4'].includes(drifted.capabilityLevel));
  assert.ok(drifted.techDirections.length >= 3);
  assert.equal(drifted.taxonomyReview.recommendedMacroDomain, '芯片与先进半导体');
  assert.equal(drifted.taxonomyReview.isMismatch, true);

  // When admin override metadata is supplied, mismatch flag clears
  const overridden = assessCompanyWithTechRag(
    etched,
    [],
    '芯片与先进半导体',
    '云端推理与训练芯片',
    { reviewedBy: 'admin', reviewedAt: '2026-03-10 12:00' },
  );
  assert.equal(overridden.taxonomyReview.isMismatch, false);
  assert.equal(overridden.taxonomyReview.overrideApplied, true);
});

test('buildStandardDueDiligenceReport produces 8 fixed-template DD sections and interview checklist', () => {
  const etchedSeed =
    EARLY_STAGE_AI_CATALOG.find((s) => s.slug.includes('etched')) ||
    EARLY_STAGE_AI_CATALOG.find((s) => s.aiCategory === 'AI_HARDWARE')!;
  const bundle = convertSeedEntryToCorpusBundle(etchedSeed);
  const assessment = assessCompanyWithTechRag(
    bundle.company,
    bundle.claims,
    '芯片与先进半导体',
    '云端推理与训练芯片',
  );
  const dd = buildStandardDueDiligenceReport(
    {
      company: bundle.company,
      macroDomain: '芯片与先进半导体',
      subSector: '云端推理与训练芯片',
      bmProfile: bundle.bmProfile,
      bmCoveragePct: 68,
      claims: bundle.claims,
      signals: bundle.signals,
      relatedCompanies: [],
    },
    assessment,
  );
  assert.equal(dd.verificationTier, 'UNVERIFIED_DRAFT');
  assert.equal(dd.sections.length, 8);
  assert.equal(dd.sections[0].no, '01');
  assert.equal(dd.sections[7].no, '08');
  assert.ok(dd.ddInterviewQuestions.length >= 4);
  assert.ok(dd.disclaimerZh.includes('信息源自互联网'));
  assert.ok(!dd.disclaimerZh.includes('未核对初版'));
  assert.ok(!dd.disclaimerZh.includes('500'));
  assert.ok(dd.unverifiedNarrativeSummary.charCount >= 550);
  assert.equal(dd.unverifiedNarrativeSummary.sections.length, 5);
  assert.deepEqual(
    dd.unverifiedNarrativeSummary.sections.map((s) => s.key),
    ['intro', 'product', 'highlights', 'shareholders', 'competitors'],
  );
  assert.deepEqual(dd.unverifiedNarrativeSummary.dimensionsCovered, [
    '企业简介',
    '产品与服务',
    '核心亮点',
    '主要股东',
    '竞争对手',
  ]);
});

test('Tech RAG analyzes collected papers & patents and indexes PAPER_PATENT RAG chunks', () => {
  const etchedSeed =
    EARLY_STAGE_AI_CATALOG.find((s) => s.slug.includes('etched')) ||
    EARLY_STAGE_AI_CATALOG.find((s) => s.aiCategory === 'AI_HARDWARE')!;
  const bundle = convertSeedEntryToCorpusBundle(etchedSeed);
  const augmentedClaims = [
    ...bundle.claims,
    {
      id: 'claim-paper-1',
      companySlug: bundle.company.slug,
      claimType: 'TECH_ARCHITECTURE',
      claimText:
        'Published arXiv paper at ISCA detailing hardwired Transformer systolic arrays with 10x token/W gain.',
      dimensions: ['TECH_ARCHITECTURE'],
      status: 'VERIFIED',
      evidenceIds: ['ev-p1'],
      sourceUrl: 'https://arxiv.org/abs/2501.00001',
      artifactSha256: 'abc123def4567890',
      quoteVerbatim: 'Our ISCA paper demonstrates 10x token/W inference efficiency on Sohu ASIC.',
      batch: 'unit-test',
    },
    {
      id: 'claim-patent-1',
      companySlug: bundle.company.slug,
      claimType: 'MOAT_IP',
      claimText:
        'Granted patent US11987654B2 covering on-chip SRAM weight scheduling for fixed Transformer datapaths.',
      dimensions: ['MOAT_IP'],
      status: 'VERIFIED',
      evidenceIds: ['ev-p2'],
      sourceUrl: 'https://patents.google.com/patent/US11987654B2',
      artifactSha256: 'def456abc7890123',
      quoteVerbatim: 'Patent US11987654B2 claims hardwired attention matmul scheduling.',
      batch: 'unit-test',
    },
    {
      id: 'claim-draft-noise',
      companySlug: bundle.company.slug,
      claimType: 'PRICING_MODEL',
      claimText: '自动建档占位条目，待通过官网核验。',
      dimensions: ['PRICING_MODEL'],
      status: 'UNVERIFIED_DRAFT',
      evidenceIds: [],
      sourceUrl: 'https://www.google.com/search?q=etched',
      artifactSha256: '',
      quoteVerbatim: '[批采初稿] 待核验线索',
      batch: 'unit-test',
    },
  ];

  const assessment = assessCompanyWithTechRag(
    bundle.company,
    augmentedClaims,
    '芯片与先进半导体',
    '云端推理与训练芯片',
  );
  const pp = assessment.paperPatentAnalysis;
  assert.ok(pp.papers.length >= 2, 'Should include both collected paper and domain KB papers');
  assert.ok(
    pp.papers.some((p) => p.origin === 'COLLECTED_CLAIM'),
    'Should extract collected paper from claims',
  );
  assert.ok(
    pp.patents.some((p) => p.patentNo === 'US11987654B2' && p.origin === 'COLLECTED_CLAIM'),
    'Should extract explicit patent number US11987654B2 from claims',
  );
  assert.ok(pp.academicDepthScore >= 58 && pp.academicDepthScore <= 96);
  assert.ok(pp.patentMoatScore >= 54 && pp.patentMoatScore <= 95);
  assert.ok(pp.ipSynthesisZh.includes('论文') && pp.ipSynthesisZh.includes('专利'));
  assert.ok(pp.ipRiskAlerts.length >= 1);

  const verifiedClaims = filterHighConfidenceClaims(augmentedClaims);
  assert.ok(
    verifiedClaims.some((c) => c.id === 'claim-paper-1'),
    'Should retain primary-backed verified claim',
  );
  assert.ok(
    !verifiedClaims.some((c) => c.id === 'claim-draft-noise'),
    'Should exclude [批采初稿] unverified placeholder from high-confidence verified DD',
  );

  const dd = buildStandardDueDiligenceReport(
    {
      company: bundle.company,
      macroDomain: '芯片与先进半导体',
      subSector: '云端推理与训练芯片',
      bmProfile: bundle.bmProfile,
      bmCoveragePct: 72,
      claims: augmentedClaims,
      signals: bundle.signals,
      relatedCompanies: [
        { slug: 'groq', name: 'Groq', sector: 'AI Silicon', similarity: 0.88, sharedReason: 'AI ASIC' },
      ],
    },
    assessment,
  );
  assert.ok(dd.unverifiedNarrativeSummary.text.includes('【企业简介】'));
  assert.ok(dd.unverifiedNarrativeSummary.text.includes('【产品与服务】'));
  assert.ok(dd.unverifiedNarrativeSummary.text.includes('【核心亮点】'));
  assert.ok(dd.unverifiedNarrativeSummary.text.includes('【主要股东】'));
  assert.ok(dd.unverifiedNarrativeSummary.text.includes('【竞争对手】'));
  assert.ok(dd.unverifiedNarrativeSummary.text.includes('Groq'));
  assert.equal(dd.unverifiedNarrativeSummary.sections.length, 5);
  assert.ok(
    dd.unverifiedNarrativeSummary.sections.every((s) => s.body.length >= 45 && !s.body.includes('【')),
    'Each narrative section body should be substantive and free of redundant bracket prefixes',
  );
  assert.ok(
    !/平台采集情报|未核对初版采集|语义相似度|知识树核心跟踪标的|证据覆盖率/.test(
      dd.unverifiedNarrativeSummary.text,
    ),
    'Executive snapshot prose must exclude internal collection/pipeline meta-language',
  );
  assert.ok(
    dd.unverifiedNarrativeSummary.charCount >= 450,
    `Expected rich dossier snapshot to be >= 450 editorial words, got ${dd.unverifiedNarrativeSummary.charCount}`,
  );
  assert.ok(dd.verifiedHighConfidenceSummary.verifiedClaimCount >= 2);
  assert.ok(
    dd.sections.some((s) => (s.verifiedEvidence?.length ?? 0) > 0),
    'Verified DD sections should embed primary verifiedEvidence items',
  );

  const chunks = buildPaperPatentRagChunks(
    [bundle.company],
    new Map([[bundle.company.slug, augmentedClaims]]),
    new Map([[bundle.company.slug, { macroDomain: '芯片与先进半导体', subSector: '云端推理与训练芯片' }]]),
  );
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].sourceType, 'PAPER_PATENT');
  assert.ok(chunks[0].content.includes('US11987654B2'));
});
