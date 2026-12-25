// Rough previews of five centrepieces for Trace. One page, chosen with ?idea=1..5.
// These are still frames to choose from, not finished scenes.
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource-variable/instrument-sans';
import '../shared/base.css';
import '../trace/style.css';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import qrcode from 'qrcode-generator';
import { h } from '../shared/dom.js';
import { createStage, roundedRect, clamp } from '../shared/stage.js';
import { PHONE, BROWSER, makeDevice, loadImage, cover } from './devices.js';
import { person, projects, layers, layerName } from '../content.js';

import.meta.glob('../trace/fonts.local.css', { eager: true });

const PAPER = '#edece7';
const AMBER = '#ffba19';
const DIM = '#5f5e59';
const MONO = '"DM Mono", ui-monospace, monospace';
const DISPLAY = '"Clash Grotesk", "Instrument Sans Variable", system-ui, sans-serif';
const ORDER = ['mobile', 'web', 'api', 'data', 'release'];
const idea = clamp(Number(new URLSearchParams(location.search).get('idea')) || 1, 1, 5);
const byId = (id) => projects.find((p) => p.id === id);
const IDEAS = {
  1: { title: 'Devices only', project: 'cassie' },
  2: { title: 'The request is a ball', project: 'myskilldb' },
  3: { title: 'Ticket printer', project: 'changan' },
  4: { title: 'Exploded phone', project: 'nss' },
  5: { title: 'Gallery corridor', project: 'binhilal' },
};
const project = byId(IDEAS[idea].project);
const index = projects.indexOf(project);
const two = (n) => String(n).padStart(2, '0');
const built = (key) => project.layers.includes(key);

// ---------- Page around the scene: the same bar, labels and footer as Trace ----------
const root = document.documentElement;
root.classList.add('has-gl', 'is-ready');
root.dataset.view = 'project';
const canvas = h('canvas', { id: 'scene', 'aria-hidden': 'true' });
document.body.append(
  h(
    'header',
    { class: 'bar' },
    h('a', { class: 'bar__col bar__who', href: '#' }, h('strong', {}, person.name), h('span', {}, person.role)),
    h(
      'div',
      { class: 'bar__col bar__what' },
      h('span', {}, 'Mobile apps, websites and APIs.'),
      h('span', {}, `${person.experienceYears} years, for UAE and India clients.`),
      h('nav', { class: 'bar__nav' }, ['Request', 'Work', 'Experience', 'Skills', 'Contact'].map((t) => h('a', { href: '#' }, t))),
    ),
    h('p', { class: 'bar__col bar__status' }, h('strong', {}, person.availability), h('span', {}, `${person.visa}, open to relocation`)),
    h('div', { class: 'bar__col bar__do' }, h('a', { class: 'go go--accent', href: '#' }, '30-second version'), h('a', { class: 'go go--dim', href: '#' }, 'Download CV')),
  ),
  h(
    'main',
    {},
    h(
      'div',
      { class: 'show' },
      h(
        'div',
        { class: 'stage' },
        canvas,
        h(
          'div',
          { class: 'foot' },
          h('span', {}, `${person.location} — 12:05`),
          h('span', {}, `Project ${two(index + 1)} / ${two(projects.length)}`),
          h('span', {}, `Idea ${idea}: ${IDEAS[idea].title}`),
          h('span', { class: 'foot__status' }, person.availability),
        ),
      ),
      h(
        'div',
        { class: 'track' },
        h(
          'section',
          { class: 'panel panel--stop' },
          h('p', { class: 'label' }, h('span', { class: 'num' }, `(${two(index + 1)})`), ` ${project.kind} — ${project.where}`),
          h('p', { class: 'lead' }, project.summary),
          h('p', { class: 'tags' }, project.facts.join(' · ')),
          h(
            'ul',
            { class: 'built' },
            ORDER.map((k) => h('li', { class: built(k) ? 'on' : 'off' }, built(k) && project.stack?.[k] ? `${layerName(k)}: ${project.stack[k]}` : layerName(k))),
          ),
          h('div', { class: 'stop__links' }, project.links.map((l) => h('a', { class: 'go go--accent', href: '#' }, `${l.label} ↗`))),
        ),
      ),
    ),
  ),
);

// ---------- Drawing helpers ----------
function mono(c, size, weight = 400) {
  c.font = `${weight} ${size}px ${MONO}`;
  if ('letterSpacing' in c) c.letterSpacing = `${size * 0.02}px`;
}
function display(c, size, weight = 500) {
  c.font = `${weight} ${size}px ${DISPLAY}`;
  if ('letterSpacing' in c) c.letterSpacing = `${-size * 0.03}px`;
}
function canvasTexture(w, hgt, draw) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = hgt;
  draw(cv.getContext('2d'), w, hgt);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function gradientTexture(stops, radial = true) {
  return canvasTexture(256, 256, (c) => {
    const g = radial ? c.createRadialGradient(128, 128, 0, 128, 128, 128) : c.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of stops) g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
}
// A flat sign with text drawn on it. `px` is canvas pixels per world unit.
function sign(w, hgt, draw, { px = 300, opacity = 1 } = {}) {
  const map = canvasTexture(Math.round(w * px), Math.round(hgt * px), draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, opacity, depthWrite: false }));
}
function layerSign(key, n, w = 1.9, hgt = 0.34, size = 44) {
  const on = built(key);
  return sign(w, hgt, (c, W, H) => {
    c.textBaseline = 'middle';
    mono(c, size);
    c.fillStyle = on ? AMBER : DIM;
    c.fillText(`(${two(n)})`, 16, H / 2 + 4);
    c.fillStyle = on ? PAPER : DIM;
    c.fillText(layerName(key).toUpperCase(), 16 + c.measureText(`(${two(n)}) `).width, H / 2 + 4);
  });
}
function paintBrowser(device, item, image) {
  const c = device.canvas.getContext('2d');
  const { width: W, height: H } = device.canvas;
  const bar = 76;
  c.fillStyle = '#edece7';
  c.fillRect(0, 0, W, bar);
  c.fillStyle = '#c4c3bd';
  for (const x of [42, 76, 110]) {
    c.beginPath();
    c.arc(x, bar / 2, 9, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#fff';
  c.beginPath();
  c.roundRect(172, 17, 720, 42, 6);
  c.fill();
  mono(c, 21);
  c.fillStyle = '#3c3b38';
  c.textBaseline = 'alphabetic';
  c.fillText(item.links?.find((l) => l.type === 'site')?.label ?? 'private platform', 196, 46);
  if (image) cover(c, image, 0, bar, W, H - bar);
  else {
    c.fillStyle = '#0c0c0b';
    c.fillRect(0, bar, W, H - bar);
    c.fillStyle = PAPER;
    display(c, 170);
    c.fillText(item.name, 84, bar + 300);
  }
  device.texture.needsUpdate = true;
}
function paintPhone(device, image, ownBar) {
  const c = device.canvas.getContext('2d');
  const { width: W, height: H } = device.canvas;
  c.fillStyle = '#0c0c0b';
  c.fillRect(0, 0, W, H);
  if (image && ownBar) cover(c, image, 0, 0, W, H);
  else if (image) {
    c.drawImage(image, 2, 2, 1, 1, 0, 0, W, 92);
    cover(c, image, 0, 92, W, H - 92);
  }
  c.fillStyle = '#050608';
  c.beginPath();
  c.roundRect(W / 2 - 84, 30, 168, 46, 23);
  c.fill();
  device.texture.needsUpdate = true;
}
function nameOnFloor(text, maxWidth = 6) {
  const probe = document.createElement('canvas').getContext('2d');
  display(probe, 300);
  const w = Math.ceil(probe.measureText(text).width) + 40;
  const map = canvasTexture(Math.min(w, 2400), 400, (c, W) => {
    display(c, (300 * W) / w);
    c.textBaseline = 'alphabetic';
    c.fillStyle = PAPER;
    c.fillText(text, 14, 310);
  });
  const aspect = Math.min(w, 2400) / 400;
  const hgt = clamp(maxWidth / aspect, 0.9, 2.4);
  const group = new THREE.Group();
  for (const flip of [1, -1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, opacity: flip > 0 ? 1 : 0.1 }));
    m.scale.set(hgt * aspect, hgt * flip, 1);
    m.position.set((hgt * aspect) / 2, hgt * 0.275 * flip, 0);
    m.renderOrder = flip > 0 ? 3 : 1;
    group.add(m);
  }
  return group;
}

// ---------- Scene shared by every idea ----------
const camera = new THREE.PerspectiveCamera(22, 1, 1, 160);
const stage = createStage(canvas, {
  onResize(w, hgt) {
    camera.aspect = w / hgt;
    camera.setViewOffset(w, hgt, -w * 0.07, -hgt * 0.02, w, hgt);
    camera.updateProjectionMatrix();
  },
});
const { renderer } = stage;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight('#fff4e6', '#0c0c0b', 0.32));
const key = new THREE.SpotLight('#ffe2c0', 700, 70, 0.62, 0.95, 2);
key.position.set(-3, 13, 9.5);
key.target.position.set(0, 2, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.radius = 5;
key.shadow.bias = -0.0015;
key.shadow.normalBias = 0.04;
const fill = new THREE.DirectionalLight('#dfe8ff', 0.45);
fill.position.set(9, 5, 6);
const back = new THREE.DirectionalLight('#ffe6c4', 0.7);
back.position.set(4, 6, -9);
scene.add(key, key.target, fill, back);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 44),
  new THREE.MeshStandardMaterial({ color: '#161514', roughness: 0.78, metalness: 0.05, transparent: true, opacity: 0.9, depthWrite: false, alphaMap: gradientTexture([[0, '#000'], [0.3, '#fff'], [0.72, '#fff'], [1, '#000']], false) }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
floor.renderOrder = 2;
scene.add(floor);

const dark = (color = '#1c1b19', rough = 0.5, metal = 0.25) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const glow = (color = AMBER) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
const box = (w, hgt, d, mat, r = 0.03) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, hgt, d, 3, r), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};
function floorRail(z, from = -40, to = 40, litTo = 0) {
  const dim = new THREE.Mesh(new THREE.BoxGeometry(to - from, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.2, toneMapped: false }));
  dim.position.set((from + to) / 2, 0.012, z);
  const lit = new THREE.Mesh(new THREE.BoxGeometry(litTo - from, 0.016, 0.045), glow());
  lit.position.set((from + litTo) / 2, 0.014, z);
  scene.add(dim, lit);
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.008, 0.2), new THREE.MeshBasicMaterial({ color: '#55544f', toneMapped: false }), 60);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 60; i++) ticks.setMatrixAt(i, m4.makeTranslation(from + i * 1.5, 0.008, z + 0.32));
  scene.add(ticks);
}
function pulse(x, y, z, size = 0.7) {
  const g = new THREE.Group();
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: gradientTexture([[0, 'rgba(255,236,170,0.95)'], [0.25, 'rgba(255,186,25,0.5)'], [1, 'rgba(255,186,25,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }),
  );
  halo.scale.setScalar(size);
  const light = new THREE.PointLight(AMBER, 3, 4, 1.4);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), glow('#fff3cf')), halo, light);
  g.position.set(x, y, z);
  scene.add(g);
  return g;
}
const look = (dir, dist, aim) => {
  const a = new THREE.Vector3(...aim);
  camera.position.copy(new THREE.Vector3(...dir).normalize().multiplyScalar(dist).add(a));
  camera.lookAt(a);
};

// ---------- Idea 1: devices only ----------
async function devicesOnly() {
  const body = dark('#232220', 0.36, 0.7);
  // Laptop: a deck with a keyboard well, and a lid that carries the website.
  const laptop = new THREE.Group();
  const deck = box(4.6, 0.13, 3.05, body, 0.05);
  deck.position.y = 0.065;
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.45), new THREE.MeshStandardMaterial({ color: '#111110', roughness: 0.7 }));
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, 0.132, -0.45);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshStandardMaterial({ color: '#2c2b28', roughness: 0.3, metalness: 0.6 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.132, 0.9);
  const lid = makeDevice(BROWSER, body, 8);
  lid.group.children[0].castShadow = true;
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.13, -1.47);
  hinge.rotation.x = -0.2;
  lid.group.position.y = BROWSER.h / 2 + 0.03;
  hinge.add(lid.group);
  laptop.add(deck, keys, pad, hinge);
  laptop.position.set(-0.9, 0, -0.1);
  laptop.rotation.y = -0.2;
  scene.add(laptop);
  const phone = makeDevice(PHONE, dark('#141413', 0.36, 0.6), 8);
  phone.group.children[0].castShadow = true;
  phone.group.scale.setScalar(0.92);
  phone.group.position.set(2.75, (PHONE.h * 0.92) / 2 + 0.02, 1.0);
  phone.group.rotation.set(-0.05, -0.42, 0);
  scene.add(phone.group);
  paintBrowser(lid, project, await loadImage(project.screen));
  paintPhone(phone, await loadImage(project.phoneScreen), project.phoneHasStatusBar);
  // The five layers as small plates on the floor in front, amber for the ones built.
  ORDER.forEach((k, i) => {
    const plate = new THREE.Group();
    const base = box(1.38, 0.34, 0.05, dark(built(k) ? '#2b2a27' : '#171615', 0.6, 0.1), 0.012);
    const text = layerSign(k, i + 1, 1.34, 0.3);
    text.position.z = 0.03;
    plate.add(base, text);
    if (built(k)) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.02, 0.06), glow());
      edge.position.y = 0.18;
      plate.add(edge);
    }
    plate.position.set(-3.55 + i * 1.52, 0.2, 2.35);
    plate.rotation.x = -0.32;
    scene.add(plate);
  });
  floorRail(3.0, -40, 40, 3.4);
  pulse(3.4, 0.05, 3.0);
  const name = nameOnFloor(project.mark, 4.4);
  name.position.set(-7.2, 0, -3.1);
  scene.add(name);
  const l1 = new THREE.PointLight('#f3c6ff', 5, 9, 1.6);
  l1.position.set(-0.9, 1.6, 2.4);
  scene.add(l1);
  look([-0.26, 0.14, 0.96], 20.5, [-1.05, 1.5, 0]);
}

// ---------- Idea 2: the request is a ball on a track ----------
async function ballTrack() {
  const zT = 1.4;
  const pts = [
    [-18, 0.42], [-9, 0.42], [-5.4, 0.42], [-4.0, 1.05], [-2.4, 0.42], [0.6, 0.42], [2.1, 1.0], [3.6, 0.42], [6.6, 0.42], [8.1, 1.25], [9.6, 0.42], [22, 0.42],
  ];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, zT)), false, 'catmullrom', 0.4);
  const steel = dark('#3a3935', 0.28, 0.85);
  for (const off of [-0.17, 0.17]) {
    const side = new THREE.CatmullRomCurve3(curve.points.map((p) => p.clone().setZ(zT + off)), false, 'catmullrom', 0.4);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(side, 400, 0.035, 10, false), steel);
    rail.castShadow = true;
    scene.add(rail);
  }
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.03, 0.5), dark('#242321', 0.5, 0.5), 120);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), steel, 120);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 120; i++) {
    const p = curve.getPointAt(i / 119);
    ties.setMatrixAt(i, m4.makeTranslation(p.x, p.y - 0.04, zT));
    posts.setMatrixAt(i, m4.makeScale(1, i % 6 ? 0.0001 : Math.max(0.001, p.y - 0.06), 1).setPosition(p.x, (p.y - 0.06) / 2, zT));
  }
  ties.castShadow = posts.castShadow = true;
  scene.add(ties, posts);
  // Gates the ball passes through, one per layer.
  const gateX = [-2.4, 0.6, 3.6, 6.6, 9.6];
  ORDER.forEach((k, i) => {
    const on = built(k);
    const g = new THREE.Group();
    const frame = dark(on ? '#2b2a27' : '#171615', 0.5, 0.3);
    for (const z of [-1.05, 1.05]) {
      const post = box(0.09, 1.9, 0.09, frame, 0.01);
      post.position.set(0, 0.95, z);
      g.add(post);
    }
    const lintel = box(0.1, 0.56, 2.28, frame, 0.012);
    lintel.position.y = 2.12;
    g.add(lintel);
    const text = layerSign(k, i + 1, 2.16, 0.46, 58);
    text.rotation.y = -Math.PI / 2;
    text.position.set(-0.056, 2.12, 0);
    g.add(text);
    if (on) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 2.1), glow());
      strip.position.y = 1.81;
      const lamp = new THREE.PointLight(AMBER, 2.6, 3.6, 1.5);
      lamp.position.y = 1.4;
      g.add(strip, lamp);
    }
    g.position.set(gateX[i], 0, zT);
    scene.add(g);
  });
  // The ball, with the trail it has drawn behind it.
  const at = 0.512;
  const p = curve.getPointAt(at);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.27, 40, 28), new THREE.MeshStandardMaterial({ color: '#ffb300', emissive: AMBER, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.1 }));
  ball.position.set(p.x, p.y + 0.3, zT);
  ball.castShadow = true;
  const lamp = new THREE.PointLight(AMBER, 9, 5, 1.5);
  lamp.position.copy(ball.position);
  const halo = pulse(p.x, p.y + 0.3, zT, 1.5);
  halo.children[0].visible = false;
  const trail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve.getPoints(300).slice(0, Math.round(300 * at)).map((q) => q.clone().setY(q.y + 0.05))), 300, 0.016, 6, false), glow());
  scene.add(ball, lamp, trail);
  // Screens stand beside the track.
  const browser = makeDevice(BROWSER, dark('#1d1c1a', 0.45, 0.3), 8);
  const phone = makeDevice(PHONE, dark('#141413', 0.36, 0.6), 8);
  for (const d of [browser, phone]) d.group.children[0].castShadow = true;
  browser.group.position.set(4.6, BROWSER.h / 2 + 2.9, -2.6);
  browser.group.rotation.y = -0.62;
  const stand = box(0.1, 2.9, 0.1, dark('#242321'), 0.01);
  stand.position.set(4.6, 1.45, -2.6);
  phone.group.scale.setScalar(0.84);
  phone.group.position.set(8.9, (PHONE.h * 0.84) / 2 + 2.7, -1.6);
  phone.group.rotation.y = -0.72;
  const stand2 = box(0.08, 2.7, 0.08, dark('#242321'), 0.01);
  stand2.position.set(8.9, 1.35, -1.6);
  scene.add(browser.group, phone.group, stand, stand2);
  paintBrowser(browser, project, await loadImage(project.screen));
  paintPhone(phone, await loadImage(project.phoneScreen), project.phoneHasStatusBar);
  key.position.set(-6, 13, 10);
  look([-0.66, 0.2, 0.72], 24.5, [3.0, 2.1, 0]);
}

// ---------- Idea 3: ticket printer ----------
function qrCells(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}
async function ticketPrinter() {
  const list = [projects[index - 1], project, projects[index + 1]];
  const shots = await Promise.all(list.map((p) => loadImage(p.screen ?? p.phoneScreen)));
  const TW = 1500;
  const TH = 600;
  const map = canvasTexture(TW * 3, TH, (c) => {
    list.forEach((p, i) => {
      const x = i * TW;
      const n = projects.indexOf(p) + 1;
      c.fillStyle = '#edece7';
      c.fillRect(x, 0, TW, TH);
      // Perforation between tickets, and a stub on the left.
      c.strokeStyle = '#0c0c0b';
      c.lineWidth = 3;
      c.setLineDash([10, 12]);
      c.beginPath();
      c.moveTo(x + 2, 0);
      c.lineTo(x + 2, TH);
      c.moveTo(x + 230, 40);
      c.lineTo(x + 230, TH - 40);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#0c0c0b';
      c.textBaseline = 'alphabetic';
      display(c, 120);
      c.fillText(two(n), x + 48, 170);
      mono(c, 20);
      c.fillText('PROJECT', x + 50, 215);
      c.fillText(`OF ${two(projects.length)}`, x + 50, 243);
      for (let b = 0, bx = x + 50; bx < x + 200; b++) {
        const w = [3, 6, 2, 8, 4, 2, 5, 3][b % 8];
        c.fillRect(bx, 420, w, 130);
        bx += w + [4, 3, 6, 2, 5][b % 5];
      }
      // Main part: name, what it is, what I built.
      const mx = x + 280;
      mono(c, 20);
      c.fillStyle = '#6e6d68';
      c.fillText(`${p.kind} — ${p.where}`.toUpperCase(), mx, 78);
      c.fillStyle = '#0c0c0b';
      display(c, p.name.length > 14 ? 96 : 128);
      c.fillText(p.name, mx - 6, 205);
      mono(c, 20);
      c.fillStyle = '#6e6d68';
      c.fillText('BUILT BY JISHAD PUKKUNNUMMAL', mx, 272);
      let lx = mx;
      mono(c, 26);
      for (const k of ORDER) {
        const t = layerName(k).toUpperCase();
        const w = c.measureText(t).width;
        if (p.layers.includes(k)) {
          c.fillStyle = AMBER;
          c.fillRect(lx - 8, 296, w + 16, 40);
          c.fillStyle = '#0c0c0b';
          c.fillText(t, lx, 326);
        } else {
          c.fillStyle = '#a3a29c';
          c.fillText(t, lx, 326);
          c.fillRect(lx, 316, w, 2);
        }
        lx += w + 34;
      }
      mono(c, 20);
      c.fillStyle = '#0c0c0b';
      p.facts.slice(0, 3).forEach((f, j) => c.fillText(`${two(j + 1)}  ${f.toUpperCase()}`, mx, 410 + j * 34));
      // Right: the product's screen, and a code that opens it.
      const img = shots[i];
      const ix = x + TW - 470;
      c.fillStyle = '#0c0c0b';
      c.fillRect(ix - 3, 57, 296, 172);
      if (img) cover(c, img, ix, 60, 290, 166);
      const link = p.links[0];
      if (link) {
        const cells = qrCells(link.href);
        const cell = Math.floor(230 / cells.length);
        const qx = x + TW - 150 - (cell * cells.length) / 2 - 20;
        cells.forEach((row, r) => row.forEach((on, k) => on && c.fillRect(qx + k * cell, 300 + r * cell, cell, cell)));
        mono(c, 18);
        c.fillText('SCAN TO OPEN', qx, 300 + cell * cells.length + 30);
        mono(c, 18);
        c.fillStyle = '#6e6d68';
        c.fillText(link.label.toUpperCase().slice(0, 26), ix, 262);
      } else {
        mono(c, 18);
        c.fillStyle = '#6e6d68';
        c.fillText('INTERNAL PLATFORM', ix, 262);
      }
    });
  });
  // The tape stands on its edge and runs out of the printer in a slow wave.
  const L = 16.8;
  const H = 2.6;
  const geo = new THREE.PlaneGeometry(L, H, 240, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / L + 0.5;
    const x = 4.5 - (1 - u) * L;
    const z = Math.sin((1 - u) * 5.6) * 0.55 * Math.min(1, (1 - u) * 5) - 0.1;
    pos.setXYZ(i, x, pos.getY(i) + H / 2 + 0.34, z);
  }
  geo.computeVertexNormals();
  const tape = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.34, roughness: 0.92, side: THREE.DoubleSide }));
  tape.castShadow = true;
  scene.add(tape);
  // The printer: a dark tower with a slot down one side.
  const printer = new THREE.Group();
  const shell = box(2.3, 3.7, 2.3, dark('#1f1e1c', 0.55, 0.2), 0.08);
  shell.position.y = 1.85;
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 2.9), new THREE.MeshBasicMaterial({ color: '#050505' }));
  slot.position.set(-1.151, 1.72, -0.1);
  slot.rotation.y = -Math.PI / 2;
  const lip = box(0.1, 3.0, 0.5, dark('#2b2a27', 0.4, 0.5), 0.02);
  lip.position.set(-1.18, 1.72, 0.25);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.02), glow());
  lamp.position.set(0.55, 3.25, 1.16);
  const plate = sign(1.5, 0.34, (c, W, Hh) => {
    mono(c, 40);
    c.textBaseline = 'middle';
    c.fillStyle = '#a3a29c';
    c.fillText('PRINTING 02 / 09', 12, Hh / 2 + 4);
  });
  plate.position.set(-0.3, 2.85, 1.16);
  printer.add(shell, slot, lip, lamp, plate);
  printer.position.set(5.65, 0, 0);
  scene.add(printer);
  floorRail(2.6, -40, 40, 4.5);
  pulse(4.5, 0.05, 2.6);
  key.position.set(-2, 12, 11);
  look([-0.16, 0.11, 0.98], 23.5, [-0.4, 2.95, 0]);
}

// ---------- Idea 4: exploded phone ----------
async function explodedPhone() {
  const rigGroup = new THREE.Group();
  rigGroup.position.set(1.2, 0, 0.9);
  rigGroup.rotation.y = -0.95;
  scene.add(rigGroup);
  const S = 1.2;
  const W = PHONE.w * S;
  const Hh = PHONE.h * S;
  const gap = 1.5;
  const phone = makeDevice(PHONE, dark('#141413', 0.36, 0.6), 8);
  phone.group.children[0].castShadow = true;
  phone.group.scale.setScalar(S);
  phone.group.position.set(0, Hh / 2 + 0.02, gap * 2);
  rigGroup.add(phone.group);
  paintPhone(phone, await loadImage(project.phoneScreen), project.phoneHasStatusBar);
  const art = {
    mobile(c) {
      c.strokeRect(70, 150, 290, 120);
      c.strokeRect(70, 310, 130, 130);
      c.strokeRect(230, 310, 130, 130);
      for (const y of [500, 560, 620]) line(c, 70, y, 360, y);
    },
    web(c) {
      c.strokeRect(60, 190, 310, 380);
      line(c, 60, 260, 370, 260);
      c.strokeRect(90, 300, 110, 110);
      for (const y of [310, 360, 410, 480, 530]) line(c, y < 430 ? 230 : 90, y, 340, y);
    },
    api(c) {
      circle(c, 120, 330, 46);
      circle(c, 310, 330, 46);
      arrow(c, 176, 310, 254, 310);
      arrow(c, 254, 352, 176, 352);
      for (const y of [470, 520, 570]) line(c, 100, y, 330, y);
    },
    data(c) {
      for (const y of [230, 330, 430]) {
        c.beginPath();
        c.ellipse(215, y, 110, 34, 0, 0, Math.PI * 2);
        c.stroke();
      }
      line(c, 105, 230, 105, 430);
      line(c, 325, 230, 325, 430);
      for (const y of [540, 590]) line(c, 100, y, 330, y);
    },
    release(c) {
      arrow(c, 215, 470, 215, 220, 34);
      c.beginPath();
      c.moveTo(110, 430);
      c.lineTo(110, 540);
      c.lineTo(320, 540);
      c.lineTo(320, 430);
      c.stroke();
    },
  };
  function line(c, a, b, d, e) {
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(d, e);
    c.stroke();
  }
  function circle(c, x, y, r) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
  }
  function arrow(c, a, b, d, e, head = 16) {
    line(c, a, b, d, e);
    const ang = Math.atan2(e - b, d - a);
    line(c, d, e, d - head * Math.cos(ang - 0.5), e - head * Math.sin(ang - 0.5));
    line(c, d, e, d - head * Math.cos(ang + 0.5), e - head * Math.sin(ang + 0.5));
  }
  const sheets = ['mobile', 'api', 'data', 'release'];
  sheets.forEach((k, i) => {
    const on = built(k);
    const g = new THREE.Group();
    const shape = roundedRect(W, Hh, PHONE.r * S);
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), new THREE.MeshPhysicalMaterial({ color: on ? '#3a3020' : '#1c1b19', roughness: 0.15, metalness: 0, transparent: true, opacity: on ? 0.55 : 0.36, side: THREE.DoubleSide, depthWrite: false }));
    const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(shape.getPoints(24)), new THREE.LineBasicMaterial({ color: on ? AMBER : '#55544f' }));
    const drawing = sign(W, Hh, (c, cw, ch) => {
      c.scale(cw / 430, ch / 895);
      c.strokeStyle = on ? AMBER : '#6b6a65';
      c.lineWidth = 5;
      c.beginPath();
      c.roundRect(4, 4, 422, 887, 70);
      c.stroke();
      c.lineWidth = 6;
      c.lineCap = 'round';
      art[k](c);
      mono(c, 30);
      c.fillStyle = on ? AMBER : DIM;
      c.fillText(`(${two(ORDER.indexOf(k) + 1)})`, 60, 760);
      c.fillStyle = on ? PAPER : DIM;
      c.fillText(layerName(k).toUpperCase(), 60, 800);
      if (on && project.stack?.[k]) {
        mono(c, 22);
        c.fillStyle = '#a3a29c';
        c.fillText(project.stack[k].toUpperCase().slice(0, 24), 60, 836);
      }
    });
    drawing.position.z = 0.004;
    g.add(glass, outline, drawing);
    g.position.set(0, Hh / 2 + 0.02, gap * (1 - i));
    g.renderOrder = 4 + (4 - i);
    rigGroup.add(g);
  });
  // The request: a line of light through every sheet.
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, gap * 4.6, 8), glow());
  beam.rotation.x = Math.PI / 2;
  beam.position.set(0.1, Hh * 0.56, gap * 0.1);
  rigGroup.add(beam);
  const dotAt = new THREE.Vector3(0.1, Hh * 0.56, gap * 0);
  rigGroup.localToWorld(dotAt);
  rigGroup.updateMatrixWorld(true);
  const w = rigGroup.localToWorld(new THREE.Vector3(0.1, Hh * 0.56, 0));
  pulse(w.x, w.y, w.z, 0.8);
  floorRail(3.3, -40, 40, 3.0);
  const name = nameOnFloor(project.mark, 4.6);
  name.position.set(-7.3, 0, -3.3);
  scene.add(name);
  look([-0.2, 0.15, 0.97], 19.5, [-1.4, 2.05, 0]);
}

// ---------- Idea 5: gallery corridor ----------
async function gallery() {
  const row = ['changan', 'binhilal', 'cassie', 'myskilldb', 'ateit'].map(byId);
  const spacing = 7.4;
  const wire = dark('#3a3935', 0.4, 0.6);
  const imgs = await Promise.all(row.map((p) => loadImage(p.screen)));
  row.forEach((p, i) => {
    if (i < 1) return;
    const here = p === project;
    const x = 1.3 + (i - 1) * spacing;
    const panel = makeDevice(BROWSER, dark('#151413', 0.5, 0.3), 8);
    panel.group.children[0].castShadow = true;
    paintBrowser(panel, p, imgs[i]);
    panel.group.position.set(x, 2.95, -0.6);
    panel.group.scale.setScalar(1.15);
    panel.group.children[1].material.color.setScalar(here ? 1 : i < 1 ? 0.2 : 0.42);
    scene.add(panel.group);
    for (const dx of [-1.6, 1.6]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 12, 6), wire);
      w.position.set(x + dx, 2.95 + (BROWSER.h * 1.15) / 2 + 6, -0.6);
      scene.add(w);
    }
    // A faint reflection in the floor.
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(BROWSER.w - 0.12, BROWSER.h - 0.12), new THREE.MeshBasicMaterial({ map: panel.texture, transparent: true, opacity: here ? 0.13 : 0.05, toneMapped: false, depthWrite: false }));
    mirror.scale.set(1.15, -1.15, 1);
    mirror.position.set(x, -2.95, -0.6);
    mirror.renderOrder = 1;
    scene.add(mirror);
    // Name and layers on a strip under each screen.
    const strip = sign(4.3, 0.34, (c, W, H) => {
      c.textBaseline = 'middle';
      mono(c, 40);
      let lx = 6;
      ORDER.forEach((k) => {
        const t = layerName(k).toUpperCase();
        const on = p.layers.includes(k);
        c.fillStyle = on ? (here ? AMBER : '#8a6a1c') : '#4a4945';
        c.fillText(t, lx, H / 2 + 4);
        if (!on) c.fillRect(lx, H / 2 + 2, c.measureText(t).width, 3);
        lx += c.measureText(t).width + 38;
      });
    });
    strip.scale.setScalar(1.15);
    strip.position.set(x, 1.1, -0.58);
    scene.add(strip);
    const lamp = new THREE.PointLight(here ? '#e9f1d2' : '#8d8c86', here ? 10 : 3, 8, 1.6);
    lamp.position.set(x, 1.6, 1.4);
    scene.add(lamp);
  });
  floorRail(1.7, -40, 40, 1.3);
  pulse(1.3, 0.05, 1.7);
  const name = nameOnFloor(project.mark, 4.6);
  name.position.set(-5.7, 0, 0.6);
  scene.add(name);
  key.intensity = 420;
  look([-0.34, 0.1, 0.93], 21, [1.0, 2.25, 0]);
}

await document.fonts.ready;
await Promise.all([document.fonts.load(`400 40px ${MONO}`), document.fonts.load(`500 300px ${DISPLAY}`)]).catch(() => {});
await [devicesOnly, ballTrack, ticketPrinter, explodedPhone, gallery][idea - 1]();
let frames = 0;
(function tick() {
  renderer.render(scene, camera);
  if (++frames === 3) root.dataset.drawn = '1';
  requestAnimationFrame(tick);
})();
