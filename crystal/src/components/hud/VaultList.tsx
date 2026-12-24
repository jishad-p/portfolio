'use client';

import { vaultSlots } from '@/data/zones';
import { scrollToProgress } from '@/lib/frameState';
import { useScene } from '@/lib/store';
import { ZoneScramble } from './ZoneSection';

/**
 * The projects in the vault, as real buttons. This is the keyboard and screen-reader route to the
 * 3D blocks: pointing at a row lights its block, and choosing it flies the camera there.
 */
export function VaultList() {
  const hovered = useScene((state) => state.hovered);
  const setHovered = useScene((state) => state.setHovered);

  return (
    <ul className="border-t border-hairline">
      {vaultSlots.map(({ project, at }) => (
        <li key={project.id} className="border-b border-hairline">
          <button
            type="button"
            data-lit={hovered === project.id}
            onPointerEnter={() => setHovered(project.id)}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(project.id)}
            onBlur={() => setHovered(null)}
            onClick={() => scrollToProgress(at)}
            className="pointer-events-auto flex w-full cursor-pointer items-baseline justify-between gap-6 py-2 text-left sm:py-2.5 text-rime/75 transition-colors data-[lit=true]:text-rime"
          >
            <span className="text-[0.9375rem]">
              <ZoneScramble text={project.name} hover={false} replay={hovered === project.id} />
            </span>
            <span className="hidden text-right text-xs text-glacier sm:block">{project.kind}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
