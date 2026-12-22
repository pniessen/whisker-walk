// Granite Valley beauty pass (wild animals): golden-mantled ground squirrels in the meadow, mountain yellow-legged frogs on the river bank and western fence lizards on the stony ground, each kind ONE instanced mesh
// (3 draw calls, never more; granitewildmodels.js draws them). Seeded places (wildSites), off the paths, the river, every collider and the cast's own spots. Idle: squirrels look about and nod, frogs
// breathe at the throat, lizards do push-ups. The cat is met calmly: they turn to look at her, and when she comes close they walk, hop or scuttle to another of their own spots, never a bolt, never toward her.
// LOW draws about half (no more than half the animals), LITE (bare) none, dusk puts the day animals to sleep (squirrels and lizards are not drawn). Reduced motion holds the first pose of every animal.
// No collider, no light, no shadow caster but the squirrels, no random number outside the seeded stream, no clock (the caller's dt and t). Nothing here is fed, caught or touched.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';
import * as P from './graniteplan.js';
import * as L from './graniteliveplan.js';
import { squirrelGeometry, frogGeometry, lizardGeometry } from './granitewildmodels.js';

export const WILD_COUNTS = Object.freeze({ squirrel: 2, frog: 2, lizard: 2 });
export const WILD_LOW = Object.freeze({ squirrel: 1, frog: 1, lizard: 1 });
/** How each kind meets the cat (metres): `look` she is seen and faced, `alarm` it moves off; `speed` m/s (a calm walk or hop), `arc` the height of a bound, `hop` the length of one. */
export const WILD = Object.freeze({
  squirrel: Object.freeze({ look: 7, alarm: 3, speed: 1.5, arc: 0.1, hop: 0.8, turn: 2.6 }),
  frog: Object.freeze({ look: 4.5, alarm: 2.8, speed: 1.1, arc: 0.2, hop: 0.7, turn: 0 }),
  lizard: Object.freeze({ look: 4, alarm: 2.4, speed: 1.3, arc: 0, hop: 1, turn: 3.2 }),
});
const KINDS = /** @type {const} */ (['squirrel', 'frog', 'lizard']);
const SEED = 0x71d9a3;
/** The cast's own places (pikas, deer, jays, the marmot, the bear) and the camp and spawn: nothing wild is set within 2.5 m of one. */
const castSpots = () => [...L.PIKAS.flatMap((p) => p.spots), ...L.DEER.flatMap((d) => d.spots), ...L.JAY_PERCHES, L.MARMOT, ...Object.values(L.BEAR_SPOTS)].map((s) => ({ x: s.x, z: s.z }));

/** @typedef {{ x: number, z: number }} Pt */
/** Where the wild animals live: { squirrel, frog, lizard } each a list of { spots: Pt[] } (three spots a home; the first is where it starts). Seeded, so a walk is the same walk. */
export function wildSites() {
  const rnd = mulberry32(SEED);
  const colliders = P.graniteColliders(), cast = castSpots();
  const round = (/** @type {number} */ v) => Math.round(v * 100) / 100;
  const free = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rv, /** @type {number} */ pg0, /** @type {number} */ pg1) => {
    const B = P.GRANITE_BOUNDS, pg = P.pathGap(x, z);
    if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
    if (pg < pg0 || pg > pg1 || P.riverGap(x, z) < rv) return false;
    if (Math.hypot(x - P.POOL.x, z - P.POOL.z) < P.POOL.r + 1.2 || Math.hypot(x - P.CAMP.x, z - P.CAMP.z) < P.CAMP.r + 1) return false;
    if (Math.hypot(x - P.GRANITE_SPAWN.x, z - P.GRANITE_SPAWN.z) < 9 || (x > -56 && x < -29 && z > 21)) return false; // the overlook and its ramp
    if (x > -36 && x < 9 && z < -23) return false; // the climb
    if (Math.hypot(x - P.BRIDGE.x, Math.max(0, Math.abs(z - (P.BRIDGE.z0 + P.BRIDGE.z1) / 2) - 3.2)) < 2.4) return false;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8)) return false;
    return !cast.some((c) => Math.hypot(x - c.x, z - c.z) < 2.5);
  };
  /** @param {(x: number, z: number) => boolean} ok @param {() => Pt} draw */
  const homes = (/** @type {number} */ n, /** @type {number} */ apart, ok, draw) => {
    /** @type {{ spots: Pt[] }[]} */ const out = [];
    for (let tries = 0; tries < 4000 && out.length < n; tries++) {
      const h = draw();
      if (!ok(h.x, h.z) || out.some((o) => Math.hypot(o.spots[0].x - h.x, o.spots[0].z - h.z) < apart)) continue;
      const spots = [{ x: round(h.x), z: round(h.z) }];
      for (let k = 0; k < 40 && spots.length < 3; k++) {
        const a = rnd() * Math.PI * 2, d = 1.5 + rnd() * 1.6, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d;
        if (ok(x, z) && spots.every((s) => Math.hypot(s.x - x, s.z - z) > 1.1)) spots.push({ x: round(x), z: round(z) });
      }
      if (spots.length === 3) out.push({ spots });
    }
    return out;
  };
  const pts = P.RIVER.points;
  const squirrel = homes(WILD_COUNTS.squirrel, 7, (x, z) => free(x, z, 3, 0.6, 2.4), () => ({ x: -14 + rnd() * 50, z: 4 + rnd() * 25 }));
  const frog = homes(WILD_COUNTS.frog, 5, (x, z) => free(x, z, 0.35, 0.6, 6) && P.riverGap(x, z) < 1.1, () => {
    const i = 1 + Math.floor(rnd() * (pts.length - 1)), t = rnd(), s = rnd() < 0.5 ? -1 : 1;
    const ax = pts[i - 1][0], az = pts[i - 1][1], bx = pts[i][0], bz = pts[i][1], len = Math.hypot(bx - ax, bz - az), off = P.RIVER.half + 0.3 + rnd() * 0.4;
    return { x: ax + (bx - ax) * t - ((bz - az) / len) * off * s, z: az + (bz - az) * t + ((bx - ax) / len) * off * s };
  });
  // the stony ground at the wall's foot (most of them), and the dry bank beside the pool's path
  const lizard = homes(WILD_COUNTS.lizard, 6, (x, z) => free(x, z, 2.5, 0.6, 2.4), () => (rnd() < 0.7 ?{ x: -40 + rnd() * 28, z: -23 + rnd() * 14 } : { x: 8 + rnd() * 18, z: -26 + rnd() * 18 }));
  return { squirrel, frog, lizard };
}

/** The direction (yaw, +z is 0) from (x, z) to the nearest point of a path. */
function towardPath(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity, yaw = 0;
  for (const g of P.PATHS) {
    for (const [ax, az, bx, bz] of g.segs) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))), px = ax + (bx - ax) * t, pz = az + (bz - az) * t, d = Math.hypot(x - px, z - pz);
      if (d < best) { best = d; yaw = Math.atan2(px - x, pz - z); }
    }
  }
  return yaw;
}

/** @param {{ group: THREE.Object3D, gy: (x: number, z: number) => number, reduced?: boolean, low?: boolean, bare?: boolean, dusk?: boolean }} o */
export function createWild({ group, gy, reduced = false, low = false, bare = false, dusk = false }) {
  if (bare) return { meshes: /** @type {THREE.InstancedMesh[]} */ ([]), count: 0, update() {}, dispose() {} };
  const sites = wildSites();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const rnd = mulberry32(SEED ^ 0x55);
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const tone = new THREE.Color();
  const TAU = Math.PI * 2;
  const turn = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ max) => { let d = ((to - from + Math.PI * 3) % TAU) - Math.PI; if (d > max) d = max; if (d < -max) d = -max; return from + d; };
  const geos = { squirrel: squirrelGeometry().scale(1.7, 1.7, 1.7), frog: frogGeometry().scale(2.4, 2.4, 2.4), lizard: lizardGeometry().scale(2.1, 2.1, 2.1) }; // a little larger than life: a child sees them from the path

  /** @type {{ kind: 'squirrel' | 'frog' | 'lizard', mesh: THREE.InstancedMesh, i: number, spots: Pt[], at: number, x: number, z: number, fx: number, fz: number, tx: number, tz: number, yaw: number, face: number, state: 'idle' | 'move', u: number, dur: number, left: number, cool: number, ph: number, hops: number, y: number }[]} */
  const critters = [];
  const meshes = KINDS.map((kind) => {
    const n = Math.min(sites[kind].length, low ? WILD_LOW[kind] : WILD_COUNTS[kind]);
    const hidden = dusk && kind !== 'frog'; // the squirrels and the lizards are asleep at dusk; the frogs are not
    const mesh = new THREE.InstancedMesh(geos[kind], mat, hidden ? 0 : n);
    mesh.name = `granite:wild-${kind}`;
    mesh.castShadow = true; // a real sun shadow is what sets each one on the ground
    mesh.receiveShadow = true;
    mesh.frustumCulled = false; // the instances are spread over the meadow; one count of three draws is cheaper than a wrong bound
    Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, wild: true });
    for (let i = 0; i < mesh.count; i++) {
      const spots = sites[kind][i].spots;
      let face = towardPath(spots[0].x, spots[0].z) + (kind === 'lizard' ? 1.1 : 0.4) * (i % 2 ? 1 : -1); // facing the path, a little turned
      if (kind === 'frog') { const x = spots[0].x, z = spots[0].z; face = Math.atan2(-(P.riverGap(x + 0.1, z) - P.riverGap(x - 0.1, z)), -(P.riverGap(x, z + 0.1) - P.riverGap(x, z - 0.1))) + (i % 2 ? 0.9 : -0.9); } // looking out over the water, a little turned so the path sees its side
      critters.push({ kind, mesh, i, spots, at: 0, x: spots[0].x, z: spots[0].z, fx: 0, fz: 0, tx: 0, tz: 0, yaw: face, face, state: 'idle', u: 0, dur: 1, left: 6 + rnd() * 12, cool: 0, ph: rnd() * TAU, hops: 1, y: 0 });
      tone.setScalar(0.92 + rnd() * 0.14);
      mesh.setColorAt(i, tone);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    return mesh;
  });

  const put = (/** @type {typeof critters[number]} */ c, /** @type {number} */ pitch, /** @type {number} */ sy, /** @type {number} */ sxz, /** @type {number} */ lift) => {
    dummy.position.set(c.x, gy(c.x, c.z) + lift, c.z);
    dummy.rotation.set(pitch, c.yaw, 0);
    dummy.scale.set(sxz, sy, sxz);
    dummy.updateMatrix();
    c.mesh.setMatrixAt(c.i, dummy.matrix);
  };
  const pose = (/** @type {typeof critters[number]} */ c, /** @type {number} */ t, /** @type {boolean} */ alert) => {
    const W = WILD[c.kind], p = t + c.ph;
    if (c.state === 'move') {
      const u = c.u, hop = Math.abs(Math.sin(Math.PI * u * c.hops)) * W.arc;
      if (c.kind === 'squirrel') return put(c, 0.65, 1, 1, hop); // bounding along, low and leaning forward
      if (c.kind === 'frog') return put(c, -0.35 * Math.cos(Math.PI * u * c.hops) * Math.sin(Math.PI * u * c.hops), 1, 1, hop);
      return put(c, 0, 1, 1, 0);
    }
    if (c.kind === 'squirrel') return put(c, alert ? -0.05 : 0.14 * Math.max(0, Math.sin(p * 1.3)) ** 6, (alert ? 1.06 : 1) + 0.015 * Math.sin(p * 2.2), 1, 0); // stands tall to look, or nods now and then
    if (c.kind === 'frog') { const b = 1 + 0.035 * Math.sin(p * 2.8); return put(c, alert ? -0.14 : 0, b, 1 + (b - 1) * 0.6, 0); } // the throat swells; the head lifts to watch
    const k = (p % 9) / 1.4; // a push-up burst every nine seconds, two quick bobs (more when she is near)
    const up = alert ? 0.3 : 0.22, bob = k < 1 || (alert && k > 1.3 && k < 2.3) ? Math.abs(Math.sin(Math.PI * 2 * (k % 1))) : 0;
    return put(c, -(alert ? 0.12 : 0) - up * bob, 1 + 0.012 * Math.sin(p * 2.5), 1, 0);
  };
  critters.forEach((c) => pose(c, 0, false));
  meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });

  const startMove = (/** @type {typeof critters[number]} */ c, /** @type {number} */ to) => {
    const s = c.spots[to], W = WILD[c.kind], d = Math.hypot(s.x - c.x, s.z - c.z);
    c.fx = c.x; c.fz = c.z; c.tx = s.x; c.tz = s.z; c.at = to; c.state = 'move'; c.u = 0;
    c.dur = Math.max(0.5, d / W.speed);
    c.hops = Math.max(1, Math.ceil(d / W.hop));
    c.face = Math.atan2(s.x - c.x, s.z - c.z);
  };

  return {
    meshes,
    get count() { return critters.reduce((n, c) => n + (c.mesh.count > 0 ? 1 : 0), 0); },
    critters,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Pt | null} */ cat) {
      if (reduced) return; // every animal holds its first pose
      const d = dt > 0 ? Math.min(dt, 0.25) : 0;
      for (const c of critters) {
        const W = WILD[c.kind];
        const dc = cat ? Math.hypot(cat.x - c.x, cat.z - c.z) : Infinity;
        const alert = dc < W.look;
        c.cool -= d;
        if (c.state === 'move') {
          c.u += d / c.dur;
          if (c.u >= 1) { c.state = 'idle'; c.u = 0; c.x = c.tx; c.z = c.tz; c.cool = 5; c.left = 8 + (c.ph % 1) * 14; } else { const e = c.u * c.u * (3 - 2 * c.u); c.x = c.fx + (c.tx - c.fx) * e; c.z = c.fz + (c.tz - c.fz) * e; }
          c.yaw = turn(c.yaw, c.face, 6 * d);
        } else {
          if (alert && cat && W.turn) c.yaw = turn(c.yaw, Math.atan2(cat.x - c.x, cat.z - c.z), W.turn * d); // she is looked at, calmly
          else if (c.kind === 'squirrel') c.yaw += Math.cos(t * 0.35 + c.ph) * 0.18 * d; // glancing about
          c.left -= d;
          if (cat && dc < W.alarm && c.cool <= 0) { // she is close: go to the spot of ours farthest from her, if that is farther than here
            let best = c.at, bd = dc;
            c.spots.forEach((s, k) => { const sd = Math.hypot(cat.x - s.x, cat.z - s.z); if (k !== c.at && sd > bd + 0.8) { bd = sd; best = k; } });
            if (best !== c.at) startMove(c, best); else c.cool = 2;
          } else if (c.left <= 0) { c.left = 9 + (c.ph % 1) * 14; if (!alert) startMove(c, (c.at + 1) % c.spots.length); } // now and then it shifts to another spot of its own
        }
        pose(c, t, alert);
      }
      meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    },
    dispose() {
      meshes.forEach((m) => group.remove(m));
      Object.values(geos).forEach((g) => g.dispose());
      mat.dispose();
    },
  };
}
