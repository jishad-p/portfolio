// The two quality tiers and the rule for picking one.

import { useSyncExternalStore } from 'react';
import { useScene } from './store';

export type QualityTier = 'high' | 'performance';

export type QualitySettings = {
  /** Device pixel ratio range handed to the canvas. */
  dpr: [number, number];
  /** Ambient dust motes along the camera path. */
  dustCount: number;
  /** Particles in the contact field (zone 4). */
  fieldCount: number;
  /** Refractive frosted glass. When off, blocks use the cheap Fresnel shader. */
  transmission: boolean;
  /** Bloom, grain, vignette and lens fringing. */
  postProcessing: boolean;
};

export const QUALITY: Record<QualityTier, QualitySettings> = {
  high: { dpr: [1, 1.75], dustCount: 2600, fieldCount: 15000, transmission: true, postProcessing: true },
  performance: { dpr: [1, 1.5], dustCount: 800, fieldCount: 5000, transmission: false, postProcessing: false },
};

/** Phones, and tablets held upright: these start on the performance tier. */
const MOBILE_QUERY = '(max-width: 767px), (pointer: coarse) and (max-width: 1023px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Live media-query match. Reports `false` while server rendering. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const usePrefersReducedMotion = () => useMediaQuery(REDUCED_MOTION_QUERY);

/** The tier in force: the visitor's choice if they made one, otherwise picked from the viewport. */
export function useQualityTier(): QualityTier {
  const choice = useScene((state) => state.qualityChoice);
  const isMobile = useMediaQuery(MOBILE_QUERY);
  return choice ?? (isMobile ? 'performance' : 'high');
}
