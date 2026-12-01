// =============================================================================
// PLACE JOBS, THE RIVER: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerRiverActs() is called once, from river.js.
// THE MOTHER (type 'river-duck'): the pond's own duck (world critters, adopted: hidden entry, userData.jobHeld, and put back on dispose), a good deal bigger so she reads from across the
// marsh; she quacks, waddles up the pond path toward the cat, turns and leads her back to the pond, and swims out to call from the water. THE DUCKLING (type 'river-duckling'): the job's
// own fluffy duckling (itemmeshes.js), out of sight until the reed it hides in is found, then it paddles (a bob and a tilt) after the cat; it never glides. THE REEDS (fx 'river-reeds'):
// three clumps sway beside the pond, one harder, and the duckling peeps from it. No text anywhere. Reduced motion: no bob, tilt or sway (the real clump leans, the duckling holds still).
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { buildItemMesh, geometry } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { SPOTS, PADDLE_TO, wetAt, WATER_Y, BANK_GAZE, duckAt } from './riverdata.js';

const wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the duck models face -z
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (k, x, z) => (k.groundY ? k.groundY(x, z) : 0);
const MOTHER_SCALE = 3.6; // on top of itemmeshes' own size: a big brown mallard with a green head, so the child spots the one that is calling
const MOTHER_LIFT = 0.17, DUCKLING_LIFT = 0.1; // the body rides this high over the water or the ground
const DUCKLING_SCALE = 1.7; // on top of itemmeshes' own size
const LEAD_START = 9, LEAD_FAR = 9, LEAD_SPEED = 3, CALL_EVERY = 3, TURN = 6, SWIM_BOOST = 1.6;
const castOf = (k, who) => k.cast?.actors?.get(who) ?? null;
const unlit = (root) => root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
function freeTree(root) {
  root.parent?.remove(root);
  const seen = new Set();
  root.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose?.(); }
    for (const m of o.material ? /** @type {import('three').Material[]} */ ([]).concat(o.material) : []) if (!seen.has(m)) { seen.add(m); m.dispose?.(); }
  });
}

// The shared walking of both ducks: toward `dest` at `speed`, the body turns to face the way it goes, and rides the water (WATER_Y) or the ground. Position and yaw only.
function mover(group, k) {
  const m = { dest: /** @type {{ x: number, z: number } | null} */ (null), speed: 1.5, yawGoal: /** @type {number | null} */ (null), moving: false };
  const p = group.position;
  m.settle = () => { p.y = wetAt(p.x, p.z) ? WATER_Y : gy(k, p.x, p.z); };
  m.step = (dt) => {
    m.moving = false;
    if (m.dest) {
      const d = dist2(p, m.dest), most = m.speed * dt;
      if (d <= most || d < 1e-6) { p.x = m.dest.x; p.z = m.dest.z; m.dest = null; } else { p.x += ((m.dest.x - p.x) / d) * most; p.z += ((m.dest.z - p.z) / d) * most; m.moving = true; m.yawGoal = yawTo(p.x, p.z, m.dest.x, m.dest.z); }
    }
    if (m.yawGoal !== null) { const dy = wrap(m.yawGoal - group.rotation.y), most = TURN * dt; group.rotation.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most; if (Math.abs(dy) <= most) m.yawGoal = null; }
    m.settle();
  };
  m.faceTo = (q) => { m.yawGoal = yawTo(p.x, p.z, q.x, q.z); if (k.reduced) { group.rotation.y = m.yawGoal; m.yawGoal = null; } };
  return m;
}

// A mallard: the fluffy duckling model (itemmeshes.js) in a mother's colours, a brown body and wings and a green head (its parts are told apart by where they sit).
function mallardMesh() {
  const g = /** @type {import('three').Group} */ (buildItemMesh('duckling'));
  g.traverse((o) => {
    if (!o.isMesh) return;
    const hex = o.material.color.getHex();
    if (hex === 0xffd83a) o.material.color.setHex(o.position.y > 0.04 ? 0x2f7d4a : 0x8b6a44); // head, body
    else if (hex === 0xf2c52e) o.material.color.setHex(0x6a4f32); // wings
  });
  return g;
}

// ---- the mother ---------------------------------------------------------------------------------------------------------
// opts: { at, yaw, routes, gaze, adopt (false: build her own duck instead of taking the pond's nearest) }. walkTo(p, speed): a point that names a route ({ ..., route }) walks the whole
// route (`turn` on a route point is where she turns round: she waits there, calling, until the cat is within LEAD_START, then she goes back and stops and calls whenever the cat is
// LEAD_FAR behind); a plain point is a swim or a waddle. At the end of a route she faces `gaze` and calls now and then.
function makeMother(actorCtx, opts, k) {
  const at = opts.at ?? { x: 0, z: 0 };
  const list = opts.adopt === false ? null : k?.session?.critters?.list;
  const free = Array.isArray(list) ? list.filter((e) => e?.type === 'duck' && e.group && !e.hidden && !e.group.userData?.jobHeld).sort((a, b) => dist2(a.group.position, at) - dist2(b.group.position, at)) : [];
  const entry = free[0] ?? null;
  let was = /** @type {{ visible: boolean, held: unknown } | null} */ (null);
  if (entry) { // the pond's own duck steps aside for her: the world's critter code leaves it alone (critters.js: `if (c.hidden) continue`) and it is not drawn while she is
    was = { visible: entry.group.visible, held: entry.group.userData.jobHeld };
    entry.hidden = true;
    entry.group.userData.jobHeld = true;
    entry.group.visible = false;
  }
  const group = new THREE.Group();
  group.name = 'river-mother';
  group.userData.noMerge = true;
  const body = /** @type {import('three').Group} */ (mallardMesh());
  body.rotation.y = Math.PI / 2;
  body.scale.multiplyScalar(opts.scale ?? MOTHER_SCALE);
  body.position.y = MOTHER_LIFT;
  unlit(body);
  group.add(body);
  actorCtx?.scene?.add(group);
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  const m = mover(group, k);
  m.settle();
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  const catAt = () => k?.session?.cat?.position ?? null;
  const far = (c, lim) => !!c && dist2(c, p) > lim;
  let route = /** @type {{ x: number, z: number, turn?: boolean }[] | null} */ (null), leg = 0, going = false, paused = false, ended = false, turned = false, atTurn = false, t = 0, lastCall = 0, callT = 0, gaze = null, disposed = false;
  const go = (q, s) => { m.dest = { x: q.x, z: q.z }; m.speed = s; };
  const speak = () => { callT = 0.8; lastCall = t; k?.cues?.play('call', { x: p.x, z: p.z }, { loop: false, volume: 0.9 }); };
  const actor = {
    group, voice: 'call', type: 'duck', adopted: !!entry,
    get moving() { return m.moving; },
    lookAt(q) { if (q) m.faceTo(q); },
    faceTo(q) { if (q) m.faceTo(q); },
    walkTo(q, speed = 1.4) {
      const r = q?.route ? opts.routes?.[q.route] : null;
      if (r) { route = r; leg = 0; going = true; paused = false; ended = false; turned = false; atTurn = false; gaze = opts.gaze ?? null; go(r[0], LEAD_SPEED); return; }
      route = null; going = false; ended = false;
      go(q, speed * (wetAt(q.x, q.z) ? SWIM_BOOST : 1));
    },
    sit() { m.dest = null; },
    call() { speak(); },
    act(a) { if (a === 'call' || a === 'hop' || a === 'shoo') speak(); },
    placeAt(q) { p.x = q.x; p.z = q.z; m.dest = null; m.settle(); },
    update(dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      const c = catAt();
      if (route && !ended) {
        if (atTurn) { // at the turn she waits, calling, until the cat is near
          if (!far(c, LEAD_START)) { atTurn = false; go(route[leg], LEAD_SPEED); } else { if (c) m.faceTo(c); if (t - lastCall > CALL_EVERY) speak(); }
        } else if (turned && going && !paused && far(c, LEAD_FAR)) { paused = true; m.dest = null; m.faceTo(c); speak(); }
        else if (paused) { if (!far(c, LEAD_FAR - 2)) { paused = false; go(route[leg], LEAD_SPEED); } else if (t - lastCall > CALL_EVERY) speak(); }
        if (going && !paused && !atTurn && dist2(p, route[leg]) < 0.15) {
          if (route[leg].turn && !turned) { turned = true; atTurn = true; leg += 1; speak(); if (c) m.faceTo(c); }
          else if (leg + 1 < route.length) { leg += 1; go(route[leg], LEAD_SPEED); }
          else { ended = true; if (gaze) m.faceTo(gaze); speak(); }
        }
      } else if (ended && t - lastCall > CALL_EVERY) speak();
      m.step(dt);
      if (!reduced) {
        const swimming = wetAt(p.x, p.z);
        const bob = m.moving ? (swimming ? 0.025 * Math.sin(t * 6) : 0.04 * Math.abs(Math.sin(t * 10))) : (swimming ? 0.012 * Math.sin(t * 2) : 0);
        const call = callT > 0 ? 0.06 * Math.sin((1 - callT / 0.8) * Math.PI) : 0;
        p.y += bob + call;
        body.rotation.z = m.moving && !swimming ? 0.12 * Math.sin(t * 10) : 0; // the waddle
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (entry) {
        entry.group.visible = /** @type {NonNullable<typeof was>} */ (was).visible;
        if (/** @type {NonNullable<typeof was>} */ (was).held === undefined) delete entry.group.userData.jobHeld; else entry.group.userData.jobHeld = /** @type {NonNullable<typeof was>} */ (was).held;
        entry.hidden = false;
      }
      freeTree(group);
    },
  };
  return actor;
}

// ---- the duckling -------------------------------------------------------------------------------------------------------
// opts: { at, yaw, hidden (out of sight until it is shown: show / call / walkTo) }. It paddles when it moves (a quick bob and a tilt side to side) and bobs gently when it stops.
function makeDuckling(actorCtx, opts, k) {
  const at = opts.at ?? { x: 0, z: 0 };
  const group = new THREE.Group();
  group.name = 'river-duckling';
  group.userData.noMerge = true;
  const body = /** @type {import('three').Group} */ (buildItemMesh('duckling')); // faces +x: turned to face -z like every actor
  body.rotation.y = Math.PI / 2;
  body.scale.multiplyScalar(opts.scale ?? DUCKLING_SCALE);
  body.position.y = DUCKLING_LIFT;
  unlit(body);
  group.add(body);
  group.position.set(at.x, gy(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const m = mover(group, k);
  m.settle();
  const reduced = !!actorCtx?.reducedMotion;
  const p = group.position;
  let shown = !opts.hidden, t = 0, callT = 0, disposed = false;
  group.visible = shown;
  const show = () => { shown = true; group.visible = true; };
  const actor = {
    group, voice: 'squeak', type: 'duckling',
    get moving() { return m.moving; },
    get shown() { return shown; },
    show,
    lookAt(q) { if (q) m.faceTo(q); },
    faceTo(q) { if (q) m.faceTo(q); },
    walkTo(q, speed = 1.4) { show(); m.dest = { x: q.x, z: q.z }; m.speed = speed; },
    sit() { m.dest = null; },
    call() { show(); callT = 0.6; k?.cues?.play('squeak', { x: p.x, z: p.z }, { loop: false, volume: 0.8 }); },
    act(a) { if (a === 'call' || a === 'hop') actor.call(); },
    placeAt(q) { p.x = q.x; p.z = q.z; m.dest = null; m.settle(); },
    update(dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      m.step(dt);
      if (reduced) { body.position.y = DUCKLING_LIFT; body.rotation.z = 0; return; }
      const swimming = wetAt(p.x, p.z);
      const hop = callT > 0 ? 0.1 * Math.sin((1 - callT / 0.6) * Math.PI) : 0;
      body.position.y = DUCKLING_LIFT + (m.moving ? 0.03 * Math.abs(Math.sin(t * 12)) : 0.01 * Math.sin(t * 2.4)) + hop; // paddling: a quick bob, never a glide
      body.rotation.z = m.moving ? 0.18 * Math.sin(t * (swimming ? 8 : 12)) : 0;
    },
    dispose() { if (disposed) return; disposed = true; freeTree(group); },
  };
  return actor;
}

// Her first view looks at the pond, where the calling comes from (the walk starts looking along the path). Logic only; not on a walk picked up again.
function makeLook(actorCtx, opts, k) {
  const c = k.session?.cat?.position;
  if (k.player?.setViewYaw && c && opts.at && !k.resumed) {
    const yaw = Math.atan2(-(opts.at.x - c.x), -(opts.at.z - c.z));
    if (Number.isFinite(yaw)) k.player.setViewYaw(yaw);
  }
  return { group: null, voice: 'call', update() {}, dispose() {} };
}

// ---- step effects ---------------------------------------------------------------------------------------------------
// The daily race's hoop can stand by the pond path (a checkpoint at the river's POIs): out of the way for the step.
const hush = {
  enter(k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// One clump of reeds: a bunch of tall thin blades (little three-sided spikes leaning a little), one mesh, standing at (0, 0, 0).
function clumpGeometry(seed) {
  const pos = [], idx = [];
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 14; i++) {
    const a = rnd() * Math.PI * 2, r = 0.05 + rnd() * 0.5, h = 1.5 + rnd() * 0.7, lean = (rnd() - 0.5) * 0.3;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, o = pos.length / 3;
    for (let j = 0; j < 3; j++) { const b = (j / 3) * Math.PI * 2; pos.push(cx + Math.cos(b) * 0.06, 0, cz + Math.sin(b) * 0.06); }
    pos.push(cx + lean, h, cz + lean * 0.5);
    idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 2, o + 2, o + 3, o); // outward-facing, so one-sided is enough
  }
  return geometry(pos, idx);
}

// Three clumps of reeds sway by the bank, one much harder: the one the duckling is in (step.items[0]). It peeps now and then, and once she is within PEEK m the duckling peeks out of it.
// Still, with the real one leaning a little, under reduced motion.
const PEEK = 5, PEEP_EVERY = 2.6;
const reeds = {
  enter(k, step) {
    const real = step.items[0];
    const material = litMaterial(0x7d9a4c);
    const list = SPOTS.map((q, i) => {
      const mesh = new THREE.Mesh(clumpGeometry(23 + i * 5), material);
      mesh.position.set(q.x, gy(k, q.x, q.z), q.z);
      mesh.name = 'river-reeds';
      mesh.castShadow = false; mesh.userData.noCast = true; mesh.userData.noMerge = true;
      k.scene.add(mesh);
      return { mesh, real: dist2(q, real) < 0.5, phase: i * 2.1 };
    });
    const duckling = castOf(k, 'duckling');
    duckling?.placeAt?.(duckAt(real));
    return { k, list, material, real, duckling, t: 0, next: 1.2 };
  },
  update(f, dt, cat) {
    f.t += dt;
    for (const w of f.list) {
      const amp = w.real ? 0.2 : 0.07;
      w.mesh.rotation.z = f.k.reduced ? (w.real ? 0.1 : 0) : Math.sin(f.t * (w.real ? 3.2 : 1.7) + w.phase) * amp;
      w.mesh.rotation.x = f.k.reduced ? 0 : Math.cos(f.t * (w.real ? 2.6 : 1.3) + w.phase) * amp * 0.6;
    }
    if (f.t >= f.next) { f.next = f.t + PEEP_EVERY; if (f.duckling?.shown) f.duckling.call(); else f.k.cues?.play('squeak', f.real, { loop: false, volume: 0.7 }); } // a thin peep from the real clump
    if (f.duckling && cat && dist2(cat, f.real) <= PEEK) f.duckling.show();
  },
  exit(f) {
    for (const w of f.list) { w.mesh.parent?.remove(w.mesh); w.mesh.geometry.dispose(); }
    f.material.dispose?.();
  },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------
// The mother and her duckling paddle out onto the pond side by side and she quacks once. Reduced motion: they are already out on the water.
function paddleEnding(ctx) {
  const { reduced, cues, actorCtx } = ctx;
  const k = { session: ctx.session, cues, groundY: ctx.groundY, reduced };
  const mum = ctx.cast?.adopt?.('mother') ?? makeMother(actorCtx, { at: ctx.session.cat.position, adopt: false }, k);
  const duckling = ctx.cast?.adopt?.('duckling') ?? makeDuckling(actorCtx, { at: ctx.session.cat.position }, k);
  duckling.show?.();
  if (reduced) { mum.placeAt(PADDLE_TO.mother); duckling.placeAt(PADDLE_TO.duckling); mum.faceTo(BANK_GAZE); duckling.faceTo(BANK_GAZE); } else { mum.walkTo(PADDLE_TO.mother, 1.4); duckling.walkTo(PADDLE_TO.duckling, 2.6); }
  let t = 0, quacked = false;
  return {
    update(dt) {
      t += dt;
      mum.update(dt);
      duckling.update(dt);
      if (t > 1.4 && !quacked) { quacked = true; mum.call(); }
      return t >= 2.6;
    },
    dispose() { mum.dispose(); duckling.dispose(); },
  };
}

let registered = false;
export function registerRiverActs() {
  if (registered) return;
  registered = true;
  registerActor('river-duck', makeMother);
  registerActor('river-duckling', makeDuckling);
  registerActor('river-look', makeLook);
  registerStepFx('river-hush', hush);
  registerStepFx('river-reeds', reeds);
  registerEnding('river-paddle', paddleEnding);
}
