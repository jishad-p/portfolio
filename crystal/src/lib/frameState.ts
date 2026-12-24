// Values that change every frame. They live outside React on purpose: SceneCanvas writes them from
// scroll and pointer events, and useFrame callbacks and the HUD ticker read them without re-rendering.

import type Lenis from 'lenis';

export const scroll = {
  /** Page scroll, 0 at the top and 1 at the bottom. */
  progress: 0,
  /** Pixels per second, signed. */
  velocity: 0,
};

/** Mouse position in normalised device coordinates: -1 to 1, y up. Stays at rest on touch screens. */
export const pointer = { x: 0, y: 0 };

/** Where the camera is right now, for the HUD readout. Written by CameraRig. */
export const cameraPosition = { x: 0, y: 0, z: 0 };

/**
 * HTML captions that follow something in the 3D scene, by id. WorldLabels registers the elements;
 * the object in the scene moves its own caption each frame, so the two never drift a frame apart.
 */
export const worldLabels = new Map<string, HTMLElement>();

const engine: { lenis: Lenis | null } = { lenis: null };

export function setLenis(lenis: Lenis | null) {
  engine.lenis = lenis;
}

/**
 * Glide the page to a scroll progress between 0 and 1. With `hold`, the glide finishes even if the
 * wheel keeps turning. Falls back to a native jump before Lenis is up.
 */
export function scrollToProgress(progress: number, seconds = 1.6, hold = false) {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const top = Math.max(0, Math.min(1, progress)) * max;
  if (engine.lenis) engine.lenis.scrollTo(top, { duration: seconds, lock: hold });
  else window.scrollTo({ top });
}
