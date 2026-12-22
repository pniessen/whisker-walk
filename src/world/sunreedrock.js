// Sunreed beauty pass: rock and bark. The texture of what stands there, so nothing looks new: the date palms get the wrapped leaf-base scars of a real trunk and a swollen, darker foot; the low dry-stone wall gets
// its courses (a damp, dark lowest course and two joints that run the whole face, broken at a different place on each stone) and a rough-hewn capstone on every third stone; the three clay stores get the
// limewash and mud bands of a plastered bin and a damp foot; the monuments beyond the wall get more courses and a skirt of fallen blocks at the Sphinx's rock; the jetty planks get a grain. Two meshes, merged, no
// collider, no light, nothing moves (so reduced motion is the same still frame). Every place is hash01 of the piece's own number or the plan's own seeded list (the palms): the same walk draws the same stones.
// LOW draws every other piece (about half), LITE none. Part of the lazy stage (sunreedlife.js makes it with the life); nothing here runs at start-up.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';

/** Which pieces the tier gets: 0 none (a LITE or bare tier), 1 every other piece (LOW), 2 all. */
export function rockLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 2;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 1 : 2;
}

/** Pushes every point of a geometry about by up to `amp` metres, the same way for points that share a place (so a block stays closed); a hash of the point's own place. */
function rough(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ seed, /** @type {number} */ amp) {
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    let d = seen.get(key);
    if (!d) seen.set(key, (d = [(hash01(x * 9 + seed, z * 9, 61 + y * 5) - 0.5) * amp, (hash01(y * 9 + seed, x * 9, 62 + z * 5) - 0.5) * amp * 0.6, (hash01(z * 9 + seed, y * 9, 63 + x * 5) - 0.5) * amp]));
    p.setXYZ(i, x + d[0], y + d[1], z + d[2]);
  }
  return g;
}

/** A flat quad standing in the plane x = `x`, facing east (+x), from z0 to z1 and y0 to y1; the colours at its foot and its top. */
function faceQuad(/** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ foot, /** @type {number} */ top) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x, y0, z1, x, y0, z0, x, y1, z0, x, y0, z1, x, y1, z0, x, y1, z1]), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
  const a = new THREE.Color(foot), b = new THREE.Color(top);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([a.r, a.g, a.b, a.r, a.g, a.b, b.r, b.g, b.b, a.r, a.g, a.b, b.r, b.g, b.b, b.r, b.g, b.b]), 3));
  return g;
}

/** A flat quad lying on a deck at height y, from (x0, z0) to (x1, z1), facing up. */
function topQuad(/** @type {number} */ x0,/** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number} */ hex) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z0, x0, y, z1, x1, y, z1]), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
  const c = new THREE.Color(hex);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 6 }, () => [c.r, c.g, c.b]).flat()), 3));
  return g;
}

/** The leaf-base scars and the swollen foot of every date palm: open rings that follow the trunk's lean and taper. */
function palmBark(/** @type {(key: string, g: THREE.BufferGeometry) => void} */ put, /** @type {number} */ every) {
  P.palms().forEach((t, i) => {
    if (i % every) return;
    const h = 4.2 * t.s, lean = (hash01(t.x, t.z, 8) - 0.5) * 0.2; // the plan's own trunk (sunreedstageb.js)
    const at = (/** @type {number} */ f) => ({ x: t.x - Math.sin(lean) * (f - 0.5) * h, y: h / 2 + Math.cos(lean) * (f - 0.5) * h, r: (0.22 - 0.09 * f) * t.s });
    const ring = (/** @type {number} */ f, /** @type {number} */ tall, /** @type {number} */ swell, /** @type {number} */ foot, /** @type {number} */ hex, /** @type {number} */ j) => {
      const a = at(f), up = at(f + tall / h / 2), lo = at(f - tall / h / 2);
      const g = new THREE.CylinderGeometry(up.r * swell, lo.r * foot, tall, 6, 1, true); // six-sided like the trunk and turned the same way, so it is a sleeve on it and not a pentagon through it
      put('solid', K.paint(K.place(g, a.x, a.y, t.z, { roll: lean }), hex, j));
    };
    ring(0.07, 0.6 * t.s, 1.07, 1.4, 0x4e3a26, 0); // the foot: wider, darker, fibrous
    ring(0.36, 0.6 * t.s, 1.08, 1.08, 0x654a30, hash01(t.z, i, 72) - 0.5); // the scars of old leaf bases, wrapped round
    ring(0.72, 0.55 * t.s, 1.08, 1.08, 0x6a5035, hash01(t.z, i, 73) - 0.5);
  });
}

/** The wall's courses and its capstones. Every number follows drawWall (sunreedparts.js), slot by slot, so a quad lies on its own stone's east face. */
function wallCourses(/** @type {(key: string, g: THREE.BufferGeometry) => void} */ put, /** @type {number} */ every) {
  const y0 = P.sandY(P.WALL.x);
  let n = 0;
  for (let z = P.WALL.minZ; z < P.WALL.maxZ; z += 0.95, n++) {
    if (n % every) continue;
    const h = P.WALL.drawH * (0.8 + 0.2 * hash01(z, 1, 21)), dz = 0.9 + 0.1 * hash01(z, 2, 22);
    const x = P.WALL.x + (hash01(z, 4, 24) - 0.5) * 0.12 + (0.8 + 0.1 * hash01(z, 3, 23)) / 2 + 0.004; // this stone's east face, a hair proud
    const za = z - dz / 2, zb = z + dz / 2;
    put('soft', faceQuad(x, za, zb, y0, y0 + h * 0.3, 0x6f5a3c, 0xa48c62)); // the damp lowest course: dark at the foot, fading up into the stone
    for (const [k, f] of [[0, 0.3], [1, 0.62]]) { // the joints, running the length of the stone but ending a little short, a different way on each
      const s = hash01(z, 80 + k, 81) * 0.2, e = hash01(z, 82 + k, 83) * 0.2;
      put('soft', faceQuad(x + 0.001, za + s, zb - e, y0 + h * f - 0.015, y0 + h * f + 0.015, 0x95805a, 0x95805a));
    }
    if (n % 3 === 0) put('solid', K.paint(K.place(rough(new THREE.BoxGeometry(0.62, 0.2, 0.78), n, 0.09), P.WALL.x + (hash01(z, 6, 26) - 0.5) * 0.15, y0 + h + 0.17, z + 0.1, { yaw: (hash01(z, 9, 29) - 0.5) * 0.3 }), 0xe0c898, hash01(z, 8, 28) * 2 - 1)); // a rough-hewn capstone, bleached by the sun
  }
}

/** The clay stores' plaster: a damp foot and three mended patches, each following the bin's taper. */
function storeBands(/** @type {(key: string, g: THREE.BufferGeometry) => void} */ put, /** @type {number} */ every) {
  P.STORES.forEach((s, i) => {
    if (i % every) return;
    const rad = (/** @type {number} */ y) => s.r * (1 - 0.08 * y / 1.5); // the bin is 1.05 m wide at the foot and a little less at the top (sunreedstageb.js)
    const seg = (Math.PI * 2) / 10; // the bin is ten-sided: a patch covers whole faces of it
    const sleeve = (/** @type {number} */ y, /** @type {number} */ tall, /** @type {number} */ from, /** @type {number} */ count, /** @type {number} */ hex, /** @type {number} */ j, lift = 1.06) => // a patch that overlaps another stands a little further out, so the two never fight
      put('soft', K.paint(K.place(new THREE.CylinderGeometry(rad(y + tall / 2) * lift, rad(y - tall / 2) * lift, tall, 10, 1, true, from * seg, count * seg), s.x, y, s.z), hex, j));
    sleeve(0.17, 0.34, 0, 10, 0x74502d, 0); // the damp, dark foot
    for (let k = 0; k < 3; k++) { // plaster mended in patches: limewash, fresh mud, bare brick-coloured clay, each a different height and width
      const tall = 0.26 + 0.14 * hash01(s.z, k, 94), y = 0.5 + 0.5 * hash01(s.x, k, 93); // kept below the dome's rim (y 1.5), which would show through
      sleeve(y, tall, Math.floor(hash01(s.z, k, 95) * 10), 3 + Math.floor(hash01(s.x, k, 96) * 3), [0xdcb88a, 0xb27a4c, 0xc9915f][k], hash01(s.x, y, 92) - 0.5, 1.06 + 0.015 * k);
    }
  });
}

/** The plank grain: darker streaks along each jetty plank, two to a plank, short of the ends. */
function jettyGrain(/** @type {(key: string, g: THREE.BufferGeometry) => void} */ put, /** @type {number} */ every) {
  let n = 0;
  for (const { deck: d, id } of P.JETTIES) {
    const w = d.maxZ - d.minZ, cz = (d.minZ + d.maxZ) / 2, salt = id.charCodeAt(0);
    for (let x = d.minX + 0.2; x < d.maxX - 0.1; x += 0.5, n++) {
      if (n % every) continue;
      for (let k = 0; k < 2; k++) {
        const wide = k === 0, gx = x + (wide ? 0.04 : 0.3) + 0.1 * hash01(x, salt + k, 101), s = hash01(x, salt, 102 + k) * (wide ? 0.5 : 0.3) * w, e = hash01(x, salt, 104 + k) * (wide ? 0.5 : 0.3) * w;
        put('soft', topQuad(gx, gx + (wide ? 0.08 : 0.02), cz - (w - 0.06) / 2 + s, cz + (w - 0.06) / 2 - e, P.DECK_Y + 0.0175, wide ? 0xa27f4d : 0x7e5f3a)); // a wide worn streak and a thin grain line
      }
    }
  }
}

/** The monuments' extra courses, and the blocks fallen round the Sphinx's rock. Beyond the wall: scenery, never reached, no collider. */
function monuments(/** @type {(key: string, g: THREE.BufferGeometry) => void} */ put, /** @type {number} */ every) {
  const base = P.SAND_RISE.y;
  P.PYRAMID_SHAPES.forEach((p, pi) => {
    if (pi % every) return;
    const r = (p.base / 2) * Math.SQRT2;
    for (const t of [0.083, 0.25, 0.417, 0.583, 0.75]) { // between the plan's six courses: a ridge on every joint, so the stones read as twelve
      const lo = r * (1 - t - 0.012) * 1.02, hi = r * (1 - t + 0.012) * 1.02;
      put('soft', K.paint(K.place(new THREE.CylinderGeometry(hi, lo, p.h * 0.024, 4, 1, true), p.x, base + t * p.h, p.z, { yaw: Math.PI / 4 }), 0xc4a874, t - 0.5));
    }
  });
  const S = P.SPHINX;
  for (let i = 0; i < 8; i++) { // fallen blocks round the foot of the rock it rests on (18 m by 8 m, centred 2 m behind the Sphinx)
    if (i % every) continue;
    const side = i % 2 ? 1 : -1, a = hash01(i, 1, 111), x = S.x - 2 + (a - 0.5) * 17, z = S.z + side * (4.4 + 0.9 * hash01(i, 2, 112)), r = 0.45 + 0.5 * hash01(i, 3, 113);
    put('soft', K.paint(K.place(rough(new THREE.IcosahedronGeometry(r, 0), i, r * 0.5), x, base + r * 0.35, z, { sy: 0.7, yaw: hash01(i, 4, 114) * 6 }), 0xb59a68, hash01(i, 5, 115) - 0.5));
  }
}

export function createSunreedRock(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const level = rockLevel(ctx.tier);
  if (level === 0) return null;
  const every = level === 1 ? 2 : 1;
  const M = K.hollowMaterials(), kit = K.createKit('sunreedrock');
  const put = (/** @type {string} */ key, /** @type {THREE.BufferGeometry} */ g) => kit.put(key, M.paint, g, { noCast: key === 'soft' });
  palmBark(put, every); wallCourses(put, every); storeBands(put, every); jettyGrain(put, every); monuments(put, every);
  const meshes = kit.meshes();
  let triangles = 0;
  for (const m of meshes) {
    if (!m.castShadow) m.userData.noCast = true;
    triangles += m.geometry.attributes.position.count / 3;
    ctx.scene.add(m);
  }
  return {
    meshes,
    state: () => ({ meshes: meshes.length, triangles }),
    dispose() { for (const m of meshes) { ctx.scene.remove(m); m.geometry.dispose(); } M.paint.dispose(); },
  };
}
