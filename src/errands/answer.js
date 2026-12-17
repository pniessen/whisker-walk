// "NOT NOW": an errand she touches while it cannot start (a place job is running, her mouth is full) answers in the world, never silently: its flag or
// mark shakes, a low note sounds and an hourglass floats up. Once a visit; no words, and nothing about the errand changes. A lazy file (the errands chunk).
import { Vector3 } from 'three';
import { answer } from '../answers/index.js';

export const SHAKE_S = 0.9;
const SHAKE_TURN = 0.4; // radians, dying away

/** @typedef {{ fx?: () => ({ popup?: (p: Vector3, t: string) => void } | null | undefined), audio?: { trill?: (a?: number, b?: number) => void } | null, reducedMotion?: boolean, scene?: unknown, ground?: unknown }} AnswerCtx */

/** @typedef {{ fx?: () => unknown, scene?: unknown, ground?: unknown, reducedMotion?: boolean }} ReactCtx */

/**
 * A start that works, or a not-now, at the thing: the world part (a still ring on the spot) and the line (src/answers/index.js). No sound here:
 * the errand's own start or shake makes its sound already (a trill, the low note), so the answer adds the reaction and the words only.
 * @param {ReactCtx} ctx @param {'accept' | 'notyet'} kind @param {{ x: number, z: number, y?: number }} at @param {string} lineId @param {string | null} [line]
 */
export function errandReact(ctx, kind, at, lineId, line = null) {
  answer(kind, at, { fx: ctx.fx?.(), scene: ctx.scene, ground: ctx.ground, reduced: !!ctx.reducedMotion, ring: true, audio: null, lineId: line ? null : lineId, line });
}

/** what: the thing that shakes. -> { no(at) she is at it and it cannot start, away() she has left it, update(dt) } */
export function createAnswer(/** @type {AnswerCtx} */ ctx, /** @type {() => (import('three').Object3D | null | undefined)} */ what) {
  let left = 0;
  let said = false;
  return {
    no(/** @type {{ x: number, y?: number, z: number }} */ at, /** @type {string | null} */ why = null) {
      if (said) return;
      said = true;
      left = SHAKE_S;
      ctx.audio?.trill?.(0.35, 0.6);
      ctx.fx?.()?.popup?.(new Vector3(at.x, (at.y ?? 0) + 1, at.z), '⏳');
      if (why) errandReact(ctx, 'notyet', { x: at.x, z: at.z }, 'answer.notyet.else', why); // (the words: the errand's own, why it cannot start now)
    },
    away() { said = false; },
    update(/** @type {number} */ dt) {
      if (left <= 0) return;
      left = Math.max(0, left - dt);
      const o = what();
      if (o) o.rotation.z = ctx.reducedMotion ? 0 : Math.sin(left * 24) * SHAKE_TURN * (left / SHAKE_S);
    },
  };
}
