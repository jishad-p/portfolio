import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/instrument-sans';
import '../shared/base.css';
import './style.css';
import { h } from '../shared/dom.js';

import layers from '../assets/previews/layers.jpg';
import showroom from '../assets/previews/showroom.jpg';
import route from '../assets/previews/route.jpg';
import trace from '../assets/previews/trace.jpg';

const options = [
  {
    name: 'Trace',
    href: 'trace/',
    image: trace,
    what: 'The chosen direction, as an interactive mockup. A phone and a browser stand on a stack of the five layers of a product. One request travels through the stack, and each project lights the layers you built.',
    best: 'Built for UAE hiring: the key facts stay in the top bar, there is a 30-second version, and store apps open by QR code.',
  },
  {
    name: 'Layers',
    href: 'layers/',
    image: layers,
    what: 'A light page in your resume’s ink and yellow. A 3D stack of five sheets lights up to show which layers of each product you built: app, website, API, database, release.',
    best: 'Best for recruiters and engineering managers who want to see your range in one look.',
  },
  {
    name: 'Showroom',
    href: 'showroom/',
    image: showroom,
    what: 'A colour-drenched showcase. A 3D phone and browser turn on a stage, and every project arrives in its own colour.',
    best: 'Best when client work is the headline. It gets stronger once real screenshots go on the screens.',
  },
  {
    name: 'Route',
    href: 'route/',
    image: route,
    what: 'A night-flight globe. The page follows your career from Kozhikode to Sharjah and draws the route as you scroll.',
    best: 'Best for telling the story of the move and making it plain you are in the UAE and available.',
  },
];

document.getElementById('options').append(
  ...options.map((o) =>
    h(
      'li',
      {},
      h('a', { class: 'shot', href: o.href, tabindex: -1, 'aria-hidden': 'true' }, h('img', { src: o.image, alt: '', width: 1200, height: 750, loading: 'lazy' })),
      h(
        'div',
        {},
        h('h2', {}, o.name),
        h('p', {}, o.what),
        h('p', { class: 'best' }, o.best),
        h('a', { class: 'open', href: o.href }, `Open ${o.name}`),
      ),
    ),
  ),
);
