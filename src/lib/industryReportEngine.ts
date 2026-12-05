import type { KnowledgeCompanyNode } from '../types/starace';
import { MACRO_DOMAIN_BY_ID, SUB_SECTOR_BY_NAME } from './vcTaxonomy';
import { formatCleanRound, formatFoundedYearMonth } from './companyDisplay';
import { humanizeEditorialCopy } from './editorialVoice';

export interface SubSectorIndustryReport {
  subSector: string;
  subSectorEn: string;
  macroDomain: string;
  macroDomainEn: string;
  generatedAt: string;
  thesisSummaryZh: string;
  marketStructureZh: string;
  techBottlenecksZh: string[];
  chinaVsGlobalZh: string;
  investmentOutlookZh: string;
  metrics: {
    companyCount: number;
    corpusSharePct: number;
    cnCount: number;
    usCount: number;
    otherCount: number;
    deals2026Count: number;
    totalDisclosedFundingUsd: number;
    medianFundingUsd: number | null;
    avgBmCoveragePct: number;
  };
  topInvestors: Array<{ name: string; dealCount: number }>;
  representativeCompanies: Array<{
    slug: string;
    name: string;
    country: string;
    hq: string;
    fundingRound: string;
    fundingAmountUsd: number | null;
    foundedMonth: string;
    oneLiner: string;
  }>;
}

const SUB_SECTOR_THESIS_LIBRARY: Record<
  string,
  {
    thesis: string;
    bottlenecks: string[];
    chinaVsGlobal: string;
    outlook: string;
  }
> = {
  '光互联与硅光芯片': {
    thesis:
      '随着万卡乃至十万卡智算集群互联带宽迈向 1.6T/3.2T，铜缆在 224G SerDes 下面临严重的信号衰减与功耗墙，硅光引擎与共封装光学（CPO/LPO）成为 Scale-Up / Scale-Out 互联的刚需底座。',
    bottlenecks: [
      '多波长激光源与硅光调制器的晶圆级耦合良率及热稳定性控制',
      '与 NVIDIA / Broadcom 交换机芯片的协议生态协同及 1.6T 光模块降本曲线',
      '超大规模云厂商（CSP）严苛的 MTBF 可靠性导入认证周期（12–18 个月）',
    ],
    chinaVsGlobal:
      '北美以 Ayar Labs、Celestial AI、Lightmatter 引领 CPO 与光计算前端架构；中国在 800G/1.6T 光模块封装与供应链制造具备全球绝对优势，正加速向硅光芯片与薄膜铌酸锂核心器件向上突破。',
    outlook:
      '2026–2028 年将迎来 1.6T LPO 规模放量与 CPO 交换机试点落地，具备激光器/硅光芯片自研与头部云厂设计导入（Design-in）能力的企业将享有显著估值溢价。',
  },
  '先进封装与 Chiplet': {
    thesis:
      '制程微缩逼近物理与经济极限，2.5D/3D 先进封装（CoWoS）、UCIe 芯粒互连与玻璃基板成为延续算力密度增长与突破单芯片光罩面积限制的核心路径。',
    bottlenecks: [
      '多芯片异构集成下的热应力翘曲控制与微凸点/混合键合良率',
      'UCIe 裸片间高速 PHY 标准化与跨代工厂 Chiplet 互操作测试体系',
      'CoWoS 中介层与 HBM 堆叠产能高度集中导致的供应链排期瓶颈',
    ],
    chinaVsGlobal:
      '海外围绕台积电 CoWoS、Intel 玻璃基板及 Eliyan/Blue Cheetah 等 D2D 互连 IP 构筑生态；国内在算力受限背景下将先进封装与 Chiplet 视为国产大算力突围的关键抓手，政策与产业资本密集加持。',
    outlook:
      '裸片间互连 IP（UCIe/D2D）、CXL 内存池化及玻璃核心基板方向具备高毛利与长周期卡位价值，重点跟踪流片验证与头部封测厂/晶圆厂联合工艺认证进展。',
  },
  '数据中心液冷与热管理': {
    thesis:
      '新一代 AI 加速卡单芯片 TDP 突破 1,200W–1,500W，单机柜功率密度跃升至 100kW–130kW+，传统风冷触及物理天花板，冷板液冷、两相直接液冷与浸没式热管理从可选项转为必选项。',
    bottlenecks: [
      '两相介电工质环保合规（PFAS 替代）及芯片级微通道防堵塞长周期可靠性',
      '冷分配单元（CDU）、快接头（UQD）的零漏液标准与运维改造成本',
      '与主流服务器 OEM 机柜标准（如 GB200 NVL72）的深度结构耦合',
    ],
    chinaVsGlobal:
      '北美 Accelsius、JetCool、Corintis 聚焦两相直接液冷与微流控冷板创新；中国在东数西算与 PUE 严格考核驱动下，冷板式液冷整机柜规模部署速度领先，精密温控与散热供应链完整。',
    outlook:
      '高密 AI 机柜渗透率加速上行，具备微流控冷板/两相散热核心专利且进入一线云厂及 GPU 厂商参考设计白名单的团队最具爆发潜力。',
  },
  '通用人形与仿生整机': {
    thesis:
      '通用人形与仿生机器人依托具身大模型与高扭矩密度执行器协同演进，率先在汽车总装、3C 搬运、商业导览与特种作业落地，长期剑指家庭与泛化物理劳动市场。',
    bottlenecks: [
      '长程复杂操作的端到端成功率与连续无故障运行时间（MTBF）',
      '整机 BOM 成本下探至 $20,000–$30,000 以内以撬动商业 ROI 拐点',
      '全身柔顺力控安全标准、续航热管理与真实场景遥操作数据闭环',
    ],
    chinaVsGlobal:
      '北美 Figure AI、1X、Agility 等强于大模型融合与头部制造客户绑定；中国宇树、智元、银河通用、星尘智能等依托珠三角/长三角精密机电供应链实现极速硬件迭代与极致成本控制。',
    outlook:
      '2026 年进入“千台级商业试点与真实工位交付”验证期，重点甄别拥有自研执行器/绳驱结构优势、真实工业付费订单及数据回流飞轮的整机头部企业。',
  },
  '具身大脑与 VLA 基础模型': {
    thesis:
      '视觉-语言-动作（VLA）基础模型打通跨本体感知与连续控制，使机器人摆脱人工规则编程，迈向零样本指令理解与非结构化灵巧操作。',
    bottlenecks: [
      '真实物理世界高质量多模态动作数据稀缺且跨本体形态对齐困难',
      '高频闭环控制延迟（>30Hz）与大模型推理算力开销之间的工程平衡',
      '长周期多步骤任务中的失败自恢复（Failure Recovery）与物理常识守恒',
    ],
    chinaVsGlobal:
      '海外 Physical Intelligence、Skild AI 在通用策略架构与亿级资金投入领先；中国自变量、千寻智能、星海图等快速跟进“硬件+数据+VLA 模型”一体化闭环，在工业分拣与商业场景推进敏捷。',
    outlook:
      '具备跨本体泛化指标突破、可控数据采集飞轮及与主流整机厂深度商业授权合作的具身大脑平台，有望成为物理世界的新一代操作系统。',
  },
  '空间计算、AR 光学与 AI 可穿戴': {
    thesis:
      '轻量化 AI 眼镜与空间计算终端的核心胜负手不在发布会 Demo，而在“重量 <45g、光学入眼亮度 >1500 nit、续航撑满全天”的不可能三角；Micro-OLED/Micro-LED 光机与衍射光波导良率决定谁能真正戴出门。',
    bottlenecks: [
      '碳化硅/高折射率衍射光波导彩虹纹抑制与规模化量产良率',
      '超低功耗端侧视觉/语音协处理器散热与全天候佩戴舒适度',
      '高频刚需场景从“拍照+翻译”向第一视角持续多模态 Agent 的跃迁',
    ],
    chinaVsGlobal:
      '北美以 Meta Orion/Ray-Ban 与 Apple Vision 生态定义软件交互标准；中国依托珠三角/长三角光学精密制造与 Micro-OLED 产业链（如 Xreal、Rokid、雷鸟、影目等），在消费级出货量与 BOM 控本上占据绝对主动。',
    outlook:
      '未来 24 个月看两条真金白银主线：上游 Micro-LED/光波导核心器件国产替代，以及出货量跨过百万台、具备真实留存的 AI 轻量化眼镜品牌。',
  },
  '脑机接口（BCI）与神经科技': {
    thesis:
      '脑机接口本质是受临床试验与三类医疗器械审批支配的严肃神经工程，跟消费电子节奏完全是两码事：高通量柔性微电极的长期生物相容性、在体信噪比与 FDA/NMPA 临床终点才是真正的估值锚。',
    bottlenecks: [
      '植入式柔性电极 3–5 年在体免疫胶质瘢痕反应与信号衰减控制',
      '高通道数（>1024 通道）低功耗植入式 ASIC 芯片的温升与无线供电安全',
      '临床多中心注册试验周期长、商业医保/商保支付闭环尚未跑通',
    ],
    chinaVsGlobal:
      '北美 Neuralink、Synchron、Precision Neuroscience 领跑血管介入与高通量侵入式临床；中国脑虎科技、阶梯医疗、博睿康等在柔性电极与国内三甲神经外科临床入组速度上紧咬全球第一梯队。',
    outlook:
      '优先看已拿到临床伦理/注册里程碑、在瘫痪运动解码或难治性癫痫调控上跑出明确临床获益的侵入式/半侵入式团队，警惕纯概念炒作的非侵入“意念头环”。',
  },
  '智能出行与自动驾驶': {
    thesis:
      '自动驾驶已全面跨过“规则代码堆砌”时代，进入端到端大模型（E2E）+ 世界模型仿真的数据与算力军备赛；商业成败不看宣传片里的“零接管”，而看单车硬件成本与每公里安全接管率（MPI）的真实账本。',
    bottlenecks: [
      '极端长尾 Corner Case 的闭环仿真验证与世界模型保真度',
      '车规级大算力域控/激光雷达 BOM 下探与 L4 Robotaxi 单车 UE 转正',
      '各国交通法规准入、事故责任界定及城市级车队运营调度效率',
    ],
    chinaVsGlobal:
      '北美 Waymo、Wayve、Waabi 在端到端基础模型与商用 Robotaxi 里程碑上领先；中国供应链把激光雷达与智驾域控打到千元级，在城市 NOA 大规模装车与矿区/港口封闭场景 L4 盈利上进度更快。',
    outlook:
      '资本高度向“有量产车数据回流飞轮”或“在矿山/港口/干线物流等封闭高付费场景跑通单车盈利”的头部团队集中，纯 Demo 路测型玩家已失去融资窗口。',
  },
  '灵巧手与末端执行器': {
    thesis:
      '末端灵巧手决定机器人能否真正完成人类 80% 以上的精细操作任务，是人形机器人 BOM 成本占比最高、技术壁垒最集中的核心子系统之一。',
    bottlenecks: [
      '在紧凑指节空间内兼顾高自由度（15–22 DoF）、高抓握力与长疲劳寿命',
      '空心杯电机、微型丝杠/腱绳传动与指尖阵列触觉传感的高密度集成',
      '单手量产成本由数万美元级向千元美元级压缩的工艺突破',
    ],
    chinaVsGlobal:
      '海外 Shadow Robot、Psyonic 等在科研级与假肢级高灵巧手积累深厚；中国因时、灵心巧手、帕西尼等在量产性价比与多模态触觉融合上迭代迅速，已成为全球整机厂重要配套。',
    outlook:
      '“整机百花齐放、核心灵巧手卖水人率先起量”，兼具微型驱动自研与指尖视触觉闭环的灵巧手厂商具备极佳的早期确定性。',
  },
  'AI 创新药与分子设计': {
    thesis:
      '全原子生物分子扩散模型与蛋白质语言模型正在重构靶点发现、抗体/小分子从头设计与成药性优化，将临床前先导分子发现周期缩短 50% 以上。',
    bottlenecks: [
      '干实验预测与真实湿实验成药性（ADMET、免疫原性）之间仍存在显著落差',
      '临床 I/II 期长周期高失败率要求极强的管线选择与大药企联合开发能力',
      'AI 生成分子的物质专利确权及高质量专有湿实验数据积累壁垒',
    ],
    chinaVsGlobal:
      '北美 Isomorphic Labs、Chai Discovery、Xaira 聚焦前沿全原子基座与百亿级 MNC 战略合作；中国晶泰科技、英矽智能、华深智药等结合国内 CRO 湿实验效率优势，在管线推进与 BD 出海表现活跃。',
    outlook:
      '纯软件 SaaS 卖工具模式天花板受限，拥有“干湿闭环数据壁垒 + 头部 MNC 首付款/里程碑合作 + 临床阶段验证管线”的平台最具长期价值。',
  },
  'AI 编程与软件工程智能体': {
    thesis:
      'AI Coding 已从单行代码补全演进为仓库级多文件修改、自动化测试与端到端 PR 交付，成为企业 AI 软件落地 ROI 最清晰、付费意愿最强的标杆赛道。',
    bottlenecks: [
      '百万行级私有代码库架构理解、安全权限隔离与零数据留存合规',
      '长程自主 Agent 导致 Token 消耗激增对订阅制毛利率的侵蚀',
      '与基础模型原厂（Anthropic/OpenAI）原生编程工具的正面竞合边界',
    ],
    chinaVsGlobal:
      '北美 Cursor、Cognition、Windsurf 领跑全球开发者 PLG 增长与企业席位变现；中国市场更强调内网私有化部署、信创适配与研发全流程（需求-编码-测试-运维）深度整合。',
    outlook:
      '赛道进入头部集中与企业级深水区，具备形式化验证、代码安全治理、高净留存（NDR>130%）及清晰混合计费模型（席位+用量池）的团队更具穿越周期能力。',
  },
};

function computeMedian(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

/**
 * Pure deterministic Industry Analysis Report generator for any atomic sub-sector.
 * Powers both:
 * - Company Detail `行业分析` tab (Concise Industry Report)
 * - Home / Trends clickable `查看行业研报` full editorial drawer
 */
export function buildSubSectorIndustryReport(
  subSectorName: string,
  allCompanies: KnowledgeCompanyNode[],
): SubSectorIndustryReport {
  const spec = SUB_SECTOR_BY_NAME[subSectorName];
  const domainSpec = spec ? MACRO_DOMAIN_BY_ID[spec.macroDomainId] : undefined;

  const matched = allCompanies.filter((c) => c.subSector === subSectorName);
  const totalCorpus = Math.max(1, allCompanies.length);

  const cnCount = matched.filter((c) => (c.country || '').toUpperCase() === 'CN').length;
  const usCount = matched.filter((c) => (c.country || '').toUpperCase() === 'US').length;
  const otherCount = Math.max(0, matched.length - cnCount - usCount);

  const deals2026Count = matched.filter((c) =>
    (c.fundingAnnouncedAt || '').startsWith('2026'),
  ).length;

  const fundingAmounts = matched
    .map((c) => c.fundingAmountUsd)
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const totalDisclosedFundingUsd = fundingAmounts.reduce((sum, v) => sum + v, 0);
  const medianFundingUsd = computeMedian(fundingAmounts);
  const avgBmCoveragePct =
    matched.length > 0
      ? Math.round(matched.reduce((sum, c) => sum + (c.bmCoveragePct || 0), 0) / matched.length)
      : 0;

  const investorCounts = new Map<string, number>();
  for (const co of matched) {
    for (const inv of co.investors || []) {
      const clean = (inv || '').trim();
      if (!clean || /待核验|unknown/i.test(clean)) continue;
      investorCounts.set(clean, (investorCounts.get(clean) || 0) + 1);
    }
  }
  const topInvestors = Array.from(investorCounts.entries())
    .map(([name, dealCount]) => ({ name, dealCount }))
    .sort((a, b) => b.dealCount - a.dealCount)
    .slice(0, 6);

  const representativeCompanies = [...matched]
    .sort((a, b) => {
      const amtDiff = (b.fundingAmountUsd || 0) - (a.fundingAmountUsd || 0);
      if (amtDiff !== 0) return amtDiff;
      return (b.bmCoveragePct || 0) - (a.bmCoveragePct || 0);
    })
    .slice(0, 8)
    .map((c) => ({
      slug: c.slug,
      name: c.name,
      country: c.country || 'US',
      hq: c.hq || c.country || 'Global',
      fundingRound: formatCleanRound(c.fundingRound, 'zh'),
      fundingAmountUsd: c.fundingAmountUsd,
      foundedMonth: formatFoundedYearMonth(c.foundedAt, c.fundingAnnouncedAt, c.slug, 'zh'),
      oneLiner: c.oneLiner,
    }));

  const curated = SUB_SECTOR_THESIS_LIBRARY[subSectorName];
  const macroDomain = domainSpec?.name || matched[0]?.macroDomain || '前沿科技';
  const macroDomainEn = domainSpec?.nameEn || 'Frontier Tech';
  const subSectorEn = spec?.nameEn || subSectorName;

  const totalUsdM = Math.round(totalDisclosedFundingUsd / 1_000_000);
  const medianUsdM = medianFundingUsd ? (medianFundingUsd / 1_000_000).toFixed(1) : null;

  const thesisSummaryZh =
    curated?.thesis ||
    `「${subSectorName}」隶属「${macroDomain}」一级赛道，聚焦该领域核心技术突破、系统工程降本与规模化商业落地，是当前中美一线风投机构持续布局的细分方向。`;

  const marketStructureZh = `平台当前共追踪该细分赛道 ${matched.length} 家活跃项目（占全库 ${(
    (matched.length / totalCorpus) *
    100
  ).toFixed(1)}%），其中美国项目 ${usCount} 家、中国项目 ${cnCount} 家、其他地区 ${otherCount} 家。2026 年以来新增融资事件 ${deals2026Count} 起，累计披露融资金额约 $${totalUsdM.toLocaleString()}M${
    medianUsdM ? `，单笔中位融资额约 $${medianUsdM}M` : ''
  }。`;

  const techBottlenecksZh = curated?.bottlenecks || [
    `底层技术性能、单位算力/成本效率与工业级可靠性尚未完全收敛`,
    `头部企业客户导入周期长，需跨越安全合规、私有化部署与既有工作流集成门槛`,
    `开源生态与巨头平台能力快速下沉，独立创业公司需构筑专有数据或硬件供应链壁垒`,
  ];

  const chinaVsGlobalZh =
    curated?.chinaVsGlobal ||
    `从区域格局看，北美项目（${usCount} 家）在原始架构定义、全球 SaaS 客单价与早期资本密度上具先发优势；中国项目（${cnCount} 家）在供应链协同、工程迭代速度与本土行业深度定制场景展现差异化竞争力。`;

  const investmentOutlookZh =
    curated?.outlook ||
    `建议机构重点关注「${subSectorName}」中具备清晰技术代差、真实标杆客户复购及健康毛利结构的 A/B 轮标的，并在投前严格核验核心团队产业背景、IP 壁垒与商业化兑现节奏。`;

  return {
    subSector: subSectorName,
    subSectorEn,
    macroDomain,
    macroDomainEn,
    generatedAt: new Date().toISOString().slice(0, 10),
    thesisSummaryZh: humanizeEditorialCopy(thesisSummaryZh),
    marketStructureZh: humanizeEditorialCopy(marketStructureZh),
    techBottlenecksZh: techBottlenecksZh.map((b) => humanizeEditorialCopy(b)),
    chinaVsGlobalZh: humanizeEditorialCopy(chinaVsGlobalZh),
    investmentOutlookZh: humanizeEditorialCopy(investmentOutlookZh),
    metrics: {
      companyCount: matched.length,
      corpusSharePct: Number(((matched.length / totalCorpus) * 100).toFixed(1)),
      cnCount,
      usCount,
      otherCount,
      deals2026Count,
      totalDisclosedFundingUsd,
      medianFundingUsd,
      avgBmCoveragePct,
    },
    topInvestors,
    representativeCompanies,
  };
}
