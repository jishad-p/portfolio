'use client';

import { createContext, type ReactNode, useContext } from 'react';
import { ZONES, type ZoneId, zoneHeight } from '@/data/zones';
import { scrollToProgress } from '@/lib/frameState';
import { useScene } from '@/lib/store';
import { ScrambleText, type ScrambleTextProps } from './ScrambleText';

const ZoneActive = createContext(true);

/**
 * One zone of the page. The <section> is an empty stretch of real scroll: its height is the zone's
 * share of the journey. The content sits in a fixed panel on top of the canvas and is shown while
 * the scroll is inside the zone, so panels cross-fade in place instead of sliding past the 3D scene.
 */
export function ZoneSection({ id, children }: { id: ZoneId; children: ReactNode }) {
  const zone = ZONES.find((entry) => entry.id === id)!;
  const active = useScene((state) => state.zone === id);

  return (
    <section id={id} aria-label={zone.label} style={{ height: zoneHeight(zone) }}>
      <div
        data-active={active}
        // Tabbing into a panel that is off stage brings its zone on stage.
        onFocusCapture={() => {
          if (!active) scrollToProgress(zone.home);
        }}
        className="zone-panel pointer-events-none fixed inset-0 z-10 flex flex-col justify-end px-5 pt-20 pb-16 opacity-0 transition-opacity duration-500 data-[active=true]:opacity-100 sm:px-10 sm:pb-24"
      >
        <ZoneActive value={active}>{children}</ZoneActive>
      </div>
    </section>
  );
}

/** ScrambleText that decodes each time its zone comes on stage. */
export function ZoneScramble(props: Omit<ScrambleTextProps, 'show'>) {
  return <ScrambleText {...props} show={useContext(ZoneActive)} />;
}
