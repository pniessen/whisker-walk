import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const R = await import('../src/world/marketrhythm.js');
const { MUSICIAN } = await import('../src/world/marketplan.js');

const cat = (x, z) => ({ x, y: 0, z });
function make(opts = {}, keepers = {}) {
  const scene = new THREE.Scene();
  const area = { keepers };
  const r = R.createRhythm(scene, area, { season: 'autumn', ...opts });
  return { scene, r, area };
}
const alphaOf = (r) => r.points.geometry.attributes.aAlpha.array;

describe('Market beauty pass 10: the square\'s people and rhythm', () => {
  it('has a day that starts open, stays on the afternoon at dusk and mid-morning when still', () => {
    expect(R.dayAt(0, {}).m).toBeCloseTo(R.DAY_START, 5);
    expect(R.dayAt(R.DAY_LEN, {}).day).toBe(1);
    expect(R.dayAt(100, { dusk: true }).m).toBe(0.8);
    expect(R.dayAt(100, { reduced: true }).m).toBe(0.35);
  });
  it('opens the stalls one by one, closes them in turn, and the first day has no morning shutters', () => {
    const a = {}; const b = {};
    for (let i = 0; i < R.SHOP_COUNT; i++) { expect(R.stallDay(i, R.DAY_START, 0, a).closed).toBe(0); expect(R.stallDay(i, 0.5, 0, a).closed).toBe(0); }
    expect(R.stallDay(0, 0.9, 0, a).closed).toBeGreaterThan(R.stallDay(R.SHOP_COUNT - 1, 0.9, 0, b).closed);
    expect(R.stallDay(R.SHOP_COUNT - 1, 0.999, 0, a).closed).toBeCloseTo(1, 2);
    expect(R.stallDay(0, 0.001, 1, a).closed).toBe(1); // the next morning begins closed
    expect(R.stallDay(0, R.rOpen(0) + 0.04, 1, a).closed).toBe(0);
    expect(R.stallDay(R.SHOP_COUNT - 1, R.rOpen(0) + 0.04, 1, a).closed).toBeGreaterThan(0); // the later ones are still shut
    // a porter carries the crate in (loaded) and goes; in the evening takes it back
    let loadedIn = false; let rest = false;
    for (let m = 0; m < 0.5; m += 0.002) { R.stallDay(3, m, 0, a); if (a.porter >= 0 && a.loaded) loadedIn = true; if (a.crate && a.porter < 0) rest = true; }
    expect(loadedIn && rest).toBe(true);
    expect(R.stallDay(3, 0.6, 0, a).crate).toBe(1);
    expect(R.stallDay(3, R.qStart(3) + R.PORTER_LEN + 0.001, 0, a).crate).toBe(0);
  });
  it('has the lunch lull and the afternoon rush', () => {
    const lull = R.crowdAt(0.5, {}); const rush = R.crowdAt(0.72, {}); const shut = R.crowdAt(0.97, {});
    expect(lull.lull).toBeGreaterThan(0.9);
    expect(rush.rush).toBeGreaterThan(0.9);
    expect(rush.crowd).toBeGreaterThan(lull.crowd);
    expect(shut.crowd).toBeLessThan(0.05);
  });
  it('maps the season to its goods', () => {
    expect(R.SEASON_CELL.spring).toBe(R.CELLS.bucket);
    expect(R.SEASON_CELL.summer).toBe(R.CELLS.iceCream);
    expect(R.SEASON_CELL.autumn).toBe(R.CELLS.pumpkin);
    expect(R.SEASON_CELL.winter).toBe(R.CELLS.wreath);
  });
  it('adds one Points and no mesh, and takes it away again', () => {
    const { scene, r } = make();
    expect(scene.children.length).toBe(1);
    expect(scene.children[0].isPoints).toBe(true);
    expect(scene.children[0].userData.noCast).toBe(true);
    expect(r.points.geometry.attributes.position.count).toBe(R.RHYTHM_COUNT);
    r.update(0.05, 10, cat(0, 12), null, {}, null, new THREE.Vector3(1, 1, 1), 1, 0);
    r.dispose(); r.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('draws nothing on the lite and bare rungs, and no scene means none', () => {
    expect(make({ tier: { rung: 3 } }).r).toBeNull();
    expect(make({ tier: { rung: 7 } }).r).toBeNull();
    expect(make({ tier: { shadows: false } }).r).toBeNull();
    expect(R.createRhythm(null, {}, {})).toBeNull();
  });
  it('is the same every time (no Math.random) and never grows', () => {
    const run = () => { const { r } = make(); for (let t = 0; t < 400; t += 0.5) r.update(0.5, t, cat(Math.sin(t) * 8, Math.cos(t) * 8), null, {}, null, null, 1.5, 0); return [...alphaOf(r)].map((v) => v.toFixed(3)).join(','); };
    const a = run();
    expect(run()).toBe(a);
    const { r } = make(); const n = r.points.geometry.attributes.position.array.length;
    for (let t = 0; t < 900; t += 0.1) r.update(0.1, t, cat(0, 5), null, {}, null, null, 0, t);
    expect(r.points.geometry.attributes.position.array.length).toBe(n);
  });
  it('under reduced motion shows the still picture: crates, goods and no walkers', () => {
    const { r } = make({ reducedMotion: true });
    r.update(0.05, 100, cat(0, 12), null, {}, null, null, 0, 0);
    const a = alphaOf(r);
    let shown = 0; for (let j = 0; j < a.length; j++) if (a[j] > 0) shown++;
    expect(shown).toBeGreaterThan(R.SHOP_COUNT * 2);
    r.update(0.05, 101, cat(0, 12), null, {}, null, null, 0, 0);
    expect([...alphaOf(r)]).toEqual([...a]);
  });
  it('waves with the left arm when she walks politely by, never when she runs, and puts the arm back', () => {
    const rotOf = () => ({ rotation: new THREE.Euler(0.04, 0, 0.1) });
    const mk = (id, x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = 0; return { x, z, yaw: 0, live: { person: { bones: { upperArmL: rotOf(), forearmL: rotOf(), handL: rotOf() } }, group: g, row: { st: { bubble: false, cooing: null, shooT: 0 } } } }; };
    const keepers = { flowers: mk('flowers', 12, 0) };
    const { r } = make({}, keepers);
    const arm = keepers.flowers.live.person.bones.upperArmL;
    // she runs by: no wave
    for (let t = 20; t < 24; t += 0.05) r.update(0.05, t, cat(12, 2.4), null, {}, null, null, 6, 0);
    expect(arm.rotation.z).toBeCloseTo(0.1, 5);
    // she walks by: the arm goes up, then comes back exactly
    let min = 1;
    for (let t = 24; t < 30; t += 0.05) { r.update(0.05, t, cat(12, 2.4), null, {}, null, null, 1.2, 0); min = Math.min(min, arm.rotation.z); }
    expect(min).toBeLessThan(-1);
    expect(arm.rotation.z).toBeCloseTo(0.1, 5);
    expect(keepers.flowers.live.person.bones.forearmL.rotation.x).toBeCloseTo(0.04, 5);
    // a stall that is cooing at her does not wave
    const k2 = { flowers: mk('flowers', 12, 0) }; k2.flowers.live.row.st.cooing = { who: 'me', t: 0 };
    const b = make({}, k2).r;
    for (let t = 20; t < 30; t += 0.05) b.update(0.05, t, cat(12, 2.4), null, {}, null, null, 1.2, 0);
    expect(k2.flowers.live.person.bones.upperArmL.rotation.z).toBeCloseTo(0.1, 5);
    r.dispose();
    expect(arm.rotation.z).toBeCloseTo(0.1, 5);
  });
  it('plays a few bars for her when she sits still by the fiddler, once in a while', () => {
    const { r } = make();
    let played = 0;
    const sound = { fiddle: () => { played++; }, crowd: () => {} };
    const at = cat(MUSICIAN.x + 2, MUSICIAN.z);
    for (let t = 0; t < 30; t += 0.1) r.update(0.1, t, at, null, {}, sound, null, 0, t < 1 ? 0 : 3);
    expect(played).toBe(1);
    // moving about (still 0) plays nothing
    const q = make().r; let p2 = 0;
    for (let t = 0; t < 30; t += 0.1) q.update(0.1, t, at, null, {}, { fiddle: () => { p2++; } }, null, 1, 0);
    expect(p2).toBe(0);
  });
  it('the pigeons step aside from her and come back', () => {
    const { r } = make();
    const home = r.state.pg.map((p) => [p.hx, p.hz]);
    const p0 = r.state.pg[0];
    for (let t = 0; t < 3; t += 0.05) r.update(0.05, t, cat(p0.x + 0.8, p0.z), null, {}, null, null, 0.5, 0);
    expect(Math.hypot(p0.x - home[0][0], p0.z - home[0][1])).toBeGreaterThan(0.5);
    for (let t = 3; t < 30; t += 0.05) r.update(0.05, t, cat(0, 20), null, {}, null, null, 0.5, 0);
    expect(Math.hypot(p0.x - home[0][0], p0.z - home[0][1])).toBeLessThan(0.05);
  });
  it('sets the crowd on the sound, optional-safe', () => {
    const { r } = make();
    const seen = [];
    r.update(0.05, 0, cat(0, 12), null, {}, { crowd: (k) => seen.push(k) }, null, 0, 0);
    r.update(0.05, 1, cat(0, 12), null, {}, {}, null, 0, 0);
    r.update(0.05, 2, cat(0, 12), null, {}, null, null, 0, 0);
    expect(seen.length).toBe(1);
  });
});
