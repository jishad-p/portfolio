'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, Color, type ShaderMaterial, type ShaderMaterialParameters } from 'three';
import { positionCurve } from '@/lib/cameraPath';
import { usePrefersReducedMotion } from '@/lib/quality';

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vAlpha;

  void main() {
    // Each mote wanders on its own slow loop.
    float t = uTime * 0.07 + aSeed * 6.2831;
    vec3 p = position;
    p.x += sin(t * 1.3 + aSeed * 40.0) * 0.4;
    p.y += sin(t + aSeed * 17.0) * 0.55;
    p.z += cos(t * 0.9 + aSeed * 29.0) * 0.4;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float distance = -mvPosition.z;
    gl_PointSize = (10.0 + aSeed * 22.0) * uPixelRatio / distance;

    // Fade out right in front of the lens and again where the fog closes in.
    float nearFade = smoothstep(0.5, 2.5, distance);
    float farFade = 1.0 - smoothstep(12.0, 28.0, distance);
    float twinkle = 0.65 + 0.35 * sin(uTime * (0.5 + aSeed) + aSeed * 90.0);
    vAlpha = nearFade * farFade * twinkle;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float falloff = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(uColor, falloff * vAlpha * 0.55);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Small deterministic random generator, so the dust is laid out the same way on every render. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Drifting micro-particles scattered in a wide tube around the whole camera path. */
export function AmbientDust({ count }: { count: number }) {
  const reducedMotion = usePrefersReducedMotion();
  const material = useRef<ShaderMaterial>(null);

  const { positions, seeds } = useMemo(() => {
    const random = seeded(7);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const centre = positionCurve.getPoint(random());
      positions[i * 3] = centre.x + (random() - 0.5) * 18;
      positions[i * 3 + 1] = centre.y + (random() - 0.5) * 10;
      positions[i * 3 + 2] = centre.z + (random() - 0.5) * 12;
      seeds[i] = random();
    }
    return { positions, seeds };
  }, [count]);

  const options = useMemo<ShaderMaterialParameters>(
    () => ({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uColor: { value: new Color('#cfe6f7') },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    [],
  );

  useFrame((state) => {
    const uniforms = material.current?.uniforms;
    if (!uniforms) return;
    // Sized against a 900px-tall viewport, so the dust looks the same on any screen.
    uniforms.uPixelRatio.value = state.viewport.dpr * (state.size.height / 900);
    if (!reducedMotion) uniforms.uTime.value = state.clock.elapsedTime;
  });

  // Keyed by count: a new tier builds a fresh cloud. Never culled: it spans the whole path.
  return (
    <points key={count} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial ref={material} args={[options]} />
    </points>
  );
}
