// =============================================================================
// PLACE JOBS: THE SECOND SET OF SIGHT CUES (blind test of 2026-12-04, docs/jobs-blindtest.md). A lazy chunk of its own, fetched beside a place's recipes
// (places/registry.js), because the jobs core is near its ceiling. No text anywhere. Step effects a recipe asks for by name:
//   'spot'     slim columns of light on small things. step.beacon.spot = [{ x, z, y?, h? }] fixed points; without it, a search step's items (one found loses
//              its column), else the step's moving creature, else the beacon's actor.
//   'beckon'   the one she brings something to waves, faces her and calls, again and again, under a column of light. Who: step.beacon.beckon, else the beacon's or hand-off's actor.
//   'big'      the step's item lies bigger and bobs until she has it.
//   'wisp'     motes that stream from where she is along step.beacon.path toward the goal: "this way".
//   'sitspot'  a pale sitting cat on step.where, facing step.beacon.at: "sit here, gently" (no pounce).
//   'perches'  a drooping willow branch under each of step.beacon.perches (a bird that sits has something to sit on).
//   'thought' a picture over a cast member's head (step.beacon.thought = { who, picture }).
// 'repeatshow' is added by kindslive.js to every repeat step: one coloured column per target; the show lights them one at a time, so the order can be copied with the sound off.
// Actor types for a waiting trouble (recipe.also): 'job-beam' (a column), 'job-perch' (the willow branch).
// =============================================================================
import { registerStepFx, registerActor, REPEAT } from './kindslive.js';
import { buildShaft, buildRings } from './fx.js';
import { THREE } from './tools.js';
import { CUE, cuesOn } from '../cues.js';
import { stillMotion } from '../reducedmotion.js';
export { cardFor } from './card.js'; // the welcome card's job line rides in this chunk (card.js)
/** @typedef {import('../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../types/jobs.js').XZ} XZ */

const gy = (/** @type {JobKit} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k.groundY ? k.groundY(x, z) : 0);
function flat(/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ opacity) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.castShadow = false; m.receiveShadow = false;
  m.userData.noMerge = true; m.userData.noCast = true;
  return m;
}
const free = (/** @type {import('three').Object3D & { geometry?: { dispose?: () => void }, material?: { dispose?: () => void } }} */ m) => { m.parent?.remove(m); m.geometry?.dispose?.(); m.material?.dispose?.(); };
function geom(/** @type {number[]} */ pos, /** @type {number[]} */ index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  return g;
}
// an open column (r1 = r) or cone (r1 near 0) standing on y = 0, and a flat ring (r0 = 0: a disc)
function column(/** @type {number} */ r, /** @type {number} */ h, r1 = r, sides = 8) {
  const pos = [], idx = [];
  for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(a) * r1, h, Math.sin(a) * r1); }
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; idx.push(i * 2, i * 2 + 1, j * 2 + 1, i * 2, j * 2 + 1, j * 2); }
  return geom(pos, idx);
}

// a small ball (the jobs chunk has no SphereGeometry: only the members walk.js hands it)
function ball(/** @type {number} */ r, sides = 7, rows = 4) {
  const pos = [], idx = [];
  for (let j = 0; j <= rows; j++) { const b = (j / rows) * Math.PI; for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pos.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) { const k = j * sides + i, l = j * sides + ((i + 1) % sides); idx.push(k, l + sides, k + sides, k, l, l + sides); }
  return geom(pos, idx);
}

export const SPOT = Object.freeze({ height: 6, scale: 0.28, boost: 3 });
/** @type {(k: JobKit, p: JobPoint, h?: number) => ReturnType<typeof buildShaft>} */
const slim = (k, p, h) => {
  const s = buildShaft({ x: p.x, y: p.y ?? gy(k, p.x, p.z), z: p.z }, { reduced: k.reduced, scale: SPOT.scale, boost: SPOT.boost, height: h ?? SPOT.height, cued: k.cue });
  k.scene.add(s.group);
  return s;
};

registerStepFx('spot', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const fixed = step.beacon?.spot ?? (step.kind === 'search' ? step.items : null);
    const actor = fixed || h.mover ? null : h.actors.get(/** @type {string} */ (step.beacon?.actor?.who ?? step.handoff?.actor?.who));
    const list = (fixed ?? [h.moverState ?? actor?.group?.position ?? step.beacon.at]).map((/** @type {JobPoint & { h?: number }} */ p) => slim(k, { x: p.x, y: p.y, z: p.z }, p.h ?? step.beacon?.spotHeight));
    return { k, h, step, list, follow: !fixed, actor, t: 0 };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    f.t += dt;
    const p = /** @type {JobPoint | null | undefined} */ (f.follow ? (f.h.moverState ?? f.actor?.group?.position) : null);
    if (p) f.list[0].group.position.set(p.x, p.y ?? gy(f.k, p.x, p.z), p.z);
    f.list.forEach((s, /** @type {number} */ i) => {
      s.group.visible = !(f.step.kind === 'search' && f.h.s?.found?.has(i));
      s.update(f.t, cat);
    });
  },
  exit(f) { for (const s of f.list) s.dispose(); },
});

export const BECKON = Object.freeze({ every: 3.2, turn: 0.6 });
registerStepFx('beckon', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const who = step.beacon?.beckon ?? step.beacon?.actor?.who ?? step.handoff?.actor?.who;
    const a = h.actors.get(/** @type {string} */ (who)) ?? null;
    const at = () => a?.group?.position ?? step.beacon?.at ?? step.where;
    const p = at();
    return { k, a, at, light: slim(k, { x: p.x, y: p.y, z: p.z }, 5), rings: buildRings(k.scene, at, { reduced: k.reduced, every: 1e9, lift: 1.1 }), t: 0, next: 0, called: true };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    f.t += dt;
    const p = f.at();
    f.light.group.position.set(p.x, p.y ?? gy(f.k, p.x, p.z), p.z);
    f.light.update(f.t, cat);
    f.rings.update(dt);
    if (f.t >= f.next) { f.next = f.t + BECKON.every; f.called = false; f.a?.faceTo?.(cat); }
    if (!f.called && f.t >= f.next - BECKON.every + BECKON.turn) { // she has turned to the cat: now the wave and the call
      f.called = true;
      f.a?.call?.();
      f.rings.emit();
      f.k.cues?.play?.('call', { x: p.x, z: p.z }, { loop: false, volume: 0.6 });
    }
  },
  exit(f) { f.light.dispose(); f.rings.dispose(); },
});

export const BIG = 2.4;
registerStepFx('big', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) { return { k, size: step.big ?? BIG, turn: !!step.big, spin: 0, still: stillMotion(k.reduced), id: step.item ?? step.holding, mesh: /** @type {import('three').Object3D | null} */ (null), base: 1, y: /** @type {number | null} */ (0), t: 0 }; },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    const it = f.k.session.carry?.items?.list?.find?.((/** @type {import('../types/jobs.js').JobItem} */ i) => i.id === f.id);
    if (!it?.mesh) return;
    if (!f.mesh) { f.mesh = it.mesh; f.base = it.mesh.scale.x; f.y = it.mesh.position.y; f.spin = it.mesh.rotation.y; }
    if (it.holder) { f.mesh.scale.setScalar(f.base); f.mesh.rotation.y = f.spin; f.y = null; return; } // in her mouth: its own size
    f.y ??= /** @type {number} */ (f.mesh.position.y); // (put down again: the height of where it lies now)
    f.mesh.scale.setScalar(f.base * f.size);
    if (f.turn) { const c = f.k.session.cat.position; f.mesh.rotation.y = Math.atan2(c.x - f.mesh.position.x, c.z - f.mesh.position.z); } // a flat kite or flag shows its face to her, never its edge
    f.mesh.position.y = /** @type {number} */ (f.y) + (f.still ? 0.15 : 0.15 + 0.1 * Math.sin(f.t * 3));
  },
  exit(f) {
    if (!f.mesh) return;
    f.mesh.scale.setScalar(f.base);
    f.mesh.rotation.y = f.spin;
  },
});

// ---- this way ----------------------------------------------------------------------------------------------------------------------
export const WISP = Object.freeze({ motes: 7, gap: 1.8, speed: 4, lead: 1.2, up: 0.55 });
// the distance along a path of the point nearest (x, z), and the point at a distance along it
export function nearestAlong(/** @type {JobPoint[]} */ pts, /** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity, at = 0, run = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1e-6;
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (len * len)));
    const d = Math.hypot(x - a.x - dx * u, z - a.z - dz * u);
    if (d < best) { best = d; at = run + len * u; }
    run += len;
  }
  return { at, length: run };
}
export function pointAlong(/** @type {JobPoint[]} */ pts, /** @type {number} */ s) {
  let left = s;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= len || i + 2 === pts.length) {
      const u = len > 0 ? Math.min(1, Math.max(0, left / len)) : 1;
      return { x: a.x + (b.x - a.x) * u, y: a.y === undefined || b.y === undefined ? undefined : a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u };
    }
    left -= len;
  }
  return pts[0];
}
registerStepFx('wisp', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const motes = Array.from({ length: WISP.motes }, () => {
      const m = flat(ball(0.17, 6, 4), cuesOn() ? CUE.trail : 0xffd23d, 0.95);
      m.name = 'job-wisp';
      k.scene.add(m);
      return m;
    });
    return { k, still: stillMotion(k.reduced), path: step.beacon?.path ?? [], motes, t: 0 };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    f.t += dt;
    if (f.path.length < 2) return;
    const { at, length } = nearestAlong(f.path, cat.x, cat.z);
    const span = WISP.gap * WISP.motes;
    f.motes.forEach((m, /** @type {number} */ i) => {
      const u = (f.still ? i * WISP.gap : (f.t * WISP.speed + i * WISP.gap) % span) + WISP.lead;
      const p = pointAlong(f.path, Math.min(length, at + u));
      m.position.set(p.x, (p.y ?? gy(f.k, p.x, p.z)) + WISP.up + (f.still ? 0 : 0.12 * Math.sin(f.t * 5 + i)), p.z);
      m.visible = at + u <= length + 0.1;
      m.scale.setScalar(0.5 + 0.9 * (u / (span + WISP.lead))); // bigger toward the front: it reads as going away from her
    });
  },
  exit(f) { for (const m of f.motes) free(m); },
});

// ---- sit here, gently ------------------------------------------------------------------------------------------------------------------
registerStepFx('sitspot', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const g = new THREE.Group();
    g.name = 'job-sitspot';
    g.userData.noMerge = true;
    const add = (/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const m = flat(geo, cuesOn() ? CUE.call : 0xffc21f, 0.78); m.position.set(x, y, z); g.add(m); return m; };
    add(column(0.26, 0.5, 0.12), 0, 0, 0); // the sitting body, wide at the haunches
    add(ball(0.15, 8, 6), 0, 0.62, -0.04);
    for (const s of [-1, 1]) add(column(0.06, 0.14, 0.005, 4), s * 0.08, 0.72, -0.04);
    add(column(0.05, 0.38, 0.03, 5), 0.2, 0.05, 0.18).rotation.x = Math.PI / 2; // the tail curled beside
    add(column(0.55, 0.01, 0.45, 18), 0, 0.02, 0);
    const w = step.where, to = step.handoff?.at ?? w;
    g.position.set(w.x, gy(k, w.x, w.z), w.z);
    g.rotation.y = Math.atan2(to.x - w.x, to.z - w.z) + Math.PI;
    g.scale.setScalar(1.7);
    k.scene.add(g);
    return { g, k, t: 0 };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    f.t += dt;
    const near = Math.hypot(cat.x - f.g.position.x, cat.z - f.g.position.z) < 0.9; // she is there: the picture of a cat makes way for her
    f.g.visible = !near;
  },
  exit(f) { for (const m of f.g.children.slice()) free(m); f.g.parent?.remove(f.g); },
});

// ---- willow branches ----------------------------------------------------------------------------------------------------------------------
function willow(/** @type {import('three').Scene} */ scene, /** @type {JobPoint} */ at, /** @type {number} */ y0, /** @type {number} */ height) {
  const g = new THREE.Group();
  g.name = 'job-perch';
  g.userData.noMerge = true;
  const solid = (/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const m = flat(geo, color, 1); m.material.transparent = false; m.material.depthWrite = true; m.material.fog = true; m.position.set(x, y, z); g.add(m); return m; };
  solid(column(0.09, height + 0.9, 0.05, 6), 0x6b5236, 0.55, 0, 0.1); // the stem, beside the bird
  solid(column(0.045, 0.9, 0.025, 5), 0x6b5236, 0.62, height - 0.04, 0.1).rotation.z = Math.PI / 2; // the branch it sits on
  for (let i = 0; i < 9; i++) { // the hanging strands
    const a = (i / 9) * Math.PI * 2, r = 0.55 + 0.2 * (i % 3);
    solid(column(0.015, 0.75 + 0.2 * (i % 2), 0.09, 4), i % 2 ? 0x9dbb52 : 0x7fa23e, 0.55 + Math.cos(a) * r, height + 0.05, 0.1 + Math.sin(a) * r);
  }
  solid(ball(0.42, 7, 5), 0x8aae45, 0.55, height + 0.95, 0.1);
  g.position.set(at.x, y0, at.z);
  scene.add(g);
  return { group: g, dispose() { for (const m of g.children.slice()) free(m); g.parent?.remove(g); } };
}
export const PERCH_HEIGHT = 1.05;
registerStepFx('perches', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) { return (step.beacon?.perches ?? []).map((/** @type {JobPoint} */ p) => willow(k.scene, p, gy(k, p.x, p.z), PERCH_HEIGHT)); },
  exit(list) { for (const w of list) w.dispose(); },
});

// ---- a thought over a head -------------------------------------------------------------------------------------------------------------------------
// 'thought': a round white picture over a cast member, turned to her, drawn on top of everything: step.beacon.thought = { who, picture }. 'window' (and an arrow down: it wants the window
// downstairs), 'cheese' (and an arrow: the cheese went down there), 'bird' (what is chirping up there, before she can make it out). No words. From far off it is drawn larger.
const poly = (/** @type {number[][]} */ pts) => geom(pts.flatMap((/** @type {number[]} */ [x, y]) => [x, y, 0]), pts.slice(2).flatMap((/** @type {unknown} */ _, /** @type {number} */ i) => [0, i + 1, i + 2]));
const oval = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ rx, ry = rx, n = 14) => poly(Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * rx, y + Math.sin((i / n) * Math.PI * 2) * ry]));
const oblong = (/** @type {number} */ w, /** @type {number} */ h, x = 0, y = 0) => poly([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]);
const arrowDown = () => [[oblong(0.09, 0.1, 0, -0.23), 0xe2602a], [poly([[-0.13, -0.27], [0, -0.43], [0.13, -0.27]]), 0xe2602a]];
const PICTURES = {
  window: () => [[oblong(0.52, 0.5, 0, 0.11), 0x7a4a26], [oblong(0.42, 0.4, 0, 0.11), 0x7fc4f2], [oblong(0.05, 0.4, 0, 0.11), 0x7a4a26], [oblong(0.42, 0.05, 0, 0.11), 0x7a4a26], ...arrowDown()],
  cheese: () => [[poly([[-0.3, -0.07], [0.3, -0.07], [0.3, 0.3]]), 0xf2b91f], [oblong(0.6, 0.07, 0, -0.07), 0xd8941a], [oval(0.19, 0.08, 0.045), 0xb9780f], [oval(0.04, 0.02, 0.028), 0xb9780f], ...arrowDown()],
  bird: () => [[poly([[0.12, -0.02], [0.4, 0.13], [0.36, 0.02]]), 0x5a3a22], [oblong(0.025, 0.14, -0.02, -0.27), 0x5a3a22], [oblong(0.025, 0.14, 0.1, -0.27), 0x5a3a22], [oval(0.04, -0.04, 0.23, 0.18), 0x7a5232],
    [oval(-0.05, -0.08, 0.14, 0.12), 0xe2602a], [oval(-0.14, 0.13, 0.13), 0x7a5232], [poly([[-0.25, 0.18], [-0.4, 0.12], [-0.25, 0.08]]), 0xe8b030], [oval(-0.17, 0.16, 0.028), 0x17110c]],
};
/** @typedef {[import('three').BufferGeometry, number]} Part */
function thought(/** @type {import('three').Scene} */ scene, /** @type {string} */ picture) {
  const g = new THREE.Group();
  g.name = `job-thought-${picture}`;
  g.userData.noMerge = true;
  const dots = /** @type {Part[]} */ ([[oval(-0.2, -0.68, 0.085), 0xffffff], [oval(-0.1, -0.84, 0.055), 0xffffff]]);
  for (const [geo, color] of /** @type {Part[]} */ ([[oval(0, 0, 0.59, 0.59, 20), 0x3a2a1c], [oval(0, 0, 0.55, 0.55, 20), 0xffffff], ...PICTURES[/** @type {keyof typeof PICTURES} */ (picture)](), ...dots])) {
    const m = flat(geo, color, 1);
    m.material.depthTest = false;
    m.renderOrder = 20 + g.children.length;
    g.add(m);
  }
  scene.add(g);
  return g;
}
registerStepFx('thought', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) { const { who, picture } = /** @type {{ who: string, picture: string }} */ (step.beacon.thought); return { k, still: stillMotion(k.reduced), who, g: thought(k.scene, picture), t: 0 }; },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    const body = f.k.cast?.actors?.get(f.who)?.group, head = body?.parent ? body.position : null, eye = f.k.camera?.position; // (not before Mochi is found: she has no place yet)
    f.g.visible = !!head;
    if (!head) return;
    const grow = eye ? Math.min(1.6, Math.max(1, Math.hypot(eye.x - head.x, eye.z - head.z) / 6)) : 1;
    f.g.scale.setScalar(grow);
    f.g.position.set(head.x, head.y + 0.3 + 0.62 * grow + (f.still ? 0 : 0.05 * Math.sin(f.t * 2.5)), head.z);
    if (eye) f.g.lookAt(eye.x, eye.y, eye.z);
  },
  exit(f) { for (const m of f.g.children.slice()) free(m); f.g.parent?.remove(f.g); },
});

const still = { lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, act() {} };
registerActor('job-beam', (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts & { at: JobPoint }} */ opts) => {
  const s = buildShaft({ x: opts.at.x, y: opts.at.y ?? (actorCtx.groundY?.(opts.at.x, opts.at.z) ?? 0), z: opts.at.z }, { reduced: !!actorCtx.reducedMotion, scale: opts.scale ?? 0.4, boost: 1.8, height: opts.height ?? 10 });
  actorCtx.scene?.add(s.group);
  let t = 0;
  return { ...still, group: s.group, update(/** @type {number} */ dt) { t += dt; s.update(t); }, dispose() { s.dispose(); } };
});
registerActor('job-perch', (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts & { at: JobPoint }} */ opts) => {
  const w = willow(/** @type {import('three').Scene} */ (actorCtx.scene), opts.at, actorCtx.groundY?.(opts.at.x, opts.at.z) ?? 0, PERCH_HEIGHT);
  return { ...still, group: w.group, update() {}, dispose: w.dispose };
});

// ---- copy the order: seen ------------------------------------------------------------------------------------------------------------
// Every target has a column of its own colour (step.colors, else rose, green, blue, gold). While the order is shown only the one whose turn it is stands tall and bright;
// when it is her turn they all stand low and breathe, the ones she has already got stay bright; a wrong one drops them all, then the show starts again.
export const SHOW_COLOURS = Object.freeze([0xff6f86, 0x6fe88a, 0x6fb4ff, 0xffd23d]);
export const SHOW = Object.freeze({ height: 3.2, low: 0.35, dim: 0.22, wait: 0.5, lit: 0.9 });
export function showState(/** @type {StepHandle['r']} */ r, /** @type {number[]} */ order, /** @type {number} */ i) {
  if (r.phase === 'dim') return 'off';
  if (r.phase === 'show') return r.j < order.length && order[r.j] === i && r.t < REPEAT.LIT ? 'lit' : 'rest';
  if (r.pressLit > 0 && r.latch === i) return 'lit';
  return order.slice(0, r.at).includes(i) ? 'got' : 'turn';
}
registerStepFx('repeatshow', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const height = step.showHeight ?? SHOW.height;
    const list = h.r.points.map((/** @type {JobPoint} */ p, /** @type {number} */ i) => {
      const color = step.colors?.[i] ?? SHOW_COLOURS[i % SHOW_COLOURS.length];
      const y = gy(k, p.x, p.z);
      const col = flat(cuesOn() ? column(0.5, height, 0.02) : column(0.32, height), color, SHOW.wait); // (?cues=1: a game piece is a pointed shape, never a column like the Pillar)
      const ring = flat(column(0.9, 0.06, 0.65, 18), color, 0.8);
      const orb = flat(ball(0.28, 8, 6), color, 1);
      col.position.set(p.x, y, p.z); ring.position.set(p.x, y + 0.04, p.z); orb.position.set(p.x, y + height, p.z);
      col.name = 'job-show'; col.userData.target = i;
      for (const m of [col, ring, orb]) k.scene.add(m);
      return { col, ring, orb, y, height, state: '' };
    });
    return { k, still: stillMotion(k.reduced), h, step, list, t: 0 };
  },
  update(f, /** @type {number} */ dt) {
    const r = f.h.r;
    if (!r) return;
    f.t += dt;
    f.list.forEach((e, /** @type {number} */ i) => {
      const s = showState(r, f.step.order, i);
      e.state = s;
      const tall = s === 'lit' ? 1 : s === 'got' ? 0.7 : s === 'off' ? 0.12 : SHOW.low + (s === 'turn' && !f.still ? 0.06 * Math.sin(f.t * 4) : 0);
      e.col.scale.set(s === 'lit' ? 1.5 : 1, tall, s === 'lit' ? 1.5 : 1);
      e.col.material.opacity = s === 'lit' ? SHOW.lit : s === 'got' ? 0.7 : s === 'off' ? 0.1 : s === 'turn' ? SHOW.wait : SHOW.dim;
      e.orb.position.y = e.y + e.height * tall;
      e.orb.scale.setScalar(s === 'lit' ? 1.8 : s === 'off' ? 0.5 : 1);
      e.ring.scale.setScalar(s === 'lit' ? 1.6 : 1);
    });
  },
  exit(f) { for (const e of f.list) { free(e.col); free(e.ring); free(e.orb); } },
});
