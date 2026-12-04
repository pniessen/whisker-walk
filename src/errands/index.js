// THE ERRANDS (job sets B3; spec sections 4, 13, 14). A lazy chunk, fetched with a walk only when the jobs switch is on (game/walkjobs.js):
// start-up never imports it. Each place has start spots in the world (spots.js); she picks one by walking to it. Errands are hers alone in a room,
// are never saved, cannot be failed, and are never held back by a story. A new errand is not started while a place job runs (as the daily race
// never was); one already under way carries on, unless it must give way: the carried thing goes back when something else goes into her mouth, and
// a race is put down when a job's step hides its hoops.
//
// Built: race (race.js, it takes session.race's place), lend a paw (lendpaw.js). Not yet: hop, stalk, sniff out, brave it.
import { ERRAND_SPOTS, errandsFor } from './spots.js';
import { createRaceErrand } from './race.js';
import { createLendErrand } from './lendpaw.js';
import { ERRAND_REPEAT, AWARDS } from '../discoveries.js';

export { ERRAND_SPOTS, errandsFor };
export { errandKey } from './pay.js';

/** What the nth errand of one kind in a walk pays (0: the first). */
export const errandPay = (/** @type {number} */ walkCount) => (walkCount > 0 ? ERRAND_REPEAT : AWARDS.errand);

/** One errand of a kind for a place, or null when it does not fit there or is not built yet. ctx: that errand's own (race.js, lendpaw.js). */
export function createErrand(/** @type {import('./spots.js').ErrandKind} */ kind, /** @type {{ place: string } & Record<string, unknown>} */ ctx) {
  const spot = errandsFor(ctx.place).includes(kind) ? ERRAND_SPOTS[ctx.place][kind] : null;
  if (!spot) return null;
  const all = /** @type {never} */ ({ ...ctx, spot });
  if (kind === 'lend') return createLendErrand(all);
  if (kind === 'race') {
    const c = /** @type {{ course?: readonly { x: number, z: number }[] }} */ (ctx);
    const course = spot.course ?? c.course;
    return course && course.length >= 5 ? createRaceErrand(/** @type {never} */ ({ ...ctx, spot, course })) : null;
  }
  return null;
}

/** @typedef {import('../types/session.js').WalkSession} WalkSession */
/** @typedef {Pick<WalkSession, 'race'|'raceRingShown'|'quest'|'carry'|'toy'|'cat'|'critters'|'scent'|'fx'|'job'|'glimpseHold'>} ErrandSession */
/** @typedef {{ scene: import('three').Scene, areaId: string, ground: import('./race.js').Ground, seed: number, log: import('./pay.js').PayLog, hud: { setObjective: (t: string | null) => void }, audio?: unknown, reducedMotion?: boolean, dusk?: boolean }} ErrandWalk */

/**
 * A walk's errands. Puts the Race errand in session.race's place (taking the daily race down: its course is the errand's) and makes Lend a paw.
 * -> { update(dt, cat), dispose() }; the race is run and freed as session.race, by whoever ran it before.
 */
export function createWalkErrands(
  /** @type {ErrandSession} */ session,
  /** @type {ErrandWalk} */ o,
) {
  const { areaId: place, scene, ground } = o;
  const blocked = () => !!session.job?.active;
  const daily = /** @type {WalkSession['race'] & { rings?: readonly { x: number, z: number }[], kind?: string }} */ (session.race);
  const race = /** @type {ReturnType<typeof createRaceErrand> | null} */ (createErrand('race', {
    place, scene, ground, blocked, dusk: !!o.dusk,
    course: daily?.rings?.length ? daily.rings : undefined, // today's course for this place (or the Gorge's climb)
    kind: daily?.kind === 'climb' ? 'climb' : 'daily',
    held: () => !!session.glimpseHold,
    onAbandon: () => {
      if (session.raceRingShown !== null && session.raceRingShown !== undefined && session.quest?.state !== 'active') o.hud.setObjective(null);
      session.raceRingShown = null;
    },
  }));
  if (race) {
    daily?.dispose?.();
    session.race = race;
  }
  const lend = /** @type {ReturnType<typeof createLendErrand> | null} */ (createErrand('lend', {
    place, scene, ground, blocked, seed: o.seed >>> 0, log: o.log, audio: o.audio, reducedMotion: o.reducedMotion,
    cat: session.cat, critters: session.critters, scent: () => session.scent, fx: () => session.fx,
    mouthFull: () => !!(session.carry?.mouth?.held || session.toy?.held),
  }));
  return {
    race,
    lend,
    update(/** @type {number} */ dt) { lend?.update(dt); },
    dispose() { lend?.dispose(); },
  };
}
