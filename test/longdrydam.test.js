// The Long Dry, M7: the dam (src/placestory/longdry/dam.js) and the beavers (beavers.js). She finds the family on the Moor, leads
// them to the Pines edge, the old dam opens and the water comes back; from then on their lodge sits in the Pines swamp.
// docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { cleanRecord } from '../src/placestory/save.js';
import { TERRITORIES, trustBit, clueBit, dryNow } from '../src/placestory/longdry/rules.js';
import { damWords } from '../src/placestory/longdry/damwords.js';
import { FIND_WAY, LEAD_WAY, EDGE } from '../src/placestory/longdry/dam.js';
import { LODGE } from '../src/placestory/longdry/pines.js';
import { isWalkableAt, isWadeableAt } from '../src/player.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';
import * as THREE from 'three';

afterEach(() => { setLongDryForced(null); setGrow(null); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const ALL = TERRITORIES.reduce((n, t) => n | trustBit(t) | clueBit(t), 0);
const at = (step, over = {}) => rec({ step, flags: ALL, slot: [1], ...over });
const CAT_R = 0.35;

describe('the words', () => {
  it('are short enough for a young reader and in the set in use', () => {
    const all = () => { const w = damWords(); return [...w.talk(), ...['look', 'listen', 'coming', 'arrived', 'sticks', 'back', 'watch', 'open', 'full', 'home', 'lodge'].map((k) => w[k]())]; };
    for (const line of all()) {
      expect(line.length, line).toBeLessThanOrEqual(90);
      expect(line, line).not.toMatch(/^You (?=[a-z]+ )/);
    }
    withOffWords(() => expect(all().filter((t) => bannedIn(t)).map((t) => `${t}: ${bannedIn(t)}`)).toEqual([]));
  });
});

describe('the card', () => {
  it('says where the dam is', () => {
    const state = { clanPick: { mine: 'woods' }, placeStories: { longdry: at(2) } };
    const lines = placeStoryCard('moor', state, true).lines;
    expect(lines[0]).toBe('The Moor’s beavers need a new home.');
    expect(lines[1]).toMatch(/west.*wall of sticks/);
  });
});

describe('the dam on real walks', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['moor', 'pines', 'woods']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ area = 'moor', mine = 'woods', record = at(2), on = true, settingsValues = {} } = {}) => {
    setGrow(true);
    setLongDryForced(on);
    await loadPlaceStory(area, false);
    const h = walkHarness({ settingsValues, save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push(area); p.setArea(area); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: area });
    await import('../src/placestory/longdry/beavers.js'); // (fetched by the chapter itself)
    await new Promise((r) => setTimeout(r, 0));
    const session = h.getSession();
    const get = (name) => session.scene.getObjectByName(name);
    const cat = session.cat.position;
    const step = (dt = 0.1) => session.story?.update(dt, 0, cat);
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 3000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        cat.x += ((x - cat.x) / d) * s; cat.z += ((z - cat.z) / d) * s;
        step();
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; session.story?.offer({ cat: session.cat, prompt: null }, (t) => { text = t; }); return text; };
    const said = () => h.toasts.join(' | ');
    const find = () => { for (const p of FIND_WAY) go(p.x, p.z); const m = get('longdry:beaver1').position; go(m.x + 1, m.z - 0.6); };
    const talk = () => { while (prompt()) session.story.interact(); };
    const lead = () => { for (const p of LEAD_WAY) go(p.x, p.z, 3); wait(6); };
    return { h, session, get, cat, go, wait, step, prompt, said, find, talk, lead, record: () => h.progression.state.placeStories.longdry };
  };
  const damColliders = (w) => w.session.areaData.colliders.filter((c) => c.longdry === 'dam');
  const solidAt = (w, x, z) => w.session.areaData.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);
  const lines = (route) => route.slice(1).flatMap((b, i) => Array.from({ length: 51 }, (_, k) => ({ x: route[i].x + (b.x - route[i].x) * (k / 50), z: route[i].z + (b.z - route[i].z) * (k / 50) })));

  it('a swimming cat cannot get through the dam, and the banks beside it stay open', async () => {
    const w = await walk();
    for (let z = -4; z <= 1; z += 0.05) expect(solidAt(w, -24, z), `z ${z.toFixed(2)}`).toBe(true);
    expect(isWalkableAt(w.session.areaData, -24, -4.8)).toBe(true);
    // paused with a second cat the dam is not drawn, so nothing invisible is solid
    const { coop } = await import('../src/coopseam.js');
    coop.two = true; w.step(); coop.two = false;
    expect(damColliders(w)).toEqual([]);
    w.step();
    expect(damColliders(w).length).toBeGreaterThan(0);
    w.h.w.endWalk();
    expect(damColliders(w)).toEqual([]);
  }, 120_000);

  it('the ways there and on to the Pines are dry open ground, as are the beavers', async () => {
    const w = await walk();
    const area = w.session.areaData;
    for (const p of [...lines([{ x: w.cat.x, z: w.cat.z }, ...FIND_WAY]), ...lines([FIND_WAY.at(-1), ...LEAD_WAY])]) {
      expect(isWalkableAt(area, p.x, p.z), `${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(true);
    }
    for (let i = 1; i <= 4; i++) { const p = w.get(`longdry:beaver${i}`).position; expect(isWalkableAt(area, p.x, p.z), `beaver${i}`).toBe(true); }
    expect(LEAD_WAY.at(-1)).toEqual(EDGE);
    w.h.w.endWalk();
  }, 120_000);

  it('she finds the family, leads them west, step 3 is saved and the dam opens', async () => {
    const w = await walk();
    expect(w.get('longdry:beaver1').children.length).toBeGreaterThan(0);
    expect(w.prompt()).toBeNull();
    w.find();
    expect(w.prompt()).toBe('E — say hello to the beavers');
    w.talk();
    expect(w.said()).toMatch(/safe pond/);
    expect(w.record().step).toBe(2);
    w.lead();
    for (let i = 1; i <= 4; i++) {
      const p = w.get(`longdry:beaver${i}`).position;
      expect(Math.hypot(p.x - EDGE.x, p.z - EDGE.z), `beaver${i}`).toBeLessThan(12);
    }
    expect(w.record()).toMatchObject({ step: 3, done: 0, flags: ALL });
    expect(w.said()).toMatch(/Just right/);
    expect(w.said()).toMatch(/carry sticks/);
    expect(w.get('longdry:carrier1')).toBeTruthy();
    expect(w.get('longdry:dam').visible).toBe(true); // not yet: she is to see it go
    // she comes back looking the other way: it waits, and asks her to look
    const camera = w.h.camera;
    camera.position.set(-24, 3, -9);
    camera.lookAt(-24, 0, -30);
    w.go(-30, -12); w.go(-24, -6.5);
    w.wait(8);
    expect(w.said()).toMatch(/Drag the screen/);
    expect(w.get('longdry:dam').visible).toBe(true);
    camera.lookAt(-24, 0, -1.5);
    w.wait(12);
    expect(w.said()).toMatch(/water is coming back/);
    expect(w.get('longdry:dam').visible).toBe(false);
    expect(w.get('longdry:pond').visible).toBe(false);
    expect(damColliders(w)).toEqual([]);
    w.step();
    expect(w.get('longdry:dam').visible).toBe(false); // it stays open
    w.h.w.endWalk();
    for (const name of ['longdry:beaver1', 'longdry:carrier1', 'longdry:dam']) expect(w.get(name), name).toBeFalsy();
  }, 120_000);

  it('the beavers walk to the Pines either way; their waddle, bob and tail pat stop under reduced motion (the in-game switch or the device)', async () => {
    const trip = async (settingsValues, device) => {
      if (device) vi.stubGlobal('matchMedia', (q) => ({ matches: q === '(prefers-reduced-motion: reduce)', addEventListener() {}, removeEventListener() {} }));
      const w = await walk({ settingsValues });
      w.find(); w.talk();
      const beaver = w.get('longdry:beaver1');
      const body = beaver.children[0], tail = body.getObjectByName('tail');
      const most = { waddle: 0, bob: 0, pat: 0 };
      const update = w.session.story.update.bind(w.session.story);
      w.session.story.update = (...args) => {
        update(...args);
        most.waddle = Math.max(most.waddle, Math.abs(body.rotation.z));
        most.bob = Math.max(most.bob, Math.abs(body.position.y));
        most.pat = Math.max(most.pat, Math.abs(tail.rotation.x));
      };
      w.lead();
      const far = Math.hypot(beaver.position.x - EDGE.x, beaver.position.z - EDGE.z);
      w.h.w.endWalk();
      vi.unstubAllGlobals();
      globalThis.document = fakeDocument();
      return { ...most, far };
    };
    const moving = await trip({}, false);
    expect(moving.waddle).toBeGreaterThan(0.08);
    expect(moving.bob).toBeGreaterThan(0.02);
    expect(moving.pat).toBeGreaterThan(0.1);
    for (const still of [await trip({ reducedMotion: true }, false), await trip({}, true)]) {
      expect(still).toMatchObject({ waddle: 0, bob: 0, pat: 0 });
      expect(still.far).toBeLessThan(12);
    }
  }, 360_000);

  it('if she does not drag round, the view turns to the dam and its arrow, once', async () => {
    const w = await walk();
    w.find(); w.talk(); w.lead();
    const { walk: game } = w.session.story.host;
    const yaws = [];
    const asked = []; // whether she had been asked to drag, at each turn
    game.player = { ...game.player, setViewYaw: (v) => { yaws.push(v); asked.push(/Drag the screen to look/.test(w.said())); } };
    w.h.camera.position.set(-24, 3, -9);
    w.h.camera.lookAt(-24, 0, -30);
    w.go(-30, -12); w.go(-24, -6.5);
    w.wait(8);
    expect(yaws.length).toBeGreaterThan(0);
    expect(asked[0]).toBe(true); // (asked first)
    // the camera behind her on that heading looks at the dam (south of her)
    expect(Math.cos(yaws[0])).toBeLessThan(-0.9);
    w.h.w.endWalk();
  }, 120_000);

  // round 5: the big moment is seen. The camera is a real one, set by the heading as the walk's is (behind her on it, looking at her)
  const realCamera = (w, yaw, drag = true) => {
    const { walk: game } = w.session.story.host;
    const camera = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
    const place = (v) => { camera.position.set(w.cat.x + Math.sin(v) * 5, 3, w.cat.z + Math.cos(v) * 5); camera.lookAt(w.cat.x, 1, w.cat.z); camera.updateMatrixWorld(true); };
    const turns = [];
    game.camera = camera;
    game.player = { ...game.player, setViewYaw: (v) => { turns.push(v); if (drag) place(v); } };
    place(yaw);
    return { camera, turns, place };
  };

  it('never gives way while the dam is out of view: the view turns to it each time she looks away, and it goes only once seen', async () => {
    const w = await walk();
    w.find(); w.talk(); w.lead();
    const cam = realCamera(w, 0, false); // (facing north, the dam is south of her; the first turns are lost, as a dragging hand might)
    w.go(-30, -12); w.go(-24, -6.5);
    cam.place(0);
    w.wait(45); // (it used to give way after 25 s anyway)
    expect(w.get('longdry:dam').visible).toBe(true);
    expect(cam.turns.length).toBeGreaterThan(2); // (once was not enough)
    const lost = cam.turns.length;
    cam.place(cam.turns.at(-1)); // the view comes round
    w.wait(10); // (1.5 s in the picture, then it goes: the sticks float off over seven)
    expect(w.get('longdry:dam').visible).toBe(false);
    expect(cam.turns.length).toBe(lost);
    w.h.w.endWalk();
  }, 120_000);

  it('does not give way while she is far from it, either, and does not hold the walk’s toasts then', async () => {
    const w = await walk();
    w.find(); w.talk(); w.lead();
    realCamera(w, 0);
    w.go(-34, -12); // (the way home, still far)
    w.wait(120);
    expect(w.get('longdry:dam').visible).toBe(true);
    expect(w.session.story.busy()).toBe(false);
    w.h.w.endWalk();
  }, 120_000);

  it('its arrow is big enough to see from where she stands, and over the sticks', async () => {
    const w = await walk();
    w.find(); w.talk(); w.lead();
    const cam = realCamera(w, Math.PI);
    w.go(-30, -12); w.go(-24, -6.5);
    cam.place(Math.PI);
    w.wait(0.5);
    const arrow = w.get('longdry:mark-dam');
    expect(arrow.visible).toBe(true);
    const box = new THREE.Box3().setFromObject(arrow);
    expect(box.max.y - box.min.y).toBeGreaterThan(0.9);
    expect(box.min.y).toBeGreaterThan(w.get('longdry:dam').position.y + 1.5);
    const p = box.getCenter(new THREE.Vector3()).project(cam.camera);
    expect(Math.abs(p.x)).toBeLessThan(0.8);
    expect(Math.abs(p.y)).toBeLessThan(0.8);
    w.h.w.endWalk();
  }, 120_000);

  it('gives way in the end even if she never looks', async () => {
    const w = await walk();
    w.find(); w.talk(); w.lead();
    w.h.camera.position.set(-24, 3, -9);
    w.h.camera.lookAt(-24, 0, -30);
    w.go(-30, -12); w.go(-24, -6.5);
    w.wait(90); // (a view that will not turn: after a dozen tries it goes all the same)
    expect(w.get('longdry:dam').visible).toBe(false);
    w.h.w.endWalk();
  }, 120_000);

  it('a walk left before the swamp saves nothing, and a cat who left them behind can come back', async () => {
    const w = await walk();
    w.find(); w.talk();
    const start = { ...w.get('longdry:beaver4').position };
    w.session.perched = { x: 0, z: 0 };
    w.go(-30, -12);
    w.session.perched = null;
    expect(w.record().step).toBe(2);
    expect(Math.hypot(w.get('longdry:beaver4').position.x - start.x, w.get('longdry:beaver4').position.z - start.z)).toBeLessThan(10);
    w.h.w.endWalk();
    expect(w.record().step).toBe(2);
  }, 120_000);

  it('after the dam: no dam, no mud in the woods, no flood, and the lodge in the swamp', async () => {
    for (const record of [at(3), at(4, { done: 1 })]) {
      expect(dryNow('woods', record, 'woods')).toBe(false);
      const moor = await walk({ record });
      expect(moor.get('longdry:dam')).toBeFalsy();
      expect(damColliders(moor)).toEqual([]);
      moor.h.w.endWalk();
      const woods = await walk({ area: 'woods', record });
      expect(woods.get('longdry:mud')).toBeFalsy();
      woods.h.w.endWalk();
      const pines = await walk({ area: 'pines', record });
      pines.step();
      expect(pines.get('longdry:flood')).toBeFalsy();
      expect(pines.get('longdry:mother')).toBeFalsy(); // not the kits again
      const lodge = pines.get('longdry:lodge');
      expect(lodge.children.length).toBeGreaterThan(0);
      expect([lodge.position.x, lodge.position.z]).toEqual([LODGE.x, LODGE.z]);
      const bog = pines.session.areaData.waters.find((q) => q.id === 'bog-1');
      expect(Math.hypot(LODGE.x - bog.x, LODGE.z - bog.z)).toBeLessThan(bog.r);
      expect(solidAt(pines, LODGE.x, LODGE.z)).toBe(true);
      // she can wade up and see it without Sea Legs
      expect(isWadeableAt(pines.session.areaData, bog.x + bog.r - 0.5, bog.z)).toBe(true);
      pines.go(LODGE.x + 3, LODGE.z);
      expect(pines.said()).toMatch(/lodge/);
      pines.h.w.endWalk();
    }
    const off = await walk({ area: 'pines', record: at(3), on: false });
    expect(off.get('longdry:lodge')).toBeFalsy();
    off.h.w.endWalk();
  }, 240_000);

  it('a home walk after the dam does not play a chapter again', async () => {
    for (const area of ['woods', 'pines', 'moor']) {
      const w = await walk({ area, mine: area, record: at(3) });
      for (const name of ['longdry:old1', 'longdry:mother', 'longdry:runner', 'longdry:stick']) expect(w.get(name), `${area} ${name}`).toBeFalsy();
      w.h.w.endWalk();
    }
  }, 240_000);
});
