'use client';

import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Component, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  CanvasTexture,
  type Color,
  type MeshBasicMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  type Texture,
  type Vector3Tuple,
} from 'three';
import type { Project } from '@/data/resume';
import { useIce } from './IceBlock';

/* Panes ---------------------------------------------------------------------------------- */

// Screens are shown on thin panes with rounded corners, like sheets of film caught in the ice.
const panes = new Map<string, ShapeGeometry>();

function getPane(width: number, height: number) {
  const key = `${width}x${height}`;
  const cached = panes.get(key);
  if (cached) return cached;

  const w = width / 2;
  const h = height / 2;
  const r = Math.min(width, height) * 0.04;
  const outline = new Shape()
    .moveTo(-w + r, -h)
    .lineTo(w - r, -h)
    .quadraticCurveTo(w, -h, w, -h + r)
    .lineTo(w, h - r)
    .quadraticCurveTo(w, h, w - r, h)
    .lineTo(-w + r, h)
    .quadraticCurveTo(-w, h, -w, h - r)
    .lineTo(-w, -h + r)
    .quadraticCurveTo(-w, -h, -w + r, -h);
  const pane = new ShapeGeometry(outline, 6);
  // ShapeGeometry writes its UVs in metres. Stretch them to 0..1 so the image covers the pane.
  const uv = pane.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + w) / width, (uv.getY(i) + h) / height);
  panes.set(key, pane);
  return pane;
}

const prepare = (texture: Texture | Texture[]) => {
  for (const each of Array.isArray(texture) ? texture : [texture]) {
    each.colorSpace = SRGBColorSpace;
    each.anisotropy = 8;
  }
};

type PaneProps = {
  width: number;
  height: number;
  position: Vector3Tuple;
  /** Panes at the back are held a little darker, so the one in front reads first. */
  dim?: number;
};

/** One image on a pane. Its brightness rises as the frost around it clears. */
function Pane({ map, width, height, position, dim = 1 }: PaneProps & { map: Texture }) {
  const material = useRef<MeshBasicMaterial>(null);
  const { clarity } = useIce();

  useFrame(() => {
    material.current?.color.setScalar(dim * (0.7 + 0.3 * clarity.current));
  });

  return (
    <mesh geometry={getPane(width, height)} position={position}>
      <meshBasicMaterial ref={material} map={map} toneMapped={false} />
    </mesh>
  );
}

function ScreenPane({ src, ...pane }: PaneProps & { src: string }) {
  return <Pane map={useTexture(src, prepare)} {...pane} />;
}

/* Screenshots ---------------------------------------------------------------------------- */

const BROWSER_ASPECT = 1400 / 804;
const PHONE_ASPECT = 640 / 1393;

/**
 * Real screens of the project, set at two depths. A wide block leads with the website and floats the
 * phone in front of it; a tall block leads with the phone and keeps the website behind.
 */
function Screens({ project }: { project: Project }) {
  const { browser, phone } = project.screens ?? {};

  if (project.shape === 'wide') {
    return (
      <>
        {browser && (
          <ScreenPane
            src={browser}
            width={1.56}
            height={1.56 / BROWSER_ASPECT}
            position={[phone ? -0.06 : 0, 0, -0.08]}
            dim={phone ? 0.85 : 1}
          />
        )}
        {phone && <ScreenPane src={phone} width={0.86 * PHONE_ASPECT} height={0.86} position={[0.55, -0.02, 0.07]} />}
      </>
    );
  }

  return (
    <>
      {browser && (
        <ScreenPane src={browser} width={0.98} height={0.98 / BROWSER_ASPECT} position={[0, 0.44, -0.09]} dim={0.8} />
      )}
      {phone && (
        <ScreenPane src={phone} width={1.42 * PHONE_ASPECT} height={1.42} position={[browser ? 0.1 : 0, -0.04, 0.06]} />
      )}
    </>
  );
}

/* Title card, for a project with no screenshot yet ------------------------------------------- */

const CARD = { wide: { width: 1.56, height: 0.9 }, tall: { width: 0.98, height: 1.46 } };

function drawCard(project: Project) {
  const { width, height } = CARD[project.shape];
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * height) / width);
  const ctx = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  const style = getComputedStyle(document.documentElement);
  const display = style.getPropertyValue('--font-geologica') || 'sans-serif';
  const mono = style.getPropertyValue('--font-martian-mono') || 'monospace';
  const margin = w * 0.07;

  // The project's colour, as a light in one corner of a dark card.
  ctx.fillStyle = '#070b11';
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w * 0.85, h * 0.12, 0, w * 0.85, h * 0.12, Math.max(w, h) * 0.85);
  glow.addColorStop(0, `hsl(${project.hue} 85% 62% / 0.75)`);
  glow.addColorStop(0.45, `hsl(${project.hue} 80% 45% / 0.22)`);
  glow.addColorStop(1, `hsl(${project.hue} 80% 40% / 0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Facts, read upward from the bottom edge.
  ctx.textBaseline = 'alphabetic';
  let y = h - margin;
  const factSize = w * (project.shape === 'wide' ? 0.034 : 0.05);
  ctx.font = `300 ${factSize}px ${mono}`;
  for (const fact of project.facts.slice(0, 3).reverse()) {
    ctx.fillStyle = '#8fb0cb';
    ctx.fillText(fact.toUpperCase(), margin, y, w - margin * 2);
    y -= factSize * 0.9;
    ctx.fillStyle = 'rgb(227 237 245 / 0.18)';
    ctx.fillRect(margin, y - factSize * 0.55, w - margin * 2, 2);
    y -= factSize * 1.35;
  }

  // Name, wrapped to the card, sitting on the facts.
  const nameSize = w * (project.shape === 'wide' ? 0.105 : 0.135);
  ctx.font = `200 ${nameSize}px ${display}`;
  ctx.fillStyle = '#e3edf5';
  const lines: string[] = [];
  for (const word of project.name.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && ctx.measureText(`${last} ${word}`).width <= w - margin * 2) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  y -= nameSize * 0.1;
  for (const line of lines.reverse()) {
    ctx.fillText(line, margin, y);
    y -= nameSize * 1.02;
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function TitleCard({ project }: { project: Project }) {
  // Drawn once straight away, and once more when the web fonts have arrived.
  const [fontsReady, setFontsReady] = useState(() => document.fonts.status === 'loaded');
  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => live && setFontsReady(true));
    return () => {
      live = false;
    };
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- fontsReady is a deliberate redraw trigger
  const texture = useMemo(() => drawCard(project), [project, fontsReady]);
  useEffect(() => () => texture.dispose(), [texture]);

  return <Pane map={texture} {...CARD[project.shape]} position={[0, 0, -0.04]} />;
}

/* Fallback ------------------------------------------------------------------------------- */

/** A plain slab of the project's colour: shown while images load, or if one fails to. */
function LightCore({ project, tint }: { project: Project; tint: Color }) {
  const { width, height } = CARD[project.shape];
  return (
    <mesh>
      <boxGeometry args={[width * 0.7, height * 0.7, 0.03]} />
      <meshBasicMaterial color={tint} toneMapped={false} />
    </mesh>
  );
}

/** A missing image must cost one block its picture, not the whole scene. */
class CoreBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** What is sealed inside a project's block: its real screens if there are any, a drawn card if not. */
export function ProjectCore({ project, tint }: { project: Project; tint: Color }) {
  if (!project.screens) return <TitleCard project={project} />;

  const fallback = <LightCore project={project} tint={tint} />;
  return (
    <CoreBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <Screens project={project} />
      </Suspense>
    </CoreBoundary>
  );
}
