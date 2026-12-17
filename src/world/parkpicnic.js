import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorParts, dressMesh } from './dressing.js';
import { withLocalUuids } from './localuuids.js';
import { mulberry32, seedFromCode } from '../rng.js';

// Park beauty pass PRK-4: a picnic blanket, basket, thermos, and kite on the
// lawn near the bench (src/jobs/places/park.js BENCH, CHILD, LIMB points).
// One merged noCast mesh (parkPicnic), positioned at (0, 0, 24), clear of
// the picnic job's points by 1.2m+. The low tier drops the kite and cups.

export const PICNIC_X = 0;
export const PICNIC_Z = 24;

const TONES = {
  blanket1: 0xf5e6d3, blanket2: 0x9b6b2d, // checked pattern
  basket: 0xa0754e,
  cloth: 0xe8dcc8,
  thermos: 0xc41e3a,
  cup1: 0xffffff, cup2: 0x4a7c59,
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

/** @param {ReturnType<typeof kit>} k
 * @param {() => number} rnd */
function blanket(k, rnd) {
  // A checked blanket on the ground: alternating squares in two colors
  const size = 1.2;
  const squareSize = 0.3;
  const y = 0.0005; // just above ground
  for (let i = 0; i < size / squareSize; i++) {
    for (let j = 0; j < size / squareSize; j++) {
      const isEven = (i + j) % 2 === 0;
      const color = isEven ? TONES.blanket1 : TONES.blanket2;
      const sx = i * squareSize - size / 2;
      const sz = j * squareSize - size / 2;
      k.add(
        new THREE.PlaneGeometry(squareSize, squareSize),
        color,
        PICNIC_X + sx + squareSize / 2,
        y,
        PICNIC_Z + sz + squareSize / 2,
        { rx: -Math.PI / 2 },
      );
    }
  }
}

/** @param {ReturnType<typeof kit>} k */
function basket(k) {
  // A woven basket: very flat disc (barely above ground)
  const basketR = 0.28;
  const basketH = 0.015;
  k.add(
    new THREE.CylinderGeometry(basketR, basketR * 1.01, basketH, 8),
    TONES.basket,
    PICNIC_X + 0.3,
    basketH / 2 + 0.0005,
    PICNIC_Z - 0.3,
  );

  // Cloth draped over the basket: an even flatter disc
  k.add(
    new THREE.CylinderGeometry(basketR + 0.008, basketR + 0.005, 0.002, 8),
    TONES.cloth,
    PICNIC_X + 0.3,
    basketH + 0.001,
    PICNIC_Z - 0.3,
  );
}

/** @param {ReturnType<typeof kit>} k */
function drinks(k) {
  // A thermos: very low disc
  k.add(
    new THREE.CylinderGeometry(0.06, 0.055, 0.025, 6),
    TONES.thermos,
    PICNIC_X - 0.25,
    0.0125,
    PICNIC_Z,
  );

  // A cup: smaller very low disc, placed nearby
  k.add(
    new THREE.CylinderGeometry(0.05, 0.05, 0.02, 5),
    TONES.cup1,
    PICNIC_X - 0.05,
    0.01,
    PICNIC_Z - 0.25,
  );

  // Another cup in a different color
  k.add(
    new THREE.CylinderGeometry(0.045, 0.05, 0.018, 5),
    TONES.cup2,
    PICNIC_X + 0.2,
    0.009,
    PICNIC_Z + 0.15,
  );
}

/** @param {ReturnType<typeof kit>} k
 * @param {() => number} rnd */
function kite(k, rnd) {
  // A kite lying folded on the grass with tail curled
  // Main kite diamond: a plane on the ground
  const kiteGeo = new THREE.PlaneGeometry(0.3, 0.4);
  k.add(
    kiteGeo,
    TONES.kite,
    PICNIC_X + 0.35,
    0.004,
    PICNIC_Z + 0.45,
    { rx: -Math.PI / 2, rz: 0.15 }, // slightly tilted
  );

  // Kite tail: short segments that curve away
  for (let i = 0; i < 2; i++) {
    const tailLen = 0.08;
    const tailWidth = 0.05;
    k.add(
      new THREE.PlaneGeometry(tailWidth, tailLen),
      TONES.kiteTail,
      PICNIC_X + 0.35 + Math.cos(0.2 + i * 0.5) * (0.2 + i * 0.08),
      0.003 + i * 0.0005,
      PICNIC_Z + 0.45 + 0.2 + Math.sin(0.2 + i * 0.5) * (i * 0.1),
      { rx: -Math.PI / 2, rz: i * 0.3 },
    );
  }
}

/** @param {THREE.Scene} scene */
export function addParkPicnic(scene, /** @type {{ name?: string } | undefined} */ tier) {
  const isHighTier = tier?.name !== 'low';
  /** @type {ReturnType<typeof kit>} */
  const k = kit();
  const rnd = mulberry32(seedFromCode('park-picnic'));
  const mesh = withLocalUuids('park-picnic', () => {
    blanket(k, rnd);
    basket(k);
    drinks(k);
    if (isHighTier) kite(k, rnd);
    const m = dressMesh([mergeGeometries(k.parts, false)], {
      name: 'parkPicnic',
      side: THREE.FrontSide,
      roughness: 0.85,
    });
    m.userData.noCast = true;
    return m;
  });
  for (const p of k.parts) p.dispose();
  scene.add(mesh);
  return mesh;
}
