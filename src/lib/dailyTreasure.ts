/**
 * Daily Treasure Company ("今日宝藏公司") Selection & Rotation Engine.
 *
 * Policy:
 * 1. Prioritize newly-mined companies (latest discovery window or freshly harvested
 *    funding announcements) that achieve a high composite investment score.
 * 2. If qualifying newly-mined high-score companies exist ("有新的公司就上新的"),
 *    surface them first, ranked by freshness & score.
 * 3. Otherwise ("没有就从历史库中轮换"), deterministically rotate through the
 *    high-scoring historical library based on the calendar day so each day
 *    presents a fresh top company and manual swaps step smoothly without repeats.
 */

import { computeCompositeScore } from './companyMetrics';
import type { KnowledgeCompanyNode } from '../types/starace';

export type DailyTreasureSource = 'NEW_DISCOVERY' | 'HISTORICAL_ROTATION';

export interface DailyTreasureCandidate {
  company: KnowledgeCompanyNode;
  score: number;
  source: DailyTreasureSource;
  announcedAt: string;
  ageDays: number | null;
  reasonZh: string;
  reasonEn: string;
}

export interface DailyTreasureSelectionResult {
  primary: DailyTreasureCandidate | null;
  queue: DailyTreasureCandidate[];
  hasNewDiscoveries: boolean;
  newDiscoveryCount: number;
  historicalPoolCount: number;
  dateKey: string;
}

export interface DailyTreasureOptions {
  /** Reference date (defaults to today) for deterministic daily rotation & freshness window. */
  referenceDate?: Date;
  /** Maximum age in days since `fundingAnnouncedAt` to qualify as a newly-mined discovery. Default: 90 days. */
  freshnessWindowDays?: number;
  /** Minimum composite score for newly-mined candidates to qualify as high-scoring. Default: 68. */
  minNewScore?: number;
  /** Minimum composite score for historical pool candidates. Default: 72. */
  minHistoricalScore?: number;
  /** Maximum number of historical companies in the daily rotation ring. Default: 36. */
  historicalPoolLimit?: number;
  /** Total queue size returned for user "换一家" browsing. Default: 18. */
  queueLimit?: number;
}

function parseDateToMs(raw?: string): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'UNKNOWN' || trimmed === '未披露') return null;
  // Support YYYY-MM-DD, YYYY-MM, YYYY
  let normalized = trimmed;
  if (/^\d{4}-\d{2}$/.test(trimmed)) {
    normalized = `${trimmed}-15`;
  } else if (/^\d{4}$/.test(trimmed)) {
    normalized = `${trimmed}-06-15`;
  }
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

function toUtcDayIndex(date: Date): number {
  const utcMs = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.floor(utcMs / 86_400_000);
}

function toDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isFreshBatch(batch?: string): boolean {
  if (!batch) return false;
  return /(WF-07|WF-06|WF-05|WF-00|LIVE|HARVEST|BATCH|GLOBAL_6REGION|NEW)/i.test(batch);
}

/**
 * Computes Today's Treasure queue:
 * - New high-scoring discoveries come FIRST ("有新的公司就上新的")
 * - Followed by date-rotated historical high-scoring library ("没有就从历史库中轮换")
 */
export function selectDailyTreasureQueue(
  companies: KnowledgeCompanyNode[],
  options: DailyTreasureOptions = {},
): DailyTreasureSelectionResult {
  const refDate = options.referenceDate ?? new Date();
  const dateKey = toDateKey(refDate);
  const dayIndex = toUtcDayIndex(refDate);

  if (!Array.isArray(companies) || companies.length === 0) {
    return {
      primary: null,
      queue: [],
      hasNewDiscoveries: false,
      newDiscoveryCount: 0,
      historicalPoolCount: 0,
      dateKey,
    };
  }

  const freshnessWindowDays = options.freshnessWindowDays ?? 90;
  const minNewScore = options.minNewScore ?? 68;
  const minHistoricalScore = options.minHistoricalScore ?? 72;
  const historicalPoolLimit = options.historicalPoolLimit ?? 36;
  const queueLimit = options.queueLimit ?? 18;

  const refMs = Date.UTC(refDate.getUTCFullYear(), refDate.getUTCMonth(), refDate.getUTCDate());

  // Enrich every company with composite score and recency age
  const enriched = companies.map((company) => {
    const score = computeCompositeScore(company);
    const announcedMs = parseDateToMs(company.fundingAnnouncedAt);
    let ageDays: number | null = null;
    if (announcedMs !== null) {
      const diff = Math.round((refMs - announcedMs) / 86_400_000);
      // Treat slightly future-dated or same-day announcements (within 14 days ahead) as 0 days old
      if (diff >= -14) {
        ageDays = Math.max(0, diff);
      }
    }
    const batchTaggedFresh = isFreshBatch(company.batch);
    const isWithinWindow = ageDays !== null && ageDays <= freshnessWindowDays;
    return {
      company,
      score,
      announcedMs: announcedMs ?? 0,
      ageDays,
      isNewlyMined: isWithinWindow || (batchTaggedFresh && ageDays !== null && ageDays <= freshnessWindowDays * 1.5),
    };
  });

  // 1. High-scoring newly-mined discoveries
  const newCandidatesRaw = enriched
    .filter((item) => item.isNewlyMined && item.score >= minNewScore)
    .sort((a, b) => {
      // Primary: higher score tiers first (bucketed by 4 pts so ultra-fresh top deals rise naturally)
      const scoreDiff = b.score - a.score;
      if (Math.abs(scoreDiff) >= 4) return scoreDiff;
      // Tie-breaker: fresher announcement first
      if (b.announcedMs !== a.announcedMs) return b.announcedMs - a.announcedMs;
      // Tie-breaker: more verified claims / funding signal
      return b.company.claimCount - a.company.claimCount || a.company.slug.localeCompare(b.company.slug);
    });

  // Rotate slightly within top-tier new discoveries only if there are many tied same-day items,
  // while keeping the absolute highest-scored newest discovery pinned at slot 0 when newly unearthed.
  const newCandidates: DailyTreasureCandidate[] = newCandidatesRaw.map((item) => {
    const announcedLabel = item.company.fundingAnnouncedAt?.slice(0, 10) || '近期';
    return {
      company: item.company,
      score: item.score,
      source: 'NEW_DISCOVERY',
      announcedAt: announcedLabel,
      ageDays: item.ageDays,
      reasonZh: `最新挖掘高分标的（${announcedLabel} 披露 · 综合 ${item.score} 分）`,
      reasonEn: `Freshly Mined High-Score Pick (${announcedLabel} · Score ${item.score})`,
    };
  });

  const newSlugSet = new Set(newCandidates.map((c) => c.company.slug));

  // 2. High-scoring historical library pool (excluding already-picked new discoveries)
  let historicalPoolRaw = enriched
    .filter((item) => !newSlugSet.has(item.company.slug) && item.score >= minHistoricalScore)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.company.claimCount - a.company.claimCount ||
        b.company.bmCoveragePct - a.company.bmCoveragePct ||
        a.company.slug.localeCompare(b.company.slug),
    )
    .slice(0, historicalPoolLimit);

  // Fallback if corpus is very small or scores are below threshold
  if (historicalPoolRaw.length === 0) {
    historicalPoolRaw = enriched
      .filter((item) => !newSlugSet.has(item.company.slug))
      .sort((a, b) => b.score - a.score || a.company.slug.localeCompare(b.company.slug))
      .slice(0, historicalPoolLimit);
  }

  // Deterministic calendar-day rotation over historical pool
  const rotatedHistorical: DailyTreasureCandidate[] = [];
  if (historicalPoolRaw.length > 0) {
    const startOffset = ((dayIndex % historicalPoolRaw.length) + historicalPoolRaw.length) % historicalPoolRaw.length;
    for (let i = 0; i < historicalPoolRaw.length; i += 1) {
      const item = historicalPoolRaw[(startOffset + i) % historicalPoolRaw.length];
      rotatedHistorical.push({
        company: item.company,
        score: item.score,
        source: 'HISTORICAL_ROTATION',
        announcedAt: item.company.fundingAnnouncedAt?.slice(0, 10) || '历史库',
        ageDays: item.ageDays,
        reasonZh: `历史高分库每日轮换（综合 ${item.score} 分 · ${dateKey}）`,
        reasonEn: `Daily Historical Rotation (Score ${item.score} · ${dateKey})`,
      });
    }
  }

  // Combine: new high-score discoveries FIRST, then date-rotated historical high-score pool
  const queue = [...newCandidates, ...rotatedHistorical].slice(0, queueLimit);

  return {
    primary: queue[0] ?? null,
    queue,
    hasNewDiscoveries: newCandidates.length > 0,
    newDiscoveryCount: newCandidates.length,
    historicalPoolCount: historicalPoolRaw.length,
    dateKey,
  };
}
