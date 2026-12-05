import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Mail,
  MessageSquare,
  Pause,
  PenSquare,
  Pin,
  Play,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import { buildCuratedTickerSignals } from '../lib/annotationHighlight';
import type {
  BbsCategory,
  BbsThread,
  KnowledgeCompanyNode,
  SignalRecord,
} from '../types/starace';

interface ReaderNewsViewProps {
  companies: KnowledgeCompanyNode[];
  recentSignals: SignalRecord[];
  followedSlugs: Set<string>;
  currentUserId: string | null;
  isAdmin: boolean;
  onOpenCompany: (slug: string) => void;
  onStartAdminRag: (query: string, companySlug?: string) => void;
  onMessageAuthor: (peerName: string, peerBadge: string, subject: string) => void;
}

const ESSENCE_GROUPS = [
  {
    cat: '深度研究',
    items: [
      { label: 'AI 编程赛道拆解：Cursor 与企业级代码 Agent 的分层定价战', slug: 'cursor' },
      { label: '大模型商业化第二曲线：Anthropic 从 API 走向企业级评估与安全护城河', slug: 'anthropic' },
      { label: '推理云经济学：Together AI 与 Modal 如何在开源模型时代重塑 GPU 毛利', slug: 'together-ai' },
    ],
  },
  {
    cat: '机会解读',
    items: [
      { label: '语音 AI 商业化提速：ElevenLabs 与实时语音客服 Agent 的中国落地窗口', slug: 'elevenlabs' },
      { label: '现代数据栈整合：Databricks 与 Supabase 揭示的开发者基础设施新入口', slug: 'databricks' },
      { label: '法律与医疗垂直 Agent：Harvey 与 Abridge 的高客单价交付范式', slug: 'harvey' },
    ],
  },
  {
    cat: '赛道观察',
    items: [
      { label: 'Agent 工程栈崛起：LangChain 与 Temporal 如何吃下长程工作流编排预算', slug: 'langchain' },
      { label: '开发部署云演进：Vercel AI Gateway 与云端沙箱成为前端新默认层', slug: 'vercel' },
    ],
  },
];

const BBS_CATEGORIES: Array<'全部' | BbsCategory> = ['全部', '找服务', '找合作', '找投资', '找人才'];

const TRACK_OPTIONS = [
  '芯片与先进半导体',
  '具身智能与机器人',
  'AI4S、生物医药与医疗健康',
  'AI 基础设施与基础模型',
  '开发者工具与 Agent 工程',
  '商业航天、能源与前沿硬科技',
  '安全、合规与金融科技底座',
  '垂直行业 AI 与企业应用',
];

type BbsSubPage = 'board' | 'compose' | 'thread';

export const ReaderNewsView: React.FC<ReaderNewsViewProps> = ({
  companies,
  recentSignals,
  followedSlugs,
  currentUserId,
  isAdmin,
  onOpenCompany,
  onStartAdminRag,
  onMessageAuthor,
}) => {
  const [expandedEssence, setExpandedEssence] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);

  // BBS Sub-Page State ('board' | 'compose' | 'thread')
  const [bbsSubPage, setBbsSubPage] = useState<BbsSubPage>('board');
  const [categoryFilter, setCategoryFilter] = useState<'全部' | BbsCategory>('全部');
  const [bbsSearch, setBbsSearch] = useState('');
  const [bbsSort, setBbsSort] = useState<'latest' | 'replies' | 'views'>('latest');
  const [threads, setThreads] = useState<BbsThread[]>([]);
  const [activeThread, setActiveThread] = useState<BbsThread | null>(null);
  const [bbsLoading, setBbsLoading] = useState(true);
  const [bbsError, setBbsError] = useState<string | null>(null);

  // Compose Sub-Page Form
  const [pubCategory, setPubCategory] = useState<BbsCategory>('找合作');
  const [pubTrack, setPubTrack] = useState(TRACK_OPTIONS[1]);
  const [pubBudget, setPubBudget] = useState('');
  const [pubRelatedSlug, setPubRelatedSlug] = useState('');
  const [pubTitle, setPubTitle] = useState('');
  const [pubContent, setPubContent] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);

  // Reply Form
  const [replyContent, setReplyContent] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const loadThreads = async () => {
    setBbsLoading(true);
    try {
      const resp = await apiFetch('/api/bbs/threads');
      if (resp.ok) {
        const data = await resp.json();
        setThreads((data.threads || []) as BbsThread[]);
      }
    } finally {
      setBbsLoading(false);
    }
  };

  useEffect(() => {
    void loadThreads();
  }, []);

  // Deduplicate, enrich empty summaries, and round-robin interleave across companies
  const companyOneLiners = useMemo(
    () => new Map(companies.map((c) => [c.slug, c.oneLiner])),
    [companies],
  );

  const progressSignals = useMemo(
    () => buildCuratedTickerSignals(recentSignals, followedSlugs, companyOneLiners, 12),
    [recentSignals, followedSlugs, companyOneLiners],
  );

  const tickerSignals = useMemo(() => {
    if (progressSignals.length <= 4) return progressSignals;
    return [...progressSignals, ...progressSignals];
  }, [progressSignals]);

  const filteredThreads = useMemo(() => {
    const q = bbsSearch.trim().toLowerCase();
    const list = threads.filter((t) => {
      if (categoryFilter !== '全部' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q) ||
        t.track.toLowerCase().includes(q) ||
        t.authorName.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (bbsSort === 'replies') return b.replies.length - a.replies.length;
      if (bbsSort === 'views') return b.views - a.views;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [threads, categoryFilter, bbsSearch, bbsSort]);

  const handleDeleteThread = async (threadId: string) => {
    const resp = await apiFetch(`/api/bbs/threads/${encodeURIComponent(threadId)}`, {
      method: 'DELETE',
    });
    if (resp.ok) {
      setThreads((prev) => prev.filter((t) => t.id !== threadId));
      setActiveThread(null);
      setBbsSubPage('board');
    }
  };

  const handleOpenThread = async (threadId: string) => {
    setBbsError(null);
    const local = threads.find((t) => t.id === threadId) || null;
    setActiveThread(local);
    setBbsSubPage('thread');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const resp = await apiFetch(`/api/bbs/threads/${encodeURIComponent(threadId)}`);
    if (resp.ok) {
      const data = await resp.json();
      const fetched = data.thread as BbsThread;
      setActiveThread(fetched);
      setThreads((prev) => prev.map((t) => (t.id === fetched.id ? fetched : t)));
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    setBbsError(null);
    setSubmittingPost(true);
    try {
      const resp = await apiFetch('/api/bbs/threads', {
        method: 'POST',
        body: JSON.stringify({
          category: pubCategory,
          track: pubTrack,
          stageOrBudget: pubBudget.trim() || '面议',
          relatedCompanySlug: pubRelatedSlug || undefined,
          title: pubTitle.trim(),
          content: pubContent.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setBbsError(data.error || '发帖失败，请检查标题和正文长度');
        return;
      }
      const created = data.thread as BbsThread;
      setThreads((prev) => [created, ...prev]);
      setActiveThread(created);
      setPubTitle('');
      setPubContent('');
      setPubBudget('');
      setPubRelatedSlug('');
      setBbsSubPage('thread');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyContent.trim()) return;
    setBbsError(null);
    setSubmittingReply(true);
    try {
      const resp = await apiFetch(
        `/api/bbs/threads/${encodeURIComponent(activeThread.id)}/replies`,
        {
          method: 'POST',
          body: JSON.stringify({ content: replyContent.trim() }),
        },
      );
      const data = await resp.json();
      if (!resp.ok) {
        setBbsError(data.error || '回复失败');
        return;
      }
      const updated = data.thread as BbsThread;
      setActiveThread(updated);
      setThreads((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setReplyContent('');
    } finally {
      setSubmittingReply(false);
    }
  };

  // ---- Sub-Page 2: Dedicated BBS Compose Page ----
  if (bbsSubPage === 'compose') {
    return (
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-6">
        <button
          type="button"
          onClick={() => {
            setBbsError(null);
            setBbsSubPage('board');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3f3f3f] hover:text-[#e3120b] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回供需 BBS 版块</span>
        </button>

        <div>
          <hr className="rule-red" />
          <h1 className="font-editorial text-[32px] sm:text-[38px] font-bold leading-tight text-[#121212]">
            发布供需新帖
          </h1>
          <p className="text-sm text-[#6f6f6f] mt-1">
            清晰说明合作目标、赛道方向与预期阶段，便于认证会员在帖子内跟帖或通过私信直接对接。
          </p>
        </div>

        {bbsError && (
          <div role="alert" className="p-3.5 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]">
            {bbsError}
          </div>
        )}

        <form
          onSubmit={handleCreateThread}
          className="border border-[#121212] bg-white p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
              <span>所属供需版块</span>
              <select
                value={pubCategory}
                onChange={(e) => setPubCategory(e.target.value as BbsCategory)}
                className="w-full px-3 py-2.5 text-sm font-normal border border-[#121212] bg-white"
              >
                <option value="找服务">找服务（技术外包 / 方案交付）</option>
                <option value="找合作">找合作（渠道联运 / 生态共建）</option>
                <option value="找投资">找投资（融资路演 / 机构对接）</option>
                <option value="找人才">找人才（核心研发 / 商业化招聘）</option>
              </select>
            </label>

            <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
              <span>所属宏观赛道</span>
              <select
                value={pubTrack}
                onChange={(e) => setPubTrack(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-normal border border-[#121212] bg-white"
              >
                {TRACK_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
              <span>预算 / 阶段 / 薪酬范围</span>
              <input
                type="text"
                value={pubBudget}
                onChange={(e) => setPubBudget(e.target.value)}
                placeholder="例如：预算 ¥50万-100万 / Pre-A / 年薪 ¥80万+"
                className="w-full px-3 py-2.5 text-sm font-normal border border-[#121212] bg-white"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
              <span>关联对标公司（选填，点击可直达拆解）</span>
              <select
                value={pubRelatedSlug}
                onChange={(e) => setPubRelatedSlug(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-normal border border-[#121212] bg-white"
              >
                <option value="">不关联特定公司</option>
                {companies.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name} ({c.subSector})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
            <span>帖子标题（4-120 字）</span>
            <input
              type="text"
              required
              minLength={4}
              maxLength={120}
              value={pubTitle}
              onChange={(e) => setPubTitle(e.target.value)}
              placeholder="例如：【华东工业 AI】寻找具备私有化部署经验的代码 Agent 合作团队"
              className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
            <span>详细说明（至少 10 字）</span>
            <textarea
              required
              minLength={10}
              rows={7}
              value={pubContent}
              onChange={(e) => setPubContent(e.target.value)}
              placeholder="请详细阐述业务场景、当前进展、核心诉求及期望对接方的资质或案例..."
              className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b] leading-relaxed"
            />
          </label>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#dcd8cf]">
            <p className="text-xs text-[#6f6f6f]">发布后将在供需 BBS 置顶呈现并向全部正式会员可见。</p>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setBbsSubPage('board')}
                className="px-4 py-2 text-xs font-semibold border border-[#dcd8cf] hover:border-[#121212] cursor-pointer"
              >
                取消返回
              </button>
              <button
                type="submit"
                disabled={submittingPost}
                className="px-6 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-60 cursor-pointer"
              >
                {submittingPost ? '正在发布...' : '确认发帖'}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ---- Sub-Page 3: Dedicated BBS Thread Detail & Floor Replies Page ----
  if (bbsSubPage === 'thread' && activeThread) {
    const linkedCompany = activeThread.relatedCompanySlug
      ? companies.find((c) => c.slug === activeThread.relatedCompanySlug)
      : null;

    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setBbsError(null);
              setBbsSubPage('board');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3f3f3f] hover:text-[#e3120b] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回供需 BBS 列表</span>
          </button>

          <div className="flex items-center gap-2">
            {currentUserId !== activeThread.authorId ? (
              <button
                type="button"
                onClick={() =>
                  onMessageAuthor(
                    activeThread.authorName,
                    activeThread.authorBadge,
                    `回复供需贴：${activeThread.title}`,
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-[#131327] text-white hover:bg-[#e3120b] transition-colors cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>私信联系发帖人</span>
              </button>
            ) : (
              <span className="px-2.5 py-1 text-[11px] font-bold bg-[#f7f5f0] border border-[#dcd8cf] text-[#3f3f3f]">
                我发布的供需帖
              </span>
            )}
            {(isAdmin || currentUserId === activeThread.authorId) && (
              <button
                type="button"
                onClick={() => void handleDeleteThread(activeThread.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#e3120b] text-[#e3120b] hover:bg-[#e3120b] hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>删除此帖</span>
              </button>
            )}
          </div>
        </div>

        {/* Main OP Post */}
        <article className="border border-[#121212] bg-white">
          <header className="px-6 py-5 bg-[#f7f5f0] border-b border-[#dcd8cf] space-y-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="px-2 py-0.5 font-bold bg-[#e3120b] text-white">
                {activeThread.category}
              </span>
              <span className="font-semibold text-[#3f3f3f]">{activeThread.track}</span>
              <span className="text-[#dcd8cf]">·</span>
              <span className="font-data font-semibold text-[#8a6d1d]">
                {activeThread.stageOrBudget}
              </span>
              <span className="ml-auto font-data text-[#6f6f6f] inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  {activeThread.views}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5" />
                  {activeThread.replies.length}
                </span>
              </span>
            </div>

            <h1 className="font-editorial text-[26px] sm:text-[32px] font-bold leading-snug text-[#121212]">
              {activeThread.title}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6f6f6f] pt-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#121212]">{activeThread.authorName}</span>
                <span className="px-1.5 py-0.5 bg-[#121212] text-white text-[10px] font-bold">
                  {activeThread.authorBadge}
                </span>
                <span className="font-data">楼主 · 发布于 {activeThread.createdAt}</span>
              </div>
            </div>
          </header>

          <div className="px-6 py-6 space-y-5">
            <p className="text-[15.5px] leading-[1.85] text-[#1f1f1f] whitespace-pre-wrap">
              {activeThread.content}
            </p>

            {linkedCompany && (
              <div
                data-testid="thread-linked-company-card"
                className="p-4 bg-[#fcfbf8] border border-[#dcd8cf] border-l-4 border-l-[#0f6e6a] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0f6e6a]">
                      本帖关联对标公司实时档案
                    </p>
                    <span className="font-data text-[11px] font-bold text-[#e3120b]">
                      评分 {linkedCompany.avgScore ?? 75}
                    </span>
                    <span className="font-data text-[11px] text-[#555]">
                      {linkedCompany.fundingRound} · {linkedCompany.claimCount} 论断 · {linkedCompany.signalCount} 信号
                    </span>
                  </div>
                  <p className="font-editorial text-lg font-bold text-[#121212]">
                    {linkedCompany.name}{' '}
                    <span className="text-xs font-sans font-normal text-[#6f6f6f]">
                      · {linkedCompany.subSector}
                    </span>
                  </p>
                  <p className="text-xs text-[#3f3f3f] line-clamp-1">
                    {linkedCompany.oneLiner}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCompany(linkedCompany.slug)}
                  className="px-3.5 py-1.5 text-xs font-bold border border-[#121212] hover:border-[#e3120b] hover:text-[#e3120b] shrink-0 cursor-pointer"
                >
                  查阅拆解详情 →
                </button>
              </div>
            )}
          </div>
        </article>

        {/* Floor Replies */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between border-b-2 border-[#121212] pb-2">
            <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
              全部跟帖讨论 ({activeThread.replies.length})
            </h2>
            <span className="font-data text-xs text-[#6f6f6f]">按楼层时间排序</span>
          </div>

          {activeThread.replies.length === 0 ? (
            <div className="border border-dashed border-[#dcd8cf] py-8 text-center text-sm text-[#6f6f6f]">
              暂无会员跟帖，欢迎在下方发表您的对接方案或专业意见。
            </div>
          ) : (
            <div className="divide-y divide-[#dcd8cf] border-b border-[#dcd8cf]">
              {activeThread.replies.map((rep, idx) => (
                <div key={rep.id} className="py-4 px-2 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-data font-bold text-[#e3120b]">#{idx + 1}</span>
                      <span className="font-bold text-[#121212]">{rep.authorName}</span>
                      <span className="px-1.5 py-0.5 bg-[#f1efe9] border border-[#dcd8cf] text-[10px] font-semibold text-[#3f3f3f]">
                        {rep.authorBadge}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-data text-[#6f6f6f]">{rep.createdAt}</span>
                      {currentUserId !== rep.authorId && (
                        <button
                          type="button"
                          onClick={() =>
                            onMessageAuthor(
                              rep.authorName,
                              rep.authorBadge,
                              `关于跟帖：${activeThread.title}`,
                            )
                          }
                          className="text-[#0f6e6a] font-semibold hover:underline cursor-pointer"
                        >
                          私信
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[14.5px] text-[#222222] leading-relaxed pl-7">
                    {rep.content}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Reply Composer */}
          {bbsError && (
            <div role="alert" className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]">
              {bbsError}
            </div>
          )}

          <form
            onSubmit={handleSubmitReply}
            className="p-5 bg-[#f7f5f0] border border-[#dcd8cf] space-y-3"
          >
            <label className="block text-xs font-bold text-[#121212]">
              发表跟帖回复
              <textarea
                required
                minLength={2}
                rows={3}
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="留下您的合作意向、案例亮点或行业追问..."
                className="mt-2 w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
              />
            </label>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingReply || !replyContent.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submittingReply ? '提交中...' : '发布回复'}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  // ---- Sub-Page 1: Default News + Vertical Ticker + BBS Forum Board ----
  const visibleGroups = expandedEssence ? ESSENCE_GROUPS : ESSENCE_GROUPS.slice(0, 2);

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-14 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <hr className="rule-red" />
          <h1 className="font-editorial text-[34px] sm:text-[42px] font-bold leading-tight text-[#121212]">
            资讯与供需社区
          </h1>
        </div>
        <p className="text-[14px] text-[#6f6f6f]">
          编辑部研究精华与关注企业滚动快讯在上 · 会员供需 BBS 社区在下
        </p>
      </div>

      {/* Top 2-Column News Grid: Essence + Smooth Auto-Scrolling Followed Progress */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 精华 */}
        <div className="lg:col-span-7 bg-[#f7f5f0] border border-[#dcd8cf] border-t-[3px] border-t-[#121212] p-5 sm:p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#dcd8cf] pb-2.5">
              <h2 className="font-editorial text-[22px] font-bold text-[#121212]">精华</h2>
              <span className="text-xs text-[#6f6f6f]">来自 90 篇证据拆解与 RAG 研究提炼</span>
            </div>

            <div className="space-y-4">
              {visibleGroups.map((grp) => (
                <div key={grp.cat} className="space-y-2">
                  <span className="inline-block px-2 py-0.5 text-[11px] font-bold bg-[#121212] text-white tracking-wider">
                    {grp.cat}
                  </span>
                  <ul className="space-y-2">
                    {grp.items.map((item) => {
                      const exists = companies.some((c) => c.slug === item.slug);
                      return (
                        <li
                          key={item.label}
                          className="flex items-baseline justify-between gap-3 text-[14.5px] leading-relaxed"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              exists ? onOpenCompany(item.slug) : onStartAdminRag(item.label)
                            }
                            className="text-left text-[#121212] hover:text-[#e3120b] font-medium cursor-pointer"
                          >
                            · {item.label}
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() =>
                                onStartAdminRag(item.label, exists ? item.slug : undefined)
                              }
                              className="text-[11.5px] font-semibold text-[#0f6e6a] hover:underline shrink-0 cursor-pointer"
                            >
                              RAG 追问
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[#dcd8cf] flex items-center justify-between">
            <button
              type="button"
              aria-expanded={expandedEssence}
              onClick={() => setExpandedEssence((v) => !v)}
              className="text-sm font-bold text-[#e3120b] hover:underline cursor-pointer"
            >
              {expandedEssence ? '收起部分精华 ↑' : '展开全部精华专题 ↓'}
            </button>
            <span className="text-xs font-data text-[#6f6f6f]">句句有据</span>
          </div>
        </div>

        {/* Right: 我关注的企业 · 新进展 (Continuous Vertical Auto-Scroll Ticker) */}
        <div className="lg:col-span-5 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#e3120b] p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-[#dcd8cf] pb-2.5 mb-2">
            <div>
              <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                我关注的企业 · 新进展
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setTickerPaused((p) => !p)}
              aria-label={tickerPaused ? '恢复进展滚动' : '暂停进展滚动'}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border border-[#dcd8cf] hover:border-[#121212] text-[#3f3f3f] shrink-0 cursor-pointer"
            >
              {tickerPaused ? (
                <>
                  <Play className="w-3 h-3" />
                  <span>继续</span>
                </>
              ) : (
                <>
                  <Pause className="w-3 h-3" />
                  <span>暂停</span>
                </>
              )}
            </button>
          </div>

          <div className={`prog-viewport ${tickerPaused ? 'is-paused' : ''}`}>
            <div className="prog-track">
              {tickerSignals.map((sig, idx) => (
                <button
                  key={`${sig.id}-${idx}`}
                  type="button"
                  onClick={() => onOpenCompany(sig.companySlug)}
                  className="w-full text-left py-2.5 px-1.5 border-b border-[#efede7] hover:bg-[#f7f5f0] transition-colors cursor-pointer"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-editorial font-bold text-[15px] text-[#121212]">
                      {sig.companyName}
                    </span>
                    <span className="font-data text-[10.5px] font-semibold text-[#e3120b] shrink-0">
                      {sig.signalType}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#3f3f3f] line-clamp-2 mt-0.5 leading-snug">
                    {sig.summary}
                  </p>
                  <p className="text-[11px] font-data text-[#6f6f6f] mt-1">
                    {sig.detectedAt.slice(0, 10)} · {sig.sourceClass}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <hr className="border-t border-[#dcd8cf]" />

      {/* Bottom: Economist Editorial BBS Forum (供需发帖区) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-data text-xs font-bold uppercase tracking-wider text-[#e3120b]">
              Starter Race Member Exchange · BBS
            </p>
            <h2 className="font-editorial text-[28px] font-bold text-[#121212] mt-0.5">
              供需交流社区
            </h2>
            <p className="text-sm text-[#6f6f6f] mt-0.5">
              围绕已拆解赛道发布找服务、找合作、找投资与找人才帖子，支持楼层讨论与会员私信直连
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setBbsError(null);
              setBbsSubPage('compose');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] rounded-[2px] shrink-0 cursor-pointer"
          >
            <PenSquare className="w-4 h-4" />
            <span>发帖发布供需</span>
          </button>
        </div>

        {/* Clean Editorial Category Tabs */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b border-[#121212]"
          role="tablist"
          aria-label="供需 BBS 版块筛选"
        >
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {BBS_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              const count =
                cat === '全部'
                  ? threads.length
                  : threads.filter((t) => t.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`relative px-4 py-2.5 text-sm whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'font-bold text-[#121212]'
                      : 'font-medium text-[#6f6f6f] hover:text-[#121212]'
                  }`}
                >
                  {cat}
                  <span className="ml-1.5 font-data text-xs text-[#6f6f6f]">({count})</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[3px] bg-[#e3120b]"
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 pb-2">
            <label className="relative">
              <Search className="w-3.5 h-3.5 text-[#6f6f6f] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={bbsSearch}
                onChange={(e) => setBbsSearch(e.target.value)}
                placeholder="搜索供需标题、赛道..."
                className="pl-8 pr-2.5 py-1 text-xs border border-[#dcd8cf] bg-white w-44 sm:w-52"
              />
            </label>
            <select
              aria-label="BBS 帖子排序"
              value={bbsSort}
              onChange={(e) => setBbsSort(e.target.value as 'latest' | 'replies' | 'views')}
              className="px-2 py-1 text-xs border border-[#dcd8cf] bg-white text-[#3f3f3f]"
            >
              <option value="latest">最新动态</option>
              <option value="replies">最多回复</option>
              <option value="views">最多浏览</option>
            </select>
            <span className="text-xs font-data text-[#6f6f6f]">
              共 {filteredThreads.length} 篇
            </span>
          </div>
        </div>

        {/* BBS Table List */}
        <div className="border-b border-[#121212] bg-white">
          <div className="hidden md:grid grid-cols-[84px_minmax(300px,2.6fr)_160px_130px_90px] gap-4 px-4 py-2.5 bg-[#f7f5f0] border-b border-[#dcd8cf] text-xs font-bold text-[#6f6f6f]">
            <div>版块</div>
            <div>主题与赛道方向</div>
            <div>发帖会员</div>
            <div>预算 / 阶段</div>
            <div className="text-right">回复 / 浏览</div>
          </div>

          {bbsLoading ? (
            <div className="py-10 text-center text-sm text-[#6f6f6f]">正在加载供需帖子...</div>
          ) : filteredThreads.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6f6f6f]">
              该版块暂无帖子，点击右上角「发帖发布供需」成为首位发帖人。
            </div>
          ) : (
            <div className="divide-y divide-[#efede7]">
              {filteredThreads.map((t) => (
                <div
                  key={t.id}
                  className="grid grid-cols-1 md:grid-cols-[84px_minmax(300px,2.6fr)_160px_130px_90px] gap-2.5 md:gap-4 items-center px-4 py-4 hover:bg-[#fcfbf8] transition-colors"
                >
                  {/* Category Tag */}
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 text-[11px] font-bold border ${
                        t.category === '找投资'
                          ? 'text-[#e3120b] border-[#e3120b] bg-[#fdeceb]/50'
                          : t.category === '找服务'
                            ? 'text-[#0f6e6a] border-[#0f6e6a] bg-[#ebf5f4]/60'
                            : t.category === '找合作'
                              ? 'text-[#175e9e] border-[#175e9e] bg-[#eef5fc]'
                              : 'text-[#6b3fa0] border-[#6b3fa0] bg-[#f4eefb]'
                      }`}
                    >
                      {t.category}
                    </span>
                  </div>

                  {/* Title & Track + Linked Company Live Fact Strip */}
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => void handleOpenThread(t.id)}
                      className="text-left group cursor-pointer"
                    >
                      <div className="flex items-baseline gap-1.5">
                        {t.pinned && (
                          <Pin className="w-3.5 h-3.5 text-[#e3120b] shrink-0 translate-y-0.5" />
                        )}
                        <h3 className="font-editorial text-[17.5px] font-bold text-[#121212] group-hover:text-[#e3120b] leading-snug">
                          {t.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#6f6f6f] mt-1 line-clamp-1">
                        赛道：{t.track} · {t.content}
                      </p>
                    </button>
                    {(() => {
                      const linked = t.relatedCompanySlug
                        ? companies.find((c) => c.slug === t.relatedCompanySlug)
                        : null;
                      if (!linked) return null;
                      return (
                        <button
                          type="button"
                          data-testid={`bbs-linked-company-${linked.slug}`}
                          onClick={() => onOpenCompany(linked.slug)}
                          className="mt-1.5 inline-flex items-center gap-2 px-2 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf] hover:border-[#0f6e6a] text-[11px] font-data text-[#222] transition-colors cursor-pointer"
                        >
                          <span className="font-bold text-[#0f6e6a]">关联标的：{linked.name}</span>
                          <span className="text-[#666]">{linked.fundingRound}</span>
                          <span className="font-bold text-[#e3120b]">
                            {linked.avgScore ?? 75}分
                          </span>
                          <span className="text-[#666]">{linked.claimCount} 论断 →</span>
                        </button>
                      );
                    })()}
                  </div>

                  {/* Author */}
                  <div className="text-xs">
                    <p className="font-semibold text-[#121212] truncate">{t.authorName}</p>
                    <p className="font-data text-[11px] text-[#6f6f6f] mt-0.5">{t.updatedAt}</p>
                  </div>

                  {/* Stage / Budget */}
                  <div className="text-xs font-data font-semibold text-[#8a6d1d] truncate">
                    {t.stageOrBudget}
                  </div>

                  {/* Replies / Views */}
                  <div className="md:text-right font-data text-xs text-[#3f3f3f]">
                    <span className="font-bold text-[#121212]">{t.replies.length}</span>
                    <span className="text-[#999999] mx-1">/</span>
                    <span className="text-[#6f6f6f]">{t.views}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
