// =============================================================================
// PLACE JOBS, THE CRYSTAL CAVE: ACTORS, STEP EFFECT AND THE FINISH SCENE (lazy jobs chunk only). registerCrystalActs() is called once, from crystal.js.
// WHAT SHE SEES CHANGE: while step 1 is open the drift rests low and Lumi glows softly; when she reaches the hall's mouth the drift lifts off and Lumi flares. The pup is drawn bigger while it clings
// (and in a deep violet, to part from the pink crystals). While it follows her, the cue language's pillar stands under the arch (off with ?cues=0).
// THE BATS (type 'crystal-bat', roles mother and pup): two small bats of the job's own, each ONE body and two wings (three draws), no shadow. The mother HANGS head down under the return arch's lintel, belly and wings to the court,
// and spreads them wider to squeak; the pup PERCHES on the forge's stone shelf and, once she leads it, FLUTTERS about a metre over the floor after the cat. THE DRIFT (type 'crystal-bugs'): ten of the cave's OWN glow-bugs are
// drawn where the job says (world/crystalcritters.js, jobFlags.bugs), a loose ring that drifts, waits and flares; a bare scene gets a stand-in glow of the job's own. LUMI (type 'crystal-lumi'): the cave's own glow-worm,
// never a second one: the job turns her toward the dark hall and makes her tail glow (world/crystallife.js, jobFlags.lumi) for a few seconds, then she is hers again. No text anywhere. Reduced motion: no flap, no sway,
// no orbit: the bats and the drift hold a pose.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { THREE, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, freeProp, glowMesh } from './docksprops.js';
import { pillar } from '../../cuesigns.js';
import {
  MOTHER_AT, PUP_AT, BUG_START, BUG_COUNT, BUG_RING, BUG_HEIGHT, BUG_REST, HALL_LOOK, LUMI_PAUSE, PUP_HOVER, MOTHER_SCALE, PUP_SCALE, PUP_PERCH_SCALE, LUMI_HOLD, LUMI_WAIT, LUMI_SOFT, LUMI_FLARE, ARCH_MARK_HEIGHT, PUP_HOME,
} from './crystaldata.js';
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
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const castOf = (/** @type {JobKit} */ k, /** @type {string} */ who) => k.cast?.actors?.get(who) ?? null;
const flagsOf = (/** @type {JobKit} */ k, /** @type {string} */ name) => k?.session?.areaData?.jobFlags?.[name] ?? null;
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);

// ---- a bat: a body and two wings, forward +x, wings along +-z --------------------------------------------------------------------------------------------------
const WING_ROOT = 0.04; // m over the body's middle
const WING = [[0.1, 0], [0.14, 0.35], [0.04, 0.78], [-0.04, 0.56], [-0.12, 0.7], [-0.2, 0.46], [-0.22, 0.12], [-0.12, 0]]; // (x, z) of the right wing's outline, from its root
function wingTris(/** @type {number} */ sign) {
  const out = [];
  for (let i = 1; i < WING.length - 1; i++) out.push([[WING[0][0], 0, 0], [WING[i][0], 0, sign * WING[i][1]], [WING[i + 1][0], 0, sign * WING[i + 1][1]]]);
  return out;
}
function buildBat(/** @type {{ body: number, wing: number, ear: number }} */ { body, wing, ear }) {
  const g = new THREE.Group();
  g.userData.noMerge = true;
  const mat = () => litMaterial(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const mk = (/** @type {import('../../types/jobs.js').MeshPart[]} */ parts, /** @type {string} */ name) => { const m = new THREE.Mesh(bake(parts), mat()); m.name = name; m.castShadow = false; m.receiveShadow = false; m.userData.noCast = true; m.userData.noMerge = true; return m; };
  g.add(mk([
    { tris: prismTris(7, 0.1, 0.34, 0.045), color: body, rot: [0, 0, Math.PI / 2], at: [-0.02, 0, 0] }, // the body, thick at the front
    { tris: prismTris(7, 0.07, 0.12), color: body, at: [0.2, 0.01, 0] }, // the head
    { tris: [[[0, 0, 0], [0.03, 0.14, 0], [-0.05, 0.02, 0]]], color: ear, at: [0.2, 0.06, 0.04], flat: true }, // ears
    { tris: [[[0, 0, 0], [0.03, 0.14, 0], [-0.05, 0.02, 0]]], color: ear, at: [0.2, 0.06, -0.04], flat: true },
    { tris: boxTris(0.02, 0.025, 0.02), color: 0xffe060, at: [0.26, 0.03, 0.03] }, // eyes
    { tris: boxTris(0.02, 0.025, 0.02), color: 0xffe060, at: [0.26, 0.03, -0.03] },
  ], 'crystal-bat-body'));
  const wings = [1, -1].map((sign) => {
    const pivot = new THREE.Group();
    pivot.position.z = sign * 0.07; // (the wing's root, on the body's side; its height is the body's own)
    pivot.position.y = WING_ROOT;
    pivot.add(mk([{ tris: wingTris(sign), color: wing, flat: true }], 'crystal-bat-wing'));
    g.add(pivot);
    return pivot;
  });
  return { group: g, right: wings[0], left: wings[1] };
}
const COLOURS = { mother: { body: 0x5a4075, wing: 0x8a68b4, ear: 0x4a3566 }, pup: { body: 0x4b2a86, wing: 0x7440c4, ear: 0x35195f } };

// opts: { role: 'mother' | 'pup', at {x, z, y?}, mode: 'hang' | 'perch' | 'fly' }. API: walkTo(p, speed) (flies, a metre or so over the floor), flyTo(p, speed) (p.y too), orbit(cx, cy, cz, r, rate) / unorbit(), call(),
// lookAt(p), placeAt(p), hang(p), perch(p), sit().
function makeBat(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const role = opts.role === 'pup' ? 'pup' : 'mother';
  const scale = opts.scale ?? (role === 'pup' ? PUP_SCALE : MOTHER_SCALE);
  const perched = opts.scale ?? (role === 'pup' ? PUP_PERCH_SCALE : MOTHER_SCALE);
  const { group: rig, right, left } = buildBat(COLOURS[role]);
  rig.rotation.order = 'YXZ';
  const group = new THREE.Group(); // the place and the size; the body inside it bobs, rolls and turns
  group.name = `crystal-${role}`;
  group.userData.noMerge = true;
  group.add(rig);
  const at = opts.at ?? (role === 'pup' ? PUP_AT : MOTHER_AT);
  group.position.set(at.x, at.y ?? gy(actorCtx, at.x, at.z) + PUP_HOVER, at.z);
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let mode = opts.mode ?? (role === 'pup' ? 'perch' : 'hang');
  group.scale.setScalar(mode === 'perch' ? perched : scale);
  const hold = { x: p.x, y: p.y, z: p.z }; // where it hangs or perches
  let dest = /** @type {{ x: number, y?: number, z: number } | null} */ (null), speed = 2, orb = /** @type {{ cx: number, cy: number, cz: number, r: number, rate: number, a: number } | null} */ (null), heading = opts.yaw ?? (role === 'mother' ? 0 : Math.PI), t = 0, callT = 0, moving = false, open = 0, disposed = false;
  const yawOf = (/** @type {number} */ h) => h - Math.PI / 2; // the model faces +x
  const write = () => {
    const bob = reduced ? 0 : mode === 'fly' ? 0.1 * Math.sin(t * 5) : 0;
    const flap = reduced ? 0 : mode === 'fly' ? Math.sin(t * (moving || orb ? 16 : 11)) : callT > 0 ? Math.sin(t * 20) * 0.3 : 0;
    const folded = mode === 'hang' ? -1.45 : 1.25; // (hung upside down the wings wrap the body the other way round)
    const spread = -0.15 - 0.6 * flap;
    const a = folded + (spread - folded) * open;
    right.rotation.x = a;
    left.rotation.x = -a;
    rig.position.y = bob;
    if (mode === 'hang') rig.rotation.set(0, Math.PI / 2, -Math.PI / 2 + (reduced ? 0 : 0.05 * Math.sin(t * 1.3))); // head down, wings spread flat to the court (a bat hangs by its feet, belly to the room)
    else if (mode === 'perch') rig.rotation.set(0, Math.PI / 2 + 0.8, Math.PI / 2 + (reduced ? 0 : 0.06 * Math.sin(t * 2))); // clinging head up, wings spread to the cave (the way the cat comes from)
    else rig.rotation.set(0, yawOf(heading), mode === 'fly' && moving ? -0.15 : 0);
  };
  const actor = {
    group, voice: 'squeak', type: 'bat',
    get moving() { return moving; },
    get flying() { return mode === 'fly'; },
    get mode() { return mode; },
    lookAt(/** @type {JobPoint} */ q) { if (q && !dest && !orb) heading = Math.atan2(q.x - p.x, q.z - p.z); },
    faceTo(/** @type {JobPoint} */ q) { actor.lookAt(q); },
    walkTo(/** @type {WalkTarget} */ q, s = 2) { if (mode !== 'fly' && dist2(p, q) > 0.35) mode = 'fly'; if (mode !== 'fly') return; orb = null; dest = { x: q.x, z: q.z }; speed = s; },
    flyTo(/** @type {JobPoint} */ q, s = 2.5) { mode = 'fly'; orb = null; dest = { x: q.x, y: q.y, z: q.z }; speed = s; },
    orbit(/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ r, rate = 1.6) { mode = 'fly'; orb = { cx, cy, cz, r, rate, a: Math.atan2(p.z - cz, p.x - cx) }; dest = null; },
    unorbit() { orb = null; },
    sit() { dest = null; },
    call() { callT = 0.9; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop') actor.call(); },
    hang(/** @type {JobPoint} */ q) { mode = 'hang'; dest = null; orb = null; Object.assign(hold, { x: q.x, y: q.y, z: q.z }); p.set(q.x, /** @type {number} */ (q.y), q.z); write(); },
    perch(/** @type {JobPoint} */ q) { mode = 'perch'; dest = null; orb = null; Object.assign(hold, { x: q.x, y: q.y, z: q.z }); p.set(q.x, /** @type {number} */ (q.y), q.z); write(); },
    placeAt(/** @type {JobPoint} */ q) { p.set(q.x, q.y ?? p.y, q.z); dest = null; orb = null; write(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      moving = false;
      if (mode !== 'fly') p.set(hold.x, hold.y, hold.z); // (hung or perched: the place it holds, whatever moved the group)
      const wantOpen = mode === 'fly' || callT > 0 ? 1 : mode === 'hang' ? 0.75 : mode === 'perch' ? 0.75 : 0; // (a hanging bat keeps its wings open to the room: a shape a child knows)
      open += (wantOpen - open) * (reduced ? 1 : Math.min(1, 9 * dt));
      const size = mode === 'perch' ? perched : scale;
      group.scale.setScalar(group.scale.x + (size - group.scale.x) * (reduced ? 1 : Math.min(1, 3 * dt)));
      if (orb) {
        if (!reduced) orb.a += orb.rate * dt;
        const k2 = reduced ? 1 : Math.min(1, 6 * dt);
        const gx = orb.cx + Math.cos(orb.a) * orb.r, gz = orb.cz + Math.sin(orb.a) * orb.r;
        const dx = gx - p.x, dz = gz - p.z;
        p.x += dx * k2; p.y += (orb.cy - p.y) * k2; p.z += dz * k2;
        moving = !reduced;
        if (Math.hypot(dx, dz) > 0.03) heading = Math.atan2(-Math.sin(orb.a) * orb.rate, Math.cos(orb.a) * orb.rate);
      } else if (dest) {
        const flyY = dest.y ?? gy(actorCtx, p.x, p.z) + PUP_HOVER;
        const dx = dest.x - p.x, dz = dest.z - p.z, d = Math.hypot(dx, dz), most = (reduced ? speed * 2 : speed) * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; if (dest.y !== undefined) p.y = dest.y; dest = null; }
        else { p.x += (dx / d) * most; p.z += (dz / d) * most; heading = Math.atan2(dx, dz); moving = true; }
        if (dest) p.y += (flyY - p.y) * Math.min(1, 5 * dt);
      } else if (mode === 'fly') {
        p.y += (gy(actorCtx, p.x, p.z) + PUP_HOVER - p.y) * Math.min(1, 4 * dt);
      }
      write();
    },
    dispose() { if (disposed) return; disposed = true; freeProp(group); },
  };
  write();
  return actor;
}

// ---- the drift: the cave's own glow-bugs ---------------------------------------------------------------------------------------------------------------
// opts: { at {x, z} }. walkTo(p, speed) drifts there; hoverAt(p) holds a point (x, z, and y when given); call() is a flare (a wider, brighter ring for a moment); placeAt(p).
function makeBugs(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const flag = flagsOf(k, 'bugs');
  const reduced = !!actorCtx?.reducedMotion;
  const group = new THREE.Group();
  group.name = 'crystal-bugs';
  group.userData.noMerge = true;
  let stand = /** @type {ReturnType<typeof glowMesh> | null} */ (null);
  if (!flag) { // a bare scene (no cave behind it): a few small glows of the job's own, in the same pale green
    const tris = [];
    for (let i = 0; i < BUG_COUNT; i++) { const a = (i / BUG_COUNT) * Math.PI * 2, r = BUG_RING * (0.6 + 0.4 * ((i * 7) % 5) / 4), x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.2 * Math.sin(i * 2.1), s = 0.1; tris.push([[x - s, y, z], [x + s, y, z], [x, y + s, z]], [[x, y, z - s], [x, y, z + s], [x, y + s, z]]); }
    stand = glowMesh(tris, 0xd8ff9a, 0.9);
    group.add(stand);
    actorCtx?.scene?.add(group);
  }
  const at = opts.at ?? BUG_START;
  const p = group.position;
  p.set(at.x, gy(actorCtx, at.x, at.z), at.z);
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.7, t = 0, flareT = 0, moving = false, hoverY = /** @type {number | null} */ (null), disposed = false;
  let resting = false, lift = 1; // 0 low over the floor, 1 at its flying height
  const write = () => {
    const base = hoverY ?? p.y + BUG_REST + (BUG_HEIGHT - BUG_REST) * lift;
    const spread = flareT > 0 ? 1 + 0.9 * Math.sin((1 - flareT / 0.9) * Math.PI) : 1;
    if (stand) { group.rotation.y = reduced ? 0 : t * 0.7; stand.position.y = base - p.y; stand.scale.setScalar(spread); return; }
    /** @type {NonNullable<typeof flag>} */ (flag).on = group.visible !== false;
    /** @type {NonNullable<typeof flag>} */ (flag).n = Math.min(BUG_COUNT, /** @type {NonNullable<typeof flag>} */ (flag).pts.length);
    /** @type {NonNullable<typeof flag>} */ (flag).size = 1.5 + (flareT > 0 ? 0.6 : 0);
    for (let i = 0; i < /** @type {NonNullable<typeof flag>} */ (flag).n; i++) {
      const a = (i / /** @type {NonNullable<typeof flag>} */ (flag).n) * Math.PI * 2 + (reduced ? 0 : t * 0.7), r = BUG_RING * (0.6 + 0.4 * ((i * 7) % 5) / 4) * spread;
      const q = /** @type {NonNullable<typeof flag>} */ (flag).pts[i];
      q.x = p.x + Math.cos(a) * r; q.z = p.z + Math.sin(a) * r; q.y = base + (reduced ? 0 : 0.22 * Math.sin(t * 1.3 + i * 2.1)) + 0.2 * (i % 3);
    }
  };
  const actor = {
    group, voice: 'chime', type: 'bugs',
    get moving() { return moving; },
    lookAt() {}, faceTo() {},
    walkTo(/** @type {WalkTarget} */ q, s = 1.7) { dest = { x: q.x, z: q.z }; speed = s; },
    hoverAt(/** @type {JobPoint} */ q) { dest = null; p.x = q.x; p.z = q.z; hoverY = q.y ?? null; },
    sit() { dest = null; },
    call() { flareT = 0.9; },
    rest(/** @type {boolean} */ on) { resting = on; if (on || reduced) lift = on ? 0 : 1; write(); },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop') actor.call(); },
    placeAt(/** @type {JobPoint} */ q) { p.set(q.x, gy(actorCtx, q.x, q.z), q.z); dest = null; hoverY = q.y ?? null; write(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      flareT = Math.max(0, flareT - dt);
      if (!resting) lift = Math.min(1, lift + dt / 0.9);
      moving = false;
      if (dest) {
        const d = Math.hypot(dest.x - p.x, dest.z - p.z), most = speed * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; } else { p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most; moving = true; }
        p.y = gy(actorCtx, p.x, p.z);
        hoverY = null;
      }
      write();
    },
    dispose() { if (disposed) return; disposed = true; if (flag) { flag.on = false; flag.n = 0; } freeProp(group); },
  };
  write();
  return actor;
}

// ---- Lumi, driven -------------------------------------------------------------------------------------------------------------------------------------
// No model: the cave's own Lumi is turned and made to glow through jobFlags.lumi. faceTo(p) turns her (and starts the glow); call() starts the glow; after LUMI_HOLD seconds she is hers again.
function makeLumi(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const flag = flagsOf(k, 'lumi');
  const reduced = !!actorCtx?.reducedMotion;
  const group = new THREE.Group();
  group.name = 'crystal-lumi-driver';
  group.userData.noMerge = true;
  let look = /** @type {{ x: number, z: number } | null} */ (null), held = 0, t = 0, yaw = /** @type {number | null} */ (null), disposed = false;
  let age = 0;
  let soft = false, flareT = 0;
  const release = () => { if (flag) { flag.on = false; flag.glow = 0; flag.to = null; } held = 0; look = null; yaw = null; age = 0; flareT = 0; };
  const start = () => { if (held <= 0) { held = LUMI_HOLD; age = 0; } };
  const actor = {
    group, voice: 'chime', type: 'lumi',
    get holding() { return held > 0; },
    lookAt() {},
    faceTo(/** @type {JobPoint} */ q) { if (q) look = { x: q.x, z: q.z }; start(); },
    walkTo() {}, sit() {}, call() { start(); }, act(/** @type {string} */ a) { if (a === 'call' || a === 'show') actor.call(); },
    goTo(/** @type {JobPoint} */ q) { start(); held = Math.max(held, LUMI_WAIT); if (flag) flag.to = q ? { x: q.x, z: q.z } : null; }, // drifts ahead to q and waits there glowing (the world's Lumi walks; a bare scene has none)
    soften() { soft = true; },
    shine() { soft = false; start(); held = Math.max(held, LUMI_HOLD); age = Math.max(age, 0.8); flareT = 3; }, // she brightens: the cat has got there
    placeAt() {}, release,
    update(/** @type {number} */ dt) {
      if (disposed || !flag) return;
      t += dt;
      if (held <= 0) { if (flag.on) release(); return; }
      held -= dt; age += dt; flareT = Math.max(0, flareT - dt);
      group.position.set(flag.x, gy(actorCtx, flag.x, flag.z), flag.z);
      flag.on = true;
      if (look) {
        const want = Math.atan2(look.x - flag.x, look.z - flag.z);
        yaw = yaw === null ? /** @type {number} */ (flag.yawNow) : yaw;
        const dy = wrap(want - yaw), most = (reduced ? 20 : 3.2) * dt;
        yaw += Math.abs(dy) <= most ? dy : Math.sign(dy) * most;
        flag.yaw = yaw;
      } else flag.yaw = flag.yawNow;
      const up = Math.min(1, age / 0.8), down = Math.min(1, held / 0.8);
      flag.glow = Math.min(up, down) * (flareT > 0 ? LUMI_FLARE : (soft ? LUMI_SOFT : 1) * (reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 4)));
    },
    dispose() { if (disposed) return; disposed = true; release(); },
  };
  return actor;
}

// ---- the choreography, step by step (the step effect 'crystal-moves') -----------------------------------------------------------------------------------
// 0: the mother squeaks under the arch (wings out); Lumi turns toward the dark hall and glows; the drift gathers at the hall's mouth; the pup peeps far off.
// 1: Lumi flares and the drift lifts off and leads west (the follow mover drives it); the pup peeps from the shelf.   2: the drift settles over the pup, who peeps.   3: the pup flutters after her (the lead mover drives it), the drift round it; the mother squeaks.
// A resumed walk starts at any step: everyone is put where that step needs them.
/** @template {string} K */
const every = (/** @type {Partial<Record<K, number>>} */ f, /** @type {K} */ key, /** @type {number} */ dt, /** @type {number} */ gap, first = 0.6) => { f[key] = (f[key] ?? first) - dt; if (/** @type {number} */ (f[key]) > 0) return false; f[key] = gap; return true; };
function enterMoves(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
  const f = { k, h, mother: castOf(k, 'mother'), pup: castOf(k, 'pup'), bugs: castOf(k, 'bugs'), lumi: castOf(k, 'lumi'), hold: 0, mark: /** @type {ReturnType<typeof pillar> | null} */ (null) };
  const i = h.i;
  if (f.mother && f.mother.mode !== 'hang') f.mother.hang(MOTHER_AT);
  if (f.pup && f.pup.mode !== 'perch' && !f.pup.flying) f.pup.perch(PUP_AT);
  if (f.bugs) {
    if (i === 0) f.bugs.placeAt(BUG_START);
    if (i === 2) f.bugs.placeAt({ x: PUP_AT.x, z: PUP_AT.z, y: PUP_AT.y + 1.7 });
  }
  f.bugs?.rest(i === 0);
  if (i === 0) { f.lumi?.faceTo(HALL_LOOK); f.lumi?.goTo(LUMI_PAUSE); f.lumi?.soften(); }
  if (i === 1) { f.lumi?.faceTo(HALL_LOOK); f.lumi?.shine(); f.bugs?.call(); }
  if (i === 3 && k.cue) { f.mark = pillar({ x: MOTHER_AT.x, y: gy(k, MOTHER_AT.x, MOTHER_AT.z), z: MOTHER_AT.z }, { height: ARCH_MARK_HEIGHT }); k.scene.add(f.mark.obj); } // the way back: seen from the shelf, gone as she gets there
  return f;
}
/** @typedef {ReturnType<typeof enterMoves> & { mc?: number; pc?: number; bc?: number }} MovesState */
function updateMoves(/** @type {MovesState} */ f, /** @type {number} */ dt, /** @type {XZ} */ cat) {
  const { h, mother, pup, bugs, mark } = f;
  const i = h.i;
  mark?.update(dt, cat);
  if (i > 0 && every(f, 'mc', dt, 3.2) && mother) mother.call(); // (she hangs quiet while the first step leads into the hall: her spread wings under the arch would pull the eye there)
  if (i <= 2 && every(f, 'pc', dt, 2.4, 1.4) && pup) pup.call();
  if (i === 3 && every(f, 'pc', dt, 1.6, 1.2) && pup) pup.call();
  if (i === 0 && every(f, 'bc', dt, 3.6, 1) && bugs) bugs.call();
  if (i === 1 && every(f, 'bc', dt, 3.6, 1.5) && bugs) bugs.call();
  if (i === 2 && bugs) bugs.hoverAt({ x: PUP_AT.x, z: PUP_AT.z, y: PUP_AT.y + 1.7 });
  if (i === 3 && bugs && pup) bugs.hoverAt({ x: pup.group.position.x, z: pup.group.position.z, y: pup.group.position.y + 0.9 });
}

// ---- the finish scene -----------------------------------------------------------------------------------------------------------------------------------
// The mother lets go of the arch and flutters down to the pup; they circle together over the court while the glow-bugs swirl round them and the cave chimes three bright notes, then they flutter off into the hall. Lumi glows.
// Reduced motion: a still pose, mother and pup side by side over the court.
function reunionEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, cast, sparkle } = ctx;
  const mother = cast?.adopt?.('mother') ?? null, pup = cast?.adopt?.('pup') ?? null, bugs = cast?.adopt?.('bugs') ?? null, lumi = cast?.adopt?.('lumi') ?? null;
  const c = { x: PUP_HOME.x, y: 2.4, z: PUP_HOME.z - 0.6 };
  const here = { x: c.x, y: c.y, z: c.z };
  lumi?.faceTo({ x: c.x, z: c.z });
  let t = 0, notes = 0, circling = false;
  sparkle?.show?.('crystal-end', here);
  if (reduced) { mother?.placeAt({ x: c.x - 0.7, y: c.y, z: c.z }); pup?.placeAt({ x: c.x + 0.5, y: c.y - 0.2, z: c.z }); mother?.unorbit(); pup?.unorbit(); }
  else { mother?.flyTo({ x: c.x - 0.8, y: c.y + 0.2, z: c.z }, 3); pup?.flyTo({ x: c.x + 0.6, y: c.y - 0.1, z: c.z }, 3); }
  return {
    // mother and pup stay, circling together over the court, the bugs under them and Lumi watching
    stay: stayWith(ctx, { at: here, actors: [mother, pup, bugs, lumi], tick: () => bugs?.hoverAt({ x: c.x, z: c.z, y: c.y + 0.2 }), voice: 'chime', every: 4, lift: 0.8, dist: 4, height: 0.4 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced && t > 0.9 && !circling && mother && pup) { circling = true; mother.orbit(c.x, c.y + 0.1, c.z, 1.0, 1.7); pup.orbit(c.x, c.y - 0.1, c.z, 0.55, -2.2); }
      if (notes < 3 && t > 0.5 + notes * 0.6) { notes++; cues?.play('chime', here, { loop: false, volume: 0.7 }); (notes % 2 ? mother : pup)?.call(); bugs?.call(); }
      if (bugs) bugs.hoverAt({ x: c.x, z: c.z, y: c.y + 0.2 });
      mother?.update?.(dt); pup?.update?.(dt); bugs?.update?.(dt); lumi?.update?.(dt);
      return t >= (reduced ? 1.4 : 3.4);
    },
    dispose() {
      sparkle?.hide?.('crystal-end');
      lumi?.release?.();
      mother?.dispose?.(); pup?.dispose?.(); bugs?.dispose?.(); lumi?.dispose?.();
    },
  };
}

let registered = false;
export function registerCrystalActs() {
  if (registered) return;
  registered = true;
  registerActor('crystal-bat', makeBat);
  registerActor('crystal-bugs', makeBugs);
  registerActor('crystal-lumi', makeLumi);
  registerStepFx('crystal-moves', { enter: enterMoves, update: updateMoves, exit(/** @type {MovesState} */ f) { f.mark?.dispose(); } });
  registerEnding('crystal-reunion', reunionEnding);
}
