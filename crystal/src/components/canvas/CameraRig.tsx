'use client';

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { sampleCameraPath } from '@/lib/cameraPath';
import { cameraPosition, pointer, scroll } from '@/lib/frameState';
import { usePrefersReducedMotion } from '@/lib/quality';

const { clamp, damp, degToRad, radToDeg } = MathUtils;

/** Vertical field of view on landscape screens, in degrees. */
const BASE_FOV = 40;
/** Upright screens widen the lens so things beside the path stay in frame, up to this limit. */
const MAX_FOV = 62;
/** Aspect ratio below which the lens starts to widen. */
const WIDEN_BELOW_ASPECT = 1.25;
/** How quickly the camera catches up with the scroll. Lower feels heavier. */
const FOLLOW = 4.5;
/** How far the mouse can push the camera off the path, in metres. */
const PARALLAX = { x: 0.35, y: 0.2 };
/** Extra degrees of lens at full scroll speed. */
const SPEED_FOV = 4;
/**
 * The subject is framed off-centre to leave room for the HTML panels: to the right of them on wide
 * screens, above them on upright ones. Fractions of the viewport width and height.
 */
const FRAME_SHIFT = { wide: 0.12, upright: 0.2 };

function fovForAspect(aspect: number) {
  if (aspect >= WIDEN_BELOW_ASPECT) return BASE_FOV;
  const half = Math.atan(Math.tan(degToRad(BASE_FOV / 2)) * (WIDEN_BELOW_ASPECT / aspect));
  return Math.min(MAX_FOV, radToDeg(half * 2));
}

const position = new Vector3();
const target = new Vector3();

/**
 * Flies the default camera along the splines in lib/cameraPath.ts.
 * Scroll decides where on the path it is; the mouse leans it a little off the path.
 */
export function CameraRig() {
  const reducedMotion = usePrefersReducedMotion();
  const eased = useRef<number | null>(null);
  const lean = useRef({ x: 0, y: 0 });
  const kick = useRef(0);
  const framedFor = useRef({ width: 0, height: 0 });

  // Priority -1: the camera settles before anything else reads it this frame.
  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera;
    const dt = Math.min(delta, 0.05); // a tab coming back from the background reports one huge frame

    // 0. Framing. Shift the lens centre rather than the path, so the flight is the same on every screen.
    const { width, height } = state.size;
    if (width !== framedFor.current.width || height !== framedFor.current.height) {
      framedFor.current = { width, height };
      const wide = width >= height;
      camera.setViewOffset(
        width,
        height,
        wide ? -FRAME_SHIFT.wide * width : 0,
        wide ? 0 : FRAME_SHIFT.upright * height,
        width,
        height,
      );
    }

    // 1. Where on the path. Start where the page already is, so a reload mid-page doesn't fly in from the top.
    const previous = eased.current ?? scroll.progress;
    const progress = reducedMotion ? scroll.progress : damp(previous, scroll.progress, FOLLOW, dt);
    eased.current = progress;
    sampleCameraPath(progress, position, target);

    // 2. Lean toward the mouse, plus a slow drift so a still page never looks frozen.
    const time = state.clock.elapsedTime;
    const driftX = reducedMotion ? 0 : Math.sin(time * 0.31) * 0.05;
    const driftY = reducedMotion ? 0 : Math.sin(time * 0.43 + 1.3) * 0.04;
    lean.current.x = damp(lean.current.x, reducedMotion ? 0 : pointer.x, 3, dt);
    lean.current.y = damp(lean.current.y, reducedMotion ? 0 : pointer.y, 3, dt);

    camera.position.copy(position);
    camera.lookAt(target);
    camera.translateX(lean.current.x * PARALLAX.x + driftX);
    camera.translateY(lean.current.y * PARALLAX.y + driftY);
    camera.lookAt(target); // aim again, so the lean orbits the subject instead of sliding past it

    // 3. Lens. The gap between the real and the eased scroll is a free measure of speed.
    const speed = reducedMotion ? 0 : clamp(Math.abs(scroll.progress - progress) * 20, 0, 1);
    kick.current = damp(kick.current, speed, 5, dt);
    const fov = fovForAspect(width / height) + kick.current * SPEED_FOV;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // Objects slide under a still cursor as the camera moves, so ask for a fresh hover test.
    if (Math.abs(progress - previous) > 1e-5) state.events.update?.();

    cameraPosition.x = camera.position.x;
    cameraPosition.y = camera.position.y;
    cameraPosition.z = camera.position.z;
  }, -1);

  return null;
}
