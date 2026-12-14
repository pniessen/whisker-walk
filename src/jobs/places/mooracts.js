// =============================================================================
// PLACE JOBS, THE MOOR: STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerMoorActs() is called once, from moor.js.
// The lost young cat's job adds no static geometry and no actor types: the warrior and the apprentice are plain cat actors in GaleClan's coats (the job's cast), and the clan's own seated cats
// are left exactly as they are. The skylark and the warren (further down) bring a lark, two lookout rabbits, the little ones and two gorse clumps. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerStepFx, registerActor } from '../kindslive.js';
import { THREE, buildCritter, litMaterial } from '../tools.js';
import { birdVariant } from '../props.js';
import { bake, boxTris, prismTris, glowMesh, freeProp } from './docksprops.js';
import { registerEnding } from '../shared.js';
import { cuddle } from '../cuddle.js';
import { stayWith } from '../stay.js';
import { createCatActor } from '../actors.js';
import { keepClear } from '../fx.js';
import { COATS, HOME, WARRIOR_HOME, SPAWN, WARRIOR_AT, STOP_A, STOP_B, BOULDER, WARREN_MID, WARREN_COVER, WARREN_EDGE, WATCH_SPOT } from './moordata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */

const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx.groundY ? ctx.groundY(x, z) : 0);

// The daily race's hoop can stand on one of the Moor's nine points of interest, right by the guide's path: out of the way for the step, back when it ends (as the Park's).
/** @typedef {{ g: import('three').Object3D | undefined; was: boolean | null; }} HushState */
/** @type {import('../../types/jobs.js').StepFx<HushState>} */
const hush = {
  enter(/** @type {JobKit} */ k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// ---- the first stretch is the guide's alone ---------------------------------------------------------------------------------------------------
// Steps 1 and 2: no stray and no roaming clan cat stands on the way from the spawn to the second stop (a bystander there is taken for the cat to follow); eased away, put back after.
const stretch = (() => {
  const pts = [SPAWN, WARRIOR_AT, STOP_A, STOP_B], out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(dist2(a, b) / 6));
    for (let j = 0; j < n; j++) out.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n });
  }
  out.push({ x: STOP_B.x, z: STOP_B.z });
  return out;
})();
/** @typedef {{ update(dt: number): void; exit(): void; }} ClearWayState */
/** @type {import('../../types/jobs.js').StepFx<ClearWayState>} */
const clearWay = {
  enter(/** @type {JobKit} */ k) { const f = keepClear(k, stretch, { radius: 20, speed: 6 }); f.update(2); return f; }, // (at once: the job starts behind the glimpse, so nobody is seen to move),
  update(f, /** @type {number} */ dt) { f.update(dt); },
  exit(f) { f.exit(); },
};

// The young cat is seen and heard only from the tor's top (step 4): out of the picture, silent, for the first three steps (she is a cast cat, there from the glimpse on).
/** @typedef {{ g: import('three').Object3D | undefined; was: boolean | null; }} YoungAwayState */
/** @type {import('../../types/jobs.js').StepFx<YoungAwayState>} */
const youngAway = {
  enter(/** @type {JobKit} */ k) { const g = k.cast?.actors?.get('young')?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// ---- the finish scene -------------------------------------------------------------------------------------------------------------------
// The apprentice trots up to the warrior, who touches noses with her and sits beside her, and both look at the cat. Reduced motion: they are just there, side by side.
const make = (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx, /** @type {string} */ who, /** @type {PlaceOpts} */ opts) => ctx.cast?.adopt?.(who) ?? createCatActor(ctx.actorCtx, { breed: 'tabby', yaw: 0, ...opts });
function homeEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session } = ctx;
  const cat = session.cat.position;
  const warrior = make(ctx, 'guide', { coat: COATS.guide, scale: 1.1, at: WARRIOR_HOME });
  const young = make(ctx, 'young', { coat: COATS.young, scale: 1.15, at: { x: HOME.x, z: HOME.z } });
  const w = warrior.group.position, a = young.group.position;
  const side = { x: w.x - 0.9, z: w.z + 0.2 }; // where she stops, by the warrior's shoulder
  warrior.act('stand'); warrior.faceTo(a); warrior.lookAt({ x: a.x, y: 0.4, z: a.z });
  if (reduced) { young.group.position.set(side.x, gy(ctx, side.x, side.z), side.z); young.faceTo(cat); young.sit(); warrior.faceTo(cat); warrior.sit(); } else { if (dist2(a, side) > 5) young.group.position.set(side.x, gy(ctx, side.x, side.z), side.z); young.walkTo(side, 2.2); } // (a partner's last step: she may be far off)
  let t = 0, met = false, cuddling = /** @type {((dt: number) => void) | null} */ (null);
  // she trots up, they touch noses, then the warrior washes her, nuzzles her and curls round her, and there they stay (cuddle.js)
  const stay = stayWith(ctx, { at: side, actors: [warrior, young], cheer: () => {}, every: 4, lift: 0.6, seconds: 6, tick: (dt) => tick(dt) });
  const tick = (/** @type {number} */ dt) => {
    if (!met && (reduced || dist2(a, side) < 0.15)) {
      met = true; young.sit();
      cuddling = cuddle(warrior.group, young.group, { at: { x: side.x, y: a.y, z: side.z }, view: stay.view, reduced, purr: () => stay.purr() });
      ctx.cues?.play('mew', side, { loop: false, volume: 0.6 });
    }
    cuddling?.(dt);
  };
  return {
    stay,
    update(/** @type {number} */ dt) { t += dt; warrior.update(dt); young.update(dt); tick(dt); return t >= 2.6; },
    dispose() { warrior.dispose?.(); young.dispose?.(); },
  };
}

// ---- the skylark (moor-skylark) ---------------------------------------------------------------------------------------------
// A sandy bird with a crest, a pale breast and white tail edges, bigger than life. It stands on the ground (or at the height walkTo's `y` / `lift` names), flits low when it moves and,
// when it sings (act 'call'), spirals up and comes down again. Reduced motion: no spiral, bob or wing beat.
const WING_Y = 0.28; // the wings' hinge inside the bird's own group
const LARK_SCALE = 3.8, LARK_FLY = 0.7, SING = 1.4, SING_RISE = 1.8, SING_EVERY = 3;
const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the models face -z
function makeLark(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? { x: 0, z: 0 };
  const group = new THREE.Group();
  group.name = 'moor-lark';
  group.userData.noMerge = true;
  group.userData.jobWho = 'lark';
  const body = new THREE.Group();
  const bird = birdVariant({ body: 0xc2a06a, belly: 0xfaf3df, crest: true, scale: LARK_SCALE });
  const tail = glowMesh([-1, 1].flatMap((s) => boxTris(0.03, 0.015, 0.2).map((t) => t.map(([x, y, z]) => [x + s * 0.07, y, z]))), 0xffffff, 1);
  tail.geometry.translate(0, 0.26, 0.3);
  const wings = [-1, 1].map((side) => {
    const w = glowMesh(boxTris(0.24, 0.02, 0.12), 0xa88650, 0.97);
    w.position.set(side * 0.24, WING_Y, 0.03);
    body.add(w);
    return { w, side };
  });
  body.add(bird, tail);
  group.add(body);
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 3, rest = 0, lift = 0, sing = 0, since = 0, t = 0, disposed = false;
  const face = (/** @type {JobPoint} */ q) => { if (q && Math.hypot(q.x - p.x, q.z - p.z) > 0.05) group.rotation.y = yawTo(p.x, p.z, q.x, q.z); };
  const actor = {
    group, voice: 'chime', type: 'bird',
    lookAt(/** @type {JobPoint} */ q) { if (!dest) face(q); },
    faceTo(/** @type {JobPoint} */ q) { face(q); },
    walkTo(/** @type {WalkTarget} */ q, v = 3) { dest = { x: q.x, z: q.z }; speed = v; rest = Number.isFinite(q.lift) ? /** @type {number} */ (q.lift) : Number.isFinite(q.y) ? /** @type {number} */ (q.y) : 0; },
    sit() { dest = null; },
    call() { sing = SING; since = 0; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop' || a === 'shoo') actor.call(); },
    placeAt(/** @type {JobPoint} */ q, h = 0) { p.x = q.x; p.z = q.z; dest = null; rest = lift = h; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      sing = Math.max(0, sing - dt);
      let moving = false;
      if (dest) {
        const d = dist2(p, dest), most = speed * dt;
        if (d > 0.02) { face(dest); moving = true; }
        if (d <= most) { p.x = dest.x; p.z = dest.z; dest = null; } else { p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most; }
      }
      p.y = gy(k, p.x, p.z);
      // while it waits it sings on the air now and then, so a far-off lark is found again
      since = moving ? 0 : since + dt;
      if (since >= SING_EVERY) { actor.call(); k?.cues?.play('chime', { x: p.x, z: p.z }, { loop: false, volume: 0.9 }); }
      lift += ((moving ? Math.max(rest, LARK_FLY) : rest) - lift) * Math.min(1, dt * 5);
      const up = reduced || moving || sing <= 0 ? 0 : SING_RISE * Math.sin((1 - sing / SING) * Math.PI);
      body.position.set(up ? 0.3 * Math.sin(t * 7) : 0, lift + up, up ? 0.3 * Math.cos(t * 7) : 0);
      for (const w of wings) w.w.rotation.z = reduced ? 0 : w.side * (moving || up ? 0.8 * Math.sin(t * 24) : 0.05);
    },
    dispose() { if (disposed) return; disposed = true; freeProp(group); },
  };
  return actor;
}

// ---- the warren (moor-warren) -----------------------------------------------------------------------------------------------
// A lookout: the world's own rabbit shape, bigger, sitting on a little mound. Its tell is a body move: when the watcher lifts its chin (a high look target) the rabbit rears up tall on its
// hind legs, just before it turns. Spotted (act 'shoo'), it dives into the mound and pops up again. Nothing ever hurts it.
const LOOKOUT_SCALE = 2.2, DIVE_SECONDS = 1.2;
// One solid, lit mesh from triangle parts (docksprops.js bake: a colour per part, every face outward).
const solid = (/** @type {import('../../types/jobs.js').MeshPart[]} */ parts) => {
  const mesh = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  return mesh;
};
const rabbitMesh = (/** @type {number} */ scale) => {
  const m = /** @type {import('three').Group} */ (buildCritter('rabbit', { x: 0, z: 0 }));
  m.scale.setScalar(scale);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  return m;
};
function makeLookout(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? { x: 0, z: 0 };
  const group = new THREE.Group();
  group.name = 'moor-lookout';
  group.userData.noMerge = true;
  const mound = solid([{ tris: prismTris(8, 0.55, 0.18, 0.3), color: 0x6a5638, at: [0, 0.09, 0] }]);
  const body = new THREE.Group();
  body.add(rabbitMesh(LOOKOUT_SCALE));
  group.add(mound, body);
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let rear = 0, rearGoal = 0, diveT = 0, thumpT = 0, t = 0, disposed = false;
  const face = (/** @type {JobPoint} */ q) => { if (q && Math.hypot(q.x - p.x, q.z - p.z) > 0.05) group.rotation.y = yawTo(p.x, p.z, q.x, q.z); };
  const actor = {
    group, voice: 'thump', type: 'rabbit',
    lookAt(/** @type {JobPoint} */ q) { face(q); rearGoal = q && Number.isFinite(q.y) && /** @type {NonNullable<typeof q.y>} */ (q.y) > 1.4 ? 1 : 0; },
    faceTo(/** @type {JobPoint} */ q) { face(q); },
    walkTo() {}, sit() { rearGoal = 0; },
    call() { thumpT = 0.9; },
    act(/** @type {string} */ a) { if (a === 'shoo') diveT = DIVE_SECONDS; else if (a === 'stand') rearGoal = 0; else actor.call(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      diveT = Math.max(0, diveT - dt);
      thumpT = Math.max(0, thumpT - dt);
      const up = thumpT > 0 ? 1 : rearGoal;
      rear += (up - rear) * (reduced ? 1 : Math.min(1, dt * 8));
      body.rotation.x = rear * 0.9; // reared up on its hind legs (the head is at -z)
      const down = diveT > 0 ? Math.sin((diveT / DIVE_SECONDS) * Math.PI) : 0;
      body.position.y = 0.16 + rear * 0.12 - down * 0.8 + (reduced || thumpT <= 0 ? 0 : 0.08 * Math.abs(Math.sin(t * 14)));
    },
    dispose() { if (disposed) return; disposed = true; freeProp(group); },
  };
  return actor;
}
// The sneak step's watcher is a step actor and step actors are freed with the step; the lookout lives in the cast. So the watcher gets a stand-in that hands everything to it.
function makeWard(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = k?.cast?.actors?.get(/** @type {string} */ (opts.of));
  if (!base) return null;
  return { group: base.group, voice: 'thump', lookAt: (/** @type {JobPoint} */ q) => base.lookAt?.(q), faceTo: () => {}, walkTo: () => {}, sit: () => {}, call: () => {}, act: (/** @type {string} */ a) => base.act?.(a), update() {}, dispose() { base.lookAt?.(null); } };
}

// The little ones: three small rabbits that tumble and roll round WARREN_MID. sniff(point) sends the first of them to her nose; home() sends them all hopping off.
function makeLittle(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? WARREN_MID;
  const group = new THREE.Group();
  group.name = 'moor-little-ones';
  group.userData.noMerge = true;
  const list = [0, 1, 2].map((i) => {
    const body = new THREE.Group();
    body.add(rabbitMesh(1.15));
    body.position.set(Math.cos(i * 2.1) * 0.8, 0, Math.sin(i * 2.1) * 0.8);
    group.add(body);
    return { body, phase: i * 2.1, goal: /** @type {{ x: number, z: number } | null} */ (null) };
  });
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let t = 0, disposed = false;
  const actor = {
    group, voice: 'squeak', type: 'rabbit',
    lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, act() {},
    sniff(/** @type {JobPoint} */ q) { list[0].goal = { x: q.x - p.x, z: q.z - p.z }; },
    home() { for (const r of list) r.goal = { x: Math.cos(r.phase) * 4, z: Math.sin(r.phase) * 4 }; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      for (const r of list) {
        const m = r.body.position;
        const to = r.goal ?? { x: Math.cos(r.phase + (reduced ? 0 : t * 0.9)) * 0.8, z: Math.sin(r.phase + (reduced ? 0 : t * 0.9)) * 0.8 };
        const dx = to.x - m.x, dz = to.z - m.z, d = Math.hypot(dx, dz), most = (r.goal ? 2.2 : 1) * dt;
        if (reduced || d <= most) { m.x = to.x; m.z = to.z; } else { m.x += (dx / d) * most; m.z += (dz / d) * most; }
        if (d > 0.02) r.body.rotation.y = Math.atan2(-dx, -dz);
        m.y = reduced ? 0 : 0.16 * Math.abs(Math.sin(t * 5 + r.phase));
        r.body.rotation.z = reduced || r.goal ? 0 : Math.max(0, Math.sin(t * 1.7 + r.phase) - 0.6) * 5; // a roll now and then
      }
    },
    dispose() { if (disposed) return; disposed = true; freeProp(group); },
  };
  return actor;
}

// While the job runs the world's own rabbits at the warren sit out (they would bolt from her, and two lots of lookouts is one too many), and so does the rabbit-bolt moment.
// Everything is put back exactly as it was when the job goes.
function makeHold(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const list = k?.session?.critters?.list;
  const near = Array.isArray(list) ? list.filter((e) => e?.type === 'rabbit' && e.group && !e.hidden && dist2(e.group.position, WARREN_MID) < 12) : [];
  const was = near.map((e) => ({ e, visible: /** @type {NonNullable<typeof e.group>} */ (e.group).visible }));
  for (const e of near) { e.hidden = true; /** @type {NonNullable<typeof e.group>} */ (e.group).visible = false; }
  const moments = k?.session?.areaData?.moments;
  const at = Array.isArray(moments) ? moments.findIndex((m) => m.id === 'rabbit-bolt') : -1;
  const bolt = at >= 0 ? /** @type {NonNullable<typeof moments>} */ (moments).splice(at, 1)[0] : null;
  let disposed = false;
  return {
    group: null, voice: 'thump', update() {},
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const w of was) { w.e.hidden = false; /** @type {NonNullable<typeof w.e.group>} */ (w.e.group).visible = w.visible; }
      if (bolt && !/** @type {NonNullable<typeof moments>} */ (moments).includes(bolt)) /** @type {NonNullable<typeof moments>} */ (moments).splice(at, 0, bolt);
    },
  };
}

// The two gorse clumps she creeps behind (the watcher's hides): a bush of gold-flowered green for each.
/** @typedef {{ list: import('three').Group[]; }} CoverState */
/** @type {import('../../types/jobs.js').StepFx<CoverState>} */
const cover = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const list = (step.watcher?.hides ?? [WARREN_COVER, WARREN_EDGE]).map((h) => {
      const g = new THREE.Group();
      g.name = 'moor-gorse-cover';
      g.userData.noMerge = true;
      g.add(solid([
        { tris: prismTris(7, 0.7, 0.7, 0.25), color: 0x4f6b34, at: [0, 0.35, 0] },
        ...[0, 1, 2, 3, 4].map((i) => ({ tris: boxTris(0.1, 0.1, 0.1), color: 0xe9c531, at: [Math.cos(i * 1.3) * 0.38, 0.25 + (i % 2) * 0.14, Math.sin(i * 1.3) * 0.38] })),
      ]));
      g.position.set(h.x, gy(k, h.x, h.z), h.z);
      k.scene.add(g);
      return g;
    });
    return { list };
  },
  exit(f) { for (const g of f.list) freeProp(g); },
};

// It lifts off singing, straight up into the sky.
function larkEnding(/** @type {EndingCtx} */ ctx) {
  const k = { session: ctx.session, cues: ctx.cues, groundY: ctx.groundY, reduced: ctx.reduced };
  const lark = ctx.cast?.adopt?.('lark') ?? makeLark(ctx.actorCtx, { at: BOULDER }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (k)));
  lark.placeAt(BOULDER, BOULDER.y);
  lark.call();
  let t = 0, sung = false, age = 0;
  // up it goes, then it hangs singing a little way over its boulder
  const sing = (/** @type {number} */ dt) => {
    age += dt;
    const lift = ctx.reduced ? 1 : age < 1.4 ? age * 2 : 2 + 0.4 * Math.sin(age * 1.6);
    lark.walkTo({ x: BOULDER.x + (ctx.reduced ? 0 : 0.5 * Math.sin(age * 0.8)), z: BOULDER.z, lift: BOULDER.y + lift }, 1);
  };
  return {
    stay: stayWith(ctx, { at: BOULDER, actors: [lark], tick: sing, voice: 'chime', every: 5, lift: 2.4, dist: 4.5, height: 2.2 }),
    update(/** @type {number} */ dt) {
      t += dt;
      sing(dt);
      lark.update(dt);
      if (t > 1.2 && !sung) { sung = true; ctx.cues?.play('chime', BOULDER, { loop: false, volume: 0.8 }); }
      return t >= 2.8;
    },
    dispose() { lark.dispose(); },
  };
}

// The little ones notice her: one sniffs her nose, and they hop off home.
function noseEnding(/** @type {EndingCtx} */ ctx) {
  const k = { session: ctx.session, cues: ctx.cues, groundY: ctx.groundY, reduced: ctx.reduced };
  const cat = ctx.session.cat.position ?? WATCH_SPOT;
  const little = ctx.cast?.adopt?.('little') ?? makeLittle(ctx.actorCtx, { at: WARREN_MID }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (k)));
  const hold = ctx.cast?.adopt?.('hold') ?? null; // the world's rabbits stay out until the scene is over
  const lookouts = ['lookout', 'lookout2'].map((who) => ctx.cast?.adopt?.(who)).filter(Boolean); // they stay to watch
  const d = Math.hypot(WARREN_MID.x - cat.x, WARREN_MID.z - cat.z) || 1;
  little.sniff({ x: cat.x + ((WARREN_MID.x - cat.x) / d) * 0.35, z: cat.z + ((WARREN_MID.z - cat.z) / d) * 0.35 });
  let t = 0, squeaked = false, gone = false;
  return {
    // the little ones bounce about outside the warren, the lookouts watching over them
    stay: stayWith(ctx, { at: WARREN_MID, actors: [little, ...lookouts], tick: () => { if (!gone) { gone = true; little.home(); } }, voice: 'squeak', every: 5, lift: 1, dist: 4.5, height: 2 }),
    update(/** @type {number} */ dt) {
      t += dt;
      little.update(dt);
      for (const l of lookouts) /** @type {NonNullable<typeof l>} */ (l).update(dt);
      if (t > 1.2 && !squeaked) { squeaked = true; ctx.cues?.play('squeak', cat, { loop: false, volume: 0.6 }); }
      if (t > 2 && !gone) { gone = true; little.home(); }
      return t >= 3.2;
    },
    dispose() { little.dispose(); for (const l of lookouts) /** @type {NonNullable<typeof l>} */ (l).dispose(); hold?.dispose(); },
  };
}

let registered = false;
export function registerMoorActs() {
  if (registered) return;
  registered = true;
  registerStepFx('moor-hush', hush);
  registerStepFx('moor-clearway', clearWay);
  registerStepFx('moor-young-away', youngAway);
  registerEnding('moor-home', homeEnding);
  registerActor('moor-lark', makeLark);
  registerActor('moor-lookout', makeLookout);
  registerActor('moor-ward', makeWard);
  registerActor('moor-little', makeLittle);
  registerActor('moor-hold', makeHold);
  registerStepFx('moor-cover', cover);
  registerEnding('moor-lark-sky', larkEnding);
  registerEnding('moor-nose', noseEnding);
}
