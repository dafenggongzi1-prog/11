import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  hashPassword,
  timingSafeStringEqual,
  verifyPassword,
} from './security';
import {
  ANNUAL_PLAN_BONUS_POINTS,
  calculateCheckinReward,
  computeAuthorBadge,
  CUSTOM_RAG_REPORT_COST,
  DAILY_INTERACTION_POINTS_CAP,
  DAILY_SUGGESTION_REWARD_LIMIT,
  DEEP_REPORT_UNLOCK_COST,
  EDITORIAL_PICK_REWARD,
  evaluateSuggestionReward,
  hasUnlimitedDeepReportAccess,
  INVITE_NEW_USER_REWARD,
  INVITE_REFERRER_REWARD,
  MONTHLY_PLAN_BONUS_POINTS,
  PERSONA_LABELS,
  POINTS_PACKS,
  SUGGESTION_REWARD_POINTS,
  TIP_CORRECTION_REWARD,
  TIP_NEW_COMPANY_REWARD,
  UPVOTE_AUTHOR_REWARD,
  validateMemberSuggestionInput,
  VERIFICATION_APPROVAL_REWARD,
} from '../src/lib/pointsRules';
import {
  computeCommentGovernanceMetrics,
  evaluateCommentGovernance,
  extractCommentFacets,
  filterAndSortAdminComments,
  toAdminManagedCommentFromAnnotation,
  toAdminManagedCommentFromDiscussion,
} from '../src/lib/commentGovernance';
import {
  ALL_ADMIN_PERMISSIONS,
  inferRolePresetFromPermissions,
  resolveEffectiveAdminPermissions,
  sanitizeAdminPermissions,
  validateNewAdminAccountInput,
  type AdminPermissionKey,
  type AdminRolePreset,
} from '../src/lib/adminPermissions';
import type {
  AdminAccountSummary,
  AdminCommentFilter,
  AdminCommentKind,
  AdminCommentsPayload,
  AdminGovernancePayload,
  AdminManagedComment,
  AdminPermissionAuditLog,
  AnnotationReply,
  BatchCommentGovernanceAction,
  BbsCategory,
  BbsReply,
  BbsThread,
  BillingOrder,
  CommentGovernanceAction,
  CommentGovernanceAuditLog,
  CompanyAnnotation,
  CompanyBpRecord,
  CompanyDiscussionTopic,
  CompanyTipSubmission,
  CreateAdminCommentInput,
  CustomModelProviderRecord,
  CustomRagReportRecord,
  DdReportRequest,
  DiscussionTag,
  DmMessage,
  DmThread,
  MemberSuggestion,
  MembershipTier,
  ModelProviderProtocol,
  PersonaType,
  PointsLedgerCategory,
  PointsLedgerEntry,
  PublicUser,
  ResearchSynthesis,
  SiteAgentRunRecord,
  SiteOrchestratorConfig,
  UpdateAdminCommentInput,
  UserAlertRule,
  UserMail,
  UserRole,
  VerificationProfile,
  VerificationRequest,
  VerificationStatus,
  WalletPayload,
  WorkflowKind,
  WorkflowRunRecord,
  WorkflowStepLog,
} from '../src/types/starace';

export type {
  AnnotationReply,
  BbsCategory,
  BbsReply,
  BbsThread,
  BillingOrder,
  CompanyAnnotation,
  CompanyDiscussionTopic,
  CompanyTipSubmission,
  CustomRagReportRecord,
  DiscussionTag,
  DmMessage,
  DmThread,
  MembershipTier,
  PersonaType,
  PointsLedgerCategory,
  PointsLedgerEntry,
  PublicUser,
  UserAlertRule,
  UserMail,
  UserRole,
  VerificationProfile,
  VerificationRequest,
  VerificationStatus,
  WorkflowKind,
  WorkflowRunRecord,
  WorkflowStepLog,
};

export interface StoredUser {
  id: string;
  phone: string;
  email: string;
  displayName: string;
  role: UserRole;
  membershipTier: MembershipTier;
  membershipPlan: string | null;
  membershipExpiresAt: string | null;
  balanceCny: number;
  personaType: PersonaType;
  verificationStatus: VerificationStatus;
  verificationProfile: VerificationProfile | null;
  pointsBalance: number;
  inviteCode: string;
  invitedByUserId: string | null;
  checkinStreak: number;
  lastCheckinDate: string | null;
  unlockedDeepReports: string[];
  passwordHash: string;
  createdAt: string;
  followedSlugs: string[];
  followedSubSectors: string[];
  mails: UserMail[];
  alertRules: UserAlertRule[];
  orders: BillingOrder[];
  adminRolePreset?: AdminRolePreset;
  adminPermissions?: AdminPermissionKey[];
  adminDisabled?: boolean;
  adminNote?: string;
  adminCreatedBy?: string;
  adminUpdatedAt?: string;
}

interface PersistedAppState {
  users: StoredUser[];
  bbsThreads: BbsThread[];
  dmThreads: DmThread[];
  workflowRuns: WorkflowRunRecord[];
  annotations: CompanyAnnotation[];
  discussions: CompanyDiscussionTopic[];
  commentAuditLogs: CommentGovernanceAuditLog[];
  adminPermissionAuditLogs: AdminPermissionAuditLog[];
  companyBps: CompanyBpRecord[];
  siteAgentRuns: SiteAgentRunRecord[];
  orchestratorConfig?: SiteOrchestratorConfig;
  customProviders: CustomModelProviderRecord[];
  pointsLedger: PointsLedgerEntry[];
  verificationRequests: VerificationRequest[];
  companyTips: CompanyTipSubmission[];
  memberSuggestions: MemberSuggestion[];
  customRagReports: CustomRagReportRecord[];
  ddReportRequests: DdReportRequest[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const APP_STATE_PATH = path.join(DATA_DIR, 'app-state.json');

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function generateInviteCode(): string {
  return `SR${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function defaultMails(): UserMail[] {
  return [
    {
      id: 'mail-1',
      title: '你关注的 Cursor 已完成 RAG 语义重归类与论断补齐',
      body: 'Cursor 现已自动归入「开发者工具与 Agent 工程 / AI Coding & IDE」，22 条逐字核验论断与 10 条中美对标已开放查阅。',
      time: '今天',
      companySlug: 'cursor',
      read: false,
    },
    {
      id: 'mail-2',
      title: 'Anthropic 新增公开融资与定价变更信号',
      body: '监测到 Anthropic 新闻室与定价页多条新增信号（含企业 AI 人才投入与 Pro/Max 套餐定价细节），点击直达公司详情核验。',
      time: '今天',
      companySlug: 'anthropic',
      read: false,
    },
    {
      id: 'mail-3',
      title: 'Starter Race 积分与身份认证体系已上线',
      body: '每日签到、实名职业认证、电子书批注获赞与线索投稿均可赚取研究积分，用于解锁 10 段深度拆解全文与定制 AI RAG 研报。',
      time: '今天',
      read: false,
    },
  ];
}

function defaultAlertRules(): UserAlertRule[] {
  return [
    {
      id: 'rule-funding',
      name: '规则一 · 关注公司新融资与重大动态',
      description: '任一已关注公司或核心赛道出现融资（FUNDING）确认信号时，第一时间生成站内提醒。',
      signalFilter: 'FUNDING',
      enabled: true,
    },
    {
      id: 'rule-pricing',
      name: '规则二 · 定价页与商业化变动监控',
      description: '监控 AI 基础设施与编程工具赛道的定价变更（PRICING_CHANGE），捕获收费模式变化。',
      signalFilter: 'PRICING_CHANGE',
      enabled: true,
    },
  ];
}

function hydrateStoredUser(raw: Partial<StoredUser>): StoredUser {
  const role: UserRole = raw.role === 'ADMIN' ? 'ADMIN' : 'USER';
  const membershipTier: MembershipTier =
    raw.membershipTier === 'MEMBER' || role === 'ADMIN' ? 'MEMBER' : 'FREE';
  const validPersonas: PersonaType[] = [
    'READER',
    'FOUNDER',
    'INVESTOR',
    'EXPERT',
    'INSTITUTION',
    'ANALYST',
  ];
  const personaType: PersonaType =
    raw.personaType && validPersonas.includes(raw.personaType)
      ? raw.personaType
      : role === 'ADMIN'
        ? 'ANALYST'
        : 'READER';
  const validStatuses: VerificationStatus[] = ['UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED'];
  const verificationStatus: VerificationStatus =
    raw.verificationStatus && validStatuses.includes(raw.verificationStatus)
      ? raw.verificationStatus
      : role === 'ADMIN'
        ? 'VERIFIED'
        : 'UNVERIFIED';

  return {
    id: String(raw.id || `usr-${crypto.randomBytes(5).toString('hex')}`),
    phone: String(raw.phone || ''),
    email: String(raw.email || ''),
    displayName: String(raw.displayName || '读者'),
    role,
    membershipTier,
    membershipPlan: raw.membershipPlan ?? null,
    membershipExpiresAt: raw.membershipExpiresAt ?? null,
    balanceCny: Number(raw.balanceCny || 0),
    personaType,
    verificationStatus,
    verificationProfile: raw.verificationProfile ?? null,
    pointsBalance:
      typeof raw.pointsBalance === 'number' && Number.isFinite(raw.pointsBalance)
        ? Math.max(0, Math.round(raw.pointsBalance))
        : role === 'ADMIN'
          ? 9999
          : 0,
    inviteCode: raw.inviteCode || generateInviteCode(),
    invitedByUserId: raw.invitedByUserId ?? null,
    checkinStreak: Number(raw.checkinStreak || 0),
    lastCheckinDate: raw.lastCheckinDate ?? null,
    unlockedDeepReports: Array.isArray(raw.unlockedDeepReports) ? raw.unlockedDeepReports : [],
    passwordHash: String(raw.passwordHash || ''),
    createdAt: String(raw.createdAt || new Date().toISOString()),
    followedSlugs: Array.isArray(raw.followedSlugs) ? raw.followedSlugs : ['cursor', 'anthropic'],
    followedSubSectors: Array.isArray(raw.followedSubSectors)
      ? raw.followedSubSectors
      : ['AI 编程与软件工程智能体', '通用人形与仿生整机'],
    mails: Array.isArray(raw.mails) ? raw.mails : defaultMails(),
    alertRules: Array.isArray(raw.alertRules) ? raw.alertRules : defaultAlertRules(),
    orders: Array.isArray(raw.orders) ? raw.orders : [],
    adminRolePreset:
      role === 'ADMIN'
        ? raw.adminRolePreset || 'SUPER_ADMIN'
        : undefined,
    adminPermissions:
      role === 'ADMIN'
        ? resolveEffectiveAdminPermissions({
            role: 'ADMIN',
            adminRolePreset: raw.adminRolePreset || 'SUPER_ADMIN',
            adminPermissions: raw.adminPermissions,
            adminDisabled: false,
          })
        : undefined,
    adminDisabled: role === 'ADMIN' ? Boolean(raw.adminDisabled) : false,
    adminNote: typeof raw.adminNote === 'string' ? raw.adminNote : undefined,
    adminCreatedBy: typeof raw.adminCreatedBy === 'string' ? raw.adminCreatedBy : undefined,
    adminUpdatedAt: typeof raw.adminUpdatedAt === 'string' ? raw.adminUpdatedAt : undefined,
  };
}

function seedBbsThreads(): BbsThread[] {
  return [
    {
      id: 'bbs-1',
      category: '找服务',
      title: '【华东制造集团】寻找有真实交付经验的企业知识库 RAG 与客服 Agent 落地团队',
      content:
        '我们是一家年营收 20 亿级精密制造企业，目前拥有 4 万+ 页设备 SOP 与售后工单文档。希望参考 Starter Race 拆解中的企业 Agent 范式，寻找具备 Hybrid RAG（可溯源引用、防幻觉）交付能力的团队，预算 60-120 万，预计 Q1 启动 POC。',
      track: '开发者工具与 Agent 工程',
      stageOrBudget: '预算 ¥60万-120万',
      relatedCompanySlug: 'langchain',
      authorId: 'usr-demo-founder',
      authorName: '沈浩 · 医疗 AI 创始人',
      authorBadge: '认证创业者',
      pinned: true,
      views: 186,
      createdAt: '2026-11-26 09:20',
      updatedAt: '2026-11-26 16:40',
      replies: [
        {
          id: 'rep-101',
          authorId: 'seed-member-2',
          authorName: '周明 · AI 工程合伙人',
          authorBadge: '认证产业专家',
          content:
            '我们团队做过汽车零部件与医疗器械两家大型客户的溯源 RAG 落地，采用 BM25 + 向量双路召回 + 句级证据校验，欢迎私信发一下文档格式样本。',
          createdAt: '2026-11-26 11:05',
        },
        {
          id: 'rep-102',
          authorId: 'usr-demo-investor',
          authorName: '吴致远 · 科技基金 VP',
          authorBadge: '认证投资人',
          content:
            '建议在 POC 阶段先锁定 200 个高频售后故障问答做基准集，重点测引用准确率与权限隔离。',
          createdAt: '2026-11-26 16:40',
        },
      ],
    },
    {
      id: 'bbs-2',
      category: '找合作',
      title: 'Serverless GPU 推理云华南/华东渠道联运，对标 Modal / Together AI 开发者生态',
      content:
        '我们已自建多机房 H100/B200 弹性推理集群，冷启动控制在 1.8 秒内，支持按 Token 与按秒计费。现寻找面向 AI 编程、语音生成与视频多模态创业团队的渠道伙伴与云架构代理。',
      track: 'AI 基础设施与基础模型',
      stageOrBudget: '渠道分成 / 联合市场',
      relatedCompanySlug: 'together-ai',
      authorId: 'seed-member-4',
      authorName: '赵航 · 算力云 BD',
      authorBadge: '正式会员',
      pinned: true,
      views: 142,
      createdAt: '2026-11-26 10:15',
      updatedAt: '2026-11-26 15:12',
      replies: [
        {
          id: 'rep-201',
          authorId: 'seed-member-5',
          authorName: '许薇 · 语音应用创始人',
          authorBadge: '认证创业者',
          content: '我们实时语音 Agent 每天峰值波动很大，对冷启动和长连接延迟敏感，已关注，准备私信沟通测试额度。',
          createdAt: '2026-11-26 15:12',
        },
      ],
    },
    {
      id: 'bbs-3',
      category: '找投资',
      title: '临床病历结构化与医院营收周期 AI（对标 Abridge）寻求 Pre-A 轮 3,000 万融资',
      content:
        '核心团队来自三甲医院信息科与头部语音大模型实验室，目前已在 4 家三甲医院心内科/肿瘤科跑通医生问诊自动结构化入库，单院年费 45 万，续费率 100%。寻找深耕医疗 AI 的机构交流。',
      track: 'AI4S、生物医药与医疗健康',
      stageOrBudget: 'Pre-A · ¥3,000万',
      relatedCompanySlug: 'abridge',
      authorId: 'usr-demo-founder',
      authorName: '沈浩 · 医疗 AI 创始人',
      authorBadge: '认证创业者',
      views: 215,
      createdAt: '2026-11-25 18:30',
      updatedAt: '2026-11-26 14:22',
      replies: [
        {
          id: 'rep-301',
          authorId: 'usr-demo-investor',
          authorName: '吴致远 · 科技基金 VP',
          authorBadge: '认证投资人',
          content: '我们一直在跟踪 Abridge 在美国的进展和国内医保合规路径，方便私信发一份脱敏的科室试点数据吗？',
          createdAt: '2026-11-26 14:22',
        },
      ],
    },
    {
      id: 'bbs-4',
      category: '找人才',
      title: '【北京/上海/远程】高薪招聘大模型评测与 Agent 可观测工程负责人',
      content:
        'A+ 轮 AI 编程工具团队扩招，对标 Cursor / Cognition 工程标准。负责构建端到端 SWE 评测集、自动回归门禁与线上 Agent Trace 链路监控。年包 80-140 万 + 期权。',
      track: '开发者工具与 Agent 工程',
      stageOrBudget: '年薪 ¥80万-140万',
      relatedCompanySlug: 'cursor',
      authorId: 'seed-member-8',
      authorName: '陆遥 · CTO',
      authorBadge: '正式会员',
      views: 164,
      createdAt: '2026-11-25 14:10',
      updatedAt: '2026-11-25 14:10',
      replies: [],
    },
    {
      id: 'bbs-5',
      category: '找合作',
      title: '出海 SaaS 企业 AI 合规（SOC2 / ISO 42001）自动化审计联运伙伴招募',
      content:
        '参考 Vanta 与 Cursor 的合规信任中心建设经验，我们提供自动化证据采集与信任页搭建工具，现招募熟悉欧美企业采购流程的安全咨询公司与律师事务所联合服务出海团队。',
      track: '安全、合规与企业底座',
      stageOrBudget: '项目联运 / 生态合作',
      relatedCompanySlug: 'anthropic',
      authorId: 'usr-demo-expert',
      authorName: '方圆 · 产业合规专家',
      authorBadge: '正式会员',
      views: 98,
      createdAt: '2026-11-24 20:05',
      updatedAt: '2026-11-24 20:05',
      replies: [],
    },
  ];
}

function seedDmThreads(userId: string): DmThread[] {
  return [
    {
      id: `dm-welcome-${userId}`,
      participantIds: [userId, 'starter-race-editorial'],
      peerName: 'Starter Race 研究编辑部',
      peerBadge: '研究编辑部',
      subject: '欢迎加入 Starter Race · 定制拆解与需求对接通道',
      unreadByUserIds: [userId],
      updatedAt: '今天 10:00',
      messages: [
        {
          id: `msg-w1-${userId}`,
          senderId: 'starter-race-editorial',
          senderName: 'Starter Race 研究编辑部',
          content:
            '您好！您可以通过私信向研究团队提交想要加急拆解的融资公司，或直接与供需 BBS 中的发帖会员建立一对一联系。',
          createdAt: '今天 10:00',
        },
      ],
    },
  ];
}

function seedAnnotations(): CompanyAnnotation[] {
  return [
    {
      id: 'ann-cursor-1',
      companySlug: 'cursor',
      companyName: 'Cursor',
      anchorId: 'overview:summary',
      anchorLabel: '公司摘要 · 概览',
      quoteText: 'Anysphere',
      comment:
        'Anysphere 走的是“先占领高频 IDE 入口、再吞噬企业级 Agent 工作流”的路线，对比传统插件粘性高出至少一个量级。',
      authorId: 'usr-demo-investor',
      authorName: '吴致远 · 科技基金 VP',
      authorBadge: '认证投资人',
      status: 'ACTIVE',
      likedByUserIds: ['usr-demo-founder'],
      isEditorialPick: true,
      createdAt: '2026-11-26 11:20',
      replies: [
        {
          id: 'annrep-1',
          authorId: 'usr-demo-founder',
          authorName: '沈浩 · 医疗 AI 创始人',
          authorBadge: '认证创业者',
          content: '赞同，Fork VS Code 带来的是整个上下文索引与多文件 Diff 控制权，这是单纯插件永远拿不到的。',
          createdAt: '2026-11-26 13:05',
        },
      ],
    },
    {
      id: 'ann-cursor-2',
      companySlug: 'cursor',
      companyName: 'Cursor',
      anchorId: 'bm:revenue_model',
      anchorLabel: 'BM-DNA · 营收定价',
      quoteText: '营收定价',
      comment:
        '分层席位（Pro/Business/Enterprise）+ 模型用量弹性池的组合非常值得国内 SaaS 借鉴，能有效避免重度 Agent 用户把毛利打穿。',
      authorId: 'usr-demo-founder',
      authorName: '沈浩 · 医疗 AI 创始人',
      authorBadge: '认证创业者',
      status: 'ACTIVE',
      likedByUserIds: [],
      isEditorialPick: false,
      createdAt: '2026-11-26 15:40',
      replies: [],
    },
    {
      id: 'ann-anthropic-1',
      companySlug: 'anthropic',
      companyName: 'Anthropic PBC',
      anchorId: 'overview:summary',
      anchorLabel: '公司摘要 · 概览',
      quoteText: 'Anthropic',
      comment:
        'Claude 在代码生成与长文本安全合规上形成了非常强的企业采购口碑，AWS Bedrock 与 Vertex AI 双云分发加速了大单落地。',
      authorId: 'usr-demo-investor',
      authorName: '吴致远 · 科技基金 VP',
      authorBadge: '认证投资人',
      pinned: false,
      status: 'ACTIVE',
      likedByUserIds: [],
      isEditorialPick: false,
      createdAt: '2026-11-26 16:15',
      replies: [],
    },
    {
      id: 'ann-spam-demo-1',
      companySlug: 'cursor',
      companyName: 'Cursor',
      anchorId: 'overview:summary',
      anchorLabel: '公司摘要 · 概览',
      quoteText: 'Cursor',
      comment:
        '专业代充 Cursor Pro 低价合租账号，加微信 vx: promo999888 进群领取免费试用链接 http://spam-promo.example.com/offer',
      authorId: 'usr-demo-free',
      authorName: '林晨 · 免费读者',
      authorBadge: '注册读者',
      pinned: false,
      status: 'ACTIVE',
      likedByUserIds: [],
      isEditorialPick: false,
      createdAt: '2026-11-26 18:45',
      replies: [],
    },
  ];
}

function seedCompanyBps(): CompanyBpRecord[] {
  return [
    {
      id: 'bp-cursor-1',
      companySlug: 'cursor',
      companyName: 'Cursor',
      title: 'Cursor (Anysphere) 企业级 AI Coding 商业化与竞品尽调 Deck 摘录',
      versionLabel: 'v2.4 · 机构研究版',
      fundingTarget: 'Series C / 增长轮跟踪',
      highlights:
        '汇总 Cursor 在企业席位渗透、Tab 自动补全留存、Background Agent 消耗弹性池及与 GitHub Copilot/Windsurf 对比的核心尽调数据。',
      externalUrl: 'https://cursor.com/enterprise',
      visibility: 'MEMBERS_ONLY',
      uploaderId: 'usr-demo-investor',
      uploaderName: '吴致远 · 科技基金 VP',
      uploaderBadge: '认证投资人',
      uploaderPersona: 'INVESTOR',
      createdAt: '2026-11-25 16:20',
    },
    {
      id: 'bp-etched-1',
      companySlug: 'etched-ai',
      companyName: 'Etched',
      title: 'Etched Sohu Transformer ASIC 算力性能与早轮融资技术备忘录',
      versionLabel: 'v1.0 · 早期硬件专研',
      fundingTarget: 'Series A ($120M) · 供应链跟踪',
      highlights:
        '硬连线 Transformer 推理 ASIC（Sohu）在 Llama-70B 吞吐、HBM 带宽利用率与 TSMC 4nm 流片节奏的一手技术梳理。',
      externalUrl: 'https://www.etched.com',
      visibility: 'VERIFIED_INVESTORS_ONLY',
      uploaderId: 'usr-demo-founder',
      uploaderName: '沈浩 · 医疗 AI 创始人',
      uploaderBadge: '认证创业者',
      uploaderPersona: 'FOUNDER',
      createdAt: '2026-11-26 11:10',
    },
  ];
}

function seedDiscussions(): CompanyDiscussionTopic[] {
  return [
    {
      id: 'disc-cursor-1',
      companySlug: 'cursor',
      companyName: 'Cursor',
      tag: '中国复刻',
      title: '国内团队复刻 Cursor 的核心卡点：到底缺的是模型能力，还是私有化代码库治理？',
      content:
        '我们走访了十几家金融和制造业研发中心，发现客户对“代码不出内网”与审计留痕的诉求远大于最前沿模型 3% 的 SWE-bench 提升。大家觉得国内 AI Coding 创业应该切全托管 IDE 还是企业级私有化代码 Agent？',
      authorId: 'usr-demo-investor',
      authorName: '吴致远 · 科技基金 VP',
      authorBadge: '认证投资人',
      pinned: true,
      status: 'ACTIVE',
      likedByUserIds: ['usr-demo-founder'],
      isEditorialPick: true,
      views: 138,
      createdAt: '2026-11-26 09:30',
      updatedAt: '2026-11-26 17:10',
      replies: [
        {
          id: 'drep-101',
          authorId: 'usr-demo-founder',
          authorName: '沈浩 · 医疗 AI 创始人',
          authorBadge: '认证创业者',
          content:
            '私有化交付最大的挑战其实是“老旧代码库索引 + 内部 SDK 私有文档检索”，纯卖壳模型很难收高客单价，必须绑定企业知识图谱和 CI 门禁。',
          createdAt: '2026-11-26 17:10',
        },
      ],
    },
    {
      id: 'disc-cursor-2',
      companySlug: 'cursor',
      companyName: 'Cursor',
      tag: '定价策略',
      title: '当 Background Agent 消耗暴增时，席位订阅制的毛利率还能守住吗？',
      content:
        'Cursor 早期靠 $20/月 Pro 席位迅速起量，但进入自主长程 Agent 阶段后，单次任务 Token 消耗可能上升 10-30 倍。想听听大家对其 Enterprise 混合计费演进的判断。',
      authorId: 'usr-demo-founder',
      authorName: '沈浩 · 医疗 AI 创始人',
      authorBadge: '认证创业者',
      status: 'ACTIVE',
      likedByUserIds: [],
      isEditorialPick: false,
      views: 92,
      createdAt: '2026-11-25 20:15',
      updatedAt: '2026-11-25 20:15',
      replies: [],
    },
    {
      id: 'disc-anthropic-1',
      companySlug: 'anthropic',
      companyName: 'Anthropic PBC',
      tag: '竞品对比',
      title: 'Anthropic 如何在企业编程与合规场景上反超通用对话入口？',
      content:
        '从核验论断看，Anthropic 把资源高度聚焦在代码推理、工具调用可靠性与安全认证（SOC2/ISO）上，放弃了泛娱乐流量，这种克制反而带来了极高的 API 留存。',
      authorId: 'usr-demo-expert',
      authorName: '方圆 · 产业合规专家',
      authorBadge: '正式会员',
      status: 'ACTIVE',
      likedByUserIds: [],
      isEditorialPick: false,
      views: 74,
      createdAt: '2026-11-26 14:00',
      updatedAt: '2026-11-26 14:00',
      replies: [],
    },
  ];
}

function loadAppState(statePath = APP_STATE_PATH): PersistedAppState {
  try {
    if (fs.existsSync(statePath)) {
      const parsed = JSON.parse(fs.readFileSync(statePath, 'utf-8')) as Partial<PersistedAppState>;
      const users = Array.isArray(parsed.users) ? parsed.users.map((u) => hydrateStoredUser(u)) : [];
      const annotations = (
        Array.isArray(parsed.annotations) && parsed.annotations.length > 0
          ? parsed.annotations
          : seedAnnotations()
      ).map((a) => ({
        ...a,
        likedByUserIds: Array.isArray(a.likedByUserIds) ? a.likedByUserIds : [],
        isEditorialPick: Boolean(a.isEditorialPick),
      }));
      const discussions = (
        Array.isArray(parsed.discussions) && parsed.discussions.length > 0
          ? parsed.discussions
          : seedDiscussions()
      ).map((d) => ({
        ...d,
        likedByUserIds: Array.isArray(d.likedByUserIds) ? d.likedByUserIds : [],
        isEditorialPick: Boolean(d.isEditorialPick),
      }));

      return {
        users,
        bbsThreads:
          Array.isArray(parsed.bbsThreads) && parsed.bbsThreads.length > 0
            ? parsed.bbsThreads
            : seedBbsThreads(),
        dmThreads: Array.isArray(parsed.dmThreads) ? parsed.dmThreads : [],
        workflowRuns: Array.isArray(parsed.workflowRuns) ? parsed.workflowRuns : [],
        annotations,
        discussions,
        commentAuditLogs: Array.isArray(parsed.commentAuditLogs) ? parsed.commentAuditLogs : [],
        adminPermissionAuditLogs: Array.isArray(parsed.adminPermissionAuditLogs)
          ? parsed.adminPermissionAuditLogs
          : [],
        companyBps:
          Array.isArray(parsed.companyBps) && parsed.companyBps.length > 0
            ? parsed.companyBps
            : seedCompanyBps(),
        siteAgentRuns: Array.isArray(parsed.siteAgentRuns) ? parsed.siteAgentRuns : [],
        orchestratorConfig: parsed.orchestratorConfig,
        customProviders: Array.isArray(parsed.customProviders) ? parsed.customProviders : [],
        pointsLedger: Array.isArray(parsed.pointsLedger) ? parsed.pointsLedger : [],
        verificationRequests: Array.isArray(parsed.verificationRequests)
          ? parsed.verificationRequests
          : [],
        companyTips: Array.isArray(parsed.companyTips) ? parsed.companyTips : [],
        memberSuggestions: Array.isArray(parsed.memberSuggestions) ? parsed.memberSuggestions : [],
        customRagReports: Array.isArray(parsed.customRagReports) ? parsed.customRagReports : [],
        ddReportRequests: Array.isArray(parsed.ddReportRequests) ? parsed.ddReportRequests : [],
      };
    }
  } catch {
    // Recover cleanly on corrupted file
  }
  return {
    users: [],
    bbsThreads: seedBbsThreads(),
    dmThreads: [],
    workflowRuns: [],
    annotations: seedAnnotations(),
    discussions: seedDiscussions(),
    commentAuditLogs: [],
    adminPermissionAuditLogs: [],
    companyBps: seedCompanyBps(),
    siteAgentRuns: [],
    customProviders: [],
    pointsLedger: [],
    verificationRequests: [],
    companyTips: [],
    memberSuggestions: [],
    customRagReports: [],
    ddReportRequests: [],
  };
}

function saveAppState(state: PersistedAppState, statePath = APP_STATE_PATH): void {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf-8');
}

export class AuthAndCommunityStore {
  private state: PersistedAppState;
  private statePath: string;

  constructor(customStatePath?: string) {
    this.statePath = customStatePath || APP_STATE_PATH;
    this.state = loadAppState(this.statePath);
  }

  private persist(): void {
    saveAppState(this.state, this.statePath);
  }

  public hasAdminConfigured(): boolean {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass && envPass.length > 0) return true;
    return this.state.users.some((u) => u.role === 'ADMIN');
  }

  public toPublicUser(u: StoredUser): PublicUser {
    const unreadMailCount = u.mails.filter((m) => !m.read).length;
    const unreadDmCount = this.state.dmThreads.filter(
      (t) => t.participantIds.includes(u.id) && t.unreadByUserIds.includes(u.id),
    ).length;
    const invitedCount = this.state.users.filter((other) => other.invitedByUserId === u.id).length;
    return {
      id: u.id,
      phone: u.phone,
      email: u.email,
      displayName: u.displayName,
      role: u.role,
      membershipTier: u.membershipTier,
      membershipPlan: u.membershipPlan,
      membershipExpiresAt: u.membershipExpiresAt,
      balanceCny: u.balanceCny,
      personaType: u.personaType,
      verificationStatus: u.verificationStatus,
      verificationProfile: u.verificationProfile,
      authorBadge: computeAuthorBadge(u),
      pointsBalance: u.pointsBalance,
      inviteCode: u.inviteCode,
      invitedCount,
      checkinStreak: u.checkinStreak,
      checkedInToday: u.lastCheckinDate === todayDateStr(),
      unlockedDeepReports: u.unlockedDeepReports,
      createdAt: u.createdAt,
      followedSlugs: u.followedSlugs,
      followedSubSectors: u.followedSubSectors || [],
      unreadMailCount,
      unreadDmCount,
      ...(u.role === 'ADMIN'
        ? {
            adminRolePreset: u.adminRolePreset || 'SUPER_ADMIN',
            adminPermissions: resolveEffectiveAdminPermissions(u),
            adminDisabled: Boolean(u.adminDisabled),
            adminNote: u.adminNote,
          }
        : {}),
    };
  }

  public getUserById(id: string): StoredUser | null {
    return this.state.users.find((u) => u.id === id) ?? null;
  }

  // ---- Atomic Append-Only Points Ledger ----
  private applyPointsDelta(
    user: StoredUser,
    input: {
      delta: number;
      category: PointsLedgerCategory;
      title: string;
      idempotencyKey?: string;
      relatedId?: string;
    },
  ): { applied: boolean; entry: PointsLedgerEntry } {
    if (input.idempotencyKey) {
      const existing = this.state.pointsLedger.find(
        (e) => e.idempotencyKey === input.idempotencyKey,
      );
      if (existing) {
        return { applied: false, entry: existing };
      }
    }

    const delta = Math.round(input.delta);
    const nextBalance = user.pointsBalance + delta;
    if (delta < 0 && nextBalance < 0) {
      throw new Error(
        `积分余额不足（当前 ${user.pointsBalance} 分，需要 ${Math.abs(delta)} 分）。可通过每日签到、职业认证、互动获赞或购买积分包获取积分。`,
      );
    }

    user.pointsBalance = Math.max(0, nextBalance);
    const entry: PointsLedgerEntry = {
      id: `pts-${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      userDisplayName: user.displayName,
      delta,
      balanceAfter: user.pointsBalance,
      category: input.category,
      title: input.title,
      idempotencyKey: input.idempotencyKey,
      relatedId: input.relatedId,
      createdAt: nowStamp(),
    };
    this.state.pointsLedger.unshift(entry);
    if (this.state.pointsLedger.length > 2000) {
      this.state.pointsLedger = this.state.pointsLedger.slice(0, 2000);
    }
    return { applied: true, entry };
  }

  private getDailyInteractionPointsEarned(userId: string, dayStr: string): number {
    return this.state.pointsLedger
      .filter(
        (e) =>
          e.userId === userId &&
          e.category === 'INTERACTION_LIKE' &&
          e.delta > 0 &&
          e.createdAt.startsWith(dayStr),
      )
      .reduce((sum, e) => sum + e.delta, 0);
  }

  /** One-time first-run Admin setup when ADMIN_PASSCODE env var is unset and no admin exists yet. */
  public claimFirstAdmin(input: {
    email: string;
    password: string;
    displayName?: string;
  }): StoredUser {
    if (this.hasAdminConfigured()) {
      throw new Error('管理员账号已初始化，请直接使用登录表单验证');
    }
    const rawEmail = input.email.trim().toLowerCase();
    const email = rawEmail === 'admin' ? 'admin@starter-race.local' : rawEmail;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('请输入有效的管理员邮箱或 admin');
    }
    if (!input.password || input.password.length < 6) {
      throw new Error('管理员密码长度至少 6 位');
    }

    const now = new Date();
    const expires = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    const id = `adm-${crypto.randomBytes(6).toString('hex')}`;
    const admin = hydrateStoredUser({
      id,
      phone: '13800000000',
      email,
      displayName: (input.displayName || 'Inkstone 管理员').trim(),
      role: 'ADMIN',
      membershipTier: 'MEMBER',
      membershipPlan: 'admin_full',
      membershipExpiresAt: expires.toISOString().slice(0, 10),
      personaType: 'ANALYST',
      verificationStatus: 'VERIFIED',
      pointsBalance: 9999,
      passwordHash: hashPassword(input.password),
      createdAt: now.toISOString(),
      followedSlugs: ['cursor', 'anthropic', 'together-ai'],
      mails: defaultMails(),
      alertRules: defaultAlertRules(),
      orders: [],
    });
    this.state.users.push(admin);
    this.state.dmThreads.push(...seedDmThreads(admin.id));
    this.persist();
    return admin;
  }

  public registerMember(input: {
    phone: string;
    password: string;
    email?: string;
    displayName?: string;
    inviteCode?: string;
  }): StoredUser {
    const phone = input.phone.trim();
    if (!/^1\d{10}$/.test(phone)) {
      throw new Error('请输入有效的 11 位中国大陆手机号');
    }
    if (!input.password || input.password.length < 6) {
      throw new Error('密码长度至少需要 6 位');
    }
    const email = (input.email || '').trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('绑定邮箱格式不正确');
    }
    if (this.state.users.some((u) => u.phone === phone)) {
      throw new Error('该手机号已注册，请直接登录');
    }
    if (email && this.state.users.some((u) => u.email === email)) {
      throw new Error('该邮箱已被绑定');
    }

    const rawInvite = (input.inviteCode || '').trim().toUpperCase();
    let referrer: StoredUser | null = null;
    if (rawInvite) {
      referrer = this.state.users.find((u) => u.inviteCode.toUpperCase() === rawInvite) ?? null;
      if (!referrer) {
        throw new Error('填写的邀请码无效，请核对后重试或留空注册');
      }
    }

    const id = `usr-${crypto.randomBytes(6).toString('hex')}`;
    const user = hydrateStoredUser({
      id,
      phone,
      email,
      displayName: (input.displayName || `读者 ${phone.slice(-4)}`).trim(),
      role: 'USER',
      membershipTier: 'FREE',
      membershipPlan: null,
      membershipExpiresAt: null,
      balanceCny: 0,
      personaType: 'READER',
      verificationStatus: 'UNVERIFIED',
      verificationProfile: null,
      pointsBalance: 0,
      inviteCode: generateInviteCode(),
      invitedByUserId: referrer ? referrer.id : null,
      checkinStreak: 0,
      lastCheckinDate: null,
      unlockedDeepReports: [],
      passwordHash: hashPassword(input.password),
      createdAt: new Date().toISOString(),
      followedSlugs: ['cursor', 'anthropic'],
      mails: defaultMails(),
      alertRules: defaultAlertRules(),
      orders: [],
    });

    this.state.users.push(user);
    this.state.dmThreads.push(...seedDmThreads(user.id));

    if (referrer && referrer.id !== user.id) {
      this.applyPointsDelta(user, {
        delta: INVITE_NEW_USER_REWARD,
        category: 'INVITE_REWARD',
        title: `受 ${referrer.displayName} 邀请注册成功奖励`,
        idempotencyKey: `invite-new-${user.id}`,
        relatedId: referrer.id,
      });
      this.applyPointsDelta(referrer, {
        delta: INVITE_REFERRER_REWARD,
        category: 'INVITE_REWARD',
        title: `成功邀请新读者 ${user.displayName} 注册奖励`,
        idempotencyKey: `invite-ref-${user.id}`,
        relatedId: user.id,
      });
      referrer.mails.unshift({
        id: `mail-inv-${Date.now()}`,
        title: `邀请好友奖励到账 · +${INVITE_REFERRER_REWARD} 积分`,
        body: `您邀请的新读者「${user.displayName}」已通过专属邀请码 ${referrer.inviteCode} 完成注册，系统已发放 ${INVITE_REFERRER_REWARD} 研究积分至您的钱包。`,
        time: '刚刚',
        read: false,
      });
    }

    this.persist();
    return user;
  }

  public authenticate(identifier: string, password: string): StoredUser {
    const cleanRaw = identifier.trim();
    const cleanId = cleanRaw.toLowerCase();
    if (!cleanId || !password) {
      throw new Error('请输入账号和密码');
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && envPasscode.length > 0 && (cleanId === 'admin' || cleanId.includes('@'))) {
      if (timingSafeStringEqual(password, envPasscode)) {
        const targetEmail = cleanId === 'admin' ? 'admin@starter-race.local' : cleanId;
        let admin = this.state.users.find((u) => u.role === 'ADMIN' && u.email === targetEmail);
        if (!admin) {
          const id = `adm-${crypto.randomBytes(6).toString('hex')}`;
          admin = hydrateStoredUser({
            id,
            phone: '13800000000',
            email: targetEmail,
            displayName: 'Inkstone 管理员',
            role: 'ADMIN',
            membershipTier: 'MEMBER',
            membershipPlan: 'admin_full',
            membershipExpiresAt: new Date(Date.now() + 365 * 86400_000).toISOString().slice(0, 10),
            personaType: 'ANALYST',
            verificationStatus: 'VERIFIED',
            pointsBalance: 9999,
            passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
            createdAt: new Date().toISOString(),
            followedSlugs: ['cursor', 'anthropic', 'together-ai'],
            mails: defaultMails(),
            alertRules: defaultAlertRules(),
            orders: [],
            adminRolePreset: 'SUPER_ADMIN',
            adminPermissions: [...ALL_ADMIN_PERMISSIONS],
            adminDisabled: false,
            adminNote: '系统主管理员（环境变量口令通道）',
          });
          this.state.users.push(admin);
          this.state.dmThreads.push(...seedDmThreads(admin.id));
          this.persist();
        } else if (
          admin.email === 'admin@starter-race.local' &&
          (!admin.adminPermissions || !admin.adminPermissions.includes('moderation') || !admin.adminPermissions.includes('permissions'))
        ) {
          admin.adminRolePreset = 'SUPER_ADMIN';
          admin.adminPermissions = [...ALL_ADMIN_PERMISSIONS];
          admin.adminDisabled = false;
          this.persist();
        }
        return admin;
      }
    }

    const user = this.state.users.find(
      (u) =>
        u.phone === cleanRaw ||
        (u.email && u.email === cleanId) ||
        (u.role === 'ADMIN' && (cleanId === 'admin' || u.email === `${cleanId}@starter-race.local`)),
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new Error('账号或密码不正确');
    }
    if (user.role === 'ADMIN' && user.adminDisabled) {
      throw new Error('该后台管理账号已被停用，请联系超级管理员重新启用');
    }
    // Guarantee primary admin account always retains full SUPER_ADMIN rights including comment moderation & permissions
    if (
      user.role === 'ADMIN' &&
      (user.id === 'adm-inkstone' || user.email === 'admin@starter-race.local') &&
      (!user.adminPermissions ||
        !user.adminPermissions.includes('moderation') ||
        !user.adminPermissions.includes('permissions'))
    ) {
      user.adminRolePreset = 'SUPER_ADMIN';
      user.adminPermissions = [...ALL_ADMIN_PERMISSIONS];
      this.persist();
    }
    return user;
  }

  // ---- Fine-Grained Admin RBAC & Account Management ----
  private isPrimaryAdminAccount(u: StoredUser): boolean {
    return u.role === 'ADMIN' && (u.id === 'adm-inkstone' || u.email === 'admin@starter-race.local');
  }

  private toAdminAccountSummary(u: StoredUser): AdminAccountSummary {
    const effective = u.adminDisabled ? sanitizeAdminPermissions(u.adminPermissions, u.adminRolePreset || 'SUPER_ADMIN') : resolveEffectiveAdminPermissions(u);
    return {
      id: u.id,
      displayName: u.displayName,
      email: u.email,
      phone: u.phone,
      adminRolePreset: u.adminRolePreset || inferRolePresetFromPermissions(effective),
      adminPermissions: effective,
      adminDisabled: Boolean(u.adminDisabled),
      adminNote: u.adminNote,
      isPrimaryAdmin: this.isPrimaryAdminAccount(u),
      createdAt: u.createdAt,
      createdBy: u.adminCreatedBy,
      updatedAt: u.adminUpdatedAt,
    };
  }

  private appendAdminPermLog(entry: Omit<AdminPermissionAuditLog, 'id' | 'createdAt'>): AdminPermissionAuditLog {
    const log: AdminPermissionAuditLog = {
      id: `aperm-${crypto.randomBytes(4).toString('hex')}`,
      ...entry,
      createdAt: nowStamp(),
    };
    this.state.adminPermissionAuditLogs.unshift(log);
    if (this.state.adminPermissionAuditLogs.length > 300) {
      this.state.adminPermissionAuditLogs = this.state.adminPermissionAuditLogs.slice(0, 300);
    }
    return log;
  }

  public listAdminAccounts(): AdminAccountSummary[] {
    return this.state.users
      .filter((u) => u.role === 'ADMIN')
      .map((u) => this.toAdminAccountSummary(u))
      .sort((a, b) => Number(b.isPrimaryAdmin) - Number(a.isPrimaryAdmin) || a.createdAt.localeCompare(b.createdAt));
  }

  public listAdminPermissionAuditLogs(limit = 60): AdminPermissionAuditLog[] {
    return (this.state.adminPermissionAuditLogs || []).slice(0, limit);
  }

  public createAdminAccount(
    actor: StoredUser,
    input: {
      displayName: string;
      email: string;
      phone?: string;
      password: string;
      rolePreset?: AdminRolePreset;
      permissions?: AdminPermissionKey[];
      note?: string;
    },
  ): { account: AdminAccountSummary; auditLog: AdminPermissionAuditLog } {
    const resolvedPerms =
      input.rolePreset && input.rolePreset !== 'CUSTOM' && (!input.permissions || input.permissions.length === 0)
        ? sanitizeAdminPermissions(undefined, input.rolePreset)
        : sanitizeAdminPermissions(input.permissions, input.rolePreset || 'COMMUNITY_MOD');

    const validation = validateNewAdminAccountInput({
      displayName: input.displayName,
      email: input.email,
      phone: input.phone,
      password: input.password,
      permissions: resolvedPerms,
    });
    if (!validation.valid) {
      throw new Error(validation.error || '管理员账号参数不合法');
    }

    const email = input.email.trim().toLowerCase();
    const phone = (input.phone || '').trim();
    if (this.state.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error(`邮箱 ${email} 已被占用，请更换登录邮箱`);
    }
    if (phone && this.state.users.some((u) => u.phone === phone)) {
      throw new Error(`手机号 ${phone} 已被占用，请更换或留空`);
    }

    const finalPreset = inferRolePresetFromPermissions(resolvedPerms);
    const now = new Date();
    const expires = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    const id = `adm-${crypto.randomBytes(6).toString('hex')}`;
    const newAdmin = hydrateStoredUser({
      id,
      phone: phone || `139${String(Math.floor(10000000 + Math.random() * 89999999))}`,
      email,
      displayName: input.displayName.trim(),
      role: 'ADMIN',
      membershipTier: 'MEMBER',
      membershipPlan: 'admin_delegated',
      membershipExpiresAt: expires.toISOString().slice(0, 10),
      personaType: 'ANALYST',
      verificationStatus: 'VERIFIED',
      pointsBalance: 9999,
      passwordHash: hashPassword(input.password),
      createdAt: now.toISOString(),
      followedSlugs: ['cursor', 'anthropic'],
      mails: defaultMails(),
      alertRules: defaultAlertRules(),
      orders: [],
      adminRolePreset: finalPreset,
      adminPermissions: resolvedPerms,
      adminDisabled: false,
      adminNote: (input.note || '').trim() || undefined,
      adminCreatedBy: actor.displayName,
      adminUpdatedAt: nowStamp(),
    });

    this.state.users.push(newAdmin);
    this.state.dmThreads.push(...seedDmThreads(newAdmin.id));
    const auditLog = this.appendAdminPermLog({
      actorId: actor.id,
      actorName: actor.displayName,
      action: 'CREATE_ADMIN',
      targetAdminId: newAdmin.id,
      targetAdminName: newAdmin.displayName,
      targetEmail: newAdmin.email,
      detail: `开通管理账号（角色模板：${finalPreset}，共 ${resolvedPerms.length} 项权限：${resolvedPerms.join(', ')}）`,
    });
    this.persist();
    return { account: this.toAdminAccountSummary(newAdmin), auditLog };
  }

  public updateAdminAccountPermissions(
    actor: StoredUser,
    targetId: string,
    patch: {
      displayName?: string;
      rolePreset?: AdminRolePreset;
      permissions?: AdminPermissionKey[];
      disabled?: boolean;
      note?: string;
      resetPassword?: string;
    },
  ): { account: AdminAccountSummary; auditLog: AdminPermissionAuditLog } {
    const target = this.state.users.find((u) => u.id === targetId && u.role === 'ADMIN');
    if (!target) {
      throw new Error('未找到指定的后台管理账号');
    }

    const nextDisabled =
      typeof patch.disabled === 'boolean' ? patch.disabled : Boolean(target.adminDisabled);
    const nextPerms =
      patch.permissions !== undefined
        ? sanitizeAdminPermissions(patch.permissions, patch.rolePreset || target.adminRolePreset || 'CUSTOM')
        : patch.rolePreset && patch.rolePreset !== 'CUSTOM'
          ? sanitizeAdminPermissions(undefined, patch.rolePreset)
          : sanitizeAdminPermissions(target.adminPermissions, target.adminRolePreset || 'SUPER_ADMIN');

    if (nextPerms.length === 0) {
      throw new Error('管理账号至少需保留 1 项模块权限；如需彻底收回访问权请使用停用功能');
    }

    // Safety invariant: always keep at least one active admin with `permissions` right
    const otherActivePermAdmins = this.state.users.filter(
      (u) =>
        u.role === 'ADMIN' &&
        u.id !== target.id &&
        !u.adminDisabled &&
        resolveEffectiveAdminPermissions(u).includes('permissions'),
    );
    if ((nextDisabled || !nextPerms.includes('permissions')) && otherActivePermAdmins.length === 0) {
      throw new Error('安全保护：系统必须至少保留一名活跃且拥有「权限管理」模块的超级管理员，禁止自我锁死');
    }

    if (this.isPrimaryAdminAccount(target) && nextDisabled) {
      throw new Error('安全保护：主超级管理员账号不可停用');
    }

    if (patch.displayName && patch.displayName.trim().length >= 2) {
      target.displayName = patch.displayName.trim().slice(0, 32);
    }
    if (patch.resetPassword !== undefined && patch.resetPassword.length > 0) {
      if (patch.resetPassword.length < 8 || patch.resetPassword.length > 64) {
        throw new Error('重置后的管理员密码长度需在 8-64 位之间');
      }
      target.passwordHash = hashPassword(patch.resetPassword);
    }

    const prevDisabled = Boolean(target.adminDisabled);
    target.adminPermissions = nextPerms;
    target.adminRolePreset = inferRolePresetFromPermissions(nextPerms);
    target.adminDisabled = nextDisabled;
    if (patch.note !== undefined) {
      target.adminNote = patch.note.trim() || undefined;
    }
    target.adminUpdatedAt = nowStamp();

    const action: AdminPermissionAuditLog['action'] =
      nextDisabled !== prevDisabled
        ? nextDisabled
          ? 'DISABLE_ADMIN'
          : 'ENABLE_ADMIN'
        : 'UPDATE_PERMISSIONS';

    const auditLog = this.appendAdminPermLog({
      actorId: actor.id,
      actorName: actor.displayName,
      action,
      targetAdminId: target.id,
      targetAdminName: target.displayName,
      targetEmail: target.email,
      detail:
        action === 'DISABLE_ADMIN'
          ? '停用该后台管理账号'
          : action === 'ENABLE_ADMIN'
            ? '重新启用该后台管理账号'
            : `更新角色模板为 ${target.adminRolePreset}，当前权限（${nextPerms.length} 项）：${nextPerms.join(', ')}${patch.resetPassword ? '（已同步重置登录密码）' : ''}`,
    });
    this.persist();
    return { account: this.toAdminAccountSummary(target), auditLog };
  }

  public deleteAdminAccount(
    actor: StoredUser,
    targetId: string,
  ): { deletedId: string; auditLog: AdminPermissionAuditLog } {
    const idx = this.state.users.findIndex((u) => u.id === targetId && u.role === 'ADMIN');
    if (idx === -1) {
      throw new Error('未找到指定的后台管理账号');
    }
    const target = this.state.users[idx];
    if (this.isPrimaryAdminAccount(target)) {
      throw new Error('安全保护：系统主超级管理员账号不可删除');
    }
    if (target.id === actor.id) {
      throw new Error('安全保护：不允许删除当前正在登录的管理员自身账号');
    }
    const otherActivePermAdmins = this.state.users.filter(
      (u) =>
        u.role === 'ADMIN' &&
        u.id !== target.id &&
        !u.adminDisabled &&
        resolveEffectiveAdminPermissions(u).includes('permissions'),
    );
    if (otherActivePermAdmins.length === 0) {
      throw new Error('安全保护：至少需保留一名具备「权限管理」能力的活跃管理员');
    }

    this.state.users.splice(idx, 1);
    const auditLog = this.appendAdminPermLog({
      actorId: actor.id,
      actorName: actor.displayName,
      action: 'DELETE_ADMIN',
      targetAdminId: target.id,
      targetAdminName: target.displayName,
      targetEmail: target.email,
      detail: `删除后台管理账号 ${target.email}`,
    });
    this.persist();
    return { deletedId: target.id, auditLog };
  }

  public rechargeMembership(
    userId: string,
    planCode: string,
    planName: string,
    amountCny: number,
    durationDays: number,
  ): { user: StoredUser; order: BillingOrder; bonusPoints: number } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');

    const now = new Date();
    const baseMs =
      user.membershipExpiresAt && new Date(user.membershipExpiresAt).getTime() > now.getTime()
        ? new Date(user.membershipExpiresAt).getTime()
        : now.getTime();
    const nextExpiry = new Date(baseMs + durationDays * 24 * 60 * 60 * 1000);

    user.membershipTier = 'MEMBER';
    user.membershipPlan = planName;
    user.membershipExpiresAt = nextExpiry.toISOString().slice(0, 10);

    const order: BillingOrder = {
      id: `ord-${crypto.randomBytes(5).toString('hex')}`,
      planCode,
      planName,
      amountCny,
      mode: 'DEV_SANDBOX',
      status: 'PAID_SANDBOX',
      createdAt: nowStamp(),
    };
    user.orders.unshift(order);

    const bonusPoints = durationDays >= 300 ? ANNUAL_PLAN_BONUS_POINTS : MONTHLY_PLAN_BONUS_POINTS;
    this.applyPointsDelta(user, {
      delta: bonusPoints,
      category: 'SUBSCRIPTION_BONUS',
      title: `开通「${planName}」赠送研究积分`,
      idempotencyKey: `sub-bonus-${order.id}`,
      relatedId: order.id,
    });

    user.mails.unshift({
      id: `mail-ord-${Date.now()}`,
      title: `会员开通成功 · ${planName}（赠 ${bonusPoints} 积分）`,
      body: `您已完成「${planName}」（¥${amountCny} 沙箱充值），有效期至 ${user.membershipExpiresAt}，并获赠 ${bonusPoints} 研究积分（当前余额 ${user.pointsBalance} 分）。`,
      time: '刚刚',
      read: false,
    });
    this.persist();
    return { user, order, bonusPoints };
  }

  public purchasePointsPack(
    userId: string,
    packCode: string,
  ): { user: StoredUser; order: BillingOrder; entry: PointsLedgerEntry } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    const pack = POINTS_PACKS.find((p) => p.code === packCode);
    if (!pack) throw new Error('无效的积分包编码');

    const order: BillingOrder = {
      id: `ord-pts-${crypto.randomBytes(5).toString('hex')}`,
      planCode: pack.code,
      planName: `${pack.name}（${pack.points} 积分）`,
      amountCny: pack.amountCny,
      mode: 'DEV_SANDBOX',
      status: 'PAID_SANDBOX',
      createdAt: nowStamp(),
    };
    user.orders.unshift(order);

    const { entry } = this.applyPointsDelta(user, {
      delta: pack.points,
      category: 'POINTS_PACK',
      title: `沙箱购买「${pack.name}」`,
      idempotencyKey: `pack-${order.id}`,
      relatedId: order.id,
    });

    user.mails.unshift({
      id: `mail-pack-${Date.now()}`,
      title: `积分包到账 · +${pack.points} 积分`,
      body: `您已购买「${pack.name}」（¥${pack.amountCny} 沙箱模式），+${pack.points} 积分已入账，当前可用积分 ${user.pointsBalance} 分。`,
      time: '刚刚',
      read: false,
    });
    this.persist();
    return { user, order, entry };
  }

  public dailyCheckin(userId: string): {
    alreadyCheckedIn: boolean;
    pointsAwarded: number;
    streakBonusTriggered: boolean;
    nextStreak: number;
    user: StoredUser;
    entry?: PointsLedgerEntry;
  } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    const today = todayDateStr();
    const res = calculateCheckinReward(user.lastCheckinDate, today, user.checkinStreak);
    if (res.alreadyCheckedIn) {
      return {
        alreadyCheckedIn: true,
        pointsAwarded: 0,
        streakBonusTriggered: false,
        nextStreak: user.checkinStreak,
        user,
      };
    }

    user.lastCheckinDate = today;
    user.checkinStreak = res.nextStreak;
    const { entry } = this.applyPointsDelta(user, {
      delta: res.pointsAwarded,
      category: 'CHECKIN',
      title: res.streakBonusTriggered
        ? `每日签到（连续 ${res.nextStreak} 天触发额外奖励）`
        : `每日签到（连续第 ${res.nextStreak} 天）`,
      idempotencyKey: `checkin-${user.id}-${today}`,
    });
    this.persist();
    return {
      alreadyCheckedIn: false,
      pointsAwarded: res.pointsAwarded,
      streakBonusTriggered: res.streakBonusTriggered,
      nextStreak: res.nextStreak,
      user,
      entry,
    };
  }

  // ---- Deep Research Unlock & Custom AI RAG Report ----
  public unlockDeepReport(
    userId: string,
    companySlug: string,
    companyName: string,
  ): {
    alreadyUnlocked: boolean;
    costPoints: number;
    user: StoredUser;
    entry?: PointsLedgerEntry;
  } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');

    if (
      hasUnlimitedDeepReportAccess(user) ||
      user.unlockedDeepReports.includes(companySlug)
    ) {
      return { alreadyUnlocked: true, costPoints: 0, user };
    }

    const { entry } = this.applyPointsDelta(user, {
      delta: -DEEP_REPORT_UNLOCK_COST,
      category: 'DEEP_REPORT_UNLOCK',
      title: `永久解锁「${companyName}」10 段深度拆解全文`,
      idempotencyKey: `unlock-deep-${user.id}-${companySlug}`,
      relatedId: companySlug,
    });
    user.unlockedDeepReports.push(companySlug);
    this.persist();
    return {
      alreadyUnlocked: false,
      costPoints: DEEP_REPORT_UNLOCK_COST,
      user,
      entry,
    };
  }

  public checkCustomRagEligibility(userId: string): {
    allowed: boolean;
    isFree: boolean;
    costPoints: number;
    balance: number;
  } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    const isFree = hasUnlimitedDeepReportAccess(user);
    const costPoints = isFree ? 0 : CUSTOM_RAG_REPORT_COST;
    return {
      allowed: isFree || user.pointsBalance >= costPoints,
      isFree,
      costPoints,
      balance: user.pointsBalance,
    };
  }

  public recordCustomRagReport(
    userId: string,
    input: {
      companySlug: string;
      companyName: string;
      query: string;
      synthesis: ResearchSynthesis;
    },
  ): { report: CustomRagReportRecord; user: StoredUser; costPoints: number } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    const isFree = hasUnlimitedDeepReportAccess(user);
    const costPoints = isFree ? 0 : CUSTOM_RAG_REPORT_COST;

    const reportId = `ragrep-${crypto.randomBytes(5).toString('hex')}`;
    if (costPoints > 0) {
      this.applyPointsDelta(user, {
        delta: -costPoints,
        category: 'CUSTOM_RAG_REPORT',
        title: `生成「${input.companyName}」定制 AI RAG 深度研报`,
        idempotencyKey: `custom-rag-${reportId}`,
        relatedId: reportId,
      });
    }

    const report: CustomRagReportRecord = {
      id: reportId,
      userId: user.id,
      companySlug: input.companySlug,
      companyName: input.companyName,
      query: input.query,
      executiveSummary: input.synthesis.executiveSummary,
      keyFindings: input.synthesis.keyFindings,
      chinaMarketOpportunity: input.synthesis.chinaMarketOpportunity,
      costPoints,
      createdAt: nowStamp(),
    };
    this.state.customRagReports.unshift(report);
    this.persist();
    return { report, user, costPoints };
  }

  // ---- Role Identity Verification ----
  public getVerificationRequestById(id: string): VerificationRequest | null {
    return this.state.verificationRequests.find((r) => r.id === id) ?? null;
  }

  public submitVerification(
    userId: string,
    input: {
      personaType: PersonaType;
      organization: string;
      title: string;
      workEmail?: string;
      proofUrl?: string;
      businessCardUrl?: string;
      businessCardFileKey?: string;
      businessCardFileName?: string;
      businessCardMime?: string;
      focusTracks: string;
      bio: string;
    },
  ): { user: StoredUser; request: VerificationRequest } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');

    const allowedPersonas: PersonaType[] = [
      'FOUNDER',
      'INVESTOR',
      'EXPERT',
      'INSTITUTION',
      'ANALYST',
    ];
    if (!allowedPersonas.includes(input.personaType)) {
      throw new Error('请选择需要认证的职业角色身份');
    }
    const organization = input.organization.trim();
    const title = input.title.trim();
    const focusTracks = input.focusTracks.trim();
    const bio = input.bio.trim();
    const workEmail = (input.workEmail || '').trim().toLowerCase();

    if (organization.length < 2 || organization.length > 80) {
      throw new Error('所属公司 / 机构名称需在 2-80 字之间');
    }
    if (title.length < 2 || title.length > 60) {
      throw new Error('职位 / 头衔需在 2-60 字之间');
    }
    if (workEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(workEmail)) {
      throw new Error('工作邮箱格式不正确');
    }
    if (!input.businessCardFileKey && !input.businessCardUrl) {
      throw new Error('请上传个人名片图片/PDF 或提供有效的电子名片链接（必填）');
    }
    if (focusTracks.length < 2 || focusTracks.length > 120) {
      throw new Error('请填写关注赛道（2-120 字）');
    }
    if (bio.length < 10 || bio.length > 600) {
      throw new Error('专业背景与认证说明需在 10-600 字之间');
    }

    const submittedAt = nowStamp();
    user.personaType = input.personaType;
    user.verificationStatus = 'PENDING';
    user.verificationProfile = {
      organization,
      title,
      workEmail: workEmail || undefined,
      proofUrl: input.proofUrl || undefined,
      businessCardUrl: input.businessCardUrl || undefined,
      businessCardFileKey: input.businessCardFileKey || undefined,
      businessCardFileName: input.businessCardFileName || undefined,
      businessCardMime: input.businessCardMime || undefined,
      focusTracks,
      bio,
      submittedAt,
    };

    // Supersede any existing pending request for this user
    this.state.verificationRequests = this.state.verificationRequests.filter(
      (r) => !(r.userId === user.id && r.status === 'PENDING'),
    );

    const request: VerificationRequest = {
      id: `vreq-${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      userDisplayName: user.displayName,
      userPhone: user.phone,
      personaType: input.personaType,
      organization,
      title,
      workEmail: workEmail || undefined,
      proofUrl: input.proofUrl || undefined,
      businessCardUrl: input.businessCardUrl || undefined,
      businessCardFileKey: input.businessCardFileKey || undefined,
      businessCardFileName: input.businessCardFileName || undefined,
      businessCardMime: input.businessCardMime || undefined,
      focusTracks,
      bio,
      status: 'PENDING',
      submittedAt,
    };
    this.state.verificationRequests.unshift(request);
    this.persist();
    return { user, request };
  }

  public reviewVerification(
    adminUser: StoredUser,
    requestId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewNote?: string,
  ): { request: VerificationRequest; targetUser: StoredUser | null; pointsAwarded: number } {
    const req = this.state.verificationRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('未找到该身份认证申请');
    if (req.status !== 'PENDING') {
      throw new Error('该申请已完成审批，请勿重复操作');
    }

    const stamp = nowStamp();
    req.status = decision;
    req.reviewedAt = stamp;
    req.reviewedBy = adminUser.displayName;
    req.reviewNote = (reviewNote || '').trim().slice(0, 300) || undefined;

    const targetUser = this.getUserById(req.userId);
    let pointsAwarded = 0;
    if (targetUser) {
      targetUser.personaType = req.personaType;
      targetUser.verificationStatus = decision === 'APPROVED' ? 'VERIFIED' : 'REJECTED';
      if (targetUser.verificationProfile) {
        targetUser.verificationProfile.reviewedAt = stamp;
        targetUser.verificationProfile.reviewNote = req.reviewNote;
      }

      if (decision === 'APPROVED') {
        const res = this.applyPointsDelta(targetUser, {
          delta: VERIFICATION_APPROVAL_REWARD,
          category: 'VERIFICATION',
          title: `完成「${PERSONA_LABELS[req.personaType]}」实名职业认证奖励`,
          idempotencyKey: `verify-reward-${targetUser.id}`,
          relatedId: req.id,
        });
        if (res.applied) pointsAwarded = VERIFICATION_APPROVAL_REWARD;
        targetUser.mails.unshift({
          id: `mail-ver-${Date.now()}`,
          title: `身份认证已通过 · 认证${PERSONA_LABELS[req.personaType]}${pointsAwarded > 0 ? `（+${pointsAwarded} 积分）` : ''}`,
          body: `恭喜！您提交的「${req.organization} · ${req.title}」认证资料已由编辑部核验通过。专属徽章已在评论区、讨论区与供需 BBS 生效${pointsAwarded > 0 ? `，并已发放 ${pointsAwarded} 研究积分` : ''}。`,
          time: '刚刚',
          read: false,
        });
      } else {
        targetUser.mails.unshift({
          id: `mail-ver-${Date.now()}`,
          title: '身份认证申请未通过，请补充资料后重新提交',
          body: `您提交的「${PERSONA_LABELS[req.personaType]}」认证申请暂未通过核验。原因说明：${req.reviewNote || '请补充可验证的公司/机构主页或工作邮箱'}。`,
          time: '刚刚',
          read: false,
        });
      }
    }

    this.persist();
    return { request: req, targetUser, pointsAwarded };
  }

  // ---- Company Tips & Evidence Corrections ----
  public submitCompanyTip(
    user: StoredUser,
    input: {
      tipKind: 'NEW_COMPANY' | 'EVIDENCE_CORRECTION';
      companyName: string;
      companySlug?: string;
      sourceUrl?: string;
      summary: string;
    },
  ): CompanyTipSubmission {
    const companyName = input.companyName.trim();
    const summary = input.summary.trim();
    if (companyName.length < 2 || companyName.length > 80) {
      throw new Error('公司名称需在 2-80 字之间');
    }
    if (summary.length < 10 || summary.length > 1200) {
      throw new Error('线索详情或纠错证据需在 10-1200 字之间');
    }
    const rewardPoints =
      input.tipKind === 'NEW_COMPANY' ? TIP_NEW_COMPANY_REWARD : TIP_CORRECTION_REWARD;
    const tip: CompanyTipSubmission = {
      id: `tip-${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      userDisplayName: user.displayName,
      tipKind: input.tipKind,
      companyName,
      companySlug: input.companySlug?.trim() || undefined,
      sourceUrl: input.sourceUrl || undefined,
      summary,
      status: 'PENDING',
      rewardPoints,
      createdAt: nowStamp(),
    };
    this.state.companyTips.unshift(tip);
    this.persist();
    return tip;
  }

  public reviewCompanyTip(
    _adminUser: StoredUser,
    tipId: string,
    decision: 'ADOPTED' | 'ARCHIVED',
    reviewNote?: string,
  ): { tip: CompanyTipSubmission; pointsAwarded: number } {
    const tip = this.state.companyTips.find((t) => t.id === tipId);
    if (!tip) throw new Error('未找到该线索投稿');
    if (tip.status !== 'PENDING') throw new Error('该线索已处理完毕');

    tip.status = decision;
    tip.reviewedAt = nowStamp();
    tip.reviewNote = (reviewNote || '').trim().slice(0, 300) || undefined;

    let pointsAwarded = 0;
    const targetUser = this.getUserById(tip.userId);
    if (targetUser) {
      if (decision === 'ADOPTED') {
        const res = this.applyPointsDelta(targetUser, {
          delta: tip.rewardPoints,
          category: 'TIP_ADOPTED',
          title: `投稿「${tip.companyName}」${tip.tipKind === 'NEW_COMPANY' ? '新公司线索' : '证据纠错'}被编辑部采纳`,
          idempotencyKey: `tip-adopted-${tip.id}`,
          relatedId: tip.id,
        });
        if (res.applied) pointsAwarded = tip.rewardPoints;
        targetUser.mails.unshift({
          id: `mail-tip-${Date.now()}`,
          title: `线索已被采纳入库 · +${tip.rewardPoints} 积分`,
          body: `感谢贡献！您提交的关于「${tip.companyName}」的线索已被研究编辑部采纳，+${tip.rewardPoints} 研究积分已发放至您的账户。${tip.reviewNote ? `编辑部批注：${tip.reviewNote}` : ''}`,
          time: '刚刚',
          read: false,
        });
      } else {
        targetUser.mails.unshift({
          id: `mail-tip-${Date.now()}`,
          title: `关于「${tip.companyName}」的线索投稿已归档`,
          body: `编辑部已审阅您提交的线索并归档留存。${tip.reviewNote ? `说明：${tip.reviewNote}` : '暂未触发入库条件，欢迎继续提交一手融资或定价变化线索。'}`,
          time: '刚刚',
          read: false,
        });
      }
    }

    this.persist();
    return { tip, pointsAwarded };
  }

  // ---- Admin Manual Points Adjustment ----
  public adminAdjustPoints(
    adminUser: StoredUser,
    targetUserId: string,
    delta: number,
    reason: string,
  ): { user: StoredUser; entry: PointsLedgerEntry } {
    const targetUser = this.getUserById(targetUserId);
    if (!targetUser) throw new Error('未找到目标用户');
    const cleanDelta = Math.round(delta);
    if (!Number.isFinite(cleanDelta) || cleanDelta === 0 || Math.abs(cleanDelta) > 50000) {
      throw new Error('调账积分须为非零整数，且单次绝对值不超过 50,000');
    }
    const cleanReason = reason.trim();
    if (cleanReason.length < 2 || cleanReason.length > 200) {
      throw new Error('请填写 2-200 字的调账审计原因');
    }

    const { entry } = this.applyPointsDelta(targetUser, {
      delta: cleanDelta,
      category: 'ADMIN_ADJUST',
      title: `管理员调账（${adminUser.displayName}）：${cleanReason}`,
    });
    targetUser.mails.unshift({
      id: `mail-adj-${Date.now()}`,
      title: `积分账户变动通知 · ${cleanDelta > 0 ? `+${cleanDelta}` : cleanDelta} 积分`,
      body: `管理员已对您的积分账户执行调整（${cleanDelta > 0 ? `+${cleanDelta}` : cleanDelta} 分），原因：${cleanReason}。当前余额 ${targetUser.pointsBalance} 分。`,
      time: '刚刚',
      read: false,
    });
    this.persist();
    return { user: targetUser, entry };
  }

  // ---- Member Product Suggestions (+10 Points Immediate Reward) ----
  public getSuggestionQuotaForUser(userId: string): {
    rewardPoints: number;
    dailyLimit: number;
    rewardedToday: number;
    remainingRewardedToday: number;
  } {
    const today = todayDateStr();
    const list = this.state.memberSuggestions || [];
    const rewardedToday = list.filter(
      (s) => s.userId === userId && s.dateStr === today && s.rewardPoints > 0,
    ).length;
    return {
      rewardPoints: SUGGESTION_REWARD_POINTS,
      dailyLimit: DAILY_SUGGESTION_REWARD_LIMIT,
      rewardedToday,
      remainingRewardedToday: Math.max(0, DAILY_SUGGESTION_REWARD_LIMIT - rewardedToday),
    };
  }

  public listUserSuggestions(userId: string): MemberSuggestion[] {
    return (this.state.memberSuggestions || []).filter((s) => s.userId === userId);
  }

  public submitMemberSuggestion(
    userId: string,
    input: {
      category?: string;
      title?: string;
      content?: string;
      pageContext?: string;
    },
  ): {
    suggestion: MemberSuggestion;
    user: StoredUser;
    pointsAwarded: number;
    remainingRewardedToday: number;
    entry?: PointsLedgerEntry;
  } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');

    const clean = validateMemberSuggestionInput(input);
    const today = todayDateStr();
    const list = this.state.memberSuggestions || [];
    const rewardedToday = list.filter(
      (s) => s.userId === user.id && s.dateStr === today && s.rewardPoints > 0,
    ).length;
    const rewardEval = evaluateSuggestionReward(rewardedToday);

    const suggestion: MemberSuggestion = {
      id: `sug-${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      userDisplayName: user.displayName,
      category: clean.category,
      title: clean.title,
      content: clean.content,
      pageContext: clean.pageContext,
      rewardPoints: rewardEval.rewardPoints,
      status: 'RECEIVED',
      createdAt: nowStamp(),
      dateStr: today,
    };

    if (!Array.isArray(this.state.memberSuggestions)) {
      this.state.memberSuggestions = [];
    }
    this.state.memberSuggestions.unshift(suggestion);

    let entry: PointsLedgerEntry | undefined;
    if (rewardEval.eligible && rewardEval.rewardPoints > 0) {
      const res = this.applyPointsDelta(user, {
        delta: rewardEval.rewardPoints,
        category: 'SUGGESTION_REWARD',
        title: `会员中心建议栏提交「${clean.title.slice(0, 28)}」`,
        idempotencyKey: `suggestion-${suggestion.id}`,
        relatedId: suggestion.id,
      });
      entry = res.entry;
      user.mails.unshift({
        id: `mail-sug-${Date.now()}`,
        title: `感谢建言 · +${rewardEval.rewardPoints} 研究积分已到账`,
        body: `您提交的建议「${clean.title}」已直达产品与研究团队排期池，+${rewardEval.rewardPoints} 积分已即时记入钱包（当前余额 ${user.pointsBalance} 分）。`,
        time: '刚刚',
        read: false,
      });
    }

    this.persist();
    return {
      suggestion,
      user,
      pointsAwarded: rewardEval.rewardPoints,
      remainingRewardedToday: rewardEval.remainingRewardedToday,
      entry,
    };
  }

  public reviewMemberSuggestion(
    _adminUser: StoredUser,
    suggestionId: string,
    status: 'RECEIVED' | 'PLANNED' | 'SHIPPED',
    editorialReply?: string,
  ): { suggestion: MemberSuggestion } {
    const list = this.state.memberSuggestions || [];
    const suggestion = list.find((s) => s.id === suggestionId);
    if (!suggestion) throw new Error('未找到该会员建议');

    suggestion.status = status;
    const cleanReply = (editorialReply || '').trim().slice(0, 400);
    if (cleanReply) {
      suggestion.editorialReply = cleanReply;
    }

    const targetUser = this.getUserById(suggestion.userId);
    if (targetUser) {
      const statusLabel =
        status === 'SHIPPED'
          ? '已上线落地'
          : status === 'PLANNED'
            ? '已纳入产品排期'
            : '已由编辑部审阅';
      targetUser.mails.unshift({
        id: `mail-sug-${Date.now()}`,
        title: `您的建议「${suggestion.title}」${statusLabel}`,
        body: cleanReply
          ? `编辑部已更新您提交的产品建议状态为「${statusLabel}」。回复：${cleanReply}`
          : `编辑部已将您提交的产品建议「${suggestion.title}」标记为「${statusLabel}」，感谢持续共创！`,
        time: '刚刚',
        read: false,
      });
    }

    this.persist();
    return { suggestion };
  }

  // ---- Wallet & Admin Governance Payloads ----
  public getWalletPayload(userId: string): WalletPayload {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    return {
      user: this.toPublicUser(user),
      packs: POINTS_PACKS,
      ledger: this.state.pointsLedger.filter((e) => e.userId === userId).slice(0, 100),
      verificationRequests: this.state.verificationRequests.filter((r) => r.userId === userId),
      tips: this.state.companyTips.filter((t) => t.userId === userId),
      suggestions: this.listUserSuggestions(userId),
      suggestionRewardQuota: this.getSuggestionQuotaForUser(userId),
      customRagReports: this.state.customRagReports.filter((r) => r.userId === userId),
      orders: user.orders,
    };
  }

  public getAdminGovernanceOverview(): AdminGovernancePayload {
    return {
      users: this.state.users.map((u) => this.toPublicUser(u)),
      verificationRequests: this.state.verificationRequests,
      companyTips: this.state.companyTips,
      memberSuggestions: this.state.memberSuggestions || [],
      recentLedger: this.state.pointsLedger.slice(0, 120),
      ddReportRequests: this.state.ddReportRequests || [],
    };
  }

  // ---- Due Diligence Report Requests & Admin Approval Queue ----
  public submitDdReportRequest(
    user: StoredUser,
    input: {
      companySlug: string;
      companyName: string;
      subSector: string;
      note?: string;
      purpose?: string;
      urgency?: 'STANDARD' | 'URGENT';
    },
  ): DdReportRequest {
    const list = this.state.ddReportRequests || [];
    const existingPending = list.find(
      (r) =>
        r.userId === user.id &&
        r.companySlug === input.companySlug &&
        r.status === 'PENDING',
    );
    if (existingPending) {
      return existingPending;
    }

    const resolvedNote = (
      input.purpose ||
      input.note ||
      '申请获取该项目的完整机构尽职调查报告（含深度财务/技术/竞品访谈核验）'
    )
      .trim()
      .slice(0, 600);

    const reqItem: DdReportRequest = {
      id: `ddreq-${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      userDisplayName: user.displayName,
      userPhone: user.phone,
      companySlug: input.companySlug.trim(),
      companyName: input.companyName.trim(),
      subSector: input.subSector.trim() || '前沿科技',
      note: resolvedNote,
      purpose: resolvedNote,
      urgency: input.urgency === 'URGENT' ? 'URGENT' : 'STANDARD',
      status: 'PENDING',
      createdAt: nowStamp(),
    };
    this.state.ddReportRequests = [reqItem, ...list];
    user.mails.unshift({
      id: `mail-ddreq-${Date.now()}`,
      title: `已提交「${reqItem.companyName}」尽调报告申请`,
      body: `您的深度尽调报告申请（编号 ${reqItem.id}）已进入研究编辑部审批队列。后台批复完成后，我们将通过站内信第一时间通知您查收。`,
      time: '刚刚',
      companySlug: reqItem.companySlug,
      read: false,
    });
    this.persist();
    return reqItem;
  }

  public listUserDdReportRequests(userId: string): DdReportRequest[] {
    return (this.state.ddReportRequests || []).filter((r) => r.userId === userId);
  }

  public listAllDdReportRequests(): DdReportRequest[] {
    return [...(this.state.ddReportRequests || [])];
  }

  public reviewDdReportRequest(
    adminUser: StoredUser,
    requestId: string,
    decision: 'APPROVED' | 'DELIVERED' | 'REJECTED',
    reviewNote?: string,
  ): DdReportRequest {
    const list = this.state.ddReportRequests || [];
    const target = list.find((r) => r.id === requestId);
    if (!target) throw new Error('未找到对应的尽调报告申请');

    target.status = decision;
    target.reviewedAt = nowStamp();
    target.reviewedBy = adminUser.displayName;
    target.reviewNote = (reviewNote || '').trim().slice(0, 400) || undefined;

    const requester = this.getUserById(target.userId);
    if (requester) {
      const statusLabel =
        decision === 'DELIVERED'
          ? '已交付'
          : decision === 'APPROVED'
            ? '已批准排期'
            : '暂未通过';
      requester.mails.unshift({
        id: `mail-ddrev-${Date.now()}`,
        title: `「${target.companyName}」尽调报告申请${statusLabel}`,
        body: `您申请的「${target.companyName}」深度尽调报告已由研究团队审批：${statusLabel}。${
          target.reviewNote ? `批复说明：${target.reviewNote}` : ''
        }`,
        time: '刚刚',
        companySlug: target.companySlug,
        read: false,
      });
    }

    this.persist();
    return target;
  }

  public toggleFollow(
    userId: string,
    slug: string,
    context?: { companyName?: string; latestSignalTitle?: string; latestSignalDate?: string },
  ): { followedSlugs: string[]; followed: boolean } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    let followed = false;
    if (user.followedSlugs.includes(slug)) {
      user.followedSlugs = user.followedSlugs.filter((s) => s !== slug);
    } else {
      user.followedSlugs = [slug, ...user.followedSlugs];
      followed = true;
      if (context?.companyName) {
        user.mails.unshift({
          id: `mail-fol-${Date.now()}`,
          title: `预警联动已开启 · 关注「${context.companyName}」`,
          body: context.latestSignalTitle
            ? `您已关注「${context.companyName}」，后续该公司新发 PR、产品发布或融资动态将自动触发站内预警。近期动态（${context.latestSignalDate || '最新'}）：${context.latestSignalTitle}`
            : `您已关注「${context.companyName}」，后续该公司最新 PR 与融资事件将自动同步至您的预警通知与资讯流。`,
          time: '刚刚',
          companySlug: slug,
          read: false,
        });
      }
    }
    this.persist();
    return { followedSlugs: user.followedSlugs, followed };
  }

  public toggleFollowSubSector(
    userId: string,
    subSector: string,
  ): { followedSubSectors: string[]; followed: boolean } {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    const current = Array.isArray(user.followedSubSectors) ? user.followedSubSectors : [];
    let followed = false;
    if (current.includes(subSector)) {
      user.followedSubSectors = current.filter((s) => s !== subSector);
    } else {
      user.followedSubSectors = [subSector, ...current];
      followed = true;
      user.mails.unshift({
        id: `mail-sub-${Date.now()}`,
        title: `已订阅细分赛道预警 · 「${subSector}」`,
        body: `您已关注细分行业「${subSector}」。系统将在该赛道出现新融资、标杆企业 PR 动态或行业研报更新时自动向您推送提醒。`,
        time: '刚刚',
        read: false,
      });
    }
    this.persist();
    return { followedSubSectors: user.followedSubSectors, followed };
  }

  public markMailRead(userId: string, mailId?: string): UserMail[] {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    user.mails = user.mails.map((m) => (!mailId || m.id === mailId ? { ...m, read: true } : m));
    this.persist();
    return user.mails;
  }

  public updateAlertRules(userId: string, rules: UserAlertRule[]): UserAlertRule[] {
    const user = this.getUserById(userId);
    if (!user) throw new Error('用户不存在');
    user.alertRules = rules;
    this.persist();
    return user.alertRules;
  }

  // ---- BBS Forum ----
  public listBbsThreads(): BbsThread[] {
    return [...this.state.bbsThreads].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }

  public getBbsThread(id: string): BbsThread | null {
    const thread = this.state.bbsThreads.find((t) => t.id === id) ?? null;
    if (thread) {
      thread.views += 1;
      this.persist();
    }
    return thread;
  }

  public createBbsThread(
    user: StoredUser,
    input: {
      category: BbsCategory;
      title: string;
      content: string;
      track: string;
      stageOrBudget?: string;
      relatedCompanySlug?: string;
    },
  ): BbsThread {
    const nowStr = nowStamp();
    const thread: BbsThread = {
      id: `bbs-${crypto.randomBytes(5).toString('hex')}`,
      category: input.category,
      title: input.title.trim(),
      content: input.content.trim(),
      track: input.track.trim() || '开发者工具与 Agent 工程',
      stageOrBudget: (input.stageOrBudget || '面议').trim(),
      relatedCompanySlug: input.relatedCompanySlug?.trim() || undefined,
      authorId: user.id,
      authorName: user.displayName,
      authorBadge: computeAuthorBadge(user),
      views: 1,
      createdAt: nowStr,
      updatedAt: nowStr,
      replies: [],
    };
    this.state.bbsThreads.unshift(thread);
    this.persist();
    return thread;
  }

  public replyBbsThread(user: StoredUser, threadId: string, content: string): BbsThread {
    const thread = this.state.bbsThreads.find((t) => t.id === threadId);
    if (!thread) throw new Error('未找到指定帖子');
    const nowStr = nowStamp();
    thread.replies.push({
      id: `rep-${crypto.randomBytes(5).toString('hex')}`,
      authorId: user.id,
      authorName: user.displayName,
      authorBadge: computeAuthorBadge(user),
      content: content.trim(),
      createdAt: nowStr,
    });
    thread.updatedAt = nowStr;
    this.persist();
    return thread;
  }

  public deleteBbsThread(user: StoredUser, threadId: string): boolean {
    const idx = this.state.bbsThreads.findIndex((t) => t.id === threadId);
    if (idx === -1) return false;
    const thread = this.state.bbsThreads[idx];
    if (user.role !== 'ADMIN' && thread.authorId !== user.id) {
      throw new Error('仅发帖本人或管理员可删除此帖');
    }
    this.state.bbsThreads.splice(idx, 1);
    this.persist();
    return true;
  }

  // ---- E-Book Inline Company Annotations ----
  public listCompanyAnnotations(companySlug: string, includeHidden = false): CompanyAnnotation[] {
    return this.state.annotations
      .filter((a) => a.companySlug === companySlug && (includeHidden || a.status === 'ACTIVE'))
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }

  public listUserNotes(userId: string): CompanyAnnotation[] {
    return this.state.annotations
      .filter((a) => a.authorId === userId && a.status === 'ACTIVE')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public createAnnotation(
    user: StoredUser,
    input: {
      companySlug: string;
      companyName: string;
      anchorId: string;
      anchorLabel: string;
      quoteText: string;
      comment: string;
      annotationKind?: 'HIGHLIGHT' | 'COMMENT';
      syncToTopic?: boolean;
    },
  ): { annotation: CompanyAnnotation; linkedTopic: CompanyDiscussionTopic | null } {
    const nowStr = nowStamp();
    const kind = input.annotationKind === 'HIGHLIGHT' ? 'HIGHLIGHT' : 'COMMENT';
    const quoteText = input.quoteText.trim().slice(0, 240);
    const anchorLabel = input.anchorLabel.trim().slice(0, 80) || '正文批注';
    const commentText =
      input.comment.trim().slice(0, 1000) || (kind === 'HIGHLIGHT' ? '已划词标记重点' : '');

    const annId = `ann-${crypto.randomBytes(5).toString('hex')}`;
    let linkedTopic: CompanyDiscussionTopic | null = null;

    if (kind === 'COMMENT' && input.syncToTopic !== false) {
      const shortQuote = quoteText.length > 42 ? `${quoteText.slice(0, 42)}…` : quoteText;
      linkedTopic = {
        id: `disc-${crypto.randomBytes(5).toString('hex')}`,
        companySlug: input.companySlug.trim(),
        companyName: input.companyName.trim() || input.companySlug.trim(),
        tag: '商业模式',
        title: `划词评论：${shortQuote || anchorLabel}`,
        content: commentText,
        quotedText: quoteText || undefined,
        anchorLabel,
        sourceAnnotationId: annId,
        authorId: user.id,
        authorName: user.displayName,
        authorBadge: computeAuthorBadge(user),
        status: 'ACTIVE',
        likedByUserIds: [],
        isEditorialPick: false,
        views: 1,
        createdAt: nowStr,
        updatedAt: nowStr,
        replies: [],
      };
      this.state.discussions.unshift(linkedTopic);
    }

    const item: CompanyAnnotation = {
      id: annId,
      companySlug: input.companySlug.trim(),
      companyName: input.companyName.trim() || input.companySlug.trim(),
      anchorId: input.anchorId.trim().slice(0, 120),
      anchorLabel,
      quoteText,
      comment: commentText,
      annotationKind: kind,
      linkedTopicId: linkedTopic?.id,
      authorId: user.id,
      authorName: user.displayName,
      authorBadge: computeAuthorBadge(user),
      status: 'ACTIVE',
      likedByUserIds: [],
      isEditorialPick: false,
      createdAt: nowStr,
      replies: [],
    };
    this.state.annotations.unshift(item);
    this.persist();
    return { annotation: item, linkedTopic };
  }

  public replyAnnotation(user: StoredUser, annotationId: string, content: string): CompanyAnnotation {
    const ann = this.state.annotations.find((a) => a.id === annotationId);
    if (!ann) throw new Error('未找到对应批注');
    const nowStr = nowStamp();
    ann.replies.push({
      id: `annrep-${crypto.randomBytes(5).toString('hex')}`,
      authorId: user.id,
      authorName: user.displayName,
      authorBadge: computeAuthorBadge(user),
      content: content.trim().slice(0, 800),
      createdAt: nowStr,
    });
    this.persist();
    return ann;
  }

  public upvoteAnnotation(
    user: StoredUser,
    annotationId: string,
  ): { annotation: CompanyAnnotation; authorPointsAwarded: number } {
    const ann = this.state.annotations.find((a) => a.id === annotationId);
    if (!ann) throw new Error('未找到对应批注');
    if (ann.authorId === user.id) {
      throw new Error('不能给自己发布的批注点赞');
    }
    const liked = ann.likedByUserIds ?? [];
    if (liked.includes(user.id)) {
      throw new Error('您已赞过这条批注');
    }
    ann.likedByUserIds = [...liked, user.id];

    let authorPointsAwarded = 0;
    const author = this.getUserById(ann.authorId);
    if (author) {
      const todayEarned = this.getDailyInteractionPointsEarned(author.id, todayDateStr());
      const remaining = Math.max(0, DAILY_INTERACTION_POINTS_CAP - todayEarned);
      const reward = Math.min(UPVOTE_AUTHOR_REWARD, remaining);
      if (reward > 0) {
        const res = this.applyPointsDelta(author, {
          delta: reward,
          category: 'INTERACTION_LIKE',
          title: `电子书批注（${ann.companyName}）获 ${user.displayName} 点赞`,
          idempotencyKey: `like-ann-${ann.id}-${user.id}`,
          relatedId: ann.id,
        });
        if (res.applied) authorPointsAwarded = reward;
      }
    }
    this.persist();
    return { annotation: ann, authorPointsAwarded };
  }

  public deleteAnnotation(user: StoredUser, annotationId: string): boolean {
    const idx = this.state.annotations.findIndex((a) => a.id === annotationId);
    if (idx === -1) return false;
    const ann = this.state.annotations[idx];
    if (user.role !== 'ADMIN' && ann.authorId !== user.id) {
      throw new Error('仅批注作者或管理员可删除');
    }
    this.state.annotations.splice(idx, 1);
    this.persist();
    return true;
  }

  public setAnnotationStatus(annotationId: string, status: 'ACTIVE' | 'HIDDEN'): CompanyAnnotation {
    const ann = this.state.annotations.find((a) => a.id === annotationId);
    if (!ann) throw new Error('未找到对应批注');
    ann.status = status;
    ann.updatedAt = nowStamp();
    this.persist();
    return ann;
  }

  public updateAnnotationModeration(
    annotationId: string,
    patch: { status?: 'ACTIVE' | 'HIDDEN'; pinned?: boolean; comment?: string; moderationNote?: string },
  ): CompanyAnnotation {
    const ann = this.state.annotations.find((a) => a.id === annotationId);
    if (!ann) throw new Error('未找到对应批注');
    if (patch.status) ann.status = patch.status;
    if (typeof patch.pinned === 'boolean') ann.pinned = patch.pinned;
    if (typeof patch.comment === 'string' && patch.comment.trim().length >= 2) {
      ann.comment = patch.comment.trim().slice(0, 1000);
    }
    if (typeof patch.moderationNote === 'string') {
      ann.moderationNote = patch.moderationNote.trim().slice(0, 300) || undefined;
    }
    ann.updatedAt = nowStamp();
    this.persist();
    return ann;
  }

  // ---- Company Discussion Forum ----
  public listCompanyDiscussions(
    companySlug: string,
    includeHidden = false,
  ): CompanyDiscussionTopic[] {
    return this.state.discussions
      .filter((d) => d.companySlug === companySlug && (includeHidden || d.status === 'ACTIVE'))
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }

  public createCompanyDiscussion(
    user: StoredUser,
    input: {
      companySlug: string;
      companyName: string;
      tag: DiscussionTag;
      title: string;
      content: string;
    },
  ): CompanyDiscussionTopic {
    const nowStr = nowStamp();
    const topic: CompanyDiscussionTopic = {
      id: `disc-${crypto.randomBytes(5).toString('hex')}`,
      companySlug: input.companySlug.trim(),
      companyName: input.companyName.trim() || input.companySlug.trim(),
      tag: input.tag,
      title: input.title.trim(),
      content: input.content.trim(),
      authorId: user.id,
      authorName: user.displayName,
      authorBadge: computeAuthorBadge(user),
      status: 'ACTIVE',
      likedByUserIds: [],
      isEditorialPick: false,
      views: 1,
      createdAt: nowStr,
      updatedAt: nowStr,
      replies: [],
    };
    this.state.discussions.unshift(topic);
    this.persist();
    return topic;
  }

  public ensureDiscussionTopicExists(topic: CompanyDiscussionTopic): CompanyDiscussionTopic {
    const existing = this.state.discussions.find((d) => d.id === topic.id);
    if (existing) return existing;
    this.state.discussions.push({
      ...topic,
      replies: [...topic.replies],
      likedByUserIds: [...(topic.likedByUserIds || [])],
    });
    this.persist();
    return this.state.discussions[this.state.discussions.length - 1];
  }

  public replyCompanyDiscussion(
    user: StoredUser,
    topicId: string,
    content: string,
  ): CompanyDiscussionTopic {
    const topic = this.state.discussions.find((d) => d.id === topicId);
    if (!topic) throw new Error('未找到对应讨论话题');
    const nowStr = nowStamp();
    topic.replies.push({
      id: `drep-${crypto.randomBytes(5).toString('hex')}`,
      authorId: user.id,
      authorName: user.displayName,
      authorBadge: computeAuthorBadge(user),
      content: content.trim(),
      createdAt: nowStr,
    });
    topic.updatedAt = nowStr;
    this.persist();
    return topic;
  }

  public upvoteDiscussion(
    user: StoredUser,
    topicId: string,
  ): { topic: CompanyDiscussionTopic; authorPointsAwarded: number } {
    const topic = this.state.discussions.find((d) => d.id === topicId);
    if (!topic) throw new Error('未找到对应讨论话题');
    if (topic.authorId === user.id) {
      throw new Error('不能给自己发起的讨论点赞');
    }
    const liked = topic.likedByUserIds ?? [];
    if (liked.includes(user.id)) {
      throw new Error('您已赞过该话题');
    }
    topic.likedByUserIds = [...liked, user.id];

    let authorPointsAwarded = 0;
    const author = this.getUserById(topic.authorId);
    if (author) {
      const todayEarned = this.getDailyInteractionPointsEarned(author.id, todayDateStr());
      const remaining = Math.max(0, DAILY_INTERACTION_POINTS_CAP - todayEarned);
      const reward = Math.min(UPVOTE_AUTHOR_REWARD, remaining);
      if (reward > 0) {
        const res = this.applyPointsDelta(author, {
          delta: reward,
          category: 'INTERACTION_LIKE',
          title: `公司讨论话题（${topic.companyName}）获 ${user.displayName} 点赞`,
          idempotencyKey: `like-disc-${topic.id}-${user.id}`,
          relatedId: topic.id,
        });
        if (res.applied) authorPointsAwarded = reward;
      }
    }
    this.persist();
    return { topic, authorPointsAwarded };
  }

  public toggleEditorialPick(
    _adminUser: StoredUser,
    kind: 'ANNOTATION' | 'DISCUSSION',
    id: string,
  ): { isEditorialPick: boolean; pointsAwarded: number } {
    if (kind === 'ANNOTATION') {
      const ann = this.state.annotations.find((a) => a.id === id);
      if (!ann) throw new Error('未找到对应批注');
      ann.isEditorialPick = !ann.isEditorialPick;
      let pointsAwarded = 0;
      if (ann.isEditorialPick) {
        const author = this.getUserById(ann.authorId);
        if (author) {
          const res = this.applyPointsDelta(author, {
            delta: EDITORIAL_PICK_REWARD,
            category: 'EDITORIAL_PICK',
            title: `电子书批注（${ann.companyName}）入选编辑部精选`,
            idempotencyKey: `pick-ann-${ann.id}`,
            relatedId: ann.id,
          });
          if (res.applied) {
            pointsAwarded = EDITORIAL_PICK_REWARD;
            author.mails.unshift({
              id: `mail-pick-${Date.now()}`,
              title: `恭喜！您的批注入选编辑部精选（+${EDITORIAL_PICK_REWARD} 积分）`,
              body: `您在「${ann.companyName}」发表的电子书批注被选为编辑部精选，系统已奖励 ${EDITORIAL_PICK_REWARD} 研究积分。`,
              time: '刚刚',
              companySlug: ann.companySlug,
              read: false,
            });
          }
        }
      }
      this.persist();
      return { isEditorialPick: ann.isEditorialPick, pointsAwarded };
    }

    const topic = this.state.discussions.find((d) => d.id === id);
    if (!topic) throw new Error('未找到对应讨论话题');
    topic.isEditorialPick = !topic.isEditorialPick;
    let pointsAwarded = 0;
    if (topic.isEditorialPick) {
      const author = this.getUserById(topic.authorId);
      if (author) {
        const res = this.applyPointsDelta(author, {
          delta: EDITORIAL_PICK_REWARD,
          category: 'EDITORIAL_PICK',
          title: `讨论话题「${topic.title.slice(0, 24)}」入选编辑部精选`,
          idempotencyKey: `pick-disc-${topic.id}`,
          relatedId: topic.id,
        });
        if (res.applied) {
          pointsAwarded = EDITORIAL_PICK_REWARD;
          author.mails.unshift({
            id: `mail-pick-${Date.now()}`,
            title: `恭喜！您的讨论话题入选编辑部精选（+${EDITORIAL_PICK_REWARD} 积分）`,
            body: `您在「${topic.companyName}」发起的讨论「${topic.title}」被选为编辑部精选，系统已奖励 ${EDITORIAL_PICK_REWARD} 研究积分。`,
            time: '刚刚',
            companySlug: topic.companySlug,
            read: false,
          });
        }
      }
    }
    this.persist();
    return { isEditorialPick: topic.isEditorialPick, pointsAwarded };
  }

  public deleteCompanyDiscussion(user: StoredUser, topicId: string): boolean {
    const idx = this.state.discussions.findIndex((d) => d.id === topicId);
    if (idx === -1) return false;
    const topic = this.state.discussions[idx];
    if (user.role !== 'ADMIN' && topic.authorId !== user.id) {
      throw new Error('仅话题发起人或管理员可删除');
    }
    this.state.discussions.splice(idx, 1);
    this.persist();
    return true;
  }

  public updateDiscussionModeration(
    topicId: string,
    patch: {
      status?: 'ACTIVE' | 'HIDDEN';
      pinned?: boolean;
      title?: string;
      content?: string;
      moderationNote?: string;
    },
  ): CompanyDiscussionTopic {
    const topic = this.state.discussions.find((d) => d.id === topicId);
    if (!topic) throw new Error('未找到对应讨论话题');
    if (patch.status) topic.status = patch.status;
    if (typeof patch.pinned === 'boolean') topic.pinned = patch.pinned;
    if (typeof patch.title === 'string' && patch.title.trim().length >= 4) {
      topic.title = patch.title.trim().slice(0, 120);
    }
    if (typeof patch.content === 'string' && patch.content.trim().length >= 4) {
      topic.content = patch.content.trim().slice(0, 4000);
    }
    if (typeof patch.moderationNote === 'string') {
      topic.moderationNote = patch.moderationNote.trim().slice(0, 300) || undefined;
    }
    topic.updatedAt = nowStamp();
    this.persist();
    return topic;
  }

  // ---- Unified Admin Comment Governance CRUD & Audit Logging ----
  private appendCommentAuditLog(input: Omit<CommentGovernanceAuditLog, 'id' | 'createdAt'>): CommentGovernanceAuditLog {
    const entry: CommentGovernanceAuditLog = {
      ...input,
      id: `caud-${crypto.randomBytes(5).toString('hex')}`,
      createdAt: nowStamp(),
    };
    this.state.commentAuditLogs.unshift(entry);
    if (this.state.commentAuditLogs.length > 300) {
      this.state.commentAuditLogs = this.state.commentAuditLogs.slice(0, 300);
    }
    return entry;
  }

  private collectAllManagedComments(): AdminManagedComment[] {
    return [
      ...this.state.annotations.map((a) => toAdminManagedCommentFromAnnotation(a)),
      ...this.state.discussions.map((d) => toAdminManagedCommentFromDiscussion(d)),
    ];
  }

  public listAdminComments(filter: AdminCommentFilter = {}): AdminCommentsPayload {
    const all = this.collectAllManagedComments();
    const filtered = filterAndSortAdminComments(all, filter);
    const metrics = computeCommentGovernanceMetrics(all);
    const facets = extractCommentFacets(all);
    return {
      comments: filtered,
      metrics,
      auditLogs: this.state.commentAuditLogs.slice(0, 60),
      companyOptions: facets.companyOptions,
      userOptions: facets.userOptions,
    };
  }

  public createAdminComment(
    adminUser: StoredUser,
    input: CreateAdminCommentInput & { companyName: string },
  ): { comment: AdminManagedComment; auditLog: CommentGovernanceAuditLog } {
    const content = input.content.trim();
    if (content.length < 2 || content.length > 4000) {
      throw new Error('评论内容需在 2-4000 字之间');
    }

    if (input.kind === 'ANNOTATION') {
      const { annotation: created } = this.createAnnotation(adminUser, {
        companySlug: input.companySlug,
        companyName: input.companyName,
        anchorId: 'overview:summary',
        anchorLabel: input.anchorLabel?.trim() || '编辑部官方批注',
        quoteText: input.quoteText?.trim() || input.companyName,
        comment: content,
        annotationKind: 'COMMENT',
        syncToTopic: false,
      });
      if (input.pinned) {
        created.pinned = true;
      }
      const auditLog = this.appendCommentAuditLog({
        adminId: adminUser.id,
        adminName: adminUser.displayName,
        action: 'CREATE',
        targetKind: 'ANNOTATION',
        targetId: created.id,
        companySlug: created.companySlug,
        companyName: created.companyName,
        authorName: created.authorName,
        reason: input.pinned ? '新增并置顶官方批注' : '新增编辑部官方批注',
      });
      this.persist();
      return { comment: toAdminManagedCommentFromAnnotation(created), auditLog };
    }

    const title = (input.title || `${input.companyName} 编辑部官方讨论引导`).trim();
    if (title.length < 4 || title.length > 120) {
      throw new Error('讨论标题需在 4-120 字之间');
    }
    const created = this.createCompanyDiscussion(adminUser, {
      companySlug: input.companySlug,
      companyName: input.companyName,
      tag: input.tag || '商业模式',
      title,
      content,
    });
    if (input.pinned) {
      created.pinned = true;
    }
    const auditLog = this.appendCommentAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.displayName,
      action: 'CREATE',
      targetKind: 'DISCUSSION',
      targetId: created.id,
      companySlug: created.companySlug,
      companyName: created.companyName,
      authorName: created.authorName,
      reason: input.pinned ? '新增并置顶官方讨论话题' : '新增编辑部官方讨论话题',
    });
    this.persist();
    return { comment: toAdminManagedCommentFromDiscussion(created), auditLog };
  }

  public updateAdminComment(
    adminUser: StoredUser,
    id: string,
    patch: UpdateAdminCommentInput,
  ): { comment: AdminManagedComment; auditLog: CommentGovernanceAuditLog } {
    const ann =
      patch.kind !== 'DISCUSSION'
        ? this.state.annotations.find((a) => a.id === id)
        : undefined;
    if (ann) {
      const prevStatus = ann.status;
      const prevPinned = Boolean(ann.pinned);
      const updated = this.updateAnnotationModeration(id, {
        status: patch.status,
        pinned: patch.pinned,
        comment: patch.content,
        moderationNote: patch.moderationNote,
      });

      let action: CommentGovernanceAction = 'UPDATE';
      if (patch.status && patch.status !== prevStatus) {
        action = patch.status === 'HIDDEN' ? 'HIDE' : 'RESTORE';
      } else if (typeof patch.pinned === 'boolean' && patch.pinned !== prevPinned) {
        action = patch.pinned ? 'PIN' : 'UNPIN';
      }

      const auditLog = this.appendCommentAuditLog({
        adminId: adminUser.id,
        adminName: adminUser.displayName,
        action,
        targetKind: 'ANNOTATION',
        targetId: updated.id,
        companySlug: updated.companySlug,
        companyName: updated.companyName,
        authorName: updated.authorName,
        reason: patch.moderationNote?.trim() || `管理员执行 ${action} 操作`,
      });
      this.persist();
      return { comment: toAdminManagedCommentFromAnnotation(updated), auditLog };
    }

    const disc =
      patch.kind !== 'ANNOTATION'
        ? this.state.discussions.find((d) => d.id === id)
        : undefined;
    if (disc) {
      const prevStatus = disc.status;
      const prevPinned = Boolean(disc.pinned);
      const updated = this.updateDiscussionModeration(id, {
        status: patch.status,
        pinned: patch.pinned,
        title: patch.title,
        content: patch.content,
        moderationNote: patch.moderationNote,
      });

      let action: CommentGovernanceAction = 'UPDATE';
      if (patch.status && patch.status !== prevStatus) {
        action = patch.status === 'HIDDEN' ? 'HIDE' : 'RESTORE';
      } else if (typeof patch.pinned === 'boolean' && patch.pinned !== prevPinned) {
        action = patch.pinned ? 'PIN' : 'UNPIN';
      }

      const auditLog = this.appendCommentAuditLog({
        adminId: adminUser.id,
        adminName: adminUser.displayName,
        action,
        targetKind: 'DISCUSSION',
        targetId: updated.id,
        companySlug: updated.companySlug,
        companyName: updated.companyName,
        authorName: updated.authorName,
        reason: patch.moderationNote?.trim() || `管理员执行 ${action} 操作`,
      });
      this.persist();
      return { comment: toAdminManagedCommentFromDiscussion(updated), auditLog };
    }

    throw new Error('未找到对应的评论或讨论记录');
  }

  public deleteAdminComment(
    adminUser: StoredUser,
    id: string,
    kind?: AdminCommentKind,
  ): { ok: boolean; auditLog: CommentGovernanceAuditLog } {
    const ann = kind !== 'DISCUSSION' ? this.state.annotations.find((a) => a.id === id) : undefined;
    if (ann) {
      this.state.annotations = this.state.annotations.filter((a) => a.id !== id);
      const auditLog = this.appendCommentAuditLog({
        adminId: adminUser.id,
        adminName: adminUser.displayName,
        action: 'DELETE',
        targetKind: 'ANNOTATION',
        targetId: id,
        companySlug: ann.companySlug,
        companyName: ann.companyName,
        authorName: ann.authorName,
        reason: '管理员永久删除电子书批注',
      });
      this.persist();
      return { ok: true, auditLog };
    }

    const disc = kind !== 'ANNOTATION' ? this.state.discussions.find((d) => d.id === id) : undefined;
    if (disc) {
      this.state.discussions = this.state.discussions.filter((d) => d.id !== id);
      const auditLog = this.appendCommentAuditLog({
        adminId: adminUser.id,
        adminName: adminUser.displayName,
        action: 'DELETE',
        targetKind: 'DISCUSSION',
        targetId: id,
        companySlug: disc.companySlug,
        companyName: disc.companyName,
        authorName: disc.authorName,
        reason: '管理员永久删除公司讨论话题',
      });
      this.persist();
      return { ok: true, auditLog };
    }

    throw new Error('未找到对应的评论记录');
  }

  public batchGovernComments(
    adminUser: StoredUser,
    action: BatchCommentGovernanceAction,
    ids: string[] = [],
    reason?: string,
  ): { affectedCount: number; auditLog: CommentGovernanceAuditLog } {
    const idSet = new Set(ids);
    let affectedCount = 0;

    if (action === 'AUTO_HIDE_RISKY') {
      for (const ann of this.state.annotations) {
        if (ann.status === 'ACTIVE') {
          const risk = evaluateCommentGovernance(ann.comment, ann.quoteText);
          if (risk.riskLevel === 'HIGH') {
            ann.status = 'HIDDEN';
            ann.moderationNote = `自动风控隐藏：${risk.riskFlags.join('、')}`;
            ann.updatedAt = nowStamp();
            affectedCount += 1;
          }
        }
      }
      for (const disc of this.state.discussions) {
        if (disc.status === 'ACTIVE') {
          const risk = evaluateCommentGovernance(disc.content, disc.title);
          if (risk.riskLevel === 'HIGH') {
            disc.status = 'HIDDEN';
            disc.moderationNote = `自动风控隐藏：${risk.riskFlags.join('、')}`;
            disc.updatedAt = nowStamp();
            affectedCount += 1;
          }
        }
      }
      const auditLog = this.appendCommentAuditLog({
        adminId: adminUser.id,
        adminName: adminUser.displayName,
        action: 'AUTO_HIDE_RISKY',
        targetKind: 'BATCH',
        targetId: `auto-${affectedCount}`,
        reason: reason?.trim() || `自动风控扫描并隐藏 ${affectedCount} 条高风险不当评论`,
      });
      this.persist();
      return { affectedCount, auditLog };
    }

    if (idSet.size === 0) {
      throw new Error('请至少勾选一条评论执行批量操作');
    }

    if (action === 'DELETE') {
      const before = this.state.annotations.length + this.state.discussions.length;
      this.state.annotations = this.state.annotations.filter((a) => !idSet.has(a.id));
      this.state.discussions = this.state.discussions.filter((d) => !idSet.has(d.id));
      affectedCount = before - (this.state.annotations.length + this.state.discussions.length);
    } else {
      for (const ann of this.state.annotations) {
        if (!idSet.has(ann.id)) continue;
        if (action === 'HIDE') ann.status = 'HIDDEN';
        if (action === 'RESTORE') ann.status = 'ACTIVE';
        if (action === 'PIN') ann.pinned = true;
        if (action === 'UNPIN') ann.pinned = false;
        if (reason?.trim()) ann.moderationNote = reason.trim().slice(0, 300);
        ann.updatedAt = nowStamp();
        affectedCount += 1;
      }
      for (const disc of this.state.discussions) {
        if (!idSet.has(disc.id)) continue;
        if (action === 'HIDE') disc.status = 'HIDDEN';
        if (action === 'RESTORE') disc.status = 'ACTIVE';
        if (action === 'PIN') disc.pinned = true;
        if (action === 'UNPIN') disc.pinned = false;
        if (reason?.trim()) disc.moderationNote = reason.trim().slice(0, 300);
        disc.updatedAt = nowStamp();
        affectedCount += 1;
      }
    }

    const actionMap: Record<Exclude<BatchCommentGovernanceAction, 'AUTO_HIDE_RISKY'>, CommentGovernanceAction> = {
      HIDE: 'BATCH_HIDE',
      RESTORE: 'BATCH_RESTORE',
      PIN: 'BATCH_PIN',
      UNPIN: 'BATCH_UNPIN',
      DELETE: 'BATCH_DELETE',
    };

    const auditLog = this.appendCommentAuditLog({
      adminId: adminUser.id,
      adminName: adminUser.displayName,
      action: actionMap[action],
      targetKind: 'BATCH',
      targetId: `batch-${affectedCount}`,
      reason: reason?.trim() || `批量执行 ${action}（影响 ${affectedCount} 条记录）`,
    });
    this.persist();
    return { affectedCount, auditLog };
  }

  // ---- Company Business Plan (BP) Repository with Verified Founder / Investor Role Gate ----
  public canUploadCompanyBp(user: StoredUser): boolean {
    if (user.role === 'ADMIN') return true;
    return (
      user.verificationStatus === 'VERIFIED' &&
      (user.personaType === 'FOUNDER' ||
        user.personaType === 'INVESTOR' ||
        user.personaType === 'INSTITUTION')
    );
  }

  public canViewInvestorOnlyBp(user: StoredUser): boolean {
    if (user.role === 'ADMIN') return true;
    return (
      user.verificationStatus === 'VERIFIED' &&
      (user.personaType === 'INVESTOR' ||
        user.personaType === 'INSTITUTION' ||
        user.personaType === 'FOUNDER')
    );
  }

  public listCompanyBps(companySlug: string, viewer: StoredUser): CompanyBpRecord[] {
    const canViewRestricted = this.canViewInvestorOnlyBp(viewer);
    return this.state.companyBps
      .filter((bp) => bp.companySlug === companySlug)
      .filter(
        (bp) =>
          bp.visibility === 'MEMBERS_ONLY' ||
          canViewRestricted ||
          bp.uploaderId === viewer.id,
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public getCompanyBpById(bpId: string): CompanyBpRecord | null {
    return this.state.companyBps.find((b) => b.id === bpId) ?? null;
  }

  public createCompanyBp(
    user: StoredUser,
    input: {
      companySlug: string;
      companyName: string;
      title: string;
      versionLabel?: string;
      fundingTarget?: string;
      highlights?: string;
      visibility: 'MEMBERS_ONLY' | 'VERIFIED_INVESTORS_ONLY';
      externalUrl?: string;
      fileName?: string;
      fileMime?: string;
      fileSizeBytes?: number;
      storedFileKey?: string;
    },
  ): CompanyBpRecord {
    if (!this.canUploadCompanyBp(user)) {
      throw new Error('仅「认证创业者」「认证投资人」「认证机构」或管理员可上传公司 BP，请先前往会员中心完成实名职业认证。');
    }
    const title = input.title.trim();
    if (title.length < 4 || title.length > 120) {
      throw new Error('BP 标题需在 4-120 字之间');
    }
    if (!input.storedFileKey && !input.externalUrl) {
      throw new Error('请上传 BP 文件（PDF/PPTX/DOCX/MD）或填写安全的公开 BP 链接');
    }

    const record: CompanyBpRecord = {
      id: `bp-${crypto.randomBytes(5).toString('hex')}`,
      companySlug: input.companySlug.trim(),
      companyName: input.companyName.trim() || input.companySlug.trim(),
      title,
      versionLabel: (input.versionLabel || 'v1.0').trim().slice(0, 40),
      fundingTarget: (input.fundingTarget || '早期融资 / 待披露').trim().slice(0, 60),
      highlights: (input.highlights || '').trim().slice(0, 800),
      fileName: input.fileName,
      fileMime: input.fileMime,
      fileSizeBytes: input.fileSizeBytes,
      storedFileKey: input.storedFileKey,
      externalUrl: input.externalUrl,
      visibility:
        input.visibility === 'VERIFIED_INVESTORS_ONLY'
          ? 'VERIFIED_INVESTORS_ONLY'
          : 'MEMBERS_ONLY',
      uploaderId: user.id,
      uploaderName: user.displayName,
      uploaderBadge: computeAuthorBadge(user),
      uploaderPersona: user.personaType,
      createdAt: nowStamp(),
    };
    this.state.companyBps.unshift(record);
    this.persist();
    return record;
  }

  public deleteCompanyBp(user: StoredUser, bpId: string): CompanyBpRecord | null {
    const idx = this.state.companyBps.findIndex((b) => b.id === bpId);
    if (idx === -1) return null;
    const target = this.state.companyBps[idx];
    if (user.role !== 'ADMIN' && target.uploaderId !== user.id) {
      throw new Error('仅 BP 上传者本人或管理员可删除该档案');
    }
    this.state.companyBps.splice(idx, 1);
    this.persist();
    return target;
  }

  // ---- Site Multi-Agent Orchestrator Config & Run History ----
  public getOrchestratorConfig(): SiteOrchestratorConfig | undefined {
    return this.state.orchestratorConfig;
  }

  public saveOrchestratorConfig(config: SiteOrchestratorConfig): SiteOrchestratorConfig {
    this.state.orchestratorConfig = config;
    this.persist();
    return config;
  }

  public listSiteAgentRuns(): SiteAgentRunRecord[] {
    return this.state.siteAgentRuns.slice(0, 30);
  }

  public recordSiteAgentRun(run: SiteAgentRunRecord): SiteAgentRunRecord {
    this.state.siteAgentRuns.unshift(run);
    if (this.state.siteAgentRuns.length > 50) {
      this.state.siteAgentRuns = this.state.siteAgentRuns.slice(0, 50);
    }
    this.persist();
    return run;
  }

  // ---- Custom Model API Provider Registry (Env-Var Bound; Never Stores Plaintext Secrets) ----
  public listCustomProviders(): CustomModelProviderRecord[] {
    return [...(this.state.customProviders || [])];
  }

  public upsertCustomProvider(input: {
    id?: string;
    name: string;
    protocol: ModelProviderProtocol;
    baseUrl: string;
    defaultModel: string;
    apiKeyEnvVar: string;
    enabled?: boolean;
    notes?: string;
  }): CustomModelProviderRecord {
    const name = input.name.trim();
    const baseUrl = input.baseUrl.trim();
    const defaultModel = input.defaultModel.trim();
    const apiKeyEnvVar = input.apiKeyEnvVar.trim().toUpperCase();
    if (name.length < 2 || name.length > 60) {
      throw new Error('供应商名称需在 2-60 字之间');
    }
    if (!baseUrl) {
      throw new Error('请填写供应商 API Base URL');
    }
    if (!defaultModel || defaultModel.length > 100) {
      throw new Error('请填写默认模型 ID');
    }
    if (!/^[A-Z][A-Z0-9_]{2,63}$/.test(apiKeyEnvVar)) {
      throw new Error('密钥环境变量名须为大写字母/数字/下划线（如 OPENROUTER_API_KEY）');
    }

    const validProtocols: ModelProviderProtocol[] = ['openai_compatible', 'anthropic', 'gemini'];
    const protocol: ModelProviderProtocol = validProtocols.includes(input.protocol)
      ? input.protocol
      : 'openai_compatible';
    const stamp = nowStamp();
    const list = this.state.customProviders || [];

    if (input.id) {
      const existing = list.find((p) => p.id === input.id);
      if (existing) {
        existing.name = name;
        existing.protocol = protocol;
        existing.baseUrl = baseUrl;
        existing.defaultModel = defaultModel;
        existing.apiKeyEnvVar = apiKeyEnvVar;
        existing.enabled = typeof input.enabled === 'boolean' ? input.enabled : existing.enabled;
        existing.notes = input.notes?.trim().slice(0, 200) || undefined;
        existing.updatedAt = stamp;
        this.persist();
        return existing;
      }
    }

    const created: CustomModelProviderRecord = {
      id: `prov-${crypto.randomBytes(4).toString('hex')}`,
      name,
      protocol,
      baseUrl,
      defaultModel,
      apiKeyEnvVar,
      enabled: input.enabled !== false,
      notes: input.notes?.trim().slice(0, 200) || undefined,
      createdAt: stamp,
      updatedAt: stamp,
    };
    this.state.customProviders = [created, ...list];
    this.persist();
    return created;
  }

  public deleteCustomProvider(id: string): boolean {
    const list = this.state.customProviders || [];
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    this.state.customProviders = list;
    this.persist();
    return true;
  }

  // ---- Direct Messages (私信) ----
  public listUserDms(userId: string): DmThread[] {
    const existing = this.state.dmThreads.filter((t) => t.participantIds.includes(userId));
    if (existing.length === 0) {
      const seeded = seedDmThreads(userId);
      this.state.dmThreads.push(...seeded);
      this.persist();
      return seeded;
    }
    return existing;
  }

  public startOrSendDm(
    user: StoredUser,
    input: { threadId?: string; peerName?: string; peerBadge?: string; subject?: string; content: string },
  ): DmThread {
    const nowStr = nowStamp();
    let thread = input.threadId
      ? this.state.dmThreads.find((t) => t.id === input.threadId && t.participantIds.includes(user.id))
      : undefined;

    if (!thread) {
      const peerName = (input.peerName || 'Starter Race 研究编辑部').trim();
      if (peerName === user.displayName) {
        throw new Error('不能向自己发起新私信对话');
      }
      thread = {
        id: `dm-${crypto.randomBytes(5).toString('hex')}`,
        participantIds: [user.id, `peer-${peerName}`],
        peerName,
        peerBadge: (input.peerBadge || '正式会员').trim(),
        subject: (input.subject || `与 ${peerName} 的私信对话`).trim(),
        unreadByUserIds: [],
        updatedAt: nowStr,
        messages: [],
      };
      this.state.dmThreads.unshift(thread);
    }

    thread.messages.push({
      id: `msg-${crypto.randomBytes(5).toString('hex')}`,
      senderId: user.id,
      senderName: user.displayName,
      content: input.content.trim(),
      createdAt: nowStr,
    });
    thread.unreadByUserIds = thread.unreadByUserIds.filter((uid) => uid !== user.id);
    thread.updatedAt = nowStr;
    this.persist();
    return thread;
  }

  public markDmRead(userId: string, threadId: string): void {
    const thread = this.state.dmThreads.find(
      (t) => t.id === threadId && t.participantIds.includes(userId),
    );
    if (thread) {
      thread.unreadByUserIds = thread.unreadByUserIds.filter((id) => id !== userId);
      this.persist();
    }
  }

  // ---- Admin Moderation Hub ----
  public getAdminModerationOverview() {
    const userMap = new Map(this.state.users.map((u) => [u.id, u.displayName]));
    const dmThreads = this.state.dmThreads.map((t) => {
      const ownerUid = t.participantIds.find((pid) => userMap.has(pid));
      return {
        ...t,
        ownerName: ownerUid ? userMap.get(ownerUid) || '平台会员' : '平台会员',
      };
    });
    return {
      annotations: this.state.annotations,
      discussions: this.state.discussions,
      bbsThreads: this.listBbsThreads(),
      dmThreads,
    };
  }

  public adminReplyDm(adminUser: StoredUser, threadId: string, content: string): DmThread {
    const thread = this.state.dmThreads.find((t) => t.id === threadId);
    if (!thread) throw new Error('未找到对应私信对话');
    const nowStr = nowStamp();
    thread.messages.push({
      id: `msg-${crypto.randomBytes(5).toString('hex')}`,
      senderId: adminUser.id,
      senderName: 'Starter Race 研究编辑部（官方回复）',
      content: content.trim(),
      createdAt: nowStr,
    });
    const targetUsers = thread.participantIds.filter((pid) => pid !== adminUser.id && !pid.startsWith('peer-'));
    thread.unreadByUserIds = Array.from(new Set([...thread.unreadByUserIds, ...targetUsers]));
    thread.updatedAt = nowStr;
    this.persist();
    return thread;
  }

  public deleteDmThread(threadId: string): boolean {
    const idx = this.state.dmThreads.findIndex((t) => t.id === threadId);
    if (idx === -1) return false;
    this.state.dmThreads.splice(idx, 1);
    this.persist();
    return true;
  }

  // ---- Admin Workflow Runs ----
  public listWorkflowRuns(): WorkflowRunRecord[] {
    return this.state.workflowRuns.slice(0, 30);
  }

  public getWorkflowRunById(id: string): WorkflowRunRecord | null {
    return this.state.workflowRuns.find((r) => r.id === id) ?? null;
  }

  public recordWorkflowRun(run: WorkflowRunRecord): WorkflowRunRecord {
    this.state.workflowRuns.unshift(run);
    if (this.state.workflowRuns.length > 50) {
      this.state.workflowRuns = this.state.workflowRuns.slice(0, 50);
    }
    this.persist();
    return run;
  }

  public updateWorkflowRun(updated: WorkflowRunRecord): WorkflowRunRecord {
    const idx = this.state.workflowRuns.findIndex((r) => r.id === updated.id);
    if (idx === -1) {
      this.state.workflowRuns.unshift(updated);
    } else {
      this.state.workflowRuns[idx] = updated;
    }
    this.persist();
    return updated;
  }

  /**
   * Provisions a clean, deterministic 6-role demo matrix (passwords supplied externally via CLI env vars,
   * never hardcoded in source code).
   */
  public seedDemoRoleMatrix(adminPassword: string, demoPassword: string): void {
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 86400_000).toISOString().slice(0, 10);
    const in365Days = new Date(now.getTime() + 365 * 86400_000).toISOString().slice(0, 10);
    const yesterday = new Date(now.getTime() - 86400_000).toISOString().slice(0, 10);
    const stamp = nowStamp();

    const adminHash = hashPassword(adminPassword);
    const demoHash = hashPassword(demoPassword);

    const demoUsers: StoredUser[] = [
      hydrateStoredUser({
        id: 'adm-inkstone',
        phone: '13800000000',
        email: 'admin@starter-race.local',
        displayName: 'Inkstone 管理员',
        role: 'ADMIN',
        membershipTier: 'MEMBER',
        membershipPlan: 'admin_full',
        membershipExpiresAt: in365Days,
        personaType: 'ANALYST',
        verificationStatus: 'VERIFIED',
        verificationProfile: {
          organization: 'Starter Race 研究编辑部',
          title: '主编 / 知识库管理员',
          workEmail: 'admin@starter-race.local',
          focusTracks: '全赛道商业模式与 RAG 证据体系',
          bio: '负责 Starter Race 全球融资科技公司研究体系、实名认证核验与积分治理。',
          submittedAt: '2026-11-01 09:00',
          reviewedAt: '2026-11-01 09:00',
        },
        pointsBalance: 9999,
        inviteCode: 'SRADMIN8',
        checkinStreak: 7,
        lastCheckinDate: yesterday,
        unlockedDeepReports: ['cursor', 'anthropic', 'together-ai'],
        passwordHash: adminHash,
        createdAt: '2026-11-01T01:00:00.000Z',
        followedSlugs: ['cursor', 'anthropic', 'together-ai', 'modal'],
        mails: defaultMails(),
        alertRules: defaultAlertRules(),
        orders: [],
      }),
      hydrateStoredUser({
        id: 'usr-demo-free',
        phone: '13800001001',
        email: 'free@starter-race.local',
        displayName: '林晨 · 免费读者',
        role: 'USER',
        membershipTier: 'FREE',
        membershipPlan: null,
        membershipExpiresAt: null,
        personaType: 'READER',
        verificationStatus: 'UNVERIFIED',
        verificationProfile: null,
        pointsBalance: 60,
        inviteCode: 'SRFREE01',
        checkinStreak: 2,
        lastCheckinDate: yesterday,
        unlockedDeepReports: [],
        passwordHash: demoHash,
        createdAt: '2026-11-18T02:00:00.000Z',
        followedSlugs: ['cursor'],
        mails: defaultMails(),
        alertRules: defaultAlertRules(),
        orders: [],
      }),
      hydrateStoredUser({
        id: 'usr-demo-member',
        phone: '13800001002',
        email: 'member@starter-race.local',
        displayName: '陈明 · 月度正式会员',
        role: 'USER',
        membershipTier: 'MEMBER',
        membershipPlan: '月度研究会员',
        membershipExpiresAt: in30Days,
        personaType: 'READER',
        verificationStatus: 'UNVERIFIED',
        verificationProfile: null,
        pointsBalance: 320,
        inviteCode: 'SRMEMB02',
        checkinStreak: 6,
        lastCheckinDate: yesterday,
        unlockedDeepReports: ['cursor'],
        passwordHash: demoHash,
        createdAt: '2026-11-15T03:00:00.000Z',
        followedSlugs: ['cursor', 'anthropic', 'modal'],
        mails: defaultMails(),
        alertRules: defaultAlertRules(),
        orders: [
          {
            id: 'ord-demo-m1',
            planCode: 'MONTHLY',
            planName: '月度研究会员',
            amountCny: 299,
            mode: 'DEV_SANDBOX',
            status: 'PAID_SANDBOX',
            createdAt: '2026-11-15 11:00',
          },
        ],
      }),
      hydrateStoredUser({
        id: 'usr-demo-investor',
        phone: '13800001003',
        email: 'investor@starter-race.local',
        displayName: '吴致远 · 科技基金 VP',
        role: 'USER',
        membershipTier: 'MEMBER',
        membershipPlan: '年度机构研究会员',
        membershipExpiresAt: in365Days,
        personaType: 'INVESTOR',
        verificationStatus: 'VERIFIED',
        verificationProfile: {
          organization: '星辰前沿科技基金',
          title: '副总裁 (VP)',
          workEmail: 'wuzhiyuan@starventures.example.com',
          proofUrl: 'https://starventures.example.com/team/wu',
          focusTracks: 'AI 基础设施、开发者工具、企业 Agent',
          bio: '关注中美 AI Coding 与企业软件底层机会，主导过 6 个 A/B 轮项目尽调。',
          submittedAt: '2026-11-10 10:00',
          reviewedAt: '2026-11-10 14:30',
          reviewNote: '基金官网团队页与工作邮箱核验一致。',
        },
        pointsBalance: 950,
        inviteCode: 'SRINV003',
        checkinStreak: 5,
        lastCheckinDate: yesterday,
        unlockedDeepReports: ['cursor', 'anthropic'],
        passwordHash: demoHash,
        createdAt: '2026-11-10T02:00:00.000Z',
        followedSlugs: ['cursor', 'anthropic', 'together-ai', 'abridge'],
        mails: defaultMails(),
        alertRules: defaultAlertRules(),
        orders: [
          {
            id: 'ord-demo-y1',
            planCode: 'ANNUAL',
            planName: '年度机构研究会员',
            amountCny: 2888,
            mode: 'DEV_SANDBOX',
            status: 'PAID_SANDBOX',
            createdAt: '2026-11-10 09:30',
          },
        ],
      }),
      hydrateStoredUser({
        id: 'usr-demo-founder',
        phone: '13800001004',
        email: 'founder@starter-race.local',
        displayName: '沈浩 · 医疗 AI 创始人',
        role: 'USER',
        membershipTier: 'MEMBER',
        membershipPlan: '月度研究会员',
        membershipExpiresAt: in30Days,
        personaType: 'FOUNDER',
        verificationStatus: 'VERIFIED',
        verificationProfile: {
          organization: '脉冲临床智能 (PulseMed AI)',
          title: '创始人 & CEO',
          workEmail: 'shenhao@pulsemed.example.com',
          proofUrl: 'https://pulsemed.example.com/about',
          focusTracks: '医疗临床 AI、医院工作流、垂直行业 SaaS',
          bio: '前头部语音实验室临床算法负责人，目前带队切入三甲医院问诊结构化与病历质控。',
          submittedAt: '2026-11-12 11:20',
          reviewedAt: '2026-11-12 15:00',
          reviewNote: '创始人身份与官网一致，已核验通过。',
        },
        pointsBalance: 460,
        inviteCode: 'SRFDN004',
        checkinStreak: 3,
        lastCheckinDate: yesterday,
        unlockedDeepReports: ['abridge'],
        passwordHash: demoHash,
        createdAt: '2026-11-12T03:00:00.000Z',
        followedSlugs: ['abridge', 'cursor', 'harvey'],
        mails: defaultMails(),
        alertRules: defaultAlertRules(),
        orders: [
          {
            id: 'ord-demo-f1',
            planCode: 'MONTHLY',
            planName: '月度研究会员',
            amountCny: 299,
            mode: 'DEV_SANDBOX',
            status: 'PAID_SANDBOX',
            createdAt: '2026-11-12 11:00',
          },
        ],
      }),
      hydrateStoredUser({
        id: 'usr-demo-expert',
        phone: '13800001005',
        email: 'expert@starter-race.local',
        displayName: '方圆 · 产业合规专家',
        role: 'USER',
        membershipTier: 'MEMBER',
        membershipPlan: '月度研究会员',
        membershipExpiresAt: in30Days,
        personaType: 'EXPERT',
        verificationStatus: 'PENDING',
        verificationProfile: {
          organization: '云盾出海合规顾问',
          title: '首席 AI 合规架构师',
          workEmail: 'fangyuan@cloudshield.example.com',
          proofUrl: 'https://cloudshield.example.com/experts/fangyuan',
          focusTracks: 'AI 安全合规、SOC2 / ISO 42001、出海企业底座',
          bio: '10 年跨境企业数据安全与合规审计经验，服务过 30+ 出海 SaaS 团队建立 Trust Center。',
          submittedAt: stamp,
        },
        pointsBalance: 180,
        inviteCode: 'SREXP005',
        checkinStreak: 1,
        lastCheckinDate: yesterday,
        unlockedDeepReports: [],
        passwordHash: demoHash,
        createdAt: '2026-11-20T05:00:00.000Z',
        followedSlugs: ['anthropic', 'cursor'],
        mails: defaultMails(),
        alertRules: defaultAlertRules(),
        orders: [
          {
            id: 'ord-demo-e1',
            planCode: 'MONTHLY',
            planName: '月度研究会员',
            amountCny: 299,
            mode: 'DEV_SANDBOX',
            status: 'PAID_SANDBOX',
            createdAt: '2026-11-20 13:00',
          },
        ],
      }),
    ];

    const seededLedger: PointsLedgerEntry[] = [
      {
        id: 'pts-seed-1',
        userId: 'usr-demo-member',
        userDisplayName: '陈明 · 月度正式会员',
        delta: -50,
        balanceAfter: 320,
        category: 'DEEP_REPORT_UNLOCK',
        title: '永久解锁「Cursor」10 段深度拆解全文',
        idempotencyKey: 'unlock-deep-usr-demo-member-cursor',
        relatedId: 'cursor',
        createdAt: '2026-11-25 14:20',
      },
      {
        id: 'pts-seed-2',
        userId: 'usr-demo-member',
        userDisplayName: '陈明 · 月度正式会员',
        delta: 300,
        balanceAfter: 370,
        category: 'SUBSCRIPTION_BONUS',
        title: '开通「月度研究会员」赠送研究积分',
        idempotencyKey: 'sub-bonus-ord-demo-m1',
        relatedId: 'ord-demo-m1',
        createdAt: '2026-11-15 11:00',
      },
      {
        id: 'pts-seed-3',
        userId: 'usr-demo-investor',
        userDisplayName: '吴致远 · 科技基金 VP',
        delta: 150,
        balanceAfter: 950,
        category: 'VERIFICATION',
        title: '完成「投资人」实名职业认证奖励',
        idempotencyKey: 'verify-reward-usr-demo-investor',
        createdAt: '2026-11-10 14:30',
      },
      {
        id: 'pts-seed-4',
        userId: 'usr-demo-founder',
        userDisplayName: '沈浩 · 医疗 AI 创始人',
        delta: 150,
        balanceAfter: 460,
        category: 'VERIFICATION',
        title: '完成「创业者」实名职业认证奖励',
        idempotencyKey: 'verify-reward-usr-demo-founder',
        createdAt: '2026-11-12 15:00',
      },
    ];

    const seededVerifications: VerificationRequest[] = [
      {
        id: 'vreq-demo-expert-1',
        userId: 'usr-demo-expert',
        userDisplayName: '方圆 · 产业合规专家',
        userPhone: '13800001005',
        personaType: 'EXPERT',
        organization: '云盾出海合规顾问',
        title: '首席 AI 合规架构师',
        workEmail: 'fangyuan@cloudshield.example.com',
        proofUrl: 'https://cloudshield.example.com/experts/fangyuan',
        focusTracks: 'AI 安全合规、SOC2 / ISO 42001、出海企业底座',
        bio: '10 年跨境企业数据安全与合规审计经验，服务过 30+ 出海 SaaS 团队建立 Trust Center。',
        status: 'PENDING',
        submittedAt: stamp,
      },
      {
        id: 'vreq-demo-investor-0',
        userId: 'usr-demo-investor',
        userDisplayName: '吴致远 · 科技基金 VP',
        userPhone: '13800001003',
        personaType: 'INVESTOR',
        organization: '星辰前沿科技基金',
        title: '副总裁 (VP)',
        workEmail: 'wuzhiyuan@starventures.example.com',
        proofUrl: 'https://starventures.example.com/team/wu',
        focusTracks: 'AI 基础设施、开发者工具、企业 Agent',
        bio: '关注中美 AI Coding 与企业软件底层机会，主导过 6 个 A/B 轮项目尽调。',
        status: 'APPROVED',
        submittedAt: '2026-11-10 10:00',
        reviewedAt: '2026-11-10 14:30',
        reviewedBy: 'Inkstone 管理员',
        reviewNote: '基金官网团队页与工作邮箱核验一致。',
      },
    ];

    const seededTips: CompanyTipSubmission[] = [
      {
        id: 'tip-demo-1',
        userId: 'usr-demo-expert',
        userDisplayName: '方圆 · 产业合规专家',
        tipKind: 'NEW_COMPANY',
        companyName: 'Cerebras Systems',
        sourceUrl: 'https://www.cerebras.ai/inference',
        summary:
          '晶圆级 AI 推理芯片厂商 Cerebras 近期推出按 Token 计费的极速推理云 API（Llama 3.1/3.3 实测 2000+ tok/s），与 Groq、Together AI 形成直接竞争，建议纳入 AI 基础设施赛道拆解。',
        status: 'PENDING',
        rewardPoints: TIP_NEW_COMPANY_REWARD,
        createdAt: stamp,
      },
    ];

    this.state = {
      users: demoUsers,
      bbsThreads: seedBbsThreads(),
      dmThreads: demoUsers.flatMap((u) => seedDmThreads(u.id)),
      workflowRuns: [],
      annotations: seedAnnotations(),
      discussions: seedDiscussions(),
      commentAuditLogs: [],
      adminPermissionAuditLogs: [],
      companyBps: seedCompanyBps(),
      siteAgentRuns: [],
      pointsLedger: seededLedger,
      verificationRequests: seededVerifications,
      companyTips: seededTips,
      customRagReports: [],
      customProviders: [],
      ddReportRequests: [],
      memberSuggestions: [],
    };
    this.persist();
  }
}

export const authStore = new AuthAndCommunityStore();
