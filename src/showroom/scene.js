// The showroom floor: a phone and a browser window on a turntable.
// Each project turns the table half a revolution and arrives with its own screen and stage colour.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createStage,
  runLoop,
  damp,
  clamp,
  roundedRect,
  fitUVs,
  oklch,
  css,
  prefersReducedMotion,
} from '../shared/stage.js';
import { drawBrowser, drawPhone } from './screens.js';

const BROWSER = { w: 4.3, h: 2.75, d: 0.09, r: 0.15, inset: 0.06, screenR: 0.1, px: [1400, 880] };
const PHONE = { w: 1.42, h: 2.95, d: 0.13, r: 0.25, inset: 0.065, screenR: 0.19, px: [640, 1394] };
const BEVEL = 0.02;
const TABLE_Y = -1.72;

// One palette per project, derived from a single hue so the CSS and the scene always agree.
export function palette(item) {
  const chroma = item.chroma ?? 0.115;
  return {
    stage: oklch(item.light ?? 0.36, chroma, item.hue),
    floor: oklch((item.light ?? 0.36) + 0.07, chroma * 0.9, item.hue),
    deep: oklch(0.3, Math.min(chroma, 0.11), item.hue),
    tint: oklch(0.94, Math.min(chroma * 0.35, 0.04), item.hue),
    glow: oklch(0.8, Math.min(chroma * 1.3, 0.15), item.hue),
  };
}

function makeDevice(spec, bodyMaterial, anisotropy) {
  const group = new THREE.Group();
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(spec.w, spec.h, spec.r), {
    depth: spec.d,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 3,
    curveSegments: 18,
  });
  bodyGeo.translate(0, 0, -spec.d / 2);

  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = spec.px;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const screenGeo = fitUVs(
    new THREE.ShapeGeometry(roundedRect(spec.w - spec.inset * 2, spec.h - spec.inset * 2, spec.screenR), 18),
  );
  const screen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  screen.position.z = spec.d / 2 + BEVEL + 0.002;

  group.add(new THREE.Mesh(bodyGeo, bodyMaterial), screen);
  return { group, canvas, texture, spec };
}

// Where the devices stand for each kind of project.
function arrange(slot, device) {
  const { browser, phone } = slot;
  browser.group.visible = device !== 'phone';
  phone.group.visible = device !== 'browser';
  const stand = (d, x, z, turn) => {
    d.group.position.set(x, d.spec.h / 2 + 0.1, z);
    d.group.rotation.set(-0.05, turn, 0);
  };
  if (device === 'both') {
    stand(browser, -0.55, 0, 0.08);
    stand(phone, 1.5, 0.95, -0.3);
  } else {
    stand(browser, 0, 0.3, 0);
    stand(phone, 0, 0.3, 0);
  }
  // A phone on its own gets a little more presence.
  phone.group.scale.setScalar(device === 'phone' ? 1.14 : 1);
  if (device === 'phone') phone.group.position.y *= 1.14;
}

export function createShowroom(canvas, items, images = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0.75, 11);
  camera.lookAt(0, -0.25, 0);

  const rig = new THREE.Group(); // placed on screen
  const table = new THREE.Group(); // spins
  rig.add(table);
  scene.add(rig);

  const stage = createStage(canvas, {
    onResize(width, height) {
      const aspect = width / height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(16)) * 11;
      const viewW = viewH * aspect;
      if (aspect < 0.95) {
        // Phones: the stage sits in the top half, the words below it.
        const scale = clamp((viewW * 0.94) / 5.4, 0.36, 0.7);
        rig.scale.setScalar(scale);
        rig.position.set(0, -0.25 + viewH * 0.23 + 0.25 * scale, 0);
      } else {
        const scale = clamp(viewW / 12, 0.55, 0.9);
        rig.scale.setScalar(scale);
        rig.position.set(viewW * 0.215, 0.1, 0);
      }
    },
  });
  if (!stage) return null;
  const { renderer } = stage;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;

  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(-4, 6, 7);
  const rim = new THREE.PointLight('#ffffff', 60, 30, 1.6);
  rim.position.set(3.5, 2.5, -4.5);
  scene.add(key);
  rig.add(rim);

  // Turntable
  const tableTop = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, envMapIntensity: 0.22 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.8, 0.16, 96), tableTop);
  disc.position.y = TABLE_Y - 0.08;
  table.add(disc);

  const marks = document.createElement('canvas');
  marks.width = marks.height = 1024;
  {
    const c = marks.getContext('2d');
    c.translate(512, 512);
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 486, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 72; i++) {
      c.rotate((Math.PI * 2) / 72);
      c.lineWidth = i % 6 === 5 ? 5 : 2;
      c.beginPath();
      c.moveTo(0, -486);
      c.lineTo(0, i % 6 === 5 ? -446 : -466);
      c.stroke();
    }
  }
  const ring = new THREE.Mesh(
    new THREE.CircleGeometry(2.7, 96),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(marks), transparent: true, opacity: 0.8, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = TABLE_Y + 0.003;
  table.add(ring);

  const shade = document.createElement('canvas');
  shade.width = shade.height = 256;
  {
    const c = shade.getContext('2d');
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  }
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 2.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shade), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = TABLE_Y + 0.006;
  rig.add(shadow);

  // Two bays, back to back. The one facing away is reloaded while nobody can see it.
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const aluminium = new THREE.MeshPhysicalMaterial({ color: '#e4e6ea', metalness: 0.55, roughness: 0.32 });
  const graphite = new THREE.MeshPhysicalMaterial({ color: '#15171b', metalness: 0.75, roughness: 0.28, clearcoat: 0.6 });
  const slots = [0, 1].map((n) => {
    const group = new THREE.Group();
    group.position.y = TABLE_Y;
    group.rotation.y = n * Math.PI;
    const browser = makeDevice(BROWSER, aluminium, anisotropy);
    const phone = makeDevice(PHONE, graphite, anisotropy);
    group.add(browser.group, phone.group);
    table.add(group);
    return { group, browser, phone, item: null };
  });

  const palettes = items.map(palette);
  const load = (slot, index) => {
    const item = items[index];
    slot.item = item;
    const p = palettes[index];
    const color = { deep: css(p.deep), tint: css(p.tint), glow: css(p.glow) };
    const photo = item.photo ? images.photo : null;
    const shots = images.screens?.[item.id] ?? {};
    const both = item.device === 'both';
    arrange(slot, item.device);
    if (item.device !== 'phone') {
      drawBrowser(slot.browser.canvas, item, color, { photo: both ? null : photo, screen: shots.browser, shared: both });
      slot.browser.texture.needsUpdate = true;
    }
    if (item.device !== 'browser') {
      drawPhone(slot.phone.canvas, item, color, { photo, screen: shots.phone, ownStatusBar: item.phoneHasStatusBar });
      slot.phone.texture.needsUpdate = true;
    }
  };

  let index = 0;
  let turn = 0; // target, in half revolutions
  let angle = 0;
  load(slots[0], 0);

  const shown = { floor: palettes[0].floor.clone(), glow: palettes[0].glow.clone() };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  });

  let awake = true;
  runLoop(canvas, (dt, time) => {
    if (!awake) return;
    const still = prefersReducedMotion();
    angle = still ? turn * Math.PI : damp(angle, turn * Math.PI, 3.4, dt);
    pointer.x = damp(pointer.x, pointer.tx, 3, dt);
    pointer.y = damp(pointer.y, pointer.ty, 3, dt);

    const sway = still ? 0 : Math.sin(time * 0.45) * 0.07 + pointer.x * 0.2;
    table.rotation.y = angle + sway - 0.22;
    rig.rotation.x = still ? 0 : pointer.y * 0.035;

    // A bay grows as it turns to face the room and shrinks as it turns away.
    for (const [n, slot] of slots.entries()) {
      const facing = Math.cos(angle + n * Math.PI);
      const size = THREE.MathUtils.smoothstep(facing, -0.1, 0.75);
      slot.group.visible = size > 0.002;
      slot.group.scale.setScalar(Math.max(size, 0.001));
    }

    const p = palettes[index];
    const rate = still ? 60 : 3;
    shown.floor.lerp(p.floor, 1 - Math.exp(-rate * dt));
    shown.glow.lerp(p.glow, 1 - Math.exp(-rate * dt));
    tableTop.color.copy(shown.floor);
    rim.color.copy(shown.glow);

    renderer.render(scene, camera);
  });

  return {
    palettes,
    show(next) {
      if (next === index) return;
      turn += next > index ? 1 : -1;
      index = next;
      load(slots[((turn % 2) + 2) % 2], index);
    },
    // Redraw after fonts or images arrive.
    refresh() {
      for (const slot of slots) if (slot.item) load(slot, items.indexOf(slot.item));
    },
    setAwake(on) {
      awake = on;
    },
  };
}
