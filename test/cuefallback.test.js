// A cue chunk that does not download (docs/reviews/2026-12-10-cue-softfail.md, finding 3): a story keeps its old glints, and
// Snowville's Lantern Night its candle glint and meow ring, because they ask whether the new marks are there, not whether the
// cue switch is on. A later visit tries the chunk again. With the chunk arriving, the old glints stay down.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { memoryStorage } from './helpers/storage.js';
import { stubCanvasDocument } from './helpers/canvas.js';

const net = vi.hoisted(() => ({ down: true }));
vi.mock('../src/placestory/cuestory.js', async (real) => { if (net.down) throw new Error('offline'); return real(); });
vi.mock('../src/world/snowvillecue.js', async (real) => { if (net.down) throw new Error('offline'); return real(); });

const { setCuesForced } = await import('../src/cues.js');
const { setRaftForced } = await import('../src/raftflag.js');
const { loadPlaceStory, startPlaceStory } = await import('../src/placestory/hook.js');
const { diagnostics } = await import('../src/diagnostics.js');
const { createProgression } = await import('../src/progression.js');

const noted = () => diagnostics.entries().filter((e) => e.kind === 'area').reduce((n, e) => n + e.count, 0);

beforeAll(async () => { await areas.ensureAll(['seaside']); });
beforeEach(() => { setCuesForced(true); diagnostics.clear(); });
afterEach(() => { setCuesForced(null); setRaftForced(null); delete globalThis.document; });

/** The Driftwood Raft's first sparkle (over a sand heap), a few frames into a walk. */
async function raftSparkle() {
  globalThis.document = fakeDocument();
  setRaftForced(true);
  const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('seaside'); } });
  await loadPlaceStory('seaside', false);
  h.w.startWalk({ areaOverride: 'seaside' });
  await vi.dynamicImportSettled();
  const session = h.getSession();
  session.story.update(0.05, 0.05, session.cat.position);
  const spark = session.scene.getObjectByName('raftStory:spark0');
  const out = { visible: spark.visible, marks: session.story.host.marks };
  h.w.endWalk();
  return out;
}

/** Lantern Night with a candle wanted, as the game makes the area life. */
async function lanternNight() {
  stubCanvasDocument();
  const { loadSnowvilleStages } = await import('../src/world/snowvillestages.js');
  await loadSnowvilleStages();
  const { build } = await import('../src/world/snowville.js');
  const M = await import('../src/world/snowvillemission.js');
  const P = await import('../src/world/snowvilleplan.js');
  const progression = createProgression(memoryStorage());
  progression.state.snowville = M.normalize({ step: M.STEP.met });
  const scene = new THREE.Scene();
  const life = build(scene, {}).life({ scene, progression, audio: new Proxy({}, { get: () => () => {} }), reducedMotion: true, sendEvent: () => {} });
  await vi.dynamicImportSettled();
  const session = { cat: { rotation: { y: 0 } }, fx: { burst() {} }, cuePin: null, cueAsk: null, notice: null };
  const at = { x: 0, z: 20, y: P.snowY(0, 20) };
  const frame = (t) => life.update(0.1, t, at, new THREE.PerspectiveCamera(), session);
  frame(0.1);
  const { bus } = await import('../src/events.js');
  bus.emit('tip:did', { id: 'call' });
  frame(0.2);
  const named = (name) => { const o = scene.getObjectByName(name); return o.visible; };
  const out = { glint: named('snowville:candle:glint'), ring: named('snowville:meowRing'), cueObjects: scene.children.filter((o) => o.name.startsWith('cue:')).length };
  life.dispose();
  delete globalThis.document;
  return out;
}

// (first, while nothing is loaded yet: the page's switch never changes in the game)
describe('?cues=0', () => {
  it('the old sparkle, nothing fetched twice', async () => {
    setCuesForced(false);
    await loadPlaceStory('seaside', false);
    expect(loadPlaceStory('seaside', false)).toBeNull();
    expect(await raftSparkle()).toEqual({ visible: true, marks: false });
  });
});

describe('the cue chunks do not arrive', () => {
  it('a story draws its old sparkle, and the next visit tries the chunk again', async () => {
    net.down = true;
    await loadPlaceStory('seaside', false);
    expect(await raftSparkle()).toEqual({ visible: true, marks: false });
    expect(noted()).toBeGreaterThan(0);
    expect(loadPlaceStory('seaside', false)).not.toBeNull(); // tried again
  });
  it('Snowville keeps the candle glint, and the failure is noted', async () => {
    net.down = true;
    expect(await lanternNight()).toEqual({ glint: true, ring: true, cueObjects: 0 });
    expect(noted()).toBe(1);
  });
});

describe('the cue chunks arrive (a later visit)', () => {
  it('the story’s old sparkle stays down, and nothing more is fetched', async () => {
    net.down = false;
    await loadPlaceStory('seaside', false);
    expect(await raftSparkle()).toEqual({ visible: false, marks: true });
    expect(loadPlaceStory('seaside', false)).toBeNull();
    expect(noted()).toBe(0);
  });
  it('Snowville’s old glint stays down', async () => {
    net.down = false;
    const out = await lanternNight();
    expect([out.glint, out.ring]).toEqual([false, false]);
  });
});
