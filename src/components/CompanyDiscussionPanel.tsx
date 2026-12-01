import React, { useMemo, useState } from 'react';
import {
  Award,
  Highlighter,
  Mail,
  MessageSquare,
  PenSquare,
  Pin,
  Send,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import type { CompanyDiscussionTopic, DiscussionTag } from '../types/starace';

interface CompanyDiscussionPanelProps {
  companySlug: string;
  companyName: string;
  topics: CompanyDiscussionTopic[];
  currentUserId: string | null;
  isAdmin: boolean;
  onTopicsChange: (next: CompanyDiscussionTopic[]) => void;
  onMessageAuthor: (peerName: string, peerBadge: string, subject: string) => void;
}

const DISCUSSION_TAGS: Array<'全部' | DiscussionTag> = [
  '全部',
  '商业模式',
  '定价策略',
  '中国复刻',
  '竞品对比',
  '风险质疑',
];

export const CompanyDiscussionPanel: React.FC<CompanyDiscussionPanelProps> = ({
  companySlug,
  companyName,
  topics,
  currentUserId,
  isAdmin,
  onTopicsChange,
  onMessageAuthor,
}) => {
  const [tagFilter, setTagFilter] = useState<'全部' | DiscussionTag>('全部');
  const [composerOpen, setComposerOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(topics[0]?.id ?? null);

  // New topic state
  const [tag, setTag] = useState<DiscussionTag>('商业模式');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Per-topic reply draft
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  const visibleTopics = useMemo(
    () => (tagFilter === '全部' ? topics : topics.filter((t) => t.tag === tagFilter)),
    [topics, tagFilter],
  );

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const resp = await apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/discussions`, {
        method: 'POST',
        body: JSON.stringify({ tag, title: title.trim(), content: content.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '发布话题失败');
        return;
      }
      const created = data.topic as CompanyDiscussionTopic;
      onTopicsChange([created, ...topics]);
      setTitle('');
      setContent('');
      setComposerOpen(false);
      setExpandedId(created.id);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: React.FormEvent, topicId: string) => {
    e.preventDefault();
    const draft = (replyDrafts[topicId] || '').trim();
    if (!draft) return;
    setReplyingId(topicId);
    setErrorMsg(null);
    try {
      const resp = await apiFetch(`/api/discussions/${encodeURIComponent(topicId)}/replies`, {
        method: 'POST',
        body: JSON.stringify({ content: draft }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '发表跟帖失败');
        return;
      }
      const updated = data.topic as CompanyDiscussionTopic;
      onTopicsChange(topics.map((t) => (t.id === updated.id ? updated : t)));
      setReplyDrafts((prev) => ({ ...prev, [topicId]: '' }));
    } finally {
      setReplyingId(null);
    }
  };

  const handleUpvoteTopic = async (topicId: string) => {
    setErrorMsg(null);
    const resp = await apiFetch(`/api/discussions/${encodeURIComponent(topicId)}/upvote`, {
      method: 'POST',
    });
    const data = await resp.json();
    if (!resp.ok) {
      setErrorMsg(data.error || '点赞失败');
      return;
    }
    const updated = data.topic as CompanyDiscussionTopic;
    onTopicsChange(topics.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleDeleteTopic = async (topicId: string) => {
    const resp = await apiFetch(`/api/discussions/${encodeURIComponent(topicId)}`, {
      method: 'DELETE',
    });
    if (resp.ok) {
      onTopicsChange(topics.filter((t) => t.id !== topicId));
      if (expandedId === topicId) setExpandedId(null);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#dcd8cf]">
        <div>
          <p className="font-data text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
            Member Discussion · {companyName}
          </p>
          <h2 className="font-editorial text-[22px] font-bold text-[#121212] mt-0.5">
            {companyName} 会员话题讨论区 ({topics.length})
          </h2>
          <p className="text-xs text-[#6f6f6f] mt-1">
            围绕该公司的商业模式、定价护城河、中国复刻路径与风险假设发起深度讨论，支持楼层跟帖与私信建联。
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setComposerOpen((v) => !v);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] transition-colors shrink-0 cursor-pointer"
        >
          <PenSquare className="w-3.5 h-3.5" />
          <span>{composerOpen ? '收起发帖框' : '发起新话题讨论'}</span>
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]">
          {errorMsg}
        </div>
      )}

      {/* New Topic Composer */}
      {composerOpen && (
        <form
          onSubmit={handleCreateTopic}
          className="p-5 bg-[#f7f5f0] border border-[#121212] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-editorial text-lg font-bold text-[#121212]">
              围绕 {companyName} 发起新讨论话题
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {(DISCUSSION_TAGS.slice(1) as DiscussionTag[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTag(item)}
                  className={`px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
                    tag === item
                      ? 'bg-[#121212] text-white border-[#121212]'
                      : 'bg-white text-[#3f3f3f] border-[#dcd8cf] hover:border-[#121212]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1 text-xs font-bold text-[#121212]">
            <span>话题标题（4-120 字）</span>
            <input
              type="text"
              required
              minLength={4}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`例如：${companyName} 的企业级定价在国内市场是否具备可复制性？`}
              className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
            />
          </label>

          <label className="block space-y-1 text-xs font-bold text-[#121212]">
            <span>观点与背景阐述（至少 8 字）</span>
            <textarea
              required
              minLength={8}
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="结合证据论断、一线客户访谈或竞品实战经验抛出你的核心观点或问题..."
              className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
            />
          </label>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="px-4 py-1.5 text-xs font-semibold border border-[#dcd8cf] bg-white hover:border-[#121212] cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-1.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? '正在发布...' : '发布话题'}
            </button>
          </div>
        </form>
      )}

      {/* Tag Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {DISCUSSION_TAGS.map((t) => {
          const active = tagFilter === t;
          const cnt = t === '全部' ? topics.length : topics.filter((x) => x.tag === t).length;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTagFilter(t)}
              className={`px-3 py-1 text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#121212] text-white border-[#121212]'
                  : 'bg-white text-[#555555] border-[#dcd8cf] hover:border-[#121212]'
              }`}
            >
              {t} ({cnt})
            </button>
          );
        })}
      </div>

      {/* Topic List */}
      {visibleTopics.length === 0 ? (
        <div className="border border-dashed border-[#dcd8cf] py-12 text-center space-y-2">
          <p className="text-sm text-[#6f6f6f]">
            {companyName} 该标签下暂无讨论话题。
          </p>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="text-xs font-bold text-[#e3120b] hover:underline cursor-pointer"
          >
            ＋ 成为第一位发起人
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleTopics.map((topic) => {
            const expanded = expandedId === topic.id;
            const isOwn = currentUserId !== null && topic.authorId === currentUserId;
            const canDelete = isAdmin || isOwn;
            const likedIds = topic.likedByUserIds ?? [];
            const hasLiked = currentUserId !== null && likedIds.includes(currentUserId);

            return (
              <article
                key={topic.id}
                className="border border-[#dcd8cf] border-t-[2px] border-t-[#121212] bg-white"
              >
                <div className="p-4 sm:p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      {topic.pinned && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#e3120b] text-white text-[10px] font-bold">
                          <Pin className="w-2.5 h-2.5" />
                          置顶
                        </span>
                      )}
                      {topic.isEditorialPick && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017] text-[10px] font-bold">
                          <Award className="w-2.5 h-2.5" />
                          编辑部精选
                        </span>
                      )}
                      <span className="px-2 py-0.5 font-bold bg-[#f7f5f0] border border-[#dcd8cf] text-[#121212]">
                        {topic.tag}
                      </span>
                      {topic.quotedText && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#fff3b0] text-[#7a5200] border border-[#d4a017] text-[10px] font-bold">
                          <Highlighter className="w-2.5 h-2.5" />
                          划词批注同步
                        </span>
                      )}
                      <span className="font-bold text-[#121212]">{topic.authorName}</span>
                      <span className="px-1.5 py-0.5 bg-[#121212] text-white text-[10px] font-bold">
                        {topic.authorBadge}
                      </span>
                      <span className="font-data text-[#6f6f6f]">{topic.createdAt}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={isOwn || hasLiked}
                        onClick={() => void handleUpvoteTopic(topic.id)}
                        title={
                          isOwn
                            ? '不能给自己发起的话题点赞'
                            : hasLiked
                              ? '已赞过该话题'
                              : '赞同观点（作者获 +5 积分）'
                        }
                        className={`inline-flex items-center gap-1 font-data font-semibold ${
                          hasLiked
                            ? 'text-[#e3120b] cursor-default'
                            : isOwn
                              ? 'text-[#999999] cursor-default'
                              : 'text-[#3f3f3f] hover:text-[#e3120b] cursor-pointer'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>赞 {likedIds.length}</span>
                      </button>
                      {!isOwn && (
                        <button
                          type="button"
                          onClick={() =>
                            onMessageAuthor(
                              topic.authorName,
                              topic.authorBadge,
                              `关于 ${companyName} 讨论：${topic.title}`,
                            )
                          }
                          className="inline-flex items-center gap-1 font-semibold text-[#0f6e6a] hover:underline cursor-pointer"
                        >
                          <Mail className="w-3 h-3" />
                          <span>私信</span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteTopic(topic.id)}
                          className="inline-flex items-center gap-1 text-[#777777] hover:text-[#e3120b] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>删除</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : topic.id)}
                    className="block w-full text-left group cursor-pointer"
                  >
                    <h3 className="font-editorial text-[19px] font-bold text-[#121212] group-hover:text-[#e3120b] leading-snug">
                      {topic.title}
                    </h3>
                    {topic.quotedText && (
                      <blockquote className="mt-2 px-3 py-2 bg-[#fffdf0] border-l-[3px] border-l-[#d4a017] text-[12.5px] text-[#5c4800]">
                        <span className="font-data text-[10px] font-bold uppercase tracking-wider text-[#8a6d1d] block mb-0.5">
                          原文划词摘录{topic.anchorLabel ? ` · ${topic.anchorLabel}` : ''}
                        </span>
                        “{topic.quotedText}”
                      </blockquote>
                    )}
                    <p
                      className={`text-[14px] text-[#333333] leading-relaxed mt-1.5 whitespace-pre-wrap ${
                        expanded ? '' : 'line-clamp-2'
                      }`}
                    >
                      {topic.content}
                    </p>
                  </button>

                  <div className="pt-2 flex items-center justify-between text-xs text-[#6f6f6f]">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : topic.id)}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>
                        {expanded
                          ? `收起跟帖 (${topic.replies.length})`
                          : `查看 / 参与讨论 (${topic.replies.length} 条跟帖)`}
                      </span>
                    </button>
                    <span className="font-data">最后活跃：{topic.updatedAt}</span>
                  </div>
                </div>

                {expanded && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 bg-[#fcfbf8] border-t border-[#efede7] space-y-4">
                    {topic.replies.length === 0 ? (
                      <p className="text-xs text-[#6f6f6f]">暂无跟帖，欢迎发表你的分析判断。</p>
                    ) : (
                      <div className="divide-y divide-[#e6e2d9]">
                        {topic.replies.map((rep, idx) => {
                          const isOwnRep = currentUserId !== null && rep.authorId === currentUserId;
                          return (
                            <div key={rep.id} className="py-3 space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="font-data font-bold text-[#e3120b]">
                                    #{idx + 1}
                                  </span>
                                  <span className="font-bold text-[#121212]">{rep.authorName}</span>
                                  <span className="px-1.5 py-0.5 bg-[#f1efe9] text-[10px] font-semibold text-[#3f3f3f]">
                                    {rep.authorBadge}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="font-data text-[#6f6f6f]">{rep.createdAt}</span>
                                  {!isOwnRep && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onMessageAuthor(
                                          rep.authorName,
                                          rep.authorBadge,
                                          `关于 ${companyName} 讨论跟帖：${topic.title}`,
                                        )
                                      }
                                      className="text-[#0f6e6a] font-semibold hover:underline cursor-pointer"
                                    >
                                      私信
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="text-[13.5px] text-[#222222] leading-relaxed pl-6">
                                {rep.content}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Reply form */}
                    <form
                      onSubmit={(e) => void handleReply(e, topic.id)}
                      className="flex gap-2 items-start"
                    >
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={replyDrafts[topic.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [topic.id]: e.target.value }))
                        }
                        placeholder="写下你的判断、质疑或一线案例补充..."
                        className="flex-1 px-3 py-2 text-xs border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                      />
                      <button
                        type="submit"
                        disabled={replyingId === topic.id || !(replyDrafts[topic.id] || '').trim()}
                        className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold bg-[#121212] text-white hover:bg-[#e3120b] disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>回复</span>
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
