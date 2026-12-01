import React, { useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { CompanyDossier } from '../types/starace';
import { BM_MODULE_LABELS } from '../lib/knowledgeTree';

interface CompanyDrawerProps {
  dossier: CompanyDossier | null;
  loading: boolean;
  onClose: () => void;
  onOpenCompany: (slug: string) => void;
  onStartRagResearch: (query: string, companySlug: string) => void;
  onCollectForCompany: (companySlug: string, missingHint?: string) => void;
}

const SECTION_LABELS: Record<string, string> = {
  snapshot: '01. 公司快照',
  problem: '02. 痛点与场景',
  product: '03. 产品与技术',
  customers: '04. 客户与案例',
  business_model: '05. 商业模式与定价',
  cost_moat: '06. 成本与护城河',
  competition: '07. 竞争格局',
  score: '08. 六维评分',
  opportunity: '09. 本土机会判断',
  evidence: '10. 证据索引',
};

const SCORE_LABELS: Record<string, string> = {
  market: '市场规模',
  product: '产品力',
  cost: '成本结构',
  team: '团队背景',
  funding: '融资实力',
  regulation: '合规信任',
};

export const CompanyDrawer: React.FC<CompanyDrawerProps> = ({
  dossier,
  loading,
  onClose,
  onOpenCompany,
  onStartRagResearch,
  onCollectForCompany,
}) => {
  const [subTab, setSubTab] = useState<'teardown' | 'claims' | 'comparables' | 'signals'>('teardown');

  if (!dossier && !loading) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={dossier ? `${dossier.company.name} 商业拆解档案` : '加载公司档案'}
    >
      <div className="w-full max-w-4xl bg-white h-full overflow-y-auto border-l border-[#121212] flex flex-col">
        {/* Sticky Drawer Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#121212] px-6 py-4 flex items-start justify-between gap-4">
          {loading || !dossier ? (
            <div className="space-y-2 w-full">
              <div className="h-6 w-48 bg-[#e5e5e5]" />
              <div className="h-4 w-80 bg-[#f5f5f5]" />
            </div>
          ) : (
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#666666]">
                <span className="text-[#e3120b] font-semibold">{dossier.macroDomain}</span>
                <span aria-hidden="true">/</span>
                <span>{dossier.subSector}</span>
                <span aria-hidden="true">·</span>
                <span className="font-data">{dossier.company.hq || '总部未披露'}</span>
                {dossier.company.websiteUrl && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={dossier.company.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#0f6e6a] inline-flex items-center gap-1 hover:underline"
                    >
                      官网
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                )}
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#121212]">
                {dossier.company.name}
              </h2>
              <p className="text-sm text-[#444444] leading-relaxed">
                {dossier.company.oneLiner}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭公司档案"
            className="p-2 text-[#555555] hover:text-[#121212] hover:bg-[#f5f5f5] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {dossier && !loading && (
          <div className="p-6 space-y-8 flex-1">
            {/* Cross-module Action Bar */}
            <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[#e5e5e5]">
              <button
                type="button"
                onClick={() =>
                  onStartRagResearch(
                    `深度拆解 ${dossier.company.name} 的核心商业模式、定价策略、护城河以及中国对标公司的切入机会`,
                    dossier.company.slug
                  )
                }
                className="px-4 py-2 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] transition-colors cursor-pointer"
              >
                以此公司发起 RAG 深度研究
              </button>
              <button
                type="button"
                onClick={() => onCollectForCompany(dossier.company.slug, '最新定价、成本结构与产品发布')}
                className="px-4 py-2 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#f5f5f5] transition-colors cursor-pointer"
              >
                补充采集此公司证据
              </button>
              <span className="text-xs text-[#666666] font-data ml-auto">
                BM 覆盖 {dossier.bmCoveragePct}% · {dossier.claims.length} 论断 · {dossier.signals.length} 信号
              </span>
            </div>

            {/* BM-DNA 6-Module Coverage Strip */}
            {dossier.bmProfile && (
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#666666]">
                  BM-DNA 六维商业模式证据覆盖
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.entries(BM_MODULE_LABELS).map(([key, label]) => {
                    const mod = dossier.bmProfile?.modules[key];
                    const status = mod?.status ?? 'UNKNOWN';
                    const statusColor =
                      status === 'COVERED'
                        ? 'text-[#0f6e6a]'
                        : status === 'PARTIAL'
                          ? 'text-[#b45f06]'
                          : 'text-[#999999]';
                    return (
                      <div key={key} className="p-3 bg-[#f5f5f5] border border-[#e5e5e5] space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#121212]">{label}</span>
                          <span className={`font-data font-semibold ${statusColor}`}>{status}</span>
                        </div>
                        <p className="text-xs text-[#666666] font-data">
                          {mod?.claimCount ?? 0} 条核验论断
                          {mod?.missingTypes && mod.missingTypes.length > 0
                            ? ` · 缺 ${mod.missingTypes.slice(0, 2).join('/')}`
                            : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 6-Dimension Evidence-Backed Scores */}
            {dossier.article && Object.keys(dossier.article.scores).length > 0 && (
              <section className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#666666]">
                  六维量化评分（基于观测证据）
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 border-t border-b border-[#e5e5e5] py-4">
                  {Object.entries(dossier.article.scores).map(([dim, info]) => (
                    <div key={dim} className="space-y-0.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-semibold text-[#121212]">
                          {SCORE_LABELS[dim] ?? dim}
                        </span>
                        <span className="font-data text-sm font-bold text-[#0f6e6a]">
                          {info.score}/5
                        </span>
                      </div>
                      <p className="text-xs text-[#666666] leading-snug">{info.rationale}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Segmented Sub-Navigation */}
            <div className="flex items-center gap-6 border-b border-[#e5e5e5]" role="tablist">
              {[
                { id: 'teardown', label: `结构化拆解 (${dossier.article?.sections.length ?? 0})` },
                { id: 'claims', label: `核验论断与原文 (${dossier.claims.length})` },
                { id: 'comparables', label: `中国对标 (${dossier.article?.comparables.length ?? 0})` },
                { id: 'signals', label: `动态信号 (${dossier.signals.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={subTab === t.id}
                  onClick={() => setSubTab(t.id as typeof subTab)}
                  className={`pb-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    subTab === t.id
                      ? 'border-[#e3120b] text-[#121212] font-semibold'
                      : 'border-transparent text-[#666666] hover:text-[#121212]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Sub-tab Content */}
            {subTab === 'teardown' && (
              <div className="space-y-6">
                {dossier.article ? (
                  dossier.article.sections.map((sec) => (
                    <div key={sec.key} className="space-y-2 pb-5 border-b border-[#f0f0f0]">
                      <div className="flex items-baseline justify-between">
                        <h4 className="font-editorial text-lg font-bold text-[#121212]">
                          {SECTION_LABELS[sec.key] ?? `${sec.no}. ${sec.key}`}
                        </h4>
                        <span className="font-data text-xs text-[#666666]">{sec.visibility}</span>
                      </div>
                      <ul className="space-y-2">
                        {sec.sentences.map((s) => (
                          <li key={s.sid || s.text.slice(0, 20)} className="text-sm leading-relaxed text-[#222222]">
                            <span
                              className={`font-data text-[11px] font-semibold mr-2 ${
                                s.binding === 'CLAIM'
                                  ? 'text-[#0f6e6a]'
                                  : s.binding === 'INFERENCE'
                                    ? 'text-[#b45f06]'
                                    : 'text-[#888888]'
                              }`}
                            >
                              [{s.binding}]
                            </span>
                            {s.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-[#666666]">暂未生成 10 段式拆解文章。</p>
                )}
              </div>
            )}

            {subTab === 'claims' && (
              <div className="divide-y divide-[#e5e5e5]">
                {dossier.claims.length === 0 ? (
                  <p className="text-sm text-[#666666] py-6">暂无独立论断记录，可点击上方「补充采集此公司证据」。</p>
                ) : (
                  dossier.claims.map((cl) => (
                    <div key={cl.id} className="py-4 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#666666] font-data">
                        <span className="font-semibold text-[#0f6e6a]">{cl.claimType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cl.status}</span>
                        {cl.artifactSha256 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>sha256:{cl.artifactSha256}</span>
                          </>
                        )}
                        {cl.sourceUrl && (
                          <>
                            <span aria-hidden="true">·</span>
                            <a
                              href={cl.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#0f6e6a] hover:underline"
                            >
                              原始快照页
                            </a>
                          </>
                        )}
                      </div>
                      <p className="text-sm text-[#121212] leading-relaxed">{cl.claimText}</p>
                      {cl.quoteVerbatim && (
                        <blockquote className="text-xs text-[#555555] bg-[#f5f5f5] px-3 py-2 border border-[#e5e5e5] font-serif italic">
                          “{cl.quoteVerbatim}”
                        </blockquote>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {subTab === 'comparables' && (
              <div className="divide-y divide-[#e5e5e5]">
                {!dossier.article || dossier.article.comparables.length === 0 ? (
                  <p className="text-sm text-[#666666] py-6">暂无中国对标企业记录。</p>
                ) : (
                  dossier.article.comparables.map((cm) => (
                    <div key={cm.chinaCompanySlug} className="py-3.5 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[#121212]">
                            {cm.chinaCompanySlug}
                          </span>
                          <span className="text-xs text-[#666666] font-data">{cm.relationType}</span>
                        </div>
                        <span className="text-xs font-data text-[#0f6e6a]">
                          产品 {cm.productSimilarity}/5 · 客户 {cm.customerSimilarity}/5 · 定价 {cm.pricingSimilarity}/5
                        </span>
                      </div>
                      <p className="text-xs text-[#555555] leading-relaxed">{cm.rationale}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {subTab === 'signals' && (
              <div className="divide-y divide-[#e5e5e5]">
                {dossier.signals.length === 0 ? (
                  <p className="text-sm text-[#666666] py-6">暂无公开动态信号。</p>
                ) : (
                  dossier.signals.map((sig) => (
                    <div key={sig.id} className="py-3.5 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-data text-[#666666]">
                        <span className="text-[#e3120b] font-semibold">{sig.signalType}</span>
                        <span>·</span>
                        <span>{sig.sourceClass}</span>
                        <span>·</span>
                        <span>{sig.detectedAt}</span>
                        <span>·</span>
                        <span className="text-[#0f6e6a]">{sig.reviewStatus}</span>
                      </div>
                      <p className="text-sm font-medium text-[#121212]">{sig.title}</p>
                      {sig.summary && <p className="text-xs text-[#555555]">{sig.summary}</p>}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* RAG Related Companies Footer */}
            {dossier.relatedCompanies.length > 0 && (
              <section className="pt-6 border-t border-[#121212] space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#666666]">
                  RAG 语义关联公司（跨知识树自动发现）
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dossier.relatedCompanies.map((rel) => (
                    <button
                      key={rel.slug}
                      type="button"
                      onClick={() => onOpenCompany(rel.slug)}
                      className="text-left p-3 border border-[#e5e5e5] hover:border-[#121212] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#121212]">{rel.name}</span>
                        <span className="font-data text-xs text-[#0f6e6a]">
                          相似度 {(rel.similarity * 100).toFixed(0)}%
                        </span>
                      </div>
                      <p className="text-xs text-[#666666] mt-0.5">{rel.sharedReason}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
