// The outdoor world for Trace: a desert road at dusk, and the vehicles that carry the request along it.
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

// A small repeatable random number generator, so the landscape is the same on every visit.
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sky, haze, sand and light for each time of day. `sunAt` is where the sun stands, measured from what the camera looks at.
const HOURS = {
  morning: {
    sky: [[0, '#d8cbb2'], [0.27, '#e9dcc3'], [0.283, '#f7ead0'], [0.31, '#cfe1ea'], [0.4, '#a8cbe6'], [0.62, '#7db0dd'], [1, '#4f8fd0']],
    fog: '#ded5c3',
    fogRange: [70, 250],
    sun: '#fff0d6',
    sunPower: 3.1,
    sunAt: [-12, 21, -11],
    above: '#c4dbff',
    below: '#d0b085',
    skyPower: 1.05,
    fill: 0.5,
    disc: 'rgba(255,251,238,',
    sand: '#d9b27c',
    dunes: ['#cda56e', '#e6c38c'],
    peaks: ['#8b96a8', '#a4aab4'],
    asphalt: '#2a2b30',
  },
  dusk: {
    sky: [[0, '#3a2a30'], [0.27, '#5b3b3a'], [0.283, '#f2a660'], [0.3, '#d2714c'], [0.34, '#7a4a63'], [0.44, '#333456'], [0.66, '#151d36'], [1, '#0a0f1c']],
    fog: '#4a3338',
    fogRange: [48, 210],
    sun: '#ffb27a',
    sunPower: 2.2,
    sunAt: [-17, 11, -19],
    above: '#8894bd',
    below: '#3a2a20',
    skyPower: 0.62,
    fill: 0.55,
    disc: 'rgba(255,224,170,',
    sand: '#75583e',
    dunes: ['#6c5139', '#876544'],
    peaks: ['#3a2e44', '#4a3847'],
    asphalt: '#17181c',
  },
  night: {
    sky: [[0, '#191b29'], [0.27, '#22273f'], [0.283, '#52639a'], [0.31, '#2f3a66'], [0.42, '#171d3a'], [1, '#070a14']],
    fog: '#1e2134',
    fogRange: [48, 210],
    sun: '#a9bbff',
    sunPower: 1.5,
    sunAt: [-17, 14, -19],
    above: '#5f6ea0',
    below: '#1a1c28',
    skyPower: 0.62,
    fill: 0.55,
    disc: 'rgba(232,238,255,',
    sand: '#75583e',
    dunes: ['#6c5139', '#876544'],
    peaks: ['#3a2e44', '#4a3847'],
    asphalt: '#17181c',
  },
};

// ---------- The landscape ----------
export function buildEnvironment(scene, lo, hi) {
  const rnd = random(7);
  const length = hi - lo + 320;
  const mid = (lo + hi) / 2;
  const group = new THREE.Group();
  scene.add(group);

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

  // Sand, with faint wind ripples.
  const ripples = document.createElement('canvas');
  ripples.width = ripples.height = 256;
  const rc = ripples.getContext('2d');
  rc.fillStyle = '#ffffff';
  rc.fillRect(0, 0, 256, 256);
  rc.strokeStyle = 'rgba(60,40,25,0.07)';
  rc.lineWidth = 5;
  for (let y = -20; y < 280; y += 13) {
    rc.beginPath();
    for (let x = 0; x <= 256; x += 8) rc.lineTo(x, y + Math.sin((x / 256) * Math.PI * 2) * 5 + Math.sin((x / 256) * Math.PI * 6) * 2);
    rc.stroke();
  }
  const rippleMap = new THREE.CanvasTexture(ripples);
  rippleMap.colorSpace = THREE.SRGBColorSpace;
  rippleMap.wrapS = rippleMap.wrapT = THREE.RepeatWrapping;
  rippleMap.repeat.set(length / 11, 42);
  rippleMap.anisotropy = 8;
  const sand = new THREE.MeshStandardMaterial({ color: '#75583e', map: rippleMap, roughness: 1, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(length, 460), sand);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(mid, 0, -170);
  ground.receiveShadow = true;
  group.add(ground);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const tint = new THREE.Color();
  const place = (mesh, i, x, y, z, sx, sy, sz, turn = 0) => {
    mesh.setMatrixAt(i, m4.compose(pos.set(x, y, z), q.setFromAxisAngle(up, turn), scl.set(sx, sy, sz)));
  };

  // Dunes roll away behind the road. Each is the top of a wide, flattened ball.
  const duneCount = Math.round(length / 6);
  const duneShade = [];
  const dunes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }), duneCount);
  for (let i = 0; i < duneCount; i++) {
    const sz = 6 + rnd() * 14;
    const z = -(6.5 + sz) - rnd() * rnd() * 150;
    const sy = 0.9 + rnd() * 2.6 + (-z / 150) * 4;
    place(dunes, i, lo - 160 + rnd() * length, -sy * 0.42, z, 11 + rnd() * 28, sy, sz, (rnd() - 0.5) * 0.5);
    duneShade.push(rnd());
  }
  dunes.receiveShadow = true;
  group.add(dunes);

  // A far ridge of mountains.
  const peakCount = Math.round(length / 9);
  const peakGeo = new THREE.ConeGeometry(1, 1, 6);
  peakGeo.translate(0, 0.5, 0);
  const peakShade = [];
  const peaks = new THREE.InstancedMesh(peakGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }), peakCount);
  for (let i = 0; i < peakCount; i++) {
    const r = 14 + rnd() * 24;
    place(peaks, i, lo - 160 + rnd() * length, -0.5, -165 - rnd() * 45, r, 5 + rnd() * 10, r * 0.6, rnd() * 3);
    peakShade.push(rnd());
  }
  group.add(peaks);

  // Date palms, in small clumps. One merged shape, coloured by part.
  const paint = (geo, color) => {
    const c = new THREE.Color(color);
    const n = geo.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo.toNonIndexed();
  };
  const palmParts = [];
  const trunk = new THREE.CylinderGeometry(0.07, 0.14, 3.3, 6);
  trunk.translate(0, 1.65, 0);
  palmParts.push(paint(trunk, '#3d2d22'));
  for (let i = 0; i < 13; i++) {
    const high = i >= 9;
    const frond = new THREE.ConeGeometry(0.17, high ? 1.2 : 1.85, 4);
    frond.scale(1, 1, 0.2);
    frond.translate(0, high ? 0.6 : 0.92, 0);
    frond.rotateZ(-(high ? 0.55 : 1.2 + (i % 3) * 0.22));
    frond.rotateY((i / (high ? 4 : 9)) * Math.PI * 2 + (high ? 0.4 : 0));
    frond.translate(0, 3.25, 0);
    palmParts.push(paint(frond, i % 2 ? '#34421f' : '#2b381c'));
  }
  const palmGeo = mergeGeometries(palmParts);
  const clumps = Math.round(length / 15);
  const spots = [];
  for (let i = 0; i < clumps; i++) {
    const cx = lo - 160 + rnd() * length;
    const cz = -8 - rnd() * 30;
    const n = 1 + Math.floor(rnd() * 4);
    for (let j = 0; j < n; j++) spots.push([cx + (rnd() - 0.5) * 5, cz - rnd() * 4, 0.85 + rnd() * 0.8, rnd() * 6]);
  }
  const palms = new THREE.InstancedMesh(palmGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }), spots.length);
  spots.forEach(([x, z, s, turn], i) => place(palms, i, x, 0, z, s, s, s, turn));
  palms.castShadow = true;
  group.add(palms);

  // Low scrub and stones.
  const scrubCount = Math.round(length / 2.4);
  const scrub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }), scrubCount);
  for (let i = 0; i < scrubCount; i++) {
    const s = 0.16 + rnd() * 0.42;
    const front = rnd() < 0.18;
    place(scrub, i, lo - 160 + rnd() * length, s * 0.25, front ? ROAD_Z + 1.5 + rnd() * 3 : -4.5 - rnd() * 42, s * (1 + rnd()), s * 0.7, s, rnd() * 6);
    scrub.setColorAt(i, tint.set(rnd() < 0.55 ? '#4b4a2a' : '#5c4a35').multiplyScalar(0.8 + rnd() * 0.4));
  }
  scrub.castShadow = true;
  group.add(scrub);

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
    // Paints the sky, haze and sand for a time of day, and says what light goes with it.
    setHour(name) {
      const look = HOURS[name];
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
        sand.color.set(look.sand);
        asphalt.material.color.set(look.asphalt);
        const shade = (mesh, shades, [a, b]) => {
          const to = new THREE.Color(b);
          shades.forEach((t, i) => mesh.setColorAt(i, tint.set(a).lerp(to, t)));
          mesh.instanceColor.needsUpdate = true;
        };
        shade(dunes, duneShade, look.dunes);
        shade(peaks, peakShade, look.peaks);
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
