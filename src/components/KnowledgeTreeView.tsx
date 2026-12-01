import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, GitBranch, ListTree, RefreshCw } from 'lucide-react';
import type { KnowledgeCompanyNode, KnowledgeTreePayload } from '../types/starace';
import { BM_MODULE_LABELS } from '../lib/knowledgeTree';
import { AdminTaxonomyTreeExplorer } from './AdminTaxonomyTreeExplorer';

interface KnowledgeTreeViewProps {
  tree: KnowledgeTreePayload | null;
  initialDomainFilter?: string;
  reconstructing: boolean;
  reparenting?: boolean;
  onTriggerRagReconstruct: () => void;
  onReparentSubSector?: (
    subSector: string,
    targetMacroDomain: string
  ) => Promise<{ ok: boolean; movedCompanies?: number; error?: string }>;
  onResetReparenting?: () => Promise<void>;
  onOpenCompany: (slug: string) => void;
  onStartRagResearch: (query: string, companySlug?: string, macroDomain?: string) => void;
  onCollectGap: (companySlug: string, missingHint: string) => void;
}

export const KnowledgeTreeView: React.FC<KnowledgeTreeViewProps> = ({
  tree,
  initialDomainFilter,
  reconstructing,
  reparenting = false,
  onTriggerRagReconstruct,
  onReparentSubSector,
  onResetReparenting,
  onOpenCompany,
  onStartRagResearch,
  onCollectGap,
}) => {
  const [viewMode, setViewMode] = useState<'visual' | 'evidence'>('visual');
  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({});
  const [expandedSubSectors, setExpandedSubSectors] = useState<Record<string, boolean>>({});
  const [selectedCompany, setSelectedCompany] = useState<KnowledgeCompanyNode | null>(null);

  useEffect(() => {
    if (!tree || tree.domains.length === 0) return;
    const nextDom: Record<string, boolean> = {};
    const nextSub: Record<string, boolean> = {};
    tree.domains.forEach((d, idx) => {
      const shouldOpen = initialDomainFilter ? d.name === initialDomainFilter : idx < 2;
      nextDom[d.id] = shouldOpen;
      if (shouldOpen && d.subSectors[0]) {
        nextSub[d.subSectors[0].id] = true;
      }
    });
    setExpandedDomains(nextDom);
    setExpandedSubSectors(nextSub);

    const targetDom =
      (initialDomainFilter
        ? tree.domains.find((d) => d.name === initialDomainFilter)
        : tree.domains[0]) ?? tree.domains[0];
    const firstComp = targetDom?.subSectors[0]?.companies[0] ?? null;
    if (firstComp && !selectedCompany) {
      setSelectedCompany(firstComp);
    }
  }, [tree, initialDomainFilter]);

  if (!tree) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 text-center text-sm text-[#666666]">
        正在加载 4 级知识树拓扑...
      </div>
    );
  }

  const toggleDomain = (id: string) =>
    setExpandedDomains((prev) => ({ ...prev, [id]: !prev[id] }));
  const toggleSub = (id: string) =>
    setExpandedSubSectors((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header + Automated RAG Reconstruction Action */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#121212]">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
            4 级自动化知识体系 · 宏观域 / 细分赛道 / 公司实体 / BM-DNA 证据缺口
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#121212]">
            RAG 驱动知识树工作台
          </h1>
          <p className="text-sm text-[#555555] max-w-2xl">
            将原仓中 60+ 碎片化赛道标签归一为 {tree.totalDomains} 大宏观域与 {tree.totalSubSectors} 个细分赛道；点击自动重构可根据核验论断与拆解语义质心重排归类，并自动标出高优先级证据缺口反向驱动采集。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span className="font-data text-xs text-[#666666]">
            模式：{tree.mode === 'RAG_AUTO_RECONSTRUCTED' ? 'RAG 语义自动重构' : '规则基线'} · 均覆盖率 {tree.avgBmCoveragePct}%
          </span>
          <button
            type="button"
            disabled={reconstructing}
            onClick={onTriggerRagReconstruct}
            className="px-4 py-2 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reconstructing ? 'animate-spin' : ''}`} />
            {reconstructing ? '正在重算语义质心...' : '执行 RAG 自动重构'}
          </button>
        </div>
      </div>

      {/* Mode Switch: Visual Taxonomy Tree Explorer (Default) vs 4-Level Company Evidence Drill-Down */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e2dc] pb-3">
        <div className="inline-flex border border-[#121212] bg-white">
          <button
            type="button"
            data-testid="tree-mode-visual"
            onClick={() => setViewMode('visual')}
            className={`px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'visual'
                ? 'bg-[#121212] text-white'
                : 'text-[#121212] hover:bg-[#faf9f6]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            可视化分类树（拖拽重归类 · 密度校验）
          </button>
          <button
            type="button"
            data-testid="tree-mode-evidence"
            onClick={() => setViewMode('evidence')}
            className={`px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap border-l border-[#121212] cursor-pointer ${
              viewMode === 'evidence'
                ? 'bg-[#121212] text-white'
                : 'text-[#121212] hover:bg-[#faf9f6]'
            }`}
          >
            <ListTree className="w-3.5 h-3.5" />
            四级公司证据钻取树
          </button>
        </div>
        <span className="font-data text-xs text-[#666666]">
          {tree.totalDomains} 一级行业 · {tree.totalSubSectors} 细分叶节点 ·{' '}
          {tree.totalCompanies.toLocaleString()} 家企业
        </span>
      </div>

      {viewMode === 'visual' ? (
        <AdminTaxonomyTreeExplorer
          tree={tree}
          reparenting={reparenting}
          onReparentSubSector={
            onReparentSubSector ??
            (async () => ({ ok: false, error: '当前环境未启用赛道重归类接口' }))
          }
          onResetReparenting={onResetReparenting ?? (async () => {})}
          onOpenCompany={onOpenCompany}
          onStartRagResearch={onStartRagResearch}
        />
      ) : (
        <>

      {/* Reconstruction Audit Log (when triggered) */}
      {tree.reconstructionLog.length > 0 && (
        <div className="p-4 bg-[#f5f5f5] border border-[#e5e5e5] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#121212]">
              RAG 知识树重构审计日志（自动重归类 {tree.reclusteredCount} 家公司 · 全库待补 BM 缺口 {tree.totalEvidenceGaps} 项）
            </span>
            <span className="font-data text-[#666666]">{tree.reconstructedAt.slice(0, 19).replace('T', ' ')}</span>
          </div>
          <ul className="space-y-1 text-xs text-[#444444] font-data max-h-28 overflow-y-auto">
            {tree.reconstructionLog.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Split Workspace: 7 cols Interactive Tree + 5 cols Cross-Module Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 border-t border-[#121212] divide-y divide-[#e5e5e5]">
          {tree.domains.map((dom) => {
            const domOpen = Boolean(expandedDomains[dom.id]);
            return (
              <div key={dom.id}>
                {/* Level 0: Macro Domain */}
                <div className="py-3.5 flex items-center justify-between gap-4 hover:bg-[#f9f9f9]">
                  <button
                    type="button"
                    aria-expanded={domOpen}
                    onClick={() => toggleDomain(dom.id)}
                    className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                  >
                    {domOpen ? (
                      <ChevronDown className="w-4 h-4 text-[#121212] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#666666] shrink-0" />
                    )}
                    <div>
                      <span className="font-editorial text-lg font-bold text-[#121212]">
                        {dom.name}
                      </span>
                      <span className="ml-3 font-data text-xs text-[#666666]">
                        {dom.companyCount} 公司 · {dom.claimCount} 论断 · {dom.signalCount} 信号
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartRagResearch(
                        `总结「${dom.name}」领域头部公司的商业模式共性、定价策略与中国对标空位`,
                        undefined,
                        dom.name
                      )
                    }
                    className="text-xs font-medium text-[#0f6e6a] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    域内研究 →
                  </button>
                </div>

                {/* Level 1: Sub-Sectors */}
                {domOpen && (
                  <div className="pl-6 pb-3 space-y-2 border-t border-[#f0f0f0]">
                    {dom.subSectors.map((sub) => {
                      const subOpen = Boolean(expandedSubSectors[sub.id]);
                      return (
                        <div key={sub.id} className="pt-2">
                          <button
                            type="button"
                            aria-expanded={subOpen}
                            onClick={() => toggleSub(sub.id)}
                            className="w-full flex items-center justify-between py-1.5 px-2 hover:bg-[#f5f5f5] text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              {subOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 text-[#555555]" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-[#777777]" />
                              )}
                              <span className="text-sm font-semibold text-[#121212]">
                                {sub.name}
                              </span>
                              <span className="text-xs font-data text-[#666666]">
                                ({sub.companies.length})
                              </span>
                            </div>
                            <span className="text-xs font-data text-[#666666]">
                              BM 均覆盖 {sub.avgBmCoveragePct}%
                              {sub.topMissingModules.length > 0
                                ? ` · 缺口: ${sub.topMissingModules.join('/')}`
                                : ''}
                            </span>
                          </button>

                          {/* Level 2: Companies */}
                          {subOpen && (
                            <ul className="pl-6 mt-1 divide-y divide-[#f2f2f2]">
                              {sub.companies.map((comp) => {
                                const isSel = selectedCompany?.slug === comp.slug;
                                return (
                                  <li key={comp.slug}>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedCompany(comp)}
                                      className={`w-full text-left py-2 px-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                        isSel
                                          ? 'bg-[#fdeceb] text-[#121212]'
                                          : 'hover:bg-[#f5f5f5] text-[#222222]'
                                      }`}
                                    >
                                      <div className="min-w-0">
                                        <span className="text-sm font-medium">{comp.name}</span>
                                        {comp.reclusteredByRag && (
                                          <span className="ml-2 text-[11px] font-data text-[#e3120b]">
                                            RAG自动归类
                                          </span>
                                        )}
                                        <p className="text-xs text-[#666666] truncate">
                                          {comp.oneLiner}
                                        </p>
                                      </div>
                                      <div className="font-data text-xs text-right shrink-0 text-[#555555]">
                                        <span className={comp.bmCoveragePct >= 75 ? 'text-[#0f6e6a] font-semibold' : ''}>
                                          {comp.bmCoveragePct}%
                                        </span>
                                        <span className="mx-1.5 text-[#cccccc]">|</span>
                                        <span>{comp.claimCount}C/{comp.signalCount}S</span>
                                      </div>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right 5 cols: Selected Knowledge Node Inspector */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 border border-[#e5e5e5] bg-white p-6 space-y-5">
          {selectedCompany ? (
            <>
              <div className="space-y-1.5 pb-4 border-b border-[#e5e5e5]">
                <p className="text-xs font-medium text-[#e3120b]">
                  {selectedCompany.macroDomain} / {selectedCompany.subSector}
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-editorial text-2xl font-bold text-[#121212]">
                    {selectedCompany.name}
                  </h2>
                  {selectedCompany.avgScore !== null && (
                    <span className="font-data text-sm font-semibold text-[#0f6e6a]">
                      综合 {selectedCompany.avgScore}/5
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#444444] leading-relaxed">
                  {selectedCompany.oneLiner}
                </p>
              </div>

              {/* Tabular Node Telemetry */}
              <div className="grid grid-cols-3 gap-4 py-2 border-b border-[#e5e5e5]">
                <div>
                  <p className="text-xs text-[#666666]">BM-DNA 覆盖</p>
                  <p className="font-data text-xl font-semibold text-[#121212]">
                    {selectedCompany.bmCoveragePct}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#666666]">核验论断</p>
                  <p className="font-data text-xl font-semibold text-[#0f6e6a]">
                    {selectedCompany.claimCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#666666]">对标 / 信号</p>
                  <p className="font-data text-xl font-semibold text-[#121212]">
                    {selectedCompany.comparableCount} / {selectedCompany.signalCount}
                  </p>
                </div>
              </div>

              {/* Evidence Gap Driven Action */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#666666]">
                  当前节点缺失的 BM-DNA 维度（可一键触发补采）
                </h3>
                {selectedCompany.missingModules.length === 0 ? (
                  <p className="text-xs text-[#0f6e6a]">
                    六大商业模式维度均已达到 COVERED 证据覆盖标准。
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-[#b45f06]">
                      待补全：{selectedCompany.missingModules.map((m) => BM_MODULE_LABELS[m] ?? m).join(' · ')}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onCollectGap(
                          selectedCompany.slug,
                          `补充 ${selectedCompany.name} 缺失的 ${selectedCompany.missingModules
                            .map((m) => BM_MODULE_LABELS[m] ?? m)
                            .join('、')} 公开证据`
                        )
                      }
                      className="text-xs font-semibold text-[#e3120b] hover:underline underline-offset-4 cursor-pointer"
                    >
                      将缺口直接派发至「采集入库」→
                    </button>
                  </div>
                )}
              </div>

              {/* Cross-module Navigation Actions */}
              <div className="pt-3 border-t border-[#e5e5e5] flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenCompany(selectedCompany.slug)}
                  className="px-4 py-2 text-xs font-semibold bg-[#121212] text-white hover:bg-[#333333] transition-colors cursor-pointer"
                >
                  展开完整拆解档案
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onStartRagResearch(
                      `分析 ${selectedCompany.name} 在「${selectedCompany.subSector}」中的护城河、定价与中国对标机会`,
                      selectedCompany.slug
                    )
                  }
                  className="px-4 py-2 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#f5f5f5] transition-colors cursor-pointer"
                >
                  以此节点发起 RAG 研究
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#666666]">点击左侧知识树中的任意公司节点查看跨模块详情与证据缺口。</p>
          )}
        </aside>
      </div>
        </>
      )}
    </div>
  );
};
