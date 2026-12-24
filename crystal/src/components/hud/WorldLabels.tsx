'use client';

import { vaultSlots } from '@/data/zones';
import { worldLabels } from '@/lib/frameState';
import { useScene } from '@/lib/store';
import { ScrambleText } from './ScrambleText';

/**
 * Captions that follow things in the 3D scene. They are ordinary HTML, so the type stays crisp and
 * matches the rest of the HUD; each object in the scene moves its own caption (see ProjectMonolith).
 * Decorative: the same text is in the zone panels, which is where assistive technology reads it.
 * Hidden on phones, where the panel sits right under the object and a second caption only collides.
 */
export function WorldLabels() {
  const hovered = useScene((state) => state.hovered);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden max-sm:hidden">
      {vaultSlots.map(({ project }) => (
        <div
          key={project.id}
          ref={(element) => {
            if (!element) return;
            worldLabels.set(project.id, element);
            return () => {
              worldLabels.delete(project.id);
            };
          }}
          className="absolute top-0 left-0 w-44 border-t border-hairline pt-2 opacity-0 will-change-transform"
        >
          <p className="font-mono text-[0.6875rem] leading-4 text-rime">
            <ScrambleText text={project.name} show hover={false} replay={hovered === project.id} />
          </p>
          <p className="mt-0.5 text-xs leading-4 text-glacier">{project.kind}</p>
        </div>
      ))}
    </div>
  );
}
