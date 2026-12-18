import * as THREE from 'three';
import { colorParts } from './dressing.js';
import { withLocalUuids } from './localuuids.js';

// Park beauty pass PRK-4: a picnic blanket, basket, thermos, and kite on the
// lawn near the bench (src/jobs/places/park.js BENCH, CHILD, LIMB points).
// The pieces are flat (they lie on the trail top), so they are returned as parts
// for addParkBeauty() to merge into the existing parkBeauty mesh: no new mesh,
// no new draw. The low tier drops the kite and the cups.
// Triangle budget: 54 on the high tier, 40 on the low (the Park's triangle row was raised by 50 for it,
// test/fixtures/area-budgets.json): blanket 18 (one base square plus eight dark checks lifted a hair above it),
// basket 8, cloth 8, thermos 6, cups 10 (high tier), kite and tail 4 (high tier).

export const PICNIC_X = 0;
export const PICNIC_Z = 24;
// The park's trail runs over the picnic spot at y 0.01 (pathribbon.js), so the pieces lie on it, not under it.
const LIFT = 0.012;

const TONES = {
  blanket1: 0xf5e6d3, blanket2: 0x9b6b2d, // checked pattern
  basket: 0xa0754e,
  cloth: 0xe8dcc8,
  thermos: 0xc41e3a,
  cup1: 0xffffff, cup2: 0x2f6fb3, // blue: a green cup vanished into the lawn
  kite: 0xff6b35,
  kiteTail: 0xffe66d,
};

/** @return {{ parts: THREE.BufferGeometry[], add: (geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, opts?: { yaw?: number, sx?: number, sy?: number, sz?: number, rx?: number, rz?: number }) => void }} */
function kit() {
  /** @type {THREE.BufferGeometry[]} */
  const parts = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  return {
    parts,
    add(geo, color, x, y, z, { yaw = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0 } = {}) {
      e.set(rx, yaw, rz, 'YXZ');
      q.setFromEuler(e);
      s.set(sx, sy, sz);
      p.set(x, y, z);
      geo.applyMatrix4(m4.compose(p, q, s));
      parts.push(colorParts(geo, color));
    },
  };
}

/** @param {ReturnType<typeof kit>} k */
function blanket(k) {
  // A 1.2 m checked blanket: one light base square, then the dark checks lifted just above it
  const size = 1.2;
  const check = 0.3;
  const flat = { rx: -Math.PI / 2 };
  k.add(new THREE.PlaneGeometry(size, size), TONES.blanket1, PICNIC_X, LIFT + 0.0005, PICNIC_Z, flat);
  for (let i = 0; i < size / check; i++) {
    for (let j = 0; j < size / check; j++) {
      if ((i + j) % 2 === 0) continue;
      const x = PICNIC_X + i * check - size / 2 + check / 2;
      const z = PICNIC_Z + j * check - size / 2 + check / 2;
      k.add(new THREE.PlaneGeometry(check, check), TONES.blanket2, x, LIFT + 0.0025, z, flat);
    }
  }
}

/** @param {ReturnType<typeof kit>} k */
function basket(k) {
  // A woven basket and its cloth: flat discs, barely above the ground
  const flat = { rx: -Math.PI / 2 };
  const x = PICNIC_X + 0.3, z = PICNIC_Z - 0.3;
  k.add(new THREE.CircleGeometry(0.28, 8), TONES.basket, x, LIFT + 0.008, z, flat);
  k.add(new THREE.CircleGeometry(0.288, 8), TONES.cloth, x, LIFT + 0.016, z, flat);
}

/** @param {ReturnType<typeof kit>} k */
function drinks(k) {
  // A thermos and two cups: very low flat discs
  const flat = { rx: -Math.PI / 2 };
  k.add(new THREE.CircleGeometry(0.06, 6), TONES.thermos, PICNIC_X - 0.25, LIFT + 0.013, PICNIC_Z, flat);
  k.add(new THREE.CircleGeometry(0.05, 5), TONES.cup1, PICNIC_X - 0.05, LIFT + 0.01, PICNIC_Z - 0.25, flat);
  k.add(new THREE.CircleGeometry(0.047, 5), TONES.cup2, PICNIC_X + 0.2, LIFT + 0.009, PICNIC_Z + 0.15, flat);
}

/** @param {ReturnType<typeof kit>} k */
function kite(k) {
  // A kite lying folded on the grass, with two short tail pieces curling away
  k.add(new THREE.PlaneGeometry(0.3, 0.4), TONES.kite, PICNIC_X + 0.35, LIFT + 0.004, PICNIC_Z + 0.45, { rx: -Math.PI / 2, rz: 0.15 });
  for (let i = 0; i < 2; i++) {
    k.add(
      new THREE.PlaneGeometry(0.05, 0.08),
      TONES.kiteTail,
      PICNIC_X + 0.35 + Math.cos(0.2 + i * 0.5) * (0.2 + i * 0.08),
      LIFT + 0.003 + i * 0.0005,
      PICNIC_Z + 0.45 + 0.2 + Math.sin(0.2 + i * 0.5) * (i * 0.1),
      { rx: -Math.PI / 2, rz: i * 0.3 },
    );
  }
}

/** The picnic's coloured flat pieces for one water-quality tier, ready to merge into parkBeauty.
 * @param {{ name?: string } | undefined} tier
 * @return {THREE.BufferGeometry[]} */
export function picnicParts(tier) {
  // the geometries' uuids come from the local stream, so the area's Math.random draw count does not move
  return withLocalUuids('park-picnic', () => {
    const k = kit();
    blanket(k);
    basket(k);
    drinks(k);
    if (tier?.name !== 'low') kite(k);
    return k.parts;
  });
}

/** Triangles the picnic adds on a tier (a test helper, and the number the Park's pins are read against).
 * @param {{ name?: string } | undefined} tier */
export function picnicTriangles(tier) {
  const parts = picnicParts(tier);
  let n = 0;
  for (const g of parts) n += g.attributes.position.count / 3;
  for (const g of parts) g.dispose();
  return n;
}
