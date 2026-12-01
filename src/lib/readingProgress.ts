export interface ReadingProgressMetrics {
  /** Current vertical scroll offset of the window (px). */
  scrollY: number;
  /** Document-relative top offset of the article container (px). */
  articleTop: number;
  /** Total height of the article container (px). */
  articleHeight: number;
  /** Current browser viewport height (px). */
  viewportHeight: number;
  /** Optional sticky header height subtracted from start position (px). */
  stickyOffset?: number;
}

/**
 * Computes a clamped reading progress percentage (0..100) for a long-form article.
 * - Returns 0 when at or above the start of the article.
 * - Reaches 100 as soon as the bottom of the article enters the viewport.
 * - Handles short articles (that fit entirely inside one viewport) cleanly.
 */
export function calculateReadingProgress(metrics: ReadingProgressMetrics): number {
  const { scrollY, articleTop, articleHeight, viewportHeight, stickyOffset = 0 } = metrics;

  if (!Number.isFinite(articleHeight) || articleHeight <= 0) {
    return 0;
  }

  const safeScrollY = Math.max(0, Number.isFinite(scrollY) ? scrollY : 0);
  const safeViewport = Math.max(1, Number.isFinite(viewportHeight) ? viewportHeight : 1);
  const startY = Math.max(0, articleTop - stickyOffset);
  const endY = articleTop + articleHeight - safeViewport;
  const scrollableDistance = endY - startY;

  if (scrollableDistance <= 0) {
    // Article fits entirely within a single viewport
    return safeScrollY > 0 ? 100 : 0;
  }

  const rawRatio = (safeScrollY - startY) / scrollableDistance;
  const clamped = Math.max(0, Math.min(1, rawRatio));
  return Math.round(clamped * 1000) / 10;
}

export function formatReadingProgressStatus(progress: number, locale: 'zh' | 'en'): string {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  if (pct >= 100) {
    return locale === 'en' ? '100% · Completed' : '100% · 已读完';
  }
  return locale === 'en' ? `${pct}% read` : `已读 ${pct}%`;
}

/**
 * Computes a frame-rate-independent exponential smoothing factor for a frame delta (ms).
 * Ensures smooth ~180ms convergence across 10fps, 60fps, and 120fps displays.
 */
export function computeTimeNormalizedFactor(dtMs: number, timeConstantMs = 60): number {
  if (!Number.isFinite(dtMs) || dtMs <= 0) return 0.25;
  const safeTau = Math.max(10, timeConstantMs);
  const factor = 1 - Math.exp(-Math.min(dtMs, 500) / safeTau);
  return Math.max(0.08, Math.min(1, factor));
}

/**
 * Pure frame-stepped lerp for smooth reading progress interpolation.
 * Snaps cleanly to `target` once within `snapThreshold` so animation loops can terminate.
 */
export function stepSmoothedProgress(
  current: number,
  target: number,
  factor = 0.24,
  snapThreshold = 0.08,
): { value: number; settled: boolean } {
  const safeTarget = Math.max(0, Math.min(100, Number.isFinite(target) ? target : 0));
  const safeCurrent = Math.max(0, Math.min(100, Number.isFinite(current) ? current : 0));
  const diff = safeTarget - safeCurrent;

  if (Math.abs(diff) <= snapThreshold) {
    return { value: safeTarget, settled: true };
  }

  const next = safeCurrent + diff * Math.max(0.05, Math.min(1, factor));
  const clamped = Math.max(0, Math.min(100, Math.round(next * 100) / 100));
  return {
    value: clamped,
    settled: Math.abs(safeTarget - clamped) <= snapThreshold,
  };
}
