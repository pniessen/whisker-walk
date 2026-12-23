// Snowville's Lantern Night and the cue marks (?cues=1; src/world/snowvillecue.js, placestory/areacues.js): every unfinished step names a goal, the marks come and go
// as the steps advance, the old glints and the meow's ring stand down, and with the flag off nothing of the cue language is made.
import { describe, it, expect, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument();

const { createProgression } = await import('../src/progression.js');
const { bus } = await import('../src/events.js');
const { phrase } = await import('../src/clanphrases.js');
const { setCuesForced } = await import('../src/cues.js');
const { loadSnowvilleStages } = await import('../src/world/snowvillestages.js');
await loadSnowvilleStages();
const { build } = await import('../src/world/snowville.js');
const M = await import('../src/world/snowvillemission.js');
const S = await import('../src/world/snowvillestory.js');
const W = await import('../src/world/snowvillewingplan.js');
const P = await import('../src/world/snowvilleplan.js');
const { snowvilleStep, createSnowvilleCues, CALL_SECS } = await import('../src/world/snowvillecue.js');

afterEach(() => setCuesForced(null));

const at = (x, z) => ({ x, z, y: P.snowY(x, z) });
const TILLY_AT = { x: S.TILLY.start.x, z: S.TILLY.start.z };
const named = (scene, name) => { const out = []; scene.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
const cueObjects = (scene) => { const out = []; scene.traverse((o) => { if (o.name.startsWith('cue:')) out.push(o); }); return out; };

/** A walk in Snowville: the area life as the game makes it, with a stand-in session. */
async function walk(step = 0) {
  const progression = createProgression(memoryStorage());
  progression.state.snowville = { ...(progression.state.snowville ?? {}), ...M.normalize({ step }) };
  const scene = new THREE.Scene();
  const area = build(scene, {});
  const heard = [];
  const audio = new Proxy({}, { get: (_t, k) => (...a) => { heard.push([k, ...a]); } });
  const life = area.life({ scene, progression, audio, reducedMotion: true, sendEvent: () => {} });
  const bursts = [];
  const session = { cat: { rotation: { y: 0 } }, fx: { burst: (...a) => bursts.push(a) }, cuePin: null, cueAsk: null, notice: null };
  const camera = new THREE.PerspectiveCamera();
  await vi.dynamicImportSettled();
  let t = 0;
  const frames = (pos, n = 1, dt = 0.1) => { for (let i = 0; i < n; i++) { t += dt; life.update(dt, t, at(pos.x, pos.z), camera, session); } };
  const press = (pos) => { life.promptAt(at(pos.x, pos.z)); return life.interact(); };
  return { progression, scene, life, session, bursts, heard, frames, press, step: () => M.normalize(progression.state.snowville).step };
}

describe('what each step wants', () => {
  it('every unfinished step names a goal; the finished story names none', () => {
    for (let step = M.STEP.unmet; step < M.STEP.done; step++) {
      const rec = M.normalize({ step });
      const want = M.wantedCandle(rec);
      for (const carrying of want < 0 ? [null] : [null, want]) {
        const c = snowvilleStep(rec, carrying, TILLY_AT);
        expect(c, `step ${step} carrying ${carrying}`).toBeTruthy();
        expect(Number.isFinite(c.goal.x) && Number.isFinite(c.goal.z), c.key).toBe(true);
        expect(c.cueText, c.key).toBeTruthy(); // its words (an existing line) stay up while it is open
      }
    }
    expect(snowvilleStep({ step: M.STEP.done }, null, TILLY_AT)).toBeNull();
  });
  it('a Twinkle point on each candle to take, at the height it lies at; none while one is carried', () => {
    for (let i = 0; i < 3; i++) {
      const rec = M.normalize({ step: M.STEP.met + i });
      const c = S.allCandles()[i];
      expect(snowvilleStep(rec, null, TILLY_AT).take).toEqual([{ x: c.x, z: c.z, up: c.up ?? 0 }]);
      expect(snowvilleStep(rec, i, TILLY_AT).take).toBeUndefined();
    }
  });
  it('Tilly calls where she waits, and only as a step opens while she follows; the second ask has her say an existing line', () => {
    const rec = { snowville: { step: 0 } };
    const tilly = { tilly: TILLY_AT, carrying: null, show: vi.fn() };
    const scene = new THREE.Scene();
    const cues = createSnowvilleCues({ scene, progression: { state: rec }, reducedMotion: true }, tilly, null);
    const session = { cuePin: null, cueAsk: null };
    const cat = { x: 0, z: 30 };
    const said = [];
    const off = bus.on('discovery', (e) => said.push(e.label));
    const rings = () => named(scene, 'cue:rings')[0];
    cues.update(0.1, cat, null, session);
    expect(rings().visible).toBe(true); // from arrival
    for (let i = 0; i < CALL_SECS + 2; i++) cues.update(1, cat, null, session);
    expect(rings().visible).toBe(true); // not met yet: she keeps calling
    rec.snowville = { step: M.STEP.met };
    cues.update(0.1, cat, null, session);
    expect(rings().visible).toBe(true);
    for (let i = 0; i < CALL_SECS + 2; i++) cues.update(1, cat, null, session);
    const candle = S.allCandles()[0]; // she has stopped calling: the rings leave her and stand on the candle (play-test 2026-12-22: every open step marks its place)
    expect(rings().visible).toBe(true);
    expect([rings().position.x, rings().position.z]).toEqual([candle.x, candle.z]);
    session.cueAsk();
    expect(said).toEqual([]);
    session.cueAsk();
    expect(said).toEqual([phrase('snowville.candle.find')]);
    expect(tilly.show).toHaveBeenCalledWith('spark');
    off();
    cues.dispose();
    expect(scene.children.length).toBe(0);
    expect(session.cuePin).toBeNull();
  });
});

describe('on a walk with ?cues=1', () => {
  it('the marks appear and clear as the steps advance, the hearth answers, and the old glints stay down', async () => {
    setCuesForced(true);
    const w = await walk(0);
    const far = { x: 0, z: 30 };
    const pinAt = (p) => { expect(w.session.cuePin).toBeTruthy(); expect(Math.hypot(w.session.cuePin.x - p.x, w.session.cuePin.z - p.z)).toBeLessThan(2.5); };
    const oldMarksDown = () => {
      for (const o of [...named(w.scene, 'snowville:candle:glint'), ...named(w.scene, 'snowville:squareFirGlint'), ...named(w.scene, 'snowville:meowRing')]) expect(o.visible, o.name).toBe(false);
    };

    w.frames(far);
    pinAt(TILLY_AT);
    expect(named(w.scene, 'cue:rings')[0].visible).toBe(true);
    expect(named(w.scene, 'cue:twinkle')).toHaveLength(0);
    w.session.cueAsk();
    expect(named(w.scene, 'cue:pillar')).toHaveLength(1);
    bus.emit('tip:did', { id: 'call' }); // her meow also calls Tilly: the old ring must not come
    w.frames(far);
    oldMarksDown();

    const tilly = () => w.life.tilly.tilly;
    w.frames({ x: tilly().x + 1, z: tilly().z });
    expect(w.press({ x: tilly().x + 1, z: tilly().z })).toBe('meet');

    for (let i = 0; i < 3; i++) {
      const c = S.allCandles()[i], l = S.allLanterns()[i];
      const bursts = w.bursts.length;
      w.frames(far);
      expect(w.bursts.length).toBeGreaterThan(bursts); // the step before answered
      expect(named(w.scene, 'cue:pillar')).toHaveLength(0); // a new step starts without it
      expect(named(w.scene, 'cue:twinkle')).toHaveLength(1);
      pinAt(c);
      oldMarksDown();
      w.frames(c);
      expect(w.press(c)).toBe('pick');
      w.frames(far);
      expect(named(w.scene, 'cue:twinkle')).toHaveLength(0); // taken
      pinAt(l);
      w.frames(l);
      expect(w.press(l)).toBe('give');
    }
    expect(w.step()).toBe(M.STEP.third);

    w.frames(far);
    pinAt(W.HEARTH);
    expect(w.heard.some(([k]) => k === 'purr')).toBe(false);
    w.frames(W.HEARTH, 20); // standing by the fire warms her
    expect(w.step()).toBe(M.STEP.warm);
    expect(w.heard.some(([k]) => k === 'purr')).toBe(true);
    expect(w.life.tilly.bubble.icon).toBe('heart');

    w.frames(far);
    pinAt(W.SPOTS.glow);
    oldMarksDown();
    w.frames(P.SQUARE_FIR);
    expect(w.press(P.SQUARE_FIR)).toBe('begin');
    w.frames(far);
    expect(w.session.cuePin).toBeNull(); // the show runs: nothing is asked of her
    expect(named(w.scene, 'cue:twinkle')).toHaveLength(0);
    expect(named(w.scene, 'cue:pillar')).toHaveLength(0);
    expect(named(w.scene, 'cue:rings')[0].visible).toBe(false);
    w.life.dispose();
    expect(cueObjects(w.scene)).toHaveLength(0);
  });
  it('a place job takes the story marks down, and they come back after it', async () => {
    setCuesForced(true);
    const w = await walk(M.STEP.met);
    w.frames({ x: 0, z: 30 });
    expect(w.session.cuePin).toBeTruthy();
    w.life.jobQuiet(true);
    w.frames({ x: 0, z: 30 });
    expect(w.session.cuePin).toBeNull();
    expect(cueObjects(w.scene)).toHaveLength(0);
    expect(w.bursts).toHaveLength(0); // no step was finished
    w.life.jobQuiet(false);
    w.frames({ x: 0, z: 30 });
    expect(w.session.cuePin).toBeTruthy();
    w.life.dispose();
  });
});

describe('with the flag off', () => {
  it('no mark, pin or ask is made, and the old glint and meow ring are as they were', async () => {
    setCuesForced(false);
    const w = await walk(M.STEP.met);
    w.frames({ x: 0, z: 30 }, 5);
    bus.emit('tip:did', { id: 'call' });
    w.frames({ x: 0, z: 30 }, 5);
    expect(cueObjects(w.scene)).toHaveLength(0);
    expect(w.session.cuePin).toBeNull();
    expect(w.session.cueAsk).toBeNull();
    expect(named(w.scene, 'snowville:candle:glint')[0].visible).toBe(true);
    expect(named(w.scene, 'snowville:meowRing')[0].visible).toBe(true);
    w.life.dispose();
  });
});
