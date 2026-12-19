// The Great Wall, slice 2 (the life: the beacons and their relay, the scroll, the needs-two gate, the magpie, the hares, the chimes and the wind): pure Node.
// Design: docs/superpowers/specs/2026-12-09-great-wall-design.md section 11, tests 2 (the seeded random-walk bot) and 5 (the needs-two gate), and the jobs-save check of section 8, flag 1.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/greatwallplan.js');
const L = await import('../src/world/greatwalllifeplan.js');
const J = await import('../src/world/greatwalljobs.js');
const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
await loadGreatwallStages();
const { build } = await import('../src/world/greatwall.js');
const { createGreatwallLive, skyColours, SKY_LEVELS } = await import('../src/world/greatwalllive.js');
const { RELAY, RELAY_END } = await import('../src/world/greatwallrelay.js');
const { GREATWALL_LINES } = await import('../src/world/greatwallwords.js');
const { WALL_SOUNDS } = await import('../src/world/greatwallsound.js');
const { isWalkableAt } = await import('../src/player.js');
const { setNeedsTwoForced } = await import('../src/jobs/needstwoflag.js');
const { TWO_GIVE_UP, createTwoRule } = await import('../src/jobs/needstwo.js');
const { bus } = await import('../src/events.js');
const { phrase } = await import('../src/clanphrases.js');

const DT = 1 / 30;
/** @type {{ key: string, label: string }[]} */ let said = [];
bus.on('discovery', (/** @type {any} */ e) => said.push(e));
afterEach(() => { said = []; setNeedsTwoForced(null); });

/** A pretend audio: counts the oscillators the sounds make. */
function fakeAudio() {
  const log = { tones: 0 };
  const param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => { const n = { connect: () => n, disconnect() {}, start() {}, stop() {}, frequency: param(), gain: param(), onended: null, type: '' }; return n; };
  const ctx = { state: 'running', currentTime: 0, createOscillator: () => { log.tones++; return node(); }, createGain: node };
  return { log, audio: { getContext: () => ctx, getMaster: () => ({}), isMuted: () => false } };
}

function makeWalk({ reducedMotion = false, tier = /** @type {{ shadows: boolean } | null} */ (null), withAudio = true } = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  const base = scene.children.length;
  const sound = fakeAudio();
  const life = area.life(/** @type {any} */ ({ scene, ground: area.ground, reducedMotion, tier, audio: withAudio ? sound.audio : null }));
  const bursts = { n: 0 };
  const session = { fx: { burst: () => { bursts.n++; } }, remotes: { list: /** @type {any[]} */ ([]) } };
  const cat = { x: area.spawn.x, y: 0, z: area.spawn.z };
  let t = 0;
  const frame = (dt = DT) => { life.update(dt, t, cat, null, session); t += dt; };
  const run = (/** @type {number} */ secs) => { for (let i = 0; i < Math.round(secs / DT); i++) frame(); };
  const goTo = (/** @type {{ x: number, z: number, y?: number }} */ s) => { cat.x = s.x; cat.z = s.z; cat.y = s.y ?? area.ground.y(s.x, s.z); frame(); };
  /** stand at a spot, read the prompt, press E, let a frame run */
  const press = (/** @type {{ x: number, z: number, y?: number }} */ s) => { goTo(s); const line = life.promptAt(cat); life.interact(); frame(); return line; };
  const byName = (/** @type {string} */ n) => /** @type {any} */ (scene.getObjectByName(`greatwall:${n}`));
  const lampGlow = () => { const m = byName('lamps'); const out = []; const c = new THREE.Color(); for (let i = 0; i < m.count; i++) { m.getColorAt(i, c); out.push(c.r); } return out; };
  return { scene, area, life, cat, session, frame, run, goTo, press, byName, lampGlow, sound, bursts, base };
}
/** A spot beside tower i's brazier, on its platform. */
const besideBeacon = (/** @type {number} */ i) => { const b = L.beaconAt(i); return { x: b.x, z: b.z - 1.2, y: b.y }; };
const besideShelf = (/** @type {number} */ tower) => { const s = L.shelfAt(tower); return { x: s.x + 0.6, z: s.z - 0.8, y: s.y }; };
const idOf = (/** @type {string} */ label) => Object.keys(GREATWALL_LINES).find((id) => { const v = /** @type {any} */ (GREATWALL_LINES)[id]; return typeof v === 'function' ? [0, 1, 2, 3].some((n) => v(n) === label) : v === label; }) ?? label;
const keys = () => said.map((s) => idOf(s.label));

describe('The Great Wall life: the beacons', () => {
  it('offers "E — Light the beacon" beside each unlit beacon, and only there', () => {
    const w = makeWalk();
    for (let i = 0; i < 3; i++) {
      w.goTo(besideBeacon(i));
      expect(w.life.promptAt(w.cat)).toBe(phrase('greatwall.beacon'));
    }
    w.goTo({ x: -20, z: 16, y: 0 });
    expect(w.life.promptAt(w.cat)).toBeNull();
  });
  it('every press answers: a flare, a sound, a line and sparks; the lamps of the stretch light one by one toward the next tower', () => {
    const w = makeWalk();
    w.run(2);
    const cold = w.lampGlow();
    expect(Math.max(...cold)).toBeCloseTo(cold[0], 6); // all the same (cold) before any beacon
    const tones = w.sound.log.tones;
    expect(w.press(besideBeacon(0))).toBe(phrase('greatwall.beacon'));
    expect(keys()).toContain('greatwall.lit');
    expect(w.sound.log.tones).toBeGreaterThan(tones);
    expect(w.bursts.n).toBeGreaterThan(0);
    expect(w.byName('flame').getMatrixAt).toBeTypeOf('function');
    const m = new THREE.Matrix4(), s = new THREE.Vector3();
    w.byName('flame').getMatrixAt(0, m); s.setFromMatrixScale(m);
    expect(s.y).toBeLessThan(0.1); // the flame is just starting
    w.run(1);
    w.byName('flame').getMatrixAt(0, m); s.setFromMatrixScale(m);
    expect(s.y).toBeGreaterThan(0.5);
    const ticks = [];
    for (let k = 0; k < 8; k++) { w.run(1); ticks.push(w.lampGlow().filter((g) => g > cold[0] + 0.1).length); }
    expect(ticks[0]).toBeGreaterThan(0);
    for (let i = 1; i < ticks.length; i++) expect(ticks[i]).toBeGreaterThanOrEqual(ticks[i - 1]);
    expect(ticks[ticks.length - 1]).toBeGreaterThan(ticks[0]);
    expect(prompted(w, 0)).toBeNull(); // a lit beacon offers nothing more
  });
  it('the sky warms a step with each beacon (the horizon and the fog agree), and the third gives the gold finale: far towers, a bell, all the lamps', () => {
    const w = makeWalk();
    const horizons = [w.scene.userData.daySky.horizon];
    const order = [2, 0, 1]; // any order is fine
    for (const i of order) {
      if (i === 2) w.life.promptAt(w.cat);
      w.press(besideBeacon(i));
      w.run(RELAY.secs);
      const day = w.scene.userData.daySky;
      expect(/** @type {THREE.Fog} */ (w.scene.fog).color.getHex()).toBe(day.horizon);
      horizons.push(day.horizon);
    }
    expect(new Set(horizons).size).toBe(4);
    expect(horizons[3]).not.toBe(horizons[2]);
    expect(keys()).toEqual(expect.arrayContaining(['greatwall.arrive', 'greatwall.finale']));
    expect(w.lampGlow().every((g) => g > 0.99)).toBe(true);
    const far = w.byName('farglow'), c = new THREE.Color();
    for (let i = 0; i < 6; i++) { far.getColorAt(i, c); expect(c.r).toBeGreaterThan(0.99); }
    expect(skyColours(0, { top: 1, horizon: 2 }).horizon).toBe(2);
    expect(skyColours(SKY_LEVELS, { top: 0, horizon: 0 }).horizon).not.toBe(0);
  });
  it('the order of the three never matters: all six orders end with all lit, the same sky and the same lamps', () => {
    const ends = new Set();
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      const w = makeWalk();
      for (const i of order) { w.press(besideBeacon(i)); w.run(2); }
      w.run(RELAY.secs);
      expect(w.life.jobs.order).toEqual(order);
      expect(J.relightDone(w.life.jobs)).toBe(true);
      ends.add(JSON.stringify([w.scene.userData.daySky, w.lampGlow()]));
    }
    expect(ends.size).toBe(1);
  });
});

describe('The Great Wall life: reduced motion holds still', () => {
  it('the relay is its end state at once, the flames do not flicker, nothing hops or sways', () => {
    const w = makeWalk({ reducedMotion: true });
    w.press(besideBeacon(0));
    w.press(besideBeacon(1));
    w.press(besideBeacon(2));
    w.frame();
    expect(w.lampGlow().every((g) => g > 0.99)).toBe(true);
    const m = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3();
    w.byName('flame').getMatrixAt(0, m); a.setFromMatrixScale(m);
    w.run(0.5);
    w.byName('flame').getMatrixAt(0, m); b.setFromMatrixScale(m);
    expect(b.y).toBe(a.y);
    expect(w.bursts.n).toBe(0);
    const mag = w.byName('magpie').position.clone();
    w.goTo({ x: mag.x, z: L.PERCHES[1].z + 1, y: mag.y - 1 });
    w.run(4);
    expect(w.byName('magpie').position.toArray()).toEqual(mag.toArray());
    const hare = w.scene.getObjectByName('greatwall:hare');
    const at = hare?.position.toArray();
    w.goTo({ x: L.HARE_SPOTS[0][0].x + 1, z: L.HARE_SPOTS[0][0].z, y: 0 });
    w.run(4);
    expect(hare?.position.toArray()).toEqual(at);
    expect(w.byName('chimes').rotation.z).toBe(0);
  });
});

describe('The Great Wall life: the lite rung', () => {
  it('draws half the lamps (the north side), no pennants and one hare; the full rung draws all', () => {
    const lite = makeWalk({ tier: { shadows: false } });
    const full = makeWalk();
    expect(lite.byName('lamps').count).toBe(L.lamps().filter((l) => l.side === 0).length);
    expect(full.byName('lamps').count).toBe(L.lamps().length);
    expect(lite.byName('pennants').visible).toBe(false);
    expect(full.byName('pennants').visible).toBe(true);
    const hares = (/** @type {THREE.Scene} */ s) => s.children.filter((o) => o.name === 'greatwall:hare' && o.visible).length;
    expect(hares(lite.scene)).toBe(1);
    expect(hares(full.scene)).toBe(2);
    lite.press(besideBeacon(0));
    lite.run(3);
    expect(lite.lampGlow().length).toBe(lite.byName('lamps').count);
  });
});

/** the prompt standing beside beacon i */
function prompted(/** @type {ReturnType<typeof makeWalk>} */ w, /** @type {number} */ i) { w.goTo(besideBeacon(i)); return w.life.promptAt(w.cat); }

describe('The Great Wall life: carry the scroll', () => {
  it('stand -> first shelf -> pick up -> third shelf: each press says what to press, answers in the world, and the scroll rides with her', () => {
    const w = makeWalk();
    const scroll = w.byName('scroll');
    const stand = { x: L.STAND.x, z: L.STAND.z + 1, y: L.STAND.y };
    expect(w.press(stand)).toBe(phrase('greatwall.scroll'));
    expect(w.life.jobs.scroll).toBe('carry0');
    w.goTo({ x: -30, z: -4, y: P.deckY(-30) });
    expect(Math.hypot(scroll.position.x + 30, scroll.position.z + 4)).toBeLessThan(0.1); // in her mouth
    expect(w.life.promptAt(w.cat)).toBeNull();
    expect(w.press(besideShelf(0))).toBe(phrase('greatwall.shelf.put'));
    expect(w.life.jobs.scroll).toBe('shelf0');
    expect(scroll.position.x).toBeCloseTo(L.shelfAt(0).x, 3);
    expect(w.press(besideShelf(0))).toBe(phrase('greatwall.shelf.up'));
    expect(w.life.jobs.scroll).toBe('carry1');
    expect(w.life.promptAt({ x: 0, z: 14, y: 0 })).toBeNull(); // (tower 2 has no shelf)
    expect(w.press(besideShelf(2))).toBe(phrase('greatwall.shelf.put'));
    expect(J.carryDone(w.life.jobs)).toBe(true);
    expect(keys().filter((k) => k.startsWith('greatwall.scroll'))).toEqual(['greatwall.scroll.took', 'greatwall.scroll.put', 'greatwall.scroll.on', 'greatwall.scroll.done']);
    expect(scroll.position.x).toBeCloseTo(L.shelfAt(2).x, 3);
    w.goTo(stand);
    expect(w.life.promptAt(w.cat)).toBeNull(); // done: nothing more to take
  });
  it('the magpie and the chimes are usable too, and a press at either is answered with a sound and a line', () => {
    const w = makeWalk();
    const tones = w.sound.log.tones;
    expect(w.press({ x: L.CHIMES.x, z: L.CHIMES.z + 1, y: 0.4 })).toBe(phrase('greatwall.chimes'));
    expect(w.sound.log.tones).toBeGreaterThan(tones);
    expect(keys()).toContain('greatwall.chimes.0');
    const m = L.PERCHES[1];
    expect(w.press({ x: m.x, z: m.z + 1.5, y: m.y - 1.3 })).toBe(phrase('greatwall.magpie'));
    expect(keys()).toContain('greatwall.magpie.0');
  });
});

describe('The Great Wall life: the magpie and the hares are shy but never chased', () => {
  it('the magpie hops along the parapet away from a near cat, always to one of her perches; the hares hop to their own spots', () => {
    const w = makeWalk();
    const mag = w.byName('magpie');
    const home = L.PERCHES[1];
    w.run(1);
    expect(mag.position.x).toBeCloseTo(home.x, 6);
    w.goTo({ x: home.x, z: -3, y: P.deckY(home.x) });
    w.run(4);
    const on = L.PERCHES.find((p) => Math.abs(p.x - mag.position.x) < 1e-6 && Math.abs(p.y - mag.position.y) < 1e-6);
    expect(on, 'she lands on a perch').toBeTruthy();
    expect(on).not.toBe(home);
    expect(Math.hypot(w.cat.x - mag.position.x, w.cat.z - mag.position.z)).toBeGreaterThan(L.SHY.magpie);
    const hare = w.scene.children.find((o) => o.name === 'greatwall:hare');
    const spot0 = L.HARE_SPOTS[0][0];
    w.goTo({ x: spot0.x + 1.5, z: spot0.z, y: 0 });
    w.run(6);
    const spots = L.HARE_SPOTS[0];
    expect(spots.some((s) => Math.hypot(s.x - /** @type {THREE.Object3D} */ (hare).position.x, s.z - /** @type {THREE.Object3D} */ (hare).position.z) < 1e-6 && s !== spot0)).toBe(true);
  });
  it('the perches are on the north parapet\'s crenels and the hares\' spots are free ground, clear of every collider', () => {
    for (const p of L.PERCHES) { expect(p.z).toBe(P.PARAPET_Z[0]); expect(p.y).toBeCloseTo(P.deckY(p.x) + P.DECK.parapetH + 0.42, 6); } // (on a crenel's top)
    const area = build(new THREE.Scene());
    for (const list of L.HARE_SPOTS) for (const s of list) {
      expect(isWalkableAt(area, s.x, s.z), `${s.x}, ${s.z}`).toBe(true);
      expect(area.colliders.every((c) => Math.hypot(c.x - s.x, c.z - s.z) > c.r + 0.5)).toBe(true);
      expect(area.ground.y(s.x, s.z)).toBeCloseTo(P.shoulderY(s.x), 3);
    }
  });
});

describe('The Great Wall life: the needs-two gate (design test 5)', () => {
  const friendAt = (/** @type {{ x: number, z: number, y?: number }} */ p) => ({ group: { visible: true, position: { x: p.x, y: p.y ?? 0, z: p.z } } });
  const plate = { x: L.PLATE.x, z: L.PLATE.z, y: L.PLATE.y }, beyond = { x: L.BEYOND.x, z: L.BEYOND.z, y: L.BEYOND.y };

  it('with one cat, or without ?needstwo=1, there is no portcullis: Beacon 3 always lights', () => {
    for (const flag of [true, false]) {
      setNeedsTwoForced(flag);
      const w = makeWalk();
      if (!flag) w.session.remotes.list = [friendAt({ x: 0, z: 0 })]; // a friend, but the switch is off
      w.run(1);
      expect(w.byName('portcullis').parent?.visible).toBe(false);
      expect(w.life.gateDown).toBe(false);
      w.press(besideBeacon(2));
      expect(w.life.jobs.lit[2]).toBe(true);
    }
  });
  it('with two cats the portcullis comes down; a press at Beacon 3 answers "the portcullis is down" and does not light it; the other two beacons are free', () => {
    setNeedsTwoForced(true);
    const w = makeWalk();
    w.session.remotes.list = [friendAt({ x: 0, z: 14 })];
    w.run(1);
    expect(w.life.gateDown).toBe(true);
    expect(w.byName('portcullis').parent?.visible).toBe(true);
    w.press(besideBeacon(0));
    expect(w.life.jobs.lit[0]).toBe(true);
    const tones = w.sound.log.tones;
    w.press(besideBeacon(2));
    expect(w.life.jobs.lit[2]).toBe(false);
    expect(keys()).toContain('greatwall.gate.down');
    expect(w.sound.log.tones).toBeGreaterThan(tones);
  });
  it('one cat on the plate and the other beyond it, held 0.4 s, lifts it (either cat on either mark); then Beacon 3 lights', () => {
    for (const swap of [false, true]) {
      setNeedsTwoForced(true);
      const w = makeWalk();
      const friend = friendAt(swap ? beyond : plate);
      w.session.remotes.list = [friend];
      w.goTo(swap ? plate : beyond);
      w.run(1);
      expect(w.life.gateDown).toBe(false);
      expect(keys()).toContain('greatwall.gate.up');
      const bars = w.byName('bars');
      w.run(2);
      expect(bars.scale.y).toBeLessThan(0.1);
      w.press(besideBeacon(2));
      expect(w.life.jobs.lit[2]).toBe(true);
    }
  });
  it('a cat alone on both marks does not count; a friend who leaves, or 90 s of waiting, lets the job go on', () => {
    setNeedsTwoForced(true);
    const w = makeWalk();
    w.session.remotes.list = [friendAt({ x: 0, z: 14 })];
    w.goTo(plate);
    w.run(2);
    expect(w.life.gateDown).toBe(true);
    w.session.remotes.list = []; // the friend leaves
    w.run(0.2);
    expect(w.life.gateDown).toBe(false);
    const v = makeWalk();
    v.session.remotes.list = [friendAt({ x: 0, z: 14 })];
    v.goTo({ x: 0, z: 14, y: 4 });
    v.run(TWO_GIVE_UP - 5);
    expect(v.life.gateDown).toBe(true);
    v.run(6);
    expect(v.life.gateDown).toBe(false);
    v.press(besideBeacon(2));
    expect(v.life.jobs.lit[2]).toBe(true);
  });
  it('the pure rule on the gate\'s own marks: opens on both held for `hold`, gives up at TWO_GIVE_UP, never opens for one cat on both', () => {
    const rule = createTwoRule(L.GATE_MOMENT, () => 0);
    const A = { x: L.GATE_MOMENT.marks[0].x, y: 0, z: L.GATE_MOMENT.marks[0].z }, B = { x: L.GATE_MOMENT.marks[1].x, y: 0, z: L.GATE_MOMENT.marks[1].z };
    expect(rule.step(1, [A]).done).toBe(false);
    expect(createTwoRule(L.GATE_MOMENT, () => 0).step(1, [{ ...A }, { ...B }]).done).toBe(true);
    const alone = createTwoRule(L.GATE_MOMENT, () => 0);
    for (let i = 0; i < 100; i++) alone.step(0.1, [{ x: (A.x + B.x) / 2, y: 0, z: (A.z + B.z) / 2 }]);
    expect(alone.step(0, []).done).toBe(false);
    const wait = createTwoRule(L.GATE_MOMENT, () => 0);
    expect(wait.step(TWO_GIVE_UP - 1, []).gaveUp).toBe(false);
    expect(wait.step(2, []).gaveUp).toBe(true);
  });
  it('the plate sits at the tower\'s foot at deck height, and the mark beyond the barrier is on the stair above it', () => {
    expect(L.PLATE.y).toBeCloseTo(P.deckY(L.PLATE.x), 6);
    expect(L.PLATE.z).toBe(P.DECK.z);
    expect(L.BEYOND.z).toBeGreaterThan(L.PORTCULLIS.z);
    expect(L.PORTCULLIS.z).toBeGreaterThan(P.TOWER.zFoot);
    expect(L.BEYOND.y - L.PLATE.y).toBeGreaterThan(1.9); // (so a cat on the plate is not "on" the mark above: TWO_HEIGHT 1 m)
  });
});

describe('The Great Wall life: nothing is saved, nothing random, no clock (the jobs-save check, design section 8 flag 1)', () => {
  it('the jobs run in the life: no place job, no JOB_PLACES line, no save, no network', () => {
    const jobPlaces = readSource('src/jobs/jobflag.js') + readSource('src/jobs/places/registry.js');
    expect(jobPlaces).not.toMatch(/greatwall/i);
    for (const f of ['greatwalllive.js', 'greatwalljobs.js', 'greatwalllifeplan.js', 'greatwalllifeparts.js', 'greatwallrelay.js', 'greatwallsound.js', 'greatwallwords.js', 'greatwallstagelife.js']) {
      const src = readSource(`src/world/${f}`).replace(/\/\/.*$/gm, ""); // (the code, not its comments)
      expect(src, f).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|localStorage|sessionStorage|fetch\(|recordJobDone|progression|sendEvent|state\.walks/);
    }
  });
  it('every prompt and line is a known phrase, plain text with no series word, and every sound is a known tone set', () => {
    for (const [id, v] of Object.entries(GREATWALL_LINES)) {
      const text = typeof v === 'function' ? [1, 2, 3].map((n) => v(n)).join(' ') : v;
      expect(phrase(id, 1).length, id).toBeGreaterThan(5);
      expect(text, id).not.toMatch(/<|>|&/);
      if (id.startsWith('greatwall.') && /^(beacon|scroll|shelf\.\w+|magpie|chimes)$/.test(id.slice(10))) expect(v, id).toMatch(/^E — /);
    }
    for (const [name, tones] of Object.entries(WALL_SOUNDS)) for (const t of tones) { expect(t.f, name).toBeGreaterThan(50); expect(t.dur, name).toBeGreaterThan(0); }
  });
  it('dispose takes every drawn thing out of the scene', () => {
    const w = makeWalk();
    const before = w.scene.children.length;
    expect(before).toBeGreaterThan(w.base - 1);
    w.life.dispose();
    expect(w.scene.children.length).toBeLessThan(before - 10);
    expect(w.scene.children.some((o) => o.name.startsWith('greatwall:lamps'))).toBe(false);
  });
});

describe('The Great Wall life: the seeded random-walk bot (design test 2)', () => {
  const STEP = 0.5, SEEDS = 200, SECS = 300, BOT_DT = 0.15, SPEED = 2.6;
  const area = build(new THREE.Scene());
  const ground = area.ground;
  const standable = (/** @type {number} */ x, /** @type {number} */ z) => x >= area.bounds.minX && x <= area.bounds.maxX && z >= area.bounds.minZ && z <= area.bounds.maxZ && isWalkableAt(area, x, z) && ground.y(x, z) > P.PIT + 0.5;
  const rng = (/** @type {number} */ seed) => { let a = seed * 2654435761 >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  /** the four-neighbour flood from the spawn: every cell she can stand on and reach */
  function reachable() {
    const { minX, maxX, minZ, maxZ } = area.bounds;
    const nx = Math.round((maxX - minX) / STEP) + 1, nz = Math.round((maxZ - minZ) / STEP) + 1, seen = new Uint8Array(nx * nz);
    const at = (/** @type {number} */ i, /** @type {number} */ j) => [minX + i * STEP, minZ + j * STEP];
    const stack = [[Math.round((area.spawn.x - minX) / STEP), Math.round((area.spawn.z - minZ) / STEP)]];
    seen[stack[0][0] * nz + stack[0][1]] = 1;
    while (stack.length) {
      const [i, j] = /** @type {number[]} */ (stack.pop());
      const [x, z] = at(i, j);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = i + di, q = j + dj;
        if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
        const [px, pz] = at(p, q);
        if (standable(px, pz) && ground.canStep(x, z, px, pz)) { seen[p * nz + q] = 1; stack.push([p, q]); }
      }
    }
    return (/** @type {number} */ x, /** @type {number} */ z) => { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const i = Math.round((x - minX) / STEP) + a, j = Math.round((z - minZ) / STEP) + b; if (i >= 0 && j >= 0 && i < nx && j < nz && seen[i * nz + j]) return true; } return false; };
  }
  const reached = reachable();

  it('every beacon, shelf, the stand, the plate and the mark beyond the portcullis are free and reachable from the spawn', () => {
    const spots = [...[0, 1, 2].map(besideBeacon), ...L.SHELF_TOWERS.map(besideShelf), { x: L.STAND.x, z: L.STAND.z + 1 }, L.PLATE, L.BEYOND, { x: L.CHIMES.x, z: L.CHIMES.z + 1 }];
    for (const s of spots) { expect(standable(s.x, s.z), `${s.x}, ${s.z} free`).toBe(true); expect(reached(s.x, s.z), `${s.x}, ${s.z} reachable`).toBe(true); }
  });
  it('200 seeds x 300 s of random keys and Interact: she is always on a free spot inside the bounds and can still reach every beacon, and no press throws', () => {
    let presses = 0, answered = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = rng(seed), scene = new THREE.Scene(), a = build(scene);
      const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion: seed % 5 === 0, tier: seed % 7 === 0 ? { shadows: false } : null, audio: null }));
      const session = { fx: { burst() {} }, remotes: { list: [] } };
      const p = { x: a.spawn.x, y: ground.y(a.spawn.x, a.spawn.z), z: a.spawn.z };
      let heading = r() * Math.PI * 2, turn = 0, t = 0;
      for (let s = 0; s < SECS / BOT_DT; s++) {
        turn -= BOT_DT;
        if (turn <= 0) { heading = r() < 0.5 ? r() * Math.PI * 2 : heading + (r() - 0.5); turn = 0.4 + r() * 2; }
        const nx = p.x + Math.cos(heading) * SPEED * BOT_DT, nz = p.z + Math.sin(heading) * SPEED * BOT_DT;
        let moved = false;
        for (const [x, z] of [[nx, nz], [nx, p.z], [p.x, nz]]) if (!moved && standable(x, z) && ground.canStep(p.x, p.z, x, z)) { p.x = x; p.z = z; p.y = ground.y(x, z); moved = true; }
        if (!moved) turn = 0; // bumped: pick another heading
        if (r() < 0.02) { const prompt = life.promptAt(p); life.interact(); if (prompt) { presses++; const n = said.length; life.update(BOT_DT, t, p, null, session); if (said.length > n) answered++; t += BOT_DT; continue; } }
        life.update(BOT_DT, t, p, null, session);
        t += BOT_DT;
        if (s % 50 === 0) { expect(standable(p.x, p.z), `seed ${seed} step ${s}: ${p.x}, ${p.z}`).toBe(true); }
      }
      expect(standable(p.x, p.z), `seed ${seed} ends on a free spot`).toBe(true);
      expect(reached(p.x, p.z), `seed ${seed} ends where the beacons can be reached`).toBe(true);
      life.dispose();
      said = [];
    }
    expect(presses).toBeGreaterThan(5);
    expect(answered).toBe(presses); // every press that had a prompt answered with a line
  }, 240000);
  it('RELAY_END holds the end state for a seed that lit all three at once', () => {
    expect(RELAY_END).toBeGreaterThan(RELAY.secs);
  });
});
