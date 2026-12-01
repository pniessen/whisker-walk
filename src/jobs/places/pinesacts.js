// =============================================================================
// PLACE JOBS, THE PINES: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerPinesActs() is called once, from pines.js.
// No new static geometry on the Pines: the cast is three ducks (the game's own duck, drawn bigger so a child sees it from far off) and the egg, which is the job's own carried item
// (the 'egg' item of itemmeshes.js) put in the shallows from the glimpse on. The Pines' own three ducks and the island's duck moment sit out of the walk (pines.js life). No text anywhere.
// =============================================================================
import { registerStepFx, registerActor } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { createCritterActor } from '../actors.js';
import { buildItemMesh, itemLabel, boxGeo } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { EGG, FUSS_R, NEST, NEST_MUM } from './pinesdata.js';

export const EGG_ID = 'pines-egg'; // the carried item's id (the recipe's carry steps name it)
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (ctx, x, z) => (ctx.groundY ? ctx.groundY(x, z) : 0);

// ---- a duck: the game's duck, scaled up. `fuss: { x, z }` makes it paddle about that point (small seeded loops) until the recipe walks it somewhere ----------------------------
function makeDuck(actorCtx, opts) {
  const { fuss = null, scale = 2.2, ...rest } = opts ?? {};
  const a = createCritterActor(actorCtx, { ...rest, type: 'duck' });
  a.group.scale.setScalar(scale);
  // the game's duck is a green ball with a green head: an orange bill and a pale chest make it read as a duck from far off
  for (const [w, h, d, color, x, y, z] of [[0.07, 0.035, 0.1, 0xf08a1c, 0, 0.27, -0.2], [0.14, 0.1, 0.1, 0xf2ecd8, 0, 0.1, -0.12]]) {
    const m = new THREE.Mesh(boxGeo(w, h, d), litMaterial(color)); m.position.set(x, y, z); m.castShadow = false; m.userData.noCast = true; a.group.add(m);
  }
  const reduced = !!actorCtx?.reducedMotion;
  const walk = a.walkTo.bind(a);
  let busy = !fuss || reduced, wait = 0.4, n = (rest.at?.x ?? 0) * 7 + (rest.at?.z ?? 0) * 3; // (a different phase for each duck, from where it stands)
  a.walkTo = (p, speed) => { busy = true; walk(p, speed); };
  const upd = a.update.bind(a);
  a.update = (dt) => {
    if (!busy) {
      wait -= dt;
      if (wait <= 0) {
        wait = 1.8 + (n % 5) * 0.2;
        const ang = n * 2.4; n += 1;
        walk({ x: fuss.x + Math.cos(ang) * FUSS_R, z: fuss.z + Math.sin(ang) * FUSS_R * 0.5 }, 0.9);
      }
    }
    upd(dt);
  };
  return a;
}

// ---- the egg: the job's own item, lying and bobbing in the shallows until she takes it. A cast member, so it is there for the glimpse; it freed what it made ------------------------
function makeEgg(actorCtx, opts, k) {
  const items = k?.session?.carry?.items;
  const at = opts.at ?? EGG;
  if (!items?.addHidden) return null; // a walk with no carry system (the den): no egg, the job goes on without one (the carry steps do their own)
  const reduced = !!actorCtx?.reducedMotion;
  let base = /** @type {number | null} */ (null), t = 0;
  const lying = () => items.list?.find((it) => it.id === EGG_ID && it.onGround) ?? null;
  const made = items.addHidden({ id: EGG_ID, kind: 'egg', x: at.x, z: at.z, label: itemLabel('egg'), mesh: items.list?.some((it) => it.id === EGG_ID) ? undefined : buildItemMesh('egg') });
  if (made?.mesh) items.placeAt(EGG_ID, at.x, at.z);
  return {
    group: { position: { x: at.x, y: 0, z: at.z } }, // (the actor API's group: the egg's own mesh is the item's)
    update(dt) {
      const it = lying();
      if (!it) { base = null; return; }
      t += dt;
      base ??= it.mesh.position.y;
      it.mesh.position.y = /** @type {number} */ (base) + (reduced ? 0 : 0.03 * Math.sin(t * 2.2));
      it.mesh.rotation.z = reduced ? 0 : 0.18 * Math.sin(t * 1.7);
    },
    dispose() { if (lying()) items.take(EGG_ID); },
  };
}

// The daily race's hoop can stand on one of the Pines' points of interest (the truce path passes two of them): out of the way for the step, back when it ends.
const hush = {
  enter(k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// ---- the finish scene ----------------------------------------------------------------------------------------------------------------
// The egg lies in the nest (the carry step put it there). The mother sits by it, the other two paddle over to the nest's edge, and all three call; a chime. Reduced motion: they are just there.
const make = (ctx, who, opts) => ctx.cast?.adopt?.(who) ?? makeDuck(ctx.actorCtx, opts);
const SIDE_2 = Object.freeze({ x: NEST.x - 1.6, z: NEST.z - 0.6 });
const SIDE_3 = Object.freeze({ x: NEST.x - 1.8, z: NEST.z + 1.2 });
function nestEnding(ctx) {
  const { reduced } = ctx;
  const mum = make(ctx, 'mum', { at: NEST_MUM, scale: 3.4 });
  const two = make(ctx, 'duck2', { at: { x: NEST.x - 3, z: NEST.z - 2.6 }, scale: 2.6 });
  const three = make(ctx, 'duck3', { at: { x: NEST.x - 3.6, z: NEST.z - 0.4 }, scale: 2.6 });
  mum.faceTo(NEST); mum.sit();
  if (reduced) for (const [d, p] of [[two, SIDE_2], [three, SIDE_3]]) { d.group.position.set(p.x, gy(ctx, p.x, p.z), p.z); d.faceTo(NEST); }
  else { two.walkTo(SIDE_2, 1.6); three.walkTo(SIDE_3, 1.6); }
  let t = 0, cheered = false;
  return {
    update(dt) {
      t += dt;
      if (!cheered && (reduced || (dist2(two.group.position, SIDE_2) < 0.2 && dist2(three.group.position, SIDE_3) < 0.2))) {
        cheered = true; mum.call(); two.call(); three.call(); two.faceTo(NEST); three.faceTo(NEST);
        ctx.cues?.play('chime', NEST, { loop: false, volume: 0.6 });
      }
      mum.update(dt); two.update(dt); three.update(dt);
      return t >= 2.6;
    },
    dispose() { mum.dispose?.(); two.dispose?.(); three.dispose?.(); },
  };
}

let registered = false;
export function registerPinesActs() {
  if (registered) return;
  registered = true;
  registerActor('pines-duck', (actorCtx, opts) => makeDuck(actorCtx, opts));
  registerActor('pines-egg', (actorCtx, opts, k) => makeEgg(actorCtx, opts, k));
  registerStepFx('pines-hush', hush);
  registerEnding('pines-nest', nestEnding);
}
