// The Fairground story's spots and ways (src/placestory/fair/layout.js, ways.js) against the real Fair: every spot is free
// ground, every way the rival and the crowd walk keeps clear of colliders and of everything a ride sweeps over, and the
// roof is out of reach of every ordinary jump.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { build } = await import('../src/world/fair.js');
const { createFairSim, RIDE } = await import('../src/fairsim.js');
const { propsFor, frameColliders } = await import('../src/propsets.js');
const { isWalkableAt } = await import('../src/player.js');
const { climbBudget, canReach, SPRING_PAWS_CLIMB } = await import('../src/climbing.js');
const L = await import('../src/placestory/fair/layout.js');
const { createWays } = await import('../src/placestory/fair/ways.js');
const { runNeeded } = await import('../src/placestory/fair/rules.js');

const scene = new THREE.Scene();
const area = build(scene);
for (const f of propsFor('fair').flaps) for (const c of frameColliders(f)) area.colliders.push({ ...c });
const sim = createFairSim(area);
const pad = area.anchors.bellPad;
const ways = createWays({ colliders: area.colliders, swept: sim.swept, bounds: area.bounds }, L.CAT_CLEAR, L.CAT_NODES);
const solid = (x, z, r) => area.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r);

// every point of a walked way, 10 cm apart
function samples(from, path) {
  const out = [];
  let a = from;
  for (const b of path) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    for (let s = 0; s <= d; s += 0.1) out.push({ x: a.x + ((b.x - a.x) * s) / (d || 1), z: a.z + ((b.z - a.z) * s) / (d || 1) });
    a = b;
  }
  return out;
}

const spots = () => ({
  home: L.HOME, ask: L.FLAG_ASK, board: L.boardSpot(), land: L.hopLandSpot(), watch: L.padWatch(pad),
  run: L.runStart(pad, runNeeded(2)), runShort: L.runStart(pad, 3),
  ...Object.fromEntries(L.MARKS.map((m, i) => [`mark${i}`, m.mark])),
  ...Object.fromEntries(L.MARKS.map((m, i) => [`crouch${i}`, m.crouch])),
  waits: L.BAND_WAIT,
});

describe('where he and she stand', () => {
  it('is free ground, clear of every ride', () => {
    for (const [name, p] of Object.entries(spots())) {
      expect(isWalkableAt(area, p.x, p.z), name).toBe(true);
      expect(sim.swept(p.x, p.z), `${name} under a ride`).toBe(false);
    }
  });
  it('is the pad the Fair built', () => {
    expect(Math.hypot(pad.x - L.PAD.x, pad.z - L.PAD.z)).toBeLessThan(0.01);
  });
  it('the star stands where nobody lands, beside the merry-go-round, and its tall flag is passed on the way down', () => {
    const r = Math.hypot(L.FLAG.x - sim.mgr.cx, L.FLAG.z - sim.mgr.cz);
    expect(sim.swept(L.FLAG.x, L.FLAG.z)).toBe(true);
    expect(r).toBeGreaterThan(sim.mgr.baseR);
    expect(r).toBeLessThan(sim.mgr.baseR + 0.4);
    expect(L.FLAG.h).toBeGreaterThan(2.2); // above the horses and the cat on one
    // a horse at the star lets her off straight out, past it
    const seat = sim.mgr.horses[0];
    const at = { ...seat, x: 3.45, z: 0 };
    const to = sim.dismountSpot(at, null, {});
    expect(Math.abs(Math.atan2(to.z, to.x) - L.HOP_ANGLE)).toBeLessThan(0.2);
  });
  it('the run-up line is a leap further back than the run asked, so a run from the line is a full one when she presses', async () => {
    // the real player running at the pad, the paw pressed a leap short of its middle (measured in the browser: about 1.8 m)
    vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, pointerLockElement: null, activeElement: null });
    const { createPlayer, pounceArc } = await import('../src/player.js');
    const player = createPlayer(new THREE.PerspectiveCamera(), { addEventListener() {} });
    const cat = new THREE.Group();
    cat.position.set(-8, 0, 0);
    player.setAvatar(cat, 3.8);
    player.enable();
    player.setViewYaw(0);
    player.setTouchMove({ x: 1, z: 0, mag: 1 }); // east
    for (let i = 0; i < 90; i++) player.update(1 / 60);
    const from = cat.position.x;
    player.pounce(pounceArc({}));
    for (let i = 0; i < 18; i++) player.update(1 / 60);
    const leap = cat.position.x - from;
    expect(leap).toBeGreaterThan(1.3);
    expect(leap).toBeLessThan(2.4);
    for (const speed of [2, 5]) {
      const line = L.runStart(pad, runNeeded(speed));
      const pressedAt = pad.x - leap;
      expect(pressedAt - line.x, `Speed ${speed}`).toBeGreaterThanOrEqual(runNeeded(speed));
    }
  });
  it('the run-up lane has nothing in it and no perch a jump there would take her to', () => {
    for (let x = L.runStart(pad, 6.5).x; x <= pad.x; x += 0.2) {
      expect(solid(x, pad.z, 0.35), `x ${x}`).toBe(false);
      for (const p of area.perches) expect(Math.hypot(p.x - x, p.z - pad.z), p.label).toBeGreaterThan(2.7);
    }
  });
});

describe('his ways', () => {
  it('between any two of his spots, there is one, and it keeps clear all the way', () => {
    const all = Object.entries(spots()).filter(([n]) => !n.startsWith('mark') && n !== 'ask');
    for (const [an, a] of all) {
      for (const [bn, b] of all) {
        if (an === bn) continue;
        const path = ways.find(a, b);
        expect(path, `${an} to ${bn}`).toBeTruthy();
        expect(path.at(-1)).toEqual({ x: b.x, z: b.z });
        for (const p of samples(a, path)) {
          expect(solid(p.x, p.z, 0.24), `${an} to ${bn} through something at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(false);
          expect(sim.swept(p.x, p.z), `${an} to ${bn} under a ride at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(false);
        }
      }
    }
  });
  it('the crowd can walk from the visitors’ own stroll to every place it gathers', () => {
    const crowdWays = createWays({ colliders: area.colliders, swept: sim.swept, bounds: area.bounds }, L.PERSON_CLEAR, area.anchors.visitorLoop);
    for (const [set, list] of Object.entries(L.CROWD)) {
      for (const [i, to] of list.entries()) {
        expect(solid(to.x, to.z, L.PERSON_CLEAR), `${set} ${i}`).toBe(false);
        expect(sim.swept(to.x, to.z), `${set} ${i}`).toBe(false);
        for (const from of [...area.anchors.visitorLoop, ...area.anchors.visitorWatch]) {
          const path = crowdWays.find(from, to);
          expect(path, `${set} ${i} from ${from.x}, ${from.z}`).toBeTruthy();
          for (const p of samples(from, path)) expect(sim.swept(p.x, p.z), `${set} ${i} under a ride`).toBe(false);
        }
      }
    }
  });
});

describe('the roof', () => {
  it('is out of reach of every perch and of the ground, even with Spring Paws', () => {
    const spring = { ...climbBudget({}), climb: SPRING_PAWS_CLIMB };
    for (const p of area.perches) {
      if (Math.hypot(p.x - L.ROOF.x, p.z - L.ROOF.z) < 8) expect(canReach(L.ROOF, p, p.y, spring), p.label).toBe(false);
    }
    expect(canReach(L.ROOF, L.ROOF, 0, spring)).toBe(false);
  });
  it('is out of reach of an ordinary jump from his back, but about 3 m up from it', () => {
    const spring = { ...climbBudget({}), climb: SPRING_PAWS_CLIMB };
    expect(canReach(L.ROOF, L.MARKS[0].crouch, L.BACK_Y, spring)).toBe(false);
    expect(L.ROOF.y - L.BACK_Y).toBeGreaterThan(2.5);
    expect(L.ROOF.y - L.BACK_Y).toBeLessThanOrEqual(3.1);
  });
  it('is over the eave, so hopping down she comes down on free grass, not inside the bandstand', () => {
    expect(isWalkableAt(area, L.ROOF.x, L.ROOF.z)).toBe(true);
    expect(L.ROOF.y).toBeGreaterThan(3.3);
  });
  it('has three chalk marks round the bandstand, one of them under the rosette’s side', () => {
    const b = area.anchors.bandstand;
    expect(L.MARKS).toHaveLength(3);
    const toRosette = L.MARKS.map((m) => Math.hypot(m.mark.x - L.ROSETTE.x, m.mark.z - L.ROSETTE.z));
    expect(toRosette.indexOf(Math.min(...toRosette))).toBe(L.ROSETTE_MARK);
    for (const m of L.MARKS) {
      expect(Math.hypot(m.mark.x - b.x, m.mark.z - b.z)).toBeGreaterThan(b.r + 0.4);
      expect(Math.hypot(m.mark.x - m.crouch.x, m.mark.z - m.crouch.z)).toBeLessThan(1);
    }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(Math.hypot(L.MARKS[i].mark.x - L.MARKS[j].mark.x, L.MARKS[i].mark.z - L.MARKS[j].mark.z)).toBeGreaterThan(3);
  });
  it('and the ride’s turn is the one the story counts with', () => {
    expect(RIDE.MGR_TURN).toBe(13);
  });
});
