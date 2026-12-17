// =============================================================================
// PLACE JOBS, THE FARM: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerFarmActs() is called once, from farm.js.
// The lost kitten (a small tabby that sits in the wheat), the three tufts of wheat that sway (one harder), the daily race's hoop put out of the way, and the finish:
// the barn cat walks back to her nest with the kitten and they curl up. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { cuddle } from '../cuddle.js';
import { stayWith, shotView } from '../stay.js';
import { createCatActor } from '../actors.js';
import { geometry } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { SPOTS, NEST, NEST_KITTEN, HAYLOFT, MUM_LOFT, MUM_COAT } from './farmdata.js';
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').XZ} XZ */

const gy = (/** @type {import('../../types/jobs.js').Grounded} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k.groundY ? k.groundY(x, z) : 0);
const KITTEN_SCALE = 0.6; // the carried kitten (itemmeshes.js) is a tabby at this scale: the picture does not change when she picks it up

// ---- the kitten -----------------------------------------------------------------------------------------------------
// A small tabby that sits in the wheat and mews when told to call. The kitten the cat picks up is the carry item (itemmeshes.js): the same tabby at the same size.
function makeKitten(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const base = createCatActor(actorCtx, { breed: 'tabby', scale: opts.scale ?? KITTEN_SCALE, at: opts.at, yaw: opts.yaw ?? 0, name: 'farm-kitten' });
  base.sit();
  return base;
}

// ---- the barn cat -----------------------------------------------------------------------------------------------------
// She waits where she is put until the child comes within LEAD_START metres, then trots along `routes.<name>` when told to walk to a point that names one ({ ..., route }),
// stopping to look back (and sitting still) whenever the child is more than LEAD_FAR behind; at the end of a route she faces `gaze` and calls now and then. A walk to a
// point with no route is a plain walk. She is never in a hurry for the child and never frightened of her.
const LEAD_START = 16, LEAD_FAR = 9, LEAD_SPEED = 2.3, CALL_EVERY = 3.2;
function makeMum(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createCatActor(actorCtx, { breed: 'tabby', coat: MUM_COAT, scale: 1.15, at: opts.at, yaw: opts.yaw ?? 0, name: 'Barn cat' });
  const baseWalk = base.walkTo, update = base.update;
  let route = /** @type {{ x: number, z: number }[] | null} */ (null), waits = false, leg = 0, going = false, paused = false, ended = false, t = 0, lastCall = 0;
  const pos = base.group.position;
  const catAt = () => k?.session?.cat?.position ?? null;
  const far = (/** @type {import('../../types/jobs.js').XZ | null | undefined} */ c, /** @type {number} */ lim) => !!c && Math.hypot(c.x - pos.x, c.z - pos.z) > lim;
  base.walkTo = (p, speed) => {
    const list = p?.route ? opts.routes?.[p.route] : null;
    if (!list) { baseWalk(p, speed); return; }
    route = list; leg = 0; going = false; paused = true; ended = false;
    waits = p.route === 'edge'; // the lane's walk waits for the child; the trot to the stair does not
    if (!waits) { paused = false; going = true; baseWalk(/** @type {{ x: number, z: number }[]} */ (route)[0], 2.8); }
  };
  base.update = (dt) => {
    t += dt;
    const c = catAt();
    if (route && !ended) {
      if (waits) {
        if (!going) { if (!far(c, LEAD_START)) { going = true; paused = false; baseWalk(route[0], LEAD_SPEED); } else if (c) base.lookAt(c); }
        else if (far(c, LEAD_FAR) && !paused) { paused = true; base.sit(); if (c) { base.lookAt({ x: c.x, y: c.y + 0.3, z: c.z }); base.faceTo(c); } }
        else if (!far(c, LEAD_FAR - 2) && paused) { paused = false; base.lookAt(null); baseWalk(route[leg], LEAD_SPEED); }
      }
      if (going && !paused && Math.hypot(route[leg].x - pos.x, route[leg].z - pos.z) < 0.15) {
        if (leg + 1 < route.length) { leg += 1; baseWalk(route[leg], waits ? LEAD_SPEED : 2.8); } else { ended = true; base.faceTo(opts.gaze ?? route[leg]); lastCall = t; base.call(); }
      }
    } else if (ended && t - lastCall > CALL_EVERY) { lastCall = t; base.call(); }
    update(dt);
  };
  return base;
}

// ---- step effects ---------------------------------------------------------------------------------------------------
// The daily race's hoop can stand at the barn doors (a checkpoint at the barn's POI): out of the way for the step.
/** @typedef {{ g: import('three').Object3D | undefined; was: boolean | null; }} HushState */
/** @type {import('../../types/jobs.js').StepFx<HushState>} */
const hush = {
  enter(/** @type {JobKit} */ k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// One tuft: a bunch of tall pale stalks (little three-sided spikes leaning a little), one mesh, standing at (0, 0, 0).
function tuftGeometry(/** @type {number} */ seed) {
  const pos = [], idx = [];
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2, r = 0.1 + rnd() * 0.6, h = 2.4 + rnd() * 0.8, lean = (rnd() - 0.5) * 0.3;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, o = pos.length / 3;
    for (let j = 0; j < 3; j++) { const b = (j / 3) * Math.PI * 2; pos.push(cx + Math.cos(b) * 0.09, 0, cz + Math.sin(b) * 0.09); }
    pos.push(cx + lean, h, cz + lean * 0.5);
    idx.push(o, o + 1, o + 3, o + 1, o + 2, o + 3, o + 2, o, o + 3);
  }
  return geometry(pos, idx);
}

// Three tufts of wheat sway in the field, one much harder: the one with the kitten in it (step.items[0]). Still, but a little taller, under reduced motion.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; list: { mesh: import('three').Mesh; real: boolean; phase: number; }[]; material: import('three').Material; t: number; }} WheatState */
/** @type {import('../../types/jobs.js').StepFx<WheatState>} */
const wheat = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const real = step.items[0];
    const material = litMaterial(0xfffbe0, { side: THREE.DoubleSide });
    const list = SPOTS.map((p, i) => {
      const mesh = new THREE.Mesh(tuftGeometry(11 + i * 7), material);
      mesh.position.set(p.x, gy(k, p.x, p.z), p.z);
      mesh.name = 'farm-wheat';
      mesh.castShadow = false; mesh.userData.noCast = true; mesh.userData.noMerge = true;
      k.scene.add(mesh);
      return { mesh, real: Math.hypot(p.x - real.x, p.z - real.z) < 0.5, phase: i * 2.1 };
    });
    return { k, list, material, t: 0 };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    for (const w of f.list) {
      const amp = w.real ? 0.2 : 0.07;
      w.mesh.rotation.z = f.k.reduced ? (w.real ? 0.1 : 0) : Math.sin(f.t * (w.real ? 3.2 : 1.7) + w.phase) * amp;
      w.mesh.rotation.x = f.k.reduced ? 0 : Math.cos(f.t * (w.real ? 2.6 : 1.3) + w.phase) * amp * 0.6;
    }
  },
  exit(f) {
    for (const w of f.list) { w.mesh.parent?.remove(w.mesh); w.mesh.geometry.dispose(); }
    f.material.dispose?.();
  },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------
// The barn cat walks back to her nest, the kitten trotting at her side, and they curl up in the hay: the nest's own cat and orange kitten take over as the scene ends
// (the hayloft's own pair, which sat out the job walk, come back with jobFlags.nest cleared). Reduced motion: they are already lying there.
function nuzzleEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, actorCtx } = ctx;
  const flags = session.areaData?.jobFlags;
  const mum = createCatActor(actorCtx, { breed: 'tabby', coat: MUM_COAT, scale: 1.15, at: { x: MUM_LOFT.x, y: MUM_LOFT.y, z: MUM_LOFT.z }, name: 'Barn cat' }); // she has gone up the bales ahead of the child: she is in the loft
  ctx.session.carry?.items?.take?.('farm-kitten'); // the kitten she set down is the barn cat's again
  const cat = session.cat.position;
  const kitten = createCatActor(actorCtx, { breed: 'tabby', scale: KITTEN_SCALE, at: { x: cat.x + 0.5, y: HAYLOFT.y, z: cat.z + 0.3 }, name: 'farm-kitten' });
  const lie = () => { mum.group.position.set(NEST.x, NEST.y, NEST.z); kitten.group.position.set(NEST_KITTEN.x, NEST_KITTEN.y, NEST_KITTEN.z); mum.faceTo(HAYLOFT); kitten.faceTo(mum.group.position); mum.sit(); kitten.sit(); };
  if (reduced) lie();
  else { mum.walkTo(NEST, 3.0); kitten.walkTo(NEST_KITTEN, 2.6); } // a brisk trot home: 5.6 m in under 2 s
  let t = 0, mewed = false, settled = reduced, cuddling = /** @type {((dt: number) => void) | null} */ (null);
  // once home, the cuddle in the hay takes over (cuddle.js) and they stay there; the loft's own pair sit out until the walk ends
  // seen from the side of the two, so her back never hides the kitten (the side shotView finds open)
  const open = shotView(ctx, NEST, { dist: 2.2, height: 0.9 }), len = Math.hypot(NEST_KITTEN.x - NEST.x, NEST_KITTEN.z - NEST.z) || 1, ax = -(NEST_KITTEN.z - NEST.z) / len, az = (NEST_KITTEN.x - NEST.x) / len;
  const way = ax * open.x + az * open.z < 0 ? -1 : 1;
  const stay = stayWith(ctx, { at: NEST, view: { x: ax * way, z: az * way }, actors: [mum, kitten], cheer: () => {}, every: 4, lift: 0.55, dist: 2.2, height: 0.9, seconds: 6, hold: () => { if (flags) /** @type {Record<string, unknown>} */ (flags).nest = true; }, tick: (dt) => tick(dt) });
  const tick = (/** @type {number} */ dt) => {
    const near = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z) < 0.05;
    if (!settled && near(mum.group.position, NEST) && near(kitten.group.position, NEST_KITTEN)) { settled = true; lie(); }
    if (!settled) return;
    cuddling ??= cuddle(mum.group, kitten.group, { at: NEST_KITTEN, view: stay.view, reduced, stayPut: true, purr: () => stay.purr() });
    cuddling(dt);
  };
  return {
    stay,
    update(/** @type {number} */ dt) {
      t += dt;
      mum.update(dt);
      kitten.update(dt);
      tick(dt);
      if (settled && !mewed && t > 1) { mewed = true; cues?.play('mew', NEST, { loop: false, volume: 0.6 }); }
      return settled && t >= 2.1;
    },
    dispose() { mum.dispose(); kitten.dispose(); if (flags) /** @type {Record<string, unknown>} */ (flags).nest = false; },
  };
}

let registered = false;
export function registerFarmActs() {
  if (registered) return;
  registered = true;
  registerActor('farm-kitten', makeKitten);
  registerActor('farm-mum', makeMum);
  registerStepFx('farm-hush', hush);
  registerStepFx('farm-wheat', wheat);
  registerEnding('farm-nuzzle', nuzzleEnding);
}
