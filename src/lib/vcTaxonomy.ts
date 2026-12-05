import type { CompanyRecord } from '../types/starace';

export interface MacroDomainSpec {
  id: string;
  name: string;
  nameEn: string;
  shortNameZh: string;
  shortNameEn: string;
  color: string;
  description: string;
  keywords: RegExp;
  centroidPrompt: string;
}

export interface SubSectorSpec {
  id: string;
  macroDomainId: string;
  name: string;
  nameEn: string;
  /** High-precision primary signals (strong weight) */
  primaryPattern: RegExp;
  /** Secondary supporting context signals */
  secondaryPattern?: RegExp;
  /** Negative guard to prevent false-positive leakage */
  excludePattern?: RegExp;
  /** Base tie-breaking priority (higher = more specific domain claim) */
  specificity: number;
}

export const MACRO_DOMAINS: MacroDomainSpec[] = [
  {
    id: 'ai-silicon',
    name: '芯片与先进半导体',
    nameEn: 'AI Silicon & Semiconductors',
    shortNameZh: '芯片与半导体',
    shortNameEn: 'AI Silicon',
    color: '#a63429',
    description:
      '云端推理与训练芯片、端侧低功耗 NPU、光互联与硅光芯片、先进封装与 Chiplet、数据中心液冷散热，以及半导体 EDA 与设备材料',
    keywords:
      /\basic\b|silicon|photonic|optical interconnect|co-packaged optics|liquid cooling|supernic|chiplet|in-memory compute|edge npu|mlsoc|semiconductor|wafer|foundry|\beda\b|risc-v|fpga|gpu architecture|lithography|半导体|芯片|推理芯片|端侧芯片|硅光|先进封装|光互联|液冷/i,
    centroidPrompt:
      'AI inference ASIC training silicon chiplet edge NPU silicon photonics optical interconnect liquid cooling semiconductor EDA foundry RISC-V',
  },
  {
    id: 'embodied-robotics',
    name: '具身智能与机器人',
    nameEn: 'Embodied AI & Robotics',
    shortNameZh: '具身与机器人',
    shortNameEn: 'Robotics',
    color: '#131327',
    description:
      '通用人形与仿生整机、具身大脑与 VLA 基础模型、机器人仿真训练场、灵巧手、关节/传感器核心部件，以及工业物流与医疗服务机器人',
    keywords:
      /humanoid|embodied|robot|robotics|quadruped|cobot|dexterous|actuator|gripper|tactile sensor|vla\b|teleoperation|sim-to-real|surgical robot|warehouse robot|amr\b|具身智能|人形机器人|机器人|灵巧手|执行器|机械臂|具身大脑|星尘智能/i,
    centroidPrompt:
      'embodied AI humanoid robot bipedal quadruped VLA foundation model robot brain sim-to-real dexterous hand actuator tactile sensor industrial warehouse surgical robotics',
  },
  {
    id: 'ai4s-bio-health',
    name: 'AI4S、生物医药与医疗健康',
    nameEn: 'AI4S, Bio & Healthcare',
    shortNameZh: 'AI4S 与生物医疗',
    shortNameEn: 'AI4S & Bio',
    color: '#0f6e6a',
    description:
      'AI 创新药发现与分子设计、基因编辑与合成生物学、自主实验室自动化、AI4S 物理仿真与新材料、临床 AI 诊疗与智能医疗器械',
    keywords:
      /drug discovery|therapeutics|biotech|biopharma|protein|antibody|genomic|crispr|synthetic bio|wet lab|self-driving lab|microfluidics|pathology|radiology|clinical|healthcare|medical|hospital|patient|diagnostics|pharma|medtech|physics simulation|cfd\b|fea\b|computational chemistry|dft\b|创新药|生物医药|分子设计|自主实验室|科学实验|临床医疗|AI4S|基因编辑|合成生物/i,
    centroidPrompt:
      'AI for science drug discovery protein design gene editing synthetic biology autonomous wet lab microfluidics physics CFD simulation computational materials clinical healthcare diagnostics medtech',
  },
  {
    id: 'ai-infra',
    name: 'AI 基础设施与基础模型',
    nameEn: 'AI Infrastructure & Foundation Models',
    shortNameZh: 'AI 基建与模型',
    shortNameEn: 'AI Infra & Models',
    color: '#2563eb',
    description:
      '基础大模型与前沿架构、推理云与 GPU 算力调度、多模态视频与视觉生成、语音交互与音频模型，以及向量数据库与现代数据栈',
    keywords:
      /foundation model|frontier model|\bllm\b|inference cloud|gpu cloud|gpu cluster|voice ai|speech|tts\b|video generation|world model|multimodal|vector database|lakehouse|postgres|data warehouse|\belt\b|\betl\b|data pipeline|基础模型|大模型|推理云|多模态|语音合成|向量数据库|数据栈/i,
    centroidPrompt:
      'foundation model LLM GPU inference cloud distributed training voice AI audio video generation world model vector database serverless postgres lakehouse data stack',
  },
  {
    id: 'dev-agent',
    name: '开发者工具与 Agent 工程',
    nameEn: 'Developer Tools & Agent Engineering',
    shortNameZh: '开发与 Agent',
    shortNameEn: 'DevTools & Agents',
    color: '#5b3a70',
    description:
      'AI 编程与软件工程智能体、Agent 编排/运行时/MicroVM 沙盒、LLM 评测与可观测性，以及云原生 DevOps 与开发平台',
    keywords:
      /coding agent|code editor|\bide\b|copilot|developer tool|devtool|formal verification|agent framework|agent orchestration|microvm|sandbox|browser use|computer use|llm eval|observability|ci\/cd|serverless deploy|api tooling|开发者工具|代码生成|智能体编排|沙盒|可观测/i,
    centroidPrompt:
      'AI coding IDE autonomous software engineering agent orchestration durable runtime microVM sandbox LLM evaluation observability DevOps cloud deployment API docs',
  },
  {
    id: 'frontier-deeptech',
    name: '商业航天、能源与前沿硬科技',
    nameEn: 'Aerospace, Energy & Frontier Tech',
    shortNameZh: '航天能源与硬科技',
    shortNameEn: 'Frontier Tech',
    color: '#8a6d1d',
    description:
      '商业航天与卫星通信、低空经济与 eVTOL、防务科技、可控核聚变、固态电池与新型储能、氢能地热清洁能源、量子计算、空间计算与 XR 光学、脑机接口（BCI）、智能出行与自动驾驶，以及先进制造新材料',
    keywords:
      /aerospace|satellite|orbital|spacecraft|rocket|propulsion|defense|drone|uav\b|evtol|fusion|nuclear|reactor|solid-state battery|battery|electrolyzer|hydrogen|geothermal|solar|energy storage|carbon capture|quantum|qubit|3d printing|additive manufacturing|laser|metamaterial|smart glasses|waveguide|wearable|bci\b|neural interface|autonomous vehicle|self-driving|商业航天|卫星|无人机|低空经济|防务|核聚变|固态电池|储能|氢能|量子计算|增材制造|空间计算|脑机接口|智能出行|自动驾驶/i,
    centroidPrompt:
      'commercial aerospace satellite rocket defense tech eVTOL low-altitude nuclear fusion solid-state battery hydrogen geothermal clean energy advanced manufacturing 3D printing smart glasses XR brain-computer interface BCI autonomous driving quantum computing',
  },
  {
    id: 'security-fintech',
    name: '安全、合规与金融科技底座',
    nameEn: 'Security, Compliance & Fintech',
    shortNameZh: '安全合规与金融',
    shortNameEn: 'Security & Fintech',
    color: '#3b5998',
    description:
      'AI 安全与大模型防护、云安全与软件供应链安全、合规自动化与身份风控，以及金融科技支付与企业财资 CFO 技术栈',
    keywords:
      /cybersecurity|cloud security|appsec|supply chain security|prompt injection|vulnerability|secrets management|compliance|soc 2|iso 27001|kyc\b|identity verification|fraud|fintech|payments|banking|treasury|spend management|payroll|accounting|insurtech|underwriting|网络安全|云安全|合规自动化|身份认证|金融科技|支付/i,
    centroidPrompt:
      'cybersecurity AI runtime firewall cloud supply chain security compliance automation SOC2 identity KYC fraud fintech payments corporate spend payroll accounting',
  },
  {
    id: 'vertical-apps',
    name: '垂直行业 AI 与企业应用',
    nameEn: 'Vertical AI & Enterprise Apps',
    shortNameZh: '垂直行业与应用',
    shortNameEn: 'Vertical AI',
    color: '#6b7280',
    description:
      '法律 AI 与合同智能、财税审计与专业服务 AI、销售客服与增长营销 AI、企业协同与设计软件，以及供应链、教育与垂直行业 SaaS',
    keywords:
      /legal ai|law firm|contract|tax|audit|customer support|sales|crm\b|marketing|revenue intelligence|gtm\b|collaboration|workspace|design|no-code|website builder|enterprise saas|b2b saas|real estate|proptech|edtech|supply chain|logistics software|retail|ecommerce|法律|财税|客服|营销|协同办公|垂直 SaaS/i,
    centroidPrompt:
      'legal AI contract review tax audit sales GTM customer support marketing enterprise workspace collaboration design no-code vertical industry SaaS',
  },
];

export const MACRO_DOMAIN_BY_ID: Record<string, MacroDomainSpec> = Object.fromEntries(
  MACRO_DOMAINS.map((d) => [d.id, d]),
);

export const MACRO_DOMAIN_BY_NAME: Record<string, MacroDomainSpec> = Object.fromEntries(
  MACRO_DOMAINS.map((d) => [d.name, d]),
);

/**
 * 51 Atomic Single-Thesis Institutional VC Sub-Sectors across 8 Macro Domains.
 * Refined via Red-Team vs. Blue-Team adversarial institutional VC taxonomy audit:
 * every track maps to an independent partner thesis, buyer persona, regulatory
 * regime, and commercialization cycle (e.g. Spatial Computing, BCI, and Autonomous
 * Mobility are strictly separated into three distinct tracks).
 */
export interface TaxonomyAdversarialDecision {
  id: string;
  legacyBucketZh: string;
  redTeamMergeCaseZh: string;
  blueTeamVcSplitCaseZh: string;
  verdict: 'SPLIT' | 'KEEP_ATOMIC';
  resultingTracksZh: string[];
}

export const TAXONOMY_ADVERSARIAL_DECISIONS: TaxonomyAdversarialDecision[] = [
  {
    id: 'adv-01-spatial-bci-mobility',
    legacyBucketZh: '空间计算、脑机与智能出行',
    redTeamMergeCaseZh: '合并派认为三者都属于“下一代人机交互与终端载体”，放在一起可以减少目录层数。',
    blueTeamVcSplitCaseZh:
      '专业机构投资派反驳：空间计算（光波导/Micro-OLED 消费光学供应链）、脑机接口（神经外科植入/NMPA&FDA 三类器械临床周期）与智能出行（车规级量产/智驾里程与城市场景牌照）在技术栈、审批路径、资本周期与退出通道上完全正交，硬拼会导致机构尽调基准失真。',
    verdict: 'SPLIT',
    resultingTracksZh: ['空间计算、AR 光学与 AI 可穿戴', '脑机接口（BCI）与神经科技', '智能出行与自动驾驶'],
  },
  {
    id: 'adv-02-evtol-defense',
    legacyBucketZh: '无人机与低空防务科技',
    redTeamMergeCaseZh: '合并派认为 eVTOL、商用无人机与防务无人系统共用飞控与电推技术底座。',
    blueTeamVcSplitCaseZh:
      '专业机构派指出：防务科技（Anduril/Shield AI/Helsing/Castelion）走国防采购预算与反无人机/自主拦截逻辑，而低空经济与 eVTOL（Joby/SkyDrive/峰飞/亿航）走适航取证（FAA/CAAC）与城际物流/载人运营商业账本，合规、LP 资金属性与估值体系截然不同。',
    verdict: 'SPLIT',
    resultingTracksZh: ['低空经济、eVTOL 与商用无人机', '防务科技与自主安全系统'],
  },
  {
    id: 'adv-03-battery-clean-energy',
    legacyBucketZh: '新型储能、固态电池与清洁能源',
    redTeamMergeCaseZh: '合并派倾向归口到广义 Climate Tech / 新能源大筐。',
    blueTeamVcSplitCaseZh:
      '电化学电池与电网储能（固态电池/钠电/长时储能，拼能量密度 Wh/kg、循环寿命与度电成本）与氢能/地热/碳捕集（电解槽催化剂、增强型地热钻探、绿氢化工装置）分属不同工程学科与项目融资结构，拆分后券商行研与科研基准可精准对齐。',
    verdict: 'SPLIT',
    resultingTracksZh: ['固态电池、钠电与新型储能', '氢能、地热与碳捕集清洁能源'],
  },
  {
    id: 'adv-04-surgical-service-robots',
    legacyBucketZh: '医疗手术与商用服务机器人',
    redTeamMergeCaseZh: '合并派认为两者都面向非工业场景的人机协作。',
    blueTeamVcSplitCaseZh:
      '手术与康复机器人本质是高壁垒医疗器械（临床试验+医院招采+耗材复购），而送餐/末端配送/商用服务机器人（Bear Robotics/Neubility/Telexistence）拼单台 BOM 回本周期与餐饮零售连锁规模复制，投资人完全是两拨人。',
    verdict: 'SPLIT',
    resultingTracksZh: ['手术与医疗康复机器人', '商用服务与末端配送机器人'],
  },
  {
    id: 'adv-05-workspace-vertical-saas',
    legacyBucketZh: '企业协同、设计与垂直行业软件',
    redTeamMergeCaseZh: '合并派认为都属于 B2B 软件与应用层。',
    blueTeamVcSplitCaseZh:
      '横向协同/知识检索/设计工具（Notion/Figma/Glean，拼 PLG 渗透率与席位扩张）与供应链/教育/人力/地产等垂直行业 SaaS（深度嵌入行业 ERP 与交易流，拼行业 Take-rate 与留存）商业模型差异极大，拆分后避免沦为“杂物间”。',
    verdict: 'SPLIT',
    resultingTracksZh: ['企业协同、知识检索与设计软件', '供应链、教育、人力与垂直行业 SaaS'],
  },
  {
    id: 'adv-06-security-fintech',
    legacyBucketZh: '安全、合规与金融科技底座（4 条单主线赛道）',
    redTeamMergeCaseZh: '红方质疑是否需要再拆出“频谱安全/零信任硬件”等更小颗粒度赛道。',
    blueTeamVcSplitCaseZh:
      '蓝方反证：当前 AI 安全、云与供应链安全、合规与身份风控、金融科技与企业财资 4 条赛道已严格单主线且项目密度均衡，再过度细分会制造空壳节点，维持 4 条原子赛道并强化以色列网安关键词匹配即可。',
    verdict: 'KEEP_ATOMIC',
    resultingTracksZh: ['AI 安全与大模型防护', '云安全与软件供应链安全', '合规自动化与身份风控', '金融科技、支付与企业财资'],
  },
];

export const SUB_SECTORS: SubSectorSpec[] = [
  // ==================== 1. 芯片与先进半导体 (7 atomic tracks) ====================
  {
    id: 'silicon-cloud-inference',
    macroDomainId: 'ai-silicon',
    name: '云端推理与训练芯片',
    nameEn: 'Cloud AI Inference & Training ASICs',
    primaryPattern:
      /\b(etched|positron|matx|taalas|groq|cerebras|tenstorrent|furiosa|furiosaai|rebellions|d-matrix|sambanova|cambricon|biren|moore threads|enflame|rivos|ventanna)\b|transformer asic|inference chip|inference asic|ai accelerator|training chip|wafer-scale|systolic array|tensor contraction|sram.*asic|npu.*(server|cloud|enterprise|llm)|data center.*(asic|chip|silicon)|ai inference.*(asic|silicon|npu)|推理芯片|训练芯片|云端算力芯片|通用 GPU/i,
    secondaryPattern: /\basic\b|hbm3|hbm4|fp4|fp8|tensor core|ai chip|ai silicon/i,
    excludePattern:
      /smart glasses|wearable|edge npu|edge[- ]ai|edge & pc|on-device|microcontroller|iot\b|camera.*chip|smart utilities|under 5 watts|liquid cooling|silicon photonics|optical interconnect/i,
    specificity: 95,
  },
  {
    id: 'silicon-edge-npu',
    macroDomainId: 'ai-silicon',
    name: '端侧与边缘 AI 芯片',
    nameEn: 'Edge & On-Device AI Chips',
    primaryPattern:
      /\b(hailo|sima\.ai|deepx|axelera|encharge ai|kneron|syntiant|mythic|ambiq|efinix|memryx|blaize|femtosense|azimuth ai|applied brain research|greenwaves|eta compute|brainchip|houmo)\b|edge npu|edge[- ]ai.*(chip|processor|soc|silicon|accelerator|npu|system-on-chip)|edge & pc ai|on-device.*(chip|silicon|npu|processor)|mlsoc|ml-soc|tinyml.*chip|ultra-low-power.*(chip|npu|silicon)|low-power.*(npu|ai chip)|embedded.*(npu|ai chip)|automotive.*soc|in-memory comput.*edge|端侧芯片|边缘芯片|端侧 AI 芯片|低功耗 NPU|存算一体/i,
    secondaryPattern:
      /edge inference.*(chip|silicon|watt)|milliwatt|tops\/w|microcontroller|mcu\b|sensor chip|isp\b|neuromorphic.*chip/i,
    excludePattern: /wet\s?-?lab|robot.*automate|hospital|clinical|insulin|hormone/i,
    specificity: 98,
  },
  {
    id: 'silicon-optical-interconnect',
    macroDomainId: 'ai-silicon',
    name: '光互联与硅光芯片',
    nameEn: 'Silicon Photonics & Optical Interconnect',
    primaryPattern:
      /\b(ayar labs|celestial ai|lightmatter|avicen|xscape photonics|quintessent|dustphotonics|ranovus|nubia|nubias|enfabrica|astera)\b|silicon photonics|optical interconnect|co-packaged optics|\bcpo\b|optical engine|photonic.*interconnect|optical transceiver|1\.6t.*optic|800g.*optic|linear.*pluggable.*optic|\blpo\b|supernic|laser.*interconnect|硅光|光互联|光互连|光模块|共封装光学/i,
    secondaryPattern: /transceiver|interconnect fabric|photonic chip|optical networking/i,
    excludePattern: /liquid cooling|two-phase.*cool|immersion cooling/i,
    specificity: 99,
  },
  {
    id: 'silicon-advanced-packaging',
    macroDomainId: 'ai-silicon',
    name: '先进封装与 Chiplet',
    nameEn: 'Advanced Packaging, UCIe & Chiplet',
    primaryPattern:
      /\b(eliyan|blue cheetah|d-matrix.*chiplet|baya systems|kandou|proteantecs|glass substrate)\b|advanced packaging|\bchiplet\b|\bucie\b|\bcowos\b|2\.5d packaging|3d packaging|hybrid bonding|wafer-level packaging|interposer|die-to-die|\bd2d\b|cxl\b.*memory|substrate.*packaging|先进封装|芯粒|异构集成|玻璃基板|晶圆级封装/i,
    secondaryPattern: /ic packaging|chip packaging|package substrate|hbm.*stacking/i,
    excludePattern: /liquid cooling|silicon photonics|drug|biotech/i,
    specificity: 98,
  },
  {
    id: 'silicon-liquid-cooling',
    macroDomainId: 'ai-silicon',
    name: '数据中心液冷与热管理',
    nameEn: 'Data Center Liquid Cooling & Thermal',
    primaryPattern:
      /\b(accelsius|jetcool|corintis|frore|zutacore|chilldyne|liquidstack|submer|grc cooling|iceotope)\b|liquid cooling|two-phase.*cool|immersion cooling|direct-to-chip.*cool|cold plate|microfluidic cooling|thermal management.*(data center|chip|gpu|server|rack)|rack.*cooling|dielectric.*cool|液冷|浸没式液冷|冷板液冷|数据中心散热|热管理/i,
    secondaryPattern: /data center.*thermal|heat dissipation.*chip|server cooling/i,
    specificity: 99,
  },
  {
    id: 'silicon-eda-design',
    macroDomainId: 'ai-silicon',
    name: '半导体 EDA 与芯片设计工具',
    nameEn: 'Semiconductor EDA & Chip Design Tools',
    primaryPattern:
      /\b(partcl|silogy|chiplytics|sifive|cadence|synopsys|ricursive|chipagents|primisai|rapid silicon)\b|\beda\b|electronic design automation|chip design|design a chip|chip developers|\brisc-v\b|rtl\b.*(design|verif|ai)|verilog|formal verification.*(chip|hardware|rtl)|physical design.*chip|tape-out.*software|fpga.*toolchain|芯片设计工具|数字前端|模拟 EDA|EDA/i,
    secondaryPattern: /fabless.*design|ic design|hardware verification|ip core.*silicon/i,
    excludePattern: /drug|biotech|clinical|hospital|fintech|legal|robotics|lithography|wafer fab/i,
    specificity: 94,
  },
  {
    id: 'silicon-equipment-materials',
    macroDomainId: 'ai-silicon',
    name: '半导体设备、晶圆与基础材料',
    nameEn: 'Semiconductor Equipment, Fab & Materials',
    primaryPattern:
      /\b(inversion semiconductor|mobius materials|asml|applied materials|lam research|naura|amec)\b|lithography|euv\b|wafer|chip fabrication|chip fab|semiconductor equipment|metrology|etching|epitaxy|compound semiconductor|\bgan\b.*(power|semi|chip)|\bsic\b.*(power|semi|wafer)|silicon carbide|gallium nitride|photomask|photoresist|microelectronics|semiconductor|半导体设备|光刻机|光刻胶|晶圆制造|刻蚀|第三代半导体|碳化硅|氮化镓|集成电路/i,
    secondaryPattern: /wafer foundry|analog chip|power semiconductor|cmos\b|transistor|\bfpga\b/i,
    excludePattern:
      /drug|biotech|clinical|hospital|healthcare|fintech|insurance|real estate|legal|law firm|robotics|robot\b|agriculture|crop|battery|anode|gpu cloud|inference cloud|hyperbolic/i,
    specificity: 88,
  },

  // ==================== 2. 具身智能与机器人 (7 atomic tracks) ====================
  {
    id: 'robotics-humanoid-oem',
    macroDomainId: 'embodied-robotics',
    name: '通用人形与仿生整机',
    nameEn: 'Humanoid & Bipedal Robot OEMs',
    primaryPattern:
      /\b(figure ai|1x technologies|agility robotics|apptronik|sanctuary ai|unitree|agibot|galbot|fourier|sunday robotics|neura robotics|mentee robotics|kepler|booster robotics|engineai|magiclab|limx dynamics|boston dynamics|persona ai|clone robotics|astribot)\b|星尘智能|智元机器人|宇树科技|银河通用|傅利叶|逐际动力|星动纪元|众擎机器人|松延动力|加速进化|humanoid|bipedal robot|quadruped|legged robot|general-purpose robot|android robot|人形机器人|仿生机器人|四足机器人|双足机器人/i,
    secondaryPattern: /locomotion|whole-body control|robot body|embodied hardware/i,
    excludePattern:
      /\b(skild ai|physical intelligence|covariant|field ai|generalist ai|genesis ai|outworld labs|kaiwang data)\b/i,
    specificity: 98,
  },
  {
    id: 'robotics-brain-vla',
    macroDomainId: 'embodied-robotics',
    name: '具身大脑与 VLA 基础模型',
    nameEn: 'Embodied Brain & VLA Foundation Models',
    primaryPattern:
      /\b(physical intelligence|skild ai|covariant|field ai|generalist ai|spirit ai|x square|robotera|luffy ai|dyna robotics|general robotics|physical superintelligence)\b|自变量机器人|千寻智能|星海图|vision-language-action|\bvla\b|robot foundation model|embodied.*brain|embodied.*model|robot.*policy|embodied intelligence.*software|adaptive control.*robot|manipulation policy|具身大脑|具身大模型|机器人大模型|具身基础模型/i,
    secondaryPattern: /robotic.*foundation|imitation learning|embodied ai|physical ai.*model/i,
    excludePattern: /tactile sens|actuators? for|wet\s?-?lab|simulation platform|sim-to-real.*engine/i,
    specificity: 98,
  },
  {
    id: 'robotics-sim-data',
    macroDomainId: 'embodied-robotics',
    name: '机器人仿真与世界训练场',
    nameEn: 'Robotics Simulation, Teleop & Data Infra',
    primaryPattern:
      /\b(genesis ai|outworld labs|kaiwang data|lightwheel|isaac sim|mujoco|simready|teleop ai|roboverse)\b|sim-to-real|robotics? simulation|robot simulation|robot training.*(data|environment|platform)|teleoperation.*robot|data infrastructure for embodied|embodied.*dataset|synthetic.*robot.*data|physics engine.*robot|机器人仿真|具身数据|遥操作数据|虚拟训练场/i,
    secondaryPattern: /robot learning.*data|digital twin.*robot|teleop.*data/i,
    excludePattern: /tactile sens|actuators? for|wet\s?-?lab/i,
    specificity: 99,
  },
  {
    id: 'robotics-dexterous-hands',
    macroDomainId: 'embodied-robotics',
    name: '灵巧手与末端执行器',
    nameEn: 'Dexterous Hands & End-Effectors',
    primaryPattern:
      /\b(shadow robot|tesollo|dexrobot|psyonic|sharpa|wujie|linkerbot|inspire-robots|灵心巧手|因时机器人|傲意科技|兆威机电.*灵巧手)\b|dexterous hand|robotic hand|robot hand|robotic gripper|end[- ]effector|articulated finger|prosthetic hand|bionic hand|anthropomorphic hand|灵巧手|仿生手|末端执行器|机械手爪/i,
    secondaryPattern: /finger.*actuation|tendon.*hand|multi-finger.*robot/i,
    excludePattern: /humanoid|bipedal|quadruped|wet\s?-?lab/i,
    specificity: 100,
  },
  {
    id: 'robotics-actuators-sensors',
    macroDomainId: 'embodied-robotics',
    name: '机器人关节、传感器与核心部件',
    nameEn: 'Actuators, Tactile Sensors & Core Parts',
    primaryPattern:
      /\b(paxini|mosense|yimu tech|open actuation|hemlock|preload|tactile robotics|gelsight|帕西尼|他山科技|坤维科技|宇立仪器|蓝点触控)\b|tactile sens|tactile skin|tactile dataset|force[- ]torque|force data.*physical ai|actuators?.*(physical ai|robot)|robotic actuators?|motors? (&|and) actuators?|harmonic drive|planetary roller|quasi-direct drive|qdd actuator|tendon actuator|servo motor.*robot|joint module|magnetics for robotics|multisensory.*physical ai|执行器|减速器|行星滚柱丝杠|丝杠|触觉传感|电子皮肤|六维力|核心零部件|机器人关节/i,
    secondaryPattern: /haptic.*robot|motor controller.*robot|force.*sens.*robot/i,
    excludePattern: /humanoid|bipedal|quadruped|dexterous hand|robotic hand|wet\s?-?lab/i,
    specificity: 99,
  },
  {
    id: 'robotics-surgical-rehab',
    macroDomainId: 'embodied-robotics',
    name: '手术与医疗康复机器人',
    nameEn: 'Surgical & Rehabilitation Robotics',
    primaryPattern:
      /\b(apricity robotics|most robotic|intuitive surgical|distalmotion|monarch|cmr surgical|vicarious surgical|axiles bionics|procept|auris health)\b|手术机器人|康复机器人|外骨骼|医疗机器人|假肢机器人|surgical robot|surgery robot|medical robot|healthcare robot|clinical robot|rehabilitation robot|exoskeleton|endoscopy robot|dental robot|hospital robot|bionic prosthesis|prosthetic ankle/i,
    secondaryPattern: /minimally invasive.*robot|assistive medical robot|orthopedic robot/i,
    specificity: 98,
  },
  {
    id: 'robotics-commercial-service',
    macroDomainId: 'embodied-robotics',
    name: '商用服务与末端配送机器人',
    nameEn: 'Commercial Service & Delivery Robotics',
    primaryPattern:
      /\b(bear robotics|richtech|serve robotics|coco robotics|starship technologies|neolix|neubility|telexistence|pudu robotics|keenon|robros)\b|服务机器人|家庭机器人|配送机器人|餐饮机器人|零售机器人|无人配送|delivery robot|autonomous delivery|service robot|companion robot|kitchen robot|food robot|barista robot|home robot|household robot|robotic household|consumer robot|retail.*robot/i,
    secondaryPattern: /hospitality robot|care robot|last-mile.*robot|restocking robot/i,
    excludePattern: /surgical|exoskeleton|prosthetic|clinical/i,
    specificity: 97,
  },
  {
    id: 'robotics-industrial-field',
    macroDomainId: 'embodied-robotics',
    name: '工业、物流与特种作业机器人',
    nameEn: 'Industrial, Logistics & Field Robotics',
    primaryPattern:
      /\b(foundry robotics|cosmic robotics|standard bots|bright machines|dexterity|gecko robotics|bedrock robotics|carbon robotics|burro|monarch tractor|locus robotics|symbotic|exotec|robust\.ai)\b|warehouse robot|fulfillment robot|logistics robot|autonomous mobile robot|\bamr\b|industrial robot|cobot|collaborative robot|welding robot|palletizing|picking robot|agricultural robot|farm robot|weeding robot|construction robot|autonomous construction|mining robot|inspection robot|underwater robot|maritime robot|cleaning robot|lawn robot|waste manipulation|factory automation.*robot|工业机器人|协作机器人|物流机器人|仓储机器人|农业机器人|巡检机器人|特种机器人/i,
    secondaryPattern: /robotics|robotic automation|autonomous robot|robot fleet|robotic system/i,
    excludePattern:
      /surgical|hospital|rehab|exoskeleton|humanoid|drone|uav\b|cuas|rpa\b|software bot|wet\s?-?lab|laboratory/i,
    specificity: 88,
  },

  // ==================== 3. AI4S、生物医药与医疗健康 (6 atomic tracks) ====================
  {
    id: 'ai4s-autonomous-labs',
    macroDomainId: 'ai4s-bio-health',
    name: '自主实验室与科学实验自动化',
    nameEn: 'Autonomous Labs & Wet-Lab Automation',
    primaryPattern:
      /\b(emerald cloud lab|strateos|lila sciences|periodic labs|tetsuwan|automata|opentrons|culture biosciences|benchling|synthace|deepcell|monomer bio|petrichor|primordiant|halmos labs|ordo labs|adaptyv|metalcraft|rekursiv\.ai)\b|self-driving lab|autonomous lab|wet\s?-?labs?|(automated|robotic|cloud)\s+lab(oratory|s)?|lab(oratory)?\s+(automation|infrastructure|software)|scientific experiment|physical experiment|experimental science|high-throughput screening|microfluidics|biofoundry|automated synthesis|liquid handling|lab-on-a-chip|electronic lab notebook|\beln\b|\blims\b|ai scientist|robot scientists?|autonomous research|自主实验室|湿实验|实验自动化|科学实验|高通量筛选|微流控/i,
    secondaryPattern: /assay automation|bioreactor|benchtop.*lab|scientific workflow|agentic biology/i,
    excludePattern:
      /\b(sakana ai|chai discovery|cradle|helixon|isomorphic labs|evolutionaryscale|bioptimus)\b/i,
    specificity: 99,
  },
  {
    id: 'ai4s-gene-synbio',
    macroDomainId: 'ai4s-bio-health',
    name: '基因编辑与合成生物学',
    nameEn: 'Gene Editing & Synthetic Biology',
    primaryPattern:
      /\b(ginkgo|zymergen|beam therapeutics|prime medicine|mammoth biosciences|metagenomi|arbor biotechnologies|profluent|colossal|insitro.*gene|whitelab genomics|crispr therapeutics|editas|intellia|basecamp research)\b|gene editing|gene therapy|\bcrispr\b|base editing|prime editing|epigenetic editing|\brna\b.*(editing|therap)|mrna\b|cell therapy|car-t|synthetic biology|synbio|metabolic engineering|cell engineering|dna synthesis|genome engineering|基因编辑|基因治疗|合成生物|细胞治疗|核酸药物/i,
    secondaryPattern: /genomics.*engineer|microbial.*fermentation|enzyme engineering|酶工程/i,
    excludePattern: /lab automation|self-driving lab|autonomous lab/i,
    specificity: 99,
  },
  {
    id: 'ai4s-drug-discovery',
    macroDomainId: 'ai4s-bio-health',
    name: 'AI 创新药与分子设计',
    nameEn: 'AI Drug Discovery & Molecular Design',
    primaryPattern:
      /\b(isomorphic labs|chai discovery|evolutionaryscale|bioptimus|cradle|helixon|generate biomedicines|xaira|insilico|recursion|formation bio|latent labs|boltz|absci|exscientia|relay therapeutics|insitro|superluminal|terray|big hat|noetik|nxtcure|trellis bioscience|xtalpi|晶泰科技|华深智药|英矽智能)\b|drug discovery|generative biology|protein design|protein folding|protein language|antibody design|antibody|small molecule|molecular design|therapeutics|biologics|biopharma|preclinical|oncology.*(ai|therap|drug)|immunology|peptide|创新药|药物发现|蛋白质设计|抗体设计|小分子/i,
    secondaryPattern:
      /biotech|pharma|target discovery|biomolecular|genomics|proteomics|metabolomics|cro\b.*therapeutics/i,
    excludePattern: /lab automation|laboratory automation|self-driving lab|autonomous lab|crispr|gene editing/i,
    specificity: 97,
  },
  {
    id: 'ai4s-physics-materials',
    macroDomainId: 'ai4s-bio-health',
    name: 'AI4S 物理仿真与新材料发现',
    nameEn: 'AI4S Physics Simulation & Materials',
    primaryPattern:
      /\b(physicsx|orbital materials|kobold metals|luminary cloud|beyondmath|pasteur labs|cuspai|radical ai|mat3ra|citrine informatics|exo matter|enki|earth ai|chempilot|vorelios|dp technology|deepprinciple|深势科技|深度原理)\b|physics simulation|neural physics|understands physics|\bcfd\b|\bfea\b|finite element|computational fluid|computational chemistry|computational material|materials discovery|material discovery|novel.*materials\/molecules|crystal structure|catalyst discovery|atomic diffusion|\bdft\b|density functional|scientific computing|weather ai|climate model|geological ai|mineral exploration|scientific ai|ai for science|\bai4s\b|物理仿真|流体仿真|计算材料|新材料发现|材料\s*AI|AI\s*材料|材料研发|材料计算|科学计算/i,
    secondaryPattern:
      /molecular dynamics|multiphysics|surrogate model|digital twin.*physics|material science/i,
    excludePattern: /protein|antibody|biolog|drug discovery|therapeutics|\b(lila sciences|periodic labs)\b/i,
    specificity: 96,
  },
  {
    id: 'ai4s-clinical-imaging',
    macroDomainId: 'ai4s-bio-health',
    name: '临床 AI 诊疗与医学影像',
    nameEn: 'Clinical AI, Diagnostics & Medical Imaging',
    primaryPattern:
      /\b(abridge|hippocratic ai|nabla|tempus|openevidence|heidi health|ambience healthcare|viz\.ai|aidoc|paige|pathai|rad ai|ezra|heartflow|natera|biotia)\b|clinical documentation|clinical ai|clinical decision|clinical trial|clinical data|clinical metagenomics|medical imaging|radiology|pathology|diagnostics|diagnostic|ambient scribe|physician.*ai|oncology.*diagnostic|临床诊疗|临床 AI|医疗影像|医学影像|病理诊断|辅助诊断/i,
    secondaryPattern: /clinical workflow|ehr\b.*ai|emr\b.*ai|radiologist|pathologist/i,
    excludePattern:
      /\b(bioptimus|isomorphic labs|chai discovery|evolutionaryscale)\b|drug discovery|protein design|antibody|crispr|surgical robot|wet\s?-?lab/i,
    specificity: 95,
  },
  {
    id: 'ai4s-digital-medtech',
    macroDomainId: 'ai4s-bio-health',
    name: '数字医疗与智能医疗器械',
    nameEn: 'Digital Health & Smart MedTech',
    primaryPattern:
      /\b(commure|sword health|midstream health|clair health|cequr|nphase|harbor.*cro|hike medical|oura|whoop|dexcom)\b|digital health|telehealth|telemedicine|patient care|healthcare|hospital|nursing|medical device|medtech|cardiology|neurology|mental health|health tech|care delivery|insulin delivery|hormone monitor|orthotics|remote patient|chronic care|数字医疗|医疗器械|医院管理|慢病管理|互联网医疗|健康科技/i,
    secondaryPattern: /medical|health|clinic|doctor|caregiver|biomedical|patient/i,
    excludePattern:
      /\b(bioptimus|isomorphic labs|chai discovery|evolutionaryscale)\b|drug discovery|protein design|antibody|crispr|surgical robot|healthcare robot|medical robot|wet\s?-?lab/i,
    specificity: 90,
  },

  // ==================== 4. AI 基础设施与基础模型 (5 atomic tracks) ====================
  {
    id: 'infra-foundation-models',
    macroDomainId: 'ai-infra',
    name: '基础大模型与前沿架构',
    nameEn: 'Foundation Models & Frontier Architectures',
    primaryPattern:
      /\b(openai|anthropic|claude|mistral|cohere|xai|deepseek|zhipu|moonshot|kimi|minimax|baichuan|stepfun|01\.ai|sakana ai|liquid ai|ai21|aleph alpha|poolside|safe superintelligence|thinking machines|essential ai|scale ai|snorkel|turing|surge ai|mercor|epsilab|olam labs|modelbest)\b|智谱|月之暗面|深度求索|阶跃星辰|稀宇科技|面壁智能|foundation model|frontier model|frontier lab.*model|large language model|reasoning model|state-space model|linear attention|liquid neural|synthetic data|data labeling|rlhf|rl environments|post-training|model alignment|基础大模型|大模型|前沿模型|合成数据|数据标注/i,
    secondaryPattern: /pre-training|fine-tuning|open-weight|open source llm|model weights/i,
    excludePattern: /drug|protein|clinical|hospital|robot|chip|silicon|wet\s?-?lab/i,
    specificity: 90,
  },
  {
    id: 'infra-inference-compute',
    macroDomainId: 'ai-infra',
    name: '推理云与 GPU 算力集群',
    nameEn: 'Inference Cloud & GPU Orchestration',
    primaryPattern:
      /\b(modal|lambda|together ai|fireworks|runpod|replicate|baseten|coreweave|crusoe|nebius|nscale|fal|siliconflow|prime intellect|anyscale|ray|lepton|modular|vllm|tensorrt|sglang|skypilot|run:ai|cast ai|fluidstack|voltage park|sf compute|rightnow.*kernel|openlake|hyperbolic|infini-ai)\b|硅基流动|无问芯穹|inference cloud|gpu cloud|gpu cluster|gpu kernel|serverless gpu|model serving|inference engine|distributed training|compute cluster|ai cloud|h100|b200|cuda.*optim|kernel optimization|gpu orchestration|deploy models.*real time|推理云|算力调度|GPU 云|算力集群/i,
    secondaryPattern: /ai infrastructure|compute infrastructure|cloud gpu|inference latency/i,
    specificity: 94,
  },
  {
    id: 'infra-multimodal-video',
    macroDomainId: 'ai-infra',
    name: '多模态视频与视觉生成',
    nameEn: 'Multimodal Video, Image & World Models',
    primaryPattern:
      /\b(runway|midjourney|pika|luma|kling ai|heygen|synthesia|world labs|black forest labs|flux|ideogram|krea|twelvelabs|captions|deep render|shengshu|生数科技|可灵|爱诗科技)\b|video generation|video ai|image generation|diffusion model|world model|3d generation|gaussian splatting|creative media|generative media|avatar ai|visual generation|multimodal generative|视频生成|图像生成|世界模型|3D 生成|多模态视觉/i,
    secondaryPattern: /multimodal|generative video|generative image|computer vision.*generat/i,
    excludePattern: /voice ai|text-to-speech|\btts\b|speech-to-text/i,
    specificity: 93,
  },
  {
    id: 'infra-voice-audio',
    macroDomainId: 'ai-infra',
    name: '语音交互与音频基础模型',
    nameEn: 'Voice AI & Audio Foundation Models',
    primaryPattern:
      /\b(elevenlabs|deepgram|cartesia|assemblyai|rime|hume|suno|udio|descript|wiz\.ai|vapi|retell|bland ai|speechmatics|playht)\b|voice ai|text-to-speech|\btts\b|speech-to-text|\basr\b|audio ai|voice agent|voice synthesis|music generation|dubbing|conversational voice|speech recognition|audio model|语音合成|语音交互|语音大模型|音频 AI|AI 音乐/i,
    secondaryPattern: /generative audio|real-time voice|voice clone|acoustic model/i,
    specificity: 95,
  },
  {
    id: 'infra-data-databases',
    macroDomainId: 'ai-infra',
    name: '数据基础设施与现代数据库',
    nameEn: 'AI Data Stack & Modern Databases',
    primaryPattern:
      /\b(databricks|snowflake|clickhouse|supabase|neon|planetscale|pinecone|weaviate|qdrant|milvus|zilliz|lancedb|turbopuffer|neo4j|kuzu|upstash|redis|duckdb|motherduck|fivetran|airbyte|dbt|cockroachdb|timescale|chroma|contextual ai|chalk|bauplan|confluent|redpanda|starburst|materialize)\b|vector database|serverless postgres|data lakehouse|data warehouse|data pipeline|\belt\b|\betl\b|streaming data|graph database|time-series database|iceberg|rag.*database|rag 2\.0|feature store|modern database|向量数据库|数据库|数据湖仓|数据管道|数据栈/i,
    secondaryPattern: /\bpostgres\b|\bsql\b.*engine|database|data infrastructure|data engineering/i,
    specificity: 91,
  },

  // ==================== 5. 开发者工具与 Agent 工程 (4 atomic tracks) ====================
  {
    id: 'dev-coding-swe',
    macroDomainId: 'dev-agent',
    name: 'AI 编程与软件工程智能体',
    nameEn: 'AI Coding, IDE & SWE Agents',
    primaryPattern:
      /\b(cursor|anysphere|cognition|devin|replit|windsurf|codeium|sourcegraph|warp|qodo|codium|magic\.dev|augment code|factory\.ai|cosine|coderabbit|graphite|linear|lovable|bolt\.new|stackblitz|v0|harmonic|lean 4)\b|ai coding|coding agent|code editor|code generation|software engineering agent|\bswe\b.*agent|code review|formal verification|spec-driven|copilot.*code|automated testing|unit test.*ai|developer ide|\bide\b|代码生成|AI 编程|编程智能体|形式化验证/i,
    secondaryPattern: /codebase|pull request|monorepo|debugging|compiler.*dev|software development/i,
    excludePattern: /sales|travel|clinical|hospital|drug/i,
    specificity: 93,
  },
  {
    id: 'dev-agent-runtime',
    macroDomainId: 'dev-agent',
    name: 'Agent 编排、运行时与沙盒',
    nameEn: 'Agent Orchestration, Runtime & Sandboxes',
    primaryPattern:
      /\b(temporal|langchain|langgraph|llamaindex|crewai|autogen|dify|n8n|zapier|make\.com|prefect|e2b|daytona|browser use|browserbase|steel\.dev|composio|arcade\.dev|manus|h company|adept|imbu|induced|gumloop|relevance ai|fixie|dust|topos)\b|agent orchestration|agent framework|agent swarm|multi-agent|agent runtime|agent infrastructure|microvm|agent sandbox|computer use|browser automation|browser agent|durable execution|workflow engine|workflow automation|\bmcp\b|model context protocol|agentic platform|agentic workflow|autonomous agent|ai agent.*platform|智能体编排|Agent 平台|工作流引擎|微虚拟机|沙盒/i,
    secondaryPattern: /ai agents?|autonomous agents?|tool calling|orchestration layer/i,
    excludePattern:
      /customer support|sales|marketing|legal|law firm|clinical|hospital|drug|robot|security|fintech|bank|insurance|delivery vehicle/i,
    specificity: 86,
  },
  {
    id: 'dev-eval-observability',
    macroDomainId: 'dev-agent',
    name: 'AI 评测与可观测性',
    nameEn: 'LLM Eval, Tracing & Observability',
    primaryPattern:
      /\b(arize|braintrust|helicone|langsmith|langfuse|galileo|patronus|weights & biases|wandb|comet|monte carlo|sentry|posthog|datadog|amplitude|pagerduty|humanloop|confident ai|ragas)\b|llm eval|ai evaluation|model evaluation|observability|\bapm\b|llm tracing|agent tracing|monitoring.*(ai|llm|model)|data observability|benchmark.*llm|evals platform|可观测|模型评测|大模型评测|链路追踪/i,
    secondaryPattern: /telemetry|logging|tracing|model monitoring|eval framework/i,
    excludePattern: /clinical|hospital|drug|fintech|bank|robot|travel|sales/i,
    specificity: 91,
  },
  {
    id: 'dev-cloud-devops',
    macroDomainId: 'dev-agent',
    name: '云原生 DevOps 与开发工具',
    nameEn: 'Cloud DevOps & Developer Platforms',
    primaryPattern:
      /\b(vercel|netlify|railway|render|fly\.io|launchdarkly|mintlify|postman|resend|workos|clerk|stytch|dagger|buildkite|harness|pulumi|daqstra|supabase.*auth|cloudflare)\b|feature flag|\bpaas\b|serverless deploy|cloud deployment|devops|ci\/cd|api tooling|api gateway|developer documentation|developer infrastructure|test infrastructure|\bsdk\b|auth.*developer|云部署|开发基础设施|云原生|DevOps/i,
    secondaryPattern: /developer tool|devtool|api platform|infrastructure as code|kubernetes/i,
    excludePattern: /clinical|hospital|drug|fintech|bank|robot|travel|sales/i,
    specificity: 84,
  },

  // ==================== 6. 商业航天、能源与前沿硬科技 (7 atomic tracks) ====================
  {
    id: 'frontier-commercial-space',
    macroDomainId: 'frontier-deeptech',
    name: '商业航天与卫星通信',
    nameEn: 'Commercial Aerospace & Satellite Comms',
    primaryPattern:
      /\b(relativity space|rocket lab|stoke space|impulse space|varda|vast|k2 space|apex space|muon space|astranis|spacex|blue origin|landspace|蓝箭航天|星河动力|天兵科技|长光卫星|银河航天)\b|aerospace|satellite|orbital|spacecraft|launch vehicle|rocket|propulsion|in-space manufacturing|constellation|leo satellite|earth observation|space station|商业航天|卫星互联网|卫星通信|运载火箭|星箭/i,
    secondaryPattern: /space tech|orbit|geospatial satellite|satellite imagery/i,
    excludePattern: /drone|uav\b|cuas|evtol|air taxi|counter-drone/i,
    specificity: 97,
  },
  {
    id: 'frontier-evtol-lowaltitude',
    macroDomainId: 'frontier-deeptech',
    name: '低空经济、eVTOL 与商用无人机',
    nameEn: 'Low-Altitude Economy, eVTOL & Commercial Drones',
    primaryPattern:
      /\b(joby|archer aviation|beta technologies|skydrive|zipline|skydio|volocopter|lilium|ehang|heven aerotech|hevendrones|brinc|terra labo)\b|亿航|峰飞航空|沃飞长空|小鹏汇天|御风未来|时的科技|低空经济|eVTOL|飞行汽车|电动垂直起降|商用无人机|物流无人机|氢能无人机|evtol|electric aircraft|air taxi|low-altitude|commercial drone|delivery drone|hydrogen.*drone|autonomous uav.*civil/i,
    secondaryPattern: /urban air mobility|drone delivery|aerial inspection|unmanned aviation/i,
    excludePattern: /defense tech|warfighter|counter-drone|missile|munitions|hypersonic|battlefield/i,
    specificity: 97,
  },
  {
    id: 'frontier-defense-tech',
    macroDomainId: 'frontier-deeptech',
    name: '防务科技与自主安全系统',
    nameEn: 'Defense Tech & Autonomous Security',
    primaryPattern:
      /\b(anduril|shield ai|helsing|castelion|mach industries|hadrian|saronic|epirus|tenna systems|earendil robotics|chaos industries|verge sense.*defense)\b|防务科技|国防科技|反无人机|频谱情报|自主防务|军工硬科技|defense tech|autonomous defense|counter-drone|\bcuas\b|hypersonic|warfighter|maritime defense|autonomous vessel.*defense|tactical ai|rf spectrum intelligence|electronic warfare|defense manufacturing/i,
    secondaryPattern: /defense contractor|battlefield|military.*autonomous|missile defense/i,
    specificity: 98,
  },
  {
    id: 'frontier-nuclear-fusion',
    macroDomainId: 'frontier-deeptech',
    name: '可控核聚变与下一代核能',
    nameEn: 'Nuclear Fusion & Next-Gen Nuclear',
    primaryPattern:
      /\b(commonwealth fusion|helion|tae technologies|zap energy|marvel fusion|pacific fusion|type one energy|oklo|kairos power|terrapower|x-energy|radiant nuclear|helical fusion|kyoto fusioneering|nt-tao|first light fusion|tokamak energy|neo fusion|能量奇点|星环聚能|新奥聚变|聚变新能)\b|nuclear fusion|fusion energy|fusion reactor|tokamak|stellarator|small modular reactor|\bsmr\b|nuclear reactor|fission|microreactor|plasma physics|高温超导.*聚变|可控核聚变|核聚变|小型模块化反应堆|核能/i,
    secondaryPattern: /nuclear power|fusion power|advanced nuclear/i,
    specificity: 99,
  },
  {
    id: 'frontier-batteries-storage',
    macroDomainId: 'frontier-deeptech',
    name: '固态电池、钠电与新型储能',
    nameEn: 'Solid-State Batteries, Sodium-Ion & Grid Storage',
    primaryPattern:
      /\b(quantumscape|sila nanotechnologies|form energy|factorial|ses ai|lyten|base power|powerx|nyobolt|verkor|hina battery|welion|qingtao|卫蓝新能源|清陶能源|中科海钠|海辰储能|太蓝新能源)\b|solid-state battery|sodium-ion battery|battery tech|battery cell|silicon anode|energy storage|grid storage|iron-air battery|fast-charging battery|microgrid|power grid|virtual power plant|固态电池|钠离子电池|钠电|新型储能|储能系统|长时储能|电池材料|分布式储能/i,
    secondaryPattern: /lithium metal|electrolyte|bess\b|grid-scale storage|utility battery/i,
    excludePattern: /hydrogen|electrolyzer|geothermal|carbon capture/i,
    specificity: 96,
  },
  {
    id: 'frontier-clean-energy-climate',
    macroDomainId: 'frontier-deeptech',
    name: '氢能、地热与碳捕集清洁能源',
    nameEn: 'Hydrogen, Geothermal & Carbon Climate Tech',
    primaryPattern:
      /\b(fervo energy|antora|rondo|electric hydrogen|twelve|climeworks|heirloom|h2site|sunfire|intelligent energy|utilidata|alcemy)\b|electrolyzer|green hydrogen|hydrogen fuel cell|fuel cell|geothermal|enhanced geothermal|solar|photovoltaic|carbon capture|direct air capture|\bdac\b|low-carbon cement|clean energy|climate tech|thermal battery|氢能|电解槽|氢燃料电池|地热|光伏|钙钛矿|碳捕集|绿色氢能|脱碳/i,
    secondaryPattern: /renewable energy|energy transition|decarbonization|clean fuel|e-fuel/i,
    excludePattern: /solid-state battery|sodium-ion|lithium-ion/i,
    specificity: 95,
  },
  {
    id: 'frontier-quantum',
    macroDomainId: 'frontier-deeptech',
    name: '量子计算与前沿算力',
    nameEn: 'Quantum Computing & Frontier Compute',
    primaryPattern:
      /\b(psiquantum|quantinuum|quera|atom computing|ionq|rigetti|pasqal|iqm|alice & bob|oxford ionics|riverlane|sandboxaq|xanadu|photonic inc|d-wave|nord quantique|universal quantum|origin quantum|nu quantum|quantum motion|quantum art|quantum machines|classiq|qedma|semiqon|quantumdiamonds|oxford quantum circuits|本源量子|国盾量子|玻色量子|图灵量子)\b|quantum computing|quantum computer|qubit|fault-tolerant quantum|cryogenic|quantum networking|quantum cryptography|post-quantum|quantum error correction|quantum sensor|photonic computing|optical computing|analog computing|量子计算|量子比特|量子纠错|量子传感|量子通信|光计算|类脑计算/i,
    secondaryPattern: /quantum|superconducting.*chip|trapped ion|neutral atom/i,
    specificity: 98,
  },
  {
    id: 'frontier-spatial-xr',
    macroDomainId: 'frontier-deeptech',
    name: '空间计算、AR 光学与 AI 可穿戴',
    nameEn: 'Spatial Computing, XR Optics & AI Wearables',
    primaryPattern:
      /\b(xreal|rokid|magic leap|even realities|brilliant labs|limitless|humane|rabbit|plaud|雷鸟创新|影目科技|莫界科技|灵伴科技|hapware|anoria)\b|smart glasses|ar glasses|xr headset|mixed reality|waveguide|micro-oled|micro-led.*ar|spatial computing|ai wearable|wearable device|wearable that|ai pendant|spatial optics|空间计算|AR眼镜|智能眼镜|光波导|头显|可穿戴|XR/i,
    secondaryPattern: /consumer optics|haptic wearable|spatial display|augmented reality/i,
    excludePattern: /brain-computer|\bbci\b|neural interface|autonomous vehicle|self-driving|insulin|hormone|hospital|clinical/i,
    specificity: 96,
  },
  {
    id: 'frontier-bci-neuro',
    macroDomainId: 'frontier-deeptech',
    name: '脑机接口（BCI）与神经科技',
    nameEn: 'Brain-Computer Interfaces & NeuroTech',
    primaryPattern:
      /\b(neuralink|synchron|precision neuroscience|paradromics|blackrock neurotech|science corp|merge labs|inbrain neuroelectronics|脑虎科技|强脑科技|阶梯医疗|博睿康|术理创新|芯智达)\b|brain-computer interface|\bbci\b|neural interface|neuromuscular interface|brain implant|cortical implant|intracortical|ecog\b|eeg\b.*(interface|decode|prosthetic)|neurotechnology|neural decoding|脑机接口|侵入式脑机|非侵入式脑机|神经接口|脑电解码|柔性电极/i,
    secondaryPattern: /neurotech|neural signal|brain-machine|neurostimulation/i,
    excludePattern: /smart glasses|autonomous vehicle|self-driving/i,
    specificity: 99,
  },
  {
    id: 'frontier-autonomous-mobility',
    macroDomainId: 'frontier-deeptech',
    name: '智能出行与自动驾驶',
    nameEn: 'Autonomous Vehicles & Smart Mobility',
    primaryPattern:
      /\b(wayve|waabi|aurora|nuro|applied intuition|kodiak|torc|ponyai|weride|momenta|rivian|lucid|waymo|candela|turing.*auto|turing inc|foretellix|毫末智行|卓驭|地平线|小马智行|文远知行|轻舟智航|元戎启行)\b|autonomous vehicle|self-driving|autonomous truck|autonomous driving|robotaxi|end-to-end driving|embodied driving|lidar.*auto|electric vehicle|electric hydrofoil|smart mobility|mobility tech|自动驾驶|智能驾驶|无人驾驶|车路协同|智驾|智能出行|电动水翼船/i,
    secondaryPattern: /adas\b|vehicle autonomy|autonomous fleet|automotive ai/i,
    excludePattern: /smart glasses|brain-computer|\bbci\b|drone|evtol|delivery robot/i,
    specificity: 96,
  },
  {
    id: 'frontier-manufacturing-materials',
    macroDomainId: 'frontier-deeptech',
    name: '先进制造与工业新材料',
    nameEn: 'Advanced Manufacturing & Industrial Materials',
    primaryPattern:
      /\b(re:build|machina labs|divergent|desktop metal|carbon 3d|formlabs|vulcanforms|seurat|niron magnetics|boston metal|sublime systems|brimstone|solugen|verno)\b|3d printing|additive manufacturing|precision manufacturing|\bcnc\b|industrial laser|photonics.*industrial|metamaterial|graphene|composite material|advanced material|alloy|nanotech|nanomaterial|\bmems\b|industrial hardware|smart factory|autonomous manufacturing|sustainable material|bio-material|chip fabs.*power plants|新材料|先进材料|增材制造|3D打印|精密制造|工业激光/i,
    secondaryPattern: /manufacturing|materials science|industrial tech|hardware engineering|fabrication/i,
    excludePattern: /drug|biotech|clinical|fintech|saas|software only|legal|law firm|sales/i,
    specificity: 84,
  },

  // ==================== 7. 安全、合规与金融科技底座 (4 atomic tracks) ====================
  {
    id: 'sec-ai-security',
    macroDomainId: 'security-fintech',
    name: 'AI 安全与大模型防护',
    nameEn: 'AI Security, Red-Teaming & LLM Firewalls',
    primaryPattern:
      /\b(lakera|protect ai|witnessai|hiddenlayer|robust intelligence|calypsoai|prompt security|giskard|mindgard|aim security|pillar security|trojai)\b|prompt injection|ai security|securing.*ai|ai firewall|llm security|mlbom|ai red[- ]team|model security|shadow ai|guardrail.*(llm|ai|agent)|agent security|adversarial.*(ai|llm|ml)|AI 安全|大模型安全|提示注入|内容安全/i,
    secondaryPattern: /generative ai security|model supply chain|ai safety.*enterprise/i,
    specificity: 97,
  },
  {
    id: 'sec-cloud-supplychain',
    macroDomainId: 'security-fintech',
    name: '云安全与软件供应链安全',
    nameEn: 'Cloud, AppSec & Supply Chain Security',
    primaryPattern:
      /\b(wiz|snyk|semgrep|socket|chainguard|infisical|abnormal security|island|cyera|upwind|orca security|lacework|armis|dragos|claroty|crwd|crowdstrike|sentinelone|huntress|tines|torq|sublime security|endor labs|aikido|vero security)\b|cybersecurity|cloud security|application security|appsec|supply chain security|software supply chain|vulnerability|penetration testing|zero trust|endpoint security|threat detection|soc automation|secrets management|ransomware|devsecops|网络安全|云安全|供应链安全|零信任|漏洞检测/i,
    secondaryPattern: /security platform|infosec|cyber defense|malware|encryption/i,
    specificity: 93,
  },
  {
    id: 'sec-compliance-identity',
    macroDomainId: 'security-fintech',
    name: '合规自动化与身份风控',
    nameEn: 'Compliance Automation, Identity & Trust',
    primaryPattern:
      /\b(vanta|drata|secureframe|persona|sardine|alloy|unit21|credo ai|norm ai|holistic ai|onetrust|ketch|transcend|descope|transmit security|biocatch|socure|sumsub|veriff|chainalysis|trm labs)\b|compliance automation|soc 2|iso 27001|eu ai act|ai governance|regulatory compliance|identity verification|\bkyc\b|\baml\b|fraud detection|fraud prevention|anti-fraud|trust and safety|privacy engineering|data privacy|risk management|identity management|合规自动化|AI 治理|身份认证|反欺诈|风控/i,
    secondaryPattern: /governance|audit automation|compliance|grc\b|background check/i,
    specificity: 92,
  },
  {
    id: 'sec-fintech-cfo',
    macroDomainId: 'security-fintech',
    name: '金融科技、支付与企业财资',
    nameEn: 'Fintech, Payments & CFO Stack',
    primaryPattern:
      /\b(stripe|ramp|brex|deel|rippling|navan|mercury|plaid|adyen|klarna|revolut|nubank|chime|hebbia|rogo|numeric|campfire|puzzle|pilot|rillet|mesh|melio|modern treasury|column|lithic|marqeta|unit|increase|truelayer|bridge|bvnk|stablecoin|circle|kalshi|polymarket|robinhood|spendrule)\b|fintech|payments|payment infrastructure|cross-border payment|invoice financing|neobank|banking|treasury|spend management|corporate card|expense management|payroll|bookkeeping|cfo stack|billing|invoicing|underwriting|insurtech|insurance|lending|credit|wealth management|capital markets|asset management|private equity|stablecoin|金融科技|支付|企业财资|财务自动化|保险科技|信贷/i,
    secondaryPattern: /financial services|financial infrastructure|finance team|banking api|embedded finance/i,
    excludePattern: /accounting.*audit|audit professionals|tax\b.*firm|law firm/i,
    specificity: 90,
  },

  // ==================== 8. 垂直行业 AI 与企业应用 (4 atomic tracks) ====================
  {
    id: 'vert-legal-ai',
    macroDomainId: 'vertical-apps',
    name: '法律 AI 与合同智能',
    nameEn: 'Legal AI & Contract Intelligence',
    primaryPattern:
      /\b(harvey|legora|evenup|ironclad|luminance|casetext|spellbook|robin ai|crosby|gavel|lexis|athena circle|intelligent legal)\b|legal ai|legal tech|legal technology|legal work|legal services|law firm|attorney|paralegal|litigation|contract review|contract lifecycle|\bclm\b|intellectual property|patent.*ai|legal workflow|legal operations|法律 AI|律所|合同审查|知识产权 AI/i,
    secondaryPattern: /legaltech|counsel|e-discovery|case law/i,
    specificity: 96,
  },
  {
    id: 'vert-tax-audit-pro',
    macroDomainId: 'vertical-apps',
    name: '财税审计与专业服务 AI',
    nameEn: 'Tax, Audit & Professional Services AI',
    primaryPattern:
      /\b(april|instead|accordance|basis|alecto|catax|clark.*audit|fieldguide|trullion|digits)\b|tax automation|tax advisory|tax\b.*ai|accounting and audit|audit firm|audit professionals|\bcpa\b|accounting firm|consulting ai|professional services|taxation|advisory workflow|财税 AI|财税|审计 AI|会计师事务所|专业服务/i,
    secondaryPattern: /audit automation|tax filing|accounting software.*ai/i,
    specificity: 95,
  },
  {
    id: 'vert-sales-support-gtm',
    macroDomainId: 'vertical-apps',
    name: '销售、客服与增长营销 AI',
    nameEn: 'Sales, Support & GTM Growth AI',
    primaryPattern:
      /\b(sierra|decagon|intercom|zendesk|ada|forethought|parloa|polyai|clay|gong|clari|apollo\.io|11x|artisan|regie|unify|common room|jasper|writer|typeface|copy\.ai|attentive|klaviyo|braze|crisp|gorgias|cresta|claimlane|forgepoint.*sales|othello.*sales)\b|customer support|customer service|customer experience|\bcx\b|aftersales|contact center|call center|sales ai|inside sales|sales rep|sales calls|sales enablement|revenue intelligence|revenue operations|revops|\bcrm\b|\bgtm\b|go-to-market|lead generation|outbound sales|marketing ai|ad tech|adtech|growth marketing|content marketing|brand marketing|seo ai|客服|销售 AI|增长营销|获客/i,
    secondaryPattern: /sales team|support agent|marketing platform|advertising|e-commerce growth|commerce platform/i,
    specificity: 91,
  },
  {
    id: 'vert-productivity-design',
    macroDomainId: 'vertical-apps',
    name: '企业协同、知识检索与设计软件',
    nameEn: 'Enterprise Workspace, Search & Design',
    primaryPattern:
      /\b(notion|miro|figma|canva|webflow|framer|airtable|retool|coda|gamma|tome|loom|glean|guru|box|asana|monday|clickup|deepl|wrtn|linkup)\b|collaboration|workspace|knowledge management|enterprise search|ai search|design tool|no-code|low-code|website builder|internal tool|productivity|translation ai|协同办公|知识库|企业搜索|无代码|设计软件|AI 翻译/i,
    secondaryPattern: /team productivity|document collaboration|creative tool/i,
    specificity: 78,
  },
  {
    id: 'vert-industry-saas',
    macroDomainId: 'vertical-apps',
    name: '供应链、教育、人力与垂直行业 SaaS',
    nameEn: 'Supply Chain, EdTech, HR & Vertical SaaS',
    primaryPattern:
      /\b(servicetitan|procore|toast|shopify|flexport|project44|samsara|marginedge|fora|easol|mathpresso|qanda)\b|supply chain software|freight|logistics platform|real estate|proptech|construction software|edtech|education|learning platform|recruiting|talent|hr tech|retail tech|ecommerce|hospitality|restaurant|travel advisor|vertical saas|enterprise saas|b2b saas|垂直 SaaS|供应链软件|房产科技|教育科技|人力科技/i,
    secondaryPattern: /enterprise software|workflow software|business software|operations platform|saas/i,
    specificity: 70,
  },
];

export const SUB_SECTOR_BY_NAME: Record<string, SubSectorSpec> = Object.fromEntries(
  SUB_SECTORS.map((s) => [s.name, s]),
);

export const SUB_SECTORS_BY_DOMAIN_ID: Record<string, SubSectorSpec[]> = MACRO_DOMAINS.reduce(
  (acc, d) => {
    acc[d.id] = SUB_SECTORS.filter((s) => s.macroDomainId === d.id);
    return acc;
  },
  {} as Record<string, SubSectorSpec[]>,
);

const FALLBACK_SUB_SECTOR_BY_DOMAIN_ID: Record<string, string> = {
  'ai-silicon': '云端推理与训练芯片',
  'embodied-robotics': '工业、物流与特种作业机器人',
  'ai4s-bio-health': '数字医疗与智能医疗器械',
  'ai-infra': '基础大模型与前沿架构',
  'dev-agent': 'Agent 编排、运行时与沙盒',
  'frontier-deeptech': '先进制造与工业新材料',
  'security-fintech': '金融科技、支付与企业财资',
  'vertical-apps': '供应链、教育、人力与垂直行业 SaaS',
};

function countMatches(pattern: RegExp, text: string): number {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  const globalRe = new RegExp(pattern.source, flags);
  let count = 0;
  while (globalRe.exec(text) !== null) {
    count += 1;
    if (count >= 6) break;
  }
  return count;
}

export interface SubSectorClassification {
  macroDomainId: string;
  macroDomain: string;
  subSectorId: string;
  subSector: string;
  score: number;
  isGenericFallback: boolean;
}

function scoreCandidates(
  candidates: SubSectorSpec[],
  text: string,
  sectorHint: string,
): { best: SubSectorSpec | null; bestScore: number } {
  let best: SubSectorSpec | null = null;
  let bestScore = 0;

  for (const spec of candidates) {
    if (spec.excludePattern && spec.excludePattern.test(text)) {
      continue;
    }
    const primaryHits = countMatches(spec.primaryPattern, text);
    const secondaryHits = spec.secondaryPattern
      ? countMatches(spec.secondaryPattern, text)
      : 0;

    if (primaryHits === 0 && secondaryHits === 0) continue;

    // Gentle bonus when upstream sector agrees with substantive text
    const sectorBonus = sectorHint && spec.primaryPattern.test(sectorHint) ? 14 : 0;

    const score =
      (primaryHits > 0 ? spec.specificity + Math.min(primaryHits - 1, 3) * 18 : 0) +
      Math.min(secondaryHits, 3) * 14 +
      sectorBonus;

    if (score > bestScore) {
      bestScore = score;
      best = spec;
    }
  }

  return { best, bestScore };
}

/**
 * Sub-sector-first scored classifier (8 Macro Domains × 44 Atomic MECE Sub-Sectors).
 * Prioritizes substantive company descriptions (name + oneLiner + techStack) first so
 * noisy upstream coarse sector tags cannot hijack classification.
 */
export function classifySubSectorFirst(
  text: string,
  options?: {
    rawSector?: string;
    restrictedDomainId?: string;
  },
): SubSectorClassification {
  const substantive = text.trim();
  const rawSector = (options?.rawSector || '').trim();
  const candidates = options?.restrictedDomainId
    ? SUB_SECTORS.filter((s) => s.macroDomainId === options.restrictedDomainId)
    : SUB_SECTORS;

  let { best, bestScore } = scoreCandidates(candidates, substantive, rawSector);

  if ((!best || bestScore < 24) && rawSector) {
    const withSector = `${substantive} ${rawSector}`.trim();
    const fallbackMatch = scoreCandidates(candidates, withSector, '');
    if (fallbackMatch.best && fallbackMatch.bestScore > bestScore) {
      best = fallbackMatch.best;
      bestScore = fallbackMatch.bestScore;
    }
  }

  if (best && bestScore >= 24) {
    const dom = MACRO_DOMAIN_BY_ID[best.macroDomainId] ?? MACRO_DOMAINS[MACRO_DOMAINS.length - 1];
    return {
      macroDomainId: dom.id,
      macroDomain: dom.name,
      subSectorId: best.id,
      subSector: best.name,
      score: bestScore,
      isGenericFallback: false,
    };
  }

  const fallbackDomain =
    (options?.restrictedDomainId && MACRO_DOMAIN_BY_ID[options.restrictedDomainId]) ||
    MACRO_DOMAIN_BY_ID['vertical-apps'];
  const fallbackSubName =
    FALLBACK_SUB_SECTOR_BY_DOMAIN_ID[fallbackDomain.id] ?? '供应链、教育、人力与垂直行业 SaaS';
  const fallbackSub = SUB_SECTOR_BY_NAME[fallbackSubName];

  return {
    macroDomainId: fallbackDomain.id,
    macroDomain: fallbackDomain.name,
    subSectorId: fallbackSub?.id ?? 'vert-industry-saas',
    subSector: fallbackSubName,
    score: bestScore,
    isGenericFallback: true,
  };
}

export function classifyCompanyByVcTaxonomy(company: CompanyRecord): {
  macroDomainId: string;
  macroDomain: string;
  subSector: string;
  isGenericFallback: boolean;
} {
  const rawSector = (company.sector || '').trim();
  const techStack = Array.isArray(company.techStack) ? company.techStack.join(' ') : '';
  const substantive = `${company.name} ${company.slug} ${company.oneLiner} ${techStack}`.trim();
  const res = classifySubSectorFirst(substantive, { rawSector });
  return {
    macroDomainId: res.macroDomainId,
    macroDomain: res.macroDomain,
    subSector: res.subSector,
    isGenericFallback: res.isGenericFallback,
  };
}
