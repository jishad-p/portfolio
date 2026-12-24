// Listing: the "Preview" row as a carousel of 3D devices. Drag it, use the arrows, or let it turn by itself.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { projects } from '../content.js';
import { createStage, runLoop, damp, prefersReducedMotion } from '../shared/stage.js';
import { PHONE, BROWSER, makeDevice, loadImage, paintPhone, paintBrowser, softShadow } from './devices.js';

const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
// The order on the carousel: phones and browser windows take turns.
const slides = [
  { id: 'myskilldb', device: 'phone', note: 'Android and iOS apps' },
  { id: 'changan', device: 'browser', note: 'Website for a car brand', address: 'changan.ae' },
  { id: 'sinca', device: 'phone', note: 'Food-ordering app' },
  { id: 'cassie', device: 'browser', note: 'Online store, Dubai', address: 'cassieperfumes.com' },
  { id: 'alhind', device: 'phone', note: 'Flight-booking app' },
  { id: 'binhilal', device: 'browser', note: 'Corporate website', address: 'binhilal.ae' },
  { id: 'ateit', device: 'phone', note: 'Food redistribution platform' },
  { id: 'myskilldb', device: 'browser', note: 'The web platform behind the apps', address: 'myskilldb.com' },
];
const COUNT = slides.length;
const SPACING = 3.3;

const canvas = document.getElementById('stage');
const caption = document.getElementById('caption');
const frame = document.getElementById('carousel');

let target = 0; // which slide should be in front; may run past COUNT, it wraps
let touched = 0; // time of the last human input
const label = () => {
  const s = slides[((Math.round(target) % COUNT) + COUNT) % COUNT];
  caption.replaceChildren(
    Object.assign(document.createElement('strong'), { textContent: byId[s.id].name }),
    document.createElement('br'),
    Object.assign(document.createElement('span'), { textContent: s.note }),
  );
};
const step = (by) => {
  target = Math.round(target) + by;
  touched = performance.now();
  label();
};
document.getElementById('prev').addEventListener('click', () => step(-1));
document.getElementById('next').addEventListener('click', () => step(1));
frame.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
const stage = createStage(canvas, {
  onResize(width, height) {
    camera.aspect = width / height;
    // On a narrow screen step back so the front device still fits.
    camera.position.set(0, 0.25, Math.max(11.5, 6.4 / camera.aspect + 3));
    camera.lookAt(0, -0.05, 0);
    camera.updateProjectionMatrix();
  },
});

if (stage) {
  const { renderer } = stage;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  const key = new THREE.DirectionalLight('#ffffff', 1.8);
  key.position.set(-4, 5, 8);
  scene.add(key);

  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const graphite = new THREE.MeshPhysicalMaterial({ color: '#15171b', metalness: 0.75, roughness: 0.28, clearcoat: 0.6 });
  const aluminium = new THREE.MeshPhysicalMaterial({ color: '#e4e6ea', metalness: 0.55, roughness: 0.32 });

  const items = slides.map((slide) => {
    const isPhone = slide.device === 'phone';
    const device = makeDevice(isPhone ? PHONE : BROWSER, isPhone ? graphite : aluminium, anisotropy);
    const holder = new THREE.Group();
    const shadow = softShadow(isPhone ? 2.4 : 5.4, 1.1, 0.5);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.72;
    holder.add(device.group, shadow);
    scene.add(holder);
    const p = byId[slide.id];
    loadImage(isPhone ? p.phoneScreen : p.screen).then((img) => {
      if (!img) return;
      if (isPhone) paintPhone(device, img);
      else paintBrowser(device, img, slide.address, '"Hanken Grotesk", system-ui, sans-serif');
    });
    if (!isPhone) paintBrowser(device, null, slide.address);
    return { holder, device, isPhone };
  });

  // Dragging turns the carousel; a short drag still lands on a whole slide.
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, from: target };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    target = drag.from - (e.clientX - drag.x) / 260;
    touched = performance.now();
  });
  const release = () => {
    if (!drag) return;
    drag = null;
    target = Math.round(target);
    canvas.classList.remove('is-dragging');
    label();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  let hover = false;
  frame.addEventListener('pointerenter', () => (hover = true));
  frame.addEventListener('pointerleave', () => (hover = false));

  let pos = 0;
  let sinceTurn = 0;
  runLoop(canvas, (dt, time) => {
    const still = prefersReducedMotion();
    // Left alone, it shows the next project every few seconds.
    sinceTurn += dt;
    if (!still && !drag && !hover && performance.now() - touched > 5000 && sinceTurn > 3.4) {
      target = Math.round(target) + 1;
      sinceTurn = 0;
      label();
    }
    pos = still ? target : damp(pos, target, 6, dt);

    for (const [i, item] of items.entries()) {
      // Distance from the front slot, wrapped so the row is endless.
      let d = (((i - pos) % COUNT) + COUNT) % COUNT;
      if (d > COUNT / 2) d -= COUNT;
      const side = Math.min(Math.abs(d), 1);
      const far = Math.abs(d);
      item.holder.visible = far < 3.2;
      item.holder.position.set(d * SPACING * (1 - 0.06 * far), 0, -far * 1.5 - side * 0.4);
      item.holder.rotation.y = -Math.sign(d) * side * 0.72;
      const scale = (item.isPhone ? 1.1 : 0.98) * (1 - Math.min(far, 3) * 0.07);
      item.holder.scale.setScalar(scale);
      item.device.group.position.y = still ? 0 : Math.sin(time * 0.9 + i) * 0.035 * (1 - side);
    }
    renderer.render(scene, camera);
  });
} else {
  canvas.hidden = true;
}

label();
