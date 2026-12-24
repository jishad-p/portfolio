// Wall: a tilted wall of real project screens that drifts, leans toward the pointer,
// and lifts the screen you hover. Clicking a screen finds its row in the index below.
import * as THREE from 'three';
import { projects } from '../content.js';
import { createStage, runLoop, damp, roundedRect, fitUVs, prefersReducedMotion } from '../shared/stage.js';

const COLUMN = 3; // tile width
const GAP = 0.28;
const WIDE = COLUMN * (804 / 1400); // a website capture
const TALL = COLUMN * (1393 / 640); // a phone screen
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));

// What hangs in each column, top to bottom: [project, which screenshot].
const columns = [
  [['changan', 'screen'], ['myskilldb', 'phoneScreen'], ['ateit', 'screen'], ['sinca', 'phoneScreen'], ['binhilal', 'screen']],
  [['sinca', 'phoneScreen'], ['cassie', 'screen'], ['binhilal', 'screen'], ['alhind', 'phoneScreen'], ['myskilldb', 'screen']],
  [['myskilldb', 'screen'], ['alhind', 'phoneScreen'], ['changan', 'screen'], ['cassie', 'phoneScreen'], ['ateit', 'screen']],
  [['ateit', 'phoneScreen'], ['changan', 'screen'], ['myskilldb', 'phoneScreen'], ['cassie', 'screen'], ['binhilal', 'screen']],
  [['cassie', 'screen'], ['sinca', 'phoneScreen'], ['ateit', 'screen'], ['alhind', 'phoneScreen'], ['changan', 'screen']],
  [['alhind', 'phoneScreen'], ['binhilal', 'screen'], ['cassie', 'phoneScreen'], ['myskilldb', 'screen'], ['ateit', 'screen']],
];

const canvas = document.getElementById('wall');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(17, 1, 1, 200);
camera.position.set(0, 0, 46);

const stage = createStage(canvas, {
  onResize(width, height) {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  },
});

if (stage) {
  const { renderer } = stage;
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const textures = {};
  const textureFor = (src) => {
    if (!textures[src]) {
      const t = loader.load(src);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = anisotropy;
      textures[src] = t;
    }
    return textures[src];
  };

  // The wall leans back and turns, like a board laid on a desk.
  const wall = new THREE.Group();
  wall.rotation.order = 'XYZ';
  const REST = { x: THREE.MathUtils.degToRad(-52), z: THREE.MathUtils.degToRad(33) };
  wall.position.set(4.6, -0.4, 0);
  scene.add(wall);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  {
    const c = shadowCanvas.getContext('2d');
    c.filter = 'blur(10px)';
    c.fillStyle = 'rgba(17,19,24,0.55)';
    c.beginPath();
    c.roundRect(22, 22, 84, 84, 12);
    c.fill();
  }
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas);

  const tiles = [];
  const tracks = columns.map((items, n) => {
    const group = new THREE.Group();
    group.position.x = (n - (columns.length - 1) / 2) * (COLUMN + GAP);
    wall.add(group);
    let y = 0;
    for (const [id, key] of items) {
      const height = key === 'screen' ? WIDE : TALL;
      const face = new THREE.Mesh(
        fitUVs(new THREE.ShapeGeometry(roundedRect(COLUMN, height, 0.16), 12)),
        new THREE.MeshBasicMaterial({ map: textureFor(byId[id][key]) }),
      );
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(COLUMN * 1.3, height * 1.3),
        new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: 0.5 }),
      );
      const tile = new THREE.Group();
      tile.add(shadow, face);
      group.add(tile);
      face.userData.tile = tiles.length;
      tiles.push({ id, tile, face, shadow, height, at: y + height / 2, lift: 0, column: n });
      y += height + GAP;
    }
    return { group, length: y, offset: n * 1.7, speed: (n % 2 ? -1 : 1) * (0.32 + (n % 3) * 0.08) };
  });

  const pointer = new THREE.Vector2(0, 0);
  const lean = { x: 0, y: 0 };
  const raycaster = new THREE.Raycaster();
  let inside = false;
  let hovered = -1;

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    inside = true;
  });
  canvas.addEventListener('pointerleave', () => (inside = false));
  canvas.addEventListener('click', () => {
    if (hovered < 0) return;
    const row = document.getElementById(`row-${tiles[hovered].id}`);
    if (!row) return;
    row.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
    row.classList.add('is-found');
    setTimeout(() => row.classList.remove('is-found'), 1800);
  });

  runLoop(canvas, (dt) => {
    const still = prefersReducedMotion();
    lean.x = damp(lean.x, inside ? pointer.x : 0, 3, dt);
    lean.y = damp(lean.y, inside ? pointer.y : 0, 3, dt);
    wall.rotation.x = REST.x + (still ? 0 : lean.y * 0.06);
    wall.rotation.z = REST.z + (still ? 0 : lean.x * -0.05);

    for (const track of tracks) if (!still) track.offset += track.speed * dt;
    for (const t of tiles) {
      const track = tracks[t.column];
      // Wrap each tile around its column so the wall never runs out.
      const y = ((((t.at + track.offset) % track.length) + track.length) % track.length) - track.length / 2;
      t.lift = damp(t.lift, tiles[hovered] === t ? 1 : 0, 9, dt);
      t.tile.position.set(0, -y, 0);
      t.face.position.z = t.lift * 0.9;
      t.shadow.position.set(-0.28 - t.lift * 0.5, -0.34 - t.lift * 0.6, -0.02);
      t.shadow.material.opacity = 0.5 - t.lift * 0.12;
      t.shadow.scale.setScalar(1 + t.lift * 0.08);
    }

    scene.updateMatrixWorld();
    hovered = -1;
    if (inside) {
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(tiles.map((t) => t.face), false)[0];
      if (hit) hovered = hit.object.userData.tile;
    }
    canvas.style.cursor = hovered >= 0 ? 'pointer' : '';
    renderer.render(scene, camera);
  });
} else {
  canvas.hidden = true;
}
