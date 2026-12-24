'use client';

import { useCursor } from '@react-three/drei';
import { useMemo } from 'react';
import { Color, type Vector3Tuple } from 'three';
import type { Project } from '@/data/resume';
import { useScene } from '@/lib/store';
import { IceBlock, type IceSize } from './IceBlock';
import { ProjectCore } from './ProjectCore';

/** A block takes the shape of what it holds: tall for phone apps, wide for websites. */
export const BLOCK_SIZE: Record<Project['shape'], IceSize> = {
  tall: [1.3, 1.82, 0.38],
  wide: [1.9, 1.24, 0.38],
};

/** The block the camera has stopped at clears most of the way by itself, so nobody has to find the hover. */
const ON_SHOW = { near: 5.6, far: 8.2, clarity: 0.82 };

export type ProjectMonolithProps = {
  project: Project;
  position: Vector3Tuple;
  /** Turn about the vertical axis, in radians. Use it to face the block toward the flight path. */
  rotationY?: number;
  /** Refractive frosted glass (high tier), or the cheap Fresnel shell (performance tier). */
  transmission: boolean;
  onSelect?: (project: Project) => void;
};

/**
 * One project, sealed in a block of frosted ice with its screens inside.
 * The block turns toward the cursor; the frost clears when the camera stops at it, and fully on hover.
 */
export function ProjectMonolith({ project, position, rotationY, transmission, onSelect }: ProjectMonolithProps) {
  const hovered = useScene((state) => state.hovered === project.id);
  const setHovered = useScene((state) => state.setHovered);
  useCursor(hovered);

  const tint = useMemo(() => new Color().setHSL(project.hue / 360, 0.85, 0.6), [project.hue]);

  return (
    <IceBlock
      size={BLOCK_SIZE[project.shape]}
      position={position}
      rotationY={rotationY}
      transmission={transmission}
      tint={tint}
      hovered={hovered}
      defrost={ON_SHOW}
      captionId={project.id}
      onHoverChange={(over) => {
        if (over) setHovered(project.id);
        else if (useScene.getState().hovered === project.id) setHovered(null);
      }}
      onSelect={() => onSelect?.(project)}
    >
      <ProjectCore project={project} tint={tint} />
    </IceBlock>
  );
}
