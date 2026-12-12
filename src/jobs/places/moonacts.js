// =============================================================================
// PLACE JOBS, THE MOON: ACTORS, STEP EFFECT AND THE FINISH SCENE (lazy jobs chunk only). registerMoonActs() is called once, from moon.js.
// PIP (type 'moon-pip'): the world's own little robot (world/moonpip.js, handed over as areaData.jobFlags.pip) is DRIVEN, not copied: while this actor lives he is held (userData.jobHeld), rolled to where the job
//   says and turned toward what it names; he follows the cat again when it is disposed. No second Pip.
// THE MOONLING (type 'moon-moonling'): a small job critter built to match the world's robots moonling (a round soft-teal body, big dark eyes, two antennae with glowing tips, glow dots on its belly): the
//   world's own is drawn into a shared mesh and cannot be driven. One lit body mesh, one glowing mesh, one soft halo. It bounces in the Moon's low gravity (a stride is a hop), leaps onto Skip Ridge's pillars,
//   and waits when the cat falls behind (the lead mover decides; this actor only walks where it is told). The mum is the same, bigger, blinking.
// No new static geometry, no text anywhere. Reduced motion: no bounce, no blink, a steady glow.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { THREE, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, freeProp } from './docksprops.js';
import { callRings, pillar } from '../../cuesigns.js';
import { CRATER, MUM_AT, PIP_RIM, PIP_SPEED, PIP_WAIT_FAR, PIP_WAIT_NEAR, BOUNCE, BOUNCE_PATH, BABY_START, BABY_RUN, PILLARS, standAt } from './moondata.js';
/** @typedef {import('../../types/jobs.js').PlacedActor} PlacedActor */
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the moonling model faces -z
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const TURN = 7;
const TEAL = 0x6fd0c0, TEAL_DEEP = 0x3e9a94, INK = 0x1d2630, GLOW = 0xbffff0;

// ---- Pip ---------------------------------------------------------------------------------------------------------------
// The world's Pip (the Moon's life, areaData.jobFlags.life.base.pip) is DRIVEN, not copied: while this actor lives his own update is wrapped (no cat to follow, so he stays where the job puts him but is still
// drawn and animated), his position object is written, his head turned with pip.lookAt, his wheel rolled; he follows the cat again when it is disposed. No second Pip, and nothing changed in the world's files.
// walkTo(to, speed): to may carry { lead: true } (he waits, turned to the cat, when it falls PIP_WAIT_FAR behind and goes on when it is within PIP_WAIT_NEAR). lookAt(p): his head toward p. call(): a beep.
// A walk with no Pip, or a Pip still asleep (the story is not told): nothing to drive.
/** @typedef {{ state: string, position: { x: number, y: number, z: number }, group: import('three').Object3D, update: (dt: number, t?: number, cat?: unknown) => void, beep(): void, lookAt(x: number, z: number): void, rejoin(): void }} Pip */
/** @typedef {{ pip?: Pip, goal: () => unknown, goalNow: () => unknown, update: (dt: number, ...rest: unknown[]) => void }} MoonBase */
/** @typedef {{ base?: MoonBase | null, job?: { dispose?: () => void } | null }} MoonLife */
const lifeOf = (/** @type {JobKit} */ k) => /** @type {MoonLife | null} */ (/** @type {unknown} */ (k?.session?.areaData?.jobFlags?.life ?? null));
export function makePip(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const pip = lifeOf(k)?.base?.pip ?? null;
  const live = !!pip && pip.state !== 'asleep';
  const root = new THREE.Group();
  root.name = 'moon-pip-driver';
  root.userData.noMerge = true;
  const p = live ? pip.position : { x: 0, z: 0 }; // (his own position object: writing it moves him)
  const s = { dest: /** @type {{ x: number, z: number } | null} */ (null), speed: PIP_SPEED, lead: false, paused: false, look: /** @type {{ x: number, z: number } | null} */ (null), moving: false, yaw: live ? pip.group.rotation.y : 0, disposed: false };
  const orig = /** @type {Pip['update']} */ (live ? pip.update : null);
  const wheel = live ? pip.group.getObjectByName('pip:wheel') : null;
  if (live) pip.update = (/** @type {number} */ dt, /** @type {number | undefined} */ t) => orig(dt, t, null);
  const catAt = () => k?.session?.cat?.position ?? null;
  const actor = {
    group: root, voice: 'call', type: 'pip',
    get moving() { return s.moving; },
    lookAt(/** @type {JobPoint} */ q) { if (q) s.look = { x: q.x, z: q.z }; },
    faceTo(/** @type {JobPoint} */ q) { actor.lookAt(q); },
    walkTo(/** @type {WalkTarget} */ q, speed = PIP_SPEED) { s.dest = { x: q.x, z: q.z }; s.speed = speed; s.lead = !!q.lead; s.paused = false; },
    sit() { s.dest = null; },
    call() { if (live) pip.beep(); },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop') actor.call(); },
    placeAt(/** @type {JobPoint} */ q) { p.x = q.x; p.z = q.z; s.dest = null; s.moving = false; },
    update(/** @type {number} */ dt) {
      if (s.disposed) return;
      const cat = catAt();
      s.moving = false;
      let face = /** @type {{ x: number, z: number } | null} */ (null);
      if (s.dest) {
        const d = Math.hypot(s.dest.x - p.x, s.dest.z - p.z), dc = cat ? dist2(cat, p) : 0;
        if (s.lead && cat) { if (!s.paused && dc > PIP_WAIT_FAR) s.paused = true; else if (s.paused && dc < PIP_WAIT_NEAR) s.paused = false; }
        if (!s.paused) {
          const most = s.speed * dt;
          if (d <= most || d < 1e-6) { p.x = s.dest.x; p.z = s.dest.z; s.dest = null; } else { p.x += ((s.dest.x - p.x) / d) * most; p.z += ((s.dest.z - p.z) / d) * most; s.moving = true; face = s.dest; }
        }
      }
      // his head: the way he rolls; waiting for the cat, toward her; at rest, toward what he was told to look at
      const at = s.paused && cat ? cat : face ?? s.look ?? cat;
      if (live) {
        if (at && Math.hypot(at.x - p.x, at.z - p.z) > 0.05) { const want = Math.atan2(at.x - p.x, at.z - p.z), dy = wrap(want - s.yaw), most = TURN * 1.3 * dt; s.yaw += Math.abs(dy) <= most ? dy : Math.sign(dy) * most; }
        pip.lookAt(p.x + Math.sin(s.yaw) * 5, p.z + Math.cos(s.yaw) * 5);
        if (s.moving && wheel && !actorCtx?.reducedMotion) wheel.rotation.x += (s.speed / 0.15) * dt;
      }
      root.position.set(p.x, root.position.y, p.z);
    },
    dispose() {
      if (s.disposed) return;
      s.disposed = true;
      if (live) { pip.update = orig; pip.rejoin(); } // (his old footprints are no way to follow her now)
    },
  };
  return actor;
}

// ---- the quiet (type 'moon-quiet', in the cast) ------------------------------------------------------------------------------
// A job walk points at nothing but the job. After the story is told the Moon still has: Pip's postcard of the day (props, a goal ring, a line, toasts) and the base's own written guide, arrow and light
// column pointing at the Deep Cell in the cave. All of it lives in the world's files, which stay as they are: this actor, which exists only on a job walk, switches it off from outside and puts it back when
// it is disposed (the postcard excepted: it is disposed for the walk, like the Reef's errand when a job ends early).
// What it does: disposes the life's postcard job (again every second: a stage that arrives late builds one), points base.goal() (the written guide, the arrow) and base.goalNow() (the idle ring) at nothing
// ('done'), hides the base's goal ring and light column after the base's own update, and sets jobFlags.quiet (two bytes of hook in world/moonbaselive.js: no cave hint, and its goal is 'done'). The arrival greeting
// stays (arrival, not instruction).
const NO_GOAL = Object.freeze({ g: Object.freeze({ kind: 'done' }), x: 0, z: 0, y: 0 });
export function makeQuiet(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const life = lifeOf(k), base = life?.base ?? null;
  const root = new THREE.Group();
  root.name = 'moon-quiet';
  root.userData.noMerge = true;
  const jf = k?.session?.areaData?.jobFlags ?? null;
  const was = base ? { goal: base.goal, goalNow: base.goalNow, update: base.update } : null;
  let every = 0, done = false;
  const postcard = () => { if (k?.session?.job?.canClaim) return; try { life?.job?.dispose?.(); } catch (err) { k?.note?.('job', err); } };
  if (jf) /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (jf)).quiet = true; // the base's cave hint and its meow ring toward the cave stay off (world/moonbaselive.js reads it)
  if (base) {
    postcard();
    base.goal = () => null;
    base.goalNow = () => NO_GOAL;
    /** @type {(import('three').Object3D | null)[]} */
    const rings = [null, null];
    let lookIn = 0; // the two meshes are found once (and looked for again at most once a second while one is missing: the scene walk is not free)
    base.update = (/** @type {number} */ dt, ...a) => {
      /** @type {NonNullable<typeof was>} */ (was).update(dt, ...a);
      if ((!rings[0] || !rings[1]) && (lookIn -= dt) <= 0) { lookIn = 1; ['moon:goalring', 'moon:goalshaft'].forEach((n, j) => { rings[j] ??= actorCtx?.scene?.getObjectByName(n) ?? null; }); }
      for (const m of rings) if (m) m.visible = false;
    };
  }
  return {
    group: root, voice: 'call', type: 'quiet',
    update(/** @type {number} */ dt) { if (done) return; every -= dt; if (every <= 0) { every = 1; postcard(); } },
    dispose() { if (done) return; done = true; if (jf) /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (jf)).quiet = false; if (base) Object.assign(base, was); },
  };
}

// ---- the moonling ------------------------------------------------------------------------------------------------------
// A soft round glow: one point sprite (it always faces the camera, and the ground never cuts it) with a radial-gradient texture, see-through, unlit. `size` is its width in metres. (Without a page to draw the
// gradient on, a plain teal point stands in.)
function softHalo(/** @type {number} */ size) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.5, 0]), 3));
  let map = /** @type {import('three').CanvasTexture | null} */ (null);
  try {
    const c = globalThis.document.createElement('canvas');
    c.width = c.height = 64;
    const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
    const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(190,255,240,1)'); grad.addColorStop(0.4, 'rgba(120,230,215,0.5)'); grad.addColorStop(1, 'rgba(90,210,200,0)');
    x.fillStyle = grad;
    x.fillRect(0, 0, 64, 64);
    map = new THREE.CanvasTexture(c);
  } catch { map = null; }
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map, color: map ? 0xffffff : TEAL, size, sizeAttenuation: true, transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
  m.frustumCulled = false;
  m.userData.noCast = true; m.userData.noMerge = true;
  return m;
}

// The model faces -z. Two meshes (a lit body, a glowing face-and-tips) and a soft halo of two crossed discs.
function buildMoonling(/** @type {number} */ size) {
  const body = bake([
    { tris: prismTris(8, 0.17, 0.16), color: TEAL_DEEP, at: [0, 0.08, 0] },
    { tris: prismTris(10, 0.26, 0.26, 0.22), color: TEAL, at: [0, 0.29, 0] },
    { tris: prismTris(8, 0.2, 0.2, 0.14), color: TEAL, at: [0, 0.52, 0] },
    { tris: boxTris(0.1, 0.11, 0.04), color: INK, at: [-0.1, 0.38, -0.2] },
    { tris: boxTris(0.1, 0.11, 0.04), color: INK, at: [0.1, 0.38, -0.2] },
    { tris: boxTris(0.026, 0.2, 0.026), color: TEAL_DEEP, at: [-0.1, 0.68, 0] },
    { tris: boxTris(0.026, 0.2, 0.026), color: TEAL_DEEP, at: [0.1, 0.68, 0] },
    { tris: boxTris(0.07, 0.07, 0.07), color: TEAL_DEEP, at: [-0.27, 0.26, 0] },
    { tris: boxTris(0.07, 0.07, 0.07), color: TEAL_DEEP, at: [0.27, 0.26, 0] },
  ]);
  const glow = bake([
    { tris: boxTris(0.07, 0.07, 0.07), color: GLOW, at: [-0.1, 0.8, 0] }, // the antennae's glowing tips
    { tris: boxTris(0.07, 0.07, 0.07), color: GLOW, at: [0.1, 0.8, 0] },
    { tris: boxTris(0.04, 0.04, 0.02), color: GLOW, at: [-0.1, 0.24, -0.255] }, // the belly's dots
    { tris: boxTris(0.04, 0.04, 0.02), color: GLOW, at: [0, 0.2, -0.26] },
    { tris: boxTris(0.04, 0.04, 0.02), color: GLOW, at: [0.1, 0.24, -0.255] },
    { tris: boxTris(0.035, 0.035, 0.02), color: 0xffffff, at: [-0.1, 0.41, -0.225] }, // a shine in each eye
    { tris: boxTris(0.035, 0.035, 0.02), color: 0xffffff, at: [0.1, 0.41, -0.225] },
  ]);
  const halo = softHalo(size);
  const bodyMesh = new THREE.Mesh(body, litMaterial(0xffffff, { vertexColors: true, flatShading: true }));
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });
  const glowMeshObj = new THREE.Mesh(glow, glowMat);
  for (const m of [bodyMesh, glowMeshObj]) { m.castShadow = false; m.userData.noCast = true; m.userData.noMerge = true; }
  const group = new THREE.Group();
  group.name = 'moon-moonling';
  group.userData.noMerge = true;
  group.add(bodyMesh, glowMeshObj, halo);
  return { group, halo, glowMat };
}

// opts: { at, scale, yaw, mum (blinks, steady beeps), hidden: false }. walkTo(p, speed) walks and bounces; call() a hop and a flash; setGlow(k) the ending's brightness; placeAt(p).
export function makeMoonling(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (actorCtx?.groundY ? actorCtx.groundY(x, z) : 0);
  const at = opts.at ?? MUM_AT;
  const haloSize = opts.mum ? 8 : 3.4;
  const { group, halo, glowMat } = buildMoonling(haloSize); // (a glow is a point sprite: the dust cuts its lower part, so it is no wider than the moonling is tall)
  group.scale.setScalar(opts.scale ?? BOUNCE_SCALE_DEFAULT);
  group.visible = !opts.hidden;
  const p = group.position;
  p.set(at.x, standAt(at.x, at.z, gy), at.z);
  group.rotation.y = opts.yaw ?? yawTo(at.x, at.z, CRATER.x, CRATER.z + 1);
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const mum = !!opts.mum;
  const s = { dest: /** @type {{ x: number, z: number } | null} */ (null), speed: 1.9, yawGoal: /** @type {number | null} */ (null), phase: 0, t: 0, callT: 0, base: p.y, leap: /** @type {{ t: number, y0: number, y1: number, dur: number } | null} */ (null), moving: false, boost: 1, disposed: false };
  const actor = {
    group, voice: mum ? 'call' : 'squeak', type: 'moonling',
    get moving() { return s.moving; },
    get leaping() { return !!s.leap; },
    get base() { return s.base; },
    lookAt(/** @type {JobPoint} */ q) { if (q) { s.yawGoal = yawTo(p.x, p.z, q.x, q.z); if (reduced) { group.rotation.y = s.yawGoal; s.yawGoal = null; } } },
    faceTo(/** @type {JobPoint} */ q) { actor.lookAt(q); },
    walkTo(/** @type {WalkTarget} */ q, speed = 1.9) { s.dest = { x: q.x, z: q.z }; s.speed = speed; },
    sit() { s.dest = null; },
    call() { s.callT = 0.8; },
    act(/** @type {string} */ a) { if (a === 'hop' || a === 'call' || a === 'show') actor.call(); },
    placeAt(/** @type {JobPoint} */ q) { p.x = q.x; p.z = q.z; s.base = standAt(q.x, q.z, gy); p.y = s.base; s.dest = null; s.leap = null; s.moving = false; },
    setGlow(/** @type {number} */ v) { s.boost = v; },
    update(/** @type {number} */ dt) {
      if (s.disposed) return;
      s.t += dt;
      s.callT = Math.max(0, s.callT - dt);
      s.moving = false;
      if (s.dest) {
        const d = Math.hypot(s.dest.x - p.x, s.dest.z - p.z), most = s.speed * dt;
        if (d <= most || d < 1e-6) { p.x = s.dest.x; p.z = s.dest.z; s.dest = null; } else {
          p.x += ((s.dest.x - p.x) / d) * most; p.z += ((s.dest.z - p.z) / d) * most; s.moving = true; s.phase += (most / BOUNCE.stride) * Math.PI; s.yawGoal = yawTo(p.x, p.z, s.dest.x, s.dest.z);
        }
      }
      if (s.yawGoal !== null) { const dy = wrap(s.yawGoal - group.rotation.y), step = TURN * dt; group.rotation.y += Math.abs(dy) <= step ? dy : Math.sign(dy) * step; if (Math.abs(dy) <= step) s.yawGoal = null; }
      // height: on the dust or on a pillar's top; a climb or a drop of half a metre or more is one big low-gravity leap
      const want = standAt(p.x, p.z, gy);
      let arc = 0;
      if (s.leap) {
        s.leap.t += dt;
        const u = Math.min(1, s.leap.t / s.leap.dur);
        s.leap.y1 = want; // (the landing moves with the cat's footprints)
        s.base = s.leap.y0 + (s.leap.y1 - s.leap.y0) * (u * u * (3 - 2 * u));
        arc = reduced ? 0 : BOUNCE.leapRise * Math.sin(Math.PI * u) * Math.min(1, 0.6 + Math.abs(s.leap.y1 - s.leap.y0) / 3);
        if (u >= 1) s.leap = null;
      } else if (Math.abs(want - s.base) > 0.45) s.leap = { t: 0, y0: s.base, y1: want, dur: BOUNCE.leap + 0.12 * Math.abs(want - s.base) };
      else s.base += (want - s.base) * Math.min(1, 14 * dt);
      const bounce = !reduced && s.moving && !s.leap ? BOUNCE.height * Math.abs(Math.sin(s.phase)) : 0;
      const hop = !reduced && s.callT > 0 ? (mum ? 0.25 : 1.6) * Math.sin((1 - s.callT / 0.8) * Math.PI) : 0; // (a call is a big low-gravity hop: movement shows from far)
      const rest = !reduced && !s.moving && !s.leap ? 0.025 * Math.sin(s.t * 2.2) : 0;
      p.y = s.base + bounce + hop + rest + arc;
      // the glow: the mum blinks, the little one pulses, a call flashes; a steady glow under reduced motion
      const flash = s.callT > 0 ? 1 : 0;
      let lvl = reduced ? 0.8 : mum ? (s.t % 1.7 < 0.55 ? 1 : 0.3) : 0.65 + 0.3 * Math.sin(s.t * 3.4);
      lvl = Math.min(1.6, Math.max(lvl, flash * 1)) * s.boost;
      glowMat.color.setScalar(Math.min(1, 0.45 + 0.55 * lvl));
      halo.material.opacity = Math.min(0.9, 0.12 + 0.45 * lvl);
      const cat = k?.session?.cat?.position; // the glow swells with the distance to the cat, so it reads from across the plain (up close it is the size of the moonling)
      if (cat) halo.material.size = haloSize + Math.min(14, 0.3 * Math.hypot(cat.x - p.x, cat.z - p.z));
    },
    dispose() { if (s.disposed) return; s.disposed = true; halo.material.map?.dispose?.(); freeProp(group); },
  };
  return actor;
}
const BOUNCE_SCALE_DEFAULT = 1.3;

// ---- the choreography, step by step (the step effect 'moon-moves') ----------------------------------------------------------
// 0: Pip turns toward the crater and rolls ahead of the cat to its south rim, waiting when she falls behind; the mum beeps and blinks in the bowl.
// 1: the little one springs out over the crater's north rim and bounces away over the plain and up Skip Ridge to the chosen pillar's top (its hops ARE the cue: they are followed by eye), then glows and
//    squeaks there with a big hop every few seconds; Pip faces the ridge and beeps; the mum looks that way.
// 2: the lead: the little one bounces after the cat (the mover drives it) and waits and calls when she falls behind; the mum calls from the bowl.
// MARKS (the cue language's own, so none with ?cues=0). The far places are marked from the start of their step, not after the help ladder's wait: a Pillar on the little one's rock in step 2, in view from the
// crater's rim, and one beside the mum in step 3 (the way home). It steps aside while the ladder's own Pillar is up. When she reaches the rim the mum answers with Call rings for ANSWER_SECONDS.
const CALL_EVERY = 3;
const ANSWER_SECONDS = 3;
const PIP_CLOSE = 12; // m: this near his rim spot he rolls the rest of the way in step 2 (she sees him go); farther (a resumed walk) he is put there
function enterMoves(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
  const pip = h.actors.get('pip'), mum = h.actors.get('mum'), baby = h.actors.get('baby');
  const f = { k, h, pip, mum, baby, every: 0, babyEvery: 1.2, route: /** @type {{ x: number, z: number }[]} */ ([]), mark: /** @type {ReturnType<typeof pillar> | null} */ (null), answer: /** @type {ReturnType<typeof callRings> | null} */ (null), answerLeft: 0 };
  const i = h.i;
  const settle = (/** @type {import('../../types/jobs.js').PlacedActor | null | undefined} */ a, /** @type {JobPoint} */ q) => { if (a && dist2(a.group.position, q) > 3) a.placeAt(q); }; // (a resumed walk starts a step with everyone elsewhere)
  if (baby) baby.group.visible = i > 0; // (the little one is hidden until step 2)
  if (i === 0) pip?.walkTo({ ...PIP_RIM, lead: true }, PIP_SPEED);
  else { if (i === 1 && pip && dist2(pip.group.position, PIP_RIM) <= PIP_CLOSE) pip.walkTo(PIP_RIM); else settle(pip, PIP_RIM); pip?.lookAt(i === 1 ? step.beacon.at : MUM_AT); if (i === 1) pip?.call(); }
  if (i === 1) {
    mum?.lookAt(step.beacon.at);
    const top = step.beacon.at, ride = [...BOUNCE_PATH, ...PILLARS.filter((p) => p.y <= /** @type {NonNullable<typeof top.y>} */ (top.y) + 0.1)];
    if (baby) { baby.placeAt(BABY_START); f.route = ride.slice(); /** @type {{ run?: boolean }} */ (/** @type {unknown} */ (f)).run = true; baby.walkTo(/** @type {import('../../types/jobs.js').JobPoint} */ (f.route.shift()), BABY_RUN); }
  } else if (i === 2) { mum?.lookAt(baby?.group.position ?? MUM_AT); baby?.lookAt(MUM_AT); }
  markFar(f, step);
  return f;
}
function markFar(/** @type {MovesState} */ f, /** @type {JobStep} */ step) {
  const { k, h, mum } = f;
  if (!k.cue || h.i === 0) return;
  f.mark = pillar(h.i === 1 ? /** @type {{ x: number, y: number, z: number }} */ (step.where) : { x: MUM_AT.x, y: k.groundY ? k.groundY(MUM_AT.x, MUM_AT.z) : 0, z: MUM_AT.z });
  k.scene.add(f.mark.obj);
  if (h.i !== 1 || !mum) return;
  f.answer = callRings(() => mum.group.position, { reduced: k.reduced, job: true });
  f.answer.obj.userData.moonAnswer = true;
  f.answerLeft = ANSWER_SECONDS;
  k.scene.add(f.answer.obj);
}
const dropAnswer = (/** @type {MovesState} */ f) => { f.answer?.dispose(); f.answer = null; };
function updateMarks(/** @type {MovesState} */ f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
  if (f.mark) {
    f.mark.update(dt, cat);
    const kids = f.k.scene.children;
    for (let n = 0; n < kids.length; n++) if (kids[n] !== f.mark.obj && kids[n].name === 'cue:pillar' && kids[n].visible) f.mark.obj.visible = false; // (the ladder's own is up: never two. The Moon keeps a hidden one of its own in the scene)
  }
  if (f.answer) { f.answer.update(dt, cat); if ((f.answerLeft -= dt) <= 0) dropAnswer(f); }
}
/** @typedef {ReturnType<typeof enterMoves> & { run?: boolean }} MovesState */
function updateMoves(/** @type {MovesState} */ f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
  const { h, pip, mum, baby } = f;
  f.every -= dt; f.babyEvery -= dt;
  updateMarks(f, dt, cat);
  if (mum && f.every <= 0) { mum.call(); f.every = CALL_EVERY; if (h.i === 0) pip?.call(); }
  if (h.i === 0 && pip) pip.lookAt(CRATER);
  if (h.i === 1 && baby) {
    if (f.route.length && !baby.moving) baby.walkTo(/** @type {import('../../types/jobs.js').JobPoint} */ (f.route.shift()), BABY_RUN); // the next bounce of its way up the ridge
    else if (!f.route.length && !baby.moving && f.babyEvery <= 0) { baby.call(); f.babyEvery = 1.8; } // on top: a big hop and a squeak every few seconds
  }
  if (h.i === 2) {
    const m = h.moverState?.mode;
    if (baby && (m === 'wait' || m === 'call') && f.babyEvery <= 0) { baby.lookAt(cat); baby.call(); f.babyEvery = m === 'call' ? 1.6 : 2.6; }
    if (pip) pip.lookAt(cat);
    if (mum && baby && !h.moverState?.done && dist2(baby.group.position, MUM_AT) < 12) mum.lookAt(baby.group.position);
  }
}

// ---- the finish scene ---------------------------------------------------------------------------------------------------
// The little one bounces up beside its mum; both glow brighter and hop three times, a chime, twinkles over them. Reduced motion: a still pose, both bright.
function homeEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, cues, cast, sparkle } = ctx;
  const mum = cast?.adopt?.('mum') ?? null, baby = cast?.adopt?.('baby') ?? null, quiet = cast?.adopt?.('quiet') ?? null; // (the Moon stays quiet until the scene is over)
  const side = { x: MUM_AT.x + 1.6, z: MUM_AT.z + 0.6 };
  mum?.lookAt?.(side);
  baby?.lookAt?.(MUM_AT);
  const here = { x: MUM_AT.x, y: (ctx.groundY ? ctx.groundY(MUM_AT.x, MUM_AT.z) : 0) + 2.6, z: MUM_AT.z };
  let t = 0, chimed = false, hops = 0, shone = false;
  const shine = () => { shone = true; mum?.setGlow?.(1.5); baby?.setGlow?.(1.5); sparkle?.show?.('moon-end', here); };
  if (reduced) { baby?.placeAt?.(side); shine(); } else baby?.walkTo?.(side, 2.2);
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!shone && (reduced || t > 0.9)) shine();
      if (!chimed && t > 0.9) { chimed = true; cues?.play('chime', here, { loop: false, volume: 0.6 }); }
      if (!reduced && t > 1.1 + hops * 0.45 && hops < 3) { hops += 1; mum?.call?.(); baby?.call?.(); }
      mum?.update?.(dt);
      baby?.update?.(dt);
      quiet?.update?.(dt);
      return t >= (reduced ? 1.4 : 2.8);
    },
    stay: stayWith(ctx, { at: MUM_AT, actors: [mum, baby], settle: () => quiet?.dispose?.(), cheer: () => { mum?.call?.(); baby?.call?.(); }, every: 4, lift: 2, dist: 5, height: 2 }),
    dispose() { sparkle?.hide?.('moon-end'); mum?.dispose?.(); baby?.dispose?.(); quiet?.dispose?.(); },
  };
}

let registered = false;
export function registerMoonActs() {
  if (registered) return;
  registered = true;
  registerActor('moon-pip', makePip);
  registerActor('moon-quiet', makeQuiet);
  registerActor('moon-moonling', makeMoonling);
  registerStepFx('moon-moves', { enter: enterMoves, update: (f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) => updateMoves(f, dt, cat), exit(f) { f.mark?.dispose(); f.mark = null; dropAnswer(f); } });
  registerEnding('moon-moonling-home', homeEnding);
}
