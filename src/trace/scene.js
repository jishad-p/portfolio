// The stage: a stack of the five layers of a product, with a phone and a browser standing on it.
// Layers light up to show what was built, and a yellow signal carries one request through them.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createStage, runLoop, damp, clamp, oklch, prefersReducedMotion } from '../shared/stage.js';
import { PHONE, BROWSER, makeDevice, loadImage, cover } from '../mockups/devices.js';

const MARKER = new THREE.Color('#eae23a');
const CLAY = new THREE.Color('#dfe3ea');
const DIM = new THREE.Color('#1e2748');
const FACE = '"Anek Latin Variable", "Arial Narrow", system-ui, sans-serif';

const TIER_H = 0.5;
const TIER_D = 2.3;
const GAP_SHUT = 0.05;
const GAP_OPEN = 0.34;
const FRONT = TIER_D / 2;
// The top tier is split in two: the website's half and the mobile app's half.
const TIERS = [
  { key: 'web', row: 0, w: 4.4, x: -1.375 },
  { key: 'mobile', row: 0, w: 2.3, x: 2.175 },
  { key: 'api', row: 1, w: 6.9, x: -0.125 },
  { key: 'data', row: 2, w: 6.9, x: -0.125 },
  { key: 'release', row: 3, w: 6.9, x: -0.125 },
];
const PHONE_SCALE = 0.78;
const rowY = (row, gap) => -TIER_H / 2 - row * (TIER_H + gap);
// The right-hand end of the stack is a dark rail: the track the request runs down.
const RAIL_W = 0.6;
const RAIL_X = 3.325 - 0.05 - (RAIL_W - 0.05) / 2;
// Where the camera stands for each kind of view: a direction, a distance and a point to look at.
const POSE = {
  hero: { dir: [-0.34, 0.2, 0.92], dist: 19.8, aim: [-0.1, 0.42, 0] },
  outro: { dir: [0, 0.34, 0.94], dist: 19.6, aim: [-0.1, 0.35, 0] },
  project: { dir: [-0.3, 0.15, 0.94], dist: 21.2, aim: [-0.1, 0.0, 0] },
  phone: { dir: [-0.12, 0.14, 0.98], dist: 21.2, aim: [-0.1, 0.0, 0] },
  demo: { dir: [0.24, 0.1, 0.965], dist: 20, aim: [-0.25, 0.0, 0] },
};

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

function setType(c, weight, size, wide) {
  c.font = `${weight} ${size}px ${FACE}`;
  if ('fontStretch' in c) c.fontStretch = wide ? 'expanded' : 'normal';
  if ('letterSpacing' in c) c.letterSpacing = wide ? `${-size * 0.015}px` : '0px';
}

// ---------- Tiers ----------
function makeTier(spec, name) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: DIM.clone(), roughness: 0.74, metalness: 0, emissive: MARKER.clone(), emissiveIntensity: 0 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(spec.w, TIER_H, TIER_D, 4, 0.07), material);
  body.castShadow = body.receiveShadow = true;

  const rail = spec.key === 'web' ? 0 : RAIL_W;
  const labelW = spec.w - 0.1 - rail;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(labelW * 300);
  canvas.height = Math.round((TIER_H - 0.1) * 300);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(labelW, TIER_H - 0.1),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }),
  );
  label.position.set(-rail / 2, 0, FRONT + 0.004);
  group.add(body, label);
  if (rail) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(RAIL_W - 0.05, TIER_H - 0.1), new THREE.MeshBasicMaterial({ color: '#10172a', toneMapped: false }));
    strip.position.set(spec.w / 2 - 0.05 - (RAIL_W - 0.05) / 2, 0, FRONT + 0.004);
    group.add(strip);
  }
  group.position.x = spec.x;

  const tier = { ...spec, name, group, material, canvas, texture, lit: false, tool: '', heat: 0, drawn: '' };
  return tier;
}

function paintTier(tier) {
  const key = `${tier.lit}|${tier.tool}`;
  if (tier.drawn === key) return;
  tier.drawn = key;
  const c = tier.canvas.getContext('2d');
  const { width: W, height: H } = tier.canvas;
  c.clearRect(0, 0, W, H);
  c.textBaseline = 'middle';
  if (tier.lit) {
    c.fillStyle = '#eae23a';
    c.beginPath();
    c.roundRect(0, 0, W, H, 16);
    c.fill();
  }
  const pad = 34;
  c.fillStyle = tier.lit ? '#131a2b' : 'rgba(170, 180, 200, 0.5)';
  setType(c, 700, 70, true);
  c.textAlign = 'left';
  c.fillText(tier.name, pad, H / 2 + 4);
  const used = c.measureText(tier.name).width + pad * 2;
  if (tier.lit && tier.tool) {
    setType(c, 500, 52, false);
    if (used + c.measureText(tier.tool).width + pad < W) {
      c.textAlign = 'right';
      c.fillText(tier.tool, W - pad, H / 2 + 4);
    }
  }
  tier.texture.needsUpdate = true;
}

// ---------- Screens ----------
function paintBrowser(device, item, image) {
  const c = device.canvas.getContext('2d');
  const { width: W, height: H } = device.canvas;
  const bar = 76;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  c.fillStyle = '#f1f2f5';
  c.fillRect(0, 0, W, bar);
  c.fillStyle = '#c6c9d0';
  for (const x of [42, 76, 110]) {
    c.beginPath();
    c.arc(x, bar / 2, 9, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(172, 17, 720, 42, 21);
  c.fill();
  setType(c, 500, 23, false);
  c.fillStyle = '#3c4048';
  const address = item.links?.find((l) => l.type === 'site')?.label ?? 'Private platform';
  c.fillText(address, 198, 46);
  if (image) {
    cover(c, image, 0, bar, W, H - bar);
  } else {
    // No public screenshot: a plain card that says what the product is.
    c.fillStyle = '#131a2b';
    c.fillRect(0, bar, W, H - bar);
    c.fillStyle = '#eae23a';
    setType(c, 800, 150, true);
    c.fillText(item.name, 84, bar + 300);
    c.fillStyle = '#f3f5f8';
    setType(c, 500, 44, false);
    c.fillText(item.kind, 88, bar + 390);
    c.fillStyle = 'rgba(243, 245, 248, 0.6)';
    setType(c, 500, 34, false);
    c.fillText('Internal platform. Screens are not public.', 88, H - 90);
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
  if (!image) {
    c.fillStyle = '#131a2b';
    c.fillRect(0, 0, W, H);
  } else if (ownStatusBar) {
    cover(c, image, 0, 0, W, H);
  } else {
    // A strip in the screen's own top colour keeps the camera cut-out off the page header.
    const strip = 92;
    c.drawImage(image, 2, 2, 1, 1, 0, 0, W, strip);
    cover(c, image, 0, strip, W, H - strip);
  }
  phoneChrome(c, W, H);
  device.texture.needsUpdate = true;
}

function paintQR(device, modules, caption) {
  const c = device.canvas.getContext('2d');
  const { width: W, height: H } = device.canvas;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, W, H);
  const n = modules.length;
  const size = W - 120;
  const cell = Math.floor(size / (n + 2));
  const x0 = Math.round((W - cell * n) / 2);
  const y0 = Math.round(H * 0.3);
  c.fillStyle = '#131a2b';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (modules[r][k]) c.fillRect(x0 + k * cell, y0 + r * cell, cell, cell);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  setType(c, 700, 54, true);
  c.fillText('Scan to open', W / 2, y0 - 110);
  setType(c, 500, 36, false);
  c.fillStyle = '#566078';
  c.fillText('Point your phone camera here', W / 2, y0 - 50);
  c.fillStyle = '#131a2b';
  setType(c, 600, 40, false);
  c.fillText(caption, W / 2, y0 + cell * n + 86);
  c.textAlign = 'left';
  phoneChrome(c, W, H);
  device.texture.needsUpdate = true;
}

function radialTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- Scene ----------
export function createScene(canvas, { layerNames }) {
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 80);
  const view = { w: 1, h: 1 };
  const stage = createStage(canvas, {
    onResize(w, h) {
      view.w = w;
      view.h = h;
      camera.aspect = w / h;
      // Wide screens keep the left third for text; tall screens keep the lower half for it.
      if (w / h > 1.05) camera.setViewOffset(w, h, -w * 0.17, -h * 0.02, w, h);
      else camera.setViewOffset(w, h, 0, h * 0.15, w, h);
      camera.updateProjectionMatrix();
    },
  });
  if (!stage) return null;
  const { renderer } = stage;
  const still = prefersReducedMotion();
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#cfdcff', '#1a2136', 0.9);
  const sun = new THREE.DirectionalLight('#fff1dc', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
  const rim = new THREE.DirectionalLight('#9db4ff', 0.9);
  rim.position.set(6, 4, -7);
  scene.add(hemi, sun, sun.target, rim);

  const world = new THREE.Group();
  scene.add(world);

  // Floor: a lit pool that fades out, so shadows have something to fall on.
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(15, 72),
    new THREE.MeshStandardMaterial({
      color: '#161f38',
      roughness: 0.96,
      transparent: true,
      alphaMap: radialTexture([[0, '#fff'], [0.45, '#fff'], [0.8, '#222'], [1, '#000']]),
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  world.add(floor);

  const tiers = TIERS.map((spec) => makeTier(spec, layerNames[spec.key]));
  const tier = Object.fromEntries(tiers.map((t) => [t.key, t]));
  for (const t of tiers) world.add(t.group);

  // Devices stand on the top tier and sink into it when their layer is not part of the project.
  const sink = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.002);
  const phoneBody = new THREE.MeshStandardMaterial({ color: '#20263a', roughness: 0.42, metalness: 0.35, clippingPlanes: [sink] });
  const browserBody = new THREE.MeshStandardMaterial({ color: '#eef0f4', roughness: 0.5, metalness: 0.05, clippingPlanes: [sink] });
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const phone = makeDevice(PHONE, phoneBody, maxAniso);
  const browser = makeDevice(BROWSER, browserBody, maxAniso);
  for (const d of [phone, browser]) {
    d.group.children[0].castShadow = true;
    d.group.children[1].material.clippingPlanes = [sink];
    world.add(d.group);
  }
  phone.group.scale.setScalar(PHONE_SCALE);
  phone.up = (PHONE.h * PHONE_SCALE) / 2 + 0.02;
  phone.down = -phone.up - 0.25;
  phone.home = { x: 1.9, z: 0.2, ry: -0.3 };
  browser.up = BROWSER.h / 2 + 0.02;
  browser.down = -browser.up - 0.25;
  browser.home = { x: -1.375, z: -0.35, ry: -0.16 };
  for (const d of [phone, browser]) {
    d.group.position.set(d.home.x, d.up, d.home.z);
    d.group.rotation.y = d.home.ry;
    d.shown = true;
    d.pop = 0;
  }
  browser.group.rotation.x = -0.05;

  // Each screen throws a little of its project's colour onto the stack.
  const phoneGlow = new THREE.PointLight('#ffffff', 0, 7, 1.6);
  const browserGlow = new THREE.PointLight('#ffffff', 0, 9, 1.6);
  world.add(phoneGlow, browserGlow);

  // ---------- The signal ----------
  const zf = FRONT + 0.05;
  const points = [
    new THREE.Vector3(2.08, 0.72, 0.4),
    new THREE.Vector3(RAIL_X, -0.06, zf),
    new THREE.Vector3(RAIL_X, rowY(1, GAP_OPEN), zf),
    new THREE.Vector3(RAIL_X, rowY(2, GAP_OPEN), zf),
  ];
  const path = new THREE.CurvePath();
  for (let i = 0; i < points.length - 1; i++) path.add(new THREE.LineCurve3(points[i], points[i + 1]));
  const lengths = path.getCurveLengths();
  const total = lengths[lengths.length - 1];
  const AT = { phone: 0, api: lengths[1] / total, data: 1 };
  const trailGeo = new THREE.TubeGeometry(path, 160, 0.026, 8, false);
  const trailCount = trailGeo.index.count;
  const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: MARKER, toneMapped: false }));
  trailGeo.setDrawRange(0, 0);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshBasicMaterial({ color: '#fffbd0', toneMapped: false }));
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: radialTexture([[0, 'rgba(255,248,150,0.95)'], [0.25, 'rgba(234,226,58,0.5)'], [1, 'rgba(234,226,58,0)']]),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
  halo.scale.setScalar(0.6);
  const signalLight = new THREE.PointLight(MARKER, 0, 3.2, 1.4);
  const signal = new THREE.Group();
  signal.add(dot, halo, signalLight);
  signal.visible = trail.visible = false;
  world.add(trail, signal);

  // ---------- State ----------
  const images = new Map();
  const want = (src) => {
    if (!src) return Promise.resolve(null);
    if (!images.has(src)) images.set(src, loadImage(src));
    return images.get(src);
  };
  const state = { view: 'hero', project: null, step: 0, qr: null, hero: null };
  const poseAt = (pose) => new THREE.Vector3(...pose.dir).normalize().multiplyScalar(pose.dist).add(new THREE.Vector3(...pose.aim));
  const live = { gap: GAP_SHUT, t: 0, reach: 0, target: 0, camPos: poseAt(POSE.hero), camAim: new THREE.Vector3(...POSE.hero.aim), ptrX: 0, ptrY: 0 };
  const goal = { gap: GAP_SHUT, camPos: live.camPos.clone(), camAim: live.camAim.clone() };
  const lookFrom = (pose) => {
    goal.camPos.copy(poseAt(pose));
    goal.camAim.set(...pose.aim);
  };
  let paintToken = 0;
  let onDrawn = null;

  async function paintScreens() {
    const token = ++paintToken;
    const p = state.view === 'demo' ? state.hero?.demo : state.project;
    if (state.qr) {
      paintQR(phone, state.qr.modules, state.qr.caption);
    } else if (state.view === 'demo' && p) {
      const img = await want(state.step >= 4 ? p.demo.history : p.demo.record);
      if (token !== paintToken) return;
      paintPhone(phone, img, false);
    } else if (state.project) {
      const [a, b] = await Promise.all([want(state.project.phoneScreen), want(state.project.screen)]);
      if (token !== paintToken) return;
      paintPhone(phone, a, state.project.phoneHasStatusBar);
      paintBrowser(browser, state.project, b);
    } else if (state.hero) {
      const [a, b] = await Promise.all([want(state.hero.phone.phoneScreen), want(state.hero.browser.screen)]);
      if (token !== paintToken) return;
      paintPhone(phone, a, state.hero.phone.phoneHasStatusBar);
      paintBrowser(browser, state.hero.browser, b);
    }
    onDrawn?.();
  }

  function apply() {
    const { view: v, project: p, step } = state;
    const lit = new Set();
    const tools = {};
    let showPhone = true;
    let showBrowser = true;
    let colourOf = null;

    if (v === 'demo') {
      const demo = state.hero.demo;
      showBrowser = false;
      colourOf = demo;
      if (step >= 1) lit.add('mobile');
      if (step >= 2) lit.add('api');
      if (step >= 3) lit.add('data');
      if (step >= 5) lit.add('release');
      Object.assign(tools, demo.stack);
      goal.gap = GAP_OPEN;
      lookFrom(POSE.demo);
      live.target = step <= 1 || step >= 4 ? AT.phone : step === 2 ? AT.api : AT.data;
    } else if (v === 'project' && p) {
      for (const k of p.layers) lit.add(k);
      Object.assign(tools, p.stack);
      showPhone = p.device !== 'browser' || !!state.qr;
      showBrowser = p.device !== 'phone';
      colourOf = p;
      goal.gap = GAP_OPEN;
      lookFrom(p.device === 'phone' || state.qr ? POSE.phone : POSE.project);
    } else {
      for (const t of tiers) lit.add(t.key);
      goal.gap = GAP_SHUT;
      lookFrom(v === 'outro' ? POSE.outro : POSE.hero);
    }
    if (state.qr) showPhone = true;

    for (const t of tiers) {
      t.lit = lit.has(t.key);
      t.tool = (t.lit && tools[t.key]) || '';
      paintTier(t);
    }
    phone.shown = showPhone;
    browser.shown = showBrowser;
    const glow = colourOf ? oklch(0.8, 0.13, colourOf.hue) : new THREE.Color('#dfe6ff');
    phoneGlow.color.copy(glow);
    browserGlow.color.copy(glow);
    signal.visible = trail.visible = v === 'demo' && step >= 1;
    if (v !== 'demo' || step <= 1) live.reach = 0;
    paintScreens();
  }

  // ---------- Sharjah daylight ----------
  // `hour` is local time in the UAE, 0 to 24. The key light follows the sun; after dark a cool one takes over.
  function setHour(hour) {
    const day = clamp((hour - 6.2) / 12.2, 0, 1);
    const up = Math.sin(day * Math.PI);
    const isDay = hour > 6.2 && hour < 18.4;
    if (isDay) {
      sun.position.set(-Math.cos(day * Math.PI) * 9, 2.2 + up * 9, 6.5);
      sun.color.copy(new THREE.Color('#ff9d5c').lerp(new THREE.Color('#fff3e0'), clamp(up * 1.5, 0, 1)));
      sun.intensity = 2.1 + up * 1.5;
      hemi.intensity = 0.55 + up * 0.45;
      hemi.color.set('#cfdcff');
    } else {
      sun.position.set(-5.5, 8.5, 6);
      sun.color.set('#9fb3ff');
      sun.intensity = 1.35;
      hemi.intensity = 0.42;
      hemi.color.set('#8ea0e0');
    }
    return { isDay, warm: isDay ? 1 - clamp(up * 1.5, 0, 1) : 0 };
  }
  setHour(13);

  // ---------- Frame ----------
  const tmp = new THREE.Vector3();
  const cameraDir = new THREE.Vector3();
  let slow = 0;
  let quality = 0;
  const caps = [2, 1.5, 1.1];

  function frame(dt) {
    const rate = still ? 60 : 1;
    live.gap = damp(live.gap, goal.gap, 4.2 * rate, dt);
    for (const t of tiers) {
      t.group.position.y = rowY(t.row, live.gap);
      t.heat = damp(t.heat, 0, 2.6, dt);
      t.material.color.lerp(t.lit ? CLAY : DIM, 1 - Math.exp(-6 * rate * dt));
      t.material.emissiveIntensity = t.heat * 0.55;
    }
    floor.position.y = rowY(3, live.gap) - TIER_H / 2 - 0.012;

    for (const d of [phone, browser]) {
      // Showing a QR code, the phone steps forward, grows and turns square to the viewer.
      const big = d === phone && state.qr ? 1.42 : 1;
      d.grow = damp(d.grow ?? 1, big, 5 * rate, dt);
      d.pop = damp(d.pop, 0, 7, dt);
      d.group.scale.setScalar((d === phone ? PHONE_SCALE : 1) * d.grow);
      d.group.position.y = damp(d.group.position.y, (d.shown ? d.up * big : d.down) + d.pop, 5.5 * rate, dt);
      d.group.position.z = damp(d.group.position.z, d.home.z + (big > 1 ? 1.5 : 0), 5 * rate, dt);
      const face = big > 1 ? Math.atan2(camera.position.x - d.home.x, camera.position.z - d.home.z) : d.home.ry;
      d.group.rotation.y = damp(d.group.rotation.y, face + (still || big > 1 ? 0 : live.ptrX * 0.05), 5 * rate, dt);
      d.group.visible = d.group.position.y > d.down + 0.05;
    }
    const lift = (d) => clamp((d.group.position.y - d.down) / (d.up - d.down), 0, 1.2);
    phoneGlow.position.set(phone.home.x - 0.3, 1.0, 1.9);
    phoneGlow.intensity = lift(phone) * 3.5;
    browserGlow.position.set(browser.home.x, 1.3, 2.4);
    browserGlow.intensity = lift(browser) * 5;

    // The signal runs along its path; the trail keeps the furthest point it has reached.
    if (signal.visible) {
      const before = live.t;
      live.t = damp(live.t, live.target, 2.7 * rate, dt);
      if (Math.abs(live.t - live.target) < 0.002) live.t = live.target;
      live.reach = Math.max(live.reach, live.t);
      path.getPointAt(clamp(live.t, 0, 1), tmp);
      signal.position.copy(tmp);
      trailGeo.setDrawRange(0, Math.floor((trailCount * live.reach) / 6) * 6);
      const moving = Math.abs(live.t - before) > 0.0004;
      const beat = 1 + Math.sin(performance.now() / 260) * 0.12;
      halo.scale.setScalar((moving ? 0.78 : 0.6) * beat);
      signalLight.intensity = moving ? 3 : 1.4;
      // A tier warms up as the signal passes over it.
      const at = live.t < AT.api * 0.7 ? 'mobile' : live.t < (AT.api + 1) / 2 ? 'api' : 'data';
      if (moving) tier[at].heat = Math.max(tier[at].heat, 0.9);
      if (state.step === 5) tier.release.heat = Math.max(tier.release.heat, 0.35);
    }

    const k = 1 - Math.exp(-3.2 * rate * dt);
    live.camPos.lerp(goal.camPos, k);
    live.camAim.lerp(goal.camAim, k);
    // Narrow screens stand further back so the whole stack still fits.
    const back = clamp(1.32 / camera.aspect, 1, 2.5);
    cameraDir.copy(live.camPos).sub(live.camAim).multiplyScalar(back);
    camera.position.copy(live.camAim).add(cameraDir);
    if (!still) {
      camera.position.x += live.ptrX * 0.7;
      camera.position.y += live.ptrY * 0.35;
    }
    camera.lookAt(live.camAim);
    sun.target.position.copy(live.camAim).setY(-1);
    renderer.render(scene, camera);

    // Ease off the resolution, then the shadows, if frames run slow.
    slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 80 && quality < caps.length - 1) {
      quality += 1;
      slow = 0;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, caps[quality]));
      stage.size.width = 0;
      stage.fit();
      if (quality === caps.length - 1) {
        sun.castShadow = false;
      }
    }
  }
  runLoop(canvas, frame);

  if (!still) {
    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        live.ptrX = (e.clientX / innerWidth - 0.5) * 2;
        live.ptrY = (e.clientY / innerHeight - 0.5) * -2;
      },
      { passive: true },
    );
  }
  document.fonts?.ready.then(() => {
    for (const t of tiers) t.drawn = '';
    apply();
  });

  return {
    // `hero` names what stands on the stage before a project is chosen, and which project the walkthrough uses.
    setHero(hero) {
      state.hero = hero;
      apply();
    },
    show(next) {
      const stepped = next.view === 'demo' && state.view === 'demo' && next.step !== state.step;
      Object.assign(state, { view: next.view, project: next.project ?? null, step: next.step ?? 0, qr: null });
      if (stepped && (next.step === 4 || next.step === 1)) phone.pop = 0.12;
      apply();
    },
    showQR(qr) {
      state.qr = qr;
      apply();
    },
    setHour,
    onDrawn(fn) {
      onDrawn = fn;
    },
  };
}
