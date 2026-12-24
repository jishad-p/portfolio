'use client';

import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useRef, useState } from 'react';
import { BufferAttribute, BufferGeometry, type MeshBasicMaterial, SRGBColorSpace, type Texture, Vector3 } from 'three';
import { HERO_ANCHOR } from '@/lib/cameraPath';
import { IceBlock, type IceSize, useIce } from './IceBlock';

/** Outer measurements of the crystal: widest point, base to tip, and front to back. */
const SIZE: IceSize = [2.56, 3.32, 0.72];
/** The portrait is 3:4. It sits low in the crystal, so the forearms rest near the base. */
const PHOTO = { width: 1.68, height: 2.24, y: -0.22 };

/**
 * A natural crystal, where the project blocks are cut slabs: a six-sided column with a broad flat
 * face, shoulders at uneven heights, and facets that climb to a point set off-centre. The broad
 * face is flat and square to the photo, so the glass frosts the portrait but never bends it.
 */
function createCrystal() {
  const base = -1.42;
  // The column seen from above, as [x, z, height of that edge]. The first two corners are the broad front face.
  const corners = [
    [-1, 0.36, 1.08],
    [1, 0.36, 1.26],
    [1.28, 0.02, 1.02],
    [0.95, -0.36, 0.9],
    [-0.95, -0.36, 0.74],
    [-1.28, 0.02, 0.86],
  ];
  const tip = new Vector3(0.22, 1.9, -0.02);
  const centre = new Vector3(0, 0.2, 0);
  const positions: number[] = [];

  const normal = new Vector3();
  const edge = new Vector3();
  const middle = new Vector3();
  /** Adds a triangle wound so that it faces away from the middle of the crystal. */
  const face = (a: Vector3, b: Vector3, c: Vector3) => {
    normal.subVectors(b, a).cross(edge.subVectors(c, a));
    middle.copy(a).add(b).add(c).divideScalar(3).sub(centre);
    const [second, third] = normal.dot(middle) >= 0 ? [b, c] : [c, b];
    positions.push(...a.toArray(), ...second.toArray(), ...third.toArray());
  };

  const foot = new Vector3(0, base, 0);
  corners.forEach(([x, z, top], i) => {
    const [nextX, nextZ, nextTop] = corners[(i + 1) % corners.length];
    const low = new Vector3(x, base, z);
    const high = new Vector3(x, top, z);
    const nextLow = new Vector3(nextX, base, nextZ);
    const nextHigh = new Vector3(nextX, nextTop, nextZ);
    face(low, nextLow, nextHigh); // the wall, as two triangles
    face(low, nextHigh, high);
    face(high, nextHigh, tip); // the facet above it
    face(foot, low, nextLow); // its slice of the base
  });

  const crystal = new BufferGeometry();
  crystal.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  crystal.computeVertexNormals(); // no shared corners, so every facet stays flat
  return crystal;
}

let sharedCrystal: BufferGeometry | null = null;
const getCrystal = () => (sharedCrystal ??= createCrystal());

/** Soft but recognisable from the first screen, crisp by the time the camera has closed in. */
const DEFROST = { near: 6, far: 14, clarity: 0.92 };

const prepare = (texture: Texture | Texture[]) => {
  for (const each of Array.isArray(texture) ? texture : [texture]) {
    each.colorSpace = SRGBColorSpace;
    each.anisotropy = 8;
  }
};

/** The photo. Its background is the colour of the void, so only the figure shows inside the glass. */
function Portrait() {
  const map = useTexture('/portrait.jpg', prepare);
  const material = useRef<MeshBasicMaterial>(null);
  const { clarity } = useIce();

  useFrame(() => {
    material.current?.color.setScalar(0.8 + 0.2 * clarity.current);
  });

  return (
    <mesh position={[0, PHOTO.y, -0.1]}>
      <planeGeometry args={[PHOTO.width, PHOTO.height]} />
      <meshBasicMaterial ref={material} map={map} toneMapped={false} />
    </mesh>
  );
}

const ARM = 0.15;
const LINE = 0.012;

/** One corner of a viewfinder: two short strokes at a right angle. */
function Bracket({ x, y }: { x: number; y: number }) {
  // The strokes run from the corner back toward the middle of the frame.
  const inward = { x: -Math.sign(x), y: -Math.sign(y) };
  return (
    <group position={[x, y, 0]}>
      <mesh position={[(inward.x * ARM) / 2, 0, 0]}>
        <boxGeometry args={[ARM, LINE, LINE]} />
        <meshBasicMaterial color="#cfe6f7" toneMapped={false} />
      </mesh>
      <mesh position={[0, (inward.y * ARM) / 2, 0]}>
        <boxGeometry args={[LINE, ARM, LINE]} />
        <meshBasicMaterial color="#cfe6f7" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Viewfinder marks floating in front of the photo. They sit at another depth, so they slide as the crystal turns. */
function Viewfinder() {
  const x = PHOTO.width / 2 - 0.08;
  const top = PHOTO.y + PHOTO.height / 2 - 0.1;
  const bottom = PHOTO.y - PHOTO.height / 2 + 0.1;
  return (
    <group position={[0, 0, 0.16]}>
      <Bracket x={-x} y={top} />
      <Bracket x={x} y={top} />
      <Bracket x={-x} y={bottom} />
      <Bracket x={x} y={bottom} />
    </group>
  );
}

/**
 * Zone 1. The portrait, sealed in a crystal of its own: the one natural shape among the cut blocks.
 * It starts lightly frosted and clears as the camera closes in; pointing at it clears it at once.
 * In zone 2 it stays where it is, as the centre the skill crystals circle.
 */
export function HeroMonolith({ transmission }: { transmission: boolean }) {
  const [hovered, setHovered] = useState(false);

  return (
    <IceBlock
      size={SIZE}
      geometry={getCrystal()}
      position={HERO_ANCHOR}
      rotationY={0.22}
      transmission={transmission}
      tint="#8fb0cb"
      hovered={hovered}
      defrost={DEFROST}
      onHoverChange={setHovered}
    >
      <Suspense fallback={null}>
        <Portrait />
      </Suspense>
      <Viewfinder />
    </IceBlock>
  );
}
