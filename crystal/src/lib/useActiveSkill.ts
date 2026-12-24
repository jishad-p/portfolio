import { skills } from '@/data/resume';
import { skillHoverId } from '@/data/zones';
import { useScene } from './store';

/**
 * Index of the skill group at the front of the orbit: the one being pointed at, in the scene or in
 * the list, and otherwise the one the scroll has reached.
 */
export function useActiveSkill(): number {
  const hovered = useScene((state) => state.hovered);
  const stepped = useScene((state) => state.skillStep);
  const pointed = skills.findIndex((group) => skillHoverId(group.id) === hovered);
  return pointed >= 0 ? pointed : stepped;
}
