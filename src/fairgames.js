// =============================================================================
// The Fairground's three games and six things to find: the pure half (design:
// docs/superpowers/specs/2026-11-18-fairground-design.md, step 3).
//
// Plain numbers. No THREE, no DOM, no sound, no save: src/fairshow.js draws
// what is here, game/fairplay.js pays for it and says the lines
// (src/fairwords.js).
//
// THE RULES (the design's anti-goals; test/fairgames.test.js holds each):
//   * A game is one of three states, 'offer' -> 'playing' -> 'won', and from
//     'won' back to 'offer' for another go. That is the whole table
//     (GAME_STATES). There is NO state for losing, because nothing can be
//     lost: a miss is a line that says how to do better, and the same go
//     carries on.
//   * NO game state has a clock. A game waits for the cat for as long as she
//     likes; walking away takes nothing she has won and nothing she owns.
//   * EVERY game has a quiet helping hand, so a calm player always wins:
//       tin-can alley   every bat brings at least one tin down: six bats at most
//       hook-a-duck     after three plain ducks the next one has a star
//       ring the bell   the third pounce of a go always rings it
//   * Nothing costs coins. Nothing chases or frightens the cat. The runaway
//     balloon only ever drifts AWAY from her, slower than any cat walks, never
//     leaves its field, and goes with a soft "pff", never a bang.
//
// PER DEVICE, like the rides' riders and the Farm's animals: nothing here is
// sent to a co-walker.
// =============================================================================
import { mulberry32, seedFromCode } from './rng.js';
import { createFairFinds } from './fairgamefinds.js';
import { GAME, dist, clamp, TAU } from './fairgamesconst.js';
import { FAIR_GAME_IDS, FAIR_FIND_IDS } from './fairprizes.js';

export { FAIR_GAME_IDS, FAIR_FIND_IDS, GAME };

// Every state a game has. 'won' leads back to 'offer' (another go); nothing else leads back.
export const GAME_STATES = Object.freeze({
  cans: Object.freeze(['offer', 'playing', 'won']),
  ducks: Object.freeze(['offer', 'playing', 'won']),
  bell: Object.freeze(['offer', 'playing', 'won']),
});


// Which tins a bat brings down: from the top of what is still standing.
// (world/fairparts.js TINS.places: 0-2 the bottom row, 3-4 the middle, 5 the top.)
const TIN_ORDER = Object.freeze([5, 4, 3, 2, 1, 0]);

// =============================================================================
// createFairGames(area, { seed }) → the games and finds of one walk.
//   area   world/fair.js's record (anchors, rides, colliders, bounds, waters, perches)
//
// step(dt, cat) moves everything one frame on.
//   cat   { x, z, y, perched, perch, inWater, speed, pouncing, fx, fz }
//           y         how high she stands (a perch's height, else 0)
//           perch     the perch record she is on, or null
//           speed     metres a second over the ground
//           pouncing  true for the frames of a pounce
// takeEvents() hands over what has happened since it was last asked, oldest first:
//   { type: 'game-start', game }  { type: 'game-won', game }
//   { type: 'tins-down', ids, left }  { type: 'tins-restack' }
//   { type: 'duck-pick', duck }  { type: 'duck-plain', duck, n }  { type: 'duck-star', duck }
//   { type: 'bell-hit', level, ring, tries }
//   { type: 'find', id }                the cat is at a discovery (every visit; the caller pays once)
//   { type: 'wisp' }  { type: 'juggler-drop' }  { type: 'ball-thud' }  { type: 'ball-bat' }
//   { type: 'balloon-caught', x, z }
// =============================================================================
export function createFairGames(/** @type {import('./types/fairgames.js').FairArea} */ area,/** @type {{ seed?: string }} */ { seed = 'fair-games' } = {}) {
  const rng = mulberry32(seedFromCode(String(seed)));
  const A = area.anchors;
  /** @type {import('./types/fairgames.js').FairEvent[]} */ const events = [];
  /** @type {Record<import('./types/fairgames.js').FairGameId, import('./types/fairgames.js').FairGameState>} */ const state ={ cans: 'offer', ducks: 'offer', bell: 'offer' };

  const to = (/** @type {import('./types/fairgames.js').FairGameId} */ game, /** @type {import('./types/fairgames.js').FairGameState} */ next) => {
    if (state[game] === next) return false;
    state[game] = next;
    if (next === 'playing') events.push({ type: 'game-start', game });
    if (next === 'won') events.push({ type: 'game-won', game });
    return true;
  };

  // ---- 1. tin-can alley ----------------------------------------------------------
  const counter = (area.perches ?? []).find((p) => Math.abs(p.x - A.tinCanCounter.x) < 1e-6 && Math.abs(p.z - A.tinCanCounter.z) < 1e-6 && Math.abs(p.y - A.tinCanCounter.y) < 1e-6) ?? null;
  const tins = Array.from({ length: GAME.TINS }, (_, i) => ({ id: i, down: false }));
  const tinsLeft = () => tins.reduce((n, t) => n + (t.down ? 0 : 1), 0);
  const onCounter = (/** @type {import('./types/fairgames.js').FairCat} */ cat) => !!cat.perched && (counter ? cat.perch === counter : dist(cat, A.tinCanCounter) < 0.2);
  function restack() {
    if (tinsLeft() === GAME.TINS) return;
    for (const t of tins) t.down = false;
    events.push({ type: 'tins-restack' });
  }
  function bat() {
    const n = Math.min(tinsLeft(), 1 + Math.floor(rng() * GAME.BAT_MAX));
    const ids = [];
    for (const i of TIN_ORDER) {
      if (ids.length >= n) break;
      if (!tins[i].down) { tins[i].down = true; ids.push(i); }
    }
    events.push({ type: 'tins-down', ids, left: tinsLeft() });
    if (tinsLeft() === 0) to('cans', 'won');
    return ids.length > 0;
  }

  // ---- 2. hook-a-duck ------------------------------------------------------------
  const pool = A.duckPool;
  const ducks = (area.rides?.ducks ?? []).map((m, i) => {
    const dx = m.position.x - pool.x;
    const dz = m.position.z - pool.z;
    return { id: i, a: Math.atan2(dz, dx), r: Math.hypot(dx, dz), x: m.position.x, z: m.position.z, yaw: m.rotation.y, star: false, held: false, turn: i % 2 ? 1 : 0.7 };
  });
  const duck = { held: /** @type {(typeof ducks)[number] | null} */ (null), plain: 0 };
  function shuffleStars() {
    for (const d of ducks) d.star = false;
    const pick = ducks.map((d) => d.id);
    for (let n = 0; n < Math.min(GAME.DUCK_STARS, ducks.length); n++) {
      const k = Math.floor(rng() * pick.length);
      ducks[pick[k]].star = true;
      pick.splice(k, 1);
    }
    duck.plain = 0;
  }
  function stepDucks(/** @type {number} */ dt, /** @type {import('./types/fairgames.js').FairCat} */ cat) {
    for (const d of ducks) {
      if (d.held) { d.x = cat.x; d.z = cat.z; continue; }
      d.a += GAME.DUCK_TURN * d.turn * dt;
      if (d.a > Math.PI) d.a -= TAU;
      d.x = pool.x + Math.cos(d.a) * d.r;
      d.z = pool.z + Math.sin(d.a) * d.r;
      d.yaw = -d.a; // nose along the way it drifts
    }
    const held = duck.held;
    if (!held) return;
    // carried out over the pool's edge: turned over to look
    if (cat.inWater || dist(cat, pool) < pool.r + GAME.POOL_OUT) return;
    held.held = false;
    duck.held = null;
    if (held.star) {
      events.push({ type: 'duck-star', duck: held.id });
      to('ducks', 'won');
    } else {
      duck.plain += 1;
      events.push({ type: 'duck-plain', duck: held.id, n: duck.plain });
    }
  }
  const duckInReach = (/** @type {import('./types/fairgames.js').FairCat} */ cat) => {
    if (cat.perched || dist(cat, pool) > pool.r + 0.1) return null;
    let best = /** @type {(typeof ducks)[number] | null} */ (null);
    let bestD = /** @type {number} */ (GAME.DUCK_PICK_R);
    for (const d of ducks) {
      const q = dist(cat, d);
      if (!d.held && q < bestD) { best = d; bestD = q; }
    }
    return best;
  };

  // ---- 3. ring the bell ----------------------------------------------------------
  const pad = A.bellPad;
  const bell = {
    run: 0,        // metres of run-up she has behind her now
    primed: 0,     // the run-up she had as this pounce began
    tries: 0,      // pounces on the pad this go
    level: 0,      // 0..1: how far up the last pounce sent the marker
    rung: false, lent: false, // (lent: a story is using the pad, so the stall's own go stands aside)
    hits: 0,       // every pounce that has hit the pad on this walk (the picture's cue)
  };
  let wasPouncing = false;
  let hitThisPounce = false;
  function stepBell(/** @type {number} */ dt, /** @type {import('./types/fairgames.js').FairCat} */ cat) {
    const pouncing = !!cat.pouncing;
    if (pouncing && !wasPouncing) { bell.primed = bell.run; hitThisPounce = false; }
    if (!pouncing) {
      // a run-up is ground covered without dawdling
      const moving = !cat.perched && !cat.inWater && (cat.speed ?? 0) >= GAME.RUN_SPEED;
      if (moving) bell.run = Math.min(GAME.RUN_FULL * 1.25, bell.run + cat.speed * dt);
      else bell.run = Math.max(0, bell.run - GAME.RUN_FADE * dt);
    }
    if (pouncing && !hitThisPounce && !cat.perched && !bell.lent && dist(cat, pad) < GAME.PAD_R) {
      hitThisPounce = true;
      // (a pounce on the pad is a go at the game, taken on by its prompt or not)
      if (state.bell !== 'playing') { bell.tries = 0; state.bell = 'playing'; events.push({ type: 'game-start', game: 'bell', auto: true }); }
      bell.tries += 1;
      bell.hits += 1;
      const strength = clamp(bell.primed / GAME.RUN_FULL, 0, 1);
      const ring = strength >= GAME.RING || bell.tries >= GAME.BELL_TRIES;
      bell.level = ring ? 1 : clamp(strength, GAME.FLOOR, GAME.SHORT);
      bell.rung = ring;
      bell.run = 0;
      events.push({ type: 'bell-hit', level: bell.level, ring, tries: bell.tries });
      if (ring) { bell.tries = 0; to('bell', 'won'); }
    }
    wasPouncing = pouncing;
  }

  // ---- the finds (fairgamefinds.js): drawn last, so rng's one draw is where it was
  const { stepFinds, fortune, wisp, ball, balloon } = createFairFinds(area, rng, events);

  // A won game is on offer afresh, and the tins are back on their shelf, once
  // she has walked away. (Distance, not time: she can sit beside it all day.)
  function stepLeaving(/** @type {import('./types/fairgames.js').FairCat} */ cat) {
    if (dist(cat, A.tinCanPlay) > GAME.LEAVE_R) {
      restack();
      if (state.cans === 'won') to('cans', 'offer');
    }
    if (state.ducks === 'won' && dist(cat, pool) > GAME.LEAVE_R) to('ducks', 'offer');
    if (state.bell === 'won' && dist(cat, pad) > GAME.LEAVE_R) { to('bell', 'offer'); bell.level = 0; bell.rung = false; }
  }

  const games = {
    state, events, tins, ducks, duck, bell, fortune, wisp, ball, balloon, counter,
    get tinsLeft() { return tinsLeft(); },

    takeEvents() { return events.splice(0, events.length); },

    step(/** @type {number} */ dt, /** @type {import('./types/fairgames.js').FairCat} */ cat) {
      if (!(dt > 0)) return;
      const step = Math.min(dt, 0.1);
      stepDucks(step, cat);
      stepBell(step, cat);
      stepFinds(step, cat);
      stepLeaving(cat);
    },

    // What E would do here, or null:
    //   { kind: 'play', game, again }   take a game on (again: it has just been won)
    //   { kind: 'bat' }                 on the counter, the tins in front of her
    //   { kind: 'pick', duck }          in the pool, a duck in reach, her mouth free
    /** @returns {import('./types/fairgames.js').FairAction | null} */
    actionFor(/** @type {import('./types/fairgames.js').FairCat} */ cat) {
      if (state.cans === 'playing' && onCounter(cat) && tinsLeft() > 0) return { kind: 'bat' };
      if (state.ducks === 'playing' && !duck.held && !cat.mouthFull) {
        const d = duckInReach(cat);
        if (d) return { kind: 'pick', duck: d.id };
      }
      /** @type {(game: import('./types/fairgames.js').FairGameId) => import('./types/fairgames.js').FairAction} */
      const play = (game) => ({ kind: 'play', game, again: state[game] === 'won' });
      if (state.cans !== 'playing' && (onCounter(cat) || (!cat.perched && dist(cat, A.tinCanPlay) < GAME.OFFER_R))) return play('cans');
      if (cat.perched) return null;
      if (state.ducks !== 'playing' && dist(cat, pool) < pool.r + GAME.OFFER_R) return play('ducks');
      if (state.bell !== 'playing' && !bell.lent && !cat.inWater && dist(cat, pad) < GAME.OFFER_R) return play('bell');
      return null;
    },

    // Does what actionFor offered. Returns whether anything happened.
    act(/** @type {import('./types/fairgames.js').FairAction | null | undefined} */ action, /** @type {import('./types/fairgames.js').FairCat} */ cat) {
      const now = games.actionFor(cat);
      if (!action || !now || now.kind !== action.kind || now.game !== action.game) return false;
      if (now.kind === 'play') return games.play(now.game);
      if (now.kind === 'bat') return bat();
      if (now.kind === 'pick') {
        const d = ducks[now.duck];
        // the helping hand: after three plain ducks, this one has a star
        if (duck.plain >= GAME.DUCK_PLAIN_MAX) d.star = true;
        d.held = true;
        duck.held = d;
        events.push({ type: 'duck-pick', duck: d.id });
        return true;
      }
      return false;
    },

    // Take a game on, or have another go at one just won.
    play(/** @type {import('./types/fairgames.js').FairGameId} */ game) {
      if (!FAIR_GAME_IDS.includes(game) || state[game] === 'playing') return false;
      if (game === 'cans') restack();
      else if (game === 'ducks') shuffleStars();
      else { bell.tries = 0; bell.level = 0; bell.rung = false; }
      if (state[game] === 'won') state[game] = 'offer';
      return to(game, 'playing');
    },

    // A walk picked up again that had already caught the balloon: it is gone.
    markBalloonCaught() { balloon.state = 'caught'; },
  };
  return games;
}
