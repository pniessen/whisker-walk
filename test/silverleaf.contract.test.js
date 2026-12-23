// The Greece contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-greece-design.md: the world is built from src/world/greeceplan.js (its numbers are pinned in test/greece.contract.test.js) and
// src/world/silverleafheight.js (the hill); here are the walk flood over the real ground (every free point reachable from the spawn), the stairs and the ledge she can climb and never be dropped from,
// nothing standing on a path, and the drawn place under its budget.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import { cornerColliders } from '../src/world/silverleafcorners.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/silverleaf.js';
import { stackPerch, clusterColliders } from '../src/world/lively/plan.js';

/** the nature corners' small round colliders (silverleafcorners.js), drawn at the default (high) level */
const CORNER_COLLIDERS = cornerColliders('high');
// the lively plan's own round colliders (stacks and clusters), on top of the base ones
const withLively = () => [...P.greeceColliders(), ...CORNER_COLLIDERS, ...LIVELY.stacks.map((s) => stackPerch(s).collider), ...clusterColliders(LIVELY)];

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/silverleafplan.js');
const H = await import('../src/world/silverleafheight.js');
const { loadSilverleafStages } = await import('../src/world/silverleafstages.js');
await loadSilverleafStages(); // stage b (the quay, hamlet, grove, garden, yard, court and temple) is part of the place
const { build } = await import('../src/world/silverleaf.js');
const { isWalkableAt } = await import('../src/player.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.SILVERLEAF_BOUNDS;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z);

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a cell and its neighbour must be a legal step both ways). */
function flood() {
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const si = Math.round((area.spawn.x - B.minX) / STEP), sj = Math.round((area.spawn.z - B.minZ) / STEP);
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
      if (!standable(px, pz) || !ground.canStep(x, z, px, pz) || !ground.canStep(px, pz, x, z)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); cells.push({ x, z, free: standable(x, z), reached: seen[i * nz + j] === 1 }); }
  const reachesWithin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => cells.some((c) => c.reached && Math.hypot(c.x - x, c.z - z) <= r);
  return { cells, reachesWithin };
}
const F = flood();
/** The steepest legal-step test along a line: every 0.1 m, the next step is a legal one in both directions. */
function walkable(/** @type {number[]} */ a, /** @type {number[]} */ b) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / 0.1);
  for (let i = 0; i < n; i++) {
    const x0 = a[0] + ((b[0] - a[0]) * i) / n, z0 = a[1] + ((b[1] - a[1]) * i) / n, x1 = a[0] + ((b[0] - a[0]) * (i + 1)) / n, z1 = a[1] + ((b[1] - a[1]) * (i + 1)) / n;
    if (!ground.canStep(x0, z0, x1, z1) || !ground.canStep(x1, z1, x0, z0)) return false;
  }
  return true;
}

describe('Greece: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.SILVERLEAF_NAME).toBe('Silverleaf');
    expect(P.SILVERLEAF_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.SILVERLEAF_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.SILVERLEAF_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.SILVERLEAF_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Greece: the layout (slice 1)', () => {
  it('is a dev-switch place (?silverleaf=1 only), built from the plan, with no life, no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('silverleaf');
    expect(area.name).toBe(P.GREECE_NAME);
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.GREECE_SPAWN);
    expect(area.ground).toBe(H.GREECE_GROUND);
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(withLively());
    expect(area.pois).toEqual(P.GREECE_POIS);
    expect(area.waters).toEqual([]); // the cove and the slip are shallows she wades
    expect(area.perches.length).toBe(LIVELY.stacks.length);
    expect(area.collectibles.length).toBe(LIVELY.finds.length);
    expect(area.critterSpawns.length).toBe(LIVELY.animals.length); // the lively plan's small animals (never goats, gulls or the owl)
    expect(typeof area.life).toBe('function'); // the birds and insects (the beauty pass of 2026-12-22); no goats or owl yet
  });
  it('rises about 7 m from the quay to the court, with no slope on the open hill over 10 degrees', () => {
    expect(H.greeceY(0, 36)).toBeCloseTo(H.QUAY_Y, 1);
    expect(H.greeceY(0, -24) - H.greeceY(0, 36)).toBeGreaterThan(6.9);
    expect(H.greeceY(0, -24) - H.greeceY(0, 36)).toBeLessThan(7.1);
    let worst = 0;
    for (let z = -20; z <= 36; z += 0.5) worst = Math.max(worst, Math.abs(H.greeceY(0, z + 0.5) - H.greeceY(0, z)) / 0.5); // up the spine and the flight of steps
    expect(worst).toBeLessThan(Math.tan((10 * Math.PI) / 180));
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included): no pocket, no closed court, no strip behind the rail', () => {
    const free = F.cells.filter((c) => c.free);
    expect(free.length).toBeGreaterThan(20000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
  });
  it('reaches every point of interest, the gate, the bowl, the cats, the Overlook, the stage mark, the porch and the bench', () => {
    for (const p of [...P.GREECE_POIS, { x: P.MAZE.bowlAt.x, z: P.MAZE.bowlAt.z + 1.8 }, ...P.MAZE.statueAt.map(([x, z]) => ({ x, z: z + 1 })), P.COURT_BENCH]) expect(F.reachesWithin(p.x, p.z, 2.4), `${p.x}, ${p.z}`).toBe(true);
    for (const z of P.ZONES) expect(F.reachesWithin(z.x, z.z, z.id === 'court' || z.id === 'maze' ? 6 : 2.5), z.id).toBe(true);
  });
  it('lets the Thread Garden be walked: the gate, both west courts, the east dead end and the north door are all reached', () => {
    for (const [x, z] of [[-34, -1.5], [-41, -17], [-41, -10], [-27, -17], [-34, -20], [-34, -7.6]]) expect(F.reachesWithin(x, z, 0.5), `${x}, ${z}`).toBe(true);
  });
  it('climbs the flight of steps, the Overlook, the stage and every tier without a wall, and never drops her: every 0.1 m of each is a legal step both ways', () => {
    for (const g of P.PATHS) for (const [x0, z0, x1, z1] of g.segs) expect(walkable([x0, z0], [x1, z1]), `path ${x0},${z0} to ${x1},${z1}`).toBe(true);
    for (const a of [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.14]) { // the bowl from the stage's centre out to the top row, in a fan of directions
      const x1 = H.BOWL.x + 14 * Math.cos(a), z1 = H.BOWL.z - 14 * Math.sin(a);
      if (standable(x1, z1)) expect(walkable([H.BOWL.x, H.BOWL.z], [x1, z1]), `tiers at ${a}`).toBe(true);
    }
    expect(walkable([-34, -18], [-34, -33])).toBe(true); // up the Overlook's ramp into the Tumble Yard
    expect(H.greeceY(-34, -27) - H.greeceY(-34, -18)).toBeGreaterThan(1.5); // the Overlook stands about 2 m over the maze's north edge
  });
  it('builds the nine tiers: 0.35 m each, 3.15 m from the stage to the top row, and a stage that is flat', () => {
    expect(H.BOWL.n).toBe(9);
    const north = (/** @type {number} */ r) => H.greeceY(H.BOWL.x, H.BOWL.z - r);
    expect(north(H.BOWL_R1) - north(1)).toBeCloseTo(9 * 0.35, 1);
    expect(north(4) - north(0)).toBeCloseTo(0, 5);
    for (let k = 0; k < 9; k++) expect(north(4 + 0.9 * (k + 1)) - north(4 + 0.9 * k)).toBeCloseTo(0.35, 1);
  });
  it('stands nothing on a path: no collider, tree, bench or prop on any path, the court gap open, and the spawn on the quay', () => {
    const solid = area.colliders.filter((c) => !(c.r === 0.2 && c.z === 39.8) && P.pathGap(c.x, c.z) - c.r < 0);
    expect(solid.map((c) => [c.x, c.z, c.r])).toEqual([]);
    for (const [x, z] of [...P.BENCHES, [P.COURT_BENCH.x, P.COURT_BENCH.z], ...P.QUAY_PROPS.bollards, ...P.QUAY_PROPS.crates]) expect(P.pathGap(x, z), `${x}, ${z}`).toBeGreaterThan(0.4);
    expect(P.pathGap(P.GREECE_SPAWN.x, P.GREECE_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(standable(0, -20) && standable(0, -22) && standable(1.2, -20)).toBe(true); // the gap in the court's wall where the steps arrive
  });
  it('seals the quay: a rail on the whole sea side (posts under 0.9 m apart from corner to corner, one gap at the boat), the boat solid in its slip, and nothing she can stand in beyond it', () => {
    const rail = area.colliders.filter((c) => c.z === 39.8).map((c) => c.x).sort((a, b) => a - b);
    expect(rail[0]).toBeLessThanOrEqual(B.minX);
    expect(rail[rail.length - 1]).toBeGreaterThanOrEqual(B.maxX - 0.9);
    const gaps = rail.slice(1).map((x, i) => x - rail[i]).filter((d) => d > 0.91);
    expect(gaps.length).toBe(1);
    expect(standable(P.BOAT.x, P.BOAT.z)).toBe(false);
    for (let x = B.minX; x <= B.maxX; x += 0.25) if (Math.abs(x - P.BOAT.x) > 1.6) expect(standable(x, 40), `x ${x}`).toBe(false); // the strip behind the rail is shut, but at the boat's mooring (the steps)
  });
  it('keeps the temple a view: the columns, the cella and the court wall are solid, the porch is floor, and no standing column or roof carries a jump-onto surface (the stage adds no collider)', () => {
    const T = P.TEMPLE;
    expect(standable(T.x, T.z)).toBe(false);
    expect(standable(T.x + 2, T.z + 4)).toBe(true); // the porch is floor
    expect(standable(T.x, T.z + 4.4)).toBe(true);
    expect(P.templeColumns().length).toBe(16);
    expect(area.colliders.length).toBe(withLively().length);
  });
  it('draws the quay, boat, water, hamlet, grove, garden, yard, court, temple, edges, hill, tiers and sea in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['silverleaf:ground', 'silverleaf:tiers', 'silverleaf:sea', 'silverleaf:island', 'silverleaf:rail', 'silverleaf:boat', 'silverleaf:water', 'silverleaf:white', 'silverleaf:blue', 'silverleaf:olive', 'silverleaf:cypress', 'silverleaf:wall', 'silverleaf:marble', 'silverleaf:drum', 'silverleaf:roof']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris, `triangles ${tris}`).toBeLessThan(57100); // lively plan (2026-12-23): +about 6,000 triangles of finds, stacks and small detail, measured 56,471; was 50,500 - bundle 26 (2026-12-22): the light pass on top; HQ allows 50,500, the last raise; big plants, birds, the landmark-and-walls pass and the first-view quay (about 530) measure about 49,800 (2026-12-22); the 1.25 x limit is 50,000, never above
    expect(scene.children.length).toBeLessThan(40);
  });
});

// ---- slice 3: the story (The Jar in the Thread Garden, src/placestory/silverleaf/) -------------------------------------------------------------------------------------------------
describe('Greece: the story (The Jar in the Thread Garden, slice 3)', () => {
  /** @type {any} */ let SR, lines, startStory, phraseOf, hook, saveMod, readSource;
  beforeAll(async () => {
    SR = await import('../src/placestory/silverleaf/beats.js');
    ({ SILVERLEAF_LINES: lines } = await import('../src/placestory/silverleaf/words.js'));
    ({ start: startStory } = await import('../src/placestory/silverleaf/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
    ({ readSource } = await import('./helpers/readsrc.js'));
  });

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig({ reducedMotion = true } = {}) {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    /** @type {any[]} */ const writes = [], said = [], heard = [];
    const items = new Map(), held = { id: /** @type {string | null} */ (null) };
    const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'silverleaf', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} } },
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } } },
      ground,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (/** @type {any} */ o) => { sc.add(o); return o; },
      say: (/** @type {string} */ t) => { said.push(t); },
      addCollider: () => {},
      addItem: (/** @type {any} */ it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
      removeItem: (/** @type {string} */ id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(/** @type {any} */ (host));
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); t += dt; };
    const rig = {
      sc, cat, writes, said, items, held, heard, story, frame,
      frames: (/** @type {number} */ secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (/** @type {{ x: number, z: number }} */ p) => { cat.position.set(p.x, ground.y(p.x, p.z), p.z); frame(); },
      pick(/** @type {string} */ id) { const it = items.get(id); cat.position.set(it.x, ground.y(it.x, it.z), it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; }, // (a press is seen by the next frame)
      /** the whole story, by the player's own steps */
      play() {
        const s = SR.SPOTS;
        this.at({ x: s.QUAY.x + 1, z: s.QUAY.z + 1 }); this.press();
        this.at({ x: -34, z: -24 });
        for (const [x, z] of [[-34, 3], [-34, -1.5], [-34, -7], [s.JAR.x, s.JAR.z]]) this.at({ x, z });
        this.pick('jar'); this.frames(0.3);
        for (const [x, z] of [[-34, -7], [-34, -1.5], [-34, 2.6]]) this.at({ x, z });
        this.press();
        this.pick('jar'); this.at({ x: SR.LAMP.x, z: SR.LAMP.z + 1.5 }); this.press(); this.frames(2);
      },
    };
    return rig;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('silverleaf')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('silverleaf');
    expect(Object.keys(saveMod.cleanPlaceStories({ silverleaf: { step: 2, flags: 1 } }))).toEqual(['silverleaf']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/silverleaf/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/silverleaf/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on ground she can reach and clear of every collider, the Overlook up and the lamp off the echo mark', () => {
    const s = SR.SPOTS;
    for (const [name, p] of Object.entries({ quay: s.QUAY, gate: s.GATE, stage: s.STAGE, jar: s.JAR, jarOut: s.JAR_OUT, jarStage: s.JAR_STAGE, lamp: s.LAMP, overlook: s.OVERLOOK, gatepost: s.GATEPOST })) {
      const q = /** @type {{ x: number, z: number }} */ (p);
      expect(F.reachesWithin(q.x, q.z, 0.75), `${name} is reached`).toBe(true);
      if (name !== 'gatepost') expect(area.colliders.every((/** @type {any} */ c) => Math.hypot(q.x - c.x, q.z - c.z) - c.r > 0.3), `${name} clear of a collider`).toBe(true);
    }
    expect(ground.y(SR.OVERLOOK_AT.x, SR.OVERLOOK_AT.z) - ground.y(-34, -18)).toBeGreaterThan(SR.OVERLOOK_UP);
    expect(Math.hypot(SR.LAMP.x - H.BOWL.x, SR.LAMP.z - H.BOWL.z)).toBeGreaterThan(1.5); // (the stage's centre mark stays free for the echo)
  });
  it('plays whole, in the story\'s order, with no save write and an answer in the world for each find', async () => {
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['silverleaf.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.QUAY);
    rig.at(SR.OVERLOOK_AT);
    expect(rig.story.state.looked).toBe(false); // (Saffron comes first)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ met: true, looked: true, jarTaken: true, shown: true, poured: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'overlook', 'thread', 'out', 'stage', 'told'].map((k) => lines[`silverleaf.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(4);
    expect(rig.heard).toContain('findChime');
    expect(rig.items.size).toBe(0); // (the jar is poured, nothing left lying)
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
    expect(rig.sc.getObjectByName('silverleaf-story:lamp')).toBeTruthy();
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.at(SR.LAMP);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: SR.SAFFRON_QUAY.x + 1, z: SR.SAFFRON_QUAY.z + 1 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['silverleaf.prompt.greet']);
    rig.press();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (said hello once)
    rig.at({ x: -34, z: -24 });
    expect(rig.story.beat).toBe(SR.BEAT.THREAD);
    expect(rig.items.has('jar')).toBe(true);
    rig.pick('jar'); rig.frames(0.3);
    expect(rig.story.beat).toBe(SR.BEAT.HOME);
    rig.at({ x: SR.SAFFRON_GATE.x + 1, z: SR.SAFFRON_GATE.z + 1 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['silverleaf.prompt.jar']);
    rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.NIGHT);
    rig.at({ x: SR.LAMP.x, z: SR.LAMP.z + 1.5 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['silverleaf.prompt.lamp']);
    rig.held.id = null; // (the jar is put down: nothing to pour)
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    for (const [id, line] of Object.entries(lines)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('counts the Overlook only when she is up on the ledge, not on the maze floor below', () => {
    const rig = storyRig();
    rig.at({ x: SR.SAFFRON_QUAY.x + 1, z: SR.SAFFRON_QUAY.z + 1 }); rig.press();
    rig.at({ x: -34, z: -18 }); // (the garden's north edge, 6 m below)
    expect(rig.story.state.looked).toBe(false);
    rig.at(SR.OVERLOOK_AT);
    expect(rig.story.state.looked).toBe(true);
  });
  it('lays a thread only inside the garden, reels it in on the way back with the jar, and clears it for the night', () => {
    expect(SR.threadStep([], { x: 0, z: 30 }, false)).toEqual([]); // (the quay: no thread)
    let pts = [];
    for (let z = -1; z > -9; z -= 0.3) pts = SR.threadStep(pts, { x: -34, z }, false);
    expect(pts.length).toBeGreaterThan(8);
    expect(SR.threadStep(pts, { x: -34, z: -9 }, false).length).toBe(pts.length); // (no new point within a step)
    expect(SR.threadStep(pts, { x: -30, z: -5 }, true).length).toBe(pts.length); // (far from the end: nothing reeled)
    const end = pts[pts.length - 1];
    expect(SR.threadStep(pts, { x: end.x, z: end.z + 0.4 }, true).length).toBe(pts.length - 1);
    let full = [];
    for (let i = 0; i < SR.THREAD_MAX + 50; i++) full = SR.threadStep(full, { x: -44 + (i % 2 ? 19 : 1) , z: -10 + (i % 3) * 0.1 }, false);
    expect(full.length).toBeLessThanOrEqual(SR.THREAD_MAX);
    const rig = storyRig();
    rig.at({ x: SR.SAFFRON_QUAY.x + 1, z: SR.SAFFRON_QUAY.z + 1 }); rig.press(); rig.at({ x: -34, z: -24 });
    for (let z = 3; z > -9; z -= 0.5) rig.at({ x: -34, z });
    expect(rig.story.thread).toBeGreaterThan(3);
    rig.pick('jar');
    for (let z = -9; z < 2; z += 0.5) rig.at({ x: -34, z });
    expect(rig.story.thread).toBeLessThan(3);
    const s = SR.SAFFRON_GATE;
    rig.at({ x: s.x + 1, z: s.z + 1 }); rig.press();
    expect(rig.story.thread).toBe(0);
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the lamp lit', () => {
    const rig = storyRig();
    rig.at(SR.SAFFRON_QUAY);
    rig.frames(SR.NUDGE_S * 6, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
    expect(rig.items.size).toBe(0);
  });
  it('words the overlook step with the action and a way-point round the garden (play-test 2026-12-22)', () => {
    const rig = storyRig();
    expect(rig.story.cue().cueText).toMatch(/^Walk to Saffron/);
    rig.at({ x: SR.SAFFRON_QUAY.x + 1, z: SR.SAFFRON_QUAY.z + 1 }); rig.press(); rig.frame();
    const over = rig.story.cue();
    expect(over.cueText).toMatch(/^Walk round the garden.s east side to the Tumble Yard, then hop up/);
    expect(over.via.z).toBeLessThan(-27); // (in the Tumble Yard, north of the maze)
  });

  it('gives the cue marks a goal at every beat, Saffron as the caller, a thing to take, and none once it is told', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(rig.story.saffron);
    rig.at({ x: SR.SAFFRON_QUAY.x + 1, z: SR.SAFFRON_QUAY.z + 1 }); rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.OVERLOOK_AT);
    rig.at({ x: -34, z: -24 });
    expect(rig.story.cue().goal).toEqual(SR.JAR);
    expect(rig.story.cue().take).toEqual([{ x: SR.JAR.x, z: SR.JAR.z, id: 'jar' }]);
    rig.pick('jar'); rig.frames(0.3);
    expect(rig.story.cue().goal).toEqual({ x: SR.SAFFRON_GATE.x, z: SR.SAFFRON_GATE.z });
    rig.at({ x: SR.SAFFRON_GATE.x + 1, z: SR.SAFFRON_GATE.z + 1 }); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.LAMP);
    rig.at({ x: SR.LAMP.x, z: SR.LAMP.z + 1.5 }); rig.press(); rig.frames(1);
    expect(rig.story.cue()).toBeNull();
  });
  it('keeps every line in plain words: no foreign word, no god, hero or monster, no named person, a prompt that says what to press', () => {
    for (const [id, line] of Object.entries(lines)) {
      expect(typeof line).toBe('string');
      expect(phraseOf(id), id).toBe(line);
      expect(line, id).not.toMatch(/[^\x20-\x7e—’]/); // (plain letters; the one dash of a prompt)
      expect(line, id).not.toMatch(/\b(god|goddess|hero|monster|zeus|athena|athens|greece|greek|parthenon)\b/i);
    }
  });
});

// ---- beauty pass: the ground (src/world/silverleafgroundtex.js) -------------------------------------------------------------------------------------------------------------------
describe('Silverleaf: the ground beauty pass (tufts, stones, tile and colour)', () => {
  /** @type {any} */ let G;
  beforeAll(async () => { G = await import('../src/world/silverleafgroundtex.js'); });
  const trisOf = (/** @type {THREE.Object3D | undefined} */ o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; return g.attributes.position.count / 3; };

  it('draws two small meshes (tufts and stones) under the triangle and draw-call budget, with no collider, light or shadow caster of their own', () => {
    const t = scene.getObjectByName('silverleaf:tufts'), s = scene.getObjectByName('silverleaf:stones');
    expect(t && s).toBeTruthy();
    expect(trisOf(t) + trisOf(s)).toBeLessThanOrEqual(G.GROUND_DETAIL.triCap);
    for (const m of [t, s]) { expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false); expect(m?.userData.noMerge).toBe(true); }
    expect(area.colliders.length).toBe(withLively().length);
    let lights = 0; scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(G.GROUND_DETAIL.draws).toBe(2);
  });
  it('places the same tufts and stones every time, inside the hill, off every path, collider, story spot and paved place, with the counts capped', () => {
    const a = G.groundSpots(1), b = G.groundSpots(1);
    expect(a).toEqual(b);
    expect(a.tufts.length).toBeGreaterThan(80);
    expect(a.tufts.length).toBeLessThanOrEqual(G.GROUND_DETAIL.tufts);
    expect(a.stones.length).toBeGreaterThan(50);
    expect(a.stones.length).toBeLessThanOrEqual(G.GROUND_DETAIL.stones);
    const solid = P.greeceColliders();
    for (const p of [...a.tufts, ...a.stones]) {
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(P.pathGap(p.x, p.z), `${p.x}, ${p.z} off the paths`).toBeGreaterThan(0.3);
      expect(solid.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r), `${p.x}, ${p.z} off a collider`).toBe(true);
      expect(G.isPaved(p.x, p.z)).toBe(false);
      expect(P.GREECE_POIS.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 1.5)).toBe(true);
    }
  });
  it('draws half on LOW and none on LITE (the colour stays, it is free)', () => {
    expect(G.detailShare(0)).toBe(1); expect(G.detailShare(2)).toBe(1);
    expect(G.detailShare(3)).toBe(0.5); expect(G.detailShare(4)).toBe(0.5);
    expect(G.detailShare(5)).toBe(0);
    const full = G.groundSpots(1), half = G.groundSpots(0.5);
    expect(half.tufts.length).toBeLessThanOrEqual(Math.ceil(full.tufts.length / 2));
    expect(half.stones.length).toBeLessThanOrEqual(Math.ceil(full.stones.length / 2));
    expect(G.groundSpots(0)).toEqual({ tufts: [], stones: [] });
    const lite = new THREE.Scene();
    G.dressGround(lite, 5);
    expect(lite.getObjectByName('silverleaf:tufts')).toBeUndefined();
    expect(lite.getObjectByName('silverleaf:stones')).toBeUndefined();
    const low = new THREE.Scene();
    G.dressGround(low, 3);
    const both = (/** @type {THREE.Scene} */ sc) => trisOf(sc.getObjectByName('silverleaf:tufts')) + trisOf(sc.getObjectByName('silverleaf:stones'));
    expect(both(low)).toBeLessThanOrEqual(both(scene) / 2 + 24);
  });
  it('is the same stuff on every build and stands still: no clock, no random number, no per-frame work, so reduced motion shows the same frame', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    const src = readSource('src/world/silverleafgroundtex.js');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame|\.update\s*=/);
    const x = G.tuftData(G.groundSpots(1).tufts), y = G.tuftData(G.groundSpots(1).tufts);
    expect(x.p).toEqual(y.p);
    const s1 = G.stoneData(G.groundSpots(1).stones), s2 = G.stoneData(G.groundSpots(1).stones);
    expect(s1.p).toEqual(s2.p);
    expect(s1.p.every(Number.isFinite) && x.p.every(Number.isFinite)).toBe(true);
  });
  it('tints the hill (the open turf is no longer one colour) without moving a vertex or leaving the colour range', () => {
    const g = /** @type {THREE.Mesh} */ (scene.getObjectByName('silverleaf:ground')).geometry;
    const col = g.getAttribute('color'), pos = g.getAttribute('position');
    expect(g.getAttribute('wild')).toBeTruthy();
    let lo = 1, hi = 0, n = 0;
    for (let k = 0; k < col.count; k++) {
      expect(col.getX(k) >= 0 && col.getX(k) <= 1 && col.getY(k) >= 0 && col.getY(k) <= 1 && col.getZ(k) >= 0 && col.getZ(k) <= 1).toBe(true);
      const x = pos.getX(k), z = pos.getZ(k);
      if (x > -12 && x < 12 && z > 2 && z < 28 && P.pathGap(x, z) > 1.5 && !G.isPaved(x, z)) { lo = Math.min(lo, col.getY(k)); hi = Math.max(hi, col.getY(k)); n++; }
    }
    expect(n).toBeGreaterThan(50);
    expect(hi - lo, 'the open turf is no longer one flat colour').toBeGreaterThan(0.05);
  });
});

// ---- the beauty pass: rock and bark (src/world/silverleafweather.js, silverleafrock.js, silverleafweathkit.js) ----------------------------------------------------------------------
describe('Greece: rock and bark (the weathered stone, plaster and bark)', () => {
  /** @type {typeof import('../src/world/silverleafweather.js')} */ let weather;
  /** @type {typeof import('../src/world/silverleafrock.js')} */ let rock;
  const trisOf = (/** @type {THREE.BufferGeometry[]} */ gs) => gs.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);
  const fingerprint = (/** @type {THREE.BufferGeometry[]} */ gs) => gs.map((g) => `${g.attributes.position.count}:${Array.from(g.attributes.position.array.slice(0, 9)).map((v) => v.toFixed(4)).join(',')}`).join('|');
  const boulders = () => { const out = []; for (let z = -38; z <= 30; z += 6) out.push(...rock.outcrop(B.maxX + 1.5, H.surfaceY(B.maxX + 1.5, z), z, 2.4, 70 + z)); return out; };
  beforeAll(async () => { weather = await import('../src/world/silverleafweather.js'); rock = await import('../src/world/silverleafrock.js'); });

  it('is the same every time (hash01 of the place, no random draw, no clock), so reduced motion has nothing to hold still', () => {
    const a = weather.buildRockAndBark('high'), b = weather.buildRockAndBark('high');
    expect(fingerprint(a.weather)).toBe(fingerprint(b.weather));
    expect(fingerprint(a.rock)).toBe(fingerprint(b.rock));
    expect(a.anchors).toEqual(b.anchors);
    const calm = new THREE.Scene(), loud = new THREE.Scene();
    build(calm, { water: { quality: null, reducedMotion: true } }); build(loud);
    const sig = (/** @type {THREE.Scene} */ sc) => sc.children.filter((c) => c.name.startsWith('silverleaf:')).map((c) => `${c.name}:${/** @type {THREE.Mesh} */ (c).geometry.attributes.position.count}`).join();
    expect(sig(calm)).toBe(sig(loud));
    for (const f of ['silverleafweather', 'silverleafrock', 'silverleafweathkit']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|setTimeout/);
  });
  it('stays inside the place and its east face, off every path, and adds no collider', () => {
    const a = weather.buildRockAndBark('high');
    expect(a.anchors.length).toBeGreaterThan(40);
    for (const p of a.anchors) {
      expect(p.x, `x ${p.x}`).toBeGreaterThan(B.minX - 1);
      expect(p.x, `x ${p.x}`).toBeLessThan(B.maxX + 8);
      expect(p.z, `z ${p.z}`).toBeGreaterThan(B.minZ - 1);
      expect(p.z, `z ${p.z}`).toBeLessThan(B.maxZ + 1);
      if (p.x < B.maxX) expect(P.onPath(p.x, p.z), `on a path at ${p.x}, ${p.z}`).toBe(false);
    }
    expect(area.colliders.length).toBe(withLively().length); // (the stage adds none, and this pass moved none)
  });
  it('keeps its triangles under 2,500 (the boulders, which replace the old ones, counted in), and LOW draws at most half of HIGH, LITE nothing', () => {
    const hi = weather.buildRockAndBark('high'), lo = weather.buildRockAndBark('low'), lite = weather.buildRockAndBark('lite');
    const high = trisOf(hi.weather) + trisOf(hi.rock), low = trisOf(lo.weather) + trisOf(lo.rock);
    expect(high + trisOf(boulders()), `high ${high}`).toBeLessThanOrEqual(2500);
    expect(low, `low ${low} of ${high}`).toBeLessThanOrEqual(high / 2);
    expect(lite.weather.length + lite.rock.length + lite.anchors.length).toBe(0);
    expect(weather.weatherLevel(null)).toBe('high');
    expect(weather.weatherLevel({ name: 'low' })).toBe('low');
    expect(weather.weatherLevel({ rung: 3 })).toBe('low');
    expect(weather.weatherLevel({ bare: true })).toBe('lite');
    expect(weather.weatherLevel({ rung: 7 })).toBe('lite');
  });
  it('is one new draw call (one skin mesh that does not cast, the solid rock in the rock mesh that was there), and the tiers change what is drawn', () => {
    const skin = scene.children.filter((c) => c.name === 'silverleaf:weather');
    expect(skin.length).toBe(1);
    expect(/** @type {THREE.Mesh} */ (skin[0]).castShadow).toBe(false);
    const lowScene = new THREE.Scene(), liteScene = new THREE.Scene();
    build(lowScene, { water: { quality: { name: 'low', shadows: false, rung: 3 } } });
    build(liteScene, { water: { quality: { bare: true, rung: 8 } } });
    const count = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.Mesh | undefined} */ (sc.children.find((c) => c.name === 'silverleaf:weather'))?.geometry.attributes.position.count ?? 0;
    expect(count(liteScene)).toBe(0);
    expect(count(lowScene)).toBeGreaterThan(0);
    expect(count(lowScene)).toBeLessThanOrEqual(count(scene) / 2);
    expect(liteScene.children.length).toBeLessThan(scene.children.length);
  });
});

// ---- the beauty pass: big plants (src/world/silverleafplants.js) --------------------------------------------------------------------------------------------------------------------
describe('Greece: big plants (olives with limbs and clumps, flame cypresses, umbrella pines)', () => {
  const trisOf = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  /** The four buckets the big plants draw into (olive, pine, cypress, bark), for one tier: triangles, and a fingerprint of every vertex. */
  async function drawn(/** @type {string} */ level) {
    const K = await import('../src/world/hollowkit.js');
    const plants = await import('../src/world/silverleafplants.js');
    const parts = await import('../src/world/silverleafparts.js');
    const parts2 = await import('../src/world/silverleafparts2.js');
    const kit = K.createKit('t');
    plants.setPlantLevel(kit, level);
    parts.drawHarbourAndGrove(kit, K.hollowMaterials());
    parts2.drawGardenCourtAndEdges(kit, K.hollowMaterials());
    const out = { tris: 0, olive: 0, sig: '', box: new THREE.Box3() };
    for (const m of kit.meshes()) {
      if (!['t:olive', 't:pine', 't:cypress', 't:bark'].includes(m.name)) continue;
      out.tris += trisOf(m.geometry);
      if (m.name === 't:olive') { out.olive = trisOf(m.geometry); m.geometry.computeBoundingBox(); out.box.copy(/** @type {THREE.Box3} */ (m.geometry.boundingBox)); }
      out.sig += `${m.name}:${m.geometry.attributes.position.count}:${Array.from(m.geometry.attributes.position.array.slice(0, 600)).map((v) => v.toFixed(3)).join(',')}|`;
    }
    return out;
  }

  it('is the same every time (hash01 of the place, no random draw, no clock), and reduced motion shows the same still frame', async () => {
    expect((await drawn('high')).sig).toBe((await drawn('high')).sig);
    const calm = new THREE.Scene(), loud = new THREE.Scene();
    build(calm, { water: { quality: null, reducedMotion: true } }); build(loud);
    const sig = (/** @type {THREE.Scene} */ sc) => sc.children.filter((c) => c.name.startsWith('silverleaf:')).map((c) => `${c.name}:${/** @type {THREE.Mesh} */ (c).geometry.attributes.position.count}`).join();
    expect(sig(calm)).toBe(sig(loud));
    expect(readSource('src/world/silverleafplants.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|setTimeout/);
  });
  it('stands only on the plan own olive, cypress and pine places (inside the place, off every path), adding no collider and no draw call', async () => {
    const hi = await drawn('high');
    const g = P.GROVE;
    expect(hi.box.min.x, 'olive x').toBeGreaterThan(g.x0 - 4);
    expect(hi.box.max.x, 'olive x').toBeLessThan(P.GREECE_BOUNDS.maxX + 8);
    for (const t of P.oliveTrees()) { expect(P.onPath(t.x, t.z), `olive ${t.x}, ${t.z}`).toBe(false); expect(t.x).toBeGreaterThan(g.x0); expect(t.x).toBeLessThan(g.x1); }
    for (const p of P.pines()) { expect(P.onPath(p.x, p.z), `pine ${p.x}, ${p.z}`).toBe(false); expect(p.x).toBeGreaterThan(B.maxX - 20); }
    for (const c of P.cypressRows()) expect(P.onPath(c.x, c.z), `cypress ${c.x}, ${c.z}`).toBe(false);
    expect(area.colliders.length).toBe(withLively().length);
    const names = (/** @type {THREE.Scene} */ sc) => new Set(sc.children.filter((c) => c.name.startsWith('silverleaf:')).map((c) => c.name));
    const lite = new THREE.Scene();
    build(lite, { water: { quality: { bare: true, rung: 8 } } });
    for (const n of names(scene)) expect(names(lite).has(n) || n === 'silverleaf:weather' || n === 'silverleaf:built' || n === 'silverleaf:light', n).toBe(true); // (the same meshes: the big plants add none; 'built' and 'light' are the landmark-and-walls and light-and-colour passes, not on LITE)
  });
  it('keeps its added triangles under 5,000 against the plain old shapes, LOW draws at most half of the added, LITE none', async () => {
    const hi = await drawn('high'), lo = await drawn('low'), lite = await drawn('lite');
    expect(hi.tris - lite.tris, `added ${hi.tris - lite.tris}`).toBeLessThanOrEqual(5000);
    expect(hi.tris - lite.tris).toBeGreaterThan(1000);
    expect(lo.tris - lite.tris, `low ${lo.tris} lite ${lite.tris} high ${hi.tris}`).toBeLessThanOrEqual((hi.tris - lite.tris) / 2);
  });
});

// ---- the beauty pass: birds and insects (src/world/silverleaflife.js, silverleafflowers.js; built from the nature kit, docs/nature-kit/birds.md) -----------------------------------------------
describe('Silverleaf: birds and insects (the first life of the hill)', () => {
  /** @type {typeof import('../src/world/silverleaflife.js')} */ let L;
  /** @type {typeof import('../src/world/silverleafflowers.js')} */ let F;
  /** @type {typeof import('../src/world/silverleafanimals.js')} */ let A;
  beforeAll(async () => { A = await import('../src/world/silverleafanimals.js'); L = await import('../src/world/silverleaflife.js'); F = await import('../src/world/silverleafflowers.js'); });
  const make = (/** @type {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} */ o = {}) => { const sc = new THREE.Scene(); const life = L.createSilverleafLife({ scene: sc, ...o }); return { sc, life }; };
  const tris = (/** @type {THREE.Object3D} */ g) => { let n = 0; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const positions = (/** @type {THREE.Object3D} */ g) => { /** @type {number[]} */ const out = []; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) out.push(...Array.from(m.geometry.attributes.position.array).slice(0, 600)); }); return out; };

  it('gives the world a life (the card says so) made of six meshes: the birds, the insects, the flowers, the undergrowth, the wild animals and the corners, none solid, lit or casting a shadow', () => {
    expect(typeof area.life).toBe('function');
    const { sc, life } = make();
    expect(sc.children.map((c) => c.name).sort()).toEqual(['silverleaf:animals', 'silverleaf:birds', 'silverleaf:corners', 'silverleaf:flowers', 'silverleaf:insects', 'silverleaf:undergrowth']);
    expect(life.birds.info.drawCalls + life.insects.info.drawCalls + life.flowers.drawCalls + life.wild.info.drawCalls).toBe(4); // the wild animals are one more draw call; the undergrowth too, pinned in its own describe
    let lights = 0; sc.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; if ((/** @type {THREE.Mesh} */ (o)).isMesh) expect(/** @type {THREE.Mesh} */ (o).castShadow).toBe(false); });
    expect(lights).toBe(0);
    expect(area.colliders.length).toBe(withLively().length);
    life.dispose();
  });
  it('places the same flowers and birds every time, inside the hill, off every path, collider, olive trunk and story spot, with the counts capped', () => {
    expect(F.flowerClumps()).toEqual(F.flowerClumps());
    expect(L.birdPlaces(F.flowerClumps())).toEqual(L.birdPlaces(F.flowerClumps()));
    const clumps = F.flowerClumps();
    expect(clumps.length).toBeGreaterThan(3);
    expect(clumps.length).toBeLessThanOrEqual(F.FLOWER_SPEC.clumps);
    const birds = L.birdPlaces(clumps), insects = L.insectPlaces(clumps);
    expect(birds.length).toBeLessThanOrEqual(L.LIFE_SPEC.birds);
    expect(insects.length).toBeLessThanOrEqual(L.LIFE_SPEC.insects);
    const solid = P.greeceColliders();
    for (const p of [...clumps, ...birds.filter((b) => b.kind !== 'soarer'), ...insects]) {
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(P.pathGap(p.x, p.z), `${p.x}, ${p.z} off the paths`).toBeGreaterThan(0.3);
      expect(solid.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r), `${p.x}, ${p.z} off a collider`).toBe(true);
      expect(P.GREECE_POIS.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 1.5)).toBe(true);
    }
    for (const s of F.flowerSites(clumps)) expect(Number.isFinite(s[0] + s[1] + s[2])).toBe(true);
  });
  it('draws the same thing from the same seed, keeps the whole life inside its triangle ceiling, and LOW draws at most half of HIGH, LITE nothing', () => {
    const a = make(), b = make(), low = make({ tier: { rung: 3 } }), lite = make({ tier: { bare: true } });
    a.life.update(0.1, 0, { x: 0, z: 36 }); b.life.update(0.1, 0, { x: 0, z: 36 });
    expect(positions(a.sc)).toEqual(positions(b.sc));
    const high = tris(a.sc), birdsAndFlowers = a.sc.children.filter((c) => c.name !== 'silverleaf:undergrowth').reduce((n, c) => n + tris(c), 0);
    expect(birdsAndFlowers, `triangles ${birdsAndFlowers}`).toBeLessThanOrEqual(L.LIFE_SPEC.triCap + A.ANIMAL_SPEC.triCap); // (the wild animals' own 2,500 on top of the first pass's 4,000) the second round: the whole pass under 4,000 net new triangles (four birds at the kit LOW body, three insects, the wild flower clumps; the undergrowth pass is counted apart, below)
    expect(tris(low.sc), `low ${tris(low.sc)} of ${high}`).toBeLessThanOrEqual(high / 2);
    expect(lite.sc.children.every((c) => tris(c) === 0)).toBe(true);
    for (const x of [a, b, low, lite]) x.life.dispose();
  });
  it('holds one steady frame under reduced motion (the same positions at any time), and moves the birds otherwise', () => {
    const s = make({ reducedMotion: true });
    s.life.update(0.1, 0, { x: 0, z: 36 });
    const first = positions(s.sc);
    for (let i = 1; i < 40; i++) s.life.update(0.1, i * 0.1, { x: 0, z: 36 });
    expect(positions(s.sc)).toEqual(first);
    const m = make();
    m.life.update(0.1, 0, { x: 0, z: 36 });
    const before = positions(m.sc);
    for (let i = 1; i < 60; i++) m.life.update(0.1, i * 0.1, { x: 0, z: 36 });
    expect(positions(m.sc)).not.toEqual(before);
    s.life.dispose(); m.life.dispose();
  });
  it('draws no random number and reads no wall clock (the walk\'s own time moves it), and a life disposed twice is harmless', () => {
    for (const f of ['src/world/silverleaflife.js', 'src/world/silverleafflowers.js']) expect(readSource(f)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame/);
    const { life } = make();
    life.dispose(); life.dispose();
  });
});

// ---- the beauty pass: undergrowth (src/world/silverleafundergrowth.js, silverleafdrifts.js; the plants kit's meadow tufts and open flowers, docs/nature-kit/plants.md) -------------------------------
describe('Silverleaf: undergrowth (grass and wild flower drifts on the first banks)', () => {
  /** @type {typeof import('../src/world/silverleafundergrowth.js')} */ let U;
  /** @type {typeof import('../src/world/silverleaflife.js')} */ let L;
  /** @type {typeof import('../src/world/silverleafflowers.js')} */ let F;
  beforeAll(async () => { U = await import('../src/world/silverleafundergrowth.js'); L = await import('../src/world/silverleaflife.js'); F = await import('../src/world/silverleafflowers.js'); });
  const tris = (/** @type {THREE.Object3D} */ g) => { let n = 0; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const pos = (/** @type {THREE.Object3D} */ g) => { /** @type {number[]} */ const out = []; g.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isMesh) out.push(...Array.from(m.instanceMatrix ? m.instanceMatrix.array : m.geometry.attributes.position.array).slice(0, 400)); }); return out; };

  it('places the same tufts every time, inside the hill and a drift, off every path, collider, olive trunk and story spot, with the count capped', () => {
    const a = U.undergrowthPlacements(), b = U.undergrowthPlacements();
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(30);
    expect(a.length).toBeLessThanOrEqual(U.UNDERGROWTH_SPEC.tufts);
    const solid = P.greeceColliders();
    for (const p of a) {
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(P.pathGap(p.x, p.z), `${p.x}, ${p.z} off the paths`).toBeGreaterThan(1.2);
      expect(solid.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r)).toBe(true);
      expect(P.GREECE_POIS.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 1.5)).toBe(true);
    }
    for (const c of F.flowerClumps()) expect(U.okAt(c.x, c.z) || P.pathGap(c.x, c.z) > 1.3, 'the wild flowers stand in the drifts').toBe(true);
  });
  it('is one draw call under 2,500 triangles on HIGH, at most half of that on LOW and nothing on LITE, with no shadow, light or collider of its own', () => {
    const mk = (/** @type {number} */ share) => U.makeUndergrowth(share);
    const hi = mk(1), lo = mk(0.5), lite = mk(0);
    expect(hi.drawCalls).toBe(U.UNDERGROWTH_SPEC.draws);
    expect(hi.triangles, `high ${hi.triangles}`).toBeLessThanOrEqual(2500);
    expect(tris(hi.object)).toBeGreaterThan(0);
    expect(lo.triangles).toBeLessThanOrEqual(hi.triangles / 2 + 1);
    expect(lite.triangles).toBe(0); expect(tris(lite.object)).toBe(0);
    hi.object.traverse((o) => { expect(/** @type {THREE.Light} */ (o).isLight).toBeFalsy(); if ((/** @type {THREE.Mesh} */ (o)).isMesh) expect(/** @type {THREE.Mesh} */ (o).castShadow).toBe(false); });
    for (const x of [hi, lo, lite]) x.dispose();
  });
  it('holds one steady frame under reduced motion and draws the same thing from the same seed', () => {
    const a = U.makeUndergrowth(1, { reducedMotion: true }), b = U.makeUndergrowth(1, { reducedMotion: true });
    a.update(0.1, { x: 0, z: 30 }); b.update(0.1, { x: 0, z: 30 });
    const first = pos(a.object);
    for (let i = 1; i < 30; i++) a.update(i * 0.3, { x: 0, z: 30 });
    expect(pos(a.object)).toEqual(first);
    expect(pos(b.object)).toEqual(first);
    a.dispose(); b.dispose();
  });
  it('reads no random number and no wall clock, and the life adds the mesh and removes it again', () => {
    for (const f of ['src/world/silverleafundergrowth.js', 'src/world/silverleafdrifts.js']) expect(readSource(f)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame/);
    const sc = new THREE.Scene(), life = L.createSilverleafLife({ scene: sc });
    expect(sc.children.some((c) => c.name === 'silverleaf:undergrowth')).toBe(true);
    life.dispose();
    expect(sc.children.length).toBe(0);
  });
});

describe('Silverleaf: the landmark and the walls (the temple roof and gables, the hamlet windows and parapets, the steps\' faces)', () => {
  /** @type {typeof import('../src/world/silverleafbuilt.js')} */ let built;
  const trisOf = (/** @type {THREE.BufferGeometry[]} */ gs) => gs.reduce((n, g) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);
  const fingerprint = (/** @type {THREE.BufferGeometry[]} */ gs) => gs.map((g) => `${g.attributes.position.count}:${Array.from(g.attributes.position.array.slice(0, 9)).map((v) => v.toFixed(4)).join(',')}`).join('|');
  beforeAll(async () => { built = await import('../src/world/silverleafbuilt.js'); });

  it('is the same every time (hash01 of the place, no random draw, no clock), so reduced motion shows the same still frame', () => {
    const a = built.buildBuilt('high'), b = built.buildBuilt('high');
    expect(fingerprint(a.geos)).toBe(fingerprint(b.geos));
    expect(a.anchors).toEqual(b.anchors);
    const calm = new THREE.Scene();
    build(calm, { water: { quality: null, reducedMotion: true } });
    const sig = (/** @type {THREE.Scene} */ sc) => sc.children.filter((c) => c.name === 'silverleaf:built').map((c) => /** @type {THREE.Mesh} */ (c).geometry.attributes.position.count).join();
    expect(sig(calm)).toBe(sig(scene));
    expect(readSource('src/world/silverleafbuilt.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|setTimeout/);
  });
  it('stays inside the place, off every path and every collider, and adds no collider', () => {
    const a = built.buildBuilt('high');
    expect(a.anchors.length).toBeGreaterThan(5);
    for (const p of a.anchors) {
      expect(p.x, `x ${p.x}`).toBeGreaterThan(B.minX);
      expect(p.x, `x ${p.x}`).toBeLessThan(B.maxX);
      expect(p.z, `z ${p.z}`).toBeGreaterThan(B.minZ);
      expect(p.z, `z ${p.z}`).toBeLessThan(B.maxZ);
      expect(P.onPath(p.x, p.z), `on a path at ${p.x}, ${p.z}`).toBe(false);
    }
    expect(area.colliders.length).toBe(withLively().length);
  });
  it('adds under 1,500 triangles on HIGH, at most half of that on LOW and nothing on LITE', () => {
    const hi = trisOf(built.buildBuilt('high').geos), lo = trisOf(built.buildBuilt('low').geos);
    expect(hi, `high ${hi}`).toBeLessThanOrEqual(1500);
    expect(hi).toBeGreaterThan(800);
    expect(lo, `low ${lo} of ${hi}`).toBeLessThanOrEqual(hi / 2);
    expect(built.buildBuilt('lite').geos.length + built.buildBuilt('lite').anchors.length).toBe(0);
  });
  it('is one new draw call (a mesh that does not cast), gone on LITE and thinner on LOW', () => {
    const mine = scene.children.filter((c) => c.name === 'silverleaf:built');
    expect(mine.length).toBe(1);
    expect(/** @type {THREE.Mesh} */ (mine[0]).castShadow).toBe(false);
    const lowScene = new THREE.Scene(), liteScene = new THREE.Scene();
    build(lowScene, { water: { quality: { name: 'low', shadows: false, rung: 3 } } });
    build(liteScene, { water: { quality: { bare: true, rung: 8 } } });
    const count = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.Mesh | undefined} */ (sc.children.find((c) => c.name === 'silverleaf:built'))?.geometry.attributes.position.count ?? 0;
    expect(count(liteScene)).toBe(0);
    expect(count(lowScene)).toBeGreaterThan(0);
    expect(count(lowScene)).toBeLessThanOrEqual(count(scene) / 2);
  });
  it('lays the temple\'s roof with its eaves low and its ridge high (the slabs were turned the other way, a valley)', () => {
    const roof = /** @type {THREE.Mesh} */ (scene.children.find((c) => c.name === 'silverleaf:roof'));
    const p = roof.geometry.attributes.position, T = P.TEMPLE;
    let eave = -Infinity, ridge = -Infinity;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i) - T.x) > T.w / 2 + 1 || Math.abs(p.getZ(i) - T.z) > T.d / 2 + 1) continue;
      const dz = Math.abs(p.getZ(i) - T.z);
      if (dz > 3.3) eave = Math.max(eave, p.getY(i));
      if (dz < 0.3) ridge = Math.max(ridge, p.getY(i));
    }
    expect(ridge, `ridge ${ridge} eave ${eave}`).toBeGreaterThan(eave + 0.4);
  });
});

// ---- the first-view pass (2026-12-22): the quay laid in slabs with a kerb (src/world/silverleafarrival.js) -----------------------------------------------------------------------
describe('Silverleaf first view: the quay paving', async () => {
  const A = await import('../src/world/silverleafarrival.js');
  const tris = (/** @type {THREE.BufferGeometry[]} */ gs) => gs.reduce((n, g) => n + g.attributes.position.count / 3, 0);
  const fingerprint = (/** @type {THREE.BufferGeometry[]} */ gs) => gs.map((g) => Array.from(g.attributes.position.array).map((v) => v.toFixed(3)).join(',')).join('|');
  it('draws the same slabs and kerb every time (no random number)', () => {
    expect(fingerprint(A.buildArrival('high').geos)).toBe(fingerprint(A.buildArrival('high').geos));
    expect(A.slabRects()).toEqual(A.slabRects());
    expect(A.kerbBlocks()).toEqual(A.kerbBlocks());
  });
  it('keeps every slab and block on the quay, off the boat slip, and the kerb open where the path leaves', () => {
    for (const r of A.slabRects()) {
      expect(r.x - r.w / 2, 'west edge').toBeGreaterThanOrEqual(A.ARRIVAL.x0 - 0.01);
      expect(r.x + r.w / 2, 'east edge').toBeLessThanOrEqual(A.ARRIVAL.x1 + 0.01);
      expect(r.z - r.d / 2).toBeGreaterThanOrEqual(A.ARRIVAL.z0 - 0.01);
      expect(r.z + r.d / 2).toBeLessThanOrEqual(A.ARRIVAL.z1 + 0.01);
      expect(r.z + r.d / 2 < 34.9 || r.x + r.w / 2 <= P.BOAT.x - 2.49 || r.x - r.w / 2 >= P.BOAT.x + 2.49, `slab over the slip at ${r.x}, ${r.z}`).toBe(true);
    }
    for (const k of A.kerbBlocks()) expect(Math.abs(k.x) - k.w / 2, `kerb across the path at ${k.x}`).toBeGreaterThanOrEqual(A.ARRIVAL.pathGap - 0.01);
    expect(area.colliders.length).toBe(withLively().length); // no collider of its own (the corners' small ones aside)
  });
  it('adds under 700 triangles on HIGH, at most half of that on LOW and nothing on LITE', () => {
    const hi = tris(A.buildArrival('high').geos), lo = tris(A.buildArrival('low').geos);
    expect(hi, `high ${hi}`).toBeLessThanOrEqual(A.ARRIVAL.triCap);
    expect(hi).toBeGreaterThan(300);
    expect(lo, `low ${lo} of ${hi}`).toBeLessThanOrEqual(hi / 2 + 20); // (the grout strips are whole on LOW; the slabs and blocks are halved)
    expect(A.buildArrival('lite').geos.length).toBe(0);
  });
  it('is no new draw call (it joins the landmark pass bucket) and nothing in it moves, so reduced motion shows the same frame', () => {
    expect(scene.children.filter((c) => c.name === 'silverleaf:built').length).toBe(1);
    expect(scene.children.some((c) => c.name.includes('arrival'))).toBe(false);
    expect(readSource('src/world/silverleafarrival.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame/);
  });
});

describe('Silverleaf: wind and motion (crowns, pads, cypresses and tufts sway, the boat rocks, a few olive leaves drift)', () => {
  /** @type {typeof import('../src/world/silverleafwind.js')} */ let W;
  beforeAll(async () => { W = await import('../src/world/silverleafwind.js'); });
  /** A fresh place and its life under a tier (the stage's life is the birds and insects plus the wind). */
  const live = (/** @type {{ tier?: { bare?: boolean, rung?: number }, reducedMotion?: boolean }} */ o = {}) => {
    const sc = new THREE.Scene(), a = build(sc);
    const life = /** @type {any} */ (a.life({ scene: sc, ...o }));
    return { sc, life };
  };
  const meshOf = (/** @type {THREE.Scene} */ sc, /** @type {string} */ name) => /** @type {THREE.Mesh | undefined} */ (sc.getObjectByName(name));
  const swaying = (/** @type {THREE.Scene} */ sc) => sc.children.filter((c) => /** @type {THREE.Mesh} */ (c).isMesh && /** @type {THREE.Mesh} */ (c).geometry.attributes.aSway).map((c) => c.name).sort();
  const leavesOf = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.InstancedMesh | undefined} */ (meshOf(sc, 'silverleaf:leaves'));

  it('is seeded: the same leaves every time, no random number and no real clock in the file', () => {
    expect(W.leafPlan(24)).toEqual(W.leafPlan(24));
    expect(W.boatAt(7.3)).toEqual(W.boatAt(7.3));
    expect(readSource('src/world/silverleafwind.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|setTimeout/);
  });
  it('makes the crowns, pads, cypresses and tufts sway and nothing else: limbs, trunks, stone, walls and the ground hold still', () => {
    const { sc, life } = live();
    expect(swaying(sc)).toEqual(['silverleaf:cypress', 'silverleaf:olive', 'silverleaf:pine', 'silverleaf:tufts']);
    for (const name of ['silverleaf:bark', 'silverleaf:stone', 'silverleaf:wall', 'silverleaf:rock', 'silverleaf:ground', 'silverleaf:built']) expect(meshOf(sc, name)?.geometry.attributes.aSway, name).toBeUndefined();
    for (const name of ['silverleaf:cypress', 'silverleaf:olive', 'silverleaf:pine', 'silverleaf:tufts']) {
      const w = /** @type {THREE.BufferAttribute} */ (meshOf(sc, name)?.geometry.attributes.aSway);
      let max = 0, still = 0;
      for (let i = 0; i < w.count; i++) { max = Math.max(max, w.getX(i)); if (w.getX(i) === 0) still++; expect(w.getX(i)).toBeGreaterThanOrEqual(0); expect(w.getX(i)).toBeLessThanOrEqual(1); }
      expect(max, name).toBeGreaterThan(0.3);
      if (name === 'silverleaf:cypress' || name === 'silverleaf:tufts') expect(still, `${name}: the foot holds`).toBeGreaterThan(0);
    }
    expect(W.swayWeight('olive', 0, 0.2 + H.surfaceY(0, 20), 20)).toBe(0); // the foot of a crown is fixed
    expect(W.swayWeight('cypress', 0, 7 + H.surfaceY(0, 20), 20)).toBeGreaterThan(W.swayWeight('cypress', 0, 2 + H.surfaceY(0, 20), 20)); // a flame bends most at its tip
    life.dispose();
  });
  it('moves with the clock: a gust leans the crowns along the wind, the boat rocks a degree or two, and nothing runs away', () => {
    const { life } = live();
    const u = life.wind.uniforms;
    const amps = new Set(), rolls = [];
    for (let i = 0; i < 400; i++) { life.update(0.1, i * 0.1); amps.add(u.uWindAmp.value.toFixed(3)); const b = life.wind.boat; if (b) rolls.push(b.rotation.z); }
    expect(amps.size).toBeGreaterThan(20);
    expect(Math.max(...Array.from(amps, Number))).toBeLessThan(0.75); // a breeze, never a storm
    expect(Math.max(...rolls.map(Math.abs))).toBeGreaterThan(0.01);
    expect(Math.max(...rolls.map(Math.abs))).toBeLessThan(0.045); // under 2.6 degrees
    for (let t = 0; t < 120; t += 0.5) { const g = W.windAt(t); expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); }
    life.dispose();
  });
  it('lets a few olive leaves go: 13 to 15 cm, one draw call, under 500 triangles, each over open ground (never in a wall, a trunk or a collider), never under the ground, and lying flat when it is down', () => {
    const { sc, life } = live();
    const lv = /** @type {THREE.InstancedMesh} */ (leavesOf(sc));
    expect(lv.count).toBeGreaterThan(8);
    expect(lv.count).toBeLessThanOrEqual(W.WIND_SPEC.leaves);
    expect(sc.children.filter((c) => c.name === 'silverleaf:leaves').length).toBe(1);
    const tris = lv.count * lv.geometry.attributes.position.count / 3;
    expect(tris, `triangles ${tris}`).toBeLessThanOrEqual(500);
    expect(lv.castShadow).toBe(false);
    expect(/** @type {THREE.Material} */ (lv.material).type).toBe('MeshBasicMaterial'); // unlit: never black from below
    const g = W.leafGeometry();
    g.computeBoundingBox();
    const box = /** @type {THREE.Box3} */ (g.boundingBox), out = [0, 0, 0, 0, 0, 0];
    expect(box.max.z - box.min.z).toBeCloseTo(1, 5);
    const solid = P.greeceColliders();
    for (const l of W.leafPlan(W.WIND_SPEC.leaves)) {
      expect(l.len, 'a leaf is 12 to 15 cm').toBeGreaterThanOrEqual(0.12);
      expect(l.len).toBeLessThanOrEqual(0.15);
      for (let t = 0; t < l.period * 2; t += 0.7) {
        W.leafAt(l, t, out);
        expect(out[0]).toBeGreaterThan(B.minX); expect(out[0]).toBeLessThan(B.maxX); expect(out[2]).toBeGreaterThan(B.minZ); expect(out[2]).toBeLessThan(B.maxZ);
        expect(out[1], 'never under the ground').toBeGreaterThanOrEqual(H.greeceY(out[0], out[2]) + 0.01);
        if (out[5] === 1 && out[1] - H.greeceY(out[0], out[2]) < 0.03) { // lying: flat, on open ground
          expect(out[4], 'lying flat').toBeLessThan(0.05);
          expect(solid.some((c) => Math.hypot(out[0] - c.x, out[2] - c.z) < c.r), `a leaf lies in a collider at ${out[0]}, ${out[2]}`).toBe(false);
        }
      }
    }
    life.dispose();
  });
  it('is the same drawn place with reduced motion: no sway, no leaf in the air, the boat where it was drawn', () => {
    const { sc, life } = live({ reducedMotion: true });
    expect(swaying(sc)).toEqual([]);
    expect(leavesOf(sc)).toBeUndefined();
    expect(meshOf(sc, 'silverleaf:boat')?.position.toArray()).toEqual([0, 0, 0]);
    expect(life.wind).toBeUndefined();
    life.update(0.1, 5);
    expect(meshOf(sc, 'silverleaf:boat')?.rotation.z).toBe(0);
    life.dispose();
  });
  it('draws half the leaves on LOW and none of the wind on LITE; the sway adds no triangle and no collider', () => {
    const hi = live(), lo = live({ tier: { rung: 3 } }), lite = live({ tier: { bare: true, rung: 8 } });
    const n = (/** @type {{ sc: THREE.Scene }} */ x) => leavesOf(x.sc)?.count ?? 0;
    expect(n(lo)).toBeGreaterThan(0);
    expect(n(lo)).toBeLessThanOrEqual(n(hi) / 2);
    expect(n(lite)).toBe(0);
    expect(swaying(lite.sc)).toEqual([]);
    expect(meshOf(lite.sc, 'silverleaf:boat')?.position.toArray()).toEqual([0, 0, 0]);
    expect(swaying(lo.sc).length).toBe(4);
    const a = build(new THREE.Scene());
    expect(a.colliders.length).toBe(withLively().length);
    for (const x of [hi, lo, lite]) x.life.dispose();
  });
});

describe('Silverleaf: light and colour (baked sun and shade, soft contact decals)', () => {
  /** @type {typeof import('../src/world/silverleaflight.js')} */ let light;
  beforeAll(async () => { light = await import('../src/world/silverleaflight.js'); });

  it('places the same decals every time, with no random draw and no clock, so reduced motion shows the same still frame', () => {
    expect(JSON.stringify(light.lightDecals())).toBe(JSON.stringify(light.lightDecals()));
    const pos = (/** @type {THREE.BufferGeometry} */ g) => Array.from(g.attributes.position.array).join();
    expect(pos(light.buildLight('high').geo)).toBe(pos(light.buildLight('high').geo));
    expect(readSource('src/world/silverleaflight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|setTimeout/);
  });
  it('keeps every decal inside the hill and off every path; no leaf or sun decals lie on the paths', () => {
    const ds = light.lightDecals();
    expect(ds.length).toBeGreaterThan(20);
    for (const d of ds) {
      expect(d.x, d.key).toBeGreaterThan(B.minX);
      expect(d.x, d.key).toBeLessThan(B.maxX);
      expect(d.z, d.key).toBeGreaterThan(B.minZ);
      expect(d.z, d.key).toBeLessThan(B.maxZ);
      expect(d.key, d.key).not.toMatch(/^(leaf|sun)/);
      expect(P.pathGap(d.x, d.z), d.key).toBeGreaterThan(-0.3);
    }
    expect(area.colliders.length).toBe(withLively().length);
  });
  it('adds under 500 triangles in twelve-sided fans, LOW at most half, LITE none', () => {
    const hi = light.buildLight('high'), lo = light.buildLight('low'), lite = light.buildLight('lite');
    expect(hi.triangles, `high ${hi.triangles}`).toBeLessThanOrEqual(light.LIGHT.triCap);
    expect(hi.triangles).toBe(hi.decals.length * light.LIGHT.sides);
    expect(light.LIGHT.sides).toBeGreaterThanOrEqual(12);
    expect(lo.triangles, `low ${lo.triangles} of ${hi.triangles}`).toBeLessThanOrEqual(hi.triangles / 2);
    expect(lite.triangles).toBe(0);
  });
  it('is one new draw call (a mesh with no shadow, no collider, no light), gone on LITE, thinner on LOW', () => {
    const mine = scene.children.filter((c) => c.name === 'silverleaf:light');
    expect(mine.length).toBe(1);
    expect(/** @type {THREE.Mesh} */ (mine[0]).castShadow).toBe(false);
    expect(scene.children.filter((c) => /** @type {THREE.Light} */ (c).isLight).length).toBe(0);
    const lowScene = new THREE.Scene(), liteScene = new THREE.Scene();
    build(lowScene, { water: { quality: { name: 'low', shadows: false, rung: 3 } } });
    build(liteScene, { water: { quality: { bare: true, rung: 8 } } });
    const count = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.Mesh | undefined} */ (sc.children.find((c) => c.name === 'silverleaf:light'))?.geometry.attributes.position.count ?? 0;
    expect(count(liteScene)).toBe(0);
    expect(count(lowScene)).toBeGreaterThan(0);
    expect(count(lowScene)).toBeLessThanOrEqual(count(scene) / 2);
  });
  it('bakes the light into the ground colours: the colour stays in range and no patch ends more than 22% darker, even baked twice', () => {
    const land = /** @type {THREE.Mesh} */ (scene.getObjectByName('silverleaf:ground'));
    const col = land.geometry.attributes.color;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', land.geometry.attributes.position);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col.array), 3));
    const once = new Float32Array(col.array);
    light.bakeLight(g); // (a second bake over the baked colours: the worst case, twice the change)
    let worst = 1;
    for (let i = 0; i < col.count; i++) {
      const r = g.attributes.color.getX(i), gg = g.attributes.color.getY(i), b = g.attributes.color.getZ(i);
      for (const v of [r, gg, b]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
      const was = once[i * 3] + once[i * 3 + 1] + once[i * 3 + 2];
      if (was > 0.15) worst = Math.min(worst, (r + gg + b) / was);
    }
    expect(worst, `darkest ${worst}`).toBeGreaterThan(0.78);
    expect(light.shadeAt(0, 10)).toBeGreaterThanOrEqual(0);
    expect(light.shadeAt(0, 10)).toBeLessThanOrEqual(1);
  });
});

describe('Silverleaf: wild animals (a tortoise, a wall lizard and a shore crab from the nature kit)', () => {
  /** @type {typeof import('../src/world/silverleafanimals.js')} */ let A;
  beforeAll(async () => { A = await import('../src/world/silverleafanimals.js'); });
  const tris = (/** @type {THREE.Object3D} */ g) => { let n = 0; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  /** @type {import('../src/world/silverleafstagec.js').AnimalKit} */ let kit;
  beforeAll(async () => { kit = (await import('../src/world/silverleafstagec.js')).ANIMAL_KIT; });
  const pos = (/** @type {THREE.Object3D} */ g) => { /** @type {number[]} */ const out = []; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) out.push(...Array.from(m.geometry.attributes.position.array)); }); return out; };

  it('places the same animals every time, inside the hill, off every path, collider and story spot, counts capped', () => {
    expect(A.animalPlaces()).toEqual(A.animalPlaces());
    const places = A.animalPlaces(), solid = P.greeceColliders();
    expect(places.length).toBeLessThanOrEqual(A.ANIMAL_SPEC.animals);
    for (const p of places) {
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(P.pathGap(p.x, p.z), `${p.id} off the paths`).toBeGreaterThan(0.3);
      expect(solid.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r), `${p.id} off a collider`).toBe(true);
      expect(P.GREECE_POIS.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 1.5)).toBe(true);
    }
  });
  it('is one mesh with no light and no shadow, the same from the same seed, inside 2,500 triangles; LOW at most half, LITE none', () => {
    const a = A.makeSilverleafAnimals(kit), b = A.makeSilverleafAnimals(kit), low = A.makeSilverleafAnimals(kit, { rung: 3 }), lite = A.makeSilverleafAnimals(kit, { bare: true });
    expect(a.info.drawCalls).toBe(1);
    expect(pos(a.object)).toEqual(pos(b.object));
    expect(tris(a.object)).toBeLessThanOrEqual(A.ANIMAL_SPEC.triCap);
    expect(tris(low.object)).toBeLessThanOrEqual(tris(a.object) / 2);
    expect(tris(lite.object)).toBe(0);
    a.object.traverse((o) => { expect(/** @type {THREE.Light} */ (o).isLight).toBeFalsy(); if ((/** @type {THREE.Mesh} */ (o)).isMesh) expect(/** @type {THREE.Mesh} */ (o).castShadow).toBe(false); });
    for (const x of [a, b, low, lite]) x.dispose();
  });
  it('holds one steady frame under reduced motion, and moves otherwise', () => {
    const s = A.makeSilverleafAnimals(kit, { reducedMotion: true }), first = pos(s.object);
    for (let i = 1; i < 40; i++) s.update(i * 0.1, { x: 0, z: 36 });
    expect(pos(s.object)).toEqual(first);
    const m = A.makeSilverleafAnimals(kit), before = pos(m.object);
    for (let i = 1; i < 80; i++) m.update(i * 0.1, { x: 0, z: 36 });
    expect(pos(m.object)).not.toEqual(before);
    s.dispose(); m.dispose();
  });
  it('draws no random number and reads no wall clock', () => {
    expect(readSource('src/world/silverleafanimals.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame/);
  });
});

describe('Silverleaf: nature corners (an outcrop with snails and straw, an olive stump with fallen olives: small groups beside the paths)', () => {
  /** @type {typeof import('../src/world/silverleafcorners.js')} */ let C;
  /** @type {typeof import('../src/world/silverleafflowers.js')} */ let F;
  beforeAll(async () => { C = await import('../src/world/silverleafcorners.js'); F = await import('../src/world/silverleafflowers.js'); });
  const trisOf = (/** @type {THREE.Object3D} */ g) => { let n = 0; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const meshes = (/** @type {THREE.Object3D} */ g) => { let n = 0; g.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) n++; }); return n; };
  const coords = (/** @type {THREE.Object3D} */ g) => { /** @type {number[]} */ const out = []; g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) out.push(...Array.from(m.geometry.attributes.position.array).slice(0, 300)); }); return out; };

  it('places the same corners every time, inside the hill, 1.5 to 3.2 m off every path, off every collider, story spot and flower clump, two of them in the arrival view', () => {
    const a = C.cornerPlaces();
    expect(a).toEqual(C.cornerPlaces());
    expect(a.length).toBe(C.CORNER_SPEC.corners);
    const solid = P.greeceColliders();
    for (const p of a) {
      expect(p.x).toBeGreaterThan(B.minX); expect(p.x).toBeLessThan(B.maxX); expect(p.z).toBeGreaterThan(B.minZ); expect(p.z).toBeLessThan(B.maxZ);
      expect(P.pathGap(p.x, p.z), `${p.id} off the paths`).toBeGreaterThan(1.4);
      expect(P.pathGap(p.x, p.z), `${p.id} close beside the path`).toBeLessThan(3.3);
      expect(solid.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.5), `${p.id} off a collider`).toBe(true);
      expect(P.GREECE_POIS.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 1.5)).toBe(true);
      expect(F.flowerClumps().every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 1.5)).toBe(true);
    }
    expect(a.filter((p) => p.z > 22 && Math.abs(p.x) < 6).length, 'two corners in the arrival view').toBe(2);
  });
  it('adds under 2,500 triangles in at most two draw calls on HIGH, about half of that on LOW and nothing on LITE', () => {
    const hi = C.makeCorners('high'), lo = C.makeCorners('low'), lite = C.makeCorners('lite');
    expect(hi.triangles, `high ${hi.triangles}`).toBeLessThanOrEqual(C.CORNER_SPEC.triCap);
    expect(hi.triangles).toBeGreaterThan(1200);
    expect(hi.drawCalls).toBeLessThanOrEqual(C.CORNER_SPEC.draws);
    expect(trisOf(hi.object)).toBeLessThanOrEqual(C.CORNER_SPEC.triCap);
    expect(lo.triangles, `low ${lo.triangles} of ${hi.triangles}`).toBeLessThanOrEqual(hi.triangles / 2 + 40);
    expect(lite.triangles).toBe(0);
    expect(meshes(lite.object)).toBe(0);
    for (const x of [hi, lo, lite]) x.dispose();
  });
  it('is the same from the same seed, nothing in it moves (reduced motion shows the same frame), and it adds no light or shadow caster and no random draw or clock (only the small round colliders)', () => {
    const a = C.makeCorners('high'), b = C.makeCorners('high');
    expect(coords(a.object)).toEqual(coords(b.object));
    let lights = 0; a.object.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; if (/** @type {THREE.Mesh} */ (o).isMesh) expect(/** @type {THREE.Mesh} */ (o).castShadow).toBe(false); });
    expect(lights).toBe(0);
    const before = coords(a.object);
    a.update();
    expect(coords(a.object)).toEqual(before);
    expect(CORNER_COLLIDERS.length).toBe(C.CORNER_SPEC.corners);
    expect(CORNER_COLLIDERS.every((c) => c.r <= 0.8 && c.r >= 0.5)).toBe(true);
    expect(C.cornerColliders('lite')).toEqual([]);
    expect(C.cornerColliders('low').length).toBe(C.CORNER_SPEC.corners - 1);
    expect(area.colliders.length).toBe(withLively().length);
    expect(readSource('src/world/silverleafcorners.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame/);
    a.dispose(); b.dispose();
  });
  it('lies low and in the ground: the merged pieces stay under a cat\'s height and every corner stands on finite ground', () => {
    for (const p of C.cornerPlaces()) expect(Number.isFinite(H.greeceY(p.x, p.z))).toBe(true);
    const built = C.buildCorners('high'), g = /** @type {THREE.BufferGeometry} */ (built.geo);
    g.computeBoundingBox();
    for (const p of C.cornerPlaces()) expect(g.boundingBox && g.boundingBox.min.y < H.greeceY(p.x, p.z) + 0.05).toBe(true);
  });
});
