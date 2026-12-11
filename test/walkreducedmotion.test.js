// A walk honours the device's reduce-motion setting as well as the game's own switch (src/reducedmotion.js). Graphics
// quality still reads the in-game switch only. matchMedia is faked three ways: it matches, it does not, it is absent.
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { memoryStorage } from './helpers/storage.js';
import { setJobsForced } from '../src/jobs/jobflag.js';

setJobsForced(false);

// The walk hands its one value to createWind as the place is built, then builds the player's cat: stop there.
const STOP = new Error('stop: avatar built');
const seen = vi.hoisted(() => ({ wind: [], bubble: null, posed: [], stop: true }));
vi.mock('../src/render/wind.js', async (orig) => {
  const real = await orig();
  return { ...real, createWind: (o) => { seen.wind.push(o.reducedMotion); return real.createWind(o); } };
});
vi.mock('../src/cat/model.js', async (orig) => { const real = await orig(); return { ...real, buildCat: (...a) => { if (seen.stop) throw STOP; return real.buildCat(...a); } }; });
vi.mock('../src/cat/animator.js', async (orig) => {
  const real = await orig();
  return { ...real, animateCat: (...a) => { seen.posed.push(a[4]); return real.animateCat(...a); } };
});
vi.mock('../src/ui/guidebubble.js', async (orig) => ({ ...(await orig()), createGuideBubble: (o) => { seen.bubble = o; return {}; } }));
vi.mock('../src/game/guidewalk.js', async (orig) => ({ ...(await orig()), createGuideWalk: () => ({}) }));
vi.mock('../src/game/tips.js', async (orig) => ({ ...(await orig()), createTips: () => ({}) }));

const { createWalkLifecycle } = await import('../src/game/walk.js');
const { createSessionStore } = await import('../src/game/session.js');
const { createProgression } = await import('../src/progression.js');
const { resolveQuality } = await import('../src/render/quality.js');
const { createAreaLoader } = await import('../src/game/areaload.js');
const { createGuidance } = await import('../src/boot/guidance.js');
const { deviceStill } = await import('../src/reducedmotion.js');
const { createAvatarUpdater } = await import('../src/game/avatar.js');
const { createWaterState } = await import('../src/waterstate.js');
const THREE = await import('three');
const { fakeDocument, walkHarness, areas: harnessAreas } = await import('./helpers/walkharness.js');

const areas = createAreaLoader();
beforeAll(() => Promise.all([areas.ensureAll(['den']), harnessAreas.ensureAll(['den'])]));

let media;
/** @param {boolean | null} matches null: the browser has no matchMedia */
function fakeDevice(matches) {
  media = vi.fn((q) => ({ matches: matches && q === '(prefers-reduced-motion: reduce)' }));
  vi.stubGlobal('matchMedia', matches === null ? undefined : media);
}

/** Start a den walk and give back what the walk and the quality tier were each told. */
function walkValues(inGame) {
  const quality = [];
  const w = createWalkLifecycle({
    MP: false, pid: 'me', coarse: false, envMap: null, overlay: null, blockList: new Set(),
    renderer: null, camera: null, composerRig: { ensure() {}, attachScene() {} },
    player: null, progression: createProgression(memoryStorage()),
    settings: { get: (k) => (k === 'reducedMotion' ? inGame : null) },
    hud: null, audio: null, music: null, log: null, touchUI: null, catVoice: () => {},
    getCloud: () => null, sessionStore: createSessionStore(), getIsTouch: () => false,
    getHomebase: () => ({ hide() {} }), getPendingRoom: () => null, clearPendingRoom: () => {}, pushProfileNow: () => {},
    startRoomTogether: () => {}, awardStrayGreet: () => {}, applyRemoteEvent: () => {},
    qualityAdapter: { beginWalk: (o) => { quality.push(o.reducedMotion); return { ...resolveQuality({ reducedMotion: true, override: 'low' }), postFx: false }; } },
    denShop: null, areas,
  });
  seen.wind.length = 0;
  try { w.beginDenWalk(); } catch (err) { if (err !== STOP) throw err; }
  expect(seen.wind).toHaveLength(1);
  return { walk: seen.wind[0], quality: quality[0] };
}

beforeEach(() => { globalThis.document = fakeDocument(); seen.stop = true; seen.posed.length = 0; });
afterEach(() => { delete globalThis.document; vi.unstubAllGlobals(); });

describe('a walk and the device\'s reduce-motion setting', () => {
  it.each([
    // device asks, switch, the walk's value, the quality value
    [true, false, true, false],
    [false, false, false, false],
    [null, false, false, false],
    [true, true, true, true],
    [false, true, true, true],
    [null, true, true, true],
  ])('device %s, switch %s: walk %s, quality %s', (device, inGame, walk, quality) => {
    fakeDevice(device);
    expect(walkValues(inGame)).toEqual({ walk, quality });
  });

  it.each([[true, true], [false, false], [null, false]])('the hint ring, device %s: still %s', (device, still) => {
    fakeDevice(device);
    const session = {};
    createGuidance({ settings: { get: (k) => (k === 'reducedMotion' ? false : 0) }, getSession: () => session, getIsTouch: () => false, overlay: null });
    expect(seen.bubble.getReduced()).toBe(still);
  });

  // The job card (jobs/live.js, jobbox.js) is handed this same value as the walk starts, and the play-fight tell
  // (ui/flowfightui.js, flowtell.js) reads it off the session. Her own cat is posed with it frame by frame.
  it.each([[true, true], [false, false], [null, false]])('a whole walk, device %s: the session and her cat are told %s', async (device, still) => {
    fakeDevice(device);
    seen.stop = false;
    const h = walkHarness();
    h.w.beginDenWalk();
    const session = await vi.waitFor(() => { const x = h.getSession(); expect(x).toBeTruthy(); return x; });
    expect(session.reducedMotion).toBe(still);
    const { updateAvatar } = createAvatarUpdater({
      player: { perchY: 0, hopY: 0, speed: 0, speedFactor: 1, waterState: createWaterState(), forward: () => new THREE.Vector3(0, 0, -1) },
      progression: createProgression(memoryStorage()), settings: { get: () => false }, log: null, hud: { toast() {} },
      audio: { purr() {}, step() {} }, petNameFor: () => 'x', completeTag() {}, noteBat() {},
    });
    seen.posed.length = 0;
    updateAvatar(session, 1 / 60, 1 / 60);
    expect(seen.posed).toEqual([still]);
  });

  it('a per-frame caller asks the device once a walk', () => {
    fakeDevice(true);
    const walk = {};
    for (let i = 0; i < 60; i++) expect(deviceStill(walk)).toBe(true);
    expect(media).toHaveBeenCalledTimes(1);
    expect(deviceStill(null)).toBe(false);
    expect(deviceStill({})).toBe(true); // the next walk asks again
    expect(media).toHaveBeenCalledTimes(2);
  });
});
