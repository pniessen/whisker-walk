// TULIP POLDER, THE FIRST VIEW: the verge. The arrival track and the first stretch of the farm track ran between two bare lawns with a hard-edged strip between them; a real polder track has a rough, grassy edge
// with tall grass standing in it. One instanced draw built from the nature kit's own mesher and wind (natureplantbase.js):
// 'polder:verge-grass' (a fountain of broad tall blades, fringing both edges of the track). Only the plants near the cat are drawn (the kit's `near` ring), so the cost is a few dozen plants at a time.
// Seeded only (hash01), no collider, no light, no random number. Size: grass 0.4 to 0.75 m (the cat is half a metre long).
import * as THREE from 'three';
import { createMesher, rgb, stream, byHeight, arc } from './natureplantgeo.js';
import { assemble } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './polderplan.js';

/** @typedef {import('./natureplantgeo.js').V3} V3 */
const TAU = Math.PI * 2;
/** The zone the verge grows in: the entry track and the first of the farm track, east of the canal path. */
export const VERGE_ZONE = Object.freeze({ minX: 12, maxX: 55.4, minZ: -19.5, maxZ: 45.6 });
/** Triangles drawn at once, both plants together, at the most (the pass's budget: 1,500). */
export const VERGE_TRIANGLE_CAP = 1500;
const NEAR = 12; // metres: the ring round the cat that is drawn

/** The tall verge grass: a fountain of 7 blades (two flat strips each), scale 1 about 0.6 m. */
export function grassGeometry() {
  const rnd = stream(0x6a31), m = createMesher();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU * 1.6 + rnd() * 0.5, h = 0.4 + rnd() * 0.3, dx = Math.cos(a), dz = Math.sin(a);
    m.ribbon(arc(h, h * (0.35 + rnd() * 0.55), dx, dz, 3, dx * 0.03, dz * 0.03), (t) => 0.07 * (1 - t * 0.9) + 0.002, [-dz, dx], rgb(0x4b8036, 0.78), rgb(0x92b85a, 1.05), byHeight(h));
  }
  return m.build();
}

/** True where a plant may stand: in the zone, off any path by `edge` metres, out of the water and its banks, clear of every collider, the barn's yard, the fields' ditches and the spawn. */
export function vergeOk(/** @type {number} */ x, /** @type {number} */ z, edge = 0.45) {
  const Z = VERGE_ZONE;
  if (x < Z.minX || x > Z.maxX || z < Z.minZ || z > Z.maxZ) return false;
  if (P.pathGap(x, z) < edge) return false;
  for (const w of P.WATERS) if (x > w.minX - 0.9 && x < w.maxX + 0.9 && z > w.minZ - 0.9 && z < w.maxZ + 0.9) return false;
  for (const f of P.FIELDS) if (x > f.minX - 1 && x < f.maxX + 1 && z > f.minZ - 1 && z < f.maxZ + 1) return false;
  for (const c of P.polderColliders()) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.6) return false;
  if (Math.hypot(x - P.POLDER_SPAWN.x, z - P.POLDER_SPAWN.z) < 2.2) return false;
  if (x > P.BARN.x - P.BARN.w / 2 - 3 && x < P.BARN.x + P.BARN.w / 2 + 3 && z > P.BARN.z - P.BARN.d / 2 - 3 && z < P.BARN.z + P.BARN.d / 2 + 3) return false;
  return true;
}

const SALT = { grass: 4401 };
/** A slow drift value in [0, 1] (the plants stand in patches, not an even sprinkle). */
const drift = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => 0.5 + 0.5 * Math.sin(x * 0.41 + s + Math.sin(z * 0.23 + s) * 1.7) * Math.cos(z * 0.37 - x * 0.19 + s);

/** @typedef {{ x: number, z: number, y: number, yaw: number, scale: number }} Spot */
/** Every plant's place, seeded: a jittered grid, thinned by the distance from the nearest path and by the drift. @returns {{ grass: Spot[] }} */
export function vergePlacements() {
  const Z = VERGE_ZONE, ground = P.createPolderGround();
  /** @type {{ grass: Spot[] }} */
  const out = { grass: [] };
  for (let gx = Z.minX; gx < Z.maxX; gx += 1.2) {
    for (let gz = Z.minZ; gz < Z.maxZ; gz += 1.2) {
      const x = gx + hash01(gx, gz, 4403) * 1.2, z = gz + hash01(gz, gx, 4404) * 1.2;
      if (!vergeOk(x, z, 0.12)) continue;
      const d = Math.max(0, P.pathGap(x, z)), y = ground.y(x, z);
      for (const kind of /** @type {const} */ (['grass'])) {
        const reach = 1.1, bias = 0.98, s = 0;
        const want = bias * Math.exp(-d / reach) * (0.35 + 0.9 * drift(x, z, s) ** 2);
        if (hash01(x, z, SALT[kind]) >= want) continue;
        const j = hash01(z, x, SALT[kind] + 7);
        out[kind].push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y, yaw: hash01(x, z, SALT[kind] + 3) * TAU, scale: 0.9 + j * 0.6 });
      }
    }
  }
  return out;
}

/**
 * The verge's instanced draw and its group: { object, update(t, cat), dispose(), parts, info: { count, drawCalls }, drawnTriangles() }.
 * @param {{ tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} ctx
 */
export function createPolderVerge(ctx) {
  const tier = ctx.tier ?? undefined, still = !!ctx.reducedMotion, spots = vergePlacements();
  const grass = assemble({ kind: 'verge-grass', geometry: grassGeometry(), placements: spots.grass, colours: [0xffffff], seed: 11, tier, reducedMotion: still, near: NEAR, amp: 0.16, push: 0.16, reach: 0.7 });
  const object = new THREE.Group();
  object.name = 'polder:verge';
  object.add(grass.object);
  const drawn = (/** @type {typeof grass} */ p) => { const mesh = /** @type {THREE.InstancedMesh | undefined} */ (p.object.children[0]); return mesh ? mesh.count * p.stats.trianglesEach : 0; };
  return {
    object,
    info: Object.freeze({ count: grass.stats.count, drawCalls: grass.stats.draws }),
    parts: Object.freeze({ grass }),
    /** The triangles drawn right now (the ring round the cat). */
    drawnTriangles: () => drawn(grass),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { grass.update(t, cat); },
    dispose() { grass.dispose(); object.removeFromParent(); },
  };
}
