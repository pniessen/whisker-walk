// The clan fight's staging (split out of clanfight.js, engineering review F):
// where both cats stand and how they look each frame of a fight, and the
// constants and little helpers that staging and the fight camera's reach
// (clanfight.js fightReach) share. It holds no progression and stores nothing:
// it reads the fight's state through `c`, the controller's view of it.
import { CLUES, NEUTRAL_POSE, TIMING } from '../fight.js';
import {
  actionFrame, beatFrame, preludeFrame, placeFrame, makeFrame, makeActionFrames,
  beatFor, cuesCrossed, BEAT_TIME, ANSWER_PRELUDE, ANSWER_PRELUDE_REDUCED,
} from '../fightactions.js';
import { bus } from '../events.js';

export const FIGHT_GAP = 1.6;      // m between the two cats
export const BACKUP_EASE = 0.6;    // m the intruder eases back for a charge
export const SIDE_STEP = 0.8;      // m of a dodge
export const LOSER_STEP = 0.4;     // m the round's loser steps back
export const LOSER_TIME = 0.4;     // s it takes, in 'scared'
export const WALKOVER_MAX = 3;     // s at most of walking over
const ANSWER_TIME = 0.35;          // s of the answer pose before the tumble
const ANSWER_TIME_REDUCED = 0.2;
const BACKUP_TIME = 0.5;           // s the charge's ease-back takes
export const CIRCLE_SLACK = 0.05;  // m over FIGHT_GAP the tumble still circles
const POUNCE_HOP = 0.25;           // m
const TUMBLE_HOP = 0.12;           // m
const DUST = 0xcbb8a0;
// Hagrid's feathers (cat/hen.js FEATHER russet and a cream): a puff of both when
// the intruder takes a beat off him. fx.burst is a no-op under reduced motion,
// and the counts drop to 2 each there regardless.
const FEATHER_RUST = 0xb06a30;
const FEATHER_CREAM = 0xf3e6c8;
const FEATHER_AT = 0.5;    // of an action, when the hen's feathers fly
const FEATHER_OPTS = { ttl: 1.3, gravity: 1.0, speed: 1.2, size: 0.2 };
const THUMP_AT = Object.freeze({ leap: 0.55, rearUp: 0.7, pin: 0.4, roll: 0.72 });
const SLASH_TOWARD = 0.25; // m from the scratched cat toward the scratcher
const SLASH_UP = 0.55;     // of the scratched cat's standing top
const SLASH_Y = 0.35;      // m, when its top is unknown

export const smooth = (/** @type {number} */ u) => u * u * (3 - 2 * u);
export const clamp01 = (/** @type {number} */ u) => Math.max(0, Math.min(1, u));
export const yawToward = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI;

/**
 * The staging for one controller. `c` reads its live state (getters; `act` is
 * also written here, as the beat begins) and carries the fixed parts.
 * @param {Object} c
 */
export function createStager(/** @type {import('../types/gamefights.js').StagerCtx} */ c) {
  const { intruders, fx, audio, actions, scars, reducedMotion, ground, T, onMyLevel, onLevelOf } = c;
  const flow = /** @type {{ flow?: typeof import('../ui/flowfightui.js').FLOW }} */ (c).flow; // ?flow=1 only
  const answerTime = reducedMotion ? ANSWER_TIME_REDUCED : ANSWER_TIME;
  const tumbleTime = reducedMotion ? TIMING.tumbleReduced : TIMING.tumble;
  // A round's blow lands, once a round in either staging: the thump, and a
  // 'fight:hit' for the sharper tap of a hit (src/haptics.js, wired in
  // main.js). `mine` is whether my cat landed it; taking one buzzes too.
  // Local only: nothing here goes on the wire.
  function blowLands(/** @type {unknown} */ mine) {
    audio.landThump();
    bus.emit('fight:hit', { mine: !!mine });
  }

  // Where both cats stand and how they look this frame.
  function stagePoses(/** @type {import('../types/clanfight.js').FightSession} */ s) {
    if (actions) { stageActions(s); return; }
    const cat = s.cat.position;
    let nx = c.spot.x - c.foeAt.x;
    let nz = c.spot.z - c.foeAt.z;
    const gap = Math.hypot(nx, nz);
    if (gap < 1e-6) { nx = 1; nz = 0; } else { nx /= gap; nz /= gap; }
    const sx = -nz, sz = nx; // to my cat's side
    let me = { x: c.spot.x, z: c.spot.z };
    let it = { x: c.foeAt.x, z: c.foeAt.z };
    let myPose = NEUTRAL_POSE;
    let itPose = NEUTRAL_POSE;
    let myLift = 0;
    let itLift = 0;
    const ph = c.fight.phase;
    if (ph === 'squareOff') {
      myPose = 'cross';
      itPose = 'cross';
    } else if (ph === 'clue') {
      itPose = CLUES[/** @type {keyof typeof CLUES} */ (c.fight.move)].pose;
      if (c.fight.move === 'charge') {
        const k = smooth(clamp01(/** @type {NonNullable<typeof c.act>} */ (c.act).t / BACKUP_TIME)) * BACKUP_EASE;
        it = { x: c.foeAt.x - nx * k, z: c.foeAt.z - nz * k };
      }
    } else if (c.act?.kind === 'round') {
      const r = c.act;
      const tt = r.t;
      const loserAt = tumbleTime - LOSER_TIME;
      if (ph === 'tumble' && tt < answerTime) {
        const u = clamp01(tt / answerTime);
        if (r.answer === 'pounce') { myPose = 'pounce'; myLift = POUNCE_HOP * Math.sin(Math.PI * u); }
        else if (r.answer === 'swipe') myPose = 'swipe';
        else if (r.answer === 'dodge') {
          myPose = 'land';
          const k = smooth(u) * SIDE_STEP;
          me = { x: c.spot.x + sx * k, z: c.spot.z + sz * k };
        } else myPose = 'cross';
        // its move lands
        if (r.move === 'pounce') { itPose = 'pounce'; itLift = POUNCE_HOP * Math.sin(Math.PI * u); }
        else if (r.move === 'swipe') itPose = 'swipe';
        else {
          itPose = 'follow';
          const k = (1 - smooth(u)) * BACKUP_EASE;
          it = { x: c.foeAt.x - nx * k, z: c.foeAt.z - nz * k };
        }
      } else if (!reducedMotion && ph === 'tumble' && tt < loserAt) {
        // The tumble: round their midpoint once, with small hops. Never with
        // reduced motion, and only at the fight's own gap: a walk-over that
        // stopped short (R3) leaves them where they stand, hopping.
        const u = clamp01((tt - answerTime) / (loserAt - answerTime));
        const mx = (c.spot.x + c.foeAt.x) / 2;
        const mz = (c.spot.z + c.foeAt.z) / 2;
        if (gap <= FIGHT_GAP + CIRCLE_SLACK) {
          const rad = gap / 2;
          const a = Math.atan2(c.spot.z - mz, c.spot.x - mx) + Math.PI * 2 * u;
          me = { x: mx + Math.cos(a) * rad, z: mz + Math.sin(a) * rad };
          it = { x: mx - Math.cos(a) * rad, z: mz - Math.sin(a) * rad };
        }
        myPose = 'pounce';
        itPose = 'pounce';
        myLift = TUMBLE_HOP * Math.abs(Math.sin(Math.PI * 3 * u));
        itLift = TUMBLE_HOP * Math.abs(Math.sin(Math.PI * 3 * u + 1));
        if (r.bursts === 0 || (r.bursts === 1 && u >= 0.5)) {
          r.bursts += 1;
          fx.burst({ x: mx, y: T ? T.y(mx, mz) + 0.2 : 0.2, z: mz }, DUST, 14);
        }
      } else {
        // The round's loser steps back in 'scared', then both settle.
        if (!r.landed) {
          r.landed = true;
          if (reducedMotion) {
            const mx = (c.spot.x + c.foeAt.x) / 2;
            const mz = (c.spot.z + c.foeAt.z) / 2;
            fx.burst({ x: mx, y: T ? T.y(mx, mz) + 0.2 : 0.2, z: mz }, DUST, 8);
          }
          blowLands(r.won);
        }
        const back = ph === 'tumble'
          ? smooth(clamp01((tt - loserAt) / LOSER_TIME))
          : 1 - smooth(clamp01((tt - tumbleTime) / TIMING.beat));
        // The round that wins the fight: the intruder steps back and in again
        // before it flees, so it sets off from its held spot with no jump.
        const decisive = r.won && c.fight.wins >= 2;
        const k = (decisive && ph === 'tumble'
          ? Math.sin(Math.PI * clamp01((tt - loserAt) / (LOSER_TIME * 0.75))) // home a frame or more before `over`
          : back) * LOSER_STEP;
        if (r.won) it = { x: c.foeAt.x - nx * k, z: c.foeAt.z - nz * k };
        else me = { x: c.spot.x + nx * k, z: c.spot.z + nz * k };
        if (ph === 'tumble') {
          myPose = r.won ? 'cross' : 'scared';
          itPose = r.won ? 'scared' : 'cross';
        }
      }
    }
    // R3: a staged spot that is not clan ground (water, a bog, the truce
    // buffer, a collider) is never stood on; that cat keeps its own spot.
    // R11: nor is one off that cat's own anchor's level.
    if (!ground(me.x, me.z) || (T && !onMyLevel(me.x, me.z))) me = { x: c.spot.x, z: c.spot.z };
    if (!ground(it.x, it.z) || (T && !onLevelOf(it.x, it.z, c.foeAt))) it = { x: c.foeAt.x, z: c.foeAt.z };
    cat.x = me.x;
    cat.z = me.z;
    s.cat.rotation.y = yawToward(me.x, me.z, it.x, it.z);
    s.fightPose = myPose;
    s.fightLift = myLift;
    intruders.stage(c.visit, { pose: itPose, x: it.x, z: it.z, y: itLift, face: me });
  }

  // ---- With actions (fight moves and scars) -------------------------------
  const preludeTime = reducedMotion ? ANSWER_PRELUDE_REDUCED : ANSWER_PRELUDE;
  const fm = makeFrame();          // my frame (clue, prelude)
  const fi = makeFrame();          // its frame (clue, prelude)
  const fb = makeFrame();          // both cats' beat frame
  const fr = makeActionFrames();   // an action's winner and loser
  const placed = { dAlong: 0, dSide: 0, y: 0 };
  const cues = { slash: 0, dust: 0 };
  const mePl = { x: 0, z: 0, y: 0, pitch: 0, roll: 0 };
  const itPl = { x: 0, z: 0, y: 0, pitch: 0, roll: 0 };
  // The intruder's staging, handed to intruders.stage every frame: one object.
  const itStage = { pose: 'cross', x: 0, z: 0, y: 0, face: /** @type {{ x: number, z: number } | null} */ (null), pitch: 0, roll: 0 };

  /** @param {ReturnType<typeof makeFrame>} f @param {string} pose */
  function still(f, pose, along = 0) {
    f.along = along; f.side = 0; f.lift = 0; f.pitch = 0; f.roll = 0;
    f.pose = pose; f.slash = false; f.dust = false;
    return f;
  }

  // One cat's frame as a spot on the ground and a tilt (R20): from its anchor
  // `at`, (fx, fz) toward the other cat, its right (-fz, fx). A spot that is
  // not clan ground (R3) is never stood on: that cat stays on its anchor,
  // level and on the ground, this frame. Reduced motion: never a lift, a
  // pitch or a roll. Nor is a spot off that cat's anchor's level (Gorge part 1,
  // R11); `y` stays a lift above the ground (avatar.js and intruders.place()
  // add the ground under the spot).
  /** @param {ReturnType<typeof makeFrame>} f @param {import('../types/gamefights.js').FightDims} d @param {import('../types/render.js').XZ} at @param {number} fx @param {number} fz @param {import('../types/gamefights.js').FightPlaced} out */
  function placeOn(f, d, at, fx, fz, out) {
    placeFrame(f, d, placed);
    out.x = at.x + fx * placed.dAlong - fz * placed.dSide;
    out.z = at.z + fz * placed.dAlong + fx * placed.dSide;
    out.y = placed.y;
    out.pitch = f.pitch;
    out.roll = f.roll;
    if (reducedMotion) { out.y = 0; out.pitch = 0; out.roll = 0; }
    if (!ground(out.x, out.z) || (T && !onLevelOf(out.x, out.z, at))) {
      out.x = at.x; out.z = at.z;
      out.y = 0; out.pitch = 0; out.roll = 0;
    }
    return out;
  }

  function stageActions(/** @type {import('../types/clanfight.js').FightSession} */ s) {
    const cat = s.cat.position;
    let nx = c.spot.x - c.foeAt.x;
    let nz = c.spot.z - c.foeAt.z;
    const gap = Math.hypot(nx, nz);
    if (gap < 1e-6) { nx = 1; nz = 0; } else { nx /= gap; nz /= gap; }
    const ph = c.fight.phase;
    let mine = still(fm, 'cross');
    let its = still(fi, 'cross');
    let r = /** @type {import('../types/clanfight.js').RoundBeat | null} */ (null);
    let u = 0;
    cues.slash = 0;
    cues.dust = 0;
    const carried = !!(/** @type {{ act?: { carry?: boolean } | null }} */ (c).act?.carry); // ?flow=1: the reply's end runs into the beat
    if (ph === 'squareOff' || (ph === 'beat' && !carried)) {
      // R9: the beat by round number (the square-off is beat 0, the arch).
      if (ph === 'beat' && c.act?.kind !== 'beat') {
        c.act = { kind: 'beat', t: 0, beat: beatFor(c.fight.round) };
        if (c.act.beat === 0) audio.hiss();
      }
      const len = ph === 'squareOff' ? TIMING.squareOff : flow?.beatTime ?? BEAT_TIME;
      mine = its = beatFrame(c.act?.beat ?? 0, clamp01((c.act?.t ?? 0) / len), fb);
    } else if (ph === 'clue') {
      // Today's clue: it shows its move, I wait. The only clue poses (R21).
      still(fm, NEUTRAL_POSE);
      const t = c.act?.kind === 'clue' ? c.act.t : 0;
      still(fi, CLUES[/** @type {keyof typeof CLUES} */ (c.fight.move)].pose, c.fight.move === 'charge' ? -smooth(clamp01(t / BACKUP_TIME)) * BACKUP_EASE : 0);
      flow?.tell(fi, /** @type {{ fight: { move: string } }} */ (c).fight.move, t, reducedMotion, BACKUP_EASE); // ?flow=1: the clue made bolder in its body
    } else if ((ph === 'tumble' || carried) && c.act?.kind === 'round') {
      r = /** @type {import('../types/clanfight.js').RoundBeat} */ (c.act);
      if (r.t < preludeTime) {
        // Today's answer poses (and its move landing), home again at the end.
        const k = clamp01(r.t / preludeTime);
        mine = preludeFrame(r.ev, 'me', k, fm);
        its = preludeFrame(r.ev, 'it', k, fi);
        r = null;
      } else {
        u = clamp01((r.t - preludeTime) / r.len);
        const { kind, big, by } = r.a;
        const winner = by === 'me' ? 'me' : 'it';
        const loser = by === 'me' ? 'it' : 'me';
        actionFrame(kind, big, u, { gap, winBackY: c.dims[winner].backY, loseBackY: c.dims[loser].pinnedBackY, reducedMotion }, fr);
        mine = by === 'me' ? fr.win : fr.lose;
        its = by === 'me' ? fr.lose : fr.win;
        cuesCrossed(kind, big, reducedMotion, r.prevU, u, cues);
        r.prevU = u;
      }
    }
    const me = placeOn(mine, c.dims.me, c.spot, -nx, -nz, mePl);
    const it = placeOn(its, c.dims.it, c.foeAt, nx, nz, itPl);
    cat.x = me.x;
    cat.z = me.z;
    s.cat.rotation.y = c.myYaw;
    s.fightPose = mine.pose;
    s.fightLift = me.y;
    s.fightPitch = me.pitch;
    s.fightRoll = me.roll;
    itStage.pose = its.pose; itStage.x = it.x; itStage.z = it.z; itStage.y = it.y;
    itStage.face = c.faceFar; itStage.pitch = it.pitch; itStage.roll = it.roll;
    intruders.stage(c.visit, itStage);
    if (!r) return;
    // The action's cues, each once (cuesCrossed), and one thump.
    const kind = r.a.kind;
    if (cues.slash > 0 && !r.slashed && !reducedMotion) {
      r.slashed = true;
      // On the scratched cat, toward the scratcher, turned the scratcher's way.
      const byMe = r.a.by === 'me';
      const hit = byMe ? it : me;
      const toward = byMe ? SLASH_TOWARD : -SLASH_TOWARD;
      const top = c.dims[byMe ? 'it' : 'me'].top;
      // hit.y is a lift above the ground; the fx take world positions.
      const sx = hit.x + nx * toward, sz = hit.z + nz * toward;
      const sy = hit.y + (top > 0 ? top * SLASH_UP : SLASH_Y);
      fx.slash?.({ x: sx, y: T ? T.y(hit.x, hit.z) + sy : sy, z: sz },
        byMe ? c.myYaw : yawToward(c.foeAt.x, c.foeAt.z, c.spot.x, c.spot.z));
    }
    // Mid-action (at its start under reduced motion): not every action carries a cue.
    if (!r.feathered && !scars && r.a.by !== 'me' && u >= (reducedMotion ? 0 : FEATHER_AT)) {
      r.feathered = true; // the hen lost this beat: a puff of feathers at his chest
      const top = c.dims.me.top;
      const fy = (T ? T.y(me.x, me.z) : 0) + me.y + (top > 0 ? top * SLASH_UP : SLASH_Y);
      const at = { x: me.x, y: fy, z: me.z };
      fx.burst(at, FEATHER_RUST, reducedMotion ? 2 : 5, FEATHER_OPTS);
      fx.burst(at, FEATHER_CREAM, reducedMotion ? 2 : 5, FEATHER_OPTS);
    }
    for (let i = 0; i < cues.dust; i++) {
      const mx = (me.x + it.x) / 2, mz = (me.z + it.z) / 2;
      fx.burst({ x: mx, y: T ? T.y(mx, mz) + 0.2 : 0.2, z: mz }, DUST, reducedMotion ? 8 : 14);
    }
    if (!r.thumped && u >= (reducedMotion ? 0 : THUMP_AT[/** @type {keyof typeof THUMP_AT} */ (kind)] ?? 0)) {
      r.thumped = true;
      blowLands(r.won);
    }
  }
  return { stagePoses, preludeTime };
}

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ cat: { position: XZ, rotation: { y: number } }, fightPose?: unknown, fightGait?: number }} WalkCat */

/**
 * The walk-over: my cat's run to the held intruder, before the rounds. `c`
 * reads the controller's live state (getters) and carries the fixed parts.
 * @param {{ actions: boolean, runSpeed: number, ground: (x: number, z: number) => boolean,
 *   canStep: (ax: number, az: number, bx: number, bz: number) => boolean, terrain: unknown,
 *   fightReach: typeof import('./clanfight.js').fightReach, reachYFor: typeof import('./clanfight.js').reachYFor,
 *   beginRounds: (s: WalkCat) => void, foeAt: XZ, dims: { me: import('./clanfight.js').FightDims, it: import('./clanfight.js').FightDims } }} c
 */
export function createWalkOver(c) {
  const { actions, runSpeed, ground, canStep, terrain, fightReach, reachYFor, beginRounds } = c;
  let walkT = 0;
  let arrived = false;

  // The spot FIGHT_GAP from the intruder on the line toward my cat.
  function gapSpot(/** @type {XZ} */ p) {
    let dx = p.x - c.foeAt.x;
    let dz = p.z - c.foeAt.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-6) { dx = 1; dz = 0; } else { dx /= d; dz /= d; }
    return { x: c.foeAt.x + dx * FIGHT_GAP, z: c.foeAt.z + dz * FIGHT_GAP };
  }

  // The walk-over for the fight camera: the fight round the spot my cat is
  // running to, and the run itself (every 0.3 m of it, up to where it would
  // leave clan ground, where advance stops it).
  function subject(/** @type {XZ} */ from) {
    const to = gapSpot(from);
    // The action reach at the fight's own gap: beginRounds measures it again
    // at the real one (the walk-over can stop short, R3).
    const reachY = actions ? reachYFor(c.dims.me, c.dims.it, FIGHT_GAP) : null;
    const sub = /** @type {ReturnType<typeof fightReach> & { path: XZ[] }} */ (fightReach(to, c.foeAt, ground, { actions, reachY, terrain }));
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    const n = Math.max(1, Math.ceil(d / 0.3));
    sub.path = [{ x: from.x, z: from.z }];
    for (let j = 1; j <= n; j++) {
      const p = { x: from.x + ((to.x - from.x) * j) / n, z: from.z + ((to.z - from.z) * j) / n };
      const q = sub.path[sub.path.length - 1];
      if (!ground(p.x, p.z) || !canStep(q.x, q.z, p.x, p.z)) break;
      sub.path.push(p);
    }
    return sub;
  }

  // A new walk-over.
  function begin() {
    walkT = 0;
    arrived = false;
  }

  // "Fight!": my cat runs over to the held intruder (it is already held, so
  // this never becomes a chase), stepping only onto clan ground (R3).
  function advance(/** @type {number} */ dt, /** @type {WalkCat} */ s) {
    const cat = s.cat.position;
    s.cat.rotation.y = yawToward(cat.x, cat.z, c.foeAt.x, c.foeAt.z);
    if (arrived) { beginRounds(s); return; }
    walkT += dt;
    const target = gapSpot(cat);
    const dx = target.x - cat.x;
    const dz = target.z - cat.z;
    const d = Math.hypot(dx, dz);
    const step = runSpeed * dt;
    s.fightPose = 'follow';
    if (d <= step) {
      // The fight's spot, written only when it is clan ground (R3).
      if (ground(target.x, target.z) && canStep(cat.x, cat.z, target.x, target.z)) { cat.x = target.x; cat.z = target.z; }
      s.fightGait = d > 1e-6 ? runSpeed : 0;
      arrived = true;
      return;
    }
    const nx = cat.x + (dx / d) * step;
    const nz = cat.z + (dz / d) * step;
    if (walkT >= WALKOVER_MAX || !ground(nx, nz) || !canStep(cat.x, cat.z, nx, nz)) { s.fightGait = 0; beginRounds(s); return; }
    cat.x = nx;
    cat.z = nz;
    s.fightGait = runSpeed;
  }

  return { begin, advance, subject };
}
