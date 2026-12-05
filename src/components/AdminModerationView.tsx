import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Globe2,
  Mail,
  MessageSquare,
  Pin,
  Plus,
  Search,
  Send,
  ShieldAlert,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch, commentsApi } from '../lib/apiClient';
import { useLocale } from '../lib/i18n';
import { AdminPartnersPanel } from './AdminPartnersPanel';
import type {
  AdminCommentKind,
  AdminCommentsPayload,
  AdminManagedComment,
  AdminModerationPayload,
  BatchCommentGovernanceAction,
  DiscussionTag,
  KnowledgeCompanyNode,
  PublicUser,
} from '../types/starace';

interface AdminModerationViewProps {
  companies?: KnowledgeCompanyNode[];
  currentUser?: PublicUser | null;
  onOpenCompany: (slug: string) => void;
}

type ModSubTab = 'comments' | 'annotations' | 'discussions' | 'dms' | 'partners';

export const AdminModerationView: React.FC<AdminModerationViewProps> = ({
  companies = [],
  currentUser,
  onOpenCompany,
}) => {
  const { t } = useLocale();
  const [subTab, setSubTab] = useState<ModSubTab>('comments');

  // Unified Comment Management & Governance state (powered by commentsApi)
  const [commentsData, setCommentsData] = useState<AdminCommentsPayload | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [companyFilter, setCompanyFilter] = useState<string>('ALL');
  const [userFilter, setUserFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'HIDDEN'>('ALL');
  const [kindFilter, setKindFilter] = useState<'ALL' | AdminCommentKind>('ALL');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [commentQuery, setCommentQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Create Official Comment modal/panel state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCompanySlug, setNewCompanySlug] = useState<string>(companies[0]?.slug || 'cursor');
  const [newKind, setNewKind] = useState<AdminCommentKind>('ANNOTATION');
  const [newTitle, setNewTitle] = useState('');
  const [newQuote, setNewQuote] = useState('');
  const [newTag, setNewTag] = useState<DiscussionTag>('商业模式');
  const [newContent, setNewContent] = useState('');
  const [newPinned, setNewPinned] = useState(true);

  // Inline Edit comment state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editNote, setEditNote] = useState('');

  // Legacy detailed tabs state (Annotations / Discussions & BBS / DMs)
  const [data, setData] = useState<AdminModerationPayload>({
    annotations: [],
    discussions: [],
    bbsThreads: [],
    dmThreads: [],
  });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedDmId, setSelectedDmId] = useState<string | null>(null);
  const [dmReply, setDmReply] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadComments = async () => {
    setCommentsLoading(true);
    setErrorMsg(null);
    try {
      const payload = await commentsApi.listAdminComments({
        companySlug: companyFilter,
        authorId: userFilter,
        status: statusFilter,
        kind: kindFilter,
        flaggedOnly,
        pinnedOnly,
        query: commentQuery,
      });
      setCommentsData(payload);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('加载评论失败', 'Failed to load comments'));
    } finally {
      setCommentsLoading(false);
    }
  };

  const loadLegacyData = async () => {
    setLoading(true);
    try {
      const resp = await apiFetch('/api/admin/moderation');
      if (resp.ok) {
        const json = (await resp.json()) as AdminModerationPayload;
        setData(json);
        if (!selectedDmId && json.dmThreads.length > 0) {
          setSelectedDmId(json.dmThreads[0].id);
        }
      } else {
        const errJson = await resp.json().catch(() => ({}));
        setErrorMsg(
          typeof errJson?.error === 'string'
            ? errJson.error
            : `加载互动治理数据失败（HTTP ${resp.status}）`,
        );
      }
    } catch {
      setErrorMsg('无法连接评论治理服务，请检查网络或重新登录。');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLegacyData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyFilter, userFilter, statusFilter, kindFilter, flaggedOnly, pinnedOnly, commentQuery]);

  const refreshAll = async () => {
    await Promise.all([loadComments(), loadLegacyData()]);
  };

  // ---- Unified Comment Governance Actions via commentsApi ----
  const handleCreateAdminComment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('create');
    setErrorMsg(null);
    try {
      await commentsApi.createAdminComment({
        companySlug: newCompanySlug || 'cursor',
        kind: newKind,
        content: newContent.trim(),
        title: newKind === 'DISCUSSION' ? newTitle.trim() : undefined,
        quoteText: newKind === 'ANNOTATION' ? newQuote.trim() || undefined : undefined,
        tag: newKind === 'DISCUSSION' ? newTag : undefined,
        pinned: newPinned,
      });
      setNewContent('');
      setNewTitle('');
      setNewQuote('');
      setShowCreateForm(false);
      await refreshAll();
      setNotice(t('已新增官方评论并写入治理审计日志。', 'Created official comment and logged audit trail.'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('新增评论失败', 'Create comment failed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePinComment = async (item: AdminManagedComment) => {
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      await commentsApi.updateAdminComment(item.id, {
        kind: item.kind,
        pinned: !item.pinned,
        moderationNote: !item.pinned ? '管理员置顶推荐' : '管理员取消置顶',
      });
      await refreshAll();
      setNotice(
        !item.pinned
          ? t(`已置顶「${item.companyName}」的该条评论。`, `Pinned comment on ${item.companyName}.`)
          : t('已取消该条评论的置顶状态。', 'Unpinned comment.'),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('操作失败', 'Action failed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatusComment = async (item: AdminManagedComment) => {
    setBusyId(item.id);
    setErrorMsg(null);
    const nextStatus = item.status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE';
    try {
      await commentsApi.updateAdminComment(item.id, {
        kind: item.kind,
        status: nextStatus,
        moderationNote:
          nextStatus === 'HIDDEN' ? '管理员隐藏不当评论' : '管理员核验后恢复前台展示',
      });
      await refreshAll();
      setNotice(
        nextStatus === 'HIDDEN'
          ? t('已隐藏该条不当评论，前台用户将不可见。', 'Hidden improper comment from public view.')
          : t('已恢复该条评论的前台展示。', 'Restored comment to public view.'),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('操作失败', 'Action failed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEditComment = async (item: AdminManagedComment) => {
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      await commentsApi.updateAdminComment(item.id, {
        kind: item.kind,
        title: item.kind === 'DISCUSSION' ? editTitle.trim() : undefined,
        content: editContent.trim(),
        moderationNote: editNote.trim() || '管理员编辑修订内容',
      });
      setEditingId(null);
      await refreshAll();
      setNotice(t('已保存评论修订并记录审计日志。', 'Saved comment edits and recorded audit log.'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('保存失败', 'Update failed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteManagedComment = async (item: AdminManagedComment) => {
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      await commentsApi.deleteAdminComment(item.id, item.kind);
      setSelectedIds((prev) => prev.filter((id) => id !== item.id));
      await refreshAll();
      setNotice(t('已永久删除该条评论并记录审计日志。', 'Permanently deleted comment and logged audit.'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('删除失败', 'Delete failed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleBatchGovernance = async (action: BatchCommentGovernanceAction) => {
    setBusyId(`batch-${action}`);
    setErrorMsg(null);
    try {
      const res = await commentsApi.batchGovernComments({
        action,
        ids: action === 'AUTO_HIDE_RISKY' ? [] : selectedIds,
      });
      setSelectedIds([]);
      await refreshAll();
      setNotice(
        action === 'AUTO_HIDE_RISKY'
          ? t(
              `自动风控治理完成：共扫描并隐藏 ${res.affectedCount} 条高风险不当评论。`,
              `Auto risk governance completed: hidden ${res.affectedCount} high-risk comment(s).`,
            )
          : t(
              `批量治理完成：共影响 ${res.affectedCount} 条评论记录。`,
              `Batch governance completed: affected ${res.affectedCount} item(s).`,
            ),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('批量操作失败', 'Batch action failed'));
    } finally {
      setBusyId(null);
    }
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // ---- Legacy tab helpers ----
  const q = query.trim().toLowerCase();
  const filteredAnnotations = useMemo(() => {
    if (!q) return data.annotations;
    return data.annotations.filter(
      (a) =>
        a.companyName.toLowerCase().includes(q) ||
        a.quoteText.toLowerCase().includes(q) ||
        a.comment.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q),
    );
  }, [data.annotations, q]);

  const filteredDiscussions = useMemo(() => {
    if (!q) return data.discussions;
    return data.discussions.filter(
      (d) =>
        d.companyName.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.authorName.toLowerCase().includes(q),
    );
  }, [data.discussions, q]);

  const filteredBbs = useMemo(() => {
    if (!q) return data.bbsThreads;
    return data.bbsThreads.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.authorName.toLowerCase().includes(q) ||
        b.track.toLowerCase().includes(q),
    );
  }, [data.bbsThreads, q]);

  const activeDm = data.dmThreads.find((d) => d.id === selectedDmId) || data.dmThreads[0] || null;

  const handlePatchAnnotation = async (
    id: string,
    patch: { status?: 'ACTIVE' | 'HIDDEN'; pinned?: boolean },
  ) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/admin/annotations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (resp.ok) {
        await refreshAll();
        setNotice(t('已更新批注状态。', 'Updated annotation status.'));
      } else {
        const errJson = await resp.json().catch(() => ({}));
        setErrorMsg(errJson?.error || `更新批注状态失败（HTTP ${resp.status}）`);
      }
    } catch {
      setErrorMsg('更新批注状态请求失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAnnotation = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      await commentsApi.deleteAdminComment(id, 'ANNOTATION');
      await refreshAll();
      setNotice(t('已永久删除该条批注。', 'Deleted annotation.'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '删除批注失败');
    } finally {
      setBusyId(null);
    }
  };

  const handlePatchDiscussion = async (
    id: string,
    patch: { status?: 'ACTIVE' | 'HIDDEN'; pinned?: boolean },
  ) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/admin/discussions/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (resp.ok) {
        await refreshAll();
        setNotice(t('已更新话题管理状态。', 'Updated discussion status.'));
      } else {
        const errJson = await resp.json().catch(() => ({}));
        setErrorMsg(errJson?.error || `更新话题状态失败（HTTP ${resp.status}）`);
      }
    } catch {
      setErrorMsg('更新话题状态请求失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteDiscussion = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      await commentsApi.deleteAdminComment(id, 'DISCUSSION');
      await refreshAll();
      setNotice(t('已删除该条公司讨论话题。', 'Deleted discussion topic.'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '删除话题失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleEditorialPick = async (kind: 'ANNOTATION' | 'DISCUSSION', id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const resp = await apiFetch('/api/admin/editorial-pick', {
        method: 'POST',
        body: JSON.stringify({ kind, id }),
      });
      if (resp.ok) {
        const resJson = await resp.json();
        await refreshAll();
        setNotice(
          resJson.isEditorialPick
            ? `已标记为「编辑部精选」${resJson.pointsAwarded ? `，并向作者发放 +${resJson.pointsAwarded} 积分奖励` : ''}。`
            : '已取消编辑部精选标记。',
        );
      } else {
        const errJson = await resp.json().catch(() => ({}));
        setErrorMsg(errJson?.error || `切换编辑部精选失败（HTTP ${resp.status}）`);
      }
    } catch {
      setErrorMsg('切换编辑部精选请求失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBbs = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/bbs/threads/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (resp.ok) {
        setData((prev) => ({
          ...prev,
          bbsThreads: prev.bbsThreads.filter((b) => b.id !== id),
        }));
        setNotice(t('已删除该条供需 BBS 帖子。', 'Deleted BBS thread.'));
      } else {
        const errJson = await resp.json().catch(() => ({}));
        setErrorMsg(errJson?.error || `删除供需 BBS 帖子失败（HTTP ${resp.status}）`);
      }
    } catch {
      setErrorMsg('删除供需 BBS 帖子请求失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminReplyDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDm || !dmReply.trim()) return;
    setBusyId(activeDm.id);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/admin/dm/${encodeURIComponent(activeDm.id)}/reply`, {
        method: 'POST',
        body: JSON.stringify({ content: dmReply.trim() }),
      });
      if (resp.ok) {
        const resJson = await resp.json();
        setData((prev) => ({
          ...prev,
          dmThreads: prev.dmThreads.map((tRow) =>
            tRow.id === activeDm.id ? { ...resJson.thread, ownerName: tRow.ownerName } : tRow,
          ),
        }));
        setDmReply('');
        setNotice(t('已发送编辑部官方私信回复。', 'Sent official editorial DM reply.'));
      } else {
        const errJson = await resp.json().catch(() => ({}));
        setErrorMsg(errJson?.error || `发送私信回复失败（HTTP ${resp.status}）`);
      }
    } catch {
      setErrorMsg('发送私信回复请求失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteDm = async (threadId: string) => {
    setBusyId(threadId);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/admin/dm/${encodeURIComponent(threadId)}`, {
        method: 'DELETE',
      });
      if (resp.ok) {
        setData((prev) => {
          const remaining = prev.dmThreads.filter((tRow) => tRow.id !== threadId);
          setSelectedDmId(remaining[0]?.id ?? null);
          return { ...prev, dmThreads: remaining };
        });
        setNotice(t('已删除该私信会话。', 'Deleted DM thread.'));
      } else {
        const errJson = await resp.json().catch(() => ({}));
        setErrorMsg(errJson?.error || `删除私信会话失败（HTTP ${resp.status}）`);
      }
    } catch {
      setErrorMsg('删除私信会话请求失败');
    } finally {
      setBusyId(null);
    }
  };

  const metrics = commentsData?.metrics;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#121212] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
            {t(
              'Inkstone 社区治理与评论数据审计 · 按公司/用户检索、置顶、隐藏、CRUD 与自动风控',
              'Inkstone Community & Comment Governance · Filter by Company/User, Pin, Hide, CRUD & Risk Scan',
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#121212]">
              {t('评论、话题与私信管理中心', 'Comment Governance, Discussions & DM Console')}
            </h1>
            <span
              data-testid="moderation-auth-badge"
              className="px-2 py-0.5 text-[11px] font-bold bg-[#ebf5f4] text-[#0f6e6a] border border-[#0f6e6a]/30"
            >
              {currentUser?.displayName || '管理员'} · 评论治理权限已授权
            </span>
          </div>
          <p className="text-sm text-[#555555] max-w-2xl">
            {t(
              '支持按公司或用户多维筛选全站电子书批注与公司讨论，提供置顶、编辑、隐藏不当评论、永久删除、批量自动风控治理与完整操作审计日志。',
              'Manage all annotations and company discussions by company or author with pinning, inline editing, hiding improper posts, batch risk sweeps, and audit trails.',
            )}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2.5 text-center shrink-0">
          <div className="px-3.5 py-2.5 bg-[#f7f5f0] border border-[#dcd8cf]">
            <p className="font-data text-xl font-bold text-[#0f6e6a]">
              {metrics?.healthScore ?? 100}
            </p>
            <p className="text-[11px] text-[#6f6f6f]">{t('评论健康分', 'Health')}</p>
          </div>
          <div className="px-3.5 py-2.5 bg-[#f7f5f0] border border-[#dcd8cf]">
            <p className="font-data text-xl font-bold text-[#121212]">{metrics?.total ?? 0}</p>
            <p className="text-[11px] text-[#6f6f6f]">{t('评论总数', 'Comments')}</p>
          </div>
          <div className="px-3.5 py-2.5 bg-[#f7f5f0] border border-[#dcd8cf]">
            <p className="font-data text-xl font-bold text-[#e3120b]">
              {(metrics?.flaggedHigh ?? 0) + (metrics?.flaggedMedium ?? 0)}
            </p>
            <p className="text-[11px] text-[#6f6f6f]">{t('风险预警', 'Flagged')}</p>
          </div>
          <div className="px-3.5 py-2.5 bg-[#f7f5f0] border border-[#dcd8cf]">
            <p className="font-data text-xl font-bold text-[#131327]">{data.dmThreads.length}</p>
            <p className="text-[11px] text-[#6f6f6f]">{t('私信会话', 'DMs')}</p>
          </div>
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

      {/* Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#121212] pb-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            {
              id: 'comments' as const,
              label: t(
                `评论管理与治理 (${metrics?.total ?? data.annotations.length + data.discussions.length})`,
                `Comment Governance (${metrics?.total ?? data.annotations.length + data.discussions.length})`,
              ),
              icon: <ShieldAlert className="w-3.5 h-3.5" />,
            },
            {
              id: 'annotations' as const,
              label: t(`电子书批注 (${data.annotations.length})`, `Annotations (${data.annotations.length})`),
              icon: <Tag className="w-3.5 h-3.5" />,
            },
            {
              id: 'discussions' as const,
              label: t(
                `讨论 & BBS (${data.discussions.length + data.bbsThreads.length})`,
                `Discussions & BBS (${data.discussions.length + data.bbsThreads.length})`,
              ),
              icon: <MessageSquare className="w-3.5 h-3.5" />,
            },
            {
              id: 'dms' as const,
              label: t(`会员私信 (${data.dmThreads.length})`, `Member DMs (${data.dmThreads.length})`),
              icon: <Mail className="w-3.5 h-3.5" />,
            },
            {
              id: 'partners' as const,
              label: t('三方服务商与 Open API', 'Partners & Open API'),
              icon: <Globe2 className="w-3.5 h-3.5" />,
            },
          ].map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`mod-tab-${tab.id}`}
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

        {(subTab === 'annotations' || subTab === 'discussions') && (
          <label className="relative block w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#6f6f6f] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('按公司、作者或关键词筛选...', 'Filter by company, author, keyword...')}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#cccccc] bg-white"
            />
          </label>
        )}
      </div>

      {/* PANEL 0: Unified Comment Management & Data Governance Console */}
      {subTab === 'comments' && (
        <div className="space-y-6">
          {/* Governance Action Bar & Filters */}
          <div className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={t('按公司筛选评论', 'Filter comments by company')}
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#121212] bg-white"
                >
                  <option value="ALL">
                    {t(`全部公司 (${commentsData?.companyOptions.length ?? 0})`, `All Companies (${commentsData?.companyOptions.length ?? 0})`)}
                  </option>
                  {(commentsData?.companyOptions ?? []).map((opt) => (
                    <option key={opt.slug} value={opt.slug}>
                      {opt.name} ({opt.count})
                    </option>
                  ))}
                </select>

                <select
                  aria-label={t('按用户筛选评论', 'Filter comments by user')}
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-[#121212] bg-white"
                >
                  <option value="ALL">
                    {t(`全部用户 (${commentsData?.userOptions.length ?? 0})`, `All Users (${commentsData?.userOptions.length ?? 0})`)}
                  </option>
                  {(commentsData?.userOptions ?? []).map((opt) => (
                    <option key={opt.userId} value={opt.userId}>
                      {opt.name} ({opt.count})
                    </option>
                  ))}
                </select>

                <select
                  aria-label={t('按类型筛选', 'Filter by kind')}
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value as 'ALL' | AdminCommentKind)}
                  className="px-2.5 py-1.5 text-xs border border-[#cccccc] bg-white"
                >
                  <option value="ALL">{t('全部类型', 'All Types')}</option>
                  <option value="ANNOTATION">{t('电子书批注', 'Annotations')}</option>
                  <option value="DISCUSSION">{t('公司讨论', 'Discussions')}</option>
                </select>

                <select
                  aria-label={t('按状态筛选', 'Filter by status')}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'HIDDEN')}
                  className="px-2.5 py-1.5 text-xs border border-[#cccccc] bg-white"
                >
                  <option value="ALL">{t('全部状态', 'All Status')}</option>
                  <option value="ACTIVE">{t('前台展示中', 'Active')}</option>
                  <option value="HIDDEN">{t('已隐藏', 'Hidden')}</option>
                </select>

                <label className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer px-2">
                  <input
                    type="checkbox"
                    checked={flaggedOnly}
                    onChange={(e) => setFlaggedOnly(e.target.checked)}
                  />
                  <span>{t('仅看风险', 'Risky Only')}</span>
                </label>

                <label className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer px-1">
                  <input
                    type="checkbox"
                    checked={pinnedOnly}
                    onChange={(e) => setPinnedOnly(e.target.checked)}
                  />
                  <span>{t('仅看置顶', 'Pinned Only')}</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => void handleBatchGovernance('AUTO_HIDE_RISKY')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{t('一键隐藏风险评论', 'Auto-Hide Risky')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#131327] text-white hover:bg-[#2a2a4c] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('新增官方评论', 'Add Official Comment')}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#e5e1d8]">
              <div className="relative w-full sm:w-80">
                <Search className="w-3.5 h-3.5 text-[#6f6f6f] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={commentQuery}
                  onChange={(e) => setCommentQuery(e.target.value)}
                  placeholder={t('搜索评论正文、引文、公司或作者...', 'Search comment body, quote, company or author...')}
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#cccccc] bg-white"
                />
              </div>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-bold text-[#121212] mr-1">
                    {t(`已勾选 ${selectedIds.length} 条：`, `Selected ${selectedIds.length}:`)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleBatchGovernance('PIN')}
                    className="px-2 py-1 border border-[#121212] bg-white hover:bg-[#121212] hover:text-white cursor-pointer"
                  >
                    {t('批量置顶', 'Batch Pin')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBatchGovernance('HIDE')}
                    className="px-2 py-1 border border-[#121212] bg-white hover:bg-[#121212] hover:text-white cursor-pointer"
                  >
                    {t('批量隐藏', 'Batch Hide')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBatchGovernance('RESTORE')}
                    className="px-2 py-1 border border-[#0f6e6a] text-[#0f6e6a] bg-white hover:bg-[#0f6e6a] hover:text-white cursor-pointer"
                  >
                    {t('批量恢复', 'Batch Restore')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBatchGovernance('DELETE')}
                    className="px-2 py-1 border border-[#e3120b] text-[#e3120b] bg-white hover:bg-[#e3120b] hover:text-white cursor-pointer"
                  >
                    {t('批量删除', 'Batch Delete')}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Create Official Comment Form */}
          {showCreateForm && (
            <form
              onSubmit={handleCreateAdminComment}
              className="p-5 border-2 border-[#131327] bg-white space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-lg font-bold text-[#121212]">
                  {t('新增编辑部官方批注 / 引导评论', 'Create Official Editorial Comment')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="text-[#6f6f6f] hover:text-[#121212] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="text-xs font-bold space-y-1">
                  <span>{t('目标公司', 'Target Company')}</span>
                  <select
                    value={newCompanySlug}
                    onChange={(e) => setNewCompanySlug(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-normal border border-[#cccccc] bg-white"
                  >
                    {(companies.length > 0
                      ? companies.slice(0, 60).map((c) => ({ slug: c.slug, name: c.name }))
                      : [
                          { slug: 'cursor', name: 'Cursor' },
                          { slug: 'anthropic', name: 'Anthropic PBC' },
                        ]
                    ).map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({c.slug})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-bold space-y-1">
                  <span>{t('评论类型', 'Comment Type')}</span>
                  <select
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as AdminCommentKind)}
                    className="w-full px-2.5 py-2 text-xs font-normal border border-[#cccccc] bg-white"
                  >
                    <option value="ANNOTATION">{t('电子书批注 (ANNOTATION)', 'Inline Annotation')}</option>
                    <option value="DISCUSSION">{t('公司讨论话题 (DISCUSSION)', 'Discussion Topic')}</option>
                  </select>
                </label>

                <label className="text-xs font-bold space-y-1 flex flex-col justify-end pb-1">
                  <span className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPinned}
                      onChange={(e) => setNewPinned(e.target.checked)}
                    />
                    <span>{t('发布后立即置顶', 'Pin Immediately')}</span>
                  </span>
                </label>
              </div>

              {newKind === 'DISCUSSION' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={t('讨论话题标题（4-120字）', 'Discussion title (4-120 chars)')}
                    className="sm:col-span-2 px-3 py-2 text-xs border border-[#cccccc]"
                  />
                  <select
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value as DiscussionTag)}
                    className="px-3 py-2 text-xs border border-[#cccccc] bg-white"
                  >
                    {(['商业模式', '定价策略', '中国复刻', '竞品对比', '风险质疑'] as DiscussionTag[]).map(
                      (tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              ) : (
                <input
                  type="text"
                  value={newQuote}
                  onChange={(e) => setNewQuote(e.target.value)}
                  placeholder={t('划词引用文本（可选，默认关联公司摘要）', 'Quoted text snippet (optional)')}
                  className="w-full px-3 py-2 text-xs border border-[#cccccc]"
                />
              )}

              <textarea
                rows={3}
                required
                minLength={2}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder={t('输入官方研判评论或尽调提示内容...', 'Write official comment content...')}
                className="w-full px-3 py-2 text-xs border border-[#121212]"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-3 py-1.5 text-xs border border-[#cccccc] cursor-pointer"
                >
                  {t('取消', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={busyId === 'create'}
                  className="px-4 py-1.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
                >
                  {t('提交发布', 'Publish Comment')}
                </button>
              </div>
            </form>
          )}

          {/* Unified Comment Table */}
          <div className="border-t-2 border-[#121212] bg-white divide-y divide-[#dcd8cf]">
            {commentsLoading ? (
              <div className="py-10 text-center text-sm text-[#6f6f6f]">
                {t('正在加载评论治理列表...', 'Loading governed comments...')}
              </div>
            ) : !commentsData || commentsData.comments.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#6f6f6f]">
                {t('当前筛选条件下暂无评论记录。', 'No comments match the current filter.')}
              </div>
            ) : (
              commentsData.comments.map((item) => {
                const checked = selectedIds.includes(item.id);
                const isEditing = editingId === item.id;
                return (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className={`p-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4 ${
                      item.status === 'HIDDEN' ? 'bg-[#f7f5f0]/80 opacity-80' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <input
                        type="checkbox"
                        aria-label={`选择评论 ${item.id}`}
                        checked={checked}
                        onChange={() => toggleSelectId(item.id)}
                        className="mt-1.5 cursor-pointer"
                      />
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold ${
                              item.kind === 'ANNOTATION'
                                ? 'bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017]'
                                : 'bg-[#e8edf5] text-[#131327]'
                            }`}
                          >
                            {item.kind === 'ANNOTATION' ? t('批注', 'Note') : t('讨论', 'Topic')}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenCompany(item.companySlug)}
                            className="font-editorial text-sm font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                          >
                            {item.companyName}
                          </button>
                          {item.pinned && (
                            <span className="px-1.5 py-0.5 bg-[#121212] text-white text-[10px] font-bold">
                              {t('已置顶', 'Pinned')}
                            </span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold ${
                              item.status === 'ACTIVE'
                                ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                                : 'bg-[#fdeceb] text-[#e3120b]'
                            }`}
                          >
                            {item.status === 'ACTIVE' ? t('展示中', 'Active') : t('已隐藏', 'Hidden')}
                          </span>
                          {item.riskLevel !== 'LOW' && (
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-bold ${
                                item.riskLevel === 'HIGH'
                                  ? 'bg-[#e3120b] text-white'
                                  : 'bg-[#fdf4ea] text-[#b45f06] border border-[#b45f06]'
                              }`}
                            >
                              {item.riskLevel === 'HIGH' ? t('高风险', 'HIGH RISK') : t('中风险', 'MED RISK')} ·{' '}
                              {item.riskFlags.join(' / ')}
                            </span>
                          )}
                          <span className="text-[#6f6f6f]">
                            {item.authorName} ({item.authorBadge})
                          </span>
                          <span className="font-data text-[#888888]">{item.updatedAt}</span>
                        </div>

                        {isEditing ? (
                          <div className="space-y-2 pt-1">
                            {item.kind === 'DISCUSSION' && (
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs border border-[#121212]"
                              />
                            )}
                            <textarea
                              rows={3}
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs border border-[#121212]"
                            />
                            <input
                              type="text"
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                              placeholder={t('治理备注（可选）', 'Moderation note (optional)')}
                              className="w-full px-2.5 py-1.5 text-xs border border-[#cccccc]"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyId === item.id}
                                onClick={() => void handleSaveEditComment(item)}
                                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold bg-[#0f6e6a] text-white cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                {t('保存修订', 'Save')}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-3 py-1 text-xs border border-[#cccccc] cursor-pointer"
                              >
                                {t('取消', 'Cancel')}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {item.title && (
                              <p className="font-editorial text-base font-bold text-[#121212]">
                                {item.title}
                              </p>
                            )}
                            {item.quoteText && (
                              <p className="text-xs italic text-[#555555] bg-[#fff8dc] border-l-2 border-[#d48b00] px-2.5 py-1">
                                “{item.quoteText}”
                              </p>
                            )}
                            <p className="text-sm text-[#121212] leading-relaxed">{item.content}</p>
                            {item.moderationNote && (
                              <p className="text-[11px] text-[#6f6f6f] font-data">
                                {t('治理备注：', 'Note: ')}
                                {item.moderationNote}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleTogglePinComment(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                          item.pinned
                            ? 'bg-[#121212] text-white border-[#121212]'
                            : 'border-[#dcd8cf] hover:border-[#121212]'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                        <span>{item.pinned ? t('取消置顶', 'Unpin') : t('置顶', 'Pin')}</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => {
                          setEditingId(item.id);
                          setEditTitle(item.title || '');
                          setEditContent(item.content);
                          setEditNote(item.moderationNote || '');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#dcd8cf] hover:border-[#121212] cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>{t('编辑', 'Edit')}</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleToggleStatusComment(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#121212] hover:bg-[#121212] hover:text-white cursor-pointer"
                      >
                        {item.status === 'ACTIVE' ? (
                          <>
                            <EyeOff className="w-3 h-3" />
                            <span>{t('隐藏', 'Hide')}</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3 h-3" />
                            <span>{t('恢复', 'Restore')}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleDeleteManagedComment(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{t('删除', 'Delete')}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Comment Governance Audit Trail */}
          <section className="border border-[#dcd8cf] bg-[#fcfbf8]">
            <div className="px-4 py-3 border-b border-[#dcd8cf] flex items-center justify-between text-xs font-bold">
              <span>
                {t(
                  `评论治理审计日志 (${commentsData?.auditLogs.length ?? 0})`,
                  `Comment Governance Audit Logs (${commentsData?.auditLogs.length ?? 0})`,
                )}
              </span>
              <span className="font-data text-[#6f6f6f]">append-only</span>
            </div>
            {!commentsData || commentsData.auditLogs.length === 0 ? (
              <p className="p-4 text-xs text-[#6f6f6f]">
                {t('暂无治理操作记录，执行任意置顶、隐藏、编辑、删除或自动风控后将实时留痕。', 'No audit logs yet.')}
              </p>
            ) : (
              <div className="divide-y divide-[#efede7] max-h-[220px] overflow-y-auto text-xs">
                {commentsData.auditLogs.slice(0, 20).map((log) => (
                  <div key={log.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-1.5 py-0.5 bg-[#131327] text-white font-data text-[10px] font-bold">
                        {log.action}
                      </span>
                      <span className="font-bold text-[#121212]">{log.adminName}</span>
                      {log.companyName && <span className="text-[#e3120b]">[{log.companyName}]</span>}
                      <span className="text-[#444444]">{log.reason}</span>
                    </div>
                    <span className="font-data text-[11px] text-[#6f6f6f]">{log.createdAt}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {subTab !== 'comments' && loading ? (
        <div className="py-12 text-center text-sm text-[#6f6f6f]">
          {t('正在加载社区治理数据...', 'Loading moderation data...')}
        </div>
      ) : (
        <>
          {/* Panel 1: E-Book Inline Annotations Moderation */}
          {subTab === 'annotations' && (
            <div className="border-t border-[#121212] bg-white divide-y divide-[#dcd8cf]">
              {filteredAnnotations.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#6f6f6f]">暂无匹配的划词批注记录。</div>
              ) : (
                filteredAnnotations.map((ann) => (
                  <div
                    key={ann.id}
                    className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 ${
                      ann.status === 'HIDDEN' ? 'bg-[#f7f5f0]/70 opacity-75' : ''
                    }`}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => onOpenCompany(ann.companySlug)}
                          className="font-editorial text-sm font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                        >
                          {ann.companyName}
                        </button>
                        <span className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf] font-data text-[10.5px] text-[#3f3f3f]">
                          {ann.anchorLabel}
                        </span>
                        {ann.pinned && (
                          <span className="px-1.5 py-0.5 bg-[#121212] text-white text-[10px] font-bold">
                            已置顶
                          </span>
                        )}
                        <span
                          className={`px-1.5 py-0.5 text-[10.5px] font-bold ${
                            ann.status === 'ACTIVE'
                              ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                              : 'bg-[#fdeceb] text-[#e3120b]'
                          }`}
                        >
                          {ann.status === 'ACTIVE' ? '前台展示中' : '已屏蔽'}
                        </span>
                        <span className="text-[#6f6f6f]">
                          作者：<strong className="text-[#121212]">{ann.authorName}</strong>
                        </span>
                        <span className="font-data text-[#888888]">{ann.createdAt}</span>
                      </div>

                      <p className="text-xs italic text-[#555555] bg-[#fff8dc] border-l-2 border-[#d48b00] px-2.5 py-1">
                        划词引用：“{ann.quoteText}”
                      </p>
                      <p className="text-sm text-[#121212] leading-relaxed">{ann.comment}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busyId === ann.id}
                        onClick={() => void handlePatchAnnotation(ann.id, { pinned: !ann.pinned })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#dcd8cf] hover:border-[#121212] cursor-pointer"
                      >
                        <Pin className="w-3 h-3" />
                        <span>{ann.pinned ? '取消置顶' : '置顶'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ann.id}
                        onClick={() => void handleToggleEditorialPick('ANNOTATION', ann.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                          ann.isEditorialPick
                            ? 'bg-[#8a6d1d] text-white border-[#8a6d1d]'
                            : 'border-[#d4a017] text-[#8a6d1d] hover:bg-[#fdf6dd]'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>{ann.isEditorialPick ? '已精选' : '精选 +40分'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ann.id}
                        onClick={() =>
                          void handlePatchAnnotation(ann.id, {
                            status: ann.status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE',
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#121212] hover:bg-[#121212] hover:text-white transition-colors cursor-pointer"
                      >
                        {ann.status === 'ACTIVE' ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>屏蔽</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>恢复</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ann.id}
                        onClick={() => void handleDeleteAnnotation(ann.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>删除</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Panel 2: Company Discussions & Supply/Demand BBS */}
          {subTab === 'discussions' && (
            <div className="space-y-8">
              <section className="space-y-3">
                <h2 className="font-editorial text-xl font-bold text-[#121212]">
                  公司详情页话题讨论 ({filteredDiscussions.length})
                </h2>
                <div className="border-t border-[#121212] bg-white divide-y divide-[#dcd8cf]">
                  {filteredDiscussions.map((d) => (
                    <div
                      key={d.id}
                      className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                        d.status === 'HIDDEN' ? 'bg-[#f7f5f0]/70 opacity-75' : ''
                      }`}
                    >
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => onOpenCompany(d.companySlug)}
                            className="font-bold text-[#e3120b] hover:underline cursor-pointer"
                          >
                            {d.companyName}
                          </button>
                          <span className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf] text-[10.5px] font-bold">
                            {d.tag}
                          </span>
                          {d.pinned && (
                            <span className="px-1.5 py-0.5 bg-[#121212] text-white text-[10px] font-bold">
                              已置顶
                            </span>
                          )}
                          <span className="text-[#6f6f6f]">
                            {d.authorName} · {d.replies.length} 跟帖 · {d.updatedAt}
                          </span>
                        </div>
                        <p className="font-editorial text-base font-bold text-[#121212]">{d.title}</p>
                        <p className="text-xs text-[#555555] line-clamp-1">{d.content}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => void handleToggleEditorialPick('DISCUSSION', d.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                            d.isEditorialPick
                              ? 'bg-[#8a6d1d] text-white border-[#8a6d1d]'
                              : 'border-[#d4a017] text-[#8a6d1d] hover:bg-[#fdf6dd]'
                          }`}
                        >
                          <Award className="w-3 h-3" />
                          <span>{d.isEditorialPick ? '已精选' : '精选 +40分'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => void handlePatchDiscussion(d.id, { pinned: !d.pinned })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#dcd8cf] hover:border-[#121212] cursor-pointer"
                        >
                          <Pin className="w-3 h-3" />
                          <span>{d.pinned ? '取消置顶' : '置顶'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() =>
                            void handlePatchDiscussion(d.id, {
                              status: d.status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE',
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold border border-[#121212] hover:bg-[#121212] hover:text-white cursor-pointer"
                        >
                          {d.status === 'ACTIVE' ? '屏蔽' : '恢复'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => void handleDeleteDiscussion(d.id)}
                          className="px-2.5 py-1.5 text-xs font-semibold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white cursor-pointer"
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h2 className="font-editorial text-xl font-bold text-[#121212]">
                  供需交流 BBS 主题帖 ({filteredBbs.length})
                </h2>
                <div className="border-t border-[#121212] bg-white divide-y divide-[#dcd8cf]">
                  {filteredBbs.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="px-1.5 py-0.5 bg-[#e3120b] text-white font-bold text-[10.5px]">
                            {b.category}
                          </span>
                          <span className="font-semibold text-[#3f3f3f]">{b.track}</span>
                          <span className="text-[#6f6f6f]">
                            {b.authorName} · {b.replies.length} 回复 · {b.views} 浏览
                          </span>
                        </div>
                        <p className="font-editorial text-base font-bold text-[#121212]">{b.title}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => void handleDeleteBbs(b.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>删除帖子</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* Panel 3: Direct Messages Administration & Official Reply */}
          {subTab === 'dms' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#121212] bg-white min-h-[480px]">
              <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#dcd8cf] bg-[#fcfbf8]">
                <div className="px-4 py-3 border-b border-[#dcd8cf] text-xs font-bold text-[#121212]">
                  全站会员私信会话 ({data.dmThreads.length})
                </div>
                {data.dmThreads.length === 0 ? (
                  <p className="p-5 text-xs text-[#6f6f6f]">暂无私信会话记录。</p>
                ) : (
                  <div className="divide-y divide-[#efede7] max-h-[480px] overflow-y-auto">
                    {data.dmThreads.map((tRow) => {
                      const selected = activeDm?.id === tRow.id;
                      const lastMsg = tRow.messages[tRow.messages.length - 1];
                      return (
                        <button
                          key={tRow.id}
                          type="button"
                          onClick={() => setSelectedDmId(tRow.id)}
                          className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                            selected
                              ? 'bg-white border-l-[3px] border-l-[#e3120b]'
                              : 'hover:bg-[#f7f5f0]'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="font-bold text-[#121212] truncate">
                              {tRow.ownerName} ↔ {tRow.peerName}
                            </span>
                            <span className="font-data text-[10.5px] text-[#6f6f6f] shrink-0">
                              {tRow.updatedAt}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#3f3f3f] truncate mt-1">
                            {tRow.subject}
                          </p>
                          <p className="text-[11px] text-[#6f6f6f] truncate mt-0.5">
                            {lastMsg?.content || '暂无消息'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </aside>

              <section className="lg:col-span-8 flex flex-col justify-between">
                {!activeDm ? (
                  <div className="p-10 text-center text-sm text-[#6f6f6f]">
                    请在左侧选择一条私信会话进行审核或官方回复。
                  </div>
                ) : (
                  <>
                    <div className="px-5 py-4 border-b border-[#dcd8cf] bg-[#f7f5f0] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-editorial text-lg font-bold text-[#121212] truncate">
                          {activeDm.ownerName} ↔ {activeDm.peerName}
                        </p>
                        <p className="text-xs text-[#6f6f6f] truncate mt-0.5">
                          主题：{activeDm.subject}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === activeDm.id}
                        onClick={() => void handleDeleteDm(activeDm.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>删除会话</span>
                      </button>
                    </div>

                    <div className="p-5 space-y-3.5 overflow-y-auto max-h-[340px] flex-1">
                      {activeDm.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className="p-3.5 bg-[#fcfbf8] border border-[#dcd8cf] space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#121212]">{msg.senderName}</span>
                            <span className="font-data text-[#6f6f6f]">{msg.createdAt}</span>
                          </div>
                          <p className="text-sm text-[#222222] leading-relaxed whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={handleAdminReplyDm}
                      className="p-4 border-t border-[#dcd8cf] bg-[#fcfbf8] flex items-center gap-2.5"
                    >
                      <input
                        type="text"
                        required
                        value={dmReply}
                        onChange={(e) => setDmReply(e.target.value)}
                        placeholder="以「Starter Race 研究编辑部（官方回复）」身份介入回复该会员私信..."
                        className="flex-1 px-3.5 py-2 text-sm border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                      />
                      <button
                        type="submit"
                        disabled={busyId === activeDm.id || !dmReply.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>官方回复</span>
                      </button>
                    </form>
                  </>
                )}
              </section>
            </div>
          )}
        </>
      )}

      {/* PANEL 4: Third-Party Service Provider Open API & Approval Governance */}
      {subTab === 'partners' && <AdminPartnersPanel />}
    </div>
  );
};
