// UI state shared by the HTML layer and the 3D scene. Per-frame values live in frameState.ts instead.

import { create } from 'zustand';
import type { ZoneId } from '@/data/zones';
import type { QualityTier } from './quality';

type SceneState = {
  /** The zone the scroll is in. Decides which HTML panel is showing. */
  zone: ZoneId;
  /** The visitor's pick from the quality toggle. `null` means "decide from the device". */
  qualityChoice: QualityTier | null;
  /** Id of the shard or block under the cursor, whether it was hovered in 3D or in the HTML list. */
  hovered: string | null;
  /** Id of the shard or block whose detail drawer is open. */
  selected: string | null;
  /** Index of the skill group the scroll has turned to the front of the orbit. */
  skillStep: number;
  /** Whether the visitor has switched the soundscape on. It always starts off. */
  soundOn: boolean;
  setZone: (zone: ZoneId) => void;
  setQualityChoice: (tier: QualityTier) => void;
  setHovered: (id: string | null) => void;
  select: (id: string | null) => void;
  setSkillStep: (index: number) => void;
  setSoundOn: (on: boolean) => void;
};

export const useScene = create<SceneState>((set) => ({
  zone: 'hero',
  qualityChoice: null,
  hovered: null,
  selected: null,
  skillStep: 0,
  soundOn: false,
  setZone: (zone) => set({ zone }),
  setQualityChoice: (qualityChoice) => set({ qualityChoice }),
  setHovered: (hovered) => set({ hovered }),
  select: (selected) => set({ selected }),
  setSkillStep: (skillStep) => set({ skillStep }),
  setSoundOn: (soundOn) => set({ soundOn }),
}));
