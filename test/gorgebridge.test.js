import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });

const gorge = await import('../src/world/gorge.js');
const { gorgeGround, CLIFFTOP, WEST_TOP, FLOOR } = await import('../src/world/gorgeshape.js');
const { BRIDGE, bridgeY, PLANKS } = await import('../src/world/gorgehighlands.js');
const { standOn, walkOn } = await import('../src/ground.js');

// The Gorge's crossing is a rope hanging bridge (src/world/gorgebridge.js draws it, gorgehighlands.js is its shape).

const straight = (x) => BRIDGE.yWest + ((x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0)) * (BRIDGE.yEast - BRIDGE.yWest);

describe('the hanging bridge: her paws follow the sag', () => {
  it('sags gently between the two cliffs, anchored at their heights', () => {
    expect(bridgeY(BRIDGE.x0)).toBeCloseTo(WEST_TOP, 9);
    expect(bridgeY(BRIDGE.x1)).toBeCloseTo(CLIFFTOP, 9);
    const mid = (BRIDGE.x0 + BRIDGE.x1) / 2;
    expect(straight(mid) - bridgeY(mid)).toBeGreaterThan(0.6);
    expect(straight(mid) - bridgeY(mid)).toBeLessThan(0.9);
  });

  it('is walked both ways in canStep steps at the sagging height, with no step steeper than a path', () => {
    const g = gorgeGround();
    for (const [from, to] of [[2.6, -19], [-19, 2.6]]) {
      const dir = Math.sign(to - from);
      let x = from;
      g.focus(from > 0 ? CLIFFTOP : WEST_TOP, x, BRIDGE.z);
      let y = standOn(g, { x, z: BRIDGE.z });
      while (dir * (to - x) > 0.05) {
        const nx = x + dir * 0.1;
        expect(g.canStep(x, BRIDGE.z, nx, BRIDGE.z), `canStep at x ${x.toFixed(2)}`).toBe(true);
        const ny = standOn(g, { x: nx, z: BRIDGE.z });
        const want = nx >= BRIDGE.x1 ? CLIFFTOP : nx <= BRIDGE.x0 ? WEST_TOP : bridgeY(nx);
        expect(ny, `height at x ${nx.toFixed(2)}`).toBeCloseTo(want, 6);
        expect(Math.abs(ny - y), `grade at x ${nx.toFixed(2)}`).toBeLessThanOrEqual(0.1 / 3 + 1e-9);
        x = nx; y = ny;
      }
    }
  });

  it('cannot be fallen off: the rope sides are a wall the whole way across', () => {
    const g = gorgeGround();
    for (let x = BRIDGE.x0 + 0.1; x < BRIDGE.x1; x += 0.3) {
      for (const dir of [-1, 1]) {
        g.focus(bridgeY(x), x, BRIDGE.z);
        expect(g.canStep(x, BRIDGE.z, x, BRIDGE.z + dir * 0.55), `deck at ${x.toFixed(1)}`).toBe(true);
        expect(g.canStep(x, BRIDGE.z + dir * 0.55, x, BRIDGE.z + dir * 1.2), `side at ${x.toFixed(1)}`).toBe(false);
      }
    }
  });

  it('lets another walker read its own floor: a follower stays on the deck, a roamer under it stays under', () => {
    const g = gorgeGround();
    g.focus(bridgeY(-4), -4, BRIDGE.z); // she is on the bridge
    const hers = g.focusY();
    const was = g.stand(bridgeY(-1.5)); // a follower 2.5 m behind her, higher up the slope
    expect(g.y(-1.5, BRIDGE.z)).toBeCloseTo(bridgeY(-1.5), 6);
    g.stand(FLOOR); // a cat on the canyon floor under her
    expect(g.y(-4, BRIDGE.z)).toBe(FLOOR);
    g.stand(was);
    expect(g.focusY()).toBe(hers);
  });
});

describe('the hanging bridge: two cats on one screen', () => {
  it('keeps each on its own floor, the one on the deck and the one under it', () => {
    const g = gorgeGround();
    const up = { floorY: bridgeY(-8), floorOn: g }, down = { floorY: FLOOR, floorOn: g };
    const a = { x: -8, z: BRIDGE.z }, b = { x: -8, z: BRIDGE.z };
    for (let i = 0; i < 30; i++) {
      a.x += 0.05;
      expect(walkOn(g, up, a.x - 0.05, a.z, a)).toBeCloseTo(bridgeY(a.x), 6);
      b.x -= 0.05;
      expect(walkOn(g, down, b.x + 0.05, b.z, b)).toBe(FLOOR);
    }
  });
});

describe('the hanging bridge: drawn', () => {
  let scene, mesh;
  beforeAll(() => {
    scene = new THREE.Scene();
    gorge.build(scene);
    scene.updateMatrixWorld(true);
    mesh = scene.getObjectByName('gorgeBridge');
  }, 120_000);

  it('is planks with small gaps, their tops where her paws are', () => {
    expect(mesh?.isMesh).toBe(true);
    expect(scene.getObjectByName('fallenPine')).toBeUndefined();
    expect(PLANKS.length).toBeGreaterThanOrEqual(35);
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const hit = (x, dz) => { ray.set(new THREE.Vector3(x, 30, BRIDGE.z + dz), down); return ray.intersectObject(mesh, false)[0]; };
    for (const p of PLANKS) {
      for (const dz of [-0.55, 0, 0.55]) {
        expect(Math.abs(hit(p.x, dz).point.y - bridgeY(p.x)), `plank at ${p.x.toFixed(2)},${dz}`).toBeLessThan(0.02);
      }
    }
    for (let i = 1; i < PLANKS.length; i++) {
      const gap = (PLANKS[i].x - PLANKS[i - 1].x) - (PLANKS[i].len + PLANKS[i - 1].len) / 2;
      expect(gap).toBeGreaterThan(0.02);
      expect(gap).toBeLessThan(0.12);
    }
  });

  it('has rope handrails over the deck and posts on both cliffs', () => {
    const p = mesh.geometry.attributes.position;
    let rails = 0, west = 0, east = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), side = Math.abs(p.getZ(i) - BRIDGE.z);
      if (Math.abs(x - (-8)) < 1.01 && y - bridgeY(x) > 0.6 && side > 0.75) rails++;
      if (x < BRIDGE.x0 && y > WEST_TOP + 1) west++;
      if (x > BRIDGE.x1 && y > CLIFFTOP + 1) east++;
    }
    expect(rails).toBeGreaterThan(0);
    expect(west).toBeGreaterThan(0);
    expect(east).toBeGreaterThan(0);
  });

  it('costs no more than 1,238 triangles (the fallen pine 991 raised by the 2026-12-22 grain pass, 1.25 times), one draw', () => {
    expect(mesh.geometry.attributes.position.count / 3).toBeLessThanOrEqual(1238);
  });

  const run = (reducedMotion) => {
    const s = new THREE.Scene();
    const area = gorge.build(s);
    const m = s.getObjectByName('gorgeBridge');
    const rest = Float32Array.from(m.geometry.attributes.position.array);
    const sun = new THREE.DirectionalLight(), fill = new THREE.HemisphereLight();
    const life = area.life({ scene: s, sun, fill, ground: area.ground, reducedMotion });
    const cat = new THREE.Vector3(-8, bridgeY(-8), BRIDGE.z);
    let most = 0, mostMid = 0;
    for (let i = 0; i < 120; i++) {
      cat.x += 1 / 60;
      cat.y = bridgeY(cat.x);
      life.update(1 / 60, i / 60, cat, null);
      const a = m.geometry.attributes.position.array;
      for (let k = 0; k < a.length; k += 3) {
        most = Math.max(most, Math.hypot(a[k + 1] - rest[k + 1], a[k + 2] - rest[k + 2]));
        if (Math.abs(rest[k + 2] - BRIDGE.z) < 0.65) mostMid = Math.max(mostMid, Math.abs(a[k + 1] - rest[k + 1]));
      }
    }
    return { most, mostMid };
  };

  it('sways a little as she walks, her planks hardly rising or falling', () => {
    const { most, mostMid } = run(false);
    expect(most).toBeGreaterThan(0.01);
    expect(most).toBeLessThan(0.08);
    expect(mostMid).toBeLessThan(0.025);
  }, 120_000);

  it('holds still under reduced motion', () => {
    expect(run(true).most).toBe(0);
  }, 120_000);
});
