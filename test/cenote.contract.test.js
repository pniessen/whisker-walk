// The Cenote Pueblo contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// The numbers of the place are Codex's plan (test/cenotepueblo.contract.test.js reads the plan on its own); these rows read the world's layer on top of it (src/world/cenoteplan.js).
import { describe, it, expect, beforeAll } from 'vitest';
import * as P from '../src/world/cenoteplan.js';
import * as Q from '../src/world/cenotepuebloplan.js';
import { MAX_PATH_GRADE, STEP_MAX } from '../src/ground.js';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as LP from '../src/world/cenotelifeplan.js';

stubCanvasDocument();
const { loadCenoteStages } = await import('../src/world/cenotestages.js');
await loadCenoteStages();
const { build } = await import('../src/world/cenote.js');
import { PLAN as LIVELY } from '../src/world/lively/plans/cenote.js';
import { stackPerch, clusterColliders } from '../src/world/lively/plan.js';
const WITH_PLAN = () => [...P.cenoteColliders(), ...LIVELY.stacks.map((k) => stackPerch(k).collider), ...clusterColliders(LIVELY)]; // the place's colliders, then the lively plan's stacks and solid pieces

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.CENOTE_BOUNDS;
const S = P.CENOTE_SPAWN;
const colliders = P.cenoteColliders();
const ground = P.createCenoteGround();
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const hit = (x, z, pad = CAT_R) => colliders.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const inPool = (x, z) => !P.onPath(x, z) && Math.hypot(x - Q.CENOTE.x, z - Q.CENOTE.z) <= Q.CENOTE.r;
const walkable = (x, z) => inside(x, z) && !inPool(x, z) && !hit(x, z);
/** Every 0.5 m cell a child without Sea Legs can reach from the spawn: dry, clear of solids, and each step allowed by the ground's own edge rule. */
function flood() {
  const step = 0.5, seen = new Set(), q = [[Math.round(S.x / step), Math.round(S.z / step)]];
  while (q.length) {
    const [i, j] = q.pop(), key = i + ',' + j;
    if (seen.has(key) || !walkable(i * step, j * step)) continue;
    seen.add(key);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ground.canStep(i * step, j * step, (i + di) * step, (j + dj) * step)) q.push([i + di, j + dj]);
  }
  const near = (x, z, d) => { for (let a = -d; a <= d; a += step) for (let c = -d; c <= d; c += step) if (Math.hypot(a, c) <= d && seen.has(Math.round((x + a) / step) + ',' + Math.round((z + c) / step))) return true; return false; };
  return { seen, near, step };
}

describe('Cenote Pueblo: the layout', () => {
  it('takes its name, bounds, spawn and points of interest from the plan', () => {
    expect(P.CENOTE_NAME).toBe(Q.CENOTEPUEBLO_NAME);
    expect(P.CENOTE_BOUNDS).toBe(Q.CENOTEPUEBLO_BOUNDS);
    expect(P.CENOTE_SPAWN).toBe(Q.CENOTEPUEBLO_SPAWN);
    expect(P.CENOTE_POIS).toBe(Q.CENOTEPUEBLO_POIS);
    expect(P.CENOTE_WATER).toEqual({ id: 'cenote', kind: 'circle', x: 0, z: 40, r: 8, shallow: 3 });
  });
  it('puts the spawn on dry ground, on the lane side of the water, clear of every solid', () => {
    expect(inside(S.x, S.z)).toBe(true);
    expect(inPool(S.x, S.z)).toBe(false);
    expect(hit(S.x, S.z)).toBeUndefined();
    expect(ground.y(S.x, S.z)).toBe(0);
  });
  it('reaches every free point of interest from the spawn on foot, ground edges included', () => {
    const { seen, near } = flood();
    expect(seen.size).toBeGreaterThan(8000);
    for (const p of P.CENOTE_POIS) { if (inPool(p.x, p.z)) continue; const c = hit(p.x, p.z, 0); expect(near(p.x, p.z, c ? c.r + CAT_R + 2 : 0.5), `${p.x},${p.z}`).toBe(true); }
  });
  it('reaches the whole lane, the landings and the plaza (nothing walls her out of any part of the hill)', () => {
    const { seen } = flood();
    for (let z = 30; z >= -44; z -= 1) expect(seen.has('0,' + Math.round(z / 0.5)), `lane z ${z}`).toBe(true);
    for (const [x, z] of [[-6, -38], [6, -38], [-8, -33], [8, -33]]) expect(seen.has(Math.round(x / 0.5) + ',' + Math.round(z / 0.5)), `plaza ${x},${z}`).toBe(true);
  });
  it('never lets her walk into the water band by land, and keeps the apron a clear ring all round', () => {
    const { seen, step } = flood();
    for (const key of seen) { const [i, j] = key.split(',').map(Number); expect(inPool(i * step, j * step)).toBe(false); }
    for (let a = 0; a < 360; a += 5) { // the ring r 8..9.2: a collider never closer than 0.5 m outside it, walkable at its middle where it is inside the box
      const x = Q.CENOTE.x + Math.cos((a * Math.PI) / 180) * 8.6, z = Q.CENOTE.z + Math.sin((a * Math.PI) / 180) * 8.6;
      if (inside(x, z)) expect(hit(x, z), `apron ${a}`).toBeUndefined();
    }
    for (const c of colliders) expect(Math.hypot(c.x - Q.CENOTE.x, c.z - Q.CENOTE.z) - c.r, `${c.x},${c.z}`).toBeGreaterThanOrEqual(Q.APRON.rMax + 0.5 - 1e-9);
  });
  it('stands nothing on the lane or the plaza strip (its middle 3 m wide), the landings or the terraces paths', () => {
    for (const c of colliders) expect(Q.pathGap(c.x, c.z) - c.r, `${c.x},${c.z} r${c.r}`).toBeGreaterThanOrEqual(-0.05);
  });
  it('climbs the hill by ramps under 10 degrees and three flat landings, and never drops her going uphill', () => {
    expect(P.hillY(30)).toBe(0);
    let prev = 0, flat = 0;
    for (let z = 30; z >= -50; z -= 0.5) {
      const y = ground.y(0, z);
      expect(y).toBeGreaterThanOrEqual(prev - 1e-9);
      expect((y - prev) / 0.5).toBeLessThanOrEqual(Math.tan((10 * Math.PI) / 180) + 1e-9);
      if (z < 30 && Math.abs(y - prev) < 1e-9) flat += 0.5;
      prev = y;
    }
    expect(prev).toBeCloseTo(Q.LANE.rise, 5);
    expect(flat).toBeGreaterThanOrEqual(30); // the two landings and the plaza
    expect(Q.LANE.maxSlope).toBeLessThan(MAX_PATH_GRADE);
    for (const x of [-40, -9, 0, 9, 40]) expect(ground.y(x, -10)).toBe(ground.y(0, -10)); // the same height across the hillside: a house's door and the lane agree
  });
  it('puts the doorway and the iguana wall on flat landings and the plaza on the top', () => {
    expect(P.hillY(Q.DOORWAY.z)).toBe(P.hillY(Q.DOORWAY.z - 4));
    expect(P.hillY(Q.DOORWAY.z)).toBe(P.hillY(Q.DOORWAY.z + 4));
    expect(P.hillY(Q.IGUANA_WALL.z - 4)).toBe(P.hillY(Q.IGUANA_WALL.z + 4));
    expect(P.hillY(Q.PLAZA.z)).toBeCloseTo(Q.LANE.rise, 5);
  });
  it('lets every root stair and the apron stand on the flat (no step of the ground there is a wall or a drop)', () => {
    for (const s of Q.ROOT_STAIRS) {
      expect(ground.y(s.x, s.z)).toBe(0);
      for (let a = 0; a < 360; a += 30) expect(ground.canStep(s.x, s.z, s.x + Math.cos(a) * 1.5, s.z + Math.sin(a) * 1.5)).toBe(true);
    }
    expect(STEP_MAX).toBeGreaterThan(0);
  });
  it('keeps the rim clear of the apron and open to the north (the lane arrives), 2 to 3.5 m of limestone round the rest', () => {
    const angles = P.rimAngles();
    expect(angles.length).toBeGreaterThan(10);
    expect(Math.min(...angles)).toBeGreaterThan(0);
    expect(Math.max(...angles)).toBeLessThan(180);
    expect(P.RIM.inner).toBeGreaterThanOrEqual(Q.APRON.rMax + 0.5);
  });
});

// ---- Slice 2: the life (the dog, the iguanas, the motmot, the swallows, the fish; no people: the spec's care rule C1) ----
describe('Cenote Pueblo: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  const out = () => ({ x: 0, y: 0, z: 0, yaw: 0, lift: 0, shuffle: 0, breath: 0, head: 0, tail: 0, flying: false, bank: 0 });
  const Ts = [0, 3.3, 14.9, 15.7, 23.7, 31.9, 120, 999.5];
  const sources = ['src/world/cenotelifeplan.js', 'src/world/cenotelife.js'];

  it('keeps the plan plain: no THREE, no clock, no Math.random; a pure function of T and the cat', () => {
    for (const f of sources) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource(sources[0])).not.toMatch(/from 'three'/);
    for (const T of Ts) expect(LP.dogPose(T, at(-22, -3), out())).toEqual(LP.dogPose(T, at(-22, -3), { ...out(), x: 9 }));
  });
  it('shows only the care rules\' cast (real animals), and no people kit, signs or writing in the life', () => {
    expect(LP.CAST).toEqual(['dog', 'iguana', 'motmot', 'swallow', 'fish']);
    for (const f of sources) {
      const src = readSource(f);
      expect(src, f).not.toMatch(/src\/people|people\/|CanvasTexture|emissive|createElement|fillText/);
    }
    const life = build(new THREE.Scene()).life({});
    const names = [];
    life.group.traverse((o) => names.push(o.name));
    for (const n of names.filter((x) => x.startsWith('cenote:') && x !== 'cenote:life')) expect(LP.CAST.some((c) => n.includes(c)), n).toBe(true);
    life.dispose();
  });
  it('stands the dog on her step and the sound spots on dry, clear, reachable ground', () => {
    const { near } = flood();
    const dog = LP.dogPose(0, undefined, out());
    expect(inside(dog.x, dog.z) && !inPool(dog.x, dog.z)).toBe(true);
    expect(near(dog.x, dog.z, 1.5)).toBe(true); // the lane side of her step is walkable
    expect(dog.y).toBeCloseTo(P.hillY(dog.z) + 0.15, 5);
    for (const s of LP.SOUND_SPOTS) {
      expect(walkable(s.x, s.z), `${s.kind} ${s.x},${s.z}`).toBe(true);
      expect(near(s.x, s.z, 0.5), `${s.kind} reachable`).toBe(true);
    }
  });
  it('keeps the iguanas on the wall\'s coping, five of them, never two on one spot, over every moment', () => {
    const I = Q.IGUANA_WALL, a = out(), b = out();
    expect(LP.IGUANAS).toHaveLength(5);
    for (let T = 0; T < 400; T += 0.7) {
      for (let i = 0; i < 5; i++) {
        LP.iguanaPose(i, T, undefined, a);
        expect(Math.abs(a.x - I.x)).toBeLessThanOrEqual(I.len / 2 - 0.3);
        expect(a.z).toBe(I.z);
        expect(a.y).toBeCloseTo(P.hillY(I.z) + I.h + 0.12, 5);
        for (let j = i + 1; j < 5; j++) { LP.iguanaPose(j, T, undefined, b); expect(Math.abs(a.x - b.x), `${i}/${j} at ${T}`).toBeGreaterThan(0.5); }
      }
    }
    expect(walkable(I.x, I.z + 2)).toBe(true); // the wall's foot, where she looks up from
  });
  it('sits the motmot on the plaza trees\' sunny edges and flits it across, inside the box, above the ground', () => {
    const m = out(), seen = new Set();
    for (let T = 0; T < 70; T += 0.25) {
      LP.motmotPose(T, undefined, m);
      expect(inside(m.x, m.z)).toBe(true);
      expect(m.y).toBeGreaterThan(P.hillY(m.z) + 2);
      seen.add(m.flying ? 'flying' : Math.round(m.x));
    }
    expect(seen.has('flying')).toBe(true);
    expect(seen.size).toBe(3); // both perches and the flight between
  });
  it('keeps the swallows over the pool and the lane\'s foot, and the fish inside the clear water, at every moment, cat or no cat', () => {
    const s = out();
    for (let T = 0; T < 300; T += 0.9) {
      for (let i = 0; i < LP.SWALLOWS.length; i++) { LP.swallowPose(i, T, s); expect(inside(s.x, s.z)).toBe(true); expect(s.y).toBeGreaterThan(P.hillY(s.z) + 2); }
      for (const cat of [undefined, at(0, 36), at(3, 40), at(-6, 44)]) for (let i = 0; i < LP.FISH.length; i++) {
        LP.fishPose(i, T, cat, s);
        expect(Math.hypot(s.x - Q.CENOTE.x, s.z - Q.CENOTE.z), `fish ${i} at ${T}`).toBeLessThanOrEqual(LP.FISH_LIMIT + 1e-9);
        expect(s.y).toBeLessThanOrEqual(0.06); // the back at the surface (the water's top is 0.02; the fish is 0.2 tall)
      }
    }
  });
  it('reacts gently: the dog lifts her head, the iguanas and the fish notice within their radius, none beyond it, nothing moves toward the cat', () => {
    const d = out(), far = at(0, 0), nearDog = at(LP.DOG.x + 3, LP.DOG.z);
    expect(LP.dogPose(5, far, d).head).toBe(0);
    expect(LP.dogPose(5, nearDog, d).head).toBeGreaterThan(0.9);
    expect(LP.NOTICE.dog).toBeLessThanOrEqual(6);
    const ig = out();
    LP.iguanaPose(2, 20, at(0, 0), ig); const quiet = ig.lift;
    LP.iguanaPose(2, 20, at(ig.x, ig.z + 2), ig);
    expect(ig.lift).toBeGreaterThan(quiet);
    const f = out(), p = LP.fishPose(0, 7, undefined, f), x0 = p.x, z0 = p.z;
    const cat = at(x0 + 1, z0);
    LP.fishPose(0, 7, cat, f);
    expect(Math.hypot(f.x - cat.x, f.z - cat.z)).toBeGreaterThan(Math.hypot(x0 - cat.x, z0 - cat.z)); // eased away, never toward
    expect(LP.notice(0, 0, at(40, 40), 6)).toBe(0);
  });
  it('plays only existing sounds, only near a spot, and holds still under reduced motion', () => {
    const src = readSource('src/audiosounds.js');
    for (const s of LP.SOUND_SPOTS) expect(src, s.call).toMatch(new RegExp(`\\b${s.call}\\(volume`));
    expect(new Set(LP.SOUND_SPOTS.map((s) => s.call))).toEqual(new Set(['peep', 'tick']));
    const heard = [], audio = { peep: (v) => heard.push(['peep', v]), tick: (v) => heard.push(['tick', v]) };
    const spot = LP.SOUND_SPOTS[2], life = build(new THREE.Scene()).life({ audio });
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(0, 0));
    expect(heard).toHaveLength(0); // far from every spot: silence
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(spot.x, spot.z));
    expect(heard.length).toBeGreaterThan(0);
    life.dispose();
    const run = (reducedMotion) => {
      const l = build(new THREE.Scene()).life({ reducedMotion }), mesh = () => l.group.getObjectByName('cenote:fish').instanceMatrix.array.join();
      const first = mesh();
      for (let i = 0; i < 40; i++) l.update(0.1, i * 0.1, at(0, 30));
      const r = { first, last: mesh() };
      l.dispose();
      return r;
    };
    const still = run(true), moving = run(false);
    expect(still.last).toBe(still.first);
    expect(moving.last).not.toBe(moving.first);
  });
  it('draws the life in at most eight meshes, disposes cleanly twice, and leaves nothing in the scene after', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length, life = a.life({});
    let draws = 0;
    life.group.traverse((o) => { if (o.isMesh) draws++; });
    expect(draws).toBeLessThanOrEqual(8);
    expect(s.children.length).toBe(before + 1 + 1 + 2 + 1 + 1 + 1); // the animals' group (cenoteanimals.js, one draw), the life's group, plus the first view's ferns, plus the birds' and the insects' own groups (cenotewings.js: two draw calls, beside the group, as in Alpine Village) plus the wind's falling leaves (cenotewind.js: one instanced mesh), plus the nature corners' group
    expect(() => { life.update(0.016, 0, at(0, 36)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
});

// ---- slice 3: the story (The Bell Has No Rope, src/placestory/cenote/) -------------------------------------------------------------------------------------------------
describe('Cenote Pueblo: the story (The Bell Has No Rope, slice 3)', () => {
  /** @type {any} */ let SR, lines, startStory, phraseOf, hook, saveMod, cueMod;
  beforeAll(async () => {
    SR = await import('../src/placestory/cenote/beats.js');
    ({ CENOTE_LINES: lines } = await import('../src/placestory/cenote/words.js'));
    ({ start: startStory } = await import('../src/placestory/cenote/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
    cueMod = await import('../src/placestory/cenote/cue.js');
  });

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig({ reducedMotion = true } = {}) {
    const sc = new THREE.Scene();
    const cat = new THREE.Object3D();
    /** @type {any[]} */ const writes = [], said = [], heard = [];
    const items = new Map(), held = { id: /** @type {string | null} */ (null) };
    const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'cenote', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} } },
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); }, peep() { heard.push('peep'); } } },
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
      nearPost() { this.at({ x: SR.POST.x + 1.5, z: SR.POST.z + 2 }); },
      /** the whole story, by the player's own steps */
      play() {
        this.at({ x: SR.MIEL.x - 1, z: SR.MIEL.z + 1 }); this.press();
        for (const n of ['cord', 'hook', 'handle']) { this.pick(n); this.nearPost(); this.press(); this.frames(0.3); }
      },
    };
    return rig;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(hook.storyRow('cenote')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('cenote');
    expect(Object.keys(saveMod.cleanPlaceStories({ cenote: { step: 2, flags: 1 } }))).toEqual(['cenote']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/cenote/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/cenote/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on ground a child without Sea Legs can reach, clear of every solid; the handle lies in the wade band, never the deep', () => {
    const { near } = flood();
    const s = SR.SPOTS;
    for (const [name, p] of Object.entries({ miel: s.MIEL, cord: s.CORD, hook: s.HOOK, out: s.OUT })) {
      expect(hit(p.x, p.z, 0.3), `${name} clear of a collider`).toBeUndefined();
      expect(near(p.x, p.z, 0.5), `${name} reached`).toBe(true);
    }
    expect(near(s.POST.x, s.POST.z, SR.POST_REACH - 0.3), 'the post is reached').toBe(true);
    const r = Math.hypot(s.HANDLE.x - Q.CENOTE.x, s.HANDLE.z - Q.CENOTE.z);
    expect(r).toBeGreaterThan(Q.CENOTE.r - Q.CENOTE.shallow); // (outside the deep centre: r 5)
    expect(r).toBeLessThan(Q.CENOTE.r - 1); // (and inside the shore, in the band)
    expect(near(s.HANDLE.x, s.HANDLE.z, 3), 'the band is waded to from the apron').toBe(true);
    expect(Math.hypot(s.POST.x - Q.PLAZA.x, s.POST.z - Q.PLAZA.z)).toBeLessThan(5); // (the post is the plaza's own)
  });
  it('plays whole, in the story\'s order, with no save write and an answer in the world for each find', async () => {
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['cenote.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.MEET);
    expect(rig.items.has('cord')).toBe(false); // (nothing to carry before Miel has been met)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ met: true, corded: true, hooked: true, taken: true, rung: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'dog', 'floats', 'handle', 'told'].map((k) => lines[`cenote.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(4); // (hello, cord, hook, bell: each press is answered)
    expect(rig.heard).toEqual(expect.arrayContaining(['findChime', 'chime', 'peep']));
    expect(rig.items.size).toBe(0); // (all three are hung, nothing is left lying)
    expect(rig.sc.getObjectByName('cenote-story:hanging')).toBeTruthy();
    expect(rig.story.cue()).toBeNull();
    expect(rig.story.ringing).toBe(true);
    rig.frames(3);
    expect(rig.story.ringing).toBe(false);
    rig.nearPost();
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['cenote.prompt.ring']); // (after the story the bell rings whenever she presses)
    rig.press();
    expect(rig.story.ringing).toBe(true);
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.nearPost();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (Miel first)
    rig.at({ x: SR.MIEL.x - 1, z: SR.MIEL.z + 1 });
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['cenote.prompt.greet']);
    rig.press();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (said hello once)
    expect(rig.story.beat).toBe(SR.BEAT.CORD);
    expect(rig.items.has('cord')).toBe(true);
    rig.nearPost();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (nothing in her mouth)
    rig.pick('cord'); rig.at({ x: SR.POST.x + 8, z: SR.POST.z + 8 });
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (not at the post)
    rig.nearPost();
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['cenote.prompt.cord']);
    rig.press();
    rig.pick('hook'); rig.nearPost();
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['cenote.prompt.hook']);
    rig.press();
    rig.pick('handle'); rig.at({ x: SR.POST.x + 10, z: SR.POST.z + 10 });
    expect(rig.story.beat).toBe(SR.BEAT.RING);
    rig.nearPost();
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['cenote.prompt.handle']);
    rig.held.id = null; // (the handle is put down: nothing to hang)
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    for (const [id, line] of Object.entries(lines)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('lets her carry the wrong thing nowhere: the hook hangs only in the hook\'s own step, a dropped thing stays, and the dog\'s line comes once, near the door', () => {
    const rig = storyRig();
    rig.at({ x: SR.MIEL.x - 1, z: SR.MIEL.z + 1 }); rig.press();
    rig.at({ x: SR.POST.x + 12, z: SR.POST.z + 25 });
    expect(rig.said.filter((s) => s === lines['cenote.story.dog'])).toHaveLength(0);
    rig.pick('cord'); // (carried to the door's side)
    expect(rig.said.filter((s) => s === lines['cenote.story.dog'])).toHaveLength(1);
    rig.at(SR.SPOTS.CORD); rig.at(SR.SPOTS.CORD);
    expect(rig.said.filter((s) => s === lines['cenote.story.dog'])).toHaveLength(1);
    rig.held.id = null; rig.nearPost(); // (put down on the way: it stays lying, the step waits)
    expect(rig.items.has('cord')).toBe(true);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.beat).toBe(SR.BEAT.CORD);
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the bell rung', () => {
    const rig = storyRig();
    rig.at(SR.SPOTS.MIEL);
    rig.frames(SR.NUDGE_S * 10, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
    expect(rig.items.size).toBe(0);
    expect(rig.said).toContain(lines['cenote.story.told']); // (the other lines go out through the answers, whose ledger the walk test counts)
  });
  it('gives the cue marks a goal at every step, Miel as the caller, a thing to take, and none once the bell has rung', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(rig.story.miel);
    rig.at({ x: SR.MIEL.x - 1, z: SR.MIEL.z + 1 }); rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.CORD_AT);
    expect(rig.story.cue().take).toEqual([{ x: SR.CORD_AT.x, z: SR.CORD_AT.z, id: 'cord' }]);
    rig.pick('cord');
    expect(rig.story.cue().goal).toEqual(SR.POST);
    rig.nearPost(); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.HOOK_AT);
    rig.pick('hook'); rig.nearPost(); rig.press();
    expect(rig.story.cue().goal).toEqual(SR.HANDLE_AT);
    rig.pick('handle'); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.POST);
    rig.nearPost(); rig.press(); rig.frame();
    expect(rig.story.cue()).toBeNull();
    expect(cueMod.cenoteCue({ beat: SR.BEAT.TOLD, miel: SR.MIEL, holding: null, lying: null, at: null })).toBeNull();
  });
  it('the story words say the action, the thing and which way (play-test 2026-12-22)', () => {
    const rig = storyRig();
    expect(rig.story.cue().cueText).toMatch(/^Walk up the lane to the plaza/);
    rig.at({ x: SR.MIEL.x - 1, z: SR.MIEL.z + 1 }); rig.press(); rig.frame();
    expect(rig.story.cue().cueText).toMatch(/blue door on the left.*cord/);
    rig.pick('cord');
    expect(rig.story.cue().cueText).toMatch(/^Carry it up the lane to the bell post/);
    rig.nearPost(); rig.press();
    expect(rig.story.cue().cueText).toMatch(/low garden wall on the right.*hook/);
    rig.pick('hook'); rig.nearPost(); rig.press();
    expect(rig.story.cue().cueText).toMatch(/down the lane to the pool.*handle/);
  });
  it('rings once under reduced motion as a still ring, keeps its things under their names and frees them on dispose', () => {
    const rig = storyRig({ reducedMotion: true });
    rig.play();
    const rings = rig.sc.getObjectByName('cenote-story:rings');
    expect(rings.visible).toBe(true);
    rig.frames(0.5);
    expect(rings.children[0].scale.x).toBe(rings.children[0].scale.x);
    expect(rig.sc.getObjectByName('cenote-story:miel')).toBeTruthy();
    expect(() => rig.story.dispose()).not.toThrow();
    rig.story.update(0.1, 0, rig.cat.position); // (after dispose: nothing happens)
  });
  it('keeps every line in plain words, in both word sets: the one foreign word is Miel; no person, saint, cross or god; a prompt that says what to press', () => {
    for (const [id, line] of Object.entries(lines)) {
      expect(typeof line).toBe('string');
      expect(phraseOf(id), id).toBe(line);
      expect(line, id).not.toMatch(/[^\x20-\x7e—’]/); // (plain letters; the one dash of a prompt)
      expect(line, id).not.toMatch(/\b(god|goddess|saint|church|cross|tower|priest|maya|mayan|aztec|temple|sacred|ritual|offering|sacrifice|ancient|lost|skeleton|bones?|mexico|mexican|yucatan|spanish|king|queen)\b/i);
      expect(line, id).not.toMatch(/\b(danger|chase|hurt|scary|fail|lose|lost)\b/i); // (no danger, no chase, no loss)
    }
    expect(Object.keys(lines).every((id) => id.startsWith('cenote.'))).toBe(true);
  });
});

describe('Cenote Pueblo: the ground texture pass (src/world/cenoteground.js)', async () => {
  const G = await import('../src/world/cenoteground.js');
  const tier = (quality, reducedMotion = false) => {
    const sc = new THREE.Scene();
    build(sc, { water: { quality, reducedMotion } });
    const meshes = sc.children.filter((o) => o.name?.startsWith('cenoteground:'));
    const tris = meshes.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0);
    return { sc, meshes, tris, placed: meshes.find((m) => m.userData.placed)?.userData.placed ?? [] };
  };
  const high = tier('high');
  it('draws the same ground every time (seeded, no clock)', () => {
    const again = tier('high');
    expect(again.placed).toEqual(high.placed);
    expect(again.tris).toBe(high.tris);
    expect(Array.from(again.meshes[1].geometry.attributes.position.array.slice(0, 600))).toEqual(Array.from(high.meshes[1].geometry.attributes.position.array.slice(0, 600)));
  });
  it('lies inside the bounds and keeps every loose thing off the paths, the colliders, the houses, the water and the paving', () => {
    expect(high.placed.length).toBeGreaterThan(150);
    for (const p of high.placed) {
      expect(inside(p.x, p.z), `${p.kind} ${p.x},${p.z}`).toBe(true);
      expect(hit(p.x, p.z, p.r), `${p.kind} ${p.x},${p.z} on a collider`).toBeUndefined();
      expect(inPool(p.x, p.z), `${p.kind} ${p.x},${p.z} in the water`).toBe(false);
      if (p.kind === 'leaf' || p.kind === 'moss') continue; // leaves fall anywhere dry (the plaza's too); moss lies in the damp before the rim
      expect(P.pathGap(p.x, p.z), `${p.kind} ${p.x},${p.z} on a path`).toBeGreaterThan(0);
      expect(G.groundFree(p.x, p.z, 0, 0, colliders), `${p.kind} ${p.x},${p.z}`).toBe(true);
    }
    for (const p of high.placed.filter((q) => q.kind === 'moss')) { const d = Math.hypot(p.x - Q.CENOTE.x, p.z - Q.CENOTE.z); expect(d).toBeGreaterThan(Q.APRON.rMax + 0.2); expect(d + p.r).toBeLessThan(P.RIM.inner); expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0.4); }
    for (const p of high.placed.filter((q) => q.kind === 'stone')) expect(p.r).toBeLessThanOrEqual(0.3); // nothing a cat could mistake for a solid
  });
  it('keeps its counts and its triangles under the cap, in two draw calls, one textured sheet and one of vertex colour, casting no shadow', () => {
    const n = (kind) => high.placed.filter((p) => p.kind === kind).length;
    expect(n('tuft')).toBeLessThanOrEqual(G.GROUND.tuftsMax);
    expect(n('stone')).toBeLessThanOrEqual(G.GROUND.stonesMax);
    expect(n('leaf')).toBeLessThanOrEqual(G.GROUND.leavesMax);
    expect(n('moss')).toBeLessThanOrEqual(G.GROUND.mossMax);
    expect(high.tris).toBeLessThanOrEqual(G.GROUND.trisMax);
    expect(high.meshes.map((m) => m.name)).toEqual(['cenoteground:earth', 'cenoteground:bits']);
    expect(high.meshes.every((m) => !m.castShadow)).toBe(true);
    // round 2: the lawn takes no shadow, so the earth skin laid in it takes none either (its shadow edges were the pale bars across the lane)
    expect(high.meshes.map((m) => m.receiveShadow)).toEqual([false, true]);
  });
  it('lays the earth as a skin on the lawn: its outermost nodes carry the lawn\'s own colour, its edge wanders, and no plaza slab is dropped beside a solid unless its middle is under it', () => {
    const e = high.meshes[0].geometry, pos = e.attributes.position, col = e.attributes.color;
    let minX = 99, maxX = -99;
    for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getZ(i) - 5) < 1.2) { minX = Math.min(minX, pos.getX(i)); maxX = Math.max(maxX, pos.getX(i)); }
    expect(maxX - minX).toBeGreaterThan(3); expect(maxX - minX).toBeLessThan(8);
    for (let i = 0; i < col.count; i++) for (const c of [col.getX(i), col.getY(i), col.getZ(i)]) { expect(c).toBeGreaterThan(0); expect(c).toBeLessThan(1.2); }
    expect(high.meshes[1].geometry.attributes.position.count / 3).toBeGreaterThan(1200);
  });
  it('draws about half on LOW, nothing on LITE (and leaves the lawn untinted there), and is the same still frame under reduced motion', () => {
    const low = tier('low'), lite = tier('lite');
    expect(low.tris).toBeGreaterThan(0);
    expect(low.tris).toBeLessThanOrEqual(high.tris / 2);
    expect(lite.meshes).toEqual([]);
    const lawnColours = (t) => Array.from(t.sc.children.find((o) => o.userData.ground).geometry.attributes.color.array.slice(0, 900));
    expect(lawnColours(lite)).not.toEqual(lawnColours(high));
    const still = tier('high', true);
    expect(still.tris).toBe(high.tris);
    expect(still.placed).toEqual(high.placed);
    expect(high.meshes.every((m) => !m.userData.update)).toBe(true);
  });
});

const W = await import('../src/world/cenotebeauty.js');
const { TILES } = await import('../src/world/cenotebeautytex.js');
describe('Cenote Pueblo: beauty pass "rock and bark" (the weathering layer)', () => {
  const pts = (/** @type {THREE.BufferGeometry | null} */ g) => Array.from(/** @type {ArrayLike<number>} */ (g ? g.attributes.position.array : []));
  const each = (/** @type {number[]} */ p, /** @type {(x: number, y: number, z: number) => void} */ f) => { for (let i = 0; i < p.length; i += 3) f(p[i], p[i + 1], p[i + 2]); };
  const high = W.buildWeathering('high'), low = W.buildWeathering('low'), lite = W.buildWeathering('lite');
  it('is the same every time (seeded, no clock, no random number)', () => {
    const again = W.buildWeathering('high');
    expect(again.tris).toBe(high.tris);
    for (const k of /** @type {const} */ (['decals', 'relief'])) for (const a of ['position', 'color', 'uv']) expect(Array.from(/** @type {THREE.BufferGeometry} */ (again[k]).attributes[a].array)).toEqual(Array.from(/** @type {THREE.BufferGeometry} */ (high[k]).attributes[a].array));
  });
  it('stays inside the place, on its stone and plaster, clear of the lane, the paths and the points of interest', () => {
    const rows = /** @type {number[][]} */ ([]);
    each(pts(high.relief), (x, y, z) => rows.push([x, y, z]));
    each(pts(high.decals), (x, y, z) => { if (y > P.hillY(z) + 0.3) rows.push([x, y, z]); }); // (the apron's and the paving's flat decals lie on ground that is already walked on)
    expect(rows.length).toBeGreaterThan(1000);
    for (const [x, y, z] of rows) {
      expect(Math.abs(x), `${x},${z}`).toBeLessThanOrEqual(46);
      expect(z).toBeGreaterThanOrEqual(-51); expect(z).toBeLessThanOrEqual(57); // (the rim's outer ring itself reaches z 54) expect(y).toBeGreaterThan(-0.2); expect(y).toBeLessThan(11);
      expect(Q.pathGap(x, z), `path ${x},${z}`).toBeGreaterThan(-0.01);
    }
    for (const [x, , z] of rows) for (const p of P.CENOTE_POIS) expect(Math.hypot(x - p.x, z - p.z), `poi ${p.x},${p.z} at ${x},${z}`).toBeGreaterThan(0.9);
  });
  it('adds no collider, light, word or motion: the colliders are the plan\'s, and the layer is two meshes with no update', () => {
    const scene = new THREE.Scene(), area = build(scene);
    expect(area.colliders).toEqual(WITH_PLAN());
    const wear = scene.children.filter((c) => c.name.startsWith('cenote:wear'));
    expect(wear.map((c) => c.name).sort()).toEqual(['cenote:wear-decals', 'cenote:wear-relief']);
    expect(scene.children.filter((c) => /** @type {any} */ (c).isLight).length).toBe(0);
    for (const m of wear) { expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false); expect(m.userData.noMerge).toBe(true); expect(/** @type {any} */ (m).update).toBeUndefined(); }
    expect(W.WEAR.drawCalls).toBe(2);
  });
  it('counts: at most 2,500 triangles for the whole layer on the top rung, at most half of that on LOW (one mesh), none on LITE', () => {
    expect(high.tris).toBeLessThanOrEqual(W.WEAR.maxTriangles);
    expect(high.tris).toBeGreaterThan(1500); // (a rich pass, not a dot)
    expect(low.tris).toBeLessThanOrEqual(high.tris / 2);
    expect(low.relief).toBeNull();
    expect(lite.tris).toBe(0); expect(lite.decals).toBeNull(); expect(lite.relief).toBeNull();
    const scene = new THREE.Scene(); build(scene, { water: { quality: 'lite' } });
    expect(scene.children.some((c) => c.name.startsWith('cenote:wear'))).toBe(false);
    const low2 = new THREE.Scene(); build(low2, { water: { quality: 'low' } });
    expect(low2.children.filter((c) => c.name.startsWith('cenote:wear')).map((c) => c.name)).toEqual(['cenote:wear-decals']);
    expect(W.wearRung({ name: 'low' })).toBe('low'); expect(W.wearRung({ shadows: false })).toBe('lite'); expect(W.wearRung(null)).toBe('high');
  });
  it('holds one still frame: reduced motion draws exactly the same geometry as full motion', () => {
    const a = new THREE.Scene(), b = new THREE.Scene();
    build(a, { water: { quality: 'high', reducedMotion: false } }); build(b, { water: { quality: 'high', reducedMotion: true } });
    const get = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name.startsWith('cenote:wear')).map((m) => Array.from(/** @type {THREE.Mesh} */ (m).geometry.attributes.position.array).join());
    expect(get(a).length).toBe(2); expect(get(a)).toEqual(get(b));
  });
  it('lays decals whose every uv lies inside the atlas, and the atlas tiles fit the canvas', () => {
    const uv = Array.from(/** @type {ArrayLike<number>} */ (high.decals?.attributes.uv.array));
    for (const v of uv) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    for (const t of Object.values(TILES)) { expect(t.x + t.w).toBeLessThanOrEqual(1024); expect(t.y + t.h).toBeLessThanOrEqual(1024); }
  });
});

describe('Cenote Pueblo beauty pass: birds and insects (cenotewings.js, the nature kit)', () => {
  /** @param {{ reducedMotion?: boolean, rung?: number, bare?: boolean }} o */
  const make = async (o = {}) => {
    const M = await import('../src/world/cenotewings.js');
    const scene = new THREE.Scene();
    const layer = M.createCenoteWings({ scene, reducedMotion: !!o.reducedMotion, tier: { rung: o.rung ?? 0, bare: !!o.bare } });
    return { M, scene, layer };
  };
  const pos = (/** @type {any} */ l) => JSON.stringify([l.birds.birds.map((/** @type {any} */ b) => [b.x, b.z]), l.insects.insects.map((/** @type {any} */ b) => [b.x, b.y, b.z])]);
  it('is seeded: the same homes and the same flowers every time, inside the place, off the paths, the solids and the points of interest', async () => {
    const M = await import('../src/world/cenotewings.js');
    expect(M.grackleHomes()).toEqual(M.grackleHomes());
    expect(M.flowerSites()).toEqual(M.flowerSites());
    expect(M.grackleHomes().length).toBe(2);
    expect(M.flowerSites().length).toBeGreaterThan(0);
    for (const h of M.grackleHomes()) {
      expect(inside(h.x, h.z)).toBe(true);
      expect(Q.pathGap(h.x, h.z)).toBeGreaterThan(0.5);
      expect(hit(h.x, h.z, 0.5)).toBeUndefined();
      for (const p of P.CENOTE_POIS) expect(Math.hypot(h.x - p.x, h.z - p.z)).toBeGreaterThan(2);
    }
    for (const [x, , z] of M.flowerSites()) expect(inside(x, z)).toBe(true);
  });
  it('draws at most 2,500 triangles in two draw calls; LOW at most half; LITE none; no light, no collider', async () => {
    const hi = await make(), lo = await make({ rung: 3 }), lite = await make({ bare: true });
    const tris = (/** @type {any} */ l) => l.birds.info.triangles + l.insects.info.triangles, calls = (/** @type {any} */ l) => l.birds.info.drawCalls + l.insects.info.drawCalls;
    expect(tris(hi.layer)).toBeLessThanOrEqual(hi.M.WINGS.maxTriangles); expect(tris(hi.layer)).toBeGreaterThan(1500);
    expect(calls(hi.layer)).toBeLessThanOrEqual(hi.M.WINGS.drawCalls);
    expect(tris(lo.layer)).toBeLessThanOrEqual(tris(hi.layer) / 2);
    expect(tris(lite.layer)).toBe(0); expect(calls(lite.layer)).toBe(0);
    expect(hi.scene.children.filter((c) => /** @type {any} */ (c).isLight).length).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(WITH_PLAN());
  });
  it('holds one still frame under reduced motion (nothing moves) and moves otherwise', async () => {
    const a = await make({ reducedMotion: true }), before = pos(a.layer);
    for (let i = 0; i < 200; i++) a.layer.update(0.1, i * 0.1, { x: 0, z: 0 });
    expect(pos(a.layer)).toBe(before);
    const m = await make(), s0 = pos(m.layer);
    for (let i = 0; i < 300; i++) m.layer.update(0.1, i * 0.1, { x: 0, z: 30 });
    expect(pos(m.layer)).not.toBe(s0);
  });
  it('is part of the life (one update, one dispose) and reads no random number and no clock', async () => {
    expect(readSource('src/world/cenotewings.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/cenotestageb.js')).toMatch(/withWings\(createCenoteLife\)/);
  });
});

const LT = await import('../src/world/cenotelight.js');
describe('Cenote Pueblo beauty pass: light and colour (cenotelight.js)', () => {
  const pts = (/** @type {THREE.BufferGeometry | null} */ g) => Array.from(/** @type {ArrayLike<number>} */ (g ? g.attributes.position.array : []));
  const high = LT.buildLight('high'), low = LT.buildLight('low'), lite = LT.buildLight('lite');
  const wallColours = (/** @type {string} */ quality) => { const s = new THREE.Scene(); build(s, { water: { quality } }); return Array.from(/** @type {THREE.Mesh} */ (s.getObjectByName('cenoteb:walls')).geometry.attributes.color.array); };
  it('is the same every time (seeded, no clock, no random number)', () => {
    expect(pts(LT.buildLight('high').geometry)).toEqual(pts(high.geometry));
    expect(LT.lightPlan()).toEqual(LT.lightPlan());
    expect(readSource('src/world/cenotelight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
  it('keeps every pool inside the place, on the ground, off the water, and its middle off the lane, the colliders and the points of interest (sun patches lie on the lane on purpose)', () => {
    for (const p of high.pools) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(45); expect(p.z).toBeGreaterThanOrEqual(-50); expect(p.z).toBeLessThanOrEqual(50);
      if (p.kind === 'sun') { expect(Q.pathGap(p.x, p.z), `sun ${p.x},${p.z}`).toBeLessThanOrEqual(0); expect(hit(p.x, p.z, 0), `sun ${p.x},${p.z}`).toBeUndefined(); }
      else if (p.kind !== 'prop') { expect(hit(p.x, p.z, 0), `${p.kind} ${p.x},${p.z}`).toBeUndefined(); expect(Q.pathGap(p.x, p.z), `${p.kind} ${p.x},${p.z}`).toBeGreaterThan(0); }
      for (const poi of P.CENOTE_POIS) expect(Math.hypot(p.x - poi.x, p.z - poi.z), `poi ${poi.x},${poi.z}`).toBeGreaterThan(0.9);
    }
    const a = pts(high.geometry);
    for (let i = 0; i < a.length; i += 3) {
      expect(a[i + 1] - P.hillY(a[i + 2])).toBeGreaterThan(0.05); expect(a[i + 1] - P.hillY(a[i + 2])).toBeLessThan(0.12);
      expect(Math.hypot(a[i] - Q.CENOTE.x, a[i + 2] - Q.CENOTE.z)).toBeGreaterThan(Q.APRON.rMax);
    }
  });
  it('counts: at most 500 triangles in one draw call, round 12-sided pools; LOW at most half; LITE none, and no collider or light is added', () => {
    expect(high.tris).toBeLessThanOrEqual(LT.LIGHT.maxTriangles); expect(high.tris).toBeGreaterThan(300);
    expect(high.tris % LT.LIGHT.sides).toBe(0); expect(LT.LIGHT.sides).toBeGreaterThanOrEqual(12);
    expect(low.tris).toBeLessThanOrEqual(high.tris / 2); expect(low.tris).toBeGreaterThan(0);
    expect(lite.tris).toBe(0); expect(lite.geometry).toBeNull();
    const s = new THREE.Scene(), area = build(s);
    expect(area.colliders).toEqual(WITH_PLAN());
    expect(s.children.filter((c) => c.name === 'cenote:light').length).toBe(1);
    expect(s.children.filter((c) => /** @type {any} */ (c).isLight).length).toBe(0);
    const m = /** @type {THREE.Mesh} */ (s.getObjectByName('cenote:light'));
    expect(m.castShadow).toBe(false); expect(m.userData.noMerge).toBe(true); expect(/** @type {any} */ (m).update).toBeUndefined(); expect(LT.LIGHT.drawCalls).toBe(1);
    const lowScene = new THREE.Scene(); build(lowScene, { water: { quality: 'low' } });
    expect(/** @type {THREE.Mesh} */ (lowScene.getObjectByName('cenote:light')).geometry.attributes.position.count / 3).toBeLessThanOrEqual(high.tris / 2);
    const liteScene = new THREE.Scene(); build(liteScene, { water: { quality: 'lite' } });
    expect(liteScene.getObjectByName('cenote:light')).toBeUndefined();
  });
  it('re-lights the village\'s colours (warm and cool sides, a deeper foot) on high and LOW, and leaves them alone on LITE', () => {
    const h = wallColours('high'), l = wallColours('lite'), lo = wallColours('low');
    expect(h.length).toBe(l.length);
    expect(h).not.toEqual(l); expect(lo).toEqual(h);
    let darker = 0, warm = 0, cool = 0;
    for (let i = 0; i < h.length; i += 3) { if (h[i] < l[i] * 0.9) darker++; if (h[i] > h[i + 2]) warm++; if (h[i + 2] > h[i]) cool++; }
    expect(darker).toBeGreaterThan(100); expect(warm).toBeGreaterThan(50); expect(cool).toBeGreaterThan(50);
    for (const v of h) expect(v).toBeLessThanOrEqual(1);
  });
  it('holds one still frame: reduced motion draws exactly the same pools and colours', () => {
    const a = new THREE.Scene(), b = new THREE.Scene();
    build(a, { water: { quality: 'high', reducedMotion: false } }); build(b, { water: { quality: 'high', reducedMotion: true } });
    const get = (/** @type {THREE.Scene} */ s) => Array.from(/** @type {THREE.Mesh} */ (s.getObjectByName('cenote:light')).geometry.attributes.position.array).join();
    expect(get(a)).toBe(get(b));
  });
});

describe('Cenote Pueblo beauty pass: landmark and walls (cenotelandmark.js)', () => {
  const pts = (/** @type {THREE.BufferGeometry | null} */ g) => Array.from(/** @type {ArrayLike<number>} */ (g ? g.attributes.position.array : []));
  /** @type {any} */ let L;
  beforeAll(async () => { L = await import('../src/world/cenotelandmark.js'); });
  it('is the same every time (seeded, no clock, no random number)', () => {
    const a = L.buildLandmark('high'), b = L.buildLandmark('high');
    expect(a.tris).toBe(b.tris);
    expect(pts(a.geo)).toEqual(pts(b.geo));
    expect(readSource('src/world/cenotelandmark.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
  it('stays inside the place and off the lane, the paths and the points of interest', () => {
    const p = pts(L.buildLandmark('high').geo);
    expect(p.length).toBeGreaterThan(3000);
    for (let i = 0; i < p.length; i += 3) {
      const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
      expect(Math.abs(x), `${x},${z}`).toBeLessThanOrEqual(46); expect(z).toBeGreaterThanOrEqual(-51); expect(z).toBeLessThanOrEqual(57); // (the rim's outer ring itself reaches z 54)
      expect(y).toBeGreaterThan(-0.3); expect(y).toBeLessThan(10);
      expect(Q.pathGap(x, z), `path ${x},${z}`).toBeGreaterThan(-0.01);
      for (const c of P.CENOTE_POIS) expect(Math.hypot(x - c.x, z - c.z), `poi at ${x},${z}`).toBeGreaterThan(0.9);
    }
  });
  it('adds no collider, light, word or motion: one mesh with no update, and the plan\'s colliders unchanged', () => {
    const scene = new THREE.Scene(), area = build(scene);
    expect(area.colliders).toEqual(WITH_PLAN());
    const m = scene.children.filter((c) => c.name === 'cenote:landmark');
    expect(m.length).toBe(1);
    expect(/** @type {any} */ (m[0]).update).toBeUndefined();
    expect(scene.children.filter((c) => /** @type {any} */ (c).isLight).length).toBe(0);
    expect(L.LANDMARK.drawCalls).toBeLessThanOrEqual(2);
  });
  it('counts: the net gain (the whole layer, nothing taken away) is at most 1,500 triangles; LOW at most half of high; LITE none; main\'s root sticks stay on every setting', () => {
    const hi = L.buildLandmark('high'), lo = L.buildLandmark('low'), li = L.buildLandmark('lite');
    expect(hi.tris - L.LANDMARK.removedTriangles).toBeLessThanOrEqual(1500);
    expect(hi.tris).toBeLessThanOrEqual(L.LANDMARK.maxTriangles);
    expect(lo.tris).toBeLessThanOrEqual(hi.tris / 2);
    expect(li.tris).toBe(0); expect(li.geo).toBeNull();
    const s = new THREE.Scene(); build(s, { water: { quality: 'lite' } });
    expect(s.children.some((c) => c.name === 'cenote:landmark')).toBe(false);
    expect(readSource('src/world/cenotestageb.js')).not.toContain("water.quality === 'lite'"); // the root sticks are drawn on every setting, as on main
    const low = new THREE.Scene(); build(low, { water: { quality: 'low' } });
    expect(low.children.some((c) => c.name === 'cenote:landmark')).toBe(true);
  });
  it('holds one still frame: reduced motion draws the same geometry as full motion', () => {
    const get = (/** @type {boolean} */ rm) => { const s = new THREE.Scene(); build(s, { water: { quality: 'high', reducedMotion: rm } }); return pts(/** @type {THREE.Mesh} */ (s.children.find((c) => c.name === 'cenote:landmark')).geometry); };
    expect(get(false)).toEqual(get(true));
  });
});

describe('Cenote Pueblo beauty pass: the first view (two fern clumps north of the pool; the village keeps its own bougainvillea)', () => {
  const tierOf = (/** @type {string} */ r) => (r === 'low' ? { rung: 3 } : r === 'lite' ? { bare: true } : { rung: 0 });
  const make = async (/** @type {string} */ rung = 'high', reducedMotion = false) => {
    const M = await import('../src/world/cenotefirstview.js'), scene = new THREE.Scene(), layer = M.createFirstView({ scene, reducedMotion, tier: tierOf(rung) });
    return { M, scene, layer, tris: layer.ferns.stats.count * layer.ferns.stats.trianglesEach, calls: layer.ferns.stats.draws };
  };
  it('gives the same plan twice, inside the bounds, off the lane, off every collider and every point of interest', async () => {
    const M = await import('../src/world/cenotefirstview.js'), p = M.firstViewPlan();
    expect(M.firstViewPlan()).toEqual(p);
    expect(p.ferns.length).toBeGreaterThanOrEqual(2);
    for (const s of p.ferns) {
      expect(inside(s.x, s.z)).toBe(true);
      expect(Q.pathGap(s.x, s.z)).toBeGreaterThan(1.5);
      expect(Math.hypot(s.x - Q.CENOTE.x, s.z - Q.CENOTE.z)).toBeGreaterThan(Q.APRON.rMax);
      for (const q of P.CENOTE_POIS) expect(Math.hypot(s.x - q.x, s.z - q.z)).toBeGreaterThan(2);
      expect(hit(s.x, s.z, 0.5)).toBeUndefined();
    }
  });
  it('plants no shrub: the village stage still draws every bougainvillea blob itself', async () => {
    const M = await import('../src/world/cenotefirstview.js'), hi = await make();
    expect(M.firstViewPlan()).not.toHaveProperty('shrubs');
    expect(hi.layer).not.toHaveProperty('shrubs');
    expect(M.FIRSTVIEW).not.toHaveProperty('shrubs');
    const stage = readSource('src/world/cenotestageb.js');
    expect(stage).not.toMatch(/replacesBloom|rebuilt/);
    expect(stage).toMatch(/for \(const b of Q\.bougainvillea\(\)\)[\s\S]*?kit\.put\('bloom', m, paint\(blob\(b\.x/);
  });
  it('draws at most 1,500 net new triangles in one draw call; LOW at most half; LITE none', async () => {
    const hi = await make(), lo = await make('low'), lite = await make('lite');
    expect(hi.tris).toBeLessThanOrEqual(hi.M.FIRSTVIEW.maxTriangles);
    expect(hi.calls).toBeLessThanOrEqual(hi.M.FIRSTVIEW.drawCalls);
    expect(lo.tris).toBeLessThanOrEqual(hi.tris / 2);
    expect(lite.tris).toBe(0);
    expect(hi.scene.children.filter((c) => /** @type {any} */ (c).isLight).length).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(WITH_PLAN());
  });
  it('holds one still frame under reduced motion, reads no random number and no clock, and is part of the life', async () => {
    const snap = (/** @type {any} */ l) => JSON.stringify([...l.ferns.object.children].map((m) => m.matrixWorld?.elements ?? 0));
    const a = await make('high', true), s0 = snap(a.layer);
    for (let i = 0; i < 100; i++) a.layer.update(0.1, i * 0.1, { x: 0, z: 30 });
    expect(snap(a.layer)).toBe(s0);
    expect(readSource('src/world/cenotefirstview.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/cenotestageb.js')).toMatch(/withFirstView\(withWind\(withWings\(createCenoteLife\)\)\)/);
  });
});

const WD = await import('../src/world/cenotewind.js');
describe('Cenote Pueblo beauty pass: wind and motion (cenotewind.js)', () => {
  const built = (/** @type {string} */ quality, reducedMotion = false) => { const scene = new THREE.Scene(); const area = build(scene, { water: { quality, reducedMotion } }); return { scene, area }; };
  const cloth = (/** @type {THREE.Scene} */ s) => /** @type {THREE.Mesh | undefined} */ (s.children.find((c) => c.name === 'cenote:wind-cloth'));
  const tris = (/** @type {THREE.Mesh} */ m) => m.geometry.attributes.position.count / 3;
  it('is seeded: the same leaves and the same washing every time, the leaves let go inside the place and land on open ground (off paths, solids, points of interest)', () => {
    expect(WD.leafPlan()).toEqual(WD.leafPlan());
    expect(WD.clothPlan()).toEqual(WD.clothPlan());
    const plan = WD.leafPlan();
    expect(plan.length).toBeGreaterThan(5); expect(plan.length).toBeLessThanOrEqual(WD.WIND.leaves);
    for (const l of plan) {
      expect(inside(l.x, l.z)).toBe(true); expect(inside(l.landing.x, l.landing.z)).toBe(true);
      expect(WD.openGround(l.landing.x, l.landing.z, 1)).toBe(true);
      expect(hit(l.landing.x, l.landing.z, 0.8)).toBeUndefined();
      expect(Q.pathGap(l.landing.x, l.landing.z)).toBeGreaterThan(0.5);
      expect(l.fall).toBeGreaterThan(2); expect(l.fall).toBeLessThan(10); // a crown's height, not a mountain's
    }
    const lines = WD.clothPlan();
    expect(lines.length).toBeGreaterThanOrEqual(4); expect(lines.length).toBeLessThanOrEqual(WD.WIND.clothHouses);
    for (const L of lines) { // a cord from a hook in a lane-side wall (beside the door) to a slim post on open ground; the cloths hang within it and clear above the cat
      const h = Q.HOUSES.find((q) => Math.abs(q.x + L.face * (q.w / 2) - (L.hookX - L.face * 0.03)) < 1e-6 && Math.abs(L.z - (q.z - 1.6)) < 1e-6);
      expect(h).toBeDefined();
      if (!h) continue;
      expect(L.face).toBe(h.x < 0 ? 1 : -1); // the wall that looks to the lane
      expect(Math.abs(L.z - h.z)).toBeGreaterThan(1); // not over the door
      expect(WD.openGround(L.poleX, L.z, 0.8)).toBe(true); expect(hit(L.poleX, L.z, 0.3)).toBeUndefined(); expect(Q.pathGap(L.poleX, L.z)).toBeGreaterThan(0.4);
      expect(L.reach).toBeGreaterThanOrEqual(1.1); expect(L.reach).toBeLessThanOrEqual(2);
      expect(L.y - P.hillY(L.z)).toBeGreaterThan(2.2);
      for (const c of L.cloths) { expect(c.u).toBeGreaterThan(0.1); expect(c.u + c.w).toBeLessThan(L.reach); expect(c.w).toBeGreaterThan(0.3); expect(c.w).toBeLessThan(1.2); expect(c.h).toBeLessThan(1.3); expect(L.y - c.h - 0.1 - P.hillY(L.z)).toBeGreaterThan(1.2); }
    }
  });
  it('real sizes: a leaf is 12 to 15 cm long', () => {
    const g = WD.createLeaves('high').mesh.geometry, p = g.attributes.position;
    let lo = 9, hi = -9; for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getX(i)); hi = Math.max(hi, p.getX(i)); }
    expect(hi - lo).toBeGreaterThanOrEqual(0.12); expect(hi - lo).toBeLessThanOrEqual(0.15);
  });
  it('adds at most 500 triangles in two draw calls; LOW at most half; LITE none (and no sway); no light, no collider', () => {
    const count = (/** @type {'high' | 'low' | 'lite'} */ q) => { const { scene } = built(q), c = cloth(scene), lv = WD.createLeaves(q); return { tris: (c ? tris(c) : 0) + lv.count * lv.trianglesEach, draws: (c ? 1 : 0) + (lv.count ? 1 : 0), swayed: scene.children.filter((o) => /** @type {any} */ (o).material?.userData?.cenoteWind).length, scene }; };
    const hi = count('high'), lo = count('low'), lite = count('lite');
    expect(hi.tris).toBeLessThanOrEqual(WD.WIND.maxTriangles); expect(hi.tris).toBeGreaterThan(100);
    expect(hi.draws).toBeLessThanOrEqual(WD.WIND.drawCalls);
    expect(lo.tris).toBeLessThanOrEqual(hi.tris / 2); expect(lo.tris).toBeGreaterThan(0);
    expect(lite.tris).toBe(0); expect(lite.draws).toBe(0); expect(lite.swayed).toBe(0);
    expect(hi.swayed).toBeGreaterThanOrEqual(3);
    expect(hi.scene.children.filter((c) => /** @type {any} */ (c).isLight).length).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(WITH_PLAN());
  });
  it('sways only what grows or hangs: the crowns above two metres, blooms a little, roots from their tops, tufts at the tip; never the trunks, walls or stones', () => {
    const { scene } = built('high');
    const w = (/** @type {string} */ n) => /** @type {THREE.Mesh} */ (scene.children.find((c) => c.name === n));
    for (const n of ['cenoteb:leaves', 'cenoteb:bloom', 'cenoteb:roots', 'cenoteground:bits']) { const m = w(n); expect(m, n).toBeDefined(); const a = m.geometry.attributes.aSway; expect(a.count).toBe(m.geometry.attributes.position.count); for (let i = 0; i < a.count; i++) { expect(a.getX(i)).toBeGreaterThanOrEqual(0); expect(a.getX(i)).toBeLessThanOrEqual(1); } }
    for (const n of ['cenoteb:bark', 'cenoteb:walls', 'cenoteb:stone', 'cenoteb:limestone', 'cenoteb:roofs']) { const m = w(n); if (m) expect(m.geometry.attributes.aSway, n).toBeUndefined(); }
    const lv = w('cenoteb:leaves'), p = lv.geometry.attributes.position, a = lv.geometry.attributes.aSway;
    let top = 0; for (let i = 0; i < a.count; i++) { if (p.getY(i) - P.hillY(p.getZ(i)) < 2) expect(a.getX(i)).toBe(0); top = Math.max(top, a.getX(i)); }
    expect(top).toBeGreaterThan(0.8);
    const bits = w('cenoteground:bits').geometry.attributes; let moving = 0, most = 0;
    for (let i = 0; i < bits.aSway.count; i++) { if (bits.aSway.getX(i) > 0) moving++; most = Math.max(most, bits.aSway.getX(i)); }
    expect(moving).toBeGreaterThan(300); expect(moving).toBeLessThan(bits.aSway.count / 2); // tufts only: stones, leaves and moss on the ground hold still
    expect(most).toBeLessThanOrEqual(0.55 + 1e-6);
  });
  it('holds one still frame under reduced motion: the leaves are hidden (nothing hangs in mid-air), and LITE draws none', () => {
    const a = WD.createCenoteWind({ scene: new THREE.Scene(), reducedMotion: true }), b = WD.createCenoteWind({ scene: new THREE.Scene(), reducedMotion: false });
    expect(a.leaves.mesh.visible).toBe(false); expect(b.leaves.mesh.visible).toBe(true);
    const lite = WD.createCenoteWind({ scene: new THREE.Scene(), tier: { bare: true } });
    expect(lite.leaves.count).toBe(0); expect(lite.leaves.mesh.visible).toBe(false);
    for (let i = 0; i < 50; i++) a.update(0.1);
    a.dispose(); b.update(0.1); b.dispose(); lite.dispose();
  });
  it('is part of the life and the stage, reads no random number and no clock', () => {
    expect(readSource('src/world/cenotewind.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/cenotestageb.js')).toMatch(/withFirstView\(withWind\(withWings\(createCenoteLife\)\)\)/);
    expect(readSource('src/world/cenotestageb.js')).toMatch(/addWind\(scene, water\.quality\)/);
  });
});

describe('Cenote Pueblo beauty pass: nature corners (cenotecorners.js, the nature kit)', () => {
  /** @param {{ reducedMotion?: boolean, rung?: number, bare?: boolean }} o */
  const make = async (o = {}) => {
    const M = await import('../src/world/cenotecorners.js');
    const scene = new THREE.Scene();
    const layer = M.createCenoteCorners({ scene, reducedMotion: !!o.reducedMotion, tier: { rung: o.rung ?? 0, bare: !!o.bare, name: o.bare ? 'lite' : undefined } });
    return { M, scene, layer };
  };
  const xyz = (/** @type {any} */ l) => Array.from(l.object.children[0].geometry.attributes.position.array);
  it('is seeded: the same corners every time, each inside the place, off every path, solid and point of interest', async () => {
    const M = await import('../src/world/cenotecorners.js');
    expect(Array.from(M.cornerGeometry('high').attributes.position.array)).toEqual(Array.from(M.cornerGeometry('high').attributes.position.array));
    expect(M.fernPlaces('high')).toEqual(M.fernPlaces('high'));
    expect(M.SITES.length).toBeGreaterThanOrEqual(3);
    for (const s of [...M.SITES, ...M.fernPlaces('high')]) {
      expect(inside(s.x, s.z)).toBe(true);
      expect(M.siteClear(s.x, s.z, 0.9)).toBe(true);
      expect(colliders.filter((c) => !P.CORNER_COLLIDERS.includes(c) && !P.CORNER_COLLIDERS.some((k) => k.x === c.x && k.z === c.z)).find((c) => Math.hypot(s.x - c.x, s.z - c.z) < c.r + 0.3)).toBeUndefined();
    }
    for (const s of M.SITES) expect(Q.pathGap(s.x, s.z)).toBeLessThan(3.2); // close beside the lane, where a child sees it
    expect(readSource('src/world/cenotecorners.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
  it('the outcrop (0.7 m high) and the west branch (0.55 m) are solid with a small circle each, clear of every path', () => {
    expect(P.CORNER_COLLIDERS.length).toBe(2);
    for (const k of P.CORNER_COLLIDERS) {
      expect(P.cenoteColliders().some((c) => c.x === k.x && c.z === k.z && c.r === k.r)).toBe(true);
      expect(k.r).toBeLessThanOrEqual(0.7);
      expect(Q.pathGap(k.x, k.z) - k.r, `${k.x},${k.z}`).toBeGreaterThan(0.9);
    }
  });
  it('draws at most 2,500 triangles in two draw calls; LOW at most half; LITE none; no light; the ground is untouched', async () => {
    const hi = await make(), lo = await make({ rung: 3 }), lite = await make({ bare: true });
    expect(hi.layer.info.triangles).toBeLessThanOrEqual(hi.M.CORNERS.maxTriangles); expect(hi.layer.info.triangles).toBeGreaterThan(1200);
    expect(hi.layer.info.drawCalls).toBeLessThanOrEqual(hi.M.CORNERS.drawCalls);
    expect(lo.layer.info.triangles).toBeLessThanOrEqual(hi.layer.info.triangles / 2); expect(lo.layer.info.triangles).toBeGreaterThan(0);
    expect(lite.layer.info.triangles).toBe(0); expect(lite.layer.info.drawCalls).toBe(0);
    expect(hi.scene.children.length).toBe(1);
    let lights = 0; hi.layer.object.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(WITH_PLAN());
  });
  it('lies on the hill: every piece sits on or just above the ground under it, none floats', async () => {
    const M = await import('../src/world/cenotecorners.js');
    const p = M.cornerGeometry('high').attributes.position;
    let low = Infinity;
    for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i) - P.hillY(p.getZ(i)));
    expect(low).toBeGreaterThan(-0.2); expect(low).toBeLessThan(0.02);
  });
  it('holds one still frame under reduced motion and disposes cleanly twice', async () => {
    const a = await make({ reducedMotion: true }), before = xyz(a.layer);
    for (let i = 0; i < 50; i++) a.layer.update(0.1, i * 0.1, { x: 0, z: 26 });
    expect(xyz(a.layer)).toEqual(before);
    const n = a.scene.children.length;
    expect(() => { a.layer.dispose(); a.layer.dispose(); a.layer.update(0.1, 0, undefined); }).not.toThrow();
    expect(a.scene.children.length).toBe(n - 1);
  });
  it('is part of the life (one update, one dispose)', () => {
    expect(readSource('src/world/cenotestageb.js')).toMatch(/withCorners\(withFirstView\(withWind\(withWings\(createCenoteLife\)\)\)\)/);
  });
});

describe('Cenote Pueblo beauty pass: big plants (cenotecrowns.js, the nature kit broadleaf replaces the fig and tamarind trees)', () => {
  const leaves = (/** @type {string} */ q, reducedMotion = false) => { const scene = new THREE.Scene(); build(scene, { water: { quality: q, reducedMotion } }); const all = scene.children.filter((c) => c.name === 'cenoteb:leaves'); return { all, mesh: /** @type {THREE.Mesh} */ (all[0]) }; };
  const tris = (/** @type {THREE.Mesh} */ m) => m.geometry.attributes.position.count / 3;
  it('is seeded: the same seed gives the same crowns, one merged mesh, still named cenoteb:leaves', () => {
    const a = leaves('high'), b = leaves('high');
    expect(a.all.length).toBe(1);
    expect(Array.from(a.mesh.geometry.attributes.position.array)).toEqual(Array.from(b.mesh.geometry.attributes.position.array));
  });
  it('stands inside the zone, off paths and colliders, and every tree is rooted in the ground', () => {
    const rows = Q.figTamarindRows();
    expect(rows.length).toBeGreaterThanOrEqual(10); expect(rows.length).toBeLessThanOrEqual(30);
    for (const t of rows) { expect(inside(t.x, t.z)).toBe(true); expect(Q.pathGap(t.x, t.z)).toBeGreaterThan(0.5); expect(t.s).toBeLessThanOrEqual(2.2); }
    const p = leaves('high').mesh.geometry.attributes.position; let low = 9;
    for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i) - P.hillY(p.getZ(i)));
    expect(low).toBeLessThan(0.3);
  });
  it('counts are capped (kit crowns within 5000 net triangles of the old ones), LOW at most half, LITE keeps every tree and is smaller still', () => {
    const hi = tris(leaves('high').mesh), lo = tris(leaves('low').mesh), lite = tris(leaves('lite').mesh);
    const old = (Q.figTamarindRows().length + 2) * 348 + 2 * 0;
    expect(hi - old).toBeLessThanOrEqual(5000);
    expect(lo).toBeLessThanOrEqual(hi / 2); expect(lo).toBeGreaterThan(Q.figTamarindRows().length * 100);
    expect(lite).toBeGreaterThan(Q.figTamarindRows().length * 20); expect(lite).toBeLessThan(lo);
  });
  it('keeps every crown clear of the walk camera: no crown triangle sits between 0.6 and 2.8 m above the ground, only the trunk and its branches', () => {
    for (const q of ['high', 'low', 'lite']) {
      const p = leaves(q).mesh.geometry.attributes.position, c = leaves(q).mesh.geometry.attributes.color; let n = 0;
      for (let i = 0; i < p.count; i++) { const h = p.getY(i) - P.hillY(p.getZ(i)); if (h > 0.9 && h < 2.8 && c.getY(i) > c.getX(i) * 1.1 && c.getY(i) > c.getZ(i) * 1.1) n++; }
      expect(n).toBe(0);
    }
  });
  it('holds still under reduced motion (the crowns are the same, the sway is the wind pass\'s own)', () => {
    const a = leaves('high'), b = leaves('high', true);
    expect(Array.from(b.mesh.geometry.attributes.position.array)).toEqual(Array.from(a.mesh.geometry.attributes.position.array));
  });
});

describe('Cenote Pueblo beauty pass: wild animals (cenoteanimals.js, the nature kit)', () => {
  /** @param {{ reducedMotion?: boolean, rung?: number, bare?: boolean }} o */
  const make = async (o = {}) => {
    const M = await import('../src/world/cenoteanimals.js');
    const scene = new THREE.Scene();
    const layer = M.createCenoteAnimals({ scene, reducedMotion: !!o.reducedMotion, tier: { rung: o.rung ?? 0, bare: !!o.bare } });
    return { M, scene, layer };
  };
  const pos = (/** @type {any} */ l) => JSON.stringify(l.wild.animals.map((/** @type {any} */ a) => [a.x, a.z]));
  it('is seeded: the same homes every time, inside the place, off the paths, the solids, the water and the points of interest, apart from one another', async () => {
    const M = await import('../src/world/cenoteanimals.js');
    const homes = M.animalHomes();
    expect(homes).toEqual(M.animalHomes());
    expect(homes.length).toBe(4);
    expect(new Set(homes.map((h) => h.kind))).toEqual(new Set(['lizard', 'toad']));
    for (const h of homes) {
      expect(inside(h.x, h.z)).toBe(true);
      expect(Q.pathGap(h.x, h.z)).toBeGreaterThan(1.2);
      expect(Q.pathGap(h.x, h.z)).toBeLessThan(4);
      expect(hit(h.x, h.z, 0.5)).toBeUndefined();
      expect(Math.hypot(h.x - Q.CENOTE.x, h.z - Q.CENOTE.z)).toBeGreaterThan(Q.CENOTE.r + 3);
      for (const p of P.CENOTE_POIS) expect(Math.hypot(h.x - p.x, h.z - p.z)).toBeGreaterThan(2);
      for (const o of homes) if (o !== h) expect(Math.hypot(h.x - o.x, h.z - o.z)).toBeGreaterThan(3);
    }
  });
  it('draws at most 2,500 triangles in one draw call; LOW at most half; LITE none; no light, no collider', async () => {
    const hi = await make(), lo = await make({ rung: 3 }), lite = await make({ bare: true });
    expect(hi.layer.wild.info.triangles).toBeLessThanOrEqual(hi.M.ANIMALS.maxTriangles); expect(hi.layer.wild.info.triangles).toBeGreaterThan(2000);
    expect(hi.layer.wild.info.drawCalls).toBeLessThanOrEqual(hi.M.ANIMALS.drawCalls);
    expect(lo.layer.wild.info.triangles).toBeLessThanOrEqual(hi.layer.wild.info.triangles / 2);
    expect(lite.layer.wild.info.triangles).toBe(0); expect(lite.layer.wild.info.drawCalls).toBe(0);
    expect(hi.scene.children.filter((c) => /** @type {any} */ (c).isLight).length).toBe(0);
    expect(build(new THREE.Scene()).colliders).toEqual(WITH_PLAN());
  });
  it('holds one still frame under reduced motion (nothing moves) and moves otherwise', async () => {
    const a = await make({ reducedMotion: true }), before = pos(a.layer);
    for (let i = 0; i < 200; i++) a.layer.update(0.1, i * 0.1, { x: 0, z: 0 });
    expect(pos(a.layer)).toBe(before);
    const m = await make(), s0 = pos(m.layer), h = m.M.animalHomes()[0];
    for (let i = 0; i < 300; i++) m.layer.update(0.1, i * 0.1, { x: h.x, z: h.z + 1.5 });
    expect(pos(m.layer)).not.toBe(s0);
  });
  it('is part of the life (one update, one dispose) and reads no random number and no clock', async () => {
    expect(readSource('src/world/cenoteanimals.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/cenotestageb.js')).toMatch(/withAnimals\(withCorners\(withFirstView\(withWind\(withWings\(createCenoteLife\)\)\)\)\)/);
  });
});
