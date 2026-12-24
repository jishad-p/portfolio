'use client';

import { skills } from '@/data/resume';
import { skillHoverId, skillStops } from '@/data/zones';
import { scrollToProgress } from '@/lib/frameState';
import { useScene } from '@/lib/store';
import { useActiveSkill } from '@/lib/useActiveSkill';

/**
 * The skill groups as a list, with the group in front of the orbit opened to show its skills. Every
 * group's skills stay in the page, opened or not, so nothing is hidden from assistive technology.
 */
export function SkillList() {
  const active = useActiveSkill();
  const setHovered = useScene((state) => state.setHovered);

  return (
    <ul className="mt-4 border-t border-hairline sm:mt-7">
      {skills.map((group, index) => {
        const open = index === active;
        return (
          <li key={group.id} className="border-b border-hairline">
            <button
              type="button"
              aria-expanded={open}
              data-lit={open}
              onPointerEnter={(event) => {
                // A finger landing on a row is a tap, not a hover.
                if (event.pointerType === 'mouse') setHovered(skillHoverId(group.id));
              }}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(skillHoverId(group.id))}
              onBlur={() => setHovered(null)}
              onClick={() => scrollToProgress(skillStops[index])}
              className="pointer-events-auto block w-full cursor-pointer py-1.5 text-left text-sm text-rime/60 transition-colors data-[lit=true]:text-rime sm:py-2 sm:text-[0.9375rem]"
            >
              {group.name}
            </button>
            <div
              data-open={open}
              className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 data-[open=true]:grid-rows-[1fr]"
            >
              <p className="overflow-hidden text-[0.8125rem]/5 text-glacier">
                <span className="block pb-2.5">{group.skills.join(', ')}</span>
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
