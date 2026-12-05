import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Building2, Compass, Landmark, Search, X } from 'lucide-react';
import { searchGlobalPalette } from '../lib/readerEnhancements';
import { useLocale } from '../lib/i18n';
import type { KnowledgeCompanyNode } from '../types/starace';

interface GlobalCommandPaletteProps {
  open: boolean;
  companies: KnowledgeCompanyNode[];
  isActiveMember: boolean;
  weeklySampleSlug?: string | null;
  onClose: () => void;
  onSelectCompany: (slug: string) => void;
  onSelectSubSector: (subSector: string, macroDomain?: string) => void;
  onSelectInvestor: (investor: string) => void;
}

type FlatItem =
  | { kind: 'company'; key: string; company: KnowledgeCompanyNode }
  | { kind: 'subSector'; key: string; subSector: string; macroDomain: string; companyCount: number; avgScore: number | null }
  | { kind: 'investor'; key: string; investor: string; companyCount: number };

export const GlobalCommandPalette: React.FC<GlobalCommandPaletteProps> = ({
  open,
  companies,
  isActiveMember,
  weeklySampleSlug,
  onClose,
  onSelectCompany,
  onSelectSubSector,
  onSelectInvestor,
}) => {
  const { t } = useLocale();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const result = useMemo(
    () => searchGlobalPalette(query, companies, { companies: 6, subSectors: 4, investors: 4 }),
    [query, companies],
  );

  const flatItems = useMemo<FlatItem[]>(() => {
    const list: FlatItem[] = [];
    for (const c of result.companies) {
      list.push({ kind: 'company', key: `co:${c.slug}`, company: c });
    }
    for (const ss of result.subSectors) {
      list.push({
        kind: 'subSector',
        key: `ss:${ss.subSector}`,
        subSector: ss.subSector,
        macroDomain: ss.macroDomain,
        companyCount: ss.companyCount,
        avgScore: ss.avgScore,
      });
    }
    for (const inv of result.investors) {
      list.push({
        kind: 'investor',
        key: `inv:${inv.investor}`,
        investor: inv.investor,
        companyCount: inv.companyCount,
      });
    }
    return list;
  }, [result]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeItem = (item: FlatItem) => {
    onClose();
    if (item.kind === 'company') {
      onSelectCompany(item.company.slug);
    } else if (item.kind === 'subSector') {
      onSelectSubSector(item.subSector, item.macroDomain);
    } else {
      onSelectInvestor(item.investor);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
        return;
      }
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setActiveIndex((prev) => (flatItems.length === 0 ? 0 : (prev + 1) % flatItems.length));
        return;
      }
      if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        setActiveIndex((prev) =>
          flatItems.length === 0 ? 0 : (prev - 1 + flatItems.length) % flatItems.length,
        );
        return;
      }
      if (ev.key === 'Enter' && flatItems[activeIndex]) {
        ev.preventDefault();
        executeItem(flatItems[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, flatItems, activeIndex]);

  if (!open) return null;

  let runningIdx = 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121212]/55 flex items-start justify-center pt-[10vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('全局快捷搜索', 'Global quick search')}
      data-testid="global-command-palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[680px] bg-white border-t-[3px] border-[#e3120b] border-x border-b border-[#121212] shadow-2xl overflow-hidden">
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#e5e2db]">
          <Search className="w-4 h-4 text-[#e3120b] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="global-palette-input"
            placeholder={t(
              '直达公司名、50 个细分赛道（如 脑机 / 推理云）或投资机构（如 Sequoia）…',
              'Jump to any company, 50 sub-sectors, or VC investor (e.g. Sequoia)…',
            )}
            className="w-full text-[15px] text-[#121212] placeholder:text-[#8a8a8a] bg-transparent outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t('关闭搜索面板', 'Close search')}
            className="p-1 text-[#666] hover:text-[#121212] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#efede7]">
          {flatItems.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[#666]">
              {t('未匹配到相关公司、细分赛道或投资机构，换个关键词试试。', 'No matching companies, sub-sectors, or investors.')}
            </div>
          ) : (
            <>
              {/* Companies Group */}
              {result.companies.length > 0 && (
                <div className="py-2">
                  <div className="px-4 py-1.5 flex items-center justify-between text-[11px] font-data uppercase tracking-wider text-[#6f6f6f]">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#e3120b]" aria-hidden="true" />
                      {t('公司档案直达', 'Companies')}
                    </span>
                    <span>
                      {isActiveMember
                        ? t(`共检索 ${companies.length.toLocaleString()} 家`, `${companies.length.toLocaleString()} indexed`)
                        : t('游客样板 + 公开精选', 'Guest sample + previews')}
                    </span>
                  </div>
                  {result.companies.map((c) => {
                    const idx = runningIdx++;
                    const active = idx === activeIndex;
                    const isSample = weeklySampleSlug === c.slug;
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        data-testid={`palette-company-${c.slug}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem({ kind: 'company', key: `co:${c.slug}`, company: c })}
                        className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          active ? 'bg-[#f7f5f0]' : 'bg-white hover:bg-[#faf8f4]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[14px] text-[#121212] truncate">
                              {c.name}
                            </span>
                            {isSample && !isActiveMember && (
                              <span className="text-[10px] font-data font-bold px-1.5 py-0.5 bg-[#0f6e6a] text-white shrink-0">
                                {t('本周免费全解', 'FREE SAMPLE')}
                              </span>
                            )}
                            <span className="text-[11px] font-data text-[#6f6f6f] truncate">
                              {c.subSector}
                            </span>
                          </div>
                          <p className="text-[12px] text-[#555] truncate mt-0.5">{c.oneLiner}</p>
                        </div>
                        <div className="shrink-0 flex items-center gap-2 font-data text-[11px] tabular-nums">
                          {c.avgScore !== null && (
                            <span className="font-bold text-[#121212]">{c.avgScore}分</span>
                          )}
                          <span className="text-[#6f6f6f]">{c.fundingRound}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#999]" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Sub-Sectors Group */}
              {result.subSectors.length > 0 && (
                <div className="py-2">
                  <div className="px-4 py-1.5 flex items-center gap-1.5 text-[11px] font-data uppercase tracking-wider text-[#6f6f6f]">
                    <Compass className="w-3.5 h-3.5 text-[#0f6e6a]" aria-hidden="true" />
                    {t('50 个原子细分赛道（点击筛选公司库）', 'Atomic Sub-Sectors (filter in Companies)')}
                  </div>
                  {result.subSectors.map((ss) => {
                    const idx = runningIdx++;
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={ss.subSector}
                        type="button"
                        data-testid={`palette-subsector-${ss.subSector}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() =>
                          executeItem({
                            kind: 'subSector',
                            key: `ss:${ss.subSector}`,
                            subSector: ss.subSector,
                            macroDomain: ss.macroDomain,
                            companyCount: ss.companyCount,
                            avgScore: ss.avgScore,
                          })
                        }
                        className={`w-full px-4 py-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          active ? 'bg-[#f7f5f0]' : 'bg-white hover:bg-[#faf8f4]'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-[13.5px] font-semibold text-[#121212]">
                            {ss.subSector}
                          </span>
                          <span className="ml-2 text-[11px] text-[#777]">{ss.macroDomain}</span>
                        </div>
                        <span className="shrink-0 font-data text-[11px] tabular-nums text-[#444]">
                          {ss.companyCount} {t('家', 'cos')}
                          {ss.avgScore !== null ? ` · 均分 ${ss.avgScore}` : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Investors Group */}
              {result.investors.length > 0 && (
                <div className="py-2">
                  <div className="px-4 py-1.5 flex items-center gap-1.5 text-[11px] font-data uppercase tracking-wider text-[#6f6f6f]">
                    <Landmark className="w-3.5 h-3.5 text-[#121212]" aria-hidden="true" />
                    {t('机构投资方（按机构筛选组合）', 'Institutional Investors')}
                  </div>
                  {result.investors.map((inv) => {
                    const idx = runningIdx++;
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={inv.investor}
                        type="button"
                        data-testid={`palette-investor-${inv.investor}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() =>
                          executeItem({
                            kind: 'investor',
                            key: `inv:${inv.investor}`,
                            investor: inv.investor,
                            companyCount: inv.companyCount,
                          })
                        }
                        className={`w-full px-4 py-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          active ? 'bg-[#f7f5f0]' : 'bg-white hover:bg-[#faf8f4]'
                        }`}
                      >
                        <span className="text-[13.5px] font-medium text-[#121212] truncate">
                          {inv.investor}
                        </span>
                        <span className="shrink-0 font-data text-[11px] tabular-nums text-[#666]">
                          {t(`参投 ${inv.companyCount} 家`, `${inv.companyCount} portfolio cos`)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="px-4 py-2 bg-[#f7f5f0] border-t border-[#e5e2db] flex items-center justify-between text-[11px] font-data text-[#666]">
          <div className="flex items-center gap-3">
            <span>↑↓ {t('选择', 'Navigate')}</span>
            <span>Enter {t('直达', 'Open')}</span>
            <span>Esc {t('关闭', 'Close')}</span>
          </div>
          <span>⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
};
