// The WebGL plumbing every template needs: a renderer that fits its canvas,
// a frame loop that sleeps when nobody can see it, and a reduced-motion flag.
import * as THREE from 'three';

const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
export const prefersReducedMotion = () => motionQuery.matches;

export function createStage(canvas, { alpha = true, onResize } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null; // No WebGL: the page still reads fine without the scene.
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const size = { width: 1, height: 1 };
  const fit = () => {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    if (width === size.width && height === size.height) return;
    size.width = width;
    size.height = height;
    renderer.setSize(width, height, false);
    onResize?.(width, height);
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  return { renderer, size, fit };
}

// Runs `frame(dt, time)` every animation frame while the canvas is on screen and the tab is visible.
export function runLoop(canvas, frame) {
  let visible = true;
  let raf = 0;
  let last = performance.now();
  const tick = (now) => {
    raf = 0;
    // The frame timestamp can predate `last` on the first frame, so the step is clamped at both ends.
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;
    frame(dt, now / 1000);
    schedule();
  };
  const schedule = () => {
    if (!raf && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  document.addEventListener('visibilitychange', schedule);
  schedule();
}

export const damp = THREE.MathUtils.damp;
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;

// A rounded rectangle centred on the origin.
export function roundedRect(width, height, radius) {
  const w = width / 2;
  const hgt = height / 2;
  const r = Math.min(radius, w, hgt);
  const s = new THREE.Shape();
  s.moveTo(-w + r, -hgt);
  s.lineTo(w - r, -hgt);
  s.absarc(w - r, -hgt + r, r, -Math.PI / 2, 0, false);
  s.lineTo(w, hgt - r);
  s.absarc(w - r, hgt - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w + r, hgt);
  s.absarc(-w + r, hgt - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w, -hgt + r);
  s.absarc(-w + r, -hgt + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

// Rewrites a flat geometry's UVs so a texture covers its bounding box exactly once.
export function fitUVs(geometry) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y));
  }
  uv.needsUpdate = true;
  return geometry;
}

// OKLCH to an sRGB THREE.Color, so the 3D scene and the CSS can share one palette.
export function oklch(l, c, hueDeg) {
  const hr = (hueDeg * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const L = l_ ** 3;
  const M = m_ ** 3;
  const S = s_ ** 3;
  const lin = [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((v) => Math.min(1, Math.max(0, v)));
  return new THREE.Color().setRGB(lin[0], lin[1], lin[2], THREE.LinearSRGBColorSpace);
}

export const css = (color) => `#${color.getHexString()}`;
