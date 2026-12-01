import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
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
import type { AiCategory, KnowledgeCompanyNode, VerificationTier } from '../types/starace';

interface ReaderCompaniesViewProps {
  domains: Array<{ id: string; name: string; companyCount: number }>;
  companies: KnowledgeCompanyNode[];
  followedSlugs: Set<string>;
  initialDomain?: string;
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
  onToggleFollow,
  onOpenCompany,
}) => {
  const { locale, t } = useLocale();
  const [selectedDomain, setSelectedDomain] = useState<string>(initialDomain || 'ALL');
  const [subSectorFilter, setSubSectorFilter] = useState<string>('ALL');
  const [onlyFollowed, setOnlyFollowed] = useState(false);
  const [only2026, setOnly2026] = useState(false);
  const [onlyPreSeriesC, setOnlyPreSeriesC] = useState(false);
  const [aiCategoryFilter, setAiCategoryFilter] = useState<'ALL' | AiCategory>('ALL');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [roundFilter, setRoundFilter] = useState<RoundFilter>('ALL');
  const [vcFilter, setVcFilter] = useState<string>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | VerificationTier>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('score');
  const [currentPage, setCurrentPage] = useState<number>(1);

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
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                '按公司名、国家代码、轮次、赛道或业务关键字筛选…',
                'Filter by company, country, round, sector, or keyword…',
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
      </div>

      {/* Economist Editorial Multi-Column Table (Clean: No Evidence Coverage / Comparables Count) */}
      <div className="border-t-2 border-[#121212]">
        <div className="hidden md:grid grid-cols-[minmax(260px,2.2fr)_78px_minmax(150px,1fr)_minmax(130px,0.95fr)_90px_32px] gap-3 px-2.5 py-2.5 text-[12px] font-bold tracking-wider text-[#6f6f6f] border-b border-[#dcd8cf]">
          <div>{t('公司与业务定位', 'Company & Positioning')}</div>
          <div className="text-center">{t('评分', 'Score')}</div>
          <div>{t('细分赛道 / 形态', 'Sector & Type')}</div>
          <div>{t('国家 / 轮次', 'Country & Round')}</div>
          <div className="text-center">{t('关注', 'Follow')}</div>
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
              const isDraft = c.verificationTier === 'UNVERIFIED_DRAFT';
              const aiCat = c.aiCategory || 'AI_SOFTWARE';
              const displayName = formatCompanyDisplayName(c.name, c.country, c.slug);
              const countryCode = (c.country || 'US').toUpperCase();
              const cleanRound = formatCleanRound(c.fundingRound, locale);
              const investors = (c.investors || []).filter((x) => x && x !== '待核验投资方');

              return (
                <div
                  key={c.slug}
                  className="grid grid-cols-1 md:grid-cols-[minmax(260px,2.2fr)_78px_minmax(150px,1fr)_minmax(130px,0.95fr)_90px_32px] gap-2.5 md:gap-3 items-center px-2.5 py-3.5 bg-white hover:bg-[#f7f5f0] transition-colors"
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

                  {/* Follow toggle */}
                  <div className="md:text-center">
                    <button
                      type="button"
                      onClick={() => onToggleFollow(c.slug)}
                      className={`px-3 py-1 text-[12px] font-semibold rounded-full border transition-colors cursor-pointer ${
                        followed
                          ? 'bg-[#e3120b] border-[#e3120b] text-white'
                          : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                      }`}
                    >
                      {followed ? t('已关注', 'Following') : t('+ 关注', '+ Follow')}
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
    </div>
  );
};
