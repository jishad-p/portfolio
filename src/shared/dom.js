// Tiny DOM helpers shared by the three templates.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === false || value == null) continue;
    if (key === 'class') el.className = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return el;
}

// An outbound link. Sites open in a new tab.
export function out(link, className) {
  return h('a', { href: link.href, target: '_blank', rel: 'noopener', class: className }, link.label);
}

export function linkRow(links, className = 'links') {
  if (!links?.length) return null;
  return h('p', { class: className }, links.map((l) => out(l)));
}

// Calls back with the element nearest the middle of the viewport, out of `elements`.
// Used to decide which project or role is "current" while scrolling.
export function watchCurrent(elements, onChange, band = 0.5) {
  const list = [...elements];
  let current = null;
  let queued = false;
  const pick = () => {
    queued = false;
    const mid = innerHeight * band;
    let best = null;
    let bestDist = Infinity;
    for (const el of list) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const dist = mid < r.top ? r.top - mid : mid > r.bottom ? mid - r.bottom : 0;
      if (dist < bestDist) {
        bestDist = dist;
        best = el;
      }
    }
    if (best !== current) {
      current = best;
      onChange(best);
    }
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(pick);
    }
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  pick();
  return pick;
}
