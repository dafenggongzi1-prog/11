/**
 * Pure domain model, strict schema validation, HTML/URL sanitization,
 * and SaaS order lifecycle state machine for the Third-Party Service Provider
 * Open API & Independent Ecosystem Portal.
 */

export type PartnerCategory = 'GOV_PARK' | 'LEGAL' | 'AUDIT' | 'FA' | 'RECRUITING';

export type PartnerReviewStatus = 'APPROVED' | 'PENDING_REVIEW' | 'REJECTED';

export type PartnerProvisionMode = 'PLATFORM_CURATED' | 'PARTNER_OPEN_API';

export type PartnerOrderStage =
  | 'SUBMITTED'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'DELIVERED'
  | 'COMPLETED';

export interface PartnerCategoryMeta {
  id: PartnerCategory;
  labelZh: string;
  shortLabelZh: string;
  labelEn: string;
  descriptionZh: string;
  typicalClientsZh: string;
}

export const PARTNER_CATEGORIES: PartnerCategoryMeta[] = [
  {
    id: 'GOV_PARK',
    labelZh: '地方招商引资平台',
    shortLabelZh: '招商引资',
    labelEn: 'Government & Science Parks',
    descriptionZh: '高新区管委会、产业引导基金、算力/载体补贴与硬科技落地专班',
    typicalClientsZh: '扩产落地、研发中心选址、算力券与产业基金对接',
  },
  {
    id: 'LEGAL',
    labelZh: '科创律所与合规',
    shortLabelZh: '律师合规',
    labelEn: 'Tech Legal & Compliance',
    descriptionZh: '跨境股权架构（VIE/红筹）、融资协议 SPA、AI 数据合规与专利布局',
    typicalClientsZh: '美元/人民币融资交割、出海合规、IP FTO 核查',
  },
  {
    id: 'AUDIT',
    labelZh: '财务审计与税筹',
    shortLabelZh: '审计税筹',
    labelEn: 'Financial Audit & Tax',
    descriptionZh: 'IPO 规范审计、高新/研发加计扣除、跨境主体财税内控与尽调 FDD',
    typicalClientsZh: 'B 轮后规范财务、并购财税尽调、境外子公司账务',
  },
  {
    id: 'FA',
    labelZh: '专业财顾 (FA)',
    shortLabelZh: '专业财顾',
    labelEn: 'Boutique Financial Advisory',
    descriptionZh: '硬科技股权融资财务顾问、估值建模、头部美元/国资基金路演闭环',
    typicalClientsZh: 'Pre-A 至 C 轮融资操盘、并购整合与老股转让',
  },
  {
    id: 'RECRUITING',
    labelZh: '硬科技招聘支持',
    shortLabelZh: '招聘支持',
    labelEn: 'Executive & Tech Recruiting',
    descriptionZh: '大模型/具身智能首席科学家、CTO/CFO 高管寻访与海外华人回流通道',
    typicalClientsZh: '核心创始高管猎聘、研发团队整建制搭建与薪酬对标',
  },
];

export const PARTNER_CATEGORY_MAP: Record<PartnerCategory, PartnerCategoryMeta> =
  Object.fromEntries(PARTNER_CATEGORIES.map((c) => [c.id, c])) as Record<
    PartnerCategory,
    PartnerCategoryMeta
  >;

export const PARTNER_ORDER_STAGES: Array<{
  stage: PartnerOrderStage;
  labelZh: string;
  defaultProgressPct: number;
}> = [
  { stage: 'SUBMITTED', labelZh: '已提交需求', defaultProgressPct: 10 },
  { stage: 'ACCEPTED', labelZh: '服务商已受理', defaultProgressPct: 30 },
  { stage: 'IN_PROGRESS', labelZh: '方案执行中', defaultProgressPct: 65 },
  { stage: 'DELIVERED', labelZh: '成果已交付', defaultProgressPct: 90 },
  { stage: 'COMPLETED', labelZh: '验收结项', defaultProgressPct: 100 },
];

export const PARTNER_ORDER_STAGE_INDEX: Record<PartnerOrderStage, number> = {
  SUBMITTED: 0,
  ACCEPTED: 1,
  IN_PROGRESS: 2,
  DELIVERED: 3,
  COMPLETED: 4,
};

export interface PartnerServiceOffering {
  id: string;
  title: string;
  description: string;
  deliverable: string;
  typicalCycle: string;
  feeModel: string;
}

export interface PartnerServiceOutcome {
  metricLabel: string;
  metricValue: string;
  benchmarkNote: string;
}

export interface PartnerProcessStage {
  step: number;
  title: string;
  sla: string;
  description: string;
}

export interface PartnerCaseStudy {
  id: string;
  title: string;
  clientSector: string;
  challenge: string;
  execution: string;
  verifiedResult: string;
  year: string;
}

export interface PartnerProfileSnapshot {
  tagline: string;
  summary: string;
  serviceRegions: string[];
  serviceOfferings: PartnerServiceOffering[];
  serviceOutcomes: PartnerServiceOutcome[];
  processStages: PartnerProcessStage[];
  caseStudies: PartnerCaseStudy[];
  websiteUrl?: string;
  contactEmail?: string;
}

export interface PublicPartnerRecord {
  id: string;
  slug: string;
  name: string;
  category: PartnerCategory;
  city: string;
  establishedYear: number;
  verifiedBadge: string;
  provisionMode: PartnerProvisionMode;
  apiSyncEnabled: boolean;
  publishedVersion: number;
  publishedAt: string;
  profile: PartnerProfileSnapshot;
  stats: {
    completedOrders: number;
    activeOrders: number;
    avgResponseHours: number;
    satisfactionPct: number;
  };
}

export interface AdminPartnerRecord extends PublicPartnerRecord {
  reviewStatus: PartnerReviewStatus;
  draftProfile: PartnerProfileSnapshot | null;
  draftSubmittedAt: string | null;
  draftSubmittedBy: string | null;
  lastReviewNote: string | null;
  lastReviewedAt: string | null;
  lastReviewedBy: string | null;
  apiKeyPrefix: string | null;
  apiKeyActive: boolean;
  apiKeyLastUsedAt: string | null;
}

export interface PartnerOrderTimelineEvent {
  id: string;
  at: string;
  actor: 'CLIENT' | 'PARTNER_API' | 'PLATFORM_ADMIN';
  actorName: string;
  stage: PartnerOrderStage;
  progressPct: number;
  title: string;
  detail: string;
  deliverableNote?: string;
}

export interface PartnerServiceOrder {
  id: string;
  trackingCode: string;
  partnerId: string;
  partnerSlug: string;
  partnerName: string;
  partnerCategory: PartnerCategory;
  offeringId?: string;
  offeringTitle: string;
  clientUserId?: string;
  clientName: string;
  clientCompany: string;
  clientContact: string;
  budgetRange: string;
  requirementBrief: string;
  stage: PartnerOrderStage;
  progressPct: number;
  externalRefId?: string;
  latestMilestoneTitle: string;
  createdAt: string;
  updatedAt: string;
  timeline: PartnerOrderTimelineEvent[];
}

export interface PartnerOpenApiSyncLog {
  id: string;
  at: string;
  partnerId: string;
  partnerName: string;
  endpoint: string;
  action: 'PROFILE_DRAFT_PUSH' | 'ORDER_PROGRESS_SYNC' | 'KEY_ISSUED' | 'KEY_REVOKED' | 'DRAFT_APPROVED' | 'DRAFT_REJECTED';
  summary: string;
}

/**
 * Strips HTML tags, script/style blocks, and control characters to keep
 * all partner-supplied fields strictly plain text safe for rendering.
 */
export function sanitizePlainText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  const withoutScripts = input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return withoutScripts.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Validates external URLs for public display:
 * Only http/https allowed; rejects javascript:, data:, localhost, loopback,
 * link-local, and RFC1918 private IP ranges.
 */
export function validateSafePublicUrl(raw: unknown): { ok: true; url?: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { ok: true, url: undefined };
  }
  const str = String(raw).trim();
  if (str.length > 300) {
    return { ok: false, error: '官网链接长度不能超过 300 字符' };
  }
  let parsed: URL;
  try {
    parsed = new URL(str);
  } catch {
    return { ok: false, error: '无效的官网 URL 格式' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: '仅允许 https:// 或 http:// 协议链接' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    return { ok: false, error: '不允许填写内网或本地回环地址' };
  }
  return { ok: true, url: parsed.toString() };
}

export function isValidPartnerCategory(val: unknown): val is PartnerCategory {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(PARTNER_CATEGORY_MAP, val);
}

export function isValidOrderStage(val: unknown): val is PartnerOrderStage {
  return (
    val === 'SUBMITTED' ||
    val === 'ACCEPTED' ||
    val === 'IN_PROGRESS' ||
    val === 'DELIVERED' ||
    val === 'COMPLETED'
  );
}

/**
 * Validates whether an order can transition from currentStage to nextStage.
 * - No backward transitions allowed.
 * - Cannot jump directly from SUBMITTED to COMPLETED without passing ACCEPTED/IN_PROGRESS/DELIVERED.
 * - Updating progress within the same active stage (ACCEPTED / IN_PROGRESS / DELIVERED) is permitted.
 */
export function canTransitionOrderStage(
  currentStage: PartnerOrderStage,
  nextStage: PartnerOrderStage,
): { ok: true } | { ok: false; error: string } {
  const curIdx = PARTNER_ORDER_STAGE_INDEX[currentStage];
  const nextIdx = PARTNER_ORDER_STAGE_INDEX[nextStage];
  if (currentStage === 'COMPLETED' && nextStage !== 'COMPLETED') {
    return { ok: false, error: '已结项订单不可回退状态' };
  }
  if (nextIdx < curIdx) {
    return { ok: false, error: `订单状态不可从 ${currentStage} 回退至 ${nextStage}` };
  }
  if (currentStage === 'SUBMITTED' && nextStage === 'COMPLETED') {
    return { ok: false, error: '新需求不可直接跳过受理与交付步骤标记为结项' };
  }
  return { ok: true };
}

export function validateAndSanitizePartnerProfile(
  raw: unknown,
): { ok: true; profile: PartnerProfileSnapshot } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: '请提供符合规范的 JSON 服务档案对象' };
  }
  const obj = raw as Record<string, unknown>;

  const tagline = sanitizePlainText(obj.tagline, 120);
  if (tagline.length < 6) {
    return { ok: false, error: '一句话定位（tagline）至少需要 6 个字' };
  }

  const summary = sanitizePlainText(obj.summary, 600);
  if (summary.length < 16) {
    return { ok: false, error: '机构服务简介（summary）至少需要 16 个字' };
  }

  const rawRegions = Array.isArray(obj.serviceRegions) ? obj.serviceRegions : [];
  const serviceRegions = rawRegions
    .map((r) => sanitizePlainText(r, 32))
    .filter((r) => r.length > 0)
    .slice(0, 8);
  if (serviceRegions.length === 0) {
    return { ok: false, error: '至少需要提供 1 个服务覆盖区域（serviceRegions）' };
  }

  const rawOfferings = Array.isArray(obj.serviceOfferings) ? obj.serviceOfferings : [];
  if (rawOfferings.length === 0 || rawOfferings.length > 8) {
    return { ok: false, error: '服务内容（serviceOfferings）需包含 1-8 项结构化服务' };
  }
  const serviceOfferings: PartnerServiceOffering[] = [];
  for (let i = 0; i < rawOfferings.length; i += 1) {
    const item = rawOfferings[i] as Record<string, unknown>;
    const title = sanitizePlainText(item?.title, 80);
    const description = sanitizePlainText(item?.description, 320);
    const deliverable = sanitizePlainText(item?.deliverable, 140);
    const typicalCycle = sanitizePlainText(item?.typicalCycle, 48);
    const feeModel = sanitizePlainText(item?.feeModel, 80);
    if (title.length < 2 || description.length < 6) {
      return { ok: false, error: `第 ${i + 1} 项服务内容缺少有效标题或描述` };
    }
    serviceOfferings.push({
      id: sanitizePlainText(item?.id, 40) || `off-${i + 1}`,
      title,
      description,
      deliverable: deliverable || '标准化交付报告与执行清单',
      typicalCycle: typicalCycle || '2-6 周',
      feeModel: feeModel || '项目制 / 按里程碑结算',
    });
  }

  const rawOutcomes = Array.isArray(obj.serviceOutcomes) ? obj.serviceOutcomes : [];
  if (rawOutcomes.length === 0 || rawOutcomes.length > 6) {
    return { ok: false, error: '服务效果（serviceOutcomes）需包含 1-6 项可量化指标' };
  }
  const serviceOutcomes: PartnerServiceOutcome[] = [];
  for (let i = 0; i < rawOutcomes.length; i += 1) {
    const item = rawOutcomes[i] as Record<string, unknown>;
    const metricLabel = sanitizePlainText(item?.metricLabel, 48);
    const metricValue = sanitizePlainText(item?.metricValue, 36);
    const benchmarkNote = sanitizePlainText(item?.benchmarkNote, 140);
    if (!metricLabel || !metricValue) {
      return { ok: false, error: `第 ${i + 1} 项服务效果指标缺少名称或量化数值` };
    }
    serviceOutcomes.push({
      metricLabel,
      metricValue,
      benchmarkNote: benchmarkNote || '经历史项目实测统计',
    });
  }

  const rawStages = Array.isArray(obj.processStages) ? obj.processStages : [];
  if (rawStages.length < 2 || rawStages.length > 6) {
    return { ok: false, error: '服务过程（processStages）需包含 2-6 个标准执行阶段' };
  }
  const processStages: PartnerProcessStage[] = [];
  for (let i = 0; i < rawStages.length; i += 1) {
    const item = rawStages[i] as Record<string, unknown>;
    const title = sanitizePlainText(item?.title, 48);
    const sla = sanitizePlainText(item?.sla, 36);
    const description = sanitizePlainText(item?.description, 220);
    if (!title || description.length < 4) {
      return { ok: false, error: `第 ${i + 1} 个服务过程阶段缺少标题或说明` };
    }
    processStages.push({
      step: i + 1,
      title,
      sla: sla || 'T+3 工作日',
      description,
    });
  }

  const rawCases = Array.isArray(obj.caseStudies) ? obj.caseStudies : [];
  if (rawCases.length === 0 || rawCases.length > 6) {
    return { ok: false, error: '案例展示（caseStudies）需包含 1-6 个脱敏真实案例' };
  }
  const caseStudies: PartnerCaseStudy[] = [];
  for (let i = 0; i < rawCases.length; i += 1) {
    const item = rawCases[i] as Record<string, unknown>;
    const title = sanitizePlainText(item?.title, 90);
    const clientSector = sanitizePlainText(item?.clientSector, 48);
    const challenge = sanitizePlainText(item?.challenge, 240);
    const execution = sanitizePlainText(item?.execution, 280);
    const verifiedResult = sanitizePlainText(item?.verifiedResult, 180);
    const year = sanitizePlainText(item?.year, 12) || '2025';
    if (title.length < 4 || verifiedResult.length < 4) {
      return { ok: false, error: `第 ${i + 1} 个案例展示缺少标题或交付结果` };
    }
    caseStudies.push({
      id: sanitizePlainText(item?.id, 40) || `case-${i + 1}`,
      title,
      clientSector: clientSector || '硬科技 / AI',
      challenge: challenge || '项目关键节点紧迫，需专业机构快速介入。',
      execution: execution || '按既定里程碑完成尽调、方案设计与交付落地。',
      verifiedResult,
      year,
    });
  }

  const urlCheck = validateSafePublicUrl(obj.websiteUrl);
  if (!urlCheck.ok) {
    return { ok: false, error: urlCheck.error };
  }

  let contactEmail: string | undefined;
  if (obj.contactEmail !== undefined && String(obj.contactEmail).trim() !== '') {
    const cleanEmail = sanitizePlainText(obj.contactEmail, 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: '联系邮箱格式不正确' };
    }
    contactEmail = cleanEmail;
  }

  return {
    ok: true,
    profile: {
      tagline,
      summary,
      serviceRegions,
      serviceOfferings,
      serviceOutcomes,
      processStages,
      caseStudies,
      websiteUrl: urlCheck.url,
      contactEmail,
    },
  };
}

export interface ValidatedClientOrderInput {
  partnerId: string;
  offeringId?: string;
  clientName: string;
  clientCompany: string;
  clientContact: string;
  budgetRange: string;
  requirementBrief: string;
}

export function validateClientOrderInput(
  raw: unknown,
): { ok: true; data: ValidatedClientOrderInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: '需求提交参数无效' };
  }
  const obj = raw as Record<string, unknown>;
  const partnerId = sanitizePlainText(obj.partnerId, 64);
  if (!partnerId) {
    return { ok: false, error: '请选择目标第三方服务商' };
  }
  const clientName = sanitizePlainText(obj.clientName, 48);
  if (clientName.length < 2) {
    return { ok: false, error: '请填写您的姓名或称呼（至少 2 字）' };
  }
  const clientCompany = sanitizePlainText(obj.clientCompany, 80);
  if (clientCompany.length < 2) {
    return { ok: false, error: '请填写您的公司或机构名称' };
  }
  const clientContact = sanitizePlainText(obj.clientContact, 80);
  if (clientContact.length < 5) {
    return { ok: false, error: '请填写有效的联系邮箱、微信号或手机号' };
  }
  const requirementBrief = sanitizePlainText(obj.requirementBrief, 1000);
  if (requirementBrief.length < 10) {
    return { ok: false, error: '请简要描述您的业务需求与时间目标（至少 10 字）' };
  }
  const budgetRange = sanitizePlainText(obj.budgetRange, 48) || '面议 / 待评估';
  const offeringId = sanitizePlainText(obj.offeringId, 48) || undefined;

  return {
    ok: true,
    data: {
      partnerId,
      offeringId,
      clientName,
      clientCompany,
      clientContact,
      budgetRange,
      requirementBrief,
    },
  };
}

export interface ValidatedOrderSyncInput {
  stage: PartnerOrderStage;
  progressPct: number;
  milestoneTitle: string;
  detail: string;
  deliverableNote?: string;
  externalRefId?: string;
}

export function validatePartnerOrderSyncInput(
  raw: unknown,
): { ok: true; data: ValidatedOrderSyncInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: '进度同步请求体无效' };
  }
  const obj = raw as Record<string, unknown>;
  const rawStage = String(obj.stage || '').toUpperCase();
  if (!isValidOrderStage(rawStage)) {
    return {
      ok: false,
      error: 'stage 必须为 SUBMITTED / ACCEPTED / IN_PROGRESS / DELIVERED / COMPLETED 之一',
    };
  }
  const stageMeta = PARTNER_ORDER_STAGES.find((s) => s.stage === rawStage)!;
  const parsedPct =
    obj.progressPct === undefined || obj.progressPct === null || obj.progressPct === ''
      ? stageMeta.defaultProgressPct
      : Number(obj.progressPct);
  if (!Number.isFinite(parsedPct) || parsedPct < 0 || parsedPct > 100) {
    return { ok: false, error: 'progressPct 须为 0-100 之间的数字' };
  }
  const milestoneTitle = sanitizePlainText(obj.milestoneTitle, 80);
  if (milestoneTitle.length < 2) {
    return { ok: false, error: '请提供里程碑节点标题（milestoneTitle，至少 2 字）' };
  }
  const detail = sanitizePlainText(obj.detail, 500);
  if (detail.length < 4) {
    return { ok: false, error: '请提供本次进度同步详情（detail，至少 4 字）' };
  }
  const deliverableNote = sanitizePlainText(obj.deliverableNote, 200) || undefined;
  const externalRefId = sanitizePlainText(obj.externalRefId, 64) || undefined;

  return {
    ok: true,
    data: {
      stage: rawStage,
      progressPct: Math.round(parsedPct),
      milestoneTitle,
      detail,
      deliverableNote,
      externalRefId,
    },
  };
}
