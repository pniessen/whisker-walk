// Place jobs, walk side (moved out of walk.js, which may only shrink). The jobs chunk (src/jobs/, lazy) is fetched beside the place's own when
// ?jobs=1 and this walk gets a job (jobsApply). A failed fetch never stops the walk: it goes without a job.
import { jobsAgreed, jobsApply, jobsOn, storyDone } from '../jobs/jobflag.js';
import { growOn } from '../grow.js';
import { recordJobDone } from '../jobs/jobsave.js';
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

export function createWalkJobs({ jobThree, progression, pid, getPendingRoom, note }) {
  let mod = /** @type {typeof import('../jobs/index.js') | null} */ (null), loading = /** @type {Promise<void> | null} */ (null);
  const placed = new Set(); // areas whose recipes are in (each place is its own lazy chunk)
  return {
    get mod() { return mod; },
    // a promise while the core and this area's place chunk are being fetched (the walk waits for them, at most 4 s), else null
    load(areaId, inRoom) {
      if (!jobsOn() || (mod && placed.has(areaId))) return null;
      const lesson = lessonFor(progression.state, { areaId, room: inRoom, resume: null, hasCamp: !!campLayout(areaId) });
      if (!jobsApply({ areaId, isDen: areaId === 'den', lesson, roomCaps: inRoom && jobsAgreed(getPendingRoom()?.roster, pid, growOn(), areaId), storyDone: storyDone(areaId, progression.state), roomSeed: inRoom ? 0 : undefined })) return null;
      loading ??= import('../jobs/index.js').then((m) => { m.useJobTools({ THREE: jobThree, phrase, addPhrases, buildCat, animateCat, aimHead, buildCritter, litMaterial, recordJobDone }); mod = m; }, (err) => { loading = null; note('area', err); });
      // the place's chunk only after the tools went in: a place file registers its words, endings and actors as it is imported
      return loading.then(() => (mod ? mod.loadPlace(areaId).then((ok) => { if (ok) placed.add(areaId); }) : undefined));
    },
    // load() for a walk that starts later (a gate walk's moment): a promise that is always fulfilled, after the chunks or `ms`, whichever first; null when nothing is to be fetched.
    loadWithin(areaId, inRoom, ms = 4000) {
      const p = this.load(areaId, inRoom);
      return p && Promise.race([p.catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
    },
    // Which job this walk gets (a recipe or null), decided before the area's life (the Reef's errand stays quiet on a job walk). The lesson is the real one here.
    pick({ areaId, isDen, lesson, roomSeed, roster, state, resume }) {
      return mod && jobsApply({ areaId, isDen, lesson, roomCaps: roomSeed !== undefined && jobsAgreed(roster, pid, growOn(), areaId), storyDone: storyDone(areaId, state), roomSeed })
        ? mod.planJobs(areaId, { roomSeed, visits: state.walks[areaId] ?? 0, last: state.jobs?.last?.[areaId], resumeId: resume?.job?.id, can: (n) => (n === 'grow' ? growOn() : true) }) : null; // the recipes she may notice (a set), or one for ?jobdev=
    },
    // The walk's job (src/jobs/live.js): one per walk. A saved job the pick would not deal now (recipes changed, another day) is ignored: a fresh job.
    // Without one the Reef's errand of the day is back, as on any walk with no job.
    start(pick, ctx, resume, areaLife) {
      // job sets: a list is a set to notice (src/jobs/notice.js: the trouble waits in the world, noticing it plays the glimpse and starts it); one recipe (?jobdev=) starts at once
      const set = Array.isArray(pick);
      const recipe = set ? pick[0] : pick;
      // The world sits out the props a job borrows ONLY while that job runs (areaLife.jobQuiet): from just before it is built until it is disposed (finished and its box gone, left, crashed or roomCheck).
      const quiet = (/** @type {boolean} */ on) => { try { areaLife.jobQuiet?.(on); } catch (err) { ctx.note?.('job', err); } };
      const run = (/** @type {{ id: string }} */ r, /** @type {{ id?: string } | null | undefined} */ saved) => {
        quiet(true);
        const live = /** @type {import('../jobs/notice.js').LiveJob | null} */ (/** @type {unknown} */ (/** @type {NonNullable<typeof mod>} */ (mod).startJob({ ...ctx, recipe: r, saved: saved ?? (resume?.job && resume.job.id === r.id ? resume.job : null) })));
        if (!live || (live.done && !live.active)) quiet(false); // no job, or one already finished before the walk was put down (a bare stand-in)
        else {
          const end = live.dispose.bind(live);
          live.dispose = () => { try { end(); } finally { quiet(false); } };
        }
        return live;
      };
      const job = set ? /** @type {NonNullable<typeof mod>} */ (mod).createJobSet(ctx, pick, run, resume?.job ?? null) : recipe ? run(recipe, null) : null;
      if (recipe && (!job || (job.done && !job.active))) areaLife.restoreErrand?.(); // no job, or one already finished before the walk was put down (a bare stand-in): the errand is back
      else if (job) {
        // A job disposed without being done (a crash noted in live.js, roomCheck, a walk left early) gives the errand back once: the farm's barn cat, the market's keeper, the missions.
        const end = job.dispose.bind(job);
        let given = false;
        job.dispose = () => { const was = job.done; end(); if (!was && !given) { given = true; areaLife.restoreErrand?.({ midWalk: true }); } };
      }
      return job;
    },
    // The welcome card's one job line (or null): a job THIS walk offers, by her cat's name (jobs/jobset.js cardLine). Null while a chapter waits, on a walk with no job set (an
    // older build in the room, the guided lesson) and while a job is already running. In a room only the room's pick; alone also the world's own jobs and today's errand.
    cardJob(areaId, state, roomSeed, session) {
      if (!mod || !jobsOn() || !session?.job || session.job.active) return null;
      const offered = offeredJobs(areaId, session, roomSeed !== undefined);
      const a = activeCat(state);
      const line = mod.cardLine(areaId, state, { name: a.name || 'Your cat', seed: roomSeed ?? state.walks[areaId] ?? 0, catStats: null, last: state.jobs?.last?.[areaId], ctx: { can: (row) => offered.has(row.id) } });
      return line.kind === 'job' ? { stat: line.key, job: line.params.job, name: line.params.name } : null;
    },
    // A room member without the capability (an older build joining mid-walk) ends the job: it never shows for one child only.
    roomCheck(session, areaId, roster) { if (session.job && !jobsAgreed(roster, session.playerId, growOn(), areaId)) { session.job.dispose(); session.job = null; } },
  };
}

/**
 * The ids (jobs/jobset.js rows) a walk offers right now: the troubles laid in the world and, alone, the world's own jobs and today's errand. The farm's four are the walk's
 * own (session.farm, none while area.jobFlags.quiet); the Moon's postcard of the day is read off its life's job (its chunk is at its size ceiling); every other world answers
 * areaLife.jobOffers() with its short ids.
 */
/** @typedef {{ job?: { troubles?: string[] } | null, farm?: { jobs?: { state?: Record<string, string> } | null } | null, areaData?: { jobFlags?: { quiet?: boolean } } | null, areaLife?: { jobOffers?: () => string[], job?: { state?: { kind: string, eligible?: boolean, done?: boolean } } } | null }} OfferSession */
export function offeredJobs(/** @type {string} */ areaId, /** @type {OfferSession | null | undefined} */ session, inRoom = false) {
  const ids = new Set(/** @type {string[]} */ (session?.job?.troubles ?? []));
  if (inRoom) return ids;
  const farm = session?.farm?.jobs?.state;
  const card = session?.areaLife?.job?.state;
  const own = farm ? (session.areaData?.jobFlags?.quiet ? [] : Object.keys(farm).filter((k) => farm[k] === 'offer')) : session?.areaLife?.jobOffers?.() ?? (card?.eligible && !card.done ? [card.kind] : []);
  for (const short of own) ids.add(`${areaId}-${short}`);
  return ids;
}

// The pause card on a job walk: the premise, and the normal goals as "today's extras" until the job is done.
export const jobPauseProps = (s) => ({ extras: s.job && !s.job.done ? goalRows(s.goals) : null, premise: s.job ? s.job.premiseText : null, extrasLabel: s.job?.extrasLabel ?? '' });
const progressText = (g) => (g.target > 1 ? ' — ' + Math.min(g.progress, g.target) + '/' + g.target : '');
export function jobPauseHtml({ mode, premise, extras, extrasLabel }) {
  return `${premise && (mode === 'ready' || mode === 'back') ? `<p class="pause-premise">${escapeHtml(premise)}</p>` : ''}${extras ? `
    <div class="pause-extras"><p class="pause-extras-head">${escapeHtml(extrasLabel)}</p>${extras.map((g) => `<div class="goal${g.done ? ' done' : ''}">${g.done ? '✓' : '○'} ${escapeHtml(g.text)}${escapeHtml(progressText(g))}</div>`).join('')}</div>` : ''}`;
}
