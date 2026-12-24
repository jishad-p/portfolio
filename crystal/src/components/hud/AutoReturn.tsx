'use client';

import { useEffect, useRef } from 'react';
import { scroll, scrollToProgress } from '@/lib/frameState';
import { usePrefersReducedMotion } from '@/lib/quality';

/** Seconds of stillness at the end of the page before it glides back to the start. */
const IDLE_SECONDS = 12;
/** The countdown only shows for its last stretch, so a short pause at the end stays quiet. */
const SHOW_AFTER = 0.3;
/** How far the wheel must keep pushing down at the very end to ask for the start again. */
const PUSH_THROUGH = 260;

/**
 * Takes the visitor back to the top once they have reached the end. It waits until nothing has
 * moved for a while, shows a short countdown, and stops the moment the visitor does anything, so it
 * never pulls the page away from someone using the contact links. Scrolling on past the end goes
 * back straight away. Switched off for visitors who prefer reduced motion.
 */
export function AutoReturn() {
  const reducedMotion = usePrefersReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;

    let stillSince = performance.now();
    let pushed = 0;
    let returning = false;
    let frame = 0;

    const goBack = () => {
      returning = true;
      pushed = 0;
      // Held, because a trackpad keeps sending scroll for a moment after the fingers lift.
      scrollToProgress(0, 2.8, true);
    };
    const stir = () => {
      stillSince = performance.now();
    };
    const onWheel = (event: WheelEvent) => {
      stir();
      if (scroll.progress > 0.998 && event.deltaY > 0 && !returning) {
        pushed += event.deltaY;
        if (pushed > PUSH_THROUGH) goBack();
      } else {
        pushed = 0;
      }
    };

    const tick = () => {
      const now = performance.now();
      const atEnd = scroll.progress > 0.998;
      if (!atEnd) {
        returning = false;
        stillSince = now;
      }
      // Reading a contact link counts as doing something.
      if (document.querySelector('#contact a:hover, #contact a:focus-visible')) stillSince = now;

      const waited = atEnd && !returning ? Math.min(1, (now - stillSince) / 1000 / IDLE_SECONDS) : 0;
      if (wrap.current) wrap.current.dataset.shown = String(waited > SHOW_AFTER);
      if (bar.current) bar.current.style.transform = `scaleX(${((waited - SHOW_AFTER) / (1 - SHOW_AFTER)).toFixed(3)})`;
      if (waited >= 1) goBack();

      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const events = ['pointermove', 'pointerdown', 'keydown', 'touchstart'] as const;
    for (const name of events) window.addEventListener(name, stir, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      for (const name of events) window.removeEventListener(name, stir);
      window.removeEventListener('wheel', onWheel);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={wrap}
      data-shown="false"
      aria-hidden="true"
      className="absolute top-16 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 opacity-0 transition-opacity duration-500 data-[shown=true]:opacity-100 sm:top-9"
    >
      <p className="hud text-glacier">Back to the start</p>
      <div className="h-px w-28 bg-hairline">
        <div ref={bar} className="h-px origin-left scale-x-0 bg-rime" />
      </div>
    </div>
  );
}
