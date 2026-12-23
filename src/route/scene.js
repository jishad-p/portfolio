// A dot-matrix globe that follows the career: Kozhikode first, then the flight across the Arabian Sea to Sharjah.
import * as THREE from 'three';
import { createStage, runLoop, damp, prefersReducedMotion } from '../shared/stage.js';
import landDots from './land-dots.json';

const rad = THREE.MathUtils.degToRad;

// Latitude and longitude to a point on the globe. Longitude 0 faces the camera, east is to the right.
function onGlobe(lat, lon, radius = 1) {
  const phi = rad(lat);
  const lambda = rad(lon);
  return new THREE.Vector3(
    radius * Math.cos(phi) * Math.sin(lambda),
    radius * Math.sin(phi),
    radius * Math.cos(phi) * Math.cos(lambda),
  );
}

function glowTexture(inner, outer) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.22, inner);
  g.addColorStop(0.3, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createGlobe(canvas, { places, views, colors, labels }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  const globe = new THREE.Group();
  globe.rotation.order = 'XYZ';
  scene.add(globe);

  let portrait = false;
  const stage = createStage(canvas, {
    onResize(width, height) {
      camera.aspect = width / height;
      portrait = width / height < 0.9;
      // Slide the whole picture: to the right on wide screens, up on tall ones.
      if (portrait) camera.setViewOffset(width, height, 0, height * 0.2, width, height);
      else camera.setViewOffset(width, height, -width * 0.23, 0, width, height);
      camera.updateProjectionMatrix();
    },
  });
  if (!stage) return null;
  const { renderer, size } = stage;

  // ---------- Sea ----------
  const sea = new THREE.Mesh(
    new THREE.SphereGeometry(0.994, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: { uCore: { value: new THREE.Color(colors.sea) }, uRim: { value: new THREE.Color(colors.rim) } },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCore;
        uniform vec3 uRim;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float edge = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.6);
          gl_FragColor = vec4(mix(uCore, uRim, edge), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  globe.add(sea);

  // ---------- Graticule ----------
  {
    const points = [];
    const ring = (fn) => {
      for (let i = 0; i < 120; i++) points.push(fn(i * 3), fn((i + 1) * 3));
    };
    for (let lon = -180; lon < 180; lon += 30) ring((t) => onGlobe(t / 2 - 90, lon, 1.0005));
    for (let lat = -60; lat <= 60; lat += 30) ring((t) => onGlobe(lat, t - 180, 1.0005));
    globe.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: colors.land, transparent: true, opacity: 0.13 }),
      ),
    );
  }

  // ---------- Land ----------
  const positions = new Float32Array((landDots.length / 2) * 3);
  for (let i = 0; i < landDots.length; i += 2) {
    onGlobe(landDots[i], landDots[i + 1], 1.002).toArray(positions, (i / 2) * 3);
  }
  const landGeo = new THREE.BufferGeometry();
  landGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const land = new THREE.Points(
    landGeo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color(colors.land) },
        uSize: { value: 1 },
      },
      vertexShader: /* glsl */ `
        uniform float uSize;
        varying float vFacing;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vFacing = dot(normalize(normalMatrix * position), normalize(-mv.xyz));
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize / -mv.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vFacing;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float alpha = smoothstep(0.5, 0.36, d) * smoothstep(0.0, 0.4, vFacing);
          gl_FragColor = vec4(uColor, alpha);
          #include <colorspace_fragment>
        }`,
    }),
  );
  globe.add(land);

  // ---------- Places ----------
  const pins = {};
  for (const [id, place] of Object.entries(places)) {
    const at = onGlobe(place.lat, place.lon, 1.006);
    const color = new THREE.Color(place.color);
    const dot = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture('#ffffff', place.color),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    dot.position.copy(at);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1, 64),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    );
    ring.position.copy(at);
    ring.lookAt(at.clone().multiplyScalar(2));

    globe.add(dot, ring);
    pins[id] = { at, dot, ring, active: 0, label: labels?.[id], side: place.side };
  }

  // ---------- The flight ----------
  const from = onGlobe(places.kozhikode.lat, places.kozhikode.lon);
  const to = onGlobe(places.sharjah.lat, places.sharjah.lon);
  const angle = from.angleTo(to);
  const arcPoints = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    // Spherical interpolation, lifted off the surface in the middle.
    const p = from
      .clone()
      .multiplyScalar(Math.sin((1 - t) * angle))
      .add(to.clone().multiplyScalar(Math.sin(t * angle)))
      .divideScalar(Math.sin(angle));
    arcPoints.push(p.multiplyScalar(1.006 + 0.11 * Math.sin(Math.PI * t)));
  }
  const curve = new THREE.CatmullRomCurve3(arcPoints);
  const SEGMENTS = 96;
  const RADIAL = 8;
  const arc = new THREE.Mesh(
    new THREE.TubeGeometry(curve, SEGMENTS, 0.0042, RADIAL, false),
    new THREE.MeshBasicMaterial({ color: colors.route }),
  );
  globe.add(arc);
  const plane = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture('#ffffff', colors.route),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  plane.scale.setScalar(0.06);
  globe.add(plane);

  // ---------- Motion ----------
  let view = views.hero;
  const now = { lat: view.lat, lon: view.lon, dist: view.dist * 1.25, arc: 0 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    pointer.tx = (e.clientX / innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / innerHeight) * 2 - 1;
  });

  const world = new THREE.Vector3();
  const toCamera = new THREE.Vector3();

  runLoop(canvas, (dt, time) => {
    const still = prefersReducedMotion();
    const rate = still ? 60 : 2.4;
    const far = portrait ? 1.35 : 1;
    now.lat = damp(now.lat, view.lat, rate, dt);
    now.lon = damp(now.lon, view.lon, rate, dt);
    now.dist = damp(now.dist, view.dist * far, rate, dt);
    now.arc = damp(now.arc, view.arc, still ? 60 : 1.5, dt);
    pointer.x = damp(pointer.x, pointer.tx, 3, dt);
    pointer.y = damp(pointer.y, pointer.ty, 3, dt);

    const driftLon = still ? 0 : Math.sin(time * 0.17) * 1.2 + pointer.x * 3.5;
    const driftLat = still ? 0 : pointer.y * 2.5;
    globe.rotation.set(rad(now.lat + driftLat), -rad(now.lon + driftLon), 0);
    camera.position.set(0, 0, now.dist);
    land.material.uniforms.uSize.value = size.height * renderer.getPixelRatio() * 0.021;

    // The route draws itself, then a light keeps flying it.
    const drawn = Math.floor(Math.min(now.arc, 1) * SEGMENTS);
    arc.geometry.setDrawRange(0, drawn * RADIAL * 6);
    const flying = now.arc > 0.97 && !still;
    plane.visible = now.arc > 0.05;
    const lap = (time % 4.2) / 2.8;
    // Stop just short of 1: the curve lookup can overshoot its last control point.
    curve.getPointAt(Math.min(flying ? lap : now.arc, 0.9999), plane.position);
    plane.material.opacity = flying && lap > 1 ? 0 : 1;

    globe.updateMatrixWorld();
    for (const [id, pin] of Object.entries(pins)) {
      const on = !view.focus || view.focus === id ? 1 : 0;
      pin.active = damp(pin.active, on, still ? 60 : 4, dt);
      pin.dot.scale.setScalar(0.05 + 0.04 * pin.active);
      pin.dot.material.opacity = 0.55 + 0.45 * pin.active;

      const beat = still ? 0.4 : (time * 0.55 + (id === 'sharjah' ? 0.5 : 0)) % 1;
      pin.ring.scale.setScalar(0.025 + beat * 0.045);
      pin.ring.material.opacity = (1 - beat) * 0.9 * pin.active;

      if (pin.label) {
        world.copy(pin.at).applyMatrix4(globe.matrixWorld);
        const facing = world.clone().normalize().dot(toCamera.copy(camera.position).sub(world).normalize());
        world.project(camera);
        const x = (world.x * 0.5 + 0.5) * size.width;
        const y = (-world.y * 0.5 + 0.5) * size.height;
        pin.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        pin.label.style.opacity = facing > 0.25 ? 0.45 + 0.55 * pin.active : 0;
      }
    }

    renderer.render(scene, camera);
  });

  return {
    show(name) {
      view = views[name] ?? views.hero;
    },
  };
}
