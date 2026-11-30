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

const BUILDERS = {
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
