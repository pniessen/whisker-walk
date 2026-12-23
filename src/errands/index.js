// THE ERRANDS (job sets B3; spec sections 4, 13, 14). A lazy chunk, fetched with a walk only when the jobs switch is on (game/walkjobs.js):
// start-up never imports it. Each place has start spots in the world (spots.js); she picks one by walking to it. Errands are hers alone in a room,
// are never saved, cannot be failed, and are never held back by a story. A new errand is not started while a place job runs (as the daily race
// never was); one already under way carries on, unless it must give way: the carried thing goes back when something else goes into her mouth, and
// a race or a hop course is put down when a job's step hides the hoops. Race and hop course never run together (two sets of hoops).
//
// All six: race (race.js, it takes session.race's place), lend a paw (lendpaw.js), hop course (hop.js), sniff out (sniff.js), stalk (stalk.js),
// brave it (brave.js). What errandsFor() lists for a place is what createWalkErrands() makes there.
import { ERRAND_SPOTS, errandsFor } from './spots.js';
import { createRaceErrand } from './race.js';
import { createLendErrand } from './lendpaw.js';
import { createHopErrand } from './hop.js';
import { createSniffErrand } from './sniff.js';
import { createStalkErrand } from './stalk.js';
import { createBraveErrand } from './brave.js';
import { nearAny } from '../game/stepnear.js';
import { createCueErrands } from './cueerrands.js';
import { cuesOn } from '../cues.js';
import { note } from '../diagnostics.js';
import { ERRAND_REPEAT, AWARDS } from '../discoveries.js';
import { phrase } from '../clanphrases.js';
import { answer } from '../answers/index.js';
import { startLine, startRow } from './startline.js';
import { storyOpen } from '../goals.js'; import { Group } from 'three'; import { errandsLater } from '../storyfirst.js';

export { ERRAND_SPOTS, errandsFor };
import { errandKey } from './pay.js';
export { errandKey };

const rowText = (/** @type {string} */ kind) => ({ race: phrase('errand.row.race'), lend: phrase('errand.row.lend'), hop: phrase('errand.row.hop'), sniff: phrase('errand.row.sniff'), stalk: phrase('errand.row.stalk'), brave: phrase('errand.row.brave') })[kind] ?? '';

/** What the nth errand of one kind in a walk pays (0: the first). */
export const errandPay = (/** @type {number} */ walkCount) => (walkCount > 0 ? ERRAND_REPEAT : AWARDS.errand);

const MAKERS = Object.freeze({ lend: createLendErrand, hop: createHopErrand, sniff: createSniffErrand, stalk: createStalkErrand, brave: createBraveErrand });

/** One errand of a kind for a place, or null when it does not fit there. ctx: that errand's own (the head of its file). */
export function createErrand(/** @type {import('./spots.js').ErrandKind} */ kind, /** @type {{ place: string } & Record<string, unknown>} */ ctx) {
  const only = /** @type {{ __ptOnly?: string }} */ (globalThis).__ptOnly; // (the play-test harness watches one errand at a time)
  const spot = errandsFor(ctx.place).includes(kind) && (!only || only === `errand-${ctx.place}-${kind}`) ? ERRAND_SPOTS[ctx.place][kind] : null;
  if (!spot) return null;
  const all = /** @type {never} */ ({ ...ctx, spot });
  if (kind !== 'race') return MAKERS[kind](all);
  {
    const c = /** @type {{ course?: readonly { x: number, z: number }[] }} */ (ctx);
    const course = spot.course ?? c.course;
    return course && course.length >= 5 ? createRaceErrand(/** @type {never} */ ({ ...ctx, spot, course })) : null;
  }
}

/** @typedef {import('../types/session.js').WalkSession} WalkSession */
/** @typedef {Pick<WalkSession, 'race'|'raceRingShown'|'quest'|'carry'|'toy'|'cat'|'critters'|'scent'|'fx'|'job'|'glimpseHold'|'areaData'|'pounceTime'|'notice'>} ErrandSession */
/** @typedef {{ id: string, text: string, type: string, target: number, progress: number, done: boolean }} ListRow */
/** @typedef {{ scene: import('three').Scene, areaId: string, rows?: ListRow[], onRows?: () => void, ground: import('./race.js').Ground, seed: number, log: import('./pay.js').PayLog, hud: { setObjective: (t: string | null) => void }, player?: { stalking?: boolean } | null, audio?: unknown, reducedMotion?: boolean, dusk?: boolean }} ErrandWalk */

/**
 * A walk's errands. Puts the Race errand in session.race's place (taking the daily race down: its course is the errand's) and makes the others the place
 * has. -> { race, lend, hop, sniff, stalk, brave (each or null), update(dt, t), dispose() }; the race is run and freed as session.race, by whoever ran it before.
 */
export function createWalkErrands(
  /** @type {ErrandSession} */ session,
  /** @type {ErrandWalk} */ o,
) {
  const { areaId: place, ground } = o, scene = o.scene, marks = /** @type {import('three').Scene} */ (/** @type {unknown} */ (new Group())); marks.name = 'errand-marks'; scene.add(marks); // (the errands' own marks in one layer: hidden while the story comes first, src/storyfirst.js)
  const blocked = () => !!(session.job?.active || /** @type {{ busyOwn?: boolean } | null | undefined} */ (session.job)?.busyOwn); // a place job, of either sort
  const daily = /** @type {WalkSession['race'] & { rings?: readonly { x: number, z: number }[], kind?: string }} */ (session.race);
  let hop = /** @type {ReturnType<typeof createHopErrand> | null} */ (null);
  const race = /** @type {ReturnType<typeof createRaceErrand> | null} */ (createErrand('race', {
    place, scene: marks, ground, blocked: () => blocked() || hop?.state === 'running', dusk: !!o.dusk, audio: o.audio, fx: () => session.fx, reducedMotion: o.reducedMotion,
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
  const shared = {
    place, scene: marks, ground, blocked, seed: o.seed >>> 0, log: o.log, audio: o.audio, reducedMotion: o.reducedMotion,
    cat: session.cat, fx: () => session.fx, area: session.areaData, breed: session.cat?.userData?.breed,
  };
  const lend = /** @type {ReturnType<typeof createLendErrand> | null} */ (createErrand('lend', {
    ...shared, critters: session.critters, scent: () => session.scent,
    mouthFull: () => !!(session.carry?.mouth?.held || session.toy?.held),
  }));
  hop = /** @type {ReturnType<typeof createHopErrand> | null} */ (createErrand('hop', {
    ...shared, blocked: () => blocked() || race?.state === 'running',
    hidden: () => race?.group.visible === false,
  }));
  const sniff = /** @type {ReturnType<typeof createSniffErrand> | null} */ (createErrand('sniff', shared));
  const preyLook = { x: 0, y: 0, z: 0 }, preyNotice = { at: preyLook, until: Infinity, kind: 'look' };
  const stalk = /** @type {ReturnType<typeof createStalkErrand> | null} */ (createErrand('stalk', {
    ...shared, player: () => o.player, pounce: () => session.pounceTime || 0,
    look: (/** @type {{ x: number, y: number, z: number } | null} */ at) => { if (at && !(session.notice && session.notice !== preyNotice)) { Object.assign(preyLook, at); session.notice = preyNotice; } else if (!at && session.notice === preyNotice) session.notice = null; }, // her head and ears follow the prey she creeps up on (cat/headaim.js aimNotice, cat/earaim.js); a job's own cue is never taken over
  }));
  const brave = /** @type {ReturnType<typeof createBraveErrand> | null} */ (createErrand('brave', shared));
  const others = [lend, hop, sniff, stalk, brave];
  // Every press answers: a start that works is an 'accept' at her (a ring, the trill, a line); one that cannot start is 'notyet' with its own words.
  const answered = (/** @type {{ line: string, run?: () => string | null } | null} */ p) => {
    if (!p?.run) return p;
    const run = p.run;
    return {
      ...p,
      run: () => {
        const why = run();
        answer(why ? 'notyet' : 'accept', { x: session.cat.position.x, z: session.cat.position.z }, { fx: session.fx, audio: o.audio, scene, ground, reduced: !!o.reducedMotion, line: why || null, lineId: why ? null : 'answer.accept.errand' });
        return why;
      },
    };
  };
  // Today's errands, the one list: an errand she starts gets a row (after the daily tallies), ticked when it is done; one she walks off from loses it.
  // A kind that runs again keeps its one row. The row is data on the session (o.rows); onRows() has the HUD draw it.
  const kinds = /** @type {const} */ ({ race, lend, hop, sniff, stalk, brave });
  const rows = o.rows;
  const rowKeys = /** @type {(keyof typeof kinds)[]} */ (Object.keys(kinds)).map((kind) => /** @type {const} */ ([kind, errandKey(kind)])); // built once: syncRows runs every frame
  function syncRows() {
    if (!rows) return;
    let changed = false;
    for (let k = 0; k < rowKeys.length; k++) { // plain loops: no garbage in a frame that changes nothing
      const kind = rowKeys[k][0], key = rowKeys[k][1];
      const state = kinds[kind]?.state;
      let at = rows.length - 1;
      while (at >= 0 && rows[at].id !== key) at--;
      if (at < 0 && (state === 'running' || state === 'done')) {
        rows.push({ id: key, text: rowText(kind), type: 'errand', target: 1, progress: state === 'done' ? 1 : 0, done: state === 'done' });
        changed = true;
      } else if (at >= 0 && state === 'done' && !rows[at].done) {
        Object.assign(rows[at], { progress: 1, done: true });
        changed = true;
      } else if (at >= 0 && state === 'idle' && !rows[at].done) {
        rows.splice(at, 1); // walked off: nothing lost, no row
        changed = true;
      }
    }
    if (changed) o.onRows?.();
  }
  // Where a start is, said in words (startline.js): a kind waits when it is idle, nothing blocks it and it is not done on this walk.
  const waiting = (/** @type {string} */ kind) => { const e = kinds[/** @type {keyof typeof kinds} */ (kind)]; return !!e && e.state === 'idle' && !blocked() && o.log.count(errandKey(kind)) === 0; };
  const spotOf = (/** @type {string} */ kind, /** @type {{ x: number, z: number, look: string }} */ spot) => (kind === 'lend' && lend ? lend.startSpot() : spot);
  const nameLine = (/** @type {{ x: number, z: number }} */ at) => {
    const line = startLine(place, at, waiting, spotOf);
    return line ? { line, note: true, again: () => answer('notyet', { x: session.cat.position.x, z: session.cat.position.z }, { fx: session.fx, audio: o.audio, scene, ground, reduced: !!o.reducedMotion, line: null }) } : null;
  };
  let rowIn = 0, heldBack = false;
  function syncStartRow(/** @type {number} */ dt) {
    if (!rows || (rowIn -= dt) > 0) return;
    rowIn = 0.5;
    const open = storyOpen(session); if (open !== heldBack) { heldBack = open; o.onRows?.(); } // (a story step opening or closing: the rows are drawn again, goals.js goalRows)
    const running = rowKeys.some(([kind]) => kinds[kind]?.state === 'running');
    const want = running ? null : startRow(place, session.cat.position, waiting, spotOf);
    const had = /** @type {{ start?: ListRow & { x?: number, z?: number } | null }} */ (rows).start ?? null;
    if (!want) { if (had) { /** @type {{ start?: ListRow | null }} */ (rows).start = null; o.onRows?.(); } } // (kept beside the started rows, never among them: goals.js goalRows adds it last)
    else if (!had || had.text !== want.text) { /** @type {{ start?: ListRow | null }} */ (rows).start = { ...want, type: 'errand', target: 1, progress: 0, done: false }; o.onRows?.(); }
    else { had.x = want.x; had.z = want.z; } // (a neighbour strolls: the map follows)
  }
  // ?cues=1: the one look for all six (cueerrands.js)
  let cue = cuesOn() ? createCueErrands(/** @type {never} */ (session), kinds, { scene: marks, ground, log: o.log, reducedMotion: o.reducedMotion }) : null;
  return {
    cue, marks,
    race,
    lend,
    hop,
    sniff,
    stalk,
    brave,
    // what the button says by a start she is by (game/starpress.js), or null: { line, run } E takes it; { line, note, again } it cannot be taken now (and says why). A start that runs is answered by answered() (accept), as every press is.
    offer: (/** @type {unknown} */ _at = session.cat.position) => errandsLater(session) ? null : answered(lend?.offer() ?? stalk?.offer() ?? nameLine(/** @type {{ x: number, z: number }} */ (_at))),
    // an errand under way and what it is about in reach (game/stepnear.js); a race or a hop course is all one step, but E does nothing in them (button)
    near(/** @type {{ x: number, z: number }} */ at, button = false) {
      const on = (/** @type {{ state?: string } | null} */ e) => e?.state === 'running';
      const spots = ERRAND_SPOTS[place];
      return (!button && (on(race) || on(hop))) || (on(lend) && nearAny(at, [lend?.point()])) || (on(sniff) && nearAny(at, [sniff?.target()]))
        || (on(stalk) && nearAny(at, [spots.stalk?.to ?? spots.stalk])) || (on(brave) && nearAny(at, [brave?.goal.position]));
    },
    // a cue mark that throws is noted once and its marks taken down: the errands and the rows carry on without it
    update(/** @type {number} */ dt, /** @type {number | undefined} */ t = undefined) { for (const e of others) e?.update(dt); if (cue) { try { cue.update(dt, t); } catch (err) { note('errand', err); try { cue.dispose(); } catch { /* dropped anyway */ } cue = null; } } syncRows(); syncStartRow(dt); },
    dispose() { cue?.dispose(); for (const e of others) e?.dispose(); scene.remove(marks); },
  };
}
