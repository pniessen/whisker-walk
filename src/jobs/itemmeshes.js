// =============================================================================
// PLACE JOBS: WHAT A CARRIED JOB ITEM LOOKS LIKE (seams S1, item 6). Lazy jobs chunk only.
// buildItemMesh(kind) -> a small prebuilt Object3D (origin at its middle) handed to carryables.addHidden({ mesh }); itemLabel(kind) -> the plain
// string the carry prompts say ("E — pick up the sardine"). kinds = recipe.js's ITEM_KINDS. Each mesh is low-poly (300 triangles at most; the
// kitten is a whole small cat), lit like the world (the walk's litMaterial; flat normals) and casts no shadow. Only the three.js members walk.js hands the chunk are used.
// =============================================================================
import { THREE, buildCat, buildCritter, litMaterial, phrase } from './tools.js';
/** @typedef {import('../types/jobs.js').JobNode} JobNode */

// One literal phrase() call per id (the phrase-table guard reads them); the lines live in jobwords.js.
/** @typedef {import('three').Group} Group */
const LABELS = {
  sardine: () => phrase('job.item.sardine'),
  key: () => phrase('job.item.key'),
  kitten: () => phrase('job.item.kitten'),
  mouse: () => phrase('job.item.mouse'),
  fish: () => phrase('job.item.fish'),
  'sea-glass': () => phrase('job.item.sea-glass'),
  camera: () => phrase('job.item.camera'),
  seedbag: () => phrase('job.item.seedbag'),
  sandwich: () => phrase('job.item.sandwich'),
  pin: () => phrase('job.item.pin'),
  chick: () => phrase('job.item.chick'),
  cheese: () => phrase('job.item.cheese'),
  toymouse: () => phrase('job.item.toymouse'),
  flag: () => phrase('job.item.flag'),
  glasses: () => phrase('job.item.glasses'),
  kite: () => phrase('job.item.kite'),
  hat: () => phrase('job.item.hat'),
  egg: () => phrase('job.item.egg'),
  gingerbread: () => phrase('job.item.gingerbread'),
  parrotchick: () => phrase('job.item.parrotchick'),
  batpup: () => phrase('job.item.batpup'),
  duckling: () => phrase('job.item.duckling'),
  frog: () => phrase('job.item.frog'),
  lamp: () => phrase('job.item.lamp'),
  parcel: () => phrase('job.item.parcel'),
};
export const itemLabel = (/** @type {string} */ kind) => LABELS[/** @type {keyof typeof LABELS} */ (kind)]?.() ?? '';

export const KITTEN_SCALE = 0.6; // big enough to read as a kitten from across a quay

export function geometry(/** @type {number[]} */ pos, /** @type {number[]} */ index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  const flat = g.toNonIndexed(); // one normal per face: the low-poly look, and a lit material has something to shade
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}

// A box w x h x d (12 triangles).
export function boxGeo(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) {
  const x = w / 2, y = h / 2, z = d / 2;
  const pos = [-x, -y, -z, x, -y, -z, x, y, -z, -x, y, -z, -x, -y, z, x, -y, z, x, y, z, -x, y, z];
  const index = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 6, 2, 3, 7, 6, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5];
  return geometry(pos, index);
}

// A fish-like spindle along x: tips at +-len/2, a ring of `sides` points in the middle, ry tall and rz wide (2 * sides triangles).
export function spindleGeo(/** @type {number} */ len, /** @type {number} */ ry, /** @type {number} */ rz, sides = 6) {
  const pos = [-len / 2, 0, 0, len / 2, 0, 0];
  for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pos.push(0, Math.sin(a) * ry, Math.cos(a) * rz); }
  const index = [];
  for (let i = 0; i < sides; i++) { const a = 2 + i, b = 2 + ((i + 1) % sides); index.push(0, b, a, 1, a, b); }
  return geometry(pos, index);
}

// A round ball of radius r: `sides` round, `rings` from the bottom to the top (2 * sides * (rings - 1) triangles).
export function ballGeo(/** @type {number} */ r, sides = 10, rings = 7) {
  const pos = [0, -r, 0, 0, r, 0];
  for (let j = 1; j < rings; j++) {
    const b = (j / rings) * Math.PI - Math.PI / 2;
    for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pos.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r); }
  }
  const index = /** @type {number[]} */ ([]), at = (/** @type {number} */ j, /** @type {number} */ i) => 2 + j * sides + (i % sides), top = rings - 2;
  for (let i = 0; i < sides; i++) {
    index.push(0, at(0, i), at(0, i + 1), 1, at(top, i + 1), at(top, i));
    for (let j = 0; j < top; j++) index.push(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j, i + 1));
  }
  return geometry(pos, index);
}

// A ball as a mesh of its own, lit like the world, that casts no shadow (the fair juggler's juggling balls).
export function ballMesh(/** @type {number} */ r, /** @type {number} */ colour, /** @type {string} */ name) {
  const m = new THREE.Mesh(ballGeo(r), /** @type {import('three').Material} */ (litMaterial(colour)));
  m.name = name;
  m.castShadow = false;
  m.userData.noCast = true;
  return m;
}

// A prism standing on y, `sides` round, radius r, height h, capped (4 * sides triangles).
export function prismGeo(/** @type {number} */ sides, /** @type {number} */ r, /** @type {number} */ h) {
  const pos = [0, -h / 2, 0, 0, h / 2, 0];
  for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pos.push(Math.cos(a) * r, -h / 2, Math.sin(a) * r); }
  for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pos.push(Math.cos(a) * r, h / 2, Math.sin(a) * r); }
  const index = [];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides, b0 = 2 + i, b1 = 2 + j, t0 = 2 + sides + i, t1 = 2 + sides + j;
    index.push(0, b1, b0, 1, t0, t1, b0, b1, t1, b0, t1, t0);
  }
  return geometry(pos, index);
}

// An egg standing on end, `r` at its widest and 2 * `half` tall: h runs -1 (the blunt bottom) to 1 (the narrow top). Smooth-shaded.
const eggRadius = (/** @type {number} */ r, /** @type {number} */ h) => r * Math.sqrt(Math.max(0, 1 - h * h)) * (1 - 0.14 * h);
function eggGeo(/** @type {number} */ r, /** @type {number} */ half, sides = 14, rings = 10) {
  const pos = [], index = [];
  for (let j = 0; j <= rings; j++) {
    const h = -Math.cos((j / rings) * Math.PI);
    for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pos.push(Math.cos(a) * eggRadius(r, h), h * half, Math.sin(a) * eggRadius(r, h)); }
  }
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < sides; i++) {
      const a = j * sides + i, b = j * sides + ((i + 1) % sides), c = a + sides, d = b + sides;
      if (j) index.push(a, d, b);
      if (j < rings - 1) index.push(a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function part(/** @type {Group} */ group, /** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ color, /** @type {{ at?: [number, number, number], rot?: [number, number, number], opacity?: number }} */ { at = [0, 0, 0], rot = [0, 0, 0], opacity = 1 } = {}) {
  const mat = litMaterial(color, opacity < 1 ? { transparent: true, opacity } : {});
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...at);
  m.rotation.set(...rot);
  m.castShadow = false;
  m.userData.noCast = true;
  group.add(m);
  return m;
}

// A fluffy round bird (a chick, a duckling, a parrot chick): a round body, a head on it, a bill, a wing each side, an optional crest. Origin at its middle.
function fluffyBird(/** @type {Group} */ g, /** @type {{ body: number, wing: number, beak: number, bill: 'flat' | 'point', billSize?: number[], crest?: number, size?: number }} */ { body, wing, beak, bill, billSize, crest, size = 1.8 }) {
  g.scale.setScalar(size);
  part(g, prismGeo(10, 0.055, 0.07), body); // round body, y -0.035..0.035
  part(g, prismGeo(8, 0.04, 0.05), body, { at: [0.02, 0.06, 0] }); // head, y 0.035..0.085, sitting on the body
  if (bill === 'point') part(g, spindleGeo(0.03, 0.01, 0.01, 4), beak, { at: [0.06, 0.06, 0] }); // small pointed bill
  else part(g, boxGeo(.../** @type {[number, number, number]} */ (billSize ?? [0.045, 0.01, 0.04])), beak, { at: [0.06, 0.06, 0] }); // wide flat bill
  for (const z of [-0.028, 0.028]) part(g, boxGeo(0.012, 0.012, 0.012), 0x222222, { at: [0.045, 0.065, z] }); // eyes on the head's sides
  for (const z of [-0.056, 0.056]) part(g, boxGeo(0.05, 0.04, 0.012), wing, { at: [-0.01, 0, z] }); // wings, on the body's sides
  if (crest) part(g, prismGeo(3, 0.018, 0.02), crest, { at: [-0.01, 0.08, 0] }); // crest, touching the top of the head
}

/** @type {Record<string, (g: Group) => void>} */
const BUILDERS = {
  seedbag(/** @type {Group} */ g) {
    g.scale.setScalar(1.6);
    part(g, prismGeo(8, 0.035, 0.06), 0xc9a46b); // burlap sack, y -0.03..0.03
    part(g, prismGeo(8, 0.022, 0.02), 0xc9a46b, { at: [0, 0.035, 0] }); // tapering shoulder, y 0.025..0.045
    part(g, boxGeo(0.03, 0.012, 0.03), 0x7a5a32, { at: [0, 0.048, 0] }); // narrow neck, y 0.042..0.054
    part(g, prismGeo(6, 0.012, 0.01), 0xf2d15a, { at: [0, 0.059, 0] }); // seeds spilling from the top, y 0.054..0.064
  },
  sandwich(/** @type {Group} */ g) {
    g.scale.setScalar(1.6);
    part(g, boxGeo(0.14, 0.02, 0.11), 0xe0a85a, { at: [0, -0.02, 0] }); // bottom slice
    part(g, boxGeo(0.13, 0.012, 0.1), 0x6fbf4a, { at: [0, -0.004, 0] }); // lettuce
    part(g, boxGeo(0.13, 0.008, 0.1), 0xf5d04a, { at: [0, 0.006, 0] }); // cheese
    part(g, boxGeo(0.14, 0.02, 0.11), 0xe0a85a, { at: [0, 0.02, 0] }); // top slice
  },
  pin(/** @type {Group} */ g) {
    g.scale.setScalar(2.4);
    part(g, prismGeo(8, 0.011, 0.064), 0x2b2b33, { at: [0, -0.07, 0] }); // thin handle, y -0.102..-0.038
    part(g, prismGeo(8, 0.03, 0.08), 0xe0443a); // fat body, y -0.04..0.04
    part(g, prismGeo(8, 0.031, 0.01), 0xffffff, { at: [0, -0.015, 0] }); // white stripes
    part(g, prismGeo(8, 0.031, 0.01), 0xffffff, { at: [0, 0.015, 0] });
    part(g, prismGeo(8, 0.02, 0.024), 0x3a6fe0, { at: [0, 0.052, 0] }); // narrow blue neck, y 0.04..0.064
    part(g, prismGeo(8, 0.026, 0.024), 0xffe04a, { at: [0, 0.074, 0] }); // yellow top, y 0.062..0.086
  },
  chick(/** @type {Group} */ g) {
    fluffyBird(g, { body: 0xfff1a6, wing: 0xf2d98a, beak: 0xf08a24, bill: 'point' });
  },
  duckling(/** @type {Group} */ g) {
    const duck = /** @type {Group} */ (buildCritter('duck', { duck: 'duckling' })); // the game's duck as a chick of itself (src/duckmodel.js)
    duck.scale.setScalar(0.55);
    duck.translateY(-0.1); // its middle at the origin (an offset inside the item's own group, not a height over the ground)
    for (const m of /** @type {import('three').Mesh[]} */ (duck.children)) { m.castShadow = false; m.userData.noCast = true; }
    const turn = new THREE.Group(); // the items' creatures face +x
    turn.rotation.y = -Math.PI / 2;
    turn.add(duck);
    g.add(turn);
  },
  parrotchick(/** @type {Group} */ g) {
    fluffyBird(g, { body: 0x3bbf4a, wing: 0x2a9a3a, beak: 0xe0443a, bill: 'point', crest: 0xe0443a, size: 3.6 }); // bigger than a chick (about 0.45 m): the jungle's baby parrot is a hopping character a child must spot across the grove
  },
  cheese(/** @type {Group} */ g) {
    g.scale.setScalar(2);
    part(g, prismGeo(12, 0.06, 0.05), 0xf2c94c); // truckle, y -0.025..0.025
    part(g, prismGeo(12, 0.062, 0.008), 0xd49a1f, { at: [0, -0.021, 0] }); // rind at the bottom
    part(g, prismGeo(3, 0.04, 0.05), 0xffe27a, { at: [0.03, 0, 0] }); // the wedge cut off, its cut top level with the truckle's
    for (const [x, z] of [[0.05, 0], [0.035, 0.01], [0.03, -0.012]]) part(g, boxGeo(0.008, 0.006, 0.008), 0x6b4a10, { at: [x, 0.0255, z] }); // holes on the cut top
  },
  toymouse(/** @type {Group} */ g) {
    g.scale.setScalar(2.2);
    part(g, spindleGeo(0.08, 0.03, 0.03, 6), 0x7f8a99); // felt body: nose at +x, tail end at -x
    for (const z of [-0.01, 0.01]) part(g, prismGeo(8, 0.016, 0.006), 0x7f8a99, { at: [0.015, 0.016, z], rot: [Math.PI / 2, 0, 0] }); // round ears on top, near the head
    for (const z of [-0.011, 0.011]) part(g, boxGeo(0.006, 0.006, 0.006), 0x222222, { at: [0.022, 0.002, z] }); // eyes on the head's sides, before the nose
    part(g, boxGeo(0.11, 0.004, 0.004), 0xf2e6c9, { at: [-0.09, 0, 0] }); // string tail, from the tail end
  },
  flag(/** @type {Group} */ g) {
    g.scale.setScalar(1.4);
    part(g, boxGeo(0.008, 0.2, 0.008), 0x8a6a3a); // pole, y -0.1..0.1
    part(g, prismGeo(3, 0.05, 0.005), 0xe03c3c, { at: [0.027, 0.047, 0], rot: [Math.PI / 2, 0, 0] }); // triangle flag hung from the top, its near edge inside the pole
    part(g, prismGeo(6, 0.012, 0.012), 0xffd24a, { at: [0, 0.1, 0] }); // ball on top
  },
  glasses(/** @type {Group} */ g) {
    g.scale.setScalar(2);
    for (const x of [-0.03, 0.03]) {
      part(g, prismGeo(10, 0.03, 0.006), 0x2b2b33, { at: [x, 0, 0], rot: [Math.PI / 2, 0, 0] }); // frame
      part(g, prismGeo(10, 0.024, 0.004), 0xbfe6ff, { at: [x, 0, 0.004], rot: [Math.PI / 2, 0, 0], opacity: 0.6 }); // lens
    }
    part(g, boxGeo(0.02, 0.004, 0.004), 0x2b2b33, { at: [0, 0.006, 0] }); // bridge
    for (const x of [-0.06, 0.06]) part(g, boxGeo(0.005, 0.005, 0.09), 0x2b2b33, { at: [x, 0, -0.035] }); // arms, from the outer rims back
  },
  kite(/** @type {Group} */ g) {
    g.scale.setScalar(1.9); // big: it is seen from across a village (the Treehouse job)
    part(g, spindleGeo(0.16, 0.06, 0.006, 4), 0xff7a1a, { rot: [0, 0, Math.PI / 2] }); // diamond, tips at y +-0.08
    part(g, boxGeo(0.008, 0.16, 0.004), 0xffffff); // upright spar
    part(g, boxGeo(0.08, 0.006, 0.004), 0xffffff, { at: [0, 0.02, 0] }); // cross spar, inside the diamond
    part(g, boxGeo(0.004, 0.105, 0.004), 0x6b4a2a, { at: [0, -0.1275, 0] }); // tail string, from the bottom tip down
    for (let i = 0; i < 3; i++) part(g, boxGeo(0.012, 0.012, 0.006), i % 2 ? 0xe03c3c : 0x2a6fe0, { at: [0, -0.1 - i * 0.03, 0] }); // tail bows on the string
  },
  hat(/** @type {Group} */ g) {
    g.scale.setScalar(1.6);
    part(g, prismGeo(14, 0.075, 0.01), 0xe6c46a); // brim
    part(g, prismGeo(12, 0.04, 0.04), 0xf0d27a, { at: [0, 0.025, 0] }); // crown, sitting on the brim
    part(g, prismGeo(12, 0.042, 0.014), 0xd23c3c, { at: [0, 0.012, 0] }); // red band
  },
  // One smooth, small, pale egg, wider at the bottom, with faint speckles. In her mouth it stays small (userData.carrySpan, carryfit.js).
  egg(/** @type {Group} */ g) {
    g.userData.carrySpan = 0.2;
    part(g, eggGeo(0.056, 0.075), 0xeee0bd);
    const spots = /** @type {number[]} */ ([]);
    for (let i = 0; i < 16; i++) { // each speckle a tiny flat triangle lying on the shell
      const h = -0.8 + (i % 8) * 0.22 + (i % 3) * 0.02, a = i * 2.4, s = 0.006;
      const at = (/** @type {number} */ side, /** @type {number} */ up) => { const k = h + up / 0.075, r = eggRadius(0.056, k) + 0.0007, b = a + side / r; return [Math.cos(b) * r, k * 0.075, Math.sin(b) * r]; };
      spots.push(...at(0, s * 0.8), ...at(s * 0.8, -s * 0.5), ...at(-s * 0.8, -s * 0.5));
    }
    part(g, geometry(spots, spots.filter((_, i) => i % 3 === 0).map((_, i) => i)), 0xb79b72);
  },
  gingerbread(/** @type {Group} */ g) {
    g.scale.setScalar(2.1); // (a child must spot it on the snow)
    part(g, boxGeo(0.1, 0.1, 0.02), 0xb8763a); // body, y -0.05..0.05
    part(g, boxGeo(0.07, 0.06, 0.02), 0xb8763a, { at: [0, 0.075, 0] }); // head, y 0.045..0.105
    for (const x of [-0.025, 0.025]) part(g, boxGeo(0.02, 0.02, 0.02), 0xb8763a, { at: [x, 0.11, 0], rot: [0, 0, Math.PI / 4] }); // ears
    for (const x of [-0.02, 0.02]) part(g, boxGeo(0.025, 0.04, 0.02), 0xb8763a, { at: [x, -0.065, 0] }); // legs, from the body's bottom
    for (const x of [-0.056, 0.056]) part(g, boxGeo(0.02, 0.04, 0.02), 0xb8763a, { at: [x, 0.01, 0] }); // arms, from the body's sides
    part(g, boxGeo(0.02, 0.05, 0.02), 0xb8763a, { at: [-0.052, -0.035, 0] }); // tail, against the body's left side
    for (const x of [-0.012, 0.012]) part(g, boxGeo(0.012, 0.012, 0.004), 0xffffff, { at: [x, 0.08, 0.012] }); // icing eyes
    part(g, boxGeo(0.04, 0.008, 0.004), 0xffffff, { at: [0, 0.055, 0.012] }); // icing smile
    part(g, boxGeo(0.012, 0.012, 0.004), 0xffffff, { at: [0, -0.01, 0.012] }); // icing button
  },
  batpup(/** @type {Group} */ g) {
    g.scale.setScalar(1.8);
    part(g, prismGeo(8, 0.045, 0.06), 0x4a3560); // round body, y -0.03..0.03
    part(g, prismGeo(8, 0.03, 0.04), 0x4a3560, { at: [0, 0.05, 0] }); // small head, y 0.03..0.07, on the body
    for (const x of [-0.014, 0.014]) part(g, prismGeo(3, 0.014, 0.02), 0x4a3560, { at: [x, 0.07, 0] }); // ears, on the head's top
    for (const z of [-0.05, 0.05]) part(g, boxGeo(0.08, 0.06, 0.012), 0x2e2440, { at: [0, -0.005, z] }); // folded wings
    for (const z of [-0.01, 0.01]) part(g, boxGeo(0.01, 0.01, 0.01), 0xffe060, { at: [0.026, 0.05, z] }); // eyes on the head's front
  },
  frog(/** @type {Group} */ g) {
    g.scale.setScalar(1.8);
    part(g, prismGeo(12, 0.06, 0.03), 0x4caf50); // squat body, y -0.015..0.015
    for (const x of [-0.025, 0.025]) {
      part(g, prismGeo(8, 0.022, 0.02), 0x7fd66a, { at: [x, 0.025, 0.025] }); // eye bumps on the body's top
      part(g, boxGeo(0.012, 0.012, 0.012), 0x111111, { at: [x, 0.025, 0.044] }); // pupils on the front of each bump
    }
    for (const x of [-0.07, 0.07]) part(g, boxGeo(0.04, 0.02, 0.05), 0x3d9a42, { at: [x, -0.015, 0.04] }); // legs
  },
  lamp(/** @type {Group} */ g) {
    g.scale.setScalar(2.2); // (a child must spot it floating on the water)
    part(g, prismGeo(8, 0.03, 0.012), 0x6b4a2a, { at: [0, -0.04, 0] }); // base
    part(g, prismGeo(8, 0.028, 0.06), 0xffd870); // glowing glass, y -0.03..0.03
    part(g, prismGeo(8, 0.032, 0.01), 0x6b4a2a, { at: [0, 0.035, 0] }); // cap
    part(g, boxGeo(0.006, 0.03, 0.006), 0x6b4a2a, { at: [0, 0.06, 0] }); // hanging loop post
  },
  parcel(/** @type {Group} */ g) {
    g.scale.setScalar(2.2);
    part(g, boxGeo(0.09, 0.06, 0.07), 0xc9a06a); // brown paper box
    part(g, boxGeo(0.092, 0.062, 0.012), 0xd23c3c); // ribbon round it
    part(g, boxGeo(0.012, 0.062, 0.072), 0xd23c3c); // ribbon the other way
  },
  sardine(/** @type {Group} */ g) {
    part(g, spindleGeo(0.16, 0.02, 0.03), 0xa9bccb);
    part(g, boxGeo(0.002, 0.04, 0.02), 0x7d93a6, { at: [-0.09, 0, 0], rot: [0, 0, 0] });
  },
  fish(/** @type {Group} */ g) {
    part(g, spindleGeo(0.22, 0.045, 0.03, 7), 0xe08a3c);
    part(g, boxGeo(0.002, 0.07, 0.04), 0xc66d24, { at: [-0.12, 0, 0] });
    part(g, boxGeo(0.04, 0.03, 0.002), 0xc66d24, { at: [0.0, 0.05, 0] });
  },
  mouse(/** @type {Group} */ g) {
    g.scale.setScalar(1.8); // (the Woods' hunted mouse: big enough to see lying in the leaves)
    part(g, spindleGeo(0.1, 0.035, 0.035, 6), 0x9a9aa6, { at: [0.01, 0, 0] });
    part(g, boxGeo(0.012, 0.03, 0.03), 0xd98a9a, { at: [0.03, 0.03, 0.02] });
    part(g, boxGeo(0.012, 0.03, 0.03), 0xd98a9a, { at: [0.03, 0.03, -0.02] });
    part(g, boxGeo(0.1, 0.006, 0.006), 0xd98a9a, { at: [-0.1, -0.015, 0] });
  },
  key(/** @type {Group} */ g) {
    part(g, prismGeo(8, 0.035, 0.01), 0xe0b840, { at: [-0.05, 0, 0], rot: [Math.PI / 2, 0, 0] });
    part(g, boxGeo(0.1, 0.01, 0.01), 0xe0b840, { at: [0.03, 0, 0] });
    part(g, boxGeo(0.012, 0.03, 0.01), 0xe0b840, { at: [0.07, -0.015, 0] });
    part(g, boxGeo(0.012, 0.022, 0.01), 0xe0b840, { at: [0.045, -0.011, 0] });
    g.scale.setScalar(3.2); // a big gold key: it has to read from across a yard
  },
  'sea-glass'(/** @type {Group} */ g) {
    part(g, spindleGeo(0.2, 0.09, 0.1, 5), 0xc9a0ff, { opacity: 0.9 }); // (big enough to see from a cat's height under the sea, with a shining halo of its own)
    part(g, spindleGeo(0.34, 0.16, 0.18, 5), 0xe6d2ff, { opacity: 0.3 });
    g.scale.setScalar(1.4);
  },
  camera(/** @type {Group} */ g) {
    g.scale.setScalar(2.4);
    part(g, boxGeo(0.11, 0.065, 0.045), 0x4a4d57);
    part(g, boxGeo(0.11, 0.02, 0.046), 0xbfc3cc, { at: [0, 0.0225, 0] });
    part(g, prismGeo(8, 0.022, 0.03), 0x23252b, { at: [0.0, -0.005, 0.035], rot: [Math.PI / 2, 0, 0] });
    part(g, boxGeo(0.03, 0.015, 0.02), 0xf0e6a0, { at: [-0.03, 0.04, 0] });
  },
  kitten(/** @type {Group} */ g) {
    const cat = buildCat('tabby', undefined, { simple: true });
    cat.scale.multiplyScalar(KITTEN_SCALE);
    cat.userData.noMerge = true;
    cat.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
    g.add(cat);
  },
};

// -> a small Object3D, or null for a kind with no drawing (the recipe checker already refuses those).
export function buildItemMesh(/** @type {string} */ kind) {
  const build = Object.hasOwn(BUILDERS, kind) ? BUILDERS[kind] : null;
  if (!build) return null;
  const g = new THREE.Group();
  g.name = `job-item-${kind}`;
  build(g);
  return g;
}
