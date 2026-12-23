import '@fontsource-variable/anek-latin/wdth.css';
import '@fontsource-variable/anek-malayalam';
import '@fontsource-variable/noto-kufi-arabic';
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
import { createGlobe } from './scene.js';

const places = {
  kozhikode: { lat: 11.2588, lon: 75.7804, color: '#ffb224' },
  sharjah: { lat: 25.3463, lon: 55.4209, color: '#58dccb' },
};

// Where the globe looks for each part of the page. `arc` is how much of the flight is drawn.
const views = {
  hero: { lat: 17, lon: 65, dist: 3.7, arc: 1, focus: null },
  kozhikode: { lat: 11, lon: 72, dist: 2.6, arc: 0, focus: 'kozhikode' },
  sharjah: { lat: 20, lon: 63, dist: 2.5, arc: 1, focus: 'sharjah' },
  arrive: { lat: 21, lon: 62, dist: 3.1, arc: 1, focus: 'sharjah' },
};

const entry = (title, kind, body, links, small) =>
  h(
    'article',
    { class: small ? 'entry entry--small' : 'entry' },
    h('h3', {}, title),
    kind && h('p', { class: 'entry__kind' }, kind),
    h('p', {}, body),
    linkRow(links),
  );

// The route runs oldest first, so the reader arrives in Sharjah at the end.
const stops = [...experience].reverse();
const countWord = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? String(n);

document.getElementById('main').append(
  h(
    'section',
    { class: 'hero', id: 'intro', dataset: { view: 'hero' } },
    h('h1', {}, 'Kozhikode to Sharjah, shipping the whole way.'),
    h(
      'div',
      { class: 'hero__who' },
      h('img', { src: person.photo, alt: `Portrait of ${person.name}`, width: 68, height: 68 }),
      h(
        'p',
        {},
        h('strong', {}, person.name),
        ` is a full-stack software engineer. More than four years, ${countWord(stops.length)} teams, and apps and websites live in two countries.`,
      ),
    ),
    h('p', { class: 'hero__status' }, `Now in Sharjah. ${person.availability}.`),
    h(
      'p',
      { class: 'actions' },
      h('a', { class: 'button', href: '#route' }, 'Follow the route'),
      h('a', { class: 'plain', href: `mailto:${person.email}` }, person.email),
    ),
  ),

  h(
    'section',
    { class: 'route', id: 'route' },
    h('h2', {}, 'The route so far'),
    h(
      'ol',
      { class: 'stops' },
      stops.map((r) =>
        h(
          'li',
          { class: 'stop', dataset: { view: r.place, place: r.place } },
          h('p', { class: 'stop__when' }, `${r.from} to ${r.to}`),
          h('h3', {}, r.company),
          h('p', { class: 'stop__role' }, `${r.role}, ${r.location}`),
          h('ul', { class: 'points' }, r.points.map((pt) => h('li', {}, pt))),
          linkRow(r.links),
        ),
      ),
    ),
  ),

  h(
    'div',
    { class: 'ground' },
    h(
      'section',
      { id: 'work' },
      h('h2', {}, 'What shipped along the way'),
      h('p', { class: 'lede' }, 'Client websites, a business platform and apps on both stores.'),
      h(
        'div',
        { class: 'entries' },
        projects.map((p) => entry(p.name, p.kind, p.summary, p.links)),
        moreWork.map((m) => entry(m.name, null, m.note, m.links, true)),
      ),
    ),
    h(
      'section',
      { id: 'skills' },
      h('h2', {}, 'Skills'),
      h(
        'div',
        { class: 'entries' },
        [...layers, ...otherSkills].map((g) => entry(g.name, null, g.tools.join(', '), null, true)),
      ),
    ),
    h(
      'section',
      { id: 'background' },
      h('h2', {}, 'Recognition, education and volunteering'),
      h(
        'div',
        { class: 'entries' },
        [...recognition, education, ...volunteering, { title: 'Languages', detail: languages.join(', ') }].map((x) =>
          entry(x.title, null, x.detail, null, true),
        ),
      ),
    ),
  ),

  h(
    'section',
    { class: 'arrive', id: 'contact', dataset: { view: 'arrive' } },
    h('h2', {}, 'Now in Sharjah, and ready to start.'),
    h('p', { style: { marginTop: '1.25rem' } }, `${person.availability}. ${person.relocation}.`),
    h('a', { class: 'mail', href: `mailto:${person.email}` }, person.email),
    h(
      'p',
      { class: 'links' },
      out({ label: 'LinkedIn', href: person.linkedin }),
      out({ label: 'GitHub', href: person.github }),
    ),
    h('small', {}, `© ${new Date().getFullYear()} ${person.name}`),
  ),
);

// ---------- Globe ----------
const canvas = document.getElementById('globe');
const globe = createGlobe(canvas, {
  places,
  views,
  colors: { sea: '#101c42', rim: '#2b47a0', land: '#7d99e8', route: '#ffb224' },
  labels: {
    kozhikode: document.getElementById('place-kozhikode'),
    sharjah: document.getElementById('place-sharjah'),
  },
});
if (!globe) {
  canvas.hidden = true;
  document.querySelector('.places').hidden = true;
}

let current = null;
watchCurrent(document.querySelectorAll('[data-view]'), (el) => {
  current?.classList.remove('is-current');
  current = el;
  current?.classList.add('is-current');
  if (el) globe?.show(el.dataset.view);
});
