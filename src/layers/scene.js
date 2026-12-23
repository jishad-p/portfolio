// The exploded stack: five sheets, one per layer of a product.
// A sheet turns highlighter-yellow when that layer is part of whatever the reader is looking at.
import * as THREE from 'three';
import { createStage, runLoop, damp, roundedRect, prefersReducedMotion } from '../shared/stage.js';

const INK = new THREE.Color('#131a2b');
const MARKER = new THREE.Color('#eae23a');
const SHEET = new THREE.Color('#ffffff');
const GHOST = new THREE.Color('#e7ebf1');
const FAINT = new THREE.Color('#b4bdcc');

const SIZE = 3;
const GAP = 1.45;
const THICK = 0.12;
const SLIDE = 0.42;
const DISPLAY = '"Bricolage Grotesque Variable", "Arial Narrow", sans-serif';

// ---------- Sheet artwork: an ink pictogram and the layer's name, drawn flat on the sheet ----------
const pictograms = {
  mobile(c) {
    c.beginPath();
    c.roundRect(422, 196, 180, 350, 30);
    c.stroke();
    line(c, 486, 236, 538, 236);
    line(c, 462, 330, 562, 330);
    line(c, 462, 382, 532, 382);
    line(c, 482, 500, 542, 500);
  },
  web(c) {
    c.beginPath();
    c.roundRect(292, 226, 440, 300, 24);
    c.stroke();
    line(c, 292, 300, 732, 300);
    for (const x of [338, 372, 406]) dot(c, x, 263, 8);
    c.strokeRect(338, 346, 140, 134);
    line(c, 520, 352, 686, 352);
    line(c, 520, 410, 686, 410);
    line(c, 520, 468, 624, 468);
  },
  api(c) {
    circle(c, 352, 376, 52);
    circle(c, 672, 376, 52);
    arrow(c, 430, 346, 594, 346);
    arrow(c, 594, 406, 430, 406);
  },
  data(c) {
    const cx = 512;
    const rx = 140;
    const ry = 46;
    c.beginPath();
    c.ellipse(cx, 252, rx, ry, 0, 0, Math.PI * 2);
    c.stroke();
    line(c, cx - rx, 252, cx - rx, 500);
    line(c, cx + rx, 252, cx + rx, 500);
    for (const y of [335, 418, 500]) {
      c.beginPath();
      c.ellipse(cx, y, rx, ry, 0, 0, Math.PI);
      c.stroke();
    }
  },
  release(c) {
    arrow(c, 512, 470, 512, 210, 44);
    c.beginPath();
    c.moveTo(382, 420);
    c.lineTo(382, 540);
    c.lineTo(642, 540);
    c.lineTo(642, 420);
    c.stroke();
  },
};

function line(c, x1, y1, x2, y2) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}
function circle(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
}
function dot(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function arrow(c, x1, y1, x2, y2, head = 30) {
  line(c, x1, y1, x2, y2);
  const a = Math.atan2(y2 - y1, x2 - x1);
  c.beginPath();
  c.moveTo(x2 - head * Math.cos(a - 0.6), y2 - head * Math.sin(a - 0.6));
  c.lineTo(x2, y2);
  c.lineTo(x2 - head * Math.cos(a + 0.6), y2 - head * Math.sin(a + 0.6));
  c.stroke();
}

function drawSheet(canvas, layer) {
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 1024, 1024);
  c.strokeStyle = c.fillStyle = '#131a2b';
  c.lineWidth = 12;
  c.lineCap = c.lineJoin = 'round';
  // The sheet above hides the back corner of this one, so the drawing sits toward the front.
  c.save();
  c.translate(196, 150);
  pictograms[layer.id]?.(c);
  c.restore();
  c.font = `700 104px ${DISPLAY}`;
  c.textBaseline = 'alphabetic';
  c.fillText(layer.name, 84, 1024 - 108);
}

// ---------- Scene ----------
export function createStack(canvas, layers) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  camera.position.set(6, 5, 6);
  camera.lookAt(0, 0, 0);

  const count = layers.length;
  // What the camera has to fit: the stack plus room for sheets to slide out.
  const needW = SIZE * Math.SQRT2 + SLIDE * 2 + 0.5;
  const needH = SIZE * Math.SQRT2 * 0.51 + (count - 1) * GAP * 0.86 + 1.1;

  const stage = createStage(canvas, {
    onResize(width, height) {
      const aspect = width / height;
      const viewH = Math.max(needH, needW / aspect);
      camera.top = viewH / 2;
      camera.bottom = -viewH / 2;
      camera.right = (viewH * aspect) / 2;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
    },
  });
  if (!stage) return null;
  const { renderer } = stage;
  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  const stack = new THREE.Group();
  scene.add(stack);

  const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(SIZE, SIZE, 0.3), {
    depth: THICK,
    bevelEnabled: false,
    curveSegments: 10,
  });
  bodyGeo.translate(0, 0, -THICK / 2);
  bodyGeo.rotateX(-Math.PI / 2);
  const edgeGeo = new THREE.EdgesGeometry(bodyGeo, 30);
  const faceGeo = new THREE.PlaneGeometry(SIZE, SIZE);
  faceGeo.rotateX(-Math.PI / 2);

  const reduced = prefersReducedMotion();
  const sheets = layers.map((layer, i) => {
    const group = new THREE.Group();
    const restY = ((count - 1) / 2 - i) * GAP;

    const top = new THREE.MeshBasicMaterial({ color: SHEET.clone() });
    const side = new THREE.MeshBasicMaterial({ color: SHEET.clone() });
    const body = new THREE.Mesh(bodyGeo, [top, side]);

    const edge = new THREE.LineBasicMaterial({ color: INK.clone() });
    const outline = new THREE.LineSegments(edgeGeo, edge);

    const art = document.createElement('canvas');
    art.width = art.height = 1024;
    drawSheet(art, layer);
    const texture = new THREE.CanvasTexture(art);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    const face = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    const decal = new THREE.Mesh(faceGeo, face);
    decal.position.y = THICK / 2 + 0.004;

    group.add(body, outline, decal);
    stack.add(group);

    return {
      id: layer.id,
      layer,
      group,
      restY,
      top,
      side,
      edge,
      face,
      art,
      texture,
      lit: 0,
      ghost: 0,
      slide: 0,
      // Entrance: the bottom sheet lands first and the rest stack onto it.
      drop: reduced ? 0 : 1,
      delay: reduced ? 0 : (count - 1 - i) * 0.13 + 0.15,
      target: { lit: 1, ghost: 0, slide: 0 },
    };
  });

  // The canvas text needs the display face; redraw once it has loaded.
  document.fonts?.load(`700 104px ${DISPLAY}`).then(() => {
    for (const s of sheets) {
      drawSheet(s.art, s.layer);
      s.texture.needsUpdate = true;
    }
  });

  const pointer = { x: 0, target: 0 };
  addEventListener('pointermove', (e) => {
    pointer.target = (e.clientX / innerWidth) * 2 - 1;
  });

  const mix = new THREE.Color();
  runLoop(canvas, (dt, time) => {
    const still = prefersReducedMotion();
    const rate = still ? 60 : 7;
    pointer.x = damp(pointer.x, pointer.target, 4, dt);
    stack.rotation.y = still ? 0 : pointer.x * 0.12;
    stack.position.y = still ? 0 : Math.sin(time * 0.9) * 0.035;

    for (const s of sheets) {
      if (s.delay > 0) s.delay -= dt;
      else s.drop = damp(s.drop, 0, 6, dt);
      const landed = s.drop < 0.08;

      s.lit = damp(s.lit, landed ? s.target.lit : 0, rate, dt);
      s.ghost = damp(s.ghost, s.target.ghost, rate, dt);
      s.slide = damp(s.slide, s.target.slide, rate, dt);

      // Lit sheets pull out toward the reading column (screen-left).
      const out = s.slide * SLIDE;
      s.group.position.set(-out * Math.SQRT1_2, s.restY + s.drop * 9, out * Math.SQRT1_2);

      mix.copy(SHEET).lerp(MARKER, s.lit).lerp(GHOST, s.ghost);
      s.top.color.copy(mix);
      s.side.color.copy(mix).multiplyScalar(0.8);
      s.edge.color.copy(INK).lerp(FAINT, s.ghost);
      s.face.opacity = 1 - 0.74 * s.ghost;
    }
    renderer.render(scene, camera);
  });

  return {
    // Pass an array of layer ids to light just those, or null to light them all.
    show(ids) {
      for (const s of sheets) {
        const on = !ids || ids.includes(s.id);
        s.target.lit = on ? 1 : 0;
        s.target.ghost = on ? 0 : 1;
        s.target.slide = ids && on ? 1 : 0;
      }
    },
  };
}
