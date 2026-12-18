// The Great Wall contract (slice 1, the layout): every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Design: docs/superpowers/specs/2026-12-09-great-wall-design.md section 11, tests 1 (the never-stuck flood), 3 (parapet containment) and 6 (the camera). Pure Node.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/greatwallplan.js');
const { build } = await import('../src/world/greatwall.js');
const { isWalkableAt, createPlayer, PITCH_MAX } = await import('../src/player.js');
const { CAT_RADIUS } = await import('../src/playermove.js');
const { createGreatwallLife } = await import('../src/world/greatwalllife.js');
const { cameraOffset } = await import('../src/catcam.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const area = build(new THREE.Scene());
const ground = area.ground;
const STEP = 0.5;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z) && ground.y(x, z) > P.PIT + 0.5;
const onDeck = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(z - P.DECK.z) <= P.DECK.w / 2 && Math.abs(ground.y(x, z) - P.deckY(x)) < 1e-6;

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a rim of 0.3 m or more is a wall in both directions). */
function flood() {
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1, nz = Math.round((maxZ - minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [minX + i * STEP, minZ + j * STEP];
  const si = Math.round((area.spawn.x - minX) / STEP), sj = Math.round((area.spawn.z - minZ) / STEP);
  expect(standable(...at(si, sj)), 'the spawn is free').toBe(true);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [px, pz] = at(p, q);
      if (!standable(px, pz) || !ground.canStep(x, z, px, pz)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); cells.push({ x, z, free: standable(x, z), reached: seen[i * nz + j] === 1 }); }
  const reachesWithin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => cells.some((c) => c.reached && Math.hypot(c.x - x, c.z - z) <= r);
  return { cells, reachesWithin };
}

describe('The Great Wall: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.GREATWALL_NAME).toBe('The Great Wall');
    expect(P.GREATWALL_SPAWN.x).toBeGreaterThan(P.GREATWALL_BOUNDS.minX);
    expect(P.GREATWALL_SPAWN.x).toBeLessThan(P.GREATWALL_BOUNDS.maxX);
    expect(P.GREATWALL_SPAWN.z).toBeGreaterThan(P.GREATWALL_BOUNDS.minZ);
    expect(P.GREATWALL_SPAWN.z).toBeLessThan(P.GREATWALL_BOUNDS.maxZ);
  });
  it('is a dev-switch place: ?greatwall=1 only, and the walk gets its ground, colliders and a life', () => {
    expect(DEV_WORLD_IDS).toContain('greatwall');
    expect(area.ground.flat).toBe(false);
    expect(area.colliders.length).toBeGreaterThan(100);
    expect(area.pois.length).toBeGreaterThan(0);
    expect(typeof area.life).toBe('function');
  });
  it('every stair is no steeper than 1 in 3 and the whole ground is finite', async () => {
    const { validateGround } = await import('../src/ground.js');
    expect(validateGround(P.greatwallGroundSpec())).toEqual([]);
  });
});

describe('The Great Wall: she is never stuck (design test 1)', () => {
  const f = flood();
  it('every free spot in the place can be walked to from the spawn (and so back: a step is the same both ways)', () => {
    const lost = f.cells.filter((c) => c.free && !c.reached);
    expect(lost.slice(0, 5), `${lost.length} free spots not reachable`).toEqual([]);
  });
  it('the Gate stair, the whole deck, each tower stair and platform, the court and its pond edge are all reached', () => {
    expect(f.reachesWithin(P.GATE.x, P.GATE.zFoot - 1, 0.6)).toBe(true);
    expect(f.reachesWithin(P.GATE.x, P.GATE.zHead + 1, 0.6)).toBe(true);
    for (let x = P.RIDGE.x0 + 2; x <= P.RIDGE.x1 - 2; x += 4) expect(f.reachesWithin(x, P.DECK.z, 0.6), `the deck at x ${x}`).toBe(true);
    for (const cx of P.TOWER_XS) {
      const c = P.platformCentre(cx);
      expect(f.reachesWithin(cx, P.TOWER.zFoot + 2, 0.6), `tower ${cx}: the stair's foot`).toBe(true);
      expect(f.reachesWithin(cx, P.TOWER.zHead - 1, 0.6), `tower ${cx}: the stair's head`).toBe(true);
      expect(f.reachesWithin(c.x, c.z + 1, 0.6), `tower ${cx}: the platform`).toBe(true);
      expect(Math.abs(ground.y(c.x, c.z + 1) - P.platformY(cx))).toBeLessThan(1e-6);
    }
    expect(f.reachesWithin(P.COURT.pond.x, P.COURT.pond.z + P.COURT.pond.r + 0.8, 0.6)).toBe(true);
    expect(f.reachesWithin(P.COURT.bench.x, P.COURT.bench.z + 1.2, 0.6)).toBe(true);
    for (const p of area.pois) expect(f.reachesWithin(p.x, p.z, 1.2), `the place of interest at ${p.x}, ${p.z}`).toBe(true);
  });
  it('the parapet line is closed: all she reaches on the deck is inside the parapets, and nothing but a stair leads off it', () => {
    const reachedDeck = f.cells.filter((c) => c.reached && onDeck(c.x, c.z));
    expect(reachedDeck.length).toBeGreaterThan(300);
    const atStair = (/** @type {number} */ x) => [P.GATE.x, ...P.TOWER_XS].some((s) => Math.abs(x - s) <= 2.3); // the deck's south parapet opens there, onto a stair
    for (const c of reachedDeck.filter((d) => !atStair(d.x))) expect(Math.abs(c.z - P.DECK.z), `deck cell ${c.x}, ${c.z}`).toBeLessThanOrEqual(P.DECK.w / 2 - 0.9);
    // north of the wall nothing is walkable at all; south of it, nothing is reached higher than the shoulder except the stairs and platforms
    expect(f.cells.filter((c) => c.reached && c.z < P.DECK.z - P.DECK.w / 2)).toEqual([]);
    const high = f.cells.filter((c) => c.reached && !onDeck(c.x, c.z) && ground.y(c.x, c.z) > P.shoulderY(c.x) + 0.5);
    for (const c of high) {
      const gate = Math.abs(c.x - P.GATE.x) <= P.GATE.w / 2 + 0.01 && c.z <= P.GATE.zFoot && c.z >= P.GATE.zHead;
      const towers = P.TOWER_XS.some((cx) => Math.abs(c.x - cx) <= P.TOWER.platW / 2 + 0.01 && c.z >= P.TOWER.zFoot && c.z <= P.TOWER.platZ1);
      expect(gate || towers, `a raised cell off the stairs at ${c.x}, ${c.z}`).toBe(true);
    }
  });
});

describe('The Great Wall: the parapets are high and never a gap (design test 3)', () => {
  it('the parapets are 1.3 m high, the platform parapets too, and the stair is the only break in a deck parapet', () => {
    expect(P.DECK.parapetH).toBeGreaterThanOrEqual(1.3);
    expect(P.TOWER.parapetH).toBeGreaterThanOrEqual(1.3);
    for (const z of P.PARAPET_Z) {
      const xs = P.parapetColliders().filter((c) => Math.abs(c.z - z) < 1e-9).map((c) => c.x).sort((a, b) => a - b);
      const gaps = [];
      for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] - 2 * P.PARAPET_R > 2 * CAT_RADIUS - 0.2) gaps.push([xs[i - 1], xs[i]]);
      if (z < P.DECK.z) expect(gaps, 'the north parapet has no gap').toEqual([]);
      else {
        const stairs = [P.GATE.x, ...P.TOWER_XS];
        expect(gaps).toHaveLength(stairs.length);
        gaps.forEach(([a, b], i) => { expect(a).toBeLessThan(stairs[i]); expect(b).toBeGreaterThan(stairs[i]); });
      }
    }
  });
  it('pushed at every heading for 5 s at full speed from every module of the deck, she never leaves it (but for the stairs)', () => {
    const SPEED = 6, DT = 1 / 20;
    const stairXs = [P.GATE.x, ...P.TOWER_XS];
    const stepTo = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ nx, /** @type {number} */ nz) => {
      for (const [x, z] of [[nx, nz], [nx, p.z], [p.x, nz]]) if (standable(x, z) && ground.canStep(p.x, p.z, x, z)) { p.x = x; p.z = z; return; }
    };
    let runs = 0;
    for (let x = P.RIDGE.x0 + 2; x < P.RIDGE.x1; x += 4) {
      if (stairXs.some((s) => Math.abs(s - x) < 4.5)) continue; // beside a stair she may rightly walk off onto it
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, p = { x, z: P.DECK.z };
        for (let t = 0; t < 5; t += DT) {
          stepTo(p, p.x + Math.cos(a) * SPEED * DT, p.z + Math.sin(a) * SPEED * DT);
          if (p.x > P.RIDGE.x1 - 1.5) break; // (the east end of the deck is its own closed end)
          expect(onDeck(p.x, p.z) || stairXs.some((s) => Math.abs(p.x - s) <= 2.3), `heading ${k} from x ${x}: ${p.x}, ${p.z}`).toBe(true);
        }
        runs++;
      }
    }
    expect(runs).toBeGreaterThan(200);
  });
});

describe('The Great Wall: the camera never looks straight down (design test 6)', () => {
  const harness = () => {
    const camera = new THREE.PerspectiveCamera();
    const player = createPlayer(camera, /** @type {any} */ ({ addEventListener() {} }));
    player.setAvatar(new THREE.Object3D(), 3);
    player.setReducedMotion(true);
    player.enable();
    return { camera, player };
  };
  it('with the Wall off the cap is the walk\'s 0.85 exactly; on, a stream of pitch-down input never goes below 0.45 and up is untouched; leaving gives 0.85 back', () => {
    expect(PITCH_MAX).toBe(0.85);
    expect(P.CAMERA_PITCH_MAX).toBe(0.45);
    const { camera, player } = harness();
    expect(player.pitchMax).toBe(0.85);
    player.addOrbit(0, 100000);
    const life = createGreatwallLife({ player: /** @type {any} */ (player) });
    expect(player.pitchMax).toBe(0.45);
    player.update(1 / 60);
    const capped = cameraOffset(0, 0.45);
    expect(camera.position.y).toBeCloseTo(capped.y, 6);
    for (let i = 0; i < 50; i++) { player.addOrbit(0, 5000); player.update(1 / 60); expect(camera.position.y).toBeLessThanOrEqual(capped.y + 1e-6); }
    player.addOrbit(0, -100000);
    player.update(1 / 60);
    expect(camera.position.y).toBeLessThan(capped.y);
    life.dispose();
    expect(player.pitchMax).toBe(0.85);
  });
  it('the cap is set only by this place\'s life (no other file lowers the walk\'s pitch for it) and the walk\'s constant is one line', () => {
    expect(readSource('src/world/greatwalllife.js')).toMatch(/player\.pitchMax = CAMERA_PITCH_MAX/);
    expect(readSource('src/player.js')).toMatch(/export const PITCH_MAX = 0\.85;/);
    expect(readSource('src/world/greatwall.js')).not.toMatch(/pitchMax/);
  });
});
