import type {
  AdminCommentFilter,
  AdminManagedComment,
  CommentGovernanceMetrics,
  CommentRiskLevel,
  CompanyAnnotation,
  CompanyDiscussionTopic,
} from '../types/starace';

const SPAM_AD_PATTERNS: Array<{ pattern: RegExp; label: string; severity: 'HIGH' | 'MEDIUM' }> = [
  { pattern: /(加微信|加\s*v\b|vx[:：\s]*[a-z0-9_-]{3,}|微信号|扫码领|私聊领|免费领资料)/i, label: '疑似引流/私域广告', severity: 'HIGH' },
  { pattern: /(代刷|刷单|外挂|博彩|返利群|兼职日结|稳赚不赔|内幕荐股)/i, label: '高风险灰产/违规引流词', severity: 'HIGH' },
  { pattern: /(傻逼|蠢货|垃圾公司骗钱|滚蛋|去死|白痴)/i, label: '疑似人身攻击/不当言论', severity: 'HIGH' },
  { pattern: /(https?:\/\/\S{8,}|www\.\S{6,})/i, label: '含外部未核验链接', severity: 'MEDIUM' },
  { pattern: /(.)\1{6,}/, label: '疑似重复字符灌水', severity: 'MEDIUM' },
];

export function evaluateCommentGovernance(
  content: string,
  extraText?: string,
): { riskLevel: CommentRiskLevel; riskFlags: string[] } {
  const combined = `${extraText || ''} ${content || ''}`.trim();
  const flags: string[] = [];
  let highCount = 0;
  let mediumCount = 0;

  for (const rule of SPAM_AD_PATTERNS) {
    if (rule.pattern.test(combined)) {
      flags.push(rule.label);
      if (rule.severity === 'HIGH') highCount += 1;
      else mediumCount += 1;
    }
  }

  const trimmed = (content || '').trim();
  if (trimmed.length > 0 && trimmed.length < 5) {
    flags.push('内容过短（低信息密度）');
    mediumCount += 1;
  }

  if (highCount > 0) {
    return { riskLevel: 'HIGH', riskFlags: flags };
  }
  if (mediumCount > 0) {
    return { riskLevel: 'MEDIUM', riskFlags: flags };
  }
  return { riskLevel: 'LOW', riskFlags: [] };
}

export function toAdminManagedCommentFromAnnotation(ann: CompanyAnnotation): AdminManagedComment {
  const governance = evaluateCommentGovernance(ann.comment, ann.quoteText);
  return {
    id: ann.id,
    kind: 'ANNOTATION',
    companySlug: ann.companySlug,
    companyName: ann.companyName,
    authorId: ann.authorId,
    authorName: ann.authorName,
    authorBadge: ann.authorBadge,
    quoteText: ann.quoteText,
    anchorLabel: ann.anchorLabel,
    content: ann.comment,
    status: ann.status,
    pinned: Boolean(ann.pinned),
    isEditorialPick: Boolean(ann.isEditorialPick),
    moderationNote: ann.moderationNote,
    likeCount: ann.likedByUserIds?.length ?? 0,
    replyCount: ann.replies.length,
    riskLevel: governance.riskLevel,
    riskFlags: governance.riskFlags,
    createdAt: ann.createdAt,
    updatedAt: ann.updatedAt || ann.createdAt,
  };
}

export function toAdminManagedCommentFromDiscussion(
  topic: CompanyDiscussionTopic,
): AdminManagedComment {
  const governance = evaluateCommentGovernance(topic.content, topic.title);
  return {
    id: topic.id,
    kind: 'DISCUSSION',
    companySlug: topic.companySlug,
    companyName: topic.companyName,
    authorId: topic.authorId,
    authorName: topic.authorName,
    authorBadge: topic.authorBadge,
    title: topic.title,
    tag: topic.tag,
    content: topic.content,
    status: topic.status,
    pinned: Boolean(topic.pinned),
    isEditorialPick: Boolean(topic.isEditorialPick),
    moderationNote: topic.moderationNote,
    likeCount: topic.likedByUserIds?.length ?? 0,
    replyCount: topic.replies.length,
    riskLevel: governance.riskLevel,
    riskFlags: governance.riskFlags,
    createdAt: topic.createdAt,
    updatedAt: topic.updatedAt || topic.createdAt,
  };
}

export function filterAndSortAdminComments(
  comments: AdminManagedComment[],
  filter: AdminCommentFilter = {},
): AdminManagedComment[] {
  const q = (filter.query || '').trim().toLowerCase();
  return comments
    .filter((c) => {
      if (filter.companySlug && filter.companySlug !== 'ALL' && c.companySlug !== filter.companySlug) {
        return false;
      }
      if (filter.authorId && filter.authorId !== 'ALL' && c.authorId !== filter.authorId) {
        return false;
      }
      if (filter.status && filter.status !== 'ALL' && c.status !== filter.status) {
        return false;
      }
      if (filter.kind && filter.kind !== 'ALL' && c.kind !== filter.kind) {
        return false;
      }
      if (filter.pinnedOnly && !c.pinned) {
        return false;
      }
      if (filter.flaggedOnly && c.riskLevel === 'LOW') {
        return false;
      }
      if (q) {
        const haystack = [
          c.companyName,
          c.companySlug,
          c.authorName,
          c.authorBadge,
          c.title || '',
          c.quoteText || '',
          c.anchorLabel || '',
          c.content,
          c.moderationNote || '',
          c.riskFlags.join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const effectiveRiskRank = (item: AdminManagedComment): number => {
        if (item.status !== 'ACTIVE') return 3;
        if (item.riskLevel === 'HIGH') return 0;
        if (item.riskLevel === 'MEDIUM') return 1;
        return 2;
      };
      const rankDiff = effectiveRiskRank(a) - effectiveRiskRank(b);
      if (rankDiff !== 0) return rankDiff;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

export function computeCommentGovernanceMetrics(
  allComments: AdminManagedComment[],
): CommentGovernanceMetrics {
  let active = 0;
  let hidden = 0;
  let pinned = 0;
  let flaggedHigh = 0;
  let flaggedMedium = 0;
  let activeRiskPenalty = 0;

  const companyMap = new Map<string, { slug: string; name: string; count: number; flaggedCount: number }>();
  const userMap = new Map<string, { userId: string; name: string; count: number; flaggedCount: number }>();

  for (const c of allComments) {
    if (c.status === 'ACTIVE') active += 1;
    else hidden += 1;
    if (c.pinned) pinned += 1;
    const isFlagged = c.riskLevel !== 'LOW';
    if (c.riskLevel === 'HIGH') {
      flaggedHigh += 1;
      if (c.status === 'ACTIVE') activeRiskPenalty += 14;
    } else if (c.riskLevel === 'MEDIUM') {
      flaggedMedium += 1;
      if (c.status === 'ACTIVE') activeRiskPenalty += 5;
    }

    const comp = companyMap.get(c.companySlug) || {
      slug: c.companySlug,
      name: c.companyName,
      count: 0,
      flaggedCount: 0,
    };
    comp.count += 1;
    if (isFlagged) comp.flaggedCount += 1;
    companyMap.set(c.companySlug, comp);

    const usr = userMap.get(c.authorId) || {
      userId: c.authorId,
      name: c.authorName,
      count: 0,
      flaggedCount: 0,
    };
    usr.count += 1;
    if (isFlagged) usr.flaggedCount += 1;
    userMap.set(c.authorId, usr);
  }

  const healthScore =
    allComments.length === 0 ? 100 : Math.max(0, Math.min(100, Math.round(100 - activeRiskPenalty)));

  return {
    total: allComments.length,
    active,
    hidden,
    pinned,
    flaggedHigh,
    flaggedMedium,
    uniqueCompanies: companyMap.size,
    uniqueUsers: userMap.size,
    healthScore,
    topCompanies: Array.from(companyMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    topUsers: Array.from(userMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
  };
}

export function extractCommentFacets(allComments: AdminManagedComment[]): {
  companyOptions: Array<{ slug: string; name: string; count: number }>;
  userOptions: Array<{ userId: string; name: string; count: number }>;
} {
  const companyMap = new Map<string, { slug: string; name: string; count: number }>();
  const userMap = new Map<string, { userId: string; name: string; count: number }>();

  for (const c of allComments) {
    const comp = companyMap.get(c.companySlug) || {
      slug: c.companySlug,
      name: c.companyName,
      count: 0,
    };
    comp.count += 1;
    companyMap.set(c.companySlug, comp);

    const usr = userMap.get(c.authorId) || {
      userId: c.authorId,
      name: c.authorName,
      count: 0,
    };
    usr.count += 1;
    userMap.set(c.authorId, usr);
  }

  return {
    companyOptions: Array.from(companyMap.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    ),
    userOptions: Array.from(userMap.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    ),
  };
}
