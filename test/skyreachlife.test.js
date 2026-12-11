// Skyreach, slice 3 (the place's life: Wisp, three sky-flowers, the bell, the rainbow, the cushion, sound, wind) and the two review fixes it came with
// (no push from the rim mid-glide; no strays over the cloud sea): pure Node.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/skyreachplan.js');
const { build } = await import('../src/world/skyreach.js');
const { createSkyreachLife, offerAt, REACH, WISP } = await import('../src/world/skyreachlife.js');
const { STREAKS } = await import('../src/world/skyreachparts.js');
const { goalOf, hintLine, HINT_SEC } = await import('../src/world/skyreachstory.js');
const { createSkySound, SKY_SOUNDS } = await import('../src/world/skyreachsound.js');
const { SKYREACH_LINES } = await import('../src/world/skyreachwords.js');
const { GLIDE, GLIDE_TOTAL, startGlide, stepGlide } = await import('../src/world/skyglide.js');
const { createPlayer, isWalkableAt } = await import('../src/player.js');
const { createStrayCats } = await import('../src/straycats.js');
const { NO_TRAVERSAL } = await import('../src/traversallive.js');
const { bus } = await import('../src/events.js');
const { phrase } = await import('../src/clanphrases.js');

const DT = 1 / 60;
/** @type {{ key: string, label: string }[]} */ let said = [];
const off = bus.on('discovery', (/** @type {any} */ e) => said.push(e));
afterEach(() => { said = []; });
void off;

/** The id of each line spoken: a line is told apart by its text, with the numbers it was built from stripped. */
const idOf = (/** @type {string} */ label) => Object.keys(SKYREACH_LINES).find((id) => { const v = /** @type {any} */ (SKYREACH_LINES)[id]; return typeof v === 'function' ? [0, 1, 2, 3].some((n) => v(n) === label) : v === label; }) ?? label;
const keys = () => said.map((s) => idOf(s.label));

function makeWalk({ reducedMotion = false, tier = /** @type {{ shadows: boolean } | null} */ (null) } = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  const camera = new THREE.PerspectiveCamera();
  const player = createPlayer(camera, /** @type {any} */ ({ addEventListener() {} }));
  const cat = new THREE.Object3D();
  player.setAvatar(cat, 3);
  player.enable();
  cat.position.set(area.spawn.x, 0, area.spawn.z);
  const bursts = { n: 0 };
  const session = { cat, traversal: NO_TRAVERSAL, hopLift: 0, idleTime: 0, pounceTime: 0, perched: null, fight: null, fx: { burst: () => { bursts.n++; } } };
  const life = createSkyreachLife(/** @type {any} */ ({ scene, player, reducedMotion, tier, audio: null }), (/** @type {any} */ o) => area.life && createGlide(o));
  let t = 0;
  const frame = (dt = DT) => {
    session.traversal.update(dt, t, /** @type {any} */ ({ cat, player, session }));
    player.update(dt, area.colliders, area.bounds);
    life.update(dt, t, cat.position, camera, session);
    t += dt;
  };
  const run = (/** @type {number} */ secs) => { for (let i = 0; i < Math.round(secs / DT); i++) frame(); };
  const goTo = (/** @type {{ x: number, z: number }} */ s) => { cat.position.set(s.x, 0, s.z); frame(); };
  /** stand at a spot, read the line, press E */
  const press = (/** @type {{ x: number, z: number }} */ s) => { goTo(s); const line = life.promptAt(cat.position); life.interact(); frame(); return line; };
  return { scene, area, camera, player, cat, session, life, frame, run, goTo, press, bursts };
}
const { createGlideLive: createGlide } = await import('../src/world/skyglidelive.js');

describe('review fix: the rim never pushes her mid-glide (docs/reviews/2026-12-10-skyreach.md, finding 1)', () => {
  it('with the real mover and the area\'s colliders she stays within 0.05 m of the arc on every frame, from both pads', () => {
    for (const pad of P.PADS) {
      const w = makeWalk();
      expect(w.press(pad)).toBe(phrase('skyreach.glide'));
      const arc = startGlide({ x: pad.x, z: pad.z, pad });
      let frames = 0;
      while (w.life.active && frames < 600) {
        expect(Math.hypot(w.cat.position.x - arc.x, w.cat.position.z - arc.z), `${pad.id} frame ${frames}`).toBeLessThan(0.05);
        w.frame();
        stepGlide(arc, DT);
        frames++;
      }
      expect(frames).toBeGreaterThan((GLIDE_TOTAL / DT) - 3);
      expect(w.player.carried).toBe(false); // the rim is a collider again
      expect(frames * DT).toBeLessThan(GLIDE.maxSec);
    }
  });
});

describe('review fix: no strays over the cloud sea (finding 2)', () => {
  it('the area says strays: false, and no cat is made there, not a fed colony cat nor a visitor', () => {
    const w = makeWalk();
    expect(w.area.strays).toBe(false);
    const cats = createStrayCats(w.scene, /** @type {any} */ (w.area), /** @type {any} */ ({ count: 22, rng: () => 0.5, colonyCats: [{ name: 'Fern' }], extras: [{ name: 'Visitor', rng: () => 0.5 }] }));
    expect(cats.strays).toHaveLength(0);
  });
});

describe('the story, told in one walk', () => {
  it('flowers, Wisp, the bell and the rainbow: every usable thing says what to press, and every press is answered', () => {
    const w = makeWalk();
    w.run(1.5);
    expect(keys()).toContain('skyreach.arrive');

    expect(w.press(P.WISP_SPOT)).toBe('E — Say hello to Wisp');
    expect(keys().at(-1)).toBe('skyreach.wisp.start');
    expect(w.press(P.BELL_SPOT)).toBe('E — Ring the bell');
    expect(said.at(-1)?.label).toBe(phrase('skyreach.bell.early', 3));
    expect(w.session.pounceTime).toBeGreaterThan(0); // the E hops
    w.frame();
    expect(w.session.hopLift).toBeGreaterThan(0);
    w.run(1);
    expect(w.session.hopLift).toBe(0);

    P.FLOWER_SPOTS.forEach((f, i) => {
      expect(w.press(f)).toBe('E — Gather the sky-flower');
      expect(keys().at(-1)).toBe(i === 2 ? 'skyreach.got.all' : 'skyreach.got');
      w.run(WISP.flySec + 0.1);
      expect(w.scene.getObjectByName(`skyreach:bloom-${i + 1}`)?.visible).toBe(false);
      expect(w.scene.getObjectByName(`skyreach:ribbon-${i + 1}`)?.visible).toBe(true);
      w.goTo(f);
      expect(w.life.promptAt(w.cat.position)).toBeNull(); // gathered
    });
    w.press(P.WISP_SPOT);
    expect(keys().at(-1)).toBe('skyreach.wisp.ready');

    const bow = /** @type {any} */ (w.scene.getObjectByName('skyreach:rainbow'));
    expect(bow.visible).toBe(false);
    w.press(P.BELL_SPOT);
    expect(keys().at(-1)).toBe('skyreach.rainbow');
    w.run(WISP.upSec + 1);
    const wisp = /** @type {any} */ (w.scene.getObjectByName('skyreach:wisp'));
    expect(wisp.position.y).toBeGreaterThan(8);
    w.goTo(P.WISP_SPOT);
    expect(w.life.promptAt(w.cat.position)).toBeNull(); // she is up in the sky
    expect(w.bursts.n).toBeGreaterThan(3); // her rain
    w.run(WISP.rainSec + WISP.downSec);
    expect(bow.visible).toBe(true);
    expect(bow.material.opacity).toBeCloseTo(0.85, 5);
    expect(wisp.position.y).toBeLessThan(2.5);
    expect(w.press(P.WISP_SPOT)).toBe('E — Tell Wisp about her rainbow');
    expect(keys().at(-1)).toBe('skyreach.finale'); // slice 4: the first hello after the rainbow ends the story
    w.press(P.WISP_SPOT);
    expect(keys().at(-1)).toBe('skyreach.wisp.done');
    w.press(P.BELL_SPOT);
    expect(keys().at(-1)).toBe('skyreach.bell.again');
  });

  it('the walk\'s own hop under the bell rings it too, and still hops', () => {
    const w = makeWalk();
    w.goTo(P.BELL_SPOT);
    expect(w.session.traversal.jump(/** @type {any} */ ({}))).toBe(false); // the walk's own hop goes on
    expect(keys()).toContain('skyreach.bell.early');
    said = [];
    w.goTo(P.SKYREACH_SPAWN);
    w.session.traversal.jump(/** @type {any} */ ({}));
    expect(said).toHaveLength(0);
  });

  it('the cloud cushion sits her down, with a new cloud each time', () => {
    const w = makeWalk();
    expect(w.press({ x: P.CUSHION_SPOT.x - 1.2, z: P.CUSHION_SPOT.z })).toBe('E — Sit on the cloud cushion');
    expect([w.cat.position.x, w.cat.position.z]).toEqual([P.CUSHION_SPOT.x, P.CUSHION_SPOT.z]);
    expect(w.session.idleTime).toBeGreaterThanOrEqual(11);
    w.press(P.CUSHION_SPOT);
    expect(keys().filter((k) => k.startsWith('skyreach.cloud.'))).toEqual(['skyreach.cloud.0', 'skyreach.cloud.1']);
  });

  it('offers only what is in reach, and every usable spot is free ground', () => {
    const story = { got: [false, false, false], flights: [], rung: false, riseT: -1, rainT: -1 };
    expect(offerAt(P.SKYREACH_SPAWN, story)).toBeNull();
    for (const spot of [...P.FLOWER_SPOTS, P.WISP_SPOT, P.BELL_SPOT, P.CUSHION_SPOT]) {
      expect(isWalkableAt(build(new THREE.Scene()), spot.x, spot.z), `${spot.x}, ${spot.z}`).toBe(true);
    }
    expect(offerAt({ x: P.BELL_SPOT.x - REACH.bell + 0.05, z: P.BELL_SPOT.z }, story)?.kind).toBe('bell');
  });

  it('a fresh walk starts the story again, and nothing is stored', () => {
    expect(makeWalk().life.story.got).toEqual([false, false, false]);
  });
});

describe('reduced motion and the lite rung', () => {
  it('reduced motion: the Glide press is answered at once, the wind and Wisp hold still, the rainbow simply appears', () => {
    const w = makeWalk({ reducedMotion: true });
    const wind = /** @type {THREE.InstancedMesh} */ (w.scene.getObjectByName('skyreach:wind'));
    const before = Array.from(wind.instanceMatrix.array);
    w.run(1);
    expect(Array.from(wind.instanceMatrix.array)).toEqual(before);
    w.press(P.PAD_A);
    expect(keys()).toContain('skyreach.carried');
    w.run(GLIDE_TOTAL + 0.2);
    expect(w.life.active).toBe(false);
    for (const f of P.FLOWER_SPOTS) w.press(f);
    w.press(P.BELL_SPOT);
    w.frame();
    const bow = /** @type {any} */ (w.scene.getObjectByName('skyreach:rainbow'));
    expect(bow.material.opacity).toBe(0.85);
    expect(w.scene.getObjectByName('skyreach:wisp')?.position.y).toBeCloseTo(WISP.restRungY, 5);
    expect(w.bursts.n).toBe(0);
  });

  it('the lite rung draws half the wind and half the cloud sea\'s puffs', () => {
    const full = makeWalk();
    const lite = makeWalk({ tier: { shadows: false } });
    const count = (/** @type {THREE.Scene} */ s) => /** @type {THREE.InstancedMesh} */ (s.getObjectByName('skyreach:wind')).count;
    expect(count(full.scene)).toBe(STREAKS.column * 2 + STREAKS.grass);
    expect(count(lite.scene)).toBe(Math.ceil(STREAKS.column / 2) * 2 + STREAKS.grass / 2);
    const puffs = /** @type {THREE.Mesh} */ (lite.scene.getObjectByName('skyreach:sea-puffs'));
    expect(puffs.geometry.drawRange.count).toBe(/** @type {THREE.BufferAttribute} */ (puffs.geometry.index).count / 2);
  });
});

describe('sound and words', () => {
  it('silent while muted or with no audio, and the context is not asked for; with sound, each call makes its tones', () => {
    let asked = 0;
    let started = 0;
    const node = () => ({ connect: (/** @type {unknown} */ n) => n, disconnect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} } });
    const context = { state: 'running', currentTime: 0, createGain: node, createOscillator: () => ({ ...node(), type: 'sine', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, start() { started++; }, stop() {} }) };
    const muted = createSkySound(/** @type {any} */ ({ isMuted: () => true, getContext: () => { asked++; return context; }, getMaster: node }));
    expect(muted.play('bell')).toBe(false);
    expect(asked).toBe(0);
    expect(createSkySound(null).play('bell')).toBe(false);
    const on = createSkySound(/** @type {any} */ ({ isMuted: () => false, getContext: () => context, getMaster: node }));
    expect(on.play('bell')).toBe(true);
    expect(started).toBe(SKY_SOUNDS.bell.length);
    on.dispose();
    expect(on.play('bell')).toBe(false);
  });

  it('every prompt starts "E — " and every line is a plain one in both word sets', () => {
    for (const id of ['flower', 'wisp', 'bell', 'cushion']) expect(phrase(`skyreach.${id}`).startsWith('E — ')).toBe(true);
    expect(phrase('skyreach.wisp.more', 1)).toContain('One more sky-flower');
    expect(phrase('skyreach.wisp.more', 2)).toContain('2 more sky-flowers');
    for (const id of Object.keys(SKYREACH_LINES)) expect(phrase(id, 1)).not.toMatch(/clan|warrior|apprentice|medicine/i);
  });
});

describe('slice 4: Wisp\'s story has a want, a path and help, and one walk finishes it', () => {
  it('a walker who only follows the beam and presses E finishes the story, with the real glide both ways, and nothing is saved', () => {
    const w = makeWalk();
    const seen = new Set();
    let steps = 0;
    while (!w.life.done && steps++ < 400) {
      w.run(0.2);
      const g = w.life.goal;
      if (!g) { w.run(0.5); continue; }
      seen.add(g.kind);
      const prompt = w.press(g);
      expect(prompt, `${g.kind} at ${steps}`).toMatch(/^E — /); // the beam only ever points at something that says what to press
      w.run(g.kind === 'pad' || g.kind === 'home' ? GLIDE_TOTAL + 0.5 : 0.3);
    }
    expect(w.life.done).toBe(true);
    expect([...seen].sort()).toEqual(['bell', 'finish', 'flower', 'hello', 'home', 'pad']);
    expect(keys().at(-1)).toBe('skyreach.finale');
    expect(w.life.goal).toBeNull();
    expect(w.scene.getObjectByName('skyreach:beacon')?.visible).toBe(false);
    expect(w.bursts.n).toBeGreaterThan(8);
    expect(w.press(P.WISP_SPOT)).toBe('E — Say hello to Wisp'); // after the end she still answers
    expect(keys().at(-1)).toBe('skyreach.wisp.done');
  });

  it('the path: where she stands decides what is next, on either island', () => {
    const g = { met: false, done: false };
    const story = { got: [false, false, false], rung: false, riseT: -1 };
    expect(goalOf(story, g, P.SKYREACH_SPAWN)?.kind).toBe('hello');
    g.met = true;
    expect(goalOf(story, g, { x: -9, z: -5 })).toMatchObject({ kind: 'flower', x: P.FLOWER_SPOTS[0].x });
    expect(goalOf(story, g, P.SKYREACH_ARRIVE_B)?.kind).toBe('home');
    story.got = [true, true, true];
    expect(goalOf(story, g, P.SKYREACH_SPAWN)?.kind).toBe('pad');
    expect(goalOf(story, g, P.SKYREACH_ARRIVE_B)?.kind).toBe('bell');
    story.rung = true;
    expect(goalOf(story, g, P.SKYREACH_ARRIVE_B)?.kind).toBe('home');
    expect(goalOf(story, g, P.SKYREACH_SPAWN)?.kind).toBe('finish');
    expect(goalOf(story, g, { x: 22, z: 0 })).toBeNull(); // in the air
    story.riseT = 1;
    expect(goalOf(story, g, P.SKYREACH_SPAWN)).toBeNull(); // Wisp is up in the sky
    expect(goalOf({ ...story, riseT: -1 }, { met: true, done: true }, P.SKYREACH_SPAWN)).toBeNull();
  });

  it('the help: a quiet spell brings a kind line saying what to press, plainer the second time, and any progress starts the count again', () => {
    const w = makeWalk();
    w.run(HINT_SEC + 2);
    const first = said.filter((s) => s.label === hintLine('hello', 0));
    expect(first).toHaveLength(1);
    expect(hintLine('hello', 0)).toMatch(/press E/);
    w.run(HINT_SEC);
    expect(said.filter((s) => s.label === hintLine('hello', 1))).toHaveLength(1);
    expect(hintLine('hello', 1)).toMatch(/beam/);
    said = [];
    w.press(P.WISP_SPOT); // progress: the next hint is for the next thing
    w.run(HINT_SEC - 3);
    expect(said.filter((s) => s.label.includes('beam') || s.label.includes('press E'))).toHaveLength(0);
    for (const kind of /** @type {const} */ (['hello', 'flower', 'pad', 'bell', 'home', 'finish'])) {
      for (const again of [0, 1]) expect(hintLine(kind, again), `${kind} ${again}`).toMatch(/press E|then press E|press E to/);
    }
  });

  it('the beam: hidden in the air, still under reduced motion, coloured by what is next', () => {
    const w = makeWalk({ reducedMotion: true });
    const beam = /** @type {THREE.Mesh<any, any>} */ (w.scene.getObjectByName('skyreach:beacon'));
    w.run(0.5);
    expect(beam.visible).toBe(true);
    expect([beam.position.x, beam.position.z]).toEqual([P.WISP_SPOT.x, P.WISP_SPOT.z]);
    const o = beam.material.opacity;
    w.run(1);
    expect(beam.material.opacity).toBe(o);
    w.press(P.PAD_A);
    expect(w.life.goal).toBeNull();
  });
});
