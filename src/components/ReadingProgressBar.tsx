import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowUp, CheckCircle2 } from 'lucide-react';
import { useLocale } from '../lib/i18n';
import { calculateReadingProgress, formatReadingProgressStatus } from '../lib/readingProgress';

interface ReadingProgressBarProps {
  targetRef: React.RefObject<HTMLElement | null>;
  companyName: string;
  activeSectionLabel: string;
  /** Changing this key (e.g. company slug or active tab) triggers immediate recalculation. */
  resetKey: string;
}

const QUARTER_TICKS = [25, 50, 75] as const;

export const ReadingProgressBar: React.FC<ReadingProgressBarProps> = ({
  targetRef,
  companyName,
  activeSectionLabel,
  resetKey,
}) => {
  const { locale, t } = useLocale();
  const uid = useId().replace(/:/g, '');
  const [progress, setProgress] = useState(0);
  const [scrolledPastHeader, setScrolledPastHeader] = useState(false);
  const [isActivelyScrolling, setIsActivelyScrolling] = useState(false);
  const scrollIdleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let rafId: number | null = null;

    const computeNow = () => {
      rafId = null;
      const el = targetRef.current;
      if (!el) {
        setProgress(0);
        setScrolledPastHeader(false);
        return;
      }
      const rect = el.getBoundingClientRect();
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const headerEl = document.querySelector('header');
      const stickyOffset = headerEl ? headerEl.getBoundingClientRect().height : 60;
      const articleTop = rect.top + scrollY;

      const nextProgress = calculateReadingProgress({
        scrollY,
        articleTop,
        articleHeight: rect.height,
        viewportHeight: window.innerHeight,
        stickyOffset,
      });

      setProgress(nextProgress);
      setScrolledPastHeader(scrollY > 96);
    };

    const markScrollPulse = () => {
      setIsActivelyScrolling(true);
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }
      scrollIdleTimerRef.current = window.setTimeout(() => {
        setIsActivelyScrolling(false);
      }, 420);
    };

    const scheduleScroll = () => {
      markScrollPulse();
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(computeNow);
    };

    const scheduleResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(computeNow);
    };

    // Immediate measurement on mount or company/tab change
    computeNow();

    window.addEventListener('scroll', scheduleScroll, { passive: true });
    window.addEventListener('resize', scheduleResize, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && targetRef.current) {
      resizeObserver = new ResizeObserver(scheduleResize);
      resizeObserver.observe(targetRef.current);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }
      window.removeEventListener('scroll', scheduleScroll);
      window.removeEventListener('resize', scheduleResize);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [targetRef, resetKey]);

  const clampedProgress = Math.max(0, Math.min(100, progress));
  const roundedPct = Math.round(clampedProgress);
  const isCompleted = roundedPct >= 100;
  const statusLabel = formatReadingProgressStatus(clampedProgress, locale);

  const crimsonGradId = `econ-crimson-${uid}`;
  const completeGradId = `econ-complete-${uid}`;
  const nibGlowId = `econ-nib-${uid}`;

  const strokeClass = isCompleted
    ? 'economist-progress-stroke-complete'
    : isActivelyScrolling
      ? 'economist-progress-stroke economist-progress-stroke-scrolling'
      : 'economist-progress-stroke';

  return (
    <div
      data-testid="reading-progress-container"
      data-scrolling={isActivelyScrolling ? 'true' : 'false'}
      data-completed={isCompleted ? 'true' : 'false'}
      className={`sticky top-[97px] md:top-[60px] z-20 w-full transition-all duration-300 ${
        scrolledPastHeader
          ? 'bg-[#fcfbf8]/96 backdrop-blur-md shadow-[0_8px_22px_-14px_rgba(18,18,18,0.24)] border-b border-[#dad4c7]'
          : 'bg-[#fdfcfa]/94 backdrop-blur-sm border-b border-[#e5e0d6]'
      }`}
    >
      {/* Economist Editorial Context Ribbon */}
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-10 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Signature Economist vertical crimson masthead rule */}
          <span
            aria-hidden="true"
            className={`w-[3px] h-4 shrink-0 transition-colors duration-300 ${
              isCompleted ? 'bg-[#0f6e6a]' : 'bg-[#e3120b]'
            }`}
          />
          <span className="font-editorial font-bold text-[13.5px] tracking-[0.01em] text-[#121212] truncate">
            {companyName}
          </span>
          <span className="text-[#c9c3b6] font-light select-none shrink-0" aria-hidden="true">
            /
          </span>
          <span className="text-[12px] text-[#5e5950] tracking-[0.01em] truncate">
            {activeSectionLabel}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span
            data-testid="reading-progress-label"
            className={`inline-flex items-center gap-1.5 font-data text-[11.5px] font-bold tracking-[0.03em] tabular-nums transition-colors duration-300 ${
              isCompleted
                ? 'text-[#0f6e6a]'
                : isActivelyScrolling
                  ? 'text-[#b80e08]'
                  : 'text-[#3a3630]'
            }`}
          >
            {isCompleted ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0f6e6a]" aria-hidden="true" />
            ) : (
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                  roundedPct > 0
                    ? isActivelyScrolling
                      ? 'bg-[#e3120b] scale-125 shadow-[0_0_6px_rgba(227,18,11,0.75)]'
                      : 'bg-[#e3120b]'
                    : 'bg-[#cbc5b8]'
                }`}
              />
            )}
            <span>{statusLabel}</span>
          </span>

          {scrolledPastHeader && (
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label={t('回到顶部', 'Back to top')}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold text-[#3a3630] bg-[#f6f3ec] border border-[#d6d0c3] hover:border-[#e3120b] hover:text-[#e3120b] hover:bg-white transition-colors duration-200 cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">{t('顶部', 'Top')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Economist Luminous Crimson Gradient Rail with Print-Ruler Milestone Ticks */}
      <div
        role="progressbar"
        data-testid="reading-progress-bar"
        aria-label={t('长文拆解阅读进度', 'Teardown reading progress')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={roundedPct}
        className="relative w-full h-[4px] bg-[#ebe6dc] overflow-visible"
      >
        <svg
          viewBox="0 0 1000 4"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block w-full h-full overflow-visible"
        >
          <defs>
            {/* Rich Economist vermilion ink gradient: deep oxblood -> classic #e3120b -> warm luminous edge */}
            <linearGradient id={crimsonGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8c0b07" />
              <stop offset="48%" stopColor="#c8100a" />
              <stop offset="86%" stopColor="#e3120b" />
              <stop offset="100%" stopColor="#ff5347" />
            </linearGradient>

            {/* Institutional deep-teal gradient once article reaches 100% */}
            <linearGradient id={completeGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#084441" />
              <stop offset="65%" stopColor="#0f6e6a" />
              <stop offset="100%" stopColor="#1fa39c" />
            </linearGradient>

            {/* Subtle luminous leading-edge vermilion ink flare */}
            <radialGradient id={nibGlowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff7a70" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#e3120b" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#e3120b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle parchment base rail + hairline top engraving */}
          <rect x="0" y="0" width="1000" height="4" fill="#eae5db" />
          <rect x="0" y="0" width="1000" height="0.6" fill="#dcd6c9" />

          {/* Understated print-editorial quarter milestone ticks (25% / 50% / 75%) */}
          {QUARTER_TICKS.map((tick) => {
            const passed = clampedProgress >= tick;
            return (
              <rect
                key={tick}
                x={tick * 10}
                y="0"
                width="1.2"
                height="4"
                fill={passed ? 'rgba(255,255,255,0.45)' : '#cfc9bc'}
              />
            );
          })}

          {/* Primary Economist gradient progress line with restrained luminous red under-glow */}
          {clampedProgress > 0 && (
            <rect
              x="0"
              y="0"
              width={(clampedProgress * 10).toFixed(2)}
              height="4"
              fill={isCompleted ? `url(#${completeGradId})` : `url(#${crimsonGradId})`}
              className={strokeClass}
            />
          )}

          {/* Crisp specular highlight hairline along top 1px of active bar */}
          {clampedProgress > 0.5 && (
            <rect
              x="0"
              y="0"
              width={(clampedProgress * 10).toFixed(2)}
              height="0.8"
              fill={isCompleted ? 'rgba(180, 245, 240, 0.4)' : 'rgba(255, 200, 195, 0.45)'}
              className="economist-progress-sheen"
            />
          )}

          {/* Subtle leading-edge crimson ink glow flare while reading */}
          {clampedProgress > 0.8 && !isCompleted && (
            <ellipse
              cx={(clampedProgress * 10).toFixed(2)}
              cy="2"
              rx={isActivelyScrolling ? '8' : '5'}
              ry={isActivelyScrolling ? '2.8' : '2.2'}
              fill={`url(#${nibGlowId})`}
              className="economist-progress-nib"
            />
          )}
        </svg>
      </div>
    </div>
  );
};
