// TRIAL ONLY (docs/trials/punt.md): the Docks punt prototype. No soft lock under random presses; its path clears the moored boats and
// barges; its cost; and whether cat two's pillion seat carries it.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { NO_FAIR } from '../src/fairnone.js';

stubCanvasDocument();
const { createPunt, MOORINGS, route, buildPunt, buildSteps, pickTarget } = await import('../src/devtrial/punt.js');
const { BOATS } = await import('../src/world/docksdressing.js');

const DT = 1 / 30;
const rig = () => {
  let yaw = 0;
  const player = { perchY: 0, halt() {}, forward: () => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)) };
  const cat = new THREE.Group(); cat.position.set(28.3, 0, 4.7);
  const session = { scene: new THREE.Scene(), cat, perched: null, perchHold: null, idleTime: 0, fair: { ...NO_FAIR }, areaLife: { update() {}, dispose() {} } };
  const camera = new THREE.PerspectiveCamera();
  const punt = createPunt({ session, player, camera });
  const frame = () => session.fair.update(DT, 0, { cat, player, session });
  const run = (s) => { for (let i = 0; i < s / DT; i++) frame(); };
  const press = () => { const line = session.areaLife.promptAt(cat.position); if (line) session.areaLife.interact(); return line; };
  return { punt, session, cat, player, frame, run, press, look: (v) => { yaw = v; }, paw: () => session.fair.jump({}) };
};
const dry = (p) => Math.abs(p.z) >= 4.0; // past the quay edging (3.5 .. 4.0)

// The way out from any state: wait for the mooring; at the barge push off for a step; hop ashore with the paw.
const getOut = (m) => {
  m.run(15);
  if (!m.punt.state.aboard) return;
  if (m.punt.state.at === 'barge') { m.look(Math.PI * 1.5); m.press(); m.run(15); }
  m.paw(); m.run(0.2);
};

describe('the punt trial', () => {
  it('never drops her in the water or holds her fast, under random presses, looks, paws and shoves', () => {
    let seed = 7;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    const m = rig();
    for (let i = 0; i < 6000; i++) {
      const r = rnd();
      if (r < 0.04) m.press(); else if (r < 0.06) m.paw(); else if (r < 0.08) m.look(rnd() * Math.PI * 2);
      else if (r < 0.081) m.session.perched = null; // something else takes her off the seat
      else if (r < 0.085 && !m.punt.state.aboard) m.cat.position.set(28.3, 0, rnd() < 0.5 ? 4.7 : -4.7);
      m.frame();
      if (m.punt.state.aboard) { expect(m.player.perchY).toBeGreaterThan(0); expect(dry(m.session.fair.groundSpot())).toBe(true); }
      else { expect(m.player.perchY).toBe(0); expect(dry(m.cat.position)).toBe(true); expect(m.session.perched).toBeNull(); }
      if (i % 500 === 499) { getOut(m); expect(m.punt.state.aboard).toBe(false); expect(dry(m.cat.position)).toBe(true); }
    }
  });

  it('a push off then a paw before the next frame still pushes off', () => {
    const m = rig();
    m.press(); m.frame(); m.look(0);
    expect(m.press()).toContain('south');
    m.paw(); m.run(5);
    expect(m.punt.state).toMatchObject({ aboard: true, at: 'south' });
  });

  it('every route clears the moored boats and both barges', () => {
    const ids = Object.keys(MOORINGS);
    for (const a of ids) for (const b of ids) {
      if (a === b) continue;
      let from = { x: MOORINGS[a].x, z: MOORINGS[a].z };
      for (const to of route(a, b)) {
        for (let k = 0; k <= 100; k++) {
          const x = from.x + (to.x - from.x) * k / 100, z = from.z + (to.z - from.z) * k / 100;
          expect(x - 1.2).toBeGreaterThan(18.5); // east of the east barge's end, even lengthwise
          for (const boat of BOATS) expect(Math.abs(x - boat.x) < boat.len / 2 + 0.55 && Math.abs(z - boat.z) < 0.65 + 0.55 && Math.abs(z) > 0.7, `${a}>${b} by the boat at ${boat.x}`).toBe(false);
        }
        from = to;
      }
    }
  });

  it('chooses by where she looks', () => {
    expect(pickTarget('north', 0, -1)).toBe('south');
    expect(pickTarget('north', -1, 0)).toBe('barge');
    expect(pickTarget('north', 0, 1)).toBe('ashore');
    expect(pickTarget('barge', 1, 0.3)).toBe('north');
    expect(pickTarget('barge', 1, -0.3)).toBe('south');
  });

  it('costs little: triangles and meshes of the punt and both flights of steps', () => {
    let tris = 0, meshes = 0;
    for (const g of [buildPunt(), buildSteps()]) g.traverse((o) => { if (o.isMesh) { meshes++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } });
    console.log(`punt + steps: ${tris} triangles, ${meshes} meshes`);
    expect(tris).toBeLessThan(600);
  });

  it('cat two\'s pillion seat carries on the punt (the ride id borrowed: a real build adds its own to PILLION_RIDES)', async () => {
    const { createSeat } = await import('../src/coop/seatpillion.js');
    const m = rig();
    const body = new THREE.Group(); body.position.set(29.5, 0, 4.7);
    const seat = createSeat({ session: () => m.session });
    const two = { perchY: 0, halt() {} };
    m.press(); m.frame();
    expect(m.session.fair.riding.id).toBe('docks-punt');
    expect(seat.sources[0].promptAt(body.position)).toBeNull(); // not on the list yet
    m.session.fair.riding = { id: 'crystal-boat' };
    expect(seat.sources[0].promptAt(body.position)).toBeTruthy();
    seat.sources[0].interact();
    m.look(0); m.press();
    for (let i = 0; i < 150; i++) { m.frame(); expect(seat.carry(DT, body, two)).toBe(true); }
    expect(m.punt.state.at).toBe('south');
    expect(Math.hypot(body.position.x - m.cat.position.x, body.position.z - m.cat.position.z)).toBeCloseTo(0.45, 5);
    m.paw(); m.frame();
    expect(seat.carry(DT, body, two)).toBe(false);
    expect(dry(body.position)).toBe(true); // set down beside her on the steps
  });
});
