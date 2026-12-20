// Skyreach, slice 1 (the save-free glide prototype, docs/superpowers/specs/2026-12-09-skyreach-design.md sections 2, 7 and 10 test 1):
// the two cloud islands are walkable, sealed by a rim of puffs, and a cat can never be stuck on them; and a normal address cannot reach them.
// The never-stuck sweep floods both islands on a 0.25 m grid with the area's own colliders and bounds, using the game's own walkable test.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const P = await import('../src/world/skyreachplan.js');
const { build } = await import('../src/world/skyreach.js');
const { isWalkableAt, CAT_RADIUS } = await import('../src/player.js');
const { collidePass } = await import('../src/playermove.js');
const { skyreachOn, skyreachShortcut, skyreachArrive, setSkyreach } = await import('../src/skyreachflag.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { CATALOG } = await import('../src/progression.js');
const { bootPrefetch } = await import('../src/bootprefetch.js');
const { readSource } = await import('./helpers/readsrc.js');
const { areaShown } = await import('../src/edition.js');
const { setTele } = await import('../src/teleflag.js');

afterEach(() => { vi.unstubAllGlobals(); setSkyreach(null); });

const STEP = 0.25;
const area = build(new THREE.Scene());
const { minX, maxX, minZ, maxZ } = area.bounds;
const NX = Math.round((maxX - minX) / STEP) + 1;
const NZ = Math.round((maxZ - minZ) / STEP) + 1;
const cell = (/** @type {number} */ x, /** @type {number} */ z) => [Math.round((x - minX) / STEP), Math.round((z - minZ) / STEP)];
const free = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z);

/** Flood the walkable cells from a point: a Uint8Array over the whole bounds box. */
function flood(/** @type {{ x: number, z: number }} */ from) {
  const seen = new Uint8Array(NX * NZ);
  const [si, sj] = cell(from.x, from.z);
  expect(free(from.x, from.z), 'the flood start is walkable').toBe(true);
  const stack = [[si, sj]];
  seen[si * NZ + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di;
      const q = j + dj;
      if (p < 0 || q < 0 || p >= NX || q >= NZ || seen[p * NZ + q] || !free(minX + p * STEP, minZ + q * STEP)) continue;
      seen[p * NZ + q] = 1;
      stack.push([p, q]);
    }
  }
  const has = (/** @type {number} */ x, /** @type {number} */ z) => { const [i, j] = cell(x, z); return i >= 0 && j >= 0 && i < NX && j < NZ && seen[i * NZ + j] === 1; };
  return { seen, has };
}

const A = flood(P.SKYREACH_SPAWN);
const B = flood(P.SKYREACH_ARRIVE_B);

describe('the never-stuck sweep (spec section 10, test 1)', () => {
  it('every free point of both islands is reachable from that island\'s own start, and nothing outside the rims is', () => {
    let a = 0, b = 0, lost = 0, leaked = 0;
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NZ; j++) {
        const x = minX + i * STEP;
        const z = minZ + j * STEP;
        const inA = P.insideIsland(P.ISLAND_A, x, z);
        const inB = P.insideIsland(P.ISLAND_B, x, z);
        const k = i * NZ + j;
        if (A.seen[k]) { a++; if (!inA) leaked++; }
        if (B.seen[k]) { b++; if (!inB) leaked++; }
        if ((inA && free(x, z) && !A.seen[k]) || (inB && free(x, z) && !B.seen[k])) lost++;
      }
    }
    expect(lost, 'free cells of an island the flood cannot reach (pockets)').toBe(0);
    expect(leaked, 'reachable cells outside the island they belong to (a gap in the rim)').toBe(0);
    expect(a).toBeGreaterThan(8000); // about 650 m2 of grass less the rim, 16 cells a square metre
    expect(b).toBeGreaterThan(2000);
  });

  it('the two islands are not joined: the gap between them cannot be walked (only the glide, in slice 2, crosses it)', () => {
    for (let k = 0; k < A.seen.length; k++) expect(A.seen[k] && B.seen[k]).toBeFalsy();
    expect(A.has(P.PAD_B.x, P.PAD_B.z)).toBe(false);
    expect(B.has(P.PAD_A.x, P.PAD_A.z)).toBe(false);
  });

  it('each pad (its centre and its whole edge), the bell spot, every hop-off spot, the flower spots and both starts are free and reachable on their own island', () => {
    const on = (/** @type {string} */ id) => (id === 'A' ? A : B);
    for (const pad of P.PADS) {
      const f = on(pad.island);
      expect(f.has(pad.x, pad.z), pad.id).toBe(true);
      for (let a = 0; a < 16; a++) expect(f.has(pad.x + Math.cos(a * Math.PI / 8) * pad.r, pad.z + Math.sin(a * Math.PI / 8) * pad.r), `${pad.id} edge ${a}`).toBe(true);
    }
    for (const h of P.HOP_OFFS) expect(on(h.island).has(h.x, h.z), h.id).toBe(true);
    for (const f of P.FLOWER_SPOTS) expect(A.has(f.x, f.z), f.id).toBe(true);
    expect(B.has(P.BELL_SPOT.x, P.BELL_SPOT.z)).toBe(true);
    expect(A.has(P.SKYREACH_SPAWN.x, P.SKYREACH_SPAWN.z)).toBe(true);
    expect(B.has(P.SKYREACH_ARRIVE_B.x, P.SKYREACH_ARRIVE_B.z)).toBe(true);
  });

  it('nothing walkable lies inside a collider, and everything walkable is inside the bounds', () => {
    for (const set of [A, B]) {
      for (let i = 0; i < NX; i++) {
        for (let j = 0; j < NZ; j++) {
          if (!set.seen[i * NZ + j]) continue;
          const x = minX + i * STEP;
          const z = minZ + j * STEP;
          expect(x >= minX && x <= maxX && z >= minZ && z <= maxZ).toBe(true);
          for (const c of area.colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + CAT_RADIUS) throw new Error(`walkable cell inside a collider at ${x}, ${z}`);
        }
      }
    }
  });

  it('pressing into the rim from inside eases her back: after 8 s of walking straight at it, at 72 headings round each island, she is still on her island', () => {
    for (const isl of P.ISLANDS) {
      for (let n = 0; n < 72; n++) {
        const ang = (n / 72) * Math.PI * 2;
        const dir = { x: Math.cos(ang), z: Math.sin(ang) };
        // start well inside, then walk outward at her pace (about 6 m/s, 60 frames/s) through the collider pass the walk uses
        const avatar = { position: new THREE.Vector3(isl.x + dir.x * isl.rx * 0.5, 0, isl.z + dir.z * isl.rz * 0.5) };
        const velocity = new THREE.Vector3(dir.x * 6, 0, dir.z * 6);
        for (let f = 0; f < 480; f++) {
          avatar.position.x += velocity.x / 60;
          avatar.position.z += velocity.z / 60;
          collidePass(avatar, velocity, 0, area.colliders, area.bounds, [], [], null);
          expect(P.insideIsland(isl, avatar.position.x, avatar.position.z), `island ${isl.id}, heading ${n}, frame ${f}`).toBe(true);
        }
        // eased back to the puffs' own edge (the push puts her exactly c.r + CAT_RADIUS away, so allow float rounding)
        for (const c of area.colliders) expect(Math.hypot(avatar.position.x - c.x, avatar.position.z - c.z), `island ${isl.id}, heading ${n} ends clear of the rim`).toBeGreaterThan(c.r + CAT_RADIUS - 1e-6);
      }
    }
  });
});

describe('the plan\'s sizes (spec section 2)', () => {
  it('island A is about 32 x 26 m, ledge B about 18 x 14 m, and the pads are 18 m apart on the same line at the same height', () => {
    expect([P.ISLAND_A.rx * 2, P.ISLAND_A.rz * 2]).toEqual([32, 26]);
    expect([P.ISLAND_B.rx * 2, P.ISLAND_B.rz * 2]).toEqual([18, 14]);
    expect(P.PAD_B.x - P.PAD_A.x).toBeCloseTo(P.PAD_GAP, 6);
    expect(P.PAD_B.z).toBe(P.PAD_A.z);
    expect(P.PAD_A.r).toBe(2.2);
  });
  it('the rim\'s puffs are closer together than a cat is wide, so the ring has no gap, and there are three flowers', () => {
    expect(P.PUFF_SPACING + 0.05).toBeLessThan(P.PUFF_R_MIN * 2);
    expect(P.FLOWER_SPOTS).toHaveLength(3);
    expect(area.colliders.length).toBe(P.SKYREACH_COLLIDERS.length);
  });
  it('the arrival the address flag hands the walk is the plan\'s own ledge-B arrival', () => {
    vi.stubGlobal('location', { search: '?skyreach=b' });
    expect(skyreachArrive()).toEqual(P.SKYREACH_ARRIVE_B);
    vi.stubGlobal('location', { search: '?skyreach=1' });
    expect(skyreachArrive()).toBeNull();
  });
  it('the place builds the area data the walk needs: a name, flat ground (no height field), no water, no goals, and a sea far below', () => {
    expect(area.name).toBe('Skyreach');
    expect(area.waters).toBeUndefined();
    expect(area.heightAt).toBeUndefined();
    expect(area.spawn).toEqual(P.SKYREACH_SPAWN);
    const scene = new THREE.Scene();
    build(scene);
    const sea = scene.getObjectByName('skyreach:sea');
    expect(sea?.position.y).toBe(P.SEA_Y);
    expect(P.SEA_Y).toBeLessThan(-10);
  });
});

describe('the switch: off unless ?skyreach=1, and no table offers the place', () => {
  it('off on a normal address, in a node test, and on every other value; on for =1 (and =b, ledge B)', () => {
    for (const search of ['', '?moon=1', '?skyreach=0', '?skyreach=', '?skyreach=true', '?skyreach=2']) {
      vi.stubGlobal('location', { search });
      expect(skyreachShortcut(), search).toBe(false);
    }
    vi.unstubAllGlobals();
    expect(skyreachShortcut()).toBe(false);
    vi.stubGlobal('location', { search: '?skyreach=1' });
    expect(skyreachShortcut()).toBe(true);
    vi.stubGlobal('location', { search: '?skyreach=b' });
    expect(skyreachShortcut()).toBe(true);
  });
  it('the boot prefetch only fetches it for ?skyreach=1', () => {
    const asked = (/** @type {string} */ search) => {
      vi.stubGlobal('location', { search });
      /** @type {string[]} */ const ids = [];
      bootPrefetch({ prefetch: (id) => ids.push(id) }, /** @type {any} */ ({ area: 'neighborhood' }), CATALOG);
      return ids;
    };
    expect(asked('')).toEqual(['neighborhood', 'den']);
    expect(asked('?skyreach=1')).toEqual(['neighborhood', 'den', 'skyreach']);
  });
  it('is on the maps only behind its switch (the map step, test/skyreach.map.test.js), and in no save table or place list of the save', async () => {
    expect(CATALOG.areas.skyreach.flag).toBe('skyreach');
    const { defaultState } = await import('../src/progsanitize.js');
    expect(defaultState().walks.skyreach).toBe(0); // its id is reserved in the save (src/reservedplaces.js, save format 14)
    expect(typeof AREA_LOADERS.skyreach).toBe('function');
    for (const file of ['src/worldmap.js', 'src/territories.js', 'src/progsanitize.js', 'src/placestory/save.js', 'src/placestory/list.js', 'src/jobs/jobflag.js', 'src/gateways.js']) {
      expect(readSource(file), file).not.toMatch(/skyreach/i);
    }
  });
  it('adds no save key of its own: no save-format or saved-key file mentions it', () => {
    for (const file of ['src/saveformat.js', 'test/fixtures/save-keys.json']) expect(readSource(file), file).not.toMatch(/skyreach/i);
  });
});

describe('Skyreach: the switch (on for everyone; ?skyreach=0 turns it off)', () => {
  const at = (/** @type {string} */ search) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search })); };
  afterEach(() => { delete (/** @type {any} */ (globalThis)).location; setSkyreach(null); });
  it('on by default in a browser-like address; ?skyreach=0 turns it off; no address bar (node) stays off', () => {
    at(''); expect(skyreachOn()).toBe(true);
    at('?skyreach=1'); expect(skyreachOn()).toBe(true);
    at('?skyreach=0'); expect(skyreachOn()).toBe(false);
    delete (/** @type {any} */ (globalThis)).location; expect(skyreachOn()).toBe(false);
  });
  it('a forced value (setSkyreach) wins over the address bar, both ways', () => {
    at(''); setSkyreach(false); expect(skyreachOn()).toBe(false);
    at('?skyreach=0'); setSkyreach(true); expect(skyreachOn()).toBe(true);
  });
  it('the catalog row follows the switch (its gate needs the gates switch on)', () => {
    setTele(true);
    setSkyreach(true); expect(areaShown(CATALOG.areas.skyreach)).toBe(true);
    setSkyreach(false); expect(areaShown(CATALOG.areas.skyreach)).toBe(false);
  });
});
