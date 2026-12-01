import type {
  MembershipTier,
  PersonaType,
  PointsLedgerCategory,
  PointsPack,
  SuggestionCategory,
  UserRole,
  VerificationStatus,
} from '../types/starace';

export const DEEP_REPORT_UNLOCK_COST = 50;
export const CUSTOM_RAG_REPORT_COST = 100;
export const DAILY_CHECKIN_POINTS = 10;
export const STREAK_7_BONUS = 30;
export const VERIFICATION_APPROVAL_REWARD = 150;
export const UPVOTE_AUTHOR_REWARD = 5;
export const EDITORIAL_PICK_REWARD = 40;
export const TIP_NEW_COMPANY_REWARD = 100;
export const TIP_CORRECTION_REWARD = 60;
export const SUGGESTION_REWARD_POINTS = 10;
export const DAILY_SUGGESTION_REWARD_LIMIT = 3;
export const INVITE_REFERRER_REWARD = 80;
export const INVITE_NEW_USER_REWARD = 40;
export const MONTHLY_PLAN_BONUS_POINTS = 300;
export const ANNUAL_PLAN_BONUS_POINTS = 4000;
export const DAILY_INTERACTION_POINTS_CAP = 100;

export const SUGGESTION_CATEGORY_LABELS: Record<SuggestionCategory, string> = {
  FEATURE: '功能新想法',
  DATA_COVERAGE: '公司与数据催更',
  UX_TYPOGRAPHY: '排版与阅读体验',
  BUG_FIX: '问题反馈 / 抓虫',
  OTHER: '其他建议',
};

export const PERSONA_LABELS: Record<PersonaType, string> = {
  READER: '普通读者',
  FOUNDER: '创业者',
  INVESTOR: '投资人',
  EXPERT: '产业专家',
  INSTITUTION: '机构合伙人',
  ANALYST: '行业研究员',
};

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  UNVERIFIED: '未认证',
  PENDING: '审核中',
  VERIFIED: '已认证',
  REJECTED: '已退回',
};

export const LEDGER_CATEGORY_LABELS: Record<PointsLedgerCategory, string> = {
  CHECKIN: '每日签到',
  VERIFICATION: '身份认证奖励',
  INTERACTION_LIKE: '互动获赞奖励',
  EDITORIAL_PICK: '编辑部精选奖励',
  TIP_ADOPTED: '线索 / 纠错入库',
  SUGGESTION_REWARD: '产品建议奖励',
  SUBSCRIPTION_BONUS: '会员订阅赠送',
  POINTS_PACK: '积分包充值',
  INVITE_REWARD: '好友邀请奖励',
  DEEP_REPORT_UNLOCK: '解锁深度拆解全文',
  CUSTOM_RAG_REPORT: '生成定制 RAG 研报',
  ADMIN_ADJUST: '后台人工调账',
};

export const POINTS_PACKS: PointsPack[] = [
  {
    code: 'PACK_300',
    name: '体验积分包',
    points: 300,
    amountCny: 29,
    subtitle: '可解锁 6 篇深度拆解或 3 篇定制 RAG 研报',
  },
  {
    code: 'PACK_1200',
    name: '研究进阶积分包',
    points: 1200,
    amountCny: 99,
    subtitle: '加赠 20% · 适合高频追踪赛道与深度研究',
    recommended: true,
  },
  {
    code: 'PACK_4000',
    name: '机构投研积分包',
    points: 4000,
    amountCny: 299,
    subtitle: '团队尽调与批量定制 RAG 专题最具性价比',
  },
];

export function computeAuthorBadge(user: {
  role: UserRole;
  membershipTier: MembershipTier;
  personaType: PersonaType;
  verificationStatus: VerificationStatus;
}): string {
  if (user.role === 'ADMIN') return '研究编辑部';
  if (user.verificationStatus === 'VERIFIED' && user.personaType !== 'READER') {
    return `认证${PERSONA_LABELS[user.personaType]}`;
  }
  return user.membershipTier === 'MEMBER' ? '正式会员' : '普通读者';
}

export function hasUnlimitedDeepReportAccess(user: {
  role: UserRole;
  personaType: PersonaType;
  verificationStatus: VerificationStatus;
}): boolean {
  if (user.role === 'ADMIN') return true;
  if (user.personaType === 'INSTITUTION' && user.verificationStatus === 'VERIFIED') {
    return true;
  }
  return false;
}

export function calculateCheckinReward(
  lastCheckinDate: string | null,
  todayStr: string,
  currentStreak: number,
): {
  alreadyCheckedIn: boolean;
  nextStreak: number;
  pointsAwarded: number;
  streakBonusTriggered: boolean;
} {
  if (lastCheckinDate === todayStr) {
    return {
      alreadyCheckedIn: true,
      nextStreak: currentStreak,
      pointsAwarded: 0,
      streakBonusTriggered: false,
    };
  }

  let isConsecutive = false;
  if (lastCheckinDate) {
    const prev = new Date(`${lastCheckinDate}T00:00:00Z`);
    const curr = new Date(`${todayStr}T00:00:00Z`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400_000);
    isConsecutive = diffDays === 1;
  }

  const nextStreak = isConsecutive ? currentStreak + 1 : 1;
  const streakBonusTriggered = nextStreak > 0 && nextStreak % 7 === 0;
  const pointsAwarded = DAILY_CHECKIN_POINTS + (streakBonusTriggered ? STREAK_7_BONUS : 0);

  return {
    alreadyCheckedIn: false,
    nextStreak,
    pointsAwarded,
    streakBonusTriggered,
  };
}

const VALID_SUGGESTION_CATEGORIES = new Set<SuggestionCategory>([
  'FEATURE',
  'DATA_COVERAGE',
  'UX_TYPOGRAPHY',
  'BUG_FIX',
  'OTHER',
]);

export function validateMemberSuggestionInput(input: {
  category?: string;
  title?: string;
  content?: string;
  pageContext?: string;
}): {
  category: SuggestionCategory;
  title: string;
  content: string;
  pageContext?: string;
} {
  const rawCat = String(input.category || 'FEATURE').toUpperCase() as SuggestionCategory;
  const category: SuggestionCategory = VALID_SUGGESTION_CATEGORIES.has(rawCat)
    ? rawCat
    : 'OTHER';

  const title = String(input.title || '').trim();
  const content = String(input.content || '').trim();
  const pageContext = input.pageContext ? String(input.pageContext).trim().slice(0, 80) : undefined;

  if (title.length < 2 || title.length > 80) {
    throw new Error('建议标题需要 2–80 个字，方便产品团队一眼看懂重点。');
  }
  if (content.length < 8 || content.length > 1000) {
    throw new Error('建议内容至少写满 8 个字（上限 1000 字），干货越足我们改得越快。');
  }
  const compact = content.replace(/\s+/g, '');
  if (compact.length >= 6 && new Set(compact).size <= 2) {
    throw new Error('这条建议看起来像键盘压到了——请写一点真实想法再拿积分吧。');
  }

  return { category, title, content, pageContext };
}

export function evaluateSuggestionReward(rewardedTodayCount: number): {
  eligible: boolean;
  rewardPoints: number;
  remainingRewardedToday: number;
} {
  const safeCount = Math.max(0, Math.floor(rewardedTodayCount));
  if (safeCount >= DAILY_SUGGESTION_REWARD_LIMIT) {
    return {
      eligible: false,
      rewardPoints: 0,
      remainingRewardedToday: 0,
    };
  }
  return {
    eligible: true,
    rewardPoints: SUGGESTION_REWARD_POINTS,
    remainingRewardedToday: Math.max(0, DAILY_SUGGESTION_REWARD_LIMIT - safeCount - 1),
  };
}

