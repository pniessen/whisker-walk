// The Great Wall, slice 2: the beacon relay is a pure function (design 2026-12-09 section 11, test 4) and the lamps' plan around it. Pure Node.
import { describe, it, expect } from 'vitest';
import { RELAY, RELAY_END, SKY_AFTER, relayAt } from '../src/world/greatwallrelay.js';
import * as L from '../src/world/greatwalllifeplan.js';
import * as P from '../src/world/greatwallplan.js';

const finite = (/** @type {unknown} */ v) => (Array.isArray(v) ? v.every(finite) : typeof v === 'number' ? Number.isFinite(v) : true);
const all = (/** @type {ReturnType<typeof relayAt>} */ r) => [r.flare, ...r.stretch, ...r.wall, ...r.far, r.warm];

describe('relayAt: finite for any input', () => {
  it('answers finite numbers in 0..1 for NaN, negative, huge, fractional and infinite k, and any lit count', () => {
    for (const k of [NaN, -1, -1e9, 0, 1e-9, 0.37, 7.5, 19.99, 20, 21, 1e9, 1e300, Infinity, -Infinity, undefined, null, '3']) {
      for (const lit of [NaN, -2, 0, 1, 2, 3, 4, 99, 1.7, undefined]) {
        const r = relayAt(/** @type {any} */ (k), /** @type {any} */ (lit));
        expect(finite(r), `k ${String(k)} lit ${String(lit)}`).toBe(true);
        for (const v of all(r)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
        expect(r.stretch).toHaveLength(RELAY.lampsPerStretch);
        expect(r.wall).toHaveLength(RELAY.columns);
        expect(r.far).toHaveLength(RELAY.farTowers);
      }
    }
  });
  it('a NaN or negative k (or no beacon lit) is "not started": nothing glows', () => {
    for (const r of [relayAt(NaN, 2), relayAt(-0.5, 3), relayAt(5, 0)]) {
      expect(r.active).toBe(false);
      expect(r.flare).toBe(0);
      expect([...r.stretch, ...r.wall, ...r.far].every((v) => v === 0)).toBe(true);
      expect(r.chime).toBe(false);
    }
  });
});

describe('relayAt: the show', () => {
  it('is the same answer for the same k (two cats from one start time see one relay)', () => {
    for (const k of [0, 0.8, 3.3, 8, 15.5]) expect(relayAt(k, 3)).toEqual(relayAt(k, 3));
  });
  it('never dims a lamp as k grows: every lamp, wall lamp, far tower and the warmth only rise', () => {
    for (const lit of [1, 2, 3]) {
      let prev = relayAt(0, lit);
      for (let k = 0.05; k <= RELAY_END + 1; k += 0.05) {
        const r = relayAt(k, lit);
        for (const key of /** @type {const} */ (['stretch', 'wall', 'far'])) r[key].forEach((v, i) => expect(v, `${key}[${i}] at ${k}`).toBeGreaterThanOrEqual(prev[key][i] - 1e-12));
        expect(r.warm).toBeGreaterThanOrEqual(prev.warm - 1e-12);
        prev = r;
      }
    }
  });
  it('lights the stretch\'s lamps one after another, 0.9 s apart (the Snowville gap), and every lamp is lit after the show', () => {
    const lit = (/** @type {number} */ k) => relayAt(k, 1).stretch.filter((v) => v >= 0.5).length;
    expect(lit(0.5)).toBe(0);
    for (let i = 0; i < RELAY.lampsPerStretch; i++) expect(lit(RELAY.lampFirst + i * RELAY.lampGap + 0.45)).toBe(i + 1);
    for (const n of [1, 2, 3]) {
      const end = relayAt(RELAY.secs + 0.5, n);
      expect(end.stretch.every((v) => v === 1)).toBe(true);
      expect(end.flare).toBeCloseTo(0.75, 6);
    }
  });
  it('the finale (only after the third beacon) lights the whole wall west to east, then the six far towers one by one, and rings the bell once', () => {
    for (const n of [1, 2]) { const r = relayAt(RELAY_END, n); expect([...r.wall, ...r.far].every((v) => v === 0)).toBe(true); expect(r.chime).toBe(false); }
    const r = relayAt(RELAY_END, 3);
    expect(r.wall.every((v) => v === 1)).toBe(true);
    expect(r.far.every((v) => v === 1)).toBe(true);
    expect(r.chime).toBe(true);
    expect(relayAt(RELAY.finaleAt - 0.01, 3).chime).toBe(false);
    expect(relayAt(RELAY.finaleAt, 3).chime).toBe(true);
    const firstLit = (/** @type {number[]} */ a, /** @type {number} */ k) => a.filter((v) => v >= 0.5).length;
    expect(firstLit(relayAt(RELAY.finaleAt + 1, 3).wall, 0)).toBeGreaterThan(0);
    expect(firstLit(relayAt(RELAY.finaleAt + 1, 3).wall, 0)).toBeLessThan(RELAY.columns);
    for (let i = 0; i < RELAY.farTowers; i++) expect(firstLit(relayAt(RELAY.farFirst + i * RELAY.farGap + 0.7, 3).far, 0)).toBe(i + 1);
    const w = relayAt(RELAY.finaleAt + 2, 3).wall;
    for (let i = 1; i < w.length; i++) expect(w[i]).toBeLessThanOrEqual(w[i - 1] + 1e-12); // the wave runs west to east: a lamp further east is never ahead
    expect(RELAY.farFirst + (RELAY.farTowers - 1) * RELAY.farGap + 1.2).toBeLessThanOrEqual(RELAY.secs);
  });
  it('the sky warms a step with each beacon and to full gold in the finale; reduced motion\'s end state holds it', () => {
    expect(SKY_AFTER).toEqual([0, 0.25, 0.5, 0.75]);
    for (const n of [1, 2, 3]) expect(relayAt(RELAY_END, n).warm).toBeCloseTo(n === 3 ? 1 : SKY_AFTER[n], 6);
    expect(relayAt(0, 2).warm).toBeCloseTo(SKY_AFTER[1], 6);
    expect(relayAt(NaN, 3).warm).toBeCloseTo(SKY_AFTER[2], 6);
  });
});

describe('the lamps\' plan', () => {
  it('has a column in the middle of each of the wall\'s 26 modules, each tower on a column, and the stretches cover the columns from Tower 1 east', () => {
    expect(L.LAMP_XS).toHaveLength(RELAY.columns);
    for (const cx of P.TOWER_XS) expect(L.LAMP_XS).toContain(cx);
    const seen = new Set();
    L.LAMP_XS.forEach((_, col) => {
      const s = L.stretchOf(col);
      if (col < L.LAMP_XS.indexOf(P.TOWER_XS[0])) return expect(s).toBeNull();
      const st = /** @type {{ stretch: number, slot: number }} */ (s);
      expect(st.slot).toBeGreaterThanOrEqual(0);
      expect(st.slot).toBeLessThan(RELAY.lampsPerStretch);
      seen.add(`${st.stretch}.${st.slot}`);
    });
    expect(seen.size).toBe(L.LAMP_XS.length - L.LAMP_XS.indexOf(P.TOWER_XS[0]));
  });
  it('every lamp sits on a parapet top at its own height, none in a stair\'s gap on the south side, and the north lamps come first (the lite rung draws only them)', () => {
    const lamps = L.lamps();
    const north = lamps.filter((l) => l.side === 0);
    expect(north).toHaveLength(RELAY.columns);
    expect(lamps.slice(0, north.length).every((l) => l.side === 0)).toBe(true);
    for (const l of lamps) {
      expect(l.y).toBeGreaterThan(P.deckY(l.x) + P.DECK.parapetH);
      expect(l.z).toBe(P.PARAPET_Z[l.side]);
    }
    for (const l of lamps.filter((v) => v.side === 1)) for (const g of [P.GATE.x, ...P.TOWER_XS]) expect(Math.abs(l.x - g)).toBeGreaterThanOrEqual(2.1);
  });
  it('the gust is 0..1 and finite for any t, and the wind rings the chimes on rising gusts (never on a flat day)', () => {
    let rises = 0, prev = L.gustAt(0);
    for (let t = 0; t < 600; t += 0.1) { const g = L.gustAt(t); expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); if (prev < L.GUST_RING && g >= L.GUST_RING) rises++; prev = g; }
    expect(rises).toBeGreaterThan(0);
    expect(Number.isFinite(L.gustAt(NaN))).toBe(true);
  });
});
