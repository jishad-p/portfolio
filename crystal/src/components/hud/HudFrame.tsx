'use client';

import { type MouseEvent, useEffect, useRef } from 'react';
import { person } from '@/data/resume';
import { ZONES, type Zone } from '@/data/zones';
import { cameraPosition, scroll, scrollToProgress } from '@/lib/frameState';
import { type QualityTier, useQualityTier } from '@/lib/quality';
import { useScene } from '@/lib/store';
import { ScrambleText } from './ScrambleText';

const TIERS: { id: QualityTier; label: string }[] = [
  { id: 'high', label: 'High' },
  { id: 'performance', label: 'Performance' },
];

/** High turns on refractive glass and post-processing; Performance swaps in the cheap versions. */
function QualityToggle() {
  const tier = useQualityTier();
  const setQualityChoice = useScene((state) => state.setQualityChoice);

  return (
    <div role="group" aria-label="Graphics quality" className="hud pointer-events-auto flex items-center gap-3">
      <span className="text-glacier max-sm:sr-only">Quality</span>
      <div className="flex border border-hairline">
        {TIERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tier === id}
            onClick={() => setQualityChoice(id)}
            className="hud cursor-pointer px-2.5 py-1.5 text-glacier transition-colors hover:text-rime aria-pressed:bg-rime/10 aria-pressed:text-rime"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Links to the four zones. Plain anchors, so they still work before the scripts load. */
function ZoneRail() {
  const current = useScene((state) => state.zone);

  const go = (event: MouseEvent, zone: Zone) => {
    event.preventDefault();
    scrollToProgress(zone.home);
  };

  return (
    <nav aria-label="Sections" className="pointer-events-auto">
      <ol className="hud flex gap-3 min-[360px]:gap-4 sm:gap-6">
        {ZONES.map((zone) => (
          <li key={zone.id}>
            <a
              href={`#${zone.id}`}
              aria-current={current === zone.id ? 'true' : undefined}
              onClick={(event) => go(event, zone)}
              className="block border-t border-transparent pt-2 text-glacier transition-colors hover:text-rime aria-[current]:border-rime aria-[current]:text-rime"
            >
              <ScrambleText text={zone.label} />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

const padded = (value: number) => `${value < 0 ? '-' : '+'}${Math.abs(value).toFixed(2).padStart(5, '0')}`;

/** Live scroll and camera readout. Written straight to the DOM once a frame, outside React. */
function Telemetry() {
  const percent = useRef<HTMLSpanElement>(null);
  const position = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const write = (element: HTMLElement | null, text: string) => {
      if (element && element.textContent !== text) element.textContent = text;
    };
    const tick = () => {
      write(percent.current, String(Math.round(scroll.progress * 100)).padStart(3, '0'));
      write(
        position.current,
        `X ${padded(cameraPosition.x)}  Y ${padded(cameraPosition.y)}  Z ${padded(cameraPosition.z)}`,
      );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <p aria-hidden="true" className="hud flex gap-6 whitespace-pre text-glacier tabular-nums max-[359px]:hidden">
      <span ref={position} className="hidden lg:inline" />
      <span>
        <span className="max-sm:hidden">Scroll </span>
        <span ref={percent} className="text-rime">000</span>%
      </span>
    </p>
  );
}

const { lat, lng } = person.coordinates;
const coordinates = `${lat.toFixed(4)}° N  ${lng.toFixed(4)}° E`;

const corner = 'absolute size-2.5 border-rime/40';

/** The fixed instrument frame: who, quality, where, and how far along. */
export function HudFrame() {
  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      <span aria-hidden="true" className={`${corner} top-3 left-3 border-t border-l sm:top-5 sm:left-5`} />
      <span aria-hidden="true" className={`${corner} top-3 right-3 border-t border-r sm:top-5 sm:right-5`} />
      <span aria-hidden="true" className={`${corner} bottom-3 left-3 border-b border-l sm:bottom-5 sm:left-5`} />
      <span aria-hidden="true" className={`${corner} right-3 bottom-3 border-r border-b sm:right-5 sm:bottom-5`} />

      <header className="absolute inset-x-5 top-6 flex items-center justify-between gap-4 sm:inset-x-10 sm:top-9">
        <a
          href="#hero"
          onClick={(event) => {
            event.preventDefault();
            scrollToProgress(0);
          }}
          className="hud pointer-events-auto text-rime"
        >
          <ScrambleText text={person.name} />
        </a>
        <QualityToggle />
      </header>

      <footer className="absolute inset-x-5 bottom-6 flex items-end justify-between gap-6 sm:inset-x-10 sm:bottom-9">
        <ZoneRail />
        <div className="flex flex-col items-end gap-1.5">
          <p className="hud hidden whitespace-pre text-glacier md:block">
            <ScrambleText text={`${coordinates}  ${person.location}`} hover={false} delay={300} />
          </p>
          <Telemetry />
        </div>
      </footer>
    </div>
  );
}
