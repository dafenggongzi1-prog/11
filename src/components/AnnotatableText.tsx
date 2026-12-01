import React, { useState } from 'react';
import { Award, Bookmark, Mail, MessageSquarePlus, Send, Tag, ThumbsUp, Trash2, X } from 'lucide-react';
import { segmentTextWithAnnotations } from '../lib/annotationHighlight';
import { formatNumericBadge } from '../lib/companyDisplay';
import type { CompanyAnnotation } from '../types/starace';

interface AnnotatableTextProps {
  text: string;
  anchorId: string;
  anchorLabel: string;
  annotations: CompanyAnnotation[];
  onHoverTag: (items: CompanyAnnotation[], rect: DOMRect) => void;
  onLeaveTag: () => void;
}

/**
 * Renders plain text with safe React-segmented e-book highlights for matching annotations.
 * Hovering over a highlighted phrase or its inline tag automatically pops up the annotation card.
 */
export const AnnotatableText: React.FC<AnnotatableTextProps> = ({
  text,
  anchorId,
  anchorLabel,
  annotations,
  onHoverTag,
  onLeaveTag,
}) => {
  const anchorAnnotations = annotations.filter((a) => a.anchorId === anchorId);
  const segments = segmentTextWithAnnotations(text, anchorAnnotations);

  return (
    <span data-anchor-id={anchorId} data-anchor-label={anchorLabel}>
      {segments.map((seg, idx) => {
        if (!seg.annotation) {
          return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
        }
        const ann = seg.annotation;
        const matched = anchorAnnotations.filter(
          (a) => a.quoteText.trim() === ann.quoteText.trim(),
        );
        return (
          <mark
            key={`${ann.id}-${idx}`}
            tabIndex={0}
            onMouseEnter={(e) => onHoverTag(matched, e.currentTarget.getBoundingClientRect())}
            onFocus={(e) => onHoverTag(matched, e.currentTarget.getBoundingClientRect())}
            onMouseLeave={onLeaveTag}
            className="bg-[#fff3b0] text-[#121212] border-b-2 border-[#d48b00] px-0.5 rounded-[1px] cursor-help transition-colors hover:bg-[#ffe885]"
          >
            {seg.text}
            <sup
              aria-label={`${matched.length} 条标记或评论`}
              className="ml-0.5 inline-flex items-center justify-center px-1 py-0 text-[10px] font-data font-bold bg-[#e3120b] text-white rounded-full leading-[14px] min-w-[15px] select-none align-super"
            >
              {formatNumericBadge(matched.length)}
            </sup>
          </mark>
        );
      })}
    </span>
  );
};

interface BlockAnnotationTagProps {
  anchorId: string;
  anchorLabel: string;
  defaultQuote: string;
  annotations: CompanyAnnotation[];
  onHoverTag: (items: CompanyAnnotation[], rect: DOMRect) => void;
  onLeaveTag: () => void;
  onStartAnnotate: (anchorId: string, anchorLabel: string, quoteText: string) => void;
}

/**
 * Margin / header Tag badge for any readable block (BM-DNA card, teardown section, claim, comparable).
 * Hovering the tag automatically displays existing annotations; clicking + adds a new annotation.
 */
export const BlockAnnotationTag: React.FC<BlockAnnotationTagProps> = ({
  anchorId,
  anchorLabel,
  defaultQuote,
  annotations,
  onHoverTag,
  onLeaveTag,
  onStartAnnotate,
}) => {
  const matched = annotations.filter((a) => a.anchorId === anchorId);

  return (
    <span className="inline-flex items-center gap-1 shrink-0 select-none">
      {matched.length > 0 && (
        <button
          type="button"
          onMouseEnter={(e) => onHoverTag(matched, e.currentTarget.getBoundingClientRect())}
          onFocus={(e) => onHoverTag(matched, e.currentTarget.getBoundingClientRect())}
          onMouseLeave={onLeaveTag}
          onClick={(e) => onHoverTag(matched, e.currentTarget.getBoundingClientRect())}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-data font-bold bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017] hover:bg-[#e3120b] hover:text-white hover:border-[#e3120b] transition-colors cursor-pointer"
          title="鼠标移入查看批注"
        >
          <Tag className="w-2.5 h-2.5" />
          <span>批注 · {matched.length}</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => onStartAnnotate(anchorId, anchorLabel, defaultQuote)}
        title={`给「${anchorLabel}」添加批注`}
        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#6f6f6f] border border-transparent hover:border-[#dcd8cf] hover:bg-[#f7f5f0] hover:text-[#e3120b] transition-colors cursor-pointer"
      >
        <MessageSquarePlus className="w-3 h-3" />
        <span className="hidden sm:inline">批注</span>
      </button>
    </span>
  );
};

interface AnnotationHoverPopoverProps {
  items: CompanyAnnotation[];
  anchorRect: DOMRect;
  currentUserId: string | null;
  isAdmin: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClose: () => void;
  onReply: (annotationId: string, content: string) => Promise<void>;
  onUpvote: (annotationId: string) => Promise<void>;
  onDelete: (annotationId: string) => Promise<void>;
  onMessageAuthor: (peerName: string, peerBadge: string, subject: string) => void;
  onAddMore: (anchorId: string, anchorLabel: string, quoteText: string) => void;
}

/**
 * Floating Economist annotation card triggered automatically on Tag / Highlight hover.
 */
export const AnnotationHoverPopover: React.FC<AnnotationHoverPopoverProps> = ({
  items,
  anchorRect,
  currentUserId,
  isAdmin,
  onMouseEnter,
  onMouseLeave,
  onClose,
  onReply,
  onUpvote,
  onDelete,
  onMessageAuthor,
  onAddMore,
}) => {
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [sending, setSending] = useState(false);

  if (items.length === 0) return null;

  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;
  const cardWidth = Math.min(360, viewportW - 24);
  const left = Math.max(12, Math.min(anchorRect.left, viewportW - cardWidth - 12));
  const preferBelow = anchorRect.bottom + 260 < viewportH;
  const top = preferBelow
    ? Math.min(viewportH - 220, anchorRect.bottom + 8)
    : Math.max(12, anchorRect.top - 260);

  const primary = items[0];

  const submitReply = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!replyDraft.trim()) return;
    setSending(true);
    try {
      await onReply(id, replyDraft.trim());
      setReplyDraft('');
      setReplyingId(null);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="电子书划词批注详情"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{ position: 'fixed', top, left, width: cardWidth, zIndex: 60 }}
      className="bg-white border border-[#121212] border-t-[3px] border-t-[#e3120b] shadow-2xl text-left"
    >
      <div className="px-3.5 py-2.5 bg-[#f7f5f0] border-b border-[#dcd8cf] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10.5px] font-data font-bold uppercase tracking-wider text-[#e3120b] truncate">
            {primary.anchorLabel} · {items.length} 条读者批注
          </p>
          <p className="text-[11px] text-[#555555] italic truncate mt-0.5">
            “{primary.quoteText}”
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭批注浮窗"
          className="text-[#6f6f6f] hover:text-[#121212] p-0.5 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="max-h-[300px] overflow-y-auto divide-y divide-[#efede7]">
        {items.map((ann) => {
          const canDelete = isAdmin || (currentUserId !== null && ann.authorId === currentUserId);
          const isOwn = currentUserId !== null && ann.authorId === currentUserId;
          const likedIds = ann.likedByUserIds ?? [];
          const hasLiked = currentUserId !== null && likedIds.includes(currentUserId);
          return (
            <div key={ann.id} className="p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span className="font-bold text-[#121212] truncate">{ann.authorName}</span>
                  <span className="px-1 py-0 bg-[#121212] text-white text-[9.5px] font-bold shrink-0">
                    {ann.authorBadge}
                  </span>
                  {ann.annotationKind === 'HIGHLIGHT' ? (
                    <span className="inline-flex items-center gap-0.5 px-1 py-0 bg-[#fff3b0] text-[#7a5200] border border-[#d4a017] text-[9.5px] font-bold shrink-0">
                      <Bookmark className="w-2.5 h-2.5" />
                      标记
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 px-1 py-0 bg-[#ebf5f4] text-[#0f6e6a] border border-[#0f6e6a]/30 text-[9.5px] font-bold shrink-0">
                      评论{ann.linkedTopicId ? ' · 已同步话题' : ''}
                    </span>
                  )}
                  {ann.pinned && (
                    <span className="inline-flex items-center gap-0.5 px-1 py-0 bg-[#e3120b] text-white text-[9.5px] font-bold shrink-0">
                      置顶
                    </span>
                  )}
                  {ann.isEditorialPick && (
                    <span className="inline-flex items-center gap-0.5 px-1 py-0 bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017] text-[9.5px] font-bold shrink-0">
                      <Award className="w-2.5 h-2.5" />
                      精选
                    </span>
                  )}
                </div>
                <span className="font-data text-[#777777] shrink-0">{ann.createdAt}</span>
              </div>

              <p className="text-[13px] text-[#222222] leading-relaxed whitespace-pre-wrap">
                {ann.comment}
              </p>

              {/* Nested replies */}
              {ann.replies.length > 0 && (
                <div className="pl-2.5 border-l-2 border-[#dcd8cf] space-y-1.5 pt-1">
                  {ann.replies.map((rep) => (
                    <div key={rep.id} className="text-[12px] leading-snug">
                      <span className="font-bold text-[#121212]">{rep.authorName}：</span>
                      <span className="text-[#3f3f3f]">{rep.content}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={isOwn || hasLiked}
                    onClick={() => void onUpvote(ann.id)}
                    title={
                      isOwn
                        ? '不能给自己点赞'
                        : hasLiked
                          ? '已赞过此条批注'
                          : '点赞支持作者（作者获 +5 积分）'
                    }
                    className={`inline-flex items-center gap-1 font-data font-semibold transition-colors ${
                      hasLiked
                        ? 'text-[#e3120b] cursor-default'
                        : isOwn
                          ? 'text-[#999999] cursor-default'
                          : 'text-[#3f3f3f] hover:text-[#e3120b] cursor-pointer'
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span>{likedIds.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyingId((cur) => (cur === ann.id ? null : ann.id))}
                    className="font-semibold text-[#0f6e6a] hover:underline cursor-pointer"
                  >
                    追评 ({ann.replies.length})
                  </button>
                  {!isOwn && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onMessageAuthor(
                          ann.authorName,
                          ann.authorBadge,
                          `关于 ${ann.companyName} 的批注讨论`,
                        );
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#3f3f3f] hover:text-[#e3120b] cursor-pointer"
                    >
                      <Mail className="w-3 h-3" />
                      <span>私信</span>
                    </button>
                  )}
                </div>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void onDelete(ann.id)}
                    className="inline-flex items-center gap-0.5 text-[#888888] hover:text-[#e3120b] cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>删除</span>
                  </button>
                )}
              </div>

              {replyingId === ann.id && (
                <form onSubmit={(e) => void submitReply(e, ann.id)} className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="写下你的追评..."
                    className="flex-1 px-2.5 py-1.5 text-xs border border-[#121212] bg-white"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyDraft.trim()}
                    className="px-2.5 py-1.5 bg-[#e3120b] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-3.5 py-2 bg-[#fcfbf8] border-t border-[#dcd8cf] flex items-center justify-between text-[11px]">
        <span className="text-[#6f6f6f]">划选任意正文亦可添加批注</span>
        <button
          type="button"
          onClick={() => {
            onClose();
            onAddMore(primary.anchorId, primary.anchorLabel, primary.quoteText);
          }}
          className="font-bold text-[#e3120b] hover:underline cursor-pointer"
        >
          ＋ 我也要批注此处
        </button>
      </div>
    </div>
  );
};
