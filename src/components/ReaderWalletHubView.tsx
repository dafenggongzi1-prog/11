import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CalendarCheck,
  CheckCircle2,
  Coins,
  Copy,
  CreditCard,
  FileText,
  Gift,
  Lightbulb,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import {
  CUSTOM_RAG_REPORT_COST,
  DAILY_CHECKIN_POINTS,
  DAILY_SUGGESTION_REWARD_LIMIT,
  DEEP_REPORT_UNLOCK_COST,
  EDITORIAL_PICK_REWARD,
  INVITE_NEW_USER_REWARD,
  INVITE_REFERRER_REWARD,
  LEDGER_CATEGORY_LABELS,
  PERSONA_LABELS,
  STREAK_7_BONUS,
  SUGGESTION_CATEGORY_LABELS,
  SUGGESTION_REWARD_POINTS,
  TIP_CORRECTION_REWARD,
  TIP_NEW_COMPANY_REWARD,
  UPVOTE_AUTHOR_REWARD,
  VERIFICATION_APPROVAL_REWARD,
  VERIFICATION_STATUS_LABELS,
} from '../lib/pointsRules';
import type {
  BillingOrder,
  PersonaType,
  PublicUser,
  SuggestionCategory,
  UserMail,
  WalletPayload,
} from '../types/starace';

interface ReaderWalletHubViewProps {
  currentUser: PublicUser;
  initialSubTab?: 'overview' | 'verify' | 'tips' | 'suggestions' | 'ledger';
  onUserUpdated: (user: PublicUser, mails?: UserMail[], orders?: BillingOrder[]) => void;
  onOpenPricing: () => void;
  onOpenCompany: (slug: string) => void;
  onBack: () => void;
}

const VERIFIABLE_PERSONAS: Array<{
  type: PersonaType;
  label: string;
  desc: string;
  perks: string;
}> = [
  {
    type: 'FOUNDER',
    label: '创业者',
    desc: '科技公司创始人 / 联合创始人 / 核心高管',
    perks: '「认证创业者」徽章 · 供需 BBS 置顶加权 · +150 积分',
  },
  {
    type: 'INVESTOR',
    label: '投资人',
    desc: 'VC / PE / 产业资本投资经理及以上',
    perks: '「认证投资人」徽章 · 项目方私信直通 · +150 积分',
  },
  {
    type: 'EXPERT',
    label: '产业专家',
    desc: '技术架构师 / 行业顾问 / 资深产品与合规负责人',
    perks: '「认证产业专家」徽章 · 批注优先推荐 · +150 积分',
  },
  {
    type: 'INSTITUTION',
    label: '机构合伙人',
    desc: '投资机构合伙人 / 企业战略部 / 券商研究所',
    perks: '「认证机构合伙人」徽章 · 深度拆解与定制 RAG 无限畅读 · +150 积分',
  },
  {
    type: 'ANALYST',
    label: '行业研究员',
    desc: '专业科技媒体主笔 / 一二级行研分析师',
    perks: '「认证行业研究员」徽章 · 线索与纠错加急通道 · +150 积分',
  },
];

export const ReaderWalletHubView: React.FC<ReaderWalletHubViewProps> = ({
  currentUser,
  initialSubTab = 'overview',
  onUserUpdated,
  onOpenPricing,
  onOpenCompany,
  onBack,
}) => {
  const [subTab, setSubTab] = useState<'overview' | 'verify' | 'tips' | 'suggestions' | 'ledger'>(
    initialSubTab,
  );
  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [wallet, setWallet] = useState<WalletPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Verification form state
  const [personaType, setPersonaType] = useState<PersonaType>(
    currentUser.personaType === 'READER' ? 'FOUNDER' : currentUser.personaType,
  );
  const [org, setOrg] = useState(currentUser.verificationProfile?.organization || '');
  const [title, setTitle] = useState(currentUser.verificationProfile?.title || '');
  const [workEmail, setWorkEmail] = useState(currentUser.verificationProfile?.workEmail || '');
  const [proofUrl, setProofUrl] = useState(currentUser.verificationProfile?.proofUrl || '');
  const [focusTracks, setFocusTracks] = useState(
    currentUser.verificationProfile?.focusTracks || '',
  );
  const [bio, setBio] = useState(currentUser.verificationProfile?.bio || '');
  const [businessCardUrl, setBusinessCardUrl] = useState(
    currentUser.verificationProfile?.businessCardUrl || '',
  );
  const [businessCardFile, setBusinessCardFile] = useState<{
    name: string;
    mime: string;
    base64: string;
    size: number;
  } | null>(null);

  // Company Tip form state
  const [tipKind, setTipKind] = useState<'NEW_COMPANY' | 'EVIDENCE_CORRECTION'>('NEW_COMPANY');
  const [tipCompanyName, setTipCompanyName] = useState('');
  const [tipSourceUrl, setTipSourceUrl] = useState('');
  const [tipSummary, setTipSummary] = useState('');

  // Member Suggestion Box state (+10 points immediate reward)
  const [suggestionCategory, setSuggestionCategory] = useState<SuggestionCategory>('FEATURE');
  const [suggestionTitle, setSuggestionTitle] = useState('');
  const [suggestionContent, setSuggestionContent] = useState('');

  const loadWallet = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await apiFetch('/api/points/wallet');
      if (resp.ok) {
        const data = (await resp.json()) as WalletPayload;
        setWallet(data);
        onUserUpdated(data.user, undefined, data.orders);
      }
    } finally {
      setLoading(false);
    }
  }, [onUserUpdated]);

  useEffect(() => {
    void loadWallet();
  }, [loadWallet]);

  const user = wallet?.user ?? currentUser;

  const handleCheckin = async () => {
    setBusyAction('checkin');
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch('/api/points/checkin', { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '签到失败');
        return;
      }
      if (data.alreadyCheckedIn) {
        setNotice('今日已完成签到，明日再来延续连签记录。');
      } else {
        setNotice(
          data.streakBonusTriggered
            ? `签到成功！连续 ${data.nextStreak} 天触发额外奖励，共获得 +${data.pointsAwarded} 积分。`
            : `签到成功！已获得 +${data.pointsAwarded} 研究积分（当前连续签到 ${data.nextStreak} 天）。`,
        );
      }
      if (data.user) onUserUpdated(data.user as PublicUser);
      await loadWallet();
    } finally {
      setBusyAction(null);
    }
  };

  const handleBuyPack = async (packCode: string) => {
    setBusyAction(packCode);
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch('/api/points/packs/buy', {
        method: 'POST',
        body: JSON.stringify({ packCode }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '购买积分包失败');
        return;
      }
      setNotice(`积分包沙箱购买成功！+${data.entry?.delta ?? 0} 研究积分已到账。`);
      onUserUpdated(data.user as PublicUser, data.mails as UserMail[], data.orders as BillingOrder[]);
      await loadWallet();
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(user.inviteCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setNotice(`您的专属邀请码为：${user.inviteCode}`);
    }
  };

  const handleBusinessCardFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) {
      setBusinessCardFile(null);
      return;
    }
    const allowedMimes = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (file.type && !allowedMimes.includes(file.type)) {
      setErrorMsg('名片仅支持 PNG / JPG / WEBP 图片或 PDF 文件。');
      e.target.value = '';
      setBusinessCardFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('名片文件大小不能超过 5MB。');
      e.target.value = '';
      setBusinessCardFile(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setBusinessCardFile({
        name: file.name,
        mime: file.type || 'image/png',
        base64,
        size: file.size,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);

    const trimmedCardUrl = businessCardUrl.trim();
    if (!businessCardFile && !trimmedCardUrl) {
      setErrorMsg('名片为必填核验资料：请上传个人名片图片/PDF，或填写有效的 https:// 电子名片链接。');
      return;
    }

    setBusyAction('verify');
    try {
      const resp = await apiFetch('/api/verification/submit', {
        method: 'POST',
        body: JSON.stringify({
          personaType,
          organization: org,
          title,
          workEmail: workEmail || undefined,
          proofUrl: proofUrl || undefined,
          focusTracks,
          bio,
          businessCardUrl: trimmedCardUrl || undefined,
          businessCardFileName: businessCardFile?.name,
          businessCardFileMime: businessCardFile?.mime,
          businessCardFileDataBase64: businessCardFile?.base64,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '认证资料提交失败');
        return;
      }
      setNotice('职业身份认证资料（含名片凭证）已提交至研究编辑部，核验通过后将发放专属徽章与 +150 积分奖励。');
      setBusinessCardFile(null);
      if (data.user) onUserUpdated(data.user as PublicUser);
      await loadWallet();
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitTip = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('tip');
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch('/api/tips/submit', {
        method: 'POST',
        body: JSON.stringify({
          tipKind,
          companyName: tipCompanyName,
          sourceUrl: tipSourceUrl || undefined,
          summary: tipSummary,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '线索提交失败');
        return;
      }
      setTipCompanyName('');
      setTipSourceUrl('');
      setTipSummary('');
      setNotice(
        `线索已提交至编辑部审核队列！采纳入库后将自动奖励 +${tipKind === 'NEW_COMPANY' ? TIP_NEW_COMPANY_REWARD : TIP_CORRECTION_REWARD} 积分。`,
      );
      await loadWallet();
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('suggestion');
    setErrorMsg(null);
    setNotice(null);
    try {
      const resp = await apiFetch('/api/suggestions', {
        method: 'POST',
        body: JSON.stringify({
          category: suggestionCategory,
          title: suggestionTitle,
          content: suggestionContent,
          pageContext: '会员中心·建议栏',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '建议提交失败，请检查内容后重试');
        return;
      }
      setSuggestionTitle('');
      setSuggestionContent('');
      const awarded = Number(data.pointsAwarded || 0);
      const remaining = Number(data.remainingRewardedToday ?? 0);
      setNotice(
        awarded > 0
          ? `好建议已入袋！+${awarded} 研究积分秒到账（今日剩余有奖名额 ${remaining}/${DAILY_SUGGESTION_REWARD_LIMIT} 次），产品与研究团队会逐条细看。`
          : '建议已收到并直达产品排期池！今日 3 次建言积分已全部领满，这份真知灼见我们一样记在心上。',
      );
      if (data.user) {
        onUserUpdated(data.user as PublicUser, data.mails as UserMail[] | undefined);
      }
      await loadWallet();
    } finally {
      setBusyAction(null);
    }
  };

  const isMember = user.role === 'ADMIN' || user.membershipTier === 'MEMBER';

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-8">
      {/* Masthead */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6f6f6f] hover:text-[#e3120b] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回</span>
        </button>

        <div className="pb-6 border-b border-[#121212] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <hr className="rule-red" />
            <h1 className="font-editorial text-[32px] sm:text-[38px] font-bold leading-tight text-[#121212]">
              研究积分钱包与实名身份认证
            </h1>
            <p className="font-editorial text-[16px] text-[#3f3f3f] max-w-[660px]">
              会员订阅与研究积分双轨并行：通过签到、实名职业认证、电子书批注获赞、线索贡献或独立积分包积累积分，随时解锁 10 段深度拆解全文与定制 AI RAG 专题研报。
            </p>
          </div>

          {/* Account Balance Summary Strip */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="px-4 py-3 bg-[#f7f5f0] border border-[#121212]">
              <p className="text-[11px] font-semibold text-[#6f6f6f]">可用研究积分</p>
              <p className="font-data text-2xl font-bold text-[#e3120b] mt-0.5">
                {user.pointsBalance.toLocaleString()}
              </p>
            </div>
            <div className="px-4 py-3 bg-[#f7f5f0] border border-[#dcd8cf]">
              <p className="text-[11px] font-semibold text-[#6f6f6f]">已解锁深研</p>
              <p className="font-data text-2xl font-bold text-[#121212] mt-0.5">
                {user.unlockedDeepReports.length}
                <span className="text-xs font-normal text-[#6f6f6f] ml-1">篇</span>
              </p>
            </div>
            <div className="px-4 py-3 bg-[#f7f5f0] border border-[#dcd8cf]">
              <p className="text-[11px] font-semibold text-[#6f6f6f]">当前身份</p>
              <p className="text-sm font-bold text-[#121212] mt-1.5 truncate">{user.authorBadge}</p>
              <p className="text-[11px] text-[#0f6e6a]">
                {VERIFICATION_STATUS_LABELS[user.verificationStatus]}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Notices */}
      {errorMsg && (
        <div role="alert" className="p-3.5 bg-[#fdeceb] border border-[#e3120b] text-xs font-medium text-[#b80e08]">
          {errorMsg}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="p-3.5 bg-[#ebf5f4] border border-[#0f6e6a] text-xs font-medium text-[#0c4f4c] flex items-center justify-between gap-4"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-bold underline cursor-pointer shrink-0"
          >
            关闭
          </button>
        </div>
      )}

      {/* Sub-Navigation */}
      <div
        role="tablist"
        aria-label="积分与身份认证子页面"
        className="flex items-center gap-6 border-b border-[#dcd8cf] overflow-x-auto no-scrollbar"
      >
        {[
          { id: 'overview' as const, label: '积分任务与积分包' },
          {
            id: 'suggestions' as const,
            label: `建议栏 (+${SUGGESTION_REWARD_POINTS}分 · ${wallet?.suggestions?.length ?? 0})`,
          },
          {
            id: 'verify' as const,
            label: `职业身份认证 (${VERIFICATION_STATUS_LABELS[user.verificationStatus]})`,
          },
          { id: 'tips' as const, label: `线索与纠错投稿 (${wallet?.tips.length ?? 0})` },
          { id: 'ledger' as const, label: `收支明细与定制研报 (${wallet?.ledger.length ?? 0})` },
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSubTab(tab.id);
                setErrorMsg(null);
              }}
              className={`relative pb-3 text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                active ? 'text-[#121212]' : 'text-[#6f6f6f] hover:text-[#121212]'
              }`}
            >
              {tab.label}
              {active && (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-[#e3120b]" />
              )}
            </button>
          );
        })}
      </div>

      {loading && !wallet ? (
        <div className="py-12 text-center text-sm text-[#6f6f6f]">正在加载积分钱包与认证状态...</div>
      ) : (
        <>
          {/* TAB 1: Overview, Daily Check-in, 5 Channels, Invite Code & Points Packs */}
          {subTab === 'overview' && (
            <div className="space-y-10">
              {/* Row 1: Daily Check-in + Referral Invite Code */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 p-6 bg-[#f7f5f0] border border-[#121212] flex flex-col justify-between gap-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="font-data text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
                        Daily Check-in · 每日研究打卡
                      </p>
                      <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
                        每日签到 +{DAILY_CHECKIN_POINTS} 积分，连续 7 天加赠 +{STREAK_7_BONUS} 积分
                      </h2>
                      <p className="text-xs text-[#555555]">
                        当前已连续签到 <strong className="font-data text-[#121212]">{user.checkinStreak}</strong> 天。
                        {user.checkinStreak > 0 && user.checkinStreak % 7 === 6
                          ? ' 明日签到即可触发 7 日连签额外奖励！'
                          : ' 积分永久有效，可直接用于解锁 10 段深度拆解（50 分/篇）。'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={user.checkedInToday || busyAction === 'checkin'}
                      onClick={() => void handleCheckin()}
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                        user.checkedInToday
                          ? 'bg-[#dcd8cf] text-[#555555] cursor-default'
                          : 'bg-[#e3120b] text-white hover:bg-[#b80e08]'
                      }`}
                    >
                      <CalendarCheck className="w-4 h-4" />
                      <span>
                        {busyAction === 'checkin'
                          ? '签到中...'
                          : user.checkedInToday
                            ? '今日已签到'
                            : `立即签到 +${DAILY_CHECKIN_POINTS}`}
                      </span>
                    </button>
                  </div>

                  {/* 7-day Streak Stepper */}
                  <div className="grid grid-cols-7 gap-2 pt-2 border-t border-[#dcd8cf]">
                    {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                      const cyclePos = user.checkinStreak % 7;
                      const filled =
                        user.checkinStreak > 0 &&
                        (cyclePos === 0 ? true : day <= cyclePos);
                      return (
                        <div
                          key={day}
                          className={`py-2 text-center border text-xs font-data ${
                            filled
                              ? 'bg-[#121212] text-white border-[#121212]'
                              : day === 7
                                ? 'bg-[#fdf6dd] text-[#8a6d1d] border-[#d4a017]'
                                : 'bg-white text-[#6f6f6f] border-[#dcd8cf]'
                          }`}
                        >
                          <div className="text-[10px]">D{day}</div>
                          <div className="font-bold mt-0.5">
                            +{day === 7 ? DAILY_CHECKIN_POINTS + STREAK_7_BONUS : DAILY_CHECKIN_POINTS}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Referral Invite Card */}
                <section className="lg:col-span-5 p-6 bg-white border border-[#dcd8cf] border-t-[3px] border-t-[#121212] flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-data text-[11px] font-bold uppercase tracking-wider text-[#0f6e6a]">
                        Referral · 邀请好友
                      </span>
                      <span className="font-data text-xs text-[#6f6f6f]">
                        已成功邀请 {user.invitedCount} 人
                      </span>
                    </div>
                    <h2 className="font-editorial text-[20px] font-bold text-[#121212]">
                      邀请同业注册，双方立得积分
                    </h2>
                    <p className="text-xs text-[#555555] leading-relaxed">
                      新用户在注册页填写您的专属邀请码后，您立即获得{' '}
                      <strong className="font-data text-[#e3120b]">+{INVITE_REFERRER_REWARD}</strong> 积分，受邀好友获得{' '}
                      <strong className="font-data text-[#0f6e6a]">+{INVITE_NEW_USER_REWARD}</strong> 积分。
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 px-3.5 py-2.5 bg-[#f7f5f0] border border-[#121212] font-data text-base font-bold tracking-[0.18em] text-[#121212] text-center">
                      {user.inviteCode}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyInvite()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold bg-[#121212] text-white hover:bg-[#e3120b] transition-colors cursor-pointer shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedCode ? '已复制' : '复制邀请码'}</span>
                    </button>
                  </div>
                </section>
              </div>

              {/* Row 2: 6-Channel Points Earning Guide */}
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-4 flex-wrap">
                  <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
                    六大积分获取与消费规则
                  </h2>
                  <span className="text-xs font-data text-[#6f6f6f]">
                    10 段深度拆解全文 {DEEP_REPORT_UNLOCK_COST} 分/篇（永久可读） · 定制 AI RAG 研报 {CUSTOM_RAG_REPORT_COST} 分/次
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 border-t-2 border-b border-[#121212] divide-y sm:divide-y-0 sm:divide-x divide-[#dcd8cf] bg-white">
                  {[
                    {
                      icon: <MessageSquarePlus className="w-4 h-4 text-[#e3120b]" />,
                      title: '会员建议栏',
                      reward: `+${SUGGESTION_REWARD_POINTS} 分/条`,
                      desc: '吐槽体验、催更隐藏独角兽或提新功能，提交即刻入账。',
                      action: () => setSubTab('suggestions'),
                      actionLabel: '去提建议 →',
                    },
                    {
                      icon: <CalendarCheck className="w-4 h-4 text-[#e3120b]" />,
                      title: '每日签到',
                      reward: `+${DAILY_CHECKIN_POINTS} ~ +${DAILY_CHECKIN_POINTS + STREAK_7_BONUS} 分`,
                      desc: '每日打卡即得，连签 7 天触发额外奖励。',
                      action: () => void handleCheckin(),
                      actionLabel: user.checkedInToday ? '今日已完成' : '去签到',
                    },
                    {
                      icon: <UserCheck className="w-4 h-4 text-[#0f6e6a]" />,
                      title: '职业身份认证',
                      reward: `+${VERIFICATION_APPROVAL_REWARD} 分`,
                      desc: '提交角色资料由编辑部核验，通过后发专属徽章。',
                      action: () => setSubTab('verify'),
                      actionLabel: user.verificationStatus === 'VERIFIED' ? '已认证' : '去认证 →',
                    },
                    {
                      icon: <Award className="w-4 h-4 text-[#8a6d1d]" />,
                      title: '批注 / 讨论获赞',
                      reward: `+${UPVOTE_AUTHOR_REWARD} / +${EDITORIAL_PICK_REWARD} 分`,
                      desc: '电子书批注或话题被他人赞 +5，入选精选 +40。',
                      action: () => onBack(),
                      actionLabel: '去公司详情互动',
                    },
                    {
                      icon: <Lightbulb className="w-4 h-4 text-[#b45f06]" />,
                      title: '公司线索 / 纠错',
                      reward: `+${TIP_CORRECTION_REWARD} ~ +${TIP_NEW_COMPANY_REWARD} 分`,
                      desc: '推荐未收录高成长公司或提交证据纠错被采纳。',
                      action: () => setSubTab('tips'),
                      actionLabel: '提交线索 →',
                    },
                    {
                      icon: <Gift className="w-4 h-4 text-[#131327]" />,
                      title: '订阅赠分 / 邀请',
                      reward: '+300 ~ +4,000 分',
                      desc: '开通月/年会员赠送海量积分，邀请好友同得奖励。',
                      action: onOpenPricing,
                      actionLabel: isMember ? '查看会员套餐' : '开通正式会员 →',
                    },
                  ].map((item) => (
                    <div key={item.title} className="p-4 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          {item.icon}
                          <span className="font-data text-xs font-bold text-[#e3120b]">
                            {item.reward}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#121212]">{item.title}</h3>
                        <p className="text-xs text-[#6f6f6f] leading-relaxed">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={item.action}
                        className="text-left text-xs font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                      >
                        {item.actionLabel}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Row 3: Standalone Points Packs */}
              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
                      独立研究积分包（沙箱充值 · 即买即到账）
                    </h2>
                    <p className="text-xs text-[#6f6f6f] mt-1">
                      适合按需高频解锁 10 段深度拆解与定制 AI RAG 研报的研究员与投研团队。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenPricing}
                    className="text-xs font-bold text-[#e3120b] hover:underline cursor-pointer"
                  >
                    需要全站正式会员订阅（含月度/年度大额赠分）？前往会员套餐 →
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {(wallet?.packs ?? []).map((pack) => {
                    const busy = busyAction === pack.code;
                    return (
                      <article
                        key={pack.code}
                        className={`p-5 border flex flex-col justify-between gap-5 ${
                          pack.recommended
                            ? 'bg-[#f7f5f0] border-[#121212] border-t-[3px] border-t-[#e3120b]'
                            : 'bg-white border-[#dcd8cf] border-t-[2px] border-t-[#121212]'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-editorial text-lg font-bold text-[#121212]">
                              {pack.name}
                            </h3>
                            {pack.recommended && (
                              <span className="px-2 py-0.5 text-[10.5px] font-bold bg-[#121212] text-white">
                                高频推荐
                              </span>
                            )}
                          </div>
                          <div className="flex items-baseline justify-between pt-1">
                            <span className="font-data text-3xl font-bold text-[#e3120b]">
                              {pack.points.toLocaleString()}
                              <span className="text-xs font-normal text-[#6f6f6f] ml-1">积分</span>
                            </span>
                            <span className="font-data text-lg font-bold text-[#121212]">
                              ¥{pack.amountCny}
                            </span>
                          </div>
                          <p className="text-xs text-[#555555] leading-relaxed">{pack.subtitle}</p>
                        </div>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleBuyPack(pack.code)}
                          className={`w-full py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                            pack.recommended
                              ? 'bg-[#e3120b] text-white hover:bg-[#b80e08]'
                              : 'bg-white text-[#121212] border border-[#121212] hover:bg-[#121212] hover:text-white'
                          }`}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          <span>{busy ? '正在入账...' : `沙箱购买 ¥${pack.amountCny}`}</span>
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: Multi-Role Identity Verification Matrix + Submission Form */}
          {subTab === 'verify' && (
            <div className="space-y-8">
              {/* Current Verification Banner */}
              <div className="p-5 bg-[#f7f5f0] border border-[#121212] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <ShieldCheck className="w-5 h-5 text-[#0f6e6a]" />
                    <span className="font-bold text-sm text-[#121212]">
                      当前认证角色：{PERSONA_LABELS[user.personaType]}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold ${
                        user.verificationStatus === 'VERIFIED'
                          ? 'bg-[#0c6b3a] text-white'
                          : user.verificationStatus === 'PENDING'
                            ? 'bg-[#fdf6dd] text-[#8a6d1d] border border-[#d4a017]'
                            : user.verificationStatus === 'REJECTED'
                              ? 'bg-[#fdeceb] text-[#e3120b]'
                              : 'bg-[#dcd8cf] text-[#3f3f3f]'
                      }`}
                    >
                      {VERIFICATION_STATUS_LABELS[user.verificationStatus]}
                    </span>
                  </div>
                  <p className="text-xs text-[#555555]">
                    {user.verificationStatus === 'VERIFIED'
                      ? `已认证信息：${user.verificationProfile?.organization || '官方核验'} · ${user.verificationProfile?.title || user.authorBadge}。`
                      : user.verificationStatus === 'PENDING'
                        ? '您已提交职业认证资料，研究编辑部正在人工核验中，核验结果将通过站内信通知。'
                        : user.verificationStatus === 'REJECTED'
                          ? `上次申请被退回：${user.verificationProfile?.reviewNote || '请补充有效佐证资料后重新提交'}。`
                          : '完成实名职业认证后，即可获得全站专属身份徽章与 +150 积分奖励；「机构合伙人」认证通过还可无限畅读全部深度拆解与定制 RAG 研报。'}
                  </p>
                </div>
                <span className="font-data text-xs font-bold text-[#0f6e6a] shrink-0">
                  认证奖励 +{VERIFICATION_APPROVAL_REWARD} 积分
                </span>
              </div>

              {/* Role Matrix Cards */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {VERIFIABLE_PERSONAS.map((item) => {
                  const selected = personaType === item.type;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => setPersonaType(item.type)}
                      className={`p-4 text-left border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                        selected
                          ? 'bg-[#131327] text-white border-[#131327]'
                          : 'bg-white text-[#121212] border-[#dcd8cf] hover:border-[#121212]'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="font-editorial text-base font-bold">{item.label}</p>
                        <p className={`text-[11px] leading-snug ${selected ? 'text-white/75' : 'text-[#6f6f6f]'}`}>
                          {item.desc}
                        </p>
                      </div>
                      <p className={`text-[10.5px] font-semibold leading-snug ${selected ? 'text-[#ffd0cc]' : 'text-[#0f6e6a]'}`}>
                        {item.perks}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Submission Form */}
              <form
                onSubmit={handleSubmitVerification}
                className="p-6 bg-white border border-[#121212] space-y-5"
              >
                <div className="border-b border-[#dcd8cf] pb-3">
                  <h2 className="font-editorial text-xl font-bold text-[#121212]">
                    提交「{PERSONA_LABELS[personaType]}」核验资料
                  </h2>
                  <p className="text-xs text-[#6f6f6f] mt-1">
                    资料仅用于后台研究编辑部人工核验，不会向其他用户公开您的工作邮箱。
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                    <span>所属公司 / 机构名称（必填）</span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={org}
                      onChange={(e) => setOrg(e.target.value)}
                      placeholder="例如：星辰前沿科技基金 / 脉冲智能"
                      className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                    />
                  </label>

                  <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                    <span>职位 / 头衔（必填）</span>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="例如：创始人 / 投资副总裁 / 首席架构师"
                      className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                    />
                  </label>
                </div>

                {/* Required Business Card Credential Section */}
                <div className="p-4 bg-[#f7f5f0] border border-[#121212] border-l-[4px] border-l-[#e3120b] space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#121212]">
                      <CreditCard className="w-4 h-4 text-[#e3120b]" />
                      <span>个人名片（必填 · 核验核心凭证）</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#e3120b]">
                      上传名片照片/PDF 或填写电子名片链接，至少填一项
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 text-xs">
                      <span className="block font-bold text-[#121212]">
                        方式一：上传名片图片 / PDF（≤ 5MB）
                      </span>
                      <label className="flex items-center justify-center gap-2 px-3 py-2 border border-dashed border-[#121212] bg-white hover:border-[#e3120b] text-xs font-semibold text-[#3f3f3f] cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#e3120b]" />
                        <span className="truncate">
                          {businessCardFile
                            ? `${businessCardFile.name} (${Math.max(1, Math.round(businessCardFile.size / 1024))} KB)`
                            : '点击选择 PNG / JPG / WEBP / PDF 名片文件'}
                        </span>
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
                          onChange={handleBusinessCardFileChange}
                          className="sr-only"
                        />
                      </label>
                      {businessCardFile && (
                        <button
                          type="button"
                          onClick={() => setBusinessCardFile(null)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#e3120b] hover:underline cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>移除已选名片文件</span>
                        </button>
                      )}
                    </div>

                    <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                      <span>方式二：电子名片 / LinkedIn / 飞书名片链接（https://）</span>
                      <input
                        type="url"
                        value={businessCardUrl}
                        onChange={(e) => setBusinessCardUrl(e.target.value)}
                        placeholder="https://card.example.com/your-business-card"
                        className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                    <span>企业 / 机构工作邮箱（选填，提高核验速度）</span>
                    <input
                      type="email"
                      value={workEmail}
                      onChange={(e) => setWorkEmail(e.target.value)}
                      placeholder="name@organization.com"
                      className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                    />
                  </label>

                  <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                    <span>公开主页 / 官网团队页链接（选填，须以 https:// 开头）</span>
                    <input
                      type="url"
                      value={proofUrl}
                      onChange={(e) => setProofUrl(e.target.value)}
                      placeholder="https://company.com/team/your-profile"
                      className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>长期关注赛道（必填）</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={focusTracks}
                    onChange={(e) => setFocusTracks(e.target.value)}
                    placeholder="例如：AI Coding、推理基础设施、医疗垂直 SaaS"
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>专业背景与项目经历简述（10-600 字，必填）</span>
                  <textarea
                    required
                    minLength={10}
                    maxLength={600}
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="请简要说明您的行业经验、代表项目或投资/研究方向，帮助编辑部快速核验..."
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#dcd8cf]">
                  <span className="text-xs text-[#6f6f6f]">
                    提交后管理员可在 Inkstone 后台「会员与积分」直接审批。
                  </span>
                  <button
                    type="submit"
                    disabled={busyAction === 'verify'}
                    className="px-6 py-2.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
                  >
                    {busyAction === 'verify' ? '正在提交...' : '提交身份认证申请'}
                  </button>
                </div>
              </form>

              {/* Verification Request History */}
              {(wallet?.verificationRequests.length ?? 0) > 0 && (
                <section className="space-y-3">
                  <h3 className="font-editorial text-lg font-bold text-[#121212]">
                    历史认证申请记录
                  </h3>
                  <div className="border-t border-[#121212] divide-y divide-[#dcd8cf] bg-white text-xs">
                    {wallet!.verificationRequests.map((req) => (
                      <div key={req.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#121212]">
                              {PERSONA_LABELS[req.personaType]} · {req.organization}（{req.title}）
                            </span>
                            <span
                              className={`px-1.5 py-0.5 font-bold text-[10.5px] ${
                                req.status === 'APPROVED'
                                  ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                                  : req.status === 'REJECTED'
                                    ? 'bg-[#fdeceb] text-[#e3120b]'
                                    : 'bg-[#fdf6dd] text-[#8a6d1d]'
                              }`}
                            >
                              {req.status === 'APPROVED'
                                ? '已通过'
                                : req.status === 'REJECTED'
                                  ? '已退回'
                                  : '审核中'}
                            </span>
                            {(req.businessCardFileName || req.businessCardUrl) && (
                              <span className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf] text-[10.5px] font-semibold text-[#0f6e6a]">
                                已附名片凭证
                              </span>
                            )}
                          </div>
                          {req.reviewNote && (
                            <p className="text-[#555555]">编辑部审核意见：{req.reviewNote}</p>
                          )}
                        </div>
                        <span className="font-data text-[#6f6f6f]">{req.submittedAt}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* TAB 3: Company Tips & Evidence Corrections */}
          {subTab === 'tips' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleSubmitTip}
                className="lg:col-span-7 p-6 bg-white border border-[#121212] space-y-4"
              >
                <div className="border-b border-[#dcd8cf] pb-3">
                  <h2 className="font-editorial text-xl font-bold text-[#121212]">
                    提交新融资公司线索或论断纠错
                  </h2>
                  <p className="text-xs text-[#6f6f6f] mt-1">
                    经编辑部核验并采纳入库：推荐未收录高成长公司奖 +{TIP_NEW_COMPANY_REWARD} 积分，已有档案证据纠错奖 +{TIP_CORRECTION_REWARD} 积分。
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {[
                    {
                      id: 'NEW_COMPANY' as const,
                      label: `推荐新公司线索 (+${TIP_NEW_COMPANY_REWARD}分)`,
                    },
                    {
                      id: 'EVIDENCE_CORRECTION' as const,
                      label: `已有档案纠错 (+${TIP_CORRECTION_REWARD}分)`,
                    },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTipKind(opt.id)}
                      className={`px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                        tipKind === opt.id
                          ? 'bg-[#121212] text-white border-[#121212]'
                          : 'bg-white text-[#3f3f3f] border-[#dcd8cf] hover:border-[#121212]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>目标公司名称（必填）</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={tipCompanyName}
                    onChange={(e) => setTipCompanyName(e.target.value)}
                    placeholder="例如：Cerebras Systems / Cursor"
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>一手信源网址（选填，须以 https:// 开头）</span>
                  <input
                    type="url"
                    value={tipSourceUrl}
                    onChange={(e) => setTipSourceUrl(e.target.value)}
                    placeholder="https://example.com/blog/series-b-announcement"
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>线索摘要 / 纠错详情（10-1200 字，必填）</span>
                  <textarea
                    required
                    minLength={10}
                    maxLength={1200}
                    rows={4}
                    value={tipSummary}
                    onChange={(e) => setTipSummary(e.target.value)}
                    placeholder="请描述最新融资动态、定价调整细节、或需要修正的具体论断与客观依据..."
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busyAction === 'tip'}
                  className="px-6 py-2.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === 'tip' ? '正在提交...' : '提交至研究编辑部'}
                </button>
              </form>

              <section className="lg:col-span-5 space-y-3">
                <h3 className="font-editorial text-lg font-bold text-[#121212]">
                  我提交的线索记录 ({wallet?.tips.length ?? 0})
                </h3>
                {(wallet?.tips.length ?? 0) === 0 ? (
                  <div className="p-8 border border-dashed border-[#dcd8cf] text-center text-xs text-[#6f6f6f]">
                    暂未提交线索或纠错记录。欢迎向编辑部提供一手融资与定价线索赚取积分。
                  </div>
                ) : (
                  <div className="border-t border-[#121212] divide-y divide-[#dcd8cf] bg-white">
                    {wallet!.tips.map((tip) => (
                      <div key={tip.id} className="p-4 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#121212]">{tip.companyName}</span>
                          <span
                            className={`px-1.5 py-0.5 font-bold text-[10.5px] ${
                              tip.status === 'ADOPTED'
                                ? 'bg-[#ebf5f4] text-[#0f6e6a]'
                                : tip.status === 'ARCHIVED'
                                  ? 'bg-[#f1efe9] text-[#6f6f6f]'
                                  : 'bg-[#fdf6dd] text-[#8a6d1d]'
                            }`}
                          >
                            {tip.status === 'ADOPTED'
                              ? `已采纳 +${tip.rewardPoints}分`
                              : tip.status === 'ARCHIVED'
                                ? '已归档'
                                : '审核中'}
                          </span>
                        </div>
                        <p className="text-[#555555] leading-relaxed">{tip.summary}</p>
                        <div className="flex items-center justify-between text-[11px] text-[#777777] font-data">
                          <span>{tip.tipKind === 'NEW_COMPANY' ? '新公司线索' : '证据纠错'}</span>
                          <span>{tip.createdAt}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB: Member Center Suggestion Box (建议栏 · 提交立送 +10 积分) */}
          {subTab === 'suggestions' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" data-testid="member-suggestion-box">
              <form
                onSubmit={handleSubmitSuggestion}
                className="lg:col-span-7 p-6 bg-white border border-[#121212] border-t-[3px] border-t-[#e3120b] space-y-5"
              >
                <div className="border-b border-[#dcd8cf] pb-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="font-data text-[10.5px] font-bold uppercase tracking-wider text-[#e3120b]">
                      MEMBER SUGGESTION DESK · 会员中心建议栏
                    </p>
                    <h2 className="font-editorial text-xl font-bold text-[#121212] mt-0.5">
                      提一条好建议，立即送 +{SUGGESTION_REWARD_POINTS} 研究积分
                    </h2>
                    <p className="text-xs text-[#555555] mt-1 leading-relaxed">
                      吐槽一处别扭交互、催更某家还没上榜的硬科技黑马，或者点名想要的新功能——写满 8 个字，+{SUGGESTION_REWARD_POINTS} 积分直接打进钱包，不让你干等审批。
                    </p>
                  </div>
                  <div className="px-3 py-2 bg-[#f6f7f9] border border-[#dce0e6] shrink-0 text-right">
                    <p className="text-[10.5px] text-[#6f6f6f]">今日有奖名额</p>
                    <p className="font-data text-sm font-bold text-[#0c6b3a] mt-0.5">
                      剩 {wallet?.suggestionRewardQuota?.remainingRewardedToday ?? DAILY_SUGGESTION_REWARD_LIMIT} /{' '}
                      {wallet?.suggestionRewardQuota?.dailyLimit ?? DAILY_SUGGESTION_REWARD_LIMIT} 次
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-[#121212]">建议方向</span>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        'FEATURE',
                        'DATA_COVERAGE',
                        'UX_TYPOGRAPHY',
                        'BUG_FIX',
                        'OTHER',
                      ] as SuggestionCategory[]
                    ).map((cat) => {
                      const active = suggestionCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSuggestionCategory(cat)}
                          className={`px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#121212] text-white border-[#121212]'
                              : 'bg-[#f6f7f9] text-[#2d3340] border-[#dce0e6] hover:border-[#121212]'
                          }`}
                        >
                          {SUGGESTION_CATEGORY_LABELS[cat]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>一句话概括你的建议（2–80 字，必填）</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={suggestionTitle}
                    onChange={(e) => setSuggestionTitle(e.target.value)}
                    placeholder="例如：希望公司详情页支持一键对比两家光芯片参数"
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <div className="flex items-center justify-between">
                    <span>详细说明与使用场景（8–1000 字，必填）</span>
                    <span className="font-data text-[11px] font-normal text-[#6f6f6f]">
                      {suggestionContent.trim().length} / 1000 字
                    </span>
                  </div>
                  <textarea
                    required
                    minLength={8}
                    maxLength={1000}
                    rows={4}
                    value={suggestionContent}
                    onChange={(e) => setSuggestionContent(e.target.value)}
                    placeholder="说说你在什么场景下卡住了，或者想看哪家欧美/日韩/中国硬科技公司的深度拆解，越具体越好改..."
                    className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#dcd8cf]">
                  <p className="text-[11.5px] text-[#6f6f6f]">
                    每天前 {DAILY_SUGGESTION_REWARD_LIMIT} 条有效建议各奖{' '}
                    <strong className="font-data text-[#0c6b3a]">+{SUGGESTION_REWARD_POINTS} 分</strong>
                    （上限 +{DAILY_SUGGESTION_REWARD_LIMIT * SUGGESTION_REWARD_POINTS} 分/日），超出后仍可继续建言。
                  </p>
                  <button
                    type="submit"
                    disabled={busyAction === 'suggestion'}
                    className="inline-flex items-center gap-1.5 px-6 py-2.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>
                      {busyAction === 'suggestion'
                        ? '正在提交并入账...'
                        : `提交建议 · 立得 +${SUGGESTION_REWARD_POINTS} 积分`}
                    </span>
                  </button>
                </div>
              </form>

              <section className="lg:col-span-5 space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-editorial text-lg font-bold text-[#121212]">
                    我的建言记录 ({wallet?.suggestions?.length ?? 0})
                  </h3>
                  <span className="font-data text-[11px] text-[#6f6f6f]">
                    累计已获 +
                    {(wallet?.suggestions ?? []).reduce((acc, s) => acc + s.rewardPoints, 0)} 分
                  </span>
                </div>

                {(wallet?.suggestions?.length ?? 0) === 0 ? (
                  <div className="p-8 border border-dashed border-[#dcd8cf] bg-[#f6f7f9] text-center space-y-2 text-xs text-[#555555]">
                    <p className="font-semibold text-[#121212]">还没写过第一条建议？</p>
                    <p className="leading-relaxed">
                      哪怕只是吐槽某个按钮藏太深，或者想催更某家刚融了 B 轮的芯片公司，左侧写几句提交，+{SUGGESTION_REWARD_POINTS} 研究积分立刻到账。
                    </p>
                  </div>
                ) : (
                  <div className="border-t-2 border-[#121212] divide-y divide-[#dcd8cf] bg-white">
                    {(wallet?.suggestions ?? []).map((sug) => (
                      <article key={sug.id} className="p-4 space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-[#121212] leading-snug">{sug.title}</h4>
                          <span
                            className={`font-data text-[11px] font-bold shrink-0 px-1.5 py-0.5 ${
                              sug.rewardPoints > 0
                                ? 'bg-[#ebf5f4] text-[#0c6b3a]'
                                : 'bg-[#f6f7f9] text-[#6f6f6f]'
                            }`}
                          >
                            {sug.rewardPoints > 0 ? `+${sug.rewardPoints} 分已到账` : '已收录'}
                          </span>
                        </div>
                        <p className="text-[#3f3f3f] leading-relaxed">{sug.content}</p>
                        <div className="flex items-center justify-between text-[11px] text-[#6f6f6f] font-data pt-1">
                          <span>{SUGGESTION_CATEGORY_LABELS[sug.category] || sug.category}</span>
                          <span>{sug.createdAt}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 4: Append-Only Points Ledger + Custom RAG Reports Archive */}
          {subTab === 'ledger' && (
            <div className="space-y-8">
              {/* Custom RAG Archive */}
              {(wallet?.customRagReports.length ?? 0) > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#e3120b]" />
                    <h2 className="font-editorial text-xl font-bold text-[#121212]">
                      我的定制 AI RAG 研报归档 ({wallet!.customRagReports.length})
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {wallet!.customRagReports.map((rep) => (
                      <article
                        key={rep.id}
                        className="p-4 bg-[#fcfbf8] border border-[#dcd8cf] border-t-[2px] border-t-[#121212] space-y-2"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenCompany(rep.companySlug)}
                            className="font-editorial text-base font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                          >
                            {rep.companyName}
                          </button>
                          <span className="font-data text-[11px] text-[#6f6f6f]">
                            {rep.costPoints > 0 ? `消耗 ${rep.costPoints} 分` : '机构免扣'} · {rep.createdAt}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#3f3f3f]">研究问题：{rep.query}</p>
                        <p className="text-xs text-[#555555] leading-relaxed line-clamp-3">
                          {rep.executiveSummary}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* Append-only Points Ledger */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#121212]" />
                    <h2 className="font-editorial text-xl font-bold text-[#121212]">
                      积分收支流水账本 ({wallet?.ledger.length ?? 0})
                    </h2>
                  </div>
                  <span className="text-xs font-data text-[#6f6f6f]">
                    所有积分变动均由服务端原子记账并留存审计记录
                  </span>
                </div>

                {(wallet?.ledger.length ?? 0) === 0 ? (
                  <div className="p-10 border border-dashed border-[#dcd8cf] text-center text-xs text-[#6f6f6f]">
                    暂无积分收支记录。点击「积分任务与积分包」完成今日首次签到即可入账 +{DAILY_CHECKIN_POINTS} 积分。
                  </div>
                ) : (
                  <div className="border-t-2 border-[#121212] bg-white divide-y divide-[#dcd8cf]">
                    {wallet!.ledger.map((row) => (
                      <div
                        key={row.id}
                        className="py-3.5 px-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 bg-[#f7f5f0] border border-[#dcd8cf] font-semibold text-[10.5px] text-[#3f3f3f]">
                              {LEDGER_CATEGORY_LABELS[row.category] || row.category}
                            </span>
                            <span className="font-semibold text-[#121212]">{row.title}</span>
                          </div>
                          <p className="font-data text-[11px] text-[#777777]">{row.createdAt}</p>
                        </div>

                        <div className="flex items-center gap-5 font-data shrink-0">
                          <span
                            className={`text-sm font-bold ${
                              row.delta > 0 ? 'text-[#0c6b3a]' : 'text-[#e3120b]'
                            }`}
                          >
                            {row.delta > 0 ? `+${row.delta}` : row.delta}
                          </span>
                          <span className="text-[#6f6f6f] w-24 text-right">
                            余额 {row.balanceAfter.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Unlocked Deep Reports Quick Chips */}
              {user.unlockedDeepReports.length > 0 && (
                <section className="space-y-2.5 pt-2 border-t border-[#dcd8cf]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6f6f6f]">
                    已永久解锁 10 段深度拆解的公司 ({user.unlockedDeepReports.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {user.unlockedDeepReports.map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => onOpenCompany(slug)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#f7f5f0] border border-[#dcd8cf] hover:border-[#e3120b] hover:text-[#e3120b] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0c6b3a]" />
                        <span>{slug}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
