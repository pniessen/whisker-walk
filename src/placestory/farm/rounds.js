// The three kinds of stage of Gaffer's Round-up. Day 1, THE GAP: carry three tufts of straw from the bales to the hole in the hen run's
// netting. Days 2 to 4, THE ROUND-UP: herd loose hens to the run's gateway (the Park's fledgling rule turned to hens: come at one from
// the open side, walking softly, and it hops toward the gate; rush, and it flaps a short way in a random direction, nothing worse;
// never into the barn, the house, the well, the pond or the run's netting). Day 3 starts with the one hen up on the hay stack.
import { softly, TUFT, ALL_TUFTS } from './rules.js';
import { GAP, GATE, STACK, TUFTS, LOOSE, LAST_DOWN, RUN_SPOTS, KEEP_OUT, KEEP_BOX, BOUNDS } from './spots.js';

/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ x: number, z: number, h?: number }} Mark */
export const NOTICE_R = 5;
export const HOP = 1;
export const FLUTTER = 2.2;
export const IN_R = 1.4;
export const HELP_S = 180; // day 2 and 3: no progress this long and Gaffer barks once and the nearest hen turns toward him
export const DRIFT_S = 300; // day 4: this long and the hens drift in by themselves
export const PROGRESS = 0.5;
export const SET_R = 2.4; // a tuft is set down this near the gap
const REACH = 1.7;
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Whether a hen may hop onto (x, z): on the Farm and out of the round things, the barn, the bales and the run's netting. */
export const allowed = (/** @type {number} */ x, /** @type {number} */ z) => x > BOUNDS.minX && x < BOUNDS.maxX && z > BOUNDS.minZ && z < BOUNDS.maxZ
  && KEEP_OUT.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r)
  && KEEP_BOX.every(([a, b, c, d]) => !(x > a && x < b && z > c && z < d));

/** Where a hop of `len` from `at` goes, bent from `dir` by the smallest turn that is allowed; null if none is. */
export function hopTo(/** @type {{ x: number, z: number }} */ at, /** @type {{ x: number, z: number }} */ dir, /** @type {number} */ len) {
  const base = Math.atan2(dir.z, dir.x);
  for (let i = 0; i <= 12; i++) {
    for (const s of i ? [1, -1] : [1]) {
      const a = base + s * i * (Math.PI / 12);
      const x = at.x + Math.cos(a) * len, z = at.z + Math.sin(a) * len;
      if (allowed(x, z)) return { x, z };
    }
  }
  return null;
}

/** @typedef {import('./index.js').Ctx} Ctx */

/** @param {Ctx} c */
export function createGapWork(c) {
  const { S, host } = c;
  const items = () => host.session.carry?.items;
  const full = (/** @type {number} */ i) => `story-farm-tuft${i}`;
  // (read every frame: the lists and their marks are made once. Each read of the record is a fresh copy, so the tufts already set are
  // kept here; only this stage sets them.)
  const lying = TUFTS.map((p) => ({ ...p, h: 0.5 }));
  const names = TUFT.map((_, i) => `tuft${i}`);
  let set = host.record().flags;
  const isLaid = (/** @type {number} */ i) => !(set & TUFT[i]);
  const heldIndex = () => {
    const held = host.holding();
    for (let i = 0; i < TUFT.length; i++) if (held === names[i] && isLaid(i)) return i;
    return -1;
  };
  const show = () => { for (let i = 0; i < TUFT.length; i++) if (isLaid(i) && host.holding() !== names[i]) items()?.showAt(full(i), lying[i].x, lying[i].z); };
  show();
  const lyingNear = (/** @type {At} */ p) => {
    for (let i = 0; i < TUFT.length; i++) if (isLaid(i) && host.holding() !== names[i] && dist(p, lying[i]) <= REACH) return i;
    return -1;
  };
  const toGap = [{ x: GAP.x, z: GAP.z, h: 0.9 }];
  /** @type {typeof lying} */ const marks = [];
  return {
    targets() {
      if (host.holding()) return toGap;
      let n = 0;
      for (let i = 0; i < TUFT.length; i++) if (isLaid(i)) marks[n++] = lying[i];
      marks.length = n;
      return marks;
    },
    prompt(/** @type {At} */ p) {
      if (host.session.carry?.mouth.held) return null;
      return lyingNear(p) >= 0 ? 'E — pick up the straw' : null;
    },
    interact() {
      const i = lyingNear(c.cat.position);
      if (i < 0 || host.session.carry?.mouth.held) return;
      host.removeItem(`tuft${i}`);
      host.hold(`tuft${i}`);
      S.voice.cluck(0, 1.4);
    },
    update(/** @type {number} */ _dt, /** @type {At} */ p, /** @type {number} */ _sp) {
      const i = heldIndex();
      if (i < 0 || dist(p, GAP) > SET_R) return;
      host.removeItem(`tuft${i}`);
      const flags = host.record().flags | TUFT[i];
      host.setFlags(flags);
      set = flags;
      S.plugs[i].visible = true;
      S.pop(S.plugs[i], 1);
      S.sparkle({ x: GAP.x + (i - 1) * 0.55, y: 0.5, z: GAP.z });
      S.voice.cluck(dist(p, GAP), 1.3);
      if ((flags & ALL_TUFTS) === ALL_TUFTS) c.complete();
    },
  };
}

/**
 * Herd loose hens to the gateway. `hens`: the story hens to herd, each from its start. `stack`: day 3, the first hen starts up on the hay
 * stack and comes down when she is up beside it (she hops up the bales: the Hayloft's own way).
 * @param {Ctx} c @param {{ day: 2 | 3 | 4, from: readonly { x: number, z: number }[], hens: number[], stack?: boolean }} o
 */
export function createRound(c, { day, from, hens: ids, stack = false }) {
  const { S, host } = c;
  const hs = ids.map((id, k) => ({ h: S.hens[id], pos: { ...from[k] }, pause: 0, state: /** @type {'loose' | 'gate' | 'in'} */ ('loose'), spot: RUN_SPOTS[id], mark: { x: 0, z: 0, h: 0.5 } }));
  let perched = stack;
  let best = Infinity, idle = 0, help = false, clucks = 3, meowed = 0;
  for (const e of hs) {
    e.h.group.visible = true;
    e.h.place(e.pos, stack && e === hs[0] ? STACK.y : S.y(e.pos));
    S.pop(e.h.group, 1.35);
    S.sparkle({ x: e.pos.x, y: 0.5, z: e.pos.z });
  }
  if (stack) { hs[0].pos = { x: STACK.x, z: STACK.z }; hs[0].h.place(STACK, STACK.y); }
  // (these run every frame: plain loops, and one list of marks, each hen's own)
  const total = () => { let n = 0; for (const e of hs) n += dist(e.pos, GATE); return n; };
  best = total();
  const goHome = (/** @type {typeof hs[number]} */ e) => { // through the gateway and to its place in the run
    e.state = 'gate';
    e.h.hop({ x: GATE.x, z: GATE.z }, 0.5, 0.2);
    S.later(0.6, () => { e.h.hop({ x: e.spot.x, z: e.spot.z }, 0.9, 0.25); e.state = 'in'; e.pos = { x: e.spot.x, z: e.spot.z }; S.voice.cluck(0, 1); });
  };
  const nudge = (/** @type {typeof hs[number]} */ e) => { // a hop toward the gate, by itself
    const d = dist(e.pos, GATE) || 1;
    const to = hopTo(e.pos, { x: (GATE.x - e.pos.x) / d, z: (GATE.z - e.pos.z) / d }, HOP);
    if (to) { e.h.hop({ ...to }, 0.45, 0.3); e.pos = to; }
  };
  /** The loose hen nearest `p` (the first of them on a tie). */
  const nearest = (/** @type {At} */ p) => {
    let found = /** @type {typeof hs[number] | null} */ (null);
    for (const e of hs) if (e.state === 'loose' && (!found || dist(e.pos, p) < dist(found.pos, p))) found = e;
    return found;
  };
  const allIn = () => { for (const e of hs) if (e.state !== 'in' || e.h.flying) return false; return true; };
  const onStack = [{ x: STACK.x, z: STACK.z, h: STACK.y + 0.3 }];
  /** @type {typeof hs[number]['mark'][]} */ const marks = [];
  return {
    get hens() { return hs; },
    get perched() { return perched; },
    get remaining() { let n = 0; for (const e of hs) if (e.state !== 'in') n++; return n; },
    get position() { for (const e of hs) if (e.state === 'loose') return e.pos; return GATE; },
    /** The same list and marks at every call: read them at once. */
    targets() {
      if (perched) return onStack;
      let n = 0;
      for (const e of hs) {
        if (e.state !== 'loose') continue;
        e.mark.x = e.pos.x; e.mark.z = e.pos.z;
        marks[n++] = e.mark;
      }
      marks.length = n;
      return marks;
    },
    /** Asking: Gaffer barks, and the nearest loose hen turns toward the gate and hops. */
    meow(/** @type {At} */ p) {
      S.voice.bark(dist(p, { x: -13.7, z: 13.2 }));
      const n = nearest(p);
      if (n && !perched && ++meowed <= 3) nudge(n);
    },
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp) {
      if (perched) { // day 3: a cluck from a direction; up on the stack beside her, she hops down toward the run
        clucks -= dt;
        if (clucks <= 0) { clucks = 4; S.voice.cluck(dist(p, STACK) * 0.7, 1.15); }
        if (dist(p, STACK) < 1.9 && p.y > 1.0) {
          perched = false;
          const e = hs[0];
          e.h.hop({ ...LAST_DOWN }, 0.7, 0.5);
          e.pos = { ...LAST_DOWN };
          S.voice.cluck(0, 1.2);
          best = total(); idle = 0;
        }
        return;
      }
      idle += dt;
      const sum = total();
      if (sum < best - PROGRESS) { best = sum; idle = 0; }
      if (!help && idle >= (day === 4 ? DRIFT_S : HELP_S)) { help = true; if (day !== 4) S.voice.bark(0); }
      for (const e of hs) {
        e.pause = Math.max(0, e.pause - dt);
        if (e.state !== 'loose' || e.h.flying) continue;
        const toG = dist(e.pos, GATE);
        if (toG <= IN_R) { goHome(e); idle = 0; continue; }
        if (e.pause > 0) continue;
        if (help && (day === 4 || e === nearest(p))) { // the silent help
          const to = hopTo(e.pos, { x: (GATE.x - e.pos.x) / (toG || 1), z: (GATE.z - e.pos.z) / (toG || 1) }, HOP);
          if (to) { e.h.hop({ ...to }, 0.45, 0.3); e.pos = to; }
          e.pause = 1.3;
          continue;
        }
        const d = dist(p, e.pos);
        if (d >= NOTICE_R) continue;
        const soft = softly(sp, c.stalking());
        let dir, len;
        if (soft) {
          const toward = { x: (GATE.x - e.pos.x) / (toG || 1), z: (GATE.z - e.pos.z) / (toG || 1) };
          const away = { x: (e.pos.x - p.x) / (d || 1), z: (e.pos.z - p.z) / (d || 1) };
          const x = away.x + toward.x * 0.9, z = away.z + toward.z * 0.9, m = Math.hypot(x, z) || 1;
          dir = { x: x / m, z: z / m }; len = HOP;
        } else {
          const a = host.rng() * Math.PI * 2;
          dir = { x: Math.cos(a), z: Math.sin(a) }; len = FLUTTER;
          c.scare();
          S.voice.cluck(d, 1.5);
        }
        const to = hopTo(e.pos, dir, len);
        if (to) { e.h.hop({ ...to }, soft ? 0.45 : 0.7, soft ? 0.3 : 0.8); e.pos = to; }
        e.pause = soft ? 0.8 : 1.4;
      }
      if (allIn()) c.complete();
    },
  };
}

export const ROUND = Object.freeze({
  1: { day: 2, from: LOOSE[2], hens: [0, 1, 2, 3] },
  2: { day: 3, from: [STACK], hens: [4], stack: true },
  3: { day: 4, from: LOOSE[4], hens: [0, 1, 2, 3, 4] },
});
