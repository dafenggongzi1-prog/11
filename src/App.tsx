import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  TopBar,
  type AdminTab,
  type AppSurface,
  type ReaderTab,
} from './components/TopBar';
import { AuthViews, type AuthSuccessPayload } from './components/AuthViews';
import { ReaderHomeView } from './components/ReaderHomeView';
import { ReaderDiscoverView } from './components/ReaderDiscoverView';
import {
  ReaderCompaniesView,
  type CompaniesInitialPreset,
} from './components/ReaderCompaniesView';
import { ReaderCompanyDetailView } from './components/ReaderCompanyDetailView';
import { GlobalCommandPalette } from './components/GlobalCommandPalette';
import { ReaderMeView } from './components/ReaderMeView';
import { ReaderNewsView } from './components/ReaderNewsView';
import { ReaderPricingView } from './components/ReaderPricingView';
import { ReaderWalletHubView } from './components/ReaderWalletHubView';
import { ReaderDmView } from './components/ReaderDmView';
import { OverviewView } from './components/OverviewView';
import { AdminWorkflowsView } from './components/AdminWorkflowsView';
import { AdminModerationView } from './components/AdminModerationView';
import { AdminGovernanceView } from './components/AdminGovernanceView';
import { AdminAgentHubView } from './components/AdminAgentHubView';
import { AdminPermissionsView } from './components/AdminPermissionsView';
import { KnowledgeTreeView } from './components/KnowledgeTreeView';
import { RagResearchView } from './components/RagResearchView';
import { CollectionHubView } from './components/CollectionHubView';
import { DatabaseGovernanceView } from './components/DatabaseGovernanceView';
import { CompanyDrawer } from './components/CompanyDrawer';
import { IndustryReportModal } from './components/IndustryReportModal';
import { PartnerPortalSite } from './components/PartnerPortalSite';
import { hasAdminPermission, resolveEffectiveAdminPermissions } from './lib/adminPermissions';
import { apiFetch, setAuthToken } from './lib/apiClient';
import { parseCompanySlugFromSearch } from './lib/dossierShare';
import { LocaleProvider, useLocale } from './lib/i18n';
import type {
  BillingOrder,
  CompanyDossier,
  KnowledgeCompanyNode,
  KnowledgeTreePayload,
  PricingPlan,
  PublicHomePayload,
  PublicUser,
  RedundancyAuditItem,
  RepoAuditMetrics,
  SignalRecord,
  UserAlertRule,
  UserMail,
} from './types/starace';

interface BootstrapPayload {
  meta: {
    sourceRepo: string;
    baselineCommit: string;
    branch: string;
    totalCompanies: number;
    totalClaims: number;
    totalArticles: number;
    totalBmProfiles: number;
    totalSignals: number;
    totalRagChunks: number;
    totalComparables: number;
    pendingSignals: number;
    avgBmCoveragePct: number;
    treeMode: string;
  };
  auditMetrics?: RepoAuditMetrics;
  auditReport: RedundancyAuditItem[];
  pricing: {
    currency: string;
    mode: string;
    note: string;
    plans: PricingPlan[];
  };
  domains: Array<{
    id: string;
    name: string;
    description: string;
    companyCount: number;
    claimCount: number;
    signalCount: number;
    avgBmCoveragePct: number;
  }>;
  companies: KnowledgeCompanyNode[];
  recentSignals: SignalRecord[];
}

function isPartnerPortalLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return (
    params.get('site') === 'partners' ||
    window.location.pathname === '/partners-hub' ||
    window.location.pathname === '/partners'
  );
}

function AppShell() {
  const { t } = useLocale();
  const [isPartnerPortal, setIsPartnerPortal] = useState<boolean>(() =>
    isPartnerPortalLocation(),
  );
  const [surface, setSurface] = useState<AppSurface>('reader');
  const [readerTab, setReaderTab] = useState<ReaderTab>('home');
  const [previousReaderTab, setPreviousReaderTab] = useState<ReaderTab>('home');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [meSubTab, setMeSubTab] = useState<'follow' | 'work' | 'mail' | 'alert'>('follow');
  const [walletSubTab, setWalletSubTab] = useState<
    'overview' | 'verify' | 'tips' | 'suggestions' | 'ledger'
  >('overview');

  // Public preview data (always loaded for Guest & Non-Member Home)
  const [publicHome, setPublicHome] = useState<PublicHomePayload | null>(null);
  // Authenticated Member/Admin data
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [tree, setTree] = useState<KnowledgeTreePayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Auth & Member Profile State (session token held strictly in memory via apiClient)
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [mails, setMails] = useState<UserMail[]>([]);
  const [alertRules, setAlertRules] = useState<UserAlertRule[]>([]);
  const [orders, setOrders] = useState<BillingOrder[]>([]);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Direct Message handoff from BBS posts
  const [dmComposeDraft, setDmComposeDraft] = useState<{
    peerName: string;
    peerBadge?: string;
    subject?: string;
  } | null>(null);

  // Reader frontstage filters & global command palette
  const [readerDomainFilter, setReaderDomainFilter] = useState<string | undefined>(undefined);
  const [companiesPreset, setCompaniesPreset] = useState<{
    nonce: number;
    preset: CompaniesInitialPreset;
  } | null>(null);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  // Cross-module context handoffs inside Admin Console
  const [treeDomainFilter, setTreeDomainFilter] = useState<string | undefined>(undefined);
  const [ragDraft, setRagDraft] = useState<{
    query?: string;
    companySlug?: string;
    macroDomain?: string;
  }>({});
  const [collectDraft, setCollectDraft] = useState<{
    companySlug?: string;
    topic?: string;
  }>({});

  // Full-page company detail for Reader frontstage
  const [readerCompanyDossier, setReaderCompanyDossier] = useState<CompanyDossier | null>(null);
  const [readerCompanyLoading, setReaderCompanyLoading] = useState(false);
  const [pendingSharedSlug, setPendingSharedSlug] = useState<string | null>(() =>
    typeof window !== 'undefined' ? parseCompanySlugFromSearch(window.location.search) : null,
  );

  // Slide-over company dossier drawer for Admin Console
  const [adminDrawerDossier, setAdminDrawerDossier] = useState<CompanyDossier | null>(null);
  const [adminDrawerLoading, setAdminDrawerLoading] = useState(false);

  const [reconstructing, setReconstructing] = useState(false);
  const [reparenting, setReparenting] = useState(false);

  const [activeReportSubSector, setActiveReportSubSector] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'ADMIN' && !currentUser.adminDisabled;
  const isActiveMember = Boolean(
    currentUser && (isAdmin || currentUser.membershipTier === 'MEMBER'),
  );
  const allowedAdminTabs = useMemo(
    () => (currentUser && isAdmin ? resolveEffectiveAdminPermissions(currentUser) : []),
    [currentUser, isAdmin],
  );

  // Sync standalone Partner Ecosystem Website routing on browser back/forward
  useEffect(() => {
    const onPopState = () => {
      setIsPartnerPortal(isPartnerPortalLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenPartnerPortal = useCallback((e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    try {
      window.history.pushState({}, '', '/?site=partners');
    } catch {
      // Ignore history restrictions in sandboxed frames
    }
    setIsPartnerPortal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReturnFromPartnerPortal = useCallback(() => {
    try {
      window.history.pushState({}, '', '/');
    } catch {
      // Ignore history restrictions in sandboxed frames
    }
    setIsPartnerPortal(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Auto-fallback to first permitted admin tab if current admin lacks permission for active tab
  useEffect(() => {
    if (surface === 'admin' && isAdmin && allowedAdminTabs.length > 0) {
      if (!allowedAdminTabs.includes(adminTab)) {
        setAdminTab(allowedAdminTabs[0]);
      }
    }
  }, [surface, isAdmin, allowedAdminTabs, adminTab]);

  const followedSlugs = useMemo(
    () => new Set(currentUser?.followedSlugs ?? []),
    [currentUser?.followedSlugs],
  );
  const followedSubSectors = useMemo(
    () => new Set(currentUser?.followedSubSectors ?? []),
    [currentUser?.followedSubSectors],
  );

  const loadPublicHome = useCallback(async () => {
    try {
      const resp = await fetch('/api/public/home');
      if (!resp.ok) throw new Error('无法加载首页公开数据');
      const data = (await resp.json()) as PublicHomePayload;
      setPublicHome(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '加载失败');
    }
  }, []);

  const loadProtectedData = useCallback(async (role: 'USER' | 'ADMIN') => {
    const bootResp = await apiFetch('/api/bootstrap');
    if (bootResp.ok) {
      const bootJson = (await bootResp.json()) as BootstrapPayload;
      setBootstrap(bootJson);
    }
    if (role === 'ADMIN') {
      const treeResp = await apiFetch('/api/knowledge-tree');
      if (treeResp.ok) {
        const treeJson = (await treeResp.json()) as KnowledgeTreePayload;
        setTree(treeJson);
      }
    }
  }, []);

  const refreshCurrentUser = useCallback(async () => {
    const resp = await apiFetch('/api/auth/me');
    if (resp.ok) {
      const data = await resp.json();
      setCurrentUser(data.user as PublicUser);
      setMails((data.mails || []) as UserMail[]);
      setAlertRules((data.alertRules || []) as UserAlertRule[]);
      setOrders((data.orders || []) as BillingOrder[]);
    }
  }, []);

  useEffect(() => {
    void loadPublicHome();
  }, [loadPublicHome]);

  // Global ⌘K / Ctrl+K shortcut for instant cross-entity search palette
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        if (surface === 'reader') {
          ev.preventDefault();
          setGlobalSearchOpen((open) => !open);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [surface]);

  // Helper: Gate protected Reader actions for Guests / Free Non-Members
  const ensureMemberAccess = (reason: string): boolean => {
    if (!currentUser) {
      setAuthNotice(reason);
      setSurface('reader');
      setReaderTab('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }
    if (!isActiveMember) {
      setAuthNotice(reason);
      setPreviousReaderTab('home');
      setSurface('reader');
      setReaderTab('pricing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return false;
    }
    return true;
  };

  const handleAuthSuccess = async (payload: AuthSuccessPayload) => {
    setAuthToken(payload.token);
    setCurrentUser(payload.user);
    setMails(payload.mails || []);
    setAlertRules(payload.alertRules || []);
    setOrders(payload.orders || []);
    setAuthNotice(null);

    await loadPublicHome();

    const memberUnlocked =
      payload.user.role === 'ADMIN' || payload.user.membershipTier === 'MEMBER';
    if (memberUnlocked) {
      await loadProtectedData(payload.user.role);
      if (pendingSharedSlug) {
        const targetSlug = pendingSharedSlug;
        setPendingSharedSlug(null);
        setSurface('reader');
        setReaderTab('company');
        setReaderCompanyLoading(true);
        try {
          const resp = await apiFetch(`/api/companies/${encodeURIComponent(targetSlug)}`);
          if (resp.ok) {
            const data = (await resp.json()) as CompanyDossier;
            setReaderCompanyDossier(data);
          } else {
            setReaderTab('home');
          }
        } finally {
          setReaderCompanyLoading(false);
        }
      } else {
        setSurface('reader');
        setReaderTab('home');
      }
    } else {
      // Newly registered FREE user sees Home (or can click Member Center to recharge)
      setBootstrap(null);
      setTree(null);
      setSurface('reader');
      setReaderTab('home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Best-effort server token revocation
    }
    setAuthToken(null);
    setCurrentUser(null);
    setMails([]);
    setAlertRules([]);
    setOrders([]);
    setBootstrap(null);
    setTree(null);
    setReaderCompanyDossier(null);
    setAdminDrawerDossier(null);
    setSurface('reader');
    setReaderTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRechargeSuccess = async (payload: {
    user: PublicUser;
    order: BillingOrder;
    mails: UserMail[];
    orders: BillingOrder[];
  }) => {
    setCurrentUser(payload.user);
    setMails(payload.mails || []);
    setOrders(payload.orders || []);
    await loadProtectedData(payload.user.role);
  };

  const handleUserUpdated = useCallback(
    (nextUser: PublicUser, nextMails?: UserMail[], nextOrders?: BillingOrder[]) => {
      setCurrentUser(nextUser);
      if (nextMails) setMails(nextMails);
      if (nextOrders) setOrders(nextOrders);
    },
    [],
  );

  const handleQuickCheckin = async () => {
    const resp = await apiFetch('/api/points/checkin', { method: 'POST' });
    if (resp.ok) {
      const data = await resp.json();
      if (data.user) setCurrentUser(data.user as PublicUser);
    }
  };

  const handleOpenWallet = (
    subTab: 'overview' | 'verify' | 'tips' | 'suggestions' | 'ledger' = 'overview',
  ) => {
    if (!currentUser) {
      setAuthNotice('请先登录账号，即可查看积分钱包、每日签到与提交职业身份认证。');
      setSurface('reader');
      setReaderTab('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (readerTab !== 'wallet') {
      setPreviousReaderTab(readerTab);
    }
    setWalletSubTab(subTab);
    setSurface('reader');
    setReaderTab('wallet');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFollow = async (slug: string) => {
    if (!ensureMemberAccess('请先登录并开通正式会员后关注企业')) return;
    const resp = await apiFetch('/api/user/follow', {
      method: 'POST',
      body: JSON.stringify({ slug }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              followedSlugs: data.followedSlugs as string[],
              unreadMailCount:
                typeof data.unreadMailCount === 'number'
                  ? data.unreadMailCount
                  : prev.unreadMailCount,
            }
          : prev,
      );
      if (data.mails) setMails(data.mails as UserMail[]);
    }
  };

  const handleToggleFollowSubSector = async (subSector: string) => {
    if (!ensureMemberAccess('请先登录并开通正式会员后关注细分赛道')) return;
    const resp = await apiFetch('/api/user/follow-subsector', {
      method: 'POST',
      body: JSON.stringify({ subSector }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              followedSubSectors: data.followedSubSectors as string[],
              unreadMailCount:
                typeof data.unreadMailCount === 'number'
                  ? data.unreadMailCount
                  : prev.unreadMailCount,
            }
          : prev,
      );
      if (data.mails) setMails(data.mails as UserMail[]);
    }
  };

  const handleOpenIndustryReport = (subSector: string) => {
    setActiveReportSubSector(subSector);
  };

  const handleMarkMailRead = async (mailId?: string) => {
    const resp = await apiFetch('/api/user/mails/read', {
      method: 'POST',
      body: JSON.stringify({ mailId }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setMails(data.mails as UserMail[]);
      setCurrentUser((prev) =>
        prev ? { ...prev, unreadMailCount: Number(data.unreadMailCount || 0) } : prev,
      );
    }
  };

  const handleUpdateAlertRules = async (nextRules: UserAlertRule[]) => {
    setAlertRules(nextRules);
    const resp = await apiFetch('/api/user/alerts', {
      method: 'PUT',
      body: JSON.stringify({ rules: nextRules }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setAlertRules(data.alertRules as UserAlertRule[]);
    }
  };

  // Reader frontstage opens full-page Company Detail view (Member-gated, EXCEPT 1 weekly guest sample)
  const handleOpenReaderCompany = async (slug: string) => {
    const isGuestSample =
      !isActiveMember && Boolean(publicHome?.weeklySample && publicHome.weeklySample.slug === slug);

    const totalCount = bootstrap?.meta.totalCompanies ?? publicHome?.meta.totalCompanies ?? 150;
    if (
      !isGuestSample &&
      !ensureMemberAccess(
        t(
          `请先登录并开通正式会员，解锁全部 ${totalCount} 家公司商业拆解、8 段尽调初稿与逐字证据。`,
          `Please sign in and activate membership to unlock all ${totalCount} company dossiers, DD drafts, and verified evidence.`,
        ),
      )
    ) {
      return;
    }
    if (readerTab !== 'company') {
      setPreviousReaderTab(readerTab);
    }
    setSurface('reader');
    setReaderTab('company');
    setReaderCompanyLoading(true);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `/?company=${encodeURIComponent(slug)}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const endpoint = isGuestSample
        ? `/api/public/sample-company/${encodeURIComponent(slug)}`
        : `/api/companies/${encodeURIComponent(slug)}`;
      const resp = isGuestSample ? await fetch(endpoint) : await apiFetch(endpoint);
      if (resp.ok) {
        const data = (await resp.json()) as CompanyDossier;
        setReaderCompanyDossier(data);
      }
    } finally {
      setReaderCompanyLoading(false);
    }
  };

  // Admin Console opens fast side drawer
  const handleOpenAdminDrawer = async (slug: string) => {
    setAdminDrawerLoading(true);
    try {
      const resp = await apiFetch(`/api/companies/${encodeURIComponent(slug)}`);
      if (resp.ok) {
        const data = (await resp.json()) as CompanyDossier;
        setAdminDrawerDossier(data);
      }
    } finally {
      setAdminDrawerLoading(false);
    }
  };

  const handleTriggerRagReconstruct = async () => {
    setReconstructing(true);
    try {
      const resp = await apiFetch('/api/knowledge-tree/reconstruct', { method: 'POST' });
      if (resp.ok) {
        const updatedTree = (await resp.json()) as KnowledgeTreePayload;
        setTree(updatedTree);
        if (currentUser) await loadProtectedData(currentUser.role);
      }
    } finally {
      setReconstructing(false);
    }
  };

  const handleReparentSubSector = async (
    subSector: string,
    targetMacroDomain: string
  ): Promise<{ ok: boolean; movedCompanies?: number; error?: string }> => {
    setReparenting(true);
    try {
      const resp = await apiFetch('/api/admin/taxonomy/reparent-subsector', {
        method: 'POST',
        body: JSON.stringify({ subSector, targetMacroDomain }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return { ok: false, error: data?.error || '移动细分赛道失败' };
      }
      if (data.tree) {
        setTree(data.tree as KnowledgeTreePayload);
      }
      await loadPublicHome();
      if (currentUser) await loadProtectedData(currentUser.role);
      return { ok: true, movedCompanies: Number(data.movedCompanies || 0) };
    } catch {
      return { ok: false, error: '网络请求失败，请检查服务状态' };
    } finally {
      setReparenting(false);
    }
  };

  const handleResetReparenting = async () => {
    setReparenting(true);
    try {
      const resp = await apiFetch('/api/admin/taxonomy/reset-reparenting', { method: 'POST' });
      if (resp.ok) {
        const data = await resp.json();
        if (data.tree) {
          setTree(data.tree as KnowledgeTreePayload);
        }
        await loadPublicHome();
        if (currentUser) await loadProtectedData(currentUser.role);
      }
    } finally {
      setReparenting(false);
    }
  };

  const handleSelectReaderTab = (tab: ReaderTab) => {
    setAuthNotice(null);
    if (
      tab === 'home' ||
      tab === 'login' ||
      tab === 'register' ||
      tab === 'pricing'
    ) {
      if (tab === 'pricing' && readerTab !== 'pricing') {
        setPreviousReaderTab(readerTab);
      }
      setSurface('reader');
      setReaderTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (tab === 'wallet') {
      handleOpenWallet('overview');
      return;
    }
    if (!ensureMemberAccess('该版块仅对正式会员开放，请先登录或开通会员。')) return;
    setReaderDomainFilter(undefined);
    if (tab === 'mine') setMeSubTab('follow');
    setSurface('reader');
    setReaderTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToDiscover = (domainName?: string) => {
    if (!ensureMemberAccess('请先登录并开通正式会员后进入「发现」赛道检索与信号流。')) return;
    setReaderDomainFilter(domainName);
    setSurface('reader');
    setReaderTab('discover');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToCompanies = (domainName?: string) => {
    const totalCount = bootstrap?.meta.totalCompanies ?? publicHome?.meta.totalCompanies ?? 150;
    if (
      !ensureMemberAccess(
        t(
          `请先登录并开通正式会员后浏览全部 ${totalCount} 家公司拆解档案。`,
          `Please sign in and activate membership to browse all ${totalCount} company dossiers.`,
        ),
      )
    ) {
      return;
    }
    setReaderDomainFilter(domainName);
    setCompaniesPreset(null);
    setSurface('reader');
    setReaderTab('companies');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleJumpToCompaniesWithPreset = (preset: CompaniesInitialPreset) => {
    const totalCount = bootstrap?.meta.totalCompanies ?? publicHome?.meta.totalCompanies ?? 150;
    if (
      !ensureMemberAccess(
        t(
          `请先登录并开通正式会员后浏览全部 ${totalCount} 家公司拆解档案与横向对比。`,
          `Please sign in and activate membership to browse all ${totalCount} company dossiers and compare peers.`,
        ),
      )
    ) {
      return;
    }
    setReaderDomainFilter(preset.domain);
    setCompaniesPreset({ nonce: Date.now(), preset });
    setSurface('reader');
    setReaderTab('companies');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenInbox = () => {
    if (!ensureMemberAccess('请先登录并开通正式会员后查看站内信。')) return;
    setMeSubTab('mail');
    setSurface('reader');
    setReaderTab('mine');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDm = () => {
    if (!ensureMemberAccess('私信功能仅对正式会员开放，请先开通会员。')) return;
    setPreviousReaderTab(readerTab);
    setSurface('reader');
    setReaderTab('dm');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMessageBbsAuthor = (peerName: string, peerBadge: string, subject: string) => {
    if (!ensureMemberAccess('请先开通会员后向发帖人发送私信。')) return;
    setDmComposeDraft({ peerName, peerBadge, subject });
    setPreviousReaderTab('news');
    setSurface('reader');
    setReaderTab('dm');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToRag = (query: string, companySlug?: string, macroDomain?: string) => {
    if (!isAdmin) return;
    setAdminDrawerDossier(null);
    setRagDraft({ query, companySlug: companySlug || '', macroDomain: macroDomain || '' });
    setSurface('admin');
    setAdminTab('rag');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToTree = (domainName?: string) => {
    if (!isAdmin) return;
    setAdminDrawerDossier(null);
    setTreeDomainFilter(domainName);
    setSurface('admin');
    setAdminTab('tree');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCollectGap = (companySlug: string, topic?: string) => {
    if (!isAdmin) return;
    setAdminDrawerDossier(null);
    setCollectDraft({ companySlug, topic });
    setSurface('admin');
    setAdminTab('collect');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdmin = (tab: AdminTab = 'overview') => {
    if (!isAdmin) return;
    const targetTab = hasAdminPermission(currentUser, tab)
      ? tab
      : (allowedAdminTabs[0] ?? 'overview');
    setSurface('admin');
    setAdminTab(targetTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const unreadMailCount = mails.filter((m) => !m.read).length;
  const unreadDmCount = currentUser?.unreadDmCount ?? 0;

  const homeMeta = bootstrap?.meta ?? publicHome?.meta;
  const homeDomains = bootstrap?.domains ?? publicHome?.domains ?? [];
  const homeCompanies = bootstrap?.companies ?? publicHome?.teaserCompanies ?? [];
  const activePricing = bootstrap?.pricing ?? publicHome?.pricing;

  if (isPartnerPortal) {
    return (
      <PartnerPortalSite
        currentUser={currentUser}
        onReturnToMainSite={handleReturnFromPartnerPortal}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#121212]">
      <TopBar
        surface={surface}
        readerTab={readerTab}
        adminTab={adminTab}
        currentUser={currentUser}
        isActiveMember={isActiveMember}
        isAdmin={isAdmin}
        followedCount={followedSlugs.size}
        unreadMailCount={unreadMailCount}
        unreadDmCount={unreadDmCount}
        onSelectReaderTab={handleSelectReaderTab}
        onOpenInbox={handleOpenInbox}
        onOpenDm={handleOpenDm}
        onOpenPricing={() => {
          setPreviousReaderTab(readerTab === 'pricing' ? 'home' : readerTab);
          setSurface('reader');
          setReaderTab('pricing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenWallet={(sub) => handleOpenWallet(sub)}
        onQuickCheckin={handleQuickCheckin}
        onLogout={() => void handleLogout()}
        onSelectAdminTab={(tab) => {
          setAdminTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSwitchSurface={(next) => {
          if (next === 'admin' && !isAdmin) return;
          setSurface(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenGlobalSearch={() => setGlobalSearchOpen(true)}
      />

      <main className="flex-1">
        {loadError ? (
          <div className="max-w-2xl mx-auto px-6 py-16 text-center space-y-4">
            <h1 className="font-editorial text-2xl font-bold text-[#121212]">知识库连接中断</h1>
            <p className="text-sm text-[#6f6f6f]">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadPublicHome()}
              className="px-4 py-2 text-xs font-semibold bg-[#e3120b] text-white cursor-pointer"
            >
              重新加载
            </button>
          </div>
        ) : !publicHome ? (
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-12 space-y-6">
            <div className="h-10 w-2/3 bg-[#f7f5f0]" />
            <div className="h-5 w-1/2 bg-[#f7f5f0]" />
            <div className="grid grid-cols-4 gap-6 pt-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-24 bg-[#f7f5f0]" />
              ))}
            </div>
          </div>
        ) : surface === 'reader' ? (
          <>
            {readerTab === 'home' && homeMeta && (
              <ReaderHomeView
                meta={homeMeta}
                domains={homeDomains}
                companies={homeCompanies}
                weeklySample={publicHome.weeklySample ?? null}
                isActiveMember={isActiveMember}
                isLoggedIn={Boolean(currentUser)}
                followedSubSectors={followedSubSectors}
                onOpenCompany={(slug) => void handleOpenReaderCompany(slug)}
                onJumpToDiscover={handleJumpToDiscover}
                onJumpToCompanies={handleJumpToCompanies}
                onSelectSubSector={(subSector, macroDomain) =>
                  handleJumpToCompaniesWithPreset({ subSector, domain: macroDomain })
                }
                onOpenGlobalSearch={() => setGlobalSearchOpen(true)}
                onToggleFollowSubSector={(sub) => void handleToggleFollowSubSector(sub)}
                onOpenIndustryReport={handleOpenIndustryReport}
                onOpenLogin={() => handleSelectReaderTab('login')}
                onOpenPricing={() => handleSelectReaderTab('pricing')}
              />
            )}

            {(readerTab === 'login' || readerTab === 'register') && (
              <AuthViews
                mode={readerTab}
                hasAdminConfigured={publicHome.hasAdminConfigured}
                notice={authNotice}
                onSwitchMode={(m) => {
                  setAuthNotice(null);
                  setReaderTab(m);
                }}
                onAuthSuccess={(payload) => void handleAuthSuccess(payload)}
                onBackHome={() => handleSelectReaderTab('home')}
              />
            )}

            {readerTab === 'pricing' && activePricing && (
              <ReaderPricingView
                pricing={activePricing}
                currentUser={currentUser}
                orders={orders}
                notice={authNotice}
                onRequireLogin={() => {
                  setAuthNotice('请先登录或注册账号，随后即可完成沙箱充值开通会员。');
                  setReaderTab('login');
                }}
                onRechargeSuccess={handleRechargeSuccess}
                onJumpToCompanies={() => handleJumpToCompanies()}
                onOpenWallet={() => handleOpenWallet('overview')}
                onOpenSuggestions={() => handleOpenWallet('suggestions')}
                onBack={() =>
                  setReaderTab(
                    isActiveMember && previousReaderTab !== 'pricing' ? previousReaderTab : 'home',
                  )
                }
              />
            )}

            {readerTab === 'wallet' && currentUser && (
              <ReaderWalletHubView
                key={walletSubTab}
                currentUser={currentUser}
                initialSubTab={walletSubTab}
                onUserUpdated={handleUserUpdated}
                onOpenPricing={() => handleSelectReaderTab('pricing')}
                onOpenCompany={(slug) => void handleOpenReaderCompany(slug)}
                onBack={() =>
                  setReaderTab(
                    isActiveMember && previousReaderTab !== 'wallet' ? previousReaderTab : 'home',
                  )
                }
              />
            )}

            {readerTab === 'discover' && isActiveMember && bootstrap && (
              <ReaderDiscoverView
                key={readerDomainFilter || 'all'}
                meta={bootstrap.meta}
                domains={bootstrap.domains}
                companies={bootstrap.companies}
                recentSignals={bootstrap.recentSignals}
                initialDomain={readerDomainFilter}
                onOpenCompany={(slug) => void handleOpenReaderCompany(slug)}
                onJumpToCompaniesPreset={handleJumpToCompaniesWithPreset}
              />
            )}

            {readerTab === 'companies' && isActiveMember && bootstrap && (
              <ReaderCompaniesView
                key={companiesPreset ? `preset-${companiesPreset.nonce}` : readerDomainFilter || 'all-co'}
                domains={bootstrap.domains}
                companies={bootstrap.companies}
                followedSlugs={followedSlugs}
                initialDomain={readerDomainFilter}
                initialPreset={companiesPreset?.preset ?? null}
                onToggleFollow={(slug) => void handleToggleFollow(slug)}
                onOpenCompany={(slug) => void handleOpenReaderCompany(slug)}
              />
            )}

            {readerTab === 'company' &&
              (isActiveMember ||
                Boolean(readerCompanyDossier?.isGuestWeeklySample) ||
                readerCompanyLoading) && (
                <ReaderCompanyDetailView
                  key={readerCompanyDossier?.company.slug || 'loading'}
                  dossier={readerCompanyDossier}
                  loading={readerCompanyLoading}
                  allCompanies={bootstrap?.companies ?? publicHome.teaserCompanies ?? []}
                  followed={
                    readerCompanyDossier ? followedSlugs.has(readerCompanyDossier.company.slug) : false
                  }
                  followedSubSectors={followedSubSectors}
                  isAdmin={isAdmin}
                  currentUser={currentUser}
                  currentUserId={currentUser?.id ?? null}
                  onBack={() => {
                    if (typeof window !== 'undefined' && window.location.search.includes('company=')) {
                      window.history.replaceState(null, '', '/');
                    }
                    setReaderTab(
                      !isActiveMember
                        ? 'home'
                        : previousReaderTab === 'company'
                          ? 'companies'
                          : previousReaderTab,
                    );
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onToggleFollow={(slug) => void handleToggleFollow(slug)}
                  onToggleFollowSubSector={(sub) => void handleToggleFollowSubSector(sub)}
                  onOpenIndustryReport={handleOpenIndustryReport}
                  onOpenNews={() => handleSelectReaderTab('news')}
                  onOpenCompany={(slug) => void handleOpenReaderCompany(slug)}
                  onDossierUpdated={(next) => setReaderCompanyDossier(next)}
                  onTaxonomyUpdated={async () => {
                    await loadPublicHome();
                    if (currentUser) await loadProtectedData(currentUser.role);
                  }}
                  onUserUpdated={(next) => setCurrentUser(next)}
                  onOpenWallet={() => handleOpenWallet('verify')}
                  onStartAdminRag={(q, slug) => handleJumpToRag(q, slug)}
                  onStartAdminCollect={handleCollectGap}
                  onMessageAuthor={handleMessageBbsAuthor}
                  onComparePeers={(slugs) =>
                    handleJumpToCompaniesWithPreset({ compareSlugs: slugs, openCompare: true })
                  }
                  onOpenPricing={() => handleSelectReaderTab('pricing')}
                />
              )}

            {readerTab === 'mine' && isActiveMember && bootstrap && (
              <ReaderMeView
                key={meSubTab}
                companies={bootstrap.companies}
                recentSignals={bootstrap.recentSignals}
                followedSlugs={followedSlugs}
                followedSubSectors={followedSubSectors}
                mails={mails}
                alertRules={alertRules}
                initialSubTab={meSubTab}
                userDisplayName={currentUser?.displayName}
                onToggleFollow={(slug) => void handleToggleFollow(slug)}
                onToggleFollowSubSector={(sub) => void handleToggleFollowSubSector(sub)}
                onOpenIndustryReport={handleOpenIndustryReport}
                onOpenCompany={(slug) => void handleOpenReaderCompany(slug)}
                onMarkMailRead={(id) => void handleMarkMailRead(id)}
                onMarkAllMailsRead={() => void handleMarkMailRead(undefined)}
                onUpdateAlertRules={(rules) => void handleUpdateAlertRules(rules)}
                onJumpToCompanies={() => handleJumpToCompanies()}
              />
            )}

            {readerTab === 'news' && isActiveMember && bootstrap && (
              <ReaderNewsView
                companies={bootstrap.companies}
                recentSignals={bootstrap.recentSignals}
                followedSlugs={followedSlugs}
                currentUserId={currentUser?.id ?? null}
                isAdmin={isAdmin}
                onOpenCompany={(slug) => void handleOpenReaderCompany(slug)}
                onStartAdminRag={(q, slug) => handleJumpToRag(q, slug)}
                onMessageAuthor={handleMessageBbsAuthor}
              />
            )}

            {readerTab === 'dm' && isActiveMember && currentUser && (
              <ReaderDmView
                currentUser={currentUser}
                initialComposePeer={dmComposeDraft}
                onClearInitialCompose={() => setDmComposeDraft(null)}
                onRefreshUser={refreshCurrentUser}
                onBack={() =>
                  setReaderTab(previousReaderTab === 'dm' ? 'home' : previousReaderTab)
                }
              />
            )}
          </>
        ) : isAdmin && bootstrap ? (
          /* Admin Console (Inkstone): Permission-Gated 10-Module Suite */
          <div className="bg-white">
            {adminTab === 'overview' && hasAdminPermission(currentUser, 'overview') && (
              <OverviewView
                meta={bootstrap.meta}
                domains={bootstrap.domains}
                companies={bootstrap.companies}
                recentSignals={bootstrap.recentSignals}
                auditReport={bootstrap.auditReport}
                pricingPlans={bootstrap.pricing.plans}
                onOpenCompany={(slug) => void handleOpenAdminDrawer(slug)}
                onJumpToRag={handleJumpToRag}
                onJumpToTree={handleJumpToTree}
                onJumpToWorkflows={() => setAdminTab('workflows')}
                onJumpToModeration={() => setAdminTab('moderation')}
                onJumpToDb={() => setAdminTab('db')}
              />
            )}

            {adminTab === 'workflows' && hasAdminPermission(currentUser, 'workflows') && (
              <AdminWorkflowsView
                companies={bootstrap.companies}
                domains={bootstrap.domains}
                onOpenCompany={(slug) => void handleOpenAdminDrawer(slug)}
                onDataUpdated={async () => {
                  await loadPublicHome();
                  if (currentUser) await loadProtectedData(currentUser.role);
                }}
              />
            )}

            {adminTab === 'agents' && hasAdminPermission(currentUser, 'agents') && (
              <AdminAgentHubView
                onDataUpdated={async () => {
                  await loadPublicHome();
                  if (currentUser) await loadProtectedData(currentUser.role);
                }}
              />
            )}

            {adminTab === 'tree' && hasAdminPermission(currentUser, 'tree') && (
              <KnowledgeTreeView
                tree={tree}
                recentSignals={bootstrap.recentSignals}
                initialDomainFilter={treeDomainFilter}
                reconstructing={reconstructing}
                reparenting={reparenting}
                onTriggerRagReconstruct={() => void handleTriggerRagReconstruct()}
                onReparentSubSector={handleReparentSubSector}
                onResetReparenting={handleResetReparenting}
                onOpenCompany={(slug) => void handleOpenAdminDrawer(slug)}
                onStartRagResearch={handleJumpToRag}
                onCollectGap={handleCollectGap}
              />
            )}

            {adminTab === 'rag' && hasAdminPermission(currentUser, 'rag') && (
              <RagResearchView
                companies={bootstrap.companies}
                domains={bootstrap.domains}
                initialQuery={ragDraft.query}
                initialCompanySlug={ragDraft.companySlug}
                initialMacroDomain={ragDraft.macroDomain}
                onOpenCompany={(slug) => void handleOpenAdminDrawer(slug)}
                onCollectGap={handleCollectGap}
              />
            )}

            {adminTab === 'collect' && hasAdminPermission(currentUser, 'collect') && (
              <CollectionHubView
                companies={bootstrap.companies}
                initialCompanySlug={collectDraft.companySlug}
                initialTopic={collectDraft.topic}
                onDataCommitted={async () => {
                  await loadPublicHome();
                  if (currentUser) await loadProtectedData(currentUser.role);
                }}
                onJumpToRag={(q, slug) => handleJumpToRag(q, slug)}
                onJumpToWorkflows={() => setAdminTab('workflows')}
              />
            )}

            {adminTab === 'moderation' && hasAdminPermission(currentUser, 'moderation') && (
              <AdminModerationView
                companies={bootstrap.companies}
                currentUser={currentUser}
                onOpenCompany={(slug) => void handleOpenAdminDrawer(slug)}
              />
            )}

            {adminTab === 'members' && hasAdminPermission(currentUser, 'members') && (
              <AdminGovernanceView />
            )}

            {adminTab === 'db' &&
              hasAdminPermission(currentUser, 'db') &&
              bootstrap.auditMetrics && (
                <DatabaseGovernanceView
                  auditMetrics={bootstrap.auditMetrics}
                  auditReport={bootstrap.auditReport}
                  onOpenCompany={(slug) => void handleOpenAdminDrawer(slug)}
                  onDataUpdated={async () => {
                    await loadPublicHome();
                    if (currentUser) await loadProtectedData(currentUser.role);
                  }}
                />
              )}

            {adminTab === 'permissions' &&
              hasAdminPermission(currentUser, 'permissions') &&
              currentUser && <AdminPermissionsView currentUser={currentUser} />}
          </div>
        ) : null}
      </main>

      {/* Economist Deep Navy Footer */}
      <footer className="bg-[#131327] text-[#b9b9cc] mt-12 border-t border-[#121212]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-[13.5px]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-editorial text-[19px] font-bold text-white">Starter Race</span>
            <span>拆解最新融资公司</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectReaderTab('home')}
              className="hover:text-white cursor-pointer"
            >
              首页
            </button>
            {isActiveMember ? (
              <>
                <button
                  type="button"
                  onClick={() => handleJumpToDiscover()}
                  className="hover:text-white cursor-pointer"
                >
                  发现
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpToCompanies()}
                  className="hover:text-white cursor-pointer"
                >
                  公司
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectReaderTab('mine')}
                  className="hover:text-white cursor-pointer"
                >
                  我的
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectReaderTab('news')}
                  className="hover:text-white cursor-pointer"
                >
                  资讯
                </button>
                <button
                  type="button"
                  onClick={handleOpenDm}
                  className="hover:text-white cursor-pointer"
                >
                  私信
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectReaderTab('pricing')}
                  className="hover:text-white cursor-pointer"
                >
                  会员权益
                </button>
                {!currentUser && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSelectReaderTab('login')}
                      className="hover:text-white cursor-pointer"
                    >
                      登录
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectReaderTab('register')}
                      className="hover:text-white cursor-pointer"
                    >
                      注册
                    </button>
                  </>
                )}
              </>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => handleOpenAdmin('overview')}
                className="px-2.5 py-1 text-xs font-semibold border border-white/30 text-white hover:bg-white hover:text-[#121212] rounded-[3px] transition-colors cursor-pointer"
              >
                后台管理
              </button>
            )}
          </div>

          <span className="text-xs text-[#8f8fa8]">
            {t('句句有据。 © 2026', 'Evidence-Backed Intelligence. © 2026')}
          </span>
        </div>

        {/* Dedicated Bottom External Link Bar to Standalone Third-Party Ecosystem Website */}
        <div className="border-t border-white/10 bg-[#0d0d1d]">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#a8a8c0]">
              <span className="font-semibold text-white">产业生态服务外链</span>
              <span aria-hidden="true">·</span>
              <span>地方招商引资平台 / 科创律所 / 财务审计 / 专业财顾 (FA) / 硬科技招聘支持</span>
            </div>
            <a
              href="/?site=partners"
              data-testid="footer-partner-portal-link"
              onClick={handleOpenPartnerPortal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] transition-colors whitespace-nowrap shrink-0"
            >
              进入独立三方生态服务平台（Partner Nexus · Open API 同步） ↗
            </a>
          </div>
        </div>
      </footer>

      {/* Fast slide-over drawer used inside Inkstone Admin Console */}
      {isAdmin && (
        <CompanyDrawer
          dossier={adminDrawerDossier}
          loading={adminDrawerLoading}
          onClose={() => setAdminDrawerDossier(null)}
          onOpenCompany={(slug) => void handleOpenAdminDrawer(slug)}
          onStartRagResearch={(q, slug) => handleJumpToRag(q, slug)}
          onCollectForCompany={handleCollectGap}
        />
      )}

      {/* Shared Sub-Sector Industry Research Report Modal */}
      <IndustryReportModal
        subSector={activeReportSubSector}
        companies={bootstrap?.companies ?? publicHome?.teaserCompanies ?? []}
        isFollowed={activeReportSubSector ? followedSubSectors.has(activeReportSubSector) : false}
        onClose={() => setActiveReportSubSector(null)}
        onToggleFollowSubSector={(sub) => void handleToggleFollowSubSector(sub)}
        onOpenCompany={(slug) => void handleOpenReaderCompany(slug)}
        onJumpToCompanies={(domainName) => handleJumpToCompanies(domainName)}
      />

      {/* Global ⌘K Quick Search Command Palette */}
      <GlobalCommandPalette
        open={globalSearchOpen}
        companies={bootstrap?.companies ?? publicHome?.teaserCompanies ?? []}
        isActiveMember={isActiveMember}
        weeklySampleSlug={publicHome?.weeklySample?.slug ?? null}
        onClose={() => setGlobalSearchOpen(false)}
        onSelectCompany={(slug) => void handleOpenReaderCompany(slug)}
        onSelectSubSector={(subSector, macroDomain) =>
          handleJumpToCompaniesWithPreset({ subSector, domain: macroDomain })
        }
        onSelectInvestor={(investor) => handleJumpToCompaniesWithPreset({ investor })}
      />
    </div>
  );
}

export default function App() {
  return (
    <LocaleProvider>
      <AppShell />
    </LocaleProvider>
  );
}
