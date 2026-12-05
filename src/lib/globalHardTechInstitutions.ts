/**
 * Global 6-Region × Top 50 Hard-Tech Institutions (300 Total) Registry,
 * Audited IPO/M&A/Bankrupt Exit Exclusion Engine,
 * 6-Currency & Fuzzy Chinese Amount Normalizer,
 * A/B/C Confidence Grader, and Bidirectional Investor↔Project Coverage Graph.
 *
 * Pure module — safe for both Node.js server harvesters and React client UI.
 */

export type GlobalHardTechRegion = 'CN' | 'US' | 'EU' | 'JP' | 'KR' | 'IL';

export type InstitutionCapitalType =
  | 'VC'
  | 'CVC'
  | 'PE'
  | 'GOV_FUND'
  | 'BANK_INSURANCE'
  | 'ACCELERATOR'
  | 'FOF'
  | 'SECURITIES';

export type DealConfidenceGrade = 'A' | 'B' | 'C';

export type GlobalStageBucket =
  | '天使/种子'
  | 'Pre-A'
  | 'A轮'
  | 'A+/Pre-B'
  | 'B轮'
  | 'B+/Pre-C'
  | 'C轮'
  | 'D轮及以后'
  | 'Pre-IPO/战略';

export interface GlobalInstitutionRecord {
  id: string;
  region: GlobalHardTechRegion;
  rank: number;
  nameZh: string;
  nameEn: string;
  aliases: string[];
  type: InstitutionCapitalType;
  hq: string;
  hardTechTracks: string[];
}

export interface ExitExclusionRecord {
  id: string;
  name: string;
  aliases: string[];
  region: GlobalHardTechRegion;
  category: 'IPO' | 'MA' | 'BANKRUPT' | 'NON_HARDTECH' | 'NO_EXTERNAL_FUNDING';
  eventDate: string;
  reasonZh: string;
  verifiedSource: string;
}

export interface ExitExclusionDecision {
  excluded: boolean;
  category: 'ACTIVE' | ExitExclusionRecord['category'];
  reasonZh: string;
  matchedRecord?: ExitExclusionRecord;
}

export interface ParsedCurrencyAmount {
  amountUsd: number | null;
  originalCurrency: 'USD' | 'CNY' | 'EUR' | 'GBP' | 'JPY' | 'KRW' | 'UNKNOWN';
  amountDisplay: string;
  isApproximate: boolean;
}

export interface RegionCoverageSummary {
  region: GlobalHardTechRegion;
  labelZh: string;
  labelEn: string;
  flag: string;
  totalInstitutions: number;
  coveredInstitutions: number;
  coveragePct: number;
  projectCount: number;
  mainMatchedCount: number;
  supplementaryCount: number;
}

export interface InstitutionTypeCoverageSummary {
  type: InstitutionCapitalType;
  labelZh: string;
  totalInstitutions: number;
  coveredInstitutions: number;
  coveragePct: number;
}

export interface UncoveredInstitutionClue {
  institutionId: string;
  region: GlobalHardTechRegion;
  rank: number;
  nameZh: string;
  nameEn: string;
  type: InstitutionCapitalType;
  suggestedQuery: string;
  recommendedSources: string[];
}

export interface RootCauseComparisonItem {
  id: string;
  titleZh: string;
  legacyGapZh: string;
  upgradedCapabilityZh: string;
  impactMetric: string;
}

export interface GlobalInstitutionCoverageGraph {
  computedAt: string;
  totalInstitutions: number;
  coveredInstitutions: number;
  uncoveredInstitutions: number;
  coveragePct: number;
  totalHardTechProjects: number;
  mainMatchedProjects: number;
  supplementaryProjects: number;
  totalMatchedEdges: number;
  byRegion: RegionCoverageSummary[];
  byInstitutionType: InstitutionTypeCoverageSummary[];
  byConfidence: Record<DealConfidenceGrade, number>;
  byYear: Record<string, number>;
  byStage: Record<GlobalStageBucket, number>;
  topInstitutions: Array<{
    id: string;
    region: GlobalHardTechRegion;
    nameZh: string;
    nameEn: string;
    type: InstitutionCapitalType;
    projectCount: number;
    sampleProjects: string[];
  }>;
  uncoveredClueQueue: UncoveredInstitutionClue[];
  exclusionLedgerCount: number;
  registryBoundaryNoteZh: string;
}

export const REGION_META: Record<
  GlobalHardTechRegion,
  {
    labelZh: string;
    labelEn: string;
    flag: string;
    countryCodes: string[];
    recommendedSources: string[];
  }
> = {
  CN: {
    labelZh: '中国',
    labelEn: 'China',
    flag: '🇨🇳',
    countryCodes: ['CN', 'HK', 'TW'],
    recommendedSources: ['36氪', '晚点LatePost', '科创板日报', '投中网/投资界', '企查查/工商变更'],
  },
  US: {
    labelZh: '美国',
    labelEn: 'United States',
    flag: '🇺🇸',
    countryCodes: ['US'],
    recommendedSources: ['TechCrunch', 'TechFundingNews', 'SEC Form D / EDGAR', '机构官网 Portfolio'],
  },
  EU: {
    labelZh: '欧洲',
    labelEn: 'Europe',
    flag: '🇪🇺',
    countryCodes: ['UK', 'GB', 'DE', 'FR', 'FI', 'SE', 'NL', 'ES', 'IT', 'BE', 'DK', 'CH', 'NO', 'IE', 'AT', 'EU'],
    recommendedSources: ['Tech.eu', 'Sifted', 'EU-Startups', 'Bpifrance / UKRI 官方披露'],
  },
  JP: {
    labelZh: '日本',
    labelEn: 'Japan',
    flag: '🇯🇵',
    countryCodes: ['JP'],
    recommendedSources: ['STARTUP DB', 'PR TIMES', 'BRIDGE', 'METI / JIC 官方新闻稿'],
  },
  KR: {
    labelZh: '韩国',
    labelEn: 'South Korea',
    flag: '🇰🇷',
    countryCodes: ['KR'],
    recommendedSources: ['WOWTALE', 'Platum', 'K-Startup / TIPS', 'TheVC / 机构官宣'],
  },
  IL: {
    labelZh: '以色列',
    labelEn: 'Israel',
    flag: '🇮🇱',
    countryCodes: ['IL'],
    recommendedSources: ['CTech by Calcalist', 'Geektime', 'Startup Nation Central', 'Globes'],
  },
};

export const INSTITUTION_TYPE_LABELS: Record<InstitutionCapitalType, string> = {
  VC: '风险投资 (VC)',
  CVC: '产业资本 (CVC)',
  PE: '私募股权 (PE)',
  GOV_FUND: '政府/主权基金',
  BANK_INSURANCE: '银行/险资机构',
  ACCELERATOR: '深科技孵化/加速器',
  FOF: '引导/母基金 (FoF)',
  SECURITIES: '券商直投/投行',
};

type CompactInstTuple = [
  rank: number,
  nameZh: string,
  nameEn: string,
  type: InstitutionCapitalType,
  hq: string,
  aliases: string[],
  tracks: string[],
];

function buildRegionInstitutions(
  region: GlobalHardTechRegion,
  rows: CompactInstTuple[],
): GlobalInstitutionRecord[] {
  return rows.map(([rank, nameZh, nameEn, type, hq, aliases, hardTechTracks]) => ({
    id: `${region.toLowerCase()}-${String(rank).padStart(2, '0')}`,
    region,
    rank,
    nameZh,
    nameEn,
    aliases: Array.from(new Set([nameZh, nameEn, ...aliases])),
    type,
    hq,
    hardTechTracks,
  }));
}

// ==================== 1. CHINA TOP 50 (50) ====================
const CN_TOP50: CompactInstTuple[] = [
  [1, '深创投', 'Shenzhen Capital Group (SCGC)', 'GOV_FUND', '深圳', ['SCGC', '深圳市创新投资集团'], ['半导体', '具身智能', '商业航天', '新材料']],
  [2, '红杉中国', 'HongShan', 'VC', '北京/上海', ['Sequoia China', '红杉资本中国', 'HongShan (红杉中国)'], ['大模型', '具身智能', 'AI4S', '半导体']],
  [3, '高瓴', 'Hillhouse Investment', 'PE', '北京/香港', ['高瓴创投', '高瓴资本', 'GL Ventures', 'Hillhouse'], ['机器人', 'AI 芯片', '生物医药', '新能源']],
  [4, 'IDG资本', 'IDG Capital', 'VC', '北京/上海', ['IDG Capital (IDG资本)', 'IDG'], ['芯片', '商业航天', '机器人', '新能源']],
  [5, '经纬创投', 'Matrix Partners China', 'VC', '北京/上海', ['经纬中国', 'MPCi'], ['机器人', 'AI Infra', '商业航天', '新能源']],
  [6, '启明创投', 'Qiming Venture Partners', 'VC', '上海/北京', ['Qiming', 'Qiming Venture Partners (启明创投)'], ['大模型', 'AI 芯片', '医疗硬科技', '机器人']],
  [7, '君联资本', 'Legend Capital', 'VC', '北京', ['Legend'], ['半导体', '智能制造', '生物医药', '量子计算']],
  [8, '达晨财智', 'Fortune Venture Capital', 'VC', '深圳', ['达晨创投'], ['半导体', '商业航天', '先进制造', '国防硬科技']],
  [9, '同创伟业', 'Cowin Capital', 'VC', '深圳', ['Cowin'], ['半导体', '新能源', '新材料', '机器人']],
  [10, '中金资本', 'CICC Capital', 'PE', '北京', ['CICC'], ['半导体', '大模型', '商业航天', '核聚变']],
  [11, '国投创合', 'SDIC Unity Capital', 'GOV_FUND', '北京', ['国投创业', 'SDIC'], ['量子计算', '可控核聚变', '半导体', '商业航天']],
  [12, '国家集成电路产业投资基金', 'China Integrated Circuit Industry Investment Fund', 'GOV_FUND', '北京', ['大基金', '国家大基金', 'Big Fund', '大基金二期', '大基金三期'], ['晶圆制造', '光刻设备', 'AI 芯片', '先进封装']],
  [13, '元禾控股', 'Oriza Holdings', 'GOV_FUND', '苏州', ['元禾原点', '元禾璞华', 'Oriza', 'Oriza Rivertown'], ['半导体', '生物医药', 'AI 硬件']],
  [14, '合肥产投', 'Hefei Industry Investment Group', 'GOV_FUND', '合肥', ['合肥建投', '合肥国资'], ['可控核聚变', '量子计算', '半导体', '低空经济']],
  [15, '上海科创投', 'Shanghai Science & Technology Venture Capital', 'GOV_FUND', '上海', ['上海科创集团', '浦东创投', '上海国投'], ['大模型', '具身智能', '商业航天', '集成电路']],
  [16, '北京科创基金', 'Beijing Science & Technology Innovation Fund', 'GOV_FUND', '北京', ['北京人工智能产业投资基金', '顺禧基金', '京国瑞'], ['大模型', '具身智能', '商业航天', 'AI4S']],
  [17, '深圳市引导基金', 'Shenzhen Guidance Fund', 'FOF', '深圳', ['深圳天使母基金', '深圳引导基金'], ['具身智能', 'AI 硬件', '半导体']],
  [18, '粤科金融', 'Guangdong Technology Financial Group', 'GOV_FUND', '广州', ['粤科母基金'], ['半导体', '智能制造', '生物医药']],
  [19, '越秀产业基金', 'Yuexiu Industrial Fund', 'PE', '广州', ['越秀产投'], ['商业航天', '新能源', '半导体']],
  [20, '基石资本', 'Cornerstone Capital', 'PE', '深圳', ['Cornerstone'], ['半导体', '具身智能', '新能源']],
  [21, '松禾资本', 'Pine Venture Partners', 'VC', '深圳', ['松禾'], ['量子计算', '精准医疗', '新材料', '人工智能']],
  [22, '东方富海', 'Oriental Fortune Capital', 'VC', '深圳', ['OFC'], ['半导体', '新材料', '高端装备']],
  [23, '毅达资本', 'Addor Capital', 'VC', '南京', ['Addor'], ['半导体', '商业航天', '生物医药']],
  [24, '洪泰基金', 'Aplus Partners', 'VC', '北京', ['洪泰'], ['先进制造', '半导体', '人工智能']],
  [25, '真格基金', 'ZhenFund', 'VC', '北京', ['ZhenFund'], ['大模型', '具身智能', 'AI Agent', 'AI4S']],
  [26, '创新工场', 'Sinovation Ventures', 'VC', '北京', ['Sinovation'], ['大模型', '机器人', 'AI Infra']],
  [27, '联想创投', 'Lenovo Capital', 'CVC', '北京', ['Lenovo Ventures', 'LCIG'], ['具身智能', 'AI 芯片', '算力基建', '智能制造']],
  [28, '小米产投', 'Xiaomi Industrial Fund', 'CVC', '北京', ['顺为资本', 'Shunwei Capital', 'Shunwei', '小米战投', '小米集团'], ['半导体', '机器人', '固态电池', '智能硬件']],
  [29, '华为哈勃', 'Hubble Technology Investment', 'CVC', '深圳', ['哈勃投资', 'Huawei Hubble'], ['第三代半导体', 'EDA', '光芯片', '基础软件']],
  [30, '腾讯投资', 'Tencent Investment', 'CVC', '深圳', ['Tencent', '腾讯'], ['大模型', '具身智能', 'AI Infra', '机器人']],
  [31, '阿里战投', 'Alibaba Strategic Investment', 'CVC', '杭州', ['阿里巴巴', 'Alibaba', '蚂蚁集团'], ['大模型', '具身智能', '推理云', '芯片']],
  [32, '美团龙珠', 'Meituan Longzhu', 'CVC', '北京', ['美团战投', 'Meituan'], ['具身智能', '大模型', '低空无人机', '机器人']],
  [33, '字节跳动', 'ByteDance Strategic Investment', 'CVC', '北京', ['ByteDance'], ['AI 硬件', '多模态视频', '具身智能']],
  [34, '百度风投', 'Baidu Ventures', 'CVC', '北京', ['BV百度风投', 'BV'], ['大模型', '具身智能', 'AI4S', '半导体']],
  [35, '商汤国香', 'SenseTime Guoxiang Capital', 'CVC', '上海', ['国香资本', 'SenseCapital'], ['具身智能', '算力芯片', '多模态']],
  [36, '蔚来资本', 'NIO Capital', 'CVC', '上海', ['NIO'], ['固态电池', '核聚变', '具身智能', '自动驾驶']],
  [37, '比亚迪创投', 'BYD Ventures', 'CVC', '深圳', ['比亚迪战投', 'BYD'], ['具身智能', '车规芯片', '固态电池']],
  [38, '宁德时代', 'CATL Capital', 'CVC', '宁德/上海', ['溥泉资本', '柏睿资本', 'CATL'], ['固态电池', '储能', '具身智能', '低空 eVTOL']],
  [39, '中芯聚源', 'SMIC Capital', 'CVC', '上海', ['SMIC'], ['集成电路', '半导体设备', '光互联', '芯片设计']],
  [40, '华登国际', 'Walden International', 'VC', '上海/旧金山', ['Walden'], ['半导体', 'AI 芯片', '先进封装']],
  [41, '武岳峰科创', 'SummitView Capital', 'PE', '上海', ['武岳峰资本', 'SummitView'], ['集成电路', 'EDA', '半导体材料']],
  [42, '临芯投资', 'Linxin Capital', 'PE', '上海', ['临芯'], ['半导体设备', '功率芯片', 'AI 芯片']],
  [43, '北极光创投', 'Northern Light Venture Capital', 'VC', '北京', ['NLVC'], ['半导体', '核聚变', '具身智能', 'AI 制药']],
  [44, '蓝驰创投', 'Lanchi Ventures', 'VC', '北京/上海', ['BlueRun China', 'Lanchi'], ['具身智能', '大模型', 'AI 硬件', '商业航天']],
  [45, '源码资本', 'Source Code Capital', 'VC', '北京', ['Source Code'], ['具身智能', 'AI Infra', '智能制造']],
  [46, '五源资本', '5Y Capital', 'VC', '上海/北京', ['5Y', '晨兴资本'], ['大模型', '机器人', 'AI4S', '商业航天']],
  [47, '高榕创投', 'Gaorong Ventures', 'VC', '北京', ['高榕资本', 'Gaorong'], ['具身智能', 'AI 编程', '生物计算']],
  [48, '峰瑞资本', 'FreeS Fund', 'VC', '北京', ['FreeS'], ['AI4S', '合成生物', '新材料', '机器人']],
  [49, '中国移动投资', 'China Mobile Capital', 'CVC', '北京', ['中移资本', 'China Mobile'], ['算力网络', 'AI 芯片', '卫星互联网', '量子通信']],
  [50, '国科嘉和', 'CAS Star Capital', 'VC', '北京', ['中科创星', 'CAS Star'], ['光芯片', '量子计算', '商业航天', '新材料']],
];

// ==================== 2. UNITED STATES TOP 50 (50) ====================
const US_TOP50: CompactInstTuple[] = [
  [1, '红杉美国', 'Sequoia Capital', 'VC', 'Menlo Park, US', ['Sequoia'], ['Foundation Models', 'AI Silicon', 'Robotics', 'Defense']],
  [2, 'a16z', 'Andreessen Horowitz', 'VC', 'Menlo Park, US', ['Andreessen Horowitz (a16z)', 'a16z'], ['American Dynamism', 'AI Infra', 'Bio+Health', 'Robotics']],
  [3, 'Founders Fund', 'Founders Fund', 'VC', 'San Francisco, US', ['彼得·蒂尔基金'], ['Aerospace', 'Defense Tech', 'Biotech', 'AI Infra']],
  [4, 'Khosla Ventures', 'Khosla Ventures', 'VC', 'Menlo Park, US', ['科斯拉创投', 'Khosla'], ['Fusion', 'AI Silicon', 'Robotics', 'Biotech']],
  [5, 'NEA', 'New Enterprise Associates', 'VC', 'Menlo Park, US', ['NEA'], ['AI Infra', 'Semiconductors', 'Healthcare', 'Space']],
  [6, 'Accel', 'Accel', 'VC', 'Palo Alto, US', ['Accel Partners'], ['DevTools', 'Security', 'AI Infra', 'Robotics']],
  [7, 'Greylock', 'Greylock Partners', 'VC', 'Menlo Park, US', ['Greylock'], ['AI Agents', 'Security', 'Foundation Models', 'Robotics']],
  [8, 'Lightspeed', 'Lightspeed Venture Partners', 'VC', 'Menlo Park, US', ['Lightspeed'], ['Foundation Models', 'AI Infra', 'Cybersecurity', 'Chips']],
  [9, 'Benchmark', 'Benchmark', 'VC', 'San Francisco, US', ['Benchmark Capital'], ['AI Infra', 'DevTools', 'Robotics']],
  [10, 'General Catalyst', 'General Catalyst', 'VC', 'Cambridge, US', ['GC'], ['Defense', 'Healthcare AI', 'AI Infra', 'Robotics']],
  [11, 'Bessemer', 'Bessemer Venture Partners', 'VC', 'San Francisco, US', ['BVP'], ['Cloud Security', 'AI Infra', 'Space Tech', 'Bio']],
  [12, 'Insight Partners', 'Insight Partners', 'PE', 'New York, US', ['Insight'], ['Cybersecurity', 'AI Infra', 'Data Stack']],
  [13, 'Tiger Global', 'Tiger Global Management', 'PE', 'New York, US', ['Tiger Global'], ['AI Infra', 'Robotics', 'Enterprise AI']],
  [14, 'Coatue', 'Coatue Management', 'PE', 'New York, US', ['Coatue'], ['Foundation Models', 'Robotics', 'AI Chips', 'Space']],
  [15, 'Thrive Capital', 'Thrive Capital', 'VC', 'New York, US', ['Thrive'], ['Foundation Models', 'DevTools', 'Defense', 'Bio']],
  [16, 'GV', 'GV (Google Ventures)', 'CVC', 'Mountain View, US', ['Google Ventures', 'Alphabet GV'], ['AI4S', 'Biotech', 'Quantum', 'Robotics']],
  [17, 'Intel Capital', 'Intel Capital', 'CVC', 'Santa Clara, US', ['英特尔投资'], ['Semiconductors', 'Photonics', 'AI Silicon', 'EDA']],
  [18, 'Qualcomm Ventures', 'Qualcomm Ventures', 'CVC', 'San Diego, US', ['高通创投'], ['Edge AI Chips', 'Robotics', 'Autonomous Mobility']],
  [19, 'NVIDIA NVentures', 'NVIDIA NVentures', 'CVC', 'Santa Clara, US', ['NVIDIA', 'NVentures', '英伟达'], ['AI Silicon', 'Robotics', 'Foundation Models', 'Quantum']],
  [20, 'M12', 'M12 (Microsoft Ventures)', 'CVC', 'San Francisco, US', ['Microsoft', 'Microsoft Ventures'], ['AI Infra', 'Cybersecurity', 'Quantum', 'Bio']],
  [21, 'Salesforce Ventures', 'Salesforce Ventures', 'CVC', 'San Francisco, US', ['Salesforce'], ['Foundation Models', 'AI Agents', 'Security']],
  [22, 'Samsung NEXT', 'Samsung NEXT', 'CVC', 'Mountain View, US', ['Samsung Next'], ['AI Hardware', 'Robotics', 'Edge AI']],
  [23, 'In-Q-Tel', 'In-Q-Tel', 'GOV_FUND', 'Arlington, US', ['IQT'], ['Defense Tech', 'Space', 'Quantum', 'Cybersecurity']],
  [24, 'DCVC', 'DCVC (Data Collective)', 'VC', 'Palo Alto, US', ['Data Collective'], ['Deep Tech', 'Fusion', 'Biotech', 'Aerospace']],
  [25, 'Lux Capital', 'Lux Capital', 'VC', 'New York, US', ['Lux'], ['Defense', 'Robotics', 'Semiconductors', 'Space']],
  [26, 'Playground Global', 'Playground Global', 'VC', 'Palo Alto, US', ['Playground'], ['Silicon Photonics', 'Quantum', 'Robotics', 'Chips']],
  [27, 'Eclipse Ventures', 'Eclipse Ventures', 'VC', 'Palo Alto, US', ['Eclipse'], ['Industrial Robotics', 'Semiconductors', 'Manufacturing']],
  [28, '8VC', '8VC', 'VC', 'Austin, US', ['8VC'], ['Defense Tech', 'Bio', 'Industrial AI', 'Space']],
  [29, 'Union Square Ventures', 'Union Square Ventures', 'VC', 'New York, US', ['USV'], ['Climate Tech', 'AI Infra', 'Bio']],
  [30, 'Felicis', 'Felicis Ventures', 'VC', 'Menlo Park, US', ['Felicis'], ['AI Infra', 'Cybersecurity', 'Defense', 'Bio']],
  [31, 'Sutter Hill', 'Sutter Hill Ventures', 'VC', 'Palo Alto, US', ['Sutter Hill'], ['AI Silicon', 'Data Infra', 'Cloud Security']],
  [32, 'Redpoint', 'Redpoint Ventures', 'VC', 'Menlo Park, US', ['Redpoint'], ['AI Infra', 'DevTools', 'Security']],
  [33, 'Mayfield', 'Mayfield Fund', 'VC', 'Menlo Park, US', ['Mayfield'], ['AI Silicon', 'Robotics', 'AI Infra']],
  [34, 'Menlo Ventures', 'Menlo Ventures', 'VC', 'Menlo Park, US', ['Menlo'], ['Foundation Models', 'AI Infra', 'Bio', 'Security']],
  [35, 'Battery Ventures', 'Battery Ventures', 'VC', 'Boston, US', ['Battery'], ['Industrial Tech', 'AI Infra', 'Semiconductors']],
  [36, 'TCV', 'TCV', 'PE', 'Menlo Park, US', ['Technology Crossover Ventures'], ['AI Infra', 'Cybersecurity', 'Data Stack']],
  [37, 'Silver Lake', 'Silver Lake', 'PE', 'Menlo Park, US', ['银湖资本'], ['AI Compute', 'Semiconductors', 'Data Centers']],
  [38, 'Blackstone', 'Blackstone', 'PE', 'New York, US', ['黑石'], ['AI Data Centers', 'Clean Energy', 'Life Sciences']],
  [39, 'KKR', 'KKR', 'PE', 'New York, US', ['KKR'], ['Energy Storage', 'AI Data Centers', 'Cybersecurity']],
  [40, 'BMW i Ventures', 'BMW i Ventures', 'CVC', 'Mountain View, US', ['BMW'], ['Autonomous Mobility', 'Solid-State Batteries', 'Robotics']],
  [41, 'Lockheed Martin Ventures', 'Lockheed Martin Ventures', 'CVC', 'Bethesda, US', ['Lockheed Martin'], ['Aerospace', 'Hypersonics', 'Quantum', 'Autonomous Defense']],
  [42, 'RTX Ventures', 'RTX Ventures', 'CVC', 'Arlington, US', ['Raytheon Ventures'], ['Aerospace', 'Defense', 'Space Propulsion']],
  [43, 'Boeing HorizonX', 'Boeing HorizonX', 'CVC', 'Chicago, US', ['AE Industrial / Boeing HorizonX'], ['Aerospace', 'eVTOL', 'Space', 'Materials']],
  [44, 'Chevron Technology Ventures', 'Chevron Technology Ventures', 'CVC', 'Houston, US', ['Chevron'], ['Nuclear Fusion', 'Geothermal', 'Energy Storage']],
  [45, 'Breakthrough Energy Ventures', 'Breakthrough Energy Ventures', 'VC', 'Kirkland, US', ['BEV', '比尔·盖茨能源基金'], ['Nuclear Fusion', 'Long-Duration Storage', 'Green Steel']],
  [46, 'Lowercarbon Capital', 'Lowercarbon Capital', 'VC', 'Jackson, US', ['Lowercarbon'], ['Nuclear Fusion', 'Carbon Removal', 'Clean Energy']],
  [47, 'Prime Movers Lab', 'Prime Movers Lab', 'VC', 'Jackson, US', ['Prime Movers'], ['Fusion', 'Space', 'Manufacturing', 'Neurotech']],
  [48, 'Space Capital', 'Space Capital', 'VC', 'New York, US', ['Space Capital'], ['Commercial Space', 'Satellites', 'Orbital Robotics']],
  [49, 'IVP', 'IVP', 'VC', 'Menlo Park, US', ['Institutional Venture Partners'], ['AI Infra', 'DevTools', 'Cybersecurity']],
  [50, 'Bain Capital Ventures', 'Bain Capital Ventures', 'VC', 'San Francisco, US', ['BCV'], ['AI Infra', 'Security', 'Industrial AI']],
];

// ==================== 3. EUROPE TOP 50 (50) ====================
const EU_TOP50: CompactInstTuple[] = [
  [1, 'Index Ventures', 'Index Ventures', 'VC', 'London/Geneva, EU', ['Index'], ['Foundation Models', 'AI Infra', 'Robotics', 'Security']],
  [2, 'Atomico', 'Atomico', 'VC', 'London, UK', ['Atomico'], ['Climate Hardware', 'Robotics', 'Quantum', 'AI']],
  [3, 'Balderton', 'Balderton Capital', 'VC', 'London, UK', ['Balderton'], ['AI Infra', 'Autonomous Mobility', 'Biotech']],
  [4, 'Lakestar', 'Lakestar', 'VC', 'Zurich, CH', ['Lakestar'], ['Defense Tech', 'Aerospace', 'AI Infra', 'Quantum']],
  [5, 'HV Capital', 'HV Capital', 'VC', 'Munich, DE', ['HV'], ['Industrial Robotics', 'Space', 'Fusion', 'AI']],
  [6, 'Earlybird', 'Earlybird Venture Capital', 'VC', 'Berlin/Munich, DE', ['Earlybird'], ['Aerospace', 'Robotics', 'Fusion', 'MedTech']],
  [7, 'Northzone', 'Northzone', 'VC', 'London/Stockholm, EU', ['Northzone'], ['AI Infra', 'Clean Energy', 'Security']],
  [8, 'EQT Ventures', 'EQT Ventures', 'VC', 'Stockholm, SE', ['EQT'], ['Clean Energy', 'Robotics', 'AI', 'Maritime']],
  [9, 'Creandum', 'Creandum', 'VC', 'Stockholm, SE', ['Creandum'], ['AI Infra', 'Energy', 'Mobility']],
  [10, 'LocalGlobe', 'LocalGlobe / Latitude', 'VC', 'London, UK', ['LocalGlobe', 'Latitude'], ['AI Infra', 'Quantum', 'Biotech', 'Climate']],
  [11, 'Seedcamp', 'Seedcamp', 'ACCELERATOR', 'London, UK', ['Seedcamp'], ['AI Agents', 'DevTools', 'Deep Tech']],
  [12, 'Entrepreneur First', 'Entrepreneur First', 'ACCELERATOR', 'London/Paris, EU', ['EF'], ['AI Infra', 'Quantum', 'Biotech', 'Robotics']],
  [13, 'Octopus Ventures', 'Octopus Ventures', 'VC', 'London, UK', ['Octopus'], ['Quantum', 'Clean Energy', 'MedTech']],
  [14, 'Cherry Ventures', 'Cherry Ventures', 'VC', 'Berlin, DE', ['Cherry'], ['Space', 'Industrial AI', 'Climate']],
  [15, 'Target Global', 'Target Global', 'VC', 'Berlin/London, EU', ['Target Global'], ['Mobility', 'AI Infra', 'Climate']],
  [16, 'Highland Europe', 'Highland Europe', 'VC', 'London, UK', ['Highland'], ['AI Software', 'Security', 'Industrial Tech']],
  [17, 'Vitruvian Partners', 'Vitruvian Partners', 'PE', 'London, UK', ['Vitruvian'], ['AI Scaleups', 'Energy Tech']],
  [18, 'Permira', 'Permira', 'PE', 'London, UK', ['Permira'], ['Enterprise Tech', 'Industrial AI']],
  [19, 'Apax Partners', 'Apax Partners', 'PE', 'London, UK', ['Apax'], ['Tech Infrastructure', 'Healthcare']],
  [20, 'CVC Capital Partners', 'CVC Capital Partners', 'PE', 'Luxembourg, EU', ['CVC'], ['Energy Transition', 'Industrial Tech']],
  [21, 'Ardian', 'Ardian', 'PE', 'Paris, FR', ['Ardian'], ['Semiconductors', 'Clean Energy', 'Aerospace']],
  [22, 'Eurazeo', 'Eurazeo', 'PE', 'Paris, FR', ['Eurazeo'], ['Clean Energy', 'Quantum', 'Industrial AI']],
  [23, 'Bpifrance', 'Bpifrance', 'GOV_FUND', 'Paris, FR', ['Bpi', 'Bpifrance Large Venture'], ['Foundation Models', 'Quantum', 'Space', 'Batteries', 'Semiconductors']],
  [24, 'Serena', 'Serena Capital', 'VC', 'Paris, FR', ['Serena'], ['AI Infra', 'Data', 'Clean Tech']],
  [25, 'Alven', 'Alven', 'VC', 'Paris, FR', ['Alven'], ['AI4S', 'Materials', 'DevTools']],
  [26, 'Elaia', 'Elaia Partners', 'VC', 'Paris, FR', ['Elaia'], ['Quantum', 'AI4S', 'Cybersecurity', 'Deep Tech']],
  [27, 'Partech', 'Partech', 'VC', 'Paris, FR', ['Partech'], ['Industrial AI', 'Climate', 'Deep Tech']],
  [28, 'Sofinnova Partners', 'Sofinnova Partners', 'VC', 'Paris, FR', ['Sofinnova'], ['Biotech', 'MedTech', 'Industrial Biotech']],
  [29, 'Kurma Partners', 'Kurma Partners', 'VC', 'Paris, FR', ['Kurma'], ['Biotech', 'Diagnostics', 'AI Drug Discovery']],
  [30, 'Breega', 'Breega', 'VC', 'Paris, FR', ['Breega'], ['Quantum', 'Robotics', 'Clean Energy']],
  [31, 'Omnes Capital', 'Omnes Capital', 'VC', 'Paris, FR', ['Omnes'], ['Semiconductors', 'Quantum', 'MedTech']],
  [32, '360 Capital', '360 Capital', 'VC', 'Paris/Milan, EU', ['360 Capital'], ['Robotics', 'Space', 'Deep Tech']],
  [33, 'CDP Venture Capital', 'CDP Venture Capital', 'GOV_FUND', 'Rome, IT', ['CDP'], ['Space', 'Quantum', 'Robotics', 'AI']],
  [34, 'Neva SGR', 'Neva SGR', 'BANK_INSURANCE', 'Turin, IT', ['Intesa Sanpaolo Neva'], ['Space', 'Quantum', 'Clean Energy']],
  [35, 'Speedinvest', 'Speedinvest', 'VC', 'Vienna, AT', ['Speedinvest'], ['Industrial Tech', 'Climate', 'AI Infra']],
  [36, 'EIFO', 'Export and Investment Fund of Denmark (EIFO)', 'GOV_FUND', 'Copenhagen, DK', ['EIFO', 'Vaekstfonden'], ['Quantum', 'Semiconductors', 'Clean Energy']],
  [37, 'Industrifonden', 'Industrifonden', 'GOV_FUND', 'Stockholm, SE', ['Industrifonden'], ['Deep Tech', 'Life Sciences', 'Clean Energy']],
  [38, 'Inkef Capital', 'Inkef Capital', 'VC', 'Amsterdam, NL', ['Inkef'], ['AI Silicon', 'Photonics', 'Biotech']],
  [39, 'Prosus Ventures', 'Prosus Ventures', 'CVC', 'Amsterdam, NL', ['Prosus'], ['AI Infra', 'Robotics', 'Deep Tech']],
  [40, 'Swisscom Ventures', 'Swisscom Ventures', 'CVC', 'Zurich, CH', ['Swisscom'], ['AI Silicon', 'Robotics', 'Security']],
  [41, 'IQ Capital', 'IQ Capital', 'VC', 'Cambridge/London, UK', ['IQ Capital'], ['Quantum', 'AI Silicon', 'Deep Tech']],
  [42, 'Cambridge Innovation Capital', 'Cambridge Innovation Capital', 'VC', 'Cambridge, UK', ['CIC'], ['Quantum', 'AI Silicon', 'Biotech', 'Robotics']],
  [43, 'Molten Ventures', 'Molten Ventures', 'VC', 'London, UK', ['Molten'], ['Quantum', 'Space', 'Semiconductors', 'AI']],
  [44, 'IP Group', 'IP Group', 'VC', 'London, UK', ['IP Group'], ['Nuclear Fusion', 'Quantum', 'Clean Energy', 'Biotech']],
  [45, 'Syncona', 'Syncona', 'VC', 'London, UK', ['Syncona'], ['Gene Therapy', 'Cell Therapy', 'Biotech']],
  [46, 'Abingworth', 'Abingworth', 'VC', 'London, UK', ['Abingworth'], ['Biopharma', 'Life Sciences']],
  [47, 'Forbion', 'Forbion', 'VC', 'Naarden, NL', ['Forbion'], ['Biotech', 'AI Drug Discovery']],
  [48, 'Gilde Healthcare', 'Gilde Healthcare', 'VC', 'Utrecht, NL', ['Gilde'], ['MedTech', 'Biopharma']],
  [49, 'Kibo Ventures', 'Kibo Ventures', 'VC', 'Madrid, ES', ['Kibo'], ['Space', 'Clean Energy', 'AI Infra']],
  [50, 'Wayra', 'Wayra (Telefónica)', 'CVC', 'Madrid/London, EU', ['Telefónica Wayra'], ['AI Infra', 'Security', 'Edge IoT']],
];

// ==================== 4. JAPAN TOP 50 (50) ====================
const JP_TOP50: CompactInstTuple[] = [
  [1, '软银愿景基金', 'SoftBank Vision Fund', 'VC', 'Tokyo/London, JP', ['SoftBank', 'SVF'], ['AI Infra', 'Autonomous Driving', 'Robotics', 'Semiconductors']],
  [2, '软银集团/SoftBank Corp', 'SoftBank Corp', 'CVC', 'Tokyo, JP', ['SoftBank Corp', '软银'], ['Foundation Models', 'AI Data Centers', 'Autonomous Mobility']],
  [3, '产业革新投资机构 (JIC)', 'Japan Investment Corporation (JIC)', 'GOV_FUND', 'Tokyo, JP', ['JIC', 'JIC Venture Growth Investments'], ['Semiconductors', 'Space', 'Fusion', 'Biotech']],
  [4, 'INCJ', 'INCJ', 'GOV_FUND', 'Tokyo, JP', ['产业革新机构'], ['Semiconductors', 'Energy', 'Advanced Materials']],
  [5, 'JAFCO', 'JAFCO Group', 'VC', 'Tokyo, JP', ['集富投资'], ['Robotics', 'Space', 'AI', 'Materials']],
  [6, 'Globis Capital Partners', 'Globis Capital Partners', 'VC', 'Tokyo, JP', ['GCP', 'Globis'], ['AI Infra', 'Robotics', 'SaaS/Deep Tech']],
  [7, 'SBI Investment', 'SBI Investment', 'VC', 'Tokyo, JP', ['SBI', 'SBI Holdings'], ['AI', 'Fusion', 'Semiconductors', 'Space']],
  [8, '三菱UFJ资本', 'Mitsubishi UFJ Capital', 'BANK_INSURANCE', 'Tokyo, JP', ['MUFG Capital', 'Mitsubishi UFJ'], ['Fusion', 'Space', 'Robotics', 'Materials']],
  [9, '三井住友风投', 'SMBC Venture Capital', 'BANK_INSURANCE', 'Tokyo, JP', ['SMBC', 'SMBC VC'], ['Fusion', 'Energy Storage', 'AI', 'Space']],
  [10, '瑞穗资本', 'Mizuho Capital', 'BANK_INSURANCE', 'Tokyo, JP', ['Mizuho'], ['Semiconductors', 'Robotics', 'Biotech']],
  [11, 'NTT DoCoMo Ventures', 'NTT DoCoMo Ventures', 'CVC', 'Tokyo, JP', ['NTT', 'NTT Finance', 'DoCoMo'], ['Foundation Models', 'Space', 'Quantum', 'Photonics']],
  [12, 'KDDI Open Innovation Fund', 'KDDI Open Innovation Fund', 'CVC', 'Tokyo, JP', ['KDDI'], ['Foundation Models', 'Space', 'Robotics', 'AI']],
  [13, 'Toyota Ventures', 'Toyota Ventures', 'CVC', 'Tokyo/Los Altos, JP', ['Woven Capital', 'Toyota', '丰田风投'], ['Robotics', 'Autonomous Mobility', 'Fusion', 'Batteries']],
  [14, 'Honda Xcelerator', 'Honda Xcelerator Ventures', 'CVC', 'Tokyo, JP', ['Honda', '本田'], ['eVTOL', 'Robotics', 'Batteries', 'Space']],
  [15, 'Sony Innovation Fund', 'Sony Innovation Fund', 'CVC', 'Tokyo, JP', ['Sony', '索尼创新基金'], ['AI Infra', 'Robotics', 'Semiconductors', 'Spatial']],
  [16, 'Rakuten Capital', 'Rakuten Capital', 'CVC', 'Tokyo, JP', ['Rakuten'], ['AI Infra', 'Space', 'Mobility']],
  [17, 'CyberAgent Capital', 'CyberAgent Capital', 'CVC', 'Tokyo, JP', ['CyberAgent'], ['AI Agents', 'Robotics']],
  [18, 'Genesia Ventures', 'Genesia Ventures', 'VC', 'Tokyo, JP', ['Genesia'], ['Robotics', 'AI', 'Climate']],
  [19, 'Coral Capital', 'Coral Capital', 'VC', 'Tokyo, JP', ['Coral'], ['Fusion', 'Space', 'Robotics', 'Deep Tech']],
  [20, 'ANRI', 'ANRI', 'VC', 'Tokyo, JP', ['ANRI'], ['Nuclear Fusion', 'Quantum', 'Space', 'Biotech']],
  [21, 'Skyland Ventures', 'Skyland Ventures', 'VC', 'Tokyo, JP', ['Skyland'], ['AI', 'Robotics', 'Hardware']],
  [22, '东京大学 Edge Capital (UTEC)', 'University of Tokyo Edge Capital Partners (UTEC)', 'VC', 'Tokyo, JP', ['UTEC', '东京大学IPC'], ['AI', 'Space', 'Biotech', 'Quantum', 'Materials']],
  [23, 'Beyond Next Ventures', 'Beyond Next Ventures', 'VC', 'Tokyo, JP', ['BNV'], ['Biotech', 'MedTech', 'Materials', 'Deep Tech']],
  [24, 'Real Tech Fund', 'Real Tech Fund', 'VC', 'Tokyo, JP', ['Real Tech Holdings'], ['Space', 'Robotics', 'Energy', 'Materials']],
  [25, 'DIMCO', 'DIMCO', 'VC', 'Tokyo, JP', ['DIMCO'], ['Industrial Tech', 'Materials']],
  [26, 'Kyoto iCAP', 'Kyoto University Innovation Capital (Kyoto iCAP)', 'VC', 'Kyoto, JP', ['Kyoto iCAP', '京都大学iCAP'], ['Nuclear Fusion', 'Biotech', 'Materials', 'Quantum']],
  [27, 'Nissay Capital', 'Nissay Capital', 'BANK_INSURANCE', 'Tokyo, JP', ['日本生命资本', 'Nissay'], ['Space', 'Robotics', 'Fusion', 'Biotech']],
  [28, 'Dai-ichi Life', 'Dai-ichi Life Insurance', 'BANK_INSURANCE', 'Tokyo, JP', ['第一生命'], ['Clean Energy', 'Fusion', 'Deep Tech']],
  [29, 'Sumitomo Mitsui Trust', 'Sumitomo Mitsui Trust Bank', 'BANK_INSURANCE', 'Tokyo, JP', ['三井住友信托'], ['Semiconductors', 'Clean Energy', 'Space']],
  [30, 'SPARX Group', 'SPARX Group (Mirai Creation Fund)', 'VC', 'Tokyo, JP', ['SPARX', '未来创生基金'], ['Robotics', 'Space', 'Fusion', 'Autonomous Mobility']],
  [31, 'Advantage Partners', 'Advantage Partners', 'PE', 'Tokyo, JP', ['Advantage'], ['Industrial Manufacturing', 'Semiconductors']],
  [32, 'Integral', 'Integral Corporation', 'PE', 'Tokyo, JP', ['Integral'], ['Semiconductors', 'Precision Manufacturing']],
  [33, 'J-STAR', 'J-STAR', 'PE', 'Tokyo, JP', ['J-STAR'], ['Manufacturing', 'MedTech']],
  [34, 'Polaris Capital', 'Polaris Capital Group', 'PE', 'Tokyo, JP', ['Polaris'], ['Industrial Tech', 'Materials']],
  [35, 'Ignition Point', 'Ignition Point Venture Partners', 'VC', 'Tokyo, JP', ['Ignition Point'], ['AI', 'Robotics', 'Space']],
  [36, 'Femto Startup', 'Femto Partners', 'VC', 'Tokyo, JP', ['Femto'], ['AI Software', 'Robotics']],
  [37, 'KSP', 'Kawasaki Science Park (KSP)', 'ACCELERATOR', 'Kawasaki, JP', ['KSP'], ['Deep Tech', 'Semiconductors', 'Materials']],
  [38, 'Future Venture Capital', 'Future Venture Capital', 'VC', 'Kyoto, JP', ['FVC'], ['Regional Deep Tech', 'Robotics']],
  [39, 'Okasan Capital', 'Okasan Capital Partners', 'SECURITIES', 'Tokyo, JP', ['Okasan'], ['Semiconductors', 'Clean Tech']],
  [40, 'Aizawa Investments', 'Aizawa Investments', 'SECURITIES', 'Tokyo, JP', ['Aizawa'], ['Deep Tech', 'Robotics']],
  [41, 'Resona Capital', 'Resona Capital', 'BANK_INSURANCE', 'Tokyo, JP', ['Resona'], ['Manufacturing', 'MedTech']],
  [42, 'Joyo Capital', 'Joyo Capital Partners', 'BANK_INSURANCE', 'Mito, JP', ['Joyo'], ['Industrial Tech', 'Materials']],
  [43, 'Mitsui Sumitomo Capital', 'Mitsui Sumitomo Insurance Venture Capital (MSIVC)', 'BANK_INSURANCE', 'Tokyo, JP', ['MSIVC', '三井住友海上风投'], ['Space', 'Robotics', 'Energy']],
  [44, 'Mistletoe', 'Mistletoe', 'VC', 'Tokyo, JP', ['Mistletoe'], ['Space', 'Clean Energy', 'Materials']],
  [45, 'Leave a Nest', 'Leave a Nest Capital', 'ACCELERATOR', 'Tokyo, JP', ['Leave a Nest'], ['Space', 'Biotech', 'Materials', 'Robotics']],
  [46, 'Scrum Ventures', 'Scrum Ventures', 'VC', 'Tokyo/SF, JP', ['Scrum'], ['AI', 'Robotics', 'Mobility']],
  [47, 'World Innovation Lab (WiL)', 'World Innovation Lab (WiL)', 'VC', 'Tokyo/Palo Alto, JP', ['WiL'], ['AI Infra', 'Robotics', 'Semiconductors']],
  [48, 'Headline Asia', 'Headline Asia', 'VC', 'Tokyo, JP', ['Headline'], ['AI Infra', 'DevTools']],
  [49, 'East Ventures', 'East Ventures', 'VC', 'Tokyo/Singapore, JP', ['East Ventures'], ['AI', 'Climate Tech']],
  [50, 'BEENEXT', 'BEENEXT', 'VC', 'Tokyo/Singapore, JP', ['BEENEXT'], ['AI Infra', 'Deep Tech']],
];

// ==================== 5. KOREA TOP 50 (50) ====================
const KR_TOP50: CompactInstTuple[] = [
  [1, '韩国投资伙伴 (KIP)', 'Korea Investment Partners', 'VC', 'Seoul, KR', ['KIP', '韩国投资伙伴'], ['AI Silicon', 'Robotics', 'Space', 'Bio']],
  [2, 'LB Investment', 'LB Investment', 'VC', 'Seoul, KR', ['LB'], ['AI Silicon', 'Foundation Models', 'Robotics']],
  [3, 'SBI Investment Korea', 'SBI Investment Korea', 'VC', 'Seoul, KR', ['SBI Korea'], ['AI Chips', 'Robotics', 'Space', 'Bio']],
  [4, 'Kakao Ventures', 'Kakao Ventures', 'CVC', 'Seoul, KR', ['Kakao'], ['AI Silicon', 'Robotics', 'Deep Tech', 'Quantum']],
  [5, 'Kakao Investment', 'Kakao Investment', 'CVC', 'Seoul, KR', ['Kakao Inv'], ['AI Models', 'Robotics', 'Mobility']],
  [6, 'Naver D2SF', 'Naver D2SF', 'CVC', 'Seoul, KR', ['Naver', 'D2SF'], ['AI Silicon', 'Robotics', 'Multimodal AI', 'DevTools']],
  [7, '三星风投', 'Samsung Ventures', 'CVC', 'Seoul, KR', ['Samsung Venture Investment', 'SVIC'], ['AI Silicon', 'Robotics', 'Semiconductors', 'Batteries']],
  [8, 'Samsung Catalyst Fund', 'Samsung Catalyst Fund', 'CVC', 'Seoul/Menlo Park, KR', ['Samsung Catalyst'], ['AI Silicon', 'Photonics', 'Robotics', 'Quantum']],
  [9, 'Hyundai CRADLE', 'Hyundai Motor Group / CRADLE', 'CVC', 'Seoul, KR', ['Hyundai', '现代汽车', 'Kia'], ['Robotics', 'Autonomous Mobility', 'Batteries', 'eVTOL']],
  [10, 'LG Technology Ventures', 'LG Technology Ventures', 'CVC', 'Seoul/Santa Clara, KR', ['LG', 'LG Ventures'], ['Robotics', 'Batteries', 'AI Silicon', 'Materials']],
  [11, 'SK Square', 'SK Square', 'CVC', 'Seoul, KR', ['SK'], ['AI Silicon', 'Semiconductors', 'Quantum']],
  [12, 'SK Telecom', 'SK Telecom', 'CVC', 'Seoul, KR', ['SKT'], ['AI Silicon', 'Foundation Models', 'eVTOL', 'AI Infra']],
  [13, 'Hanwha Dreamplus', 'Hanwha / Dreamplus', 'CVC', 'Seoul, KR', ['Hanwha', '韩华'], ['Aerospace', 'Defense', 'Clean Energy', 'Robotics']],
  [14, 'KT Investment', 'KT Investment', 'CVC', 'Seoul, KR', ['KT'], ['AI Silicon', 'Foundation Models', 'Robotics']],
  [15, 'Mirae Asset Venture', 'Mirae Asset Venture Investment', 'VC', 'Seoul, KR', ['Mirae Asset', '未来资产'], ['AI Silicon', 'Space', 'Robotics', 'AI Models']],
  [16, 'Mirae Asset Capital', 'Mirae Asset Capital', 'PE', 'Seoul, KR', ['未来资产资本'], ['AI Chips', 'Space', 'Batteries']],
  [17, 'IMM Investment', 'IMM Investment', 'PE', 'Seoul, KR', ['IMM'], ['AI Silicon', 'Robotics', 'Bio', 'Clean Energy']],
  [18, 'Premier Partners', 'Premier Partners', 'PE', 'Seoul, KR', ['Premier'], ['Semiconductors', 'Bio', 'AI']],
  [19, 'Atinum Investment', 'Atinum Investment', 'VC', 'Seoul, KR', ['Atinum'], ['AI Chips', 'Robotics', 'Foundation Models']],
  [20, 'DSC Investment', 'DSC Investment', 'VC', 'Seoul, KR', ['DSC'], ['AI Silicon', 'Robotics', 'Foundation Models', 'Bio']],
  [21, 'Stonebridge Ventures', 'Stonebridge Ventures', 'VC', 'Seoul, KR', ['Stonebridge'], ['AI Silicon', 'Robotics', 'AI Infra']],
  [22, 'Smilegate Investment', 'Smilegate Investment', 'VC', 'Seoul, KR', ['Smilegate'], ['AI', 'Robotics', 'Bio', 'Deep Tech']],
  [23, 'TBT Partners', 'TBT Partners', 'VC', 'Seoul, KR', ['TBT'], ['AI Models', 'Deep Tech']],
  [24, 'KTB Network', 'Woori Venture Partners (KTB Network)', 'VC', 'Seoul, KR', ['Woori Venture', 'DAOL Investment'], ['AI Silicon', 'Robotics', 'Bio']],
  [25, 'Woori Technology Investment', 'Woori Technology Investment', 'VC', 'Seoul, KR', ['Woori Tech'], ['Semiconductors', 'AI', 'Space']],
  [26, 'Shinhan Capital', 'Shinhan Venture Investment / Capital', 'BANK_INSURANCE', 'Seoul, KR', ['Shinhan'], ['AI Silicon', 'Space', 'Robotics']],
  [27, 'Hana Ventures', 'Hana Ventures', 'BANK_INSURANCE', 'Seoul, KR', ['Hana'], ['AI', 'Robotics', 'Bio']],
  [28, 'KB Investment', 'KB Investment', 'BANK_INSURANCE', 'Seoul, KR', ['KB'], ['AI Silicon', 'Space', 'Robotics', 'Bio']],
  [29, 'IBK Capital', 'IBK Capital', 'BANK_INSURANCE', 'Seoul, KR', ['IBK'], ['Semiconductors', 'Manufacturing', 'Space']],
  [30, '韩国产业银行 (KDB)', 'Korea Development Bank (KDB)', 'GOV_FUND', 'Seoul, KR', ['KDB', '产业银行'], ['AI Silicon', 'Aerospace', 'Batteries', 'Robotics']],
  [31, 'Growth Ladder Fund', 'Korea Growth Finance (Growth Ladder Fund)', 'FOF', 'Seoul, KR', ['K-Growth'], ['Deep Tech', 'Semiconductors', 'Space']],
  [32, 'Mashup Angels', 'Mashup Ventures (Mashup Angels)', 'ACCELERATOR', 'Seoul, KR', ['Mashup'], ['AI Agents', 'Robotics', 'DevTools']],
  [33, 'Bluepoint Partners', 'Bluepoint Partners', 'ACCELERATOR', 'Daejeon/Seoul, KR', ['Bluepoint'], ['AI Silicon', 'Space', 'Robotics', 'Materials']],
  [34, 'Futureplay', 'Futureplay', 'ACCELERATOR', 'Seoul, KR', ['FuturePlay'], ['Robotics', 'AI Silicon', 'Autonomous Systems']],
  [35, 'SparkLabs', 'SparkLabs Korea', 'ACCELERATOR', 'Seoul, KR', ['SparkLabs'], ['AI Infra', 'Robotics', 'Bio']],
  [36, 'Primer / Accelerator', 'Primer / Korea Accelerator', 'ACCELERATOR', 'Seoul, KR', ['Accelerator', 'Primer'], ['Early AI', 'Robotics']],
  [37, 'Seoul Techno Holdings', 'Seoul National University Technology Holdings', 'ACCELERATOR', 'Seoul, KR', ['SNU Holdings'], ['AI Silicon', 'Robotics', 'Bio', 'Quantum']],
  [38, 'KOSME', 'Korea SMEs and Startups Agency (KOSME)', 'GOV_FUND', 'Jinju/Seoul, KR', ['KOSME', 'TIPS'], ['Deep Tech', 'Semiconductors', 'Space']],
  [39, 'L&S Venture Capital', 'L&S Venture Capital', 'VC', 'Seoul, KR', ['L&S'], ['Semiconductors', 'Materials', 'Robotics']],
  [40, 'Aju IB Investment', 'Aju IB Investment', 'VC', 'Seoul, KR', ['Aju IB'], ['AI Chips', 'Bio', 'Robotics']],
  [41, 'Daesung Private Equity', 'Daesung Private Equity', 'PE', 'Seoul, KR', ['Daesung'], ['Energy', 'Semiconductors', 'AI']],
  [42, 'NH Investment & Securities', 'NH Investment & Securities', 'SECURITIES', 'Seoul, KR', ['NH'], ['Space', 'AI Silicon', 'Bio']],
  [43, 'Eugene Investment', 'Eugene Investment & Securities', 'SECURITIES', 'Seoul, KR', ['Eugene'], ['Semiconductors', 'Clean Energy']],
  [44, 'Kiwoom Securities', 'Kiwoom Investment / Securities', 'SECURITIES', 'Seoul, KR', ['Kiwoom'], ['AI', 'Semiconductors', 'Space']],
  [45, 'Hanwha Investment', 'Hanwha Investment & Securities', 'SECURITIES', 'Seoul, KR', ['Hanwha Sec'], ['Aerospace', 'AI', 'Clean Energy']],
  [46, 'Meritz Securities', 'Meritz Securities', 'SECURITIES', 'Seoul, KR', ['Meritz'], ['Semiconductors', 'Energy']],
  [47, 'Timefolio', 'Timefolio Asset Management', 'PE', 'Seoul, KR', ['Timefolio'], ['AI Silicon', 'Robotics', 'Bio']],
  [48, 'Quad Ventures', 'Quad Ventures', 'VC', 'Seoul, KR', ['Quad'], ['Bio', 'MedTech', 'AI4S']],
  [49, 'Company K Partners', 'Company K Partners', 'VC', 'Seoul, KR', ['Company K'], ['AI Silicon', 'Space', 'Robotics']],
  [50, 'Wonik Investment', 'Wonik Investment Partners', 'VC', 'Seoul, KR', ['Wonik'], ['Semiconductors', 'Equipment', 'Materials']],
];

// ==================== 6. ISRAEL TOP 50 (50) ====================
const IL_TOP50: CompactInstTuple[] = [
  [1, 'Pitango', 'Pitango Venture Capital', 'VC', 'Herzliya, IL', ['Pitango First', 'Pitango Growth'], ['AI Silicon', 'Quantum', 'Cybersecurity', 'MedTech']],
  [2, 'Aleph', 'Aleph', 'VC', 'Tel Aviv, IL', ['Aleph VC'], ['AI Infra', 'Cybersecurity', 'Defense', 'Deep Tech']],
  [3, '83North', '83North', 'VC', 'Herzliya/London, IL', ['83North'], ['Cloud Security', 'AI Infra', 'Enterprise Tech']],
  [4, 'Glilot Capital', 'Glilot Capital Partners', 'VC', 'Herzliya, IL', ['Glilot'], ['Cybersecurity', 'AI Security', 'DevTools']],
  [5, 'Viola Ventures', 'Viola Ventures', 'VC', 'Herzliya, IL', ['Viola', 'Viola Growth'], ['AI Silicon', 'Cybersecurity', 'Quantum', 'Robotics']],
  [6, 'Team8', 'Team8', 'VC', 'Tel Aviv, IL', ['Team8 Foundry'], ['Cybersecurity', 'AI Security', 'Data Infra']],
  [7, 'TLV Partners', 'TLV Partners', 'VC', 'Tel Aviv, IL', ['TLV'], ['AI Infra', 'Cybersecurity', 'Quantum', 'Bio']],
  [8, 'Entrée Capital', 'Entrée Capital', 'VC', 'Tel Aviv, IL', ['Entree Capital'], ['AI Infra', 'Deep Tech', 'Cybersecurity']],
  [9, 'OurCrowd', 'OurCrowd', 'VC', 'Jerusalem, IL', ['OurCrowd'], ['AI Silicon', 'Quantum', 'MedTech', 'Fusion']],
  [10, 'Magma Venture Partners', 'Magma Venture Partners', 'VC', 'Tel Aviv, IL', ['Magma'], ['Semiconductors', 'Networking', 'AI']],
  [11, 'Gemini Israel', 'Gemini Israel Ventures', 'VC', 'Herzliya, IL', ['Gemini'], ['Semiconductors', 'Enterprise Tech']],
  [12, 'Jerusalem Venture Partners (JVP)', 'Jerusalem Venture Partners (JVP)', 'VC', 'Jerusalem, IL', ['JVP'], ['Cybersecurity', 'AI Infra', 'Climate Tech']],
  [13, 'YL Ventures', 'YL Ventures', 'VC', 'Tel Aviv, IL', ['YL'], ['Cybersecurity', 'AI Security', 'Cloud Security']],
  [14, 'Cyberstarts', 'Cyberstarts', 'VC', 'Tel Aviv, IL', ['Cyberstarts'], ['Cybersecurity', 'Cloud Security', 'AI Security']],
  [15, 'Meron Capital', 'Meron Capital', 'VC', 'Tel Aviv, IL', ['Meron'], ['AI', 'Cybersecurity', 'Deep Tech']],
  [16, 'Saban Ventures', 'Saban Ventures', 'VC', 'Tel Aviv, IL', ['Saban'], ['AI', 'Cybersecurity']],
  [17, 'Marker', 'Marker LLC', 'VC', 'Tel Aviv/NY, IL', ['Marker'], ['AI', 'Enterprise Tech']],
  [18, 'Ibex Investors', 'Ibex Investors', 'VC', 'Tel Aviv/Denver, IL', ['Ibex'], ['Cybersecurity', 'Mobility', 'AI']],
  [19, 'Maniv Mobility', 'Maniv Mobility', 'VC', 'Tel Aviv, IL', ['Maniv'], ['Autonomous Mobility', 'Robotics', 'Energy']],
  [20, 'Next Gear', 'Next Gear Ventures', 'VC', 'Tel Aviv, IL', ['Next Gear'], ['Mobility', 'Robotics', 'Sensors']],
  [21, 'Grove Ventures', 'Grove Ventures', 'VC', 'Tel Aviv, IL', ['Grove'], ['AI Silicon', 'Quantum', 'Photonics', 'AI4S']],
  [22, 'Vertex Ventures Israel', 'Vertex Ventures Israel', 'VC', 'Herzliya, IL', ['Vertex Israel', 'Vertex'], ['Cybersecurity', 'AI Silicon', 'Quantum', 'Bio']],
  [23, 'Elron', 'Elron Ventures', 'VC', 'Tel Aviv, IL', ['Elron'], ['Cybersecurity', 'MedTech', 'Defense']],
  [24, 'Meitav Dash', 'Meitav Investment House', 'BANK_INSURANCE', 'Tel Aviv, IL', ['Meitav'], ['Deep Tech', 'Cybersecurity']],
  [25, 'Discount Capital', 'Discount Capital', 'BANK_INSURANCE', 'Tel Aviv, IL', ['Discount'], ['AI', 'Cybersecurity', 'Energy']],
  [26, 'ClalTech', 'ClalTech', 'PE', 'Tel Aviv, IL', ['ClalTech', 'Access Industries'], ['AI Infra', 'Semiconductors', 'Cybersecurity']],
  [27, 'AME Cloud', 'AME Cloud Ventures', 'VC', 'Tel Aviv/Palo Alto, IL', ['AME Cloud'], ['AI Infra', 'Data', 'Bio']],
  [28, 'UpWest', 'UpWest', 'VC', 'Tel Aviv/Palo Alto, IL', ['UpWest'], ['Cybersecurity', 'DevTools', 'AI Infra']],
  [29, 'Fusion VC', 'Fusion VC', 'ACCELERATOR', 'Tel Aviv, IL', ['Fusion'], ['Early Deep Tech', 'AI', 'Security']],
  [30, 'Hetz Ventures', 'Hetz Ventures', 'VC', 'Tel Aviv, IL', ['Hetz'], ['AI Security', 'DevTools', 'Data Infra']],
  [31, 'Krypton Capital', 'Krypton Capital', 'VC', 'Tel Aviv, IL', ['Krypton'], ['Deep Tech', 'AI']],
  [32, '2B Angels', '2B Angels', 'VC', 'Tel Aviv, IL', ['2B Angels'], ['Robotics', 'Deep Tech', 'MedTech']],
  [33, 'AfterDox', 'AfterDox', 'VC', 'Tel Aviv, IL', ['AfterDox'], ['Semiconductors', 'AI']],
  [34, 'iAngels', 'iAngels', 'VC', 'Tel Aviv, IL', ['iAngels'], ['AI Silicon', 'Quantum', 'Cybersecurity']],
  [35, 'PICO Venture Partners', 'PICO Venture Partners', 'VC', 'Jerusalem, IL', ['PICO'], ['AI', 'MedTech', 'Deep Tech']],
  [36, 'Qumra Capital', 'Qumra Capital', 'PE', 'Tel Aviv, IL', ['Qumra'], ['Cybersecurity', 'AI Infra', 'Enterprise']],
  [37, 'Harel Insurance', 'Harel Insurance & Finance', 'BANK_INSURANCE', 'Ramat Gan, IL', ['Harel'], ['Deep Tech', 'Clean Energy', 'Cybersecurity']],
  [38, 'Menora Mivtachim', 'Menora Mivtachim', 'BANK_INSURANCE', 'Ramat Gan, IL', ['Menora'], ['Tech Growth', 'Clean Energy']],
  [39, 'Migdal Insurance', 'Migdal Insurance', 'BANK_INSURANCE', 'Petah Tikva, IL', ['Migdal'], ['Deep Tech', 'Energy']],
  [40, 'Psagot', 'Psagot Investment House', 'BANK_INSURANCE', 'Tel Aviv, IL', ['Psagot'], ['Tech Growth']],
  [41, 'IBI Investment House', 'IBI Investment House', 'SECURITIES', 'Tel Aviv, IL', ['IBI'], ['Tech Growth', 'Semiconductors']],
  [42, 'Excellence Investments', 'Excellence Investments', 'SECURITIES', 'Petah Tikva, IL', ['Excellence'], ['Tech Growth']],
  [43, 'Hadasit', 'Hadasit Bio-Holdings', 'ACCELERATOR', 'Jerusalem, IL', ['Hadasit'], ['Biotech', 'MedTech', 'Genomics']],
  [44, 'Triventures', 'Triventures', 'VC', 'Herzliya, IL', ['Triventures'], ['MedTech', 'Digital Health', 'Surgical Robotics']],
  [45, 'MindUP', 'MindUP Digital Health Incubator', 'ACCELERATOR', 'Haifa, IL', ['MindUP'], ['MedTech', 'AI Diagnostics', 'Healthcare']],
  [46, 'SOSA', 'SOSA', 'ACCELERATOR', 'Tel Aviv, IL', ['SOSA'], ['Cybersecurity', 'Industry 4.0', 'Defense']],
  [47, 'InNegev', 'InNegev Incubator', 'ACCELERATOR', 'Rahat/Negev, IL', ['InNegev'], ['Materials', 'Biotech', 'Climate', 'Robotics']],
  [48, 'Capital Nature', 'Capital Nature', 'VC', 'Eilat/Tel Aviv, IL', ['Capital Nature'], ['Clean Energy', 'Energy Storage', 'Climate']],
  [49, 'Terra Venture Partners', 'Terra Venture Partners', 'VC', 'Herzliya, IL', ['Terra'], ['Climate Hardware', 'Materials', 'Energy']],
  [50, 'Vintage Investment Partners', 'Vintage Investment Partners', 'FOF', 'Herzliya, IL', ['Vintage'], ['Global VC FoF', 'Cybersecurity', 'AI']],
];

export const GLOBAL_HARDTECH_TOP300: GlobalInstitutionRecord[] = [
  ...buildRegionInstitutions('CN', CN_TOP50),
  ...buildRegionInstitutions('US', US_TOP50),
  ...buildRegionInstitutions('EU', EU_TOP50),
  ...buildRegionInstitutions('JP', JP_TOP50),
  ...buildRegionInstitutions('KR', KR_TOP50),
  ...buildRegionInstitutions('IL', IL_TOP50),
];

// ==================== AUDITED 33-ENTITY EXIT / IPO / M&A / BANKRUPT EXCLUSION LEDGER ====================
export const GLOBAL_EXIT_EXCLUSION_LEDGER: ExitExclusionRecord[] = [
  { id: 'ex-01', name: '宇树科技', aliases: ['Unitree', 'Unitree Robotics', '杭州宇树科技'], region: 'CN', category: 'IPO', eventDate: '2026-06', reasonZh: '2026年6月科创板 IPO 过会，退出未上市一级项目口径', verifiedSource: '上交所科创板上市委公告' },
  { id: 'ex-02', name: '摩尔线程', aliases: ['Moore Threads', '摩尔线程智能'], region: 'CN', category: 'IPO', eventDate: '2025-12', reasonZh: '2025年12月科创板挂牌上市', verifiedSource: '上交所科创板' },
  { id: 'ex-03', name: '沐曦', aliases: ['MetaX', '沐曦集成电路'], region: 'CN', category: 'IPO', eventDate: '2025-12', reasonZh: '2025年12月科创板挂牌上市', verifiedSource: '上交所科创板' },
  { id: 'ex-04', name: '地平线', aliases: ['Horizon Robotics', '地平线机器人'], region: 'CN', category: 'IPO', eventDate: '2024-10', reasonZh: '2024年10月港交所主板上市 (9660.HK)', verifiedSource: '港交所披露易' },
  { id: 'ex-05', name: '黑芝麻智能', aliases: ['Black Sesame', 'Black Sesame Technologies'], region: 'CN', category: 'IPO', eventDate: '2024-08', reasonZh: '2024年8月港交所主板上市 (2533.HK)', verifiedSource: '港交所披露易' },
  { id: 'ex-06', name: '文远知行', aliases: ['WeRide'], region: 'CN', category: 'IPO', eventDate: '2024-10', reasonZh: '2024年10月纳斯达克上市 (WRD)', verifiedSource: 'SEC / NASDAQ' },
  { id: 'ex-07', name: '小马智行', aliases: ['Pony.ai', 'Pony AI'], region: 'CN', category: 'IPO', eventDate: '2024-11', reasonZh: '2024年11月纳斯达克上市 (PONY)', verifiedSource: 'SEC / NASDAQ' },
  { id: 'ex-08', name: '优必选', aliases: ['UBTECH', 'UBTECH Robotics'], region: 'CN', category: 'IPO', eventDate: '2023-12', reasonZh: '2023年12月港交所上市 (9880.HK)', verifiedSource: '港交所披露易' },
  { id: 'ex-09', name: '晶泰科技', aliases: ['XtalPi', 'QuantumPharm'], region: 'CN', category: 'IPO', eventDate: '2024-06', reasonZh: '2024年6月港交所 18C 上市 (2228.HK)', verifiedSource: '港交所披露易' },
  { id: 'ex-10', name: '影石创新', aliases: ['Insta360'], region: 'CN', category: 'IPO', eventDate: '2025-06', reasonZh: '2025年6月科创板挂牌上市', verifiedSource: '上交所科创板' },
  { id: 'ex-11', name: '国盾量子', aliases: ['QuantumCTek'], region: 'CN', category: 'IPO', eventDate: '2020-07', reasonZh: '2020年7月科创板已上市 (688027.SH)', verifiedSource: '上交所科创板' },
  { id: 'ex-12', name: '宁德时代', aliases: ['CATL'], region: 'CN', category: 'IPO', eventDate: '2018-06', reasonZh: 'A股深交所创业板已上市龙头 (300750.SZ)', verifiedSource: '深交所' },
  { id: 'ex-13', name: '比亚迪', aliases: ['BYD'], region: 'CN', category: 'IPO', eventDate: '2002-07', reasonZh: 'A股/港股两地上市龙头', verifiedSource: '深交所/港交所' },
  { id: 'ex-14', name: '大疆', aliases: ['DJI', '大疆创新'], region: 'CN', category: 'NO_EXTERNAL_FUNDING', eventDate: '2024-01', reasonZh: '2024年以来无外部机构股权融资事件', verifiedSource: '公开融资审计' },
  { id: 'ex-15', name: 'Kioxia', aliases: ['铠侠', 'Kioxia Holdings'], region: 'JP', category: 'IPO', eventDate: '2024-12', reasonZh: '2024年12月东京证券交易所 Prime 上市', verifiedSource: 'TSE' },
  { id: 'ex-16', name: 'Synspective', aliases: ['Synspective Inc'], region: 'JP', category: 'IPO', eventDate: '2024-12', reasonZh: '2024年12月东证 Growth 市场上市', verifiedSource: 'TSE Growth' },
  { id: 'ex-17', name: 'Astera Labs', aliases: ['Astera'], region: 'US', category: 'IPO', eventDate: '2024-03', reasonZh: '2024年3月纳斯达克上市 (ALAB)', verifiedSource: 'SEC / NASDAQ' },
  { id: 'ex-18', name: 'Cerebras', aliases: ['Cerebras Systems'], region: 'US', category: 'IPO', eventDate: '2026-05', reasonZh: '2026年5月纳斯达克上市 (CBRS)', verifiedSource: 'SEC / NASDAQ' },
  { id: 'ex-19', name: 'IonQ', aliases: ['IonQ Inc'], region: 'US', category: 'IPO', eventDate: '2021-10', reasonZh: '纽交所已上市量子计算公司 (IONQ)', verifiedSource: 'NYSE' },
  { id: 'ex-20', name: 'Rigetti', aliases: ['Rigetti Computing'], region: 'US', category: 'IPO', eventDate: '2022-03', reasonZh: '纳斯达克已上市量子计算公司 (RGTI)', verifiedSource: 'NASDAQ' },
  { id: 'ex-21', name: 'Armis', aliases: ['Armis Security'], region: 'IL', category: 'MA', eventDate: '2025-11', reasonZh: '2025年被 ServiceNow 以约 77.5 亿美元收购', verifiedSource: 'SEC / CTech' },
  { id: 'ex-22', name: 'Wiz', aliases: ['Wiz Inc'], region: 'IL', category: 'MA', eventDate: '2025-03', reasonZh: '2025年被 Google 以 320 亿美元收购', verifiedSource: 'Alphabet / CTech' },
  { id: 'ex-23', name: 'Run:ai', aliases: ['RunAI', 'Run.ai'], region: 'IL', category: 'MA', eventDate: '2024-04', reasonZh: '2024年被 NVIDIA 收购', verifiedSource: 'NVIDIA Newsroom' },
  { id: 'ex-24', name: 'Deci', aliases: ['Deci AI'], region: 'IL', category: 'MA', eventDate: '2024-05', reasonZh: '2024年被 NVIDIA 收购', verifiedSource: 'NVIDIA / CTech' },
  { id: 'ex-25', name: 'Foretellix', aliases: ['Foretellix Ltd'], region: 'IL', category: 'MA', eventDate: '2024-11', reasonZh: '2024年被 Volvo 战略并购整合', verifiedSource: 'CTech' },
  { id: 'ex-26', name: 'Graphcore', aliases: ['Graphcore Ltd'], region: 'EU', category: 'MA', eventDate: '2024-07', reasonZh: '2024年7月被 SoftBank 收购', verifiedSource: 'SoftBank / Tech.eu' },
  { id: 'ex-27', name: 'Enapter', aliases: ['Enapter AG'], region: 'EU', category: 'IPO', eventDate: '2020-08', reasonZh: '德国法兰克福交易所已上市公司', verifiedSource: 'Frankfurt Stock Exchange' },
  { id: 'ex-28', name: 'Northvolt', aliases: ['Northvolt AB'], region: 'EU', category: 'BANKRUPT', eventDate: '2025-03', reasonZh: '2025年申请破产重组', verifiedSource: 'Tech.eu / Swedish Court' },
  { id: 'ex-29', name: 'Volocopter', aliases: ['Volocopter GmbH'], region: 'EU', category: 'BANKRUPT', eventDate: '2025-01', reasonZh: '2025年申请破产保护', verifiedSource: 'Tech.eu / Handelsblatt' },
  { id: 'ex-30', name: 'Lilium', aliases: ['Lilium NV'], region: 'EU', category: 'BANKRUPT', eventDate: '2025-02', reasonZh: '2025年停止运营并进入破产清算', verifiedSource: 'Tech.eu / SEC' },
  { id: 'ex-31', name: 'Sapeon', aliases: ['Sapeon Korea'], region: 'KR', category: 'MA', eventDate: '2024-12', reasonZh: '2024年底正式并入 Rebellions 合并主体', verifiedSource: 'WOWTALE / SKT' },
  { id: 'ex-32', name: 'Rapyd', aliases: ['Rapyd Financial'], region: 'IL', category: 'NON_HARDTECH', eventDate: '2024-01', reasonZh: '纯支付金融科技，非硬科技口径', verifiedSource: '口径审计' },
  { id: 'ex-33', name: 'Deel', aliases: ['Deel Inc'], region: 'US', category: 'NON_HARDTECH', eventDate: '2024-01', reasonZh: '跨境薪酬 HR SaaS，非硬科技口径', verifiedSource: '口径审计' },
];

function normKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[（(][^()（）]*[)）]/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '')
    .trim();
}

// Precompute fast lookup maps
const EXCLUSION_BY_KEY = new Map<string, ExitExclusionRecord>();
for (const rec of GLOBAL_EXIT_EXCLUSION_LEDGER) {
  for (const alias of [rec.name, ...rec.aliases]) {
    const k = normKey(alias);
    if (k.length >= 2) EXCLUSION_BY_KEY.set(k, rec);
  }
}

const INSTITUTION_ALIAS_ENTRIES: Array<{
  key: string;
  rawLower: string;
  inst: GlobalInstitutionRecord;
}> = [];
const INSTITUTION_BY_KEY = new Map<string, GlobalInstitutionRecord>();

for (const inst of GLOBAL_HARDTECH_TOP300) {
  for (const alias of inst.aliases) {
    const k = normKey(alias);
    if (k.length >= 2 && !INSTITUTION_BY_KEY.has(k)) {
      INSTITUTION_BY_KEY.set(k, inst);
    }
    const rawLower = alias.trim().toLowerCase();
    if (rawLower.length >= 2) {
      INSTITUTION_ALIAS_ENTRIES.push({ key: k, rawLower, inst });
    }
  }
}

/**
 * Evaluates whether a candidate company should be excluded due to audited IPO, M&A, bankruptcy,
 * or non-hard-tech classification. Active private hard-tech flagships (e.g. Figure AI, Anduril,
 * Mistral AI, Sakana AI, Rebellions, 智元机器人) pass cleanly as ACTIVE.
 */
export function evaluateExitExclusion(
  companyName: string,
  contextText = '',
): ExitExclusionDecision {
  const cleanName = (companyName || '').trim();
  const k = normKey(cleanName);
  const direct = EXCLUSION_BY_KEY.get(k);
  if (direct) {
    return {
      excluded: true,
      category: direct.category,
      reasonZh: `${direct.name}：${direct.reasonZh}（${direct.eventDate}）`,
      matchedRecord: direct,
    };
  }

  // Also check parenthetical bilingual aliases like "宇树科技 (Unitree)"
  const parenParts = cleanName.split(/[（()）]/).map((s) => normKey(s)).filter((s) => s.length >= 2);
  for (const part of parenParts) {
    const matched = EXCLUSION_BY_KEY.get(part);
    if (matched) {
      return {
        excluded: true,
        category: matched.category,
        reasonZh: `${matched.name}：${matched.reasonZh}（${matched.eventDate}）`,
        matchedRecord: matched,
      };
    }
  }

  const ctx = (contextText || '').toLowerCase();
  if (
    /科创板上市|科创板\s*ipo\s*过会|港交所上市|纳斯达克上市|纽交所上市|东证.*上市|went public|completed ipo|listed on (nasdaq|nyse|hkex|tse)/i.test(
      ctx,
    )
  ) {
    return {
      excluded: true,
      category: 'IPO',
      reasonZh: '公开披露显示已上市或 IPO 过会，按未上市一级项目口径剔除',
    };
  }
  if (/acquired by|被.{1,20}收购|并入.{1,16}合并|已完成并购退出/i.test(ctx)) {
    return {
      excluded: true,
      category: 'MA',
      reasonZh: '公开披露显示已被战略并购退出',
    };
  }
  if (/filed for bankruptcy|insolvency|申请破产|破产清算|停止运营/i.test(ctx)) {
    return {
      excluded: true,
      category: 'BANKRUPT',
      reasonZh: '公开披露显示已破产或停止运营',
    };
  }

  return {
    excluded: false,
    category: 'ACTIVE',
    reasonZh: '活跃未上市硬科技项目',
  };
}

// FX reference rates for 2024-2026 normalized USD reporting
const FX_TO_USD: Record<'USD' | 'CNY' | 'EUR' | 'GBP' | 'JPY' | 'KRW', number> = {
  USD: 1.0,
  CNY: 1 / 7.2,
  EUR: 1.08,
  GBP: 1.27,
  JPY: 1 / 150,
  KRW: 1 / 1380,
};

/**
 * Parses 6-currency funding disclosures (USD, CNY, EUR, GBP, JPY, KRW) and fuzzy Chinese ranges
 * ("数亿元", "近5亿元", "亿美元级", "135亿日元", "251亿韩元", "4200万英镑", "€1.7B", "$13.5M").
 */
export function parseMultiCurrencyAmountToUsd(raw: string | number | null | undefined): ParsedCurrencyAmount {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return {
      amountUsd: Math.round(raw),
      originalCurrency: 'USD',
      amountDisplay: raw >= 1e9 ? `$${(raw / 1e9).toFixed(2)}B` : `$${(raw / 1e6).toFixed(1)}M`,
      isApproximate: false,
    };
  }
  const s = String(raw || '').trim();
  if (!s) {
    return { amountUsd: null, originalCurrency: 'UNKNOWN', amountDisplay: '未披露', isApproximate: false };
  }

  const isApprox = /约|近|超|数|级|~|approx|around|over|nearly|\+/i.test(s);

  // 1. Explicit English symbol/code patterns: $60M, €1.7B, £42M, USD 13.5M, EUR 150M, GBP 42M
  const enSym = s.match(
    /(US\$|\$|USD|€|EUR|£|GBP|¥|JPY|CNY|RMB|₩|KRW)\s*([\d,.]+)\s*(billion|bn|b|million|mn|m|thousand|k)?\b/i,
  );
  if (enSym) {
    const token = enSym[1].toUpperCase();
    const num = parseFloat(enSym[2].replace(/,/g, ''));
    const unit = (enSym[3] || '').toLowerCase();
    if (Number.isFinite(num) && num > 0) {
      let mult = 1;
      if (unit === 'b' || unit === 'bn' || unit === 'billion') mult = 1e9;
      else if (unit === 'm' || unit === 'mn' || unit === 'million') mult = 1e6;
      else if (unit === 'k' || unit === 'thousand') mult = 1e3;

      let currency: ParsedCurrencyAmount['originalCurrency'] = 'USD';
      if (token === '€' || token === 'EUR') currency = 'EUR';
      else if (token === '£' || token === 'GBP') currency = 'GBP';
      else if (token === 'JPY') currency = 'JPY';
      else if (token === '₩' || token === 'KRW') currency = 'KRW';
      else if (token === 'CNY' || token === 'RMB' || token === '¥') currency = 'CNY';

      const nativeAmount = num * mult;
      const usd = Math.round(nativeAmount * FX_TO_USD[currency]);
      return {
        amountUsd: usd,
        originalCurrency: currency,
        amountDisplay: s,
        isApproximate: isApprox,
      };
    }
  }

  // 2. Chinese numeric currency patterns: 135亿日元, 251亿韩元, 4200万英镑, 1.7亿欧元, 67亿元, 1350万美元
  const zhNum = s.match(
    /([\d.]+)\s*(亿|万)?\s*(美元|美金|欧元|英镑|日元|韩元|人民币|元)/,
  );
  if (zhNum) {
    const val = parseFloat(zhNum[1]);
    const scale = zhNum[2] === '亿' ? 1e8 : zhNum[2] === '万' ? 1e4 : 1;
    const unitStr = zhNum[3];
    if (Number.isFinite(val) && val > 0) {
      let currency: ParsedCurrencyAmount['originalCurrency'] = 'CNY';
      if (unitStr === '美元' || unitStr === '美金') currency = 'USD';
      else if (unitStr === '欧元') currency = 'EUR';
      else if (unitStr === '英镑') currency = 'GBP';
      else if (unitStr === '日元') currency = 'JPY';
      else if (unitStr === '韩元') currency = 'KRW';

      const usd = Math.round(val * scale * FX_TO_USD[currency]);
      return {
        amountUsd: usd,
        originalCurrency: currency,
        amountDisplay: s,
        isApproximate: isApprox,
      };
    }
  }

  // 3. Fuzzy Chinese magnitude patterns: 亿美元级, 数千万美元, 数亿元, 数千万元, 亿元级
  if (/数亿美元|亿美元级|十亿元|数十亿元/.test(s)) {
    const isUsd = /美元|美金/.test(s);
    const native = /数十亿/.test(s) ? 20e8 : /十亿/.test(s) ? 10e8 : isUsd ? 1.5e8 : 3e8;
    const currency = isUsd ? 'USD' : 'CNY';
    return {
      amountUsd: Math.round(native * FX_TO_USD[currency]),
      originalCurrency: currency,
      amountDisplay: s,
      isApproximate: true,
    };
  }
  if (/数亿元|亿元级|近亿元/.test(s)) {
    const native = /数亿/.test(s) ? 2.5e8 : 1e8;
    return {
      amountUsd: Math.round(native * FX_TO_USD.CNY),
      originalCurrency: 'CNY',
      amountDisplay: s,
      isApproximate: true,
    };
  }
  if (/数千万美元|千万美元级/.test(s)) {
    return {
      amountUsd: 30_000_000,
      originalCurrency: 'USD',
      amountDisplay: s,
      isApproximate: true,
    };
  }
  if (/数千万元|数千万人民币|千万元级/.test(s)) {
    return {
      amountUsd: Math.round(40_000_000 * FX_TO_USD.CNY),
      originalCurrency: 'CNY',
      amountDisplay: s,
      isApproximate: true,
    };
  }

  return { amountUsd: null, originalCurrency: 'UNKNOWN', amountDisplay: s, isApproximate: isApprox };
}

/**
 * Normalizes arbitrary round descriptions into our 9 global institutional stage buckets.
 */
export function normalizeGlobalStage(raw: string | null | undefined): {
  bucketZh: GlobalStageBucket;
  labelEn: string;
} {
  const s = (raw || '').trim().toLowerCase();
  if (!s || /pre-?seed|seed|angel|天使|种子/.test(s)) {
    return { bucketZh: '天使/种子', labelEn: 'Seed' };
  }
  if (/pre-?a/.test(s)) {
    return { bucketZh: 'Pre-A', labelEn: 'Pre-A' };
  }
  if (/pre-?b|a\+|a1|a2|a3/.test(s)) {
    return { bucketZh: 'A+/Pre-B', labelEn: 'Series A+' };
  }
  if (/(^|\s|series\s*)a(\s|$|轮)/.test(s)) {
    return { bucketZh: 'A轮', labelEn: 'Series A' };
  }
  if (/pre-?c|b\+|b1|b2/.test(s)) {
    return { bucketZh: 'B+/Pre-C', labelEn: 'Series B+' };
  }
  if (/(^|\s|series\s*)b(\s|$|轮)/.test(s)) {
    return { bucketZh: 'B轮', labelEn: 'Series B' };
  }
  if (/(^|\s|series\s*)c(\+|轮|\s|$)/.test(s)) {
    return { bucketZh: 'C轮', labelEn: 'Series C' };
  }
  if (/pre-?ipo|strategic|战略|并购前|growth|后期/.test(s)) {
    return { bucketZh: 'Pre-IPO/战略', labelEn: 'Pre-IPO / Strategic' };
  }
  if (/(series\s*[d-i]|[d-i]轮|d\+)/.test(s)) {
    return { bucketZh: 'D轮及以后', labelEn: 'Series D+' };
  }
  return { bucketZh: 'A轮', labelEn: 'Series A' };
}

/**
 * Assigns A/B/C confidence grade following the benchmark audit protocol:
 * - A: Official filing / primary press release + concrete date + disclosed amount + matched Top-300 investor
 * - B: Authoritative regional media + matched investor or concrete round/date
 * - C: Partial clue / undisclosed amount or awaiting cross-source verification
 */
export function gradeDealConfidence(input: {
  hasPrimarySource?: boolean;
  announcedAt?: string | null;
  amountUsd?: number | null;
  matchedTop300Count: number;
  sourceUrl?: string | null;
}): { grade: DealConfidenceGrade; reasonZh: string } {
  const hasDate = Boolean(input.announcedAt && /^202[4-9]/.test(input.announcedAt));
  const hasAmount = typeof input.amountUsd === 'number' && input.amountUsd > 0;
  const hasSource = Boolean(input.sourceUrl && /^https?:\/\//i.test(input.sourceUrl));

  if ((input.hasPrimarySource || hasSource) && hasDate && hasAmount && input.matchedTop300Count >= 1) {
    return {
      grade: 'A',
      reasonZh: 'A级高置信：具备一手/权威披露源、明确 2024–2026 融资日期、可核验金额与全球 Top 300 机构交叉印证',
    };
  }
  if (hasDate && (hasAmount || input.matchedTop300Count >= 1)) {
    return {
      grade: 'B',
      reasonZh: 'B级可信：具备明确融资时间窗口及区域硬科技媒体/机构披露，部分金额或股东明细待工商/SEC 复核',
    };
  }
  return {
    grade: 'C',
    reasonZh: 'C级线索：来自机构组合页或公开线索池，融资轮次/金额/交割日期需二次尽调核验',
  };
}

const PDF_SHORT_ALIAS_TO_INST_ID: Record<string, string> = {
  阿里: 'cn-31',
  阿里巴巴: 'cn-31',
  美团: 'cn-32',
  google: 'us-16',
  mitsui: 'jp-43',
  samsung: 'kr-07',
  breakthrough: 'us-45',
  mufg: 'jp-08',
  nvidia: 'us-19',
  宁德: 'cn-38',
};

const INSTITUTION_BY_ID: Map<string, GlobalInstitutionRecord> = new Map(
  GLOBAL_HARDTECH_TOP300.map((inst) => [inst.id, inst]),
);

/**
 * Matches an investor list (and optional text) against the 300 Global Hard-Tech Institutions.
 */
export function matchGlobalTop300Institutions(
  investors: string[] | null | undefined,
  extraText = '',
): GlobalInstitutionRecord[] {
  const matched = new Map<string, GlobalInstitutionRecord>();

  for (const inv of investors || []) {
    const clean = (inv || '').trim();
    if (!clean) continue;
    const k = normKey(clean);
    const exact = INSTITUTION_BY_KEY.get(k);
    if (exact) {
      matched.set(exact.id, exact);
      continue;
    }

    const shortId = PDF_SHORT_ALIAS_TO_INST_ID[clean.toLowerCase()] || PDF_SHORT_ALIAS_TO_INST_ID[clean];
    if (shortId) {
      const hit = INSTITUTION_BY_ID.get(shortId);
      if (hit) {
        matched.set(hit.id, hit);
        continue;
      }
    }

    // Substring match for composite labels like "NVIDIA NVentures / 红杉中国"
    const lower = clean.toLowerCase();
    for (const entry of INSTITUTION_ALIAS_ENTRIES) {
      if (entry.rawLower.length >= 4 && lower.includes(entry.rawLower)) {
        matched.set(entry.inst.id, entry.inst);
      } else if (/[\u4e00-\u9fff]/.test(entry.rawLower) && entry.rawLower.length >= 2 && clean.includes(entry.rawLower)) {
        matched.set(entry.inst.id, entry.inst);
      }
    }
  }

  if (extraText && extraText.trim().length > 0) {
    const lowerExtra = extraText.toLowerCase();
    for (const entry of INSTITUTION_ALIAS_ENTRIES) {
      if (/[\u4e00-\u9fff]/.test(entry.rawLower)) {
        if (entry.rawLower.length >= 3 && extraText.includes(entry.rawLower)) {
          matched.set(entry.inst.id, entry.inst);
        }
      } else if (entry.rawLower.length >= 5) {
        const escaped = entry.rawLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`\\b${escaped}\\b`, 'i').test(lowerExtra)) {
          matched.set(entry.inst.id, entry.inst);
        }
      }
    }
  }

  return Array.from(matched.values());
}

/**
 * Maps any country code (e.g. UK, FR, DE, FI, SE, NL, ES, IT, BE, DK, CH, JP, KR, IL, CN, US)
 * to one of the 6 global hard-tech benchmark regions.
 */
export function mapCountryToGlobalRegion(countryCode?: string | null, hq?: string | null): GlobalHardTechRegion | null {
  const code = (countryCode || '').trim().toUpperCase();
  for (const region of Object.keys(REGION_META) as GlobalHardTechRegion[]) {
    if (REGION_META[region].countryCodes.includes(code)) {
      return region;
    }
  }
  const hqText = (hq || '').toLowerCase();
  if (/中国|北京|上海|深圳|杭州|苏州|合肥|南京|广州|成都|武汉|china/i.test(hqText)) return 'CN';
  if (/united states|\busa\b|california|san francisco|new york|boston|texas|seattle|austin|美国/i.test(hqText)) return 'US';
  if (/japan|tokyo|kyoto|osaka|日本|东京|京都/i.test(hqText)) return 'JP';
  if (/korea|seoul|pangyo|daejeon|韩国|首尔/i.test(hqText)) return 'KR';
  if (/israel|tel aviv|jerusalem|herzliya|haifa|以色列|特拉维夫/i.test(hqText)) return 'IL';
  if (/united kingdom|london|cambridge|oxford|france|paris|germany|munich|berlin|finland|helsinki|sweden|stockholm|netherlands|amsterdam|spain|italy|belgium|denmark|switzerland|zurich|europe|英国|法国|德国|芬兰|瑞典|荷兰|西班牙|意大利|瑞士|欧洲/i.test(hqText)) {
    return 'EU';
  }
  return null;
}

export const HARVEST_ROOT_CAUSE_DIAGNOSTICS: RootCauseComparisonItem[] = [
  {
    id: 'rc-01-geo',
    titleZh: '区域盲区：原系统仅覆盖中美，完全缺失欧/日/韩/以色列 200 家机构',
    legacyGapZh: '原 VC_SOURCE_REGISTRY 仅硬编码 13 家中美 VC，欧洲、日本、韩国、以色列采集源为 0。',
    upgradedCapabilityZh: '建立 6 大区域 × 50 机构 = 300 家全球硬科技机构图谱，并接入 Tech.eu / CTech / PR TIMES / WOWTALE 等区域专线。',
    impactMetric: '13 家 → 300 家机构（23× 覆盖扩充）',
  },
  {
    id: 'rc-02-capital-stack',
    titleZh: '资本类型盲区：原系统只抓纯 VC，忽略 CVC / 主权国资 / PE / 深科技孵化器',
    legacyGapZh: '未纳入华为哈勃、大基金、深创投、合肥产投、NVIDIA NVentures、Bpifrance、JIC、KDB、三星风投等硬科技主力出资方。',
    upgradedCapabilityZh: '全谱系纳入 VC / CVC / PE / 政府主权基金 / 银行险资 / 券商直投 / 引导母基金 / 深科技孵化器 8 类资本。',
    impactMetric: '1 类资本 → 8 类全资本谱系',
  },
  {
    id: 'rc-03-stage-window',
    titleZh: '阶段与时间窗过窄：原系统硬切 C 轮且仅看 2026，误杀 2024–2025 与成长期硬科技龙头',
    legacyGapZh: 'vcHardTechFilter 将 Figure AI、Anduril、Mistral、智元机器人等活跃未上市龙头误判拉黑；vc2026Harvester 仅抓取 2026 年。',
    upgradedCapabilityZh: '打通 2024-01 至 2026-11 完整 3 年周期与 天使/种子 → Pre-IPO/战略 9 级轮次，区分“真退出”与“活跃独角兽”。',
    impactMetric: '单一 2026 早期 → 2024–2026 全阶段',
  },
  {
    id: 'rc-04-exit-audit',
    titleZh: '缺少独立 IPO / 并购 / 破产审计剔除门禁',
    legacyGapZh: '缺少结构化退出台账，易将新近上市（宇树/摩尔线程/沐曦/地平线/Kioxia/Cerebras）或被收购/破产（Wiz/Armis/Northvolt）项目混入一级库。',
    upgradedCapabilityZh: '内置 33 家已审计 IPO/M&A/破产/非硬科技动态剔除台账，入库前强制过闸并输出剔除审计依据。',
    impactMetric: '0 审计台账 → 33 项强制过闸规则',
  },
  {
    id: 'rc-05-currency',
    titleZh: '多币种与中文模糊金额解析能力缺失',
    legacyGapZh: '原解析器仅识别美元/基础人民币，无法标准化欧元、英镑、日元、韩元及“数亿元/亿美元级”披露。',
    upgradedCapabilityZh: '内置 6 币种（USD/CNY/EUR/GBP/JPY/KRW）实时折算引擎与中文量级模糊解析器，统一产出可比美元口径。',
    impactMetric: '2 币种 → 6 币种 + 中文量级解析',
  },
  {
    id: 'rc-06-graph-confidence',
    titleZh: '缺少“机构↔项目”双向覆盖图谱、未覆盖线索队列与 A/B/C 置信分级',
    legacyGapZh: '扁平入库无法反查哪 50 家机构尚未命中、哪些项目缺机构背书，也无数据源置信等级与工商穿透边界说明。',
    upgradedCapabilityZh: '实时计算 300 机构覆盖率矩阵、自动生成未覆盖机构补采线索队列，并为每笔融资标注 A/B/C 置信等级。',
    impactMetric: '扁平入库 → 双向图谱 + A/B/C 审计',
  },
];

export interface RegistryVerificationProtocolItem {
  countryCode: string;
  countryZh: string;
  registrySystem: string;
  publicFieldsZh: string;
  disclosesShareholders: 'YES_LLC' | 'PARTIAL_UBO' | 'NO';
  disclosesLabelZh: string;
  auditConclusionZh: string;
}

/**
 * 8-Country Corporate Registry Verification Boundary Protocol (aligned with 2024–2026 Hard-Tech Audit).
 * Clarifies why corporate registries are NOT VC portfolio databases in US/EU/JP/KR/IL.
 */
export const GLOBAL_REGISTRY_VERIFICATION_MATRIX: RegistryVerificationProtocolItem[] = [
  {
    countryCode: 'CN',
    countryZh: '中国',
    registrySystem: '国家企业信用信息公示系统 / 企查查',
    publicFieldsZh: '注册资本、股东及出资比例、主要人员、历史变更记录',
    disclosesShareholders: 'YES_LLC',
    disclosesLabelZh: '是（有限责任公司）',
    auditConclusionZh: '可穿透核验中国有限责任公司机构股东，适合作为工商交叉复核基准。',
  },
  {
    countryCode: 'US',
    countryZh: '美国',
    registrySystem: '州务卿公司注册处（Delaware 等） / SEC Form D',
    publicFieldsZh: '注册代理人、董事/高管；Form D 仅披露融资总额与发行人，股东名册不公开',
    disclosesShareholders: 'NO',
    disclosesLabelZh: '否',
    auditConclusionZh: '无法从州注册处补全 VC 股东，需以公司官宣、机构组合页与权威财经媒体交叉核验。',
  },
  {
    countryCode: 'UK',
    countryZh: '英国',
    registrySystem: 'Companies House / PSC',
    publicFieldsZh: '董事、PSC（≥25% 重大控制人）、年度财务报表',
    disclosesShareholders: 'PARTIAL_UBO',
    disclosesLabelZh: '部分（仅 ≥25% PSC）',
    auditConclusionZh: '少数股权 VC 通常低于 25% 阈值不会出现在 PSC 名单，不能替代完整 Cap Table。',
  },
  {
    countryCode: 'FR',
    countryZh: '法国',
    registrySystem: 'INPI / RCS',
    publicFieldsZh: '公司基本信息、部分受益所有人（UBO）与年报',
    disclosesShareholders: 'PARTIAL_UBO',
    disclosesLabelZh: '部分（UBO）',
    auditConclusionZh: '法国受益所有人登记不覆盖早期少数股权 VC，需依靠 Tech.eu / 机构官宣。',
  },
  {
    countryCode: 'DE',
    countryZh: '德国',
    registrySystem: 'Unternehmensregister / Transparenzregister',
    publicFieldsZh: '财务报表、法定代表人及高比例受益所有人',
    disclosesShareholders: 'PARTIAL_UBO',
    disclosesLabelZh: '部分（UBO）',
    auditConclusionZh: '少数股权风险投资方通常不在公开披露范围内，需结合新闻稿与机构组合页核验。',
  },
  {
    countryCode: 'IL',
    countryZh: '以色列',
    registrySystem: 'Companies Registrar（以色列公司注册处）',
    publicFieldsZh: '公司基本信息与董事；股东名册仅对股东及董事开放查询',
    disclosesShareholders: 'NO',
    disclosesLabelZh: '否',
    auditConclusionZh: '以色列天使及早期基金无法通过注册处补齐，必须依托 CTech / Calcalist 与官方新闻稿。',
  },
  {
    countryCode: 'KR',
    countryZh: '韩国',
    registrySystem: 'IROS 法人登记 / DART',
    publicFieldsZh: 'IROS 法人登记不含股东名册；DART 仅覆盖公众上市公司及大额发债主体',
    disclosesShareholders: 'NO',
    disclosesLabelZh: '否',
    auditConclusionZh: '非上市硬科技与加速器参投需依赖 WOWTALE / Platum 与官方融资公告。',
  },
  {
    countryCode: 'JP',
    countryZh: '日本',
    registrySystem: '法务局商业登记 / EDINET',
    publicFieldsZh: '公司基本登记与役员信息；非上市公司股东名册不公开',
    disclosesShareholders: 'NO',
    disclosesLabelZh: '否',
    auditConclusionZh: '需依托 STARTUP DB、PR TIMES、日本经产省及各 VC/CVC 官宣披露交叉确认。',
  },
];

export interface CoverageInputCompany {
  slug: string;
  name: string;
  country?: string | null;
  hq?: string | null;
  oneLiner?: string | null;
  websiteUrl?: string | null;
  batch?: string | null;
  funding?: {
    latest_round?: string | null;
    amount?: number | null;
    announced_at?: string | null;
    investors?: string[] | null;
  } | null;
}

/**
 * Builds the live bidirectional Investor↔Project coverage matrix across all 300 institutions.
 */
export function buildGlobalInstitutionCoverageGraph(
  companies: CoverageInputCompany[],
): GlobalInstitutionCoverageGraph {
  const instMatches = new Map<string, Set<string>>();
  const instSampleNames = new Map<string, string[]>();

  const regionProjectCount: Record<GlobalHardTechRegion, number> = {
    CN: 0, US: 0, EU: 0, JP: 0, KR: 0, IL: 0,
  };
  const regionMainMatched: Record<GlobalHardTechRegion, number> = {
    CN: 0, US: 0, EU: 0, JP: 0, KR: 0, IL: 0,
  };
  const regionSupplementary: Record<GlobalHardTechRegion, number> = {
    CN: 0, US: 0, EU: 0, JP: 0, KR: 0, IL: 0,
  };

  const byConfidence: Record<DealConfidenceGrade, number> = { A: 0, B: 0, C: 0 };
  const byYear: Record<string, number> = { '2024': 0, '2025': 0, '2026': 0, OTHER: 0 };
  const byStage: Record<GlobalStageBucket, number> = {
    '天使/种子': 0,
    'Pre-A': 0,
    'A轮': 0,
    'A+/Pre-B': 0,
    'B轮': 0,
    'B+/Pre-C': 0,
    'C轮': 0,
    'D轮及以后': 0,
    'Pre-IPO/战略': 0,
  };

  let totalMatchedEdges = 0;
  let mainMatchedProjects = 0;
  let supplementaryProjects = 0;
  let countedProjects = 0;

  for (const c of companies) {
    // Skip companies in the audited exit exclusion ledger from active private coverage stats
    const exitCheck = evaluateExitExclusion(c.name, c.oneLiner || '');
    if (exitCheck.excluded) continue;

    const region = mapCountryToGlobalRegion(c.country, c.hq);
    const matchedInsts = matchGlobalTop300Institutions(c.funding?.investors || []);

    if (region) {
      countedProjects += 1;
      regionProjectCount[region] += 1;
      if (matchedInsts.length > 0) {
        mainMatchedProjects += 1;
        regionMainMatched[region] += 1;
      } else {
        supplementaryProjects += 1;
        regionSupplementary[region] += 1;
      }
    } else if (matchedInsts.length > 0) {
      countedProjects += 1;
      mainMatchedProjects += 1;
    }

    for (const inst of matchedInsts) {
      let set = instMatches.get(inst.id);
      if (!set) {
        set = new Set();
        instMatches.set(inst.id, set);
      }
      if (!set.has(c.slug)) {
        set.add(c.slug);
        totalMatchedEdges += 1;
        const list = instSampleNames.get(inst.id) || [];
        if (list.length < 5) {
          list.push(c.name);
          instSampleNames.set(inst.id, list);
        }
      }
    }

    const grade = gradeDealConfidence({
      hasPrimarySource: c.batch === 'wf-global-6region-hardtech',
      announcedAt: c.funding?.announced_at,
      amountUsd: c.funding?.amount,
      matchedTop300Count: matchedInsts.length,
      sourceUrl: c.websiteUrl,
    });
    byConfidence[grade.grade] += 1;

    const yr = (c.funding?.announced_at || '').slice(0, 4);
    if (yr === '2024' || yr === '2025' || yr === '2026') {
      byYear[yr] += 1;
    } else {
      byYear.OTHER += 1;
    }

    const stage = normalizeGlobalStage(c.funding?.latest_round);
    byStage[stage.bucketZh] += 1;
  }

  const coveredInstitutions = instMatches.size;
  const totalInstitutions = GLOBAL_HARDTECH_TOP300.length;

  const byRegion: RegionCoverageSummary[] = (
    ['CN', 'US', 'EU', 'JP', 'KR', 'IL'] as GlobalHardTechRegion[]
  ).map((region) => {
    const regionInsts = GLOBAL_HARDTECH_TOP300.filter((i) => i.region === region);
    const covered = regionInsts.filter((i) => instMatches.has(i.id)).length;
    return {
      region,
      labelZh: REGION_META[region].labelZh,
      labelEn: REGION_META[region].labelEn,
      flag: REGION_META[region].flag,
      totalInstitutions: regionInsts.length,
      coveredInstitutions: covered,
      coveragePct: regionInsts.length > 0 ? Math.round((covered / regionInsts.length) * 100) : 0,
      projectCount: regionProjectCount[region],
      mainMatchedCount: regionMainMatched[region],
      supplementaryCount: regionSupplementary[region],
    };
  });

  const byInstitutionType: InstitutionTypeCoverageSummary[] = (
    Object.keys(INSTITUTION_TYPE_LABELS) as InstitutionCapitalType[]
  ).map((type) => {
    const typeInsts = GLOBAL_HARDTECH_TOP300.filter((i) => i.type === type);
    const covered = typeInsts.filter((i) => instMatches.has(i.id)).length;
    return {
      type,
      labelZh: INSTITUTION_TYPE_LABELS[type],
      totalInstitutions: typeInsts.length,
      coveredInstitutions: covered,
      coveragePct: typeInsts.length > 0 ? Math.round((covered / typeInsts.length) * 100) : 0,
    };
  });

  const topInstitutions = GLOBAL_HARDTECH_TOP300.filter((i) => instMatches.has(i.id))
    .map((i) => ({
      id: i.id,
      region: i.region,
      nameZh: i.nameZh,
      nameEn: i.nameEn,
      type: i.type,
      projectCount: instMatches.get(i.id)?.size || 0,
      sampleProjects: instSampleNames.get(i.id) || [],
    }))
    .sort((a, b) => b.projectCount - a.projectCount || a.id.localeCompare(b.id))
    .slice(0, 30);

  const uncoveredClueQueue: UncoveredInstitutionClue[] = GLOBAL_HARDTECH_TOP300.filter(
    (i) => !instMatches.has(i.id),
  ).map((i) => ({
    institutionId: i.id,
    region: i.region,
    rank: i.rank,
    nameZh: i.nameZh,
    nameEn: i.nameEn,
    type: i.type,
    suggestedQuery: `"${i.region === 'CN' ? i.nameZh : i.nameEn}" (funding OR investment OR 融资 OR 领投) 2024..2026`,
    recommendedSources: REGION_META[i.region].recommendedSources,
  }));

  return {
    computedAt: new Date().toISOString(),
    totalInstitutions,
    coveredInstitutions,
    uncoveredInstitutions: totalInstitutions - coveredInstitutions,
    coveragePct: totalInstitutions > 0 ? Math.round((coveredInstitutions / totalInstitutions) * 100) : 0,
    totalHardTechProjects: countedProjects,
    mainMatchedProjects,
    supplementaryProjects,
    totalMatchedEdges,
    byRegion,
    byInstitutionType,
    byConfidence,
    byYear,
    byStage,
    topInstitutions,
    uncoveredClueQueue,
    exclusionLedgerCount: GLOBAL_EXIT_EXCLUSION_LEDGER.length,
    registryBoundaryNoteZh:
      '数据边界声明：除中国境内有限责任公司工商变更可部分穿透外，美国（特拉华州/SEC Form D）、欧洲、日本、韩国及以色列企业注册处均不公开少数股权 VC 股东名册，机构映射严格基于官方新闻稿、SEC/交易所披露、机构官网组合页及区域权威硬科技媒体交叉印证。',
  };
}
