import { languages, layers, person } from '@/data/resume';
import { corridorShards, SHARD_KIND_LABEL } from '@/data/zones';
import { ContactLinks } from './ContactLinks';
import { ScrollWindow } from './ScrollWindow';
import { VaultList } from './VaultList';
import { ZoneScramble } from './ZoneSection';

const heading = 'sharp text-[clamp(1.75rem,5vw,3.75rem)] leading-none font-extralight tracking-[-0.02em]';
const list = 'mt-4 border-t border-hairline sm:mt-7';

/**
 * Zone 1, in two beats. First the name and positioning, beside the portrait. Then, as the camera
 * swings past the monolith, the five layers of the stack and the tools for each.
 */
export function HeroPanel() {
  return (
    <div className="grid">
      <ScrollWindow from={0} to={0.115} className="col-start-1 row-start-1 self-end">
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
      </ScrollWindow>

      <ScrollWindow from={0.125} to={0.2} className="col-start-1 row-start-1 max-w-md self-end lg:justify-self-end">
        <h2 className={heading}>The stack</h2>
        <dl className={list}>
          {layers.map((layer) => (
            <div key={layer.id} className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-hairline py-2 sm:py-2.5">
              <dt className="hud pt-0.5 text-glacier">{layer.name}</dt>
              <dd className="text-[0.8125rem]/5 text-rime/85">{layer.tools.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </ScrollWindow>
    </div>
  );
}

/** Zone 2. Every shard in the corridor, newest first, each marked with what kind of thing it is. */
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

/** Zone 3. The six projects in the vault: a selection, and the heading says so. */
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

/** Zone 4. Contact links; pointing at one reshapes the particle field. */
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
