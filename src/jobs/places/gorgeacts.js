// =============================================================================
// PLACE JOBS, THE GORGE: STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerGorgeActs() is called once, from gorge.js.
// No new static geometry in the Gorge and no new actor types: the three cats are plain cat actors in CliffClan's coats (the job's cast), and the camp's own seated cats are left exactly as
// they are. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerStepFx, atGround } from '../kindslive.js';
import { keepClear } from '../fx.js';
import { registerEnding } from '../live.js';
import { COATS, GUIDE_HOME, HOME, CAVES, mouthStand, caveStretch } from './gorgedata.js';
import { createCatActor } from '../actors.js';

const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (ctx, x, z) => (ctx.groundY ? ctx.groundY(x, z) : 0);

// The climb race (five rings up the legs, its start pad by the spawn) is quiet on a job walk: its rings are drawn and its pad prompt offered only when no step runs. Hidden and silent
// for each step and for the finish scene, and always put back as it was (the step ends, the job is disposed early or crashes, the ending is over). An already hidden race stays hidden.
const held = new WeakMap(); // race -> { n, was, prompt }: counted, so two overlapping hushes (a step's and the finish scene's) put it back once, as it was
const hushRace = (race) => {
  if (!race) return null;
  const h = held.get(race);
  if (h) h.n++;
  else {
    held.set(race, { n: 1, was: race.group ? race.group.visible : null, prompt: race.promptAt });
    if (race.group) race.group.visible = false;
    race.promptAt = () => null;
  }
  return race;
};
const unhush = (race) => {
  const h = race && held.get(race);
  if (!h || --h.n > 0) return;
  held.delete(race);
  if (race.group && h.was !== null) race.group.visible = h.was;
  race.promptAt = h.prompt;
};
const hush = { enter: (k) => hushRace(k.session?.race), exit: unhush };

// A cast cat out of the picture for a step (the budget is two cats in view at once; the guide is far from the ledge cat and the young cat is in her cave): hidden, then put back.
const away = (who) => ({
  enter(k) { const g = k.cast?.actors?.get(who)?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
});

// ---- step 2: the cave the mew comes from ------------------------------------------------------------------------------------------------------------------
// The guide trots off from the cat toward the caves (calling first, and looking back once), and is moved to that cave's mouth, looking in, only while she is out of the cat's view:
// farther than SEEN_M from the cat, or well off to the side or behind the camera (VIEW_DEG from where it looks). Never inside the frame. If the cat reaches the cave before she has been
// moved, the move is skipped (she walks on to it). A dust flicker (two of the job's own sparkle points, on and off, no pillar) stirs at the mouth, the mew from inside rings out louder
// than the ladder's own base (the ladder's rungs still scale it), and any other cat is eased out of the corridor between the bank and the mouth, so the only cat to follow is hers.
const caveOf = (step) => CAVES.find((c) => c.mouth.x === step.handoff.at.x && c.mouth.z === step.handoff.at.z) ?? null;
const ECHO_LOUD = 1.8;
export const SEEN_M = 25, VIEW_DEG = 60, CLOSE_M = 8, LOOK_AT_S = 1.6, LOOK_FOR_S = 1.2;
const _dir = { x: 0, y: 0, z: 0 };
// is (p) out of the cat's view: far off, or more than VIEW_DEG from where the camera looks (no camera: distance only)
export function outOfView(camera, cat, p) {
  const dx = p.x - cat.x, dz = p.z - cat.z, d = Math.hypot(dx, dz);
  if (d >= SEEN_M) return true;
  if (!camera?.getWorldDirection) return false;
  camera.getWorldDirection(_dir);
  const fl = Math.hypot(_dir.x, _dir.z);
  if (fl < 1e-6 || d < 1e-6) return false;
  const cos = (_dir.x * dx + _dir.z * dz) / (fl * d);
  return Math.acos(Math.max(-1, Math.min(1, cos))) * (180 / Math.PI) >= VIEW_DEG;
}
const mouth = {
  enter(k, step, h) {
    const c = caveOf(step);
    if (!c) return null;
    const stand = mouthStand(c), guide = k.cast?.actors?.get('guide');
    guide?.walkTo?.(stand, 3); // she calls (the hand-off), then trots off toward the caves
    const cue = h?.beacon?.cueHandle;
    if (cue && !cue.loudened) {
      const wrapped = { ...cue, loudened: true, setLoud: (v) => cue.setLoud?.(v * ECHO_LOUD) };
      h.beacon.cueHandle = wrapped;
      cue.setLoud?.(ECHO_LOUD);
    }
    const spots = [{ x: c.mouth.x - 0.6, z: c.mouth.z + 0.5 }, { x: c.mouth.x + 0.5, z: c.mouth.z - 0.6 }];
    return { k, c, stand, guide, spots, t: 0, on: false, reduced: !!k.reduced, moved: false, looked: false };
  },
  update(f, dt, cat) {
    if (!f) return;
    f.t += dt;
    const g = f.guide;
    if (!f.moved && g?.group && cat) {
      const p = g.group.position;
      if (!f.looked && f.t >= LOOK_AT_S) { f.looked = true; g.lookAt?.(cat); f.lookUntil = f.t + LOOK_FOR_S; } // one look back
      if (f.lookUntil !== undefined && f.t >= f.lookUntil) { g.lookAt?.(null); f.lookUntil = undefined; }
      if (Math.hypot(f.stand.x - cat.x, f.stand.z - cat.z) < CLOSE_M) f.moved = true; // the cat is at the cave: no move, she walks on to it
      else if (f.t > 0.3 && outOfView(f.k.camera, cat, p)) {
        f.moved = true;
        g.lookAt?.(null);
        p.set(f.stand.x, gy(f.k, f.stand.x, f.stand.z), f.stand.z);
        g.walkTo?.(f.stand, 1);
        g.faceTo?.(f.c.mouth);
        g.group.rotation.y = Math.atan2(f.c.mouth.x - f.stand.x, f.c.mouth.z - f.stand.z) + Math.PI;
      }
    }
    const on = f.reduced ? true : f.t % 1.4 < 0.7; // a flicker, on for a beat and off for a beat
    if (on === f.on && f.t > dt) return;
    f.on = on;
    f.spots.forEach((p, n) => { if (on) f.k.sparkle.show(`dust${n}`, atGround(f.k, p, 0.3)); else f.k.sparkle.hide?.(`dust${n}`); });
  },
  exit(f) { if (f) { f.guide?.lookAt?.(null); f.spots.forEach((_, n) => f.k.sparkle.hide?.(`dust${n}`)); } },
};
export const MOUTH_FX = mouth; // (the test drives it directly)
const caveClear = {
  enter(k, step) { const c = caveOf(step); if (!c) return null; const f = keepClear(k, caveStretch(c), { radius: 14, speed: 5 }); f.update(2); return f; },
  update(f, dt) { f?.update(dt); },
  exit(f) { f?.exit(); },
};

// ---- the finish scene -------------------------------------------------------------------------------------------------------------------
// The young cat trots up to the clan cat on the Wide Ledge, who touches noses with her and sits beside her; both look at the cat. Reduced motion: they are just there, side by side.
const make = (ctx, who, opts) => ctx.cast?.adopt?.(who) ?? createCatActor(ctx.actorCtx, { breed: 'tabby', yaw: 0, ...opts });
function homeEnding(ctx) {
  const { reduced, session } = ctx;
  const cat = session.cat.position;
  let race = hushRace(session.race);
  const mother = make(ctx, 'home', { coat: COATS.home, scale: 1.1, at: GUIDE_HOME });
  const young = make(ctx, 'young', { coat: COATS.young, scale: 1.1, at: { x: HOME.x, z: HOME.z } });
  const w = mother.group.position, a = young.group.position;
  const side = { x: w.x - 0.9, z: w.z + 0.2 }; // where she stops, by the clan cat's shoulder
  mother.act('stand'); mother.faceTo(a); mother.lookAt({ x: a.x, y: a.y + 0.4, z: a.z });
  if (reduced) { young.group.position.set(side.x, gy(ctx, side.x, side.z), side.z); young.faceTo(cat); young.sit(); mother.faceTo(cat); mother.sit(); } else young.walkTo(side, 2.2);
  let t = 0, met = false;
  return {
    update(dt) {
      t += dt;
      if (!met && !reduced && dist2(a, side) < 0.15) {
        met = true; mother.faceTo(a); mother.call(); young.sit(); young.faceTo(w);
        ctx.cues?.play('mew', side, { loop: false, volume: 0.6 });
      }
      if (met && t > 1.9) { mother.faceTo(cat); mother.sit(); young.faceTo(cat); }
      mother.update(dt); young.update(dt);
      return t >= 2.6;
    },
    dispose() { unhush(race); race = null; mother.dispose?.(); young.dispose?.(); },
  };
}

let registered = false;
export function registerGorgeActs() {
  if (registered) return;
  registered = true;
  registerStepFx('gorge-hush', hush);
  registerStepFx('gorge-mouth', mouth);
  registerStepFx('gorge-cave-clear', caveClear);
  registerStepFx('gorge-away-home', away('home'));
  registerStepFx('gorge-away-young', away('young'));
  registerStepFx('gorge-away-guide', away('guide'));
  registerEnding('gorge-home', homeEnding);
}
