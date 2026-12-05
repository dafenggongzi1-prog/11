import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Check, ExternalLink, Play, RefreshCw, Sparkles } from 'lucide-react';
import { apiFetch, collectTelemetryApi } from '../lib/apiClient';
import type {
  CollectModuleTelemetryPayload,
  CollectionCandidate,
  HarvesterModuleTelemetryItem,
  KnowledgeCompanyNode,
  WorkflowKind,
} from '../types/starace';

interface CollectionHubViewProps {
  companies: KnowledgeCompanyNode[];
  initialCompanySlug?: string;
  initialTopic?: string;
  onDataCommitted: () => Promise<void>;
  onJumpToRag: (query: string, companySlug: string) => void;
  onJumpToWorkflows?: () => void;
}

const STATUS_STYLE: Record<
  HarvesterModuleTelemetryItem['status'],
  { label: string; cls: string; dot: string }
> = {
  HEALTHY: { label: '运行正常', cls: 'bg-[#ebf5f4] text-[#0f6e6a] border-[#0f6e6a]/30', dot: 'bg-[#0f6e6a]' },
  PARTIAL: { label: '部分完成', cls: 'bg-[#fdf6dd] text-[#8a6d1d] border-[#e0b84c]', dot: 'bg-[#d9a416]' },
  IDLE: { label: '待命就绪', cls: 'bg-[#f1efe9] text-[#555] border-[#d6d1c6]', dot: 'bg-[#888]' },
  ERROR: { label: '调用异常', cls: 'bg-[#fdeceb] text-[#b80e08] border-[#e3120b]/40', dot: 'bg-[#e3120b]' },
};

export const CollectionHubView: React.FC<CollectionHubViewProps> = ({
  companies,
  initialCompanySlug,
  initialTopic,
  onDataCommitted,
  onJumpToRag,
  onJumpToWorkflows,
}) => {
  const [mode, setMode] = useState<'structured' | 'live'>('structured');
  const [telemetry, setTelemetry] = useState<CollectModuleTelemetryPayload | null>(null);
  const [telemetryLoading, setTelemetryLoading] = useState(true);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [runningModuleKind, setRunningModuleKind] = useState<string | null>(null);
  const [moduleNotice, setModuleNotice] = useState<string | null>(null);

  const loadTelemetry = useCallback(async () => {
    setTelemetryLoading(true);
    setTelemetryError(null);
    try {
      const data = await collectTelemetryApi.get();
      setTelemetry(data);
    } catch (err) {
      setTelemetryError(err instanceof Error ? err.message : '加载底层模块监控失败');
    } finally {
      setTelemetryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTelemetry();
  }, [loadTelemetry]);

  const handleQuickRunWorkflow = async (kind: WorkflowKind, moduleName: string) => {
    setRunningModuleKind(kind);
    setModuleNotice(null);
    setTelemetryError(null);
    try {
      const resp = await apiFetch('/api/workflows/run', {
        method: 'POST',
        body: JSON.stringify({ kind }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setTelemetryError(data?.error || `触发 ${moduleName} 失败`);
        return;
      }
      setModuleNotice(`已完成「${moduleName}」实时调度：${data.run?.summary || '执行完毕并刷新底层监控指标'}`);
      await onDataCommitted();
      await loadTelemetry();
    } catch {
      setTelemetryError(`调用「${moduleName}」时发生网络中断`);
    } finally {
      setRunningModuleKind(null);
    }
  };

  // Structured capture form state
  const [companySlug, setCompanySlug] = useState(
    initialCompanySlug || companies[0]?.slug || 'cursor'
  );
  const [recordKind, setRecordKind] = useState<'CLAIM' | 'SIGNAL'>('CLAIM');
  const [claimType, setClaimType] = useState('COST_STRUCTURE');
  const [signalType, setSignalType] = useState('PRICING_CHANGE');
  const [sourceClass, setSourceClass] = useState('PRICING_PAGE');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [quoteVerbatim, setQuoteVerbatim] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [dedupWarning, setDedupWarning] = useState<string | null>(null);
  const [commitResult, setCommitResult] = useState<{
    message: string;
    totalClaims: number;
    totalSignals: number;
    totalRagChunks: number;
    avgBmCoveragePct: number;
    companySlug: string;
  } | null>(null);

  // Live Gemini collector state
  const [liveTopic, setLiveTopic] = useState(
    initialTopic || '最新定价方案、企业级合规认证或重要产品发布'
  );
  const [liveUrl, setLiveUrl] = useState('');
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CollectionCandidate[]>([]);
  const [groundingSources, setGroundingSources] = useState<
    Array<{ title: string; uri: string }>
  >([]);
  const [committedIndices, setCommittedIndices] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (initialCompanySlug) setCompanySlug(initialCompanySlug);
    if (initialTopic) {
      setLiveTopic(initialTopic);
      setTitle(initialTopic.slice(0, 40));
    }
  }, [initialCompanySlug, initialTopic]);

  async function runDedupPrecheck() {
    if (!text.trim()) return;
    setDedupWarning(null);
    try {
      const resp = await apiFetch('/api/collect/dedup-check', {
        method: 'POST',
        body: JSON.stringify({ companySlug, text }),
      });
      const data = await resp.json();
      if (resp.ok && data.isDuplicate) {
        setDedupWarning(
          `语义去重提醒：与库内论断 ${data.matchedClaimId} 重合度达 ${Math.round(data.similarity * 100)}%，建议核实是否为重复信息。`
        );
      } else if (resp.ok) {
        setDedupWarning(
          `去重校验通过：与现有论断最高重合度仅 ${Math.round((data.similarity || 0) * 100)}%，可安全入库。`
        );
      }
    } catch {
      // Ignore precheck transient network errors
    }
  }

  async function handleStructuredSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setCommitResult(null);

    if (text.trim().length < 6) {
      setFormError('请填写至少 6 个字符的核验事实或动态信号内容。');
      return;
    }
    if (recordKind === 'SIGNAL' && title.trim().length < 4) {
      setFormError('动态信号必须填写至少 4 个字符的标题。');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await apiFetch('/api/collect/structured', {
        method: 'POST',
        body: JSON.stringify({
          companySlug,
          recordKind,
          claimType,
          signalType,
          sourceClass,
          title: title.trim() || `${companySlug} 核验补充`,
          text: text.trim(),
          quoteVerbatim: quoteVerbatim.trim() || undefined,
          sourceUrl: sourceUrl.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFormError(data.error || '入库失败');
        return;
      }

      await onDataCommitted();
      setCommitResult({
        message: `已写入统一数据库并自动刷新 RAG 索引与知识树（ID: ${data.created.id}）`,
        totalClaims: data.updatedCounts.totalClaims,
        totalSignals: data.updatedCounts.totalSignals,
        totalRagChunks: data.updatedCounts.totalRagChunks,
        avgBmCoveragePct: data.updatedCounts.avgBmCoveragePct,
        companySlug,
      });
      setTitle('');
      setText('');
      setQuoteVerbatim('');
      setSourceUrl('');
      setDedupWarning(null);
    } catch {
      setFormError('提交失败，请重试。');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLiveCollect(e: React.FormEvent) {
    e.preventDefault();
    setLiveError(null);
    setCandidates([]);
    setGroundingSources([]);
    setCommittedIndices({});

    if (!liveTopic.trim()) {
      setLiveError('请输入采集主题或目标问题。');
      return;
    }
    setLiveLoading(true);
    try {
      const resp = await apiFetch('/api/collect/live', {
        method: 'POST',
        body: JSON.stringify({
          companySlug,
          topic: liveTopic.trim(),
          targetUrl: liveUrl.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setLiveError(data.error || '联网核验采集失败');
        return;
      }
      setCandidates(data.candidates || []);
      setGroundingSources(data.groundingSources || []);
    } catch {
      setLiveError('联网采集请求失败，请检查网络连接。');
    } finally {
      setLiveLoading(false);
    }
  }

  async function commitCandidate(cand: CollectionCandidate, idx: number) {
    try {
      const resp = await apiFetch('/api/collect/structured', {
        method: 'POST',
        body: JSON.stringify({
          companySlug: cand.companySlug,
          recordKind: cand.recordKind,
          claimType: cand.claimType,
          signalType: cand.signalType,
          sourceClass: 'NEWSROOM',
          title: cand.title,
          text: cand.text,
          quoteVerbatim: cand.quoteVerbatim,
          sourceUrl: cand.sourceUrl,
          confidence: cand.confidence,
        }),
      });
      if (resp.ok) {
        setCommittedIndices((prev) => ({ ...prev, [idx]: true }));
        await onDataCommitted();
      }
    } catch {
      // handled cleanly by keeping button retryable
    }
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#121212] flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
            单一幂等采集管道 · 底层 8 大采集/研究/去AI味模块实时遥测 → 自动去重 → 增量写入 RAG 与知识树
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#121212]">
            采集入库与底层模块调用监控
          </h1>
          <p className="text-sm text-[#555555] max-w-3xl">
            直观查看 WF-07 全球 300 机构硬科技、WF-06 清科 Top50 中文渠道、WF-05 中美 VC、WF-00 早期 AI、Gemini 联网核验、券商/科研库及去 AI 味表达引擎的实时调用次数、入库量与耗时，同时支持结构化人工核验与联网补采。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadTelemetry()}
            disabled={telemetryLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#f7f5f0] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${telemetryLoading ? 'animate-spin' : ''}`} />
            <span>刷新模块遥测</span>
          </button>
          {onJumpToWorkflows && (
            <button
              type="button"
              onClick={onJumpToWorkflows}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>打开完整工作流编排 →</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Underlying Harvester Module Telemetry Monitor */}
      <section
        data-testid="collect-module-telemetry"
        className="border border-[#121212] bg-[#faf8f4] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dcd8cf] pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#e3120b]" />
            <h2 className="font-editorial text-lg font-bold text-[#121212]">
              底层各采集与质检模块实时运行状态
            </h2>
            {telemetry && (
              <span className="font-data text-xs text-[#6f6f6f]">
                活跃 {telemetry.activeModulesCount}/{telemetry.modules.length} · 正常 {telemetry.healthyModulesCount} · 累计工作流 {telemetry.totalWorkflowRuns} 次
              </span>
            )}
          </div>
          {telemetry?.editorialVoice && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold bg-[#ebf5f4] text-[#0f6e6a] border border-[#0f6e6a]/30">
              <Sparkles className="w-3 h-3" />
              <span>
                去AI味底引擎：{telemetry.editorialVoice.activeRuleCount} 条规则 · 通过率 {telemetry.editorialVoice.passRatePct}% · 均分 {telemetry.editorialVoice.avgScore}
              </span>
            </div>
          )}
        </div>

        {moduleNotice && (
          <div className="p-3 bg-[#ebf5f4] border-l-4 border-[#0f6e6a] text-xs text-[#121212] flex items-center justify-between gap-3">
            <span>{moduleNotice}</span>
            <button
              type="button"
              onClick={() => setModuleNotice(null)}
              className="font-bold text-[#0f6e6a] cursor-pointer"
            >
              关闭
            </button>
          </div>
        )}

        {telemetryError && (
          <div className="p-3 bg-[#fdeceb] border-l-4 border-[#e3120b] text-xs text-[#b80e08]">
            {telemetryError}
          </div>
        )}

        {telemetry ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {telemetry.modules.map((mod) => {
              const st = STATUS_STYLE[mod.status] || STATUS_STYLE.IDLE;
              const isBusy = runningModuleKind === mod.workflowKind;
              return (
                <div
                  key={mod.moduleId}
                  data-testid={`harvester-module-card-${mod.code}`}
                  className="bg-white border border-[#dcd8cf] p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-data text-[10.5px] font-bold text-[#e3120b]">
                          {mod.code}
                        </span>
                        <h3 className="text-xs font-bold text-[#121212] leading-snug mt-0.5">
                          {mod.nameZh}
                        </h3>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold border shrink-0 ${st.cls}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        <span>{st.label}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1 font-data text-[11px] bg-[#faf8f4] border border-[#ece8df] p-2">
                      <div>
                        <div className="text-[10px] text-[#777]">调用</div>
                        <div className="font-bold text-[#121212]">{mod.totalRuns}次</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#777]">覆盖/入库</div>
                        <div className="font-bold text-[#0f6e6a]">{mod.totalCoveredRecords}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#777]">耗时</div>
                        <div className="font-bold text-[#444]">
                          {mod.lastDurationMs > 0 ? `${mod.lastDurationMs}ms` : '—'}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#555] leading-relaxed line-clamp-2">
                      {mod.summaryZh}
                    </p>

                    {mod.recentChannels && mod.recentChannels.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {mod.recentChannels.slice(0, 3).map((ch) => (
                          <span
                            key={ch.name}
                            className="px-1.5 py-0.5 text-[9.5px] font-data bg-[#f7f5f0] border border-[#e4dfd4] text-[#444]"
                          >
                            {ch.name} ({ch.accepted})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[#efede7] flex items-center justify-between gap-2 text-[10.5px]">
                    <span className="font-data text-[#777] truncate">
                      {mod.lastRunAt
                        ? `最近 ${mod.lastRunAt.replace('T', ' ').slice(5, 16)}`
                        : '基线常驻就绪'}
                    </span>
                    {mod.workflowKind ? (
                      <button
                        type="button"
                        disabled={runningModuleKind !== null}
                        onClick={() => void handleQuickRunWorkflow(mod.workflowKind!, mod.nameZh)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-bold bg-[#131327] text-white hover:bg-[#e3120b] disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        <Play className="w-2.5 h-2.5" />
                        <span>{isBusy ? '采集中…' : '立即调度'}</span>
                      </button>
                    ) : mod.code === 'LIVE-WEB' ? (
                      <button
                        type="button"
                        onClick={() => setMode('live')}
                        className="text-[10.5px] font-bold text-[#e3120b] hover:underline cursor-pointer shrink-0"
                      >
                        去联网补采 →
                      </button>
                    ) : (
                      <span className="font-data text-[#0f6e6a] font-semibold">
                        成功率 {mod.successRatePct}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-[#6f6f6f]">
            {telemetryLoading ? '正在读取底层采集模块实时遥测...' : '暂无遥测数据'}
          </div>
        )}
      </section>

      {/* Mode Switcher */}
      <div className="flex items-center gap-6 border-b border-[#e5e5e5]" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'structured'}
          onClick={() => setMode('structured')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            mode === 'structured'
              ? 'border-[#e3120b] text-[#121212] font-semibold'
              : 'border-transparent text-[#666666] hover:text-[#121212]'
          }`}
        >
          01. 结构化核验入库（实时同步 RAG 与知识树）
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'live'}
          onClick={() => setMode('live')}
          className={`pb-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            mode === 'live'
              ? 'border-[#e3120b] text-[#121212] font-semibold'
              : 'border-transparent text-[#666666] hover:text-[#121212]'
          }`}
        >
          02. Gemini 联网核验采集（Google Search / URL Context）
        </button>
      </div>

      {mode === 'structured' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleStructuredSubmit}
            className="lg:col-span-7 space-y-5 border border-[#e5e5e5] p-6 bg-white"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-xs font-semibold text-[#121212]">
                <span>目标公司</span>
                <select
                  value={companySlug}
                  onChange={(e) => setCompanySlug(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                >
                  {companies.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name} ({c.slug})
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5 text-xs font-semibold text-[#121212]">
                <span>写入数据类型</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRecordKind('CLAIM')}
                    className={`py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                      recordKind === 'CLAIM'
                        ? 'bg-[#121212] text-white border-[#121212]'
                        : 'bg-white text-[#555555] border-[#cccccc]'
                    }`}
                  >
                    核验论断 (Claim)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecordKind('SIGNAL')}
                    className={`py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                      recordKind === 'SIGNAL'
                        ? 'bg-[#121212] text-white border-[#121212]'
                        : 'bg-white text-[#555555] border-[#cccccc]'
                    }`}
                  >
                    动态信号 (Signal)
                  </button>
                </div>
              </div>
            </div>

            {recordKind === 'CLAIM' ? (
              <label className="block space-y-1.5 text-xs font-semibold text-[#121212]">
                <span>论断类型（将自动映射至对应 BM-DNA 商业模式维度）</span>
                <select
                  value={claimType}
                  onChange={(e) => setClaimType(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                >
                  <option value="COST_STRUCTURE">COST_STRUCTURE — 成本结构 / 算力消耗</option>
                  <option value="UNIT_ECONOMICS">UNIT_ECONOMICS — 单经济模型 / 毛利</option>
                  <option value="PRICING">PRICING — 定价与分层套餐</option>
                  <option value="REVENUE">REVENUE — ARR / 营收披露</option>
                  <option value="MOAT">MOAT — 技术壁垒与护城河</option>
                  <option value="CUSTOMER">CUSTOMER — 标杆客户与留存</option>
                  <option value="GTM">GTM — 获客渠道与增长策略</option>
                  <option value="PRODUCT">PRODUCT — 核心产品能力</option>
                </select>
              </label>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 text-xs font-semibold text-[#121212]">
                  <span>信号类型</span>
                  <select
                    value={signalType}
                    onChange={(e) => setSignalType(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                  >
                    <option value="PRICING_CHANGE">PRICING_CHANGE（调价）</option>
                    <option value="PRODUCT_LAUNCH">PRODUCT_LAUNCH（产品发布）</option>
                    <option value="FUNDING">FUNDING（融资动态）</option>
                    <option value="STATUS_CHANGE">STATUS_CHANGE（并购/状态变化）</option>
                  </select>
                </label>
                <label className="block space-y-1.5 text-xs font-semibold text-[#121212]">
                  <span>来源类别</span>
                  <select
                    value={sourceClass}
                    onChange={(e) => setSourceClass(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                  >
                    <option value="PRICING_PAGE">PRICING_PAGE</option>
                    <option value="NEWSROOM">NEWSROOM</option>
                    <option value="GITHUB_RELEASES">GITHUB_RELEASES</option>
                    <option value="BLOG">BLOG</option>
                  </select>
                </label>
              </div>
            )}

            <label className="block space-y-1.5 text-xs font-semibold text-[#121212]">
              <span>{recordKind === 'SIGNAL' ? '信号标题（必填）' : '条目摘要标题（选填）'}</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：Cursor 公布企业版单席位推理成本优化与年度定价调整"
                className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white focus:border-[#121212] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-semibold text-[#121212]">
              <span>核验陈述正文（必填，至少 6 字符）</span>
              <textarea
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="用客观、可复核的语言陈述具体商业事实、数字与时间点..."
                className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white focus:border-[#121212] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-xs font-semibold text-[#121212]">
                <span>原文逐字引述（Evidence Quote）</span>
                <input
                  type="text"
                  value={quoteVerbatim}
                  onChange={(e) => setQuoteVerbatim(e.target.value)}
                  placeholder="粘贴官网或公告原文片段"
                  className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white focus:border-[#121212] focus:outline-none"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-semibold text-[#121212]">
                <span>来源 URL</span>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white focus:border-[#121212] focus:outline-none"
                />
              </label>
            </div>

            {dedupWarning && (
              <p className="text-xs text-[#0f6e6a] bg-[#ebf5f4] px-3 py-2 border border-[#cfe5e3]">
                {dedupWarning}
              </p>
            )}
            {formError && (
              <p role="alert" className="text-xs text-[#b30d08] bg-[#fdeceb] px-3 py-2 border border-[#e3120b]">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? '正在入库并更新 RAG 索引...' : '核验入库并同步全链路'}
              </button>
              <button
                type="button"
                onClick={() => void runDedupPrecheck()}
                className="px-4 py-2.5 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#f5f5f5] transition-colors cursor-pointer"
              >
                语义去重预检
              </button>
            </div>
          </form>

          {/* Right: Pipeline Feedback & Cross-Module Impact */}
          <aside className="lg:col-span-5 bg-[#f5f5f5] border border-[#e5e5e5] p-6 space-y-4">
            <h2 className="font-editorial text-xl font-bold text-[#121212] border-b border-[#d4d4d4] pb-2.5">
              跨模块同步接线说明
            </h2>
            <ol className="space-y-3 text-sm text-[#444444]">
              <li>
                <strong className="text-[#121212]">01. 语义去重校验：</strong>
                提交前基于双语 Bigram Jaccard 相似度检索该公司已有论断，防止重复数据污染。
              </li>
              <li>
                <strong className="text-[#121212]">02. 持久化写入统一库：</strong>
                写入持久化层并自动生成 SHA-256 证据指纹，刷新页面不丢失。
              </li>
              <li>
                <strong className="text-[#121212]">03. BM-DNA 与知识树联动：</strong>
                若新增论断填补了 <span className="font-data">COST_STRUCTURE / UNIT_ECONOMICS</span> 等缺失类型，系统自动重算该公司 BM-DNA 覆盖率与知识树状态。
              </li>
              <li>
                <strong className="text-[#121212]">04. RAG 切片实时可检：</strong>
                新条目立即转化为可溯源 <span className="font-data">RagChunk</span>，无需重启即可在「RAG 研究」中召回引用。
              </li>
            </ol>

            {commitResult && (
              <div className="mt-4 p-4 bg-white border border-[#0f6e6a] space-y-2">
                <p className="text-xs font-semibold text-[#0f6e6a]">{commitResult.message}</p>
                <p className="font-data text-xs text-[#333333]">
                  当前库状态：{commitResult.totalClaims} 论断 · {commitResult.totalSignals} 信号 · {commitResult.totalRagChunks} RAG 块 · BM 均覆盖 {commitResult.avgBmCoveragePct}%
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onJumpToRag(
                      `查询 ${commitResult.companySlug} 最新入库的核验证据与商业模式变化`,
                      commitResult.companySlug
                    )
                  }
                  className="text-xs font-semibold text-[#e3120b] hover:underline cursor-pointer"
                >
                  立即在「RAG 研究」中验证召回 →
                </button>
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* Live Gemini Grounded Collection Panel */
        <div className="space-y-6">
          <form
            onSubmit={handleLiveCollect}
            className="bg-[#f5f5f5] border border-[#e5e5e5] p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <label className="md:col-span-3 space-y-1.5 text-xs font-semibold text-[#121212]">
              <span>目标公司</span>
              <select
                value={companySlug}
                onChange={(e) => setCompanySlug(e.target.value)}
                className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
              >
                {companies.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-4 space-y-1.5 text-xs font-semibold text-[#121212]">
              <span>采集主题 / 缺口维度</span>
              <input
                type="text"
                value={liveTopic}
                onChange={(e) => setLiveTopic(e.target.value)}
                placeholder="例如：最新定价变化、SOC2 合规、Series D 融资披露"
                className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
              />
            </label>

            <label className="md:col-span-3 space-y-1.5 text-xs font-semibold text-[#121212]">
              <span>指定抓取 URL（选填，启用 URL Context）</span>
              <input
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://example.com/pricing"
                className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
              />
            </label>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={liveLoading}
                className="w-full px-4 py-2 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {liveLoading ? '联网采集中...' : '执行联网采集'}
              </button>
            </div>
          </form>

          {liveError && (
            <div role="alert" className="p-4 bg-[#fdeceb] border border-[#e3120b] text-sm text-[#b30d08]">
              {liveError}
            </div>
          )}

          {candidates.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#121212] pb-2">
                <h2 className="font-editorial text-xl font-bold text-[#121212]">
                  待审候选采集条目 ({candidates.length})
                </h2>
                <span className="text-xs text-[#666666]">
                  经去重校验后可一键入库并同步至 RAG 索引
                </span>
              </div>

              <div className="divide-y divide-[#e5e5e5] border-b border-[#e5e5e5]">
                {candidates.map((cand, idx) => {
                  const committed = Boolean(committedIndices[idx]);
                  return (
                    <div key={idx} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-data text-[#666666]">
                          <span className="font-semibold text-[#121212]">{cand.recordKind}</span>
                          <span>·</span>
                          <span className="text-[#0f6e6a]">{cand.claimType}</span>
                          <span>·</span>
                          <span>置信度 {cand.confidence}</span>
                          {cand.isDuplicate && (
                            <>
                              <span>·</span>
                              <span className="text-[#b45f06] font-semibold">
                                {cand.duplicateReason}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-[#121212]">{cand.title}</p>
                        <p className="text-sm text-[#333333] leading-relaxed">{cand.text}</p>
                        {cand.quoteVerbatim && (
                          <blockquote className="text-xs text-[#555555] bg-[#f5f5f5] px-3 py-1.5 border border-[#e5e5e5] italic">
                            “{cand.quoteVerbatim}”
                          </blockquote>
                        )}
                        {cand.sourceUrl && (
                          <a
                            href={cand.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#0f6e6a] hover:underline"
                          >
                            {cand.sourceUrl}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <div className="shrink-0">
                        {committed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f6e6a]">
                            <Check className="w-4 h-4" />
                            已写入库与索引
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void commitCandidate(cand, idx)}
                            className="px-4 py-2 text-xs font-semibold bg-[#121212] text-white hover:bg-[#333333] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            确认入库
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {groundingSources.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <p className="text-xs font-semibold text-[#666666]">Gemini Grounding 溯源网页：</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {groundingSources.map((src, i) => (
                      <a
                        key={i}
                        href={src.uri}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0f6e6a] hover:underline"
                      >
                        {src.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
