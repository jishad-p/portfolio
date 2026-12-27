import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/anek-malayalam';
import '../shared/base.css';
import './style.css';
// A local copy of the display font, if there is one. It is not in the repository; see the note in style.css.
import.meta.glob('./fonts.local.css', { eager: true });
import qrcode from 'qrcode-generator';
import { h, out } from '../shared/dom.js';
import {
  person,
  layers,
  otherSkills,
  projects,
  moreWork,
  experience,
  recognition,
  press,
  education,
  volunteering,
  languages,
  layerName,
} from '../content.js';
import { createScene, softwareGL, CONCEPTS } from './scene.js';
import { SCENERIES } from './world.js';

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const byId = (id) => projects.find((p) => p.id === id);
const demoProject = byId('nss');
const layerOrder = ['mobile', 'web', 'api', 'data', 'release'];
const storeLinks = (p) => p.links.filter((l) => l.type === 'play' || l.type === 'appstore');
const storeName = (l) => (l.type === 'play' ? 'Google Play' : 'App Store');
const two = (n) => String(n).padStart(2, '0');
const num = (n) => h('span', { class: 'num' }, `(${two(n)})`);

// ---------- QR codes ----------
function qrModules(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

function qrImage(text, label) {
  const modules = qrModules(text);
  const n = modules.length;
  const cell = 6;
  const quiet = 3;
  const canvas = h('canvas', { width: (n + quiet * 2) * cell, height: (n + quiet * 2) * cell, role: 'img', 'aria-label': `QR code: ${label}` });
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#0c0c0b';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (modules[r][k]) c.fillRect((k + quiet) * cell, (r + quiet) * cell, cell, cell);
  return canvas;
}

// ---------- Top bar: four columns of plain facts ----------
const clock = h('time', {}, '');
const briefButtons = [];
function briefToggle(label, className) {
  const b = h('button', { type: 'button', class: className, 'aria-pressed': 'false' }, label);
  b.addEventListener('click', () => setBrief(root.dataset.mode !== 'brief'));
  briefButtons.push(b);
  return b;
}
const cvLink = (label, className) => h('a', { class: className, href: person.cv, download: 'Jishad_Pukkunnummal_Resume.pdf' }, label);

document.getElementById('bar').append(
  h('a', { class: 'bar__col bar__who', href: '#top' }, h('strong', {}, person.name), h('span', {}, person.role)),
  h(
    'div',
    { class: 'bar__col bar__what' },
    h('span', {}, 'Mobile apps, websites and APIs.'),
    h('span', {}, `${person.experienceYears} years, for UAE and India clients.`),
    h(
      'nav',
      { class: 'bar__nav', 'aria-label': 'Sections' },
      h('a', { href: '#request' }, 'Request'),
      h('a', { href: `#p-${projects[0].id}` }, 'Work'),
      h('a', { href: '#experience' }, 'Experience'),
      h('a', { href: '#skills' }, 'Skills'),
      h('a', { href: '#contact' }, 'Contact'),
    ),
  ),
  h('p', { class: 'bar__col bar__status' }, h('strong', {}, person.availability), h('span', {}, `${person.visa}, open to relocation`)),
  h('div', { class: 'bar__col bar__do' }, briefToggle('30-second version', 'go go--accent'), cvLink('Download CV', 'go go--dim')),
);

// ---------- Show: the panels that scroll past the stage ----------
const steps = [
  {
    title: 'A program officer records attendance',
    text: 'In the app, an officer picks the volunteers, the program and the hours served, then taps Record attendance.',
    layer: 'mobile',
  },
  {
    title: 'The API checks who is asking',
    text: 'The request arrives with a login token. The API reads it and confirms this role is allowed to record hours. The app has three roles: volunteers, secretaries and program officers.',
    layer: 'api',
  },
  {
    title: 'The database keeps the record',
    text: 'The hours are saved against the volunteer and the program, so the totals are right the next time anyone looks.',
    layer: 'data',
  },
  {
    title: 'The answer comes back to the phone',
    text: 'The volunteer’s program history now shows the new entry and the hours it added.',
    layer: 'mobile',
  },
  {
    title: 'It all runs on a server I set up',
    text: 'The back end is deployed on a VPS. About 300 students use the app each year, and it replaced the unit’s paper records.',
    layer: 'release',
  },
];
const toolFor = (project, key) => project.stack?.[key];
const layerLine = (project, key) => (toolFor(project, key) ? `${layerName(key)}: ${toolFor(project, key)}` : layerName(key));

function builtList(project) {
  return h(
    'ul',
    { class: 'built', 'aria-label': 'Layers of this product' },
    layerOrder.map((key) => {
      const on = project.layers.includes(key);
      return h('li', { class: on ? 'on' : 'off' }, on ? layerLine(project, key) : layerName(key), h('span', { class: 'sr-only' }, on ? ' (built by me)' : ' (not my part)'));
    }),
  );
}

function stopPanel(project, index) {
  const stores = storeLinks(project);
  return h(
    'section',
    { class: 'panel panel--stop', id: `p-${project.id}`, dataset: { view: 'project', project: project.id, n: String(index + 1) } },
    h('p', { class: 'label' }, num(index + 1), project.featured && h('span', { class: 'feat' }, ' Featured'), ` ${project.kind} — ${project.where}`),
    h('h2', { class: 'stop__name' }, project.name),
    h('p', { class: 'lead' }, project.summary),
    h('p', { class: 'tags' }, project.facts.join(' · ')),
    builtList(project),
    (project.links.length > 0 || stores.length > 0) &&
      h(
        'div',
        { class: 'stop__links' },
        project.links.map((l) => out({ ...l, label: `${l.label} ↗` }, 'go go--accent')),
        stores.map((l) =>
          h('button', { type: 'button', class: 'go go--box qr', 'aria-pressed': 'false', dataset: { href: l.href, label: l.label, store: storeName(l) } }, `Scan for ${storeName(l)}`),
        ),
      ),
    h('div', { class: 'qr-pop', hidden: true }),
    (project.screen || project.phoneScreen) &&
      h(
        'figure',
        { class: 'stop__shots' },
        project.screen && h('img', { src: project.screen, alt: `${project.name} website`, loading: 'lazy', class: 'wide' }),
        project.phoneScreen && h('img', { src: project.phoneScreen, alt: `${project.name} on a phone`, loading: 'lazy', class: 'tall' }),
      ),
  );
}

const track = document.getElementById('track');
const heroPanel = h(
    'section',
    { class: 'panel panel--hero', dataset: { view: 'hero' } },
    h('p', { class: 'label' }, 'Full-stack — mobile, web, API'),
    h(
      'div',
      { class: 'hero__intro' },
      h('p', { class: 'lead' }, `${person.tagline} Scroll down and one request rides through my work.`),
      h(
        'p',
        { class: 'hero__go' },
        h('a', { class: 'go go--accent', href: '#request' }, 'Follow one request ↓'),
        h('a', { class: 'go go--dim', href: person.whatsapp, target: '_blank', rel: 'noopener' }, 'WhatsApp ↗'),
      ),
    ),
);
const introPanel = h(
    'section',
    { class: 'panel panel--step', id: 'request', dataset: { view: 'demo', step: '0' } },
    h('p', { class: 'label' }, h('span', { class: 'num' }, 'Walkthrough'), ' — the NSS Farook College app'),
    h('h2', {}, 'One request, end to end.'),
    h('p', { class: 'body' }, 'This is the app I built for the National Service Scheme unit at Farook College. Follow one tap from the phone to the database and back.'),
    h('p', { class: 'hint' }, 'Keep scrolling. Each layer lights up as the request reaches it.'),
);
const stepPanels = steps.map((s, i) =>
    h(
      'section',
      { class: 'panel panel--step', dataset: { view: 'demo', step: String(i + 1) } },
      h('p', { class: 'label' }, h('span', { class: 'num' }, `Step ${i + 1} / ${steps.length}`), ` — ${layerLine(demoProject, s.layer)}`),
      h('h3', {}, s.title),
      h('p', { class: 'body' }, s.text),
      i === steps.length - 1 && h('p', { class: 'stop__links' }, h('a', { class: 'go go--dim', href: '#request' }, 'Watch it again ↑')),
    ),
);
const stopPanels = projects.map(stopPanel);
const outroPanel = h(
    'section',
    { class: 'panel panel--outro', dataset: { view: 'outro' } },
    h('p', { class: 'label' }, 'End of the line'),
    h('h2', {}, 'The next one could be yours.'),
    h('p', { class: 'body' }, `${person.availability}, in ${person.location}. Experience, skills and recognition follow below.`),
    h(
      'p',
      { class: 'stop__links' },
      h('a', { class: 'go go--fill', href: person.whatsapp, target: '_blank', rel: 'noopener' }, 'Message me on WhatsApp'),
      h('a', { class: 'go go--box', href: `mailto:${person.email}` }, 'Email me'),
    ),
);

// ---------- The running order ----------
// Each of the five 3D designs suits some of the work, so the full site uses them all. An act is one
// design and the projects it shows; the camera travels from act to act as the page scrolls.
// `ride` is the vehicle that carries the request along the road there: a car to Changan, a truck with
// tools to Bin Hilal, a scooter after that, and a roller coaster on the track.
const MIX = [
  { kind: 'devices', hero: true, projects: [], ride: 'car' },
  // After each of the two comes a stretch of open road with a screen of its own, where the vehicle changes:
  // the car into the truck on the way to Bin Hilal, and the truck into the scooter on the way out.
  {
    kind: 'gallery',
    projects: ['changan', 'binhilal'],
    ride: { changan: 'car', binhilal: 'truck' },
    drives: [
      { after: 'changan', change: ['car', 'truck'], to: 'Bin Hilal' },
      { after: 'binhilal', change: ['truck', 'scooter'], to: 'the NSS app' },
    ],
  },
  { kind: 'phone', demo: true, projects: ['nss'], ride: 'scooter' },
  { kind: 'ball', projects: ['devoc', 'ateit'], ride: 'coaster' },
  { kind: 'printer', projects: ['alhind', 'sinca', 'myskilldb'], ride: 'scooter' },
  { kind: 'devices', projects: ['cassie'], outro: true, ride: 'scooter' },
];
const drivePanels = new Map();
function drivePanel(drive) {
  if (!drivePanels.has(drive.after)) drivePanels.set(drive.after, h('section', { class: 'panel panel--drive', 'aria-hidden': 'true', dataset: { view: 'drive', to: drive.to } }));
  return drivePanels.get(drive.after);
}
// The order of the panels on the page, and where each one falls in its act's own time:
// 0 is the opening, 1 to 6 the request walkthrough, 7 onwards one per project, then the close.
function planFor(concept) {
  const acts =
    concept.id === 'mix' ? MIX : [{ kind: concept.id, hero: true, demo: true, projects: projects.map((p) => p.id), outro: true, ride: concept.id === 'ball' ? 'coaster' : 'car' }];
  const order = [];
  const beats = [];
  acts.forEach((act, i) => {
    const add = (panel, vt, id, ride) => {
      panel.dataset.style = act.kind;
      order.push(panel);
      beats.push({ act: i, vt, ride: ride ?? (typeof act.ride === 'string' ? act.ride : act.ride[id]) });
    };
    if (act.hero) add(heroPanel, 0);
    if (act.demo) [introPanel, ...stepPanels].forEach((panel, j) => add(panel, 1 + j));
    act.projects.forEach((id, j) => {
      add(stopPanels[projects.indexOf(byId(id))], 7 + j, id);
      // A drive: an empty screen of scrolling on the road onwards. It only exists with the 3D stage.
      const drive = canDraw && act.drives?.find((d) => d.after === id);
      if (drive) add(drivePanel(drive), 7 + j + 0.5, id, drive.change);
    });
    if (act.outro) add(outroPanel, 7 + act.projects.length);
  });
  return {
    acts: acts.map((act) => ({
      ...act,
      projects: act.projects.map(byId),
      drives: canDraw ? (act.drives ?? []).map((d) => act.projects.indexOf(d.after)) : [],
      driveTo: (act.drives ?? []).map((d) => d.to),
    })),
    order,
    beats,
  };
}

// The row along the bottom of the stage.
const where = h('span', { 'aria-hidden': 'true' }, '');
// While the direction is still open, the page carries all five centrepieces and a switch between them.
const pickName = h('span', { class: 'pick__name' }, '');
const pick = h(
  'div',
  { class: 'pick', role: 'group', 'aria-label': 'Choose a 3D design' },
  h('span', { class: 'pick__label' }, 'Design'),
  CONCEPTS.map((c, i) => h('button', { type: 'button', class: c.id === 'mix' ? 'pick__n pick__n--mix' : 'pick__n', title: c.title, 'aria-pressed': 'false', dataset: { concept: c.id } }, c.id === 'mix' ? 'Mix' : String(i))),
  pickName,
);
// Morning, dusk or night: it follows the time in Sharjah until the visitor picks one.
const icon = (paths) => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true">${paths}</svg>`;
const LIGHTS = [
  ['morning', 'Morning', icon('<circle cx="8" cy="8" r="2.9"/><path d="M8 1.2v1.6M8 13.2v1.6M1.2 8h1.6M13.2 8h1.6M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M3.2 12.8l1.1-1.1M11.7 4.3l1.1-1.1"/>')],
  ['dusk', 'Dusk', icon('<path d="M1.5 11.5h13M4.6 11.5a3.4 3.4 0 0 1 6.8 0M8 4.2v1.6M3.3 6.6l1.1 1.1M12.7 6.6l-1.1 1.1M4 14h8"/>')],
  ['night', 'Night', icon('<path d="M12.6 10.1A5.4 5.4 0 0 1 5.9 3.4a5.4 5.4 0 1 0 6.7 6.7z"/>')],
];
const lightSwitch = h(
  'div',
  { class: 'light', role: 'group', 'aria-label': 'Time of day' },
  LIGHTS.map(([id, label, svg]) => {
    const b = h('button', { type: 'button', class: 'light__b', title: label, 'aria-label': label, 'aria-pressed': 'false', dataset: { light: id } });
    b.innerHTML = svg;
    return b;
  }),
);
// The scenery is still being chosen too, so the preview carries all three.
const sceneSwitch = h(
  'div',
  { class: 'pick pick--scene', role: 'group', 'aria-label': 'Choose a scenery' },
  h('span', { class: 'pick__label' }, 'Scene'),
  SCENERIES.map((sc) => h('button', { type: 'button', class: 'pick__n pick__n--mix', 'aria-pressed': 'false', dataset: { scene: sc.id } }, sc.title)),
);
const stageFoot = h(
  'div',
  { class: 'foot' },
  h('div', { class: 'foot__time' }, h('span', { 'aria-hidden': 'true' }, `${person.location} — `, clock), lightSwitch),
  where,
  h('div', { class: 'picks' }, sceneSwitch, pick),
  h('span', { class: 'foot__status', 'aria-hidden': 'true' }, person.availability),
);
document.getElementById('stage').append(stageFoot);

// ---------- Record: the written part, on paper ----------
let blockCount = 0;
const block = (id, title, ...body) => h('section', { class: 'block', id }, h('h2', {}, num((blockCount += 1)), ` ${title}`), h('div', { class: 'block__body' }, body));
const contactRows = [
  ['Email', h('a', { href: `mailto:${person.email}` }, person.email)],
  ['Phone, WhatsApp', h('a', { href: person.whatsapp, target: '_blank', rel: 'noopener' }, person.phone)],
  ['LinkedIn', h('a', { href: person.linkedin, target: '_blank', rel: 'noopener' }, 'linkedin.com/in/jishad-pukkunnummal')],
  ['GitHub', h('a', { href: person.github, target: '_blank', rel: 'noopener' }, 'github.com/jishad-p')],
];
const statusRows = [
  ['Based', person.location],
  ['Availability', person.availability],
  ['Visa', person.visa],
  ['Nationality', person.nationality],
  ['Relocation', person.relocation],
];
const rows = (list) => h('dl', { class: 'rows' }, list.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));

document.getElementById('record').append(
  block(
    'more',
    'More work',
    h(
      'ul',
      { class: 'more' },
      moreWork.map((m) => h('li', {}, h('strong', {}, m.name), h('span', {}, m.note), m.links.map((l) => out({ ...l, label: `${l.label} ↗` })))),
    ),
  ),
  block(
    'experience',
    'Experience',
    experience.map((r) =>
      h(
        'article',
        { class: 'role' },
        h('p', { class: 'role__when' }, `${r.from} — ${r.to}`),
        h('div', {}, h('h3', {}, r.role), h('p', { class: 'role__where' }, `${r.company} — ${r.location}`), h('ul', { class: 'points' }, r.points.map((p) => h('li', {}, p)))),
      ),
    ),
  ),
  block(
    'skills',
    'Skills',
    h(
      'dl',
      { class: 'rows rows--wide' },
      [...layers, ...otherSkills].map((g) => h('div', {}, h('dt', {}, g.name), h('dd', {}, g.tools.join(', ')))),
    ),
  ),
  block(
    'recognition',
    'Recognition',
    h(
      'div',
      { class: 'proof' },
      recognition.map((r) =>
        h(
          'article',
          { class: 'proof__item' },
          r.image && h('a', { href: r.image, target: '_blank', rel: 'noopener' }, h('img', { src: r.image, alt: `Certificate: ${r.title}`, loading: 'lazy' })),
          h('h3', {}, r.title),
          h('p', {}, r.detail),
        ),
      ),
    ),
    h('h3', { class: 'sub-title' }, 'In the news'),
    h(
      'div',
      { class: 'press' },
      press.map((c) =>
        h(
          'figure',
          {},
          h('a', { href: c.image, target: '_blank', rel: 'noopener' }, h('img', { src: c.image, alt: `Newspaper clipping: ${c.headline}`, loading: 'lazy' })),
          h(
            'figcaption',
            {},
            h('strong', {}, c.headline),
            h('span', { lang: 'ml', class: 'ml' }, c.original),
            h('span', {}, [c.paper ?? 'Newspaper name to be added', c.where, c.date].filter(Boolean).join(' — ')),
          ),
        ),
      ),
    ),
  ),
  block(
    'background',
    'Background',
    h(
      'div',
      { class: 'trio' },
      h('div', {}, h('h3', {}, 'Education'), h('p', {}, education.title), h('p', { class: 'quiet' }, education.detail)),
      h('div', {}, h('h3', {}, 'Volunteering'), volunteering.map((v) => [h('p', {}, v.title), h('p', { class: 'quiet' }, v.detail)])),
      h('div', {}, h('h3', {}, 'Languages'), languages.map((l) => h('p', {}, l))),
    ),
  ),
  h(
    'section',
    { class: 'block block--contact', id: 'contact' },
    h('h2', {}, num((blockCount += 1)), ' Contact'),
    h(
      'div',
      { class: 'block__body' },
      h('p', { class: 'contact__line' }, `${person.availability}, in ${person.location}.`),
      h('div', { class: 'contact__grid' }, rows(contactRows), rows(statusRows)),
      h(
        'p',
        { class: 'stop__links' },
        h('a', { class: 'go go--ink', href: person.whatsapp, target: '_blank', rel: 'noopener' }, 'Message me on WhatsApp'),
        cvLink('Download CV', 'go go--line'),
      ),
    ),
  ),
);

// ---------- The 30-second version ----------
const uae = ['changan', 'binhilal', 'cassie', 'devoc'].map(byId);
const apps = projects.filter((p) => storeLinks(p).length);
document.getElementById('brief').append(
  h(
    'article',
    { class: 'sheet', 'aria-labelledby': 'brief-name' },
    h(
      'header',
      { class: 'sheet__head' },
      h('img', { src: person.photo, alt: '', width: 96, height: 96 }),
      h('div', {}, h('h2', { id: 'brief-name' }, person.name), h('p', { class: 'sheet__role' }, person.role), h('p', { class: 'sheet__tag' }, person.tagline)),
      briefToggle('Back to the full site', 'go go--line'),
    ),
    h(
      'div',
      { class: 'sheet__grid' },
      h('section', {}, h('h3', {}, 'At a glance'), rows([['Experience', `${person.experienceYears} years`], ...statusRows, ['Languages', languages.join(', ')]])),
      h('section', {}, h('h3', {}, 'What I build with'), h('dl', { class: 'rows' }, layers.map((l) => h('div', {}, h('dt', {}, l.name), h('dd', {}, l.tools.slice(0, 5).join(', ')))))),
      h(
        'section',
        {},
        h('h3', {}, 'Work for UAE and India clients'),
        h(
          'ul',
          { class: 'sheet__work' },
          uae.map((p) => h('li', {}, h('strong', {}, p.name), h('span', {}, p.kind), p.links.filter((l) => l.type === 'site').map((l) => out({ ...l, label: `${l.label} ↗` })))),
        ),
      ),
      h(
        'section',
        {},
        h('h3', {}, 'Apps on the stores'),
        h(
          'ul',
          { class: 'sheet__apps' },
          apps.map((p) => {
            const link = storeLinks(p)[0];
            return h('li', {}, qrImage(link.href, link.label), h('div', {}, h('strong', {}, p.name), h('span', {}, p.kind), h('p', {}, storeLinks(p).map((l) => out({ ...l, label: `${storeName(l)} ↗` })))));
          }),
        ),
      ),
    ),
    h(
      'footer',
      { class: 'sheet__foot' },
      h('a', { class: 'go go--ink', href: person.whatsapp, target: '_blank', rel: 'noopener' }, `WhatsApp ${person.phone}`),
      h('a', { class: 'go go--line', href: `mailto:${person.email}` }, person.email),
      cvLink('Download CV', 'go go--line'),
      h('a', { class: 'go go--line', href: person.linkedin, target: '_blank', rel: 'noopener' }, 'LinkedIn ↗'),
    ),
  ),
);

let scrollBack = 0;
function setBrief(on, { silent = false } = {}) {
  if (on) scrollBack = scrollY;
  root.dataset.mode = on ? 'brief' : 'full';
  document.getElementById('brief').hidden = !on;
  document.getElementById('full').hidden = on;
  for (const b of briefButtons) b.setAttribute('aria-pressed', String(on));
  briefButtons[0].textContent = on ? 'Back to the full site' : '30-second version';
  if (!silent) {
    try {
      history.replaceState(null, '', on ? '#brief' : location.pathname + location.search);
    } catch {
      // Some embedded frames do not allow the address to change; the view still switches.
    }
  }
  scrollTo({ top: on ? 0 : scrollBack, behavior: 'instant' });
}

// ---------- Stage ----------
const forced = params.get('gl') === 'force';
const canDraw = params.get('gl') !== 'off' && (forced || !softwareGL());
const asked = params.get('concept') ?? '';
const startConcept = CONCEPTS.find((c, i) => c.id === asked || (i > 0 && String(i) === asked)) ?? CONCEPTS[0];
// The opening shows the two featured sites: Changan on the laptop, Bin Hilal on the phone.
const heroScreens = {
  browser: byId('changan'),
  phone: { phoneScreen: new URL('../assets/screens/binhilal-phone.jpg', import.meta.url).href, phoneHasStatusBar: false },
};
let scene = null;
let lightNow = 'dusk';
let conceptNow = startConcept;
let sceneryNow = SCENERIES.find((sc) => sc.id === params.get('scene')) ?? SCENERIES[0];
let panels = [];
let centres = [];
let current = null;

// How far the page has scrolled, counted in panels: 2.5 is halfway between the third panel and the fourth.
// The 3D scene is a function of this number, so it moves exactly as far as the page does.
function measure() {
  // A project's name stands on the 3D floor at the lower left, or the centrepiece carries it (a printed ticket).
  // Where the text would run into a floor name, the page shows the name instead.
  const hidden = [];
  for (const p of stopPanels) {
    p.classList.remove('name-3d');
    const mode = scene?.nameMode(p.dataset.project) ?? 'none';
    if (mode === 'none') continue;
    const top = p.getBoundingClientRect().top;
    const shown = [...p.children].filter((c) => c.offsetHeight > 0 && !c.classList.contains('stop__name'));
    const long = mode === 'floor' && Math.max(...shown.map((c) => c.getBoundingClientRect().bottom - top)) > innerHeight * scene.nameClear(p.dataset.project);
    p.classList.toggle('name-3d', !long);
    if (long) hidden.push(p.dataset.project);
  }
  scene?.hideNames(hidden);
  centres = panels.map((p) => {
    const r = p.getBoundingClientRect();
    // Where this panel's text starts and ends, for the soft dark backing some designs put behind it.
    const shown = [...p.children].filter((c) => c.offsetHeight > 0).map((c) => c.getBoundingClientRect());
    if (shown.length) {
      p.style.setProperty('--text-top', `${Math.min(...shown.map((c) => c.top)) - r.top}px`);
      p.style.setProperty('--text-bottom', `${Math.max(...shown.map((c) => c.bottom)) - r.top}px`);
    }
    return r.top + scrollY + r.height / 2;
  });
}
function progress() {
  const mid = scrollY + innerHeight / 2;
  if (mid <= centres[0]) return 0;
  for (let i = 0; i < centres.length - 1; i++) {
    if (mid < centres[i + 1]) return i + (mid - centres[i]) / (centres[i + 1] - centres[i]);
  }
  return centres.length - 1;
}
function closeQR() {
  for (const b of track.querySelectorAll('.qr[aria-pressed="true"]')) b.setAttribute('aria-pressed', 'false');
  for (const p of track.querySelectorAll('.qr-pop')) p.hidden = true;
  scene?.showQR(null);
}
function onScroll() {
  const T = progress();
  scene?.setProgress(T);
  const el = panels[Math.round(T)];
  if (el === current) return;
  current?.classList.remove('is-current');
  current = el;
  el.classList.add('is-current');
  closeQR();
  root.dataset.view = el.dataset.view;
  where.textContent =
    el.dataset.view === 'project'
      ? `Project ${two(Number(el.dataset.n))} / ${two(projects.length)}`
      : el.dataset.view === 'demo' && Number(el.dataset.step) > 0
        ? `Step ${el.dataset.step} / ${steps.length}`
        : el.dataset.view === 'outro'
          ? 'End of the line'
          : el.dataset.view === 'demo'
            ? 'Scroll to follow one request'
            : el.dataset.view === 'drive'
              ? `On the road to ${el.dataset.to}`
              : 'Scroll to see the work';
}

// Puts a design on the stage in place of whichever was there, and puts the page's panels in its running order.
function mount(concept) {
  const keep = current;
  scene?.dispose();
  scene = null;
  root.classList.remove('is-ready');
  const plan = planFor(concept);
  panels = plan.order;
  track.replaceChildren(...panels);
  const canvas = h('canvas', { id: 'scene', 'aria-hidden': 'true' });
  document.getElementById('scene').replaceWith(canvas);
  scene = canDraw
    ? createScene(canvas, {
        acts: plan.acts,
        beats: plan.beats,
        layerNames: Object.fromEntries(layers.map((l) => [l.id, l.name])),
        projects,
        demo: demoProject,
        hero: heroScreens,
        scenery: sceneryNow.id,
      })
    : null;
  conceptNow = concept;
  root.dataset.concept = concept.id;
  root.dataset.scene = sceneryNow.id;
  for (const b of sceneSwitch.querySelectorAll('.pick__n')) b.setAttribute('aria-pressed', String(b.dataset.scene === sceneryNow.id));
  for (const b of pick.querySelectorAll('.pick__n')) b.setAttribute('aria-pressed', String(b.dataset.concept === concept.id));
  pickName.textContent = concept.title;
  measure();
  // The same panel stays in view, wherever the new order has put it.
  if (keep) scrollTo({ top: centres[panels.indexOf(keep)] - innerHeight / 2, behavior: 'instant' });
  current = null;
  onScroll();
  if (!scene) return;
  scene.onDrawn(() => root.classList.add('is-ready'));
  scene.setLight(lightNow);
  scene.jump(progress());
}
// Remembers the choice in the address, where the page is allowed to change it.
function keepInAddress(key, value) {
  try {
    const next = new URLSearchParams(location.search);
    next.set(key, value);
    history.replaceState(null, '', `${location.pathname}?${next}${location.hash}`);
  } catch {
    // Some embedded viewers do not allow the address to change. The switch still works.
  }
}
sceneSwitch.addEventListener('click', (e) => {
  const b = e.target.closest('.pick__n');
  if (!b || b.getAttribute('aria-pressed') === 'true') return;
  closeQR();
  sceneryNow = SCENERIES.find((sc) => sc.id === b.dataset.scene);
  mount(conceptNow);
  keepInAddress('scene', sceneryNow.id);
});
pick.addEventListener('click', (e) => {
  const b = e.target.closest('.pick__n');
  if (!b || b.getAttribute('aria-pressed') === 'true') return;
  closeQR();
  mount(CONCEPTS.find((c) => c.id === b.dataset.concept));
  keepInAddress('concept', b.dataset.concept);
});

mount(startConcept);
if (scene) root.classList.add('has-gl');
else {
  root.classList.add('no-gl');
  const note = document.getElementById('note');
  note.hidden = false;
  note.textContent = 'The 3D stage needs a graphics card, so this is the plain version. Everything else works.';
}
addEventListener('scroll', onScroll, { passive: true });
new ResizeObserver(() => {
  measure();
  onScroll();
}).observe(track);

// QR buttons: the 3D phone turns to face you and shows the code. Without 3D it appears under the button.
track.addEventListener('click', (e) => {
  const b = e.target.closest('.qr');
  if (!b) return;
  const wasOn = b.getAttribute('aria-pressed') === 'true';
  closeQR();
  if (wasOn) return;
  b.setAttribute('aria-pressed', 'true');
  if (scene && innerWidth > 820 && scene.showQR({ modules: qrModules(b.dataset.href), caption: b.dataset.store })) {
    // The scene's own phone is showing the code.
  } else {
    const pop = b.closest('.panel').querySelector('.qr-pop');
    pop.replaceChildren(qrImage(b.dataset.href, b.dataset.label), h('p', {}, b.dataset.label));
    pop.hidden = false;
    measure();
  }
});

// ---------- Sharjah time ----------
const timeFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hour12: false });
// The visitor's own choice of light, if they have made one, is kept for their next visit.
let lightChoice = ['morning', 'dusk', 'night'].includes(params.get('light')) ? params.get('light') : null;
try {
  lightChoice ??= localStorage.getItem('trace-light');
} catch {
  // No storage here: the choice lasts for this visit only.
}
if (!['morning', 'dusk', 'night'].includes(lightChoice)) lightChoice = null;
function setLight(name) {
  lightNow = name;
  scene?.setLight(name);
  root.dataset.sky = name;
  for (const b of lightSwitch.children) b.setAttribute('aria-pressed', String(b.dataset.light === name));
}
lightSwitch.addEventListener('click', (e) => {
  const b = e.target.closest('.light__b');
  if (!b) return;
  lightChoice = b.dataset.light;
  try {
    localStorage.setItem('trace-light', lightChoice);
  } catch {
    // Not kept, but it still applies now.
  }
  setLight(lightChoice);
});
function tick() {
  const parts = timeFormat.formatToParts(new Date());
  const hh = Number(parts.find((p) => p.type === 'hour').value) % 24;
  const mm = Number(parts.find((p) => p.type === 'minute').value);
  clock.textContent = `${two(hh)}:${two(mm)}`;
  const hour = params.has('hour') ? Number(params.get('hour')) : hh + mm / 60;
  // Left alone, the stage keeps Sharjah's time of day: morning light by day, dusk around sunset, night after dark.
  const byClock = hour >= 5.5 && hour < 16.5 ? 'morning' : hour >= 16.5 && hour < 19.5 ? 'dusk' : 'night';
  if ((lightChoice ?? byClock) !== lightNow || !root.dataset.sky) setLight(lightChoice ?? byClock);
}
tick();
setInterval(tick, 20000);

// The bar switches to ink-on-paper once the written record is under it.
new IntersectionObserver(([entry]) => root.classList.toggle('on-paper', entry.isIntersecting), { rootMargin: '0px 0px -93% 0px' }).observe(
  document.getElementById('record'),
);

if (location.hash === '#brief') setBrief(true, { silent: true });
addEventListener('hashchange', () => {
  if (location.hash === '#brief') setBrief(true, { silent: true });
  else if (root.dataset.mode === 'brief') setBrief(false, { silent: true });
});
// Section links in the bar leave the 30-second version first.
document.getElementById('bar').addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && root.dataset.mode === 'brief') setBrief(false, { silent: true });
});
