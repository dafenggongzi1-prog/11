import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, Sparkles } from 'lucide-react';
import { computeCompositeScore } from '../lib/companyMetrics';
import {
  buildSmartCollections,
  type SmartCollectionFilterPreset,
} from '../lib/readerEnhancements';
import type { KnowledgeCompanyNode, SignalRecord } from '../types/starace';

interface ReaderDiscoverViewProps {
  meta: {
    totalCompanies: number;
    totalClaims: number;
    totalSignals: number;
    avgBmCoveragePct: number;
  };
  domains: Array<{
    id: string;
    name: string;
    description: string;
    companyCount: number;
  }>;
  companies: KnowledgeCompanyNode[];
  recentSignals: SignalRecord[];
  initialDomain?: string;
  onOpenCompany: (slug: string) => void;
  onJumpToCompaniesPreset?: (preset: SmartCollectionFilterPreset) => void;
}

const SIGNAL_GEM_MAP: Record<string, { color: string; label: string }> = {
  FUNDING: { color: '#d43a2f', label: '融资进展' },
  PRICING_CHANGE: { color: '#d9a514', label: '定价变更' },
  PRODUCT_LAUNCH: { color: '#2f6fb4', label: '产品发布' },
  PARTNERSHIP: { color: '#2e9e5b', label: '生态合作' },
  HIRING: { color: '#7d4fc0', label: '核心招聘' },
  GENERAL: { color: '#eef2fb', label: '行业动态' },
};



export const ReaderDiscoverView: React.FC<ReaderDiscoverViewProps> = ({
  meta,
  domains,
  companies,
  recentSignals,
  initialDomain,
  onOpenCompany,
  onJumpToCompaniesPreset,
}) => {
  const [selectedDomain, setSelectedDomain] = useState<string>(initialDomain || 'ALL');
  const [search, setSearch] = useState('');
  const [sigPage, setSigPage] = useState(0);

  const smartCollections = useMemo(() => buildSmartCollections(companies), [companies]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies
      .filter((c) => selectedDomain === 'ALL' || c.macroDomain === selectedDomain)
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q) ||
          c.subSector.toLowerCase().includes(q) ||
          c.oneLiner.toLowerCase().includes(q),
      )
      .sort((a, b) => computeCompositeScore(b) - computeCompositeScore(a) || b.claimCount - a.claimCount);
  }, [companies, selectedDomain, search]);

  // Group top companies by macro domain
  const groupedByDomain = useMemo(() => {
    const groups = new Map<string, KnowledgeCompanyNode[]>();
    for (const c of filteredCompanies) {
      const list = groups.get(c.macroDomain) || [];
      list.push(c);
      groups.set(c.macroDomain, list);
    }
    return Array.from(groups.entries());
  }, [filteredCompanies]);

  const PAGE_SIZE = 5;
  const totalSigPages = Math.max(1, Math.ceil(recentSignals.length / PAGE_SIZE));
  const pagedSignals = recentSignals.slice(sigPage * PAGE_SIZE, (sigPage + 1) * PAGE_SIZE);

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-12 space-y-8">
      <div>
        <hr className="rule-red" />
        <h1 className="font-editorial text-[34px] sm:text-[42px] font-bold leading-tight text-[#121212]">
          发现正在冒头的赛道与信号
        </h1>
        <p className="font-editorial text-[17px] text-[#3f3f3f] mt-2 max-w-[720px]">
          按机构视角专题切面、8 大宏观知识域与 50 个原子细分赛道浏览高信号标的；每一条动态均对应可核验公开来源。
        </p>
      </div>

      {/* Economist Stats Strip (PR #11 .stats) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-b border-t-[#121212] border-b-[#dcd8cf]">
        <div className="py-4 px-4 sm:px-5 border-b lg:border-b-0 border-r border-[#dcd8cf]">
          <p className="font-editorial text-[32px] font-bold leading-none text-[#121212] font-data">
            {meta.totalCompanies}
          </p>
          <p className="text-[13px] text-[#6f6f6f] mt-1.5">已收录拆解公司</p>
        </div>
        <div className="py-4 px-4 sm:px-5 border-b lg:border-b-0 lg:border-r border-[#dcd8cf]">
          <p className="font-editorial text-[32px] font-bold leading-none text-[#121212] font-data">
            {meta.totalClaims.toLocaleString()}
          </p>
          <p className="text-[13px] text-[#6f6f6f] mt-1.5">逐字核验论断</p>
        </div>
        <div className="py-4 px-4 sm:px-5 border-r border-[#dcd8cf]">
          <p className="font-editorial text-[32px] font-bold leading-none text-[#121212] font-data">
            {meta.totalSignals}
            <span className="text-[#e3120b] text-[20px] ml-1">条</span>
          </p>
          <p className="text-[13px] text-[#6f6f6f] mt-1.5">公开动态信号</p>
        </div>
        <div className="py-4 px-4 sm:px-5">
          <p className="font-editorial text-[32px] font-bold leading-none text-[#121212] font-data">
            {meta.avgBmCoveragePct}
            <span className="text-[#e3120b] text-[20px]">%</span>
          </p>
          <p className="text-[13px] text-[#6f6f6f] mt-1.5">BM-DNA 平均覆盖率</p>
        </div>
      </div>

      {/* Institutional Smart Collections (Transparent Rule-Based Curated Intelligence) */}
      <section data-testid="discover-smart-collections" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#121212] pb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#e3120b]" aria-hidden="true" />
            <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
              编辑部机构视角专题切面
            </h2>
          </div>
          <span className="text-[12px] font-data text-[#6f6f6f]">
            透明数据规则实时聚合 · 非黑盒推荐
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {smartCollections.map((col) => (
            <div
              key={col.id}
              data-testid={`smart-collection-${col.id}`}
              className="bg-[#faf9f6] border border-[#dcd8cf] border-t-[3px] border-t-[#121212] hover:border-t-[#e3120b] p-4 flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-editorial text-[18px] font-bold text-[#121212]">
                      {col.titleZh}
                    </h3>
                    <p className="text-[11px] font-data text-[#0f6e6a] mt-0.5">{col.ruleBadgeZh}</p>
                  </div>
                  <div className="text-right shrink-0 font-data tabular-nums">
                    <div className="text-[18px] font-bold text-[#121212] leading-none">
                      {col.totalCount}
                      <span className="text-[11px] font-normal text-[#666] ml-0.5">家</span>
                    </div>
                    {col.avgScore !== null && (
                      <div className="text-[10.5px] text-[#e3120b] font-semibold mt-0.5">
                        均分 {col.avgScore}
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-[12.5px] text-[#444] leading-relaxed">{col.subtitleZh}</p>

                <div className="divide-y divide-[#e6e2d8] border-t border-[#e6e2d8] pt-1">
                  {col.topCompanies.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => onOpenCompany(c.slug)}
                      className="w-full py-1.5 flex items-center justify-between gap-2 text-left hover:text-[#e3120b] transition-colors cursor-pointer"
                    >
                      <span className="text-[13px] font-semibold text-[#121212] truncate">
                        {c.name}
                        <span className="ml-1.5 text-[11px] font-normal text-[#6f6f6f]">
                          {c.subSector}
                        </span>
                      </span>
                      <span className="shrink-0 font-data text-[11.5px] tabular-nums text-[#333]">
                        {c.fundingRound} · <strong>{computeCompositeScore(c)}分</strong>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {onJumpToCompaniesPreset && (
                <div className="pt-2 border-t border-[#e6e2d8] flex justify-end">
                  <button
                    type="button"
                    data-testid={`smart-collection-drill-${col.id}`}
                    onClick={() => onJumpToCompaniesPreset(col.filterPreset)}
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                  >
                    <span>在公司库筛选全部 {col.totalCount} 家</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Search Bar & Domain Filter Chips */}
      <div className="space-y-3.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#6f6f6f] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索公司、细分赛道或核心能力，如「Cursor」「推理云」「向量数据库」…"
              aria-label="搜索公司或赛道"
              className="w-full pl-10 pr-4 py-2.5 text-[15px] bg-white border border-[#121212] rounded-[3px] focus:outline-2 focus:outline-[#e3120b]"
            />
          </div>
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="px-4 py-2 text-sm font-semibold border border-[#121212] rounded-[3px] hover:border-[#e3120b] hover:text-[#e3120b] cursor-pointer"
            >
              清空
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="赛道筛选">
          <button
            type="button"
            aria-pressed={selectedDomain === 'ALL'}
            onClick={() => setSelectedDomain('ALL')}
            className={`px-4 py-1.5 text-[13.5px] rounded-full border transition-colors cursor-pointer ${
              selectedDomain === 'ALL'
                ? 'bg-[#e3120b] border-[#e3120b] text-white font-semibold'
                : 'bg-[#f1efe9] border-[#dcd8cf] text-[#3f3f3f] hover:border-[#6f6f6f]'
            }`}
          >
            全部赛道 ({companies.length})
          </button>
          {domains.map((dom) => {
            const active = selectedDomain === dom.name;
            return (
              <button
                key={dom.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedDomain(dom.name)}
                className={`px-4 py-1.5 text-[13.5px] rounded-full border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e3120b] border-[#e3120b] text-white font-semibold'
                    : 'bg-[#f1efe9] border-[#dcd8cf] text-[#3f3f3f] hover:border-[#6f6f6f]'
                }`}
              >
                {dom.name} ({dom.companyCount})
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Track Sections with 3px Top-Border Economist Cards */}
      {groupedByDomain.length === 0 ? (
        <div className="border border-dashed border-[#dcd8cf] p-10 text-center text-[#6f6f6f] text-sm rounded-[4px]">
          没有匹配的公司，换个关键词或切换赛道试试。
        </div>
      ) : (
        <div className="space-y-9">
          {groupedByDomain.map(([domainName, list]) => {
            const shown = selectedDomain === 'ALL' ? list.slice(0, 6) : list;
            return (
              <section key={domainName}>
                <div className="flex items-baseline justify-between gap-4 border-b border-[#dcd8cf] pb-2 mb-4">
                  <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
                    {domainName}
                  </h2>
                  <div className="flex items-center gap-3 text-[13px] text-[#6f6f6f]">
                    <span>共 {list.length} 家</span>
                    {selectedDomain === 'ALL' && list.length > 6 && (
                      <button
                        type="button"
                        onClick={() => setSelectedDomain(domainName)}
                        className="text-[#e3120b] font-semibold hover:underline cursor-pointer"
                      >
                        查看全部 →
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {shown.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => onOpenCompany(c.slug)}
                      className="text-left bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#121212] hover:border-t-[#e3120b] p-4 rounded-[2px] shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex flex-col justify-between transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-editorial text-[20px] font-bold text-[#121212]">
                            {c.name}
                          </span>
                          <span className="text-[11.5px] text-[#6f6f6f] truncate max-w-[130px]">
                            {c.subSector}
                          </span>
                        </div>
                        <p className="text-[13.5px] text-[#3f3f3f] leading-relaxed mt-2 line-clamp-2">
                          {c.oneLiner}
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-[#dcd8cf] pt-2.5 mt-3.5 text-[12.5px] text-[#6f6f6f]">
                        <span className="font-data">
                          {c.claimCount} 论断 · BM {c.bmCoveragePct}%
                        </span>
                        <span className="font-editorial text-[17px] font-bold text-[#e3120b] font-data">
                          {computeCompositeScore(c)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Gem Diamond Signal Stream Panel (PR #11 .signals) */}
      <section className="pt-4">
        <div className="flex items-baseline justify-between gap-4 flex-wrap mb-3">
          <h2 className="font-editorial text-[24px] font-bold text-[#121212]">
            已确认与最新追踪信号
          </h2>
          <p className="text-[13.5px] text-[#6f6f6f]">
            覆盖定价页变更、发版公告与融资动态 · 每条均附原文链接
          </p>
        </div>

        <div className="bg-[#f7f5f0] border border-[#dcd8cf] px-5 py-4 rounded-[2px]">
          <div className="divide-y divide-[#dcd8cf]">
            {pagedSignals.map((sig) => {
              const gem = SIGNAL_GEM_MAP[sig.signalType] || SIGNAL_GEM_MAP.GENERAL;
              return (
                <div key={sig.id} className="py-3 flex items-start gap-3.5">
                  <span
                    className="gem-diamond mt-1.5"
                    style={{
                      backgroundColor: gem.color,
                      border: sig.signalType === 'GENERAL' ? '1px solid #b9c6de' : undefined,
                    }}
                    aria-hidden="true"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onOpenCompany(sig.companySlug)}
                        className="font-editorial text-[16px] font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                      >
                        {sig.companyName}
                      </button>
                      <span className="text-[12px] text-[#6f6f6f]">{gem.label}</span>
                      <span className="text-[12px] text-[#6f6f6f] font-data">
                        {sig.detectedAt.slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-[14px] text-[#3f3f3f] leading-relaxed mt-0.5 line-clamp-2">
                      {sig.summary}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-[12px] text-[#6f6f6f]">
                      <span className="font-data">{sig.sourceClass}</span>
                      {sig.sourceUrl && (
                        <a
                          href={sig.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#0f6e6a] hover:underline"
                        >
                          查看原始来源 ↗
                        </a>
                      )}
                    </div>
                  </div>
                  <span className="font-editorial font-bold text-[15px] text-[#e3120b] whitespace-nowrap font-data">
                    {sig.reviewStatus === 'CONFIRMED' ? '已核验' : '待审'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Gem Legend + Pagination Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 mt-2 border-t border-[#dcd8cf]">
            <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#6f6f6f]">
              {Object.entries(SIGNAL_GEM_MAP).map(([key, item]) => (
                <span key={key} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rotate-45 inline-block rounded-[1px]"
                    style={{
                      backgroundColor: item.color,
                      border: key === 'GENERAL' ? '1px solid #b9c6de' : undefined,
                    }}
                  />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={sigPage === 0}
                onClick={() => setSigPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1 text-xs font-semibold bg-white border border-[#dcd8cf] hover:border-[#121212] disabled:opacity-40 cursor-pointer"
              >
                ← 上一页
              </button>
              <span className="text-xs font-data text-[#6f6f6f] px-1">
                {sigPage + 1} / {totalSigPages}
              </span>
              <button
                type="button"
                disabled={sigPage >= totalSigPages - 1}
                onClick={() => setSigPage((p) => Math.min(totalSigPages - 1, p + 1))}
                className="px-3 py-1 text-xs font-semibold bg-white border border-[#dcd8cf] hover:border-[#121212] disabled:opacity-40 cursor-pointer"
              >
                下一页 →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
