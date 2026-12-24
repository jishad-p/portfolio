'use client';

import { useMemo } from 'react';
import { Vector3 } from 'three';
import { vaultSlots } from '@/data/zones';
import { rowPoint, sampleCameraPath } from '@/lib/cameraPath';
import { scrollToProgress } from '@/lib/frameState';
import { useScene } from '@/lib/store';
import { ProjectMonolith } from './ProjectMonolith';

const eye = new Vector3();
const lookAt = new Vector3();

/** Zone 3. Stands one frosted block in the row beside the flight path for each project in the vault. */
export function ProjectVault({ transmission }: { transmission: boolean }) {
  const select = useScene((state) => state.select);

  const blocks = useMemo(
    () =>
      vaultSlots.map((slot, i) => {
        // A straight row would read as a shelf. Alternate blocks step out and down a little.
        const odd = i % 2 === 1;
        const position = rowPoint(slot.at, odd ? 0.45 : 0, odd ? -0.2 : 0.15);
        // Turn each block to face the spot the camera views it from.
        sampleCameraPath(slot.at, eye, lookAt);
        const rotationY = Math.atan2(eye.x - position.x, eye.z - position.z);
        return { ...slot, position: position.toArray(), rotationY };
      }),
    [],
  );

  return blocks.map(({ project, at, position, rotationY }) => (
    <ProjectMonolith
      key={project.id}
      project={project}
      position={position}
      rotationY={rotationY}
      transmission={transmission}
      onSelect={() => {
        select(project.id);
        scrollToProgress(at);
      }}
    />
  ));
}
