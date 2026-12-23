// The parachute on a walk (src/world/skychutestage.js, skychutesecond.js, skychutewrap.js, skyreachtoys.js; off with ?skychute=0): cat one and cat two ride up,
// take a chute, jump and land on a safe spot; a pause holds her, a hitch or a hidden tab or the walk ending places her; reduced motion places her at once;
// the awards are existing types; the toys answer either cat; the wrapper leaves Skyreach untouched with the switch off.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });

const { setSkychute } = await import('../src/skychuteflag.js');
const PL = await import('../src/world/skychuteplan.js');
const { CHUTE } = await import('../src/world/skychute.js');
const { createSkychuteStage } = await import('../src/world/skychutestage.js');
const { withSkychute } = await import('../src/world/skychutewrap.js');
const { offerAt } = await import('../src/world/skychuteoffer.js');
const { toyAt, createSkyreachToys, BOUNCE } = await import('../src/world/skyreachtoys.js');
const { islandAt } = await import('../src/world/skyreachplan.js');
const { build } = await import('../src/world/skyreach.js');
const { hopIfAny } = await import('../src/game/walkreach.js');

const rng = (/** @type {number} */ a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ground = { y: () => 0, lift: (/** @type {number} */ x, /** @type {number} */ z) => (PL.onCloudC(x, z) ? PL.CLOUD_C.top : 0) };
const onGrass = (/** @type {{ x: number, z: number }} */ p) => !!islandAt(p.x, p.z);

/** A walk with one stage on it: cat one, her player, the session and a traversal like the walk's. */
function makeWalk(o = /** @type {{ reduced?: boolean, aim?: () => { x: number, z: number } | null }} */ ({})) {
  const scene = new THREE.Scene();
  const cat = new THREE.Object3D();
  /** @type {{ type: string, key: string }[]} */ const awards = [];
  const aim = o.aim ?? (() => null);
  const player = { halt() {}, speedFactor: 1, get inputActive() { return !!aim(); }, inputDirection: () => /** @type {{ x: number, z: number }} */ (aim()), pitchMax: 1.2, carried: false, addOrbit() {} };
  const traversal = { update() {}, jump: () => false, late() {}, busy: false, speed: null };
  /** @type {any} */ const session = { cat, traversal, hopLift: 0, idleTime: 0, perched: null, fight: null, fx: { burst() {} } };
  const camera = new THREE.Object3D();
  const stage = createSkychuteStage({ scene, player, reducedMotion: !!o.reduced, tier: null, audio: undefined, ground, log: { awardOnce: (type, key) => { awards.push({ type, key }); } } });
  let t = 0;
  /** One walk frame: the traversal, then the place's life (the order of src/boot/walkframe.js). @param {number} dt */
  const frame = (dt) => {
    session.hopLift = 0; // the glide writes it afresh every frame
    session.traversal.update(dt, t, { cat, player, session });
    stage.update(dt, (t += Number.isFinite(dt) && dt > 0 ? dt : 0), camera, session);
    session.traversal.late(dt, t, {});
  };
  const at = (/** @type {{ x: number, z: number }} */ p) => { cat.position.set(p.x, ground.lift(p.x, p.z), p.z); };
  const press = (/** @type {{ x: number, z: number }} */ p) => { at(p); const line = stage.promptAt(p); stage.interact(); return line; };
  frame(1 / 60);
  return { scene, cat, player, session, stage, frame, at, press, awards, camera, base: traversal };
}

/** Ride until she is down (or the frame cap). @param {ReturnType<typeof makeWalk>} w @param {() => number} dt */
function rideOut(w, dt, cap = 40000) {
  let n = 0, top = 0;
  w.frame(dt()); // the press starts her ride on the next frame
  while (w.stage.riding && n++ < cap) { w.frame(dt()); top = Math.max(top, w.session.hopLift); }
  return { n, top };
}

afterEach(() => setSkychute(null));

describe('cat one on the third cloud (skychutestage.js)', () => {
  it('rides up, puts on a chute, jumps, drifts and lands on the grass at every frame length, steering anywhere', () => {
    const dts = [1 / 240, 1 / 60, 1 / 30, 0.05, 0.2, 0.49];
    for (const [k, dt] of dts.entries()) {
      const r = rng(k + 11);
      let aim = /** @type {{ x: number, z: number } | null} */ (null);
      const w = makeWalk({ aim: () => aim });
      expect(w.press(PL.PAD_C)).toMatch(/updraft/);
      w.frame(dt);
      expect(w.stage.riding).toBe(true);
      const up = rideOut(w, () => dt);
      expect(up.top).toBeGreaterThan(dt < 0.1 ? 25 : 0);
      expect(Math.hypot(w.cat.position.x - PL.ARRIVE_C.x, w.cat.position.z - PL.ARRIVE_C.z)).toBeLessThan(0.01);
      expect(w.press(PL.RACK)).toMatch(/parachute/);
      expect(w.stage.me.worn).not.toBeNull();
      expect(w.press(PL.STEP)).toMatch(/Jump/);
      w.frame(dt);
      expect(w.stage.riding).toBe(true);
      let n = 0;
      while (w.stage.riding && n++ < 40000) { if (n % 30 === 0) { const a = r() * Math.PI * 2; aim = r() < 0.2 ? null : { x: Math.cos(a), z: Math.sin(a) }; } w.frame(dt); }
      expect(w.stage.riding).toBe(false);
      expect(onGrass(w.cat.position)).toBe(true);
      expect(w.cat.position.y).toBe(0);
      expect(w.player.carried).toBe(false);
      expect(w.stage.me.worn).toBeNull(); // the chute went back to the rack
      expect(w.awards.map((a) => a.type).every((ty) => ty === 'play' || ty === 'scenic')).toBe(true);
      expect(w.awards.some((a) => a.key === 'skychute-land')).toBe(true);
      w.stage.dispose();
    }
  });

  it('a pause (dt 0, NaN, negative) holds her where she is; a hitch of half a second places her', () => {
    const w = makeWalk();
    w.press(PL.PAD_C);
    for (let i = 0; i < 60; i++) w.frame(1 / 60);
    const st = /** @type {NonNullable<typeof w.stage.me.st>} */ (w.stage.me.st);
    const was = { x: st.x, y: st.y, z: st.z, t: st.t };
    for (const dt of [0, NaN, -1, 0, Infinity * 0]) w.frame(dt);
    expect({ x: st.x, y: st.y, z: st.z, t: st.t }).toEqual(was);
    expect(w.stage.riding).toBe(true);
    w.frame(CHUTE.hitchSec);
    expect(w.stage.riding).toBe(false);
    expect(PL.onCloudC(w.cat.position.x, w.cat.position.z)).toBe(true);
    w.stage.dispose();
  });

  it('a hidden tab places her on her landing at once', () => {
    const doc = /** @type {any} */ (globalThis.document);
    /** @type {Record<string, () => void>} */ const heard = {};
    const add = doc.addEventListener, rem = doc.removeEventListener;
    doc.addEventListener = (/** @type {string} */ n, /** @type {() => void} */ f) => { heard[n] = f; };
    doc.removeEventListener = () => {};
    try {
      const w = makeWalk();
      w.press(PL.PAD_C); rideOut(w, () => 1 / 60);
      w.press(PL.RACK); w.press(PL.STEP);
      for (let i = 0; i < 240; i++) w.frame(1 / 60);
      expect(w.stage.me.st?.phase).toBe('drift');
      doc.hidden = true;
      heard.visibilitychange();
      doc.hidden = false;
      expect(w.stage.riding).toBe(false);
      expect(onGrass(w.cat.position)).toBe(true);
      w.stage.dispose();
    } finally { doc.addEventListener = add; doc.removeEventListener = rem; }
  });

  it('reduced motion places her at once: the ride up and the jump each take one frame', () => {
    const w = makeWalk({ reduced: true });
    w.press(PL.PAD_C); w.frame(1 / 60); w.frame(1 / 60);
    expect(w.stage.riding).toBe(false);
    expect(PL.onCloudC(w.cat.position.x, w.cat.position.z)).toBe(true);
    w.press(PL.RACK); w.press(PL.STEP); w.frame(1 / 60); w.frame(1 / 60);
    expect(w.stage.riding).toBe(false);
    expect(onGrass(w.cat.position)).toBe(true);
    w.stage.dispose();
  });

  it('leaving the place mid-drift puts her down and gives the walk its traversal and pitch back', () => {
    const w = makeWalk();
    const orig = w.base;
    w.press(PL.PAD_C); rideOut(w, () => 1 / 60);
    expect(w.session.traversal).not.toBe(orig);
    expect(w.player.pitchMax).toBe(CHUTE.pitchMax);
    w.press(PL.RACK); w.press(PL.STEP);
    for (let i = 0; i < 300; i++) w.frame(1 / 60);
    expect(w.stage.riding).toBe(true);
    w.stage.dispose();
    expect(w.session.traversal).toBe(orig);
    expect(onGrass(w.cat.position)).toBe(true);
    expect(w.player.pitchMax).not.toBe(CHUTE.pitchMax);
  });

  it('the hop folds the canopy in the drift and jumps at the step; never more than about 26 degrees down', () => {
    expect(CHUTE.pitchMax).toBeLessThanOrEqual((26 * Math.PI) / 180 + 1e-3);
    const w = makeWalk();
    w.press(PL.PAD_C); rideOut(w, () => 1 / 60);
    w.press(PL.RACK); w.at(PL.STEP);
    expect(w.session.traversal.jump({})).toBe(true);
    w.frame(1 / 60);
    expect(w.stage.riding).toBe(true);
    while (w.stage.me.st?.phase !== 'drift' || w.stage.me.st.s < CHUTE.popSec + 0.2) w.frame(1 / 60);
    expect(w.session.traversal.jump({})).toBe(true);
    expect(w.stage.me.st.swoop).toBeGreaterThan(0);
    // the pad's X (and the touch E) with no prompt is the walk's hop (game/walkreach.js hopIfAny): in the drift it reaches the same fold
    while (w.stage.me.st.swoop > 0) w.frame(1 / 60);
    let hopped = 0;
    expect(hopIfAny(w.session, /** @type {never} */ (w.player), /** @type {never} */ ({}), () => { hopped++; w.session.traversal.jump({}); })).toBe(true);
    expect(hopped).toBe(1);
    expect(w.stage.me.st.swoops).toBe(2);
    rideOut(w, () => 1 / 60);
    expect(onGrass(w.cat.position)).toBe(true);
    w.stage.dispose();
  });

  it('the cosy corner gives a scenic award; nothing on the cloud is offered from the grass', () => {
    const w = makeWalk();
    w.press(PL.PAD_C); rideOut(w, () => 1 / 60);
    expect(w.press(PL.CORNER)).toMatch(/view/);
    expect(w.awards).toContainEqual({ type: 'scenic', key: 'skychute-view' });
    expect(offerAt({ x: PL.RACK.x, z: PL.RACK.z + 30 }, null)).toBeNull();
    expect(offerAt(PL.STEP, null)?.act).toBeNull(); // a hint: pick a chute first
    w.stage.dispose();
  });
});

describe('cat two has her own canopy (skychutesecond.js)', () => {
  /** Cat two in the couch: her body, her seat player, and the host the seat gives. */
  function couch(w = makeWalk()) {
    const body = new THREE.Object3D();
    /** @type {string[]} */ const said = [];
    /** @type {{ type: string, key: string }[]} */ const awards = [];
    const player = { perchY: 0, halt() {} };
    const host = { life: null, session: () => w.session, say: (/** @type {string} */ s) => { said.push(s); }, log: { awardOnce: (/** @type {string} */ type, /** @type {string} */ key) => { awards.push({ type, key }); } } };
    const two = w.stage.second(/** @type {any} */ (host));
    const at = (/** @type {{ x: number, z: number }} */ p) => body.position.set(p.x, 0, p.z);
    const press = (/** @type {{ x: number, z: number }} */ p) => { at(p); const line = two.sources[0].promptAt(body.position); return { line, did: two.sources[0].interact() }; };
    const ride = (dt = 1 / 60) => { let n = 0; while (two.carry(dt, body, player) && n++ < 40000); return n; };
    return { w, body, player, two, press, ride, said, awards, at };
  }

  it('rides up, takes a different chute from cat one, hops off the step and lands on the grass, at every frame length', () => {
    for (const dt of [1 / 120, 1 / 60, 0.05, 0.3]) {
      const c = couch();
      c.w.press(PL.PAD_C); rideOut(c.w, () => 1 / 60); c.w.press(PL.RACK); // cat one has the nearest chute on
      expect(c.press(PL.PAD_C).did).toBe('up');
      c.ride(dt);
      expect(PL.onCloudC(c.body.position.x, c.body.position.z)).toBe(true);
      expect(c.body.position.y).toBeCloseTo(PL.CLOUD_C.top, 5);
      expect(c.press(PL.RACK).did).toBe('wear');
      expect(c.two.cat.worn).not.toBeNull();
      expect(c.two.cat.worn).not.toBe(c.w.stage.me.worn);
      c.at(PL.STEP);
      expect(c.two.press('pounce')).toBe(true);
      c.ride(dt);
      expect(c.two.riding()).toBe(false);
      expect(onGrass(c.body.position)).toBe(true);
      expect(c.player.perchY).toBe(0);
      expect(c.w.awards.some((a) => a.key === 'skychute-land')).toBe(true); // one walk, one log: either cat's landing counts
      c.w.stage.dispose();
    }
  });

  it('both cats jump together and never land on the same spot', () => {
    const c = couch();
    c.w.press(PL.PAD_C); rideOut(c.w, () => 1 / 60); c.w.press(PL.RACK);
    c.press(PL.PAD_C); c.ride(); c.press(PL.RACK);
    c.w.press(PL.STEP); c.at(PL.STEP); expect(c.two.press('pounce')).toBe(true);
    let n = 0;
    let folded = false;
    do {
      c.w.frame(1 / 60); c.two.carry(1 / 60, c.body, c.player);
      // her prompt button (pad Square) in the drift folds too: the pop line says "E to swoop"
      if (!folded && c.two.cat.st?.phase === 'drift' && c.two.cat.st.s > CHUTE.popSec) { folded = true; expect(c.two.press('interact')).toBe(true); expect(c.two.cat.st.swoops).toBe(1); }
    } while ((c.w.stage.riding || c.two.riding()) && n++ < 40000);
    expect(folded).toBe(true);
    expect(n).toBeGreaterThan(600); // both drifted down, not placed
    expect(onGrass(c.w.cat.position) && onGrass(c.body.position)).toBe(true);
    expect(Math.hypot(c.w.cat.position.x - c.body.position.x, c.w.cat.position.z - c.body.position.z)).toBeGreaterThan(CHUTE.free - 1e-6);
    c.w.stage.dispose();
  });

  it('release (a fight, the walk ending) puts her straight down on her landing', () => {
    const c = couch();
    c.press(PL.PAD_C);
    for (let i = 0; i < 90; i++) c.two.carry(1 / 60, c.body, c.player);
    expect(c.two.riding()).toBe(true);
    c.two.release();
    expect(c.two.riding()).toBe(false);
    expect(PL.onCloudC(c.body.position.x, c.body.position.z)).toBe(true);
    expect(c.player.perchY).toBe(0);
    c.w.stage.dispose();
  });

  it('her E reaches the toys too', () => {
    const c = couch();
    expect(c.press(PL.VANE).did).toBe('toy');
    expect(c.press(PL.PIPE).did).toBe('toy');
    c.w.stage.dispose();
  });
});

describe('the five toys (skyreachtoys.js)', () => {
  it('each says what to do from a generous distance', () => {
    expect(toyAt(PL.VANE.x + 1.8, PL.VANE.z)?.act).toBe('vane');
    expect(toyAt(PL.PIPE.x, PL.PIPE.z + 1.8)?.act).toBe('pipe');
    expect(toyAt(PL.DRUMS[0].x + 1.5, PL.DRUMS[0].z)?.key).toBe('toy.drum');
    expect(toyAt((PL.HARP.x0 + PL.HARP.x1) / 2, PL.HARP.z + 1.5)?.key).toBe('toy.harp');
    expect(toyAt(PL.PINWHEELS[0].x, PL.PINWHEELS[0].z + 2)?.key).toBe('toy.pinwheels');
    expect(toyAt(NaN, 0)).toBeNull();
  });

  it('answer at once, for either cat: a drum bounces a cat half a metre, each drum its own note; the harp plays as she walks by', () => {
    /** @type {[string, number][]} */ const played = [];
    const toys = createSkyreachToys(new THREE.Scene(), { sound: /** @type {any} */ ({ play: (/** @type {string} */ n, /** @type {number} */ i) => { played.push([n, i]); return true; } }) });
    for (const who of [0, 1]) {
      played.length = 0;
      const d = PL.DRUMS[who + 1];
      /** @type {({ x: number, z: number } | null)[]} */ const at = [null, null];
      at[who] = { x: d.x - 2, z: d.z }; toys.update(0, 1 / 60, at);
      at[who] = { x: d.x, z: d.z }; toys.update(0, 1 / 60, at);
      expect(played).toContainEqual(['drum', d.note]);
      toys.update(0, BOUNCE.sec / 2, at);
      expect(toys.lift(who)).toBeGreaterThan(0.3);
      expect(toys.lift(who)).toBeLessThanOrEqual(BOUNCE.h);
      for (let x = PL.HARP.x0 - 0.5; x < PL.HARP.x1 + 0.5; x += 0.1) { at[who] = { x, z: PL.HARP.z }; toys.update(0, 1 / 60, at); }
      expect(played.filter(([n]) => n === 'string').length).toBe(PL.HARP.strings);
    }
    expect(toys.interact(PL.VANE.x, PL.VANE.z)).toBe(true);
    expect(toys.interact(PL.PIPE.x, PL.PIPE.z)).toBe(true);
    expect(played.map(([n]) => n)).toEqual(expect.arrayContaining(['vane', 'bubble']));
    toys.dispose();
  });

  it('reduced motion: they still sound, but nothing bounces', () => {
    /** @type {string[]} */ const played = [];
    const toys = createSkyreachToys(new THREE.Scene(), { reduced: () => true, sound: /** @type {any} */ ({ play: (/** @type {string} */ n) => { played.push(n); return true; } }) });
    const d = PL.DRUMS[0];
    toys.update(0, 1 / 60, [{ x: d.x - 2, z: d.z }]); toys.update(0, 1 / 60, [{ x: d.x, z: d.z }]); toys.update(0, 0.1, [{ x: d.x, z: d.z }]);
    expect(played).toContain('drum');
    expect(toys.lift(0)).toBe(0);
    toys.dispose();
  });
});

describe('the switch (skychutewrap.js, skyreach.js)', () => {
  const life = () => ({ update() {}, promptAt: () => 'theirs', interact: () => 'their E', dispose() {}, firstView: { x: 1 } });

  it('off: the life is returned untouched, and Skyreach has no third cloud', () => {
    setSkychute(false);
    const l = life();
    expect(withSkychute(/** @type {any} */ ({ scene: new THREE.Scene(), player: {} }), l)).toBe(l);
    const area = build(new THREE.Scene());
    expect(area.colliders.some((c) => PL.CLOUD_C_COLLIDERS.some((k) => k.x === c.x && k.z === c.z))).toBe(false);
    expect(/** @type {any} */ (area).floors).toBeUndefined();
  });

  it('on: the third cloud has its rim and its floor; the life keeps its own keys; prompts go to whichever showed theirs', async () => {
    setSkychute(true);
    const area = build(new THREE.Scene());
    expect(area.colliders.length).toBeGreaterThanOrEqual(PL.CLOUD_C_COLLIDERS.length);
    expect(/** @type {any} */ (area).floors).toEqual([{ ...PL.CLOUD_C_FLOOR }]);
    const w = makeWalk();
    const l = withSkychute(/** @type {any} */ ({ scene: w.scene, player: w.player, ground }), life());
    expect(l.firstView).toEqual({ x: 1 });
    expect(typeof /** @type {any} */ (l).skate.second).toBe('function');
    l.update(1 / 60, 0, null, w.camera, w.session);
    await import('../src/world/skychutestage.js');
    await new Promise((r) => setTimeout(r, 0));
    l.update(1 / 60, 0, null, w.camera, w.session);
    expect(/** @type {any} */ (l).skychuteReady()).toBe(true);
    expect(l.promptAt({ x: 100, z: 100 })).toBe('theirs');
    expect(l.interact()).toBe('their E');
    expect(l.promptAt(PL.PAD_C)).toMatch(/updraft/);
    expect(l.interact()).toBeNull();
    // Skyreach's story comes first (on for everyone since 2026-12-23): at each of its spots the place's own prompt shows, never the parachute's or a toy's.
    const SP = await import('../src/world/skyreachplan.js');
    for (const s of [...SP.PADS, ...SP.HOP_OFFS, ...SP.FLOWER_SPOTS, SP.BELL_SPOT, SP.WISP_SPOT, SP.CUSHION_SPOT, SP.SKYREACH_SPAWN]) expect(l.promptAt({ x: s.x, z: s.z }), JSON.stringify(s)).toBe('theirs');
    expect(/** @type {any} */ (l).skate.second({ session: () => w.session, life: null })).not.toBeNull();
    l.dispose();
    w.stage.dispose();
  });
});
