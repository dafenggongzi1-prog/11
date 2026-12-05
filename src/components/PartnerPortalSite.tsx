import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Code2,
  FileCheck2,
  Globe2,
  KeyRound,
  Layers,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Terminal,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import {
  PARTNER_CATEGORIES,
  PARTNER_CATEGORY_MAP,
  PARTNER_ORDER_STAGES,
  PARTNER_ORDER_STAGE_INDEX,
  type PartnerCategory,
  type PartnerOrderStage,
  type PartnerServiceOrder,
  type PublicPartnerRecord,
} from '../lib/partnerEcosystem';
import type { PublicUser } from '../types/starace';

interface PartnerPortalSiteProps {
  currentUser: PublicUser | null;
  onReturnToMainSite: () => void;
}

type PortalViewTab = 'directory' | 'orders' | 'openapi';

const CATEGORY_ICONS: Record<PartnerCategory, React.ReactNode> = {
  GOV_PARK: <Building2 className="w-4 h-4" />,
  LEGAL: <Scale className="w-4 h-4" />,
  AUDIT: <FileCheck2 className="w-4 h-4" />,
  FA: <TrendingUp className="w-4 h-4" />,
  RECRUITING: <Users className="w-4 h-4" />,
};

export const PartnerPortalSite: React.FC<PartnerPortalSiteProps> = ({
  currentUser,
  onReturnToMainSite,
}) => {
  const [activeTab, setActiveTab] = useState<PortalViewTab>('directory');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | PartnerCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [partners, setPartners] = useState<PublicPartnerRecord[]>([]);
  const [orders, setOrders] = useState<PartnerServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Partner detail & SaaS demand modal
  const [inspectedPartner, setInspectedPartner] = useState<PublicPartnerRecord | null>(null);
  const [demandModalPartner, setDemandModalPartner] = useState<PublicPartnerRecord | null>(null);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>('');
  const [clientName, setClientName] = useState(currentUser?.displayName || '');
  const [clientCompany, setClientCompany] = useState('');
  const [clientContact, setClientContact] = useState(currentUser?.email || '');
  const [budgetRange, setBudgetRange] = useState('15-30 万 RMB / 政策兑现评估');
  const [requirementBrief, setRequirementBrief] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Tracking code lookup
  const [trackingQuery, setTrackingQuery] = useState('');

  // Open API v1 live sandbox state
  const [sandboxApiKey, setSandboxApiKey] = useState('');
  const [sandboxPartnerOrders, setSandboxPartnerOrders] = useState<PartnerServiceOrder[]>([]);
  const [sandboxOutput, setSandboxOutput] = useState<string>('');
  const [sandboxBusy, setSandboxBusy] = useState(false);
  const [syncOrderId, setSyncOrderId] = useState('');
  const [syncStage, setSyncStage] = useState<PartnerOrderStage>('ACCEPTED');
  const [syncProgressPct, setSyncProgressPct] = useState<number>(35);
  const [syncTitle, setSyncTitle] = useState('已通过 Open API 受理客户需求并指派项目总监');
  const [syncDetail, setSyncDetail] = useState('已完成初始尽调清单发送，将于 24 小时内安排启动会。');
  const [syncDeliverable, setSyncDeliverable] = useState('Kickoff-Checklist-v1.pdf');

  const loadPortalData = async (trackingCode?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [pResp, oResp] = await Promise.all([
        fetch('/api/public/partners'),
        apiFetch(
          trackingCode
            ? `/api/partners/orders?trackingCode=${encodeURIComponent(trackingCode)}`
            : '/api/partners/orders',
        ),
      ]);
      if (pResp.ok) {
        const pJson = await pResp.json();
        setPartners(pJson.partners || []);
      }
      if (oResp.ok) {
        const oJson = await oResp.json();
        setOrders(oJson.orders || []);
      }
    } catch {
      setErrorMsg('无法加载第三方产业生态服务数据，请稍后刷新。');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPortalData();
  }, []);

  const filteredPartners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return partners.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.profile.tagline.toLowerCase().includes(q) ||
        p.profile.summary.toLowerCase().includes(q) ||
        p.profile.serviceOfferings.some((o) => o.title.toLowerCase().includes(q))
      );
    });
  }, [partners, selectedCategory, searchQuery]);

  const openDemandForm = (partner: PublicPartnerRecord, offeringId?: string) => {
    setDemandModalPartner(partner);
    setSelectedOfferingId(offeringId || partner.profile.serviceOfferings[0]?.id || '');
    setNotice(null);
    setErrorMsg(null);
  };

  const handleSubmitDemand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demandModalPartner) return;
    setSubmittingOrder(true);
    setErrorMsg(null);
    try {
      const resp = await apiFetch('/api/partners/orders', {
        method: 'POST',
        body: JSON.stringify({
          partnerId: demandModalPartner.id,
          offeringId: selectedOfferingId || undefined,
          clientName,
          clientCompany,
          clientContact,
          budgetRange,
          requirementBrief,
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setErrorMsg(json?.error || '提交服务需求失败');
        return;
      }
      const created: PartnerServiceOrder = json.order;
      setDemandModalPartner(null);
      setRequirementBrief('');
      setNotice(
        `需求已提交至「${created.partnerName}」，追踪码 ${created.trackingCode}。服务商受理与执行进度将通过 Open API 实时同步至本看板。`,
      );
      setActiveTab('orders');
      await loadPortalData();
    } catch {
      setErrorMsg('网络异常，未能提交需求');
    } finally {
      setSubmittingOrder(false);
    }
  };

  // ---- Open API v1 Sandbox Calls ----
  const handleSandboxFetchMe = async () => {
    if (!sandboxApiKey.trim()) {
      setErrorMsg('请先粘贴由后台管理员签发的 srp_live_... API Key');
      return;
    }
    setSandboxBusy(true);
    setErrorMsg(null);
    try {
      const [meResp, ordResp] = await Promise.all([
        fetch('/api/open/v1/partners/me', {
          headers: { 'X-Partner-Api-Key': sandboxApiKey.trim() },
        }),
        fetch('/api/open/v1/partners/me/orders', {
          headers: { 'X-Partner-Api-Key': sandboxApiKey.trim() },
        }),
      ]);
      const meJson = await meResp.json().catch(() => ({}));
      const ordJson = await ordResp.json().catch(() => ({}));
      setSandboxOutput(JSON.stringify({ status: meResp.status, me: meJson, orders: ordJson }, null, 2));
      if (ordResp.ok && Array.isArray(ordJson.orders)) {
        setSandboxPartnerOrders(ordJson.orders);
        if (ordJson.orders[0] && !syncOrderId) {
          setSyncOrderId(ordJson.orders[0].id);
        }
      }
    } finally {
      setSandboxBusy(false);
    }
  };

  const handleSandboxSyncOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandboxApiKey.trim() || !syncOrderId.trim()) {
      setErrorMsg('请填写有效的 API Key 与目标订单 ID/追踪码');
      return;
    }
    setSandboxBusy(true);
    setErrorMsg(null);
    try {
      const resp = await fetch(
        `/api/open/v1/partners/me/orders/${encodeURIComponent(syncOrderId.trim())}/sync`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Partner-Api-Key': sandboxApiKey.trim(),
          },
          body: JSON.stringify({
            stage: syncStage,
            progressPct: syncProgressPct,
            milestoneTitle: syncTitle,
            detail: syncDetail,
            deliverableNote: syncDeliverable || undefined,
          }),
        },
      );
      const json = await resp.json().catch(() => ({}));
      setSandboxOutput(JSON.stringify({ status: resp.status, response: json }, null, 2));
      if (resp.ok) {
        setNotice(`已通过 Open API 实时同步订单进度至 ${syncStage} (${syncProgressPct}%)。`);
        await loadPortalData();
      }
    } finally {
      setSandboxBusy(false);
    }
  };

  return (
    <div
      data-testid="partner-portal-site"
      className="min-h-screen bg-[#f8f7f4] text-[#121212] flex flex-col"
    >
      {/* Independent Brand Topbar */}
      <header className="bg-[#131327] text-white border-b-2 border-[#e3120b] sticky top-0 z-30">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              data-testid="partner-portal-back-main"
              onClick={onReturnToMainSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c9c9dc] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回 Starter Race 主站
            </button>
            <span className="text-[#454566]" aria-hidden="true">|</span>
            <div className="flex items-baseline gap-2.5 truncate">
              <span className="font-editorial text-lg sm:text-xl font-bold tracking-tight text-white">
                Partner Nexus
              </span>
              <span className="hidden md:inline text-xs text-[#b9b9cc]">
                产业生态专业服务平台 · 招商 / 律所 / 审计 / FA / 硬科技招聘
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 shrink-0">
            {[
              { id: 'directory' as const, label: '服务商严选名录' },
              { id: 'orders' as const, label: `SaaS 进度看板 (${orders.length})` },
              { id: 'openapi' as const, label: 'Open API v1 接入' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`partner-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#e3120b] text-white'
                    : 'text-[#d2d2e3] hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Editorial Masthead */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-[#121212]">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
              STARTER RACE ECOSYSTEM · 独立外链专业服务平台 · 安全审批隔离 + SAAS 进度实时同步
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold leading-tight text-[#121212]">
              硬科技企业全生命周期第三方专业服务生态
            </h1>
            <p className="text-sm sm:text-base text-[#444444] leading-relaxed max-w-3xl">
              汇聚经平台核验的地方招商引资平台、科创律所、财务审计、专业财顾（FA）与硬科技招聘机构。支持<strong className="text-[#121212]">「平台代设 + 三方 Open API 自助提报 + 网站合规审批上线」</strong>双轨治理，客户发起需求后，服务商受理、里程碑与交付物通过 API 与本站实时同步。
            </p>
          </div>
          <div className="lg:col-span-4 bg-white border border-[#dcd8cf] p-5 grid grid-cols-2 gap-4 content-center">
            <div>
              <p className="text-[11px] text-[#666666]">已审批上线机构</p>
              <p className="font-data text-2xl font-bold text-[#121212]">{partners.length}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#666666]">覆盖专业赛道</p>
              <p className="font-data text-2xl font-bold text-[#0f6e6a]">{PARTNER_CATEGORIES.length} 大类</p>
            </div>
            <div>
              <p className="text-[11px] text-[#666666]">SaaS 同步订单</p>
              <p className="font-data text-2xl font-bold text-[#e3120b]">{orders.length}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#666666]">安全治理机制</p>
              <p className="text-xs font-semibold text-[#121212] mt-1">草稿隔离 · 审批上线</p>
            </div>
          </div>
        </section>

        {notice && (
          <div
            data-testid="partner-portal-notice"
            className="p-4 bg-[#ebf5f4] border border-[#0f6e6a]/40 text-xs text-[#121212] flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0f6e6a] shrink-0" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="font-semibold text-[#0f6e6a] hover:underline shrink-0 cursor-pointer"
            >
              关闭
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 bg-[#fdeceb] border border-[#e3120b]/40 text-xs text-[#b30d08]">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: Partner Directory Showcase */}
        {activeTab === 'directory' && (
          <div className="space-y-6">
            {/* 5 Vertical Category Filter Bar + Search */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="partner-cat-ALL"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-3.5 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-[#121212] text-white border-[#121212]'
                      : 'bg-white text-[#333333] border-[#dcd8cf] hover:border-[#121212]'
                  }`}
                >
                  全部专业机构 ({partners.length})
                </button>
                {PARTNER_CATEGORIES.map((cat) => {
                  const count = partners.filter((p) => p.category === cat.id).length;
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`partner-cat-${cat.id}`}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3.5 py-2 text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#e3120b] text-white border-[#e3120b]'
                          : 'bg-white text-[#333333] border-[#dcd8cf] hover:border-[#121212]'
                      }`}
                    >
                      {CATEGORY_ICONS[cat.id]}
                      <span>{cat.labelZh}</span>
                      <span className="font-data opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索机构名称、城市或服务内容..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#dcd8cf] focus:border-[#121212] focus:outline-none"
                />
              </div>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-[#666666]">
                正在加载已认证第三方专业机构名录...
              </div>
            ) : filteredPartners.length === 0 ? (
              <div className="py-16 text-center text-sm text-[#666666] bg-white border border-[#dcd8cf]">
                当前筛选条件下暂无匹配机构，请切换分类或清空搜索词。
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {filteredPartners.map((partner) => {
                  const catMeta = PARTNER_CATEGORY_MAP[partner.category];
                  return (
                    <article
                      key={partner.id}
                      data-testid={`partner-card-${partner.slug}`}
                      className="bg-white border border-[#dcd8cf] p-6 flex flex-col justify-between gap-5 hover:border-[#121212] transition-colors"
                    >
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-3 border-b border-[#ece8df] pb-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#666666]">
                              <span className="font-semibold text-[#e3120b]">{catMeta.labelZh}</span>
                              <span aria-hidden="true">·</span>
                              <span>{partner.city}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#0f6e6a] font-medium">
                                {partner.verifiedBadge}
                              </span>
                            </div>
                            <h2 className="font-editorial text-xl font-bold text-[#121212]">
                              {partner.name}
                            </h2>
                            <p className="text-xs font-medium text-[#333333]">
                              {partner.profile.tagline}
                            </p>
                          </div>
                          <span className="font-data text-[11px] text-[#666666] whitespace-nowrap shrink-0">
                            v{partner.publishedVersion} ·{' '}
                            {partner.provisionMode === 'PARTNER_OPEN_API' ? 'Open API' : '平台代设'}
                          </span>
                        </div>

                        {/* Quantified Service Outcomes (服务效果) */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#f8f7f4] p-3.5 border border-[#ece8df]">
                          {partner.profile.serviceOutcomes.slice(0, 3).map((outcome, i) => (
                            <div key={i} className="space-y-0.5">
                              <p className="text-[11px] text-[#666666]">{outcome.metricLabel}</p>
                              <p className="font-data text-lg font-bold text-[#121212]">
                                {outcome.metricValue}
                              </p>
                              <p className="text-[11px] text-[#666666] line-clamp-1">
                                {outcome.benchmarkNote}
                              </p>
                            </div>
                          ))}
                        </div>

                        {/* Service Offerings (服务内容) */}
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-[#121212]">核心服务内容</p>
                          <div className="space-y-2">
                            {partner.profile.serviceOfferings.slice(0, 2).map((off) => (
                              <div
                                key={off.id}
                                className="text-xs border-b border-[#f0ede6] pb-2 last:border-b-0 last:pb-0"
                              >
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-semibold text-[#121212]">{off.title}</span>
                                  <span className="font-data text-[11px] text-[#0f6e6a] whitespace-nowrap">
                                    周期 {off.typicalCycle}
                                  </span>
                                </div>
                                <p className="text-[#555555] mt-0.5 line-clamp-2">{off.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Featured Case Study Preview (案例展示) */}
                        {partner.profile.caseStudies[0] && (
                          <div className="text-xs bg-[#fbfaf7] border border-[#ece8df] p-3 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[#666666]">
                              <span className="font-semibold text-[#121212]">
                                精选脱敏案例 · {partner.profile.caseStudies[0].clientSector}
                              </span>
                              <span className="font-data">{partner.profile.caseStudies[0].year}</span>
                            </div>
                            <p className="font-medium text-[#222222]">
                              {partner.profile.caseStudies[0].title}
                            </p>
                            <p className="text-[#0f6e6a]">
                              验证结果：{partner.profile.caseStudies[0].verifiedResult}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Footer Actions */}
                      <div className="pt-3 border-t border-[#ece8df] flex flex-wrap items-center justify-between gap-3">
                        <div className="font-data text-xs text-[#666666]">
                          累计交付 {partner.stats.completedOrders} 单 · 平均响应 {partner.stats.avgResponseHours}h · 满意度 {partner.stats.satisfactionPct}%
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectedPartner(partner)}
                            className="px-3 py-1.5 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#f5f5f5] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            服务流程与案例详情
                          </button>
                          <button
                            type="button"
                            data-testid={`partner-request-btn-${partner.slug}`}
                            onClick={() => openDemandForm(partner)}
                            className="px-3.5 py-1.5 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            发起 SaaS 服务需求
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SaaS Order & Real-Time Fulfillment Progress Board */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#dcd8cf] p-4">
              <div>
                <h2 className="font-editorial text-xl font-bold text-[#121212]">
                  客户需求与服务商执行进度实时同步看板（SaaS 模式）
                </h2>
                <p className="text-xs text-[#666666] mt-0.5">
                  客户在网站发起需求后自动生成唯一追踪码；第三方服务商在自有系统通过 Open API 推送受理、执行里程碑与交付件，网站实时刷新。
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadPortalData(trackingQuery.trim() || undefined);
                }}
                className="flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={trackingQuery}
                  onChange={(e) => setTrackingQuery(e.target.value)}
                  placeholder="输入追踪码如 SR-ECO-..."
                  className="px-3 py-1.5 text-xs border border-[#dcd8cf] bg-white w-48 font-data"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold bg-[#121212] text-white hover:bg-[#333333] whitespace-nowrap cursor-pointer"
                >
                  查询进度
                </button>
                {trackingQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setTrackingQuery('');
                      void loadPortalData();
                    }}
                    className="px-2.5 py-1.5 text-xs border border-[#dcd8cf] hover:border-[#121212] cursor-pointer"
                  >
                    重置
                  </button>
                )}
              </form>
            </div>

            <div className="space-y-5">
              {orders.map((order) => {
                const activeIdx = PARTNER_ORDER_STAGE_INDEX[order.stage];
                return (
                  <section
                    key={order.id}
                    data-testid={`saas-order-${order.trackingCode}`}
                    className="bg-white border border-[#dcd8cf] p-6 space-y-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ece8df] pb-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                          <span className="font-data font-bold text-[#121212]">
                            {order.trackingCode}
                          </span>
                          <span className="text-[#666666]">·</span>
                          <span className="font-semibold text-[#e3120b]">
                            {PARTNER_CATEGORY_MAP[order.partnerCategory]?.labelZh}
                          </span>
                          <span className="text-[#666666]">·</span>
                          <span className="font-semibold text-[#121212]">{order.partnerName}</span>
                          {order.externalRefId && (
                            <>
                              <span className="text-[#666666]">·</span>
                              <span className="font-data text-[#0f6e6a]">
                                服务商工单号 {order.externalRefId}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-editorial text-lg font-bold text-[#121212]">
                          {order.offeringTitle} — {order.clientCompany}（{order.clientName}）
                        </h3>
                        <p className="text-xs text-[#555555]">{order.requirementBrief}</p>
                      </div>

                      <div className="text-right shrink-0 space-y-1">
                        <p className="font-data text-2xl font-bold text-[#0f6e6a]">
                          {order.progressPct}%
                        </p>
                        <p className="text-xs font-semibold text-[#121212]">
                          {PARTNER_ORDER_STAGES[activeIdx]?.labelZh}
                        </p>
                        <p className="font-data text-[11px] text-[#666666]">
                          更新于 {order.updatedAt.slice(0, 16).replace('T', ' ')}
                        </p>
                      </div>
                    </div>

                    {/* 5-Stage SaaS Horizontal Stepper */}
                    <div className="grid grid-cols-5 gap-2">
                      {PARTNER_ORDER_STAGES.map((st, idx) => {
                        const completed = idx <= activeIdx;
                        const isCurrent = idx === activeIdx;
                        return (
                          <div key={st.stage} className="space-y-1.5">
                            <div
                              className={`h-2 w-full ${
                                isCurrent
                                  ? 'bg-[#e3120b]'
                                  : completed
                                    ? 'bg-[#0f6e6a]'
                                    : 'bg-[#ebe7df]'
                              }`}
                            />
                            <p
                              className={`text-xs font-semibold ${
                                isCurrent
                                  ? 'text-[#e3120b]'
                                  : completed
                                    ? 'text-[#121212]'
                                    : 'text-[#888888]'
                              }`}
                            >
                              {idx + 1}. {st.labelZh}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Synced Execution Timeline */}
                    <div className="bg-[#f8f7f4] border border-[#ece8df] p-4 space-y-3">
                      <p className="text-xs font-bold text-[#121212]">
                        双向同步执行轨迹（{order.timeline.length} 条记录）
                      </p>
                      <ol className="space-y-2.5">
                        {[...order.timeline].reverse().map((ev) => (
                          <li
                            key={ev.id}
                            className="text-xs flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#e8e4dc] pb-2 last:border-b-0 last:pb-0"
                          >
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#121212]">{ev.title}</span>
                                <span className="font-data text-[11px] text-[#0f6e6a]">
                                  [{ev.stage} · {ev.progressPct}%]
                                </span>
                                <span className="text-[#666666]">{ev.actorName}</span>
                              </div>
                              <p className="text-[#444444]">{ev.detail}</p>
                              {ev.deliverableNote && (
                                <p className="font-data text-[11px] text-[#131327]">
                                  交付件回执：{ev.deliverableNote}
                                </p>
                              )}
                            </div>
                            <span className="font-data text-[11px] text-[#777777] whitespace-nowrap shrink-0">
                              {ev.at.slice(0, 16).replace('T', ' ')}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: Open API v1 Specification + Live Partner Sandbox */}
        {activeTab === 'openapi' && (
          <div className="space-y-8">
            {/* Architectural Recommendation Matrix */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="bg-white border border-[#dcd8cf] p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#e3120b]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>安全隔离与审批门禁</span>
                </div>
                <h3 className="font-editorial text-lg font-bold text-[#121212]">
                  草稿区与线上展示严格物理隔离
                </h3>
                <p className="text-xs text-[#555555] leading-relaxed">
                  第三方通过 Open API 推送的服务内容、效果、流程与案例均经过纯文本净化与 URL 白名单校验，仅写入待审隔离区（<code className="font-data">PENDING_REVIEW</code>），必须由网站管理员审核通过后才发布上线，绝不影响主站安全。
                </p>
              </div>
              <div className="bg-white border border-[#dcd8cf] p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0f6e6a]">
                  <Layers className="w-4 h-4" />
                  <span>平台代设 + 三方自助双轨</span>
                </div>
                <h3 className="font-editorial text-lg font-bold text-[#121212]">
                  冷启动代设，成熟期 API 接管
                </h3>
                <p className="text-xs text-[#555555] leading-relaxed">
                  初期对重点招商平台、律所与 FA 可由网站后台直接「平台代设」保障内容质量；服务商接入自有 CRM/ERP 后，由管理员签发独立 <code className="font-data">srp_live_*</code> API Key 即可自主推送更新与同步客户订单。
                </p>
              </div>
              <div className="bg-white border border-[#dcd8cf] p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#131327]">
                  <Code2 className="w-4 h-4" />
                  <span>SaaS 履约流程实时同步</span>
                </div>
                <h3 className="font-editorial text-lg font-bold text-[#121212]">
                  客户下单 → 三方受理 → 里程碑回写
                </h3>
                <p className="text-xs text-[#555555] leading-relaxed">
                  每个 API Key 严格绑定单个服务商身份（仅可读写归属自身订单）。服务商拉取新需求后，按 5 阶段状态机推送受理、执行进度百分比与交付件回执，网站端即时呈现。
                </p>
              </div>
            </section>

            {/* Endpoint Reference Table */}
            <section className="bg-white border border-[#dcd8cf] p-6 space-y-4">
              <div className="flex items-center justify-between gap-4 border-b border-[#ece8df] pb-3">
                <h2 className="font-editorial text-xl font-bold text-[#121212]">
                  Third-Party Partner Open API v1 接口规范
                </h2>
                <span className="font-data text-xs text-[#666666]">
                  Header: X-Partner-Api-Key: srp_live_...
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#121212] text-[#666666]">
                      <th className="py-2 pr-4">Method & Endpoint</th>
                      <th className="py-2 px-3">用途说明</th>
                      <th className="py-2 pl-3">安全与审核机制</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ece8df]">
                    <tr>
                      <td className="py-2.5 pr-4 font-data font-semibold text-[#0f6e6a]">
                        GET /api/open/v1/partners/me
                      </td>
                      <td className="py-2.5 px-3">获取当前服务商线上版本、草稿审批状态及服务指标</td>
                      <td className="py-2.5 pl-3 text-[#555555]">API Key 作用域仅限本机构</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-data font-semibold text-[#e3120b]">
                        PUT /api/open/v1/partners/me/profile
                      </td>
                      <td className="py-2.5 px-3">推送结构化「服务内容 / 服务效果 / 执行过程 / 脱敏案例」</td>
                      <td className="py-2.5 pl-3 text-[#555555]">
                        自动去 HTML 净化 + URL 校验；仅写入 PENDING_REVIEW，需管理员审批上线
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-data font-semibold text-[#0f6e6a]">
                        GET /api/open/v1/partners/me/orders
                      </td>
                      <td className="py-2.5 px-3">拉取客户点选发起并分配给本机构的服务需求订单列表</td>
                      <td className="py-2.5 pl-3 text-[#555555]">严格隔离，不可查看其他服务商订单</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-data font-semibold text-[#131327]">
                        POST /api/open/v1/partners/me/orders/:orderId/sync
                      </td>
                      <td className="py-2.5 px-3">同步订单受理、执行进度 %、里程碑说明与交付物回执</td>
                      <td className="py-2.5 pl-3 text-[#555555]">
                        强制单向状态机校验 + 订单归属校验，实时同步至客户进度看板
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Live Open API Sandbox */}
            <section className="bg-white border border-[#121212] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece8df] pb-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#e3120b]" />
                  <h2 className="font-editorial text-xl font-bold text-[#121212]">
                    Open API v1 实时联调沙盒
                  </h2>
                </div>
                <span className="text-xs text-[#666666]">
                  在「后台管理 → 评论治理 → 三方服务商与 Open API」签发密钥后可在此直接联调
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 space-y-4">
                  <label className="block space-y-1 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#0f6e6a]" />
                      三方服务商 API Key（X-Partner-Api-Key）
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        data-testid="sandbox-api-key-input"
                        value={sandboxApiKey}
                        onChange={(e) => setSandboxApiKey(e.target.value)}
                        placeholder="粘贴 srp_live_..."
                        className="flex-1 px-3 py-2 text-xs font-data border border-[#121212] bg-white"
                      />
                      <button
                        type="button"
                        disabled={sandboxBusy}
                        onClick={() => void handleSandboxFetchMe()}
                        className="px-3.5 py-2 text-xs font-semibold bg-[#131327] text-white hover:bg-[#2a2a4c] whitespace-nowrap cursor-pointer"
                      >
                        校验并拉取订单
                      </button>
                    </div>
                  </label>

                  <form
                    onSubmit={handleSandboxSyncOrder}
                    className="p-4 bg-[#f8f7f4] border border-[#dcd8cf] space-y-3"
                  >
                    <p className="text-xs font-bold text-[#121212]">
                      推送 SaaS 订单受理/执行进度（POST /me/orders/:orderId/sync）
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="text-xs space-y-1">
                        <span className="font-semibold">订单 ID 或追踪码</span>
                        <input
                          type="text"
                          value={syncOrderId}
                          onChange={(e) => setSyncOrderId(e.target.value)}
                          placeholder={sandboxPartnerOrders[0]?.trackingCode || 'SR-ECO-...'}
                          className="w-full px-2.5 py-1.5 text-xs font-data border border-[#cccccc] bg-white"
                        />
                      </label>
                      <label className="text-xs space-y-1">
                        <span className="font-semibold">流转阶段 & 进度 %</span>
                        <div className="flex gap-2">
                          <select
                            value={syncStage}
                            onChange={(e) => setSyncStage(e.target.value as PartnerOrderStage)}
                            className="flex-1 px-2 py-1.5 text-xs border border-[#cccccc] bg-white"
                          >
                            {PARTNER_ORDER_STAGES.filter((s) => s.stage !== 'SUBMITTED').map((s) => (
                              <option key={s.stage} value={s.stage}>
                                {s.stage} ({s.labelZh})
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={syncProgressPct}
                            onChange={(e) => setSyncProgressPct(Number(e.target.value))}
                            className="w-16 px-2 py-1.5 text-xs font-data border border-[#cccccc] bg-white"
                          />
                        </div>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={syncTitle}
                      onChange={(e) => setSyncTitle(e.target.value)}
                      placeholder="里程碑标题"
                      className="w-full px-2.5 py-1.5 text-xs border border-[#cccccc] bg-white"
                    />
                    <textarea
                      rows={2}
                      value={syncDetail}
                      onChange={(e) => setSyncDetail(e.target.value)}
                      placeholder="本次进度执行详情..."
                      className="w-full px-2.5 py-1.5 text-xs border border-[#cccccc] bg-white"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={syncDeliverable}
                        onChange={(e) => setSyncDeliverable(e.target.value)}
                        placeholder="交付物名称/回执（可选）"
                        className="flex-1 px-2.5 py-1.5 text-xs font-data border border-[#cccccc] bg-white"
                      />
                      <button
                        type="submit"
                        disabled={sandboxBusy}
                        className="px-4 py-1.5 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] whitespace-nowrap cursor-pointer"
                      >
                        推送实时同步
                      </button>
                    </div>
                  </form>
                </div>

                <div className="lg:col-span-6 space-y-2">
                  <p className="text-xs font-semibold text-[#555555]">API 响应结果（JSON）</p>
                  <pre className="p-4 bg-[#131327] text-[#e7e7f2] font-data text-[11px] leading-relaxed overflow-auto h-72 border border-[#121212]">
                    {sandboxOutput || '// 在左侧输入 API Key 并调用接口后，此处将实时显示响应包。'}
                  </pre>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Independent Portal Footer */}
      <footer className="bg-[#131327] text-[#b9b9cc] border-t border-[#121212] mt-12">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <Globe2 className="w-4 h-4 text-[#e3120b]" />
            <span className="font-editorial text-sm font-bold text-white">
              Starter Race Partner Nexus
            </span>
            <span>地方招商 · 科创律所 · 审计税筹 · 专业财顾 · 硬科技招聘</span>
          </div>
          <button
            type="button"
            onClick={onReturnToMainSite}
            className="text-white hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            返回 Starter Race 商业拆解主站
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>

      {/* Partner Full Showcase Drawer/Modal (服务内容 / 服务效果 / 过程 / 案例展示) */}
      {inspectedPartner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto p-6 sm:p-8 space-y-6 border-l-2 border-[#121212]">
            <div className="flex items-start justify-between gap-4 border-b border-[#121212] pb-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#e3120b]">
                  {PARTNER_CATEGORY_MAP[inspectedPartner.category]?.labelZh} ·{' '}
                  {inspectedPartner.city}
                </p>
                <h2 className="font-editorial text-2xl font-bold text-[#121212]">
                  {inspectedPartner.name}
                </h2>
                <p className="text-xs text-[#555555]">{inspectedPartner.profile.summary}</p>
              </div>
              <button
                type="button"
                aria-label="关闭服务商详情"
                onClick={() => setInspectedPartner(null)}
                className="p-1.5 text-[#555555] hover:text-[#121212] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1. 服务内容 */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                一、标准化服务内容与交付物
              </h3>
              <div className="space-y-3">
                {inspectedPartner.profile.serviceOfferings.map((off) => (
                  <div key={off.id} className="p-4 border border-[#dcd8cf] bg-[#faf9f6] space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-[#121212]">{off.title}</p>
                      <span className="font-data text-xs text-[#0f6e6a]">{off.typicalCycle}</span>
                    </div>
                    <p className="text-xs text-[#444444]">{off.description}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#666666] pt-1">
                      <span>交付物：{off.deliverable}</span>
                      <span>收费模式：{off.feeModel}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. 服务过程 */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                二、标准化执行过程与 SLA 节点
              </h3>
              <ol className="divide-y divide-[#ece8df] border border-[#dcd8cf]">
                {inspectedPartner.profile.processStages.map((st) => (
                  <li key={st.step} className="p-3.5 flex items-start justify-between gap-4 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-bold text-[#121212]">
                        阶段 {st.step} · {st.title}
                      </p>
                      <p className="text-[#555555]">{st.description}</p>
                    </div>
                    <span className="font-data text-[#0f6e6a] whitespace-nowrap shrink-0">
                      {st.sla}
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            {/* 3. 案例展示 */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                三、脱敏交付案例展示
              </h3>
              <div className="space-y-3">
                {inspectedPartner.profile.caseStudies.map((cs) => (
                  <div key={cs.id} className="p-4 border border-[#dcd8cf] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-[#121212]">{cs.title}</p>
                      <span className="font-data text-[#666666]">{cs.year}</span>
                    </div>
                    <p className="text-[#666666]">客户赛道：{cs.clientSector}</p>
                    <p className="text-[#444444]">
                      <strong>背景挑战：</strong>
                      {cs.challenge}
                    </p>
                    <p className="text-[#444444]">
                      <strong>执行过程：</strong>
                      {cs.execution}
                    </p>
                    <p className="text-[#0f6e6a] font-medium">
                      <strong>量化成果：</strong>
                      {cs.verifiedResult}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <div className="pt-4 border-t border-[#ece8df] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setInspectedPartner(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#dcd8cf] cursor-pointer"
              >
                关闭
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = inspectedPartner;
                  setInspectedPartner(null);
                  openDemandForm(target);
                }}
                className="px-5 py-2 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] cursor-pointer"
              >
                立即向该机构发起需求
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Client SaaS Service Demand Modal */}
      {demandModalPartner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            data-testid="partner-demand-form"
            onSubmit={handleSubmitDemand}
            className="w-full max-w-lg bg-white border-2 border-[#121212] p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#ece8df] pb-3">
              <div>
                <p className="text-xs font-semibold text-[#e3120b]">SAAS 服务需求直连下单</p>
                <h3 className="font-editorial text-xl font-bold text-[#121212]">
                  {demandModalPartner.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDemandModalPartner(null)}
                className="text-[#666666] hover:text-[#121212] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block text-xs font-semibold space-y-1">
              <span>选择对接服务内容</span>
              <select
                value={selectedOfferingId}
                onChange={(e) => setSelectedOfferingId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-normal border border-[#cccccc] bg-white"
              >
                {demandModalPartner.profile.serviceOfferings.map((off) => (
                  <option key={off.id} value={off.id}>
                    {off.title}（{off.typicalCycle}）
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-semibold space-y-1">
                <span>您的姓名 *</span>
                <input
                  type="text"
                  required
                  data-testid="demand-client-name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="如：林致远"
                  className="w-full px-3 py-2 text-xs font-normal border border-[#cccccc]"
                />
              </label>
              <label className="block text-xs font-semibold space-y-1">
                <span>公司 / 机构名称 *</span>
                <input
                  type="text"
                  required
                  data-testid="demand-client-company"
                  value={clientCompany}
                  onChange={(e) => setClientCompany(e.target.value)}
                  placeholder="如：星矩具身科技"
                  className="w-full px-3 py-2 text-xs font-normal border border-[#cccccc]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-semibold space-y-1">
                <span>联系方式（邮箱 / 微信 / 手机）*</span>
                <input
                  type="text"
                  required
                  data-testid="demand-client-contact"
                  value={clientContact}
                  onChange={(e) => setClientContact(e.target.value)}
                  placeholder="founder@company.com"
                  className="w-full px-3 py-2 text-xs font-normal border border-[#cccccc]"
                />
              </label>
              <label className="block text-xs font-semibold space-y-1">
                <span>预算范围 / 目标规模</span>
                <input
                  type="text"
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-normal border border-[#cccccc]"
                />
              </label>
            </div>

            <label className="block text-xs font-semibold space-y-1">
              <span>具体业务需求与期望时间节点 *</span>
              <textarea
                rows={3}
                required
                minLength={10}
                data-testid="demand-requirement-brief"
                value={requirementBrief}
                onChange={(e) => setRequirementBrief(e.target.value)}
                placeholder="请描述您的融资轮次、落地/合规/招聘核心目标及期望启动时间（至少 10 字）..."
                className="w-full px-3 py-2 text-xs font-normal border border-[#121212]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDemandModalPartner(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#cccccc] cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={submittingOrder}
                data-testid="demand-submit-btn"
                className="px-5 py-2 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] disabled:opacity-60 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingOrder ? '提交建单中...' : '提交并开启 SaaS 进度同步'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
