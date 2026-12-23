// Skyreach's parachute, the scenery (off with ?skychute=0; a lazy file, skychutestage.js only): the third cloud 30 m up with its rim, belly, rack of three
// parachutes, cosy corner, jumping-off step and down-draft; pad C's round-and-round updraft on island A; the target cushion on B with its three circles;
// six soft cloud rings on the way down; two shy birds. Only drawing: what they do is skychutestage.js. Nothing casts a shadow, nothing looks like an edge.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { CLOUD_C, CLOUD_C_COLLIDERS, PAD_C, DOWN_C, RACK, CORNER, STEP, STEP_EDGE, TARGET, CIRCLES, TARGET_R, CHUTES } from './skychuteplan.js';
import { RINGS, nominalAt } from './skychute.js';

const Y = CLOUD_C.top;
const glow = (/** @type {THREE.ColorRepresentation} */ color, intensity = 0.45) => litMaterial(color, { roughness: 1, emissive: color, emissiveIntensity: intensity });
const matte = (/** @type {THREE.MeshBasicMaterialParameters} */ o) => new THREE.MeshBasicMaterial(o);
const RING_COLOURS = Object.freeze([0xffb3c7, 0xffd98a, 0xfff2a0, 0xb5e8b0, 0xa8d4ff, 0xd2b8ff]);
export const TARGET_COLOURS = Object.freeze([0xff8fb1, 0xfff3f6, 0xffc2d4]); // the middle, the second circle, the outer one

/** One merged geometry of squashed puffs. @param {{ x: number, y: number, z: number, r: number, sy?: number }[]} puffs @param {number} seg */
function puffs(puffs, seg) {
  return mergeGeometries(puffs.map((p) => new THREE.SphereGeometry(1, seg, 4).scale(p.r, p.r * (p.sy ?? 0.8), p.r).translate(p.x, p.y, p.z)), false);
}

/** Build it all. @param {THREE.Object3D} scene @param {{ lite?: boolean }} [o] */
export function buildSkychuteScene(scene, o = {}) {
  const root = new THREE.Group();
  root.name = 'skychute:scene';
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {THREE.Material[]} */ const mats = [];
  /** @param {THREE.BufferGeometry} geo @param {THREE.Material} mat @param {string} name @param {THREE.Object3D} [parent] */
  const mesh = (geo, mat, name, parent = root) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.userData.noCast = true; parent.add(m); geos.push(geo); mats.push(mat); return m; };

  // THE CLOUD: a soft top, a belly that tapers away under it, and a rim of puffs (drawn over its colliders, open a little at the step)
  const top = mesh(new THREE.CircleGeometry(CLOUD_C.r, 40).rotateX(-Math.PI / 2).translate(CLOUD_C.x, Y, CLOUD_C.z), glow(0xfbf8f2, 0.35), 'skychute:cloud-top');
  top.userData.ground = true;
  mesh(new THREE.ConeGeometry(CLOUD_C.r * 0.98, 5, 18, 1, true).rotateX(Math.PI).translate(CLOUD_C.x, Y - 2.5, CLOUD_C.z), glow(0xdfe6f0, 0.5), 'skychute:cloud-belly');
  const under = [0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047; return { x: CLOUD_C.x + Math.cos(a) * 2.6, y: Y - 1.2 - (i % 2) * 0.6, z: CLOUD_C.z + Math.sin(a) * 2.6, r: 1.8, sy: 0.6 }; });
  mesh(puffs(under, 8), glow(0xeef2f8, 0.5), 'skychute:cloud-under');
  const rim = CLOUD_C_COLLIDERS.filter((p, i) => i % 2 === 0 && Math.hypot(p.x - STEP_EDGE.x, p.z - STEP_EDGE.z) > 1.1).map((p, i) => ({ x: p.x, y: Y + 0.15 + (i % 3) * 0.06, z: p.z, r: 0.95 + (i % 4) * 0.1 }));
  mesh(puffs(rim, 7), glow(0xe6ebf5, 0.18), 'skychute:cloud-rim');

  // THE STEP: a soft tongue of cloud jutting past the east rim, with three paw marks on it pointing the way
  mesh(puffs([{ x: STEP.x + 0.4, y: Y + 0.05, z: STEP.z, r: 1.0, sy: 0.18 }, { x: STEP_EDGE.x, y: Y + 0.04, z: STEP.z, r: 0.8, sy: 0.16 }], 10), glow(0xfff6e8, 0.4), 'skychute:step');
  const paws = [0, 1, 2].map((k) => new THREE.CircleGeometry(0.11, 10).rotateX(-Math.PI / 2).translate(STEP.x - 0.3 + k * 0.6, Y + 0.24, STEP.z + (k % 2 ? 0.14 : -0.14)));
  mesh(mergeGeometries(paws, false), matte({ color: 0xf2a7bb }), 'skychute:step-paws');

  // THE DOWN-DRAFT: a pale disc with a slow swirl, the soft way back down
  mesh(new THREE.CircleGeometry(DOWN_C.r, 24).rotateX(-Math.PI / 2).translate(DOWN_C.x, Y + 0.03, DOWN_C.z), glow(0xbfe3f7, 0.25), 'skychute:down');
  // PAD C on island A, the round-and-round updraft
  mesh(new THREE.CircleGeometry(PAD_C.r, 28).rotateX(-Math.PI / 2).translate(PAD_C.x, 0.03, PAD_C.z), glow(0xb9dcff, 0.15), 'skychute:pad');
  /** A spinning swirl of three arms over a disc. @param {number} x @param {number} y @param {number} z @param {number} r @param {string} name */
  const swirl = (x, y, z, r, name) => {
    const arms = [0, 1, 2].map((k) => new THREE.RingGeometry(r * 0.45, r * 0.6, 16, 1, k * 2.094, 1.4).rotateX(-Math.PI / 2));
    const m = mesh(mergeGeometries(arms, false), matte({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }), name);
    m.position.set(x, y, z);
    return m;
  };
  const padSwirl = swirl(PAD_C.x, 0.05, PAD_C.z, PAD_C.r, 'skychute:pad-swirl');
  const downSwirl = swirl(DOWN_C.x, Y + 0.05, DOWN_C.z, DOWN_C.r, 'skychute:down-swirl');
  // the updraft itself, seen from across the island: a loose twist of pale ribbons that climbs toward the cloud
  const twist = new THREE.Group();
  twist.position.set(PAD_C.x, 0, PAD_C.z);
  root.add(twist);
  const twistMat = matte({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
  mats.push(twistMat);
  for (let k = 0; k < (o.lite ? 4 : 8); k++) {
    const g = new THREE.TorusGeometry(1.1 + (k % 3) * 0.25, 0.03, 3, 20, Math.PI * 1.2).rotateX(Math.PI / 2).translate(0, 1.5 + k * 3.2, 0);
    geos.push(g);
    const m = new THREE.Mesh(g, twistMat);
    m.name = 'skychute:updraft'; m.userData.noCast = true; m.rotation.y = k * 1.3;
    twist.add(m);
  }

  // THE RACK: two posts, a beam, three packs on pegs (each one hides while a cat wears it)
  const wood = litMaterial(0x9a7552, { roughness: 1 });
  const rack = mergeGeometries([new THREE.CylinderGeometry(0.06, 0.07, 1.3, 7).translate(RACK.x - 1.25, Y + 0.65, RACK.z - 0.3), new THREE.CylinderGeometry(0.06, 0.07, 1.3, 7).translate(RACK.x + 1.25, Y + 0.65, RACK.z - 0.3),
    new THREE.BoxGeometry(2.7, 0.09, 0.09).translate(RACK.x, Y + 1.25, RACK.z - 0.3)], false);
  mesh(rack, wood, 'skychute:rack');
  const packs = CHUTES.map((c) => {
    const g = new THREE.Group();
    g.name = `skychute:rack-${c.id}`;
    g.position.set(c.at.x, Y + 0.95, c.at.z + 0.05);
    mesh(new THREE.BoxGeometry(0.42, 0.42, 0.18), litMaterial(c.colours[0], { roughness: 0.9 }), 'skychute:pack', g);
    mesh(new THREE.BoxGeometry(0.44, 0.08, 0.2).translate(0, 0.1, 0), litMaterial(c.colours[c.colours.length > 2 ? 4 : 1], { roughness: 0.9 }), 'skychute:pack-band', g);
    if (c.id === 'paw') mesh(new THREE.CircleGeometry(0.09, 10).translate(0, -0.06, 0.1), matte({ color: c.colours[1] }), 'skychute:pack-paw', g);
    root.add(g);
    return g;
  });

  // THE COSY CORNER: a round cushion with two bolsters, looking south over both islands
  mesh(puffs([{ x: CORNER.x, y: Y + 0.08, z: CORNER.z, r: 0.85, sy: 0.22 }, { x: CORNER.x - 0.62, y: Y + 0.22, z: CORNER.z - 0.3, r: 0.36, sy: 0.6 }, { x: CORNER.x + 0.62, y: Y + 0.22, z: CORNER.z - 0.3, r: 0.36, sy: 0.6 }], 9), glow(0xf6d6e6, 0.25), 'skychute:corner');

  // THE TARGET on B: a big flat cushion, three circles, a soft puffed edge
  mesh(puffs([{ x: TARGET.x, y: 0.02, z: TARGET.z, r: TARGET_R + 0.15, sy: 0.08 }], 24), glow(0xf9e3ec, 0.2), 'skychute:target');
  CIRCLES.forEach((r, i) => mesh(new THREE.RingGeometry(i === 0 ? 0 : CIRCLES[i - 1], r, 32).rotateX(-Math.PI / 2).translate(TARGET.x, 0.2 + 0.004 * (3 - i), TARGET.z), matte({ color: TARGET_COLOURS[i] }), `skychute:circle-${i}`));
  const edge = Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; return { x: TARGET.x + Math.cos(a) * TARGET_R, y: 0.16, z: TARGET.z + Math.sin(a) * TARGET_R, r: 0.32, sy: 0.6 }; });
  mesh(puffs(edge, 7), glow(0xfff4f8, 0.25), 'skychute:target-edge');

  // THE RINGS: soft hoops of cloud, each facing the way she drifts through it; a ring she has passed glows and puffs out
  const rings = RINGS.map((r, i) => {
    const a = nominalAt(r.s), b2 = nominalAt(r.s + 0.3);
    const m = mesh(new THREE.TorusGeometry(1.25, 0.16, 6, 22), glow(RING_COLOURS[i], 0.55), `skychute:ring-${i}`);
    m.position.set(r.x, r.y, r.z);
    m.lookAt(r.x + (b2.x - a.x), r.y + (b2.y - a.y), r.z + (b2.z - a.z));
    return m;
  });

  // TWO SHY BIRDS: little gliding chevrons that circle wide of the drift and lift away from a cat that comes near
  const birdMat = matte({ color: 0x5a6680, side: THREE.DoubleSide });
  mats.push(birdMat);
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.18, -0.5, 0.08, 0.1, 0, 0, 0.06, 0, 0, -0.18, 0, 0, 0.06, 0.5, 0.08, 0.1], 3));
  birdGeo.computeVertexNormals();
  geos.push(birdGeo);
  const birds = [{ cx: 30, cz: -12, y: 22, r: 5, w: 0.35, a: 0, shy: 0 }, { cx: 37, cz: 4, y: 13, r: 4, w: -0.42, a: 2, shy: 0 }].map((b, i) => {
    const m = new THREE.Mesh(birdGeo, birdMat);
    m.name = `skychute:bird-${i}`; m.userData.noCast = true;
    root.add(m);
    return { ...b, m };
  });

  scene.add(root);
  let shown = false;
  return {
    root, rings, packs, padSwirl, downSwirl, birds,
    /** One frame. @param {number} t @param {number} dt @param {{ reduced?: boolean, worn: string[], passed: boolean[], cats: { x: number, y: number, z: number }[] }} f */
    update(t, dt, f) {
      shown = true;
      const spin = f.reduced ? 0 : t;
      padSwirl.rotation.y = spin * 1.6;
      downSwirl.rotation.y = -spin * 1.2;
      twist.rotation.y = spin * 0.9;
      packs.forEach((p, i) => { p.visible = !f.worn.includes(CHUTES[i].id); p.rotation.z = f.reduced ? 0 : Math.sin(t * 1.3 + i) * 0.04; });
      rings.forEach((m, i) => {
        const got = !!f.passed[i];
        const mat = /** @type {THREE.MeshStandardMaterial} */ (m.material);
        mat.emissiveIntensity = got ? 0.95 : 0.55;
        m.scale.setScalar(got ? 1.12 : 1 + (f.reduced ? 0 : Math.sin(t * 1.8 + i) * 0.03));
      });
      for (const b of birds) {
        const near = f.cats.some((c) => Math.hypot(c.x - b.m.position.x, c.y - b.m.position.y, c.z - b.m.position.z) < 5);
        b.shy = Math.max(0, Math.min(1, b.shy + (near ? 1.5 : -0.4) * Math.min(dt, 0.05)));
        if (!f.reduced) b.a += b.w * Math.min(dt, 0.05) * (1 + b.shy);
        const r = b.r + b.shy * 4;
        b.m.position.set(b.cx + Math.cos(b.a) * r, b.y + b.shy * 3 + Math.sin(t * 0.7) * 0.3, b.cz + Math.sin(b.a) * r);
        b.m.rotation.set(0, -b.a - (b.w > 0 ? 0 : Math.PI), Math.sin(t * 2.2) * 0.25);
        b.m.scale.set(1, 1 + (f.reduced ? 0 : Math.sin(t * 6 + b.a) * 0.4 * (0.4 + b.shy)), 1);
      }
    },
    get shown() { return shown; },
    dispose() {
      scene.remove(root);
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
