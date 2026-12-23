// The walkable world map by keyboard (src/worldwalk/): every road can be taken with the arrow keys, two keys pressed
// together count as a diagonal, and a second key that comes a little late turns her back onto the road it means.
// Driven through the map's own input (input.js) and the real walker, on the real road graph.
import { describe, it, expect, vi } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { stepEdge, atNode, onEdge } from '../src/worldwalk/graph.js';
import { createWalker } from '../src/worldwalk/walker.js';
import { createMapInput } from '../src/worldwalk/input.js';
import { addTunnelEdges } from '../src/worldwalk/tunnels.js';
import { TUNNEL_PAIRS } from '../src/tunnelpairs.js';

const ids = Object.keys(CATALOG.areas);
const save = (areas = ids, extra = {}) => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas }, equipped: { cat: 'tabby' }, ...extra,
});

/** The eight pushes the arrow keys can make, as keys and as a screen direction. */
const PUSHES = {
  U: ['ArrowUp'], D: ['ArrowDown'], L: ['ArrowLeft'], R: ['ArrowRight'],
  UL: ['ArrowUp', 'ArrowLeft'], UR: ['ArrowUp', 'ArrowRight'], DL: ['ArrowDown', 'ArrowLeft'], DR: ['ArrowDown', 'ArrowRight'],
};
const DIR = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0], UL: [-1, -1], UR: [1, -1], DL: [-1, 1], DR: [1, 1] };
const FRAME = 1 / 60;

/** The map's own input over a real walker, with a made-up page; the camera is the default one (screen up is north). */
function hands({ model = walkMapModel(save(), CATALOG), at = 'neighborhood', turned = false, card = false } = {}) {
  /** @type {Record<string, (e: unknown) => void>} */
  const on = {};
  const node = { addEventListener() {}, removeEventListener() {} };
  const doc = { ...node, addEventListener: (type, fn) => { on[type] = fn; } };
  const arrived = [];
  const walker = createWalker({ model: { ...model, start: at }, onArrive: (n) => arrived.push(n) });
  const scene = { steer: (dx, dz) => (turned ? [-dz, dx] : [dx, dz]), cam: { pan: { x: 0, z: 0 } } };
  const input = createMapInput(/** @type {any} */ ({
    root: node, view: node, doc, getScene: () => scene, getModel: () => model, walker, attached: () => true,
    listOpen: () => false, cardOpen: () => card, closeCard() {}, forget() {}, go() {}, visit() {}, intents() {}, redraw() {},
  }));
  const key = (type) => (k) => on[type]({ key: k, preventDefault() {} });
  const wait = (secs) => { for (let t = 0; t < secs - 1e-9; t += FRAME) input.frame(FRAME); };
  return { walker, input, arrived, down: key('keydown'), up: key('keyup'), wait };
}

/** The place at the far end of the road she is on, seen from `from`. */
function roadTo(model, walker, from) {
  if (walker.pos.node) return walker.pos.node;
  const e = model.graph.edges[walker.pos.edge];
  return e.a === from ? e.b : e.a;
}

describe('two arrow keys from Peopleville', () => {
  const m = walkMapModel(save(), CATALOG);
  const cases = [
    ['ArrowDown', 'ArrowLeft', 'house'], ['ArrowLeft', 'ArrowDown', 'house'],
    ['ArrowUp', 'ArrowLeft', 'roofs'], ['ArrowLeft', 'ArrowUp', 'roofs'],
    ['ArrowDown', 'ArrowRight', 'market'], ['ArrowRight', 'ArrowDown', 'market'],
    ['ArrowRight', 'ArrowUp', 'gorge'],
  ];
  // 0.06 s: pressed "together". 0.14 s: the second key is late, and she has already set off.
  for (const gap of [0, 0.06, 0.14]) {
    it(`takes the diagonal road when the second key comes ${gap * 1000} ms after the first`, () => {
      for (const [first, second, place] of cases) {
        const h = hands({ model: m });
        h.down(first); h.wait(gap); h.down(second); h.wait(3);
        expect(h.arrived, `${first} then ${second}`).toEqual([place]);
      }
    });
  }
  it('walks smoothly back to the place when she has to change roads: no jump', () => {
    const h = hands({ model: m });
    h.down('ArrowDown'); h.wait(0.2);
    let last = [h.walker.x, h.walker.z];
    h.down('ArrowLeft');
    for (let i = 0; i < 120; i++) {
      h.input.frame(FRAME);
      expect(Math.hypot(h.walker.x - last[0], h.walker.z - last[1])).toBeLessThan(1);
      last = [h.walker.x, h.walker.z];
    }
    expect(h.arrived).toEqual(['house']);
  });
  it('keeps the road when a diagonal is let go one key at a time', () => {
    const h = hands({ model: m });
    h.down('ArrowDown'); h.down('ArrowLeft'); h.wait(0.2);
    h.up('ArrowLeft'); h.wait(0.05); h.up('ArrowDown'); h.wait(0.1);
    expect(roadTo(m, h.walker, 'neighborhood')).toBe('house');
  });
  it('does not turn back once she is well along the road', () => {
    const h = hands({ model: m });
    h.down('ArrowDown'); h.wait(0.45);
    h.down('ArrowLeft'); h.wait(0.1);
    expect(roadTo(m, h.walker, 'neighborhood')).toBe('docks');
  });
  it('a quick tap still nudges her, and a tap of two keys is a diagonal', () => {
    const one = hands({ model: m });
    one.down('ArrowDown'); one.wait(0.05); one.up('ArrowDown'); one.wait(0.1);
    expect(roadTo(m, one.walker, 'neighborhood')).toBe('docks');
    expect(one.walker.pos.node).toBeNull();
    const two = hands({ model: m });
    two.down('ArrowDown'); two.down('ArrowLeft'); two.wait(0.05); two.up('ArrowDown'); two.up('ArrowLeft'); two.wait(0.1);
    expect(roadTo(m, two.walker, 'neighborhood')).toBe('house');
  });
  it('works the same on a board turned for a tall screen', () => {
    const h = hands({ model: m, turned: true }); // (screen down-right is the map's down-left)
    h.down('ArrowDown'); h.wait(0.06); h.down('ArrowRight'); h.wait(3);
    expect(h.arrived).toEqual(['house']);
  });
});

describe('every road by keyboard', () => {
  const dug = walkMapModel(save(), CATALOG);
  addTunnelEdges(dug.graph, dug.stops, TUNNEL_PAIRS);
  const saves = {
    'everything open': walkMapModel(save(), CATALOG),
    'every tunnel found': dug,
    'a new save': walkMapModel(save(['neighborhood'], { points: 0, walks: { neighborhood: 0 } }), CATALOG),
    'half way': walkMapModel(save(['neighborhood', 'park', 'docks'], { points: 120, walks: { neighborhood: 6, park: 3, docks: 1 } }), CATALOG),
  };
  for (const [name, m] of Object.entries(saves)) {
    it(`from every place, every open road is chosen by one of the eight arrow pushes (${name})`, () => {
      for (const id of m.graph.nodes.keys()) {
        const chosen = new Set(Object.values(DIR).map(([x, z]) => stepEdge(m.graph, id, x, z)?.edge.id));
        const missed = m.graph.adj.get(id).filter((e) => e.open && !chosen.has(e.id)).map((e) => `${e.a} - ${e.b}`);
        expect(missed, `from ${id}`).toEqual([]);
      }
    });
    it(`and holding those keys really takes her there (${name})`, () => {
      for (const id of m.graph.nodes.keys()) {
        for (const e of m.graph.adj.get(id).filter((x) => x.open)) {
          const push = Object.keys(PUSHES).find((k) => stepEdge(m.graph, id, ...DIR[k])?.edge === e);
          const h = hands({ model: m, at: id });
          h.walker.setModel({ ...m, start: id });
          for (const k of PUSHES[push]) h.down(k);
          h.wait(5); // (held all the way, round any bend)
          expect(h.arrived, `${push} from ${id}`).toEqual([e.a === id ? e.b : e.a]);
        }
      }
    });
  }
});

describe('a single arrow that matches no road well', () => {
  const m = walkMapModel(save(), CATALOG);
  it('takes the nearest road that way, but never one that is not that way at all', () => {
    const only = m.graph.adj.get('roofs'); // one road, to the south east
    expect(only.length).toBe(1);
    expect(stepEdge(m.graph, 'roofs', 1, 0)?.to).toBe('neighborhood');
    expect(stepEdge(m.graph, 'roofs', 0, -1)).toBeNull();
    expect(stepEdge(m.graph, 'roofs', -1, 0)).toBeNull();
  });
  it('still gives each arrow of the town its own straight road', () => {
    const to = (k) => stepEdge(m.graph, 'neighborhood', ...DIR[k])?.to;
    expect(['U', 'D', 'L', 'R'].map(to)).toEqual(['gorge', 'docks', 'woods', 'park']);
    expect(['UL', 'UR', 'DL', 'DR'].map(to)).toEqual(['roofs', 'gorge', 'house', 'market']);
    expect(onEdge(m.graph, 0, 0)).toEqual(atNode(m.graph, m.graph.edges[0].a));
  });
});

describe('the pad\'s stick with a card up', () => {
  const push = (/** @type {number} */ x, /** @type {boolean} */ card) => {
    vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, mapping: 'standard', axes: [x, 0, 0, 0], buttons: [] }] });
    try { const h = hands({ card }); h.wait(0.3); return h.walker.pos.node; } finally { vi.unstubAllGlobals(); }
  };
  it('a small push (a thumb letting go) does not walk her off; a firm one does', () => {
    expect(push(0.4, true)).toBe('neighborhood');
    expect(push(1, true)).toBe(null);
    expect(push(0.4, false)).toBe(null); // (with no card up a gentle push walks her, as ever)
  });
});

describe('the map stays in its frame', () => {
  it('goes straight back if anything scrolls the frame (a focused name past its edge once dragged the whole map away)', () => {
    /** @type {Record<string, (e?: unknown) => void>} */
    const on = {};
    const view = { scrollTop: 480, scrollLeft: 40, addEventListener: (/** @type {string} */ type, /** @type {(e?: unknown) => void} */ fn) => { on[type] = fn; }, removeEventListener() {} };
    const node = { addEventListener() {}, removeEventListener() {} };
    createMapInput(/** @type {any} */ ({ root: node, view, doc: node, getScene: () => null, attached: () => true }));
    on.scroll();
    expect([view.scrollTop, view.scrollLeft]).toEqual([0, 0]);
  });
});
