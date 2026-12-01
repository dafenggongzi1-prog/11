import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  GripVertical,
  RotateCcw,
  Search,
  Undo2,
} from 'lucide-react';
import type {
  KnowledgeDomainNode,
  KnowledgeSubSectorNode,
  KnowledgeTreePayload,
} from '../types/starace';
import { MACRO_DOMAINS, SUB_SECTOR_BY_NAME } from '../lib/vcTaxonomy';
import {
  formatMacroDomainLabel,
  formatSubSectorLabel as localizeSubSectorLabel,
  useLocale,
} from '../lib/i18n';

interface AdminTaxonomyTreeExplorerProps {
  tree: KnowledgeTreePayload;
  reparenting: boolean;
  onReparentSubSector: (
    subSector: string,
    targetMacroDomain: string
  ) => Promise<{ ok: boolean; movedCompanies?: number; error?: string }>;
  onResetReparenting: () => Promise<void>;
  onOpenCompany: (slug: string) => void;
  onStartRagResearch: (query: string, companySlug?: string, macroDomain?: string) => void;
}

type DensityFilter = 'ALL' | 'SPARSE' | 'BALANCED' | 'DENSE' | 'REPARENTED';

type DensityTier = 'SPARSE' | 'BALANCED' | 'DENSE';

function getDensityTier(count: number): DensityTier {
  if (count < 15) return 'SPARSE';
  if (count > 150) return 'DENSE';
  return 'BALANCED';
}

function getDensityMeta(tier: DensityTier, locale: 'zh' | 'en') {
  if (tier === 'SPARSE') {
    return {
      label: locale === 'en' ? 'Sparse (<15)' : '稀疏 (<15)',
      barColor: '#b45309',
      textColor: 'text-[#b45309]',
      note:
        locale === 'en'
          ? 'Low sample leaf — candidate for targeted VC sourcing or merging into an adjacent track.'
          : '样本偏稀疏，适合作为定向采集补全目标，或拖拽合并至相邻一级赛道。',
    };
  }
  if (tier === 'DENSE') {
    return {
      label: locale === 'en' ? 'Dense (>150)' : '高密 (>150)',
      barColor: '#e3120b',
      textColor: 'text-[#e3120b]',
      note:
        locale === 'en'
          ? 'High-density cluster — strong thesis coverage; monitor for future vertical sub-splitting.'
          : '高密度核心赛道，标的沉淀充分，可作为主航道重点追踪或评估进一步细拆。',
    };
  }
  return {
    label: locale === 'en' ? 'Balanced' : '均衡',
    barColor: '#0f6e6a',
    textColor: 'text-[#0f6e6a]',
    note:
      locale === 'en'
        ? 'Optimal institutional density (15–150 companies) for peer benchmarking and cohort analysis.'
        : '处于机构投研理想密度区间（15–150 家），适合做同赛道横向对标与估值分位分析。',
  };
}

function makeTestIdSlug(value: string): string {
  const known = Object.prototype.hasOwnProperty.call(SUB_SECTOR_BY_NAME, value)
    ? SUB_SECTOR_BY_NAME[value]
    : undefined;
  if (known) return known.id;
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const AdminTaxonomyTreeExplorer: React.FC<AdminTaxonomyTreeExplorerProps> = ({
  tree,
  reparenting,
  onReparentSubSector,
  onResetReparenting,
  onOpenCompany,
  onStartRagResearch,
}) => {
  const { locale, t } = useLocale();
  const formatDomainLabel = (name: string) => formatMacroDomainLabel(name, locale);
  const formatSubSectorLabel = (name: string) => localizeSubSectorLabel(name, locale);

  const [densityFilter, setDensityFilter] = useState<DensityFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedDomains, setCollapsedDomains] = useState<Record<string, boolean>>({});
  const [selectedLeafName, setSelectedLeafName] = useState<string>('');
  const [moveTargetDomain, setMoveTargetDomain] = useState<string>('');

  // Drag & Drop state
  const [draggingLeaf, setDraggingLeaf] = useState<{
    subSector: string;
    sourceDomain: string;
    companyCount: number;
  } | null>(null);
  const [dropHoverDomain, setDropHoverDomain] = useState<string | null>(null);

  // Action feedback & undo state
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
    undo?: { subSector: string; previousDomain: string };
  } | null>(null);

  // Merge all 8 canonical MACRO_DOMAINS with live tree domains so empty domains remain valid drop targets
  const domainBranches = useMemo(() => {
    const byName = new Map<string, KnowledgeDomainNode>();
    for (const dom of tree.domains) {
      byName.set(dom.name, dom);
    }
    return MACRO_DOMAINS.map((spec, idx) => {
      const live = byName.get(spec.name);
      return {
        indexLabel: String(idx + 1).padStart(2, '0'),
        spec,
        companyCount: live?.companyCount ?? 0,
        claimCount: live?.claimCount ?? 0,
        signalCount: live?.signalCount ?? 0,
        avgBmCoveragePct: live?.avgBmCoveragePct ?? 0,
        subSectors: live?.subSectors ?? [],
      };
    });
  }, [tree.domains]);

  // Flat list of all leaf nodes for audit stats & lookup
  const allLeaves = useMemo(() => {
    const list: Array<{
      leaf: KnowledgeSubSectorNode;
      domainId: string;
      domainColor: string;
    }> = [];
    for (const branch of domainBranches) {
      for (const leaf of branch.subSectors) {
        list.push({
          leaf,
          domainId: branch.spec.id,
          domainColor: branch.spec.color,
        });
      }
    }
    return list;
  }, [domainBranches]);

  const densityStats = useMemo(() => {
    const counts = allLeaves.map((item) => item.leaf.companies.length).sort((a, b) => a - b);
    const sparse = counts.filter((c) => c < 15).length;
    const balanced = counts.filter((c) => c >= 15 && c <= 150).length;
    const dense = counts.filter((c) => c > 150).length;
    const maxLeafCount = counts[counts.length - 1] ?? 1;
    const minLeafCount = counts[0] ?? 0;
    const medianLeafCount =
      counts.length === 0
        ? 0
        : counts.length % 2 === 1
          ? counts[Math.floor(counts.length / 2)]
          : Math.round((counts[counts.length / 2 - 1] + counts[counts.length / 2]) / 2);
    return {
      totalLeaves: counts.length,
      sparse,
      balanced,
      dense,
      maxLeafCount,
      minLeafCount,
      medianLeafCount,
    };
  }, [allLeaves]);

  const overrideEntries = useMemo(
    () => Object.entries(tree.subSectorParentOverrides ?? {}),
    [tree.subSectorParentOverrides]
  );

  // Default selected leaf
  useEffect(() => {
    if (allLeaves.length === 0) return;
    const stillExists = allLeaves.some((item) => item.leaf.name === selectedLeafName);
    if (!stillExists) {
      setSelectedLeafName(allLeaves[0].leaf.name);
    }
  }, [allLeaves, selectedLeafName]);

  const selectedLeafEntry = useMemo(
    () => allLeaves.find((item) => item.leaf.name === selectedLeafName) ?? allLeaves[0] ?? null,
    [allLeaves, selectedLeafName]
  );

  useEffect(() => {
    if (selectedLeafEntry) {
      setMoveTargetDomain(selectedLeafEntry.leaf.macroDomain);
    }
  }, [selectedLeafEntry]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesFilter = (leaf: KnowledgeSubSectorNode) => {
    const tier = getDensityTier(leaf.companies.length);
    if (densityFilter === 'SPARSE' && tier !== 'SPARSE') return false;
    if (densityFilter === 'BALANCED' && tier !== 'BALANCED') return false;
    if (densityFilter === 'DENSE' && tier !== 'DENSE') return false;
    if (densityFilter === 'REPARENTED' && !leaf.isReparented) return false;
    if (normalizedQuery) {
      const enName = formatSubSectorLabel(leaf.name).toLowerCase();
      const zhName = leaf.name.toLowerCase();
      const domName = leaf.macroDomain.toLowerCase();
      if (
        !zhName.includes(normalizedQuery) &&
        !enName.includes(normalizedQuery) &&
        !domName.includes(normalizedQuery)
      ) {
        return false;
      }
    }
    return true;
  };

  const executeReparent = async (
    subSector: string,
    sourceDomain: string,
    targetMacroDomain: string
  ) => {
    if (!subSector || !targetMacroDomain || sourceDomain === targetMacroDomain || reparenting) {
      return;
    }
    setFeedback(null);
    const result = await onReparentSubSector(subSector, targetMacroDomain);
    if (result.ok) {
      setSelectedLeafName(subSector);
      setFeedback({
        kind: 'success',
        message: t(
          `已将「${subSector}」（${(result.movedCompanies ?? 0).toLocaleString()} 家企业）重归类至「${targetMacroDomain}」，分类树与趋势视图已实时同步。`,
          `Re-parented "${formatSubSectorLabel(subSector)}" (${(result.movedCompanies ?? 0).toLocaleString()} companies) under "${formatDomainLabel(targetMacroDomain)}". Tree & Trends updated.`
        ),
        undo: { subSector, previousDomain: sourceDomain },
      });
    } else {
      setFeedback({
        kind: 'error',
        message:
          result.error ||
          t('移动细分赛道失败，请稍后重试。', 'Failed to re-parent sub-sector. Please retry.'),
      });
    }
  };

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    leaf: KnowledgeSubSectorNode
  ) => {
    const payload = {
      subSector: leaf.name,
      sourceDomain: leaf.macroDomain,
      companyCount: leaf.companies.length,
    };
    setDraggingLeaf(payload);
    setSelectedLeafName(leaf.name);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/x-starace-subsector', JSON.stringify(payload));
    e.dataTransfer.setData('text/plain', leaf.name);
  };

  const handleDragOverBranch = (e: React.DragEvent<HTMLElement>, targetDomainName: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropHoverDomain !== targetDomainName) {
      setDropHoverDomain(targetDomainName);
    }
  };

  const handleDropOnBranch = (e: React.DragEvent<HTMLElement>, targetDomainName: string) => {
    e.preventDefault();
    setDropHoverDomain(null);

    let payload = draggingLeaf;
    if (!payload) {
      const rawJson = e.dataTransfer.getData('application/x-starace-subsector');
      if (rawJson) {
        try {
          payload = JSON.parse(rawJson);
        } catch {
          payload = null;
        }
      }
      if (!payload) {
        const plainSub = e.dataTransfer.getData('text/plain').trim();
        const found = allLeaves.find((item) => item.leaf.name === plainSub);
        if (found) {
          payload = {
            subSector: found.leaf.name,
            sourceDomain: found.leaf.macroDomain,
            companyCount: found.leaf.companies.length,
          };
        }
      }
    }
    setDraggingLeaf(null);

    if (payload && payload.sourceDomain !== targetDomainName) {
      void executeReparent(payload.subSector, payload.sourceDomain, targetDomainName);
    }
  };

  const handleDragEnd = () => {
    setDraggingLeaf(null);
    setDropHoverDomain(null);
  };

  const handleResetAll = async () => {
    setFeedback(null);
    await onResetReparenting();
    setFeedback({
      kind: 'success',
      message: t(
        '已恢复机构 VC 标准 8 × 31 默认行业分类树结构。',
        'Restored default institutional VC 8 × 31 industry taxonomy.'
      ),
    });
  };

  const toggleCollapseDomain = (domainId: string) => {
    setCollapsedDomains((prev) => ({ ...prev, [domainId]: !prev[domainId] }));
  };

  return (
    <div className="space-y-6" data-testid="visual-taxonomy-tree-explorer">
      {/* Top Root Node & Density Verification KPI Strip */}
      <section className="bg-white border border-[#121212]">
        <div className="bg-[#121212] text-white px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 text-[11px] font-semibold tracking-wider uppercase text-[#fca5a5]">
              <span>ROOT NODE · TAXONOMY TOPOLOGY</span>
              <span className="text-[#737373]">/</span>
              <span className="text-[#d4d4d4]">
                {t('支持拖拽重归类与叶节点密度校验', 'DRAG-AND-DROP RE-PARENTING & LEAF DENSITY AUDIT')}
              </span>
            </div>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-white">
              {t(
                '全球 VC 科技产业分类总树（8 一级行业 × 31 细分赛道）',
                'Institutional VC Taxonomy Tree (8 Macro Domains × 31 Sub-Sectors)'
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <div className="text-right">
              <div className="text-[11px] text-[#a3a3a3]">{t('覆盖企业总数', 'Total Companies')}</div>
              <div className="font-data tabular-nums text-xl font-bold text-white">
                {tree.totalCompanies.toLocaleString()}
              </div>
            </div>
            <div className="h-7 w-px bg-white/20" />
            <div className="text-right">
              <div className="text-[11px] text-[#a3a3a3]">{t('细分叶节点', 'Leaf Nodes')}</div>
              <div className="font-data tabular-nums text-xl font-bold text-white">
                {densityStats.totalLeaves}
              </div>
            </div>
            <div className="h-7 w-px bg-white/20" />
            <div className="text-right">
              <div className="text-[11px] text-[#a3a3a3]">{t('中位叶密度', 'Median / Leaf')}</div>
              <div className="font-data tabular-nums text-xl font-bold text-[#6ee7b7]">
                {densityStats.medianLeafCount.toLocaleString()}
              </div>
            </div>
            {overrideEntries.length > 0 && (
              <>
                <div className="h-7 w-px bg-white/20" />
                <button
                  type="button"
                  disabled={reparenting}
                  onClick={() => void handleResetAll()}
                  data-testid="taxonomy-reset-btn"
                  className="px-3 py-1.5 text-xs font-semibold border border-white/40 text-white hover:bg-[#e3120b] hover:border-[#e3120b] disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t(
                    `恢复默认分类 (${overrideEntries.length})`,
                    `Reset Default (${overrideEntries.length})`
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Leaf Density Audit Distribution Bar & Filter Toolbar */}
        <div className="px-5 py-3.5 bg-[#faf9f6] border-t border-[#e5e2dc] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#555555] mr-1">
              {t('叶密度筛选：', 'Density Audit:')}
            </span>
            {(
              [
                {
                  id: 'ALL' as const,
                  label: t(`全部 (${densityStats.totalLeaves})`, `All (${densityStats.totalLeaves})`),
                },
                {
                  id: 'SPARSE' as const,
                  label: t(`稀疏 <15 (${densityStats.sparse})`, `Sparse <15 (${densityStats.sparse})`),
                },
                {
                  id: 'BALANCED' as const,
                  label: t(
                    `均衡 15–150 (${densityStats.balanced})`,
                    `Balanced 15–150 (${densityStats.balanced})`
                  ),
                },
                {
                  id: 'DENSE' as const,
                  label: t(`高密 >150 (${densityStats.dense})`, `Dense >150 (${densityStats.dense})`),
                },
                ...(overrideEntries.length > 0
                  ? [
                      {
                        id: 'REPARENTED' as const,
                        label: t(
                          `已重归类 (${overrideEntries.length})`,
                          `Re-parented (${overrideEntries.length})`
                        ),
                      },
                    ]
                  : []),
              ] as Array<{ id: DensityFilter; label: string }>
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setDensityFilter(btn.id)}
                className={`px-2.5 py-1 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  densityFilter === btn.id
                    ? 'bg-[#121212] text-white border-[#121212]'
                    : 'bg-white text-[#444444] border-[#d8d5ce] hover:border-[#121212]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#777777] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('定位细分赛道叶节点...', 'Filter sub-sector leaves...')}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#d8d5ce] focus:border-[#121212] focus:outline-none"
              />
            </div>
            <div className="hidden xl:flex items-center gap-3 text-[11px] text-[#666666] whitespace-nowrap">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-1.5 bg-[#b45309]" />
                {t('稀疏', 'Sparse')}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-1.5 bg-[#0f6e6a]" />
                {t('均衡', 'Balanced')}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-1.5 bg-[#e3120b]" />
                {t('高密', 'Dense')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Action Confirmation / Undo Strip */}
      {feedback && (
        <div
          data-testid="taxonomy-feedback-banner"
          className={`px-4 py-3 border flex flex-wrap items-center justify-between gap-3 text-xs ${
            feedback.kind === 'success'
              ? 'bg-[#f2f9f8] border-[#0f6e6a] text-[#121212]'
              : 'bg-[#fff5f5] border-[#e3120b] text-[#991b1b]'
          }`}
        >
          <span className="font-medium">{feedback.message}</span>
          <div className="flex items-center gap-2 shrink-0">
            {feedback.undo && (
              <button
                type="button"
                disabled={reparenting}
                onClick={() => {
                  const u = feedback.undo!;
                  const currentLeaf = allLeaves.find((item) => item.leaf.name === u.subSector);
                  if (currentLeaf) {
                    void executeReparent(u.subSector, currentLeaf.leaf.macroDomain, u.previousDomain);
                  }
                }}
                data-testid="taxonomy-undo-btn"
                className="px-2.5 py-1 text-xs font-semibold border border-[#121212] bg-white text-[#121212] hover:bg-[#121212] hover:text-white transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
                {t('撤销本次移动', 'Undo Move')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="px-2 py-1 text-[11px] text-[#666666] hover:text-[#121212] cursor-pointer"
            >
              {t('关闭', 'Dismiss')}
            </button>
          </div>
        </div>
      )}

      {/* Structural Tree Trunk Connector (Desktop Visual Hierarchy) */}
      <div className="hidden xl:flex flex-col items-center -my-3 pointer-events-none" aria-hidden="true">
        <div className="w-px h-4 bg-[#121212]" />
        <div className="w-[66%] h-px bg-[#121212]/40" />
      </div>

      {/* Main Split: 8-Col Visual Branch Canvas + 4-Col Sticky Leaf Density & Reparent Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left/Main Visual Taxonomy Tree Canvas */}
        <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {domainBranches.map((branch) => {
            const isDropTarget =
              dropHoverDomain === branch.spec.name &&
              (!draggingLeaf || draggingLeaf.sourceDomain !== branch.spec.name);
            const isSourceBranch = draggingLeaf?.sourceDomain === branch.spec.name;
            const isCollapsed = Boolean(collapsedDomains[branch.spec.id]);
            const visibleLeaves = branch.subSectors.filter(matchesFilter);
            const domainSharePct =
              tree.totalCompanies > 0
                ? ((branch.companyCount / tree.totalCompanies) * 100).toFixed(1)
                : '0.0';

            return (
              <section
                key={branch.spec.id}
                data-testid={`taxonomy-branch-${branch.spec.id}`}
                data-domain-name={branch.spec.name}
                onDragOver={(e) => handleDragOverBranch(e, branch.spec.name)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setDropHoverDomain((prev) => (prev === branch.spec.name ? null : prev));
                  }
                }}
                onDrop={(e) => handleDropOnBranch(e, branch.spec.name)}
                className={`bg-white border transition-all flex flex-col ${
                  isDropTarget
                    ? 'border-[#e3120b] ring-2 ring-[#e3120b]/25 bg-[#fff9f8]'
                    : isSourceBranch
                      ? 'border-[#121212]/50'
                      : 'border-[#d8d5ce]'
                }`}
              >
                {/* Top Domain Color Rule */}
                <div className="h-1 w-full" style={{ backgroundColor: branch.spec.color }} />

                {/* Macro Domain Branch Header */}
                <div className="px-4 py-3 border-b border-[#eceae4] flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCollapseDomain(branch.spec.id)}
                    className="flex items-start gap-2 text-left min-w-0 flex-1 cursor-pointer group"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-[#666666] mt-0.5 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#121212] mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-data text-[10px] font-bold text-[#777777]">
                          {branch.indexLabel}
                        </span>
                        <h3 className="font-editorial text-sm font-bold text-[#121212] group-hover:text-[#e3120b] transition-colors truncate">
                          {formatDomainLabel(branch.spec.name)}
                        </h3>
                      </div>
                      <p className="text-[11px] text-[#666666] mt-0.5 font-data tabular-nums">
                        {branch.subSectors.length} {t('个叶节点', 'leaves')} · {t('占比', 'Share')}{' '}
                        {domainSharePct}%
                      </p>
                    </div>
                  </button>

                  <div className="text-right shrink-0">
                    <div
                      data-testid={`branch-count-${branch.spec.id}`}
                      className="font-data tabular-nums text-lg font-bold leading-none text-[#121212]"
                    >
                      {branch.companyCount.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-[#777777] mt-0.5">{t('家企业', 'cos.')}</div>
                  </div>
                </div>

                {/* Live Drop Zone Banner */}
                {isDropTarget && draggingLeaf && (
                  <div className="px-3.5 py-2 bg-[#e3120b] text-white text-xs font-semibold flex items-center justify-between gap-2">
                    <span className="truncate">
                      {t(
                        `松开以移入「${draggingLeaf.subSector}」`,
                        `Drop to move "${formatSubSectorLabel(draggingLeaf.subSector)}" here`
                      )}
                    </span>
                    <span className="font-data tabular-nums shrink-0">
                      +{draggingLeaf.companyCount.toLocaleString()}
                    </span>
                  </div>
                )}

                {/* Branch Spine + Sub-Sector Leaf Nodes */}
                {!isCollapsed && (
                  <div className="p-3.5 flex-1">
                    {visibleLeaves.length === 0 ? (
                      <div className="py-5 px-3 border border-dashed border-[#d8d5ce] text-center text-xs text-[#777777]">
                        {branch.subSectors.length === 0
                          ? t(
                              '当前分支暂无子赛道，可从其他一级行业拖拽叶节点至此。',
                              'No sub-sectors currently under this branch. Drag a leaf here to re-parent.'
                            )
                          : t(
                              '当前筛选条件下无匹配叶节点。',
                              'No leaves match current density/search filter.'
                            )}
                      </div>
                    ) : (
                      <div className="border-l-2 border-[#d8d5ce] ml-1.5 pl-3 space-y-2">
                        {visibleLeaves.map((leaf) => {
                          const count = leaf.companies.length;
                          const tier = getDensityTier(count);
                          const tierMeta = getDensityMeta(tier, locale);
                          const isSelected = selectedLeafEntry?.leaf.name === leaf.name;
                          const isDragging = draggingLeaf?.subSector === leaf.name;
                          // Proportional bar width relative to global max leaf count (sqrt-scaled so sparse leaves remain clearly legible)
                          const barPct = Math.max(
                            6,
                            Math.min(
                              100,
                              Math.round(
                                (Math.sqrt(count) / Math.sqrt(Math.max(densityStats.maxLeafCount, 1))) *
                                  100
                              )
                            )
                          );
                          const leafDomainShare =
                            branch.companyCount > 0
                              ? Math.round((count / branch.companyCount) * 100)
                              : 0;
                          const leafTestId = makeTestIdSlug(leaf.name);

                          return (
                            <div
                              key={leaf.id}
                              draggable={!reparenting}
                              data-testid={`taxonomy-leaf-${leafTestId}`}
                              data-subsector={leaf.name}
                              data-parent-domain={branch.spec.name}
                              onDragStart={(e) => handleDragStart(e, leaf)}
                              onDragEnd={handleDragEnd}
                              onClick={() => setSelectedLeafName(leaf.name)}
                              className={`relative group border px-3 py-2.5 transition-all select-none ${
                                isDragging
                                  ? 'opacity-45 border-dashed border-[#e3120b] bg-[#fff5f5]'
                                  : isSelected
                                    ? 'border-[#121212] bg-[#faf9f6] shadow-[inset_3px_0_0_#e3120b]'
                                    : 'border-[#e8e5de] bg-white hover:border-[#121212] hover:bg-[#fcfbf8]'
                              } ${reparenting ? 'cursor-wait' : 'cursor-grab active:cursor-grabbing'}`}
                            >
                              {/* Horizontal Tree Elbow Connector */}
                              <span
                                aria-hidden="true"
                                className="absolute -left-[14px] top-4 w-3 h-px bg-[#c4c0b7]"
                              />

                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-1.5 min-w-0">
                                  <GripVertical
                                    className="w-3.5 h-3.5 text-[#999999] group-hover:text-[#121212] mt-0.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                      <span className="text-xs font-semibold text-[#121212] leading-snug">
                                        {formatSubSectorLabel(leaf.name)}
                                      </span>
                                      {leaf.isReparented && (
                                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#e3120b] whitespace-nowrap">
                                          · {t('已手动归类', 'Moved')}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <span
                                    data-testid={`leaf-count-${leafTestId}`}
                                    className="font-data tabular-nums text-sm font-bold text-[#121212]"
                                  >
                                    {count.toLocaleString()}
                                  </span>
                                  <span className="text-[10px] text-[#777777] ml-0.5">
                                    {t('家', '')}
                                  </span>
                                </div>
                              </div>

                              {/* Proportional Leaf Density Bar */}
                              <div className="mt-2 pl-5 space-y-1">
                                <div className="h-1.5 w-full bg-[#efede8] overflow-hidden">
                                  <div
                                    className="h-full transition-all duration-300"
                                    style={{
                                      width: `${barPct}%`,
                                      backgroundColor: tierMeta.barColor,
                                    }}
                                  />
                                </div>
                                <div className="flex items-center justify-between text-[10px] font-data tabular-nums text-[#666666]">
                                  <span className={`font-semibold ${tierMeta.textColor}`}>
                                    {tierMeta.label}
                                  </span>
                                  <span>
                                    {t('占父级', 'Branch')} {leafDomainShare}% · BM{' '}
                                    {leaf.avgBmCoveragePct}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Right Sticky Leaf Density Verification & Re-Parenting Inspector */}
        <aside className="xl:col-span-4 bg-white border border-[#121212] p-5 xl:sticky xl:top-20 space-y-5">
          {selectedLeafEntry ? (
            (() => {
              const leaf = selectedLeafEntry.leaf;
              const count = leaf.companies.length;
              const tier = getDensityTier(count);
              const tierMeta = getDensityMeta(tier, locale);
              const corpusSharePct =
                tree.totalCompanies > 0
                  ? ((count / tree.totalCompanies) * 100).toFixed(2)
                  : '0.00';

              return (
                <>
                  <div className="space-y-1.5 border-b border-[#eceae4] pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#e3120b]">
                        {t('叶节点密度校验与重归类', 'LEAF INSPECTOR & RE-PARENT')}
                      </span>
                      <span className={`font-data text-xs font-bold ${tierMeta.textColor}`}>
                        {tierMeta.label}
                      </span>
                    </div>
                    <h3 className="font-editorial text-xl font-bold text-[#121212] leading-snug">
                      {formatSubSectorLabel(leaf.name)}
                    </h3>
                    <p className="text-xs text-[#555555]">
                      {t('当前父行业：', 'Current Parent: ')}
                      <span className="font-semibold text-[#121212]">
                        {formatDomainLabel(leaf.macroDomain)}
                      </span>
                    </p>
                    {leaf.isReparented && leaf.defaultMacroDomain && (
                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-[#777777]">
                        <span>
                          {t('默认归属：', 'Default: ')}
                          {formatDomainLabel(leaf.defaultMacroDomain)}
                        </span>
                        <button
                          type="button"
                          disabled={reparenting}
                          onClick={() =>
                            void executeReparent(
                              leaf.name,
                              leaf.macroDomain,
                              leaf.defaultMacroDomain!
                            )
                          }
                          className="text-[#e3120b] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {t('还原默认父行业', 'Restore Default')}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 3-KPI Density Verification Strip */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2.5 bg-[#faf9f6] border border-[#e5e2dc]">
                      <div className="text-[10px] text-[#666666]">{t('关联企业', 'Companies')}</div>
                      <div className="font-data tabular-nums text-lg font-bold text-[#121212]">
                        {count.toLocaleString()}
                      </div>
                      <div className="font-data text-[10px] text-[#777777]">{corpusSharePct}%</div>
                    </div>
                    <div className="p-2.5 bg-[#faf9f6] border border-[#e5e2dc]">
                      <div className="text-[10px] text-[#666666]">{t('BM 均覆盖', 'Avg BM')}</div>
                      <div className="font-data tabular-nums text-lg font-bold text-[#0f6e6a]">
                        {leaf.avgBmCoveragePct}%
                      </div>
                      <div className="font-data text-[10px] text-[#777777]">
                        {leaf.totalClaims.toLocaleString()} {t('论断', 'claims')}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#faf9f6] border border-[#e5e2dc]">
                      <div className="text-[10px] text-[#666666]">{t('动态信号', 'Signals')}</div>
                      <div className="font-data tabular-nums text-lg font-bold text-[#121212]">
                        {leaf.totalSignals.toLocaleString()}
                      </div>
                      <div className="font-data text-[10px] text-[#777777]">
                        {t('实时追踪', 'tracked')}
                      </div>
                    </div>
                  </div>

                  {/* Institutional Density Assessment */}
                  <div className="p-3 bg-[#faf9f6] border-l-2 border-[#121212] text-xs text-[#444444] leading-relaxed">
                    {tierMeta.note}
                  </div>

                  {/* Direct / Accessible Re-Parenting Control */}
                  <div className="space-y-2 border-t border-[#eceae4] pt-4">
                    <label
                      htmlFor="taxonomy-reparent-select"
                      className="block text-xs font-semibold text-[#121212]"
                    >
                      {t(
                        '重归类至目标一级行业（或直接在左侧拖拽）',
                        'Re-parent Sub-Sector (or drag leaf on left)'
                      )}
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        id="taxonomy-reparent-select"
                        data-testid="taxonomy-reparent-select"
                        value={moveTargetDomain}
                        onChange={(e) => setMoveTargetDomain(e.target.value)}
                        className="flex-1 min-w-0 px-2.5 py-2 text-xs bg-white border border-[#d8d5ce] focus:border-[#121212] focus:outline-none"
                      >
                        {MACRO_DOMAINS.map((spec) => (
                          <option key={spec.id} value={spec.name}>
                            {formatDomainLabel(spec.name)}
                            {spec.name === leaf.macroDomain
                              ? locale === 'en'
                                ? ' (Current)'
                                : '（当前）'
                              : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        data-testid="taxonomy-reparent-apply-btn"
                        disabled={reparenting || moveTargetDomain === leaf.macroDomain}
                        onClick={() =>
                          void executeReparent(leaf.name, leaf.macroDomain, moveTargetDomain)
                        }
                        className="px-3 py-2 text-xs font-semibold bg-[#121212] text-white hover:bg-[#e3120b] disabled:opacity-40 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        {t('移动', 'Move')}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Sample Companies Inside Selected Leaf */}
                  <div className="space-y-2 border-t border-[#eceae4] pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#121212]">
                        {t('赛道代表企业（按论断与覆盖排序）', 'Representative Companies')}
                      </span>
                      <span className="font-data text-[11px] text-[#777777]">
                        Top {Math.min(10, count)} / {count.toLocaleString()}
                      </span>
                    </div>
                    <div className="divide-y divide-[#eceae4] max-h-[300px] overflow-y-auto border border-[#eceae4]">
                      {leaf.companies.slice(0, 10).map((comp) => (
                        <button
                          key={comp.slug}
                          type="button"
                          onClick={() => onOpenCompany(comp.slug)}
                          className="w-full px-3 py-2 text-left hover:bg-[#faf9f6] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#121212] truncate">
                              {comp.name}
                            </div>
                            <div className="text-[11px] text-[#666666] truncate">
                              {comp.fundingRound} · {comp.hq}
                            </div>
                          </div>
                          <span className="font-data tabular-nums text-[11px] font-semibold text-[#0f6e6a] shrink-0">
                            BM {comp.bmCoveragePct}%
                          </span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onStartRagResearch(
                          `${leaf.name} 商业模式、估值驱动与代表企业对标`,
                          undefined,
                          leaf.macroDomain
                        )
                      }
                      className="w-full py-2 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white transition-colors cursor-pointer"
                    >
                      {t('对该细分赛道发起 RAG 专题研判', 'Run RAG Thesis Synthesis for Track')}
                    </button>
                  </div>
                </>
              );
            })()
          ) : (
            <div className="py-12 text-center text-xs text-[#666666]">
              {t('请选择左侧任意细分赛道叶节点进行密度校验。', 'Select a sub-sector leaf to inspect density.')}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
