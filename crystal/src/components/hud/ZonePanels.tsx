import { languages, layers, person } from '@/data/resume';
import { contactLinks, corridorShards } from '@/data/zones';
import { VaultList } from './VaultList';
import { ZoneScramble } from './ZoneSection';

const heading = 'sharp text-[clamp(1.75rem,5vw,3.75rem)] leading-none font-extralight tracking-[-0.02em]';
const list = 'mt-4 border-t border-hairline sm:mt-7';

/** Zone 1. Name, title and positioning, with the five layers of the stack as a readout. */
export function HeroPanel() {
  return (
    <div className="grid items-end gap-12 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div>
        <p className="hud text-glacier">
          <ZoneScramble text={person.role} hover={false} />
        </p>
        <h1 className="sharp mt-4 text-[clamp(2.75rem,8.5vw,7.25rem)] leading-[0.94] font-extralight tracking-[-0.035em]">
          <ZoneScramble text={person.firstName} hover={false} duration={700} />{' '}
          <br />
          <ZoneScramble text={person.lastName} hover={false} duration={1000} delay={150} />
        </h1>
        <p className="mt-6 max-w-[34rem] text-base/7 text-rime/80">{person.summary}</p>
        <p className="hud mt-5 text-glacier">
          {person.availability}. {person.relocation}.
        </p>
      </div>

      <dl className="hidden border-t border-hairline lg:block">
        {layers.map((layer) => (
          <div key={layer.id} className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-hairline py-2.5">
            <dt className="hud pt-0.5 text-glacier">{layer.name}</dt>
            <dd className="text-[0.8125rem]/5 text-rime/85">{layer.tools.join(', ')}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Zone 2. Every shard in the corridor, newest first. */
export function CorridorPanel() {
  return (
    <div className="max-w-md">
      <h2 className={heading}>
        <ZoneScramble text="Experience" hover={false} />
      </h2>
      <ol className={list}>
        {corridorShards.map((shard) => (
          <li key={shard.id} className="border-b border-hairline py-1.5 sm:py-2">
            <p className="text-sm/5 sm:text-[0.9375rem]/5">{shard.title}</p>
            {/* On very short screens the list keeps its titles and drops the second line to fit. */}
            <p className="mt-0.5 text-xs/4 text-glacier [@media(max-height:600px)]:hidden">{shard.meta}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Zone 3. The six projects in the vault. */
export function VaultPanel() {
  return (
    <div className="max-w-md">
      <h2 className={heading}>
        <ZoneScramble text="Projects" hover={false} />
      </h2>
      <div className="mt-4 sm:mt-7">
        <VaultList />
      </div>
    </div>
  );
}

/** Zone 4. Contact links; hovering one will reshape the particle field. */
export function ContactPanel() {
  return (
    <div className="max-w-md">
      <h2 className={heading}>
        <ZoneScramble text="Get in touch" hover={false} />
      </h2>
      <p className="mt-4 text-base/7 text-rime/80 sm:mt-5">
        {person.availability}. {person.relocation}.
      </p>
      <ul className={list}>
        {contactLinks.map((link) => (
          <li key={link.id} className="border-b border-hairline">
            <a
              href={link.href}
              className="pointer-events-auto flex items-baseline justify-between gap-6 py-3 text-rime/85 transition-colors hover:text-rime"
            >
              <span className="hud text-glacier">{link.label}</span>
              <span className="text-sm break-all">
                <ZoneScramble text={link.value} />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs/5 text-glacier">
        {person.location}. {languages.join(', ')}.
      </p>
    </div>
  );
}
