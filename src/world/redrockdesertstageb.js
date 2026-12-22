// Red Rock Desert, stage b: the drawn pieces of the place that are not flat paint: the low rock rim and its Gap, the two buttes, the six fins, the freestanding arch, the Long Span, Balanced Rock,
// the Double Arch, the knoll, the frame stone, the cairns round the living crust and on the landing shelf, the mile post, the sagebrush and junipers, and the far flat-topped mesas (drawn without fog,
// their haze painted in). Rock to look at, never to climb: no ledge, perch or collider on any top. Fills ST.b when it loads (redrockdesertstages.js); redrockdesert.js calls draw(scene) inside its own
// withLocalUuids. Plain geometry painted one colour each and merged by bucket into a handful of meshes. Every number is the plan's; no random number.
import * as THREE from 'three';
import { ST } from './redrockdesertstages.js';
import * as P from './redrockdesertplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as R from './redrockdesertrock.js'; // the layered sandstone (rock and bark)
import { createRedrockdesertLife } from './redrockdesertlife.js'; import { withUndergrowth } from './redrockdesertundergrowth.js'; // the ambient animals (lazy, with this stage)
import { drawRedrockWater, createRedrockWater } from './redrockdesertwater.js'; // the rock pool, the wash's cobbles, the damp bank and the rings (lazy, with this stage)
import { paintRedrockdesertGround, withRedrockdesertGround } from './redrockdesertgroundkit.js'; // the painted floor (the kit's ground) and its stones and tufts

const STRATA = [0x9a4a32, 0xb0563a, 0xc06a44, 0xa8503a, 0xbd6a46]; // the rock's bands, dark foot to pale top
const MESA = [0xd2a597, 0xc79a8d, 0xbf9290, 0xcdb0a4]; // far mesas in haze

/** A stack of tapering bands (a butte, a pedestal): `bands` painted drums from the foot up, the last a wider flat cap. */
function drum(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ bands, /** @type {number} */ salt, { noCast = false, sides = 9, cap = 1.0 } = {}) {
  for (let k = 0; k < bands; k++) {
    const y0 = (h * k) / bands, y1 = (h * (k + 1)) / bands, last = k === bands - 1;
    const rb = r * (1.1 - 0.1 * (y0 / h)), rt = last ? r * cap : r * (1.1 - 0.1 * (y1 / h));
    kit.put(key, M.paint, K.paint(K.place(new THREE.CylinderGeometry(rt, rb, y1 - y0, sides), x, (y0 + y1) / 2, z, { yaw: salt + k * 0.4 }), STRATA[(k + salt) % STRATA.length], hash01(x, z, salt + k) - 0.5), { noCast });
  }
}

/** A half ring of rock: two pillars `gap` apart and a squashed torus arch over them. */
function arch(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {{ x: number, z: number, r: number }[]} */ legs, /** @type {number} */ legH, /** @type {number} */ rise, /** @type {number} */ salt, hex = STRATA[3], { noCast = false, legs: withLegs = true } = {}) {
  const [a, c] = legs, mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2, half = Math.abs(c.x - a.x) / 2;
  if (withLegs) for (const [i, l] of legs.entries()) kit.put(key, M.paint, K.paint(K.place(new THREE.CylinderGeometry(l.r * 0.92, l.r * 1.12, legH, 8), l.x, legH / 2, l.z), STRATA[(i + salt) % 3], i * 0.4), { noCast });
  const tube = a.r * 0.8; // thinner than the leg tops, so the arch and its legs share no vertex (they are two pieces to the eye and to test/solidprops.test.js)
  kit.put(key, M.paint, K.paint(K.place(new THREE.TorusGeometry(half, tube, 6, 22, Math.PI), mx, legH, mz, { sy: rise / half }), hex, 0.3), { noCast });
}

function drawRim(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.rimRocks().forEach((c, i) => {
    if (c.r < 0.45) { // the landing shelf's cairn: a stack of three flat stones
      for (let k = 0; k < 3; k++) kit.put('rocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.42 - k * 0.1, 0.5 - k * 0.1, 0.22, 7), c.x, 0.11 + k * 0.22, c.z, { yaw: k }), 0xb98862, k * 0.3));
      return;
    }
    kit.put('rocks', M.paint, K.paint(K.blob(c.x, 0.22, c.z, 0.62 + hash01(c.x, c.z, 5) * 0.14, 500 + i, { detail: 0, squash: 0.85 }), STRATA[1 + (i % 3)], hash01(c.x, 1, i) - 0.5));
  });
}

function drawButtes(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.BUTTES.forEach((t, i) => kit.put('buttes', M.paint, R.mass(t.x, 0, t.z, t.r * 0.86, t.h, R.butteSteps(10 + i), R.BEDS.cap, { n: 8, salt: 10 + i, ax: 1.08, az: 0.94, yaw: 0.5 + i * 1.3, lump: 0.1 })));
}

function drawFins(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const F = P.FINS, len = Math.abs(F.maxZ - F.minZ) + F.w, cz = (F.minZ + F.maxZ) / 2;
  F.cols.forEach((x, i) => kit.put('fins', M.paint, R.fin(x, cz, F.w, len, F.h + 0.02, 30 + i))); // courses of sandstone, flat on top (the hop gaps are a later slice)
}

function drawArches(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  arch(kit, M, 'arches', [...P.FREESTANDING_ARCH.legs], 3.2, P.FREESTANDING_ARCH.span / 2 + 0.1, 1, P.LOOK.arch);
  arch(kit, M, 'arches', [...P.LONG_SPAN.legs], 5.5, 6.5, 2, P.LOOK.span); // the thin arch: 38 m wide and low, the path runs under it
  const [a, c] = P.DOUBLE_ARCH.legs;
  arch(kit, M, 'arches', [a, c], 2.2, 1.6, 0, P.LOOK.arch);
  arch(kit, M, 'arches', [{ ...a, z: a.z - 0.7 }, { ...c, z: c.z - 0.7 }], 2.2, 2.3, 1, STRATA[4], { legs: false }); // its twin, a little behind and taller, on the same two legs
}

function drawStones(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.BALANCED_ROCK;
  kit.put('rocks', M.paint, R.mass(B.x, 0, B.z, B.r * 0.72, 2.6, R.PEDESTAL, R.BEDS.cap, { n: 10, salt: 3, lump: 0.07 })); // the pedestal
  kit.put('rocks', M.paint, R.mass(B.x, 2.6, B.z, 1.55, 2.0, R.BOULDER, R.BEDS.cap, { n: 12, salt: 4, ax: 1.1, az: 0.92, lump: 0.1 })); // the boulder balanced on it
  const S = P.SUNSET_ROCK; // the knoll to sit beside and look from
  kit.put('rocks', M.paint, R.mass(S.x, 0, S.z, S.r * 0.95, S.h, R.KNOLL, R.BEDS.cap, { n: 12, salt: 5, ax: 1.1, az: 0.9, lump: 0.1 }));
  const F = P.FRAME_STONE; // the worn stone to sit on (its top is only seat-high; it is not a perch for the plan)
  kit.put('rocks', M.paint, K.paint(K.blob(F.x, 0.22, F.z, 0.7, 630, { detail: 1, squash: 0.6 }), 0xc9a487, 0.2));
  const m = P.ROAD.milePost; // the mile post: a plain stake with a cap and one band of paint, no words
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.22, 1.1, 0.22), m.x, 0.55, m.z), 0x8a6a48, 0));
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.26, 0.26, 0.26), m.x, 1.14, m.z), 0xe8e0cc, 0));
}

function drawCairns(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.crustCairns().forEach((c, i) => {
    kit.put('rocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(c.r * 0.8, c.r * 1.15, 0.2, 6), c.x, 0.1, c.z, { yaw: i }), 0xb98862, hash01(c.x, c.z, 9) - 0.5));
    kit.put('rocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(c.r * 0.5, c.r * 0.8, 0.18, 6), c.x, 0.29, c.z, { yaw: i * 2 }), 0xc9a074, hash01(c.x, c.z, 10) - 0.5));
  });
}

/** The seeded plants: the smaller are sagebrush (low grey-green domes), the bigger junipers (a trunk and dark crowns). The collider is the trunk. */
function drawPlants(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const all = [...P.flatsScatter(), ...P.windowsScatter()];
  all.forEach((t, i) => {
    if (t.s < 0.85) {
      kit.put('sage', M.paint, K.paint(K.blob(t.x, 0.3 * t.s, t.z, 0.75 * t.s, 700 + i, { detail: 1, squash: 0.62 }), t.colour, 0.2), { noCast: true });
      kit.put('sage', M.paint, K.paint(K.blob(t.x + 0.3 * t.s, 0.22 * t.s, t.z - 0.2 * t.s, 0.45 * t.s, 740 + i, { detail: 0, squash: 0.7 }), P.LOOK.sage, -0.3), { noCast: true });
    } else {
      kit.put('plants', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.14 * t.s, 0.22 * t.s, 1.3 * t.s, 5), t.x, 0.65 * t.s, t.z), 0x6a4a34, 0));
      kit.put('plants', M.paint, K.paint(K.blob(t.x, 1.55 * t.s, t.z, 0.95 * t.s, 780 + i, { detail: 1, squash: 0.95 }), P.LOOK.juniper, t.yaw * 0.1 - 0.3));
      kit.put('plants', M.paint, K.paint(K.blob(t.x + 0.4 * t.s, 1.05 * t.s, t.z + 0.2 * t.s, 0.6 * t.s, 820 + i, { detail: 0, squash: 0.9 }), P.LOOK.juniper, 0.3));
    }
  });
  const J = P.JUNIPER_SHADE; // Mosey's juniper: older and wider than the rest, a pool of shade under it
  kit.put('plants', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.28, 0.42, 1.8, 6), J.x, 0.9, J.z), 0x5e4230, 0));
  kit.put('plants', M.paint, K.paint(K.blob(J.x, 2.5, J.z, 1.9, 850, { detail: 1, squash: 0.8 }), P.LOOK.juniper, 0));
  kit.put('plants', M.paint, K.paint(K.blob(J.x - 1.0, 2.0, J.z + 0.5, 1.2, 851, { detail: 0, squash: 0.85 }), P.LOOK.juniper, 0.3));
}

/** The far skyline: flat-topped mesas only, ringed round the place beyond its edges, in haze (fog is off on these: the haze is painted). No spire, no pinnacle. */
function drawFar(/** @type {K.Kit} */ kit) {
  const far = litMaterial(0xffffff, { vertexColors: true, roughness: 1 });
  far.fog = false;
  // [x, z, radius at the foot, height] east and west of the Flats, to the north behind the Long Span, and far to the south
  const mesas = [[-96, 20, 22, 20], [-88, -30, 28, 26], [-100, -85, 24, 22], [-70, -150, 30, 24], [-20, -165, 36, 28], [40, -160, 30, 22], [90, -140, 32, 26], [100, -80, 26, 20], [96, -25, 30, 24], [92, 30, 22, 18], [30, 85, 30, 18], [-50, 90, 34, 22], [-110, 70, 26, 16]];
  const M = { paint: far };
  mesas.forEach(([x, z, r, h], i) => {
    for (let k = 0; k < 3; k++) {
      const y0 = (h * k) / 3, y1 = (h * (k + 1)) / 3, f = (/** @type {number} */ v) => r * (1 - 0.28 * (v / h));
      kit.put('far', M.paint, K.paint(K.place(new THREE.CylinderGeometry(k === 2 ? r * 0.74 : f(y1), f(y0), y1 - y0, 8), x, (y0 + y1) / 2, z, { yaw: i }), MESA[(i + k) % MESA.length], 0), { noCast: true });
    }
  });
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('redrockdesertb');
    drawRim(kit, M);
    drawButtes(kit, M);
    drawFins(kit, M);
    drawArches(kit, M);
    drawStones(kit, M);
    drawCairns(kit, M);
    drawPlants(kit, M);
    drawFar(kit);
    paintRedrockdesertGround(scene); // the sand plane's own material, painted; the life tiers it and adds the stones
    for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
  },
  colliders: () => [],
  water: drawRedrockWater, // the rock pool and the wash's cobbles, painted into the place's own paint and water meshes (redrockdesert.js calls it)
  life(/** @type {Parameters<typeof createRedrockdesertLife>[0] & { water?: boolean }} */ ctx) { // the animals, and the pool's damp bank and rings (`water: false` leaves them out)
    const life = createRedrockdesertLife(ctx), water = ctx.water === false ? null : createRedrockWater(ctx);
    return withRedrockdesertGround(withUndergrowth({ ...life, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); water?.update(t, cat); }, dispose() { water?.dispose(); life.dispose(); } }, ctx), ctx);
  },
});
