// =============================================================================
// PLACE JOBS, THE MOOR: STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerMoorActs() is called once, from moor.js.
// No new static geometry on the Moor and no new actor types: the warrior and the apprentice are plain cat actors in GaleClan's coats (the job's cast), and the clan's own seated cats
// are left exactly as they are. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerStepFx } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { createCatActor } from '../actors.js';
import { COATS, HOME, WARRIOR_HOME } from './moordata.js';

const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (ctx, x, z) => (ctx.groundY ? ctx.groundY(x, z) : 0);

// The daily race's hoop can stand on one of the Moor's nine points of interest, right by the guide's path: out of the way for the step, back when it ends (as the Park's).
const hush = {
  enter(k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// ---- the finish scene -------------------------------------------------------------------------------------------------------------------
// The apprentice trots up to the warrior, who touches noses with her and sits beside her, and both look at the cat. Reduced motion: they are just there, side by side.
const make = (ctx, who, opts) => ctx.cast?.adopt?.(who) ?? createCatActor(ctx.actorCtx, { breed: 'tabby', yaw: 0, ...opts });
function homeEnding(ctx) {
  const { reduced, session } = ctx;
  const cat = session.cat.position;
  const warrior = make(ctx, 'guide', { coat: COATS.guide, scale: 1.1, at: WARRIOR_HOME });
  const young = make(ctx, 'young', { coat: COATS.young, scale: 1.15, at: { x: HOME.x, z: HOME.z } });
  const w = warrior.group.position, a = young.group.position;
  const side = { x: w.x - 0.9, z: w.z + 0.2 }; // where she stops, by the warrior's shoulder
  warrior.act('stand'); warrior.faceTo(a); warrior.lookAt({ x: a.x, y: 0.4, z: a.z });
  if (reduced) { young.group.position.set(side.x, gy(ctx, side.x, side.z), side.z); young.faceTo(cat); young.sit(); warrior.faceTo(cat); warrior.sit(); } else young.walkTo(side, 2.2);
  let t = 0, met = false;
  return {
    update(dt) {
      t += dt;
      if (!met && !reduced && dist2(a, side) < 0.15) {
        met = true; warrior.faceTo(a); warrior.call(); young.sit(); young.faceTo(w);
        ctx.cues?.play('mew', side, { loop: false, volume: 0.6 });
      }
      if (met && t > 1.9) { warrior.faceTo(cat); warrior.sit(); young.faceTo(cat); }
      warrior.update(dt); young.update(dt);
      return t >= 2.6;
    },
    dispose() { warrior.dispose?.(); young.dispose?.(); },
  };
}

let registered = false;
export function registerMoorActs() {
  if (registered) return;
  registered = true;
  registerStepFx('moor-hush', hush);
  registerEnding('moor-home', homeEnding);
}
