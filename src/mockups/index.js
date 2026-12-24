// Index: one matte white phone beside the list of work. It turns toward the pointer,
// and spins round to show whichever project you point at.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { projects } from '../content.js';
import { createStage, runLoop, damp, prefersReducedMotion } from '../shared/stage.js';
import { PHONE, makeDevice, loadImage, cover, softShadow } from './devices.js';

const SERIF = 'Newsreader, Georgia, serif';
const SANS = '"Public Sans", system-ui, sans-serif';
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
const rows = [...document.querySelectorAll('.row')];
const caption = document.getElementById('caption');
const canvas = document.getElementById('phone');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
camera.position.set(0, 0, 9.4);
const stage = createStage(canvas, {
  onResize(width, height) {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  },
});

let show = () => {};

if (stage) {
  const { renderer } = stage;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(-3, 4, 6);
  scene.add(key);

  const clay = new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: 0.82, metalness: 0 });
  const phone = makeDevice(PHONE, clay, renderer.capabilities.getMaxAnisotropy());
  const rig = new THREE.Group();
  rig.add(phone.group);
  scene.add(rig);

  const shadow = softShadow(2.7, 3.9, 0.3);
  shadow.position.set(-0.22, -0.28, -0.7);
  scene.add(shadow);

  // What each project puts on the phone: its app screen, or a plain card if there isn't one.
  const images = {};
  const paint = (id) => {
    const p = byId[id];
    const c = phone.canvas.getContext('2d');
    const { width: W, height: H } = phone.canvas;
    const shot = images[id]?.phone;
    if (shot) {
      cover(c, shot, 0, 0, W, H);
    } else {
      c.fillStyle = '#fbfbf9';
      c.fillRect(0, 0, W, H);
      let y = 210;
      const site = images[id]?.browser;
      if (site) {
        const h = Math.round(((W - 88) * site.height) / site.width);
        c.save();
        c.beginPath();
        c.roundRect(44, y, W - 88, h, 18);
        c.clip();
        c.drawImage(site, 44, y, W - 88, h);
        c.restore();
        y += h + 70;
      } else y = 420;
      c.fillStyle = '#121212';
      c.font = `500 78px ${SERIF}`;
      c.textBaseline = 'alphabetic';
      for (const word of wrap(c, p.name, W - 88)) {
        c.fillText(word, 44, y + 60);
        y += 84;
      }
      c.fillStyle = '#5c5c5a';
      c.font = `400 30px ${SANS}`;
      for (const line of wrap(c, p.kind, W - 88)) {
        c.fillText(line, 44, y + 48);
        y += 42;
      }
    }
    phone.texture.needsUpdate = true;
  };
  const wrap = (c, text, max) => {
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return line ? [...lines, line] : lines;
  };

  let current = null; // on screen now
  let wanted = null; // asked for
  let turns = 0; // full spins asked for so far
  let angle = 0;
  show = (id) => {
    if (id === wanted) return;
    wanted = id;
    if (current === null || prefersReducedMotion()) {
      current = id;
      paint(id);
    } else turns += 1;
  };

  Promise.all([
    document.fonts?.load(`500 78px ${SERIF}`),
    document.fonts?.load(`400 30px ${SANS}`),
    ...projects.map(async (p) => {
      const [shot, site] = await Promise.all([loadImage(p.phoneScreen), loadImage(p.screen)]);
      images[p.id] = { phone: shot, browser: site };
    }),
  ]).then(() => current && paint(current));

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  });

  runLoop(canvas, (dt, time) => {
    const still = prefersReducedMotion();
    pointer.x = damp(pointer.x, still ? 0 : pointer.tx, 4, dt);
    pointer.y = damp(pointer.y, still ? 0 : pointer.ty, 4, dt);

    // Never queue more than one spin: skip whole turns nobody would see.
    const goal = turns * Math.PI * 2;
    if (goal - angle > Math.PI * 2) angle += Math.floor((goal - angle) / (Math.PI * 2)) * Math.PI * 2;
    const before = angle;
    angle = damp(angle, goal, 7, dt);
    // The screen changes while the phone's back is to the room.
    const flip = goal - Math.PI;
    if (wanted !== current && (before < flip ? angle >= flip : goal - angle < Math.PI)) {
      current = wanted;
      paint(current);
    }

    rig.rotation.set(0.12 + pointer.y * 0.16, -0.36 + pointer.x * 0.3 + angle, 0.035);
    rig.position.y = still ? 0 : Math.sin(time * 0.8) * 0.05;
    renderer.render(scene, camera);
  });
} else {
  canvas.hidden = true;
  caption.hidden = true;
}

function choose(row) {
  for (const r of rows) r.classList.toggle('is-on', r === row);
  const p = byId[row.dataset.project];
  caption.textContent = `On the phone: ${p.name}.`;
  show(p.id);
}
for (const row of rows) {
  row.addEventListener('pointerenter', () => choose(row));
  row.addEventListener('focus', () => choose(row));
  row.addEventListener('click', (e) => {
    e.preventDefault();
    choose(row);
  });
}
choose(rows.find((r) => r.dataset.project === 'myskilldb') ?? rows[0]);
