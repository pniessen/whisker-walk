// What the Market story shows: differences big enough to judge from the ground on a phone, and the keyhole picture.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { itemMesh, wantMesh, KEY_ENDS } from '../src/placestory/market/props.js';
import { createKeyView, endShape, PAW } from '../src/placestory/market/view.js';
import { ITEMS, KEY_IDS } from '../src/placestory/market/rules.js';
import { buildCat } from '../src/cat/model.js';

const size = (m) => new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());

describe('big differences', () => {
  it('every item is drawn, with colours', () => {
    for (const id of ITEMS) expect(itemMesh(id).geometry.attributes.color.count, id).toBeGreaterThan(0);
  });
  it('short and long, thick and thin are at least three times apart', () => {
    expect(size(itemMesh('string')).x).toBeGreaterThanOrEqual(3 * size(itemMesh('ribbon')).x);
    expect(size(itemMesh('broom')).x).toBeGreaterThanOrEqual(3 * size(itemMesh('brush')).x);
    expect(size(itemMesh('wedge')).y).toBeGreaterThanOrEqual(3 * size(itemMesh('slat')).y);
    const above = (m) => new THREE.Box3().setFromObject(m).max.y; // over the shelf's top
    expect(above(wantMesh('plants', true))).toBeGreaterThanOrEqual(3 * above(wantMesh('flowers', true)));
  });
  it('one key has the hole’s shape and size, one its shape at twice the size, one its size in another shape', () => {
    expect(KEY_ENDS.keyright).toEqual({ end: 'square', big: 1 });
    expect(KEY_ENDS.keybig).toEqual({ end: 'square', big: 2 });
    expect(KEY_ENDS.keyother).toEqual({ end: 'triangle', big: 1 });
  });
});

// enough of a document for the picture
function doc() {
  const make = (tag) => {
    const n = {
      tag, attrs: {}, children: [], style: {}, parent: null, listeners: {},
      setAttribute(k, v) { n.attrs[k] = v; }, appendChild(c) { c.parent = n; n.children.push(c); return c; },
      addEventListener(k, f) { n.listeners[k] = f; }, remove() { if (n.parent) n.parent.children.splice(n.parent.children.indexOf(n), 1); n.parent = null; },
    };
    return n;
  };
  const hud = make('hud');
  return { hud, createElement: make, createElementNS: (_ns, tag) => make(tag), getElementById: (id) => (id === 'hud' ? hud : null), body: make('body') };
}
const all = (n, f, out = []) => { if (f(n)) out.push(n); n.children.forEach((c) => all(c, f, out)); return out; };

describe('the picture of the keyhole', () => {
  it('shows the hole and each key the same way, each with a paw print for size, and no words', () => {
    const d = doc();
    const view = createKeyView(d);
    view.show(true, 'keybig');
    expect(view.open).toBe(true);
    const el = d.hud.children[0];
    expect(all(el, (n) => n.attrs.class === 'paw')).toHaveLength(4);
    const [hole] = all(el, (n) => n.attrs.class === 'hole');
    expect(hole.attrs.d).toBe(endShape('square', PAW, 180, 66));
    const ends = all(el, (n) => n.attrs.class === 'end');
    expect(ends).toHaveLength(3);
    KEY_IDS.forEach((id, i) => expect(ends[i].attrs.d).toBe(endShape(KEY_ENDS[id].end, PAW * KEY_ENDS[id].big, 120 * i + 60, 242)));
    expect(all(el, (n) => n.attrs.class === 'held')).toHaveLength(1);
    expect(all(el, (n) => typeof n.textContent === 'string' || n.tag === 'text')).toHaveLength(0);
    expect(el.style.cssText).toContain('width:min(92vw,360px,58vh)');
    el.listeners.click();
    expect(view.open).toBe(false);
    expect(d.hud.children).toHaveLength(0);
  });
  it('before the keys are out it shows the keyhole alone, and works with no page at all', () => {
    const d = doc();
    createKeyView(d).show(false);
    expect(all(d.hud, (n) => n.attrs.class === 'end')).toHaveLength(0);
    expect(all(d.hud, (n) => n.attrs.class === 'paw')).toHaveLength(1);
    const bare = createKeyView(null);
    bare.show(true);
    expect(bare.open).toBe(true);
    bare.close();
    expect(bare.open).toBe(false);
  });
});

describe('the brass-button collar', () => {
  it('can be worn', () => {
    const cat = buildCat('tabby', { collar: 'brassbuttoncollar' });
    const plain = buildCat('tabby', {});
    const count = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n++; }); return n; };
    expect(count(cat)).toBeGreaterThan(count(plain));
  });
});
