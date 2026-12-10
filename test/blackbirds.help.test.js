// The Blackbirds' Tree, the follow-ups (src/placestory/park/glimpse.js, help.js): the day's glimpse, the haptic tick, the meow help
// (the third meow's card line, the idle ears and trot). The stages themselves are in blackbirds.test.js.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { dayStamp, setNestDayForced } from '../src/placestory/park/rules.js';
import { glimpseMark, weightAt, GLIMPSE_S, createGlimpse } from '../src/placestory/park/glimpse.js';
import { setCuesForced } from '../src/cues.js';
import { aimFor, createIdle, thirdAsk, cardHint, HINT, EARS_S, TROT_S, PERK_EVERY, TROT_M } from '../src/placestory/park/help.js';
import * as P from '../src/placestory/park/spots.js';
import { running } from '../src/placestory/park/index.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

const DT = 1 / 20;
beforeAll(async () => { await areas.ensureAll(['park']); await loadPlaceStory('park', false); });
beforeEach(() => { globalThis.document = fakeDocument(); globalThis.innerWidth = 375; globalThis.innerHeight = 812; });
afterEach(() => { delete globalThis.document; delete globalThis.innerWidth; delete globalThis.innerHeight; setNestDayForced(null); setCuesForced(null); cardHint.text = ''; });

const REC = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
function start(rec, extra = {}) {
  const taps = [];
  const h = walkHarness({ haptics: { play: (k) => taps.push(k) }, ...extra, save: (p) => { p.setTutorialFirst('done'); p.setArea('park'); if (rec) p.state.placeStories = { park: { ...REC, ...rec } }; } });
  h.w.startWalk({ areaOverride: 'park' });
  const session = h.getSession();
  const player = session.story.host.walk.player;
  Object.assign(player, { speed: 0, stalking: false, inputActive: false, perchY: 0, forward: () => new THREE.Vector3(0, 0, -1), halt() {}, pounce() {} });
  session.critters.list.length = 0;
  session.cat.position.set(0, 0, 40);
  return { h, session, player, taps, end: () => h.w.endWalk() };
}

describe('the glimpse: an ease to the day’s new thing', () => {
  it('eases in, holds and eases out, ending where it began', () => {
    expect(weightAt(0)).toBe(0);
    expect(weightAt(GLIMPSE_S)).toBe(0);
    expect(weightAt(GLIMPSE_S / 2)).toBe(1);
    expect(weightAt(0.4)).toBeGreaterThan(0);
    expect(weightAt(0.4)).toBeLessThan(1);
  });
  it('holds the day’s new thing for 3 s, the ease there and back as quick as before (0.8 s each)', () => {
    expect(GLIMPSE_S).toBeCloseTo(4.6, 5);
    for (const t of [0.8, 2.3, 3.8]) expect(weightAt(t)).toBeCloseTo(1, 5);
    expect(weightAt(0.7)).toBeLessThan(1);
    expect(weightAt(3.9)).toBeLessThan(1);
  });
  it('aims at the nest on days 0 to 3, a fledgling on 4, the family on 5, and nothing once it is over', () => {
    for (const no of [0, 1, 2, 3]) expect(glimpseMark(no)).toMatchObject({ x: P.NEST.x, z: P.NEST.z });
    expect(glimpseMark(4)).toMatchObject({ x: P.FLEDGE[0].from.x, z: P.FLEDGE[0].from.z });
    expect(glimpseMark(5)).toMatchObject({ x: P.FAMILY[0].x, z: P.FAMILY[0].z });
    expect(glimpseMark(-1)).toBeNull();
    expect(glimpseMark(6)).toBeNull();
  });
  const rig = () => { const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 3, 46); camera.lookAt(0, 1, 40); return camera; };
  it('moves the camera toward the thing, and gives it back unchanged', () => {
    const camera = rig();
    const g = createGlimpse({ camera, player: { viewYaw: () => 0 } }, false);
    expect(g.start(P.NEST)).toBe(true);
    const home = camera.position.clone();
    let moved = 0;
    for (let t = 0; t < GLIMPSE_S + 0.5; t += DT) { camera.position.copy(home); g.afterCamera(DT, { x: 0, y: 0, z: 40 }); moved = Math.max(moved, camera.position.distanceTo(home)); }
    expect(moved).toBeGreaterThan(3);
    expect(g.active).toBe(false);
    camera.position.copy(home); g.afterCamera(DT, { x: 0, y: 0, z: 40 });
    expect(camera.position.distanceTo(home)).toBe(0);
  });
  it('does not play under reduced motion', () => {
    const g = createGlimpse({ camera: rig(), player: {} }, true);
    expect(g.start(P.NEST)).toBe(false);
    expect(g.active).toBe(false);
  });
  it('ends at once when the view is dragged or the controls are touched', () => {
    const camera = rig();
    let yaw = 0;
    const player = { viewYaw: () => yaw, inputActive: false };
    const g = createGlimpse({ camera, player }, false);
    g.start(P.NEST); g.afterCamera(DT, { x: 0, y: 0, z: 40 }); g.afterCamera(DT, { x: 0, y: 0, z: 40 });
    expect(g.active).toBe(true);
    yaw = 0.2; g.afterCamera(DT, { x: 0, y: 0, z: 40 });
    expect(g.active).toBe(false);
    g.start(P.NEST); player.inputActive = true; g.afterCamera(DT, { x: 0, y: 0, z: 40 });
    expect(g.active).toBe(false);
  });
  it('plays on the first Park walk of a new day, and not on a walk with nothing new, nor under reduced motion', () => {
    const a = start(null);
    const home = a.h.camera.position.clone();
    a.session.story.update(DT, 1, a.session.cat.position);
    a.session.story.afterCamera?.(DT);
    for (let i = 0; i < 20; i++) a.session.story.afterCamera?.(DT);
    expect(a.h.camera.position.distanceTo(home)).toBeGreaterThan(0.1);
    a.end();
    const same = start({ step: 1, slot: [dayStamp()] });
    const h2 = same.h.camera.position.clone();
    same.session.story.update(DT, 1, same.session.cat.position);
    for (let i = 0; i < 20; i++) same.session.story.afterCamera?.(DT);
    expect(same.h.camera.position.distanceTo(h2)).toBe(0);
    same.end();
    const still = start(null, { settingsValues: { reducedMotion: true } });
    const h3 = still.h.camera.position.clone();
    still.session.story.update(DT, 1, still.session.cat.position);
    for (let i = 0; i < 20; i++) still.session.story.afterCamera?.(DT);
    expect(still.h.camera.position.distanceTo(h3)).toBe(0);
    still.end();
  });
});

describe('the haptic tick', () => {
  it('ticks once when the day’s stage appears', () => {
    const b = start(null);
    b.session.story.update(DT, 1, b.session.cat.position);
    b.session.story.update(DT, 1.1, b.session.cat.position);
    expect(b.taps).toEqual(['tap']);
    b.end();
  });
  it('does not tick on a day with no stage, and a story without a haptics handle still runs', () => {
    const b = start({ step: 1, slot: [dayStamp()] });
    b.session.story.update(DT, 1, b.session.cat.position);
    expect(b.taps).toEqual([]);
    b.end();
    const none = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('park'); } });
    none.w.startWalk({ areaOverride: 'park' });
    expect(() => none.getSession().story.update(DT, 1, none.getSession().cat.position)).not.toThrow();
    none.w.endWalk();
  });
});

describe('the meow help', () => {
  it('knows the next thing: the stage’s own mark nearest her, else where to sit', () => {
    expect(aimFor(1, [{ x: 10, z: 10 }, { x: 1, z: 1 }], { x: 0, z: 0 })).toEqual({ x: 1, z: 1 });
    expect(aimFor(0, [], { x: 0, z: 0 })).toMatchObject({ x: expect.any(Number), z: expect.any(Number) });
    expect(Math.hypot(aimFor(2, [], { x: 0, z: 0 }).x - P.OAK.x, aimFor(2, [], { x: 0, z: 0 }).z - P.OAK.z)).toBeLessThan(6);
    expect(aimFor(3, [], { x: 0, z: 0 })).toMatchObject(P.OAK);
  });
  it('the idle clock: ears at 30 s and every 6 s, one trot at 75 s, and any move starts it over', () => {
    const c = createIdle();
    const seen = [];
    for (let t = 0; t < 80; t += 0.5) { const a = c.step(0.5, true, 0, false); if (a !== 'none') seen.push([t + 0.5, a]); }
    expect(seen[0]).toEqual([EARS_S, 'perk']);
    expect(seen[1][0]).toBe(EARS_S + PERK_EVERY);
    expect(seen.filter(([, a]) => a === 'trot')).toEqual([[TROT_S, 'trot']]);
    c.step(0.5, true, 2, false); // a step
    expect(c.seconds).toBe(0);
    expect(c.step(1, false, 0, false)).toBe('none'); // no stage open
    for (let t = 0; t < 60; t += 1) c.step(1, true, 0, true); // her hand on the controls
    expect(c.seconds).toBe(0);
  });
  it('idle in the Park: ears turn to the next thing, then she trots toward it once', () => {
    const b = start(null);
    let t = 1;
    const run = (s) => { for (let i = 0; i < s / DT; i++) { t += DT; b.session.story.update(DT, t, b.session.cat.position); } };
    b.session.cat.position.set(P.OAK.x - 8, 0, P.OAK.z + 2);
    run(EARS_S + 0.5);
    expect(b.session.notice?.kind).toBe('perk');
    expect(b.session.autoTrot ?? null).toBeNull();
    run(TROT_S - EARS_S);
    expect(b.session.autoTrot).toMatchObject({ left: TROT_M });
    expect(Math.hypot(b.session.autoTrot.to.x - P.OAK.x, b.session.autoTrot.to.z - P.OAK.z)).toBeLessThan(6);
    b.session.autoTrot = null;
    run(5); // once only until she moves
    expect(b.session.autoTrot ?? null).toBeNull();
    b.end();
  });
  it('a trot is never started under her hand', () => {
    const b = start(null);
    b.player.inputActive = true;
    let t = 1;
    for (let i = 0; i < (TROT_S + 5) / DT; i++) { t += DT; b.session.story.update(DT, t, b.session.cat.position); }
    expect(b.session.autoTrot ?? null).toBeNull();
    b.end();
  });
  it('the third meow near the oak puts one line on the story card, once', () => {
    expect(thirdAsk([1, 2])).toBe(false);
    expect(thirdAsk([1, 2, 3])).toBe(true);
    const b = start({ step: 1, slot: [dayStamp() - 1 || 255] });
    const opened = [];
    b.session.storyCard = { dispose() {}, open() { opened.push(placeStoryCard('park', b.h.progression.state, true)); } };
    b.session.cat.position.set(P.OAK.x, 0, P.OAK.z + 5);
    b.session.story.update(DT, 1, b.session.cat.position);
    for (let i = 0; i < 3; i++) b.session.story.meow(b.session.cat.position);
    expect(opened).toHaveLength(1);
    expect(opened[0].lines.at(-1)).toBe(HINT[1]);
    expect(opened[0].lines.length).toBeLessThanOrEqual(4);
    expect(placeStoryCard('park', b.h.progression.state, true).lines).not.toContain(HINT[1]); // read once
    expect(cardHint.text).toBe('');
    b.end();
  });
  it('a fourth and fifth meow in the window do not open the card again (review 2026-12-09)', () => {
    expect(thirdAsk([1, 2, 3, 4])).toBe(false);
    const b = start({ step: 1, slot: [dayStamp() - 1 || 255] });
    const opened = [];
    b.session.storyCard = { dispose() {}, open() { opened.push(1); } };
    b.session.cat.position.set(P.OAK.x, 0, P.OAK.z + 5);
    b.session.story.update(DT, 1, b.session.cat.position);
    for (let i = 0; i < 5; i++) b.session.story.meow(b.session.cat.position);
    expect(opened).toHaveLength(1);
    b.end();
  });
  it('meowing every 25 s for minutes says the card line once; the picture still comes every time (review 2026-12-10)', () => {
    for (const cued of [false, true]) { // (cued: the line is the ladder's, never the meow's)
      setCuesForced(cued);
      const b = start({ step: 1, slot: [dayStamp() - 1 || 255] });
      let opened = 0, t = 1;
      b.session.storyCard = { dispose() {}, open() { opened++; } };
      b.session.cat.position.set(P.OAK.x, 0, P.OAK.z + 5);
      const run = (s) => { for (let i = 0; i < s * 4; i++) { t += 0.25; b.session.story.update(0.25, t, b.session.cat.position); } };
      for (let i = 0; i < 12; i++) {
        run(25);
        const before = opened;
        b.session.story.meow(b.session.cat.position);
        expect(opened - before).toBe(!cued && i === 2 ? 1 : 0);
        expect(running.now.scene.thought.visible).toBe(i >= 1);
      }
      b.end();
    }
  });
  it('the first and second meow never open the card', () => {
    const b = start({ step: 1, slot: [dayStamp() - 1 || 255] });
    let n = 0;
    b.session.storyCard = { dispose() {}, open() { n++; } };
    b.session.cat.position.set(P.OAK.x, 0, P.OAK.z + 5);
    b.session.story.update(DT, 1, b.session.cat.position);
    b.session.story.meow(b.session.cat.position); b.session.story.meow(b.session.cat.position);
    expect(n).toBe(0);
    b.end();
  });
  it('has a line for every stage, in plain words that are the same in both word sets', () => {
    expect(HINT).toHaveLength(6);
    for (const l of HINT) { expect(l.length).toBeGreaterThan(10); expect(l).not.toMatch(/[<>&]/); }
    withOffWords(() => { for (const l of HINT) expect(bannedIn(l)).toBeNull(); });
  });
});
