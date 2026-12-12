// =============================================================================
// PLACE JOBS: THE SHARED PROPS the job-set batches draw from (B2.0). Lazy jobs chunk only: imported from src/jobs/, never from start-up.
//   birdVariant({ body, belly?, crest?, scale?, pale? })  a standing small bird (kingfisher, skylark, owl): one merged mesh
//   jobChild({ shirt, pose? }, crowd?)                    a child from the people factory's jointed figure, standing or pointing
//   colourPosts(colours)                                   a row of posts with a lamp each: { group, light(i, on) } (fair-tune)
//   driftToy('toymouse', path)                             the toy mouse (itemmeshes.js) drifting along a floor path: { group, update(dt) }
//   crystalBall()                                          a ball on a stand (fair-fortune)
// Every prop is a Group (userData.noMerge) of at most 600 triangles, casts no shadow and frees itself with group.userData.dispose().
// Only the three.js members walk.js hands the chunk are used (via ./tools.js). Models face -z, like the world's birds and people.
// =============================================================================
import { THREE, litMaterial } from './tools.js';
import { bake, boxTris, prismTris, fanTris, glowMesh, freeProp } from './places/docksprops.js';
import { buildItemMesh } from './itemmeshes.js';
import { jobPeopleKit } from './places/registry.js';

const PI2 = Math.PI / 2;
const lerpColor = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => {
  const f = (/** @type {number} */ s) => ((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t;
  return (Math.round(f(16)) << 16) | (Math.round(f(8)) << 8) | Math.round(f(0));
};

function group(/** @type {string} */ name) {
  const g = new THREE.Group();
  g.name = name;
  g.userData.noMerge = true;
  g.userData.dispose = () => freeProp(g);
  return g;
}
function solid(/** @type {Parameters<typeof bake>[0]} */ parts) {
  const mesh = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  return mesh;
}

// ---- birds ----------------------------------------------------------------------------------
// A standing small bird about 0.2 m long: a body, a lighter belly, a head with eyes and a bill, a tail, folded wings, two legs. `pale` washes the body toward white and
// adds a round face disc (an owl); `crest` raises a spike on the head (a skylark); `scale` sizes the whole bird (a kingfisher 1, an owl about 1.8).
export function birdVariant(/** @type {{ body: number, belly?: number, crest?: boolean, scale?: number, pale?: boolean }} */ { body, belly = body, crest = false, scale = 1, pale = false }) {
  const main = pale ? lerpColor(body, 0xffffff, 0.5) : body;
  const under = pale ? lerpColor(belly, 0xffffff, 0.6) : belly;
  /** @type {{ tris: number[][][], color: number, at: number[], rot?: number[], flat?: boolean }[]} */
  const parts = [
    { tris: prismTris(6, 0.06, 0.17, 0.03), color: main, at: [0, 0.1, 0.01], rot: [PI2, 0, 0] }, // body, narrowing to the tail at +z
    { tris: prismTris(6, 0.05, 0.12, 0.028), color: under, at: [0, 0.075, -0.015], rot: [PI2, 0, 0] }, // belly
    { tris: prismTris(6, 0.042, 0.06), color: main, at: [0, 0.165, -0.075] }, // head
    { tris: boxTris(0.014, 0.014, 0.05), color: pale ? 0xd9b25a : 0x2a2a2a, at: [0, 0.16, -0.125] }, // bill
    { tris: boxTris(0.04, 0.008, 0.09), color: lerpColor(main, 0x000000, 0.2), at: [0, 0.095, 0.115], rot: [-0.25, 0, 0] }, // tail
    { tris: boxTris(0.006, 0.006, 0.05), color: 0x7a5a3a, at: [-0.02, 0.025, 0.0] }, { tris: boxTris(0.006, 0.006, 0.05), color: 0x7a5a3a, at: [0.02, 0.025, 0.0] }, // feet
    { tris: boxTris(0.006, 0.05, 0.006), color: 0x7a5a3a, at: [-0.02, 0.05, 0] }, { tris: boxTris(0.006, 0.05, 0.006), color: 0x7a5a3a, at: [0.02, 0.05, 0] }, // legs
  ];
  for (const s of [-1, 1]) {
    parts.push({ tris: boxTris(0.012, 0.07, 0.13), color: lerpColor(main, 0x000000, 0.15), at: [s * 0.058, 0.115, 0.02], rot: [-0.12, 0, s * 0.1] }); // folded wing
    parts.push({ tris: boxTris(0.01, 0.012, 0.008), color: 0x111111, at: [s * 0.036, 0.178, -0.098] }); // eye
  }
  if (pale) parts.push({ tris: prismTris(8, 0.048, 0.008), color: 0xfff6e0, at: [0, 0.168, -0.112], rot: [PI2, 0, 0] }); // the owl's face disc
  if (crest) parts.push({ tris: fanTris([[-0.012, 0], [0.012, 0], [0, 0.055]]), color: lerpColor(main, 0x000000, 0.25), at: [0, 0.19, -0.06], rot: [0, 0, 0], flat: true });
  const g = group('job-bird');
  g.add(solid(parts));
  g.scale.setScalar(scale);
  return g;
}

// ---- a child ---------------------------------------------------------------------------------
// A child from the people factory's jointed figure (never a new person). `crowd` is the walk's people factory (ctx.people); without it the factory the jobs chunk was handed
// makes a private one. pose 'point' holds one arm up and out, steady; 'stand' is the rest pose. g.userData.person is the person; dispose() frees it
// (the factory's shared material stays).
export function jobChild(/** @type {{ shirt: number, pose?: string }} */ { shirt, pose = 'stand' }, crowd = null) {
  const people = crowd ?? (jobPeopleKit()?.({ camera: /** @type {import('three').Camera} */ ({}) }) ?? null);
  if (!people?.buildSpot) throw new Error('jobChild needs the people factory (pass it, or load a place that has people)');
  const spot = people.buildSpot({ x: 0, z: 0, kind: 'child', top: { kind: 'tshirt', color: shirt } });
  const person = spot.people[1] ?? spot.people[0];
  for (const p of spot.people) {
    if (p === person) continue;
    const i = people.people.indexOf(p);
    if (i >= 0) people.people.splice(i, 1);
    p.dispose();
  }
  people.pose(person, { mode: pose === 'point' ? 'wave' : 'stand', t: 0, walked: 0, reducedMotion: true }); // reduced: the arm is raised and does not swing
  people.applyPose(person, 0, 0);
  const g = new THREE.Group();
  g.name = 'job-child';
  g.userData.noMerge = true;
  g.userData.person = person;
  g.add(person.figure);
  g.userData.dispose = () => {
    g.parent?.remove(g);
    const i = people.people.indexOf(person);
    if (i >= 0) people.people.splice(i, 1);
    person.dispose();
  };
  return g;
}

// ---- Fair colour posts ---------------------------------------------------------------------------
const POST_GAP = 1.1;
const LAMP_DARK = 0.28;
// A row of posts along x, 1.1 m apart and centred, each with a lamp in its colour on top. light(i, on) lights or darkens post i's lamp (a bigger, brighter lamp);
// group.userData.lamps are the lamp meshes. A lamp out of range is ignored.
export function colourPosts(/** @type {number[]} */ colours) {
  const g = group('job-colour-posts');
  const n = colours.length;
  const x0 = -((n - 1) * POST_GAP) / 2;
  g.add(solid(colours.flatMap((c, i) => [
    { tris: boxTris(0.1, 1.0, 0.1), color: 0x7c5c38, at: [x0 + i * POST_GAP, 0.5, 0] },
    { tris: prismTris(8, 0.16, 0.06), color: lerpColor(c, 0x000000, 0.35), at: [x0 + i * POST_GAP, 1.03, 0] }, // a cup in the colour under the lamp
  ])));
  const lamps = colours.map((c, i) => {
    const lamp = glowMesh(prismTris(8, 0.13, 0.2, 0.09), c, LAMP_DARK);
    lamp.geometry.translate(x0 + i * POST_GAP, 1.16, 0);
    lamp.userData.on = false;
    g.add(lamp);
    return lamp;
  });
  g.userData.lamps = lamps;
  const light = (/** @type {number} */ i, /** @type {boolean} */ on) => {
    const l = lamps[i];
    if (!l) return;
    l.userData.on = !!on;
    l.material.opacity = on ? 1 : LAMP_DARK;
    l.scale.setScalar(on ? 1.35 : 1);
  };
  return { group: g, light };
}

// ---- the drifting toy mouse -------------------------------------------------------------------------
const DRIFT_SPEED = 0.55; // metres a second: slow enough to catch
// The toy mouse (the carried item's own mesh) drifting along a floor path { x, z }[], then lying still at its end. update(dt) moves it; its nose leads.
export function driftToy(/** @type {'toymouse'} */ kind, /** @type {{ x: number, z: number }[]} */ path) {
  const g = group('job-drift-toy');
  const mesh = buildItemMesh(kind);
  if (!mesh) throw new Error(`driftToy: no mesh for ${kind}`);
  g.add(mesh);
  const first = path[0] ?? { x: 0, z: 0 };
  mesh.traverse((o) => { if (/** @type {import('three').Mesh} */ (o).geometry) /** @type {import('three').Mesh} */ (o).geometry.translate(0, 0.03, 0); }); // lie on the floor
  g.position.set(first.x, g.position.y, first.z);
  let seg = 1;
  const update = (/** @type {number} */ dt) => {
    let left = DRIFT_SPEED * Math.max(0, dt);
    while (left > 0 && seg < path.length) {
      const to = path[seg];
      const dx = to.x - g.position.x, dz = to.z - g.position.z, d = Math.hypot(dx, dz);
      if (d > 1e-6) g.rotation.y = Math.atan2(-dz, dx); // the mouse's nose is +x
      if (d <= left) { g.position.x = to.x; g.position.z = to.z; left -= d; seg++; } else { g.position.x += (dx / d) * left; g.position.z += (dz / d) * left; left = 0; }
    }
  };
  return { group: g, update };
}

// ---- the crystal ball ---------------------------------------------------------------------------------
// An octahedron cut into 4 x 8 = 128 faces (a rounded ball).
function sphereTris(/** @type {number} */ r) {
  const v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const mid = (/** @type {number[]} */ a, /** @type {number[]} */ b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; const l = Math.hypot(...m); return m.map((c) => c / l); };
  let tris = [[v[2], v[0], v[4]], [v[2], v[4], v[1]], [v[2], v[1], v[5]], [v[2], v[5], v[0]], [v[3], v[4], v[0]], [v[3], v[1], v[4]], [v[3], v[5], v[1]], [v[3], v[0], v[5]]];
  for (let k = 0; k < 2; k++) tris = tris.flatMap(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; });
  return tris.map((t) => t.map((p) => p.map((c) => c * r)));
}
// A fortune-teller's crystal ball: a dark wooden stand with a gold ring, a see-through ball with a soft glow, and two small stars inside. About 0.4 m tall.
export function crystalBall() {
  const g = group('job-crystal-ball');
  g.add(solid([
    { tris: prismTris(8, 0.16, 0.1, 0.1), color: 0x4a2f55, at: [0, 0.05, 0] },
    { tris: prismTris(8, 0.12, 0.03), color: 0xd9a93a, at: [0, 0.115, 0] },
  ]));
  const ball = glowMesh(sphereTris(0.15), 0xbfa8ff, 0.5);
  ball.geometry.translate(0, 0.27, 0);
  g.add(ball);
  const stars = glowMesh([...fanTris([[-0.05, 0], [0, 0.02], [0.05, 0], [0, -0.02]]), ...fanTris([[0, -0.05], [0.02, 0], [0, 0.05], [-0.02, 0]])], 0xffffff, 0.9);
  stars.geometry.translate(0, 0.27, 0);
  g.add(stars);
  return g;
}
