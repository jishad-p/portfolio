'use client';

import { MeshTransmissionMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ComponentRef, createContext, type ReactNode, type RefObject, useContext, useMemo, useRef } from 'react';
import {
  type BufferGeometry,
  Color,
  type ColorRepresentation,
  DoubleSide,
  ExtrudeGeometry,
  type Group,
  MathUtils,
  type ShaderMaterial,
  type ShaderMaterialParameters,
  Shape,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
  type Vector3Tuple,
} from 'three';
import { pointer, worldLabels } from '@/lib/frameState';
import { usePrefersReducedMotion } from '@/lib/quality';

const { clamp, damp, lerp, smoothstep } = MathUtils;

/** Width, height and depth in metres. Pass a constant: a new array each render rebuilds the material. */
export type IceSize = readonly [width: number, height: number, depth: number];

/** Most a block turns toward the cursor, in radians (about 12 degrees). */
const MAX_TILT = 0.21;
/** Beyond this distance a block ignores the pointer. */
const REACH = 15;
/** Beyond this distance a block is not drawn at all. The fog has taken all but its outline by then. */
const DRAW_DISTANCE = 30;
/**
 * The glass fully frosted and fully clear. Roughness scatters the view; thickness smears it along
 * the line of sight, so both have to drop for what is inside to come out sharp.
 */
const FROSTED = { roughness: 0.42, thickness: 0.9, distortion: 0.15, fringe: 0.04, streak: 0.2 };
const CLEARED = { roughness: 0.02, thickness: 0.1, distortion: 0, fringe: 0.008, streak: 0 };

/* Geometry ------------------------------------------------------------------------------- */

/** A slab of ice with cut corners and bevelled edges, so each facet catches the rim light on its own. */
function createSlab([width, height, depth]: IceSize) {
  const bevel = 0.045;
  const w = width / 2 - bevel;
  const h = height / 2 - bevel;
  const unit = Math.min(width, height);
  const nick = unit * 0.06;
  const cut = unit * 0.25; // the one large cut, top right, gives the block a direction
  const outline = new Shape()
    .moveTo(-w + nick, -h)
    .lineTo(w - nick, -h)
    .lineTo(w, -h + nick)
    .lineTo(w, h - cut)
    .lineTo(w - cut, h)
    .lineTo(-w + nick, h)
    .lineTo(-w, h - nick)
    .lineTo(-w, -h + nick)
    .closePath();
  const slab = new ExtrudeGeometry(outline, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  slab.center();
  return slab;
}

// Blocks of the same size share one geometry.
const slabs = new Map<string, ExtrudeGeometry>();

function getSlab(size: IceSize) {
  const key = size.join('x');
  let slab = slabs.get(key);
  if (!slab) {
    slab = createSlab(size);
    slabs.set(key, slab);
  }
  return slab;
}

/* Performance-tier material ----------------------------------------------------------------- */

// A Fresnel shell: bright at grazing angles, nearly clear face-on, with frost noise fixed to the
// block. One draw call and no extra render pass, unlike real transmission.
const fresnelVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  varying vec3 vLocal;
  #include <common>
  #include <fog_pars_vertex>

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vViewDirection = -mvPosition.xyz;
    vLocal = position;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fresnelFragment = /* glsl */ `
  uniform vec3 uIce;
  uniform vec3 uRim;
  uniform vec3 uTint;
  uniform vec2 uHalfSize;
  uniform float uClarity;
  uniform float uHover;
  varying vec3 vNormal;
  varying vec3 vViewDirection;
  varying vec3 vLocal;
  #include <common>
  #include <fog_pars_fragment>

  float frostHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float frostNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(frostHash(i), frostHash(i + vec3(1, 0, 0)), f.x),
          mix(frostHash(i + vec3(0, 1, 0)), frostHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(frostHash(i + vec3(0, 0, 1)), frostHash(i + vec3(1, 0, 1)), f.x),
          mix(frostHash(i + vec3(0, 1, 1)), frostHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }

  void main() {
    vec3 normal = normalize(vNormal);
    if (!gl_FrontFacing) normal = -normal;
    float fresnel = pow(1.0 - saturate(dot(normal, normalize(vViewDirection))), 2.4);

    // Two octaves of frost. Clearing the glass wipes most of it away.
    float frost = frostNoise(vLocal * 9.0) * 0.6 + frostNoise(vLocal * 34.0) * 0.4;
    frost *= mix(1.0, 0.2, uClarity);

    // A hint of the light sealed inside, strongest through the middle of the face.
    float inner = (1.0 - fresnel) * smoothstep(1.2, 0.0, length(vLocal.xy / uHalfSize));

    vec3 color = uIce * (0.05 + frost * 0.14)
      + uRim * fresnel * (1.0 + uHover * 0.6)
      + uTint * inner * (0.06 + uHover * 0.12);
    float alpha = saturate(0.1 + frost * 0.18 + fresnel * 0.78);

    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

const fresnelParameters = (tint: Color, [width, height]: IceSize): ShaderMaterialParameters => ({
  vertexShader: fresnelVertex,
  fragmentShader: fresnelFragment,
  uniforms: UniformsUtils.merge([
    UniformsLib.fog,
    {
      uIce: { value: new Color('#cfe6f7') },
      uRim: { value: new Color('#bfe0ff') },
      uTint: { value: tint },
      uHalfSize: { value: new Vector2(width / 2, height / 2) },
      uClarity: { value: 0 },
      uHover: { value: 0 },
    },
  ]),
  fog: true,
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
});

/* What the content of a block can read ------------------------------------------------------- */

type IceState = {
  /** How clear the glass is right now, 0 (frosted) to 1 (clear). */
  clarity: RefObject<number>;
  /** How hovered the block is right now, 0 to 1. */
  hover: RefObject<number>;
};

const IceContext = createContext<IceState | null>(null);

/** For content sealed in a block that wants to react as the frost clears. Read the refs inside useFrame. */
export function useIce() {
  const state = useContext(IceContext);
  if (!state) throw new Error('useIce must be used inside an <IceBlock>');
  return state;
}

/* Component ------------------------------------------------------------------------------ */

export type IceBlockProps = {
  /** The block's outer measurements. Without a `geometry`, it is also the slab that gets built. */
  size: IceSize;
  /** A shape of your own to use in place of the cut-corner slab. Keep the face toward +z flat, or it will bend what is inside. */
  geometry?: BufferGeometry;
  position: Vector3Tuple;
  /** Turn about the vertical axis, in radians. Use it to face the block toward the flight path. */
  rotationY?: number;
  /** Refractive frosted glass (high tier), or the cheap Fresnel shell (performance tier). */
  transmission: boolean;
  /** Colour of what is inside. The performance-tier shell uses it for its inner glow. */
  tint: ColorRepresentation;
  hovered?: boolean;
  /**
   * Lets the frost clear as the camera comes close, with nobody pointing: at `near` metres the
   * glass is `clarity` clear (0 to 1), by `far` metres it is fully frosted again.
   */
  defrost?: { near: number; far: number; clarity: number };
  /** Id of an HTML caption (see WorldLabels) to hang from the lower-left corner. */
  captionId?: string;
  onHoverChange?: (hovered: boolean) => void;
  onSelect?: () => void;
  /** What is sealed inside the ice. */
  children?: ReactNode;
};

const world = new Vector3();
const onScreen = new Vector3();
const corner = new Vector3();

/**
 * A block of frosted ice with something sealed inside.
 * It turns toward the cursor, and its frost clears when the camera is close or the pointer is on it.
 */
export function IceBlock({
  size,
  geometry,
  position,
  rotationY = 0,
  transmission,
  tint,
  hovered = false,
  defrost,
  captionId,
  onHoverChange,
  onSelect,
  children,
}: IceBlockProps) {
  const reducedMotion = usePrefersReducedMotion();

  const root = useRef<Group>(null);
  const bob = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const glass = useRef<ComponentRef<typeof MeshTransmissionMaterial>>(null);
  const fresnel = useRef<ShaderMaterial>(null);
  const hover = useRef(0);
  const clarity = useRef(0);
  const inReach = useRef(false);

  const state = useMemo<IceState>(() => ({ clarity, hover }), []);
  const fresnelOptions = useMemo(() => fresnelParameters(new Color(tint), size), [tint, size]);
  const [width, height] = size;
  // Each block bobs on its own beat.
  const beat = position[0] * 1.7 + position[2] * 0.9;

  useFrame((frame, delta) => {
    if (!root.current || !bob.current || !tilt.current) return;
    const dt = Math.min(delta, 0.05);

    root.current.getWorldPosition(world);
    const distance = frame.camera.position.distanceTo(world);
    inReach.current = distance < REACH;
    root.current.visible = distance < DRAW_DISTANCE;

    // Hang the HTML caption from the lower-left corner of the block, and let it fade with distance.
    const caption = captionId ? worldLabels.get(captionId) : undefined;
    if (caption) {
      corner.set(-width / 2, -height / 2 - 0.14, 0);
      root.current.localToWorld(corner).project(frame.camera);
      const opacity = corner.z < 1 ? 1 - smoothstep(distance, 6.5, 9) : 0;
      caption.style.opacity = opacity.toFixed(2);
      if (opacity > 0) {
        const x = (corner.x * 0.5 + 0.5) * frame.size.width;
        const y = (0.5 - corner.y * 0.5) * frame.size.height;
        caption.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    }

    // Deep in the fog nothing below would be visible, so skip it.
    if (!inReach.current && hover.current < 0.001 && clarity.current < 0.001) return;

    hover.current = damp(hover.current, hovered ? 1 : 0, 5, dt);

    // The frost clears for whoever is closest: the camera, or the pointer.
    const closeness = defrost ? (1 - smoothstep(distance, defrost.near, defrost.far)) * defrost.clarity : 0;
    clarity.current = damp(clarity.current, Math.max(hover.current, closeness), 4, dt);

    // At rest: a slow bob.
    if (!reducedMotion) bob.current.position.y = Math.sin(frame.clock.elapsedTime * 0.55 + beat) * 0.06;

    // Cursor parallax: compare where the cursor is on screen with where the block is, and turn to face it.
    onScreen.copy(world).project(frame.camera);
    const dx = pointer.x - onScreen.x;
    const dy = pointer.y - onScreen.y;
    const pull = (2 * MAX_TILT) / (1 + dx * dx + dy * dy); // strongest about half a screen away
    tilt.current.rotation.y = damp(tilt.current.rotation.y, clamp(dx, -1, 1) * pull, 4, dt);
    tilt.current.rotation.x = damp(tilt.current.rotation.x, -clamp(dy, -1, 1) * pull, 4, dt);

    // Hover: step toward the viewer.
    tilt.current.position.z = hover.current * 0.3;

    if (glass.current) {
      const clear = clarity.current;
      glass.current.roughness = lerp(FROSTED.roughness, CLEARED.roughness, clear);
      glass.current.thickness = lerp(FROSTED.thickness, CLEARED.thickness, clear);
      glass.current.distortion = lerp(FROSTED.distortion, CLEARED.distortion, clear);
      glass.current.chromaticAberration = lerp(FROSTED.fringe, CLEARED.fringe, clear);
      glass.current.anisotropicBlur = lerp(FROSTED.streak, CLEARED.streak, clear);
    }
    if (fresnel.current) {
      fresnel.current.uniforms.uClarity.value = clarity.current;
      fresnel.current.uniforms.uHover.value = hover.current;
    }
  });

  return (
    <group ref={root} position={position} rotation-y={rotationY}>
      <group ref={bob}>
        <group ref={tilt}>
          <mesh
            geometry={geometry ?? getSlab(size)}
            onPointerOver={(event) => {
              if (!inReach.current || !onHoverChange) return;
              event.stopPropagation();
              onHoverChange(true);
            }}
            onPointerOut={() => onHoverChange?.(false)}
            onClick={(event) => {
              if (!inReach.current || !onSelect) return;
              event.stopPropagation();
              onSelect();
            }}
          >
            {!transmission ? (
              <shaderMaterial ref={fresnel} args={[fresnelOptions]} />
            ) : (
              <MeshTransmissionMaterial
                ref={glass}
                // Share three.js's own transmission buffer: one extra pass for every block, not one each.
                transmissionSampler
                samples={10}
                transmission={1}
                thickness={FROSTED.thickness}
                roughness={FROSTED.roughness}
                ior={1.31}
                chromaticAberration={FROSTED.fringe}
                anisotropicBlur={FROSTED.streak}
                distortion={FROSTED.distortion}
                distortionScale={0.5}
                temporalDistortion={reducedMotion ? 0 : 0.04}
                color="#e4f1fb"
                // Ice scatters a little light of its own; without this the faces vanish into the void.
                emissive="#09131c"
                // A wet, glossy skin over the cloudy body: this is what makes it ice and not plastic.
                clearcoat={1}
                clearcoatRoughness={0.18}
                envMapIntensity={1.4}
              />
            )}
          </mesh>

          <IceContext value={state}>{children}</IceContext>
        </group>
      </group>
    </group>
  );
}
