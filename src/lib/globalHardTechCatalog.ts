import type { AiCategory } from '../types/starace';
import type { EarlyStageSeedEntry } from './earlyStageCatalog';
import { humanizeEditorialCopy } from './editorialVoice';
import {
  evaluateExitExclusion,
  gradeDealConfidence,
  matchGlobalTop300Institutions,
  normalizeGlobalStage,
  parseMultiCurrencyAmountToUsd,
  type DealConfidenceGrade,
  type GlobalHardTechRegion,
} from './globalHardTechInstitutions';

export interface GlobalHardTechCatalogItem {
  slug: string;
  name: string;
  region: GlobalHardTechRegion;
  country: string;
  hq: string;
  foundedAt: string;
  announcedAt: string;
  roundRaw: string;
  amountRaw: string;
  valuationRaw?: string;
  aiCategory: AiCategory;
  sector: string;
  investors: string[];
  otherInvestors?: string[];
  oneLiner: string;
  highlights?: string;
  shareholders?: string;
  founderBackground?: string;
  confidenceGrade?: DealConfidenceGrade;
  techStack: string[];
  websiteUrl: string;
  sourceLabel: string;
  isSupplementary?: boolean;
}

/**
 * Audited 2024-01 ~ 2026-11 Global 6-Region Hard-Tech Benchmark Catalog (CN / US / EU / JP / KR / IL).
 * 100% aligned with the 281-page benchmark registry: 190 Main Projects + 22 Supplementary Projects = 212 Total.
 * Strictly excludes all 33 audited IPO / M&A / Bankrupt / Non-Hard-Tech entities, and maps every project
 * onto our 8-Domain x 51-Atomic-SubSector Institutional VC Taxonomy.
 */
export const GLOBAL_HARDTECH_BENCHMARK_CATALOG: GlobalHardTechCatalogItem[] = [
  {
    "slug": "tenna-systems-il",
    "name": "Tenna Systems",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2023",
    "announcedAt": "2026-02-15",
    "roundRaw": "Seed",
    "amountRaw": "1350万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "防务科技与自主安全系统",
    "investors": [
      "Costanoa Ventures",
      "Fresh Fund",
      "SOSA Ventures",
      "Viola Ventures",
      "1948 Ventures",
      "FreshFund",
      "Pitango",
      "Grove Ventures",
      "Vertex Ventures Israel"
    ],
    "oneLiner": "软件化射频频谱情报平台，实时监测、分类与定位干扰源",
    "techStack": [
      "High-Speed Interconnect",
      "RF Silicon",
      "AI Networking Hardware"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "Calcalist、startupim",
    "highlights": "2026年2月种子轮1350万美元；SOSA与Viola参投",
    "shareholders": "Costanoa、Fresh Fund、SOSA、Viola、1948 Ventures",
    "founderBackground": "Avner Bendheim（CEO）、Gabriel Bendheim（COO）、Ronen Shatz（CTO）",
    "otherInvestors": [
      "Costanoa Ventures",
      "FreshFund",
      "1948 Ventures"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "altrove-materials-fr",
    "name": "altrove",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 巴黎",
    "foundedAt": "2024",
    "announcedAt": "2025-10-15",
    "roundRaw": "Seed",
    "amountRaw": "1000万美元",
    "aiCategory": "HYBRID",
    "sector": "AI4S 物理仿真与新材料发现",
    "investors": [
      "Alven",
      "Bpifrance",
      "Contrarian Ventures",
      "Emblem",
      "Entrepreneur First"
    ],
    "oneLiner": "AI+自动化实验室开发稀土替代材料",
    "techStack": [
      "AI Materials Discovery",
      "Robotic Synthesis Lab",
      "Rare-Earth Free"
    ],
    "websiteUrl": "https://altrove.ai",
    "sourceLabel": "Alven、Axios",
    "highlights": "2025年融资1000万美元；Alven领投；EF孵化",
    "shareholders": "Alven、Bpifrance、Contrarian、Emblem、EntrepreneurFirst",
    "founderBackground": "Thibaud Martin（CEO）、Joonatan Laulainen（CTO）",
    "otherInvestors": [
      "Contrarian Ventures",
      "Emblem"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "motionanalytics-il",
    "name": "MotionAnalytics",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 贝尔谢巴",
    "foundedAt": "2024",
    "announcedAt": "2025-08-15",
    "roundRaw": "Pre-seed",
    "amountRaw": "100万美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "InNegev"
    ],
    "oneLiner": "基于步态/生物力学的视频身份识别MotionID",
    "techStack": [
      "AI生物识别",
      "供应链、教育、人力与垂直行业 SaaS",
      "AI4S BioPharma"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "InNegev、PitchBook",
    "highlights": "2025年预种子100万美元；本-古里安大学20年研究",
    "shareholders": "InNegev",
    "founderBackground": "Adi Natan（CEO）、Raziel Riemer（CSO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "thinking-machines-lab",
    "name": "Thinking Machines Lab",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2024",
    "announcedAt": "2025-06-15",
    "roundRaw": "种子轮",
    "amountRaw": "20亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Andreessen Horowitz",
      "Accel",
      "AMD Ventures",
      "CiscoInvestments",
      "Conviction",
      "Jane Street",
      "JaneStreet",
      "NVIDIA NVentures"
    ],
    "oneLiner": "面向人机协作的多模态AI模型与产品，强调可定制与开放研究",
    "techStack": [
      "Frontier LLM",
      "Multimodal Alignment",
      "Science AI"
    ],
    "websiteUrl": "https://thinkingmachines.ai",
    "sourceLabel": "公司公告、TFN",
    "valuationRaw": "120亿美元",
    "highlights": "成立一年即获20亿美元种子轮，估值120亿美元；团队来自OpenAI",
    "shareholders": "a16z、Accel、AMD、Cisco、Jane Street等",
    "founderBackground": "Mira Murati（前OpenAI CTO）、Barret Zoph、John Schulman等",
    "otherInvestors": [
      "AMD Ventures",
      "CiscoInvestments",
      "Conviction",
      "JaneStreet"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "tenzai-il",
    "name": "Tenzai",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2024",
    "announcedAt": "2025-05-15",
    "roundRaw": "种子轮",
    "amountRaw": "7500万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Sequoia Capital",
      "Index Ventures",
      "Cyberstarts",
      "Greylock",
      "Battery Ventures",
      "Glilot Capital"
    ],
    "oneLiner": "AI驱动的自动化渗透测试",
    "techStack": [
      "Autonomous Pentesting",
      "AI Security Agent",
      "AppSec"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "Ctech",
    "highlights": "2025年最大种子轮之一；团队来自Unit 8200",
    "shareholders": "Sequoia、Index、Cyberstarts等",
    "founderBackground": "Pavel Gurvich等",
    "confidenceGrade": "A"
  },
  {
    "slug": "foresee-genomics-il",
    "name": "Foresee Genomics",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 海法/旧金山",
    "foundedAt": "2019",
    "announcedAt": "2025-01-15",
    "roundRaw": "SAFE",
    "amountRaw": "130万美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "GoodPaper Ventures",
      "MindUP（孵化）"
    ],
    "oneLiner": "面向中小实验室的下一代测序NGS试剂、流程与生信工具",
    "techStack": [
      "基因测序",
      "供应链、教育、人力与垂直行业 SaaS",
      "AI4S BioPharma"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "PRWeb、MindUP",
    "highlights": "2025年1月完成130万美元SAFE；MindUP孵化；启动美国市场",
    "shareholders": "GoodPaper Ventures、MindUP",
    "founderBackground": "Roi Feingersch（创始人/CTO）、Margalit Tocher（CEO）",
    "otherInvestors": [
      "GoodPaper Ventures"
    ],
    "confidenceGrade": "C"
  },
  {
    "slug": "terra-labo-jp",
    "name": "Terra Labo",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 春日井",
    "foundedAt": "2014",
    "announcedAt": "2024-12-15",
    "roundRaw": "Seed",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "低空经济、eVTOL 与商用无人机",
    "investors": [
      "Leave a Nest Capital"
    ],
    "oneLiner": "长航时无人机灾害管理系统，三维数据采集与多机构共享",
    "techStack": [
      "无人机",
      "低空经济、eVTOL 与商用无人机",
      "Low-Altitude / eVTOL"
    ],
    "websiteUrl": "https://prtimes.jp",
    "sourceLabel": "Leave a Nest",
    "highlights": "2024年12月获Leave a Nest投资；东海地区韧性项目",
    "shareholders": "Leave a Nest Capital",
    "founderBackground": "Takahide Matsuura（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "zest-kr",
    "name": "ZEST",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2024",
    "announcedAt": "2024-12-15",
    "roundRaw": "Pre-seed",
    "amountRaw": "未披露",
    "aiCategory": "AI_SOFTWARE",
    "sector": "数据基础设施与现代数据库",
    "investors": [
      "SparkLabs"
    ],
    "oneLiner": "AI绿色建材数据库与BuildChain碳管理平台",
    "techStack": [
      "绿色建筑",
      "数据基础设施与现代数据库"
    ],
    "websiteUrl": "https://platum.kr",
    "sourceLabel": "WOWTALE",
    "highlights": "2024年12月获SparkLabs预种子投资",
    "shareholders": "SparkLabs",
    "founderBackground": "Hogeon Jung（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "snow-polymer-il",
    "name": "Snow Polymer",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 贝尔谢巴",
    "foundedAt": "2024",
    "announcedAt": "2024-12-15",
    "roundRaw": "Pre-seed",
    "amountRaw": "80万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "InNegev"
    ],
    "oneLiner": "将工业有机废料转化为可降解聚合物",
    "techStack": [
      "生物材料",
      "供应链、教育、人力与垂直行业 SaaS",
      "AI4S BioPharma"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "InNegev",
    "highlights": "2024年预种子80万美元；InNegev孵化",
    "shareholders": "InNegev",
    "founderBackground": "Sharon Raymond（CEO）、Shai Garty（CTO）",
    "confidenceGrade": "C"
  },
  {
    "slug": "h-company-fr",
    "name": "H Company",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 巴黎",
    "foundedAt": "2024",
    "announcedAt": "2024-11-15",
    "roundRaw": "种子轮",
    "amountRaw": "2.2亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "Agent 编排、运行时与沙盒",
    "investors": [
      "Accel",
      "Bpifrance",
      "Amazon",
      "Eric Schmidt",
      "UiPath",
      "Samsung Ventures",
      "FirstMark"
    ],
    "oneLiner": "面向企业的AI Agent与自动化操作模型",
    "techStack": [
      "Action Foundation Model",
      "Computer Use Agent",
      "Enterprise Automation"
    ],
    "websiteUrl": "https://www.hcompany.ai",
    "sourceLabel": "公司公告",
    "highlights": "成立数月获2.2亿美元种子轮；团队来自DeepMind",
    "shareholders": "Accel、Bpifrance、Amazon、Eric Schmidt等",
    "founderBackground": "Charles Kantor（前DeepMind）、Laurent Sifre等",
    "otherInvestors": [
      "Amazon",
      "Eric Schmidt"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "linkup-eu",
    "name": "Linkup",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 巴黎",
    "foundedAt": "2024",
    "announcedAt": "2024-11-15",
    "roundRaw": "Seed",
    "amountRaw": "300万欧元",
    "aiCategory": "HYBRID",
    "sector": "企业协同、知识检索与设计软件",
    "investors": [
      "Seedcamp",
      "Axeleo Capital",
      "Motier Ventures",
      "KimaVentures",
      "MotierVentures",
      "Kima Ventures"
    ],
    "oneLiner": "面向AI代理的互联网搜索与内容访问API",
    "techStack": [
      "AI搜索基础设施",
      "企业协同、知识检索与设计软件"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Seedcamp",
    "highlights": "2024年11月融资300万欧元；Seedcamp领投",
    "shareholders": "Seedcamp、Axeleo、Motier、Kima",
    "founderBackground": "Philippe Mizrahi（CEO）、Denis Charrier、BorisToledano",
    "otherInvestors": [
      "Axeleo Capital",
      "MotierVentures",
      "Kima Ventures"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "arcjet-eu",
    "name": "Arcjet",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 伦敦",
    "foundedAt": "2023",
    "announcedAt": "2024-09-15",
    "roundRaw": "Seed",
    "amountRaw": "360万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "云安全与软件供应链安全",
    "investors": [
      "Andreessen Horowitz",
      "Seedcamp"
    ],
    "oneLiner": "开发者优先的运行时应用安全SDK",
    "techStack": [
      "网络安全",
      "云安全与软件供应链安全",
      "Defense & Security"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Seedcamp",
    "highlights": "2024年9月融资360万美元；a16z领投",
    "shareholders": "a16z、Seedcamp",
    "founderBackground": "David Mytton（CEO）",
    "confidenceGrade": "A"
  },
  {
    "slug": "pickommerce-il",
    "name": "Pickommerce",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 佩塔提克瓦",
    "foundedAt": "2022",
    "announcedAt": "2024-09-15",
    "roundRaw": "Seed",
    "amountRaw": "340万美元",
    "aiCategory": "HYBRID",
    "sector": "工业、物流与特种作业机器人",
    "investors": [
      "IL Ventures",
      "InNegev",
      "Fusion VC",
      "Israel InnovationAuthority",
      "ZIM Ventures",
      "Ilia VC",
      "2B Angels"
    ],
    "oneLiner": "自主拣选包装机器人PickoBot，面向仓储物流",
    "techStack": [
      "AI Picking Robot",
      "3D Vision Grasping",
      "Warehouse Automation"
    ],
    "websiteUrl": "https://www.pickommerce.com",
    "sourceLabel": "PR Newswire",
    "highlights": "2024年9月融资340万美元；InNegev孵化；已落地农场与物流客户",
    "shareholders": "IL Ventures、InNegev、Fusion VC、以色列创新局、ZIMVentures",
    "founderBackground": "Kfir Nissim（CEO）、Amir Shapiro（CTO）",
    "otherInvestors": [
      "IL Ventures",
      "Israel InnovationAuthority",
      "ZIM Ventures"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "lodestar-eu",
    "name": "Lodestar",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 伦敦",
    "foundedAt": "2023",
    "announcedAt": "2024-07-15",
    "roundRaw": "Pre-seed",
    "amountRaw": "250万美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Inflection.xyz",
      "Lunar Ventures"
    ],
    "oneLiner": "卫星在轨巡检、维护与维修机器人臂",
    "techStack": [
      "太空机器人",
      "供应链、教育、人力与垂直行业 SaaS",
      "Commercial Space",
      "Robotics"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "TechCrunch",
    "highlights": "2024年7月预种子250万美元；EF孵化",
    "shareholders": "Inflection、Lunar、Entrepreneur First",
    "founderBackground": "Thomas Santini（CEO）、Neil Buchanan",
    "otherInvestors": [
      "Inflection.xyz",
      "Lunar Ventures"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "recurse-ml-eu",
    "name": "Recurse ML",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 伦敦",
    "foundedAt": "2023",
    "announcedAt": "2024-07-15",
    "roundRaw": "Seed",
    "amountRaw": "300万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Seedcamp",
      "Playfair Capital"
    ],
    "oneLiner": "面向大型代码库维护的机器学习自动化",
    "techStack": [
      "AI编程",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Seedcamp",
    "highlights": "2024年7月融资300万美元；Seedcamp与Playfair联合领投",
    "shareholders": "Seedcamp、Playfair、Entrepreneur First",
    "founderBackground": "Jack Jackson（CEO）、Armins Stepanjans",
    "otherInvestors": [
      "Playfair Capital"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "syntetica-eu",
    "name": "Syntetica",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 巴黎",
    "foundedAt": "2023",
    "announcedAt": "2024-07-15",
    "roundRaw": "Seed",
    "amountRaw": "420万欧元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "EQT Ventures"
    ],
    "oneLiner": "尼龙混纺化学解聚回收工艺",
    "techStack": [
      "纺织回收",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "EQT Ventures、Vestbee",
    "highlights": "2024年7月融资420万欧元；EF巴黎项目孵化",
    "shareholders": "EQT Ventures、Entrepreneur First",
    "founderBackground": "Marco Bertone（CEO）、Louis Monsigny（CTO）",
    "confidenceGrade": "A"
  },
  {
    "slug": "evolutionaryscale",
    "name": "EvolutionaryScale",
    "region": "US",
    "country": "US",
    "hq": "美国 · 纽约",
    "foundedAt": "2023",
    "announcedAt": "2024-06-15",
    "roundRaw": "种子轮",
    "amountRaw": "1.42亿美元",
    "aiCategory": "HYBRID",
    "sector": "AI 创新药与分子设计",
    "investors": [
      "Nat Friedman",
      "Daniel Gross",
      "Lux Capital",
      "Amazon",
      "NVIDIA",
      "NVIDIA NVentures",
      "AWS"
    ],
    "oneLiner": "蛋白质语言模型ESM3与生物设计平台",
    "techStack": [
      "ESM3",
      "Generative Protein Design",
      "AI4S Biology"
    ],
    "websiteUrl": "https://www.evolutionaryscale.ai",
    "sourceLabel": "公司公告",
    "highlights": "2024年种子轮1.42亿美元；ESM3可生成新蛋白质",
    "shareholders": "Nat Friedman、Daniel Gross、Lux、Amazon、NVIDIA等",
    "founderBackground": "Alexander Rives（前Meta FAIR蛋白质团队负责人）",
    "otherInvestors": [
      "Nat Friedman",
      "Daniel Gross",
      "Amazon"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "lamin-biotex-il",
    "name": "Lamin BioTex",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 贝尔谢巴",
    "foundedAt": "2024",
    "announcedAt": "2024-06-15",
    "roundRaw": "Ideation",
    "amountRaw": "40万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "InNegev"
    ],
    "oneLiner": "将天然层蛋白嵌入纺织物，提升碳纤维/玻璃纤维复合材料韧性",
    "techStack": [
      "复合材料",
      "供应链、教育、人力与垂直行业 SaaS",
      "AI4S BioPharma"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "InNegev",
    "highlights": "2024年孵化；面向航空航天、汽车、国防",
    "shareholders": "InNegev",
    "founderBackground": "Kfir Ben Harush（CEO）",
    "confidenceGrade": "C"
  },
  {
    "slug": "raion-robotics-kr",
    "name": "RAION ROBOTICS",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 大田",
    "foundedAt": "2023",
    "announcedAt": "2024-04-15",
    "roundRaw": "Seed",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "Company K Partners",
      "FuturePlay",
      "SBVA",
      "Futureplay",
      "Kakao Ventures",
      "Bluepoint Partners"
    ],
    "oneLiner": "四足机器人Raibo2，强化学习步态控制",
    "techStack": [
      "Raibo Quadruped",
      "Reinforcement Learning",
      "High-Torque Actuator"
    ],
    "websiteUrl": "https://raionrobotics.com",
    "sourceLabel": "WOWTALE",
    "highlights": "2024年4月种子轮；KAIST机器人实验室孵化",
    "shareholders": "Company K Partners、FuturePlay",
    "founderBackground": "Hwangbo Jemin（CEO，KAIST教授）",
    "confidenceGrade": "B"
  },
  {
    "slug": "sorcerics-kr",
    "name": "Sorcerics",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2023",
    "announcedAt": "2024-02-15",
    "roundRaw": "Seed",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Mashup Ventures",
      "DEVSISTERS VENTURES"
    ],
    "oneLiner": "AI环境计算与智能设备无感交互",
    "techStack": [
      "环境智能",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://platum.kr",
    "sourceLabel": "WOWTALE",
    "highlights": "2024年2月种子轮；Mashup Angels投资",
    "shareholders": "Mashup Ventures、DEVSISTERS VENTURES",
    "founderBackground": "Hyunjong Ryu（CEO）、Wonseok Yoo（CTO）、Kyungah Kwon（COO）",
    "otherInvestors": [
      "DEVSISTERS VENTURES"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "poke-robotics-cn",
    "name": "破壳机器人",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2026",
    "announcedAt": "2026-08-15",
    "roundRaw": "Pre-A",
    "amountRaw": "亿美元级",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "红杉中国",
      "高瓴",
      "经纬创投",
      "深创投",
      "美团龙珠",
      "深圳市引导基金"
    ],
    "oneLiner": "新一代具身智能机器人，具体产品尚未完整公开",
    "techStack": [
      "Humanoid Robot",
      "Whole-Body Control",
      "Force Control"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "经济参考报",
    "highlights": "成立数月即获亿美元级Pre-A，为2026年最早期大额融资之一",
    "shareholders": "红杉中国、高瓴、经纬创投等",
    "founderBackground": "创始团队为连续创业者与高校机器人研究人员，公开信息有限",
    "confidenceGrade": "C"
  },
  {
    "slug": "spirit-ai-qianxun",
    "name": "千寻智能",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 杭州",
    "foundedAt": "2024",
    "announcedAt": "2025-08-15",
    "roundRaw": "Pre-A",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "具身大脑与 VLA 基础模型",
    "investors": [
      "红杉中国",
      "顺为资本",
      "小米产投",
      "绿洲资本",
      "高瓴",
      "宁德时代",
      "经纬创投"
    ],
    "oneLiner": "具身智能机器人本体与操作大模型，聚焦柔性制造与服务场景",
    "techStack": [
      "VLA Foundation Model",
      "Embodied Brain",
      "Dexterous Manipulation"
    ],
    "websiteUrl": "https://www.spirit-ai.com",
    "sourceLabel": "36氪",
    "highlights": "2025年完成数亿元Pre-A；核心团队来自珞石、小米等机器人企业",
    "shareholders": "红杉中国、顺为资本、小米产投、绿洲资本等",
    "founderBackground": "韩峰涛，前珞石机器人CTO",
    "otherInvestors": [
      "顺为资本",
      "绿洲资本"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "tashi-zhihang-cn",
    "name": "它石智航",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2024",
    "announcedAt": "2025-03-15",
    "roundRaw": "Pre-A",
    "amountRaw": "1.2亿美元",
    "aiCategory": "HYBRID",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "蓝驰创投",
      "高瓴",
      "线性资本",
      "美团龙珠",
      "启明创投",
      "上海科创投",
      "高榕创投",
      "源码资本"
    ],
    "oneLiner": "通用具身智能机器人与大模型，面向工业与商业服务",
    "techStack": [
      "Embodied AI",
      "Physical World Model",
      "Spatial Intelligence"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "highlights": "成立不足一年获1.2亿美元融资；创始团队来自华为自动驾驶与清华系",
    "shareholders": "蓝驰创投、高瓴、线性资本、美团、启明创投等",
    "founderBackground": "陈亦伦，前华为智能汽车自动驾驶CTO，清华大学博士",
    "otherInvestors": [
      "线性资本"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "bit-zhilu-cn",
    "name": "比特智路",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-02-15",
    "roundRaw": "Pre-A",
    "amountRaw": "5亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "红杉中国",
      "高瓴",
      "字节跳动",
      "真格基金",
      "北京科创基金",
      "中金资本",
      "华为哈勃",
      "中芯聚源"
    ],
    "oneLiner": "面向大规模AI集群的网络协议与拥塞控制技术，提升训练推理效率",
    "techStack": [
      "AI Inference ASIC",
      "In-Memory Compute",
      "FP8/FP4"
    ],
    "websiteUrl": "https://www.cls.cn",
    "sourceLabel": "36氪",
    "valuationRaw": "25亿元",
    "highlights": "成立一年多即获5亿元Pre-A；投后估值25亿元；聚焦RDMA与无损网络",
    "shareholders": "红杉中国、高瓴、字节跳动、真格基金等",
    "founderBackground": "创始团队来自字节跳动网络团队与清华大学，专注数据中心网络",
    "confidenceGrade": "C"
  },
  {
    "slug": "nu-quantum-uk",
    "name": "Nu Quantum",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 剑桥",
    "foundedAt": "2018",
    "announcedAt": "2025-12-15",
    "roundRaw": "Series A",
    "amountRaw": "6000万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "National Grid Partners",
      "Gresham House Ventures",
      "Morpheus Ventures",
      "Amadeus Capital",
      "IQ Capital",
      "Cambridge Enterprise Ventures",
      "NSSIF",
      "Sumitomo",
      "AmadeusCapital",
      "Cambridge EnterpriseVentures",
      "Cambridge Innovation Capital",
      "Molten Ventures"
    ],
    "oneLiner": "量子网络接口与光子互连，分布式量子计算",
    "techStack": [
      "Quantum Networking",
      "Entanglement Fabric",
      "Modular QPU Interconnect"
    ],
    "websiteUrl": "https://www.nu-quantum.com",
    "sourceLabel": "Nu Quantum",
    "highlights": "2025年12月完成6000万美元A轮；英国最大量子A轮",
    "shareholders": "National Grid、Gresham、Morpheus、Amadeus、IQCapital、Cambridge Enterprise、Cambridge InnovationCapital、NSSIF、Sumitomo",
    "founderBackground": "Carmen Palacios-Berraquero（CEO）",
    "otherInvestors": [
      "National Grid Partners",
      "Gresham House Ventures",
      "Morpheus Ventures",
      "AmadeusCapital",
      "Cambridge EnterpriseVentures",
      "NSSIF"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "yingmou-tech-cn",
    "name": "影眸科技",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2021",
    "announcedAt": "2025-08-15",
    "roundRaw": "A轮",
    "amountRaw": "数千万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "蓝驰创投",
      "字节跳动",
      "红杉中国",
      "美团龙珠",
      "奇绩创坛"
    ],
    "oneLiner": "3D生成大模型Rodin与数字人资产平台",
    "techStack": [
      "3D Diffusion",
      "Gaussian Splatting",
      "World Assets"
    ],
    "websiteUrl": "https://hyperhuman.deemos.com",
    "sourceLabel": "36氪",
    "highlights": "2025年8月数千万美元A轮；3D生成质量与商业化进度居前；服务游戏与影视客户",
    "shareholders": "蓝驰创投、字节跳动、红杉中国等",
    "founderBackground": "吴迪，上海科技大学背景",
    "confidenceGrade": "A"
  },
  {
    "slug": "songyan-power-cn",
    "name": "松延动力",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-08-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "中金资本",
      "北京科创基金",
      "英诺天使",
      "联想创投",
      "真格基金"
    ],
    "oneLiner": "高性价比小型人形机器人，主打科研教育与商业展示",
    "techStack": [
      "Bipedal Humanoid",
      "RL Locomotion",
      "Bionic Face"
    ],
    "websiteUrl": "https://noetixrobotics.com",
    "sourceLabel": "36氪",
    "highlights": "2025年A轮数亿元；产品价格下探至数万元级；高校与科研机构客户增长快",
    "shareholders": "中金资本、北京科创基金、英诺天使等",
    "founderBackground": "姜哲源，清华大学博士",
    "otherInvestors": [
      "英诺天使"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "zhongqing-engineai-cn",
    "name": "众擎机器人",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 深圳",
    "foundedAt": "2023",
    "announcedAt": "2025-07-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "商汤国香",
      "中东资本",
      "合肥产投",
      "深创投",
      "达晨财智",
      "深圳市引导基金",
      "宁德时代"
    ],
    "oneLiner": "全尺寸人形机器人SE01及关节模组，主打高动态运动能力",
    "techStack": [
      "Humanoid OEM",
      "Proprietary Actuators",
      "Natural Gait"
    ],
    "websiteUrl": "https://www.engineai.com.cn",
    "sourceLabel": "36氪",
    "highlights": "2025年A轮数亿元；完成前空翻等高难度动作；海外订单拓展",
    "shareholders": "商汤、中东资本、合肥产投等",
    "founderBackground": "赵同阳，前小鹏鹏行总经理",
    "otherInvestors": [
      "中东资本"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "booster-robotics-cn",
    "name": "加速进化",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-07-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "源码资本",
      "高瓴",
      "IDG资本",
      "北京科创基金",
      "联想创投"
    ],
    "oneLiner": "双足人形机器人与运动控制平台，面向科研与开发者生态",
    "techStack": [
      "Humanoid Platform",
      "Developer SDK",
      "Whole-Body RL"
    ],
    "websiteUrl": "https://www.boosterobotics.com",
    "sourceLabel": "36氪",
    "highlights": "2025年A轮数亿元；开发者社区活跃；机器人足球赛事曝光度高",
    "shareholders": "源码资本、高瓴、IDG资本等",
    "founderBackground": "创始团队来自清华大学机器人实验室",
    "confidenceGrade": "C"
  },
  {
    "slug": "galaxea-xinghaitu-cn",
    "name": "星海图",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-07-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "灵巧手与末端执行器",
    "investors": [
      "高瓴",
      "蚂蚁集团",
      "IDG资本",
      "百度风投",
      "美团龙珠",
      "米哈游"
    ],
    "oneLiner": "具身智能本体、灵巧手与端到端模型，强调数据闭环",
    "techStack": [
      "Embodied VLA",
      "Dual-Arm Mobile Robot",
      "Sim-to-Real"
    ],
    "websiteUrl": "https://galaxea-ai.com",
    "sourceLabel": "36氪",
    "highlights": "2025年A轮数亿元；与多家制造业客户共建数据采集场景",
    "shareholders": "高瓴、蚂蚁、IDG资本、百度风投等",
    "founderBackground": "高继扬，清华大学博士，前Waymo研究员",
    "otherInvestors": [
      "蚂蚁集团"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "robros-kr",
    "name": "Robros",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2021",
    "announcedAt": "2025-07-15",
    "roundRaw": "Series A",
    "amountRaw": "40亿韩元",
    "aiCategory": "HYBRID",
    "sector": "商用服务与末端配送机器人",
    "investors": [
      "Kakao Ventures",
      "Bluepoint Partners",
      "Korea Investment Partners",
      "Atinum Investment",
      "KB Investment",
      "Shinhan Capital",
      "Hyundai CRADLE"
    ],
    "oneLiner": "物理AI机器人与自动化",
    "techStack": [
      "Dexterous Robotic Hand",
      "Dual-Arm Manipulation",
      "Tactile Sensing"
    ],
    "websiteUrl": "https://www.robros.ai",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资40亿韩元",
    "shareholders": "Kakao Ventures、Bluepoint等",
    "founderBackground": "创始团队来自现代机器人",
    "confidenceGrade": "C"
  },
  {
    "slug": "kepler-robotics-cn",
    "name": "开普勒机器人",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2023",
    "announcedAt": "2025-06-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "深创投",
      "IDG资本",
      "上海科创投",
      "比亚迪创投",
      "国投创合"
    ],
    "oneLiner": "先行者系列人形机器人，面向工业搬运与制造场景",
    "techStack": [
      "Industrial Humanoid",
      "Planetary Roller Screw",
      "VLA"
    ],
    "websiteUrl": "https://www.gotokepler.com",
    "sourceLabel": "36氪",
    "highlights": "2025年A轮数亿元；与多家汽车与物流企业开展实训",
    "shareholders": "深创投、IDG资本、上海科创投等",
    "founderBackground": "创始团队来自汽车与机器人行业，具备量产工程经验",
    "confidenceGrade": "C"
  },
  {
    "slug": "weina-hexin-cn",
    "name": "微纳核芯",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 杭州",
    "foundedAt": "2021",
    "announcedAt": "2025-06-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "端侧与边缘 AI 芯片",
    "investors": [
      "红杉中国",
      "小米产投",
      "中芯聚源",
      "元禾控股"
    ],
    "oneLiner": "存算一体AI芯片与近存计算架构，面向边缘与端侧",
    "techStack": [
      "3D-CIM",
      "Edge NPU",
      "Ultra-Low Power Silicon"
    ],
    "websiteUrl": "https://www.cls.cn",
    "sourceLabel": "36氪",
    "highlights": "2025年A轮数亿元；存算一体路线获产业资本加持；产品进入客户验证",
    "shareholders": "红杉中国、小米产投、中芯聚源等",
    "founderBackground": "创始团队来自北京大学与中科院微电子所",
    "confidenceGrade": "C"
  },
  {
    "slug": "ht-cn-fjigt8",
    "name": "硅基流动",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-06-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "推理云与 GPU 算力集群",
    "investors": [
      "阿里战投",
      "创新工场",
      "耀途资本",
      "真格基金"
    ],
    "oneLiner": "大模型推理云与算力调度平台，提供模型API与私有化部署",
    "techStack": [
      "AI基础设施",
      "推理云与 GPU 算力集群"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "highlights": "8个月内连获两轮亿元级融资；阿里云生态核心伙伴；推理成本优化能力突出",
    "shareholders": "阿里、创新工场、耀途资本、真格基金等",
    "founderBackground": "袁进辉，OneFlow一流科技创始人，中科院博士",
    "otherInvestors": [
      "耀途资本"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "ht-cn-f790ow",
    "name": "生数科技",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-05-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "多模态视频与视觉生成",
    "investors": [
      "阿里战投",
      "腾讯投资",
      "百度风投",
      "启明创投"
    ],
    "oneLiner": "多模态视频生成大模型Vidu，面向内容创作与影视工业",
    "techStack": [
      "视频生成",
      "多模态视频与视觉生成"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "highlights": "Vidu上线8个月年化收入突破2000万美元；2025年A轮数亿元",
    "shareholders": "阿里、腾讯、百度、启明创投等",
    "founderBackground": "朱明杰，清华大学博士",
    "confidenceGrade": "B"
  },
  {
    "slug": "zibianliang-xsquare-cn",
    "name": "自变量机器人",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 深圳",
    "foundedAt": "2023",
    "announcedAt": "2025-05-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "具身大脑与 VLA 基础模型",
    "investors": [
      "美团龙珠",
      "阿里战投",
      "联想创投",
      "中金资本",
      "国科嘉和",
      "红杉中国",
      "光速光合",
      "君联资本"
    ],
    "oneLiner": "端到端具身大模型与通用人形机器人，推进量子系列量产",
    "techStack": [
      "End-to-End VLA",
      "Unified Embodied Model",
      "Bimanual"
    ],
    "websiteUrl": "https://x2robot.com",
    "sourceLabel": "36氪",
    "highlights": "2025年完成三轮融资；量子2号进入小批量量产；灵巧手自研",
    "shareholders": "美团、阿里、联想创投、中金资本、国科嘉和等",
    "founderBackground": "王潜，清华大学博士，前字节跳动AI研究员",
    "confidenceGrade": "B"
  },
  {
    "slug": "chipiron-eu",
    "name": "Chipiron",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 巴黎",
    "foundedAt": "2019",
    "announcedAt": "2025-05-15",
    "roundRaw": "Series A",
    "amountRaw": "1700万美元",
    "aiCategory": "HYBRID",
    "sector": "临床 AI 诊疗与医学影像",
    "investors": [
      "Blast",
      "EIC Fund",
      "iXcore",
      "Bpifrance"
    ],
    "oneLiner": "超低场便携式MRI",
    "techStack": [
      "医疗影像",
      "临床 AI 诊疗与医学影像"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "MobiHealthNews",
    "highlights": "2025年融资1700万美元；降低MRI部署门槛",
    "shareholders": "Blast、EIC Fund、iXcore、Bpifrance",
    "founderBackground": "Evan Kervella（CEO）",
    "otherInvestors": [
      "Blast",
      "EIC Fund",
      "iXcore"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "chai-discovery-us",
    "name": "Chai Discovery",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2024",
    "announcedAt": "2025-04-15",
    "roundRaw": "Series A",
    "amountRaw": "7000万美元",
    "aiCategory": "HYBRID",
    "sector": "AI 创新药与分子设计",
    "investors": [
      "Thrive Capital",
      "Dimension",
      "OpenAI"
    ],
    "oneLiner": "蛋白质结构预测与抗体设计模型Chai-1/Chai-2",
    "techStack": [
      "AI生物",
      "AI 创新药与分子设计",
      "AI4S BioPharma"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资7000万美元；模型在抗体设计任务表现突出",
    "shareholders": "Thrive、Dimension、OpenAI等",
    "founderBackground": "Joshua Meier（前Meta ESM团队成员）",
    "otherInvestors": [
      "Dimension",
      "OpenAI"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "safe-superintelligence",
    "name": "Safe Superintelligence",
    "region": "US",
    "country": "US",
    "hq": "美国 · 帕洛阿尔托",
    "foundedAt": "2024",
    "announcedAt": "2025-04-15",
    "roundRaw": "A轮",
    "amountRaw": "20亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Greenoaks",
      "Andreessen Horowitz",
      "Sequoia Capital",
      "DST Global",
      "Lightspeed"
    ],
    "oneLiner": "专注超级智能安全性的前沿模型研究，暂不推出商业产品",
    "techStack": [
      "Superintelligence Safety",
      "Scaling Laws",
      "Frontier Reasoning"
    ],
    "websiteUrl": "https://ssi.inc",
    "sourceLabel": "公司公告、Reuters",
    "valuationRaw": "320亿美元",
    "highlights": "2025年估值320亿美元；团队规模小而聚焦；Ilya Sutskever新项目",
    "shareholders": "Greenoaks、a16z、Sequoia、DST等",
    "founderBackground": "Ilya Sutskever（前OpenAI首席科学家）、DanielGross、Daniel Levy",
    "otherInvestors": [
      "Greenoaks",
      "DST Global"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "limx-dynamics-cn",
    "name": "逐际动力",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 深圳",
    "foundedAt": "2022",
    "announcedAt": "2025-03-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "阿里战投",
      "联想创投",
      "蔚来资本",
      "峰瑞资本",
      "招商局创投"
    ],
    "oneLiner": "双足与轮足机器人本体及运动控制算法，面向科研与工业",
    "techStack": [
      "TRON1 Biped",
      "Humanoid Control",
      "Sim-to-Real"
    ],
    "websiteUrl": "https://www.limxdynamics.com",
    "sourceLabel": "36氪",
    "highlights": "2025年A轮数亿元；运动控制能力在业内领先；产品进入海外实验室",
    "shareholders": "阿里、联想创投、蔚来资本、峰瑞资本等",
    "founderBackground": "张巍，南方科技大学教授",
    "confidenceGrade": "B"
  },
  {
    "slug": "apptronik",
    "name": "Apptronik",
    "region": "US",
    "country": "US",
    "hq": "美国 · 奥斯汀",
    "foundedAt": "2016",
    "announcedAt": "2025-02-15",
    "roundRaw": "Series A",
    "amountRaw": "3.5亿美元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "B Capital",
      "Capital Factory",
      "Google",
      "Mercedes-Benz",
      "GV"
    ],
    "oneLiner": "Apollo人形机器人与工业自动化平台",
    "techStack": [
      "Apollo Humanoid",
      "Modular Actuators",
      "Gemini Robotics"
    ],
    "websiteUrl": "https://apptronik.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "53亿美元",
    "highlights": "2025年估值53亿美元；与奔驰、GXO合作",
    "shareholders": "B Capital、Capital Factory、Google、Mercedes-Benz等",
    "founderBackground": "Jeff Cardenas（CEO）等",
    "otherInvestors": [
      "B Capital",
      "Capital Factory",
      "Mercedes-Benz"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "castelion",
    "name": "Castelion",
    "region": "US",
    "country": "US",
    "hq": "美国 · 埃尔塞贡多",
    "foundedAt": "2022",
    "announcedAt": "2025-02-15",
    "roundRaw": "Series A",
    "amountRaw": "1亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "防务科技与自主安全系统",
    "investors": [
      "Andreessen Horowitz",
      "Founders Fund",
      "Lux Capital",
      "Lightspeed",
      "General Catalyst",
      "Lockheed Martin Ventures"
    ],
    "oneLiner": "低成本高超声速打击武器与快速制造",
    "techStack": [
      "Hypersonic Propulsion",
      "Autonomous Guidance",
      "Defense Hardware"
    ],
    "websiteUrl": "https://www.castelion.com",
    "sourceLabel": "公司公告",
    "highlights": "2025年完成1亿美元A轮；强调可消耗性与量产",
    "shareholders": "a16z、Founders Fund、Lux等",
    "founderBackground": "Bryon Hargis等（SpaceX背景）",
    "confidenceGrade": "B"
  },
  {
    "slug": "quantum-art-il",
    "name": "Quantum Art",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2022",
    "announcedAt": "2025-01-15",
    "roundRaw": "Series A",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Pitango",
      "Team8",
      "Bedford Ridge",
      "Battery Ventures",
      "Vertex Ventures Israel",
      "Qumra Capital",
      "Grove Ventures"
    ],
    "oneLiner": "离子阱量子计算与多比特控制",
    "techStack": [
      "Trapped-Ion QPU",
      "Multi-Core Scaling",
      "Optical Segmentation"
    ],
    "websiteUrl": "https://www.quantum-art.tech",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资；以色列量子新势力",
    "shareholders": "Pitango、Team8等",
    "founderBackground": "团队来自希伯来大学与国防军",
    "confidenceGrade": "C"
  },
  {
    "slug": "hyperexcel-kr",
    "name": "HyperExcel",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2022",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series A",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Kakao Ventures",
      "Naver D2SF"
    ],
    "oneLiner": "AI加速器与CXL内存计算",
    "techStack": [
      "AI芯片",
      "供应链、教育、人力与垂直行业 SaaS",
      "AI Silicon / ASIC"
    ],
    "websiteUrl": "https://platum.kr",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；数据中心加速",
    "shareholders": "Kakao Ventures、Naver等",
    "founderBackground": "创始团队来自三星与KAIST",
    "confidenceGrade": "C"
  },
  {
    "slug": "aim-security-il",
    "name": "Aim Security",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2021",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series A",
    "amountRaw": "1800万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "AI 安全与大模型防护",
    "investors": [
      "YL Ventures",
      "Cyberstarts",
      "Canaan Partners",
      "Hetz Ventures"
    ],
    "oneLiner": "企业AI使用安全与治理平台",
    "techStack": [
      "GenAI Firewall",
      "Prompt Injection Defense",
      "Shadow AI Governance"
    ],
    "websiteUrl": "https://www.aim.security",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1800万美元；AI安全赛道",
    "shareholders": "YL、Cyberstarts等",
    "founderBackground": "创始团队来自Unit 8200",
    "confidenceGrade": "C"
  },
  {
    "slug": "token-security-il",
    "name": "Token Security",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2022",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series A",
    "amountRaw": "2000万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "TLV Partners",
      "Meron Capital",
      "SNR"
    ],
    "oneLiner": "机器身份与API密钥治理",
    "techStack": [
      "机器身份安全",
      "供应链、教育、人力与垂直行业 SaaS",
      "Defense & Security"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资2000万美元",
    "shareholders": "TLV、Meron、SNR等",
    "founderBackground": "创始团队来自以色列网络安全行业",
    "otherInvestors": [
      "SNR"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "helical-fusion-jp",
    "name": "Helical Fusion",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2021",
    "announcedAt": "2024-10-15",
    "roundRaw": "Series A",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "JIC",
      "Mistletoe",
      "SBI Investment",
      "Eurus Energy",
      "三井住友风投",
      "Nissay Capital",
      "ANRI"
    ],
    "oneLiner": "螺旋仿星器聚变路线",
    "techStack": [
      "Helical Stellarator",
      "HTS Magnet",
      "Steady-State Fusion"
    ],
    "websiteUrl": "https://www.helicalfusion.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；日本聚变新势力",
    "shareholders": "JIC、Mistletoe等",
    "founderBackground": "田口昂哉",
    "confidenceGrade": "B"
  },
  {
    "slug": "world-labs",
    "name": "World Labs",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2024",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series A",
    "amountRaw": "2.3亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "多模态视频与视觉生成",
    "investors": [
      "Andreessen Horowitz",
      "NEA",
      "Radical Ventures",
      "AMDVentures",
      "NVIDIA NVentures",
      "Intel Capital"
    ],
    "oneLiner": "空间智能与3D世界生成模型，面向机器人与内容创作",
    "techStack": [
      "Large World Model",
      "Spatial Intelligence",
      "3D Reconstruction"
    ],
    "websiteUrl": "https://www.worldlabs.ai",
    "sourceLabel": "公司公告",
    "highlights": "2024年成立即获2.3亿美元；李飞飞领衔",
    "shareholders": "a16z、NEA、Radical、AMD等",
    "founderBackground": "Fei-Fei Li（李飞飞，斯坦福教授）等",
    "otherInvestors": [
      "Radical Ventures",
      "AMDVentures"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "samp-eu",
    "name": "Samp",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 巴黎",
    "foundedAt": "2019",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series A",
    "amountRaw": "600万欧元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Promus Ventures",
      "Kvanted"
    ],
    "oneLiner": "AI生成工业现场数字孪生Shared Reality",
    "techStack": [
      "工业数字孪生",
      "供应链、教育、人力与垂直行业 SaaS",
      "Spatial Computing / XR"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2024年9月融资600万欧元；Promus领投",
    "shareholders": "Promus、Kvanted、Entrepreneur First",
    "founderBackground": "Shivani Shah、Laurent Bourgouin（CEO）",
    "otherInvestors": [
      "Promus Ventures",
      "Kvanted"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "squeezebits-kr",
    "name": "SqueezeBits",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2022",
    "announcedAt": "2024-08-15",
    "roundRaw": "Series A",
    "amountRaw": "未披露",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Naver D2SF",
      "Kakao Ventures",
      "Smilegate Investment",
      "POSCO Tech Inv"
    ],
    "oneLiner": "大模型压缩与推理优化",
    "techStack": [
      "LLM Quantization",
      "OwLite Toolkit",
      "Edge Inference Optimization"
    ],
    "websiteUrl": "https://squeezebits.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；模型轻量化",
    "shareholders": "Naver、Kakao Ventures等",
    "founderBackground": "创始团队来自首尔大学与Naver",
    "confidenceGrade": "C"
  },
  {
    "slug": "skild-ai",
    "name": "Skild AI",
    "region": "US",
    "country": "US",
    "hq": "美国 · 匹兹堡",
    "foundedAt": "2023",
    "announcedAt": "2024-07-15",
    "roundRaw": "Series A",
    "amountRaw": "3亿美元",
    "aiCategory": "HYBRID",
    "sector": "具身大脑与 VLA 基础模型",
    "investors": [
      "SoftBank Vision Fund",
      "Lightspeed",
      "Coatue",
      "NVIDIANVentures",
      "Sequoia Capital",
      "Menlo Ventures"
    ],
    "oneLiner": "通用机器人基础模型与具身智能软件平台",
    "techStack": [
      "Skild Brain",
      "Cross-Embodiment Policy",
      "Sim-to-Real"
    ],
    "websiteUrl": "https://www.skild.ai",
    "sourceLabel": "公司公告",
    "valuationRaw": "15亿美元",
    "highlights": "2024年估值15亿美元；模型可跨机器人本体迁移",
    "shareholders": "SoftBank、Lightspeed、Coatue、NVIDIA等",
    "founderBackground": "Deepak Pathak、Abhinav Gupta（CMU教授）",
    "confidenceGrade": "A"
  },
  {
    "slug": "alcemy-eu",
    "name": "Alcemy",
    "region": "EU",
    "country": "DE",
    "hq": "德国 · 柏林",
    "foundedAt": "2018",
    "announcedAt": "2024-07-15",
    "roundRaw": "Series A",
    "amountRaw": "1000万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "氢能、地热与碳捕集清洁能源",
    "investors": [
      "Norrsken VC",
      "Galvanize Climate Solutions",
      "AENU",
      "Galvanize ClimateSolutions"
    ],
    "oneLiner": "AI水泥/混凝土质量预测与降碳软件",
    "techStack": [
      "水泥脱碳",
      "氢能、地热与碳捕集清洁能源"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2024年7月融资1000万美元；Norrsken领投",
    "shareholders": "Norrsken、Galvanize、AENU、Entrepreneur First",
    "founderBackground": "Leopold Spenner（CEO）、Robert Meyer",
    "otherInvestors": [
      "Norrsken VC",
      "Galvanize ClimateSolutions",
      "AENU"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "elevationspace-jp",
    "name": "ElevationSpace",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 仙台",
    "foundedAt": "2021",
    "announcedAt": "2024-07-15",
    "roundRaw": "Series A",
    "amountRaw": "超14亿日元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Beyond Next Ventures",
      "SPARX",
      "Nissay Capital",
      "FFGVenture",
      "FFG Venture",
      "UTEC",
      "Real Tech Fund",
      "Leave a Nest",
      "Tohoku University VC"
    ],
    "oneLiner": "可回收在轨实验平台ELS-R与再入返回技术",
    "techStack": [
      "Reentry Satellite",
      "Microgravity Manufacturing",
      "Orbital Lab"
    ],
    "websiteUrl": "https://elevation-space.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年7月A轮超14亿日元；Beyond Next领投；东北大学/JAXA合作",
    "shareholders": "Beyond Next、SPARX、日本生命资本、FFG Venture",
    "founderBackground": "Ryohei Kobayashi（CEO）",
    "otherInvestors": [
      "FFG Venture"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "energy-singularity-cn",
    "name": "能量奇点",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2021",
    "announcedAt": "2024-06-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "红杉中国",
      "米哈游",
      "蔚来资本",
      "启明创投",
      "蓝驰创投",
      "上海科创投"
    ],
    "oneLiner": "全高温超导托卡马克装置“洪荒70”，探索紧凑型聚变路线",
    "techStack": [
      "HTS Tokamak",
      "Nuclear Fusion",
      "Plasma Physics"
    ],
    "websiteUrl": "https://www.energysingularity.cn",
    "sourceLabel": "公司公告",
    "highlights": "洪荒70建成并实现等离子体放电；2024年A轮数亿元",
    "shareholders": "红杉中国、米哈游、蔚来资本、启明创投等",
    "founderBackground": "杨钊，斯坦福大学博士",
    "otherInvestors": [
      "米哈游"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "qedma-il",
    "name": "QEDMA",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2020",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series A",
    "amountRaw": "未披露",
    "aiCategory": "AI_SOFTWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Team8",
      "JVP",
      "Glilot Capital",
      "IBM Ventures",
      "Korea Investment Partners",
      "TLV Partners"
    ],
    "oneLiner": "量子误差表征与纠错软件",
    "techStack": [
      "QESEM Error Suppression",
      "Quantum Middleware",
      "Fault Tolerance"
    ],
    "websiteUrl": "https://www.qedma.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；提升量子门保真度",
    "shareholders": "Team8、JVP等",
    "founderBackground": "创始团队来自魏茨曼研究所",
    "confidenceGrade": "C"
  },
  {
    "slug": "xaira-therapeutics",
    "name": "Xaira Therapeutics",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2023",
    "announcedAt": "2024-04-15",
    "roundRaw": "Series A",
    "amountRaw": "10亿美元",
    "aiCategory": "HYBRID",
    "sector": "AI 创新药与分子设计",
    "investors": [
      "ARCH Venture Partners",
      "Foresite Capital",
      "SequoiaCapital",
      "NEA",
      "GV",
      "Sequoia Capital",
      "Lightspeed",
      "Menlo Ventures"
    ],
    "oneLiner": "AI驱动的药物发现与开发平台，聚焦肿瘤与免疫",
    "techStack": [
      "RFdiffusion",
      "De Novo Protein Design",
      "Integrated Biopharma"
    ],
    "websiteUrl": "https://www.xaira.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年成立即获10亿美元A轮；Marc Tessier-Lavigne领衔",
    "shareholders": "ARCH、Foresite、Sequoia、NEA、GV等",
    "founderBackground": "Marc Tessier-Lavigne（前斯坦福校长）、DavidBaker等科学顾问",
    "otherInvestors": [
      "ARCH Venture Partners",
      "Foresite Capital"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "startorus-fusion-cn",
    "name": "星环聚能",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 西安",
    "foundedAt": "2021",
    "announcedAt": "2024-03-15",
    "roundRaw": "A轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "红杉中国",
      "联想创投",
      "中科创星",
      "东方富海",
      "顺为资本",
      "小米产投",
      "北极光创投",
      "国科嘉和"
    ],
    "oneLiner": "球形托卡马克与重复重联聚变技术路线",
    "techStack": [
      "Spherical Tokamak",
      "HTS Magnet",
      "Fusion Energy"
    ],
    "websiteUrl": "https://www.startorus.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年A轮数亿元；装置建设与物理实验推进",
    "shareholders": "红杉中国、联想创投、中科创星、东方富海等",
    "founderBackground": "陈锐，清华大学博士",
    "otherInvestors": [
      "中科创星"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "isomorphic-labs-uk",
    "name": "Isomorphic Labs",
    "region": "US",
    "country": "GB",
    "hq": "英国 · 伦敦",
    "foundedAt": "2021",
    "announcedAt": "2024-03-15",
    "roundRaw": "外部融资",
    "amountRaw": "6亿美元",
    "aiCategory": "HYBRID",
    "sector": "AI 创新药与分子设计",
    "investors": [
      "Thrive Capital",
      "GV",
      "Alphabet"
    ],
    "oneLiner": "AlphaFold驱动的药物发现与分子设计平台",
    "techStack": [
      "AlphaFold 3",
      "Small Molecule AI",
      "Drug Discovery Engine"
    ],
    "websiteUrl": "https://www.isomorphiclabs.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年首轮外部融资6亿美元；与礼来、诺华合作",
    "shareholders": "Alphabet、Thrive、GV等",
    "founderBackground": "Demis Hassabis（CEO，DeepMind联合创始人）",
    "otherInvestors": [
      "Alphabet"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "oligo-security-il",
    "name": "Oligo Security",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2022",
    "announcedAt": "2024-03-15",
    "roundRaw": "Series A",
    "amountRaw": "2800万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Glilot Capital",
      "Ballistic Ventures",
      "Evolution Equity",
      "EvolutionEquity",
      "Greenfield Partners",
      "Lightspeed",
      "TLV Partners",
      "Red Dot"
    ],
    "oneLiner": "运行时应用安全与开源组件监测",
    "techStack": [
      "eBPF Runtime Security",
      "ADR",
      "Open-Source Supply Chain"
    ],
    "websiteUrl": "https://www.oligo.security",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资2800万美元；应用安全",
    "shareholders": "Glilot、Ballistic、Evolution等",
    "founderBackground": "创始团队来自Unit 8200",
    "otherInvestors": [
      "Ballistic Ventures",
      "EvolutionEquity"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "yuanxin-spacesail-cn",
    "name": "垣信卫星",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2018",
    "announcedAt": "2024-02-15",
    "roundRaw": "A轮",
    "amountRaw": "67亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "上海科创投",
      "国开制造业基金",
      "上海国资",
      "国投创合",
      "中金资本"
    ],
    "oneLiner": "低轨卫星互联网星座“千帆星座”建设与运营",
    "techStack": [
      "LEO Satellite Constellation",
      "Direct-to-Cell",
      "Aerospace"
    ],
    "websiteUrl": "https://www.spacesail.net",
    "sourceLabel": "公司公告",
    "highlights": "千帆星座进入密集组网发射；2024年A轮67亿元，为国内卫星领域最大单轮之一",
    "shareholders": "上海国资、国开制造业基金等",
    "founderBackground": "上海国资组建，核心团队来自航天与通信系统",
    "otherInvestors": [
      "国开制造业基金",
      "上海国资"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "ht-cn-dh6720",
    "name": "无问芯穹",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2023",
    "announcedAt": "2025-12-15",
    "roundRaw": "A+轮",
    "amountRaw": "近5亿元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "推理云与 GPU 算力集群",
    "investors": [
      "启明创投",
      "经纬创投",
      "红杉中国",
      "小米产投",
      "北京科创基金",
      "软通动力"
    ],
    "oneLiner": "异构算力聚合与调度平台，面向大模型训练推理提供软硬协同优化",
    "techStack": [
      "AI算力基础设施",
      "推理云与 GPU 算力集群"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "21世纪经济报道",
    "highlights": "成立两年完成多轮融资；与多家国产芯片与智算中心合作；2025年A+轮近5亿元",
    "shareholders": "启明创投、经纬创投、红杉中国、小米产投、北京科创基金等",
    "founderBackground": "夏立雪，清华大学电子工程系博士",
    "otherInvestors": [
      "软通动力"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "ht-cn-d8es5e",
    "name": "星动纪元",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-07-15",
    "roundRaw": "A+轮",
    "amountRaw": "近5亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "阿里战投",
      "联想创投",
      "中金资本",
      "清控金信",
      "世纪金源"
    ],
    "oneLiner": "全尺寸人形机器人与灵巧手，强调运动控制与端到端具身模型",
    "techStack": [
      "具身智能",
      "通用人形与仿生整机",
      "Humanoid Robotics",
      "Embodied VLA"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "证券时报",
    "highlights": "2025年7月近5亿元A+轮；产品进入汽车与3C工厂实训",
    "shareholders": "阿里、联想创投、中金资本、清控金信等",
    "founderBackground": "陈建宇，清华大学交叉信息院助理教授，UC Berkeley博士",
    "otherInvestors": [
      "清控金信",
      "世纪金源"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "qingcheng-jizhi-cn",
    "name": "清程极智",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-07-15",
    "roundRaw": "A+轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "中金资本",
      "北京科创基金",
      "中关村发展",
      "智谱生态",
      "启明创投",
      "同创伟业"
    ],
    "oneLiner": "智能算力系统软件与编译器，提升国产芯片大模型训练效率",
    "techStack": [
      "AI Compiler",
      "Heterogeneous GPU",
      "Chitu Inference"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "highlights": "清华大学翟季冬团队成果转化；2025年A+轮数亿元；服务多家智算中心",
    "shareholders": "中金资本、北京科创基金、中关村发展等",
    "founderBackground": "翟季冬，清华大学计算机系教授",
    "otherInvestors": [
      "中关村发展"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "zhongke-haina-cn",
    "name": "中科海钠",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2017",
    "announcedAt": "2024-06-15",
    "roundRaw": "A+轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "华为哈勃",
      "中科院创投",
      "合肥产投",
      "国科嘉和",
      "君联资本"
    ],
    "oneLiner": "钠离子电池正负极材料、电芯与储能系统",
    "techStack": [
      "Sodium-Ion Battery",
      "Grid Storage",
      "Electrochemistry"
    ],
    "websiteUrl": "https://www.hinabattery.com",
    "sourceLabel": "公司公告",
    "highlights": "钠电产业化代表企业；2024年A+轮数亿元；储能与低速车场景落地",
    "shareholders": "华为、中科院创投、合肥产投等",
    "founderBackground": "胡勇胜，中科院物理研究所研究员",
    "otherInvestors": [
      "中科院创投"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "turing-autonomous-jp",
    "name": "Turing",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2021",
    "announcedAt": "2025-12-15",
    "roundRaw": "Series B",
    "amountRaw": "240亿日元（2025年累计）",
    "aiCategory": "HYBRID",
    "sector": "智能出行与自动驾驶",
    "investors": [
      "JIC",
      "Toyota Ventures",
      "SBI Investment",
      "Globis Capital Partners",
      "ANRI",
      "Dimension",
      "NTT DoCoMo Ventures"
    ],
    "oneLiner": "端到端自动驾驶AI与多模态基础模型Heron",
    "techStack": [
      "Terra World Model",
      "Heron Multimodal",
      "E2E Autonomous Driving"
    ],
    "websiteUrl": "https://tur.ing",
    "sourceLabel": "STARTUP DB",
    "highlights": "2025年融资240亿日元，居日本第二",
    "shareholders": "JIC、Toyota Ventures、SBI等",
    "founderBackground": "创始团队来自东京大学与自动驾驶产业",
    "confidenceGrade": "C"
  },
  {
    "slug": "neubility-kr",
    "name": "Neubility",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2017",
    "announcedAt": "2025-12-15",
    "roundRaw": "Series B",
    "amountRaw": "251亿韩元",
    "aiCategory": "HYBRID",
    "sector": "商用服务与末端配送机器人",
    "investors": [
      "Korea Investment Partners",
      "LB Investment",
      "Samsung Ventures",
      "SK Telecom",
      "IMM Investment",
      "KT Investment",
      "Shinhan Capital"
    ],
    "oneLiner": "户外自主配送机器人",
    "techStack": [
      "Camera-Based SLAM",
      "Autonomous Delivery Robot",
      "RaaS Fleet"
    ],
    "websiteUrl": "https://www.neubility.co.kr",
    "sourceLabel": "公司公告",
    "highlights": "2025年B轮251亿韩元；韩国配送机器人代表",
    "shareholders": "KIP、LB等",
    "founderBackground": "이상민（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "sakana-ai-jp",
    "name": "Sakana AI",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2023",
    "announcedAt": "2025-11-15",
    "roundRaw": "Series B",
    "amountRaw": "135亿日元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "NEA",
      "Khosla Ventures",
      "Lux Capital",
      "MUFG",
      "JIC",
      "NVIDIA NVentures",
      "New Enterprise Associates",
      "NTT DoCoMo Ventures",
      "KDDI Open Innovation Fund",
      "SBI Investment",
      "三菱UFJ资本",
      "三井住友风投",
      "瑞穗资本"
    ],
    "oneLiner": "受自然启发的AI基础模型与日本主权AI",
    "techStack": [
      "Evolutionary Model Merge",
      "The AI Scientist",
      "Nature-Inspired AI"
    ],
    "websiteUrl": "https://sakana.ai",
    "sourceLabel": "公司公告",
    "valuationRaw": "26.5亿美元",
    "highlights": "2025年估值26.5亿美元；与日本防卫、制造业合作",
    "shareholders": "NEA、Khosla、Lux、MUFG、JIC等",
    "founderBackground": "David Ha、Llion Jones（前Google Brain，Transformer作者之一）",
    "confidenceGrade": "A"
  },
  {
    "slug": "heven-aerotech-il",
    "name": "Heven AeroTech",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2022",
    "announcedAt": "2025-11-15",
    "roundRaw": "Series B",
    "amountRaw": "1亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "低空经济、eVTOL 与商用无人机",
    "investors": [
      "IonQ",
      "Pitango",
      "Aleph",
      "Ion Crossover Partners",
      "Elron",
      "OurCrowd",
      "Capital Nature"
    ],
    "oneLiner": "长航时氢电无人机与国防应用",
    "techStack": [
      "Hydrogen Fuel Cell UAV",
      "Long-Endurance Drone",
      "Autonomous Defense"
    ],
    "websiteUrl": "https://www.hevendrones.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "10亿美元",
    "highlights": "2025年估值10亿美元；IonQ领投",
    "shareholders": "IonQ、Pitango、Aleph等",
    "founderBackground": "团队来自以色列国防军与航空工业",
    "otherInvestors": [
      "IonQ"
    ],
    "confidenceGrade": "C"
  },
  {
    "slug": "poolside-ai",
    "name": "Poolside",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山/巴黎",
    "foundedAt": "2023",
    "announcedAt": "2025-10-15",
    "roundRaw": "Series B",
    "amountRaw": "5亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "AI 编程与软件工程智能体",
    "investors": [
      "NVIDIA NVentures",
      "Salesforce Ventures",
      "DST Global",
      "Bain Capital Ventures",
      "Felicis",
      "Redpoint",
      "Citi"
    ],
    "oneLiner": "面向代码生成的基础模型与AI开发平台",
    "techStack": [
      "RLCEF",
      "Software Engineering LLM",
      "Enterprise Deployment"
    ],
    "websiteUrl": "https://poolside.ai",
    "sourceLabel": "公司公告、媒体",
    "valuationRaw": "120亿美元",
    "highlights": "2025年估值120亿美元；与AWS、NVIDIA合作",
    "shareholders": "NVIDIA、Salesforce、DST、Bain等",
    "founderBackground": "Jason Warner（前GitHub CTO）、Eiso Kant",
    "otherInvestors": [
      "DST Global"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "reflection-ai",
    "name": "Reflection AI",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2024",
    "announcedAt": "2025-10-15",
    "roundRaw": "B轮",
    "amountRaw": "20亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Sequoia Capital",
      "Lightspeed",
      "Eric Schmidt",
      "1789Capital",
      "Citi Ventures",
      "1789 Capital",
      "CitiVentures",
      "NVIDIA NVentures",
      "CRV",
      "Disruptive"
    ],
    "oneLiner": "开放前沿模型与AI编程自动化，面向企业与开发者",
    "techStack": [
      "Autonomous Coding",
      "Open-Weight Frontier RL",
      "Agentic SWE"
    ],
    "websiteUrl": "https://reflection.ai",
    "sourceLabel": "公司公告、TFN",
    "valuationRaw": "80亿美元",
    "highlights": "2025年估值从5亿美元跃升至80亿美元；获Eric Schmidt投资",
    "shareholders": "Sequoia、Lightspeed、Eric Schmidt、1789 Capital等",
    "founderBackground": "Misha Laskin、Ioannis Antonoglou（DeepMind前研究员）",
    "otherInvestors": [
      "Eric Schmidt",
      "1789 Capital",
      "CitiVentures"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "ht-cn-ezkmc5",
    "name": "爱诗科技",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-09-15",
    "roundRaw": "B轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "多模态视频与视觉生成",
    "investors": [
      "阿里战投",
      "腾讯投资",
      "蚂蚁集团",
      "经纬创投"
    ],
    "oneLiner": "视频生成大模型PixVerse，面向全球C端与B端创作者",
    "techStack": [
      "视频生成",
      "多模态视频与视觉生成"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "highlights": "全球用户破1亿；年度收入超4000万美元；2025年B轮数亿元",
    "shareholders": "阿里、腾讯、蚂蚁、经纬创投等",
    "founderBackground": "王长虎，前字节跳动视觉技术负责人",
    "otherInvestors": [
      "蚂蚁集团"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "eon-cloud-il",
    "name": "Eon",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2024",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series B",
    "amountRaw": "3亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Blackstone",
      "Lightspeed",
      "Sequoia Capital",
      "Gil Capital",
      "Greenoaks",
      "83North",
      "Viola Ventures"
    ],
    "oneLiner": "云备份与数据恢复自动化",
    "techStack": [
      "Cloud Backup Posture",
      "Instant AI Data Lake",
      "Multi-Cloud"
    ],
    "websiteUrl": "https://www.eon.io",
    "sourceLabel": "公司公告",
    "valuationRaw": "40亿美元",
    "highlights": "2025年估值40亿美元；成立两年",
    "shareholders": "Blackstone、Lightspeed、Sequoia等",
    "founderBackground": "团队来自云基础设施与网络安全领域",
    "confidenceGrade": "C"
  },
  {
    "slug": "upstage-kr",
    "name": "Upstage",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2020",
    "announcedAt": "2025-08-15",
    "roundRaw": "Series B bridge",
    "amountRaw": "4500万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Kakao Ventures",
      "KB Investment",
      "Shinhan Capital",
      "Korea Development Bank",
      "SBVA",
      "Company K Partners",
      "Premier Partners",
      "Mirae Asset Venture",
      "Amazon",
      "AMD"
    ],
    "oneLiner": "企业级LLM Solar与文档AI",
    "techStack": [
      "Solar Pro LLM",
      "Document Parse",
      "Enterprise RAG"
    ],
    "websiteUrl": "https://www.upstage.ai",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资4500万美元；韩国生成式AI代表",
    "shareholders": "Kakao Ventures、KB、Shinhan等",
    "founderBackground": "金成勋（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "ht-cn-j8zte3",
    "name": "银河通用",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-06-15",
    "roundRaw": "B轮",
    "amountRaw": "约11亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "美团龙珠",
      "北汽产投",
      "商汤国香",
      "IDG资本",
      "源码资本",
      "高榕创投"
    ],
    "oneLiner": "轮式人形机器人Galbot G1及具身大模型，聚焦零售与工业场景",
    "techStack": [
      "具身智能",
      "通用人形与仿生整机",
      "Humanoid Robotics",
      "Embodied VLA"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "highlights": "2025年完成约11亿元B轮；在北京、苏州落地无人零售门店；量产进度居前",
    "shareholders": "美团、北汽、商汤、IDG资本、源码资本、高榕创投等",
    "founderBackground": "王鹤，北京大学助理教授，斯坦福大学博士",
    "otherInvestors": [
      "北汽产投"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "etched-ai",
    "name": "Etched",
    "region": "US",
    "country": "US",
    "hq": "美国 · 库比蒂诺",
    "foundedAt": "2022",
    "announcedAt": "2025-06-15",
    "roundRaw": "Series B",
    "amountRaw": "6.25亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "云端推理与训练芯片",
    "investors": [
      "Sequoia Capital",
      "Andreessen Horowitz",
      "Peter Thiel",
      "VentureTech Alliance",
      "VentureTechAlliance",
      "Primary Venture Partners",
      "Founders Fund",
      "Coatue",
      "Positive Sum"
    ],
    "oneLiner": "Transformer专用ASIC（Sohu），主打高吞吐推理",
    "techStack": [
      "Sohu Transformer ASIC",
      "TSMC 4nm",
      "500K tok/s"
    ],
    "websiteUrl": "https://www.etched.com",
    "sourceLabel": "公司公告、媒体",
    "highlights": "2025年大额融资；主张Transformer ASIC替代通用GPU",
    "shareholders": "Sequoia、a16z、Peter Thiel等",
    "founderBackground": "Gavin Uberti、Chris Zhu（哈佛辍学生）",
    "otherInvestors": [
      "Peter Thiel",
      "VentureTechAlliance"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "mach-industries",
    "name": "Mach Industries",
    "region": "US",
    "country": "US",
    "hq": "美国 · 亨廷顿海滩",
    "foundedAt": "2022",
    "announcedAt": "2025-06-15",
    "roundRaw": "Series B",
    "amountRaw": "1亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "防务科技与自主安全系统",
    "investors": [
      "Sequoia Capital",
      "Bedrock Capital",
      "AndreessenHorowitz",
      "Khosla Ventures",
      "Bedrock",
      "RTX Ventures"
    ],
    "oneLiner": "模块化武器系统与分布式国防制造",
    "techStack": [
      "Autonomous Defense",
      "Vertical Take-Off Munitions",
      "Distributed Forge"
    ],
    "websiteUrl": "https://www.machindustries.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "15亿美元",
    "highlights": "2025年估值15亿美元；获美军项目",
    "shareholders": "Sequoia、Bedrock、a16z等",
    "founderBackground": "Ethan Thornton（MIT辍学）",
    "otherInvestors": [
      "Bedrock Capital"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "base-power",
    "name": "Base Power",
    "region": "US",
    "country": "US",
    "hq": "美国 · 奥斯汀",
    "foundedAt": "2023",
    "announcedAt": "2025-04-15",
    "roundRaw": "Series B",
    "amountRaw": "2亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "Thrive Capital",
      "Andreessen Horowitz",
      "AltimeterCapital",
      "Altimeter Capital",
      "Valor Equity Partners",
      "Lightspeed"
    ],
    "oneLiner": "家庭电池储能与虚拟电厂服务，面向德州等电力市场",
    "techStack": [
      "Distributed Battery Grid",
      "Virtual Power Plant",
      "Grid Resilience"
    ],
    "websiteUrl": "https://www.basepowercompany.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "25亿美元",
    "highlights": "2025年快速扩张；以订阅模式降低用户门槛",
    "shareholders": "Thrive、a16z、Altimeter等",
    "founderBackground": "Zach Dell、Justin Lopas",
    "otherInvestors": [
      "Altimeter Capital"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "marvel-fusion-de",
    "name": "Marvel Fusion",
    "region": "EU",
    "country": "DE",
    "hq": "德国 · 慕尼黑",
    "foundedAt": "2019",
    "announcedAt": "2025-03-15",
    "roundRaw": "Series B扩展",
    "amountRaw": "5000万欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "Earlybird",
      "HV Capital",
      "Bpifrance",
      "EIC",
      "EQT Ventures",
      "Siemens Energy",
      "Tengelmann"
    ],
    "oneLiner": "激光驱动聚变与靶材技术",
    "techStack": [
      "Laser-Driven Fusion",
      "Nanostructured Fuel",
      "p-B11 Fusion"
    ],
    "websiteUrl": "https://marvelfusion.com",
    "sourceLabel": "Tech.eu",
    "highlights": "B轮累计1.13亿欧元；与科研机构合作",
    "shareholders": "Earlybird、HV、Bpifrance等",
    "founderBackground": "Moritz von der Linden（CEO）、Georg Korn",
    "otherInvestors": [
      "EIC"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "astrix-security-il",
    "name": "Astrix Security",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2021",
    "announcedAt": "2025-03-15",
    "roundRaw": "Series B",
    "amountRaw": "4500万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Menlo Ventures",
      "Bessemer",
      "CRV"
    ],
    "oneLiner": "机器身份与API密钥安全管理",
    "techStack": [
      "非人类身份安全",
      "供应链、教育、人力与垂直行业 SaaS",
      "Defense & Security"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资4500万美元；AI Agent身份安全",
    "shareholders": "Menlo、Bessemer、CRV等",
    "founderBackground": "Alon Jackson（CEO）、Idan Waldman",
    "otherInvestors": [
      "CRV"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "k2-space",
    "name": "K2 Space",
    "region": "US",
    "country": "US",
    "hq": "美国 · 洛杉矶",
    "foundedAt": "2022",
    "announcedAt": "2025-02-15",
    "roundRaw": "Series B",
    "amountRaw": "1.1亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Thrive Capital",
      "Lightspeed",
      "Andreessen Horowitz",
      "Altimeter",
      "Space Capital",
      "Boeing HorizonX"
    ],
    "oneLiner": "大型卫星平台与批产制造，面向国防与商业星座",
    "techStack": [
      "Mega-Class Satellite Bus",
      "20kW Solar Array",
      "Multi-Orbit"
    ],
    "websiteUrl": "https://www.k2space.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "30亿美元",
    "highlights": "2025年估值30亿美元；获国防订单",
    "shareholders": "Thrive、Lightspeed、a16z等",
    "founderBackground": "Max Haot等（SpaceX/Planet背景）",
    "confidenceGrade": "B"
  },
  {
    "slug": "together-ai-us",
    "name": "Together AI",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2022",
    "announcedAt": "2025-02-15",
    "roundRaw": "Series B",
    "amountRaw": "3.05亿美元",
    "aiCategory": "HYBRID",
    "sector": "推理云与 GPU 算力集群",
    "investors": [
      "General Catalyst",
      "Prosperity7",
      "NVIDIA",
      "SalesforceVentures"
    ],
    "oneLiner": "开源模型推理云与训练平台，提供GPU集群与API",
    "techStack": [
      "AI云",
      "推理云与 GPU 算力集群",
      "AI Silicon / ASIC"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "33亿美元",
    "highlights": "2025年估值33亿美元；开源模型生态覆盖广",
    "shareholders": "General Catalyst、Prosperity7、NVIDIA、Salesforce等",
    "founderBackground": "Vipul Ved Prakash（CEO）",
    "otherInvestors": [
      "Prosperity7"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "origin-quantum-cn",
    "name": "本源量子",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 合肥",
    "foundedAt": "2017",
    "announcedAt": "2024-12-15",
    "roundRaw": "B轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "深创投",
      "中金资本",
      "合肥产投",
      "国科嘉和",
      "国投创合",
      "中国移动投资"
    ],
    "oneLiner": "超导量子计算机、量子测控系统与量子软件",
    "techStack": [
      "Superconducting Qubit",
      "Quantum OS",
      "Cryogenics"
    ],
    "websiteUrl": "https://originqc.com.cn",
    "sourceLabel": "公司公告",
    "valuationRaw": "约70亿元",
    "highlights": "国内量子计算产业化代表；2024年B轮数亿元；量子云平台对外开放",
    "shareholders": "深创投、中金资本、合肥产投、国科嘉和等",
    "founderBackground": "郭光灿，中科院院士；郭国平，中科大教授",
    "confidenceGrade": "B"
  },
  {
    "slug": "d-matrix-us",
    "name": "d-Matrix",
    "region": "US",
    "country": "US",
    "hq": "美国 · 库比蒂诺",
    "foundedAt": "2019",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series B",
    "amountRaw": "2.75亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "云端推理与训练芯片",
    "investors": [
      "Temasek",
      "Franklin Templeton",
      "M12",
      "NEA",
      "Playground Global",
      "Nautilus",
      "QIA"
    ],
    "oneLiner": "Chiplet架构AI推理芯片与内存计算，面向数据中心",
    "techStack": [
      "DIMC",
      "Chiplet Architecture",
      "Corsair Inference Card"
    ],
    "websiteUrl": "https://www.d-matrix.ai",
    "sourceLabel": "公司公告",
    "valuationRaw": "20亿美元",
    "highlights": "2024年估值20亿美元；推理卡进入客户测试",
    "shareholders": "Temasek、Franklin Templeton、M12、NEA等",
    "founderBackground": "Sid Sheth（CEO）",
    "otherInvestors": [
      "Temasek",
      "Franklin Templeton"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "quandela-fr",
    "name": "Quandela",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 马西",
    "foundedAt": "2017",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series B",
    "amountRaw": "5000万欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Bpifrance",
      "Serena",
      "EIC",
      "Omnes Capital",
      "Credit Mutuel Innovation"
    ],
    "oneLiner": "光量子计算机与光子芯片",
    "techStack": [
      "Single-Photon Source",
      "Photonic Quantum Cloud",
      "Perceval SDK"
    ],
    "websiteUrl": "https://www.quandela.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资5000万欧元；光量子路线代表",
    "shareholders": "Bpifrance、Serena、EIC等",
    "founderBackground": "Pascale Senellart（CNRS）、Valérian Giesz、Niccolo Somaschi",
    "otherInvestors": [
      "EIC"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "the-exploration-company-eu",
    "name": "The ExplorationCompany",
    "region": "EU",
    "country": "EU",
    "hq": "德国/法国 · 慕尼黑",
    "foundedAt": "2021",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series B",
    "amountRaw": "1.5亿欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Balderton",
      "EQT Ventures",
      "Bpifrance",
      "DeepTech &Climate Fonds",
      "DeepTech & Climate Fonds",
      "Plural",
      "Cherry Ventures",
      "Partech"
    ],
    "oneLiner": "可复用轨道飞行器Nyx，面向空间站货运",
    "techStack": [
      "Nyx Reusable Spacecraft",
      "Cryogenic Propulsion",
      "LEO/Lunar Logistics"
    ],
    "websiteUrl": "https://www.exploration.space",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1.5亿欧元；获ESA与商业客户合同",
    "shareholders": "Balderton、EQT、Bpifrance等",
    "founderBackground": "Hélène Huby（CEO，前Airbus/ArianeGroup）",
    "otherInvestors": [
      "DeepTech & Climate Fonds"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "powerx-jp",
    "name": "PowerX",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2021",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series B",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "JIC",
      "Toyota Ventures",
      "SBI Investment",
      "Spiral Capital",
      "JAFCO",
      "三菱UFJ资本",
      "Dai-ichi Life",
      "Sumitomo Mitsui Trust"
    ],
    "oneLiner": "集装箱式储能与海上输电船",
    "techStack": [
      "BESS Mega Power",
      "Battery Tanker Ship",
      "EV Hypercharger"
    ],
    "websiteUrl": "https://power-x.jp",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；电池储能与Power Transfer",
    "shareholders": "JIC、Toyota Ventures、SBI等",
    "founderBackground": "伊藤正裕（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "impulse-space",
    "name": "Impulse Space",
    "region": "US",
    "country": "US",
    "hq": "美国 · 雷东多海滩",
    "foundedAt": "2021",
    "announcedAt": "2024-10-15",
    "roundRaw": "Series B",
    "amountRaw": "1.5亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Founders Fund",
      "Lux Capital",
      "DCVC",
      "Space Capital",
      "RTX Ventures"
    ],
    "oneLiner": "轨道转移飞行器与空间物流服务",
    "techStack": [
      "Orbital Transfer Vehicle",
      "Helios Kick Stage",
      "In-Space Mobility"
    ],
    "websiteUrl": "https://www.impulsespace.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1.5亿美元；为卫星提供最后一段轨道运输",
    "shareholders": "Founders Fund、Lux、DCVC等",
    "founderBackground": "Tom Mueller（前SpaceX推进系统负责人）",
    "confidenceGrade": "B"
  },
  {
    "slug": "wrtn-kr",
    "name": "Wrtn",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2021",
    "announcedAt": "2024-10-15",
    "roundRaw": "Series B",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "企业协同、知识检索与设计软件",
    "investors": [
      "Kakao Ventures",
      "Naver D2SF",
      "KB Investment"
    ],
    "oneLiner": "AI写作与角色聊天应用",
    "techStack": [
      "生成式AI",
      "企业协同、知识检索与设计软件"
    ],
    "websiteUrl": "https://platum.kr",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；韩国C端AI应用",
    "shareholders": "Kakao Ventures、Naver、KB等",
    "founderBackground": "이세영（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "turingq-cn",
    "name": "图灵量子",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2021",
    "announcedAt": "2024-09-15",
    "roundRaw": "B轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "深创投",
      "联想创投",
      "上海科创投",
      "松禾资本",
      "君联资本",
      "毅达资本"
    ],
    "oneLiner": "光量子计算芯片、系统与光子集成平台",
    "techStack": [
      "Photonic Quantum Chip",
      "Optical Computing",
      "Quantum AI"
    ],
    "websiteUrl": "https://www.turingq.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年B轮数亿元；光量子计算与光互连双线布局",
    "shareholders": "深创投、联想创投、上海科创投等",
    "founderBackground": "金贤敏，上海交通大学教授",
    "confidenceGrade": "B"
  },
  {
    "slug": "generate-biomedicines-us",
    "name": "Generate Biomedicines",
    "region": "US",
    "country": "US",
    "hq": "美国 · 萨默维尔",
    "foundedAt": "2018",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series C",
    "amountRaw": "2.73亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "AI 创新药与分子设计",
    "investors": [
      "Flagship Pioneering",
      "NVIDIA NVentures",
      "AMDVentures"
    ],
    "oneLiner": "生成式生物学平台与蛋白质药物设计",
    "techStack": [
      "AI生物",
      "AI 创新药与分子设计",
      "AI4S BioPharma"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资2.73亿美元；多条管线进入临床前",
    "shareholders": "Flagship、NVIDIA、AMD等",
    "founderBackground": "Flagship Pioneering孵化，Mike Nally（CEO）",
    "otherInvestors": [
      "Flagship Pioneering",
      "AMDVentures"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "terray-therapeutics-us",
    "name": "Terray Therapeutics",
    "region": "US",
    "country": "US",
    "hq": "美国 · 帕萨迪纳",
    "foundedAt": "2018",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series B",
    "amountRaw": "1.2亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "AI 创新药与分子设计",
    "investors": [
      "NVIDIA NVentures",
      "Bedford Ridge Capital",
      "DigitalisVentures"
    ],
    "oneLiner": "高通量化学数据与AI药物发现平台",
    "techStack": [
      "AI制药",
      "AI 创新药与分子设计"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1.2亿美元；自建超大规模化学数据集",
    "shareholders": "NVIDIA、Bedford Ridge、Digitalis等",
    "founderBackground": "Jacob Berlin（CEO）",
    "otherInvestors": [
      "Bedford Ridge Capital",
      "DigitalisVentures"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "alice-and-bob-fr",
    "name": "Alice & Bob",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 巴黎",
    "foundedAt": "2020",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series B",
    "amountRaw": "1亿欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Elaia",
      "Bpifrance",
      "Serena",
      "EIC",
      "Future French Champions",
      "AXA Venture Partners",
      "Breega"
    ],
    "oneLiner": "猫量子比特（cat qubit）容错量子计算",
    "techStack": [
      "Cat Qubits",
      "Hardware-Efficient QEC",
      "Superconducting QPU"
    ],
    "websiteUrl": "https://alice-bob.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1亿欧元；硬件级纠错路线",
    "shareholders": "Elaia、Bpifrance、Serena等",
    "founderBackground": "Théau Peronnin、Raphaël Lescanne",
    "otherInvestors": [
      "EIC"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "iqm-quantum-fi",
    "name": "IQM QuantumComputers",
    "region": "EU",
    "country": "FI",
    "hq": "芬兰 · 埃斯波",
    "foundedAt": "2018",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series B",
    "amountRaw": "1.28亿欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "EIFO",
      "Tesi",
      "MIG Capital",
      "Bayern Kapital",
      "BayernKapital",
      "Ten Eleven Ventures",
      "World Fund"
    ],
    "oneLiner": "超导量子计算机与量子云服务",
    "techStack": [
      "On-Premise Superconducting QPU",
      "Radiance System",
      "HPC-Quantum"
    ],
    "websiteUrl": "https://www.meetiqm.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1.28亿欧元；欧洲量子硬件代表",
    "shareholders": "EIFO、Tesi、MIG、Bayern Kapital等",
    "founderBackground": "Jan Goetz、Juha Vartiainen、Kuan Yen Tan、Mikko Möttönen",
    "otherInvestors": [
      "Tesi",
      "MIG Capital",
      "BayernKapital"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "nara-space-kr",
    "name": "Nara Space",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2015",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series B",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "SBI Investment Korea",
      "Korea Investment Partners"
    ],
    "oneLiner": "小型卫星与对地观测",
    "techStack": [
      "卫星",
      "供应链、教育、人力与垂直行业 SaaS",
      "Commercial Space"
    ],
    "websiteUrl": "https://platum.kr",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；韩国卫星新势力",
    "shareholders": "SBI、KIP等",
    "founderBackground": "박재필（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "twelvelabs-kr",
    "name": "Twelve Labs",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2021",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series B",
    "amountRaw": "5000万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "氢能、地热与碳捕集清洁能源",
    "investors": [
      "NEA",
      "Index Ventures",
      "Kakao Ventures",
      "NVIDIA NVentures",
      "Korea Investment Partners",
      "Woori Venture Partners",
      "Samsung NEXT"
    ],
    "oneLiner": "视频理解多模态模型与API",
    "techStack": [
      "Video Foundation Model",
      "Marengo Embeddings",
      "Multimodal Search"
    ],
    "websiteUrl": "https://www.twelvelabs.io",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资5000万美元；企业视频检索",
    "shareholders": "NEA、Index、Kakao Ventures等",
    "founderBackground": "Jae Lee（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "commonwealth-fusion-systems",
    "name": "Commonwealth FusionSystems",
    "region": "US",
    "country": "US",
    "hq": "美国 · 德文斯",
    "foundedAt": "2018",
    "announcedAt": "2024-08-15",
    "roundRaw": "Series B",
    "amountRaw": "18亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "Breakthrough Energy Ventures",
      "Google",
      "Eni",
      "EQT",
      "Piva Capital",
      "Khosla Ventures",
      "NVIDIA NVentures",
      "Tiger Global",
      "GV"
    ],
    "oneLiner": "高温超导托卡马克SPARC与ARC商业聚变堆",
    "techStack": [
      "SPARC Tokamak",
      "HTS 20T Magnets",
      "ARC Power Plant"
    ],
    "websiteUrl": "https://cfs.energy",
    "sourceLabel": "公司公告",
    "valuationRaw": "80亿美元以上",
    "highlights": "2024年完成18亿美元B轮；SPARC建设推进；与谷歌、Eni合作",
    "shareholders": "Breakthrough Energy、Google、Eni、EQT等",
    "founderBackground": "Bob Mumgaard（CEO）、Dan Brunner、BrandonSorbom（MIT）",
    "otherInvestors": [
      "Eni",
      "Piva Capital"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "magic-dev-us",
    "name": "Magic.dev",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2022",
    "announcedAt": "2024-08-15",
    "roundRaw": "Series B",
    "amountRaw": "3.2亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "AI 编程与软件工程智能体",
    "investors": [
      "Eric Schmidt",
      "Index Ventures",
      "Sequoia Capital",
      "NatFriedman",
      "Nat Friedman"
    ],
    "oneLiner": "超长上下文代码模型与AI软件工程助手",
    "techStack": [
      "AI编程",
      "AI 编程与软件工程智能体"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "15亿美元",
    "highlights": "2024年估值15亿美元；主打超长上下文代码理解",
    "shareholders": "Eric Schmidt、Index、Sequoia、Nat Friedman等",
    "founderBackground": "Eric Steinberger、Sebastian De Ro",
    "otherInvestors": [
      "Eric Schmidt",
      "Nat Friedman"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "gitai-jp",
    "name": "GITAI",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2016",
    "announcedAt": "2024-08-15",
    "roundRaw": "Series B",
    "amountRaw": "4000万美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "JIC",
      "SBI Investment",
      "Mitsubishi UFJ Capital",
      "Global Brain",
      "SPARX Group",
      "Dai-ichi Life",
      "Toyota Ventures",
      "Genesia Ventures"
    ],
    "oneLiner": "空间站与月球表面作业机器人",
    "techStack": [
      "Space Robotics",
      "ISS Demonstrated Arm",
      "Lunar Rover"
    ],
    "websiteUrl": "https://gitai.tech",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资4000万美元；NASA与JAXA项目",
    "shareholders": "JIC、SBI、MUFG等",
    "founderBackground": "中ノ瀬翔（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "telexistence-jp",
    "name": "Telexistence",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2017",
    "announcedAt": "2024-07-15",
    "roundRaw": "Series B",
    "amountRaw": "1.7亿美元",
    "aiCategory": "HYBRID",
    "sector": "商用服务与末端配送机器人",
    "investors": [
      "SoftBank Vision Fund",
      "Airbus Ventures",
      "Mitsui",
      "SoftBank Corp",
      "Foxconn",
      "Globis Capital Partners",
      "KDDI Open Innovation Fund"
    ],
    "oneLiner": "远程操控与货架补货机器人",
    "techStack": [
      "TX SCARA Robot",
      "Gordon AI Control",
      "Retail Automation"
    ],
    "websiteUrl": "https://tx-inc.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1.7亿美元；与全家、7-11合作",
    "shareholders": "SoftBank、Airbus Ventures、Mitsui等",
    "founderBackground": "富岡仁（CEO）",
    "otherInvestors": [
      "Airbus Ventures"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "beacon-therapeutics-uk",
    "name": "Beacon Therapeutics",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 伦敦",
    "foundedAt": "2022",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series B",
    "amountRaw": "1.7亿美元",
    "aiCategory": "HYBRID",
    "sector": "基因编辑与合成生物学",
    "investors": [
      "Syncona",
      "Forbion",
      "Sofinnova Partners",
      "TCGCrossover",
      "TCG Crossover",
      "Oxford Science Enterprises",
      "TCGX"
    ],
    "oneLiner": "视网膜基因治疗与眼科管线",
    "techStack": [
      "AAV Gene Therapy",
      "Ophthalmology",
      "Clinical Biotech"
    ],
    "websiteUrl": "https://www.beacontx.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1.7亿美元；Syncona孵化",
    "shareholders": "Syncona、Forbion、Sofinnova、TCG等",
    "founderBackground": "Syncona孵化，管理团队来自基因治疗领域",
    "otherInvestors": [
      "TCG Crossover"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "candela-se",
    "name": "Candela",
    "region": "EU",
    "country": "SE",
    "hq": "瑞典 · 斯德哥尔摩",
    "foundedAt": "2014",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series B",
    "amountRaw": "2400万欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "智能出行与自动驾驶",
    "investors": [
      "EQT Ventures",
      "Industrifonden",
      "SEB Greentech",
      "Groupe Beneteau",
      "Northzone"
    ],
    "oneLiner": "水翼电动客运船与快充系统",
    "techStack": [
      "Electric Hydrofoil",
      "Flight Control Computer",
      "Clean Maritime"
    ],
    "websiteUrl": "https://candela.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资2400万欧元；商业化客运航线",
    "shareholders": "EQT Ventures、Industrifonden、SEB等",
    "founderBackground": "Gustav Hasselskog（CEO）",
    "otherInvestors": [
      "SEB Greentech"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "perigee-aerospace-kr",
    "name": "Perigee Aerospace",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 大田",
    "foundedAt": "2018",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series B",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Korea Investment Partners",
      "SBI Investment Korea",
      "LB Investment",
      "KB Investment",
      "Bluepoint Partners",
      "Wonik Investment"
    ],
    "oneLiner": "Blue Whales小型运载火箭",
    "techStack": [
      "Blue Whale 1 Rocket",
      "Methalox Engine",
      "Sea Launch"
    ],
    "websiteUrl": "https://www.perigee.kr",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；韩国民营火箭代表",
    "shareholders": "KIP、SBI等",
    "founderBackground": "윤신일（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "nt-tao-il",
    "name": "NT-Tao",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2019",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series B",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "Pitango",
      "OurCrowd",
      "Delek US",
      "Honda Xcelerator",
      "Next Gear",
      "Terra Venture Partners"
    ],
    "oneLiner": "紧凑型核聚变装置",
    "techStack": [
      "Compact Stellarator",
      "Ultra-Fast Plasma Heating",
      "Modular 20MW Fusion"
    ],
    "websiteUrl": "https://www.nt-tao.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；以色列聚变代表",
    "shareholders": "Pitango、OurCrowd等",
    "founderBackground": "Oded Gour-Lavie（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "quantum-motion-uk",
    "name": "Quantum Motion",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 伦敦",
    "foundedAt": "2019",
    "announcedAt": "2024-02-15",
    "roundRaw": "Series B",
    "amountRaw": "4200万英镑",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Octopus Ventures",
      "IP Group",
      "Bosch Ventures",
      "In-Q-Tel",
      "Oxford Science Enterprises",
      "OxfordScience Enterprises",
      "Inkef Capital",
      "Porsche SE"
    ],
    "oneLiner": "硅基量子比特与CMOS兼容量子处理器",
    "techStack": [
      "Silicon Spin Qubits",
      "CMOS Foundry Compatible",
      "Cryo-CMOS"
    ],
    "websiteUrl": "https://quantummotion.tech",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资4200万英镑；硅量子路线代表",
    "shareholders": "Octopus、IP Group、Bosch、In-Q-Tel等",
    "founderBackground": "John Morton（UCL教授）、Simon Benjamin（牛津教授）",
    "otherInvestors": [
      "Bosch Ventures",
      "OxfordScience Enterprises"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "classiq-il",
    "name": "Classiq",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2020",
    "announcedAt": "2024-02-15",
    "roundRaw": "Series B",
    "amountRaw": "4000万美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Team8",
      "OurCrowd",
      "NEA",
      "Entrée Capital",
      "Samsung NEXT",
      "HSBC",
      "Phoenix"
    ],
    "oneLiner": "量子算法设计与编译平台",
    "techStack": [
      "Quantum Circuit Synthesis",
      "Qmod Language",
      "Enterprise Quantum"
    ],
    "websiteUrl": "https://www.classiq.io",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资4000万美元；与多家硬件厂商合作",
    "shareholders": "Team8、OurCrowd、NEA等",
    "founderBackground": "Nir Minerbi（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "orienspace-cn",
    "name": "东方空间",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 烟台",
    "foundedAt": "2020",
    "announcedAt": "2024-01-15",
    "roundRaw": "B轮",
    "amountRaw": "近6亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "红杉中国",
      "经纬创投",
      "深创投",
      "真格基金",
      "基石资本",
      "越秀产业基金"
    ],
    "oneLiner": "引力系列运载火箭，主打海上发射与大运力",
    "techStack": [
      "Gravity-1 Rocket",
      "Reusable Launch Vehicle",
      "Propulsion"
    ],
    "websiteUrl": "https://www.orienspace.com",
    "sourceLabel": "36氪",
    "highlights": "引力一号完成全球最大固体火箭海上发射；推进可复用液体火箭",
    "shareholders": "红杉中国、经纬创投、深创投、真格基金等",
    "founderBackground": "姚颂，清华大学电子系，前深鉴科技创始人",
    "confidenceGrade": "B"
  },
  {
    "slug": "pld-space-es",
    "name": "PLD Space",
    "region": "EU",
    "country": "ES",
    "hq": "西班牙 · 埃尔切",
    "foundedAt": "2011",
    "announcedAt": "2024-01-15",
    "roundRaw": "Series B",
    "amountRaw": "1.2亿欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Kibo Ventures",
      "JME Ventures",
      "Aciturri",
      "Bulltech",
      "CDTI",
      "Arcano Partners",
      "Wayra"
    ],
    "oneLiner": "Miura系列可复用运载火箭",
    "techStack": [
      "MIURA 5 Rocket",
      "Reusable Booster",
      "European Launch"
    ],
    "websiteUrl": "https://www.pldspace.com",
    "sourceLabel": "公司公告",
    "highlights": "2023年Miura 1亚轨道首飞；2024年融资1.2亿欧元",
    "shareholders": "Kibo、JME、Aciturri等",
    "founderBackground": "Raúl Torres、Raúl Verdú",
    "otherInvestors": [
      "JME Ventures",
      "Aciturri",
      "Bulltech"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "pasqal-fr",
    "name": "Pasqal",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 马西",
    "foundedAt": "2019",
    "announcedAt": "2024-01-15",
    "roundRaw": "Series B",
    "amountRaw": "1亿欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Bpifrance",
      "Temasek",
      "European Innovation Council",
      "European InnovationCouncil",
      "Eurazeo",
      "Daphni",
      "Ardian"
    ],
    "oneLiner": "中性原子量子计算机与量子模拟",
    "techStack": [
      "Neutral Atom Qubits",
      "Fresnel QPU",
      "Analog Quantum Simulation"
    ],
    "websiteUrl": "https://www.pasqal.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1亿欧元；与多家工业客户合作",
    "shareholders": "Bpifrance、Temasek、EIC等",
    "founderBackground": "Georges-Olivier Reymond、Antoine Browaeys、Thierry Lahaye",
    "otherInvestors": [
      "Temasek",
      "European InnovationCouncil"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "galaxyspace-cn",
    "name": "银河航天",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2018",
    "announcedAt": "2024-06-15",
    "roundRaw": "B+轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "顺为资本",
      "IDG资本",
      "建银国际",
      "高瓴",
      "小米产投",
      "五源资本",
      "君联资本",
      "中金资本"
    ],
    "oneLiner": "低轨宽带通信卫星与卫星互联网解决方案",
    "techStack": [
      "LEO Broadband Satellite",
      "Phased Array",
      "Space Factory"
    ],
    "websiteUrl": "https://www.galaxyspace.com",
    "sourceLabel": "公司公告",
    "highlights": "自研卫星批产能力；参与国内低轨星座建设；2024年B+轮",
    "shareholders": "顺为资本、IDG资本、建银国际、高瓴等",
    "founderBackground": "徐鸣，前猎豹移动总裁",
    "otherInvestors": [
      "顺为资本",
      "建银国际"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "agibot-zhiyuan-cn",
    "name": "智元机器人",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2023",
    "announcedAt": "2025-12-15",
    "roundRaw": "C轮",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "腾讯投资",
      "高瓴",
      "蓝驰创投",
      "比亚迪创投",
      "上汽集团",
      "北汽产投",
      "正大集团",
      "红杉中国",
      "上海科创投"
    ],
    "oneLiner": "远征、灵犀系列人形机器人与具身基座模型，覆盖工业、商业、家庭",
    "techStack": [
      "Humanoid Mass Production",
      "GO-1 VLA",
      "Dexterous Hand"
    ],
    "websiteUrl": "https://www.agibot.com",
    "sourceLabel": "公司公告、科创板日报",
    "valuationRaw": "约150亿元",
    "highlights": "2025年控股上纬新材63.62%，完成股改；中国移动7800万元订单；C轮引入国际产业方",
    "shareholders": "邓泰华与彭志辉团队；腾讯、高瓴、蓝驰、比亚迪、上汽、北汽、正大；控股上纬新材",
    "founderBackground": "邓泰华，前华为副总裁；彭志辉（稚晖君），前华为天才少年",
    "otherInvestors": [
      "上汽集团",
      "北汽产投",
      "正大集团"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "ht-cn-dbsu9a",
    "name": "月之暗面",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2023",
    "announcedAt": "2025-11-15",
    "roundRaw": "C轮",
    "amountRaw": "约6亿美元（进行中）",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "阿里战投",
      "腾讯投资",
      "红杉中国",
      "高榕创投",
      "真格基金",
      "IDG资本"
    ],
    "oneLiner": "开发Kimi智能助手与长上下文大模型，主打超长文本理解、推理与Agent能力",
    "techStack": [
      "AI大模型",
      "基础大模型与前沿架构"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪、晚点LatePost（轮次进行中）",
    "valuationRaw": "投前约38亿美元",
    "highlights": "2024年单笔融资超10亿美元；Kimi长期位居国内AI原生应用月活前列；2025年新一轮估值较上轮显著提升",
    "shareholders": "累计股东包括阿里、腾讯、红杉中国、高榕创投、真格基金、IDG资本、小红书；创始团队保持控制权",
    "founderBackground": "杨植麟，清华大学计算机系本科、卡内基梅隆大学博士，Transformer-XL与XLNet共同作者",
    "confidenceGrade": "C"
  },
  {
    "slug": "fireworks-ai-us",
    "name": "Fireworks AI",
    "region": "US",
    "country": "US",
    "hq": "美国 · 雷德伍德城",
    "foundedAt": "2022",
    "announcedAt": "2025-10-15",
    "roundRaw": "Series C",
    "amountRaw": "2.5亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "推理云与 GPU 算力集群",
    "investors": [
      "Lightspeed",
      "Index Ventures",
      "Sequoia Capital",
      "NVIDIA"
    ],
    "oneLiner": "高性能模型推理平台，服务企业与开发者",
    "techStack": [
      "AI推理",
      "推理云与 GPU 算力集群"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、媒体",
    "valuationRaw": "40亿美元",
    "highlights": "2025年估值40亿美元；推理延迟与成本优势",
    "shareholders": "Lightspeed、Index、Sequoia、NVIDIA等",
    "founderBackground": "Lin Qiao（前Meta PyTorch负责人）",
    "confidenceGrade": "B"
  },
  {
    "slug": "lightelligence-xizhi-cn",
    "name": "曦智科技",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2017",
    "announcedAt": "2025-09-15",
    "roundRaw": "C轮",
    "amountRaw": "约15亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "光互联与硅光芯片",
    "investors": [
      "腾讯投资",
      "百度风投",
      "经纬创投",
      "中金资本",
      "上海科创投",
      "华登国际"
    ],
    "oneLiner": "光电混合计算芯片与算力集群，覆盖光互连与光计算",
    "techStack": [
      "Silicon Photonics",
      "Optical Interconnect",
      "Photonic Compute"
    ],
    "websiteUrl": "https://www.lightelligence.ai",
    "sourceLabel": "36氪",
    "highlights": "全球光子计算代表企业之一；2025年完成约15亿元融资；产品进入智算中心验证",
    "shareholders": "腾讯、百度、经纬创投、中金资本、上海科创投等",
    "founderBackground": "沈亦晨，MIT物理学博士",
    "confidenceGrade": "B"
  },
  {
    "slug": "cognition-us",
    "name": "Cognition",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2023",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series C",
    "amountRaw": "4亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "AI 编程与软件工程智能体",
    "investors": [
      "Founders Fund",
      "Khosla Ventures",
      "Sequoia Capital",
      "8VC"
    ],
    "oneLiner": "AI软件工程师Devin与编程Agent平台",
    "techStack": [
      "AI编程",
      "AI 编程与软件工程智能体"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "102亿美元",
    "highlights": "2025年估值102亿美元；企业客户增长快",
    "shareholders": "Founders Fund、Khosla、Sequoia、8VC等",
    "founderBackground": "Scott Wu、Steven Hao、Walden Yan",
    "confidenceGrade": "A"
  },
  {
    "slug": "figure-ai",
    "name": "Figure AI",
    "region": "US",
    "country": "US",
    "hq": "美国 · 圣何塞",
    "foundedAt": "2022",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series C",
    "amountRaw": "10亿美元以上",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "Parkway Venture Capital",
      "NVIDIA NVentures",
      "IntelCapital",
      "Samsung NEXT",
      "Brookfield",
      "Intel Capital",
      "M12",
      "Align Ventures",
      "BMW i Ventures"
    ],
    "oneLiner": "通用人形机器人Figure 02/03与Helix具身模型，面向制造、物流、家庭",
    "techStack": [
      "Helix VLA",
      "BotQ Mass Factory",
      "Humanoid OEM"
    ],
    "websiteUrl": "https://www.figure.ai",
    "sourceLabel": "公司公告、Reuters",
    "valuationRaw": "390亿美元",
    "highlights": "2025年Series C超10亿美元，估值390亿美元；与宝马、Figure合作推进产线",
    "shareholders": "Parkway、NVIDIA、Intel、Samsung、Brookfield等",
    "founderBackground": "Brett Adcock，连续创业者，前Archer Aviation创始人",
    "otherInvestors": [
      "Parkway Venture Capital",
      "Brookfield"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "mistral-ai",
    "name": "Mistral AI",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 巴黎",
    "foundedAt": "2023",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series C",
    "amountRaw": "17亿欧元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "ASML",
      "General Catalyst",
      "Lightspeed",
      "AndreessenHorowitz",
      "Bpifrance",
      "NVIDIA",
      "Andreessen Horowitz",
      "Index Ventures"
    ],
    "oneLiner": "开源与商用大模型Mixtral、Le Chat，面向欧洲主权AI与企业市场",
    "techStack": [
      "Open-Weight LLM",
      "Mistral Large",
      "European Sovereign AI"
    ],
    "websiteUrl": "https://mistral.ai",
    "sourceLabel": "公司公告",
    "valuationRaw": "117亿欧元",
    "highlights": "2025年估值117亿欧元；ASML领投；欧洲AI旗舰",
    "shareholders": "ASML、General Catalyst、Lightspeed、a16z、Bpifrance、NVIDIA等",
    "founderBackground": "Arthur Mensch（前DeepMind）、GuillaumeLample、Timothée Lacroix（前Meta）",
    "otherInvestors": [
      "ASML"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "rebellions-kr",
    "name": "Rebellions",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2020",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series C",
    "amountRaw": "2.5亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "云端推理与训练芯片",
    "investors": [
      "Samsung Ventures",
      "Arm",
      "Korea Investment Partners",
      "LB Investment",
      "SK Telecom",
      "SK Square",
      "KT Investment",
      "Korea Development Bank",
      "Kakao Ventures"
    ],
    "oneLiner": "数据中心AI推理芯片ATOM/Rebel",
    "techStack": [
      "REBEL-Quad NPU",
      "HBM3E Chiplet",
      "Data Center Inference"
    ],
    "websiteUrl": "https://rebellions.ai",
    "sourceLabel": "公司公告",
    "valuationRaw": "14亿美元",
    "highlights": "2025年估值14亿美元；Arm与三星入股；与Sapeon合并",
    "shareholders": "Samsung、Arm、KIP、LB等",
    "founderBackground": "朴成炫（CEO）",
    "otherInvestors": [
      "Arm"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "cas-space-cn",
    "name": "中科宇航",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 广州",
    "foundedAt": "2018",
    "announcedAt": "2025-08-15",
    "roundRaw": "C轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "深创投",
      "国投创合",
      "越秀产业基金",
      "粤科金融",
      "国科嘉和",
      "达晨财智"
    ],
    "oneLiner": "力箭系列运载火箭与亚轨道飞行器，面向商业发射与科研",
    "techStack": [
      "Kinetica-1 Rocket",
      "Liquid Reusable Launch",
      "Aerospace"
    ],
    "websiteUrl": "https://www.cas-space.com",
    "sourceLabel": "36氪",
    "highlights": "力箭一号多次成功发射；2025年C轮数亿元；广州南沙基地投产",
    "shareholders": "深创投、国投创合、越秀产业基金、粤科金融、国科嘉和等",
    "founderBackground": "杨毅强，中科院力学研究所出身",
    "confidenceGrade": "B"
  },
  {
    "slug": "minimax-cn",
    "name": "MiniMax",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2021",
    "announcedAt": "2025-07-15",
    "roundRaw": "C轮",
    "amountRaw": "约3亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "阿里战投",
      "腾讯投资",
      "高瓴",
      "红杉中国",
      "IDG资本",
      "米哈游"
    ],
    "oneLiner": "多模态大模型与AI原生应用，代表产品海螺AI、Talkie",
    "techStack": [
      "AI大模型",
      "基础大模型与前沿架构"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "valuationRaw": "约40亿美元",
    "highlights": "海外C端应用收入增长快；语音与视频生成能力突出；2025年完成新一轮融资",
    "shareholders": "阿里、腾讯、高瓴、红杉中国、IDG资本、米哈游等",
    "founderBackground": "闫俊杰，前商汤科技副总裁，中科院博士",
    "otherInvestors": [
      "米哈游"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "ht-cn-c1guc",
    "name": "云深处",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 杭州",
    "foundedAt": "2017",
    "announcedAt": "2025-07-15",
    "roundRaw": "C轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "中国移动",
      "腾讯投资",
      "阿里战投",
      "吉利资本",
      "深创投"
    ],
    "oneLiner": "绝影系列四足机器人与行业解决方案，覆盖电力巡检、消防、安防",
    "techStack": [
      "四足机器人",
      "通用人形与仿生整机",
      "Robotics"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "证券时报",
    "highlights": "2025年C轮数亿元；行业级四足机器人出货领先；进入海外市场",
    "shareholders": "中国移动、腾讯、阿里、吉利、深创投等",
    "founderBackground": "朱秋国，浙江大学副教授",
    "otherInvestors": [
      "吉利资本"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "furiosaai-kr",
    "name": "FuriosaAI",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2017",
    "announcedAt": "2025-07-15",
    "roundRaw": "Series C bridge",
    "amountRaw": "1.25亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "云端推理与训练芯片",
    "investors": [
      "Korea Investment Partners",
      "LB Investment",
      "Naver",
      "Korea Development Bank",
      "DSC Investment",
      "Naver D2SF",
      "IBK Capital",
      "Company K Partners",
      "Aju IB Investment"
    ],
    "oneLiner": "数据中心AI推理芯片RNGD",
    "techStack": [
      "RNGD AI Chip",
      "Tensor Contraction Processor",
      "TSMC 5nm HBM3"
    ],
    "websiteUrl": "https://furiosa.ai",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资1.25亿美元；与LG AI Research合作",
    "shareholders": "KIP、LB、Naver等",
    "founderBackground": "白俊昊（CEO）",
    "confidenceGrade": "A"
  },
  {
    "slug": "axera-semi-cn",
    "name": "爱芯元智",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2019",
    "announcedAt": "2025-06-15",
    "roundRaw": "C轮",
    "amountRaw": "约10亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "智能出行与自动驾驶",
    "investors": [
      "韦豪创芯",
      "美团龙珠",
      "腾讯投资",
      "启明创投",
      "蔚来资本",
      "临芯投资"
    ],
    "oneLiner": "自研AI-ISP与NPU，面向智能驾驶与智能IoT的平台型芯片",
    "techStack": [
      "Edge AI SoC",
      "AI-ISP",
      "Automotive NPU"
    ],
    "websiteUrl": "https://www.axera-tech.com",
    "sourceLabel": "36氪",
    "highlights": "车规与边缘视觉芯片出货量领先；2025年完成约10亿元融资",
    "shareholders": "韦豪创芯、美团龙珠、腾讯、启明创投等",
    "founderBackground": "仇肖莘，前紫光展锐CTO",
    "otherInvestors": [
      "韦豪创芯"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "hadrian-us",
    "name": "Hadrian",
    "region": "US",
    "country": "US",
    "hq": "美国 · 托伦斯",
    "foundedAt": "2020",
    "announcedAt": "2025-06-15",
    "roundRaw": "Series C",
    "amountRaw": "2.6亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "防务科技与自主安全系统",
    "investors": [
      "Founders Fund",
      "Andreessen Horowitz",
      "Lux Capital",
      "Insight Partners"
    ],
    "oneLiner": "航天与国防精密零部件自动化工厂",
    "techStack": [
      "先进制造",
      "防务科技与自主安全系统",
      "Commercial Space"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "16亿美元",
    "highlights": "2025年估值16亿美元；为SpaceX、Anduril等供货",
    "shareholders": "Founders Fund、a16z、Lux、Insight等",
    "founderBackground": "Chris Power（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "upwind-il",
    "name": "Upwind",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2021",
    "announcedAt": "2025-06-15",
    "roundRaw": "Series C",
    "amountRaw": "1亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "云安全与软件供应链安全",
    "investors": [
      "Cyberstarts",
      "Index Ventures",
      "Greylock"
    ],
    "oneLiner": "运行时云安全与AI风险监测",
    "techStack": [
      "云安全",
      "云安全与软件供应链安全",
      "Defense & Security"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资1亿美元；云原生安全",
    "shareholders": "Cyberstarts、Index、Greylock等",
    "founderBackground": "Ami Luttwak、Yonatan Goldschmidt",
    "confidenceGrade": "B"
  },
  {
    "slug": "quantum-machines-il",
    "name": "Quantum Machines",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2018",
    "announcedAt": "2025-02-15",
    "roundRaw": "Series C",
    "amountRaw": "1.7亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Pitango",
      "Aleph",
      "83North",
      "Insight Partners",
      "PSG Equity",
      "Intel Capital",
      "Red Dot",
      "TLV Partners",
      "Battery Ventures",
      "Harel Insurance"
    ],
    "oneLiner": "量子计算机控制系统与OPX平台",
    "techStack": [
      "OPX1000 Controller",
      "DGX Quantum",
      "Pulse-Level QEC"
    ],
    "websiteUrl": "https://www.quantum-machines.co",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资1.7亿美元；客户覆盖全球过半量子硬件公司",
    "shareholders": "Pitango、Aleph、83North、Insight等",
    "founderBackground": "Itamar Sivan（CEO）、Yonatan Cohen、NissimOfek",
    "confidenceGrade": "A"
  },
  {
    "slug": "space-pioneer-cn",
    "name": "天兵科技",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2019",
    "announcedAt": "2025-01-15",
    "roundRaw": "C轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "中金资本",
      "建银国际",
      "经纬创投",
      "国投创合",
      "深创投",
      "毅达资本",
      "洪泰基金"
    ],
    "oneLiner": "天龙系列液体运载火箭，主打卫星互联网组网发射",
    "techStack": [
      "Tianlong-3",
      "Kerolox Engine",
      "Reusable Rocket"
    ],
    "websiteUrl": "https://www.spacepioneer.cc",
    "sourceLabel": "36氪",
    "highlights": "天龙二号已入轨；天龙三号瞄准大运力与可复用",
    "shareholders": "中金资本、建银国际、经纬创投、国投创合等",
    "founderBackground": "康永来，航天一院出身",
    "otherInvestors": [
      "建银国际"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "stoke-space",
    "name": "Stoke Space",
    "region": "US",
    "country": "US",
    "hq": "美国 · 肯特",
    "foundedAt": "2019",
    "announcedAt": "2025-01-15",
    "roundRaw": "Series C",
    "amountRaw": "2.6亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Founders Fund",
      "In-Q-Tel",
      "Breakthrough EnergyVentures",
      "Toyota Ventures",
      "Breakthrough Energy Ventures",
      "Industrious Ventures",
      "NFX",
      "Point72",
      "Space Capital"
    ],
    "oneLiner": "全复用运载火箭Nova，主打快速复用与低成本发射",
    "techStack": [
      "Nova Rocket",
      "Full Rapid Reusability",
      "Active Cooled Heatshield"
    ],
    "websiteUrl": "https://www.stokespace.com",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资2.6亿美元；二级复用技术验证推进",
    "shareholders": "Founders Fund、In-Q-Tel、Breakthrough、ToyotaVentures等",
    "founderBackground": "Andy Lapsa（CEO，前Blue Origin）",
    "confidenceGrade": "B"
  },
  {
    "slug": "minospace-cn",
    "name": "微纳星空",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2017",
    "announcedAt": "2024-12-15",
    "roundRaw": "C轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "深创投",
      "中金资本",
      "国投创合",
      "同创伟业",
      "元禾控股",
      "东方富海",
      "中科创星"
    ],
    "oneLiner": "商业卫星整星制造与载荷，覆盖遥感、通信、科学试验",
    "techStack": [
      "Commercial Satellites",
      "SAR Imaging",
      "Satellite Bus"
    ],
    "websiteUrl": "https://www.minospace.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年C轮数亿元；交付多颗商业卫星；具备批产能力",
    "shareholders": "深创投、中金资本、国投创合、同创伟业等",
    "founderBackground": "高恩宇，航天五院出身",
    "confidenceGrade": "B"
  },
  {
    "slug": "true-anomaly-us",
    "name": "True Anomaly",
    "region": "US",
    "country": "US",
    "hq": "美国 · 丹佛",
    "foundedAt": "2022",
    "announcedAt": "2024-12-15",
    "roundRaw": "Series C",
    "amountRaw": "1亿美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Eclipse",
      "Riot Ventures",
      "Narya Capital"
    ],
    "oneLiner": "太空域感知卫星与空间安全软件",
    "techStack": [
      "太空安全",
      "供应链、教育、人力与垂直行业 SaaS",
      "Defense & Security",
      "Commercial Space"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1亿美元；获美国太空军合同",
    "shareholders": "Eclipse、Riot、Narya等",
    "founderBackground": "Even Rogers（CEO，前美军太空军官）",
    "otherInvestors": [
      "Riot Ventures",
      "Narya Capital"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "kyoto-fusioneering-jp",
    "name": "Kyoto Fusioneering",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2019",
    "announcedAt": "2024-12-15",
    "roundRaw": "Series C",
    "amountRaw": "100亿日元",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "JIC",
      "Mitsubishi",
      "Kyoto University",
      "Coral Capital",
      "Kyoto iCAP",
      "三菱UFJ资本",
      "Mitsui Sumitomo Capital",
      "INPEX"
    ],
    "oneLiner": "聚变堆关键部件与氚处理系统",
    "techStack": [
      "Fusion Gyrotron",
      "Tritium Breeding Blanket",
      "UNITY Test Plant"
    ],
    "websiteUrl": "https://kyotofusioneering.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资100亿日元；为全球聚变项目供货",
    "shareholders": "JIC、Mitsubishi等",
    "founderBackground": "小西哲之（京都大学）",
    "otherInvestors": [
      "Kyoto University"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "deepx-kr",
    "name": "DeepX",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2018",
    "announcedAt": "2024-12-15",
    "roundRaw": "Series C",
    "amountRaw": "8000万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "端侧与边缘 AI 芯片",
    "investors": [
      "Korea Investment Partners",
      "LB Investment",
      "SBIInvestment Korea",
      "SkyLake Equity Partners",
      "BNW Investment",
      "Timefolio",
      "Aju IB Investment",
      "Samsung Ventures"
    ],
    "oneLiner": "低功耗边缘AI推理芯片DX系列",
    "techStack": [
      "DX-M1 Edge NPU",
      "Samsung 5nm",
      "Ultra-Low Wattage AI"
    ],
    "websiteUrl": "https://deepx.ai",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资8000万美元；机器人/安防场景",
    "shareholders": "KIP、LB、SBI等",
    "founderBackground": "金禄元（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "hermeus-us",
    "name": "Hermeus",
    "region": "US",
    "country": "US",
    "hq": "美国 · 亚特兰大",
    "foundedAt": "2018",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series C",
    "amountRaw": "1亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Khosla Ventures",
      "Founders Fund",
      "In-Q-Tel"
    ],
    "oneLiner": "高超声速飞行器与可复用高速试验平台",
    "techStack": [
      "高超声速",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1亿美元；Quarterhorse验证机推进",
    "shareholders": "Khosla、Founders Fund、In-Q-Tel等",
    "founderBackground": "AJ Piplica（CEO，前SpaceX/Blue Origin）",
    "confidenceGrade": "B"
  },
  {
    "slug": "agility-robotics-us",
    "name": "Agility Robotics",
    "region": "US",
    "country": "US",
    "hq": "美国 · 科瓦利斯",
    "foundedAt": "2015",
    "announcedAt": "2024-10-15",
    "roundRaw": "Series C",
    "amountRaw": "1.5亿美元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "DCVC",
      "Playground Global",
      "Amazon IndustrialInnovation Fund",
      "Schaeffler",
      "Amazon Industrial InnovationFund"
    ],
    "oneLiner": "双足人形机器人Digit与物流自动化解决方案",
    "techStack": [
      "人形机器人",
      "通用人形与仿生整机",
      "Humanoid Robotics",
      "Robotics"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1.5亿美元；在GXO等物流场景部署",
    "shareholders": "DCVC、Playground、Amazon、Schaeffler等",
    "founderBackground": "Damion Shelton、Jonathan Hurst（俄勒冈州立大学）",
    "otherInvestors": [
      "Amazon Industrial InnovationFund",
      "Schaeffler"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "immunai-il",
    "name": "Immunai",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2018",
    "announcedAt": "2024-10-15",
    "roundRaw": "Series C",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Pitango",
      "TLV Partners",
      "83North"
    ],
    "oneLiner": "单细胞免疫图谱与AI药物靶点发现",
    "techStack": [
      "AI免疫学",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；与药企合作",
    "shareholders": "Pitango、TLV、83North等",
    "founderBackground": "Noam Solomon（CEO）、Luis Voloch",
    "confidenceGrade": "B"
  },
  {
    "slug": "arsenalbio-us",
    "name": "ArsenalBio",
    "region": "US",
    "country": "US",
    "hq": "美国 · 南旧金山",
    "foundedAt": "2019",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series C",
    "amountRaw": "3.25亿美元",
    "aiCategory": "HYBRID",
    "sector": "基因编辑与合成生物学",
    "investors": [
      "SoftBank Vision Fund",
      "Kleiner Perkins",
      "WestlakeVillage BioPartners"
    ],
    "oneLiner": "可编程CAR-T细胞疗法与基因编辑平台",
    "techStack": [
      "细胞治疗",
      "基因编辑与合成生物学",
      "Spatial Computing / XR",
      "AI4S BioPharma"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资3.25亿美元；实体瘤管线推进",
    "shareholders": "SoftBank、Kleiner Perkins、Westlake等",
    "founderBackground": "Ken Drazan（CEO）等",
    "otherInvestors": [
      "Kleiner Perkins",
      "WestlakeVillage BioPartners"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "varda-space-industries",
    "name": "Varda Space Industries",
    "region": "US",
    "country": "US",
    "hq": "美国 · 埃尔塞贡多",
    "foundedAt": "2020",
    "announcedAt": "2024-09-15",
    "roundRaw": "Series C",
    "amountRaw": "9000万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Founders Fund",
      "Lux Capital",
      "Khosla Ventures",
      "Caffeinated Capital",
      "General Catalyst"
    ],
    "oneLiner": "太空微重力制造与再入返回舱",
    "techStack": [
      "Orbital Pharma Manufacturing",
      "Hypersonic Reentry Capsule",
      "Microgravity"
    ],
    "websiteUrl": "https://www.varda.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年完成多次再入返回任务；药物晶体制造在轨验证",
    "shareholders": "Founders Fund、Lux、Khosla等",
    "founderBackground": "Will Bruey、Delian Asparouhov（Founders Fund）",
    "otherInvestors": [
      "Caffeinated Capital"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "riverlane-uk",
    "name": "Riverlane",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 剑桥",
    "foundedAt": "2016",
    "announcedAt": "2024-08-15",
    "roundRaw": "Series C",
    "amountRaw": "7500万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "Planet First Partners",
      "ETF Partners",
      "EDBI",
      "CambridgeInnovation Capital",
      "Amadeus Capital",
      "NSSIF",
      "Altair",
      "ETFPartners",
      "AmadeusCapital",
      "Cambridge Innovation Capital",
      "Molten Ventures",
      "LocalGlobe"
    ],
    "oneLiner": "量子错误纠正操作系统与解码器",
    "techStack": [
      "Quantum Error Correction",
      "Deltaflow QEC",
      "ASIC Decoder"
    ],
    "websiteUrl": "https://www.riverlane.com",
    "sourceLabel": "Riverlane公告",
    "highlights": "2024年融资7500万美元；与多家量子硬件合作",
    "shareholders": "Planet First、ETF Partners、EDBI、Cambridge InnovationCapital、Amadeus、NSSIF、Altair",
    "founderBackground": "Steve Brierley（CEO）",
    "otherInvestors": [
      "Planet First Partners",
      "ETFPartners",
      "EDBI",
      "AmadeusCapital",
      "NSSIF",
      "Altair"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "cytoreason-il",
    "name": "CytoReason",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2016",
    "announcedAt": "2024-07-15",
    "roundRaw": "Series C",
    "amountRaw": "8000万美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "OurCrowd",
      "Pfizer",
      "NVIDIA",
      "NVIDIA NVentures",
      "Thermo Fisher",
      "MindUP"
    ],
    "oneLiner": "疾病模型与AI药物研发平台",
    "techStack": [
      "Computational Disease Model",
      "Cellular Digital Twin",
      "AI4S Pharma"
    ],
    "websiteUrl": "https://www.cytoreason.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资8000万美元；辉瑞、英伟达投资",
    "shareholders": "OurCrowd、Pfizer、NVIDIA等",
    "founderBackground": "David Harel（CEO）",
    "otherInvestors": [
      "Pfizer"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "zap-energy-us",
    "name": "Zap Energy",
    "region": "US",
    "country": "US",
    "hq": "美国 · 西雅图",
    "foundedAt": "2017",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series C",
    "amountRaw": "1.3亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "Breakthrough Energy Ventures",
      "Lowercarbon Capital",
      "DCVC",
      "Chevron Technology Ventures"
    ],
    "oneLiner": "Z-pinch等离子体聚变路线，主打紧凑低成本",
    "techStack": [
      "可控核聚变",
      "可控核聚变与下一代核能",
      "Clean Nuclear / Fusion"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年完成1.3亿美元融资；装置持续升级",
    "shareholders": "Breakthrough、Lowercarbon、DCVC、Chevron等",
    "founderBackground": "Ben Levitt、Uri Shumlak（华盛顿大学）",
    "confidenceGrade": "B"
  },
  {
    "slug": "isar-aerospace-de",
    "name": "Isar Aerospace",
    "region": "EU",
    "country": "DE",
    "hq": "德国 · 慕尼黑",
    "foundedAt": "2018",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series C",
    "amountRaw": "2.2亿欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "HV Capital",
      "Lakestar",
      "Earlybird",
      "Bpifrance",
      "7-Industries",
      "NATO Innovation Fund",
      "Porsche SE"
    ],
    "oneLiner": "Spectrum小型运载火箭，面向欧洲商业发射",
    "techStack": [
      "Spectrum Launch Vehicle",
      "Aquila Engine",
      "European Space Access"
    ],
    "websiteUrl": "https://www.isaraerospace.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年欧洲最大航天融资之一；2025年首飞",
    "shareholders": "HV、Lakestar、Earlybird、Bpifrance等",
    "founderBackground": "Daniel Metzler（CEO）、Josef Fleischmann、Markus Brandl（TUM）",
    "otherInvestors": [
      "7-Industries"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "skydrive-jp",
    "name": "SkyDrive",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2018",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series C",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "低空经济、eVTOL 与商用无人机",
    "investors": [
      "Suzuki",
      "Toyota",
      "KDDI",
      "Suzuki Motor",
      "JR East",
      "JR Kyushu",
      "三菱UFJ资本",
      "瑞穗资本",
      "三井住友风投"
    ],
    "oneLiner": "载人eVTOL飞行器与城市空中交通",
    "techStack": [
      "SD-05 eVTOL",
      "Urban Air Mobility",
      "Electric Propulsion"
    ],
    "websiteUrl": "https://en.skydrive2020.com",
    "sourceLabel": "公司公告",
    "highlights": "2025年大阪世博会示范飞行；铃木代工",
    "shareholders": "Suzuki、Toyota、KDDI等",
    "founderBackground": "福澤知浩（CEO）",
    "otherInvestors": [
      "Suzuki"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "wayve-uk",
    "name": "Wayve",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 伦敦",
    "foundedAt": "2017",
    "announcedAt": "2024-05-15",
    "roundRaw": "Series C",
    "amountRaw": "10.5亿美元",
    "aiCategory": "HYBRID",
    "sector": "智能出行与自动驾驶",
    "investors": [
      "SoftBank Vision Fund",
      "NVIDIA",
      "Microsoft",
      "BaillieGifford",
      "Baillie Gifford",
      "NVIDIA NVentures",
      "M12",
      "Balderton",
      "Eclipse Ventures"
    ],
    "oneLiner": "端到端自动驾驶AI与车企授权模式",
    "techStack": [
      "Embodied Driving AI",
      "End-to-End VLA",
      "Mapless Autonomy"
    ],
    "websiteUrl": "https://wayve.ai",
    "sourceLabel": "公司公告",
    "highlights": "2024年英国最大AI融资；与日产、Uber合作",
    "shareholders": "SoftBank、NVIDIA、Microsoft、Baillie Gifford等",
    "founderBackground": "Alex Kendall（CEO，剑桥博士）、Amar Shah",
    "otherInvestors": [
      "Baillie Gifford"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "contec-kr",
    "name": "Contec",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 大田",
    "foundedAt": "2015",
    "announcedAt": "2024-05-15",
    "roundRaw": "Series C",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "KDB",
      "SBI Investment Korea"
    ],
    "oneLiner": "卫星平台与载荷",
    "techStack": [
      "卫星",
      "供应链、教育、人力与垂直行业 SaaS",
      "Commercial Space"
    ],
    "websiteUrl": "https://platum.kr",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；韩国航天产业",
    "shareholders": "KDB、SBI等",
    "founderBackground": "이성훈（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "standigm-kr",
    "name": "Standigm",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2015",
    "announcedAt": "2024-05-15",
    "roundRaw": "Series C",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "AI 创新药与分子设计",
    "investors": [
      "Kakao Ventures",
      "SBI Investment Korea"
    ],
    "oneLiner": "AI药物发现与化学合成",
    "techStack": [
      "AI制药",
      "AI 创新药与分子设计"
    ],
    "websiteUrl": "https://platum.kr",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；管线推进",
    "shareholders": "Kakao Ventures、SBI等",
    "founderBackground": "创始团队来自KAIST与三星",
    "confidenceGrade": "C"
  },
  {
    "slug": "bear-robotics-kr",
    "name": "Bear Robotics",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2017",
    "announcedAt": "2024-03-15",
    "roundRaw": "Series C",
    "amountRaw": "6000万美元",
    "aiCategory": "HYBRID",
    "sector": "商用服务与末端配送机器人",
    "investors": [
      "SoftBank Vision Fund",
      "LG Technology Ventures",
      "IMM Investment",
      "DSC Investment"
    ],
    "oneLiner": "餐饮服务机器人Servi",
    "techStack": [
      "Autonomous Service Robot",
      "Multi-Robot Fleet AI",
      "Hospitality"
    ],
    "websiteUrl": "https://www.bearrobotics.ai",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资6000万美元；全球餐厅部署",
    "shareholders": "SoftBank、LG等",
    "founderBackground": "John Ha（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "verkor-fr",
    "name": "Verkor",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 格勒诺布尔",
    "foundedAt": "2020",
    "announcedAt": "2024-01-15",
    "roundRaw": "Series C",
    "amountRaw": "13亿欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "Bpifrance",
      "EIT InnoEnergy",
      "Renault",
      "Meridiam",
      "Macquarie",
      "Ardian",
      "Renault Group"
    ],
    "oneLiner": "法国本土低碳电池超级工厂",
    "techStack": [
      "Low-Carbon Gigafactory",
      "EV Battery Cells",
      "Digital Twin Factory"
    ],
    "websiteUrl": "https://verkor.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资13亿欧元；敦刻尔克工厂建设",
    "shareholders": "Bpifrance、EIT InnoEnergy、Renault等",
    "founderBackground": "Benoit Lemaignan（CEO）",
    "otherInvestors": [
      "EIT InnoEnergy",
      "Renault",
      "Meridiam"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "mujin-jp",
    "name": "Mujin",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2011",
    "announcedAt": "2025-12-15",
    "roundRaw": "Series D",
    "amountRaw": "362亿日元（2025年累计）",
    "aiCategory": "HYBRID",
    "sector": "工业、物流与特种作业机器人",
    "investors": [
      "JIC",
      "SBI Investment",
      "Globis Capital",
      "Toyota Ventures",
      "NTT Group",
      "Accenture",
      "JAFCO",
      "World Innovation Lab (WiL)"
    ],
    "oneLiner": "通用机器人控制平台MujinOS，面向工厂与物流自动化",
    "techStack": [
      "MujinOS Controller",
      "Motion Planning",
      "Industrial Robotics"
    ],
    "websiteUrl": "https://www.mujin.co.jp",
    "sourceLabel": "STARTUP DB",
    "highlights": "2025年全年融资362亿日元，居日本初创首位",
    "shareholders": "JIC、SBI、Globis、Toyota Ventures等",
    "founderBackground": "滝野一征（CEO，东京大学）",
    "confidenceGrade": "B"
  },
  {
    "slug": "anysphere-us",
    "name": "Anysphere",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2022",
    "announcedAt": "2025-11-15",
    "roundRaw": "Series D",
    "amountRaw": "23亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "AI 编程与软件工程智能体",
    "investors": [
      "Accel",
      "Coatue",
      "Thrive Capital",
      "DST Global",
      "Google",
      "NVIDIA"
    ],
    "oneLiner": "Cursor AI代码编辑器与编程Agent，服务个人开发者与企业团队",
    "techStack": [
      "AI编程",
      "AI 编程与软件工程智能体"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、TFN",
    "valuationRaw": "293亿美元",
    "highlights": "2025年ARR快速增长；估值293亿美元；OpenAI、Uber、Spotify等为客户",
    "shareholders": "Accel、Coatue、Thrive、DST、Google、NVIDIA等",
    "founderBackground": "Michael Truell、Sualeh Asif、Arvid Lunnemark、Aman Sanger（MIT背景）",
    "otherInvestors": [
      "DST Global"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "metis-xtal-jitai-cn",
    "name": "剂泰医药",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 杭州",
    "foundedAt": "2020",
    "announcedAt": "2025-09-15",
    "roundRaw": "D轮",
    "amountRaw": "4亿元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "中金资本",
      "红杉中国",
      "五源资本",
      "人保资本",
      "峰瑞资本"
    ],
    "oneLiner": "AI驱动的纳米递送与药物制剂平台AiTEM",
    "techStack": [
      "AI LNP Delivery",
      "Molecular Design",
      "Autonomous Wet-Lab"
    ],
    "websiteUrl": "https://www.metispharma.com",
    "sourceLabel": "36氪",
    "valuationRaw": "95亿元",
    "highlights": "2025年D轮4亿元，估值95亿元；多条管线进入临床；制剂优化周期缩短至3个月",
    "shareholders": "中金资本、红杉中国、五源资本、人保资本等",
    "founderBackground": "赖才达，MIT博士",
    "otherInvestors": [
      "人保资本"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "anthropic-us",
    "name": "Anthropic",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2021",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series F",
    "amountRaw": "130亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Iconiq Capital",
      "Fidelity",
      "Lightspeed",
      "Altimeter",
      "BaillieGifford",
      "BlackRock",
      "Blackstone",
      "Coatue",
      "InsightPartners",
      "Qatar Investment Authority",
      "QatarInvestment Authority"
    ],
    "oneLiner": "Claude系列大模型与AI安全研究，主打企业级长上下文与代码能力",
    "techStack": [
      "AI大模型",
      "基础大模型与前沿架构",
      "Defense & Security"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、TFN",
    "valuationRaw": "1830亿美元",
    "highlights": "2025年Series F 130亿美元，估值1830亿美元；企业API收入快速增长",
    "shareholders": "亚马逊、谷歌、ICONIQ、Fidelity、Lightspeed、BlackRock等",
    "founderBackground": "Dario Amodei（CEO）、Daniela Amodei等OpenAI前核心成员",
    "otherInvestors": [
      "Fidelity",
      "Altimeter",
      "BaillieGifford",
      "BlackRock",
      "QatarInvestment Authority"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "databricks-us",
    "name": "Databricks",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2013",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series J",
    "amountRaw": "50亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "数据基础设施与现代数据库",
    "investors": [
      "Thrive Capital",
      "Andreessen Horowitz",
      "InsightPartners",
      "Coatue",
      "Tiger Global",
      "Blackstone"
    ],
    "oneLiner": "湖仓一体数据平台与Data Intelligence Platform，覆盖数据工程、分析与AI",
    "techStack": [
      "数据与AI平台",
      "数据基础设施与现代数据库"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、TFN",
    "valuationRaw": "1340亿美元",
    "highlights": "客户超2万家；2025年融资50亿美元，估值1340亿美元",
    "shareholders": "Thrive、a16z、Insight、Coatue、Tiger、Blackstone等",
    "founderBackground": "Ali Ghodsi、Ion Stoica、Matei Zaharia等伯克利AMP实验室成员",
    "confidenceGrade": "A"
  },
  {
    "slug": "groq-us",
    "name": "Groq",
    "region": "US",
    "country": "US",
    "hq": "美国 · 山景城",
    "foundedAt": "2016",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series E",
    "amountRaw": "7.5亿美元",
    "aiCategory": "HYBRID",
    "sector": "云端推理与训练芯片",
    "investors": [
      "BlackRock",
      "Neuberger Berman",
      "Samsung CatalystFund",
      "Cisco Investments",
      "NeubergerBerman"
    ],
    "oneLiner": "LPU推理芯片与GroqCloud推理云，主打低延迟大模型推理",
    "techStack": [
      "AI芯片",
      "云端推理与训练芯片",
      "AI Silicon / ASIC"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、TFN",
    "valuationRaw": "69亿美元",
    "highlights": "2025年融资7.5亿美元，估值69亿美元；推理吞吐优势明显",
    "shareholders": "BlackRock、Neuberger Berman、Samsung、Cisco等",
    "founderBackground": "Jonathan Ross（前谷歌TPU核心成员）",
    "otherInvestors": [
      "BlackRock",
      "NeubergerBerman",
      "Cisco Investments"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "psiquantum",
    "name": "PsiQuantum",
    "region": "US",
    "country": "US",
    "hq": "美国 · 帕洛阿尔托",
    "foundedAt": "2016",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series E",
    "amountRaw": "10亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "NVIDIA NVentures",
      "BlackRock",
      "Qatar InvestmentAuthority",
      "Baillie Gifford",
      "Founders Fund",
      "Playground Global",
      "M12"
    ],
    "oneLiner": "容错光量子计算机，基于硅光子工艺大规模制造",
    "techStack": [
      "Photonic Qubits",
      "Omega Silicon Photonics",
      "Fault-Tolerant Quantum"
    ],
    "websiteUrl": "https://www.psiquantum.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "70亿美元",
    "highlights": "2025年融资10亿美元；与GlobalFoundries合作制造光子芯片",
    "shareholders": "NVIDIA、BlackRock、QIA、Baillie Gifford等",
    "founderBackground": "Jeremy O'Brien、Terry Rudolph、Pete Shadbolt、Mark Thompson",
    "otherInvestors": [
      "BlackRock",
      "Qatar InvestmentAuthority",
      "Baillie Gifford"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "quantinuum-us",
    "name": "Quantinuum",
    "region": "US",
    "country": "US",
    "hq": "美国 · 布鲁姆菲尔德",
    "foundedAt": "2021",
    "announcedAt": "2025-09-15",
    "roundRaw": "战略融资",
    "amountRaw": "6亿美元",
    "aiCategory": "HYBRID",
    "sector": "量子计算与前沿算力",
    "investors": [
      "NVIDIA NVentures",
      "Qatar Investment Authority",
      "JPMorgan Chase",
      "Mitsui"
    ],
    "oneLiner": "离子阱量子计算机、量子软件与网络安全",
    "techStack": [
      "量子计算",
      "量子计算与前沿算力",
      "Quantum Computing",
      "Defense & Security"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "100亿美元",
    "highlights": "2025年估值100亿美元；量子体积指标领先；与英伟达合作",
    "shareholders": "NVIDIA、QIA、JPMorgan、Mitsui等",
    "founderBackground": "由Cambridge Quantum与Honeywell Quantum合并，Ilyas Khan等",
    "otherInvestors": [
      "Qatar Investment Authority",
      "JPMorgan Chase"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "cyera-il",
    "name": "Cyera",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2021",
    "announcedAt": "2025-09-15",
    "roundRaw": "Series E+",
    "amountRaw": "4亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "云安全与软件供应链安全",
    "investors": [
      "Blackstone",
      "Accel",
      "Sequoia Capital",
      "Coatue",
      "Redpoint",
      "Lightspeed",
      "Cyberstarts"
    ],
    "oneLiner": "AI驱动的数据安全与数据分类平台",
    "techStack": [
      "AI DSPM",
      "Data Discovery & Classification",
      "Cloud DLP"
    ],
    "websiteUrl": "https://www.cyera.io",
    "sourceLabel": "公司公告",
    "valuationRaw": "90亿美元",
    "highlights": "2025年估值90亿美元；Blackstone领投；企业客户增长快",
    "shareholders": "Blackstone、Accel、Sequoia、Coatue、Redpoint等",
    "founderBackground": "Yotam Segev（CEO）、Tamar Bar-Ilan（CTO）",
    "confidenceGrade": "A"
  },
  {
    "slug": "adaspace-guoxing-cn",
    "name": "国星宇航",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 成都",
    "foundedAt": "2018",
    "announcedAt": "2025-08-15",
    "roundRaw": "D轮",
    "amountRaw": "2.25亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "深创投",
      "中金资本",
      "国投创合",
      "洪泰基金",
      "东方富海",
      "粤科金融"
    ],
    "oneLiner": "AI卫星研制与天基算力网络，提供遥感数据与算力服务",
    "techStack": [
      "AI Compute Satellite",
      "Star-Compute Constellation",
      "Edge Space AI"
    ],
    "websiteUrl": "https://www.adaspace.com",
    "sourceLabel": "36氪",
    "highlights": "2025年D轮2.25亿元；推进“太空计算”星座；成都与上海双基地",
    "shareholders": "深创投、中金资本、国投创合等",
    "founderBackground": "陆川，电子科技大学背景",
    "confidenceGrade": "A"
  },
  {
    "slug": "ht-cn-ed46ay",
    "name": "深睿医疗",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2017",
    "announcedAt": "2025-08-15",
    "roundRaw": "D轮",
    "amountRaw": "5亿元",
    "aiCategory": "HYBRID",
    "sector": "临床 AI 诊疗与医学影像",
    "investors": [
      "中金资本",
      "经纬创投",
      "联想创投",
      "君联资本"
    ],
    "oneLiner": "AI医学影像辅助诊断与临床决策系统",
    "techStack": [
      "AI医疗",
      "临床 AI 诊疗与医学影像"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "valuationRaw": "50亿元",
    "highlights": "2025年D轮5亿元，估值50亿元；覆盖多家三甲医院；肺结节、骨折等产品获证",
    "shareholders": "中金资本、经纬创投、联想创投、君联资本等",
    "founderBackground": "乔昕，前西门子医疗高管",
    "confidenceGrade": "A"
  },
  {
    "slug": "anduril-us",
    "name": "Anduril",
    "region": "US",
    "country": "US",
    "hq": "美国 · 科斯塔梅萨",
    "foundedAt": "2017",
    "announcedAt": "2025-06-15",
    "roundRaw": "Series G",
    "amountRaw": "25亿美元",
    "aiCategory": "HYBRID",
    "sector": "防务科技与自主安全系统",
    "investors": [
      "Founders Fund",
      "Andreessen Horowitz",
      "Lux Capital",
      "8VC",
      "General Catalyst"
    ],
    "oneLiner": "Lattice指挥控制软件、自主无人机、反无人机与水下航行器",
    "techStack": [
      "国防科技",
      "防务科技与自主安全系统",
      "Low-Altitude / eVTOL"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、TFN",
    "valuationRaw": "305亿美元",
    "highlights": "2024年营收约10亿美元；2025年估值305亿美元；美国国防部大额订单",
    "shareholders": "Founders Fund、a16z、Lux、8VC、General Catalyst等",
    "founderBackground": "Palmer Luckey（Oculus创始人）、Trae Stephens等",
    "confidenceGrade": "A"
  },
  {
    "slug": "cato-networks-il",
    "name": "Cato Networks",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2015",
    "announcedAt": "2025-06-15",
    "roundRaw": "Series G",
    "amountRaw": "3.59亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "云安全与软件供应链安全",
    "investors": [
      "Lightspeed",
      "Greylock",
      "Insight Partners",
      "Singtel"
    ],
    "oneLiner": "SASE与云网络安全平台",
    "techStack": [
      "网络安全",
      "云安全与软件供应链安全",
      "Defense & Security"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "48亿美元",
    "highlights": "2025年估值48亿美元；ARR持续增长",
    "shareholders": "Lightspeed、Greylock、Insight、Singtel等",
    "founderBackground": "Shlomo Kramer（CEO，Check Point创始人）",
    "otherInvestors": [
      "Singtel"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "nuro-us",
    "name": "Nuro",
    "region": "US",
    "country": "US",
    "hq": "美国 · 山景城",
    "foundedAt": "2016",
    "announcedAt": "2025-04-15",
    "roundRaw": "Series D+",
    "amountRaw": "1.06亿美元",
    "aiCategory": "HYBRID",
    "sector": "智能出行与自动驾驶",
    "investors": [
      "Tiger Global",
      "SoftBank Vision Fund",
      "Greylock",
      "BaillieGifford",
      "Baillie Gifford"
    ],
    "oneLiner": "无人配送车与自动驾驶技术授权",
    "techStack": [
      "自动驾驶",
      "智能出行与自动驾驶",
      "Autonomous Driving"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资1.06亿美元；转向技术授权与 Licensing",
    "shareholders": "Tiger、SoftBank、Greylock、Baillie Gifford等",
    "founderBackground": "Dave Ferguson、Jiajun Zhu（前谷歌无人车团队）",
    "otherInvestors": [
      "Baillie Gifford"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "openai-us",
    "name": "OpenAI",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2015",
    "announcedAt": "2025-03-15",
    "roundRaw": "Series F及可转换",
    "amountRaw": "400亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "SoftBank Vision Fund",
      "Microsoft",
      "Coatue",
      "ThriveCapital",
      "Altimeter Capital"
    ],
    "oneLiner": "ChatGPT、GPT系列基础模型与Agent平台，覆盖消费级与企业级AI",
    "techStack": [
      "AI大模型",
      "基础大模型与前沿架构"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、TFN",
    "valuationRaw": "3000亿美元",
    "highlights": "全球生成式AI龙头；周活用户超5亿；2025年完成400亿美元融资",
    "shareholders": "非营利基金会、微软、软银、员工与早期投资人；微软持有利润分成权",
    "founderBackground": "Sam Altman（CEO）、Greg Brockman、IlyaSutskever等联合创立",
    "otherInvestors": [
      "Altimeter Capital"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "island-browser-il",
    "name": "Island",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2020",
    "announcedAt": "2025-03-15",
    "roundRaw": "Series D",
    "amountRaw": "2.5亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "云安全与软件供应链安全",
    "investors": [
      "Insight Partners",
      "Sequoia Capital",
      "Coatue",
      "PrysmCapital",
      "Prysm Capital",
      "Cyberstarts",
      "Stripes"
    ],
    "oneLiner": "企业浏览器与AI安全平台",
    "techStack": [
      "Enterprise Browser",
      "Zero Trust Core",
      "AI Governance"
    ],
    "websiteUrl": "https://www.island.io",
    "sourceLabel": "公司公告",
    "valuationRaw": "48亿美元",
    "highlights": "2025年估值48亿美元；ARR快速增长",
    "shareholders": "Insight、Sequoia、Coatue、Prysm等",
    "founderBackground": "Mike Fey、Dan Amiga",
    "otherInvestors": [
      "Prysm Capital"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "lambda-us",
    "name": "Lambda",
    "region": "US",
    "country": "US",
    "hq": "美国 · 圣何塞",
    "foundedAt": "2012",
    "announcedAt": "2025-02-15",
    "roundRaw": "Series D",
    "amountRaw": "4.8亿美元",
    "aiCategory": "HYBRID",
    "sector": "推理云与 GPU 算力集群",
    "investors": [
      "SGW",
      "Andreessen Horowitz",
      "T. Rowe Price",
      "Microsoft"
    ],
    "oneLiner": "GPU云与AI训练推理基础设施",
    "techStack": [
      "GPU云",
      "推理云与 GPU 算力集群",
      "AI Silicon / ASIC"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "25亿美元",
    "highlights": "2025年融资4.8亿美元；GPU集群规模快速扩张",
    "shareholders": "SGW、a16z、T. Rowe、Microsoft等",
    "founderBackground": "Stephen Balaban（CEO）",
    "otherInvestors": [
      "SGW",
      "T. Rowe Price"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "helion-energy",
    "name": "Helion Energy",
    "region": "US",
    "country": "US",
    "hq": "美国 · 埃弗雷特",
    "foundedAt": "2013",
    "announcedAt": "2025-01-15",
    "roundRaw": "Series F",
    "amountRaw": "4.25亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "Lightspeed",
      "SoftBank Vision Fund",
      "Sam Altman",
      "Mithril Capital",
      "Mithril",
      "Capricorn"
    ],
    "oneLiner": "场反位形聚变与直接能量转换，目标2028年演示发电",
    "techStack": [
      "FRC Pulsed Fusion",
      "Direct Electricity Recovery",
      "Polaris Prototype"
    ],
    "websiteUrl": "https://www.helionenergy.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "54亿美元",
    "highlights": "2025年融资4.25亿美元；与微软签署购电协议",
    "shareholders": "Lightspeed、SoftBank、Sam Altman、Mithril等",
    "founderBackground": "David Kirtley（CEO）",
    "otherInvestors": [
      "Sam Altman",
      "Mithril Capital"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "welion-new-energy-cn",
    "name": "卫蓝新能源",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2016",
    "announcedAt": "2024-12-15",
    "roundRaw": "D轮",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "小米产投",
      "华为哈勃",
      "蔚来资本",
      "IDG资本",
      "三峡资本",
      "国投创合"
    ],
    "oneLiner": "半固态与全固态锂电池，面向新能源汽车与储能",
    "techStack": [
      "Solid-State Battery",
      "360Wh/kg Pack",
      "EV & Grid Storage"
    ],
    "websiteUrl": "https://www.welion.cn",
    "sourceLabel": "公司公告",
    "highlights": "360Wh/kg半固态电池量产装车；2024年D轮数亿元",
    "shareholders": "小米、华为、蔚来、IDG资本、三峡资本等",
    "founderBackground": "李泓，中科院物理研究所研究员；俞会根，教授级高工",
    "otherInvestors": [
      "三峡资本"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "crusoe-energy",
    "name": "Crusoe Energy",
    "region": "US",
    "country": "US",
    "hq": "美国 · 丹佛",
    "foundedAt": "2018",
    "announcedAt": "2024-12-15",
    "roundRaw": "Series D",
    "amountRaw": "6亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "推理云与 GPU 算力集群",
    "investors": [
      "Founders Fund",
      "Mubadala",
      "T. Rowe Price",
      "NVIDIA",
      "NVIDIA NVentures",
      "Fidelity",
      "Lowercarbon Capital",
      "Felicis"
    ],
    "oneLiner": "AI数据中心与能源基础设施，利用闲置/ flares天然气供电",
    "techStack": [
      "Clean-Energy AI Factory",
      "GPU Cloud",
      "High-Density Cooling"
    ],
    "websiteUrl": "https://www.crusoe.ai",
    "sourceLabel": "公司公告",
    "valuationRaw": "28亿美元",
    "highlights": "2024年融资6亿美元；AI数据中心容量快速扩张",
    "shareholders": "Founders Fund、Mubadala、T. Rowe、NVIDIA等",
    "founderBackground": "Chase Lochmiller、Cully Cavness",
    "otherInvestors": [
      "Mubadala",
      "T. Rowe Price"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "perplexity-us",
    "name": "Perplexity",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2022",
    "announcedAt": "2024-12-15",
    "roundRaw": "Series D",
    "amountRaw": "5亿美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "IVP",
      "NEA",
      "Sequoia Capital",
      "SoftBank Vision Fund",
      "Bezos Expeditions"
    ],
    "oneLiner": "AI原生搜索引擎与答案引擎，提供实时信息与引用",
    "techStack": [
      "AI搜索",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、媒体",
    "valuationRaw": "90亿美元",
    "highlights": "2025年月活与查询量快速增长；推出Comet浏览器",
    "shareholders": "IVP、NEA、Sequoia、SoftBank、Bezos Expeditions等",
    "founderBackground": "Aravind Srinivas（CEO）、Denis Yarats、JohnnyHo、Andy Konwinski",
    "otherInvestors": [
      "Bezos Expeditions"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "tenstorrent",
    "name": "Tenstorrent",
    "region": "US",
    "country": "US",
    "hq": "美国 · 多伦多/圣克拉拉",
    "foundedAt": "2016",
    "announcedAt": "2024-12-15",
    "roundRaw": "Series D",
    "amountRaw": "6.93亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "云端推理与训练芯片",
    "investors": [
      "Samsung Catalyst Fund",
      "Hyundai Motor",
      "BezosExpeditions",
      "LG Electronics",
      "Samsung Securities",
      "Hyundai CRADLE",
      "LG Technology Ventures",
      "Eclipse Ventures",
      "Fidelity"
    ],
    "oneLiner": "RISC-V架构AI芯片与IP授权，覆盖训练推理与汽车",
    "techStack": [
      "RISC-V CPU",
      "Tensix AI Core",
      "Open Chiplet Architecture"
    ],
    "websiteUrl": "https://tenstorrent.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "26亿美元",
    "highlights": "2024年融资6.93亿美元；Jim Keller主导架构",
    "shareholders": "Samsung、Hyundai、Bezos Expeditions、LG等",
    "founderBackground": "Jim Keller（CEO，前AMD/Intel/Apple芯片架构师）",
    "otherInvestors": [
      "Hyundai Motor",
      "BezosExpeditions",
      "LG Electronics"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "ai21-labs-il",
    "name": "AI21 Labs",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2017",
    "announcedAt": "2024-11-15",
    "roundRaw": "Series C",
    "amountRaw": "1.55亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Pitango",
      "Aleph",
      "NEA",
      "Samsung NEXT"
    ],
    "oneLiner": "Jamba混合架构大模型与企业AI",
    "techStack": [
      "AI大模型",
      "基础大模型与前沿架构"
    ],
    "websiteUrl": "https://www.calcalistech.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "14亿美元",
    "highlights": "2024年估值14亿美元；长上下文模型",
    "shareholders": "Pitango、Aleph、NEA、Samsung NEXT等",
    "founderBackground": "Yoav Shoham、Ori Goshen、Amnon Shashua",
    "confidenceGrade": "A"
  },
  {
    "slug": "form-energy",
    "name": "Form Energy",
    "region": "US",
    "country": "US",
    "hq": "美国 · 萨默维尔",
    "foundedAt": "2017",
    "announcedAt": "2024-10-15",
    "roundRaw": "Series F",
    "amountRaw": "4.05亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "T. Rowe Price",
      "GIC",
      "Breakthrough Energy Ventures",
      "Bill Gates",
      "Amazon",
      "Coatue",
      "GE Vernova",
      "Energy Impact Partners"
    ],
    "oneLiner": "铁空气电池长时储能系统，面向电网级应用",
    "techStack": [
      "Iron-Air Battery",
      "100-Hour LDES",
      "Grid Decarbonization"
    ],
    "websiteUrl": "https://formenergy.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资4.05亿美元；与多家公用事业签署供货协议",
    "shareholders": "T. Rowe、GIC、Breakthrough、Bill Gates、Amazon等",
    "founderBackground": "Mateo Jaramillo（前特斯拉储能负责人）",
    "otherInvestors": [
      "T. Rowe Price",
      "GIC",
      "Bill Gates",
      "Amazon"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "lightmatter",
    "name": "Lightmatter",
    "region": "US",
    "country": "US",
    "hq": "美国 · 山景城",
    "foundedAt": "2017",
    "announcedAt": "2024-10-15",
    "roundRaw": "Series D",
    "amountRaw": "4亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "光互联与硅光芯片",
    "investors": [
      "T. Rowe Price",
      "Fidelity",
      "GV",
      "Viking Global",
      "VikingGlobal",
      "Spark Capital"
    ],
    "oneLiner": "光子互连与光计算芯片，解决AI集群带宽与能耗瓶颈",
    "techStack": [
      "Passage Optical Interposer",
      "Silicon Photonics",
      "CPO"
    ],
    "websiteUrl": "https://lightmatter.co",
    "sourceLabel": "公司公告",
    "valuationRaw": "44亿美元",
    "highlights": "2024年估值44亿美元；Passage光子互连产品进入客户验证",
    "shareholders": "T. Rowe、Fidelity、GV、Viking等",
    "founderBackground": "Nick Harris、Thomas Graham（MIT背景）",
    "otherInvestors": [
      "T. Rowe Price",
      "Fidelity",
      "VikingGlobal"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "agile-robots-de",
    "name": "Agile Robots",
    "region": "EU",
    "country": "DE",
    "hq": "德国 · 慕尼黑",
    "foundedAt": "2018",
    "announcedAt": "2024-09-15",
    "roundRaw": "战略融资",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "工业、物流与特种作业机器人",
    "investors": [
      "SoftBank Vision Fund",
      "多家产业资本",
      "Foxconn",
      "CVC Capital Partners",
      "Xiaomi"
    ],
    "oneLiner": "力控协作机器人与智能自动化",
    "techStack": [
      "Force-Torque Robotics",
      "AgileCore OS",
      "Precision Assembly"
    ],
    "websiteUrl": "https://www.agile-robots.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年完成战略融资；中德双基地",
    "shareholders": "SoftBank等",
    "founderBackground": "Zhaopeng Chen（陈兆芃）、Peter Meusel（DLR）",
    "otherInvestors": [
      "多家产业资本"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "spiber-jp",
    "name": "Spiber",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 鹤冈",
    "foundedAt": "2007",
    "announcedAt": "2024-09-15",
    "roundRaw": "战略融资",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Kuraray",
      "Toyota",
      "SBI Investment",
      "Carlyle",
      "JIC",
      "SPARX Group",
      "Cool Japan Fund"
    ],
    "oneLiner": "重组蜘蛛丝蛋白Brewed Protein材料",
    "techStack": [
      "Brewed Protein",
      "Precision Fermentation",
      "Bio-Materials"
    ],
    "websiteUrl": "https://spiber.inc",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；与Goldwin、Pangaia合作",
    "shareholders": "Kuraray、Toyota、SBI等",
    "founderBackground": "関山和秀（CEO）",
    "otherInvestors": [
      "Kuraray"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "mathpresso-kr",
    "name": "Mathpresso",
    "region": "KR",
    "country": "KR",
    "hq": "韩国 · 首尔",
    "foundedAt": "2015",
    "announcedAt": "2024-08-15",
    "roundRaw": "Series D",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Korea Investment Partners",
      "SoftBank Vision Fund"
    ],
    "oneLiner": "AI解题应用QANDA",
    "techStack": [
      "AI教育",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://platum.kr",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；全球用户规模大",
    "shareholders": "KIP、SoftBank等",
    "founderBackground": "이용재（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "sila-nanotechnologies-us",
    "name": "Sila Nanotechnologies",
    "region": "US",
    "country": "US",
    "hq": "美国 · 阿拉米达",
    "foundedAt": "2011",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series F",
    "amountRaw": "3.75亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "Coatue",
      "Sutter Hill",
      "Breakthrough Energy Ventures",
      "In-Q-Tel"
    ],
    "oneLiner": "硅负极材料与下一代锂离子电池，提升能量密度",
    "techStack": [
      "电池材料",
      "固态电池、钠电与新型储能",
      "Solid-State Battery"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资3.75亿美元；硅负极进入消费电子与汽车验证",
    "shareholders": "Coatue、Sutter Hill、Breakthrough、In-Q-Tel等",
    "founderBackground": "Gene Berdichevsky（前特斯拉电池工程师）、AlexJacobs",
    "confidenceGrade": "B"
  },
  {
    "slug": "preferred-networks-jp",
    "name": "Preferred Networks",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2014",
    "announcedAt": "2024-06-15",
    "roundRaw": "战略融资",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Toyota",
      "NTT",
      "Fanuc",
      "Hakuhodo",
      "Toyota Ventures",
      "NTT DoCoMo Ventures",
      "SBI Investment",
      "瑞穗资本",
      "三井住友风投"
    ],
    "oneLiner": "深度学习框架与工业AI，推进MN-Core芯片",
    "techStack": [
      "MN-Core 2 ASIC",
      "PLaMo LLM",
      "Matlantis AI4S"
    ],
    "websiteUrl": "https://www.preferred.jp",
    "sourceLabel": "公司公告",
    "highlights": "日本AI代表性企业；与丰田、NTT等产业资本深度绑定",
    "shareholders": "Toyota、NTT、Fanuc、Hakuhodo等",
    "founderBackground": "西川徹（CEO）、岡野原大輔",
    "otherInvestors": [
      "NTT",
      "Fanuc",
      "Hakuhodo"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "scale-ai-us",
    "name": "Scale AI",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2016",
    "announcedAt": "2024-05-15",
    "roundRaw": "Series F",
    "amountRaw": "10亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Accel",
      "Index Ventures",
      "Founders Fund",
      "Greenoaks"
    ],
    "oneLiner": "AI训练数据标注、数据引擎与模型评估平台",
    "techStack": [
      "AI数据基础设施",
      "基础大模型与前沿架构"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告、媒体",
    "valuationRaw": "138亿美元",
    "highlights": "2025年Meta以约143亿美元收购49%股权；数据业务覆盖国防与企业",
    "shareholders": "Accel、Index、Founders Fund、Greenoaks；Meta持有49%",
    "founderBackground": "Alexandr Wang（CEO）、Lucy Guo联合创立",
    "otherInvestors": [
      "Greenoaks"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "deepl-de",
    "name": "DeepL",
    "region": "EU",
    "country": "DE",
    "hq": "德国 · 科隆",
    "foundedAt": "2017",
    "announcedAt": "2024-05-15",
    "roundRaw": "Series D",
    "amountRaw": "3亿美元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "企业协同、知识检索与设计软件",
    "investors": [
      "Index Ventures",
      "IVP",
      "Benchmark",
      "Balderton",
      "Atomico"
    ],
    "oneLiner": "AI翻译与写作助手，面向企业本地化",
    "techStack": [
      "Specialized Language AI",
      "Enterprise Translation",
      "Voice AI"
    ],
    "websiteUrl": "https://www.deepl.com",
    "sourceLabel": "公司公告",
    "valuationRaw": "20亿美元",
    "highlights": "2024年估值20亿美元；企业客户覆盖广泛",
    "shareholders": "Index、IVP、Benchmark、Balderton等",
    "founderBackground": "Jaroslaw Kutylowski（CEO）",
    "confidenceGrade": "B"
  },
  {
    "slug": "hailo-il",
    "name": "Hailo",
    "region": "IL",
    "country": "IL",
    "hq": "以色列 · 特拉维夫",
    "foundedAt": "2017",
    "announcedAt": "2024-04-15",
    "roundRaw": "Series D",
    "amountRaw": "1.2亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "端侧与边缘 AI 芯片",
    "investors": [
      "Pitango",
      "OurCrowd",
      "Samsung NEXT",
      "Gil Agmon",
      "Delek Motors",
      "Poalim Equity",
      "Discount Capital",
      "ABB Technology Ventures"
    ],
    "oneLiner": "边缘AI推理芯片Hailo-8/10",
    "techStack": [
      "Hailo-10H Edge NPU",
      "GenAI on Edge",
      "Automotive Perception"
    ],
    "websiteUrl": "https://hailo.ai",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资1.2亿美元；汽车与工业边缘AI",
    "shareholders": "Pitango、OurCrowd、Samsung NEXT等",
    "founderBackground": "Orr Danon（CEO）等",
    "otherInvestors": [
      "Gil Agmon"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "astranis-us",
    "name": "Astranis",
    "region": "US",
    "country": "US",
    "hq": "美国 · 旧金山",
    "foundedAt": "2015",
    "announcedAt": "2024-03-15",
    "roundRaw": "Series D",
    "amountRaw": "2亿美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "Andreessen Horowitz",
      "Venrock",
      "BlackRock"
    ],
    "oneLiner": "小型地球同步轨道通信卫星，面向偏远地区宽带",
    "techStack": [
      "卫星通信",
      "商业航天与卫星通信",
      "Commercial Space"
    ],
    "websiteUrl": "https://techcrunch.com",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资2亿美元；多颗卫星发射与在轨运营",
    "shareholders": "a16z、Venrock、BlackRock等",
    "founderBackground": "John Gedmark、Ryan McLinko",
    "otherInvestors": [
      "Venrock",
      "BlackRock"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "ht-cn-15f9t9x",
    "name": "傅利叶智能",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2015",
    "announcedAt": "2024-01-15",
    "roundRaw": "E轮",
    "amountRaw": "数亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "软银愿景基金",
      "Prosperity7",
      "沙特阿美",
      "元禾控股"
    ],
    "oneLiner": "康复机器人与通用人形机器人GR系列，覆盖医疗与工业场景",
    "techStack": [
      "康复与人形机器人",
      "通用人形与仿生整机",
      "Humanoid Robotics",
      "Robotics"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "公司公告",
    "highlights": "康复机器人进入全球多家医院；GR-1人形机器人量产交付",
    "shareholders": "软银愿景基金、Prosperity7、沙特阿美、元禾控股等",
    "founderBackground": "顾捷，上海交通大学背景，连续创业者",
    "otherInvestors": [
      "Prosperity7",
      "沙特阿美"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "ai-cn",
    "name": "智谱AI",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2019",
    "announcedAt": "2025-11-15",
    "roundRaw": "战略融资",
    "amountRaw": "2025年累计约25亿元",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "北京科创基金",
      "阿里战投",
      "腾讯投资",
      "美团龙珠",
      "小米产投",
      "红杉中国",
      "高瓴"
    ],
    "oneLiner": "GLM系列通用大模型与MaaS平台，覆盖语言、多模态、代码与Agent",
    "techStack": [
      "AI大模型",
      "基础大模型与前沿架构"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪、公司公告",
    "valuationRaw": "约200亿元",
    "highlights": "清华大学KEG实验室成果转化；2025年启动股改与IPO辅导；政企与海外市场同步拓展",
    "shareholders": "清华控股、北京国资、阿里、腾讯、美团、小米、红杉中国、高瓴等",
    "founderBackground": "张鹏（CEO）、唐杰（首席科学家，清华大学教授）",
    "confidenceGrade": "A"
  },
  {
    "slug": "enflame-suiyuan-cn",
    "name": "燧原科技",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2018",
    "announcedAt": "2025-11-15",
    "roundRaw": "Pre-IPO",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "云端推理与训练芯片",
    "investors": [
      "腾讯投资",
      "红点中国",
      "武岳峰科创",
      "上海科创投",
      "大基金",
      "国家集成电路产业投资基金",
      "中金资本"
    ],
    "oneLiner": "云端AI训练与推理芯片，邃思系列及驭算软件平台",
    "techStack": [
      "Cloud AI ASIC",
      "GCU Architecture",
      "10K-Card Cluster"
    ],
    "websiteUrl": "https://www.enflame-tech.com",
    "sourceLabel": "证监会辅导备案、公司公告",
    "valuationRaw": "约160亿元",
    "highlights": "国产云端训练芯片代表企业；已启动科创板IPO进程；互联网与智算中心客户持续扩展",
    "shareholders": "腾讯、红点中国、武岳峰科创、上海科创投、大基金等",
    "founderBackground": "赵立东，前AMD GPU事业部高管",
    "otherInvestors": [
      "红点中国"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "rapidus-jp",
    "name": "Rapidus",
    "region": "JP",
    "country": "JP",
    "hq": "日本 · 东京",
    "foundedAt": "2022",
    "announcedAt": "2025-11-15",
    "roundRaw": "政府出资",
    "amountRaw": "1000亿日元",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "日本政府",
      "Toyota",
      "Sony",
      "NTT",
      "SoftBank",
      "METI",
      "Sony Innovation Fund",
      "SoftBank Corp",
      "Toyota Ventures",
      "NTT DoCoMo Ventures",
      "三菱UFJ资本"
    ],
    "oneLiner": "2nm先进逻辑芯片代工，北海道千岁工厂",
    "techStack": [
      "2nm GAA Foundry",
      "EUV Lithography",
      "Advanced Packaging"
    ],
    "websiteUrl": "https://www.rapidus.inc",
    "sourceLabel": "日本经产省",
    "highlights": "2025年政府追加1000亿日元；试产线推进",
    "shareholders": "日本政府、Toyota、Sony、NTT、SoftBank等",
    "founderBackground": "小池淳義（CEO）",
    "otherInvestors": [
      "日本政府",
      "NTT"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "ht-cn-12p36pu",
    "name": "乐聚机器人",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 深圳",
    "foundedAt": "2016",
    "announcedAt": "2025-10-15",
    "roundRaw": "Pre-IPO",
    "amountRaw": "近15亿元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "深创投",
      "腾讯投资",
      "美团龙珠",
      "洪泰基金"
    ],
    "oneLiner": "夸父系列全尺寸人形机器人，面向工业、教育、商业服务",
    "techStack": [
      "人形机器人",
      "通用人形与仿生整机",
      "Humanoid Robotics",
      "Robotics"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "36氪",
    "valuationRaw": "90亿元",
    "highlights": "2025年10月近15亿元Pre-IPO，估值90亿元；已启动IPO辅导；向北汽交付",
    "shareholders": "深创投、腾讯、美团、洪泰基金等",
    "founderBackground": "冷晓琨，哈尔滨工业大学博士",
    "confidenceGrade": "A"
  },
  {
    "slug": "ht-cn-dicd4z",
    "name": "星际荣耀",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2016",
    "announcedAt": "2025-09-15",
    "roundRaw": "Pre-IPO",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "中信聚信",
      "红杉中国",
      "经纬创投",
      "鼎晖投资"
    ],
    "oneLiner": "双曲线系列运载火箭，聚焦小型与中型液体火箭",
    "techStack": [
      "商业航天",
      "商业航天与卫星通信",
      "Commercial Space"
    ],
    "websiteUrl": "https://www.36kr.com",
    "sourceLabel": "公司公告",
    "highlights": "双曲线一号曾实现民营火箭入轨；推进可复用型号研发",
    "shareholders": "中信聚信、红杉中国、经纬创投、鼎晖投资等",
    "founderBackground": "彭小波，航天科技集团出身",
    "otherInvestors": [
      "中信聚信",
      "鼎晖投资"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "uii-ai-cn",
    "name": "联影智能",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 上海",
    "foundedAt": "2017",
    "announcedAt": "2025-06-15",
    "roundRaw": "战略融资",
    "amountRaw": "10亿元以上",
    "aiCategory": "HYBRID",
    "sector": "临床 AI 诊疗与医学影像",
    "investors": [
      "联影集团",
      "上海科创投",
      "国投创合",
      "中金资本",
      "易方达私募"
    ],
    "oneLiner": "医学影像AI与多模态临床大模型，依托联影设备生态",
    "techStack": [
      "Medical Foundation Model",
      "Radiology AI",
      "Surgical Navigation"
    ],
    "websiteUrl": "https://www.uii-ai.com",
    "sourceLabel": "36氪",
    "highlights": "2025年融资超10亿元；与联影CT、MR设备深度集成；医院渠道优势明显",
    "shareholders": "联影集团、上海科创投、国投创合等",
    "founderBackground": "周翔，联影集团高管",
    "otherInvestors": [
      "联影集团"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "landspace-cn",
    "name": "蓝箭航天",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 北京",
    "foundedAt": "2015",
    "announcedAt": "2025-06-15",
    "roundRaw": "Pre-IPO",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "红杉中国",
      "经纬创投",
      "深创投",
      "国家制造业基金",
      "碧桂园创投",
      "国家制造业转型升级基金",
      "基石资本"
    ],
    "oneLiner": "液氧甲烷运载火箭朱雀二号、朱雀三号，提供卫星发射服务",
    "techStack": [
      "Zhuque-3",
      "Methalox Rocket",
      "Vertical Recovery"
    ],
    "websiteUrl": "https://www.landspace.com",
    "sourceLabel": "上交所、公司公告",
    "valuationRaw": "约200亿元",
    "highlights": "朱雀二号已连续入轨；朱雀三号推进可复用；科创板IPO已问询",
    "shareholders": "红杉中国、经纬创投、深创投、国家制造业基金等",
    "founderBackground": "张昌武，清华大学MBA，金融与航天交叉背景",
    "otherInvestors": [
      "国家制造业基金",
      "碧桂园创投"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "neo-fusion-cn",
    "name": "聚变新能",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 合肥",
    "foundedAt": "2023",
    "announcedAt": "2024-06-15",
    "roundRaw": "战略融资",
    "amountRaw": "145亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "中核集团",
      "皖能集团",
      "合肥产投",
      "合肥科学岛",
      "蔚来资本",
      "国投创合",
      "中国移动投资",
      "国家大基金"
    ],
    "oneLiner": "紧凑型聚变能实验装置BEST建设与运营",
    "techStack": [
      "BEST Tokamak",
      "HTS Superconductor",
      "Commercial Fusion"
    ],
    "websiteUrl": "https://www.cls.cn",
    "sourceLabel": "公司公告",
    "highlights": "2024年注册资本增至145亿元；中核与安徽国资联合；目标2030年前演示发电",
    "shareholders": "中核集团、皖能集团、合肥产投、合肥科学岛等",
    "founderBackground": "国资平台组建，依托中科院合肥物质科学研究院",
    "otherInvestors": [
      "中核集团",
      "皖能集团",
      "合肥科学岛"
    ],
    "confidenceGrade": "A"
  },
  {
    "slug": "qingtao-energy-cn",
    "name": "清陶能源",
    "region": "CN",
    "country": "CN",
    "hq": "中国 · 昆山",
    "foundedAt": "2016",
    "announcedAt": "2024-05-15",
    "roundRaw": "战略融资",
    "amountRaw": "数亿元",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "上汽集团",
      "北汽产投",
      "昆山国资",
      "北极光创投",
      "峰瑞资本",
      "元禾控股",
      "广汽资本"
    ],
    "oneLiner": "固态锂电池材料、电芯与系统，聚焦车规级应用",
    "techStack": [
      "Solid Electrolyte",
      "Automotive Solid-State",
      "Gigafactory"
    ],
    "websiteUrl": "https://www.jsqingtao.com",
    "sourceLabel": "公司公告",
    "highlights": "与上汽合作推进固态电池装车；2024年战略融资",
    "shareholders": "上汽集团、北汽产投、昆山国资等",
    "founderBackground": "南策文，清华大学院士",
    "otherInvestors": [
      "上汽集团",
      "北汽产投",
      "昆山国资"
    ],
    "confidenceGrade": "B"
  },
  {
    "slug": "axiles-bionics-eu",
    "name": "Axiles Bionics",
    "region": "EU",
    "country": "BE",
    "hq": "比利时 · 布鲁塞尔",
    "foundedAt": "2018",
    "announcedAt": "2025-06-15",
    "roundRaw": "Series A",
    "amountRaw": "600万欧元",
    "aiCategory": "HYBRID",
    "sector": "手术与医疗康复机器人",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "仿生踝足假肢与机器人控制",
    "techStack": [
      "医疗机器人",
      "手术与医疗康复机器人",
      "Robotics"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2025年首关600万欧元；面向下肢截肢者",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "lidrotec-eu",
    "name": "Lidrotec",
    "region": "EU",
    "country": "DE",
    "hq": "德国",
    "foundedAt": "2016",
    "announcedAt": "2025-06-15",
    "roundRaw": "Series A",
    "amountRaw": "1350万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "半导体设备、晶圆与基础材料",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "激光晶圆切割与微加工设备",
    "techStack": [
      "半导体设备",
      "半导体设备、晶圆与基础材料",
      "AI Silicon / ASIC"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2025年融资1350万美元；提升晶圆良率",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "fonontech-eu",
    "name": "FononTech",
    "region": "EU",
    "country": "NL",
    "hq": "荷兰 · 埃因霍温",
    "foundedAt": "2019",
    "announcedAt": "2025-05-15",
    "roundRaw": "Series A",
    "amountRaw": "850万欧元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "脉冲打印（Impulse Printing）微电子制造",
    "techStack": [
      "先进制造",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2025年融资850万欧元；面向半导体与显示",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "atlant-3d-eu",
    "name": "ATLANT 3D",
    "region": "EU",
    "country": "DK",
    "hq": "丹麦 · 哥本哈根",
    "foundedAt": "2018",
    "announcedAt": "2025-03-15",
    "roundRaw": "Series A",
    "amountRaw": "1500万美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "原子层打印（DALP）与微纳制造设备",
    "techStack": [
      "先进制造",
      "供应链、教育、人力与垂直行业 SaaS"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2025年融资1500万美元；NASA/ESA支持",
    "founderBackground": "Maksym Plakhotnyuk（CEO）",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "semiqon-eu",
    "name": "SemiQon",
    "region": "EU",
    "country": "FI",
    "hq": "芬兰 · 埃斯波",
    "foundedAt": "2022",
    "announcedAt": "2025-02-15",
    "roundRaw": "Series A",
    "amountRaw": "1750万欧元",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "硅基量子处理器与低温CMOS",
    "techStack": [
      "量子芯片",
      "量子计算与前沿算力",
      "AI Silicon / ASIC",
      "Quantum Computing"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2025年融资1750万欧元；面向百万量子比特扩展",
    "founderBackground": "VTT衍生团队",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "neura-robotics-de",
    "name": "Neura Robotics",
    "region": "EU",
    "country": "DE",
    "hq": "德国 · 梅青根",
    "foundedAt": "2019",
    "announcedAt": "2025-01-15",
    "roundRaw": "Series A",
    "amountRaw": "1.2亿美元",
    "aiCategory": "HYBRID",
    "sector": "通用人形与仿生整机",
    "investors": [
      "Lingotto",
      "BlueCrest",
      "Volvo Cars Tech Fund",
      "InterAlpen"
    ],
    "oneLiner": "认知机器人与协作机器人MAiRA",
    "techStack": [
      "4NE-1 Humanoid",
      "Cognitive Cobot",
      "Neuraverse Platform"
    ],
    "websiteUrl": "https://neura-robotics.com",
    "sourceLabel": "公司公告",
    "highlights": "2025年融资1.2亿美元；欧洲人形机器人代表",
    "founderBackground": "David Reger（CEO）",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "quantumdiamonds-eu",
    "name": "QuantumDiamonds",
    "region": "EU",
    "country": "DE",
    "hq": "德国 · 慕尼黑",
    "foundedAt": "2021",
    "announcedAt": "2024-10-15",
    "roundRaw": "Series A",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "量子计算与前沿算力",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "金刚石NV色心量子传感与半导体检测",
    "techStack": [
      "量子传感",
      "量子计算与前沿算力",
      "AI Silicon / ASIC",
      "Quantum Computing"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；芯片无损检测",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "sipearl-eu",
    "name": "SiPearl",
    "region": "EU",
    "country": "FR",
    "hq": "法国 · 迈松拉菲特",
    "foundedAt": "2019",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series A",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "欧洲HPC处理器Rhea与Arm架构",
    "techStack": [
      "CPU",
      "供应链、教育、人力与垂直行业 SaaS",
      "Spatial Computing / XR"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "欧洲处理器计划核心；2024年融资",
    "founderBackground": "Philippe Notton（CEO）",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "h2site-eu",
    "name": "H2SITE",
    "region": "EU",
    "country": "ES",
    "hq": "西班牙 · 毕尔巴鄂",
    "foundedAt": "2020",
    "announcedAt": "2025-01-15",
    "roundRaw": "Series B",
    "amountRaw": "3600万欧元",
    "aiCategory": "HYBRID",
    "sector": "氢能、地热与碳捕集清洁能源",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "钯合金膜反应器与氢气提纯",
    "techStack": [
      "氢能",
      "氢能、地热与碳捕集清洁能源"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2025年融资3600万欧元；氢运输与纯化",
    "founderBackground": "技术团队来自Tecnalia",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "axelera-ai-nl",
    "name": "Axelera AI",
    "region": "EU",
    "country": "NL",
    "hq": "荷兰 · 埃因霍温",
    "foundedAt": "2021",
    "announcedAt": "2024-07-15",
    "roundRaw": "Series B",
    "amountRaw": "6800万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "端侧与边缘 AI 芯片",
    "investors": [
      "Invest-NL",
      "Innovation Industries",
      "Samsung Catalyst Fund",
      "Inkef Capital",
      "Verissimo"
    ],
    "oneLiner": "边缘AI推理芯片与Metis平台",
    "techStack": [
      "Metis AIPU",
      "Digital In-Memory Compute",
      "Edge Vision & LLM"
    ],
    "websiteUrl": "https://www.axelera.ai",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资6800万美元；边缘视觉与生成式AI",
    "founderBackground": "Fabrizio Del Maffeo、Evangelos Eleftheriou",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "nyobolt-eu",
    "name": "Nyobolt",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 剑桥",
    "foundedAt": "2016",
    "announcedAt": "2024-07-15",
    "roundRaw": "Series B",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "固态电池、钠电与新型储能",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "铌基快充电池材料与电芯",
    "techStack": [
      "快充电池",
      "固态电池、钠电与新型储能",
      "Solid-State Battery"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年完成B轮；快充与高功率场景",
    "founderBackground": "Clare Grey（剑桥教授）、Sai Shivareddy",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "open-cosmos-eu",
    "name": "Open Cosmos",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 哈维尔",
    "foundedAt": "2015",
    "announcedAt": "2024-07-15",
    "roundRaw": "Series B",
    "amountRaw": "5000万美元",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "小型卫星与端到端任务服务",
    "techStack": [
      "卫星",
      "供应链、教育、人力与垂直行业 SaaS",
      "Commercial Space"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资5000万美元；欧洲与中东客户",
    "founderBackground": "Rafel Jorda Siquier（CEO）",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "oxford-quantumcircuits-eu",
    "name": "Oxford QuantumCircuits",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 牛津",
    "foundedAt": "2017",
    "announcedAt": "2024-02-15",
    "roundRaw": "Series B",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "量子计算与前沿算力",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "超导量子计算机与量子云",
    "techStack": [
      "量子计算",
      "量子计算与前沿算力",
      "Quantum Computing"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；欧洲量子硬件代表",
    "founderBackground": "Ilana Wisby（CEO）",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "d-orbit-it",
    "name": "D-Orbit",
    "region": "EU",
    "country": "IT",
    "hq": "意大利 · 科莫",
    "foundedAt": "2011",
    "announcedAt": "2024-06-15",
    "roundRaw": "Series C",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "Marubeni",
      "CDP Venture Capital",
      "Neva SGR",
      "360 Capital",
      "Avantgarde"
    ],
    "oneLiner": "轨道转移飞行器与卫星寿命延长",
    "techStack": [
      "ION Satellite Carrier",
      "In-Orbit Servicing",
      "Space Cloud"
    ],
    "websiteUrl": "https://www.dorbit.space",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；太空物流代表",
    "founderBackground": "Luca Rossettini（CEO）",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "first-light-fusion-eu",
    "name": "First Light Fusion",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 牛津",
    "foundedAt": "2011",
    "announcedAt": "2024-05-15",
    "roundRaw": "Series C",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "弹丸聚变（projectile fusion）路线",
    "techStack": [
      "可控核聚变",
      "可控核聚变与下一代核能",
      "Clean Nuclear / Fusion"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年完成新一轮；装置升级",
    "founderBackground": "Nicholas Hawker（CEO，牛津博士）",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "orbex-eu",
    "name": "Orbex",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 福里斯",
    "foundedAt": "2015",
    "announcedAt": "2024-05-15",
    "roundRaw": "Series C",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "Prime小型运载火箭与发射服务",
    "techStack": [
      "商业航天",
      "商业航天与卫星通信",
      "Commercial Space"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；苏格兰发射场",
    "founderBackground": "Chris Larmour等",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "xai-corp",
    "name": "xAI",
    "region": "US",
    "country": "US",
    "hq": "美国 · 帕洛阿尔托",
    "foundedAt": "2023",
    "announcedAt": "2025-12-15",
    "roundRaw": "股权+债务",
    "amountRaw": "100亿美元以上",
    "aiCategory": "AI_SOFTWARE",
    "sector": "基础大模型与前沿架构",
    "investors": [
      "Valor Capital",
      "Qatar Investment Authority",
      "KingdomHolding",
      "多家主权基金",
      "Qatar InvestmentAuthority",
      "Kingdom Holding",
      "Andreessen Horowitz",
      "Sequoia Capital",
      "NVIDIA NVentures",
      "BlackRock",
      "Lightspeed"
    ],
    "oneLiner": "Grok系列大模型、X平台数据与AI算力基础设施",
    "techStack": [
      "Grok Frontier Model",
      "Colossus 200K GPU Cluster",
      "Multi-Agent"
    ],
    "websiteUrl": "https://x.ai",
    "sourceLabel": "TFN、公司公告",
    "valuationRaw": "2000亿美元",
    "highlights": "Grok 4等模型迭代快；与X平台深度整合；2025年估值达2000亿美元",
    "shareholders": "Elon Musk及早期投资人；QIA、Kingdom Holding等主权基金",
    "founderBackground": "Elon Musk创立，Christian Szegedy等参与",
    "otherInvestors": [
      "Valor Capital",
      "Qatar InvestmentAuthority",
      "Kingdom Holding",
      "多家主权基金"
    ],
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "iceye-eu",
    "name": "ICEYE",
    "region": "EU",
    "country": "FI",
    "hq": "芬兰 · 埃斯波",
    "foundedAt": "2014",
    "announcedAt": "2024-12-15",
    "roundRaw": "战略融资",
    "amountRaw": "9300万美元",
    "aiCategory": "HYBRID",
    "sector": "供应链、教育、人力与垂直行业 SaaS",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "合成孔径雷达（SAR）卫星星座",
    "techStack": [
      "卫星遥感",
      "供应链、教育、人力与垂直行业 SaaS",
      "Spatial Computing / XR",
      "Commercial Space"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资9300万美元；全天候遥感",
    "founderBackground": "Rafal Modrzewski、Pekka Laurila",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "sunfire-eu",
    "name": "Sunfire",
    "region": "EU",
    "country": "DE",
    "hq": "德国 · 德累斯顿",
    "foundedAt": "2010",
    "announcedAt": "2024-08-15",
    "roundRaw": "Series E",
    "amountRaw": "未披露",
    "aiCategory": "HYBRID",
    "sector": "氢能、地热与碳捕集清洁能源",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "固体氧化物电解槽与Power-to-X",
    "techStack": [
      "氢能",
      "氢能、地热与碳捕集清洁能源"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；工业级绿氢",
    "founderBackground": "Nils Aldag（CEO）",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "tokamak-energy-eu",
    "name": "Tokamak Energy",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 牛津",
    "foundedAt": "2009",
    "announcedAt": "2024-06-15",
    "roundRaw": "战略融资",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "可控核聚变与下一代核能",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "球形托卡马克与高温超导磁体",
    "techStack": [
      "可控核聚变",
      "可控核聚变与下一代核能",
      "Clean Nuclear / Fusion"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "ST40装置推进；与多家工业伙伴合作",
    "founderBackground": "David Kingham、Mikhail Gryaznevich",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "intelligent-energy-eu",
    "name": "Intelligent Energy",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 拉夫堡",
    "foundedAt": "2001",
    "announcedAt": "2025-06-15",
    "roundRaw": "政府支持融资",
    "amountRaw": "1700万英镑",
    "aiCategory": "AI_HARDWARE",
    "sector": "氢能、地热与碳捕集清洁能源",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "质子交换膜燃料电池系统",
    "techStack": [
      "氢燃料电池",
      "氢能、地热与碳捕集清洁能源",
      "Solid-State Battery"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "Tech.eu",
    "highlights": "2025年获政府支持1700万英镑；航空与汽车应用",
    "confidenceGrade": "B",
    "isSupplementary": true
  },
  {
    "slug": "skyrora-eu",
    "name": "Skyrora",
    "region": "EU",
    "country": "GB",
    "hq": "英国 · 爱丁堡",
    "foundedAt": "2017",
    "announcedAt": "2024-10-15",
    "roundRaw": "战略融资",
    "amountRaw": "未披露",
    "aiCategory": "AI_HARDWARE",
    "sector": "商业航天与卫星通信",
    "investors": [
      "欧洲硬科技投资机构"
    ],
    "oneLiner": "Skyrora XL小型运载火箭",
    "techStack": [
      "商业航天",
      "商业航天与卫星通信",
      "Commercial Space"
    ],
    "websiteUrl": "https://tech.eu",
    "sourceLabel": "公司公告",
    "highlights": "2024年融资；英国发射场合作",
    "founderBackground": "Volodymyr Levykin（CEO）",
    "confidenceGrade": "B",
    "isSupplementary": true
  }
];

/**
 * Converts a GlobalHardTechCatalogItem into a normalized EarlyStageSeedEntry ready for UnifiedKnowledgeStore,
 * enforcing the 33-entity exit exclusion gate, 6-currency USD normalization, A/B/C confidence stamping,
 * and rich founder/valuation/highlights/shareholders hydration.
 */
export function convertGlobalCatalogEntryToSeedEntry(
  item: GlobalHardTechCatalogItem,
): (EarlyStageSeedEntry & { confidenceGrade: DealConfidenceGrade; region: GlobalHardTechRegion }) | null {
  const exitDecision = evaluateExitExclusion(item.name, item.oneLiner);
  if (exitDecision.excluded) return null;

  const parsedMoney = parseMultiCurrencyAmountToUsd(item.amountRaw);
  const stage = normalizeGlobalStage(item.roundRaw);
  const allInvestors = Array.from(new Set([...item.investors, ...(item.otherInvestors || [])]));
  const matchedInsts = matchGlobalTop300Institutions(allInvestors, `${item.shareholders || ""} ${item.highlights || ""}`);
  const computedConf = gradeDealConfidence({
    hasPrimarySource: true,
    announcedAt: item.announcedAt,
    amountUsd: parsedMoney.amountUsd,
    matchedTop300Count: matchedInsts.length,
    sourceUrl: item.websiteUrl,
  });
  const finalGrade: DealConfidenceGrade = item.confidenceGrade || computedConf.grade;

  const valParsed = item.valuationRaw ? parseMultiCurrencyAmountToUsd(item.valuationRaw) : null;
  const valNote = valParsed?.amountDisplay
    ? `，最新估值约 ${valParsed.amountDisplay}`
    : item.valuationRaw
      ? `，披露估值 ${item.valuationRaw}`
      : "";

  const founderSegment = item.founderBackground ? `核心团队：${item.founderBackground}。` : "";
  const highlightsSegment = item.highlights ? `关键亮点：${item.highlights}。` : "";
  const shareholderSegment = item.shareholders ? `主要股东图谱：${item.shareholders}。` : "";
  const suppTag = item.isSupplementary ? " · 补充硬科技池" : "";

  const cleanOneLiner = humanizeEditorialCopy(item.oneLiner);
  const productSummary = humanizeEditorialCopy(
    [cleanOneLiner, highlightsSegment, founderSegment].filter(Boolean).join(" "),
  );

  return {
    slug: item.slug,
    name: item.name,
    legalEntity:
      item.country === "CN"
        ? `${item.name.split("(")[0].trim()}（中国硬科技主体）`
        : `${item.name}, Inc.`,
    websiteUrl: item.websiteUrl,
    hq: item.hq,
    country: item.country,
    aiCategory: item.aiCategory,
    sector: item.sector,
    foundedAt: item.foundedAt,
    round: stage.labelEn,
    amountUsd: parsedMoney.amountUsd ?? 0,
    announcedAt: item.announcedAt,
    investors: allInvestors,
    oneLiner: cleanOneLiner,
    techStack: item.techStack,
    productSummary,
    pricingHypothesis:
      item.aiCategory === "AI_HARDWARE"
        ? "核心硬科技系统/芯片/整机直采 + 行业标杆客户联合工程定制（NRE）及全生命周期软硬维护合约。"
        : "企业级 API / 私有化部署年费订阅 + 按算力或节点规模阶梯计费。",
    tractionNote: humanizeEditorialCopy(
      `[${finalGrade}级置信 · ${item.region} Top50图谱命中 ${matchedInsts.length} 家${suppTag}] ${item.announcedAt.slice(0, 7)} 完成 ${stage.bucketZh} 融资（披露 ${parsedMoney.amountDisplay}${valNote}），投资方涵盖 ${allInvestors.join("、")}。${shareholderSegment}数据来源：${item.sourceLabel}。`,
    ),
    confidenceGrade: finalGrade,
    region: item.region,
  };
}
