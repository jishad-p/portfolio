// Keys: twelve keycaps, one per tool. Press one and the list below shows what was built with it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { projects } from '../content.js';
import { createStage, runLoop, damp, prefersReducedMotion } from '../shared/stage.js';
import { softShadow } from './devices.js';

const everything = projects.map((p) => p.id);
// `projects` lists what the resume says was built with each tool.
const KEYS = [
  { id: 'flutter', label: 'Flutter', sub: 'app', lead: 'Built with', projects: ['nss', 'alhind', 'sinca', 'ateit'] },
  { id: 'dart', label: 'Dart', sub: 'app', lead: 'Built with', projects: ['nss', 'alhind', 'sinca', 'ateit'] },
  { id: 'next', label: 'Next.js', sub: 'web', lead: 'Built with', projects: ['ateit'] },
  { id: 'capacitor', label: 'Capacitor', sub: 'app', lead: 'Built with', projects: ['myskilldb'] },
  { id: 'django', label: 'Django', sub: 'api', lead: 'Built with', projects: ['nss', 'ateit'] },
  { id: 'dotnet', label: '.NET', sub: 'api', lead: 'Built with', projects: ['alhind'] },
  { id: 'postgres', label: 'Postgres', sub: 'data', lead: 'Built with', projects: ['nss', 'ateit'] },
  { id: 'jwt', label: 'JWT', sub: 'auth', lead: 'Secured with', projects: ['nss'] },
  { id: 'vercel', label: 'Vercel', sub: 'ship', lead: 'Hosted on', dark: true, projects: ['ateit'] },
  { id: 'play', label: 'Play', name: 'Google Play', sub: 'ship', lead: 'Published on', dark: true, projects: ['myskilldb', 'alhind'] },
  { id: 'appstore', label: 'App Store', sub: 'ship', lead: 'Published on', dark: true, projects: ['myskilldb', 'alhind', 'sinca'] },
  { id: 'all', label: 'All', name: 'everything', sub: 'work', lead: 'Show me', dark: true, projects: everything },
];
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));

const CREAM = new THREE.Color('#f3efe4');
const DARK = new THREE.Color('#2f3731');
const HOT = new THREE.Color('#ee5b34');
const PITCH = 1.02;
const MONO = '"Red Hat Mono", ui-monospace, monospace';

// ---------- The list under the keypad ----------
const lead = document.getElementById('tool-lead');
const name = document.getElementById('tool-name');
const count = document.getElementById('tool-count');
const cards = document.getElementById('tool-cards');

function el(tag, style, text) {
  const node = document.createElement(tag);
  if (style) node.style.cssText = style;
  if (text) node.textContent = text;
  return node;
}

function showTool(key) {
  lead.textContent = key.lead;
  name.textContent = key.name ?? key.label;
  count.textContent = `${key.projects.length} of ${projects.length} projects`;
  cards.replaceChildren(
    ...key.projects.map((id) => {
      const p = byId[id];
      const card = el('article');
      const src = p.phoneScreen ?? p.screen;
      if (src) {
        const img = el('img', 'display: block; width: 100%; aspect-ratio: 4 / 5; object-fit: cover; object-position: top; border-radius: 18px');
        img.src = src;
        img.alt = `${p.name} screen`;
        card.append(img);
      } else {
        card.append(
          el(
            'div',
            `display: flex; align-items: flex-end; aspect-ratio: 4 / 5; padding: 20px; box-sizing: border-box; border-radius: 18px; background: #C5D0C3; font-family: 'Red Hat Display', sans-serif; font-weight: 900; font-size: 30px; line-height: 1; color: #2B332D`,
            p.name,
          ),
        );
      }
      card.append(
        el('h3', `margin-top: 16px; font-family: 'Red Hat Display', sans-serif; font-size: 24px; line-height: 1.1; font-weight: 700`, p.name),
        el('p', 'margin-top: 6px', p.kind),
        el('p', 'margin-top: 4px; font-size: 14px; color: #47534A', p.where),
      );
      return card;
    }),
  );
}

// ---------- The keypad ----------
const canvas = document.getElementById('keys');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
const stage = createStage(canvas, {
  onResize(width, height) {
    camera.aspect = width / height;
    // Pull back on narrow canvases so the whole pad stays in view.
    const distance = Math.max(10.6, 9 / Math.min(camera.aspect, 1.4) + 3.6);
    camera.position.set(distance * 0.3, distance * 0.6, distance * 0.74);
    camera.lookAt(0, -0.15, 0.1);
    camera.updateProjectionMatrix();
  },
});

let selected = 0;
let select = (index) => {
  selected = index;
  showTool(KEYS[index]);
};

if (stage) {
  const { renderer } = stage;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;

  const sun = new THREE.DirectionalLight('#ffffff', 2.6);
  sun.position.set(-5, 7, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -5;
  sun.shadow.camera.right = sun.shadow.camera.top = 5;
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  scene.add(sun);

  const pad = new THREE.Group();
  pad.rotation.y = 0.3;
  scene.add(pad);

  const plate = new THREE.Mesh(
    new RoundedBoxGeometry(4 * PITCH + 0.5, 0.34, 3 * PITCH + 0.5, 5, 0.16),
    new THREE.MeshStandardMaterial({ color: '#1f2521', roughness: 0.75 }),
  );
  plate.position.y = -0.32;
  plate.receiveShadow = true;
  plate.castShadow = true;
  pad.add(plate);

  // A soft shadow on the desk, a little toward the viewer.
  const ground = softShadow(6, 4.4, 0.5);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0.2, -1.1, 0.7);
  scene.add(ground);

  // A keycap: a rounded block that narrows toward the top.
  const capGeo = new RoundedBoxGeometry(0.88, 0.46, 0.88, 5, 0.11);
  {
    const pos = capGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = (pos.getY(i) + 0.23) / 0.46;
      pos.setXYZ(i, pos.getX(i) * (1 - 0.17 * t), pos.getY(i), pos.getZ(i) * (1 - 0.17 * t));
    }
    capGeo.computeVertexNormals();
  }
  const legendGeo = new THREE.PlaneGeometry(0.58, 0.58);
  legendGeo.rotateX(-Math.PI / 2);

  const drawLegend = (key, c, ink, soft) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = ink;
    c.font = `700 ${key.label.length > 7 ? 46 : 58}px ${MONO}`;
    c.textBaseline = 'top';
    const words = key.label.split(' ');
    words.forEach((w, i) => c.fillText(w, 8, 12 + i * 60));
    c.font = `500 40px ${MONO}`;
    c.fillStyle = soft;
    c.textAlign = 'right';
    c.fillText(key.sub, 248, 200);
    c.textAlign = 'left';
  };

  const caps = KEYS.map((key, i) => {
    const group = new THREE.Group();
    group.position.set(((i % 4) - 1.5) * PITCH, 0, (Math.floor(i / 4) - 1) * PITCH);
    const base = key.dark ? DARK : CREAM;
    const material = new THREE.MeshStandardMaterial({ color: base.clone(), roughness: 0.52 });
    const cap = new THREE.Mesh(capGeo, material);
    cap.castShadow = true;
    cap.receiveShadow = true;
    cap.userData.key = i;

    const art = document.createElement('canvas');
    art.width = art.height = 256;
    const texture = new THREE.CanvasTexture(art);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const legend = new THREE.Mesh(legendGeo, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
    legend.position.y = 0.232;
    group.add(cap, legend);
    pad.add(group);
    return { key, group, cap, material, base, art, texture, down: 0, held: false, lit: 0, shownLit: -1 };
  });

  const repaint = (c) => {
    const on = c.lit > 0.5;
    const ink = on || !c.key.dark ? '#18201a' : '#f6f3ea';
    const soft = on ? '#4a1b0b' : c.key.dark ? '#d5dcd3' : '#47534a';
    drawLegend(c.key, c.art.getContext('2d'), ink, soft);
    c.texture.needsUpdate = true;
  };
  document.fonts?.load(`700 52px ${MONO}`).then(() => caps.forEach(repaint));

  // The same twelve choices as ordinary buttons, for keyboards and screen readers.
  const buttons = document.getElementById('key-buttons');
  buttons.append(
    ...KEYS.map((key, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${key.lead} ${key.name ?? key.label}`;
      b.addEventListener('click', () => select(i));
      return b;
    }),
  );

  const pointer = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  let inside = false;
  let hovered = -1;
  const aim = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    inside = true;
  };
  const pick = () => {
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(caps.map((c) => c.cap), false)[0];
    return hit ? hit.object.userData.key : -1;
  };
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerleave', () => {
    inside = false;
    caps.forEach((c) => (c.held = false));
  });
  canvas.addEventListener('pointerdown', (e) => {
    aim(e);
    scene.updateMatrixWorld();
    const i = pick();
    if (i >= 0) {
      caps[i].held = true;
      select(i);
    }
  });
  addEventListener('pointerup', () => caps.forEach((c) => (c.held = false)));

  const tilt = { x: 0, y: 0 };
  runLoop(canvas, (dt, time) => {
    const still = prefersReducedMotion();
    tilt.x = damp(tilt.x, inside && !still ? pointer.x : 0, 3, dt);
    tilt.y = damp(tilt.y, inside && !still ? pointer.y : 0, 3, dt);
    pad.rotation.y = 0.3 + tilt.x * 0.1;
    pad.rotation.x = tilt.y * -0.05;
    pad.position.y = still ? 0 : Math.sin(time * 0.9) * 0.03;

    scene.updateMatrixWorld();
    hovered = inside ? pick() : -1;
    canvas.style.cursor = hovered >= 0 ? 'pointer' : '';

    for (const [i, c] of caps.entries()) {
      // Held keys bottom out, the chosen key rests low, a hovered key dips a little.
      const target = c.held ? 0.2 : i === selected ? 0.12 : i === hovered ? 0.035 : 0;
      c.down = damp(c.down, target, c.held ? 30 : 14, dt);
      c.group.position.y = -c.down;
      c.lit = damp(c.lit, i === selected ? 1 : 0, 12, dt);
      c.material.color.copy(c.base).lerp(HOT, c.lit);
      const on = c.lit > 0.5 ? 1 : 0;
      if (on !== c.shownLit) {
        c.shownLit = on;
        repaint(c);
      }
    }
    renderer.render(scene, camera);
  });
} else {
  canvas.hidden = true;
  // Without WebGL the hidden buttons become the visible control.
  const buttons = document.getElementById('key-buttons');
  buttons.classList.remove('sr-only');
  buttons.append(
    ...KEYS.map((key, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = key.label;
      b.addEventListener('click', () => select(i));
      return b;
    }),
  );
}

select(0);
