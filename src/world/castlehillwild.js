// CASTLE HILL, wild animals (the lazy stage's life, beside castlehilllife.js): three rabbits feeding by their burrow's mound (nibbling, ears turning, sitting up to look; they trot to the mound, slowly, when she comes
// close, and come back when she goes), a hedgehog snuffling along a short line below the bench (it curls into a ball when she is near and opens again when she goes) and a common toad in the dry ditch (its throat
// swells, it blinks, and it hops a little along the ditch away from her). ALL of them are ONE mesh, one draw call: the parts of every body are rest-pose vertices that are moved about their pivots on the CPU each frame
// and written into one geometry (no skinning, no instancing). Where each lives is castlehillwildplan.js (seeded); the bodies are castlehillwildparts.js. Nothing is solid, nothing is caught, no sound, no light, no collider.
// Reduced motion holds one pleasant still frame (grazing, no reactions). LOW keeps one rabbit and the hedgehog; LITE (rung 5 and below) and the bare rung draw none. Reads the life's clock only (dt), no Math.random.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as W from './castlehillwildplan.js';
import * as B from './castlehillwildparts.js';

const STILL_T = 3.1; // the frame held under reduced motion (T of the poses)
const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => (v < a ? a : v > b ? b : v);
const ease = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const turn = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k) => { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return from + d * clamp(k, 0, 1); };

/** @typedef {{ rx: number, ry: number, rz: number, sx: number, sy: number, sz: number }} Pose */
/** @typedef {{ x: number, z: number, y?: number }} At */
/** @typedef {{ kind: string, parts: { def: B.Part | null, parent: number, start: number, count: number, ground: boolean, pose: Pose }[], x: number, y: number, z: number, yaw: number, s: number, lift: number, home: W.Spot, st: Record<string, number> }} Inst */

/** What the wild life draws at each quality: the number of rabbits, whether the hedgehog, the toad and the mound are shown. */
export function wildSet(/** @type {{ bare?: boolean, rung?: number } | null | undefined} */ tier) {
  const rung = tier?.rung ?? 0;
  if (tier?.bare === true || rung >= 5) return { rabbits: 0, hog: false, toad: false, mound: false };
  if (rung >= 3) return { rabbits: 1, hog: true, toad: false, mound: false }; // LOW: about half
  return { rabbits: 3, hog: true, toad: true, mound: true };
}

export function createCastleHillWild(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const still = !!ctx.reducedMotion, set = wildSet(ctx.tier), plan = W.wildPlan();
  const group = new THREE.Group();
  group.name = 'castlehill:wild';
  /** @type {Inst[]} */ const insts = [];
  const rabbitDef = B.rabbitParts(), hogDef = B.hogParts(), toadDef = B.toadParts();
  const make = (/** @type {string} */ kind, /** @type {B.Part[]} */ defs, /** @type {number[]} */ parents, /** @type {W.Spot} */ home, /** @type {number} */ shade) => {
    const parts = defs.map((def, i) => ({ def, parent: parents[i], start: 0, count: 0, ground: false, pose: { rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 } }));
    if (shade) parts.push({ def: { name: 'shade', geo: B.shadeGeo(shade), pivot: [0, 0, 0] }, parent: -1, start: 0, count: 0, ground: true, pose: { rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 } });
    /** @type {Inst} */ const it = { kind, parts, x: home.x, y: 0, z: home.z, yaw: home.yaw, s: home.s, lift: 0, home, st: { a: 0, g: 0, flee: 0, yaw: home.yaw, hp: 0, c: 0, ph: home.phase, x: home.x } };
    insts.push(it);
    return it;
  };
  for (let i = 0; i < set.rabbits; i++) make('rabbit', rabbitDef, [-1, 0, 1, 2], plan.rabbits[i], 0.34);
  if (set.hog) make('hog', hogDef, [-1, 0, 0], plan.hog, 0.32);
  if (set.toad) { const t = make('toad', toadDef, [-1, 0, 0], plan.toad, 0.16); t.y = plan.toad.y; }
  if (set.mound) { const m = make('mound', [{ name: 'mound', geo: B.moundGeo(), pivot: [0, 0, 0] }], [-1], { ...plan.mound, s: 1.5, phase: 0 }, 0); m.x = plan.mound.x; m.z = plan.mound.z; }

  // ---- one geometry: every part's rest vertices, in order ------------------------------------------------------------------------------------
  let nv = 0;
  for (const it of insts) for (const p of it.parts) { p.start = nv; p.count = p.def?.geo.attributes.position.count ?? 0; nv += p.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
  for (const it of insts) for (const p of it.parts) { col.set(/** @type {Float32Array} */ (p.def?.geo.attributes.color.array), p.start * 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'castlehill:wild:animals';
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = nv > 0;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(mesh);
  ctx.scene.add(group); // (the life nests it in its own group, so the walk sees one child)

  // ---- moving the parts ----------------------------------------------------------------------------------------------------------------------
  const root = new THREE.Matrix4(), loc = new THREE.Matrix4(), un = new THREE.Matrix4(), nm = new THREE.Matrix3(), eul = new THREE.Euler(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  const world = /** @type {THREE.Matrix4[]} */ ([]);
  function skin(/** @type {Inst} */ it) {
    const qy = new THREE.Quaternion().setFromAxisAngle(v3.set(0, 1, 0), it.yaw);
    root.compose(new THREE.Vector3(it.x, it.y + it.lift, it.z), qy, sc.set(it.s, it.s, it.s));
    const flat = new THREE.Matrix4().compose(new THREE.Vector3(it.x, it.y, it.z), qy, sc);
    it.parts.forEach((p, i) => {
      const w = (world[i] ??= new THREE.Matrix4()), d = /** @type {B.Part} */ (p.def), [px, py, pz] = d.pivot, o = p.pose;
      if (p.ground) { w.copy(flat); } else {
        loc.compose(v3.set(px, py, pz), q.setFromEuler(eul.set(o.rx, o.ry, o.rz, 'YXZ')), sc.set(o.sx, o.sy, o.sz));
        un.makeTranslation(-px, -py, -pz);
        loc.multiply(un);
        if (p.parent >= 0) w.multiplyMatrices(world[p.parent], loc); else w.multiplyMatrices(root, loc);
      }
      const e = w.elements, gp = d.geo.attributes.position.array, gn = d.geo.attributes.normal.array;
      nm.getNormalMatrix(w);
      const n = nm.elements;
      for (let k = 0, j = p.start * 3; k < p.count * 3; k += 3, j += 3) {
        const x = gp[k], y = gp[k + 1], z = gp[k + 2];
        pos[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const a = gn[k], b = gn[k + 1], c = gn[k + 2];
        const nx = n[0] * a + n[3] * b + n[6] * c, ny = n[1] * a + n[4] * b + n[7] * c, nz = n[2] * a + n[5] * b + n[8] * c, l = Math.hypot(nx, ny, nz) || 1;
        nor[j] = nx / l; nor[j + 1] = ny / l; nor[j + 2] = nz / l;
      }
    });
    // (a part with a parent: the parent's matrix already holds the root, so the chain is root * parent * own, in order)
  }
  const setPose = (/** @type {Inst} */ it, /** @type {number} */ i, /** @type {Partial<Pose>} */ o) => Object.assign(it.parts[i].pose, { rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 }, o);

  // ---- the poses: each a function of the clock T and the smoothed reaction state ----------------------------------------------------------------
  const dist = (/** @type {Inst} */ it, /** @type {At | undefined} */ c) => (c ? Math.hypot(c.x - it.x, c.z - it.z) : 99);
  function rabbit(/** @type {Inst} */ it, /** @type {number} */ T, /** @type {number} */ dt, /** @type {At | undefined} */ cat) {
    const s = it.st, h = /** @type {W.Spot & { to: { x: number, z: number } }} */ (it.home), d = dist(it, cat);
    if (!still) {
      if (d < W.WILD.rabbitFlee) s.flee = 1; else if (d > W.WILD.rabbitBack) s.flee = 0;
      s.a += clamp(((d < W.WILD.rabbitAlert || s.flee) ? 1 : 0) - s.a, -dt * 0.6, dt * 2.5);
      const g0 = s.g; s.g = clamp(s.g + clamp(s.flee - s.g, -dt * 0.1, dt * 0.45), 0, 1);
      const moving = Math.abs(s.g - g0) > 1e-5;
      it.x = h.x + (h.to.x - h.x) * ease(s.g); it.z = h.z + (h.to.z - h.z) * ease(s.g);
      let want = s.yaw;
      if (moving) want = Math.atan2((h.to.x - h.x) * (s.g > g0 ? 1 : -1), (h.to.z - h.z) * (s.g > g0 ? 1 : -1));
      else if (cat && s.a > 0.3) want = Math.atan2(cat.x - it.x, cat.z - it.z);
      else want = h.yaw;
      s.yaw = turn(s.yaw, want, dt * 4);
      s.hp = moving ? s.hp + dt * 9 : s.hp; it.lift = moving ? Math.abs(Math.sin(s.hp)) * 0.11 * it.s : 0;
      s.mv = moving ? 1 : 0;
    } else { s.a = 0; s.mv = 0; s.yaw = h.yaw; it.lift = 0; }
    it.yaw = s.yaw;
    const a = s.a, sit = s.mv ? 0 : a * ease(clamp((a - 0.2) / 0.8, 0, 1)), ph = h.phase;
    const nib = s.mv ? 0 : (1 - a) * (Math.sin(T * 0.37 + ph) > -0.35 ? 1 : 0); // grazing in bouts, with a pause between
    const hop = s.mv ? Math.sin(s.hp) : 0;
    setPose(it, 0, { rx: 0.05 * hop });
    setPose(it, 1, { rx: -0.62 * sit + 0.18 * nib * (0.5 + 0.5 * Math.sin(T * 0.9 + ph)) - 0.16 * hop });
    setPose(it, 2, { rx: 0.16 + 0.34 * nib * (0.5 + 0.5 * Math.sin(T * 0.9 + ph)) + 0.1 * nib * Math.sin(T * 8 + ph) - 0.3 * sit - 0.1 * hop, ry: sit * 0.3 * Math.sin(T * 0.7 + ph) * (still ? 0 : 1) });
    setPose(it, 3, { rx: 0.55 * (1 - sit) * (1 - 0.3 * nib) + 0.0 - 0.1 * hop + 0.08 * Math.sin(T * 0.8 + ph * 2) * sit, rz: 0.1 * Math.sin(T * 1.7 + ph) * sit });
    return 0;
  }
  function hog(/** @type {Inst} */ it, /** @type {number} */ T, /** @type {number} */ dt, /** @type {At | undefined} */ cat) {
    const s = it.st, h = /** @type {W.Spot & { run: number }} */ (it.home), d = dist(it, cat), run = h.run;
    if (!still) {
      const curlT = d < W.WILD.hogCurl ? 1 : d > W.WILD.hogOpen ? 0 : s.curlT ?? 0;
      s.curlT = curlT;
      s.c += clamp(curlT - s.c, -dt * 0.7, dt * 2.6);
      s.ph += dt * 0.2 * (1 - s.c) * (s.c < 0.05 ? 1 : 0);
    } else s.c = 0;
    const along = Math.sin(s.ph) * run, dir = Math.cos(s.ph) >= 0 ? 0 : Math.PI;
    s.yaw = turn(s.yaw, h.yaw + dir, still ? 1 : dt * 3);
    it.x = h.x + Math.sin(h.yaw) * along; it.z = h.z + Math.cos(h.yaw) * along; it.yaw = s.yaw;
    const walk = s.c < 0.05 && !still ? 1 : 0;
    it.lift = walk * Math.abs(Math.sin(s.ph * 38)) * 0.012 + s.c * 0.02;
    const c = s.c, open = 1 - ease(clamp(c * 1.25, 0, 1));
    setPose(it, 0, { sx: 1 + 0.08 * c, sy: 1 + 0.38 * c, sz: 1 - 0.16 * c });
    setPose(it, 1, { ry: 0.32 * Math.sin(T * 1.1 + h.phase) * open, rx: (0.06 + 0.1 * Math.sin(T * 4.6 + h.phase)) * open, sx: open || 0.001, sy: open || 0.001, sz: open || 0.001 });
    setPose(it, 2, { sx: open || 0.001, sy: open || 0.001, sz: open || 0.001 });
    return 0;
  }
  function toad(/** @type {Inst} */ it, /** @type {number} */ T, /** @type {number} */ dt, /** @type {At | undefined} */ cat) {
    const s = it.st, h = /** @type {W.Spot & { lo: number, hi: number }} */ (it.home), d = dist(it, cat);
    let moving = false;
    if (!still) {
      const tgt = d < W.WILD.toadHop && cat ? (cat.x < s.x ? h.hi : h.lo) : s.x, dx = clamp(tgt - s.x, -dt * 1.6, dt * 1.6);
      moving = Math.abs(dx) > 1e-6; s.x += dx; s.hp += Math.abs(dx);
      if (moving) s.yaw = turn(s.yaw, dx > 0 ? Math.PI / 2 : -Math.PI / 2, dt * 6);
    }
    it.x = s.x; it.yaw = s.yaw; it.lift = moving ? Math.abs(Math.sin((s.hp / 0.5) * Math.PI)) * 0.2 : 0;
    const swell = 1 + 0.24 * Math.sin(T * 4.2 + h.phase), blink = (T * 0.16 + h.phase / 6.2832) % 1 < 0.025 ? 0.12 : 1;
    setPose(it, 0, { sy: 1 + 0.025 * Math.sin(T * 4.2 + h.phase), rx: moving ? -0.2 : 0 });
    setPose(it, 1, { sx: swell, sy: swell, sz: swell });
    setPose(it, 2, { sy: blink });
    return 0;
  }
  const still0 = () => { for (const it of insts) it.st.x = it.home.x; };
  still0();
  /** @type {Inst | undefined} */ const toadInst = insts.find((i) => i.kind === 'toad');
  if (toadInst) toadInst.st.yaw = toadInst.home.yaw;

  let T = STILL_T, drawn = 0, disposed = false;
  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At | undefined} */ cat) {
    if (disposed || (still && drawn > 0)) return;
    if (!still) T += Math.min(dt, 0.1);
    const step = still ? 0 : Math.min(dt, 0.1);
    for (const it of insts) {
      if (it.kind === 'rabbit') rabbit(it, T, step, cat);
      else if (it.kind === 'hog') hog(it, T, step, cat);
      else if (it.kind === 'toad') toad(it, T, step, cat);
      skin(it);
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
    geo.computeBoundingSphere();
    drawn++;
  }
  update(0, 0, undefined);

  return {
    update,
    group,
    mesh,
    /** What the last frame shows (the tests and the picture sheet read it). */
    state: () => ({ frames: drawn, triangles: nv / 3, animals: insts.filter((i) => i.kind !== 'mound').map((i) => ({ kind: i.kind, x: i.x, z: i.z, y: i.y, lift: i.lift, curl: i.st.c, alert: i.st.a })), mound: set.mound }),
    dispose() {
      if (disposed) return;
      disposed = true;
      ctx.scene.remove(group);
      geo.dispose(); mat.dispose();
      for (const it of insts) for (const p of it.parts) p.def?.geo.dispose();
      for (const d of [rabbitDef, hogDef, toadDef]) for (const p of d) p.geo.dispose();
    },
  };
}
