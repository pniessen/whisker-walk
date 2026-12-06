// "NOT NOW": an errand she touches while it cannot start (a place job is running, her mouth is full) answers in the world, never silently: its flag or
// mark shakes, a low note sounds and an hourglass floats up. Once a visit; no words, and nothing about the errand changes. A lazy file (the errands chunk).
import { Vector3 } from 'three';

export const SHAKE_S = 0.9;
const SHAKE_TURN = 0.4; // radians, dying away

/** @typedef {{ fx?: () => ({ popup?: (p: Vector3, t: string) => void } | null | undefined), audio?: { trill?: (a?: number, b?: number) => void } | null, reducedMotion?: boolean }} AnswerCtx */

/** what: the thing that shakes. -> { no(at) she is at it and it cannot start, away() she has left it, update(dt) } */
export function createAnswer(/** @type {AnswerCtx} */ ctx, /** @type {() => (import('three').Object3D | null | undefined)} */ what) {
  let left = 0;
  let said = false;
  return {
    no(/** @type {{ x: number, y?: number, z: number }} */ at) {
      if (said) return;
      said = true;
      left = SHAKE_S;
      ctx.audio?.trill?.(0.35, 0.6);
      ctx.fx?.()?.popup?.(new Vector3(at.x, (at.y ?? 0) + 1, at.z), '⏳');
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
