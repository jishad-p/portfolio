import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/instrument-sans';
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
  layerName,
} from '../content.js';
import { h, out, linkRow, watchCurrent } from '../shared/dom.js';
import { createStack } from './scene.js';

// How each layer reads inside a sentence.
const phrase = {
  mobile: 'the mobile app',
  web: 'the website',
  api: 'the API',
  data: 'the database',
  release: 'the release',
};
const sentenceList = (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const built = (ids) =>
  h(
    'p',
    { class: 'built' },
    h('span', { class: 'built__label' }, 'I built'),
    ids.map((id) => h('span', { class: 'chip' }, layerName(id))),
  );

// ---------- Intro ----------
document.getElementById('intro').append(
  h('h1', {}, 'I build the app, the site, the API and the database behind them.'),
  h(
    'div',
    { class: 'intro__who' },
    h(
      'figure',
      { class: 'portrait' },
      h('img', { src: person.photo, alt: `Portrait of ${person.name}`, width: 104, height: 104 }),
    ),
    h(
      'div',
      {},
      h(
        'p',
        {},
        `I’m ${person.name}, a full-stack engineer in Sharjah. For more than four years I’ve shipped Flutter apps, Next.js websites and Django and .NET back ends for clients in the UAE and India.`,
      ),
      h('p', { class: 'intro__status' }, `${person.availability}. ${person.relocation}.`),
      h(
        'p',
        { class: 'actions' },
        h('a', { class: 'button', href: '#work' }, 'See the work'),
        h('a', { class: 'plain', href: `mailto:${person.email}` }, person.email),
      ),
    ),
  ),
);

// ---------- Sections ----------
const block = (id, title, lede, ...children) =>
  h('section', { class: 'block', id }, h('h2', {}, title), lede && h('p', { class: 'lede' }, lede), children);

const projectRow = (p) =>
  h(
    'article',
    { class: 'row', dataset: { layers: p.layers.join(' '), caption: `For <b>${p.name}</b> I built` } },
    h('div', { class: 'row__head' }, h('h3', {}, p.name), h('p', { class: 'row__meta' }, p.where)),
    h('p', { class: 'row__kind' }, p.kind),
    h('p', { class: 'row__body' }, p.summary),
    h('ul', { class: 'facts' }, p.facts.map((f) => h('li', {}, f))),
    linkRow(p.links),
    built(p.layers),
  );

const roleRow = (r) =>
  h(
    'article',
    { class: 'row', dataset: { layers: r.layers.join(' '), caption: `At <b>${r.company}</b> I worked on` } },
    h(
      'div',
      { class: 'row__head' },
      h('h3', {}, r.role),
      h('p', { class: 'row__meta' }, `${r.from} to ${r.to}`),
    ),
    h('p', { class: 'row__kind' }, `${r.company}, ${r.location}`),
    h('ul', { class: 'points' }, r.points.map((pt) => h('li', {}, pt))),
    linkRow(r.links),
  );

const note = (item) => h('div', { class: 'group' }, h('h3', {}, item.title), h('p', {}, item.detail));

document.getElementById('main').append(
  block(
    'work',
    'Work',
    'Client websites, a business platform and apps on both stores. Yellow marks the layers I built for each one.',
    h('div', { class: 'rows' }, projects.map(projectRow)),
    h(
      'div',
      { class: 'rows' },
      moreWork.map((m) =>
        h(
          'article',
          { class: 'row row--skill' },
          h('h3', {}, m.name),
          h('div', {}, h('p', {}, m.note), linkRow(m.links)),
        ),
      ),
    ),
  ),
  block('experience', 'Experience', null, h('div', { class: 'rows' }, experience.map(roleRow))),
  block(
    'skills',
    'Skills',
    'Grouped by the layer they belong to.',
    h(
      'div',
      { class: 'rows' },
      layers.map((l) =>
        h(
          'article',
          { class: 'row row--skill', dataset: { layers: l.id, caption: `Yellow marks ${phrase[l.id]} layer.`, plain: '1' } },
          h('h3', {}, l.name),
          h('p', {}, l.tools.join(', ')),
        ),
      ),
      otherSkills.map((g) =>
        h('article', { class: 'row row--skill' }, h('h3', {}, g.name), h('p', {}, g.tools.join(', '))),
      ),
    ),
  ),
  block(
    'more',
    'Recognition, education and volunteering',
    null,
    h(
      'div',
      { class: 'notes' },
      h('div', {}, recognition.map(note)),
      h('div', {}, note(education), note({ title: 'Languages', detail: languages.join(', ') })),
      h('div', {}, volunteering.map(note)),
    ),
  ),
  h(
    'section',
    { class: 'block contact', id: 'contact' },
    h('h2', {}, 'Contact'),
    h(
      'p',
      { class: 'lede' },
      'I’m in Sharjah and can start immediately. I’m open to relocating anywhere in the UAE.',
    ),
    h('a', { class: 'mail', href: `mailto:${person.email}` }, person.email),
    h(
      'p',
      { class: 'links' },
      out({ label: 'LinkedIn', href: person.linkedin }),
      out({ label: 'GitHub', href: person.github }),
    ),
  ),
);

document.getElementById('foot').append(
  h('p', {}, `© ${new Date().getFullYear()} ${person.name}. ${person.location}.`),
);

// ---------- The stack follows whatever row is in the middle of the screen ----------
const caption = document.getElementById('caption');
const swatch = '<span class="swatch"></span>';
const idle = `${swatch}Yellow marks a layer I’ve built. Scroll, and the stack follows each project.`;

const stack = createStack(document.getElementById('stack'), layers);
if (!stack) document.querySelector('.legend').hidden = true;

const rows = [...document.querySelectorAll('.row')];
let current = null;
watchCurrent([document.getElementById('intro'), ...rows, document.getElementById('contact')], (el) => {
  current?.classList.remove('is-current');
  current = el?.classList.contains('row') ? el : null;
  current?.classList.add('is-current');

  const ids = el?.dataset.layers?.split(' ') ?? null;
  stack?.show(ids);
  if (!ids) caption.innerHTML = idle;
  else if (el.dataset.plain) caption.innerHTML = swatch + el.dataset.caption;
  else caption.innerHTML = `${swatch}${el.dataset.caption} ${sentenceList(ids.map((id) => phrase[id]))}.`;
});
