// =============================================================================
// PLACE JOBS: "NEEDS TWO" MOMENTS, LIVE (a lazy chunk of its own, fetched only with ?needstwo=1: places/registry.js loadTwo). The rule and the places: needstwo.js.
// No words, as everywhere in a job: two paw marks on the ground (the job's own twinkles on the ones still empty), and the thing itself (a hay bale on the track,
// a barrier with its plate, a tall spray over the fountain). createTwoGate() is what live.js asks before it opens a step.
// Couch play: cat two is in session.remotes like any friend. A room: each device reads the same positions; `job-two` tells the friend (done: false, "come and help"; done: true, "it is done").
// =============================================================================
import { MOMENTS, TWO_RADIUS, createTwoRule } from './needstwo.js';
import { boxGeo, prismGeo } from './itemmeshes.js';
import { THREE, litMaterial } from './tools.js';

export const OUTRO = 1.1; // seconds the thing takes to move once the two have done it, before the step opens
const MARK = 0xfff1c4, MARK_ON = 0x7ee08a;
/** @typedef {import('./needstwo.js').Moment} Moment */
/** @typedef {[number, number, number]} Vec3 */
/** @typedef {(x: number, z: number) => number} GroundY */
/** @typedef {{ group: import('three').Group, update: (dt: number, taken: boolean[], k: number) => void }} TwoProp */
/** @typedef {{ x: number, y: number, z: number }} Pt */
/** @typedef {{ session: { net?: { sendEvent: (e: object) => void } | null, playerId?: unknown, notice?: unknown, cat: { position: Pt }, remotes?: { list?: unknown } }, scene: import('three').Object3D, sparkle: { show: (id: string, at: Pt) => void, hide: (id: string) => void, pulse?: (id: string, n: number) => void }, cues: { play(voice: string, at: object, o?: object): unknown }, groundY?: GroundY, reduced?: boolean, note?: (tag: string, err: unknown) => void, now: () => number }} TwoKctx */
const ARM_UP = 0.8; // metres from the ground at the barrier to its arm

function mesh(/** @type {import('three').Group} */ group, /** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ color, /** @type {Vec3} */ at, extra = {}) {
  const m = new THREE.Mesh(geo, litMaterial(color, extra));
  m.position.set(at[0], at[1], at[2]);
  m.castShadow = false;
  m.userData.noCast = true; m.userData.noMerge = true;
  group.add(m);
  return m;
}

// A paw print lying flat: a wide ring of the mark's own size, a pad and three toes. All one material, so the whole print changes colour together.
function pawMark() {
  const g = new THREE.Group();
  const material = litMaterial(MARK);
  const disc = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ z, y = 0) => { const m = new THREE.Mesh(prismGeo(14, r, 0.03), material); m.position.set(x, y, z); m.castShadow = false; m.userData.noCast = true; m.userData.noMerge = true; g.add(m); };
  disc(0.24, 0, 0.1);
  disc(0.11, -0.28, -0.2); disc(0.11, 0, -0.32); disc(0.11, 0.28, -0.2);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; disc(0.06, Math.cos(a) * TWO_RADIUS * 0.85, Math.sin(a) * TWO_RADIUS * 0.85); }
  return { group: g, light: (/** @type {boolean} */ on) => material.color?.set(on ? MARK_ON : MARK) };
}

// -> { group, update(dt, taken, k) } where k runs 0 (waiting) to 1 (moved).
/** @type {Record<string, (m: Moment, y: GroundY) => TwoProp>} */
const PROPS = {
  push(m, y) {
    const g = new THREE.Group(), bale = new THREE.Group();
    mesh(bale, boxGeo(2, 0.95, 0.9), 0xd9b24c, [0, 0.48, 0]);
    for (const x of [-0.55, 0.55]) mesh(bale, boxGeo(0.12, 0.98, 0.93), 0x8a5a2b, [x, 0.49, 0]);
    g.add(bale);
    g.position.set(m.at.x, y(m.at.x, m.at.z), m.at.z);
    let t = 0;
    return { group: g, update(dt, taken, k) {
      t += dt;
      const one = taken[0] !== taken[1] && k === 0; // one cat alone only rocks it
      bale.rotation.z = one ? Math.sin(t * 9) * 0.03 : 0;
      bale.position.x = k * 2.6;
      bale.rotation.y = k * 0.5;
    } };
  },
  gate(m, y) {
    const g = new THREE.Group(), arm = new THREE.Group();
    for (const x of [-2.5, 2.5]) mesh(g, boxGeo(0.22, 1.1, 0.22), 0x5b4636, [x, 0.55, 0]);
    for (let i = 0; i < 10; i++) mesh(arm, boxGeo(0.5, 0.16, 0.12), i % 2 ? 0xf4efe6 : 0xd8483a, [0.25 + i * 0.5, 0, 0]);
    arm.position.set(-2.5, ARM_UP, 0);
    g.add(arm);
    g.position.set(m.at.x, y(m.at.x, m.at.z), m.at.z);
    const plate = m.marks[0];
    const wheel = new THREE.Group(); // a post with a rope beside the plate: what the cat there is holding
    mesh(wheel, boxGeo(0.16, 0.8, 0.16), 0x5b4636, [0, 0.4, 0]);
    mesh(wheel, boxGeo(0.34, 0.34, 0.1), 0xd8483a, [0, 0.9, 0]);
    wheel.position.set(plate.x - m.at.x + 0.95, y(plate.x, plate.z) - y(m.at.x, m.at.z), plate.z - m.at.z);
    g.add(wheel);
    let up = 0;
    return { group: g, update(dt, taken, k) {
      const want = taken[0] || k > 0 ? 1 : 0;
      up += (want - up) * Math.min(1, dt * 5);
      arm.rotation.z = up * 1.35;
    } };
  },
  calm(m, y) {
    const g = new THREE.Group(), jet = new THREE.Group();
    for (const [r, h, o] of [[0.5, 2.6, 0.35], [0.28, 3.1, 0.55]]) mesh(jet, prismGeo(10, r, h), 0xbfe6ff, [0, h / 2, 0], { transparent: true, opacity: o, depthWrite: false });
    const drops = Array.from({ length: 7 }, (_, i) => mesh(jet, boxGeo(0.12, 0.12, 0.12), 0xeaf8ff, [Math.cos(i * 0.9) * 0.7, 2.6, Math.sin(i * 0.9) * 0.7]));
    g.add(jet);
    g.position.set(m.at.x, y(m.at.x, m.at.z) + 0.5, m.at.z);
    let t = 0, size = 1;
    return { group: g, update(dt, taken, k) {
      t += dt;
      const want = (1 - 0.35 * (Number(taken[0]) + Number(taken[1]))) * (1 - k); // each stone takes some of it away
      size += (want - size) * Math.min(1, dt * 4);
      jet.scale.set(1, Math.max(0.001, size), 1);
      jet.visible = size > 0.02;
      drops.forEach((d, i) => { d.position.y = 2.9 - ((t * 1.6 + i * 0.37) % 1) * 2.2; });
    } };
  },
  // a little stone door in a terrace wall (its face looks south, +z): a dark niche with golden maize cobs, a warm glow that grows as the door sinks, and the door itself, which slides down into the ground
  door(m, y) {
    const g = new THREE.Group(), slab = new THREE.Group();
    mesh(g, boxGeo(1.5, 1.0, 0.06), 0x2a2118, [0, 0.5, -0.25]); // the niche
    for (const [x, h] of [[-0.4, 0.26], [0, 0.32], [0.4, 0.24]]) mesh(g, boxGeo(0.14, h, 0.1), 0xe4b93c, [x, 0.04 + h / 2, -0.17]); // maize cobs on the niche's floor
    const glow = mesh(g, boxGeo(1.4, 0.9, 0.02), 0xffd488, [0, 0.5, -0.2], { transparent: true, opacity: 0, depthWrite: false });
    for (const x of [-0.85, 0.85]) mesh(g, boxGeo(0.2, 1.1, 0.34), 0x8f7e66, [x, 0.55, -0.1]); // the posts
    mesh(g, boxGeo(1.9, 0.18, 0.34), 0x8f7e66, [0, 1.1, -0.1]); // the lintel
    mesh(slab, boxGeo(1.5, 1.0, 0.22), 0xb9a583, [0, 0.5, 0]); // the door
    mesh(slab, boxGeo(0.5, 0.5, 0.05), 0xf3d37a, [0, 0.52, 0.12]); // a sun carved on it
    g.add(slab);
    g.position.set(m.at.x, y(m.at.x, m.at.z), m.at.z);
    let t = 0;
    return { group: g, update(dt, taken, k) {
      t += dt;
      const one = taken[0] !== taken[1] && k === 0; // one cat alone only rocks it
      slab.rotation.z = one ? Math.sin(t * 9) * 0.02 : 0;
      slab.position.y = -1.05 * k;
      /** @type {{ opacity: number }} */ (glow.material).opacity = 0.15 + 0.6 * k;
    } };
  },
};

const freeTree = (/** @type {import('three').Object3D} */ root) => { root.removeFromParent?.(); root.traverse?.((o) => { const m = /** @type {{ geometry?: { dispose?: () => void }, material?: { dispose?: () => void } }} */ (o); m.geometry?.dispose?.(); m.material?.dispose?.(); }); };

// The friends who are in this walk and drawn (couch play's cat two, or a room's co-walkers).
export function friendCats(/** @type {TwoKctx['session']} */ session) {
  const list = session?.remotes?.list;
  return (Array.isArray(list) ? list : []).map((r) => (r?.group?.visible === false ? null : r?.group?.position)).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z));
}

/**
 * The job's gate. k = live.js's kctx (session, scene, sparkle, cues, groundY, reduced, note); job = the recipe id; allowed() = in a room, every member shows these.
 * open(step) -> true when the step must wait; holding; update(dt) -> true once the step may open; solve(step) (the friend's device did it); ask(); close(); dispose().
 */
export function createTwoGate(/** @type {TwoKctx} */ k, /** @type {string} */ job, /** @type {(() => boolean) | undefined} */ allowed) {
  return Object.hasOwn(MOMENTS, job) ? gateFor(MOMENTS[job], k, job, allowed) : null;
}
function gateFor(/** @type {Moment} */ m, /** @type {TwoKctx} */ k, /** @type {string} */ job, /** @type {(() => boolean) | undefined} */ allowed) {
  const session = k.session;
  const y = (/** @type {number} */ x, /** @type {number} */ z) => k.groundY?.(x, z) ?? 0;
  const may = () => (!session.net || allowed?.() === true) && friendCats(session).length > 0;
  let solved = false, cur = /** @type {{ rule: ReturnType<typeof createTwoRule>, prop: { group: import('three').Group, update: (dt: number, taken: boolean[], k: number) => void }, marks: ReturnType<typeof pawMark>[], taken: boolean[], outro: number } | null} */ (null);
  let left = /** @type {{ group: import('three').Group } | null} */ (null); // the thing, moved out of the way, stays until the job goes
  const tell = (/** @type {boolean} */ done) => { try { session.net?.sendEvent({ v: 1, id: session.playerId, type: 'job-two', job, step: m.step, done }); } catch (err) { k.note?.('job', err); } };
  const hideTwinkles = () => m.marks.forEach((_, i) => k.sparkle.hide(`two${i}`));
  const strip = () => { if (!cur) return; hideTwinkles(); for (const mark of cur.marks) freeTree(mark.group); };
  function finish(/** @type {boolean} */ send) {
    if (!cur || cur.outro > 0) return;
    solved = true;
    cur.outro = k.reduced ? 0.01 : OUTRO;
    hideTwinkles();
    k.cues.play('chime', m.at, { loop: false, pitch: 1.5 });
    if (send) tell(true);
  }
  return {
    get holding() { return !!cur; },
    open(/** @type {number} */ step) {
      if (step !== m.step || solved || cur || !may()) return !!cur;
      const prop = PROPS[m.kind](m, y);
      k.scene.add(prop.group);
      const marks = m.marks.map((p) => { const mark = pawMark(); mark.group.position.set(p.x, y(p.x, p.z) + 0.1 + (p.lift ?? 0), p.z); k.scene.add(mark.group); return mark; });
      cur = { rule: createTwoRule(m, y), prop, marks, taken: m.marks.map(() => false), outro: 0 };
      m.marks.forEach((p, i) => k.sparkle.show(`two${i}`, { x: p.x, y: y(p.x, p.z), z: p.z }));
      session.notice = { at: { x: m.at.x, y: y(m.at.x, m.at.z) + 0.8, z: m.at.z }, until: k.now() + 1.2, kind: 'perk' };
      k.cues.play('thump', m.at, { loop: false });
      tell(false);
      return true;
    },
    update(/** @type {number} */ dt) {
      if (!cur) return true;
      if (cur.outro > 0) {
        cur.outro -= dt;
        cur.prop.update(dt, cur.taken, Math.min(1, 1 - cur.outro / OUTRO));
        if (cur.outro > 0) return false;
        cur.prop.update(1, cur.taken, 1);
        strip(); left = cur.prop; cur = null;
        return true;
      }
      const now = cur, friends = friendCats(session);
      const r = now.rule.step(dt, [session.cat.position, ...friends]);
      r.taken.forEach((on, i) => {
        if (on === now.taken[i]) return;
        const p = m.marks[i];
        now.marks[i].light(on);
        if (on) { k.sparkle.hide(`two${i}`); k.cues.play('chime', p, { loop: false, pitch: i ? 1.26 : 1 }); } else k.sparkle.show(`two${i}`, { x: p.x, y: y(p.x, p.z), z: p.z });
      });
      now.taken = r.taken;
      now.prop.update(dt, r.taken, 0);
      if (r.done || r.gaveUp || !may()) finish(true); // done together, waited long enough, or the friend has gone: never stuck
      return false;
    },
    solve(/** @type {number} */ step) {
      if (step !== m.step) return;
      if (cur) finish(false); else solved = true;
    },
    // The cat asks (E, the pad, a tap on the job box): the empty marks call.
    ask() { if (cur) m.marks.forEach((p, i) => { if (!cur?.taken[i]) { k.sparkle.pulse?.(`two${i}`, 1); k.cues.play('chime', p, { loop: false }); } }); },
    // The step is left (a partner finished it, or the job goes): nothing of an unfinished moment stays.
    close() { if (!cur) return; strip(); freeTree(cur.prop.group); cur = null; },
    dispose() { this.close(); if (left) freeTree(left.group); left = null; },
  };
}
