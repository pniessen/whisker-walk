// A PLACE STORY'S CUES (?cues=1; docs/superpowers/specs/2026-12-08-cue-language-design.md). Lazy, in the story host's chunk, fetched only with the flag.
// A story that wants marks gives its live object a `cue()`: what the open step wants of her, or null. This engine (one per walk) turns that into the
// shared marks and the one help ladder at story level: a camera beat on the goal when a step opens, the cat's head turn after 10 s, the Pillar after 20 s
// or when she meows, the paw trail and a call on the next asks, the map pin while the step is open, a Twinkle on every thing to take and Call rings from
// the one who wants her. When a step is over something in the world answers (a round white and pink burst where it was).
//   cue() -> null | { key, goal?, caller?, take?, n?, line? }
//     key     the step's name: a new key is a new step      goal    { x, z } the one place the step wants her to reach
//     caller  { x, z } the character who wants her (Call rings)      take  [{ x, z }] things to take or use (a Twinkle each)
//     n       a count that changes when she makes progress inside the step      line  () => void  one line from the character (it may say an existing line)
import { Group } from 'three';
import { openStep } from '../cueladder.js';
import { callRings, pawTrail, pillar, twinkle } from '../cuemarks.js';
import { createGlimpseLive } from '../jobs/glimpselive.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ key: string, goal?: Pt | null, caller?: Pt | null, take?: readonly Pt[] | null, n?: number, line?: (() => void) | null }} Cue */
/** @typedef {import('../types/placestory.js').StoryHost} StoryHost */

const BEAT_FAR = 10; // metres: a goal nearer than this is already in her view
const BEAT_FIRST = 4; // seconds into the walk before the first beat (the card and the first sight come first)
const TRAIL_SECONDS = 10;
const HEAD_SECONDS = 1.5;
const MOVED = 2; // metres a goal may drift (a character walking) before the ladder is told it moved
const GROW_AT = 10; // metres: a mark farther off than this is drawn larger, so it still reads from across a square
const grow = (/** @type {number} */ d) => Math.min(3.5, Math.max(1, d / GROW_AT));
const near = (/** @type {Pt | null | undefined} */ a, /** @type {Pt | null | undefined} */ b, /** @type {number} */ r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r;

/** @param {StoryHost} host */
export function createStoryCues(host) {
  const { session, scene } = host;
  const walk = /** @type {{ camera?: import('three').Camera, audio?: { meow?: (v?: number, p?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const ses = /** @type {{ notice?: unknown, glimpseHold?: boolean, rest?: unknown, chasing?: unknown, fair?: { riding?: unknown }, fx?: { burst?(at: object, color: number, count?: number): void } }} */ (/** @type {unknown} */ (session));
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const reduced = host.reducedMotion;
  let age = 0, now = 0;
  /** @type {{ key: string, n: number, goal: Pt | null, setAt: Pt | null, caller: Pt | null, line: (() => void) | null, h: ReturnType<typeof openStep>, col: ReturnType<typeof pillar> | null, trail: ReturnType<typeof pawTrail> | null, trailLeft: number, beatIn: number } | null} */
  let cur = null;
  const rings = callRings(() => (cur?.caller && !near(cur.caller, host.cat.position, 3.5) ? { x: cur.caller.x, y: gy(cur.caller), z: cur.caller.z } : null), { reduced, max: 4.5 });
  scene.add(rings.obj);
  /** @type {Map<string, { t: ReturnType<typeof twinkle>, g: import('three').Group, p: Pt }>} */ const stars = new Map();
  /** @type {ReturnType<typeof createGlimpseLive> | null} */ let beat = null;

  const dropTrail = () => { if (cur?.trail) { cur.trail.dispose(); cur.trail = null; } };
  function closeStep() {
    if (!cur) return;
    cur.h.close();
    cur.col?.dispose();
    dropTrail();
    cur = null;
  }
  // the world answers: a round white and pink burst where the step was, never a gold star
  function answer(/** @type {Pt | null} */ at) {
    if (!at) return;
    const p = { x: at.x, y: gy(at) + 1.1, z: at.z };
    ses.fx?.burst?.(p, 0xffffff, 16);
    ses.fx?.burst?.(p, 0xff9fc8, 8);
  }
  function stopBeat() { beat?.dispose(); beat = null; }
  function startBeat(/** @type {Pt} */ goal, /** @type {Pt} */ cat) {
    const cam = walk.camera;
    if (!cam || ses.glimpseHold || near(goal, cat, BEAT_FAR)) return;
    const dx = cat.x - goal.x, dz = cat.z - goal.z, d = Math.hypot(dx, dz) || 1, y = gy(goal);
    const stop = { x: goal.x + (dx / d) * 8, y: y + 3.6, z: goal.z + (dz / d) * 8, lookX: goal.x, lookY: y + 1.2, lookZ: goal.z };
    stopBeat();
    beat = createGlimpseLive({ camera: cam, stops: [stop], reduced, session: /** @type {never} */ (ses), caption: false });
  }

  function open(/** @type {Cue} */ c, /** @type {Pt} */ cat) {
    const aim = c.goal ?? c.caller ?? c.take?.[0] ?? cat;
    const me = /** @type {NonNullable<typeof cur>} */ ({ key: c.key, n: c.n ?? 0, goal: c.goal ?? null, setAt: { x: aim.x, z: aim.z }, caller: c.caller ?? null, line: c.line ?? null, h: /** @type {never} */ (null), col: null, trail: null, trailLeft: 0, beatIn: age < BEAT_FIRST ? BEAT_FIRST - age : 0.4 });
    me.h = openStep({
      kind: 'story', target: { x: aim.x, z: aim.z }, place: host.place, session: /** @type {never} */ (session),
      hooks: {
        head: (t) => { ses.notice = { at: { x: t.x, y: gy(t) + 1, z: t.z }, until: now + HEAD_SECONDS, kind: 'perk' }; },
        pillar: (on) => {
          me.col?.dispose(); me.col = null;
          const at = me.goal ?? me.setAt;
          if (on && at) { me.col = pillar({ x: at.x, y: gy(at), z: at.z }, { height: 24, radius: 1 }); scene.add(me.col.obj); }
        },
        trail: (t) => {
          me.trail?.dispose();
          const c0 = host.cat.position, n = Math.max(3, Math.min(10, Math.round(Math.hypot(t.x - c0.x, t.z - c0.z) / 1.5)));
          me.trail = pawTrail({ x: c0.x, y: gy(c0), z: c0.z }, t, { steps: n });
          scene.add(me.trail.obj);
          me.trailLeft = TRAIL_SECONDS;
        },
        line: () => { walk.audio?.meow?.(0.6, 0.8); me.line?.(); },
      },
    });
    cur = me;
  }

  function syncStars(/** @type {readonly Pt[]} */ list) {
    const want = new Set();
    for (const p of list) {
      const id = `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
      want.add(id);
      if (!stars.has(id)) { const t = twinkle({ x: 0, y: 0, z: 0 }, { reduced }), g = new Group(); g.position.set(p.x, gy(p), p.z); g.add(t.obj); scene.add(g); stars.set(id, { t, g, p }); }
    }
    for (const [id, s] of stars) if (!want.has(id)) { s.t.dispose(); s.g.removeFromParent(); stars.delete(id); }
  }

  return {
    /** Each frame, with what the story's cue() says (null: no step is open). */
    update(/** @type {number} */ dt, /** @type {Pt} */ cat, /** @type {{ cue?: () => Cue | null } | Cue | null} */ from) {
      const c = from && 'cue' in from ? from.cue?.() ?? null : /** @type {Cue | null} */ (from && 'key' in from ? from : null);
      age += dt; now += dt;
      if (!c) {
        if (cur) answer(cur.goal ?? cur.caller);
        closeStep(); syncStars([]);
        rings.update(dt);
        return;
      }
      let event = false;
      if (!cur || cur.key !== c.key) {
        if (cur) answer(cur.goal ?? cur.caller);
        closeStep();
        open(c, cat);
        event = true;
      } else if ((c.n ?? 0) !== cur.n) { cur.n = c.n ?? 0; event = true; }
      const me = /** @type {NonNullable<typeof cur>} */ (cur);
      me.caller = c.caller ?? null; me.line = c.line ?? me.line; me.goal = c.goal ?? null;
      const aim = me.goal ?? me.caller ?? c.take?.[0];
      if (aim && me.setAt && !near(aim, me.setAt, MOVED)) { me.setAt = { x: aim.x, z: aim.z }; me.h.setTarget(me.setAt); }
      if (aim && me.col) { me.col.obj.position.set(aim.x, gy(aim), aim.z); }
      const card = globalThis.document?.querySelector?.('[data-story-card]');
      const paused = !!(ses.rest || ses.chasing || ses.glimpseHold || ses.fair?.riding || (card && /** @type {HTMLElement} */ (card).style.display !== 'none'));
      me.h.update(dt, cat, { event, paused });
      me.col?.update(dt, cat);
      if (me.trail && (me.trailLeft -= dt) <= 0) dropTrail();
      if (me.beatIn > 0 && !event) {
        me.beatIn -= dt;
        if (me.beatIn <= 0 && aim && !beat) startBeat(aim, cat);
      }
      syncStars(c.take ?? []);
      for (const s of stars.values()) { s.t.update(dt); s.g.scale.setScalar(grow(Math.hypot(s.p.x - cat.x, s.p.z - cat.z))); }
      rings.update(dt); rings.obj.scale.setScalar(me.caller ? grow(Math.hypot(me.caller.x - cat.x, me.caller.z - cat.z)) : 1);
    },
    /** After the walk's own camera is placed: the beat writes the camera. */
    afterCamera(/** @type {number} */ dt) {
      if (!beat) return;
      beat.update(dt);
      if (!beat.active) stopBeat();
    },
    get open() { return cur?.key ?? null; },
    dispose() {
      closeStep(); syncStars([]); stopBeat();
      rings.dispose();
    },
  };
}
