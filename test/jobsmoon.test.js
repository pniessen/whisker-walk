import './helpers/jobtools.js';
// The Moon's place job (src/jobs/places/moon.js, moonacts.js, moondata.js): the recipe, its words, its points (the real plan, walked), the live part (Pip driven through jobFlags, the moonling that
// bounces after the cat over the Skip Ridge pillars), Pip's postcard and the written guide sitting out on a job walk, the story gate and the flag.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';
import { perchHops } from './helpers/findreach.js';
import * as P from '../src/world/moonplan.js';
import * as M from '../src/world/moonmission.js';
import { build } from '../src/world/moon.js';
import { bus } from '../src/events.js';
import { createPip } from '../src/world/moonpip.js';
import { placeBudget } from '../src/placephysics.js';
import { CAT_RADIUS } from '../src/player.js';
import { leadMover } from '../src/jobs/movers.js';
import * as D from '../src/jobs/places/moondata.js';
import { RECIPES } from '../src/jobs/places/moon.js';
import { makeMoonling } from '../src/jobs/places/moonacts.js';
import { validateJob } from '../src/jobs/recipe.js';
import { startJob, ENDINGS } from '../src/jobs/live.js';
import { RECIPES_BY_PLACE, devRecipe, planJob } from '../src/jobs/index.js';
import { LINES } from '../src/jobs/jobwords.js';
import { jobText } from '../src/jobs/jobtext.js';
import { JOB_PLACES, jobsApply, setJobsForced, STORY_DONE_STEP, storyDone } from '../src/jobs/jobflag.js';
import { phrase } from '../src/clanphrases.js';
import { PLACE_LOADERS, loadCueKit } from '../src/jobs/places/registry.js';
import { createTroubleCue, troubleAnchor } from '../src/jobs/notice.js';

stubCanvasDocument();

const SEEDS = [0, 1, 2, 3, 4, 5];
const BASE = RECIPES[0];
const variants = [0, 1, 2].map((n) => BASE.resolve(n));
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// the world's one Pip (awake, as he is once the story is told) in the scene, as the life hands him over (areaData.jobFlags.pip)
const flagsFresh = (sc = new THREE.Scene()) => { const pip = createPip({ scene: sc, ground: { y: () => 0 }, colliders: [], awake: true }); pip.setAwake(); return { life: { base: { pip } }, pip }; };

// a 0.3 m grid flood from the spawn over the real colliders (the walk's own cat circle)
function flood(colliders, from, step = 0.3) {
  const b = P.MOON_BOUNDS;
  const nx = Math.round((b.maxX - b.minX) / step) + 1, nz = Math.round((b.maxZ - b.minZ) / step) + 1;
  const free = new Uint8Array(nx * nz), seen = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = b.minX + i * step, z = b.minZ + j * step;
    free[j * nx + i] = colliders.every((c) => Math.abs(c.x - x) > c.r + 1 || Math.abs(c.z - z) > c.r + 1 || Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS) ? 1 : 0;
  }
  const q = [Math.round((from.z - b.minZ) / step) * nx + Math.round((from.x - b.minX) / step)];
  seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h] % nx, j = (q[h] - i) / nx;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, c = j + dj;
      if (a < 0 || c < 0 || a >= nx || c >= nz || !free[c * nx + a] || seen[c * nx + a]) continue;
      seen[c * nx + a] = 1; q.push(c * nx + a);
    }
  }
  return { reaches: (x, z, slack = 0.6) => { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (seen[j * nx + i] && Math.hypot(b.minX + i * step - x, b.minZ + j * step - z) <= slack) return true; return false; } };
}
const scene0 = new THREE.Scene();
const area = build(scene0);
const walk = flood(area.colliders, P.MOON_SPAWN);

describe('the Moon job: the recipe', () => {
  it('is one job, in the place registry, with the id the pick wants', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['moon-moonling']);
    expect(BASE.place).toBe('moon');
    expect(RECIPES_BY_PLACE.moon).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.moon).toBe('function');
    expect(JOB_PLACES).toContain('moon');
    expect(devRecipe('?jobs=1&jobdev=moon-moonling')).toBe(RECIPES[0]);
    expect(planJob('moon', { search: '' })).toMatchObject({ id: 'moon-moonling' });
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed and every rock', () => {
    for (const s of SEEDS) { const r = BASE.resolve(s); expect(validateJob(r), `seed ${s}`).toEqual([]); expect(r.id).toBe(BASE.id); expect(r.place).toBe('moon'); }
    expect(checkRecipeHooks(BASE, SEEDS)).toEqual([]);
    expect(ENDINGS[BASE.ending]).toBeTypeOf('function');
  });
  it('the seed picks the pillar: both come up, the same seed gives the same one', () => {
    expect(new Set(SEEDS.map((s) => BASE.resolve(s).steps[1].where.y)).size).toBe(2);
    expect(BASE.resolve(7)).toBe(BASE.resolve(7));
  });
  it('is the job the plan says: listen, reach (up a Skip Ridge pillar), lead (down and home); no skill needed', () => {
    for (const r of variants) expect(r.steps.map((s) => s.kind)).toEqual(['listen', 'reach', 'lead']);
    for (const r of variants) expect(r.steps[1].where.y).toBeGreaterThan(2); // a real climb: no pillar top is reached from the dust
    expect(BASE.needs).toBeUndefined();
    expect(variants[0].steps[2].mover.type).toBe('lead');
    expect(variants[0].steps[2].mover.trail).toBe(true);
  });
  it('a step carries no words: pictures only, a one-grapheme stamp', () => {
    for (const s of variants[0].steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
    }
  });
  it('uses no light pillar, no light pool and no glowing stair: every step is a character and a sound', () => {
    const fx = variants.flatMap((r) => r.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]));
    for (const banned of ['shaft', 'lightpool', 'stairglow']) expect(fx).not.toContain(banned);
    for (const s of variants[0].steps) { expect(s.beacon.shaft).toBeUndefined(); expect(s.handoff.actor ?? s.beacon.actor).toBeTruthy(); }
  });
  it('the cast is Pip, the mum and the little one: one of each, no second Pip; the mum is at the crater from the glimpse on', () => {
    expect(BASE.cast.map((a) => a.who).sort()).toEqual(['baby', 'mum', 'pip', 'quiet']); // (quiet: the Moon's own guides sit out; it draws nothing)
    expect(BASE.cast.find((a) => a.who === 'pip').type).toBe('moon-pip');
    expect(near(BASE.cast.find((a) => a.who === 'mum').at, D.CRATER)).toBeLessThan(D.CRATER.r);
    expect(variants[0].steps.flatMap((s) => s.actors ?? [])).toEqual([]);
    expect(BASE.glimpse.length).toBeGreaterThanOrEqual(1);
  });
  it('step 1 can be read from the spawn: the mum (a blinking, beeping moonling) is in view of it and within hearing, and the crater is in front of the spawn', () => {
    const s = variants[0].steps[0];
    expect(near(s.handoff.at, P.MOON_SPAWN)).toBeLessThanOrEqual(45);
    expect(s.handoff.sound).toBe('call');
    expect(s.fx).toContain('callring');
    expect(D.MUM_AT.z).toBeLessThan(P.MOON_SPAWN.z); // north of the spawn: the way the camera looks
    expect(Math.abs(D.MUM_AT.x - P.MOON_SPAWN.x)).toBeLessThan(25);
  });
});

describe('the Moon job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[BASE[which]]).toBeTypeOf('string');
      const line = jobText(BASE, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(BASE[which]));
      withOffWords(() => { expect(jobText(BASE, which)).toBe(LINES[BASE[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(BASE, 'premise')).toMatch(/moonling/);
    expect(jobText(BASE, 'finish')).toMatch(/moonling/);
  });
});

describe('the Moon job: where things are', () => {
  it('Echo crater, the three boulders and Skip Ridge\'s pillars match the world\'s own', () => {
    const echo = P.CRATERS.find((c) => c.id === 'echo');
    expect([D.CRATER.x, D.CRATER.z, D.CRATER.r]).toEqual([echo.x, echo.z, echo.r]);
    expect(D.SPAWN).toEqual(P.MOON_SPAWN);
    expect(D.PILLARS.map((p) => ({ ...p }))).toEqual(P.SKIP.map((p) => ({ ...p })));
    expect(D.RETRY).toEqual({ x: P.RIDGE_MARK.x, z: P.RIDGE_MARK.z });
  });
  it('every where, walking point and the climb\'s foot is open ground the cat reaches on foot from the spawn, inside the bounds', () => {
    const pts = [D.LISTEN_WHERE, D.HOME_WHERE, D.HOME_AT, D.MUM_AT, D.PIP_RIM, D.RETRY, D.BABY_START, ...D.BOUNCE_PATH];
    for (const p of pts) {
      expect(walk.reaches(p.x, p.z), JSON.stringify(p)).toBe(true);
      expect(p.x).toBeGreaterThan(P.MOON_BOUNDS.minX); expect(p.x).toBeLessThan(P.MOON_BOUNDS.maxX);
      expect(p.z).toBeGreaterThan(P.MOON_BOUNDS.minZ); expect(p.z).toBeLessThan(P.MOON_BOUNDS.maxZ);
    }
    for (const p of D.PILLARS) expect(walk.reaches(p.x, p.z, 3.5), 'the foot of each pillar').toBe(true);
  });
  it('the step after the crater starts in range: its hand-off (the little one springing away) is within 30 m of where the listen ends, and the bounce path never crosses a collider', () => {
    for (const r of variants) expect(near(r.steps[1].handoff.at, r.steps[0].where)).toBeLessThanOrEqual(30);
    const route = [D.BABY_START, ...D.BOUNCE_PATH];
    for (let i = 0; i + 1 < route.length; i++) {
      const a = route[i], b = route[i + 1], n = Math.ceil(near(a, b) / 0.25);
      for (let k = 0; k <= n; k++) { const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n; for (const c of area.colliders) expect(Math.hypot(x - c.x, z - c.z), `leg ${i} ${x.toFixed(1)},${z.toFixed(1)}`).toBeGreaterThan(c.r - 0.3); }
    }
  });
  it('Pip\'s waiting place is on the crater\'s south rim, off its bowl, in the cat\'s way from the spawn', () => {
    expect(near(D.PIP_RIM, D.CRATER)).toBeGreaterThan(D.CRATER.r);
    expect(D.PIP_RIM.z).toBeGreaterThan(D.CRATER.z);
    expect(D.PIP_RIM.z).toBeLessThan(P.MOON_SPAWN.z);
  });
});

describe('the Moon job: Skip Ridge\'s pillars (the moonling\'s leaps)', () => {
  const budget = placeBudget({}, 'moon');
  it('the cat climbs them with no skill: two hops on the Moon\'s plain budget, one for the first pillar', () => {
    expect(perchHops(area.perches, { x: P.RIDGE_CELL.x, z: P.RIDGE_CELL.z, y: P.RIDGE_CELL.y }, { budget })).toBe(2);
    expect(perchHops(area.perches, { ...P.SKIP[0] }, { budget })).toBe(1);
    expect(BASE.needs).toBeUndefined();
  });
  it('a moonling stands on a pillar\'s top inside its ring and on the dust outside it', () => {
    const g = P.moonY;
    expect(D.standAt(P.SKIP[0].x, P.SKIP[0].z, g)).toBe(2.6);
    expect(D.standAt(P.SKIP[1].x + 1, P.SKIP[1].z, g)).toBe(5);
    expect(D.standAt(P.SKIP[1].x + 3, P.SKIP[1].z, g)).toBeCloseTo(g(P.SKIP[1].x + 3, P.SKIP[1].z), 9);
  });
  it('follows a cat over both pillars and down again, the lead mover and the actor together, without getting stuck: it stands on each top, lands on the dust, and arrives', () => {
    const scene = new THREE.Scene();
    const baby = makeMoonling({ scene, groundY: P.moonY, reducedMotion: false }, { at: { x: 5, z: -30 }, scale: 1.3 }, {});
    const path = [[5, -30], [7.5, -34.5], [9.8, -37], [13, -37], [14, -30], [14, -22]].map(([x, z]) => ({ x, z }));
    const end = path.at(-1);
    const mover = leadMover({ start: { x: 5, z: -30 }, home: { x: 14, z: -23 }, near: 1.8, far: 7, call: 12, speed: D.LEAD.speed, trail: true });
    let st = mover.init();
    const cat = { x: 5, z: -30, running: false, stalking: false, pounced: false, interacted: false };
    let top1 = 0, top2 = 0, leaps = 0, wasLeaping = false, stuckFor = 0, doneAt = null;
    const dt = 0.05;
    let leg = 0, time = 0;
    while (time < 120 && doneAt === null) {
      time += dt;
      // the cat walks the path at 1.5 m/s (the little one is faster than that; a cat that runs ahead of it only makes it wait)
      const to = path[Math.min(leg + 1, path.length - 1)];
      const d = near(cat, to);
      if (d < 0.3 && leg + 1 < path.length - 1) leg++;
      else if (leg + 1 <= path.length - 1) { const step = Math.min(d, 1.5 * dt); cat.x += ((to.x - cat.x) / (d || 1)) * step; cat.z += ((to.z - cat.z) / (d || 1)) * step; }
      st = mover.step(st, cat, dt);
      const before = { x: baby.group.position.x, z: baby.group.position.z };
      baby.walkTo({ x: st.x, z: st.z }, 1.9);
      baby.update(dt);
      const p = baby.group.position;
      expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
      if (baby.leaping && !wasLeaping) leaps++;
      wasLeaping = baby.leaping;
      if (near(p, P.SKIP[0]) < 0.8) top1 = Math.max(top1, baby.base);
      if (near(p, P.SKIP[1]) < 0.8) top2 = Math.max(top2, baby.base);
      stuckFor = near(p, before) < 1e-6 && near(cat, st) > 3 && st.mode === 'follow' ? stuckFor + dt : 0;
      expect(stuckFor, `stuck at ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBeLessThan(1);
      if (st.done) doneAt = time;
    }
    expect(doneAt, 'arrived').not.toBeNull();
    expect(top1).toBeCloseTo(2.6, 1);
    expect(top2).toBeCloseTo(5, 1);
    expect(leaps).toBeGreaterThanOrEqual(3); // up, up, down
    expect(baby.base).toBeCloseTo(P.moonY(baby.group.position.x, baby.group.position.z), 1);
    baby.dispose();
  });
  it('waits, not stuck and not following, when the cat is far behind', () => {
    const baby = makeMoonling({ scene: new THREE.Scene(), groundY: P.moonY }, { at: { x: 5, z: -30 } }, {});
    const mover = leadMover({ start: { x: 5, z: -30 }, home: { x: 14, z: -22 }, near: 1.8, far: 7, call: 12, speed: 1.9, trail: true });
    let st = mover.init();
    for (let i = 0; i < 100; i++) { st = mover.step(st, { x: 5, z: -60, running: false }, 0.05); baby.walkTo(st, 1.9); baby.update(0.05); }
    expect(near(baby.group.position, { x: 5, z: -30 })).toBeLessThan(0.01);
    baby.dispose();
  });
});

// ---- the live part -----------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
const JOB = variants[0];
function rig(extra = {}, flags = flagsFresh(), recipe = JOB) {
  const r = makeRig((c) => { c.session.areaData = { jobFlags: flags }; return startJob(c); }, { dom, recipe, scene, ground: { y: P.moonY }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };

describe('the Moon job: what is on screen at once (budgets)', () => {
  it('in every step: two moonlings and nothing else of the job\'s own, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const r = rig();
    r.at(0, 0, 45);
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      expect(scene.children.filter((o) => o.name === 'moon-moonling'), `step ${i}`).toHaveLength(2);
      expect(scene.children.filter((o) => o.name === 'person-actor' || o.name?.startsWith('critter')), `step ${i}`).toHaveLength(0);
      expect(draws(scene)).toBeLessThanOrEqual(60);
      expect(tris(scene)).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message ?? c[1])).toEqual([]);
    r.job.dispose();
    expect(scene.children.filter((o) => o.name === 'moon-moonling')).toEqual([]);
  });
  it('a walk with no Pip (a bare scene) still runs: nothing to drive, no error', () => {
    const r = makeRig((c) => startJob(c), { dom, recipe: JOB, scene, ground: { y: P.moonY } });
    expect(r.job).not.toBeNull();
    r.frames(30);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
  });
  it('the job runs the same in reduced motion: no error, nothing bounces', () => {
    const r = rig({ reducedMotion: true });
    r.frames(30);
    for (let i = 0; i < JOB.steps.length; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
    r.frames(40);
    expect(r.note.mock.calls).toEqual([]);
    expect(r.job.done).toBe(true);
  });
});

describe('the Moon job: Pip, driven', () => {
  // (the walk's life updates Pip every frame, through the object's own update; the rig does not, so each frame here does it too)
  const tick = (r, flags, t) => { r.frame(0.1); flags.pip.update(0.1, t * 0.1, { x: r.session.cat.position.x, y: 0, z: r.session.cat.position.z, perched: false }); };
  it('is held from the first frame: his head toward the way he rolls (the crater\'s south rim), waiting for the cat when she is far behind and going on when she is near', () => {
    const flags = flagsFresh(scene);
    const r = rig({}, flags);
    r.at(0, 0, 45);
    for (let i = 0; i < 3; i++) tick(r, flags, i);
    const way = { x: D.PIP_RIM.x - flags.pip.position.x, z: D.PIP_RIM.z - flags.pip.position.z };
    expect(Math.sin(flags.pip.group.rotation.y) * way.x + Math.cos(flags.pip.group.rotation.y) * way.z).toBeGreaterThan(0.95 * Math.hypot(way.x, way.z));
    expect(way.z).toBeLessThan(0); // north: toward the crater
    for (let i = 3; i < 103; i++) tick(r, flags, i);
    const p1 = { ...flags.pip.position };
    for (let i = 0; i < 20; i++) tick(r, flags, i);
    expect(near(flags.pip.position, p1), 'waiting').toBeLessThan(0.01);
    expect(near(p1, D.PIP_RIM)).toBeGreaterThan(1);
    r.at(p1.x, 0, p1.z + 3);
    for (let i = 0; i < 10; i++) tick(r, flags, i);
    expect(near(flags.pip.position, p1)).toBeGreaterThan(0.2);
  });
  it('does not follow the cat while held (the cat walks off, he stays where the job put him), rolls his wheel while he moves, and is the same Pip object throughout', () => {
    const flags = flagsFresh(scene);
    const pip = flags.pip, update0 = pip.update;
    const r = rig({}, flags);
    expect(pip.update).not.toBe(update0);
    const wheel = pip.group.getObjectByName('pip:wheel');
    const before = wheel.rotation.x;
    for (let i = 0; i < 20; i++) { r.at(pip.position.x, 0, pip.position.z + 3); tick(r, flags, i); }
    expect(wheel.rotation.x).not.toBe(before); // (rolling toward the rim, the cat close behind)
    r.at(40, 0, 45);
    for (let i = 0; i < 20; i++) tick(r, flags, i);
    expect(near(pip.position, { x: 40, z: 45 })).toBeGreaterThan(20); // (the cat has gone far off: he waits, he does not follow her)
    r.job.dispose();
    expect(pip.update).toBe(update0);
  });
  it('reaches the rim when the cat keeps up, looks at the crater, then faces the ridge on step 2 and beeps', () => {
    const flags = flagsFresh(scene);
    const r = rig({}, flags);
    for (let i = 0; i < 500; i++) { r.at(flags.pip.position.x, 0, flags.pip.position.z + 3); tick(r, flags, i); if (near(flags.pip.position, D.PIP_RIM) < 0.1) break; }
    expect(near(flags.pip.position, D.PIP_RIM)).toBeLessThan(0.2);
    for (let i = 0; i < 30; i++) tick(r, flags, i);
    const want = (to) => Math.atan2(to.x - flags.pip.position.x, to.z - flags.pip.position.z);
    expect(Math.cos(flags.pip.group.rotation.y - want(D.CRATER))).toBeGreaterThan(0.99);
    r.job.credit({ job: JOB.id, step: 0 });
    for (let i = 0; i < 30; i++) tick(r, flags, i);
    expect(Math.cos(flags.pip.group.rotation.y - want(JOB.steps[1].beacon.at))).toBeGreaterThan(0.99);
    expect(flags.pip.lantern).toBeGreaterThan(0.5);
  });
  it('is let go (and follows the cat again, from her footprints, not his old ones) when the job is disposed early, and when it finishes', () => {
    const flags = flagsFresh(scene);
    const update0 = flags.pip.update;
    const r = rig({}, flags);
    r.frames(5);
    expect(flags.pip.update).not.toBe(update0);
    r.job.dispose();
    expect(flags.pip.update).toBe(update0);
    expect(flags.pip.crumbs).toHaveLength(0);
    const f2 = flagsFresh(scene);
    const u2 = f2.pip.update;
    const r2 = rig({}, f2);
    for (let i = 0; i < JOB.steps.length; i++) { r2.frames(2); r2.job.credit({ job: JOB.id, step: i }); }
    r2.frames(60);
    expect(f2.pip.update).toBe(u2);
    expect(r2.note.mock.calls).toEqual([]);
  });
  it('a Pip still asleep (the story is not told) is never driven', () => {
    const sc = new THREE.Scene();
    const pip = createPip({ scene: sc, ground: { y: () => 0 }, colliders: [], awake: false });
    const update0 = pip.update;
    const r = rig({}, { life: { base: { pip } } });
    r.frames(30);
    pip.update(0.1, 1, { x: 0, y: 0, z: 45 });
    expect(pip.update).toBe(update0);
    expect(pip.state).toBe('asleep');
    expect(near(pip.position, P.PIP_SLEEP)).toBeLessThan(0.01);
  });
});

describe('the Moon job: the little one and the mum', () => {
  for (const [n, variant] of variants.slice(0, 2).entries()) {
    it(`pillar ${n}: the little one springs away north, bounces up the ridge to the pillar's top and squeaks there; she must climb (reach); it follows her down and home`, () => {
      const top = variant.steps[1].where;
      const r = rig({}, flagsFresh(), variant);
      r.at(D.CRATER.x, 0, D.CRATER.z + 9);
      const baby = () => scene.children.filter((o) => o.name === 'moon-moonling').find((o) => o.scale.x < 3);
      r.job.credit({ job: JOB.id, step: 0 }); r.frames(2);
      expect(near(baby().position, D.BABY_START)).toBeLessThan(3);
      r.frames(40);
      expect(near(baby().position, D.BABY_START), 'on its way, not waiting').toBeGreaterThan(5);
      r.frames(260); // about 26 s
      expect(near(baby().position, top)).toBeLessThan(0.3);
      expect(baby().position.y).toBeGreaterThan(top.y - 0.1); // up on the pillar, not beside it
      // standing at the foot is not it: the step wants her up there
      r.at(top.x + 2.3, P.moonY(top.x + 2.3, top.z), top.z);
      r.frames(10);
      expect(r.job.run.index).toBe(1);
      r.at(top.x, top.y, top.z);
      r.frames(10);
      expect(r.job.run.index, 'up there: the lead begins').toBe(2);
      r.frames(60);
      expect(near(baby().position, top)).toBeLessThan(0.3); // she has not moved: it waits
      // she walks down the pillars and home to the mum, 1.4 m/s; it follows her footprints
      const way = [[top.x, top.z, top.y], ...D.PILLARS.filter((p) => p.y < top.y).reverse().map((p) => [p.x, p.z, p.y]), [D.RETRY.x, D.RETRY.z, null], [D.MUM_AT.x, D.MUM_AT.z, null]];
      let leg = 0, x = way[0][0], z = way[0][1];
      for (let i = 0; i < 4000 && !r.job.done; i++) {
        const to = way[Math.min(leg + 1, way.length - 1)], d = near({ x, z }, { x: to[0], z: to[1] });
        if (d < 0.2 && leg + 1 < way.length - 1) leg++; else if (d > 0) { const step = Math.min(d, 0.14); x += ((to[0] - x) / d) * step; z += ((to[1] - z) / d) * step; }
        const here = way[leg][2] !== null && near({ x, z }, { x: way[leg][0], z: way[leg][1] }) < 1 ? way[leg][2] : P.moonY(x, z);
        r.at(x, here, z);
        r.frame(0.1);
      }
      expect(r.job.done, 'the job finished').toBe(true);
      expect(r.note.mock.calls).toEqual([]);
    });
  }
  it('the little one is hidden on step 1 and shows from step 2 on; the mum is in view from the glimpse on', () => {
    const r = rig();
    r.frames(3);
    const ml = () => scene.children.filter((o) => o.name === 'moon-moonling');
    expect(ml().filter((o) => o.visible).map((o) => o.scale.x)).toEqual([D.MUM_SCALE]);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(3);
    expect(ml().filter((o) => o.visible)).toHaveLength(2);
  });
  it('the finish: the two glow brighter, a chime, no error, and they stay until the walk ends', () => {
    const r = rig();
    for (let i = 0; i < JOB.steps.length; i++) { r.frames(2); r.job.credit({ job: JOB.id, step: i }); }
    r.frames(10);
    expect(scene.children.filter((o) => o.name === 'moon-moonling')).toHaveLength(2);
    r.frames(60);
    expect(scene.children.filter((o) => o.name === 'moon-moonling'), 'still there').toHaveLength(2);
    r.job.dispose();
    expect(scene.children.filter((o) => o.name === 'moon-moonling')).toHaveLength(0);
    expect(r.note.mock.calls).toEqual([]);
  });
});

describe('the Moon: Pip\'s postcard, the written guide, the arrow and the goal ring sit out on a job walk (and nothing changes without a job)', () => {
  const story = () => ({ moon: { step: M.STEP.replied } });
  // a real Moon life on a walk (the story told), made the way the walk makes it: jobActive says a job walk
  const mk = (jobActive) => {
    dom.restore(); // (the page the moon's sky is painted on is the canvas stub, not the job tests' fake page)
    const sc = new THREE.Scene();
    const a = build(sc);
    const state = story();
    const session = { pounceTime: 0, perched: null, hopLift: 0, fx: { burst() {} }, collectibleMeshes: new Map(), goldMice: { list: [] }, cat: { position: new THREE.Vector3(0, 0, 45) }, areaData: a };
    const life = a.life({ scene: sc, reducedMotion: false, tier: {}, progression: { state, recordSighting() {} }, roomSeed: 1, visits: 3, jobActive });
    return { sc, life, a, session, cam: new THREE.PerspectiveCamera(), cat: new THREE.Vector3(0, 0, 45) };
  };
  const frame = (w, n = 1) => { for (let i = 0; i < n; i++) w.life.update(0.016, 1 + i, w.cat, w.cam, w.session); };
  const startOn = (w, extra = {}) => { const r = makeRig((c) => { c.session.areaData = w.a; c.session.cat = w.session.cat; return startJob(c); }, { dom: { ...dom, hudRoot: dom.hudRoot }, recipe: JOB, scene: w.sc, ground: { y: P.moonY }, ...extra }); expect(r.job).not.toBeNull(); return r; };
  const props = (sc) => sc.children.filter((o) => /^moon:job/.test(o.name));
  it('hands the life over only on a job walk; without a job the life is as it was (the postcard has its plan, no goal is hidden, the world\'s flags are empty)', () => {
    const w = mk(false);
    frame(w, 2);
    expect(w.a.jobFlags.life).toBeNull();
    expect(w.life.job.plan).toBeTruthy();
    expect(w.life.base.goal()).not.toBeNull();
    expect(w.life.restoreErrand).toBeUndefined();
    w.life.dispose();
  });
  it('on a job walk the life is handed over, and the job\'s start quiets: the postcard is disposed (no prop, no goal, no prompt), the base points at nothing, the goal ring and column are hidden', () => {
    const w = mk(true);
    expect(w.a.jobFlags.life).toBe(w.life);
    frame(w, 2);
    expect(w.life.job.plan).toBeTruthy(); // (the postcard is made with the life: the job disposes it at its start)
    const r = startOn(w);
    frame(w, 3);
    expect(w.life.job.goal()).toBeNull();
    expect(w.life.job.promptAt(w.cat)).toBeNull();
    expect(props(w.sc)).toEqual([]);
    expect(w.life.base.goal()).toBeNull();
    expect(w.life.base.goalNow().g.kind).toBe('done');
    const ring = w.sc.getObjectByName('moon:goalring'), shaft = w.sc.getObjectByName('moon:goalshaft');
    expect(ring.visible).toBe(false);
    expect(shaft.visible).toBe(false);
    r.job.dispose();
  });
  it('without the quiet the base DOES point at today\'s postcard (and, once that is done, at the cave): so the test above is a real difference', () => {
    const w = mk(false);
    frame(w, 3);
    expect(w.life.base.goal().g.kind).toBe('job');
    w.life.dispose();
  });
  it('the base\'s once-a-walk cave hint is not said near the cave mouth on a job walk (jobFlags.quiet), and is without one', () => {
    for (const quiet of [true, false]) {
      const w = mk(true);
      w.a.jobFlags.quiet = quiet;
      const seen = [];
      const off = bus.on('discovery', (e) => seen.push(e.key));
      w.cat.set(P.MOUTH.x + 3, 0, P.MOUTH.z);
      for (let i = 0; i < 30; i++) w.life.update(0.05, i * 0.05, w.cat, w.cam, w.session);
      off();
      expect(seen.includes('moon-deep-hint'), `quiet ${quiet}`).toBe(!quiet);
      w.life.dispose();
    }
  });
  it('the quieted base update does not walk the scene every frame: the two meshes are found once (and looked for again about once a second while one is missing)', () => {
    const w = mk(true);
    const r = startOn(w);
    frame(w, 3);
    let calls = 0;
    const orig = w.sc.getObjectByName.bind(w.sc);
    w.sc.getObjectByName = (n) => { calls++; return orig(n); };
    frame(w, 60); // about a second of frames
    expect(calls).toBeLessThanOrEqual(4);
    expect(w.sc.getObjectByName('moon:goalring').visible).toBe(false);
    r.job.dispose();
  });
  it('the meow ring on a job walk does not point at the cave: the base\'s goal is the quiet point, the ring and column stay hidden', () => {
    const w = mk(true);
    const r = startOn(w);
    frame(w, 3);
    w.life.base.autoCall(false);
    frame(w, 5);
    expect(w.sc.getObjectByName('moon:goalring').visible).toBe(false);
    expect(w.sc.getObjectByName('moon:goalshaft').visible).toBe(false);
    expect(w.life.base.goalNow().g.kind).toBe('done');
    r.job.dispose();
    expect(w.a.jobFlags.quiet).toBe(false);
  });
  it('a job that is disposed early gives the guide, the ring and the lines back, but not the postcard (the errand does not come back mid-walk)', () => {
    const w = mk(true);
    const goal0 = w.life.base.goal, update0 = w.life.base.update;
    const r = startOn(w);
    frame(w, 3);
    r.job.dispose();
    expect(w.life.base.goal).toBe(goal0);
    expect(w.life.base.update).toBe(update0);
    frame(w, 60);
    expect(w.life.base.goal().g.kind).toBe('cave');
    expect(props(w.sc)).toEqual([]);
    expect(w.life.job.goal()).toBeNull();
  });
  it('a job that never started touches nothing: the life is handed over, the postcard is there, the guide points', () => {
    const w = mk(true);
    frame(w, 3);
    expect(w.life.job.plan).toBeTruthy();
    expect(w.life.base.goal().g.kind).toBeTruthy();
    w.life.dispose();
  });
  it('the whole job runs on a real Moon life, ending included, without an error, and the postcard stays quiet to the end', () => {
    const w = mk(true);
    const r = startOn(w);
    frame(w, 3);
    for (let i = 0; i < JOB.steps.length; i++) { r.frames(2); frame(w, 2); r.job.credit({ job: JOB.id, step: i }); }
    for (let i = 0; i < 40; i++) { r.frame(0.1); frame(w, 1); }
    expect(r.job.done).toBe(true);
    expect(r.note.mock.calls).toEqual([]);
    expect(w.life.base.goal().g.kind).toBe('cave'); // (the scene is over: the Moon is itself again, but for the postcard)
    expect(props(w.sc)).toEqual([]);
    r.job.dispose(); // (the walk ends: the two who stayed go with it)
    w.life.dispose();
  });
  it('the story gate: the Moon deals no job until step 8 (the reply), and the gate row is the mission\'s own number', () => {
    expect(STORY_DONE_STEP.moon).toBe(M.STEP.replied);
    expect(storyDone('moon', { moon: { step: M.STEP.replied - 1 } })).toBe(false);
    expect(storyDone('moon', story())).toBe(true);
    setJobsForced(true);
    try {
      expect(jobsApply({ areaId: 'moon', storyDone: false })).toBe(false);
      expect(jobsApply({ areaId: 'moon', storyDone: true })).toBe(true);
    } finally { setJobsForced(null); }
  });
  it('without ?jobs=1 the Moon deals nothing', () => {
    setJobsForced(false);
    try { expect(jobsApply({ areaId: 'moon', storyDone: true })).toBe(false); } finally { setJobsForced(null); }
    expect(planJob('moon', { search: '' })).toMatchObject({ id: 'moon-moonling' }); // (planJob only picks; jobsApply decides)
  });
});

// ---- the clarity fix (2026-12-11): step 1 is walked, the pillar and the way home are marked -----------------------
describe('the Moon job: step 1 is walked, and the far places are marked', () => {
  beforeAll(() => loadCueKit()); // (a walk fetches the shared marks with the place)
  const anchor = troubleAnchor(BASE);
  const marks = () => scene.children.filter((o) => o.name === 'cue:pillar' && o.visible);
  const answered = () => scene.children.some((o) => o.name === 'cue:rings' && o.userData.moonAnswer);

  it('the step list, ids, step radii, places and words are the ones main had', () => {
    expect([BASE.id, BASE.place, BASE.premise, BASE.finish, BASE.ending]).toEqual(['moon-moonling', 'moon', 'moon.job.moonling.premise', 'moon.job.moonling.finish', 'moon-moonling-home']);
    expect(variants.slice(0, 2).map((v) => v.steps.map((x) => [x.kind, x.where, x.stamp]))).toEqual([
      [['listen', { x: 16, z: 12, r: 9 }, '👂'], ['reach', { x: 7.5, z: -34.5, r: 1.6, y: 2.6 }, '🧗'], ['lead', { x: 11.5, z: 11.5, r: 3.5 }, '🏠']],
      [['listen', { x: 16, z: 12, r: 9 }, '👂'], ['reach', { x: 9.8, z: -37, r: 1.6, y: 5 }, '🧗'], ['lead', { x: 11.5, z: 11.5, r: 3.5 }, '🏠']],
    ]);
    expect(variants[0].steps.map((x) => x.kidSays)).toEqual([
      'Go to the crater where Pip shines his light.',
      'Go up the rock pillars. {Act} to hop up.',
      'Walk slowly to the crater. The little one follows.',
    ]);
    expect([jobText(BASE, 'premise'), jobText(BASE, 'finish')]).toEqual([LINES[BASE.premise], LINES[BASE.finish]]);
  });

  it('she notices it from outside the listen circle, whichever side she comes from, and not from the spawn itself', () => {
    const where = variants[0].steps[0].where, c = BASE.noticeAt;
    for (let a = 0; a < 72; a++) {
      const t = (a / 72) * 2 * Math.PI;
      expect(near({ x: c.x + Math.cos(t) * BASE.noticeR, z: c.z + Math.sin(t) * BASE.noticeR }, where), `side ${a}`).toBeGreaterThan(where.r + 0.5);
    }
    expect(near(P.MOON_SPAWN, c)).toBeGreaterThan(BASE.noticeR + 5);
  });

  it('step 1 is not done at the moment the job starts: she walks to the rim, and there the big moonling answers with rings', () => {
    const cue = createTroubleCue(BASE, anchor, {});
    const from = P.MOON_SPAWN, to = BASE.noticeAt, d = near(from, to);
    let at = null;
    for (let s = 0; !at && s < d; s += 0.2) {
      const c = { x: from.x + ((to.x - from.x) * s) / d, z: from.z + ((to.z - from.z) * s) / d };
      if (cue.update(0.1, c) === 'noticed') at = c;
    }
    cue.dispose();
    const r = rig();
    r.at(at.x, 0, at.z);
    r.frames(10);
    expect(near(at, variants[0].steps[0].where), 'a walk of a few metres is left').toBeGreaterThan(variants[0].steps[0].where.r + 3);
    expect(r.job.run.index, 'still step 1').toBe(0);
    const where = variants[0].steps[0].where, e = near(at, where);
    r.at(where.x + ((at.x - where.x) * (where.r - 0.5)) / e, 0, where.z + ((at.z - where.z) * (where.r - 0.5)) / e);
    r.frames(3);
    expect(r.job.run.index, 'at the rim').toBe(1);
    expect(answered(), 'the mum answers').toBe(true);
    r.frames(40);
    expect(answered(), 'only for a moment').toBe(false);
    r.job.dispose();
  });

  for (const reducedMotion of [false, true]) {
    it(`a pillar of light stands on the little one's rock in step 2 (every seed) and in the bowl in step 3${reducedMotion ? ', still under reduced motion' : ''}`, () => {
      for (const seed of SEEDS) {
        const recipe = BASE.resolve(seed), top = recipe.steps[1].where;
        const r = rig({ reducedMotion }, flagsFresh(), recipe);
        r.at(D.PIP_RIM.x, 0, D.PIP_RIM.z);
        r.frames(1);
        expect(marks(), 'none on step 1').toHaveLength(0);
        r.job.credit({ job: JOB.id, step: 0 });
        r.frames(3);
        expect(marks(), `seed ${seed}`).toHaveLength(1);
        const m = marks()[0];
        expect([m.position.x, m.position.y, m.position.z]).toEqual([top.x, top.y, top.z]);
        const still = [...m.position.toArray(), ...m.scale.toArray()];
        r.frames(20);
        expect([...m.position.toArray(), ...m.scale.toArray()]).toEqual(still);
        r.job.credit({ job: JOB.id, step: 1 });
        r.frames(3);
        expect(marks(), `seed ${seed}`).toHaveLength(1);
        expect(near(marks()[0].position, D.MUM_AT)).toBeLessThan(0.1);
        expect(marks()[0].position.y).toBeCloseTo(P.moonY(D.MUM_AT.x, D.MUM_AT.z), 3);
        r.job.dispose();
        expect(scene.children.filter((o) => o.name === 'cue:pillar' || o.userData.moonAnswer)).toEqual([]);
      }
    });
  }

  it('with the marks in, each step still keeps the job\'s own ceilings: 60 draws, 13,000 triangles, no shadow caster', () => {
    const r = rig();
    r.at(D.PIP_RIM.x, 0, D.PIP_RIM.z);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(3);
      expect(draws(scene), `step ${i}`).toBeLessThanOrEqual(60);
      expect(tris(scene), `step ${i}`).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      r.job.credit({ job: JOB.id, step: i });
    }
    r.job.dispose();
  });

  it('a pillar that is in the scene but hidden (the Moon keeps one) does not put the job\'s mark away', () => {
    const idle = new THREE.Group();
    idle.name = 'cue:pillar';
    idle.visible = false;
    scene.add(idle);
    const r = rig();
    r.at(D.PIP_RIM.x, 0, D.PIP_RIM.z);
    r.frames(1);
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(3);
    expect(marks()).toHaveLength(1);
    r.job.dispose();
  });

  it('never two pillars in view: the job\'s own steps aside when she asks and the help ladder puts one up', () => {
    const r = rig();
    r.at(D.PIP_RIM.x, 0, D.PIP_RIM.z);
    r.frames(1);
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(3);
    r.job.ask();
    r.frames(5);
    expect(marks()).toHaveLength(1);
    r.job.dispose();
  });
});
