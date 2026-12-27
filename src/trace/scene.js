// The stage for Trace. One world (a road through a landscape) with a row of acts beside the road. Each act is
// one of five centrepieces showing some of the projects. The request is a vehicle on the road, and the
// camera travels with it from act to act. Everything is a function of how far the page has scrolled.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import qrcode from 'qrcode-generator';
import { createStage, damp, clamp, lerp, oklch, roundedRect, prefersReducedMotion } from '../shared/stage.js';
import { PHONE, BROWSER, makeDevice, loadImage, cover } from '../mockups/devices.js';
import { ROAD_Z, buildEnvironment, makeVehicle, buildCoasterCar } from './world.js';

const PAPER = '#edece7';
const AMBER = '#ffba19';
const DIM = '#5f5e59';
const MONO = '"DM Mono", ui-monospace, "SFMono-Regular", monospace';
const DISPLAY = '"Clash Grotesk", "Instrument Sans Variable", system-ui, sans-serif';
const ORDER = ['mobile', 'web', 'api', 'data', 'release'];
const ease = (x) => x * x * (3 - 2 * x);
const span = (a, b, x) => clamp((x - a) / (b - a), 0, 1);
const two = (n) => String(n).padStart(2, '0');
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const CONCEPTS = [
  { id: 'mix', title: 'All five, mixed' },
  { id: 'devices', title: 'Devices only' },
  { id: 'ball', title: 'Request as a ball' },
  { id: 'printer', title: 'Ticket printer' },
  { id: 'phone', title: 'Exploded phone' },
  { id: 'gallery', title: 'Gallery corridor' },
];

// Machines without a graphics card draw WebGL on the processor, far too slowly for this scene.
export function softwareGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch {
    return true;
  }
}

// ---------- Drawing helpers ----------
function mono(c, size, weight = 400) {
  c.font = `${weight} ${size}px ${MONO}`;
  if ('letterSpacing' in c) c.letterSpacing = `${size * 0.02}px`;
}
function display(c, size, weight = 500) {
  c.font = `${weight} ${size}px ${DISPLAY}`;
  if ('letterSpacing' in c) c.letterSpacing = `${-size * 0.03}px`;
}
function gradientTexture(stops, radial = true) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  const g = radial ? c.createRadialGradient(128, 128, 0, 128, 128, 128) : c.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// A flat sign that can be redrawn. `px` is canvas pixels per world unit.
function sign(w, h, px = 300, extra = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * px);
  canvas.height = Math.round(h * px);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, depthWrite: false, ...extra }));
  mesh.renderOrder = 3;
  let last = null;
  mesh.userData.draw = (key, draw) => {
    if (key === last) return;
    last = key;
    const c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    draw(c, canvas.width, canvas.height);
    texture.needsUpdate = true;
  };
  mesh.userData.reset = () => (last = null);
  return mesh;
}
const dark = (color = '#1c1b19', rough = 0.5, metal = 0.25, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const glow = (color = AMBER, extra = {}) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra });
function box(w, h, d, mat, r = 0.03) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function drawLayerLabel(c, W, H, n, name, on, size = 44, tool = '') {
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  let s = size;
  mono(c, s);
  while (s > 26 && c.measureText(`(${n}) ${name}`).width + 28 > W) mono(c, (s -= 2));
  c.fillStyle = on ? AMBER : DIM;
  c.fillText(`(${n})`, 14, H / 2 + 4);
  c.fillStyle = on ? PAPER : DIM;
  const x = 14 + c.measureText(`(${n}) `).width;
  c.fillText(name, x, H / 2 + 4);
  if (on && tool) {
    const used = x + c.measureText(name).width + 30;
    mono(c, s * 0.8);
    if (used + c.measureText(tool).width + 14 < W) {
      c.textAlign = 'right';
      c.fillStyle = '#a3a29c';
      c.fillText(tool, W - 14, H / 2 + 4);
      c.textAlign = 'left';
    }
  }
}
// Simple line drawings for each layer, in a 430 by 895 space.
function stroke(c, a, b, d, e) {
  c.beginPath();
  c.moveTo(a, b);
  c.lineTo(d, e);
  c.stroke();
}
function arrow(c, a, b, d, e, head = 16) {
  stroke(c, a, b, d, e);
  const ang = Math.atan2(e - b, d - a);
  stroke(c, d, e, d - head * Math.cos(ang - 0.5), e - head * Math.sin(ang - 0.5));
  stroke(c, d, e, d - head * Math.cos(ang + 0.5), e - head * Math.sin(ang + 0.5));
}
const ART = {
  mobile(c) {
    c.strokeRect(70, 150, 290, 120);
    c.strokeRect(70, 310, 130, 130);
    c.strokeRect(230, 310, 130, 130);
    for (const y of [500, 560, 620]) stroke(c, 70, y, 360, y);
  },
  web(c) {
    c.strokeRect(60, 190, 310, 380);
    stroke(c, 60, 260, 370, 260);
    c.strokeRect(90, 300, 110, 110);
    for (const y of [310, 360, 410, 480, 530]) stroke(c, y < 430 ? 230 : 90, y, 340, y);
  },
  api(c) {
    for (const x of [120, 310]) {
      c.beginPath();
      c.arc(x, 330, 46, 0, Math.PI * 2);
      c.stroke();
    }
    arrow(c, 176, 310, 254, 310);
    arrow(c, 254, 352, 176, 352);
    for (const y of [470, 520, 570]) stroke(c, 100, y, 330, y);
  },
  data(c) {
    for (const y of [230, 330, 430]) {
      c.beginPath();
      c.ellipse(215, y, 110, 34, 0, 0, Math.PI * 2);
      c.stroke();
    }
    stroke(c, 105, 230, 105, 430);
    stroke(c, 325, 230, 325, 430);
    for (const y of [540, 590]) stroke(c, 100, y, 330, y);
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

// ---------- Screens ----------
function paintBrowser(device, item, image, chrome = true) {
  const c = device.canvas.getContext('2d');
  const { width: W, height: H } = device.canvas;
  const bar = chrome ? 76 : 0;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  if (chrome) {
    c.fillStyle = '#edece7';
    c.fillRect(0, 0, W, bar);
    c.fillStyle = '#c4c3bd';
    for (const x of [42, 76, 110]) {
      c.beginPath();
      c.arc(x, bar / 2, 9, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.roundRect(172, 17, 720, 42, 6);
    c.fill();
    mono(c, 21);
    c.fillStyle = '#3c3b38';
    c.fillText(item.links?.find((l) => l.type === 'site')?.label ?? 'private platform', 196, 46);
  }
  if (image) cover(c, image, 0, bar, W, H - bar);
  else {
    // No public screenshot: a plain card that says what the product is.
    c.fillStyle = '#0c0c0b';
    c.fillRect(0, bar, W, H - bar);
    c.fillStyle = PAPER;
    display(c, W * 0.12);
    c.fillText(item.name, W * 0.06, bar + H * 0.36);
    mono(c, W * 0.021);
    c.fillStyle = '#92918b';
    c.fillText(item.kind.toUpperCase(), W * 0.065, bar + H * 0.45);
    c.fillStyle = AMBER;
    c.fillText('INTERNAL PLATFORM. SCREENS ARE NOT PUBLIC.', W * 0.065, H * 0.9);
  }
  device.texture.needsUpdate = true;
}
function phoneChrome(c, W, H) {
  c.fillStyle = '#050608';
  c.beginPath();
  c.roundRect(W / 2 - 84, 30, 168, 46, 23);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.beginPath();
  c.roundRect(W / 2 - 110, H - 34, 220, 9, 5);
  c.fill();
}
function paintPhone(device, image, ownStatusBar) {
  const c = device.canvas.getContext('2d');
  const { width: W, height: H } = device.canvas;
  c.fillStyle = '#0c0c0b';
  c.fillRect(0, 0, W, H);
  if (image && ownStatusBar) cover(c, image, 0, 0, W, H);
  else if (image) {
    // A strip in the screen's own top colour keeps the camera cut-out off the page header.
    c.drawImage(image, 2, 2, 1, 1, 0, 0, W, 92);
    cover(c, image, 0, 92, W, H - 92);
  }
  phoneChrome(c, W, H);
  device.texture.needsUpdate = true;
}
function qrCells(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, k) => qr.isDark(r, k)));
}
function paintQR(device, modules, caption) {
  const c = device.canvas.getContext('2d');
  const { width: W, height: H } = device.canvas;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, W, H);
  const n = modules.length;
  const cell = Math.floor((W - 120) / (n + 2));
  const x0 = Math.round((W - cell * n) / 2);
  const y0 = Math.round(H * 0.3);
  c.fillStyle = '#0c0c0b';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (modules[r][k]) c.fillRect(x0 + k * cell, y0 + r * cell, cell, cell);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  display(c, 66);
  c.fillText('Scan to open', W / 2, y0 - 104);
  mono(c, 27);
  c.fillStyle = '#5f5e59';
  c.fillText('POINT YOUR PHONE CAMERA HERE', W / 2, y0 - 50);
  c.fillStyle = '#0c0c0b';
  mono(c, 32);
  c.fillText(caption.toUpperCase(), W / 2, y0 + cell * n + 80);
  c.textAlign = 'left';
  phoneChrome(c, W, H);
  device.texture.needsUpdate = true;
}

// A project's name as a wall of type standing on the floor, with its reflection below.
function makeName(text, maxWidth) {
  const canvas = document.createElement('canvas');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  const mirror = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
  const upright = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  const below = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mirror);
  upright.renderOrder = 3;
  below.renderOrder = 1;
  const group = new THREE.Group();
  group.add(upright, below);
  const name = { text, maxWidth, group, upright, below, material, mirror, canvas, texture };
  drawName(name);
  return name;
}
function drawName(name) {
  const c = name.canvas.getContext('2d');
  display(c, 300);
  const w = Math.ceil(c.measureText(name.text).width) + 40;
  name.canvas.width = Math.min(w, 2400);
  name.canvas.height = 400;
  display(c, (300 * name.canvas.width) / w);
  c.textBaseline = 'alphabetic';
  c.fillStyle = PAPER;
  c.fillText(name.text, 14, 310);
  name.texture.needsUpdate = true;
  const aspect = name.canvas.width / name.canvas.height;
  const height = clamp(name.maxWidth / aspect, 0.9, 2.4);
  name.upright.scale.set(height * aspect, height, 1);
  name.upright.position.set((height * aspect) / 2, height * 0.275, 0);
  name.below.scale.set(height * aspect, -height, 1);
  name.below.position.set((height * aspect) / 2, -height * 0.275, 0);
}

// A small plate naming one layer: amber when it is one I built.
function layerPlate(key, name, w, h, size) {
  const group = new THREE.Group();
  const base = box(w, h, 0.05, dark('#171615', 0.6, 0.1), 0.012);
  const label = sign(w - 0.04, h - 0.04);
  label.position.z = 0.03;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, 0.06), glow(AMBER, { transparent: true, opacity: 0 }));
  edge.position.y = h / 2 + 0.01;
  group.add(base, label, edge);
  const n = two(ORDER.indexOf(key) + 1);
  const plate = { key, group, base, label, edge, heat: 0 };
  plate.set = (on, tool, dt, rate) => {
    label.userData.draw(`${on}|${tool}`, (c, W, H) => drawLayerLabel(c, W, H, n, name, on, size, tool));
    base.material.color.lerp(new THREE.Color(on ? '#2b2a27' : '#151413'), 1 - Math.exp(-6 * rate * dt));
    edge.material.opacity = damp(edge.material.opacity, on ? 1 : 0, 7 * rate, dt);
  };
  return plate;
}

// =====================================================================================
// Centrepieces. Each builds its objects and returns how to update them, where the
// camera stands, and the path the request takes through it.
// =====================================================================================

// ---------- 1. Devices only: a laptop and a phone, with the five layers as plates in front ----------
function buildDevices(ctx) {
  const g = ctx.rig;
  const body = dark('#232220', 0.36, 0.7);
  const laptop = new THREE.Group();
  const deck = box(4.6, 0.13, 3.05, body, 0.05);
  deck.position.y = 0.065;
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.45), new THREE.MeshStandardMaterial({ color: '#111110', roughness: 0.7 }));
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, 0.132, -0.45);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshStandardMaterial({ color: '#2c2b28', roughness: 0.3, metalness: 0.6 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.132, 0.9);
  const lid = makeDevice(BROWSER, body, ctx.aniso);
  lid.group.children[0].castShadow = true;
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.13, -1.47);
  lid.group.position.y = BROWSER.h / 2 + 0.03;
  hinge.add(lid.group);
  laptop.add(deck, keys, pad, hinge);
  laptop.position.set(0.85, 0, -0.1);
  laptop.rotation.y = -0.2;
  const phone = makeDevice(PHONE, dark('#141413', 0.36, 0.6), ctx.aniso);
  phone.group.children[0].castShadow = true;
  const PS = 0.92;
  const home = { x: -3.3, z: 1.0, ry: 0.36 };
  g.add(laptop, phone.group);

  const plates = ORDER.map((k, i) => {
    const p = layerPlate(k, ctx.layerNames[k].toUpperCase(), 1.38, 0.34, 42);
    p.group.position.set(-3.55 + i * 1.52, 0.2, 2.35);
    p.group.rotation.x = -0.32;
    g.add(p.group);
    return p;
  });
  const lapGlow = new THREE.PointLight('#ffffff', 0, 9, 1.6);
  lapGlow.position.set(0.85, 1.6, 2.4);
  const phoneGlow = new THREE.PointLight('#ffffff', 0, 6, 1.6);
  phoneGlow.position.set(-3.1, 1.4, 2.4);
  g.add(lapGlow, phoneGlow);
  const st = { lid: 1, ph: 1, grow: 1, z: home.z };
  const row = (i) => V(-3.55 + i * 1.52, 0.47, 2.44);

  return {
    names: { offset: -7.6, width: 3.9, z: -3.1, clear: 0.45 },
    railZ: ROAD_Z,
    railDot: -6.3,
    path: { parent: g, points: [V(-3.2, 1.45, 1.25), row(0), row(2), row(3), row(4)], at: { api: 2, data: 3 } },
    poses: {
      hero: { dir: [-0.26, 0.16, 0.95], dist: 25, aim: [-0.6, 2.5, 0] },
      demo: { dir: [-0.08, 0.17, 0.98], dist: 19.5, aim: [-1.5, 1.7, 0] },
      close: { dir: [0.06, 0.15, 0.99], dist: 17.5, aim: [-1.9, 1.35, 0.6] },
      ride: { dir: [-0.26, 0.14, 0.96], dist: 20.5, aim: [-1.3, 1.55, 0] },
      rideB: { dir: [-0.12, 0.17, 0.98], dist: 21, aim: [-1.5, 1.5, 0] },
      outro: { dir: [0, 0.24, 0.97], dist: 21.5, aim: [-2.6, 1.9, 0] },
    },
    showQR: () => true,
    update(s) {
      ctx.syncScreens(s, phone, lid);
      // The lid shuts between projects and opens on the next one. No website: it stays shut.
      st.lid = damp(st.lid, s.showBrowser ? 1 - s.travel : 0, 12 * s.rate, s.dt);
      hinge.rotation.x = lerp(1.5, -0.2, ease(st.lid));
      // No app in this project: the phone is put down on its back with the screen off.
      st.ph = damp(st.ph, s.showPhone ? 1 : 0, 5 * s.rate, s.dt);
      const up = ease(st.ph);
      phone.group.children[1].material.color.setScalar(lerp(0.03, 1, up));
      const big = s.qr ? 1.32 : 1;
      st.grow = damp(st.grow, big, 5 * s.rate, s.dt);
      st.z = damp(st.z, home.z + (big > 1 ? 1.2 : 0), 5 * s.rate, s.dt);
      const half = (PHONE.h * PS * st.grow) / 2;
      const lean = (1 - up) * (Math.PI / 2 - 0.02);
      phone.group.scale.setScalar(PS * st.grow);
      phone.group.position.set(home.x + (st.grow - 1) * 1.9, 0.02 + Math.cos(lean) * half + (1 - up) * 0.09, st.z - Math.sin(lean) * half);
      if (big > 1) phone.group.rotation.set(0, damp(phone.group.rotation.y, Math.atan2(s.camera.position.x - (g.position.x + home.x), s.camera.position.z - st.z), 5 * s.rate, s.dt), 0);
      else phone.group.rotation.set(-0.05 * up - lean, (home.ry + s.spin) * up, 0);
      lapGlow.color.copy(s.tint);
      phoneGlow.color.copy(s.tint);
      lapGlow.intensity = st.lid * 4.5;
      phoneGlow.intensity = st.ph * 3;
      for (const p of plates) p.set(s.lit.has(p.key), '', s.dt, s.rate);
    },
  };
}

// ---------- 4. Exploded phone: one device, with glass sheets for the layers behind it ----------
function buildPhone(ctx) {
  const fan = new THREE.Group();
  fan.position.set(1.2, 0, 0.0);
  fan.rotation.y = -0.95;
  ctx.rig.add(fan);
  const S = 1.2;
  const BS = 0.82;
  const GAP = 1.5;
  const phone = makeDevice(PHONE, dark('#141413', 0.36, 0.6), ctx.aniso);
  const browser = makeDevice(BROWSER, dark('#1d1c1a', 0.45, 0.3), ctx.aniso);
  phone.group.scale.setScalar(S);
  browser.group.scale.setScalar(BS);
  for (const d of [phone, browser]) {
    d.group.children[0].castShadow = true;
    fan.add(d.group);
  }
  const sizes = { tall: [PHONE.w * S, PHONE.h * S, PHONE.r * S], wide: [BROWSER.w * BS, BROWSER.h * BS, BROWSER.r * BS] };
  const makeSheets = (kind) =>
    [0, 1, 2, 3].map((i) => {
      const [w, h, r] = sizes[kind];
      const group = new THREE.Group();
      const shape = roundedRect(w, h, r);
      const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), new THREE.MeshPhysicalMaterial({ color: '#1c1b19', roughness: 0.15, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false }));
      const drawing = sign(w, h, kind === 'tall' ? 250 : 200, { side: THREE.DoubleSide });
      drawing.position.z = 0.004;
      group.add(glass, drawing);
      group.position.y = h / 2 + 0.02;
      group.renderOrder = 4 + (4 - i);
      fan.add(group);
      return { group, glass, drawing, kind, w, h };
    });
  const sheets = { tall: makeSheets('tall'), wide: makeSheets('wide') };
  const drawSheet = (sheet, key, on, tool, name) =>
    sheet.drawing.userData.draw(`${key}|${on}|${tool}`, (c, W, H) => {
      const tall = sheet.kind === 'tall';
      c.strokeStyle = on ? AMBER : '#6b6a65';
      c.lineWidth = Math.max(3, W * 0.012);
      c.beginPath();
      c.roundRect(3, 3, W - 6, H - 6, tall ? W * 0.16 : W * 0.035);
      c.stroke();
      c.save();
      const k = tall ? W / 430 : (H / 895) * 1.25;
      c.translate(tall ? 0 : W * 0.5 - 215 * k, tall ? 0 : -H * 0.22);
      c.scale(k, k);
      c.lineWidth = 6;
      c.lineCap = 'round';
      ART[key](c);
      c.restore();
      const u = W / (tall ? 430 : 900);
      mono(c, 30 * u);
      c.textBaseline = 'alphabetic';
      c.fillStyle = on ? AMBER : DIM;
      c.fillText(`(${two(ORDER.indexOf(key) + 1)})`, 56 * u, H - 135 * u);
      c.fillStyle = on ? PAPER : DIM;
      c.fillText(name.toUpperCase(), 56 * u, H - 95 * u);
      if (on && tool) {
        mono(c, 22 * u);
        c.fillStyle = '#a3a29c';
        c.fillText(tool.toUpperCase().slice(0, 26), 56 * u, H - 60 * u);
      }
    });
  const st = { open: 0.05, front: 'tall' };
  const hy = sizes.tall[1] * 0.56;
  ctx.world.updateMatrixWorld(true);
  const floorPoint = fan.worldToLocal(ctx.scene.localToWorld(V(-3.0, 0.4, ROAD_Z)));

  return {
    names: { offset: -7.9, width: 3.4, z: 0.6, clear: 0.6 },
    railZ: ROAD_Z,
    railDot: -3.0,
    path: { parent: fan, points: [V(0.1, hy, GAP * 2 + 0.1), V(0.1, hy, 0), V(0.1, hy, -GAP), V(0.1, hy, -GAP * 2), floorPoint], at: { api: 1, data: 2 } },
    poses: {
      hero: { dir: [-0.2, 0.15, 0.97], dist: 25, aim: [-0.2, 3.3, 0] },
      demo: { dir: [-0.1, 0.15, 0.98], dist: 19.5, aim: [-1.3, 2.05, 0] },
      close: { dir: [0.04, 0.13, 0.99], dist: 17.5, aim: [-0.9, 2.05, 0] },
      ride: { dir: [-0.2, 0.15, 0.97], dist: 19.5, aim: [-1.4, 2.05, 0] },
      rideB: { dir: [-0.1, 0.17, 0.98], dist: 20, aim: [-1.5, 2.0, 0] },
      outro: { dir: [0, 0.22, 0.97], dist: 21, aim: [-2.4, 2.1, 0] },
    },
    showQR: () => true,
    update(s) {
      const project = s.what.kind === 'project' ? s.what.project : null;
      const front = project && !project.phoneScreen ? 'wide' : 'tall';
      // The sheets fold into the device while it travels, and fan out again when it stops.
      st.open = damp(st.open, front !== st.front ? 0.04 : 1 - 0.96 * s.travel, 10 * s.rate, s.dt);
      fan.rotation.y = damp(fan.rotation.y, front === 'wide' ? -0.6 : -0.95, 4 * s.rate, s.dt);
      if (st.open < 0.12 || s.still) st.front = front;
      const gap = GAP * st.open;
      ctx.syncScreens({ ...s, showPhone: true, showBrowser: true }, phone, browser);
      phone.group.visible = st.front === 'tall';
      browser.group.visible = st.front === 'wide';
      const dev = st.front === 'tall' ? phone : browser;
      const size = st.front === 'tall' ? S : BS;
      const h = sizes[st.front][1];
      const big = s.qr && st.front === 'tall' ? 1.25 : 1;
      dev.group.scale.setScalar(size * big);
      dev.group.position.set(0, (h * big) / 2 + 0.02, gap * 2 + (big > 1 ? 0.8 : 0));
      dev.group.rotation.y = s.spin;
      const others = [st.front === 'tall' ? 'web' : 'mobile', 'api', 'data', 'release'];
      for (const kind of ['tall', 'wide'])
        sheets[kind].forEach((sheet, i) => {
          sheet.group.visible = kind === st.front && st.open > 0.06;
          if (!sheet.group.visible) return;
          const key = others[i];
          const on = s.lit.has(key);
          sheet.group.position.z = gap * (1 - i);
          sheet.glass.material.color.set(on ? '#3a3020' : '#1c1b19');
          sheet.glass.material.opacity = (on ? 0.55 : 0.36) * span(0.06, 0.5, st.open);
          sheet.drawing.material.opacity = span(0.1, 0.6, st.open);
          drawSheet(sheet, key, on, s.tools[key] ?? '', ctx.layerNames[key]);
        });
    },
  };
}

// ---------- 2. The request is a ball: it rolls a track through one gate per layer ----------
function buildBall(ctx) {
  const STRIDE = ctx.stride;
  const zT = 1.4;
  const gates = [-6, -3, 0, 3, 6];
  const length = STRIDE * ctx.projects.length;
  const height = (x) => {
    const u = ((((x + STRIDE / 2) % STRIDE) + STRIDE) % STRIDE) - STRIDE / 2;
    const bump = (c, w, a) => a * Math.exp(-(((u - c) / w) ** 2));
    // The big hill sits where one project's stretch of track meets the next, so it is climbed on the way between them.
    const far = Math.min(Math.abs(u - STRIDE / 2), Math.abs(u + STRIDE / 2));
    return 0.42 + bump(-7.6, 0.9, 0.5) + bump(-1.5, 0.9, 0.58) + bump(4.5, 0.9, 0.7) + 2.1 * Math.exp(-((far / 2.1) ** 2));
  };
  const from = ctx.lo;
  const to = ctx.hi;
  const pts = [];
  for (let x = from; x <= to; x += 0.5) pts.push(V(x, height(x), zT));
  const centre = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const steel = dark('#3a3935', 0.28, 0.85);
  for (const off of [-0.17, 0.17]) {
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().setZ(zT + off)), false, 'catmullrom', 0.5), pts.length * 3, 0.035, 8, false), steel);
    rail.castShadow = true;
    ctx.scene.add(rail);
  }
  const count = Math.floor((to - from) / 0.7);
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.03, 0.5), dark('#242321', 0.5, 0.5), count);
  const legs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), steel, Math.ceil(count / 5));
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const x = from + i * 0.7;
    const y = height(x);
    ties.setMatrixAt(i, m4.makeTranslation(x, y - 0.04, zT));
    if (i % 5 === 0) legs.setMatrixAt(i / 5, m4.makeScale(1, Math.max(0.01, y - 0.06), 1).setPosition(x, (y - 0.06) / 2, zT));
  }
  ctx.scene.add(ties, legs);
  // The trail the ball leaves: the whole track in amber, revealed as far as the ball has rolled.
  const trailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().setY(p.y + 0.05)), false, 'catmullrom', 0.5), pts.length * 2, 0.016, 6, false);
  const trail = new THREE.Mesh(trailGeo, glow());
  const trailCount = trailGeo.index.count;
  ctx.scene.add(trail);

  // One set of gates and screens. It sinks into the floor between projects and rises at the next.
  const clip = new THREE.Plane(V(0, 1, 0), 0);
  const set = new THREE.Group();
  ctx.scene.add(set);
  const gate = ORDER.map((k, i) => {
    const g = new THREE.Group();
    const frame = dark('#171615', 0.5, 0.3, { clippingPlanes: [clip] });
    for (const z of [-1.05, 1.05]) {
      const post = box(0.09, 1.9, 0.09, frame, 0.01);
      post.position.set(0, 0.95, z);
      g.add(post);
    }
    const lintel = box(0.1, 0.56, 2.28, frame, 0.012);
    lintel.position.y = 2.12;
    const label = sign(2.16, 0.46, 300, { clippingPlanes: [clip] });
    label.rotation.y = -Math.PI / 2;
    label.position.set(-0.056, 2.12, 0);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 2.1), glow(AMBER, { transparent: true, opacity: 0, clippingPlanes: [clip] }));
    strip.position.y = 1.81;
    g.add(lintel, label, strip);
    g.position.set(gates[i], 0, zT);
    set.add(g);
    return { key: k, frame, label, strip, n: two(i + 1), name: ctx.layerNames[k].toUpperCase() };
  });
  const gateLamp = new THREE.PointLight(AMBER, 0, 4, 1.5);
  set.add(gateLamp);
  const browser = makeDevice(BROWSER, dark('#1d1c1a', 0.45, 0.3, { clippingPlanes: [clip] }), ctx.aniso);
  const phone = makeDevice(PHONE, dark('#141413', 0.36, 0.6, { clippingPlanes: [clip] }), ctx.aniso);
  const poleMat = dark('#242321', 0.5, 0.3, { clippingPlanes: [clip] });
  const mount = (device, x, z, base, scale) => {
    const g = new THREE.Group();
    device.group.children[0].castShadow = true;
    device.group.children[1].material.clippingPlanes = [clip];
    device.group.scale.setScalar(scale);
    device.group.position.y = base + (device.spec.h * scale) / 2;
    device.group.rotation.y = -0.62;
    const pole = box(0.09, base, 0.09, poleMat, 0.01);
    pole.position.y = base / 2;
    g.add(device.group, pole);
    g.position.set(x, 0, z);
    set.add(g);
    return { g, device, on: 1, base, scale };
  };
  const mBrowser = mount(browser, 1.0, -2.6, 2.9, 1);
  const mPhone = mount(phone, 5.3, -1.6, 2.7, 0.84);

  // The request rides the track as a two-car roller-coaster train.
  const train = [buildCoasterCar(true), buildCoasterCar(false)];
  const lamp = new THREE.PointLight(AMBER, 9, 5.5, 1.5);
  ctx.scene.add(...train, lamp);
  let carX = 0;
  // At a project's stop the ball rests on the hill between the second and third gates.
  const REST = -1.5;
  // Where the ball is for a given scroll position: gate by gate through the walkthrough, then steadily on.
  const KEYS = [
    [0, -7.9],
    [1, -7.6],
    [2, gates[0]],
    [3, gates[2]],
    [4, gates[3]],
    [5, gates[3]],
    [6, gates[4]],
    [6.5, STRIDE * 0.5 + REST],
  ];
  const ballX = (T) => {
    if (T >= 6.5) return Math.min(STRIDE * (T - 6) + REST, length + 4.5);
    for (let i = 0; i < KEYS.length - 1; i++) if (T <= KEYS[i + 1][0]) return lerp(KEYS[i][1], KEYS[i + 1][1], ease(span(KEYS[i][0], KEYS[i + 1][0], T)));
    return 0;
  };
  const tmp = V(0, 0, 0);

  return {
    names: null,
    railZ: null,
    poses: {
      hero: { dir: [-0.62, 0.22, 0.75], dist: 33, aim: [-2.0, 4.9, 0] },
      demo: { dir: [-0.66, 0.2, 0.72], dist: 24.8, aim: [-1.2, 2.5, 0] },
      close: { dir: [-0.62, 0.2, 0.76], dist: 23, aim: [-0.4, 2.3, 0] },
      ride: { dir: [-0.66, 0.2, 0.72], dist: 24.8, aim: [-1.2, 2.5, 0] },
      rideB: { dir: [-0.6, 0.21, 0.77], dist: 25, aim: [-1.3, 2.5, 0] },
      outro: { dir: [-0.56, 0.24, 0.8], dist: 26, aim: [-2.6, 2.7, 0] },
    },
    showQR: () => false,
    anchor: (T) => V(ballX(T), 0.03, ROAD_Z),
    carX: () => carX,
    // The answer coming back to the phone, during the fourth step of the walkthrough.
    signal(s) {
      if (s.T <= 4.02 || s.T >= 4.98 || s.ride.station !== 0) return null;
      const k = ease(span(4.05, 4.9, s.T));
      return tmp.set(lerp(gates[3], 5.3, k), lerp(2.2, 4.0, k), lerp(zT, -1.4, k));
    },
    update(s) {
      // On the way in from the road the train waits at the start of the track, and on the way out it runs to the end.
      let x = ballX(s.T);
      let size = 1;
      if (s.arrive != null) {
        x = lerp(from + 1.6, x, ease(span(0.5, 1, s.arrive)));
        size = span(0.46, 0.58, s.arrive);
      }
      if (s.leave != null) {
        x = lerp(x, to - 1.6, ease(span(0, 0.5, s.leave)));
        size = 1 - span(0.42, 0.54, s.leave);
      }
      carX = x;
      train.forEach((car, i) => {
        const cx = x - i * 1.16;
        car.position.set(cx, height(cx) + 0.03, zT);
        car.rotation.z = Math.atan((height(cx + 0.25) - height(cx - 0.25)) / 0.5);
        car.scale.setScalar(Math.max(size, 0.001));
        car.visible = size > 0.002;
      });
      lamp.position.set(x + 0.6, height(x) + 0.7, zT + 0.5);
      lamp.intensity = 9 * size;
      trailGeo.setDrawRange(0, Math.floor((trailCount * span(from, to, x)) / 6) * 6);
      // The set belongs to the nearest project; it is under the floor exactly when that changes.
      const station = s.ride.station * STRIDE;
      const lift = s.T < 6 ? 1 : 1 - ease(span(0.3, 0.47, Math.abs(x - REST - station) / STRIDE));
      set.position.set(station, -(1 - lift) * 6.2, 0);
      set.visible = lift > 0.001;
      let near = null;
      for (const g of gate) {
        const on = s.lit.has(g.key);
        g.label.userData.draw(`${on}`, (c, W, H) => drawLayerLabel(c, W, H, g.n, g.name, on, 58));
        g.frame.color.lerp(new THREE.Color(on ? '#2b2a27' : '#171615'), 1 - Math.exp(-6 * s.rate * s.dt));
        g.strip.material.opacity = damp(g.strip.material.opacity, on ? 1 : 0, 7 * s.rate, s.dt);
        const gx = station + gates[ORDER.indexOf(g.key)];
        if (on && (near === null || Math.abs(gx - x) < Math.abs(near - x))) near = gx;
      }
      gateLamp.intensity = near === null ? 0 : 3 * (1 - span(0, 2.2, Math.abs(near - x)));
      if (near !== null) gateLamp.position.set(near - station, 1.5, zT);
      ctx.syncScreens(s, phone, browser);
      for (const m of [mPhone, mBrowser]) {
        const shown = m === mPhone ? s.showPhone : s.showBrowser;
        m.on = damp(m.on, shown ? 1 : 0, 5 * s.rate, s.dt);
        m.g.position.y = -(1 - m.on) * 6.2;
        const big = m === mPhone && s.qr ? 1.5 : 1;
        m.device.group.scale.setScalar(damp(m.device.group.scale.x, m.scale * big, 5 * s.rate, s.dt));
        m.device.group.rotation.y = damp(m.device.group.rotation.y, big > 1 ? -0.74 : -0.62, 5 * s.rate, s.dt);
      }
    },
  };
}

// ---------- 3. Ticket printer: one long tape, a ticket per project ----------
function drawTicket(c, p, n, total, image) {
  const TW = 1500;
  const TH = 600;
  c.fillStyle = PAPER;
  c.fillRect(0, 0, TW, TH);
  c.strokeStyle = '#0c0c0b';
  c.lineWidth = 3;
  c.setLineDash([10, 12]);
  stroke(c, 2, 0, 2, TH);
  stroke(c, 230, 40, 230, TH - 40);
  c.setLineDash([]);
  c.fillStyle = '#0c0c0b';
  c.textBaseline = 'alphabetic';
  display(c, 120);
  c.fillText(two(n), 48, 170);
  mono(c, 20);
  c.fillText('PROJECT', 50, 215);
  c.fillText(`OF ${two(total)}`, 50, 243);
  for (let b = 0, bx = 50; bx < 200; b++) {
    const w = [3, 6, 2, 8, 4, 2, 5, 3][b % 8];
    c.fillRect(bx, 420, w, 130);
    bx += w + [4, 3, 6, 2, 5][b % 5];
  }
  const mx = 280;
  mono(c, 20);
  c.fillStyle = '#6e6d68';
  c.fillText(`${p.kind} — ${p.where}`.toUpperCase().slice(0, 62), mx, 78);
  c.fillStyle = '#0c0c0b';
  display(c, p.name.length > 14 ? 92 : 128);
  c.fillText(p.name, mx - 6, 205);
  mono(c, 20);
  c.fillStyle = '#6e6d68';
  c.fillText('BUILT BY JISHAD PUKKUNNUMMAL', mx, 272);
  let lx = mx;
  mono(c, 26);
  for (const k of ORDER) {
    const t = { mobile: 'MOBILE APP', web: 'WEBSITE', api: 'API', data: 'DATABASE', release: 'RELEASE' }[k];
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
  const ix = TW - 470;
  c.fillRect(ix - 3, 57, 296, 172);
  if (image) cover(c, image, ix, 60, 290, 166);
  const link = p.links[0];
  mono(c, 18);
  if (link) {
    const cells = qrCells(link.href);
    const cell = Math.floor(230 / cells.length);
    const qx = TW - 170 - (cell * cells.length) / 2;
    cells.forEach((row, r) => row.forEach((on, k) => on && c.fillRect(qx + k * cell, 300 + r * cell, cell, cell)));
    c.fillText('SCAN TO OPEN', qx, 300 + cell * cells.length + 30);
    c.fillStyle = '#6e6d68';
    c.fillText(link.label.toUpperCase().slice(0, 26), ix, 262);
  } else {
    c.fillStyle = '#6e6d68';
    c.fillText('INTERNAL PLATFORM', ix, 262);
  }
}
function drawReceipt(c, p, images) {
  const TW = 1500;
  const TH = 600;
  c.fillStyle = PAPER;
  c.fillRect(0, 0, TW, TH);
  c.strokeStyle = '#0c0c0b';
  c.lineWidth = 3;
  c.setLineDash([10, 12]);
  stroke(c, 2, 0, 2, TH);
  c.setLineDash([]);
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#6e6d68';
  mono(c, 20);
  c.fillText('ONE REQUEST, END TO END — NSS FAROOK COLLEGE APP', 40, 70);
  const steps = [
    ['01', 'MOBILE APP', 'An officer records', 'attendance', 'FLUTTER'],
    ['02', 'API', 'Login token and', 'role checked', 'DJANGO REST, JWT'],
    ['03', 'DATABASE', 'Hours saved to', 'the volunteer', 'POSTGRESQL'],
    ['04', 'MOBILE APP', 'History shows', 'the new hours', 'FLUTTER'],
    ['05', 'RELEASE', 'All of it runs', 'on my server', 'VPS'],
  ];
  steps.forEach(([n, layer, a, b, tool], i) => {
    const x = 40 + i * 290;
    c.fillStyle = '#0c0c0b';
    display(c, 96);
    c.fillText(n, x, 190);
    c.fillStyle = AMBER;
    mono(c, 24);
    const w = c.measureText(layer).width;
    c.fillRect(x - 6, 220, w + 12, 36);
    c.fillStyle = '#0c0c0b';
    c.fillText(layer, x, 247);
    display(c, 34, 500);
    c.fillText(a, x, 320);
    c.fillText(b, x, 358);
    mono(c, 18);
    c.fillStyle = '#6e6d68';
    c.fillText(tool, x, 400);
    if (i < 4) {
      c.strokeStyle = '#0c0c0b';
      c.lineWidth = 3;
      arrow(c, x + 200, 160, x + 262, 160, 14);
    }
    const img = i === 0 ? images[0] : i === 3 ? images[1] : null;
    if (img) {
      c.fillStyle = '#0c0c0b';
      c.fillRect(x - 2, 428, 84, 144);
      cover(c, img, x, 430, 80, 140);
    }
  });
}
function buildPrinter(ctx) {
  const W = ctx.stride;
  const H = 2.6;
  const wave = (x) => Math.sin(x * 0.36) * 0.5;
  const clip = new THREE.Plane(V(-1, 0, 0), 0);
  const total = ctx.all.length;
  const numberOf = (p) => ctx.all.indexOf(p) + 1;
  const strip = (x0, draw) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1240;
    canvas.height = 496;
    const c = canvas.getContext('2d');
    c.scale(1240 / 1500, 496 / 600);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(W, H, 40, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = x0 + pos.getX(i) + W / 2;
      pos.setXYZ(i, x, pos.getY(i) + H / 2 + 0.34, wave(x));
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.34, roughness: 0.92, side: THREE.DoubleSide, clippingPlanes: [clip] }));
    mesh.castShadow = true;
    ctx.scene.add(mesh);
    const paint = (...args) => {
      draw(c, ...args);
      map.needsUpdate = true;
    };
    return paint;
  };
  // Blank paper, a header, the request's receipt if this printer tells it, then a ticket for each project.
  const blank = (c) => (c.fillStyle = PAPER) && c.fillRect(0, 0, 1500, 600);
  const header = (c) => {
    blank(c);
    c.fillStyle = '#0c0c0b';
    c.textBaseline = 'alphabetic';
    display(c, 150);
    c.fillText('Print log', 60, 300);
    mono(c, 26);
    c.fillStyle = '#6e6d68';
    c.fillText('EVERY PROJECT IS A TICKET. SCROLL TO PRINT.', 66, 370);
    c.fillText('JISHAD PUKKUNNUMMAL — FULL-STACK SOFTWARE ENGINEER', 66, 410);
  };
  if (ctx.hasDemo) {
    for (const k of [4, 3]) strip(-k * W, blank)();
    strip(-2 * W, header)();
    const receipt = strip(-W, drawReceipt);
    receipt(ctx.demo, []);
    Promise.all([ctx.want(ctx.demo.demo.record), ctx.want(ctx.demo.demo.history)]).then((imgs) => receipt(ctx.demo, imgs));
  } else {
    strip(-2 * W, blank)();
    strip(-W, header)();
  }
  ctx.projects.forEach((p, i) => {
    const paint = strip(i * W, drawTicket);
    paint(p, numberOf(p), total, null);
    ctx.want(p.screen ?? p.phoneScreen).then((img) => img && paint(p, numberOf(p), total, img));
  });

  const printer = new THREE.Group();
  const shell = box(2.3, 3.7, 2.3, dark('#1f1e1c', 0.55, 0.2), 0.08);
  shell.position.y = 1.85;
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 2.9), new THREE.MeshBasicMaterial({ color: '#050505' }));
  slot.position.set(-1.151, 1.72, 0);
  slot.rotation.y = -Math.PI / 2;
  const lip = box(0.1, 3.0, 0.5, dark('#2b2a27', 0.4, 0.5), 0.02);
  lip.position.set(-1.18, 1.72, 0.32);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.02), glow(AMBER, { transparent: true }));
  led.position.set(0.55, 3.25, 1.16);
  const plate = sign(1.6, 0.34);
  plate.position.set(-0.25, 2.85, 1.16);
  printer.add(shell, slot, lip, led, plate);
  printer.position.x = 1.15;
  ctx.rig.add(printer);

  return {
    names: null,
    namesInScene: true,
    railZ: ROAD_Z,
    railDot: 1.2,
    poses: {
      hero: { dir: [-0.16, 0.12, 0.98], dist: 28, aim: [-4.6, 4.4, 0] },
      demo: { dir: [-0.12, 0.11, 0.99], dist: 25.5, aim: [-3.7, 3.0, 0] },
      close: { dir: [-0.06, 0.1, 0.99], dist: 23, aim: [-3.0, 2.9, 0] },
      ride: { dir: [-0.16, 0.11, 0.98], dist: 26, aim: [-3.7, 3.0, 0] },
      rideB: { dir: [-0.08, 0.12, 0.99], dist: 26, aim: [-4.0, 3.0, 0] },
      outro: { dir: [-0.05, 0.16, 0.985], dist: 26.5, aim: [-5.4, 3.0, 0] },
    },
    showQR: () => false,
    // The slot sits before the receipt in the opening, prints it through the walkthrough, then a ticket per stop.
    rideX: (T, ride) => (T >= 6 ? ride.x : T < 1 ? lerp(-W - 1.7, -W, ease(T)) : T < 2 ? -W * (1 - 0.22 * ease(T - 1)) : -W * (0.78 - 0.195 * (T - 2))),
    update(s) {
      const x = s.ride.x;
      clip.constant = x + ctx.x0;
      ctx.rig.position.z = wave(x);
      ctx.rig.rotation.y = -Math.atan(0.18 * Math.cos(x * 0.36));
      const printing = Math.abs(x - (s.lastX ?? x)) > 0.0005;
      led.material.opacity = printing ? 0.55 + 0.45 * Math.sin(performance.now() / 70) : 1;
      const label = s.what.kind === 'project' ? `PRINTING ${two(numberOf(s.what.project))} / ${two(total)}` : s.inHero ? 'READY' : 'REQUEST LOG';
      plate.userData.draw(label, (c, Wd, Hd) => {
        mono(c, 40);
        c.textBaseline = 'middle';
        c.fillStyle = '#a3a29c';
        c.fillText(label, 12, Hd / 2 + 4);
      });
    },
  };
}

// ---------- 5. Gallery corridor: every project hangs in a row, and the camera walks past ----------
function buildGallery(ctx) {
  const STRIDE = ctx.stride;
  const grand = ctx.projects.some((p) => p.featured);
  const wire = dark('#3a3935', 0.4, 0.6);
  const hang = (device, x, y, scale) => {
    device.group.children[0].castShadow = true;
    device.group.scale.setScalar(scale);
    device.group.position.set(x, y, -0.6);
    ctx.scene.add(device.group);
    const top = y + (device.spec.h * scale) / 2;
    for (const dx of [-0.36, 0.36]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 12, 6), wire);
      w.position.set(x + dx * device.spec.w * scale, top + 6, -0.6);
      ctx.scene.add(w);
    }
    const mirror = new THREE.Mesh(
      new THREE.PlaneGeometry((device.spec.w - 0.12) * scale, (device.spec.h - 0.12) * scale),
      new THREE.MeshBasicMaterial({ map: device.texture, transparent: true, opacity: 0.1, toneMapped: false, depthWrite: false }),
    );
    mirror.scale.y = -1;
    mirror.position.set(x, -y, -0.6);
    mirror.renderOrder = 1;
    mirror.visible = false; // sand does not reflect
    ctx.scene.add(mirror);
    return mirror;
  };
  // Signs that never change still have to be drawn again once the fonts arrive.
  const fixed = [];
  // On each stretch of open road, signs name what is ahead.
  ctx.drives.forEach((after, n) => {
    for (const along of [0.24, 0.62]) {
      const x = STRIDE * (after + 1 + along);
      const z = ROAD_Z - 2.0;
      const post = box(0.1, 2.5, 0.1, dark('#24231f', 0.6, 0.2), 0.02);
      post.position.set(x, 1.25, z - 0.06);
      const plate = box(3.5, 0.8, 0.06, dark('#24231f', 0.6, 0.1), 0.02);
      plate.position.set(x, 2.3, z);
      const text = sign(3.4, 0.7, 260);
      text.position.set(x, 2.3, z + 0.04);
      ctx.scene.add(post, plate, text);
      fixed.push([text, (c, W, H) => {
        c.textBaseline = 'middle';
        mono(c, 76, 500);
        c.fillStyle = AMBER;
        c.fillText('→', 26, H / 2 + 6);
        c.fillStyle = PAPER;
        let size = 76;
        const label = String(ctx.driveTo[n] ?? '').toUpperCase();
        while (size > 34 && c.measureText(label).width > W - 160) mono(c, (size -= 2), 500);
        c.fillText(label, 126, H / 2 + 6);
      }]);
    }
  });
  const panels = ctx.projects.map((p, i) => {
    const x = STRIDE * (i + 1) + 1.3;
    const tall = !p.screen && p.phoneScreen;
    const device = makeDevice(tall ? PHONE : { ...BROWSER, px: p.featured ? [1400, 880] : [1050, 660] }, dark('#151413', 0.5, 0.3), ctx.aniso);
    // A featured project gets a larger screen, and its facts on a column of plates beside it.
    const scale = tall ? 1.12 : p.featured ? 1.5 : 1.15;
    const y = tall ? 3.1 : p.featured ? 3.8 : 2.95;
    const mirror = hang(device, x, y, scale);
    if (tall) ctx.want(p.phoneScreen).then((img) => paintPhone(device, img, p.phoneHasStatusBar));
    else {
      paintBrowser(device, p, null, false);
      ctx.want(p.screen).then((img) => img && paintBrowser(device, p, img, false));
    }
    const strip = sign(5.0, 0.4);
    strip.scale.setScalar(p.featured ? 1.2 : 1);
    strip.position.set(x, y - (device.spec.h * scale) / 2 - (p.featured ? 0.42 : 0.37), -0.58);
    ctx.scene.add(strip);
    if (p.featured) {
      const px = x + (BROWSER.w * scale) / 2 + 1.8;
      const top = y + (BROWSER.h * scale) / 2 - 0.36;
      p.facts.forEach((fact, j) => {
        const plate = box(3.0, 0.62, 0.04, dark('#24231f', 0.6, 0.1), 0.012);
        plate.position.set(px, top - j * 0.86, -0.6);
        const text = sign(2.9, 0.54, 280);
        text.position.set(px, top - j * 0.86, -0.575);
        ctx.scene.add(plate, text);
        fixed.push([text, (c, W, H) => {
          c.textBaseline = 'middle';
          mono(c, 46);
          c.fillStyle = AMBER;
          c.fillText(`(${two(j + 1)})`, 16, H / 2 + 4);
          c.fillStyle = PAPER;
          c.fillText(fact.toUpperCase(), 16 + c.measureText('(00) ').width, H / 2 + 4);
        }]);
      });
      for (const dx of [-1.35, 1.35]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 12 + p.facts.length, 6), wire);
        w.position.set(px + dx, top + 6 - p.facts.length * 0.43 + 0.3, -0.62);
        ctx.scene.add(w);
      }
    }
    return { p, x, device, mirror, strip };
  });
  // In a gallery that also tells the request, the first room is a phone and three cards, lit one by one.
  const spots = { mobile: -3.6, api: -1.0, data: 1.2, release: 3.4 };
  let room = null;
  if (ctx.hasRoom) {
    const phone = makeDevice(PHONE, dark('#141413', 0.36, 0.6), ctx.aniso);
    const mirror = hang(phone, spots.mobile, 3.0, 1.05);
    const cards = ['api', 'data', 'release'].map((k) => {
      const g = new THREE.Group();
      const w = 1.9;
      const h = 3.1;
      const glass = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(w, h, 0.12), 12), new THREE.MeshPhysicalMaterial({ color: '#1c1b19', roughness: 0.2, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
      const drawing = sign(w, h, 220);
      drawing.position.z = 0.004;
      g.add(glass, drawing);
      g.position.set(spots[k], 3.0, -0.6);
      ctx.scene.add(g);
      for (const dx of [-0.6, 0.6]) {
        const wr = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 12, 6), wire);
        wr.position.set(spots[k] + dx, 3.0 + h / 2 + 6, -0.6);
        ctx.scene.add(wr);
      }
      return { key: k, glass, drawing };
    });
    room = { phone, mirror, cards };
  }
  const lamp = new THREE.PointLight('#f1ead8', 8, 9, 1.6);
  ctx.scene.add(lamp);
  const railZ = ROAD_Z;
  const floorAt = (x) => V(x, 0.03, railZ);

  return {
    names: grand ? { offset: -7.4, width: 5.2, z: 0.6, clear: 0.6 } : { offset: -5.7, width: 4.4, z: 0.6, clear: 0.6 },
    railZ,
    railDot: grand ? 4.7 : 4.9,
    railStart: spots.mobile,
    path: room ? { parent: ctx.scene, points: [floorAt(spots.mobile), floorAt(spots.api), floorAt(spots.data), floorAt(spots.release)], at: { api: 1, data: 2 }, flat: true } : null,
    poses: {
      hero: { dir: [-0.3, 0.12, 0.95], dist: 26.5, aim: [-0.2, 4.4, 0] },
      demo: { dir: [-0.2, 0.1, 0.97], dist: 21.5, aim: [-1.9, 2.35, 0] },
      close: { dir: [-0.12, 0.1, 0.99], dist: 19, aim: [-1.6, 2.4, 0] },
      ...(grand
        ? {
            ride: { dir: [-0.3, 0.1, 0.95], dist: 27, aim: [0.7, 3.2, 0] },
            rideB: { dir: [-0.22, 0.11, 0.97], dist: 27, aim: [0.65, 3.2, 0] },
            // On the open road between two rooms: low and close, with the vehicle just right of centre.
            drive: { dir: [-0.2, 0.085, 0.975], dist: 15.5, aim: [5.6, 1.2, ROAD_Z] },
            outro: { dir: [-0.3, 0.12, 0.95], dist: 27, aim: [0.7, 3.2, 0] },
          }
        : {
            ride: { dir: [-0.34, 0.1, 0.93], dist: 21, aim: [1.0, 2.25, 0] },
            rideB: { dir: [-0.24, 0.11, 0.96], dist: 21.5, aim: [0.9, 2.25, 0] },
            outro: { dir: [-0.3, 0.12, 0.95], dist: 21.5, aim: [1.0, 2.3, 0] },
          }),
    },
    showQR: () => false,
    update(s) {
      const x = s.ride.x;
      for (const [text, draw] of fixed) text.userData.draw('fixed', draw);
      for (const panel of panels) {
        const near = 1 - ease(span(0.22, 0.8, Math.abs(x + 1.3 - panel.x) / STRIDE));
        const b = lerp(0.26, 1, near);
        panel.device.group.children[1].material.color.setScalar(b);
        panel.mirror.material.opacity = 0.04 + near * 0.1;
        const here = near > 0.55;
        panel.strip.material.color.set(s.light === 'morning' ? '#7a4d12' : '#ffffff');
        panel.strip.userData.draw(`${here}`, (c, W, H) => {
          c.textBaseline = 'middle';
          mono(c, 46);
          let lx = 8;
          for (const k of ORDER) {
            const t = ctx.layerNames[k].toUpperCase();
            const on = panel.p.layers.includes(k);
            c.fillStyle = on ? (here ? AMBER : '#8a6a1c') : '#6b6a65';
            c.fillText(t, lx, H / 2 + 4);
            if (!on) c.fillRect(lx, H / 2 + 2, c.measureText(t).width, 3);
            lx += c.measureText(t).width + 36;
          }
        });
      }
      lamp.position.set(x + 1.3, 1.7, 1.5);
      lamp.color.copy(s.tint);
      if (!room) return;
      // The request's own room.
      const inRoom = s.ride.station === 0;
      const onPhone = s.inHero || s.lit.has('mobile');
      room.phone.group.children[1].material.color.setScalar(inRoom ? (onPhone ? 1 : 0.5) : 0.26);
      room.mirror.material.opacity = inRoom ? 0.12 : 0.04;
      ctx.syncDemoPhone(s, room.phone);
      for (const card of room.cards) {
        const on = (s.inHero || s.lit.has(card.key)) && inRoom;
        card.glass.material.color.set(on ? '#3a3020' : '#1c1b19');
        card.drawing.userData.draw(`${on}`, (c, W, H) => {
          c.strokeStyle = on ? AMBER : '#6b6a65';
          c.lineWidth = 4;
          c.beginPath();
          c.roundRect(3, 3, W - 6, H - 6, 22);
          c.stroke();
          c.save();
          c.scale(W / 430, W / 430);
          c.translate(0, -40);
          c.lineWidth = 6;
          c.lineCap = 'round';
          ART[card.key](c);
          c.restore();
          mono(c, 26);
          c.textBaseline = 'alphabetic';
          c.fillStyle = on ? AMBER : DIM;
          c.fillText(`(${two(ORDER.indexOf(card.key) + 1)})`, 30, H - 86);
          c.fillStyle = on ? PAPER : DIM;
          c.fillText(ctx.layerNames[card.key].toUpperCase(), 30, H - 52);
          if (on && ctx.demo.stack?.[card.key]) {
            mono(c, 17);
            c.fillStyle = '#a3a29c';
            c.fillText(ctx.demo.stack[card.key].toUpperCase().slice(0, 24), 30, H - 26);
          }
        });
      }
    },
  };
}

const BUILD = { devices: buildDevices, ball: buildBall, printer: buildPrinter, phone: buildPhone, gallery: buildGallery };

// How much floor an act needs, measured from its own origin.
function extentOf(spec) {
  const n = spec.projects.length;
  const opens = spec.hero || spec.demo; // it shows something at its origin, before its first project
  switch (spec.kind) {
    case 'gallery': {
      // A gallery with a drive in it leaves a long stretch of open road between its rooms.
      const stride = spec.drives?.length ? 84 : spec.projects.some((p) => p.featured) ? 19 : 10.5;
      const onward = spec.drives?.includes(n - 1) ? 0.5 : 0;
      return { stride, lo: opens ? -7 : stride - 6, hi: (n + onward) * stride + 9 };
    }
    case 'ball':
      return { stride: 22, lo: opens ? -26 : 7, hi: n * 22 + 18 };
    case 'printer':
      return { stride: 6.2, lo: opens ? -25.8 : -13.4, hi: n * 6.2 + 4 };
    default:
      return { stride: 15, lo: opens ? -10 : 5, hi: n * 15 + 9 };
  }
}

// =====================================================================================
// An act: one centrepiece and the projects it shows, on its own stretch of floor.
// Inside an act time runs the same way whatever surrounds it: 0 is the opening, 1 to 6
// the request walkthrough, 7 onwards one per project, then the close. An act is only
// ever shown the part of that it was given.
// =====================================================================================
function makeAct(W, spec, x0) {
  const { kind, projects, ext } = spec;
  const STRIDE = ext.stride;
  const stops = projects.length;
  const firstStop = 7;
  const outroAt = firstStop + stops;
  const firstT = spec.hero ? 0 : spec.demo ? 1 : firstStop;
  const lastT = spec.outro ? outroAt : stops ? outroAt - 1 : spec.demo ? 6 : 0;
  const { want, hero, demo, view } = W;

  const group = new THREE.Group();
  group.position.x = x0;
  W.scene.add(group);
  group.updateMatrixWorld(true);
  const rig = new THREE.Group();
  group.add(rig);
  const live = { screens: '', demoScreen: '', qr: null, lastX: 0 };
  let paintToken = 0;
  const ctx = {
    scene: group,
    world: W.scene,
    rig,
    projects,
    all: W.all,
    demo,
    hero,
    layerNames: W.layerNames,
    want,
    aniso: W.aniso,
    x0,
    lo: ext.lo,
    hi: ext.hi,
    stride: STRIDE,
    hasRoom: !!(spec.hero || spec.demo),
    drives: spec.drives ?? [],
    driveTo: spec.driveTo ?? [],
    hasDemo: !!spec.demo,
    // Paints a phone and a browser with whatever the current moment calls for, once per change.
    syncScreens(s, phone, browser) {
      const what = s.what;
      const keyNow = live.qr ? `qr:${live.qr.caption}` : what.kind === 'project' ? what.project.id : `${what.kind}:${what.history ?? ''}`;
      if (keyNow === live.screens) return;
      live.screens = keyNow;
      const token = ++paintToken;
      (async () => {
        if (live.qr) paintQR(phone, live.qr.modules, live.qr.caption);
        else if (what.kind === 'hero') {
          const [a, b] = await Promise.all([want(hero.phone.phoneScreen), want(hero.browser.screen)]);
          if (token !== paintToken) return;
          paintPhone(phone, a, hero.phone.phoneHasStatusBar);
          paintBrowser(browser, hero.browser, b);
        } else if (what.kind === 'demo') {
          const img = await want(what.history ? demo.demo.history : demo.demo.record);
          if (token !== paintToken) return;
          paintPhone(phone, img, false);
        } else {
          const p = what.project;
          const [a, b] = await Promise.all([want(p.phoneScreen), want(p.screen)]);
          if (token !== paintToken) return;
          paintPhone(phone, a, p.phoneHasStatusBar);
          paintBrowser(browser, p, b);
        }
      })();
    },
    // The gallery's first room keeps one phone for the request, whatever project is in view.
    syncDemoPhone(s, phone) {
      const k = s.T >= 4.55 ? 'history' : 'record';
      if (k === live.demoScreen) return;
      live.demoScreen = k;
      want(demo.demo[k]).then((img) => paintPhone(phone, img, false));
    },
  };
  const R = BUILD[kind](ctx);

  // ---------- Timeline ----------
  const P = R.poses;
  const KEYS = [
    [0, P.hero],
    [1, P.demo],
    [2, P.demo],
    [3, P.close],
    [4, P.close],
    [5, P.demo],
    [firstStop - 1, P.demo],
    ...projects.flatMap((_, i) => {
      const stop = [firstStop + i, i % 2 ? P.rideB : P.ride];
      // A drive is a stretch of open road after a project, where the camera moves in close on the vehicle.
      // It reaches that view soon after setting off and keeps it until the next room is near.
      if (!spec.drives?.includes(i) || !P.drive) return [stop];
      const mid = firstStop + i + 0.5;
      return [stop, [mid - 0.17, P.drive], [i === stops - 1 ? mid : mid + 0.17, P.drive]];
    }),
    [outroAt, P.outro],
  ];
  const pose = { dir: V(0, 0, 1), aim: V(0, 0, 0), dist: 20 };
  const va = V(0, 0, 0);
  const vb = V(0, 0, 0);
  function poseAt(T) {
    let i = 0;
    while (i < KEYS.length - 2 && T > KEYS[i + 1][0]) i++;
    const [t0, a] = KEYS[i];
    const [t1, b] = KEYS[i + 1];
    const k = ease(span(t0, t1, T));
    pose.dir.copy(va.set(...a.dir)).lerp(vb.set(...b.dir), k).normalize();
    pose.aim.copy(va.set(...a.aim)).lerp(vb.set(...b.aim), k);
    pose.dist = a.dist + (b.dist - a.dist) * k;
  }
  // The ride: hold at a project, then travel to the next. Returns how far along, and which project is "on".
  function rideAt(T) {
    const g = T - (firstStop - 1) - 0.2;
    if (g <= 0 || !stops) return { x: 0, station: 0, p: 0 };
    // A drive after the last project is one more leg of road, of which only the first half is ever travelled.
    const leg = Math.min(Math.floor(g), stops - 1 + (spec.drives?.includes(stops - 1) ? 1 : 0));
    const p = clamp((g - leg) / 0.6, 0, 1);
    return { x: STRIDE * (leg + ease(p)), station: Math.min(p < 0.5 ? leg : leg + 1, stops), p };
  }
  const xAt = (T) => {
    const r = rideAt(T);
    return R.rideX ? R.rideX(T, r) : r.x;
  };

  // ---------- Rail and project names ----------
  const hasRail = R.railZ != null;
  const railDot = R.railDot ?? (R.path ? R.path.points[R.path.points.length - 1].x : 0);
  const names = R.names
    ? projects.map((p, i) => {
        const name = makeName(p.mark ?? p.name, R.names.width);
        name.id = p.id;
        name.below.visible = false; // sand does not reflect
        name.station = STRIDE * (i + 1);
        name.group.position.set(name.station + R.names.offset, 0, R.names.z);
        group.add(name.group);
        return name;
      })
    : [];

  // The request's path through the centrepiece, and the trail it leaves.
  let path = null;
  let trail = null;
  let AT = null;
  if (R.path) {
    path = new THREE.CurvePath();
    const pts = R.path.points;
    for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    const lengths = path.getCurveLengths();
    const total = lengths[lengths.length - 1];
    AT = { phone: 0, api: lengths[R.path.at.api - 1] / total, data: lengths[R.path.at.data - 1] / total, end: 1 };
    const geo = new THREE.TubeGeometry(path, 220, 0.024, 8, false);
    trail = new THREE.Mesh(geo, glow());
    trail.userData.count = geo.index.count;
    geo.setDrawRange(0, 0);
    R.path.parent.add(trail);
  }
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), glow('#fff3cf'));
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: W.haloMap, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }),
  );
  const signalLight = new THREE.PointLight(AMBER, 0, 3.4, 1.4);
  const signal = new THREE.Group();
  signal.add(dot, halo, signalLight);
  signal.visible = false;
  group.add(signal);

  // The signal's place on its path while the walkthrough is scrubbed.
  const SIGNAL = AT
    ? [
        [2, AT.phone],
        [3, AT.api],
        [4, AT.data],
        [5, AT.phone],
        [6, AT.end],
      ]
    : [];
  function signalAt(T) {
    if (!AT || T <= 2) return 0;
    for (let i = 0; i < SIGNAL.length - 1; i++) {
      const [t0, a] = SIGNAL[i];
      const [t1, b] = SIGNAL[i + 1];
      if (T <= t1) return a + (b - a) * ease(span(t0, t1, T));
    }
    return 1;
  }
  const reachAt = (T) => (T <= 4 ? signalAt(T) : T <= 5 ? AT.data : Math.max(AT.data, signalAt(T)));

  // ---------- Frame ----------
  const tmp = V(0, 0, 0);
  const camDir = V(0, 0, 0);
  const camLocal = V(0, 4, 20);
  const warmWhite = new THREE.Color('#ffe9cf');
  const out = { cam: V(0, 0, 0), aim: V(0, 0, 0), focus: 0 };

  // Moves everything in the act to where it belongs at time `T`, and says where the camera should stand.
  function frame(T, dt, opts = {}) {
    const still = W.still;
    const ride = rideAt(T);
    if (R.rideX) ride.x = R.rideX(T, ride);
    const travel = ride.p > 0 && ride.p < 1 ? Math.sin(Math.PI * ride.p) : 0;
    const inHero = T < 0.5;
    const closing = T > outroAt - 0.45;
    const project = ride.station > 0 ? projects[ride.station - 1] : null;
    const rate = still ? 60 : 1;

    // What is lit, and with which tools named.
    const lit = new Set();
    let tools = {};
    if (inHero || closing) for (const k of ORDER) lit.add(k);
    else if (project) {
      for (const k of project.layers) lit.add(k);
      tools = project.stack ?? {};
    } else {
      tools = demo.stack ?? {};
      if (T >= 1.5) lit.add('mobile');
      if (T >= 2.55) lit.add('api');
      if (T >= 3.55) lit.add('data');
      if (T >= 5.5) lit.add('release');
    }
    const what = inHero ? { kind: 'hero' } : project ? { kind: 'project', project } : { kind: 'demo', history: T >= 4.55 };
    const s = {
      T,
      dt,
      rate,
      still,
      ride,
      travel,
      inHero,
      closing,
      lit,
      tools,
      what,
      camera: { position: camLocal },
      view,
      qr: live.qr,
      lastX: live.lastX,
      light: W.light,
      arrive: opts.arrive,
      leave: opts.leave,
      spin: ride.p > 0 && ride.p < 1 ? Math.PI * 2 * ease(ride.p) : 0,
      showPhone: !!live.qr || what.kind !== 'project' || project.device !== 'browser',
      showBrowser: what.kind === 'hero' || (what.kind === 'project' && project.device !== 'phone'),
      tint: what.kind === 'project' ? oklch(0.82, 0.1, project.hue) : warmWhite,
    };
    rig.position.x = ride.x;

    // The signal: scrubbed along its path during the walkthrough, then running the floor rail.
    let shown = false;
    let onRoad = false;
    const custom = R.signal?.(s);
    if (custom) {
      signal.position.copy(custom);
      shown = true;
    } else if (path && T > 1.55 && T <= 6.02 && !project) {
      path.getPointAt(clamp(signalAt(T), 0, 1), tmp);
      group.worldToLocal(R.path.parent.localToWorld(tmp));
      signal.position.copy(tmp);
      shown = true;
    } else if (hasRail && T > (path ? 6 : 0.6) && !closing) {
      // On the road the vehicle carries the request, so the light itself is not drawn.
      signal.position.set(ride.x + railDot, 0.05, R.railZ);
      shown = true;
      onRoad = true;
    }
    signal.visible = shown && !onRoad && opts.signal !== false;
    s.dotX = shown ? signal.position.x : null;
    if (trail) {
      trail.visible = T > 1.55 && !project && T < firstStop - 0.7;
      trail.geometry.setDrawRange(0, Math.floor((trail.userData.count * reachAt(T)) / 6) * 6);
    }
    if (shown) {
      const beat = 1 + Math.sin(performance.now() / 260) * 0.12;
      const fade = path ? span(1.55, 2, T) : 1;
      const busy = travel > 0.05 || (T > 2.05 && T < 5.95 && Math.abs(T - Math.round(T)) > 0.06);
      halo.scale.setScalar((busy ? 0.82 : 0.6) * beat * fade);
      dot.scale.setScalar(Math.max(fade, 0.001));
      signalLight.intensity = (busy ? 3 : 1.5) * fade;
    }
    R.update(s);
    live.lastX = ride.x;

    // Project names fade in as the centrepiece nears their station. Phones are too narrow for them.
    for (const n of names) {
      const near = 1 - span(STRIDE * 0.5, STRIDE * 0.92, Math.abs(ride.x - n.station));
      const o = view.wide && !W.hidden.has(n.id) && T > firstStop - 0.75 && !closing ? near : 0;
      n.material.opacity = o;
      n.material.color.set(W.light === 'morning' ? '#16130f' : '#ffffff');
      n.mirror.opacity = o * 0.1;
      n.group.visible = o > 0.01;
    }

    // Where the camera stands. While the centrepiece moves, it hangs back and then catches up.
    poseAt(T);
    const far = clamp(1.32 / W.camera.aspect, 1, 2.5);
    camDir.copy(pose.dir).multiplyScalar(pose.dist * far + travel * 1.6);
    tmp.set(ride.x - travel * 1.9 + pose.aim.x, pose.aim.y, pose.aim.z);
    camLocal.copy(tmp).add(camDir);
    out.cam.copy(camLocal);
    out.cam.x += x0;
    out.aim.copy(tmp);
    out.aim.x += x0;
    out.focus = x0 + ride.x + pose.aim.x * 0.5;
    return out;
  }

  return {
    kind,
    spec,
    group,
    R,
    live,
    x0,
    ext,
    frame,
    names,
    // Where the request is on the floor at time `T`, in the world. The bridges between acts meet here.
    anchor(T) {
      const a = R.anchor?.(T) ?? V(xAt(T) + railDot, 0.03, R.railZ ?? 2);
      a.x += x0;
      return a;
    },
    nameMode: R.names ? 'floor' : R.namesInScene ? 'own' : 'none',
    // How far down the screen the text beside a floor name may run before it would meet the name.
    nameClear: R.names?.clear ?? 0.6,
  };
}

// =====================================================================================
// The world: one landscape, one road, one camera and one sun, with the acts laid out along the road.
// =====================================================================================
const GAP = 14;

// Which vehicle is on the road between two beats, and how far a change from one to the other has gone.
// A beat whose `ride` is a pair is a change in itself. Most of it happens on the way in, so that at the beat
// the new vehicle has just taken over and is coming down from its hop.
function changeBetween(a, b, k) {
  if (Array.isArray(b.ride)) return { from: b.ride[0], to: b.ride[1], mix: 0.68 * span(0.72, 1, k) };
  if (Array.isArray(a.ride)) return { from: a.ride[0], to: a.ride[1], mix: 0.68 + 0.32 * span(0, 0.16, k) };
  return { from: a.ride, to: b.ride, mix: a.ride === b.ride ? 0 : span(0.35, 0.65, k) };
}

export function createScene(canvas, { acts: specs, beats, layerNames, projects: all, demo, hero, scenery = 'desert' }) {
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 900);
  const view = { w: 1, h: 1, wide: true };
  const stage = createStage(canvas, {
    onResize(w, h) {
      view.w = w;
      view.h = h;
      view.wide = w / h > 1.05;
      camera.aspect = w / h;
      // Wide screens keep the left for text; tall screens keep the lower half for it.
      if (view.wide) camera.setViewOffset(w, h, -w * 0.07, -h * 0.02, w, h);
      else camera.setViewOffset(w, h, 0, h * 0.17, w, h);
      camera.updateProjectionMatrix();
    },
  });
  if (!stage) return null;
  const { renderer } = stage;
  const still = prefersReducedMotion();
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#8894bd', '#3a2a20', 0.62);
  // The sun sits low behind the scene, so everything throws a long shadow towards the road.
  const sun = new THREE.DirectionalLight('#ffb27a', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 18, bottom: -18, near: 1, far: 90 });
  const fill = new THREE.DirectionalLight('#c3cdee', 0.55);
  scene.add(hemi, sun, sun.target, fill, fill.target);

  const images = new Map();
  const want = (src) => {
    if (!src) return Promise.resolve(null);
    if (!images.has(src)) images.set(src, loadImage(src));
    return images.get(src);
  };
  const live = { T: 0, target: 0, ptrX: 0, ptrY: 0 };
  let onDrawn = null;
  const haloMap = gradientTexture([[0, 'rgba(255,236,170,0.95)'], [0.25, 'rgba(255,186,25,0.5)'], [1, 'rgba(255,186,25,0)']]);
  const W = { scene, camera, view, want, hero, demo, layerNames, all, still, haloMap, aniso: renderer.capabilities.getMaxAnisotropy(), hidden: new Set() };

  // Lay the acts out left to right, each on its own stretch of floor.
  let cursor = 0;
  const acts = specs.map((spec, i) => {
    const ext = extentOf(spec);
    const x0 = cursor - ext.lo;
    cursor = x0 + ext.hi + GAP;
    return makeAct(W, { ...spec, ext, first: i === 0, last: i === specs.length - 1 }, x0);
  });
  const worldLo = acts[0].x0 + acts[0].ext.lo;
  const worldHi = cursor - GAP;

  const env = buildEnvironment(scene, worldLo, worldHi, scenery);
  const vehicle = makeVehicle(haloMap);
  scene.add(vehicle.root);
  const routeStart = acts[0].anchor(beats[0].vt).x;

  // ---------- Time of day ----------
  // `name` is morning, dusk or night. The landscape repaints itself, and the sun and sky light follow.
  const sunAt = V(-17, 11, -19);
  function setLight(name) {
    const look = env.setHour(name);
    W.light = name;
    sun.color.set(look.sun);
    sun.intensity = look.sunPower;
    sunAt.set(...look.sunAt);
    hemi.color.set(look.above);
    hemi.groundColor.set(look.below);
    hemi.intensity = look.skyPower;
    fill.intensity = look.fill;
  }
  setLight('dusk');

  // ---------- Frame ----------
  const cam = V(0, 0, 0);
  const aim = V(0, 0, 0);
  const at = V(0, 0, 0);
  const side = V(0, 0, 0);
  let slow = 0;
  let drawn = 0;
  let quality = 0;
  const caps = [2, 1.5, 1.1];
  const last = beats.length - 1;

  function frame(dt) {
    live.T = still ? live.target : damp(live.T, live.target, 7, dt);
    const T = clamp(live.T, 0, last);
    const i = Math.min(Math.floor(T), last - 1);
    const k = T - i;
    const a = beats[i];
    const b = beats[i + 1];
    let focus;
    // The request on the road: where it is, which vehicle carries it, and how far a change of vehicle has gone.
    const coasterA = a.ride === 'coaster';
    const coasterB = b.ride === 'coaster';
    let { from, to, mix } = changeBetween(a, b, k);
    let size = 1;
    let train = null;
    if (a.act === b.act) {
      // Inside one act: its own time runs with the scroll.
      const act = acts[a.act];
      const vt = lerp(a.vt, b.vt, k);
      const o = act.frame(vt, dt);
      cam.copy(o.cam);
      aim.copy(o.aim);
      focus = o.focus;
      at.copy(act.anchor(vt));
      if (coasterA || coasterB) {
        size = 0;
        train = act;
      }
    } else {
      // Between two acts: each holds still, and the camera crosses the desert from one to the other.
      const A = acts[a.act];
      const B = acts[b.act];
      const oa = A.frame(a.vt, dt, { leave: coasterA ? k : undefined });
      const ob = B.frame(b.vt, dt, { arrive: coasterB ? k : undefined });
      const e = ease(k);
      const hop = Math.sin(Math.PI * k);
      cam.lerpVectors(oa.cam, ob.cam, e);
      cam.y += hop * 1.4;
      cam.z += hop * 4.5;
      aim.lerpVectors(oa.aim, ob.aim, e);
      focus = lerp(oa.focus, ob.focus, e);
      if (coasterB && !coasterA) {
        // The road vehicle drives to the start of the track and hands over to the train.
        at.copy(A.anchor(a.vt)).lerp(side.set(B.x0 + B.ext.lo + 1.6, 0, ROAD_Z), ease(span(0, 0.5, k)));
        size = 1 - span(0.42, 0.54, k);
        to = from;
        if (k >= 0.5) train = B;
      } else if (coasterA && !coasterB) {
        // The train runs to the end of the track, and the road vehicle takes over from there.
        at.copy(side.set(A.x0 + A.ext.hi - 1.6, 0, ROAD_Z)).lerp(B.anchor(b.vt), ease(span(0.5, 1, k)));
        size = span(0.46, 0.58, k);
        from = to;
        if (k < 0.5) train = A;
      } else if (coasterA) {
        size = 0;
        train = B;
        at.copy(B.anchor(b.vt));
      } else {
        at.copy(A.anchor(a.vt)).lerp(B.anchor(b.vt), e);
      }
    }
    vehicle.set(at, from, to, mix, size);
    env.setRoute(routeStart, train ? train.x0 + train.R.carX() : at.x);
    env.follow(cam.x);
    // Acts far from the camera are not drawn.
    for (const act of acts) act.group.visible = cam.x > act.x0 + act.ext.lo - 70 && cam.x < act.x0 + act.ext.hi + 70;

    camera.position.copy(cam);
    if (!still) {
      camera.position.x += live.ptrX * 0.7;
      camera.position.y += live.ptrY * 0.35;
    }
    camera.lookAt(aim);
    sun.position.set(focus + sunAt.x, sunAt.y, sunAt.z);
    sun.target.position.set(focus, 0, 2);
    fill.position.set(focus + 6, 8, 22);
    fill.target.position.set(focus, 2, 0);
    renderer.render(scene, camera);
    if ((drawn += 1) === 3) onDrawn?.();

    // Ease off the resolution, then the shadows, if frames run slow.
    slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 80 && quality < caps.length - 1) {
      quality += 1;
      slow = 0;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, caps[quality]));
      stage.size.width = 0;
      stage.fit();
      if (quality === caps.length - 1) sun.castShadow = false;
    }
  }

  // The frame loop. It sleeps while the tab is hidden and stops for good when the scene is swapped out.
  const off = new AbortController();
  let alive = true;
  let raf = 0;
  let then = performance.now();
  const tick = (now) => {
    raf = 0;
    if (!alive) return;
    const dt = Math.min(Math.max((now - then) / 1000, 0), 0.05);
    then = now;
    frame(dt);
    schedule();
  };
  const schedule = () => {
    if (!raf && alive && !document.hidden) {
      then = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  document.addEventListener('visibilitychange', schedule, { signal: off.signal });
  schedule();

  if (!still) {
    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        live.ptrX = (e.clientX / innerWidth - 0.5) * 2;
        live.ptrY = (e.clientY / innerHeight - 0.5) * -2;
      },
      { passive: true, signal: off.signal },
    );
  }
  // Labels and names are drawn with web fonts, so they are redrawn once those arrive.
  const redraw = () => {
    if (!alive) return;
    scene.traverse((o) => o.userData.reset?.());
    for (const act of acts) {
      for (const n of act.names) drawName(n);
      act.live.screens = '';
      act.live.demoScreen = '';
    }
  };
  Promise.all([document.fonts.load(`400 50px ${MONO}`), document.fonts.load(`500 300px ${DISPLAY}`)]).then(redraw, redraw);
  document.fonts?.ready.then(redraw);

  const actOf = (id) => acts.find((act) => act.spec.projects.some((p) => p.id === id));
  return {
    // How far the page has scrolled, counted in panels.
    setProgress(T) {
      live.target = T;
    },
    // Shows a QR code on the phone of the act in view. Returns false if that act has no phone to show it on.
    showQR(qr) {
      for (const act of acts) {
        if (act.live.qr) act.live.screens = '';
        act.live.qr = null;
      }
      if (!qr) return true;
      const act = acts[beats[Math.round(clamp(live.target, 0, last))].act];
      if (!act.R.showQR()) return false;
      act.live.qr = qr;
      act.live.screens = '';
      return true;
    },
    setLight,
    onDrawn(fn) {
      onDrawn = fn;
    },
    // How a project's name is shown in 3D: standing on the floor, carried by the centrepiece itself, or not at all.
    nameMode: (id) => actOf(id)?.nameMode ?? 'none',
    nameClear: (id) => actOf(id)?.nameClear ?? 0.6,
    // Projects whose text runs too long for the name to stand beside it: the page shows the name instead.
    hideNames(ids) {
      W.hidden = new Set(ids);
    },
    // Jumps straight to a scroll position, without easing towards it.
    jump(T) {
      live.target = live.T = T;
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      off.abort();
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) {
          if (!m) continue;
          m.map?.dispose();
          m.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
