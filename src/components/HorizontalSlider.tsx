import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalSliderProps {
  children: React.ReactNode;
  ariaLabel: string;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  scrollStepPx?: number;
  className?: string;
}

export const HorizontalSlider: React.FC<HorizontalSliderProps> = ({
  children,
  ariaLabel,
  headerLeft,
  headerRight,
  scrollStepPx = 400,
  className = '',
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 8);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    updateScrollButtons();
    const raf = window.requestAnimationFrame(updateScrollButtons);

    el.addEventListener('scroll', updateScrollButtons, { passive: true });
    window.addEventListener('resize', updateScrollButtons);

    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener('scroll', updateScrollButtons);
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [updateScrollButtons, children]);

  const handleSlide = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(scrollStepPx, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {(headerLeft || headerRight || canScrollLeft || canScrollRight) && (
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-emerald-950/10 dark:border-emerald-100/10 pb-3">
          <div className="min-w-0 flex-1">{headerLeft}</div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5" role="group" aria-label={`${ariaLabel} controls`}>
              <button
                type="button"
                onClick={() => handleSlide('left')}
                disabled={!canScrollLeft}
                aria-label={`Slide ${ariaLabel} left`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] text-[#112219] dark:text-emerald-50 transition-colors hover:border-[#C8922B] hover:text-[#15803D] dark:hover:text-[#E4B65B] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSlide('right')}
                disabled={!canScrollRight}
                aria-label={`Slide ${ariaLabel} right`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] text-[#112219] dark:text-emerald-50 transition-colors hover:border-[#C8922B] hover:text-[#15803D] dark:hover:text-[#E4B65B] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {headerRight}
          </div>
        </div>
      )}

      <div
        ref={trackRef}
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            handleSlide('right');
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            handleSlide('left');
          }
        }}
        className="no-scrollbar flex items-stretch gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B] rounded-xl"
      >
        {children}
      </div>
    </div>
  );
};
