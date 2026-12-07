// The keyed spots' wants (src/trials/wantkit.js), one lazy file per place (src/trials/wants/<area>.js): game/trialhook.js loads this on a solo
// walk in a place with a trial skill she does not hold yet, and hangs the result on session.wants (update(dt) from the walk's frame, dispose()
// at its end). A walk downloads only its own place's file. scripts/buildjson.mjs keeps every file here out of start-up.
import { hasSkill } from '../skills.js';
import { createWant } from './wantkit.js';

/** @typedef {import('./wantkit.js').WantSpec} WantSpec */

/** @type {Readonly<Record<string, () => Promise<{ WANTS: readonly WantSpec[] }>>>} */
export const WANT_FILES = Object.freeze({
  neighborhood: () => import('./wants/neighborhood.js'),
  roofs: () => import('./wants/roofs.js'),
  park: () => import('./wants/park.js'),
  seaside: () => import('./wants/seaside.js'),
  farm: () => import('./wants/farm.js'),
});

/** @param {string} areaId @returns {Promise<readonly WantSpec[]>} */
export async function placeWants(areaId) {
  const load = Object.hasOwn(WANT_FILES, areaId) ? WANT_FILES[areaId] : null;
  return load ? (await load()).WANTS : [];
}

/**
 * @param {import('../types/trials.js').TrialWalk} session
 * @param {import('../types/trials.js').TrialHookCtx} ctx
 * @returns {Promise<{ update(dt: number): void, dispose(): void }>}
 */
export async function startWants(session, ctx) {
  const specs = (await placeWants(ctx.areaId)).filter((w) => !hasSkill(ctx.progression.state, w.skill)); // the wants of skills she lacks
  const busy = () => !!session.fight || !!session.findCard || !!session.trial?.busy;
  const wants = specs.map((w) => createWant(w, { scene: session.scene, cat: session.cat, reducedMotion: !!session.reducedMotion, busy }));
  return {
    update(dt) { for (let i = 0; i < wants.length; i++) { if (hasSkill(ctx.progression.state, specs[i].skill)) { wants[i].dispose(); wants.splice(i, 1); specs.splice(i, 1); i--; } else wants[i].update(dt); } },
    dispose() { for (const w of wants) w.dispose(); wants.length = 0; },
  };
}
