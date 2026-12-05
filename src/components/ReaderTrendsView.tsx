import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Bookmark, Check, FileText } from 'lucide-react';
import {
  computeTrendsAnalytics,
  type TrendsAnalyticsPayload,
  type TrendsTimeframe,
} from '../lib/trendsAnalytics';
import { formatMacroDomainLabel, formatSubSectorLabel, useLocale } from '../lib/i18n';
import { MACRO_DOMAINS, MACRO_DOMAIN_BY_NAME, SUB_SECTORS } from '../lib/vcTaxonomy';
import type { KnowledgeCompanyNode } from '../types/starace';

interface ReaderTrendsViewProps {
  companies?: KnowledgeCompanyNode[];
  isActiveMember: boolean;
  embedded?: boolean;
  followedSubSectors?: Set<string>;
  onSelectIndustry: (domainName: string) => void;
  onSelectSubSector?: (subSector: string, macroDomain?: string) => void;
  onToggleFollowSubSector?: (subSector: string) => void;
  onOpenIndustryReport?: (subSector: string) => void;
}

type IndustryBarMetric = 'deals' | 'capital' | 'valuation';

const FALLBACK_PALETTE = [
  '#a63429',
  '#131327',
  '#0f6e6a',
  '#2563eb',
  '#5b3a70',
  '#8a6d1d',
  '#3b5998',
  '#6b7280',
];

function getDomainColor(domain: string, index: number): string {
  return MACRO_DOMAIN_BY_NAME[domain]?.color || FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
}

function getShortDomainLabel(domain: string, locale: 'zh' | 'en'): string {
  const spec = MACRO_DOMAIN_BY_NAME[domain];
  if (spec) return locale === 'en' ? spec.shortNameEn : spec.shortNameZh;
  return domain;
}

function formatCompactCapital(usd: number | null | undefined): string {
  if (typeof usd !== 'number' || !Number.isFinite(usd) || usd <= 0) return '—';
  if (usd >= 1_000_000_000) return `$${(usd / 1_000_000_000).toFixed(2)}B`;
  if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(1)}M`;
  return `$${Math.round(usd / 1_000)}K`;
}

function formatMillions(m: number | null | undefined): string {
  if (typeof m !== 'number' || !Number.isFinite(m) || m <= 0) return '—';
  if (m >= 1000) return `$${(m / 1000).toFixed(2)}B`;
  if (m >= 100) return `$${Math.round(m)}M`;
  return `$${m.toFixed(1)}M`;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    dataKey?: string;
  }>;
  unitFormatter?: (val: number, name: string, dataKey?: string) => string;
}

const EditorialTooltip: React.FC<CustomTooltipProps> = ({
  active,
  label,
  payload,
  unitFormatter,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const visibleItems = payload.filter(
    (entry) => typeof entry.value === 'number' && Number.isFinite(entry.value) && entry.value > 0,
  );
  if (visibleItems.length === 0) return null;

  return (
    <div className="bg-white border border-[#121212] px-3.5 py-2.5 shadow-[0_6px_20px_rgba(18,18,18,0.12)] min-w-[190px]">
      {label && (
        <div className="text-[12px] font-bold text-[#121212] pb-1.5 mb-1.5 border-b border-[#dcd8cf] font-data">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {visibleItems.map((entry, idx) => {
          const numVal = Number(entry.value);
          const name = String(entry.name ?? '');
          const formatted = unitFormatter
            ? unitFormatter(numVal, name, entry.dataKey)
            : numVal.toLocaleString();
          return (
            <div
              key={`${name}-${idx}`}
              className="flex items-center justify-between gap-4 text-[12px]"
            >
              <span className="inline-flex items-center gap-1.5 text-[#3f3f3f] truncate max-w-[170px]">
                <span
                  aria-hidden="true"
                  className="inline-block w-2.5 h-2.5 shrink-0"
                  style={{ backgroundColor: entry.color || '#121212' }}
                />
                <span className="truncate">{name}</span>
              </span>
              <span className="font-data tabular-nums font-bold text-[#121212] shrink-0">
                {formatted}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ReaderTrendsView: React.FC<ReaderTrendsViewProps> = ({
  companies,
  isActiveMember,
  embedded = false,
  followedSubSectors = new Set<string>(),
  onSelectIndustry,
  onSelectSubSector,
  onToggleFollowSubSector,
  onOpenIndustryReport,
}) => {
  const { locale, t } = useLocale();
  const [timeframe, setTimeframe] = useState<TrendsTimeframe>('2026');
  const [selectedDomain, setSelectedDomain] = useState<string>('ALL');
  const [valuationScale, setValuationScale] = useState<'log' | 'linear'>('log');
  const [industryBarMetric, setIndustryBarMetric] = useState<IndustryBarMetric>('deals');
  const [granularity, setGranularity] = useState<'macro' | 'subsector'>('subsector');
  const [remotePayload, setRemotePayload] = useState<TrendsAnalyticsPayload | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);

  const hasLocalCorpus = Boolean(isActiveMember && companies && companies.length >= 100);

  // Instant client-side computation when authenticated bootstrap is loaded
  const localPayload = useMemo(() => {
    if (!hasLocalCorpus || !companies) return null;
    return computeTrendsAnalytics(
      companies.map((c) => ({
        slug: c.slug,
        name: c.name,
        macroDomain: c.macroDomain,
        subSector: c.subSector,
        country: c.country,
        fundingRound: c.fundingRound,
        fundingAmountUsd: c.fundingAmountUsd,
        valuationUsd: c.valuationUsd,
        fundingAnnouncedAt: c.fundingAnnouncedAt,
        foundedAt: c.foundedAt,
      })),
      { timeframe, selectedDomain },
    );
  }, [hasLocalCorpus, companies, timeframe, selectedDomain]);

  // Public aggregated API fallback for guests / non-members
  useEffect(() => {
    if (hasLocalCorpus) return;
    let cancelled = false;
    setLoadingRemote(true);
    setRemoteError(null);
    const params = new URLSearchParams({
      timeframe,
      domain: selectedDomain,
    });
    fetch(`/api/public/trends?${params.toString()}`)
      .then((resp) => {
        if (!resp.ok) throw new Error(t('无法加载行业趋势数据', 'Failed to load industry trends'));
        return resp.json() as Promise<TrendsAnalyticsPayload>;
      })
      .then((data) => {
        if (!cancelled) {
          setRemotePayload(data);
          setLoadingRemote(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRemoteError(err instanceof Error ? err.message : '加载失败');
          setLoadingRemote(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hasLocalCorpus, timeframe, selectedDomain, t]);

  const data = localPayload ?? remotePayload;

  // Flatten monthly stacked bar data for Recharts ComposedChart
  const monthlyChartData = useMemo(() => {
    if (!data) return [];
    return data.monthlyMomentum.map((m) => {
      const row: Record<string, string | number | null> = {
        month: m.month,
        label: m.label,
        totalDeals: m.totalDeals,
        totalCapitalM: m.totalCapitalM,
        medianValuationM: m.medianValuationM,
        p75ValuationM: m.p75ValuationM,
        cumulativeCapitalB: m.cumulativeCapitalB,
      };
      for (const dom of data.availableDomains) {
        row[dom] = m.byDomain[dom] ?? 0;
      }
      return row;
    });
  }, [data]);

  // Top 4 domains for multi-line stage valuation ladder clarity
  const topLadderDomains = useMemo(() => {
    if (!data) return [];
    if (selectedDomain !== 'ALL') return [selectedDomain];
    return data.availableDomains.slice(0, 4);
  }, [data, selectedDomain]);

  const ladderChartData = useMemo(() => {
    if (!data) return [];
    return data.valuationLadder.map((step) => {
      const row: Record<string, string | number | null> = {
        stage: step.stage,
        marketMedianM: step.marketMedianM,
        dealCount: step.dealCount,
      };
      for (const dom of topLadderDomains) {
        row[dom] = step.byDomainMedianM[dom] ?? null;
      }
      return row;
    });
  }, [data, topLadderDomains]);

  // Automatically drill down to granular sub-sectors when a specific Macro Domain is selected
  const effectiveGranularity: 'macro' | 'subsector' =
    selectedDomain !== 'ALL' ? 'subsector' : granularity;

  const industryBarData = useMemo(() => {
    if (!data) return [];
    if (effectiveGranularity === 'subsector' && Array.isArray(data.subSectorFrequency)) {
      return data.subSectorFrequency
        .map((item, idx) => ({
          key: item.subSector,
          domain: item.macroDomain,
          shortLabel: formatSubSectorLabel(item.subSector, locale),
          dealCount: item.dealCount,
          totalCapitalM: item.totalCapitalM,
          medianValuationM: item.medianValuationM ?? 0,
          sharePct: item.sharePct,
          color: getDomainColor(item.macroDomain, idx),
          metricValue:
            industryBarMetric === 'deals'
              ? item.dealCount
              : industryBarMetric === 'capital'
                ? item.totalCapitalM
                : item.medianValuationM ?? 0,
        }))
        .sort((a, b) => b.metricValue - a.metricValue)
        .slice(0, selectedDomain === 'ALL' ? 10 : 12);
    }
    return data.industryFrequency
      .map((item, idx) => ({
        key: item.domain,
        domain: item.domain,
        shortLabel: getShortDomainLabel(item.domain, locale),
        dealCount: item.dealCount,
        totalCapitalM: item.totalCapitalM,
        medianValuationM: item.medianValuationM ?? 0,
        sharePct: item.sharePct,
        color: getDomainColor(item.domain, idx),
        metricValue:
          industryBarMetric === 'deals'
            ? item.dealCount
            : industryBarMetric === 'capital'
              ? item.totalCapitalM
              : item.medianValuationM ?? 0,
      }))
      .sort((a, b) => b.metricValue - a.metricValue);
  }, [data, effectiveGranularity, industryBarMetric, locale, selectedDomain]);

  const activeDomainsForStack = useMemo(() => {
    if (!data) return [];
    if (selectedDomain !== 'ALL') return [selectedDomain];
    return data.availableDomains;
  }, [data, selectedDomain]);

  return (
    <div
      data-testid={embedded ? 'home-embedded-trends' : 'trends-page'}
      className={
        embedded
          ? 'mt-12 pt-8 border-t-2 border-[#121212] space-y-8'
          : 'max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-14 space-y-8'
      }
    >
      {/* Editorial Masthead Section Header */}
      <header className="space-y-4">
        <div>
          {!embedded && <hr className="rule-red" />}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-[12px] font-semibold tracking-wider text-[#e3120b] mb-1">
                {t(
                  `行业融资与估值监测 · ${SUB_SECTORS.length} 个原子细分赛道`,
                  `Sector Financing & Valuation · ${SUB_SECTORS.length} Atomic Sub-Sectors`,
                )}
              </p>
              {embedded ? (
                <h2 className="font-editorial text-[28px] sm:text-[34px] font-bold leading-tight text-[#121212] text-balance">
                  {t('行业融资频次与估值增长趋势', 'Financing Frequency & Valuation Growth Trends')}
                </h2>
              ) : (
                <h1 className="font-editorial text-[34px] sm:text-[42px] font-bold leading-tight text-[#121212] text-balance">
                  {t('行业融资频次与估值增长趋势', 'Financing Frequency & Valuation Growth Trends')}
                </h1>
              )}
              <p className="font-editorial text-[15.5px] text-[#3f3f3f] mt-2 leading-relaxed">
                {t(
                  '基于已收录的全球早期创业公司融资与轮次档案，追踪各细分赛道的月度交易频次、资本配置重心以及从种子轮至成长期的估值跃迁曲线；点击任意细分赛道可查阅行业分析报告并一键关注。',
                  'Tracking monthly deal velocity, capital concentration, and valuation expansion across 44 atomic sub-sectors. Click any sub-sector for its industry brief or to follow.',
                )}
              </p>
            </div>

            {/* Interactive Controls: Timeframe Segmented Switch + Industry Dropdown */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div
                role="group"
                aria-label={t('时间范围筛选', 'Timeframe filter')}
                className="inline-flex items-center bg-[#f1efe9] p-1 border border-[#dcd8cf]"
              >
                {(
                  [
                    { id: '2026', zh: '2026 全年', en: '2026 YTD' },
                    { id: 'H2_2026', zh: '2026 下半年', en: 'H2 2026' },
                    { id: 'ALL', zh: '全量档案', en: 'All Time' },
                  ] as const
                ).map((item) => {
                  const active = timeframe === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      data-testid={`trends-timeframe-${item.id}`}
                      onClick={() => setTimeframe(item.id)}
                      className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#121212] text-white'
                          : 'text-[#3f3f3f] hover:text-[#121212]'
                      }`}
                    >
                      {locale === 'en' ? item.en : item.zh}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label={t('按行业筛选趋势', 'Filter trends by industry')}
                data-testid="trends-domain-select"
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="border border-[#121212] bg-white text-[#121212] px-3 py-2 text-xs font-medium cursor-pointer max-w-[240px]"
              >
                <option value="ALL">
                  {t(
                    `全部 ${MACRO_DOMAINS.length} 大一级行业`,
                    `All ${MACRO_DOMAINS.length} Macro Sectors`,
                  )}
                </option>
                {(data?.availableDomains ?? []).map((dom) => (
                  <option key={dom} value={dom}>
                    {formatMacroDomainLabel(dom, locale)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Error State */}
      {remoteError && !data && (
        <div className="border border-[#e3120b] bg-[#fff5f5] p-6 text-sm text-[#9a0e09] flex items-center justify-between gap-4">
          <span>{remoteError}</span>
          <button
            type="button"
            onClick={() => setTimeframe((prev) => prev)}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#e3120b] text-white cursor-pointer"
          >
            {t('重试', 'Retry')}
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loadingRemote && !data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#121212] py-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="space-y-2">
                <div className="h-3 w-24 bg-[#efede7]" />
                <div className="h-8 w-28 bg-[#efede7]" />
              </div>
            ))}
          </div>
          <div className="h-[360px] bg-[#f7f5f0] border border-[#dcd8cf]" />
        </div>
      )}

      {data && (
        <>
          {/* 4-Column Editorial KPI Strip (Clean vertical rules, tabular numerals, zero nested boxes) */}
          <section
            aria-label={t('趋势核心指标', 'Key trend metrics')}
            data-testid="trends-kpi-strip"
            className="grid grid-cols-2 lg:grid-cols-4 gap-y-5 border-t-2 border-b border-[#121212] py-5 bg-[#faf9f6]"
          >
            <div className="px-4 sm:px-5 border-r border-[#dcd8cf]">
              <p className="text-[12px] text-[#6f6f6f] font-medium">
                {t('统计融资项目数', 'Tracked Financing Deals')}
              </p>
              <p
                data-testid="trends-total-deals"
                className="font-data tabular-nums text-[30px] sm:text-[34px] font-bold text-[#121212] leading-tight mt-1"
              >
                {data.summary.totalDeals.toLocaleString()}
              </p>
              <p className="text-[12px] text-[#6f6f6f] mt-1 font-data tabular-nums">
                {t(
                  `披露金额 ${data.summary.dealsWithDisclosedAmount.toLocaleString()} 笔`,
                  `${data.summary.dealsWithDisclosedAmount.toLocaleString()} with disclosed size`,
                )}
              </p>
            </div>

            <div className="px-4 sm:px-5 lg:border-r border-[#dcd8cf]">
              <p className="text-[12px] text-[#6f6f6f] font-medium">
                {t('披露融资总额', 'Disclosed Capital Deployed')}
              </p>
              <p className="font-data tabular-nums text-[30px] sm:text-[34px] font-bold text-[#e3120b] leading-tight mt-1">
                {formatCompactCapital(data.summary.totalCapitalUsd)}
              </p>
              <p className="text-[12px] text-[#6f6f6f] mt-1 font-data tabular-nums">
                {t('单轮中位数', 'Median round')}{' '}
                {formatCompactCapital(data.summary.medianRoundUsd)}
              </p>
            </div>

            <div className="px-4 sm:px-5 border-r border-[#dcd8cf]">
              <p className="text-[12px] text-[#6f6f6f] font-medium">
                {t('中位估算估值', 'Median Implied Valuation')}
              </p>
              <p className="font-data tabular-nums text-[30px] sm:text-[34px] font-bold text-[#121212] leading-tight mt-1">
                {formatCompactCapital(data.summary.medianValuationUsd)}
              </p>
              <p className="text-[12px] text-[#6f6f6f] mt-1">
                {t(
                  `含 ${data.summary.explicitValuationCount} 家公开披露估值`,
                  `Incl. ${data.summary.explicitValuationCount} disclosed valuations`,
                )}
              </p>
            </div>

            <div className="px-4 sm:px-5">
              <p className="text-[12px] text-[#6f6f6f] font-medium">
                {t('种子轮 → B轮估值跃升', 'Seed → Series B Step-Up')}
              </p>
              <p className="font-data tabular-nums text-[30px] sm:text-[34px] font-bold text-[#0f6e6a] leading-tight mt-1">
                {data.summary.seedToSeriesBMultiple !== null
                  ? `${data.summary.seedToSeriesBMultiple.toFixed(1)}×`
                  : '—'}
              </p>
              <p className="text-[12px] text-[#6f6f6f] mt-1 truncate">
                {data.summary.mostActiveIndustry
                  ? `${getShortDomainLabel(data.summary.mostActiveIndustry, locale)} · ${data.summary.mostActiveSharePct}%`
                  : '—'}
              </p>
            </div>
          </section>

          {/* Chart 1 (Primary Focal Anchor): Monthly Financing Frequency & Capital Deployed */}
          <section
            data-testid="trends-chart-frequency"
            className="border border-[#dcd8cf] bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#efede7] pb-3.5">
              <div>
                <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
                  {t('01. 2026 月度融资频次与资本热度', '01. 2026 Monthly Financing Frequency & Capital Velocity')}
                </h2>
                <p className="text-[13px] text-[#6f6f6f] mt-0.5">
                  {t(
                    '左轴为按行业堆叠的月度融资事件数（柱状），右轴为当月披露融资总额（红线，单位：百万美元）。',
                    'Left axis: monthly deal count stacked by industry (bars). Right axis: monthly disclosed capital deployed ($M, red line).',
                  )}
                </p>
              </div>
              <span className="text-[12px] font-data tabular-nums text-[#6f6f6f] shrink-0">
                {monthlyChartData.length} {t('个月度切片', 'monthly intervals')}
              </span>
            </div>

            {monthlyChartData.length === 0 ? (
              <div className="h-[320px] flex items-center justify-center text-sm text-[#6f6f6f]">
                {t('当前筛选条件下暂无月度融资序列。', 'No monthly series for the selected filters.')}
              </div>
            ) : (
              <div className="w-full h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={monthlyChartData}
                    margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8e4dc" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#3f3f3f' }}
                      axisLine={{ stroke: '#121212' }}
                      tickLine={false}
                    />
                    <YAxis
                      yAxisId="deals"
                      tick={{ fontSize: 12, fill: '#3f3f3f' }}
                      axisLine={false}
                      tickLine={false}
                      width={44}
                    />
                    <YAxis
                      yAxisId="capital"
                      orientation="right"
                      tick={{ fontSize: 11, fill: '#9a0e09' }}
                      axisLine={false}
                      tickLine={false}
                      width={60}
                      tickFormatter={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}B` : `$${v}M`)}
                    />
                    <Tooltip
                      content={
                        <EditorialTooltip
                          unitFormatter={(val, _name, key) =>
                            key === 'totalCapitalM'
                              ? formatMillions(val)
                              : `${val.toLocaleString()} ${t('笔', 'deals')}`
                          }
                        />
                      }
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                      iconType="square"
                      iconSize={10}
                    />
                    {activeDomainsForStack.map((dom, idx) => (
                      <Bar
                        key={dom}
                        yAxisId="deals"
                        dataKey={dom}
                        name={getShortDomainLabel(dom, locale)}
                        stackId="deals"
                        fill={getDomainColor(dom, data.availableDomains.indexOf(dom) >= 0 ? data.availableDomains.indexOf(dom) : idx)}
                        maxBarSize={42}
                      />
                    ))}
                    <Line
                      yAxisId="capital"
                      type="monotone"
                      dataKey="totalCapitalM"
                      name={t('当月披露资本 ($M)', 'Monthly Capital ($M)')}
                      stroke="#e3120b"
                      strokeWidth={2.5}
                      legendType="plainline"
                      dot={{ r: 3.5, fill: '#ffffff', stroke: '#e3120b', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: '#e3120b' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Chart 2 & Chart 3: Balanced 2-Column Row (Valuation Ladder + Industry Comparison) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Chart 2: Cross-Industry Valuation Growth by Funding Stage */}
            <section
              data-testid="trends-chart-valuation-ladder"
              className="border border-[#dcd8cf] bg-white p-5 sm:p-6 flex flex-col justify-between space-y-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#efede7] pb-3.5">
                <div>
                  <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                    {t('02. 跨行业轮次估值增长曲线', '02. Valuation Growth by Stage')}
                  </h2>
                  <p className="text-[12.5px] text-[#6f6f6f] mt-0.5">
                    {t(
                      'Pre-Seed 至 Series D+ 各轮次中位估值跃迁（单位：百万美元）。',
                      'Median valuation progression from Pre-Seed through Series D+ ($M).',
                    )}
                  </p>
                </div>

                <div
                  role="group"
                  aria-label={t('估值坐标刻度', 'Valuation Y-axis scale')}
                  className="inline-flex items-center bg-[#f1efe9] p-0.5 border border-[#dcd8cf] shrink-0"
                >
                  <button
                    type="button"
                    aria-pressed={valuationScale === 'log'}
                    data-testid="trends-scale-log"
                    onClick={() => setValuationScale('log')}
                    className={`px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      valuationScale === 'log'
                        ? 'bg-[#121212] text-white'
                        : 'text-[#3f3f3f] hover:text-[#121212]'
                    }`}
                  >
                    {t('对数', 'Log')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={valuationScale === 'linear'}
                    data-testid="trends-scale-linear"
                    onClick={() => setValuationScale('linear')}
                    className={`px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      valuationScale === 'linear'
                        ? 'bg-[#121212] text-white'
                        : 'text-[#3f3f3f] hover:text-[#121212]'
                    }`}
                  >
                    {t('线性', 'Linear')}
                  </button>
                </div>
              </div>

              <div className="w-full h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={ladderChartData}
                    margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8e4dc" vertical={false} />
                    <XAxis
                      dataKey="stage"
                      tick={{ fontSize: 11.5, fill: '#3f3f3f' }}
                      axisLine={{ stroke: '#121212' }}
                      tickLine={false}
                    />
                    <YAxis
                      scale={valuationScale === 'log' ? 'log' : 'auto'}
                      domain={valuationScale === 'log' ? [1, 'auto'] : [0, 'auto']}
                      allowDataOverflow={valuationScale === 'log'}
                      tick={{ fontSize: 11.5, fill: '#3f3f3f' }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                      tickFormatter={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}B` : `$${Math.round(v)}M`)}
                    />
                    <Tooltip
                      content={
                        <EditorialTooltip
                          unitFormatter={(val) => formatMillions(val)}
                        />
                      }
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '11.5px', paddingTop: '8px' }}
                      iconType="plainline"
                    />
                    <Line
                      type="monotone"
                      dataKey="marketMedianM"
                      name={t('全市场中位数', 'Market Median')}
                      stroke="#121212"
                      strokeWidth={2.5}
                      strokeDasharray="5 3"
                      connectNulls
                      dot={{ r: 3.5, fill: '#121212' }}
                    />
                    {topLadderDomains.map((dom, idx) => (
                      <Line
                        key={dom}
                        type="monotone"
                        dataKey={dom}
                        name={getShortDomainLabel(dom, locale)}
                        stroke={getDomainColor(dom, data.availableDomains.indexOf(dom) >= 0 ? data.availableDomains.indexOf(dom) : idx)}
                        strokeWidth={2}
                        connectNulls
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Chart 3: Industry / Sub-Sector Comparison Horizontal Bar Chart */}
            <section
              data-testid="trends-chart-industry-bars"
              className="border border-[#dcd8cf] bg-white p-5 sm:p-6 flex flex-col justify-between space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#efede7] pb-3.5">
                <div className="min-w-0">
                  <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                    {effectiveGranularity === 'subsector'
                      ? selectedDomain !== 'ALL'
                        ? t(
                            `03. 「${getShortDomainLabel(selectedDomain, 'zh')}」细分赛道拆解`,
                            `03. ${getShortDomainLabel(selectedDomain, 'en')} Sub-Sector Breakdown`,
                          )
                        : t('03. 热门二级细分赛道 Top 10', '03. Top 10 Granular Sub-Sectors')
                      : t('03. 各一级行业融资活跃度与规模对比', '03. Financing Volume Across Sectors')}
                  </h2>
                  <p className="text-[12.5px] text-[#6f6f6f] mt-0.5">
                    {effectiveGranularity === 'subsector'
                      ? t(
                          '按 VC 机构二级赛道口径下钻对比交易频次、累计资本与中位估值。',
                          'Granular VC sub-sector drill-down across deal count, capital, and median valuation.',
                        )
                      : t(
                          `对比 ${MACRO_DOMAINS.length} 大一级赛道的交易频次、累计资本与中位估值；选定行业可自动下钻二级赛道。`,
                          `Compare all ${MACRO_DOMAINS.length} macro sectors or switch to granular sub-sectors.`,
                        )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {selectedDomain === 'ALL' && (
                    <div
                      role="group"
                      aria-label={t('行业颗粒度切换', 'Taxonomy granularity')}
                      className="inline-flex items-center bg-[#f1efe9] p-0.5 border border-[#dcd8cf]"
                    >
                      <button
                        type="button"
                        aria-pressed={granularity === 'macro'}
                        data-testid="trends-granularity-macro"
                        onClick={() => setGranularity('macro')}
                        className={`px-2 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                          granularity === 'macro'
                            ? 'bg-[#e3120b] text-white'
                            : 'text-[#3f3f3f] hover:text-[#121212]'
                        }`}
                      >
                        {t('一级行业', 'Macro')}
                      </button>
                      <button
                        type="button"
                        aria-pressed={granularity === 'subsector'}
                        data-testid="trends-granularity-subsector"
                        onClick={() => setGranularity('subsector')}
                        className={`px-2 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                          granularity === 'subsector'
                            ? 'bg-[#e3120b] text-white'
                            : 'text-[#3f3f3f] hover:text-[#121212]'
                        }`}
                      >
                        {t('细分赛道', 'Sub-Sectors')}
                      </button>
                    </div>
                  )}

                  <div
                    role="group"
                    aria-label={t('行业对比指标', 'Industry comparison metric')}
                    className="inline-flex items-center bg-[#f1efe9] p-0.5 border border-[#dcd8cf]"
                  >
                    {(
                      [
                        { id: 'deals', zh: '频次', en: 'Deals' },
                        { id: 'capital', zh: '资本', en: 'Capital' },
                        { id: 'valuation', zh: '估值', en: 'Valuation' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={industryBarMetric === m.id}
                        data-testid={`trends-bar-metric-${m.id}`}
                        onClick={() => setIndustryBarMetric(m.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                          industryBarMetric === m.id
                            ? 'bg-[#121212] text-white'
                            : 'text-[#3f3f3f] hover:text-[#121212]'
                        }`}
                      >
                        {locale === 'en' ? m.en : m.zh}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="w-full h-[340px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={industryBarData}
                    layout="vertical"
                    margin={{ top: 6, right: 24, left: 6, bottom: 6 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8e4dc" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11.5, fill: '#3f3f3f' }}
                      axisLine={{ stroke: '#121212' }}
                      tickLine={false}
                      tickFormatter={(v) => {
                        if (industryBarMetric === 'deals') return String(v);
                        return v >= 1000 ? `$${(v / 1000).toFixed(1)}B` : `$${Math.round(v)}M`;
                      }}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortLabel"
                      tick={{ fontSize: 11.5, fill: '#121212', fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                      width={effectiveGranularity === 'subsector' ? 168 : 136}
                    />
                    <Tooltip
                      content={
                        <EditorialTooltip
                          unitFormatter={(val) =>
                            industryBarMetric === 'deals'
                              ? `${val.toLocaleString()} ${t('笔', 'deals')}`
                              : formatMillions(val)
                          }
                        />
                      }
                    />
                    <Bar
                      dataKey="metricValue"
                      name={
                        industryBarMetric === 'deals'
                          ? t('融资项目数', 'Financing Deals')
                          : industryBarMetric === 'capital'
                            ? t('披露资本总额', 'Disclosed Capital')
                            : t('中位估算估值', 'Median Valuation')
                      }
                      barSize={effectiveGranularity === 'subsector' ? 20 : 22}
                    >
                      {industryBarData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={
                            selectedDomain === 'ALL' || selectedDomain === entry.domain
                              ? entry.color
                              : '#d8d3c9'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Chart 4: 2026 Monthly Valuation Expansion Trajectory (Median vs P75) */}
          <section
            data-testid="trends-chart-valuation-trend"
            className="border border-[#dcd8cf] bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#efede7] pb-3.5">
              <div>
                <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
                  {t('04. 2026 月度估值中枢与头部估值走势', '04. 2026 Monthly Median & Top-Quartile Valuation Trajectory')}
                </h2>
                <p className="text-[13px] text-[#6f6f6f] mt-0.5">
                  {t(
                    '对比 2026 年逐月融资项目的中位估值（P50）与上四分位估值（P75），观察头部赛道估值溢价变化。',
                    'Monthly median (P50) versus 75th-percentile (P75) implied valuations across 2026 funding cohorts ($M).',
                  )}
                </p>
              </div>
              <span className="text-[12px] text-[#6f6f6f] shrink-0">
                {t('已披露估值优先 · 其余按轮次稀释倍数估算', 'Disclosed valuations first · stage-calibrated multiples otherwise')}
              </span>
            </div>

            {monthlyChartData.length === 0 ? (
              <div className="h-[260px] flex items-center justify-center text-sm text-[#6f6f6f]">
                {t('暂无 2026 月度估值数据。', 'No 2026 monthly valuation data available.')}
              </div>
            ) : (
              <div className="w-full h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={monthlyChartData}
                    margin={{ top: 10, right: 18, left: 4, bottom: 6 }}
                  >
                    <defs>
                      <linearGradient id="p75Fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0f6e6a" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#0f6e6a" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="medianFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#e3120b" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#e3120b" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8e4dc" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: '#3f3f3f' }}
                      axisLine={{ stroke: '#121212' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#3f3f3f' }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                      tickFormatter={(v) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}B` : `$${Math.round(v)}M`)}
                    />
                    <Tooltip
                      content={
                        <EditorialTooltip
                          unitFormatter={(val) => formatMillions(val)}
                        />
                      }
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                      iconType="plainline"
                    />
                    <Area
                      type="monotone"
                      dataKey="p75ValuationM"
                      name={t('上四分位估值 P75 ($M)', '75th Percentile Valuation ($M)')}
                      stroke="#0f6e6a"
                      strokeWidth={2}
                      fill="url(#p75Fill)"
                      connectNulls
                    />
                    <Area
                      type="monotone"
                      dataKey="medianValuationM"
                      name={t('中位估值 P50 ($M)', 'Median Valuation ($M)')}
                      stroke="#e3120b"
                      strokeWidth={2.5}
                      fill="url(#medianFill)"
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Editorial Industry & Sub-Sector Benchmark Matrix Table */}
          <section className="space-y-3" data-testid="trends-benchmark-table">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
                {effectiveGranularity === 'subsector'
                  ? selectedDomain !== 'ALL'
                    ? t(
                        `05. 「${selectedDomain}」二级细分赛道融资基准表`,
                        `05. ${formatMacroDomainLabel(selectedDomain, 'en')} Sub-Sector Benchmark`,
                      )
                    : t('05. 全市场二级细分赛道融资与估值基准表', '05. Granular Sub-Sector Financing & Valuation Benchmark')
                  : t('05. 八大一级行业融资与估值成长基准表', '05. 8-Sector Financing & Valuation Benchmark Table')}
              </h2>
              <p className="text-[12.5px] text-[#6f6f6f]">
                {isActiveMember
                  ? t('点击任意行业或赛道可直达对应公司档案库', 'Select any industry or track to browse its tracked companies')
                  : t('登录后点击行业可直达完整公司拆解档案', 'Sign in to drill down into full company dossiers by industry')}
              </p>
            </div>

            <div className="overflow-x-auto border-t-2 border-b border-[#121212]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#121212] bg-[#faf9f6] text-[12px] font-bold text-[#3f3f3f]">
                    <th className="py-3 px-3">
                      {effectiveGranularity === 'subsector'
                        ? t('二级细分赛道', 'Granular Sub-Sector')
                        : t('一级核心行业', 'Macro Sector')}
                    </th>
                    <th className="py-3 px-3 text-right">{t('融资频次', 'Deals')}</th>
                    <th className="py-3 px-3 text-right">{t('占比', 'Share')}</th>
                    <th className="py-3 px-3 text-right">{t('披露资本总额', 'Disclosed Capital')}</th>
                    <th className="py-3 px-3 text-right">{t('单轮中位数', 'Median Round')}</th>
                    <th className="py-3 px-3 text-right">{t('种子轮中位估值', 'Seed Median Val.')}</th>
                    <th className="py-3 px-3 text-right">{t('B/C轮中位估值', 'Series B/C Val.')}</th>
                    <th className="py-3 px-3 text-right">{t('估值跃升倍数', 'Step-Up')}</th>
                    <th className="py-3 px-3 text-right">{t('行业研报与关注', 'Report & Follow')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dcd8cf] text-[13px]">
                  {effectiveGranularity === 'subsector' && Array.isArray(data.subSectorFrequency)
                    ? data.subSectorFrequency.map((row) => {
                        const isTrackFollowed = followedSubSectors.has(row.subSector);
                        return (
                          <tr
                            key={`${row.macroDomain}::${row.subSector}`}
                            className="bg-white hover:bg-[#f7f5f0] transition-colors"
                          >
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => onOpenIndustryReport?.(row.subSector)}
                                className="font-semibold text-[#121212] hover:text-[#e3120b] hover:underline text-left cursor-pointer"
                              >
                                {formatSubSectorLabel(row.subSector, locale)}
                              </button>
                              {selectedDomain === 'ALL' && (
                                <div className="text-[11px] text-[#6f6f6f] mt-0.5">
                                  {formatMacroDomainLabel(row.macroDomain, locale)}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right font-data tabular-nums font-bold text-[#121212]">
                              {row.dealCount.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 text-right font-data tabular-nums text-[#6f6f6f]">
                              {row.sharePct.toFixed(1)}%
                            </td>
                            <td className="py-3 px-3 text-right font-data tabular-nums font-semibold text-[#121212]">
                              {formatCompactCapital(row.totalCapitalUsd)}
                            </td>
                            <td className="py-3 px-3 text-right font-data tabular-nums text-[#3f3f3f]">
                              {formatCompactCapital(row.medianRoundUsd)}
                            </td>
                            <td className="py-3 px-3 text-right font-data tabular-nums text-[#3f3f3f]">
                              {formatMillions(row.seedMedianValuationM)}
                            </td>
                            <td className="py-3 px-3 text-right font-data tabular-nums font-semibold text-[#0f6e6a]">
                              {formatMillions(row.seriesBMedianValuationM)}
                            </td>
                            <td className="py-3 px-3 text-right font-data tabular-nums font-bold text-[#e3120b]">
                              {row.stepUpMultiple !== null ? `${row.stepUpMultiple.toFixed(1)}×` : '—'}
                            </td>
                            <td className="py-3 px-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {onSelectSubSector && (
                                  <button
                                    type="button"
                                    data-testid={`trends-drilldown-btn-${row.subSector}`}
                                    onClick={() => onSelectSubSector(row.subSector, row.macroDomain)}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold border border-[#121212] text-[#121212] bg-white hover:bg-[#121212] hover:text-white transition-colors cursor-pointer"
                                  >
                                    <span>{t('看标的', 'Deals')}</span>
                                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                )}
                                {onOpenIndustryReport && (
                                  <button
                                    type="button"
                                    data-testid={`trends-report-btn-${row.subSector}`}
                                    onClick={() => onOpenIndustryReport(row.subSector)}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold border border-[#0f6e6a] text-[#0f6e6a] bg-white hover:bg-[#0f6e6a] hover:text-white transition-colors cursor-pointer"
                                  >
                                    <FileText className="w-3 h-3" aria-hidden="true" />
                                    <span>{t('研报', 'Report')}</span>
                                  </button>
                                )}
                                {onToggleFollowSubSector && (
                                  <button
                                    type="button"
                                    data-testid={`trends-follow-btn-${row.subSector}`}
                                    onClick={() => onToggleFollowSubSector(row.subSector)}
                                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                                      isTrackFollowed
                                        ? 'bg-[#e3120b] border-[#e3120b] text-white'
                                        : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                                    }`}
                                  >
                                    {isTrackFollowed ? (
                                      <>
                                        <Check className="w-3 h-3" aria-hidden="true" />
                                        <span>{t('已关注', 'Following')}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Bookmark className="w-3 h-3" aria-hidden="true" />
                                        <span>{t('关注', 'Follow')}</span>
                                      </>
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onSelectIndustry(row.macroDomain)}
                                  className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-[#6f6f6f] hover:text-[#121212] cursor-pointer"
                                  title={t('浏览公司列表', 'Browse companies')}
                                >
                                  <span>{t('标的', 'List')}</span>
                                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    : data.industryFrequency.map((row) => (
                        <tr
                          key={row.domain}
                          className="bg-white hover:bg-[#f7f5f0] transition-colors"
                        >
                          <td className="py-3 px-3 font-semibold text-[#121212]">
                            <button
                              type="button"
                              onClick={() => setSelectedDomain(row.domain)}
                              className="text-left hover:text-[#e3120b] transition-colors cursor-pointer"
                            >
                              {formatMacroDomainLabel(row.domain, locale)}
                            </button>
                          </td>
                          <td className="py-3 px-3 text-right font-data tabular-nums font-bold text-[#121212]">
                            {row.dealCount.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-data tabular-nums text-[#6f6f6f]">
                            {row.sharePct.toFixed(1)}%
                          </td>
                          <td className="py-3 px-3 text-right font-data tabular-nums font-semibold text-[#121212]">
                            {formatCompactCapital(row.totalCapitalUsd)}
                          </td>
                          <td className="py-3 px-3 text-right font-data tabular-nums text-[#3f3f3f]">
                            {formatCompactCapital(row.medianRoundUsd)}
                          </td>
                          <td className="py-3 px-3 text-right font-data tabular-nums text-[#3f3f3f]">
                            {formatMillions(row.seedMedianValuationM)}
                          </td>
                          <td className="py-3 px-3 text-right font-data tabular-nums font-semibold text-[#0f6e6a]">
                            {formatMillions(row.seriesBMedianValuationM)}
                          </td>
                          <td className="py-3 px-3 text-right font-data tabular-nums font-bold text-[#e3120b]">
                            {row.stepUpMultiple !== null ? `${row.stepUpMultiple.toFixed(1)}×` : '—'}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => onSelectIndustry(row.domain)}
                              aria-label={t(
                                `浏览 ${row.domain} 行业公司`,
                                `Browse companies in ${formatMacroDomainLabel(row.domain, locale)}`,
                              )}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#121212] hover:text-[#e3120b] whitespace-nowrap cursor-pointer"
                            >
                              <span>{t('公司列表', 'Companies')}</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
