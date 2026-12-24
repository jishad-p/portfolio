'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SIGNS = '/\\<>[]+=*#%';

/** How often an undecoded character rolls to a new glyph, in milliseconds. */
const ROLL_EVERY = 48;
/** How far out of left-to-right order a character may lock in, measured in characters. */
const JITTER = 4;

const pick = (set: string) => set[Math.floor(Math.random() * set.length)];

/** A stand-in of the same kind, so numbers stay numeric and the word keeps its outline. */
function standIn(char: string) {
  if (DIGITS.includes(char)) return pick(DIGITS);
  if (UPPER.includes(char)) return Math.random() < 0.15 ? pick(SIGNS) : pick(UPPER);
  if (LOWER.includes(char)) return Math.random() < 0.15 ? pick(SIGNS) : pick(LOWER);
  return char; // spaces and punctuation hold still
}

/**
 * Runs one decode on the overlay element and returns a function that cancels it.
 * Works on the DOM directly: a text swap every frame is far too chatty for React state.
 */
function decode(root: HTMLElement, overlay: HTMLElement, text: string, duration: number, delay: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.dataset.scramble = 'done';
    return () => {};
  }

  const chars = Array.from(text);
  // Characters lock in from left to right, each a little early or late.
  const lockAt = chars.map((_, i) => (duration * (i + 1 + Math.random() * JITTER)) / (chars.length + JITTER));
  const shown = chars.map(standIn);
  const startedAt = performance.now() + delay;
  let lastRoll = 0;
  let frame = 0;

  const tick = (now: number) => {
    const elapsed = now - startedAt;
    if (elapsed >= duration) {
      overlay.textContent = '';
      root.dataset.scramble = 'done';
      return;
    }
    if (elapsed >= 0) {
      const roll = now - lastRoll >= ROLL_EVERY;
      if (roll) lastRoll = now;
      for (let i = 0; i < chars.length; i++) {
        if (elapsed >= lockAt[i]) shown[i] = chars[i];
        else if (roll) shown[i] = standIn(chars[i]);
      }
      overlay.textContent = shown.join('');
      root.dataset.scramble = 'running';
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return () => cancelAnimationFrame(frame);
}

export type ScrambleTextProps = {
  text: string;
  /**
   * Controls the reveal. Leave it unset and the text decodes once, when it scrolls into view.
   * Pass a boolean to take over: `true` decodes it now, `false` hides it again.
   */
  show?: boolean;
  /** Decode again when the pointer or keyboard focus enters the nearest link or button. */
  hover?: boolean;
  /** Flip to `true` to decode again from outside, for example when a linked 3D object is hovered. */
  replay?: boolean;
  /** Length of the first decode in milliseconds. Defaults to a length based on the text. */
  duration?: number;
  /** Wait before the first decode, in milliseconds. Use it to stagger neighbours. */
  delay?: number;
  className?: string;
};

/**
 * Text that decodes itself out of noise.
 *
 * The real text is always in the DOM, so screen readers, search engines and text selection get the
 * plain string. The noise is drawn in an aria-hidden overlay stacked on the same grid cell, which
 * is why the layout never shifts while it runs. The matching CSS is in app/globals.css.
 */
export function ScrambleText({ text, show, hover = true, replay = false, duration, delay = 0, className }: ScrambleTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const overlayRef = useRef<HTMLSpanElement>(null);
  const cancelRef = useRef<() => void>(() => {});

  const length = duration ?? Math.min(1100, Math.max(420, text.length * 32));

  // First reveal, and again whenever the text itself changes.
  useEffect(() => {
    const root = rootRef.current;
    const overlay = overlayRef.current;
    if (!root || !overlay) return;

    const play = () => {
      cancelRef.current();
      cancelRef.current = decode(root, overlay, text, length, delay);
    };
    const hide = () => {
      cancelRef.current();
      overlay.textContent = '';
      root.dataset.scramble = 'pending';
    };

    if (show === true) play();
    else if (show === false) hide();
    else {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          play();
        },
        { threshold: 0.2 },
      );
      observer.observe(root);
      return () => {
        observer.disconnect();
        cancelRef.current();
      };
    }
    return () => cancelRef.current();
  }, [text, show, length, delay]);

  // Later decodes are shorter: the text is already known, this is only a flourish.
  const playAgain = useEffectEvent(() => {
    const root = rootRef.current;
    const overlay = overlayRef.current;
    if (!root || !overlay || root.dataset.scramble === 'pending') return;
    cancelRef.current();
    cancelRef.current = decode(root, overlay, text, length * 0.6, 0);
  });

  useEffect(() => {
    if (!hover) return;
    const host = rootRef.current?.closest<HTMLElement>('a, button') ?? rootRef.current;
    if (!host) return;
    const onEnter = () => playAgain();
    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('focus', onEnter);
    return () => {
      host.removeEventListener('pointerenter', onEnter);
      host.removeEventListener('focus', onEnter);
    };
  }, [hover]);

  useEffect(() => {
    if (replay) playAgain();
  }, [replay]);

  return (
    <span ref={rootRef} data-scramble="pending" className={className}>
      <span data-scramble-text>{text}</span>
      <span ref={overlayRef} data-scramble-overlay aria-hidden="true" />
    </span>
  );
}
