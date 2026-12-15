// The clan fight in the walk (Clan Life Part 2): joins the pure fight
// (fight.js) to the intruder (intruders.js) and the screen (ui/fightui.js).
//
// WHY THERE IS NO PROGRESSION HERE. Losing a fight must change nothing: no
// points, cats, unlocks, marks, walks, taming, grudges or feats. The surest
// way to keep that true is that this controller is never handed progression
// (the save) at all and imports nothing that stores anything. Its one way to pay is the
// discovery log's awardOnce, on the WIN path only; the lose path (marked
// LOST / END LOST below, and pinned by test/clanfight.test.js) lets the
// intruder walk on, locks the challenge for RECHALLENGE_DELAY, says so in one
// toast and clears the fight. Nothing else.
//
// The flow: the challenge pill shows when a hostile intruder walks within
// CHALLENGE_RANGE of my cat (never in the water or off clan ground, ruling
// R3) and stays up to CHALLENGE_KEEP. "Fight!" holds the intruder, hisses,
// starts a fight with its own rng (seeded from the walk, the visit and how
// many fights this device has started on it, so a re-challenge reads a new
// sequence), walks my cat over to it, then runs the rounds, writing my cat's
// spot and pose each frame after player.update. "Back off" hides the pill
// until the cat has been beyond CHALLENGE_KEEP once.
//
// On the network (Task 5): startFight sends one 'intruder-fight' and the end
// of that fight (won, lost, aborted, or ended by a sibling's win) sends one
// 'intruder-done'. Nothing is sent solo. See netevents.js for the receiving side.
//
// FIGHT MOVES AND SCARS (2026-11-01). With `actions` (every cat, Hagrid too;
// he plays it as a hen, cat/henfight.js, and `scars` false keeps him unscarred)
// each round's result plays as an action from fightactions.js (a leap and
// scratch, a rear-up, a pin, a rolling tumble), after today's answer poses,
// and the cats square up between rounds (an arch, a sidestep, a stare) where
// they used to circle. Both cats stand on their anchors (my spot and where
// the intruder is held) and face along the line between them (R19); each
// frame of an action is placed through placeFrame (R20). My cat's pitch and
// roll go out as s.fightPitch / s.fightRoll for avatar.js to set (it owns the
// group's rotation x/z and runs after this each frame). The end of a fight is
// reported through onWon / onLost: game/fightrecord.js turns those into the
// save writes, so this file still never holds progression. Without `actions`
// the rounds are today's, verbatim, and every `site` is null; so is every
// `site` without `scars` (Hagrid is never scarred, R6).
// Specials (fightmoves.js) answer a clue like a button either way.
import { createFight, edgeFor, CLUES, MOVES, NEUTRAL_POSE, LONGER_LOOK } from '../fight.js'; import { sensesLook } from '../catstats/effects.js';
import {
  ACTION_KINDS, actionFrame, beatFrame, preludeFrame, placeFrame, makeFrame, makeActionFrames,
  actionFor, actionTime, siteFor, BEAT_TIME,
} from '../fightactions.js';
import { FIGHT_MOVES } from '../fightmoves.js';
import { isHostile, CHALLENGE_RANGE, CHALLENGE_KEEP, RECHALLENGE_DELAY } from '../intruders.js';
import { FIGHT_LINES } from '../ui/fightui.js';
import { clanName } from '../clanhomes.js';
import { phrase } from '../clanphrases.js';
import { mulberry32, seedFromCode } from '../rng.js';
import {
  FIGHT_GAP, BACKUP_EASE, SIDE_STEP, LOSER_STEP, CIRCLE_SLACK, yawToward, createStager, createWalkOver,
} from './clanfightstage.js';
export { FIGHT_GAP, BACKUP_EASE, SIDE_STEP, LOSER_STEP, LOSER_TIME, WALKOVER_MAX } from './clanfightstage.js';

// Gorge part 1 (R11): a fight stands on one level. A staged spot whose ground
// differs from my anchor spot's by more than this is never stood on.
export const FIGHT_LEVEL_TOL = 0.3;

export { NO_CLAN_FIGHT } from './nofight.js'; // the inert stand-in is a leaf: start-up needs it, the fight does not come with it

const TUMBLE_SPOTS = 16; // points round the tumble's circle: 0.31 m apart at the fight's gap

// Every spot either cat can stand on in a fight with my cat at `spot` and the
// intruder held at `foeAt`, for the fight camera (src/fightcam.js), which
// keeps its lines to all of them clear of the trees: the two anchors, my
// dodge, the charge's ease-back, each loser's step back and the tumble's
// circle round their middle, each sampled finely enough that every spot
// between is within 0.2 m of one (test/clanfight.test.js). stagePoses below
// puts the cats nowhere else, and never on a spot that is not clan ground
// (R3), so `ok` (clan ground) drops those; the two anchors always stay.
//
// With `actions` (fight moves and scars, Task 5) the rounds play as leaps,
// rear-ups, pins and rolls instead of the tumble, so there is no circle; each
// cat's spots are today's (less the circle), its line toward the other every
// <= 0.2 m (from its flinch spot 0.5 m behind it out to the far anchor), the
// meeting point in the middle, the stare's step-in, the beats' sidesteps and
// my dodge, both ways (whichever way the stager turns a side). With a
// `reachY` (reachYFor below) each spot also carries `y`: the most the cat's
// top rises there, above its own standing top, in any action, beat or answer
// (fightcam.js keeps that top in frame too). Without `actions` the result is
// exactly today's, `reachY` or not.
// `terrain` (the walk's ground, src/ground.js; null or flat is flat) also
// drops every spot off my anchor's level (Gorge part 1, R11); a spot's `y`
// stays relative to the ground under it.
export function fightReach(/** @type {XZ} */ spot, /** @type {XZ} */ foeAt, ok = /** @type {any} */ (() => true), { actions = false, reachY = null, terrain = null } = /** @type {any} */ ({})) {
  let nx = spot.x - foeAt.x;
  let nz = spot.z - foeAt.z;
  const gap = Math.hypot(nx, nz);
  if (gap < 1e-6) { nx = 1; nz = 0; } else { nx /= gap; nz /= gap; }
  const sx = -nz, sz = nx;
  const mid = { x: (spot.x + foeAt.x) / 2, z: (spot.z + foeAt.z) / 2 };
  const T = terrain && !terrain.flat ? terrain : null;
  const y0 = T ? T.y(spot.x, spot.z) : 0;
  const keep = T
    ? (/** @type {XZ} */ p, /** @type {number} */ i) => i === 0 || (ok(p.x, p.z) === true && Math.abs(T.y(p.x, p.z) - y0) <= FIGHT_LEVEL_TOL)
    : (/** @type {XZ} */ p, /** @type {number} */ i) => i === 0 || ok(p.x, p.z) === true;
  if (actions) {
    return {
      mid, axis: { x: nx, z: nz },
      me: actionSpots(spot, -nx, -nz, gap, [LOSER_STEP], [BEAT_SIDE, SIDE_STEP / 2, SIDE_STEP], reachY?.me).filter(keep),
      it: actionSpots(foeAt, nx, nz, gap, [BACKUP_EASE / 2, BACKUP_EASE, LOSER_STEP], [BEAT_SIDE], reachY?.it).filter(keep),
    };
  }
  const me = [
    { x: spot.x, z: spot.z },
    { x: spot.x + sx * SIDE_STEP / 2, z: spot.z + sz * SIDE_STEP / 2 },
    { x: spot.x + sx * SIDE_STEP, z: spot.z + sz * SIDE_STEP },
    { x: spot.x + nx * LOSER_STEP, z: spot.z + nz * LOSER_STEP },
  ];
  const it = [
    { x: foeAt.x, z: foeAt.z },
    { x: foeAt.x - nx * BACKUP_EASE / 2, z: foeAt.z - nz * BACKUP_EASE / 2 },
    { x: foeAt.x - nx * BACKUP_EASE, z: foeAt.z - nz * BACKUP_EASE },
    { x: foeAt.x - nx * LOSER_STEP, z: foeAt.z - nz * LOSER_STEP },
  ];
  if (gap <= FIGHT_GAP + CIRCLE_SLACK) {
    for (let k = 0; k < TUMBLE_SPOTS; k++) {
      const a = (k / TUMBLE_SPOTS) * Math.PI * 2;
      me.push({ x: mid.x + Math.cos(a) * gap / 2, z: mid.z + Math.sin(a) * gap / 2 });
    }
  }
  return { mid, axis: { x: nx, z: nz }, me: me.filter(keep), it: it.filter(keep) };
}

const REACH_STEP = 0.2;   // m at most between two spots of a line
const FLINCH_BACK = 0.5;  // m behind its anchor a loser flinches to (the big rear-up's)
const BEAT_SIDE = 0.3;    // m of a beat's sidestep (fightactions.js beatFrame)
const STEP_IN = 0.15;     // m of the stare beat's step in

// One cat's action spots, from its anchor `at` with (fx, fz) toward the other
// cat, in its own along/side coordinates first (side: to its right); `backs`
// are today's spots behind it (a loser's step back, the charge's ease-back)
// and `sides` its sidesteps beside its anchor, each taken both ways.
// Each of
// `samples` (reachYFor's, for this cat) lifts the spot nearest it, and the one
// nearest its mirror image (whichever way a sidestep goes): a spot's y is the
// most of the samples it is nearest to. Only the nearest, so a leap's height
// is never put on a spot nearer a tree than the leap is.
function actionSpots(/** @type {XZ} */ at, /** @type {number} */ fx, /** @type {number} */ fz, /** @type {number} */ gap, /** @type {number[]} */ backs, /** @type {number[]} */ sides, /** @type {{ along: number, side: number, y: number }[] | null | undefined} */ samples) {
  const local = [{ a: 0, s: 0 }, ...backs.map((/** @type {number} */ b) => ({ a: -b, s: 0 }))];
  const from = -FLINCH_BACK, to = Math.max(gap, 0);
  const n = Math.max(1, Math.ceil((to - from) / REACH_STEP));
  for (let i = 0; i <= n; i++) local.push({ a: from + ((to - from) * i) / n, s: 0 });
  local.push({ a: gap / 2, s: 0 }, { a: STEP_IN, s: 0 });
  for (const s of sides) local.push({ a: 0, s }, { a: 0, s: -s });
  const spots = /** @type {{ a: number, s: number, y: number }[]} */ ([]);
  for (const p of local) {
    if (!spots.some((q) => Math.abs(q.a - p.a) < 1e-9 && Math.abs(q.s - p.s) < 1e-9)) spots.push({ a: p.a, s: p.s, y: 0 });
  }
  if (Array.isArray(samples)) {
    const nearest = (/** @type {number} */ a, /** @type {number} */ s) => {
      let best = spots[0], bd = Infinity;
      for (const q of spots) {
        const d = (q.a - a) ** 2 + (q.s - s) ** 2;
        if (d < bd) { bd = d; best = q; }
      }
      return best;
    };
    for (const q of samples) {
      if (!(q.y > 0)) continue;
      for (const sp of [nearest(q.along, q.side), nearest(q.along, -q.side)]) if (q.y > sp.y) sp.y = q.y;
    }
  }
  const rx = -fz, rz = fx;
  return spots.map(({ a, s, y }) => {
    const p = /** @type {{ x: number, z: number, y?: number }} */ ({ x: at.x + fx * a + rx * s, z: at.z + fz * a + rz * s });
    if (y > 0) p.y = y;
    return p;
  });
}

// How much higher than its standing top each pose puts a cat's top, beyond
// placeFrame's y without the roll's term (its lift plus the pitch about its
// hind heels; a roll turns the curled cat about its torso centre, which stays
// at its lift), as a fraction of that top. Measured over every preset and an
// intruder, over every action, beat and prelude frame and its tail's swing
// (most of it is the tail: 0.147 in 'cross' and 'arch', 0.165 reared, 0.077
// in the leap's pitched 'pounce'; a curled roll, a flattened pin or a flinch
// never rises above its lift), each with 0.03 to spare; a pose not listed
// takes the most.
const POSE_TOP = Object.freeze({
  cross: 0.18, arch: 0.18, rearUp: 0.2, swipe: 0.2, stalk: 0.2,
  pounce: 0.11, pinning: 0.07, land: 0.03, follow: 0.03, flinch: 0.03, scared: 0.03,
  pinned: 0, roll: 0,
});
const POSE_TOP_MAX = 0.2;
// A cat whose dims carry its own `poseTop` (Hagrid: henfight.js HEN_POSE_TOP,
// his wings raised in a hen pose) gets the larger of the two for that pose.
// Samples over each action, beat and prelude: the pin's flight, the fastest
// move, covers 0.03 m between two.
const REACH_US = 240;
const REACH_CELL = 0.01; // m: samples are kept as the most per cell

// The `reachY` option of fightReach, from the two cats measured at fight start
// (src/cat/model.js catDims: { top, backY, pinnedBackY, hindZ, pivotY }) and
// the gap between their anchors: for each cat, where every action (either cat
// winning, big or not), beat and answer prelude puts it, relative to its own
// anchor (`along` toward the other cat, `side` to its right; for the roll the
// torso centre it turns about), and `y`, how far its top rises there above its
// standing top: placeFrame's y (without the roll's term) plus its pose's
// POSE_TOP of its top. Pure: no THREE.
/** @typedef {{ top: number, backY: number, pinnedBackY: number, hindZ: number, pivotY: number, poseTop?: Record<string, number> }} FightDims */
export function reachYFor(/** @type {FightDims} */ meDims, /** @type {FightDims} */ itDims, /** @type {number} */ gap) {
  const dims = { me: cleanDims(meDims), it: cleanDims(itDims) };
  const g = Number.isFinite(gap) && gap > 0 ? gap : FIGHT_GAP;
  const cells = { me: /** @type {Map<string, { along: number, side: number, y: number }>} */ (new Map()), it: /** @type {Map<string, { along: number, side: number, y: number }>} */ (new Map()) };
  const placed = { dAlong: 0, dSide: 0, y: 0 };
  const add = (/** @type {'me' | 'it'} */ who, /** @type {ReturnType<typeof makeFrame>} */ f) => {
    const d = dims[who];
    placeFrame(f, d, placed);
    const along = placed.dAlong;
    const side = placed.dSide - d.pivotY * Math.sin(f.roll || 0);
    const catTop = Object.hasOwn(POSE_TOP, f.pose) ? POSE_TOP[/** @type {keyof typeof POSE_TOP} */ (f.pose)] : POSE_TOP_MAX;
    const ownTop = d.poseTop && Object.hasOwn(d.poseTop, f.pose) ? d.poseTop[f.pose] : 0;
    const y = placed.y - d.pivotY * (1 - Math.cos(f.roll || 0)) + Math.max(catTop, ownTop) * d.top;
    if (!(y > 0)) return;
    const key = `${Math.round(along / REACH_CELL)},${Math.round(side / REACH_CELL)}`;
    const c = cells[who].get(key);
    if (!c || y > c.y) cells[who].set(key, { along: Math.round(along / REACH_CELL) * REACH_CELL, side: Math.round(side / REACH_CELL) * REACH_CELL, y });
  };
  const fr = makeActionFrames();
  const f = makeFrame();
  for (let i = 0; i <= REACH_US; i++) {
    const u = i / REACH_US;
    for (const kind of ACTION_KINDS) {
      for (const big of kind === 'roll' ? [true] : [false, true]) {
        for (const by of /** @type {const} */ (['me', 'it'])) {
          const other = by === 'me' ? 'it' : 'me';
          actionFrame(kind, big, u, { gap: g, winBackY: dims[by].backY, loseBackY: dims[other].pinnedBackY }, fr);
          add(by, fr.win);
          add(other, fr.lose);
        }
      }
    }
    for (const beat of [0, 1, 2]) {
      beatFrame(beat, u, f);
      add('me', f);
      add('it', f);
    }
    for (const answer of ['pounce', 'swipe', 'dodge']) add('me', preludeFrame({ answer }, 'me', u, f));
    for (const move of MOVES) add('it', preludeFrame({ move }, 'it', u, f));
  }
  const list = (/** @type {Map<string, { along: number, side: number, y: number }>} */ m) => [...m.values()].map((c) => ({ along: c.along + 0, side: c.side + 0, y: c.y }));
  return { me: list(cells.me), it: list(cells.it) };
}

function cleanDims(/** @type {Partial<FightDims> | null | undefined} */ d) {
  const n = (/** @type {number | undefined} */ v) => (Number.isFinite(v) && /** @type {number} */ (v) > 0 ? /** @type {number} */ (v) : 0);
  const out = /** @type {FightDims} */ ({ top: n(d?.top), backY: n(d?.backY), pinnedBackY: n(d?.pinnedBackY), hindZ: n(d?.hindZ), pivotY: n(d?.pivotY) });
  if (d?.poseTop && typeof d.poseTop === 'object') out.poseTop = d.poseTop;
  return out;
}



// With actions: the point the intruder is turned to, FACE_FAR beyond my
// anchor on the anchor line, so it faces along the line wherever an action
// puts it (R19), my own anchor included (its pin lands there).
const FACE_FAR = 50; // m
// Where in each action (u of its body) the landing thumps: the leap's
// scratch, the rear-up's loser dropping, the pin landing, the roll's end.
// Under reduced motion, as the action starts (with its puff).

// The owned specials, in catalogue order: [{ id, name, hint, answers }].
function ownedSpecials(/** @type {unknown} */ ids) {
  if (!Array.isArray(ids)) return [];
  return FIGHT_MOVES.filter((m) => ids.includes(m.id));
}

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ flat?: boolean, y(x: number, z: number): number, sameLevel(ax: number, az: number, bx: number, bz: number): boolean, canStep(ax: number, az: number, bx: number, bz: number): boolean }} Terrain */
/** @typedef {{ state: string, visit: unknown, clan: string, pos: XZ }} Visit */
/** @typedef {{ cat: { position: XZ }, perched?: unknown, chasing?: unknown, cameraMode?: unknown }} FightCat */
/** @typedef {import('../types/clanfight.js').FightRound} FightRound */
/** @typedef {(e: { v: number, id: string, type: string, area: string, visit: unknown, fled?: boolean }) => void} Send */

// The walk's footing for a fight: clan ground, and the height rules on a map that has any.
/** @param {(x: number, z: number) => unknown} isGround @param {Terrain | null} terrain */
function footing(isGround, terrain) {
  const ground = (/** @type {number} */ x, /** @type {number} */ z) => isGround(x, z) === true;
  const T = terrain && !terrain.flat ? terrain : null;
  // R10: no challenge or fight with an intruder on another level.
  const sameLevel = (/** @type {XZ} */ a, /** @type {XZ} */ b) => !T || T.sameLevel(a.x, a.z, b.x, b.z);
  // R11: a staged spot on its own cat's anchor level: mine on my spot's, the
  // intruder's on its held spot's. The challenge allows the two anchors up to
  // LEVEL_TOL apart, so measured from my spot alone an intruder 0.3-0.5 m
  // off would never leave its anchor (frozen for the whole fight).
  const onLevelOf = (/** @type {number} */ x, /** @type {number} */ z, /** @type {XZ} */ at) => Math.abs(/** @type {Terrain} */ (T).y(x, z) - /** @type {Terrain} */ (T).y(at.x, at.z)) <= FIGHT_LEVEL_TOL;
  // R9: the walk-over never steps over a rim.
  const canStep = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => !T || T.canStep(ax, az, bx, bz);
  return { ground, T, sameLevel, onLevelOf, canStep };
}

// Who may be challenged, and the visits whose challenge is locked for now.
/** @param {{ hostileTo: ((cur: Visit, at: XZ) => unknown) | null, clanHome: boolean, picks: Parameters<typeof isHostile>[1]['picks'], now: () => number, player: { inWater?: boolean } | null, ground: (x: number, z: number) => boolean }} deps */
function createGate({ hostileTo, clanHome, picks, now, player, ground }) {
  /** @type {Map<unknown, { away: boolean, until: number }>} */
  const locks = new Map();    // visit -> { away, until }

  // A walking intruder this cat may challenge (before range, lock and footing).
  function isFoe(/** @type {Visit | null | undefined} */ cur, /** @type {FightCat} */ s) {
    if (!cur || cur.state !== 'walking') return false;
    return hostileTo ? hostileTo(cur, s.cat.position) === true : isHostile(cur, { clanHome, picks });
  }

  function lockedNow(/** @type {unknown} */ v, /** @type {number} */ d) {
    const L = locks.get(v);
    if (!L) return false;
    if (L.away && d > CHALLENGE_KEEP) L.away = false;
    return L.away || now() < L.until;
  }

  function canStand(/** @type {FightCat} */ s) {
    const p = s.cat.position;
    return !player?.inWater && !s.perched && !s.chasing && !s.cameraMode && ground(p.x, p.z);
  }

  return { locks, isFoe, lockedNow, canStand };
}

// What the co-walker hears: one event as my fight begins and one at its end.
/** @param {{ sendEvent: Send, playerId: string, areaId: string, eventTypes: { fight?: string, done?: string } | null }} deps */
function createWire({ sendEvent, playerId, areaId, eventTypes }) {
  const FIGHT_EVENT = eventTypes?.fight ?? 'intruder-fight';
  const DONE_EVENT = eventTypes?.done ?? 'intruder-done';
  let sentVisit = /** @type {string | null} */ (null); // the visit whose 'intruder-fight' I sent and not yet closed
  return {
    sendBegun(/** @type {string | null} */ visit) {
      sentVisit = visit;
      sendEvent({ v: 1, id: playerId, type: FIGHT_EVENT, area: areaId, visit });
    },
    // Tells the co-walker how my fight ended; once per fight, only if I told
    // her it began.
    sendDone(/** @type {boolean} */ fled) {
      if (sentVisit === null) return;
      const v = sentVisit;
      sentVisit = null;
      sendEvent({ v: 1, id: playerId, type: DONE_EVENT, area: areaId, visit: v, fled });
    },
  };
}

// The fight sheet, redrawn only when what it shows changed.
/** @param {{ showFight(view: object): void }} ui */
function createSheet(ui) {
  let sheetKey = /** @type {string | null} */ (null);
  return {
    reset() { sheetKey = null; },
    show(/** @type {string} */ phase, /** @type {ReturnType<typeof createFight>} */ fight, /** @type {string | null} */ line, /** @type {ReturnType<typeof ownedSpecials>} */ owned) {
      const used = fight.used;
      const key = `${phase}|${fight.round}|${fight.wins}|${fight.losses}|${line}|${phase === 'clue' ? fight.move : ''}|${used.join(',')}`;
      if (key === sheetKey) return;
      sheetKey = key;
      ui.showFight({
        phase,
        clue: phase === 'clue' ? CLUES[/** @type {keyof typeof CLUES} */ (fight.move)] : null,
        round: fight.round,
        wins: fight.wins,
        losses: fight.losses,
        line,
        specials: owned.map((m) => ({ id: m.id, name: m.name, hint: m.hint, used: !!fight.combo || used.includes(m.id) })), ...(fight.combo ? { combo: true } : {}),
      });
    },
  };
}

// The session's fight fields, at a fight's start and its end.
/** @param {import('../types/clanfight.js').FightSession} s @param {ReturnType<typeof createFight> | null} fight @param {unknown} pose */
function setFightFields(s, fight, pose) {
  s.fight = fight;
  s.fightPose = pose;
  s.fightLift = 0;
  s.fightPitch = 0;
  s.fightRoll = 0;
  s.fightGait = 0;
}

// A new fight with its own rng. Specials whatever `actions` is (R6); the
// actions' lengths and the longer beats only with them.
/** @typedef {ReturnType<typeof createFight> & { step(dt: number): FightRound[], answer(button: string): FightRound[] }} Fight */
/** @param {{ seed: string, playerSpecial: Parameters<typeof edgeFor>[0], playerStars: Parameters<typeof sensesLook>[0], reducedMotion: boolean, owned: ReturnType<typeof ownedSpecials>, actions: boolean, flow?: { timing(rm: boolean, rank?: unknown): object }, rank?: unknown }} opts */
function newFight({ seed, playerSpecial, playerStars, reducedMotion, owned, actions, flow, rank }) {
  return /** @type {Fight} */ (createFight(/** @type {Parameters<typeof createFight>[0]} */ ({
    rng: mulberry32(seedFromCode(seed)),
    edge: edgeFor(playerSpecial), look: sensesLook(playerStars, LONGER_LOOK),
    reducedMotion,
    specials: owned.map((m) => ({ id: m.id, answers: m.answers })),
    ...(actions ? { actionTime: (/** @type {FightRound} */ e) => actionTime(e, reducedMotion), beatTime: BEAT_TIME } : {}), ...flow?.timing(reducedMotion, rank), // ?flow=1: short results, and the combo for her rank
  })));
}

// The beat a round's result plays; with `actions`, the action it plays as too.
/** @param {FightRound} e @param {boolean} actions @param {boolean} reducedMotion @param {number} preludeTime @param {{ actionTime: Function }} [flow] */
function roundBeat(e, actions, reducedMotion, preludeTime, flow) {
  const act = /** @type {import('../types/clanfight.js').FightBeat} */ ({ kind: 'round', t: 0, move: e.move, answer: e.answer, won: e.won, bursts: 0, landed: false });
  if (actions) {
    act.ev = e;
    act.a = actionFor(e);
    act.len = (flow?.actionTime ?? actionTime)(e, reducedMotion) - preludeTime;
    act.prevU = -1;
    act.slashed = false;
    act.thumped = false;
  }
  return act;
}

// The end of a fight that was won or lost. `c` reads the controller's live
// state (getters) and carries the fixed parts.
/**
 * @param {{ intruders: { flee(v: unknown): void, release(v: unknown, id: string): void }, log: { awardOnce(type: string, key: string, text: string): unknown },
 *   hud: { toast(text: string): void }, locks: Map<unknown, { away: boolean, until: number }>, now: () => number, playerId: string,
 *   words: { award?(name: string): { type: string, key: string, text: string }, won?(name: string, clan: string): string, lost?(name: string, scarred: boolean): string } | null,
 *   actions: boolean, scars: boolean, onWon: (r: { visit: unknown, castId: string | null, site: unknown, together: boolean }) => void, onLost: (r: { site: unknown }) => void,
 *   sendDone: (fled: boolean) => void, endFight: () => void,
 *   visit: unknown, foe: { name: string, clan: string } | null, castId: string | null, lastRound: FightRound | null, lastWonRound: FightRound | null }} c
 */
function createFinish(c) {
  const { intruders, log, hud, locks, now, playerId, words, actions, scars, onWon, onLost, sendDone, endFight } = c;

  // Where the deciding round's action scars the loser: the intruder (by its
  // cast id) when I won, her cat (never rolled) when I lost. Null for Hagrid.
  function siteOf(/** @type {boolean} */ won) {
    if (!(actions && scars) || !c.lastRound) return null;
    return siteFor(actionFor(c.lastRound).kind, won ? c.castId : null);
  }

  function finish(/** @type {boolean} */ won) {
    const v = c.visit;
    const castId = c.castId;
    const { name, clan } = /** @type {{ name: string, clan: string }} */ (c.foe);
    const site = siteOf(won);
    // The border patrol's words (borderfight.js), worked out before either
    // branch so each branch calls only what it always has; null at home.
    const award = won && words?.award ? words.award(name) : null;
    const wonLine = won && words?.won ? words.won(name, clan) : null;
    if (won) {
      // WON: it runs home, I am paid once, the win is reported, two toasts.
      intruders.flee(v);
      // The HUD shows an 'intruder' label as it is, with no "You spotted"
      // lead (ui/hud.js); the second toast says where it ran.
      if (award) log.awardOnce(award.type, award.key, award.text);
      else log.awardOnce('intruder', `intruder-${v}`, phrase('fight.homeAward', name));
      onWon({ visit: v, castId, site, together: false });
      hud.toast(wonLine ?? phrase('fight.homeWon', name, clanName(clan)));
      sendDone(true);
      endFight();
      // END WON
      return;
    }
    // LOST: the intruder walks on, the challenge waits, the loss is reported
    // (her cat's fading scar, fightrecord.js), one toast. Nothing else.
    intruders.release(v, playerId);
    locks.set(v, { away: false, until: now() + RECHALLENGE_DELAY });
    onLost({ site });
    hud.toast(words?.lost ? words.lost(name, actions && scars)
      : phrase(actions && scars ? 'fight.homeLostScar' : 'fight.homeLost', name));
    sendDone(false);
    endFight();
    // END LOST
  }

  // A co-walker chased it off while I was mid-fight on this visit.
  function chasedOff(/** @type {unknown} */ v, /** @type {string} */ petName) {
    const { name } = /** @type {{ name: string }} */ (c.foe);
    log.awardOnce('intruder', `intruder-${v}`, phrase('fight.homeAward', name));
    // R11: the intruder is scarred where the last round I won hit it, else
    // by a roll's site (its side or hindquarters, by its id).
    const site = !(actions && scars) ? null
      : siteFor(c.lastWonRound ? actionFor(c.lastWonRound).kind : 'roll', c.castId);
    onWon({ visit: v, castId: c.castId, site, together: true });
    hud.toast(phrase('fight.homeTogether', petName, name));
    sendDone(true);
    endFight();
  }

  return { finish, chasedOff };
}

// createClanFight's options. All have defaults except the pieces of the walk.
//
// Gorge part 1: the walk's ground (src/ground.js), taken as given (this
// file's imports are on an allow-list), named `terrain` beside the local
// `ground` (footing, above). null or flat is flat ground, and T is set only when
// it has height, so a shipped map runs today's lines (R10, R11).
// Fight moves and scars (Task 6). `actions` false: today's rounds verbatim.
// `scars` false (Hagrid, R6): the rounds play as actions but no `site` is
// ever reported and a loss toasts "Try again soon!". `ownedMoves` is read at each startFight; `onWon` /
// `onLost` are called once at the end of a fight that was won or lost (never
// for an abort); `measureCat(cat)` gives my cat's fight dims (src/cat/model.js
// catDims), as intruders.measure(visit) gives the intruder's.
// The border patrol fight (2026-11-04, src/game/borderfight.js) hands the
// patrol in as `intruders` and sets these; every default is today's home
// fight exactly. `hostileTo(cur, catPos)` replaces the at-home hostility
// test; `challengeRange` the pill's reach; after `challengeWait` seconds
// unanswered the pill backs off by itself; `onBackOff()` follows every back
// off; `challengeWords` ({ ask, off }) go to the pill; `words` replace the
// award ({ type, key, text } from award(name)) and the won / lost toasts;
// `eventTypes` ({ fight, done }) name the two wire events.
// With a number, a back off locks the pill for that many seconds instead
// of until my cat has been beyond CHALLENGE_KEEP (the border patrol: its
// chase and cooldown are the wait, so 0).
/** @param {any} opts */
export function createClanFight({
  intruders, ui, audio, fx, hud, log,
  areaId, walkStamp, playerId, playerSpecial, playerStars = null, playerRank = () => null, reducedMotion = false,
  now = () => Date.now() / 1000,
  isGround = () => true,
  player = null,
  runSpeed = 3,
  clanHome = false,
  picks = [],
  sendEvent = () => {},
  terrain = null,
  actions = false,
  scars = actions,
  ownedMoves = () => [],
  onWon = () => {},
  onLost = () => {},
  measureCat = () => null,
  hostileTo = null,
  challengeRange = CHALLENGE_RANGE,
  challengeWait = Infinity,
  onBackOff = () => {},
  challengeWords = null,
  words = null,
  eventTypes = null,
  backOffFor = null,
}) {
  let mode = 'idle'; // 'idle' | 'challenge' | 'walkover' | 'fight'
  let sess = /** @type {import('../types/clanfight.js').FightSession | null} */ (null);
  let visit = /** @type {string | null} */ (null);
  let foe = /** @type {{ name: string, clan: string } | null} */ (null);      // { name, clan } of this fight's intruder
  let fight = /** @type {Fight} */ (/** @type {unknown} */ (null)); // null while no fight runs: every reader is gated on `mode`
  let spot = /** @type {{ x: number, z: number }} */ (/** @type {unknown} */ (null));     // my cat's spot for the rounds
  let foeAt = /** @type {{ x: number, z: number }} */ (/** @type {unknown} */ (null));    // where the intruder is held
  let act = /** @type {import('../types/clanfight.js').FightBeat | null} */ (null);      // the beat being played: { kind, t, ... }
  let line = /** @type {string | null} */ (null);
  let camSubject = /** @type {(ReturnType<typeof fightReach> & { path: { x: number, z: number }[] }) | null} */ (null); // the fight camera's subject (cameraSubject below)
  let owned = /** @type {ReturnType<typeof ownedSpecials>} */ ([]);       // this fight's owned specials (ownedSpecials)
  let castId = /** @type {string | null} */ (null);    // this fight's intruder's cast id
  let dims = /** @type {{ me: ReturnType<typeof cleanDims>, it: ReturnType<typeof cleanDims> }} */ (/** @type {unknown} */ (null)); // null unless `actions`: every reader is an actions branch      // with actions: { me, it } fight dims, measured at startFight
  let lastRound = /** @type {import('../types/clanfight.js').FightRound | null} */ (null);    // the latest 'round' event: the deciding one at 'over'
  let lastWonRound = /** @type {import('../types/clanfight.js').FightRound | null} */ (null); // the latest round I won (R11)
  let myYaw = 0;           // with actions: both cats face along the anchor line
  let faceFar = /** @type {{ x: number, z: number } | null} */ (null);      // ...the intruder toward this point (FACE_FAR)
  let askT = 0;            // s the pill has been up (challengeWait)
  const attempts = new Map(); // visit -> fights this device started on it

  const { ground, T, sameLevel, onLevelOf, canStep } = footing(isGround, terrain);
  const onMyLevel = (/** @type {number} */ x, /** @type {number} */ z) => onLevelOf(x, z, spot);

  const { locks, isFoe, lockedNow, canStand } = createGate({ hostileTo, clanHome, picks, now, player, ground });

  const { sendBegun, sendDone } = createWire({ sendEvent, playerId, areaId, eventTypes });

  function hideChallenge() {
    if (mode !== 'challenge') return;
    mode = 'idle';
    visit = null;
    ui.hide();
  }

  const sheet = createSheet(ui);
  const showSheet = () => sheet.show(mode === 'walkover' ? 'squareOff' : fight.phase, fight, line, owned);

  // Clears the fight from the session and the screen. Pays nothing.
  function endFight() {
    if (sess) setFightFields(sess, null, null);
    fight = /** @type {typeof fight} */ (/** @type {unknown} */ (null));
    owned = [];
    castId = null;
    dims = /** @type {typeof dims} */ (/** @type {unknown} */ (null));
    lastRound = null;
    lastWonRound = null;
    faceFar = null;
    mode = 'idle';
    visit = null;
    foe = null;
    camSubject = null;
    act = null;
    line = null;
    sheet.reset();
    ui.hide();
  }

  function startFight() {
    const s = sess;
    if (mode !== 'challenge' || !s) return;
    const cur = intruders.current();
    if (!cur || cur.visit !== visit || cur.state !== 'walking') { hideChallenge(); return; }
    if (!sameLevel(s.cat.position, cur.pos)) { hideChallenge(); return; }
    const attempt = attempts.get(visit) ?? 0;
    attempts.set(visit, attempt + 1);
    foe = { name: cur.member.name, clan: cur.clan };
    castId = cur.member.id;
    const cat = s.cat.position;
    intruders.hold(visit, playerId, { x: cat.x, z: cat.z }, { local: true });
    audio.hiss();
    sendBegun(visit);
    owned = ownedSpecials(ownedMoves());
    // Specials whatever `actions` is (R6); the actions' lengths and the
    // longer beats only with them.
    fight = newFight({ seed: `${walkStamp}|${visit}|${attempt}`, playerSpecial, playerStars, reducedMotion, owned, actions, flow: ui.flow, rank: playerRank() });
    dims = actions ? { me: cleanDims(measureCat(s.cat)), it: cleanDims(intruders.measure?.(visit)) } : /** @type {typeof dims} */ (/** @type {unknown} */ (null));
    lastRound = null;
    lastWonRound = null;
    setFightFields(s, fight, NEUTRAL_POSE);
    player?.halt?.();
    foeAt = { x: cur.pos.x, z: cur.pos.z };
    camSubject = walker.subject(cat);
    mode = 'walkover';
    walker.begin();
    line = null;
    sheet.reset();
    showSheet();
  }

  function backOff() {
    if (mode !== 'challenge') return;
    locks.set(visit, Number.isFinite(backOffFor) ? { away: false, until: now() + backOffFor } : { away: true, until: 0 });
    hideChallenge();
    onBackOff();
  }

  function beginRounds(/** @type {import('./clanfightstage.js').WalkCat} */ s) {
    const cat = s.cat.position;
    spot = { x: cat.x, z: cat.z };
    s.fightGait = 0;
    intruders.hold(visit, playerId, spot, { local: true }); // face me where I stand
    const gap = Math.hypot(spot.x - foeAt.x, spot.z - foeAt.z);
    const reachY = actions ? reachYFor(dims.me, dims.it, gap) : null;
    camSubject = { ...fightReach(spot, foeAt, ground, { actions, reachY, terrain }), path: [] };
    mode = 'fight';
    act = { kind: 'squareOff', t: 0, beat: 0 };
    if (actions) {
      myYaw = yawToward(spot.x, spot.z, foeAt.x, foeAt.z);
      const nx = gap > 1e-6 ? (spot.x - foeAt.x) / gap : 1;
      const nz = gap > 1e-6 ? (spot.z - foeAt.z) / gap : 0;
      faceFar = { x: spot.x + nx * FACE_FAR, z: spot.z + nz * FACE_FAR };
      audio.hiss(); // the square-off is the arch beat
    }
    stagePoses(/** @type {import('../types/clanfight.js').FightSession} */ (/** @type {unknown} */ (s)));
    showSheet();
  }

  function answer(/** @type {string} */ move) {
    if (mode !== 'fight' || !fight) return;
    handle(fight.answer(move));
  }

  function handle(/** @type {FightRound[]} */ events) {
    for (const e of events) {
      if (mode !== 'fight') return;
      if (e.type === 'clue') {
        line = e.combo ? phrase('flow.combo') : act?.missed ? line : null;
        act = { kind: 'clue', t: 0, move: e.move };
      } else if (e.type === 'comboMiss') { // ?flow=1: the second reply missed, and nothing is lost
        line = phrase('flow.comboAway'); act = { kind: 'beat', t: 0, beat: 1, missed: true };
      } else if (e.type === 'secondLook') {
        line = FIGHT_LINES.secondLook;
      } else if (e.type === 'round') {
        line = e.won ? FIGHT_LINES.won : FIGHT_LINES.lost;
        act = roundBeat(e, actions, reducedMotion, preludeTime, ui.flow);
        ui.flow?.carry(act, fight, reducedMotion);
        lastRound = e;
        if (e.won) lastWonRound = e;
        if (e.answer) audio.pounceWhoosh();
      } else if (e.type === 'over') {
        finish(/** @type {boolean} */ (e.won));
        return;
      }
    }
    if (mode === 'fight') showSheet();
  }

  // The staging (clanfightstage.js) reads this fight's state through here.
  const stager = createStager({
    intruders, fx, audio, actions, scars, reducedMotion, ground, T, onMyLevel, onLevelOf, flow: ui.flow,
    get spot() { return spot; },
    get foeAt() { return foeAt; },
    get fight() { return fight; },
    get dims() { return dims; },
    get faceFar() { return faceFar; },
    get myYaw() { return myYaw; },
    get visit() { return visit; },
    get act() { return act; },
    set act(v) { act = v; },
  });
  const { stagePoses, preludeTime } = stager;
  // "Fight!": the run over to the held intruder (clanfightstage.js).
  const walker = createWalkOver({
    actions, runSpeed, ground, canStep, terrain, fightReach, reachYFor, beginRounds,
    get foeAt() { return foeAt; },
    get dims() { return dims; },
  });
  const { finish, chasedOff } = createFinish({
    intruders, log, hud, locks, now, playerId, words, actions, scars, onWon, onLost, sendDone, endFight,
    get visit() { return visit; },
    get foe() { return foe; },
    get castId() { return castId; },
    get lastRound() { return lastRound; },
    get lastWonRound() { return lastWonRound; },
  });

  return {
    get uiShowing() {
      return mode === 'challenge' ? 'challenge' : mode === 'idle' ? null : 'fight';
    },
    key(/** @type {string} */ k) {
      if (mode === 'idle') return false;
      return ui.key(k);
    },
    startFight,
    backOff,
    answer,
    afterCamera() { ui.place?.(); }, // the dance's icon and ring, over the camera the frame is drawn from
    update(/** @type {number} */ dt, /** @type {import('../types/clanfight.js').FightSession} */ s) {
      if (!s?.cat) return;
      sess = s;
      if (mode === 'walkover' || mode === 'fight') {
        const cur = intruders.current();
        if (!cur || cur.visit !== visit) {
          // It is gone from under the fight (it cannot be, per R9): let go quietly.
          intruders.release(visit, playerId);
          sendDone(false);
          endFight();
          return;
        }
        if (mode === 'walkover') { walker.advance(dt, s); return; }
        if (act) act.t += dt;
        handle(fight.step(dt));
        if (mode === 'fight') { stagePoses(s); ui.frame?.(dt, s, foeAt); }
        return;
      }
      const cur = intruders.current();
      const hostile = isFoe(cur, s);
      if (!hostile) { hideChallenge(); return; }
      const cat = s.cat.position;
      const d = Math.hypot(cat.x - cur.pos.x, cat.z - cur.pos.z);
      const locked = lockedNow(cur.visit, d);
      const standing = canStand(s) && sameLevel(cat, cur.pos);
      if (mode === 'challenge') {
        if (cur.visit !== visit || d > CHALLENGE_KEEP || locked || !standing) { hideChallenge(); return; }
        askT += dt;
        if (askT >= challengeWait) backOff();
        return;
      }
      if (d <= challengeRange && !locked && standing) {
        mode = 'challenge';
        visit = cur.visit;
        askT = 0;
        ui.showChallenge(challengeWords ? { name: cur.member.name, clan: cur.clan, ...challengeWords } : { name: cur.member.name, clan: cur.clan });
      }
    },
    // Would update open the pill for `s` right now? (The border patrol asks
    // before it chases, src/rivalcats.js intercept.) Never while anything is up.
    wouldChallenge(/** @type {FightCat} */ s) {
      if (mode !== 'idle' || !s?.cat) return false;
      const cur = intruders.current();
      if (!isFoe(cur, s)) return false;
      const cat = s.cat.position;
      const d = Math.hypot(cat.x - cur.pos.x, cat.z - cur.pos.z);
      return d <= challengeRange && !lockedNow(cur.visit, d) && canStand(s) && sameLevel(cat, cur.pos);
    },
    // A co-walker's fight on this visit (netevents): my pill goes away.
    // True when it was up for that visit.
    hideChallengeFor(/** @type {unknown} */ v) {
      if (mode !== 'challenge' || visit !== v) return false;
      hideChallenge();
      return true;
    },
    // What the fight camera keeps in view: null unless a fight is on (the
    // walk-over included); the same object for a whole phase.
    get cameraSubject() { return mode === 'walkover' || mode === 'fight' ? camSubject : null; },
    // The intruder this device is facing right now (pill or fight), or null.
    get engagedVisit() { return mode === 'idle' ? null : visit; },
    // A co-walker chased it off while I was mid-fight on the same visit: my
    // fight ends and I am paid too (once, by the per-visit key). Anyone not
    // fighting that visit gets nothing.
    chasedOffTogether(/** @type {unknown} */ v, /** @type {string} */ petName) {
      if ((mode !== 'walkover' && mode !== 'fight') || visit !== v) return false;
      chasedOff(v, petName);
      return true;
    },
    // The walk ended (or the page went away) mid-fight: let go, pay nothing.
    abort() {
      if (mode === 'walkover' || mode === 'fight') {
        intruders.release(visit, playerId);
        sendDone(false);
        endFight();
      } else if (mode === 'challenge') {
        hideChallenge();
      }
    },
  };
}
