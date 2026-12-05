import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileBarChart2,
  FlaskConical,
  GitBranch,
  Layers,
  Microscope,
  TrendingUp,
} from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import { buildBrokerageKnowledgeSynthesis } from '../lib/brokerageKnowledgeBase';
import { formatUsd } from '../lib/companyMetrics';
import { formatAiCategoryLabel, formatSubSectorLabel, useLocale } from '../lib/i18n';
import { buildScienceAnalysisConclusions } from '../lib/scienceConclusions';
import type {
  BrokerageResearchLivePayload,
  CompanyDossier,
  KnowledgeCompanyNode,
  ScienceResearchPayload,
} from '../types/starace';

export type DeepResearchSubView = 'all' | 'brokerage' | 'science' | 'teardown' | 'dd_bp';

interface DeepResearchPillarNavProps {
  activeSubView: DeepResearchSubView;
  onChangeSubView: (view: DeepResearchSubView) => void;
  brokerageCount: number;
  sciencePapersCount: number;
  teardownSectionsCount: number;
  bpCount: number;
}

export const DeepResearchPillarNav: React.FC<DeepResearchPillarNavProps> = ({
  activeSubView,
  onChangeSubView,
  brokerageCount,
  sciencePapersCount,
  teardownSectionsCount,
  bpCount,
}) => {
  const { t } = useLocale();
  const items: Array<{ id: DeepResearchSubView; label: string; count?: string }> = [
    { id: 'all', label: t('全景视图', 'All Modules') },
    {
      id: 'brokerage',
      label: t('01 券商行研知识库', '01 Brokerage Research KB'),
      count: `${brokerageCount}`,
    },
    {
      id: 'science',
      label: t('02 科学研究结论', '02 Science Analysis'),
      count: `${sciencePapersCount}`,
    },
    {
      id: 'teardown',
      label: t('03 公司深度拆解', '03 Deep Teardown'),
      count: `${teardownSectionsCount}`,
    },
    {
      id: 'dd_bp',
      label: t('04 尽调与 BP', '04 DD & Pitch Deck'),
      count: `${bpCount}`,
    },
  ];

  return (
    <nav
      aria-label={t('深度研究细分模块导航', 'Deep research section navigation')}
      data-testid="deep-research-pillar-nav"
      className="flex items-center gap-1.5 flex-wrap pb-4 border-b border-[#121212]"
    >
      {items.map((item) => {
        const active = activeSubView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            data-testid={`deep-research-pillar-${item.id}`}
            onClick={() => onChangeSubView(item.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
              active
                ? 'bg-[#121212] text-white border-[#121212]'
                : 'bg-[#f7f5f0] text-[#2b2b2b] border-[#dcd8cf] hover:border-[#121212] hover:text-[#121212]'
            }`}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span
                className={`font-data text-[10.5px] px-1 py-0.2 ${
                  active ? 'bg-[#e3120b] text-white' : 'bg-white text-[#555555] border border-[#dcd8cf]'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};

interface BrokerageKnowledgeSectionProps {
  dossier: CompanyDossier;
  allCompanies: KnowledgeCompanyNode[];
  canFetchLive?: boolean;
  onOpenIndustryReport?: (subSector: string) => void;
}

export const BrokerageKnowledgeSection: React.FC<BrokerageKnowledgeSectionProps> = ({
  dossier,
  allCompanies,
  canFetchLive = true,
  onOpenIndustryReport,
}) => {
  const { locale, t } = useLocale();
  const [liveBrokerage, setLiveBrokerage] = React.useState<BrokerageResearchLivePayload | null>(null);
  const [liveLoading, setLiveLoading] = React.useState(false);

  React.useEffect(() => {
    if (!canFetchLive) {
      setLiveBrokerage(null);
      setLiveLoading(false);
      return;
    }
    let active = true;
    setLiveLoading(true);
    apiFetch(
      `/api/companies/${encodeURIComponent(dossier.company.slug)}/brokerage-research`,
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { brokerage?: BrokerageResearchLivePayload } | BrokerageResearchLivePayload | null) => {
        if (!active || !data) return;
        const unwrapped =
          'brokerage' in data && data.brokerage ? data.brokerage : (data as BrokerageResearchLivePayload);
        if (unwrapped && Array.isArray(unwrapped.headlines)) {
          setLiveBrokerage(unwrapped);
        }
      })
      .catch(() => {
        if (active) setLiveBrokerage(null);
      })
      .finally(() => {
        if (active) setLiveLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dossier.company.slug, canFetchLive]);

  const synthesis = React.useMemo(
    () =>
      buildBrokerageKnowledgeSynthesis({
        company: dossier.company,
        subSector: dossier.subSector,
        macroDomain: dossier.macroDomain,
        allCompanies,
      }),
    [dossier.company, dossier.subSector, dossier.macroDomain, allCompanies],
  );

  const stanceToneClass =
    synthesis.consensusStance === 'OVERWEIGHT'
      ? 'bg-[#ebf5f4] text-[#0c5653] border-[#0f6e6a]'
      : synthesis.consensusStance === 'SELECTIVE_POSITIVE'
        ? 'bg-[#fdf5e9] text-[#7c4004] border-[#d99b38]'
        : 'bg-[#f1efe9] text-[#3f3f3f] border-[#bdb6a8]';

  return (
    <section
      data-testid="brokerage-knowledge-section"
      className="space-y-5 pt-2"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b-2 border-[#121212] pb-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-data text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {t(
                '01 · 专业金融机构与券商研究部知识库 · 自动关联',
                '01 · INSTITUTIONAL & BROKERAGE RESEARCH KNOWLEDGE BASE',
              )}
            </span>
          </div>
          <h2 className="font-editorial text-[22px] font-bold text-[#121212] leading-snug">
            {t(
              `「${formatSubSectorLabel(synthesis.subSector, locale)}」卖方研究共识与估值锚点`,
              `${formatSubSectorLabel(synthesis.subSector, locale)} Sell-Side Consensus & Valuation Anchors`,
            )}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <span className={`px-2.5 py-1 text-xs font-data font-bold border ${stanceToneClass}`}>
            {synthesis.consensusStanceZh}
          </span>
          {onOpenIndustryReport && (
            <button
              type="button"
              onClick={() => onOpenIndustryReport(synthesis.subSector)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold border border-[#121212] bg-white text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b] transition-colors cursor-pointer"
            >
              <FileBarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('打开完整行业研报', 'Full Sector Report')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Institutional Consensus + Company Positioning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 p-4 bg-[#f7f5f0] border border-[#dcd8cf] border-l-[4px] border-l-[#121212] space-y-2">
          <p className="font-data text-[11px] font-bold uppercase tracking-wider text-[#555555]">
            {t(
              `券商研究部联合共识（覆盖 ${synthesis.institutionCount} 家核心机构 · ${synthesis.updatedQuarter}）`,
              `Sell-Side Consensus (${synthesis.institutionCount} Institutions · ${synthesis.updatedQuarter})`,
            )}
          </p>
          <p className="text-[13.5px] text-[#1a1a1a] leading-relaxed">
            {synthesis.consensusSummaryZh}
          </p>
        </div>

        <div className="lg:col-span-5 p-4 bg-[#fdfaf4] border border-[#dcd8cf] border-l-[4px] border-l-[#0f6e6a] space-y-2">
          <div className="flex items-center justify-between gap-2 font-data text-[11px]">
            <span className="font-bold uppercase tracking-wider text-[#0f6e6a]">
              {t('标的定位 vs. 赛道基准', 'Company vs. Sub-Sector Benchmark')}
            </span>
            <span className="text-[#555555]">
              {t(
                `同赛道 ${synthesis.peerMetrics.peerCount} 家 · 2026 融资 ${synthesis.peerMetrics.deals2026Count} 起`,
                `${synthesis.peerMetrics.peerCount} Peers · ${synthesis.peerMetrics.deals2026Count} Deals in 2026`,
              )}
            </span>
          </div>
          <p className="text-[13px] text-[#222222] leading-relaxed">
            {synthesis.companyPositioningZh}
          </p>
          {synthesis.peerMetrics.medianFundingUsd && (
            <p className="font-data text-[11px] text-[#0c5653] font-semibold">
              {t(
                `细分赛道中位融资额：${formatUsd(synthesis.peerMetrics.medianFundingUsd)}（美 ${synthesis.peerMetrics.usCount} / 中 ${synthesis.peerMetrics.cnCount}）`,
                `Sub-Sector Median Funding: ${formatUsd(synthesis.peerMetrics.medianFundingUsd)} (US ${synthesis.peerMetrics.usCount} / CN ${synthesis.peerMetrics.cnCount})`,
              )}
            </p>
          )}
        </div>
      </div>

      {/* Value Chain Profit Pool Split */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-data font-bold uppercase tracking-wider text-[#555555]">
          <Layers className="w-3.5 h-3.5 text-[#e3120b]" aria-hidden="true" />
          <span>{t('券商产业链价值分配与毛利结构拆解', 'Brokerage Value-Chain & Gross Margin Map')}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {synthesis.valueChain.map((node, idx) => (
            <div
              key={node.stage}
              className="p-3.5 bg-white border border-[#dcd8cf] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 font-data text-[11px]">
                <span className="font-bold text-[#121212]">
                  0{idx + 1} · {node.stage}
                </span>
                <span className="px-1.5 py-0.5 bg-[#f1efe9] text-[#3f3f3f] font-semibold">
                  {node.moatConcentration}
                </span>
              </div>
              <p className="text-xs text-[#333333] leading-relaxed">{node.focusZh}</p>
              <p className="font-data text-[11.5px] font-bold text-[#0f6e6a] pt-0.5">
                {t('典型毛利率区间：', 'Typical Gross Margin: ')}
                {node.grossMarginRange}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Brokerage Department Reports Grid */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-data font-bold uppercase tracking-wider text-[#555555]">
          {t(
            `收录券商与金融机构研究部专题报告摘要 (${synthesis.briefs.length})`,
            `Institutional & Brokerage Research Briefs (${synthesis.briefs.length})`,
          )}
        </h3>
        <div
          data-testid="brokerage-briefs-grid"
          className="grid grid-cols-1 lg:grid-cols-3 gap-4"
        >
          {synthesis.briefs.map((brief) => (
            <article
              key={brief.id}
              className="p-4 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#121212] flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-editorial text-[15px] font-bold text-[#121212]">
                      {brief.institution}
                    </p>
                    <p className="font-data text-[11px] text-[#6f6f6f]">
                      {brief.department} · {brief.publishQuarter}
                    </p>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-data font-bold shrink-0 ${
                      brief.region === 'CN'
                        ? 'bg-[#fdf2f1] text-[#8c1612] border border-[#f2d0cd]'
                        : 'bg-[#eef3fa] text-[#1e375c] border border-[#cddbef]'
                    }`}
                  >
                    {brief.region === 'CN' ? t('中资券商', 'CN Broker') : t('海外投行', 'Global Bank')}
                  </span>
                </div>

                <h4 className="font-editorial text-[14px] font-bold text-[#121212] leading-snug">
                  {brief.reportTitle}
                </h4>

                <p className="text-xs text-[#2b2b2b] leading-relaxed">
                  {brief.coreViewpointZh}
                </p>

                <div className="p-2.5 bg-[#f7f5f0] border-l-2 border-[#e3120b] text-[11.5px] text-[#222222]">
                  <strong className="text-[#121212] block mb-0.5">
                    {t('估值锚点 / 定价逻辑：', 'Valuation Anchor:')}
                  </strong>
                  <span>{brief.valuationAnchor}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#ece7dc] space-y-1">
                <p className="font-data text-[10.5px] font-bold uppercase tracking-wider text-[#0f6e6a]">
                  {t('分析师核心跟踪指标', 'Key Analyst KPIs')}
                </p>
                <ul className="space-y-1 text-[11.5px] text-[#3f3f3f]">
                  {brief.keyMetricsToWatch.map((m, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <TrendingUp className="w-3 h-3 text-[#0f6e6a] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Live Auto-Fetched Brokerage Research Dispatches */}
      {(liveLoading || (liveBrokerage && liveBrokerage.headlines.length > 0)) && (
        <div
          data-testid="live-brokerage-dispatches"
          className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-data text-xs font-bold uppercase tracking-wider text-[#0f6e6a]">
              {liveLoading
                ? t('正在自动抓取细分赛道最新券商研报摘要...', 'Auto-fetching latest brokerage dispatches...')
                : t(
                    `自动抓取 · 券商研究部最新赛道研报速递 (${liveBrokerage?.headlines.length ?? 0})`,
                    `Live Fetched Brokerage Dispatches (${liveBrokerage?.headlines.length ?? 0})`,
                  )}
            </span>
            {liveBrokerage?.fetchedAt && (
              <span className="font-data text-[11px] text-[#6f6f6f]">
                {t('抓取时间：', 'Fetched: ')}
                {liveBrokerage.fetchedAt}
              </span>
            )}
          </div>
          {liveBrokerage && liveBrokerage.headlines.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {liveBrokerage.headlines.slice(0, 4).map((hl) => (
                <a
                  key={hl.id}
                  href={hl.url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 bg-white border border-[#dcd8cf] hover:border-[#121212] transition-colors flex flex-col justify-between gap-1.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 font-data text-[10.5px]">
                      <span className="px-1.5 py-0.5 bg-[#fdf2f1] text-[#8c1612] font-bold">
                        {hl.institution}
                      </span>
                      <span className="text-[#6f6f6f]">{hl.publishedAt}</span>
                    </div>
                    <p className="font-editorial text-[13.5px] font-bold text-[#121212] leading-snug line-clamp-2">
                      {hl.title}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 font-data text-[11px] font-bold text-[#0f6e6a]">
                    <span>{t('查看研报原文', 'Read Dispatch')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Brokerage Risk Consensus */}
      {synthesis.keyRiskConsensusZh.length > 0 && (
        <div className="p-3.5 bg-[#fffaf0] border border-[#e6d2a2] text-xs text-[#6b4900] space-y-1">
          <strong className="inline-flex items-center gap-1.5 font-data font-bold">
            <AlertTriangle className="w-3.5 h-3.5 text-[#b45f06]" aria-hidden="true" />
            <span>{t('券商研究部共同提示的赛道核心风险', 'Institutional Risk Consensus')}</span>
          </strong>
          <ul className="list-disc pl-5 space-y-0.5 leading-relaxed">
            {synthesis.keyRiskConsensusZh.map((risk, idx) => (
              <li key={idx}>{risk}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

interface ScienceConclusionsSectionProps {
  dossier: CompanyDossier;
  scienceResearch: ScienceResearchPayload | null;
  scienceLoading: boolean;
  isAdmin: boolean;
  taxonomyBusy: boolean;
  taxonomyNotice: string | null;
  onApplyTaxonomyOverride: () => void;
}

export const ScienceConclusionsSection: React.FC<ScienceConclusionsSectionProps> = ({
  dossier,
  scienceResearch,
  scienceLoading,
  isAdmin,
  taxonomyBusy,
  taxonomyNotice,
  onApplyTaxonomyOverride,
}) => {
  const { locale, t } = useLocale();
  const analysis = React.useMemo(
    () =>
      buildScienceAnalysisConclusions({
        company: dossier.company,
        subSector: dossier.subSector,
        scienceResearch,
        techAssessment: dossier.techAssessment,
      }),
    [dossier.company, dossier.subSector, scienceResearch, dossier.techAssessment],
  );

  const verdictColorClass =
    analysis.verdictLevel === 'FRONTIER_BREAKTHROUGH'
      ? 'bg-[#ebf5f4] text-[#0c5653] border-[#0f6e6a]'
      : analysis.verdictLevel === 'ENGINEERING_INFLECTION'
        ? 'bg-[#eef3fa] text-[#1e375c] border-[#2b4c7e]'
        : analysis.verdictLevel === 'APPLICATION_INTEGRATION'
          ? 'bg-[#fdf5e9] text-[#7c4004] border-[#b45f06]'
          : 'bg-[#f1efe9] text-[#3f3f3f] border-[#999999]';

  return (
    <section
      data-testid="science-conclusions-section"
      className="space-y-6 pt-6 border-t-2 border-[#121212]"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#dcd8cf] pb-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-data text-[11px] font-bold uppercase tracking-wider text-[#0f6e6a]">
            <Microscope className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {t(
                '02 · 科学研究能力分析结论 · OPEN-SCIENCE & 技术图谱交叉论证',
                '02 · SCIENTIFIC RESEARCH CONCLUSIONS · OPEN-SCIENCE & TECH GRAPH',
              )}
            </span>
          </div>
          <h2 className="font-editorial text-[22px] font-bold text-[#121212] leading-snug">
            {t(
              '前沿科学原理验证、工程转化效率与专利护城河结论',
              'Scientific Feasibility, Translation Velocity & Patent Moat Verdict',
            )}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 font-data text-xs">
          <span className={`px-2.5 py-1 font-bold border ${verdictColorClass}`}>
            {locale === 'en' ? analysis.verdictBadgeEn : analysis.verdictBadgeZh}
          </span>
          <span className="px-2.5 py-1 bg-[#121212] text-white font-bold">
            {t('科学基准能力得分', 'Scientific Benchmark Score')}: {analysis.evidenceStrengthScore}/100
          </span>
        </div>
      </div>

      {/* Scientific Benchmark Capability Score 4-KPI Strip */}
      <div
        data-testid="science-benchmark-score-strip"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-data"
      >
        <div className="p-3.5 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#0f6e6a]">
          <span className="text-[11px] text-[#6f6f6f] block">
            {t('科学研究基准能力得分', 'Scientific Benchmark Score')}
          </span>
          <strong className="text-2xl text-[#0f6e6a]">
            {analysis.evidenceStrengthScore}
            <span className="text-xs font-normal text-[#6f6f6f]"> / 100</span>
          </strong>
        </div>
        <div className="p-3.5 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#121212]">
          <span className="text-[11px] text-[#6f6f6f] block">
            {t('学术文献深度分', 'Academic Depth')}
          </span>
          <strong className="text-2xl text-[#121212]">
            {dossier.techAssessment?.paperPatentAnalysis?.academicDepthScore ?? 68}
            <span className="text-xs font-normal text-[#6f6f6f]"> / 100</span>
          </strong>
        </div>
        <div className="p-3.5 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#e3120b]">
          <span className="text-[11px] text-[#6f6f6f] block">
            {t('专利护城河分', 'Patent Moat')}
          </span>
          <strong className="text-2xl text-[#e3120b]">
            {dossier.techAssessment?.paperPatentAnalysis?.patentMoatScore ?? 64}
            <span className="text-xs font-normal text-[#6f6f6f]"> / 100</span>
          </strong>
        </div>
        <div className="p-3.5 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#2b4c7e]">
          <span className="text-[11px] text-[#6f6f6f] block">
            {t('技术能力评级 / TRL', 'Capability / TRL')}
          </span>
          <strong className="text-xl text-[#1e375c] block mt-0.5">
            {dossier.techAssessment?.capabilityLevel ?? 'L2'} ·{' '}
            {dossier.techAssessment?.techDirections?.[0]?.trlRange ?? 'TRL 5–7'}
          </strong>
        </div>
      </div>

      {/* Executive Scientific Verdict Banner */}
      <div
        data-testid="science-verdict-summary"
        className="p-4 bg-[#f7f5f0] border border-[#121212] border-l-[4px] border-l-[#0f6e6a] space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2 flex-wrap font-data text-[11px]">
          <span className="font-bold text-[#0f6e6a]">
            {t('科学研究综合判定：', 'Executive Scientific Verdict: ')}
            {analysis.literatureSourceLabelZh}
          </span>
          <span className="text-[#555555]">{analysis.literatureRecencyLabelZh}</span>
        </div>
        <p className="text-[14px] text-[#1a1a1a] leading-relaxed font-medium">
          {analysis.executiveConclusionZh}
        </p>
        {analysis.keyScientificThemes.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <span className="font-data text-[10.5px] font-bold text-[#6f6f6f]">
              {t('核心科学锚点：', 'Scientific Themes:')}
            </span>
            {analysis.keyScientificThemes.map((theme) => (
              <span
                key={theme}
                className="px-2 py-0.5 text-[11px] font-data bg-white border border-[#dcd8cf] text-[#222222]"
              >
                {theme}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 4 Structured Scientific Analysis Conclusion Cards */}
      <div
        data-testid="science-conclusions-grid"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {analysis.conclusions.map((card) => {
          const toneStyle =
            card.ratingTone === 'strong'
              ? {
                  border: 'border-t-[#0f6e6a]',
                  badge: 'bg-[#ebf5f4] text-[#0c5653]',
                }
              : card.ratingTone === 'moderate'
                ? {
                    border: 'border-t-[#2b4c7e]',
                    badge: 'bg-[#eef3fa] text-[#1e375c]',
                  }
                : {
                    border: 'border-t-[#b45f06]',
                    badge: 'bg-[#fdf5e9] text-[#7c4004]',
                  };
          return (
            <article
              key={card.key}
              className={`p-4 bg-white border border-[#dcd8cf] border-t-[3px] ${toneStyle.border} space-y-2.5`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-editorial text-[16px] font-bold text-[#121212] leading-snug">
                  {locale === 'en' ? card.dimensionEn : card.dimensionZh}
                </h3>
                <span className={`px-2 py-0.5 text-[10.5px] font-data font-bold shrink-0 ${toneStyle.badge}`}>
                  {card.ratingLabelZh}
                </span>
              </div>
              <p className="text-[13px] text-[#222222] leading-relaxed">
                {card.conclusionZh}
              </p>
              <div className="pt-2 border-t border-[#efede7] space-y-1">
                {card.evidenceAnchors.map((anchor, idx) => (
                  <p key={idx} className="font-data text-[11px] text-[#555555] truncate">
                    • {anchor}
                  </p>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {/* Live Open-Science Literature (arXiv & Crossref) */}
      <div className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0f6e6a]" aria-hidden="true" />
            <h3 className="font-editorial text-[17px] font-bold text-[#121212]">
              {t('实时学术文献证据链（arXiv / Crossref）', 'Live Open-Science Literature Evidence (arXiv & Crossref)')}
            </h3>
          </div>
          {scienceResearch?.queryUsed && (
            <span className="font-data text-[11px] text-[#555555]">
              Query: {scienceResearch.queryUsed}
            </span>
          )}
        </div>

        {scienceResearch?.technicalSynthesisZh && (
          <p className="text-[13px] text-[#2a2a2a] leading-relaxed bg-white p-3 border-l-2 border-[#0f6e6a]">
            {scienceResearch.technicalSynthesisZh}
          </p>
        )}

        {scienceLoading ? (
          <p className="text-xs text-[#6f6f6f] py-3">
            {t('正在实时连线 arXiv 与 Crossref 学术接口检索赛道论文...', 'Fetching live papers from arXiv & Crossref...')}
          </p>
        ) : scienceResearch && (scienceResearch.papers ?? []).length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="live-science-papers">
            {(scienceResearch.papers ?? []).slice(0, 6).map((p) => (
              <article
                key={p.id}
                className="p-3.5 bg-white border border-[#dcd8cf] flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <strong className="font-editorial text-[14px] text-[#121212] leading-snug">
                      {p.title}
                    </strong>
                    <span className="font-data text-[10px] font-bold text-[#0f6e6a] shrink-0 uppercase">
                      {p.source}
                    </span>
                  </div>
                  <p className="font-data text-[11px] text-[#6f6f6f]">
                    {p.publishedAt}
                    {(p.categories ?? []).length > 0 ? ` · ${(p.categories ?? []).slice(0, 2).join(', ')}` : ''}
                    {(p.authors ?? []).length > 0 ? ` · ${(p.authors ?? []).slice(0, 3).join(', ')}` : ''}
                  </p>
                  <p className="text-xs text-[#3f3f3f] leading-relaxed line-clamp-3">
                    {p.summary}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-1 text-[11px] font-data font-bold">
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0f6e6a] hover:underline"
                  >
                    <span>{t('阅读摘要 / 原文', 'Read Paper')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  {p.pdfUrl && (
                    <a
                      href={p.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#e3120b] hover:underline"
                    >
                      <span>PDF</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#6f6f6f]">
            {t('已结合细分赛道学科知识图谱整合技术演进文献（详见下方论文与核心专利分析）。', 'Domain technical papers and patents are integrated below.')}
          </p>
        )}
      </div>

      {/* Technical Readiness (TRL), Capability Level & Knowledge Tree Alignment */}
      {dossier.techAssessment && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#e3120b]" aria-hidden="true" />
              <h3 className="font-editorial text-[18px] font-bold text-[#121212]">
                {t('技术成熟度、能力评级与赛道知识图谱映射', 'Technical Readiness, Capability & Knowledge Graph Mapping')}
              </h3>
            </div>
            <span className="font-data text-xs text-[#6f6f6f]">
              {t('知识图谱更新时间：', 'Knowledge Graph Updated: ')}
              {dossier.techAssessment.evaluatedAt.slice(0, 10)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] space-y-1.5">
              <p className="text-[11px] font-data font-bold uppercase tracking-wider text-[#6f6f6f]">
                {t('技术进展阶段', 'Tech Progress Stage')}
              </p>
              <p className="font-editorial text-lg font-bold text-[#121212]">
                {locale === 'en'
                  ? dossier.techAssessment.progressLabelEn
                  : dossier.techAssessment.progressLabelZh}
              </p>
              <p className="text-xs text-[#3f3f3f] leading-relaxed">
                {dossier.techAssessment.progressRationale}
              </p>
            </div>

            <div className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-data font-bold uppercase tracking-wider text-[#6f6f6f]">
                <span>{t('技术实力水平评级', 'Capability Level')}</span>
                <span className="text-[#e3120b]">{dossier.techAssessment.capabilityLevel}</span>
              </div>
              <p className="font-editorial text-lg font-bold text-[#121212]">
                {locale === 'en'
                  ? dossier.techAssessment.capabilityLabelEn
                  : dossier.techAssessment.capabilityLabelZh}
              </p>
              <div className="space-y-1">
                <div className="h-2 bg-[#dcd8cf] overflow-hidden">
                  <div
                    className="h-full bg-[#e3120b]"
                    style={{ width: `${Math.min(100, dossier.techAssessment.capabilityScore)}%` }}
                  />
                </div>
                <p className="font-data text-[11px] text-[#6f6f6f]">
                  {t('综合技术力评分', 'Tech Score')}: {dossier.techAssessment.capabilityScore} / 100
                </p>
              </div>
            </div>

            <div
              className={`p-4 border space-y-2 ${
                dossier.techAssessment.taxonomyReview.isMismatch
                  ? 'bg-[#fff9e6] border-[#e0b84c]'
                  : 'bg-[#ebf5f4] border-[#0f6e6a]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-data font-bold uppercase tracking-wider text-[#121212]">
                  <GitBranch className="w-3.5 h-3.5 text-[#e3120b]" />
                  <span>{t('赛道知识树分类复核', 'Taxonomy Alignment')}</span>
                </span>
                <span className="font-data text-[11px] font-bold">
                  {dossier.techAssessment.taxonomyReview.confidencePct}%
                </span>
              </div>

              <div className="text-xs space-y-1">
                <p className="text-[#555555]">
                  {t('当前分类：', 'Current: ')}
                  <strong className="text-[#121212]">
                    {dossier.techAssessment.taxonomyReview.currentMacroDomain} /{' '}
                    {dossier.techAssessment.taxonomyReview.currentSubSector}
                  </strong>
                </p>
                <p className="text-[#555555]">
                  {t('知识图谱复核建议：', 'Knowledge Graph Suggestion: ')}
                  <strong className="text-[#0f6e6a]">
                    {dossier.techAssessment.taxonomyReview.recommendedMacroDomain} /{' '}
                    {dossier.techAssessment.taxonomyReview.recommendedSubSector}
                  </strong>
                </p>
              </div>

              <p className="text-[11.5px] text-[#3f3f3f] leading-snug">
                {dossier.techAssessment.taxonomyReview.rationale}
              </p>

              {dossier.techAssessment.taxonomyReview.isMismatch ? (
                isAdmin ? (
                  <button
                    type="button"
                    disabled={taxonomyBusy}
                    onClick={onApplyTaxonomyOverride}
                    className="w-full px-3 py-1.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
                  >
                    {taxonomyBusy
                      ? t('正在覆写知识树分类...', 'Applying override...')
                      : t('管理员一键采纳推荐分类', 'Apply Recommended Classification')}
                  </button>
                ) : (
                  <span className="inline-block text-[11px] font-semibold text-[#8a5d00]">
                    {t('已标记待管理员复核更新知识树', 'Flagged for admin taxonomy review')}
                  </span>
                )
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0f6e6a]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t('知识树归类与技术特征一致', 'Taxonomy aligns with technical profile')}</span>
                </span>
              )}

              {taxonomyNotice && (
                <p role="status" className="text-[11px] font-semibold text-[#0f6e6a]">
                  {taxonomyNotice}
                </p>
              )}
            </div>
          </div>

          {/* Matched Sub-Sector Tech Directions */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-data font-bold uppercase tracking-wider text-[#6f6f6f]">
              {t(
                `命中的细分赛道技术知识方向 (${dossier.techAssessment.techDirections.length})`,
                `Matched Technical Knowledge Directions (${dossier.techAssessment.techDirections.length})`,
              )}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {dossier.techAssessment.techDirections.map((dir) => (
                <div
                  key={dir.docId}
                  className="p-3.5 border border-[#dcd8cf] bg-white space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <strong className="font-editorial text-[15px] text-[#121212] leading-snug">
                      {locale === 'en' ? dir.titleEn : dir.titleZh}
                    </strong>
                    <span className="font-data text-xs font-bold text-[#e3120b] shrink-0">
                      {dir.relevancePct}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] font-data">
                    <span className="px-1.5 py-0.5 bg-[#f1efe9] text-[#3f3f3f]">
                      {dir.trlRange}
                    </span>
                    <span className="px-1.5 py-0.5 bg-[#131327] text-white">
                      {formatAiCategoryLabel(dir.aiCategory, locale)}
                    </span>
                  </div>
                  <p className="text-xs text-[#3f3f3f] leading-relaxed">
                    {locale === 'en' ? dir.summaryEn : dir.summaryZh}
                  </p>
                  {dir.matchedTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {dir.matchedTags.slice(0, 5).map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.5 text-[10px] font-data bg-[#ebf5f4] text-[#0f6e6a]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Domain Papers & Core Patent Moat Analysis */}
          {dossier.techAssessment.paperPatentAnalysis && (
            <div
              data-testid="science-paper-patent-matrix"
              className="pt-4 border-t border-[#dcd8cf] space-y-4"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-[#0f6e6a]" />
                  <h3 className="font-editorial text-[18px] font-bold text-[#121212]">
                    {t(
                      '领域关键论文与核心专利护城河分析',
                      'Domain Papers & Core Patent Moat Analysis',
                    )}
                  </h3>
                </div>
                <span className="font-data text-[11px] text-[#6f6f6f]">
                  {t(
                    `${dossier.techAssessment.paperPatentAnalysis.papers.length} 篇论文 · ${dossier.techAssessment.paperPatentAnalysis.patents.length} 项专利`,
                    `${dossier.techAssessment.paperPatentAnalysis.papers.length} Papers · ${dossier.techAssessment.paperPatentAnalysis.patents.length} Patents`,
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-data">
                <div className="p-3.5 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#0f6e6a]">
                  <span className="text-[11px] text-[#6f6f6f] block">
                    {t('学术深度评分', 'Academic Depth Score')}
                  </span>
                  <strong className="text-2xl text-[#0f6e6a]">
                    {dossier.techAssessment.paperPatentAnalysis.academicDepthScore}
                    <span className="text-xs font-normal text-[#6f6f6f]"> / 100</span>
                  </strong>
                </div>
                <div className="p-3.5 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#121212]">
                  <span className="text-[11px] text-[#6f6f6f] block">
                    {t('专利护城河评分', 'Patent Moat Score')}
                  </span>
                  <strong className="text-2xl text-[#121212]">
                    {dossier.techAssessment.paperPatentAnalysis.patentMoatScore}
                    <span className="text-xs font-normal text-[#6f6f6f]"> / 100</span>
                  </strong>
                </div>
                <div className="p-3.5 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#e3120b]">
                  <span className="text-[11px] text-[#6f6f6f] block">
                    {t('产学研转化速度', 'Research-to-Product Velocity')}
                  </span>
                  <p className="text-xs font-semibold text-[#121212] mt-1 leading-snug">
                    {dossier.techAssessment.paperPatentAnalysis.translationVelocityZh}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] space-y-2.5">
                <p className="text-[13.5px] text-[#1f1f1f] leading-relaxed">
                  {dossier.techAssessment.paperPatentAnalysis.ipSynthesisZh}
                </p>
                {dossier.techAssessment.paperPatentAnalysis.ipRiskAlerts.length > 0 && (
                  <div className="p-3 bg-[#fff9e6] border border-[#e5c158] text-xs text-[#6f4b00] space-y-1">
                    <strong className="inline-flex items-center gap-1 font-data">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#b45f06]" />
                      {t('知识产权与 FTO 尽调风险提示', 'IP & FTO Risk Alerts')}
                    </strong>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {dossier.techAssessment.paperPatentAnalysis.ipRiskAlerts.map((alert, idx) => (
                        <li key={idx}>{alert}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <h4 className="font-data text-xs font-bold uppercase tracking-wider text-[#0f6e6a] border-b border-[#b9dcd9] pb-1.5">
                    {t(
                      `采集与关联学术论文 (${dossier.techAssessment.paperPatentAnalysis.papers.length})`,
                      `Academic Papers (${dossier.techAssessment.paperPatentAnalysis.papers.length})`,
                    )}
                  </h4>
                  {dossier.techAssessment.paperPatentAnalysis.papers.map((paper) => (
                    <article
                      key={paper.id}
                      className="p-3.5 bg-white border border-[#dcd8cf] space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <strong className="font-editorial text-[14.5px] text-[#121212] leading-snug">
                          {paper.title}
                        </strong>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-data font-bold shrink-0 ${
                            paper.origin === 'COLLECTED_CLAIM'
                              ? 'bg-[#e3120b] text-white'
                              : 'bg-[#ebf5f4] text-[#0f6e6a]'
                          }`}
                        >
                          {paper.origin === 'COLLECTED_CLAIM'
                            ? t('一手采集', 'Collected')
                            : t('学科知识库', 'Domain KB')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap text-[11px] font-data text-[#555555]">
                        <span className="font-semibold text-[#121212]">
                          {paper.venue} ({paper.year})
                        </span>
                        <span>·</span>
                        <span>{paper.authorsOrTeam}</span>
                        <span>·</span>
                        <span className="text-[#0f6e6a] font-semibold">
                          {paper.citationImpact}
                        </span>
                      </div>
                      <p className="text-xs text-[#2b2b2b] leading-relaxed">
                        <strong className="text-[#121212]">
                          {t('核心贡献：', 'Core Contribution: ')}
                        </strong>
                        {paper.coreContributionZh}
                      </p>
                      <p className="text-xs text-[#4a4a4a] leading-relaxed">
                        <strong className="text-[#0f6e6a]">
                          {t('产品映射：', 'Product Relevance: ')}
                        </strong>
                        {paper.productRelevanceZh}
                      </p>
                      {paper.sourceUrl && (
                        <a
                          href={paper.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-data font-bold text-[#0f6e6a] hover:underline"
                        >
                          <span>{t('查看文献来源', 'View Paper Source')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </article>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <h4 className="font-data text-xs font-bold uppercase tracking-wider text-[#121212] border-b border-[#dcd8cf] pb-1.5">
                    {t(
                      `核心专利布局与护城河分析 (${dossier.techAssessment.paperPatentAnalysis.patents.length})`,
                      `Core Patent Portfolio & Moat (${dossier.techAssessment.paperPatentAnalysis.patents.length})`,
                    )}
                  </h4>
                  {dossier.techAssessment.paperPatentAnalysis.patents.map((pat) => (
                    <article
                      key={pat.patentNo}
                      className="p-3.5 bg-white border border-[#dcd8cf] space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap font-data text-[11px]">
                            <span className="px-1.5 py-0.5 bg-[#121212] text-white font-bold">
                              {pat.patentNo}
                            </span>
                            <span className="px-1.5 py-0.5 bg-[#f1efe9] text-[#3f3f3f]">
                              {pat.jurisdiction}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 font-bold ${
                                pat.status === 'GRANTED'
                                  ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                                  : 'bg-[#fff3cd] text-[#7a5200]'
                              }`}
                            >
                              {pat.status === 'GRANTED'
                                ? t('已授权', 'GRANTED')
                                : pat.status === 'PUBLISHED'
                                  ? t('已公开', 'PUBLISHED')
                                  : t('审查中', 'PENDING')}
                            </span>
                            <span className="text-[#6f6f6f]">{pat.filingYear}</span>
                          </div>
                          <strong className="font-editorial text-[14.5px] text-[#121212] leading-snug block pt-0.5">
                            {pat.title}
                          </strong>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-data font-bold shrink-0 ${
                            pat.origin === 'COLLECTED_CLAIM'
                              ? 'bg-[#e3120b] text-white'
                              : 'bg-[#f1efe9] text-[#3f3f3f]'
                          }`}
                        >
                          {pat.origin === 'COLLECTED_CLAIM'
                            ? t('一手采集', 'Collected')
                            : t('同族专利库', 'Patent KB')}
                        </span>
                      </div>
                      <p className="text-xs text-[#2b2b2b] leading-relaxed">
                        <strong className="text-[#121212]">
                          {t('核心权利要求：', 'Core Claim: ')}
                        </strong>
                        {pat.coreClaimZh}
                      </p>
                      <p className="text-xs text-[#0c4f4c] leading-relaxed">
                        <strong>{t('壁垒评估：', 'Moat Analysis: ')}</strong>
                        {pat.moatAnalysisZh}
                      </p>
                      <p className="text-[11.5px] text-[#7a5200] bg-[#fffaf0] px-2 py-1 border border-[#f0dfb0]">
                        <strong>{t('尽调关注点：', 'DD Watchpoint: ')}</strong>
                        {pat.riskOrWhitespaceZh}
                      </p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
