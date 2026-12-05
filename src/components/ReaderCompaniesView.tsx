import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  LayoutList,
  Scale,
  Search,
  Table2,
  X,
} from 'lucide-react';
import {
  MAX_COMPARE_COMPANIES,
  buildCompanyComparisonMatrix,
  toggleCompareSlug,
} from '../lib/companyCompare';
import { computeCompositeScore, formatUsd } from '../lib/companyMetrics';
import {
  formatCleanRound,
  formatCompanyDisplayName,
  getCountryFlag,
} from '../lib/companyDisplay';
import {
  formatAiCategoryLabel,
  formatCountryLabel,
  formatMacroDomainLabel,
  formatSubSectorLabel,
  formatVerificationTierLabel,
  useLocale,
} from '../lib/i18n';
import {
  deleteFilterView,
  formatComparisonCsv,
  formatComparisonMarkdown,
  loadSavedFilterViews,
  saveFilterView,
  type SavedCompanyFilterView,
} from '../lib/readerEnhancements';
import type { AiCategory, KnowledgeCompanyNode, VerificationTier } from '../types/starace';

export interface CompaniesInitialPreset {
  domain?: string;
  subSector?: string;
  investor?: string;
  only2026?: boolean;
  onlyPreSeriesC?: boolean;
  sortBy?: 'score' | 'recent' | 'claims' | 'bm' | 'signals';
  compareSlugs?: string[];
  openCompare?: boolean;
}

interface ReaderCompaniesViewProps {
  domains: Array<{ id: string; name: string; companyCount: number }>;
  companies: KnowledgeCompanyNode[];
  followedSlugs: Set<string>;
  initialDomain?: string;
  initialPreset?: CompaniesInitialPreset | null;
  onToggleFollow: (slug: string) => void;
  onOpenCompany: (slug: string) => void;
}

type SortKey = 'score' | 'recent' | 'claims' | 'bm' | 'signals';
type RoundFilter = 'ALL' | 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B' | 'Growth';

const PAGE_SIZE = 48;

function is2026Startup(c: KnowledgeCompanyNode): boolean {
  return /^2026/.test(c.fundingAnnouncedAt || '') || /^2026/.test(c.foundedAt || '');
}

function isPreSeriesCRound(round: string | undefined): boolean {
  const r = (round || '').toLowerCase();
  if (!r || r === '未披露') return false;
  if (/series\s*[c-z]|growth|ipo|public|late|acquired|[c-f]轮/i.test(r)) return false;
  return /pre-seed|angel|seed|series\s*a\b|series\s*b\b|种子|天使|a轮|b轮/i.test(r);
}

function matchesRoundFilter(round: string | undefined, filter: RoundFilter): boolean {
  if (filter === 'ALL') return true;
  const r = (round || '').toLowerCase();
  if (filter === 'Pre-Seed') return r.includes('pre-seed') || r.includes('angel');
  if (filter === 'Seed') return r.includes('seed') && !r.includes('pre-seed');
  if (filter === 'Series A') return /series\s*a\b|a轮/i.test(r);
  if (filter === 'Series B') return /series\s*b\b|b轮/i.test(r);
  return /series\s*[c-z]|growth|ipo|public|late/i.test(r);
}

export const ReaderCompaniesView: React.FC<ReaderCompaniesViewProps> = ({
  domains,
  companies,
  followedSlugs,
  initialDomain,
  initialPreset,
  onToggleFollow,
  onOpenCompany,
}) => {
  const { locale, t } = useLocale();
  const [selectedDomain, setSelectedDomain] = useState<string>(
    initialPreset?.domain || initialDomain || 'ALL',
  );
  const [subSectorFilter, setSubSectorFilter] = useState<string>(initialPreset?.subSector || 'ALL');
  const [onlyFollowed, setOnlyFollowed] = useState(false);
  const [only2026, setOnly2026] = useState(Boolean(initialPreset?.only2026));
  const [onlyPreSeriesC, setOnlyPreSeriesC] = useState(Boolean(initialPreset?.onlyPreSeriesC));
  const [aiCategoryFilter, setAiCategoryFilter] = useState<'ALL' | AiCategory>('ALL');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [roundFilter, setRoundFilter] = useState<RoundFilter>('ALL');
  const [vcFilter, setVcFilter] = useState<string>(initialPreset?.investor || 'ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | VerificationTier>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>(initialPreset?.sortBy || 'score');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'editorial' | 'table'>('editorial');
  const [compareSlugs, setCompareSlugs] = useState<string[]>(
    initialPreset?.compareSlugs ? initialPreset.compareSlugs.slice(0, MAX_COMPARE_COMPANIES) : [],
  );
  const [compareOpen, setCompareOpen] = useState(
    Boolean(initialPreset?.openCompare && (initialPreset?.compareSlugs?.length ?? 0) >= 2),
  );
  const [compareCopied, setCompareCopied] = useState(false);
  const [savedViews, setSavedViews] = useState<SavedCompanyFilterView[]>(() => loadSavedFilterViews());
  const [savingViewOpen, setSavingViewOpen] = useState(false);
  const [newViewName, setNewViewName] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveCurrentView = () => {
    const label = newViewName.trim();
    if (!label) return;
    const next = saveFilterView(label, {
      query: search,
      domain: selectedDomain,
      subSector: subSectorFilter,
      region: countryFilter,
      aiCategory: aiCategoryFilter,
      round: roundFilter,
      investor: vcFilter,
      sortBy,
      onlyFollowed,
      only2026,
      onlyPreSeriesC,
    });
    setSavedViews(next);
    setNewViewName('');
    setSavingViewOpen(false);
  };

  const handleApplySavedView = (view: SavedCompanyFilterView) => {
    setSearch(view.filters.query || '');
    setSelectedDomain(view.filters.domain || 'ALL');
    setSubSectorFilter(view.filters.subSector || 'ALL');
    setCountryFilter(view.filters.region || 'ALL');
    setAiCategoryFilter((view.filters.aiCategory as 'ALL' | AiCategory) || 'ALL');
    setRoundFilter((view.filters.round as RoundFilter) || 'ALL');
    setVcFilter(view.filters.investor || 'ALL');
    setSortBy(view.filters.sortBy || 'score');
    setOnlyFollowed(Boolean(view.filters.onlyFollowed));
    setOnly2026(Boolean(view.filters.only2026));
    setOnlyPreSeriesC(Boolean(view.filters.onlyPreSeriesC));
    setCurrentPage(1);
  };

  const handleDeleteSavedView = (id: string) => {
    setSavedViews(deleteFilterView(id));
  };

  const handleCopyCompareMarkdown = async () => {
    const md = formatComparisonMarkdown(comparisonMatrix, locale);
    if (!md) return;
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      // Fallback copy
      const ta = document.createElement('textarea');
      ta.value = md;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCompareCopied(true);
    setTimeout(() => setCompareCopied(false), 2200);
  };

  const handleDownloadCompareCsv = () => {
    const csv = formatComparisonCsv(comparisonMatrix);
    if (!csv) return;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `starter-race-compare-${comparisonMatrix.rows.map((r) => r.slug).join('-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        ev.preventDefault();
        searchInputRef.current?.focus();
      } else if (ev.key === 'Escape' && compareOpen) {
        setCompareOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareOpen]);

  const comparedCompanies = useMemo(() => {
    const bySlug = new Map(companies.map((c) => [c.slug, c]));
    return compareSlugs
      .map((s) => bySlug.get(s))
      .filter((c): c is KnowledgeCompanyNode => Boolean(c));
  }, [companies, compareSlugs]);

  const comparisonMatrix = useMemo(
    () => buildCompanyComparisonMatrix(comparedCompanies),
    [comparedCompanies],
  );

  const handleToggleCompare = (slug: string) => {
    setCompareSlugs((prev) => toggleCompareSlug(prev, slug, MAX_COMPARE_COMPANIES));
  };

  const subSectorOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of companies) {
      if (selectedDomain !== 'ALL' && c.macroDomain !== selectedDomain) continue;
      const sub = (c.subSector || '').trim();
      if (!sub) continue;
      counts.set(sub, (counts.get(sub) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [companies, selectedDomain]);

  useEffect(() => {
    if (subSectorFilter !== 'ALL' && !subSectorOptions.some((s) => s.name === subSectorFilter)) {
      setSubSectorFilter('ALL');
    }
  }, [subSectorOptions, subSectorFilter]);

  const vcOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of companies) {
      for (const inv of c.investors || []) {
        const clean = inv.trim();
        if (!clean || clean === '待核验投资方') continue;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 32);
  }, [companies]);

  const count2026 = useMemo(
    () => companies.filter((c) => is2026Startup(c)).length,
    [companies],
  );

  const preSeriesCCount = useMemo(
    () => companies.filter((c) => isPreSeriesCRound(c.fundingRound)).length,
    [companies],
  );

  const countryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of companies) {
      const code = (c.country || 'US').toUpperCase();
      counts.set(code, (counts.get(code) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
  }, [companies]);

  const categoryCounts = useMemo(() => {
    let hw = 0;
    let sw = 0;
    let hyb = 0;
    for (const c of companies) {
      const cat = c.aiCategory || 'AI_SOFTWARE';
      if (cat === 'AI_HARDWARE') hw += 1;
      else if (cat === 'HYBRID') hyb += 1;
      else sw += 1;
    }
    return { hw, sw, hyb };
  }, [companies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies
      .filter((c) => !onlyFollowed || followedSlugs.has(c.slug))
      .filter((c) => !only2026 || is2026Startup(c))
      .filter((c) => !onlyPreSeriesC || isPreSeriesCRound(c.fundingRound))
      .filter((c) => selectedDomain === 'ALL' || c.macroDomain === selectedDomain)
      .filter((c) => subSectorFilter === 'ALL' || c.subSector === subSectorFilter)
      .filter(
        (c) => aiCategoryFilter === 'ALL' || (c.aiCategory || 'AI_SOFTWARE') === aiCategoryFilter,
      )
      .filter(
        (c) => countryFilter === 'ALL' || (c.country || 'US').toUpperCase() === countryFilter,
      )
      .filter((c) => matchesRoundFilter(c.fundingRound, roundFilter))
      .filter(
        (c) => vcFilter === 'ALL' || (c.investors || []).some((inv) => inv === vcFilter),
      )
      .filter(
        (c) => tierFilter === 'ALL' || (c.verificationTier || 'VERIFIED_CORPUS') === tierFilter,
      )
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q) ||
          c.subSector.toLowerCase().includes(q) ||
          c.oneLiner.toLowerCase().includes(q) ||
          (c.country || '').toLowerCase().includes(q) ||
          (c.fundingRound || '').toLowerCase().includes(q) ||
          (c.fundingAnnouncedAt || '').toLowerCase().includes(q) ||
          (c.investors || []).some((inv) => inv.toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        if (sortBy === 'recent') {
          const da = a.fundingAnnouncedAt || a.foundedAt || '';
          const db = b.fundingAnnouncedAt || b.foundedAt || '';
          const cmp = db.localeCompare(da);
          if (cmp !== 0) return cmp;
          return (b.fundingAmountUsd ?? 0) - (a.fundingAmountUsd ?? 0);
        }
        if (sortBy === 'claims') return b.claimCount - a.claimCount;
        if (sortBy === 'bm') return b.bmCoveragePct - a.bmCoveragePct;
        if (sortBy === 'signals') return b.signalCount - a.signalCount;
        return computeCompositeScore(b) - computeCompositeScore(a) || b.claimCount - a.claimCount;
      });
  }, [
    companies,
    onlyFollowed,
    only2026,
    onlyPreSeriesC,
    followedSlugs,
    selectedDomain,
    subSectorFilter,
    aiCategoryFilter,
    countryFilter,
    roundFilter,
    vcFilter,
    tierFilter,
    search,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCompanies = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [
    onlyFollowed,
    only2026,
    onlyPreSeriesC,
    selectedDomain,
    subSectorFilter,
    aiCategoryFilter,
    countryFilter,
    roundFilter,
    vcFilter,
    tierFilter,
    search,
    sortBy,
  ]);

  const resetAllFilters = () => {
    setOnlyFollowed(false);
    setOnly2026(false);
    setOnlyPreSeriesC(false);
    setSelectedDomain('ALL');
    setSubSectorFilter('ALL');
    setAiCategoryFilter('ALL');
    setCountryFilter('ALL');
    setRoundFilter('ALL');
    setVcFilter('ALL');
    setTierFilter('ALL');
    setSearch('');
    setCurrentPage(1);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-12 space-y-5">
      <div>
        <hr className="rule-red" />
        <h1 className="font-editorial text-[34px] sm:text-[42px] font-bold leading-tight text-[#121212]">
          {t('全球早期 AI 与科技公司档案库', 'Global Early-Stage AI & Tech Directory')}
        </h1>
        <p className="font-editorial text-[16.5px] text-[#3f3f3f] mt-1.5">
          {t(
            '覆盖 AI 硬件、AI 软件与软硬一体早期项目；支持按国家、融资轮次与细分赛道筛选，点开即可查阅深度研究、Science 文献剖析、对标分析与行业简报。',
            'Covering early-stage AI hardware, software, and hybrid companies globally. Filter by country, funding round, and sub-sector to inspect deep research, brokerage & science conclusions, benchmarks, and verified BPs.',
          )}
        </p>
      </div>

      {/* Toolbar: Search + Dimension Dropdowns + Sort */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#6f6f6f] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                '按公司名、国家代码、轮次、赛道或业务关键字筛选（按 / 快速聚焦）…',
                'Filter by company, country, round, sector, or keyword (press / to focus)…',
              )}
              aria-label={t('筛选公司列表', 'Filter companies')}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#121212] rounded-[3px] focus:outline-2 focus:outline-[#e3120b]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            {subSectorOptions.length > 0 && (
              <select
                aria-label={t('按二级细分赛道筛选', 'Filter by granular sub-sector')}
                value={subSectorFilter}
                onChange={(e) => setSubSectorFilter(e.target.value)}
                data-testid="companies-subsector-filter"
                className="border border-[#121212] rounded-[3px] bg-white text-[#121212] px-2.5 py-2 cursor-pointer max-w-[230px]"
              >
                <option value="ALL">
                  {t(
                    `全部细分赛道 (${subSectorOptions.length})`,
                    `All Sub-Sectors (${subSectorOptions.length})`,
                  )}
                </option>
                {subSectorOptions.map((sub) => (
                  <option key={sub.name} value={sub.name}>
                    {formatSubSectorLabel(sub.name, locale)} ({sub.count})
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label={t('按 AI 软硬件形态筛选', 'Filter by AI category')}
              value={aiCategoryFilter}
              onChange={(e) => setAiCategoryFilter(e.target.value as 'ALL' | AiCategory)}
              className="border border-[#121212] rounded-[3px] bg-white text-[#121212] px-2.5 py-2 cursor-pointer"
            >
              <option value="ALL">
                {t(`全部 AI 形态 (${companies.length})`, `All AI Types (${companies.length})`)}
              </option>
              <option value="AI_HARDWARE">
                {t(`AI 硬件 (${categoryCounts.hw})`, `AI Hardware (${categoryCounts.hw})`)}
              </option>
              <option value="AI_SOFTWARE">
                {t(`AI 软件 (${categoryCounts.sw})`, `AI Software (${categoryCounts.sw})`)}
              </option>
              <option value="HYBRID">
                {t(`AI 软硬一体 (${categoryCounts.hyb})`, `AI Hybrid (${categoryCounts.hyb})`)}
              </option>
            </select>

            <select
              aria-label={t('按国家/地区筛选', 'Filter by country')}
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="border border-[#121212] rounded-[3px] bg-white text-[#121212] px-2.5 py-2 cursor-pointer"
            >
              <option value="ALL">{t('全部国家/地区', 'All Countries')}</option>
              {countryOptions.map((item) => (
                <option key={item.code} value={item.code}>
                  {getCountryFlag(item.code)} {formatCountryLabel(item.code, locale)} ({item.count})
                </option>
              ))}
            </select>

            <select
              aria-label={t('按融资轮次筛选', 'Filter by funding round')}
              value={roundFilter}
              onChange={(e) => setRoundFilter(e.target.value as RoundFilter)}
              className="border border-[#121212] rounded-[3px] bg-white text-[#121212] px-2.5 py-2 cursor-pointer"
            >
              <option value="ALL">{t('全部轮次', 'All Rounds')}</option>
              <option value="Pre-Seed">{t('种子前 / 天使', 'Pre-Seed / Angel')}</option>
              <option value="Seed">{t('种子轮', 'Seed')}</option>
              <option value="Series A">{t('A轮', 'A')}</option>
              <option value="Series B">{t('B轮', 'B')}</option>
              <option value="Growth">{t('C轮+ / 成长期', 'C+ / Growth')}</option>
            </select>

            {vcOptions.length > 0 && (
              <select
                aria-label={t('按投资机构筛选', 'Filter by VC investor')}
                value={vcFilter}
                onChange={(e) => setVcFilter(e.target.value)}
                data-testid="companies-vc-filter"
                className="border border-[#121212] rounded-[3px] bg-white text-[#121212] px-2.5 py-2 cursor-pointer max-w-[210px]"
              >
                <option value="ALL">
                  {t(`全部知名投资机构 (${vcOptions.length})`, `All VCs (${vcOptions.length})`)}
                </option>
                {vcOptions.map((vc) => (
                  <option key={vc.name} value={vc.name}>
                    {vc.name} ({vc.count})
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label={t('按核验状态筛选', 'Filter by verification tier')}
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as 'ALL' | VerificationTier)}
              className="border border-[#121212] rounded-[3px] bg-white text-[#121212] px-2.5 py-2 cursor-pointer"
            >
              <option value="ALL">{t('全部核验状态', 'All Tiers')}</option>
              <option value="VERIFIED_CORPUS">{t('已核验深度档案', 'Verified Deep Dossier')}</option>
              <option value="UNVERIFIED_DRAFT">{t('初版跟踪档案', 'Initial Dossier')}</option>
            </select>

            <select
              id="reader-co-sort"
              aria-label={t('排序方式', 'Sort by')}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="border border-[#121212] rounded-[3px] bg-white text-[#121212] px-2.5 py-2 cursor-pointer"
            >
              <option value="score">{t('综合评分（高→低）', 'Score (High → Low)')}</option>
              <option value="recent">{t('最新融资日期', 'Latest Funding Date')}</option>
              <option value="claims">{t('核验论断数', 'Verified Claims')}</option>
              <option value="signals">{t('动态信号数', 'Live Signals')}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={!onlyFollowed && !only2026 && selectedDomain === 'ALL'}
            onClick={() => {
              setOnlyFollowed(false);
              setOnly2026(false);
              setSelectedDomain('ALL');
            }}
            className={`px-3.5 py-1.5 text-[13px] rounded-full border transition-colors cursor-pointer ${
              !onlyFollowed && !only2026 && selectedDomain === 'ALL'
                ? 'bg-[#e3120b] border-[#e3120b] text-white font-semibold'
                : 'bg-[#f1efe9] border-[#dcd8cf] text-[#3f3f3f]'
            }`}
          >
            {t('全部', 'All')} ({companies.length.toLocaleString()})
          </button>

          <button
            type="button"
            aria-pressed={only2026}
            onClick={() => {
              const next = !only2026;
              setOnly2026(next);
              if (next && sortBy === 'score') {
                setSortBy('recent');
              }
            }}
            data-testid="companies-2026-toggle"
            className={`px-3.5 py-1.5 text-[13px] rounded-full border transition-colors cursor-pointer ${
              only2026
                ? 'bg-[#131327] border-[#131327] text-white font-semibold'
                : 'bg-[#fff5f5] border-[#e3120b]/35 text-[#9a0e09] hover:border-[#e3120b]'
            }`}
          >
            {t('2026 新锐 VC 项目', '2026 VC-Backed')} ({count2026.toLocaleString()})
          </button>

          <button
            type="button"
            aria-pressed={onlyPreSeriesC}
            onClick={() => setOnlyPreSeriesC((v) => !v)}
            data-testid="companies-prec-toggle"
            className={`px-3.5 py-1.5 text-[13px] rounded-full border transition-colors cursor-pointer ${
              onlyPreSeriesC
                ? 'bg-[#0f6e6a] border-[#0f6e6a] text-white font-semibold'
                : 'bg-[#ebf5f4] border-[#0f6e6a]/30 text-[#0c4f4c]'
            }`}
          >
            {t('仅看 C 轮前早期', 'Pre-Series C Only')} ({preSeriesCCount.toLocaleString()})
          </button>

          <button
            type="button"
            aria-pressed={onlyFollowed}
            onClick={() => setOnlyFollowed((v) => !v)}
            className={`px-3.5 py-1.5 text-[13px] rounded-full border transition-colors cursor-pointer ${
              onlyFollowed
                ? 'bg-[#121212] border-[#121212] text-white font-semibold'
                : 'bg-[#f1efe9] border-[#dcd8cf] text-[#3f3f3f]'
            }`}
          >
            {t('我的关注', 'Following')} ({followedSlugs.size})
          </button>

          {domains.map((dom) => {
            const active = !onlyFollowed && selectedDomain === dom.name;
            return (
              <button
                key={dom.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setOnlyFollowed(false);
                  setSelectedDomain(dom.name);
                  setSubSectorFilter('ALL');
                }}
                className={`px-3.5 py-1.5 text-[13px] rounded-full border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e3120b] border-[#e3120b] text-white font-semibold'
                    : 'bg-[#f1efe9] border-[#dcd8cf] text-[#3f3f3f] hover:border-[#6f6f6f]'
                }`}
              >
                {formatMacroDomainLabel(dom.name, locale)} ({dom.companyCount})
              </button>
            );
          })}
        </div>

        {/* Cascading Granular Sub-Sector Drill-Down Strip when a Macro Domain is active */}
        {selectedDomain !== 'ALL' && subSectorOptions.length > 1 && (
          <div
            data-testid="companies-subsector-strip"
            className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#e8e4dc]"
          >
            <span className="text-[11.5px] font-semibold text-[#6f6f6f] mr-1">
              {t('细分赛道：', 'Sub-Sectors:')}
            </span>
            <button
              type="button"
              aria-pressed={subSectorFilter === 'ALL'}
              onClick={() => setSubSectorFilter('ALL')}
              className={`px-2.5 py-1 text-[12px] border transition-colors cursor-pointer ${
                subSectorFilter === 'ALL'
                  ? 'bg-[#121212] border-[#121212] text-white font-semibold'
                  : 'bg-white border-[#dcd8cf] text-[#3f3f3f] hover:border-[#121212]'
              }`}
            >
              {t('全部细分', 'All Tracks')}
            </button>
            {subSectorOptions.map((sub) => {
              const active = subSectorFilter === sub.name;
              return (
                <button
                  key={sub.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSubSectorFilter(active ? 'ALL' : sub.name)}
                  className={`px-2.5 py-1 text-[12px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0f6e6a] border-[#0f6e6a] text-white font-semibold'
                      : 'bg-white border-[#dcd8cf] text-[#3f3f3f] hover:border-[#121212]'
                  }`}
                >
                  {formatSubSectorLabel(sub.name, locale)} ({sub.count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved Filter Views Strip */}
      <div
        data-testid="saved-views-bar"
        className="flex items-center justify-between gap-2 flex-wrap border-t border-b border-[#e5e1d8] bg-[#faf9f6] px-3 py-2 text-xs"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-data text-[11px] font-bold uppercase tracking-wider text-[#6f6f6f]">
            {t('已存筛选视图', 'Saved Views')}
          </span>
          {savedViews.length === 0 && !savingViewOpen && (
            <span className="text-[11.5px] text-[#888]">
              {t('可把常用赛道 + 轮次 + VC 组合存为一键视图', 'Save frequent track + round + VC filters')}
            </span>
          )}
          {savedViews.map((v) => (
            <span
              key={v.id}
              data-testid={`saved-view-chip-${v.name}`}
              className="inline-flex items-center gap-1 border border-[#121212] bg-white text-[#121212]"
            >
              <button
                type="button"
                onClick={() => handleApplySavedView(v)}
                className="px-2 py-0.5 text-[11.5px] font-semibold hover:text-[#e3120b] cursor-pointer"
              >
                {v.name}
              </button>
              <button
                type="button"
                aria-label={t(`删除视图 ${v.name}`, `Delete view ${v.name}`)}
                onClick={() => handleDeleteSavedView(v.id)}
                className="px-1 py-0.5 text-[#888] hover:text-[#e3120b] border-l border-[#e5e1d8] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {savingViewOpen ? (
            <div className="inline-flex items-center gap-1.5">
              <input
                type="text"
                value={newViewName}
                onChange={(e) => setNewViewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveCurrentView();
                  if (e.key === 'Escape') setSavingViewOpen(false);
                }}
                data-testid="saved-view-name-input"
                placeholder={t('例如：2026红杉A轮前', 'e.g. 2026 Sequoia Early')}
                className="px-2 py-1 text-xs border border-[#121212] bg-white w-40 outline-none"
              />
              <button
                type="button"
                data-testid="confirm-save-view-btn"
                onClick={handleSaveCurrentView}
                className="px-2.5 py-1 text-[11.5px] font-bold bg-[#121212] text-white hover:bg-[#e3120b] cursor-pointer"
              >
                {t('保存', 'Save')}
              </button>
              <button
                type="button"
                onClick={() => setSavingViewOpen(false)}
                className="px-1.5 py-1 text-[11.5px] text-[#666] cursor-pointer"
              >
                {t('取消', 'Cancel')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="open-save-view-btn"
              onClick={() => setSavingViewOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold border border-[#121212] bg-white text-[#121212] hover:bg-[#121212] hover:text-white transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('保存当前筛选', 'Save Filter View')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap text-[13px] text-[#6f6f6f]">
        <p>
          {t('共匹配', 'Matched')}{' '}
          <strong className="text-[#121212] font-data" data-testid="companies-matched-count">
            {filtered.length.toLocaleString()}
          </strong>{' '}
          {t('家公司', 'companies')}
          {' · '}
          <span className="font-data">
            {t(
              `第 ${safePage}/${totalPages} 页 · AI 硬件 ${categoryCounts.hw} · 软硬一体 ${categoryCounts.hyb} · AI 软件 ${categoryCounts.sw}`,
              `Page ${safePage}/${totalPages} · HW ${categoryCounts.hw} · Hybrid ${categoryCounts.hyb} · SW ${categoryCounts.sw}`,
            )}
          </span>
        </p>
        <div className="flex items-center gap-3">
          {(aiCategoryFilter !== 'ALL' ||
            countryFilter !== 'ALL' ||
            roundFilter !== 'ALL' ||
            vcFilter !== 'ALL' ||
            tierFilter !== 'ALL' ||
            selectedDomain !== 'ALL' ||
            subSectorFilter !== 'ALL' ||
            onlyFollowed ||
            only2026 ||
            onlyPreSeriesC ||
            search.trim()) && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-semibold text-[#e3120b] hover:underline cursor-pointer"
            >
              {t('重置全部筛选', 'Reset all filters')}
            </button>
          )}

          {/* Editorial vs Dense Research Table Toggle */}
          <div
            data-testid="companies-view-mode-toggle"
            role="group"
            aria-label={t('切换展示密度', 'Toggle display density')}
            className="hidden md:inline-flex border border-[#121212] bg-white"
          >
            <button
              type="button"
              data-testid="view-mode-editorial"
              aria-pressed={viewMode === 'editorial'}
              onClick={() => setViewMode('editorial')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold cursor-pointer transition-colors ${
                viewMode === 'editorial'
                  ? 'bg-[#121212] text-white'
                  : 'text-[#444] hover:text-[#121212]'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('报刊卡片', 'Editorial')}</span>
            </button>
            <button
              type="button"
              data-testid="view-mode-table"
              aria-pressed={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold border-l border-[#121212] cursor-pointer transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#121212] text-white'
                  : 'text-[#444] hover:text-[#121212]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('投研高密表', 'IC Table')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dense IC-Screening Table View OR Economist Editorial Multi-Column List */}
      {viewMode === 'table' ? (
        <div
          data-testid="companies-dense-table"
          className="overflow-x-auto border-t-2 border-b border-[#121212]"
        >
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#f7f5f0] border-b border-[#121212] text-[11px] font-bold uppercase tracking-wider text-[#555]">
                <th className="py-2.5 px-3 min-w-[200px]">{t('公司', 'Company')}</th>
                <th className="py-2.5 px-2.5 text-right">{t('综合分', 'Score')}</th>
                <th className="py-2.5 px-3 min-w-[155px]">{t('细分赛道', 'Sub-Sector')}</th>
                <th className="py-2.5 px-3 whitespace-nowrap">{t('轮次 / 融资额', 'Round / Amount')}</th>
                <th className="py-2.5 px-3 min-w-[160px]">{t('核心投资方', 'Key VCs')}</th>
                <th className="py-2.5 px-2.5 text-right whitespace-nowrap">{t('论断 / 信号', 'Claims / Sig')}</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">{t('操作', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4dfd5]">
              {paginatedCompanies.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#6f6f6f]">
                    {t('当前筛选条件下暂无公司记录。', 'No companies match the current filters.')}
                  </td>
                </tr>
              ) : (
                paginatedCompanies.map((c) => {
                  const score = computeCompositeScore(c);
                  const followed = followedSlugs.has(c.slug);
                  const inCompare = compareSlugs.includes(c.slug);
                  const displayName = formatCompanyDisplayName(c.name, c.country, c.slug);
                  const cleanRound = formatCleanRound(c.fundingRound, locale);
                  const investors = (c.investors || []).filter((x) => x && x !== '待核验投资方');
                  return (
                    <tr
                      key={c.slug}
                      className="bg-white hover:bg-[#f7f5f0] transition-colors"
                    >
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onOpenCompany(c.slug)}
                          className="font-semibold text-[#121212] hover:text-[#e3120b] text-left cursor-pointer"
                        >
                          {getCountryFlag(c.country)} {displayName}
                        </button>
                        <p className="text-[11px] text-[#666] line-clamp-1 max-w-[280px]">
                          {c.oneLiner}
                        </p>
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-data tabular-nums font-bold text-[#e3120b]">
                        {score}
                      </td>
                      <td className="py-2.5 px-3 text-[12px] text-[#333]">
                        {formatSubSectorLabel(c.subSector, locale)}
                      </td>
                      <td className="py-2.5 px-3 font-data tabular-nums whitespace-nowrap text-[#222]">
                        <span>{cleanRound}</span>
                        {c.fundingAmountUsd ? (
                          <span className="ml-1.5 text-[#0f6e6a] font-semibold">
                            {formatUsd(c.fundingAmountUsd)}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3 text-[11.5px] text-[#444]">
                        {investors.length > 0 ? investors.slice(0, 2).join(' · ') : '—'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-data tabular-nums text-[#555] whitespace-nowrap">
                        {c.claimCount} / {c.signalCount}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleFollow(c.slug)}
                            className={`px-2 py-0.5 text-[11px] font-semibold border cursor-pointer ${
                              followed
                                ? 'bg-[#e3120b] border-[#e3120b] text-white'
                                : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b]'
                            }`}
                          >
                            {followed ? t('已关注', 'Following') : t('关注', 'Follow')}
                          </button>
                          <button
                            type="button"
                            data-testid={`compare-toggle-${c.slug}`}
                            onClick={() => handleToggleCompare(c.slug)}
                            className={`px-2 py-0.5 text-[11px] font-semibold border cursor-pointer ${
                              inCompare
                                ? 'bg-[#121212] border-[#121212] text-white'
                                : 'bg-[#f7f5f0] border-[#b8b4aa] text-[#333] hover:border-[#121212]'
                            }`}
                          >
                            {inCompare ? t('已选', 'Added') : t('对比', 'VS')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
      <div className="border-t-2 border-[#121212]">
        <div className="hidden md:grid grid-cols-[minmax(250px,2.1fr)_74px_minmax(145px,1fr)_minmax(125px,0.9fr)_148px_28px] gap-3 px-2.5 py-2.5 text-[12px] font-bold tracking-wider text-[#6f6f6f] border-b border-[#dcd8cf]">
          <div>{t('公司与业务定位', 'Company & Positioning')}</div>
          <div className="text-center">{t('评分', 'Score')}</div>
          <div>{t('细分赛道 / 形态', 'Sector & Type')}</div>
          <div>{t('国家 / 轮次', 'Country & Round')}</div>
          <div className="text-center">{t('关注 / 对标', 'Track / Compare')}</div>
          <div />
        </div>

        <div className="divide-y divide-[#dcd8cf]">
          {paginatedCompanies.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6f6f6f]">
              {t('当前筛选条件下暂无公司记录。', 'No companies match the current filters.')}
            </div>
          ) : (
            paginatedCompanies.map((c) => {
              const score = computeCompositeScore(c);
              const followed = followedSlugs.has(c.slug);
              const inCompare = compareSlugs.includes(c.slug);
              const isDraft = c.verificationTier === 'UNVERIFIED_DRAFT';
              const aiCat = c.aiCategory || 'AI_SOFTWARE';
              const displayName = formatCompanyDisplayName(c.name, c.country, c.slug);
              const countryCode = (c.country || 'US').toUpperCase();
              const cleanRound = formatCleanRound(c.fundingRound, locale);
              const investors = (c.investors || []).filter((x) => x && x !== '待核验投资方');

              return (
                <div
                  key={c.slug}
                  className="grid grid-cols-1 md:grid-cols-[minmax(250px,2.1fr)_74px_minmax(145px,1fr)_minmax(125px,0.9fr)_148px_28px] gap-2.5 md:gap-3 items-center px-2.5 py-3.5 bg-white hover:bg-[#f7f5f0] transition-colors"
                >
                  {/* Name & one-liner + backing VC badges */}
                  <button
                    type="button"
                    onClick={() => onOpenCompany(c.slug)}
                    className="text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-editorial text-[19px] font-bold text-[#121212] group-hover:text-[#e3120b]">
                        {displayName}
                      </span>
                      {isDraft && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#fff3cd] text-[#8a5d00] border border-[#e0b84c]">
                          {formatVerificationTierLabel(c.verificationTier, locale)}
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-[#6f6f6f] leading-snug mt-1 line-clamp-2">
                      {c.oneLiner}
                    </p>
                    {investors.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        {investors.slice(0, 2).map((inv) => (
                          <span
                            key={inv}
                            className="px-1.5 py-0.5 text-[10.5px] font-semibold bg-[#f7f5f0] text-[#0f6e6a] border border-[#dcd8cf]"
                          >
                            VC · {inv}
                          </span>
                        ))}
                        {investors.length > 2 && (
                          <span className="text-[10.5px] font-data text-[#6f6f6f]">
                            +{investors.length - 2}
                          </span>
                        )}
                      </div>
                    )}
                  </button>

                  {/* Score */}
                  <div className="flex md:flex-col items-baseline md:items-center gap-2 md:gap-0">
                    <span className="md:hidden text-xs text-[#6f6f6f]">{t('评分', 'Score')}</span>
                    <span className="font-editorial text-[22px] font-bold text-[#e3120b] leading-none font-data">
                      {score}
                    </span>
                    <span className="text-[11px] text-[#6f6f6f] mt-0.5 font-data">
                      {c.claimCount} {t('论断', 'claims')}
                    </span>
                  </div>

                  {/* Sub-sector + AI Category */}
                  <div className="text-[13px] text-[#3f3f3f] space-y-1">
                    <div>{formatSubSectorLabel(c.subSector, locale)}</div>
                    <span
                      className={`inline-block px-1.5 py-0.5 text-[10.5px] font-bold ${
                        aiCat === 'AI_HARDWARE'
                          ? 'bg-[#131327] text-white'
                          : aiCat === 'HYBRID'
                            ? 'bg-[#ebf5f4] text-[#0f6e6a] border border-[#0f6e6a]/30'
                            : 'bg-[#f1efe9] text-[#3f3f3f] border border-[#dcd8cf]'
                      }`}
                    >
                      {formatAiCategoryLabel(aiCat, locale)}
                    </span>
                  </div>

                  {/* Country Flag & Clean Round (no 'Series') */}
                  <div className="text-[13px] text-[#3f3f3f] font-data space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#121212]">
                      <span aria-hidden="true" className="text-[15px] leading-none">
                        {getCountryFlag(countryCode)}
                      </span>
                      <span>{countryCode}</span>
                    </div>
                    <div>
                      {cleanRound ? (
                        <>
                          <span className="font-semibold text-[#121212]">{cleanRound}</span>
                          {c.fundingAmountUsd && c.fundingAmountUsd > 0 && (
                            <span className="block text-[11px] text-[#6f6f6f]">
                              {formatUsd(c.fundingAmountUsd)}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[#999999]">{t('未披露', 'Undisclosed')}</span>
                      )}
                      {is2026Startup(c) && (
                        <span className="block text-[10.5px] text-[#9a0e09] font-medium">
                          {c.fundingAnnouncedAt && /^2026/.test(c.fundingAnnouncedAt)
                            ? c.fundingAnnouncedAt.slice(0, 10)
                            : '2026'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Follow + Compare toggles */}
                  <div className="flex items-center md:justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleFollow(c.slug)}
                      className={`px-2.5 py-1 text-[11.5px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        followed
                          ? 'bg-[#e3120b] border-[#e3120b] text-white'
                          : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                      }`}
                    >
                      {followed ? t('已关注', 'Following') : t('+ 关注', '+ Follow')}
                    </button>
                    <button
                      type="button"
                      data-testid={`compare-toggle-${c.slug}`}
                      aria-label={t(`将 ${displayName} 加入横向对比`, `Compare ${displayName}`)}
                      onClick={() => handleToggleCompare(c.slug)}
                      className={`px-2 py-1 text-[11.5px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        inCompare
                          ? 'bg-[#131327] border-[#131327] text-white'
                          : 'bg-[#f7f5f0] border-[#b8b4aa] text-[#3f3f3f] hover:border-[#121212] hover:text-[#121212]'
                      }`}
                    >
                      {inCompare ? t('已选', 'Added') : t('对比', 'VS')}
                    </button>
                  </div>

                  {/* Arrow */}
                  <button
                    type="button"
                    aria-label={t(`查看 ${displayName} 拆解详情`, `Open ${displayName} dossier`)}
                    onClick={() => onOpenCompany(c.slug)}
                    className="hidden md:block text-right text-lg text-[#6f6f6f] hover:text-[#e3120b] cursor-pointer"
                  >
                    →
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div
          data-testid="companies-pagination"
          className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#dcd8cf] text-xs"
        >
          <span className="font-data text-[#6f6f6f]">
            {t(
              `显示第 ${(safePage - 1) * PAGE_SIZE + 1} - ${Math.min(safePage * PAGE_SIZE, filtered.length)} 家，共 ${filtered.length.toLocaleString()} 家`,
              `Showing ${(safePage - 1) * PAGE_SIZE + 1} - ${Math.min(safePage * PAGE_SIZE, filtered.length)} of ${filtered.length.toLocaleString()}`,
            )}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => {
                setCurrentPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#121212] bg-white text-[#121212] disabled:opacity-40 hover:bg-[#f7f5f0] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{t('上一页', 'Prev')}</span>
            </button>
            <span className="px-3 py-1.5 font-data font-bold text-[#121212] bg-[#f7f5f0] border border-[#dcd8cf]">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => {
                setCurrentPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#121212] bg-white text-[#121212] disabled:opacity-40 hover:bg-[#f7f5f0] cursor-pointer"
            >
              <span>{t('下一页', 'Next')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sticky Side-by-Side Compare Tray */}
      {comparedCompanies.length > 0 && (
        <div
          data-testid="company-compare-tray"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,860px)] bg-[#131327] text-white border border-[#121212] shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff8d88] whitespace-nowrap">
              <Scale className="w-3.5 h-3.5" />
              <span>
                {t(
                  `横向对标栏 (${comparedCompanies.length}/${MAX_COMPARE_COMPANIES})`,
                  `Compare (${comparedCompanies.length}/${MAX_COMPARE_COMPANIES})`,
                )}
              </span>
            </span>
            {comparedCompanies.map((c) => (
              <span
                key={c.slug}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs bg-white/12 text-white border border-white/20"
              >
                <span className="truncate max-w-[140px]">
                  {formatCompanyDisplayName(c.name, c.country, c.slug)}
                </span>
                <button
                  type="button"
                  aria-label={`移除 ${c.name}`}
                  onClick={() => handleToggleCompare(c.slug)}
                  className="text-white/75 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCompareSlugs([]);
                setCompareOpen(false);
              }}
              className="px-2.5 py-1.5 text-xs text-white/80 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              {t('清空', 'Clear')}
            </button>
            <button
              type="button"
              data-testid="open-compare-modal-btn"
              disabled={comparedCompanies.length < 2}
              onClick={() => setCompareOpen(true)}
              className="px-3.5 py-1.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              {comparedCompanies.length < 2
                ? t('再选 1 家即可对比', 'Pick 1 more to compare')
                : t(`生成横向对标矩阵 (${comparedCompanies.length} 家)`, `Compare ${comparedCompanies.length} Startups`)}
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Matrix Modal */}
      {compareOpen && comparisonMatrix.rows.length >= 2 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="创业公司横向对标矩阵"
          data-testid="company-compare-modal"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-6"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="bg-white border-2 border-[#121212] w-full max-w-[1120px] max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#131327] text-white flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold tracking-wider text-[#ff8d88]">
                  {t('STARTER RACE · 投研横向对标台', 'STARTER RACE · DEAL BENCHMARK MATRIX')}
                </p>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold">
                  {t(
                    `${comparisonMatrix.rows.length} 家硬科技标的横向对比`,
                    `Side-by-Side Comparison (${comparisonMatrix.rows.length} Startups)`,
                  )}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="export-compare-md-btn"
                  onClick={() => void handleCopyCompareMarkdown()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border border-white/35 text-white hover:bg-white hover:text-[#121212] transition-colors cursor-pointer"
                >
                  {compareCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#58d1a8]" aria-hidden="true" />
                      <span>{t('已复制 Markdown', 'Copied MD')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('复制 Markdown', 'Copy MD')}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  data-testid="export-compare-csv-btn"
                  onClick={handleDownloadCompareCsv}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border border-white/35 text-white hover:bg-white hover:text-[#121212] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('导出 CSV', 'Export CSV')}</span>
                </button>
                <button
                  type="button"
                  aria-label="关闭对标矩阵"
                  onClick={() => setCompareOpen(false)}
                  className="p-1.5 text-white/80 hover:text-white border border-white/25 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {/* Editorial Verdict Banner */}
              <div className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] space-y-1.5">
                <p className="text-[11px] font-bold tracking-wider text-[#e3120b]">
                  {t('研究部一句话横评', 'EDITORIAL TAKEAWAY')}
                </p>
                <p className="text-sm text-[#121212] leading-relaxed">
                  {comparisonMatrix.editorialTakeawayZh}
                </p>
                {comparisonMatrix.sharedInvestors.length > 0 && (
                  <p className="text-xs text-[#0f6e6a] font-semibold">
                    {t('共同下注机构：', 'Shared Investors: ')}
                    {comparisonMatrix.sharedInvestors.join(' · ')}
                  </p>
                )}
              </div>

              {/* Matrix Table */}
              <div className="overflow-x-auto border-t-2 border-[#121212]">
                <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-[#121212] bg-[#f7f5f0]">
                      <th className="py-3 px-3 w-[135px] font-bold text-[#6f6f6f]">
                        {t('对比维度', 'Dimension')}
                      </th>
                      {comparisonMatrix.rows.map((row) => (
                        <th key={row.slug} className="py-3 px-3 align-top min-w-[190px]">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCompareOpen(false);
                                onOpenCompany(row.slug);
                              }}
                              className="text-left font-editorial text-base font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                            >
                              {row.displayName}
                            </button>
                            <button
                              type="button"
                              aria-label={`从对标移除 ${row.displayName}`}
                              onClick={() => handleToggleCompare(row.slug)}
                              className="text-[#888888] hover:text-[#e3120b] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="font-normal text-[11px] text-[#6f6f6f] mt-0.5">
                            {getCountryFlag(row.country)} {row.country} · {row.subSector}
                          </p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e4dfd4]">
                    <tr>
                      <td className="py-3 px-3 font-bold text-[#3f3f3f] bg-[#fcfbf8]">
                        {t('综合投研评分', 'Composite Score')}
                      </td>
                      {comparisonMatrix.rows.map((row) => (
                        <td key={row.slug} className="py-3 px-3 font-data tabular-nums">
                          <span className="text-lg font-bold text-[#e3120b]">
                            {row.compositeScore.toFixed(1)}
                          </span>
                          {row.isTopScore && (
                            <span className="ml-2 text-[10.5px] font-sans font-bold text-[#0f6e6a]">
                              · 评分领跑
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-bold text-[#3f3f3f] bg-[#fcfbf8]">
                        {t('轮次 / 披露融资', 'Round & Funding')}
                      </td>
                      {comparisonMatrix.rows.map((row) => (
                        <td key={row.slug} className="py-3 px-3 font-data tabular-nums">
                          <div className="font-bold text-[#121212]">
                            {row.roundLabel || t('未披露', 'Undisclosed')} · {row.fundingLabel}
                          </div>
                          {row.isTopFunding && (
                            <span className="text-[10.5px] font-sans font-bold text-[#0f6e6a]">
                              弹药最充足
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-bold text-[#3f3f3f] bg-[#fcfbf8]">
                        {t('商业模式拆解度', 'BM-DNA Coverage')}
                      </td>
                      {comparisonMatrix.rows.map((row) => (
                        <td key={row.slug} className="py-3 px-3 font-data tabular-nums">
                          <div className="font-bold text-[#121212]">{row.bmCoveragePct}%</div>
                          <div className="text-[11px] text-[#6f6f6f]">
                            {row.claimCount} 论断 · {row.signalCount} 信号
                            {row.isTopCoverage ? ' · 最完整' : ''}
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-bold text-[#3f3f3f] bg-[#fcfbf8]">
                        {t('核心投资机构', 'Backers')}
                      </td>
                      {comparisonMatrix.rows.map((row) => (
                        <td key={row.slug} className="py-3 px-3 text-[#222222] leading-relaxed">
                          {row.investors.length > 0
                            ? row.investors.map((inv, idx) => {
                                const shared = comparisonMatrix.sharedInvestors.includes(inv);
                                return (
                                  <React.Fragment key={inv}>
                                    {idx > 0 && <span className="text-[#999999]"> · </span>}
                                    <span className={shared ? 'font-bold text-[#0f6e6a] underline' : ''}>
                                      {inv}
                                    </span>
                                  </React.Fragment>
                                );
                              })
                            : '待核验'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-bold text-[#3f3f3f] bg-[#fcfbf8]">
                        {t('技术栈标签', 'Tech Stack')}
                      </td>
                      {comparisonMatrix.rows.map((row) => (
                        <td key={row.slug} className="py-3 px-3 font-data text-[#3f3f3f]">
                          {row.techStack.length > 0 ? row.techStack.join(' / ') : '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-3 font-bold text-[#3f3f3f] bg-[#fcfbf8]">
                        {t('一句话定位', 'Positioning')}
                      </td>
                      {comparisonMatrix.rows.map((row) => (
                        <td key={row.slug} className="py-3 px-3 text-[#333333] leading-relaxed">
                          {row.oneLiner}
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCompareOpen(false);
                                onOpenCompany(row.slug);
                              }}
                              className="text-xs font-bold text-[#e3120b] hover:underline cursor-pointer"
                            >
                              {t('进入完整拆解档案 →', 'Open full dossier →')}
                            </button>
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
