// The Odd Sock Mystery: what the world answers with when she sniffs a clue, is told "not yet" and closes the case (a pose, a sound,
// a little in the air; never a card), and the street's own loose socks, put away while the story runs. Nothing here saves.
import { WOMAN, WRONG_TRAILS } from './layout.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */

export const NOT_YET = Object.freeze([{ at: 0, freq: 392, dur: 0.22 }, { at: 0.2, freq: 294, dur: 0.34 }]); // two falling notes: "mm-mm"
const HIDDEN_SOCKS = Object.freeze(['neighborhood-sock-1', 'neighborhood-sock-2']); // the two loose ones that lie about

/** @param {StoryHost} host @param {ReturnType<typeof import('./scene.js').createSockScene>} scene */
export function createAnswers(host, scene) {
  const { session } = host;
  const walk = /** @type {{ audio?: { findChime?: () => void, unlockFanfare?: () => void, playTune?: (notes: readonly object[]) => void } }} */ (/** @type {unknown} */ (host.walk));
  const puff = (/** @type {{ x: number, z: number }} */ q, /** @type {number} */ h, /** @type {number} */ color, /** @type {number} */ count) => session.fx?.burst({ x: q.x, y: host.ground.y(q.x, q.z) + h, z: q.z }, color, count);
  return {
    // she turns her nose to the clue and sniffs it: a soft chime, and a little lifts off it
    sniff(/** @type {{ x: number, z: number }} */ at, /** @type {number} */ h) {
      const p = session.cat.position;
      if (Math.hypot(at.x - p.x, at.z - p.z) > 0.05) session.cat.rotation.y = Math.atan2(at.x - p.x, at.z - p.z) + Math.PI;
      session.sniffTime = 1;
      walk.audio?.findChime?.();
      puff(at, h, 0xf6e7b0, 14);
    },
    // not yet: she shrugs, two falling notes, and dust lifts along the trail to follow first (1 or 2)
    notYet(/** @type {number} */ trail) {
      scene.shrug();
      walk.audio?.playTune?.(NOT_YET);
      const w = WRONG_TRAILS[trail - 1];
      for (const k of [0.25, 0.6, 1]) puff({ x: w.from.x + (w.to.x - w.from.x) * k, z: w.from.z + (w.to.z - w.from.z) * k }, 0.15, 0xc9a06a, 12);
    },
    // the case is closed: the fanfare, she waves, and the cap comes down over the cat
    prize() {
      scene.cheer();
      walk.audio?.unlockFanfare?.();
      puff(WOMAN, 1.8, 0xf2c14e, 26);
      puff(session.cat.position, 0.8, 0xf2c14e, 26);
    },
  };
}

/** The loose socks of the street. @param {StoryHost['session']} session @param {() => boolean} told the story is told: they lie about again */
export function createLooseSocks(session, told) {
  const hidden = /** @type {Map<string, { x: number, z: number }>} */ (new Map());
  function show() {
    for (const [id, p] of hidden) session.carry?.items.placeAt(id, p.x, p.z);
    hidden.clear();
  }
  function hide() {
    if (told()) { show(); return; }
    for (const id of HIDDEN_SOCKS) {
      const it = /** @type {{ onGround: boolean, mesh?: { position: { x: number, z: number } } } | undefined} */ (session.carry?.items.list.find((i) => i.id === id));
      if (!it?.onGround || !it.mesh) continue;
      hidden.set(id, { x: it.mesh.position.x, z: it.mesh.position.z });
      session.carry?.items.take(id);
    }
  }
  return { hide, show };
}
