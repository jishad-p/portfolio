import '@fontsource-variable/archivo/wdth.css';
import '../shared/base.css';
import './style.css';

import {
  person,
  layers,
  otherSkills,
  projects,
  moreWork,
  experience,
  recognition,
  education,
  volunteering,
  languages,
} from '../content.js';
import { h, out, linkRow, watchCurrent } from '../shared/dom.js';
import { css } from '../shared/stage.js';
import { createShowroom, palette } from './scene.js';

// The first thing on stage is you; the projects follow.
const intro = {
  id: 'intro',
  name: person.name,
  kind: person.role,
  facts: ['Flutter', 'Next.js', 'Django REST Framework'],
  links: [{ type: 'site', label: person.github.replace('https://', '') }],
  device: 'both',
  photo: true,
  hue: 258,
  chroma: 0.04,
  light: 0.27,
};
const items = [intro, ...projects];

const go = (link) =>
  h(
    'a',
    { class: 'go', href: link.href, target: '_blank', rel: 'noopener' },
    link.type === 'site' ? `Visit ${link.label}` : link.label,
  );

// ---------- The floor ----------
const floor = document.getElementById('floor');
floor.append(
  h(
    'section',
    { class: 'bay', id: 'intro', dataset: { index: 0 } },
    h(
      'div',
      { class: 'bay__text' },
      h('h1', {}, person.name),
      h('p', { class: 'bay__kind' }, person.role),
      h(
        'p',
        { class: 'bay__summary' },
        `I build websites, business platforms and store-published apps for brands in the UAE and India. ${projects.length} of them are on the floor below.`,
      ),
      h('p', { class: 'bay__summary' }, h('strong', {}, `In Sharjah. ${person.availability}.`)),
      h(
        'p',
        { class: 'go-row' },
        h('a', { class: 'go go--solid', href: `#${projects[0].id}` }, 'See the work'),
        h('a', { class: 'mail', href: `mailto:${person.email}` }, person.email),
      ),
    ),
  ),
  ...projects.map((p, i) =>
    h(
      'section',
      { class: 'bay', id: p.id, dataset: { index: i + 1 } },
      h(
        'div',
        { class: 'bay__text' },
        h('h2', {}, p.name),
        h('p', { class: 'bay__kind' }, p.kind),
        h('p', { class: 'bay__where' }, p.where),
        h('p', { class: 'bay__summary' }, p.summary),
        h('ul', { class: 'bay__facts' }, p.facts.map((f) => h('li', {}, f))),
        p.links.length ? h('p', { class: 'go-row' }, p.links.map(go)) : null,
      ),
    ),
  ),
);

const lineup = document.getElementById('lineup');
lineup.append(...projects.map((p) => h('a', { href: `#${p.id}` }, p.name)));

// ---------- The desk ----------
const item = (x) => h('div', { class: 'item' }, h('h3', {}, x.title ?? x.name), h('p', {}, x.detail ?? x.note), linkRow(x.links));

document.getElementById('office').append(
  h(
    'section',
    { id: 'experience' },
    h('h2', {}, 'Experience'),
    h(
      'div',
      { class: 'roles' },
      experience.map((r) =>
        h(
          'article',
          { class: 'role' },
          h('p', { class: 'role__when' }, `${r.from} to ${r.to}`),
          h(
            'div',
            {},
            h('h3', {}, `${r.role}, ${r.company}`),
            h('p', { class: 'role__where' }, r.location),
            h('ul', {}, r.points.map((pt) => h('li', {}, pt))),
            linkRow(r.links),
          ),
        ),
      ),
    ),
  ),
  h('section', { id: 'more' }, h('h2', {}, 'Also built'), h('div', { class: 'grid' }, moreWork.map(item))),
  h(
    'section',
    { id: 'skills' },
    h('h2', {}, 'Skills'),
    h(
      'div',
      { class: 'grid' },
      [...layers, ...otherSkills].map((g) => item({ title: g.name, detail: g.tools.join(', ') })),
    ),
  ),
  h(
    'section',
    { id: 'background' },
    h('h2', {}, 'Recognition, education and volunteering'),
    h(
      'div',
      { class: 'grid' },
      h('div', {}, recognition.map(item)),
      h('div', {}, item(education), item({ title: 'Languages', detail: languages.join(', ') })),
      h('div', {}, volunteering.map(item)),
    ),
  ),
  h(
    'div',
    { class: 'contact', id: 'contact' },
    h(
      'div',
      { class: 'contact__inner' },
      h('h2', {}, 'I’m in Sharjah and can start immediately.'),
      h('p', { style: { marginTop: '0.75rem' } }, `${person.relocation}.`),
      h('a', { class: 'big', href: `mailto:${person.email}` }, person.email),
      h(
        'p',
        { class: 'links' },
        out({ label: 'LinkedIn', href: person.linkedin }),
        out({ label: 'GitHub', href: person.github }),
      ),
      h('small', {}, `© ${new Date().getFullYear()} ${person.name}`),
    ),
  ),
);

// ---------- Stage ----------
const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    // Lets the photo be drawn into a WebGL texture even when it is served from another origin.
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

const images = { photo: null, screens: {} };
const canvas = document.getElementById('stage');
const showroom = createShowroom(canvas, items, images);
if (!showroom) canvas.hidden = true;

const palettes = items.map(palette);
const themeColor = document.querySelector('meta[name="theme-color"]');
const links = [...lineup.children];

watchCurrent(floor.querySelectorAll('.bay'), (bay) => {
  if (!bay) return;
  const index = Number(bay.dataset.index);
  const stage = css(palettes[index].stage);
  document.documentElement.style.setProperty('--stage', stage);
  document.documentElement.style.setProperty('--glow', css(palettes[index].glow));
  themeColor.content = stage;
  for (const [i, a] of links.entries()) a.toggleAttribute('aria-current', i === index - 1);
  showroom?.show(index);
});

// Stop drawing while the desk covers the stage.
new IntersectionObserver(([entry]) => showroom?.setAwake(entry.isIntersecting)).observe(floor);

// Title cards need the typeface and your photo; redraw when they arrive.
Promise.all([
  document.fonts?.load('800 100px "Archivo Variable"'),
  loadImage(person.photo).then((img) => (images.photo = img)),
  ...projects.map(async (p) => {
    const [browser, phone] = await Promise.all([loadImage(p.screen), loadImage(p.phoneScreen)]);
    images.screens[p.id] = { browser, phone };
  }),
]).then(() => showroom?.refresh());
