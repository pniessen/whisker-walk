// "Where Does the Supper Go?" (src/placestory/docks/), the pure half: the grey cat's way and its looks back, the sit with the old
// cat, the drifting things against the punt's glide, the punt's ways, and where the story's things stand on the built Docks.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import * as L from '../src/placestory/docks/layout.js';
import * as R from '../src/placestory/docks/rules.js';

stubCanvasDocument();
const { build } = await import('../src/world/docks.js');
const { BOATS } = await import('../src/world/docksdressing.js');

const DT = 1 / 30;
const FAR = { x: -30, z: 30 };
const run = (f, her, s, o = {}) => { let seen = false; for (let t = 0; t < s; t += DT) seen = R.stepFollow(f, DT, typeof her === 'function' ? her(f) : her, o) === 'seen' || seen; return seen; };
// the hiding place behind a cover, as seen from the corner
const behind = (cover, corner) => { const dx = cover.x - corner.x, dz = cover.z - corner.z, d = Math.hypot(dx, dz); return { x: cover.x + (dx / d) * 0.9, z: cover.z + (dz / d) * 0.9 }; };
const corners = L.PATH.map((p, i) => ({ ...p, i })).filter((p) => p.look !== undefined);

describe('the grey cat', () => {
  it('has three corners to look back at, each with a cover to hide behind', () => {
    expect(corners.map((c) => c.look)).toEqual([0, 1, 2]);
    for (const c of corners) expect(R.hidden(behind(L.COVERS[c.look], c), c), `corner ${c.look}`).toBe(true);
    expect(R.hidden({ x: corners[0].x + 5, z: corners[0].z }, corners[0])).toBe(false);
  });

  it('waits at the plate until she comes near, then takes a piece and goes', () => {
    const f = R.newFollow(0);
    run(f, FAR, 5);
    expect(f.mode).toBe('plate');
    run(f, { x: L.PLATE.x + 4, z: L.PLATE.z }, 0.1);
    expect(f.mode).toBe('take');
    run(f, FAR, 2);
    expect(f.mode).toBe('walk');
  });

  it('a hidden follower gets all the way to the rowboat', () => {
    const f = R.newFollow(0);
    run(f, L.PLATE, 0.1);
    // she keeps behind the cover of the next corner
    const seen = run(f, (g) => { const c = corners[Math.min(g.passed, 2)]; return behind(L.COVERS[c.look], c); }, 80);
    expect(f.mode).toBe('there');
    expect(seen).toBe(false);
    expect(f.passed).toBe(3);
  });

  it('seen at a corner it sits washing there, and goes on once she is hidden nearby; nothing is lost', () => {
    const f = R.newFollow(0);
    run(f, L.PLATE, 0.1);
    const inOpen = { x: corners[0].x + 3, z: corners[0].z + 3 };
    for (let t = 0; t < 40 && f.mode !== 'wash'; t += DT) R.stepFollow(f, DT, inOpen);
    expect(f.mode).toBe('wash');
    expect({ x: f.x, z: f.z }).toEqual({ x: corners[0].x, z: corners[0].z });
    run(f, inOpen, 20);
    expect(f.mode).toBe('wash');
    run(f, behind(L.COVERS[0], corners[0]), 2);
    expect(f.mode).toBe('walk');
    expect(f.passed).toBe(1);
  });

  it('left far behind it is not followed round the corner: it washes there', () => {
    const f = R.newFollow(0);
    run(f, L.PLATE, 0.1);
    run(f, FAR, 40);
    expect(f.mode).toBe('wash');
    expect(f.passed).toBe(0);
  });

  it('the ear flicks before every look, longer for a stealthy cat and after being seen', () => {
    expect(R.warnFor(1, 0)).toBeGreaterThan(0.8);
    expect(R.warnFor(5, 0)).toBeGreaterThan(R.warnFor(1, 0));
    expect(R.warnFor(1, 2)).toBeGreaterThan(R.warnFor(1, 0));
    expect(R.warnFor(1, 9)).toBe(R.warnFor(1, 2));
    const f = R.newFollow(0);
    run(f, L.PLATE, 0.1);
    const modes = [];
    for (let t = 0; t < 40 && f.passed === 0 && f.mode !== 'wash'; t += DT) { R.stepFollow(f, DT, behind(L.COVERS[0], corners[0])); if (modes.at(-1) !== f.mode) modes.push(f.mode); }
    expect(modes).toEqual(['take', 'walk', 'flick', 'look', 'walk']);
  });

  it('picked up again it starts at the last corner passed', () => {
    const f = R.newFollow(2);
    expect({ x: f.x, z: f.z, mode: f.mode, passed: f.passed }).toEqual({ x: corners[1].x, z: corners[1].z, mode: 'wash', passed: 2 });
    expect(R.newFollow(99).passed).toBe(3);
    expect(R.newFollow(3)).toMatchObject({ x: corners[2].x, z: corners[2].z, passed: 3 }); // nothing lost after the last look
    // the crate to hide behind: the one by the corner it waits at
    expect(R.coverFor(R.newFollow(0))).toBe(0);
    expect(R.coverFor(R.newFollow(1))).toBe(0);
    expect(R.coverFor(R.newFollow(3))).toBe(2);
  });
});

describe('the old cat', () => {
  const sit = L.SIT;
  it('decides once she has sat still in the open long enough', () => {
    const s = R.newSit();
    let r = null;
    for (let t = 0; t < R.SIT_S + 0.2; t += DT) r = R.stepSit(s, DT, sit) ?? r;
    expect(r).toBe('decided');
  });
  it('draws back when she moves too soon, and starts again', () => {
    const s = R.newSit();
    for (let t = 0; t < 2; t += DT) R.stepSit(s, DT, sit);
    expect(R.stepSit(s, DT, { x: sit.x - 0.1, z: sit.z })).toBe('back');
    expect(s.still).toBe(0);
    for (let t = 0; t < R.SIT_S; t += DT) expect(R.stepSit(s, DT, { x: sit.x - 0.1, z: sit.z })).not.toBe('decided'); // (the draw back first)
  });
  it('takes no notice from far off or from its lap', () => {
    for (const p of [{ x: L.OLD.x - 6, z: L.OLD.z }, { x: L.OLD.x - 0.3, z: L.OLD.z }]) {
      const s = R.newSit();
      for (let t = 0; t < 10; t += DT) expect(R.stepSit(s, DT, p)).toBeNull();
    }
  });
});

// the punt pushed off at `at` seconds after a thing appeared, from one side
function fish(kind, from, at, agility = 1, misses = 0) {
  const d = R.newDrift(kind, from), punt = R.newPunt(from);
  for (let t = 0; t < 30; t += DT) {
    if (t >= at && !punt.to && punt.at === from) R.pushOff(punt, from === 'north' ? 'south' : 'north');
    R.stepPunt(punt, DT);
    R.stepDrift(d, DT, misses);
    if (punt.to && R.caught(d, punt, agility)) return true;
    if (d.x > L.DRIFT.to) return false;
  }
  return false;
}
const windows = (kind, from, agility = 1, misses = 0) => {
  const out = [];
  for (let at = 0; at < L.DRIFT.every; at += 0.1) if (fish(kind, from, at, agility, misses)) out.push(Math.round(at * 10) / 10);
  return out;
};

describe('fishing from the punt', () => {
  it('glides straight across at one speed', () => {
    const p = R.newPunt('north');
    R.pushOff(p, 'south');
    let t = 0, x = new Set([p.x]);
    while (p.to) { R.stepPunt(p, DT); x.add(p.x); t += DT; }
    expect([...x]).toEqual([L.STEPS_X]);
    expect(t).toBeCloseTo(4.4 / L.PUNT.speed, 1);
    expect(p.at).toBe('south');
  });

  it.each(['north', 'south'])('has a fair window from the %s steps: not at once, not too late; the supper makes her wait longer', (from) => {
    const blanket = windows('blanket', from), supper = windows('supper', from);
    for (const w of [blanket, supper]) {
      expect(w.length).toBeGreaterThanOrEqual(8); // 0.8 s or more
      expect(w.at(-1) - w[0]).toBeLessThan(3.5);
      expect(w[0]).toBeGreaterThan(1.5); // pushing off at once misses
    }
    // the supper is quicker than the blanket on the water
    expect(L.THINGS.supper.speed).toBeGreaterThan(L.THINGS.blanket.speed);
    expect(R.laneOf('supper', from)).toBe(from === 'north' ? -L.THINGS.supper.lane : L.THINGS.supper.lane);
  });

  it('a moored punt catches nothing', () => {
    for (const from of ['north', 'south']) for (const kind of ['blanket', 'supper']) expect(fish(kind, from, 99, 5), `${kind} ${from}`).toBe(false);
  });

  it('a nimbler cat has a wider catch, and after three misses things drift more slowly', () => {
    expect(windows('blanket', 'north', 5).length).toBeGreaterThan(windows('blanket', 'north', 1).length);
    const slow = R.newDrift('blanket', 'north'), fast = R.newDrift('blanket', 'north');
    R.stepDrift(slow, 1, 3); R.stepDrift(fast, 1, 2);
    expect(slow.x - L.DRIFT.from).toBeLessThan(fast.x - L.DRIFT.from);
  });

  // the play-through (2026-12-04): a nine-year-old needs longer to see it come, and longer to push
  it.each(['north', 'south'])('is forgiving from the %s steps: long in sight, and a push window of well over a second and a half', (from) => {
    for (const kind of ['blanket', 'supper']) {
      const w = windows(kind, from);
      expect(w.at(-1) - w[0], kind).toBeGreaterThan(1.8);
      expect(w[0], `${kind}: seconds on the water before the first good push`).toBeGreaterThan(7);
      // even after three misses, at the slower drift, it gets past her before the next one is due
      const d = R.newDrift(kind, from);
      let r = null;
      while (!r) r = R.stepDrift(d, DT, 3);
      expect(r, kind).toBe('missed');
    }
  });

  it('comes round again in about half a minute', () => {
    expect(L.DRIFT.every).toBe(28);
    const d = R.newDrift('blanket', 'north');
    let t = 0;
    while (R.stepDrift(d, DT, 0) !== 'round') t += DT;
    expect(t).toBeCloseTo(28, 0);
  });
});

describe('where the punt goes', () => {
  it('chooses by where she looks; the barge only once the punt is hers', () => {
    expect(R.pickTarget('north', 0, -1, true)).toBe('south');
    expect(R.pickTarget('north', -1, 0, true)).toBe('barge');
    expect(R.pickTarget('north', -0.5, -0.87, true)).toBe('south'); // the camera turned upstream still says across
    expect(R.pickTarget('north', -1, 0, false)).not.toBe('barge');
    expect(R.pickTarget('north', 0, 1, true)).toBe('ashore');
    expect(R.pickTarget('barge', -1, 0, true)).toBe('find');
    expect(R.pickTarget('barge', 1, 0.3, true)).toBe('north');
    expect(R.pickTarget('barge', 1, -0.3, true)).toBe('south');
  });

  it('every way clears the moored boats and both barges', () => {
    const ids = Object.keys(L.MOORINGS);
    for (const a of ids) for (const b of ids) {
      if (a === b) continue;
      let from = L.MOORINGS[a];
      for (const to of R.route(a, b)) {
        for (let k = 0; k <= 100; k++) {
          const x = from.x + (to.x - from.x) * k / 100, z = from.z + (to.z - from.z) * k / 100;
          expect(x - 1.2).toBeGreaterThan(18.5);
          for (const boat of BOATS) expect(Math.abs(x - boat.x) < boat.len / 2 + 0.55 && Math.abs(z - boat.z) < 0.65 + 0.55 && Math.abs(z) > 0.7, `${a}>${b} by the boat at ${boat.x}`).toBe(false);
        }
        from = to;
      }
    }
  });
});

describe('on the built Docks', () => {
  const area = build(new THREE.Scene());
  const clear = (p, r) => area.colliders.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + r);

  it('the grey cat walks through nothing', () => {
    for (let i = 1; i < L.PATH.length; i++) {
      const a = L.PATH[i - 1], b = L.PATH[i];
      for (let k = 0; k <= 60; k++) {
        const p = { x: a.x + (b.x - a.x) * k / 60, z: a.z + (b.z - a.z) * k / 60 };
        expect(clear(p, 0.2), `leg ${i} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(true);
        expect(Math.abs(p.z) >= 4 || Math.abs(p.x) <= 2.5, 'dry').toBe(true);
        for (const c of L.CRATES) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(0.6);
      }
    }
  });

  it('the grey cat never walks through a rail of the main bridge', () => {
    for (let i = 1; i < L.PATH.length; i++) {
      const a = L.PATH[i - 1], b = L.PATH[i];
      for (let k = 0; k <= 200; k++) {
        const x = a.x + (b.x - a.x) * k / 200, z = a.z + (b.z - a.z) * k / 200;
        if (Math.abs(z) < 6.5) expect(Math.abs(Math.abs(x) - 2.5), `leg ${i} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(0.2);
      }
    }
  });

  it('the story things stand clear and dry, and the steps are free of the moored boats on both banks', () => {
    for (const p of [L.PLATE, L.OLD, L.SIT, L.ROWBOAT, ...L.CRATES]) {
      expect(clear(p, 0.35), `${p.x}, ${p.z}`).toBe(true);
      expect(Math.abs(p.z) >= 4 || Math.abs(p.x) <= 2.5).toBe(true);
    }
    expect(L.COVERS.slice(0, 3)).toEqual(L.CRATES);
    for (const id of ['north', 'south']) {
      const m = L.MOORINGS[id];
      expect(Math.abs(m.land.z)).toBeGreaterThan(4.2);
      expect(m.x).toBeGreaterThanOrEqual(27);
      expect(m.x).toBeLessThanOrEqual(29.7);
      expect(clear(m.land, 0.35)).toBe(true);
    }
  });
});
