// The foam round the land: two thin white bands on the sea that wash in and out. The scene says whether there is a coast to draw
// them along (scene.coast: the land's outline; a map style has none). The land as drawn wanders from that outline with its coves,
// so each point is walked out to where the ground really goes under the water (terrain.js groundH). Built once; after that only
// each band's place and opacity change. (Only three.js classes start-up already uses.)
import { Mesh, Group, MeshLambertMaterial } from 'three';
import { Soup } from '../soup.js';
import { groundH, SEA_Y } from '../terrain.js';
import { inside } from '../camera.js';

export const FOAM_POINTS = 140; // round the whole coast
const Y = SEA_Y + 0.07;
const IN = 11, OUT = 9, STEP = 0.5; // how far in and out of the outline the waterline is looked for
const JUMP = 11; // two neighbours farther apart than this are not joined (a deep cove)
// each band: from and to, out from the waterline; every `skip`th stretch is left out
const BANDS = [{ from: 0.1, to: 1.15, skip: 0, opacity: 0.85 }, { from: 2.1, to: 2.75, skip: 2, opacity: 0.55 }];

/** Points evenly round the outline, each with the way out to sea. */
function round(/** @type {number[][]} */ coast, /** @type {number} */ count) {
  const sides = coast.map((a, i) => { const b = coast[(i + 1) % coast.length]; return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
  const total = sides.reduce((n, s) => n + s.len, 0);
  const out = [];
  for (let i = 0, k = 0, before = 0; i < count; i++) {
    const at = (i / count) * total;
    while (at > before + sides[k].len && k < sides.length - 1) { before += sides[k].len; k++; }
    const { a, b, len } = sides[k], t = (at - before) / (len || 1);
    const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    let nx = (b[1] - a[1]) / (len || 1), nz = -(b[0] - a[0]) / (len || 1);
    if (inside(coast, (a[0] + b[0]) / 2 + nx * 0.5, (a[1] + b[1]) / 2 + nz * 0.5)) { nx = -nx; nz = -nz; }
    out.push({ x, z, nx, nz });
  }
  return out;
}

/** Where the water starts along each of those points' way out, smoothed, with its own way out. */
export function waterline(/** @type {number[][]} */ coast, /** @type {number} */ count = FOAM_POINTS) {
  const base = round(coast, count);
  const wet = base.map(({ x, z, nx, nz }) => {
    let s = -IN;
    while (s < OUT && groundH(x + nx * s, z + nz * s) >= SEA_Y) s += STEP;
    return { x: x + nx * s, z: z + nz * s };
  });
  const smooth = wet.map((p, i) => { const a = wet[(i + count - 1) % count], b = wet[(i + 1) % count]; return { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 }; });
  return smooth.map((p, i) => {
    const a = smooth[(i + count - 1) % count], b = smooth[(i + 1) % count];
    let nx = b.z - a.z, nz = a.x - b.x;
    const n = Math.hypot(nx, nz) || 1, k = nx * base[i].nx + nz * base[i].nz < 0 ? -1 / n : 1 / n;
    nx *= k; nz *= k;
    return { x: p.x, z: p.z, nx, nz };
  });
}

/** A flat triangle facing up, whichever way round its corners come. */
function up(/** @type {Soup} */ soup, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c) {
  const turn = (c[2] - b[2]) * (a[0] - b[0]) - (c[0] - b[0]) * (a[2] - b[2]);
  if (Math.abs(turn) < 1e-6) return;
  const n = [0, 1, 0];
  soup.tri(a, turn > 0 ? b : c, turn > 0 ? c : b, [1, 1, 1], n, n, n);
}

function bandShape(/** @type {ReturnType<typeof waterline>} */ line, /** @type {typeof BANDS[number]} */ band) {
  const soup = new Soup();
  const at = (/** @type {number} */ i, /** @type {number} */ d) => { const p = line[i % line.length]; return [p.x + p.nx * d, Y, p.z + p.nz * d]; };
  for (let i = 0; i < line.length; i++) {
    const p = line[i], q = line[(i + 1) % line.length];
    if ((band.skip && i % band.skip === 0) || Math.hypot(p.x - q.x, p.z - q.z) > JUMP) continue;
    const a = at(i, band.from), b = at(i + 1, band.from), c = at(i + 1, band.to), d = at(i, band.to);
    up(soup, a, b, c);
    up(soup, a, c, d);
  }
  return soup.geometry();
}

/** @param {number[][]} coast the land's outline, [x, z] pairs (scene.coast) */
export function createWaves(coast) {
  const group = new Group();
  const line = waterline(coast);
  const bands = BANDS.map((band, i) => {
    const mat = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: band.opacity, depthWrite: false });
    mat.emissive.setRGB(0.1, 0.12, 0.14);
    const mesh = new Mesh(bandShape(line, band), mat);
    group.add(mesh);
    return { mesh, mat, full: band.opacity, p: i * Math.PI };
  });
  return {
    group,
    /** The wash at time t: each band slides a little and thins, the second after the first. */
    pose(/** @type {number} */ t) {
      for (const b of bands) {
        const w = Math.sin(t * 0.9 + b.p);
        b.mesh.position.x = w * 0.35; // (sideways only: it stays on the water)
        b.mesh.position.z = Math.cos(t * 0.7 + b.p) * 0.35;
        b.mat.opacity = b.full * (0.75 + 0.25 * w);
      }
    },
    /** Lying quiet. */
    still() { for (const b of bands) { b.mesh.position.x = b.mesh.position.z = 0; b.mat.opacity = b.full; } },
    dispose() { for (const b of bands) { b.mesh.geometry.dispose(); b.mat.dispose(); } },
  };
}
