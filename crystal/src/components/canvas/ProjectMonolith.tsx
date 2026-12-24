'use client';

import { MeshTransmissionMaterial, useCursor } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ComponentRef, type ReactNode, useMemo, useRef } from 'react';
import {
  Color,
  DoubleSide,
  ExtrudeGeometry,
  type Group,
  MathUtils,
  type MeshBasicMaterial,
  type ShaderMaterial,
  type ShaderMaterialParameters,
  Shape,
  UniformsLib,
  UniformsUtils,
  Vector3,
  type Vector3Tuple,
} from 'three';
import type { Project } from '@/data/resume';
import { pointer, worldLabels } from '@/lib/frameState';
import { usePrefersReducedMotion } from '@/lib/quality';
import { useScene } from '@/lib/store';

const { clamp, damp, lerp, smoothstep } = MathUtils;

const WIDTH = 1.3;
const HEIGHT = 1.82;
const DEPTH = 0.38;
/** Most a block turns toward the cursor, in radians (about 12 degrees). */
const MAX_TILT = 0.21;
/** Beyond this distance a block ignores the pointer. */
const REACH = 15;
/** Beyond this distance a block is not drawn at all. The fog has taken all but its outline by then. */
const DRAW_DISTANCE = 30;
/** Surface roughness of the glass at rest and while hovered: hovering clears the frost. */
const FROSTED = 0.42;
const CLEARED = 0.12;

/* Geometry ------------------------------------------------------------------------------- */

/** A slab of ice with cut corners and bevelled edges, so each facet catches the rim light on its own. */
function createSlab() {
  const bevel = 0.045;
  const w = WIDTH / 2 - bevel;
  const h = HEIGHT / 2 - bevel;
  const nick = 0.08;
  const cut = 0.32; // the one large cut, top right, gives the block a direction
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
    depth: DEPTH - bevel * 2,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  slab.center();
  return slab;
}

// Every block shares one geometry.
let sharedSlab: ExtrudeGeometry | null = null;
const getSlab = () => (sharedSlab ??= createSlab());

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
  uniform vec3 uCore;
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

    // Two octaves of frost. Hovering wipes most of it away.
    float frost = frostNoise(vLocal * 9.0) * 0.6 + frostNoise(vLocal * 34.0) * 0.4;
    frost *= mix(1.0, 0.35, uHover);

    // A hint of the light sealed inside, strongest through the middle of the face.
    float inner = (1.0 - fresnel) * smoothstep(1.2, 0.0, length(vLocal.xy / vec2(0.65, 0.91)));

    vec3 color = uIce * (0.05 + frost * 0.14)
      + uRim * fresnel * (1.0 + uHover * 0.6)
      + uCore * inner * (0.08 + uHover * 0.22);
    float alpha = saturate(0.12 + frost * 0.16 + fresnel * 0.78);

    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

const fresnelParameters = (core: Color): ShaderMaterialParameters => ({
  vertexShader: fresnelVertex,
  fragmentShader: fresnelFragment,
  uniforms: UniformsUtils.merge([
    UniformsLib.fog,
    {
      uIce: { value: new Color('#cfe6f7') },
      uRim: { value: new Color('#bfe0ff') },
      uCore: { value: core },
      uHover: { value: 0 },
    },
  ]),
  fog: true,
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
});

/* Component ------------------------------------------------------------------------------ */

export type ProjectMonolithProps = {
  project: Project;
  position: Vector3Tuple;
  /** Turn about the vertical axis, in radians. Use it to face the block toward the flight path. */
  rotationY?: number;
  /** Refractive frosted glass (high tier), or the cheap Fresnel shell (performance tier). */
  transmission: boolean;
  /** What is sealed inside the ice. Defaults to a slab of light in the project's colour. */
  children?: ReactNode;
  onSelect?: (project: Project) => void;
};

const world = new Vector3();
const onScreen = new Vector3();
const corner = new Vector3();

/**
 * One project, sealed in a block of frosted ice.
 * The block turns toward the cursor, and hovering clears the frost and brings it a step closer.
 */
export function ProjectMonolith({
  project,
  position,
  rotationY = 0,
  transmission,
  children,
  onSelect,
}: ProjectMonolithProps) {
  const reducedMotion = usePrefersReducedMotion();
  const hovered = useScene((state) => state.hovered === project.id);
  const setHovered = useScene((state) => state.setHovered);
  useCursor(hovered);

  const root = useRef<Group>(null);
  const bob = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const glass = useRef<ComponentRef<typeof MeshTransmissionMaterial>>(null);
  const fresnel = useRef<ShaderMaterial>(null);
  const core = useRef<MeshBasicMaterial>(null);
  const hoverMix = useRef(0);
  const inReach = useRef(false);

  const coreColor = useMemo(() => new Color().setHSL(project.hue / 360, 0.85, 0.6), [project.hue]);
  const fresnelOptions = useMemo(() => fresnelParameters(coreColor), [coreColor]);

  useFrame((state, delta) => {
    if (!root.current || !bob.current || !tilt.current) return;
    const dt = Math.min(delta, 0.05);

    root.current.getWorldPosition(world);
    const distance = state.camera.position.distanceTo(world);
    inReach.current = distance < REACH;
    root.current.visible = distance < DRAW_DISTANCE;

    // Hang the HTML caption from the lower-left corner of the block, and let it fade with distance.
    const caption = worldLabels.get(project.id);
    if (caption) {
      corner.set(-WIDTH / 2, -HEIGHT / 2 - 0.14, 0);
      root.current.localToWorld(corner).project(state.camera);
      const opacity = corner.z < 1 ? 1 - smoothstep(distance, 6.5, 9) : 0;
      caption.style.opacity = opacity.toFixed(2);
      if (opacity > 0) {
        const x = (corner.x * 0.5 + 0.5) * state.size.width;
        const y = (0.5 - corner.y * 0.5) * state.size.height;
        caption.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
    }

    // Deep in the fog nothing below would be visible, so skip it.
    if (!inReach.current && hoverMix.current < 0.001) return;

    const hover = damp(hoverMix.current, hovered ? 1 : 0, 5, dt);
    hoverMix.current = hover;

    // At rest: a slow bob, each block on its own beat.
    if (!reducedMotion) {
      bob.current.position.y = Math.sin(state.clock.elapsedTime * 0.55 + project.hue) * 0.06;
    }

    // Cursor parallax: compare where the cursor is on screen with where the block is, and turn to face it.
    onScreen.copy(world).project(state.camera);
    const dx = pointer.x - onScreen.x;
    const dy = pointer.y - onScreen.y;
    const pull = (2 * MAX_TILT) / (1 + dx * dx + dy * dy); // strongest about half a screen away
    tilt.current.rotation.y = damp(tilt.current.rotation.y, clamp(dx, -1, 1) * pull, 4, dt);
    tilt.current.rotation.x = damp(tilt.current.rotation.x, -clamp(dy, -1, 1) * pull, 4, dt);

    // Hover: step toward the viewer, clear the frost, turn up the light inside.
    tilt.current.position.z = hover * 0.3;
    if (glass.current) glass.current.roughness = lerp(FROSTED, CLEARED, hover);
    if (fresnel.current) fresnel.current.uniforms.uHover.value = hover;
    if (core.current) core.current.color.copy(coreColor).multiplyScalar(lerp(0.55, 1.15, hover));
  });

  return (
    <group ref={root} position={position} rotation-y={rotationY}>
      <group ref={bob}>
        <group ref={tilt}>
          <mesh
            geometry={getSlab()}
            onPointerOver={(event) => {
              if (!inReach.current) return;
              event.stopPropagation();
              setHovered(project.id);
            }}
            onPointerOut={() => {
              if (useScene.getState().hovered === project.id) setHovered(null);
            }}
            onClick={(event) => {
              if (!inReach.current) return;
              event.stopPropagation();
              onSelect?.(project);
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
                thickness={0.9}
                roughness={FROSTED}
                ior={1.31}
                chromaticAberration={0.04}
                anisotropicBlur={0.2}
                distortion={0.15}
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

          {children ?? (
            <mesh>
              <boxGeometry args={[WIDTH * 0.56, HEIGHT * 0.62, 0.03]} />
              <meshBasicMaterial ref={core} color={coreColor} toneMapped={false} />
            </mesh>
          )}
        </group>

      </group>
    </group>
  );
}
