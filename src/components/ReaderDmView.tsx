import React, { useEffect, useState } from 'react';
import { ArrowLeft, MailPlus, MessageSquare, Send } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import type { DmThread, PublicUser } from '../types/starace';

interface ReaderDmViewProps {
  currentUser: PublicUser;
  initialComposePeer?: {
    peerName: string;
    peerBadge?: string;
    subject?: string;
  } | null;
  onClearInitialCompose: () => void;
  onRefreshUser: () => Promise<void>;
  onBack: () => void;
}

export const ReaderDmView: React.FC<ReaderDmViewProps> = ({
  currentUser,
  initialComposePeer,
  onClearInitialCompose,
  onRefreshUser,
  onBack,
}) => {
  const [threads, setThreads] = useState<DmThread[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New conversation compose state
  const [showNewForm, setShowNewForm] = useState(false);
  const [newPeerName, setNewPeerName] = useState('');
  const [newPeerBadge, setNewPeerBadge] = useState('认证会员');
  const [newSubject, setNewSubject] = useState('');
  const [newMessage, setNewMessage] = useState('');

  const loadThreads = async () => {
    setLoading(true);
    try {
      const resp = await apiFetch('/api/dm/threads');
      if (resp.ok) {
        const data = await resp.json();
        const list = (data.threads || []) as DmThread[];
        setThreads(list);
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadThreads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (initialComposePeer) {
      setShowNewForm(true);
      setNewPeerName(initialComposePeer.peerName);
      setNewPeerBadge(initialComposePeer.peerBadge || '认证会员');
      setNewSubject(initialComposePeer.subject || `关于供需帖子的合作交流`);
      setNewMessage('');
      onClearInitialCompose();
    }
  }, [initialComposePeer, onClearInitialCompose]);

  const activeThread = threads.find((t) => t.id === selectedId) || null;

  const handleSelectThread = async (thread: DmThread) => {
    setShowNewForm(false);
    setSelectedId(thread.id);
    if (thread.unreadByUserIds.includes(currentUser.id)) {
      await apiFetch(`/api/dm/threads/${encodeURIComponent(thread.id)}/read`, {
        method: 'POST',
      });
      setThreads((prev) =>
        prev.map((t) =>
          t.id === thread.id
            ? { ...t, unreadByUserIds: t.unreadByUserIds.filter((id) => id !== currentUser.id) }
            : t,
        ),
      );
      await onRefreshUser();
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const resp = await apiFetch('/api/dm/messages', {
        method: 'POST',
        body: JSON.stringify({
          threadId: activeThread.id,
          content: replyText.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '发送失败');
        return;
      }
      const updated = data.thread as DmThread;
      setThreads((prev) => [updated, ...prev.filter((t) => t.id !== updated.id)]);
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  const handleNewConversationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPeerName.trim() || !newMessage.trim()) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const resp = await apiFetch('/api/dm/messages', {
        method: 'POST',
        body: JSON.stringify({
          peerName: newPeerName.trim(),
          peerBadge: newPeerBadge.trim(),
          subject: newSubject.trim() || `与 ${newPeerName.trim()} 的私信`,
          content: newMessage.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '发起私信失败');
        return;
      }
      const created = data.thread as DmThread;
      setThreads((prev) => [created, ...prev.filter((t) => t.id !== created.id)]);
      setSelectedId(created.id);
      setShowNewForm(false);
      setNewPeerName('');
      setNewSubject('');
      setNewMessage('');
      await onRefreshUser();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-14 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6f6f6f] hover:text-[#e3120b] mb-3 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>返回上一页</span>
          </button>
          <hr className="rule-red" />
          <h1 className="font-editorial text-[32px] sm:text-[38px] font-bold leading-tight text-[#121212]">
            会员私信中心
          </h1>
          <p className="text-sm text-[#6f6f6f] mt-1">
            与供需 BBS 发帖会员、行业合作方或 Starter Race 研究编辑部一对一沟通
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewForm(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] rounded-[2px] shrink-0 cursor-pointer"
        >
          <MailPlus className="w-4 h-4" />
          <span>写新私信</span>
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#121212] bg-white min-h-[500px]">
        {/* Left: Conversation List */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#dcd8cf] bg-[#fcfbf8]">
          <div className="px-4 py-3 border-b border-[#dcd8cf] flex items-center justify-between text-xs font-bold text-[#6f6f6f]">
            <span>全部对话 ({threads.length})</span>
            <span>{currentUser.displayName}</span>
          </div>

          {loading ? (
            <div className="p-6 text-xs text-[#6f6f6f]">正在加载私信列表...</div>
          ) : threads.length === 0 ? (
            <div className="p-6 text-xs text-[#6f6f6f]">暂无私信会话。</div>
          ) : (
            <div className="divide-y divide-[#efede7]">
              {threads.map((t) => {
                const isSelected = !showNewForm && t.id === selectedId;
                const unread = t.unreadByUserIds.includes(currentUser.id);
                const lastMsg = t.messages[t.messages.length - 1];
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void handleSelectThread(t)}
                    className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white border-l-[3px] border-l-[#e3120b]'
                        : 'hover:bg-[#f7f5f0]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold text-sm text-[#121212] truncate flex items-center gap-1.5">
                        {unread && (
                          <span className="w-2 h-2 rounded-full bg-[#e3120b] inline-block shrink-0" />
                        )}
                        {t.peerName}
                      </span>
                      <span className="font-data text-[11px] text-[#6f6f6f] shrink-0">
                        {t.updatedAt}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#3f3f3f] truncate mt-1">{t.subject}</p>
                    {lastMsg && (
                      <p className="text-xs text-[#6f6f6f] truncate mt-0.5">{lastMsg.content}</p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Active Thread or New Compose */}
        <section className="lg:col-span-8 flex flex-col justify-between bg-white">
          {showNewForm ? (
            <form onSubmit={handleNewConversationSubmit} className="p-6 space-y-4">
              <div className="pb-3 border-b border-[#dcd8cf]">
                <h2 className="font-editorial text-[22px] font-bold text-[#121212]">发起新私信</h2>
                <p className="text-xs text-[#6f6f6f] mt-0.5">
                  可直接向供需发帖人或 Starter Race 研究编辑部发送合作咨询或加急拆解需求
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>收件人</span>
                  <input
                    type="text"
                    required
                    value={newPeerName}
                    onChange={(e) => setNewPeerName(e.target.value)}
                    placeholder="例如：林工 · 制造数字化负责人 或 研究编辑部"
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212]"
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>主题</span>
                  <input
                    type="text"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="简述沟通事由或合作赛道"
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212]"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                <span>私信正文</span>
                <textarea
                  required
                  rows={5}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="介绍您的背景、具体需求或对接方案..."
                  className="w-full px-3 py-2 text-sm font-normal border border-[#121212]"
                />
              </label>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#dcd8cf] hover:border-[#121212] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? '发送中...' : '发送私信'}</span>
                </button>
              </div>
            </form>
          ) : activeThread ? (
            <>
              <div className="px-6 py-4 border-b border-[#dcd8cf] bg-[#f7f5f0]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                        {activeThread.peerName}
                      </h2>
                      <span className="px-2 py-0.5 text-[11px] font-bold bg-[#121212] text-white">
                        {activeThread.peerBadge}
                      </span>
                    </div>
                    <p className="text-xs text-[#6f6f6f] mt-0.5">{activeThread.subject}</p>
                  </div>
                  <span className="font-data text-xs text-[#6f6f6f]">
                    {activeThread.messages.length} 条消息
                  </span>
                </div>
              </div>

              <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[360px]">
                {activeThread.messages.map((msg) => {
                  const isMine = msg.senderId === currentUser.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-2 text-[11px] text-[#6f6f6f] mb-1">
                        <span className="font-semibold">{msg.senderName}</span>
                        <span className="font-data">{msg.createdAt}</span>
                      </div>
                      <div
                        className={`max-w-[82%] px-4 py-3 text-sm leading-relaxed border ${
                          isMine
                            ? 'bg-[#131327] text-white border-[#131327]'
                            : 'bg-[#f7f5f0] text-[#121212] border-[#dcd8cf]'
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleReplySubmit}
                className="p-4 border-t border-[#dcd8cf] bg-[#fcfbf8] flex items-center gap-3"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`回复 ${activeThread.peerName}...`}
                  aria-label="输入私信回复"
                  className="flex-1 px-3.5 py-2 text-sm border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>发送</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-sm text-[#6f6f6f] gap-3">
              <MessageSquare className="w-8 h-8 text-[#dcd8cf]" />
              <p>选择左侧对话查看详情，或点击右上角「写新私信」发起联系。</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
