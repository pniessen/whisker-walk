// =============================================================================
// THE REEF'S WALK, WITH ITS STORY (milestone R2). world/reeflife.js is the place's drawing and its soft line (it never touches the save or what she owns:
// a source scan says so); this wraps it and puts Marlo and chapter one on top (world/reefmarlo.js, the rules in src/reefmission.js). The two things the
// story needs from the rest of the place are handed over here and nowhere else:
//   * the float height (the player's), because the shell on the coral ledge is reached only by floating: it goes to Marlo's pick-up rule as a number;
// A step is saved by Marlo's life through the walk's progression, once, when it happens; nothing here is saved by the frame.
// PLACE JOBS (src/jobs/places/reef.js): on a walk that has a job (ctx.jobActive) there is no errand of the day (a job replaces it; the written guide then has nothing
// to say about one), and this life puts `scene.userData.reefJob` up: the few hooks the job reaches the Reef's own creatures through (the jobs chunk imports nothing from here).
//   octo[i].hide   reefsealslive.js: a number 0..1 overrides octopus i's own shyness (null: its own)
//   diver          reefdiverslive.js: { x, z, level } holds the first diver there (null: its own loop)
//   lanterns[i]    reefhouse.js: 0..1 overrides lantern coral i's lit or dark (null: the story's own)
//   parade(rate)   starts the parade now, played `rate` times faster (the job's finish); paradeOn() says whether it is running
//   viewYaw        the walk's own { get, set } of the player's view heading (or null): the job turns the first view toward its first cue (the arch ahead hides it otherwise)
// With no job the hooks do not exist and every line below is today's.
// =============================================================================

import { createReefLife } from './reeflife.js';
import { createMarlo } from './reefmarlo.js';
import { createHousewarming } from './reefhouse.js';
import { createErrandLive } from './reeferrandlive.js';

// createReefStoryLife(ctx) -> the place's life, plus { marlo, promptAt, interact, credit }; ctx is walk.js's life context.
export function createReefStoryLife(ctx) {
  const life = createReefLife(ctx);
  let seabed = /** @type {{ dispose(): void } | null} */ (null), gone = false; // the painted seabed (the nature kit's ground): its own lazy chunk, fetched after arrival like riverwild.js in the river, so the stage stays small
  import('./reefgroundkit.js').then((m) => { if (!gone) seabed = m.paintReefGround(ctx); }).catch(() => {});
  const { audio, player, progression, scene, reducedMotion = false, log = null, tier = null } = ctx;
  let house = /** @type {ReturnType<typeof createHousewarming>} */ (/** @type {unknown} */ (null)); // chapters 2 and 3's lanterns and parade (milestone R5), made just after Marlo (he needs them to start it, they need him to apply a step)
  const marlo = createMarlo({
    scene, reducedMotion, progression, audio,
    onParade: () => house?.start({ own: true }),
    paradeOn: () => !!house?.paradeOn(),
  });
  const hooks = ctx.jobActive ? { octo: [{ hide: null }, { hide: null }], diver: null, lanterns: [null, null, null], parade: (rate) => !!house?.start({ own: false, rate }), paradeOn: () => !!house?.paradeOn(), viewYaw: ctx.viewYaw ?? null } : null;
  if (hooks) scene.userData.reefJob = hooks;
  house = createHousewarming({ scene, marlo, progression, log, audio, tier, reducedMotion, send: ctx.sendEvent, jobHooks: hooks });
  // a job walk has no errand (the stand-in answers every question the life and the written guide ask with "nothing waits", and `quiet` keeps the written guide silent)
  const realErrand = () => createErrandLive({ scene, reducedMotion, progression, log, audio, roomSeed: ctx.roomSeed, visits: ctx.visits, marlo, lift: () => player?.floatY ?? 0, jobSet: ctx.jobSet }); // R7: Marlo's errand of the day
  /** @type {ReturnType<typeof realErrand> | { quiet?: boolean, state: object, props: unknown[], plan?: object, promptAt: (c?: unknown) => unknown, interact: () => unknown, update: (...a: unknown[]) => void, dispose: () => void }} */
  let errand;
  let restoreErrand = /** @type {((opt: { midWalk?: boolean }) => void) | null} */ (null);
  if (ctx.jobActive && ctx.jobSet) errand = realErrand(); // a job set walk: the errand waits its turn (jobgate.js); jobQuiet below keeps the written guide silent while a job runs
  else if (ctx.jobActive) {
    // The job did not start after all (the walk says so through restoreErrand(), once): the walk gets its errand like any other, built then.
    /** @type {{ quiet?: boolean, state: object, plan?: object, props?: unknown[], promptAt: (c?: unknown) => unknown, interact: () => unknown, update: (...a: unknown[]) => void, dispose: () => void }} */
    let impl = { quiet: true, state: { eligible: false, done: true }, promptAt: () => null, interact: () => null, update() {}, dispose() {} };
    errand = {
      get quiet() { return impl.quiet; }, get state() { return impl.state; }, get props() { return impl.props ?? []; }, get plan() { return impl.plan; },
      promptAt: (c) => impl.promptAt(c), interact: () => impl.interact(), update: (...a) => impl.update(...a), dispose: () => impl.dispose(),
    };
    restoreErrand = (/** @type {{ midWalk?: boolean }} */ opt) => { if (!opt?.midWalk && impl.quiet) impl = /** @type {typeof impl} */ (/** @type {unknown} */ (realErrand())); }; // a job that ended mid-walk keeps the Reef quiet (its hooks are in the scene)
  } else errand = realErrand();
  let weak = false;
  let used = /** @type {{ interact: () => unknown }} */ (marlo); // whose prompt the action button is on now
  return {
    ...life,
    marlo,
    house,
    errand,
    jobOffers: () => { const st = /** @type {{ kind?: string, eligible?: boolean, done?: boolean }} */ (errand.state); return st.eligible && !st.done ? [st.kind] : []; }, // today's errand while it can still be done (the welcome card, game/walkjobs.js)
    jobQuiet(/** @type {boolean} */ on) { if (!restoreErrand) /** @type {{ quiet?: boolean }} */ (errand).quiet = !!on; }, // (a dealt walk's stand-in says it for itself)
    ...(restoreErrand ? { restoreErrand } : {}), // only on a job walk: the job did not start, so the errand is back
    // the action button's offers (Marlo's hello, a shell to take or to give) and a step done by anyone in the room
    promptAt(catPos) {
      const line = marlo.promptAt(catPos, player?.floatY ?? 0);
      const job = errand.promptAt(catPos); // the errand's hand-in wins over Marlo's housewarming replay when both are in reach
      used = job ? errand : marlo;
      weak = !job && !!line && marlo.replay;
      return job ?? line;
    },
    get weak() { return weak; }, // the line just offered is only Marlo's replay: the Reef's arbiter and the walk let anything at her paws (a dig, a door) beat it
    interact: () => used.interact(),
    // a parade begun by anyone in the room starts ours (the shared T0); every other step is Marlo's, credited in order
    credit: (ev) => (ev?.kind === 'parade' && Number.isFinite(ev.elapsed) ? house.credit(ev) : marlo.credit(ev)),
    update(dt, t, catPos, camera, session) {
      life.update(dt, t, catPos, camera);
      marlo.update(dt, t, catPos, camera, session, player?.floatY ?? 0);
      house.update(dt, t, catPos);
      errand.update(dt, t, catPos, camera, session);
    },
    dispose() {
      errand.dispose();
      house.dispose();
      marlo.dispose();
      life.dispose();
      gone = true; seabed?.dispose();
      if (hooks && scene.userData.reefJob === hooks) delete scene.userData.reefJob;
    },
  };
}
