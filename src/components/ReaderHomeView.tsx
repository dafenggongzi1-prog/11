import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, RefreshCw, Sparkles, Timer, Unlock } from 'lucide-react';
import {
  formatCleanRound,
  formatCompanyDisplayName,
  formatFoundedYearMonth,
  getCountryFlag,
} from '../lib/companyDisplay';
import { computeCompositeScore, formatUsd } from '../lib/companyMetrics';
import { selectDailyTreasureQueue } from '../lib/dailyTreasure';
import {
  buildFomoSpotlightBatch,
  pickNextSpotlightIndex,
  type MaskedSegment,
} from '../lib/fomoSpotlight';
import { formatMacroDomainLabel, useLocale } from '../lib/i18n';
import { ReaderTrendsView } from './ReaderTrendsView';
import type { KnowledgeCompanyNode } from '../types/starace';

interface ReaderHomeViewProps {
  meta: {
    totalCompanies: number;
    totalClaims: number;
    totalSignals: number;
    totalComparables: number;
  };
  domains: Array<{
    id: string;
    name: string;
    companyCount: number;
  }>;
  companies: KnowledgeCompanyNode[];
  weeklySample?: {
    slug: string;
    name: string;
    subSector: string;
    macroDomain: string;
    fundingRound: string;
    fundingAmountUsd: number | null;
    oneLiner: string;
    claimCount: number;
    bmCoveragePct: number;
    avgScore: number | null;
    weekKey: string;
    reasonZh: string;
    reasonEn: string;
  } | null;
  isActiveMember: boolean;
  isLoggedIn: boolean;
  followedSubSectors?: Set<string>;
  onOpenCompany: (slug: string) => void;
  onJumpToDiscover: (domainName?: string) => void;
  onJumpToCompanies: (domainName?: string) => void;
  onSelectSubSector?: (subSector: string, macroDomain?: string) => void;
  onOpenGlobalSearch?: () => void;
  onToggleFollowSubSector?: (subSector: string) => void;
  onOpenIndustryReport?: (subSector: string) => void;
  onOpenLogin: () => void;
  onOpenPricing: () => void;
}

type GemCategoryKey = 'status' | 'industry' | 'tech' | 'market' | 'star' | 'milestone';

interface GemPalette {
  name: string;
  gem: string;
  main: string;
  light: string;
  dark: string;
  stroke: string;
  glow: string;
  rays: string;
}

interface TreasureNode {
  cat: GemCategoryKey;
  title: string;
  desc: string;
}

const SPOTLIGHT_ROTATE_SECONDS = 15;

const MosaicText: React.FC<{ segments: MaskedSegment[]; dense?: boolean }> = ({
  segments,
  dense = false,
}) => (
  <>
    {segments.map((seg, idx) =>
      seg.masked ? (
        <span
          key={idx}
          aria-label="已脱敏敏感词"
          className={`inline-block align-baseline mx-0.5 rounded-[2px] border border-[#bfb5a2] text-transparent select-none bg-[repeating-conic-gradient(#d9d2c4_0%_25%,#b5ab99_0%_50%)] bg-[length:6px_6px] shadow-[inset_0_0_0_1px_rgba(92,82,66,0.18)] ${
            dense ? 'px-1 leading-[1.05]' : 'px-1.5 leading-[1.1]'
          }`}
        >
          {seg.text}
        </span>
      ) : (
        <React.Fragment key={idx}>{seg.text}</React.Fragment>
      ),
    )}
  </>
);

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const GEM_CAT: Record<GemCategoryKey, GemPalette> = {
  status: {
    name: '地位',
    gem: '红宝石',
    main: '#c22f35',
    light: '#f0766d',
    dark: '#7e1a20',
    stroke: '#571016',
    glow: 'rgba(194,47,53,.45)',
    rays: 'rgba(166,18,32,.6)',
  },
  industry: {
    name: '行业',
    gem: '蓝宝石',
    main: '#2f5fc0',
    light: '#7ea6ec',
    dark: '#1c3a7d',
    stroke: '#12295c',
    glow: 'rgba(47,95,192,.45)',
    rays: 'rgba(16,52,148,.6)',
  },
  tech: {
    name: '技术与证据',
    gem: '绿宝石',
    main: '#1f9d63',
    light: '#63d69b',
    dark: '#0f5f3a',
    stroke: '#0a4227',
    glow: 'rgba(31,157,99,.45)',
    rays: 'rgba(5,105,55,.6)',
  },
  market: {
    name: '市场与评分',
    gem: '金黄宝石',
    main: '#d9a416',
    light: '#ffd968',
    dark: '#8a6408',
    stroke: '#5f4505',
    glow: 'rgba(217,164,22,.5)',
    rays: 'rgba(178,112,2,.65)',
  },
  star: {
    name: '融资阶段',
    gem: '紫宝石',
    main: '#7d3fc4',
    light: '#b98ae8',
    dark: '#4c2379',
    stroke: '#33154f',
    glow: 'rgba(125,63,196,.45)',
    rays: 'rgba(96,24,160,.6)',
  },
  milestone: {
    name: 'Milestone',
    gem: '钻石',
    main: '#dfeaf6',
    light: '#ffffff',
    dark: '#a9c0d8',
    stroke: '#5f7694',
    glow: 'rgba(190,220,255,.72)',
    rays: 'rgba(223,233,255,.92)',
  },
};

// Exact route positions along the dashed treasure trail (from bottom-left ruby to peak white diamond)
const GEM_POSITIONS: ReadonlyArray<[number, number]> = [
  [8.7, 83.2],
  [25.2, 70],
  [41.7, 57],
  [58.3, 44],
  [74.8, 31],
  [91.3, 17.9],
];

// Daily Treasure selection is computed dynamically via selectDailyTreasureQueue()
// (newly-mined high-score discoveries first, falling back to daily historical rotation).

function buildTreasureNodes(c: KnowledgeCompanyNode): TreasureNode[] {
  return [
    {
      cat: 'status',
      title: `${c.subSector} 赛道核心玩家`,
      desc: c.oneLiner,
    },
    {
      cat: 'industry',
      title: c.macroDomain,
      desc: `深耕「${c.subSector}」细分赛道，与 ${Math.max(c.comparableCount, 3)} 家中美一线同类标的形成直接对标。`,
    },
    {
      cat: 'tech',
      title:
        c.techStack && c.techStack.length > 0
          ? c.techStack.slice(0, 2).join(' · ')
          : `${c.subSector} 核心架构`,
      desc: `聚焦核心产品工程化与场景壁垒构建，商业模式六维拆解与竞品对比清晰完整。`,
    },
    {
      cat: 'market',
      title: `可复制综合分 ${computeCompositeScore(c)} / 100`,
      desc: '综合市场空间、产品壁垒、成本结构与企业级合规能力多维评估。',
    },
    {
      cat: 'star',
      title:
        c.fundingRound && c.fundingRound !== 'UNKNOWN' && c.fundingRound !== '未披露'
          ? formatCleanRound(c.fundingRound)
          : '高速扩张期 · 重点标的',
      desc:
        c.fundingAmountUsd && c.fundingAmountUsd > 0
          ? `最新公开融资额 ${formatUsd(c.fundingAmountUsd)}，资本与头部企业客户关注度位居赛道前列。`
          : '产品商业化节奏明确，持续拓展核心企业客户与生态合作。',
    },
    {
      cat: 'milestone',
      title: c.investors && c.investors.length > 0 ? c.investors.slice(0, 2).join(' / ') : '核心业务里程碑',
      desc: '点击下方「进入拆解 →」展开完整商业模式拆解、中美对标矩阵与专题讨论。',
    },
  ];
}

const FacetedGemSvg: React.FC<{ cat: GemCategoryKey; width: number }> = ({ cat, width }) => {
  const c = GEM_CAT[cat];
  const height = Math.round(width * 0.9);
  return (
    <svg width={width} height={height} viewBox="0 0 40 36" aria-hidden="true">
      <polygon
        points="8,3 32,3 39,13 20,33 1,13"
        fill={c.main}
        stroke={c.stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="14,3 26,3 30,13 10,13" fill={c.light} opacity="0.9" />
      <polygon points="8,3 14,3 10,13 1,13" fill={c.light} opacity="0.45" />
      <polygon points="32,3 39,13 30,13 26,3" fill={c.dark} opacity="0.35" />
      <polygon points="10,13 17,13 20,33" fill="#ffffff" opacity="0.32" />
      <polygon points="30,13 39,13 20,33" fill={c.dark} opacity="0.3" />
      <g stroke={c.stroke} strokeWidth="0.9" fill="none" opacity="0.6">
        <path d="M1,13 H39" />
        <path d="M10,13 L20,33 L30,13" />
        <path d="M14,3 L10,13" />
        <path d="M26,3 L30,13" />
      </g>
    </svg>
  );
};

export const ReaderHomeView: React.FC<ReaderHomeViewProps> = ({
  meta,
  domains,
  companies,
  weeklySample,
  isActiveMember,
  isLoggedIn,
  followedSubSectors,
  onOpenCompany,
  onJumpToDiscover,
  onJumpToCompanies,
  onSelectSubSector,
  onOpenGlobalSearch,
  onToggleFollowSubSector,
  onOpenIndustryReport,
  onOpenLogin,
  onOpenPricing,
}) => {
  const { locale, t } = useLocale();
  const dailyTreasure = useMemo(
    () => selectDailyTreasureQueue(companies, { queueLimit: 18 }),
    [companies],
  );
  const featuredList = dailyTreasure.queue;

  const [featuredIdx, setFeaturedIdx] = useState(0);
  const [clamOpen, setClamOpen] = useState(false);
  const [hoveredGemIdx, setHoveredGemIdx] = useState<number | null>(null);
  const [pinnedGemIdx, setPinnedGemIdx] = useState<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  // 15-Second Rotating FOMO Commercial Spotlight state (4 independent cards)
  const [spotlightIdx, setSpotlightIdx] = useState(() =>
    companies.length > 1 ? Math.floor(Math.random() * companies.length) : 0,
  );
  const [spotlightSecondsLeft, setSpotlightSecondsLeft] = useState(SPOTLIGHT_ROTATE_SECONDS);
  const [spotlightManualFading, setSpotlightManualFading] = useState(false);
  const manualFadeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (companies.length <= 1) return;
    const timer = window.setInterval(() => {
      setSpotlightSecondsLeft((prev) => {
        if (prev <= 1) {
          setSpotlightIdx((cur) => pickNextSpotlightIndex(companies.length, cur));
          return SPOTLIGHT_ROTATE_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [companies.length]);

  const spotlightBatch = useMemo(() => {
    if (companies.length === 0) return [];
    return buildFomoSpotlightBatch(companies, spotlightIdx, 4);
  }, [companies, spotlightIdx]);

  // Lift mosaic after login; keep mosaic redaction on non-member/guest showcase surface
  const unmaskSpotlight = isLoggedIn;

  // Smooth fade-out cue as countdown finishes (<= 2s left) or during manual shuffle
  const spotlightFadeStage: 'visible' | 'dimming' | 'fading' = spotlightManualFading
    ? 'fading'
    : spotlightSecondsLeft <= 1
      ? 'fading'
      : spotlightSecondsLeft === 2
        ? 'dimming'
        : 'visible';

  const handleManualRotateSpotlight = () => {
    if (companies.length <= 1 || spotlightManualFading) return;
    setSpotlightManualFading(true);
    if (manualFadeTimerRef.current) window.clearTimeout(manualFadeTimerRef.current);
    manualFadeTimerRef.current = window.setTimeout(() => {
      setSpotlightIdx((cur) => pickNextSpotlightIndex(companies.length, cur));
      setSpotlightSecondsLeft(SPOTLIGHT_ROTATE_SECONDS);
      setSpotlightManualFading(false);
      manualFadeTimerRef.current = null;
    }, 320);
  };

  useEffect(() => {
    // Touch devices have no hover: start open so gems & diamond are reachable right away
    if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) {
      setClamOpen(true);
    }
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (manualFadeTimerRef.current) window.clearTimeout(manualFadeTimerRef.current);
    };
  }, []);

  const treasureEntry =
    featuredList.length > 0 ? featuredList[featuredIdx % featuredList.length] : null;
  const treasureCompany = treasureEntry?.company ?? companies[0];
  const treasureNodes = useMemo(
    () => (treasureCompany ? buildTreasureNodes(treasureCompany) : []),
    [treasureCompany],
  );

  const activeGemIdx = hoveredGemIdx !== null ? hoveredGemIdx : pinnedGemIdx;
  const activeGemNode = activeGemIdx !== null ? treasureNodes[activeGemIdx] : null;

  // Top 14 emerging companies for marquee scrolling band (duplicated for seamless loop)
  const marqueeCompanies = useMemo(() => {
    const sorted = [...companies]
      .sort((a, b) => computeCompositeScore(b) - computeCompositeScore(a) || b.claimCount - a.claimCount)
      .slice(0, 14);
    return [...sorted, ...sorted];
  }, [companies]);

  const handleClamEnter = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
      setClamOpen(true);
    }
  };

  const handleClamLeave = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
      closeTimerRef.current = window.setTimeout(() => {
        setClamOpen(false);
        setHoveredGemIdx(null);
        setPinnedGemIdx(null);
      }, 180);
    }
  };

  const handleSwapCompany = () => {
    if (featuredList.length === 0) return;
    setFeaturedIdx((prev) => (prev + 1) % featuredList.length);
    setHoveredGemIdx(null);
    setPinnedGemIdx(null);
    setClamOpen(true);
  };

  // Compute safe tooltip anchor coordinates inside `.tmap` relative to selected gem position
  const getTipPositionStyle = (idx: number): React.CSSProperties => {
    const [xPct, yPct] = GEM_POSITIONS[idx] ?? [50, 50];
    // Position above gem if lower half, below gem if upper half; clamp horizontal edge
    const leftPct = Math.max(4, Math.min(xPct - 24, 52));
    if (yPct > 45) {
      return { left: `${leftPct}%`, bottom: `${100 - yPct + 14}%` };
    }
    return { left: `${leftPct}%`, top: `${yPct + 18}%` };
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-12">
      {/* Economist Iconic Red Rule + Serif H1 */}
      <hr className="rule-red" />
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
        <h1 className="font-editorial text-[34px] sm:text-[46px] font-bold leading-[1.14] tracking-[-0.01em] text-[#121212]">
          {t('拆解最新融资公司，发现未来的机会', 'Dissect Newly Funded AI Companies. Spot the Next Breakout Early.')}
        </h1>
        {/* Compact Quick-Jump Anchor Strip */}
        <nav
          aria-label={t('首页版块速达', 'Home section jump')}
          className="flex items-center gap-3 text-[12px] font-semibold text-[#555] shrink-0 border-b border-[#dcd8cf] pb-1.5"
        >
          <a href="#home-hero-radar" className="hover:text-[#e3120b] transition-colors">
            {t('快闪与宝藏', 'Radar')}
          </a>
          <span className="text-[#ccc]">/</span>
          <a href="#home-tracked-band" className="hover:text-[#e3120b] transition-colors">
            {t('精选档案', 'Featured')}
          </a>
          <span className="text-[#ccc]">/</span>
          <a href="#home-trends-anchor" className="hover:text-[#e3120b] transition-colors">
            {t('趋势大盘', 'Trends')}
          </a>
        </nav>
      </div>

      {/* Guest Weekly Full-Access Sample Banner OR Member Daily Pulse Strip */}
      {!isActiveMember && weeklySample ? (
        <section
          data-testid="weekly-guest-sample-card"
          className="mb-6 bg-[#f7f5f0] border border-[#dcd8cf] border-l-[4px] border-l-[#0f6e6a] px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 text-[10.5px] font-data font-bold uppercase tracking-wider bg-[#0f6e6a] text-white">
                {t(`本周限时全解样板 · ${weeklySample.weekKey}`, `Weekly Open Sample · ${weeklySample.weekKey}`)}
              </span>
              <span className="text-[12px] font-semibold text-[#121212]">
                {weeklySample.name}
              </span>
              <span className="text-[11.5px] font-data text-[#555]">
                {weeklySample.subSector} · {weeklySample.fundingRound}
                {weeklySample.avgScore !== null ? ` · 评分 ${weeklySample.avgScore}` : ''}
              </span>
            </div>
            <p className="text-[13px] text-[#333] line-clamp-1">
              {t(weeklySample.reasonZh, weeklySample.reasonEn)} — {weeklySample.oneLiner}
            </p>
          </div>
          <button
            type="button"
            data-testid="open-weekly-sample-btn"
            onClick={() => onOpenCompany(weeklySample.slug)}
            className="shrink-0 px-4 py-2 text-xs font-bold bg-[#121212] text-white hover:bg-[#0f6e6a] transition-colors whitespace-nowrap cursor-pointer"
          >
            {t('免登录体验完整拆解 →', 'Read Full Sample Free →')}
          </button>
        </section>
      ) : isActiveMember ? (
        <section
          data-testid="home-member-delta-strip"
          className="mb-6 bg-[#faf9f6] border-t border-b border-[#dcd8cf] py-2.5 px-3 flex flex-wrap items-center justify-between gap-3 text-[12.5px]"
        >
          <div className="flex items-center gap-3 flex-wrap text-[#333]">
            <span className="font-data font-bold text-[#0f6e6a] uppercase text-[11px] tracking-wider">
              {t('会员投研脉搏', 'MEMBER PULSE')}
            </span>
            <span>
              {t(
                `全库 ${meta.totalCompanies.toLocaleString()} 家标的 · 已监控 ${meta.totalSignals.toLocaleString()} 条动态信号 · 关注 ${followedSubSectors?.size ?? 0} 个细分赛道`,
                `${meta.totalCompanies.toLocaleString()} tracked companies · ${meta.totalSignals.toLocaleString()} signals · ${followedSubSectors?.size ?? 0} followed tracks`,
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenGlobalSearch && (
              <button
                type="button"
                onClick={onOpenGlobalSearch}
                className="px-2.5 py-1 text-[11.5px] font-data font-semibold border border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white transition-colors cursor-pointer"
              >
                {t('⌘K 跨库快搜', '⌘K Quick Jump')}
              </button>
            )}
            <button
              type="button"
              onClick={() => onJumpToDiscover()}
              className="px-2.5 py-1 text-[11.5px] font-semibold text-[#e3120b] hover:underline cursor-pointer"
            >
              {t('看机构专题切面 →', 'Curated Collections →')}
            </button>
          </div>
        </section>
      ) : null}

      {/* Hero 2-Column Editorial Grid: Left Stats & 15s 4-Box Flash Deck / Right Giant Clam */}
      <section id="home-hero-radar" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-5">
          {/* Dual Serif Stat Pair */}
          <div className="flex items-end gap-10 border-t border-b border-[#dcd8cf] py-4">
            <div>
              <p className="font-editorial text-[42px] font-bold leading-none text-[#121212] font-data">
                {meta.totalCompanies.toLocaleString()}
              </p>
              <p className="text-[13.5px] text-[#6f6f6f] mt-2">
                {t('收录最新公司家数', 'Latest Companies Indexed')}
              </p>
            </div>
            <div className="pl-8 border-l border-[#dcd8cf]">
              <p className="font-editorial text-[42px] font-bold leading-none text-[#e3120b] font-data">
                {meta.totalClaims.toLocaleString()}
              </p>
              <p className="text-[13.5px] text-[#6f6f6f] mt-2">
                {t('数据核验条数', 'Verified Data Points')}
              </p>
            </div>
          </div>

          {/* 15-Second Rotating FOMO Flash Showcase — 4 Separate Warm Editorial Cards */}
          {spotlightBatch.length > 0 && (
            <div
              data-testid="fomo-company-spotlight"
              data-unmasked={unmaskSpotlight ? 'true' : 'false'}
              aria-live="polite"
              className="space-y-3"
            >
              {/* Flash Bar Header */}
              <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold tracking-[0.04em] flex-wrap pb-1.5 border-b border-[#e4dfd4]">
                <span className="inline-flex items-center gap-2 text-[#b8140d]">
                  <span className="w-2 h-2 rounded-full bg-[#e3120b] animate-pulse" aria-hidden="true" />
                  <span className="font-bold">{t('15秒快闪 · 早期项目微展示', '15S FLASH · EARLY DEAL RADAR')}</span>
                  {unmaskSpotlight ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] bg-[#ebf5f4] text-[#0f6e6a] border border-[#0f6e6a]/30">
                      <Unlock className="w-2.5 h-2.5" />
                      <span>{t('已登录 · 解封直显', 'Unmasked')}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] bg-[#fdf6dd] text-[#7c5308] border border-[#e3c97b]">
                      <Lock className="w-2.5 h-2.5" />
                      <span>{t('非会员 · 马赛克脱敏', 'Masked Preview')}</span>
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-2 font-data text-[#55504a]">
                  <span className="inline-flex items-center gap-1">
                    <Timer
                      className={`w-3.5 h-3.5 text-[#e3120b] ${
                        spotlightSecondsLeft <= 3 ? 'animate-pulse' : ''
                      }`}
                    />
                    <span
                      className={`font-bold tabular-nums transition-colors duration-300 ${
                        spotlightSecondsLeft <= 3 ? 'text-[#e3120b]' : 'text-[#121212]'
                      }`}
                    >
                      {formatCountdown(spotlightSecondsLeft)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleManualRotateSpotlight}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-[#f4f0e6] hover:bg-[#e3120b] text-[#121212] hover:text-white border border-[#d6cec0] hover:border-[#e3120b] rounded-[2px] transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>{t('换一批', 'Shuffle')}</span>
                  </button>
                </div>
              </div>

              {/* 4 Separate Framed Company Boxes (2×2 Warm Editorial Grid with Countdown-End Fade-Out) */}
              <div
                data-testid="fomo-micro-deck"
                data-fade-stage={spotlightFadeStage}
                className={`grid grid-cols-1 sm:grid-cols-2 gap-3 transition-all duration-700 ease-in-out ${
                  spotlightFadeStage === 'fading'
                    ? 'opacity-0 translate-y-1.5 scale-[0.99]'
                    : spotlightFadeStage === 'dimming'
                      ? 'opacity-50 translate-y-0.5 scale-[0.995]'
                      : 'opacity-100 translate-y-0 scale-100'
                }`}
              >
                {spotlightBatch.map((card) => (
                  <div
                    key={card.companySlug}
                    data-testid="fomo-spotlight-card"
                    className="bg-[#faf8f2] hover:bg-white border border-[#ddd5c7] border-t-[3px] border-t-[#e3120b] hover:border-[#c8bead] rounded-[2px] p-3.5 flex flex-col justify-between gap-2.5 shadow-[0_2px_8px_rgba(32,26,18,0.05)] transition-colors"
                  >
                    <div className="space-y-2.5">
                      {/* Card Title + Round + Score */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="font-editorial text-[16px] font-bold leading-snug text-[#121212] truncate">
                            {unmaskSpotlight ? (
                              card.displayName
                            ) : (
                              <MosaicText segments={card.maskedNameSegments} dense />
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#e3120b] text-white leading-none">
                              {locale === 'en' ? card.roundLabelEn : card.roundLabel}
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-data font-semibold bg-[#eee9dd] text-[#3a352f] leading-none">
                              {card.countryFlag} {card.countryCode} ·{' '}
                              {locale === 'en' ? card.aiCategoryLabelEn : card.aiCategoryLabelZh}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-data text-[16px] font-extrabold leading-none text-[#e3120b]">
                            {card.compositeScore}
                          </div>
                          <div className="text-[9.5px] font-semibold text-[#7a7368] mt-0.5">
                            {t('复刻分', 'SCORE')}
                          </div>
                        </div>
                      </div>

                      {/* 基本情况 */}
                      <div className="border-l-2 border-[#cfc6b6] pl-2.5 space-y-0.5">
                        <div className="text-[10px] font-bold tracking-wider uppercase text-[#7a6f5d]">
                          {t('基本情况', 'Basics')}
                        </div>
                        <p className="text-[12px] leading-[1.48] text-[#2c2a27] line-clamp-2">
                          {unmaskSpotlight ? (
                            locale === 'en' ? card.basicProfilePlainEn : card.basicProfilePlainZh
                          ) : (
                            <MosaicText
                              segments={
                                locale === 'en'
                                  ? card.basicProfileSegmentsEn
                                  : card.basicProfileSegmentsZh
                              }
                              dense
                            />
                          )}
                        </p>
                      </div>

                      {/* 核心亮点 */}
                      <div className="bg-[#f3eee2] border border-[#e4dccb] px-2.5 py-2 space-y-1">
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase text-[#a31d17]">
                          <Sparkles className="w-2.5 h-2.5 shrink-0" />
                          <span>{t('核心亮点', 'Core Highlights')}</span>
                        </div>
                        <ul className="space-y-1 text-[11.5px] leading-[1.42] text-[#252320]">
                          {(locale === 'en'
                            ? card.coreHighlightsPlainEn
                            : card.coreHighlightsPlainZh
                          ).map((hl, hlIdx) => (
                            <li key={hlIdx} className="flex items-start gap-1.5">
                              <span
                                className="w-1 h-1 rounded-full bg-[#e3120b] mt-[6px] shrink-0"
                                aria-hidden="true"
                              />
                              <span className="line-clamp-2">
                                {unmaskSpotlight ? (
                                  hl
                                ) : (
                                  <MosaicText
                                    segments={
                                      (locale === 'en'
                                        ? card.coreHighlightsSegmentsEn
                                        : card.coreHighlightsSegmentsZh)[hlIdx] || []
                                    }
                                    dense
                                  />
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="pt-2 border-t border-[#e5dfd2] flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-medium text-[#6f685c] truncate">
                        {locale === 'en' ? card.fomoHookEn : card.fomoHookZh}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenCompany(card.companySlug)}
                        className="px-2 py-0.5 text-[11px] font-bold bg-[#121212] text-white hover:bg-[#e3120b] rounded-[2px] transition-colors cursor-pointer shrink-0"
                      >
                        {unmaskSpotlight
                          ? t('看尽调 →', 'Dossier →')
                          : t('去马赛克 →', 'Unmask →')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {isActiveMember ? (
              <>
                <button
                  type="button"
                  onClick={() => onJumpToDiscover()}
                  className="px-5 py-2.5 text-[14.5px] font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] rounded-[3px] transition-colors cursor-pointer"
                >
                  {t('进入发现页', 'Explore Signals')}
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToCompanies()}
                  className="px-5 py-2.5 text-[14.5px] font-semibold bg-white text-[#121212] border border-[#121212] hover:border-[#e3120b] hover:text-[#e3120b] rounded-[3px] transition-colors cursor-pointer"
                >
                  {t(`浏览全部 ${meta.totalCompanies} 家公司`, `Browse All ${meta.totalCompanies} Companies`)}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={isLoggedIn ? onOpenPricing : onOpenLogin}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-[14.5px] font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] rounded-[3px] transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {isLoggedIn
                      ? t('开通会员解锁全站', 'Upgrade to Unlock All')
                      : t(
                          `登录 / 注册解锁全部 ${meta.totalCompanies} 家拆解`,
                          `Sign In to Unlock All ${meta.totalCompanies} Dossiers`,
                        )}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="px-5 py-2.5 text-[14.5px] font-semibold bg-white text-[#121212] border border-[#121212] hover:border-[#e3120b] hover:text-[#e3120b] rounded-[3px] transition-colors cursor-pointer"
                >
                  {t('查看会员权益', 'Membership Plans')}
                </button>
              </>
            )}
          </div>
          {!isActiveMember && (
            <p className="text-xs text-[#6f6f6f] border-l-2 border-[#e3120b] pl-3">
              {t(
                '当前为非会员预览模式，仅开放首页公开摘要与前沿趋势；开通正式会员后立即解锁发现、公司库、深度研究、行业分析与社区互动。',
                'Guest preview mode: unlock full early-stage AI directory, brokerage & science deep research, industry reports, BP archive, and member BBS.',
              )}
            </p>
          )}
        </div>

        {/* Right: Giant Clam (Hover-to-Open) + Original Faceted Diamond & Gem Antique Parchment Treasure Map */}
        <div className="lg:col-span-5 lg:pl-2">
          <div
            className={`clam-zone w-full ${clamOpen ? 'open' : ''}`}
            onMouseEnter={handleClamEnter}
            onMouseLeave={handleClamLeave}
          >
            <div className="clam-stage">
              {/* Floating Antique Parchment Treasure Map with Faceted Gems + Milestone Diamond */}
              {treasureCompany && (
                <div className="tmap-zone">
                  <div className="tmap-scroll">
                    <div className="tmap" role="group" aria-label="今日宝藏古地图">
                      <div className="tmap-bg" aria-hidden="true" />

                      <div className="tmap-head" data-testid="daily-treasure-header" data-source={treasureEntry?.source || 'HISTORICAL_ROTATION'}>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-[11px] font-bold tracking-[0.08em] uppercase text-[#8a5d10]">
                              Starter Race · 宝石与钻石古地图
                            </p>
                            {treasureEntry && (
                              <span
                                data-testid="daily-treasure-source-badge"
                                className={`px-1.5 py-0.5 text-[10px] font-bold leading-none border ${
                                  treasureEntry.source === 'NEW_DISCOVERY'
                                    ? 'bg-[#e3120b] text-white border-[#a10d08]'
                                    : 'bg-[#f4ebd4] text-[#6b4d1b] border-[#c8a962]'
                                }`}
                              >
                                {treasureEntry.source === 'NEW_DISCOVERY'
                                  ? `最新挖掘高分 · ${treasureEntry.score}分`
                                  : `历史高分轮换 · ${treasureEntry.score}分`}
                              </span>
                            )}
                          </div>
                          <h2 className="tmap-title">
                            今日宝藏 ·{' '}
                            <span className="co">
                              {formatCompanyDisplayName(
                                treasureCompany.name,
                                treasureCompany.country,
                                treasureCompany.slug,
                              )}
                            </span>
                          </h2>
                        </div>
                        {/* Antique Compass Rose SVG */}
                        <svg
                          className="tmap-compass"
                          width="54"
                          height="54"
                          viewBox="0 0 54 54"
                          aria-hidden="true"
                        >
                          <g stroke="#8a6a24" fill="none">
                            <circle cx="27" cy="27" r="24" opacity="0.55" />
                            <circle cx="27" cy="27" r="17" opacity="0.35" />
                          </g>
                          <g fill="#8a6a24">
                            <path d="M27 4 L30.5 23.5 L27 20 L23.5 23.5 Z" />
                            <path d="M27 50 L30.5 30.5 L27 34 L23.5 30.5 Z" opacity="0.55" />
                            <path d="M4 27 L23.5 23.5 L20 27 L23.5 30.5 Z" opacity="0.55" />
                            <path d="M50 27 L30.5 23.5 L34 27 L30.5 30.5 Z" opacity="0.55" />
                          </g>
                          <circle cx="27" cy="27" r="2.6" fill="#8a6a24" />
                          <text
                            x="27"
                            y="13.5"
                            textAnchor="middle"
                            fontSize="8.5"
                            fill="#8a6a24"
                            fontFamily="Georgia, serif"
                          >
                            N
                          </text>
                        </svg>
                      </div>

                      {/* Ancient Nautical Map Art + Dashed Trail + Knowledge Tree + 5 Colored Gems + 1 Peak White Diamond */}
                      <div className="tmap-art">
                        <svg className="routes" viewBox="0 0 600 190" aria-hidden="true">
                          <g fill="none" stroke="#a3803c" strokeWidth="1.1" opacity="0.5">
                            <path d="M-6,42 C60,24 96,52 150,40 C205,29 226,54 282,43" />
                            <path d="M-6,54 C64,37 104,62 158,50 C212,39 236,62 290,52" opacity="0.6" />
                            <path d="M470,156 C520,141 556,163 606,150" />
                            <path d="M462,166 C516,152 552,171 606,159" opacity="0.6" />
                          </g>
                          <g fill="none" stroke="#a3803c" strokeWidth="1.2" opacity="0.55">
                            <path d="M392,36 l11,-12 l10,9 l12,-14 l11,12 l13,-10 l10,11" />
                            <path d="M404,42 l9,-8 l8,6 l10,-10 l9,8 l10,-7 l8,8" opacity="0.6" />
                            <path d="M66,158 l10,-11 l9,8 l11,-12 l10,10 l11,-8 l9,9" />
                          </g>
                          <g fill="none" stroke="#a3803c" strokeWidth="1" opacity="0.45">
                            <path d="M520,54 q7,-6 13,0 q-7,6 -13,0 Z" />
                            <path d="M540,41 q6,-5 11,0 q-6,5 -11,0 Z" />
                            <path d="M84,96 q7,-6 13,0 q-7,6 -13,0 Z" />
                          </g>
                          <path
                            d="M52,158 C150,102 210,146 300,92 C390,40 470,76 548,34"
                            fill="none"
                            stroke="#8a5d10"
                            strokeWidth="2"
                            strokeDasharray="7 6"
                            strokeLinecap="round"
                            opacity="0.85"
                          />
                        </svg>

                        {/* Glowing Knowledge Tree Watermark */}
                        <div className="tmap-ktree" aria-hidden="true">
                          <svg width="58" height="58" viewBox="0 0 58 58">
                            <g stroke="#a3803c" strokeWidth="1" fill="none" opacity="0.7">
                              <path d="M29,54 L29,36" />
                              <path d="M29,44 L22,34" />
                              <path d="M29,44 L36,34" />
                              <path d="M29,36 L17,24" />
                              <path d="M29,36 L41,24" />
                              <path d="M29,36 L29,21" />
                              <path d="M17,24 L12,14" />
                              <path d="M17,24 L23,14" />
                              <path d="M41,24 L35,14" />
                              <path d="M41,24 L46,14" />
                            </g>
                            <g fill="#ffdf8e" stroke="rgba(122,90,32,.55)" strokeWidth="0.7">
                              <circle className="kn" cx="29" cy="54" r="2.4" />
                              <circle className="kn" cx="29" cy="36" r="2.2" />
                              <circle className="kn" cx="22" cy="34" r="1.9" />
                              <circle className="kn" cx="36" cy="34" r="1.9" />
                              <circle className="kn" cx="17" cy="24" r="2.1" />
                              <circle className="kn" cx="41" cy="24" r="2.1" />
                              <circle className="kn" cx="29" cy="21" r="2.3" />
                              <circle className="kn" cx="12" cy="14" r="1.8" />
                              <circle className="kn" cx="23" cy="14" r="1.8" />
                              <circle className="kn" cx="35" cy="14" r="1.8" />
                              <circle className="kn" cx="46" cy="14" r="1.8" />
                            </g>
                          </svg>
                        </div>

                        {/* 5 Colored Faceted Gems + 1 Giant White Milestone Diamond */}
                        {treasureNodes.map((node, idx) => {
                          const palette = GEM_CAT[node.cat];
                          const isDiamond = node.cat === 'milestone';
                          const [leftPct, topPct] = GEM_POSITIONS[idx] ?? [50, 50];
                          const cssVars = {
                            left: `${leftPct}%`,
                            top: `${topPct}%`,
                            '--glow': palette.glow,
                            '--rays': palette.rays,
                            '--adel': `${idx * 0.45}s`,
                          } as React.CSSProperties;

                          return (
                            <button
                              key={node.cat}
                              type="button"
                              className={`tmap-gem ${isDiamond ? 'big' : ''}`}
                              style={cssVars}
                              aria-label={`${palette.name} · ${palette.gem} · ${node.title}`}
                              onMouseEnter={() => setHoveredGemIdx(idx)}
                              onMouseLeave={() => setHoveredGemIdx(null)}
                              onFocus={() => setHoveredGemIdx(idx)}
                              onBlur={() => setHoveredGemIdx(null)}
                              onClick={(e) => {
                                e.stopPropagation();
                                setPinnedGemIdx((prev) => (prev === idx ? null : idx));
                              }}
                            >
                              <FacetedGemSvg cat={node.cat} width={isDiamond ? 52 : 31} />
                            </button>
                          );
                        })}

                        {/* Floating Parchment Gem Tooltip on Hover / Click */}
                        {activeGemNode && activeGemIdx !== null && (
                          <div
                            role="tooltip"
                            className="tmap-tip"
                            style={getTipPositionStyle(activeGemIdx)}
                          >
                            <div className="flex items-center gap-1.5 text-[11.5px] font-bold tracking-wider text-[#8a5d10]">
                              <span
                                className="w-2.5 h-2.5 rotate-45 inline-block border border-[#3c2805]/45 shrink-0"
                                style={{ backgroundColor: GEM_CAT[activeGemNode.cat].main }}
                              />
                              <span>
                                {GEM_CAT[activeGemNode.cat].name} · {GEM_CAT[activeGemNode.cat].gem}
                              </span>
                            </div>
                            <p className="font-editorial text-[15px] font-bold text-[#2c2110] leading-snug mt-1">
                              {activeGemNode.title}
                            </p>
                            <p className="text-[12px] text-[#4a3a16] leading-relaxed mt-1 line-clamp-3">
                              {activeGemNode.desc}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="tmap-foot flex items-center justify-end gap-3 mt-3 pt-2 border-t border-[#8a5d10]/25">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={handleSwapCompany}
                            className="text-xs font-semibold text-[#6b4d1b] hover:text-[#2c2110] underline underline-offset-4 cursor-pointer"
                          >
                            换一家
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCompany(treasureCompany.slug)}
                            className="px-5 py-2 text-sm font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] rounded-[4px] cursor-pointer shadow-sm"
                          >
                            进入拆解 →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Clam Illustration Button (Hover opens automatically on desktop; tap toggles on touch) */}
              <div
                role="button"
                tabIndex={0}
                aria-expanded={clamOpen}
                aria-label="巨砗磲：鼠标经过或点按张开，查看今日宝藏"
                onClick={() => {
                  if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) {
                    setClamOpen((v) => !v);
                  } else if (treasureCompany) {
                    onOpenCompany(treasureCompany.slug);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setClamOpen((v) => !v);
                  }
                }}
                className="clam-photo w-full max-w-[390px] sm:max-w-[460px] mx-auto"
              >
                <img
                  src="/assets/uikit/clam-closed.webp"
                  alt="巨砗磲合拢态：鼠标经过张开查看今日宝藏"
                  className="img-closed"
                />
                <img
                  src="/assets/uikit/clam-open.webp"
                  alt="巨砗磲张开态：今日宝藏宝石钻石古地图已展开"
                  className="img-open"
                />
                <div className="clam-glow" aria-hidden="true" />
                <div className="clam-leak" aria-hidden="true" />
                <div className="clam-pearl" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Domain Chips Strip (PR #11 guest-chips) */}
      <section aria-label={t('赛道快捷入口', 'Sector shortcuts')} className="mt-8 pt-6 border-t border-[#dcd8cf]">
        <div className="flex flex-wrap items-center gap-2">
          {domains.map((dom) => (
            <button
              key={dom.id}
              type="button"
              onClick={() => onJumpToDiscover(dom.name)}
              className="px-4 py-1.5 text-[13.5px] font-medium bg-[#f1efe9] text-[#3f3f3f] border border-[#dcd8cf] hover:border-[#e3120b] hover:text-[#e3120b] rounded-full transition-colors cursor-pointer"
            >
              {formatMacroDomainLabel(dom.name, locale)}
              <span className="ml-1.5 text-[12px] text-[#6f6f6f] font-data">{dom.companyCount}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Scrolling Emerging Vanguard Band */}
      <section id="home-tracked-band" className="mt-10" data-testid="home-emerging-vanguard">
        <div className="flex items-baseline justify-between gap-4 flex-wrap mb-3">
          <div>
            <p className="font-data text-[11px] font-bold uppercase tracking-[0.12em] text-[#e3120b]">
              {t('EMERGING VANGUARD · 早期标的风向', 'EMERGING VANGUARD')}
            </p>
            <h2 className="font-editorial text-[24px] sm:text-[26px] font-bold text-[#121212] mt-0.5">
              {t('前沿新锐 · 早期标的精选', 'Frontier Vanguard · Early-Stage Watchlist')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onJumpToCompanies()}
            className="text-xs font-bold text-[#0f6e6a] hover:text-[#e3120b] cursor-pointer"
          >
            {t('查看全部跟踪标的 →', 'Explore all companies →')}
          </button>
        </div>

        <div className="band-viewport">
          <div className="band-track">
            {marqueeCompanies.map((c, idx) => {
              const foundedLabel = formatFoundedYearMonth(c.foundedAt, c.fundingAnnouncedAt, c.slug, locale);
              return (
                <button
                  key={`${c.slug}-${idx}`}
                  type="button"
                  onClick={() => onOpenCompany(c.slug)}
                  className="w-[266px] shrink-0 text-left bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#121212] hover:border-t-[#e3120b] p-4 rounded-[2px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex flex-col justify-between transition-colors cursor-pointer"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-editorial text-[18px] font-bold text-[#121212] truncate">
                        {formatCompanyDisplayName(c.name, c.country, c.slug)}
                      </span>
                      <span className="text-[11px] font-semibold text-[#6f6f6f] whitespace-nowrap">
                        {getCountryFlag(c.country)} {c.subSector.split('与')[0].trim()}
                      </span>
                    </div>
                    <p className="text-[11px] font-data text-[#777777] mt-0.5">
                      {t(`成立于 ${foundedLabel}`, `Founded ${foundedLabel}`)}
                    </p>
                    <p className="text-[13px] text-[#3f3f3f] leading-relaxed mt-1.5 line-clamp-2 min-h-[40px]">
                      {c.oneLiner}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#dcd8cf] pt-2.5 mt-3 text-[12.5px]">
                    <span className="text-[#6f6f6f] truncate max-w-[148px]">
                      {c.fundingRound && c.fundingRound !== 'UNKNOWN'
                        ? `${formatCleanRound(c.fundingRound, locale)}${c.fundingAmountUsd ? ` · ${formatUsd(c.fundingAmountUsd)}` : ''}`
                        : c.hq || c.macroDomain}
                    </span>
                    <span className="font-editorial font-bold text-[16px] text-[#e3120b] font-data">
                      评分 {computeCompositeScore(c)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Embedded Trends & Granular Sub-Sector Reports + Follow Actions + Drilldown */}
      <div id="home-trends-anchor">
        <ReaderTrendsView
          companies={companies}
          isActiveMember={isActiveMember}
          embedded
          followedSubSectors={followedSubSectors}
          onSelectIndustry={(domainName) => onJumpToCompanies(domainName)}
          onSelectSubSector={onSelectSubSector}
          onToggleFollowSubSector={onToggleFollowSubSector}
          onOpenIndustryReport={onOpenIndustryReport}
        />
      </div>
    </div>
  );
};
