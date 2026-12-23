// The Aurora Ice Bay contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place) and slice 2 (the belly pose and the slide ride, below): the plan's numbers, that the cat's arrival is on a path, that every landmark can be walked to, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/auroraplan.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/aurora.js';
import { stackPerch, clusterColliders, LIVELY_GOALS } from '../src/world/lively/plan.js';

stubCanvasDocument();
const { loadAuroraStages } = await import('../src/world/aurorastages.js');
await loadAuroraStages();
const { build } = await import('../src/world/aurora.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');

const B = P.AURORA_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
const CAT = 0.3;
const withLively = () => [...P.auroraColliders(), ...LIVELY.stacks.map((x) => stackPerch(x).collider), ...clusterColliders(LIVELY)]; // the place's colliders, then the lively plan's stacks and cluster pieces (test/lively.contract.test.js)
const free = (x, z) => inside(x, z) && P.auroraColliders().every((c) => Math.hypot(c.x - x, c.z - z) >= c.r + CAT);
/** The half-metre grid cells a cat can walk to from the arrival. */
function walkable() {
  const key = (x, z) => `${x * 2},${z * 2}`;
  const seen = new Set([key(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z)]);
  const todo = [[P.AURORA_SPAWN.x, P.AURORA_SPAWN.z]];
  while (todo.length) {
    const [x, z] = todo.pop();
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) {
      const nx = x + dx, nz = z + dz;
      if (!seen.has(key(nx, nz)) && free(nx, nz)) { seen.add(key(nx, nz)); todo.push([nx, nz]); }
    }
  }
  return (x, z) => seen.has(key(Math.round(x * 2) / 2, Math.round(z * 2) / 2));
}

describe('Aurora Ice Bay: the plan', () => {
  it('names the place and pins the numbers', () => {
    expect(P.AURORA_NAME).toBe('Aurora Ice Bay');
    expect(B).toEqual({ minX: -32, maxX: 32, minZ: -32, maxZ: 34 });
    expect(P.AURORA_SPAWN).toEqual({ x: 0, z: 29 });
    expect(P.SLIDE_WIDTH).toBe(3.4);
    expect(P.slideGates()).toHaveLength(6);
    expect(P.slideLength()).toBeGreaterThan(55);
    expect(P.slideLength()).toBeLessThan(68);
    expect(P.FLOES).toHaveLength(10);
    expect(P.LEDGES).toHaveLength(5);
    expect(P.LOOKOUT).toEqual({ x: 21, z: -21, r: 4 });
    expect(P.CAVE).toEqual({ x: -21, z: -26, r: 3.2, mouth: 2.2 });
    expect(P.SHORE_Z).toBeLessThan(B.minZ);
  });
  it('puts the arrival ON a path, a metre inside its edge, with the bounds around it', () => {
    expect(inside(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z, 1)).toBe(true);
    expect(P.onPath(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z)).toBe(true);
    expect(P.pathGap(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z)).toBeLessThanOrEqual(-1);
  });
  it('lets her walk from the arrival to every landmark, the whole slide and every place of interest', () => {
    const reach = walkable();
    for (const p of P.AURORA_POIS) expect(reach(p.x, p.z), `poi ${p.x},${p.z}`).toBe(true);
    for (const [x, z] of P.SLIDE) expect(reach(x, z), `slide ${x},${z}`).toBe(true);
    for (const g of P.PATHS) for (const [ax, az] of g.segs) if (inside(ax, az)) expect(reach(ax, az), `path ${ax},${az}`).toBe(true);
    expect(reach(P.LOOKOUT.x, P.LOOKOUT.z)).toBe(true);
    expect(reach(P.CAVE.x, P.CAVE.z + 3)).toBe(true);
    for (const f of P.FLOES) expect(inside(f.x, f.z) || f.z + f.r < P.SHORE_Z, `floe ${f.x},${f.z} is either walkable or out on the water`).toBe(true);
  });
  it('starts the slide by the east trail, ends it by the colony, and keeps it on the bay and the snow inside the bounds', () => {
    expect(P.onPath(...P.SLIDE[0])).toBe(true);
    const [fx, fz] = P.SLIDE[P.SLIDE.length - 1];
    expect(Math.hypot(fx - P.COLONY.x, fz - P.COLONY.z)).toBeLessThan(P.COLONY.r + 3);
    for (const [x, z] of P.SLIDE) expect(inside(x, z, 2), `${x},${z}`).toBe(true);
    expect(P.SLIDE.filter(([x, z]) => P.onIce(x, z)).length).toBeGreaterThan(P.SLIDE.length * 0.7);
  });
  it('is the same every time, and is plain data (no THREE, no clock, no Math.random)', () => {
    expect(JSON.stringify(P.ridge())).toBe(JSON.stringify(P.ridge()));
    expect(readSource('src/world/auroraplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Aurora Ice Bay: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the held night, no weather and no strays', () => {
    expect(area.name).toBe('Aurora Ice Bay');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.AURORA_SPAWN);
    expect(area.colliders).toEqual(withLively());
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(LIVELY.strayCap); // (the lively plan's friendly cats)
    expect(area.pois).toHaveLength(5);
  });
  it('draws the shore, the trails, the landmarks and the northern lights in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['aurora:snow', 'aurora:ice', 'aurora:water', 'pathTrail', 'aurorab:groove', 'aurorab:ledges', 'aurorab:deck', 'aurorab:glow', 'aurorab:floes', 'aurorab:sky', 'aurorab:stars']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(20000);
    expect(scene.children.length).toBeLessThan(40);
  });
  it('faces the groove up (it can be seen from above) and lays it between the ice and the trails', () => {
    const groove = /** @type {THREE.Mesh} */ (scene.getObjectByName('aurorab:groove'));
    const n = groove.geometry.attributes.normal, p = groove.geometry.attributes.position;
    for (let i = 0; i < n.count; i++) { expect(n.getY(i)).toBeGreaterThan(0.99); expect(p.getY(i)).toBeLessThan(0.01); }
  });
  it('life is quiet in slice 1 (no penguins, no ride yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Aurora Ice Bay: the seams', () => {
  it('is its own lazy download, with one stage, behind ?aurora=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.aurora).toBe('function');
    expect(AREA_ENTRY_MODULES.aurora).toEqual(['src/world/aurora.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?aurora=1')).toBe('aurora');
      expect(search('')).toBeNull();
      expect(search('?aurora=0')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has a walk count (format 20), no catalog row, no story record (the manifest row says so)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/aurora.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'aurora', map: null });
  });
});

describe('Aurora Ice Bay: today\'s errands', () => {
  it('offers only errands that can be finished here', () => {
    const area = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual([...LIVELY_GOALS].sort()); // (the lively plan's finds, animals and strays open every errand)
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});

// ---- slice 2: the belly pose and the slide ride ----------------------------------------------------------------------------------------
const SP = await import('../src/world/auroraslideplan.js');
const { createPathRide, stepPath, SPECS } = await import('../src/world/pathride.js');
const { createSlideLive } = await import('../src/world/auroraslidelive.js');
const { ST: AST } = await import('../src/world/aurorastages.js');
const { phrase } = await import('../src/clanphrases.js');
const { withOffWords, bannedIn } = await import('./helpers/offwords.js');
const { buildCat } = await import('../src/cat/model.js');
const { animateCat } = await import('../src/cat/animator.js');
const { LATE_POSES } = await import('../src/cat/posestates.js');
const { poseBelly, BELLY } = await import('../src/cat/bellypose.js');
const { wirePose } = await import('../src/fightactions.js');
const { mulberry32 } = await import('../src/rng.js');
const { bus } = await import('../src/events.js');

const DT = 1 / 30;
const fakePlayer = () => {
  const p = { inputActive: false, perchY: 0, dir: { x: 0, z: 0 }, inputDirection: () => ({ x: p.dir.x, z: p.dir.z }), halt() {}, push(x, z) { p.dir.x = x; p.dir.z = z; p.inputActive = x !== 0 || z !== 0; } };
  return p;
};
/** The slide on its own, driven in the walk's order: the life's frame, then session.fair.update with the player. */
function rig({ reducedMotion = false } = {}) {
  const cat = new THREE.Object3D();
  cat.position.set(SP.SLIDE_PATH[0].x, 0, SP.SLIDE_PATH[0].z);
  const player = fakePlayer();
  const bursts = [], chimes = [];
  const session = { cat, perched: null, perchHold: null, idleTime: 0, ground: { y: () => 0 }, fx: { burst: (at, color, n) => bursts.push([at.x, color, n]) }, fair: { update() {}, late() {}, jump: () => 'orig-jump', pawKind: () => 'orig-paw', canBoard: () => true, groundSpot: () => null, riding: null } };
  const origFair = session.fair;
  const slide = createSlideLive({ reducedMotion, audio: { chime: () => chimes.push(1), fanfare() {} } });
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(cat.position.x, 3, cat.position.z + 6);
  const tick = (n = 1) => { for (let i = 0; i < n; i++) { slide.frame(DT, 0, cat.position, camera, session); session.fair.update?.(DT, 0, { cat, player, session }); } };
  const press = () => { const line = slide.promptAt(cat.position); const kind = slide.interact(); return { line, kind }; };
  return { cat, player, session, slide, camera, tick, press, bursts, chimes, origFair };
}

describe('Aurora Ice Bay slice 2: the slide plan', () => {
  it('is a 60 m open run along the painted groove, ending by the colony, with six gates in order down it', () => {
    expect(SP.SLIDE_LEN).toBeGreaterThan(55);
    expect(SP.SLIDE_LEN).toBeLessThan(68);
    const g = SP.gateDistances();
    expect(g).toHaveLength(6);
    expect(g.every((d, i) => d > 0 && d < SP.SLIDE_LEN && (i === 0 || d > g[i - 1]))).toBe(true);
    expect(SP.SLIDE_SPEC).toMatchObject({ id: 'slide', loop: false, bumpers: false, vMin: 4, vMax: 9 });
    expect(SP.SLIDE_SPEC.laneHalf).toBeLessThan(P.SLIDE_WIDTH / 2); // she stays between the banks
  });
  it('has a free, walkable hop-off spot near every part of the run, on both sides, and one by the finish', () => {
    const reach = walkable();
    expect(SP.HOP_SPOTS.length).toBeGreaterThan(12);
    for (const s of SP.HOP_SPOTS) { expect(free(s.x, s.z), `free ${s.x},${s.z}`).toBe(true); expect(reach(s.x, s.z), `reach ${s.x},${s.z}`).toBe(true); expect(P.slideGap(s.x, s.z), `off the groove ${s.x},${s.z}`).toBeGreaterThan(0.5); }
    for (let i = 0; i < SP.SLIDE_PATH.length; i++) {
      const p = SP.SLIDE_PATH[i];
      const near = Math.min(...SP.HOP_SPOTS.map((s) => Math.hypot(s.x - p.x, s.z - p.z)));
      expect(near, `a spot within 7 m of point ${i}`).toBeLessThan(7);
    }
    const end = SP.SLIDE_PATH[SP.SLIDE_PATH.length - 1];
    expect(Math.min(...SP.HOP_SPOTS.map((s) => Math.hypot(s.x - end.x, s.z - end.z)))).toBeLessThan(4);
  });
  it('always ends, at every stick, inside the speed range and the lean limit, never off the groove', () => {
    const rnd = mulberry32(7);
    for (const mode of ['slow', 'fast', 'random', 'left', 'right']) {
      let r = createPathRide(SP.SLIDE_PATH, SP.SLIDE_SPEC, 0), t = 0;
      while (r.s < SP.SLIDE_LEN - 0.01 && t < 40) {
        const input = mode === 'slow' ? { fwd: -1, side: 0 } : mode === 'fast' ? { fwd: 1, side: 0 } : mode === 'left' ? { fwd: 0, side: -1 } : mode === 'right' ? { fwd: 0, side: 1 } : { fwd: rnd() * 2 - 1, side: rnd() * 2 - 1 };
        r = stepPath(r, input, DT, SP.SLIDE_SPEC, SP.SLIDE_PATH);
        t += DT;
        expect(r.v).toBeLessThanOrEqual(SPECS.slide.vMax + 1e-6);
        expect(Math.abs(r.lat)).toBeLessThanOrEqual(SPECS.slide.laneHalf + 1e-6);
        expect(P.slideGap(r.x, r.z)).toBeLessThan(0);
        expect(inside(r.x, r.z)).toBe(true);
      }
      expect(r.s, `${mode} reaches the finish`).toBeGreaterThanOrEqual(SP.SLIDE_LEN - 0.02);
      expect(t, `${mode} under 16 s`).toBeLessThan(16);
    }
  });
});

describe('Aurora Ice Bay slice 2: the belly pose', () => {
  it('is hooked in only by the stage, lies flat (body low, forelegs ahead, hind legs back) and is the same every time', () => {
    const lie = (u, lean) => {
      const cat = buildCat('tabby');
      cat.userData.bellyU = u; cat.userData.bellyLean = lean;
      animateCat(cat, 'belly', 1.3, 0, false);
      const { body, legs } = cat.userData.parts;
      return { y: body.position.y, roll: body.rotation.z, fore: legs[0].rotation.x, hind: legs[2].rotation.x, sy: body.scale.y };
    };
    delete LATE_POSES.belly;
    const stood = lie(1, 0);
    LATE_POSES.belly = poseBelly;
    try {
      const flat = lie(1, 0);
      expect(flat.y).toBeLessThan(stood.y - BELLY.drop * 0.8);
      expect(flat.fore).toBeGreaterThan(1);
      expect(flat.hind).toBeLessThan(-1);
      expect(flat.sy).toBeLessThan(stood.sy);
      expect(JSON.stringify(lie(1, 0.5))).toBe(JSON.stringify(lie(1, 0.5)));
      expect(lie(1, 1).roll).toBeGreaterThan(0.2);
      expect(lie(1, -1).roll).toBeLessThan(-0.2);
      const dive = [0, 0.25, 0.5, 0.75, 1].map((u) => lie(u, 0).y);
      for (let i = 1; i < dive.length; i++) expect(dive[i], 'the dive only goes down').toBeLessThanOrEqual(dive[i - 1] + 1e-9); // standing to flat, smoothly
      expect(lie(0, 0).y).toBeCloseTo(stood.y, 3);
    } finally { delete LATE_POSES.belly; }
  });
  it('holds still in reduced motion (no lean, no tail stream) and goes over the wire as itself', () => {
    LATE_POSES.belly = poseBelly;
    try {
      const at = (t) => { const cat = buildCat('tabby'); cat.userData.bellyLean = 1; animateCat(cat, 'belly', t, 0, true); const { body, tailPivots } = cat.userData.parts; return JSON.stringify([body.rotation.z, tailPivots.map((p) => p.rotation.y)]); };
      expect(at(0.2)).toBe(at(3.7));
      expect(JSON.parse(at(1))[0]).toBe(0);
    } finally { delete LATE_POSES.belly; }
    expect(wirePose('belly')).toBe('belly'); // the partner in the same place (its stage is in too) sees her flat on the ice; a build without the pose stands her up
  });
  it('is never in the start-up bundle: only the slide stage and the dispatcher name it', () => {
    expect(readSource('src/cat/animator.js')).not.toMatch(/bellypose/);
    expect(readSource('src/cat/posestates.js')).not.toMatch(/from '\.\/bellypose/);
  });
});

describe('Aurora Ice Bay slice 2: sliding on a walk', () => {
  it('offers "Slide down the ice" at the start mark and nowhere else, and the press starts the slide', () => {
    const r = rig();
    r.cat.position.set(0, 0, 29);
    r.tick();
    expect(r.slide.promptAt(r.cat.position)).toBeNull();
    r.cat.position.set(SP.SLIDE_PATH[0].x, 0, SP.SLIDE_PATH[0].z + 1);
    expect(r.press()).toEqual({ line: 'Slide down the ice', kind: 'on' });
    r.tick();
    expect(r.slide.riding).toBe(true);
    expect(r.session.perched).toMatchObject({ pose: 'belly' }); // the walk draws her lying down
    expect(r.session.fair.riding).toEqual({ id: 'aurora-slide' }); // the partner can see she rides
    expect(r.slide.promptAt({ x: 0, y: 0, z: 0 })).toBe('Hop off'); // anywhere
  });
  it('dives, glides on the groove with the stick leaning her, answers each gate, and ends at the finish with a cheer and a hop off', () => {
    const r = rig();
    const said = [];
    const un = bus.on('discovery', (d) => said.push(d.label));
    r.press(); r.tick();
    expect(r.cat.userData.bellyU).toBeLessThan(1); // diving
    r.tick(10);
    expect(r.cat.userData.bellyU).toBe(1); // flat
    r.player.push(1, 0);
    let t = 0, maxLat = 0;
    while (r.slide.riding && t < 20 * 30) { r.tick(); t++; maxLat = Math.max(maxLat, Math.abs(r.slide.state.lat)); }
    expect(t / 30).toBeLessThan(16);
    expect(maxLat).toBeGreaterThan(0.5); // the stick leaned her
    expect(r.chimes).toHaveLength(6); // every gate chimed ...
    expect(r.bursts).toHaveLength(6); // ... and puffed gold
    expect(r.bursts.every((b) => b[1] === 0xffcc4a)).toBe(true);
    expect(said.some((l) => l.includes('Wheee'))).toBe(true);
    r.tick(90); // the hop off lands
    expect(r.slide.mode).toBe('waiting');
    expect(r.session.perched).toBeNull();
    expect(r.session.fair.riding).toBeNull();
    expect(SP.HOP_SPOTS.some((s) => Math.hypot(s.x - r.cat.position.x, s.z - r.cat.position.z) < 0.01)).toBe(true); // set down on a free spot
    un?.();
  });
  it('lets her hop off anywhere on the run, onto a free spot, and hands the walk\'s own fair back while she is not sliding', () => {
    const r = rig();
    expect(r.session.fair.jump()).toBe('orig-jump');
    r.press(); r.tick(41);
    expect(r.slide.riding).toBe(true);
    expect(r.session.fair.jump()).toBe(false); // no hop on the slide
    expect(r.session.fair.pawKind()).toBe('none');
    const spot = r.session.fair.groundSpot(); // a walk that ends here is saved on a free spot
    expect(free(spot.x, spot.z)).toBe(true);
    expect(r.press()).toEqual({ line: 'Hop off', kind: 'off' });
    r.tick(90);
    expect(r.slide.mode).toBe('waiting');
    expect(r.session.perched).toBeNull();
    expect(free(r.cat.position.x, r.cat.position.z)).toBe(true);
    expect(r.session.fair.jump()).toBe('orig-jump');
  });
  it('sets her down and puts the walk\'s fair back when the walk ends mid-slide', () => {
    const r = rig();
    r.press(); r.tick(40);
    r.slide.dispose();
    expect(r.session.perched).toBeNull();
    expect(r.session.fair).toBe(r.origFair);
  });
  it('gives no puff in reduced motion, never touches the save, and never reaches for a clock or a random number', () => {
    const r = rig({ reducedMotion: true });
    r.press(); r.tick(300);
    expect(r.bursts).toHaveLength(0);
    expect(r.chimes.length).toBeGreaterThan(0);
    const src = readSource('src/world/auroraslidelive.js') + readSource('src/world/auroraslideplan.js');
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(src).not.toMatch(/recordSighting|localStorage|saveGame|progression/);
  });
});

describe('Aurora Ice Bay slice 2: the seams', () => {
  it('lives in the place through its stage: the life answers the button, and is quiet without the stage', () => {
    expect(typeof AST.c?.slide).toBe('function');
    const area = build(new THREE.Scene());
    const life = area.life({ reducedMotion: false });
    const cat = { x: SP.SLIDE_PATH[0].x, y: 0, z: SP.SLIDE_PATH[0].z };
    expect(life.promptAt(cat)).toBe('Slide down the ice');
    expect(life.interact()).toBe('on');
    life.dispose();
    const saved = AST.c;
    try {
      delete AST.c;
      const bare = build(new THREE.Scene()).life({});
      expect(bare.promptAt(cat)).toBeNull();
      expect(bare.interact()).toBeNull();
      expect(() => { bare.update(0.03, 0, cat, null, null); bare.dispose(); }).not.toThrow();
    } finally { AST.c = saved; }
  });
  it('words the slide plainly in both word sets, with no series word and no banned word', () => {
    const keys = Object.values(SP.SLIDE_KEYS);
    const plain = keys.map((k) => phrase(k));
    expect(plain.every((l, i) => typeof l === 'string' && l.length > 0 && l !== keys[i])).toBe(true);
    withOffWords(() => {
      expect(keys.map((k) => phrase(k))).toEqual(plain);
      for (const l of plain) expect(bannedIn(l), l).toBeNull();
    });
  });
});

// ---- slice 3: the colony, Fizz, the seal pup and the lookout's lights ------------------------------------------------------------------------
const CP = await import('../src/world/auroracolonyplan.js');
const { createColony } = await import('../src/world/auroracolony.js');

/** The colony beside a fake slide whose run count the test sets. */
function colonyRig({ reducedMotion = false } = {}) {
  const scene = new THREE.Scene();
  scene.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial()), { name: 'aurorab:sky' }));
  const slide = { runs: 0 };
  const said = [], bursts = [], chimes = [];
  const un = bus.on('discovery', (d) => said.push(d.label));
  const colony = createColony({ scene, slide, reducedMotion, audio: { chime: () => chimes.push(1) } });
  const session = { fx: { burst: (at, color, n) => bursts.push([at.x, color, n]) } };
  const far = { x: 0, y: 0, z: 29 };
  const tick = (secs, at = far) => { for (let i = 0; i < Math.round(secs * 30); i++) colony.frame(DT, 0, at, null, session); };
  return { scene, slide, colony, said, bursts, chimes, tick, far, done: () => { colony.dispose(); un?.(); } };
}

describe('Aurora Ice Bay slice 3: the colony\'s plan', () => {
  it('stands twelve penguins and Fizz inside the bounds, the line and Fizz off the groove, the others on their ledges', () => {
    expect(CP.COLONY_COUNT).toBe(12);
    expect(CP.LEDGE_SPOTS).toHaveLength(8);
    expect(CP.QUEUE).toHaveLength(4);
    for (const s of [...CP.LEDGE_SPOTS, ...CP.QUEUE, ...CP.LANDING, CP.FIZZ.home, CP.FIZZ.lip]) expect(inside(s.x, s.z, 1), `${s.x},${s.z}`).toBe(true);
    for (const s of [...CP.QUEUE, CP.FIZZ.home]) expect(P.slideGap(s.x, s.z), 'waits off the groove').toBeGreaterThan(0.3);
    for (const s of CP.LEDGE_SPOTS) expect(P.LEDGES.some((k) => Math.hypot(k.x - s.x, k.z - s.z) < k.r * 0.5), 'on its ledge').toBe(true);
  });
  it('puts the pup on a floe she can walk to and the lights\' place in front of the bench, both reachable', () => {
    const reach = walkable();
    expect(P.FLOES.some((f) => Math.hypot(f.x - CP.PUP.x, f.z - CP.PUP.z) < f.r)).toBe(true);
    expect(reach(CP.PUP.x, CP.PUP.z + 1.5)).toBe(true);
    expect(free(CP.LIGHTS.x, CP.LIGHTS.z)).toBe(true);
    expect(reach(CP.LIGHTS.x, CP.LIGHTS.z)).toBe(true);
    expect(CP.LIGHTS.hold).toBe(90);
  });
  it('brings Fizz\'s four beats in order and keeps the fourth from then on, with a point on the groove at every distance', () => {
    expect([1, 2, 3, 4, 5, 9].map((r) => CP.beatFor(r).fizz)).toEqual(['watch', 'lip', 'tumble', 'full', 'full', 'full']);
    expect(CP.beatFor(0).fizz).toBe('watch');
    const a = CP.slideAt(0), z = CP.slideAt(1e6);
    expect([a.x, a.z]).toEqual([...P.SLIDE[0]]);
    expect([z.x, z.z]).toEqual([...P.SLIDE[P.SLIDE.length - 1]]);
    for (let s = 0; s <= CP.SLIDE_END; s += 2) expect(P.slideGap(CP.slideAt(s).x, CP.slideAt(s).z)).toBeLessThan(0);
  });
  it('has plain lines in both word sets, none a series word or a banned one, and is plain data (no clock, no random number)', () => {
    const keys = Object.values(CP.COLONY_KEYS);
    const plain = keys.map((k) => phrase(k));
    expect(plain.every((l, i) => typeof l === 'string' && l.length > 0 && l !== keys[i])).toBe(true);
    withOffWords(() => {
      expect(keys.map((k) => phrase(k))).toEqual(plain);
      for (const l of plain) expect(bannedIn(l), l).toBeNull();
    });
    expect(readSource('src/world/auroracolonyplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Aurora Ice Bay slice 3: the colony on a walk', () => {
  it('draws the colony as one instanced mesh and the pup as one more, a few thousand triangles in all', () => {
    const r = colonyRig();
    const birds = r.scene.getObjectByName('aurorad:penguins'), pup = r.scene.getObjectByName('aurorad:pup');
    expect(birds.count).toBe(12); // (Fizz is a lighter chick of her own)
    expect(r.scene.getObjectByName('aurorad:fizz')).toBeDefined();
    expect(birds.castShadow).toBe(false);
    const tris = (m) => m.geometry.attributes.position.count / 3;
    expect(tris(birds) * 13 + tris(pup)).toBeLessThan(6000);
    r.done();
  });
  it('slides the colony\'s four in a line on her first run while Fizz only watches, then home again', () => {
    const r = colonyRig();
    r.tick(1);
    r.slide.runs = 1;
    r.tick(CP.BEAT_DELAY + 1);
    expect(r.said.some((l) => l.includes('Fizz just watches'))).toBe(true);
    const line = r.colony.actors.filter((a) => a.line);
    r.tick(3);
    const sliding = line.filter((a) => a.state === 'slide');
    expect(sliding.length).toBeGreaterThan(0);
    for (const a of sliding) { expect(P.slideGap(a.x, a.z), 'on the groove').toBeLessThan(0); expect(a.lie).toBeGreaterThan(0.5); }
    const fizz = r.colony.actors[r.colony.actors.length - 1];
    expect(fizz.state).toBe('home');
    r.tick(14);
    expect(line.every((a) => a.state === 'landed' || a.state === 'leave'), 'the line comes to rest at the finish').toBe(true);
    for (const a of line.filter((x) => x.state === 'landed')) expect(Math.hypot(a.x - P.COLONY.x, a.z - P.COLONY.z)).toBeLessThan(P.COLONY.r + 3);
    r.tick(CP.STAND_FOR + 6);
    expect(line.every((a) => a.state === 'home')).toBe(true);
    expect(line.every((a, i) => a.x === CP.QUEUE[i].x && a.z === CP.QUEUE[i].z)).toBe(true);
    r.done();
  });
  it('runs Fizz\'s story: run 2 she shuffles to the edge, run 3 she slides a little way and tumbles, run 4 she slides all the way, last, with a chime and a puff', () => {
    const r = colonyRig();
    const fizz = r.colony.actors[r.colony.actors.length - 1];
    r.slide.runs = 1; r.tick(CP.BEAT_DELAY + 40); r.tick(CP.STAND_FOR + 6);
    r.slide.runs = 2; r.tick(CP.BEAT_DELAY + 3.5);
    expect(['walk', 'perch']).toContain(fizz.state);
    expect(r.said.some((l) => l.includes('shuffles'))).toBe(true);
    r.tick(30);
    r.slide.runs = 3;
    let tumbled = false, far = 0;
    for (let i = 0; i < 30 * 40; i++) { r.tick(1 / 30); if (fizz.state === 'tumble') tumbled = true; far = Math.max(far, fizz.s); }
    expect(tumbled).toBe(true);
    expect(far).toBeLessThan(CP.FIZZ.tumbleAt + 1);
    expect(r.said.some((l) => l.includes('tumbles softly'))).toBe(true);
    r.tick(20);
    expect(fizz.state).toBe('home'); // and she is back by the banner
    const chimes0 = r.chimes.length;
    r.slide.runs = 4;
    const order = [];
    for (let i = 0; i < 30 * 50; i++) { r.tick(1 / 30); for (const a of r.colony.actors) if (a.state === 'landed' && !order.includes(a)) order.push(a); }
    expect(order[order.length - 1]).toBe(fizz); // last in the line
    expect(r.chimes.length).toBe(chimes0 + 1);
    expect(r.said.some((l) => l.includes('all the way'))).toBe(true);
    expect(r.bursts.some((b) => b[1] === 0xffffff)).toBe(true);
    r.done();
  });
  it('says what to press for the pup and the lights, answers each press in the world, and answers nothing far away', () => {
    const r = colonyRig();
    expect(r.colony.promptAt(r.far)).toBeNull();
    const pupAt = { x: CP.PUP.x, y: 0, z: CP.PUP.z + 1.5 };
    expect(r.colony.promptAt(pupAt)).toBe('Say hello to the seal pup');
    expect(r.colony.interact()).toBe('pup');
    const pup = r.scene.getObjectByName('aurorad:pup');
    r.tick(0.3, pupAt);
    expect(r.said.some((l) => l.includes('seal pup flaps'))).toBe(true);
    expect(r.bursts.length).toBeGreaterThan(0);
    expect(Math.abs(pup.rotation.z)).toBeGreaterThan(0);
    r.tick(2, pupAt);
    expect(pup.rotation.z).toBe(0);
    const bench = { x: CP.LIGHTS.x, y: 0, z: CP.LIGHTS.z };
    expect(r.colony.promptAt(bench)).toBe('Watch the northern lights');
    expect(r.colony.interact()).toBe('lights');
    r.tick(0.2, bench);
    expect(r.said.some((l) => l.includes('sky glows'))).toBe(true);
    expect(r.colony.promptAt(bench)).toBeNull(); // the show is on
    r.done();
  });
  it('holds the northern lights for 90 s: rose and brighter, eased in and out, then the sky is as it was', () => {
    const r = colonyRig();
    const sky = r.scene.getObjectByName('aurorab:sky'), rose = r.scene.getObjectByName('aurorad:rose');
    const bench = { x: CP.LIGHTS.x, y: 0, z: CP.LIGHTS.z };
    expect(rose.visible).toBe(false);
    r.colony.promptAt(bench); r.colony.interact();
    r.tick(1, bench);
    const early = rose.material.opacity;
    expect(early).toBeGreaterThan(0);
    r.tick(5, bench);
    expect(rose.material.opacity).toBeGreaterThan(early); // eased in
    expect(rose.material.opacity).toBeCloseTo(CP.LIGHTS.rose, 2);
    expect(sky.material.color.r).toBeCloseTo(CP.LIGHTS.brighten, 3);
    r.tick(CP.LIGHTS.hold - 10, bench);
    expect(rose.visible).toBe(true);
    r.tick(CP.LIGHTS.fadeOut + 6, bench);
    expect(rose.visible).toBe(false);
    expect(sky.material.color.r).toBe(1);
    expect(r.colony.promptAt(bench)).toBe('Watch the northern lights'); // and it can be watched again
    r.done();
  });
  it('in reduced motion: no puff, no tumble, no easing, and the colony still slides and Fizz still gets there', () => {
    const r = colonyRig({ reducedMotion: true });
    const fizz = r.colony.actors[r.colony.actors.length - 1];
    r.slide.runs = 4;
    r.tick(CP.BEAT_DELAY + 40);
    expect(r.said.some((l) => l.includes('all the way'))).toBe(true);
    expect(r.bursts).toHaveLength(0);
    expect(fizz.roll).toBe(0);
    const pupAt = { x: CP.PUP.x, y: 0, z: CP.PUP.z + 1.5 };
    r.colony.promptAt(pupAt); r.colony.interact(); r.tick(0.5, pupAt);
    expect(r.scene.getObjectByName('aurorad:pup').rotation.z).toBe(0);
    expect(r.bursts).toHaveLength(0);
    r.done();
  });
  it('never saves, never reaches for a clock or a random number, and takes its pieces away when the walk ends', () => {
    const src = readSource('src/world/auroracolony.js') + readSource('src/world/aurorastaged.js') + readSource('src/world/auroracolonywords.js');
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(src).not.toMatch(/recordSighting|localStorage|saveGame|progression|sessionStorage/);
    const r = colonyRig();
    r.done();
    expect(r.scene.getObjectByName('aurorad:penguins')).toBeUndefined();
    expect(r.scene.getObjectByName('aurorad:pup')).toBeUndefined();
    expect(r.scene.getObjectByName('aurorad:rose')).toBeUndefined();
    expect(r.scene.getObjectByName('aurorad:fizz')).toBeUndefined();
  });
});

describe('Aurora Ice Bay slice 3: the seams', () => {
  it('is its own lazy stage, in the place\'s life with the slide, the slide first for the one button', () => {
    expect(typeof AST.d?.life).toBe('function');
    const area = build(new THREE.Scene());
    const life = area.life({ reducedMotion: false });
    const start = { x: SP.SLIDE_PATH[0].x, y: 0, z: SP.SLIDE_PATH[0].z };
    expect(life.promptAt(start)).toBe('Slide down the ice');
    expect(life.interact()).toBe('on');
    expect(life.promptAt({ x: CP.PUP.x, y: 0, z: CP.PUP.z + 1.5 })).toBe('Say hello to the seal pup');
    expect(life.interact()).toBe('pup');
    expect(life.promptAt({ x: 0, y: 0, z: 29 })).toBeNull();
    expect(life.interact()).toBeNull();
    expect(() => { life.update(0.03, 0, start, null, null); life.dispose(); }).not.toThrow();
    const saved = AST.d;
    try {
      delete AST.d;
      const bare = build(new THREE.Scene()).life({});
      expect(bare.promptAt(start)).toBe('Slide down the ice');
      expect(() => { bare.update(0.03, 0, start, null, null); bare.dispose(); }).not.toThrow();
    } finally { AST.d = saved; }
  });
});

describe('Aurora Ice Bay beauty pass: rock and bark (aurorarockbark.js)', () => {
  const RB = async () => await import('../src/world/aurorarockbark.js');
  it('is the same every time, inside the place, with a capped count', async () => {
    const M = await RB();
    const plan = M.rockBarkPlan();
    expect(JSON.stringify(M.rockBarkPlan())).toBe(JSON.stringify(plan));
    expect(plan.length).toBeGreaterThan(60); // fewer and larger: 13 outcrops in 8 uneven groups, not a brick wall
    expect(M.planTris(plan)).toBeLessThanOrEqual(M.RB.maxTris);
    for (const p of plan) expect(inside(p.x, p.z, -3), `${p.t} ${p.x},${p.z}`).toBe(true);
    expect(readSource('src/world/aurorarockbark.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('puts the rock on the ridge boulders and round the cave, never on a trail or in the cave mouth', async () => {
    const M = await RB();
    const rocks = M.rockBarkPlan().filter((p) => p.seed >= 30 && p.t !== 'sleeve' && p.t !== 'ring');
    expect(rocks.length).toBeGreaterThan(40);
    for (const p of rocks) {
      if (p.seed >= 200) expect(P.ridge().some((k) => Math.hypot(k.x - p.x, k.z - p.z) < k.r * 1.5), `${p.x},${p.z} stands at a ridge boulder`).toBe(true);
      if (p.seed < 80) expect(Math.hypot(p.x - P.CAVE.x, p.z - (P.CAVE.z + 1)) > 2.4 || p.y > 0.5, `${p.x},${p.z} leaves the cave mouth open`).toBe(true);
      if (p.seed >= 200 || (p.seed >= 30 && p.seed < 80)) expect(P.pathGap(p.x, p.z), `${p.x},${p.z} is off the trails`).toBeGreaterThan(0.3);
    }
  });
  it('draws one mesh, about half on the low rung, none on the bare one, and the colliders are untouched', async () => {
    const M = await RB();
    const full = new THREE.Scene(), low = new THREE.Scene(), bare = new THREE.Scene();
    const a = M.createRockBark({ scene: full }), b = M.createRockBark({ scene: low, tier: { name: 'low' } }), c = M.createRockBark({ scene: bare, tier: { bare: true } });
    const tris = (/** @type {THREE.Scene} */ s) => s.children.reduce((n, o) => n + (/** @type {THREE.Mesh} */ (o).geometry?.attributes.position.count ?? 0) / 3, 0);
    expect(full.children).toHaveLength(1);
    expect(tris(full)).toBeLessThanOrEqual(2500);
    expect(tris(low)).toBeLessThanOrEqual(tris(full) * 0.6);
    expect(tris(low)).toBeGreaterThan(tris(full) * 0.3);
    expect(bare.children).toHaveLength(0);
    expect(withLively()).toEqual(build(new THREE.Scene()).colliders);
    a.dispose(); b.dispose(); c.dispose();
    expect(full.children).toHaveLength(0);
  });
  it('holds one still picture: the same geometry twice, no clock', async () => {
    const M = await RB();
    const pos = () => Array.from(M.rockBarkGeometry(M.rockBarkPlan()).attributes.position.array.slice(0, 600));
    expect(pos()).toEqual(pos());
  });
});

describe('Aurora Ice Bay beauty pass: landmark and walls (aurorawalls.js)', () => {
  const WL = async () => await import('../src/world/aurorawalls.js');
  it('is the same every time, inside the place, with a capped count, no clock', async () => {
    const M = await WL();
    const plan = M.wallsPlan();
    expect(JSON.stringify(M.wallsPlan())).toBe(JSON.stringify(plan));
    expect(plan.length).toBeGreaterThan(80); // round two took the lookout boards away (the count was over 100 with them)
    expect(M.planTris(plan)).toBeLessThanOrEqual(M.WALLS.maxTris);
    for (const p of plan) expect(inside(p.x, p.z, -3), `${p.t} ${p.x},${p.z}`).toBe(true);
    expect(readSource('src/world/aurorawalls.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('stands off the trails (the lookout deck and its lamp are where its trail ends) and leaves the cave mouth open', async () => {
    const M = await WL();
    for (const p of M.wallsPlan()) {
      if (p.seed < 500) expect(P.pathGap(p.x, p.z), `${p.t} ${p.x},${p.z} is off the trails`).toBeGreaterThan(0);
      if (p.seed >= 300 && p.seed < 350) expect(Math.hypot(p.x - P.CAVE.x, p.y - 0.02) >= P.CAVE.mouth - 0.1, `frame block ${p.seed} stays outside the opening`).toBe(true);
    }
  });
  it('draws one mesh, about half on the low rung, none on the bare one, and the colliders are untouched', async () => {
    const M = await WL();
    const full = new THREE.Scene(), low = new THREE.Scene(), bare = new THREE.Scene();
    const a = M.createWalls({ scene: full }), b = M.createWalls({ scene: low, tier: { name: 'low' } }), c = M.createWalls({ scene: bare, tier: { bare: true } });
    const count = (/** @type {THREE.Scene} */ s) => s.children.reduce((n, o) => n + (/** @type {THREE.Mesh} */ (o).geometry?.attributes.position.count ?? 0) / 3, 0);
    expect(full.children).toHaveLength(1);
    expect(count(full)).toBeLessThanOrEqual(1500);
    expect(count(low)).toBeLessThanOrEqual(count(full) * 0.6);
    expect(count(low)).toBeGreaterThan(count(full) * 0.3);
    expect(bare.children).toHaveLength(0);
    expect(withLively()).toEqual(build(new THREE.Scene()).colliders);
    a.dispose(); b.dispose(); c.dispose();
    expect(full.children).toHaveLength(0);
  });
  it('holds one still picture: the same geometry twice, the same with reduced motion', async () => {
    const M = await WL();
    const pos = () => Array.from(M.wallsGeometry(M.wallsPlan()).attributes.position.array.slice(0, 600));
    expect(pos()).toEqual(pos());
    const s1 = new THREE.Scene(), s2 = new THREE.Scene();
    const m1 = M.createWalls({ scene: s1, reducedMotion: true }), m2 = M.createWalls({ scene: s2, reducedMotion: false });
    expect(Array.from(m1.mesh.geometry.attributes.position.array)).toEqual(Array.from(m2.mesh.geometry.attributes.position.array));
    m1.dispose(); m2.dispose();
  });
});

// ---- beauty pass: the ice cave's icicles drip (auroradrips.js) ---------------------------------------------------------------------------
const DR = await import('../src/world/auroradrips.js');
const tris = (m) => m.geometry.attributes.position.count / 3;
const posOf = (m) => Array.from(m.geometry.attributes.position.array);
const lifeWith = (tier, reducedMotion = false) => {
  const scene = new THREE.Scene();
  const life = build(scene).life({ reducedMotion, tier });
  return { scene, life, mesh: scene.getObjectByName('aurorab:drips') };
};

describe('Aurora Ice Bay beauty pass: the icicles drip', () => {
  it('hangs the drips from the drawn icicles, in the cave mouth, clear of every collider, the same every build', () => {
    const a = DR.icicleSpecs(), b = DR.icicleSpecs();
    expect(a).toEqual(b);
    expect(a).toHaveLength(7);
    const picks = DR.DRIP_ORDER.map((i) => a[i]);
    expect(picks.length).toBeGreaterThanOrEqual(3);
    expect(picks.length).toBeLessThanOrEqual(4);
    expect(new Set(DR.DRIP_ORDER).size).toBe(DR.DRIP_ORDER.length);
    for (const p of picks) {
      expect(Math.abs(p.x - P.CAVE.x)).toBeLessThanOrEqual(P.CAVE.r);
      expect(Math.abs(p.z - P.CAVE.z)).toBeLessThan(2);
      expect(p.tip).toBeGreaterThan(0.5);
      expect(inside(p.x, p.z, 1)).toBe(true);
      expect(P.auroraColliders().every((c) => Math.hypot(c.x - p.x, c.z - p.z) >= c.r - 0.001), 'not inside a collider').toBe(true);
    }
  });
  it('runs one drip at a time, grows, falls and splashes, and stays calm (no icicle moves)', () => {
    expect(DR.dripAt(0.1, 1.5).size).toBeGreaterThan(0);
    expect(DR.dripAt(0.1, 1.5).size).toBeLessThan(DR.dripAt(0.7, 1.5).size);
    expect(DR.dripAt(0.9, 1.5).fall).toBeGreaterThan(0);
    expect(DR.dripAt(1.5, 1.5).splash).toBeGreaterThanOrEqual(0);
    expect(DR.dripAt(DR.SLOT, 1.5)).toEqual({ size: 0, fall: -1, splash: -1 });
    const { scene, life, mesh } = lifeWith(null);
    const before = scene.children.filter((c) => c.name.startsWith('aurorab:') && c !== mesh).map((c) => posOf(c).length);
    let alive = 0;
    for (let i = 0; i < 30 * 14; i++) { life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null); if (posOf(mesh).some((v, j) => j % 3 === 1 && v > 0.1)) alive++; }
    expect(alive).toBeGreaterThan(30);
    expect(scene.children.filter((c) => c.name.startsWith('aurorab:') && c !== mesh).map((c) => posOf(c).length)).toEqual(before);
    // never two drops falling at once: at any frame only one slot is past its bead
    for (let i = 0; i < 30 * 14; i++) {
      life.update(1 / 30, 0, { x: 0, y: 0, z: 29 }, null, null);
      const p = posOf(mesh), per = p.length / DR.DRIP_ORDER.length, live = DR.DRIP_ORDER.filter((_, k) => p.slice(k * per, k * per + 144).some((v, j) => j % 3 === 1 && v !== 0 && v < DR.icicleSpecs()[DR.DRIP_ORDER[k]].tip - 0.2));
      expect(live.length).toBeLessThanOrEqual(1);
    }
    life.dispose();
    expect(scene.getObjectByName('aurorab:drips')).toBeUndefined();
  });
  it('is one non-casting mesh, no light, no collider, at most 24 flecks, and adds no more than a few hundred triangles', () => {
    const base = new THREE.Scene();
    const area = build(base);
    const lights = () => { let n = 0; base.traverse((o) => { if (o.isLight) n++; }); return n; };
    const lightsBefore = lights(), collBefore = P.auroraColliders().length;
    const life = area.life({ reducedMotion: false });
    const drips = base.children.filter((c) => c.name === 'aurorab:drips');
    expect(drips).toHaveLength(1);
    expect(drips[0].isMesh).toBe(true);
    expect(drips[0].castShadow).toBe(false);
    expect(lights()).toBe(lightsBefore);
    expect(P.auroraColliders()).toHaveLength(collBefore);
    expect(tris(drips[0])).toBeLessThan(200);
    const budget = DR.dripBudget(null);
    expect(budget.drips * budget.flecks).toBeLessThanOrEqual(24);
    life.dispose();
  });
  it('gives LOW about half, LITE and bare none, and reduced motion the same frame every time', () => {
    const full = DR.dripBudget(null), low = DR.dripBudget({ name: 'low' });
    expect(DR.dripBudget({ shadows: false })).toEqual(low);
    expect(DR.dripBudget({ rung: 3 })).toEqual(low);
    expect(low.drips * low.flecks).toBeLessThanOrEqual(12);
    expect(low.drips).toBeLessThanOrEqual(full.drips / 2);
    expect(DR.dripBudget({ bare: true })).toEqual({ drips: 0, flecks: 0 });
    expect(DR.dripBudget({ rung: 7 })).toEqual({ drips: 0, flecks: 0 });
    expect(lifeWith({ bare: true }).mesh).toBeUndefined();
    expect(lifeWith({ rung: 7 }).mesh).toBeUndefined();
    expect(tris(lifeWith({ name: 'low' }).mesh)).toBeLessThanOrEqual(tris(lifeWith(null).mesh) * 0.6);
    const a = lifeWith(null, true), b = lifeWith(null, true);
    for (let i = 0; i < 90; i++) a.life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null);
    expect(posOf(a.mesh)).toEqual(posOf(b.mesh));
    expect(posOf(a.mesh).some((v) => v !== 0)).toBe(true);
    const x = lifeWith(null), y = lifeWith(null);
    for (let i = 0; i < 100; i++) { x.life.update(1 / 30, 0, { x: 0, y: 0, z: 29 }, null, null); y.life.update(1 / 30, 0, { x: 0, y: 0, z: 29 }, null, null); }
    expect(posOf(x.mesh)).toEqual(posOf(y.mesh));
  });
  it('draws no random number and reads no clock', () => {
    const src = readSource('src/world/auroradrips.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date/);
  });
});

// ---- beauty pass: big plants (aurorabigplants.js) ---------------------------------------------------------------------------------------
describe('Aurora Ice Bay beauty pass: big plants (aurorabigplants.js)', () => {
  const BPM = async () => await import('../src/world/aurorabigplants.js');
  it('is the same every time, in its zone, off the trails, with the triangles capped', async () => {
    const M = await BPM();
    const plan = M.bigPlantsPlan();
    expect(JSON.stringify(M.bigPlantsPlan())).toBe(JSON.stringify(plan));
    expect(plan.trees.length).toBeGreaterThanOrEqual(8);
    expect(M.planTris(plan)).toBeLessThanOrEqual(M.BP.maxTris);
    for (const p of plan.trees) {
      expect(inside(p.x, p.z, 4), `${p.x},${p.z} is inside the place`).toBe(true);
      expect(P.pathGap(p.x, p.z), `${p.x},${p.z} is off the trails`).toBeGreaterThan(2);
      expect(p.scale).toBeGreaterThan(0.4);
      // second round: nothing by the penguin colony, the ledges or the sea side; the groups stand on the inland (south) half, where the arrival trail comes in
      expect(Math.hypot(p.x - P.COLONY.x, p.z - P.COLONY.z), 'far from the colony').toBeGreaterThan(12);
      expect(p.z, 'inland of the crossroads, never on the sea side').toBeGreaterThan(P.CROSS.z + 4);
      expect(Math.hypot(p.x - P.SLIDE_START.x, p.z - P.SLIDE_START.z), 'clear of the slide start').toBeGreaterThan(8);
      expect(Math.hypot(p.x - -5, p.z - 29.5), 'the Snowville signpost stays in plain view').toBeGreaterThan(5);
    }
    expect(new Set(plan.trees.map((t) => t.scale.toFixed(2))).size, 'sizes differ').toBe(plan.trees.length);
    // two natural groups of uneven size and age: east and west of the arrival trail, tall and small together
    const east = plan.trees.filter((t) => t.x > 0), west = plan.trees.filter((t) => t.x < 0);
    expect(east.length).not.toBe(west.length);
    for (const g of [east, west]) expect(Math.max(...g.map((t) => t.scale)) / Math.min(...g.map((t) => t.scale)), 'old and young').toBeGreaterThan(2.5);
    expect(readSource('src/world/aurorabigplants.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('gives every trunk a collider, leaves every landmark reachable, and keeps the arrival walkable', async () => {
    const M = await BPM();
    const plan = M.bigPlantsPlan();
    const cols = P.auroraColliders();
    for (const p of plan.trees) {
      const c = cols.find((k) => Math.hypot(k.x - p.x, k.z - p.z) < 0.01);
      expect(c, `${p.x},${p.z} has a trunk collider`).toBeTruthy();
      expect(c.r).toBeLessThan(0.7);
      expect(c.r).toBeGreaterThan(0.3);
    }
    expect(withLively()).toEqual(build(new THREE.Scene()).colliders);
    expect(free(P.AURORA_SPAWN.x, P.AURORA_SPAWN.z)).toBe(true);
    const reach = walkable();
    for (const [x, z] of [[P.CROSS.x, P.CROSS.z], [P.SLIDE_START.x, P.SLIDE_START.z], [P.COLONY.x + 2, P.COLONY.z], [P.LOOKOUT.x - 1, P.LOOKOUT.z + 1]]) expect(reach(x, z), `${x},${z}`).toBe(true);
  });
  it('draws one mesh, the same trees on every rung (a trunk collider is never left without its crown), and disposes them', async () => {
    const M = await BPM();
    const full = new THREE.Scene(), low = new THREE.Scene(), bare = new THREE.Scene();
    const a = M.createBigPlants({ scene: full }), b = M.createBigPlants({ scene: low, tier: { name: 'low' } }), c = M.createBigPlants({ scene: bare, tier: { bare: true } });
    const parts = (/** @type {THREE.Scene} */ s) => s.children.flatMap((g) => g.children);
    const count = (/** @type {THREE.Scene} */ s) => parts(s).reduce((n, o) => n + /** @type {THREE.InstancedMesh} */ (o).count, 0);
    expect(parts(full)).toHaveLength(1);
    expect(count(full)).toBe(M.bigPlantsPlan().trees.length);
    expect(count(low)).toBe(count(full));
    expect(count(bare)).toBe(count(full));
    expect(parts(full).every((o) => !o.castShadow && o.children.length === 0)).toBe(true);
    a.update(3, { x: 0, z: 29 }); c.update(3, null); // safe on every rung
    a.dispose(); b.dispose(); c.dispose();
    expect(full.children).toHaveLength(0);
  });
  it('holds one still frame under reduced motion, and the life adds and removes the plants', async () => {
    const M = await BPM();
    const s = new THREE.Scene();
    const p = M.createBigPlants({ scene: s, reducedMotion: true });
    const uni = /** @type {THREE.InstancedMesh} */ (s.children[0].children[0]).material.userData.plantUniforms;
    p.update(1, { x: 0, z: 29 });
    const first = uni.uTime.value;
    p.update(40, { x: 0, z: 29 });
    expect(uni.uTime.value).toBe(first);
    p.dispose();
    const scene = new THREE.Scene();
    const area = build(scene);
    const before = scene.children.length;
    const life = area.life({ reducedMotion: false });
    expect(scene.getObjectByName('natureplant:crown-conifer')).toBeTruthy();
    life.dispose();
    expect(scene.getObjectByName('natureplant:crown-conifer')).toBeFalsy();
    expect(scene.children.length).toBe(before);
  });
});

// ---- beauty pass: birds (aurorabirds.js; no insects: none live on polar snow) ----------------------------------------------------------
const AB = await import('../src/world/aurorabirds.js');
const birdLife = (tier, reducedMotion = false) => {
  const scene = new THREE.Scene();
  const life = build(scene).life({ reducedMotion, tier });
  return { scene, life, mesh: scene.getObjectByName('aurora:birds:mesh') };
};
describe('Aurora Ice Bay beauty pass: birds', () => {
  it('places three birds inside the place, off the trails and every collider, the same every time', () => {
    expect(AB.AURORA_BIRDS).toHaveLength(3);
    for (const b of AB.AURORA_BIRDS) {
      expect(inside(b.x, b.z, 3)).toBe(true);
      if (b.kind !== 'soarer') expect(P.pathGap(b.x, b.z)).toBeGreaterThan(1); // (a petrel flies overhead)
      expect(P.auroraColliders().every((c) => Math.hypot(c.x - b.x, c.z - b.z) >= c.r), 'not inside a collider').toBe(true);
      expect(AB.openSnow(b.x, b.z) || b.kind === 'soarer').toBe(true);
    }
    const a = birdLife(null), b = birdLife(null);
    for (let i = 0; i < 90; i++) { a.life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null); b.life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null); }
    expect(posOf(a.mesh)).toEqual(posOf(b.mesh));
    for (const k of posOf(a.mesh)) expect(Number.isFinite(k)).toBe(true);
  });
  it('is one non-casting mesh, no light, no new collider, at most 2,500 triangles, and the walk clock moves it', () => {
    const base = new THREE.Scene();
    const area = build(base);
    const lights = () => { let n = 0; base.traverse((o) => { if (o.isLight) n++; }); return n; };
    const lightsBefore = lights(), collBefore = P.auroraColliders().length;
    const life = area.life({ reducedMotion: false });
    const mesh = base.getObjectByName('aurora:birds:mesh');
    expect(mesh.isMesh).toBe(true);
    expect(mesh.castShadow).toBe(false);
    expect(lights()).toBe(lightsBefore);
    expect(P.auroraColliders()).toHaveLength(collBefore);
    expect(mesh.geometry.index.count / 3).toBeLessThanOrEqual(2500);
    const before = posOf(mesh);
    life.update(1 / 30, 0.5, { x: 0, y: 0, z: 29 }, null, null);
    life.update(1 / 30, 3, { x: 0, y: 0, z: 29 }, null, null);
    expect(posOf(mesh)).not.toEqual(before);
    life.dispose();
    expect(base.getObjectByName('aurora:birds')).toBeUndefined();
  });
  it('gives LOW at most half, LITE and bare none, and reduced motion one steady frame', () => {
    const n = (m) => m.geometry.index.count / 3;
    const full = n(birdLife(null).mesh), low = n(birdLife({ name: 'low' }).mesh);
    expect(low).toBeLessThanOrEqual(full / 2 + 1);
    expect(birdLife({ rung: 3 }).mesh).toBeDefined();
    expect(birdLife({ bare: true }).mesh).toBeUndefined();
    expect(birdLife({ rung: 7 }).mesh).toBeUndefined();
    const s = birdLife(null, true), at = posOf(s.mesh);
    for (let i = 0; i < 60; i++) s.life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null);
    expect(posOf(s.mesh)).toEqual(at);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/aurorabirds.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date/);
  });
});

// ---- beauty pass: the ground (auroraground.js): pack-ice plates (the snow and the trails are as on main) -----------------------
const GR = await import('../src/world/auroraground.js');
const groundOf = (tier, reducedMotion = false) => {
  const scene = new THREE.Scene();
  const life = build(scene).life({ reducedMotion, tier });
  const meshes = ['aurorag:ice'].map((n) => scene.getObjectByName(n)).filter(Boolean);
  return { scene, life, meshes, tris: meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0) };
};

describe('Aurora Ice Bay beauty pass: the ground', () => {
  it('places the same spots every time, inside the walk, clear of the trails, the groove, every collider and the landmarks', () => {
    const a = GR.groundSpots(), b = GR.groundSpots();
    expect(a).toEqual(b);
    expect(a.plates.length).toBeGreaterThanOrEqual(12);
    for (const [kind, list] of Object.entries(a)) {
      for (const s of list) {
        const r = Math.max(s.rx ?? 0, s.rz ?? 0) * 0.7;
        expect(inside(s.x, s.z, 2), `${kind} at ${s.x},${s.z} in the walk`).toBe(true);
        expect(P.pathGap(s.x, s.z), `${kind} off the trails`).toBeGreaterThan(r);
        expect(P.slideGap(s.x, s.z), `${kind} off the groove`).toBeGreaterThan(r);
        expect(P.auroraColliders().every((c) => Math.hypot(c.x - s.x, c.z - s.z) >= c.r + r), `${kind} off every collider`).toBe(true);
      }
    }
    for (const s of a.plates) expect(P.onIce(s.x, s.z), 'plates lie on the ice').toBe(true);
  });
  it('is one merged lit mesh, no light, no collider, no shadow caster, under 2,500 triangles', () => {
    const base = new THREE.Scene();
    const area = build(base);
    const lights = () => { let n = 0; base.traverse((o) => { if (o.isLight) n++; }); return n; };
    const lightsBefore = lights(), collBefore = P.auroraColliders().length;
    const life = area.life({ reducedMotion: false });
    const meshes = base.children.filter((c) => c.name.startsWith('aurorag:'));
    expect(meshes.map((m) => m.name).sort()).toEqual(['aurorag:ice']);
    for (const m of meshes) { expect(m.isMesh).toBe(true); expect(m.castShadow).toBe(false); expect(m.userData.ground, 'not the walk lawn tag').toBeUndefined(); }
    expect(lights()).toBe(lightsBefore);
    expect(P.auroraColliders()).toHaveLength(collBefore);
    const tris = meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
    expect(tris).toBeLessThanOrEqual(GR.GROUND_TRI_CAP);
    expect(tris).toBeGreaterThan(200);
    life.dispose();
    expect(base.children.some((c) => c.name.startsWith('aurorag:'))).toBe(false);
  });
  it('lies on the ground: nothing below it, nothing taller than a plate', () => {
    const g = groundOf(null);
    for (const m of g.meshes) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        expect(p.getY(i)).toBeGreaterThan(0);
        expect(p.getY(i)).toBeLessThan(0.5);
        expect(Number.isFinite(p.getX(i) + p.getZ(i))).toBe(true);
      }
    }
    g.life.dispose();
  });
  it('gives LOW about half, LITE and bare none, and reduced motion the very same still frame', () => {
    expect(GR.groundShare(null)).toBe(1);
    expect(GR.groundShare({ name: 'low' })).toBe(0.5);
    expect(GR.groundShare({ shadows: false })).toBe(0.5);
    expect(GR.groundShare({ rung: 3 })).toBe(0.5);
    expect(GR.groundShare({ bare: true })).toBe(0);
    expect(GR.groundShare({ rung: 7 })).toBe(0);
    expect(groundOf({ bare: true }).meshes).toHaveLength(0);
    expect(groundOf({ rung: 7 }).meshes).toHaveLength(0);
    const full = groundOf(null), low = groundOf({ name: 'low' });
    expect(low.tris).toBeGreaterThan(0);
    expect(low.tris).toBeLessThanOrEqual(full.tris * 0.55);
    const a = groundOf(null, true), b = groundOf(null, false);
    for (let i = 0; i < 60; i++) a.life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null);
    expect(a.meshes.map((m) => Array.from(m.geometry.attributes.position.array))).toEqual(b.meshes.map((m) => Array.from(m.geometry.attributes.position.array)));
    for (const g of [full, low, a, b]) g.life.dispose();
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/auroraground.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date/);
  });
});

// ---- beauty pass: light and colour (aurorashade.js) --------------------------------------------------------------------------------------
describe('Aurora Ice Bay beauty pass: light and colour (aurorashade.js)', () => {
  const SHM = async () => await import('../src/world/aurorashade.js');
  it('is the same every time, inside the place, off the trails, with a capped count', async () => {
    const M = await SHM();
    const plan = M.shadePlan();
    expect(JSON.stringify(M.shadePlan())).toBe(JSON.stringify(plan));
    expect(plan.length).toBeGreaterThan(30);
    expect(M.shadeTris(plan)).toBeLessThanOrEqual(M.SH.maxTris);
    for (const d of plan) expect(inside(d.x, d.z, -3), `${d.x},${d.z}`).toBe(true);
    for (const d of plan) expect(P.pathGap(d.x, d.z), `${d.x},${d.z} is off the trails`).toBeGreaterThan(0);
    for (const d of plan) expect(P.auroraColliders().every((c) => Math.hypot(c.x - d.x, c.z - d.z) > 0.05), `${d.x},${d.z} is not at a collider's middle`).toBe(true);
    expect(readSource('src/world/aurorashade.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('draws one soft round mesh, half on LOW, none on LITE, and the colliders are untouched', async () => {
    const M = await SHM();
    const full = new THREE.Scene(), low = new THREE.Scene(), bare = new THREE.Scene();
    const a = M.createShade({ scene: full }), b = M.createShade({ scene: low, tier: { name: 'low' } }), c = M.createShade({ scene: bare, tier: { bare: true } });
    const t = (/** @type {THREE.Scene} */ s) => s.children.reduce((n, o) => n + (/** @type {THREE.Mesh} */ (o).geometry?.attributes.position.count ?? 0) / 3, 0);
    expect(full.children).toHaveLength(1);
    expect(t(full)).toBeLessThanOrEqual(500);
    expect(t(low)).toBeLessThanOrEqual(t(full) / 2 + 12);
    expect(t(low)).toBeGreaterThan(0);
    expect(bare.children).toHaveLength(0);
    const alpha = a.mesh.geometry.attributes.color;
    expect(alpha.itemSize).toBe(4);
    for (let i = 0; i < alpha.count; i += 3) { expect(alpha.getW(i)).toBeGreaterThan(0); expect(alpha.getW(i)).toBeLessThanOrEqual(0.7); expect(alpha.getW(i + 1)).toBe(0); } // soft: opaque only in the middle, clear at the rim
    expect(withLively()).toEqual(build(new THREE.Scene()).colliders);
    a.dispose(); b.dispose(); c.dispose();
    expect(full.children).toHaveLength(0);
  });
  it('holds one still picture: the same geometry twice, no clock', async () => {
    const M = await SHM();
    const pos = () => Array.from(M.shadeGeometry(M.shadePlan()).attributes.position.array);
    expect(pos()).toEqual(pos());
  });
});

describe('Aurora Ice Bay beauty pass: first view (aurorafirstview.js)', () => {
  const FVM = async () => await import('../src/world/aurorafirstview.js');
  it('is the same every time, inside the place, off the trails and every collider, with the triangles capped', async () => {
    const M = await FVM();
    const plan = M.firstViewPlan();
    expect(JSON.stringify(M.firstViewPlan())).toBe(JSON.stringify(plan));
    const poles = plan.filter((p) => p.kind === 'pole');
    expect(poles.length).toBeGreaterThan(14);
    expect(plan.filter((p) => p.kind === 'cap')).toHaveLength(P.LAMPS.length);
    expect(M.firstViewTris(plan)).toBeLessThanOrEqual(1500);
    for (const p of poles) {
      expect(inside(p.x, p.z, 1), `${p.x},${p.z}`).toBe(true);
      expect(P.pathGap(p.x, p.z), `${p.x},${p.z} is off the trails`).toBeGreaterThan(0.2);
      expect(P.auroraColliders().every((c) => Math.hypot(c.x - p.x, c.z - p.z) > c.r + 0.2), `${p.x},${p.z} is off every collider`).toBe(true);
    }
    expect(withLively()).toEqual(build(new THREE.Scene()).colliders);
    expect(readSource('src/world/aurorafirstview.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('draws one mesh, at most half on LOW, none on LITE, and the geometry is the same twice (nothing moves, so reduced motion is the same picture)', async () => {
    const M = await FVM();
    const full = new THREE.Scene(), low = new THREE.Scene(), bare = new THREE.Scene();
    const a = M.createFirstView({ scene: full }), b = M.createFirstView({ scene: low, tier: { name: 'low' } }), c = M.createFirstView({ scene: bare, tier: { bare: true } });
    const t = (/** @type {THREE.Scene} */ s) => s.children.reduce((n, o) => n + (/** @type {THREE.Mesh} */ (o).geometry?.attributes.position.count ?? 0) / 3, 0);
    expect(full.children).toHaveLength(1);
    expect(t(full)).toBeLessThanOrEqual(1500);
    expect(t(low)).toBeGreaterThan(0);
    expect(t(low)).toBeLessThanOrEqual(t(full) / 2);
    expect(bare.children).toHaveLength(0);
    const pos = () => Array.from(M.firstViewGeometry(M.firstViewPlan()).attributes.position.array);
    expect(pos()).toEqual(pos());
    a.dispose(); b.dispose(); c.dispose();
    expect(full.children).toHaveLength(0);
  });
});

// ---- beauty pass: wind and motion (aurorawind.js: pennants, streamers and a string of bunting) ------------------------------------------
describe('Aurora Ice Bay beauty pass: wind and motion (aurorawind.js)', () => {
  const WM = async () => await import('../src/world/aurorawind.js');
  const windLife = (tier, reducedMotion = false) => {
    const scene = new THREE.Scene();
    const life = build(scene).life({ reducedMotion, tier });
    return { scene, life, mesh: scene.getObjectByName('aurorawind:cloth') };
  };
  it('is the same every time, hangs from places that already stand, with the triangles capped', async () => {
    const M = await WM();
    const plan = M.windPlan();
    expect(JSON.stringify(M.windPlan())).toBe(JSON.stringify(plan));
    expect(plan.length).toBeGreaterThan(10);
    expect(M.windTris(plan)).toBeLessThanOrEqual(M.WD.maxTris);
    for (const p of plan) expect(inside(p.x, p.z, -1), `${p.x},${p.z}`).toBe(true);
    expect(readSource('src/world/aurorawind.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('is one mesh and one draw, adds no collider, half on LOW, none on LITE, and is removed with the life', () => {
    const colliders = JSON.stringify(P.auroraColliders());
    const full = windLife(null), low = windLife({ name: 'low' }), lite = windLife({ rung: 7 }), bare = windLife({ bare: true });
    const tris = (m) => (m ? m.geometry.index.count / 3 : 0);
    expect(tris(full.mesh)).toBeGreaterThan(100);
    expect(tris(full.mesh)).toBeLessThanOrEqual(500);
    expect(tris(low.mesh)).toBeGreaterThan(0);
    expect(tris(low.mesh)).toBeLessThanOrEqual(tris(full.mesh) * 0.75);
    expect(lite.mesh).toBeFalsy();
    expect(bare.mesh).toBeFalsy();
    expect(full.mesh.castShadow).toBe(false);
    expect(full.scene.children.filter((o) => o.isLight)).toHaveLength(0);
    expect(JSON.stringify(P.auroraColliders())).toBe(colliders);
    full.life.dispose();
    expect(full.scene.getObjectByName('aurorawind:cloth')).toBeFalsy();
  });
  it('moves with the walk clock, travels as a gust, and holds one still frame under reduced motion', async () => {
    const M = await WM();
    const live = windLife(null);
    const snap = () => Array.from(live.mesh.geometry.attributes.position.array);
    live.life.update(0.03, 0, null, null, null);
    const a = snap();
    live.life.update(0.03, 2.5, null, null, null);
    expect(snap()).not.toEqual(a);
    live.life.update(0.03, 0, null, null, null);
    expect(snap()).toEqual(a); // a pure function of the clock
    const still = windLife(null, true);
    const s0 = Array.from(still.mesh.geometry.attributes.position.array);
    still.life.update(0.03, 9, null, null, null);
    expect(Array.from(still.mesh.geometry.attributes.position.array)).toEqual(s0);
    expect(M.gustAt(0, 0, 0)).not.toBe(M.gustAt(10, 0, 0)); // the wave travels across the bay
    for (let t = 0; t < 30; t += 0.7) { const g = M.gustAt(3, 5, t); expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); }
  });
  it('lays each bunting flag top edge on the cord (same in a lull and a gust) and has no white finish pennant', async () => {
    const M = await WM();
    const plan = M.windPlan();
    expect(plan.filter((p) => p.kind === 'flag')).toHaveLength(7);
    expect(plan.some((p) => p.kind === 'pennant' && p.len === 1.9)).toBe(false);
    const live = windLife(null);
    const tops = () => {
      const pos = live.mesh.geometry.attributes.position.array, out = [];
      let v = 0;
      for (const p of M.windFor(plan, null)) { if (p.kind === 'flag') out.push(Array.from(pos.slice(v * 3, v * 3 + 6))); v += (p.segs + 1) * 2; }
      return out;
    };
    live.life.update(0.03, 0, null, null, null);
    const a = tops();
    live.life.update(0.03, 2.9, null, null, null);
    expect(tops()).toEqual(a);
    const flags = plan.filter((p) => p.kind === 'flag');
    a.forEach((t, i) => { // the edge has exactly the cord's slope there, never tilts off it
      const run = Math.hypot(t[3] - t[0], t[5] - t[2]);
      expect((t[4] - t[1]) / run).toBeCloseTo(flags[i].sag, 3);
    });
  });
});

// ---- beauty pass: water and weather (aurorawater.js) ------------------------------------------------------------------------------------
describe('Aurora Ice Bay beauty pass: water and weather (aurorawater.js)', () => {
  const WM = async () => await import('../src/world/aurorawater.js');
  const drawn = (/** @type {THREE.Scene} */ s) => { let tris = 0, draws = 0; s.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (!m.isMesh) return; draws++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return { tris, draws }; };
  it('is the same every time, in the sea past the north edge, clear of the floes, with the triangles capped', async () => {
    const M = await WM();
    const plan = M.waterPlan();
    expect(JSON.stringify(M.waterPlan())).toBe(JSON.stringify(plan));
    expect(plan.plates.length).toBeGreaterThanOrEqual(40);
    expect(M.planTris(plan)).toBeLessThanOrEqual(M.AW.maxTris);
    for (const p of plan.plates) {
      expect(p.z + p.r, `${p.x},${p.z} lies in the water, past the ice edge`).toBeLessThan(P.SHORE_Z);
      expect(p.z - p.r).toBeGreaterThan(M.AW.zone.minZ);
      expect(p.x).toBeGreaterThan(M.AW.zone.minX);
      expect(p.x).toBeLessThan(M.AW.zone.maxX);
      expect(p.z, 'out of the walk: no path, collider or story point is in the sea').toBeLessThan(B.minZ);
      expect(p.r, 'a plate is a size a child notices').toBeGreaterThan(0.5);
      for (const f of P.FLOES) expect(Math.hypot(f.x - p.x, f.z - p.z), 'not on a floe').toBeGreaterThan(f.r + p.r);
    }
    expect(readSource('src/world/aurorawater.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('draws at most two meshes and 2,500 triangles, about half on the low rung, nothing on the bare one, and the colliders and waters are untouched', async () => {
    const M = await WM();
    const full = new THREE.Scene(), low = new THREE.Scene(), bare = new THREE.Scene();
    const a = M.createWaterWeather({ scene: full }), b = M.createWaterWeather({ scene: low, tier: { name: 'low' } }), c = M.createWaterWeather({ scene: bare, tier: { bare: true } });
    const F = drawn(full), L = drawn(low);
    expect(F.draws).toBeLessThanOrEqual(2);
    expect(F.tris).toBeLessThanOrEqual(2500);
    expect(L.tris).toBeLessThanOrEqual(F.tris * 0.6);
    expect(L.tris).toBeGreaterThan(F.tris * 0.3);
    expect(bare.children).toHaveLength(0);
    const area = build(new THREE.Scene());
    expect(area.waters, 'the world has no wading water: the pass only draws').toEqual([]);
    expect(withLively()).toEqual(area.colliders);
    a.dispose(); b.dispose(); c.dispose();
    expect(full.children).toHaveLength(0);
  });
  it('moves on the clock and holds one still frame in reduced motion', async () => {
    const M = await WM();
    const snap = (/** @type {boolean} */ still, /** @type {number} */ t) => {
      const s = new THREE.Scene(), w = M.createWaterWeather({ scene: s, reducedMotion: still });
      w.update(t, { x: 0, z: 0 });
      const out = s.children.map((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); return m.isInstancedMesh ? Array.from(m.instanceMatrix.array) : Array.from(m.geometry.attributes.position.array); });
      w.dispose();
      return JSON.stringify(out);
    };
    expect(snap(true, 5)).toBe(snap(true, 50));
    expect(snap(false, 5)).toBe(snap(false, 5));
    expect(snap(false, 5)).not.toBe(snap(false, 50));
  });
});

// ---- beauty pass: wild animals (aurorawild.js): two blue Arctic foxes and an Arctic hare from the nature kit ---------------------------
const AW = await import('../src/world/aurorawild.js');
const wildLife = (tier, reducedMotion = false) => {
  const scene = new THREE.Scene();
  const life = build(scene).life({ reducedMotion, tier });
  return { scene, life, mesh: scene.getObjectByName('aurora:wild:mesh') };
};
describe('Aurora Ice Bay beauty pass: wild animals', () => {
  it('places three animals inside the place, 1 to 4 m off the trails, clear of every collider, the same every time', () => {
    expect(AW.AURORA_WILD).toHaveLength(3);
    for (const a of AW.AURORA_WILD) {
      expect(inside(a.x, a.z, 3)).toBe(true);
      expect(P.pathGap(a.x, a.z)).toBeGreaterThan(0.8);
      expect(P.pathGap(a.x, a.z)).toBeLessThan(4);
      expect(P.auroraColliders().every((c) => Math.hypot(c.x - a.x, c.z - a.z) >= c.r + 0.5), 'not inside a collider').toBe(true);
      expect(AW.openSnow(a.x, a.z)).toBe(true);
    }
    const a = wildLife(null), b = wildLife(null);
    for (let i = 0; i < 90; i++) { a.life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null); b.life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null); }
    expect(posOf(a.mesh)).toEqual(posOf(b.mesh));
    for (const k of posOf(a.mesh)) expect(Number.isFinite(k)).toBe(true);
  });
  it('is one non-casting mesh, no light, no new collider, at most 2,500 triangles, and the walk clock moves it', () => {
    const base = new THREE.Scene();
    const area = build(base);
    const lights = () => { let n = 0; base.traverse((o) => { if (o.isLight) n++; }); return n; };
    const lightsBefore = lights(), collBefore = P.auroraColliders().length;
    const life = area.life({ reducedMotion: false });
    const mesh = base.getObjectByName('aurora:wild:mesh');
    expect(mesh.isMesh).toBe(true);
    expect(mesh.castShadow).toBe(false);
    expect(lights()).toBe(lightsBefore);
    expect(P.auroraColliders()).toHaveLength(collBefore);
    expect(mesh.geometry.index.count / 3).toBeLessThanOrEqual(2500);
    const before = posOf(mesh);
    life.update(1 / 30, 0.5, { x: 0, y: 0, z: 29 }, null, null);
    life.update(1 / 30, 6, { x: 0, y: 0, z: 29 }, null, null);
    expect(posOf(mesh)).not.toEqual(before);
    life.dispose();
    expect(base.getObjectByName('aurora:wild')).toBeUndefined();
  });
  it('gives LOW at most half, LITE and bare none, and reduced motion one steady frame', () => {
    const n = (m) => m.geometry.index.count / 3;
    expect(n(wildLife({ name: 'low' }).mesh)).toBeLessThanOrEqual(n(wildLife(null).mesh) / 2 + 1);
    expect(wildLife({ rung: 3 }).mesh).toBeDefined();
    expect(wildLife({ bare: true }).mesh).toBeUndefined();
    expect(wildLife({ rung: 7 }).mesh).toBeUndefined();
    const s = wildLife(null, true), at = posOf(s.mesh);
    for (let i = 0; i < 60; i++) s.life.update(1 / 30, i / 30, { x: 0, y: 0, z: 29 }, null, null);
    expect(posOf(s.mesh)).toEqual(at);
  });
  it('draws no random number and reads no clock', () => {
    expect(readSource('src/world/aurorawild.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date/);
  });
});
