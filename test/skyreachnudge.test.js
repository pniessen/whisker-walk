// Skyreach, slice 4 (the story's guidance: want, path, help, and the words lint in both word sets): docs/superpowers/specs/2026-12-09-skyreach-design.md section 12 row 4.
// Nothing here is saved: a walk's story is told in memory (the last test says so).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/skyreachplan.js');
const { HELP, targetFor, wispSpot, createNudge } = await import('../src/world/skyreachnudge.js');
const { build } = await import('../src/world/skyreach.js');
const { createSkyreachLife } = await import('../src/world/skyreachlife.js');
const { createGlideLive } = await import('../src/world/skyglidelive.js');
const { SKYREACH_LINES } = await import('../src/world/skyreachwords.js');
const { GLIDE_LINES } = await import('../src/world/skyglidewords.js');
const { NO_TRAVERSAL } = await import('../src/traversallive.js');
const { createPlayer } = await import('../src/player.js');
const { bus } = await import('../src/events.js');
const { phrase } = await import('../src/clanphrases.js');

/** @type {{ label: string }[]} */ let said = [];
bus.on('discovery', (/** @type {any} */ e) => said.push(e));
afterEach(() => { said = []; });

const story = (/** @type {boolean[]} */ got, rung = false) => ({ got, rung });
const LINES = /** @type {Record<string, any>} */ ({ ...SKYREACH_LINES, ...GLIDE_LINES });

describe('the next thing to do (the path)', () => {
  it('goes flower by flower (the nearest one first), then the pad, then the bell, then nothing', () => {
    expect(targetFor(story([false, false, false]), P.SKYREACH_SPAWN)?.kind).toBe('flower');
    expect(targetFor(story([false, false, false]), P.FLOWER_SPOTS[1])?.key).toBe('flower-1');
    expect(targetFor(story([false, true, false]), P.FLOWER_SPOTS[1])?.key).not.toBe('flower-1');
    expect(targetFor(story([true, true, true]), P.SKYREACH_SPAWN)?.key).toBe('pad-a');
    expect(targetFor(story([true, true, true]), P.SKYREACH_ARRIVE_B)?.kind).toBe('bell');
    expect(targetFor(story([false, true, true]), P.SKYREACH_ARRIVE_B)?.key).toBe('pad-b'); // glided over early: back to the flowers
    expect(targetFor(story([true, true, true], true), P.SKYREACH_SPAWN)).toBeNull();
  });

  it('every target is on an island, and Wisp stays on hers while she leans', () => {
    const t = /** @type {NonNullable<ReturnType<typeof targetFor>>} */ (targetFor(story([true, true, true]), P.SKYREACH_SPAWN));
    for (const tg of [t, targetFor(story([false, false, false]), P.SKYREACH_SPAWN), targetFor(story([true, true, true]), P.SKYREACH_ARRIVE_B)]) {
      const g = /** @type {NonNullable<typeof tg>} */ (tg);
      expect(P.islandAt(g.x, g.z)).not.toBeNull();
      const s = wispSpot(g, true);
      expect(P.islandAt(s.x, s.z)?.id).toBe('A');
      expect(Math.hypot(s.x - P.WISP_SPOT.x, s.z - P.WISP_SPOT.z)).toBeLessThanOrEqual(HELP.lean + 1e-9);
    }
    expect(wispSpot(t, false)).toEqual({ x: P.WISP_SPOT.x, z: P.WISP_SPOT.z }); // timid until she has said hello
    expect(wispSpot(null, true)).toEqual({ x: P.WISP_SPOT.x, z: P.WISP_SPOT.z });
  });
});

describe('help comes late and is quiet', () => {
  const target = /** @type {NonNullable<ReturnType<typeof targetFor>>} */ (targetFor(story([false, false, false]), P.SKYREACH_SPAWN));
  const far = P.SKYREACH_SPAWN;
  it('sparkles after the wait, again every few seconds, one line after longer, once for each thing', () => {
    const n = createNudge();
    let sparkles = 0;
    let lines = 0;
    for (let s = 0; s < HELP.sparkleSec - 1; s += 0.5) { const r = n.step(0.5, target, far); sparkles += r.sparkle ? 1 : 0; lines += r.words ? 1 : 0; }
    expect(sparkles + lines).toBe(0);
    for (let s = 0; s < 60; s += 0.5) { const r = n.step(0.5, target, far); sparkles += r.sparkle ? 1 : 0; if (r.words) { lines++; expect(r.words).toBe('flower'); } }
    expect(sparkles).toBeGreaterThanOrEqual(4);
    expect(lines).toBe(1);
  });

  it('getting closer, or a press, starts the wait again', () => {
    const n = createNudge();
    for (let s = 0; s < 17; s += 0.5) n.step(0.5, target, far);
    expect(n.idle).toBeGreaterThan(16);
    n.step(0.5, target, { x: far.x + (target.x - far.x) * 0.5, z: far.z + (target.z - far.z) * 0.5 });
    expect(n.idle).toBeLessThan(1);
    for (let s = 0; s < 10; s += 0.5) n.step(0.5, target, far);
    n.reset();
    expect(n.idle).toBe(0);
    expect(createNudge().step(1, null, far)).toEqual({ sparkle: false, words: null });
  });
});

function walk({ reducedMotion = false } = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  void area;
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(camera, /** @type {any} */ ({ addEventListener() {} }));
  const cat = new THREE.Object3D();
  player.setAvatar(cat, 3);
  player.enable();
  cat.position.set(P.SKYREACH_SPAWN.x, 0, P.SKYREACH_SPAWN.z);
  /** @type {{ at: any }[]} */ const bursts = [];
  const session = { cat, traversal: NO_TRAVERSAL, hopLift: 0, idleTime: 0, pounceTime: 0, perched: null, fight: null, fx: { burst: (/** @type {any} */ at) => { bursts.push({ at }); } } };
  const life = createSkyreachLife(/** @type {any} */ ({ scene, player, reducedMotion, tier: null, audio: null }), createGlideLive);
  let t = 0;
  const run = (/** @type {number} */ secs) => { for (let i = 0; i < Math.round(secs * 30); i++) { life.update(1 / 30, t, cat.position, camera, /** @type {any} */ (session)); t += 1 / 30; } };
  const wisp = /** @type {any} */ (scene.getObjectByName('skyreach:wisp'));
  return { life, cat, session, run, bursts, wisp };
}

describe('on a walk', () => {
  it('want: Wisp wriggles when the cat comes near; path: after hello she leans toward the next flower', () => {
    const w = walk();
    w.cat.position.set(P.WISP_SPOT.x - 6, 0, P.WISP_SPOT.z);
    w.run(0.3);
    expect(w.wisp.position.y).toBeGreaterThan(0.75 + 0.1); // the wriggle's lift
    w.run(2);
    expect(w.wisp.position.x).toBeCloseTo(P.WISP_SPOT.x, 1); // timid: stays home before hello
    w.cat.position.set(P.WISP_SPOT.x + 1, 0, P.WISP_SPOT.z);
    w.life.promptAt(w.cat.position); w.life.interact(); w.run(4);
    const want = wispSpot(targetFor(w.life.story, w.cat.position), true);
    expect(Math.hypot(w.wisp.position.x - want.x, w.wisp.position.z - want.z)).toBeLessThan(0.25);
    expect(Math.hypot(w.wisp.position.x - P.WISP_SPOT.x, w.wisp.position.z - P.WISP_SPOT.z)).toBeGreaterThan(1);
  });

  it('help: a child who stands still gets sparkles on the next flower, then one plain line, once', () => {
    const w = walk();
    w.run(1.5);
    const before = said.length;
    w.run(HELP.sparkleSec + 1);
    expect(w.bursts.length).toBeGreaterThan(0);
    const spot = w.bursts.at(-1)?.at;
    expect(P.FLOWER_SPOTS.some((f) => f.x === spot.x && f.z === spot.z)).toBe(true);
    expect(said.length).toBe(before); // sparkles, no words yet
    w.run(HELP.wordsSec);
    expect(said.at(-1)?.label).toBe(phrase('skyreach.help.flower'));
    const n = said.length;
    w.run(HELP.wordsSec * 2);
    expect(said.length).toBe(n);
  });

  it('reduced motion: no sparkle burst and no wriggle (a soft sound and the line instead)', () => {
    const w = walk({ reducedMotion: true });
    w.cat.position.set(P.WISP_SPOT.x - 6, 0, P.WISP_SPOT.z);
    w.run(HELP.wordsSec + 2);
    expect(w.bursts.length).toBe(0);
    expect(said.at(-1)?.label).toBe(phrase('skyreach.help.flower'));
    expect(w.wisp.position.y).toBeLessThan(1);
  });
});

describe('the words lint, both word sets', () => {
  const all = () => Object.entries(LINES).flatMap(([id, v]) => (typeof v === 'function' ? [0, 1, 2, 3].map((n) => [`${id}(${n})`, v(n)]) : [[id, v]]));
  it('every line is a plain, short, fixed sentence: no series word, no markup', () => {
    for (const [id, text] of all()) {
      expect(typeof text, id).toBe('string');
      expect(text, id).not.toMatch(/clan|warrior|apprentice|medicine|leader|[<>&]|\$\{/i);
      expect(bannedIn(text), id).toBeNull();
      expect(text.length, id).toBeLessThan(110);
    }
  });
  it('the lines read the same in the everyday set (nothing is swapped) and pass its banned-word list', () => {
    const ids = Object.keys(LINES);
    const on = ids.map((id) => phrase(id, 2));
    const off = withOffWords(() => ids.map((id) => phrase(id, 2)));
    expect(off).toEqual(on);
    for (const t of off) expect(bannedIn(t)).toBeNull();
  });
  it('every prompt that can show says what to press', () => {
    for (const id of ['glide', 'flower', 'wisp', 'bell', 'cushion']) expect(phrase(`skyreach.${id}`).startsWith('E — ')).toBe(true);
  });
});

describe('nothing is saved', () => {
  it('the story is not in the save format notes, and the nudge touches no storage', () => {
    const doc = readFileSync(new URL('../docs/save-format.md', import.meta.url), 'utf8');
    expect(doc).not.toMatch(/wisp/i); // (the place id `skyreach` is only reserved there, format 13: no story key was added for it)
    for (const f of ['skyreachnudge', 'skyreachlife']) {
      const src = readFileSync(new URL(`../src/world/${f}.js`, import.meta.url), 'utf8');
      expect(src, f).not.toMatch(/localStorage|progression|fetch\(|placeStories/);
    }
  });
});
