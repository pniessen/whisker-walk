// Lend a paw (job sets B3.2; spec 4.6): the delivery, the lost thing, the stray; the pay and the heart; walking off; and no words before the ending.
import { describe, it, expect, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });

const L = await import('../src/errands/lendpaw.js');
const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
const { FLAT_GROUND } = await import('../src/ground.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { memStorage } = await import('./helpers/walkharness.js');
const { bus } = await import('../src/events.js');
await import('../src/errands/pay.js'); // the lines

const NEIGHBOR = { x: 20, z: 0 };
const people = () => ({ list: [{ type: 'villager', group: at(-40, -40) }, { type: 'villager', group: at(NEIGHBOR.x, NEIGHBOR.z) }] });
function at(x, z) { const o = new THREE.Object3D(); o.position.set(x, 0, z); return o; }

function rig(spot, { seed = 1, critters = null, blocked, mouthFull, scene = new THREE.Scene() } = {}) {
  const progression = createProgression(memStorage());
  const log = createDiscoveryLog(progression);
  const cat = new THREE.Object3D();
  cat.position.set(-30, 0, 30);
  const hearts = [];
  const trails = [];
  const e = L.createLendErrand({ scene, spot, seed, ground: FLAT_GROUND, cat, log, critters, blocked, mouthFull, fx: () => ({ popup: (p, t) => hearts.push(t), burst() {} }), scent: () => ({ trailTo: (a, b) => { trails.push({ x: b.x, z: b.z }); return b; } }) });
  const lines = [];
  const off = bus.on('discovery', (ev) => lines.push(ev));
  // walk there at a given pace (metres a second), 0.1 s a frame
  const go = (x, z, pace = 2) => {
    for (let guard = 0; guard < 5000; guard++) {
      const dx = x - cat.position.x, dz = z - cat.position.z, d = Math.hypot(dx, dz);
      if (d < 1e-6) return;
      const k = Math.min(1, (pace * 0.1) / d);
      cat.position.x += dx * k; cat.position.z += dz * k;
      e.update(0.1);
    }
  };
  const still = (secs) => { for (let i = 0; i < Math.ceil(secs / 0.1); i++) e.update(0.1); };
  const put = (x, z) => { cat.position.set(x, 0, z); e.update(0); };
  return { e, scene, cat, go, still, put, hearts, trails, lines, progression, off, marker: () => scene.getObjectByName('errand:marker') };
}

const PARCEL = { x: 0, z: 0, look: 'parcel', deeds: ['deliver'], who: 'cat', to: { x: 20, z: 0 } };

describe('a delivery', () => {
  it('waits under the marker, is picked up by touching, carried to the friend, and ends with a heart and one line', () => {
    const r = rig(PARCEL);
    r.still(0.5);
    expect(r.e.state).toBe('idle');
    expect(r.marker().visible).toBe(true);
    expect(r.marker().position.x).toBeCloseTo(0);
    r.put(0.5, 0);
    expect(r.e.state).toBe('running');
    expect(r.marker().position.x).toBeCloseTo(20); // the next place to go
    expect(r.lines).toEqual([]); // no words on the way
    r.go(19, 0);
    expect(r.e.state).toBe('done');
    expect(r.trails.length).toBeGreaterThan(0);
    expect(r.hearts).toContain('💗');
    expect(r.lines.map((l) => [l.type, l.key, l.points, l.label])).toEqual([['errand', 'errand-lend', 15, 'Delivered. Your friend is so glad! 💗']]);
    r.off?.();
  });
  it('comes back after a rest, once she has left, and the repeat pays 3', () => {
    const r = rig(PARCEL);
    r.put(0, 0); r.go(19, 0);
    r.still(L.REST_S + 0.2);
    expect(r.e.state).toBe('idle');
    r.go(0.2, 0);
    r.go(19, 0);
    expect(r.progression.state.points).toBe(18);
    r.off?.();
  });
  it('walking off ends it with nothing lost', () => {
    const r = rig(PARCEL);
    r.put(0, 0);
    r.go(-L.LEASH - 4, 0);
    expect(r.e.state).toBe('idle');
    expect(r.progression.state.points).toBe(0);
    expect(r.marker().position.x).toBeCloseTo(0);
    r.off?.();
  });
  it('does not start while a place job runs', () => {
    const r = rig(PARCEL, { blocked: () => true });
    r.put(0, 0);
    expect(r.e.state).toBe('idle');
    r.off?.();
  });
  it('goes to a story character where they are now, and a friend who follows her cannot take it at once', () => {
    const scene = new THREE.Scene();
    const marlo = at(1, 0);
    marlo.name = 'reef:marlo';
    scene.add(marlo);
    const r = rig({ ...PARCEL, who: 'reef:marlo' }, { scene });
    r.put(0, 0);
    r.still(0.5);
    expect(r.e.state).toBe('running');
    marlo.position.set(10, 0, 0);
    r.go(9, 0);
    expect(r.e.state).toBe('done');
    expect(r.lines.at(-1).label).toBe('Marlo is so glad! 💗');
    r.off?.();
  });
});

describe('a character not yet placed', () => {
  it('is looked for at the spot\'s own mark, not at the world\'s centre', () => {
    const scene = new THREE.Scene();
    const marlo = at(0, 0);
    marlo.name = 'reef:marlo';
    scene.add(marlo);
    const r = rig({ ...PARCEL, who: 'reef:marlo' }, { scene });
    r.put(0, 0);
    r.still(0.2);
    expect(r.marker().position.x).toBeCloseTo(20);
    r.off?.();
  });
});

describe('a lost thing', () => {
  const spot = { x: 0, z: 0, look: 'parcel', deeds: ['fetch'], who: 'neighbor', to: NEIGHBOR };
  it('starts at the neighbour, goes to the thing, and brings it back to them', () => {
    const r = rig(spot, { critters: people() });
    expect(r.e.deed).toBe('fetch');
    r.still(0.3);
    expect(r.marker().position.x).toBeCloseTo(NEIGHBOR.x);
    r.put(NEIGHBOR.x - 1.5, 0);
    expect(r.e.stage).toBe('seek');
    expect(r.marker().position.x).toBeCloseTo(0);
    r.go(0, 0);
    expect(r.e.stage).toBe('carry');
    r.go(NEIGHBOR.x - 1.5, 0);
    expect(r.e.state).toBe('done');
    expect(r.lines.at(-1).points).toBe(15);
    r.off?.();
  });
  it('the town places offer a delivery or a lost thing by the seed', () => {
    const seen = new Set();
    for (let seed = 1; seed < 40; seed++) {
      const r = rig(ERRAND_SPOTS.park.lend, { seed, critters: people() });
      seen.add(r.e.deed);
      r.off?.();
    }
    expect([...seen].sort()).toEqual(['deliver', 'fetch']);
  });
  it('with no second person about, it is a delivery to a friend instead', () => {
    const r = rig(spot, { critters: { list: [] } });
    expect(r.e.deed).toBe('deliver');
    expect(r.scene.getObjectByName('errand:cat')).toBeTruthy();
    r.off?.();
  });
});

describe('a stray', () => {
  const spot = { x: 0, z: 0, look: 'stray', deeds: ['greet'], who: 'stray' };
  it('trusts her after a little while close and gentle', () => {
    const r = rig(spot);
    r.put(1.5, 0);
    r.still(L.TRUST_S - 0.5);
    expect(r.e.state).toBe('running');
    r.still(1);
    expect(r.e.state).toBe('done');
    expect(r.lines.at(-1).label).toBe('A new friend trusts you. 💗');
    r.off?.();
  });
  it('trusts a gentle cat (a queen) one and a half times faster', () => {
    const r = rig(spot);
    r.cat.userData.gentle = true;
    r.put(1.5, 0);
    r.still(L.TRUST_S / 1.5 - 0.3);
    expect(r.e.state).toBe('running');
    r.still(0.6);
    expect(r.e.state).toBe('done');
    r.off?.();
  });
  it('rushing at it starts the trust again; walking away ends it with nothing lost', () => {
    const r = rig(spot);
    r.put(1.5, 0);
    r.still(2);
    r.go(-1.5, 0, 5);
    r.put(1.5, 0); r.still(0.1);
    r.still(2);
    expect(r.e.state).toBe('running');
    r.go(L.STRAY_FAR + 3, 0);
    expect(r.e.state).toBe('idle');
    expect(r.progression.state.points).toBe(0);
    r.off?.();
  });
  it('running past it earns nothing', () => {
    const r = rig(spot);
    r.put(-10, 0);
    r.go(10, 0, 4);
    expect(r.e.state).toBe('idle');
    r.off?.();
  });
});

describe('the shape of it', () => {
  it('frees what it made', () => {
    const r = rig(PARCEL);
    r.e.dispose();
    expect(r.scene.children).toEqual([]);
    r.off?.();
  });
  it('touches no text surface and sends nothing to a partner', () => {
    for (const f of ['lendpaw.js', 'lendprops.js', 'race.js', 'index.js', 'pay.js', 'spots.js']) {
      const src = readFileSync(new URL(`../src/errands/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
      for (const bad of ['hud.toast', 'setHint', 'innerHTML', 'sendEvent', 'localStorage']) expect(src.includes(bad), `${f}: ${bad}`).toBe(false);
    }
  });
});

describe('one thing in her mouth', () => {
  it('does not pick a parcel up with something already in her mouth', () => {
    let full = true;
    const r = rig(PARCEL, { mouthFull: () => full });
    r.put(0, 0);
    expect(r.e.state).toBe('idle');
    full = false;
    r.still(0.1);
    expect(r.e.state).toBe('running');
    r.off?.();
  });
  it('something else going into her mouth puts the parcel back, with nothing lost; a job alone does not', () => {
    let job = false, full = false;
    const r = rig(PARCEL, { blocked: () => job, mouthFull: () => full });
    r.put(0, 0);
    r.go(5, 0);
    job = true;
    r.still(0.1);
    expect(r.e.state).toBe('running');
    full = true;
    r.still(0.1);
    expect(r.e.state).toBe('idle');
    expect(r.scene.getObjectByName('errand:item:parcel').position.x).toBeCloseTo(0);
    expect(r.progression.state.points).toBe(0);
    r.off?.();
  });
  it('a startled stray gets its marker back', () => {
    const r = rig({ x: 0, z: 0, look: 'stray', deeds: ['greet'], who: 'stray' });
    r.put(1.5, 0);
    r.still(1);
    expect(r.marker().visible).toBe(false);
    r.go(-1.5, 0, 5);
    expect(r.marker().visible).toBe(true);
    r.off?.();
  });
});
