// LIVELY WORLDS: PLAYTHINGS AT WORK. A plan's `playthings` (one line of data each: kind, spot, turn, size, colour) are built here when the walk starts, and
// answer her: the nearest one in reach (PLAY_REACH) shows what to press, and E, Cross or a touch presses it; hopping on it, landing on its seat, stepping on
// a stone, running into a ball or through a pile presses it too. The first press of each plaything in a walk pays the 'play' award once (log.awardOnce,
// no save key); every later press is just for fun. The second cat (coop) counts as a press where she touches, and makes the two-cat extras (a seesaw with
// both ends taken, a duet on the bells). Built at life time, not at build time, in a lazy chunk of its own (the door: playlazy.js): the start-up
// and the world's stage are untouched.
import { bus } from '../../events.js';
import { KINDS, STONE_STEPS } from './playkinds.js';
import { ACTS, PLAY_LABELS } from './playact.js';
import { copyLife } from './lifecopy.js';
import { createPlaySound } from './playsound.js';
import { PLAY_REACH, playPoint, playPerches, playColliders, playPrompt } from './playshape.js';
export { PLAY_REACH, playPoint, playPerches, playColliders, playPrompt };

/** @typedef {import('./playshape.js').Plaything} Plaything */
/** @typedef {import('./playact.js').Play} Play */
/** @typedef {{ fx?: { burst?: (p: { x: number, y: number, z: number }, hex: number, count: number, o?: Record<string, number>) => void }, pounceTime?: number, perched?: { x: number, z: number } | null }} Walk */
/** @typedef {{ x: number, z: number, y?: number }} P3 */
/** @typedef {{ update?: (dt: number, t: number, pos: P3, camera: unknown, s: unknown) => void, dispose?: () => void, promptAt?: (p: P3) => string | null | undefined, interact?: () => unknown, second?: (c: { x: number, z: number, speed?: number }, s?: unknown) => void } & Record<string, unknown>} Life */

/** Within this of the second cat a plaything counts as the two of them playing. */
const TWO_NEAR = 3;

/**
 * The world's own life with its playthings added: their meshes in the scene, their prompts ahead of the life's own when she is in reach, and their answers
 * on every frame. Everything else the life does goes on as before.
 * @param {Life} life
 * @param {{ id: string, playthings?: Plaything[], scenics?: { id: string, x: number, z: number, label: string }[] }} plan
 * @param {{ scene?: import('three').Object3D, ground?: unknown, reducedMotion?: unknown, audio?: unknown, log?: unknown }} ctx
 * @param {import('three').Material} mat
 * @param {{ x: number, z: number, r: number }[]} colliders
 */
export function withPlaythings(life, plan, ctx, mat, colliders) {
  const list = plan.playthings ?? [];
  if (!list.length) return life;
  const ground = /** @type {{ y: (x: number, z: number) => number }} */ (ctx.ground ?? { y: () => 0 });
  const reduced = !!ctx.reducedMotion;
  const sound = createPlaySound(/** @type {import('./playsound.js').AudioLike | null} */ (ctx.audio));
  const log = /** @type {{ awardOnce?: (type: string, key: string, label: string) => number } | undefined} */ (ctx.log);
  /** @type {Play[]} */
  const all = list.map((p) => {
    const k = KINDS[/** @type {keyof typeof KINDS} */ (p.kind)];
    if (!k) throw new Error(`lively: ${plan.id}'s plaything ${p.id} is a ${p.kind}, and no such kind is made`);
    const s = p.s ?? 1, y = ground.y(p.x, p.z) + (p.y ?? 0);
    const b = k.build(p.c ?? k.c, mat, { steps: p.steps });
    b.root.position.set(p.x, y, p.z);
    b.root.rotation.y = p.yaw ?? 0;
    b.root.scale.setScalar(s);
    b.root.name = `lively:play:${p.id}`;
    ctx.scene?.add(b.root);
    return { id: p.id, kind: p.kind, x: p.x, y, z: p.z, yaw: p.yaw ?? 0, s, b, n: 0, t: 99, clock: 0, amp: 0, w: 0, a: 0, aim: 0, hits: [], mel: [], sat: [], duo: false, ph: 0,
      bx: p.x, bz: p.z, vx: 0, vz: 0, roam: p.roam ?? 3, knock: 0, look: 0, looks: p.looks ?? null, steps: p.steps ?? [...STONE_STEPS], c: p.c ?? k.c };
  });
  const byId = new Map(list.map((p, i) => [p.id, { p, st: all[i] }]));
  const seats = playPerches(list);
  const cat = { x: 0, z: 0 };
  /** @type {{ x: number, z: number, t: number } | null} */
  let two = null;
  /** @type {Walk | null} */
  let session = null;
  let first = true;
  /** @type {Play | null} */
  let queued = null;
  let lastPounce = 0;
  /** @type {unknown} */
  let lastPerch = null;
  const inSight = (/** @type {Play} */ st) => !!two && Math.hypot(two.x - st.x, two.z - st.z) < TWO_NEAR;
  /** @type {import('./playact.js').Env} */
  const env = {
    play: (n) => sound.play(n),
    burst(st, lx, ly, lz, hex, count, o) {
      const c = Math.cos(st.yaw), s = Math.sin(st.yaw);
      env.burstAt(st.x + (lx * c + lz * s) * st.s, st.y + ly * st.s, st.z + (-lx * s + lz * c) * st.s, hex, count, o);
    },
    burstAt(x, y, z, hex, count, o) { session?.fx?.burst?.({ x, y, z }, hex, count, o); },
    reduced, two: false,
    toast: (label) => bus.emit('discovery', { type: 'greenhousenote', key: `play-${label}`, label, points: 0, repeat: true }),
    scenics: plan.scenics ?? [],
    colliders,
    groundY: (x, z) => ground.y(x, z),
    cat,
  };
  /** The nearest plaything she can reach, if any. A ball is reached where it has rolled to. */
  const nearest = (/** @type {P3} */ c) => {
    let best = /** @type {Play | null} */ (null), bd = PLAY_REACH;
    for (const st of all) { const d = st.kind === 'ball' ? Math.hypot(c.x - st.bx, c.z - st.bz) : Math.hypot(c.x - st.x, c.z - st.z) - (st.kind === 'stones' ? 1.8 * st.s : 0); if (d < bd) { bd = d; best = st; } }
    return best;
  };
  /** A press, from any source: the first one in the walk pays. */
  const press = (/** @type {Play} */ st) => {
    st.n++;
    st.t = 0;
    env.two = inSight(st);
    if (st.n === 1) log?.awardOnce?.('play', `plaything-${plan.id}-${st.id}`, PLAY_LABELS[st.kind] ?? 'a plaything played with');
    ACTS[st.kind].press(st, env);
  };
  /** Paws and bodies touching: a hop onto it, a stone stepped on, a pile run through, a ball run into. Returns the stones she stands on. */
  const touches = (/** @type {Play} */ st, /** @type {{ x: number, z: number, speed: number }} */ c, /** @type {boolean} */ hopped, /** @type {boolean} */ mine) => {
    const k = KINDS[/** @type {keyof typeof KINDS} */ (st.kind)], act = ACTS[st.kind];
    if (st.kind === 'ball') {
      const dx = st.bx - c.x, dz = st.bz - c.z, d = Math.hypot(dx, dz);
      if (d < 0.5 && c.speed > 0.6 && Math.hypot(st.vx, st.vz) < c.speed) { if (!st.n) press(st); else act.bump?.(st, dx / (d || 1), dz / (d || 1), c.speed, env); }
      return;
    }
    if (st.kind === 'stones') {
      const at = st.steps.findIndex(([lx, lz]) => { const q = playPoint({ x: st.x, z: st.z, yaw: st.yaw, s: st.s, id: '', kind: '' }, lx, lz); return Math.hypot(c.x - q.x, c.z - q.z) < 0.38 * st.s; });
      const key = mine ? 0 : 1;
      if (at >= 0 && st.sat[key] !== at) { if (!st.n) { st.n = 1; log?.awardOnce?.('play', `plaything-${plan.id}-${st.id}`, PLAY_LABELS.stones); } act.step?.(st, at, env); }
      st.sat[key] = at;
      return;
    }
    const d = Math.hypot(c.x - st.x, c.z - st.z);
    if (k.touch === 'walk' && d < 0.7 * st.s && c.speed > 0.3 && st.t > 1.2) press(st);
    else if (k.touch === 'hop' && hopped && d < 1.2 * st.s) press(st);
  };
  const out = copyLife(life, {
    promptAt(/** @type {P3} */ c) {
      const st = nearest(c);
      if (!st) { queued = null; return life.promptAt?.(c) ?? null; }
      queued = st;
      return playPrompt(byId.get(st.id)?.p ?? list[0], st.n);
    },
    interact() {
      if (queued) { press(queued); return undefined; }
      return life.interact?.();
    },
    second(/** @type {{ x: number, z: number, speed?: number }} */ c, /** @type {unknown} */ s) {
      two = { x: c.x, z: c.z, t: 0 };
      for (const st of all) if (Math.hypot(c.x - st.x, c.z - st.z) < 4) touches(st, { x: c.x, z: c.z, speed: c.speed ?? 0 }, false, false);
      life.second?.(c, s);
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {P3} */ pos, /** @type {unknown} */ camera, /** @type {unknown} */ s) {
      life.update?.(dt, t, pos, camera, s);
      session = /** @type {Walk | null} */ (s) ?? session;
      if (!pos) return; // a test or a stage may tick it with no cat
      const step = Math.min(0.1, Math.max(0, dt || 0));
      const speed = step > 0 && !first ? Math.hypot(pos.x - cat.x, pos.z - cat.z) / step : 0;
      first = false;
      cat.x = pos.x; cat.z = pos.z;
      const pt = Number(session?.pounceTime ?? 0), hopped = pt > lastPounce + 0.01;
      lastPounce = pt;
      const perch = session?.perched ?? null;
      if (perch !== lastPerch) {
        lastPerch = perch;
        const seat = perch && seats.find((q) => Math.abs(q.x - perch.x) < 0.05 && Math.abs(q.z - perch.z) < 0.05);
        const hit = seat ? byId.get(seat.play) : null;
        if (hit) press(hit.st);
      }
      if (two) two.t += step;
      if (two && two.t > 2) two = null; // the second cat has gone quiet (left, or a solo walk)
      for (const st of all) {
        st.clock += step;
        st.t += step;
        if (Math.hypot(pos.x - st.x, pos.z - st.z) < 4 + st.roam) touches(st, { x: pos.x, z: pos.z, speed }, hopped, true);
        st.sat = seatsTaken(st, perch, pos);
        ACTS[st.kind].tick(st, step, env);
      }
    },
    dispose() {
      for (const st of all) {
        st.b.root.removeFromParent();
        st.b.root.traverse((o) => { const m = /** @type {import('three').Mesh} */ (o); if (m.geometry) m.geometry.dispose(); });
        st.b.glow?.dispose();
        st.b.line?.geometry.dispose();
      }
      sound.dispose();
      life.dispose?.();
    },
  });
  /** Which ends of a seat thing are taken (-1 the left end, 1 the right, 0 a middle seat): hers by her perch, the second cat's by where she stands. */
  function seatsTaken(/** @type {Play} */ st, /** @type {{ x: number, z: number } | null} */ perch, /** @type {P3} */ pos) {
    const k = KINDS[/** @type {keyof typeof KINDS} */ (st.kind)];
    if (!k.seats.length || st.kind === 'stones') return st.sat;
    /** @type {number[]} */
    const taken = [];
    for (const [lx, lz] of k.seats) {
      const q = playPoint({ x: st.x, z: st.z, yaw: st.yaw, s: st.s, id: '', kind: '' }, lx, lz), side = Math.sign(lx);
      if (perch && Math.hypot(perch.x - q.x, perch.z - q.z) < 0.1 && Math.hypot(pos.x - q.x, pos.z - q.z) < 0.6) taken.push(side);
      else if (two && Math.hypot(two.x - q.x, two.z - q.z) < 0.45 * st.s) taken.push(side);
    }
    return taken;
  }
  return out;
}

/** @typedef {{ x: number, z: number, r: number }} Solid */
/** Takes `mine` out of a list in place (the walk holds on to its lists). */
const drop = (/** @type {unknown[] | undefined} */ arr, /** @type {unknown[]} */ mine) => { for (let i = (arr?.length ?? 0) - 1; i >= 0; i--) if (arr && mine.includes(arr[i])) arr.splice(i, 1); };
/**
 * withPlaythings for a walk already under way (the lazy door, playlazy.js): its solids and seats join the walk's own lists on its first frame (the walk
 * reads them every frame, as the docks' footprints do) and leave them again on dispose. The ball rolls off the world's colliders and the playthings' own.
 * @param {Life} life @param {Parameters<typeof withPlaythings>[1]} plan @param {Parameters<typeof withPlaythings>[2]} ctx @param {import('three').Material} mat @param {Solid[]} colliders
 * @returns {Life}
 */
export function joinedPlaythings(life, plan, ctx, mat, colliders) {
  const list = plan.playthings ?? [];
  const solid = playColliders(list), seats = /** @type {unknown[]} */ (playPerches(list));
  const inner = withPlaythings(life, plan, ctx, mat, [...colliders, ...solid]);
  /** @type {{ colliders?: unknown[], perches?: unknown[] } | null} */
  let into = null;
  return copyLife(inner, {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {P3} */ pos, /** @type {unknown} */ camera, /** @type {unknown} */ s) {
      const area = /** @type {{ areaData?: { colliders?: unknown[], perches?: unknown[] } } | undefined} */ (s)?.areaData;
      if (!into && area) {
        into = area;
        (area.colliders ??= []).push(...solid);
        (area.perches ??= []).push(...seats);
      }
      inner.update?.(dt, t, pos, camera, s);
    },
    dispose() {
      inner.dispose?.();
      drop(into?.colliders, solid);
      drop(into?.perches, seats);
    },
  });
}
