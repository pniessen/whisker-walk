// TIDE TRIAL, the picture. Dev server only. Plain shapes: the clues are told by SHAPE and MOVEMENT (a bushy post against a bare stick; a thick white
// line creeping in with gulls bobbing on it), never by the colour of the sand. Merged into ten meshes, none casting, so that it can be held against
// the Seaside's own mesh and triangle ceilings (condition 6; the spare is small, so the shapes are the cheapest that still read) and so that it does
// not weigh on an old iPad more than the real thing would (condition 4).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BARS, LANE, Z0 } from './core.js';

/** @typedef {ReturnType<typeof import('./core.js').createRun>} Run */

const TOP = 0.09; // a dry bar's top, just above the sea's surface (0.05)
const DROP = 0.16; // how far a drowned bar goes down
const DIP_X = (LANE.dipA + LANE.dipB) / 2;
const FAR_X = LANE.dipA - 0.5; // foam beyond here is what surges over the dip
const postZ = (/** @type {number} */ v) => Z0 + v - (Math.sign(v) || 1) * 0.42; // on the inner edge, so the outer two sit nearer the middle of a narrow screen

const C = { sand: 0xd9bd86, dip: 0xc7a86f, post: 0x33251a, weed: 0x2f4a28, white: 0xffffff, grey: 0x4a5058, orange: 0xe08a2a, shell: 0x4d5a2c, skin: 0xb9a860, rock: 0x8d8478, pink: 0xe58aa8 };

// one coloured, placed, non-indexed piece, ready to merge
function part(/** @type {THREE.BufferGeometry} */ base, /** @type {number} */ color, /** @type {number[]} */ at, scale = [1, 1, 1], rot = [0, 0, 0]) {
  const g = base.index ? base.toNonIndexed() : base.clone();
  g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(at[0], at[1], at[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])), new THREE.Vector3(scale[0], scale[1], scale[2])));
  const c = new THREE.Color(color);
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function createTideScene() {
  const group = new THREE.Group();
  group.name = 'tide-trial';
  const plain = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const bright = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x555555 }); // the foam stays the brightest thing out there
  const add = (/** @type {THREE.BufferGeometry[]} */ parts, /** @type {THREE.Material} */ m = plain) => {
    const o = new THREE.Mesh(mergeGeometries(parts), m);
    for (const p of parts) p.dispose();
    group.add(o);
    return o;
  };
  const ball = new THREE.IcosahedronGeometry(1, 0);
  const octa = new THREE.OctahedronGeometry(1, 0);
  const tetra = new THREE.TetrahedronGeometry(1, 0);
  const blob = (/** @type {number} */ color, /** @type {number[]} */ s, /** @type {number[]} */ at, rot = [0, 0, 0], shape = /** @type {THREE.BufferGeometry} */ (octa)) => part(shape, color, at, s, rot);

  // the bars, one mesh: a sinking bar moves its own vertices
  const ranges = /** @type {{ id: string, from: number, to: number }[]} */ ([]);
  let count = 0;
  const bars = add(BARS.map((b, i) => {
    const box = new THREE.BoxGeometry(Math.hypot(b.x2 - b.x1, b.z2 - b.z1), 0.2, b.halfW * 2);
    const index = /** @type {THREE.BufferAttribute} */ (box.index).array;
    box.setIndex(Array.from(index).filter((_, k) => k < 18 || k >= 24)); // the underside is never seen
    const y = TOP - 0.1 - (i % 4) * 0.0015 - (b.id.endsWith('-dip') ? 0.012 : 0);
    const g = part(box, b.id.endsWith('-dip') ? C.dip : C.sand, [(b.x1 + b.x2) / 2, y, (b.z1 + b.z2) / 2], [1, 1, 1], [0, -Math.atan2(b.z2 - b.z1, b.x2 - b.x1), 0]);
    box.dispose();
    ranges.push({ id: b.id, from: count, to: (count += g.attributes.position.count) });
    return g;
  }));
  const barPos = bars.geometry.attributes.position;
  const dryY = Float32Array.from({ length: barPos.count }, (_, i) => barPos.getY(i));

  // bare posts at all three, the far rock and its sea pinks: nothing here moves
  const stick = new THREE.CylinderGeometry(0.05, 0.06, 1.25, 4, 1, true);
  add([
    ...LANE.ways.map((v) => part(stick, C.post, [DIP_X, 0.62, postZ(v)])),
    blob(C.rock, [0.8, 1.1, 1.1], [LANE.rockX + 1.9, 0.4, Z0], [0, 0, 0], ball),
    blob(C.rock, [0.6, 0.6, 0.7], [LANE.rockX + 1.5, 0.2, Z0 + 1.2], [0, 0, 0], ball),
    ...[[1.1, -0.9], [1.3, -0.5], [1.0, 0.7]].map(([dx, dz]) => blob(C.pink, [0.12, 0.12, 0.12], [LANE.rockX + dx, 0.2, Z0 + dz], [0, 0, 0], tetra)),
  ]);
  stick.dispose();

  // the weed: a fat ragged skirt, moved to whichever post wears it
  const cone = new THREE.ConeGeometry(0.11, 0.42, 3, 1, true);
  const weed = add([
    blob(C.weed, [0.44, 0.22, 0.44], [0, 0.4, 0]),
    blob(C.weed, [0.34, 0.22, 0.34], [0.02, 0.62, 0]),
    ...Array.from({ length: 9 }, (_, k) => {
      const a = (k / 9) * Math.PI * 2;
      return part(cone, C.weed, [Math.cos(a) * 0.36, 0.27 + (k % 3) * 0.05, Math.sin(a) * 0.36], [1, 1, 1], [Math.sin(a) * 0.7 + Math.PI, 0, -Math.cos(a) * 0.7]);
    }),
  ]);
  cone.dispose();

  // the foam: a thick lumpy line (near and far halves), thinner ripples rolling in ahead of it, and gulls riding it
  const lumps = Array.from({ length: 22 }, (_, k) => ({ x: 29 + k * 0.43, z: ((k * 7) % 5) * 0.04 - 0.08, w: 0.3 + (k % 3) * 0.07 }));
  const lump = (/** @type {{ x: number, z: number, w: number }} */ l) => blob(C.white, [0.46, 0.13, l.w + 0.06], [l.x, 0.1, l.z]);
  const nearFoam = add(lumps.filter((l) => l.x < FAR_X).map(lump), bright);
  const farFoam = add(lumps.filter((l) => l.x >= FAR_X).map(lump), bright);
  const ripples = add(Array.from({ length: 10 }, (_, k) => blob(C.white, [0.34, 0.05, 0.12], [29.2 + k * 0.92, 0.085, (k % 2) * 0.12], [0, 0, 0], tetra)), bright);
  const gulls = add([30.4, 33.2, 36].flatMap((x) => [
    blob(C.white, [0.26, 0.15, 0.15], [x, 0.38, 0]),
    blob(C.white, [0.13, 0.13, 0.13], [x - 0.22, 0.54, 0], [0, 0, 0], tetra),
    blob(C.grey, [0.12, 0.05, 0.28], [x + 0.03, 0.48, -0.24], [0.5, 0, 0], tetra),
    blob(C.grey, [0.12, 0.05, 0.28], [x + 0.03, 0.48, 0.24], [-0.5, 0, 0], tetra),
  ]));

  // Pickle: a stand-in tortoise (body and legs, and a head he can pull in)
  const turtle = new THREE.Group();
  turtle.scale.setScalar(1.3); // big enough to be seen past the cat on a phone
  group.add(turtle);
  turtle.add(add([
    blob(C.shell, [0.23, 0.17, 0.27], [0, 0.17, 0], [0, 0, 0], ball),
    blob(C.skin, [0.25, 0.04, 0.29], [0, 0.1, 0]),
    ...[[-0.17, 0.17], [0.17, 0.17], [-0.17, -0.17], [0.17, -0.17]].map(([x, z]) => blob(C.skin, [0.1, 0.12, 0.1], [x, 0.06, z], [0, 0, 0], tetra)),
  ]));
  const head = add([blob(C.skin, [0.11, 0.11, 0.13], [0, 0.17, 0])]);
  turtle.add(head);

  // the splash: rings spreading from the dip that is going under
  const torus = new THREE.TorusGeometry(1, 0.06, 3, 8);
  const rings = add([1, 0.55].map((r) => part(torus, C.white, [0, 0, 0], [r, r, 1], [Math.PI / 2, 0, 0])), bright);
  torus.dispose();
  rings.visible = false;
  ball.dispose();
  octa.dispose();
  tetra.dispose();

  let clock = 0;
  return {
    group,
    /** @param {Run} run @param {number} dt */
    update(run, dt) {
      clock += dt;
      for (const r of ranges) {
        const down = DROP * run.sunk(r.id);
        for (let i = r.from; i < r.to; i++) barPos.setY(i, dryY[i] - down);
      }
      barPos.needsUpdate = true;
      bars.geometry.boundingSphere = null;
      weed.position.set(DIP_X, 0, postZ(LANE.ways[run.layout.weedy]));

      const side = run.layout.foamSide;
      // creeps from 3.8 m out to 3.0 m (still outside the nearest way); only the far half surges over a dip, so nothing washes over Pickle.
      // It surges to the foam way, or farther, to a way she picked that floods for being nearer the foam than the safe one (the middle)
      const creep = 3.8 - 0.8 * Math.min(1, run.t / 25);
      const { pick, layout } = run;
      const reached = pick >= 0 && pick !== layout.safe && pick !== layout.weedy ? pick : layout.foamWay;
      const surge = run.sunk(`w${reached}-dip`);
      const edge = Z0 + side * creep + Math.sin(clock * 1.7) * 0.07;
      const over = -side * (creep - side * LANE.ways[reached]) * surge;
      nearFoam.position.z = edge;
      farFoam.position.z = edge + over;
      const k = (clock * 0.45) % 1; // the ripple rolls from the line toward the ways, again and again
      ripples.position.set(0, k * 0.05, Z0 + side * (creep - 0.2 - k * 0.6));
      ripples.scale.y = 1 - k * 0.7;
      gulls.position.set(0, Math.sin(clock * 2.6) * 0.09, edge + over);

      const m = run.turtle;
      const stepping = m.mode === 'follow' && run.phase === 'lead';
      turtle.position.set(m.x, 0.07 + (stepping ? Math.abs(Math.sin(clock * 7)) * 0.03 : 0), m.z);
      turtle.rotation.y = run.yaw;
      head.position.z = run.phase === 'splash' ? 0.2 : 0.33; // he pulls his head in

      const way = run.phase === 'splash' ? run.splashWay : [0, 1, 2].find((i) => run.sunk(`w${i}-dip`) > 0 && run.sunk(`w${i}-dip`) < 1) ?? -1;
      rings.visible = way >= 0;
      if (way >= 0) {
        const s = 0.3 + ((clock * 0.8) % 1) * 0.8;
        rings.position.set(DIP_X, TOP + 0.01, Z0 + LANE.ways[way]);
        rings.scale.set(s, 1, s);
      }
    },
    dispose() {
      group.removeFromParent();
      group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      plain.dispose();
      bright.dispose();
    },
  };
}
