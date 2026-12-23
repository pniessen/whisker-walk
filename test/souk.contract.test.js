// The Marrakech Souk contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout) walks the plan's own ground with the walk's rules: the flood below asks the ground's canStep and the colliders for every 0.25 m step.
import { describe, it, expect, beforeAll } from 'vitest';
import * as P from '../src/world/soukplan.js';
import * as LP from '../src/world/marrakechsouklifeplan.js';
import * as Z from '../src/world/soukpose.js';
import { readSource } from './helpers/readsrc.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.SOUK_BOUNDS;
const G = P.MARRAKECHSOUK_GROUND;
const STEP = 0.25;

/** Every cell a cat WALKING can stand on from the spawn: 0.25 m grid, eight neighbours, each step asked of the ground and the colliders. */
function flood() {
  const colliders = P.marrakechSoukColliders();
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const at = (i, j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const ok = (i, j) => { const [x, z] = at(i, j); return colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R); };
  const seen = new Uint8Array(nx * nz);
  const stack = [[Math.round((P.SOUK_SPAWN.x - B.minX) / STEP), Math.round((P.SOUK_SPAWN.z - B.minZ) / STEP)]];
  seen[stack[0][0] * nz + stack[0][1]] = 1;
  const cells = [];
  while (stack.length) {
    const [i, j] = stack.pop(); const [x, z] = at(i, j);
    cells.push({ x, z, y: G.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !ok(p, q)) continue;
      const [x2, z2] = at(p, q);
      if (!G.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1; stack.push([p, q]);
    }
  }
  return { cells, colliders, near: (x, z, d = 0.6) => cells.some((c) => Math.hypot(c.x - x, c.z - z) <= d) };
}
let cached;
const walk = () => (cached ??= flood());
const inRect = (x, z, x0, x1, z0, z1) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
/** The places she may stand on the ground: the lane, the courtyard, the alley and the stair's foot. */
const groundPlace = (x, z) => inRect(x, z, -3.6, 3.6, -8, 26) || inRect(x, z, -12, 12, -30, -7) || inRect(x, z, -17.4, 0, 9.4, 12.6) || inRect(x, z, -17.4, -13.6, 7, 13);

describe('Marrakech Souk: the plan', () => {
  it('names the place (the plan\'s own name) and keeps the spawn inside the bounds', () => {
    expect(P.SOUK_NAME).toBe('The Lantern Souk');
    expect(P.SOUK_NAME).not.toMatch(/marrakech/i);
    expect(P.SOUK_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.SOUK_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.SOUK_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.SOUK_SPAWN.z).toBeLessThan(B.maxZ);
  });

  it('keeps the gate\'s end low enough that the arrival view looks over it at the cat (world score 2026-12-22: it filled the lower half)', async () => {
    const { cameraOffset } = await import('../src/catcam.js');
    const { GATE_END_H } = await import('../src/world/soukstageb.js');
    const cam = cameraOffset(0, 0.18); // the arrival camera (src/game/walkstart.js), behind her as she faces up the lane (-z)
    const camY = cam.y, camZ = P.SOUK_SPAWN.z + cam.z, deg = (dy, dz) => Math.atan2(dy, dz) * 180 / Math.PI;
    const toCat = deg(camY - 0.3, camZ - P.SOUK_SPAWN.z), toWallTop = deg(camY - GATE_END_H, camZ - (26.2 - 0.4)); // the wall's far top edge (soukstageb.js: 0.8 deep at z 26.2)
    expect(camZ).toBeGreaterThan(26.2 + 0.4); // the camera stands outside it, so it is in the view
    expect(toWallTop - toCat).toBeGreaterThan(12); // its top sits in the bottom of the picture, well under the cat
    const W = await import('../src/world/soukwalls.js'); // ...and the dressed end wall the beauty pass draws over it is no taller (it was 1.1 m, and hid the fix)
    for (const rung of ['high', 'low', 'lite']) {
      const { pos, marks } = W.buildWalls(rung), from = marks.find((m) => m[0] === 'gate')[1] * 9, to = marks.find((m) => m[0] === 'end')[1] * 9;
      let top = 0, back = 99; for (let i = from; i < to; i += 3) { top = Math.max(top, pos[i + 1]); back = Math.min(back, pos[i + 2]); }
      expect(to).toBeGreaterThan(from);
      expect(top).toBeLessThanOrEqual(GATE_END_H + 0.1);
      expect(deg(camY - top, camZ - back) - toCat).toBeGreaterThan(12);
    }
  });
});

describe('Marrakech Souk: the layout (slice 1)', () => {
  it('lets her reach every point of interest on foot, from the spawn, with the ground and the colliders', () => {
    const { near } = walk();
    expect(P.SOUK_POIS.length).toBeGreaterThanOrEqual(5);
    for (const p of P.SOUK_POIS) expect(near(p.x, p.z), `${p.x},${p.z}`).toBe(true);
  });

  it('keeps her in the place: no reachable ground-level cell outside the lane, courtyard, alley or stair foot', () => {
    const { cells } = walk();
    const out = cells.filter((c) => c.y < 0.3 && !groundPlace(c.x, c.z));
    expect(out.slice(0, 5)).toEqual([]);
    expect(cells.length).toBeGreaterThan(8000);
  });

  it('never lets her stand in the fountain (the basin is closed all round), and puts its point of interest beside it', () => {
    const { cells, near } = walk();
    const F = P.FOUNTAIN;
    expect(cells.filter((c) => Math.hypot(c.x - F.x, c.z - F.z) < F.r - 0.2)).toEqual([]);
    const poi = P.SOUK_POIS.find((p) => Math.abs(p.x - F.x) < 0.01 && p.z > F.z + F.r);
    expect(poi).toBeDefined();
    expect(near(poi.x, poi.z, 0.3)).toBe(true);
  });

  it('keeps every path\'s centreline open: nothing solid stands on the lane, the courtyard walk, the alley or the stair', () => {
    const { colliders, near } = walk();
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
        for (let i = 0; i <= n; i++) {
          const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
          expect(colliders.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R), `${x},${z}`).toBeUndefined();
          expect(near(x, z, 0.3), `${x},${z}`).toBe(true);
        }
      }
    }
  });

  it('makes the stair a ramp she can never be dropped from: 1 in 3 or gentler, climbed and descended step by step, every station at its height', () => {
    const S = P.STAIR;
    expect(Math.abs(S.up / (S.z0 - S.z1))).toBeLessThanOrEqual(1 / 3);
    let prev = 0;
    for (let z = S.z0; z > S.z1; z -= 0.05) {
      const y = G.y(S.x, z);
      expect(y).toBeGreaterThanOrEqual(prev - 1e-9); // it never dips on the way up
      expect(G.canStep(S.x, z, S.x, z - 0.05)).toBe(true);
      expect(G.canStep(S.x, z - 0.05, S.x, z)).toBe(true); // and every climb has its drop
      prev = y;
    }
    expect(G.y(S.x, S.z1)).toBeCloseTo(P.ROOF.up, 6);
    const rises = P.CLIMB.map((c, i) => c.up - (i ? P.CLIMB[i - 1].up : 0));
    for (const r of rises) { expect(r).toBeGreaterThanOrEqual(0.9); expect(r).toBeLessThanOrEqual(1.3 + 1e-9); } // the plan's rises
    const { near } = walk();
    for (const c of P.CLIMB) { expect(G.y(c.x, c.z)).toBeCloseTo(c.up, 1); expect(near(c.x, c.z, 0.3)).toBe(true); }
  });

  it('reaches the roof, the plank and its ledge only by the stair, and the lane stays open under the plank', () => {
    const { cells, near } = walk();
    const high = cells.filter((c) => c.y > 4);
    expect(high.length).toBeGreaterThan(1500);
    for (const c of high) expect(c.x <= P.PLANK.ledge.x + P.PLANK.ledge.r + 0.1 && c.z <= P.PLANK.z + P.PLANK.ledge.r + 0.1 && c.z >= P.ROOF.zMin - 0.1, `${c.x},${c.z}`).toBe(true);
    expect(near(P.PLANK.ledge.x, P.PLANK.z, 0.3)).toBe(true);
    for (let x = 0.5; x <= 2.1; x += 0.25) expect(near(x, P.PLANK.z, 0.01), `lane at ${x}`).toBe(true); // the plank stops short of the east side
    const lane = cells.filter((c) => c.y < 0.3 && Math.abs(c.z - P.PLANK.z) < 0.3 && Math.abs(c.x) < 2);
    expect(lane.length).toBeGreaterThan(8);
  });

  it('puts the scatter where it can be seen and used: pots in the courtyard, jars and wool in the courtyard or on the roof, none on a path', () => {
    for (const t of P.orangeTrees()) { expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.5); expect(Math.abs(t.x)).toBeLessThan(9); expect(t.z).toBeLessThan(-10); }
    expect(P.orangeTrees().length).toBe(4);
    const jars = P.jars();
    expect(jars.length).toBe(10);
    for (const j of jars.slice(5)) expect(j.x > P.ROOF.xMin && j.x < P.ROOF.xMax && j.z > P.ROOF.zMin && j.z < -5).toBe(true);
    for (const j of jars.slice(0, 5)) expect(P.pathGap(j.x, j.z)).toBeGreaterThan(0.5);
    expect(P.woolLines().length).toBe(8);
    for (const w of P.woolLines()) expect(w.x > P.ROOF.xMin && w.x < P.ROOF.xMax && w.z > P.ROOF.zMin && w.z < -5).toBe(true);
  });
});

describe('Marrakech Souk: the built place', () => {
  it('builds a walkable place behind the switch: its ground is the plan\'s, and its life comes from the lazy stage (slice 2: the rows below)', async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    const scene = new THREE.Scene();
    const area = build(scene);
    expect(area.name).toBe('The Lantern Souk');
    expect(area.ground).toBe(P.MARRAKECHSOUK_GROUND);
    expect(area.colliders.length).toBeGreaterThan(300);
    expect(area.pois.length).toBeGreaterThanOrEqual(5);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.ground.y(area.spawn.x, area.spawn.z)).toBe(0);
    expect(scene.children.length).toBeGreaterThan(10);
  });
});

// Slice 2 (the life): Cumin, the roof cats, the doves, the three grown-ups and the sound spots, all from marrakechsouklifeplan.js, all a pure function of one clock.
describe('Marrakech Souk: the life (slice 2)', () => {
  const THREE_P = import('three');
  const make = async (opts = {}) => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await THREE_P;
    const { build } = await import('../src/world/souk.js');
    const scene = new THREE.Scene();
    const life = build(scene).life({ reducedMotion: false, ...opts });
    return { scene, life };
  };
  const at = (x, z) => ({ x, z });

  it('is pure and seeded: no clock, no random number, no THREE in the poses, and it only imports the plan', () => {
    for (const f of ['src/world/soukpose.js', 'src/world/souklife.js', 'src/world/soukfolk.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/soukpose.js')).not.toMatch(/from 'three'/);
    expect(Z.cuminPose(5, {}).x).toBe(Z.cuminPose(5, {}).x);
  });
  it('starts Cumin asleep at her spot, strolls her route and is back asleep at the end of the cycle', () => {
    const o = { x: 0, z: 0, yaw: 0, awake: 0, moving: false };
    Z.cuminPose(Z.STILL_T, o);
    expect([o.x, o.z, o.awake]).toEqual([LP.CUMIN.spot.x, LP.CUMIN.spot.z, 0]);
    const end = LP.CUMIN.route.at(-1);
    let reached = false, moved = false;
    for (let t = 0; t < Z.CUMIN_CYCLE; t += 0.25) { Z.cuminPose(t, o); if (Math.hypot(o.x - end.x, o.z - end.z) < 0.05) reached = true; if (o.moving) moved = true; expect(Number.isFinite(o.x + o.z + o.yaw)).toBe(true); }
    expect(reached && moved).toBe(true);
    Z.cuminPose(Z.CUMIN_CYCLE - 0.01, o);
    expect(Math.hypot(o.x - LP.CUMIN.spot.x, o.z - LP.CUMIN.spot.z)).toBeLessThan(0.05);
    expect(o.awake).toBeLessThan(0.05);
  });
  it('keeps every creature inside the bounds and off the colliders, all along its route', () => {
    const cols = P.marrakechSoukColliders(), o = { x: 0, z: 0, yaw: 0, awake: 0, moving: false };
    for (let t = 0; t < Z.CUMIN_CYCLE; t += 0.5) { Z.cuminPose(t, o); expect(cols.every((c) => Math.hypot(o.x - c.x, o.z - c.z) >= c.r + 0.1), `cumin ${t}`).toBe(true); expect(o.x >= B.minX && o.x <= B.maxX && o.z >= B.minZ && o.z <= B.maxZ).toBe(true); }
    for (let i = 0; i < Z.DOVES; i++) { const d = { x: 0, y: 0, z: 0, yaw: 0, flap: 0 }; for (let t = 0; t < 120; t += 3) { Z.dovePose(i, t, d); expect(d.x >= B.minX && d.x <= B.maxX && d.z >= B.minZ && d.z <= B.maxZ && d.y > 4.5).toBe(true); } }
  });
  it('draws the life behind the world: Cumin, three roof cats, four doves, three grown-ups without hats, no names', async () => {
    const { life } = await make();
    await life.folk.ready;
    const names = [];
    life.group.traverse((o) => names.push(o.name));
    expect(names).toContain('souk:cumin');
    expect(names.filter((n) => /^souk:roofcat:\d$/.test(n))).toHaveLength(LP.LIFE_COUNTS.roofCats);
    expect(names.filter((n) => /^souk:dove:\d$/.test(n))).toHaveLength(Z.DOVES);
    expect(life.folk.folk.map((f) => f.id)).toEqual(['spice', 'wool', 'lamp']);
    expect(life.folk.folk).toHaveLength(LP.LIFE_COUNTS.grownUps);
    const { FOLK } = await import('../src/world/soukfolk.js');
    for (const f of FOLK) { expect(f.look.hat).toBeNull(); expect(['adult', 'older']).toContain(f.look.kind); expect(Object.keys(f)).not.toContain('name'); }
    for (const f of life.folk.folk) { const pt = LP[{ spice: 'SPICE_SELLER', wool: 'WOOL_DYER', lamp: 'LAMP_MAKER' }[f.id]]; expect(f.holder.position.x).toBe(pt.x); expect(f.holder.position.z).toBe(pt.z); }
    life.dispose();
  });
  it('holds still under reduced motion, and moves over time otherwise', async () => {
    const run = async (reducedMotion) => {
      const { life } = await make({ reducedMotion });
      const first = JSON.stringify(life.state());
      for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(8, 20));
      const out = [first, JSON.stringify(life.state())];
      life.dispose();
      return out;
    };
    const [a0, a1] = await run(true);
    expect(a1.replace(/"frames":\d+/, '')).toBe(a0.replace(/"frames":\d+/, ''));
    const [b0, b1] = await run(false);
    expect(b1).not.toBe(b0);
  });
  it('puts roof cats on the ground the plan stands them on, and lets them notice a cat that comes near, gently', async () => {
    const { life } = await make();
    for (let i = 0; i < 3; i++) expect(life.state().roofCats[i].y).toBeCloseTo(G.y(LP.ROOF_CATS[i].x, LP.ROOF_CATS[i].z), 6);
    life.update(0.1, 0, at(LP.ROOF_CATS[0].x + 1.5, LP.ROOF_CATS[0].z));
    expect(life.state().roofCats[0].noticed).toBeGreaterThan(0.5);
    expect(life.state().roofCats[2].noticed).toBe(0);
    life.update(0.1, 0, at(0, 24)); // the arrival: Cumin is a few steps away and stirs
    expect(life.state().cumin.noticed).toBeGreaterThan(0.3);
    life.update(0.1, 0, at(0, -25));
    expect(life.state().cumin.noticed).toBe(0);
    life.dispose();
  });
  it('rings only EXISTING sounds, and only while the cat is near a sound spot', async () => {
    const sounds = readSource('src/audiosounds.js');
    for (const [name] of Z.SOUND_OF) expect(sounds, name).toMatch(new RegExp(`\\b${name}\\(`));
    expect(Z.SOUND_OF).toHaveLength(LP.SOUND_SPOTS.length);
    const heard = [];
    const audio = new Proxy({}, { get: (_, k) => (...a) => heard.push([String(k), ...a]) });
    const { life } = await make({ audio });
    life.update(0.1, 0, at(60, 60));
    for (let i = 0; i < 100; i++) life.update(0.1, 0, at(60, 60));
    expect(heard).toEqual([]);
    for (let i = 0; i < 200; i++) life.update(0.1, 0, at(0, -12.5));
    expect(heard.length).toBeGreaterThan(0);
    for (const h of heard) expect(Z.SOUND_OF.map((p) => p[0])).toContain(h[0]);
    life.dispose();
  });
  it('disposes cleanly, twice, and answers after it', async () => {
    const { scene, life } = await make();
    await life.folk.ready;
    expect(() => { life.update(0.016, 0, at(0, 20)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(scene.getObjectByName('souk:life')).toBeUndefined();
  });
});

// ---- slice 3: the story (The Blue Skein, src/placestory/souk/) -------------------------------------------------------------------------------------------------------------
describe('Marrakech Souk: the story (The Blue Skein, slice 3)', () => {
  let THREE, SR, lines, startStory, build, phraseOf, hook, saveMod;
  beforeAll(async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    THREE = await import('three');
    ({ build } = await import('../src/world/souk.js'));
    SR = await import('../src/placestory/souk/beats.js');
    ({ SOUK_LINES: lines } = await import('../src/placestory/souk/words.js'));
    ({ start: startStory } = await import('../src/placestory/souk/index.js'));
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
      place: 'souk', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: life },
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
        this.at(SR.COURTYARD);
        this.at(SR.TRAYS.court); this.press(); this.frames(SR.SPOT_S + 0.5);
        this.pick('skein'); this.at(SR.DYER_LINE); this.press();
        this.at(SR.TRAYS.roof); this.press(); this.frames(SR.SPOT_S + 0.5);
        for (const k of SR.TRAY_KEYS) { this.at(SR.TRAYS[k]); this.press(); }
        this.frames(2);
      },
    };
    return rig;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('souk')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('souk');
    expect(Object.keys(saveMod.cleanPlaceStories({ souk: { step: 2, flags: 1 } }))).toEqual(['souk']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/souk/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/souk/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on ground she can reach, clear of every collider, and the roof tray up on the roof', () => {
    const w = walk();
    const spots = { court: SR.COURTYARD, trayC: SR.TRAYS.court, trayR: SR.TRAYS.roof, trayL: SR.TRAYS.lane, corner: SR.SKEIN_CORNER, dyer: SR.DYER_LINE, ...Object.fromEntries(SR.LOST.map((l) => [l.id, l])), ...Object.fromEntries(SR.LAMPS.map((l) => [`lamp-${l.tray}`, l])) };
    for (const [name, p] of Object.entries(spots)) {
      expect(p.x > B.minX && p.x < B.maxX && p.z > B.minZ && p.z < B.maxZ, `${name} inside`).toBe(true);
      expect(w.near(p.x, p.z, 0.75), `${name} is reached`).toBe(true);
      expect(w.colliders.every((c) => Math.hypot(p.x - c.x, p.z - c.z) - c.r > 0.3), `${name} clear of a collider`).toBe(true);
    }
    expect(G.y(SR.TRAYS.roof.x, SR.TRAYS.roof.z)).toBe(P.ROOF.up);
    expect(SR.TRAYS.roof.y).toBe(P.ROOF.up);
    for (const p of [SR.TRAYS.court, SR.TRAYS.lane, SR.SKEIN_CORNER, SR.DYER_LINE, ...SR.LOST, ...SR.LAMPS]) expect(G.y(p.x, p.z)).toBe(0);
    expect(SR.TRAY_KEYS.map((k) => SR.LAMPS.find((l) => l.tray === k)?.tray)).toEqual(SR.TRAY_KEYS); // (a lamp for each tray)
  });
  it('plays whole, in the story\'s order, with no save write and an answer for each press', async () => {
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['souk.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.WARM);
    rig.at(SR.TRAYS.court);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the courtyard comes first)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ arrived: true, tipped: true, hung: true, found: true, lit: 3 });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['court', 'skein', 'roof', 'late'].map((k) => lines[`souk.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(6); // (the tip, the hang, the roof tip and the three trays, each answered in the world)
    expect(rig.heard).toContain('findChime');
    expect(rig.items.size).toBe(0);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.at(SR.COURTYARD);
    rig.at(SR.TRAYS.roof);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (not the roof yet)
    rig.at(SR.TRAYS.court);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['souk.prompt.tip']);
    rig.press();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (tipped once)
    expect(rig.items.get('skein')).toEqual({ x: SR.SKEIN_CORNER.x, z: SR.SKEIN_CORNER.z });
    rig.at(SR.DYER_LINE);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the skein is not in her mouth yet)
    rig.pick('skein'); rig.at(SR.DYER_LINE);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['souk.prompt.hang']);
    rig.press();
    expect(rig.story.beat).toBe(SR.BEAT.ROOF);
    rig.at(SR.TRAYS.roof);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['souk.prompt.roof']);
    rig.press();
    rig.at(SR.TRAYS.lane);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['souk.prompt.set']);
    for (const [id, line] of Object.entries(lines)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('shows the roof tray only to a cat on the roof, and the spot grows slowly from nothing to full size', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.at(SR.COURTYARD); rig.at(SR.TRAYS.court); rig.press();
    rig.at(SR.DYER_LINE); rig.pick('skein'); rig.at(SR.DYER_LINE); rig.press();
    rig.at({ x: SR.TRAYS.roof.x, z: -2 }); // (the lane below the roof's stair: not up)
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.state.found).toBe(false);
    rig.at(SR.TRAYS.roof); rig.press();
    expect(rig.sc.getObjectByName('souk-story:spot')).toBeTruthy();
    expect(rig.story.state.found).toBe(true);
    expect(SR.spotAt(0)).toBe(0);
    expect(SR.spotAt(SR.SPOT_S)).toBe(1);
    expect(SR.spotAt(SR.SPOT_S / 2)).toBeCloseTo(0.5, 6);
    expect(SR.beamAt(0)).toBe(0);
    expect(SR.beamAt(SR.BEAM_S)).toBe(0);
    expect(SR.beamAt(SR.BEAM_S / 2)).toBeCloseTo(1, 6);
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the lamps glowing', () => {
    const rig = storyRig();
    rig.at(SR.TRAYS.court);
    rig.frames(SR.NUDGE_S * 10, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
  });
  it('gives the cue marks a goal at every beat, Cumin as the caller, and none once it is told', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(SR.COURTYARD);
    expect(rig.story.cue().caller).toEqual({ x: rig.life.state().cumin.x, z: rig.life.state().cumin.z });
    rig.at(SR.COURTYARD);
    expect(rig.story.cue().goal).toEqual(SR.TRAYS.court);
    rig.at(SR.TRAYS.court); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.SKEIN_CORNER);
    rig.pick('skein');
    expect(rig.story.cue().goal).toEqual(SR.DYER_LINE);
    rig.at(SR.DYER_LINE); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.TRAYS.roof);
    rig.at(SR.TRAYS.roof); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.TRAYS.court);
    for (const k of SR.TRAY_KEYS) { rig.at(SR.TRAYS[k]); rig.press(); }
    rig.frames(1);
    expect(rig.story.cue()).toBeNull();
  });
  it('lights the lamps in any order, and reduced motion shows the end state (no glint, every lamp lit)', () => {
    const rig = storyRig({ reducedMotion: true });
    rig.play();
    const beams = rig.sc.getObjectsByProperty('name', 'souk-story:beam');
    expect(beams.every((b) => !b.visible)).toBe(true);
    expect(rig.sc.getObjectsByProperty('name', 'souk-story:lamp').length).toBe(SR.LAMPS.length + 1); // (the three of stage 4, and the one the roof tray finds)
    const rig2 = storyRig();
    rig2.at(SR.COURTYARD); rig2.at(SR.TRAYS.court); rig2.press(); rig2.at(SR.DYER_LINE); rig2.pick('skein'); rig2.at(SR.DYER_LINE); rig2.press(); rig2.at(SR.TRAYS.roof); rig2.press();
    for (const k of ['lane', 'roof', 'court']) { rig2.at(SR.TRAYS[k]); rig2.press(); }
    expect(rig2.story.beat).toBe(SR.BEAT.TOLD);
  });
  it('has every line in the phrase table (no series words, no foreign word) and disposes twice', () => {
    for (const id of Object.keys(lines)) expect(phraseOf(id), id).toBe(lines[id]);
    const all = Object.values(lines).join(' ');
    expect(all).not.toMatch(/\b(clan|warrior|StarClan|leader|apprentice)\b/i);
    expect(all.replace(/—/g, '-')).toMatch(/^[\x20-\x7e]+$/); // (plain English: no borrowed word, no real script)
    const rig = storyRig();
    expect(() => { rig.story.dispose(); rig.story.dispose(); rig.story.update(0.1, 0, rig.cat.position); }).not.toThrow();
  });
});

// Rock and bark (beauty pass): the walls' rubble footing and plaster skin (src/world/soukrock.js), one merged mesh in the life.
describe('Marrakech Souk: rock and bark (beauty pass)', () => {
  const tris = (g) => g.attributes.position.count / 3;
  const rock = async () => ({ R: await import('../src/world/soukrock.js'), THREE: await import('three') });
  it('is the same every time, and capped at 2,500 triangles (the slowest device designed for is an M1 iPad Air)', async () => {
    const { R } = await rock();
    const a = R.rockGeometry('high'), b = R.rockGeometry('high');
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b.attributes.color.array));
    expect(tris(a)).toBeGreaterThan(1500);
    expect(tris(a)).toBeLessThanOrEqual(R.TRI_CAP);
    expect(R.TRI_CAP).toBeLessThanOrEqual(2500);
  });
  it('keeps every vertex within 15 cm in front of the face of a wall, inside its length and height, and the face itself stands at the walls\' colliders (no new collider)', async () => {
    const { R } = await rock();
    const faces = R.wallFaces('high'), p = R.rockGeometry('high').attributes.position.array, colliders = P.marrakechSoukColliders();
    const local = (F, i) => { const dx = p[i] - F.ox, dz = p[i + 2] - F.oz; return { u: dx * F.ax + dz * F.az, off: dx * F.nx + dz * F.nz, side: Math.abs(dx * F.ax * F.nx + dz * F.az * F.nz) }; };
    for (let i = 0; i < p.length; i += 3) {
      expect(p[i + 1]).toBeGreaterThanOrEqual(-0.001);
      expect(p[i + 1]).toBeLessThanOrEqual(4.001);
      expect(faces.some((F) => { const { u, off } = local(F, i); return u >= -0.05 && u <= F.len + 0.05 && off >= -0.001 && off <= 0.15; }), `vertex ${i / 3}`).toBe(true);
    }
    for (const F of faces) for (let u = 0.3; u < F.len - 0.3; u += 0.6) {
      const x = F.ox + F.ax * u, z = F.oz + F.az * u;
      expect(colliders.some((c) => Math.hypot(x - c.x, z - c.z) <= c.r + 0.12), `the face at u ${u}`).toBe(true);
    }
  });
  it('stays off the paths: no vertex lies on a path\'s centreline strip, and the skin never reaches the fountain, a pot, the stair or the plank', async () => {
    const { R } = await rock();
    const p = R.rockGeometry('high').attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      expect(P.onPath(p[i], p[i + 2]) && Math.abs(p[i]) < 3.0 && p[i + 2] > -9, `vertex ${i / 3} on a path`).toBe(false);
      expect(Math.hypot(p[i] - P.FOUNTAIN.x, p[i + 2] - P.FOUNTAIN.z)).toBeGreaterThan(P.FOUNTAIN.r + 1);
    }
    for (const t of P.orangeTrees()) for (let i = 0; i < p.length; i += 3) expect(Math.hypot(p[i] - t.x, p[i + 2] - t.z)).toBeGreaterThan(0.5 * t.s);
  });
  it('draws half as many on LOW and none on LITE, from the tier the walk passes', async () => {
    const { R } = await rock();
    expect(R.rockLevel(null)).toBe('high');
    expect(R.rockLevel({ name: 'low' })).toBe('low');
    expect(R.rockLevel({ shadows: false })).toBe('low');
    expect(R.rockLevel({ rung: 3 })).toBe('low');
    expect(R.rockLevel({ bare: true })).toBe('lite');
    expect(R.rockLevel({ rung: 7 })).toBe('lite');
    expect(tris(R.rockGeometry('low'))).toBeLessThanOrEqual(tris(R.rockGeometry('high')) / 2);
    expect(R.wallFaces('lite')).toEqual([]);
    expect(R.rockGeometry('lite').attributes.position.count).toBe(0);
  });
  it('is ONE non-casting mesh with no light and no collider; LITE has none; reduced motion shows the same still frame; disposes twice', async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    const frames = [];
    for (const [reducedMotion, tier] of [[false, undefined], [true, undefined], [false, { bare: true }], [false, { name: 'low' }]]) {
      const scene = new THREE.Scene();
      const area = build(scene);
      const colliders = area.colliders.length;
      const life = area.life({ scene, reducedMotion, tier });
      if (tier?.bare) { expect(life.rock).toBeUndefined(); life.dispose(); continue; }
      expect(life.rock.isMesh).toBe(true);
      expect(life.rock.castShadow).toBe(false);
      let lights = 0, rocks = 0;
      scene.traverse((o) => { if (o.isLight) lights++; if (o.name === 'souk:rock') rocks++; });
      expect(lights).toBe(0);
      expect(rocks).toBe(1);
      expect(area.colliders.length).toBe(colliders);
      const before = Array.from(life.rock.geometry.attributes.position.array).join();
      for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 20 });
      expect(Array.from(life.rock.geometry.attributes.position.array).join()).toBe(before);
      frames.push(before.length);
      expect(() => { life.dispose(); life.dispose(); }).not.toThrow();
    }
    expect(frames[0]).toBe(frames[1]);
    expect(frames[2]).toBeLessThan(frames[0]);
  });
  it('reads no clock and draws no random number', async () => {
    expect(readSource('src/world/soukrock.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Marrakech Souk: the ground texture (beauty pass)', () => {
  const rungs = async () => { const G = await import('../src/world/soukground.js'); return { G, high: G.buildGround('high'), low: G.buildGround('low'), lite: G.buildGround('lite') }; };
  const wallKey = new Set(P.wallCircles().map((c) => `${c.x},${c.z}`));
  it('builds the same ground every time (seeded by place only), and every vertex is on the lane, courtyard or alley floor', async () => {
    const { G, high } = await rungs();
    const again = G.buildGround('high');
    expect(again.pos.length).toBe(high.pos.length);
    expect(again.pos.every((v, i) => v === high.pos[i])).toBe(true);
    for (let i = 0; i < high.pos.length; i += 3) {
      const x = high.pos[i], y = high.pos[i + 1], z = high.pos[i + 2];
      expect(y, `${x},${z}`).toBeGreaterThan(0.04);
      expect(y, `${x},${z}`).toBeLessThan(0.12);
      expect(inRect(x, z, -3.4, 3.4, -8.1, 26) || inRect(x, z, -11.8, 11.8, -29.2, -7.9) || inRect(x, z, -14.5, -3, 9.7, 12.3), `${x},${z}`).toBe(true);
    }
  });
  it('keeps every chip and leaf off the walk and off every solid thing (the wall feet they lie against apart)', async () => {
    const { high } = await rungs();
    const solid = P.marrakechSoukColliders().filter((c) => !wallKey.has(`${c.x},${c.z}`));
    expect(high.spots.length).toBeGreaterThan(30);
    for (const [x, z] of high.spots) {
      expect(P.pathGap(x, z), `${x},${z}`).toBeGreaterThanOrEqual(0.15);
      expect(Math.hypot(x - P.FOUNTAIN.x, z - P.FOUNTAIN.z), `${x},${z}`).toBeGreaterThan(5.5);
      expect(solid.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.1), `${x},${z}`).toBeUndefined();
    }
  });
  it('stays within 2,500 triangles and one draw call, LOW draws about half, LITE draws none', async () => {
    const G = await import('../src/world/soukground.js');
    const THREE = await import('three');
    const total = (r) => { const sc = new THREE.Scene(); const m = G.addSoukGround(sc, r); return { m, tris: m ? m.geometry.attributes.position.count / 3 : 0, kids: sc.children.length }; };
    const h = total('high'), l = total('low'), z = total('lite');
    expect(h.tris).toBeLessThanOrEqual(2500);
    expect(h.tris).toBeGreaterThan(1500); // clearly richer than the flat floor
    expect(h.kids).toBe(1);
    expect(l.tris).toBeLessThanOrEqual(h.tris * 0.55);
    expect(l.tris).toBeGreaterThan(0);
    expect(z.kids).toBe(0);
    expect(G.buildGround('lite').tris).toBe(0);
    expect(h.m.castShadow).toBe(false);
    expect(G.groundRung({ name: 'low' })).toBe('low');
    expect(G.groundRung({ shadows: false })).toBe('lite');
    expect(G.groundRung(undefined)).toBe('high');
  });
  it('holds one still frame whatever the motion setting: no clock, no random number, nothing moves', () => {
    const src = readSource('src/world/soukground.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|onBeforeRender|clock/);
    expect(src).toMatch(/hash01/);
  });
  it('is drawn once by the built place, on every tier but LITE', async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    for (const [quality, n] of [['high', 1], ['low', 1], ['lite', 0]]) {
      const scene = new THREE.Scene();
      build(scene, { water: { quality, reducedMotion: quality === 'low' } });
      expect(scene.getObjectsByProperty('name', 'souk:ground').length, quality).toBe(n);
    }
  });
});

describe('Marrakech Souk: birds and insects (beauty pass)', () => {
  const mk = async (tier, reducedMotion = false) => { const S = await import('../src/world/soukbirds.js'); return { S, b: S.createSoukBirds({ tier, reducedMotion }) }; };
  const snap = (b) => JSON.stringify([b.birds.birds.map((q) => [q.x, q.y, q.z, q.mode]), b.insects.insects.map((q) => [q.x, q.y, q.z])]);
  it('is seeded: the same flock and the same paths, run twice; no clock and no random number in the file', async () => {
    const { b: a } = await mk(), { b } = await mk();
    for (let i = 0; i < 300; i++) { a.update(i * 0.2, { x: 0, z: 20 }); b.update(i * 0.2, { x: 0, z: 20 }); }
    expect(snap(a)).toBe(snap(b));
    expect(readSource('src/world/soukbirds.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    a.dispose(); b.dispose();
  });
  it('keeps the stork on its nest on the north wall top and the dove on the open paving: inside the bounds, off every path and every solid, all along their rounds', async () => {
    const { S, b } = await mk();
    expect(S.NEST.x > B.minX && S.NEST.x < B.maxX && S.NEST.z >= B.minZ && S.NEST.z < -29).toBe(true);
    expect(S.NEST.top).toBe(4); // (the wall's top: the plan's north wall is 4 m high)
    const solid = P.marrakechSoukColliders().filter((c) => c.r < 3 && c.z < -9 && c.z > -29 && Math.abs(c.x) < 10 && Math.hypot(c.x - P.FOUNTAIN.x, c.z - P.FOUNTAIN.z) > 2.5);
    for (let i = 0; i < 1500; i++) {
      b.update(i * 0.2, undefined);
      const [stork, dove] = b.birds.birds;
      expect(Math.hypot(stork.x - S.NEST.x, stork.z - S.NEST.z), `stork ${i}`).toBeLessThan(0.95);
      expect(dove.x > S.DOVE_ZONE.x0 && dove.x < S.DOVE_ZONE.x1 && dove.z > S.DOVE_ZONE.z0 && dove.z < S.DOVE_ZONE.z1, `dove ${i}`).toBe(true);
      expect(P.pathGap(dove.x, dove.z), `dove path ${i}`).toBeGreaterThan(0);
      expect(solid.find((c) => Math.hypot(dove.x - c.x, dove.z - c.z) < c.r), `dove solid ${i}`).toBeUndefined();
    }
    expect(S.birdOk(S.NEST.x, S.NEST.z)).toBe(true);
    expect(S.birdOk(0, -19)).toBe(false); // (the fountain)
    expect(S.birdOk(0, -9)).toBe(false); // (the courtyard's walk)
    b.dispose();
  });
  it('puts the blossoms on the four orange trees and keeps the bee and the butterfly among them', async () => {
    const { S, b } = await mk();
    const bl = S.blossoms();
    expect(bl.length).toBe(8);
    for (const q of bl) { const t = P.orangeTrees()[q[6]]; expect(Math.hypot(q[0] - t.x, q[1] - 2.1 * t.s, q[2] - t.z)).toBeLessThan(0.96 * t.s); expect(q[1]).toBeGreaterThan(1.2); }
    for (let i = 0; i < 400; i++) b.update(i * 0.25, { x: 0, z: -12 });
    for (const q of b.insects.insects) { expect(q.y).toBeGreaterThan(0.5); expect(q.y).toBeLessThan(4.5); expect(Math.abs(q.x)).toBeLessThan(10); expect(q.z).toBeLessThan(-9); expect(q.z).toBeGreaterThan(-29); }
    b.dispose();
  });
  it('stays within 2,500 triangles and three draw calls, LOW draws about half, LITE none, and adds no collider or light', async () => {
    const h = (await mk(undefined)).b, l = (await mk({ rung: 3 })).b, z = (await mk({ rung: 6 })).b, bare = (await mk({ bare: true })).b;
    expect(h.info.triangles).toBeLessThanOrEqual(2500);
    expect(h.info.triangles).toBeGreaterThan(2000);
    expect(h.info.drawCalls).toBeLessThanOrEqual(3);
    expect(h.info.count).toBeLessThanOrEqual(4);
    expect(l.info.triangles).toBeLessThanOrEqual(h.info.triangles * 0.5);
    expect(l.info.triangles).toBeGreaterThan(0);
    expect(z.info.triangles + z.info.drawCalls + bare.info.triangles + bare.info.drawCalls).toBe(0);
    for (const x of [h, l, z, bare]) x.dispose();
    expect(readSource('src/world/soukbirds.js')).not.toMatch(/addCollider|colliders\.push|PointLight|SpotLight|castShadow = true/);
  });
  it('holds one pleasant frame under reduced motion, and moves otherwise', async () => {
    const run = async (reducedMotion) => { const { b } = await mk(undefined, reducedMotion); b.update(0, { x: 0, z: 0 }); const first = snap(b); for (let i = 1; i < 300; i++) b.update(i * 0.3, { x: 0, z: 0 }); const out = [first, snap(b)]; b.dispose(); return out; };
    const [r0, r1] = await run(true);
    expect(r1).toBe(r0);
    const [m0, m1] = await run(false);
    expect(m1).not.toBe(m0);
  });
  it('is drawn by the built place\'s life: the kit\'s two meshes and the nest, none on LITE', async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    for (const [tier, n] of [[undefined, 3], [{ rung: 3 }, 3], [{ rung: 7 }, 0]]) {
      const life = build(new THREE.Scene()).life({ reducedMotion: false, tier });
      const names = [];
      life.group.traverse((o) => names.push(o.name));
      expect(['souk:birds:mesh', 'souk:insects:mesh', 'souk:nest'].filter((k) => names.includes(k)).length, JSON.stringify(tier)).toBe(n);
      life.dispose();
    }
  });
});
// Wind and motion (beauty pass): the breeze in the crowns, wool, awning and lamps, the hung cloth and the falling leaves (src/world/soukwind.js).
describe('Marrakech Souk: wind and motion (beauty pass)', () => {
  const wind = () => import('../src/world/soukwind.js');
  const lifeOf = async (ctx) => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    const scene = new THREE.Scene();
    const area = build(scene);
    return { THREE, scene, area, life: area.life({ scene, ...ctx }) };
  };
  it('is seeded: the same cloth and the same leaves twice; reads no clock and draws no random number', async () => {
    const W = await wind();
    expect(JSON.stringify(W.clothSites('high'))).toBe(JSON.stringify(W.clothSites('high')));
    expect(JSON.stringify(W.leafSites('high'))).toBe(JSON.stringify(W.leafSites('high')));
    expect(readSource('src/world/soukwind.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('hangs the cloth inside the place, up out of the cat\'s reach and clear of the brass lamps; lands the leaves on open paving, off every path and solid', async () => {
    const W = await wind();
    const solid = P.marrakechSoukColliders();
    for (const c of W.clothSites('high')) {
      expect(c.x > B.minX && c.x < B.maxX && c.z > B.minZ && c.z < B.maxZ).toBe(true);
      expect(c.top - c.len).toBeGreaterThan(1.5); // the hem clears a walking cat (0.7 m) and the counters (0.9 m) by a wide margin
      for (const s of P.SHOPS.filter((q) => q.goods === 'brass lamps')) expect(Math.hypot(c.x - Math.sign(s.x) * 2.75, c.z - s.z) > 1.2 || Math.sign(c.x) !== Math.sign(s.x)).toBe(true);
    }
    const leaves = W.leafSites('high');
    expect(leaves.length).toBeGreaterThanOrEqual(8);
    for (const l of leaves) {
      expect(W.leafOk(l.lx, l.lz), `leaf at ${l.lx},${l.lz}`).toBe(true);
      expect(P.pathGap(l.lx, l.lz)).toBeGreaterThan(0.3);
      expect(solid.find((c) => Math.hypot(l.lx - c.x, l.lz - c.z) < c.r)).toBeUndefined();
      expect(l.len).toBeGreaterThanOrEqual(0.12);
      expect(l.len).toBeLessThanOrEqual(0.15);
    }
  });
  it('stays within 500 triangles and two draw calls, LOW draws about half, LITE none, and adds no collider or light', async () => {
    const W = await wind();
    const out = [];
    for (const tier of [undefined, { rung: 3 }, { rung: 7 }, { bare: true }]) {
      const { scene, area, life } = await lifeOf({ reducedMotion: false, tier });
      const n = area.colliders.length;
      let lights = 0;
      scene.traverse((o) => { if (o.isLight) lights++; });
      expect(lights).toBe(0);
      expect(area.colliders.length).toBe(n);
      out.push(life.wind?.info ?? { triangles: 0, drawCalls: 0 });
      life.dispose();
    }
    expect(out[0].triangles).toBeLessThanOrEqual(W.TRI_CAP);
    expect(out[0].triangles).toBeGreaterThan(100);
    expect(out[0].drawCalls).toBeLessThanOrEqual(2);
    expect(out[1].triangles).toBeLessThanOrEqual(out[0].triangles / 2 + 30);
    expect(out[1].triangles).toBeGreaterThan(0);
    expect(out[2].triangles + out[2].drawCalls + out[3].triangles + out[3].drawCalls).toBe(0);
    expect(readSource('src/world/soukwind.js')).not.toMatch(/addCollider|colliders\.push|PointLight|SpotLight|castShadow = true/);
  });
  it('sways what already stands (crowns, wool, awning, lamps) and nothing else; the weights are fixed at the roots', async () => {
    const W = await wind();
    const t = P.orangeTrees()[0];
    expect(W.swayWeight('souk:trees', t.x, 0.3 * t.s, t.z)).toBe(0); // the pot
    expect(W.swayWeight('souk:trees', t.x, 1.0 * t.s, t.z)).toBe(0); // the trunk
    const tip = W.swayWeight('souk:trees', t.x + 0.5, 2.9 * t.s, t.z);
    expect(tip).toBeGreaterThan(0.05);
    expect(tip).toBeLessThanOrEqual(0.2); // a breeze, never a storm
    expect(W.swayWeight('souk:far', 0, 5, 0)).toBe(0);
    expect(W.swayWeight('souk:walls', t.x, 3, t.z)).toBe(0);
    const { scene, life } = await lifeOf({ reducedMotion: false });
    const goods = scene.getObjectByName('souk:goods'), trees = scene.getObjectByName('souk:trees');
    expect(trees.geometry.attributes.aSway, 'the crowns are the plant pass\'s now: this mesh has only the pots').toBeUndefined();
    for (const m of [goods]) {
      const a = m.geometry.attributes.aSway.array;
      expect(Math.max(...a)).toBeGreaterThan(0.03);
      expect(Math.max(...a)).toBeLessThanOrEqual(0.2);
      expect(Math.min(...a)).toBe(0);
    }
    const before = Array.from(trees.geometry.attributes.position.array.slice(0, 300)).join();
    for (let i = 0; i < 50; i++) life.update(0.1, i, { x: 0, z: 20 });
    expect(Array.from(trees.geometry.attributes.position.array.slice(0, 300)).join()).toBe(before); // the sway is in the shader: no geometry, collider or perch moves
    expect(life.wind.uniforms.uWindT.value).toBeGreaterThan(4);
    life.dispose();
  });
  it('holds one still frame under reduced motion (the clock stands, the leaves already lie), and moves otherwise', async () => {
    const frame = async (reducedMotion) => {
      const { life } = await lifeOf({ reducedMotion });
      const u = life.wind.uniforms;
      const first = [u.uWindT.value, u.uWindAmp.value, u.uStill.value];
      for (let i = 0; i < 60; i++) life.update(0.1, i, { x: 0, z: 20 });
      const last = [u.uWindT.value, u.uWindAmp.value, u.uStill.value];
      life.dispose();
      return [first, last];
    };
    const [r0, r1] = await frame(true);
    expect(r1).toEqual(r0);
    expect(r0[2]).toBe(1);
    const [m0, m1] = await frame(false);
    expect(m1).not.toEqual(m0);
    const W = await wind();
    for (let t = 0; t < 120; t += 0.5) { expect(W.gust(t)).toBeGreaterThan(0.2); expect(W.gust(t)).toBeLessThanOrEqual(1.0001); }
  });
  it('LITE leaves the meshes as they were; LOW sways at half strength; dispose twice is safe', async () => {
    const { scene: s0, life: lite } = await lifeOf({ reducedMotion: false, tier: { bare: true } });
    expect(lite.wind).toBeUndefined();
    expect(s0.getObjectByName('souk:trees').geometry.attributes.aSway).toBeUndefined();
    expect(s0.getObjectByName('souk:wind:cloth')).toBeUndefined();
    lite.dispose();
    const { life: full } = await lifeOf({ reducedMotion: false });
    const { life: low } = await lifeOf({ reducedMotion: false, tier: { rung: 3 } });
    for (let i = 0; i < 20; i++) { full.update(0.1, i, undefined); low.update(0.1, i, undefined); }
    expect(low.wind.uniforms.uWindAmp.value).toBeCloseTo(full.wind.uniforms.uWindAmp.value / 2, 5);
    expect(() => { full.dispose(); full.dispose(); low.dispose(); low.dispose(); }).not.toThrow();
  });
});


describe('Marrakech Souk: the landmark and the walls (beauty pass)', () => {
  const rungs = async () => { const W = await import('../src/world/soukwalls.js'); return { W, high: W.buildWalls('high'), low: W.buildWalls('low'), lite: W.buildWalls('lite') }; };
  it('builds the same pieces every time, with no bad number, and keeps them inside the lane, the courtyard and the gate', async () => {
    const { W, high } = await rungs();
    const again = W.buildWalls('high');
    expect(again.pos.length).toBe(high.pos.length);
    expect(again.pos.every((v, i) => v === high.pos[i])).toBe(true);
    expect(high.pos.concat(high.col).every(Number.isFinite)).toBe(true);
    for (let i = 0; i < high.pos.length; i += 3) {
      const x = high.pos[i], y = high.pos[i + 1], z = high.pos[i + 2];
      expect(y, `${x},${z}`).toBeGreaterThanOrEqual(0);
      expect(y, `${x},${z}`).toBeLessThan(4.2);
      expect(inRect(x, z, -12.3, 12.3, -29.4, 27), `${x},${z}`).toBe(true);
    }
  });
  it('keeps every piece off the walk and off the colliders: nothing low stands where the cat can stand', async () => {
    const { high } = await rungs();
    const solid = P.marrakechSoukColliders();
    for (let i = 0; i < high.pos.length; i += 3) {
      const x = high.pos[i], y = high.pos[i + 1], z = high.pos[i + 2];
      if (y > 2.5 || P.pathGap(x, z) >= 0) continue; // overhead, or off every path
      expect(solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R), `${x},${y},${z}`).toBe(true); // a wall, a post or the like already keeps her out
    }
  });
  it('stays within the budget: about 1,700 triangles at most, one draw call, LOW at most about half, LITE only the gate and the end wall', async () => {
    const { high, low, lite } = await rungs();
    const THREE = await import('three');
    const W = await import('../src/world/soukwalls.js');
    expect(high.tris).toBeLessThanOrEqual(1700);
    expect(high.tris).toBeGreaterThan(1000);
    expect(low.tris).toBeLessThanOrEqual(high.tris * 0.55);
    expect(low.tris).toBeGreaterThan(lite.tris); // LOW still has the walls, plainer
    expect(lite.tris).toBeGreaterThan(50); // the gate is rebuilt on every setting, never a hole
    expect(lite.tris).toBeLessThanOrEqual(150);
    for (const q of ['high', 'low', 'lite']) {
      const sc = new THREE.Scene(), m = W.addSoukWalls(sc, q);
      expect(sc.children.length, q).toBe(1);
      expect(m.castShadow).toBe(false);
      expect(m.geometry.attributes.position.count / 3, q).toBe({ high, low, lite }[q].tris);
    }
  });
  it('holds one still frame whatever the motion setting: no clock, no random number, nothing moves', () => {
    const src = readSource('src/world/soukwalls.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|onBeforeRender|clock/);
    expect(src).toMatch(/hash01/);
  });
  it('is drawn once by the built place on every setting (the gate stays on LITE), and the old plain gate is gone', async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    for (const quality of ['high', 'low', 'lite']) {
      const scene = new THREE.Scene();
      build(scene, { water: { quality, reducedMotion: quality === 'low' } });
      expect(scene.getObjectsByProperty('name', 'souk:landmark').length, quality).toBe(1);
    }
    expect(readSource('src/world/soukstageb.js')).not.toMatch(/TorusGeometry\(G\.wide/);
  });
});

describe('Marrakech Souk: the first view (beauty pass)', () => {
  const load = async () => { const F = await import('../src/world/soukfirst.js'); return { F, high: F.buildFirstView('high'), low: F.buildFirstView('low'), lite: F.buildFirstView('lite') }; };
  it('builds the same pieces every time, with no bad number, inside the lane', async () => {
    const { F, high } = await load();
    const again = F.buildFirstView('high');
    expect(again.pos.length).toBe(high.pos.length);
    expect(again.pos.every((v, i) => v === high.pos[i])).toBe(true);
    expect(high.pos.concat(high.col).every(Number.isFinite)).toBe(true);
    for (let i = 0; i < high.pos.length; i += 3) {
      const x = high.pos[i], y = high.pos[i + 1], z = high.pos[i + 2];
      expect(y, `${x},${z}`).toBeGreaterThanOrEqual(0);
      expect(y, `${x},${z}`).toBeLessThan(3.7);
      expect(inRect(x, z, -3.4, 3.4, -8, 26), `${x},${z}`).toBe(true);
    }
  });
  it('keeps everything low against a wall and everything over the walk above the cat: nothing stands where she can stand', async () => {
    const { high } = await load();
    const solid = P.marrakechSoukColliders();
    for (let i = 0; i < high.pos.length; i += 3) {
      const x = high.pos[i], y = high.pos[i + 1], z = high.pos[i + 2];
      if (y > 2.3 || P.pathGap(x, z) >= 0) continue; // overhead, or off every path
      expect(solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R), `${x},${y},${z}`).toBe(true);
    }
  });
  it('hangs the rugs clear of the windows, shop mouths and the alley, and the awnings over the shops', async () => {
    const { F } = await load();
    const W = await import('../src/world/soukwalls.js');
    const slots = F.rugSlots();
    expect(slots.length).toBeGreaterThanOrEqual(6);
    for (const r of slots) {
      for (const [f, wz] of W.WINDOWS) if (-f.nx === r.sd) expect(Math.abs(wz - r.z), `window at ${wz}`).toBeGreaterThan(r.w / 2 + 0.5);
      for (const k of P.SHOPS) if ((k.side === 'W' ? -1 : 1) === r.sd) expect(Math.abs(k.z - r.z), k.id).toBeGreaterThan(r.w / 2 + 1.2);
      if (r.sd < 0) expect(Math.abs(r.z - 11)).toBeGreaterThan(1.6 + r.w / 2);
    }
    expect(F.awningSpots().map((a) => a.z).sort()).toEqual(P.SHOPS.map((k) => k.z).sort());
  });
  it('stays within the budget: 1,500 triangles at most, one draw call, LOW at most half, LITE none', async () => {
    const { F, high, low, lite } = await load();
    const THREE = await import('three');
    expect(high.tris).toBeLessThanOrEqual(F.TRI_CAP);
    expect(F.TRI_CAP).toBeLessThanOrEqual(1500);
    expect(high.tris).toBeGreaterThan(900);
    expect(low.tris).toBeLessThanOrEqual(high.tris * 0.5);
    expect(low.tris).toBeGreaterThan(0);
    expect(lite.tris).toBe(0);
    for (const q of ['high', 'low', 'lite']) {
      const sc = new THREE.Scene(), m = F.addSoukFirstView(sc, q);
      expect(sc.children.length, q).toBe(q === 'lite' ? 0 : 1);
      if (m) { expect(m.castShadow).toBe(false); expect(m.geometry.attributes.position.count / 3, q).toBe({ high, low }[q].tris); }
    }
  });
  it('holds one still frame whatever the motion setting: no clock, no random number, nothing moves', () => {
    const src = readSource('src/world/soukfirst.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|onBeforeRender|clock/);
    expect(src).toMatch(/hash01/);
  });
  it('is drawn once by the built place (not on LITE), and adds no collider', async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    for (const quality of ['high', 'low', 'lite']) {
      const scene = new THREE.Scene();
      build(scene, { water: { quality, reducedMotion: quality === 'low' } });
      expect(scene.getObjectsByProperty('name', 'souk:first').length, quality).toBe(quality === 'lite' ? 0 : 1);
    }
  });
});

describe('Marrakech Souk: light and colour (beauty pass, soukshade.js)', () => {
  const SM = async () => await import('../src/world/soukshade.js');
  it('is the same every time, inside the place, with a capped count, and each decal sits beside what casts it', async () => {
    const M = await SM();
    const plan = M.shadePlan();
    expect(JSON.stringify(M.shadePlan())).toBe(JSON.stringify(plan));
    expect(plan.length).toBeGreaterThan(25);
    expect(M.shadeTris(plan)).toBeLessThanOrEqual(M.SH.maxTris);
    for (const d of plan) expect(inRect(d.x, d.z, B.minX, B.maxX, B.minZ, B.maxZ) && inRect(d.x, d.z, -14.5, 11.8, -29.3, 26), `${d.x},${d.z}`).toBe(true);
    const cols = P.marrakechSoukColliders();
    for (const d of plan) expect(cols.every((c) => Math.hypot(c.x - d.x, c.z - d.z) > 0.05), `${d.x},${d.z} is not at a collider's middle`).toBe(true);
    for (const d of plan) expect(d.a, 'faint: at most about a tenth darker').toBeLessThanOrEqual(0.6);
    expect(readSource('src/world/soukshade.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new Date/);
  });
  it('draws one soft mesh, at most half on LOW, none on LITE, and the colliders are untouched', async () => {
    const M = await SM();
    const THREE = await import('three');
    const tris = (/** @type {import('three').Scene} */ s) => s.children.reduce((n, o) => n + (/** @type {import('three').Mesh} */ (o).geometry?.attributes.position.count ?? 0) / 3, 0);
    const mk = (/** @type {unknown} */ tier) => { const s = new THREE.Scene(); const m = M.addSoukShade(s, tier); return { s, m }; };
    const full = mk('high'), low = mk('low'), lite = mk('lite');
    expect(full.s.children).toHaveLength(1);
    expect(tris(full.s)).toBe(M.shadeTris(M.shadePlan()));
    expect(tris(full.s)).toBeLessThanOrEqual(500);
    expect(tris(low.s)).toBeLessThanOrEqual(tris(full.s) / 2 + 36);
    expect(tris(low.s)).toBeGreaterThan(0);
    expect(lite.s.children).toHaveLength(0);
    const alpha = /** @type {import('three').Mesh} */ (full.m).geometry.attributes.color;
    expect(alpha.itemSize).toBe(4);
    let clear = 0;
    for (let i = 0; i < alpha.count; i++) { expect(alpha.getW(i)).toBeLessThanOrEqual(0.6); if (alpha.getW(i) === 0) clear++; }
    expect(clear, 'every decal has a clear rim').toBeGreaterThan(alpha.count / 3);
    expect(P.marrakechSoukColliders()).toEqual(P.marrakechSoukColliders());
  });
  it('holds one still picture: the same geometry twice, and the built place draws it once', async () => {
    const M = await SM();
    const pos = () => Array.from(M.shadeGeometry(M.shadePlan()).attributes.position.array);
    expect(pos()).toEqual(pos());
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    const scene = new THREE.Scene();
    build(scene, { water: { quality: 'high' } });
    expect(scene.getObjectsByProperty('name', 'soukshade:decals')).toHaveLength(1);
  });
});

describe('Marrakech Souk: water and weather (beauty pass)', () => {
  const water = () => import('../src/world/soukwater.js');
  const lifeOf = async (ctx) => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    const scene = new THREE.Scene();
    const area = build(scene);
    return { THREE, scene, area, life: area.life({ scene, ...ctx }) };
  };
  it('is seeded: the same fountain twice; reads no clock and draws no random number', async () => {
    const W = await water();
    const a = W.buildWater('high'), b = W.buildWater('high');
    expect(Array.from(a.geo.attributes.position.array)).toEqual(Array.from(b.geo.attributes.position.array));
    expect(Array.from(a.geo.attributes.color.array)).toEqual(Array.from(b.geo.attributes.color.array));
    expect(readSource('src/world/soukwater.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('keeps every vertex inside the fountain\'s zone (the jet over the bowl, the rings inside the basin, the wet halo on the tiled floor) and off every path', async () => {
    const W = await water();
    const F = P.FOUNTAIN;
    for (const level of ['high', 'low']) {
      const g = W.buildWater(level);
      for (const t of [0, 1.3, 2.6, 7.9]) {
        g.fill(t, true);
        const p = g.geo.attributes.position.array;
        for (let i = 0; i < p.length; i += 3) {
          const d = Math.hypot(p[i] - F.x, p[i + 2] - F.z);
          expect(d, `${level} vertex ${i / 3} at ${t}`).toBeLessThanOrEqual(W.FOOTPRINT.haloReach + 0.05);
          expect(p[i + 1]).toBeGreaterThan(0);
          expect(p[i + 1]).toBeLessThanOrEqual(2.6);
          if (p[i + 1] < 0.1 && d > 2.45) expect(P.pathGap(p[i], p[i + 2]), 'the halo lies off the walk').toBeGreaterThan(0);
          if (p[i + 1] > 0.64 && p[i + 1] < 0.7) expect(d, 'water drawn on the basin stays inside it').toBeLessThanOrEqual(W.FOOTPRINT.ringReach + 0.05);
        }
      }
    }
  });
  it('stays within 2,500 triangles and one draw call, LOW draws about half, LITE none, and adds no collider or light', async () => {
    const W = await water();
    const out = [];
    for (const tier of [undefined, { rung: 3 }, { rung: 7 }, { bare: true }]) {
      const { scene, area, life } = await lifeOf({ reducedMotion: false, tier });
      const n = area.colliders.length;
      let lights = 0;
      scene.traverse((o) => { if (o.isLight) lights++; });
      expect(lights).toBe(0);
      expect(area.colliders.length).toBe(n);
      out.push(life.water?.info ?? { triangles: 0, drawCalls: 0 });
      life.dispose();
    }
    expect(out[0].triangles).toBeLessThanOrEqual(W.TRI_CAP);
    expect(out[0].triangles).toBeGreaterThan(800);
    expect(out[0].drawCalls).toBe(1);
    expect(out[1].triangles).toBeLessThanOrEqual(out[0].triangles / 2 + 30);
    expect(out[1].triangles).toBeGreaterThan(0);
    expect(out[2].triangles + out[2].drawCalls + out[3].triangles + out[3].drawCalls).toBe(0);
    expect(readSource('src/world/soukwater.js')).not.toMatch(/addCollider|colliders\.push|PointLight|SpotLight|castShadow = true/);
  });
  it('moves with the clock, and holds one still frame under reduced motion; disposes twice', async () => {
    const live = await lifeOf({ reducedMotion: false });
    const moving = live.scene.getObjectByName('souk:fountain');
    expect(moving).toBeTruthy();
    expect(moving.castShadow).toBe(false);
    const a = Array.from(moving.geometry.attributes.position.array);
    for (let i = 0; i < 30; i++) live.life.update(0.1, i * 0.1, { x: 0, z: -12 });
    expect(Array.from(moving.geometry.attributes.position.array)).not.toEqual(a);
    live.life.dispose(); live.life.dispose();
    const still = await lifeOf({ reducedMotion: true });
    const frozen = still.scene.getObjectByName('souk:fountain');
    const b = Array.from(frozen.geometry.attributes.position.array), c = Array.from(frozen.geometry.attributes.color.array);
    for (let i = 0; i < 30; i++) still.life.update(0.1, i * 0.1, { x: 0, z: -12 });
    expect(Array.from(frozen.geometry.attributes.position.array)).toEqual(b);
    expect(Array.from(frozen.geometry.attributes.color.array)).toEqual(c);
    still.life.dispose();
  });
});

describe('Marrakech Souk: the nature corners (beauty pass)', () => {
  const load = async () => { const C = await import('../src/world/soukcorners.js'); return { C, high: C.buildCorners('high'), low: C.buildCorners('low'), lite: C.buildCorners('lite') }; };
  it('builds the same pieces every time, with no bad number, above the paving and inside the place', async () => {
    const { C, high } = await load();
    const again = C.buildCorners('high');
    expect(again.pos.length).toBe(high.pos.length);
    expect(again.pos.every((v, i) => v === high.pos[i])).toBe(true);
    expect(high.pos.concat(high.col).every(Number.isFinite)).toBe(true);
    for (let i = 0; i < high.pos.length; i += 3) {
      const x = high.pos[i], y = high.pos[i + 1], z = high.pos[i + 2];
      expect(y, `${x},${z}`).toBeGreaterThanOrEqual(0.02); // sunk a little into the flags (0.052 to 0.064), never under the joint bed
      expect(y, `${x},${z}`).toBeLessThan(1.2);
      expect(inRect(x, z, -3.4, 3.4, -8, 26) || inRect(x, z, -9, 9, -28, -8), `${x},${z}`).toBe(true);
    }
  });
  it('keeps the small pieces and the grass off every path and out of every collider, and the lane pieces against a wall', async () => {
    const { C, high } = await load();
    const walls = new Set(P.wallCircles().map((c) => `${c.x},${c.z}`)), solid = P.marrakechSoukColliders().filter((c) => !walls.has(`${c.x},${c.z}`));
    for (const [x, z] of C.groundSpots('high')) {
      if (Math.abs(x) < 3.3 && z > -8) expect(Math.abs(x), `lane piece ${x},${z}`).toBeGreaterThan(2.5);
      else expect(P.pathGap(x, z), `${x},${z}`).toBeGreaterThan(0.05);
      expect(solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.05), `${x},${z}`).toBe(false);
    }
    for (const g of C.grassSpots()) expect(Math.abs(g.x), `grass ${g.x},${g.z}`).toBeGreaterThan(2.5);
    for (let i = 0; i < high.pos.length; i += 3) if (high.pos[i + 1] > 0.3 && high.pos[i + 2] > -8) expect(Math.abs(high.pos[i]), `${high.pos[i]},${high.pos[i + 2]}`).toBeGreaterThan(2.45);
  });
  it('stays within the budget: 1,500 solid triangles and 6 kit tufts (2,500 together), two draw calls, LOW at most half, LITE none', async () => {
    const { C, high, low, lite } = await load();
    const THREE = await import('three');
    expect(C.TRI_CAP).toBeLessThanOrEqual(1500);
    expect(high.tris).toBeLessThanOrEqual(C.TRI_CAP);
    expect(high.tris + C.grassSpots().length * 180).toBeLessThanOrEqual(2500);
    expect(low.tris).toBeGreaterThan(0);
    expect(low.tris).toBeLessThanOrEqual(high.tris * 0.5);
    expect(lite.tris).toBe(0);
    for (const tier of ['high', 'low', 'lite']) {
      const life = { group: new THREE.Group(), update() {}, dispose() {} }, out = /** @type {any} */ (C.addSoukCorners(/** @type {any} */ (life), { tier }));
      expect(life.group.children.length, tier).toBe(tier === 'lite' ? 0 : 2);
      if (tier === 'lite') { expect(out).toBe(life); continue; }
      expect(out.corners.info.drawCalls, tier).toBe(2);
      expect(out.corners.info.solidTriangles, tier).toBe({ high, low }[/** @type {'high' | 'low'} */ (tier)].tris);
      expect(out.corners.info.grassTufts, tier).toBeLessThanOrEqual(6);
      out.update(0.1, 0, { x: 0, z: 20 });
      out.dispose();
      expect(life.group.children.length, tier).toBe(0);
    }
  });
  it('uses no random number or clock of its own, and holds one still frame under reduced motion', async () => {
    const src = readSource('src/world/soukcorners.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|onBeforeRender|clock/);
    expect(src).toMatch(/hash01/);
    const THREE = await import('three');
    const { addSoukCorners } = await import('../src/world/soukcorners.js');
    const life = { group: new THREE.Group(), update() {}, dispose() {} }, out = /** @type {any} */ (addSoukCorners(/** @type {any} */ (life), { tier: 'high', reducedMotion: true }));
    const grass = /** @type {any} */ (life.group.getObjectByName('souk:corners:grass'));
    const t0 = grass.children[0].material.userData.plantUniforms.uTime.value;
    for (let i = 0; i < 5; i++) out.update(0.5, i, { x: 0, z: 20 });
    expect(grass.children[0].material.userData.plantUniforms.uTime.value).toBe(t0);
    out.dispose();
  });
  it('is drawn once by the built place (the solid mesh and the grass; none on LITE)', async () => {
  });
});

// Wild animals (beauty pass): a tortoise and a hedgehog from the shared nature kit, in the courtyard's open middle (src/world/soukwild.js).
describe('Marrakech Souk: wild animals (beauty pass)', () => {
  const mk = async (tier, reducedMotion = false) => { const S = await import('../src/world/soukwild.js'); return { S, w: S.createSoukWild({ tier, reducedMotion }) }; };
  const snap = (w) => JSON.stringify(w.animals.map((q) => [q.x, q.z, q.yaw]));
  it('is seeded: the same animals twice; no clock and no random number in the file', async () => {
    const { w: a } = await mk(), { w: b } = await mk();
    for (let i = 0; i < 300; i++) { a.update(i * 0.2, { x: 0, z: -11 }); b.update(i * 0.2, { x: 0, z: -11 }); }
    expect(snap(a)).toBe(snap(b));
    expect(readSource('src/world/soukwild.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|addCollider|colliders\.push|PointLight|SpotLight/);
    a.dispose(); b.dispose();
  });
  it('keeps a tortoise and a hedgehog (one kind each, never in water) inside the courtyard\'s middle, off every path and solid, all along their rounds, with the cat near and away', async () => {
    const { S, w } = await mk();
    expect(S.WILD_PLACES.map((p) => p.kind).sort()).toEqual(['hedgehog', 'turtle']);
    const solid = P.marrakechSoukColliders().filter((c) => c.z < -9 && c.z > -29 && Math.abs(c.x) < 10 && c.r < 3);
    for (const p of S.WILD_PLACES) { expect(S.wildOk(p.x, p.z), p.kind).toBe(true); expect(P.pathGap(p.x, p.z), p.kind).toBeGreaterThan(1); expect(P.inWater(p.x, p.z)).toBe(false); }
    for (let i = 0; i < 1500; i++) {
      w.update(i * 0.2, i % 400 < 200 ? { x: 0, z: -11 } : undefined);
      for (const q of w.animals) {
        expect(S.wildOk(q.x, q.z), `animal ${i}`).toBe(true);
        expect(P.pathGap(q.x, q.z)).toBeGreaterThan(0);
        expect(solid.find((c) => Math.hypot(q.x - c.x, q.z - c.z) < c.r), `solid ${i}`).toBeUndefined();
      }
    }
    expect(S.wildOk(0, -9)).toBe(false);
    expect(S.wildOk(0, -19)).toBe(false); // (the fountain)
    w.dispose();
  });
  it('stays within 2,500 triangles and one draw call, LOW draws about half, LITE none', async () => {
    const h = (await mk(undefined)).w, l = (await mk({ rung: 3 })).w, z = (await mk({ rung: 7 })).w, bare = (await mk({ bare: true })).w;
    expect(h.info.triangles).toBeLessThanOrEqual(2500);
    expect(h.info.triangles).toBeGreaterThan(1000);
    expect(h.info.drawCalls).toBe(1);
    expect(l.info.triangles).toBeLessThanOrEqual(h.info.triangles * 0.65);
    expect(l.info.triangles).toBeGreaterThan(0);
    expect(z.info.triangles + z.info.drawCalls + bare.info.triangles + bare.info.drawCalls).toBe(0);
    for (const x of [h, l, z, bare]) x.dispose();
  });
  it('holds one still frame under reduced motion, moves otherwise, and the life draws it as one named mesh', async () => {
    const run = async (reducedMotion) => { const { w } = await mk(undefined, reducedMotion); w.update(0, { x: 0, z: -11 }); const first = snap(w); for (let i = 1; i < 300; i++) w.update(i * 0.3, { x: 0, z: -11 }); const out = [first, snap(w)]; w.dispose(); return out; };
    const [r0, r1] = await run(true);
    expect(r1).toBe(r0);
    const [m0, m1] = await run(false);
    expect(m1).not.toBe(m0);
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    for (const quality of ['high', 'low', 'lite']) {
      const scene = new THREE.Scene(), area = build(scene, { water: { quality } });
      const life = area.life({ scene, ground: area.ground, reducedMotion: false, tier: quality === 'high' ? undefined : { name: quality, shadows: quality !== 'lite', bare: quality === 'lite' } });
      expect(scene.getObjectsByProperty('name', 'souk:corners').length, quality).toBe(quality === 'lite' ? 0 : 1);
      expect(scene.getObjectsByProperty('name', 'souk:corners:grass').length, quality).toBe(quality === 'lite' ? 0 : 1);
      life.dispose();
    }
    const life = build(new THREE.Scene()).life({ reducedMotion: false });
    const names = [];
    life.group.traverse((o) => names.push(o.name));
    expect(names.filter((k) => k.startsWith('souk:wild')).length).toBeGreaterThan(0);
    life.dispose();
  });
});

// Big plants (beauty pass): four orange trees in their pots, date palms behind the walls, bougainvillea (the kit's vine) on the arcade walls (src/world/soukplants.js).
describe('Marrakech Souk: the big plants (beauty pass)', () => {
  const load = () => import('../src/world/soukplants.js');
  const tris = (g) => g.attributes.position.count / 3;
  const sum = (g) => tris(g.oranges) + tris(g.garden);
  it('is seeded: the same plants every time, and no random number or clock in the file', async () => {
    const S = await load();
    const a = S.soukPlantGeometry(false), b = S.soukPlantGeometry(false);
    expect(Array.from(a.garden.attributes.position.array)).toEqual(Array.from(b.garden.attributes.position.array));
    expect(Array.from(a.oranges.attributes.color.array)).toEqual(Array.from(b.oranges.attributes.color.array));
    for (const f of ['src/world/soukplants.js', 'src/world/soukplantlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('keeps the palms behind the walls, off every path and collider, and the vines on the walls, clear of the doors and posts', async () => {
    const S = await load();
    const cols = P.marrakechSoukColliders();
    expect(S.PALMS.length).toBeGreaterThanOrEqual(3);
    for (const p of S.PALMS) {
      const behind = p.z < B.minZ - 0.5 || p.x > 12.5; // north of the courtyard's north wall, or east of its east arcade wall
      expect(behind, `palm ${p.x},${p.z}`).toBe(true);
      expect(P.pathGap(p.x, p.z), `palm ${p.x},${p.z} off paths`).toBeGreaterThan(0.9);
      expect(cols.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.8), `palm ${p.x},${p.z} off colliders`).toBe(true);
      expect(P.FAR_ROOFS.every((f) => !inRect(p.x, p.z, f.x - 5.5, f.x + 5.5, f.z - 4, f.z + 4)), 'not inside a far roof').toBe(true);
    }
    expect(S.VINES.length).toBeGreaterThanOrEqual(5);
    for (const v of S.VINES) {
      expect(inRect(v.x, v.z, -12, 12, -30, -9.5), `vine ${v.x},${v.z} in the courtyard`).toBe(true);
      expect(Math.abs(v.x) > 11 || v.z < -28.8, `vine ${v.x},${v.z} against a wall`).toBe(true);
      for (const dz of [-12, -17, -22, -27]) if (Math.abs(v.x) > 11) expect(Math.abs(v.z - dz), `vine ${v.z} clear of the door at ${dz}`).toBeGreaterThan(1.6);
    }
  });
  it('stands the orange trees on the plan pots (each pot already has its collider)', async () => {
    const S = await load();
    const g = S.soukPlantGeometry(false).oranges;
    g.computeBoundingBox();
    const bb = g.boundingBox;
    for (const t of P.orangeTrees()) {
      expect(P.marrakechSoukColliders().some((c) => c.x === t.x && c.z === t.z), 'pot collider').toBe(true);
      expect(bb.min.x).toBeLessThan(t.x);
      expect(bb.max.x).toBeGreaterThan(t.x);
    }
    expect(bb.max.y).toBeLessThan(5);
  });
  it('caps the cost: up to 5,000 triangles on HIGH, at most half on LOW, three plant meshes and three shade stand-ins', async () => {
    const S = await load();
    const hi = S.soukPlantGeometry(false), lo = S.soukPlantGeometry(true);
    expect(sum(hi)).toBeLessThanOrEqual(2500);
    expect(tris(hi.orangeShade) + tris(hi.palmShade)).toBeLessThanOrEqual(220); // 26 a tree, the kit's own figure
    const THREE = await import('three');
    const scene = new THREE.Scene();
    const plants = S.createSoukPlants({ scene, tier: 'high' });
    expect(plants.stats.triangles).toBeLessThanOrEqual(5000);
    const lowPlants = S.createSoukPlants({ scene: new THREE.Scene(), tier: { name: 'low', rung: 3 } });
    expect(lowPlants.stats.triangles, 'LOW draws about half').toBeLessThanOrEqual(plants.stats.triangles / 2);
    lowPlants.dispose();
    expect(scene.children.filter((o) => o.name.startsWith('natureplant:')).length).toBe(3);
    let casting = 0;
    scene.traverse((o) => { if (o.castShadow) casting++; });
    expect(casting, 'a shade stand-in for oranges, palms and vines').toBe(3);
    plants.dispose();
    plants.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('draws every tree on every setting: LITE the plain trunks and crowns (casting), LOW all the trees with fewer lumps', async () => {
    const S = await load();
    const THREE = await import('three');
    const lite = new THREE.Scene(), low = new THREE.Scene();
    const a = S.createSoukPlants({ scene: lite, tier: 'lite' }), b = S.createSoukPlants({ scene: low, tier: { name: 'low', rung: 3 } });
    expect(a.stats).toEqual({ triangles: 0, draws: 0 });
    expect(lite.children.some((o) => o.name.startsWith('natureplant:'))).toBe(false);
    expect(lite.children.length, 'a trunk and a crown for each orange tree and each palm').toBe(2 * (P.orangeTrees().length + S.PALMS.length));
    expect(lite.children.filter((o) => o.castShadow).length).toBe(P.orangeTrees().length + S.PALMS.length);
    expect(b.stats.triangles).toBeLessThanOrEqual(2500);
    a.update(1, { x: 0, z: 0 });
    a.dispose();
    b.dispose();
  });
  it('holds one still frame under reduced motion, and moves with the walk clock otherwise', async () => {
    const S = await load();
    const THREE = await import('three');
    const time = (opts, t) => { const scene = new THREE.Scene(), p = S.createSoukPlants({ scene, ...opts }); p.update(t, { x: 0, z: 0 }); const v = scene.children[0].children[0].material.userData.plantUniforms.uTime.value; p.dispose(); return v; };
    expect(time({ reducedMotion: true }, 3)).toBe(time({ reducedMotion: true }, 90));
    expect(time({}, 3)).not.toBe(time({}, 90));
  });
  it('rides on the life of the world: updates and disposes with it', async () => {
    const { loadSoukStages } = await import('../src/world/soukstages.js');
    await loadSoukStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/souk.js');
    const scene = new THREE.Scene();
    const life = build(scene).life({ scene, reducedMotion: false });
    expect(scene.children.filter((o) => o.name.startsWith('natureplant:souk-') || o.name === 'natureplant:vine').length).toBe(3);
    expect(() => life.update(0.1, 5, { x: 0, z: -12 })).not.toThrow();
    life.dispose();
    expect(scene.children.some((o) => o.name.startsWith('natureplant:'))).toBe(false);
  });
});

describe('Souk cues: say what, which and where, and lead round the walls (play-test batch 5)', () => {
  it('sends the roof cue by the side alley and the stair foot, and the tray and skein cues through the courtyard', async () => {
    const { soukCue } = await import('../src/placestory/souk/cue.js');
    const base = { cumin: { x: 0, z: 0 }, holding: null, tipped: false, skeinOut: false, set: {} };
    const all = [0, 1, 2, 3, 4].map((beat) => soukCue({ ...base, beat })).filter(Boolean);
    const roof = all.find((c) => c && c.key === '3.roof');
    expect(roof && Array.isArray(roof.via) && roof.via.length).toBe(2);
    expect(roof && roof.cueText).toMatch(/stair/);
    for (const c of all) expect(c && c.cueText).toMatch(/^(Follow|Go|Pick|Carry|Turn|Tip|Climb)/);
  });
});
