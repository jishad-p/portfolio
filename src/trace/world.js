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

// Smooth one-dimensional noise, for the outline of far hills.
function wavy(seed) {
  const r = random(seed);
  const points = Array.from({ length: 512 }, () => r());
  const at = (x) => {
    const i = Math.floor(x);
    const a = points[((i % 512) + 512) % 512];
    const b = points[(((i + 1) % 512) + 512) % 512];
    return a + (b - a) * ease(x - i);
  };
  return (x) => at(x) * 0.55 + at(x * 2.3 + 17) * 0.28 + at(x * 5.1 + 41) * 0.17;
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
      sky: [[0, '#a9cc96'], [0.27, '#cfe6d6'], [0.283, '#e3f3fc'], [0.3, '#bfe0f8'], [0.36, '#8cc5f2'], [0.5, '#58a5e8'], [0.72, '#3585da'], [1, '#2470cc']],
      fog: '#cfe3ee',
      fogRange: [85, 270],
      above: '#bcdcff',
      below: '#6f9a4e',
      ground: '#7aa651',
      hills: ['#5f9440', '#7fb357', '#96c066', '#6ea24a', '#89b65a'],
      ridge: ['#4f8660', '#7ba59c', '#a9c8dc'],
      cloud: '#ffffff',
      cloudPower: 0.96,
      shoulder: '#a79e8a',
      asphalt: '#3a3b40',
    },
    dusk: {
      sky: [[0, '#2a3028'], [0.27, '#414637'], [0.283, '#f4b06a'], [0.3, '#d97c57'], [0.34, '#7d5068'], [0.44, '#33385c'], [0.66, '#141d38'], [1, '#090f1e']],
      fog: '#403d3c',
      above: '#8a98c0',
      below: '#26301f',
      ground: '#48653c',
      hills: ['#3c5a31', '#4c6b3b', '#557542', '#43613a'],
      ridge: ['#232f26', '#2c3548', '#444b68'],
      cloud: '#f3ab8c',
      cloudPower: 0.6,
      shoulder: '#4c463d',
      asphalt: '#17181c',
    },
    night: {
      sky: NIGHT_SKY,
      fog: '#1b2330',
      above: '#5f6ea0',
      below: '#17201c',
      ground: '#48653c',
      hills: ['#3c5a31', '#4c6b3b', '#557542', '#43613a'],
      ridge: ['#141d17', '#1c2436', '#2a3352'],
      cloud: '#3b476e',
      cloudPower: 0.55,
      shoulder: '#34322e',
      asphalt: '#17181c',
    },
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
    // Grass: soft patches of lighter and darker growth, then thousands of short blades over them.
    const spot = random(3);
    for (let i = 0; i < 60; i++) {
      pc.fillStyle = spot() < 0.5 ? 'rgba(20,60,15,0.06)' : 'rgba(240,255,170,0.07)';
      const x = spot() * 256;
      const y = spot() * 256;
      const r = 10 + spot() * 30;
      // Drawn four times over, so each patch carries across the edges of the tile.
      for (const dx of [0, 256]) for (const dy of [0, 256]) {
        pc.beginPath();
        pc.ellipse(x - dx, y - dy, r * 1.5, r * 0.7, 0, 0, Math.PI * 2);
        pc.fill();
      }
    }
    pc.lineWidth = 1;
    for (let i = 0; i < 5200; i++) {
      const x = spot() * 256;
      const y = spot() * 256;
      pc.strokeStyle = ['rgba(25,70,20,0.2)', 'rgba(235,250,160,0.2)', 'rgba(60,110,40,0.18)', 'rgba(255,255,255,0.12)'][i % 4];
      pc.beginPath();
      pc.moveTo(x, y);
      pc.lineTo(x + (spot() - 0.5) * 3, y - 2 - spot() * 4);
      pc.stroke();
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
  patternMap.repeat.set(length / (kind === 'green' ? 5 : 11), kind === 'green' ? 92 : 42);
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
    return geo.index ? geo.toNonIndexed() : geo;
  };
  const parts = (...list) => mergeGeometries(list.map(([geo, color]) => paint(geo, color)));
  const moved = (geo, x, y, z) => geo.translate(x, y, z);
  // Plants copies of one shape. `ground` gives the height of the land under each, and `varied` gives each its own cast of green.
  const planted = (geo, spots, { ground, varied, shadows = true, twoSided = false } = {}) => {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, side: twoSided ? THREE.DoubleSide : THREE.FrontSide });
    const mesh = new THREE.InstancedMesh(geo, material, spots.length);
    spots.forEach(([x, z, s, turn], i) => {
      place(mesh, i, x, ground ? ground(x, z) - 0.05 : 0, z, s, s, s, turn);
      if (varied) mesh.setColorAt(i, tint.setRGB(0.84 + rnd() * 0.24, 0.88 + rnd() * 0.18, 0.78 + rnd() * 0.26));
    });
    mesh.castShadow = shadows;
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
    const list = [];
    for (let i = 0; i < count; i++) {
      const sz = 6 + rnd() * 14;
      const z = -(6.5 + sz) - rnd() * rnd() * 150;
      const sy = 0.9 + rnd() * 2.6 + (-z / 150) * 4;
      const hill = [left + rnd() * length, -sy * 0.42, z, 11 + rnd() * 28, sy, sz, (rnd() - 0.5) * 0.5];
      place(mesh, i, ...hill);
      list.push(hill);
    }
    mesh.receiveShadow = true;
    group.add(mesh);
    shaded(mesh, 'hills');
    return list;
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
    const land = hills();
    // How high the ground stands at a point: the top of the tallest hill there, or the flat field.
    const heightAt = (x, z) => {
      let top = 0;
      for (const [cx, cy, cz, sx, sy, sz, turn] of land) {
        const dx = x - cx;
        const dz = z - cz;
        if (Math.abs(dx) > sx + sz || Math.abs(dz) > sx + sz) continue;
        const u = (dx * Math.cos(turn) - dz * Math.sin(turn)) / sx;
        const w = (dx * Math.sin(turn) + dz * Math.cos(turn)) / sz;
        const inside = 1 - u * u - w * w;
        if (inside > 0) top = Math.max(top, cy + sy * Math.sqrt(inside));
      }
      return top;
    };
    const onLand = { ground: heightAt, varied: true };
    const mixed = (from, to, t) => new THREE.Color(from).lerp(new THREE.Color(to), Math.min(1, Math.max(0, t)));

    // Far ranges: three outlines, each paler than the one in front. They are kept low, so the sky shows above them.
    [[-150, 1.8, 4.4, 21], [-186, 3, 6.4, 22], [-226, 4.6, 9, 23]].forEach(([z, base, amp, seed], layer) => {
      const steps = Math.round(length / 2.5);
      const geo = new THREE.PlaneGeometry(length, 1, steps, 1);
      const p = geo.attributes.position;
      const outline = wavy(seed);
      for (let i = 0; i <= steps; i++) {
        p.setY(i, base + amp * outline((i / steps) * length * 0.016));
        p.setY(i + steps + 1, -3);
      }
      const colour = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
      const range = new THREE.Mesh(geo, colour);
      range.position.set(mid, 0, z);
      group.add(range);
      recolour.push((look) => colour.color.set(look.ridge[layer]));
    });

    // Clouds, low over the far ranges.
    const cloudMaps = [5, 9].map((seed) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const x = c.getContext('2d');
      const r = random(seed);
      for (let i = 0; i < 11; i++) {
        const cx = 50 + r() * 156;
        const cy = 76 - r() * 30 - (1 - Math.abs(cx - 128) / 90) * 12;
        const size = 24 + r() * 26;
        const puff = x.createRadialGradient(cx, cy, 0, cx, cy, size);
        puff.addColorStop(0, 'rgba(255,255,255,0.95)');
        puff.addColorStop(0.55, 'rgba(255,255,255,0.6)');
        puff.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = puff;
        x.fillRect(0, 0, 256, 128);
      }
      // A flat underside, the way real cumulus sits on the air below it.
      x.globalCompositeOperation = 'destination-out';
      const under = x.createLinearGradient(0, 78, 0, 104);
      under.addColorStop(0, 'rgba(0,0,0,0)');
      under.addColorStop(1, 'rgba(0,0,0,1)');
      x.fillStyle = under;
      x.fillRect(0, 78, 256, 50);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      return map;
    });
    const cloudMats = cloudMaps.map((map) => new THREE.SpriteMaterial({ map, fog: false, depthWrite: false, transparent: true, toneMapped: false }));
    for (let i = 0; i < Math.round(length / 34); i++) {
      const cloud = new THREE.Sprite(cloudMats[i % 2]);
      const w = 42 + rnd() * 46;
      cloud.scale.set(w, w * 0.42, 1);
      cloud.position.set(left - 60 + rnd() * (length + 120), 11 + rnd() * 13, -262 - rnd() * 22);
      cloud.renderOrder = -5;
      group.add(cloud);
    }
    recolour.push((look) => {
      for (const m of cloudMats) {
        m.color.set(look.cloud);
        m.opacity = look.cloudPower;
      }
    });

    // A broad-leaved tree: a trunk, a few boughs, and a crown built from many small clusters of leaves.
    const leafy = (seed, rx, ry, cy, count, greens, bark) => {
      const r = random(seed);
      const list = [[moved(new THREE.CylinderGeometry(0.09 * rx, 0.2, cy, 8), 0, cy / 2, 0), bark]];
      for (let i = 0; i < 4; i++) {
        const bough = new THREE.CylinderGeometry(0.03, 0.075, ry * 0.9, 5);
        bough.translate(0, ry * 0.45, 0);
        bough.rotateZ(0.35 + r() * 0.5 * Math.min(1, rx));
        bough.rotateY(i * 1.6 + r());
        bough.translate(0, cy - ry * 0.8, 0);
        list.push([bough, bark]);
      }
      for (let i = 0; i < count; i++) {
        const around = r() * Math.PI * 2;
        const up = r() * 2 - 1;
        const out = 0.5 + r() * 0.55;
        const wide = Math.sqrt(1 - up * up);
        const leaf = new THREE.IcosahedronGeometry((0.3 + r() * 0.26) * Math.min(1.25, 0.6 + rx * 0.5), 1);
        leaf.scale(1, 0.78 + r() * 0.3, 1);
        leaf.rotateX(r() * 6);
        leaf.rotateY(r() * 6);
        leaf.translate(Math.cos(around) * wide * rx * out, cy + up * ry * out, Math.sin(around) * wide * rx * out);
        // Leaves near the top catch the light; those underneath are in shade.
        list.push([leaf, mixed(greens[0], greens[1], 0.5 + up * 0.45 + (r() - 0.5) * 0.35)]);
      }
      return parts(...list);
    };
    // A fir: a straight trunk and eight skirts of boughs with ragged edges, darker towards the ground.
    const fir = (seed) => {
      const r = random(seed);
      const list = [[moved(new THREE.CylinderGeometry(0.06, 0.13, 1.5, 7), 0, 0.75, 0), '#473524']];
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const bough = new THREE.ConeGeometry(1.15 * (1 - t * 0.82), 0.98, 12, 1, true);
        const p = bough.attributes.position;
        for (let j = 0; j < p.count; j++) {
          if (p.getY(j) > 0) continue;
          const long = Math.round((Math.atan2(p.getZ(j), p.getX(j)) / (Math.PI * 2)) * 12 + 12) % 2 === 0;
          p.setXYZ(j, p.getX(j) * (long ? 1 : 0.72), p.getY(j) - (long ? 0.14 : 0), p.getZ(j) * (long ? 1 : 0.72));
        }
        bough.computeVertexNormals();
        bough.rotateY(r() * 6);
        bough.translate(0, 1.05 + i * 0.47, 0);
        list.push([bough, mixed('#1d4529', '#3f7c46', t * 0.8 + r() * 0.2)]);
      }
      return parts(...list);
    };
    // Woods beside the road: two shapes of each kind, so no two neighbours are the same tree.
    planted(leafy(31, 1.5, 1.25, 2.7, 24, ['#2f6a2c', '#74ae4a'], '#4b3828'), clumps(34, 9, 26, 2), onLand);
    planted(leafy(32, 1.25, 1.45, 3.0, 22, ['#356f33', '#86b657'], '#4b3828'), clumps(40, 10, 28, 2), onLand);
    planted(leafy(33, 0.55, 1.9, 3.1, 18, ['#3d7a35', '#9bc46a'], '#d8d3c4'), clumps(36, 9, 30, 3), onLand);
    planted(fir(41), clumps(22, 9, 32, 4), { ...onLand, twoSided: true });
    planted(fir(42), clumps(26, 10, 34, 3), { ...onLand, twoSided: true });
    // Woods on the hills beyond: simpler trees, a great many of them, standing on the slopes.
    const farFir = parts(
      [moved(new THREE.ConeGeometry(0.8, 2.6, 6), 0, 1.7, 0), '#28573a'],
      [moved(new THREE.ConeGeometry(0.55, 1.6, 6), 0, 2.9, 0), '#316a42'],
      [moved(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 5), 0, 0.25, 0), '#473524'],
    );
    const farLeaf = parts(
      [moved(new THREE.IcosahedronGeometry(1, 1), 0, 2.0, 0), '#3f7d36'],
      [moved(new THREE.IcosahedronGeometry(0.72, 1), 0.5, 1.6, 0.2), '#34702f'],
      [moved(new THREE.IcosahedronGeometry(0.6, 1), -0.45, 2.5, -0.2), '#55964a'],
      [moved(new THREE.CylinderGeometry(0.09, 0.13, 1.1, 5), 0, 0.55, 0), '#473524'],
    );
    const woods = [[], []];
    for (let i = 0; i < Math.round(length / 6.5); i++) {
      const cx = left + rnd() * length;
      const cz = -17 - rnd() * 128;
      const spread = 5 + rnd() * 9;
      const mostly = rnd() < 0.5 ? 0 : 1;
      for (let j = 0; j < 6 + rnd() * 14; j++) woods[rnd() < 0.8 ? mostly : 1 - mostly].push([cx + (rnd() - 0.5) * 2 * spread, cz + (rnd() - 0.5) * spread, 0.7 + rnd() * 0.9, rnd() * 6]);
    }
    planted(farFir, woods[0], { ...onLand, shadows: false });
    planted(farLeaf, woods[1], { ...onLand, shadows: false });

    // Tufts of long grass: thick along the near side of the road, thinning out across the fields.
    const blades = [];
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.ConeGeometry(0.03, 0.32 + (i % 3) * 0.09, 3, 1, true);
      blade.translate(0, 0.17, 0);
      blade.rotateZ(((i % 3) - 1) * 0.42);
      blade.rotateY(i * 1.05);
      blades.push([blade, i % 2 ? '#5b9639' : '#8cbc54']);
    }
    const tufts = [];
    for (let i = 0; i < Math.round(length * 5.5); i++) {
      const near = rnd() < 0.42;
      tufts.push([left + rnd() * length, near ? ROAD_Z + 1.12 + rnd() * rnd() * 6 : -4.2 - rnd() * rnd() * 34, 0.6 + rnd() * 0.9, rnd() * 6]);
    }
    planted(parts(...blades), tufts, { ...onLand, shadows: false, twoSided: true });
    // Bushes, and wild flowers in drifts.
    const count = Math.round(length / 2.2);
    const bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), plain(true), count);
    for (let i = 0; i < count; i++) {
      const s = 0.2 + rnd() * 0.5;
      const front = rnd() < 0.15;
      const x = left + rnd() * length;
      const z = front ? ROAD_Z + 1.8 + rnd() * 3 : -4.5 - rnd() * 44;
      place(bushes, i, x, heightAt(x, z) + s * 0.3, z, s * (1 + rnd() * 0.6), s * 0.75, s, rnd() * 6);
      bushes.setColorAt(i, tint.set(rnd() < 0.6 ? '#3f7a34' : '#4f8f3f').multiplyScalar(0.8 + rnd() * 0.4));
    }
    bushes.castShadow = true;
    const flowerCount = Math.round(length * 2.2);
    const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), plain(true), flowerCount);
    let drift = [0, 0];
    for (let i = 0; i < flowerCount; i++) {
      if (i % 14 === 0) drift = [left + rnd() * length, rnd() < 0.35 ? ROAD_Z + 1.4 + rnd() * 3 : -4.5 - rnd() * rnd() * 26];
      const x = drift[0] + (rnd() - 0.5) * 3.2;
      const z = drift[1] + (rnd() - 0.5) * 1.6;
      const s = 0.05 + rnd() * 0.04;
      place(flowers, i, x, heightAt(x, z) + 0.2 + rnd() * 0.12, z, s, s, s);
      flowers.setColorAt(i, tint.set(['#ffd24a', '#f6f2e6', '#ff9d5c', '#f6f2e6', '#c9a0e6'][Math.floor(i / 14) % 5]));
    }
    group.add(bushes, flowers);

    // The roadside: gravel shoulders, marker posts on the near side, and a line of poles and wires across the fields.
    const gravel = new THREE.MeshStandardMaterial({ color: '#a79e8a', roughness: 1 });
    for (const dz of [-ROAD_W / 2 - 0.2, ROAD_W / 2 + 0.2]) {
      const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.44), gravel);
      shoulder.rotation.x = -Math.PI / 2;
      shoulder.position.set(mid, 0.009, ROAD_Z + dz);
      shoulder.receiveShadow = true;
      group.add(shoulder);
    }
    recolour.push((look) => gravel.color.set(look.shoulder));
    const markers = [];
    for (let x = left; x < left + length; x += 7.5) markers.push([x, ROAD_Z + ROAD_W / 2 + 0.62, 1, 0]);
    planted(parts([moved(new THREE.BoxGeometry(0.08, 0.62, 0.05), 0, 0.31, 0), '#ece9df'], [moved(new THREE.BoxGeometry(0.085, 0.13, 0.055), 0, 0.47, 0), '#ff9a1f']), markers);
    const poles = [];
    for (let x = left; x < left + length; x += 21) poles.push([x, -10.5, 1, 0]);
    planted(
      parts(
        [moved(new THREE.CylinderGeometry(0.07, 0.1, 6.4, 7), 0, 3.2, 0), '#5a4a3a'],
        [moved(new THREE.BoxGeometry(0.09, 0.09, 1.3), 0, 6.05, 0), '#5a4a3a'],
        [moved(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6), 0, 6.17, 0.5), '#cfd6da'],
        [moved(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6), 0, 6.17, -0.5), '#cfd6da'],
      ),
      poles,
    );
    const wire = [];
    for (const [x] of poles)
      for (const dz of [-0.5, 0.5])
        for (let k = 0; k < 10; k++) {
          const sag = (t) => 6.24 - 0.62 * 4 * t * (1 - t);
          wire.push(x + (k / 10) * 21, sag(k / 10), -10.5 + dz, x + ((k + 1) / 10) * 21, sag((k + 1) / 10), -10.5 + dz);
        }
    const wires = new THREE.BufferGeometry();
    wires.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    group.add(new THREE.LineSegments(wires, new THREE.LineBasicMaterial({ color: '#2c2a28', transparent: true, opacity: 0.7 })));
    // A field fence, well behind everything that stands beside the road.
    const fence = [];
    for (let x = left; x < left + length; x += 2.6) fence.push([x, -7, 1, 0]);
    planted(parts([moved(new THREE.BoxGeometry(0.11, 1.0, 0.11), 0, 0.5, 0), '#7a6750'], [moved(new THREE.BoxGeometry(2.6, 0.08, 0.05), 1.3, 0.8, 0.04), '#84715a'], [moved(new THREE.BoxGeometry(2.6, 0.08, 0.05), 1.3, 0.44, 0.04), '#7d6a53']), fence);

    // In the fields: round bales of hay, and a farmhouse or a barn here and there.
    const bales = [];
    for (let i = 0; i < Math.round(length / 16); i++) bales.push([left + rnd() * length, -12 - rnd() * 34, 0.9 + rnd() * 0.3, rnd() * 3]);
    const bale = new THREE.CylinderGeometry(0.6, 0.6, 1.05, 14);
    bale.rotateZ(Math.PI / 2);
    planted(parts([moved(bale, 0, 0.6, 0), '#d9c27c']), bales, { ground: heightAt });
    const roof = (w, d, h, y) => {
      const g = new THREE.ConeGeometry(0.72, h, 4);
      g.rotateY(Math.PI / 4);
      g.scale(w, 1, d);
      return moved(g, 0, y + h / 2, 0);
    };
    const house = parts(
      [moved(new THREE.BoxGeometry(3.2, 2.1, 2.6), 0, 1.05, 0), '#f0e9db'],
      [roof(3.6, 3.0, 1.3, 2.1), '#a6533a'],
      [moved(new THREE.BoxGeometry(0.4, 0.9, 0.4), 0.9, 3.0, 0), '#b9684c'],
      [moved(new THREE.BoxGeometry(0.6, 1.1, 0.05), -0.5, 0.55, 1.31), '#5a4636'],
      [moved(new THREE.BoxGeometry(0.6, 0.6, 0.05), 0.75, 1.25, 1.31), '#6f8fa8'],
    );
    const barn = parts(
      [moved(new THREE.BoxGeometry(4.6, 2.8, 3.4), 0, 1.4, 0), '#9a3f31'],
      [roof(5.0, 3.8, 1.7, 2.8), '#4a4440'],
      [moved(new THREE.BoxGeometry(1.5, 1.9, 0.05), 0, 0.95, 1.71), '#e9e2d2'],
    );
    const homes = [[], []];
    for (let i = 0; i < Math.round(length / 70); i++) homes[i % 3 === 2 ? 1 : 0].push([left + 20 + rnd() * (length - 40), -26 - rnd() * 44, 0.9 + rnd() * 0.3, (rnd() - 0.5) * 0.9]);
    planted(house, homes[0], { ground: heightAt });
    planted(barn, homes[1], { ground: heightAt });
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
  // The asphalt has a fine grain, so the road reads as a surface and not a flat band.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 128;
  const gc = grain.getContext('2d');
  gc.fillStyle = '#ffffff';
  gc.fillRect(0, 0, 128, 128);
  const speck = random(13);
  for (let i = 0; i < 2600; i++) {
    gc.fillStyle = speck() < 0.6 ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.5)';
    gc.fillRect(speck() * 128, speck() * 128, 1, 1);
  }
  const grainMap = new THREE.CanvasTexture(grain);
  grainMap.colorSpace = THREE.SRGBColorSpace;
  grainMap.wrapS = grainMap.wrapT = THREE.RepeatWrapping;
  grainMap.repeat.set(length / 1.6, 1.2);
  const asphalt = flat(length, ROAD_W, new THREE.MeshStandardMaterial({ color: '#17181c', map: grainMap, roughness: 0.88 }), 0.012);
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
