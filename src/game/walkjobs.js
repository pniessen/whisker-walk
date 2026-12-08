// Place jobs, walk side (moved out of walk.js, which may only shrink). The jobs chunk (src/jobs/, lazy) is fetched beside the place's own when
// jobs are on (jobflag.js jobsOn) and this walk gets one (jobsApply). A failed fetch never stops the walk: it goes without a job.
import { JOB_PLACES, jobsAgreed, jobsApply, jobsOn, storyDone } from '../jobs/jobflag.js';
import { growOn } from '../grow.js';
import { recordJobDone } from '../jobs/jobsave.js';
import { needsTwoAgreed, needsTwoOn } from '../jobs/needstwoflag.js';
import { animateCat } from '../cat/animator.js';
import { aimHead } from '../cat/headaim.js';
import { buildCat } from '../cat/model.js';
import { buildCritter } from '../critters.js';
import { litMaterial } from '../render/materials.js';
import { phrase, addPhrases } from '../clanphrases.js';
import { activeCat } from '../customcats.js';
import { lessonFor } from './guidewalk.js';
import { campLayout } from '../world/camplayout.js';
import { goalRows } from '../goals.js';
import { escapeHtml } from '../escapehtml.js';

/** @typedef {import('../types/gameplay.js').SaveState} SaveState */
/** @typedef {typeof import('../jobs/index.js')} Jobs */
/** @typedef {Parameters<typeof jobsAgreed>[0]} Roster */
/** @typedef {{ jobThree: Parameters<Jobs['useJobTools']>[0]['THREE'], progression: import('../types/gameplay.js').Progression, pid: string, getPendingRoom: () => { roster?: Roster } | null | undefined, note: (kind: string, err: unknown) => void }} WalkJobsDeps */
/** @typedef {{ areaId: string, isDen: boolean, lesson?: unknown, roomSeed?: number, roster: Roster, state: SaveState, resume?: Resume }} PickArgs */
/** @typedef {ReturnType<Jobs['planJobs']>} Picked */
/** @typedef {{ job?: { id?: string } | null } | null | undefined} Resume */
/** @typedef {{ note: (kind: string, err: unknown) => void, [key: string]: unknown }} StartCtx */
/** @typedef {Parameters<typeof storyDone>[1]} JobSave */
/** @typedef {Parameters<Jobs['runQuietly']>[0] & { restoreErrand?: (o?: { midWalk: boolean }) => void }} AreaLife */
/** @typedef {Parameters<typeof import('../errands/index.js').createWalkErrands>[0]} ErrandSession */
/** @typedef {{ playerId?: string, job?: object | null }} RoomSession */
/** @typedef {{ started?: boolean, job?: { done?: boolean, premiseText?: string | null, extrasLabel?: string } | null, goals?: Parameters<typeof goalRows>[0] }} PauseSession */
/** @typedef {{ text: string, done?: boolean, target: number, progress: number }} GoalRow */
/** @param {WalkJobsDeps} deps */
export function createWalkJobs({ jobThree, progression, pid, getPendingRoom, note }) {
  let mod = /** @type {typeof import('../jobs/index.js') | null} */ (null), loading = /** @type {Promise<void> | null} */ (null);
  let twoRoom = false; // "needs two" (?needstwo=1): does every member of the room show the moments?
  const placed = new Set(); // areas whose recipes are in (each place is its own lazy chunk)
  // The errands (src/errands/, another lazy chunk): with the switch on, in every job place, story told or not.
  let errandsMod = /** @type {typeof import('../errands/index.js') | null} */ (null), errandsLoading = /** @type {Promise<void> | null} */ (null);
  const loadErrands = (/** @type {string} */ areaId) => (errandsMod || !jobsOn() || !JOB_PLACES.includes(areaId) ? null
    : (errandsLoading ??= import('../errands/index.js').then((m) => { errandsMod = m; }, (err) => { errandsLoading = null; note('area', err); })));
  const loadJob = (/** @type {string} */ areaId, /** @type {boolean} */ inRoom) => {
    if (!jobsOn() || (mod && placed.has(areaId))) return null;
    const lesson = lessonFor(progression.state, { areaId, room: inRoom, resume: null, hasCamp: !!campLayout(areaId) });
    if (!jobsApply({ areaId, isDen: areaId === 'den', lesson, roomCaps: inRoom && jobsAgreed(getPendingRoom()?.roster, pid, growOn(), areaId), storyDone: storyDone(areaId, /** @type {JobSave} */ (/** @type {unknown} */ (progression.state))), roomSeed: inRoom ? 0 : undefined })) return null;
    loading ??= import('../jobs/index.js').then((m) => { m.useJobTools(/** @type {Parameters<Jobs['useJobTools']>[0]} */ (/** @type {unknown} */ ({ THREE: jobThree, phrase, addPhrases, buildCat, animateCat, aimHead, buildCritter, litMaterial, recordJobDone }))); mod = m; }, (err) => { loading = null; note('area', err); });
    // the place's chunk only after the tools went in: a place file registers its words, endings and actors as it is imported
    return loading.then(() => (mod ? mod.loadPlace(areaId).then((/** @type {unknown} */ ok) => { if (ok) placed.add(areaId); return needsTwoOn() ? mod?.loadTwo() : undefined; }) : undefined));
  };
  return {
    get mod() { return mod; },
    // a promise while the job core, this area's place chunk and the errands are being fetched (the walk waits for them, at most 4 s), else null
    load(/** @type {string} */ areaId, /** @type {boolean} */ inRoom) {
      const errands = loadErrands(areaId), job = loadJob(areaId, inRoom);
      return errands && job ? Promise.all([errands, job]).then(() => {}) : errands ?? job;
    },
    // The walk's errands (session.errands, and its flag in session.race's place): none with the switch off, in the den or in an unfinished lesson.
    errands(/** @type {ErrandSession} */ session, /** @type {{ lesson?: { finished?: boolean } | null, areaId: string } & Record<string, unknown>} */ { lesson, ...o }) {
      if (!errandsMod || !jobsOn() || o.areaId === 'den' || (lesson && !lesson.finished)) return null;
      try { return errandsMod.createWalkErrands(session, /** @type {never} */ (o)); } catch (err) { note('area', err); return null; }
    },
    // load() for a walk that starts later (a gate walk's moment): a promise that is always fulfilled, after the chunks or `ms`, whichever first; null when nothing is to be fetched.
    loadWithin(/** @type {string} */ areaId, /** @type {boolean} */ inRoom, ms = 4000) {
      const p = this.load(areaId, inRoom);
      return p && Promise.race([p.catch(() => {}), new Promise((/** @type {(v?: unknown) => void} */ r) => setTimeout(r, ms))]);
    },
    // Which job this walk gets (a recipe or null), decided before the area's life (the Reef's errand stays quiet on a job walk). The lesson is the real one here.
    pick(/** @type {PickArgs} */ { areaId, isDen, lesson, roomSeed, roster, state, resume }) {
      twoRoom = needsTwoAgreed(roster, pid);
      return mod && jobsApply({ areaId, isDen, lesson, roomCaps: roomSeed !== undefined && jobsAgreed(roster, pid, growOn(), areaId), storyDone: storyDone(areaId, /** @type {JobSave} */ (/** @type {unknown} */ (state))), roomSeed })
        ? mod.planJobs(areaId, { roomSeed, visits: state.walks[areaId] ?? 0, last: state.jobs?.last?.[areaId], resumeId: resume?.job?.id, can: (/** @type {string} */ n) => (n === 'grow' ? growOn() : true) }) : null; // the recipes she may notice (a set), or one for ?jobdev=
    },
    // The walk's job (src/jobs/live.js): one per walk. A saved job the pick would not deal now (recipes changed, another day) is ignored: a fresh job.
    // Without one the Reef's errand of the day is back, as on any walk with no job.
    start(/** @type {Picked} */ pick, /** @type {StartCtx} */ ctx, /** @type {Resume} */ resume, /** @type {object} */ areaLife) {
      // job sets: a list is a set to notice (src/jobs/notice.js: the trouble waits in the world, noticing it plays the glimpse and starts it); one recipe (?jobdev=) starts at once
      const set = Array.isArray(pick);
      const recipe = set ? pick[0] : pick;
      ctx = { ...ctx, twoRoom: () => twoRoom };
      // run() quiets the world's borrowed props while the job lives (jobs/quiet.js)
      const run = (/** @type {{ id: string }} */ r, /** @type {{ id?: string } | null | undefined} */ saved) => /** @type {NonNullable<typeof mod>} */ (mod).runQuietly(/** @type {AreaLife} */ (areaLife), () => /** @type {import('../jobs/notice.js').LiveJob | null} */ (/** @type {unknown} */ (/** @type {NonNullable<typeof mod>} */ (mod).startJob({ ...ctx, recipe: r, saved: saved ?? (resume?.job && resume.job.id === r.id ? resume.job : null) }))), ctx.note);
      const job = set ? /** @type {NonNullable<typeof mod>} */ (mod).createJobSet(/** @type {Parameters<Jobs['createJobSet']>[0]} */ (/** @type {unknown} */ (ctx)), pick, run, resume?.job ?? null) : recipe ? run(recipe, null) : null;
      if (recipe && (!job || (job.done && !job.active))) /** @type {AreaLife} */ (areaLife).restoreErrand?.(); // no job, or one already finished before the walk was put down (a bare stand-in): the errand is back
      else if (job) {
        // A job disposed without being done (a crash noted in live.js, roomCheck, a walk left early) gives the errand back once: the farm's barn cat, the market's keeper, the missions.
        const end = job.dispose.bind(job);
        let given = false;
        job.dispose = () => { const was = job.done; end(); if (!was && !given) { given = true; /** @type {AreaLife} */ (areaLife).restoreErrand?.({ midWalk: true }); } };
      }
      return job;
    },
    // The welcome card's one job line (or null): a job THIS walk offers, by her cat's name (jobs/jobset.js cardFor).
    cardJob(/** @type {string} */ areaId, /** @type {SaveState} */ state, /** @type {number | undefined} */ roomSeed, /** @type {unknown} */ session) {
      return mod && jobsOn() ? mod.cardFor(areaId, /** @type {Parameters<Jobs['cardFor']>[1]} */ (/** @type {unknown} */ (state)), roomSeed, /** @type {Parameters<Jobs['cardFor']>[3]} */ (session), activeCat(state).name) : null;
    },
    // A room member without the capability (an older build joining mid-walk) ends the job: it never shows for one child only.
    roomCheck(/** @type {RoomSession} */ session, /** @type {string} */ areaId, /** @type {Roster} */ roster) { twoRoom = needsTwoAgreed(roster, /** @type {string} */ (session.playerId)); if (session.job && !jobsAgreed(roster, /** @type {string} */ (session.playerId), growOn(), areaId)) { /** @type {{ dispose(): void }} */ (session.job).dispose(); session.job = null; } },
  };
}

// The pause card on a job walk: the premise, and the normal goals as "today's extras" until the job is done.
export const jobPauseProps = (/** @type {PauseSession} */ s) => ({ extras: s.job && !s.job.done ? goalRows(s.goals) : null, premise: s.job ? s.job.premiseText : null, extrasLabel: s.job?.extrasLabel ?? '' });
const progressText = (/** @type {GoalRow} */ g) => (g.target > 1 ? ' — ' + Math.min(g.progress, g.target) + '/' + g.target : '');
/** @param {{ mode?: string, premise?: string | null, extras?: GoalRow[] | null, extrasLabel?: string }} props */
export function jobPauseHtml({ mode, premise, extras, extrasLabel }) {
  return `${premise && (mode === 'ready' || mode === 'back') ? `<p class="pause-premise">${escapeHtml(premise)}</p>` : ''}${extras ? `
    <div class="pause-extras"><p class="pause-extras-head">${escapeHtml(extrasLabel)}</p>${extras.map((g) => `<div class="goal${g.done ? ' done' : ''}">${g.done ? '✓' : '○'} ${escapeHtml(g.text)}${escapeHtml(progressText(g))}</div>`).join('')}</div>` : ''}`;
}
