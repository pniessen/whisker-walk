// The Secret Garden's growing side (PR 2): the four beds she plants, waters and gathers from, the rabbit that sometimes
// nibbles and needs shooing, and the butterflies, bees and the bird that come as more blooms open.
// The rules are src/gardenseeds.js (calendar days, a dry bed waits and never dies); this file draws them and answers
// the walk's prompt (areaLife.promptAt / interact: game/interactions.js). The save is state.garden, touched only through
// progression.gardenAct. The rabbit and the visitors are the day's look: nothing about them is saved.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { BED_COUNT, GROW_DAYS, stageOf, isThirsty, nextSeed, SEED_KINDS } from '../gardenseeds.js';

/** @param {number} color @param {object} [extra] */
const mat = (color, extra) => litMaterial(color, extra);
const REACH = 1.7; // how near a bed she must be for its prompt
const hash = (/** @type {string} */ s) => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 17);

/** @param {number} r @param {number} color @param {object | undefined} extra @param {number} [seg] */
function ball(r, color, extra, seg = 6) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, 5), mat(color, extra));
  if (r <= 0.12) m.userData.noCast = true;
  return m;
}
/** @param {number} h */
function stem(h, r = 0.025) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, h, 5), mat(0x4f8a3a));
  m.position.y = h / 2;
  m.userData.noCast = true;
  return m;
}

/** What grows in a bed at a stage (1 sprout, 2 bud, 3 bloom). The moonbloom's bloom glows a little at dusk. */
/** @param {string} kind @param {number} stage @param {boolean} dusk */
export function plantMesh(kind, stage, dusk) {
  const g = new THREE.Group();
  const s = stage / 3;
  if (stage === 0) { const seed = ball(0.1, 0x5a4230, undefined, 5); seed.scale.set(1.4, 0.4, 1.4); seed.position.y = 0.03; g.add(seed); return g; }
  if (kind === 'sunflower') {
    const h = 0.35 + 0.8 * s;
    g.add(stem(h, 0.035));
    const lf = ball(0.12, 0x4f8a3a, undefined, 5); lf.scale.set(1.6, 0.25, 0.8); lf.position.set(0.12, h * 0.45, 0); g.add(lf);
    if (stage >= 2) {
      const face = ball(stage === 3 ? 0.2 : 0.1, stage === 3 ? 0x7a4a1a : 0x6f9a3a, undefined, 7); face.position.y = h; g.add(face);
      if (stage === 3) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const p = ball(0.09, 0xf2c030, undefined, 4); p.scale.set(1, 0.3, 1); p.position.set(Math.cos(a) * 0.27, h, Math.sin(a) * 0.27); g.add(p); }
    }
  } else if (kind === 'foxglove') {
    const h = 0.3 + 0.85 * s;
    g.add(stem(h, 0.03));
    if (stage >= 2) for (let i = 0; i < (stage === 3 ? 7 : 3); i++) { const b = ball(0.07, stage === 3 ? 0xb06ad0 : 0x7a9a5a, undefined, 5); b.scale.set(1, 1.3, 1); const a = i * 2.2; b.position.set(Math.cos(a) * 0.08, h * (0.45 + i * 0.075), Math.sin(a) * 0.08); g.add(b); }
  } else if (kind === 'rose') {
    const bush = ball(0.16 + 0.2 * s, 0x4f8a42, undefined, 6); bush.scale.y = 0.8; bush.position.y = 0.15 + 0.18 * s; g.add(bush);
    if (stage >= 2) for (let i = 0; i < (stage === 3 ? 6 : 2); i++) { const a = i * 1.1; const r = ball(0.075, stage === 3 ? 0xe0405a : 0x8a9a5a, undefined, 5); r.position.set(Math.cos(a) * 0.2, 0.25 + 0.12 * (i % 3) + 0.15 * s, Math.sin(a) * 0.2); g.add(r); }
  } else { // moonbloom
    const h = 0.3 + 0.6 * s;
    g.add(stem(h, 0.03));
    const lf = ball(0.1, 0x4f8a3a, undefined, 5); lf.scale.set(1.5, 0.25, 0.8); lf.position.set(-0.1, h * 0.4, 0); g.add(lf);
    if (stage >= 2) {
      const bloom = ball(stage === 3 ? 0.17 : 0.08, stage === 3 ? 0xf4f4ff : 0xa8b8a0, stage === 3 ? { emissive: dusk ? 0x8a9ad8 : 0x30345a } : undefined, 7);
      bloom.scale.y = 0.55; bloom.position.y = h; g.add(bloom);
    }
  }
  return g;
}

function rabbitMesh() {
  const g = new THREE.Group();
  const body = ball(0.22, 0xb89a78, undefined, 7); body.scale.set(1, 0.8, 1.3); body.position.y = 0.2; g.add(body);
  const head = ball(0.13, 0xc4a884, undefined, 6); head.position.set(0, 0.32, 0.24); head.name = 'head'; g.add(head);
  for (const sx of [-0.05, 0.05]) { const ear = ball(0.04, 0xc4a884, undefined, 4); ear.scale.set(0.7, 3, 0.5); ear.position.set(sx, 0.5, 0.22); g.add(ear); }
  const tail = ball(0.06, 0xf4f0e8, undefined, 5); tail.position.set(0, 0.22, -0.28); g.add(tail);
  return g;
}

/** @param {number} r @param {number} color @param {object} [extra] */
const dot = (r, color, extra) => { const m = ball(r, color, extra, 4); m.userData.noCast = true; return m; };

/** @param {{ scene: THREE.Scene, progression: { state: { garden: import('../gardenseeds.js').Garden }, gardenAct: (act: 'plant' | 'water' | 'gather', i: number, today: string) => string | boolean | null }, beds: readonly { x: number, z: number }[], bowl: { x: number, y: number, z: number }, dusk?: boolean, reducedMotion?: boolean, today?: () => string }} o */
export function createGrowLife(o) {
  const { scene, progression, beds } = o;
  const today = o.today ?? (() => new Date().toISOString().slice(0, 10));
  const still = !!o.reducedMotion;
  const root = new THREE.Group();
  root.name = 'gardenGrowth';
  scene.add(root);
  const slots = beds.slice(0, BED_COUNT).map((b) => ({ at: b, sig: '', group: /** @type {THREE.Group | null} */ (null) }));
  const garden = () => progression.state.garden;

  // the plants, rebuilt when a bed's kind, stage or thirst changes
  const freeGroup = (/** @type {THREE.Object3D} */ g) => g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { m.geometry.dispose(); /** @type {{ dispose?: () => void }} */ (m.material).dispose?.(); } });
  function refresh() {
    const day = today();
    slots.forEach((s, i) => {
      const bed = garden().beds[i];
      const sig = bed ? `${bed.kind}|${stageOf(bed, day)}` : '';
      if (sig === s.sig) return;
      s.sig = sig;
      if (s.group) { root.remove(s.group); freeGroup(s.group); s.group = null; }
      if (!bed) return;
      s.group = plantMesh(bed.kind, stageOf(bed, day), !!o.dusk);
      s.group.position.set(s.at.x, 0.28, s.at.z);
      root.add(s.group);
    });
  }

  // the rabbit: some days, at a bed that is growing. It only looks; a growing bed is never hurt by it.
  const rabbit = rabbitMesh();
  rabbit.visible = false;
  root.add(rabbit);
  let shoo = 0; // seconds of hopping away left; once done it stays gone for this walk
  let gone = false;
  const rabbitBed = () => {
    const day = today();
    if (hash(`rabbit|${day}`) % 3 !== 0) return -1;
    return garden().beds.findIndex((b) => b && stageOf(b, day) < 3);
  };

  // visitors, as more blooms open
  const flyers = /** @type {{ m: THREE.Mesh, kind: string, i: number }[]} */ ([]);
  const bird = dot(0.1, 0x6a8ab8); bird.scale.set(1, 0.8, 1.5); bird.visible = false; root.add(bird);
  for (let i = 0; i < 4; i++) { const w = dot(0.07, i % 2 ? 0xf08a4a : 0xf4d04a); w.scale.set(2, 0.2, 1); w.visible = false; root.add(w); flyers.push({ m: w, kind: 'butterfly', i }); }
  for (let i = 0; i < 2; i++) { const w = dot(0.04, 0xf0c020); w.visible = false; root.add(w); flyers.push({ m: w, kind: 'bee', i }); }
  bird.position.set(o.bowl.x + 0.3, o.bowl.y + 0.1, o.bowl.z);

  let lastDay = '';
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ pos) {
    const day = today();
    if (day !== lastDay) { lastDay = day; slots.forEach((s) => { s.sig = '~'; }); }
    refresh();
    const blooms = garden().beds.map((b, i) => (b && stageOf(b, day) === 3 ? i : -1)).filter((i) => i >= 0);
    // the nibbling rabbit
    const rb = gone ? -1 : rabbitBed();
    if (rb >= 0 && shoo <= 0) {
      const at = beds[rb];
      rabbit.visible = true;
      rabbit.position.set(at.x + 0.75, 0.0, at.z + 0.3);
      rabbit.rotation.y = -Math.PI / 2;
      const head = rabbit.getObjectByName('head');
      if (head && !still) head.position.y = 0.3 + Math.abs(Math.sin(t * 6)) * 0.05;
    } else if (shoo > 0) {
      shoo -= dt;
      rabbit.position.x += dt * 4;
      rabbit.position.y = Math.abs(Math.sin(t * 14)) * 0.25;
      if (shoo <= 0) { rabbit.visible = false; gone = true; }
    } else rabbit.visible = false;
    // the visitors
    const butterflies = Math.min(4, blooms.length);
    flyers.forEach((f) => {
      const on = f.kind === 'butterfly' ? f.i < butterflies : blooms.length >= 2;
      f.m.visible = on;
      if (!on) return;
      const home = beds[blooms[f.i % blooms.length]];
      const a = (still ? 0 : t) * (f.kind === 'bee' ? 3 : 0.9) + f.i * 1.9;
      f.m.position.set(home.x + Math.cos(a) * 0.9, 0.9 + Math.sin(a * 1.7) * 0.2, home.z + Math.sin(a) * 0.9);
      f.m.rotation.y = -a;
    });
    bird.visible = blooms.length >= 3;
    if (pos) { /* the prompt is asked for separately */ }
  }

  const nearest = (/** @type {{ x: number, z: number }} */ pos) => {
    let best = -1; let bd = REACH;
    beds.slice(0, BED_COUNT).forEach((b, i) => { const d = Math.hypot(pos.x - b.x, pos.z - b.z); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  const rabbitNear = (/** @type {{ x: number, z: number }} */ pos) => rabbit.visible && shoo <= 0 && Math.hypot(pos.x - rabbit.position.x, pos.z - rabbit.position.z) < REACH;
  let pending = /** @type {{ act: 'shoo' | 'plant' | 'water' | 'gather', i: number } | null} */ (null);

  return {
    update,
    // The prompt: the rabbit first, then the nearest bed's one thing to do.
    promptAt(/** @type {{ x: number, z: number }} */ pos) {
      pending = null;
      if (rabbitNear(pos)) { pending = { act: 'shoo', i: -1 }; return 'E — shoo the rabbit 🐇'; }
      const i = nearest(pos);
      if (i < 0) return null;
      const bed = garden().beds[i];
      const day = today();
      if (!bed) {
        const kind = nextSeed(garden());
        if (!kind) return null;
        pending = { act: 'plant', i };
        return `E — plant a ${kind} seed 🌱`;
      }
      if (stageOf(bed, day) === 3) { pending = { act: 'gather', i }; return `E — gather the ${bed.kind} seeds 🌼`; }
      if (isThirsty(bed, day)) { pending = { act: 'water', i }; return `E — water the ${bed.kind} 💧`; }
      return null;
    },
    interact() {
      const p = pending;
      pending = null;
      if (!p) return;
      if (p.act === 'shoo') { shoo = 1.1; return; }
      progression.gardenAct(p.act, p.i, today());
      refresh();
    },
    stages: () => slots.map((s) => s.sig),
    dispose() { scene.remove(root); freeGroup(root); },
  };
}

export { GROW_DAYS, SEED_KINDS };
