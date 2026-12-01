import type { CompanyAnnotation, SignalRecord } from '../types/starace';

export interface HighlightSegment {
  text: string;
  annotation?: CompanyAnnotation;
}

/**
 * Splits a plain text paragraph into safe non-overlapping React text segments
 * based on exact quote matches from active e-book annotations.
 * Pure & deterministic — zero HTML injection risk.
 */
export function segmentTextWithAnnotations(
  text: string,
  annotations: CompanyAnnotation[],
): HighlightSegment[] {
  if (!text || annotations.length === 0) {
    return [{ text }];
  }

  // Find earliest non-overlapping exact matches (prefer longer quotes on ties)
  const candidates = annotations
    .filter((a) => a.status === 'ACTIVE' && a.quoteText.trim().length >= 2)
    .map((a) => {
      const q = a.quoteText.trim();
      const idx = text.indexOf(q);
      return idx >= 0 ? { start: idx, end: idx + q.length, annotation: a } : null;
    })
    .filter((m): m is { start: number; end: number; annotation: CompanyAnnotation } => m !== null)
    .sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));

  if (candidates.length === 0) {
    return [{ text }];
  }

  const chosen: Array<{ start: number; end: number; annotation: CompanyAnnotation }> = [];
  let cursor = 0;
  for (const m of candidates) {
    if (m.start >= cursor) {
      chosen.push(m);
      cursor = m.end;
    }
  }

  const segments: HighlightSegment[] = [];
  let pos = 0;
  for (const m of chosen) {
    if (m.start > pos) {
      segments.push({ text: text.slice(pos, m.start) });
    }
    segments.push({
      text: text.slice(m.start, m.end),
      annotation: m.annotation,
    });
    pos = m.end;
  }
  if (pos < text.length) {
    segments.push({ text: text.slice(pos) });
  }
  return segments;
}

const SIGNAL_TYPE_ZH: Record<string, string> = {
  FUNDING: '融资进展',
  PRICING_CHANGE: '定价变动',
  PRODUCT_LAUNCH: '产品发布',
  PARTNERSHIP: '生态合作',
  CUSTOMER_WIN: '客户落地',
  COMPLIANCE: '合规认证',
  HIRING: '核心招聘',
};

/**
 * Deduplicates noisy raw signals, enriches terse/blank summaries, and round-robin
 * interleaves across companies so the vertical news ticker stays diverse & readable.
 */
export function buildCuratedTickerSignals(
  signals: SignalRecord[],
  followedSlugs: Set<string>,
  companyOneLiners: Map<string, string>,
  limit = 12,
): SignalRecord[] {
  const seen = new Set<string>();
  const followedBuckets = new Map<string, SignalRecord[]>();
  const otherBuckets = new Map<string, SignalRecord[]>();

  for (const sig of signals) {
    const cleanSummary = (sig.summary || '').trim();
    const dedupKey = `${sig.companySlug}|${sig.signalType}|${sig.detectedAt.slice(0, 10)}|${cleanSummary.slice(0, 24).toLowerCase()}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const typeLabel = SIGNAL_TYPE_ZH[sig.signalType] || sig.signalType;
    const enrichedSummary =
      cleanSummary.length >= 12
        ? cleanSummary
        : cleanSummary.length > 0
          ? `${typeLabel}更新（${cleanSummary}）· ${companyOneLiners.get(sig.companySlug) || '点击查看核验原文与商业模式影响'}`
          : `${sig.companyName} 确认新增「${typeLabel}」公开信号 · ${companyOneLiners.get(sig.companySlug) || '点击进入公司详情核验最新证据'}`;

    const enriched: SignalRecord = { ...sig, summary: enrichedSummary };
    const targetMap = followedSlugs.has(sig.companySlug) ? followedBuckets : otherBuckets;
    const list = targetMap.get(sig.companySlug) || [];
    list.push(enriched);
    targetMap.set(sig.companySlug, list);
  }

  const interleave = (buckets: Map<string, SignalRecord[]>): SignalRecord[] => {
    const out: SignalRecord[] = [];
    const queues = Array.from(buckets.values());
    let added = true;
    while (added && out.length < limit * 2) {
      added = false;
      for (const q of queues) {
        const next = q.shift();
        if (next) {
          out.push(next);
          added = true;
        }
      }
    }
    return out;
  };

  return [...interleave(followedBuckets), ...interleave(otherBuckets)].slice(0, limit);
}
