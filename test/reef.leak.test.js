// The Reef must give back what a visit takes: five visits (start a walk, end it) leave no more listeners, DOM nodes, undisposed geometries or textures
// than the second did. (Night soak 12-23: a visit left 5 to 11 listeners, 57 DOM nodes, 1.1 geometries and 1.4 textures behind.)
import { describe, it, expect, beforeAll } from 'vitest';
import { Object3D, Texture, BufferGeometry } from 'three';
import { setReef } from '../src/reefflag.js';
import { setTele } from '../src/teleflag.js';
import { areas, makeWalk, installDocument, makeFrameRunner, fuzz, rngFor, ACTIONS } from './helpers/crashhunt.js';

beforeAll(async () => { setReef(true); setTele(false); await areas.ensureAll(['reef']); }, 60000);

let ids = 0;
// A document that counts: every listener added and not removed, every node appended and not taken out again.
function trackingDoc() {
  const listeners = new Set(); const nodes = new Set(); const doc = globalThis.document;
  const key = (t, type, fn) => `${t.__id ??= ++ids}:${type}:${fn.__id ??= ++ids}`;
  const wire = (t) => {
    t.addEventListener = (type, fn) => { if (fn) listeners.add(key(t, type, fn)); };
    t.removeEventListener = (type, fn) => { if (fn) listeners.delete(key(t, type, fn)); };
    return t;
  };
  const add = (c) => { if (c && typeof c === 'object') nodes.add(c); return c; };
  // a canvas with a 2d context that draws nothing, so the Reef's painted textures (Marlo's bubble, the halos, the voice sheet) are built as in a browser
  const ctx2d = new Proxy(function () {}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'canvas' ? null : ctx2d), apply: () => ctx2d, set: () => true });
  const make = (orig) => (tag) => {
    const e = wire(orig(tag));
    if (tag === 'canvas') e.getContext = () => ctx2d;
    e.remove = () => { nodes.delete(e); };
    e.append = (...cs) => cs.forEach(add); e.appendChild = add; e.insertBefore = add; e.prepend = (...cs) => cs.forEach(add);
    e.removeChild = (c) => { nodes.delete(c); return c; };
    return e;
  };
  doc.createElement = make(doc.createElement);
  wire(doc); wire(globalThis.window ??= {});
  doc.body.append = (...cs) => cs.forEach(add); doc.body.appendChild = add;
  return { listeners, nodes };
}

function visit(rec) {
  const w = makeWalk({ areaId: 'reef', who: { breed: 'tabby' }, seed: 7, state: (st) => { st.reef = { step: 3, shells: 5, album: 0, lab: 0, wreck: 0 }; st.skills = st.skills ?? {}; } });
  const geoms = new Set(); const texs = new Set(); const freed = new Set(); const roots = new Set();
  // everything that is ever in the scene, even if it is taken out again mid-visit: its geometry and its textures (the shared surface tiles excepted)
  const grab = (root) => root.traverse((o) => {
    const found = [];
    if (o.geometry) found.push([geoms, o.geometry]);
    for (const m of [].concat(o.material ?? [])) for (const v of Object.values(m)) if (v?.isTexture && !/^surface:/.test(v.name)) found.push([texs, v]);
    for (const [set, x] of found) if (!set.has(x)) { set.add(x); x.addEventListener('dispose', () => freed.add(x)); }
  });
  // every texture and geometry CREATED in the visit, in the scene or not (three sets `isTexture` / `isBufferGeometry` in the constructor)
  const hook = (proto, flag, set) => Object.defineProperty(proto, flag, { configurable: true, get: () => true, set() { if (!set.has(this)) { set.add(this); this.addEventListener?.('dispose', () => freed.add(this)); } } });
  const unhook = [[Texture.prototype, 'isTexture'], [BufferGeometry.prototype, 'isBufferGeometry']];
  hook(Texture.prototype, 'isTexture', texs); hook(BufferGeometry.prototype, 'isBufferGeometry', geoms);
  const realAdd = Object3D.prototype.add;
  Object3D.prototype.add = function add(...cs) { cs.forEach((c) => { roots.add(c); grab(c); }); return realAdd.apply(this, cs); };
  grab(w.session.scene);
  // a short, seeded play: swim, interact, teleport to the places that build things (Marlo, the hatch, the racks)
  const rnd = rngFor(99);
  const spots = [...(w.session.areaData.pois ?? []), ...(w.session.areaData.scenics ?? [])];
  fuzz(w, makeFrameRunner(w, rnd), rnd, { steps: 240, spots, cap: true, actions: [...ACTIONS, 'kickOn', 'kickOff', 'interact', 'interact', 'teleSpot', 'teleSpot', 'pounce'] });
  roots.forEach(grab); grab(w.session.scene);
  Object3D.prototype.add = realAdd;
  for (const [proto, flag] of unhook) delete proto[flag];
  w.w.endWalk();
  // the distinct objects still undisposed after any visit (an app-lifetime cache reused by every visit counts once; a fresh one per visit is growth)
  for (const g of geoms) if (!freed.has(g)) rec.kept.geoms.add(g);
  for (const t of texs) if (!freed.has(t) && !/^surface:/.test(t.name)) rec.kept.texs.add(t);
  rec.push({ listeners: rec.t.listeners.size, nodes: rec.t.nodes.size, geoms: rec.kept.geoms.size, texs: rec.kept.texs.size });
}

describe('the Reef gives back what a visit takes', () => {
  it('five visits: no growth in listeners, DOM nodes, undisposed geometries or textures after the second', () => {
    installDocument();
    const rec = []; rec.t = trackingDoc(); rec.kept = { geoms: new Set(), texs: new Set() };
    for (let i = 0; i < 5; i++) visit(rec);
    for (const k of ['listeners', 'nodes', 'geoms', 'texs']) expect(rec[4][k], k).toBeLessThanOrEqual(rec[1][k]);
  }, 120000);
});
