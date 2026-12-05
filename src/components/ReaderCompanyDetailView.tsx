import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  GitBranch,
  Globe2,
  Highlighter,
  ListOrdered,
  Lock,
  MessageSquare,
  Newspaper,
  PlusCircle,
  Scale,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch, bpsApi, techRagApi } from '../lib/apiClient';
import { buildBmDnaMatrix, stripPipelineMetaText } from '../lib/bmDnaExtractor';
import {
  formatCleanRound,
  formatCompanyDisplayName,
  formatFoundedYearMonth,
  getCountryFlag,
} from '../lib/companyDisplay';
import { formatUsd } from '../lib/companyMetrics';
import { applyCompanySeoMetadata, buildCompanySeoMetadata } from '../lib/companySeoMeta';
import { buildDossierSharePayload, copyTextToClipboard } from '../lib/dossierShare';
import {
  formatAiCategoryLabel,
  formatCountryLabel,
  formatMacroDomainLabel,
  formatSubSectorLabel,
  formatVerificationTierLabel,
  useLocale,
} from '../lib/i18n';
import { buildSubSectorIndustryReport } from '../lib/industryReportEngine';
import {
  CUSTOM_RAG_REPORT_COST,
  DEEP_REPORT_UNLOCK_COST,
  hasUnlimitedDeepReportAccess,
} from '../lib/pointsRules';
import {
  formatCompanyBriefMarkdown,
  formatVerbatimQuoteCitation,
  selectDirectPeers,
} from '../lib/readerEnhancements';
import {
  AnnotatableText,
  AnnotationHoverPopover,
  BlockAnnotationTag,
} from './AnnotatableText';
import { CompanyDiscussionPanel } from './CompanyDiscussionPanel';
import {
  BrokerageKnowledgeSection,
  DeepResearchPillarNav,
  ScienceConclusionsSection,
  type DeepResearchSubView,
} from './DeepResearchKnowledgeSections';
import { ReadingProgressBar } from './ReadingProgressBar';
import type {
  CompanyAnnotation,
  CompanyBpRecord,
  CompanyDiscussionTopic,
  CompanyDossier,
  CustomRagReportRecord,
  DdReportRequest,
  KnowledgeCompanyNode,
  PublicUser,
  ScienceResearchPayload,
} from '../types/starace';

interface ReaderCompanyDetailViewProps {
  dossier: CompanyDossier | null;
  loading: boolean;
  allCompanies: KnowledgeCompanyNode[];
  followed: boolean;
  followedSubSectors?: Set<string>;
  isAdmin: boolean;
  currentUser: PublicUser | null;
  currentUserId: string | null;
  onBack: () => void;
  onToggleFollow: (slug: string) => void;
  onToggleFollowSubSector?: (subSector: string) => void;
  onOpenIndustryReport?: (subSector: string) => void;
  onOpenNews?: () => void;
  onOpenCompany: (slug: string) => void;
  onDossierUpdated: (next: CompanyDossier) => void;
  onTaxonomyUpdated?: () => Promise<void>;
  onUserUpdated: (next: PublicUser) => void;
  onOpenWallet: () => void;
  onStartAdminRag: (query: string, companySlug: string) => void;
  onStartAdminCollect: (companySlug: string, topic?: string) => void;
  onMessageAuthor: (peerName: string, peerBadge: string, subject: string) => void;
  onComparePeers?: (slugs: string[]) => void;
  onOpenPricing?: () => void;
}

type DetailTab = 'overview' | 'research' | 'industry' | 'opps' | 'trust' | 'discuss';

const DIM_LABELS: Record<string, string> = {
  market: '市场规模',
  market_size: '市场规模',
  product: '产品力',
  product_strength: '产品力',
  cost: '成本结构',
  cost_structure: '成本结构',
  team: '团队背景',
  team_background: '团队背景',
  funding: '融资实力',
  funding_strength: '融资实力',
  regulation: '合规监管',
  compliance: '合规信任',
  compliance_trust: '合规信任',
};

const BM_DNA_CARD_STYLES: Record<
  string,
  { accentBar: string; numText: string; badgeBg: string }
> = {
  value_proposition: {
    accentBar: 'border-t-[#e3120b]',
    numText: 'text-[#e3120b]',
    badgeBg: 'bg-[#fdf2f1] text-[#8c1612] border-[#f2d0cd]',
  },
  customer_segments: {
    accentBar: 'border-t-[#0f6e6a]',
    numText: 'text-[#0f6e6a]',
    badgeBg: 'bg-[#edf7f6] text-[#0c5653] border-[#c9e5e2]',
  },
  channels: {
    accentBar: 'border-t-[#2b4c7e]',
    numText: 'text-[#2b4c7e]',
    badgeBg: 'bg-[#eef3fa] text-[#1e375c] border-[#cddbef]',
  },
  revenue_model: {
    accentBar: 'border-t-[#b45f06]',
    numText: 'text-[#b45f06]',
    badgeBg: 'bg-[#fdf5e9] text-[#7c4004] border-[#eed7b5]',
  },
  cost_structure: {
    accentBar: 'border-t-[#475569]',
    numText: 'text-[#475569]',
    badgeBg: 'bg-[#f1f4f8] text-[#334155] border-[#d5dde8]',
  },
  defensibility: {
    accentBar: 'border-t-[#6b3a5d]',
    numText: 'text-[#6b3a5d]',
    badgeBg: 'bg-[#f6eff4] text-[#4e2843] border-[#e2cde0]',
  },
};

const SECTION_TITLES: Record<string, string> = {
  company_snapshot: '01. 公司快照',
  product: '02. 产品与技术形态',
  customers: '03. 目标客户与场景',
  gtm: '04. 增长与分发路径',
  pricing_monetization: '05. 商业化与定价机制',
  funding_traction: '06. 融资与增长 traction',
  competition: '07. 竞争格局与壁垒',
  china_comparables: '08. 中美对标矩阵',
  opportunity: '09. 可复制商业机会',
  risks_unknowns: '10. 关键风险与未验证假设',
};

const SNAPSHOT_SUBSECTION_STYLES: Record<
  string,
  { barClass: string; bgClass: string; textClass: string; numClass: string }
> = {
  intro: {
    barClass: 'border-l-[#e3120b]',
    bgClass: 'bg-[#fdf2f1]',
    textClass: 'text-[#8c1612]',
    numClass: 'text-[#e3120b]',
  },
  product: {
    barClass: 'border-l-[#0f6e6a]',
    bgClass: 'bg-[#edf7f6]',
    textClass: 'text-[#0c5653]',
    numClass: 'text-[#0f6e6a]',
  },
  highlights: {
    barClass: 'border-l-[#b45f06]',
    bgClass: 'bg-[#fdf5e9]',
    textClass: 'text-[#7c4004]',
    numClass: 'text-[#b45f06]',
  },
  shareholders: {
    barClass: 'border-l-[#2b4c7e]',
    bgClass: 'bg-[#eef3fa]',
    textClass: 'text-[#1e375c]',
    numClass: 'text-[#2b4c7e]',
  },
  competitors: {
    barClass: 'border-l-[#6b3a5d]',
    bgClass: 'bg-[#f6eff4]',
    textClass: 'text-[#4e2843]',
    numClass: 'text-[#6b3a5d]',
  },
};

export const ReaderCompanyDetailView: React.FC<ReaderCompanyDetailViewProps> = ({
  dossier,
  loading,
  allCompanies,
  followed,
  followedSubSectors = new Set<string>(),
  isAdmin,
  currentUser,
  currentUserId,
  onBack,
  onToggleFollow,
  onToggleFollowSubSector,
  onOpenIndustryReport,
  onOpenNews,
  onOpenCompany,
  onDossierUpdated,
  onTaxonomyUpdated,
  onUserUpdated,
  onOpenWallet,
  onStartAdminRag,
  onStartAdminCollect,
  onMessageAuthor,
  onComparePeers,
  onOpenPricing,
}) => {
  const { locale, t } = useLocale();
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [researchSubView, setResearchSubView] = useState<DeepResearchSubView>('all');
  const [briefCopied, setBriefCopied] = useState(false);
  const [copiedClaimId, setCopiedClaimId] = useState<string | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);
  const isMemberUser = Boolean(
    currentUser && (currentUser.role === 'ADMIN' || currentUser.membershipTier === 'MEMBER'),
  );

  // Dynamic Open Graph, Twitter Card, Canonical URL & Schema.org JSON-LD for company teardown SEO
  useEffect(() => {
    if (!dossier) return;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://starterrace.ai';
    const seoMeta = buildCompanySeoMetadata(dossier, origin);
    return applyCompanySeoMetadata(seoMeta);
  }, [dossier]);

  // Live Open-Science Research (arXiv + Crossref) state
  const [scienceResearch, setScienceResearch] = useState<ScienceResearchPayload | null>(null);
  const [scienceLoading, setScienceLoading] = useState(false);

  // Formal DD Report Request workflow state
  const [myDdRequests, setMyDdRequests] = useState<DdReportRequest[]>([]);
  const [ddFormOpen, setDdFormOpen] = useState(false);
  const [ddPurpose, setDdPurpose] = useState('');
  const [ddUrgency, setDdUrgency] = useState<'STANDARD' | 'URGENT'>('STANDARD');
  const [ddBusy, setDdBusy] = useState(false);
  const [ddNotice, setDdNotice] = useState<string | null>(null);
  const [ddError, setDdError] = useState<string | null>(null);

  // Dual-track Deep Report Unlock & Custom Topic Research state
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);

  const [customRagQuery, setCustomRagQuery] = useState('');
  const [customRagBusy, setCustomRagBusy] = useState(false);
  const [customRagError, setCustomRagError] = useState<string | null>(null);
  const [customRagReport, setCustomRagReport] = useState<CustomRagReportRecord | null>(null);

  // Knowledge Tree Taxonomy Override state
  const [taxonomyBusy, setTaxonomyBusy] = useState(false);
  const [taxonomyNotice, setTaxonomyNotice] = useState<string | null>(null);

  // Verified Company BP Upload & Archive state
  const [bps, setBps] = useState<CompanyBpRecord[]>([]);
  const [canUploadBp, setCanUploadBp] = useState(false);
  const [bpUploadRequirement, setBpUploadRequirement] = useState('');
  const [bpTitle, setBpTitle] = useState('');
  const [bpVersion, setBpVersion] = useState('v1.0');
  const [bpFundingTarget, setBpFundingTarget] = useState('');
  const [bpHighlights, setBpHighlights] = useState('');
  const [bpVisibility, setBpVisibility] = useState<'MEMBERS_ONLY' | 'VERIFIED_INVESTORS_ONLY'>(
    'MEMBERS_ONLY',
  );
  const [bpExternalUrl, setBpExternalUrl] = useState('');
  const [bpSelectedFile, setBpSelectedFile] = useState<{
    name: string;
    mime: string;
    base64: string;
    size: number;
  } | null>(null);
  const [bpUploading, setBpUploading] = useState(false);
  const [bpError, setBpError] = useState<string | null>(null);
  const [bpSuccess, setBpSuccess] = useState<string | null>(null);

  // E-Book Inline Annotations & Company Discussions state
  const [annotations, setAnnotations] = useState<CompanyAnnotation[]>([]);
  const [topics, setTopics] = useState<CompanyDiscussionTopic[]>([]);

  // Hover popover state with smooth hover bridge timer
  const [hoverPopover, setHoverPopover] = useState<{
    items: CompanyAnnotation[];
    rect: DOMRect;
  } | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  // Floating text-selection toolbar (e-book highlighter)
  const [selectionHint, setSelectionHint] = useState<{
    quoteText: string;
    anchorId: string;
    anchorLabel: string;
    x: number;
    y: number;
  } | null>(null);

  // Inline annotation composer modal
  const [composerDraft, setComposerDraft] = useState<{
    anchorId: string;
    anchorLabel: string;
    quoteText: string;
  } | null>(null);
  const [composerComment, setComposerComment] = useState('');
  const [composerSyncToTopic, setComposerSyncToTopic] = useState(true);
  const [composerBusy, setComposerBusy] = useState(false);
  const [markingBusy, setMarkingBusy] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [annotationToast, setAnnotationToast] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareNotice, setShareNotice] = useState<{ permalink: string; copied: boolean } | null>(null);
  const shareTimerRef = useRef<number | null>(null);

  const companySlug = dossier?.company.slug;

  useEffect(() => {
    setHoverPopover(null);
    setSelectionHint(null);
    setComposerDraft(null);
    setTaxonomyNotice(null);
    setBpError(null);
    setBpSuccess(null);
    setShareCopied(false);
    setShareNotice(null);
    setDdFormOpen(false);
    setDdNotice(null);
    setDdError(null);
    setScienceResearch(null);
    if (shareTimerRef.current) {
      window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
    if (!companySlug) return;
    if (!isMemberUser) {
      setAnnotations([]);
      setTopics([]);
      setBps([]);
      setScienceLoading(false);
      return;
    }

    let cancelled = false;
    setScienceLoading(true);
    const loadCommunity = async () => {
      const [annResp, discResp, bpData, sciResp, ddReqResp] = await Promise.all([
        apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/annotations`),
        apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/discussions`),
        bpsApi.listCompanyBps(companySlug).catch(() => null),
        apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/science-research`).catch(() => null),
        apiFetch('/api/dd-requests/mine').catch(() => null),
      ]);
      if (cancelled) return;
      if (annResp.ok) {
        const d = await annResp.json();
        setAnnotations((d.annotations || []) as CompanyAnnotation[]);
      }
      if (discResp.ok) {
        const d = await discResp.json();
        setTopics((d.topics || []) as CompanyDiscussionTopic[]);
      }
      if (bpData) {
        setBps(bpData.bps);
        setCanUploadBp(bpData.canUpload);
        setBpUploadRequirement(bpData.uploadRequirement);
      }
      if (sciResp && sciResp.ok) {
        const rawSci = await sciResp.json();
        const sciData = (rawSci?.research ?? rawSci) as ScienceResearchPayload | null;
        if (sciData && Array.isArray(sciData.papers)) {
          setScienceResearch(sciData);
        }
      }
      if (ddReqResp && ddReqResp.ok) {
        const ddData = await ddReqResp.json();
        setMyDdRequests((ddData.requests || []) as DdReportRequest[]);
      }
      setScienceLoading(false);
    };
    void loadCommunity();
    return () => {
      cancelled = true;
    };
  }, [companySlug, isMemberUser]);

  const directPeers = useMemo(() => {
    if (!dossier) return [];
    return selectDirectPeers(
      dossier.company.slug,
      dossier.subSector,
      dossier.macroDomain,
      allCompanies,
      3,
    );
  }, [dossier, allCompanies]);

  const handleCopyBriefMarkdown = async () => {
    if (!dossier) return;
    const md = formatCompanyBriefMarkdown(dossier);
    await copyTextToClipboard(md);
    setBriefCopied(true);
    setTimeout(() => setBriefCopied(false), 2200);
  };

  const handleCopyClaimCitation = async (cl: {
    id: string;
    claimText: string;
    quoteVerbatim?: string;
    sourceTitle?: string;
    sourceUrl?: string;
    publishedAt?: string;
  }) => {
    if (!dossier) return;
    const text = formatVerbatimQuoteCitation({
      companyName: dossier.company.name,
      claimText: cl.claimText,
      quoteVerbatim: cl.quoteVerbatim,
      sourceTitle: cl.sourceTitle,
      sourceUrl: cl.sourceUrl,
      date: cl.publishedAt?.slice(0, 10),
    });
    await copyTextToClipboard(text);
    setCopiedClaimId(cl.id);
    setTimeout(() => setCopiedClaimId((cur) => (cur === cl.id ? null : cur)), 2000);
  };

  const handleSubmitDdRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossier) return;
    setDdBusy(true);
    setDdError(null);
    setDdNotice(null);
    try {
      const resp = await apiFetch('/api/dd-requests', {
        method: 'POST',
        body: JSON.stringify({
          companySlug: dossier.company.slug,
          companyName: dossier.company.name,
          purpose: ddPurpose.trim() || `请求 ${dossier.company.name} 一手核验深度尽调报告`,
          urgency: ddUrgency,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setDdError(data.error || t('提交尽调报告申请失败', 'Failed to submit DD report request'));
        return;
      }
      if (data.request) {
        setMyDdRequests((prev) => [data.request as DdReportRequest, ...prev]);
      }
      setDdPurpose('');
      setDdFormOpen(false);
      setDdNotice(
        t(
          '您的尽调报告申请已提交至后台治理台，编辑部批复后将第一时间通过站内信通知您。',
          'Your DD report request has been submitted to the admin governance queue. You will be notified via inbox mail upon approval.',
        ),
      );
    } catch {
      setDdError(t('提交请求时网络异常，请稍后重试', 'Network error while submitting request'));
    } finally {
      setDdBusy(false);
    }
  };

  const handleBpFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBpError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setBpSelectedFile(null);
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setBpError(t('BP 文件大小不能超过 8MB。', 'BP file size must not exceed 8MB.'));
      e.target.value = '';
      setBpSelectedFile(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setBpSelectedFile({
        name: file.name,
        mime: file.type || 'application/octet-stream',
        base64,
        size: file.size,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadBp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossier) return;
    setBpUploading(true);
    setBpError(null);
    setBpSuccess(null);
    try {
      const res = await bpsApi.uploadCompanyBp(dossier.company.slug, {
        title: bpTitle.trim(),
        versionLabel: bpVersion.trim() || 'v1.0',
        fundingTarget: bpFundingTarget.trim() || undefined,
        highlights: bpHighlights.trim() || undefined,
        visibility: bpVisibility,
        externalUrl: bpExternalUrl.trim() || undefined,
        fileName: bpSelectedFile?.name,
        fileMime: bpSelectedFile?.mime,
        fileDataBase64: bpSelectedFile?.base64,
      });
      setBps((prev) => [res.bp, ...prev]);
      setBpTitle('');
      setBpFundingTarget('');
      setBpHighlights('');
      setBpExternalUrl('');
      setBpSelectedFile(null);
      setBpSuccess(
        t(
          `BP「${res.bp.title}」已成功归档并关联至 ${dossier.company.name}。`,
          `BP "${res.bp.title}" uploaded and linked to ${dossier.company.name}.`,
        ),
      );
    } catch (err) {
      setBpError(err instanceof Error ? err.message : t('上传 BP 失败', 'BP upload failed'));
    } finally {
      setBpUploading(false);
    }
  };

  const handleDownloadBp = async (bp: CompanyBpRecord) => {
    if (!dossier) return;
    try {
      const resp = await apiFetch(
        `/api/companies/${encodeURIComponent(dossier.company.slug)}/bps/${encodeURIComponent(bp.id)}/download`,
      );
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        setBpError(errData.error || t('下载 BP 失败', 'Download failed'));
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = bp.fileName || `${dossier.company.slug}-bp.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setBpError(t('下载 BP 时网络异常', 'Network error while downloading BP'));
    }
  };

  const handleDeleteBp = async (bpId: string) => {
    if (!dossier) return;
    try {
      await bpsApi.deleteCompanyBp(dossier.company.slug, bpId);
      setBps((prev) => prev.filter((item) => item.id !== bpId));
    } catch (err) {
      setBpError(err instanceof Error ? err.message : t('删除 BP 失败', 'Delete failed'));
    }
  };

  const handleApplyTaxonomyOverride = async () => {
    if (!dossier?.techAssessment) return;
    const rev = dossier.techAssessment.taxonomyReview;
    setTaxonomyBusy(true);
    setTaxonomyNotice(null);
    try {
      await techRagApi.applyTaxonomyOverride(
        dossier.company.slug,
        rev.recommendedMacroDomain,
        rev.recommendedSubSector,
        rev.rationale,
      );
      const refreshedResp = await apiFetch(
        `/api/companies/${encodeURIComponent(dossier.company.slug)}`,
      );
      if (refreshedResp.ok) {
        const refreshed = (await refreshedResp.json()) as CompanyDossier;
        onDossierUpdated(refreshed);
      }
      if (onTaxonomyUpdated) {
        await onTaxonomyUpdated();
      }
      setTaxonomyNotice(
        t(
          `已将知识树分类更新为「${rev.recommendedMacroDomain} / ${rev.recommendedSubSector}」。`,
          `Taxonomy updated to "${rev.recommendedMacroDomain} / ${rev.recommendedSubSector}".`,
        ),
      );
    } finally {
      setTaxonomyBusy(false);
    }
  };

  const cancelCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleHoverTag = (items: CompanyAnnotation[], rect: DOMRect) => {
    cancelCloseTimer();
    setHoverPopover({ items, rect });
  };

  const handleLeaveTag = () => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setHoverPopover(null);
    }, 220);
  };

  const handleArticleMouseUp = () => {
    if (activeTab === 'discuss') return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      setSelectionHint(null);
      return;
    }
    const text = sel.toString().trim();
    if (text.length < 2 || text.length > 220) {
      setSelectionHint(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const commonEl =
      range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? (range.commonAncestorContainer as HTMLElement)
        : range.commonAncestorContainer.parentElement;

    if (!commonEl || !articleRef.current?.contains(commonEl)) {
      setSelectionHint(null);
      return;
    }

    const anchorEl = commonEl.closest<HTMLElement>('[data-anchor-id]');
    const anchorId = anchorEl?.dataset.anchorId || `tab:${activeTab}`;
    const anchorLabel = anchorEl?.dataset.anchorLabel || '正文划词批注';
    const rect = range.getBoundingClientRect();
    setSelectionHint({
      quoteText: text,
      anchorId,
      anchorLabel,
      x: Math.max(80, Math.min(window.innerWidth - 110, rect.left + rect.width / 2)),
      y: Math.max(64, rect.top - 42),
    });
  };

  const showAnnotationToast = (msg: string) => {
    setAnnotationToast(msg);
    window.setTimeout(() => {
      setAnnotationToast((cur) => (cur === msg ? null : cur));
    }, 3600);
  };

  const openComposer = (anchorId: string, anchorLabel: string, quoteText: string) => {
    setSelectionHint(null);
    setHoverPopover(null);
    setComposerError(null);
    setComposerComment('');
    setComposerSyncToTopic(true);
    setComposerDraft({ anchorId, anchorLabel, quoteText });
  };

  const handleQuickMark = async () => {
    if (!dossier || !selectionHint || markingBusy) return;
    setMarkingBusy(true);
    try {
      const resp = await apiFetch(
        `/api/companies/${encodeURIComponent(dossier.company.slug)}/annotations`,
        {
          method: 'POST',
          body: JSON.stringify({
            anchorId: selectionHint.anchorId,
            anchorLabel: selectionHint.anchorLabel,
            quoteText: selectionHint.quoteText,
            comment: '已划词标记重点',
            annotationKind: 'HIGHLIGHT',
            syncToTopic: false,
          }),
        },
      );
      const data = await resp.json();
      if (!resp.ok) {
        showAnnotationToast(data.error || '划词标记失败，请先登录会员账号');
        return;
      }
      const created = data.annotation as CompanyAnnotation;
      setAnnotations((prev) => [created, ...prev]);
      setSelectionHint(null);
      window.getSelection()?.removeAllRanges();
      showAnnotationToast('已标记重点（已自动标注数字符号并存入「我的工作台 → 我的笔记」）');
    } finally {
      setMarkingBusy(false);
    }
  };

  const handleCreateAnnotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossier || !composerDraft) return;
    setComposerBusy(true);
    setComposerError(null);
    try {
      const resp = await apiFetch(
        `/api/companies/${encodeURIComponent(dossier.company.slug)}/annotations`,
        {
          method: 'POST',
          body: JSON.stringify({
            anchorId: composerDraft.anchorId,
            anchorLabel: composerDraft.anchorLabel,
            quoteText: composerDraft.quoteText,
            comment: composerComment.trim(),
            annotationKind: 'COMMENT',
            syncToTopic: composerSyncToTopic,
          }),
        },
      );
      const data = await resp.json();
      if (!resp.ok) {
        setComposerError(data.error || '发表批注失败');
        return;
      }
      const created = data.annotation as CompanyAnnotation;
      setAnnotations((prev) => [created, ...prev]);
      if (data.linkedTopic) {
        setTopics((prev) => [data.linkedTopic as CompanyDiscussionTopic, ...prev]);
      }
      setComposerDraft(null);
      setComposerComment('');
      showAnnotationToast(
        data.linkedTopic
          ? '已发布划词评论，已同步展示至「公司话题」并存入「我的笔记」'
          : '已发布划词评论，并归档至「我的工作台 → 我的笔记」',
      );
    } finally {
      setComposerBusy(false);
    }
  };

  const handleReplyAnnotation = async (annotationId: string, content: string) => {
    const resp = await apiFetch(`/api/annotations/${encodeURIComponent(annotationId)}/replies`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
    if (resp.ok) {
      const data = await resp.json();
      const updated = data.annotation as CompanyAnnotation;
      setAnnotations((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setHoverPopover((cur) =>
        cur
          ? { ...cur, items: cur.items.map((item) => (item.id === updated.id ? updated : item)) }
          : null,
      );
    }
  };

  const handleUpvoteAnnotation = async (annotationId: string) => {
    const resp = await apiFetch(`/api/annotations/${encodeURIComponent(annotationId)}/upvote`, {
      method: 'POST',
    });
    if (resp.ok) {
      const data = await resp.json();
      const updated = data.annotation as CompanyAnnotation;
      setAnnotations((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setHoverPopover((cur) =>
        cur
          ? { ...cur, items: cur.items.map((item) => (item.id === updated.id ? updated : item)) }
          : null,
      );
    }
  };

  const handleUnlockDeepReport = async () => {
    if (!dossier) return;
    setUnlockBusy(true);
    setUnlockError(null);
    setUnlockNotice(null);
    try {
      const resp = await apiFetch(
        `/api/companies/${encodeURIComponent(dossier.company.slug)}/unlock-deep-report`,
        { method: 'POST' },
      );
      const data = await resp.json();
      if (!resp.ok) {
        setUnlockError(data.error || '解锁失败');
        return;
      }
      if (data.user) onUserUpdated(data.user as PublicUser);
      if (data.dossier) onDossierUpdated(data.dossier as CompanyDossier);
      setUnlockNotice(
        data.costPoints > 0
          ? `已消耗 ${data.costPoints} 积分永久解锁「${dossier.company.name}」全部 10 段深度拆解，后续阅读不再重复扣费。`
          : `已为您开启「${dossier.company.name}」完整深度拆解全文。`,
      );
    } finally {
      setUnlockBusy(false);
    }
  };

  const handleRunCustomRagReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dossier) return;
    setCustomRagBusy(true);
    setCustomRagError(null);
    try {
      const resp = await apiFetch(
        `/api/companies/${encodeURIComponent(dossier.company.slug)}/custom-rag-report`,
        {
          method: 'POST',
          body: JSON.stringify({ query: customRagQuery.trim() || undefined }),
        },
      );
      const data = await resp.json();
      if (!resp.ok) {
        setCustomRagError(data.error || '生成定制研报失败');
        return;
      }
      if (data.user) onUserUpdated(data.user as PublicUser);
      if (data.report) setCustomRagReport(data.report as CustomRagReportRecord);
    } finally {
      setCustomRagBusy(false);
    }
  };

  const handleDeleteAnnotation = async (annotationId: string) => {
    const resp = await apiFetch(`/api/annotations/${encodeURIComponent(annotationId)}`, {
      method: 'DELETE',
    });
    if (resp.ok) {
      setAnnotations((prev) => prev.filter((a) => a.id !== annotationId));
      setHoverPopover((cur) => {
        if (!cur) return null;
        const remaining = cur.items.filter((i) => i.id !== annotationId);
        return remaining.length > 0 ? { ...cur, items: remaining } : null;
      });
    }
  };

  const scoreItems = useMemo(() => {
    if (!dossier?.article?.scores) return [];
    return Object.entries(dossier.article.scores).map(([key, val]) => ({
      key,
      label: DIM_LABELS[key] || key,
      score: val.score,
      score100: Math.round(val.score * 20),
      rationale: val.rationale,
      confidence: val.confidence,
    }));
  }, [dossier]);

  const compositeScore = useMemo(() => {
    if (!dossier) return 0;
    if (scoreItems.length > 0) {
      const avg = scoreItems.reduce((acc, s) => acc + s.score, 0) / scoreItems.length;
      return Math.min(99, Math.round(avg * 18 + (dossier.bmCoveragePct / 100) * 8));
    }
    return Math.min(95, Math.round(70 + (dossier.bmCoveragePct / 100) * 18));
  }, [dossier, scoreItems]);

  const fanBranches = useMemo(() => {
    if (!dossier) return [];
    const domainPeers = allCompanies.filter((c) => c.macroDomain === dossier.macroDomain);
    const subMap = new Map<string, number>();
    for (const c of domainPeers) {
      subMap.set(c.subSector, (subMap.get(c.subSector) || 0) + 1);
    }
    const entries = Array.from(subMap.entries())
      .sort((a, b) =>
        a[0] === dossier.subSector ? -1 : b[0] === dossier.subSector ? 1 : b[1] - a[1],
      )
      .slice(0, 6);
    const currentIdx = entries.findIndex((e) => e[0] === dossier.subSector);
    if (currentIdx > -1 && entries.length >= 3) {
      const [curr] = entries.splice(currentIdx, 1);
      entries.splice(Math.floor(entries.length / 2), 0, curr);
    }
    return entries;
  }, [dossier, allCompanies]);

  if (loading || !dossier) {
    return (
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3f3f3f] hover:text-[#e3120b] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回公司列表</span>
        </button>
        <div className="border border-[#dcd8cf] p-8 space-y-4">
          <div className="h-8 w-1/3 bg-[#f7f5f0]" />
          <div className="h-4 w-2/3 bg-[#f7f5f0]" />
          <div className="grid grid-cols-2 gap-6 pt-4">
            <div className="h-64 bg-[#f7f5f0]" />
            <div className="h-64 bg-[#f7f5f0]" />
          </div>
        </div>
      </div>
    );
  }

  const { company, article, bmProfile, claims, signals, relatedCompanies } = dossier;
  const displayName = formatCompanyDisplayName(company.name, company.country, company.slug);
  const countryFlag = getCountryFlag(company.country);
  const comparables = article?.comparables || [];
  const opportunitySection = article?.sections.find((s) => s.key === 'opportunity');
  const cleanRound = formatCleanRound(company.funding?.latest_round, locale);
  const fundingLabel =
    cleanRound && cleanRound !== '未披露' && cleanRound !== 'Undisclosed'
      ? `${cleanRound}${company.funding?.amount ? ` · ${formatUsd(company.funding.amount)}` : ''}`
      : '未公开披露';

  // Filter out internal workflow/pipeline boilerplate from PR events & claims
  const displaySignals = (() => {
    const cleaned = signals
      .map((sig) => {
        const rawSummary = String(sig.summary || '').trim();
        if (
          /WF-\d+|自动建档|未核对初版|未核实版|待核验投资方|多公司定向批采|批采初稿/.test(rawSummary)
        ) {
          return null;
        }
        const safeSummary = stripPipelineMetaText(rawSummary);
        if (!safeSummary) return null;
        return { ...sig, summary: safeSummary };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (cleaned.length > 0) return cleaned;

    const fallback: typeof signals = [];
    const fallbackDate =
      (company.funding?.announced_at && /^\d{4}-\d{2}/.test(company.funding.announced_at)
        ? company.funding.announced_at.slice(0, 10)
        : article?.draftedAt?.slice(0, 10)) || '2026-03-01';

    if (cleanRound && cleanRound !== '未披露' && cleanRound !== 'Undisclosed') {
      const investors = (company.funding?.investors || []).filter(
        (inv) => inv && !/待核验|待补充|未知/i.test(inv),
      );
      fallback.push({
        id: `pr-funding-${company.slug}`,
        companySlug: company.slug,
        companyName: displayName,
        signalType: 'FUNDING',
        sourceClass: t('公开投融资披露', 'Public Financing Disclosure'),
        title: `${displayName} · ${cleanRound}`,
        sourceUrl: company.websiteUrl || '',
        summary: `${displayName} 披露完成 ${cleanRound}${
          company.funding?.amount ? `（${formatUsd(company.funding.amount)}）` : ''
        } 融资${investors.length > 0 ? `，参与机构包括 ${investors.slice(0, 4).join('、')}` : ''}。`,
        occurredAt: fallbackDate,
        detectedAt: fallbackDate,
        confidence: 'HIGH',
        reviewStatus: 'APPROVED',
        priorityBand: 'P1',
      });
    }

    const cleanOneLiner = stripPipelineMetaText(company.oneLiner || '');
    if (cleanOneLiner) {
      const foundedYm = formatFoundedYearMonth(
        company.foundedAt,
        company.funding?.announced_at,
        company.slug,
        locale,
      );
      fallback.push({
        id: `pr-product-${company.slug}`,
        companySlug: company.slug,
        companyName: displayName,
        signalType: 'PRODUCT_LAUNCH',
        sourceClass: t('企业官网与公开产品动态', 'Official Website & Product Release'),
        title: `${displayName} · ${t('核心产品与业务定位', 'Core Product & Positioning')}`,
        sourceUrl: company.websiteUrl || '',
        summary: `${displayName}（${foundedYm}）聚焦「${formatSubSectorLabel(
          dossier.subSector,
          locale,
        )}」方向，推进核心产品落地：${cleanOneLiner}`,
        occurredAt: fallbackDate,
        detectedAt: fallbackDate,
        confidence: 'MEDIUM',
        reviewStatus: 'APPROVED',
        priorityBand: 'P2',
      });
    }

    return fallback;
  })();

  const displayClaims = claims
    .map((cl) => {
      const cleanedText = stripPipelineMetaText(cl.claimText || '');
      if (!cleanedText) return null;
      const cleanedQuote = cl.quoteVerbatim ? stripPipelineMetaText(cl.quoteVerbatim) : '';
      return {
        ...cl,
        claimText: cleanedText,
        quoteVerbatim: cleanedQuote || undefined,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const radarAxes =
    scoreItems.length >= 3
      ? scoreItems.slice(0, 6)
      : [
          { key: 'm', label: '市场规模', score: 4, score100: 80, rationale: '基于行业体量评估', confidence: 0.7 },
          { key: 'p', label: '产品力', score: 4, score100: 80, rationale: '产品能力评估', confidence: 0.7 },
          { key: 'c', label: '成本结构', score: 3, score100: 60, rationale: '毛利与算力结构', confidence: 0.6 },
          { key: 't', label: '团队背景', score: 4, score100: 80, rationale: '核心团队履历', confidence: 0.7 },
          { key: 'f', label: '融资实力', score: 4, score100: 80, rationale: '资本支持度', confidence: 0.7 },
        ];

  const cx = 195;
  const cy = 152;
  const maxR = 104;
  const radarPolygonPoints = radarAxes
    .map((axis, idx) => {
      const angle = (Math.PI * 2 * idx) / radarAxes.length - Math.PI / 2;
      const r = (Math.max(1, Math.min(5, axis.score)) / 5) * maxR;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');

  const handleShareDossier = async () => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://starterrace.app';
    const payload = buildDossierSharePayload({
      origin,
      slug: company.slug,
      displayName,
      subSector: dossier.subSector,
      fundingLabel,
      compositeScore,
      oneLiner: company.oneLiner,
      locale,
    });
    const ok = await copyTextToClipboard(payload.clipboardText);
    setShareCopied(ok);
    setShareNotice({ permalink: payload.permalink, copied: ok });
    if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
    shareTimerRef.current = window.setTimeout(() => {
      setShareCopied(false);
      setShareNotice(null);
      shareTimerRef.current = null;
    }, 3200);
  };

  const foundedMonthLabel = formatFoundedYearMonth(
    company.foundedAt,
    company.funding?.announced_at,
    company.slug,
    locale,
  );
  const subSectorReport = useMemo(
    () => buildSubSectorIndustryReport(dossier.subSector, allCompanies),
    [dossier.subSector, allCompanies],
  );
  const companyDdRequests = useMemo(
    () => myDdRequests.filter((r) => r.companySlug === company.slug),
    [myDdRequests, company.slug],
  );
  const competitorPeers = dossier.competitorPeers || [];

  const activeTabLabelMap: Record<DetailTab, string> = {
    overview: t('概览与评分', 'Overview & Score'),
    research: t('深度研究', 'Deep Research'),
    industry: t('行业分析', 'Industry Analysis'),
    opps: t('对标分析', 'Competitive Benchmark'),
    trust: t('核验证据', 'Evidence'),
    discuss: t('话题讨论', 'Discussions'),
  };
  const activeTabLabel = activeTabLabelMap[activeTab];

  return (
    <>
      <ReadingProgressBar
        targetRef={articleRef}
        companyName={displayName}
        activeSectionLabel={activeTabLabel}
        resetKey={`${company.slug}:${activeTab}`}
      />
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-6 pb-14 space-y-5">
      {/* Back navigation + E-book annotation hint */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#3f3f3f] hover:text-[#e3120b] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回公司列表</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] bg-[#fdf6dd] border border-[#e3c97b] text-[#6d5312]">
            <Highlighter className="w-3.5 h-3.5 text-[#b45f06]" />
            <span>
              划词批注已开启 · 选中文本可「标记 / 评论」，标注处显示数字符号 ①② ({annotations.length})
            </span>
          </span>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() =>
                  onStartAdminRag(
                    `深度拆解 ${company.name} 的商业模式、壁垒护城河与可复制的中国机会`,
                    company.slug,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#131327] text-white hover:bg-[#e3120b] rounded-[3px] transition-colors cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>在后台发起专题研究</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onStartAdminCollect(company.slug, `${company.name} 最新融资、定价与商业模式证据`)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-[#121212] border border-[#121212] hover:border-[#e3120b] hover:text-[#e3120b] rounded-[3px] transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>补充证据采集</span>
              </button>
            </>
          )}
        </div>
      </div>

      {shareNotice && (
        <div
          role="status"
          data-testid="share-copied-toast"
          className="px-4 py-2.5 bg-[#ebf5f4] border border-[#0f6e6a] text-xs font-semibold text-[#0c4f4c] flex items-center justify-between gap-3 flex-wrap"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#0f6e6a] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {shareNotice.copied
                ? t(
                    `已复制公司链接与简短摘要到剪贴板：${shareNotice.permalink}`,
                    `Copied permalink & short summary to clipboard: ${shareNotice.permalink}`,
                  )
                : t(
                    `分享链接：${shareNotice.permalink}`,
                    `Share permalink: ${shareNotice.permalink}`,
                  )}
            </span>
          </span>
          <button
            type="button"
            onClick={() => setShareNotice(null)}
            className="text-[#0f6e6a] underline cursor-pointer shrink-0"
          >
            {t('关闭', 'Dismiss')}
          </button>
        </div>
      )}

      {annotationToast && (
        <div
          role="status"
          className="px-4 py-2.5 bg-[#ebf5f4] border border-[#0f6e6a] text-xs font-semibold text-[#0c4f4c] flex items-center justify-between gap-3"
        >
          <span>{annotationToast}</span>
          <button
            type="button"
            onClick={() => setAnnotationToast(null)}
            className="text-[#0f6e6a] underline cursor-pointer shrink-0"
          >
            关闭
          </button>
        </div>
      )}

      {/* Main Economist Detail Frame (supports e-book text selection anywhere inside) */}
      <article
        ref={articleRef}
        onMouseUp={handleArticleMouseUp}
        className="border border-[#121212] rounded-[2px] bg-white overflow-hidden"
      >
        {/* Guest Weekly Open Sample Banner */}
        {dossier.isGuestWeeklySample && !isMemberUser && (
          <div
            data-testid="guest-sample-detail-banner"
            className="px-6 py-3 bg-[#0f6e6a] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-data font-bold uppercase tracking-wider px-1.5 py-0.5 bg-white text-[#0f6e6a]">
                {t(`本周免费全解样板 · ${dossier.weeklySampleWeekKey || ''}`, `WEEKLY OPEN SAMPLE`)}
              </span>
              <span>
                {t(
                  '您正在免登录体验完整逐字证据与 10 段深度拆解；开通会员即可解锁全库 4,200+ 家硬科技公司与对比矩阵。',
                  'You are previewing the full weekly sample dossier. Activate membership to unlock all 4,200+ dossiers & comparison matrix.',
                )}
              </span>
            </div>
            {onOpenPricing && (
              <button
                type="button"
                onClick={onOpenPricing}
                className="shrink-0 px-3 py-1 font-bold bg-white text-[#121212] hover:bg-[#ffeceb] hover:text-[#e3120b] transition-colors cursor-pointer"
              >
                {t('开通会员解锁全站 →', 'Unlock Full Access →')}
              </button>
            )}
          </div>
        )}

        {/* Header */}
        <header className="px-6 py-5 border-b border-[#dcd8cf] bg-[#f7f5f0] flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="space-y-2.5 max-w-[740px]">
            <div className="flex items-center gap-2 flex-wrap text-xs font-semibold">
              <span className="text-[#e3120b]">
                {formatMacroDomainLabel(dossier.macroDomain, locale)}
              </span>
              <span className="text-[#dcd8cf]">/</span>
              <span className="text-[#3f3f3f]">{dossier.subSector}</span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-[#dcd8cf] font-data text-[11px] text-[#121212]">
                <span aria-hidden="true">{countryFlag}</span>
                <span>{formatCountryLabel(company.country, locale)}</span>
              </span>
              <span className="px-1.5 py-0.5 bg-[#131327] text-white text-[10.5px] font-bold">
                {formatAiCategoryLabel(company.aiCategory, locale)}
              </span>
              <span className="px-1.5 py-0.5 bg-white border border-[#121212] font-data text-[10.5px] font-bold text-[#121212]">
                {fundingLabel}
              </span>
              <span
                data-testid="company-founded-month"
                className="px-1.5 py-0.5 bg-white border border-[#dcd8cf] font-data text-[10.5px] font-semibold text-[#3f3f3f]"
              >
                {t(`成立于 ${foundedMonthLabel}`, `Founded ${foundedMonthLabel}`)}
              </span>
              <BlockAnnotationTag
                anchorId="overview:summary"
                anchorLabel="公司摘要 · 概览"
                defaultQuote={company.oneLiner.slice(0, 48)}
                annotations={annotations}
                onHoverTag={handleHoverTag}
                onLeaveTag={handleLeaveTag}
                onStartAnnotate={openComposer}
              />
            </div>

            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="font-editorial text-[30px] sm:text-[34px] font-bold leading-tight text-[#121212]">
                {displayName}
              </h1>
              <span className="font-data text-xs text-[#6f6f6f]">{company.slug}</span>
              {company.websiteUrl && (
                <a
                  href={company.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f6e6a] hover:underline"
                >
                  <span>{t('官网', 'Website')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <p className="text-[15px] text-[#3f3f3f] leading-relaxed">
              <AnnotatableText
                text={company.oneLiner}
                anchorId="overview:summary"
                anchorLabel="公司摘要 · 概览"
                annotations={annotations}
                onHoverTag={handleHoverTag}
                onLeaveTag={handleLeaveTag}
              />
            </p>
          </div>

          {/* Right Score & Follow Controls */}
          <div className="flex md:flex-col items-center md:items-end justify-between gap-3 shrink-0">
            <div className="text-left md:text-right">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6f6f6f]">
                {t('综合可复制评分', 'Composite Score')}
              </p>
              <p className="font-editorial text-[38px] font-bold leading-none text-[#e3120b] font-data mt-0.5">
                {compositeScore}
                <span className="text-sm text-[#6f6f6f] font-normal ml-1">/ 100</span>
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-end">
              <button
                type="button"
                data-testid="export-company-brief-btn"
                onClick={() => void handleCopyBriefMarkdown()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  briefCopied
                    ? 'bg-[#ebf5f4] border-[#0f6e6a] text-[#0f6e6a]'
                    : 'bg-white border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white'
                }`}
              >
                {briefCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('已复制简报', 'Copied Brief')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('导出简报 MD', 'Copy Brief')}</span>
                  </>
                )}
              </button>

              {onComparePeers && isMemberUser && (
                <button
                  type="button"
                  data-testid="detail-compare-btn"
                  onClick={() =>
                    onComparePeers([
                      company.slug,
                      ...directPeers.slice(0, 2).map((p) => p.slug),
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#0f6e6a] text-[#0f6e6a] bg-white hover:bg-[#0f6e6a] hover:text-white transition-colors cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('同赛道对比', 'Compare Peers')}</span>
                </button>
              )}

              <button
                type="button"
                data-testid="share-dossier-btn"
                onClick={() => void handleShareDossier()}
                aria-label={t(`分享 ${displayName} 公司档案`, `Share ${displayName} dossier`)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold rounded-full border transition-colors cursor-pointer ${
                  shareCopied
                    ? 'bg-[#ebf5f4] border-[#0f6e6a] text-[#0f6e6a]'
                    : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                }`}
              >
                {shareCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('已复制分享', 'Copied')}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('分享', 'Share')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleFollow(company.slug)}
                className={`px-4 py-1.5 text-sm font-semibold rounded-full border transition-colors cursor-pointer ${
                  followed
                    ? 'bg-[#e3120b] border-[#e3120b] text-white'
                    : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                }`}
              >
                {followed ? t('✓ 已关注 · 预警已开', '✓ Following · Alerts On') : t('＋ 关注此公司', '+ Follow')}
              </button>
            </div>
          </div>
        </header>

        {/* Subtabs */}
        <div
          role="tablist"
          aria-label={t('公司详情子页签', 'Company detail tabs')}
          className="flex items-center gap-1 px-4 sm:px-6 border-b border-[#dcd8cf] bg-white overflow-x-auto no-scrollbar"
        >
          {[
            { id: 'overview' as const, label: t('概览与评分', 'Overview') },
            {
              id: 'research' as const,
              label: t(
                `深度研究 (${dossier.deepReportTotalSections ?? article?.sections.length ?? 0})${dossier.deepReportLocked ? ' · 锁' : ''}`,
                `Deep Research (${dossier.deepReportTotalSections ?? article?.sections.length ?? 0})${dossier.deepReportLocked ? ' · Locked' : ''}`,
              ),
            },
            {
              id: 'industry' as const,
              label: t('行业分析', 'Industry Analysis'),
            },
            {
              id: 'opps' as const,
              label: t(
                `对标分析 (${competitorPeers.length + comparables.length})`,
                `Benchmarks (${competitorPeers.length + comparables.length})`,
              ),
            },
            { id: 'trust' as const, label: t(`核验证据 (${claims.length})`, `Evidence (${claims.length})`) },
            { id: 'discuss' as const, label: t(`话题 (${topics.length})`, `Discussions (${topics.length})`) },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                data-testid={`detail-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3.5 py-3.5 text-[14px] whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'font-bold text-[#121212]'
                    : 'font-medium text-[#6f6f6f] hover:text-[#121212]'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[3px] bg-[#e3120b]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Panel 1: Overview */}
        {activeTab === 'overview' && (
          <div>
            {/* Executive Snapshot */}
            {dossier.draftDueDiligence?.unverifiedNarrativeSummary && (() => {
              const snapshot = dossier.draftDueDiligence.unverifiedNarrativeSummary;
              const structuredSections =
                snapshot.sections && snapshot.sections.length > 0
                  ? snapshot.sections
                  : [
                      {
                        no: '01',
                        key: 'intro' as const,
                        titleZh: '企业全景',
                        titleEn: 'Snapshot',
                        body: snapshot.text,
                      },
                    ];
              return (
                <section
                  data-testid="executive-snapshot-overview"
                  data-anchor-id="overview:snapshot"
                  data-anchor-label={t('企业全景速览', 'Executive Snapshot')}
                  className="p-6 bg-[#fbf9f4] border-b border-[#dcd8cf] space-y-3.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#e4dfd4]">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                        {t('企业全景速览', 'Executive Snapshot')}
                      </h2>
                      <span className="font-data text-xs text-[#6f6f6f]">
                        {t(`成立时间：${foundedMonthLabel}`, `Founded: ${foundedMonthLabel}`)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <BlockAnnotationTag
                        anchorId="overview:snapshot"
                        anchorLabel={t('企业全景速览', 'Executive Snapshot')}
                        defaultQuote={snapshot.text.slice(0, 64)}
                        annotations={annotations}
                        onHoverTag={handleHoverTag}
                        onLeaveTag={handleLeaveTag}
                        onStartAnnotate={openComposer}
                      />
                      <button
                        type="button"
                        onClick={() => setActiveTab('research')}
                        className="px-2.5 py-1 bg-[#121212] text-white text-xs font-bold hover:bg-[#e3120b] transition-colors cursor-pointer"
                      >
                        {t('进入深度研究 →', 'Open Deep Research →')}
                      </button>
                    </div>
                  </div>

                  <div
                    data-testid="executive-snapshot-sections"
                    className="bg-white border border-[#e6e1d7] divide-y divide-[#ece7dc]"
                  >
                    {structuredSections.map((sec) => {
                      const style =
                        SNAPSHOT_SUBSECTION_STYLES[sec.key] || SNAPSHOT_SUBSECTION_STYLES.intro;
                      return (
                        <div
                          key={sec.key}
                          data-testid={`snapshot-section-${sec.key}`}
                          className="grid grid-cols-1 sm:grid-cols-[152px_minmax(0,1fr)] gap-2.5 sm:gap-5 px-4 py-3.5 items-start"
                        >
                          <div className="sm:pt-0.5">
                            <div
                              className={`flex items-center gap-2 w-full sm:w-[144px] px-2.5 py-1.5 border-l-[4px] ${style.barClass} ${style.bgClass}`}
                            >
                              <span
                                className={`font-data text-[11px] font-bold tabular-nums leading-none ${style.numClass}`}
                              >
                                {sec.no}
                              </span>
                              <h3
                                className={`text-[13px] font-bold tracking-[0.02em] leading-none whitespace-nowrap ${style.textClass}`}
                              >
                                {locale === 'en' ? sec.titleEn : sec.titleZh}
                              </h3>
                            </div>
                          </div>

                          <p className="text-[14px] leading-[1.85] text-[#1f1f1f] tracking-[0.01em] min-w-0">
                            <AnnotatableText
                              text={sec.body}
                              anchorId="overview:snapshot"
                              anchorLabel={t('企业全景速览', 'Executive Snapshot')}
                              annotations={annotations}
                              onHoverTag={handleHoverTag}
                              onLeaveTag={handleLeaveTag}
                            />
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {/* Company Recent PR & Milestone Dynamics (Linked to News & Follower Alerts) */}
            <section
              data-testid="company-dynamics-section"
              className="p-6 bg-white border-b border-[#dcd8cf] space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#e4dfd4]">
                <div className="flex items-center gap-2 flex-wrap">
                  <Newspaper className="w-4 h-4 text-[#e3120b]" aria-hidden="true" />
                  <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                    {t(`公司动态 · 近期 PR 与里程碑 (${displaySignals.length})`, `Company Dynamics & Recent PR (${displaySignals.length})`)}
                  </h2>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onToggleFollow(company.slug)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold border transition-colors cursor-pointer ${
                      followed
                        ? 'bg-[#ebf5f4] border-[#0f6e6a] text-[#0f6e6a]'
                        : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {followed
                        ? t('已联动关注者预警通知', 'Follower Alerts Active')
                        : t('关注并开启预警通知', 'Follow for Alerts')}
                    </span>
                  </button>
                  {onOpenNews && (
                    <button
                      type="button"
                      onClick={onOpenNews}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#0f6e6a] border border-[#0f6e6a]/40 hover:bg-[#0f6e6a] hover:text-white transition-colors cursor-pointer"
                    >
                      <span>{t('联动全站资讯', 'Open News Feed')}</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {displaySignals.length === 0 ? (
                <p className="text-xs text-[#6f6f6f] py-3">
                  {t('暂未收录近期公开 PR 动态事件，关注后有新动态将自动写入站内预警。', 'No recent PR events logged yet. Follow to receive automated alerts.')}
                </p>
              ) : (
                <div className="divide-y divide-[#ece7dc] border border-[#e6e1d7]">
                  {displaySignals.slice(0, 6).map((sig) => (
                    <div
                      key={sig.id}
                      className="p-3.5 bg-[#fcfbf8] hover:bg-[#f7f5f0] transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap font-data text-[11px]">
                          <span className="font-bold text-[#e3120b]">
                            {sig.detectedAt.slice(0, 10)}
                          </span>
                          <span className="text-[#c5bfb2]">·</span>
                          <span className="font-bold text-[#121212] uppercase">
                            {sig.signalType === 'FUNDING'
                              ? t('融资披露', 'FUNDING')
                              : sig.signalType === 'PRODUCT_LAUNCH'
                                ? t('产品发布', 'PRODUCT')
                                : sig.signalType === 'PARTNERSHIP'
                                  ? t('生态合作', 'PARTNERSHIP')
                                  : sig.signalType === 'HIRING'
                                    ? t('核心团队', 'HIRING')
                                    : sig.signalType}
                          </span>
                          <span className="text-[#c5bfb2]">·</span>
                          <span className="text-[#6f6f6f]">
                            {t('来源：', 'Source: ')}
                            {sig.sourceClass}
                          </span>
                        </div>
                        <p className="text-[13.5px] text-[#1f1f1f] leading-relaxed">
                          {sig.summary || `${company.name} ${sig.signalType}`}
                        </p>
                      </div>
                      {sig.sourceUrl && (
                        <a
                          href={sig.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f6e6a] hover:underline shrink-0"
                        >
                          <span>{t('查看原文', 'Source')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#dcd8cf]">
              {/* Left: Multi-Dim Radar Chart + Score Table */}
              <div className="lg:col-span-6 p-6 space-y-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                      量化评分雷达图
                    </h2>
                    <p className="text-xs text-[#6f6f6f] mt-0.5">
                      从市场规模、产品力、成本结构、团队背景、融资实力与合规监管六维评估。
                    </p>
                  </div>
                  <BlockAnnotationTag
                    anchorId="overview:radar"
                    anchorLabel="量化评分雷达图"
                    defaultQuote={`${company.name} 综合可复制评分 ${compositeScore}/100`}
                    annotations={annotations}
                    onHoverTag={handleHoverTag}
                    onLeaveTag={handleLeaveTag}
                    onStartAnnotate={openComposer}
                  />
                </div>

                <svg
                  viewBox="0 0 390 304"
                  className="w-full max-w-[380px] mx-auto block"
                  role="img"
                  aria-label={`${company.name} 多维评分雷达图`}
                >
                  {[0.25, 0.5, 0.75, 1].map((ratio) => {
                    const pts = radarAxes
                      .map((_, idx) => {
                        const angle = (Math.PI * 2 * idx) / radarAxes.length - Math.PI / 2;
                        const r = maxR * ratio;
                        return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
                      })
                      .join(' ');
                    return (
                      <polygon
                        key={ratio}
                        points={pts}
                        fill="none"
                        stroke="#dcd8cf"
                        strokeWidth={ratio === 1 ? '1.3' : '0.8'}
                      />
                    );
                  })}

                  {radarAxes.map((axis, idx) => {
                    const angle = (Math.PI * 2 * idx) / radarAxes.length - Math.PI / 2;
                    const x2 = cx + maxR * Math.cos(angle);
                    const y2 = cy + maxR * Math.sin(angle);
                    const lx = cx + (maxR + 28) * Math.cos(angle);
                    const ly = cy + (maxR + 22) * Math.sin(angle);
                    return (
                      <g key={axis.key}>
                        <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#dcd8cf" strokeWidth="0.9" />
                        <text
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize="12"
                          fontWeight="600"
                          fill="#121212"
                        >
                          {axis.label}
                        </text>
                      </g>
                    );
                  })}

                  <polygon
                    points={radarPolygonPoints}
                    fill="rgba(227, 18, 11, 0.18)"
                    stroke="#e3120b"
                    strokeWidth="2.2"
                  />

                  {radarAxes.map((axis, idx) => {
                    const angle = (Math.PI * 2 * idx) / radarAxes.length - Math.PI / 2;
                    const r = (Math.max(1, Math.min(5, axis.score)) / 5) * maxR;
                    const px = cx + r * Math.cos(angle);
                    const py = cy + r * Math.sin(angle);
                    return (
                      <circle
                        key={`pt-${axis.key}`}
                        cx={px}
                        cy={py}
                        r="4"
                        fill="#e3120b"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    );
                  })}
                </svg>

                {/* Score Breakdown Table */}
                <div className="border-t border-[#121212]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#dcd8cf] text-[#6f6f6f]">
                        <th className="py-2 font-semibold">维度</th>
                        <th className="py-2 font-semibold w-24">分值</th>
                        <th className="py-2 font-semibold">证据解读</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#dcd8cf]">
                      {radarAxes.map((axis) => (
                        <tr key={axis.key}>
                          <td className="py-2.5 font-semibold text-[#121212] whitespace-nowrap pr-2">
                            {axis.label}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-2">
                              <div className="w-12 h-1.5 bg-[#efede7]">
                                <div
                                  className="h-full bg-[#e3120b]"
                                  style={{ width: `${axis.score100}%` }}
                                />
                              </div>
                              <span className="font-data font-bold text-[#e3120b]">
                                {axis.score}/5
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 text-[#3f3f3f] leading-snug">
                            <AnnotatableText
                              text={axis.rationale}
                              anchorId={`score:${axis.key}`}
                              anchorLabel={`评分 · ${axis.label}`}
                              annotations={annotations}
                              onHoverTag={handleHoverTag}
                              onLeaveTag={handleLeaveTag}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right: Radial Fan Knowledge Tree SVG + Semantic Peers */}
              <div className="lg:col-span-6 p-6 space-y-5 bg-[#fcfbf8]">
                <div>
                  <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                    行业知识树定位
                  </h2>
                  <p className="text-xs text-[#6f6f6f] mt-0.5">
                    所属宏观域与细分赛道分布，当前企业所在赛道以红标突出。
                  </p>
                </div>

                <svg
                  viewBox="0 0 640 340"
                  className="w-full block bg-white border border-[#dcd8cf] rounded-[2px]"
                  role="img"
                  aria-label={`${company.name} 所在宏观域与细分赛道知识树`}
                >
                  <rect x="200" y="276" width="240" height="42" rx="2" fill="#131327" />
                  <text
                    x="320"
                    y="302"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="13.5"
                    fontWeight="700"
                  >
                    {dossier.macroDomain}
                  </text>

                  {fanBranches.map(([subName, count], idx) => {
                    const total = Math.max(1, fanBranches.length);
                    const spread = total === 1 ? 0.5 : idx / (total - 1);
                    const x = 70 + spread * 500;
                    const archY = 66 + Math.abs(spread - 0.5) * 128;
                    const stagger = idx % 2 === 0 ? -18 : 26;
                    const y = Math.max(40, Math.min(200, archY + stagger));
                    const isSelf = subName === dossier.subSector;
                    const shortName = subName.length > 15 ? `${subName.slice(0, 14)}…` : subName;

                    return (
                      <g key={subName}>
                        <path
                          d={`M 320 276 Q 320 212 ${x.toFixed(1)} ${(y + 22).toFixed(1)}`}
                          fill="none"
                          stroke={isSelf ? '#e3120b' : '#cfc9bc'}
                          strokeWidth={isSelf ? '2.8' : '1.4'}
                          strokeDasharray={isSelf ? undefined : '4 3'}
                        />
                        <circle
                          cx={x}
                          cy={y + 20}
                          r={isSelf ? 6.5 : 4.5}
                          fill={isSelf ? '#e3120b' : '#ffffff'}
                          stroke={isSelf ? '#e3120b' : '#6f6f6f'}
                          strokeWidth="2"
                        />
                        <rect
                          x={x - 58}
                          y={y - 24}
                          width="116"
                          height="36"
                          rx="2"
                          fill={isSelf ? '#fdeceb' : '#f7f5f0'}
                          stroke={isSelf ? '#e3120b' : '#dcd8cf'}
                          strokeWidth={isSelf ? '1.6' : '1'}
                        />
                        <text
                          x={x}
                          y={y - 9}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight={isSelf ? '700' : '600'}
                          fill={isSelf ? '#b80e08' : '#121212'}
                        >
                          {shortName}
                        </text>
                        <text
                          x={x}
                          y={y + 5}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#6f6f6f"
                        >
                          {isSelf ? `★ ${company.name} · ${count} 家` : `${count} 家公司`}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6f6f6f] mb-2.5">
                    {t('同类对标公司', 'Comparable Peers')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {relatedCompanies.slice(0, 4).map((peer) => (
                      <button
                        key={peer.slug}
                        type="button"
                        onClick={() => onOpenCompany(peer.slug)}
                        className="min-w-0 overflow-hidden text-left p-3 bg-white border border-[#dcd8cf] hover:border-[#e3120b] rounded-[2px] transition-colors cursor-pointer"
                      >
                        <div className="font-editorial text-[15.5px] font-bold text-[#121212] truncate">
                          {peer.name}
                        </div>
                        <div className="font-data text-[11px] font-medium text-[#5e5950] truncate mt-0.5">
                          {peer.sector}
                        </div>
                        <p className="text-[11.5px] text-[#7a7468] mt-1 truncate">
                          {peer.sharedReason}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Column Substantive Corporate Fact Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-b border-[#dcd8cf] bg-[#f7f5f0] divide-y sm:divide-y-0 sm:divide-x divide-[#dcd8cf]">
              <div className="p-4">
                <p className="text-[11px] font-bold text-[#6f6f6f] uppercase">成立时间</p>
                <p className="text-sm font-semibold text-[#121212] font-data mt-1">{foundedMonthLabel}</p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-bold text-[#6f6f6f] uppercase">细分赛道</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('industry')}
                  className="text-sm font-semibold text-[#0f6e6a] hover:text-[#e3120b] hover:underline mt-1 text-left cursor-pointer"
                >
                  {dossier.subSector} →
                </button>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-bold text-[#6f6f6f] uppercase">最近融资</p>
                <p className="text-sm font-semibold text-[#121212] font-data mt-1">{fundingLabel}</p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-bold text-[#6f6f6f] uppercase">总部地点</p>
                <p className="text-sm font-semibold text-[#121212] mt-1">
                  {company.hq && !/unknown|待核验/i.test(company.hq) ? company.hq : formatCountryLabel(company.country, locale)}
                </p>
              </div>
            </div>

            {/* BM-DNA Six-Dimension Substantive Business Model Breakdown */}
            <section
              data-testid="bm-dna-matrix"
              className="p-6 space-y-4 bg-[#fdfcfa]"
            >
              <div className="flex items-baseline justify-between gap-4 flex-wrap border-b border-[#e4dfd4] pb-3">
                <div>
                  <h2 className="font-editorial text-[21px] font-bold text-[#121212]">
                    {t('商业模式基因（BM-DNA 六维拆解）', 'Business Model DNA (6-Dimension Breakdown)')}
                  </h2>
                </div>
                <span className="font-data text-[11px] uppercase tracking-[0.06em] text-[#6f6f6f]">
                  {t('价值主张 · 客户分层 · 获客渠道 · 营收定价 · 成本结构 · 壁垒护城河', 'Value · Customers · GTM · Pricing · Costs · Moat')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {buildBmDnaMatrix(dossier).map((dim) => {
                  const style = BM_DNA_CARD_STYLES[dim.key] || BM_DNA_CARD_STYLES.value_proposition;
                  const anchorId = `bm:${dim.key}`;
                  const anchorLabel = `BM-DNA · ${dim.titleZh}`;
                  return (
                    <article
                      key={dim.key}
                      data-testid={`bm-dna-card-${dim.key}`}
                      data-anchor-id={anchorId}
                      data-anchor-label={anchorLabel}
                      className={`p-4 bg-white border border-[#e2ddd2] border-t-[3px] ${style.accentBar} flex flex-col justify-between gap-3`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`font-data text-xs font-bold tabular-nums ${style.numText}`}>
                              {dim.no}
                            </span>
                            <h3 className="text-[15px] font-bold text-[#121212] tracking-[0.01em]">
                              {locale === 'en' ? dim.titleEn : dim.titleZh}
                            </h3>
                          </div>
                          <BlockAnnotationTag
                            anchorId={anchorId}
                            anchorLabel={anchorLabel}
                            defaultQuote={dim.headline.slice(0, 56)}
                            annotations={annotations}
                            onHoverTag={handleHoverTag}
                            onLeaveTag={handleLeaveTag}
                            onStartAnnotate={openComposer}
                          />
                        </div>

                        <p className="text-[13.5px] font-semibold text-[#1f1f1f] leading-[1.65] bg-[#faf8f3] border-l-2 border-[#d8d2c5] px-3 py-2">
                          <AnnotatableText
                            text={dim.headline}
                            anchorId={anchorId}
                            anchorLabel={anchorLabel}
                            annotations={annotations}
                            onHoverTag={handleHoverTag}
                            onLeaveTag={handleLeaveTag}
                          />
                        </p>

                        <ul className="space-y-1.5 pl-1">
                          {dim.bullets.map((bullet, bIdx) => (
                            <li
                              key={`${dim.key}-b-${bIdx}`}
                              className="flex items-start gap-2 text-[13px] text-[#3a3630] leading-[1.7]"
                            >
                              <span
                                aria-hidden="true"
                                className={`mt-[8px] w-1.5 h-1.5 shrink-0 ${style.numText} bg-current opacity-75`}
                              />
                              <span className="min-w-0">
                                <AnnotatableText
                                  text={bullet}
                                  anchorId={anchorId}
                                  anchorLabel={anchorLabel}
                                  annotations={annotations}
                                  onHoverTag={handleHoverTag}
                                  onLeaveTag={handleLeaveTag}
                                />
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {dim.tags.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-[#f0ece3]">
                          {dim.tags.map((tag) => (
                            <span
                              key={tag}
                              className={`px-2 py-0.5 text-[11px] font-data font-medium border ${style.badgeBg}`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* Panel: Benchmark & Competitive Analysis (对标分析) */}
        {activeTab === 'opps' && (
          <div data-testid="benchmark-analysis-panel" className="p-6 space-y-7">
            {/* Automated Collected Competitor Matrix */}
            <section className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#121212] pb-2.5">
                <div>
                  <p className="font-data text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
                    {t('AUTOMATED COMPETITIVE MATRIX · 自动关联库内竞品', 'AUTOMATED COMPETITIVE MATRIX')}
                  </p>
                  <h2 className="font-editorial text-[22px] font-bold text-[#121212] mt-0.5">
                    {t(
                      `同赛道与跨市场竞品对标 (${competitorPeers.length})`,
                      `Direct & Cross-Market Competitors (${competitorPeers.length})`,
                    )}
                  </h2>
                </div>
                <span className="text-xs text-[#6f6f6f]">
                  {t(
                    `基于「${dossier.subSector}」细分赛道与底层采集引擎自动匹配`,
                    `Auto-matched from collected corpus in ${dossier.subSector}`,
                  )}
                </span>
              </div>

              {competitorPeers.length === 0 ? (
                <div className="border border-dashed border-[#dcd8cf] p-8 text-center text-sm text-[#6f6f6f]">
                  {t('当前赛道正在持续采集更多可比竞品。', 'Harvesting additional competitors in this sub-sector.')}
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#dcd8cf]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#121212] bg-[#faf9f6] text-[#555555]">
                        <th className="py-2.5 px-3 font-bold">{t('竞品公司', 'Competitor')}</th>
                        <th className="py-2.5 px-3 font-bold">{t('对标关系', 'Relation')}</th>
                        <th className="py-2.5 px-3 font-bold">{t('国家 / 地区', 'Region')}</th>
                        <th className="py-2.5 px-3 font-bold">{t('成立时间', 'Founded')}</th>
                        <th className="py-2.5 px-3 font-bold">{t('融资轮次与规模', 'Funding')}</th>
                        <th className="py-2.5 px-3 font-bold">{t('核心定位与差异', 'Positioning')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ece7dc]">
                      {competitorPeers.map((peer) => (
                        <tr key={peer.slug} className="bg-white hover:bg-[#f7f5f0] transition-colors">
                          <td className="py-3 px-3 font-bold whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onOpenCompany(peer.slug)}
                              className="text-[#121212] hover:text-[#e3120b] hover:underline text-left cursor-pointer"
                            >
                              {formatCompanyDisplayName(peer.name, peer.country, peer.slug)}
                            </button>
                            <div className="text-[11px] font-normal text-[#6f6f6f] mt-0.5">
                              {peer.subSector}
                            </div>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="font-data text-[11px] font-bold text-[#0f6e6a]">
                              {peer.relationLabel}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-data whitespace-nowrap text-[#3f3f3f]">
                            {getCountryFlag(peer.country)} {peer.hq || formatCountryLabel(peer.country, locale)}
                          </td>
                          <td className="py-3 px-3 font-data whitespace-nowrap text-[#555555]">
                            {formatFoundedYearMonth(peer.foundedAt, undefined, peer.slug, locale)}
                          </td>
                          <td className="py-3 px-3 font-data whitespace-nowrap font-semibold text-[#e3120b]">
                            {formatCleanRound(peer.fundingRound, locale)}
                            {peer.fundingAmountUsd ? ` · ${formatUsd(peer.fundingAmountUsd)}` : ''}
                          </td>
                          <td className="py-3 px-3 text-[#333333] leading-relaxed max-w-[320px]">
                            <p className="line-clamp-2">{peer.oneLiner}</p>
                            {peer.investors.length > 0 && (
                              <p className="text-[11px] text-[#6f6f6f] mt-0.5 truncate">
                                {t('投资方：', 'Investors: ')}
                                {peer.investors.slice(0, 3).join(' · ')}
                              </p>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {opportunitySection && (
              <section
                data-anchor-id="opps:opportunity"
                data-anchor-label="可复制商业机会提炼"
                className="bg-[#f7f5f0] border-l-4 border-[#e3120b] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                    {t('可复制商业机会与演进路径', 'Replicable Opportunities')}
                  </h2>
                  <BlockAnnotationTag
                    anchorId="opps:opportunity"
                    anchorLabel="可复制商业机会提炼"
                    defaultQuote={opportunitySection.sentences[0]?.text.slice(0, 50) || '可复制商业机会'}
                    annotations={annotations}
                    onHoverTag={handleHoverTag}
                    onLeaveTag={handleLeaveTag}
                    onStartAnnotate={openComposer}
                  />
                </div>
                <div className="space-y-1.5 text-[14.5px] text-[#3f3f3f] leading-relaxed">
                  {opportunitySection.sentences.map((s) => (
                    <p key={s.sid}>
                      <span className="font-data text-[11px] font-bold text-[#0f6e6a] mr-1.5">
                        [{s.binding}]
                      </span>
                      <AnnotatableText
                        text={s.text}
                        anchorId="opps:opportunity"
                        anchorLabel="可复制商业机会提炼"
                        annotations={annotations}
                        onHoverTag={handleHoverTag}
                        onLeaveTag={handleLeaveTag}
                      />
                    </p>
                  ))}
                </div>
              </section>
            )}

            {comparables.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                    {t(`专项中美深度对标卡片 (${comparables.length})`, `Curated Cross-Market Comps (${comparables.length})`)}
                  </h2>
                  <span className="text-xs text-[#6f6f6f]">
                    产品 / 客户 / 定价三维相似度交叉评估
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {comparables.map((comp, idx) => {
                    const anchorId = `comp:${comp.chinaCompanySlug}`;
                    const anchorLabel = `对标分析 · ${comp.chinaCompanySlug}`;
                    return (
                      <div
                        key={`${comp.chinaCompanySlug}-${idx}`}
                        data-anchor-id={anchorId}
                        data-anchor-label={anchorLabel}
                        className="p-4 border border-[#dcd8cf] border-t-[3px] border-t-[#121212] bg-white space-y-2.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-editorial text-[18px] font-bold text-[#121212]">
                            {comp.chinaCompanySlug}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-data text-[11px] font-bold text-[#8a6d1d]">
                              {comp.relationType}
                            </span>
                            <BlockAnnotationTag
                              anchorId={anchorId}
                              anchorLabel={anchorLabel}
                              defaultQuote={comp.rationale.slice(0, 50)}
                              annotations={annotations}
                              onHoverTag={handleHoverTag}
                              onLeaveTag={handleLeaveTag}
                              onStartAnnotate={openComposer}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs font-data text-[#3f3f3f] bg-[#f7f5f0] p-2">
                          <div>产品 {Math.round(comp.productSimilarity * 100)}%</div>
                          <div>客户 {Math.round(comp.customerSimilarity * 100)}%</div>
                          <div>定价 {Math.round(comp.pricingSimilarity * 100)}%</div>
                        </div>

                        <p className="text-[13.5px] text-[#3f3f3f] leading-relaxed">
                          <AnnotatableText
                            text={comp.rationale}
                            anchorId={anchorId}
                            anchorLabel={anchorLabel}
                            annotations={annotations}
                            onHoverTag={handleHoverTag}
                            onLeaveTag={handleLeaveTag}
                          />
                        </p>

                        {comp.sourceUrl && (
                          <a
                            href={comp.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f6e6a] hover:underline"
                          >
                            <span>对标来源</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Panel 3: High-Trust Claims & Verbatim Evidence */}
        {activeTab === 'trust' && (
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0f6e6a]" />
                <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                  逐字核验论断与快照指纹 ({claims.length})
                </h2>
              </div>
              <span className="text-xs text-[#6f6f6f]">
                句句有据：每条论断均支持划词批注与逐字核验溯源
              </span>
            </div>

            {displayClaims.length === 0 ? (
              <div className="border border-dashed border-[#dcd8cf] p-8 text-center text-sm text-[#6f6f6f]">
                当前公司暂无公开核验论断。
              </div>
            ) : (
              <div className="divide-y divide-[#dcd8cf] border-t border-[#121212]">
                {displayClaims.map((cl) => {
                  const anchorId = `claim:${cl.id}`;
                  const anchorLabel = `核验论断 · ${cl.claimType}`;
                  return (
                    <div
                      key={cl.id}
                      data-anchor-id={anchorId}
                      data-anchor-label={anchorLabel}
                      className="py-4 space-y-2"
                    >
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="px-2 py-0.5 font-data font-bold bg-[#ebf5f4] text-[#0f6e6a]">
                          {cl.claimType}
                        </span>
                        <span className="font-data text-[#6f6f6f]">{cl.status}</span>
                        {cl.artifactSha256 && (
                          <span className="font-data text-[11px] text-[#6f6f6f]">
                            SHA-256: {cl.artifactSha256.slice(0, 12)}…
                          </span>
                        )}
                        <div className="ml-auto flex items-center gap-3">
                          <button
                            type="button"
                            data-testid={`copy-citation-${cl.id}`}
                            onClick={() => void handleCopyClaimCitation(cl)}
                            className="inline-flex items-center gap-1 font-semibold text-[#555] hover:text-[#121212] cursor-pointer"
                          >
                            {copiedClaimId === cl.id ? (
                              <>
                                <Check className="w-3 h-3 text-[#0f6e6a]" aria-hidden="true" />
                                <span className="text-[#0f6e6a]">{t('已复制引文', 'Cited')}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" aria-hidden="true" />
                                <span>{t('复制引文', 'Cite')}</span>
                              </>
                            )}
                          </button>
                          <BlockAnnotationTag
                            anchorId={anchorId}
                            anchorLabel={anchorLabel}
                            defaultQuote={cl.claimText.slice(0, 60)}
                            annotations={annotations}
                            onHoverTag={handleHoverTag}
                            onLeaveTag={handleLeaveTag}
                            onStartAnnotate={openComposer}
                          />
                          {cl.sourceUrl && (
                            <a
                              href={cl.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#0f6e6a] hover:underline"
                            >
                              <span>原始网页</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      <p className="text-[15px] font-medium text-[#121212] leading-relaxed">
                        <AnnotatableText
                          text={cl.claimText}
                          anchorId={anchorId}
                          anchorLabel={anchorLabel}
                          annotations={annotations}
                          onHoverTag={handleHoverTag}
                          onLeaveTag={handleLeaveTag}
                        />
                      </p>
                      {cl.quoteVerbatim && (
                        <blockquote className="pl-3.5 border-l-2 border-[#dcd8cf] text-[13px] text-[#6f6f6f] italic leading-relaxed">
                          “{cl.quoteVerbatim}”
                        </blockquote>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {displaySignals.length > 0 && (
              <section className="pt-4 border-t border-[#dcd8cf] space-y-3">
                <h3 className="font-editorial text-[18px] font-bold text-[#121212]">
                  关联公开动态信号 ({displaySignals.length})
                </h3>
                <div className="space-y-2">
                  {displaySignals.map((sig) => (
                    <div
                      key={sig.id}
                      className="p-3 bg-[#f7f5f0] border border-[#dcd8cf] flex items-start justify-between gap-3 text-sm"
                    >
                      <div>
                        <span className="font-data text-xs font-bold text-[#e3120b] mr-2">
                          {sig.signalType}
                        </span>
                        <span className="text-[#121212]">{sig.summary || sig.sourceClass}</span>
                      </div>
                      <span className="font-data text-xs text-[#6f6f6f] shrink-0">
                        {sig.detectedAt.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Panel 4: Deep Research (深度研究: 01 券商行研知识库 + 02 科学研究结论 + 03 深度拆解 + 04 尽调与 BP) */}
        {activeTab === 'research' && (
          <div data-testid="deep-research-panel" className="p-6 space-y-8">
            <DeepResearchPillarNav
              activeSubView={researchSubView}
              onChangeSubView={setResearchSubView}
              brokerageCount={3}
              sciencePapersCount={
                (scienceResearch?.papers ?? []).length ||
                dossier.techAssessment?.paperPatentAnalysis?.papers.length ||
                0
              }
              teardownSectionsCount={dossier.deepReportTotalSections ?? article?.sections.length ?? 0}
              bpCount={bps.length}
            />

            {/* Pillar 01: Institutional & Brokerage Research Department Knowledge Base */}
            {(researchSubView === 'all' || researchSubView === 'brokerage') && (
              <BrokerageKnowledgeSection
                dossier={dossier}
                allCompanies={allCompanies}
                canFetchLive={isMemberUser}
                onOpenIndustryReport={onOpenIndustryReport}
              />
            )}

            {/* Pillar 02: Scientific Research Analysis Conclusions & Live Open-Science */}
            {(researchSubView === 'all' || researchSubView === 'science') && (
              <ScienceConclusionsSection
                dossier={dossier}
                scienceResearch={scienceResearch}
                scienceLoading={scienceLoading}
                isAdmin={isAdmin}
                taxonomyBusy={taxonomyBusy}
                taxonomyNotice={taxonomyNotice}
                onApplyTaxonomyOverride={() => void handleApplyTaxonomyOverride()}
              />
            )}

            {/* Pillar 03: Company 10-Section Deep Teardown & Custom Topic Report */}
            {(researchSubView === 'all' || researchSubView === 'teardown') && (
              <section
                data-testid="deep-teardown-section"
                className="space-y-6 pt-6 border-t-2 border-[#121212]"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#dcd8cf] pb-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 font-data text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {t('03 · 公司深度拆解与定制专题研报', '03 · COMPANY DEEP TEARDOWN & CUSTOM REPORT')}
                      </span>
                    </div>
                    <h2 className="font-editorial text-[22px] font-bold text-[#121212] leading-snug">
                      {t(`${displayName} 商业模式与增长路径逐节拆解`, `${displayName} Structural Teardown`)}
                    </h2>
                  </div>
                  {article && (
                    <span className="font-data text-xs text-[#6f6f6f]">
                      {t('划选任意句段即可添加批注', 'Highlight any sentence to annotate')}
                    </span>
                  )}
                </div>

                {!article ? (
                  <div className="border border-dashed border-[#dcd8cf] p-8 text-center text-sm text-[#6f6f6f]">
                    暂未生成深度研究拆解全文。
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-[#dcd8cf] text-xs font-data text-[#6f6f6f]">
                      <span>
                        句级证据统计：CLAIM {article.bindingStats.claim} · INFERENCE{' '}
                        {article.bindingStats.inference} · UNKNOWN {article.bindingStats.unknown}
                      </span>
                      <span>发布状态：{article.status}</span>
                    </div>

                    {unlockNotice && (
                      <div
                        role="status"
                        className="p-3.5 bg-[#ebf5f4] border border-[#0f6e6a] text-xs font-medium text-[#0c4f4c]"
                      >
                        {unlockNotice}
                      </div>
                    )}

                    {/* 10-Section Outline TOC Jump Bar */}
                    {article.sections.length > 1 && (
                      <nav
                        data-testid="deep-research-toc"
                        aria-label={t('深度研究章节目录', 'Deep research table of contents')}
                        className="p-3.5 bg-[#faf9f6] border border-[#dcd8cf] space-y-2"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-data font-bold uppercase tracking-wider text-[#666]">
                          <ListOrdered className="w-3.5 h-3.5 text-[#e3120b]" aria-hidden="true" />
                          <span>{t(`章节目录速达 (${article.sections.length} 段)`, `Outline Jump (${article.sections.length} Sections)`)}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {article.sections.map((sec) => {
                            const secTitle = SECTION_TITLES[sec.key] || `${sec.no}. ${sec.key}`;
                            return (
                              <a
                                key={sec.key}
                                href={`#teardown-sec-${sec.key}`}
                                data-testid={`toc-link-${sec.key}`}
                                className="px-2 py-1 text-[11.5px] font-medium bg-white border border-[#dcd8cf] text-[#222] hover:border-[#e3120b] hover:text-[#e3120b] transition-colors"
                              >
                                {secTitle}
                              </a>
                            );
                          })}
                        </div>
                      </nav>
                    )}

                    <div className="space-y-6">
                      {article.sections.map((sec) => {
                        const secTitle = SECTION_TITLES[sec.key] || `${sec.no}. ${sec.key}`;
                        const anchorId = `section:${sec.key}`;
                        return (
                          <section
                            key={sec.key}
                            id={`teardown-sec-${sec.key}`}
                            data-anchor-id={anchorId}
                            data-anchor-label={secTitle}
                            className="space-y-2"
                          >
                            <div className="flex items-baseline justify-between gap-3 border-b border-[#efede7] pb-1.5">
                              <h3 className="font-editorial text-[19px] font-bold text-[#121212]">
                                {secTitle}
                              </h3>
                              <div className="flex items-center gap-3">
                                <BlockAnnotationTag
                                  anchorId={anchorId}
                                  anchorLabel={secTitle}
                                  defaultQuote={sec.sentences[0]?.text.slice(0, 56) || secTitle}
                                  annotations={annotations}
                                  onHoverTag={handleHoverTag}
                                  onLeaveTag={handleLeaveTag}
                                  onStartAnnotate={openComposer}
                                />
                                <span className="font-data text-[11px] text-[#6f6f6f]">
                                  {sec.visibility}
                                </span>
                              </div>
                            </div>
                            <div className="space-y-1.5 text-[14.5px] leading-relaxed text-[#222222]">
                              {sec.sentences.map((st) => (
                                <p key={st.sid}>
                                  <span
                                    className={`font-data text-[11px] font-bold mr-1.5 ${
                                      st.binding === 'CLAIM'
                                        ? 'text-[#0f6e6a]'
                                        : st.binding === 'INFERENCE'
                                          ? 'text-[#8a6d1d]'
                                          : 'text-[#999999]'
                                    }`}
                                  >
                                    [{st.binding}]
                                  </span>
                                  <AnnotatableText
                                    text={st.text}
                                    anchorId={anchorId}
                                    anchorLabel={secTitle}
                                    annotations={annotations}
                                    onHoverTag={handleHoverTag}
                                    onLeaveTag={handleLeaveTag}
                                  />
                                </p>
                              ))}
                            </div>
                          </section>
                        );
                      })}
                    </div>

                    {/* Dual-track Deep Report Points Unlock Gate */}
                    {dossier.deepReportLocked && (
                      <section className="p-6 bg-[#f7f5f0] border border-[#121212] border-t-[3px] border-t-[#e3120b] space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 font-data text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
                              <Lock className="w-3.5 h-3.5" />
                              <span>会员 + 积分双轨深度研报</span>
                            </div>
                            <h3 className="font-editorial text-[22px] font-bold text-[#121212]">
                              解锁「{company.name}」其余{' '}
                              {Math.max(
                                1,
                                (dossier.deepReportTotalSections ?? 10) - article.sections.length,
                              )}{' '}
                              段完整深度拆解（第 03–10 节）
                            </h3>
                            <p className="text-xs text-[#555555] leading-relaxed max-w-2xl">
                              含目标客户与场景、增长分发路径、定价机制、融资 traction、竞争壁垒、中美对标矩阵、可复制机会与风险假设。一次解锁永久可读，认证「机构合伙人」与管理员免积分畅读。
                            </p>
                          </div>

                          <div className="px-4 py-2.5 bg-white border border-[#dcd8cf] text-right shrink-0">
                            <p className="text-[11px] text-[#6f6f6f]">当前可用研究积分</p>
                            <p className="font-data text-xl font-bold text-[#121212]">
                              {(currentUser?.pointsBalance ?? 0).toLocaleString()}
                              <span className="text-xs font-normal text-[#6f6f6f] ml-1">分</span>
                            </p>
                          </div>
                        </div>

                        {unlockError && (
                          <div
                            role="alert"
                            className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]"
                          >
                            {unlockError}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <button
                            type="button"
                            disabled={unlockBusy}
                            onClick={() => void handleUnlockDeepReport()}
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <Unlock className="w-4 h-4" />
                            <span>
                              {unlockBusy
                                ? '正在核验并解锁全文...'
                                : `消耗 ${dossier.deepReportCostPoints ?? DEEP_REPORT_UNLOCK_COST} 积分永久解锁全文`}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={onOpenWallet}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-white text-[#121212] border border-[#121212] hover:border-[#e3120b] hover:text-[#e3120b] transition-colors cursor-pointer"
                          >
                            <Coins className="w-3.5 h-3.5" />
                            <span>去签到、实名认证或购买积分包</span>
                          </button>
                        </div>
                      </section>
                    )}

                    {/* Custom Deep Research Synthesis Generator */}
                    <section className="p-5 bg-[#fcfbf8] border border-[#dcd8cf] space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-data font-bold uppercase tracking-wider text-[#0f6e6a]">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>CUSTOM TOPIC RESEARCH · 定制专题深度研报</span>
                          </div>
                          <h3 className="font-editorial text-[18px] font-bold text-[#121212] mt-0.5">
                            基于 {company.name} 全量核验证据与行业知识库生成定制专题研报
                          </h3>
                        </div>
                        <span className="font-data text-xs font-bold text-[#121212] shrink-0">
                          {currentUser && hasUnlimitedDeepReportAccess(currentUser)
                            ? '机构 / 管理员专享 · 免积分'
                            : `${CUSTOM_RAG_REPORT_COST} 积分 / 次（自动永久归档至钱包）`}
                        </span>
                      </div>

                      {customRagError && (
                        <div
                          role="alert"
                          className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]"
                        >
                          {customRagError}
                        </div>
                      )}

                      <form
                        onSubmit={handleRunCustomRagReport}
                        className="flex flex-col sm:flex-row gap-2.5"
                      >
                        <input
                          type="text"
                          value={customRagQuery}
                          onChange={(e) => setCustomRagQuery(e.target.value)}
                          placeholder={`选填自定义研究视角（留空将自动分析 ${company.name} 的商业模式护城河、定价与中国复刻机会）`}
                          className="flex-1 px-3.5 py-2 text-xs border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                        />
                        <button
                          type="submit"
                          disabled={customRagBusy}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          <span>
                            {customRagBusy
                              ? '正在检索证据并合成...'
                              : currentUser && hasUnlimitedDeepReportAccess(currentUser)
                                ? '立即生成定制研报'
                                : `生成定制研报 (-${CUSTOM_RAG_REPORT_COST}分)`}
                          </span>
                        </button>
                      </form>

                      {customRagReport && (
                        <div className="p-4 bg-white border border-[#121212] space-y-3 text-xs">
                          <div className="flex items-center justify-between gap-2 border-b border-[#efede7] pb-2">
                            <strong className="font-editorial text-sm text-[#121212]">
                              已归档定制研报 · {customRagReport.query}
                            </strong>
                            <span className="font-data text-[#0f6e6a]">{customRagReport.createdAt}</span>
                          </div>
                          <p className="text-[13.5px] text-[#222222] leading-relaxed">
                            {customRagReport.executiveSummary}
                          </p>
                          {customRagReport.keyFindings.length > 0 && (
                            <ul className="space-y-1.5 border-t border-[#efede7] pt-2">
                              {customRagReport.keyFindings.map((f, idx) => (
                                <li key={idx} className="leading-relaxed">
                                  <strong className="text-[#121212]">{f.headline}：</strong>
                                  <span className="text-[#3f3f3f]">{f.analysis}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {customRagReport.chinaMarketOpportunity && (
                            <div className="p-3 bg-[#f7f5f0] border border-[#dcd8cf] text-[#222222]">
                              <strong className="text-[#e3120b] block mb-1">中国市场可复制机会：</strong>
                              {customRagReport.chinaMarketOpportunity}
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                  </>
                )}
              </section>
            )}

            {/* Pillar 04: Formal Due Diligence Request Queue + Company BP Archive */}
            {(researchSubView === 'all' || researchSubView === 'dd_bp') && (
              <div data-testid="dd-and-bp-pillar" className="space-y-6 pt-6 border-t-2 border-[#121212]">
                {/* Request Formal Due Diligence Report Action Bar (Admin-Managed Approval Queue) */}
                <section
                  data-testid="request-dd-report-section"
                  className="p-4 bg-[#f7f5f0] border border-[#121212] border-l-[4px] border-l-[#e3120b] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 text-xs font-data font-bold text-[#e3120b]">
                        <FileText className="w-3.5 h-3.5" />
                        <span>
                          {t(
                            '04 · 专项一手尽调服务 · 后台统一批复交付',
                            '04 · FORMAL DUE DILIGENCE REQUEST',
                          )}
                        </span>
                      </div>
                      <p className="text-[13.5px] text-[#222222]">
                        {t(
                          `需要针对「${company.name}」开展深度财务、客户访谈与知识产权尽调？提交申请后由后台治理台统一排期批复。`,
                          `Need primary-source due diligence on ${company.name}? Submit a request for editorial & analyst review.`,
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="open-dd-request-btn"
                      onClick={() => {
                        setDdFormOpen((v) => !v);
                        setDdError(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] transition-colors shrink-0 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{ddFormOpen ? t('收起申请表', 'Hide Form') : t('请求尽调报告', 'Request DD Report')}</span>
                    </button>
                  </div>

                  {ddNotice && (
                    <div role="status" className="p-3 bg-[#ebf5f4] border border-[#0f6e6a] text-xs font-medium text-[#0c4f4c]">
                      {ddNotice}
                    </div>
                  )}
                  {ddError && (
                    <div role="alert" className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]">
                      {ddError}
                    </div>
                  )}

                  {ddFormOpen && (
                    <form onSubmit={handleSubmitDdRequest} className="pt-3 border-t border-[#dcd8cf] space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                        <label className="sm:col-span-3 space-y-1">
                          <span className="font-bold text-[#121212]">
                            {t('尽调关注重点与用途说明 *', 'DD Focus & Purpose *')}
                          </span>
                          <input
                            type="text"
                            required
                            minLength={2}
                            data-testid="dd-request-purpose-input"
                            value={ddPurpose}
                            onChange={(e) => setDdPurpose(e.target.value)}
                            placeholder={t(
                              `例：重点核查 ${company.name} 核心客户合同、量产良率及专利 FTO 风险`,
                              `e.g. Verify customer pipeline, yield metrics, and patent FTO for ${company.name}`,
                            )}
                            className="w-full px-3 py-2 border border-[#121212] bg-white"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-[#121212]">{t('优先级', 'Urgency')}</span>
                          <select
                            value={ddUrgency}
                            onChange={(e) => setDdUrgency(e.target.value as 'STANDARD' | 'URGENT')}
                            className="w-full px-3 py-2 border border-[#121212] bg-white"
                          >
                            <option value="STANDARD">{t('标准排期 (3-5工作日)', 'Standard')}</option>
                            <option value="URGENT">{t('加急立项 (48小时内)', 'Urgent')}</option>
                          </select>
                        </label>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDdFormOpen(false)}
                          className="px-3 py-1.5 text-xs font-semibold border border-[#dcd8cf] bg-white cursor-pointer"
                        >
                          {t('取消', 'Cancel')}
                        </button>
                        <button
                          type="submit"
                          disabled={ddBusy}
                          data-testid="submit-dd-request-btn"
                          className="px-4 py-1.5 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] disabled:opacity-50 cursor-pointer"
                        >
                          {ddBusy ? t('正在提交...', 'Submitting...') : t('提交尽调报告申请', 'Submit Request')}
                        </button>
                      </div>
                    </form>
                  )}

                  {companyDdRequests.length > 0 && (
                    <div className="pt-2 border-t border-[#dcd8cf] space-y-1.5 text-xs">
                      <p className="font-bold text-[#555555]">
                        {t('我提交的尽调报告申请记录：', 'Your DD Requests for this company:')}
                      </p>
                      {companyDdRequests.map((req) => (
                        <div
                          key={req.id}
                          data-testid="dd-request-status-row"
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border border-[#dcd8cf]"
                        >
                          <span className="text-[#121212]">{req.purpose || req.note}</span>
                          <div className="flex items-center gap-2 font-data text-[11px]">
                            <span
                              className={`font-bold ${
                                req.status === 'DELIVERED' || req.status === 'APPROVED'
                                  ? 'text-[#0f6e6a]'
                                  : req.status === 'REJECTED'
                                    ? 'text-[#e3120b]'
                                    : 'text-[#b45f06]'
                              }`}
                            >
                              {req.status === 'PENDING'
                                ? t('待后台批复', 'PENDING')
                                : req.status === 'APPROVED'
                                  ? t('已批准排期', 'APPROVED')
                                  : req.status === 'DELIVERED'
                                    ? t('已交付报告', 'DELIVERED')
                                    : t('已退回', 'REJECTED')}
                            </span>
                            <span className="text-[#777777]">{req.createdAt.slice(0, 10)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Company BP Archive & Verified Founder/Investor Upload */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Upload className="w-5 h-5 text-[#e3120b]" />
                      <h2 className="font-editorial text-[21px] font-bold text-[#121212]">
                        {t(`公司 BP 商业计划书档案 (${bps.length})`, `Company Pitch Deck / BP Archive (${bps.length})`)}
                      </h2>
                    </div>
                    <span className="text-xs text-[#6f6f6f]">
                      {t('支持已认证创业者 / 投资人 / 机构上传 PDF、PPT 或外链', 'Verified Founders, Investors & Institutions can upload decks')}
                    </span>
                  </div>

              {bpError && (
                <div role="alert" className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]">
                  {bpError}
                </div>
              )}
              {bpSuccess && (
                <div role="status" className="p-3 bg-[#ebf5f4] border border-[#0f6e6a] text-xs text-[#0c4f4c]">
                  {bpSuccess}
                </div>
              )}

              {/* Existing BP List */}
              {bps.length === 0 ? (
                <div className="p-6 border border-dashed border-[#dcd8cf] text-center text-sm text-[#6f6f6f]">
                  {t(
                    '该公司尚未归档 BP 商业计划书。认证创业者或投资人可在下方上传首份 BP。',
                    'No pitch decks uploaded yet. Verified founders or investors can upload the first BP below.',
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {bps.map((bp) => {
                    const canDelete = isAdmin || (currentUserId !== null && bp.uploaderId === currentUserId);
                    return (
                      <div
                        key={bp.id}
                        className="p-4 border border-[#dcd8cf] bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <strong className="font-editorial text-[17px] text-[#121212]">
                              {bp.title}
                            </strong>
                            <span className="px-1.5 py-0.5 text-[10.5px] font-data bg-[#f1efe9] border border-[#dcd8cf] text-[#3f3f3f]">
                              {bp.versionLabel}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10.5px] font-bold ${
                                bp.visibility === 'VERIFIED_INVESTORS_ONLY'
                                  ? 'bg-[#131327] text-white'
                                  : 'bg-[#ebf5f4] text-[#0f6e6a]'
                              }`}
                            >
                              {bp.visibility === 'VERIFIED_INVESTORS_ONLY'
                                ? t('仅认证投资人可见', 'Verified Investors Only')
                                : t('全体会员可见', 'Members Only')}
                            </span>
                            {bp.fundingTarget && (
                              <span className="font-data text-xs font-bold text-[#e3120b]">
                                {t('融资目标：', 'Target: ')}
                                {bp.fundingTarget}
                              </span>
                            )}
                          </div>
                          {bp.highlights && (
                            <p className="text-xs text-[#3f3f3f] leading-relaxed">{bp.highlights}</p>
                          )}
                          <p className="text-[11px] font-data text-[#6f6f6f]">
                            {t('上传者：', 'Uploaded by: ')}
                            <strong className="text-[#121212]">{bp.uploaderName}</strong> ({bp.uploaderBadge}) ·{' '}
                            {bp.createdAt}
                            {bp.fileName && ` · ${bp.fileName}`}
                            {bp.fileSizeBytes ? ` (${Math.max(1, Math.round(bp.fileSizeBytes / 1024))} KB)` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {bp.storedFileKey && (
                            <button
                              type="button"
                              onClick={() => void handleDownloadBp(bp)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{t('下载文件', 'Download')}</span>
                            </button>
                          )}
                          {bp.externalUrl && (
                            <a
                              href={bp.externalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold border border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>{t('外链查阅', 'Open Deck')}</span>
                            </a>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteBp(bp.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#6f6f6f] border border-[#dcd8cf] hover:border-[#e3120b] hover:text-[#e3120b] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{t('删除', 'Delete')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Upload Form or Verification Gate */}
              {canUploadBp ? (
                <form
                  onSubmit={handleUploadBp}
                  className="p-5 bg-[#f7f5f0] border border-[#121212] space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="font-editorial text-lg font-bold text-[#121212]">
                      {t(`上传 ${company.name} 最新 BP 商业计划书`, `Upload Pitch Deck for ${company.name}`)}
                    </h3>
                    <span className="text-[11px] font-data text-[#0f6e6a] font-bold">
                      {t('已通过认证身份上传权限核验', 'Verified Upload Permission Active')}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <label className="space-y-1 sm:col-span-2">
                      <span className="font-bold text-[#121212]">{t('BP 标题 *', 'BP Title *')}</span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={bpTitle}
                        onChange={(e) => setBpTitle(e.target.value)}
                        placeholder={t(`例：${company.name} 2026 Series A 商业计划书`, `e.g. ${company.name} Series A Pitch Deck`)}
                        className="w-full px-3 py-2 border border-[#121212] bg-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-[#121212]">{t('版本号', 'Version')}</span>
                      <input
                        type="text"
                        value={bpVersion}
                        onChange={(e) => setBpVersion(e.target.value)}
                        placeholder="v1.0"
                        className="w-full px-3 py-2 border border-[#121212] bg-white"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-bold text-[#121212]">{t('本轮融资目标（选填）', 'Funding Target (Optional)')}</span>
                      <input
                        type="text"
                        value={bpFundingTarget}
                        onChange={(e) => setBpFundingTarget(e.target.value)}
                        placeholder={t('例：$15M Series A / 投前 $60M', 'e.g. $15M Series A')}
                        className="w-full px-3 py-2 border border-[#121212] bg-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-bold text-[#121212]">{t('查阅权限范围', 'Visibility Scope')}</span>
                      <select
                        value={bpVisibility}
                        onChange={(e) =>
                          setBpVisibility(
                            e.target.value as 'MEMBERS_ONLY' | 'VERIFIED_INVESTORS_ONLY',
                          )
                        }
                        className="w-full px-3 py-2 border border-[#121212] bg-white cursor-pointer"
                      >
                        <option value="MEMBERS_ONLY">{t('全体正式会员可见', 'Visible to All Active Members')}</option>
                        <option value="VERIFIED_INVESTORS_ONLY">
                          {t('仅已认证投资人 / 机构可见', 'Verified Investors & Institutions Only')}
                        </option>
                      </select>
                    </label>
                  </div>

                  <label className="block space-y-1 text-xs">
                    <span className="font-bold text-[#121212]">{t('核心亮点与关键指标摘要', 'Key Highlights & Metrics')}</span>
                    <textarea
                      rows={2}
                      value={bpHighlights}
                      onChange={(e) => setBpHighlights(e.target.value)}
                      placeholder={t('核心产品里程碑、ARR/订单规模、专利或关键客户进展...', 'ARR, customer logos, hardware specs, or clinical/deployment milestones...')}
                      className="w-full px-3 py-2 border border-[#121212] bg-white"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="font-bold text-[#121212]">
                        {t('上传本地 BP 文件 (PDF/PPT/DOC/MD/TXT, ≤8MB)', 'Upload Local File (PDF/PPT/DOC/MD/TXT, ≤8MB)')}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.ppt,.pptx,.doc,.docx,.md,.txt"
                        onChange={handleBpFileChange}
                        className="w-full px-2.5 py-1.5 border border-[#121212] bg-white text-xs"
                      />
                      {bpSelectedFile && (
                        <span className="text-[11px] font-data text-[#0f6e6a] block">
                          已选文件：{bpSelectedFile.name} ({Math.max(1, Math.round(bpSelectedFile.size / 1024))} KB)
                        </span>
                      )}
                    </label>

                    <label className="space-y-1">
                      <span className="font-bold text-[#121212]">
                        {t('或填入受信任外链 (DocSend / Notion / 官网 PDF)', 'Or External Deck URL (HTTPS)')}
                      </span>
                      <input
                        type="url"
                        value={bpExternalUrl}
                        onChange={(e) => setBpExternalUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 border border-[#121212] bg-white"
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-end">
                    <button
                      type="submit"
                      disabled={bpUploading || !bpTitle.trim() || (!bpSelectedFile && !bpExternalUrl.trim())}
                      className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{bpUploading ? t('正在归档上传...', 'Uploading...') : t('提交并关联至该公司', 'Submit & Attach BP')}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-5 bg-[#f7f5f0] border border-[#dcd8cf] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#121212]">
                      <Lock className="w-3.5 h-3.5 text-[#e3120b]" />
                      <span>{t('BP 上传仅向已认证创业者、投资人及机构会员开放', 'BP Upload Restricted to Verified Founders & Investors')}</span>
                    </div>
                    <p className="text-xs text-[#555555]">
                      {bpUploadRequirement ||
                        t(
                          '请前往「积分与身份认证」提交创业者/投资人认证资料，审核通过后即可为对应项目上传或维护 BP 档案。',
                          'Submit Founder or Investor verification in the Wallet & Identity hub to upload company BPs.',
                        )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenWallet}
                    className="px-4 py-2 text-xs font-bold bg-[#121212] text-white hover:bg-[#e3120b] shrink-0 cursor-pointer"
                  >
                    {t('前往提交身份认证 →', 'Verify Identity →')}
                  </button>
                </div>
              )}
                </section>
              </div>
            )}
          </div>
        )}

        {/* Panel: Industry Analysis Brief (行业分析 · 简版) */}
        {activeTab === 'industry' && (
          <div data-testid="industry-analysis-panel" className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#121212] pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-data">
                  <span className="font-bold text-[#e3120b] uppercase tracking-wider">
                    {t('行业分析报告 · 简版', 'INDUSTRY ANALYSIS BRIEF')}
                  </span>
                  <span className="text-[#c5bfb2]">·</span>
                  <span className="text-[#3f3f3f] font-semibold">
                    {formatMacroDomainLabel(subSectorReport.macroDomain, locale)}
                  </span>
                </div>
                <h2 className="font-editorial text-[24px] sm:text-[28px] font-bold text-[#121212]">
                  {formatSubSectorLabel(subSectorReport.subSector, locale)}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {onToggleFollowSubSector && (
                  <button
                    type="button"
                    data-testid="detail-follow-subsector-btn"
                    onClick={() => onToggleFollowSubSector(subSectorReport.subSector)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                      followedSubSectors.has(subSectorReport.subSector)
                        ? 'bg-[#e3120b] border-[#e3120b] text-white'
                        : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                    }`}
                  >
                    {followedSubSectors.has(subSectorReport.subSector) ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{t('已关注该赛道', 'Following Track')}</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{t('关注该细分赛道', 'Follow Sub-Sector')}</span>
                      </>
                    )}
                  </button>
                )}
                {onOpenIndustryReport && (
                  <button
                    type="button"
                    onClick={() => onOpenIndustryReport(subSectorReport.subSector)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border border-[#0f6e6a] text-[#0f6e6a] hover:bg-[#0f6e6a] hover:text-white transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{t('展开完整研报弹窗', 'Open Full Brief Modal')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 4-Metric Sub-Sector KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#dcd8cf] divide-y sm:divide-y-0 sm:divide-x divide-[#dcd8cf] bg-[#faf9f6]">
              <div className="p-4">
                <p className="text-[11px] font-semibold text-[#6f6f6f]">{t('赛道跟踪标的', 'Tracked Companies')}</p>
                <p className="font-data text-2xl font-bold text-[#121212] tabular-nums mt-0.5">
                  {subSectorReport.metrics.companyCount}
                  <span className="text-xs font-normal text-[#6f6f6f] ml-1">
                    ({subSectorReport.metrics.corpusSharePct.toFixed(1)}%)
                  </span>
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-semibold text-[#6f6f6f]">{t('2026 融资频次', '2026 Deals')}</p>
                <p className="font-data text-2xl font-bold text-[#e3120b] tabular-nums mt-0.5">
                  {subSectorReport.metrics.deals2026Count}
                  <span className="text-xs font-normal text-[#6f6f6f] ml-1">{t('笔', 'deals')}</span>
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-semibold text-[#6f6f6f]">{t('披露融资总额', 'Disclosed Capital')}</p>
                <p className="font-data text-2xl font-bold text-[#0f6e6a] tabular-nums mt-0.5">
                  {subSectorReport.metrics.totalDisclosedFundingUsd > 0
                    ? formatUsd(subSectorReport.metrics.totalDisclosedFundingUsd)
                    : '—'}
                </p>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-semibold text-[#6f6f6f]">{t('区域结构', 'Regional Split')}</p>
                <p className="font-data text-sm font-bold text-[#121212] mt-2">
                  🇨🇳 {subSectorReport.metrics.cnCount} · 🇺🇸 {subSectorReport.metrics.usCount}
                  {subSectorReport.metrics.otherCount > 0 ? ` · 🌐 ${subSectorReport.metrics.otherCount}` : ''}
                </p>
              </div>
            </div>

            {/* Thesis & Structure */}
            <section className="border-l-[3px] border-l-[#e3120b] pl-4 space-y-2">
              <h3 className="font-editorial text-lg font-bold text-[#121212]">
                {t('01. 细分赛道核心投资逻辑', '01. Investment Thesis')}
              </h3>
              <p className="text-[14.5px] text-[#222222] leading-[1.85]">{subSectorReport.thesisSummaryZh}</p>
              <p className="text-[13.5px] text-[#4a4a4a] leading-[1.75]">{subSectorReport.marketStructureZh}</p>
            </section>

            {/* Bottlenecks & China vs Global */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <section className="p-4 bg-[#faf9f6] border border-[#dcd8cf] space-y-2.5">
                <h3 className="font-editorial text-base font-bold text-[#121212]">
                  {t('02. 核心工程瓶颈与技术壁垒', '02. Engineering Bottlenecks')}
                </h3>
                <ul className="space-y-2 text-[13px] text-[#2f2f2f] leading-relaxed">
                  {subSectorReport.techBottlenecksZh.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-data text-[11px] font-bold text-[#e3120b] mt-0.5">
                        0{idx + 1}
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="p-4 bg-[#faf9f6] border border-[#dcd8cf] space-y-2.5">
                <h3 className="font-editorial text-base font-bold text-[#121212] flex items-center gap-1.5">
                  <Globe2 className="w-4 h-4 text-[#0f6e6a]" />
                  <span>{t('03. 中美产业格局与投资展望', '03. China vs Global & Outlook')}</span>
                </h3>
                <p className="text-[13px] text-[#2f2f2f] leading-[1.75]">{subSectorReport.chinaVsGlobalZh}</p>
                <div className="pt-2 border-t border-[#e2ddd2]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0f6e6a] flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{t('资本演进判断', 'Outlook')}</span>
                  </p>
                  <p className="text-[13px] text-[#333333] leading-relaxed mt-1">
                    {subSectorReport.investmentOutlookZh}
                  </p>
                </div>
              </section>
            </div>

            {/* Active Investors & Representative Peers */}
            {subSectorReport.topInvestors.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-data font-bold uppercase tracking-wider text-[#6f6f6f]">
                  {t('本赛道高频布局机构', 'Most Active Institutions')}
                </h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#121212] border-y border-[#dcd8cf] py-2.5">
                  {subSectorReport.topInvestors.map((inv, idx) => (
                    <span key={inv.name} className="inline-flex items-baseline gap-1">
                      {idx > 0 && <span className="text-[#c5bfb2] mr-2">·</span>}
                      <strong className="font-semibold">{inv.name}</strong>
                      <span className="font-data text-[#e3120b] font-bold">({inv.dealCount})</span>
                    </span>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-2.5">
              <h3 className="font-editorial text-lg font-bold text-[#121212]">
                {t(
                  `04. 同赛道代表性公司 (${subSectorReport.representativeCompanies.length})`,
                  `04. Representative Track Companies (${subSectorReport.representativeCompanies.length})`,
                )}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {subSectorReport.representativeCompanies.slice(0, 6).map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => onOpenCompany(c.slug)}
                    className={`text-left p-3.5 border transition-colors cursor-pointer ${
                      c.slug === company.slug
                        ? 'bg-[#fffaf9] border-[#e3120b]'
                        : 'bg-white border-[#dcd8cf] hover:border-[#121212]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-editorial text-[16px] font-bold text-[#121212]">
                        {formatCompanyDisplayName(c.name, c.country, c.slug)}
                        {c.slug === company.slug && (
                          <span className="ml-1.5 font-data text-[10.5px] text-[#e3120b]">
                            {t('当前标的', 'Current')}
                          </span>
                        )}
                      </span>
                      <span className="font-data text-[11px] font-bold text-[#e3120b]">
                        {c.fundingRound}
                      </span>
                    </div>
                    <p className="font-data text-[11px] text-[#6f6f6f] mt-0.5">
                      {getCountryFlag(c.country)} {c.hq || c.country} · {t('成立于', 'Founded')} {c.foundedMonth}
                    </p>
                    <p className="text-xs text-[#3f3f3f] leading-relaxed mt-1.5 line-clamp-2">
                      {c.oneLiner}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Panel 5: Member Discussion Forum */}
        {activeTab === 'discuss' && (
          <CompanyDiscussionPanel
            companySlug={company.slug}
            companyName={company.name}
            topics={topics}
            currentUserId={currentUserId}
            isAdmin={isAdmin}
            onTopicsChange={setTopics}
            onMessageAuthor={onMessageAuthor}
          />
        )}

        {/* Bottom Direct Peer Top-3 Band & Instant Comparison Matrix Launcher */}
        {directPeers.length > 0 && isMemberUser && (
          <section
            data-testid="direct-peers-compare-band"
            className="px-6 py-5 bg-white border-t-2 border-[#121212] space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-data text-[10.5px] font-bold uppercase tracking-wider text-[#0f6e6a]">
                  {t('同细分赛道直接对标 · PEER RADAR', 'SAME SUB-SECTOR PEER RADAR')}
                </p>
                <h3 className="font-editorial text-[18px] font-bold text-[#121212]">
                  {t(`与 ${displayName} 同处「${dossier.subSector}」的高分标的`, `Top Peers in ${dossier.subSector}`)}
                </h3>
              </div>
              {onComparePeers && (
                <button
                  type="button"
                  data-testid="compare-with-peers-btn"
                  onClick={() =>
                    onComparePeers([
                      company.slug,
                      ...directPeers.slice(0, 3).map((p) => p.slug),
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#121212] text-white hover:bg-[#e3120b] transition-colors shrink-0 cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {t(
                      `一键拉起 ${Math.min(4, 1 + directPeers.length)} 家横向对标矩阵 →`,
                      `Launch ${Math.min(4, 1 + directPeers.length)}-Way Compare Matrix →`,
                    )}
                  </span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {directPeers.map((peer) => (
                <button
                  key={peer.slug}
                  type="button"
                  onClick={() => onOpenCompany(peer.slug)}
                  className="p-3.5 text-left bg-[#faf9f6] border border-[#dcd8cf] hover:border-[#e3120b] transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-editorial text-[16px] font-bold text-[#121212] truncate">
                      {getCountryFlag(peer.country)} {peer.name}
                    </span>
                    <span className="font-data text-xs font-bold text-[#e3120b] shrink-0">
                      {peer.avgScore ?? 75}分
                    </span>
                  </div>
                  <p className="text-[12px] text-[#444] line-clamp-2 leading-relaxed">
                    {peer.oneLiner}
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-data text-[#6f6f6f] pt-1 border-t border-[#e5e1d8]">
                    <span>{formatCleanRound(peer.fundingRound, locale)}</span>
                    <span>
                      {peer.claimCount} 论断 · {peer.signalCount} 信号
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Bottom quick CTA strip to jump into Discussion Forum when reading other tabs */}
        {activeTab !== 'discuss' && (
          <div className="px-6 py-4 bg-[#f7f5f0] border-t border-[#dcd8cf] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#3f3f3f]">
              <MessageSquare className="w-4 h-4 text-[#e3120b] shrink-0" />
              <span>
                对 <strong>{company.name}</strong> 的商业模式或中国复刻机会有不同看法？当前已有{' '}
                <strong className="font-data text-[#121212]">{topics.length}</strong> 个会员讨论话题与{' '}
                <strong className="font-data text-[#121212]">{annotations.length}</strong> 条划词批注。
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTab('discuss');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-1.5 text-xs font-bold bg-[#121212] text-white hover:bg-[#e3120b] transition-colors shrink-0 cursor-pointer"
            >
              进入 {company.name} 讨论区 →
            </button>
          </div>
        )}

        {/* Mandatory Legal & Source Disclaimer Footer */}
        <footer
          data-testid="company-detail-disclaimer"
          className="px-6 py-3.5 bg-[#faf9f6] border-t border-[#dcd8cf] text-[12px] text-[#6f6f6f] leading-relaxed flex flex-wrap items-center justify-between gap-2"
        >
          <span>信息源自互联网，真实性判断在于读者，仅供参考。未授权不可商用，后果自担。</span>
          <span className="font-data text-[11px] text-[#888888]">
            {formatVerificationTierLabel(company.verificationTier, locale)} · {company.slug}
          </span>
        </footer>
      </article>

      {/* Floating E-Book Text-Selection Dual Action Bar: 标记 + 评论 */}
      {selectionHint && (
        <div
          data-testid="selection-action-bar"
          style={{
            position: 'fixed',
            left: selectionHint.x,
            top: selectionHint.y,
            transform: 'translateX(-50%)',
            zIndex: 55,
          }}
          className="bg-[#131327] text-white border border-white/25 shadow-xl flex items-center divide-x divide-white/20"
        >
          <button
            type="button"
            disabled={markingBusy}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => void handleQuickMark()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold hover:bg-[#b45f06] transition-colors cursor-pointer disabled:opacity-60"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{markingBusy ? '标记中...' : '标记'}</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() =>
              openComposer(
                selectionHint.anchorId,
                selectionHint.anchorLabel,
                selectionHint.quoteText,
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold hover:bg-[#e3120b] transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>评论</span>
          </button>
        </div>
      )}

      {/* Auto-Hover Annotation Popover Card */}
      {hoverPopover && (
        <AnnotationHoverPopover
          items={hoverPopover.items}
          anchorRect={hoverPopover.rect}
          currentUserId={currentUserId}
          isAdmin={isAdmin}
          onMouseEnter={cancelCloseTimer}
          onMouseLeave={handleLeaveTag}
          onClose={() => setHoverPopover(null)}
          onReply={handleReplyAnnotation}
          onUpvote={handleUpvoteAnnotation}
          onDelete={handleDeleteAnnotation}
          onMessageAuthor={onMessageAuthor}
          onAddMore={openComposer}
        />
      )}

      {/* E-Book Annotation Composer Dialog */}
      {composerDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="添加电子书批注"
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreateAnnotation}
            className="w-full max-w-lg bg-white border border-[#121212] border-t-[4px] border-t-[#e3120b] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-data text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
                  {composerDraft.anchorLabel}
                </p>
                <h2 className="font-editorial text-xl font-bold text-[#121212] mt-0.5">
                  添加划词 / 段落批注
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setComposerDraft(null)}
                className="text-[#6f6f6f] hover:text-[#121212] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#fff8dc] border-l-3 border-[#d48b00] text-xs text-[#3f3f3f]">
              <span className="font-bold text-[#8a6d1d] block mb-0.5">锚定原文片段：</span>
              <span className="italic">“{composerDraft.quoteText}”</span>
            </div>

            {composerError && (
              <div role="alert" className="p-2.5 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]">
                {composerError}
              </div>
            )}

            <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
              <span>你的划词评论（保存后该处标注数字符号 ①②，并自动归档至「我的笔记」）</span>
              <textarea
                required
                minLength={2}
                maxLength={1000}
                rows={4}
                autoFocus
                value={composerComment}
                onChange={(e) => setComposerComment(e.target.value)}
                placeholder="写下你对这句话的商业判断、一线补充数据或反方观点..."
                className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
              />
            </label>

            <label className="flex items-start gap-2 p-2.5 bg-[#f7f5f0] border border-[#dcd8cf] text-xs text-[#3f3f3f] cursor-pointer">
              <input
                type="checkbox"
                checked={composerSyncToTopic}
                onChange={(e) => setComposerSyncToTopic(e.target.checked)}
                className="mt-0.5 accent-[#e3120b]"
              />
              <span>
                <strong className="text-[#121212]">同步展示至「公司话题」讨论区</strong>
                <span className="block text-[11px] text-[#6f6f6f] mt-0.5">
                  选中原文摘录与你的评论将自动生成话题卡片，方便其他会员继续围绕该细节讨论。
                </span>
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#dcd8cf]">
              <button
                type="button"
                onClick={() => setComposerDraft(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#dcd8cf] hover:border-[#121212] cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={composerBusy || composerComment.trim().length < 2}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{composerBusy ? '保存中...' : '发布评论'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
    </>
  );
};

