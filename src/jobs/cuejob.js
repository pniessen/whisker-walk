// PLACE JOBS, THE CUE LANGUAGE (?cues=1, lazy jobs chunk only). A recipe with `cues: true` uses the shared marks (src/cues.js) and the one help ladder
// (src/cueladder.js) instead of the job sparkle and the old three-rung ladder. Two parts: the sparkle stand-in (every Twinkle is the one cue star), and
// the step's ladder (head turn, Pillar, paw trail, one line from the caller, the map pin).
import { openStep } from '../cueladder.js';
import { pawTrail, pillar, twinkle } from '../cuemarks.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {{ add(o: unknown): void }} SceneLike */
/** @typedef {{ session: { cat: { position: Pt }, findCard?: unknown, storyCard?: { isOpen?: () => boolean }, notice: unknown, cuePin?: unknown, cueAsk?: unknown, reducedMotion?: boolean }, cues: { play(name: string, at: unknown, o: object): unknown }, scene: SceneLike, groundY?: (x: number, z: number) => number, now(): number }} Kit */
// A card is up: the pause card (#overlay), a place story's card, or a find card.
const cardUp = (/** @type {{ findCard?: unknown, storyCard?: { isOpen?: () => boolean } }} */ s) => !!s.findCard || !!s.storyCard?.isOpen?.() || !!(globalThis.document?.querySelector('#overlay:not(.hidden) .pause-card'));
const TRAIL_SECONDS = 10;
const HEAD_SECONDS = 1.5;

// Same calls as createSparkle (show/hide/pulse/update/dispose), drawn as Twinkles.
export function createCueSparkle(/** @type {SceneLike} */ scene, { reduced = false } = {}) {
  const shown = new Map();
  const drop = (/** @type {string} */ id) => { shown.get(id)?.dispose(); shown.delete(id); };
  return {
    show(/** @type {string} */ id, /** @type {Pt} */ at) { drop(id); const t = twinkle(at, { reduced }); scene.add(t.obj); shown.set(id, t); return id; },
    hide(/** @type {string} */ id) { drop(id); },
    pulse() {},
    update(/** @type {number} */ dt) { for (const t of shown.values()) t.update(dt); },
    dispose() { for (const id of [...shown.keys()]) drop(id); },
  };
}

// The ladder for one step. k = the step's kind context (session, cues, scene, reduced, groundY, now()); aim = where the step wants her (a point);
// handle = the kindslive handle (its actors). Returns { update(dt, cat, ev), setAim(p), ask(), close() }.
export function createCueStep(/** @type {Kit} */ k, /** @type {{ notice: Pt, handoff: { actor?: { who?: string }, at: Pt }, beacon: { actor?: { who?: string } } }} */ step, /** @type {{ actors?: Map<string, { call?: () => void, group?: { position: Pt } }> } | null} */ handle, /** @type {{ aim: { x: number, z: number }, firstTime?: boolean, place?: string }} */ { aim, firstTime, place }) {
  let col = /** @type {ReturnType<typeof pillar> | null} */ (null);
  let trail = /** @type {ReturnType<typeof pawTrail> | null} */ (null), trailLeft = 0;
  let to = aim;
  const gy = (/** @type {{ x: number, z: number }} */ p) => (k.groundY ? k.groundY(p.x, p.z) : 0);
  const dropTrail = () => { trail?.dispose(); trail = null; };
  const h = openStep({
    kind: 'job', target: aim, firstTime, place, session: k.session,
    hooks: {
      // The cat's own head: session.notice is what avatar.js and headaim.js already turn her head to.
      head: () => { k.session.notice = { at: { x: step.notice.x, y: step.notice.y, z: step.notice.z }, until: k.now() + HEAD_SECONDS, kind: 'perk' }; },
      pillar: (on) => {
        col?.dispose(); col = null;
        if (on) { col = pillar({ x: to.x, y: gy(to), z: to.z }); k.scene.add(col.obj); }
      },
      trail: (/** @type {{ x: number, z: number }} */ t) => {
        dropTrail();
        const c = k.session.cat.position, n = Math.max(3, Math.min(10, Math.round(Math.hypot(t.x - c.x, t.z - c.z) / 1.5)));
        trail = pawTrail({ x: c.x, y: gy(c), z: c.z }, { x: t.x, z: t.z }, { steps: n });
        k.scene.add(trail.obj);
        trailLeft = TRAIL_SECONDS;
      },
      // One line from a character: the caller calls, with its sound, and her cat looks at it.
      line: () => {
        const who = step.handoff.actor?.who ?? step.beacon.actor?.who ?? '';
        const a = handle?.actors?.get(who), at = a?.group?.position ?? step.handoff.at;
        a?.call?.();
        k.cues.play('call', at, { loop: false });
      },
    },
  });
  return {
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number }} */ cat, /** @type {{ event?: boolean, paused?: boolean }} */ ev) {
      ev.paused = !!ev.paused || cardUp(k.session); // the clock also waits while a card is read
      h.update(dt, cat, ev);
      col?.update(dt, cat);
      if (trail && (trailLeft -= dt) <= 0) dropTrail();
    },
    setAim(/** @type {{ x: number, z: number }} */ p) { to = p; h.setTarget(p); if (col) { col.obj.position.set(p.x, gy(p), p.z); } },
    ask() { h.ask(); },
    close() { h.close(); col?.dispose(); col = null; dropTrail(); },
  };
}
