// =============================================================================
// PLACE JOBS: WHAT A CARRIED JOB ITEM LOOKS LIKE (seams S1, item 6). Lazy jobs chunk only.
// buildItemMesh(kind) -> a small prebuilt Object3D (origin at its middle) handed to carryables.addHidden({ mesh }); itemLabel(kind) -> the plain
// string the carry prompts say ("E — pick up the sardine"). kinds = recipe.js's ITEM_KINDS. Each mesh is low-poly (300 triangles at most; the
// kitten is a whole small cat), lit like the world (the walk's litMaterial; flat normals) and casts no shadow. Only the three.js members walk.js hands the chunk are used.
// =============================================================================
import { THREE, buildCat, litMaterial, phrase } from './tools.js';

// One literal phrase() call per id (the phrase-table guard reads them); the lines live in jobwords.js.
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
};
export const itemLabel = (kind) => LABELS[kind]?.() ?? '';

const KITTEN_SCALE = 0.6; // big enough to read as a kitten from across a quay

export function geometry(pos, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  const flat = g.toNonIndexed(); // one normal per face: the low-poly look, and a lit material has something to shade
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}

// A box w x h x d (12 triangles).
export function boxGeo(w, h, d) {
  const x = w / 2, y = h / 2, z = d / 2;
  const pos = [-x, -y, -z, x, -y, -z, x, y, -z, -x, y, -z, -x, -y, z, x, -y, z, x, y, z, -x, y, z];
  const index = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 6, 2, 3, 7, 6, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5];
  return geometry(pos, index);
}

// A fish-like spindle along x: tips at +-len/2, a ring of `sides` points in the middle, ry tall and rz wide (2 * sides triangles).
export function spindleGeo(len, ry, rz, sides = 6) {
  const pos = [-len / 2, 0, 0, len / 2, 0, 0];
  for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pos.push(0, Math.sin(a) * ry, Math.cos(a) * rz); }
  const index = [];
  for (let i = 0; i < sides; i++) { const a = 2 + i, b = 2 + ((i + 1) % sides); index.push(0, b, a, 1, a, b); }
  return geometry(pos, index);
}

// A prism standing on y, `sides` round, radius r, height h, capped (4 * sides triangles).
export function prismGeo(sides, r, h) {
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

function part(group, geo, color, /** @type {{ at?: [number, number, number], rot?: [number, number, number], opacity?: number }} */ { at = [0, 0, 0], rot = [0, 0, 0], opacity = 1 } = {}) {
  const mat = litMaterial(color, opacity < 1 ? { transparent: true, opacity } : {});
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...at);
  m.rotation.set(...rot);
  m.castShadow = false;
  m.userData.noCast = true;
  group.add(m);
  return m;
}

// A fluffy round bird (a chick, a duckling, a parrot chick): a round body, a head, a beak, a wing each side, optional crest. Origin at its middle.
function fluffyBird(g, /** @type {{ body: number, wing: number, beak: number, beakSize: number[], crest?: number }} */ { body, wing, beak, beakSize, crest }) {
  g.scale.setScalar(1.8);
  part(g, prismGeo(10, 0.055, 0.07), body);
  part(g, prismGeo(8, 0.04, 0.05), body, { at: [0.02, 0.06, 0] });
  part(g, boxGeo(...beakSize), beak, { at: [0.06, 0.06, 0] });
  for (const z of [-0.028, 0.028]) part(g, boxGeo(0.012, 0.012, 0.012), 0x222222, { at: [0.045, 0.065, z] });
  for (const z of [-0.056, 0.056]) part(g, boxGeo(0.05, 0.04, 0.012), wing, { at: [-0.01, 0, z] });
  if (crest) part(g, prismGeo(3, 0.018, 0.02), crest, { at: [-0.01, 0.1, 0] });
}

const BUILDERS = {
  seedbag(g) {
    g.scale.setScalar(1.6);
    part(g, prismGeo(8, 0.035, 0.06), 0xc9a46b); // burlap sack
    part(g, boxGeo(0.03, 0.012, 0.03), 0x7a5a32, { at: [0, 0.04, 0] }); // gathered neck
    part(g, prismGeo(6, 0.012, 0.01), 0xf2d15a, { at: [0, 0.052, 0] }); // seeds spilling from the top
  },
  sandwich(g) {
    g.scale.setScalar(1.6);
    part(g, boxGeo(0.14, 0.02, 0.11), 0xe0a85a, { at: [0, -0.02, 0] }); // bottom slice
    part(g, boxGeo(0.13, 0.012, 0.1), 0x6fbf4a, { at: [0, -0.004, 0] }); // lettuce
    part(g, boxGeo(0.13, 0.008, 0.1), 0xf5d04a, { at: [0, 0.006, 0] }); // cheese
    part(g, boxGeo(0.14, 0.02, 0.11), 0xe0a85a, { at: [0, 0.02, 0] }); // top slice
  },
  pin(g) {
    g.scale.setScalar(1.6);
    part(g, prismGeo(8, 0.03, 0.09), 0xe0443a); // club body
    part(g, prismGeo(8, 0.031, 0.012), 0xffffff, { at: [0, 0.02, 0] }); // white stripes
    part(g, prismGeo(8, 0.031, 0.012), 0xffffff, { at: [0, -0.02, 0] });
    part(g, prismGeo(8, 0.022, 0.03), 0x3a6fe0, { at: [0, 0.06, 0] }); // blue neck
    part(g, prismGeo(8, 0.026, 0.02), 0xffe04a, { at: [0, 0.085, 0] }); // yellow top
  },
  chick(g) {
    fluffyBird(g, { body: 0xffe04a, wing: 0xf2c52e, beak: 0xf08a24, beakSize: [0.03, 0.012, 0.02] });
  },
  duckling(g) {
    fluffyBird(g, { body: 0xffd83a, wing: 0xf2c52e, beak: 0xf08a24, beakSize: [0.04, 0.012, 0.03] });
  },
  parrotchick(g) {
    fluffyBird(g, { body: 0x3bbf4a, wing: 0x2a9a3a, beak: 0xe0443a, beakSize: [0.03, 0.012, 0.02], crest: 0xe0443a });
  },
  cheese(g) {
    g.scale.setScalar(1.6);
    part(g, prismGeo(12, 0.06, 0.05), 0xf2c94c); // truckle
    part(g, prismGeo(12, 0.062, 0.008), 0xd49a1f, { at: [0, -0.021, 0] }); // rind
    part(g, prismGeo(3, 0.03, 0.05), 0xffe27a, { at: [0.09, 0, 0] }); // the wedge cut off
  },
  toymouse(g) {
    g.scale.setScalar(2.2);
    part(g, spindleGeo(0.08, 0.03, 0.03, 6), 0x7f8a99); // felt body
    for (const z of [-0.025, 0.025]) part(g, prismGeo(8, 0.016, 0.006), 0x7f8a99, { at: [0.03, 0.03, z], rot: [Math.PI / 2, 0, 0] }); // round ears
    for (const z of [-0.012, 0.012]) part(g, boxGeo(0.005, 0.005, 0.005), 0x222222, { at: [0.045, 0.01, z] }); // eyes
    part(g, boxGeo(0.1, 0.004, 0.004), 0xf2e6c9, { at: [-0.085, -0.01, 0] }); // string tail
  },
  flag(g) {
    g.scale.setScalar(1.4);
    part(g, boxGeo(0.008, 0.2, 0.008), 0x8a6a3a); // pole
    part(g, prismGeo(3, 0.05, 0.005), 0xe03c3c, { at: [0.04, 0.08, 0], rot: [Math.PI / 2, 0, 0] }); // triangle flag
    part(g, prismGeo(6, 0.012, 0.012), 0xffd24a, { at: [0, 0.1, 0] }); // ball on top
  },
  glasses(g) {
    g.scale.setScalar(2);
    for (const x of [-0.03, 0.03]) {
      part(g, prismGeo(10, 0.03, 0.006), 0x2b2b33, { at: [x, 0, 0], rot: [Math.PI / 2, 0, 0] }); // frame
      part(g, prismGeo(10, 0.024, 0.004), 0xbfe6ff, { at: [x, 0, 0.004], rot: [Math.PI / 2, 0, 0], opacity: 0.6 }); // lens
    }
    part(g, boxGeo(0.02, 0.004, 0.004), 0x2b2b33, { at: [0, 0.006, 0] }); // bridge
    for (const x of [-0.06, 0.06]) part(g, boxGeo(0.005, 0.005, 0.08), 0x2b2b33, { at: [x, 0, -0.04] }); // arms
  },
  kite(g) {
    g.scale.setScalar(1.4);
    part(g, spindleGeo(0.16, 0.06, 0.006, 4), 0xff7a1a, { rot: [0, 0, Math.PI / 2] }); // diamond
    part(g, boxGeo(0.008, 0.16, 0.004), 0xffffff); // upright spar
    part(g, boxGeo(0.12, 0.006, 0.004), 0xffffff, { at: [0, 0.02, 0] }); // cross spar
    for (let i = 0; i < 3; i++) part(g, boxGeo(0.012, 0.012, 0.004), i % 2 ? 0xe03c3c : 0x2a6fe0, { at: [0, -0.1 - i * 0.03, 0] }); // tail bows
  },
  hat(g) {
    g.scale.setScalar(1.6);
    part(g, prismGeo(14, 0.075, 0.01), 0xe6c46a); // brim
    part(g, prismGeo(12, 0.04, 0.04), 0xf0d27a, { at: [0, 0.025, 0] }); // crown
    part(g, prismGeo(12, 0.042, 0.014), 0xd23c3c, { at: [0, 0.012, 0] }); // red band
  },
  egg(g) {
    g.scale.setScalar(1.6);
    part(g, spindleGeo(0.1, 0.04, 0.04, 8), 0xf3e3c3, { rot: [0, 0, Math.PI / 2] }); // speckled shell, long side up
    for (const [x, y, z] of [[0.03, 0.02, 0.025], [-0.02, -0.01, 0.035], [0, 0.03, -0.035], [0.025, -0.02, -0.02]]) part(g, boxGeo(0.008, 0.008, 0.008), 0x8a5a3a, { at: [x, y, z] });
  },
  gingerbread(g) {
    g.scale.setScalar(1.6);
    part(g, boxGeo(0.1, 0.1, 0.02), 0xb8763a); // body
    part(g, boxGeo(0.07, 0.06, 0.02), 0xb8763a, { at: [0, 0.075, 0] }); // head
    for (const x of [-0.025, 0.025]) part(g, boxGeo(0.02, 0.02, 0.02), 0xb8763a, { at: [x, 0.11, 0], rot: [0, 0, Math.PI / 4] }); // ears
    part(g, boxGeo(0.02, 0.08, 0.02), 0xb8763a, { at: [-0.07, -0.02, 0] }); // tail
    for (const x of [-0.012, 0.012]) part(g, boxGeo(0.012, 0.012, 0.004), 0xffffff, { at: [x, 0.08, 0.012] }); // icing eyes
    part(g, boxGeo(0.04, 0.008, 0.004), 0xffffff, { at: [0, 0.055, 0.012] }); // icing smile
    part(g, boxGeo(0.012, 0.012, 0.004), 0xffffff, { at: [0, -0.01, 0.012] }); // icing button
  },
  batpup(g) {
    g.scale.setScalar(1.8);
    part(g, prismGeo(8, 0.045, 0.06), 0x4a3560); // round body
    for (const x of [-0.02, 0.02]) part(g, prismGeo(3, 0.014, 0.02), 0x4a3560, { at: [x, 0.05, 0] }); // ears
    for (const z of [-0.05, 0.05]) part(g, boxGeo(0.08, 0.06, 0.012), 0x2e2440, { at: [0, -0.005, z] }); // folded wings
    for (const z of [-0.02, 0.02]) part(g, boxGeo(0.012, 0.012, 0.012), 0xffe060, { at: [0.035, 0.01, z] }); // eyes
  },
  frog(g) {
    g.scale.setScalar(1.8);
    part(g, prismGeo(12, 0.06, 0.03), 0x4caf50); // squat body
    for (const x of [-0.025, 0.025]) {
      part(g, prismGeo(8, 0.022, 0.02), 0x7fd66a, { at: [x, 0.025, 0.025] }); // eye bumps
      part(g, boxGeo(0.012, 0.012, 0.012), 0x111111, { at: [x, 0.04, 0.035] }); // pupils
    }
    for (const x of [-0.07, 0.07]) part(g, boxGeo(0.04, 0.02, 0.05), 0x3d9a42, { at: [x, -0.015, 0.04] }); // legs
  },
  sardine(g) {
    part(g, spindleGeo(0.16, 0.02, 0.03), 0xa9bccb);
    part(g, boxGeo(0.002, 0.04, 0.02), 0x7d93a6, { at: [-0.09, 0, 0], rot: [0, 0, 0] });
  },
  fish(g) {
    part(g, spindleGeo(0.22, 0.045, 0.03, 7), 0xe08a3c);
    part(g, boxGeo(0.002, 0.07, 0.04), 0xc66d24, { at: [-0.12, 0, 0] });
    part(g, boxGeo(0.04, 0.03, 0.002), 0xc66d24, { at: [0.0, 0.05, 0] });
  },
  mouse(g) {
    g.scale.setScalar(1.8); // (the Woods' hunted mouse: big enough to see lying in the leaves)
    part(g, spindleGeo(0.1, 0.035, 0.035, 6), 0x9a9aa6, { at: [0.01, 0, 0] });
    part(g, boxGeo(0.012, 0.03, 0.03), 0xd98a9a, { at: [0.03, 0.03, 0.02] });
    part(g, boxGeo(0.012, 0.03, 0.03), 0xd98a9a, { at: [0.03, 0.03, -0.02] });
    part(g, boxGeo(0.1, 0.006, 0.006), 0xd98a9a, { at: [-0.1, -0.015, 0] });
  },
  key(g) {
    part(g, prismGeo(8, 0.035, 0.01), 0xe0b840, { at: [-0.05, 0, 0], rot: [Math.PI / 2, 0, 0] });
    part(g, boxGeo(0.1, 0.01, 0.01), 0xe0b840, { at: [0.03, 0, 0] });
    part(g, boxGeo(0.012, 0.03, 0.01), 0xe0b840, { at: [0.07, -0.015, 0] });
    part(g, boxGeo(0.012, 0.022, 0.01), 0xe0b840, { at: [0.045, -0.011, 0] });
    g.scale.setScalar(3.2); // a big gold key: it has to read from across a yard
  },
  'sea-glass'(g) {
    part(g, spindleGeo(0.2, 0.09, 0.1, 5), 0xc9a0ff, { opacity: 0.9 }); // (big enough to see from a cat's height under the sea, with a shining halo of its own)
    part(g, spindleGeo(0.34, 0.16, 0.18, 5), 0xe6d2ff, { opacity: 0.3 });
    g.scale.setScalar(1.4);
  },
  camera(g) {
    g.scale.setScalar(2.4);
    part(g, boxGeo(0.11, 0.065, 0.045), 0x4a4d57);
    part(g, boxGeo(0.11, 0.02, 0.046), 0xbfc3cc, { at: [0, 0.0225, 0] });
    part(g, prismGeo(8, 0.022, 0.03), 0x23252b, { at: [0.0, -0.005, 0.035], rot: [Math.PI / 2, 0, 0] });
    part(g, boxGeo(0.03, 0.015, 0.02), 0xf0e6a0, { at: [-0.03, 0.04, 0] });
  },
  kitten(g) {
    const cat = buildCat('tabby', undefined, { simple: true });
    cat.scale.multiplyScalar(KITTEN_SCALE);
    cat.userData.noMerge = true;
    cat.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
    g.add(cat);
  },
};

// -> a small Object3D, or null for a kind with no drawing (the recipe checker already refuses those).
export function buildItemMesh(kind) {
  const build = Object.hasOwn(BUILDERS, kind) ? BUILDERS[kind] : null;
  if (!build) return null;
  const g = new THREE.Group();
  g.name = `job-item-${kind}`;
  build(g);
  return g;
}
