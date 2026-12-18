// Skyreach, slice 2 (the wind glide, docs/superpowers/specs/2026-12-09-skyreach-design.md sections 3-5 and 10 tests 2-5): pure Node.
// The pure rules (world/skyglide.js) are driven by every steering pattern from both pads; a seeded bot walks the whole place through the live hook (world/skyglidelive.js)
// for 300 simulated seconds; nothing but the glide reads its height; the camera's pitch cap is the glide's, and only Skyreach's.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readdirSync, statSync } from 'node:fs';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/skyreachplan.js');
const G = await import('../src/world/skyglide.js');
const { createGlideLive } = await import('../src/world/skyglidelive.js');
const { build } = await import('../src/world/skyreach.js');
const { isWalkableAt, createPlayer, PITCH_MAX, DEFAULT_PITCH } = await import('../src/player.js');
const { collidePass, CAT_RADIUS } = await import('../src/playermove.js');
const { NO_TRAVERSAL } = await import('../src/traversallive.js');
const { cameraOffset } = await import('../src/catcam.js');
const { phrase } = await import('../src/clanphrases.js');
const { readSource } = await import('./helpers/readsrc.js');

const area = build(new THREE.Scene());
const { GLIDE } = G;
const DT = 1 / 60;
const inCollider = (/** @type {number} */ x, /** @type {number} */ z) => area.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
const inBounds = (/** @type {number} */ x, /** @type {number} */ z) => x >= area.bounds.minX && x <= area.bounds.maxX && z >= area.bounds.minZ && z <= area.bounds.maxZ;

// each island's own rim (the walk's colliders, split so a 1.8-million-frame bot stays quick)
const RIM_A = area.colliders.filter((c) => c.x < 21.5);
const RIM_B = area.colliders.filter((c) => c.x >= 21.5);
const nearRim = (/** @type {number} */ x) => (x < 21.5 ? RIM_A : RIM_B);
const must = (/** @type {boolean} */ ok, /** @type {() => string} */ msg) => { if (!ok) throw new Error(msg()); };

// standing on an island's grass, clear of every puff (the collider push puts her exactly c.r + her radius away: allow float rounding)
const onFreeGround = (/** @type {number} */ x, /** @type {number} */ z) => inBounds(x, z) && !!P.islandAt(x, z) && !nearRim(x).some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.35 - 1e-3);

// where on a pad she may press: the centre and eight points on its edge
const starts = (/** @type {{ x: number, z: number, r: number }} */ pad) => [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * (pad.r - 0.05), Math.sin(k * Math.PI / 4) * (pad.r - 0.05)])].map(([dx, dz]) => ({ x: pad.x + dx, z: pad.z + dz }));

// a steering pattern is a function of the frame number (and the glide's own time) giving { steer, dt }
/** @type {Record<string, (n: number) => { steer: number, dt: number }>} */
const PATTERNS = {
  'full left': () => ({ steer: -1, dt: DT }),
  'full right': () => ({ steer: 1, dt: DT }),
  alternating: (n) => ({ steer: Math.floor(n / 20) % 2 ? 1 : -1, dt: DT }),
  none: () => ({ steer: 0, dt: DT }),
  'a frame of NaN': (n) => ({ steer: n === 90 ? NaN : 1, dt: n === 90 || n === 200 ? NaN : DT }),
  'a 5 s hitch': (n) => ({ steer: 1, dt: n === 150 ? 5 : DT }),
  'a hidden tab (60 s)': (n) => ({ steer: -1, dt: n === 40 ? 60 : DT }),
  'slow frames (10 fps)': () => ({ steer: 1, dt: 0.1 }),
};

/** run one glide to its end; returns every frame's state for the checks */
function fly(/** @type {{ x: number, z: number }} */ from, /** @type {{ island: string }} */ pad, /** @type {(n: number) => { steer: number, dt: number }} */ pattern, reduced = false) {
  const st = G.startGlide({ x: from.x, z: from.z, pad, reduced });
  const frames = [{ x: st.x, z: st.z, y: G.glideY(st), t: st.t, phase: st.phase }];
  let n = 0;
  while (st.phase !== 'done' && n < 4000) {
    const { steer, dt } = pattern(n++);
    G.stepGlide(st, dt, steer);
    frames.push({ x: st.x, z: st.z, y: G.glideY(st), t: st.t, phase: st.phase });
  }
  return { st, frames, n };
}

describe('the glide simulation (spec section 10, test 2)', () => {
  for (const pad of P.PADS) {
    for (const [name, pattern] of Object.entries(PATTERNS)) {
      for (const reduced of [false, true]) {
        it(`from ${pad.id}, ${name}${reduced ? ', reduced motion' : ''}: she ends on the precomputed landing spot within the cap, never outside the bounds or the corridor, never too high or too steep`, () => {
          const landing = G.landingFor(pad);
          expect(P.HOP_OFFS.some((h) => h.x === landing.x && h.z === landing.z && h.island !== pad.island), 'a precomputed hop-off spot on the far island').toBe(true);
          for (const from of starts(pad)) {
            const { st, frames } = fly(from, pad, pattern, reduced);
            expect(st.phase, 'every glide ends').toBe('done');
            expect(Math.hypot(st.x - landing.x, st.z - landing.z), 'ends on the landing spot').toBeLessThan(0.05);
            expect(st.t, 'within the hard cap').toBeLessThanOrEqual(GLIDE.maxSec);
            expect(G.glideY(st)).toBe(0);
            const L = Math.hypot(landing.x - from.x, landing.z - from.z);
            const ux = (landing.x - from.x) / L;
            const uz = (landing.z - from.z) / L;
            let prev = frames[0];
            for (const f of frames) {
              expect(Number.isFinite(f.x) && Number.isFinite(f.z) && Number.isFinite(f.y)).toBe(true);
              expect(inBounds(f.x, f.z), 'inside the walkable bounds').toBe(true);
              expect(f.y).toBeGreaterThanOrEqual(0);
              expect(f.y).toBeLessThanOrEqual(4.5);
              // the sideways offset from the take-off-to-landing line never exceeds the corridor
              const off = Math.abs(-(f.x - from.x) * uz + (f.z - from.z) * ux);
              expect(off, 'inside the +-2.5 m corridor').toBeLessThanOrEqual(GLIDE.corridor + 1e-6);
              // she is never inside a collider while she is near the ground (the rims are flown over at 3 m and more)
              if (f.y < 0.5) expect(inCollider(f.x, f.z), `near the ground at ${f.x}, ${f.z}`).toBe(false);
              // the descent is never steeper than 25 degrees (over frames that moved her sideways at all)
              const run = Math.hypot(f.x - prev.x, f.z - prev.z);
              if (!reduced && run > 0.02 && f.t - prev.t < 0.2 && f.y < prev.y) expect(Math.atan((prev.y - f.y) / run) * 180 / Math.PI, `descent at t=${f.t}`).toBeLessThanOrEqual(GLIDE.maxAngle);
              prev = f;
            }
          }
        });
      }
    }
  }

  it('the stick never moves the end: full left, full right and none all land on the same spot, and the last 1.5 m of the arc are straight', () => {
    const pad = P.PAD_A;
    const ends = ['full left', 'full right', 'none'].map((k) => fly({ x: pad.x, z: pad.z }, pad, PATTERNS[k]).st);
    for (const e of ends) expect([e.x, e.z]).toEqual([ends[0].x, ends[0].z]);
    // the bend really bends mid-glide, and fades to nothing over the last 1.5 m (the offset 1.5 m out is below the corridor, 0.3 m out below a fifth of it)
    const right = fly({ x: pad.x, z: pad.z }, pad, PATTERNS['full right']).frames;
    expect(Math.max(...right.map((f) => Math.abs(f.z - pad.z)))).toBeGreaterThan(2);
    for (const f of right) {
      const toEnd = Math.hypot(f.x - ends[0].x, f.z - ends[0].z);
      if (toEnd <= GLIDE.straighten) expect(Math.abs(f.z - ends[0].z)).toBeLessThanOrEqual(GLIDE.corridor * (toEnd / GLIDE.straighten) + 0.05);
    }
  });

  it('the arc is the spec\'s: 2.5 s of lift to 4 m, 3.5 s of glide, 0.4 s ease-down, about 6.4 s in all; the progress never goes backwards', () => {
    expect([GLIDE.liftSec, GLIDE.glideSec, GLIDE.landSec, GLIDE.liftH, GLIDE.maxSec]).toEqual([2.5, 3.5, 0.4, 4, 9]);
    expect(G.GLIDE_TOTAL).toBeCloseTo(6.4, 9);
    expect(G.heightAt(GLIDE.liftSec)).toBeCloseTo(4, 9);
    expect(G.heightAt(0)).toBe(0);
    expect(G.heightAt(G.GLIDE_TOTAL)).toBe(0);
    let last = -1;
    for (let t = 0; t <= G.GLIDE_TOTAL + 0.1; t += 0.005) {
      const s = G.progressAt(t);
      expect(s).toBeGreaterThanOrEqual(last - 1e-12);
      expect(s).toBeLessThanOrEqual(1 + 1e-12);
      last = s;
    }
    expect(G.progressAt(G.GLIDE_TOTAL)).toBe(1);
    // the pad is 18 m from the far pad; she crosses that gap in the 3.5 s glide
    expect(G.progressAt(GLIDE.liftSec)).toBeLessThan(0.15); // the lift barely moves her
  });

  it('a frame hitch, a hidden tab or reduced motion PLACES her: no frame is left mid-air, and the placed state is flagged', () => {
    const hitch = fly({ x: P.PAD_A.x, z: P.PAD_A.z }, P.PAD_A, PATTERNS['a 5 s hitch']);
    expect(hitch.st.placed).toBe(true);
    const reduced = fly({ x: P.PAD_A.x, z: P.PAD_A.z }, P.PAD_A, PATTERNS.none, true);
    expect(reduced.frames.every((f) => f.y === 0)).toBe(true); // simulated, not drawn
    expect(reduced.frames.slice(0, -1).every((f) => f.x === P.PAD_A.x && f.z === P.PAD_A.z)).toBe(true); // she stays on the pad, then is placed
    expect(reduced.st.t).toBeCloseTo(G.GLIDE_TOTAL, 1);
  });

  it('padAt finds the pad she stands in (and nothing between the islands); landingFor is a precomputed spot on the other island', () => {
    expect(G.padAt(P.PAD_A.x, P.PAD_A.z)).toBe(P.PAD_A);
    expect(G.padAt(P.PAD_B.x + 2, P.PAD_B.z)).toBe(P.PAD_B);
    expect(G.padAt(P.SKYREACH_SPAWN.x, P.SKYREACH_SPAWN.z)).toBeNull();
    expect(G.padAt((P.PAD_A.x + P.PAD_B.x) / 2, 0)).toBeNull();
    expect(G.landingFor(P.PAD_A)).toBe(P.HOP_OFFS.find((h) => h.id === 'hop-b'));
    expect(G.landingFor(P.PAD_B)).toBe(P.HOP_OFFS.find((h) => h.id === 'hop-a'));
    // the landing spots are free: not in a collider, inside the bounds, on the walkable ground
    for (const h of P.HOP_OFFS) expect(isWalkableAt(area, h.x, h.z), h.id).toBe(true);
  });
});

// ---- the whole place, through the live hook -------------------------------------------------------------------------------------------------------------------------

/** a small seeded random number generator (mulberry32) */
function rng(/** @type {number} */ seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** the walk's frame, in miniature: the traversal hook first, then the mover (not while the glide holds her), then the life */
function makeWalk(/** @type {boolean} */ reduced) {
  const cat = new THREE.Object3D();
  cat.position.set(P.SKYREACH_SPAWN.x, 0, P.SKYREACH_SPAWN.z);
  const keys = { x: 0, z: 0, held: false };
  const player = {
    pitchMax: PITCH_MAX,
    speedFactor: 1,
    perchY: 0,
    addOrbit() {},
    halt() {},
    get inputActive() { return keys.held; },
    inputDirection() { return keys.held ? { x: keys.x, z: keys.z } : { x: 0, z: 0 }; },
  };
  const session = { cat, traversal: NO_TRAVERSAL, hopLift: 0, idleTime: 1, perched: null, fight: null };
  const life = createGlideLive({ player, reducedMotion: reduced, ground: null });
  const camera = new THREE.PerspectiveCamera();
  const velocity = new THREE.Vector3();
  const ctx = { cat, player, session };
  let t = 0;
  return {
    cat, keys, player, session, life, camera,
    frame(/** @type {number} */ dt) {
      session.traversal.update(dt, t, ctx);
      if (player.speedFactor > 0 && keys.held && Number.isFinite(dt)) { // (a held player does not move: speedFactor 0, as game/avatar.js resets it each frame after the mover)
        const m = Math.hypot(keys.x, keys.z) || 1;
        velocity.set((keys.x / m) * 5, 0, (keys.z / m) * 5);
        cat.position.x += velocity.x * dt;
        cat.position.z += velocity.z * dt;
        collidePass(cat, velocity, 0, nearRim(cat.position.x), area.bounds, [], [], null);
      }
      player.speedFactor = 1;
      session.traversal.late(dt, t, ctx);
      life.update(dt, t, cat.position, camera, session);
      if (Number.isFinite(dt)) t += dt;
    },
  };
}

describe('a bot walks the whole place for 300 simulated seconds (spec section 10, test 3)', () => {
  it('200 seeds: after every step she is supported (on a free spot) or in a glide with a live landing target, every glide ends on its spot in time, and nothing is ever stuck', () => {
    let glides = 0;
    let placed = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const rand = rng(seed * 7919);
      const w = makeWalk(seed % 4 === 0); // one walk in four has reduced motion
      let heading = 0;
      let holdLeft = 0;
      let glideStart = -1;
      let landing = /** @type {{ x: number, z: number } | null} */ (null);
      let simT = 0;
      let wasActive = false;
      for (let n = 0; n < 300 * 30; n++) {
        // the bot: new heading every half to two seconds, sometimes towards a pad, sometimes idle; Glide when it is offered, most of the time
        if ((holdLeft -= 1 / 30) <= 0) {
          holdLeft = 0.5 + rand() * 1.5;
          const nearest = P.PADS.reduce((a, b) => (Math.hypot(a.x - w.cat.position.x, a.z - w.cat.position.z) < Math.hypot(b.x - w.cat.position.x, b.z - w.cat.position.z) ? a : b));
          heading = rand() < 0.45 ? Math.atan2(nearest.z - w.cat.position.z, nearest.x - w.cat.position.x) : rand() * Math.PI * 2;
          w.keys.held = rand() < 0.88;
        }
        w.keys.x = Math.cos(heading);
        w.keys.z = Math.sin(heading);
        if (w.life.promptAt(w.cat.position) && rand() < 0.3) w.life.interact();
        if (w.life.active && rand() < 0.1) must(w.session.traversal.jump(/** @type {any} */ ({})) === true, () => 'the hop button is swallowed in the air');
        // a frame: mostly 1/30 s; in the air sometimes a hitch or a frame of NaN
        let dt = 1 / 30;
        if (w.life.active) { const r = rand(); if (r < 0.01) dt = 0.5 + rand() * 5; else if (r < 0.02) dt = NaN; }
        w.frame(dt);
        if (Number.isFinite(dt)) simT += dt;
        const { x, z } = w.cat.position;
        if (w.life.active) {
          must(w.life.landing !== null, () => 'a live landing target');
          must(inBounds(x, z), () => 'inside the bounds in the air');
          if (!wasActive) { glideStart = simT; landing = w.life.landing; glides++; }
          must(simT - glideStart <= GLIDE.maxSec + 1e-6, () => `seed ${seed}: a glide in progress is inside the cap`);
          must(w.session.traversal.busy === true, () => 'busy in the air');
        } else {
          must(w.life.landing === null, () => 'no landing target on the ground');
          must(onFreeGround(x, z), () => `seed ${seed}: supported on a free spot at ${x}, ${z}`);
          must(w.session.hopLift === 0 && w.cat.position.y === 0, () => 'no lift on the ground');
          if (wasActive) {
            must(Math.hypot(x - /** @type {any} */ (landing).x, z - /** @type {any} */ (landing).z) < 0.05, () => `seed ${seed}: a glide ends on its landing spot`);
            if (dt >= GLIDE.hitchSec) placed++;
          }
        }
        wasActive = w.life.active;
      }
      expect(w.life.active && simT - glideStart > GLIDE.maxSec).toBe(false);
    }
    expect(glides, 'the bot really did glide (both ways, many times)').toBeGreaterThan(400);
    expect(placed, 'and some glides were ended by a hitch').toBeGreaterThan(0);
  }, 120000);

  it('the hook is hung on the walk, swallows the jump while she flies, and is given back on dispose (with the walk\'s own pitch cap)', () => {
    const w = makeWalk(false);
    expect(w.player.pitchMax).toBe(GLIDE.pitchMax);
    w.frame(DT);
    expect(w.session.traversal).not.toBe(NO_TRAVERSAL);
    expect(w.session.traversal.jump(/** @type {any} */ ({}))).toBe(false); // on the ground the walk's own jump answers
    w.cat.position.set(P.PAD_A.x, 0, P.PAD_A.z);
    expect(w.life.promptAt(w.cat.position)).toBe(phrase('skyreach.glide'));
    w.life.interact();
    w.frame(DT);
    expect(w.life.active).toBe(true);
    for (let i = 0; i < 100; i++) w.frame(DT);
    expect(w.session.hopLift).toBeGreaterThan(0.5);
    expect(w.life.promptAt(w.cat.position)).toBeNull(); // no second offer in the air
    w.life.dispose(); // the walk ends mid-glide: she is set down on the landing spot
    expect(Math.hypot(w.cat.position.x - P.HOP_OFFS[0].x, w.cat.position.z - P.HOP_OFFS[0].z)).toBeLessThan(0.05);
    expect(w.session.traversal).toBe(NO_TRAVERSAL);
    expect(w.session.hopLift).toBe(0);
    expect(w.player.pitchMax).toBe(PITCH_MAX);
  });

  it('walking over a pad offers Glide but never glides by itself; nothing is offered off the pads', () => {
    const w = makeWalk(false);
    for (let i = 0; i < 400; i++) w.frame(DT);
    w.keys.held = true;
    w.keys.x = 1;
    w.keys.z = 0;
    let offered = 0;
    for (let i = 0; i < 400 && w.cat.position.x < 14; i++) {
      w.frame(DT);
      if (w.life.promptAt(w.cat.position)) offered++;
      expect(w.life.active).toBe(false);
    }
    expect(offered).toBeGreaterThan(5);
    expect(w.life.promptAt(P.SKYREACH_SPAWN)).toBeNull();
  });
});

// ---- no height leaks (spec section 10, test 4) ---------------------------------------------------------------------------------------------------------------------

function sources(/** @type {string} */ dir = 'src') {
  /** @type {string[]} */ const out = [];
  for (const name of readdirSync(new URL(`../${dir}/`, import.meta.url))) {
    const rel = `${dir}/${name}`;
    if (statSync(new URL(`../${rel}`, import.meta.url)).isDirectory()) out.push(...sources(rel));
    else if (name.endsWith('.js')) out.push(rel);
  }
  return out;
}

// ---- the real mover, not the miniature walk ---------------------------------------------------------------------------------------------------------------------------
// The miniature walk above never runs createPlayer().update, so it cannot see the rim puffs push a held cat (review finding 1). These do: the real mover,
// the area's own colliders, the hook's own frame order. The collider push is skipped only while the glide carries her (player.carried), never otherwise.

/** one glide through the real mover, no steering, from a pad's centre: the worst gap (m) between her and the arc over every frame that the glide carried her */
function realGlide(/** @type {{ x: number, z: number, id: string }} */ pad) {
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(camera, null, { headless: true });
  const cat = new THREE.Object3D();
  cat.position.set(pad.x, 0, pad.z);
  player.setAvatar(cat, 3);
  player.setReducedMotion(false);
  player.enable();
  const session = { cat, traversal: NO_TRAVERSAL, hopLift: 0, idleTime: 1, perched: null, fight: null, areaData: area };
  const life = createGlideLive({ player, reducedMotion: false, ground: null });
  const ctx = { cat, player, session };
  life.update(0, 0, cat.position, camera, session);
  life.promptAt(cat.position);
  life.interact(); // Glide: begins on this frame's update
  const arc = G.startGlide({ x: pad.x, z: pad.z, pad: /** @type {any} */ (pad), reduced: false });
  let t = 0;
  let worst = 0;
  let flown = 0;
  for (let n = 0; n < 1000; n++) {
    const flying = life.active; // the hook carries her this frame only if a glide was already running at its start
    session.traversal.update(DT, t, ctx);
    player.update(DT, area.colliders, area.bounds, [], []);
    life.update(DT, t, cat.position, camera, session);
    if (flying) {
      G.stepGlide(arc, DT, 0); // the stick is not held: the same steer the live hook computes
      worst = Math.max(worst, Math.hypot(cat.position.x - arc.x, cat.position.z - arc.z));
      flown++;
    }
    t += DT;
    if (!flying && !life.active) break;
  }
  return { worst, flown, landed: Math.hypot(cat.position.x - arc.tx, cat.position.z - arc.tz), stillFlying: life.active, pitchMax: player.pitchMax };
}

describe('the rim puffs do not push a gliding cat (review finding 1: the real mover, the area\'s colliders)', () => {
  it('from either pad, every frame of the arc is within 5 cm of where the glide puts her, and the landing spot is exact', () => {
    for (const pad of P.PADS) {
      const r = realGlide(pad);
      expect(r.flown, `a glide from ${pad.id} really ran`).toBeGreaterThan(300);
      expect(r.worst, `from ${pad.id}: the worst gap between her and the arc`).toBeLessThan(0.05);
      expect(r.landed, `from ${pad.id}: the landing spot`).toBeLessThan(0.05);
      expect(r.stillFlying, `from ${pad.id}: the glide ended`).toBe(false);
    }
  });

  it('walking is unchanged: a cat standing inside a puff is pushed out of it, to the puff\'s rim plus her radius, when nothing carries her', () => {
    const camera = new THREE.PerspectiveCamera();
    const player = createPlayer(camera, null, { headless: true });
    player.enable(); // the mover does nothing until the player is enabled
    for (const c of [RIM_A[0], RIM_B[0]]) {
      const cat = new THREE.Object3D();
      cat.position.set(c.x + c.r * 0.5, 0, c.z); // inside the puff
      player.setAvatar(cat, 3);
      player.carried = false;
      player.update(DT, [c], area.bounds, [], []);
      expect(Math.hypot(cat.position.x - c.x, cat.position.z - c.z), 'pushed out, not through').toBeGreaterThanOrEqual(c.r + CAT_RADIUS - 1e-6);
    }
  });

  it('while carried, the same puff does not move her: the push is skipped for the glide only', () => {
    const camera = new THREE.PerspectiveCamera();
    const player = createPlayer(camera, null, { headless: true });
    player.enable();
    const c = RIM_A[0];
    const cat = new THREE.Object3D();
    cat.position.set(c.x + c.r * 0.5, 0, c.z);
    player.setAvatar(cat, 3);
    player.carried = true;
    player.update(DT, [c], area.bounds, [], []);
    expect(cat.position.x).toBeCloseTo(c.x + c.r * 0.5, 9);
    expect(cat.position.z).toBeCloseTo(c.z, 9);
  });
});

describe('no height leaks (spec section 10, test 4)', () => {
  const files = sources();
  const mine = ['src/world/skyglide.js', 'src/world/skyglidelive.js'];
  it('nothing but skyglide.js and skyglidelive.js reads the glide height, and only the live imports the rules', () => {
    expect(files.filter((f) => /\bglideY\b/.test(readSource(f)))).toEqual(mine);
    for (const f of files) if (!mine.includes(f)) expect(readSource(f), f).not.toMatch(/from '\.\/skyglide\.js'|from '\.\.\/world\/skyglide\.js'/);
    expect(files.filter((f) => /skyglide\.js'/.test(readSource(f)) && f !== 'src/world/skyglidelive.js')).toEqual([]);
    expect(files.filter((f) => /skyglidelive\.js'/.test(readSource(f)))).toEqual(['src/world/skyreach.js']);
  });
  it('the glide never writes perchY (the finds and the perch chain must not see it), nor reads the walk\'s ground height as its own', () => {
    for (const f of mine) {
      const code = readSource(f).split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n').replace(/\/\/.*$/gm, '');
      expect(code, f).not.toMatch(/perchY\s*(=|\+=|-=)[^=]/);
      expect(code, f).not.toMatch(/\.perched\s*=[^=]/);
    }
  });
  it('the only walk field the live writes for the drawn lift is hopLift, which game/avatar.js adds and nothing else reads', () => {
    expect(readSource('src/world/skyglidelive.js')).toMatch(/session\.hopLift = lift/);
    expect(readSource('src/game/avatar.js')).toMatch(/\(s\.hopLift \|\| 0\)/);
  });
});

// ---- the camera (spec section 4, test 5) -------------------------------------------------------------------------------------------------------------------------------

describe('the camera cap (spec section 10, test 5)', () => {
  function harness() {
    const camera = new THREE.PerspectiveCamera();
    const player = createPlayer(camera, /** @type {any} */ ({ addEventListener() {} }));
    const cat = new THREE.Object3D();
    player.setAvatar(cat, 3);
    player.setReducedMotion(true);
    player.enable();
    return { camera, player };
  }
  it('with Skyreach off PITCH_MAX is exactly 0.85 and the player\'s cap is it: pitching down all the way gives the 0.85 camera', () => {
    expect(PITCH_MAX).toBe(0.85);
    const { camera, player } = harness();
    expect(player.pitchMax).toBe(0.85);
    player.addOrbit(0, 100000);
    player.update(DT);
    const e = cameraOffset(0, 0.85);
    expect(camera.position.y).toBeCloseTo(e.y, 6);
    expect(DEFAULT_PITCH).toBe(0.18);
  });
  it('with the Skyreach cap she can never pitch the camera below it, however long she pushes (mouse, touch and pad all use the two clamps)', () => {
    const { camera, player } = harness();
    player.addOrbit(0, 100000); // already at 0.85
    createGlideLive({ player: /** @type {any} */ (player) }); // the cap brings it inside at once
    player.update(DT);
    const capped = cameraOffset(0, GLIDE.pitchMax);
    expect(camera.position.y).toBeCloseTo(capped.y, 6);
    for (let i = 0; i < 50; i++) { player.addOrbit(0, 5000); player.update(DT); expect(camera.position.y).toBeLessThanOrEqual(capped.y + 1e-6); }
    expect(GLIDE.pitchMax).toBe(0.45);
    // up is untouched: she can still look level or up
    player.addOrbit(0, -100000);
    player.update(DT);
    expect(camera.position.y).toBeLessThan(capped.y);
  });
  it('the two clamps read the player\'s own cap, and the walk\'s constant stays one line in player.js', () => {
    const src = readSource('src/player.js');
    expect(src.match(/-0\.25, api\.pitchMax\)/g)).toHaveLength(2);
    expect(src).not.toMatch(/-0\.25, PITCH_MAX\)/);
    expect(src).toMatch(/export const PITCH_MAX = 0\.85;/);
  });
});

describe('Glide on keyboard, gamepad and phone (spec section 5)', () => {
  it('is the walk\'s one action (the area life\'s promptAt and interact): E on a keyboard, the pad\'s button via padFix, the yellow tappable pill on a phone (it drops the "E — ")', () => {
    expect(phrase('skyreach.glide')).toBe('E — Glide');
    const hud = readSource('src/ui/hud.js');
    expect(hud).toMatch(/text\.replace\(\/\^E\\s\+—\\s\+\/, ''\)/); // the phone's pill shows "Glide"
    expect(hud).toMatch(/hud-prompt-btn/);
    expect(readSource('src/game/interacthandle.js')).toMatch(/s\.prompt\.kind === 'area-life'[\s\S]{0,200}interact\?\.\(\)/);
    expect(readSource('src/style.css')).toMatch(/\.hud-prompt-btn \{[^}]*min-height: 44px; min-width: 44px/);
  });
  it('adds nothing to a normal walk: no new element, no new key, no new setting, no save key', () => {
    for (const f of ['src/ui/hud.js', 'src/ui/touchui.js', 'src/saveformat.js', 'test/fixtures/save-keys.json']) expect(readSource(f), f).not.toMatch(/skyglide|skyreach/i);
  });
});
