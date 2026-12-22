// THE SKI HILL ON A WALK (cat ski area, slice 1). Three things on the hill answer a press: the trail board and the lodge door at the base, and the summit hut at the top. Stand within a generous
// reach (3.4 m of the thing, from any side) and the prompt says what to press (E, or the action button on touch); the press gives one warm line AND a visible answer in the world (a soft glow
// puffs at the thing, about a second; reduced motion: the glow only shows and hides, it does not grow). Nothing is saved, nothing can be failed, no clock of its own (the walk's seconds).
// Returns { promptAt, interact, update, state, dispose }: the walk's prompt arbiter reads the first two (snowvillelife.js), the area's life calls update.
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { createFindGlow } from './snowvilleparts.js';
import * as C from './catskiareaplan.js';
import { hillY } from './snowvillehillplan.js';
import './snowvillehillwords.js';

export const HILL_REACH = 3.4; // metres from the thing's own spot
export const HILL_GLOW_SECONDS = 1.1;
/** Each answer: where the thing is (the spot she is measured from), how high the glow shows, and its two lines. */
export const HILL_SPOTS = Object.freeze([
  Object.freeze({ id: 'board', x: C.TRAIL_BOARD.x, z: C.TRAIL_BOARD.z, y: 1.9, prompt: 'snowville.hill.board', said: 'snowville.hill.board.said' }),
  Object.freeze({ id: 'lodge', x: C.LODGE.x - 0.9, z: C.LODGE.z + C.LODGE.h / 2 + 0.2, y: 1.5, prompt: 'snowville.hill.lodge', said: 'snowville.hill.lodge.said' }),
  Object.freeze({ id: 'hut', x: C.SUMMIT_HUT.x, z: C.SUMMIT_HUT.z + 1.2, y: 1.5, prompt: 'snowville.hill.hut', said: 'snowville.hill.hut.said' }),
]);
// (each phrase id is spelled out as a literal, test/clanphrases.test.js)
const PROMPT = { board: () => phrase('snowville.hill.board'), lodge: () => phrase('snowville.hill.lodge'), hut: () => phrase('snowville.hill.hut') };
const SAID = { board: () => phrase('snowville.hill.board.said'), lodge: () => phrase('snowville.hill.lodge.said'), hut: () => phrase('snowville.hill.hut.said') };
/** @param {string} key @param {string} label */
const say = (key, label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });

/** @param {{ scene: import('three').Object3D, reducedMotion?: boolean }} ctx */
export function createHillLive(ctx) {
  const glow = createFindGlow();
  ctx.scene.add(glow);
  let left = 0; let spent = 0;
  /** @type {(typeof HILL_SPOTS)[number] | null} */ let want = null;
  /** @param {{ x: number, z: number } | null | undefined} p */
  const nearest = (p) => {
    if (!p) return null;
    /** @type {(typeof HILL_SPOTS)[number] | null} */ let best = null; let bd = HILL_REACH;
    for (const s of HILL_SPOTS) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; best = s; } }
    return best;
  };
  return {
    state: { get glowing() { return left > 0; }, get want() { return want?.id ?? null; } },
    /** @param {{ x: number, z: number } | null | undefined} p */
    promptAt(p) { want = nearest(p); return want ? PROMPT[want.id]() : null; },
    interact() {
      const w = want; want = null;
      if (!w) return null;
      say('snowville-hill-' + w.id, SAID[w.id]());
      glow.position.set(w.x, hillY(w.x, w.z) + w.y, w.z);
      glow.scale.setScalar(ctx.reducedMotion ? 1 : 0.4);
      glow.visible = true; left = HILL_GLOW_SECONDS; spent = 0;
      return w.id;
    },
    /** @param {number} dt */
    update(dt) {
      if (left <= 0) return;
      left -= dt > 0 ? dt : 0; spent += dt > 0 ? dt : 0;
      if (left <= 0) { glow.visible = false; return; }
      if (!ctx.reducedMotion) glow.scale.setScalar(0.4 + 1.1 * Math.min(1, spent / 0.5) * (left / HILL_GLOW_SECONDS + 0.2));
    },
    dispose() { ctx.scene.remove(glow); glow.geometry.dispose(); },
  };
}
