// The stage. A stack of the five layers of a product, with a phone and a browser standing on it, rides
// along a rail from one project to the next. Everything here is a function of how far the page has scrolled.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createStage, runLoop, damp, clamp, oklch, prefersReducedMotion } from '../shared/stage.js';
import { PHONE, BROWSER, makeDevice, loadImage, cover } from '../mockups/devices.js';

const PAPER = '#edece7';
const AMBER = '#ffba19';
const DIM = '#5f5e59';
const MONO = '"DM Mono", ui-monospace, "SFMono-Regular", monospace';
const DISPLAY = '"Clash Grotesk", "Instrument Sans Variable", system-ui, sans-serif';
const BODY_ON = new THREE.Color('#2b2a27');
const BODY_OFF = new THREE.Color('#151413');

const TIER_H = 0.5;
const TIER_D = 2.3;
const GAP_SHUT = 0.05;
const GAP_OPEN = 0.34;
const FRONT = TIER_D / 2;
// The top tier is split in two: the website's half and the mobile app's half.
const TIERS = [
  { key: 'web', row: 0, w: 4.4, x: -1.375, n: '01' },
  { key: 'mobile', row: 0, w: 2.3, x: 2.175, n: '02' },
  { key: 'api', row: 1, w: 6.9, x: -0.125, n: '03' },
  { key: 'data', row: 2, w: 6.9, x: -0.125, n: '04' },
  { key: 'release', row: 3, w: 6.9, x: -0.125, n: '05' },
];
const PHONE_SCALE = 0.78;
// The stack stands on the floor (y = 0) and grows upward as it opens.
const rowY = (row, gap) => TIER_H / 2 + (3 - row) * (TIER_H + gap);
const topY = (gap) => 4 * TIER_H + 3 * gap;
// The right-hand end of the stack is a dark rail: the track the request runs down.
const RAIL_W = 0.6;
const RAIL_X = 3.325 - 0.05 - (RAIL_W - 0.05) / 2;
const RAIL_Z = FRONT + 0.8;
// Distance along the floor from one project to the next.
const STRIDE = 15;

// Where the camera stands, relative to the stack: a direction, a distance and a point to look at.
const POSE = {
  hero: { dir: [-0.34, 0.2, 0.92], dist: 25.5, aim: [-0.9, 4.0, 0] },
  demo: { dir: [0.2, 0.1, 0.97], dist: 21.5, aim: [-0.95, 3.05, 0] },
  close: { dir: [0.3, 0.07, 0.95], dist: 19.6, aim: [-1.35, 2.8, 0] },
  ride: { dir: [-0.26, 0.12, 0.96], dist: 23.4, aim: [-1.35, 3.45, 0] },
  rideB: { dir: [-0.12, 0.15, 0.98], dist: 23.8, aim: [-1.5, 3.4, 0] },
  outro: { dir: [0, 0.3, 0.95], dist: 22.5, aim: [-2.3, 2.85, 0] },
};
const ease = (x) => x * x * (3 - 2 * x);
const span = (a, b, x) => clamp((x - a) / (b - a), 0, 1);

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

function mono(c, size, weight = 400) {
  c.font = `${weight} ${size}px ${MONO}`;
  if ('letterSpacing' in c) c.letterSpacing = `${size * 0.02}px`;
  if ('fontStretch' in c) c.fontStretch = 'normal';
}
function display(c, size, weight = 500) {
  c.font = `${weight} ${size}px ${DISPLAY}`;
  if ('letterSpacing' in c) c.letterSpacing = `${-size * 0.03}px`;
}

// ---------- Tiers ----------
function makeTier(spec, name) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: BODY_OFF.clone(), roughness: 0.58, metalness: 0.12, emissive: new THREE.Color(AMBER), emissiveIntensity: 0 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(spec.w, TIER_H, TIER_D, 3, 0.035), material);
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
  // A thin amber line along the top edge: on when this layer is one I built.
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w - 0.08, 0.028, 0.03),
    new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, toneMapped: false }),
  );
  edge.position.set(0, TIER_H / 2 - 0.02, FRONT + 0.006);
  group.add(body, label, edge);
  if (rail) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(RAIL_W - 0.05, TIER_H - 0.1), new THREE.MeshBasicMaterial({ color: '#0c0c0b', toneMapped: false }));
    strip.position.set(spec.w / 2 - 0.05 - (RAIL_W - 0.05) / 2, 0, FRONT + 0.004);
    group.add(strip);
  }
  group.position.x = spec.x;
  return { ...spec, name: name.toUpperCase(), group, material, edge, canvas, texture, lit: false, tool: '', heat: 0, drawn: '' };
}

function paintTier(tier) {
  const key = `${tier.lit}|${tier.tool}`;
  if (tier.drawn === key) return;
  tier.drawn = key;
  const c = tier.canvas.getContext('2d');
  const { width: W, height: H } = tier.canvas;
  c.clearRect(0, 0, W, H);
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  const pad = 30;
  const y = H / 2 + 6;
  const num = `(${tier.n})`;
  let size = 50;
  mono(c, size);
  while (size > 34 && c.measureText(`${num}  ${tier.name}`).width + pad * 2 > W) mono(c, (size -= 2));
  c.fillStyle = tier.lit ? AMBER : DIM;
  c.fillText(num, pad, y);
  const x = pad + c.measureText(num).width + size * 0.5;
  c.fillStyle = tier.lit ? PAPER : DIM;
  c.fillText(tier.name, x, y);
  const used = x + c.measureText(tier.name).width + pad;
  if (tier.lit && tier.tool) {
    const tool = tier.tool.toUpperCase();
    mono(c, 40);
    if (used + c.measureText(tool).width + pad < W) {
      c.textAlign = 'right';
      c.fillStyle = '#a3a29c';
      c.fillText(tool, W - pad, y);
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
  const address = item.links?.find((l) => l.type === 'site')?.label ?? 'private platform';
  c.fillText(address, 196, 46);
  if (image) {
    cover(c, image, 0, bar, W, H - bar);
  } else {
    // No public screenshot: a plain card that says what the product is.
    c.fillStyle = '#0c0c0b';
    c.fillRect(0, bar, W, H - bar);
    c.fillStyle = PAPER;
    display(c, 170);
    c.fillText(item.name, 84, bar + 300);
    mono(c, 30);
    c.fillStyle = '#92918b';
    c.fillText(item.kind.toUpperCase(), 92, bar + 380);
    c.fillStyle = AMBER;
    c.fillText('INTERNAL PLATFORM. SCREENS ARE NOT PUBLIC.', 92, H - 90);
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
    c.fillStyle = '#0c0c0b';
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

// A project's name as a wall of type standing on the floor, with its reflection below.
function makeName(text) {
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
  const name = { text, group, upright, below, material, mirror, canvas, texture, width: 1, height: 1 };
  drawName(name);
  return name;
}
function drawName(name) {
  const c = name.canvas.getContext('2d');
  const size = 300;
  display(c, size);
  const w = Math.ceil(c.measureText(name.text).width) + 40;
  name.canvas.width = Math.min(w, 2400);
  name.canvas.height = 400;
  const k = name.canvas.width / w;
  display(c, size * k);
  c.textBaseline = 'alphabetic';
  c.fillStyle = PAPER;
  c.fillText(name.text, 14, 310);
  name.texture.needsUpdate = true;
  // Sized to fit the space to the left of the stack.
  const aspect = name.canvas.width / name.canvas.height;
  name.height = clamp(6 / aspect, 0.9, 2.4);
  name.width = name.height * aspect;
  // The baseline sits at 310 of 400 from the top, so 0.225 of the plane hangs below the floor line.
  name.upright.scale.set(name.width, name.height, 1);
  name.upright.position.set(name.width / 2, name.height * 0.275, 0);
  name.below.scale.set(name.width, -name.height, 1);
  name.below.position.set(name.width / 2, -name.height * 0.275, 0);
}

// ---------- Scene ----------
export function createScene(canvas, { layerNames, projects, demo, hero, timeline }) {
  const { firstStop, outroAt } = timeline;
  const stops = projects.length;
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 120);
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
  const hemi = new THREE.HemisphereLight('#fff4e6', '#0c0c0b', 0.32);
  // The key light is a studio spot that travels with the stack, so the floor falls away into the dark.
  const key = new THREE.SpotLight('#ffddb5', 700, 60, 0.6, 0.95, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0015;
  key.shadow.normalBias = 0.04;
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 40;
  const fill = new THREE.DirectionalLight('#dfe8ff', 0.45);
  const back = new THREE.DirectionalLight('#ffe6c4', 0.7);
  scene.add(hemi, key, key.target, fill, fill.target, back, back.target);

  // ---------- Floor, rail and project names ----------
  const length = STRIDE * stops + 90;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(length, 40),
    new THREE.MeshStandardMaterial({
      color: '#161514',
      roughness: 0.78,
      metalness: 0.05,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      alphaMap: gradientTexture([[0, '#000'], [0.3, '#fff'], [0.72, '#fff'], [1, '#000']], false),
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((STRIDE * stops) / 2, 0, 0);
  floor.receiveShadow = true;
  floor.renderOrder = 2;
  scene.add(floor);

  const railStart = RAIL_X;
  const railLength = STRIDE * stops;
  const railDim = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.2, toneMapped: false }));
  railDim.scale.x = railLength;
  railDim.position.set(railStart + railLength / 2, 0.012, RAIL_Z);
  const railLit = new THREE.Mesh(new THREE.BoxGeometry(1, 0.016, 0.045), new THREE.MeshBasicMaterial({ color: AMBER, toneMapped: false }));
  railLit.position.set(railStart, 0.014, RAIL_Z);
  scene.add(railDim, railLit);
  // Ticks beside the rail, so the floor reads as moving.
  const tickCount = Math.floor((railLength + 30) / 1.5);
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.008, 0.2), new THREE.MeshBasicMaterial({ color: '#55544f', toneMapped: false }), tickCount);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < tickCount; i++) {
    m4.makeTranslation(railStart - 15 + i * 1.5, 0.008, RAIL_Z + 0.32);
    ticks.setMatrixAt(i, m4);
  }
  scene.add(ticks);
  // A marker on the rail at each project.
  const nodes = projects.map((_, i) => {
    const node = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.16), new THREE.MeshBasicMaterial({ color: '#55544f', toneMapped: false }));
    node.position.set(railStart + STRIDE * (i + 1), 0.016, RAIL_Z);
    scene.add(node);
    return node;
  });

  const names = projects.map((p, i) => {
    const name = makeName(p.mark ?? p.name);
    name.station = STRIDE * (i + 1);
    name.group.position.set(name.station - 9.6, 0, -3.1);
    scene.add(name.group);
    return name;
  });

  // ---------- The rig: stack, devices and the signal inside it ----------
  const rig = new THREE.Group();
  scene.add(rig);
  const tiers = TIERS.map((spec) => makeTier(spec, layerNames[spec.key]));
  const tier = Object.fromEntries(tiers.map((t) => [t.key, t]));
  for (const t of tiers) rig.add(t.group);

  // Devices stand on the top tier and sink into it when their layer is not part of the project.
  const sink = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const phoneBody = new THREE.MeshStandardMaterial({ color: '#141413', roughness: 0.38, metalness: 0.55, clippingPlanes: [sink] });
  const browserBody = new THREE.MeshStandardMaterial({ color: '#1d1c1a', roughness: 0.45, metalness: 0.3, clippingPlanes: [sink] });
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const phone = makeDevice(PHONE, phoneBody, maxAniso);
  const browser = makeDevice(BROWSER, browserBody, maxAniso);
  for (const d of [phone, browser]) {
    d.group.children[0].castShadow = true;
    d.group.children[1].material.clippingPlanes = [sink];
    rig.add(d.group);
    d.lift = 1;
    d.grow = 1;
  }
  phone.half = (PHONE.h * PHONE_SCALE) / 2 + 0.02;
  phone.home = { x: 1.9, z: 0.2, ry: -0.3, turn: 1 };
  browser.half = BROWSER.h / 2 + 0.02;
  browser.home = { x: -1.375, z: -0.35, ry: -0.16, turn: -1 };
  browser.group.rotation.x = -0.05;

  // Each screen throws a little of its project's colour onto the stack.
  const phoneGlow = new THREE.PointLight('#ffffff', 0, 7, 1.6);
  const browserGlow = new THREE.PointLight('#ffffff', 0, 9, 1.6);
  rig.add(phoneGlow, browserGlow);

  // The signal's path through the open stack: phone, down the rail to the API, the database, then the floor.
  const zf = FRONT + 0.05;
  const top = topY(GAP_OPEN);
  const points = [
    new THREE.Vector3(2.08, top + 0.72, 0.4),
    new THREE.Vector3(RAIL_X, top - 0.06, zf),
    new THREE.Vector3(RAIL_X, rowY(1, GAP_OPEN), zf),
    new THREE.Vector3(RAIL_X, rowY(2, GAP_OPEN), zf),
    new THREE.Vector3(RAIL_X, 0.12, zf),
    new THREE.Vector3(RAIL_X, 0.03, RAIL_Z),
  ];
  const path = new THREE.CurvePath();
  for (let i = 0; i < points.length - 1; i++) path.add(new THREE.LineCurve3(points[i], points[i + 1]));
  const lengths = path.getCurveLengths();
  const total = lengths[lengths.length - 1];
  const AT = { phone: 0, api: lengths[1] / total, data: lengths[2] / total, floor: 1 };
  const trailGeo = new THREE.TubeGeometry(path, 200, 0.024, 8, false);
  const trailCount = trailGeo.index.count;
  const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ color: AMBER, toneMapped: false }));
  trailGeo.setDrawRange(0, 0);
  rig.add(trail);

  // The signal itself lives in the world: it leaves the stack and runs along the floor rail.
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshBasicMaterial({ color: '#fff3cf', toneMapped: false }));
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: gradientTexture([[0, 'rgba(255,236,170,0.95)'], [0.25, 'rgba(255,186,25,0.5)'], [1, 'rgba(255,186,25,0)']]),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    }),
  );
  const signalLight = new THREE.PointLight(AMBER, 0, 3.4, 1.4);
  const signal = new THREE.Group();
  signal.add(dot, halo, signalLight);
  signal.visible = false;
  signal.renderOrder = 5;
  scene.add(signal);

  // ---------- Timeline ----------
  // `T` counts panels: 0 is the opening, then the request walkthrough, then one per project, then the close.
  const KEYS = [
    [0, POSE.hero],
    [1, POSE.demo],
    [2, POSE.demo],
    [3, POSE.close],
    [4, POSE.close],
    [5, POSE.demo],
    [firstStop - 1, POSE.demo],
    ...projects.map((_, i) => [firstStop + i, i % 2 ? POSE.rideB : POSE.ride]),
    [outroAt, POSE.outro],
  ];
  const pose = { dir: new THREE.Vector3(), aim: new THREE.Vector3(), dist: 20 };
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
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
    if (g <= 0) return { x: 0, station: 0, p: 0 };
    const leg = Math.min(Math.floor(g), stops - 1);
    const p = clamp((g - leg) / 0.6, 0, 1);
    return { x: STRIDE * (leg + ease(p)), station: p < 0.5 ? leg : leg + 1, p };
  }
  // The signal's place on its path while the walkthrough is scrubbed.
  const SIGNAL = [
    [2, AT.phone],
    [3, AT.api],
    [4, AT.data],
    [5, AT.phone],
    [6, AT.floor],
  ];
  function signalAt(T) {
    if (T <= 2) return 0;
    for (let i = 0; i < SIGNAL.length - 1; i++) {
      const [t0, a] = SIGNAL[i];
      const [t1, b] = SIGNAL[i + 1];
      if (T <= t1) return a + (b - a) * ease(span(t0, t1, T));
    }
    return 1;
  }
  const reachAt = (T) => (T <= 4 ? signalAt(T) : T <= 5 ? AT.data : Math.max(AT.data, signalAt(T)));

  // ---------- State that is not a function of scroll ----------
  const images = new Map();
  const want = (src) => {
    if (!src) return Promise.resolve(null);
    if (!images.has(src)) images.set(src, loadImage(src));
    return images.get(src);
  };
  const live = { T: 0, target: 0, gap: GAP_SHUT, ptrX: 0, ptrY: 0, screens: '', qr: null, sunSide: -0.4 };
  let paintToken = 0;
  let onDrawn = null;

  async function paintScreens(what) {
    const token = ++paintToken;
    if (live.qr) {
      paintQR(phone, live.qr.modules, live.qr.caption);
    } else if (what.kind === 'hero') {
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
    onDrawn?.();
  }

  // ---------- Sharjah daylight ----------
  // `hour` is local time in the UAE. The studio key warms towards sunset and cools after dark.
  function setHour(hour) {
    const day = clamp((hour - 6.2) / 12.2, 0, 1);
    const up = Math.sin(day * Math.PI);
    const isDay = hour > 6.2 && hour < 18.4;
    const warm = isDay ? 1 - clamp(up * 1.5, 0, 1) : 0;
    if (isDay) {
      key.color.copy(new THREE.Color('#ffb777').lerp(new THREE.Color('#ffe6c9'), clamp(up * 1.5, 0, 1)));
      key.intensity = 560 + up * 200;
      fill.color.set('#dfe8ff');
    } else {
      key.color.set('#c9d6ff');
      key.intensity = 470;
      fill.color.set('#a9bbff');
    }
    live.sunSide = isDay ? -Math.cos(day * Math.PI) : -0.7;
    return { isDay, warm };
  }
  setHour(13);

  // ---------- Frame ----------
  const tmp = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  let slow = 0;
  let quality = 0;
  const caps = [2, 1.5, 1.1];

  function frame(dt) {
    live.T = still ? live.target : damp(live.T, live.target, 7, dt);
    const T = live.T;
    const ride = rideAt(T);
    const travel = ride.p > 0 && ride.p < 1 ? Math.sin(Math.PI * ride.p) : 0;
    const inHero = T < 0.5;
    const closing = T > outroAt - 0.45;
    const project = ride.station > 0 ? projects[ride.station - 1] : null;

    // What is lit, and with which tools named.
    const lit = new Set();
    let tools = {};
    if (inHero || closing) for (const t of tiers) lit.add(t.key);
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
    const gapGoal = inHero || closing ? GAP_SHUT : GAP_OPEN;
    live.gap = damp(live.gap, gapGoal, still ? 200 : 4.2, dt);
    const rate = still ? 60 : 1;
    for (const t of tiers) {
      const was = t.lit;
      t.lit = lit.has(t.key);
      t.tool = (t.lit && tools[t.key]) || '';
      if (t.lit && !was) t.heat = Math.max(t.heat, 0.7);
      paintTier(t);
      t.group.position.y = rowY(t.row, live.gap);
      t.heat = damp(t.heat, 0, 2.4, dt);
      t.material.color.lerp(t.lit ? BODY_ON : BODY_OFF, 1 - Math.exp(-6 * rate * dt));
      t.material.emissiveIntensity = t.heat * 0.22;
      t.edge.material.opacity = damp(t.edge.material.opacity, t.lit ? 1 : 0, 7 * rate, dt);
    }
    const deck = topY(live.gap);
    sink.constant = -deck - 0.002;

    // Screens: decide what they show, and repaint only when that changes.
    const what = inHero ? { kind: 'hero' } : project ? { kind: 'project', project } : { kind: 'demo', history: T >= 4.55 };
    const screens = live.qr ? `qr:${live.qr.caption}` : what.kind === 'project' ? project.id : `${what.kind}:${what.history ?? ''}`;
    if (screens !== live.screens) {
      live.screens = screens;
      paintScreens(what);
    }
    const showPhone = !!live.qr || what.kind !== 'project' || project.device !== 'browser';
    const showBrowser = what.kind === 'hero' || (what.kind === 'project' && project.device !== 'phone');
    const tint = what.kind === 'project' ? oklch(0.82, 0.1, project.hue) : new THREE.Color('#ffe9cf');
    phoneGlow.color.copy(tint);
    browserGlow.color.copy(tint);

    // The rig rides the rail. Devices spin once between projects and change screens with their backs turned.
    rig.position.x = ride.x;
    const spin = ride.p > 0 && ride.p < 1 ? Math.PI * 2 * ease(ride.p) : 0;
    for (const d of [phone, browser]) {
      const shown = d === phone ? showPhone : showBrowser;
      const big = d === phone && live.qr ? 1.42 : 1;
      d.grow = damp(d.grow, big, 5 * rate, dt);
      d.lift = damp(d.lift, shown ? 1 : 0, 5.5 * rate, dt);
      d.group.scale.setScalar((d === phone ? PHONE_SCALE : 1) * d.grow);
      const half = d.half * d.grow;
      d.group.position.set(d.home.x, deck + half - (1 - d.lift) * (half * 2 + 0.3), damp(d.group.position.z, d.home.z + (big > 1 ? 1.5 : 0), 5 * rate, dt));
      if (big > 1) {
        const face = Math.atan2(camera.position.x - (rig.position.x + d.home.x), camera.position.z - d.home.z);
        d.group.rotation.y = damp(d.group.rotation.y, face, 5 * rate, dt);
      } else {
        d.group.rotation.y = d.home.ry + spin * d.home.turn + (still ? 0 : live.ptrX * 0.04);
      }
      d.group.visible = d.lift > 0.02;
    }
    phoneGlow.position.set(phone.home.x - 0.3, deck + 1.0, 1.9);
    phoneGlow.intensity = phone.lift * 3.2;
    browserGlow.position.set(browser.home.x, deck + 1.3, 2.4);
    browserGlow.intensity = browser.lift * 4.6;

    // The signal: scrubbed through the stack during the walkthrough, then running the floor rail with the rig.
    const q = signalAt(T);
    const showSignal = T > 1.55 && !closing;
    signal.visible = showSignal;
    trail.visible = showSignal && !project && T < firstStop - 0.7;
    if (showSignal) {
      path.getPointAt(clamp(q, 0, 1), tmp);
      signal.position.set(rig.position.x + tmp.x, tmp.y, tmp.z);
      trailGeo.setDrawRange(0, Math.floor((trailCount * reachAt(T)) / 6) * 6);
      const beat = 1 + Math.sin(performance.now() / 260) * 0.12;
      const fade = span(1.55, 2, T);
      const busy = travel > 0.05 || (T > 2.05 && T < 5.95 && Math.abs(T - Math.round(T)) > 0.06);
      halo.scale.setScalar((busy ? 0.82 : 0.6) * beat * fade);
      dot.scale.setScalar(Math.max(fade, 0.001));
      signalLight.intensity = (busy ? 3 : 1.5) * fade;
      if (!project && T > 2.05 && T < 6) {
        const at = q < AT.api * 0.7 ? 'mobile' : q < (AT.api + AT.data) / 2 ? 'api' : q < (AT.data + 1) / 2 ? 'data' : 'release';
        if (busy && tier[at].lit) tier[at].heat = Math.max(tier[at].heat, 0.8);
      }
    }
    railLit.scale.x = Math.max(0.001, ride.x);
    railLit.position.x = railStart + ride.x / 2;
    railLit.visible = T > 5.6;
    for (const [i, node] of nodes.entries()) node.material.color.set(ride.x >= STRIDE * (i + 1) - 0.4 && T > 5.6 ? AMBER : '#55544f');

    // Project names fade in as the rig nears their station. Phones are too narrow for them.
    for (const n of names) {
      const near = 1 - span(STRIDE * 0.5, STRIDE * 0.92, Math.abs(ride.x - n.station));
      const o = view.wide && T > firstStop - 0.75 && !closing ? near : 0;
      n.material.opacity = o;
      n.mirror.opacity = o * 0.1;
      n.group.visible = o > 0.01;
    }

    // Lights and camera travel with the rig. While it moves, the camera hangs back and then catches up.
    poseAt(T);
    const back2 = clamp(1.32 / camera.aspect, 1, 2.5);
    camDir.copy(pose.dir).multiplyScalar(pose.dist * back2 + travel * 1.6);
    tmp.set(ride.x - travel * 1.9 + pose.aim.x, pose.aim.y, pose.aim.z);
    camera.position.copy(tmp).add(camDir);
    if (!still) {
      camera.position.x += live.ptrX * 0.7;
      camera.position.y += live.ptrY * 0.35;
    }
    camera.lookAt(tmp);
    key.position.set(ride.x + live.sunSide * 7, 13, 9.5);
    key.target.position.set(ride.x, 2.2, 0);
    fill.position.set(ride.x + 9, 5, 6);
    fill.target.position.set(ride.x, 2, 0);
    back.position.set(ride.x + 4, 6, -9);
    back.target.position.set(ride.x, 2, 0);
    renderer.render(scene, camera);

    // Ease off the resolution, then the shadows, if frames run slow.
    slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 80 && quality < caps.length - 1) {
      quality += 1;
      slow = 0;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, caps[quality]));
      stage.size.width = 0;
      stage.fit();
      if (quality === caps.length - 1) key.castShadow = false;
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
  // Labels and names are drawn with web fonts, so they are redrawn once those arrive.
  const redraw = () => {
    for (const t of tiers) t.drawn = '';
    for (const n of names) drawName(n);
    live.screens = '';
  };
  Promise.all([document.fonts.load(`400 50px ${MONO}`), document.fonts.load(`500 300px ${DISPLAY}`)]).then(redraw, redraw);
  document.fonts?.ready.then(redraw);

  return {
    // How far the page has scrolled, counted in panels.
    setProgress(T) {
      live.target = T;
    },
    showQR(qr) {
      live.qr = qr;
      live.screens = '';
    },
    setHour,
    onDrawn(fn) {
      onDrawn = fn;
    },
  };
}
