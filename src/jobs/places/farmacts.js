// =============================================================================
// PLACE JOBS, THE FARM: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerFarmActs() is called once, from farm.js.
// The lost kitten (a small tabby that sits in the wheat), the three tufts of wheat that sway (one harder), the daily race's hoop put out of the way, and the finish:
// the barn cat walks back to her nest with the kitten and they curl up. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { createCatActor } from '../actors.js';
import { geometry } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { SPOTS, NEST, NEST_KITTEN, HAYLOFT, MUM, MUM_COAT } from './farmdata.js';

const gy = (k, x, z) => (k.groundY ? k.groundY(x, z) : 0);
const KITTEN_SCALE = 0.6; // the carried kitten (itemmeshes.js) is a tabby at this scale: the picture does not change when she picks it up

// ---- the kitten -----------------------------------------------------------------------------------------------------
// A small tabby that sits in the wheat and mews when told to call. The kitten the cat picks up is the carry item (itemmeshes.js): the same tabby at the same size.
function makeKitten(actorCtx, opts) {
  const base = createCatActor(actorCtx, { breed: 'tabby', scale: opts.scale ?? KITTEN_SCALE, at: opts.at, yaw: opts.yaw ?? 0, name: 'farm-kitten' });
  base.sit();
  return base;
}

// ---- step effects ---------------------------------------------------------------------------------------------------
// The daily race's hoop can stand at the barn doors (a checkpoint at the barn's POI): out of the way for the step.
const hush = {
  enter(k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// One tuft: a bunch of tall pale stalks (little three-sided spikes leaning a little), one mesh, standing at (0, 0, 0).
function tuftGeometry(seed) {
  const pos = [], idx = [];
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2, r = 0.1 + rnd() * 0.4, h = 2.0 + rnd() * 0.6, lean = (rnd() - 0.5) * 0.3;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, o = pos.length / 3;
    for (let j = 0; j < 3; j++) { const b = (j / 3) * Math.PI * 2; pos.push(cx + Math.cos(b) * 0.045, 0, cz + Math.sin(b) * 0.045); }
    pos.push(cx + lean, h, cz + lean * 0.5);
    idx.push(o, o + 1, o + 3, o + 1, o + 2, o + 3, o + 2, o, o + 3);
  }
  return geometry(pos, idx);
}

// Three tufts of wheat sway in the field, one much harder: the one with the kitten in it (step.items[0]). Still, but a little taller, under reduced motion.
const wheat = {
  enter(k, step) {
    const real = step.items[0];
    const material = litMaterial(0xfff1b8);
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
  update(f, dt) {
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
function nuzzleEnding(ctx) {
  const { reduced, session, cues, actorCtx } = ctx;
  const flags = session.areaData?.jobFlags;
  const mum = ctx.cast?.adopt?.('mum') ?? createCatActor(actorCtx, { breed: 'tabby', coat: MUM_COAT, scale: 1.15, at: { x: MUM.x, y: MUM.y, z: MUM.z }, name: 'Barn cat' });
  ctx.session.carry?.items?.take?.('farm-kitten'); // the kitten she set down is the barn cat's again
  const cat = session.cat.position;
  const kitten = createCatActor(actorCtx, { breed: 'tabby', scale: KITTEN_SCALE, at: { x: cat.x + 0.5, y: HAYLOFT.y, z: cat.z + 0.3 }, name: 'farm-kitten' });
  const lie = () => { mum.group.position.set(NEST.x, NEST.y, NEST.z); kitten.group.position.set(NEST_KITTEN.x, NEST_KITTEN.y, NEST_KITTEN.z); mum.faceTo(HAYLOFT); kitten.faceTo(mum.group.position); mum.sit(); kitten.sit(); };
  if (reduced) lie();
  else { mum.walkTo(NEST, 3.0); kitten.walkTo(NEST_KITTEN, 2.6); } // a brisk trot home: 5.6 m in under 2 s
  let t = 0, mewed = false, settled = reduced;
  return {
    update(dt) {
      t += dt;
      mum.update(dt);
      kitten.update(dt);
      const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 0.05;
      if (!settled && near(mum.group.position, NEST) && near(kitten.group.position, NEST_KITTEN)) { settled = true; lie(); }
      if (settled && !mewed && t > 1) { mewed = true; cues?.play('mew', NEST, { loop: false, volume: 0.6 }); }
      return settled && t >= 2.1;
    },
    dispose() { mum.dispose(); kitten.dispose(); if (flags) flags.nest = false; },
  };
}

let registered = false;
export function registerFarmActs() {
  if (registered) return;
  registered = true;
  registerActor('farm-kitten', makeKitten);
  registerStepFx('farm-hush', hush);
  registerStepFx('farm-wheat', wheat);
  registerEnding('farm-nuzzle', nuzzleEnding);
}
