// What Hop course, Sniff out, Stalk and Brave it share (job sets B3.3-B3.6): a mark waits at the start spot; touching it starts the errand; the end pays,
// with a sparkle and one line; then, after a rest, the mark is back and she can touch it again once she has stepped away. Walking off ends it with nothing
// lost. No words before the ending, no clock, nothing saved. A lazy file (the errands chunk).
import { Vector3 } from 'three';
import { drop } from './lendprops.js';
import { payErrand } from './pay.js';
import { createAnswer } from './answer.js';
import { cuesOn } from '../cues.js';
import { phrase } from '../clanphrases.js';
import { errandReact } from './answer.js';
import { clearRings } from '../answers/index.js';

export const TOUCH_R = 1.2; // metres: she is at the mark
export const REARM_R = 2.5; // she must leave it this far before touching it starts another
export const REST_S = 6;
export const PRESS_R = 3; // metres: this near a start that wears a Twinkle, E answers (it starts, or says why not)

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ y: (x: number, z: number) => number, sameLevel: (ax: number, az: number, bx: number, bz: number) => boolean }} Ground */
/** @typedef {{ popup?: (p: Vector3, t: string) => void, burst?: (p: Vector3, c: number, n: number) => void }} Fx */
/**
 * @typedef {{ scene: import('three').Scene, spot: import('./spots.js').ErrandSpot, ground: Ground, cat: import('three').Object3D, log: import('./pay.js').PayLog,
 *   seed?: number, blocked?: () => boolean, fx?: () => (Fx | null | undefined), audio?: { trill?: (a?: number, b?: number) => void, bark?: () => void } | null,
 *   reducedMotion?: boolean }} MarkCtx
 */

export const flat = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * parts: { kind, mark (the mesh at the spot), line() -> the ending's words, begin() -> false when it cannot start, run(dt) -> 'done' | 'off' | undefined,
 * reset() puts its things away, dispose() frees them, cue() -> while running, what the cue language marks ({ to, take, n }), startTake: with the cue language on, a Twinkle sits on the start while idle }.
 */
export function createMarkErrand(
  /** @type {MarkCtx} */ ctx,
  /** @type {{ kind: string, mark: import('three').Object3D, line: () => string, begin?: () => boolean | void, run: (dt: number) => ('done'|'off'|void), reset?: () => void, dispose?: () => void, cue?: () => import('./cueerrands.js').ErrandCue, startTake?: boolean }} */ parts,
) {
  const { scene, spot, ground, cat, log, blocked = () => false } = ctx;
  const { mark } = parts;
  mark.position.set(spot.x, ground.y(spot.x, spot.z), spot.z);
  mark.userData.drape?.(ground.y);
  mark.userData.pulse?.(0);
  scene.add(mark); // a waiting start is always drawn: the words name it (startline.js)
  let clock = 0;

  let state = /** @type {'idle'|'running'|'done'} */ ('idle');
  let armed = true;
  let rest = 0;
  const answer = createAnswer(ctx, () => mark);

  function reset() {
    state = 'idle';
    rest = 0;
    armed = false;
    mark.visible = true;
    parts.reset?.();
  }
  function start() {
    if (state !== 'idle' || parts.begin?.() === false) return;
    state = 'running';
    mark.visible = false;
    ctx.audio?.trill?.(0.4, 1.7);
  }
  const running = () => state === 'running';
  function finish() {
    state = 'done';
    rest = 0;
    const at = new Vector3().copy(cat.position);
    at.y += 0.6;
    ctx.fx?.()?.popup?.(at, '✨');
    if (!cuesOn()) ctx.fx?.()?.burst?.(at, 0xffe27a, 14); // (?cues=1: the shared confetti, cueerrands.js)
    ctx.audio?.trill?.(0.7, 1.4);
    payErrand(log, parts.kind, parts.line());
  }

  return {
    kind: parts.kind,
    mark,
    get state() { return state; },
    start,
    /** The E button by a start that wears a Twinkle (errands/index.js offer): E starts it; while it cannot start, the line says why every time. */
    offer() {
      if (!parts.startTake || !cuesOn() || state !== 'idle' || flat(cat.position, spot) >= PRESS_R) return null;
      if (blocked()) return { line: phrase('errand.press.later'), note: true, again: () => { answer.away(); answer.no(mark.position); } };
      return { line: phrase('errand.press.grass'), run: () => { if (!blocked()) start(); return null; } };
    },
    /** @returns {import('./cueerrands.js').ErrandCue} */
    cue: () => (state === 'idle' ? (parts.startTake && cuesOn() ? { to: spot, take: blocked() ? undefined : { x: spot.x, y: ground.y(spot.x, spot.z), z: spot.z } } : { to: spot }) : state === 'running' ? parts.cue?.() ?? {} : {}),
    abandon() { if (state === 'running') reset(); },
    update(/** @type {number} */ dt) {
      if (mark.visible) { clock += dt; mark.userData.pulse?.(ctx.reducedMotion ? 0 : clock); mark.userData.face?.(cat.position); }
      if (state === 'idle') {
        const d = flat(cat.position, spot);
        if (d > REARM_R) answer.away();
        if (!armed) armed = d > REARM_R;
        else if (d < TOUCH_R && ground.sameLevel(cat.position.x, cat.position.z, spot.x, spot.z)) {
          if (blocked()) answer.no({ x: mark.position.x, z: mark.position.z }, phrase('errand.press.later'));
          else { start(); if (running()) errandReact(ctx, 'accept', { x: mark.position.x, z: mark.position.z }, 'answer.accept.errand'); }
        }
      } else if (state === 'running') {
        const r = parts.run(dt);
        if (r === 'done') finish();
        else if (r === 'off') reset();
      } else {
        rest += dt;
        if (rest >= REST_S) reset();
      }
      answer.update(dt);
      return state;
    },
    dispose() {
      drop(scene, mark);
      clearRings(scene);
      parts.dispose?.();
    },
  };
}
