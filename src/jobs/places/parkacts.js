// =============================================================================
// PLACE JOBS, THE PARK: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerParkActs() is called once, from park.js.
// The squirrel (a critter a good deal bigger than life, a sandwich in its mouth), the chase's rings and sparkle, the sandwich it lets go of, the child's crust.
// No text anywhere: every effect is a picture or a sound. Nothing here is hurt: the squirrel only drops the sandwich and scampers off.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { createCritterActor, createPersonActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { buildRings } from '../fx.js';

const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat, critter and person models face -z
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (k, x, z) => (k.groundY ? k.groundY(x, z) : 0);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const SQUIRREL_SCALE = 2; // it must read from across the lawn
/** @type {[number, number, number]} */ const MOUTH = [0, 0.1, -0.15]; // the sandwich, in the squirrel group's own frame: at the snout
const heldNow = (k, id) => k.session?.carry?.mouth?.held?.id === id;
const itemOf = (k, id) => k.session?.carry?.items?.list?.find?.((it) => it.id === id) ?? null;
const unlit = (root) => root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
function freeTree(root) {
  root.parent?.remove(root);
  root.traverse((o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {import('three').MeshStandardMaterial[]} */ ([]).concat(o.material) : []) m.dispose?.(); });
}

// What the last hunt left behind: where the squirrel was when she caught it, so the sandwich drops there (null on a resumed walk: it lies where the squirrel first ran).
const LAST = { sq: /** @type {{ x: number, z: number } | null} */ (null) };

// ---- the squirrel -----------------------------------------------------------------------------------------------
// opts: at (where it sits; y for the limb), yaw, sandwich (in its mouth), from ({ x, z }: it starts the step there and runs to its place, the jump down from the limb).
function makeSquirrel(actorCtx, opts, k) {
  const base = createCritterActor(actorCtx, { type: 'squirrel', at: opts.at, yaw: opts.yaw ?? 0 });
  base.group.scale.setScalar(opts.scale ?? SQUIRREL_SCALE);
  if (opts.sandwich) {
    const bite = /** @type {import('three').Object3D} */ (buildItemMesh('sandwich'));
    bite.scale.setScalar(0.5);
    bite.position.set(...MOUTH);
    unlit(bite);
    base.group.add(bite);
  }
  let first = !!opts.from;
  const update = base.update;
  base.update = (dt) => {
    if (first) { first = false; base.group.position.set(opts.from.x, gy(k, opts.from.x, opts.from.z), opts.from.z); } // the mover has just put it at its first spot: it jumped down from the limb
    update(dt);
  };
  return base;
}

// ---- step effects ---------------------------------------------------------------------------------------------------
// The daily race's hoop can stand right by the bench (a checkpoint at the oak's POI): out of the way for the step.
const hush = {
  enter(k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// The chase: a sparkle follows the squirrel, and a ring spreads and it squeaks each time it bolts (a visible "over here"); remembers where it was last.
const chase = {
  enter(k, step, h) {
    LAST.sq = null;
    return { k, h, every: 0, mode: null, rings: buildRings(k.scene, () => { const s = h.moverState; return s ? { x: s.x, z: s.z } : null; }, { reduced: k.reduced, every: 1e9, lift: 0.4 }) };
  },
  exit(f) { f.rings.dispose(); },
  update(f, dt) {
    f.every -= dt;
    f.rings.update(dt);
    const s = f.h.moverState;
    if (!s) return;
    LAST.sq = { x: s.x, z: s.z };
    if (s.mode === 'bolt' && f.mode !== 'bolt') { f.rings.emit(); f.k.cues?.play('squeak', { x: s.x, z: s.z }, { loop: false }); }
    f.mode = s.mode;
    if (f.every <= 0) { f.every = 0.4; f.k.sparkle.show(`step${f.h.i}`, atGround(f.k, s)); }
  },
};

// The sandwich lands where the squirrel was caught and the squirrel scampers off, unharmed. Until it is picked up the sparkle marks it; once it is in
// her mouth the sparkle goes to the bench.
const drop = {
  enter(k, step, h) {
    const at = LAST.sq ?? { x: step.itemAt.x, z: step.itemAt.z };
    const cat = k.session.cat.position;
    const sq = createCritterActor(k.actorCtx, { type: 'squirrel', at, yaw: yawTo(at, cat) });
    sq.group.scale.setScalar(SQUIRREL_SCALE);
    const away = Math.max(1e-6, dist2(at, cat));
    sq.walkTo({ x: at.x + ((at.x - cat.x) / away) * 7, z: at.z + ((at.z - cat.z) / away) * 7 }, 3.4);
    return { k, step, h, at, sq, placed: false, carried: false, t: 0 };
  },
  update(f, dt) {
    f.t += dt;
    const { k, h } = f;
    f.sq.update(dt);
    if (f.t > 2.2 && f.sq.group.visible) f.sq.group.visible = false;
    if (!f.placed && h.itemId) {
      f.placed = true;
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, f.at.x, f.at.z);
      k.sparkle.show(`step${h.i}`, atGround(k, f.at));
    }
    const it = itemOf(k, h.itemId);
    if (it?.mesh && !heldNow(k, h.itemId) && f.placed) { // the sandwich floats and turns a little until it is picked up
      f.base ??= it.mesh.position.y;
      it.mesh.position.y = f.base + 0.3 + (k.reduced ? 0 : 0.06 * Math.sin(f.t * 3));
      if (!k.reduced) it.mesh.rotation.y += dt * 1.6;
    }
    const holding = h.itemId && heldNow(k, h.itemId);
    if (holding && !f.carried) { f.carried = true; k.sparkle.show(`step${h.i}`, atGround(k, f.step.where, 0.4)); }
    if (!holding && f.carried) { f.carried = false; k.sparkle.show(`step${h.i}`, atGround(k, f.at)); } // dropped on the way
  },
  exit(f) { f.sq.dispose(); },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------
// The child kneels, breaks off the crust and holds it out; it slides across to her paws. Reduced motion: the crust just lies at her paws.
function crustEnding(ctx) {
  const { reduced, session, cues, scene } = ctx;
  const cat = session.cat.position;
  const child = ctx.cast?.adopt?.('child') ?? createPersonActor(ctx.actorCtx, { kind: 'child', at: { x: cat.x - 1.2, z: cat.z + 0.8 }, yaw: 0 });
  const from = { x: child.group.position.x, y: child.group.position.y, z: child.group.position.z };
  child.faceTo(cat);
  child.lookAt({ x: cat.x, y: cat.y + 0.3, z: cat.z });
  child.sit(); // kneels
  const dx = cat.x - from.x, dz = cat.z - from.z, len = Math.max(1e-6, Math.hypot(dx, dz));
  const hand = { x: from.x + (dx / len) * 0.4, y: from.y + 0.45, z: from.z + (dz / len) * 0.4 };
  const paws = { x: cat.x - (dx / len) * 0.5, y: ctx.groundY(cat.x, cat.z) + 0.05, z: cat.z - (dz / len) * 0.5 };
  ctx.session.carry?.items?.take?.('park-sandwich'); // the sandwich she set down is the child's again
  const crust = /** @type {import('three').Object3D} */ (buildItemMesh('sandwich'));
  crust.scale.setScalar(0.9);
  crust.scale.x *= 0.5; // half of it
  unlit(crust);
  scene.add(crust);
  const put = (u) => crust.position.set(hand.x + (paws.x - hand.x) * u, hand.y + (paws.y - hand.y) * u + (reduced ? 0 : 0.2 * Math.sin(u * Math.PI)), hand.z + (paws.z - hand.z) * u);
  put(reduced ? 1 : 0);
  let t = 0, waved = false, mewed = false;
  return {
    update(dt) {
      t += dt;
      if (!reduced) {
        if (t > 0.3 && !waved) { waved = true; child.call(); }
        put(clamp01((t - 0.6) / 1.1));
        if (t > 1.7 && !mewed) { mewed = true; cues?.play('mew', cat, { loop: false, volume: 0.6 }); }
      }
      child.update(dt);
      return t >= 2.4;
    },
    dispose() { child.dispose(); freeTree(crust); },
  };
}

let registered = false;
export function registerParkActs() {
  if (registered) return;
  registered = true;
  registerActor('park-squirrel', makeSquirrel);
  registerStepFx('park-hush', hush);
  registerStepFx('park-chase', chase);
  registerStepFx('park-drop', drop);
  registerEnding('park-crust', crustEnding);
}
