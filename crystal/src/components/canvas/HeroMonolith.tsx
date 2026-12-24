'use client';

import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useRef, useState } from 'react';
import { type MeshBasicMaterial, SRGBColorSpace, type Texture } from 'three';
import { HERO_ANCHOR } from '@/lib/cameraPath';
import { IceBlock, type IceSize, useIce } from './IceBlock';

const SIZE: IceSize = [2, 2.75, 0.5];
/** The portrait is 3:4. It sits low in the block, so the forearms rest near the bottom edge. */
const PHOTO = { width: 1.68, height: 2.24, y: -0.13 };
/**
 * Soft but recognisable from the first screen and crisp as the camera closes in. It frosts over again
 * as the camera swings past at arm's length, where the photo would otherwise fill half the screen.
 */
const DEFROST = { near: 6, far: 14, clarity: 0.92, refreeze: 4.8 };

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

/** Viewfinder marks floating in front of the photo. They sit at another depth, so they slide as the block turns. */
function Viewfinder() {
  const x = PHOTO.width / 2 - 0.08;
  const top = PHOTO.y + PHOTO.height / 2 - 0.1;
  const bottom = PHOTO.y - PHOTO.height / 2 + 0.1;
  return (
    <group position={[0, 0, 0.14]}>
      <Bracket x={-x} y={top} />
      <Bracket x={x - 0.22} y={top - 0.22} />
      <Bracket x={-x} y={bottom} />
      <Bracket x={x} y={bottom} />
    </group>
  );
}

/**
 * Zone 1. The portrait, sealed in the largest block of ice in the scene.
 * It starts lightly frosted and clears as the camera closes in; pointing at it clears it at once.
 */
export function HeroMonolith({ transmission }: { transmission: boolean }) {
  const [hovered, setHovered] = useState(false);

  return (
    <IceBlock
      size={SIZE}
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
