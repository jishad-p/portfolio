import { languages, person } from '@/data/resume';
import { corridorShards, SHARD_KIND_LABEL } from '@/data/zones';
import { ContactLinks } from './ContactLinks';
import { SkillList } from './SkillList';
import { VaultList } from './VaultList';
import { ZoneScramble } from './ZoneSection';

const heading = 'sharp text-[clamp(1.75rem,5vw,3.75rem)] leading-none font-extralight tracking-[-0.02em]';
const list = 'mt-4 border-t border-hairline sm:mt-7';

/** Zone 1. Name, title and positioning, beside the portrait. */
export function HeroPanel() {
  return (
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
  );
}

/** Zone 2. The skills section of the resume; the group at the front of the orbit is open. */
export function SkillsPanel() {
  return (
    <div className="max-w-md">
      <h2 className={heading}>
        <ZoneScramble text="Skills" hover={false} />
      </h2>
      <SkillList />
      <p className="mt-3 text-[0.6875rem]/4 text-glacier/70 max-sm:hidden">
        Logos are trademarks of their owners, shown here to name the technology.
      </p>
    </div>
  );
}

/** Zone 3. Every shard in the corridor, newest first, each marked with what kind of thing it is. */
export function CorridorPanel() {
  return (
    <div className="max-w-md">
      <h2 className={heading}>
        <ZoneScramble text="Experience" hover={false} />
      </h2>
      <ol className={list}>
        {corridorShards.map((shard) => (
          <li key={shard.id} className="border-b border-hairline py-1 sm:py-2">
            <p className="flex items-baseline justify-between gap-4 text-sm/5 sm:text-[0.9375rem]/5">
              {shard.title}
              <span className="hud shrink-0 text-glacier">{SHARD_KIND_LABEL[shard.kind]}</span>
            </p>
            {/* On very short screens the list keeps its titles and drops the second line to fit. */}
            <p className="mt-0.5 text-xs/4 text-glacier [@media(max-height:640px)]:hidden">{shard.meta}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Zone 4. The six projects in the vault: a selection, and the heading says so. */
export function VaultPanel() {
  return (
    <div className="max-w-md">
      <h2 className={heading}>
        <ZoneScramble text="Some of my projects" hover={false} />
      </h2>
      <div className="mt-4 sm:mt-7">
        <VaultList />
      </div>
    </div>
  );
}

/** Zone 5. Contact links; pointing at one reshapes the particle field. */
export function ContactPanel() {
  return (
    <div className="max-w-md">
      <h2 className={heading}>
        <ZoneScramble text="Get in touch" hover={false} />
      </h2>
      <p className="mt-4 text-base/7 text-rime/80 sm:mt-5">
        {person.availability}. {person.relocation}.
      </p>
      <ContactLinks />
      <p className="mt-5 text-xs/5 text-glacier">
        {person.location}. {languages.join(', ')}.
      </p>
    </div>
  );
}
