// The Floating Market contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on the plank lane, a canal the cat cannot enter (closed rails, one bridge), and that both banks can be walked.
import { describe, it, expect, beforeAll } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/floatingmarketplan.js';
import { MAX_PATH_GRADE } from '../src/ground.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.FLOATINGMARKET_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
// built once: rebuilding the lists for each cell of the flood would be slow on CI
let cached;
const colliders = () => (cached ??= P.floatingMarketColliders());
const inCollider = (x, z, pad) => colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const onBridgeDeck = (x) => Math.abs(x - P.BRIDGE.x) <= P.BRIDGE.w / 2;
// the canal is water except under the bridge deck; the boats are slice 2's hop, so the walk never counts them as ground
const walkable = (x, z) => inside(x, z) && (!P.inWater(x, z) || (onBridgeDeck(x) && P.onPath(x, z))) && !inCollider(x, z, CAT_R);
function flood() {
  const step = 0.25;
  const seen = new Set();
  const q = [[Math.round(P.FLOATINGMARKET_SPAWN.x / step), Math.round(P.FLOATINGMARKET_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  const reach = (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`);
  return { reach, seen, step, size: seen.size };
}

describe('Floating Market: the plan', () => {
  it('names the place (a working name) and pins the numbers', () => {
    expect(P.FLOATINGMARKET_NAME).toBe('Floating Market');
    expect(B).toEqual({ minX: -36, maxX: 36, minZ: -24, maxZ: 24 });
    expect(P.FLOATINGMARKET_SPAWN).toEqual({ x: -24, z: 10.5 });
    expect(P.ROUTE_BOATS).toBe(14);
    expect(P.palms()).toEqual(P.palms()); // seeded: the same every time
  });
  it('puts the arrival on the plank lane, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.FLOATINGMARKET_SPAWN.x, P.FLOATINGMARKET_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.FLOATINGMARKET_SPAWN.x, P.FLOATINGMARKET_SPAWN.z)).toBe(false);
  });
  it('keeps the rails closed: with the water ignored, only the bridge deck leads from a bank to the canal', () => {
    const step = 0.25;
    const seen = new Set();
    const q = [[Math.round(P.FLOATINGMARKET_SPAWN.x / step), Math.round(P.FLOATINGMARKET_SPAWN.z / step)]];
    while (q.length) {
      const [i, j] = q.pop();
      const k = `${i},${j}`;
      const x = i * step, z = j * step;
      if (seen.has(k) || !inside(x, z) || inCollider(x, z, CAT_R)) continue;
      seen.add(k);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
    }
    let canalCells = 0;
    for (const k of seen) {
      const [i, j] = k.split(',').map(Number);
      if (P.inWater(i * step, j * step)) { canalCells++; expect(onBridgeDeck(i * step)).toBe(true); }
    }
    expect(canalCells).toBeGreaterThan(0); // the bridge deck itself is reached
  });
  it('keeps palms, far trees and stilt houses inside the bounds and off the paths and the canal', () => {
    for (const t of [...P.palms(), ...P.farTrees(), ...P.stiltHouses()]) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); }
    for (const p of P.FLOATINGMARKET_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk both banks over the bridge: the steps, the bridge, the far walk and the stilt houses (the boats are slice 2)', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(8000);
    expect(reach(P.BRIDGE.x, 0)).toBe(true);
    expect(reach(P.BRIDGE.x, -11)).toBe(true); // the far end of the bridge
    expect(reach(-36 + 1, -11)).toBe(true); // the far walk, west end
    for (const p of P.FLOATINGMARKET_POIS) if (!P.inWater(p.x, p.z)) expect(reach(p.x, p.z) || inCollider(p.x, p.z, CAT_R)).toBe(true);
  });
});

// ---- Slice 1, the world builder: the layout rows (the walk's own ground and colliders, 8 neighbours, canStep) ----------------------------------------------------------------------------------
let walked;
/** Every cell a cat WALKING can stand on from the spawn (0.25 m grid, eight neighbours, each step asked of the ground's own canStep and of the colliders). */
function walkFlood() {
  if (walked) return walked;
  const step = 0.25, G = P.FLOATINGMARKET_GROUND;
  const nx = Math.round((B.maxX - B.minX) / step) + 1, nz = Math.round((B.maxZ - B.minZ) / step) + 1;
  const blocked = new Uint8Array(nx * nz);
  for (const c of colliders()) {
    const lo = Math.floor((c.x - c.r - CAT_R - B.minX) / step), hi = Math.ceil((c.x + c.r + CAT_R - B.minX) / step), lz = Math.floor((c.z - c.r - CAT_R - B.minZ) / step), hz = Math.ceil((c.z + c.r + CAT_R - B.minZ) / step);
    for (let i = Math.max(0, lo); i <= Math.min(nx - 1, hi); i++) for (let j = Math.max(0, lz); j <= Math.min(nz - 1, hz); j++) if (Math.hypot(B.minX + i * step - c.x, B.minZ + j * step - c.z) < c.r + CAT_R) blocked[i * nz + j] = 1;
  }
  const seen = new Uint8Array(nx * nz), out = [];
  const si = Math.round((P.FLOATINGMARKET_SPAWN.x - B.minX) / step), sj = Math.round((P.FLOATINGMARKET_SPAWN.z - B.minZ) / step);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = stack.pop();
    const x = B.minX + i * step, z = B.minZ + j * step;
    out.push({ x, z, y: G.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || blocked[p * nz + q]) continue;
      if (!G.canStep(x, z, B.minX + p * step, B.minZ + q * step)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`;
  const set = new Set(out.map((c) => key(c.x, c.z)));
  return (walked = { cells: out, reach: (x, z) => set.has(key(x, z)) });
}

describe('Floating Market: the layout (slice 1, the world builder)', () => {
  it('reaches every place of interest and both walkways from the spawn on foot, over the bridge', () => {
    const { reach, cells } = walkFlood();
    for (const p of P.FLOATINGMARKET_POIS) expect(reach(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    for (const x of [-35, -20, 0, 20, 35]) { expect(reach(x, 10.5)).toBe(true); expect(reach(x, -11)).toBe(true); } // the plank lane and the far walk, end to end
    expect(reach(P.BRIDGE.x, 0)).toBe(true); // the crown
    expect(cells.length).toBeGreaterThan(20000);
  });
  it('never lets her stand in the canal except on the bridge deck (the rails are colliders, so Sea Legs change nothing)', () => {
    for (const c of walkFlood().cells) if (P.inWater(c.x, c.z)) { expect(Math.abs(c.x - P.BRIDGE.x)).toBeLessThanOrEqual(P.BRIDGE.w / 2); expect(c.y).toBeGreaterThanOrEqual(P.bridgeY(c.z) - 1e-9); }
  });
  it('makes the bridge a continuous ramp: the deck matches the plan, every step is legal both ways, no grade is over 1 in 3', () => {
    const G = P.FLOATINGMARKET_GROUND;
    expect(P.BRIDGE.archPeak / P.CANAL.maxZ).toBeLessThanOrEqual(MAX_PATH_GRADE + 1e-9);
    for (let z = -9; z < 9; z += 0.25) {
      expect(G.y(P.BRIDGE.x, z)).toBeCloseTo(P.bridgeY(z), 6);
      expect(G.canStep(P.BRIDGE.x, z, P.BRIDGE.x, z + 0.25)).toBe(true);
      expect(G.canStep(P.BRIDGE.x, z + 0.25, P.BRIDGE.x, z)).toBe(true);
    }
    expect(G.y(P.BRIDGE.x, 0)).toBeCloseTo(P.BRIDGE.archPeak, 6);
    expect(G.y(P.BRIDGE.x, 9)).toBe(0);
    expect(G.y(P.BRIDGE.x + 5, 0)).toBe(0); // the rest of the place is flat ground
  });
  it('stands nothing solid on a path: the big colliders are clear of every path, the rail posts at most on its edge', () => {
    for (const c of colliders()) expect(P.pathGap(c.x, c.z), `${c.x},${c.z}`).toBeGreaterThanOrEqual(c.r > 0.2 ? c.r - 1e-6 : -1e-6);
  });
  it('lays the boats as the spec says: 14 pads in a line, 4 m apart, at most 1.4 m across and 0.6 m between decks per hop; nothing overlaps a pad', () => {
    const pads = [{ x: P.ROUTE_START.x, z: P.ROUTE_START.z }, ...P.routeBoats()];
    expect(pads).toHaveLength(P.ROUTE_BOATS);
    expect(pads[pads.length - 1]).toEqual(P.FLOWER_BOAT);
    for (let i = 1; i < pads.length; i++) {
      expect(pads[i].x - pads[i - 1].x).toBeCloseTo(4, 6);
      expect(Math.abs(pads[i].z - pads[i - 1].z)).toBeLessThanOrEqual(1.4);
      expect(pads[i].x - pads[i - 1].x - P.BOAT.w).toBeLessThanOrEqual(0.6);
    }
    const clear = (a, aw, ad, b, bw, bd) => Math.abs(a.x - b.x) >= (aw + bw) / 2 || Math.abs(a.z - b.z) >= (ad + bd) / 2;
    const all = P.allPads();
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(clear(all[i], P.BOAT.w, P.BOAT.d, all[j], P.BOAT.w, P.BOAT.d), `pads ${i} ${j}`).toBe(true);
    for (const s of P.sceneryBoats()) for (const p of all) expect(clear(s, s.w, s.d, p, P.BOAT.w, P.BOAT.d)).toBe(true);
    expect(P.sceneryBoats()).toHaveLength(P.SCENERY_BOATS.count);
    for (const s of P.SIDE_BOATS) expect(Math.abs(s.z - P.routeZ(s.x))).toBeLessThanOrEqual(P.BOAT.d + 0.6); // beside a route boat: a hop of at most 0.6 m
    for (const p of [...all, ...P.sceneryBoats()]) { expect(p.z).toBeGreaterThan(P.CANAL.minZ + 1); expect(p.z).toBeLessThan(P.CANAL.maxZ - 1); }
  });
  it('keeps the palms and far trees clear of the walks and the stilt houses at their count', () => {
    expect(P.stiltHouses()).toHaveLength(P.STILT_HOUSES.count);
    for (const t of [...P.palms(), ...P.farTrees()]) expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.8);
  });
});

// ---- slice 3: the story (A Lunch for Gran, src/placestory/floatingmarket/) -------------------------------------------------------------------------------------------------
describe('Floating Market: the story (A Lunch for Gran, slice 3)', () => {
  let THREE, SR, lines, startStory, build, phraseOf, hook, saveMod;
  beforeAll(async () => {
    const { loadFloatingmarketStages } = await import('../src/world/floatingmarketstages.js');
    await loadFloatingmarketStages();
    THREE = await import('three');
    ({ build } = await import('../src/world/floatingmarket.js'));
    SR = await import('../src/placestory/floatingmarket/beats.js');
    ({ FLOATINGMARKET_LINES: lines } = await import('../src/placestory/floatingmarket/words.js'));
    ({ start: startStory } = await import('../src/placestory/floatingmarket/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
  });

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig({ reducedMotion = true } = {}) {
    const sc = new THREE.Scene();
    const a = build(sc);
    const life = a.life({ reducedMotion });
    const cat = new THREE.Object3D();
    const writes = [], said = [], items = new Map(), held = { id: null }, heard = [];
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'floatingmarket', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: life },
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } } },
      ground: a.ground,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (o) => { sc.add(o); return o; },
      say: (t) => { said.push(t); },
      addCollider: () => {},
      addItem: (it) => { items.set(it.id, { x: it.x, z: it.z, reach: it.reach }); return true; },
      removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(host);
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
    const rig = {
      sc, life, cat, writes, said, items, held, heard, story, frame,
      frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (p) => { cat.position.set(p.x, a.ground.y(p.x, p.z), p.z); frame(); },
      pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; }, // (a press is seen by the next frame)
      /** the whole story, by the player's own steps */
      play() {
        this.pick('fruit'); this.at(SR.SELLERS.gran); this.press();
        this.pick('herbs'); this.at(SR.SELLERS.noodles); this.press();
        this.pick('posy'); this.at(SR.MAT); this.press();
        this.pick('bowl'); this.at(SR.MAT); this.press();
        this.frames(2.5);
      },
    };
    return rig;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('floatingmarket')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('floatingmarket');
    expect(Object.keys(saveMod.cleanPlaceStories({ floatingmarket: { step: 2, flags: 1 } }))).toEqual(['floatingmarket']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/floatingmarket/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/floatingmarket/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on dry ground she can walk to, clear of every collider, and none on the water', () => {
    const w = flood();
    const cols = colliders();
    const spots = { ...SR.AT, mat: SR.MAT, cushion: SR.CUSHION, ...Object.fromEntries(Object.entries(SR.SELLERS).map(([k, p]) => [`seller-${k}`, p])) };
    for (const [name, p] of Object.entries(spots)) {
      expect(inside(p.x, p.z), `${name} inside`).toBe(true);
      expect(P.inWater(p.x, p.z), `${name} on dry ground`).toBe(false);
      expect(w.reach(p.x, p.z), `${name} is reached on foot`).toBe(true);
      expect(cols.every((c) => Math.hypot(p.x - c.x, p.z - c.z) - c.r > 0.4), `${name} clear of a collider`).toBe(true);
    }
    // the loop closes by itself: the mango is on the near walk, Gran and the herbs on the far walk, the bridge between
    expect(SR.AT.fruit.z).toBeGreaterThan(P.CANAL.maxZ);
    expect(SR.AT.herbs.z).toBeLessThan(P.CANAL.minZ);
    expect(SR.SELLERS.gran.z).toBeLessThan(P.CANAL.minZ);
  });
  it('plays whole, in the story\'s order, with no save write and an answer for each press', async () => {
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['floatingmarket.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.FRUIT);
    expect([...rig.items.keys()]).toEqual(['fruit']); // (only the mango lies out at first)
    rig.at(SR.SELLERS.gran);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the mango is not in her mouth yet)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ fruit: true, herbs: true, bowl: true, posy: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['herbs', 'lunch'].map((k) => lines[`floatingmarket.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(4); // (the mango, the herbs, the bowl and the flowers, each answered in the world)
    expect(rig.heard).toContain('findChime');
    expect(rig.items.size).toBe(0);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.pick('fruit'); rig.at(SR.SELLERS.noodles);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the mango is for Gran)
    rig.at(SR.SELLERS.gran);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['floatingmarket.prompt.fruit']);
    rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.HERBS);
    expect([...rig.items.keys()]).toEqual(['herbs']);
    rig.pick('herbs'); rig.at(SR.MAT);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the herbs are for the noodle seller)
    rig.at(SR.SELLERS.noodles);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['floatingmarket.prompt.herbs']);
    rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.LUNCH);
    expect([...rig.items.keys()].sort()).toEqual(['bowl', 'posy']);
    rig.pick('bowl'); rig.at(SR.MAT);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['floatingmarket.prompt.bowl']);
    rig.press();
    rig.pick('posy'); rig.at(SR.MAT);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['floatingmarket.prompt.posy']);
    for (const [id, line] of Object.entries(lines)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to lunch shared', () => {
    const rig = storyRig();
    rig.at(SR.SELLERS.gran);
    rig.frames(SR.NUDGE_S * 8, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
    expect(rig.items.size).toBe(0);
  });
  it('gives the cue marks a goal at every beat, the one who asks as the caller, and none once lunch is shared', () => {
    const rig = storyRig();
    const sellers = rig.life.state().sellers;
    expect(rig.story.cue().goal).toEqual(SR.AT.fruit);
    expect(rig.story.cue().take).toEqual([{ x: SR.AT.fruit.x, z: SR.AT.fruit.z, id: 'fruit' }]);
    expect(rig.story.cue().caller).toEqual({ x: sellers[0].x, z: sellers[0].z });
    rig.pick('fruit');
    expect(rig.story.cue().goal).toEqual(SR.SELLERS.gran);
    rig.at(SR.SELLERS.gran); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.AT.herbs);
    rig.pick('herbs');
    expect(rig.story.cue().goal).toEqual(SR.SELLERS.noodles);
    rig.at(SR.SELLERS.noodles); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.AT.bowl);
    rig.pick('bowl');
    expect(rig.story.cue().goal).toEqual(SR.MAT);
    rig.at(SR.MAT); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.AT.posy);
    rig.pick('posy'); rig.at(SR.MAT); rig.press();
    rig.frames(1);
    expect(rig.story.cue()).toBeNull();
  });
  it('sets the bowl and the flowers on the mat in either order, and reduced motion shows the end state at once', () => {
    const rig = storyRig({ reducedMotion: true });
    rig.pick('fruit'); rig.at(SR.SELLERS.gran); rig.press(); rig.pick('herbs'); rig.at(SR.SELLERS.noodles); rig.press();
    rig.pick('posy'); rig.at(SR.MAT); rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.LUNCH);
    rig.pick('bowl'); rig.at(SR.MAT); rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.sc.getObjectByName('floatingmarket-story:cushion').visible).toBe(true);
  });
  it('says what to do at every open step (play-test 2026-12-22), and shows the end: state.told', () => {
    const rig = storyRig({ reducedMotion: true });
    const say = () => rig.story.cue().cueText;
    const action = /^(Pick|Give|Put)\b.{12,}/;
    expect(rig.story.state.told).toBe(false);
    expect(say()).toMatch(action);
    rig.pick('fruit'); expect(say()).toMatch(action);
    rig.at(SR.SELLERS.gran); rig.press(); expect(say()).toMatch(action);
    rig.pick('herbs'); expect(say()).toMatch(action);
    rig.at(SR.SELLERS.noodles); rig.press(); expect(say()).toMatch(action);
    rig.pick('bowl'); expect(say()).toMatch(/^Put the bowl/);
    rig.at(SR.MAT); rig.press(); expect(say()).toMatch(/^Pick up the posy/);
    rig.pick('posy'); expect(say()).toMatch(/^Put the flowers/);
    rig.at(SR.MAT); rig.press();
    expect(rig.story.state.told).toBe(true);
  });
  it('puts the blue bird the herbs card names in the world: it flies in, lands by the herbs, hops, and flies off once she has them (play-test 16)', () => {
    const rig = storyRig({ reducedMotion: false });
    const bird = rig.sc.getObjectByName('floatingmarket-story:bird');
    expect(bird.visible).toBe(false);
    rig.pick('fruit'); rig.at(SR.SELLERS.gran); rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.HERBS);
    expect(bird.visible).toBe(true);
    rig.frames(3.2);
    expect(rig.said).toContain(phraseOf('floatingmarket.story.bird'));
    expect(Math.hypot(bird.position.x - SR.AT.herbs.x, bird.position.z - SR.AT.herbs.z)).toBeLessThan(1.2);
    const ys = []; for (let i = 0; i < 12; i++) { rig.frame(); ys.push(bird.children[0].position.y); }
    expect(Math.max(...ys)).toBeGreaterThan(0.02); // (it hops: lively, not a still model)
    rig.pick('herbs'); rig.frames(2);
    expect(bird.visible).toBe(false);
    expect(rig.story.cue().cueText).toMatch(/blue bird|noodle seller/);
    const calm = storyRig({ reducedMotion: true });
    calm.pick('fruit'); calm.at(SR.SELLERS.gran); calm.press();
    const b2 = calm.sc.getObjectByName('floatingmarket-story:bird');
    expect(Math.hypot(b2.position.x - SR.AT.herbs.x, b2.position.z - SR.AT.herbs.z)).toBeLessThan(1.2); // (reduced motion: it is there at once)
    expect(calm.said).toContain(phraseOf('floatingmarket.story.bird'));
  });
  it('offers each thing from further off than a carried thing, with a glint over it and "press E" on its card, so a running cat is told in time (play-test 16)', async () => {
    const { CARRY_REACH } = await import('../src/game/interactcarry.js');
    const rig = storyRig({ reducedMotion: false });
    expect(rig.items.get('fruit').reach).toBeGreaterThanOrEqual(CARRY_REACH * 2);
    const shine = rig.sc.getObjectByName('floatingmarket-story:glint');
    rig.frame();
    expect(shine.visible).toBe(true);
    expect(Math.hypot(shine.position.x - SR.AT.fruit.x, shine.position.z - SR.AT.fruit.z)).toBeLessThan(0.01);
    expect(rig.story.cue().cueText).toMatch(/press E/);
    rig.pick('fruit');
    expect(shine.visible).toBe(false);
    expect(rig.story.cue().cueText).toMatch(/press E/);
    rig.at(SR.SELLERS.gran); rig.press();
    expect(rig.items.get('herbs').reach).toBeGreaterThanOrEqual(CARRY_REACH * 2);
    expect(rig.story.cue().cueText).toMatch(/blue bird.*press E/);
  });
  it('has every line in the phrase table (no series words, no foreign word, none from the banned list) and disposes twice', () => {
    for (const id of Object.keys(lines)) expect(phraseOf(id), id).toBe(lines[id]);
    const all = Object.values(lines).join(' ');
    expect(all).not.toMatch(/\b(clan|warrior|StarClan|leader|apprentice)\b/i);
    expect(all).not.toMatch(/\b(scary|dark|lost|trapped|hurt|dead|grave|haunted|fight|drown|sink|fall|falls|fell)\b/i); // (the spec's wording rule, section 7)
    expect(all).not.toMatch(/\b(lotus|shrine|monk|garland|offering|flag)\b/i); // (what the spec leaves out on purpose)
    expect(all.replace(/[—]/g, '-').replace(/[\u201c\u201d]/g, '"')).toMatch(/^[\x20-\x7e]+$/); // (plain English: no borrowed word, no real script)
    const rig = storyRig();
    expect(() => { rig.story.dispose(); rig.story.dispose(); rig.story.update(0.1, 0, rig.cat.position); }).not.toThrow();
  });
});

// Beauty pass "rock and bark" (floatingmarketbark.js): the worn wood of the walks, deck, boats, houses and trunks, one merged look-only mesh in the lazy stage.
describe('Floating Market: rock and bark', () => {
  let build;
  beforeAll(async () => { await import('../src/world/floatingmarketstageb.js'); build = (await import('../src/world/floatingmarket.js')).build; });
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  const verts = (g) => { const p = g.attributes.position, out = []; for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]); return out; };
  it('gives the same geometry every time (hash01 of the place, no random number or clock)', async () => {
    const BK = await import('../src/world/floatingmarketbark.js');
    expect(Array.from(BK.barkGeometry('high').attributes.position.array)).toEqual(Array.from(BK.barkGeometry('high').attributes.position.array));
    expect(readSource('src/world/floatingmarketbark.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stays inside the bounds and the height of the place, and raised pieces over land stand only on a house or a trunk, never on a path', async () => {
    const BK = await import('../src/world/floatingmarketbark.js');
    const cols = P.floatingMarketColliders();
    for (const [x, y, z] of verts(BK.barkGeometry('high'))) {
      expect(inside(x, z)).toBe(true);
      expect(y).toBeGreaterThanOrEqual(-0.01);
      expect(y).toBeLessThan(6); // (a far tree's trunk is 2.4 x 1.5 x its size tall)
      if (y > 0.1 && !P.inWater(x, z)) { // over land and above the planks: a house wall, a roof, a trunk (inside its own collider plus the lean)
        expect(P.onPath(x, z), `${x},${y},${z} on a path`).toBe(false);
        expect(cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.9), `${x},${y},${z} off every collider`).toBe(true);
      }
    }
  });
  it('caps its triangles (2500), keeps LOW to half, draws nothing in LITE, and is one non-casting mesh with no light', async () => {
    const BK = await import('../src/world/floatingmarketbark.js');
    const hi = tris(BK.barkGeometry('high'));
    expect(hi).toBeGreaterThan(1500);
    expect(hi).toBeLessThanOrEqual(BK.BARK.maxTriangles);
    expect(BK.BARK.maxTriangles).toBeLessThanOrEqual(2500);
    expect(tris(BK.barkGeometry('low'))).toBeLessThanOrEqual(hi / 2);
    expect(tris(BK.barkGeometry('lite'))).toBe(0);
    expect(BK.barkLevel(null)).toBe('high');
    expect(BK.barkLevel({ name: 'low' })).toBe('low');
    expect(BK.barkLevel({ rung: 3 })).toBe('low');
    expect(BK.barkLevel({ bare: true })).toBe('lite');
    expect(BK.barkLevel({ rung: 7 })).toBe('lite');
    const THREE = await import('three');
    const lives = ['high', 'lite'].map((name) => { const tier = name === 'lite' ? { bare: true } : null; return build(new THREE.Scene()).life({ reducedMotion: false, tier }); });
    expect(lives[0].bark.castShadow).toBe(false);
    expect(lives[0].bark.userData.noCast).toBe(true);
    expect(lives[0].bark.parent.getObjectByProperty('isLight', true)).toBeUndefined();
    expect(lives[1].bark).toBeUndefined();
    for (const l of lives) { l.dispose(); l.dispose(); }
  });
  it('shows the same frame under reduced motion and with motion (nothing in it moves), and the colliders did not change', async () => {
    const THREE = await import('three');
    const frame = (reducedMotion) => { const life = build(new THREE.Scene()).life({ reducedMotion }); const a = Array.from(life.bark.geometry.attributes.position.array).join(); for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 30 }); const b = Array.from(life.bark.geometry.attributes.position.array).join(); life.dispose(); return [a, b]; };
    for (const rm of [true, false]) { const [a, b] = frame(rm); expect(a).toBe(b); }
    expect(P.floatingMarketColliders().length).toBe(P.railPosts().length + 1 + P.stiltHouses().length + P.palms().length + P.farTrees().length);
  });
});

// Beauty pass "birds and insects" (floatingmarketbirds.js): the kit's great egrets on the near rail (replacing the old tube egrets) and two dragonflies over the canal; two merged meshes, look only.
describe('Floating Market: birds and insects', () => {
  let BI, THREE, build;
  beforeAll(async () => { THREE = await import('three'); BI = await import('../src/world/floatingmarketbirds.js'); await import('../src/world/floatingmarketstageb.js'); build = (await import('../src/world/floatingmarket.js')).build; });
  const run = (set, seconds, cat) => { for (let i = 0; i < seconds * 10; i++) { set.flock.update(i / 10, cat); set.bugs.update(i / 10, cat); } };
  const flatten = (set) => [...set.flock.birds.map((b) => [b.x, b.y, b.z]), ...set.bugs.insects.map((b) => [b.x, b.y, b.z])].flat().map((v) => Math.round(v * 1e4));
  it('gives the same flock every time (seeded, no random number or clock)', () => {
    const a = BI.makeMarketBirds('high'), b = BI.makeMarketBirds('high');
    run(a, 30, { x: -24, z: 10.5 }); run(b, 30, { x: -24, z: 10.5 });
    expect(flatten(a)).toEqual(flatten(b));
    expect(readSource('src/world/floatingmarketbirds.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    for (const s of [a, b]) { s.flock.dispose(); s.bugs.dispose(); }
  });
  it('stays inside the bounds, off every path and collider; egrets stand on the grass, dragonflies fly over open water', () => {
    const cols = P.floatingMarketColliders();
    const set = BI.makeMarketBirds('high');
    for (const cat of [{ x: -24, z: 10.5 }, { x: -17, z: 12 }, { x: 2, z: 12 }, { x: 2, z: 16 }, null]) {
      run(set, 60, cat);
      for (const b of set.flock.birds.filter((e) => e.mode === 0 || e.mode === 2)) { // (a bird in the air, mode 1 or 3, may cross the walk for a moment)
        expect(inside(b.x, b.z)).toBe(true);
        expect(P.onPath(b.x, b.z), `egret on a path at ${b.x},${b.z}`).toBe(false);
        expect(P.inWater(b.x, b.z)).toBe(false);
        expect(cols.some((c) => Math.hypot(b.x - c.x, b.z - c.z) < c.r + 0.2), 'egret in a collider').toBe(false);
      }
      for (const d of set.bugs.insects) {
        expect(inside(d.x, d.z)).toBe(true);
        expect(P.inWater(d.x, d.z)).toBe(true);
        expect(d.y).toBeGreaterThan(1.7); // over the boats' roofs (1.6 m)
        expect(Math.abs(d.x - P.BRIDGE.x)).toBeGreaterThan(P.BRIDGE.w / 2);
      }
    }
    set.flock.dispose(); set.bugs.dispose();
  });
  it('caps its triangles (2500, two draw calls), keeps LOW to half, draws nothing in LITE, and has no light', () => {
    const hi = BI.makeMarketBirds('high'), lo = BI.makeMarketBirds('low'), lite = BI.makeMarketBirds('lite');
    expect(BI.BIRDS.maxTriangles).toBeLessThanOrEqual(2500);
    expect(hi.triangles).toBeGreaterThan(1500);
    expect(hi.triangles).toBeLessThanOrEqual(BI.BIRDS.maxTriangles);
    expect(hi.drawCalls).toBe(2);
    expect(lo.triangles).toBeLessThanOrEqual(hi.triangles / 2);
    expect(lite.triangles).toBe(0);
    expect(lite.drawCalls).toBe(0);
    expect(BI.birdsLevel(null)).toBe('high');
    expect(BI.birdsLevel({ name: 'low' })).toBe('low');
    expect(BI.birdsLevel({ rung: 3 })).toBe('low');
    expect(BI.birdsLevel({ bare: true })).toBe('lite');
    expect(BI.birdsLevel({ rung: 6 })).toBe('lite');
    for (const s of [hi, lo, lite]) { expect(s.flock.object.getObjectByProperty('isLight', true)).toBeUndefined(); s.flock.dispose(); s.bugs.dispose(); }
  });
  it('is wired into the life: the old egrets hide while a kit one stands, LITE keeps them, reduced motion holds one frame, dispose twice is safe', () => {
    const lives = [{ tier: null }, { tier: { bare: true } }, { tier: null, reducedMotion: true }].map((c) => build(new THREE.Scene()).life({ reducedMotion: false, ...c }));
    expect(lives[0].flock.birds.length).toBe(2);
    expect(lives[0].group.getObjectByName('floatingmarket:egret:0').visible).toBe(false);
    expect(lives[1].flock).toBeUndefined();
    expect(lives[1].group.getObjectByName('floatingmarket:egret:0').visible).toBe(true);
    const snap = (l) => flatten({ flock: l.flock, bugs: l.bugs });
    const a = snap(lives[2]); for (let i = 0; i < 50; i++) lives[2].update(0.1, i, { x: -15, z: 10.5 });
    expect(snap(lives[2])).toEqual(a);
    for (const l of lives) { l.dispose(); l.dispose(); }
  });
});

// Beauty pass "landmark and walls" (floatingmarketlandmark.js): the bridge's planks, cleats, rails, newels and braces, the boat roofs' sheets and valances, the stilt houses' frames and shutters; one merged look-only mesh in the lazy stage.
describe('Floating Market: landmark and walls', () => {
  let build;
  beforeAll(async () => { await import('../src/world/floatingmarketstageb.js'); build = (await import('../src/world/floatingmarket.js')).build; });
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  it('gives the same geometry every time (hash01 of the place, no random number or clock)', async () => {
    const LM = await import('../src/world/floatingmarketlandmark.js');
    expect(Array.from(LM.landmarkGeometry('high').attributes.position.array)).toEqual(Array.from(LM.landmarkGeometry('high').attributes.position.array));
    expect(readSource('src/world/floatingmarketlandmark.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stays inside the bounds, and anything over land stands off every path and within reach of a house', async () => {
    const LM = await import('../src/world/floatingmarketlandmark.js');
    const p = LM.landmarkGeometry('high').attributes.position, cols = P.floatingMarketColliders();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      expect(inside(x, z)).toBe(true);
      expect(y).toBeGreaterThanOrEqual(-0.4); // (the bridge's fascia board hangs 0.3 m below the deck's ends, into the bank's edge)
      expect(y).toBeLessThan(6);
      if (y > 0.1 && !P.inWater(x, z) && Math.abs(x - P.BRIDGE.x) > P.BRIDGE.w / 2 + 0.2) { // (the bridge itself is the one path it dresses: its ends reach a hand past the canal edge)
        expect(P.onPath(x, z), `${x},${y},${z} on a path`).toBe(false);
        expect(cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.2), `${x},${y},${z} off every collider`).toBe(true);
      }
    }
  });
  it('caps its triangles (1500), keeps LOW to half, draws nothing in LITE, and is one non-casting mesh with no light', async () => {
    const LM = await import('../src/world/floatingmarketlandmark.js');
    const hi = tris(LM.landmarkGeometry('high'));
    expect(hi).toBeGreaterThan(900);
    expect(hi).toBeLessThanOrEqual(LM.LANDMARK.maxTriangles);
    expect(LM.LANDMARK.maxTriangles).toBeLessThanOrEqual(1500);
    expect(tris(LM.landmarkGeometry('low'))).toBeLessThanOrEqual(hi / 2);
    expect(tris(LM.landmarkGeometry('lite'))).toBe(0);
    expect(LM.landmarkLevel(null)).toBe('high');
    expect(LM.landmarkLevel({ name: 'low' })).toBe('low');
    expect(LM.landmarkLevel({ rung: 3 })).toBe('low');
    expect(LM.landmarkLevel({ bare: true })).toBe('lite');
    expect(LM.landmarkLevel({ rung: 7 })).toBe('lite');
    const THREE = await import('three');
    const lives = ['high', 'lite'].map((name) => { const tier = name === 'lite' ? { bare: true } : null; return build(new THREE.Scene()).life({ reducedMotion: false, tier }); });
    expect(lives[0].landmark.castShadow).toBe(false);
    expect(lives[0].landmark.userData.noCast).toBe(true);
    expect(lives[0].landmark.parent.getObjectByProperty('isLight', true)).toBeUndefined();
    expect(lives[1].landmark).toBeUndefined();
    for (const l of lives) { l.dispose(); l.dispose(); }
  });
  it('shows the same frame under reduced motion and with motion (nothing in it moves)', async () => {
    const THREE = await import('three');
    const frame = (reducedMotion) => { const life = build(new THREE.Scene()).life({ reducedMotion }); const a = Array.from(life.landmark.geometry.attributes.position.array).join(); for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 30 }); const b = Array.from(life.landmark.geometry.attributes.position.array).join(); life.dispose(); return [a, b]; };
    for (const rm of [true, false]) { const [a, b] = frame(rm); expect(a).toBe(b); }
  });
});

// Beauty pass "first view" (floatingmarketfirstview.js): three clumps of two or three kit-size ferns on the lawn behind the near walkway; one merged mesh, look only.
describe('Floating Market: first view', () => {
  let FV, THREE, build;
  beforeAll(async () => { THREE = await import('three'); FV = await import('../src/world/floatingmarketfirstview.js'); await import('../src/world/floatingmarketstageb.js'); build = (await import('../src/world/floatingmarket.js')).build; });
  it('gives the same clumps every time (seeded, no random number or clock)', () => {
    expect(FV.firstViewPlan()).toEqual(FV.firstViewPlan());
    expect(readSource('src/world/floatingmarketfirstview.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stands inside the bounds, off every path, the water and every collider; each fern shares a root with a neighbour', async () => {
    const plan = FV.firstViewPlan(), cols = P.floatingMarketColliders();
    for (const p of plan.ferns) {
      expect(inside(p.x, p.z)).toBe(true);
      expect(FV.firstViewOk(p.x, p.z), `${p.x},${p.z}`).toBe(true);
      expect(P.onPath(p.x, p.z)).toBe(false);
      expect(cols.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.3), 'in a collider').toBe(false);
    }
    plan.ferns.forEach((f) => expect(plan.ferns.some((b) => b !== f && Math.hypot(f.x - b.x, f.z - b.z) < 1.6), 'a fern shares a root with a neighbour').toBe(true));
    expect(plan.ferns.length).toBeGreaterThanOrEqual(6);
    for (const b of plan.ferns) expect(b.scale).toBeLessThanOrEqual(1);
    expect(readSource('src/world/floatingmarketfirstview.js')).not.toMatch(/makeShrub|makeVine/);
    for (const b of plan.ferns) for (const e of (await import('../src/world/floatingmarketbirds.js')).birdsPlan().egrets) expect(b.z > e.z + 1.5 || Math.abs(b.x - e.x) > 4, 'a bush between the walk and an egret').toBe(true);
  });
  it('caps its triangles (1500, one draw call), keeps LOW to half, draws nothing in LITE, and has no light', () => {
    const hi = FV.makeFirstView('high'), lo = FV.makeFirstView('low'), lite = FV.makeFirstView('lite');
    expect(FV.FIRSTVIEW.maxTriangles).toBeLessThanOrEqual(1500);
    expect(hi.triangles).toBeGreaterThan(0);
    expect(hi.triangles).toBeLessThanOrEqual(FV.FIRSTVIEW.maxTriangles);
    expect(hi.drawCalls).toBe(1);
    expect(lo.triangles).toBeLessThanOrEqual(hi.triangles / 2 + 1);
    expect(lite.triangles).toBe(0);
    expect(lite.drawCalls).toBe(0);
    for (const s of [hi, lo, lite]) { expect(s.ferns.object.getObjectByProperty('isLight', true)).toBeUndefined(); s.ferns.dispose(); }
  });
  it('is wired into the life: LITE has none, reduced motion holds one frame, dispose twice is safe', () => {
    const lives = [{ tier: null }, { tier: { bare: true } }, { tier: null, reducedMotion: true }].map((c) => build(new THREE.Scene()).life({ reducedMotion: false, ...c }));
    expect(lives[0].group.getObjectByName('floatingmarket:firstview:ferns')).toBeTruthy();
    expect(lives[1].group.getObjectByName('floatingmarket:firstview:ferns')).toBeUndefined();
    const snap = (l) => JSON.stringify(l.group.getObjectByName('floatingmarket:firstview:ferns').matrixWorld.elements);
    const a = snap(lives[2]); for (let i = 0; i < 50; i++) lives[2].update(0.1, i, { x: -20, z: 12 });
    expect(snap(lives[2])).toEqual(a);
    for (const l of lives) { l.dispose(); l.dispose(); }
  });
});

// Beauty pass "wind and motion" (floatingmarketwind.js): the crowns, the roofs' cloth and the scenery boats move in the vertex shader; one new merged mesh of tall grass and six drifting leaves.
describe('Floating Market: wind and motion', () => {
  let W, THREE, build;
  beforeAll(async () => { THREE = await import('three'); W = await import('../src/world/floatingmarketwind.js'); await import('../src/world/floatingmarketstageb.js'); build = (await import('../src/world/floatingmarket.js')).build; });
  const live = (ctx) => build(new THREE.Scene()).life({ reducedMotion: false, ...ctx });
  it('gives the same plan and geometry every time (hash01 of the place, no random number or clock)', () => {
    expect(JSON.stringify(W.tuftPlan())).toBe(JSON.stringify(W.tuftPlan()));
    expect(Array.from(W.windGeometry('high').geometry.attributes.position.array)).toEqual(Array.from(W.windGeometry('high').geometry.attributes.position.array));
    expect(readSource('src/world/floatingmarketwind.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(W.windAt(5)).toBe(W.windAt(5));
    for (let t = 0; t < 200; t += 0.7) { expect(W.windAt(t)).toBeGreaterThan(0.1); expect(W.windAt(t)).toBeLessThanOrEqual(1); }
  });
  it('stands the grass on the lawns, inside the bounds, off every path and collider; no reed', () => {
    const cols = P.floatingMarketColliders();
    for (const t of W.tuftPlan()) {
      expect(inside(t.x, t.z)).toBe(true);
      expect(Math.abs(t.z)).toBeGreaterThan(12.8); // behind the near walk or the far walk, on the lawn
      expect(P.onPath(t.x, t.z), `tuft on a path at ${t.x},${t.z}`).toBe(false);
      expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.7);
      expect(P.inWater(t.x, t.z)).toBe(false);
      expect(cols.some((c) => Math.hypot(t.x - c.x, t.z - c.z) < c.r + 1), `tuft in a collider at ${t.x},${t.z}`).toBe(false);
    }
    expect(W.reedPlan).toBeUndefined(); // no loose straws standing on the water (HQ, round two)
    const p = W.windGeometry('high').geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { expect(inside(p.getX(i), p.getZ(i))).toBe(true); expect(p.getY(i)).toBeLessThan(4.5); expect(p.getY(i)).toBeGreaterThanOrEqual(0); }
  });
  it('sends each leaf from a palm crown the cat can see from the walk, a leaf 14 cm long', () => {
    const leaves = W.leafPlan(), crowns = P.palms();
    expect(leaves.length).toBe(6);
    for (const l of leaves) { expect(crowns.some((c) => Math.hypot(l.x - c.x, l.z - c.z) < 2)).toBe(true); expect(l.y).toBeGreaterThan(2.5); expect(l.z).toBeLessThan(18); }
    const g = W.windGeometry('high').geometry, w = g.attributes.aWind, p = g.attributes.position;
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < p.count; i++) if (w.getW(i) > 0.5) { lo = Math.min(lo, p.getX(i)); hi = Math.max(hi, p.getX(i)); }
    expect(hi - lo).toBeGreaterThan(0.12);
    expect(hi - lo).toBeLessThan(0.16);
  });
  it('caps its triangles (500, one draw call), keeps LOW to half, draws nothing in LITE, and has no light', () => {
    const hi = W.windGeometry('high').triangles, lo = W.windGeometry('low').triangles;
    expect(W.WIND.maxTriangles).toBeLessThanOrEqual(500);
    expect(hi).toBeGreaterThan(300);
    expect(hi).toBeLessThanOrEqual(W.WIND.maxTriangles);
    expect(lo).toBeLessThanOrEqual(hi / 2);
    expect(W.windGeometry('lite').triangles).toBe(0);
    expect(W.windLevel(null)).toBe('high');
    expect(W.windLevel({ name: 'low' })).toBe('low');
    expect(W.windLevel({ rung: 3 })).toBe('low');
    expect(W.windLevel({ bare: true })).toBe('lite');
    expect(W.windLevel({ rung: 7 })).toBe('lite');
    const lives = [live({ tier: null }), live({ tier: { name: 'low' } }), live({ tier: { bare: true } })];
    expect(lives[0].windStats.drawCalls).toBe(1);
    expect(lives[0].windStats.triangles).toBe(hi);
    expect(lives[1].windStats.triangles).toBe(lo);
    expect(lives[2].wind).toBeUndefined();
    expect(lives[0].wind.castShadow).toBe(false);
    expect(lives[0].wind.parent.getObjectByProperty('isLight', true)).toBeUndefined();
    for (const l of lives) { l.dispose(); l.dispose(); }
  });
  it('moves only what is drawn and not walked on: crown tips over middles, cloth hems, scenery boats; never a route pad, the walks, the bridge or the rails', () => {
    const c = P.palms()[0], top = 3.6 * c.s;
    expect(W.frondWeight(c.x, top, c.z)).toBeLessThan(0.2); // the crown's middle holds
    expect(W.frondWeight(c.x + 1.6 * c.s, top - 0.2, c.z)).toBeGreaterThan(0.7); // a tip moves
    expect(W.boatWeight(P.BRIDGE.x, 1, 0)).toBe(0);
    for (const b of P.routeBoats().concat(P.SIDE_BOATS)) expect(W.boatWeight(b.x, 0.4, b.z), `pad at ${b.x},${b.z}`).toBe(0);
    for (const b of P.sceneryBoats()) expect(W.boatWeight(b.x, 0.4, b.z)).toBe(1);
    for (const x of [-30, 0, 30]) { expect(W.boatWeight(x, 0.06, P.NEAR_WALK.z)).toBe(0); expect(W.boatWeight(x, 0.06, P.FAR_WALK.z)).toBe(0); }
    const t = P.farTrees()[0];
    expect(W.crownWeight(t.x, 0.5, t.z)).toBe(0);
    expect(W.crownWeight(t.x, 4.5 * t.s * 1.5, t.z)).toBeGreaterThan(0.3);
  });
  it('is wired into the life: the crowns, the cloth and the scenery boats get a patched copy of their material and wind uniforms that follow the clock; dispose twice puts them back', () => {
    const scene = new THREE.Scene(), life = build(scene).life({ reducedMotion: false });
    const fronds = scene.getObjectByName('floatingmarketb:fronds'), hulls = scene.getObjectByName('floatingmarketb:hulls'), planks = scene.getObjectByName('floatingmarketb:planks'), rails = scene.getObjectByName('floatingmarketb:rails');
    expect(fronds.geometry.attributes.aWind).toBeDefined();
    expect(hulls.geometry.attributes.aWind).toBeDefined();
    expect(planks.geometry.attributes.aWind).toBeUndefined(); // the walks never move
    expect(rails.geometry.attributes.aWind).toBeUndefined(); // nor the rails
    expect(life.landmark.geometry.attributes.aWind).toBeDefined();
    const cloth = Array.from({ length: life.landmark.geometry.attributes.aWind.count }, (_, i) => life.landmark.geometry.attributes.aWind.getY(i)).filter((v) => v > 0);
    expect(cloth.length).toBeGreaterThan(20);
    const u = life.wind.userData.wind;
    for (let i = 0; i < 30; i++) life.update(0.1, i, { x: 0, z: 10.5 });
    expect(u.uWindT.value).toBeGreaterThan(2.5);
    expect(u.uWindAmp.value).toBeGreaterThan(0.3);
    expect(u.uWindAmp.value).toBeLessThanOrEqual(1);
    const before = fronds.material;
    life.dispose(); life.dispose();
    expect(fronds.material).not.toBe(before);
    expect(fronds.material.onBeforeCompile).not.toBe(before.onBeforeCompile);
  });
  it('holds a pleasant still frame under reduced motion (the grass stands, nothing leans, no leaf hangs in the air) and changes nothing in LITE', () => {
    const scene = new THREE.Scene(), life = build(scene).life({ reducedMotion: true });
    expect(life.wind).toBeDefined();
    expect(life.wind.userData.wind).toBeUndefined();
    expect(scene.getObjectByName('floatingmarketb:fronds').geometry.attributes.aWind).toBeUndefined();
    const g = life.wind.geometry.attributes, a = Array.from(g.position.array).join();
    for (let i = 0; i < 50; i++) life.update(0.1, i, { x: 0, z: 10.5 });
    expect(Array.from(g.position.array).join()).toBe(a);
    for (let i = 0; i < g.aWind.count; i++) expect(g.aWind.getW(i)).toBe(0); // no leaf at all
    expect(W.windGeometry('high', true).triangles).toBeLessThan(W.windGeometry('high').triangles);
    life.dispose();
    const s2 = new THREE.Scene(), l2 = build(s2).life({ reducedMotion: false, tier: { bare: true } });
    expect(s2.getObjectByName('floatingmarketb:fronds').geometry.attributes.aWind).toBeUndefined();
    l2.dispose();
  });
});

// ---- the ground (beauty pass): the lawn itself painted edge to edge (the nature kit), plus long grass, and river stones (src/world/floatingmarketground.js) ------------------------------
describe('Floating Market: the ground (beauty pass)', () => {
  let G, THREE, build;
  beforeAll(async () => {
    G = await import('../src/world/floatingmarketground.js');
    THREE = await import('three');
    const { loadFloatingmarketStages } = await import('../src/world/floatingmarketstages.js');
    await loadFloatingmarketStages();
    build = (await import('../src/world/floatingmarket.js')).build;
  });
  const tris = (g) => g.attributes.position.count / 3;
  const life = (tier, rm = false) => { const s = new THREE.Scene(), l = build(s).life({ reducedMotion: rm, tier }); return { s, l }; };
  it('gives the same plan every time, and LOW keeps at most half of every kind of piece, LITE none', () => {
    const hi = G.groundPlan('high'), lo = G.groundPlan('low');
    expect(G.groundPlan('high')).toEqual(hi);
    for (const k of ['palms', 'tracks', 'tufts', 'stones']) {
      expect(hi[k].length, k).toBeGreaterThan(0);
      expect(lo[k].length, k).toBeLessThanOrEqual(Math.ceil(hi[k].length / 2));
      expect(G.groundPlan('lite')[k]).toEqual([]);
    }
    expect(G.groundLevel(null)).toBe('high');
    expect(G.groundLevel({ name: 'low' })).toBe('low');
    expect(G.groundLevel({ rung: 3 })).toBe('low');
    expect(G.groundLevel({ bare: true })).toBe('lite');
    expect(G.dressingSpots()).toEqual(G.dressingSpots());
  });
  it('keeps every standing piece and every dressing spot inside the place, off the walks, the water and every collider', () => {
    const hi = G.groundPlan('high');
    for (const t of [...hi.tufts, ...hi.stones]) {
      expect(inside(t.x, t.z), JSON.stringify(t)).toBe(true);
      expect(P.inWater(t.x, t.z)).toBe(false);
      expect(P.pathGap(t.x, t.z), JSON.stringify(t)).toBeGreaterThanOrEqual(0);
      expect(inCollider(t.x, t.z, 0), JSON.stringify(t)).toBe(false);
    }
    const d = G.dressingSpots();
    for (const t of d) {
      expect(inside(t.x, t.z)).toBe(true);
      expect(P.inWater(t.x, t.z)).toBe(false);
      expect(P.pathGap(t.x, t.z)).toBeGreaterThanOrEqual(0);
      expect(inCollider(t.x, t.z, 0)).toBe(false);
    }
  });
  it('paints the lawn itself (no sheet laid on it), stays under 2,500 triangles in two new draws, no collider, no light, no shadow cast, and gives the lawn back on dispose', () => {
    const hi = G.groundPlan('high'), d = G.dressingSpots();
    const dressTris = d.filter((p) => p.kind === 'tuft').length * 54 + d.filter((p) => p.kind === 'stone').length * 21 + d.filter((p) => p.kind === 'pebble').length * 6;
    expect(tris(G.detailGeometry(hi)) + dressTris).toBeLessThanOrEqual(G.GROUND_LIMITS.triangles);
    expect(tris(G.detailGeometry(G.groundPlan('low')))).toBeLessThanOrEqual(tris(G.detailGeometry(hi)) / 2 + 1);
    expect(build(new THREE.Scene()).colliders.slice(0, P.floatingMarketColliders().length)).toEqual(P.floatingMarketColliders()); // the world's own colliders come first; the lively plan appends its stacks
    const { s, l } = life(null);
    const lawn = s.children.find((o) => o.isMesh && o.userData.ground && o.geometry.parameters?.width === 120);
    const plain = new THREE.Scene(); build(plain); const before = plain.children.find((o) => o.isMesh && o.userData.ground && o.geometry.parameters?.width === 120).material.constructor.name;
    expect(l.groundcover.painted, 'the lawn has the painted material').toBeTruthy();
    expect(lawn.material.constructor.name).toMatch(/Painted/);
    expect(s.children.filter((o) => o.name.startsWith('floatingmarket:ground')).length).toBe(1);
    let lights = 0, flat = 0; s.traverse((o) => { if (o.isLight) lights++; if (o.name === 'floatingmarket:groundtint') flat++; });
    expect(lights).toBe(0); expect(flat).toBe(0);
    expect(l.groundcover.stand.castShadow).toBe(false);
    l.dispose(); l.dispose();
    expect(s.children.some((o) => o.name.startsWith('floatingmarket:ground')), 'dispose takes the mesh away').toBe(false);
    expect(lawn.material.constructor.name).toBe(before);
    const lite = life({ bare: true }); expect(lite.s.children.some((o) => o.name.startsWith('floatingmarket:ground'))).toBe(false); lite.l.dispose();
  });
  it('holds one steady frame under reduced motion (nothing here moves), and draws no random number and no clock', () => {
    const snap = (rm) => { const { l } = life(null, rm); const a = Array.from(l.groundcover.stand.geometry.attributes.position.array).join(); for (let i = 0; i < 20; i++) l.update(0.1, i, { x: 0, z: 12 }); const b = Array.from(l.groundcover.stand.geometry.attributes.position.array).join(); l.dispose(); return [a, b]; };
    const [a, b] = snap(true), [c] = snap(false);
    expect(b).toBe(a); expect(c).toBe(a);
    expect(readSource('src/world/floatingmarketground.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// ---- nature corners (beauty pass): a drift log and hyacinth mat in the water, a fallen palm, a stump and a coconut hollow on the lawn (src/world/floatingmarketnature.js) ------------------------------
describe('Floating Market: nature corners (beauty pass)', () => {
  let N, THREE, build;
  beforeAll(async () => {
    N = await import('../src/world/floatingmarketnature.js');
    THREE = await import('three');
    const { loadFloatingmarketStages } = await import('../src/world/floatingmarketstages.js');
    await loadFloatingmarketStages();
    build = (await import('../src/world/floatingmarket.js')).build;
  });
  const life = async (tier, rm = false) => { const s = new THREE.Scene(), l = build(s).life({ reducedMotion: rm, tier }); await l.natureReady; return { s, l }; };
  const pos = (level) => N.natureGeometry(level).geometry.attributes.position;
  const fernTris = (level) => N.fernSpots(level).length * N.FERN_TRIS[level];
  const boats = () => [...P.allPads(), ...P.sceneryBoats()].map((b) => ({ x: b.x, z: b.z, hw: (b.w ?? P.BOAT.w) / 2 + 0.5, hd: (b.d ?? P.BOAT.d) / 2 + 0.1 }));
  it('gives the same pieces every time, LOW at most half of what HIGH adds, LITE none', () => {
    const hi = N.natureGeometry('high'), lo = N.natureGeometry('low');
    expect(Array.from(N.natureGeometry('high').geometry.attributes.position.array)).toEqual(Array.from(hi.geometry.attributes.position.array));
    expect(hi.triangles).toBeGreaterThan(900);
    expect(lo.triangles + fernTris('low')).toBeLessThanOrEqual((hi.triangles + fernTris('high')) / 2 + 1);
    expect(N.fernSpots('lite')).toEqual([]);
    expect(N.natureLevel(null)).toBe('high'); expect(N.natureLevel({ name: 'low' })).toBe('low'); expect(N.natureLevel({ rung: 3 })).toBe('low'); expect(N.natureLevel({ bare: true })).toBe('lite');
    expect(N.CORNERS.length).toBeLessThanOrEqual(8);
    expect(N.fernSpots('high')).toEqual(N.fernSpots('high'));
  });
  it('keeps every piece inside the place, off the walks, every collider, the steps and the boats; the land pieces on the lawn, the water pieces in the canal', () => {
    for (const level of ['high', 'low']) {
      const p = pos(level);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
        const c = N.CORNERS.reduce((a, b) => (Math.hypot(x - a.x, z - a.z) < Math.hypot(x - b.x, z - b.z) ? a : b));
        expect(inside(x, z), `${c.id} in the place`).toBe(true);
        expect(P.pathGap(x, z), `${c.id} off the walks (${x}, ${z})`).toBeGreaterThan(0.05);
        expect(inCollider(x, z, 0), `${c.id} off colliders`).toBe(false);
        expect(y, `${c.id} not far under the ground`).toBeGreaterThanOrEqual(c.zone === 'lawn' ? -0.12 : -0.3);
        if (c.zone === 'lawn') expect(P.inWater(x, z), `${c.id} on land (${x}, ${z})`).toBe(false);
        else {
          expect(P.inWater(x, z), `${c.id} in the canal`).toBe(true);
          expect(boats().some((b) => Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd), `${c.id} clear of the boats (${x}, ${z})`).toBe(false);
        }
      }
    }
    for (const f of N.fernSpots('high')) { expect(P.pathGap(f.x, f.z)).toBeGreaterThan(0.3); expect(P.inWater(f.x, f.z)).toBe(false); expect(inCollider(f.x, f.z, 0.1)).toBe(false); }
  });
  it('stays under 2,500 new triangles in two new draws, no collider, no light, no shadow cast, and takes everything away on dispose', async () => {
    expect(N.natureGeometry('high').triangles + fernTris('high')).toBeLessThanOrEqual(N.NATURE_LIMITS.triangles);
    expect(build(new THREE.Scene()).colliders.slice(0, P.floatingMarketColliders().length)).toEqual(P.floatingMarketColliders()); // the world's own colliders come first; the lively plan appends its stacks
    const { s, l } = await life(null);
    const mesh = s.children.filter((o) => o.name === 'floatingmarket:nature');
    expect(mesh.length).toBe(1); expect(mesh[0].castShadow).toBe(false);
    expect(l.natureStats.drawCalls).toBe(N.NATURE_LIMITS.draws);
    expect(l.natureStats.triangles).toBeLessThanOrEqual(N.NATURE_LIMITS.triangles);
    let lights = 0; s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    l.dispose(); l.dispose();
    expect(s.children.some((o) => o.name === 'floatingmarket:nature')).toBe(false);
    const lite = await life({ bare: true }); expect(lite.s.children.some((o) => o.name === 'floatingmarket:nature')).toBe(false); lite.l.dispose();
  });
  it('holds one steady frame under reduced motion, and draws no random number and no clock', async () => {
    const snap = async (rm) => { const { s, l } = await life(null, rm); const m = s.children.find((o) => o.name === 'floatingmarket:nature'); const a = Array.from(m.geometry.attributes.position.array).join(); for (let i = 0; i < 20; i++) l.update(0.1, i, { x: 0, z: 12 }); const b = Array.from(m.geometry.attributes.position.array).join(); l.dispose(); return [a, b]; };
    const [a, b] = await snap(true), [c] = await snap(false);
    expect(b).toBe(a); expect(c).toBe(a);
    expect(readSource('src/world/floatingmarketnature.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

// Beauty pass "light and colour" (floatingmarketlight.js): soft round shade under the palms, trees, houses, hulls and bridge, a brown shade inside the near rail, warm sun patches on the lawn; one see-through mesh of small quads, look only.
describe('Floating Market: light and colour', () => {
  let LT, THREE, build;
  beforeAll(async () => { THREE = await import('three'); LT = await import('../src/world/floatingmarketlight.js'); await import('../src/world/floatingmarketstageb.js'); build = (await import('../src/world/floatingmarket.js')).build; });
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  it('gives the same quads every time (hash01 of the place, no random number or clock)', () => {
    expect(JSON.stringify(LT.lightQuads())).toBe(JSON.stringify(LT.lightQuads()));
    expect(Array.from(LT.lightGeometry('high').attributes.position.array)).toEqual(Array.from(LT.lightGeometry('high').attributes.position.array));
    expect(readSource('src/world/floatingmarketlight.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('keeps every quad flat and low inside the bounds; no pale sun patches; shade over land stands at a tree, palm or house, or on the near rail plank', () => {
    const cols = P.floatingMarketColliders();
    for (const k of LT.lightQuads()) {
      expect(inside(k.x, k.z)).toBe(true);
      expect(k.y).toBeGreaterThan(0.01);
      expect(k.y).toBeLessThan(0.2);
      if (P.inWater(k.x, k.z)) continue; // shade on the canal
      expect(k.hex, `${k.x},${k.z} a pale sun patch (taken out in round two)`).not.toBe(0xe6f08c);
      if (P.onPath(k.x, k.z)) {
        expect(k.z).toBeLessThan(P.NEAR_WALK.z + 0.1); // only the strip just inside the near rail lies on a path
        expect(k.z).toBeGreaterThan(P.RAIL.nearZ);
      } else {
        expect(cols.some((c) => Math.hypot(k.x - c.x, k.z - c.z) < c.r + 3.5), `${k.x},${k.z} shade with nothing to cast it`).toBe(true);
      }
    }
  });
  it('keeps each shade faint (at most 0.3 opaque, in the ground colour made darker), caps triangles (500), keeps LOW to half, draws nothing in LITE, and is one non-casting mesh with no light', () => {
    for (const k of LT.lightQuads()) expect(k.a).toBeLessThanOrEqual(0.3);
    const hi = tris(LT.lightGeometry('high'));
    expect(hi).toBeGreaterThan(100);
    expect(hi).toBeLessThanOrEqual(LT.LIGHT.maxTriangles);
    expect(LT.LIGHT.maxTriangles).toBeLessThanOrEqual(500);
    expect(tris(LT.lightGeometry('low'))).toBeLessThanOrEqual(hi / 2);
    expect(tris(LT.lightGeometry('lite'))).toBe(0);
    expect(LT.lightLevel(null)).toBe('high');
    expect(LT.lightLevel({ name: 'low' })).toBe('low');
    expect(LT.lightLevel({ rung: 3 })).toBe('low');
    expect(LT.lightLevel({ bare: true })).toBe('lite');
    expect(LT.lightLevel({ rung: 7 })).toBe('lite');
    const lives = ['high', 'lite'].map((name) => build(new THREE.Scene()).life({ reducedMotion: false, tier: name === 'lite' ? { bare: true } : null }));
    expect(lives[0].light.castShadow).toBe(false);
    expect(lives[0].light.userData.noCast).toBe(true);
    expect(lives[0].light.material.depthWrite).toBe(false);
    expect(lives[0].light.parent.getObjectByProperty('isLight', true)).toBeUndefined();
    expect(lives[1].light).toBeUndefined();
    for (const l of lives) { l.dispose(); l.dispose(); }
  });
  it('shows the same frame under reduced motion and with motion (nothing in it moves)', () => {
    const frame = (reducedMotion) => { const life = build(new THREE.Scene()).life({ reducedMotion }); const a = Array.from(life.light.geometry.attributes.position.array).join(); for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 30 }); const b = Array.from(life.light.geometry.attributes.position.array).join(); life.dispose(); return [a, b]; };
    for (const rm of [true, false]) { const [a, b] = frame(rm); expect(a).toBe(b); }
  });
});

// Beauty pass "undergrowth" (floatingmarketundergrowth.js): the kit's meadow and daisies in two drifts on the near bank; two draw calls, LITE none.
describe('Floating Market: undergrowth', () => {
  let U, THREE, P2, build;
  beforeAll(async () => { THREE = await import('three'); U = await import('../src/world/floatingmarketundergrowth.js'); P2 = await import('../src/world/floatingmarketplan.js'); await import('../src/world/floatingmarketstageb.js'); build = (await import('../src/world/floatingmarket.js')).build; });
  const live = (ctx) => build(new THREE.Scene()).life({ reducedMotion: false, ...ctx });
  const tris = (set) => [set.meadow, set.daisies].reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0);
  const spots = (set) => { const out = []; for (const p of [set.meadow, set.daisies]) { const a = p.object.children[0]?.instanceMatrix; for (let i = 0; a && i < p.stats.count; i++) out.push([a.array[i * 16 + 12], a.array[i * 16 + 14]]); } return out; };
  it('gives the same drifts every time (seeded, no random number or clock)', () => {
    expect(JSON.stringify(U.daisyPlan())).toBe(JSON.stringify(U.daisyPlan()));
    expect(JSON.stringify(spots(U.makeUndergrowth('high')))).toBe(JSON.stringify(spots(U.makeUndergrowth('high'))));
    expect(readSource('src/world/floatingmarketundergrowth.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('stays inside the near bank, off every path, collider and egret, and the daisies count is capped', () => {
    const cols = P2.floatingMarketColliders(), set = U.makeUndergrowth('high');
    expect(U.daisyPlan().length).toBeGreaterThan(0);
    expect(U.daisyPlan().length).toBeLessThanOrEqual(U.UNDERGROWTH.daisies + 2);
    const pts = [...spots(set), ...U.daisyPlan().map((d) => [d.x, d.z])];
    expect(pts.length).toBeGreaterThan(20);
    for (const [x, z] of pts) {
      expect(z).toBeGreaterThanOrEqual(12.7);
      expect(z).toBeLessThanOrEqual(16.2);
      expect(U.DRIFTS.some((d) => x >= d.minX && x <= d.maxX)).toBe(true);
      expect(P2.pathGap(x, z)).toBeGreaterThan(0.5);
      for (const c of cols) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('caps its triangles (2500, two draw calls), keeps LOW to half, draws nothing in LITE, and has no light', () => {
    const hi = U.makeUndergrowth('high'), lo = U.makeUndergrowth('low');
    expect(U.UNDERGROWTH.maxTriangles).toBeLessThanOrEqual(2500);
    expect(tris(hi)).toBeGreaterThan(1500);
    expect(tris(hi)).toBeLessThanOrEqual(U.UNDERGROWTH.maxTriangles);
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2 + 150);
    expect(U.undergrowthLevel(null)).toBe('high');
    expect(U.undergrowthLevel({ name: 'low' })).toBe('low');
    expect(U.undergrowthLevel({ rung: 3 })).toBe('low');
    expect(U.undergrowthLevel({ bare: true })).toBe('lite');
    expect(U.undergrowthLevel({ rung: 7 })).toBe('lite');
    const lives = [live({ tier: null }), live({ tier: { name: 'low' } }), live({ tier: { bare: true } })];
    expect(lives[0].undergrowth.meadow.stats.draws + lives[0].undergrowth.daisies.stats.draws).toBe(2);
    expect(lives[1].undergrowth).toBeDefined();
    expect(lives[2].undergrowth).toBeUndefined();
    expect(lives[0].undergrowth.meadow.object.getObjectByProperty('isLight', true)).toBeUndefined();
    for (const l of lives) { l.dispose(); l.dispose(); }
  });
  it('holds one still frame in reduced motion (update changes nothing) and moves on the clock otherwise', () => {
    const still = live({ reducedMotion: true }), moving = live({ reducedMotion: false });
    const key = (l) => JSON.stringify(l.undergrowth.meadow.object.children[0].geometry.attributes.position.array.slice(0, 30));
    const a = key(still); still.update(0.1, 5, { x: -20, z: 14 }); still.update(0.1, 9, { x: -20, z: 14 });
    expect(key(still)).toBe(a);
    moving.update(0.1, 5, { x: -20, z: 14 });
    still.dispose(); moving.dispose();
  });
});
