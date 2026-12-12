// The Market's three shops (docs/market-shops.md, ?shops=1): the plan's numbers, the doorways, the room's camera and the wool, then the live
// walked headless: in through a door, the room's bounds and colliders in place of the square's, out again, and everything put back.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SHOPS, ROOM, FRONT_Z, DOOR_ZONE, EXIT_ZONE, IN_AT, OUT_AT, doorAt, atExit, roomBounds, roomColliders, camScale, stepBall, BALL } from '../src/world/marketshopsplan.js';
import { MARKET_BOUNDS, MARKET_COLLIDERS, MARKET_CLUTTER } from '../src/world/marketplan.js';
import { MARKET_HORIZON } from '../src/world/market.js';
import { createMarketShops } from '../src/world/marketshops.js';
import { marketFigure } from '../src/marketkeeper.js';
import { ST, loadMarketStages } from '../src/world/marketstages.js';

const CAT_R = 0.3;

describe('the plan', () => {
  it('has three shops with their own ids, doors and rooms', () => {
    expect(SHOPS.map((s) => s.id)).toEqual(['bakery', 'wool', 'dairy']);
    expect(new Set(SHOPS.map((s) => s.door.x)).size).toBe(3);
    expect(new Set(SHOPS.map((s) => s.room.x)).size).toBe(3);
  });
  it('puts every door on the north row, well apart, with its mat and the way to it clear of everything solid', () => {
    const xs = SHOPS.map((s) => s.door.x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(5);
    for (const s of SHOPS) {
      expect(Math.abs(s.door.x) + 2).toBeLessThan(MARKET_BOUNDS.maxX);
      expect(DOOR_ZONE.z).toBeGreaterThan(MARKET_BOUNDS.minZ);
      expect(FRONT_Z).toBeLessThan(MARKET_BOUNDS.minZ);
      const solids = [...MARKET_COLLIDERS, ...MARKET_CLUTTER.flatMap((c) => c.solid)];
      for (let z = OUT_AT.z; z >= DOOR_ZONE.z - 0.2; z -= 0.25) {
        for (const dx of [-DOOR_ZONE.halfW, 0, DOOR_ZONE.halfW]) {
          for (const c of solids) expect(Math.hypot(s.door.x + dx - c.x, z - c.z), `${s.id} at ${z}`).toBeGreaterThan(c.r + CAT_R * 0.5);
        }
      }
    }
  });
  it('puts the rooms beyond the far town, apart from each other, so nothing of the square overlaps one', () => {
    for (const s of SHOPS) expect(Math.hypot(s.room.x, s.room.z)).toBeGreaterThan(MARKET_HORIZON.outer + 15);
    const xs = SHOPS.map((s) => s.room.x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(ROOM.halfX * 2 + 2 * ROOM.wallT + 4);
  });
  it('keeps her inside the walls, with the counter solid and the nook and the way out reachable', () => {
    for (const s of SHOPS) {
      const b = roomBounds(s);
      expect(b.maxX - s.room.x).toBeLessThan(ROOM.halfX);
      expect(s.room.z + ROOM.catMaxZ).toBeLessThan(s.room.z + ROOM.halfZ);
      expect(b.minZ).toBeGreaterThan(s.room.z - ROOM.halfZ);
      const cs = roomColliders(s);
      expect(cs.length).toBeGreaterThan(2);
      for (const c of cs) expect(c.z + c.r).toBeLessThan(s.room.z + s.nap.z - 0.3 + 5); // (the counter stands at the back)
      for (const [x, z] of [[s.nap.x, s.nap.z], [0, IN_AT.z], [0, EXIT_ZONE.z]]) {
        const p = { x: s.room.x + x, z: s.room.z + z };
        expect(p.x).toBeGreaterThanOrEqual(b.minX); expect(p.x).toBeLessThanOrEqual(b.maxX);
        expect(p.z).toBeGreaterThanOrEqual(b.minZ); expect(p.z).toBeLessThanOrEqual(b.maxZ);
        for (const c of cs) expect(Math.hypot(p.x - c.x, p.z - c.z), `${s.id} ${x},${z}`).toBeGreaterThan(c.r + 0.2);
      }
      expect(Math.hypot(s.nap.x, s.nap.z)).toBeLessThan(ROOM.halfX);
    }
  });
  it('knows a door by its mat, and the room\'s exit by its own', () => {
    const s = SHOPS[0];
    expect(doorAt(s.door.x, DOOR_ZONE.z - 0.1)?.id).toBe('bakery');
    expect(doorAt(s.door.x, DOOR_ZONE.z + 0.5)).toBeNull();
    expect(doorAt(s.door.x + DOOR_ZONE.halfW + 0.2, DOOR_ZONE.z - 0.1)).toBeNull();
    expect(atExit(s, s.room.x, s.room.z + EXIT_ZONE.z + 0.05)).toBe(true);
    expect(atExit(s, s.room.x + 1.5, s.room.z + EXIT_ZONE.z + 0.05)).toBe(false);
    expect(atExit(s, s.room.x, s.room.z + IN_AT.z)).toBe(false);
  });
});

describe('the camera indoors', () => {
  it('is held inside the walls at every turn of the view, never below her feet', () => {
    for (const s of SHOPS) {
      for (let yaw = 0; yaw < Math.PI * 2; yaw += 0.3) {
        for (const [cx, cz] of [[0, 0.85], [-2.6, -2.2], [2.6, 2.3], [0, -2.2]]) {
          const cat = { x: s.room.x + cx, z: s.room.z + cz };
          const off = { x: Math.sin(yaw) * 3.6, y: 2.4, z: Math.cos(yaw) * 3.6 };
          const k = camScale(s, cat, off);
          expect(k).toBeGreaterThanOrEqual(0.3);
          const px = cat.x + off.x * k, pz = cat.z + off.z * k;
          // inside the three tall walls always (the south side is the knee-high one: the camera may stand over it)
          if (k > 0.3) {
            expect(Math.abs(px - s.room.x)).toBeLessThanOrEqual(ROOM.halfX + 1e-6);
            expect(pz - s.room.z).toBeGreaterThanOrEqual(-ROOM.halfZ - 1e-6);
            expect(pz - s.room.z).toBeLessThanOrEqual(ROOM.camSouth + 1e-6);
          }
        }
      }
    }
  });
  it('leaves the street camera alone when it already fits', () => {
    const s = SHOPS[1];
    expect(camScale(s, { x: s.room.x, z: s.room.z }, { x: 0.2, y: 2, z: 0.4 })).toBe(1);
  });
});

describe('the wool', () => {
  const shop = SHOPS[1];
  const ball = () => ({ x: shop.room.x + 1, z: shop.room.z + 1, vx: 0, vz: 0 });
  it('rolls away from her paws, and stops again', () => {
    const b = ball();
    stepBall(shop, b, 1 / 30, { x: b.x - 0.2, z: b.z, speed: 1.5 });
    expect(b.vx).toBeGreaterThan(0.5);
    for (let i = 0; i < 300; i++) stepBall(shop, b, 1 / 30, { x: -999, z: -999, speed: 0 });
    expect(Math.hypot(b.vx, b.vz)).toBe(0);
  });
  it('stays in the room: bounces off every wall, never into the counter', () => {
    for (const [vx, vz] of [[6, 0], [-6, 0], [0, 6], [0, -6], [4, -4]]) {
      const b = ball();
      b.vx = vx; b.vz = vz;
      for (let i = 0; i < 400; i++) {
        stepBall(shop, b, 1 / 30, { x: -999, z: -999, speed: 0 });
        expect(Math.abs(b.x - shop.room.x)).toBeLessThanOrEqual(ROOM.halfX - BALL.r + 1e-6);
        expect(Math.abs(b.z - shop.room.z)).toBeLessThanOrEqual(ROOM.halfZ - BALL.r + 1e-6);
        for (const c of roomColliders(shop)) expect(Math.hypot(b.x - c.x, b.z - c.z)).toBeGreaterThanOrEqual(c.r + BALL.r - 1e-6);
      }
    }
  });
});

describe('the live, walked', () => {
  /** @param {object} [ctx] */
  const make = (ctx = {}) => {
    const scene = new THREE.Scene();
    const area = { bounds: { ...MARKET_BOUNDS }, colliders: MARKET_COLLIDERS.map((c) => ({ ...c })) };
    const bells = [];
    const shops = createMarketShops(area, { scene, ...ctx }, { bell: (l) => bells.push(l), figure: marketFigure });
    return { scene, area, shops, bells, cat: new THREE.Vector3(0, 0, 0) };
  };
  const frames = (m, n, move = () => {}) => { for (let i = 0; i < n; i++) { move(m.cat); m.shops.update(1 / 30, i / 30, m.cat, null, {}); } };

  it('draws the three doorways at the start and builds a room only as she comes near', () => {
    const m = make();
    expect(m.scene.children.map((c) => c.name)).toEqual(SHOPS.map((s) => `marketShopFront:${s.id}`));
    m.cat.set(0, 0, 10);
    frames(m, 2);
    expect(m.shops.rooms.size).toBe(0);
    m.cat.set(SHOPS[0].door.x, 0, -15);
    frames(m, 2);
    expect([...m.shops.rooms.keys()]).toEqual(['bakery']);
    expect(m.shops.rooms.get('bakery').group.visible).toBe(false);
  });

  it('puts her in through a door, swaps the room\'s bounds and colliders in, and puts them back when she walks out', () => {
    const m = make();
    const squareBounds = m.area.bounds, squareColliders = m.area.colliders;
    const shop = SHOPS[1];
    m.cat.set(shop.door.x, 0, -19.5);
    frames(m, 60, (c) => { if (!m.shops.inside) c.z -= 0.04; }); // walks north onto the mat
    expect(m.shops.inside).toBe('wool');
    expect(m.cat.x).toBeCloseTo(shop.room.x, 0);
    expect(m.cat.z).toBeCloseTo(shop.room.z + IN_AT.z, 1);
    expect(m.area.bounds).toEqual(roomBounds(shop));
    expect(m.area.colliders).toEqual(roomColliders(shop));
    expect(m.shops.rooms.get('wool').group.visible).toBe(true);
    expect(m.bells.length).toBe(1);
    // she does not go straight back out
    frames(m, 5);
    expect(m.shops.inside).toBe('wool');
    // walks to the room's door
    frames(m, 200, (c) => { if (m.shops.inside) c.z += 0.03; });
    expect(m.shops.inside).toBeNull();
    expect(m.area.bounds).toBe(squareBounds);
    expect(m.area.colliders).toBe(squareColliders);
    expect(m.cat.z).toBeCloseTo(OUT_AT.z, 1);
    expect(Math.abs(m.cat.x - shop.door.x)).toBeLessThan(0.5);
    expect(m.shops.rooms.get('wool').group.visible).toBe(false);
    expect(m.bells.length).toBe(2);
    // and the mat does not catch her at once on the way back
    frames(m, 10);
    expect(m.shops.inside).toBeNull();
  });

  it('does not take a cat that is perched or in the air', () => {
    const m = make();
    const shop = SHOPS[0];
    m.cat.set(shop.door.x, 1.2, DOOR_ZONE.z - 0.1);
    frames(m, 40);
    expect(m.shops.inside).toBeNull();
    m.cat.set(shop.door.x, 0, DOOR_ZONE.z - 0.1);
    m.shops.update(1 / 30, 0, m.cat, null, { perched: true });
    expect(m.shops.inside).toBeNull();
  });

  it('rolls the wool she pushes, and warms the nook while she rests in it', () => {
    const m = make();
    const shop = SHOPS[1];
    m.cat.set(shop.door.x, 0, -19.5);
    frames(m, 60, (c) => { if (!m.shops.inside) c.z -= 0.04; });
    const room = m.shops.rooms.get('wool');
    const b0 = { ...room.balls[0] };
    m.cat.set(b0.x - 0.3, 0, b0.z);
    frames(m, 30, (c) => { c.x += 0.03; });
    expect(Math.hypot(room.balls[0].x - b0.x, room.balls[0].z - b0.z)).toBeGreaterThan(0.2);
    m.cat.set(shop.room.x + shop.nap.x, 0, shop.room.z + shop.nap.z);
    frames(m, 120);
    expect(room.parts.napGlow.material.opacity).toBeGreaterThan(0.2);
  });

  it('puts the square back and frees the rooms when the walk ends inside a shop', () => {
    const m = make();
    const squareBounds = m.area.bounds;
    const shop = SHOPS[2];
    m.cat.set(shop.door.x, 0, -19.5);
    frames(m, 60, (c) => { if (!m.shops.inside) c.z -= 0.04; });
    expect(m.shops.inside).toBe('dairy');
    m.shops.dispose();
    expect(m.area.bounds).toBe(squareBounds);
    expect(m.scene.children.length).toBe(0);
    m.shops.dispose(); // twice is harmless
  });

  it('puts the camera inside the room on her first frame in, and looks at her', () => {
    const m = make();
    const camera = new THREE.PerspectiveCamera();
    const shop = SHOPS[0];
    m.cat.set(shop.door.x, 0, -19.5);
    for (let i = 0; i < 60; i++) {
      m.cat.z -= 0.04;
      camera.position.set(m.cat.x, m.cat.y + 3, m.cat.z + 4.4); // the player's own camera, from where she is
      m.shops.update(1 / 30, i / 30, m.cat, camera, {});
      if (m.shops.inside) break;
    }
    expect(m.shops.inside).toBe('bakery');
    expect(Math.abs(camera.position.x - shop.room.x)).toBeLessThan(ROOM.halfX);
    expect(camera.position.z).toBeLessThan(shop.room.z + ROOM.camSouth + 0.01);
    expect(camera.position.y).toBeGreaterThan(1);
  });
});

describe('the switch', () => {
  it('fetches nothing of the shops without ?shops=1', async () => {
    await loadMarketStages();
    expect(ST.shops).toBeUndefined();
  });
});
