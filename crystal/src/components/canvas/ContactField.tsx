'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  Euler,
  type Group,
  MathUtils,
  type ShaderMaterial,
  type ShaderMaterialParameters,
  Vector3,
  Vector4,
} from 'three';
import { type ContactLink, contactLinks } from '@/data/zones';
import { FIELD_ANCHOR } from '@/lib/cameraPath';
import { pointer } from '@/lib/frameState';
import { useMediaQuery, usePrefersReducedMotion } from '@/lib/quality';
import { type Random, seeded } from '@/lib/random';
import { useScene } from '@/lib/store';

const { damp, smoothstep } = MathUtils;

/** Radius of the resting globe, in metres. The other shapes are built to about the same size. */
const RADIUS = 2.5;
/** On screens with no hover, the field steps through its shapes by itself. Seconds per shape. */
const AUTO_STEP = 3.4;

/* Shapes --------------------------------------------------------------------------------- */

const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);
const scratch = new Vector3();

/** Fills a buffer with `count` points from `sample`, in shuffled order so particles cross paths when they morph. */
function cloud(count: number, random: Random, sample: (out: Vector3) => void, turn?: Euler) {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const points = new Float32Array(count * 3);
  for (const index of order) {
    sample(scratch);
    if (turn) scratch.applyEuler(turn);
    scratch.toArray(points, index * 3);
  }
  return points;
}

/** Picks an item with probability proportional to its weight. */
function weighted<T>(items: T[], weight: (item: T) => number, random: Random) {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let roll = random() * total;
  for (const item of items) {
    roll -= weight(item);
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

const jitter = (out: Vector3, random: Random, amount: number) =>
  out.set(out.x + (random() - 0.5) * amount, out.y + (random() - 0.5) * amount, out.z + (random() - 0.5) * amount);

/** A point on the surface of a small ball: how commits and people are drawn. */
function onBall(centre: Vector3, radius: number, random: Random, out: Vector3) {
  const y = random() * 2 - 1;
  const ring = Math.sqrt(1 - y * y);
  const angle = random() * Math.PI * 2;
  return out.set(Math.cos(angle) * ring, y, Math.sin(angle) * ring).multiplyScalar(radius).add(centre);
}

/** Evenly spread directions on a sphere. */
function spread(count: number, radius: number, twist = 0) {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count;
    const ring = Math.sqrt(1 - y * y);
    const angle = i * 2.399963 + twist;
    return v(Math.cos(angle) * ring * radius, y * radius, Math.sin(angle) * ring * radius);
  });
}

/** At rest: a globe of drifting snow. */
function globe(count: number, random: Random) {
  let i = 0;
  return cloud(count, random, (out) => {
    const y = 1 - (2 * (i + 0.5)) / count;
    const ring = Math.sqrt(1 - y * y);
    const angle = i * 2.399963;
    i++;
    out.set(Math.cos(angle) * ring, y, Math.sin(angle) * ring).multiplyScalar(RADIUS * (1 + (random() - 0.5) * 0.07));
  });
}

/** Email: a paper plane, mid-flight. */
function paperPlane(count: number, random: Random) {
  const nose = v(2.9, 0.1);
  const tail = v(-2.1, 0.42);
  const left = v(-2.6, 0.7, 2.1);
  const right = v(-2.6, 0.7, -2.1);
  const keel = v(-1.95, -0.9);
  const faces = [
    [nose, tail, left],
    [nose, right, tail],
    [nose, keel, tail],
  ];
  const edges = [
    [nose, left],
    [nose, right],
    [left, tail],
    [right, tail],
    [nose, tail],
    [nose, keel],
    [keel, tail],
  ];
  const area = ([a, b, c]: Vector3[]) => v(0, 0).crossVectors(b.clone().sub(a), c.clone().sub(a)).length() / 2;

  return cloud(
    count,
    random,
    (out) => {
      if (random() < 0.58) {
        // Somewhere on a wing or the keel.
        const [a, b, c] = weighted(faces, area, random);
        let s = random();
        let t = random();
        if (s + t > 1) [s, t] = [1 - s, 1 - t];
        out.copy(a).addScaledVector(b.clone().sub(a), s).addScaledVector(c.clone().sub(a), t);
      } else {
        // Along a fold, so the outline stays crisp.
        const [a, b] = weighted(edges, ([p, q]) => p.distanceTo(q), random);
        out.copy(a).lerp(b, random());
      }
      jitter(out, random, 0.03);
    },
    // Banked toward the viewer, so the wings show and not just their edge.
    new Euler(0.75, -0.55, 0.28),
  );
}

/** LinkedIn: a network of people, one at the centre. */
function lattice(count: number, random: Random) {
  const inner = spread(6, 1.45, 0.4);
  const outer = spread(9, RADIUS, 1.1);
  const centre = v(0, 0);
  const nodes = [
    { at: centre, radius: 0.42 },
    ...inner.map((at) => ({ at, radius: 0.24 })),
    ...outer.map((at) => ({ at, radius: 0.15 })),
  ];
  const nearest = (from: Vector3, among: Vector3[]) =>
    among.filter((other) => other !== from).sort((a, b) => a.distanceTo(from) - b.distanceTo(from))[0];
  const links = [
    ...inner.map((at) => [centre, at]),
    ...inner.map((at) => [at, nearest(at, inner)]),
    ...outer.map((at) => [at, nearest(at, inner)]),
  ];

  return cloud(count, random, (out) => {
    if (random() < 0.42) {
      const node = weighted(nodes, (each) => each.radius ** 2, random);
      onBall(node.at, node.radius, random, out);
    } else {
      const [a, b] = weighted(links, ([p, q]) => p.distanceTo(q), random);
      out.copy(a).lerp(b, random());
      jitter(out, random, 0.025);
    }
  });
}

/** GitHub: a commit graph. One trunk, a branch that merges back, and a second branch still open. */
function branches(count: number, random: Random) {
  const trunk = -1.25;
  const first = 0.05;
  const second = 1.25;
  const ease = (t: number) => t * t * (3 - 2 * t);
  // Each line is a start, an end, and whether it swings sideways between them.
  const lines = [
    { from: v(trunk, -2.5), to: v(trunk, 2.5) },
    { from: v(trunk, -1.6), to: v(first, -0.8), swing: true },
    { from: v(first, -0.8), to: v(first, 0.9) },
    { from: v(first, 0.9), to: v(trunk, 1.7), swing: true },
    { from: v(first, -0.2), to: v(second, 0.5), swing: true },
    { from: v(second, 0.5), to: v(second, 1.4) },
  ];
  const commits = [
    ...[-2.3, -1.6, -0.6, 0.5, 1.7, 2.4].map((y) => ({ at: v(trunk, y), radius: 0.19 })),
    ...[-0.7, 0.1, 0.9].map((y) => ({ at: v(first, y), radius: 0.19 })),
    { at: v(second, 0.6), radius: 0.19 },
    { at: v(second, 1.4), radius: 0.26 }, // the newest commit
  ];

  return cloud(
    count,
    random,
    (out) => {
      if (random() < 0.4) {
        const commit = weighted(commits, (each) => each.radius ** 2, random);
        onBall(commit.at, commit.radius, random, out);
      } else {
        const line = weighted(lines, (each) => each.from.distanceTo(each.to), random);
        const t = random();
        out.set(
          MathUtils.lerp(line.from.x, line.to.x, line.swing ? ease(t) : t),
          MathUtils.lerp(line.from.y, line.to.y, t),
          0,
        );
        jitter(out, random, 0.03);
      }
    },
    new Euler(0, 0.4, 0.05),
  );
}

/** Which weight in `uWeights` each link's shape drives. Slot 0 is the resting globe. */
const SLOT: Record<ContactLink['shape'], number> = { 'paper-plane': 1, lattice: 2, branches: 3 };
const COLOURS = ['#cfe6f7', '#e8f1f8', '#9cc2ff', '#d9e6f2'].map((hex) => new Color(hex));

/* Shader --------------------------------------------------------------------------------- */

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMotion;
  uniform float uFade;
  uniform vec4 uWeights;
  attribute vec3 aPlane;
  attribute vec3 aLattice;
  attribute vec3 aBranches;
  attribute float aSeed;
  varying float vAlpha;

  // Simplex noise by Ian McEwan and Stefan Gustavson (Ashima Arts), MIT licence.
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  vec3 noiseField(vec3 p) {
    return vec3(
      snoise(p),
      snoise(vec3(p.y - 19.1, p.z + 33.4, p.x + 47.2)),
      snoise(vec3(p.z + 74.2, p.x - 124.5, p.y + 99.4)));
  }

  // The curl of a noise field has no sources or sinks, so particles swirl without bunching up.
  vec3 curlNoise(vec3 p) {
    const float e = 0.1;
    vec3 dx = vec3(e, 0.0, 0.0);
    vec3 dy = vec3(0.0, e, 0.0);
    vec3 dz = vec3(0.0, 0.0, e);
    vec3 x0 = noiseField(p - dx);
    vec3 x1 = noiseField(p + dx);
    vec3 y0 = noiseField(p - dy);
    vec3 y1 = noiseField(p + dy);
    vec3 z0 = noiseField(p - dz);
    vec3 z1 = noiseField(p + dz);
    return vec3(y1.z - y0.z - z1.y + z0.y, z1.x - z0.x - x1.z + x0.z, x1.y - x0.y - y1.x + y0.x) / (2.0 * e);
  }

  void main() {
    // The globe turns slowly; the other shapes hold still so they stay readable.
    float turn = uTime * 0.07 * uMotion;
    vec3 rest = position;
    rest.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * rest.xz;

    // Every particle answers the same weights at its own pace: some lead a morph, some trail it.
    vec4 w = pow(uWeights, vec4(mix(0.5, 2.8, aSeed)));
    float total = w.x + w.y + w.z + w.w + 0.00001;
    vec3 p = (rest * w.x + aPlane * w.y + aLattice * w.z + aBranches * w.w) / total;

    // Between shapes the flow takes over; once a shape has settled only a shimmer is left.
    float settled = max(max(w.x, w.y), max(w.z, w.w)) / total;
    float stir = 1.0 - smoothstep(0.6, 0.98, settled);
    vec3 flow = curlNoise(p * 0.32 + vec3(0.0, uTime * 0.06, aSeed * 0.5));
    p += flow * (0.03 + stir * 0.5) * uMotion;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = (12.0 + 24.0 * aSeed * aSeed) * uPixelRatio / -mvPosition.z;

    float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + aSeed * 2.0) + aSeed * 40.0);
    vAlpha = (0.3 + 0.7 * aSeed) * twinkle * uFade;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float falloff = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(uColor, falloff * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* Component ------------------------------------------------------------------------------ */

const fieldPosition = new Vector3(...FIELD_ANCHOR);
const mixed = new Color();

/**
 * Zone 4. A field of particles that takes a shape for each contact link: point at Email, LinkedIn or
 * GitHub (or tab to them) and the snow reforms. On touch screens it steps through the shapes itself.
 */
export function ContactField({ count }: { count: number }) {
  const reducedMotion = usePrefersReducedMotion();
  const noHover = useMediaQuery('(hover: none)');
  const hovered = useScene((state) => state.hovered);
  const inZone = useScene((state) => state.zone === 'contact');

  const group = useRef<Group>(null);
  const material = useRef<ShaderMaterial>(null);
  const weights = useRef([1, 0, 0, 0]);
  const autoClock = useRef(0);
  const autoSlot = useRef(0);

  const shapes = useMemo(() => {
    const random = seeded(11);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) seeds[i] = random();
    return {
      globe: globe(count, random),
      plane: paperPlane(count, random),
      lattice: lattice(count, random),
      branches: branches(count, random),
      seeds,
    };
  }, [count]);

  const options = useMemo<ShaderMaterialParameters>(
    () => ({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uMotion: { value: 1 },
        uFade: { value: 0 },
        uWeights: { value: new Vector4(1, 0, 0, 0) },
        uColor: { value: new Color(COLOURS[0]) },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    [],
  );

  const pointedAt = contactLinks.find((link) => link.id === hovered);

  useFrame((frame, delta) => {
    const uniforms = material.current?.uniforms;
    if (!group.current || !uniforms) return;
    const dt = Math.min(delta, 0.05);

    // Out of sight until the camera is on its way here.
    const distance = frame.camera.position.distanceTo(fieldPosition);
    group.current.visible = distance < 21;
    if (!group.current.visible) return;

    // Which shape: the link being pointed at, or on touch screens whichever the cycle has reached.
    let slot = pointedAt ? SLOT[pointedAt.shape] : 0;
    if (noHover) {
      autoClock.current = inZone ? autoClock.current + dt : 0;
      slot = Math.floor(autoClock.current / AUTO_STEP) % 4;
      if (slot !== autoSlot.current) {
        autoSlot.current = slot;
        // Light the matching link, so it is clear which one the shape belongs to.
        useScene.getState().setHovered(contactLinks.find((link) => SLOT[link.shape] === slot)?.id ?? null);
      }
    }

    let total = 0;
    mixed.setScalar(0);
    for (let i = 0; i < 4; i++) {
      weights.current[i] = damp(weights.current[i], i === slot ? 1 : 0, 2.6, dt);
      total += weights.current[i];
    }
    for (let i = 0; i < 4; i++) {
      const share = weights.current[i] / total;
      mixed.r += COLOURS[i].r * share;
      mixed.g += COLOURS[i].g * share;
      mixed.b += COLOURS[i].b * share;
    }
    uniforms.uWeights.value.fromArray(weights.current);
    uniforms.uColor.value.copy(mixed);
    uniforms.uFade.value = 1 - smoothstep(distance, 13, 20);
    uniforms.uPixelRatio.value = frame.viewport.dpr * (frame.size.height / 900);
    uniforms.uMotion.value = reducedMotion ? 0 : 1;
    if (!reducedMotion) uniforms.uTime.value = frame.clock.elapsedTime;

    // Upright screens have the contact panel underneath, so the field is drawn smaller and higher.
    const upright = frame.size.width < frame.size.height;
    group.current.scale.setScalar(upright ? 0.7 : 1);
    group.current.position.y = FIELD_ANCHOR[1] + (upright ? 0.8 : 0);

    // The whole field leans a little toward the cursor.
    group.current.rotation.y = damp(group.current.rotation.y, pointer.x * 0.22, 2, dt);
    group.current.rotation.x = damp(group.current.rotation.x, -pointer.y * 0.14, 2, dt);
  });

  // Keyed by count: a new quality tier builds a fresh field. Never culled: the points leave their box as they morph.
  return (
    <group ref={group} position={FIELD_ANCHOR}>
      <points key={count} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[shapes.globe, 3]} />
          <bufferAttribute attach="attributes-aPlane" args={[shapes.plane, 3]} />
          <bufferAttribute attach="attributes-aLattice" args={[shapes.lattice, 3]} />
          <bufferAttribute attach="attributes-aBranches" args={[shapes.branches, 3]} />
          <bufferAttribute attach="attributes-aSeed" args={[shapes.seeds, 1]} />
        </bufferGeometry>
        <shaderMaterial ref={material} args={[options]} />
      </points>
    </group>
  );
}
