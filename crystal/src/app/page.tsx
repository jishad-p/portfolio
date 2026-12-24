import { SceneLoader } from '@/components/canvas/SceneLoader';
import { HudFrame } from '@/components/hud/HudFrame';
import { ContactPanel, CorridorPanel, HeroPanel, SkillsPanel, VaultPanel } from '@/components/hud/ZonePanels';
import { ZoneSection } from '@/components/hud/ZoneSection';

// Three layers, back to front: the fixed canvas, the zone panels (the resume, as real HTML), and
// the HUD frame. Layout wrappers ignore the pointer so the scene underneath stays clickable.
export default function Page() {
  return (
    <>
      <SceneLoader />
      <main>
        <ZoneSection id="hero">
          <HeroPanel />
        </ZoneSection>
        <ZoneSection id="skills">
          <SkillsPanel />
        </ZoneSection>
        <ZoneSection id="corridor">
          <CorridorPanel />
        </ZoneSection>
        <ZoneSection id="vault">
          <VaultPanel />
        </ZoneSection>
        <ZoneSection id="contact">
          <ContactPanel />
        </ZoneSection>
      </main>
      <HudFrame />
    </>
  );
}
