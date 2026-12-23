// The cue language, finds and errands pass (?cues=1): the Twinkles on finds and collectibles (src/cuetakes.js), the one errand look
// (src/errands/cueerrands.js) and the one paw-trail colour. With the flag off, none of it is made.
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });

const { CUE, setCuesForced } = await import('../src/cues.js');
const { createTakeMarks, createFindMarks, TAKE_RANGE } = await import('../src/cuetakes.js');
const { createCueCollectibles } = await import('../src/cuecollectibles.js');
const { createCueErrands, forgetKnownErrands } = await import('../src/errands/cueerrands.js');
const { createSniffErrand } = await import('../src/errands/sniff.js');
const { createRaceErrand } = await import('../src/errands/race.js');
const { createLendErrand } = await import('../src/errands/lendpaw.js');
const { createHopErrand } = await import('../src/errands/hop.js');
const { createMarketCues } = await import('../src/world/marketcues.js');
const { ERRAND } = await import('../src/world/marketerrands.js');
const { BICYCLE_BASKET_AT } = await import('../src/world/marketplan.js');
const { createFindCues } = await import('../src/world/greenhousecues.js');
const { createScent } = await import('../src/scent.js');
const { FLAT_GROUND } = await import('../src/ground.js');
const { memStorage } = await import('./helpers/walkharness.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');

afterEach(() => { setCuesForced(null); forgetKnownErrands(); });

const named = (scene, name) => { const out = []; scene.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
const twinkles = (scene) => named(scene, 'cue:twinkle');
const shown = (scene) => twinkles(scene).filter((o) => o.visible);

describe('Twinkles', () => {
  it('one per id, moved not remade, shown within 20 m, gone when taken', () => {
    const scene = new THREE.Scene();
    const t = createTakeMarks(scene);
    t.set('a', { x: 0, z: 0 });
    t.set('a', { x: 1, z: 0 });
    expect(twinkles(scene).length).toBe(1);
    expect(twinkles(scene)[0].position.x).toBe(1);
    t.update(0.1, { x: 1, z: TAKE_RANGE + 1 });
    expect(shown(scene).length).toBe(0);
    t.update(0.1, { x: 1, z: TAKE_RANGE - 1 });
    expect(shown(scene).length).toBe(1);
    t.set('a', null);
    expect(twinkles(scene).length).toBe(0);
  });
  it("the Market's glove and bell keep a point each: both Twinkles stand by their own thing, frame after frame", () => {
    setCuesForced(true);
    const scene = new THREE.Scene();
    const item = { id: ERRAND.GLOVE_ID, onGround: true, mesh: new THREE.Object3D() };
    item.mesh.position.set(BICYCLE_BASKET_AT.x + 3, 0.5, BICYCLE_BASKET_AT.z + 2);
    const m = createMarketCues({ scene, reducedMotion: true });
    const session = { carry: { items: { list: [item] } } };
    const near = (got, want) => want.forEach((v, i) => expect(got.getComponent(i)).toBeCloseTo(v, 6));
    for (let i = 0; i < 3; i++) {
      item.mesh.position.x += 1; // (moved, so a later frame's move() is read too)
      m.update(0.1, BICYCLE_BASKET_AT, session, true, true);
      const [glove, bell] = twinkles(scene);
      expect(twinkles(scene)).toHaveLength(2);
      near(glove.position, [item.mesh.position.x, 1.4, item.mesh.position.z]);
      near(bell.position, [BICYCLE_BASKET_AT.x, BICYCLE_BASKET_AT.y + 0.9, BICYCLE_BASKET_AT.z]);
    }
    m.dispose();
    expect(twinkles(scene)).toHaveLength(0);
  });
  it('finds: nothing with the flag off; with it, one per find still to make', () => {
    const scene = new THREE.Scene();
    const spots = { one: { x: 0, z: 0 }, two: { x: 5, z: 0 } };
    const found = new Set(), opts = { found, key: (id) => `find-${id}`, log: { count: (k) => (k === 'find-two' ? two : 0) } };
    let two = 0;
    expect(createFindMarks(scene, spots, opts)).toBeNull();
    setCuesForced(true);
    const m = createFindMarks(scene, spots, opts);
    m.update(0.1, { x: 0, z: 0 });
    expect(twinkles(scene).length).toBe(2);
    found.add('one');
    m.update(0.1, { x: 0, z: 0 });
    expect(twinkles(scene).length).toBe(1);
    two = 1; // the walk's log knows it (a walk picked up again)
    m.update(0.1, { x: 0, z: 0 });
    expect(twinkles(scene).length).toBe(0);
    m.dispose();
  });
  it('collectibles: the shown orbs, the golden mice, a found outfit and holiday finds; their old glints hidden', () => {
    const scene = new THREE.Scene();
    const orb = new THREE.Object3D(); orb.position.set(1, 0.2, 0);
    const hidden = new THREE.Object3D(); hidden.visible = false;
    const old = { material: { visible: true } }, holidayStar = { material: { visible: true } };
    const session = {
      cat: { position: { x: 0, y: 0, z: 0 } },
      collectibleMeshes: new Map([['c1', orb], ['c2', hidden]]),
      goldMice: { list: [{ id: 'g1', x: 2, z: 0, worldY: 0.3 }] },
      find: { taken: false, worldY: 0, spot: { x: 3, z: 0 }, group: { getObjectByName: () => old } },
      holidayFinds: { finds: [{ id: 'h1', x: 4, z: 0, worldY: 0, taken: false, twinkle: holidayStar }] },
    };
    expect(createCueCollectibles(session, scene)).toBeNull();
    setCuesForced(true);
    const c = createCueCollectibles(session, scene);
    c.update(0.1);
    expect(c.takes.ids().sort()).toEqual(['gold:g1', 'holiday:h1', 'orb:c1', 'outfit']);
    expect(old.material.visible).toBe(false);
    expect(holidayStar.material.visible).toBe(false);
    session.collectibleMeshes.delete('c1');
    session.find.taken = true;
    c.update(0.1);
    expect(c.takes.ids().sort()).toEqual(['gold:g1', 'holiday:h1']);
    c.dispose();
  });
  it('the Greenhouse motes give way to Twinkles', () => {
    setCuesForced(true);
    const scene = new THREE.Scene();
    const c = createFindCues({ scene });
    expect(c.mesh.visible).toBe(false);
    const n = twinkles(scene).length;
    expect(n).toBeGreaterThan(0);
    c.setFound([c.remaining[0]]);
    expect(twinkles(scene).length).toBeLessThan(n);
    c.dispose();
    expect(twinkles(scene).length).toBe(0);
  });
});

describe('one trail colour', () => {
  const area = { pois: [{ x: 10, z: 10 }, { x: -10, z: -10 }], bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 }, colliders: [], waters: [] };
  const rng = () => 0.5;
  it('every colour asked of the nose is the cue colour, and a paw print', () => {
    setCuesForced(true);
    const scene = new THREE.Scene();
    const scent = createScent(scene, area, rng);
    const before = new Set(scene.children);
    scent.trailTo({ x: 0, z: 0 }, { x: 8, z: 0 }, { color: 0xa64dff });
    const laid = scene.children.filter((o) => !before.has(o));
    expect(laid.length).toBeGreaterThan(0);
    for (const m of laid) {
      expect(m.material.color.getHex()).toBe(CUE.trail);
      expect(m.material.map).toBeTruthy();
    }
    scent.update(60);
    expect(scene.children.filter((o) => !before.has(o))).toEqual([]);
  });
  it('with the flag off the asked colour stands', () => {
    const scene = new THREE.Scene();
    const scent = createScent(scene, area, rng);
    const before = new Set(scene.children);
    scent.trailTo({ x: 0, z: 0 }, { x: 8, z: 0 }, { color: 0xa64dff });
    expect(scene.children.find((o) => !before.has(o)).material.color.getHex()).toBe(0xa64dff);
  });
});

// ---- errands -----------------------------------------------------------------------------------------------------------------
const AREA = { bounds: { minX: -80, maxX: 80, minZ: -80, maxZ: 80 }, colliders: [], waters: [], collectibles: [{ x: 30, z: 0 }, { x: 0, z: 30 }], pois: [] };
function rig() {
  const scene = new THREE.Scene();
  const log = createDiscoveryLog(createProgression(memStorage()));
  const cat = new THREE.Object3D();
  cat.position.set(-20, 0, 0);
  const sniff = createSniffErrand({ scene, spot: { x: 0, z: 0, look: 'scent' }, ground: FLAT_GROUND, area: AREA, cat, log, seed: 3 });
  const session = { cat };
  const kinds = { sniff };
  const cue = createCueErrands(session, kinds, { scene, ground: FLAT_GROUND, log });
  const run = (secs) => { for (let i = 0; i < secs * 4; i++) { sniff.update(0.25); cue.update(0.25); } };
  return { scene, log, cat, sniff, session, cue, run };
}
const pillars = (scene) => named(scene, 'cue:pillar');

describe('errands in the cue language', () => {
  it('a waiting start keeps its own mark (the words name it); no cue of any kind until the Pillar', () => {
    setCuesForced(true);
    const r = rig();
    expect(r.scene.getObjectByName('errand:mark:sniff')?.visible).toBe(true);
    r.run(1);
    expect(pillars(r.scene).length).toBe(0);
    expect(r.session.cuePin ?? null).toBeNull();
  });
  it('the first of a kind gets job-level help (45 s); later ones errand-level (30 s)', () => {
    setCuesForced(true);
    const r = rig();
    r.run(31);
    expect(pillars(r.scene).length).toBe(0);
    r.run(15);
    expect(pillars(r.scene).length).toBe(1);
    expect(pillars(r.scene)[0].position.x).toBe(0);
    expect(r.session.cuePin ?? null).toBeNull();
  });
  it('meow asks: the Pillar at once, then the paw trail; never a second Pillar', () => {
    setCuesForced(true);
    const r = rig();
    r.run(1);
    r.session.cueAsk();
    expect(pillars(r.scene).length).toBe(1);
    r.session.cueAsk();
    expect(named(r.scene, 'cue:trail').length).toBe(1);
    expect(pillars(r.scene).length).toBe(1);
  });
  it('stands down while a job runs or another step has the map pin', () => {
    setCuesForced(true);
    const r = rig();
    r.run(1);
    r.session.cueAsk();
    r.session.job = { active: true };
    r.run(1);
    expect(pillars(r.scene).length).toBe(0);
    expect(r.session.cueAsk).toBeNull();
    r.session.job = null;
    r.session.cuePin = { x: 1, z: 1 };
    r.run(60);
    expect(pillars(r.scene).length).toBe(0);
  });
  it('running, it points at the hidden thing, which twinkles when it shows; done, nothing is left', () => {
    setCuesForced(true);
    const r = rig();
    r.cat.position.set(0, 0, 0);
    r.run(0.5);
    expect(r.sniff.state).toBe('running');
    expect(r.cue.key).toBe('sniff:0');
    const t = r.sniff.target();
    expect(r.cue.step.target).toEqual({ x: t.x, z: t.z });
    for (const p of r.sniff.trail()) expect(p.mesh.material.color.getHex()).toBe(CUE.trail);
    r.cat.position.set(t.x - 2 * Math.sign(t.x), 0, t.z - 2 * Math.sign(t.z));
    r.run(0.5);
    expect(twinkles(r.scene).length).toBe(1);
    r.cat.position.set(t.x, 0, t.z);
    r.run(0.5);
    expect(r.sniff.state).toBe('done');
    expect(twinkles(r.scene).length).toBe(0);
    expect(pillars(r.scene).length).toBe(0);
    expect(r.cue.step).toBeNull(); // done on this walk: its start is not pointed at again
    expect(named(r.scene, 'cue:burst').length).toBe(1);
    r.run(2);
    expect(named(r.scene, 'cue:burst').length).toBe(0);
  });
  it('the race flag, pad and hop chalk wait in sight; the gold lend marker is not shown', () => {
    setCuesForced(true);
    const scene = new THREE.Scene();
    const log = createDiscoveryLog(createProgression(memStorage()));
    const cat = new THREE.Object3D();
    cat.position.set(-20, 0, 0);
    const course = [0, 1, 2, 3, 4].map((i) => ({ x: 5 + i * 3, z: 0 }));
    const race = createRaceErrand({ scene, spot: { x: 0, z: 0 }, course, ground: FLAT_GROUND });
    race.update(0.1, cat.position);
    expect(race.group.getObjectByName('racePennant').visible).toBe(true);
    expect(race.group.children.find((o) => o.userData.racePad).visible).toBe(true);
    expect(race.cue().to).toEqual({ x: 0, z: 0 });
    const lend = createLendErrand({ scene, spot: { x: 3, z: 3, look: 'parcel', deeds: ['deliver'], who: 'cat', to: { x: 20, z: 3 } }, seed: 1, ground: FLAT_GROUND, cat, log });
    lend.update(0.1);
    expect(scene.getObjectByName('errand:marker')).toBeFalsy();
    expect(lend.cue().take).toBeTruthy(); // the parcel twinkles
    const hop = createHopErrand({ scene, spot: { x: 9, z: 9, look: 'chalk', course }, ground: FLAT_GROUND, cat, log });
    expect(scene.getObjectByName('errand:mark:hop')?.visible).toBe(true);
    expect(hop.cue().to).toMatchObject({ x: 9, z: 9 });
    race.dispose(); lend.dispose(); hop.dispose();
  });
  it('under a pause card the help clock waits, and the page is not searched on every frame', () => {
    setCuesForced(true);
    const was = globalThis.document;
    let up = true, looks = 0;
    globalThis.document = { ...was, createElement: (t) => was.createElement(t), querySelector: (q) => { looks++; return up && q === '#overlay:not(.hidden) .pause-card' ? {} : null; } };
    try {
      const r = rig();
      r.run(120);
      expect(pillars(r.scene).length).toBe(0);
      expect(looks).toBeGreaterThan(0);
      looks = 0;
      for (let i = 0; i < 600; i++) r.cue.update(1 / 60);
      expect(looks).toBeLessThanOrEqual(10 * 4 + 1); // 10 s, one look per CARD_LOOK (0.25 s, cueerrands.js)
      expect(looks).toBeGreaterThanOrEqual(10 * 4 * 0.9); // (float steps may stretch a wait by a frame)
      up = false;
      r.run(46);
      expect(pillars(r.scene).length).toBe(1);
    } finally { globalThis.document = was; }
  });
  it('a pause card that closed while the cue was away is not remembered', () => {
    setCuesForced(true);
    const was = globalThis.document;
    let up = true;
    const answers = [];
    globalThis.document = { ...was, createElement: (t) => was.createElement(t), querySelector: () => { answers.push(up); return up ? {} : null; } };
    try {
      const r = rig();
      r.cue.update(1 / 60); // the card is seen
      r.session.job = { active: true }; // a job takes the screen
      for (let i = 0; i < 60; i++) r.cue.update(1 / 60); // longer than CARD_LOOK
      up = false;
      r.session.job = null;
      answers.length = 0;
      r.cue.update(1 / 60);
      expect(answers).toEqual([false]); // the very first frame back asks the page again, and hears no card
    } finally { globalThis.document = was; }
  });
  it('the nearest start not done on this walk, held until another is clearly nearer', () => {
    setCuesForced(true);
    const errand = (x) => ({ state: 'idle', cue: () => ({ to: { x, z: 0 } }) });
    const kinds = { race: errand(10), lend: null, hop: errand(-12), sniff: errand(40) };
    const done = new Set();
    const cat = { position: new THREE.Vector3() };
    const cue = createCueErrands({ cat }, kinds, { scene: new THREE.Scene(), ground: FLAT_GROUND, log: { count: (key) => (done.has(key) ? 1 : 0) } });
    const at = (x) => { cat.position.x = x; cue.update(0.1); return cue.step?.target.x; };
    expect(at(0)).toBe(10);
    expect(at(-3)).toBe(10); // hop is nearer by less than SWITCH_BY
    expect(at(-4)).toBe(-12);
    done.add('errand-hop');
    expect(at(-4)).toBe(10);
    kinds.sniff.state = 'running';
    expect(at(0)).toBe(40);
    expect(cue.key).toBe('sniff:0');
    cue.dispose();
  });
  it('with the flag off the marks are the old ones', () => {
    const r = rig();
    expect(r.scene.getObjectByName('errand:mark:sniff')).toBeTruthy();
  });
});
