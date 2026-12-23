// The bigger shop's twenty den pieces (src/shophook.js SHOP_DEN, the art src/world/denshopart.js): the ladder, the switch,
// that every piece is a small, grounded model, and that the ten toys answer E (a prompt beside one, a press starts it, it moves).
import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import * as THREE from 'three';
import { SHOP_DEN, setNewshopForced } from '../src/shophook.js';
import { installShopKit } from '../src/cat/shopkit.js';
import { DEN_ITEMS, denForSale } from '../src/den.js';
import { SHOP_DEN_LOOKS, SHOP_DEN_BUILDERS, SHOP_DEN_TOYS, withShopToys, nearestShopToy } from '../src/world/denshopart.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

const IDS = Object.keys(SHOP_DEN);
beforeAll(() => { installShopKit(); });
afterEach(() => { setNewshopForced(null); });

describe('the shop den: twenty pieces on the ladder', () => {
  it('four collections of five, priced 60, 120, 250, 500 and one grand piece of 1,000-2,000', () => {
    expect(IDS).toHaveLength(20);
    const shops = [...new Set(IDS.map((id) => SHOP_DEN[id].shop))];
    expect(shops).toHaveLength(4);
    for (const s of shops) {
      const prices = IDS.filter((id) => SHOP_DEN[id].shop === s).map((id) => SHOP_DEN[id].price);
      expect(prices.slice(0, 4)).toEqual([60, 120, 250, 500]);
      expect(prices[4]).toBeGreaterThanOrEqual(1000);
      expect(prices[4]).toBeLessThanOrEqual(2000);
    }
  });
  it('every one is a den item with a short plain name, and none of the off words', () => {
    for (const id of IDS) {
      expect(DEN_ITEMS[id]?.shop).toBe(SHOP_DEN[id].shop);
      const name = SHOP_DEN[id].name;
      expect(name).not.toBe(id);
      expect(name.length).toBeLessThanOrEqual(18);
      expect(name.split(' ').length).toBeLessThanOrEqual(4);
    }
    for (const id of IDS) { expect(bannedIn(SHOP_DEN[id].name)).toBe(null); expect(withOffWords(() => SHOP_DEN[id].name)).toBe(SHOP_DEN[id].name); }
  });
  it('for sale only with ?newshop=1 on', () => {
    setNewshopForced(false);
    for (const id of IDS) expect(denForSale(id, [])).toBe(false);
    setNewshopForced(true);
    for (const id of IDS) expect(denForSale(id, [])).toBe(true);
  });
});

describe('the shop den: the models', () => {
  it('every id has a look and a builder, and nothing else', () => {
    expect(Object.keys(SHOP_DEN_LOOKS).sort()).toEqual([...IDS].sort());
    expect(Object.keys(SHOP_DEN_BUILDERS).sort()).toEqual([...IDS].sort());
  });
  it.each(IDS)('%s stands at its spot, on the floor, under 1.35 m, inside a small footprint', (id) => {
    const built = SHOP_DEN_BUILDERS[id]({ id: 'center', x: 2, z: -1 });
    expect(built.mesh.position.x).toBe(2);
    expect(built.collider).toEqual({ x: 2, z: -1, r: SHOP_DEN_LOOKS[id].r });
    built.mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(built.mesh);
    expect(box.min.y).toBeGreaterThan(-0.02);
    expect(box.max.y).toBeLessThan(1.35);
    expect(Math.max(box.max.x - 2, 2 - box.min.x, box.max.z + 1, -1 - box.min.z)).toBeLessThan(0.85);
    let meshes = 0;
    built.mesh.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) meshes++; });
    expect(meshes).toBeGreaterThanOrEqual(6); // a proper little model, not a block
    expect(meshes).toBeLessThanOrEqual(60);
  });
  it('the window seat is a perch; the toys are never merged (they move)', () => {
    expect(SHOP_DEN_BUILDERS.harbourseat({ id: 'window', x: 0, z: -6.5 }).perch).toMatchObject({ y: 0.48, kind: 'furniture' });
    for (const id of IDS) {
      const m = SHOP_DEN_BUILDERS[id]({ id: 'center', x: 0, z: 0 }).mesh;
      expect(!!m.userData.noMerge).toBe(!!SHOP_DEN_LOOKS[id].toy);
    }
  });
  it('at least five toys, including the music box, the globe, the fish lamp, the train and the window seat', () => {
    expect(SHOP_DEN_TOYS.length).toBeGreaterThanOrEqual(5);
    for (const id of ['tunebox', 'cometglobe', 'harbourlamp', 'playtrain', 'harbourseat']) expect(SHOP_DEN_TOYS).toContain(id);
  });
});

describe('the shop den: E on a toy', () => {
  const room = (/** @type {string} */ id) => {
    const scene = new THREE.Scene();
    const built = SHOP_DEN_BUILDERS[id]({ id: 'center', x: 0, z: 0 });
    scene.add(built.mesh);
    const calls = /** @type {string[]} */ ([]);
    const audio = { findChime: () => calls.push('chime'), peep: () => calls.push('peep'), landThump: () => calls.push('thump') };
    const base = { update: () => {}, promptAt: () => null, interact: () => 'base' };
    return { scene, mesh: built.mesh, calls, life: withShopToys(base, scene, { audio, reducedMotion: false }) };
  };
  const pose = (/** @type {THREE.Object3D} */ m) => { const out = /** @type {number[]} */ ([]); m.traverse((o) => out.push(o.rotation.x, o.rotation.y, o.rotation.z, o.position.y, +o.visible)); return out.join(','); };
  const matGlow = (/** @type {THREE.Object3D} */ m) => { let g = 0; m.traverse((o) => { const mat = /** @type {any} */ (o).material; if (mat?.emissiveIntensity) g += mat.emissiveIntensity; }); return g; };

  it.each(SHOP_DEN_TOYS)('%s: a prompt beside it, none far off; E starts it and it moves', (id) => {
    const { mesh, life, calls } = room(id);
    expect(life.promptAt({ x: 5, z: 5 })).toBeNull();
    const line = life.promptAt({ x: 0, z: SHOP_DEN_LOOKS[id].r + 0.4 });
    expect(line).toMatch(/^E — [A-Z]/);
    const before = pose(mesh) + matGlow(mesh);
    expect(life.interact()).toBeNull();
    expect(calls.length).toBeGreaterThan(0);
    for (let i = 0; i < 20; i++) life.update(1 / 30, i / 30, { x: 0, z: 1 });
    expect(pose(mesh) + matGlow(mesh)).not.toBe(before);
  });
  it('away from a toy, E falls through to the den itself', () => {
    const { life } = room('playtrain');
    life.promptAt({ x: 5, z: 5 });
    expect(life.interact()).toBe('base');
  });
  it('the fish lamp and the window seat switch: the second press offers the other line', () => {
    for (const id of ['harbourlamp', 'harbourseat']) {
      const { life } = room(id);
      const at = { x: 0, z: SHOP_DEN_LOOKS[id].r + 0.4 };
      const first = life.promptAt(at);
      life.interact();
      expect(life.promptAt(at)).not.toBe(first);
    }
  });
  it('a piece that is not a toy offers nothing, and an empty room is fine', () => {
    const { scene, life } = room('playblocks');
    expect(life.promptAt({ x: 0, z: 0.5 })).toBeNull();
    expect(nearestShopToy(new THREE.Scene(), { x: 0, z: 0 })).toBeNull();
    expect(nearestShopToy(scene, null)).toBeNull();
  });
  it('with reduced motion the toys still answer, more gently', () => {
    const scene = new THREE.Scene();
    const m = SHOP_DEN_BUILDERS.cometglobe({ id: 'center', x: 0, z: 0 }).mesh;
    scene.add(m);
    const life = withShopToys({ update: () => {} }, scene, { reducedMotion: true });
    life.promptAt({ x: 0, z: 0.6 });
    life.interact();
    for (let i = 0; i < 10; i++) life.update(1 / 30, i / 30, null);
    const globe = m.getObjectByName('globe');
    expect(globe?.rotation.y).toBeGreaterThan(0);
    expect(globe?.rotation.y).toBeLessThan(10 / 30 * 7);
  });
});
