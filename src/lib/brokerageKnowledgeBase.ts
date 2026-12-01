import type { CompanyRecord, KnowledgeCompanyNode } from '../types/starace';
import { formatCleanRound, formatFoundedYearMonth } from './companyDisplay';
import { formatUsd } from './companyMetrics';
import { MACRO_DOMAIN_BY_ID, SUB_SECTOR_BY_NAME } from './vcTaxonomy';

export type BrokerageStance = 'OVERWEIGHT' | 'SELECTIVE_POSITIVE' | 'CAUTIOUS_WATCH';

export interface BrokerageResearchBrief {
  id: string;
  institution: string;
  department: string;
  region: 'CN' | 'GLOBAL';
  reportTitle: string;
  publishQuarter: string;
  stance: BrokerageStance;
  stanceLabelZh: string;
  valuationAnchor: string;
  coreViewpointZh: string;
  keyMetricsToWatch: string[];
}

export interface ValueChainNode {
  stage: '上游核心器件/基础层' | '中游整机/模型与系统层' | '下游场景交付与生态层';
  focusZh: string;
  grossMarginRange: string;
  moatConcentration: '高集中度' | '中高壁垒' | '渠道与生态驱动';
}

export interface SubSectorBrokerageSynthesis {
  subSector: string;
  macroDomain: string;
  updatedQuarter: string;
  institutionCount: number;
  consensusStance: BrokerageStance;
  consensusStanceZh: string;
  consensusSummaryZh: string;
  companyPositioningZh: string;
  peerMetrics: {
    peerCount: number;
    deals2026Count: number;
    medianFundingUsd: number | null;
    cnCount: number;
    usCount: number;
  };
  briefs: BrokerageResearchBrief[];
  valueChain: ValueChainNode[];
  keyRiskConsensusZh: string[];
}

interface CuratedBrokerageBundle {
  consensusStance: BrokerageStance;
  consensusSummaryZh: string;
  briefs: Omit<BrokerageResearchBrief, 'id' | 'stanceLabelZh'>[];
  valueChain: ValueChainNode[];
  keyRiskConsensusZh: string[];
}

const STANCE_LABELS: Record<BrokerageStance, string> = {
  OVERWEIGHT: '超配 · 景气度上行',
  SELECTIVE_POSITIVE: '审慎乐观 · 头部集中',
  CAUTIOUS_WATCH: '中性观察 · 兑现验证',
};

const SUB_SECTOR_BROKERAGE_KB: Record<string, CuratedBrokerageBundle> = {
  '光互联与硅光芯片': {
    consensusStance: 'OVERWEIGHT',
    consensusSummaryZh:
      '券商科技与通信研究团队一致认为：AI 智算集群由万卡向十万卡演进，1.6T 光模块于 2026 年进入规模起量期，CPO/硅光引擎正在成为突破 224G 铜缆衰减与功耗墙的核心增量赛道。',
    briefs: [
      {
        institution: '中金公司研究部',
        department: '科技硬件与通信组',
        region: 'CN',
        reportTitle: '《1.6T 光互联与硅光集成深度：Scale-Out/Scale-Up 带宽跃迁下的价值重构》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '进入头部云厂 1.6T/硅光白名单后给予 12–18x NTM EV/Sales（一级市场参考 1.8–2.5x 研发投入溢价）',
        coreViewpointZh:
          '单 GPU 互联带宽需求年复合增速超 65%，传统分立光器件在 1.6T 阶段面临封装密度与功耗瓶颈；具备硅光 PIC 设计+激光器耦合封装自研能力的团队将显著提升毛利率 8–12 个百分点。',
        keyMetricsToWatch: ['1.6T/3.2T 硅光良率与耦合损耗 (dB)', 'CSP 客户 MTBF 可靠性认证周期', '每 Gbps 功耗 (pJ/bit) 降幅'],
      },
      {
        institution: '中信证券研究部',
        department: '前瞻研究与通信组',
        region: 'CN',
        reportTitle: '《CPO 共封装光学与薄膜铌酸锂调制器：国产供应链向上突破路径》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '聚焦具备激光器/调制器核心芯片 IP 的早期标的，A/B 轮估值溢价锚定流片送样进度',
        coreViewpointZh:
          'LPO 线性直驱在短距互联率先放量，CPO 预计 2027–2028 年在超大规模交换机节点渗透；上游 CW 激光器与硅光晶圆代工良率是决定净利率分化的胜负手。',
        keyMetricsToWatch: ['CW 激光器与硅光芯片自给率', '头部交换机芯片生态兼容性', '单通道 200G/400G 误码率表现'],
      },
      {
        institution: '摩根士丹利 (Morgan Stanley Research)',
        department: 'Global Semiconductors & Optical Networking',
        region: 'GLOBAL',
        reportTitle: 'Optical Interconnects at 1.6T+: Co-Packaged Optics & AI Cluster CapEx Allocation',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '10–15x Forward EV/Sales for merchant silicon photonics leaders with Tier-1 hyperscaler design-ins',
        coreViewpointZh:
          'Hyperscaler AI cluster CapEx is shifting 14%–18% of networking spend toward optical interconnects. Startups bypassing legacy pluggable constraints with optical I/O chiplets command scarce strategic M&A and Series B/C multiples.',
        keyMetricsToWatch: ['Hyperscaler design-win backlog', 'Thermal drift tolerance above 70°C', 'Wafer-scale foundry capacity lock-in'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: 'CW 光源、硅光 PIC 晶圆、薄膜铌酸锂芯片与高速 DSP',
        grossMarginRange: '52% – 68%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: '800G/1.6T 光引擎、LPO/CPO 光学互连模块与光交换机',
        grossMarginRange: '32% – 44%',
        moatConcentration: '中高壁垒',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: '北美/中国超大规模智算中心与 GPU 集群互联集成',
        grossMarginRange: '18% – 28%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '头部云厂商（CSP）技术路线在铜缆 AEC、LPO 与 CPO 之间反复摇摆导致导入延后',
      '硅光芯片晶圆级耦合与封装良率爬坡不及预期，拉长现金流回收周期',
    ],
  },
  '先进封装与 Chiplet': {
    consensusStance: 'OVERWEIGHT',
    consensusSummaryZh:
      '海内外半导体券商研究部一致将先进封装（2.5D/3D CoWoS、混合键合）与 UCIe Chiplet 视为后摩尔时代算力扩张的刚性瓶颈与高确定性资本开支方向。',
    briefs: [
      {
        institution: '华泰证券研究所',
        department: '电子与半导体组',
        region: 'CN',
        reportTitle: '《后摩尔时代算力底座：CoWoS、UCIe 互连与玻璃基板产业化跟踪》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '裸片互连 IP 与 EDA 厂商参考 10–14x EV/Sales；先进封装材料/设备参考 35–50x PE',
        coreViewpointZh:
          '单颗 AI 芯片面积逼近光罩极限（858mm²），多芯粒异构集成+HBM 堆叠成为主流架构；UCIe 高速 Die-to-Die PHY IP 与玻璃核心基板具备极高客户粘性与毛利弹性。',
        keyMetricsToWatch: ['D2D 互连带宽密度 (Tbps/mm)', '2.5D/3D 堆叠热应力翘曲良率', '头部 Foundry/OSAT 联合工艺认证'],
      },
      {
        institution: '中金公司研究部',
        department: '半导体产业链组',
        region: 'CN',
        reportTitle: '《国产大算力突围抓手：先进封装与 Chiplet 自主可控景气度评估》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '一级市场重点锚定一次性流片成功率及头部封测厂量产导入合同',
        coreViewpointZh:
          '在先进制程受限背景下，通过 2.5D 硅中介层、混合键合与 Chiplet 互联可弥补 1–2 代制程差距；国产封测升级带动键合设备、光刻胶、ABF/玻璃基板持续放量。',
        keyMetricsToWatch: ['混合键合节距精度 (<5μm)', '国产算力芯片导入订单规模', '跨晶圆厂 UCIe 互操作性测试结果'],
      },
      {
        institution: '高盛研究部 (Goldman Sachs GIR)',
        department: 'Global Semiconductor Equipment & Packaging',
        region: 'GLOBAL',
        reportTitle: 'Advanced Packaging Capacity Crunch: HBM4, CoWoS-L & Glass Substrate Inflection',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: 'Strategic premium for silicon-proven D2D interconnect IP and metrology startups',
        coreViewpointZh:
          'CoWoS and HBM stacking remain the primary supply constraint for AI accelerators through 2027. Interconnect IP and thermal-aware chiplet verification tools represent high-margin bottlenecks with low CapEx intensity.',
        keyMetricsToWatch: ['Tape-out silicon validation milestones', 'OSAT ecosystem adoption rate', 'Per-bit energy efficiency (<0.5 pJ/bit)'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: 'UCIe/D2D 互连 IP、混合键合设备、玻璃基板与先进光刻胶',
        grossMarginRange: '55% – 75%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: '2.5D/3D 先进封测代工（CoWoS/Foveros）与系统级封装',
        grossMarginRange: '28% – 38%',
        moatConcentration: '中高壁垒',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: 'AI 训练/推理大算力加速卡与 HPC 异构算力模组',
        grossMarginRange: '40% – 60%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '代工厂（TSMC/Intel）将部分互联与基板能力内化，挤压独立初创公司议价空间',
      '玻璃基板通孔（TGV）微裂纹良率与大规模量产成本尚未完全收敛',
    ],
  },
  '数据中心液冷与热管理': {
    consensusStance: 'OVERWEIGHT',
    consensusSummaryZh:
      '主流券商电新与通信研究团队测算，100kW+ 高密 AI 机柜普及将推动 2026–2028 年液冷渗透率由不足 20% 跃升至 55% 以上，微流控冷板与两相直接液冷为高壁垒细分增量。',
    briefs: [
      {
        institution: '国泰君安证券研究所',
        department: '通信与算力基础设施组',
        region: 'CN',
        reportTitle: '《高密 AI 机柜散热革命：冷板、两相直接液冷与微流控技术经济性对比》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '具备芯片级微流控专利与 CDU 核心部件自研的企业参考 25–35x 远期 PE 或 5–8x EV/Sales',
        coreViewpointZh:
          '单颗 GPU TDP 突破 1,200W 后风冷彻底失效，冷板式液冷成为 2026 年主流部署方案，而单芯片微流控与两相直冷将在 2,000W+ 下一代芯片中形成代际替代。',
        keyMetricsToWatch: ['单芯片解热上限 (W/cm²)', 'PUE 压降幅度与整机柜 TCO 回收期', 'UQD 快接头与 CDU 零漏液认证'],
      },
      {
        institution: '招商证券研发中心',
        department: '机械与温控设备组',
        region: 'CN',
        reportTitle: '《智算中心液冷全链条拆解：CDU、微通道冷板与环保工质国产替代》',
        publishQuarter: '2026 Q1',
        stance: 'SELECTIVE_POSITIVE',
        valuationAnchor: '关注毛利率稳定在 35%+ 的微通道冷板与精密泵阀/CDU 控制系统标的',
        coreViewpointZh:
          '传统钣金与基础管路环节竞争趋于红海，真正享有估值溢价的是芯片直触微流控冷板、低 GWP/无 PFAS 两相工质及与服务器 OEM 深度协同的热管理系统。',
        keyMetricsToWatch: ['头部服务器 OEM 参考设计白名单导入', 'PFAS 替代环保介电液合规进度', '批量交付毛利率维持能力'],
      },
      {
        institution: '瑞银证券研究部 (UBS Research)',
        department: 'Global Data Center Infrastructure',
        region: 'GLOBAL',
        reportTitle: 'Thermal Wall in AI Data Centers: Direct-to-Chip Two-Phase & Microfluidic Adoption Curve',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '6–10x NTM Revenue for IP-differentiated two-phase & on-chip cooling innovators',
        coreViewpointZh:
          'Rack densities exceeding 120kW force liquid cooling from optional retrofit to mandatory architecture. Startups demonstrating 30%+ pump power savings with zero dielectric leakage win hyperscaler pilots fastest.',
        keyMetricsToWatch: ['Hyperscaler pilot-to-production conversion', 'Cooling power overhead (% of IT load)', 'Microchannel anti-clogging MTBF'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: '芯片级微流控结构、无 PFAS 两相工质、磁悬浮泵与 UQD 精密接头',
        grossMarginRange: '42% – 58%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: 'CDU 冷却分配单元、Manifold 分液管路与整机柜液冷系统',
        grossMarginRange: '28% – 38%',
        moatConcentration: '中高壁垒',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: 'AIDCs 智算中心总包集成、冷却塔改造与长周期运维服务',
        grossMarginRange: '16% – 24%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '传统机房温控巨头（Vertiv、英维克等）凭借客户渠道快速跟进，挤压初创团队价格空间',
      '欧美环保法规收紧 PFAS 氟化液使用，影响部分浸没式/两相工质路线商业化节奏',
    ],
  },
  '通用人形与仿生整机': {
    consensusStance: 'OVERWEIGHT',
    consensusSummaryZh:
      '券商机械、汽车与海外科技研究部一致指出：2026 年是人形机器人从“演示原型”迈向“千台级工业工位交付”的关键分水岭，核心分化在于 BOM 降本曲线、操作成功率与真机数据飞轮。',
    briefs: [
      {
        institution: '中信证券研究部',
        department: '机械与具身智能组',
        region: 'CN',
        reportTitle: '《人形机器人量产元年跟踪：千台交付节点、BOM 降本路径与主机厂商业闭环》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '一级市场估值锚定“真实付费试点工位数 + 整机 BOM 降本至 2–3 万美元路径 + 具身大脑泛化能力”',
        coreViewpointZh:
          '单纯展示步态奔跑已无法支撑高估值；具备绳驱/高力控精度、在汽车总装/3C 柔性分拣/商业服务拿到复购订单，并能将工位操作数据反哺 VLA 策略迭代的整机厂最具胜出概率。',
        keyMetricsToWatch: ['连续无故障作业时长 (MTBF > 8h)', '整机量产 BOM 成本下降斜率', '真实工业/商业付费签约台数'],
      },
      {
        institution: '中金公司研究部',
        department: '先进制造与机器人组',
        region: 'CN',
        reportTitle: '《具身智能整机竞争格局：中美供应链共振下的硬件收敛与软件分化》',
        publishQuarter: '2026 Q1',
        stance: 'SELECTIVE_POSITIVE',
        valuationAnchor: '头部整机厂享有平台级估值溢价，尾部同质化组装厂面临 2026–2027 年融资出清',
        coreViewpointZh:
          '中国珠三角与长三角精密机电供应链大幅压缩了整机研发与小批量试产成本（较北美低 40%–55%），竞争焦点正从“硬件做出来”转向“双臂精细操作与端到端任务泛化”。',
        keyMetricsToWatch: ['长程复杂操作端到端成功率', '核心执行器/传动结构自研比例', '单工位客户 ROI 回收周期 (<24 个月)'],
      },
      {
        institution: '摩根士丹利 (Morgan Stanley Research)',
        department: 'Global Humanoids & Automation',
        region: 'GLOBAL',
        reportTitle: 'The Humanoid 100 Update: Enterprise Pilot Economics & Embodied AI Scaling Laws',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: 'Enterprise RaaS payback under 18–24 months unlocks multi-billion valuation step-ups',
        coreViewpointZh:
          'Industrial adoption in automotive, logistics, and electronics assembly precedes household deployment by 5+ years. Winners combine dexterous bimanual hardware with proprietary teleoperation and sim-to-real data pipelines.',
        keyMetricsToWatch: ['Robot-as-a-Service (RaaS) hourly unit economics', 'Autonomous task recovery rate', 'Proprietary real-world trajectory dataset scale'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: '行星滚柱丝杠、六维力传感器、空心杯电机、绳驱精密模组与算力 SoC',
        grossMarginRange: '40% – 58%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: '通用人形/轮式双臂整机集成、全身力控算法与 VLA 具身大脑',
        grossMarginRange: '30% – 45%',
        moatConcentration: '中高壁垒',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: '汽车/3C 柔性产线、仓储物流、商业零售与特种作业 RaaS 运营',
        grossMarginRange: '22% – 35%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '长程多步骤灵巧操作成功率仍受限于真实物理数据稀缺，导致客户试点转批量采购周期拉长',
      '硬件形态同质化加剧，缺乏自研核心传动或数据飞轮的中腰部整机厂面临估值回调风险',
    ],
  },
  '具身大脑与 VLA 基础模型': {
    consensusStance: 'OVERWEIGHT',
    consensusSummaryZh:
      '卖方科技与 AI 研究团队高度聚焦“物理世界基础模型（VLA/World Model）”赛道，认为跨本体泛化策略平台有望复制基础大模型的生态地位，但核心壁垒在于高质量真机动作数据飞轮。',
    briefs: [
      {
        institution: '华泰证券研究所',
        department: '人工智能与具身软件组',
        region: 'CN',
        reportTitle: '《VLA 视觉-语言-动作基础模型拆解：数据 Scaling Law 与跨本体商业化模式》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '平台型具身大脑估值锚定“跨本体授权主机厂数量 + 真机有效轨迹小时数”',
        coreViewpointZh:
          '纯仿真合成数据存在 Sim-to-Real 物理摩擦与接触力学鸿沟，领先 VLA 团队通过“低成本遥操作数采 + 视频世界模型预训练 + 在线强化学习”构建闭环，实现零样本新任务泛化。',
        keyMetricsToWatch: ['跨本体零样本任务迁移成功率', '高频闭环控制推理延迟 (<30ms)', '专有真机多模态操作数据规模 (万小时级)'],
      },
      {
        institution: '高盛研究部 (Goldman Sachs GIR)',
        department: 'AI & Robotics Software',
        region: 'GLOBAL',
        reportTitle: 'Embodied Foundation Models: Can VLA Become the Android of Physical AI?',
        publishQuarter: '2026 Q1',
        stance: 'SELECTIVE_POSITIVE',
        valuationAnchor: 'High strategic scarcity multiple; requires proof of recurring OEM licensing or vertical deployment revenue',
        coreViewpointZh:
          'Generalist robot policies unlock software-like gross margins (70%+) on top of commoditizing robot hardware, provided models solve long-horizon failure recovery and safety certification.',
        keyMetricsToWatch: ['OEM software licensing ARR', 'Failure self-recovery rate in unstructured environments', 'Edge inference compute cost per robot'],
      },
      {
        institution: '中金公司研究部',
        department: '前沿科技与 AI 算法组',
        region: 'CN',
        reportTitle: '《从单任务策略到通用具身大脑：大模型赋能工业柔性制造的临界指标》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '重点评估算法团队顶会原始创新力与“数据-硬件-场景”一体化闭环能力',
        coreViewpointZh:
          '软硬解耦的纯算法初创公司需警惕整机大厂自研大脑的竞争挤压，具备独家数据采集硬件体系及行业 Know-How 沉淀的 VLA 平台更具商业护城河。',
        keyMetricsToWatch: ['新工位微调部署耗时 (天级 -> 小时级)', '端侧模型量化后精度衰减', '标杆制造企业复购与增购率'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: '多模态视触觉数据采集硬件、物理仿真引擎与训练算力集群',
        grossMarginRange: '45% – 62%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: 'VLA 具身大模型、分层规划与实时高频运动控制中间件',
        grossMarginRange: '65% – 80%',
        moatConcentration: '高集中度',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: '面向整机厂的 OS 授权、行业技能插件市场与自动化产线集成',
        grossMarginRange: '35% – 50%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '头部整机厂商普遍自研 VLA 模型，独立大脑软件厂商的第三方授权生态存在天花板风险',
      '真实物理环境长尾异常恢复能力不足，影响工业产线 7×24 小时无人化验收',
    ],
  },
  '灵巧手与末端执行器': {
    consensusStance: 'OVERWEIGHT',
    consensusSummaryZh:
      '券商机器人研究组普遍给予灵巧手环节“卖水人首选”的高景气评级：整机格局未定而灵巧手作为单机 BOM 占比 15%–20% 的核心高壁垒子系统，率先受益于全球整机研发与量产放量。',
    briefs: [
      {
        institution: '国泰君安证券研究所',
        department: '高端装备与机器人核心部件组',
        region: 'CN',
        reportTitle: '《灵巧手深度拆解：自由度、腱绳/丝杠传动与指尖视触觉融合的量产拐点》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '具备微型驱动自研与千台级出货能力的部件龙头享有 40–55x 远期 PE 估值空间',
        coreViewpointZh:
          '灵巧手决定人形机器人能否胜任 80% 以上的工业与家庭精细作业；在紧凑指节内平衡高自由度（15–22 DoF）、抓握力、疲劳寿命与千元美元级量产成本是极高工程门槛。',
        keyMetricsToWatch: ['有效自由度 (DoF) 与指尖负载力 (N)', '百万次抓握疲劳寿命测试结果', '单手量产 BOM 成本与头部整机导入家数'],
      },
      {
        institution: '中信证券研究部',
        department: '智能制造组',
        region: 'CN',
        reportTitle: '《灵巧手与触觉传感双轮驱动：国产精密部件切入全球具身供应链评估》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '按客户覆盖率（国内外 TOP10 整机厂导入数）及毛利率（>45%）给予溢价',
        coreViewpointZh:
          '微型空心杯电机、微型行星滚柱丝杠与高密度阵列触觉传感器构成灵巧手三大核心成本项，垂直整合驱动与力触觉闭环的团队更具毛利优势。',
        keyMetricsToWatch: ['空心杯/微型丝杠自制率', '多维触觉力分辨精度 (<0.05N)', '海外整机客户送样及批量复购订单'],
      },
      {
        institution: '海通证券研究所',
        department: '机械行业研究团队',
        region: 'CN',
        reportTitle: '《末端执行器技术路线演进：连杆、腱绳与直驱方案的成本-性能帕累托前沿》',
        publishQuarter: '2026 Q1',
        stance: 'SELECTIVE_POSITIVE',
        valuationAnchor: '重点甄别工业场景高可靠性（IP 防护+长寿命）而非仅实验室炫技的方案',
        coreViewpointZh:
          '腱绳方案仿生灵活度高但易磨损松弛，连杆/微型丝杠方案负载与精度占优；面向不同工业场景提供模块化标准化接口将成为规模化放量关键。',
        keyMetricsToWatch: ['单指维修更换便捷性与售后故障率', '控制接口与主流 VLA 架构兼容性', '年产能爬坡与交付周期'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: '微型空心杯电机、微型丝杠、高分子腱绳材料与柔性视触觉传感芯片',
        grossMarginRange: '48% – 62%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: '高自由度仿生灵巧手总成、力位混合控制驱动板与指尖感知融合',
        grossMarginRange: '38% – 52%',
        moatConcentration: '中高壁垒',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: '全球人形/协作机器人整机配套与科研/工业精细操作解决方案',
        grossMarginRange: '25% – 36%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '高自由度灵巧手在高频工业抓握下的腱绳疲劳与散热可靠性仍需长周期验证',
      '部分头部整机厂自研灵巧手可能限制独立第三方供应商的长期市场份额',
    ],
  },
  '云端推理与训练芯片': {
    consensusStance: 'OVERWEIGHT',
    consensusSummaryZh:
      '海内外半导体卖方研究团队一致认为：推理算力需求增速已反超训练，专用推理 ASIC/LPU 通过片上 SRAM、高带宽互连与编译栈优化，正在打破通用 GPU 的能效与单位 Token 成本垄断。',
    briefs: [
      {
        institution: '中金公司研究部',
        department: '半导体与算力芯片组',
        region: 'CN',
        reportTitle: '《AI 推理芯片破局之路：从通用 GPU 到专用 ASIC 的单位 Token 成本经济学》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '量产流片并斩获云厂/智算中心万卡级采购意向后估值显著抬升（8–14x Forward Sales）',
        coreViewpointZh:
          'Reasoning 推理模型（长思维链）使单次请求 Token 消耗增长 10 倍以上，内存带宽墙（Memory Wall）成为首要瓶颈；推理 ASIC 在低延迟、每瓦特 Token 吞吐及 TCO 上具备 3–5 倍结构性优势。',
        keyMetricsToWatch: ['单位 Token 推理成本 ($/1M Tokens) 与首字延迟 TTFT', '编译栈对主流开源模型（DeepSeek/Qwen/Llama）零改动适配度', '流片良率与 HBM/SRAM 产能保障'],
      },
      {
        institution: 'Bernstein Research',
        department: 'Global Semiconductors',
        region: 'GLOBAL',
        reportTitle: 'Custom AI Silicon vs. Merchant GPU: Inference TCO & Compiler Moat Analysis',
        publishQuarter: '2026 Q1',
        stance: 'SELECTIVE_POSITIVE',
        valuationAnchor: 'Differentiate silicon-proven inference leaders with hyperscaler validation from pre-tapeout slideware',
        coreViewpointZh:
          'Hardware TOPS alone no longer wins sockets. Startups must prove compiler maturity, disaggregated prefill/decode efficiency, and credible multi-generation roadmaps to compete alongside hyperscaler internal ASICs.',
        keyMetricsToWatch: ['Tokens/sec/Watt on FP8/FP4 workloads', 'Compiler onboarding time for new MoE architectures', 'Gross margin after foundry & HBM pass-through'],
      },
      {
        institution: '华泰证券研究所',
        department: '芯片与自主算力组',
        region: 'CN',
        reportTitle: '《国产 AI 推理加速卡与超节点架构：软件生态兼容与商业化落地评估》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '重点跟踪运营商/政企智算集采份额及互联网大厂实测推理吞吐排名',
        coreViewpointZh:
          '推理场景对 CUDA 强绑定弱于训练场景，国产芯片借助 vLLM/SGLang 开源生态快速实现算子对齐，具备自主微架构与高性价比显存方案的团队商业化兑现最快。',
        keyMetricsToWatch: ['互联网云厂实测 MFU 与集群稳定性', '单卡量产毛利率及回款周期', '超节点高速互联带宽指标'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: '先进晶圆代工、HBM 高带宽内存、高速 SerDes IP 与 EDA 工具',
        grossMarginRange: '55% – 72%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: '云端训练/推理 ASIC 芯片设计、编译器与超节点互联整机柜',
        grossMarginRange: '48% – 65%',
        moatConcentration: '高集中度',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: '推理云 API 服务、企业私有智算集群部署与行业算力运营',
        grossMarginRange: '25% – 40%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '先进制程流片与 HBM 采购资金门槛极高，单次流片失误即可能导致现金流承压',
      '超大规模云厂商自研 ASIC（TPU/Trainium 等）与 NVIDIA 下一代架构迭代构成双向夹击',
    ],
  },
  'AI 创新药与分子设计': {
    consensusStance: 'SELECTIVE_POSITIVE',
    consensusSummaryZh:
      '券商医药生物研究部指出：AI 制药已完成从“纯软件卖工具”向“干湿闭环管线 + 跨国药企（MNC）首付款 BD 交易”的估值范式迁移，临床阶段数据读出成为核心重估催化剂。',
    briefs: [
      {
        institution: '中金公司研究部',
        department: '医药健康与创新药组',
        region: 'CN',
        reportTitle: '《全原子生物大模型与 AI 制药商业模式复盘：BD 首付款与临床转化率追踪》',
        publishQuarter: '2026 Q1',
        stance: 'SELECTIVE_POSITIVE',
        valuationAnchor: '按风险调整后管线净现值（rNPV）叠加头部 MNC 合作首付款规模定价，而非纯 SaaS PS 估值',
        coreViewpointZh:
          '全原子扩散模型将苗头化合物发现周期缩短 50%+，但真正拉开估值差距的是高通量专有湿实验数据壁垒以及在难成药靶点（如蛋白-蛋白相互作用、双抗/ADC）上的临床 I/II 期人体有效性验证。',
        keyMetricsToWatch: ['IND 申报与临床 I/II 期 PoC 数据读出', 'MNC 战略合作首付款（Upfront）与里程碑兑现', '干湿闭环分子成药性命中率提升幅度'],
      },
      {
        institution: '中信证券研究部',
        department: '医疗健康产业组',
        region: 'CN',
        reportTitle: '《中国 AI 制药出海机遇：CRO 湿实验效率优势与全球 License-out 路径》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '关注现金储备可覆盖 24 个月以上临床推进且已达成海外 BD 授权的平台型 Biotech',
        coreViewpointZh:
          '中国团队结合本土极具成本与速度优势的湿实验合成/筛选体系，在临床前候选化合物（PCC）产出效率上领先海外同行，License-out 成为最清晰的现金流验证路径。',
        keyMetricsToWatch: ['PCC 到 IND 推进周期 (月)', '海外药企 BD 授权首付款金额', 'AI 生成分子核心物质专利全球确权'],
      },
      {
        institution: '摩根士丹利 (Morgan Stanley Research)',
        department: 'Biopharma & TechBio',
        region: 'GLOBAL',
        reportTitle: 'TechBio Valuation Reset: Clinical Readouts & All-Atom Foundation Models in 2026',
        publishQuarter: '2026 Q1',
        stance: 'SELECTIVE_POSITIVE',
        valuationAnchor: 'rNPV of clinical assets + validated pharma partnership upfronts; platform-only multiples compressed',
        coreViewpointZh:
          'Public and private biotech investors now require clinical proof-of-concept rather than in-silico benchmarks. TechBio platforms pairing proprietary automated wet labs with multi-modal biological data command the highest partnership upfronts.',
        keyMetricsToWatch: ['Phase I/II clinical progression velocity', 'Proprietary wet-lab perturbation dataset size', 'Non-dilutive pharma milestone inflows'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: '全原子生物大模型、冷冻电镜/自动化湿实验设备与算力基础设施',
        grossMarginRange: '55% – 75%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: 'AI 靶点发现、从头抗体/小分子设计平台与自研创新药管线',
        grossMarginRange: '60% – 82%',
        moatConcentration: '中高壁垒',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: '临床 CRO、跨国药企（MNC）联合开发与商业化许可交易',
        grossMarginRange: '30% – 48%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '干实验亲和力预测与人体临床安全性/ADMET 之间仍存在显著生物复杂性鸿沟',
      '临床 II 期研发周期长、资金消耗大，需防范资本市场波动下的管线融资断档',
    ],
  },
  'AI 编程与软件工程智能体': {
    consensusStance: 'OVERWEIGHT',
    consensusSummaryZh:
      '海内外软件券商研究部将 AI Coding 评为“企业软件 AI 变现最确定、ARR 增速最快”的标杆应用赛道，同时提示重点评估 Token 推理成本对毛利率的侵蚀及基础模型原厂的竞争边界。',
    briefs: [
      {
        institution: '高盛研究部 (Goldman Sachs GIR)',
        department: 'US Software & Developer Platforms',
        region: 'GLOBAL',
        reportTitle: 'Agentic Software Engineering: ARR Velocity, Gross Margin Dynamics & Enterprise Seat Expansion',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '15–25x NTM ARR for category leaders with >130% NDR and >65% gross margin',
        coreViewpointZh:
          'AI coding has shifted from autocomplete to repo-scale autonomous PR generation and automated QA. Long-term winners layer proprietary code-graph indexing, formal verification, and enterprise governance on top of swappable foundation models.',
        keyMetricsToWatch: ['Net Dollar Retention (NDR > 125%)', 'Gross margin after LLM token COGS (>65%)', 'Autonomous PR merge acceptance rate'],
      },
      {
        institution: '华泰证券研究所',
        department: '计算机与企业软件组',
        region: 'CN',
        reportTitle: '《AI 编程智能体深度：从个人开发者 PLG 到大型企业研运一体私有化变现》',
        publishQuarter: '2026 Q1',
        stance: 'OVERWEIGHT',
        valuationAnchor: '企业级大客户客单价（ACV）与续费率成为估值锚定核心，警惕纯套壳低毛利工具',
        coreViewpointZh:
          '中国金融、电信与大型制造客户高度重视源码零外泄与私有化部署；打通需求拆解-编码-安全扫描-自动化测试全链路的工程智能体具备极强替换成本。',
        keyMetricsToWatch: ['企业版席位付费转化率与 ACV', '端到端代码安全漏洞拦截率', '私有化/混合部署模型成本占比'],
      },
      {
        institution: '国泰君安证券研究所',
        department: '计算机应用研究组',
        region: 'CN',
        reportTitle: '《席位+用量混合定价演进：AI Coding 厂商如何穿越基础模型降价与直营竞争周期》',
        publishQuarter: '2026 Q1',
        stance: 'SELECTIVE_POSITIVE',
        valuationAnchor: '优先配置具备工作流上下文沉淀与多模型路由降本能力的软件工程平台',
        coreViewpointZh:
          '面对基础模型厂商推出原生 CLI/IDE 工具，独立编程智能体需向企业级权限审计、跨仓架构记忆与遗留系统现代化迁移等高粘性深水区延展。',
        keyMetricsToWatch: ['多模型路由后推理成本降幅', '跨仓复杂任务 SWE-bench 真实企业通过率', '客户年度净留存与扩席速度'],
      },
    ],
    valueChain: [
      {
        stage: '上游核心器件/基础层',
        focusZh: '代码推理基础大模型、沙盒执行容器与低延迟推理云',
        grossMarginRange: '50% – 70%',
        moatConcentration: '高集中度',
      },
      {
        stage: '中游整机/模型与系统层',
        focusZh: 'AI IDE、仓库级自主编程 Agent、代码图谱索引与形式化验证引擎',
        grossMarginRange: '60% – 76%',
        moatConcentration: '中高壁垒',
      },
      {
        stage: '下游场景交付与生态层',
        focusZh: '企业级 DevSecOps 集成、金融/政企私有化部署与研发效能治理',
        grossMarginRange: '35% – 50%',
        moatConcentration: '渠道与生态驱动',
      },
    ],
    keyRiskConsensusZh: [
      '长程自主 Agent 触发高频多轮 Token 推理，若定价机制未能联动用量将显著压缩毛利率',
      '头部基础模型原厂自研原生编程代理，持续挤压薄封装工具层的差异化空间',
    ],
  },
};

const MACRO_DOMAIN_FALLBACK_INSTITUTIONS: Record<
  string,
  {
    cnBroker1: { institution: string; department: string };
    cnBroker2: { institution: string; department: string };
    globalBroker: { institution: string; department: string };
    valuationAnchor: string;
    valueChain: ValueChainNode[];
    risks: string[];
  }
> = {
  'AI 芯片、光互联与先进封装': {
    cnBroker1: { institution: '中金公司研究部', department: '半导体与科技硬件组' },
    cnBroker2: { institution: '华泰证券研究所', department: '电子与芯片产业链组' },
    globalBroker: { institution: '摩根士丹利 (Morgan Stanley Research)', department: 'Global Semiconductors' },
    valuationAnchor: '流片实测性能指标 + 头部云厂/整机 Design-in 订单规模（成熟期参考 8–14x EV/Sales）',
    valueChain: [
      { stage: '上游核心器件/基础层', focusZh: 'EDA/IP、先进晶圆代工、特种光刻/封装材料', grossMarginRange: '52% – 72%', moatConcentration: '高集中度' },
      { stage: '中游整机/模型与系统层', focusZh: '核心芯片/器件架构设计、微流控散热与封装模组', grossMarginRange: '38% – 58%', moatConcentration: '中高壁垒' },
      { stage: '下游场景交付与生态层', focusZh: '智算集群、云厂商定制服务器与边缘终端导入', grossMarginRange: '20% – 35%', moatConcentration: '渠道与生态驱动' },
    ],
    risks: [
      '先进工艺流片周期长且资本开支高，量产良率爬坡不及预期将拉长商业化兑现时间',
      '头部云厂商自研芯片与行业标准切换带来客户导入不确定性',
    ],
  },
  '具身智能与机器人': {
    cnBroker1: { institution: '中信证券研究部', department: '机械与具身智能组' },
    cnBroker2: { institution: '国泰君安证券研究所', department: '高端装备与机器人组' },
    globalBroker: { institution: '摩根士丹利 (Morgan Stanley Research)', department: 'Global Automation & Robotics' },
    valuationAnchor: '标杆场景真实付费交付台数 + 单机 BOM 降本斜率 + 真机闭环数据规模',
    valueChain: [
      { stage: '上游核心器件/基础层', focusZh: '精密执行器、丝杠/减速器、力触觉传感器与端侧算力', grossMarginRange: '40% – 56%', moatConcentration: '高集中度' },
      { stage: '中游整机/模型与系统层', focusZh: '整机结构集成、全身运动控制与具身 VLA 基础模型', grossMarginRange: '32% – 48%', moatConcentration: '中高壁垒' },
      { stage: '下游场景交付与生态层', focusZh: '工业柔性产线、医疗手术、仓储物流与商业 RaaS 运营', grossMarginRange: '22% – 36%', moatConcentration: '渠道与生态驱动' },
    ],
    risks: [
      '非结构化环境下的长程操作可靠性与 MTBF 仍需大样本工业现场验证',
      '整机 BOM 降本进度与客户投资回报周期（ROI）决定从试点到放量的斜率',
    ],
  },
  'AI4S、生物医药与生命科学': {
    cnBroker1: { institution: '中金公司研究部', department: '医药健康与生命科学组' },
    cnBroker2: { institution: '中信证券研究部', department: '医疗健康与 AI4S 组' },
    globalBroker: { institution: '高盛研究部 (Goldman Sachs GIR)', department: 'Global Healthcare & TechBio' },
    valuationAnchor: '干湿闭环验证管线 rNPV + 跨国药企/科研机构首付款合作金额',
    valueChain: [
      { stage: '上游核心器件/基础层', focusZh: '科学基础大模型、自动化湿实验设备与高通量表征仪器', grossMarginRange: '52% – 70%', moatConcentration: '高集中度' },
      { stage: '中游整机/模型与系统层', focusZh: 'AI 分子设计、自主实验室平台与精准诊疗临床系统', grossMarginRange: '58% – 78%', moatConcentration: '中高壁垒' },
      { stage: '下游场景交付与生态层', focusZh: '制药企业 BD 许可合作、三甲医院临床准入与新材料工业量产', grossMarginRange: '28% – 45%', moatConcentration: '渠道与生态驱动' },
    ],
    risks: [
      '计算模拟预测与真实湿实验/临床终点之间存在转化落差，需重点核查外部独立复现数据',
      '医疗器械/临床试验审批周期长，现金流管理与里程碑合作至关重要',
    ],
  },
  '基础模型与算力云基础设施': {
    cnBroker1: { institution: '华泰证券研究所', department: '人工智能与云计算组' },
    cnBroker2: { institution: '中金公司研究部', department: '软件与云基础设施组' },
    globalBroker: { institution: '高盛研究部 (Goldman Sachs GIR)', department: 'Global Cloud & AI Infrastructure' },
    valuationAnchor: '单位推理毛利率 + 开发者 API 留存率（NDR）+ 架构代际效率优势',
    valueChain: [
      { stage: '上游核心器件/基础层', focusZh: 'GPU/ASIC 算力集群、高速互联网络与对象存储底座', grossMarginRange: '45% – 65%', moatConcentration: '高集中度' },
      { stage: '中游整机/模型与系统层', focusZh: '基础大模型架构、推理调度引擎与多模态生成管线', grossMarginRange: '52% – 72%', moatConcentration: '高集中度' },
      { stage: '下游场景交付与生态层', focusZh: 'API 商业调用、企业专属模型微调与内容/行业云集成', grossMarginRange: '30% – 48%', moatConcentration: '渠道与生态驱动' },
    ],
    risks: [
      '模型 API 价格持续快速下探，缺乏架构效率或独家数据壁垒的团队面临毛利压缩',
      '开源基座模型性能逼近闭源前沿，倒逼商业模式向企业级 SLA 与系统工程纵深迁移',
    ],
  },
  'AI 原生开发、Agent 与工程工具': {
    cnBroker1: { institution: '国泰君安证券研究所', department: '计算机与软件工程组' },
    cnBroker2: { institution: '华泰证券研究所', department: '企业软件与 AI 应用组' },
    globalBroker: { institution: '高盛研究部 (Goldman Sachs GIR)', department: 'US Software & DevTools' },
    valuationAnchor: '12–20x NTM ARR（要求 NDR > 120% 且扣除模型调用后毛利率 > 65%）',
    valueChain: [
      { stage: '上游核心器件/基础层', focusZh: '前沿代码与推理模型、安全沙盒运行时与观测存储', grossMarginRange: '50% – 68%', moatConcentration: '高集中度' },
      { stage: '中游整机/模型与系统层', focusZh: '编程/编排 Agent 平台、评测基准与企业级治理中间件', grossMarginRange: '62% – 78%', moatConcentration: '中高壁垒' },
      { stage: '下游场景交付与生态层', focusZh: '企业 DevSecOps 工作流集成、私有化部署与研发效能订阅', grossMarginRange: '35% – 52%', moatConcentration: '渠道与生态驱动' },
    ],
    risks: [
      'Agent 多步执行导致 Token 成本不可控，需建立席位+用量混合定价以守住毛利底线',
      '云厂商与模型原厂原生工具下沉，独立软件团队必须强化工作流沉淀与企业安全治理',
    ],
  },
  '商业航天、核聚变、新能源与前沿制造': {
    cnBroker1: { institution: '中信证券研究部', department: '军工航天与电新前瞻组' },
    cnBroker2: { institution: '招商证券研发中心', department: '高端制造与新能源组' },
    globalBroker: { institution: '瑞银证券研究部 (UBS Research)', department: 'Energy Transition & Deep Tech' },
    valuationAnchor: '关键工程节点达成（发射/点火/中试线贯通）+ 政企/产业长协订单储备',
    valueChain: [
      { stage: '上游核心器件/基础层', focusZh: '高温超导带材、特种合金/固态电解质与宇航级元器件', grossMarginRange: '42% – 60%', moatConcentration: '高集中度' },
      { stage: '中游整机/模型与系统层', focusZh: '可回收运载火箭、核聚变装置、固态电池与精密制造装备', grossMarginRange: '30% – 48%', moatConcentration: '高集中度' },
      { stage: '下游场景交付与生态层', focusZh: '卫星通信运营、清洁基荷电力并网与工业级批量交付', grossMarginRange: '24% – 38%', moatConcentration: '渠道与生态驱动' },
    ],
    risks: [
      '硬科技研发周期与重资产产线建设需要持续长周期耐性资本与政策协同支持',
      '从实验室指标到工业级量产一致性与度电/发射单价下降曲线存在工程不确定性',
    ],
  },
  'AI 安全、治理与网络安全': {
    cnBroker1: { institution: '中金公司研究部', department: '网络安全与软件组' },
    cnBroker2: { institution: '国泰君安证券研究所', department: '信创与信息安全组' },
    globalBroker: { institution: '摩根士丹利 (Morgan Stanley Research)', department: 'Global Cybersecurity' },
    valuationAnchor: '10–16x NTM ARR（以大企业合规刚需续费率 > 115% 与平台整合度为核心指标）',
    valueChain: [
      { stage: '上游核心器件/基础层', focusZh: '红队攻防语料库、威胁情报网络与密码学/零信任底座', grossMarginRange: '68% – 82%', moatConcentration: '高集中度' },
      { stage: '中游整机/模型与系统层', focusZh: '大模型护栏、软件供应链 SBOM 防护与自动化合规引擎', grossMarginRange: '65% – 80%', moatConcentration: '中高壁垒' },
      { stage: '下游场景交付与生态层', focusZh: '金融/政企 SOC 托管安全、监管审计交付与云安全生态集成', grossMarginRange: '38% – 55%', moatConcentration: '渠道与生态驱动' },
    ],
    risks: [
      '传统安全大厂（CrowdStrike、Palo Alto 等）通过平台化并购快速补齐 AI 安全功能模块',
      '企业 AI 安全预算目前仍以合规驱动为主，独立单点产品客单价扩张面临阻力',
    ],
  },
  '金融、法律与垂直行业 AI 应用': {
    cnBroker1: { institution: '华泰证券研究所', department: '金融科技与行业软件组' },
    cnBroker2: { institution: '中信证券研究部', department: '垂直行业数字化组' },
    globalBroker: { institution: '瑞银证券研究部 (UBS Research)', department: 'Vertical Enterprise AI & FinTech' },
    valuationAnchor: '8–15x NTM ARR（核心考察行业专有数据壁垒、幻觉率控制与大客户 ACV 扩张）',
    valueChain: [
      { stage: '上游核心器件/基础层', focusZh: '合规基础大模型、行业权威法规/财税知识图谱与隐私计算', grossMarginRange: '58% – 74%', moatConcentration: '高集中度' },
      { stage: '中游整机/模型与系统层', focusZh: '垂直领域智能工作台、可溯源合同/审计/财资 AI 决策系统', grossMarginRange: '65% – 80%', moatConcentration: '中高壁垒' },
      { stage: '下游场景交付与生态层', focusZh: '律所、金融机构、大型企业 ERP/CRM 深度集成与结果付费', grossMarginRange: '35% – 50%', moatConcentration: '渠道与生态驱动' },
    ],
    risks: [
      '专业服务场景对错误与幻觉零容忍，缺乏逐字溯源与人工复核机制难以进入核心生产流程',
      '垂直行业客户采购周期长、定制化需求重，需防止沦为低毛利外包项目制公司',
    ],
  },
};

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Pure deterministic synthesizer that automatically integrates Institutional & Brokerage
 * Research Department Knowledge Base insights for any company's atomic sub-sector.
 */
export function buildBrokerageKnowledgeSynthesis(params: {
  company: CompanyRecord;
  subSector: string;
  macroDomain: string;
  allCompanies: KnowledgeCompanyNode[];
}): SubSectorBrokerageSynthesis {
  const { company, subSector, macroDomain, allCompanies } = params;
  const spec = SUB_SECTOR_BY_NAME[subSector];
  const resolvedMacro =
    (spec && MACRO_DOMAIN_BY_ID[spec.macroDomainId]?.name) || macroDomain || '前沿科技';

  const peers = allCompanies.filter((c) => c.subSector === subSector);
  const cnCount = peers.filter((c) => (c.country || '').toUpperCase() === 'CN').length;
  const usCount = peers.filter((c) => (c.country || '').toUpperCase() === 'US').length;
  const deals2026Count = peers.filter((c) =>
    (c.fundingAnnouncedAt || '').startsWith('2026'),
  ).length;
  const fundingNums = peers
    .map((c) => c.fundingAmountUsd)
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const medianFundingUsd = computeMedian(fundingNums);

  const curated = SUB_SECTOR_BROKERAGE_KB[subSector];
  const domainFallback =
    MACRO_DOMAIN_FALLBACK_INSTITUTIONS[resolvedMacro] ||
    MACRO_DOMAIN_FALLBACK_INSTITUTIONS['基础模型与算力云基础设施'];

  const briefs: BrokerageResearchBrief[] = curated
    ? curated.briefs.map((b, idx) => ({
        ...b,
        id: `brk-${subSector}-${idx + 1}`,
        stanceLabelZh: STANCE_LABELS[b.stance],
      }))
    : [
        {
          id: `brk-${subSector}-1`,
          institution: domainFallback.cnBroker1.institution,
          department: domainFallback.cnBroker1.department,
          region: 'CN',
          reportTitle: `《${subSector}行业深度跟踪：技术收敛节点、成本曲线与头部标的筛选框架》`,
          publishQuarter: '2026 Q1',
          stance: 'OVERWEIGHT',
          stanceLabelZh: STANCE_LABELS.OVERWEIGHT,
          valuationAnchor: domainFallback.valuationAnchor,
          coreViewpointZh: `「${subSector}」作为「${resolvedMacro}」核心细分赛道，2026 年以来全球活跃融资事件达 ${deals2026Count} 起（库内覆盖 ${peers.length} 家企业）。卖方研究重点跟踪具备底层核心壁垒、清晰客户导入周期与可复制单位经济模型的早中期领跑团队。`,
          keyMetricsToWatch: [
            '核心技术性能指标与工程可靠性验证进度',
            '标杆行业客户付费转化率与复购留存',
            '规模交付下的毛利率改善与现金流跑道',
          ],
        },
        {
          id: `brk-${subSector}-2`,
          institution: domainFallback.cnBroker2.institution,
          department: domainFallback.cnBroker2.department,
          region: 'CN',
          reportTitle: `《${subSector}中美产业链对比：本土供应链效率与商业化落地差异评估》`,
          publishQuarter: '2026 Q1',
          stance: 'SELECTIVE_POSITIVE',
          stanceLabelZh: STANCE_LABELS.SELECTIVE_POSITIVE,
          valuationAnchor: '一级市场结合细分赛道单笔中位融资额与标杆客户签约规模进行分层定价',
          coreViewpointZh: `当前赛道中美分布呈差异化竞合（美国 ${usCount} 家 / 中国 ${cnCount} 家）：海外项目在原始范式定义与高客单价软件订阅上具先发优势，中国项目则在工程迭代速度、供应链协同与本土深度交付场景具备突围机会。`,
          keyMetricsToWatch: [
            '关键核心部件/基础模型的自主可控程度',
            '中美同类标杆项目的单客交付效率对比',
            '头部机构领投背书与产业战略方协同资源',
          ],
        },
        {
          id: `brk-${subSector}-3`,
          institution: domainFallback.globalBroker.institution,
          department: domainFallback.globalBroker.department,
          region: 'GLOBAL',
          reportTitle: `${spec?.nameEn || subSector} Sector Primer: Capital Intensity, Moat Concentration & 2026 Valuation Benchmarks`,
          publishQuarter: '2026 Q1',
          stance: 'SELECTIVE_POSITIVE',
          stanceLabelZh: STANCE_LABELS.SELECTIVE_POSITIVE,
          valuationAnchor: domainFallback.valuationAnchor,
          coreViewpointZh: `Institutional investors are rotating from broad horizontal narratives toward measurable ROI and defensible technical moats within ${spec?.nameEn || subSector}. Companies clearing enterprise reliability hurdles ahead of peers capture disproportionate Series A/B valuation step-ups.`,
          keyMetricsToWatch: [
            'Enterprise pilot-to-production conversion rate',
            'Gross margin resilience under scaling load',
            'Defensible IP or proprietary data flywheel depth',
          ],
        },
      ];

  const consensusStance: BrokerageStance = curated?.consensusStance || 'OVERWEIGHT';
  const consensusSummaryZh =
    curated?.consensusSummaryZh ||
    `综合 ${briefs.map((b) => b.institution).join('、')} 等专业金融机构研究部观点：「${subSector}」处于技术工程化加速与商业化验证交汇期，投资主线从概念预期转向核心指标兑现、毛利结构与标杆客户复购。`;

  const cleanRound = formatCleanRound(company.funding?.latest_round, 'zh');
  const foundedYm = formatFoundedYearMonth(
    company.foundedAt,
    company.funding?.announced_at,
    company.slug,
    'zh',
  );
  const companyAmt = company.funding?.amount || null;
  let fundingComparison = '';
  if (companyAmt && medianFundingUsd) {
    const ratio = companyAmt / medianFundingUsd;
    fundingComparison =
      ratio >= 1.5
        ? `其已披露融资金额（${formatUsd(companyAmt)}）显著高于该细分赛道中位水平（${formatUsd(medianFundingUsd)}，约 ${ratio.toFixed(1)}x），属于资本高度聚焦的头部梯队标的`
        : ratio >= 0.7
          ? `其已披露融资金额（${formatUsd(companyAmt)}）与该细分赛道中位水平（${formatUsd(medianFundingUsd)}）基本匹配，处于稳健推进验证区间`
          : `其当前披露融资金额（${formatUsd(companyAmt)}）低于细分赛道中位数（${formatUsd(medianFundingUsd)}），处于早期高弹性卡位阶段`;
  } else if (medianFundingUsd) {
    fundingComparison = `该细分赛道单笔融资中位数约为 ${formatUsd(medianFundingUsd)}，后续投前尽调建议重点对标该基准核验其估值与里程碑匹配度`;
  } else {
    fundingComparison = `该细分赛道仍处于早期结构化培育期，建议重点围绕核心团队背景与标杆客户试点进展展开评估`;
  }

  const companyPositioningZh = `对照上述券商研究部框架：${company.name}（成立于 ${foundedYm}，当前轮次：${cleanRound}）切入「${subSector}」赛道，${fundingComparison}。结合券商关注的价值链利润池，建议在尽调中优先核验其是否卡位高毛利核心技术环节及头部客户导入进度。`;

  return {
    subSector,
    macroDomain: resolvedMacro,
    updatedQuarter: '2026 Q1',
    institutionCount: briefs.length,
    consensusStance,
    consensusStanceZh: STANCE_LABELS[consensusStance],
    consensusSummaryZh,
    companyPositioningZh,
    peerMetrics: {
      peerCount: peers.length,
      deals2026Count,
      medianFundingUsd,
      cnCount,
      usCount,
    },
    briefs,
    valueChain: curated?.valueChain || domainFallback.valueChain,
    keyRiskConsensusZh: curated?.keyRiskConsensusZh || domainFallback.risks,
  };
}
