// The spatial content map: which part of the resume lives where along the scroll.
// The HTML panels and the 3D scene both read from this file, so they cannot drift apart.
// Kept free of three.js imports so the HUD can use it without pulling in the 3D bundle.

import { education, experience, moreWork, person, projects, recognition, skills, type Project } from './resume';

const project = (id: string) => projects.find((entry) => entry.id === id)!;

export type ZoneId = 'hero' | 'skills' | 'corridor' | 'vault' | 'contact';

export type Zone = {
  id: ZoneId;
  label: string;
  /** Scroll progress (0 to 1) where the zone begins and ends. */
  start: number;
  end: number;
  /** Where the section links land: just inside the zone, with its content in view. */
  home: number;
};

/** The camera keyframes in lib/cameraPath.ts are spaced so these boundaries fall exactly on a keyframe. */
export const ZONES: readonly Zone[] = [
  { id: 'hero', label: 'Intro', start: 0, end: 0.1, home: 0 },
  { id: 'skills', label: 'Skills', start: 0.1, end: 0.4, home: 0.17 },
  { id: 'corridor', label: 'Experience', start: 0.4, end: 0.5, home: 0.43 },
  { id: 'vault', label: 'Projects', start: 0.5, end: 0.8, home: 0.52 },
  { id: 'contact', label: 'Contact', start: 0.8, end: 1, home: 1 },
];

/** Length of the whole journey in viewport heights. Raise it for a slower flight. */
export const SCROLL_SPAN_VH = 1100;

export function zoneAt(progress: number): Zone {
  return ZONES.find((zone) => progress < zone.end) ?? ZONES[ZONES.length - 1];
}

/** CSS height that makes a zone's <section> own exactly its share of the scroll. */
export function zoneHeight(zone: Zone): string {
  const share = (zone.end - zone.start) * SCROLL_SPAN_VH;
  // Scrolling stops one viewport before the end of the page, so the last zone gets that viewport back.
  return `${share + (zone.end === 1 ? 100 : 0)}vh`;
}

/** Evenly spaced stops between two scroll positions. */
const stations = (count: number, from: number, to: number) =>
  Array.from({ length: count }, (_, i) => from + ((to - from) * i) / Math.max(1, count - 1));

/* Zone 2: skill orbit --------------------------------------------------------------------- */

/** Scroll progress at which each skill group, in resume order, turns to the front of the orbit. */
export const skillStops = stations(skills.length, 0.17, 0.385);

/** The skill group in front at a given scroll progress: the last stop the scroll has reached. */
export function skillAt(progress: number): number {
  const gap = skillStops[1] - skillStops[0];
  return Math.max(0, Math.min(skills.length - 1, Math.floor((progress - skillStops[0]) / gap + 0.5)));
}

/** The most skills any one group has. That many labels are kept ready in the scene. */
export const MOST_SKILLS = Math.max(...skills.map((group) => group.skills.length));

/** How a skill group is named in the shared hover state, so it cannot collide with a project id. */
export const skillHoverId = (groupId: string) => `skill:${groupId}`;

/* Zone 3: experience corridor ------------------------------------------------------------ */

export type ShardKind = 'work' | 'lead' | 'certification' | 'award' | 'education' | 'volunteering';

/** What each kind is called on the page, so a certificate is never mistaken for an employer. */
export const SHARD_KIND_LABEL: Record<ShardKind, string> = {
  work: 'Work',
  lead: 'Team lead',
  certification: 'Certification',
  award: 'Award',
  education: 'Education',
  volunteering: 'Volunteering',
};

export type Shard = {
  id: string;
  kind: ShardKind;
  title: string;
  meta: string;
  /** Scroll progress at which the camera draws level with this shard. */
  at: number;
};

const role = (id: string): Omit<Shard, 'at'> => {
  const job = experience.find((entry) => entry.id === id)!;
  const until = job.to === 'Present' ? 'present' : job.to;
  return { id, kind: 'work', title: job.company, meta: `${job.role}, ${job.from} to ${until}` };
};

const tedx = moreWork.find((entry) => entry.id === 'tedx')!;
const ateIt = project('ateit');
const [stateRecognition, millionPrompters] = recognition;

// Newest first, the order the camera meets them.
const shardOrder: Omit<Shard, 'at'>[] = [
  role('pinetree'),
  {
    id: millionPrompters.id,
    kind: 'certification',
    title: 'One Million Prompters',
    meta: 'Prompt engineering, Dubai Future Foundation, March 2026',
  },
  // Built at Pinetree. It has a shard of its own for the team-lead role, as TEDx does under Farook College.
  { id: ateIt.id, kind: 'lead', title: ateIt.name, meta: `Team lead, ${ateIt.kind.toLowerCase()}` },
  role('farook'),
  { id: stateRecognition.id, kind: 'award', title: stateRecognition.title, meta: 'For the NSS management app' },
  { id: tedx.id, kind: 'lead', title: tedx.title, meta: 'Technology lead, team of 4' },
  role('alhind'),
  role('screl'),
  { id: education.id, kind: 'education', title: education.title, meta: 'Farook College, expected March 2027' },
  {
    id: 'volunteering',
    kind: 'volunteering',
    title: 'Volunteering',
    meta: 'Kerala disaster response corps, National Service Scheme',
  },
];

export const corridorShards: Shard[] = shardOrder.map((shard, i) => ({
  ...shard,
  at: stations(shardOrder.length, 0.41, 0.49)[i],
}));

/* Zone 4: project vault ------------------------------------------------------------------ */

export type VaultSlot = {
  project: Project;
  /** Scroll progress at which this block is the one in front of the camera. */
  at: number;
};

// Six blocks. The Alhind apps and Sinca are told inside their role's shard instead, and Ate-It is a
// leadership shard in the corridor.
const vaultOrder = ['nss', 'devoc', 'changan', 'binhilal', 'myskilldb', 'cassie'];

export const vaultSlots: VaultSlot[] = vaultOrder.map((id, i) => ({
  project: project(id),
  at: stations(vaultOrder.length, 0.52, 0.77)[i],
}));

/* Zone 5: contact field ------------------------------------------------------------------ */

export type ContactLink = {
  id: string;
  label: string;
  value: string;
  href: string;
  /** The shape the particle field takes while this link is hovered. */
  shape: 'paper-plane' | 'lattice' | 'branches';
};

export const contactLinks: ContactLink[] = [
  { id: 'email', label: 'Email', value: person.email, href: `mailto:${person.email}`, shape: 'paper-plane' },
  { id: 'linkedin', label: 'LinkedIn', value: 'jishad-pukkunnummal', href: person.linkedin, shape: 'lattice' },
  { id: 'github', label: 'GitHub', value: 'jishad-p', href: person.github, shape: 'branches' },
];
