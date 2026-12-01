import React, { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import type { RedundancyAuditItem, RepoAuditMetrics } from '../types/starace';

interface DatabaseGovernanceViewProps {
  auditMetrics: RepoAuditMetrics;
  auditReport: RedundancyAuditItem[];
  onOpenCompany: (slug: string) => void;
  onDataUpdated: () => Promise<void>;
}

type DbTableName = 'companies' | 'claims' | 'signals' | 'comparables' | 'rag_chunks';

const TABLE_TABS: Array<{ id: DbTableName; label: string }> = [
  { id: 'companies', label: 'Companies (公司)' },
  { id: 'claims', label: 'Claims (核验论断)' },
  { id: 'signals', label: 'Signals (动态信号审核)' },
  { id: 'comparables', label: 'China Comparables (中美对标)' },
  { id: 'rag_chunks', label: 'RAG Chunks (语义切片)' },
];

export const DatabaseGovernanceView: React.FC<DatabaseGovernanceViewProps> = ({
  auditMetrics,
  auditReport,
  onOpenCompany,
  onDataUpdated,
}) => {
  const [section, setSection] = useState<'explorer' | 'audit'>('explorer');
  const [table, setTable] = useState<DbTableName>('signals');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showCorruptedList, setShowCorruptedList] = useState(false);

  async function fetchRows(targetTable: DbTableName, qText: string) {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        table: targetTable,
        limit: '30',
        offset: '0',
      });
      if (qText.trim()) params.set('q', qText.trim());
      const resp = await apiFetch(`/api/db/query?${params.toString()}`);
      const data = await resp.json();
      if (resp.ok) {
        setRows(data.rows || []);
        setTotal(data.total || 0);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (section === 'explorer') {
      void fetchRows(table, query);
    }
  }, [section, table]);

  async function handleSignalReview(signalId: string, nextStatus: 'APPROVED' | 'REJECTED') {
    const resp = await apiFetch(`/api/signals/${encodeURIComponent(signalId)}/review`, {
      method: 'POST',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (resp.ok) {
      await fetchRows(table, query);
      await onDataUpdated();
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify({ table, total, rows }, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `starace-${table}-export.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#121212] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
            统一知识数据库浏览器 · 上游仓库冗余与 Base64 缺陷实测审计
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#121212]">
            数据库与工程治理中心
          </h1>
          <p className="text-sm text-[#555555] max-w-3xl">
            实时检索统一收口后的 5 大核心数据视图、在线执行动态信号审核，并追踪上游 <span className="font-data">dafenggongzi1-prog/starace</span> 仓库的冗余治理与架构演进清单。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSection('explorer')}
            className={`px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              section === 'explorer'
                ? 'bg-[#121212] text-white'
                : 'bg-[#f5f5f5] text-[#555555] hover:text-[#121212]'
            }`}
          >
            统一数据库浏览
          </button>
          <button
            type="button"
            onClick={() => setSection('audit')}
            className={`px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              section === 'audit'
                ? 'bg-[#121212] text-white'
                : 'bg-[#f5f5f5] text-[#555555] hover:text-[#121212]'
            }`}
          >
            基线冗余审计 ({auditReport.length})
          </button>
        </div>
      </div>

      {section === 'explorer' ? (
        <div className="space-y-5">
          {/* Table Selector + Search + Export */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {TABLE_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTable(t.id)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    table === t.id
                      ? 'bg-[#e3120b] text-white font-semibold'
                      : 'bg-[#f5f5f5] text-[#444444] hover:text-[#121212]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void fetchRows(table, query);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="过滤数据表记录"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="按公司、正文、类型筛选..."
                  className="pl-9 pr-3 py-1.5 text-sm border border-[#cccccc] bg-white w-56 focus:border-[#121212] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#121212] text-white hover:bg-[#333333] cursor-pointer"
              >
                查询
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3 py-1.5 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#f5f5f5] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                导出 JSON
              </button>
            </form>
          </div>

          <p className="text-xs font-data text-[#666666]">
            表：{table} · 命中 {total.toLocaleString()} 条（当前展示前 {rows.length} 条）
          </p>

          {/* Responsive Table Renderer */}
          <div className="overflow-x-auto border-t border-[#121212]">
            {loading ? (
              <div className="py-12 text-center text-sm text-[#666666]">正在查询统一数据库...</div>
            ) : rows.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#666666]">未找到匹配记录。</div>
            ) : table === 'signals' ? (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#e5e5e5] text-xs font-semibold text-[#666666]">
                    <th className="py-2.5 pr-4">公司</th>
                    <th className="py-2.5 px-3">类型 / 来源</th>
                    <th className="py-2.5 px-3">动态信号标题</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">审核状态</th>
                    <th className="py-2.5 pl-3 text-right whitespace-nowrap">编辑台操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5e5]">
                  {rows.map((r) => {
                    const id = String(r.id);
                    const status = String(r.reviewStatus);
                    return (
                      <tr key={id} className="hover:bg-[#f9f9f9]">
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenCompany(String(r.companySlug))}
                            className="font-semibold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                          >
                            {String(r.companyName || r.companySlug)}
                          </button>
                        </td>
                        <td className="py-3 px-3 font-data text-xs text-[#555555] whitespace-nowrap">
                          {String(r.signalType)} / {String(r.sourceClass)}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#222222] max-w-md">
                          {String(r.title)}
                        </td>
                        <td className="py-3 px-3 font-data text-xs whitespace-nowrap">
                          <span
                            className={
                              status === 'APPROVED'
                                ? 'text-[#0f6e6a] font-semibold'
                                : status === 'REJECTED'
                                  ? 'text-[#e3120b]'
                                  : 'text-[#b45f06]'
                            }
                          >
                            {status}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            aria-label={`通过信号 ${String(r.title).slice(0, 18)}`}
                            onClick={() => void handleSignalReview(id, 'APPROVED')}
                            className="text-xs font-semibold text-[#0f6e6a] hover:underline cursor-pointer"
                          >
                            通过
                          </button>
                          <button
                            type="button"
                            aria-label={`驳回信号 ${String(r.title).slice(0, 18)}`}
                            onClick={() => void handleSignalReview(id, 'REJECTED')}
                            className="text-xs font-semibold text-[#e3120b] hover:underline cursor-pointer"
                          >
                            驳回
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#e5e5e5] font-semibold text-[#666666]">
                    {table === 'companies' && (
                      <>
                        <th className="py-2.5 pr-4">公司</th>
                        <th className="py-2.5 px-3">宏观域 / 子赛道</th>
                        <th className="py-2.5 px-3 text-right">BM 覆盖</th>
                        <th className="py-2.5 px-3 text-right">论断</th>
                        <th className="py-2.5 pl-3 text-right">对标 / 信号</th>
                      </>
                    )}
                    {table === 'claims' && (
                      <>
                        <th className="py-2.5 pr-4">公司</th>
                        <th className="py-2.5 px-3">类型</th>
                        <th className="py-2.5 px-3">核验论断正文</th>
                        <th className="py-2.5 pl-3 whitespace-nowrap">SHA-256 / 批次</th>
                      </>
                    )}
                    {table === 'comparables' && (
                      <>
                        <th className="py-2.5 pr-4">海外标的</th>
                        <th className="py-2.5 px-3">中国对标企业</th>
                        <th className="py-2.5 px-3">关系类型</th>
                        <th className="py-2.5 px-3 text-right">产品/客户/定价</th>
                        <th className="py-2.5 pl-3">对照说明</th>
                      </>
                    )}
                    {table === 'rag_chunks' && (
                      <>
                        <th className="py-2.5 pr-4">切片 ID</th>
                        <th className="py-2.5 px-3">公司 / 源类型</th>
                        <th className="py-2.5 px-3">标题与内容预览</th>
                        <th className="py-2.5 pl-3 text-right">引用数</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e5e5]">
                  {rows.map((r, i) => (
                    <tr key={i} className="hover:bg-[#f9f9f9]">
                      {table === 'companies' && (
                        <>
                          <td className="py-2.5 pr-4 font-semibold">
                            <button
                              type="button"
                              onClick={() => onOpenCompany(String(r.slug))}
                              className="text-[#121212] hover:text-[#e3120b] cursor-pointer"
                            >
                              {String(r.name)}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-[#555555]">
                            {String(r.macroDomain)} / {String(r.subSector)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-data text-[#0f6e6a]">
                            {String(r.bmCoveragePct)}%
                          </td>
                          <td className="py-2.5 px-3 text-right font-data">
                            {String(r.claimCount)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-data">
                            {String(r.comparableCount)} / {String(r.signalCount)}
                          </td>
                        </>
                      )}
                      {table === 'claims' && (
                        <>
                          <td className="py-2.5 pr-4 whitespace-nowrap font-semibold">
                            <button
                              type="button"
                              onClick={() => onOpenCompany(String(r.companySlug))}
                              className="hover:text-[#e3120b] cursor-pointer"
                            >
                              {String(r.companySlug)}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 font-data text-[#0f6e6a] whitespace-nowrap">
                            {String(r.claimType)}
                          </td>
                          <td className="py-2.5 px-3 text-[#222222] max-w-xl">
                            {String(r.claimText)}
                          </td>
                          <td className="py-2.5 pl-3 font-data text-[#666666] whitespace-nowrap">
                            {String(r.artifactSha256 || '—')} · {String(r.batch)}
                          </td>
                        </>
                      )}
                      {table === 'comparables' && (
                        <>
                          <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onOpenCompany(String(r.usCompanySlug))}
                              className="hover:text-[#e3120b] cursor-pointer"
                            >
                              {String(r.usCompanySlug)}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#121212] whitespace-nowrap">
                            {String(r.chinaCompanySlug)}
                          </td>
                          <td className="py-2.5 px-3 font-data text-[#555555] whitespace-nowrap">
                            {String(r.relationType)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-data text-[#0f6e6a] whitespace-nowrap">
                            {String(r.productSimilarity)} / {String(r.customerSimilarity)} / {String(r.pricingSimilarity)}
                          </td>
                          <td className="py-2.5 pl-3 text-[#444444] max-w-md">
                            {String(r.rationale)}
                          </td>
                        </>
                      )}
                      {table === 'rag_chunks' && (
                        <>
                          <td className="py-2.5 pr-4 font-data text-[#666666] whitespace-nowrap">
                            {String(r.chunkId)}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className="font-semibold text-[#121212]">{String(r.companyName)}</span>
                            <span className="ml-1.5 font-data text-[#0f6e6a]">{String(r.sourceType)}</span>
                          </td>
                          <td className="py-2.5 px-3 text-[#333333] max-w-xl">
                            <span className="font-medium">{String(r.title)}</span> — {String(r.preview)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-data">
                            {String(r.evidenceCount)}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        /* Baseline Redundancy Audit Report */
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-6 border-b border-[#e5e5e5]">
            <div>
              <p className="text-xs text-[#666666]">上游 Base64 错编文件</p>
              <p className="font-data text-3xl font-semibold text-[#e3120b]">
                {auditMetrics.base64CorruptedFiles.length}
              </p>
              <p className="text-xs text-[#666666]">含 15 个核心 app/*.py</p>
            </div>
            <div>
              <p className="text-xs text-[#666666]">重复批处理脚本</p>
              <p className="font-data text-3xl font-semibold text-[#121212]">
                {auditMetrics.seedScripts.length + auditMetrics.checkScripts.length}
              </p>
              <p className="text-xs text-[#666666]">
                {auditMetrics.seedScripts.length} seed + {auditMetrics.checkScripts.length} check → 已收口为 1 条管道
              </p>
            </div>
            <div>
              <p className="text-xs text-[#666666]">单文件 public.py 行数</p>
              <p className="font-data text-3xl font-semibold text-[#b45f06]">
                {auditMetrics.publicPyLines.toLocaleString()}
              </p>
              <p className="text-xs text-[#666666]">
                + {auditMetrics.legacyTemplates.length} 旧模板 / {auditMetrics.publicTemplates.length} 新模板双轨
              </p>
            </div>
            <div>
              <p className="text-xs text-[#666666]">上游 ORM 表 / 迁移</p>
              <p className="font-data text-3xl font-semibold text-[#0f6e6a]">
                {auditMetrics.ormTablesCount} / {auditMetrics.migrationsCount}
              </p>
              <p className="text-xs text-[#666666]">已接入统一 RAG 切片层</p>
            </div>
          </div>

          <div className="divide-y divide-[#e5e5e5] border-t border-[#121212]">
            {auditReport.map((item) => (
              <article key={item.id} className="py-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-3 space-y-1">
                  <div className="flex items-center gap-2 font-data text-xs">
                    <span className="font-bold text-[#121212]">{item.id}</span>
                    <span>·</span>
                    <span
                      className={
                        item.severity === 'CRITICAL'
                          ? 'text-[#e3120b] font-semibold'
                          : item.severity === 'HIGH'
                            ? 'text-[#b45f06] font-semibold'
                            : 'text-[#666666]'
                      }
                    >
                      {item.severity}
                    </span>
                  </div>
                  <p className="text-xs text-[#666666]">{item.category}</p>
                  <p className="text-xs font-data text-[#0f6e6a] font-semibold">
                    {item.status === 'RESOLVED_IN_V2' ? '已在重构分支收口' : '待上游合并'}
                  </p>
                </div>
                <div className="lg:col-span-9 space-y-2">
                  <h3 className="font-editorial text-lg font-bold text-[#121212]">{item.title}</h3>
                  <p className="text-sm text-[#444444] leading-relaxed">
                    <strong className="text-[#121212]">基线证据：</strong>
                    {item.baselineEvidence}
                  </p>
                  <p className="text-sm text-[#0f6e6a] leading-relaxed">
                    <strong>优化落地：</strong>
                    {item.optimizationAction}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {/* Expandable Exact List of 26 Base64 Corrupted Files */}
          <div className="p-5 bg-[#f5f5f5] border border-[#e5e5e5] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#121212]">
                上游仓库 26 个 Base64 错编文件实测清单（可一键核查修复）
              </h3>
              <button
                type="button"
                onClick={() => setShowCorruptedList((v) => !v)}
                className="text-xs font-semibold text-[#e3120b] hover:underline cursor-pointer"
              >
                {showCorruptedList ? '收起清单' : '展开全部 26 个路径'}
              </button>
            </div>
            {showCorruptedList && (
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 font-data text-xs text-[#333333]">
                {auditMetrics.base64CorruptedFiles.map((fp) => (
                  <li key={fp}>{fp}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
