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
    { class: 'panel panel--stop', id: `p-${project.id}`, dataset: { view: 'project', project: project.id } },
    h('p', { class: 'label' }, num(index + 1), ` ${project.kind} — ${project.where}`),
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
track.append(
  h(
    'section',
    { class: 'panel panel--hero', dataset: { view: 'hero' } },
    h('p', { class: 'label' }, num(1), ' Full-stack — mobile, web, API'),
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
  ),
  h(
    'section',
    { class: 'panel panel--step', id: 'request', dataset: { view: 'demo', step: '0' } },
    h('p', { class: 'label' }, num(2), ' One request — the NSS Farook College app'),
    h('h2', {}, 'One request, end to end.'),
    h('p', { class: 'body' }, 'This is the app I built for the National Service Scheme unit at Farook College. Follow one tap from the phone to the database and back.'),
    h('p', { class: 'hint' }, 'Keep scrolling. Each layer lights up as the request reaches it.'),
  ),
  ...steps.map((s, i) =>
    h(
      'section',
      { class: 'panel panel--step', dataset: { view: 'demo', step: String(i + 1) } },
      h('p', { class: 'label' }, h('span', { class: 'num' }, `Step ${i + 1} / ${steps.length}`), ` — ${layerLine(demoProject, s.layer)}`),
      h('h3', {}, s.title),
      h('p', { class: 'body' }, s.text),
      i === steps.length - 1 && h('p', { class: 'stop__links' }, h('a', { class: 'go go--dim', href: '#request' }, 'Watch it again ↑')),
    ),
  ),
  ...projects.map(stopPanel),
  h(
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
  ),
);

// The row along the bottom of the stage.
const where = h('span', { 'aria-hidden': 'true' }, '');
// While the direction is still open, the page carries all five centrepieces and a switch between them.
const pickName = h('span', { class: 'pick__name' }, '');
const pick = h(
  'div',
  { class: 'pick', role: 'group', 'aria-label': 'Choose a 3D design' },
  h('span', { class: 'pick__label' }, 'Design'),
  CONCEPTS.map((c, i) => h('button', { type: 'button', class: 'pick__n', title: c.title, 'aria-pressed': 'false', dataset: { concept: c.id } }, String(i + 1))),
  pickName,
);
const stageFoot = h(
  'div',
  { class: 'foot' },
  h('span', { 'aria-hidden': 'true' }, `${person.location} — `, clock),
  where,
  pick,
  h('span', { class: 'foot__status', 'aria-hidden': 'true' }, person.availability),
);
document.getElementById('stage').append(stageFoot);

// ---------- Record: the written part, on paper ----------
let blockCount = 2;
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
const panels = [...track.querySelectorAll('.panel')];
const firstStop = panels.findIndex((p) => p.dataset.view === 'project');
const outroAt = panels.findIndex((p) => p.dataset.view === 'outro');
const forced = params.get('gl') === 'force';
const canDraw = params.get('gl') !== 'off' && (forced || !softwareGL());
const asked = params.get('concept') ?? '';
const startConcept = CONCEPTS.find((c, i) => c.id === asked || String(i + 1) === asked) ?? CONCEPTS.find((c) => c.id === 'ball');
let scene = null;
let hourNow = 13;
// Puts one of the centrepieces on the stage, in place of whichever was there.
function mount(concept) {
  scene?.dispose();
  scene = null;
  root.classList.remove('is-ready');
  const old = document.getElementById('scene');
  const canvas = h('canvas', { id: 'scene', 'aria-hidden': 'true' });
  old.replaceWith(canvas);
  scene = canDraw
    ? createScene(canvas, {
        kind: concept.id,
        layerNames: Object.fromEntries(layers.map((l) => [l.id, l.name])),
        projects,
        demo: demoProject,
        hero: { phone: demoProject, browser: byId('changan') },
        timeline: { firstStop, outroAt },
      })
    : null;
  root.dataset.concept = concept.id;
  root.classList.toggle('names-3d', !!scene?.namesInScene);
  for (const b of pick.querySelectorAll('.pick__n')) b.setAttribute('aria-pressed', String(b.dataset.concept === concept.id));
  pickName.textContent = concept.title;
  if (!scene) return;
  scene.onDrawn(() => root.classList.add('is-ready'));
  scene.setHour(hourNow);
  if (centres.length) {
    measure();
    scene.jump(progress());
  }
}
pick.addEventListener('click', (e) => {
  const b = e.target.closest('.pick__n');
  if (!b || b.getAttribute('aria-pressed') === 'true') return;
  closeQR();
  mount(CONCEPTS.find((c) => c.id === b.dataset.concept));
  try {
    const next = new URLSearchParams(location.search);
    next.set('concept', b.dataset.concept);
    history.replaceState(null, '', `${location.pathname}?${next}${location.hash}`);
  } catch {
    // Some embedded viewers do not allow the address to change. The switch still works.
  }
});

// How far the page has scrolled, counted in panels: 2.5 is halfway between the third panel and the fourth.
// The 3D scene is a function of this number, so it moves exactly as far as the page does.
let centres = [];
const stopPanels = panels.filter((p) => p.dataset.view === 'project');
const measure = () => {
  // A project's name stands on the 3D floor at the lower left. Where the text would run into it, the page shows the name instead.
  for (const p of stopPanels) p.classList.remove('name-dom');
  if (scene?.hasNames) {
    const long = stopPanels.map((p) => {
      const top = p.getBoundingClientRect().top;
      const shown = [...p.children].filter((c) => c.offsetHeight > 0);
      return Math.max(...shown.map((c) => c.getBoundingClientRect().bottom - top)) > innerHeight * 0.63;
    });
    stopPanels.forEach((p, i) => p.classList.toggle('name-dom', long[i]));
    scene.hideNames(long.flatMap((on, i) => (on ? [i] : [])));
  }
  centres = panels.map((p) => {
    const r = p.getBoundingClientRect();
    // Where this panel's text starts and ends, for the soft dark backing some designs put behind it.
    const shown = [...p.children].filter((c) => c.offsetHeight > 0).map((c) => c.getBoundingClientRect());
    p.style.setProperty('--text-top', `${Math.min(...shown.map((c) => c.top)) - r.top}px`);
    p.style.setProperty('--text-bottom', `${Math.max(...shown.map((c) => c.bottom)) - r.top}px`);
    return r.top + scrollY + r.height / 2;
  });
};
function progress() {
  const mid = scrollY + innerHeight / 2;
  if (mid <= centres[0]) return 0;
  for (let i = 0; i < centres.length - 1; i++) {
    if (mid < centres[i + 1]) return i + (mid - centres[i]) / (centres[i + 1] - centres[i]);
  }
  return centres.length - 1;
}
mount(startConcept);
if (scene) root.classList.add('has-gl');
else {
  root.classList.add('no-gl');
  const note = document.getElementById('note');
  note.hidden = false;
  note.textContent = 'The 3D stage needs a graphics card, so this is the plain version. Everything else works.';
}
let current = null;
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
  const i = panels.indexOf(el);
  where.textContent =
    el.dataset.view === 'project'
      ? `Project ${two(i - firstStop + 1)} / ${two(projects.length)}`
      : el.dataset.view === 'demo' && Number(el.dataset.step) > 0
        ? `Step ${el.dataset.step} / ${steps.length}`
        : el.dataset.view === 'outro'
          ? 'End of the line'
          : 'Scroll to follow one request';
}
measure();
onScroll();
scene?.jump(progress());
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
function tick() {
  const parts = timeFormat.formatToParts(new Date());
  const hh = Number(parts.find((p) => p.type === 'hour').value) % 24;
  const mm = Number(parts.find((p) => p.type === 'minute').value);
  clock.textContent = `${two(hh)}:${two(mm)}`;
  const hour = params.has('hour') ? Number(params.get('hour')) : hh + mm / 60;
  hourNow = hour;
  const sky = scene?.setHour(hour);
  root.dataset.sky = hour > 6.2 && hour < 18.4 ? (sky && sky.warm > 0.45 ? 'dusk' : 'day') : 'night';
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
