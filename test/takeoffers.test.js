// "I can't pick this up" (the owner, 2026-12-10): a gold "take me" star is up only on what can be taken now; what cannot be taken says why, every
// time; what can be taken says what to press, and E does it as well as walking in.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { withOffWords } from './helpers/offwords.js';
import { stubElementDocument } from './helpers/takedom.js';

stubCanvasDocument({ measureText: 10 });

const { setCuesForced } = await import('../src/cues.js');
const { createWalkErrands } = await import('../src/errands/index.js');
const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
const { createCueCollectibles } = await import('../src/cuecollectibles.js');
const { createFindCues } = await import('../src/world/greenhousecues.js');
const { createGoldMice } = await import('../src/goldmice.js');
const { FLAT_GROUND } = await import('../src/ground.js');
const { createProgression } = await import('../src/progression.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { GIFTS_MAX } = await import('../src/progcatalogue.js');
const { memStorage } = await import('./helpers/walkharness.js');

beforeEach(() => setCuesForced(true));
afterEach(() => setCuesForced(null));

const stars = (scene) => scene.children.filter((o) => o.name === 'cue:twinkle' && o.visible);
const parcel = ERRAND_SPOTS.treehouse.lend;

function village({ job = false, mouth = null } = {}) {
  const scene = new THREE.Scene();
  const cat = new THREE.Object3D();
  cat.position.set(parcel.x + 6, 0, parcel.z);
  const session = { cat, job: job ? { active: true } : null, carry: { mouth: { held: mouth } }, toy: null, race: null, areaData: { collectibles: [], pois: [] } };
  const progression = createProgression(memStorage());
  const errands = createWalkErrands(session, { scene, areaId: 'treehouse', ground: FLAT_GROUND, seed: 1, log: createDiscoveryLog(progression), hud: { setObjective() {} } });
  const put = (x, z) => { cat.position.set(x, 0, z); errands.update(0.1); return errands.offer(cat.position); };
  return { scene, cat, session, errands, put };
}

describe('the parcel in Treehouse Village while the kite is stuck', () => {
  it('wears no star, and says to finish the job first every time she tries, in both word sets', () => {
    const v = village({ job: true });
    v.put(parcel.x + 6, parcel.z);
    expect(stars(v.errands.marks)).toHaveLength(0);
    for (let visit = 0; visit < 3; visit++) {
      const o = v.put(parcel.x, parcel.z);
      expect(o.line).toBe('Finish your job first, then come back for this');
      expect(o.run).toBeUndefined();
      withOffWords(() => expect(v.errands.offer(v.cat.position).line).toBe('Finish your job first, then come back for this'));
      v.put(parcel.x + 8, parcel.z);
    }
    expect(v.errands.lend.state).toBe('idle');
  });

  it('with the job done wears the star, says what to press, and E picks it up from a step away', () => {
    const v = village();
    v.put(parcel.x + 6, parcel.z);
    expect(stars(v.errands.marks)).toHaveLength(1);
    const o = v.put(parcel.x + 1.8, parcel.z);
    expect(o.line).toBe('E — pick up the parcel');
    o.run();
    expect(v.errands.lend.state).toBe('running');
  });

  it('with something in her mouth wears no star and says to put it down', () => {
    const v = village({ mouth: { id: 'sock' } });
    const o = v.put(parcel.x + 1, parcel.z);
    expect(stars(v.errands.marks)).toHaveLength(0);
    expect(o.line).toBe('Put down what you are carrying first');
  });
});

describe('what lies about', () => {
  const walk = (over) => {
    const scene = new THREE.Scene();
    const cat = new THREE.Object3D();
    const session = { cat, walk: { carried: 0, carryCap: 2 }, collectibleMeshes: new Map(), ...over };
    return { scene, session, marks: createCueCollectibles(session, scene, {}) };
  };

  it('a treasure she has no paw left for wears no star', () => {
    const mesh = new THREE.Object3D();
    mesh.position.set(1, 0.2, 0);
    const w = walk({ collectibleMeshes: new Map([['a', mesh]]) });
    w.marks.update(0.1);
    expect(stars(w.scene)).toHaveLength(1);
    w.session.walk.carried = 2;
    w.marks.update(0.1);
    expect(stars(w.scene)).toHaveLength(0);
  });

  it('a golden mouse up on a branch says to hop up; level with it, E catches it from a step away', () => {
    const goldMice = createGoldMice(new THREE.Scene(), 'jungle', new Set(), { ground: FLAT_GROUND });
    const w = walk({ goldMice });
    const m = goldMice.list.find((x) => x.id === 'gm-jungle-3');
    const at = { x: m.x + 1.5, z: m.z };
    expect(w.marks.offer(at, 0)).toEqual({ line: 'Hop up to reach the golden mouse' });
    expect(goldMice.checkFind(at, 1)).toBeNull();
    const o = w.marks.offer(at, 1);
    expect(o.line).toBe('E — catch the golden mouse');
    o.run();
    expect(goldMice.checkFind(at, 1)?.id).toBe(m.id);
  });

  it('a found outfit keeps its secret (no line)', () => {
    const w = walk({ find: { taken: false, worldY: 0, spot: { x: 0, z: 0 } } });
    expect(w.marks.offer({ x: 0, z: 0 }, 0)).toBeNull();
  });
});

describe('the star in the Butterfly Room', () => {
  it('is a find: it says what to press, and E finds it', () => {
    let looked = 0;
    const cues = createFindCues({ scene: new THREE.Scene(), ids: ['butterfly'], look: () => looked++ });
    expect(cues.offer({ x: 20, y: 0, z: 20 })).toBeNull();
    const o = cues.offer({ x: 0.5, y: 0, z: -26 });
    expect(o.line).toBe('E — look closely');
    o.run();
    expect(looked).toBe(1);
    cues.setFound(['butterfly']);
    expect(cues.offer({ x: 0.5, y: 0, z: -26 })).toBeNull();
  });
});

describe('gifts and toasts', () => {
  it('knows when she has no gift left to leave', () => {
    const p = createProgression(memStorage());
    expect(p.canLeaveGift()).toBe(true);
    for (let i = 0; i < GIFTS_MAX; i++) p.leaveGift('park', `spot-${i}`);
    expect(p.canLeaveGift()).toBe(false);
  });

  it('never stacks the same toast', async () => {
    const dom = stubElementDocument();
    const { createHud } = await import('../src/ui/hud.js');
    const hud = createHud(dom.root);
    hud.toast('You are out of gifts to leave for now 🎁');
    hud.toast('You are out of gifts to leave for now 🎁');
    expect(dom.toasts()).toEqual(['You are out of gifts to leave for now 🎁']);
    dom.restore();
  });
});
