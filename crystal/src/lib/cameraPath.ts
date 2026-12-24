// The flight path. Two splines: where the camera is, and what it looks at.
//
// There is one keyframe for every 10% of scroll and the splines are sampled uniformly, so keyframe
// N is reached at scroll N / 10. Zone boundaries (20%, 50%, 80%) therefore sit exactly on keyframes
// 2, 5 and 8, and the spacing between keyframes sets the speed: close together is slow, far apart is fast.

import { CatmullRomCurve3, MathUtils, Vector3, type Vector3Tuple } from 'three';

/** Where the zone 1 centrepiece stands. */
export const HERO_ANCHOR: Vector3Tuple = [0, 0.3, 0];
/** Centre of the zone 4 particle field. */
export const FIELD_ANCHOR: Vector3Tuple = [0, 0.8, -78];
/**
 * Zone 3 stands its blocks in a level row along the camera's right. A block on show at scroll `at`
 * sits `lead` further along the path, `side` metres out from it, at `height`. Keep `lead` equal to
 * the gap between vault stops (data/zones.ts): then the block before the one on show is level with
 * the camera and out of frame.
 */
export const VAULT_ROW = { lead: 0.05, side: 1.7, height: -2 };

const spline = (points: Vector3[]) => new CatmullRomCurve3(points, false, 'centripetal');
const at = (x: number, y: number, z: number) => new Vector3(x, y, z);

export const positionCurve = spline([
  // Zone 1, intro: open wide on the monolith, then arc to its right while closing in.
  at(0, 0.6, 11),
  at(2.4, 0.9, 6.2),
  // Zone 2, experience: slip past the monolith and weave down the corridor of shards.
  at(3.2, 0.4, 0.4),
  at(1.2, 0.1, -10),
  at(-1.4, -0.2, -21),
  // Zone 3, projects: sink below the corridor and glide along the row of blocks.
  at(0.2, -0.9, -32),
  at(-0.6, -1.9, -41),
  at(-0.4, -2, -50),
  at(0, -2, -59),
  // Zone 4, contact: rise, slow down and settle in front of the particle field.
  at(0, -0.4, -64.5),
  at(0, 0.8, -67),
]);

const UP = new Vector3(0, 1, 0);
const tangent = new Vector3();
const right = new Vector3();

type StationOffset = {
  /** How far ahead of the camera the object sits, in scroll progress. */
  lead?: number;
  /** Metres to the camera's right (negative for left). */
  side?: number;
  /** Metres above the path (negative for below). */
  lift?: number;
};

/**
 * A place beside the flight path, for something the camera should be looking at when the scroll
 * reaches `progress`. Lay content out with this and it stays in step with the scroll if the path changes.
 */
export function stationOnPath(progress: number, { lead = 0, side = 0, lift = 0 }: StationOffset = {}): Vector3 {
  const t = MathUtils.clamp(progress + lead, 0, 1);
  positionCurve.getTangent(t, tangent);
  right.crossVectors(tangent, UP).normalize();
  const point = positionCurve.getPoint(t).addScaledVector(right, side);
  point.y += lift;
  return point;
}

/** The spot on the vault row that is on show when the scroll reaches `progress`. */
export const rowPoint = (progress: number, extraSide = 0, lift = 0) =>
  stationOnPath(progress, { lead: VAULT_ROW.lead, side: VAULT_ROW.side + extraSide }).setY(VAULT_ROW.height + lift);

export const targetCurve = spline([
  // Zone 1: hold on the monolith.
  at(...HERO_ANCHOR),
  at(...HERO_ANCHOR),
  // Zone 2: look down the corridor, a few metres ahead of the camera.
  at(0.6, 0, -9),
  at(0, 0, -20),
  at(0, -0.5, -31),
  // Zone 3: turn to the row, so the block on show is centred on any screen shape.
  rowPoint(0.5),
  rowPoint(0.6),
  rowPoint(0.7),
  rowPoint(0.8),
  // Zone 4: swing back to the field and hold.
  at(...FIELD_ANCHOR),
  at(...FIELD_ANCHOR),
]);

/** Camera position and look-at point for a scroll progress between 0 and 1. Writes into the vectors you pass. */
export function sampleCameraPath(progress: number, position: Vector3, target: Vector3) {
  const t = MathUtils.clamp(progress, 0, 1);
  positionCurve.getPoint(t, position);
  targetCurve.getPoint(t, target);
}
