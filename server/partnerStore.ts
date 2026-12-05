import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  canTransitionOrderStage,
  isValidPartnerCategory,
  sanitizePlainText,
  validateAndSanitizePartnerProfile,
  validateClientOrderInput,
  validatePartnerOrderSyncInput,
  type AdminPartnerRecord,
  type PartnerCategory,
  type PartnerOpenApiSyncLog,
  type PartnerOrderStage,
  type PartnerProfileSnapshot,
  type PartnerProvisionMode,
  type PartnerReviewStatus,
  type PartnerServiceOrder,
  type PublicPartnerRecord,
} from '../src/lib/partnerEcosystem';

interface StoredPartnerRecord {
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
  publishedProfile: PartnerProfileSnapshot;
  reviewStatus: PartnerReviewStatus;
  draftProfile: PartnerProfileSnapshot | null;
  draftSubmittedAt: string | null;
  draftSubmittedBy: string | null;
  lastReviewNote: string | null;
  lastReviewedAt: string | null;
  lastReviewedBy: string | null;
  apiKeyPrefix: string | null;
  apiKeySalt: string | null;
  apiKeyHash: string | null;
  apiKeyActive: boolean;
  apiKeyLastUsedAt: string | null;
  baseCompletedOrders: number;
  avgResponseHours: number;
  satisfactionPct: number;
}

interface PartnerEcosystemState {
  version: number;
  partners: StoredPartnerRecord[];
  orders: PartnerServiceOrder[];
  syncLogs: PartnerOpenApiSyncLog[];
}

const DATA_FILE = path.resolve(process.cwd(), 'data', 'partner-ecosystem.json');

function nowIso(): string {
  return new Date().toISOString();
}

function hashApiKey(plaintext: string, salt: string): string {
  return crypto.scryptSync(plaintext, salt, 32).toString('hex');
}

function verifyApiKeyHash(plaintext: string, salt: string, expectedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(plaintext, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function buildInitialState(): PartnerEcosystemState {
  const seededAt = '2026-03-15T09:00:00.000Z';
  const partners: StoredPartnerRecord[] = [
    {
      id: 'partner-gov-zhangjiang',
      slug: 'zhangjiang-ai-hub',
      name: '张江模力社区 · 浦东硬科技招商专班',
      category: 'GOV_PARK',
      city: '上海 · 浦东张江',
      establishedYear: 2019,
      verifiedBadge: '政府园区直连认证',
      provisionMode: 'PARTNER_OPEN_API',
      apiSyncEnabled: true,
      publishedVersion: 3,
      publishedAt: seededAt,
      reviewStatus: 'APPROVED',
      draftProfile: null,
      draftSubmittedAt: null,
      draftSubmittedBy: null,
      lastReviewNote: '园区算力券与落地政策已核验上线',
      lastReviewedAt: seededAt,
      lastReviewedBy: '平台合规审核组',
      apiKeyPrefix: null,
      apiKeySalt: null,
      apiKeyHash: null,
      apiKeyActive: false,
      apiKeyLastUsedAt: null,
      baseCompletedOrders: 42,
      avgResponseHours: 4,
      satisfactionPct: 98,
      publishedProfile: {
        tagline: '大模型与具身智能总部落地一站式载体、算力券与国资引导基金专班',
        summary:
          '面向已完成天使轮至 C 轮的 AI 原生软件、具身智能及集成电路企业，提供免租研发载体、最高 500 万元算力补贴券、人才落户绿色通道及张江科创母基金跟投对接。',
        serviceRegions: ['上海浦东', '长三角一体化示范区'],
        serviceOfferings: [
          {
            id: 'off-zj-space',
            title: '研发总部免租载体与算力券直补',
            description: '提供 300-5000㎡ 精装研发办公及机器人测试场，叠加最高 30% 算力采购补贴。',
            deliverable: '定制化政策兑现测算表 + 载体选址红线图',
            typicalCycle: '2-4 周',
            feeModel: '园区免费对接（零中介费）',
          },
          {
            id: 'off-zj-fund',
            title: '地方引导基金与场景订单撮合',
            description: '直通张江科投、浦东创投及汽车/生物医药龙头央国企场景采购清单。',
            deliverable: '3-5 家国资基金闭门路演 + 场景 PoC 函件',
            typicalCycle: '4-8 周',
            feeModel: '政策性服务无前置费用',
          },
        ],
        serviceOutcomes: [
          {
            metricLabel: '平均落地签约周期',
            metricValue: '19 天',
            benchmarkNote: '快于常规园区审批流程 55%',
          },
          {
            metricLabel: '近 12 月兑现补贴',
            metricValue: '¥1.48 亿',
            benchmarkNote: '覆盖 37 家 AI 与机器人新锐企业',
          },
          {
            metricLabel: '配套融资撬动比',
            metricValue: '1 : 6.4',
            benchmarkNote: '政策落地后 6 个月内获机构追加投资比例',
          },
        ],
        processStages: [
          { step: 1, title: '落地需求画像与政策匹配', sla: 'T+1 工作日', description: '专班经理对接团队规模、算力与实验室要求，输出测算单' },
          { step: 2, title: '实地看场与基金/场景联合评审', sla: 'T+5 工作日', description: '安排张江核心载体考察及国资基金项目组面谈' },
          { step: 3, title: '一企一策协议签署与工商迁址', sla: 'T+15 工作日', description: '专人代办注册变更、人才落户配额及装修免租批复' },
          { step: 4, title: '算力券核销与年度政策兑现', sla: '持续履约', description: '按季度同步补贴拨付进度至 Starter Race 客户看板' },
        ],
        caseStudies: [
          {
            id: 'case-zj-1',
            title: '某具身智能灵巧手 A 轮企业华东研发中心落地',
            clientSector: '具身智能与机器人',
            challenge: '急需 1,800㎡ 挑高测试实验室与 200 卡 H800 算力补贴，且须 30 天内入驻。',
            execution: '专班 48 小时内匹配模力社区独栋载体并同步协调 300 万元算力券额度。',
            verifiedResult: '21 天完成入驻签约，首年综合研发成本降低 ¥460 万，并获地方国资跟投 ¥3,000 万。',
            year: '2025',
          },
        ],
        websiteUrl: 'https://www.zhangjiang.net',
        contactEmail: 'invest-desk@zhangjiang-hub.example.cn',
      },
    },
    {
      id: 'partner-gov-suzhou',
      slug: 'suzhou-sip-hardtech',
      name: '苏州工业园区 · 智能制造与产业化落地平台',
      category: 'GOV_PARK',
      city: '江苏 · 苏州工业园区',
      establishedYear: 2018,
      verifiedBadge: '国家级经开区直连',
      provisionMode: 'PLATFORM_CURATED',
      apiSyncEnabled: true,
      publishedVersion: 2,
      publishedAt: seededAt,
      reviewStatus: 'APPROVED',
      draftProfile: null,
      draftSubmittedAt: null,
      draftSubmittedBy: null,
      lastReviewNote: '平台代设首发档案并核验交付指标',
      lastReviewedAt: seededAt,
      lastReviewedBy: '平台合规审核组',
      apiKeyPrefix: null,
      apiKeySalt: null,
      apiKeyHash: null,
      apiKeyActive: false,
      apiKeyLastUsedAt: null,
      baseCompletedOrders: 29,
      avgResponseHours: 6,
      satisfactionPct: 97,
      publishedProfile: {
        tagline: '硬科技中试产线、低空/机器人量产供应链与金鸡湖领军人才补贴',
        summary:
          '聚焦半导体设备、工业机器人、商业航天与新能源硬件企业的中试及量产落地需求，提供高标准厂房、供应链配套名录与领军人才项目申报全流程辅导。',
        serviceRegions: ['苏州工业园区', '苏锡常硬科技制造带'],
        serviceOfferings: [
          {
            id: 'off-sz-pilot',
            title: '高标准中试厂房与精密供应链匹配',
            description: '对接洁净厂房、环评审批绿色通道及 200+ 本地精密加工核心供应商。',
            deliverable: '厂房落地方案 + 环评/安评时间表 + 供应链白名单',
            typicalCycle: '3-6 周',
            feeModel: '政府招商平台免费服务',
          },
        ],
        serviceOutcomes: [
          { metricLabel: '领军人才最高资助', metricValue: '¥500 万', benchmarkNote: '叠加安家补贴与贷款贴息' },
          { metricLabel: '中试投产提速', metricValue: '40%', benchmarkNote: '一站式环评与消防并联审批' },
        ],
        processStages: [
          { step: 1, title: '产线规格与环评预审', sla: 'T+2 工作日', description: '评估厂房承重、电力增容及排污指标' },
          { step: 2, title: '领军人才答辩辅导与选址', sla: 'T+10 工作日', description: '组织政策专家辅导申报材料并实地考察载体' },
          { step: 3, title: '投产交付与补贴申领', sla: 'T+25 工作日', description: '跟进装修验收、首台套补贴与供应链首单对接' },
        ],
        caseStudies: [
          {
            id: 'case-sz-1',
            title: '某固态激光雷达企业千平米无尘中试线落地',
            clientSector: '智能出行与传感器',
            challenge: '原有产线良率受限，需快速扩建万级洁净车间并获本地车规级 Tier-1 认证支持。',
            execution: '3 周内锁定现成洁净厂房并协助对接 2 家苏州本地汽车电子代工厂。',
            verifiedResult: '比原计划提前 45 天投产，获评园区重大领军项目资助 ¥300 万。',
            year: '2025',
          },
        ],
        websiteUrl: 'https://www.sipac.gov.cn',
        contactEmail: 'sip-hardtech@suzhou-park.example.cn',
      },
    },
    {
      id: 'partner-legal-junze',
      slug: 'junze-tech-law',
      name: '君泽科创律师事务所 · 投融资与 AI 合规部',
      category: 'LEGAL',
      city: '北京 / 上海 / 新加坡',
      establishedYear: 2015,
      verifiedBadge: '律协执业核验 · 头部科创律所',
      provisionMode: 'PARTNER_OPEN_API',
      apiSyncEnabled: true,
      publishedVersion: 4,
      publishedAt: seededAt,
      reviewStatus: 'APPROVED',
      draftProfile: null,
      draftSubmittedAt: null,
      draftSubmittedBy: null,
      lastReviewNote: '已通过合规资质核验与 API 联调',
      lastReviewedAt: seededAt,
      lastReviewedBy: '平台合规审核组',
      apiKeyPrefix: null,
      apiKeySalt: null,
      apiKeyHash: null,
      apiKeyActive: false,
      apiKeyLastUsedAt: null,
      baseCompletedOrders: 68,
      avgResponseHours: 3,
      satisfactionPct: 99,
      publishedProfile: {
        tagline: '跨境股权融资（VIE/新加坡架构）、大模型备案与硬科技专利 FTO 专家',
        summary:
          '深度服务前沿 AI、出海 SaaS 与硬科技创业公司，覆盖美元/人民币双币种融资交割、ESOP 期权池设计、生成式 AI 算法备案与欧美数据合规（GDPR/SOC2）。',
        serviceRegions: ['北京', '上海', '深圳', '新加坡', '美国加州'],
        serviceOfferings: [
          {
            id: 'off-law-fund',
            title: '天使轮至 C 轮融资交割全套法律服务',
            description: 'TS 商业条款博弈、SPA/SHA/章程起草修订、尽调回复与先决条件（CP）闭环。',
            deliverable: '中英文全套交割文件包 + 股东权利风险矩阵',
            typicalCycle: '2-5 周',
            feeModel: '固定封顶费率（¥8万-28万）',
          },
          {
            id: 'off-law-ai',
            title: 'AI 出海数据合规与开源协议风险审计',
            description: '覆盖训练语料版权合规、新加坡/特拉华双架构搭建、GDPR 与开源许可证清理。',
            deliverable: '跨境合规法律意见书 + 开源组件清理清单',
            typicalCycle: '2-3 周',
            feeModel: '模块化项目制',
          },
        ],
        serviceOutcomes: [
          { metricLabel: '融资协议平均交割周期', metricValue: '18 天', benchmarkNote: '行业平均为 32 天' },
          { metricLabel: '累计护航融资金额', metricValue: '$14.2 亿', benchmarkNote: '过去 36 个月完成 94 笔硬科技交割' },
          { metricLabel: '条款争议化解率', metricValue: '98.5%', benchmarkNote: '有效保护创始人控制权与回购触发边界' },
        ],
        processStages: [
          { step: 1, title: '冲突检索与 TS 核心条款预审', sla: 'T+12 小时', description: '标注反稀释、回购与一票否决权红线' },
          { step: 2, title: '交易文件起草与投资人律所谈判', sla: 'T+7 工作日', description: '主导两轮 Redline 修订并输出创始人决策简报' },
          { step: 3, title: '交割先决条件核验与签字放款', sla: 'T+15 工作日', description: '协同银行、工商与境外注册代理完成资金交割' },
        ],
        caseStudies: [
          {
            id: 'case-law-1',
            title: '某 AI 代码生成工具 A 轮 2,800 万美元新加坡架构交割',
            clientSector: 'AI 编程与开发工具',
            challenge: '同时引入硅谷美元基金与香港家族办公室，涉及中美开源许可与 IP 归属梳理。',
            execution: '14 天完成新加坡顶层持股重组、IP 跨境授权协议与三方 SPA 谈判。',
            verifiedResult: '零延误完成 2,800 万美元到账，成功为创始团队保留董事会多数席位。',
            year: '2025',
          },
        ],
        websiteUrl: 'https://www.junzelaw.example.com',
        contactEmail: 'vc-desk@junzelaw.example.com',
      },
    },
    {
      id: 'partner-audit-zhitong',
      slug: 'zhitong-tech-audit',
      name: '致同科创审计与跨境财税咨询部',
      category: 'AUDIT',
      city: '上海 / 深圳 / 香港',
      establishedYear: 2012,
      verifiedBadge: '注册会计师事务所核验',
      provisionMode: 'PARTNER_OPEN_API',
      apiSyncEnabled: true,
      publishedVersion: 2,
      publishedAt: seededAt,
      reviewStatus: 'APPROVED',
      draftProfile: null,
      draftSubmittedAt: null,
      draftSubmittedBy: null,
      lastReviewNote: '事务所执业资质与脱敏案例已通过审批',
      lastReviewedAt: seededAt,
      lastReviewedBy: '平台合规审核组',
      apiKeyPrefix: null,
      apiKeySalt: null,
      apiKeyHash: null,
      apiKeyActive: false,
      apiKeyLastUsedAt: null,
      baseCompletedOrders: 51,
      avgResponseHours: 5,
      satisfactionPct: 97,
      publishedProfile: {
        tagline: 'SaaS/ARR 收入准则规范、融资财务尽调（FDD）与跨境税筹审计',
        summary:
          '专注高成长科技企业财务规范化，擅长解决软件订阅收入确认、GPU 算力折旧摊销、研发费用加计扣除及新加坡/香港/美国主体合并报表审计。',
        serviceRegions: ['上海', '深圳', '北京', '香港', '新加坡'],
        serviceOfferings: [
          {
            id: 'off-aud-fdd',
            title: 'B/C 轮融资前财务体检与模拟 FDD',
            description: '提前按四大会计师标准梳理 ARR/NDR 口径、毛利率与关联交易，消除投资人尽调障碍。',
            deliverable: '管理层财务体检报告 + 标准化 Databook',
            typicalCycle: '2-3 周',
            feeModel: '固定项目制（¥6万-18万）',
          },
          {
            id: 'off-aud-tax',
            title: '研发加计扣除与出海多主体税筹',
            description: '设计境内研发主体与海外收款主体的转让定价合规方案，降低综合税负。',
            deliverable: '跨境税务架构蓝图 + 年度审计底稿',
            typicalCycle: '3-4 周',
            feeModel: '年度顾问 + 专项交付',
          },
        ],
        serviceOutcomes: [
          { metricLabel: '尽调一次通过率', metricValue: '96%', benchmarkNote: '减少投资人 FDD 补料轮次 60%' },
          { metricLabel: '平均合规节税比例', metricValue: '18%-27%', benchmarkNote: '研发加计扣除与软件即征即退落地' },
        ],
        processStages: [
          { step: 1, title: '账套导入与收入/成本口径初诊', sla: 'T+2 工作日', description: '识别历史凭证瑕疵与收入跨期风险' },
          { step: 2, title: '合并底稿重建与税务测算', sla: 'T+10 工作日', description: '生成投资人级财务模型与调整分录建议' },
          { step: 3, title: '出具正式审计/体检报告', sla: 'T+15 工作日', description: '配合创始人向投资机构财务团队做闭门答疑' },
        ],
        caseStudies: [
          {
            id: 'case-aud-1',
            title: '某海外 AI 视频 SaaS 企业 B 轮前多币种合并审计',
            clientSector: '多模态生成式 AI',
            challenge: 'Stripe 全球订阅流水与境内研发成本分离，缺乏符合 IFRS 标准的 ARR 确认模型。',
            execution: '16 天内完成 18 个月流水对账、递延收入重述与转让定价文档补齐。',
            verifiedResult: '顺利通过顶级美元基金 FDD，估值未受任何财务折价影响。',
            year: '2025',
          },
        ],
        websiteUrl: 'https://www.zhitong-audit.example.com',
        contactEmail: 'tech-audit@zhitong.example.com',
      },
    },
    {
      id: 'partner-fa-qiming',
      slug: 'qiming-hardtech-fa',
      name: '启明远见 · 硬科技精品投行 (FA)',
      category: 'FA',
      city: '北京 / 上海 / 硅谷',
      establishedYear: 2017,
      verifiedBadge: '核心融资顾问认证',
      provisionMode: 'PARTNER_OPEN_API',
      apiSyncEnabled: true,
      publishedVersion: 3,
      publishedAt: seededAt,
      reviewStatus: 'APPROVED',
      draftProfile: null,
      draftSubmittedAt: null,
      draftSubmittedBy: null,
      lastReviewNote: '历史交割战绩经抽样核验上线',
      lastReviewedAt: seededAt,
      lastReviewedBy: '平台合规审核组',
      apiKeyPrefix: null,
      apiKeySalt: null,
      apiKeyHash: null,
      apiKeyActive: false,
      apiKeyLastUsedAt: null,
      baseCompletedOrders: 34,
      avgResponseHours: 4,
      satisfactionPct: 96,
      publishedProfile: {
        tagline: '聚焦 AI Infra、具身智能与工业软件 Pre-A 至 C 轮独家财务顾问',
        summary:
          '深度覆盖 350+ 头部美元基金、人民币一线 VC、产业战投（CVC）与地方国资母基金，帮助硬科技创始人提炼商业故事、搭建可验证财务模型并高效推进 TS 竞价闭环。',
        serviceRegions: ['北京', '上海', '深圳', '香港', '硅谷'],
        serviceOfferings: [
          {
            id: 'off-fa-round',
            title: '独家股权融资全流程操盘（Pre-A 至 C 轮）',
            description: '对标全球前沿标的提炼核心投资逻辑，定制 BP 与 3 年财务模型，精准推送核心决策合伙人。',
            deliverable: '投资人级 Equity Story + 财务模型 + 40+ 精准机构路演漏斗',
            typicalCycle: '8-14 周',
            feeModel: '按成功交割收取阶梯佣金（无高额前置）',
          },
          {
            id: 'off-fa-ma',
            title: '产业并购与战略投资撮合',
            description: '针对垂直赛道头部团队，对接上市公司与大厂战略投资部开展控股或战略入股谈判。',
            deliverable: '潜在买方清单 + 估值对标分析 + 交易结构设计',
            typicalCycle: '10-16 周',
            feeModel: '成功费为主',
          },
        ],
        serviceOutcomes: [
          { metricLabel: '近 24 月平均交割金额', metricValue: '$2,150 万', benchmarkNote: '覆盖 26 笔 AI 与硬科技融资' },
          { metricLabel: '首份 TS 获取中位周期', metricValue: '38 天', benchmarkNote: '精准匹配 15-25 家高意向机构' },
        ],
        processStages: [
          { step: 1, title: '商业模式拆解与融资材料重构', sla: 'T+7 工作日', description: '打磨对标估值逻辑、单客经济模型与路演 Q&A' },
          { step: 2, title: '定向机构触达与密集路演管理', sla: 'T+30 工作日', description: '每周同步机构反馈漏斗至客户 SaaS 进度面板' },
          { step: 3, title: '多方 TS 竞价与交割收口', sla: 'T+60 工作日', description: '协助比选领投方与跟投阵容，协同律所完成打款' },
        ],
        caseStudies: [
          {
            id: 'case-fa-1',
            title: '某 AI 推理加速芯片公司 A+ 轮 ¥2.4 亿超募交割',
            clientSector: 'AI 芯片与算力基础设施',
            challenge: '行业同质化叙事严重，原有 BP 难以量化单位 Token 成本优势。',
            execution: '基于真实客户实测数据重构 TCO 模型，6 周内安排 34 场一线机构合伙人面谈。',
            verifiedResult: '收获 3 份领投 TS，最终超募 40% 完成 ¥2.4 亿交割，投后估值提升 2.3 倍。',
            year: '2025',
          },
        ],
        websiteUrl: 'https://www.qiming-fa.example.com',
        contactEmail: 'mandate@qiming-fa.example.com',
      },
    },
    {
      id: 'partner-hr-maizhi',
      slug: 'maizhi-deeptech-talent',
      name: '脉智高管寻访 · AI 与硬科技核心招聘顾问',
      category: 'RECRUITING',
      city: '北京 / 上海 / 湾区',
      establishedYear: 2020,
      verifiedBadge: '硬科技猎聘严选认证',
      provisionMode: 'PARTNER_OPEN_API',
      apiSyncEnabled: true,
      publishedVersion: 2,
      publishedAt: seededAt,
      reviewStatus: 'APPROVED',
      draftProfile: null,
      draftSubmittedAt: null,
      draftSubmittedBy: null,
      lastReviewNote: '人才交付周期与到岗留存率已核验',
      lastReviewedAt: seededAt,
      lastReviewedBy: '平台合规审核组',
      apiKeyPrefix: null,
      apiKeySalt: null,
      apiKeyHash: null,
      apiKeyActive: false,
      apiKeyLastUsedAt: null,
      baseCompletedOrders: 57,
      avgResponseHours: 3,
      satisfactionPct: 98,
      publishedProfile: {
        tagline: '大模型算法负责人、具身智能控制专家及海外华人 CTO/VP 精准寻访',
        summary:
          '自建 12 万+ 全球 AI 顶会作者（NeurIPS/ICML/CVPR/ICRA）与大厂核心技术骨干图谱，支持关键高管定向挖猎、研发团队整建制搭建及股权薪酬包对标设计。',
        serviceRegions: ['北京', '上海', '深圳', '杭州', '美国湾区'],
        serviceOfferings: [
          {
            id: 'off-hr-cxo',
            title: '首席科学家 / CTO / 商业化 VP 定向寻访',
            description: '基于目标技术栈与论文/开源贡献图谱直接触达被动候选人，附带深度技术背调。',
            deliverable: '目标人才 Mapping 图谱 + 5-8 份精准 Shortlist',
            typicalCycle: '3-6 周',
            feeModel: '按年薪比例（入职保用期 3-6 个月）',
          },
          {
            id: 'off-hr-team',
            title: '新融资团队 30 天研发编制冲刺（RPO）',
            description: '融资到账后快速补齐 5-15 名推理引擎、强化学习或嵌入式核心工程师。',
            deliverable: '驻场顾问周报 + 候选人漏斗实时同步',
            typicalCycle: '4-8 周',
            feeModel: '打包 RPO 月费 + 到岗激励',
          },
        ],
        serviceOutcomes: [
          { metricLabel: '首批推荐响应速度', metricValue: '72 小时', benchmarkNote: '平均前 5 位推荐即产生 2+ 终面' },
          { metricLabel: '核心岗位一年留存率', metricValue: '93.5%', benchmarkNote: '含薪酬期权包对标与入职融入辅导' },
        ],
        processStages: [
          { step: 1, title: '岗位画像校准与目标公司 Mapping', sla: 'T+2 工作日', description: '与创始人对齐技术栈、文化契合度与薪酬带宽' },
          { step: 2, title: '精准寻访、面试协调与进度同步', sla: 'T+7 工作日', description: '候选人面试反馈与阶段进展实时回传至网站看板' },
          { step: 3, title: '背调谈薪与 Offer 保驾护航', sla: 'T+25 工作日', description: '完成 360° 背调、竞业风险评估与入职跟进' },
        ],
        caseStudies: [
          {
            id: 'case-hr-1',
            title: '某头部大模型推理引擎初创企业 28 天到岗核心研发 VP',
            clientSector: 'AI 推理基础设施',
            challenge: '需兼具 CUDA 底层优化经验与 50 人团队管理背景，且须具备硅谷大厂履历。',
            execution: '定向梳理 64 位目标架构师，10 天内推动 4 位进入创始人终面。',
            verifiedResult: '28 天完成录用签约，候选人入职首季度将推理吞吐提升 2.1 倍。',
            year: '2025',
          },
        ],
        websiteUrl: 'https://www.maizhi-talent.example.com',
        contactEmail: 'search@maizhi-talent.example.com',
      },
    },
  ];

  const orders: PartnerServiceOrder[] = [
    {
      id: 'ord-seed-01',
      trackingCode: 'SR-ECO-260301',
      partnerId: 'partner-legal-junze',
      partnerSlug: 'junze-tech-law',
      partnerName: '君泽科创律师事务所 · 投融资与 AI 合规部',
      partnerCategory: 'LEGAL',
      offeringId: 'off-law-fund',
      offeringTitle: '天使轮至 C 轮融资交割全套法律服务',
      clientName: '陈明轩',
      clientCompany: '灵核算力科技',
      clientContact: 'chen@linghe-ai.example.com',
      budgetRange: '15-25 万 RMB',
      requirementBrief: '预计 45 天内完成 A 轮 1,500 万美元融资交割，需同步完成新加坡架构与核心专利权属清理。',
      stage: 'IN_PROGRESS',
      progressPct: 68,
      externalRefId: 'JZ-2026-0419',
      latestMilestoneTitle: '已完成 SPA/SHA 第二轮 Redline 谈判',
      createdAt: '2026-03-20T08:30:00.000Z',
      updatedAt: '2026-03-28T11:15:00.000Z',
      timeline: [
        {
          id: 'evt-seed-1',
          at: '2026-03-20T08:30:00.000Z',
          actor: 'CLIENT',
          actorName: '陈明轩（灵核算力科技）',
          stage: 'SUBMITTED',
          progressPct: 10,
          title: '客户提交服务需求',
          detail: '通过 Starter Race 产业生态平台发起 A 轮交割法律顾问需求。',
        },
        {
          id: 'evt-seed-2',
          at: '2026-03-20T12:00:00.000Z',
          actor: 'PARTNER_API',
          actorName: '君泽科创律师事务所（Open API 同步）',
          stage: 'ACCEPTED',
          progressPct: 30,
          title: '律所已受理并完成利益冲突检索',
          detail: '已指派跨境投融资合伙人带队，完成 TS 核心条款风险标红。',
          deliverableNote: 'TS-Risk-Memo-v1.pdf',
        },
        {
          id: 'evt-seed-3',
          at: '2026-03-28T11:15:00.000Z',
          actor: 'PARTNER_API',
          actorName: '君泽科创律师事务所（Open API 同步）',
          stage: 'IN_PROGRESS',
          progressPct: 68,
          title: '已完成 SPA/SHA 第二轮 Redline 谈判',
          detail: '领投方律所已接受创始人回购豁免条款，进入交割先决条件清单核验阶段。',
          deliverableNote: 'SPA-Redline-Round2.docx',
        },
      ],
    },
    {
      id: 'ord-seed-02',
      trackingCode: 'SR-ECO-260302',
      partnerId: 'partner-gov-zhangjiang',
      partnerSlug: 'zhangjiang-ai-hub',
      partnerName: '张江模力社区 · 浦东硬科技招商专班',
      partnerCategory: 'GOV_PARK',
      offeringId: 'off-zj-space',
      offeringTitle: '研发总部免租载体与算力券直补',
      clientName: '周婉宁',
      clientCompany: '星途具身机器人',
      clientContact: 'zhou@xingtu-bot.example.com',
      budgetRange: '免租载体 + 300万算力券',
      requirementBrief: '拟在上海浦东落地华东研发与测试中心，需 1,200㎡ 挑高空间及本地算力补贴政策测算。',
      stage: 'DELIVERED',
      progressPct: 90,
      externalRefId: 'ZJ-INV-2026-108',
      latestMilestoneTitle: '已交付《一企一策政策测算包》并锁定两处备选独栋载体',
      createdAt: '2026-03-18T06:20:00.000Z',
      updatedAt: '2026-03-27T09:40:00.000Z',
      timeline: [
        {
          id: 'evt-seed-4',
          at: '2026-03-18T06:20:00.000Z',
          actor: 'CLIENT',
          actorName: '周婉宁（星途具身机器人）',
          stage: 'SUBMITTED',
          progressPct: 10,
          title: '客户提交落地选址需求',
          detail: '申请模力社区研发载体与算力补贴测算。',
        },
        {
          id: 'evt-seed-5',
          at: '2026-03-27T09:40:00.000Z',
          actor: 'PARTNER_API',
          actorName: '张江模力社区（Open API 同步）',
          stage: 'DELIVERED',
          progressPct: 90,
          title: '已交付《一企一策政策测算包》并锁定两处备选独栋载体',
          detail: '含首年免租审批路径与 280 万元算力券预审额度，待客户确认最终签约楼宇。',
          deliverableNote: 'Zhangjiang-Policy-Package-2026.pdf',
        },
      ],
    },
  ];

  const syncLogs: PartnerOpenApiSyncLog[] = [
    {
      id: 'log-seed-1',
      at: '2026-03-28T11:15:00.000Z',
      partnerId: 'partner-legal-junze',
      partnerName: '君泽科创律师事务所 · 投融资与 AI 合规部',
      endpoint: 'POST /api/open/v1/partners/me/orders/ord-seed-01/sync',
      action: 'ORDER_PROGRESS_SYNC',
      summary: '同步订单 SR-ECO-260301 至 IN_PROGRESS (68%)：已完成 SPA/SHA 第二轮 Redline 谈判',
    },
  ];

  return {
    version: 1,
    partners,
    orders,
    syncLogs,
  };
}

class PartnerEcosystemStore {
  private state: PartnerEcosystemState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): PartnerEcosystemState {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) as PartnerEcosystemState;
        if (parsed && Array.isArray(parsed.partners) && Array.isArray(parsed.orders)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
    const fresh = buildInitialState();
    this.saveState(fresh);
    return fresh;
  }

  private saveState(nextState: PartnerEcosystemState = this.state): void {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(nextState, null, 2), 'utf-8');
  }

  private pushSyncLog(entry: Omit<PartnerOpenApiSyncLog, 'id' | 'at'>): void {
    this.state.syncLogs.unshift({
      id: `plog-${crypto.randomBytes(5).toString('hex')}`,
      at: nowIso(),
      ...entry,
    });
    if (this.state.syncLogs.length > 200) {
      this.state.syncLogs = this.state.syncLogs.slice(0, 200);
    }
  }

  private toPublicPartner(p: StoredPartnerRecord): PublicPartnerRecord {
    const partnerOrders = this.state.orders.filter((o) => o.partnerId === p.id);
    const completedExtra = partnerOrders.filter((o) => o.stage === 'COMPLETED').length;
    const activeOrders = partnerOrders.filter((o) => o.stage !== 'COMPLETED').length;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      city: p.city,
      establishedYear: p.establishedYear,
      verifiedBadge: p.verifiedBadge,
      provisionMode: p.provisionMode,
      apiSyncEnabled: p.apiSyncEnabled,
      publishedVersion: p.publishedVersion,
      publishedAt: p.publishedAt,
      profile: p.publishedProfile,
      stats: {
        completedOrders: p.baseCompletedOrders + completedExtra,
        activeOrders,
        avgResponseHours: p.avgResponseHours,
        satisfactionPct: p.satisfactionPct,
      },
    };
  }

  private toAdminPartner(p: StoredPartnerRecord): AdminPartnerRecord {
    return {
      ...this.toPublicPartner(p),
      reviewStatus: p.reviewStatus,
      draftProfile: p.draftProfile,
      draftSubmittedAt: p.draftSubmittedAt,
      draftSubmittedBy: p.draftSubmittedBy,
      lastReviewNote: p.lastReviewNote,
      lastReviewedAt: p.lastReviewedAt,
      lastReviewedBy: p.lastReviewedBy,
      apiKeyPrefix: p.apiKeyPrefix,
      apiKeyActive: p.apiKeyActive,
      apiKeyLastUsedAt: p.apiKeyLastUsedAt,
    };
  }

  listPublicPartners(category?: string, query?: string): PublicPartnerRecord[] {
    const q = (query || '').trim().toLowerCase();
    return this.state.partners
      .filter((p) => {
        if (category && category !== 'ALL' && p.category !== category) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.city.toLowerCase().includes(q) ||
          p.publishedProfile.tagline.toLowerCase().includes(q) ||
          p.publishedProfile.summary.toLowerCase().includes(q) ||
          p.publishedProfile.serviceOfferings.some((o) => o.title.toLowerCase().includes(q))
        );
      })
      .map((p) => this.toPublicPartner(p));
  }

  getPublicPartnerById(idOrSlug: string): PublicPartnerRecord | null {
    const found = this.state.partners.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    return found ? this.toPublicPartner(found) : null;
  }

  getAdminOverview(): {
    partners: AdminPartnerRecord[];
    orders: PartnerServiceOrder[];
    syncLogs: PartnerOpenApiSyncLog[];
    summary: {
      totalPartners: number;
      pendingReviews: number;
      activeApiKeys: number;
      activeOrders: number;
      totalOrders: number;
    };
  } {
    const partners = this.state.partners.map((p) => this.toAdminPartner(p));
    return {
      partners,
      orders: this.state.orders,
      syncLogs: this.state.syncLogs.slice(0, 60),
      summary: {
        totalPartners: partners.length,
        pendingReviews: partners.filter((p) => p.reviewStatus === 'PENDING_REVIEW').length,
        activeApiKeys: partners.filter((p) => p.apiKeyActive).length,
        activeOrders: this.state.orders.filter((o) => o.stage !== 'COMPLETED').length,
        totalOrders: this.state.orders.length,
      },
    };
  }

  authenticatePartnerApiKey(rawKey: string): StoredPartnerRecord | null {
    const trimmed = rawKey.trim();
    if (!trimmed.startsWith('srp_live_') || trimmed.length < 24 || trimmed.length > 128) {
      return null;
    }
    for (const p of this.state.partners) {
      if (!p.apiKeyActive || !p.apiKeySalt || !p.apiKeyHash) continue;
      if (verifyApiKeyHash(trimmed, p.apiKeySalt, p.apiKeyHash)) {
        p.apiKeyLastUsedAt = nowIso();
        this.saveState();
        return p;
      }
    }
    return null;
  }

  getPartnerSelfForApi(partnerId: string): AdminPartnerRecord | null {
    const found = this.state.partners.find((p) => p.id === partnerId);
    return found ? this.toAdminPartner(found) : null;
  }

  issueApiKey(
    partnerId: string,
    adminName: string,
  ): { ok: true; apiKey: string; apiKeyPrefix: string; partner: AdminPartnerRecord } | { ok: false; error: string } {
    const partner = this.state.partners.find((p) => p.id === partnerId);
    if (!partner) {
      return { ok: false, error: '未找到目标第三方服务商' };
    }
    const token = crypto.randomBytes(24).toString('hex');
    const apiKey = `srp_live_${token}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashApiKey(apiKey, salt);

    partner.apiKeySalt = salt;
    partner.apiKeyHash = hash;
    partner.apiKeyPrefix = `${apiKey.slice(0, 14)}••••${apiKey.slice(-4)}`;
    partner.apiKeyActive = true;
    partner.apiSyncEnabled = true;

    this.pushSyncLog({
      partnerId: partner.id,
      partnerName: partner.name,
      endpoint: `POST /api/admin/partners/${partner.id}/api-key`,
      action: 'KEY_ISSUED',
      summary: `${adminName} 签发/轮换了新的 Open API 密钥（${partner.apiKeyPrefix}）`,
    });
    this.saveState();
    return {
      ok: true,
      apiKey,
      apiKeyPrefix: partner.apiKeyPrefix,
      partner: this.toAdminPartner(partner),
    };
  }

  revokeApiKey(
    partnerId: string,
    adminName: string,
  ): { ok: true; partner: AdminPartnerRecord } | { ok: false; error: string } {
    const partner = this.state.partners.find((p) => p.id === partnerId);
    if (!partner) {
      return { ok: false, error: '未找到目标第三方服务商' };
    }
    partner.apiKeyActive = false;
    partner.apiKeyHash = null;
    partner.apiKeySalt = null;
    partner.apiKeyPrefix = null;

    this.pushSyncLog({
      partnerId: partner.id,
      partnerName: partner.name,
      endpoint: `DELETE /api/admin/partners/${partner.id}/api-key`,
      action: 'KEY_REVOKED',
      summary: `${adminName} 已吊销该服务商的 Open API 访问密钥`,
    });
    this.saveState();
    return { ok: true, partner: this.toAdminPartner(partner) };
  }

  /**
   * Third-party Open API push: strictly staged into `draftProfile` with `PENDING_REVIEW`.
   * Live `publishedProfile` is NEVER mutated until an Admin explicitly approves.
   */
  submitPartnerDraftViaApi(
    partnerId: string,
    rawProfile: unknown,
  ): { ok: true; partner: AdminPartnerRecord } | { ok: false; error: string } {
    const partner = this.state.partners.find((p) => p.id === partnerId);
    if (!partner) {
      return { ok: false, error: '服务商档案不存在' };
    }
    const validated = validateAndSanitizePartnerProfile(rawProfile);
    if (!validated.ok) {
      return { ok: false, error: validated.error };
    }
    partner.draftProfile = validated.profile;
    partner.reviewStatus = 'PENDING_REVIEW';
    partner.draftSubmittedAt = nowIso();
    partner.draftSubmittedBy = `${partner.name} (Open API v1)`;
    partner.provisionMode = 'PARTNER_OPEN_API';

    this.pushSyncLog({
      partnerId: partner.id,
      partnerName: partner.name,
      endpoint: 'PUT /api/open/v1/partners/me/profile',
      action: 'PROFILE_DRAFT_PUSH',
      summary: `提交了新版本服务内容/效果/流程/案例草稿（${validated.profile.serviceOfferings.length} 项服务 · ${validated.profile.caseStudies.length} 项案例），进入待审批隔离区`,
    });
    this.saveState();
    return { ok: true, partner: this.toAdminPartner(partner) };
  }

  reviewPartnerDraft(
    partnerId: string,
    decision: 'APPROVE' | 'REJECT',
    adminName: string,
    reviewNote?: string,
  ): { ok: true; partner: AdminPartnerRecord } | { ok: false; error: string } {
    const partner = this.state.partners.find((p) => p.id === partnerId);
    if (!partner) {
      return { ok: false, error: '未找到目标第三方服务商' };
    }
    if (!partner.draftProfile) {
      return { ok: false, error: '该服务商当前没有待审批的草稿版本' };
    }
    const cleanNote = sanitizePlainText(reviewNote || '', 240);
    const ts = nowIso();

    if (decision === 'APPROVE') {
      partner.publishedProfile = partner.draftProfile;
      partner.publishedVersion += 1;
      partner.publishedAt = ts;
      partner.draftProfile = null;
      partner.draftSubmittedAt = null;
      partner.draftSubmittedBy = null;
      partner.reviewStatus = 'APPROVED';
      partner.lastReviewedAt = ts;
      partner.lastReviewedBy = adminName;
      partner.lastReviewNote = cleanNote || '审核通过，已发布至产业生态服务网站';

      this.pushSyncLog({
        partnerId: partner.id,
        partnerName: partner.name,
        endpoint: `POST /api/admin/partners/${partner.id}/review`,
        action: 'DRAFT_APPROVED',
        summary: `${adminName} 审批通过并发布 v${partner.publishedVersion} 正式档案`,
      });
    } else {
      partner.reviewStatus = 'REJECTED';
      partner.lastReviewedAt = ts;
      partner.lastReviewedBy = adminName;
      partner.lastReviewNote = cleanNote || '内容未满足审核标准，请修订后重新通过 API 提报';

      this.pushSyncLog({
        partnerId: partner.id,
        partnerName: partner.name,
        endpoint: `POST /api/admin/partners/${partner.id}/review`,
        action: 'DRAFT_REJECTED',
        summary: `${adminName} 驳回了待审草稿（线上旧版本保持不受影响）：${partner.lastReviewNote}`,
      });
    }

    this.saveState();
    return { ok: true, partner: this.toAdminPartner(partner) };
  }

  /**
   * Platform-curated partner creation ("平台代设").
   */
  createCuratedPartnerByAdmin(
    raw: Record<string, unknown>,
    adminName: string,
  ): { ok: true; partner: AdminPartnerRecord } | { ok: false; error: string } {
    const name = sanitizePlainText(raw.name, 80);
    if (name.length < 3) {
      return { ok: false, error: '机构名称至少需要 3 个字' };
    }
    const category = raw.category;
    if (!isValidPartnerCategory(category)) {
      return { ok: false, error: '请选择有效的服务商垂直分类' };
    }
    const city = sanitizePlainText(raw.city, 48) || '北京 / 上海';
    const verifiedBadge = sanitizePlainText(raw.verifiedBadge, 40) || '平台代设严选';
    const establishedYearRaw = Number(raw.establishedYear || 2020);
    const establishedYear =
      Number.isFinite(establishedYearRaw) && establishedYearRaw >= 1980 && establishedYearRaw <= 2026
        ? Math.round(establishedYearRaw)
        : 2020;

    const validated = validateAndSanitizePartnerProfile(raw.profile);
    if (!validated.ok) {
      return { ok: false, error: validated.error };
    }

    const baseSlug =
      sanitizePlainText(raw.slug, 48)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '') || `partner-${crypto.randomBytes(3).toString('hex')}`;
    const uniqueSlug = this.state.partners.some((p) => p.slug === baseSlug)
      ? `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`
      : baseSlug;

    const ts = nowIso();
    const record: StoredPartnerRecord = {
      id: `partner-${category.toLowerCase()}-${crypto.randomBytes(4).toString('hex')}`,
      slug: uniqueSlug,
      name,
      category,
      city,
      establishedYear,
      verifiedBadge,
      provisionMode: 'PLATFORM_CURATED',
      apiSyncEnabled: true,
      publishedVersion: 1,
      publishedAt: ts,
      publishedProfile: validated.profile,
      reviewStatus: 'APPROVED',
      draftProfile: null,
      draftSubmittedAt: null,
      draftSubmittedBy: null,
      lastReviewNote: `${adminName} 平台代设上线`,
      lastReviewedAt: ts,
      lastReviewedBy: adminName,
      apiKeyPrefix: null,
      apiKeySalt: null,
      apiKeyHash: null,
      apiKeyActive: false,
      apiKeyLastUsedAt: null,
      baseCompletedOrders: 0,
      avgResponseHours: 6,
      satisfactionPct: 100,
    };

    this.state.partners.unshift(record);
    this.saveState();
    return { ok: true, partner: this.toAdminPartner(record) };
  }

  createClientOrder(
    raw: unknown,
    clientUserId?: string,
  ): { ok: true; order: PartnerServiceOrder } | { ok: false; error: string } {
    const validated = validateClientOrderInput(raw);
    if (!validated.ok) {
      return { ok: false, error: validated.error };
    }
    const partner = this.state.partners.find(
      (p) => p.id === validated.data.partnerId || p.slug === validated.data.partnerId,
    );
    if (!partner) {
      return { ok: false, error: '未找到指定的第三方服务商' };
    }
    const offering = validated.data.offeringId
      ? partner.publishedProfile.serviceOfferings.find((o) => o.id === validated.data.offeringId)
      : partner.publishedProfile.serviceOfferings[0];

    const ts = nowIso();
    const codeSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const order: PartnerServiceOrder = {
      id: `ord-${crypto.randomBytes(5).toString('hex')}`,
      trackingCode: `SR-ECO-${codeSuffix}`,
      partnerId: partner.id,
      partnerSlug: partner.slug,
      partnerName: partner.name,
      partnerCategory: partner.category,
      offeringId: offering?.id,
      offeringTitle: offering?.title || '定制化机构服务',
      clientUserId,
      clientName: validated.data.clientName,
      clientCompany: validated.data.clientCompany,
      clientContact: validated.data.clientContact,
      budgetRange: validated.data.budgetRange,
      requirementBrief: validated.data.requirementBrief,
      stage: 'SUBMITTED',
      progressPct: 10,
      latestMilestoneTitle: '需求已建单并推送至服务商受理队列',
      createdAt: ts,
      updatedAt: ts,
      timeline: [
        {
          id: `evt-${crypto.randomBytes(4).toString('hex')}`,
          at: ts,
          actor: 'CLIENT',
          actorName: `${validated.data.clientName}（${validated.data.clientCompany}）`,
          stage: 'SUBMITTED',
          progressPct: 10,
          title: '客户提交服务需求',
          detail: validated.data.requirementBrief,
        },
      ],
    };

    this.state.orders.unshift(order);
    this.saveState();
    return { ok: true, order };
  }

  listClientOrders(options: { userId?: string; trackingCode?: string }): PartnerServiceOrder[] {
    const code = (options.trackingCode || '').trim().toUpperCase();
    if (code) {
      return this.state.orders.filter((o) => o.trackingCode.toUpperCase() === code);
    }
    if (options.userId) {
      const owned = this.state.orders.filter((o) => o.clientUserId === options.userId);
      if (owned.length > 0) return owned;
    }
    // Public showcase: return anonymized recent live progress samples + client orders without exposing private contact details
    return this.state.orders.slice(0, 12).map((o) => ({
      ...o,
      clientContact:
        options.userId && o.clientUserId === options.userId ? o.clientContact : '已加密脱敏',
    }));
  }

  listOrdersForPartner(partnerId: string): PartnerServiceOrder[] {
    return this.state.orders.filter((o) => o.partnerId === partnerId);
  }

  syncOrderProgressViaPartnerApi(
    partnerId: string,
    orderIdOrCode: string,
    rawSync: unknown,
  ): { ok: true; order: PartnerServiceOrder } | { ok: false; error: string; statusCode?: number } {
    const partner = this.state.partners.find((p) => p.id === partnerId);
    if (!partner) {
      return { ok: false, error: '无效的服务商身份', statusCode: 401 };
    }
    const order = this.state.orders.find(
      (o) => o.id === orderIdOrCode || o.trackingCode.toUpperCase() === orderIdOrCode.toUpperCase(),
    );
    if (!order) {
      return { ok: false, error: '未找到指定服务订单', statusCode: 404 };
    }
    if (order.partnerId !== partner.id) {
      return { ok: false, error: '越权访问：该订单不属于当前 API Key 对应的服务商', statusCode: 403 };
    }

    const validated = validatePartnerOrderSyncInput(rawSync);
    if (!validated.ok) {
      return { ok: false, error: validated.error, statusCode: 400 };
    }

    const transition = canTransitionOrderStage(order.stage, validated.data.stage);
    if (!transition.ok) {
      return { ok: false, error: transition.error, statusCode: 400 };
    }

    const ts = nowIso();
    order.stage = validated.data.stage as PartnerOrderStage;
    order.progressPct = validated.data.progressPct;
    order.latestMilestoneTitle = validated.data.milestoneTitle;
    if (validated.data.externalRefId) {
      order.externalRefId = validated.data.externalRefId;
    }
    order.updatedAt = ts;
    order.timeline.push({
      id: `evt-${crypto.randomBytes(4).toString('hex')}`,
      at: ts,
      actor: 'PARTNER_API',
      actorName: `${partner.name}（Open API 同步）`,
      stage: order.stage,
      progressPct: order.progressPct,
      title: validated.data.milestoneTitle,
      detail: validated.data.detail,
      deliverableNote: validated.data.deliverableNote,
    });

    this.pushSyncLog({
      partnerId: partner.id,
      partnerName: partner.name,
      endpoint: `POST /api/open/v1/partners/me/orders/${order.id}/sync`,
      action: 'ORDER_PROGRESS_SYNC',
      summary: `同步订单 ${order.trackingCode} 至 ${order.stage} (${order.progressPct}%)：${validated.data.milestoneTitle}`,
    });

    this.saveState();
    return { ok: true, order };
  }
}

export const partnerStore = new PartnerEcosystemStore();
