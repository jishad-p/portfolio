'use client';

import { type MouseEvent, useEffect, useRef } from 'react';
import { person } from '@/data/resume';
import { ZONES, type Zone } from '@/data/zones';
import { cameraPosition, scroll, scrollToProgress } from '@/lib/frameState';
import { type QualityTier, useQualityTier } from '@/lib/quality';
import { sound } from '@/lib/sound';
import { useScene } from '@/lib/store';
import { AutoReturn } from './AutoReturn';
import { ScrambleText } from './ScrambleText';

const segment =
  'hud cursor-pointer px-2.5 py-1.5 text-glacier transition-colors hover:text-rime aria-pressed:bg-rime/10 aria-pressed:text-rime';
/** On phones each control is one button that flips its setting, to leave room for the name. */
const compact = 'hud cursor-pointer border border-hairline px-2.5 py-1.5 text-rime sm:hidden';

/* Quality -------------------------------------------------------------------------------- */

const TIERS: { id: QualityTier; label: string }[] = [
  { id: 'high', label: 'High' },
  { id: 'performance', label: 'Performance' },
];

/** High turns on refractive glass and post-processing; Performance swaps in the cheap versions. */
function QualityToggle() {
  const tier = useQualityTier();
  const setQualityChoice = useScene((state) => state.setQualityChoice);
  const other = tier === 'high' ? 'performance' : 'high';
  const label = TIERS.find((each) => each.id === tier)!.label;

  return (
    <>
      <div role="group" aria-label="Graphics quality" className="hud flex items-center gap-3 max-sm:hidden">
        <span className="text-glacier">Quality</span>
        <div className="flex border border-hairline">
          {TIERS.map(({ id, label: name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tier === id}
              onClick={() => setQualityChoice(id)}
              className={segment}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        aria-label={`Graphics quality: ${label}. Switch to ${other}.`}
        onClick={() => setQualityChoice(other)}
        className={compact}
      >
        {label}
      </button>
    </>
  );
}

/* Sound ---------------------------------------------------------------------------------- */

const SOUND_KEY = 'crystal-sound';

/** Turns the soundscape on or off and remembers the choice. Called from a click, as browsers require. */
function chooseSound(on: boolean) {
  if (on) void sound.enable();
  else sound.disable();
  useScene.getState().setSoundOn(on);
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  } catch {
    // Private browsing can refuse storage; the choice then lasts for this visit only.
  }
}

/** Keeps the soundscape in step with the page: arrivals, things pointed at, and how fast the scroll is moving. */
function useSoundscape() {
  const soundOn = useScene((state) => state.soundOn);

  // A returning visitor who chose sound gets it back on their first click or key press.
  useEffect(() => {
    let remembered = false;
    try {
      remembered = localStorage.getItem(SOUND_KEY) === 'on';
    } catch {
      // No storage, nothing remembered.
    }
    if (!remembered) return;
    const start = () => chooseSound(true);
    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, []);

  useEffect(() => {
    if (!soundOn) return;

    const stopListening = useScene.subscribe((state, previous) => {
      if (state.zone !== previous.zone) sound.arrive(ZONES.findIndex((zone) => zone.id === state.zone));
      if (state.hovered && state.hovered !== previous.hovered) sound.chime(state.hovered);
      if (state.skillStep !== previous.skillStep) sound.chime(state.skillStep, 0.6);
    });

    // Scroll speed, measured here from how far the page moved, eased so the sound never jumps.
    let last = scroll.progress;
    let speed = 0;
    const timer = window.setInterval(() => {
      const moved = Math.abs(scroll.progress - last) / 0.12;
      last = scroll.progress;
      speed += (Math.min(1, moved / 0.15) - speed) * 0.3;
      sound.motion(speed);
    }, 120);

    const onVisibility = () => (document.hidden ? sound.rest() : sound.wake());
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopListening();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [soundOn]);
}

function SoundToggle() {
  const soundOn = useScene((state) => state.soundOn);

  return (
    <>
      <div role="group" aria-label="Sound" className="hud flex items-center gap-3 max-sm:hidden">
        <span className="text-glacier">Sound</span>
        <div className="flex border border-hairline">
          <button type="button" aria-pressed={!soundOn} onClick={() => chooseSound(false)} className={segment}>
            Off
          </button>
          <button type="button" aria-pressed={soundOn} onClick={() => chooseSound(true)} className={segment}>
            On
          </button>
        </div>
      </div>
      <button
        type="button"
        aria-label={soundOn ? 'Sound is on. Turn it off.' : 'Sound is off. Turn it on.'}
        aria-pressed={soundOn}
        onClick={() => chooseSound(!soundOn)}
        className={`${compact} px-2`}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
          <path d="M2.5 6.5h2.2L8 3.8v8.4L4.7 9.5H2.5z" />
          {soundOn ? <path d="M10.2 5.8a3 3 0 0 1 0 4.4M12 4a5.5 5.5 0 0 1 0 8" /> : <path d="M10.5 6l3.5 4M14 6l-3.5 4" />}
        </svg>
      </button>
    </>
  );
}

/* Sections ------------------------------------------------------------------------------- */

/** Links to the zones. Plain anchors, so they still work before the scripts load. */
function ZoneRail() {
  const current = useScene((state) => state.zone);

  const go = (event: MouseEvent, zone: Zone) => {
    event.preventDefault();
    scrollToProgress(zone.home);
  };

  return (
    <nav aria-label="Sections" className="pointer-events-auto">
      <ol className="hud flex gap-3 sm:gap-6">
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

/* Telemetry ------------------------------------------------------------------------------ */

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

  // Phones have no room beside five section links, so the readout is for wider screens.
  return (
    <p aria-hidden="true" className="hud flex gap-6 whitespace-pre text-glacier tabular-nums max-sm:hidden">
      <span ref={position} className="hidden lg:inline" />
      <span>
        Scroll <span ref={percent} className="text-rime">000</span>%
      </span>
    </p>
  );
}

const { lat, lng } = person.coordinates;
const coordinates = `${lat.toFixed(4)}° N  ${lng.toFixed(4)}° E`;

const corner = 'absolute size-2.5 border-rime/40';

/** The fixed instrument frame: who, sound and quality, where, and how far along. */
export function HudFrame() {
  useSoundscape();

  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      <span aria-hidden="true" className={`${corner} top-3 left-3 border-t border-l sm:top-5 sm:left-5`} />
      <span aria-hidden="true" className={`${corner} top-3 right-3 border-t border-r sm:top-5 sm:right-5`} />
      <span aria-hidden="true" className={`${corner} bottom-3 left-3 border-b border-l sm:bottom-5 sm:left-5`} />
      <span aria-hidden="true" className={`${corner} right-3 bottom-3 border-r border-b sm:right-5 sm:bottom-5`} />

      <header className="absolute inset-x-5 top-6 flex items-center justify-between gap-3 sm:inset-x-10 sm:top-9">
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
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-8">
          <SoundToggle />
          <QualityToggle />
        </div>
      </header>

      <AutoReturn />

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
