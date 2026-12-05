import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import {
  PARTNER_CATEGORIES,
  PARTNER_CATEGORY_MAP,
  type AdminPartnerRecord,
  type PartnerCategory,
  type PartnerOpenApiSyncLog,
  type PartnerServiceOrder,
} from '../lib/partnerEcosystem';

interface AdminPartnersPayload {
  partners: AdminPartnerRecord[];
  orders: PartnerServiceOrder[];
  syncLogs: PartnerOpenApiSyncLog[];
  summary: {
    totalPartners: number;
    pendingReviews: number;
    activeApiKeys: number;
    activeOrders: number;
    totalOrders: number;
  };
}

export const AdminPartnersPanel: React.FC = () => {
  const [data, setData] = useState<AdminPartnersPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // One-time revealed API key after issuance
  const [newlyIssuedKey, setNewlyIssuedKey] = useState<{
    partnerName: string;
    apiKey: string;
  } | null>(null);

  // Platform-curated partner creation form ("平台代设")
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<PartnerCategory>('LEGAL');
  const [newCity, setNewCity] = useState('上海 / 北京');
  const [newTagline, setNewTagline] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newOfferingTitle, setNewOfferingTitle] = useState('');
  const [newOutcomeValue, setNewOutcomeValue] = useState('98%');
  const [newCaseTitle, setNewCaseTitle] = useState('');
  const [newCaseResult, setNewCaseResult] = useState('');

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const resp = await apiFetch('/api/admin/partners');
      if (!resp.ok) {
        const j = await resp.json().catch(() => ({}));
        setErrorMsg(j?.error || `加载三方服务商治理数据失败 (HTTP ${resp.status})`);
        return;
      }
      setData((await resp.json()) as AdminPartnersPayload);
    } catch {
      setErrorMsg('网络异常，未能加载三方服务商数据');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleIssueKey = async (partner: AdminPartnerRecord) => {
    setBusyId(partner.id);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/admin/partners/${encodeURIComponent(partner.id)}/api-key`, {
        method: 'POST',
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setErrorMsg(json?.error || '签发 API Key 失败');
        return;
      }
      setNewlyIssuedKey({ partnerName: partner.name, apiKey: json.apiKey });
      setNotice(`已为「${partner.name}」签发新的 Open API Key（明文仅展示一次，请妥善交付给服务商）。`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleRevokeKey = async (partner: AdminPartnerRecord) => {
    setBusyId(partner.id);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/admin/partners/${encodeURIComponent(partner.id)}/api-key`, {
        method: 'DELETE',
      });
      if (!resp.ok) {
        const json = await resp.json().catch(() => ({}));
        setErrorMsg(json?.error || '吊销 API Key 失败');
        return;
      }
      setNotice(`已立即吊销「${partner.name}」的 Open API 访问密钥。`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewDraft = async (
    partner: AdminPartnerRecord,
    decision: 'APPROVE' | 'REJECT',
  ) => {
    setBusyId(partner.id);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/admin/partners/${encodeURIComponent(partner.id)}/review`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          reviewNote:
            decision === 'APPROVE'
              ? '管理员已核验服务内容、量化指标与案例合规性，批准上线。'
              : '请补充可验证的脱敏交付数据后重新通过 API 提报。',
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setErrorMsg(json?.error || '审批操作失败');
        return;
      }
      setNotice(
        decision === 'APPROVE'
          ? `已审批通过「${partner.name}」的 API 提报草稿，最新版本已上线至外部产业生态网站。`
          : `已驳回「${partner.name}」的待审草稿，线上既有版本不受任何影响。`,
      );
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCurated = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('create');
    setErrorMsg(null);
    try {
      const resp = await apiFetch('/api/admin/partners', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          category: newCategory,
          city: newCity,
          verifiedBadge: '平台代设严选',
          profile: {
            tagline: newTagline,
            summary: newSummary,
            serviceRegions: newCity.split(/[\/、,\s]+/).filter(Boolean),
            serviceOfferings: [
              {
                title: newOfferingTitle,
                description: newSummary.slice(0, 180),
                deliverable: '标准化尽调与执行交付包',
                typicalCycle: '2-4 周',
                feeModel: '项目制 / 按里程碑结算',
              },
            ],
            serviceOutcomes: [
              {
                metricLabel: '核心交付达标率',
                metricValue: newOutcomeValue,
                benchmarkNote: '平台审核核验历史交付均值',
              },
            ],
            processStages: [
              { step: 1, title: '需求研判与方案确认', sla: 'T+1 工作日', description: '对齐项目边界、预算与时间表' },
              { step: 2, title: '执行交付与里程碑回写', sla: 'T+14 工作日', description: '按既定里程碑交付并同步至网站看板' },
            ],
            caseStudies: [
              {
                title: newCaseTitle,
                clientSector: '硬科技 / AI',
                challenge: '项目周期紧迫且需机构级专业合规支持。',
                execution: '专班团队驻场协作，按周同步关键节点。',
                verifiedResult: newCaseResult,
                year: '2026',
              },
            ],
          },
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setErrorMsg(json?.error || '创建平台代设服务商失败');
        return;
      }
      setShowCreate(false);
      setNewName('');
      setNewTagline('');
      setNewSummary('');
      setNewOfferingTitle('');
      setNewCaseTitle('');
      setNewCaseResult('');
      setNotice(`已通过「平台代设」上线新服务商：${json.partner.name}。`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="py-12 text-center text-sm text-[#666666]">
        正在加载第三方服务商与 Open API 治理控制台...
      </div>
    );
  }

  return (
    <div data-testid="admin-partners-panel" className="space-y-6">
      {/* Header & Summary KPIs */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#f7f5f0] border border-[#dcd8cf] p-4">
        <div className="space-y-1">
          <h2 className="font-editorial text-xl font-bold text-[#121212]">
            第三方服务商 Open API 审批门禁与 SaaS 履约监管
          </h2>
          <p className="text-xs text-[#555555]">
            支持「平台代设上线」与「三方 API 自助提报 → 待审隔离区 → 管理员审批发布」；在此签发/吊销独立 <code className="font-data">srp_live_*</code> 密钥。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-1.5 text-xs font-semibold border border-[#121212] bg-white hover:bg-[#f0ede6] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            刷新队列
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#131327] text-white hover:bg-[#2a2a4c] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            平台代设新服务商
          </button>
        </div>
      </div>

      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white border border-[#dcd8cf] p-3">
            <p className="text-[11px] text-[#666666]">已入驻服务商</p>
            <p className="font-data text-xl font-bold text-[#121212]">{data.summary.totalPartners}</p>
          </div>
          <div className="bg-white border border-[#dcd8cf] p-3">
            <p className="text-[11px] text-[#666666]">待审批 API 草稿</p>
            <p className="font-data text-xl font-bold text-[#e3120b]">{data.summary.pendingReviews}</p>
          </div>
          <div className="bg-white border border-[#dcd8cf] p-3">
            <p className="text-[11px] text-[#666666]">活跃 API Key</p>
            <p className="font-data text-xl font-bold text-[#0f6e6a]">{data.summary.activeApiKeys}</p>
          </div>
          <div className="bg-white border border-[#dcd8cf] p-3">
            <p className="text-[11px] text-[#666666]">进行中 SaaS 订单</p>
            <p className="font-data text-xl font-bold text-[#131327]">{data.summary.activeOrders}</p>
          </div>
          <div className="bg-white border border-[#dcd8cf] p-3">
            <p className="text-[11px] text-[#666666]">累计服务订单</p>
            <p className="font-data text-xl font-bold text-[#121212]">{data.summary.totalOrders}</p>
          </div>
        </div>
      )}

      {notice && (
        <div className="p-3.5 bg-[#ebf5f4] border border-[#0f6e6a]/40 text-xs text-[#121212] flex items-center justify-between gap-4">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold text-[#0f6e6a] hover:underline cursor-pointer"
          >
            关闭
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-[#fdeceb] border border-[#e3120b]/40 text-xs text-[#b30d08]">
          {errorMsg}
        </div>
      )}

      {/* One-time API key reveal banner */}
      {newlyIssuedKey && (
        <div
          data-testid="newly-issued-partner-key"
          className="p-4 bg-[#131327] text-white border border-[#121212] space-y-2"
        >
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-bold text-[#f7c948]">
              一次性明文密钥（{newlyIssuedKey.partnerName}）— 服务端仅保存加盐哈希，关闭后不可再次查看
            </span>
            <button
              type="button"
              onClick={() => setNewlyIssuedKey(null)}
              className="text-xs text-[#b9b9cc] hover:text-white cursor-pointer"
            >
              我已保存
            </button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 px-3 py-2 bg-black/40 font-data text-xs select-all break-all">
              {newlyIssuedKey.apiKey}
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(newlyIssuedKey.apiKey);
                setNotice('已复制 API Key 至剪贴板。');
              }}
              className="px-3 py-2 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              复制密钥
            </button>
          </div>
        </div>
      )}

      {/* Create Platform-Curated Partner Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateCurated}
          className="p-5 bg-white border-2 border-[#131327] space-y-3 text-xs"
        >
          <h3 className="font-editorial text-lg font-bold text-[#121212]">
            平台代设新服务商（直接发布至外部生态网站）
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              minLength={3}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="机构全称（如：华泰科创财税所）"
              className="px-3 py-2 border border-[#cccccc]"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as PartnerCategory)}
              className="px-3 py-2 border border-[#cccccc] bg-white"
            >
              {PARTNER_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.labelZh}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              placeholder="覆盖城市（如：北京 / 上海）"
              className="px-3 py-2 border border-[#cccccc]"
            />
          </div>
          <input
            type="text"
            required
            minLength={6}
            value={newTagline}
            onChange={(e) => setNewTagline(e.target.value)}
            placeholder="一句话核心定位（至少 6 字）"
            className="w-full px-3 py-2 border border-[#cccccc]"
          />
          <textarea
            rows={2}
            required
            minLength={16}
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            placeholder="机构服务简介（至少 16 字）"
            className="w-full px-3 py-2 border border-[#cccccc]"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={newOfferingTitle}
              onChange={(e) => setNewOfferingTitle(e.target.value)}
              placeholder="核心服务项目名称"
              className="px-3 py-2 border border-[#cccccc]"
            />
            <input
              type="text"
              required
              value={newOutcomeValue}
              onChange={(e) => setNewOutcomeValue(e.target.value)}
              placeholder="量化效果指标数值（如：98% / 20天）"
              className="px-3 py-2 border border-[#cccccc]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              minLength={4}
              value={newCaseTitle}
              onChange={(e) => setNewCaseTitle(e.target.value)}
              placeholder="代表脱敏案例标题"
              className="px-3 py-2 border border-[#cccccc]"
            />
            <input
              type="text"
              required
              minLength={4}
              value={newCaseResult}
              onChange={(e) => setNewCaseResult(e.target.value)}
              placeholder="案例量化交付结果"
              className="px-3 py-2 border border-[#cccccc]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-3 py-1.5 border border-[#cccccc] cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={busyId === 'create'}
              className="px-4 py-1.5 font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] cursor-pointer"
            >
              保存并上线
            </button>
          </div>
        </form>
      )}

      {/* Partner Governance List + Draft Review Gate */}
      <div className="border-t-2 border-[#121212] bg-white divide-y divide-[#dcd8cf]">
        {(data?.partners ?? []).map((partner) => (
          <div key={partner.id} className="p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#e3120b]">
                    {PARTNER_CATEGORY_MAP[partner.category]?.labelZh}
                  </span>
                  <span className="text-[#666666]">·</span>
                  <span className="font-editorial text-base font-bold text-[#121212]">
                    {partner.name}
                  </span>
                  <span className="font-data text-[#666666]">v{partner.publishedVersion}</span>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold ${
                      partner.reviewStatus === 'PENDING_REVIEW'
                        ? 'bg-[#fdeceb] text-[#e3120b]'
                        : partner.reviewStatus === 'REJECTED'
                          ? 'bg-[#fdf4ea] text-[#b45f06]'
                          : 'bg-[#ebf5f4] text-[#0f6e6a]'
                    }`}
                  >
                    {partner.reviewStatus === 'PENDING_REVIEW'
                      ? '待审批草稿'
                      : partner.reviewStatus === 'REJECTED'
                        ? '上次草稿已驳回'
                        : '线上已审批'}
                  </span>
                </div>
                <p className="text-xs text-[#444444]">线上定位：{partner.profile.tagline}</p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-data text-[#666666]">
                  <span>ID: {partner.id}</span>
                  <span>
                    API Key:{' '}
                    {partner.apiKeyActive && partner.apiKeyPrefix
                      ? partner.apiKeyPrefix
                      : '未签发'}
                  </span>
                  {partner.apiKeyLastUsedAt && (
                    <span>最近调用: {partner.apiKeyLastUsedAt.slice(0, 16).replace('T', ' ')}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === partner.id}
                  data-testid={`issue-key-${partner.slug}`}
                  onClick={() => void handleIssueKey(partner)}
                  className="px-3 py-1.5 text-xs font-semibold border border-[#121212] bg-white hover:bg-[#121212] hover:text-white inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {partner.apiKeyActive ? '轮换 API Key' : '签发 API Key'}
                </button>
                {partner.apiKeyActive && (
                  <button
                    type="button"
                    disabled={busyId === partner.id}
                    onClick={() => void handleRevokeKey(partner)}
                    className="px-2.5 py-1.5 text-xs font-semibold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    吊销
                  </button>
                )}
              </div>
            </div>

            {/* Pending Draft Staging Comparison & Approval Gate */}
            {partner.draftProfile && partner.reviewStatus === 'PENDING_REVIEW' && (
              <div
                data-testid={`pending-draft-${partner.slug}`}
                className="p-4 bg-[#fff9f7] border border-[#e3120b]/40 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#e3120b]">
                    <ShieldAlert className="w-4 h-4" />
                    <span>
                      收到第三方 Open API 提报新版本草稿（提交时间：
                      {partner.draftSubmittedAt?.slice(0, 16).replace('T', ' ')}）
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === partner.id}
                      data-testid={`approve-draft-${partner.slug}`}
                      onClick={() => void handleReviewDraft(partner, 'APPROVE')}
                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#0f6e6a] text-white hover:bg-[#0b524f] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      审批通过并上线
                    </button>
                    <button
                      type="button"
                      disabled={busyId === partner.id}
                      data-testid={`reject-draft-${partner.slug}`}
                      onClick={() => void handleReviewDraft(partner, 'REJECT')}
                      className="px-3 py-1.5 text-xs font-semibold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      驳回草稿
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-white p-3 border border-[#ece8df]">
                  <div className="space-y-1">
                    <p className="font-bold text-[#666666]">当前线上版本 (v{partner.publishedVersion})</p>
                    <p className="font-semibold text-[#121212]">{partner.profile.tagline}</p>
                    <p className="text-[#555555] line-clamp-2">{partner.profile.summary}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-[#e3120b]">待审 API 新草稿（已净化）</p>
                    <p className="font-semibold text-[#121212]">{partner.draftProfile.tagline}</p>
                    <p className="text-[#555555] line-clamp-2">{partner.draftProfile.summary}</p>
                    <p className="font-data text-[11px] text-[#0f6e6a]">
                      含 {partner.draftProfile.serviceOfferings.length} 项服务 ·{' '}
                      {partner.draftProfile.serviceOutcomes.length} 项量化效果 ·{' '}
                      {partner.draftProfile.caseStudies.length} 项案例
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Recent Open API Sync Audit Log */}
      {data && data.syncLogs.length > 0 && (
        <div className="bg-[#f8f7f4] border border-[#dcd8cf] p-4 space-y-2">
          <h3 className="text-xs font-bold text-[#121212]">
            Open API 同步与审批审计日志（最新 {Math.min(data.syncLogs.length, 10)} 条）
          </h3>
          <ul className="divide-y divide-[#e8e4dc] text-xs font-data">
            {data.syncLogs.slice(0, 10).map((log) => (
              <li key={log.id} className="py-1.5 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[#121212]">
                  <strong>[{log.action}]</strong> {log.partnerName} — {log.summary}
                </span>
                <span className="text-[11px] text-[#666666]">
                  {log.at.slice(0, 16).replace('T', ' ')}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
