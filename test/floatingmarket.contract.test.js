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
      addItem: (it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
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

// Beauty pass "wild animals" (floatingmarketwild.js): carp, softshell turtles and marsh frogs, three instanced meshes in the lazy stage.
describe('Floating Market: wild animals', () => {
  let build, W;
  beforeAll(async () => { await import('../src/world/floatingmarketstageb.js'); build = (await import('../src/world/floatingmarket.js')).build; W = await import('../src/world/floatingmarketwild.js'); });
  const mats = (life) => life.wild.map((m) => Array.from(m.instanceMatrix.array.slice(0, m.count * 16)).join());
  const boats = () => [...P.routeBoats().map((p) => ({ ...p, w: P.BOAT.w, d: P.BOAT.d })), ...P.SIDE_BOATS.map((p) => ({ x: p.x, z: p.z, w: P.BOAT.w, d: P.BOAT.d })), ...P.sceneryBoats()];
  it('places the same animals every time (a seeded stream, no random number or clock)', () => {
    expect(JSON.stringify([W.fishSpots(), W.turtleSpots(), W.frogSpots()])).toBe(JSON.stringify([W.fishSpots(), W.turtleSpots(), W.frogSpots()]));
    expect(Array.from(W.fishGeometry().attributes.position.array)).toEqual(Array.from(W.fishGeometry().attributes.position.array));
    expect(readSource('src/world/floatingmarketwild.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('keeps swimmers in open water (clear of every boat, the bridge and the rails) and frogs on the lawn, off every path and collider', () => {
    for (const s of [...W.fishSpots(), ...W.turtleSpots()]) {
      expect(P.inWater(s.x - s.hx, s.z) && P.inWater(s.x + s.hx, s.z) && Math.abs(s.z) + s.hz < 8.2).toBe(true);
      expect(Math.abs(s.x - P.BRIDGE.x)).toBeGreaterThan(P.BRIDGE.w / 2 + s.hx);
      for (const b of boats()) expect(Math.abs(s.x - b.x) < b.w / 2 + s.hx && Math.abs(s.z - b.z) < b.d / 2 + s.hz, `${s.x},${s.z} on a boat`).toBe(false);
    }
    const cols = P.floatingMarketColliders();
    for (const s of W.frogSpots()) {
      expect(inside(s.x, s.z) && !P.inWater(s.x, s.z)).toBe(true);
      expect(P.pathGap(s.x, s.z)).toBeGreaterThan(1.2);
      expect(cols.some((c) => Math.hypot(s.x - c.x, s.z - c.z) < c.r + 1)).toBe(false);
    }
  });
  it('caps its numbers and triangles (2500), keeps LOW to half, draws nothing in LITE: three instanced meshes, no shadow, no light', async () => {
    expect(W.fishSpots().length).toBeLessThanOrEqual(W.WILD.fish);
    expect(W.turtleSpots().length).toBeLessThanOrEqual(W.WILD.turtles);
    expect(W.frogSpots().length).toBeLessThanOrEqual(W.WILD.frogs);
    const hi = W.wildTriangles('high');
    expect(hi).toBeGreaterThan(1500);
    expect(hi).toBeLessThanOrEqual(W.WILD.maxTriangles);
    expect(W.WILD.maxTriangles).toBeLessThanOrEqual(2500);
    expect(W.wildTriangles('low')).toBeLessThanOrEqual(hi / 2);
    expect(W.wildTriangles('lite')).toBe(0);
    expect(W.wildLevel(null)).toBe('high');
    expect(W.wildLevel({ name: 'low' })).toBe('low');
    expect(W.wildLevel({ bare: true })).toBe('lite');
    const THREE = await import('three');
    const lives = ['high', 'low', 'lite'].map((n) => build(new THREE.Scene()).life({ reducedMotion: false, tier: n === 'lite' ? { bare: true } : n === 'low' ? { name: 'low' } : null }));
    expect(lives[0].wild.length).toBe(3);
    for (const m of lives[0].wild) { expect(m.isInstancedMesh).toBe(true); expect(m.castShadow).toBe(false); expect(m.userData.noCast).toBe(true); }
    expect(lives[0].wild[0].parent.getObjectByProperty('isLight', true)).toBeUndefined();
    expect(lives[1].wild.reduce((n, m) => n + m.count, 0)).toBeLessThanOrEqual(lives[0].wild.reduce((n, m) => n + m.count, 0) / 2);
    expect(lives[2].wild).toBeUndefined();
    for (const l of lives) { l.dispose(); l.dispose(); }
  });
  it('holds one still frame under reduced motion, moves with motion, and meets the cat calmly (frogs hop away, nothing leaves its zone)', async () => {
    const THREE = await import('three');
    const still = build(new THREE.Scene()).life({ reducedMotion: true }), a = mats(still);
    for (let i = 0; i < 30; i++) still.update(0.1, i, { x: W.frogSpots()[0].x, z: W.frogSpots()[0].z - 1.5 });
    expect(mats(still)).toEqual(a);
    const live = build(new THREE.Scene()).life({ reducedMotion: false });
    for (let i = 0; i < 30; i++) live.update(0.1, i, { x: 0, z: 30 });
    expect(mats(live)).not.toEqual(a);
    const frog = W.frogSpots()[0], before = mats(live)[2];
    for (let i = 0; i < 40; i++) live.update(0.1, 30 + i, { x: frog.x, z: frog.z - 1.5 });
    expect(mats(live)[2]).not.toBe(before);
    for (const m of live.wild) for (let i = 0; i < m.count; i++) { const e = m.instanceMatrix.array; expect(Number.isFinite(e[i * 16 + 12] + e[i * 16 + 14])).toBe(true); expect(inside(e[i * 16 + 12], e[i * 16 + 14])).toBe(true); }
    expect(P.floatingMarketColliders().length).toBe(P.railPosts().length + 1 + P.stiltHouses().length + P.palms().length + P.farTrees().length);
    still.dispose(); live.dispose();
  });
});
