import '@fontsource-variable/anek-latin/wdth.css';
import '@fontsource-variable/anek-malayalam';
import '../shared/base.css';
import './style.css';
import qrcode from 'qrcode-generator';
import { h, out, watchCurrent } from '../shared/dom.js';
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
import { createScene, softwareGL } from './scene.js';

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const byId = (id) => projects.find((p) => p.id === id);
const demoProject = byId('nss');
const layerOrder = ['mobile', 'web', 'api', 'data', 'release'];
const storeLinks = (p) => p.links.filter((l) => l.type === 'play' || l.type === 'appstore');
const storeName = (l) => (l.type === 'play' ? 'Google Play' : 'App Store');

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
  c.fillStyle = '#131a2b';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (modules[r][k]) c.fillRect((k + quiet) * cell, (r + quiet) * cell, cell, cell);
  return canvas;
}

// ---------- Top bar ----------
const clock = h('time', { id: 'clock' }, '');
const briefButtons = [];
function briefToggle(label, className = 'btn') {
  const b = h('button', { type: 'button', class: className, 'aria-pressed': 'false' }, label);
  b.addEventListener('click', () => setBrief(root.dataset.mode !== 'brief'));
  briefButtons.push(b);
  return b;
}

document.getElementById('bar').append(
  h(
    'a',
    { class: 'bar__who', href: '#top' },
    h('strong', {}, person.name),
    h('span', {}, person.role),
  ),
  h('p', { class: 'bar__cell' }, h('span', {}, person.location), h('span', {}, clock, ' local time')),
  h('p', { class: 'bar__cell bar__status' }, h('span', {}, person.availability), h('span', {}, `${person.visa}, open to relocation`)),
  h(
    'nav',
    { class: 'bar__nav', 'aria-label': 'Sections' },
    h('a', { href: '#request' }, 'One request'),
    h('a', { href: `#p-${projects[0].id}` }, 'Work'),
    h('a', { href: '#experience' }, 'Experience'),
    h('a', { href: '#contact' }, 'Contact'),
  ),
  h(
    'div',
    { class: 'bar__do' },
    briefToggle([h('span', { class: 'long' }, '30-second version'), h('span', { class: 'short' }, '30 seconds')], 'btn btn--marker'),
    h('a', { class: 'btn', href: person.cv, download: 'Jishad_Pukkunnummal_Resume.pdf' }, 'CV'),
  ),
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
  const shots = [project.screen, project.phoneScreen].filter(Boolean);
  return h(
    'section',
    { class: 'panel panel--stop', id: `p-${project.id}`, dataset: { view: 'project', project: project.id } },
    h('p', { class: 'stop__count' }, `${index + 1} of ${projects.length}`),
    h('h2', {}, project.name),
    h('p', { class: 'stop__meta' }, `${project.kind}. ${project.where}.`),
    h('p', { class: 'stop__sum' }, project.summary),
    h('ul', { class: 'facts' }, project.facts.map((f) => h('li', {}, f))),
    index === 0 && h('p', { class: 'legend' }, 'Yellow marks the layers I built.'),
    builtList(project),
    (project.links.length > 0 || stores.length > 0) &&
      h(
        'div',
        { class: 'stop__links' },
        project.links.map((l) => out(l, 'link')),
        stores.map((l) =>
          h(
            'button',
            { type: 'button', class: 'qr', 'aria-pressed': 'false', dataset: { href: l.href, label: l.label, store: storeName(l) } },
            `Scan for ${storeName(l)}`,
          ),
        ),
      ),
    h('div', { class: 'qr-pop', hidden: true }),
    shots.length > 0 &&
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
    h('p', { class: 'lede' }, person.tagline),
    h(
      'p',
      { class: 'sub' },
      `Full-stack software engineer in ${person.location}, with ${person.experienceYears} years of shipped work for clients in the UAE and India.`,
    ),
    h(
      'p',
      { class: 'actions' },
      h('a', { class: 'btn btn--marker', href: '#request' }, 'Follow one request, end to end'),
      h('a', { class: 'btn', href: person.whatsapp, target: '_blank', rel: 'noopener' }, 'WhatsApp'),
    ),
  ),
  h(
    'section',
    { class: 'panel panel--step', id: 'request', dataset: { view: 'demo', step: '0' } },
    h('h2', {}, 'One request, end to end'),
    h(
      'p',
      { class: 'stop__sum' },
      'This is the app I built for the National Service Scheme unit at Farook College. Follow one tap from the phone to the database and back.',
    ),
    h('p', { class: 'legend' }, 'Keep scrolling. Each layer lights up as the request reaches it.'),
  ),
  ...steps.map((s, i) =>
    h(
      'section',
      { class: 'panel panel--step', dataset: { view: 'demo', step: String(i + 1) } },
      h('p', { class: 'stop__count' }, `Step ${i + 1} of ${steps.length}`),
      h('h3', {}, s.title),
      h('p', { class: 'stop__sum' }, s.text),
      h('p', { class: 'built built--one' }, h('span', { class: 'on' }, layerLine(demoProject, s.layer))),
      i === steps.length - 1 && h('p', { class: 'actions' }, h('button', { type: 'button', class: 'btn', id: 'replay' }, 'Play it again')),
    ),
  ),
  ...projects.map(stopPanel),
  h(
    'section',
    { class: 'panel panel--outro', dataset: { view: 'outro' } },
    h('h2', {}, 'That is the work'),
    h('p', { class: 'stop__sum' }, 'Experience, skills and recognition follow, set out the way my CV has them.'),
    h(
      'p',
      { class: 'actions' },
      h('a', { class: 'btn btn--marker', href: person.whatsapp, target: '_blank', rel: 'noopener' }, 'Message me on WhatsApp'),
      h('a', { class: 'btn', href: `mailto:${person.email}` }, 'Email me'),
    ),
  ),
);

// ---------- Record: the written part, on paper ----------
const block = (id, title, ...body) => h('section', { class: 'block', id }, h('h2', {}, title), h('div', { class: 'block__body' }, body));
const contactRows = [
  ['Email', h('a', { href: `mailto:${person.email}` }, person.email)],
  ['Phone and WhatsApp', h('a', { href: person.whatsapp, target: '_blank', rel: 'noopener' }, person.phone)],
  ['LinkedIn', h('a', { href: person.linkedin, target: '_blank', rel: 'noopener' }, 'linkedin.com/in/jishad-pukkunnummal')],
  ['GitHub', h('a', { href: person.github, target: '_blank', rel: 'noopener' }, 'github.com/jishad-p')],
];
const statusRows = [
  ['Based in', person.location],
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
      moreWork.map((m) => h('li', {}, h('strong', {}, m.name), h('span', {}, m.note), m.links.map((l) => out(l)))),
    ),
  ),
  block(
    'experience',
    'Experience',
    experience.map((r) =>
      h(
        'article',
        { class: 'role' },
        h('p', { class: 'role__when' }, `${r.from} to ${r.to}`),
        h('div', {}, h('h3', {}, `${r.role}, ${r.company}`), h('p', { class: 'role__where' }, r.location), h('ul', { class: 'points' }, r.points.map((p) => h('li', {}, p)))),
      ),
    ),
  ),
  block(
    'skills',
    'Skills',
    h(
      'dl',
      { class: 'skills' },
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
            h('span', {}, [c.paper ?? 'Newspaper name to be added', c.where, c.date].filter(Boolean).join(', ')),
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
      h('div', {}, h('h3', {}, 'Education'), h('p', {}, h('strong', {}, education.title)), h('p', {}, education.detail)),
      h('div', {}, h('h3', {}, 'Volunteering'), volunteering.map((v) => h('p', {}, h('strong', {}, v.title), h('br'), v.detail))),
      h('div', {}, h('h3', {}, 'Languages'), languages.map((l) => h('p', {}, l))),
    ),
  ),
  h(
    'section',
    { class: 'block block--contact', id: 'contact' },
    h('h2', {}, 'Contact'),
    h(
      'div',
      { class: 'block__body contact' },
      h('p', { class: 'contact__line' }, `${person.availability}, in ${person.location}.`),
      h('div', { class: 'contact__grid' }, rows(contactRows), rows(statusRows)),
      h(
        'p',
        { class: 'actions' },
        h('a', { class: 'btn btn--ink', href: person.whatsapp, target: '_blank', rel: 'noopener' }, 'Message me on WhatsApp'),
        h('a', { class: 'btn btn--line', href: person.cv, download: 'Jishad_Pukkunnummal_Resume.pdf' }, 'Download CV'),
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
      h('div', {}, h('h2', { id: 'brief-name' }, person.name), h('p', { class: 'sheet__role' }, h('mark', {}, person.role)), h('p', {}, person.tagline)),
      briefToggle('Back to the full site', 'btn btn--line'),
    ),
    h(
      'div',
      { class: 'sheet__grid' },
      h(
        'section',
        {},
        h('h3', {}, 'At a glance'),
        rows([['Experience', `${person.experienceYears} years`], ...statusRows, ['Languages', languages.join(', ')]]),
      ),
      h(
        'section',
        {},
        h('h3', {}, 'What I build with'),
        h('dl', { class: 'rows' }, layers.map((l) => h('div', {}, h('dt', {}, l.name), h('dd', {}, l.tools.slice(0, 5).join(', '))))),
      ),
      h(
        'section',
        {},
        h('h3', {}, 'Work for UAE and India clients'),
        h(
          'ul',
          { class: 'sheet__work' },
          uae.map((p) => h('li', {}, h('strong', {}, p.name), h('span', {}, p.kind), p.links.filter((l) => l.type === 'site').map((l) => out(l)))),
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
            return h('li', {}, qrImage(link.href, link.label), h('div', {}, h('strong', {}, p.name), h('span', {}, p.kind), storeLinks(p).map((l) => out({ ...l, label: storeName(l) }))));
          }),
        ),
      ),
    ),
    h(
      'footer',
      { class: 'sheet__foot' },
      h('a', { class: 'btn btn--ink', href: person.whatsapp, target: '_blank', rel: 'noopener' }, `WhatsApp ${person.phone}`),
      h('a', { class: 'btn btn--line', href: `mailto:${person.email}` }, person.email),
      h('a', { class: 'btn btn--line', href: person.cv, download: 'Jishad_Pukkunnummal_Resume.pdf' }, 'Download CV'),
      h('a', { class: 'btn btn--line', href: person.linkedin, target: '_blank', rel: 'noopener' }, 'LinkedIn'),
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
  briefButtons[0].replaceChildren(
    h('span', { class: 'long' }, on ? 'Full site' : '30-second version'),
    h('span', { class: 'short' }, on ? 'Full site' : '30 seconds'),
  );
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
const canvas = document.getElementById('scene');
const forced = params.get('gl') === 'force';
const scene = params.get('gl') === 'off' || (!forced && softwareGL()) ? null : createScene(canvas, { layerNames: Object.fromEntries(layers.map((l) => [l.id, l.name])) });

if (scene) {
  root.classList.add('has-gl');
  scene.setHero({ demo: demoProject, phone: demoProject, browser: byId('changan') });
  scene.onDrawn(() => root.classList.add('is-ready'));
} else {
  root.classList.add('no-gl');
  const note = document.getElementById('note');
  note.hidden = false;
  note.textContent = 'The 3D stage needs a graphics card, so this is the plain version. Everything else works.';
}

// Which panel is in view decides what the stage shows.
const panels = [...track.querySelectorAll('.panel')];
let current = null;
function closeQR() {
  for (const b of track.querySelectorAll('.qr[aria-pressed="true"]')) b.setAttribute('aria-pressed', 'false');
  for (const p of track.querySelectorAll('.qr-pop')) p.hidden = true;
  scene?.showQR(null);
}
watchCurrent(panels, (el) => {
  if (!el || el === current) return;
  current?.classList.remove('is-current');
  current = el;
  el.classList.add('is-current');
  closeQR();
  root.dataset.view = el.dataset.view;
  scene?.show({ view: el.dataset.view, project: el.dataset.project ? byId(el.dataset.project) : null, step: Number(el.dataset.step ?? 0) });
});

// QR buttons: the 3D phone turns to face you and shows the code. Without 3D it appears under the button.
track.addEventListener('click', (e) => {
  const b = e.target.closest('.qr');
  if (!b) return;
  const wasOn = b.getAttribute('aria-pressed') === 'true';
  closeQR();
  if (wasOn) return;
  b.setAttribute('aria-pressed', 'true');
  if (scene && innerWidth > 820) {
    scene.showQR({ modules: qrModules(b.dataset.href), caption: b.dataset.store });
  } else {
    const pop = b.closest('.panel').querySelector('.qr-pop');
    pop.replaceChildren(qrImage(b.dataset.href, b.dataset.label), h('p', {}, b.dataset.label));
    pop.hidden = false;
  }
});

// "Play it again" walks the request through its steps on its own.
document.getElementById('replay')?.addEventListener('click', () => {
  const run = [1, 2, 3, 4, 5];
  run.forEach((step, i) =>
    setTimeout(() => {
      // Stop if the reader has scrolled on to something else.
      if (current?.dataset.view === 'demo') scene?.show({ view: 'demo', step });
    }, i * 1500),
  );
});

// ---------- Sharjah time ----------
const timeFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', hour: '2-digit', minute: '2-digit', hour12: false });
function tick() {
  const parts = timeFormat.formatToParts(new Date());
  const hh = Number(parts.find((p) => p.type === 'hour').value) % 24;
  const mm = Number(parts.find((p) => p.type === 'minute').value);
  clock.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const hour = params.has('hour') ? Number(params.get('hour')) : hh + mm / 60;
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
