// The Great Wall contract (slice 1, the layout): every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Design: docs/superpowers/specs/2026-12-09-great-wall-design.md section 11, tests 1 (the never-stuck flood), 3 (parapet containment) and 6 (the camera). Pure Node.
import { describe, it, expect, afterEach } from 'vitest';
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

// ---- slice 3: the story (Momo and the Cold Beacons) -----------------------------------------------------------------------------------------
// Design: docs/superpowers/specs/2026-12-09-great-wall-design.md sections 6, 8 and 12 (row 3). Walk-scoped: nothing is saved. Pure Node, on a stand-in host.
const { greatwallOn, setGreatwall } = await import('../src/greatwallflag.js');
const { areaShown } = await import('../src/edition.js');
const { CATALOG } = await import('../src/progression.js');
const { storyRow } = await import('../src/placestory/hook.js');
const { cardsNow, placeStoryCard } = await import('../src/placestory/cards.js');
const { STORY_PLACE_IDS, cleanPlaceStories } = await import('../src/placestory/save.js');
const { defaultState } = await import('../src/progsanitize.js');
const { phrase } = await import('../src/clanphrases.js');
const { GREATWALL_STORY_LINES } = await import('../src/placestory/greatwall/words.js');
const { start: startStory } = await import('../src/placestory/greatwall/index.js');
const SP = await import('../src/placestory/greatwall/spots.js');
const SR = await import('../src/placestory/greatwall/rules.js');
const { greatwallCue } = await import('../src/placestory/greatwall/cue.js');
const { setWall, getWall } = await import('../src/world/greatwalllink.js');
const { createGreatwallLive } = await import('../src/world/greatwalllive.js');
const LP = await import('../src/world/greatwalllifeplan.js');
const { withOffWords, bannedIn } = await import('./helpers/offwords.js');
const { getLedger, resetLedger } = await import('../src/answers/index.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none) and every line it says; the ground is the place's own. */
function fakeHost({ reducedMotion = true } = {}) {
  const sc = new THREE.Scene();
  const cat = new THREE.Object3D();
  /** @type {any[]} */ const writes = [], said = [], trills = [];
  const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
  const host = /** @type {any} */ ({
    place: 'greatwall', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5,
    session: { fx: { burst() {} } },
    walk: { player: { speed: 0 }, audio: { trill: (/** @type {number} */ v, /** @type {number} */ p) => trills.push([v, p]), findChime() {} } },
    ground: { y: (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z) },
    record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
    add: (/** @type {THREE.Object3D} */ o) => { sc.add(o); return o; },
    say: (/** @type {string} */ t) => { said.push(t); },
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  });
  return { host, scene: sc, cat, writes, said, trills, walk: host.walk };
}
/** A pretend wall: how many beacons burn (the life's own handle, greatwalllink.js). */
const pretendWall = (/** @type {boolean[]} */ on) => { setWall({ lit: () => on.filter(Boolean).length, litList: () => [...on] }); return on; };
/** Walks the cat along `points` at `pace` m/s (frames of 0.1 s); stops early when `until()` is true. */
function walkPath(/** @type {any} */ story, /** @type {any} */ rig, /** @type {any[]} */ points, { pace = 2.5, until = () => false, maxSecs = 900 } = {}) {
  let t = 0;
  for (const p of points) {
    for (let guard = 0; guard < 9000 && t < maxSecs; guard++) {
      const dx = p.x - rig.cat.position.x, dz = p.z - rig.cat.position.z, d = Math.hypot(dx, dz);
      const y = p.y ?? ground.y(p.x, p.z);
      if (d <= pace * 0.1) { rig.cat.position.set(p.x, y, p.z); story.update(0.1, t, rig.cat.position); t += 0.1; break; }
      rig.cat.position.set(rig.cat.position.x + (dx / d) * pace * 0.1, y, rig.cat.position.z + (dz / d) * pace * 0.1);
      rig.walk.player.speed = pace; story.update(0.1, t, rig.cat.position); t += 0.1;
      if (until()) return t;
    }
  }
  return t;
}
const idleFor = (/** @type {any} */ story, /** @type {any} */ rig, /** @type {number} */ secs, until = () => false) => { for (let i = 0; i < secs * 10 && !until(); i++) { rig.walk.player.speed = 0; story.update(0.1, i * 0.1, rig.cat.position); } };
const at = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });

describe('The Great Wall: the switch (on for everyone; ?greatwall=0 turns it off)', () => {
  const atLocation = (/** @type {string} */ search) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search })); };
  afterEach(() => { delete (/** @type {any} */ (globalThis)).location; setGreatwall(null); });
  it('on by default in a browser-like address; ?greatwall=0 turns it off; no address bar (node) stays off', () => {
    atLocation(''); expect(greatwallOn()).toBe(true);
    atLocation('?greatwall=1'); expect(greatwallOn()).toBe(true);
    atLocation('?greatwall=0'); expect(greatwallOn()).toBe(false);
    delete (/** @type {any} */ (globalThis)).location; expect(greatwallOn()).toBe(false);
  });
  it('a forced value (setGreatwall) wins over the address bar, both ways', () => {
    atLocation(''); setGreatwall(false); expect(greatwallOn()).toBe(false);
    atLocation('?greatwall=0'); setGreatwall(true); expect(greatwallOn()).toBe(true);
  });
  it('the story row follows the switch', () => {
    setGreatwall(true); expect(storyRow('greatwall')).toBeTruthy();
    setGreatwall(false); expect(storyRow('greatwall')).toBeNull();
  });
});

describe('The Great Wall slice 3: the story (Momo and the Cold Beacons)', () => {
  it('needs no new saved key (the story record and the walk count are already accepted as reserved place id), and the story writes nothing', () => {
    setGreatwall(false);
    expect(storyRow('greatwall')).toBeNull();
    expect(Object.keys(cardsNow())).not.toContain('greatwall');
    setGreatwall(true);
    try {
      expect(storyRow('greatwall')).toBeTruthy();
      expect(Object.keys(cardsNow())).toContain('greatwall');
    } finally { setGreatwall(null); }
    expect(STORY_PLACE_IDS).toContain('greatwall');
    expect(Object.keys(cleanPlaceStories({ greatwall: { step: 2, done: 1 } }))).toEqual(['greatwall']); // (the sanitizer already keeps it: nothing new is needed)
    expect(defaultState().walks).toHaveProperty('greatwall');
    const src = ['index', 'rules', 'scene', 'cue', 'spots'].map((f) => readSource(`src/placestory/greatwall/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory|Math\.random|Date\.now|fetch\(|localStorage/);
    expect(readSource('src/world/greatwalllink.js')).not.toMatch(/import /); // (a pure handle: the story chunk takes none of the life with it)
  });

  it('puts Momo, the magpie\'s five perches and the end of the ridge on ground she can walk to on foot, clear of every collider, and Momo\'s way east is clear', () => {
    const f = flood();
    for (const s of [SP.MOMO_HOME, SP.RIDGE_END, ...SP.MAGPIE_SPOTS]) {
      expect(f.reachesWithin(s.x, s.z, 0.6), `${s.x},${s.z} reachable`).toBe(true);
      for (const c of area.colliders) expect(Math.hypot(s.x - c.x, s.z - c.z), `${s.x},${s.z} vs a collider`).toBeGreaterThan(c.r + 0.3);
    }
    for (let x = SP.MOMO_HOME.x; x <= SP.RIDGE_END.x; x += 0.5) { // (the straight trot along the shoulder)
      expect(standable(x, SP.MOMO_HOME.z), `trot at ${x}`).toBe(true);
      for (const c of area.colliders) expect(Math.hypot(x - c.x, SP.MOMO_HOME.z - c.z), `trot at ${x} vs a collider`).toBeGreaterThan(c.r + 0.2);
    }
    expect(SP.MAGPIE_SPOTS).toHaveLength(5);
    expect(Math.hypot(SP.MOMO_HOME.x - area.spawn.x, SP.MOMO_HOME.z - area.spawn.z)).toBeLessThan(6); // (she is seen from the spawn)
  });

  it('sets the beats in order and never back: meet, light, follow, watch; lighting a beacon first is a hello enough', () => {
    const f = (/** @type {Partial<{ met: boolean, lit: number, magpieThere: boolean, momoThere: boolean }>} */ o) => ({ met: false, lit: 0, magpieThere: false, momoThere: false, ...o });
    expect(SR.beatAfter(SR.BEAT.MEET, f({}))).toBe(SR.BEAT.MEET);
    expect(SR.beatAfter(SR.BEAT.MEET, f({ met: true }))).toBe(SR.BEAT.LIGHT);
    expect(SR.beatAfter(SR.BEAT.MEET, f({ lit: 1 }))).toBe(SR.BEAT.LIGHT);
    expect(SR.beatAfter(SR.BEAT.LIGHT, f({ met: true, lit: 2 }))).toBe(SR.BEAT.LIGHT);
    expect(SR.beatAfter(SR.BEAT.LIGHT, f({ met: true, lit: 3 }))).toBe(SR.BEAT.FOLLOW);
    expect(SR.beatAfter(SR.BEAT.FOLLOW, f({ lit: 3, magpieThere: true }))).toBe(SR.BEAT.FOLLOW); // (Momo is not there yet)
    expect(SR.beatAfter(SR.BEAT.FOLLOW, f({ lit: 3, magpieThere: true, momoThere: true }))).toBe(SR.BEAT.WATCH);
    expect(SR.beatAfter(SR.BEAT.WATCH, f({ lit: 0 }))).toBe(SR.BEAT.WATCH);
    // Momo's trot never overshoots; the magpie waits for a far cat and hops on for a near one, never faster than a hop
    expect(SR.trotStep({ x: 0, z: 0 }, { x: 10, z: 0 }, 1)).toEqual({ x: SR.TROT, z: 0, done: false });
    expect(SR.trotStep({ x: 9.5, z: 0 }, { x: 10, z: 0 }, 1).done).toBe(true);
    let s = { i: 0, hopT: -1, rest: 0 };
    for (let i = 0; i < 100; i++) s = SR.magpieStep(s, { x: 0, z: 0 }, 0.1);
    expect(s).toEqual({ i: 0, hopT: -1, rest: 0 }); // (the cat is far: she waits for ever)
    s = SR.magpieStep(s, at(SP.MAGPIE_SPOTS[0]), 0.1);
    expect(s.hopT).toBe(0);
    for (let i = 0; i < 10; i++) s = SR.magpieStep(s, at(SP.MAGPIE_SPOTS[0]), 0.1);
    expect(s.i).toBe(1);
    expect(SR.magpieThere({ i: 4, hopT: -1 })).toBe(true);
    expect(SR.magpieThere({ i: 4, hopT: 0.3 })).toBe(false);
  });

  it('can be played from the start to the end with the real life: hello, the three beacons in any order, Momo trots east, the magpie leads in five hops, they watch; nothing is saved', () => {
    const rig = fakeHost();
    const wall = createGreatwallLive({ scene: rig.scene, reducedMotion: true }, { ground });
    expect(getWall()).toBeTruthy(); // (the life gives the story how the beacons stand)
    const story = startStory(rig.host);
    expect(story.beat).toBe(SR.BEAT.MEET);
    walkPath(story, rig, [area.spawn, { x: SP.MOMO_HOME.x - 1.5, z: SP.MOMO_HOME.z - 0.5 }], { until: () => story.met });
    idleFor(story, rig, 2); // (a moment by her says hello by itself)
    expect(story.beat).toBe(SR.BEAT.LIGHT);
    // light the beacons the way a child does: stand at one, the life offers it, E presses it (the last one first)
    for (const i of [2, 0, 1]) {
      const b = LP.beaconAt(i);
      rig.cat.position.set(b.x, b.y, b.z);
      expect(wall.promptAt(rig.cat.position)).toBe(phrase('greatwall.beacon'));
      wall.interact();
      wall.update(0.1, 0, rig.cat.position, null, undefined);
      story.update(0.1, 0, rig.cat.position);
      expect(getWall().lit()).toBe(i === 2 ? 1 : i === 0 ? 2 : 3);
    }
    expect(story.beat).toBe(SR.BEAT.FOLLOW);
    expect(story.scene.momo.at).toEqual(at(SP.RIDGE_END)); // (reduced motion: she is at the end of the ridge at once)
    expect(story.scene.bird.group.visible).toBe(true);
    // the cat follows the magpie: it waits at each perch until she is near
    walkPath(story, rig, [{ x: SP.MAGPIE_SPOTS[0].x - 3, z: 18 }, ...SP.MAGPIE_SPOTS.map(at), { x: SP.WATCH_AT.x, z: SP.WATCH_AT.z }], { until: () => story.beat === SR.BEAT.WATCH });
    expect(story.perch).toBe(4);
    idleFor(story, rig, 2);
    expect(story.beat).toBe(SR.BEAT.WATCH);
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual([phrase('greatwall.story.hello'), phrase('greatwall.story.meet'), phrase('greatwall.story.follow'), phrase('greatwall.story.hop'), phrase('greatwall.story.watch')]);
    story.dispose();
    expect(rig.scene.children.find((o) => o.name === 'greatwall-story')).toBeUndefined();
    wall.dispose();
    expect(getWall()).toBeNull(); // (the life clears the handle when the walk ends)
  });

  it('says hello by itself when she stands by Momo for a moment, and a child who lights all three first is never stuck', () => {
    const rig = fakeHost();
    const on = pretendWall([false, false, false]);
    const story = startStory(rig.host);
    rig.cat.position.set(SP.MOMO_HOME.x + 2, ground.y(SP.MOMO_HOME.x + 2, SP.MOMO_HOME.z), SP.MOMO_HOME.z);
    idleFor(story, rig, 0.5);
    expect(story.beat).toBe(SR.BEAT.MEET);
    idleFor(story, rig, 2);
    expect(story.beat).toBe(SR.BEAT.LIGHT);
    const rig2 = fakeHost();
    const story2 = startStory(rig2.host);
    on[0] = on[1] = on[2] = true;
    rig2.cat.position.set(0, 9, 0);
    idleFor(story2, rig2, 0.3);
    expect(story2.beat).toBe(SR.BEAT.FOLLOW); // (met and lit in one go)
    story.dispose(); story2.dispose(); setWall(null);
  });

  it('with full motion Momo trots east along the shoulder at a walking pace and sits only when she is there; the magpie arcs through the air', () => {
    const rig = fakeHost({ reducedMotion: false });
    pretendWall([true, true, true]);
    const story = startStory(rig.host);
    rig.cat.position.set(0, 9, 0);
    idleFor(story, rig, 0.3);
    expect(story.beat).toBe(SR.BEAT.FOLLOW);
    const x0 = story.scene.momo.at.x;
    idleFor(story, rig, 5);
    expect(story.scene.momo.at.x - x0).toBeGreaterThan(SR.TROT * 4);
    expect(story.scene.momo.at.x - x0).toBeLessThan(SR.TROT * 5.2);
    expect(story.scene.momo.pose).toBe('follow');
    idleFor(story, rig, 40, () => story.scene.momo.at.x >= SP.RIDGE_END.x);
    expect(story.scene.momo.at).toEqual(at(SP.RIDGE_END));
    expect(story.scene.momo.pose).toBe('requestPet');
    // the magpie hops when the cat is near, and in the air is above the ground
    rig.cat.position.set(SP.MAGPIE_SPOTS[0].x, ground.y(SP.MAGPIE_SPOTS[0].x, 17), SP.MAGPIE_SPOTS[0].z);
    let high = 0;
    for (let i = 0; i < 12; i++) { story.update(0.1, 0, rig.cat.position); high = Math.max(high, story.scene.bird.group.position.y - ground.y(story.scene.bird.group.position.x, story.scene.bird.group.position.z)); }
    expect(high).toBeGreaterThan(0.2);
    story.dispose(); setWall(null);
  });

  it('answers every press: E says hello to Momo (and says what to press), a meow gets a purr and a ring (a chatter at the magpie), and a nudge comes after a long wait', () => {
    resetLedger();
    const rig = fakeHost();
    const on = pretendWall([false, false, false]);
    const story = startStory(rig.host);
    rig.cat.position.set(0, 9, 0);
    expect(story.prompt(rig.cat.position)).toBeNull(); // (far from everything: nothing to press)
    story.meow(rig.cat.position);
    expect(rig.trills.length).toBeGreaterThan(0);
    expect(getLedger().lastKind).toBe('look');
    const before = rig.said.length;
    idleFor(story, rig, SR.NUDGE_S + 1);
    expect(rig.said.slice(before)).toContain(phrase('greatwall.nudge.meet'));
    rig.cat.position.set(SP.MOMO_HOME.x + 1.5, ground.y(SP.MOMO_HOME.x + 1.5, SP.MOMO_HOME.z), SP.MOMO_HOME.z);
    const text = story.prompt(rig.cat.position);
    expect(text).toBe(phrase('greatwall.prompt.hello'));
    expect(text?.startsWith('E')).toBe(true);
    let n = getLedger().count;
    story.interact();
    expect(getLedger().count).toBe(n + 1);
    expect(getLedger().lastKind).toBe('accept');
    story.update(0.1, 0, rig.cat.position);
    expect(story.beat).toBe(SR.BEAT.LIGHT);
    expect(story.prompt(rig.cat.position)).toBe(phrase('greatwall.prompt.pat'));
    n = getLedger().count;
    story.interact();
    expect(getLedger().lastLine).toBe(phrase('greatwall.story.pat'));
    expect(getLedger().count).toBe(n + 1);
    const b = rig.said.length;
    idleFor(story, rig, SR.NUDGE_S + 1);
    expect(rig.said.slice(b)).toContain(phrase('greatwall.nudge.light'));
    // the lead: the cat comes near the first perch, the magpie hops on by herself, and a meow gets a chatter and a ring at the next perch
    on[0] = on[1] = on[2] = true;
    rig.cat.position.set(SP.MAGPIE_SPOTS[0].x + 1, ground.y(SP.MAGPIE_SPOTS[0].x + 1, 17), 17);
    story.update(0.1, 0, rig.cat.position);
    expect(story.beat).toBe(SR.BEAT.FOLLOW);
    story.meow(rig.cat.position);
    expect(getLedger().lastKind).toBe('look');
    expect(getLedger().lastLine).toBe(phrase('greatwall.story.chatter'));
    for (let i = 0; i < 12; i++) story.update(0.1, 0, rig.cat.position);
    expect(story.perch).toBeGreaterThanOrEqual(1);
    story.dispose(); setWall(null);
  });

  it('names who is at each pin: Momo the cat, the next beacon, the magpie (play-test 2026-12-22: the pins looked alike)', () => {
    expect(greatwallCue({ beat: SR.BEAT.MEET }).cueText).toMatch(/^Walk to Momo, the cat by the Gate/);
    expect(greatwallCue({ beat: SR.BEAT.LIGHT }).cueText).toMatch(/^Walk to the next cold beacon, climb the stair/);
    expect(greatwallCue({ beat: SR.BEAT.FOLLOW }).cueText).toMatch(/^Follow the magpie, hop by hop/);
  });
  it('points the cue marks at Momo, then each beacon not yet lit (its own height), then the magpie, then the end of the ridge, and at nothing once they watch', () => {
    expect(greatwallCue({ beat: SR.BEAT.MEET }).goal).toEqual(at(SP.MOMO_HOME));
    const first = greatwallCue({ beat: SR.BEAT.LIGHT, lit: [false, false, false] });
    expect(first.goal).toMatchObject({ x: LP.beaconAt(0).x, z: LP.beaconAt(0).z, level: LP.beaconAt(0).y });
    expect(greatwallCue({ beat: SR.BEAT.LIGHT, lit: [true, false, true] }).goal.x).toBe(LP.beaconAt(1).x);
    expect(greatwallCue({ beat: SR.BEAT.LIGHT, lit: [true, true, true] })).toBeNull();
    expect(greatwallCue({ beat: SR.BEAT.FOLLOW, perch: 0 }).goal).toEqual(at(SP.MAGPIE_SPOTS[0]));
    expect(greatwallCue({ beat: SR.BEAT.FOLLOW, perch: 4 }).goal).toEqual(at(SP.RIDGE_END));
    expect(greatwallCue({ beat: SR.BEAT.WATCH })).toBeNull();
  });

  it('says its lines in plain words that are the same in both word sets, with nothing from the series, in the card too; no real name, writing or fact about the real wall', () => {
    const ids = Object.keys(GREATWALL_STORY_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    setGreatwall(true);
    let card;
    try { card = placeStoryCard('greatwall', { placeStories: {} }, true); } finally { setGreatwall(null); }
    expect(card.title).toBe('Momo and the Cold Beacons');
    expect(card.lines.length).toBeGreaterThanOrEqual(1); expect(card.lines.length).toBeLessThanOrEqual(4);
    for (const text of [...family, card.title, ...card.lines]) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(GREATWALL_STORY_LINES)) expect(text, id).toMatch(/^[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger|clan|warrior|enemy|soldier|alarm|invade|attack|war\b/);
    // the one name (Momo, settled with a native speaker, Latin spelling only); no other name, no real writing and no claim about the real wall (the postcard waits for a reliable source)
    const all = [...family, card.title, ...card.lines].join(' ');
    expect(all).not.toMatch(/[　-鿿＀-￯]/); // (no Chinese writing anywhere)
    expect(all).not.toMatch(/\b(china|chinese|dynasty|emperor|qin|han|ming|space|centuries|kilometres?|miles?|years? old)\b/i);
    expect(all).toMatch(/\bMomo\b/);
    expect(readSource('src/placestory/greatwall/words.js')).toMatch(/FLAGGED/);
  });
});

// ---- beauty pass: the ground (src/world/greatwallground.js) -----------------------------------------------------------------------------------------------------------------
describe('The Great Wall: the ground pass (stones, tussocks, drifts, paving)', async () => {
  const G = await import('../src/world/greatwallground.js');
  const triangles = (/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null} */ tier) => G.drawGround(G.planFor(tier), P.terrainY).triangles;
  const pos = (/** @type {THREE.BufferGeometry} */ g) => Array.from(g.attributes.position.array);
  it('is the same every time: the plan, the drawing and the hillside colour', () => {
    expect(JSON.parse(JSON.stringify(G.GROUND_PLAN))).toEqual(JSON.parse(JSON.stringify(G.planFor(null))));
    expect(pos(G.drawGround(G.planFor(null), P.terrainY).geometry())).toEqual(pos(G.drawGround(G.planFor(null), P.terrainY).geometry()));
    const a = new THREE.Color(), b = new THREE.Color();
    G.shoulderTint(a, 7.5, 12.5); G.shoulderTint(b, 7.5, 12.5);
    expect(a.getHex()).toBe(b.getHex());
    const tints = new Set(Array.from({ length: 40 }, (_, i) => G.shoulderTint(new THREE.Color(), -50 + i * 2.5, 12 + (i % 5)).getHex()));
    expect(tints.size, 'the hillside is not one flat colour').toBeGreaterThan(20);
  });
  it('stays inside the shoulder, the deck and the court, and off every collider, tower, stair and hare spot', () => {
    const cols = P.greatwallColliders(), hares = LP.HARE_SPOTS.flat();
    const solid = [...G.GROUND_PLAN.stones, ...G.GROUND_PLAN.cushions, ...G.GROUND_PLAN.tufts];
    for (const it of [...solid, ...G.GROUND_PLAN.flags]) {
      expect(it.x).toBeGreaterThan(-52.5); expect(it.x).toBeLessThan(52.5); expect(it.z).toBeGreaterThan(0.6); expect(it.z).toBeLessThan(23.4);
      for (const c of cols) expect(Math.hypot(it.x - c.x, it.z - c.z), `a ground item clear of a collider at ${c.x},${c.z}`).toBeGreaterThan(c.r);
      for (const cx of P.TOWER_XS) expect(Math.abs(it.x - cx) > 3.9 || it.z > 16.7, 'clear of a tower and its stair').toBe(true);
    }
    for (const it of solid) for (const h of hares) expect(Math.hypot(it.x - h.x, it.z - h.z)).toBeGreaterThan(1.3);
    for (const it of solid) expect(Math.abs(it.z - G.pathZ(it.x)), 'nothing solid in the middle of the path').toBeGreaterThan(G.PATH_HALF - 0.75);
    for (const it of [...G.GROUND_PLAN.drifts, ...G.GROUND_PLAN.pebbles.filter((p) => p.z < 0), ...G.GROUND_PLAN.deckTufts]) expect(Math.abs(it.z - P.DECK.z), 'on the deck, inside its parapets').toBeLessThan(2);
    for (const t of G.GROUND_PLAN.tiles) { expect(t.x - t.w / 2).toBeGreaterThanOrEqual(P.COURT.minX); expect(t.x + t.w / 2).toBeLessThanOrEqual(P.COURT.maxX); expect(t.z + t.d / 2).toBeLessThanOrEqual(P.COURT.maxZ); expect(Math.hypot(t.x - P.COURT.pond.x, t.z - P.COURT.pond.z)).toBeGreaterThan(P.COURT.pond.r); }
  });
  it('counts and triangles are capped; every stone is under 0.3 m and every tuft is thin blades', () => {
    const total = Object.values(G.GROUND_PLAN).reduce((/** @type {number} */ a, /** @type {any[]} */ v) => a + v.length, 0);
    expect(total).toBeLessThanOrEqual(G.GROUND_CAPS.items * 2);
    expect(G.GROUND_PLAN.tufts.length).toBeGreaterThan(12); // (round two: the cap pays for the court and a few tussocks only)
    expect(G.GROUND_PLAN.stones.length).toBe(0); // (round two: stones are painted into the floor by the kit, none lie loose)
    expect(G.GROUND_PLAN.tiles.length).toBeGreaterThan(40);
    expect(triangles(null)).toBeLessThanOrEqual(G.GROUND_CAPS.triangles);
    const g = G.drawGround(G.planFor(null), () => 0).geometry(), p = g.attributes.position;
    let top = 0;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) top = Math.max(top, p.getY(i) - P.shoulderY(p.getX(i)));
    expect(top, "no piece over the cat's knee").toBeLessThan(0.7);
    for (const s of G.GROUND_PLAN.stones) expect(s.r * s.ry * 1.2, 'a stone stands under 0.3 m').toBeLessThanOrEqual(0.28);
  });
  it('LOW draws about half, the bare rung draws nothing, one draw only, no light, built into the scene by the life', () => {
    const full = triangles(null), low = triangles({ name: 'low', rung: 3 });
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(low).toBeGreaterThan(full * 0.25);
    expect(triangles({ bare: true })).toBe(0);
    const lights = (/** @type {THREE.Scene} */ sc) => { let n = 0; sc.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
    const make = (/** @type {any} */ tier) => { const sc = new THREE.Scene(), live = createGreatwallLive({ scene: sc, reducedMotion: true, tier }, { ground }), found = /** @type {THREE.Mesh[]} */ ([]); sc.traverse((o) => { if (o.name === 'greatwall:groundtex') found.push(/** @type {THREE.Mesh} */ (o)); }); return { sc, live, found }; };
    const a = make(null), b = make({ bare: true });
    expect(a.found.length).toBe(1);
    expect(b.found.length).toBe(0);
    expect(a.found[0].geometry.attributes.position.count / 3).toBeLessThanOrEqual(G.GROUND_CAPS.triangles);
    expect(lights(a.sc)).toBe(lights(b.sc));
    a.live.dispose(); b.live.dispose();
    expect(a.found[0].parent).toBeNull();
  });
  it('is one still picture: no clock, no random number, so reduced motion changes nothing', () => {
    expect(readSource('src/world/greatwallground.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|requestAnimationFrame/);
  });
});

const K = await import('../src/world/greatwallgroundkit.js');
const G = await import('../src/world/greatwallground.js');

describe('The Great Wall: the hillside floor from the nature kit, round two (greatwallgroundkit.js)', () => {
  it('keeps no cat-sized stone on or against the path, and no stepper stones', () => {
    expect(G.GROUND_PLAN.flags.length).toBe(0);
    for (const s of G.GROUND_PLAN.stones.filter((t) => t.z > 5)) {
      expect(s.r, 'small').toBeLessThanOrEqual(0.26);
      expect(Math.abs(s.z - G.pathZ(s.x)) - s.r, 'clear of the path').toBeGreaterThan(G.PATH_HALF);
    }
  });
  it('paints the whole hill with the kit: same triangles, no new draw, the hill keeps its colours, still, and LITE keeps only colour', () => {
    const sc = new THREE.Scene(), hill = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ vertexColors: true }));
    hill.name = 'greatwall:hill';
    sc.add(hill);
    const before = hill.geometry.attributes.position.count, old = hill.material;
    const a = K.paintWallGround(sc, null), n = sc.children.length;
    expect(a).not.toBeNull();
    expect(a?.stats.draws).toBe(0);
    expect(a?.stats.triangles).toBe(0);
    expect(hill.geometry.attributes.position.count).toBe(before);
    expect(/** @type {any} */ (hill.material).vertexColors, 'the hill keeps its own colour patches').toBe(true);
    expect(sc.children.length).toBe(n);
    a?.setTier({ bare: true });
    expect(/** @type {any} */ (a?.material).ngUniforms.ngAmt.value.z, 'LITE: no grain').toBe(0);
    a?.dispose();
    expect(hill.material).toBe(old);
    expect(K.paintWallGround(new THREE.Scene(), null)).toBeNull();
  });
  it('is seeded only: no clock, no random number', () => {
    expect(readSource('src/world/greatwallgroundkit.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|requestAnimationFrame/);
  });
});

const M = await import('../src/world/greatwallstone.js');

describe('The Great Wall: rock and bark (beauty pass, greatwallstone.js)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const meshesNamed = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };

  it('lays the same stone every time (a plan of plain numbers, no random draw, no clock) and the same geometry', () => {
    const a = M.stonePlan('high'), b = M.stonePlan('high');
    expect(a.polys.length).toBeGreaterThan(900);
    expect(b).toEqual(a);
    expect(Array.from(M.stoneGeometry(a).attributes.position.array)).toEqual(Array.from(M.stoneGeometry(b).attributes.position.array));
    expect(M.boulderPlan()).toEqual(M.boulderPlan());
    const src = readSource('src/world/greatwallstone.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|clock/i);
  });

  it('stays inside the place, flat on the faces it dresses (a hair proud, never a new shape to bump into), and the boulders stand off the walk', () => {
    const plan = M.stonePlan('high'), B = P.GREATWALL_BOUNDS;
    for (const q of plan.polys) for (const [x, y, z] of q.pts) {
      expect(x).toBeGreaterThanOrEqual(B.minX - 4); expect(x).toBeLessThanOrEqual(B.maxX + 4);
      expect(z).toBeGreaterThanOrEqual(-6.6); expect(z).toBeLessThanOrEqual(B.maxZ);
      expect(y).toBeGreaterThan(-4);
      if (q.kind === 'deck') expect(y - P.deckY(x), 'paving lies on the slab').toBeLessThan(0.03);
      if (q.kind === 'wall') expect(Math.abs(z + 1.3), 'wall courses lie on the face').toBeLessThan(0.03);
    }
    for (const r of plan.boulders) {
      expect(r.z + r.r * 1.1, 'north of the shoulder\'s edge (z 0)').toBeLessThanOrEqual(0.05);
      expect(ground.y(r.x, r.z), 'over the pit, not the walk').toBeLessThanOrEqual(P.PIT + 0.5);
      for (const j of [P.GATE.x, ...P.TOWER_XS]) expect(Math.abs(r.x - j), 'clear of a stair').toBeGreaterThan(3.4);
      for (const c of area.colliders) if (c.z > 0) expect(Math.hypot(r.x - c.x, r.z - c.z), 'clear of every collider on the walk').toBeGreaterThan(r.r);
    }
    for (const q of plan.polys.filter((p) => p.kind === 'bark')) for (const [x, , z] of q.pts) {
      expect(area.colliders.some((c) => Math.hypot(x - c.x, z - c.z) <= c.r), 'bark lies inside its pine\'s own collider').toBe(true);
    }
  });

  it('keeps counts capped (under 2,500 triangles, one mesh, one draw), LOW at most half, LITE none', () => {
    const high = M.stoneGeometry(M.stonePlan('high')), low = M.stoneGeometry(M.stonePlan('low'));
    expect(tris(high)).toBeLessThanOrEqual(2500);
    expect(tris(low)).toBeGreaterThan(0);
    expect(tris(low)).toBeLessThanOrEqual(tris(high) / 2);
    expect(M.stonePlan('lite').polys).toEqual([]);
    expect(M.stonePlan('lite').boulders).toEqual([]);
    expect(M.stoneLevel(null)).toBe('high');
    expect(M.stoneLevel({ name: 'low' })).toBe('low');
    expect(M.stoneLevel({ shadows: false })).toBe('low');
    expect(M.stoneLevel({ rung: 3 })).toBe('low');
    expect(M.stoneLevel({ bare: true })).toBe('lite');
    expect(M.stoneLevel({ rung: 7 })).toBe('lite');
  });

  it('is laid by the life stage as one non-casting mesh with no light, nothing moving (reduced motion shows the same frame), and goes when the walk does; LITE lays none', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    const lights = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
    for (const reducedMotion of [false, true]) {
      const scene = new THREE.Scene(), a = build(scene);
      const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion, tier: null, audio: null }));
      const mesh = /** @type {THREE.Mesh} */ (meshesNamed(scene, 'greatwall:rockbark')[0]);
      expect(mesh).toBeTruthy();
      expect(mesh.castShadow).toBe(false);
      expect(meshesNamed(scene, 'greatwall:rockbark')).toHaveLength(1);
      const snap = Array.from(mesh.geometry.attributes.position.array.slice(0, 600));
      life.update(1 / 30, 3, { x: -48, z: 15 }, null, undefined);
      life.update(1 / 30, 9, { x: -48, z: 15 }, null, undefined);
      expect(Array.from(mesh.geometry.attributes.position.array.slice(0, 600))).toEqual(snap);
      expect(mesh.matrixAutoUpdate && mesh.position.length()).toBe(0);
      expect(meshesNamed(scene, 'greatwall:rockbark')[0].children.length, 'no light hangs on the layer').toBe(0);
      life.dispose();
      expect(meshesNamed(scene, 'greatwall:rockbark')).toHaveLength(0);
    }
    const scene = new THREE.Scene(), a = build(scene);
    a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion: false, tier: { bare: true }, audio: null })).dispose();
    expect(meshesNamed(scene, 'greatwall:rockbark')).toHaveLength(0);
  });
});

const F = await import('../src/world/greatwallfar.js');
const LT = await import('../src/world/greatwalllight.js');
const RG = await import('../src/world/greatwallrange.js');

describe('The Great Wall: the far view and the air (beauty pass, greatwallfar.js)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const meshesNamed = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };

  it('lays the same far view every time (plain numbers, no random draw, no clock) and the same geometry', () => {
    const a = F.farPlan('high'), b = F.farPlan('high');
    expect(b).toEqual(a);
    expect(Array.from(F.ridgeGeometry(a).attributes.position.array)).toEqual(Array.from(F.ridgeGeometry(b).attributes.position.array));
    expect(Array.from(F.cloudGeometry(a).attributes.color.array)).toEqual(Array.from(F.cloudGeometry(b).attributes.color.array));
    expect(readSource('src/world/greatwallfar.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|new THREE\.Clock/);
  });

  it('keeps the ridges far off the walk and its colliders, and the cloud shadows over the shoulder and the deck only', () => {
    const B = P.GREATWALL_BOUNDS;
    for (const r of F.RIDGES) expect(r.z < B.minZ - 40 || r.z > B.maxZ + 40, 'ridge well outside the play area').toBe(true);
    for (const c of area.colliders) for (const r of F.RIDGES) expect(Math.abs(c.z - r.z)).toBeGreaterThan(30);
    for (const [, z, hu, hz, deck] of F.farPlan('high').blobs) {
      if (deck) expect(Math.abs(z - P.DECK.z) + hz, 'on the deck').toBeLessThanOrEqual(P.DECK.w / 2 + 0.9);
      else { expect(z - hz * 1.15).toBeGreaterThanOrEqual(-1); expect(z + hz * 1.15).toBeLessThanOrEqual(P.SHOULDER.z1 + 0.5); }
      expect(hu).toBeLessThanOrEqual(16);
    }
    const g = F.ridgeGeometry(F.farPlan('high')).attributes.position;
    for (let i = 0; i < g.count; i++) expect(Number.isFinite(g.getY(i))).toBe(true);
  });

  it('keeps counts capped (under 2,500 triangles, two meshes, two draws), LOW at most half, LITE none', () => {
    const count = (/** @type {string} */ lv) => { const p = F.farPlan(lv); return tris(F.ridgeGeometry(p)) + tris(F.cloudGeometry(p)); };
    expect(count('high')).toBeLessThanOrEqual(2500);
    expect(count('low')).toBeGreaterThan(0);
    expect(count('low')).toBeLessThanOrEqual(count('high') / 2);
    expect(F.farPlan('lite').ridges).toEqual([]);
    expect(F.farPlan('lite').blobs).toEqual([]);
    for (const lv of ['high', 'low']) for (const x of F.farPlan(lv).ridges.flatMap((r) => r.xs)) expect(Math.abs(x)).toBeLessThanOrEqual(360);
  });

  it('is laid by the life stage as two non-casting meshes with no light, drifts on the walk\'s own dt, holds one still frame in reduced motion, and goes with the walk; LITE lays none', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    const lights = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
    for (const reducedMotion of [false, true]) {
      const scene = new THREE.Scene(), a = build(scene);
      const lightsBefore = lights(scene);
      const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion, tier: null, audio: null }));
      const far = meshesNamed(scene, 'greatwall:farview'), shade = meshesNamed(scene, 'greatwall:cloudshade');
      expect(far).toHaveLength(1);
      expect(shade).toHaveLength(1);
      for (const m of [far[0], shade[0]]) { expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false); expect(m.children.length).toBe(0); }
      expect(lights(scene), 'no new light').toBe(lightsBefore);
      const x0 = shade[0].position.x;
      for (let i = 0; i < 90; i++) life.update(1 / 30, i / 30, { x: -48, z: 15 }, null, undefined);
      if (reducedMotion) expect(shade[0].position.x, 'the still frame').toBe(x0);
      else expect(shade[0].position.x, 'the shadows drift east').toBeGreaterThan(x0);
      expect(far[0].position.length(), 'the ridges stand still').toBe(0);
      life.dispose();
      expect(meshesNamed(scene, 'greatwall:farview')).toHaveLength(0);
      expect(meshesNamed(scene, 'greatwall:cloudshade')).toHaveLength(0);
    }
    const scene = new THREE.Scene(), a = build(scene);
    a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion: false, tier: { bare: true }, audio: null })).dispose();
    expect(meshesNamed(scene, 'greatwall:farview')).toHaveLength(0);
    expect(F.cloudSlide(null)).toBe(F.CLOUD.still);
    expect(F.cloudSlide(1e6)).toBeLessThan(F.CLOUD.period);
  });

  it('the range (greatwallrange.js): the same every time, no random draw or clock; LOW lighter than HIGH, LITE none', () => {
    expect(RG.rangePlan('high')).toEqual(RG.rangePlan('high'));
    expect(readSource('src/world/greatwallrange.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|new THREE\.Clock/);
    expect(RG.rangePlan('lite')).toBeNull();
    const hi = /** @type {NonNullable<ReturnType<typeof RG.rangePlan>>} */ (RG.rangePlan('high')), lo = /** @type {NonNullable<ReturnType<typeof RG.rangePlan>>} */ (RG.rangePlan('low'));
    expect(tris(RG.rangeGeometry(lo))).toBeLessThanOrEqual(tris(RG.rangeGeometry(hi)) / 2);
    expect(lo.woods.length).toBeLessThan(hi.woods.length);
    expect(lo.woods.length).toBeGreaterThan(0);
  });

  it('the range stands beyond the play area: woods, rocks and the far wall all outside the bounds, and the wall a joined line over the hills', () => {
    const B = P.GREATWALL_BOUNDS, out = (/** @type {number} */ x, /** @type {number} */ z) => x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ;
    for (const lv of ['high', 'low']) {
      const p = /** @type {NonNullable<ReturnType<typeof RG.rangePlan>>} */ (RG.rangePlan(lv)), G = RG.GRIDS[/** @type {'high' | 'low'} */ (lv)];
      for (const [x, y, z] of [...p.woods, ...p.rocks]) { expect(out(x, z), `woods/rock at ${x},${z}`).toBe(true); expect(Number.isFinite(y)).toBe(true); }
      for (const line of p.lines) {
        expect(line.length).toBeGreaterThan(1);
        for (const [x, y, z] of line) { expect(out(x, z), `wall at ${x},${z}`).toBe(true); expect(Number.isFinite(y)).toBe(true); }
        for (let i = 1; i < line.length; i++) expect(Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]), 'no gap in the far wall').toBeLessThanOrEqual(G.piece + 0.01);
      }
      const ys = p.lines.flat().map((q) => q[1]);
      expect(Math.max(...ys) - Math.min(...ys), 'the wall climbs and falls with the hills').toBeGreaterThan(30);
    }
  });

  it('the relay towers stand on the relay ridge, one at each far tower, just behind their beacon glows', () => {
    const p = /** @type {NonNullable<ReturnType<typeof RG.rangePlan>>} */ (RG.rangePlan('high')), relay = p.towers.filter((t) => t[4] === 1);
    expect(relay.map((t) => t[0])).toEqual([...P.FAR_TOWERS]);
    for (const g of LP.FAR_GLOW) { expect(RG.RELAY.towerZ).toBeLessThan(g.z); expect(RG.RELAY.z).toBeLessThan(g.z); }
  });

  it('while the range is laid the flat skyline hides, and it comes back when the walk goes; the range casts nothing', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    const scene = new THREE.Scene(), a = build(scene);
    const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion: false, tier: null, audio: null }));
    const sky = /** @type {THREE.Object3D} */ (scene.getObjectByName('greatwall:skyline'));
    expect(sky, 'the build lays the flat skyline').toBeTruthy();
    expect(sky.visible, 'hidden under the range').toBe(false);
    for (const n of ['farview', 'farwall', 'fartowers', 'farwoods', 'farrocks', 'farmist']) {
      const ms = meshesNamed(scene, `greatwall:${n}`);
      expect(ms, n).toHaveLength(1);
      expect(/** @type {THREE.Mesh} */ (ms[0]).castShadow).toBe(false);
    }
    life.dispose();
    expect(sky.visible, 'back when the walk goes').toBe(true);
    expect(meshesNamed(scene, 'greatwall:farwoods')).toHaveLength(0);
  });
});

const W = await import('../src/world/greatwallwings.js');

describe('The Great Wall: birds and insects (beauty pass, greatwallwings.js, from the nature kit)', () => {
  const meshesNamed = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
  const grab = (/** @type {object} */ tier, /** @type {boolean} */ reducedMotion = false) => { const scene = new THREE.Scene(); return { scene, w: W.addWings(scene, /** @type {any} */ (tier), reducedMotion) }; };
  const positions = (/** @type {ReturnType<typeof W.addWings>} */ w) => [...w.birds.birds, ...w.bugs.insects].map((b) => [Math.round(b.x * 1e4), Math.round(b.z * 1e4)].join(':')).join(',');
  const run = (/** @type {ReturnType<typeof W.addWings>} */ w, /** @type {number} */ secs, /** @type {{ x: number, z: number } | null} */ cat, /** @type {(() => void) | null} */ each = null) => { for (let t = 0; t < secs * 10; t++) { w.update(0.1, cat); each?.(); } };

  it('gives the same birds and insects every time, and keeps to its budget: two draw calls and at most 2,500 triangles', () => {
    const a = grab(null), b = grab(null);
    run(a.w, 40, { x: -20, z: 14 }); run(b.w, 40, { x: -20, z: 14 });
    expect(positions(a.w)).toBe(positions(b.w));
    expect(a.w.info.drawCalls).toBe(2);
    expect(a.w.info.triangles).toBeGreaterThan(1500);
    expect(a.w.info.triangles).toBeLessThanOrEqual(2500);
    expect(a.scene.children.map((c) => c.name).sort()).toEqual(['greatwall:insects', 'greatwall:magpies']);
    a.w.dispose(); b.w.dispose();
  });
  it('the magpies stand inside their patch of the shoulder, off every collider, stair and pond, and stay there however long the walk runs', () => {
    expect(W.MAGPIE_SPOTS).toEqual(W.MAGPIE_SPOTS.map((s) => ({ ...s })));
    const cols = P.greatwallColliders();
    for (const s of W.MAGPIE_SPOTS) {
      expect(W.free(s.x, s.z), `home ${s.x}, ${s.z}`).toBe(true);
      expect(standable(s.x, s.z)).toBe(true);
      expect(Math.abs(ground.y(s.x, s.z) - P.shoulderY(s.x))).toBeLessThan(1e-6);
    }
    const { scene, w } = grab(null);
    const seen = /** @type {{ x: number, z: number }[]} */ ([]);
    run(w, 120, { x: -44, z: 10 }, () => { for (const b of w.birds.birds) seen.push({ x: b.x, z: b.z }); });
    run(w, 60, null, () => { for (const b of w.birds.birds) seen.push({ x: b.x, z: b.z }); });
    const far = seen.filter((p) => p.x < W.PATCH.minX - 3 || p.x > W.PATCH.maxX + 3 || p.z < W.PATCH.minZ - 3 || p.z > W.PATCH.maxZ + 3);
    expect(far, 'a bird left its patch').toEqual([]);
    for (const p of seen) for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z), `a bird in a collider at ${c.x}, ${c.z}`).toBeGreaterThan(c.r * 0.8);
    expect(scene.children).toHaveLength(2);
    w.dispose();
  });
  it('the flowers it visits are on the plum crown and over the pond, inside the court', () => {
    const { crown, pond } = W.flowerSites(), C = P.COURT;
    for (const [x, , z] of [...crown, ...pond]) { expect(x).toBeGreaterThan(C.minX); expect(x).toBeLessThan(C.maxX); expect(z).toBeGreaterThan(C.minZ); expect(z).toBeLessThan(C.maxZ); }
    for (const [x, y, z] of crown) { expect(Math.hypot(x - C.plum.x, z - C.plum.z)).toBeLessThan(2.3); expect(y).toBeGreaterThan(P.shoulderY(x) + 2); }
    const { w } = grab(null);
    run(w, 90, { x: 18, z: 12 });
    for (const b of w.bugs.insects) { expect(b.x).toBeGreaterThan(C.minX - 3); expect(b.x).toBeLessThan(C.maxX + 3); expect(b.z).toBeGreaterThan(C.minZ - 3); expect(b.z).toBeLessThan(C.maxZ + 3); }
    w.dispose();
  });
  it('LOW draws half of them, LITE none, and the same stage tiers as the stone', () => {
    const hi = grab(null), low = grab({ rung: 3 }), lite = grab({ bare: true });
    expect(hi.w.birds.info.count + hi.w.bugs.info.count).toBe(5);
    expect(low.w.birds.info.count + low.w.bugs.info.count).toBeLessThanOrEqual(3);
    expect(low.w.info.triangles).toBeLessThanOrEqual(hi.w.info.triangles / 2 + 400);
    expect(lite.w.info.triangles).toBe(0);
    expect(lite.w.info.drawCalls).toBe(0);
    for (const g of [hi, low, lite]) g.w.dispose();
  });
  it('reduced motion holds one steady frame, nothing casts, and the life stage lays it and takes it away', async () => {
    const a = grab(null, true), before = positions(a.w);
    run(a.w, 30, { x: -44, z: 10 });
    expect(positions(a.w)).toBe(before);
    for (const o of a.scene.children) o.traverse((n) => { expect(/** @type {THREE.Mesh} */ (n).castShadow).toBeFalsy(); });
    a.w.dispose();
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    const scene = new THREE.Scene(), ar = build(scene);
    const life = ar.life(/** @type {any} */ ({ scene, ground: ar.ground, reducedMotion: false, tier: null, audio: null }));
    expect(meshesNamed(scene, 'greatwall:magpies:mesh')).toHaveLength(1);
    expect(meshesNamed(scene, 'greatwall:insects:mesh')).toHaveLength(1);
    life.update(1 / 30, 1, { x: -48, z: 15 }, null, undefined);
    life.dispose();
    expect(meshesNamed(scene, 'greatwall:magpies:mesh')).toHaveLength(0);
  });
  it('is in the kit\'s way: lazy, no random number, no clock', () => {
    const src = readSource('src/world/greatwallwings.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/greatwallstagelife.js')).toMatch(/greatwallwings/);
    expect(readSource('src/world/greatwall.js')).not.toMatch(/greatwallwings/);
  });
});

const BP = await import('../src/world/greatwallplants.js');
const BPS = await import('../src/world/greatwallplantspots.js');

describe('The Great Wall: big plants (beauty pass, greatwallplants.js)', () => {
  const named = (/** @type {THREE.Object3D} */ root, /** @type {string} */ prefix) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name.startsWith(prefix) && (prefix !== 'natureplant:' || /** @type {any} */ (o).isGroup)) out.push(o); }); return out; };
  const trisOf = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; if (g) n += ((g.index ? g.index.count : g.attributes.position.count) / 3) * ((/** @type {THREE.InstancedMesh} */ (o).count) || 1); }); return n; };

  it('stands the same trees every time, each on one of the plan\'s own pines (so on a collider, off every stair and tower), on the drawn hill', () => {
    expect(BP.plantPlan()).toEqual(BP.plantPlan());
    expect(readSource('src/world/greatwallplants.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
    const pines = [...P.PINES, ...P.FACE_PINES], cols = P.greatwallColliders();
    const plan = BP.plantPlan(), shoulder = [...plan.conifers, ...plan.far, ...plan.oaks].filter((s) => s.z < 25);
    expect(plan.conifers).toHaveLength(12);
    expect(shoulder, 'every shoulder and face pine is replaced, none left old').toHaveLength(pines.length);
    for (const s of shoulder) {
      expect(cols.some((c) => Math.hypot(s.x - c.x, s.z - c.z) <= 0.45 && c.z === s.z), 'on (or a hand\'s breadth from the middle of) its pine\'s collider').toBe(true);
      for (const j of [P.GATE.x, ...P.TOWER_XS]) expect(Math.hypot(s.x - j, s.z - P.TOWER.zFoot), 'clear of a stair\'s foot').toBeGreaterThan(6);
      expect(s.z, 'on the shoulder, off the wall').toBeGreaterThan(2);
    }
    for (const s of BPS.BIG_SPOTS) expect(s.scale).toBeGreaterThan(0.9);
    expect(new Set(plan.conifers.map((s) => s.scale)).size, 'no two alike').toBeGreaterThan(8);
    expect(plan.far.length - (pines.length - 1 - plan.conifers.length), 'a thinned hill behind').toBeGreaterThan(12);
    for (const q of [...plan.conifers, ...plan.far, ...plan.oaks]) expect(q.y).toBeCloseTo(P.terrainY(q.x, q.z), 6);
    for (const q of plan.far.filter((s) => s.z > 25)) expect(q.z, 'on the hills past the shoulder, never on the path').toBeGreaterThan(25);
  });

  it('is laid by the life stage as three draws of at most 5,000 net new triangles over the old pines, hides EVERY old pine, keeps them all on LOW (none bare), LITE none, and goes when the walk does', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    const lay = (/** @type {any} */ tier, reducedMotion = false) => { const scene = new THREE.Scene(), a = build(scene); return { scene, life: a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion, tier, audio: null })) }; };
    const hi = lay(null), crowns = named(hi.scene, 'natureplant:');
    expect(crowns).toHaveLength(3);
    let t = 0; for (const c of crowns) t += trisOf(c);
    const old = named(hi.scene, 'greatwall:wood:big').concat(named(hi.scene, 'greatwall:pine:big'));
    expect(old).toHaveLength(2);
    let oldTris = 0; for (const o of old) oldTris += trisOf(o);
    expect(t - oldTris, 'net new triangles against the old pines it hides').toBeLessThanOrEqual(5000 - 0); // main's pines are the same meshes; round one's net is part of this
    for (const o of old) expect(o.visible).toBe(false);
    const far = crowns.find((c) => c.name === 'natureplant:crown-conifer' && (/** @type {any} */ (c).children[0]?.count) === BP.plantPlan().far.length);
    expect(far, 'every far pine kept by the kit\'s LOW shape (none dropped)').toBeTruthy();
    hi.life.dispose();
    expect(named(hi.scene, 'natureplant:')).toHaveLength(0);
    for (const o of old) expect(o.visible).toBe(true);
    const low = lay({ name: 'low' });
    expect(named(low.scene, 'natureplant:'), 'LOW: the kit would drop half, so the old crowns stay').toHaveLength(0);
    for (const o of named(low.scene, 'greatwall:pine:big').concat(named(low.scene, 'greatwall:wood:big'))) expect(o.visible).toBe(true);
    low.life.dispose();
    const lite = lay({ bare: true });
    expect(named(lite.scene, 'natureplant:')).toHaveLength(0);
    lite.life.dispose();
  });

  it('holds a still frame under reduced motion (the wind drives nothing) and the cat\'s spot may be left out', () => {
    const a = lay2(true), b = lay2(true);
    const snap = () => named(a.scene, 'natureplant:').map((o) => JSON.stringify((/** @type {any} */ (o).children[0]?.material?.userData?.plantUniforms?.uTime?.value) ?? 0));
    const before = snap();
    a.life.update(1 / 30, 3, { x: -20, z: 16 }, null, undefined);
    a.life.update(1 / 30, 9, { x: -20, z: 16 }, null, undefined);
    expect(snap()).toEqual(before);
    b.life.dispose(); a.life.dispose();
    function lay2(/** @type {boolean} */ reducedMotion) { const scene = new THREE.Scene(), ar = build(scene); return { scene, life: ar.life(/** @type {any} */ ({ scene, ground: ar.ground, reducedMotion, tier: null, audio: null })) }; }
  });
});

const LM = await import('../src/world/greatwalllandmark.js');
const RF = await import('../src/world/greatwallroof.js');

describe('The Great Wall: the landmark and the walls (beauty pass, greatwalllandmark.js and greatwallroof.js)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const meshesNamed = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
  const layerTris = (/** @type {'high' | 'low' | 'lite'} */ lv) => tris(LM.landmarkGeometry(LM.landmarkPlan(lv)));

  it('lays the same landmark every time (plain numbers, no random draw, no clock)', () => {
    const a = LM.landmarkPlan('high'), b = LM.landmarkPlan('high');
    expect(a.polys.length).toBeGreaterThan(300);
    expect(b.polys).toEqual(a.polys);
    expect(Array.from(LM.landmarkGeometry(a).attributes.position.array)).toEqual(Array.from(LM.landmarkGeometry(b).attributes.position.array));
    expect(Array.from(RF.gateRoofSoup(1, 2, 3).geometry().attributes.position.array)).toEqual(Array.from(RF.gateRoofSoup(1, 2, 3).geometry().attributes.position.array));
    for (const f of ['src/world/greatwalllandmark.js', 'src/world/greatwallroof.js']) expect(readSource(f)).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|clock/i);
  });

  it('stays inside the place, bare where a stair joins the parapet, and every solid stands on a thing that has its own collider (a post, a wing block, the wall)', () => {
    const B = P.GREATWALL_BOUNDS, plan = LM.landmarkPlan('high'), pos = LM.landmarkGeometry(plan).attributes.position;
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getX(i)).toBeGreaterThanOrEqual(B.minX - 8); expect(pos.getX(i)).toBeLessThanOrEqual(B.maxX + 8);
      expect(pos.getZ(i)).toBeGreaterThanOrEqual(-6.7); expect(pos.getZ(i)).toBeLessThanOrEqual(B.maxZ);
    }
    for (const q of plan.polys.filter((p) => ['parapet', 'frame', 'slit'].includes(p.kind))) for (const [x] of q.pts) for (const sx of [P.GATE.x, ...P.TOWER_XS]) expect(Math.abs(x - sx), 'the parapet is left bare where a stair joins it').toBeGreaterThan(1.7);
    for (const q of plan.polys.filter((p) => p.kind === 'parapet')) for (const [, , z] of q.pts) expect(Math.abs(z + 1.5), 'parapet courses lie on the face').toBeLessThan(0.03);
    const solid = (/** @type {number} */ x, /** @type {number} */ z) => area.colliders.some((c) => Math.hypot(x - c.x, z - c.z) <= c.r + 0.6) || (z > -6.7 && z < -1.0); // near a collider, or on the wall's own body
    const sp = plan.soup.pos;
    for (let i = 0; i < sp.length; i += 3) if (sp[i + 1] - P.shoulderY(sp[i]) < 3) expect(solid(sp[i], sp[i + 2]), `a solid at ${sp[i]}, ${sp[i + 2]} stands on something solid`).toBe(true);
  });

  it('keeps counts capped (net 1,500 triangles against what it replaces, one mesh, one draw), LOW at most half, LITE none', () => {
    const roofs = tris(RF.gateRoofSoup(0, 0, 0).geometry()) + 12 * tris(RF.cornerRoof(0, 0, 0, 0.85, 1.1).geometry());
    const replaced = 36 + 12 * 20; // the gate's three tile boxes and the towers' twelve cones and caps
    expect(layerTris('high') + roofs - replaced, 'net new triangles').toBeLessThanOrEqual(1500);
    expect(layerTris('low')).toBeGreaterThan(0);
    expect(layerTris('low')).toBeLessThanOrEqual(layerTris('high') / 2);
    expect(LM.landmarkPlan('lite').polys).toEqual([]);
    expect(LM.landmarkPlan('lite').soup.tris).toEqual([]);
  });

  it('is laid by the life stage as one non-casting mesh with no light, nothing moving (reduced motion shows the same frame), and goes when the walk does; LITE lays none but the roofs stay', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    for (const reducedMotion of [false, true]) {
      const scene = new THREE.Scene(), a = build(scene);
      const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion, tier: null, audio: null }));
      const mesh = /** @type {THREE.Mesh} */ (meshesNamed(scene, 'greatwall:landmark')[0]);
      expect(mesh).toBeTruthy();
      expect(meshesNamed(scene, 'greatwall:landmark')).toHaveLength(1);
      expect(mesh.castShadow).toBe(false);
      const snap = Array.from(mesh.geometry.attributes.position.array.slice(0, 600));
      life.update(1 / 30, 3, { x: -48, z: 15 }, null, undefined);
      life.update(1 / 30, 9, { x: -48, z: 15 }, null, undefined);
      expect(Array.from(mesh.geometry.attributes.position.array.slice(0, 600))).toEqual(snap);
      expect(mesh.children.length, 'no light hangs on the layer').toBe(0);
      life.dispose();
      expect(meshesNamed(scene, 'greatwall:landmark')).toHaveLength(0);
    }
    const scene = new THREE.Scene(), a = build(scene);
    a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion: false, tier: { bare: true }, audio: null })).dispose();
    expect(meshesNamed(scene, 'greatwall:landmark')).toHaveLength(0);
    const roof = /** @type {THREE.Mesh} */ (meshesNamed(scene, 'greatwall:tile')[0]);
    roof.geometry.computeBoundingBox();
    expect(/** @type {THREE.Box3} */ (roof.geometry.boundingBox).max.y, 'the Gate\'s hip roof is there with nothing else laid').toBeGreaterThan(P.shoulderY(P.GATE.x) + 6.3);
  });
});

const PT = await import('../src/world/greatwallpath.js');

describe('The Great Wall: the first view (beauty pass, greatwallpath.js: a paved trail and edge stones)', () => {
  const grab = (/** @type {any} */ tier, reducedMotion = false) => { const scene = new THREE.Scene(); return { scene, t: PT.addPath(scene, tier, reducedMotion) }; };
  const pieces = (/** @type {ReturnType<typeof PT.pathPlan>} */ plan) => [...plan.slabs.map((s) => ({ ...s, reach: s.r * 1.4 })), ...plan.stones.map((s) => ({ ...s, reach: s.r * 1.2 }))];

  it('lays the same trail every time, one draw call, at most 1,500 triangles, nothing see-through, and none of its source draws a random number or reads a clock', () => {
    expect(PT.pathPlan('high')).toEqual(PT.pathPlan('high'));
    const a = grab(null), b = grab(null);
    expect(a.t?.info.drawCalls).toBe(1);
    expect(a.t?.info.triangles).toBeGreaterThan(900);
    expect(a.t?.info.triangles).toBeLessThanOrEqual(1500);
    expect(Array.from(a.t?.mesh.geometry.attributes.position.array ?? [])).toEqual(Array.from(b.t?.mesh.geometry.attributes.position.array ?? []));
    expect(/** @type {THREE.Material} */ (a.t?.mesh.material).transparent).toBe(false);
    expect(a.t?.mesh.castShadow).toBe(false);
    expect(a.scene.children.map((c) => c.name)).toEqual(['greatwall:firstview']);
    expect(readSource('src/world/greatwallpath.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    a.t?.dispose(); b.t?.dispose();
    expect(a.scene.children).toHaveLength(0);
  });

  it('keeps every piece in its zone on the shoulder, flush with the hill, off every collider, stair, tower, pine and place of interest, and leaves the cat room to walk', () => {
    const cols = P.greatwallColliders(), plan = PT.pathPlan('high');
    expect(plan.slabs.length).toBeGreaterThan(30);
    expect(plan.stones.length).toBeGreaterThan(8);
    for (const p of pieces(plan)) {
      expect(p.x, 'inside the trail\'s run').toBeGreaterThanOrEqual(PT.TRAIL.x0 - 1);
      expect(p.x).toBeLessThanOrEqual(PT.TRAIL.x1 + 1);
      expect(p.z - PT.trailZ(p.x), 'within two metres of its middle').toBeLessThan(2.1);
      expect(p.z - PT.trailZ(p.x)).toBeGreaterThan(-2.1);
      expect(standable(p.x, p.z), `walkable ground at ${p.x}, ${p.z}`).toBe(true);
      expect(Math.abs(ground.y(p.x, p.z) - P.shoulderY(p.x)), 'on the shoulder, not a stair or a platform').toBeLessThan(1e-6);
      for (const c of cols) expect(Math.hypot(p.x - c.x, p.z - c.z), `clear of the collider at ${c.x}, ${c.z}`).toBeGreaterThan(c.r + p.reach * 0.6);
      for (const j of P.TOWER_XS) if (Math.abs(p.x - j) < 3.2) expect(p.z, 'south of a tower\'s platform').toBeGreaterThan(P.TOWER.platZ1 + 0.2);
      expect(p.z, 'south of the Gate\'s stair and arch').toBeGreaterThan(P.GATE.zFoot + 3);
      for (const q of P.GREATWALL_POIS) expect(Math.hypot(p.x - q.x, p.z - q.z), 'off the places of interest').toBeGreaterThan(2.5);
    }
    for (let i = 0; i < plan.slabs.length; i++) for (let j = i + 1; j < plan.slabs.length; j++) expect(Math.hypot(plan.slabs[i].x - plan.slabs[j].x, plan.slabs[i].z - plan.slabs[j].z), 'slabs do not overlap').toBeGreaterThan(0.7);
  });

  it('sits no higher than 4 cm over the hill, and every vertex is finite', () => {
    const plan = PT.pathPlan('high'), slabsOnly = PT.pathGeometry({ slabs: plan.slabs, stones: [] }).attributes.position;
    let slabTop = -Infinity;
    for (let i = 0; i < slabsOnly.count; i++) {
      expect(Number.isFinite(slabsOnly.getX(i) + slabsOnly.getY(i) + slabsOnly.getZ(i))).toBe(true);
      slabTop = Math.max(slabTop, slabsOnly.getY(i) - P.shoulderY(slabsOnly.getX(i)));
    }
    expect(slabTop).toBeLessThanOrEqual(PT.TRAIL.lift + 1e-6);
    const stones = PT.pathGeometry({ slabs: [], stones: plan.stones }).attributes.position;
    for (let i = 0; i < stones.count; i++) expect(stones.getY(i) - P.shoulderY(stones.getX(i)), 'an edge stone is a hand high at most').toBeLessThan(0.3);
  });

  it('draws about half of that on LOW, nothing on LITE, and the same frame under reduced motion', () => {
    const hi = PT.pathPlan('high'), low = PT.pathPlan('low'), lite = PT.pathPlan('lite');
    for (const k of /** @type {const} */ (['slabs', 'stones'])) expect(low[k].length).toBe(Math.ceil(hi[k].length / 2));
    const h = grab(null), l = grab({ name: 'low' }), e = grab({ bare: true }), r = grab(null, true);
    expect(/** @type {any} */ (l.t).info.triangles).toBeLessThanOrEqual(/** @type {any} */ (h.t).info.triangles / 2 + 40);
    expect(/** @type {any} */ (l.t).info.drawCalls).toBe(1);
    expect(lite.slabs.length + lite.stones.length).toBe(0);
    expect(e.t).toBeNull();
    expect(e.scene.children).toHaveLength(0);
    expect(Array.from(/** @type {any} */ (r.t).mesh.geometry.attributes.position.array)).toEqual(Array.from(/** @type {any} */ (h.t).mesh.geometry.attributes.position.array));
    for (const x of [h, l, r]) x.t?.dispose();
  });

  it('is laid and taken away by the life stage, and the world\'s own file does not name it', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    const names = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name === 'greatwall:firstview').length;
    const scene = new THREE.Scene(), a = build(scene), lf = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion: false, tier: null, audio: null }));
    expect(names(scene)).toBe(1);
    lf.dispose();
    expect(names(scene)).toBe(0);
    const lite = new THREE.Scene(), b = build(lite), lf2 = b.life(/** @type {any} */ ({ scene: lite, ground: b.ground, reducedMotion: false, tier: { bare: true }, audio: null }));
    expect(names(lite)).toBe(0);
    lf2.dispose();
    expect(readSource('src/world/greatwallstagelife.js')).toMatch(/greatwallpath/);
    expect(readSource('src/world/greatwall.js')).not.toMatch(/greatwallpath/);
  });
});

describe('The Great Wall: light and colour (beauty pass, greatwalllight.js)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const meshesNamed = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };

  it('lays the same shade every time (plain numbers, no random draw, no clock)', () => {
    expect(LT.treePools('high')).toEqual(LT.treePools('high'));
    expect(LT.wallRuns('high')).toEqual(LT.wallRuns('high'));
    expect(Array.from(LT.lightGeometry('high').attributes.color.array)).toEqual(Array.from(LT.lightGeometry('high').attributes.color.array));
    expect(readSource('src/world/greatwalllight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|clock/i);
  });

  it('puts a round pool under a tree that is really there, stays on the shoulder, and keeps clear of the stairs and the walk\'s job spots', () => {
    const B = P.GREATWALL_BOUNDS, trees = [...P.PINES, ...P.FACE_PINES];
    const pools = LT.treePools('high');
    expect(pools.length).toBeGreaterThan(20);
    expect(LT.LIGHT.sides).toBeGreaterThanOrEqual(12);
    for (const p of pools) {
      expect(trees.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < p.r * 0.3), 'a tree stands over it').toBe(true);
      expect(p.x - p.r).toBeGreaterThanOrEqual(B.minX - 4); expect(p.x + p.r).toBeLessThanOrEqual(B.maxX + 4);
      expect(p.z - p.r, 'south of the wall').toBeGreaterThan(-1.5);
      expect(p.a).toBeLessThanOrEqual(0.6);
    }
    for (const run of LT.wallRuns('high')) for (const { x, a } of run) {
      for (const sx of [P.GATE.x, ...P.TOWER_XS]) expect(Math.abs(x - sx), 'the wall strip stops short of a stair').toBeGreaterThan(P.TOWER.stairW / 2);
      expect(a).toBeLessThanOrEqual(0.3);
    }
    const g = LT.lightGeometry('high').attributes;
    for (let i = 0; i < g.position.count; i++) { expect(Number.isFinite(g.position.getY(i))).toBe(true); expect(g.color.getW(i)).toBeLessThanOrEqual(0.6); }
    for (const j of P.GREATWALL_POIS) expect(pools.some((p) => Math.hypot(p.x - j.x, p.z - j.z) < 0.5), 'no pool sits on a job spot').toBe(false);
  });

  it('lays the shade exactly on the drawn hill, in the hill\'s own colour and at most 25% deeper at its heart (never grey), with no straight cut at a tower corner', () => {
    for (const [x, z] of [[-30, 12], [7.3, 31.9], [20.5, 40.2], [-47, 30.1]]) expect(LT.hill(x, z).y).toBeCloseTo(P.terrainY(x, z), 1);
    const g = LT.lightGeometry('high').attributes;
    for (let i = 0; i < LT.treePools("high").length * LT.LIGHT.sides * 3; i++) { // (the tree pools; the stone strips are the stone's own colour)
      const a = g.color.getW(i), x = g.position.getX(i), z = g.position.getZ(i);
      if (a === 0 || Math.abs(g.position.getY(i) - LT.hill(x, z).y - LT.LIGHT.lift) > 0.01) continue; // (a stone-face vertex is not on the ground)
      const h = LT.hill(x, z).col;
      expect(g.color.getX(i) / h.r, 'the hill\'s own hue, only scaled').toBeCloseTo(LT.LIGHT.groundKeep, 2);
      expect(g.color.getY(i) / h.g).toBeCloseTo(LT.LIGHT.groundKeep, 2);
      expect(1 - a * (1 - LT.LIGHT.groundKeep), 'at most 25% darker than the hill, fading to nothing at the rim').toBeGreaterThanOrEqual(0.75);
    }
  });

  it('keeps counts capped (500 triangles), LOW at most half, LITE none', () => {
    const high = tris(LT.lightGeometry('high')), low = tris(LT.lightGeometry('low'));
    expect(high).toBeLessThanOrEqual(500);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(high / 2);
  });

  it('is laid by the life stage as one non-casting, see-through-edged mesh with no light, steady under reduced motion, gone with the walk; LITE lays none', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    for (const reducedMotion of [false, true]) {
      const scene = new THREE.Scene(), a = build(scene);
      const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion, tier: null, audio: null }));
      const mesh = /** @type {THREE.Mesh} */ (meshesNamed(scene, 'greatwall:light')[0]);
      expect(mesh).toBeTruthy();
      expect(meshesNamed(scene, 'greatwall:light')).toHaveLength(1);
      expect(mesh.castShadow).toBe(false);
      expect(mesh.children).toHaveLength(0);
      const snap = Array.from(mesh.geometry.attributes.position.array.slice(0, 300));
      life.update(1 / 30, 3, { x: -48, z: 15 }, null, undefined);
      life.update(1 / 30, 9, { x: -48, z: 15 }, null, undefined);
      expect(Array.from(mesh.geometry.attributes.position.array.slice(0, 300))).toEqual(snap);
      life.dispose();
      expect(meshesNamed(scene, 'greatwall:light')).toHaveLength(0);
    }
    const scene = new THREE.Scene(), a = build(scene);
    a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion: false, tier: { bare: true }, audio: null })).dispose();
    expect(meshesNamed(scene, 'greatwall:light')).toHaveLength(0);
  });
});

const UG = await import('../src/world/greatwallundergrowth.js');

describe('The Great Wall: undergrowth (beauty pass, greatwallundergrowth.js, from the nature kit)', () => {
  const grab = (/** @type {object} */ tier, /** @type {boolean} */ reducedMotion = false) => { const scene = new THREE.Scene(); return { scene, u: UG.addUndergrowth(scene, /** @type {any} */ (tier), reducedMotion) }; };
  const named = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
  const tris = (/** @type {NonNullable<ReturnType<typeof UG.addUndergrowth>>} */ u) => u.info.triangles;

  it('gives the same plants every time, and keeps to its budget: two draw calls and at most 2,500 triangles', () => {
    expect(JSON.stringify(UG.meadowSpots())).toBe(JSON.stringify(UG.meadowSpots()));
    expect(JSON.stringify(UG.pinkSpots())).toBe(JSON.stringify(UG.pinkSpots()));
    const a = grab(null), b = grab(null);
    expect(a.u && b.u).toBeTruthy();
    const u = /** @type {NonNullable<typeof a.u>} */ (a.u);
    expect(u.info.drawCalls).toBe(2);
    expect(tris(u)).toBeGreaterThan(1200);
    expect(tris(u)).toBeLessThanOrEqual(2500);
    expect(tris(u)).toBe(tris(/** @type {NonNullable<typeof b.u>} */ (b.u)));
    expect(a.scene.children.map((c) => c.name).sort()).toEqual(['greatwall:undergrowth:meadow', 'greatwall:undergrowth:pinks']);
    u.dispose(); b.u?.dispose();
  });
  it('every plant stands inside a drift of the shoulder, off the worn path, off every collider, stair, platform, the court and the animals\' spots', () => {
    const cols = P.greatwallColliders(), spots = [...UG.meadowSpots(), ...UG.pinkSpots()];
    expect(spots.length).toBeGreaterThan(40);
    for (const s of spots) {
      expect(UG.free(s.x, s.z), `free at ${s.x}, ${s.z}`).toBe(true);
      expect(UG.DRIFTS.some((d) => ((s.x - d.x) / d.rx) ** 2 + ((s.z - d.z) / d.rz) ** 2 <= 1)).toBe(true);
      expect(s.z < 13.3 || s.z > 19.8, `on the path at ${s.x}, ${s.z}`).toBe(true);
      expect(standable(s.x, s.z)).toBe(true);
      for (const c of cols) expect(Math.hypot(s.x - c.x, s.z - c.z), `in a collider at ${c.x}, ${c.z}`).toBeGreaterThan(c.r + 0.9);
      for (const h of /** @type {{ x: number, z: number }[]} */ (LP.HARE_SPOTS.flat())) expect(Math.hypot(s.x - h.x, s.z - h.z)).toBeGreaterThan(1.5);
      for (const m of W.MAGPIE_SPOTS) expect(Math.hypot(s.x - m.x, s.z - m.z)).toBeGreaterThan(1.3);
      expect(Math.hypot(s.x - P.GREATWALL_SPAWN.x, s.z - P.GREATWALL_SPAWN.z)).toBeGreaterThan(3);
    }
  });
  it('LOW draws about half, LITE none, and reduced motion holds a steady frame that the cat does not part', () => {
    const hi = grab(null), low = grab({ rung: 3 }), lite = grab({ bare: true });
    expect(lite.u).toBeNull();
    expect(lite.scene.children).toHaveLength(0);
    const h = /** @type {NonNullable<typeof hi.u>} */ (hi.u), l = /** @type {NonNullable<typeof low.u>} */ (low.u);
    expect(tris(l)).toBeLessThanOrEqual(tris(h) / 2 + 150);
    h.dispose(); l.dispose();
    const rm = grab(null, true), u = /** @type {NonNullable<typeof rm.u>} */ (rm.u);
    const snap = () => { const t = /** @type {number[]} */ ([]); rm.scene.traverse((n) => { const m = /** @type {any} */ (n).material; if (m?.userData?.plantUniforms) t.push(m.userData.plantUniforms.uTime.value); }); return t.join(','); };
    const before = snap();
    u.update(3, { x: -40, z: 11 }); u.update(9, { x: -41, z: 11 });
    expect(snap()).toBe(before);
    for (const o of rm.scene.children) o.traverse((n) => { expect(/** @type {THREE.Mesh} */ (n).castShadow).toBeFalsy(); });
    u.dispose();
  });
  it('is laid by the life stage as two non-casting meshes and taken away with the walk; LITE lays none; in the kit\'s way (no random number, no clock)', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    const scene = new THREE.Scene(), ar = build(scene);
    const life = ar.life(/** @type {any} */ ({ scene, ground: ar.ground, reducedMotion: false, tier: null, audio: null }));
    expect(named(scene, 'greatwall:undergrowth:meadow')).toHaveLength(1);
    expect(named(scene, 'greatwall:undergrowth:pinks')).toHaveLength(1);
    life.update(1 / 30, 1, { x: -48, z: 15 }, null, undefined);
    life.dispose();
    expect(named(scene, 'greatwall:undergrowth:meadow')).toHaveLength(0);
    const src = readSource('src/world/greatwallundergrowth.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(readSource('src/world/greatwallstagelife.js')).toMatch(/greatwallundergrowth/);
    expect(readSource('src/world/greatwall.js')).not.toMatch(/greatwallundergrowth/);
  });
});

const WP = await import('../src/world/greatwallpond.js');
const WW = await import('../src/world/greatwallwater.js');

describe('The Great Wall: water and weather (beauty pass, greatwallpond.js and greatwallwater.js, from the nature kit)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const named = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
  const pos = (/** @type {THREE.Object3D} */ o) => { const out = /** @type {string[]} */ ([]); o.traverse((n) => { const a = /** @type {THREE.Mesh} */ (n).geometry?.attributes?.position; if (a) out.push(Array.from(a.array).map((v) => Math.round(v * 1e4)).join(',')); }); return out.join('|'); };
  const count = (/** @type {THREE.Object3D} */ s) => { let n = 0; s.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  const grab = (/** @type {any} */ tier, /** @type {boolean} */ still = false) => { const scene = new THREE.Scene(); return { scene, w: WW.addWater(scene, tier, still) }; };

  it('draws the same pond every time (plain numbers, no random draw, no clock), at one level, every piece facing up or out', () => {
    const a = WP.pondGeometry(), b = WP.pondGeometry();
    for (const k of /** @type {const} */ (['stone', 'water', 'damp'])) expect(Array.from(a[k].attributes.position.array)).toEqual(Array.from(b[k].attributes.position.array));
    const L = WP.pondLevel(), w = a.water.attributes.position, n = a.water.attributes.normal;
    for (let i = 0; i < w.count; i++) { expect(w.getY(i)).toBeCloseTo(L, 6); expect(n.getY(i), 'the water faces up').toBeGreaterThan(0.99); }
    for (let i = 0; i < a.damp.attributes.normal.count; i++) expect(a.damp.attributes.normal.getY(i), 'the damp faces up').toBeGreaterThan(0.9);
    for (const f of ['src/world/greatwallpond.js', 'src/world/greatwallwater.js']) expect(readSource(f)).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame/);
  });

  it('keeps the pond inside the plan\'s own collider with the cat\'s body (no new collider), and sunk into the paving', () => {
    const C = P.COURT.pond, reach = WP.POND.wall + 0.08;
    expect(reach, 'nothing the cat could stand in').toBeLessThanOrEqual(C.r - 0.3 + CAT_RADIUS + 0.0001);
    const g = WP.pondGeometry();
    for (const k of /** @type {const} */ (['stone', 'water'])) {
      const p = g[k].attributes.position;
      for (let i = 0; i < p.count; i++) expect(Math.hypot(p.getX(i) - C.x, p.getZ(i) - C.z)).toBeLessThanOrEqual(reach);
    }
    const p = g.stone.attributes.position;
    let low = Infinity;
    for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i) - WP.courtY(p.getX(i)));
    expect(low, 'the lowest stone runs into the paving: none hovers').toBeLessThan(0);
    expect(area.colliders.filter((c) => Math.hypot(c.x - C.x, c.z - C.z) < 3).length, 'the plan\'s pond collider is the only one').toBe(1);
  });

  it('keeps its counts: the pond is drawn into the court\'s own meshes (no new draw), and the layer is two draws and at most 2,500 triangles', () => {
    const g = WP.pondGeometry();
    expect(tris(g.stone) + tris(g.water) + tris(g.damp)).toBeLessThanOrEqual(2500);
    const { w, scene } = grab(null);
    const meshes = /** @type {THREE.Mesh[]} */ ([]);
    scene.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) meshes.push(/** @type {THREE.Mesh} */ (o)); });
    expect(meshes).toHaveLength(2);
    expect(count(scene)).toBeLessThanOrEqual(2500);
    expect(named(scene, 'greatwall:waterwx')).toHaveLength(1);
    w?.dispose();
  });

  it('keeps the pads on the water and the blossom over the court, the same every time', () => {
    const C = P.COURT.pond, plan = WW.pondPlan();
    expect(WW.pondPlan()).toEqual(plan);
    for (const p of [...plan.pads, ...plan.weed]) expect(Math.hypot(p.x - C.x, p.z - C.z) + (/** @type {any} */ (p).r ?? 0.3)).toBeLessThan(WP.POND.water - 0.05);
    const bl = WW.blossomPlan();
    for (const s of bl.sources) expect(Math.abs(s.z - P.COURT.plum.z)).toBeLessThan(2);
    expect(WW.blossomPlan()).toEqual(bl);
    const a = grab(null), b = grab(null);
    for (const g of [a, b]) for (let t = 0; t < 40; t += 0.5) g.w?.update(t, { x: -20, z: 14 });
    expect(pos(a.scene)).toBe(pos(b.scene));
    a.w?.dispose(); b.w?.dispose();
  });

  it('LOW draws about half, LITE none, and reduced motion holds one steady frame', () => {
    const hi = grab(null), low = grab({ rung: 3 }), lite = grab({ bare: true }), still = grab(null, true);
    expect(count(low.scene)).toBeGreaterThan(0);
    expect(count(low.scene)).toBeLessThanOrEqual(count(hi.scene) / 2 + 30);
    expect(lite.w).toBeNull();
    expect(count(lite.scene)).toBe(0);
    const before = pos(still.scene);
    for (let t = 0; t < 60; t += 1) still.w?.update(t, { x: 20, z: 12 });
    expect(pos(still.scene)).toBe(before);
    for (const g of [hi, low, still]) g.w?.dispose();
  });

  it('is laid by the life stage as non-casting meshes with no light, and goes when the walk does; the pond is drawn once with the court', async () => {
    const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
    await loadGreatwallStages();
    const lights = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
    const scene = new THREE.Scene(), a = build(scene), lightsBefore = lights(scene);
    expect(named(scene, 'greatwall:water'), 'the pond\'s water, one mesh').toHaveLength(1);
    const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion: false, tier: null, audio: null }));
    expect(named(scene, 'greatwall:waterwx')).toHaveLength(1);
    expect(lights(scene), 'no new light').toBe(lightsBefore);
    named(scene, 'greatwall:waterwx')[0].traverse((o) => { expect(/** @type {THREE.Mesh} */ (o).castShadow).toBeFalsy(); });
    life.update(1 / 30, 1, { x: -48, z: 15 }, null, undefined);
    life.dispose();
    expect(named(scene, 'greatwall:waterwx')).toHaveLength(0);
    expect(readSource('src/world/greatwallstagelife.js')).toMatch(/greatwallwater/);
    expect(readSource('src/world/greatwall.js')).not.toMatch(/greatwallwater|greatwallpond/);
  });
});
