// Builds src/route/land-dots.json: an even grid of points that fall on land,
// used by the Route template to draw its dot-matrix globe.
// Run with `npm run make:dots` if you want a denser or sparser globe (change STEP).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoContains } from 'd3-geo';

const STEP = 1.5; // degrees between dots at the equator

const require = createRequire(import.meta.url);
const topology = JSON.parse(readFileSync(require.resolve('world-atlas/land-110m.json'), 'utf8'));
const land = feature(topology, topology.objects.land);

const dots = [];
for (let lat = -58; lat <= 84; lat += STEP) {
  // Fewer dots per ring toward the poles keeps the spacing even on the sphere.
  const count = Math.max(1, Math.round((360 / STEP) * Math.cos((lat * Math.PI) / 180)));
  for (let i = 0; i < count; i++) {
    const lon = -180 + (360 * (i + 0.5)) / count;
    if (geoContains(land, [lon, lat])) dots.push(Math.round(lat * 10) / 10, Math.round(lon * 10) / 10);
  }
}

const out = new URL('../src/route/land-dots.json', import.meta.url);
writeFileSync(out, JSON.stringify(dots));
console.log(`${dots.length / 2} land dots written to src/route/land-dots.json`);
