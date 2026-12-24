'use client';

import { Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { BlendFunction } from 'postprocessing';
import { Component, type ReactNode, Suspense, useEffect } from 'react';
import { WorldLabels } from '@/components/hud/WorldLabels';
import { skillAt, zoneAt } from '@/data/zones';
import { pointer, scroll, setLenis } from '@/lib/frameState';
import { QUALITY, useQualityTier } from '@/lib/quality';
import { useScene } from '@/lib/store';
import { AmbientDust } from './AmbientDust';
import { CameraRig } from './CameraRig';
import { ContactField } from './ContactField';
import { HeroMonolith } from './HeroMonolith';
import { ProjectVault } from './ProjectVault';
import { SkillOrbit } from './SkillOrbit';

const VOID = '#05070A';
const FOG = '#0B1018';
/** Exponential fog. At this density a block is half lost about 15 metres out. */
const FOG_DENSITY = 0.055;

/* Scroll --------------------------------------------------------------------------------- */

/**
 * Smooth scrolling and the scroll-to-scene link.
 * Lenis eases the real page scroll, so the HTML stays in normal document flow. GSAP's ticker is the
 * only clock: it steps Lenis, Lenis tells ScrollTrigger, and ScrollTrigger reports progress from 0 to 1.
 */
function useSmoothScroll() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // Lenis turns its own easing off for visitors who prefer reduced motion.
    const lenis = new Lenis({ lerp: 0.09 });
    setLenis(lenis);

    const stopSync = lenis.on('scroll', ScrollTrigger.update);
    const step = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(step);
    gsap.ticker.lagSmoothing(0);

    const report = (self: ScrollTrigger) => {
      scroll.progress = self.progress;
      scroll.velocity = self.getVelocity();
      const state = useScene.getState();
      const zone = zoneAt(self.progress).id;
      if (zone !== state.zone) state.setZone(zone);
      const skill = skillAt(self.progress);
      if (skill !== state.skillStep) state.setSkillStep(skill);
    };
    // No trigger element: this one tracks the whole page, top to bottom.
    const track = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: report, onRefresh: report });

    return () => {
      track.kill();
      gsap.ticker.remove(step);
      stopSync();
      lenis.destroy();
      setLenis(null);
    };
  }, []);
}

/** Tracks the mouse across the whole window, so parallax keeps working while it is over HTML. */
function usePointer() {
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return; // a finger is scrolling, not pointing
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = 1 - (event.clientY / window.innerHeight) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
}

/* Scene pieces --------------------------------------------------------------------------- */

/** Cold light from behind and to the sides, so shapes read by their edges against the dark. */
function RimLights() {
  return (
    <>
      <ambientLight color="#8fb4d4" intensity={0.12} />
      <directionalLight color="#cfe6f7" intensity={3.2} position={[-5, 6, -10]} />
      <directionalLight color="#7da2e8" intensity={1.6} position={[7, -2, -6]} />
    </>
  );
}

/** Reflections for the glass, built from a few soft panels of light. No image download. */
function StudioReflections() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={[VOID]} />
      <Lightformer form="rect" color="#dff0ff" intensity={4} position={[0, 6, -3]} rotation-x={Math.PI / 2} scale={[9, 2, 1]} />
      <Lightformer form="rect" color="#9fc4ff" intensity={2.5} position={[-7, 1, 2]} rotation-y={Math.PI / 2} scale={[2, 7, 1]} />
      <Lightformer form="rect" color="#cfe6f7" intensity={1.5} position={[7, -1, -4]} rotation-y={-Math.PI / 2} scale={[1, 5, 1]} />
      <Lightformer form="ring" color="#ffffff" intensity={2} position={[0, 0, 8]} scale={3} />
    </Environment>
  );
}

/**
 * High tier only. There is no tone-mapping pass, on purpose: the two filmic curves tried here (ACES
 * and Khronos Neutral) both pulled the near-black void off its colour. Colours are written in display
 * range and shown as written, so the void is the same #05070A on both tiers.
 * Grain goes on after bloom: soft-light grain on values above 1 turns bright colours inside out.
 */
function PostProcessing() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={0.6} luminanceThreshold={0.9} luminanceSmoothing={0.2} />
      <ChromaticAberration offset={[0.0006, 0.0006]} radialModulation modulationOffset={0.35} />
      <Noise blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.4} />
      <Vignette offset={0.25} darkness={0.55} />
    </EffectComposer>
  );
}

/** If WebGL is missing or the scene throws, drop the canvas and leave the HTML page readable. */
class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/* Canvas --------------------------------------------------------------------------------- */

/**
 * The 3D layer: one full-screen canvas fixed behind the page.
 * Everything above it uses `pointer-events-none` wrappers, so clicks that miss an HTML control fall
 * through to the scene. Loaded with `ssr: false` (see SceneLoader), so it may read `window` freely.
 */
export default function SceneCanvas() {
  useSmoothScroll();
  usePointer();

  const tier = useQualityTier();
  const quality = QUALITY[tier];

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0">
      <CanvasBoundary>
        <Canvas
          // No tone mapping: colours are shown as written (see PostProcessing).
          flat
          dpr={quality.dpr}
          camera={{ fov: 40, near: 0.1, far: 90, position: [0, 0.5, 7.8] }}
          gl={{ antialias: true, alpha: false, stencil: false, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={[VOID]} />
          <fogExp2 attach="fog" args={[FOG, FOG_DENSITY]} />

          <CameraRig />
          <RimLights />
          <AmbientDust count={quality.dustCount} />

          <Suspense fallback={null}>
            {quality.transmission && <StudioReflections />}
            <HeroMonolith transmission={quality.transmission} />
            {/* The experience corridor will mount here. */}
            <ProjectVault transmission={quality.transmission} />
          </Suspense>
          <SkillOrbit />
          <ContactField count={quality.fieldCount} />

          {quality.postProcessing && <PostProcessing />}
        </Canvas>
      </CanvasBoundary>
      <WorldLabels />
    </div>
  );
}
