import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Bookmark, Check, CheckCheck, Copy, FileText, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { computeCompositeScore } from '../lib/companyMetrics';
import { commentsApi, userNotesApi } from '../lib/apiClient';
import { copyTextToClipboard } from '../lib/dossierShare';
import { formatWeeklyResearchDigestMarkdown } from '../lib/readerEnhancements';
import { SUB_SECTORS } from '../lib/vcTaxonomy';
import type {
  CompanyAnnotation,
  KnowledgeCompanyNode,
  SignalRecord,
  UserAlertRule,
  UserMail,
} from '../types/starace';

export type MailItem = UserMail;
export type AlertRule = UserAlertRule;

interface ReaderMeViewProps {
  companies: KnowledgeCompanyNode[];
  recentSignals: SignalRecord[];
  followedSlugs: Set<string>;
  followedSubSectors?: Set<string>;
  mails: UserMail[];
  alertRules: UserAlertRule[];
  initialSubTab?: 'follow' | 'work' | 'mail' | 'alert';
  onToggleFollow: (slug: string) => void;
  onToggleFollowSubSector?: (subSector: string) => void;
  onOpenIndustryReport?: (subSector: string) => void;
  onOpenCompany: (slug: string) => void;
  onMarkMailRead: (id: string) => void;
  onMarkAllMailsRead: () => void;
  onUpdateAlertRules: (rules: UserAlertRule[]) => void;
  onJumpToCompanies: () => void;
  userDisplayName?: string;
}

type MeSubTab = 'follow' | 'work' | 'mail' | 'alert';

export const ReaderMeView: React.FC<ReaderMeViewProps> = ({
  companies,
  recentSignals,
  followedSlugs,
  followedSubSectors = new Set<string>(),
  mails,
  alertRules,
  initialSubTab,
  onToggleFollow,
  onToggleFollowSubSector,
  onOpenIndustryReport,
  onOpenCompany,
  onMarkMailRead,
  onMarkAllMailsRead,
  onUpdateAlertRules,
  onJumpToCompanies,
  userDisplayName = 'Starter Race 会员',
}) => {
  const [subTab, setSubTab] = useState<MeSubTab>(initialSubTab || 'follow');
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleFilter, setNewRuleFilter] = useState<UserAlertRule['signalFilter']>('FUNDING');
  const [myNotes, setMyNotes] = useState<CompanyAnnotation[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteFilter, setNoteFilter] = useState<'ALL' | 'HIGHLIGHT' | 'COMMENT'>('ALL');
  const [digestCopied, setDigestCopied] = useState(false);
  const rules = alertRules;

  const loadMyNotes = useCallback(async () => {
    setNotesLoading(true);
    try {
      const data = await userNotesApi.list();
      setMyNotes(data.notes || []);
    } catch {
      // ignore gracefully
    } finally {
      setNotesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMyNotes();
  }, [loadMyNotes, subTab]);

  const handleDeleteNote = async (id: string) => {
    try {
      await commentsApi.deleteCompanyAnnotation(id);
      setMyNotes((prev) => prev.filter((n) => n.id !== id));
    } catch {
      // ignore
    }
  };

  const visibleNotes = useMemo(() => {
    if (noteFilter === 'ALL') return myNotes;
    return myNotes.filter((n) => (n.annotationKind || 'COMMENT') === noteFilter);
  }, [myNotes, noteFilter]);

  const followedCompanies = useMemo(
    () => companies.filter((c) => followedSlugs.has(c.slug)),
    [companies, followedSlugs],
  );

  const recommendedTracks = useMemo(() => {
    const bySub = new Map<
      string,
      { subSector: string; macroDomain: string; count: number; avgScore: number; totalScore: number }
    >();
    for (const c of companies) {
      const key = c.subSector;
      if (!key) continue;
      const score = computeCompositeScore(c);
      const cur = bySub.get(key) || {
        subSector: key,
        macroDomain: c.macroDomain,
        count: 0,
        avgScore: 0,
        totalScore: 0,
      };
      cur.count += 1;
      cur.totalScore += score;
      cur.avgScore = Math.round(cur.totalScore / cur.count);
      bySub.set(key, cur);
    }

    const featured = [
      '光互联与硅光芯片',
      '先进封装与 Chiplet',
      '数据中心液冷与热管理',
      '通用人形与仿生整机',
      '具身大脑与 VLA 基础模型',
      '灵巧手与末端执行器',
      'AI 创新药与分子设计',
      'AI 编程与软件工程智能体',
    ];

    const list: Array<{ subSector: string; macroDomain: string; count: number; avgScore: number }> = [];
    for (const name of featured) {
      const existing = bySub.get(name);
      const spec = SUB_SECTORS.find((s) => s.name === name);
      list.push({
        subSector: name,
        macroDomain: existing?.macroDomain || (spec?.macroDomainId ? '' : '硬科技'),
        count: existing?.count ?? 0,
        avgScore: existing?.avgScore ?? 86,
      });
    }
    const sortedExtra = Array.from(bySub.values())
      .filter((item) => !featured.includes(item.subSector))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
    return [...list, ...sortedExtra].slice(0, 12);
  }, [companies]);

  const followedTracksList = useMemo(
    () => Array.from(followedSubSectors),
    [followedSubSectors],
  );

  const followedSignals = useMemo(() => {
    const direct = recentSignals.filter((s) => followedSlugs.has(s.companySlug));
    return direct.length > 0 ? direct.slice(0, 8) : recentSignals.slice(0, 8);
  }, [recentSignals, followedSlugs]);

  const totalFollowedComparables = useMemo(
    () => followedCompanies.reduce((sum, c) => sum + c.comparableCount, 0),
    [followedCompanies],
  );

  const totalFollowedClaims = useMemo(
    () => followedCompanies.reduce((sum, c) => sum + c.claimCount, 0),
    [followedCompanies],
  );

  const unreadCount = mails.filter((m) => !m.read).length;

  // Compute live alert hits against real recentSignals based on enabled rules
  const alertHits = useMemo(() => {
    const enabledFilters = new Set(rules.filter((r) => r.enabled).map((r) => r.signalFilter));
    if (enabledFilters.size === 0) return [];
    return recentSignals
      .filter(
        (sig) =>
          enabledFilters.has('ALL') ||
          enabledFilters.has(sig.signalType as AlertRule['signalFilter']),
      )
      .slice(0, 8);
  }, [rules, recentSignals]);

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim()) return;
    const filterLabel =
      newRuleFilter === 'FUNDING'
        ? '融资信号 (FUNDING)'
        : newRuleFilter === 'PRICING_CHANGE'
          ? '定价变更 (PRICING_CHANGE)'
          : newRuleFilter === 'PRODUCT_LAUNCH'
            ? '产品发版 (PRODUCT_LAUNCH)'
            : '全部公开信号';
    onUpdateAlertRules([
      {
        id: `rule-${Date.now()}`,
        name: newRuleName.trim(),
        description: `自动监测「${filterLabel}」，命中后立即写入下方预警记录与站内信。`,
        signalFilter: newRuleFilter,
        enabled: true,
      },
      ...rules,
    ]);
    setNewRuleName('');
  };

  const handleExportWeeklyDigest = async () => {
    const md = formatWeeklyResearchDigestMarkdown({
      userDisplayName,
      followedCompanies,
      recentSignals: alertHits,
      notes: myNotes,
    });
    await copyTextToClipboard(md);
    setDigestCopied(true);
    setTimeout(() => setDigestCopied(false), 2400);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-8 pb-14 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <hr className="rule-red" />
          <h1 className="font-editorial text-[34px] sm:text-[40px] font-bold leading-tight text-[#121212]">
            我的
          </h1>
          <p className="font-editorial text-[16.5px] text-[#3f3f3f] mt-1.5">
            关注的公司、个人研究工作台、站内信与实时预警，一页收拢。
          </p>
        </div>

        <button
          type="button"
          data-testid="export-weekly-digest-btn"
          onClick={() => void handleExportWeeklyDigest()}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border transition-colors shrink-0 cursor-pointer ${
            digestCopied
              ? 'bg-[#0f6e6a] border-[#0f6e6a] text-white'
              : 'bg-white border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white'
          }`}
        >
          {digestCopied ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>已复制本周投研周报 (Markdown)</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>一键导出本周投研周报 (MD)</span>
            </>
          )}
        </button>
      </div>

      {/* Subtabs (PR #11: 我的关注 / 工作台 / 站内信 / 站内预警) */}
      <div
        role="tablist"
        aria-label="我的子页签"
        className="flex items-center gap-2 border-b border-[#121212] overflow-x-auto no-scrollbar"
      >
        {[
          { id: 'follow' as const, label: `我的关注 (${followedCompanies.length})` },
          { id: 'work' as const, label: `工作台 · 笔记 (${myNotes.length})` },
          { id: 'mail' as const, label: '站内信', badge: unreadCount },
          { id: 'alert' as const, label: `站内预警 (${alertHits.length})` },
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`relative px-4 py-3 text-[15px] whitespace-nowrap cursor-pointer transition-colors ${
                active ? 'font-bold text-[#121212]' : 'font-medium text-[#6f6f6f] hover:text-[#121212]'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 text-[11px] font-bold bg-[#e3120b] text-white rounded-full">
                  {tab.badge}
                </span>
              )}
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

      {/* Panel 1: 我的关注 */}
      {subTab === 'follow' && (
        <div className="space-y-8">
          {followedCompanies.length === 0 ? (
            <div className="border border-dashed border-[#dcd8cf] p-10 text-center space-y-3 rounded-[4px]">
              <p className="text-sm text-[#6f6f6f]">你还没有关注任何公司。</p>
              <button
                type="button"
                onClick={onJumpToCompanies}
                className="px-4 py-2 text-sm font-bold bg-[#e3120b] text-white rounded-[3px] cursor-pointer"
              >
                去公司库挑选关注 →
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {followedCompanies.map((c) => (
                <article
                  key={c.slug}
                  className="bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#e3120b] p-4 rounded-[2px] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCompany(c.slug)}
                        className="font-editorial text-[20px] font-bold text-[#121212] hover:text-[#e3120b] text-left cursor-pointer"
                      >
                        {c.name}
                      </button>
                      <span className="font-editorial text-[19px] font-bold text-[#e3120b] font-data">
                        {computeCompositeScore(c)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6f6f6f] mt-0.5">
                      {c.macroDomain} · {c.subSector}
                    </p>
                    <p className="text-[13.5px] text-[#3f3f3f] leading-relaxed mt-2 line-clamp-2">
                      {c.oneLiner}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#dcd8cf] text-xs">
                    <span className="font-data text-[#6f6f6f]">
                      {c.claimCount} 论断 · BM {c.bmCoveragePct}%
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleFollow(c.slug)}
                        className="text-[#6f6f6f] hover:text-[#121212] cursor-pointer"
                      >
                        取消关注
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCompany(c.slug)}
                        className="font-bold text-[#e3120b] hover:underline cursor-pointer"
                      >
                        进入详情 →
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Followed Granular Sub-Sectors */}
          {followedTracksList.length > 0 && (
            <section className="pt-4 border-t border-[#dcd8cf] space-y-3" data-testid="followed-subsectors-section">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-editorial text-[19px] font-bold text-[#121212]">
                  已关注细分赛道 ({followedTracksList.length})
                </h2>
                <span className="text-xs text-[#6f6f6f]">
                  赛道内新项目融资或 PR 动态将同步写入站内预警
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {followedTracksList.map((track) => (
                  <div
                    key={track}
                    className="inline-flex items-center border border-[#121212] bg-[#faf9f6] text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenIndustryReport?.(track)}
                      className="px-3 py-1.5 font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                    >
                      {track} · 研报
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFollowSubSector?.(track)}
                      aria-label={`取消关注 ${track}`}
                      className="px-2 py-1.5 border-l border-[#dcd8cf] text-[#6f6f6f] hover:text-[#e3120b] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* High-Score Sub-Sector Recommendations with real follow & industry report actions */}
          <section
            data-testid="recommended-subsectors-section"
            className="pt-4 border-t border-[#dcd8cf] space-y-3"
          >
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <h2 className="font-editorial text-[19px] font-bold text-[#121212]">
                高分细分赛道推荐 · 一键加入关注
              </h2>
              <span className="text-xs text-[#6f6f6f]">
                点击赛道可查阅行业研究分析报告（简版），一键关注同步开启赛道动态预警
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recommendedTracks.map((track) => {
                const isTrackFollowed = followedSubSectors.has(track.subSector);
                return (
                  <div
                    key={track.subSector}
                    className={`p-3.5 bg-[#f7f5f0] border rounded-[2px] flex flex-col justify-between gap-3 ${
                      isTrackFollowed ? 'border-[#e3120b] bg-[#fffaf9]' : 'border-[#dcd8cf]'
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenIndustryReport?.(track.subSector)}
                          className="font-editorial text-[15.5px] font-bold text-[#121212] hover:text-[#e3120b] text-left cursor-pointer leading-snug"
                        >
                          {track.subSector}
                        </button>
                        <span className="font-data text-xs font-bold text-[#e3120b] shrink-0">
                          {track.avgScore}分
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#6f6f6f] font-data mt-1">
                        {track.count > 0 ? `已收录 ${track.count} 家标的` : '前沿重点跟踪赛道'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid={`follow-subsector-${track.subSector}`}
                        onClick={() => onToggleFollowSubSector?.(track.subSector)}
                        className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 text-xs font-semibold border rounded-[2px] cursor-pointer transition-colors ${
                          isTrackFollowed
                            ? 'bg-[#e3120b] border-[#e3120b] text-white'
                            : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                        }`}
                      >
                        {isTrackFollowed ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>已关注</span>
                          </>
                        ) : (
                          <span>＋ 关注赛道</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenIndustryReport?.(track.subSector)}
                        title="查看该细分赛道行业分析报告"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-[#dcd8cf] text-[#0f6e6a] hover:border-[#0f6e6a] rounded-[2px] cursor-pointer shrink-0"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>研报</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Panel 2: 工作台（含我的笔记） */}
      {subTab === 'work' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-b border-t-[#121212] border-b-[#dcd8cf]">
            <div className="p-4 border-b lg:border-b-0 border-r border-[#dcd8cf]">
              <p className="font-editorial text-[32px] font-bold text-[#121212] font-data leading-none">
                {followedCompanies.length}
              </p>
              <p className="text-xs text-[#6f6f6f] mt-1.5">正在关注公司</p>
            </div>
            <div className="p-4 border-b lg:border-b-0 lg:border-r border-[#dcd8cf]">
              <p className="font-editorial text-[32px] font-bold text-[#e3120b] font-data leading-none">
                {myNotes.length}
              </p>
              <p className="text-xs text-[#6f6f6f] mt-1.5">我的划词笔记</p>
            </div>
            <div className="p-4 border-r border-[#dcd8cf]">
              <p className="font-editorial text-[32px] font-bold text-[#121212] font-data leading-none">
                {totalFollowedComparables}
              </p>
              <p className="text-xs text-[#6f6f6f] mt-1.5">待看中美对标机会</p>
            </div>
            <div className="p-4">
              <p className="font-editorial text-[32px] font-bold text-[#0f6e6a] font-data leading-none">
                {totalFollowedClaims}
              </p>
              <p className="text-xs text-[#6f6f6f] mt-1.5">覆盖核验论断条数</p>
            </div>
          </div>

          {/* My Notes Widget (我的笔记 · 划词标记与批注归档) */}
          <section
            aria-label="我的笔记"
            className="border border-[#121212] border-t-[3px] border-t-[#e3120b] bg-white p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#dcd8cf]">
              <div>
                <p className="font-data text-[10.5px] font-bold uppercase tracking-wider text-[#e3120b]">
                  MY RESEARCH NOTES · 划词标记与批注归档
                </p>
                <h2 className="font-editorial text-[21px] font-bold text-[#121212] mt-0.5">
                  我的笔记 ({myNotes.length})
                </h2>
                <p className="text-xs text-[#6f6f6f] mt-0.5">
                  在任意公司详情页划词点击「标记」或「评论」的内容均会自动沉淀至此，随时回溯原文。
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {(
                  [
                    { id: 'ALL', label: `全部 (${myNotes.length})` },
                    {
                      id: 'HIGHLIGHT',
                      label: `划词标记 (${myNotes.filter((n) => n.annotationKind === 'HIGHLIGHT').length})`,
                    },
                    {
                      id: 'COMMENT',
                      label: `划词评论 (${myNotes.filter((n) => (n.annotationKind || 'COMMENT') === 'COMMENT').length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setNoteFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer transition-colors ${
                      noteFilter === tab.id
                        ? 'bg-[#121212] text-white border-[#121212]'
                        : 'bg-[#f7f5f0] text-[#3f3f3f] border-[#dcd8cf] hover:border-[#121212]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {notesLoading ? (
              <p className="py-8 text-center text-xs text-[#6f6f6f]">正在加载我的划词笔记...</p>
            ) : visibleNotes.length === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-[#dcd8cf] bg-[#fcfbf8]">
                <p className="text-sm text-[#6f6f6f]">
                  还没有划词笔记。进入任意公司详情页选中正文，点击「标记」或「评论」即可自动存入此处。
                </p>
                <button
                  type="button"
                  onClick={onJumpToCompanies}
                  className="text-xs font-bold text-[#e3120b] hover:underline cursor-pointer"
                >
                  去公司档案库划词做笔记 →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleNotes.map((note) => {
                  const isHighlight = note.annotationKind === 'HIGHLIGHT';
                  return (
                    <article
                      key={note.id}
                      className="p-3.5 bg-[#fcfbf8] border border-[#dcd8cf] flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenCompany(note.companySlug)}
                              className="font-editorial font-bold text-[15px] text-[#121212] hover:text-[#e3120b] truncate cursor-pointer"
                            >
                              {note.companyName}
                            </button>
                            <span
                              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                                isHighlight
                                  ? 'bg-[#fff3b0] text-[#7a5200] border border-[#d4a017]'
                                  : 'bg-[#ebf5f4] text-[#0f6e6a] border border-[#0f6e6a]/30'
                              }`}
                            >
                              {isHighlight ? (
                                <>
                                  <Bookmark className="w-2.5 h-2.5" />
                                  划词标记
                                </>
                              ) : (
                                <>
                                  <MessageSquare className="w-2.5 h-2.5" />
                                  划词评论
                                </>
                              )}
                            </span>
                          </div>
                          <span className="font-data text-[10.5px] text-[#777777] shrink-0">
                            {note.createdAt}
                          </span>
                        </div>

                        <blockquote className="px-2.5 py-1.5 bg-[#fffdf0] border-l-2 border-l-[#d4a017] text-xs text-[#4a3b00] leading-relaxed">
                          “{note.quoteText}”
                        </blockquote>

                        {!isHighlight && note.comment && (
                          <p className="text-[13px] text-[#222222] leading-relaxed">{note.comment}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#e9e6de] text-[11px]">
                        <span className="text-[#6f6f6f] truncate">位置：{note.anchorLabel}</span>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenCompany(note.companySlug)}
                            className="font-bold text-[#0f6e6a] hover:underline cursor-pointer"
                          >
                            回到原文 →
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteNote(note.id)}
                            aria-label={`删除笔记 ${note.quoteText.slice(0, 12)}`}
                            className="text-[#888888] hover:text-[#e3120b] cursor-pointer"
                          >
                            删除
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <div>
            <h2 className="font-editorial text-[20px] font-bold text-[#121212] mb-3">
              关注列表最新动态
            </h2>
            <div className="divide-y divide-[#dcd8cf] border-t border-[#dcd8cf]">
              {followedSignals.map((sig) => (
                <div
                  key={sig.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-sm"
                >
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenCompany(sig.companySlug)}
                      className="font-editorial font-bold text-[16px] text-[#121212] hover:text-[#e3120b] mr-2.5 cursor-pointer"
                    >
                      {sig.companyName}
                    </button>
                    <span className="text-[#3f3f3f]">{sig.summary}</span>
                  </div>
                  <span className="font-data text-xs text-[#6f6f6f] shrink-0">
                    {sig.signalType} · {sig.detectedAt.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Panel 3: 站内信 */}
      {subTab === 'mail' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[#6f6f6f]">
              共 {mails.length} 封站内信 · 未读{' '}
              <strong className="text-[#e3120b] font-data">{unreadCount}</strong> 封
            </p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllMailsRead}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121212] hover:text-[#e3120b] cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>全部标为已读</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-[#dcd8cf] border-t border-[#121212]">
            {mails.map((m) => (
              <div
                key={m.id}
                className={`py-4 px-3 flex items-start gap-3 transition-colors ${
                  m.read ? 'bg-white' : 'bg-[#fdfaf5]'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                    m.read ? 'bg-[#dcd8cf]' : 'bg-[#e3120b]'
                  }`}
                  aria-label={m.read ? '已读' : '未读'}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onMarkMailRead(m.id);
                        if (m.companySlug) onOpenCompany(m.companySlug);
                      }}
                      className="font-editorial text-[16px] font-bold text-[#121212] hover:text-[#e3120b] text-left cursor-pointer"
                    >
                      {m.title}
                    </button>
                    <time className="text-xs font-data text-[#6f6f6f] shrink-0">{m.time}</time>
                  </div>
                  <p className="text-[13.5px] text-[#3f3f3f] mt-1 leading-relaxed">{m.body}</p>
                  {!m.read && (
                    <button
                      type="button"
                      onClick={() => onMarkMailRead(m.id)}
                      className="mt-1.5 text-xs font-semibold text-[#0f6e6a] hover:underline cursor-pointer"
                    >
                      标为已读
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Panel 4: 站内预警 */}
      {subTab === 'alert' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-editorial text-[20px] font-bold text-[#121212]">预警规则配置</h2>

            <div className="space-y-3">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="p-4 bg-[#f7f5f0] border border-[#dcd8cf] rounded-[2px] flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Bell className="w-3.5 h-3.5 text-[#e3120b]" />
                      <h3 className="text-[15px] font-bold text-[#121212]">{r.name}</h3>
                    </div>
                    <p className="text-xs text-[#3f3f3f] leading-relaxed">{r.description}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAlertRules(
                          rules.map((item) =>
                            item.id === r.id ? { ...item, enabled: !item.enabled } : item,
                          ),
                        )
                      }
                      className={`px-3 py-1 text-xs font-bold rounded-full border cursor-pointer ${
                        r.enabled
                          ? 'bg-[#0c6b3a] border-[#0c6b3a] text-white'
                          : 'bg-white border-[#dcd8cf] text-[#6f6f6f]'
                      }`}
                    >
                      {r.enabled ? '已启用' : '已暂停'}
                    </button>
                    <button
                      type="button"
                      aria-label={`删除 ${r.name}`}
                      onClick={() =>
                        onUpdateAlertRules(rules.filter((item) => item.id !== r.id))
                      }
                      className="p-1 text-[#6f6f6f] hover:text-[#e3120b] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add custom alert rule */}
            <form
              onSubmit={handleAddRule}
              className="p-4 bg-white border border-[#121212] rounded-[2px] space-y-3"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                新增自定义预警规则
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="例如：AI 编程赛道新定价追踪"
                  className="flex-1 px-3 py-2 text-sm border border-[#dcd8cf] rounded-[3px] focus:outline-2 focus:outline-[#e3120b]"
                />
                <select
                  value={newRuleFilter}
                  onChange={(e) => setNewRuleFilter(e.target.value as AlertRule['signalFilter'])}
                  className="px-3 py-2 text-sm border border-[#dcd8cf] rounded-[3px] bg-white"
                >
                  <option value="FUNDING">融资信号</option>
                  <option value="PRICING_CHANGE">定价变更</option>
                  <option value="PRODUCT_LAUNCH">产品发版</option>
                  <option value="ALL">全部信号</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 px-4 py-2 text-sm font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] rounded-[3px] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>添加</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right: Live Alert Hits */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
              实时命中记录 ({alertHits.length})
            </h2>
            <div className="border-t-2 border-[#121212] divide-y divide-[#dcd8cf]">
              {alertHits.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6f6f6f]">
                  当前没有已启用的预警规则命中记录。
                </p>
              ) : (
                alertHits.map((hit) => (
                  <div key={hit.id} className="py-3 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCompany(hit.companySlug)}
                        className="font-editorial font-bold text-[15.5px] text-[#121212] hover:text-[#e3120b] cursor-pointer"
                      >
                        {hit.companyName}
                      </button>
                      <span className="font-data text-[11px] text-[#e3120b] font-bold">
                        {hit.signalType}
                      </span>
                    </div>
                    <p className="text-xs text-[#3f3f3f] line-clamp-2 leading-relaxed">
                      {hit.summary}
                    </p>
                    <p className="font-data text-[11px] text-[#6f6f6f]">
                      命中时间：{hit.detectedAt.slice(0, 10)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
