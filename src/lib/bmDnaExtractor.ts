import type { ClaimRecord, CompanyDossier } from '../types/starace';
import { formatCleanRound } from './companyDisplay';
import { formatUsd } from './companyMetrics';
import { inferAiCategory } from './earlyStageCatalog';

export type BmDnaKey =
  | 'value_proposition'
  | 'customer_segments'
  | 'channels'
  | 'revenue_model'
  | 'cost_structure'
  | 'defensibility';

export interface BmDnaDimensionItem {
  no: string;
  key: BmDnaKey;
  titleZh: string;
  titleEn: string;
  headline: string;
  bullets: string[];
  tags: string[];
}

/**
 * Strips internal scraper/pipeline prefixes so reader-facing prose stays purely substantive.
 */
export function stripPipelineMetaText(raw: string | undefined | null): string {
  if (!raw) return '';
  let text = raw
    .replace(/\[[^\]]*(?:初稿|采集|未核对|自动建档|线索|批采)[^\]]*\]\s*/g, '')
    .replace(/^(?:商业化与收费假设|早期进展与壁垒信号|核心亮点信号|平台采集情报显示|公开档案补充显示|公开竞争格局证据显示|资本与资金效率线索显示)[：:，,\s]*/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return '';
  if (
    /自动建档占位条目|待通过官网核验|等待首次一手证据|暂未完整公开披露|建立未核对初版尽调档案|后续可通过单公司定向采集|通过\s*WF-\d+.*自动建档|由管理员批量导入名单自动建档|待通过官网定价页与客户访谈/.test(
      text,
    )
  ) {
    return '';
  }
  return text;
}

function truncateClean(raw: string, maxLen = 150): string {
  const cleaned = stripPipelineMetaText(raw).replace(/[。.;；，,]+$/, '');
  if (!cleaned) return '';
  if (cleaned.length <= maxLen) return cleaned;
  let cut = cleaned.slice(0, maxLen);
  if (/[A-Za-z0-9]$/.test(cut) && /^[A-Za-z0-9]/.test(cleaned.slice(maxLen))) {
    const restMatch = cleaned.slice(maxLen).match(/^[A-Za-z0-9_-]{1,14}/);
    if (restMatch && cleaned.length <= maxLen + restMatch[0].length + 2) {
      return cleaned;
    }
    const lastSpace = cut.lastIndexOf(' ');
    if (lastSpace >= Math.floor(maxLen * 0.65)) {
      cut = cut.slice(0, lastSpace);
    }
  }
  return `${cut.replace(/[，,、；;：:\s\-]+$/, '')}…`;
}

function normalizeDedupeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s，。、；：,.!?;:()（）「」"'`\-—–]+/g, '')
    .slice(0, 32);
}

function pushUnique(target: string[], candidate: string, maxItems = 4, maxLen = 148): void {
  if (target.length >= maxItems) return;
  const clean = truncateClean(candidate, maxLen);
  if (!clean || clean.length < 8) return;
  const key = normalizeDedupeKey(clean);
  if (!key) return;
  if (target.some((item) => {
    const existingKey = normalizeDedupeKey(item);
    return existingKey === key || existingKey.includes(key.slice(0, 20)) || key.includes(existingKey.slice(0, 20));
  })) {
    return;
  }
  target.push(clean);
}

function collectClaimsForModule(
  claims: ClaimRecord[],
  dimKeys: string[],
  typeRegex: RegExp,
  limit = 3,
): string[] {
  const upperDims = new Set(dimKeys.map((d) => d.toUpperCase()));
  const out: string[] = [];
  for (const cl of claims) {
    if (out.length >= limit) break;
    const matchDim = (cl.dimensions || []).some((d) => upperDims.has(d.toUpperCase()));
    const matchType = typeRegex.test(cl.claimType || '');
    if (!matchDim && !matchType) continue;
    pushUnique(out, cl.claimText, limit, 148);
  }
  return out;
}

function collectArticleSentences(
  dossier: Pick<CompanyDossier, 'article'>,
  sectionKeys: string[],
  limit = 3,
): string[] {
  const out: string[] = [];
  const sections = dossier.article?.sections || [];
  for (const key of sectionKeys) {
    const sec = sections.find((s) => s.key === key);
    if (!sec) continue;
    for (const s of sec.sentences || []) {
      if (out.length >= limit) break;
      if (s.binding === 'UNKNOWN' || s.binding === 'METHOD') continue;
      if (/未披露|无法确认|尚无公开/.test(s.text)) continue;
      pushUnique(out, s.text, limit, 148);
    }
  }
  return out;
}

function getScoreRationale(dossier: Pick<CompanyDossier, 'article'>, keys: string[]): string {
  const scores = dossier.article?.scores;
  if (!scores) return '';
  for (const k of keys) {
    const item = scores[k];
    if (item?.rationale) {
      const cleaned = truncateClean(item.rationale, 120);
      if (cleaned) return cleaned;
    }
  }
  return '';
}

function splitHeadlineAndBullets(
  candidates: string[],
  preferredHeadline: string,
  fallbackBullets: string[],
): { headline: string; bullets: string[] } {
  const pool: string[] = [];
  for (const item of candidates) {
    pushUnique(pool, item, 6, 148);
  }
  for (const fb of fallbackBullets) {
    pushUnique(pool, fb, 6, 148);
  }
  const cleanPreferred = truncateClean(preferredHeadline, 118);
  const headline = cleanPreferred || pool[0] || '';
  const headlineKey = normalizeDedupeKey(headline);
  const bullets: string[] = [];
  for (const item of pool) {
    if (bullets.length >= 3) break;
    const itemKey = normalizeDedupeKey(item);
    if (
      headlineKey &&
      (itemKey === headlineKey ||
        (itemKey.length >= 16 && headlineKey.includes(itemKey.slice(0, 18))) ||
        (headlineKey.length >= 16 && itemKey.includes(headlineKey.slice(0, 18))))
    ) {
      continue;
    }
    pushUnique(bullets, item, 3, 148);
  }
  if (bullets.length === 0 && fallbackBullets.length > 0) {
    for (const fb of fallbackBullets) {
      pushUnique(bullets, fb, 2, 148);
    }
  }
  return { headline, bullets };
}

/**
 * Extracts rich, substantive business-model insights for all 6 BM-DNA dimensions
 * without leaking internal collection, binding, or pipeline status jargon, and
 * without repeating the headline inside bullets or across adjacent cards.
 */
export function buildBmDnaMatrix(
  dossier: Pick<
    CompanyDossier,
    'company' | 'macroDomain' | 'subSector' | 'claims' | 'signals' | 'relatedCompanies' | 'article' | 'techAssessment'
  >,
): BmDnaDimensionItem[] {
  const { company, macroDomain, subSector, claims, signals, relatedCompanies, article, techAssessment } = dossier;
  const aiCategory = inferAiCategory(company);
  const isHardware = aiCategory === 'AI_HARDWARE';
  const isHybrid = aiCategory === 'HYBRID';
  const techTags = (
    company.techStack && company.techStack.length > 0
      ? company.techStack
      : techAssessment?.techDirections?.[0]?.matchedTags || [subSector]
  ).slice(0, 4);
  const primaryTechDir = techAssessment?.techDirections?.[0]?.titleZh || subSector;
  const cleanRound = formatCleanRound(company.funding?.latest_round, 'zh');
  const fundingAmt =
    typeof company.funding?.amount === 'number' && company.funding.amount > 0
      ? formatUsd(company.funding.amount)
      : '';
  const topPaper = techAssessment?.paperPatentAnalysis?.papers?.[0];
  const topPatent = techAssessment?.paperPatentAnalysis?.patents?.[0];

  // Track globally used keys so adjacent BM-DNA cards don't repeat the same claim verbatim
  const usedAcrossCards = new Set<string>();
  const pushDistinctGlobal = (target: string[], candidate: string, maxItems = 5) => {
    const clean = truncateClean(candidate, 148);
    if (!clean || clean.length < 8) return;
    const key = normalizeDedupeKey(clean);
    if (!key || usedAcrossCards.has(key)) return;
    const before = target.length;
    pushUnique(target, clean, maxItems, 148);
    if (target.length > before) {
      usedAcrossCards.add(key);
    }
  };

  // 01 Value Proposition (价值主张)
  const vpPool: string[] = [];
  for (const txt of collectClaimsForModule(claims, ['VALUE_PROPOSITION', 'PRODUCT', 'PROBLEM', 'TECH'], /PRODUCT|PROBLEM|VALUE|TECH|ARCHITECTURE/i, 4)) {
    pushDistinctGlobal(vpPool, txt, 5);
  }
  for (const txt of collectArticleSentences(dossier, ['product', 'company_snapshot'], 4)) {
    pushDistinctGlobal(vpPool, txt, 5);
  }
  const prodScoreRat = getScoreRationale(dossier, ['product', 'product_strength']);
  if (prodScoreRat) pushDistinctGlobal(vpPool, `产品矩阵与能力评估：${prodScoreRat}`, 5);
  const vp = splitHeadlineAndBullets(vpPool, company.oneLiner, [
    `聚焦「${primaryTechDir}」核心痛点，依托 ${techTags.slice(0, 3).join('、')} 提供生产级交付能力`,
    `切入「${subSector}」高价值工作流，将核心工程能力转化为低延迟、可规模复用的产品体系`,
  ]);

  // 02 Customer Segments (客户分层)
  const csPool: string[] = [];
  for (const txt of collectClaimsForModule(claims, ['CUSTOMER_SEGMENTS', 'CUSTOMER', 'DEMAND', 'MARKET'], /CUSTOMER|SEGMENT|USER|ENTERPRISE|DEMAND/i, 4)) {
    pushDistinctGlobal(csPool, txt, 5);
  }
  for (const txt of collectArticleSentences(dossier, ['customers'], 4)) {
    pushDistinctGlobal(csPool, txt, 5);
  }
  const marketScoreRat = getScoreRationale(dossier, ['market', 'market_size']);
  if (marketScoreRat) pushDistinctGlobal(csPool, `市场体量与需求覆盖：${marketScoreRat}`, 5);
  const cs = splitHeadlineAndBullets(csPool, '', [
    isHardware
      ? `核心服务对算力效率、系统精度或产线自动化有刚性需求的大型科技企业、数据中心与工业制造客户`
      : isHybrid
        ? `面向头部行业客户与工程研发团队，覆盖高复杂度软硬协同应用场景`
        : `核心面向高成长研发团队、AI 原生应用厂商及对稳定性与合规性要求较高的中大型企业客户`,
    `立足「${macroDomain} / ${subSector}」细分场景，从高付费意愿的标杆客户切入并向腰部标准化客群扩张`,
  ]);

  // 03 Channels & GTM (获客渠道)
  const chPool: string[] = [];
  for (const txt of collectClaimsForModule(claims, ['CHANNELS', 'GTM', 'DISTRIBUTION', 'SALES'], /GTM|CHANNEL|SALES|DISTRIBUT|PARTNER|ECOSYSTEM/i, 4)) {
    pushDistinctGlobal(chPool, txt, 5);
  }
  for (const txt of collectArticleSentences(dossier, ['gtm'], 4)) {
    pushDistinctGlobal(chPool, txt, 5);
  }
  const regScoreRat = getScoreRationale(dossier, ['regulation', 'compliance', 'compliance_trust']);
  if (regScoreRat) pushDistinctGlobal(chPool, `大客户准入与合规背书：${regScoreRat}`, 5);
  const ch = splitHeadlineAndBullets(chPool, '', [
    isHardware
      ? `以标杆客户联合验证（POC）、行业展会与头部系统集成商/产业链伙伴导入为主要商业拓展路径`
      : `结合开发者自助试用（PLG）、技术社区口碑扩散与面向中大型企业的直销解决方案团队双轮驱动`,
    isHardware
      ? `通过工程样机实测指标建立行业标杆，缩短大客户供应链认证与批量采购周期`
      : `借助文档生态、SDK/API 集成及安全合规认证降低企业采购决策摩擦`,
  ]);

  // 04 Revenue & Pricing (营收定价)
  const revPool: string[] = [];
  for (const txt of collectClaimsForModule(claims, ['REVENUE_MODEL', 'PRICING', 'MONETIZATION', 'TRACTION'], /PRICING|REVENUE|BUSINESS_MODEL|MONETIZ|TRACTION|ARR/i, 4)) {
    pushDistinctGlobal(revPool, txt, 5);
  }
  for (const txt of collectArticleSentences(dossier, ['pricing_monetization', 'funding_traction'], 4)) {
    pushDistinctGlobal(revPool, txt, 5);
  }
  const topSignal = signals?.[0];
  if (topSignal?.summary && /revenue|arr|pricing|\$|融资|合同|订单|商业化/i.test(`${topSignal.title} ${topSignal.summary}`)) {
    pushDistinctGlobal(revPool, topSignal.summary, 5);
  }
  const rev = splitHeadlineAndBullets(revPool, '', [
    isHardware
      ? `以整机/模组硬件销售为基础，叠加配套控制软件授权、技术定制开发及长期运维服务收入`
      : `采用分层订阅制（SaaS Seat / Enterprise License）与按调用量/算力消耗弹性计费相结合的变现结构`,
    fundingAmt
      ? `资本市场持续加注（${cleanRound} · ${fundingAmt}），为规模化商业扩张与大客户交付提供充沛资金缓冲`
      : `依托高频刚需场景持续提升单客户年化合同额（ACV）与净美元留存率（NDR）`,
  ]);

  // 05 Cost Structure (成本结构)
  const costPool: string[] = [];
  const costScoreRat = getScoreRationale(dossier, ['cost', 'cost_structure']);
  if (costScoreRat) pushDistinctGlobal(costPool, `单位经济与成本特征：${costScoreRat}`, 5);
  for (const txt of collectClaimsForModule(claims, ['COST_STRUCTURE', 'COST', 'UNIT_ECONOMICS', 'SUPPLY_CHAIN'], /COST|MARGIN|UNIT_ECONOM|INFRA|BOM|SUPPLY/i, 4)) {
    pushDistinctGlobal(costPool, txt, 5);
  }
  const teamScoreRat = getScoreRationale(dossier, ['team', 'team_background']);
  if (teamScoreRat) pushDistinctGlobal(costPool, `核心研发组织规模：${teamScoreRat}`, 5);
  const cost = splitHeadlineAndBullets(costPool, '', [
    isHardware
      ? `核心成本集中在流片/关键元器件 BOM、工程研发投入与量产良率爬坡，随出货量放大具备显著规模摊薄效应`
      : `主要成本由底层 GPU/云基础设施算力消耗与核心算法工程研发薪酬构成，随调度效率与软件复用率提升持续优化毛利`,
    isHardware
      ? `供应链直采与软硬一体化架构设计是决定单台毛利率与交付周期的关键杠杆`
      : `边际交付成本可控，工作流标准化与企业级客单价提升有望进一步放大净现金流杠杆`,
  ]);

  // 06 Defensibility & Moat (壁垒护城河)
  const moatPool: string[] = [];
  for (const txt of collectClaimsForModule(claims, ['DEFENSIBILITY', 'MOAT', 'IP', 'COMPETITION', 'COMPLIANCE'], /MOAT|IP|PATENT|COMPETITION|COMPLIANCE|SECURITY|SWITCHING/i, 4)) {
    pushDistinctGlobal(moatPool, txt, 5);
  }
  for (const txt of collectArticleSentences(dossier, ['competition', 'opportunity'], 4)) {
    pushDistinctGlobal(moatPool, txt, 5);
  }
  if (topPatent) {
    pushDistinctGlobal(
      moatPool,
      `知识产权布局：${topPatent.patentNo}（${topPatent.title}）${topPatent.moatAnalysisZh ? `，${topPatent.moatAnalysisZh}` : ''}`,
      5,
    );
  }
  if (topPaper) {
    pushDistinctGlobal(
      moatPool,
      `前沿技术沉淀：紧扣《${topPaper.title}》（${topPaper.venue} ${topPaper.year}）等核心架构路线`,
      5,
    );
  }
  const peerList = [
    ...(article?.comparables || []).slice(0, 2).map((c) => c.chinaCompanySlug),
    ...(relatedCompanies || []).slice(0, 2).map((r) => r.name),
  ].slice(0, 3);
  const moat = splitHeadlineAndBullets(moatPool, '', [
    peerList.length > 0
      ? `在「${subSector}」赛道与 ${peerList.join('、')} 等同类企业展开差异化竞争，依托工程深度与客户工作流迁移成本建立护城河`
      : `依托「${techTags.slice(0, 3).join(' / ')}」核心技术栈积累与深度行业场景打磨构筑先发壁垒`,
    `通过长期客户生产环境数据闭环与企业级合规认证，形成难以被通用模型或新入局者复制的切换壁垒`,
  ]);

  return [
    {
      no: '01',
      key: 'value_proposition',
      titleZh: '价值主张',
      titleEn: 'Value Proposition',
      headline: vp.headline,
      bullets: vp.bullets,
      tags: techTags.slice(0, 3),
    },
    {
      no: '02',
      key: 'customer_segments',
      titleZh: '客户分层',
      titleEn: 'Customer Segments',
      headline: cs.headline,
      bullets: cs.bullets,
      tags: [subSector, company.hq && !/unknown|未披露/i.test(company.hq) ? company.hq.split(',')[0] : company.country || '全球市场'].filter(Boolean),
    },
    {
      no: '03',
      key: 'channels',
      titleZh: '获客渠道',
      titleEn: 'Channels & GTM',
      headline: ch.headline,
      bullets: ch.bullets,
      tags: [isHardware ? '大客户导入 / POC' : '开发者生态 + 企业直销'],
    },
    {
      no: '04',
      key: 'revenue_model',
      titleZh: '营收定价',
      titleEn: 'Revenue & Pricing',
      headline: rev.headline,
      bullets: rev.bullets,
      tags: [isHardware ? '软硬协同交付' : '订阅 / 用量计费', ...(fundingAmt ? [`${cleanRound} ${fundingAmt}`] : [])],
    },
    {
      no: '05',
      key: 'cost_structure',
      titleZh: '成本结构',
      titleEn: 'Cost Structure',
      headline: cost.headline,
      bullets: cost.bullets,
      tags: [isHardware ? 'BOM / 量产良率' : '算力推理 / 研发投入'],
    },
    {
      no: '06',
      key: 'defensibility',
      titleZh: '壁垒护城河',
      titleEn: 'Moat & Defensibility',
      headline: moat.headline,
      bullets: moat.bullets,
      tags: [
        ...(topPatent ? [topPatent.patentNo] : []),
        techAssessment?.capabilityLabelZh || '工程与生态壁垒',
      ].slice(0, 2),
    },
  ];
}
