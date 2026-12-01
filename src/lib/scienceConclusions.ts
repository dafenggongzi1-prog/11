import type {
  CompanyRecord,
  CompanyTechAssessment,
  ScienceResearchPayload,
} from '../types/starace';

export type ScienceVerdictLevel =
  | 'FRONTIER_BREAKTHROUGH'
  | 'ENGINEERING_INFLECTION'
  | 'APPLICATION_INTEGRATION'
  | 'EARLY_EXPLORATION';

export interface ScienceConclusionCard {
  key: 'scientific_feasibility' | 'lab_to_product' | 'technical_moat' | 'falsification_checkpoints';
  dimensionZh: string;
  dimensionEn: string;
  ratingLabelZh: string;
  ratingTone: 'strong' | 'moderate' | 'watch';
  conclusionZh: string;
  evidenceAnchors: string[];
}

export interface ScienceAnalysisSummary {
  verdictLevel: ScienceVerdictLevel;
  verdictBadgeZh: string;
  verdictBadgeEn: string;
  evidenceStrengthScore: number;
  literatureSourceLabelZh: string;
  literatureRecencyLabelZh: string;
  executiveConclusionZh: string;
  keyScientificThemes: string[];
  conclusions: ScienceConclusionCard[];
}

const VERDICT_META: Record<ScienceVerdictLevel, { zh: string; en: string }> = {
  FRONTIER_BREAKTHROUGH: {
    zh: '前沿科学突破型 · 学术与专利双强',
    en: 'Frontier Science Breakthrough',
  },
  ENGINEERING_INFLECTION: {
    zh: '工程拐点验证型 · 产学研加速收敛',
    en: 'Engineering Inflection & Scale-Up',
  },
  APPLICATION_INTEGRATION: {
    zh: '系统集成落地型 · 工程与场景驱动',
    en: 'Applied Systems Integration',
  },
  EARLY_EXPLORATION: {
    zh: '早期原理探索型 · 待更多实证检验',
    en: 'Early Scientific Exploration',
  },
};

/**
 * Pure deterministic synthesizer transforming live Open-Science literature (arXiv / Crossref)
 * and structured technical assessment (TRL, L1-L4, patent moat) into clear analytical conclusions.
 */
export function buildScienceAnalysisConclusions(params: {
  company: CompanyRecord;
  subSector: string;
  scienceResearch: ScienceResearchPayload | null;
  techAssessment: CompanyTechAssessment | null | undefined;
}): ScienceAnalysisSummary {
  const { company, subSector, scienceResearch, techAssessment } = params;

  const papers = scienceResearch?.papers ?? [];
  const liveCount = scienceResearch?.livePapersCount ?? 0;
  const kbPapers = techAssessment?.paperPatentAnalysis?.papers ?? [];
  const kbPatents = techAssessment?.paperPatentAnalysis?.patents ?? [];
  const academicScore = techAssessment?.paperPatentAnalysis?.academicDepthScore ?? 68;
  const patentScore = techAssessment?.paperPatentAnalysis?.patentMoatScore ?? 64;
  const capabilityScore = techAssessment?.capabilityScore ?? 70;
  const capabilityLevel = techAssessment?.capabilityLevel ?? 'L2';
  const progressStage = techAssessment?.progressStage ?? 'ENGINEERING_PILOT';
  const primaryDir = techAssessment?.techDirections?.[0]?.titleZh || subSector;
  const trlRange = techAssessment?.techDirections?.[0]?.trlRange || 'TRL 5–7';

  // Compute composite scientific evidence strength score (0-100)
  const liveBonus = liveCount >= 3 ? 8 : liveCount > 0 ? 4 : 0;
  const patentBonus = kbPatents.length >= 2 ? 4 : 0;
  const evidenceStrengthScore = Math.max(
    45,
    Math.min(98, Math.round(academicScore * 0.42 + capabilityScore * 0.36 + patentScore * 0.22 + liveBonus + patentBonus - 4)),
  );

  let verdictLevel: ScienceVerdictLevel = 'APPLICATION_INTEGRATION';
  if (academicScore >= 82 && capabilityScore >= 80) {
    verdictLevel = 'FRONTIER_BREAKTHROUGH';
  } else if (capabilityScore >= 72 || progressStage === 'COMMERCIAL_SCALE' || progressStage === 'INDUSTRY_BENCHMARK') {
    verdictLevel = 'ENGINEERING_INFLECTION';
  } else if (progressStage === 'RESEARCH_PROTOTYPE' && academicScore < 72) {
    verdictLevel = 'EARLY_EXPLORATION';
  }

  // Extract latest publication year from live or KB papers
  const years = [
    ...papers.map((p) => Number((p.publishedAt || '').slice(0, 4))),
    ...kbPapers.map((p) => Number(p.year)),
  ].filter((y) => Number.isFinite(y) && y >= 2018 && y <= 2030);
  const newestYear = years.length > 0 ? Math.max(...years) : 2025;

  const literatureSourceLabelZh =
    scienceResearch?.source === 'LIVE_ARXIV'
      ? `arXiv 实时预印本 (${liveCount} 篇) + 学科文献专利库`
      : scienceResearch?.source === 'LIVE_CROSSREF'
        ? `Crossref 同行评审库 (${liveCount} 篇) + 学科文献专利库`
        : `细分赛道学科知识图谱 (${kbPapers.length} 篇文献 · ${kbPatents.length} 项专利)`;

  const literatureRecencyLabelZh =
    newestYear >= 2025
      ? `${newestYear} 年最新前沿文献实时印证`
      : `核心经典文献跨期印证 (${newestYear})`;

  const keyScientificThemes = Array.from(
    new Set([
      ...(scienceResearch?.researchDirections ?? []),
      ...(techAssessment?.techDirections.map((d) => d.titleZh) ?? []),
      ...(company.techStack ?? []),
    ]),
  )
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);

  const isHardware = company.aiCategory === 'AI_HARDWARE' || company.aiCategory === 'HYBRID';
  const topLivePaper = papers[0];
  const topKbPaper = kbPapers[0];
  const topPatent = kbPatents[0];

  const executiveConclusionZh = `把「${literatureSourceLabelZh}」与技术图谱摆在一起交叉核验，${company.name} 在「${subSector}」赛道交出的答卷属于「${VERDICT_META[verdictLevel].zh}」（科学实证强度 ${evidenceStrengthScore}/100，能力评级 ${capabilityLevel}，成熟度区间 ${trlRange}）。${
    topLivePaper
      ? `最新文献《${topLivePaper.title.slice(0, 64)}${topLivePaper.title.length > 64 ? '…' : ''}》说明，「${primaryDir}」这波竞赛早已过了比谁故事讲得圆的阶段，大家都在死磕效率、精度与可靠性；`
      : `学科前沿文献印证「${primaryDir}」的底层物理与算法原理已经站得住脚；`
  }${
    isHardware
      ? '接下来决定生死的，不是发布会视频拍得有多炫，而是从实验室样机跨过量产良率与单位 BOM 成本那道鬼门关。'
      : '接下来决定生死的，不是榜单刷分高出那两个点，而是能不能把算法红利熬成低延迟架构、专有数据飞轮和让客户 CFO 愿意签字的续费率。'
  }`;

  const feasibilityTone: 'strong' | 'moderate' | 'watch' =
    academicScore >= 78 || liveCount >= 3 ? 'strong' : academicScore >= 65 ? 'moderate' : 'watch';
  const labToProductTone: 'strong' | 'moderate' | 'watch' =
    progressStage === 'COMMERCIAL_SCALE' || progressStage === 'INDUSTRY_BENCHMARK'
      ? 'strong'
      : progressStage === 'ENGINEERING_PILOT'
        ? 'moderate'
        : 'watch';
  const moatTone: 'strong' | 'moderate' | 'watch' =
    capabilityScore >= 80 || patentScore >= 80 ? 'strong' : capabilityScore >= 68 ? 'moderate' : 'watch';

  const conclusions: ScienceConclusionCard[] = [
    {
      key: 'scientific_feasibility',
      dimensionZh: '01 · 科学原理站不站得住',
      dimensionEn: 'Scientific Feasibility & Frontier Consensus',
      ratingLabelZh:
        feasibilityTone === 'strong'
          ? '原理扎实 · 学术热度高'
          : feasibilityTone === 'moderate'
            ? '原理走通 · 工程收敛中'
            : '原理探索期 · 仍待硬实证',
      ratingTone: feasibilityTone,
      conclusionZh: `围绕「${primaryDir}」共拉取了 ${papers.length + kbPapers.length} 篇实时与经典文献（学术深度 ${academicScore}/100）。好消息是，学界已经把底层可行性跑通了，不是空中楼阁；现实的一面是，最近论文的风向已从“炫单点 SOTA”全面转向系统泛化与能耗省电——谁省算力、省功耗，谁才拿得到门票。`,
      evidenceAnchors: [
        topLivePaper ? `${topLivePaper.source} (${topLivePaper.publishedAt}): ${topLivePaper.title.slice(0, 46)}` : `学科主锚点：${primaryDir}`,
        topKbPaper ? `领域代表文献：${topKbPaper.venue} (${topKbPaper.year})` : `成熟度参考：${trlRange}`,
      ],
    },
    {
      key: 'lab_to_product',
      dimensionZh: '02 · 从论文到产线的转化速度',
      dimensionEn: 'Lab-to-Product Translation & TRL',
      ratingLabelZh:
        techAssessment?.progressLabelZh ||
        (labToProductTone === 'strong' ? '商业化规模落地期' : '工程试点与标杆验证期'),
      ratingTone: labToProductTone,
      conclusionZh:
        techAssessment?.paperPatentAnalysis?.translationVelocityZh
          ? `${techAssessment.paperPatentAnalysis.translationVelocityZh}。项目眼下走到「${techAssessment.progressLabelZh}」，${
              isHardware
                ? 'PPT 里的良率永远是 99%，产线才是无情考官——核心要盯小批量工程样机切入规模制造时的 DFM、良率爬坡与批次一致性。'
                : '实验室跑通 Demo 只是热身赛，进了客户高并发生产环境，P99 延迟、宕机恢复和单次推理账单才是硬考题。'
            }`
          : `眼下正卡在 ${trlRange} 的过渡带，最需要证明的只有一件事：离开创始团队亲自调参，这套系统在客户现场还能不能稳定复现。`,
      evidenceAnchors: [
        `技术进展阶段：${techAssessment?.progressLabelZh || '工程验证期'}`,
        `成熟度基准：${trlRange}`,
      ],
    },
    {
      key: 'technical_moat',
      dimensionZh: '03 · 壁垒有多厚：专利与工程护城河',
      dimensionEn: 'Technical Moat & IP Defensibility',
      ratingLabelZh: `${capabilityLevel} · 专利护城河 ${patentScore}/100`,
      ratingTone: moatTone,
      conclusionZh: `${
        isHardware
          ? `硬科技/软硬一体这门生意前期苦，但一旦啃下底层结构专利、核心器件工艺与系统耦合（专利分 ${patentScore}/100，综合技术力 ${capabilityScore}/100），进了头部客户 BOM 清单，对手想靠降价撬走几乎难如登天。`
          : `纯靠几篇算法论文在 AI 软件赛道可挡不住开源社区“周末复现大军”（专利分 ${patentScore}/100）。真正能锁住客户的，是闭环专有数据飞轮、极致系统工程和让采购拍板的合规认证。`
      }`,
      evidenceAnchors: [
        topPatent ? `关联核心专利：${topPatent.patentNo} (${topPatent.status})` : `专利家族覆盖：${kbPatents.length} 项`,
        `核心技术栈：${(company.techStack || []).slice(0, 3).join(' / ') || primaryDir}`,
      ],
    },
    {
      key: 'falsification_checkpoints',
      dimensionZh: '04 · 投前必查的“照妖镜”清单',
      dimensionEn: 'Scientific Falsification & DD Checkpoints',
      ratingLabelZh: '投前必查 · 拒绝只看 Demo',
      ratingTone: 'watch',
      conclusionZh: isHardware
        ? `技术尽调别在展台看精心排练的 3 分钟 Demo：直接要求第三方拉去连续满载烤机测 MTBF、看极端温湿度下的性能衰减曲线，顺手把核心发明人的高校职务发明归属和海外 FTO 专利排雷查个底朝天。`
        : `技术尽调直接拿真实客户脱敏脏数据上盲测（顺便拉最新开源基座模型同场跑分），同时拆开算账——单次推理毛利、长尾幻觉兜底机制和核心依赖的开源协议合规性，一项都别放过。`,
      evidenceAnchors: [
        techAssessment?.paperPatentAnalysis?.ipRiskAlerts?.[0]?.slice(0, 56) ||
          '核查核心专利 FTO 自由实施与发明人归属',
        isHardware ? '实测连续满载运行可靠性与量产 BOM 良率' : '盲测真实客户任务成功率与单次推理毛利',
      ],
    },
  ];

  return {
    verdictLevel,
    verdictBadgeZh: VERDICT_META[verdictLevel].zh,
    verdictBadgeEn: VERDICT_META[verdictLevel].en,
    evidenceStrengthScore,
    literatureSourceLabelZh,
    literatureRecencyLabelZh,
    executiveConclusionZh,
    keyScientificThemes,
    conclusions,
  };
}
