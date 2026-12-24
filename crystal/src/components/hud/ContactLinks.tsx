'use client';

import { contactLinks } from '@/data/zones';
import { useScene } from '@/lib/store';
import { ZoneScramble } from './ZoneSection';

/**
 * The contact links. Pointing at one, or tabbing to it, reshapes the particle field behind the
 * panel (see ContactField), so each link has its own figure in the snow.
 */
export function ContactLinks() {
  const hovered = useScene((state) => state.hovered);
  const setHovered = useScene((state) => state.setHovered);

  return (
    <ul className="mt-4 border-t border-hairline sm:mt-7">
      {contactLinks.map((link) => {
        const external = link.href.startsWith('http');
        return (
          <li key={link.id} className="border-b border-hairline">
            <a
              href={link.href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noreferrer' : undefined}
              data-lit={hovered === link.id}
              onPointerEnter={() => setHovered(link.id)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(link.id)}
              onBlur={() => setHovered(null)}
              className="pointer-events-auto flex items-baseline justify-between gap-6 py-2.5 text-rime/75 transition-colors data-[lit=true]:text-rime sm:py-3.5"
            >
              <span className="sharp text-2xl font-extralight tracking-[-0.01em] sm:text-3xl">
                <ZoneScramble text={link.label} hover={false} replay={hovered === link.id} />
              </span>
              <span className="font-mono text-[0.6875rem] font-light break-all text-glacier">{link.value}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
