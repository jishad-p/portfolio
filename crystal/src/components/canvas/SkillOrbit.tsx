'use client';

import { useCursor } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type RefObject, useRef } from 'react';
import { type Group, MathUtils, type Mesh, type MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { type SkillGroup, skills } from '@/data/resume';
import { MOST_SKILLS, skillHoverId, skillStops } from '@/data/zones';
import { HERO_ANCHOR, ORBIT } from '@/lib/cameraPath';
import { scroll, scrollToProgress, worldLabels } from '@/lib/frameState';
import { usePrefersReducedMotion } from '@/lib/quality';
import { useScene } from '@/lib/store';
import { useActiveSkill } from '@/lib/useActiveSkill';
import { skillIcon } from './skillIcons';

const { damp, lerp, smoothstep } = MathUtils;

/** Angle between neighbouring groups on the orbit. */
const STEP = (Math.PI * 2) / skills.length;
/** The orbit unfolds out of the monolith as the scroll enters this stretch, and folds back after it. */
const AWAKE = { from: 0.08, to: 0.43 };
/** How far a group's skills fan out from it when it is at the front, in metres. */
const FAN = 1.18;
/** Height of a skill's logo when its group is at the front, and when it is tucked away, in metres. */
const LOGO = { front: 0.44, tucked: 0.13 };

/** Values the orbit works out once a frame and every group reads. */
type Shared = {
  /** How far the orbit has turned, in radians. */
  angle: number;
  /** 0 folded into the monolith, 1 fully out. */
  wake: number;
  /** 0 to 1: whether the HTML labels should show. */
  labels: number;
  /** Whether the scroll is in the Skills zone. Outside it, no group opens up. */
  live: boolean;
};

/**
 * Where each skill sits around its group, as an angle in the plane facing the camera (0 is to the
 * right). They split left and right and never sit straight above or below, so labels have room.
 */
function fanAngles(count: number) {
  const right = Math.ceil(count / 2);
  const left = count - right;
  const spread = (n: number, centre: number) =>
    Array.from({ length: n }, (_, i) => centre + (i - (n - 1) / 2) * MathUtils.degToRad(40));
  return [...spread(right, 0), ...spread(left, Math.PI)];
}

const cameraRight = new Vector3();
const cameraUp = new Vector3();
const point = new Vector3();
const sway = new Quaternion();
const UP = new Vector3(0, 1, 0);

/** Puts an HTML label at a point in the scene. `side` says which edge of the label meets the point. */
function placeLabel(
  id: string,
  at: Vector3,
  opacity: number,
  side: 'left' | 'right' | 'centre',
  camera: Parameters<Vector3['project']>[0],
  size: { width: number; height: number },
) {
  const label = worldLabels.get(id);
  if (!label) return;
  point.copy(at).project(camera);
  const shown = point.z < 1 ? opacity : 0;
  label.style.opacity = shown.toFixed(2);
  if (shown <= 0) return;
  const x = (point.x * 0.5 + 0.5) * size.width;
  const y = (0.5 - point.y * 0.5) * size.height;
  const anchor =
    side === 'right' ? 'translate(58px, -50%)' : side === 'left' ? 'translate(calc(-100% - 58px), -50%)' : 'translate(-50%, 0)';
  label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${anchor}`;
  // Long names wrap, and wrap toward the point they belong to.
  label.style.textAlign = side === 'left' ? 'right' : side === 'right' ? 'left' : 'center';
}

/* One group ------------------------------------------------------------------------------ */

type SkillClusterProps = {
  group: SkillGroup;
  index: number;
  active: boolean;
  shared: RefObject<Shared>;
};

/** One skill group: a crystal on the orbit, with a 3D logo for each skill in the group. */
function SkillCluster({ group, index, active, shared }: SkillClusterProps) {
  const setHovered = useScene((state) => state.setHovered);
  const core = useRef<Mesh>(null);
  const coreMaterial = useRef<MeshStandardMaterial>(null);
  const shards = useRef<(Mesh | null)[]>([]);
  const shardMaterials = useRef<(MeshStandardMaterial | null)[]>([]);
  const on = useRef(0);
  const reducedMotion = usePrefersReducedMotion();
  const angles = fanAngles(group.skills.length);
  const hoverId = skillHoverId(group.id);

  useFrame((frame, delta) => {
    if (!core.current) return;
    const dt = Math.min(delta, 0.05);
    const { angle, wake, labels } = shared.current;

    on.current = damp(on.current, active && shared.current.live ? 1 : 0, 5, dt);
    const lit = on.current;

    // Ride the orbit.
    const around = index * STEP + angle;
    core.current.position.set(Math.sin(around) * ORBIT.radius * wake, 0, Math.cos(around) * ORBIT.radius * wake);
    core.current.scale.setScalar((0.6 + lit * 0.55) * wake);
    core.current.rotation.y += dt * (0.25 + lit * 0.5);
    if (coreMaterial.current) coreMaterial.current.emissiveIntensity = 0.1 + lit * 0.9;

    // The logos sit tucked against the crystal, and fan out in the plane facing the camera when it is in front.
    cameraRight.setFromMatrixColumn(frame.camera.matrixWorld, 0);
    cameraUp.setFromMatrixColumn(frame.camera.matrixWorld, 1);
    const reach = lerp(0.3, FAN, lit);
    shards.current.forEach((shard, k) => {
      if (!shard) return;
      shard.position
        .copy(core.current!.position)
        .addScaledVector(cameraRight, Math.cos(angles[k]) * reach)
        .addScaledVector(cameraUp, Math.sin(angles[k]) * reach * 0.8);
      shard.scale.setScalar(lerp(LOGO.tucked, LOGO.front, lit) * wake);
      // Face the camera so the logo reads, and rock a little so its depth shows.
      const rock = reducedMotion ? 0 : Math.sin(frame.clock.elapsedTime * 0.7 + k * 1.7 + index) * 0.42;
      shard.quaternion.copy(frame.camera.quaternion).multiply(sway.setFromAxisAngle(UP, rock));
      const material = shardMaterials.current[k];
      if (material) material.emissiveIntensity = 0.25 + lit * 0.6;
    });

    // Only the group in front owns the labels.
    if (!active) return;
    const opacity = lit * labels;
    shards.current.forEach((shard, k) => {
      if (!shard) return;
      shard.getWorldPosition(point);
      placeLabel(`skill-${k}`, point.clone(), opacity, Math.cos(angles[k]) >= 0 ? 'right' : 'left', frame.camera, frame.size);
    });
    for (let k = group.skills.length; k < MOST_SKILLS; k++) {
      const spare = worldLabels.get(`skill-${k}`);
      if (spare) spare.style.opacity = '0';
    }
    core.current.getWorldPosition(point);
    placeLabel('skill-group', point.clone().addScaledVector(cameraUp, -0.62), opacity, 'centre', frame.camera, frame.size);
  });

  return (
    <>
      <mesh
        ref={core}
        scale={0}
        onPointerOver={(event) => {
          if (shared.current.wake < 0.9) return;
          event.stopPropagation();
          setHovered(hoverId);
        }}
        onPointerOut={() => {
          if (useScene.getState().hovered === hoverId) setHovered(null);
        }}
        onClick={(event) => {
          if (shared.current.wake < 0.9) return;
          event.stopPropagation();
          scrollToProgress(skillStops[index]);
        }}
      >
        <octahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial ref={coreMaterial} flatShading color="#dcecf8" roughness={0.25} emissive="#8fb0cb" />
      </mesh>
      {group.skills.map((skill, k) => {
        const icon = skillIcon(skill);
        return (
          <mesh
            key={skill}
            ref={(mesh) => {
              shards.current[k] = mesh;
            }}
            geometry={icon.geometry}
            scale={0}
          >
            <meshStandardMaterial
              ref={(material) => {
                shardMaterials.current[k] = material;
              }}
              color={icon.color}
              emissive={icon.color}
              roughness={0.4}
            />
          </mesh>
        );
      })}
    </>
  );
}

/* The orbit ------------------------------------------------------------------------------ */

/**
 * Zone 2. The skills section of the resume as an orbit around the portrait: one crystal for each
 * group, and for each skill a 3D object made from its logo (see skillIcons.ts). Scrolling turns the
 * next group to the front, where its logos fan out and are named. Pointing at a crystal, or a row in
 * the list, does the same.
 */
export function SkillOrbit() {
  const active = useActiveSkill();
  const inZone = useScene((state) => state.zone === 'skills');
  const pointedAt = useScene((state) => state.hovered?.startsWith('skill:') ?? false);
  useCursor(pointedAt);

  const root = useRef<Group>(null);
  const track = useRef<Mesh>(null);
  const shared = useRef<Shared>({ angle: 0, wake: 0, labels: 0, live: false });

  useFrame((frame, delta) => {
    if (!root.current) return;
    const dt = Math.min(delta, 0.05);
    const state = shared.current;

    const awake = scroll.progress > AWAKE.from && scroll.progress < AWAKE.to;
    state.wake = damp(state.wake, awake ? 1 : 0, 2.6, dt);
    state.live = inZone;
    state.labels = damp(state.labels, inZone ? 1 : 0, 6, dt);
    root.current.visible = state.wake > 0.01;
    if (!root.current.visible) {
      // Folded away: make sure no label is left hanging.
      if (state.labels < 0.01) {
        worldLabels.get('skill-group')?.style.setProperty('opacity', '0');
        for (let k = 0; k < MOST_SKILLS; k++) worldLabels.get(`skill-${k}`)?.style.setProperty('opacity', '0');
      }
      return;
    }

    // Turn the orbit so the active group faces the camera, going the short way round.
    const front = Math.atan2(frame.camera.position.x - HERO_ANCHOR[0], frame.camera.position.z - HERO_ANCHOR[2]);
    const turn = front - active * STEP - state.angle;
    state.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-3.2 * dt));

    // Upright screens are narrow: draw the orbit a little smaller there.
    root.current.scale.setScalar(frame.size.width < frame.size.height ? 0.85 : 1);
    track.current?.scale.setScalar(smoothstep(state.wake, 0, 1));
  });

  return (
    <group ref={root} position={[HERO_ANCHOR[0], ORBIT.y, HERO_ANCHOR[2]]} visible={false}>
      {/* The path the crystals ride on. */}
      <mesh ref={track} rotation-x={Math.PI / 2}>
        <torusGeometry args={[ORBIT.radius, 0.005, 6, 180]} />
        <meshBasicMaterial color="#8fb0cb" transparent opacity={0.4} />
      </mesh>
      {skills.map((group, index) => (
        <SkillCluster key={group.id} group={group} index={index} active={index === active} shared={shared} />
      ))}
    </group>
  );
}
