'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { scroll } from '@/lib/frameState';

type ScrollWindowProps = {
  /** Scroll progress (0 to 1) between which the content is on show. */
  from: number;
  to: number;
  className?: string;
  children: ReactNode;
};

/**
 * Shows its content for one stretch of the scroll and fades it out either side, so a zone can have
 * more than one beat. Faded-out content stays in the page for assistive technology.
 */
export function ScrollWindow({ from, to, className = '', children }: ScrollWindowProps) {
  const element = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const shown = String(scroll.progress >= from && scroll.progress < to);
      if (element.current && element.current.dataset.shown !== shown) element.current.dataset.shown = shown;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to]);

  return (
    <div
      ref={element}
      data-shown={from === 0}
      className={`scroll-window transition-opacity duration-500 data-[shown=false]:opacity-0 ${className}`}
    >
      {children}
    </div>
  );
}
