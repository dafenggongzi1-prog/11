import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateReadingProgress,
  computeTimeNormalizedFactor,
  formatReadingProgressStatus,
  stepSmoothedProgress,
} from './readingProgress';

test('calculateReadingProgress returns 0 at top, ~50 at midpoint, and 100 at article bottom', () => {
  const base = {
    articleTop: 120,
    articleHeight: 2800,
    viewportHeight: 900,
    stickyOffset: 60,
  };
  // startY = 60, endY = 120 + 2800 - 900 = 2020, scrollableDistance = 1960
  assert.equal(calculateReadingProgress({ ...base, scrollY: 0 }), 0);
  assert.equal(calculateReadingProgress({ ...base, scrollY: 60 }), 0);
  assert.equal(calculateReadingProgress({ ...base, scrollY: 1040 }), 50);
  assert.equal(calculateReadingProgress({ ...base, scrollY: 2020 }), 100);
  assert.equal(calculateReadingProgress({ ...base, scrollY: 3500 }), 100);
});

test('calculateReadingProgress handles short articles and zero/invalid heights safely', () => {
  assert.equal(
    calculateReadingProgress({
      scrollY: 0,
      articleTop: 100,
      articleHeight: 400,
      viewportHeight: 900,
      stickyOffset: 60,
    }),
    0,
  );
  assert.equal(
    calculateReadingProgress({
      scrollY: 40,
      articleTop: 100,
      articleHeight: 400,
      viewportHeight: 900,
      stickyOffset: 60,
    }),
    100,
  );
  assert.equal(
    calculateReadingProgress({
      scrollY: 100,
      articleTop: 100,
      articleHeight: 0,
      viewportHeight: 900,
    }),
    0,
  );
});

test('formatReadingProgressStatus formats Chinese and English progress labels cleanly', () => {
  assert.equal(formatReadingProgressStatus(0, 'zh'), '已读 0%');
  assert.equal(formatReadingProgressStatus(47.6, 'zh'), '已读 48%');
  assert.equal(formatReadingProgressStatus(100, 'zh'), '100% · 已读完');
  assert.equal(formatReadingProgressStatus(47.6, 'en'), '48% read');
  assert.equal(formatReadingProgressStatus(100, 'en'), '100% · Completed');
});

test('stepSmoothedProgress glides toward target and settles cleanly within threshold', () => {
  const step1 = stepSmoothedProgress(0, 50, 0.25);
  assert.equal(step1.value, 12.5);
  assert.equal(step1.settled, false);

  const snapped = stepSmoothedProgress(49.95, 50, 0.25, 0.08);
  assert.equal(snapped.value, 50);
  assert.equal(snapped.settled, true);

  // Clamps out-of-range inputs safely
  const clamped = stepSmoothedProgress(-10, 140, 1);
  assert.equal(clamped.value, 100);
  assert.equal(clamped.settled, true);
});

test('computeTimeNormalizedFactor scales smoothly across 60fps and slow frames', () => {
  const f16 = computeTimeNormalizedFactor(16.7, 60);
  const f180 = computeTimeNormalizedFactor(180, 60);
  assert.ok(f16 > 0.2 && f16 < 0.3, `Expected ~0.24 for 16.7ms frame, got ${f16}`);
  assert.ok(f180 > 0.92 && f180 <= 1, `Expected >0.92 for 180ms frame, got ${f180}`);
});
