'use client';

import { skills } from '@/data/resume';
import { MOST_SKILLS, vaultSlots } from '@/data/zones';
import { worldLabels } from '@/lib/frameState';
import { useScene } from '@/lib/store';
import { useActiveSkill } from '@/lib/useActiveSkill';
import { ScrambleText } from './ScrambleText';

/** Hands an element to the scene under an id, and takes it back when the element goes. */
const register = (id: string) => (element: HTMLElement | null) => {
  if (!element) return;
  worldLabels.set(id, element);
  return () => {
    worldLabels.delete(id);
  };
};

const label = 'absolute top-0 left-0 opacity-0 will-change-transform';
/** A dark glow keeps small type readable where it crosses something bright in the scene. */
const overScene = 'max-w-44 [text-shadow:0_0_10px_#05070a,0_0_3px_#05070a]';

/** Names for the skill group at the front of the orbit, and for each skill fanned out around it. */
function SkillLabels() {
  const group = skills[useActiveSkill()];

  return (
    <>
      <p ref={register('skill-group')} className={`${label} ${overScene} hud text-glacier`}>
        <ScrambleText text={group.name} show hover={false} />
      </p>
      {Array.from({ length: MOST_SKILLS }, (_, k) => (
        <p key={k} ref={register(`skill-${k}`)} className={`${label} ${overScene} font-mono text-xs font-light text-rime`}>
          <ScrambleText text={group.skills[k] ?? ''} show hover={false} />
        </p>
      ))}
    </>
  );
}

/** A caption under each project block. */
function ProjectCaptions() {
  const hovered = useScene((state) => state.hovered);

  return vaultSlots.map(({ project }) => (
    <div key={project.id} ref={register(project.id)} className={`${label} w-44 border-t border-hairline pt-2`}>
      <p className="font-mono text-[0.6875rem] leading-4 text-rime">
        <ScrambleText text={project.name} show hover={false} replay={hovered === project.id} />
      </p>
      <p className="mt-0.5 text-xs leading-4 text-glacier">{project.kind}</p>
    </div>
  ));
}

/**
 * Text that follows things in the 3D scene. It is ordinary HTML, so the type stays crisp and
 * matches the rest of the HUD; each object in the scene moves its own label (see IceBlock and
 * SkillOrbit). Decorative: the same text is in the zone panels, which is where assistive technology
 * reads it. Hidden on phones, where the panel sits right under the object and a second label only collides.
 */
export function WorldLabels() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden max-sm:hidden">
      <SkillLabels />
      <ProjectCaptions />
    </div>
  );
}
