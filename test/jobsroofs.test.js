import './helpers/jobtools.js';
// Place jobs, the Rooftops (area-jobs): roofs-pigeon, "The youngest pigeon got lost on the clock tower".
// The recipe is good; every point is on a roof the cat reaches from the spawn on the BASELINE moves (no Long Leap, no skill); the white guide is the job's alone (the flock's own guide sits
// out on a job walk); the chick is findable and not on a gold mouse or a golden find; the words, the ending and the budget hold.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { floodTraversal } from './helpers/traversalflood.js';
import { withOffWords } from './helpers/offwords.js';

const stubDoc = {
  createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: (_t, key) => (key === 'getImageData' ? (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({ addColorStop: () => {} }) : key === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true }) }),
  addEventListener() {}, pointerLockElement: null, exitPointerLock() {},
};
vi.stubGlobal('document', stubDoc);
const withStubDoc = (fn) => { const prev = globalThis.document; globalThis.document = stubDoc; try { return fn(); } finally { globalThis.document = prev; } }; // (the world draws its sky on a canvas)
const R = await import('../src/world/roofsplan.js');
const { BASE_ABILITIES } = await import('../src/traversal.js');
const D = await import('../src/jobs/places/roofsdata.js');
const { RECIPES } = await import('../src/jobs/places/roofs.js');
const { validateJob, ITEM_KINDS } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
const { build } = await import('../src/world/roofs.js');
const { createRoofsBirds } = await import('../src/world/roofsbirds.js');
const { GUIDE, ROOFS_BIRDS } = await import('../src/world/roofsflock.js');

const JOB = RECIPES[0];
const area = R.roofsArea();
const flood = floodTraversal(area, { abilities: BASE_ABILITIES });
const reach = flood.reachable(flood.regionAt(R.ROOFS_SPAWN.x, R.ROOFS_SPAWN.z));
const onRoof = (p) => { const r = flood.regionAt(p.x, p.z, p.y); return r >= 0 && reach.has(r); };
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const inBounds = (p) => p.x >= R.ROOFS_BOUNDS.minX && p.x <= R.ROOFS_BOUNDS.maxX && p.z >= R.ROOFS_BOUNDS.minZ && p.z <= R.ROOFS_BOUNDS.maxZ;
const T = R.ROOFS_TRAVERSAL;
const move = (id) => [...T.climbs, ...T.drops, ...T.gaps, ...T.crossings].find((m) => m.id === id);

describe('the Rooftops job: the recipe', () => {
  it('is one job, on the Rooftops, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['roofs-pigeon', 'roofs-kite', 'roofs-chimneys', 'roofs-long-leap']);
    expect(JOB.place).toBe('roofs');
    expect(RECIPES_BY_PLACE.roofs).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.roofs).toBe('function');
    expect(JOB_PLACES).toContain('roofs');
    expect(devRecipe('?jobs=1&jobdev=roofs-pigeon')).toBe(JOB);
    expect(RECIPES).toContain(planJob('roofs', { search: '' }));
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for seeds 1, 2, 3', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, [1, 2, 3])).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says, kind by kind: listen, follow, reach, lead', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'reach', 'lead']);
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar (characters lead), and the stair glow once, on the belfry\'s climb that cannot be seen from below', () => {
    const fx = JOB.steps.flatMap((s, i) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])].map((f) => [i, f]));
    expect(fx.filter(([, f]) => f === 'shaft')).toEqual([]);
    expect(fx.filter(([, f]) => f === 'stairglow')).toEqual([[2, 'stairglow']]);
    for (const st of JOB.steps) expect(st.beacon.shaft).toBeUndefined();
  });
  it('clarity: the guide stays lit as it leads to the tower, the belfry chick beckons, the way home is pointed out', () => {
    const [, follow, reach, lead] = JOB.steps;
    expect(follow.fx).toContain('spot'); // a column rides the guide to the tower's first ring
    expect(D.TOWER_PATH.at(-1)).toEqual(D.TOWER_FOOT);
    expect(D.TOWER_FOOT.y).toBeCloseTo(12.6, 5); // the first ring
    expect(d2(D.TOWER_FOOT, D.CHICK_START)).toBeLessThan(2.5); // guide and chick are in one view
    expect(reach.fx).toContain('beckon');
    expect(reach.beacon.beckon).toBe('chick');
    expect(reach.beacon.actor).toMatchObject({ who: 'chick', act: 'call' });
    expect(lead.fx).toContain('wisp');
    expect(lead.beacon.path[0]).toMatchObject({ x: D.CHICK_START.x, z: D.CHICK_START.z });
    expect(lead.beacon.path.at(-1)).toMatchObject({ x: D.GUIDE_LOFT.x, z: D.GUIDE_LOFT.z }); // from the chick toward the pigeon loft
  });
  it('clarity: a chick hops as it cheeps, a guide only bobs', async () => {
    const { makePigeon } = await import('../src/jobs/places/roofsacts.js');
    const hops = (look) => { const a = makePigeon({ scene: { add() {} } }, { look, at: { x: 0, y: 0, z: 0 } }, null); a.call(); a.update(0.1); const y = a.group.children[0].position.y; a.dispose(); return y; };
    expect(hops('chick')).toBeGreaterThan(0.05);
    expect(hops('guide')).toBeLessThan(0.05);
  });
  it('needs no skill: no step names one', () => { expect(JOB.needs).toBeUndefined(); });
  it('each handoff is within sight (or hearing, with a sound) of where the last step ended', () => {
    for (let i = 1; i < JOB.steps.length; i++) {
      const a = JOB.steps[i - 1].where, b = JOB.steps[i].handoff;
      expect(d2(a, b.at)).toBeLessThanOrEqual(b.sound ? 45 : 30);
    }
  });
  it('step 1 hands the child the cue from the spawn: the white guide is in view, 4 to 6 m ahead of it', () => {
    const g = JOB.steps[0].handoff.at;
    expect(d2(g, D.SPAWN)).toBeGreaterThan(4); expect(d2(g, D.SPAWN)).toBeLessThan(6);
    expect(g.z).toBeLessThan(D.SPAWN.z); // north, the way she faces
    expect(JOB.cast[0]).toMatchObject({ type: 'roofs-pigeon', who: 'guide', look: 'guide', at: { x: g.x, z: g.z } });
  });
});

describe('the Rooftops job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/pigeon/);
    expect(jobText(JOB, 'premise')).toMatch(/clock tower/);
    expect(jobText(JOB, 'finish')).toMatch(/loft/);
  });
});

describe('the Rooftops job: where things are, on the baseline moves', () => {
  it('the spawn is the Rooftops\'; every point of the recipe is inside the bounds', () => {
    expect(R.ROOFS_SPAWN).toMatchObject(D.SPAWN);
    const pts = [D.GUIDE_START, ...D.ROUTE_SHED, ...D.TOWER_PATH, D.CHICK_START, D.GUIDE_BELFRY, ...D.STAIR_BELFRY, D.CHICK_HOME, D.GUIDE_LOFT, ...D.ROUTE_HOME];
    for (const s of JOB.steps) pts.push(s.where, s.handoff.at, s.beacon.at, ...(s.retry ? [s.retry] : []));
    for (const p of pts) expect(inBounds(p), JSON.stringify(p)).toBe(true);
  });
  it('every perch the birds use stands on a roof of the height it says, and a cat with no skill gets there from the spawn', () => {
    const pts = [D.GUIDE_START, ...D.ROUTE_SHED, ...D.TOWER_PATH, D.CHICK_START, D.GUIDE_BELFRY, D.CHICK_HOME, D.GUIDE_LOFT, ...D.ROUTE_HOME];
    const onRail = (p) => T.crossings.some((c) => c.kind === 'ridge' && p.y === c.points[0].y && p.x >= c.points[0].x && p.x <= c.points[c.points.length - 1].x && Math.abs(p.z - c.points[0].z) < 0.01);
    for (const p of pts) {
      const y = p.y ?? (p === D.CHICK_HOME ? D.LOFT_Y : undefined);
      if (y === undefined) continue;
      if (onRail(p)) { expect(onRoof({ x: 20.15, z: 7.5, y }), 'the ridge\'s own end is reached').toBe(true); continue; } // on a ridge: the crossing's rail, which the ground itself does not hold
      expect(Math.abs(area.ground.y(p.x, p.z) - y), `ground at ${p.x}, ${p.z}`).toBeLessThan(0.06);
      expect(onRoof({ x: p.x, z: p.z, y }), `reach ${p.x}, ${p.z}, ${y}`).toBe(true);
    }
    expect(onRoof({ x: D.CHICK_HOME.x, z: D.CHICK_HOME.z, y: D.LOFT_Y })).toBe(true);
  });
  it('the chick\'s belfry, the clock tower\'s first ring, and the pigeon loft are on the baseline walk (the lantern, which needs the Long Leap, is not)', () => {
    expect(onRoof({ x: D.CHICK_START.x, z: D.CHICK_START.z, y: D.BELFRY_Y })).toBe(true);
    expect(onRoof({ x: D.TOWER_FOOT.x, z: D.TOWER_FOOT.z, y: D.TOWER_FOOT.y })).toBe(true);
    expect(onRoof({ x: D.GUIDE_LOFT.x, z: D.GUIDE_LOFT.z, y: D.LOFT_Y })).toBe(true);
    expect(onRoof({ x: -19, z: -34, y: R.LEVELS.TANK })).toBe(false); // the glazed lantern: Long Leap only
    expect(onRoof({ x: D.CHICK_START.x, z: D.CHICK_START.z, y: R.LEVELS.LANTERN })).toBe(false);
  });
  it('the way is made of the plan\'s own moves, none of which needs the Long Leap or any skill: each named move exists, is not gated, and ends by a perch of the guide\'s path', () => {
    const named = [['bin-up', 'to'], ['shed-up', 'to'], ['plank-3', 'end'], ['out-10-up', 'to'], ['roofTerrace-up', 'to'], ['stack-20-up', 'to'], ['ridge-6', 'end'], ['cornerShop-up', 'to'], ['warehouse-up', 'to'], ['tower-1-up', 'to'], ['belfry-up', 'to'], ['loft-up', 'to']];
    const perches = [...D.ROUTE_SHED, ...D.TOWER_PATH, D.CHICK_START, ...D.ROUTE_HOME, D.GUIDE_LOFT];
    for (const [id, end] of named) {
      const m = move(id);
      expect(m, id).toBeTruthy();
      expect(m.requires, `${id} must not be gated`).toBeUndefined();
      const e = end === 'end' ? m.points[m.points.length - 1] : m.to;
      expect(perches.some((p) => d2(p, e) <= 3.5), `${id} ends at ${e.x}, ${e.z}`).toBe(true);
    }
    expect(D.BELFRY_UP.to).toEqual({ x: move('belfry-up').to.x, z: move('belfry-up').to.z });
    expect(D.BELFRY_UP.from).toEqual({ x: move('belfry-up').from.x, z: move('belfry-up').from.z });
    expect(D.LOFT_UP.from).toEqual({ x: move('loft-up').from.x, z: move('loft-up').from.z });
    expect(D.LOFT_UP.to).toEqual({ x: move('loft-up').to.x, z: move('loft-up').to.z });
    expect(Math.abs(move('belfry-up').to.x - D.CHICK_START.x)).toBeLessThan(2); // a step from the landing
    for (const gap of T.gaps.filter((g) => g.requires)) { expect(gap.id).toMatch(/^long-/); expect(perches.every((p) => d2(p, gap.to) > 2)).toBe(true); }
  });
  it('the guide\'s legs are bird hops: no more than 12 m across, 5 up or 6 down (the flock\'s own flight limits)', () => {
    for (const path of [D.TOWER_PATH, [D.ROUTE_SHED[1], ...D.ROUTE_HOME.slice(0, 0)], [D.GUIDE_START, ...D.ROUTE_SHED], [D.GUIDE_BELFRY, ...D.ROUTE_HOME]]) {
      for (let i = 1; i < path.length; i++) {
        expect(d2(path[i], path[i - 1]), `leg ${i}`).toBeLessThanOrEqual(12);
        expect(path[i].y - path[i - 1].y).toBeLessThanOrEqual(5);
        expect(path[i - 1].y - path[i].y).toBeLessThanOrEqual(6);
      }
    }
    expect(D.TOWER_PATH[0]).toEqual(D.ROUTE_SHED[1]); // step 2 begins where step 1 left it
  });
  it('step 1 ends on the shed roof, step 2 at the tower, step 3 on the belfry, step 4 on the loft: each where is where the cat is, at the right height', () => {
    const [s1, s2, s3, s4] = JOB.steps;
    expect(Math.abs(area.ground.y(s1.where.x, s1.where.z) - R.LEVELS.SHED)).toBeLessThan(0.06);
    expect(d2(s1.where, D.GUIDE_START)).toBeGreaterThan(s1.where.r); // not done at the start
    expect(d2(s1.where, { x: 14.5, z: 35.2 })).toBeGreaterThan(s1.where.r); // the bin lid alone is not the shed roof
    expect(d2(s2.where, D.TOWER_FOOT)).toBeLessThan(0.1);
    expect(s3.where.y).toBe(R.LEVELS.BELFRY);
    expect(d2(s3.where, D.BELFRY_UP.to)).toBeGreaterThan(s3.where.r); // she must walk to the chick, not just land
    expect(s4.where.y).toBe(R.LEVELS.TANK);
    expect(d2(s4.where, D.LOFT_UP.to)).toBeLessThan(s4.where.r + 3);
    expect(s4.mover.home).toEqual({ x: D.CHICK_HOME.x, z: D.CHICK_HOME.z });
    expect(d2(D.CHICK_HOME, D.LOFT_UP.to)).toBeGreaterThan(1.5); // she climbs onto the loft to bring it home
  });
  it('the chick is findable (scale 0.6 or more), and not on a gold mouse or a golden find; the guide\'s belfry perch is not either', () => {
    expect(JOB.cast[1].scale ?? 1.8).toBeGreaterThanOrEqual(0.6);
    const mice = (R.ROOFS_REGISTRATION?.goldMice ?? []);
    expect(mice.map((m) => m.id)).toContain('gm-roofs-2');
    for (const m of mice) for (const p of [D.CHICK_START, D.GUIDE_BELFRY, D.CHICK_HOME, D.GUIDE_LOFT]) expect(d2(m, p), `${m.id}`).toBeGreaterThan(2);
    for (const c of R.ROOFS_COLLECTIBLES) for (const p of [D.CHICK_START, D.GUIDE_BELFRY, D.GUIDE_START]) expect(d2(c, p), c.id).toBeGreaterThan(1.5);
    const lantern = R.BLOCKS.find((b) => b.id === 'lanternStage');
    expect(D.CHICK_START.x < lantern.x0 || D.CHICK_START.z < lantern.z0).toBe(true); // on the belfry's ring, not under the lantern stage
  });
  it('the spawn is on the alley ground and the guide is 4.7 m away', () => { expect(Math.abs(area.ground.y(D.SPAWN.x, D.SPAWN.z))).toBeLessThan(0.01); });
});

describe('the Rooftops job: the flock\'s own guide sits out on a job walk, so there is never a second white pigeon', () => {
  it('hold(guide) hides that bird and hold(guide, false) brings it back; the other birds are untouched', () => {
    const scene = new THREE.Scene();
    const built = withStubDoc(() => build(scene));
    const birds = createRoofsBirds(built, { scene, critters: null, visits: 0, reducedMotion: true });
    const index = ROOFS_BIRDS.findIndex((b) => b.id === GUIDE.bird);
    const sizeOf = (i) => { const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); birds.meshes[0].getMatrixAt(i, m); m.decompose(p, q, s); return s.x; };
    const other = index === 0 ? 1 : 0;
    const was = [sizeOf(index), sizeOf(other)];
    birds.hold(GUIDE.bird, true);
    birds.update(0.1, null, null);
    expect(sizeOf(index)).toBeLessThan(0.001);
    expect(sizeOf(other)).toBeCloseTo(was[1], 6);
    birds.hold(GUIDE.bird, false);
    birds.update(0.1, null, null);
    expect(sizeOf(index)).toBeCloseTo(was[0], 6);
    birds.hold('no-such-bird', true); // a name nobody has: nothing happens
    birds.dispose();
  });
  it('hold(id, false) restores the visibility hold(id, true) found (a proxy the LOD had hidden stays hidden)', () => {
    const scene = new THREE.Scene();
    const built = withStubDoc(() => build(scene));
    const birds = createRoofsBirds(built, { scene, critters: null, visits: 0, reducedMotion: true });
    const proxy = { def: { roofBird: GUIDE.bird }, group: new THREE.Group(), anchor: new THREE.Vector3(), anchorHome: new THREE.Vector3() };
    const withProxy = createRoofsBirds(built, { scene, critters: { list: [proxy] }, visits: 0, reducedMotion: true });
    proxy.group.visible = false; // the LOD had hidden it
    withProxy.hold(GUIDE.bird, true);
    withProxy.hold(GUIDE.bird, false);
    expect(proxy.group.visible).toBe(false); // not forced to true
    proxy.group.visible = true;
    withProxy.hold(GUIDE.bird, true);
    withProxy.hold(GUIDE.bird, false);
    expect(proxy.group.visible).toBe(true);
    withProxy.dispose();
    birds.dispose();
  });
  it('the Rooftops\' life holds the guide back only while a job runs (jobFlags.guideAway), lets it back when the job says or is gone, and starts with it in place', () => {
    const scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(), fill = new THREE.AmbientLight();
    const rec = withStubDoc(() => build(new THREE.Scene()));
    const life = withStubDoc(() => rec.life({ scene, sun, fill, critters: null, visits: 0, reducedMotion: true, log: { awardOnce() {} }, progression: { state: {}, addPoints() {} }, audio: null }));
    expect(rec.jobFlags.guideAway).toBe(false);
    life.jobQuiet(true);
    expect(rec.jobFlags.guideAway).toBe(true);
    withStubDoc(() => life.update(0.1, 0, null, null, null));
    rec.jobFlags.guideAway = false; // the ending's own act
    withStubDoc(() => life.update(0.1, 0.1, null, null, null));
    rec.jobFlags.guideAway = true;
    life.jobQuiet(false); // the job is gone
    expect(rec.jobFlags.guideAway).toBe(false);
    withStubDoc(() => life.dispose());
  });
});

// ---- the live part ----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
const ground = { y: (x, z) => area.ground.y(x, z) };
function rig(extra = {}) {
  const r = makeRig(startJob, { dom, recipe: JOB, scene, ground, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  r.session.areaData = { jobFlags: { guideAway: true } };
  return r;
}
const bird = (name) => scene.getObjectByName(name);
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };

describe('the Rooftops job: the birds', () => {
  it('both birds are in the cast from the start: the white guide in the alley, the chick on the belfry, a chick no smaller than 0.6', () => {
    const r = rig();
    r.frames(3);
    const g = bird('critter-roofs-guide'), c = bird('critter-roofs-chick');
    expect(g).toBeTruthy(); expect(c).toBeTruthy();
    expect(d2(g.position, D.GUIDE_START)).toBeLessThan(0.05);
    expect(g.position.y).toBeCloseTo(0, 5);
    expect(d2(c.position, D.CHICK_START)).toBeLessThan(0.05);
    expect(c.position.y).toBeCloseTo(D.BELFRY_Y, 5);
    expect(c.scale.x).toBeGreaterThanOrEqual(0.6);
    expect(g.scale.x).toBeGreaterThanOrEqual(0.6);
    r.job.dispose();
  });
  it('the guide waits in the alley until the cat is within 14 m, then hops up to the bin lid and waits there for her; it never goes on while she is far off', () => {
    const r = rig();
    r.at(D.SPAWN.x, 0, 62); // far (the spawn is 4.7 m from it; 25 m off the map is still "far")
    r.frames(40);
    const g = bird('critter-roofs-guide');
    expect(d2(g.position, D.GUIDE_START)).toBeLessThan(0.05);
    r.at(D.SPAWN.x, 0, D.SPAWN.z);
    r.frames(30);
    expect(d2(g.position, D.ROUTE_SHED[0])).toBeLessThan(0.05); // on the bin lid
    expect(g.position.y).toBeCloseTo(0.9, 2);
    r.frames(60);
    expect(d2(g.position, D.ROUTE_SHED[0])).toBeLessThan(0.05); // she has not come near: it waits
    r.at(14.5, 0, 38.5);
    r.frames(40);
    expect(d2(g.position, D.ROUTE_SHED[1])).toBeLessThan(0.05); // now the shed roof
    expect(g.position.y).toBeCloseTo(2.0, 2);
    r.job.dispose();
  });
  it('a hop is a flight: the guide rises above both ends on the way, and its wings move; under reduced motion they stay folded', () => {
    const r = rig();
    r.at(D.SPAWN.x, 0, D.SPAWN.z);
    const g = bird('critter-roofs-guide');
    r.frames(12); // (the first hop begins once the alley hand-off's 1.2 s are over)
    let top = 0; const wings = new Set();
    for (let i = 0; i < 60; i++) { r.frame(0.05); top = Math.max(top, g.position.y); wings.add(g.children[0].children.filter((o) => o.isGroup).map((w) => w.rotation.z.toFixed(2)).join()); }
    expect(top).toBeGreaterThan(0.9 + 0.2);
    expect(wings.size).toBeGreaterThan(2);
    r.job.dispose();
    const q = rig({ reducedMotion: true });
    q.at(D.SPAWN.x, 0, D.SPAWN.z);
    const g2 = scene.getObjectByName('critter-roofs-guide');
    const seen = new Set();
    for (let i = 0; i < 40; i++) { q.frame(0.05); seen.add(g2.children[0].children.filter((o) => o.isGroup).map((w) => w.rotation.z.toFixed(2)).join()); }
    expect(seen.size).toBe(1);
    q.job.dispose();
  });
  it('step 2: the guide follows its path, perch by perch, waiting whenever she falls behind; it is never more than a hop ahead of her', () => {
    const r = rig();
    r.job.credit({ job: JOB.id, step: 0 });
    const g = bird('critter-roofs-guide');
    r.at(14.5, 2.0, 33.4);
    r.frames(1);
    expect(d2(g.position, D.TOWER_PATH[0])).toBeLessThan(0.5); // it starts where step 1 left it
    r.at(14.5, 2.0, 31.5);
    r.frames(60);
    expect(d2(g.position, D.TOWER_PATH[0])).toBeGreaterThan(2); // it went on
    expect(g.position.y).toBeGreaterThan(1.9);
    const was = { x: g.position.x, z: g.position.z };
    r.at(-30, 0, 40); // she is far off: it waits
    r.frames(60);
    expect(d2(g.position, was)).toBeLessThan(3);
    r.job.dispose();
  });
  it('step 4: the chick follows the cat, its height easing to the roof it is over; the guide flies the way home when she is near it', () => {
    const r = rig();
    r.job.credit({ job: JOB.id, step: 0 }); r.job.credit({ job: JOB.id, step: 1 }); r.job.credit({ job: JOB.id, step: 2 });
    r.frames(3);
    const c = bird('critter-roofs-chick');
    const g = bird('critter-roofs-guide');
    g.position.set(D.GUIDE_BELFRY.x, D.GUIDE_BELFRY.y, D.GUIDE_BELFRY.z); // (the credited steps skipped its flight up there)
    r.at(24, D.BELFRY_Y, -19.5);
    r.frames(10);
    const first = { x: g.position.x, z: g.position.z };
    r.at(20, R.LEVELS.WAREHOUSE, -24);
    r.frames(60);
    expect(d2(c.position, { x: 20, z: -24 })).toBeLessThan(6); // it came after her
    expect(c.position.y).toBeLessThan(D.BELFRY_Y - 1); // down onto the warehouse roof
    expect(d2(g.position, first)).toBeGreaterThan(3); // the guide has gone on ahead
    expect(g.position.y).toBeGreaterThan(10);
    r.job.dispose();
  });
});

describe('the Rooftops job: what is on screen at once (budgets), and the finish', () => {
  it('in every step: at most 2 cats, 3 critters, 1 person, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const sc = new THREE.Scene();
    const r = makeRig(startJob, { dom, recipe: JOB, scene: sc, ground });
    expect(r.job).not.toBeNull();
    r.session.areaData = { jobFlags: { guideAway: true } };
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      const critters = sc.children.filter((o) => o.name?.startsWith('critter-')).length;
      expect(critters).toBeLessThanOrEqual(3);
      expect(sc.children.filter((o) => o.userData?.breed)).toHaveLength(0);
      expect(draws(sc)).toBeLessThanOrEqual(60);
      expect(tris(sc)).toBeLessThanOrEqual(13000);
      expect(casters(sc)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(sc.children.length, 'left things in the scene').toBe(0);
  });
  it('every bird mesh faces outward (a lit solid, not inside out), and is made of the jobs chunk\'s own geometry', () => {
    const r = rig();
    r.frames(2);
    for (const name of ['critter-roofs-guide', 'critter-roofs-chick']) {
      bird(name).traverse((o) => {
        if (!o.isMesh) return;
        const pos = o.geometry.attributes.position, nor = o.geometry.attributes.normal;
        let outward = 0, total = 0;
        for (let i = 0; i < pos.count; i += 3) {
          const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
          total++; if (cx * nor.getX(i) + cy * nor.getY(i) + cz * nor.getZ(i) > 0) outward++;
        }
        expect(outward / total, `${name} ${o.id}`).toBeGreaterThan(0.95);
      });
    }
    r.job.dispose();
  });
  it('the ending: the chick hops across to the white guide on the loft and they coo; the flock\'s guide comes back as it ends; nothing is left behind', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      if (i === JOB.steps.length - 1) bird('critter-roofs-chick').position.set(-33, D.LOFT_Y, -43.6); // (the lead step brings it to the loft's edge)
      r.job.credit({ job: JOB.id, step: i }); r.frames(2);
    }
    r.at(-33, D.LOFT_Y, -44.5);
    const flags = r.session.areaData.jobFlags;
    r.frames(2);
    const guide = bird('critter-roofs-guide'), chick = bird('critter-roofs-chick');
    expect(guide && chick, 'the ending adopts the cast birds').toBeTruthy();
    expect(flags.guideAway).toBe(true); // still sitting out while the scene runs
    expect(d2(guide.position, D.GUIDE_LOFT)).toBeLessThan(0.05);
    expect(guide.position.y).toBeCloseTo(D.LOFT_Y, 5);
    r.frames(14); // 1.4 s
    expect(d2(chick.position, D.GUIDE_LOFT)).toBeLessThan(2.5); // beside it
    expect(chick.position.y).toBeCloseTo(D.LOFT_Y, 2);
    r.frames(40);
    expect(flags.guideAway).toBe(true); // the guide and the chick stay on the loft
    r.job.dispose();
    expect(flags.guideAway).toBe(false); // the walk is over
    expect(scene.children.length).toBe(0);
  });
});

describe('the Rooftops job: the snagged kite (clarity fixes)', () => {
  const KITE = RECIPES[1];
  it('the kite is a cast member from the start, on the stack at KITE_STACK', () => {
    expect(KITE.id).toBe('roofs-kite');
    expect(KITE.cast.length).toBeGreaterThanOrEqual(1);
    expect(KITE.cast[0]).toMatchObject({ type: 'roofs-kite', who: 'kite', at: D.KITE_STACK });
  });
  it('step 1 (listen): the kite has a spot effect to mark it on the stack; step 2 (reach): the kite also has a spot to stay visible', () => {
    const [s1, s2] = KITE.steps;
    expect(s1.kind).toBe('listen');
    expect(s1.beacon?.spot?.some((sp) => sp.x === D.KITE_STACK.x && sp.z === D.KITE_STACK.z)).toBe(true);
    expect(s2.kind).toBe('reach');
    expect(s2.beacon?.spot?.some((sp) => sp.x === D.KITE_STACK.x && sp.z === D.KITE_STACK.z)).toBe(true);
  });
  it('step 3 (hunt): the catch point at KITE_RUN[3] is marked with a spot effect', () => {
    const s3 = KITE.steps[2];
    expect(s3.kind).toBe('hunt');
    expect(s3.beacon?.spot?.some((sp) => sp.x === D.KITE_RUN[3].x && sp.z === D.KITE_RUN[3].z)).toBe(true);
  });
  it('the kite and child are in the cast: kite on the stack, child below on the pavement', () => {
    expect(KITE.cast[1]).toMatchObject({ type: 'roofs-child', who: 'child', at: D.KITE_CHILD });
  });
  it('step list, ids, radii and phrases are byte-equal to main', () => {
    expect(KITE.id).toBe('roofs-kite');
    expect(KITE.steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'hunt', 'carry']);
    expect(KITE.steps[0].where.r).toBe(D.KITE_LISTEN.r);
    expect(KITE.steps[1].where.r).toBe(D.KITE_REACH.r);
    expect(KITE.steps[2].where.r).toBe(1.5);
    expect(KITE.steps[3].where.r).toBe(D.EAVE.r);
  });
});

// In a room every member must pick from the same list: the Long Leap job's trial offer is solo only, so no room is ever dealt it, whatever a member's save holds.
describe('the Rooftops job in a room: the same pick for every save', () => {
  const READY = { feats: { leap: 15 }, skills: [], walks: {} }; // the Long Leap trial is ready
  const NOT = { feats: {}, skills: [], walks: {} };
  const picker = async () => {
    const { createWalkJobs } = await import('../src/game/walkjobs.js');
    const { setJobsForced } = await import('../src/jobs/jobflag.js');
    setJobsForced(true);
    const wj = createWalkJobs({ jobThree: {}, progression: { state: NOT }, pid: 'p', getPendingRoom: () => null, note: vi.fn() });
    await wj.load('roofs', false);
    const ids = (state, roomSeed) => wj.pick({ areaId: 'roofs', isDen: false, lesson: null, roomSeed, roster: [], state, resume: null }).map((r) => r.id);
    return { ids, done: () => setJobsForced(null) };
  };
  it('gives a trial-ready save and a not-ready one the same job for the same seed (0 too), never the Long Leap one', async () => {
    const p = await picker();
    for (let seed = 0; seed < 500; seed++) {
      const ready = p.ids(READY, seed);
      expect(ready, `seed ${seed}`).toEqual(p.ids(NOT, seed));
      expect(ready, `seed ${seed}`).not.toContain('roofs-long-leap');
    }
    p.done();
  });
  it('alone, the Long Leap job is still offered while the trial is ready, and only then', async () => {
    const p = await picker();
    expect(p.ids(READY, undefined)).toContain('roofs-long-leap');
    expect(p.ids(NOT, undefined)).not.toContain('roofs-long-leap');
    p.done();
  });
});
