// A phone and a browser window, shared by the animated mockups.
import * as THREE from 'three';
import { roundedRect, fitUVs } from '../shared/stage.js';

export const PHONE = { w: 1.42, h: 2.95, d: 0.13, r: 0.25, inset: 0.065, screenR: 0.19, px: [640, 1394] };
export const BROWSER = { w: 4.3, h: 2.75, d: 0.09, r: 0.15, inset: 0.06, screenR: 0.1, px: [1400, 880] };
const BEVEL = 0.02;

export function makeDevice(spec, material, anisotropy = 4) {
  const group = new THREE.Group();
  const body = new THREE.ExtrudeGeometry(roundedRect(spec.w, spec.h, spec.r), {
    depth: spec.d,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 3,
    curveSegments: 18,
  });
  body.translate(0, 0, -spec.d / 2);

  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = spec.px;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const screen = new THREE.Mesh(
    fitUVs(new THREE.ShapeGeometry(roundedRect(spec.w - spec.inset * 2, spec.h - spec.inset * 2, spec.screenR), 18)),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  screen.position.z = spec.d / 2 + BEVEL + 0.002;
  group.add(new THREE.Mesh(body, material), screen);
  return { group, canvas, texture, spec };
}

export const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

export function cover(c, image, x, y, w, h) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  c.drawImage(image, (image.width - sw) / 2, 0, sw, sh, x, y, w, h);
}

// Fills a phone's screen with an app screenshot.
export function paintPhone(device, image) {
  const c = device.canvas.getContext('2d');
  cover(c, image, 0, 0, device.canvas.width, device.canvas.height);
  device.texture.needsUpdate = true;
}

// Draws a browser window: a plain toolbar with the address, then the page.
export function paintBrowser(device, image, address, font = 'system-ui, sans-serif') {
  const c = device.canvas.getContext('2d');
  const { width: W, height: H } = device.canvas;
  const bar = 76;
  c.fillStyle = '#f1f2f5';
  c.fillRect(0, 0, W, bar);
  c.fillStyle = '#c6c9d0';
  for (const x of [42, 76, 110]) {
    c.beginPath();
    c.arc(x, bar / 2, 9, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(172, 17, 720, 42, 21);
  c.fill();
  c.font = `500 22px ${font}`;
  c.fillStyle = '#3c4048';
  c.fillText(address, 198, 46);
  if (image) cover(c, image, 0, bar, W, H - bar);
  device.texture.needsUpdate = true;
}

// A blurred blob to sit under or behind an object as its shadow.
export function softShadow(width, height, strength = 0.5) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, `rgba(0,0,0,${strength})`);
  g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.35})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
}
