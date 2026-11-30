// =============================================================================
// PLACE JOBS, THE GORGE: STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerGorgeActs() is called once, from gorge.js.
// No new static geometry in the Gorge and no new actor types: the three cats are plain cat actors in CliffClan's coats (the job's cast), and the camp's own seated cats are left exactly as
// they are. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerStepFx } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { COATS, GUIDE_HOME, HOME } from './gorgedata.js';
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
  registerStepFx('gorge-away-home', away('home'));
  registerStepFx('gorge-away-young', away('young'));
  registerStepFx('gorge-away-guide', away('guide'));
  registerEnding('gorge-home', homeEnding);
}
