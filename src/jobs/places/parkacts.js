// =============================================================================
// PLACE JOBS, THE PARK: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerParkActs() is called once, from park.js.
// The squirrel (a critter a good deal bigger than life, a sandwich in its mouth), the chase's rings and sparkle, the sandwich it lets go of, the child's crust.
// No text anywhere: every effect is a picture or a sound. Nothing here is hurt: the squirrel only drops the sandwich and scampers off.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createCritterActor, createPersonActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { buildRings } from '../fx.js';
import { THREE, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, fanTris, freeProp, glowMesh } from './docksprops.js';
import { CROWN_HELD, HAT_HEAD, RIM, GIRL, FEATHER_COLOURS, CROWN_SLOTS, BUTTERFLY_START, HAT_AT, BENCH_WOMAN } from './parkdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */

const yawTo = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat, critter and person models face -z
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k.groundY ? k.groundY(x, z) : 0);
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const SQUIRREL_SCALE = 2; // it must read from across the lawn
/** @type {[number, number, number]} */ const MOUTH = [0, 0.115, -0.125]; // the sandwich, in the squirrel group's own frame: at the paws when it sits, under the snout when it runs
const heldNow = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.mouth?.held?.id === id;
const itemOf = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.items?.list?.find?.((it) => it.id === id) ?? null;
const unlit = (/** @type {import('three').Object3D} */ root) => root.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
function freeTree(/** @type {import('three').Object3D} */ root) {
  root.parent?.remove(root);
  root.traverse((/** @type {JobNode} */ o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {import('three').MeshStandardMaterial[]} */ ([]).concat(o.material) : []) m.dispose?.(); });
}

// What the last hunt left behind: where the squirrel was when she caught it, so the sandwich drops there (null on a resumed walk: it lies where the squirrel first ran).
const LAST = { sq: /** @type {{ x: number, z: number } | null} */ (null) };

// ---- the squirrel -----------------------------------------------------------------------------------------------
// opts: at (where it sits; y for the limb), yaw, sandwich (in its mouth), bite (how big it is drawn), from ({ x, z }: it starts the step there and runs to its place, the jump down from the limb).
function makeSquirrel(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createCritterActor(actorCtx, { type: 'squirrel', at: opts.at, yaw: opts.yaw ?? 0 });
  base.group.scale.setScalar(opts.scale ?? SQUIRREL_SCALE);
  if (opts.sandwich) {
    const bite = /** @type {import('three').Object3D} */ (buildItemMesh('sandwich'));
    bite.scale.setScalar(opts.bite ?? 0.5);
    bite.position.set(...MOUTH);
    unlit(bite);
    base.group.add(bite);
  }
  let first = !!opts.from;
  const update = base.update;
  base.update = (dt) => {
    if (first) { first = false; base.group.position.set(/** @type {NonNullable<typeof opts.from>} */ (opts.from).x, gy(k, /** @type {NonNullable<typeof opts.from>} */ (opts.from).x, /** @type {NonNullable<typeof opts.from>} */ (opts.from).z), /** @type {NonNullable<typeof opts.from>} */ (opts.from).z); } // the mover has just put it at its first spot: it jumped down from the limb
    update(dt);
  };
  return base;
}

// ---- step effects ---------------------------------------------------------------------------------------------------
// The daily race's hoop can stand right by the bench (a checkpoint at the oak's POI): out of the way for the step.
/** @typedef {{ g: import('three').Object3D | undefined; was: boolean | null; }} HushState */
/** @type {import('../../types/jobs.js').StepFx<HushState>} */
const hush = {
  enter(/** @type {JobKit} */ k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};


// The chase: a sparkle follows the squirrel, and a ring spreads and it squeaks each time it bolts (a visible "over here"); remembers where it was last.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; every: number; mode: string | null; rings: { emit(): void; update(dt: number): void; dispose(): void; }; }} ChaseState */
/** @type {import('../../types/jobs.js').StepFx<ChaseState>} */
const chase = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    LAST.sq = null;
    return { k, h, every: 0, mode: null, rings: buildRings(k.scene, () => { const s = h.moverState; return s ? { x: s.x, z: s.z } : null; }, { reduced: k.reduced, every: 1e9, lift: 0.4 }) };
  },
  exit(f) { f.rings.dispose(); },
  update(f, /** @type {number} */ dt) {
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
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; h: import('../../types/jobs.js').StepHandle; at: { x: number; z: number; }; sq: ReturnType<typeof createCritterActor>; placed: boolean; carried: boolean; t: number; base?: number; }} DropState */
/** @type {import('../../types/jobs.js').StepFx<DropState>} */
const drop = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const at = LAST.sq ?? { x: step.itemAt.x, z: step.itemAt.z };
    const cat = k.session.cat.position;
    const sq = createCritterActor(k.actorCtx, { type: 'squirrel', at, yaw: yawTo(at, cat) });
    sq.group.scale.setScalar(SQUIRREL_SCALE);
    const away = Math.max(1e-6, dist2(at, cat));
    sq.walkTo({ x: at.x + ((at.x - cat.x) / away) * 7, z: at.z + ((at.z - cat.z) / away) * 7 }, 3.4);
    return { k, step, h, at, sq, placed: false, carried: false, t: 0 };
  },
  update(f, /** @type {number} */ dt) {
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
    if (holding) f.base = undefined; // put down again it floats over the ground it is on
    if (holding && !f.carried) { f.carried = true; k.sparkle.show(`step${h.i}`, atGround(k, f.step.where, 0.4)); }
    if (!holding && f.carried) { f.carried = false; k.sparkle.hide(`step${h.i}`); } // dropped on the way (kindslive.js marks where)
  },
  exit(f) { f.sq.dispose(); },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------
// The child kneels, breaks off the crust and holds it out; it slides across to her paws. Reduced motion: the crust just lies at her paws.
function crustEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, scene } = ctx;
  const cat = session.cat.position;
  const child = ctx.cast?.adopt?.('child') ?? createPersonActor(ctx.actorCtx, { kind: 'child', at: { x: cat.x - 1.2, z: cat.z + 0.8 }, yaw: 0, dress: { sex: 'f', top: { kind: 'jumper', color: 0xe2433a }, bottom: { kind: 'shorts', color: 0x4a9ad0 }, hat: { kind: 'bobble', color: 0x8a7a5a } } });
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
  const put = (/** @type {number} */ u) => crust.position.set(hand.x + (paws.x - hand.x) * u, hand.y + (paws.y - hand.y) * u + (reduced ? 0 : 0.2 * Math.sin(u * Math.PI)), hand.z + (paws.z - hand.z) * u);
  put(reduced ? 1 : 0);
  let t = 0, waved = false, mewed = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced) {
        if (t > 0.3 && !waved) { waved = true; child.call(); }
        put(clamp01((t - 0.6) / 1.1));
        if (t > 1.7 && !mewed) { mewed = true; cues?.play('mew', cat, { loop: false, volume: 0.6 }); }
      }
      child.update(dt);
      return t >= 2.4;
    },
    stay: stayWith(ctx, { at: { x: from.x, z: from.z }, actors: [child], lift: 1.2, dist: 3 }),
    dispose() { child.dispose(); freeTree(crust); },
  };
}


// =============================================================================================================
// JOB SET B2, BATCH A: THE FEATHER CROWN AND THE STRAW HAT. The girl (a person with a crown held up: two feathers in it, three bare gaps), the feathers on the lawn and the pond shore (a puff of down
// over each), the one on the fountain rim, the old woman (a person who walks the gravel to the meadow bench), the blue butterfly (the park's critter, a good deal bigger, blue, never frightened:
// a rush only makes it hover), a trail of twinkles behind it. Nothing is hurt and nothing is caught. No text anywhere.
// =============================================================================================================
const solidMesh = (/** @type {import('../../types/jobs.js').MeshPart[]} */ parts, /** @type {string} */ name) => {
  const mesh = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  const g = new THREE.Group();
  g.name = name;
  g.userData.noMerge = true;
  g.add(mesh);
  return g;
};
const featherParts = (/** @type {number} */ color) => [
  { tris: boxTris(0.012, 0.24, 0.012), color: 0xf2eee4, at: [0, 0.12, 0] },
  { tris: fanTris([[0, 0.03], [0.065, 0.08], [0.06, 0.19], [0, 0.26], [-0.055, 0.18], [-0.06, 0.08]]), color, at: [0, 0, 0], flat: true },
];
const FEATHER_SCALE = 1.7; // a feather is a hand long: this one reads from across the lawn
const featherMesh = (/** @type {number} */ color) => { const m = solidMesh(featherParts(color), 'park-feather'); m.scale.setScalar(FEATHER_SCALE); return m; };
// the crown: a ring of twelve links, five slots round it; a slot is a bare gap (a dark notch) or a feather standing in it
function buildCrown(/** @type {number} */ filled) {
  const parts = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; parts.push({ tris: boxTris(0.075, 0.03, 0.03), color: 0xc9a25a, at: [Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13], rot: [0, -a - Math.PI / 2, 0] }); }
  for (let j = 0; j < CROWN_SLOTS; j++) {
    const a = ((j + 0.5) / CROWN_SLOTS) * Math.PI * 2, x = Math.cos(a) * 0.13, z = Math.sin(a) * 0.13;
    if (j < filled) {
      parts.push({ tris: boxTris(0.01, 0.17, 0.01), color: 0xf2eee4, at: [x, 0.1, z] });
      parts.push({ tris: boxTris(0.05, 0.11, 0.012), color: FEATHER_COLOURS[j % FEATHER_COLOURS.length], at: [x, 0.13, z], rot: [0, -a - Math.PI / 2, 0] });
    } else parts.push({ tris: boxTris(0.035, 0.03, 0.035), color: 0x54462f, at: [x, 0.02, z] });
  }
  const g = solidMesh(parts, 'park-crown');
  g.scale.setScalar(1.7);
  return g;
}

// the girl: a child (the people kit's figure) holding her crown up in front of her; setFilled(n) puts n feathers in it
function makeGirl(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const base = createPersonActor(actorCtx, { kind: 'child', at: opts.at, yaw: opts.yaw ?? 0, dress: { sex: 'f', top: { kind: 'dress', color: 0xd8a640 }, bottom: { kind: 'skirt', color: 0x8a3a4a }, hairStyle: 'pigtails', hat: { kind: 'sunhat', color: 0xe8d8a8 } } });
  /** @type {import('three').Group | null} */ let crown = null;
  const mk = (/** @type {number} */ n) => { if (crown) freeProp(crown); crown = buildCrown(n); crown.position.fromArray(CROWN_HELD.at); crown.rotation.x = CROWN_HELD.tilt; base.group.add(crown); };
  mk(opts.filled ?? 2);
  const dispose = base.dispose;
  let t = 0;
  const update = base.update;
  base.update = (dt) => {
    t += dt;
    if (crown) { const phase = base.person.look.seed * Math.PI * 2; crown.rotation.z = CROWN_HELD.tilt + 0.15 * Math.sin(t * 1.2 + phase); }
    update(dt);
  };
  base.dispose = () => { if (crown) freeProp(crown); crown = null; dispose(); };
  return Object.assign(base, { setFilled: mk });
}

// the old woman: a person who walks a way of points (walkTo({ x, z, via: [...] })): the gravel to the meadow bench
const WOMAN_ROOM = 1.5, WOMAN_WAITS = 1.2; // she never walks through the cat, and lets the butterfly get away first
function makeWoman(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createPersonActor(actorCtx, { kind: 'older', at: opts.at, yaw: opts.yaw ?? 0, dress: { sex: 'f', top: { kind: 'cardigan', color: 0x7a8a4a }, bottom: { kind: 'skirt', color: 0x3e4a66 }, hat: null, glasses: false } });
  /** @type {{ x: number, z: number }[] | null} */ let route = null;
  let leg = 0, wait = 0, halted = false, t = 0;
  const WALK = 1.8; // (a touch brisker than before: she starts later)
  const rawWalk = base.walkTo;
  // is the cat just in front of her, on the way to the next point?
  const inTheWay = (/** @type {import('../../types/jobs.js').XZ} */ g, /** @type {JobPoint} */ to) => {
    const c = k?.session?.cat?.position;
    if (!c) return false;
    const dx = c.x - g.x, dz = c.z - g.z;
    return Math.hypot(dx, dz) < WOMAN_ROOM && dx * (to.x - g.x) + dz * (to.z - g.z) > 0;
  };
  base.walkTo = (p, sp) => {
    if (p?.via?.length) { route = [...p.via, p].map((q) => ({ x: q.x, z: q.z })); leg = 0; wait = WOMAN_WAITS; halted = true; } else { route = null; rawWalk(p, sp); }
  };
  const update = base.update;
  base.update = (dt) => {
    t += dt;
    wait = Math.max(0, wait - dt);
    if (route) {
      const g = base.group.position;
      if (wait > 0 || inTheWay(g, route[leg])) { if (!halted) { halted = true; rawWalk({ x: g.x, z: g.z }, WALK); } }
      else if (halted) { halted = false; rawWalk(route[leg], WALK); }
      else if (Math.hypot(g.x - route[leg].x, g.z - route[leg].z) < 0.15) { leg += 1; if (leg < route.length) rawWalk(route[leg], WALK); else route = null; }
    }
    update(dt);
  };
  return base;
}

// the blue butterfly: the park's butterfly critter (two small wings) made big, blue and bright, a metre up. Wings beat, it bobs; act('stand') makes it circle where it hovers (round the hat);
// walkTo sends it on. It never flees: the follow mover only waits.
const BUTTER_SCALE = 6.5, BUTTER_UP = 0.16; // about 1 m up in the world, the group being 6.5 times life size
function makeButterfly(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const base = createCritterActor(actorCtx, { type: 'butterfly', at: opts.at, yaw: opts.yaw ?? 0 });
  const g = base.group;
  g.scale.setScalar(BUTTER_SCALE);
  for (const c of g.children.slice()) { g.remove(c); c.geometry?.dispose?.(); }
  const wings = [-1, 1].map((side) => {
    const w = solidMesh([{ tris: fanTris([[0, 0], [side * 0.15, 0.05], [side * 0.17, -0.03], [side * 0.09, -0.1]]), color: 0x3f8cf0, flat: true, rot: [Math.PI / 2, 0, 0] }, { tris: fanTris([[0, 0], [side * 0.07, -0.04], [side * 0.05, -0.07]]), color: 0xbfe0ff, flat: true, rot: [Math.PI / 2, 0, 0], at: [0, 0.002, 0] }], 'park-wing');
    w.userData.baseY = BUTTER_UP;
    g.add(w);
    return { w, side };
  });
  const body = solidMesh([{ tris: boxTris(0.03, 0.03, 0.12), color: 0x22304a }], 'park-butterfly-body');
  body.userData.baseY = BUTTER_UP;
  g.add(body);
  const reduced = !!actorCtx?.reducedMotion;
  let t = 0, orbit = /** @type {{ x: number, z: number, a: number } | null} */ (null);
  const walk = base.walkTo;
  base.walkTo = (p, sp) => { orbit = null; walk(p, sp); };
  const act = base.act;
  base.act = (a) => { if (a === 'stand') { orbit = { x: g.position.x, z: g.position.z, a: 0 }; } else act(a); };
  const update = base.update;
  base.update = (dt) => {
    t += dt;
    const bob = reduced ? 0 : 0.05 * Math.sin(t * 3);
    wings.forEach(({ w, side }) => { w.userData.baseY = BUTTER_UP + bob; w.rotation.z = (reduced ? 0.5 : Math.sin(t * 18) * 0.8) * side; });
    body.userData.baseY = BUTTER_UP + bob;
    update(dt);
    if (orbit) { // circling the hat, a metre out
      orbit.a += dt * (reduced ? 0 : 1.5);
      const px = g.position.x, pz = g.position.z;
      g.position.x = orbit.x + Math.cos(orbit.a) * 1.0;
      g.position.z = orbit.z + Math.sin(orbit.a) * 1.0;
      g.rotation.y = Math.atan2(g.position.x - px, g.position.z - pz) + Math.PI;
    }
  };
  return base;
}

// ---- step effects ---------------------------------------------------------------------------------------------------
// A puff of down: three small pale discs that rise and thin out over a spot, over and over (still under reduced motion).
function puffs(/** @type {import('three').Scene} */ scene, /** @type {JobPoint} */ at, /** @type {number} */ y0, /** @type {boolean} */ reduced) {
  const list = [0, 1, 2].map((i) => { const m = glowMesh(prismTris(6, 0.07, 0.01), 0xffffff, 0.75); m.userData.i = i; scene.add(m); return m; });
  return {
    list,
    update(/** @type {number} */ t) {
      list.forEach((m, i) => {
        const u = reduced ? 0.3 + i * 0.25 : (t * 0.35 + i / 3) % 1;
        m.position.set(at.x + Math.sin(i * 2.1 + u * 3) * 0.18, y0 + 0.2 + u * 0.9, at.z + Math.cos(i * 2.1) * 0.18);
        m.scale.setScalar(0.3 + Math.sin(Math.PI * u) * 1.2);
      });
    },
    dispose() { for (const m of list) freeProp(m); },
  };
}
const FEATHER_SHOWN = 2; // a feather to be found is drawn twice the size of one in the crown, and floats clear of the grass
// The two feathers in the search: each lies in the grass with a puff of down over it, twitching; one that is found is gone.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; list: { p: import('../../types/jobs.js').JobPoint; m: import('three').Group; y: number; down: { list: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>[]; update(t: number): void; dispose(): void; }; }[]; t: number; }} ParkFeathersState */
/** @type {import('../../types/jobs.js').StepFx<ParkFeathersState>} */
const parkFeathers = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const list = step.items.map((/** @type {JobPoint} */ p, /** @type {number} */ n) => {
      const y = gy(k, p.x, p.z);
      const m = featherMesh(FEATHER_COLOURS[n % FEATHER_COLOURS.length]);
      m.rotation.x = -1.25;
      m.rotation.y = n * 2.1;
      m.scale.multiplyScalar(FEATHER_SHOWN);
      m.position.set(p.x, y + 0.35, p.z);
      k.scene.add(m);
      return { p, m, y, down: puffs(k.scene, p, y, k.reduced) };
    });
    return { k, h, list, t: 0 };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    const found = f.h.s?.found;
    f.list.forEach((e, /** @type {number} */ n) => {
      const gone = !!found?.has(n);
      e.m.visible = !gone;
      for (const d of e.down.list) d.visible = !gone;
      if (gone) return;
      e.down.update(f.t);
      if (!f.k.reduced) e.m.rotation.z = 0.3 * Math.sin(f.t * 3 + n * 2);
    });
  },
  exit(f) { for (const e of f.list) { freeProp(e.m); e.down.dispose(); } },
};
// The third feather: upright on the fountain's rim, fluttering in the spray with a puff of down over it.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; m: import('three').Group; t: number; down: { list: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>[]; update(t: number): void; dispose(): void; }; }} ParkRimFeatherState */
/** @type {import('../../types/jobs.js').StepFx<ParkRimFeatherState>} */
const parkRimFeather = {
  enter(/** @type {JobKit} */ k) {
    const m = featherMesh(FEATHER_COLOURS[2]);
    m.scale.multiplyScalar(FEATHER_SHOWN);
    m.position.set(RIM.x, RIM.y + 0.3, RIM.z);
    k.scene.add(m);
    return { k, m, t: 0, down: puffs(k.scene, RIM, RIM.y + 0.3, k.reduced) };
  },
  update(f, /** @type {number} */ dt) { f.t += dt; f.down.update(f.t); if (!f.k.reduced) { f.m.rotation.z = 0.35 * Math.sin(f.t * 5); f.m.rotation.y = f.t * 0.8; } },
  exit(f) { freeProp(f.m); f.down.dispose(); },
};
// "A FEATHER IS WANTED THERE" (blind test: feathers 2 and 3 were not seen at all): over each spot still wanted a great feather stands in the air, facing her and swaying, and little feathers
// drift to it in an arc, over and over, from step.beacon.plume.from (the girl's crown) or, without it, from where she is. Spots: a search step's items (one found loses both), else the beacon's.
// (a quill with slanting barbs either side: a flat blade read as a leaf at this size)
const barb = (/** @type {number} */ side, /** @type {number} */ y, /** @type {number} */ w) => ({ tris: fanTris([[0, y], [side * w, y + 0.075], [0, y + 0.035]]), at: [0, 0, 0], flat: true });
const plumeParts = (/** @type {number} */ color) => [
  { tris: boxTris(0.014, 0.42, 0.006), color: 0xfaf6ea, at: [0, 0.13, 0] },
  ...[0.04, 0.085, 0.13, 0.175, 0.22, 0.265].flatMap((y, i) => [-1, 1].map((side) => ({ ...barb(side, y, [0.07, 0.095, 0.105, 0.095, 0.075, 0.05][i]), color }))),
  { tris: fanTris([[-0.018, 0.31], [0, 0.4], [0.018, 0.31]]), color, at: [0, 0, 0], flat: true },
];
const plumeMesh = (/** @type {number} */ color, /** @type {string} */ name) => { const m = solidMesh(plumeParts(color), name); m.scale.setScalar(FEATHER_SCALE); return m; };
export const PLUME = Object.freeze({ up: 1.6, big: 2.6, motes: 6, small: 1.3, pace: 0.22, arc: 1.4, from: 1.2 });
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; from: import('../../types/jobs.js').JobPoint | null; list: { p: import('../../types/jobs.js').JobPoint; y: number; big: import('three').Group; motes: import('three').Group[]; }[]; t: number; }} ParkPlumeState */
/** @type {import('../../types/jobs.js').StepFx<ParkPlumeState>} */
const parkPlume = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const list = (step.items ?? [step.beacon.at]).map((/** @type {JobPoint} */ p, /** @type {number} */ n) => {
      const colour = FEATHER_COLOURS[(step.items ? n : 2) % FEATHER_COLOURS.length];
      const make = (/** @type {number} */ scale, /** @type {string} */ name) => { const m = plumeMesh(colour, name); m.scale.multiplyScalar(scale); k.scene.add(m); return m; };
      return {
        p, y: p.y ?? gy(k, p.x, p.z),
        big: make(PLUME.big, 'park-plume'),
        motes: Array.from({ length: PLUME.motes }, () => make(PLUME.small, 'park-plume-drift')),
      };
    });
    return { k, h, from: step.beacon.plume?.from ?? null, list, t: 0 };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    f.t += dt;
    const from = f.from ?? cat, y0 = gy(f.k, from.x, from.z) + PLUME.from, eye = f.k.camera?.position;
    f.list.forEach((e, /** @type {number} */ n) => {
      const gone = !!f.h.s?.found?.has(n), still = f.k.reduced;
      e.big.visible = !gone;
      const top = e.y + PLUME.up;
      e.big.position.set(e.p.x, top + (still ? 0 : 0.15 * Math.sin(f.t * 2 + n)), e.p.z);
      if (eye) e.big.rotation.y = Math.atan2(eye.x - e.p.x, eye.z - e.p.z);
      e.big.rotation.z = still ? 0.35 : 0.35 + 0.25 * Math.sin(f.t * 1.7 + n * 2);
      e.motes.forEach((m, /** @type {number} */ i) => {
        m.visible = !gone;
        const u = ((still ? 0 : f.t * PLUME.pace) + (i + 0.5) / PLUME.motes) % 1;
        m.position.set(from.x + (e.p.x - from.x) * u, y0 + (top - y0) * u + Math.sin(Math.PI * u) * PLUME.arc, from.z + (e.p.z - from.z) * u);
        if (eye) m.rotation.y = Math.atan2(eye.x - m.position.x, eye.z - m.position.z);
        m.rotation.z = still ? 1 : 1.2 * Math.sin(f.t * 4 + i * 1.9);
      });
    });
  },
  exit(f) { for (const e of f.list) { freeProp(e.big); for (const m of e.motes) freeProp(m); } },
};
// A trail of twinkles behind the butterfly: the beacon's sparkle follows it, and a ring spreads each time it sets off from a wait.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; every: number; }} ParkTrailState */
/** @type {import('../../types/jobs.js').StepFx<ParkTrailState>} */
const parkTrail = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) { return { k, h, every: 0 }; },
  update(f, /** @type {number} */ dt) {
    f.every -= dt;
    const s = f.h.moverState;
    if (!s || f.every > 0) return;
    f.every = 0.4;
    f.k.sparkle.show(`step${f.h.i}`, { x: s.x, y: gy(f.k, s.x, s.z) + 1.1, z: s.z });
  },
  exit() {},
};

// Show carried feathers at the cat's mouth and grow the crown at the girl as feathers are collected.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; girl: unknown; featherMesh: import('three').Object3D | null; lastFilled: number; }} ParkCarryingState */
/** @type {import('../../types/jobs.js').StepFx<ParkCarryingState>} */
const parkCarrying = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const girl = h.actors.get('girl') ?? null;
    const featherMesh = /** @type {import('three').Object3D | null} */ (null);
    return { k, h, girl, featherMesh, lastFilled: 2 };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    const found = f.h.s?.found?.size ?? 0;
    const totalFeathers = 2; // steps 2-3 collect feathers
    const filled = 2 + found; // start with 2, add found feathers
    // Update the crown at the girl to show progress
    if (f.girl && filled !== f.lastFilled && filled <= CROWN_SLOTS) {
      f.lastFilled = filled;
      const girlActor = /** @type {{ setFilled?: (n: number) => void }} */ (f.girl);
      girlActor.setFilled?.(filled);
    }
    // Show a feather at the cat's mouth if any feathers are carried
    if (found > 0) {
      const catPos = f.k.session?.cat?.position;
      if (catPos) {
        if (!f.featherMesh) {
          const color = FEATHER_COLOURS[(1 + found - 1) % FEATHER_COLOURS.length];
          f.featherMesh = featherMesh(color);
          f.featherMesh.name = 'park-carrying-feather'; // different name to avoid conflict with search feathers
          f.featherMesh.scale.multiplyScalar(0.8);
          unlit(f.featherMesh);
          f.k.scene.add(f.featherMesh);
        }
        // Position at cat's mouth (using the MOUTH offset from squirrel, adapted for cat)
        const mouthOffset = [0, 0.115, -0.125];
        f.featherMesh.position.set(catPos.x + mouthOffset[0], catPos.y + mouthOffset[1], catPos.z + mouthOffset[2]);
        f.featherMesh.rotation.x = -1.25;
        f.featherMesh.rotation.y = (found * 2.1) % (Math.PI * 2);
      }
    } else if (f.featherMesh) {
      freeProp(f.featherMesh);
      f.featherMesh = null;
    }
  },
  exit(f) { if (f.featherMesh) freeProp(f.featherMesh); },
};

// ---- the finishes ---------------------------------------------------------------------------------------------------
// The crown: the girl puts the three feathers in (five stand round it now), holds it up and waves; a soft chime.
function crownEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues } = ctx;
  const cat = session.cat.position;
  const girl = ctx.cast?.adopt?.('girl') ?? null;
  girl?.faceTo?.(cat);
  girl?.setFilled?.(CROWN_SLOTS);
  cues?.play?.('chime', { x: GIRL.x, y: 1, z: GIRL.z }, { loop: false, volume: 0.6 });
  let t = 0, waved = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (t > 0.5 && !waved && !reduced) { waved = true; girl?.call?.(); }
      girl?.update?.(dt);
      return t >= (reduced ? 1.4 : 2.4);
    },
    stay: stayWith(ctx, { at: GIRL, actors: [girl], lift: 1.5, dist: 3.2 }),
    dispose() { girl?.dispose?.(); },
  };
}
// The hat: it is on the old woman's head, she waves, and the butterfly dances off down the meadow and is gone.
function hatEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues } = ctx;
  const cat = session.cat.position;
  const woman = ctx.cast?.adopt?.('woman') ?? null;
  const fly = ctx.cast?.adopt?.('butterfly') ?? null;
  session.carry?.items?.take?.('park-hat');
  /** @type {import('three').Object3D | null} */ let hat = null;
  if (woman?.group) {
    hat = /** @type {import('three').Object3D} */ (buildItemMesh('hat'));
    unlit(hat);
    hat.position.fromArray(HAT_HEAD);
    woman.group.add(hat);
    woman.faceTo?.(cat);
  }
  cues?.play?.('chime', { x: BENCH_WOMAN.x, y: 1.4, z: BENCH_WOMAN.z }, { loop: false, volume: 0.6 });
  fly?.walkTo?.({ x: HAT_AT.x + 9, z: HAT_AT.z - 4 }, 2.4);
  let t = 0, waved = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (t > 0.5 && !waved && !reduced) { waved = true; woman?.call?.(); }
      woman?.update?.(dt);
      fly?.update?.(dt);
      if (fly && t > 1.8) fly.group.visible = false;
      return t >= (reduced ? 1.4 : 2.4);
    },
    stay: stayWith(ctx, { at: BENCH_WOMAN, actors: [woman], lift: 1.7, dist: 3.4, height: 1.6 }),
    dispose() { if (hat) freeProp(hat); woman?.dispose?.(); fly?.dispose?.(); },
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
  registerActor('park-girl', makeGirl);
  registerActor('park-woman', makeWoman);
  registerActor('park-butterfly', makeButterfly);
  registerStepFx('park-feathers', parkFeathers);
  registerStepFx('park-rimfeather', parkRimFeather);
  registerStepFx('park-carrying', parkCarrying);
  registerStepFx('park-trail', parkTrail);
  registerStepFx('park-plume', parkPlume);
  registerEnding('park-crown', crownEnding);
  registerEnding('park-hat', hatEnding);
}
