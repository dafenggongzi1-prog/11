import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Lightbulb,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import {
  LEDGER_CATEGORY_LABELS,
  PERSONA_LABELS,
  SUGGESTION_CATEGORY_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../lib/pointsRules';
import type { AdminGovernancePayload } from '../types/starace';

type GovSubTab = 'verifications' | 'dd_requests' | 'tips' | 'suggestions' | 'members';

export const AdminGovernanceView: React.FC = () => {
  const [subTab, setSubTab] = useState<GovSubTab>('verifications');
  const [data, setData] = useState<AdminGovernancePayload>({
    users: [],
    verificationRequests: [],
    companyTips: [],
    memberSuggestions: [],
    ddReportRequests: [],
    recentLedger: [],
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Per-item review note inputs
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Manual points adjustment form
  const [adjustUserId, setAdjustUserId] = useState('');
  const [adjustDelta, setAdjustDelta] = useState('100');
  const [adjustReason, setAdjustReason] = useState('');

  const loadGovernance = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await apiFetch('/api/admin/governance');
      if (resp.ok) {
        const json = (await resp.json()) as AdminGovernancePayload;
        setData(json);
        if (!adjustUserId && json.users.length > 0) {
          const firstNormal = json.users.find((u) => u.role !== 'ADMIN') ?? json.users[0];
          setAdjustUserId(firstNormal.id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [adjustUserId]);

  useEffect(() => {
    void loadGovernance();
  }, [loadGovernance]);

  const pendingVerifications = data.verificationRequests.filter((r) => r.status === 'PENDING');
  const pendingTips = data.companyTips.filter((t) => t.status === 'PENDING');
  const memberSuggestions = data.memberSuggestions || [];
  const pendingSuggestions = memberSuggestions.filter((s) => s.status === 'RECEIVED');
  const ddRequests = data.ddReportRequests || [];
  const pendingDdRequests = ddRequests.filter((r) => r.status === 'PENDING');
  const totalPointsPool = data.users
    .filter((u) => u.role !== 'ADMIN')
    .reduce((sum, u) => sum + u.pointsBalance, 0);

  const handleReviewVerification = async (reqId: string, decision: 'APPROVED' | 'REJECTED') => {
    setBusyId(reqId);
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch(`/api/admin/verifications/${encodeURIComponent(reqId)}/review`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          reviewNote: reviewNotes[reqId] || undefined,
        }),
      });
      const resJson = await resp.json();
      if (!resp.ok) {
        setErrorMsg(resJson.error || '审批失败');
        return;
      }
      setNotice(
        decision === 'APPROVED'
          ? `已核验通过该身份认证申请${resJson.pointsAwarded ? `，并自动发放 +${resJson.pointsAwarded} 研究积分与站内通知` : ''}。`
          : '已退回该身份认证申请并发送站内信说明。',
      );
      await loadGovernance();
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadBusinessCard = async (reqId: string, fileName?: string) => {
    setErrorMsg(null);
    try {
      const resp = await apiFetch(
        `/api/admin/verifications/${encodeURIComponent(reqId)}/business-card`,
      );
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        setErrorMsg(err.error || '无法读取名片文件');
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || `business-card-${reqId}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setErrorMsg('读取名片附件时发生网络异常');
    }
  };

  const handleReviewTip = async (tipId: string, decision: 'ADOPTED' | 'ARCHIVED') => {
    setBusyId(tipId);
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch(`/api/admin/tips/${encodeURIComponent(tipId)}/review`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          reviewNote: reviewNotes[tipId] || undefined,
        }),
      });
      const resJson = await resp.json();
      if (!resp.ok) {
        setErrorMsg(resJson.error || '线索处理失败');
        return;
      }
      const autoDetail = resJson.autoIngested?.detailZh ? ` ${resJson.autoIngested.detailZh}` : '';
      setNotice(
        decision === 'ADOPTED'
          ? `已采纳该线索${resJson.pointsAwarded ? `，并向贡献者发放 +${resJson.pointsAwarded} 研究积分` : ''}。${autoDetail}`
          : '已将该线索归档。',
      );
      await loadGovernance();
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewSuggestion = async (
    suggestionId: string,
    status: 'PLANNED' | 'SHIPPED' | 'RECEIVED',
  ) => {
    setBusyId(suggestionId);
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch(`/api/admin/suggestions/${encodeURIComponent(suggestionId)}/review`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          editorialReply: reviewNotes[suggestionId] || undefined,
        }),
      });
      const resJson = await resp.json();
      if (!resp.ok) {
        setErrorMsg(resJson.error || '建议状态更新失败');
        return;
      }
      setNotice(
        status === 'SHIPPED'
          ? '已标记该会员建议为「已上线落地」，并自动向提议会员发送站内回执。'
          : status === 'PLANNED'
            ? '已将该会员建议纳入「产品排期」，并自动通知提议会员。'
            : '已更新该会员建议状态。',
      );
      await loadGovernance();
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewDdRequest = async (
    reqId: string,
    decision: 'APPROVED' | 'DELIVERED' | 'REJECTED',
  ) => {
    setBusyId(reqId);
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch(`/api/admin/dd-requests/${encodeURIComponent(reqId)}/review`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          reviewNote: reviewNotes[reqId] || undefined,
        }),
      });
      const resJson = await resp.json();
      if (!resp.ok) {
        setErrorMsg(resJson.error || '尽调申请批复失败');
        return;
      }
      setNotice(
        decision === 'APPROVED'
          ? '已批准该尽调报告申请并排期立项，已向申请人发送站内信通知。'
          : decision === 'DELIVERED'
            ? '已标记该尽调报告完成交付，已通知申请人查收。'
            : '已退回该尽调报告申请并发送站内信说明。',
      );
      await loadGovernance();
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('adjust');
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch('/api/admin/points/adjust', {
        method: 'POST',
        body: JSON.stringify({
          targetUserId: adjustUserId,
          delta: Number(adjustDelta),
          reason: adjustReason,
        }),
      });
      const resJson = await resp.json();
      if (!resp.ok) {
        setErrorMsg(resJson.error || '调账失败');
        return;
      }
      setAdjustReason('');
      setNotice(
        `人工调账成功：已为「${resJson.user?.displayName}」调整 ${Number(adjustDelta) > 0 ? `+${adjustDelta}` : adjustDelta} 积分（余额 ${resJson.user?.pointsBalance} 分），并已写入审计账本。`,
      );
      await loadGovernance();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header & KPI Strip */}
      <div className="pb-6 border-b border-[#121212] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
            Inkstone 会员资产与身份治理 · 实名认证 / 线索激励 / 积分账本
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#121212]">
            会员、实名认证与积分治理中心
          </h1>
          <p className="text-sm text-[#555555] max-w-2xl">
            统一人工核验创业者、投资人、产业专家与机构合伙人资料，采纳社区高价值公司线索，并对全站研究积分账本进行可审计调账。
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center shrink-0">
          <div className="px-4 py-2.5 bg-[#f7f5f0] border border-[#dcd8cf]">
            <p className="font-data text-xl font-bold text-[#121212]">{data.users.length}</p>
            <p className="text-[11px] text-[#6f6f6f]">注册账号</p>
          </div>
          <div className="px-4 py-2.5 bg-[#fdf6dd] border border-[#d4a017]">
            <p className="font-data text-xl font-bold text-[#8a6d1d]">
              {pendingVerifications.length}
            </p>
            <p className="text-[11px] text-[#8a6d1d]">待审认证</p>
          </div>
          <div className="px-4 py-2.5 bg-[#fdeceb] border border-[#e3120b]">
            <p className="font-data text-xl font-bold text-[#e3120b]">
              {pendingDdRequests.length}
            </p>
            <p className="text-[11px] text-[#8c1612]">待批尽调申请</p>
          </div>
          <div className="px-4 py-2.5 bg-[#fdf6dd] border border-[#d4a017]">
            <p className="font-data text-xl font-bold text-[#8a6d1d]">{pendingTips.length}</p>
            <p className="text-[11px] text-[#8a6d1d]">待采纳线索</p>
          </div>
          <div className="px-4 py-2.5 bg-[#f7f5f0] border border-[#dcd8cf]">
            <p className="font-data text-xl font-bold text-[#e3120b]">
              {totalPointsPool.toLocaleString()}
            </p>
            <p className="text-[11px] text-[#6f6f6f]">读者流通积分</p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3.5 bg-[#fdeceb] border border-[#e3120b] text-xs font-medium text-[#b80e08]">
          {errorMsg}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="p-3.5 bg-[#ebf5f4] border border-[#0f6e6a] text-xs text-[#121212] flex items-center justify-between gap-4"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-bold text-[#0f6e6a] hover:underline cursor-pointer"
          >
            关闭
          </button>
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex items-center gap-2 border-b border-[#121212] pb-2 overflow-x-auto no-scrollbar">
        {[
          {
            id: 'verifications' as const,
            label: `身份认证审批 (${pendingVerifications.length} 待办 / ${data.verificationRequests.length} 总计)`,
            icon: <ShieldCheck className="w-3.5 h-3.5" />,
          },
          {
            id: 'dd_requests' as const,
            label: `尽调报告申请批复 (${pendingDdRequests.length} 待办 / ${ddRequests.length} 总计)`,
            icon: <FileText className="w-3.5 h-3.5" />,
          },
          {
            id: 'tips' as const,
            label: `线索与纠错采纳 (${pendingTips.length} 待办 / ${data.companyTips.length} 总计)`,
            icon: <Lightbulb className="w-3.5 h-3.5" />,
          },
          {
            id: 'suggestions' as const,
            label: `会员建议箱 (${pendingSuggestions.length} 待办 / ${memberSuggestions.length} 总计)`,
            icon: <Coins className="w-3.5 h-3.5" />,
          },
          {
            id: 'members' as const,
            label: `全站会员与积分调账 (${data.users.length})`,
            icon: <Users className="w-3.5 h-3.5" />,
          },
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`gov-tab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#131327] text-white'
                  : 'bg-[#f7f5f0] text-[#3f3f3f] hover:text-[#121212]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#6f6f6f]">正在加载治理台数据...</div>
      ) : (
        <>
          {/* Panel 1: Role Verification Approvals */}
          {subTab === 'verifications' && (
            <div className="border-t border-[#121212] bg-white divide-y divide-[#dcd8cf]">
              {data.verificationRequests.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#6f6f6f]">暂无身份认证申请记录。</div>
              ) : (
                data.verificationRequests.map((req) => (
                  <div
                    key={req.id}
                    className={`p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5 ${
                      req.status !== 'PENDING' ? 'bg-[#fcfbf8]' : ''
                    }`}
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-editorial text-base font-bold text-[#121212]">
                          {req.userDisplayName}
                        </span>
                        <span className="font-data text-[#6f6f6f]">{req.userPhone}</span>
                        <span className="px-2 py-0.5 bg-[#131327] text-white text-[10.5px] font-bold">
                          申请角色：{PERSONA_LABELS[req.personaType]}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10.5px] font-bold ${
                            req.status === 'PENDING'
                              ? 'bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017]'
                              : req.status === 'APPROVED'
                                ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                                : 'bg-[#fdeceb] text-[#e3120b]'
                          }`}
                        >
                          {req.status === 'PENDING'
                            ? '待人工核验'
                            : req.status === 'APPROVED'
                              ? '已通过'
                              : '已退回'}
                        </span>
                        <span className="font-data text-[#888888]">{req.submittedAt}</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-[#f7f5f0] p-3 border border-[#dcd8cf]">
                        <div>
                          <span className="text-[#6f6f6f]">所属机构：</span>
                          <strong className="text-[#121212]">{req.organization}</strong>
                        </div>
                        <div>
                          <span className="text-[#6f6f6f]">职位头衔：</span>
                          <strong className="text-[#121212]">{req.title}</strong>
                        </div>
                        {req.workEmail && (
                          <div>
                            <span className="text-[#6f6f6f]">工作邮箱：</span>
                            <span className="font-data text-[#121212]">{req.workEmail}</span>
                          </div>
                        )}
                        <div>
                          <span className="text-[#6f6f6f]">关注赛道：</span>
                          <span className="text-[#121212]">{req.focusTracks}</span>
                        </div>
                      </div>

                      <p className="text-xs text-[#333333] leading-relaxed">{req.bio}</p>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        {req.businessCardFileName && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleDownloadBusinessCard(req.id, req.businessCardFileName)
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] transition-colors cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>查看/下载名片：{req.businessCardFileName}</span>
                            <Download className="w-3 h-3" />
                          </button>
                        )}
                        {req.businessCardUrl && (
                          <a
                            href={req.businessCardUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[#ebf5f4] border border-[#0f6e6a]/40 text-[#0f6e6a] hover:underline"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>电子名片链接</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {!req.businessCardFileName && !req.businessCardUrl && (
                          <span className="px-2 py-0.5 text-[11px] bg-[#f1efe9] text-[#6f6f6f]">
                            未附名片（历史记录）
                          </span>
                        )}
                        {req.proofUrl && (
                          <a
                            href={req.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f6e6a] hover:underline"
                          >
                            <span>核验佐证主页：{req.proofUrl}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {req.reviewNote && (
                        <p className="text-xs text-[#6f6f6f]">
                          审核记录（{req.reviewedAt} · {req.reviewedBy}）：{req.reviewNote}
                        </p>
                      )}
                    </div>

                    {req.status === 'PENDING' && (
                      <div className="w-full lg:w-72 space-y-2.5 shrink-0">
                        <input
                          type="text"
                          value={reviewNotes[req.id] || ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="审核备注（选填，退回时建议说明原因）"
                          className="w-full px-3 py-2 text-xs border border-[#121212] bg-white"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => void handleReviewVerification(req.id, 'APPROVED')}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold bg-[#0c6b3a] text-white hover:bg-[#09532d] disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>通过 (+150分)</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => void handleReviewVerification(req.id, 'REJECTED')}
                            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white disabled:opacity-50 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>退回</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Panel 1.5: Formal DD Report Requests Approval Queue */}
          {subTab === 'dd_requests' && (
            <div
              data-testid="admin-dd-requests-panel"
              className="border-t border-[#121212] bg-white divide-y divide-[#dcd8cf]"
            >
              {ddRequests.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#6f6f6f]">
                  暂无会员提交的专项尽调报告申请。
                </div>
              ) : (
                ddRequests.map((req) => (
                  <div
                    key={req.id}
                    data-testid={`admin-dd-req-${req.id}`}
                    className={`p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5 ${
                      req.status !== 'PENDING' ? 'bg-[#fcfbf8]' : ''
                    }`}
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-editorial text-base font-bold text-[#121212]">
                          {req.companyName}
                        </span>
                        <span className="font-data text-[#6f6f6f]">({req.companySlug})</span>
                        <span
                          className={`px-2 py-0.5 text-[10.5px] font-bold ${
                            req.urgency === 'URGENT'
                              ? 'bg-[#e3120b] text-white'
                              : 'bg-[#f7f5f0] border border-[#dcd8cf] text-[#3f3f3f]'
                          }`}
                        >
                          {req.urgency === 'URGENT' ? '加急立项 (48h)' : '标准排期'}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10.5px] font-bold ${
                            req.status === 'PENDING'
                              ? 'bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017]'
                              : req.status === 'APPROVED' || req.status === 'DELIVERED'
                                ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                                : 'bg-[#fdeceb] text-[#e3120b]'
                          }`}
                        >
                          {req.status === 'PENDING'
                            ? '待后台批复'
                            : req.status === 'APPROVED'
                              ? '已批准排期'
                              : req.status === 'DELIVERED'
                                ? '已交付'
                                : '已退回'}
                        </span>
                        <span className="text-[#555555]">
                          申请人：{req.userDisplayName} ({req.userPhone})
                        </span>
                        <span className="font-data text-[#888888]">{req.createdAt}</span>
                      </div>

                      <p className="text-sm text-[#222222] leading-relaxed bg-[#f7f5f0] p-3 border border-[#dcd8cf]">
                        <strong className="text-[#121212]">尽调需求：</strong>
                        {req.purpose || req.note}
                      </p>

                      {req.reviewNote && (
                        <p className="text-xs text-[#6f6f6f]">
                          批复记录（{req.reviewedAt} · {req.reviewedBy}）：{req.reviewNote}
                        </p>
                      )}
                    </div>

                    {(req.status === 'PENDING' || req.status === 'APPROVED') && (
                      <div className="w-full lg:w-76 space-y-2.5 shrink-0">
                        <input
                          type="text"
                          value={reviewNotes[req.id] || ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="批复意见 / 预计交付时间（将写入站内信）"
                          className="w-full px-3 py-2 text-xs border border-[#121212] bg-white"
                        />
                        <div className="flex items-center gap-2">
                          {req.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              data-testid={`approve-dd-req-${req.id}`}
                              onClick={() => void handleReviewDdRequest(req.id, 'APPROVED')}
                              className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold bg-[#0c6b3a] text-white hover:bg-[#09532d] disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>批准排期</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => void handleReviewDdRequest(req.id, 'DELIVERED')}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold bg-[#131327] text-white hover:bg-[#0f6e6a] disabled:opacity-50 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>标记交付</span>
                          </button>
                          {req.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => void handleReviewDdRequest(req.id, 'REJECTED')}
                              className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>退回</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Panel 2: Company Tips & Evidence Corrections */}
          {subTab === 'tips' && (
            <div className="border-t border-[#121212] bg-white divide-y divide-[#dcd8cf]">
              {data.companyTips.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#6f6f6f]">暂无线索与纠错投稿。</div>
              ) : (
                data.companyTips.map((tip) => (
                  <div
                    key={tip.id}
                    className={`p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5 ${
                      tip.status !== 'PENDING' ? 'bg-[#fcfbf8]' : ''
                    }`}
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-editorial text-base font-bold text-[#121212]">
                          {tip.companyName}
                        </span>
                        <span className="px-2 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf] font-bold text-[10.5px]">
                          {tip.tipKind === 'NEW_COMPANY' ? '新公司线索' : '证据纠错'}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10.5px] font-bold ${
                            tip.status === 'PENDING'
                              ? 'bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017]'
                              : tip.status === 'ADOPTED'
                                ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                                : 'bg-[#f1efe9] text-[#6f6f6f]'
                          }`}
                        >
                          {tip.status === 'PENDING'
                            ? `待审（采纳奖 +${tip.rewardPoints} 分）`
                            : tip.status === 'ADOPTED'
                              ? `已采纳 +${tip.rewardPoints} 分`
                              : '已归档'}
                        </span>
                        <span className="text-[#6f6f6f]">投稿人：{tip.userDisplayName}</span>
                        <span className="font-data text-[#888888]">{tip.createdAt}</span>
                      </div>

                      <p className="text-sm text-[#222222] leading-relaxed">{tip.summary}</p>
                      {tip.sourceUrl && (
                        <a
                          href={tip.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f6e6a] hover:underline"
                        >
                          <span>一手信源：{tip.sourceUrl}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {tip.reviewNote && (
                        <p className="text-xs text-[#6f6f6f]">处理备注：{tip.reviewNote}</p>
                      )}
                    </div>

                    {tip.status === 'PENDING' && (
                      <div className="w-full lg:w-72 space-y-2.5 shrink-0">
                        <input
                          type="text"
                          value={reviewNotes[tip.id] || ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [tip.id]: e.target.value }))
                          }
                          placeholder="编辑部采纳或归档备注（选填）"
                          className="w-full px-3 py-2 text-xs border border-[#121212] bg-white"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === tip.id}
                            onClick={() => void handleReviewTip(tip.id, 'ADOPTED')}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold bg-[#0c6b3a] text-white hover:bg-[#09532d] disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>采纳 (+{tip.rewardPoints}分)</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === tip.id}
                            onClick={() => void handleReviewTip(tip.id, 'ARCHIVED')}
                            className="px-3 py-2 text-xs font-semibold border border-[#121212] hover:bg-[#121212] hover:text-white disabled:opacity-50 cursor-pointer"
                          >
                            归档
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Panel 2.5: Member Product Suggestions Inbox */}
          {subTab === 'suggestions' && (
            <div className="space-y-4">
              <div className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] text-xs text-[#444444] flex flex-wrap items-center justify-between gap-3">
                <span>
                  会员在前台「会员中心 → 建议栏」提交建议后即时获得 +10 研究积分（每日上限 3 条）。在此处标记「纳入排期」或「已上线」将自动向提议会员发送站内回执。
                </span>
                <span className="font-data font-bold text-[#121212]">
                  待跟进 {pendingSuggestions.length} / 累计 {memberSuggestions.length}
                </span>
              </div>

              {memberSuggestions.length === 0 ? (
                <div className="p-10 text-center bg-[#f7f5f0] border border-[#dcd8cf] text-sm text-[#6f6f6f]">
                  暂无会员建议投稿记录。
                </div>
              ) : (
                memberSuggestions.map((sug) => (
                  <div
                    key={sug.id}
                    className="p-5 bg-white border border-[#121212] flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-base text-[#121212]">{sug.title}</span>
                        <span className="px-2 py-0.5 text-[10.5px] font-semibold bg-[#f1efe9] text-[#3f3f3f]">
                          {SUGGESTION_CATEGORY_LABELS[sug.category] || sug.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10.5px] font-bold ${
                            sug.status === 'SHIPPED'
                              ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                              : sug.status === 'PLANNED'
                                ? 'bg-[#eef3fa] text-[#1e375c]'
                                : 'bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017]'
                          }`}
                        >
                          {sug.status === 'SHIPPED'
                            ? '已上线落地'
                            : sug.status === 'PLANNED'
                              ? '已纳入排期'
                              : '已收悉待排期'}
                        </span>
                        <span className="text-[#6f6f6f]">提议人：{sug.userDisplayName}</span>
                        <span className="font-data text-[#0f6e6a] font-semibold">
                          +{sug.rewardPoints} 积分
                        </span>
                        <span className="font-data text-[#888888]">{sug.createdAt}</span>
                      </div>

                      <p className="text-sm text-[#222222] leading-relaxed">{sug.content}</p>
                      {sug.editorialReply && (
                        <p className="text-xs text-[#0f6e6a] bg-[#ebf5f4] px-3 py-1.5 border border-[#0f6e6a]/30">
                          编辑部回执：{sug.editorialReply}
                        </p>
                      )}
                    </div>

                    <div className="w-full lg:w-72 space-y-2.5 shrink-0">
                      <input
                        type="text"
                        value={reviewNotes[sug.id] || ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [sug.id]: e.target.value }))
                        }
                        placeholder="给提议会员的排期或上线说明（选填）"
                        className="w-full px-3 py-2 text-xs border border-[#121212] bg-white"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === sug.id || sug.status === 'PLANNED'}
                          onClick={() => void handleReviewSuggestion(sug.id, 'PLANNED')}
                          className="flex-1 px-3 py-2 text-xs font-bold bg-[#131327] text-white hover:bg-[#2a2a4a] disabled:opacity-45 cursor-pointer"
                        >
                          纳入排期
                        </button>
                        <button
                          type="button"
                          disabled={busyId === sug.id || sug.status === 'SHIPPED'}
                          onClick={() => void handleReviewSuggestion(sug.id, 'SHIPPED')}
                          className="flex-1 px-3 py-2 text-xs font-bold bg-[#0c6b3a] text-white hover:bg-[#09532d] disabled:opacity-45 cursor-pointer"
                        >
                          标记已上线
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Panel 3: All Members + Manual Points Adjustment + Site-Wide Audit Ledger */}
          {subTab === 'members' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* User Directory Table */}
                <section className="lg:col-span-8 space-y-3">
                  <h2 className="font-editorial text-xl font-bold text-[#121212]">
                    全站账号角色与积分一览 ({data.users.length})
                  </h2>
                  <div className="overflow-x-auto border-t-2 border-[#121212] bg-white">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#dcd8cf] bg-[#f7f5f0] text-[#6f6f6f]">
                          <th className="py-2.5 px-3 font-semibold">用户 / 账号</th>
                          <th className="py-2.5 px-3 font-semibold">会员等级</th>
                          <th className="py-2.5 px-3 font-semibold">职业认证</th>
                          <th className="py-2.5 px-3 font-semibold text-right">积分余额</th>
                          <th className="py-2.5 px-3 font-semibold text-right">已解锁深研</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#efede7]">
                        {data.users.map((u) => (
                          <tr key={u.id} className="hover:bg-[#fcfbf8]">
                            <td className="py-3 px-3">
                              <div className="font-bold text-[#121212]">{u.displayName}</div>
                              <div className="font-data text-[11px] text-[#6f6f6f]">
                                {u.phone} {u.email ? `· ${u.email}` : ''}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`px-1.5 py-0.5 text-[10.5px] font-bold ${
                                  u.role === 'ADMIN'
                                    ? 'bg-[#131327] text-white'
                                    : u.membershipTier === 'MEMBER'
                                      ? 'bg-[#e3120b] text-white'
                                      : 'bg-[#dcd8cf] text-[#3f3f3f]'
                                }`}
                              >
                                {u.role === 'ADMIN'
                                  ? '管理员'
                                  : u.membershipTier === 'MEMBER'
                                    ? u.membershipPlan || '正式会员'
                                    : '免费读者'}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-[#121212]">
                                {PERSONA_LABELS[u.personaType]}
                              </div>
                              <div className="text-[11px] text-[#6f6f6f]">
                                {VERIFICATION_STATUS_LABELS[u.verificationStatus]}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-data font-bold text-[#121212]">
                              {u.pointsBalance.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 text-right font-data text-[#6f6f6f]">
                              {u.unlockedDeepReports.length} 篇
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Manual Points Adjustment Form */}
                <form
                  onSubmit={handleAdjustPoints}
                  className="lg:col-span-4 p-5 bg-[#f7f5f0] border border-[#121212] space-y-4 self-start"
                >
                  <div className="flex items-center gap-2 border-b border-[#dcd8cf] pb-2.5">
                    <Coins className="w-4 h-4 text-[#e3120b]" />
                    <h2 className="font-editorial text-lg font-bold text-[#121212]">
                      人工积分调账（留痕审计）
                    </h2>
                  </div>

                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>选择目标账号</span>
                    <select
                      value={adjustUserId}
                      onChange={(e) => setAdjustUserId(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-normal border border-[#121212] bg-white"
                    >
                      {data.users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.displayName}（余额 {u.pointsBalance} 分）
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>调整额度（正数发放，负数扣减）</span>
                    <input
                      type="number"
                      required
                      value={adjustDelta}
                      onChange={(e) => setAdjustDelta(e.target.value)}
                      placeholder="例如：200 或 -50"
                      className="w-full px-3 py-2 text-sm font-data border border-[#121212] bg-white"
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>审计原因说明（必填，2-200 字）</span>
                    <textarea
                      required
                      minLength={2}
                      maxLength={200}
                      rows={3}
                      value={adjustReason}
                      onChange={(e) => setAdjustReason(e.target.value)}
                      placeholder="例如：专题共创活动特别奖励 / 补发线下沙龙积分"
                      className="w-full px-3 py-2 text-xs font-normal border border-[#121212] bg-white"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={busyId === 'adjust' || !adjustUserId}
                    className="w-full py-2.5 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {busyId === 'adjust' ? '正在入账...' : '确认执行积分调账'}
                  </button>
                </form>
              </div>

              {/* Site-wide Recent Audit Ledger */}
              <section className="space-y-3">
                <h2 className="font-editorial text-xl font-bold text-[#121212]">
                  全站积分变动审计账本（最近 {data.recentLedger.length} 条）
                </h2>
                <div className="border-t-2 border-[#121212] bg-white divide-y divide-[#dcd8cf]">
                  {data.recentLedger.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[#6f6f6f]">暂无全站积分流水。</div>
                  ) : (
                    data.recentLedger.map((entry) => (
                      <div
                        key={entry.id}
                        className="py-3 px-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-bold text-[#121212]">
                            {entry.userDisplayName || entry.userId}
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf] text-[10.5px]">
                            {LEDGER_CATEGORY_LABELS[entry.category] || entry.category}
                          </span>
                          <span className="text-[#3f3f3f]">{entry.title}</span>
                        </div>
                        <div className="flex items-center gap-4 font-data shrink-0">
                          <span
                            className={`font-bold ${
                              entry.delta > 0 ? 'text-[#0c6b3a]' : 'text-[#e3120b]'
                            }`}
                          >
                            {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                          </span>
                          <span className="text-[#6f6f6f]">余额 {entry.balanceAfter}</span>
                          <span className="text-[#888888]">{entry.createdAt}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
};
