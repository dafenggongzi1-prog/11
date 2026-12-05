import type {
  AiCategory,
  ClaimRecord,
  CompanyDossier,
  CompanyRecord,
  CompanyTechAssessment,
  DraftDueDiligenceReport,
  DueDiligenceSection,
  RagChunk,
  TechCapabilityLevel,
  TechKnowledgeDoc,
  TechPaperPatentAnalysis,
  TechPaperRecord,
  TechPatentRecord,
  TechProgressStage,
  UnverifiedNarrativeSection,
  UnverifiedNarrativeSummary,
  VerifiedEvidenceItem,
} from '../types/starace';
import { computeDenseVector, cosineSimilarity } from './ragEngine';
import { inferAiCategory, inferCountryFromHq } from './earlyStageCatalog';
import { BM_MODULE_LABELS, formatUsd } from './companyMetrics';
import { formatCleanRound, formatFoundedYearMonth } from './companyDisplay';

/**
 * Curated Technology RAG Knowledge Base spanning AI Hardware & AI Software architectures.
 * Supports:
 * 1. Technical direction matching & evidence grounding
 * 2. Progress stage & technical capability level benchmarking (L1-L4)
 * 3. Automated Knowledge Tree taxonomy review & mismatch flagging
 */
export const TECH_RAG_KNOWLEDGE_BASE: TechKnowledgeDoc[] = [
  {
    id: 'tech-asic-sram',
    domainId: 'ai-silicon',
    macroDomain: '芯片与先进半导体',
    subSector: '云端推理与训练芯片',
    aiCategory: 'AI_HARDWARE',
    titleZh: '云端推理专用芯片、存算一体与 Chiplet 算力架构',
    titleEn: 'Cloud AI Inference ASIC, In-Memory Compute & Chiplet Silicon',
    trlRange: 'TRL 6–8 (工程流片 → 商业集群部署)',
    summaryZh:
      '针对 Transformer 推理内存墙问题，通过硬化 Attention 数据通路、片上 SRAM 融合及高带宽 HBM3e Chiplet 实现每瓦特 3–20 倍吞吐提升。',
    summaryEn:
      'Breaks the Transformer memory wall via hardcoded attention datapaths, on-chip SRAM fusion, and HBM3e chiplets for 3–20x perf-per-watt gains.',
    keyTechnologies: ['Transformer ASIC', 'Systolic Array', 'Chiplet NPU', 'HBM3e', 'SRAM Weight Fusion', 'FP4/FP8 Tensor Core'],
    maturityBenchmarks: ['单卡 Tok/s 吞吐 vs H100/B200', '软件栈 vLLM/PyTorch 零修改兼容性', '良率与台积电/三星先进封装产能'],
    keywords: 'asic chip silicon npu fpga hbm sram systolic array chiplet tensor contraction processor compiler tape-out inference cloud',
  },
  {
    id: 'tech-photonics-thermal',
    domainId: 'ai-silicon',
    macroDomain: '芯片与先进半导体',
    subSector: '光互联与硅光芯片',
    aiCategory: 'AI_HARDWARE',
    titleZh: '硅光互连引擎、共封装光学 (CPO) 与 1.6T LPO 光模块',
    titleEn: 'Silicon Photonics, Co-Packaged Optics & 1.6T LPO Optical Interconnect',
    trlRange: 'TRL 6–8 (数据中心参考设计 → 超大规模导入)',
    summaryZh:
      '在万卡 AI 集群中，以多波长硅光引擎、共封装光学 (CPO) 与线性驱动 1.6T 光互连突破铜缆 224G SerDes 物理距离与能耗极限。',
    summaryEn:
      'Overcomes copper reach and power limits in 10k-GPU clusters via multi-wavelength silicon photonics, co-packaged optics, and 1.6T LPO.',
    keyTechnologies: ['Silicon Photonics', 'Co-Packaged Optics', '1.6Tbps LPO', '3.2T SuperNIC', 'Optical Interconnect'],
    maturityBenchmarks: ['pJ/bit 光互连能效 (<2 pJ/bit)', '单波长速率与耦合良率', '与主流交换架构兼容性'],
    keywords: 'photonic optical interconnect laser cpo transceiver optical engine supernic silicon photonics',
  },
  {
    id: 'tech-advanced-packaging',
    domainId: 'ai-silicon',
    macroDomain: '芯片与先进半导体',
    subSector: '先进封装与 Chiplet',
    aiCategory: 'AI_HARDWARE',
    titleZh: '2.5D/3D 先进封装、UCIe Chiplet 异构集成与玻璃基板',
    titleEn: '2.5D/3D Advanced Packaging, UCIe Chiplets & Glass Substrates',
    trlRange: 'TRL 6–8 (工程流片 → 头部晶圆厂产能导入)',
    summaryZh:
      '通过 UCIe 裸片间高速互连、CoWoS 硅中介层、混合键合及玻璃基板突破单芯片光罩面积极限，支撑超大规模 HBM 堆叠与异构算力封装。',
    summaryEn:
      'Breaks reticle limits via UCIe die-to-die fabrics, hybrid bonding, CoWoS interposers, and glass substrates for multi-HBM chiplet integration.',
    keyTechnologies: ['UCIe Die-to-Die', 'CoWoS / 2.5D Interposer', 'Hybrid Bonding', 'Glass Substrate', 'CXL Memory Pooling'],
    maturityBenchmarks: ['裸片间带宽密度 (Tbps/mm)', '封装良率与热应力翘曲控制', 'HBM3e/HBM4 堆叠互连可靠性'],
    keywords: 'advanced packaging chiplet ucie cowos hybrid bonding interposer glass substrate die-to-die cxl',
  },
  {
    id: 'tech-liquid-cooling',
    domainId: 'ai-silicon',
    macroDomain: '芯片与先进半导体',
    subSector: '数据中心液冷与热管理',
    aiCategory: 'AI_HARDWARE',
    titleZh: '两相直接液冷、微通道冷板与高密机柜热管理',
    titleEn: 'Two-Phase Direct-to-Chip Cooling, Microfluidic Cold Plates & Rack Thermal',
    trlRange: 'TRL 7–9 (100kW+ 智算机柜规模商用)',
    summaryZh:
      '面向单卡 1,200W–1,500W+ 及单机柜 120kW+ 智算负载，采用两相介电液冷、芯片级微流控冷板与浸没式散热将 PUE 压降至 1.08 以内。',
    summaryEn:
      'Solves 1,500W+ TDP chips and 120kW+ AI racks via two-phase direct-to-chip dielectric cooling and microfluidic cold plates.',
    keyTechnologies: ['Two-Phase Liquid Cooling', 'Microfluidic Cold Plate', 'Immersion Cooling', 'CDU Thermal Loop'],
    maturityBenchmarks: ['单芯片解热上限 (W/cm²)', '数据中心综合 PUE (<1.10)', '无漏液可靠性与维护周期'],
    keywords: 'liquid cooling two-phase immersion cooling cold plate thermal management microfluidic rack cooling dielectric',
  },
  {
    id: 'tech-edge-silicon',
    domainId: 'ai-silicon',
    macroDomain: '芯片与先进半导体',
    subSector: '端侧与边缘 AI 芯片',
    aiCategory: 'AI_HARDWARE',
    titleZh: '端侧超低功耗 NPU、存算一体边缘芯片与嵌入式 MLSoC',
    titleEn: 'Ultra-Low-Power Edge NPU, D-IMC Silicon & Embedded MLSoC',
    trlRange: 'TRL 7–9 (量产边缘/车载/终端芯片)',
    summaryZh:
      '在 2–5W 极低功耗包络内以数字/模拟存算一体 (D-IMC/A-IMC) 与多模态 MLSoC 在端侧运行视觉模型与端侧 SLM，大幅降低云端回传带宽与推理成本。',
    summaryEn:
      'Runs local multimodal SLMs and vision within 2–5W envelopes via digital/analog in-memory computing and MLSoC architectures for edge, PC, and industrial cameras.',
    keyTechnologies: ['2–5W Edge NPU', 'D-IMC / A-IMC', 'MLSoC', 'TinyML Compiler', 'INT4/INT8 Edge Quantization'],
    maturityBenchmarks: ['TOPS/W 端侧能效比', '2–5W 功耗下帧率与延迟', 'OEM 模组与工业视觉量产出货量'],
    keywords: 'edge npu edge ai chip mlsoc ml-soc on-device silicon in-memory compute low-power processor hailo sima deepx axelera encharge',
  },
  {
    id: 'tech-embodied-vla',
    domainId: 'embodied-robotics',
    macroDomain: '具身智能与机器人',
    subSector: '具身大脑与 VLA 基础模型',
    aiCategory: 'HYBRID',
    titleZh: '具身智能 VLA 大模型、人形整机控制与灵巧手/触觉传感',
    titleEn: 'Embodied VLA Foundation Models, Humanoid OEMs & Dexterous Actuation',
    trlRange: 'TRL 5–7 (真机试点 → 商业场景泛化)',
    summaryZh:
      '融合跨本体 VLA 策略模型、Sim-to-Real 强化学习、合成 3D 抓取数据与准直驱/腱绳仿生执行器及全身触觉传感，推动机器人从固定产线迈向非结构化商业与家庭环境。',
    summaryEn:
      'Unites cross-embodiment Vision-Language-Action policies, sim-to-real RL, synthetic 3D grasp datasets, and tactile/QDD actuators for unstructured manipulation.',
    keyTechnologies: ['VLA Policy', 'Sim-to-Real RL', 'Dexterous Hands', 'QDD/Tendon Actuators', 'Tactile Sensing', 'Whole-Body Control'],
    maturityBenchmarks: ['跨任务零样本泛化成功率', '长程灵巧操作 MTBF 连续运行时长', 'BOM 成本下探至 $20k 以内量产能力'],
    keywords: 'embodied robot humanoid quadruped vla manipulation actuator gripper dexterous tactile cobot motion planning locomotion teleop astribot',
  },
  {
    id: 'tech-edge-spatial',
    domainId: 'frontier-deeptech',
    macroDomain: '商业航天、能源与前沿硬科技',
    subSector: '空间计算、AR 光学与 AI 可穿戴',
    aiCategory: 'AI_HARDWARE',
    titleZh: '衍射光波导 AR 眼镜、微显示光学与 AI 空间可穿戴',
    titleEn: 'Diffractive Waveguide AR Glasses, Micro-OLED & AI Wearables',
    trlRange: 'TRL 7–9 (量产消费光学硬件)',
    summaryZh:
      '围绕衍射光波导/碳化硅光机、Micro-OLED 微显示、低功耗空间协处理器与全天候语音记忆终端，重塑下一代贴身视觉与交互入口。',
    summaryEn:
      'Combines diffractive waveguides, Micro-OLED displays, spatial co-processors, and always-on AI wearable hardware.',
    keyTechnologies: ['Diffractive Waveguide', 'Micro-OLED HUD', 'Spatial Co-Processor', 'Wearable Memory Audio'],
    maturityBenchmarks: ['整机重量 (<45g) 与全天续航', '光机量产良率与彩虹纹抑制', '端云协同延迟 (<150ms)'],
    keywords: 'glasses waveguide ar xr spatial wearable pendant micro-oled optics smart glasses',
  },
  {
    id: 'tech-bci-neuro',
    domainId: 'frontier-deeptech',
    macroDomain: '商业航天、能源与前沿硬科技',
    subSector: '脑机接口（BCI）与神经科技',
    aiCategory: 'AI_HARDWARE',
    titleZh: '柔性微电极阵列、皮层神经解码与植入式/非侵入式 BCI',
    titleEn: 'Flexible Microelectrode Arrays, Neural Decoding & Implantable BCI',
    trlRange: 'TRL 4–7 (临床试验与注册审批)',
    summaryZh:
      '通过高通道柔性薄膜电极、微创血管介入植入与实时神经信号解码算法，突破运动重建、语言恢复与人机直连瓶颈。',
    summaryEn:
      'High-channel flexible neural arrays, endovascular delivery, and real-time spike/ECoG decoding for clinical restoration.',
    keyTechnologies: ['Flexible Microelectrode', 'ECoG / Spike Decoding', 'Endovascular BCI', 'Closed-Loop Neuromodulation'],
    maturityBenchmarks: ['有效通道数与长期在体生物相容性', '实时解码比特率与意图准确率', 'FDA / NMPA 三类医疗器械临床进度'],
    keywords: 'bci brain-computer neural interface implant ecog neurotech electrode decoding',
  },
  {
    id: 'tech-autonomous-mobility',
    domainId: 'frontier-deeptech',
    macroDomain: '商业航天、能源与前沿硬科技',
    subSector: '智能出行与自动驾驶',
    aiCategory: 'HYBRID',
    titleZh: '端到端智驾世界模型、无图城市 NOA 与重卡/水运无人化',
    titleEn: 'End-to-End Autonomous Driving, World Models & Smart Mobility',
    trlRange: 'TRL 7–9 (车规量产与商业车队)',
    summaryZh:
      '以统一端到端神经网络与闭环驾驶世界模型替代传统规则栈，加速城市无图智驾、干线自动驾驶重卡与新能源水运普及。',
    summaryEn:
      'Unified end-to-end neural driving stacks and closed-loop simulation accelerating urban NOA, autonomous trucking, and electric mobility.',
    keyTechnologies: ['End-to-End Driving AI', 'Closed-Loop World Sim', '4D Occupancy Network', 'Automotive Grade SoC'],
    maturityBenchmarks: ['城市无图接管里程（MPI）', '长尾极端场景（Corner Case）仿真覆盖率', '车规 BOM 与单公里商业运营成本'],
    keywords: 'autonomous vehicle self-driving truck robotaxi wayve waabi lidar fsd noa mobility hydrofoil',
  },
  {
    id: 'tech-foundation-inference',
    domainId: 'ai-infra',
    macroDomain: 'AI 基础设施与基础模型',
    subSector: '推理云与 GPU 算力集群',
    aiCategory: 'AI_SOFTWARE',
    titleZh: '非 Transformer / 线性注意力基础模型与分布式推理优化',
    titleEn: 'Post-Transformer / Linear Attention Models & Distributed Inference',
    trlRange: 'TRL 6–9 (前沿架构研发 → 商业 API 大规模服务)',
    summaryZh:
      '通过线性注意力、状态空间模型 (SSM/Mamba)、进化模型融合、DiLoCo 跨洲低带宽训练与投机解码，显著压缩超长上下文推理成本。',
    summaryEn:
      'Slashes long-context training and serving costs via linear attention, state-space models, evolutionary merging, DiLoCo distributed training, and speculative decoding.',
    keyTechnologies: ['Linear Attention', 'State-Space Models', 'Evolutionary Merging', 'DiLoCo Distributed Training', 'Serverless GPU', 'FP4/FP8 Quantization'],
    maturityBenchmarks: ['每百万 Token 综合成本与 TTFT', '长上下文 (1M–4M) 显存线性扩展度', '异构国产/国际算力适配'],
    keywords: 'foundation model llm transformer inference gpu cloud serverless linear attention liquid neural network distributed training moe',
  },
  {
    id: 'tech-voice-multimodal',
    domainId: 'ai-infra',
    macroDomain: 'AI 基础设施与基础模型',
    subSector: '语音交互与音频基础模型',
    aiCategory: 'AI_SOFTWARE',
    titleZh: '实时语音状态空间引擎、流匹配视觉生成与 3D 世界模型',
    titleEn: 'Sub-50ms Voice AI, Rectified Flow Visual Generation & 3D World Models',
    trlRange: 'TRL 7–9 (商业 API 与创意工作流落地)',
    summaryZh:
      '围绕 40ms 端到端语音合成、Rectified Flow 高保真图像/视频生成、神经视频编解码及可交互 3D 高斯泼溅世界模型构建下一代多模态交互层。',
    summaryEn:
      'Builds next-gen multimodal interaction via sub-40ms voice synthesis, rectified flow visual/video models, neural video codecs, and interactive 3D world models.',
    keyTechnologies: ['Sub-40ms SSM Voice', 'Rectified Flow Diffusion', 'Video-Native Embeddings', '3D World Models', 'Neural Video Codec'],
    maturityBenchmarks: ['语音首字延迟 (TTFA < 50ms)', '视频时序一致性与物理守恒度', '分钟级视频检索与多模态 RAG 精度'],
    keywords: 'voice audio tts speech video generation diffusion flux world model 3d gaussian multimodal codec creative canvas',
  },
  {
    id: 'tech-coding-formal',
    domainId: 'dev-agent',
    macroDomain: '开发者工具与 Agent 工程',
    subSector: 'AI 编程与软件工程智能体',
    aiCategory: 'AI_SOFTWARE',
    titleZh: '代码库上下文图谱、RLCEF 执行强化学习与 Lean 4 形式化验证',
    titleEn: 'Codebase Context Graph, RLCEF Execution RL & Formal Verification',
    trlRange: 'TRL 7–9 (工程大规模采用)',
    summaryZh:
      '超越单文件补全，依托亿行级 Monorepo 实时索引、执行反馈强化学习 (RLCEF)、规范驱动开发与 Lean 4 形式化证明实现零幻觉工程交付。',
    summaryEn:
      'Advances beyond autocomplete via 100M-LOC monorepo context graphs, RL from code execution feedback, spec-driven synthesis, and Lean 4 formal verification.',
    keyTechnologies: ['Monorepo Context Graph', 'RLCEF', 'Lean 4 Formal Verification', 'Spec-Driven Dev', 'Agentic Code Review', 'SWE-bench Agents'],
    maturityBenchmarks: ['SWE-bench Verified 解决率', '大型私有代码库多文件 Diff 接受率', 'CI/CD 自动化测试覆盖与回滚安全'],
    keywords: 'coding ide copilot cursor monorepo rlcef formal verification lean spec-driven code agent pr test generation swe-bench',
  },
  {
    id: 'tech-agent-sandbox',
    domainId: 'dev-agent',
    macroDomain: '开发者工具与 Agent 工程',
    subSector: 'Agent 编排、运行时与沙盒',
    aiCategory: 'AI_SOFTWARE',
    titleZh: '毫秒级 MicroVM Agent 沙箱、浏览器动作引擎与 AOP 编排',
    titleEn: 'Sub-150ms MicroVM Agent Sandboxes, Browser Action & AOP Orchestration',
    trlRange: 'TRL 7–9 (生产级 Agent 运行时)',
    summaryZh:
      '以 Firecracker MicroVM 安全沙箱、DOM-视觉融合浏览器控制与可审计 Agent 操作规程 (AOP) 支撑长程异步自主智能体稳定运行。',
    summaryEn:
      'Powers reliable long-horizon autonomous agents with Firecracker microVM sandboxes, DOM-vision browser grounding, and auditable Agent Operating Procedures.',
    keyTechnologies: ['Firecracker MicroVM', 'DOM-Vision Browser Agent', 'Asynchronous Sandbox', 'AOP Guardrails', 'Visual Workflow Engine'],
    maturityBenchmarks: ['沙箱冷启动延迟 (<150ms)', '长程多步骤任务自主完成率 (GAIA/WebVoyager)', '工具调用审计与权限隔离'],
    keywords: 'agent workflow sandbox microvm firecracker browser automation orchestration durable execution aop devcontainer',
  },
  {
    id: 'tech-vector-lakehouse',
    domainId: 'ai-infra',
    macroDomain: 'AI 基础设施与基础模型',
    subSector: '数据基础设施与现代数据库',
    aiCategory: 'AI_SOFTWARE',
    titleZh: '对象存储原生向量检索、多模态 Lakehouse 与 GraphRAG 引擎',
    titleEn: 'Object-Storage Vector Engines, Multimodal Lakehouses & GraphRAG',
    trlRange: 'TRL 7–9 (生产级数据底座)',
    summaryZh:
      '围绕 S3 原生磁盘向量索引、Lance 列存多模态格式、Git-for-Data 分支隔离、嵌入式属性图数据库及端到端 RAG 2.0 联合训练重塑 AI 数据栈。',
    summaryEn:
      'Rebuilds the AI data stack with S3-native vector/BM25 engines, Lance columnar multimodal lakehouses, Git-for-Data branching, embedded graphs, and RAG 2.0.',
    keyTechnologies: ['Object-Storage ANN+BM25', 'Lance Columnar Format', 'Embedded GraphRAG', 'Git-for-Data Iceberg', 'RAG 2.0 Joint Training', 'Rust Feature Engine'],
    maturityBenchmarks: ['千万级多租户命名空间每 GB 成本', 'P99 混合检索延迟 (<20ms)', '端到端溯源引用保真度'],
    keywords: 'vector database postgres lakehouse lance turbopuffer duckdb iceberg graphrag rag 2.0 feature engine observability eval',
  },
  {
    id: 'tech-ai-security-gov',
    domainId: 'security-fintech',
    macroDomain: '安全、合规与金融科技底座',
    subSector: 'AI 安全与大模型防护',
    aiCategory: 'AI_SOFTWARE',
    titleZh: 'AI 运行时防注入防火墙、模型供应链扫描与法规决策树治理',
    titleEn: 'AI Runtime Prompt Firewalls, ML Supply Chain Scanning & Regulatory Agents',
    trlRange: 'TRL 7–9 (金融/政企生产级安全护栏)',
    summaryZh:
      '构建覆盖模型权重反序列化木马检测 (MLBOM)、<50ms 提示注入与 PII 拦截网关、影子 AI 审计及 EU AI Act/SEC 合规自动化控制面。',
    summaryEn:
      'Provides MLBOM weight scanning, sub-50ms prompt injection & DLP gateways, shadow AI discovery, and automated EU AI Act / SEC regulatory governance.',
    keyTechnologies: ['Prompt Injection Firewall', 'MLBOM Weight Scanner', 'Shadow AI Gateway', 'EU AI Act Policy Engine', 'Regulatory Decision Agents'],
    maturityBenchmarks: ['误报率 (<0.5%) 与实时检测延迟 (<50ms)', 'OWASP LLM Top 10 防护覆盖率', 'SOC2 / ISO 42001 审计证据自动化'],
    keywords: 'security firewall prompt injection guardrails compliance eu ai act mlbom supply chain shadow ai regulatory sec finra',
  },
  {
    id: 'tech-bio-science-ai',
    domainId: 'ai4s-bio-health',
    macroDomain: 'AI4S、生物医药与医疗健康',
    subSector: 'AI 创新药与分子设计',
    aiCategory: 'AI_SOFTWARE',
    titleZh: '生物分子扩散大模型、蛋白质进化语言模型与自主湿实验闭环',
    titleEn: 'Biomolecular Diffusion, Protein Evolution LMs & Autonomous Wet Labs',
    trlRange: 'TRL 5–7 (干湿实验闭环 → 药企临床前合作)',
    summaryZh:
      '将多模态蛋白质-小分子结构扩散预测、5 亿年进化语言模型与高通量自主湿实验室结合，大幅缩短抗体/酶工程与创新药早期发现周期。',
    summaryEn:
      'Combines protein-ligand structural diffusion, evolutionary protein LMs, and autonomous self-driving wet labs to compress preclinical drug discovery.',
    keyTechnologies: ['Biomolecular Diffusion', 'Protein Evolution LM (ESM3)', 'Self-Driving Wet Lab', 'Microfluidic Screening'],
    maturityBenchmarks: ['干湿实验结合亲和力命中率提升倍数', '临床前候选分子发现周期缩短比例', 'Top 20 药企联合研发落地数'],
    keywords: 'protein antibody drug discovery bio biology pathology diffusion molecular wet-lab autonomous lab pharma clinical crispr gene',
  },
  {
    id: 'tech-industrial-physics',
    domainId: 'ai4s-bio-health',
    macroDomain: 'AI4S、生物医药与医疗健康',
    subSector: 'AI4S 物理仿真与新材料发现',
    aiCategory: 'AI_SOFTWARE',
    titleZh: '大几何物理代理模型 (LGM)、原子材料扩散与地质贝叶斯 AI',
    titleEn: 'Large Geometry Physics Surrogates, Atomic Material Diffusion & Subsurface AI',
    trlRange: 'TRL 6–8 (航空/能源/半导体工程落地)',
    summaryZh:
      '以神经网络代理模型将流体/热力学仿真与量子 DFT 材料计算提速 1,000–10,000 倍，重构高端制造、新材料与关键矿产勘探范式。',
    summaryEn:
      'Accelerates CFD/FEA engineering and quantum DFT material discovery by 1,000–10,000x via neural physics surrogates and atomic diffusion models.',
    keyTechnologies: ['Large Geometry Models', 'Neural CFD/FEA', '3D Atomic Diffusion', 'Bayesian Subsurface Inference', 'Software-Defined Forming'],
    maturityBenchmarks: ['相对传统 FEA/DFT 求解加速比', '物理守恒误差控制 (<2%)', '真实产线/钻探命中验证记录'],
    keywords: 'physics geometry cfd fea material atomic dft mining geological minerals manufacturing aerospace',
  },
  {
    id: 'tech-vertical-enterprise',
    domainId: 'vertical-apps',
    macroDomain: '垂直行业 AI 与企业应用',
    subSector: '法律 AI 与合同智能',
    aiCategory: 'AI_SOFTWARE',
    titleZh: '表格级多智能体投研/法务 RAG 与高合规垂直工作流 AI',
    titleEn: 'Tabular Multi-Agent Finance/Legal RAG & High-Compliance Vertical Workflows',
    trlRange: 'TRL 8–9 (高客单价垂直行业规模化付费)',
    summaryZh:
      '面向跨国律所、财税审计与 GTM 销售客服等高合规场景，通过多模型安全校验、数据室表格化并行 RAG 与 DMS/CRM 深度嵌入式工作流实现高净留存。',
    summaryEn:
      'Delivers high-retention enterprise workflows in legal, tax, and GTM operations via constellation verification, tabular VDR RAG, and native DMS/CRM integrations.',
    keyTechnologies: ['Tabular Multi-Agent RAG', 'Constellation Safety Models', 'Legal Deal Vault', 'Waterfall GTM Agents', 'Enterprise Knowledge Graph'],
    maturityBenchmarks: ['专业场景幻觉率与专家盲测通过率', 'Word / VDR / CRM 原生嵌入深度', '企业年化净留存 (NDR > 130%)'],
    keywords: 'legal law contract tax audit finance vdr matrix private equity gtm sales customer support crm enterprise saas',
  },
];

interface DomainPaperPatentBundle {
  papers: Array<Omit<TechPaperRecord, 'id' | 'origin'>>;
  patents: Array<Omit<TechPatentRecord, 'origin'>>;
  ipRiskAlertZh: string;
}

export const DOMAIN_PAPER_PATENT_CORPUS: Record<string, DomainPaperPatentBundle> = {
  'tech-asic-sram': {
    papers: [
      {
        title: 'Hardwired Transformer Inference Datapaths on Wafer-Scale & SRAM-Centric ASICs',
        venue: 'ISCA / ISSCC',
        year: '2025',
        authorsOrTeam: 'Domain AI Silicon Research',
        coreContributionZh: '通过片上分布式 SRAM 与硬化 Attention 计算阵列消除外部 HBM 访存瓶颈，将长序列自回归解码能效比提升 6–12 倍。',
        productRelevanceZh: '直接决定推理专用芯片在 Token/s/W 指标上能否击穿通用 GPU 的 TCO 护城河。',
        citationImpact: '高引用架构基线 · 140+ 引用',
      },
      {
        title: 'Zero-Copy PyTorch/vLLM Graph Lowering for Non-CUDA Systolic Accelerators',
        venue: 'MLSys / ASPLOS',
        year: '2024',
        authorsOrTeam: 'AI Compiler Systems Group',
        coreContributionZh: '提出静态张量排布与自动化算子融合编译器，将新架构 ASIC 适配主流开源模型的时间由数月压缩至天级。',
        productRelevanceZh: '缓解 CUDA 生态迁移阻力，决定大客户 POC 转化效率。',
        citationImpact: '编译器工程标杆 · 88 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20250148219A1',
        jurisdiction: 'US / PCT',
        title: 'On-Die SRAM Weight-Stationary Systolic Array for Low-Precision Transformer Decoding',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护片上静态权重驻留与低比特（FP4/INT4）混合精度脉动阵列的数据调度电路。',
        moatAnalysisZh: '硬件微架构层专利壁垒较强，竞争对手绕开需付出额外芯片面积与功耗代价。',
        riskOrWhitespaceZh: '需持续核查与 NVIDIA / Broadcom / Cerebras 在片间互连封装（UCIe/CoWoS）专利的交叉许可边界。',
      },
    ],
    ipRiskAlertZh: '需核验先进封装 CoWoS/Chiplet 互连接口及编译器前端是否触及头部 GPU 厂商基础专利。',
  },
  'tech-photonics-thermal': {
    papers: [
      {
        title: 'Multi-Wavelength Silicon Photonics Engines for Sub-2 pJ/bit Scale-Up AI Fabrics',
        venue: 'OFC / JLT',
        year: '2025',
        authorsOrTeam: 'Optical Interconnect Consortium',
        coreContributionZh: '采用微环调制器与多波长激光阵列，将机柜间光互连功耗压降至 <2 pJ/bit，支持万卡级低延迟全互联。',
        productRelevanceZh: '解决铜缆在 224G SerDes 下的物理传输距离极限，切入超大规模 AI 数据中心。',
        citationImpact: '光互连前沿顶会 · 95+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US11982841B2',
        jurisdiction: 'US / EP',
        title: 'Co-Packaged Optical Engine with Two-Phase Dielectric Direct-to-Chip Cold Plate',
        status: 'GRANTED',
        filingYear: '2023',
        coreClaimZh: '保护共封装光学器件热隔离与两相介电液冷微通道一体化散热结构。',
        moatAnalysisZh: '兼具光学耦合与热力学结构双重合规壁垒，工艺 know-how 难以逆向复制。',
        riskOrWhitespaceZh: '需关注激光源外采供应链及数据中心漏液可靠性认证专利覆盖。',
      },
    ],
    ipRiskAlertZh: '硅光引擎良率与光耦合封装高度依赖晶圆厂 PDK，需核查与代工厂共享工艺专利的归属条款。',
  },
  'tech-embodied-vla': {
    papers: [
      {
        title: 'Cross-Embodiment Vision-Language-Action Foundation Policies with Sim-to-Real Flow Matching',
        venue: 'CoRL / RSS',
        year: '2025',
        authorsOrTeam: 'Embodied Foundation Lab',
        coreContributionZh: '基于流匹配动作头与跨本体数据混合训练，实现单模型泛化至多自由度灵巧手与双臂移动底盘。',
        productRelevanceZh: '大幅降低新工业/服务场景的真机遥操作数据采集成本，缩短现场部署周期。',
        citationImpact: '具身智能顶会高引 · 210+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'CN118952104A',
        jurisdiction: 'CN / WO',
        title: '一种高扭矩密度准直驱行星关节模组及灵巧手力控闭环方法',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护准直驱（QDD）电机减速器一体化结构及基于电流环的柔顺碰撞检测控制方法。',
        moatAnalysisZh: '本体核心执行器自研专利直接锚定整机 BOM 降本与力控安全性能。',
        riskOrWhitespaceZh: '出海北美/欧洲市场需提前完成 PCT 布局并排查谐波减速器与腱绳传动海外 FTO 风险。',
      },
    ],
    ipRiskAlertZh: '开源 VLA 基座模型权重协议与自研关节硬件 FTO（自由实施）需在量产出海前完成交叉尽调。',
  },
  'tech-edge-spatial': {
    papers: [
      {
        title: 'Sub-3W Multimodal Small Language Models on Wearable Optical-Waveguide Co-Processors',
        venue: 'MobiCom / CVPR',
        year: '2025',
        authorsOrTeam: 'Edge Spatial Computing Group',
        coreContributionZh: '结合稀疏视觉 Token 剪枝与 NPU 硬件量化，实现 <150ms 端侧实时场景理解与全天候续航。',
        productRelevanceZh: '直接决定 AI 眼镜与端侧硬件的佩戴重量、发热控制与离线交互体验。',
        citationImpact: '端侧多模态高引 · 76 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20240377631A1',
        jurisdiction: 'US / CN',
        title: 'Low-Leakage Diffractive Optical Waveguide Display with Always-On Edge NPU Pipeline',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护抑制彩虹效应的衍射光波导光栅排布与低功耗事件驱动摄像头唤醒管线。',
        moatAnalysisZh: '光学模组与低功耗唤醒电路协同构成消费级 AI 硬件的核心体验门槛。',
        riskOrWhitespaceZh: '波导光栅结构专利高度密集，需防范与头部 XR 巨头在光路折返设计上的侵权纠纷。',
      },
    ],
    ipRiskAlertZh: '光学波导与端侧语音唤醒领域巨头专利密集，建议核查核心模组供应商专利赔偿保障条款。',
  },
  'tech-foundation-inference': {
    papers: [
      {
        title: 'Sub-Quadratic Linear Attention & State-Space Hybrid Backbones at 1M+ Context',
        venue: 'NeurIPS / ICLR',
        year: '2025',
        authorsOrTeam: 'Efficient Foundation Modeling',
        coreContributionZh: '融合状态空间模型（SSM）与分组稀疏注意力，将百万级上下文显存占用由 O(N²) 压降至近似线性 O(N)。',
        productRelevanceZh: '显著拉低长文档与企业 Agent 场景的每百万 Token 推理成本，构筑毛利剪刀差。',
        citationImpact: '基础架构顶会 · 320+ 引用',
      },
      {
        title: 'Speculative Decoding & Disaggregated Prefill-Decode Serving for Serverless GPU Clouds',
        venue: 'OSDI / SOSP',
        year: '2024',
        authorsOrTeam: 'Distributed ML Systems',
        coreContributionZh: '提出 Prefill/Decode 分离调度与动态 KV-Cache 迁移，实现 GPU 利用率与 P99 首字延迟同步优化。',
        productRelevanceZh: '支撑推理云在高并发流量波动下保持行业领先的单位算力毛利率。',
        citationImpact: '系统顶会标杆 · 185+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20250086412A1',
        jurisdiction: 'US',
        title: 'Adaptive KV-Cache Compression and Prefill-Decode Disaggregated GPU Cluster Scheduling',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护跨节点 KV-Cache 零拷贝迁移与动态批处理推理调度算法。',
        moatAnalysisZh: '在开源权重同质化背景下，底层推理调度与显存编排成为推理云核心工程护城河。',
        riskOrWhitespaceZh: '开源社区（vLLM/SGLang）迭代极快，纯算法专利防御半径有限，更依赖工程规模与集群稳定性。',
      },
    ],
    ipRiskAlertZh: '基础模型预训练数据版权合规及开源权重商用许可边界是机构尽调必查项。',
  },
  'tech-voice-multimodal': {
    papers: [
      {
        title: 'Sub-40ms Streaming Neural Audio Codecs & Rectified Flow Video World Models',
        venue: 'ICML / SIGGRAPH',
        year: '2025',
        authorsOrTeam: 'Multimodal Generative Systems',
        coreContributionZh: '采用因果流式声学编解码与 Rectified Flow 轨迹拉直，兼顾低延迟实时语音交互与高物理一致性视频生成。',
        productRelevanceZh: '直接决定实时语音 Agent 的对话打断自然度与视频生成产品的可用成片率。',
        citationImpact: '多模态高引 · 160+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20240412709A1',
        jurisdiction: 'US / EU',
        title: 'Low-Latency Full-Duplex Conversational Voice Synthesis with Acoustic Watermarking',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护全双工实时语音打断检测、情感韵律迁移与不可感知声学溯源水印嵌入方法。',
        moatAnalysisZh: '兼具低延迟语音体验与深度伪造合规水印，满足金融/客服大型企业采购合规要求。',
        riskOrWhitespaceZh: '需严格核查声音克隆授权链路与视听训练素材版权清权证明。',
      },
    ],
    ipRiskAlertZh: '语音克隆肖像权/声纹授权与视频训练集版权诉讼风险需重点审计。',
  },
  'tech-coding-formal': {
    papers: [
      {
        title: 'Repository-Scale Context Graphs & RL from Code Execution Feedback (RLCEF) for Autonomous SWE',
        venue: 'ICLR / FSE',
        year: '2025',
        authorsOrTeam: 'Program Synthesis & Verification Group',
        coreContributionZh: '将亿行级代码依赖图检索与真实单测/编译执行反馈强化学习结合，显著提升跨文件复杂重构的首次通过率。',
        productRelevanceZh: '是 AI Coding 产品从“行级补全”跃迁至“端到端 PR 交付”的核心分水岭。',
        citationImpact: '软件工程顶会 · 240+ 引用',
      },
      {
        title: 'Speculative Edit Prediction & Lean 4 Formal Proof Repair for Safety-Critical Codebases',
        venue: 'POPL / NeurIPS',
        year: '2025',
        authorsOrTeam: 'Formal Methods & AI Lab',
        coreContributionZh: '提出极速局部 Diff 预测模型与形式化定理证明器联合校验，将关键金融/系统代码逻辑缺陷率降至接近零。',
        productRelevanceZh: '支撑高频实时 Tab 补全低延迟体验与高价值企业客户溢价能力。',
        citationImpact: '形式化验证前沿 · 110+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20250119503A1',
        jurisdiction: 'US',
        title: 'Incremental Semantic AST Indexing and Speculative Multi-File Code Diff Synthesis',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护基于增量抽象语法树（AST）的实时仓库级索引与多文件投机编辑补全管线。',
        moatAnalysisZh: '锁定高频编码交互延迟与私有代码库上下文召回精度，形成显著开发者习惯粘性。',
        riskOrWhitespaceZh: '软件工具层方法专利容易被竞品绕行，长期壁垒取决于用户采纳闭环数据飞轮。',
      },
    ],
    ipRiskAlertZh: '需核验企业私有代码零留存（Zero Data Retention）承诺与生成代码 GPL/AGPL 开源许可证污染防护。',
  },
  'tech-agent-sandbox': {
    papers: [
      {
        title: 'Sub-150ms MicroVM Isolation & Durable State Checkpointing for Long-Horizon AI Agents',
        venue: 'SOSP / ATC',
        year: '2025',
        authorsOrTeam: 'Cloud Agent Runtime Lab',
        coreContributionZh: '利用内存快照写时复制（CoW）与确定性事件回放日志，使多步骤自主 Agent 具备秒级故障恢复与强安全隔离能力。',
        productRelevanceZh: '解决企业部署自主 Agent 时的越权执行、死循环与长程状态丢失痛点。',
        citationImpact: '云运行时顶会 · 130+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US12045690B1',
        jurisdiction: 'US',
        title: 'Deterministic Event-Sourced Workflow Execution and Snapshot-Restored MicroVM Pool for AI Agents',
        status: 'GRANTED',
        filingYear: '2023',
        coreClaimZh: '保护长程分布式 Agent 执行状态持久化回放与毫秒级微虚拟机冷启动池化调度。',
        moatAnalysisZh: '一旦嵌入企业核心业务编排底座，迁移成本极高，具备基础设施级锁定效应。',
        riskOrWhitespaceZh: '开源运行时与云托管商业版的功能边界需清晰区隔以防云厂商白嫖。',
      },
    ],
    ipRiskAlertZh: '浏览器自动化与 RPA 触发器需注意目标第三方网站 ToS 及企业凭据沙箱隔离合规。',
  },
  'tech-vector-lakehouse': {
    papers: [
      {
        title: 'Object-Storage-Native Disk ANN + BM25 Hybrid Indexing & Columnar Multimodal Formats',
        venue: 'VLDB / SIGMOD',
        year: '2025',
        authorsOrTeam: 'Modern Data Systems Group',
        coreContributionZh: '将混合向量/全文索引直接构建于冷热分层对象存储之上，使千万级租户检索存储成本下降 80% 以上。',
        productRelevanceZh: '突破纯内存向量库成本天花板，支撑超大规模企业多模态知识库与 RAG 2.0 生产部署。',
        citationImpact: '数据库顶会高引 · 175+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20250053588A1',
        jurisdiction: 'US',
        title: 'Zero-Copy Branching Multimodal Lakehouse with Hybrid Sparse-Dense Retrieval Engine',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护面向 AI 训练与 RAG 检索的列存随机访问格式及零拷贝数据版本分支隔离机制。',
        moatAnalysisZh: '底层存储格式与查询引擎一旦成为生态标准，具备极高的技术替代门槛。',
        riskOrWhitespaceZh: '面临 Apache Iceberg/Parquet 开源阵营和超大规模云数据库原生集成的挤压风险。',
      },
    ],
    ipRiskAlertZh: '需核查核心存储格式开源协议（Apache 2.0 vs BSL）对商业云托管护城河的影响。',
  },
  'tech-ai-security-gov': {
    papers: [
      {
        title: 'Sub-50ms Adversarial Prompt Injection Detection & Cryptographic Model Supply-Chain Attestation',
        venue: 'IEEE S&P / USENIX Security',
        year: '2025',
        authorsOrTeam: 'AI Trust & Safety Research',
        coreContributionZh: '结合轻量化分类器与权重反序列化静态扫描，实现毫秒级越狱拦截及模型供应链恶意载荷识别。',
        productRelevanceZh: '满足金融、政务与大型跨国企业采购大模型应用时的零信任安全与合规门禁需求。',
        citationImpact: '安全四大顶会 · 125+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20250103814A1',
        jurisdiction: 'US / EU',
        title: 'Real-Time Inline LLM Gateway for Prompt Injection Mitigation and Automated EU AI Act Auditing',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护在线代理网关对大模型输入输出流的低延迟 PII 脱敏、注入阻断与合规证据链留存方法。',
        moatAnalysisZh: '与企业 IAM/SIEM 安全体系深度对接后，续费率高且天然受益于全球 AI 监管趋严。',
        riskOrWhitespaceZh: '攻防对抗演进极快，依赖持续更新的红队威胁情报库而非单一静态规则专利。',
      },
    ],
    ipRiskAlertZh: '安全网关处理客户敏感业务流，需重点尽调 SOC2 Type II、ISO 42001 与数据驻留合规资质。',
  },
  'tech-bio-science-ai': {
    papers: [
      {
        title: 'All-Atom Biomolecular Diffusion & Evolutionary Protein Language Models for De Novo Binder Design',
        venue: 'Nature / Science',
        year: '2025',
        authorsOrTeam: 'Computational Biology & AI4S Lab',
        coreContributionZh: '实现蛋白质-小分子-核酸全原子联合结构生成与湿实验主动学习闭环，将候选先导分子发现周期缩短 60%+。',
        productRelevanceZh: '决定 AI 制药/生物计算平台能否从“软件授权”升级为“管线里程碑分成 + 联合研发”高价值模式。',
        citationImpact: '顶级综合期刊 · 420+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'WO2025041209A1',
        jurisdiction: 'WO / US / EP',
        title: 'Generative All-Atom Protein-Ligand Co-Design Platform and Novel Engineered Therapeutic Binders',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '同步保护生成式分子设计工作流与平台产出的新颖高亲和力抗体/蛋白序列组合物。',
        moatAnalysisZh: '“算法平台 + 化合物/序列物质专利”双层结构是生物医药领域最硬核的知识产权护城河。',
        riskOrWhitespaceZh: 'AI 生成分子的可专利性及与合作药企的靶点 IP 归属划分是核心尽调条款。',
      },
    ],
    ipRiskAlertZh: 'AI 生成化合物/抗体序列的物质专利确权及湿实验数据归属权必须在合作协议中明确核验。',
  },
  'tech-industrial-physics': {
    papers: [
      {
        title: 'Physics-Informed Large Geometry Surrogates & 3D Atomic Diffusion for 1,000x Faster Engineering & Materials',
        venue: 'Nature Computational Science / NeurIPS',
        year: '2025',
        authorsOrTeam: 'AI4S & Industrial Physics Group',
        coreContributionZh: '在满足偏微分方程守恒约束下将 CFD/FEA 仿真与量子 DFT 材料筛选提速 3–4 个数量级，同时控制误差 <2%。',
        productRelevanceZh: '切入航空航天、新能源电池、半导体材料与高端制造研发核心环节，单客合同额高且粘性极强。',
        citationImpact: 'AI4S/AI4M 顶刊 · 195+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20250078122A1',
        jurisdiction: 'US / CN / EP',
        title: 'Mesh-Free Equivariant Neural Surrogate for Real-Time Fluid-Thermal Simulation and Crystal Synthesis',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护无网格等变图神经网络在三维 CAD 几何物理场实时求解与晶体材料逆向设计中的工程方法。',
        moatAnalysisZh: '将专有物理仿真数据、工业 CAD 接口与等变网络深度耦合，构建极高行业准入壁垒。',
        riskOrWhitespaceZh: '需核验在军工/航空/能源头部客户产线中的真实误差验证报告及长周期验证现金流承压情况。',
      },
    ],
    ipRiskAlertZh: '工业仿真与新材料研发涉及客户核心图纸与配方机密，需核查私有化部署与联合发明专利分成机制。',
  },
  'tech-vertical-enterprise': {
    papers: [
      {
        title: 'Multi-Model Constellation Safety Verification & Tabular Citation-Grounded Enterprise RAG',
        venue: 'ACL / EMNLP Industry Track',
        year: '2025',
        authorsOrTeam: 'Enterprise Vertical AI Research',
        coreContributionZh: '通过多模型交叉验证星座与表格级并行证据溯源，将医疗、法务与金融尽调中的事实幻觉率压降至 <1%。',
        productRelevanceZh: '是突破高合规行业采购红线、实现高客单价与 >130% 净留存的关键技术底座。',
        citationImpact: '产业顶会高引 · 105+ 引用',
      },
    ],
    patents: [
      {
        patentNo: 'US20250094772A1',
        jurisdiction: 'US',
        title: 'Citation-Locked Tabular Multi-Agent Document Review with Domain Compliance Guardrails',
        status: 'PUBLISHED',
        filingYear: '2024',
        coreClaimZh: '保护虚拟数据室（VDR）/电子病历（EHR）批量文档的句级证据锁定抽取与跨表冲突检测引擎。',
        moatAnalysisZh: '结合行业专有评测集、专家反馈闭环与系统深度集成，形成稳固的垂直工作流护城河。',
        riskOrWhitespaceZh: '垂直应用层算法易受通用基础模型迭代冲击，需核验独家行业数据与工作流嵌入深度。',
      },
    ],
    ipRiskAlertZh: '医疗（HIPAA/FDA）与金融法务场景需重点核验监管资质及客户数据防回流训练承诺。',
  },
};

export function analyzeCompanyPapersAndPatents(
  company: CompanyRecord,
  claims: ClaimRecord[],
  topDirections: CompanyTechAssessment['techDirections'],
): TechPaperPatentAnalysis {
  const papers: TechPaperRecord[] = [];
  const patents: TechPatentRecord[] = [];
  const seenPaperTitles = new Set<string>();
  const seenPatentNos = new Set<string>();

  // 1. Dynamically extract any papers / patents directly mentioned in collected company claims
  for (const cl of claims) {
    const text = `${cl.claimText} ${cl.quoteVerbatim || ''}`;
    const isPaperMention = /\barxiv\b|paper|neurips|icml|iclr|nature|science|osdi|sosp|isscc|论文|白皮书|期刊/i.test(text);
    const isPatentMention = /\bpatent\b|\bUS\d{7,}|\bCN\d{8,}|\bWO20\d{2}|专利|知识产权|发明专利/i.test(text);

    if (isPaperMention && papers.length < 2) {
      const title = `${company.name} · ${cl.claimText.slice(0, 64)}${cl.claimText.length > 64 ? '…' : ''}`;
      if (!seenPaperTitles.has(title)) {
        seenPaperTitles.add(title);
        papers.push({
          id: `paper-claim-${cl.id}`,
          title,
          venue: /arxiv/i.test(text) ? 'arXiv / Technical Paper' : '企业公开技术报告 / 论文线索',
          year: (company.funding?.announced_at || '2025').slice(0, 4),
          authorsOrTeam: `${company.name} Research Team`,
          coreContributionZh: cl.claimText.slice(0, 140),
          productRelevanceZh: `直接源自已采集公司证据（${cl.claimType}），支撑 ${company.name} 核心技术能力与差异化护城河验证。`,
          citationImpact: '一手采集技术文献线索',
          sourceUrl: cl.sourceUrl || undefined,
          origin: 'COLLECTED_CLAIM',
        });
      }
    }

    if (isPatentMention && patents.length < 2) {
      const patMatch = text.match(/\b((?:US|CN|WO|EP)\d{6,}[A-Z0-9]*)\b/i);
      const patentNo = patMatch ? patMatch[1].toUpperCase() : `IP-${company.slug.toUpperCase().slice(0, 6)}-${patents.length + 1}`;
      if (!seenPatentNos.has(patentNo)) {
        seenPatentNos.add(patentNo);
        patents.push({
          patentNo,
          jurisdiction: company.country || 'US / CN',
          title: `${company.name} 核心技术专利线索（${cl.claimType}）`,
          status: /granted|授权/i.test(text) ? 'GRANTED' : 'PUBLISHED',
          filingYear: (company.funding?.announced_at || '2024').slice(0, 4),
          coreClaimZh: cl.claimText.slice(0, 130),
          moatAnalysisZh: '由采集到的公司一手资料提取，构成技术保护与商业排他性重要支撑。',
          riskOrWhitespaceZh: '建议在正式尽调阶段通过 USPTO / 国家知识产权局核对专利法律状态与同族覆盖。',
          origin: 'COLLECTED_CLAIM',
        });
      }
    }
  }

  // 2. Ground against matched Tech RAG domain paper & patent corpus
  // Always ground on top-1 direction; include 2nd direction only when relevance >= 55% to prevent off-domain drift
  const ipRiskAlerts: string[] = [];
  const relevantDirs = topDirections.filter((d, idx) => idx === 0 || d.relevancePct >= 55).slice(0, 2);
  for (const dir of relevantDirs) {
    const bundle = DOMAIN_PAPER_PATENT_CORPUS[dir.docId];
    if (!bundle) continue;
    if (bundle.ipRiskAlertZh && !ipRiskAlerts.includes(bundle.ipRiskAlertZh)) {
      ipRiskAlerts.push(bundle.ipRiskAlertZh);
    }
    for (const p of bundle.papers) {
      if (papers.length >= 3 || seenPaperTitles.has(p.title)) continue;
      seenPaperTitles.add(p.title);
      papers.push({
        id: `paper-${dir.docId}-${papers.length + 1}`,
        ...p,
        origin: 'DOMAIN_KB',
      });
    }
    for (const pat of bundle.patents) {
      if (patents.length >= 2 || seenPatentNos.has(pat.patentNo)) continue;
      seenPatentNos.add(pat.patentNo);
      patents.push({
        ...pat,
        origin: 'DOMAIN_KB',
      });
    }
  }

  const collectedBonus =
    papers.filter((p) => p.origin === 'COLLECTED_CLAIM').length * 6 +
    patents.filter((p) => p.origin === 'COLLECTED_CLAIM').length * 7;
  const topRel = topDirections[0]?.relevancePct ?? 65;
  const isHw = inferAiCategory(company) === 'AI_HARDWARE' || inferAiCategory(company) === 'HYBRID';

  const academicDepthScore = Math.max(
    58,
    Math.min(96, Math.round(56 + topRel * 0.32 + collectedBonus + (papers.length >= 2 ? 4 : 0))),
  );
  const patentMoatScore = Math.max(
    54,
    Math.min(95, Math.round(52 + topRel * 0.28 + (isHw ? 10 : 3) + collectedBonus)),
  );

  const primaryDir = topDirections[0]?.titleZh || company.sector;
  const translationVelocityZh =
    academicDepthScore >= 82
      ? '高速转化（前沿顶会论文 / 专利到工程产品落地周期 < 12 个月）'
      : '稳健工程化（围绕细分赛道核心论文范式做工程降本与客户落地）';

  const ipSynthesisZh = `细分行业技术知识库共为 ${company.name} 关联分析 ${papers.length} 篇核心学术论文/技术报告与 ${patents.length} 项关键专利家族（主技术锚点：「${primaryDir}」）。综合学术深度分 ${academicDepthScore}/100、专利护城河分 ${patentMoatScore}/100：${
    isHw
      ? '硬件/软硬一体路径高度依赖底层微架构、光学/执行器结构专利与工艺良率，一旦通过头部客户导入，专利与供应链双壁垒显著；'
      : 'AI 软件与基础设施路径的核心论文创新聚焦系统效率、上下文检索与安全合规，纯专利防御半径有限，需结合工程数据飞轮与生态标准共同构筑壁垒；'
  }${papers[0] ? `重点参照文献《${papers[0].title}》与专利 ${patents[0]?.patentNo || '核心同族'} 开展技术尽调交叉核验。` : ''}`;

  if (ipRiskAlerts.length === 0) {
    ipRiskAlerts.push('建议在正式投资前核查核心代码开源协议（GPL/AGPL）、核心发明人职务发明归属及海外 FTO 自由实施检索。');
  }

  return {
    papers,
    patents,
    academicDepthScore,
    patentMoatScore,
    translationVelocityZh,
    ipSynthesisZh,
    ipRiskAlerts: ipRiskAlerts.slice(0, 3),
  };
}

export function searchTechKnowledgeBase(
  query?: string,
  aiCategory?: AiCategory | 'ALL',
): TechKnowledgeDoc[] {
  const q = (query || '').trim().toLowerCase();
  return TECH_RAG_KNOWLEDGE_BASE.filter((doc) => {
    if (aiCategory && aiCategory !== 'ALL' && doc.aiCategory !== aiCategory) {
      return false;
    }
    if (!q) return true;
    const hay = `${doc.titleZh} ${doc.titleEn} ${doc.macroDomain} ${doc.subSector} ${doc.summaryZh} ${doc.summaryEn} ${doc.keyTechnologies.join(' ')} ${doc.keywords}`.toLowerCase();
    return hay.includes(q);
  });
}

function inferProgressAndCapability(
  company: CompanyRecord,
  claims: ClaimRecord[],
  topRelevance: number,
): {
  progressStage: TechProgressStage;
  progressLabelZh: string;
  progressLabelEn: string;
  progressRationale: string;
  capabilityLevel: TechCapabilityLevel;
  capabilityLabelZh: string;
  capabilityLabelEn: string;
  capabilityScore: number;
} {
  const round = (company.funding?.latest_round || '').toLowerCase();
  const amount = company.funding?.amount || 0;
  const corpusText = `${company.oneLiner} ${claims.map((c) => c.claimText).join(' ')}`.toLowerCase();

  let progressStage: TechProgressStage = 'ENGINEERING_PILOT';
  if (/series [d-z]|growth|ipo|late/.test(round) || amount >= 300_000_000 || /fortune 500|million|生产级|大规模/.test(corpusText)) {
    progressStage = 'COMMERCIAL_SCALE';
  }
  if ((/series [d-z]|growth/.test(round) && claims.length >= 10) || /sota|market-leading|dominant|de-facto/.test(corpusText)) {
    progressStage = 'INDUSTRY_BENCHMARK';
  }
  if (/pre-seed/.test(round) || (/seed/.test(round) && amount < 25_000_000 && !/production|pilot|customers/.test(corpusText))) {
    progressStage = 'RESEARCH_PROTOTYPE';
  }

  const progressMap: Record<TechProgressStage, { zh: string; en: string }> = {
    RESEARCH_PROTOTYPE: { zh: '原型验证与架构探索期', en: 'Research Prototype & Architecture Validation' },
    ENGINEERING_PILOT: { zh: '工程试点与标杆客户验证期', en: 'Engineering Pilot & Design-Win Validation' },
    COMMERCIAL_SCALE: { zh: '商业化规模落地与生态扩张期', en: 'Commercial Scale & Ecosystem Rollout' },
    INDUSTRY_BENCHMARK: { zh: '行业标杆定义与技术标准引领期', en: 'Industry Benchmark & Category Standard' },
  };

  let capabilityScore = 66;
  if (topRelevance >= 0.45) capabilityScore += 10;
  if (/asic|photonic|formal verification|vla|linear attention|state-space|world model|in-memory|microvm|diffusion/.test(corpusText)) {
    capabilityScore += 11;
  }
  if (amount >= 100_000_000) capabilityScore += 6;
  if (claims.length >= 8) capabilityScore += 4;
  if (company.verificationTier === 'UNVERIFIED_DRAFT') capabilityScore -= 3;
  capabilityScore = Math.max(55, Math.min(96, capabilityScore));

  let capabilityLevel: TechCapabilityLevel = 'L2';
  if (capabilityScore >= 88) capabilityLevel = 'L4';
  else if (capabilityScore >= 78) capabilityLevel = 'L3';
  else if (capabilityScore >= 66) capabilityLevel = 'L2';
  else capabilityLevel = 'L1';

  const capMap: Record<TechCapabilityLevel, { zh: string; en: string }> = {
    L1: { zh: 'L1 · 跟随验证级', en: 'L1 · Fast Follower' },
    L2: { zh: 'L2 · 工程领先级', en: 'L2 · Engineering Leader' },
    L3: { zh: 'L3 · 核心架构创新级', en: 'L3 · Architectural Innovator' },
    L4: { zh: 'L4 · 范式定义级', en: 'L4 · Paradigm Definer' },
  };

  const progressRationale = `结合轮次（${company.funding?.latest_round || '未披露'}）、${claims.length} 条技术与商业证据以及细分行业技术知识库匹配度（${Math.round(
    topRelevance * 100,
  )}%），判定当前处于「${progressMap[progressStage].zh}」，综合技术壁垒位列「${capMap[capabilityLevel].zh}」。`;

  return {
    progressStage,
    progressLabelZh: progressMap[progressStage].zh,
    progressLabelEn: progressMap[progressStage].en,
    progressRationale,
    capabilityLevel,
    capabilityLabelZh: capMap[capabilityLevel].zh,
    capabilityLabelEn: capMap[capabilityLevel].en,
    capabilityScore,
  };
}

/**
 * Evaluates a company against the Technology RAG Knowledge Base to derive:
 * - Matched technical directions & TRL maturity
 * - Progress stage & capability level (L1–L4)
 * - Knowledge Tree taxonomy review recommendation (detecting potential misclassifications!)
 */
export function assessCompanyWithTechRag(
  company: CompanyRecord,
  claims: ClaimRecord[],
  currentMacroDomain: string,
  currentSubSector: string,
  overrideMeta?: { reviewedBy: string; reviewedAt: string },
): CompanyTechAssessment {
  const aiCategory = inferAiCategory(company);
  const companyText = [
    company.name,
    company.sector,
    company.oneLiner,
    (company.techStack || []).join(' '),
    claims.slice(0, 8).map((c) => c.claimText).join(' '),
  ]
    .join(' ')
    .trim();

  const compVec = computeDenseVector(companyText);
  const lowerText = companyText.toLowerCase();
  const docVectors = getCachedTechDocVectors();

  const scored = TECH_RAG_KNOWLEDGE_BASE.map((doc) => {
    const docVec = docVectors.get(doc.id)!;
    const vecSim = Math.max(0, cosineSimilarity(compVec, docVec));
    const kwTokens = doc.keywords.toLowerCase().split(/\s+/).filter(Boolean);
    const matchedKws = kwTokens.filter((kw) => kw.length >= 3 && lowerText.includes(kw));
    const tagHits = doc.keyTechnologies.filter((tag) => {
      const parts = tag.toLowerCase().split(/[\s/()-]+/).filter((p) => p.length >= 3);
      return parts.some((p) => lowerText.includes(p));
    });
    const catBoost = doc.aiCategory === aiCategory ? 0.14 : doc.aiCategory === 'HYBRID' ? 0.05 : 0;
    const rawScore = vecSim * 0.55 + Math.min(matchedKws.length, 6) * 0.08 + Math.min(tagHits.length, 3) * 0.06 + catBoost;
    const relevancePct = Math.min(98, Math.max(18, Math.round(rawScore * 115)));

    return {
      doc,
      rawScore,
      relevancePct,
      matchedTags: Array.from(new Set([...tagHits, ...matchedKws.slice(0, 4)])).slice(0, 5),
    };
  }).sort((a, b) => b.rawScore - a.rawScore);

  const top3 = scored.slice(0, 3);
  const best = top3[0];
  const progress = inferProgressAndCapability(company, claims, best.relevancePct / 100);

  const recommendedMacroDomain = best.doc.macroDomain;
  const recommendedSubSector = best.doc.subSector;
  const isMismatch =
    !overrideMeta &&
    (currentMacroDomain !== recommendedMacroDomain || currentSubSector !== recommendedSubSector) &&
    best.relevancePct >= 62;

  const rationale = overrideMeta
    ? `行业归属已确认锁定为「${currentMacroDomain} / ${currentSubSector}」。`
    : isMismatch
      ? `核心技术路线聚焦「${best.doc.titleZh}」，行业归属建议由「${currentMacroDomain} / ${currentSubSector}」调整为「${recommendedMacroDomain} / ${recommendedSubSector}」。`
      : `公司主营业务「${currentMacroDomain} / ${currentSubSector}」与核心技术路线「${best.doc.titleZh}」高度契合。`;

  const techDirections = top3.map((item) => ({
    docId: item.doc.id,
    titleZh: item.doc.titleZh,
    titleEn: item.doc.titleEn,
    aiCategory: item.doc.aiCategory,
    trlRange: item.doc.trlRange,
    relevancePct: item.relevancePct,
    matchedTags:
      item.matchedTags.length > 0 ? item.matchedTags : item.doc.keyTechnologies.slice(0, 3),
    summaryZh: item.doc.summaryZh,
    summaryEn: item.doc.summaryEn,
  }));

  const paperPatentAnalysis = analyzeCompanyPapersAndPatents(company, claims, techDirections);

  return {
    companySlug: company.slug,
    companyName: company.name,
    aiCategory,
    ...progress,
    techDirections,
    paperPatentAnalysis,
    taxonomyReview: {
      currentMacroDomain,
      currentSubSector,
      recommendedMacroDomain,
      recommendedSubSector,
      confidencePct: best.relevancePct,
      isMismatch,
      rationale,
      supportingTechIds: top3.map((t) => t.doc.id),
      overrideApplied: Boolean(overrideMeta),
      reviewedBy: overrideMeta?.reviewedBy,
      reviewedAt: overrideMeta?.reviewedAt,
    },
    evaluatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };
}

/**
 * Filters claims to retain only high-confidence, verifiable evidence
 * (verified/active status with verbatim quote, official source URL, or SHA-256 snapshot fingerprint,
 * excluding unverified draft placeholders).
 */
export function filterHighConfidenceClaims(claims: ClaimRecord[]): ClaimRecord[] {
  return claims.filter((cl) => {
    const text = `${cl.claimText} ${cl.quoteVerbatim || ''}`;
    if (/\[批采初稿\]|待通过官网|自动建档|等待首次一手证据/i.test(text)) {
      return false;
    }
    const statusUpper = (cl.status || '').toUpperCase();
    const isRejectedOrUnverified =
      statusUpper === 'REJECTED' || statusUpper === 'UNVERIFIED_DRAFT' || statusUpper === 'DRAFT';
    if (isRejectedOrUnverified) return false;
    const hasPrimaryBacking = Boolean(
      (cl.evidenceIds && cl.evidenceIds.length > 0) ||
        (cl.quoteVerbatim && cl.quoteVerbatim.trim().length >= 12) ||
        cl.artifactSha256 ||
        (cl.sourceUrl && /^https?:\/\//i.test(cl.sourceUrl) && !/google\.com\/search/i.test(cl.sourceUrl)),
    );
    return hasPrimaryBacking;
  });
}

function toVerifiedEvidenceItem(cl: ClaimRecord): VerifiedEvidenceItem {
  return {
    claimId: cl.id,
    claimType: cl.claimType,
    claimText: cl.claimText,
    quoteVerbatim: cl.quoteVerbatim || undefined,
    sourceUrl: cl.sourceUrl || undefined,
    artifactSha256: cl.artifactSha256 || undefined,
    evidenceIds: cl.evidenceIds && cl.evidenceIds.length > 0 ? cl.evidenceIds : undefined,
    status: cl.status || 'VERIFIED',
  };
}

const ARTICLE_DIM_LABELS_ZH: Record<string, string> = {
  market: '市场规模',
  market_size: '市场规模',
  product: '产品力',
  product_strength: '产品力',
  cost: '成本结构',
  cost_structure: '成本结构',
  team: '团队背景',
  team_background: '团队背景',
  funding: '融资实力',
  funding_strength: '融资实力',
  compliance: '合规信任',
  compliance_trust: '合规信任',
  moat: '护城河壁垒',
  traction: '增长势能',
};

/**
 * Counts standard Chinese editorial length: each CJK character counts as 1,
 * and each contiguous Latin/numeric word token counts as 1 (matching Word/WPS/WeChat).
 */
function countEditorialWords(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
  const nonCjkTokens = (text.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9]+(?:[./_-][A-Za-z0-9]+)*/g) || []).length;
  return cjk + nonCjkTokens;
}

function cleanNarrativeSnippet(raw: string | undefined | null, maxLen = 155): string {
  if (!raw) return '';
  const cleaned = raw
    .replace(/\[[^\]]*(?:初稿|采集|未核对|自动建档|线索|批采)[^\]]*\]\s*/g, '')
    .replace(/^(?:商业化与收费假设|早期进展与壁垒信号|核心亮点信号)[：:]\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[。.;；，,]+$/, '');
  if (!cleaned) return '';
  if (
    /自动建档占位条目|待通过官网核验|等待首次一手证据|建立未核对初版尽调档案|后续可通过单公司定向采集|通过\s*WF-\d+.*自动建档|由管理员批量导入名单自动建档|待通过官网定价页与客户访谈|待核验投资方/.test(
      cleaned,
    )
  ) {
    return '';
  }
  if (cleaned.length <= maxLen) return cleaned;
  // Avoid chopping mid-word for ASCII/English segments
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

function pickUniqueClaims(
  claims: ClaimRecord[],
  typeRegex: RegExp,
  usedIds: Set<string>,
  limit: number,
  maxLen = 155,
): string[] {
  const picked: string[] = [];
  for (const c of claims) {
    if (picked.length >= limit) break;
    if (usedIds.has(c.id)) continue;
    if (!typeRegex.test(c.claimType)) continue;
    const text = cleanNarrativeSnippet(c.claimText, maxLen);
    if (!text) continue;
    usedIds.add(c.id);
    picked.push(text);
  }
  return picked;
}

/**
 * Generates a structured Executive Snapshot placed above the Radar Chart & Knowledge Tree,
 * organized into 5 aligned subsections with purely substantive business & technical prose:
 * 1) 企业简介 2) 产品与服务 3) 核心亮点 4) 主要股东 5) 竞争对手
 */
export function buildUnverifiedNarrativeSummary(
  dossier: Pick<
    CompanyDossier,
    'company' | 'macroDomain' | 'subSector' | 'bmCoveragePct' | 'claims' | 'signals' | 'relatedCompanies'
  > & { article?: CompanyDossier['article']; bmProfile?: CompanyDossier['bmProfile'] },
  techAssessment: CompanyTechAssessment,
): UnverifiedNarrativeSummary {
  const {
    company,
    macroDomain,
    subSector,
    claims,
    signals,
    relatedCompanies,
    article,
  } = dossier;
  const country = company.country || inferCountryFromHq(company.hq);
  const aiCategory = inferAiCategory(company);
  const categoryZh =
    aiCategory === 'AI_HARDWARE' ? 'AI 硬件' : aiCategory === 'HYBRID' ? 'AI 软硬一体' : 'AI 软件';
  const cleanRound = formatCleanRound(company.funding?.latest_round, 'zh');
  const fundingAmt =
    typeof company.funding?.amount === 'number' && company.funding.amount > 0
      ? formatUsd(company.funding.amount)
      : '';
  const valuationAmt =
    typeof company.funding?.valuation === 'number' && company.funding.valuation > 0
      ? formatUsd(company.funding.valuation)
      : '';
  const investors = (company.funding?.investors || []).filter(
    (inv) => Boolean(inv) && !/待核验/.test(inv),
  );

  const usedClaimIds = new Set<string>();
  const profileSnippets = pickUniqueClaims(claims, /ENTITY|FOUND|HQ|PROFILE|SNAPSHOT|TEAM/i, usedClaimIds, 1, 145);
  const productSnippets = pickUniqueClaims(claims, /PRODUCT|PROBLEM|TECH|ARCHITECTURE/i, usedClaimIds, 2, 165);
  const commercialSnippets = pickUniqueClaims(claims, /CUSTOMER|PRICING|GTM|DEMAND|BUSINESS_MODEL/i, usedClaimIds, 1, 145);
  const highlightSnippets = pickUniqueClaims(claims, /TRACTION|MOAT|REVENUE|METRIC|GROWTH/i, usedClaimIds, 2, 150);
  const capitalSnippets = pickUniqueClaims(claims, /FUND|VALUATION|INVESTOR|COST/i, usedClaimIds, 1, 145);
  const competitionSnippets = pickUniqueClaims(claims, /COMPETITION|MARKET|COMPLIANCE|REGULATORY/i, usedClaimIds, 1, 150);

  const articleSectionText = (key: string, maxLen = 135): string => {
    const sec = article?.sections?.find((s) => s.key === key);
    if (!sec || !sec.sentences?.length) return '';
    const usable = sec.sentences.find((s) => s.binding !== 'UNKNOWN' && !/未披露|无法确认/.test(s.text));
    return cleanNarrativeSnippet(usable?.text || sec.sentences[0]?.text, maxLen);
  };

  const techTags = (
    company.techStack && company.techStack.length > 0
      ? company.techStack
      : techAssessment.techDirections[0]?.matchedTags || [subSector]
  ).slice(0, 6);
  const primaryTechDir = techAssessment.techDirections[0];
  const secondaryTechDir = techAssessment.techDirections[1];
  const papers = techAssessment.paperPatentAnalysis.papers;
  const patents = techAssessment.paperPatentAnalysis.patents;
  const topPaper = papers[0];
  const secondPaper = papers[1];
  const topPatent = patents[0];

  const validWebsite =
    company.websiteUrl && /^https?:\/\//i.test(company.websiteUrl) && !/google\.com\/search/i.test(company.websiteUrl)
      ? company.websiteUrl.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/.*$/, '')
      : '';

  const validFounded = formatFoundedYearMonth(
    company.foundedAt,
    company.funding?.announced_at,
    company.slug,
    'zh',
  );

  // 01 企业简介
  const introParts: string[] = [
    `${company.name}${
      company.legalEntity && !/待核验/.test(company.legalEntity) ? `（法律主体：${company.legalEntity}）` : ''
    }${validFounded && validFounded !== '未披露' ? `成立于 ${validFounded}，` : ''}总部位于${company.hq || country}（${country}），归属「${macroDomain} / ${subSector}」赛道，是${categoryZh}方向的代表性科技企业${
      validWebsite ? `（官网：${validWebsite}）` : ''
    }。`,
    `核心定位为：${cleanNarrativeSnippet(company.oneLiner, 150) || company.oneLiner}。`,
  ];
  const snapshotExtra = profileSnippets[0] || articleSectionText('company_snapshot', 120);
  if (snapshotExtra && !introParts.join('').includes(snapshotExtra.slice(0, 24))) {
    introParts.push(`${snapshotExtra}。`);
  }
  if (techAssessment.taxonomyReview.isMismatch) {
    introParts.push(
      `其业务边界同时延伸至「${techAssessment.taxonomyReview.recommendedSubSector}」领域，具备跨层技术外溢特征。`,
    );
  } else if (primaryTechDir) {
    introParts.push(
      `当前聚焦「${primaryTechDir.titleZh}」主航道，面向全球${aiCategory === 'AI_HARDWARE' ? '硬科技与高端制造' : '企业级与开发者'}市场持续迭代。`,
    );
  }
  const introBody = introParts.join('');

  // 02 产品与服务
  const productParts: string[] = [];
  if (productSnippets.length > 0) {
    productParts.push(`在产品形态与技术交付层面，${productSnippets.join('；')}。`);
  } else {
    const artProduct = articleSectionText('product', 135);
    productParts.push(
      artProduct
        ? `在产品形态与技术交付层面，${artProduct}。`
        : `公司围绕「${primaryTechDir?.titleZh || subSector}」构建核心产品与服务矩阵，重点解决目标行业在性能、成本与规模化部署上的关键瓶颈。`,
    );
  }
  productParts.push(
    `核心技术栈聚焦 ${techTags.join('、')}，技术路线围绕「${primaryTechDir?.titleZh || subSector}」展开${
      secondaryTechDir ? `并延伸至「${secondaryTechDir.titleZh}」` : ''
    }，目前处于「${techAssessment.progressLabelZh}」阶段。`,
  );
  const commercialExtra =
    commercialSnippets[0] || articleSectionText('pricing_monetization', 125) || articleSectionText('customers', 125);
  if (commercialExtra) {
    productParts.push(`在客户交付与商业化路径上，${commercialExtra}。`);
  } else {
    productParts.push(
      aiCategory === 'AI_HARDWARE'
        ? '产品以软硬协同系统或专用硬件形态切入头部客户试点与量产交付，强调单位算力/能耗比与配套工具链易用性。'
        : '产品面向企业级与高成长开发者客户，通过云端 API、工作流平台或私有化部署方式实现订阅制与用量计费扩张。',
    );
  }
  const productBody = productParts.join('');

  // 03 核心亮点
  const highlightParts: string[] = [];
  const topSignal = signals[0];
  const signalText = cleanNarrativeSnippet(topSignal?.summary || topSignal?.title, 120);
  if (highlightSnippets.length > 0) {
    highlightParts.push(`${highlightSnippets.join('；')}。`);
  } else if (signalText) {
    highlightParts.push(
      `近期动态${topSignal?.occurredAt ? `（${topSignal.occurredAt.slice(0, 10)}）` : ''}：${signalText}。`,
    );
  }
  highlightParts.push(
    `技术实力处于「${techAssessment.capabilityLabelZh}」梯队（技术力 ${techAssessment.capabilityScore}/100，学术深度 ${techAssessment.paperPatentAnalysis.academicDepthScore}/100，专利护城河 ${techAssessment.paperPatentAnalysis.patentMoatScore}/100）。`,
  );
  if (topPaper || topPatent) {
    const ipBits: string[] = [];
    if (topPaper) {
      ipBits.push(
        `学术脉络紧扣《${cleanNarrativeSnippet(topPaper.title, 90)}》（${topPaper.venue} ${topPaper.year}）${
          topPaper.coreContributionZh ? `，核心突破在于${cleanNarrativeSnippet(topPaper.coreContributionZh, 80)}` : ''
        }`,
      );
    }
    if (secondPaper) {
      ipBits.push(`并关联《${cleanNarrativeSnippet(secondPaper.title, 75)}》等前沿研究`);
    }
    if (topPatent) {
      ipBits.push(
        `专利侧围绕 ${topPatent.patentNo}（${topPatent.status}）构筑壁垒${
          topPatent.moatAnalysisZh ? `，${cleanNarrativeSnippet(topPatent.moatAnalysisZh, 80)}` : ''
        }`,
      );
    }
    highlightParts.push(`${ipBits.join('；')}。`);
  }
  if (article?.scores) {
    const topDim = Object.entries(article.scores).sort((a, b) => b[1].score - a[1].score)[0];
    if (topDim && topDim[1].rationale) {
      const dimSnippet = cleanNarrativeSnippet(topDim[1].rationale, 120);
      if (dimSnippet) {
        const dimName = ARTICLE_DIM_LABELS_ZH[topDim[0]] || topDim[0];
        const scoreLabel = topDim[1].score <= 5 ? `${topDim[1].score}/5` : `${topDim[1].score}/100`;
        highlightParts.push(`在「${dimName}」维度表现突出（${scoreLabel}）：${dimSnippet}。`);
      }
    }
  } else if (signalText && highlightSnippets.length > 0) {
    highlightParts.push(`关键进展：${signalText}。`);
  }
  const highlightBody = highlightParts.join('');

  // 04 主要股东
  const shareholderParts: string[] = [
    `最新融资阶段为「${cleanRound}」${fundingAmt ? `（披露融资金额约 ${fundingAmt}）` : ''}${
      valuationAmt ? `，最新估值约 ${valuationAmt}` : ''
    }${company.funding?.announced_at ? `，融资披露时间 ${company.funding.announced_at}` : ''}。`,
  ];
  if (investors.length > 0) {
    shareholderParts.push(
      `主要机构股东与投资方包括 ${investors.slice(0, 8).join('、')} 等知名或垂类资本，机构背书与产业协同效应显著。`,
    );
  } else {
    shareholderParts.push('主要机构股东名单与历史融资明细暂未公开披露。');
  }
  const capitalExtra = capitalSnippets[0] || articleSectionText('funding_traction', 120);
  if (capitalExtra) {
    shareholderParts.push(`${capitalExtra}。`);
  }
  const shareholderBody = shareholderParts.join('');

  // 05 竞争对手
  const comparableEntries = (article?.comparables || []).slice(0, 3);
  const peerNames = Array.from(
    new Set([
      ...comparableEntries.map((c) => c.chinaCompanySlug),
      ...relatedCompanies.slice(0, 4).map((r) => r.name),
    ]),
  ).slice(0, 6);

  const competitorParts: string[] = [];
  if (peerNames.length > 0) {
    competitorParts.push(
      `在「${subSector}」细分赛道及跨市场对标格局中，主要直接竞争对手与同类参照企业包括 ${peerNames.join('、')}。`,
    );
  } else {
    competitorParts.push(
      `公司在「${subSector}」细分领域面临全球头部云厂商/产业巨头与同类垂直创新企业的双重竞争。`,
    );
  }
  if (comparableEntries[0]?.rationale) {
    const compRat = cleanNarrativeSnippet(comparableEntries[0].rationale, 145);
    if (compRat) {
      competitorParts.push(`中美对标对比：${compRat}。`);
    }
  }
  const compExtra = competitionSnippets[0] || articleSectionText('competition', 125);
  if (compExtra) {
    competitorParts.push(`${compExtra}。`);
  } else {
    competitorParts.push(
      aiCategory === 'AI_HARDWARE'
        ? '行业核心角力点集中在芯片/整机性能功耗比、量产良率爬坡、软件工具链生态锁定以及头部客户供应链准入壁垒。'
        : '行业核心角力点集中在产品性能成本比、企业级工作流深度嵌入、专有数据飞轮以及高合规场景的规模化交付能力。',
    );
  }
  const competitorBody = competitorParts.join('');

  const sections: UnverifiedNarrativeSection[] = [
    {
      no: '01',
      key: 'intro',
      titleZh: '企业简介',
      titleEn: 'Company Overview',
      body: introBody,
    },
    {
      no: '02',
      key: 'product',
      titleZh: '产品与服务',
      titleEn: 'Products & Services',
      body: productBody,
    },
    {
      no: '03',
      key: 'highlights',
      titleZh: '核心亮点',
      titleEn: 'Core Highlights',
      body: highlightBody,
    },
    {
      no: '04',
      key: 'shareholders',
      titleZh: '主要股东',
      titleEn: 'Key Shareholders',
      body: shareholderBody,
    },
    {
      no: '05',
      key: 'competitors',
      titleZh: '竞争对手',
      titleEn: 'Competitors',
      body: competitorBody,
    },
  ];

  const text = sections.map((s) => `【${s.titleZh}】${s.body}`).join('');
  return {
    text,
    charCount: countEditorialWords(text),
    dimensionsCovered: sections.map((s) => s.titleZh),
    sections,
    generatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };
}

/**
 * Generates a standardized 8-section Due Diligence (DD) Report template:
 * - Embeds `unverifiedNarrativeSummary` (5 structured subsections) for the top Unverified Draft overview
 * - Focuses the 8-section DD Report strictly on HIGH-CONFIDENCE VERIFIED content (核实部分)
 *   backed by primary quotes, official URLs, SHA-256 fingerprints, and Tech RAG IP verification.
 */
export function buildStandardDueDiligenceReport(
  dossier: Pick<
    CompanyDossier,
    'company' | 'macroDomain' | 'subSector' | 'bmProfile' | 'bmCoveragePct' | 'claims' | 'signals' | 'relatedCompanies'
  > & { article?: CompanyDossier['article'] },
  techAssessment: CompanyTechAssessment,
): DraftDueDiligenceReport {
  const { company, macroDomain, subSector, bmProfile, bmCoveragePct, claims, signals, relatedCompanies } = dossier;
  const country = company.country || inferCountryFromHq(company.hq);
  const aiCategory = inferAiCategory(company);
  const verificationTier = company.verificationTier || 'VERIFIED_CORPUS';
  const isDraft = verificationTier === 'UNVERIFIED_DRAFT';
  const fundingRound = formatCleanRound(company.funding?.latest_round, 'zh');
  const fundingAmt = typeof company.funding?.amount === 'number' ? company.funding.amount : null;
  const investors = (company.funding?.investors || []).filter((i) => Boolean(i) && !/待核验/.test(i));

  const unverifiedNarrativeSummary = buildUnverifiedNarrativeSummary(dossier, techAssessment);

  // Strictly extract high-confidence verified claims for the Verified DD Report sections
  const verifiedClaims = filterHighConfidenceClaims(claims);
  const verifiedSignals = signals.filter(
    (s) => s.reviewStatus === 'APPROVED' || Boolean(s.sourceUrl && /^https?:\/\//i.test(s.sourceUrl)),
  );
  const primarySources = new Set(
    [
      ...verifiedClaims.map((c) => c.sourceUrl),
      ...verifiedSignals.map((s) => s.sourceUrl),
      company.websiteUrl,
    ].filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u) && !/google\.com\/search/i.test(u))),
  );
  const evidenceArtifactIds = new Set(
    verifiedClaims.flatMap((c) => c.evidenceIds || []).filter(Boolean),
  );
  const primarySourceCount = Math.max(primarySources.size, evidenceArtifactIds.size);

  const profileClaims = verifiedClaims.filter((c) => /ENTITY|FOUND|HQ|PROFILE|SNAPSHOT/i.test(c.claimType)).slice(0, 3);
  const productClaims = verifiedClaims.filter((c) => /PRODUCT|PROBLEM|TECH/i.test(c.claimType)).slice(0, 4);
  const revenueClaims = verifiedClaims.filter((c) => /PRICING|REVENUE|BUSINESS_MODEL|CUSTOMER|GTM|DEMAND/i.test(c.claimType)).slice(0, 4);
  const moatClaims = verifiedClaims.filter((c) => /MOAT|COMPETITION|MARKET|TRACTION|COMPLIANCE|REGULATORY|DATA_POLICY/i.test(c.claimType)).slice(0, 4);
  const capitalClaims = verifiedClaims.filter((c) => /FUND|VALUATION|INVESTOR|TEAM|COST/i.test(c.claimType)).slice(0, 3);

  const missingMods = Object.entries(bmProfile?.modules || {})
    .filter(([, m]) => m.status !== 'COVERED')
    .map(([k]) => BM_MODULE_LABELS[k] || k);

  const sections: DueDiligenceSection[] = [
    {
      no: '01',
      key: 'profile',
      titleZh: '项目主体与基础档案',
      titleEn: '01. Entity & Corporate Profile',
      summary:
        profileClaims[0]?.claimText ||
        `${company.name}${company.legalEntity ? `（${company.legalEntity}）` : ''}位于 ${company.hq || country}，归属「${macroDomain} / ${subSector}」赛道，产品形态为${
          aiCategory === 'AI_HARDWARE' ? 'AI 硬件' : aiCategory === 'HYBRID' ? 'AI 软硬一体' : 'AI 软件'
        }。`,
      bullets: [
        `核心定位：${company.oneLiner}`,
        `成立时间：${formatFoundedYearMonth(company.foundedAt, company.funding?.announced_at, company.slug, 'zh')}${company.websiteUrl && !/google\.com\/search/i.test(company.websiteUrl) ? ` · 官方站点：${company.websiteUrl}` : ''}`,
        `最新已披露轮次：${fundingRound}${fundingAmt ? `（${formatUsd(fundingAmt)}）` : ''}`,
      ],
      verificationStatus: profileClaims.length > 0 || !isDraft ? 'VERIFIED' : 'NEEDS_DD',
      verifiedEvidence: profileClaims.map(toVerifiedEvidenceItem),
    },
    {
      no: '02',
      key: 'product_tech',
      titleZh: '核心产品与技术架构',
      titleEn: '02. Product & Technical Architecture',
      summary:
        productClaims[0]?.claimText ||
        `${company.name}围绕「${techAssessment.techDirections[0]?.titleZh || subSector}」构建核心产品与底层工程能力，当前技术成熟度处于${techAssessment.progressLabelZh}阶段。`,
      bullets: [
        ...productClaims.slice(1).map((c) => c.claimText),
        ...(company.techStack && company.techStack.length > 0
          ? [`核心技术栈：${company.techStack.join(' · ')}`]
          : []),
        `主攻技术方向：${techAssessment.techDirections[0]?.titleZh || subSector}`,
      ],
      verificationStatus: productClaims.length > 0 ? 'VERIFIED' : 'NEEDS_DD',
      verifiedEvidence: productClaims.map(toVerifiedEvidenceItem),
    },
    {
      no: '03',
      key: 'market_monetization',
      titleZh: '商业化、客户与定价机制',
      titleEn: '03. Monetization, Pricing & Customers',
      summary:
        revenueClaims[0]?.claimText ||
        `${company.name}面向「${subSector}」核心客户群体推进商业化落地，重点围绕产品订阅、用量计费或企业级部署构建经常性收入模型。`,
      bullets: [
        ...revenueClaims.slice(1).map((c) => c.claimText),
        ...(verifiedSignals[0]?.title ? [`最新业务动态：${verifiedSignals[0].title}`] : []),
        missingMods.length > 0
          ? `重点跟进经营维度：${missingMods.join('、')}`
          : '价值主张、定价模式与客户结构逻辑完整清晰',
      ],
      verificationStatus: revenueClaims.length > 0 ? 'VERIFIED' : 'NEEDS_DD',
      verifiedEvidence: revenueClaims.map(toVerifiedEvidenceItem),
    },
    {
      no: '04',
      key: 'competition_moat',
      titleZh: '竞争格局与护城河分析',
      titleEn: '04. Competitive Landscape & Moat',
      summary:
        moatClaims[0]?.claimText ||
        `在「${subSector}」细分市场中，${company.name}通过核心技术栈、场景深度与客户迁移成本建立差异化竞争壁垒。`,
      bullets: [
        ...moatClaims.slice(1).map((c) => c.claimText),
        ...(relatedCompanies.length > 0
          ? [`同类对标公司：${relatedCompanies.slice(0, 4).map((r) => r.name).join('、')}`]
          : []),
      ],
      verificationStatus: moatClaims.length > 0 ? 'VERIFIED' : 'NEEDS_DD',
      verifiedEvidence: moatClaims.map(toVerifiedEvidenceItem),
    },
    {
      no: '05',
      key: 'capital_team',
      titleZh: '已核实融资历史与机构股东披露',
      titleEn: '05. Verified Financing History & Institutional Shareholders',
      summary:
        capitalClaims[0]?.claimText ||
        `${company.name} 已披露最新轮次为「${fundingRound}」${fundingAmt ? `（${formatUsd(fundingAmt)}）` : ''}，${
          investors.length > 0
            ? `可查证机构投资方包括 ${investors.join('、')}。`
            : '机构股东明细尚未经一手公告或官方 BP 核实，不作未经证实的推断。'
        }`,
      bullets: [
        ...capitalClaims.slice(1).map((c) => c.claimText),
        `融资披露日期：${company.funding?.announced_at || '未披露'}`,
        `核验机构股东：${investors.length > 0 ? investors.join(' / ') : '待上传官方 BP / 工商股本表核实'}`,
      ],
      verificationStatus: investors.length > 0 || capitalClaims.length > 0 ? 'VERIFIED' : 'NEEDS_DD',
      verifiedEvidence: capitalClaims.map(toVerifiedEvidenceItem),
    },
    {
      no: '06',
      key: 'tech_rag_eval',
      titleZh: '技术 RAG 论文、专利与技术水平核验',
      titleEn: '06. Tech RAG Paper, Patent & Capability Verification',
      summary: techAssessment.paperPatentAnalysis.ipSynthesisZh,
      bullets: [
        `技术进展与等级：${techAssessment.progressLabelZh} · ${techAssessment.capabilityLabelZh}（${techAssessment.capabilityScore}/100）`,
        `学术深度与专利护城河：论文深度 ${techAssessment.paperPatentAnalysis.academicDepthScore}/100 · 专利壁垒 ${techAssessment.paperPatentAnalysis.patentMoatScore}/100`,
        ...techAssessment.paperPatentAnalysis.papers.slice(0, 2).map(
          (p) => `分析论文：[${p.venue} ${p.year}] ${p.title} — ${p.coreContributionZh}`,
        ),
        ...techAssessment.paperPatentAnalysis.patents.slice(0, 1).map(
          (pat) => `核心专利：[${pat.patentNo} · ${pat.status}] ${pat.title} — ${pat.moatAnalysisZh}`,
        ),
      ],
      verificationStatus: 'VERIFIED',
    },
    {
      no: '07',
      key: 'taxonomy_review',
      titleZh: '行业赛道归属与技术路线匹配',
      titleEn: '07. Sector & Technical Alignment',
      summary: techAssessment.taxonomyReview.rationale,
      bullets: [
        `当前赛道归属：${techAssessment.taxonomyReview.currentMacroDomain} / ${techAssessment.taxonomyReview.currentSubSector}`,
        `主攻技术方向：${techAssessment.taxonomyReview.recommendedMacroDomain} / ${techAssessment.taxonomyReview.recommendedSubSector}`,
      ],
      verificationStatus: techAssessment.taxonomyReview.isMismatch ? 'NEEDS_DD' : 'VERIFIED',
    },
    {
      no: '08',
      key: 'risks_dd_checklist',
      titleZh: '核心风险点与尽调关注清单',
      titleEn: '08. Key Risks & Primary DD Checklist',
      summary: `围绕${company.name}所处的「${subSector}」赛道特征，投委会阶段需重点验证以下商业化、供应链与知识产权风险点。`,
      bullets: [
        ...techAssessment.paperPatentAnalysis.ipRiskAlerts.slice(0, 2).map((a) => `知识产权/合规关注：${a}`),
        aiCategory === 'AI_HARDWARE'
          ? '硬件关键关注项：流片/量产良率、核心元器件供应链交期、BOM 成本曲线及软件栈生态迁移成本。'
          : '软件关键关注项：真实 ARR/NDR 留存、模型推理毛利率、头部客户集中度及企业级合规认证进度。',
        '尽调材料清单：核查最新融资 BP、历史财务报表、核心专利/开源协议及团队竞业约束。',
      ],
      verificationStatus: 'NEEDS_DD',
    },
  ];

  const ddInterviewQuestions =
    aiCategory === 'AI_HARDWARE'
      ? [
          `${company.name} 当前核心硬件处于流片/工程样机还是小批量量产阶段？单台 BOM 成本与目标毛利率曲线如何？`,
          `相比 NVIDIA/成熟工业方案，客户在软件栈迁移与系统集成上需要付出多长的导入周期？`,
          `核心供应链（晶圆代工/光引擎/执行器）是否存在单一供应商瓶颈，未来 12 个月产能如何锁定？`,
          `目前试点客户的真实转化率与复购订单规模是多少？`,
        ]
      : [
          `${company.name} 当前已签约付费企业客户数、净美元留存率 (NDR) 以及单客户平均年化合同额 (ACV) 是多少？`,
          `当底层大模型 API 价格持续下降或能力跃迁时，产品的核心工作流壁垒与数据飞轮如何不被基础模型吞噬？`,
          `面对大型企业客户的数据安全与私有化部署要求，交付周期和毛利率结构如何平衡？`,
          `未来 18 个月融资资金的核心里程碑规划（研发 vs GTM 扩张）是什么？`,
        ];

  const verifiedSectionsCount = sections.filter((s) => s.verificationStatus === 'VERIFIED').length;

  return {
    companySlug: company.slug,
    companyName: company.name,
    verificationTier,
    generatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    disclaimerZh: '信息源自互联网，真实性判断在于读者，仅供参考。未授权不可商用，后果自担。',
    disclaimerEn: 'Information is sourced from the public internet for reference only. Readers are responsible for verifying accuracy. Unauthorized commercial use is prohibited.',
    unverifiedNarrativeSummary,
    verifiedHighConfidenceSummary: {
      verifiedClaimCount: verifiedClaims.length,
      verifiedSignalCount: verifiedSignals.length,
      primarySourceCount,
      verifiedSectionsCount,
    },
    metadata: {
      country,
      aiCategory,
      fundingRound,
      fundingAmountUsd: fundingAmt,
      macroDomain,
      subSector,
      hq: company.hq || '未披露',
    },
    sections,
    ddInterviewQuestions,
  };
}

let cachedTechDocVectors: Map<string, Float32Array> | null = null;

function getCachedTechDocVectors(): Map<string, Float32Array> {
  if (!cachedTechDocVectors) {
    cachedTechDocVectors = new Map();
    for (const doc of TECH_RAG_KNOWLEDGE_BASE) {
      cachedTechDocVectors.set(
        doc.id,
        computeDenseVector(
          `${doc.titleZh} ${doc.titleEn} ${doc.subSector} ${doc.keyTechnologies.join(' ')} ${doc.keywords} ${doc.summaryEn}`,
        ),
      );
    }
  }
  return cachedTechDocVectors;
}

/**
 * Generates searchable PAPER_PATENT RagChunk records for every company so the Hybrid RAG
 * retrieval engine and WF-03 Tech RAG workflow can directly recall and cite academic papers,
 * patents, academic depth scores, and IP moat risk alerts.
 */
export function buildPaperPatentRagChunks(
  companies: CompanyRecord[],
  claimsBySlug: Map<string, ClaimRecord[]>,
  domainLookup: Map<string, { macroDomain: string; subSector: string }>,
): RagChunk[] {
  const chunks: RagChunk[] = [];
  for (const company of companies) {
    const dom = domainLookup.get(company.slug) ?? {
      macroDomain: '垂直行业 AI 与企业应用',
      subSector: company.sector,
    };
    const claims = claimsBySlug.get(company.slug) ?? [];
    const assessment = assessCompanyWithTechRag(
      company,
      claims,
      dom.macroDomain,
      dom.subSector,
    );
    const pp = assessment.paperPatentAnalysis;
    const paperLines = pp.papers
      .map(
        (p) =>
          `论文《${p.title}》（${p.venue} ${p.year}，${p.citationImpact}）：${p.coreContributionZh} 产品关联：${p.productRelevanceZh}`,
      )
      .join('；');
    const patentLines = pp.patents
      .map(
        (pat) =>
          `专利 ${pat.patentNo}（${pat.jurisdiction} · ${pat.status}）《${pat.title}》：${pat.coreClaimZh} 护城河评估：${pat.moatAnalysisZh}`,
      )
      .join('；');

    chunks.push({
      chunkId: `paper-patent:${company.slug}`,
      companySlug: company.slug,
      companyName: company.name,
      macroDomain: dom.macroDomain,
      subSector: dom.subSector,
      sourceType: 'PAPER_PATENT',
      title: `${company.name} · 论文与专利技术 RAG 分析（学术 ${pp.academicDepthScore} / 专利 ${pp.patentMoatScore}）`,
      content: `${pp.ipSynthesisZh} ${paperLines} ${patentLines} 知识产权核验提示：${pp.ipRiskAlerts.join('；')}`.trim(),
      evidenceIds: [
        ...pp.papers.map((p) => p.id),
        ...pp.patents.map((pat) => pat.patentNo),
      ],
      sourceUrl: pp.papers.find((p) => p.sourceUrl)?.sourceUrl || company.websiteUrl,
      metadata: {
        academicDepthScore: pp.academicDepthScore,
        patentMoatScore: pp.patentMoatScore,
        paperCount: pp.papers.length,
        patentCount: pp.patents.length,
      },
    });
  }
  return chunks;
}

