// A 3D object for every skill on the resume.
//
// Where the technology has a logo, the object is that logo: the official mark from Simple Icons
// (simpleicons.org, CC0), in the brand's own colour, extruded straight back so the face is unchanged.
// The logos are trademarks of their owners and are used here only to name the technology.
// Skills that are ideas and not products get a plain icon drawn for this site.

import {
  siAndroid,
  siAndroidstudio,
  siAppstore,
  siClaude,
  siCpanel,
  siCss,
  siDart,
  siDjango,
  siDotnet,
  siFirebase,
  siFlutter,
  siGit,
  siGoogleplay,
  siHtml5,
  siIos,
  siJavascript,
  siJsonwebtokens,
  siMysql,
  siNeon,
  siNextdotjs,
  siPostgresql,
  siPython,
  siRender,
  siSupabase,
  siVercel,
  siXcode,
} from 'simple-icons';
import { type BufferGeometry, Color, ExtrudeGeometry } from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

type Mark = { path: string; hex: string };

/** Drawn for this site, on the same 24-unit grid as the logos. */
const DRAWN: Record<string, string> = {
  // Request out, response back.
  exchange: 'M4 7h12V5l5 3-5 3V9H4zM20 15H8v-2l-5 3 5 3v-2h12z',
  // A shield with a keyhole.
  shield: 'M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5zM12 8a2 2 0 0 0-1 3.7V15h2v-3.3A2 2 0 0 0 12 8z',
  // Three servers in a rack.
  rack: 'M3 4h18v4H3zM5 5.5v1h2v-1zM3 10h18v4H3zM5 11.5v1h2v-1zM3 16h18v4H3zM5 17.5v1h2v-1z',
  // Two systems joined.
  link: 'M5 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 11h8v2H8z',
  // A bug.
  bug: 'M12 7a4 4 0 0 1 4 4v4a4 4 0 0 1-8 0v-4a4 4 0 0 1 4-4zM12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM4 9h4v1.5H4zM3 12.5h5V14H3zM4 16h4v1.5H4zM16 9h4v1.5h-4zM16 12.5h5V14h-5zM16 16h4v1.5h-4z',
  // One part feeding two.
  diagram: 'M9 3h6v5H9zM11.25 8h1.5v4h-1.5zM5.25 12h13.5v1.5H5.25zM5.25 13.5h1.5V16h-1.5zM17.25 13.5h1.5V16h-1.5zM3 16h6v5H3zM15 16h6v5h-6z',
  // A command prompt.
  prompt: 'M4 6.5l7 5.5-7 5.5v-2.7L7.6 12 4 9.2zM12 15.5h8v2h-8z',
  // Code brackets.
  code: 'M9 6l-6 6 6 6 1.4-1.4L5.8 12l4.6-4.6zM15 6l6 6-6 6-1.4-1.4 4.6-4.6-4.6-4.6zM13.2 4l1.9.5-4.3 15.5-1.9-.5z',
  // Lifting off.
  lift: 'M12 3l6 7h-4v6h-4v-6H6zM6 19h12v2H6z',
};

const ICE = 'cfe6f7';
const drawn = (name: keyof typeof DRAWN): Mark => ({ path: DRAWN[name], hex: ICE });

/** Skill name, exactly as the resume spells it, to its mark. */
const MARKS: Record<string, Mark> = {
  Flutter: siFlutter,
  Dart: siDart,
  Android: siAndroid,
  iOS: siIos,
  'Next.js': siNextdotjs,
  JavaScript: siJavascript,
  HTML: siHtml5,
  CSS: siCss,
  Python: siPython,
  'Django REST Framework (DRF)': siDjango,
  'ASP.NET MVC Web API': siDotnet,
  'REST APIs': drawn('exchange'),
  'JWT (JSON Web Token) Authentication': siJsonwebtokens,
  'Role-Based Access Control (RBAC)': drawn('shield'),
  PostgreSQL: siPostgresql,
  MySQL: siMysql,
  'Firebase Firestore': siFirebase,
  Supabase: siSupabase,
  Neon: siNeon,
  Vercel: siVercel,
  Render: siRender,
  'VPS Hosting': drawn('rack'),
  cPanel: siCpanel,
  'Google Play Console': siGoogleplay,
  'App Store Connect': siAppstore,
  'Android Studio': siAndroidstudio,
  Xcode: siXcode,
  Git: siGit,
  'API Integration': drawn('link'),
  Debugging: drawn('bug'),
  'System Architecture': drawn('diagram'),
  'Prompt Engineering': drawn('prompt'),
  // No openly licensed logo exists for these two, so they get drawn icons.
  'OpenAI Codex': drawn('code'),
  'Claude Code': siClaude,
  'Google Antigravity': drawn('lift'),
};

/** How thick each object is, on the 24-unit grid the marks are drawn on. */
const DEPTH = 3.2;

const loader = new SVGLoader();
const cache = new Map<string, { geometry: BufferGeometry; color: Color }>();

/** The object for a skill: its geometry, about one metre across, and the colour to show it in. */
export function skillIcon(skill: string) {
  const cached = cache.get(skill);
  if (cached) return cached;

  const mark = MARKS[skill] ?? drawn('diagram');
  // Marks drawn here cut their holes with the even-odd rule; the logos use the default.
  const rule = mark.hex === ICE ? ' fill-rule="evenodd"' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path${rule} d="${mark.path}"/></svg>`;
  const shapes = loader.parse(svg).paths.flatMap((path) => path.toShapes());
  const geometry = new ExtrudeGeometry(shapes, { depth: DEPTH, bevelEnabled: false, curveSegments: 6 });
  geometry.rotateX(Math.PI); // SVG measures y downward
  geometry.center();
  geometry.scale(1 / 24, 1 / 24, 1 / 24);

  // Several brands are black, which would vanish against the void. Those are shown in their
  // light version, which is how the brands themselves appear on dark backgrounds.
  const color = new Color(`#${mark.hex}`);
  const luminance = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
  if (luminance < 0.06) color.set('#eef4f9');

  const icon = { geometry, color };
  cache.set(skill, icon);
  return icon;
}
