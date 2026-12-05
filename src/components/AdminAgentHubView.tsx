import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Cpu,
  Play,
  Plus,
  RefreshCw,
  Save,
  Server,
  ShieldAlert,
  Sparkles,
  Terminal,
  Trash2,
  Wrench,
} from 'lucide-react';
import { siteAgentsApi } from '../lib/apiClient';
import { useLocale } from '../lib/i18n';
import type {
  AgentRuntimeHarness,
  ModelAdapterSlotId,
  ModelProviderProtocol,
  OrchestratorRunMode,
  SiteAgentRunRecord,
  SiteOrchestratorConfig,
  SiteOrchestratorPayload,
  SubAgentId,
} from '../types/starace';

interface AdminAgentHubViewProps {
  onDataUpdated: () => Promise<void>;
}

export const AdminAgentHubView: React.FC<AdminAgentHubViewProps> = ({ onDataUpdated }) => {
  const { t, locale } = useLocale();
  const [payload, setPayload] = useState<SiteOrchestratorPayload | null>(null);
  const [draftConfig, setDraftConfig] = useState<SiteOrchestratorConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningKey, setRunningKey] = useState<string | null>(null);
  const [pingingSlot, setPingingSlot] = useState<ModelAdapterSlotId | null>(null);
  const [pingingProviderId, setPingingProviderId] = useState<string | null>(null);
  const [activeRun, setActiveRun] = useState<SiteAgentRunRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Custom Model Provider Registry form state (strictly binds server-side env var name; never stores raw API keys)
  const [provName, setProvName] = useState('');
  const [provProtocol, setProvProtocol] = useState<ModelProviderProtocol>('openai_compatible');
  const [provBaseUrl, setProvBaseUrl] = useState('https://openrouter.ai/api/v1');
  const [provDefaultModel, setProvDefaultModel] = useState('anthropic/claude-sonnet-4');
  const [provEnvVar, setProvEnvVar] = useState('OPENROUTER_API_KEY');
  const [provNotes, setProvNotes] = useState('');
  const [provBusy, setProvBusy] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await siteAgentsApi.getStatus();
      setPayload(data);
      setDraftConfig(data.config);
      if (data.runs.length > 0 && !activeRun) {
        setActiveRun(data.runs[0]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('加载失败', 'Load failed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [autopilotBusy, setAutopilotBusy] = useState(false);
  const [humanizeBusy, setHumanizeBusy] = useState(false);

  const handleRunAutoHumanize = async () => {
    setHumanizeBusy(true);
    setErrorMsg(null);
    try {
      const res = await siteAgentsApi.runAutoHumanize();
      const total = res.polishedCompanies + res.polishedClaims + res.polishedSignals;
      setNotice(
        total > 0
          ? `全库去 AI 味自动润色完成：优化 ${res.polishedCompanies} 家公司简介、${res.polishedClaims} 条论断与 ${res.polishedSignals} 条信号（原文引用 0 改动），文案健康均分 ${res.beforeHealth.avgScore} → ${res.afterHealth.avgScore}/100。`
          : `全库去 AI 味抽检通过：当前均分 ${res.afterHealth.avgScore}/100（通过率 ${res.afterHealth.passRatePct}%），暂未发现需要改写的套话。`,
      );
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '执行全库去 AI 味润色失败');
    } finally {
      setHumanizeBusy(false);
    }
  };

  const handleToggleAutopilotLive = async (nextEnabled: boolean, intervalMinutes?: number) => {
    setAutopilotBusy(true);
    setErrorMsg(null);
    try {
      const res = await siteAgentsApi.toggleAutopilot(
        nextEnabled,
        intervalMinutes ?? draftConfig?.scheduleIntervalMinutes ?? 120,
      );
      setDraftConfig(res.config);
      setPayload((prev) =>
        prev
          ? { ...prev, config: res.config, autopilotStatus: res.autopilotStatus }
          : prev,
      );
      setNotice(
        nextEnabled
          ? `已启动服务端 Autopilot 定时自治巡检（每 ${res.autopilotStatus?.intervalMinutes ?? 120} 分钟执行一轮）。`
          : '已暂停服务端 Autopilot 定时巡检定时器。',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '切换 Autopilot 失败');
    } finally {
      setAutopilotBusy(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!draftConfig) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await siteAgentsApi.updateConfig(draftConfig);
      setDraftConfig(res.config);
      await loadStatus();
      setNotice(
        t(
          '已保存模型 API 路由与多 Agent 编排配置（Autopilot 调度器已同步）。',
          'Saved model API routing & multi-agent orchestrator settings.',
        ),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('保存失败', 'Save failed'));
    } finally {
      setSaving(false);
    }
  };

  const handlePingSlot = async (slotId: ModelAdapterSlotId) => {
    setPingingSlot(slotId);
    setErrorMsg(null);
    try {
      const res = await siteAgentsApi.pingModel(slotId);
      setPayload((prev) =>
        prev
          ? {
              ...prev,
              adapters: prev.adapters.map((a) =>
                a.slotId === slotId
                  ? {
                      ...a,
                      lastPingStatus: res.status,
                      lastPingLatencyMs: res.latencyMs,
                      lastPingMessage: res.message,
                    }
                  : a,
              ),
            }
          : prev,
      );
      setNotice(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('连通性自检失败', 'Ping failed'));
    } finally {
      setPingingSlot(null);
    }
  };

  const handleRunOrchestrator = async (mode: OrchestratorRunMode, targetSubAgent?: SubAgentId) => {
    const key = targetSubAgent || `MASTER_${mode}`;
    setRunningKey(key);
    setErrorMsg(null);
    try {
      const res = await siteAgentsApi.runOrchestrator({ mode, targetSubAgent });
      setActiveRun(res.run);
      await loadStatus();
      await onDataUpdated();
      setNotice(
        t(
          `总控 Agent 执行完成（${res.run.id}）：站点健康分 ${res.run.siteHealthBefore} → ${res.run.siteHealthAfter}。`,
          `Supervisor Agent run completed (${res.run.id}): Site health ${res.run.siteHealthBefore} → ${res.run.siteHealthAfter}.`,
        ),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('执行失败', 'Run failed'));
    } finally {
      setRunningKey(null);
    }
  };

  const toggleSubAgent = (id: SubAgentId, field: 'enabled' | 'autoRemediateAllowed') => {
    setDraftConfig((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subAgents: prev.subAgents.map((a) => (a.id === id ? { ...a, [field]: !a[field] } : a)),
      };
    });
  };

  const setSubAgentModel = (id: SubAgentId, value: string) => {
    setDraftConfig((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subAgents: prev.subAgents.map((a) => {
          if (a.id !== id) return a;
          if (value.startsWith('custom:')) {
            return { ...a, customProviderId: value.slice('custom:'.length) };
          }
          return {
            ...a,
            modelSlot: value as ModelAdapterSlotId,
            customProviderId: undefined,
          };
        }),
      };
    });
  };

  const setSubAgentHarness = (id: SubAgentId, runtimeHarness: AgentRuntimeHarness) => {
    setDraftConfig((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subAgents: prev.subAgents.map((a) => (a.id === id ? { ...a, runtimeHarness } : a)),
      };
    });
  };

  const handleSaveCustomProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setProvBusy(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await siteAgentsApi.saveProvider({
        name: provName.trim(),
        protocol: provProtocol,
        baseUrl: provBaseUrl.trim(),
        defaultModel: provDefaultModel.trim(),
        apiKeyEnvVar: provEnvVar.trim().toUpperCase(),
        notes: provNotes.trim() || undefined,
      });
      setProvName('');
      setProvNotes('');
      setNotice(
        `已登记自定义供应商「${res.provider.name}」（服务端密钥环境变量：${res.provider.apiKeyEnvVar}）。`,
      );
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '保存供应商失败');
    } finally {
      setProvBusy(false);
    }
  };

  const handlePingCustomProvider = async (id: string) => {
    setPingingProviderId(id);
    setErrorMsg(null);
    try {
      const res = await siteAgentsApi.pingProvider(id);
      setNotice(res.message);
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '供应商连通测试失败');
    } finally {
      setPingingProviderId(null);
    }
  };

  const handleDeleteCustomProvider = async (id: string, name: string) => {
    setErrorMsg(null);
    try {
      await siteAgentsApi.deleteProvider(id);
      setNotice(`已移除自定义供应商「${name}」。`);
      await loadStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '删除供应商失败');
    }
  };

  if (loading && !payload) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 text-center text-sm text-[#6f6f6f]">
        {t('正在加载模型 API 适配层与站点总控 Agent 中枢...', 'Loading Model API Adapters & Multi-Agent Hub...')}
      </div>
    );
  }

  if (!payload || !draftConfig) return null;

  const {
    adapters,
    customProviders = [],
    harnesses = [],
    autopilotStatus,
    wiredPipelines = [],
    editorialVoice,
    telemetry,
    runs,
  } = payload;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#121212] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
            {t(
              'Inkstone 分层多 Agent 自治架构 · 底层模型 API 适配层 + 总控 Agent → 5 大专职 Sub-Agent',
              'Inkstone Hierarchical Multi-Agent Architecture · Model API Adapters + Supervisor → 5 Sub-Agents',
            )}
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#121212]">
            {t('模型 API 适配与站点自治 Agent 中枢', 'Model API Adapters & Autonomous Site Agent Hub')}
          </h1>
          <p className="text-sm text-[#555555] max-w-3xl">
            {t(
              '统一管理服务端模型 API 适配槽（严格通过服务端环境变量绑定，零前端密钥暴露），并由「站点总控 Agent」感知全站态势、按版块调度下游 5 大专职 Agent 实现自动采集、技术 RAG 复核、评论风控、认证分诊与快闪巡检。',
              'Manage server-side Model API adapter slots bound safely via environment variables, and orchestrate the Supervisor Agent over 5 specialized domain Sub-Agents.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={runningKey !== null}
            onClick={() => void handleRunOrchestrator('AUDIT_ONLY')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-[#131327] text-white hover:bg-[#272748] disabled:opacity-50 cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>
              {runningKey === 'MASTER_AUDIT_ONLY'
                ? t('总控巡检中...', 'Auditing...')
                : t('总控 Agent · 全站巡检审计', 'Supervisor · Full Audit')}
            </span>
          </button>
          <button
            type="button"
            disabled={runningKey !== null}
            onClick={() => void handleRunOrchestrator('AUTO_REMEDIATE')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {runningKey === 'MASTER_AUTO_REMEDIATE'
                ? t('总控自治执行中...', 'Auto-Remediating...')
                : t('总控 Agent · 一键自治修复', 'Supervisor · Auto-Remediate')}
            </span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 bg-[#ebf5f4] border-l-4 border-[#0f6e6a] text-xs text-[#121212] flex items-center justify-between gap-4">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-bold text-[#0f6e6a] hover:underline cursor-pointer"
          >
            {t('关闭', 'Dismiss')}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-[#fdeceb] border-l-4 border-[#e3120b] text-xs text-[#b80e08]">
          {errorMsg}
        </div>
      )}

      {/* Live Site Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          {
            label: t('全站健康分', 'Site Health'),
            value: `${telemetry.siteHealthScore}/100`,
            accent: telemetry.siteHealthScore >= 85 ? 'text-[#0f6e6a]' : 'text-[#e3120b]',
          },
          { label: t('入库公司', 'Companies'), value: telemetry.totalCompanies, accent: 'text-[#121212]' },
          { label: t('未核对初稿', 'Draft DDs'), value: telemetry.unverifiedDrafts, accent: 'text-[#b45f06]' },
          { label: t('分类漂移', 'Tax. Drift'), value: telemetry.taxonomyMismatches, accent: 'text-[#e3120b]' },
          { label: t('风险评论', 'Risky Cmt'), value: telemetry.flaggedComments, accent: 'text-[#e3120b]' },
          { label: t('待审认证', 'Pending Ver'), value: telemetry.pendingVerifications, accent: 'text-[#131327]' },
          { label: t('待审线索', 'Pending Tips'), value: telemetry.pendingTips, accent: 'text-[#131327]' },
          { label: t('未读私信', 'Unread DMs'), value: telemetry.unreadDmThreads, accent: 'text-[#6f6f6f]' },
        ].map((kpi) => (
          <div key={kpi.label} className="p-3 bg-[#f7f5f0] border border-[#dcd8cf]">
            <p className="text-[11px] text-[#6f6f6f]">{kpi.label}</p>
            <p className={`font-data text-xl font-bold mt-0.5 ${kpi.accent}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Live Wired Pipelines & Real Autopilot Runtime Status */}
      {(wiredPipelines.length > 0 || autopilotStatus || editorialVoice) && (
        <section
          data-testid="agent-wired-pipelines"
          className="border border-[#dcd8cf] bg-[#faf8f4] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#121212]">
                <CheckCircle2 className="w-4 h-4 text-[#0f6e6a]" />
                <span>底层管线实时联通状态（已接通 WF-07 / WF-06 / WF-05 / WF-00 / 去AI味 / 每日宝藏）</span>
              </span>
              {editorialVoice && (
                <span className="px-2 py-0.5 text-[10.5px] font-data font-bold bg-[#ebf5f4] text-[#0f6e6a] border border-[#0f6e6a]/30">
                  去AI味引擎 {editorialVoice.passRatePct}% 通过 · {editorialVoice.activeRuleCount} 条规则
                </span>
              )}
            </div>

            {autopilotStatus && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  data-testid="autopilot-status-badge"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-data text-[11px] font-bold border ${
                    autopilotStatus.active
                      ? 'bg-[#ebf5f4] text-[#0f6e6a] border-[#0f6e6a]/40'
                      : 'bg-white text-[#666] border-[#dcd8cf]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      autopilotStatus.active ? 'bg-[#0f6e6a] animate-pulse' : 'bg-[#aaa]'
                    }`}
                  />
                  <span>
                    {autopilotStatus.active
                      ? `Autopilot 运行中 · 每 ${autopilotStatus.intervalMinutes} 分钟 · 累计 ${autopilotStatus.totalAutopilotRuns} 次`
                      : 'Autopilot 定时调度已暂停'}
                  </span>
                </span>
                <select
                  aria-label="Autopilot 巡检周期"
                  value={draftConfig.scheduleIntervalMinutes}
                  onChange={(e) => {
                    const mins = Number(e.target.value);
                    setDraftConfig((prev) =>
                      prev ? { ...prev, scheduleIntervalMinutes: mins } : prev,
                    );
                    if (autopilotStatus.active) {
                      void handleToggleAutopilotLive(true, mins);
                    }
                  }}
                  className="px-2 py-1 text-[11px] font-data border border-[#121212] bg-white"
                >
                  <option value={30}>每 30 分钟</option>
                  <option value={60}>每 60 分钟</option>
                  <option value={120}>每 120 分钟</option>
                  <option value={360}>每 6 小时</option>
                </select>
                <button
                  type="button"
                  data-testid="autopilot-toggle-btn"
                  disabled={autopilotBusy}
                  onClick={() => void handleToggleAutopilotLive(!autopilotStatus.active)}
                  className={`px-3 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                    autopilotStatus.active
                      ? 'bg-white text-[#e3120b] border border-[#e3120b] hover:bg-[#fdeceb]'
                      : 'bg-[#0f6e6a] text-white hover:bg-[#0b5652]'
                  }`}
                >
                  {autopilotBusy
                    ? '切换中…'
                    : autopilotStatus.active
                      ? '暂停定时巡检'
                      : '启动 Autopilot'}
                </button>
                <button
                  type="button"
                  data-testid="auto-humanize-btn"
                  disabled={humanizeBusy}
                  onClick={() => void handleRunAutoHumanize()}
                  className="px-3 py-1 text-[11px] font-bold bg-[#131327] text-white hover:bg-[#2a2a4c] disabled:opacity-50 cursor-pointer"
                >
                  {humanizeBusy ? '正在润色全库…' : '一键全库去 AI 味润色'}
                </button>
              </div>
            )}
          </div>

          {wiredPipelines.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {wiredPipelines.map((pipe) => (
                <div
                  key={pipe.id}
                  className="bg-white border border-[#e4dfd4] px-3 py-2 text-[11px] space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-bold text-[#121212] truncate">{pipe.labelZh}</span>
                    <span
                      className={`px-1.5 py-0.5 text-[9.5px] font-bold shrink-0 ${
                        pipe.status === 'CONNECTED'
                          ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                          : 'bg-[#f1efe9] text-[#666]'
                      }`}
                    >
                      {pipe.status === 'CONNECTED' ? '已联通' : '待命'}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#666] leading-snug">{pipe.detailZh}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Section 1: Server-Side Model API Adapter Registry */}
      <section className="border border-[#121212] bg-white">
        <div className="px-5 py-4 bg-[#131327] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-[#ff8d88]" />
            <div>
              <h2 className="font-editorial text-lg font-bold">
                {t('底层模型 API 适配层（Server-Side Adapter Registry）', 'Model API Adapter Registry (Server-Side)')}
              </h2>
              <p className="text-[11.5px] text-white/75">
                {t(
                  '所有凭证均通过服务端环境变量或 Settings > Secrets 注入，后台仅配置路由槽位与执行连通性自检。',
                  'Credentials bind strictly via server environment variables (Settings > Secrets). Configure routing slots & run live health pings below.',
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5">
              <span className="text-white/75">{t('总控主模型:', 'Master Model:')}</span>
              <select
                value={
                  draftConfig.masterCustomProviderId
                    ? `custom:${draftConfig.masterCustomProviderId}`
                    : draftConfig.masterModelSlot
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setDraftConfig((prev) => {
                    if (!prev) return prev;
                    if (val.startsWith('custom:')) {
                      return { ...prev, masterCustomProviderId: val.slice('custom:'.length) };
                    }
                    return {
                      ...prev,
                      masterModelSlot: val as ModelAdapterSlotId,
                      masterCustomProviderId: undefined,
                    };
                  });
                }}
                className="px-2 py-1 bg-white text-[#121212] font-semibold"
              >
                <optgroup label="内置服务端适配槽">
                  {adapters.map((a) => (
                    <option key={a.slotId} value={a.slotId}>
                      {a.modelId} ({a.configured ? t('已就绪', 'Ready') : t('待配置', 'Unset')})
                    </option>
                  ))}
                </optgroup>
                {customProviders.length > 0 && (
                  <optgroup label="自定义模型供应商（直连 HTTP）">
                    {customProviders.map((cp) => (
                      <option key={cp.id} value={`custom:${cp.id}`}>
                        {cp.name} · {cp.defaultModel}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveConfig()}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#e3120b] text-white font-bold hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? t('保存中...', 'Saving...') : t('保存路由策略', 'Save Routing')}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-[#dcd8cf]">
          {adapters.map((adapter) => (
            <div key={adapter.slotId} className="bg-white p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-[#121212]">
                    {locale === 'en' ? adapter.labelEn : adapter.labelZh}
                  </p>
                  <span
                    className={`px-2 py-0.5 text-[10.5px] font-bold shrink-0 ${
                      adapter.configured
                        ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                        : 'bg-[#f1efe9] text-[#6f6f6f]'
                    }`}
                  >
                    {adapter.configured ? t('服务端已就绪', 'Env Ready') : t('未配置 Env', 'Env Unset')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 font-data text-[11px] text-[#555555]">
                  <span className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf]">
                    model: {adapter.modelId}
                  </span>
                  <span className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf]">
                    env: {adapter.envVarName}
                  </span>
                  {draftConfig.masterModelSlot === adapter.slotId && (
                    <span className="px-1.5 py-0.5 bg-[#e3120b] text-white font-bold">
                      {t('总控主力', 'Master Primary')}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#555555] leading-relaxed">
                  {locale === 'en' ? adapter.recommendedForEn : adapter.recommendedForZh}
                </p>
              </div>

              <div className="pt-2 border-t border-[#efede7] flex items-center justify-between gap-2">
                <span className="text-[11px] font-data text-[#6f6f6f] truncate">
                  {adapter.lastPingMessage
                    ? adapter.lastPingMessage
                    : adapter.capabilities.slice(0, 2).join(' · ')}
                </span>
                <button
                  type="button"
                  disabled={pingingSlot === adapter.slotId}
                  onClick={() => void handlePingSlot(adapter.slotId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold border border-[#121212] hover:bg-[#121212] hover:text-white shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${pingingSlot === adapter.slotId ? 'animate-spin' : ''}`} />
                  <span>{t('连通自检', 'Ping')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 1B: Custom Model Provider Registry (供应商版块) + Agent Runtime Harnesses (Claude Code / Codex / Pi) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          data-testid="custom-provider-registry"
          className="lg:col-span-7 border border-[#121212] bg-white"
        >
          <div className="px-5 py-3.5 bg-[#f7f5f0] border-b border-[#121212] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-[#e3120b]" />
              <div>
                <h2 className="font-editorial text-lg font-bold text-[#121212]">
                  {t('自定义模型供应商版块（地址 + 服务端密钥变量管理）', 'Custom Model Provider Registry')}
                </h2>
                <p className="text-[11.5px] text-[#555555]">
                  支持接入 OpenRouter、Anthropic、OpenAI、DeepSeek 或企业私有网关；出于生产安全规范，此处仅登记 Base URL 与服务端密钥环境变量名（真实密钥在服务端 Env / Secrets 中注入，永不落盘明文）。
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Add Provider Form */}
            <form
              onSubmit={handleSaveCustomProvider}
              className="p-4 bg-[#fcfbf8] border border-[#dcd8cf] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#121212] inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-[#e3120b]" />
                  <span>登记新模型供应商</span>
                </span>
                <span className="text-[10.5px] font-data text-[#0f6e6a]">
                  支持 HTTPS 公网网关 · SSRF 自动防内网穿透
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="block space-y-1 font-bold text-[#121212]">
                  <span>供应商名称（必填）</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={provName}
                    onChange={(e) => setProvName(e.target.value)}
                    placeholder="例如：OpenRouter / Claude 专线 / DeepSeek"
                    className="w-full px-2.5 py-1.5 font-normal border border-[#121212] bg-white"
                  />
                </label>

                <label className="block space-y-1 font-bold text-[#121212]">
                  <span>兼容协议</span>
                  <select
                    value={provProtocol}
                    onChange={(e) => setProvProtocol(e.target.value as ModelProviderProtocol)}
                    className="w-full px-2.5 py-1.5 font-normal border border-[#121212] bg-white"
                  >
                    <option value="openai_compatible">OpenAI Compatible (/v1/chat/completions)</option>
                    <option value="anthropic">Anthropic Messages (/v1/messages)</option>
                    <option value="gemini">Gemini REST API</option>
                  </select>
                </label>

                <label className="block space-y-1 font-bold text-[#121212] sm:col-span-2">
                  <span>API Base URL（必填，须以 https:// 开头）</span>
                  <input
                    type="url"
                    required
                    value={provBaseUrl}
                    onChange={(e) => setProvBaseUrl(e.target.value)}
                    placeholder="https://openrouter.ai/api/v1"
                    className="w-full px-2.5 py-1.5 font-data font-normal border border-[#121212] bg-white"
                  />
                </label>

                <label className="block space-y-1 font-bold text-[#121212]">
                  <span>默认调用模型 ID（必填）</span>
                  <input
                    type="text"
                    required
                    value={provDefaultModel}
                    onChange={(e) => setProvDefaultModel(e.target.value)}
                    placeholder="例如：anthropic/claude-sonnet-4"
                    className="w-full px-2.5 py-1.5 font-data font-normal border border-[#121212] bg-white"
                  />
                </label>

                <label className="block space-y-1 font-bold text-[#121212]">
                  <span>服务端密钥 Env 变量名（必填，大写字母+下划线）</span>
                  <input
                    type="text"
                    required
                    pattern="^[A-Z][A-Z0-9_]{2,60}$"
                    value={provEnvVar}
                    onChange={(e) => setProvEnvVar(e.target.value.toUpperCase())}
                    placeholder="OPENROUTER_API_KEY"
                    className="w-full px-2.5 py-1.5 font-data font-normal border border-[#121212] bg-white"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <input
                  type="text"
                  value={provNotes}
                  onChange={(e) => setProvNotes(e.target.value)}
                  placeholder="用途备注（选填，例如：深度尽调 / Claude Code 备用）"
                  className="flex-1 min-w-[200px] px-2.5 py-1.5 text-xs border border-[#dcd8cf] bg-white"
                />
                <button
                  type="submit"
                  disabled={provBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{provBusy ? '保存中...' : '登记供应商'}</span>
                </button>
              </div>
            </form>

            {/* Registered Providers List */}
            {customProviders.length === 0 ? (
              <p className="text-xs text-[#6f6f6f] py-3 text-center">
                尚未登记自定义模型供应商。添加后可在下方 5 大 Sub-Agent 中直接选择该供应商作为执行后端。
              </p>
            ) : (
              <div className="divide-y divide-[#efede7] border border-[#dcd8cf]">
                {customProviders.map((prov) => (
                  <div
                    key={prov.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-white"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#121212]">{prov.name}</span>
                        <span className="px-1.5 py-0.5 font-data text-[10px] bg-[#f7f5f0] border border-[#dcd8cf]">
                          {prov.protocol}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold ${
                            prov.configuredInEnv
                              ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                              : 'bg-[#fdf6dd] text-[#8a6d1d]'
                          }`}
                        >
                          {prov.configuredInEnv
                            ? `Env 已注入 (${prov.apiKeyEnvVar})`
                            : `待在服务端配置 ${prov.apiKeyEnvVar}`}
                        </span>
                      </div>
                      <p className="font-data text-[11px] text-[#555555] truncate">
                        {prov.baseUrl} · model: <strong>{prov.defaultModel}</strong>
                      </p>
                      {prov.lastPingMessage && (
                        <p className="font-data text-[10.5px] text-[#0f6e6a]">
                          自检结果：{prov.lastPingMessage}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={pingingProviderId === prov.id}
                        onClick={() => void handlePingCustomProvider(prov.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold border border-[#121212] hover:bg-[#121212] hover:text-white cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${pingingProviderId === prov.id ? 'animate-spin' : ''}`}
                        />
                        <span>连通测试</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCustomProvider(prov.id, prov.name)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-[#e3120b] border border-[#e3120b]/40 hover:bg-[#e3120b] hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>删除</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Agent Runtime Harnesses Architecture Panel (Claude Code / Codex / Pi Agent) */}
        <section
          data-testid="agent-harness-matrix"
          className="lg:col-span-5 border border-[#121212] bg-white"
        >
          <div className="px-5 py-3.5 bg-[#131327] text-white flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#ffd166]" />
            <div>
              <h2 className="font-editorial text-lg font-bold">
                {t('Agent 执行驱动层（Claude Code / Codex / Pi）', 'Agent Runtime Harnesses')}
              </h2>
              <p className="text-[11px] text-white/75">
                双层解耦架构：先选底层「模型/供应商」，再为每个 Sub-Agent 匹配最擅长的执行驱动（Harness）
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#efede7]">
            {harnesses.map((h) => (
              <div key={h.id} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#121212]">
                    {locale === 'en' ? h.nameEn : h.nameZh}
                  </span>
                  <span className="px-1.5 py-0.5 font-data text-[10px] font-bold bg-[#ebf5f4] text-[#0f6e6a]">
                    已适配就绪
                  </span>
                </div>
                <p className="text-[#555555] leading-relaxed">
                  {locale === 'en' ? h.strengthsEn : h.strengthsZh}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-data text-[10.5px] text-[#6f6f6f]">
                  <span className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf]">
                    {h.vendor}
                  </span>
                  <span>推荐模型：{h.recommendedModels.slice(0, 2).join(' / ')}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Section 2: Hierarchical Master -> 5 Sub-Agents Architecture & Dispatch */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-[#121212] pb-2">
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#121212]">
                {t('总控 Agent → 5 大版块专职 Sub-Agent 拓扑', 'Supervisor → 5 Domain Sub-Agents Topology')}
              </h2>
              <p className="text-xs text-[#6f6f6f]">
                {t(
                  '总控 Agent 负责态势感知与任务编排，按需调用各版块 Sub-Agent 执行采集、复核、风控与治理。',
                  'Supervisor plans based on live telemetry and dispatches specialized sub-agents per section.',
                )}
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold shrink-0">
              <input
                type="checkbox"
                checked={draftConfig.autopilotEnabled}
                onChange={(e) =>
                  setDraftConfig((prev) =>
                    prev ? { ...prev, autopilotEnabled: e.target.checked } : prev,
                  )
                }
              />
              <span>{t('定时自治巡检', 'Autopilot')}</span>
            </label>
          </div>

          <div className="space-y-3">
            {draftConfig.subAgents.map((agent) => (
              <div
                key={agent.id}
                className={`p-4 border transition-colors ${
                  agent.enabled
                    ? 'border-[#121212] bg-white'
                    : 'border-[#dcd8cf] bg-[#f7f5f0] opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Bot className="w-4 h-4 text-[#e3120b]" />
                      <h3 className="font-editorial text-base font-bold text-[#121212]">
                        {locale === 'en' ? agent.nameEn : agent.nameZh}
                      </h3>
                      <span className="px-1.5 py-0.5 text-[10.5px] font-bold bg-[#f7f5f0] border border-[#dcd8cf] text-[#3f3f3f]">
                        {locale === 'en' ? agent.sectionEn : agent.sectionZh}
                      </span>
                    </div>
                    <p className="text-xs text-[#555555] leading-relaxed">
                      {locale === 'en' ? agent.descriptionEn : agent.descriptionZh}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={runningKey !== null}
                    onClick={() =>
                      void handleRunOrchestrator(
                        agent.autoRemediateAllowed ? 'AUTO_REMEDIATE' : 'AUDIT_ONLY',
                        agent.id,
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold bg-[#131327] text-white hover:bg-[#e3120b] disabled:opacity-50 shrink-0 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>{runningKey === agent.id ? t('运行中', 'Running') : t('单独调度', 'Run')}</span>
                  </button>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#efede7] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agent.enabled}
                        onChange={() => toggleSubAgent(agent.id, 'enabled')}
                      />
                      <span>{t('启用', 'Enabled')}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agent.autoRemediateAllowed}
                        onChange={() => toggleSubAgent(agent.id, 'autoRemediateAllowed')}
                      />
                      <span>{t('允许自动修复', 'Auto-Remediate')}</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1">
                      <span className="text-[#6f6f6f]">{t('驱动:', 'Harness:')}</span>
                      <select
                        value={agent.runtimeHarness || 'native_starace'}
                        onChange={(e) =>
                          setSubAgentHarness(agent.id, e.target.value as AgentRuntimeHarness)
                        }
                        className="px-2 py-1 border border-[#121212] bg-[#f7f5f0] font-data text-[11px] font-semibold"
                      >
                        {(harnesses.length > 0
                          ? harnesses
                          : [
                              { id: 'native_starace', nameZh: 'StarRace 原生编排内核' },
                              { id: 'claude_code', nameZh: 'Claude Code 深度推理驱动' },
                              { id: 'openai_codex', nameZh: 'OpenAI Codex 批量工程驱动' },
                              { id: 'pi_agent', nameZh: 'Pi Agent 轻量极简插件驱动' },
                            ]
                        ).map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.nameZh}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="inline-flex items-center gap-1">
                      <span className="text-[#6f6f6f]">{t('模型/供应商:', 'Model:')}</span>
                      <select
                        value={
                          agent.customProviderId
                            ? `custom:${agent.customProviderId}`
                            : agent.modelSlot
                        }
                        onChange={(e) => setSubAgentModel(agent.id, e.target.value)}
                        className="px-2 py-1 border border-[#cccccc] bg-white font-data text-[11px]"
                      >
                        <optgroup label="内置服务端适配槽">
                          {adapters.map((a) => (
                            <option key={a.slotId} value={a.slotId}>
                              {a.modelId}
                            </option>
                          ))}
                        </optgroup>
                        {customProviders.length > 0 && (
                          <optgroup label="自定义模型供应商">
                            {customProviders.map((cp) => (
                              <option key={cp.id} value={`custom:${cp.id}`}>
                                {cp.name} ({cp.defaultModel})
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Execution Trace & History */}
        <section className="lg:col-span-6 space-y-4">
          <div className="border border-[#121212] bg-white p-5 space-y-5">
            <div className="pb-3 border-b border-[#dcd8cf] flex items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-bold text-[#121212]">
                {t('总控 Agent 编排执行追踪', 'Supervisor Agent Execution Trace')}
              </h2>
              {activeRun && (
                <span className="font-data text-xs font-bold text-[#0f6e6a]">
                  {activeRun.id} · {(activeRun.durationMs / 1000).toFixed(2)}s
                </span>
              )}
            </div>

            {!activeRun ? (
              <div className="py-12 text-center space-y-2">
                <p className="font-editorial text-lg font-bold text-[#121212]">
                  {t('尚未执行总控编排', 'No Orchestrator Run Yet')}
                </p>
                <p className="text-xs text-[#6f6f6f] max-w-md mx-auto">
                  {t(
                    '点击右上角「总控 Agent · 全站巡检审计」或「一键自治修复」，实时观察总控如何规划并调度 5 大专职 Sub-Agent 协同管理全站。',
                    'Click Full Audit or Auto-Remediate above to watch the Supervisor Agent coordinate all 5 specialized Sub-Agents.',
                  )}
                </p>
              </div>
            ) : (
              <>
                <div className="p-4 bg-[#f7f5f0] border-l-4 border-[#e3120b] space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-data text-[#6f6f6f]">
                    <span>
                      {t('规划来源', 'Planner')}: <strong className="text-[#121212]">{activeRun.plannerSource}</strong> ·{' '}
                      {activeRun.masterModel}
                    </span>
                    <span>
                      {t('健康分变化', 'Health Delta')}:{' '}
                      <strong className="text-[#0f6e6a]">
                        {activeRun.siteHealthBefore} → {activeRun.siteHealthAfter}
                      </strong>
                    </span>
                  </div>
                  <p className="text-xs text-[#121212] leading-relaxed">{activeRun.masterPlanSummary}</p>
                </div>

                <div className="space-y-2.5">
                  {activeRun.subReports.map((rep) => (
                    <div key={rep.agentId} className="p-3.5 border border-[#dcd8cf] bg-[#fcfbf8] space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          {rep.status === 'WARNING' ? (
                            <ShieldAlert className="w-4 h-4 text-[#b45f06]" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-[#0f6e6a]" />
                          )}
                          <span className="font-bold text-[#121212]">
                            {locale === 'en' ? rep.agentNameEn : rep.agentNameZh}
                          </span>
                          {rep.runtimeHarness && (
                            <span className="px-1.5 py-0.5 bg-[#131327] text-white font-data text-[10px] font-bold">
                              {rep.runtimeHarness}
                            </span>
                          )}
                          <span className="font-data text-[10.5px] text-[#6f6f6f]">
                            {rep.providerLabel ? `${rep.providerLabel} · ` : ''}
                            {rep.modelUsed}
                          </span>
                        </div>
                        <span className="font-data text-[11px] text-[#6f6f6f]">
                          {rep.durationMs}ms · {t('动作', 'Actions')} {rep.actionsTakenCount}
                        </span>
                      </div>

                      <p className="text-xs text-[#222222] leading-relaxed">{rep.summary}</p>

                      {rep.toolsInvoked && rep.toolsInvoked.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <span className="text-[10.5px] font-semibold text-[#6f6f6f]">工具调用：</span>
                          {rep.toolsInvoked.map((tool) => (
                            <span
                              key={tool}
                              className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf] font-data text-[10px] text-[#3f3f3f]"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      )}

                      {rep.actions.length > 0 && (
                        <ul className="space-y-1 pl-4 list-disc text-[11.5px] text-[#0f6e6a]">
                          {rep.actions.map((act, i) => (
                            <li key={i}>{act}</li>
                          ))}
                        </ul>
                      )}

                      {rep.recommendations.length > 0 && (
                        <ul className="space-y-1 pl-4 list-disc text-[11.5px] text-[#555555]">
                          {rep.recommendations.map((rec, i) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Persisted Run History */}
          <div className="border border-[#dcd8cf] bg-[#fcfbf8]">
            <div className="px-4 py-3 border-b border-[#dcd8cf] flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5 text-[#e3120b]" />
                {t(`总控调度历史 (${runs.length})`, `Supervisor Run History (${runs.length})`)}
              </span>
              <span className="font-data text-[#6f6f6f]">app-state.json</span>
            </div>
            {runs.length === 0 ? (
              <p className="p-4 text-xs text-[#6f6f6f]">{t('暂无历史记录。', 'No run history yet.')}</p>
            ) : (
              <div className="divide-y divide-[#efede7] max-h-[240px] overflow-y-auto">
                {runs.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveRun(r)}
                    className={`w-full text-left px-4 py-2.5 text-xs transition-colors cursor-pointer ${
                      activeRun?.id === r.id
                        ? 'bg-white border-l-[3px] border-l-[#e3120b]'
                        : 'hover:bg-[#f7f5f0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#121212]">
                        {r.mode === 'AUTO_REMEDIATE' ? t('自治修复', 'Auto-Remediate') : t('巡检审计', 'Audit')} ·{' '}
                        {r.subReports.length} Sub-Agents
                      </span>
                      <span className="font-data text-[10.5px] text-[#6f6f6f]">{r.createdAt}</span>
                    </div>
                    <p className="text-[11px] text-[#555555] line-clamp-1 mt-0.5">{r.masterPlanSummary}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
