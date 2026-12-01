import type { AiCategory } from '../types/starace';
import type { EarlyStageSeedEntry } from './earlyStageCatalog';

export interface VcSourceDefinition {
  id: string;
  name: string;
  nameZh: string;
  region: 'US' | 'CN' | 'US_CN';
  focus: string;
  portfolioUrl: string;
  defaultRound: 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B';
}

export const VC_SOURCE_REGISTRY: VcSourceDefinition[] = [
  // ---- Iconic US Early-Stage Hard Tech / Deep Tech VCs ----
  {
    id: 'yc',
    name: 'Y Combinator',
    nameZh: 'Y Combinator (YC)',
    region: 'US_CN',
    focus: '全球最活跃早期种子轮加速器（硬科技 / 机器人 / 芯片 / 航空航天 / 生物计算 / AI 底层）',
    portfolioUrl: 'https://yc-oss.github.io/api/companies/all.json',
    defaultRound: 'Seed',
  },
  {
    id: 'a16z',
    name: 'Andreessen Horowitz (a16z)',
    nameZh: 'a16z (Andreessen Horowitz)',
    region: 'US',
    focus: 'American Dynamism、Bio+Health、AI Infra、芯片与国防工业硬科技',
    portfolioUrl: 'https://a16z.com/portfolio/',
    defaultRound: 'Series A',
  },
  {
    id: 'dcvc',
    name: 'DCVC (Data Collective)',
    nameZh: 'DCVC (深度科技基金)',
    region: 'US',
    focus: '纯硬科技 / Deep Tech：计算生物、具身机器人、商业航天、能源材料与工业 AI',
    portfolioUrl: 'https://www.dcvc.com/companies/',
    defaultRound: 'Series A',
  },
  {
    id: 'bev',
    name: 'Breakthrough Energy Ventures',
    nameZh: 'Breakthrough Energy Ventures (比尔·盖茨能源基金)',
    region: 'US',
    focus: '核聚变、长时储能电池、零碳钢水泥、先进材料、地热与太空光伏硬科技',
    portfolioUrl:
      'https://www.breakthroughenergy.org/our-work/breakthrough-energy-ventures/bev-portfolio/',
    defaultRound: 'Series A',
  },
  {
    id: 'khosla',
    name: 'Khosla Ventures',
    nameZh: 'Khosla Ventures (科斯拉创投)',
    region: 'US',
    focus: '早期硬科技：可控核聚变、AI 芯片、机器人、合成生物与下一代计算',
    portfolioUrl: 'https://www.khoslaventures.com/portfolio/',
    defaultRound: 'Series A',
  },
  {
    id: 'lowercarbon',
    name: 'Lowercarbon Capital',
    nameZh: 'Lowercarbon Capital',
    region: 'US',
    focus: '早期核聚变磁体、电池材料、电动航空、工业脱碳与硬件基础设施',
    portfolioUrl: 'https://lowercarbon.com/companies/',
    defaultRound: 'Seed',
  },
  {
    id: 'playground',
    name: 'Playground Global',
    nameZh: 'Playground Global',
    region: 'US',
    focus: '深科技早期领投：存算芯片、光互联、量子计算、具身智能与自动化制造',
    portfolioUrl: 'https://playground.global/portfolio',
    defaultRound: 'Series A',
  },
  {
    id: 'foundersfund',
    name: 'Founders Fund',
    nameZh: 'Founders Fund (彼得·蒂尔基金)',
    region: 'US',
    focus: '航天国防、前沿制造、生物工程、硬科技芯片与能源基础设施',
    portfolioUrl: 'https://foundersfund.com/portfolio/',
    defaultRound: 'Series A',
  },
  {
    id: 'lux',
    name: 'Lux Capital',
    nameZh: 'Lux Capital',
    region: 'US',
    focus: '美国标志性早期硬科技基金：半导体、机器人、国防科技、生物计算与新材料',
    portfolioUrl: 'https://www.luxcapital.com/companies',
    defaultRound: 'Series A',
  },
  // ---- Iconic China Early-Stage Hard Tech VCs ----
  {
    id: 'qiming',
    name: 'Qiming Venture Partners (启明创投)',
    nameZh: '启明创投 (Qiming)',
    region: 'CN',
    focus: '中国顶级早期硬科技与医疗创新基金：半导体、具身机器人、AI 芯片、新能源与医疗器械',
    portfolioUrl: 'https://www.qimingvc.com/portfolio',
    defaultRound: 'Series A',
  },
  {
    id: 'hongshan',
    name: 'HongShan (红杉中国)',
    nameZh: '红杉中国 (HongShan)',
    region: 'CN',
    focus: '中国硬科技、AI 制药/生物计算、半导体芯片、机器人与智能制造',
    portfolioUrl: 'https://www.hongshan.com/companies/',
    defaultRound: 'Series A',
  },
  {
    id: 'shunwei',
    name: 'Shunwei Capital (顺为资本)',
    nameZh: '顺为资本 (Shunwei)',
    region: 'CN',
    focus: '深科技、智能制造、智能硬件、新能源车供应链与机器人早期项目',
    portfolioUrl: 'https://www.shunwei.com/portfolio/',
    defaultRound: 'Series A',
  },
  {
    id: 'idg',
    name: 'IDG Capital (IDG资本)',
    nameZh: 'IDG 资本 (IDG Capital)',
    region: 'US_CN',
    focus: '中美硬科技、消费级精密硬件（3D打印/全景影像）、半导体与工业智能化',
    portfolioUrl: 'https://www.idgcapital.com/portfolio',
    defaultRound: 'Series A',
  },
];

export interface RawVcPortfolioItem {
  vcId: string;
  vcName: string;
  name: string;
  websiteUrl?: string;
  description?: string;
  sectorHint?: string;
  tags?: string[];
  location?: string;
  countryHint?: 'US' | 'CN' | 'OTHER';
  stageRaw?: string;
  statusRaw?: string;
  foundedAt?: string;
  batch?: string;
  teamSize?: number | null;
  hasExit?: boolean;
  tickerOrAcquirer?: string;
  sourceUrl: string;
}

export interface HardTechClassification {
  isHardTech: boolean;
  direction: string;
  aiCategory: AiCategory;
  techStack: string[];
}

// Well-known IPO / Series C+ / Decacorn companies strictly excluded from Pre-Series C early-stage harvest
const LATE_STAGE_OR_IPO_BLOCKLIST = new Set([
  'spacex',
  'stripe',
  'databricks',
  'anduril',
  'openai',
  'anthropic',
  'airbnb',
  'doordash',
  'instacart',
  'coinbase',
  'dropbox',
  'reddit',
  'gitlab',
  'palantir',
  'airbnb',
  'scale ai',
  'scale',
  'figure',
  'figure ai',
  'cruise',
  'waymo',
  'nuro',
  'relativity space',
  'joby aviation',
  'archer aviation',
  'rivian',
  'lucid',
  'quantumscape',
  'ionq',
  'rigetti',
  'planet',
  'planet labs',
  'rocket lab',
  'ginkgo bioworks',
  'zymergen',
  'impossible foods',
  'affirm',
  'robinhood',
  'chime',
  'brex',
  'ramp',
  'rippling',
  'gusto',
  'deel',
  'flexport',
  'plaid',
  'figma',
  'canva',
  'notion',
  'airtable',
  'vercel',
  'supabase',
  'cursor',
  'cognition',
  'elevenlabs',
  'runway',
  'hugging face',
  'mistral',
  'perplexity',
  'cerebras',
  'cerebras systems',
  'groq',
  'sambanova',
  'graphcore',
  'tenstorrent',
  'commonwealth fusion systems',
  'commonwealth fusion systems (cfs)',
  'helion',
  'helion energy',
  'form energy',
  'redwood materials',
  'northvolt',
  'sila nanotechnologies',
  'abcellera',
  'recursion',
  'insitro',
  'tempus',
  'flatiron health',
  'oscar health',
  'ro',
  'hims',
  'wiz',
  'snyk',
  'lacework',
  'tanium',
  'flock safety',
  'applied intuition',
  'shield ai',
  'skydio',
  'zipline',
  'boom supersonic',
  'saildrone',
  'hadrian',
  'sierra',
  'harvey',
  'glean',
  'together ai',
  'together.xyz',
  'fireworks ai',
  'modal',
  'temporal',
  'clickhouse',
  'pinecone',
  'confluent',
  'snowflake',
  'hashicorp',
  'datadog',
  'cloudflare',
  'pagerduty',
  'xiaomi',
  '小米',
  '蔚来',
  '蔚来汽车',
  'nio',
  '理想',
  '理想汽车',
  'li auto',
  '小鹏',
  '小鹏汽车',
  'xpeng',
  '美团',
  'meituan',
  '拼多多',
  'pinduoduo',
  '字节跳动',
  'bytedance',
  '哔哩哔哩',
  'bilibili',
  '快手',
  'kuaishou',
  '京东',
  '阿里',
  '腾讯',
  '百度',
  '宁德时代',
  '比亚迪',
  '大疆',
  'dji',
  '商汤',
  '商汤科技',
  '旷视',
  '地平线',
  'horizon robotics',
  '文远知行',
  'weride',
  '小马智行',
  'pony.ai',
  '黑芝麻智能',
  '寒武纪',
  '壁仞科技',
  '摩尔线程',
  '禾赛科技',
  'hesai',
  '速腾聚创',
  'robosense',
  '石头科技',
  'roborock',
  '九号公司',
  'ninebot',
  '华米',
  '云米',
  '优必选',
  'ubtech',
  '再鼎医药',
  '百济神州',
  '君实生物',
  '甘李药业',
  '康希诺',
  '康希诺生物',
  '泰格医药',
  '诺辉健康',
  '微医',
  '智谱ai',
  '月之暗面',
  'minimax',
  '百川智能',
  '零一万物',
  '宇树科技',
  'unitree',
  '银河通用',
  '智元机器人',
  '英矽智能',
  'insilico medicine',
  '知乎',
  '小红书',
  '得物',
  'shein',
  'insta360',
  '影石创新',
  'bambu lab',
  '拓竹科技',
  'circle',
  'acne studios',
]);

const HARD_TECH_RULES: Array<{
  direction: string;
  aiCategory: AiCategory;
  pattern: RegExp;
  defaultTags: string[];
}> = [
  {
    direction: 'AI Silicon & Photonics',
    aiCategory: 'AI_HARDWARE',
    pattern:
      /semiconductor|silicon|asic\b|fpga|chiplet|photonic|optical interconnect|wafer|foundry|eda\b|risc-v|npu\b|gpu\b|memory compute|in-memory|accelerator|transistor|lithography|analog chip|analog comput|biology-scale computer|chip design|compute hardware|半导体|芯片|集成电路|光芯片|硅光|光互联|光模块|晶圆|封测|eda|第三代半导体|碳化硅|氮化镓|传感器芯片|存储芯片|存算一体/i,
    defaultTags: ['Semiconductors', 'Custom Silicon', 'Hardware'],
  },
  {
    direction: 'Embodied AI & Robotics',
    aiCategory: 'HYBRID',
    pattern:
      /robot|humanoid|embodied|actuator|dexterous|manipulator|cobot|quadruped|exoskeleton|automation hardware|warehouse automation|surgical robot|industrial automation|mechatronics|机器人|具身智能|人形机器人|机械臂|灵巧手|工业自动化|智能制造|协作机器人|手术机器人|特种机器人|传感器|伺服/i,
    defaultTags: ['Robotics', 'Embodied AI', 'Mechatronics'],
  },
  {
    direction: 'Aerospace, Space & Defense',
    aiCategory: 'AI_HARDWARE',
    pattern:
      /aerospace|satellite|orbital|spacecraft|space\s+factor|in-space|space\s+station|space\s+logistics|microgravity|re-?entry|rocket|propulsion|launch vehicle|defense|drone|uav\b|unmanned|radar|lidar|hypersonic|avionics|earth observation|space solar|low earth orbit|商业航天|卫星|火箭|航空|航天|无人机|低空经济|eVTOL|雷达|激光雷达|遥感/i,
    defaultTags: ['Aerospace', 'Defense Tech', 'Autonomous Systems'],
  },
  {
    direction: 'Nuclear Fusion & Clean Energy',
    aiCategory: 'AI_HARDWARE',
    pattern:
      /fusion|nuclear|reactor|smr\b|battery|solid-state|electrolyzer|hydrogen|geothermal|solar|photovoltaic|grid storage|energy storage|thermal energy|thermal storage|thermal battery|long-duration|wind turbine|power electronics|inverter|superconductor|carbon capture|direct air capture|dac\b|climate hardware|clean energy|decarboniz|power grid|microgrid|critical mineral|核聚变|可控核聚变|核能|固态电池|储能|长时储能|锂电池|钠电池|氢能|光伏|钙钛矿|新能源|电力电子|超导|碳捕集|智能电网/i,
    defaultTags: ['Clean Energy', 'Fusion & Storage', 'Climate Hardware'],
  },
  {
    direction: 'Advanced Materials & Manufacturing',
    aiCategory: 'AI_HARDWARE',
    pattern:
      /advanced material|metamaterial|graphene|nanotech|nano-material|alloy|composite|ceramic|polymer|3d printing|additive manufacturing|cnc\b|precision manufacturing|laser|optics|microfluidics|mems\b|sensor|industrial hardware|cement|green steel|chemical synthesis|catalyst|先进材料|新材料|合成材料|3d打印|增材制造|激光|光学|精密制造|微流控|mems|工业硬件|化工催化|特种材料/i,
    defaultTags: ['Advanced Materials', 'Precision Manufacturing', 'Deep Tech'],
  },
  {
    direction: 'Quantum & Frontier Compute',
    aiCategory: 'AI_HARDWARE',
    pattern:
      /quantum|qubit|cryogenic|photonic computing|neuromorphic|spintronic|supercomputing|optical computing|量子计算|量子通信|量子精密测量|类脑计算|神经形态|光计算/i,
    defaultTags: ['Quantum Computing', 'Frontier Compute', 'Physics'],
  },
  {
    direction: 'Biotech, MedTech & Synthetic Bio',
    aiCategory: 'HYBRID',
    pattern:
      /biotech|synthetic biology|protein|antibody|gene editing|crispr|rna\b|therapeutics|drug discovery|biomanufacturing|diagnostics|medical device|medtech|genomics|proteomics|organoid|bci\b|brain-computer|neurotech|cell therapy|biosensor|microbiome|生物计算|合成生物|基因编辑|蛋白设计|AI制药|创新药|医疗器械|体外诊断|脑机接口|细胞治疗|基因测序|医疗硬科技|肿瘤|生物医药/i,
    defaultTags: ['Deep Biotech', 'MedTech', 'Computational Biology'],
  },
  {
    direction: 'Edge AI & Spatial Hardware',
    aiCategory: 'AI_HARDWARE',
    pattern:
      /smart glasses|ar\/vr|spatial computing|waveguide|micro-oled|micro-led|edge ai|wearable|iot hardware|embedded|camera module|acoustic|hardware device|3d scanner|consumer hardware|智能硬件|空间计算|AR眼镜|光学显示|Micro-OLED|端侧AI|嵌入式|物联网硬件|可穿戴设备/i,
    defaultTags: ['Edge AI', 'Spatial Hardware', 'Smart Devices'],
  },
  {
    direction: 'Autonomous & Mobility Tech',
    aiCategory: 'HYBRID',
    pattern:
      /autonomous vehicle|self-driving|autonomous truck|electric vehicle|evtol|electric aircraft|electric maritime|autonomous ship|fleet robotics|powertrain|自动驾驶|智能驾驶|无人驾驶|新能源车|三电系统|车规级|智能网联/i,
    defaultTags: ['Autonomous Mobility', 'EV Systems', 'Perception'],
  },
  {
    direction: 'AI Infrastructure & Deep Software',
    aiCategory: 'AI_SOFTWARE',
    pattern:
      /ai infrastructure|gpu cloud|inference engine|model compiler|distributed training|cuda|kernel optimization|foundation model|world model|scientific ai|ai4s|ai for science|physics simulation|cfd|fea|formal verification|hardware security|developer infrastructure|vector database|大模型|基础模型|推理引擎|算力调度|科学计算|物理仿真|AI4S|基础软件|操作系统|数据库内核|工业软件|CAE|CAD/i,
    defaultTags: ['AI Infrastructure', 'Frontier Compute', 'Deep Software'],
  },
];

// Exclude purely consumer/media/gaming/e-commerce/crypto/fintech/social/SaaS-CRM noise
const NON_HARDTECH_NOISE_RE =
  /dating app|social network|meme|nft\b|ethereum|blockchain|crypto|web3|defi\b|zk-?rollup|intercom for|wechat crm|book doctors|doctor appointment|online marketplace|e-commerce|ecommerce|fashion brand|clothing|cosmetics|beauty brand|restaurant chain|coffee shop|food delivery|influencer|podcast|online tutoring|game studio|mobile game|casual game|zero trust segmentation|sales crm|marketing automation|hr software|payroll|accounting software|fintech|neobank|credit card|mortgage|insurance broker|real estate broker|personal finance|consumer lending|buy now pay later|休闲游戏|游戏网站|美妆|服装|餐饮|奶茶|网红|电商平台|社交软件|短视频|区块链|加密货币|消费金融|在线教育|母婴|生鲜|外卖|社区团购|婚恋|社交电商|私域运营/i;

export function classifyHardTechDirection(item: {
  name: string;
  description?: string;
  sectorHint?: string;
  tags?: string[];
}): HardTechClassification {
  const coreText = `${item.name} ${item.description || ''}`;
  const combined = `${item.name} ${item.sectorHint || ''} ${(item.tags || []).join(' ')} ${item.description || ''}`;
  const isNoise = NON_HARDTECH_NOISE_RE.test(coreText);

  for (const rule of HARD_TECH_RULES) {
    if (rule.pattern.test(combined)) {
      // Reject noisy crypto/SaaS/marketplace items that only matched soft keywords
      if (isNoise && rule.aiCategory === 'AI_SOFTWARE') {
        return {
          isHardTech: false,
          direction: 'General Tech',
          aiCategory: 'AI_SOFTWARE',
          techStack: [],
        };
      }
      const extractedTags = (item.tags || [])
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && t.length <= 28)
        .slice(0, 3);
      return {
        isHardTech: true,
        direction: rule.direction,
        aiCategory: rule.aiCategory,
        techStack: Array.from(new Set([...extractedTags, ...rule.defaultTags])).slice(0, 4),
      };
    }
  }

  if (
    !isNoise &&
    /hardware|deep\s*tech|hard\s*tech|science|engineering|physics|chemistry|energy|industrial|硬科技|前沿科技|深科技|高端制造/i.test(
      coreText,
    )
  ) {
    return {
      isHardTech: true,
      direction: 'Advanced Materials & Manufacturing',
      aiCategory: 'AI_HARDWARE',
      techStack: ['Deep Tech', 'Hard Tech', 'Engineering'],
    };
  }

  return {
    isHardTech: false,
    direction: 'General Tech',
    aiCategory: 'AI_SOFTWARE',
    techStack: [],
  };
}

export function inferUsOrCnCountry(item: {
  name: string;
  location?: string;
  description?: string;
  websiteUrl?: string;
  countryHint?: 'US' | 'CN' | 'OTHER';
  vcRegion: 'US' | 'CN' | 'US_CN';
}): 'US' | 'CN' | 'OTHER' {
  if (item.countryHint === 'US' || item.countryHint === 'CN') {
    return item.countryHint;
  }
  const text = `${item.location || ''} ${item.description || ''}`;
  const hasCjk = /[\u4e00-\u9fff]/.test(`${item.name} ${item.description || ''}`);

  // Explicit China indicators
  if (
    /\bchina\b|beijing|shanghai|shenzhen|hangzhou|suzhou|guangzhou|chengdu|nanjing|hefei|wuhan|xi'an|xian|hong kong|zhuhai|xiamen|tianjin|chongqing|中国|北京|上海|深圳|杭州|苏州|广州|成都|南京|合肥|武汉|西安|香港|珠海|厦门/i.test(
      text,
    ) ||
    /\.cn(\/|$)/i.test(item.websiteUrl || '') ||
    (hasCjk && item.vcRegion !== 'US')
  ) {
    return 'CN';
  }

  // Explicit US indicators
  if (
    /united states|\busa\b|\bu\.s\.|san francisco|new york|boston|austin|seattle|palo alto|mountain view|cambridge,\s*ma|los angeles|chicago|berkeley|sunnyvale|menlo park|redwood city|pasadena|san mateo|san jose|oakland|brooklyn|pittsburgh|denver|atlanta|houston|miami|san diego|cupertino|santa clara|california|massachusetts|texas|washington,\s*dc|colorado|virginia|illinois|michigan|ohio|georgia|north carolina|utah|nevada|oregon|arizona|maryland|new jersey|pennsylvania|florida/i.test(
      text,
    ) ||
    /\b(CA|NY|MA|TX|WA|CO|IL|PA|VA|MD|GA|FL|NC|OH|MI|UT|NV|OR|AZ|NJ|CT|MN|MO|WI|IN|TN),\s*US/i.test(
      item.location || '',
    )
  ) {
    return 'US';
  }

  // Explicitly other non-US/CN countries
  if (
    /united kingdom|london|france|paris|germany|berlin|munich|india|bengaluru|bangalore|mumbai|delhi|canada|toronto|vancouver|montreal|israel|tel aviv|singapore|japan|tokyo|korea|seoul|switzerland|zurich|netherlands|amsterdam|sweden|stockholm|australia|sydney|melbourne|brazil|mexico|spain|italy|ireland|dublin|estonia|finland|norway|denmark|nigeria|kenya|indonesia|vietnam|thailand|colombia|argentina|chile|poland|czech|austria/i.test(
      item.location || '',
    )
  ) {
    return 'OTHER';
  }

  // Fallback to VC's home geography if location wasn't published on the VC card
  if (item.vcRegion === 'CN') return 'CN';
  if (item.vcRegion === 'US') return 'US';
  return hasCjk ? 'CN' : 'US';
}

export function isPreSeriesCEligible(item: RawVcPortfolioItem): {
  eligible: boolean;
  reason?: string;
  inferredRound: 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B';
} {
  const normName = item.name.trim().toLowerCase();
  if (!normName || normName.length < 2) {
    return { eligible: false, reason: 'empty_name', inferredRound: 'Seed' };
  }
  if (LATE_STAGE_OR_IPO_BLOCKLIST.has(normName)) {
    return { eligible: false, reason: 'known_late_stage_or_ipo', inferredRound: 'Series B' };
  }

  if (item.hasExit || (item.tickerOrAcquirer && item.tickerOrAcquirer.trim().length > 0)) {
    return { eligible: false, reason: 'exited_or_public', inferredRound: 'Series B' };
  }

  const statusText = `${item.statusRaw || ''} ${item.stageRaw || ''}`.toLowerCase();
  if (/inactive|dead|acquired|public|ipo|dpo|m&a|exit|merged|closed|shutdown/.test(statusText)) {
    return { eligible: false, reason: 'status_not_early_active', inferredRound: 'Series B' };
  }
  if (/\bgrowth\b|series\s*[c-z]\b|late[\s-]*stage|pre-ipo|[c-f]轮/.test(statusText)) {
    return { eligible: false, reason: 'series_c_or_later', inferredRound: 'Series B' };
  }

  const desc = (item.description || '').toLowerCase();
  if (
    /\b(nasdaq|nyse|hkex|sse|szse)\s*:|ipo\s+in\s+20|went\s+public|acquired\s+by|主板上市|科创板上市|港交所上市|纳斯达克上市|纽交所上市|已上市|被收购/.test(
      desc,
    )
  ) {
    return { eligible: false, reason: 'description_indicates_ipo_or_acquired', inferredRound: 'Series B' };
  }

  // Exclude companies with > 90 employees (typical Series C+ scale)
  if (typeof item.teamSize === 'number' && item.teamSize > 90) {
    return { eligible: false, reason: 'team_size_late_stage', inferredRound: 'Series B' };
  }

  // For YC batches: keep recent batches (2019-2026) so companies are genuinely Pre-Series C early-stage
  if (item.vcId === 'yc' && item.batch) {
    const yearMatch = item.batch.match(/(20\d{2})|\b[WSFX](\d{2})\b/i);
    if (yearMatch) {
      const yr = yearMatch[1] ? Number(yearMatch[1]) : 2000 + Number(yearMatch[2]);
      if (yr < 2019) {
        return { eligible: false, reason: 'older_batch_likely_post_c', inferredRound: 'Series B' };
      }
    }
  }

  // Infer Pre-C funding round cleanly
  let inferredRound: 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B' = 'Seed';
  if (/pre[\s-]*seed|angel|天使/.test(statusText)) {
    inferredRound = 'Pre-Seed';
  } else if (/series\s*b\b|b轮/.test(statusText)) {
    inferredRound = 'Series B';
  } else if (/series\s*a\b|a轮|venture/.test(statusText)) {
    inferredRound = 'Series A';
  } else if (/seed|种子/.test(statusText)) {
    inferredRound = 'Seed';
  } else if (item.vcId === 'yc' && item.batch) {
    const yearMatch = item.batch.match(/(20\d{2})|\b[WSFX](\d{2})\b/i);
    const yr = yearMatch ? (yearMatch[1] ? Number(yearMatch[1]) : 2000 + Number(yearMatch[2])) : 2024;
    if (yr >= 2025) inferredRound = 'Pre-Seed';
    else if (yr >= 2023) inferredRound = 'Seed';
    else if (yr >= 2021) inferredRound = 'Series A';
    else inferredRound = 'Series B';
  } else {
    const vcDef = VC_SOURCE_REGISTRY.find((v) => v.id === item.vcId);
    inferredRound = vcDef?.defaultRound ?? 'Series A';
  }

  return { eligible: true, inferredRound };
}

export function normalizeCompanyDedupeKey(name: string, websiteUrl?: string): string {
  const cleanName = name
    .toLowerCase()
    .replace(/\b(inc\.?|llc\.?|ltd\.?|corp\.?|co\.?|technologies|technology|labs|ai|bio|robotics|systems|therapeutics|energy|space)\b/g, '')
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '')
    .trim();

  if (cleanName.length >= 2) return cleanName;

  if (websiteUrl) {
    try {
      const host = new URL(websiteUrl).hostname.replace(/^www\./, '').toLowerCase();
      if (host) return host;
    } catch {
      // ignore invalid URL
    }
  }

  return name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '').trim();
}

function slugifyVcCompany(name: string, fallbackIdx: number): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  if (ascii.length >= 2) return ascii;
  // Deterministic hex hash for pure Chinese company names
  let hash = 2166136261;
  for (let i = 0; i < name.length; i++) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `cn-ht-${(hash >>> 0).toString(16)}-${fallbackIdx}`;
}

const PURE_HARDTECH_VC_FALLBACK: Record<
  string,
  { direction: string; aiCategory: AiCategory; techStack: string[] }
> = {
  bev: {
    direction: 'Nuclear Fusion & Clean Energy',
    aiCategory: 'AI_HARDWARE',
    techStack: ['Clean Energy', 'Climate Hardware', 'Deep Tech'],
  },
  lowercarbon: {
    direction: 'Nuclear Fusion & Clean Energy',
    aiCategory: 'AI_HARDWARE',
    techStack: ['Climate Hardware', 'Clean Energy', 'Deep Tech'],
  },
  playground: {
    direction: 'AI Silicon & Photonics',
    aiCategory: 'AI_HARDWARE',
    techStack: ['Engineered Hardware', 'Deep Tech', 'Compute'],
  },
  dcvc: {
    direction: 'Advanced Materials & Manufacturing',
    aiCategory: 'AI_HARDWARE',
    techStack: ['Deep Tech', 'Hard Tech', 'Industrial Science'],
  },
  lux: {
    direction: 'Advanced Materials & Manufacturing',
    aiCategory: 'AI_HARDWARE',
    techStack: ['Frontier Hard Tech', 'Deep Tech', 'Science'],
  },
};

export function mergeAndFilterVcPortfolioItems(
  rawItems: RawVcPortfolioItem[],
  options: {
    countries?: Array<'US' | 'CN'>;
    strictPreSeriesC?: boolean;
    hardTechDirectionFilter?: string;
    maxCount?: number;
  } = {},
): {
  entries: EarlyStageSeedEntry[];
  stats: {
    totalRaw: number;
    hardTechPassed: number;
    preSeriesCPassed: number;
    countryPassed: number;
    mergedUnique: number;
    multiVcOverlapCount: number;
    usCount: number;
    cnCount: number;
    byDirection: Record<string, number>;
    byVc: Record<string, number>;
  };
} {
  const allowedCountries = new Set(options.countries && options.countries.length > 0 ? options.countries : ['US', 'CN']);
  const strictPreC = options.strictPreSeriesC !== false;
  const dirFilter = (options.hardTechDirectionFilter || 'ALL').trim().toLowerCase();
  const maxCount = Math.min(Math.max(options.maxCount ?? 2500, 10), 4000);

  let hardTechPassed = 0;
  let preSeriesCPassed = 0;
  let countryPassed = 0;

  // Phase 1: Group raw rows by normalized company key FIRST so multi-VC co-investments pool their
  // descriptions, tags, locations, websites, and Pre-C disqualification signals before classification.
  interface RawGroup {
    key: string;
    items: RawVcPortfolioItem[];
    disqualifiedByAnyVc: boolean;
  }

  const rawGroups = new Map<string, RawGroup>();
  for (const item of rawItems) {
    const key = normalizeCompanyDedupeKey(item.name, item.websiteUrl);
    if (!key) continue;
    let grp = rawGroups.get(key);
    if (!grp) {
      grp = { key, items: [], disqualifiedByAnyVc: false };
      rawGroups.set(key, grp);
    }
    const preCheck = isPreSeriesCEligible(item);
    if (!preCheck.eligible) {
      grp.disqualifiedByAnyVc = true;
    }
    grp.items.push(item);
  }

  interface ScoredEntry {
    entry: EarlyStageSeedEntry;
    vcSet: Set<string>;
    descScore: number;
  }

  const accepted: ScoredEntry[] = [];
  const usedSlugs = new Set<string>();
  let idxCounter = 0;

  for (const grp of rawGroups.values()) {
    if (strictPreC && grp.disqualifiedByAnyVc) continue;
    preSeriesCPassed += grp.items.length;

    // Pick canonical display record (prefer item with richer description and direct non-VC website)
    const vcSet = new Set<string>();
    const vcIds: string[] = [];
    const allDescs: string[] = [];
    const allSectorHints: string[] = [];
    const allTags: string[] = [];
    let bestName = grp.items[0].name.trim();
    let bestDesc = '';
    let bestUrl = '';
    let bestLocation = '';
    let bestFounded: string | undefined;
    let bestBatch: string | undefined;
    let bestRound: 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B' = 'Seed';
    let country: 'US' | 'CN' | 'OTHER' = 'OTHER';

    const roundOrder: Record<'Pre-Seed' | 'Seed' | 'Series A' | 'Series B', number> = {
      'Pre-Seed': 1,
      Seed: 2,
      'Series A': 3,
      'Series B': 4,
    };

    for (const item of grp.items) {
      vcSet.add(item.vcName);
      if (!vcIds.includes(item.vcId)) vcIds.push(item.vcId);
      const vcDef = VC_SOURCE_REGISTRY.find((v) => v.id === item.vcId);
      const vcRegion = vcDef?.region ?? 'US_CN';

      const cleanDesc = (item.description || '').replace(/\s+/g, ' ').trim();
      if (cleanDesc) {
        allDescs.push(cleanDesc);
        if (cleanDesc.length > bestDesc.length && cleanDesc.length <= 420) {
          bestDesc = cleanDesc;
        }
      }
      if (item.sectorHint?.trim()) allSectorHints.push(item.sectorHint.trim());
      if (Array.isArray(item.tags)) allTags.push(...item.tags);

      // Prefer shorter clean brand name without Inc./LLC suffix
      if (
        item.name.trim().length > 0 &&
        !/\b(inc\.?|llc\.?|ltd\.?)\b/i.test(item.name) &&
        /\b(inc\.?|llc\.?|ltd\.?)\b/i.test(bestName)
      ) {
        bestName = item.name.trim();
      }

      const candidateUrl =
        item.websiteUrl && /^https?:\/\//i.test(item.websiteUrl) ? item.websiteUrl.trim() : '';
      const isVcHost = (u: string) =>
        /qimingvc|hongshan|dcvc|khosla|a16z|foundersfund|yc-oss|ycombinator|lowercarbon|breakthroughenergy|luxcapital|playground\.global|shunwei|idgcapital/i.test(
          u,
        );
      if (candidateUrl) {
        if (!bestUrl || (!isVcHost(candidateUrl) && isVcHost(bestUrl))) {
          bestUrl = candidateUrl;
        }
      }
      if (!bestLocation && item.location?.trim()) bestLocation = item.location.trim();
      if (!bestFounded && item.foundedAt) bestFounded = item.foundedAt;
      if (!bestBatch && item.batch) bestBatch = item.batch;

      const pre = isPreSeriesCEligible(item);
      if (roundOrder[pre.inferredRound] > roundOrder[bestRound] || grp.items.length === 1) {
        bestRound = pre.inferredRound;
      }

      const c = inferUsOrCnCountry({
        name: item.name,
        location: item.location,
        description: item.description,
        websiteUrl: item.websiteUrl,
        countryHint: item.countryHint,
        vcRegion,
      });
      if (c === 'CN' || (c === 'US' && country === 'OTHER')) {
        country = c;
      }
    }

    if (country === 'OTHER' || !allowedCountries.has(country)) continue;
    countryPassed += grp.items.length;

    const mergedDescText = allDescs.join(' ');
    const mergedCoreText = `${bestName} ${mergedDescText}`;
    const isNoise = NON_HARDTECH_NOISE_RE.test(mergedCoreText);

    // Phase 2: Classify Hard Tech direction using the enriched multi-VC metadata
    const cls = classifyHardTechDirection({
      name: bestName,
      description: mergedDescText,
      sectorHint: allSectorHints.join(' '),
      tags: allTags,
    });

    let finalDirection = cls.direction;
    let finalAiCategory: AiCategory = cls.aiCategory;
    let finalTechStack = cls.techStack;
    let acceptAsHardTech = cls.isHardTech;

    if (!acceptAsHardTech && !isNoise) {
      const pureVcId = vcIds.find((id) => Boolean(PURE_HARDTECH_VC_FALLBACK[id]));
      if (pureVcId) {
        const fb = PURE_HARDTECH_VC_FALLBACK[pureVcId];
        // For energy/silicon-focused pure VCs (BEV, Lowercarbon, Playground), accept cleanly;
        // for DCVC/Lux, accept when description is sparse (<40 chars) or non-SaaS engineering
        const looksPureSaasOnly =
          mergedDescText.length >= 40 &&
          /\b(saas|crm|sales|marketing|recruiting|analytics dashboard|customer support|enterprise software|workflow tool|cloud security)\b/i.test(
            mergedDescText,
          ) &&
          !/hardware|robot|chip|silicon|energy|bio|space|material|sensor|physics|quantum|laser|manufactur/i.test(
            mergedDescText,
          );
        if (!looksPureSaasOnly) {
          acceptAsHardTech = true;
          finalDirection = fb.direction;
          finalAiCategory = fb.aiCategory;
          finalTechStack = fb.techStack;
        }
      }
    }

    if (!acceptAsHardTech) continue;

    if (dirFilter && dirFilter !== 'all') {
      const hay = `${finalDirection} ${allSectorHints.join(' ')} ${mergedDescText} ${finalTechStack.join(' ')}`.toLowerCase();
      if (!hay.includes(dirFilter)) continue;
    }

    hardTechPassed += grp.items.length;

    idxCounter += 1;
    let slug = slugifyVcCompany(bestName, idxCounter);
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${idxCounter}`;
    }
    usedSlugs.add(slug);

    const isCn = country === 'CN';
    const vcList = Array.from(vcSet);
    const primaryVc = vcList[0] || 'Early-Stage VC';
    const defaultHq = isCn ? '中国（北京/上海/深圳/杭州）' : 'United States';
    const oneLiner =
      bestDesc.length >= 8
        ? bestDesc.slice(0, 260)
        : isCn
          ? `${bestName}：由 ${vcList.join('、')} 早期投资的「${finalDirection}」方向硬科技项目。`
          : `${bestName}: Early-stage ${finalDirection} hard-tech startup backed by ${vcList.join(', ')}.`;

    const announcedAt =
      bestFounded && /^\d{4}/.test(bestFounded) ? `${bestFounded.slice(0, 4)}-06-01` : '2025-01-15';

    const entry: EarlyStageSeedEntry = {
      slug,
      name: bestName,
      legalEntity: isCn ? `${bestName}（中国早期硬科技主体）` : `${bestName}, Inc.`,
      websiteUrl: bestUrl || grp.items[0].sourceUrl,
      hq: bestLocation || defaultHq,
      country,
      aiCategory: finalAiCategory,
      sector: finalDirection,
      foundedAt: bestFounded?.slice(0, 4) || '2023',
      round: bestRound,
      amountUsd: 0,
      announcedAt,
      investors: vcList,
      oneLiner,
      techStack: finalTechStack.length > 0 ? finalTechStack : ['Hard Tech', 'Deep Tech'],
      productSummary: oneLiner,
      pricingHypothesis:
        finalAiCategory === 'AI_HARDWARE'
          ? '硬件系统/核心器件直销 + 行业大客户定制开发（NRE）与长期维保软件订阅。'
          : '企业级研发/算力/工作流软件年费订阅 + 场景化定制交付。',
      tractionNote: `已获知名早期机构 ${vcList.join('、')} 投资${bestBatch ? `（批次 ${bestBatch}）` : ''}，归属「${finalDirection}」硬科技方向，当前处于 C 轮前早期成长阶段（首家收录来源：${primaryVc}）。`,
    };

    accepted.push({
      entry,
      vcSet,
      descScore: bestDesc.length,
    });
  }

  // Sort: multi-VC backed first, then CN/US balanced high-information records
  const sorted = accepted
    .sort((a, b) => {
      if (b.vcSet.size !== a.vcSet.size) return b.vcSet.size - a.vcSet.size;
      const scoreA = a.descScore + (a.entry.country === 'CN' ? 40 : 0);
      const scoreB = b.descScore + (b.entry.country === 'CN' ? 40 : 0);
      return scoreB - scoreA;
    })
    .slice(0, maxCount);

  const byDirection: Record<string, number> = {};
  const byVc: Record<string, number> = {};
  let usCount = 0;
  let cnCount = 0;
  let multiVcOverlapCount = 0;

  for (const b of sorted) {
    if (b.entry.country === 'CN') cnCount += 1;
    else usCount += 1;
    if (b.vcSet.size >= 2) multiVcOverlapCount += 1;
    byDirection[b.entry.sector] = (byDirection[b.entry.sector] || 0) + 1;
    for (const vc of b.vcSet) {
      byVc[vc] = (byVc[vc] || 0) + 1;
    }
  }

  return {
    entries: sorted.map((b) => b.entry),
    stats: {
      totalRaw: rawItems.length,
      hardTechPassed,
      preSeriesCPassed,
      countryPassed,
      mergedUnique: sorted.length,
      multiVcOverlapCount,
      usCount,
      cnCount,
      byDirection,
      byVc,
    },
  };
}
