// The outdoor world for Trace: a road through a landscape, and the vehicles that carry the request along it.
// The landscape comes in three sceneries (desert, green hills, city), each in three lights (morning, dusk, night).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The road runs the length of the world, just in front of everything that stands beside it.
export const ROAD_Z = 3.5;
const ROAD_W = 1.9;
const AMBER = '#ffba19';
const PAPER = '#edece7';
const ease = (x) => x * x * (3 - 2 * x);
const span = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));

export const SCENERIES = [
  { id: 'desert', title: 'Desert' },
  { id: 'green', title: 'Green' },
  { id: 'city', title: 'City' },
];

// A small repeatable random number generator, so the landscape is the same on every visit.
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The light at each time of day, whatever the scenery. `sunAt` is where the sun stands, measured from what the camera looks at.
const LIGHT = {
  morning: { sun: '#fff0d6', sunPower: 3.1, sunAt: [-12, 21, -11], skyPower: 1.05, fill: 0.5, disc: 'rgba(255,251,238,', fogRange: [70, 250] },
  dusk: { sun: '#ffb27a', sunPower: 2.2, sunAt: [-17, 11, -19], skyPower: 0.62, fill: 0.55, disc: 'rgba(255,224,170,', fogRange: [48, 210] },
  night: { sun: '#a9bbff', sunPower: 1.5, sunAt: [-17, 14, -19], skyPower: 0.62, fill: 0.55, disc: 'rgba(232,238,255,', fogRange: [48, 210] },
};
const NIGHT_SKY = [[0, '#191b29'], [0.27, '#22273f'], [0.283, '#52639a'], [0.31, '#2f3a66'], [0.42, '#171d3a'], [1, '#070a14']];
// The colours of each scenery in each light: sky from the ground up, haze, the sky's and the ground's glow,
// the ground itself, the hills, the far ridge and the road.
const LOOKS = {
  desert: {
    morning: {
      sky: [[0, '#d8cbb2'], [0.27, '#e9dcc3'], [0.283, '#f7ead0'], [0.31, '#cfe1ea'], [0.4, '#a8cbe6'], [0.62, '#7db0dd'], [1, '#4f8fd0']],
      fog: '#ded5c3',
      above: '#c4dbff',
      below: '#d0b085',
      ground: '#d9b27c',
      hills: ['#cda56e', '#e6c38c'],
      ridge: ['#8b96a8', '#a4aab4'],
      asphalt: '#2a2b30',
    },
    dusk: {
      sky: [[0, '#3a2a30'], [0.27, '#5b3b3a'], [0.283, '#f2a660'], [0.3, '#d2714c'], [0.34, '#7a4a63'], [0.44, '#333456'], [0.66, '#151d36'], [1, '#0a0f1c']],
      fog: '#4a3338',
      above: '#8894bd',
      below: '#3a2a20',
      ground: '#75583e',
      hills: ['#6c5139', '#876544'],
      ridge: ['#3a2e44', '#4a3847'],
      asphalt: '#17181c',
    },
    night: { sky: NIGHT_SKY, fog: '#1e2134', above: '#5f6ea0', below: '#1a1c28', ground: '#75583e', hills: ['#6c5139', '#876544'], ridge: ['#3a2e44', '#4a3847'], asphalt: '#17181c' },
  },
  green: {
    morning: {
      sky: [[0, '#b7d0a6'], [0.27, '#cfe2c4'], [0.283, '#f0f4e0'], [0.31, '#d0e7f2'], [0.4, '#a6d0ee'], [0.62, '#77b3e6'], [1, '#4590dc']],
      fog: '#d5e2d6',
      above: '#c6e0ff',
      below: '#7fa35c',
      ground: '#7cae52',
      hills: ['#68a046', '#8ec466'],
      ridge: ['#7fa1b4', '#9bb8c4'],
      asphalt: '#2c2d32',
    },
    dusk: {
      sky: [[0, '#2a3028'], [0.27, '#414637'], [0.283, '#f4b06a'], [0.3, '#d97c57'], [0.34, '#7d5068'], [0.44, '#33385c'], [0.66, '#141d38'], [1, '#090f1e']],
      fog: '#403d3c',
      above: '#8a98c0',
      below: '#26301f',
      ground: '#48653c',
      hills: ['#3c5a31', '#557542'],
      ridge: ['#2c3548', '#3a4356'],
      asphalt: '#17181c',
    },
    night: { sky: NIGHT_SKY, fog: '#1b2330', above: '#5f6ea0', below: '#17201c', ground: '#48653c', hills: ['#3c5a31', '#557542'], ridge: ['#2c3548', '#3a4356'], asphalt: '#17181c' },
  },
  city: {
    morning: {
      sky: [[0, '#c9cdd2'], [0.27, '#d9dde0'], [0.283, '#f4ebd9'], [0.31, '#d5e3ee'], [0.4, '#b0cfe9'], [0.62, '#86b5e0'], [1, '#5896d4']],
      fog: '#d9dcdf',
      above: '#cfe0ff',
      below: '#a8a59c',
      ground: '#b6b3aa',
      fogRange: [42, 205],
      blocks: ['#ebe3d2', '#dcc8ac', '#cfd9e2', '#f0ebe1', '#d6b99b', '#c4ccd3'],
      ridge: ['#a3b0c6', '#bcc5d4'],
      asphalt: '#2c2d32',
      glow: 0,
    },
    dusk: {
      sky: [[0, '#2b2a33'], [0.27, '#3f3843'], [0.283, '#f0a268'], [0.3, '#cf6e55'], [0.34, '#7a4a68'], [0.44, '#2f335a'], [0.66, '#141b36'], [1, '#090e1c']],
      fog: '#3d3541',
      above: '#8590bb',
      below: '#2b2a30',
      ground: '#403f45',
      blocks: ['#3b3a44', '#4a4046', '#3a4150', '#4c4952', '#4d3f3e'],
      ridge: ['#2a2d44', '#383b54'],
      asphalt: '#15161a',
      glow: 1,
    },
    night: { sky: NIGHT_SKY, fog: '#1b1e30', above: '#5a69a0', below: '#191a22', ground: '#2c2d35', blocks: ['#272933', '#31333d'], ridge: ['#1c2036', '#272b45'], asphalt: '#131418', glow: 1.3 },
  },
};

// ---------- The landscape ----------
export function buildEnvironment(scene, lo, hi, kind = 'desert') {
  const rnd = random(7);
  const length = hi - lo + 320;
  const mid = (lo + hi) / 2;
  const left = lo - 160;
  const group = new THREE.Group();
  scene.add(group);
  // Each part of the scenery adds a function here that recolours it when the light changes.
  const recolour = [];

  // Sky: a tall cylinder that travels with the camera, dark overhead and glowing along the horizon.
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4;
  skyCanvas.height = 512;
  const skyMap = new THREE.CanvasTexture(skyCanvas);
  skyMap.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(
    new THREE.CylinderGeometry(300, 300, 200, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: skyMap, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false }),
  );
  sky.position.y = 44; // puts the horizon 28% of the way up the gradient
  sky.renderOrder = -10;
  const discCanvas = document.createElement('canvas');
  discCanvas.width = discCanvas.height = 256;
  const discMap = new THREE.CanvasTexture(discCanvas);
  discMap.colorSpace = THREE.SRGBColorSpace;
  const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discMap, fog: false, toneMapped: false, depthWrite: false, transparent: true }));
  disc.scale.setScalar(54);
  disc.position.set(0, 6, -285);
  group.add(sky, disc);
  scene.fog = new THREE.Fog('#4a3338', 48, 210);

  // The ground, with a faint pattern drawn for the scenery: wind ripples, patches of grass or paving joints.
  const pattern = document.createElement('canvas');
  pattern.width = pattern.height = 256;
  const pc = pattern.getContext('2d');
  pc.fillStyle = '#ffffff';
  pc.fillRect(0, 0, 256, 256);
  if (kind === 'desert') {
    pc.strokeStyle = 'rgba(60,40,25,0.07)';
    pc.lineWidth = 5;
    for (let y = -20; y < 280; y += 13) {
      pc.beginPath();
      for (let x = 0; x <= 256; x += 8) pc.lineTo(x, y + Math.sin((x / 256) * Math.PI * 2) * 5 + Math.sin((x / 256) * Math.PI * 6) * 2);
      pc.stroke();
    }
  } else if (kind === 'green') {
    const spot = random(3);
    for (let i = 0; i < 90; i++) {
      pc.fillStyle = spot() < 0.5 ? 'rgba(20,50,15,0.07)' : 'rgba(255,255,200,0.06)';
      const x = spot() * 256;
      const y = spot() * 256;
      const r = 8 + spot() * 26;
      // Drawn four times over, so each patch carries across the edges of the tile.
      for (const dx of [0, 256]) for (const dy of [0, 256]) {
        pc.beginPath();
        pc.ellipse(x - dx, y - dy, r * 1.6, r * 0.6, 0, 0, Math.PI * 2);
        pc.fill();
      }
    }
  } else {
    pc.strokeStyle = 'rgba(20,20,25,0.08)';
    pc.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      pc.beginPath();
      pc.moveTo(i, 0);
      pc.lineTo(i, 256);
      pc.moveTo(0, i);
      pc.lineTo(256, i);
      pc.stroke();
    }
  }
  const patternMap = new THREE.CanvasTexture(pattern);
  patternMap.colorSpace = THREE.SRGBColorSpace;
  patternMap.wrapS = patternMap.wrapT = THREE.RepeatWrapping;
  patternMap.repeat.set(length / 11, 42);
  patternMap.anisotropy = 8;
  const earth = new THREE.MeshStandardMaterial({ color: '#75583e', map: patternMap, roughness: 1, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(length, 460), earth);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(mid, 0, -170);
  ground.receiveShadow = true;
  group.add(ground);
  recolour.push((look) => earth.color.set(look.ground));

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const tint = new THREE.Color();
  const place = (mesh, i, x, y, z, sx, sy, sz, turn = 0) => {
    mesh.setMatrixAt(i, m4.compose(pos.set(x, y, z), q.setFromAxisAngle(up, turn), scl.set(sx, sy, sz)));
  };
  // Gives every copy in a mesh a shade from a run of colours, chosen once and kept through changes of light.
  const shaded = (mesh, which) => {
    const shades = Array.from({ length: mesh.count }, () => rnd());
    recolour.push((look) => {
      const palette = look[which].map((c) => new THREE.Color(c));
      shades.forEach((t, i) => {
        const at = t * (palette.length - 1);
        const from = Math.floor(at);
        mesh.setColorAt(i, tint.copy(palette[from]).lerp(palette[Math.min(from + 1, palette.length - 1)], at - from));
      });
      mesh.instanceColor.needsUpdate = true;
    });
  };
  const plain = (flatShading = false) => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading });
  // One shape made of coloured parts.
  const paint = (geo, color) => {
    const c = new THREE.Color(color);
    const n = geo.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo.toNonIndexed();
  };
  const parts = (...list) => mergeGeometries(list.map(([geo, color]) => paint(geo, color)));
  const moved = (geo, x, y, z) => geo.translate(x, y, z);
  const planted = (geo, spots) => {
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }), spots.length);
    spots.forEach(([x, z, s, turn], i) => place(mesh, i, x, 0, z, s, s, s, turn));
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  // Places for trees: small clumps scattered behind the road.
  const clumps = (every, near, depth, most) => {
    const spots = [];
    for (let i = 0; i < Math.round(length / every); i++) {
      const cx = left + rnd() * length;
      const cz = -near - rnd() * depth;
      const n = 1 + Math.floor(rnd() * most);
      for (let j = 0; j < n; j++) spots.push([cx + (rnd() - 0.5) * 5, cz - rnd() * 4, 0.85 + rnd() * 0.8, rnd() * 6]);
    }
    return spots;
  };

  // Hills roll away behind the road: dunes in the desert, meadows in the green. Each is the top of a wide, flattened ball.
  const hills = () => {
    const count = Math.round(length / 6);
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 12), plain(), count);
    for (let i = 0; i < count; i++) {
      const sz = 6 + rnd() * 14;
      const z = -(6.5 + sz) - rnd() * rnd() * 150;
      const sy = 0.9 + rnd() * 2.6 + (-z / 150) * 4;
      place(mesh, i, left + rnd() * length, -sy * 0.42, z, 11 + rnd() * 28, sy, sz, (rnd() - 0.5) * 0.5);
    }
    mesh.receiveShadow = true;
    group.add(mesh);
    shaded(mesh, 'hills');
  };
  // A far ridge of mountains.
  const mountains = () => {
    const count = Math.round(length / 9);
    const geo = new THREE.ConeGeometry(1, 1, 6);
    geo.translate(0, 0.5, 0);
    const mesh = new THREE.InstancedMesh(geo, plain(true), count);
    for (let i = 0; i < count; i++) {
      const r = 14 + rnd() * 24;
      place(mesh, i, left + rnd() * length, -0.5, -165 - rnd() * 45, r, 5 + rnd() * 10, r * 0.6, rnd() * 3);
    }
    group.add(mesh);
    shaded(mesh, 'ridge');
  };
  // A tree with a round crown, for the green hills and the city streets.
  const roundTree = () => {
    const crown = new THREE.IcosahedronGeometry(1.05, 1);
    crown.scale(1, 0.9, 1);
    return parts(
      [moved(new THREE.CylinderGeometry(0.09, 0.15, 1.7, 6), 0, 0.85, 0), '#4a3526'],
      [moved(crown, 0, 2.45, 0), '#4d8a3a'],
      [moved(new THREE.IcosahedronGeometry(0.7, 1), 0.55, 2.05, 0.3), '#427a33'],
      [moved(new THREE.IcosahedronGeometry(0.6, 1), -0.5, 2.9, -0.2), '#5c9a44'],
    );
  };

  if (kind === 'desert') {
    hills();
    mountains();
    // Date palms, in small clumps.
    const palm = [[moved(new THREE.CylinderGeometry(0.07, 0.14, 3.3, 6), 0, 1.65, 0), '#3d2d22']];
    for (let i = 0; i < 13; i++) {
      const high = i >= 9;
      const frond = new THREE.ConeGeometry(0.17, high ? 1.2 : 1.85, 4);
      frond.scale(1, 1, 0.2);
      frond.translate(0, high ? 0.6 : 0.92, 0);
      frond.rotateZ(-(high ? 0.55 : 1.2 + (i % 3) * 0.22));
      frond.rotateY((i / (high ? 4 : 9)) * Math.PI * 2 + (high ? 0.4 : 0));
      frond.translate(0, 3.25, 0);
      palm.push([frond, i % 2 ? '#34421f' : '#2b381c']);
    }
    planted(parts(...palm), clumps(15, 8, 30, 4));
    // Low scrub and stones.
    const count = Math.round(length / 2.4);
    const scrub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), plain(true), count);
    for (let i = 0; i < count; i++) {
      const s = 0.16 + rnd() * 0.42;
      const front = rnd() < 0.18;
      place(scrub, i, left + rnd() * length, s * 0.25, front ? ROAD_Z + 1.5 + rnd() * 3 : -4.5 - rnd() * 42, s * (1 + rnd()), s * 0.7, s, rnd() * 6);
      scrub.setColorAt(i, tint.set(rnd() < 0.55 ? '#4b4a2a' : '#5c4a35').multiplyScalar(0.8 + rnd() * 0.4));
    }
    scrub.castShadow = true;
    group.add(scrub);
  }

  if (kind === 'green') {
    hills();
    mountains();
    // Woods: firs and round-crowned trees, in clumps.
    const fir = parts(
      [moved(new THREE.CylinderGeometry(0.08, 0.12, 0.9, 6), 0, 0.45, 0), '#4a3526'],
      [moved(new THREE.ConeGeometry(0.95, 1.5, 7), 0, 1.45, 0), '#2c5a35'],
      [moved(new THREE.ConeGeometry(0.75, 1.3, 7), 0, 2.25, 0), '#32663c'],
      [moved(new THREE.ConeGeometry(0.5, 1.1, 7), 0, 3.0, 0), '#387243'],
    );
    planted(fir, clumps(13, 8, 34, 5));
    planted(roundTree(), clumps(16, 9, 30, 3));
    // Bushes, and wild flowers near the road.
    const count = Math.round(length / 2);
    const bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), plain(true), count);
    for (let i = 0; i < count; i++) {
      const s = 0.2 + rnd() * 0.5;
      const front = rnd() < 0.15;
      place(bushes, i, left + rnd() * length, s * 0.3, front ? ROAD_Z + 1.6 + rnd() * 3 : -4.5 - rnd() * 44, s * (1 + rnd() * 0.6), s * 0.75, s, rnd() * 6);
      bushes.setColorAt(i, tint.set(rnd() < 0.6 ? '#3f7a34' : '#4f8f3f').multiplyScalar(0.8 + rnd() * 0.4));
    }
    bushes.castShadow = true;
    const flowerCount = Math.round(length * 1.6);
    const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), plain(true), flowerCount);
    for (let i = 0; i < flowerCount; i++) {
      const front = rnd() < 0.3;
      place(flowers, i, left + rnd() * length, 0.07, front ? ROAD_Z + 1.2 + rnd() * 3.4 : -4 - rnd() * rnd() * 26, 0.07, 0.07, 0.07);
      flowers.setColorAt(i, tint.set(['#ffd24a', '#f6f2e6', '#ff9d5c', '#f6f2e6'][i % 4]));
    }
    // A field fence, well behind everything that stands beside the road.
    const wood = new THREE.MeshStandardMaterial({ color: '#7a6750', roughness: 0.95 });
    const postCount = Math.floor(length / 2.6);
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.95, 0.1), wood, postCount);
    for (let i = 0; i < postCount; i++) posts.setMatrixAt(i, m4.makeTranslation(left + i * 2.6, 0.47, -7));
    posts.castShadow = true;
    group.add(bushes, flowers, posts);
    for (const y of [0.42, 0.78]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.07, 0.05), wood);
      rail.position.set(mid, y, -6.95);
      group.add(rail);
    }
  }

  if (kind === 'city') {
    // Windows: one tile of glass for the walls, and one of lights that come on at dusk.
    const tile = (lit) => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const x = c.getContext('2d');
      const pick = random(lit ? 11 : 5);
      x.fillStyle = lit ? '#000000' : '#ffffff';
      x.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 6; col++) {
          const on = pick() < 0.46;
          x.fillStyle = lit ? (on ? (pick() < 0.7 ? '#ffd28a' : '#fff0d0') : '#000000') : '#9ba7b6';
          x.fillRect(col * 42.6 + 9, row * 64 + 14, 25, 36);
        }
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      return map;
    };
    const glass = tile(false);
    const lights = tile(true);
    const glowing = [];
    const walls = (repeatX, repeatY) => {
      const map = glass.clone();
      const emissiveMap = lights.clone();
      for (const t of [map, emissiveMap]) {
        t.repeat.set(repeatX, repeatY);
        t.needsUpdate = true;
      }
      const wall = new THREE.MeshStandardMaterial({ color: '#ffffff', map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.85 });
      glowing.push(wall);
      const roof = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
      // A box's faces come in the order right, left, top, bottom, front, back.
      return [wall, wall, roof, roof, wall, wall];
    };
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    // Low blocks fill the middle distance, in rows with streets between them.
    const lots = [];
    for (const [z, low, high] of [[-25, 2.8, 4.4], [-42, 3.2, 5], [-62, 3.6, 5.6], [-86, 4, 6.2], [-114, 4.2, 6.6], [-146, 4.6, 7.2]]) {
      for (let x = left; x < left + length; ) {
        const w = 5 + rnd() * 8;
        if (rnd() > 0.3) lots.push([x + w / 2, z - rnd() * 3, w, low + rnd() * (high - low), 5 + rnd() * 5]);
        x += w + 1.6 + rnd() * 4.5;
      }
    }
    const blocks = new THREE.InstancedMesh(box, walls(2, 1), lots.length);
    lots.forEach(([x, z, w, h, d], i) => place(blocks, i, x, 0, z, w, h, d));
    blocks.receiveShadow = true;
    shaded(blocks, 'blocks');
    // Towers stand along the horizon.
    const towerCount = Math.round(length / 7);
    const towers = new THREE.InstancedMesh(box, walls(1.5, 4), towerCount);
    for (let i = 0; i < towerCount; i++) {
      const w = 6 + rnd() * 7;
      place(towers, i, left + rnd() * length, 0, -172 - rnd() * 40, w, 7 + rnd() * rnd() * 30, w);
    }
    shaded(towers, 'ridge');
    group.add(blocks, towers);
    // Street trees and lamps, well behind everything that stands beside the road.
    const spots = [];
    for (let x = left; x < left + length; x += 9 + rnd() * 6) spots.push([x, -7 - rnd() * 1.5, 0.8 + rnd() * 0.5, rnd() * 6]);
    for (let x = left; x < left + length; x += 13 + rnd() * 12) spots.push([x, -13 - rnd() * 6, 0.9 + rnd() * 0.6, rnd() * 6]);
    planted(roundTree(), spots);
    const lampCount = Math.floor(length / 11);
    const lampGeo = mergeGeometries([moved(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 6), 0, 1.8, 0), moved(new THREE.BoxGeometry(0.06, 0.06, 0.9), 0, 3.6, 0.4)].map((g) => g.toNonIndexed()));
    const lamps = new THREE.InstancedMesh(lampGeo, new THREE.MeshStandardMaterial({ color: '#2a2b30', roughness: 0.6, metalness: 0.4 }), lampCount);
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffe2ac', toneMapped: false });
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), bulbMat, lampCount);
    for (let i = 0; i < lampCount; i++) {
      lamps.setMatrixAt(i, m4.makeTranslation(left + 4 + i * 11, 0, -5.6));
      bulbs.setMatrixAt(i, m4.makeTranslation(left + 4 + i * 11, 3.52, -4.8));
    }
    lamps.castShadow = true;
    group.add(lamps, bulbs);
    recolour.push((look) => {
      for (const wall of glowing) wall.emissiveIntensity = look.glow;
      bulbMat.color.set(look.glow ? '#ffe2ac' : '#8d8f96');
    });
    // Pavements beside the road.
    const paving = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
    for (const dz of [-ROAD_W / 2 - 0.75, ROAD_W / 2 + 0.75]) {
      const walk = new THREE.Mesh(new THREE.PlaneGeometry(length, 1.5), paving);
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(mid, 0.008, ROAD_Z + dz);
      walk.receiveShadow = true;
      group.add(walk);
    }
    recolour.push((look) => paving.color.set(look.ground).multiplyScalar(1.22));
  }

  // The road: asphalt, two edge lines and a dashed centre line. The lit part of the centre is the way travelled.
  const flat = (w, d, mat, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(mid, y, ROAD_Z);
    return m;
  };
  const asphalt = flat(length, ROAD_W, new THREE.MeshStandardMaterial({ color: '#17181c', roughness: 0.88 }), 0.012);
  asphalt.receiveShadow = true;
  group.add(asphalt);
  recolour.push((look) => asphalt.material.color.set(look.asphalt));
  const lineMat = new THREE.MeshBasicMaterial({ color: PAPER, transparent: true, opacity: 0.5, toneMapped: false });
  for (const dz of [-ROAD_W / 2 + 0.09, ROAD_W / 2 - 0.09]) {
    const edge = flat(length, 0.04, lineMat, 0.02);
    edge.position.z += dz;
    group.add(edge);
  }
  const dashCount = Math.floor(length / 1.8);
  const dashGeo = new THREE.PlaneGeometry(0.8, 0.05);
  dashGeo.rotateX(-Math.PI / 2);
  const dashes = new THREE.InstancedMesh(dashGeo, new THREE.MeshBasicMaterial({ color: PAPER, transparent: true, opacity: 0.32, toneMapped: false }), dashCount);
  for (let i = 0; i < dashCount; i++) dashes.setMatrixAt(i, m4.makeTranslation(mid - length / 2 + i * 1.8, 0.02, ROAD_Z));
  group.add(dashes);
  const route = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.075), new THREE.MeshBasicMaterial({ color: AMBER, toneMapped: false }));
  route.visible = false;
  group.add(route);

  let hour = null;
  return {
    // Keeps the sky behind the camera wherever it travels.
    follow(x) {
      sky.position.x = x;
      disc.position.x = x + 150;
    },
    // Lights the centre line from where the journey began to where the request is now.
    setRoute(from, to) {
      const len = to - from;
      route.visible = len > 0.05;
      route.scale.x = Math.max(len, 0.001);
      route.position.set(from + len / 2, 0.026, ROAD_Z);
    },
    // Paints the sky, haze and land for a time of day, and says what light goes with it.
    setHour(name) {
      const look = { ...LIGHT[name], ...LOOKS[kind][name] };
      if (name !== hour) {
        hour = name;
        const c = skyCanvas.getContext('2d');
        const g = c.createLinearGradient(0, 512, 0, 0);
        for (const [at, color] of look.sky) g.addColorStop(at, color);
        c.fillStyle = g;
        c.fillRect(0, 0, 4, 512);
        skyMap.needsUpdate = true;
        const d = discCanvas.getContext('2d');
        d.clearRect(0, 0, 256, 256);
        const glow = d.createRadialGradient(128, 128, 0, 128, 128, 128);
        glow.addColorStop(0, `${look.disc}1)`);
        glow.addColorStop(0.16, `${look.disc}0.95)`);
        glow.addColorStop(0.22, `${look.disc}0.3)`);
        glow.addColorStop(1, `${look.disc}0)`);
        d.fillStyle = glow;
        d.fillRect(0, 0, 256, 256);
        discMap.needsUpdate = true;
        scene.fog.color.set(look.fog);
        [scene.fog.near, scene.fog.far] = look.fogRange;
        for (const paintIt of recolour) paintIt(look);
      }
      return look;
    },
  };
}

// ---------- Vehicles ----------
const paintMat = () => new THREE.MeshStandardMaterial({ color: '#f5a914', roughness: 0.34, metalness: 0.3 });
const darkMat = new THREE.MeshStandardMaterial({ color: '#17171a', roughness: 0.6, metalness: 0.2 });
const glassMat = new THREE.MeshStandardMaterial({ color: '#0d1016', roughness: 0.12, metalness: 0.7 });
const tyreMat = new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.92 });
const steelMat = new THREE.MeshStandardMaterial({ color: '#b6b3aa', roughness: 0.35, metalness: 0.8 });
const clothMat = new THREE.MeshStandardMaterial({ color: '#26262b', roughness: 0.85 });
const lampMat = new THREE.MeshBasicMaterial({ color: '#fff3cf', toneMapped: false });
const tailMat = new THREE.MeshBasicMaterial({ color: '#ff4a36', toneMapped: false });
const amberLamp = new THREE.MeshBasicMaterial({ color: AMBER, toneMapped: false });
const paperMat = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.5 });

function solid(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
const rbox = (w, h, d, r, mat, x, y, z) => solid(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat, x, y, z);
// A rod between two points.
function rod(a, b, r, mat) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const m = solid(new THREE.CylinderGeometry(r, r, from.distanceTo(to), 8), mat);
  m.position.copy(from).lerp(to, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return m;
}
// A wheel that turns about the axle. The spokes make the turning visible.
function wheel(r, w, x, z, wheels) {
  const g = new THREE.Group();
  const tyre = new THREE.CylinderGeometry(r, r, w, 24);
  tyre.rotateX(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 18);
  hub.rotateX(Math.PI / 2);
  g.add(solid(tyre, tyreMat), solid(hub, steelMat));
  for (const turn of [0, Math.PI / 2]) {
    const spoke = solid(new THREE.BoxGeometry(r * 1.0, r * 0.16, w + 0.03), darkMat);
    spoke.rotation.z = turn;
    g.add(spoke);
  }
  g.position.set(x, r, z);
  wheels.push({ g, r });
  return g;
}

// All vehicles face +x and stand on y = 0.
function buildCar() {
  const g = new THREE.Group();
  const wheels = [];
  const paint = paintMat();
  g.add(
    rbox(2.36, 0.4, 1.02, 0.13, paint, 0, 0.45, 0),
    rbox(2.42, 0.12, 0.98, 0.05, darkMat, 0, 0.28, 0),
    rbox(1.22, 0.34, 0.9, 0.13, glassMat, -0.14, 0.8, 0),
    rbox(1.0, 0.07, 0.86, 0.03, paint, -0.16, 0.99, 0),
  );
  for (const z of [-0.34, 0.34]) g.add(solid(new THREE.BoxGeometry(0.05, 0.1, 0.22), lampMat, 1.17, 0.5, z), solid(new THREE.BoxGeometry(0.05, 0.08, 0.26), tailMat, -1.17, 0.52, z));
  for (const x of [-0.76, 0.78]) for (const z of [-0.49, 0.49]) g.add(wheel(0.24, 0.18, x, z, wheels));
  return { g, wheels, length: 2.4 };
}

function buildTruck() {
  const g = new THREE.Group();
  const wheels = [];
  const paint = paintMat();
  g.add(
    rbox(2.95, 0.16, 1.0, 0.05, darkMat, 0, 0.42, 0),
    // Cab, with a windscreen, side windows and a beacon.
    rbox(0.98, 0.92, 1.1, 0.13, paint, 0.94, 0.92, 0),
    rbox(0.06, 0.4, 0.94, 0.02, glassMat, 1.42, 1.08, 0),
    rbox(0.5, 0.34, 1.12, 0.02, glassMat, 0.98, 1.1, 0),
    solid(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 12), amberLamp, 0.94, 1.43, 0),
    // The bed, its low sides and a rack behind the cab.
    rbox(1.86, 0.08, 1.1, 0.03, darkMat, -0.52, 0.54, 0),
    rbox(1.86, 0.2, 0.05, 0.02, paint, -0.52, 0.68, 0.53),
    rbox(1.86, 0.2, 0.05, 0.02, paint, -0.52, 0.68, -0.53),
    rbox(0.05, 0.2, 1.1, 0.02, paint, -1.44, 0.68, 0),
    rod([0.38, 0.58, 0.5], [0.38, 1.5, 0.5], 0.03, steelMat),
    rod([0.38, 0.58, -0.5], [0.38, 1.5, -0.5], 0.03, steelMat),
    rod([0.38, 1.5, -0.5], [0.38, 1.5, 0.5], 0.03, steelMat),
    // The tools: a ladder on the rack, a toolbox, pipes, two cones and a shovel.
    rod([0.44, 1.56, 0.26], [-1.5, 0.84, 0.26], 0.025, steelMat),
    rod([0.44, 1.56, -0.02], [-1.5, 0.84, -0.02], 0.025, steelMat),
    rbox(0.5, 0.26, 0.34, 0.04, darkMat, -0.1, 0.71, -0.3),
    rbox(0.52, 0.06, 0.36, 0.02, paint, -0.1, 0.86, -0.3),
    rod([-0.4, 0.63, 0.38], [-1.38, 0.63, 0.38], 0.05, steelMat),
    rod([-0.4, 0.63, 0.27], [-1.38, 0.63, 0.27], 0.05, steelMat),
    rod([-0.4, 0.72, 0.325], [-1.38, 0.72, 0.325], 0.05, steelMat),
    rod([-0.5, 0.6, -0.1], [-1.4, 0.66, -0.36], 0.018, paperMat),
    rbox(0.2, 0.03, 0.16, 0.01, steelMat, -1.36, 0.665, -0.37),
  );
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    g.add(rod([0.36 - t * 1.78, 1.53 - t * 0.66, -0.02], [0.36 - t * 1.78, 1.53 - t * 0.66, 0.26], 0.016, steelMat));
  }
  for (const x of [-0.72, -0.98]) {
    const cone = solid(new THREE.ConeGeometry(0.1, 0.3, 12), new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.6 }), x, 0.73, -0.28 + (x + 0.72) * 0.6);
    g.add(cone, solid(new THREE.CylinderGeometry(0.065, 0.078, 0.05, 12), paperMat, cone.position.x, 0.72, cone.position.z));
  }
  for (const z of [-0.36, 0.36]) g.add(solid(new THREE.BoxGeometry(0.05, 0.11, 0.2), lampMat, 1.44, 0.62, z), solid(new THREE.BoxGeometry(0.05, 0.1, 0.16), tailMat, -1.48, 0.5, z));
  for (const x of [-0.92, 0.94]) for (const z of [-0.5, 0.5]) g.add(wheel(0.27, 0.2, x, z, wheels));
  return { g, wheels, length: 3 };
}

function buildScooter() {
  const g = new THREE.Group();
  const wheels = [];
  const paint = paintMat();
  const shield = rbox(0.09, 0.66, 0.38, 0.04, paint, 0.42, 0.6, 0);
  shield.rotation.z = -0.26;
  g.add(
    wheel(0.2, 0.1, -0.56, 0, wheels),
    wheel(0.2, 0.1, 0.6, 0, wheels),
    rbox(0.78, 0.07, 0.3, 0.03, darkMat, 0.02, 0.27, 0),
    rbox(0.62, 0.34, 0.34, 0.12, paint, -0.4, 0.5, 0),
    rbox(0.56, 0.08, 0.3, 0.035, clothMat, -0.34, 0.72, 0),
    shield,
    rbox(0.3, 0.07, 0.16, 0.03, paint, 0.6, 0.43, 0),
    rod([0.58, 0.24, 0], [0.4, 1.06, 0], 0.028, steelMat),
    rod([0.4, 1.06, -0.3], [0.4, 1.06, 0.3], 0.024, darkMat),
    solid(new THREE.SphereGeometry(0.075, 14, 10), lampMat, 0.5, 0.93, 0),
    solid(new THREE.BoxGeometry(0.04, 0.07, 0.18), tailMat, -0.72, 0.55, 0),
    // The box on the back carries the request.
    rbox(0.36, 0.34, 0.36, 0.05, darkMat, -0.74, 0.92, 0),
    rbox(0.37, 0.06, 0.37, 0.02, paint, -0.74, 0.99, 0),
    // The rider.
    solid(new THREE.CapsuleGeometry(0.15, 0.34, 6, 12), clothMat, -0.24, 1.08, 0),
    solid(new THREE.SphereGeometry(0.15, 18, 14), paperMat, -0.12, 1.53, 0),
    rbox(0.1, 0.09, 0.22, 0.03, glassMat, -0.0, 1.53, 0),
  );
  g.children[g.children.length - 3].rotation.z = -0.22;
  for (const z of [-0.14, 0.14]) {
    g.add(rod([-0.26, 0.82, z], [0.12, 0.7, z * 1.1], 0.06, clothMat), rod([0.12, 0.7, z * 1.1], [0.16, 0.33, z * 1.1], 0.05, clothMat));
    g.add(rod([-0.14, 1.3, z * 1.3], [0.38, 1.07, z * 1.9], 0.04, clothMat));
  }
  return { g, wheels, length: 1.6 };
}

// One roller-coaster car: a tub with two seats, a lap bar and a lamp on the nose.
export function buildCoasterCar(lead) {
  const g = new THREE.Group();
  const paint = paintMat();
  g.add(
    rbox(1.02, 0.34, 0.74, 0.12, paint, 0, 0.3, 0),
    rbox(0.8, 0.1, 0.56, 0.03, darkMat, -0.02, 0.45, 0),
    rbox(0.1, 0.36, 0.6, 0.04, clothMat, -0.4, 0.6, 0),
    rbox(0.1, 0.3, 0.6, 0.04, clothMat, 0.02, 0.56, 0),
    rod([0.3, 0.46, -0.3], [0.3, 0.72, -0.3], 0.02, steelMat),
    rod([0.3, 0.46, 0.3], [0.3, 0.72, 0.3], 0.02, steelMat),
    rod([0.3, 0.72, -0.3], [0.3, 0.72, 0.3], 0.024, steelMat),
  );
  for (const x of [-0.34, 0.34]) for (const z of [-0.2, 0.2]) g.add(solid(new THREE.SphereGeometry(0.07, 10, 8), darkMat, x, 0.08, z));
  if (lead) {
    const nose = rbox(0.34, 0.26, 0.6, 0.1, paint, 0.6, 0.27, 0);
    g.add(nose, solid(new THREE.SphereGeometry(0.07, 12, 10), lampMat, 0.77, 0.3, 0));
  } else g.add(solid(new THREE.BoxGeometry(0.03, 0.08, 0.3), tailMat, -0.52, 0.34, 0));
  return g;
}

// The vehicle on the road. It is one of three at a time, and changes from one to another on the move:
// it hops and makes a full turn, the new one takes over at the top of the hop behind a flash, and a
// ring spreads across the road underneath.
export function makeVehicle(haloMap) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const kinds = { car: buildCar(), truck: buildTruck(), scooter: buildScooter() };
  for (const k of Object.values(kinds)) body.add(k.g);
  const beam = new THREE.PointLight('#ffe2b0', 0, 7, 1.6);
  beam.position.set(1.9, 0.6, 0);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.75 }));
  flash.position.y = 0.7;
  flash.scale.setScalar(0.001);
  body.add(beam, flash);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1, 64),
    new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(body, ring);
  let lastX = null;
  return {
    root,
    // `from` and `to` are vehicle names, `mix` how far the change from one to the other has gone, `size` 0 to 1.
    set(position, from, to, mix, size) {
      const changing = from !== to && mix > 0 && mix < 1;
      for (const [name, k] of Object.entries(kinds)) {
        let s = 0;
        // Each stays close to full size: one squeezes a little on the way up, the other eases out on the way down.
        if (name === from) s = from === to ? 1 : mix < 0.5 ? 1 - 0.2 * ease(span(0.2, 0.5, mix)) : 0;
        if (name === to && from !== to) s = mix >= 0.5 ? 0.8 + 0.2 * ease(span(0.5, 0.8, mix)) : 0;
        k.g.visible = s * size > 0.002;
        k.g.scale.setScalar(Math.max(s * size, 0.001));
      }
      const hop = changing ? Math.sin(Math.PI * mix) : 0;
      root.visible = size > 0.002;
      root.position.set(position.x, 0, ROAD_Z);
      body.position.y = hop * 0.7;
      body.rotation.y = changing ? ease(mix) * Math.PI * 2 : 0;
      // The flash is brightest, and widest, at the moment one vehicle becomes the other.
      flash.scale.setScalar(Math.max(0.001, hop ** 3 * 4.2));
      ring.material.opacity = hop * 0.85;
      ring.scale.setScalar(0.7 + ease(mix) * 2.1);
      beam.intensity = 7 * size * (1 - hop);
      // Wheels turn with the distance covered.
      const moved = lastX === null ? 0 : position.x - lastX;
      lastX = position.x;
      for (const k of Object.values(kinds)) for (const w of k.wheels) w.g.rotation.z -= moved / w.r;
    },
  };
}
