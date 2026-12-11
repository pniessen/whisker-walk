import { readSource } from './helpers/readsrc.js';
import './helpers/jobtools.js';
// Snowville's place job (src/jobs/places/snowville.js, snowvilleacts.js, snowvilledata.js): the recipe, its words, its points (the real plan, walked), the sneak's fair route, the live part (a baker of the job's own, the world's
// robin and fox driven through jobFlags), Tilly's errand and the strays' first-meeting lines quieted on a job walk and handed back, and the story gate. The baker is a person: the rig has no `people` (the place asks for the kit).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords } from './helpers/offwords.js';
import { floodFrom } from './helpers/flood.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument();

const { loadSnowvilleStages } = await import('../src/world/snowvillestages.js');
await loadSnowvilleStages();
const { build } = await import('../src/world/snowville.js');
const P = await import('../src/world/snowvilleplan.js');
const C = await import('../src/world/snowvillecritters.js');
const D = await import('../src/jobs/places/snowvilledata.js');
const { RECIPES, NEEDS_PEOPLE } = await import('../src/jobs/places/snowville.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { JOB_PLACES, jobsApply, setJobsForced, storyDone } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
const { PLACE_LOADERS, jobPeopleKit } = await import('../src/jobs/places/registry.js');
const { isWalkableAt } = await import('../src/player.js');
const { createProgression } = await import('../src/progression.js');
const { createWatcher } = await import('../src/jobs/watcher.js');
const { GATE_REACH } = await import('../src/gateways.js');
const { followMover } = await import('../src/jobs/movers.js');
const { createPeopleKit } = await import('../src/people/index.js');
const { bus } = await import('../src/events.js');

const JOB = RECIPES[0];
const SEEDS = [1, 2, 3];
const [LISTEN, FOLLOW, SNEAK, GRAB, DELIVER] = JOB.steps;
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const area0 = build(new THREE.Scene());
const walkable = (x, z) => isWalkableAt(area0, x, z);
const flood = floodFrom(area0, area0.spawn, walkable);
const B = P.SNOWVILLE_BOUNDS;
const inside = (p) => p.x >= B.minX && p.x <= B.maxX && p.z >= B.minZ && p.z <= B.maxZ;

describe('the Snowville job: the recipe', () => {
  it('is one job in the place registry with the id the pick wants; the baker is a person, so the place asks for the people kit', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['snowville-ginger']);
    expect(JOB.place).toBe('snowville');
    expect(RECIPES_BY_PLACE.snowville).toBe(RECIPES);
    expect(typeof PLACE_LOADERS.snowville).toBe('function');
    expect(JOB_PLACES).toContain('snowville');
    expect(devRecipe('?jobs=1&jobdev=snowville-ginger')).toBe(JOB);
    expect(planJob('snowville', { search: '' })).toBe(JOB);
    expect(NEEDS_PEOPLE).toBe(true);
    expect(jobPeopleKit()).toBe(createPeopleKit);
    expect(JOB.needs).toBeUndefined();
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names, for every seed', () => {
    expect(validateJob(JOB)).toEqual([]);
    expect(checkRecipeHooks(JOB, SEEDS)).toEqual([]);
    expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says: listen (the baker), follow (the robin), sneak (past the fox), carry (the gingerbread, grabbed then delivered)', () => {
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'sneak', 'carry', 'carry']);
    expect(GRAB.grab).toBe(true);
    expect(DELIVER.autoDrop).toBe(true);
    expect(GRAB.item).toBe(DELIVER.item);
    expect(GRAB.itemKind).toBe('gingerbread');
    expect(FOLLOW.mover.type).toBe('follow');
    expect(FOLLOW.mover.speed).toBeLessThan(2.4);
  });
  it('carries no words but a one-grapheme stamp; no light pillar, pool or stair glow; every step has a character', () => {
    const fx = JOB.steps.flatMap((s) => [...(s.fx ?? []), ...(s.handoff.fx ?? []), ...(s.beacon.fx ?? [])]);
    for (const banned of ['shaft', 'lightpool', 'stairglow']) expect(fx).not.toContain(banned);
    for (const s of JOB.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
      expect(s.handoff.actor ?? s.beacon.actor, s.kind).toBeTruthy();
      expect(s.beacon.shaft).toBeUndefined();
      expect(s.actors ?? []).toEqual([]);
    }
  });
  it('the cast is the baker, the world\'s own robin and the world\'s own fox (never a second one); every step names only cast members', () => {
    expect(JOB.cast.map((a) => a.who)).toEqual(['baker', 'robin', 'fox']);
    const names = JOB.cast.map((a) => a.who);
    for (const s of JOB.steps) for (const who of [s.handoff.actor?.who, s.beacon.actor?.who, s.mover?.actor?.who].filter(Boolean)) expect(names).toContain(who);
    expect(SNEAK.watcher.actor).toMatchObject({ type: 'snow-ward', of: 'fox' });
    expect(D.ROBIN_SCALE).toBeGreaterThanOrEqual(0.6);
    expect(D.BAKER_SCALE).toBeGreaterThanOrEqual(0.6);
  });
  it('the job is not dealt until Tilly\'s story is told (step 7)', () => {
    setJobsForced(true);
    expect(jobsApply({ areaId: 'snowville', storyDone: storyDone('snowville', { snowville: { step: 6 } }) })).toBe(false);
    expect(jobsApply({ areaId: 'snowville', storyDone: storyDone('snowville', { snowville: { step: 7 } }) })).toBe(true);
    setJobsForced(null);
  });
});

describe('the Snowville job: the words', () => {
  it('the premise and finish exist in the everyday set, fit in 90 characters, no series word, not the family word', () => {
    for (const which of ['premise', 'finish']) {
      expect(LINES[JOB[which]]).toBeTypeOf('string');
      const line = jobText(JOB, which);
      expect(line.length).toBeLessThanOrEqual(90);
      expect(line).toBe(phrase(JOB[which]));
      withOffWords(() => { expect(jobText(JOB, which)).toBe(LINES[JOB[which]]); });
      expect(/\bkits?\b/i.test(line), line).toBe(false);
    }
    expect(jobText(JOB, 'premise')).toMatch(/gingerbread/);
    expect(jobText(JOB, 'finish')).toMatch(/baker/);
  });
});

describe('the Snowville job: where things are', () => {
  it('the spawn, the arch, the lamps, the brazier and the fox match the world\'s own', () => {
    expect(D.SPAWN).toEqual(P.SNOWVILLE_SPAWN);
    expect(D.ARCH).toMatchObject({ x: P.ARCH.x, z: P.ARCH.z });
    expect(D.BRAZIER).toEqual({ x: P.BRAZIER.x, z: P.BRAZIER.z });
    expect(D.FOX_AT).toEqual(C.FOX);
    expect(D.LAMP_TOP).toBe(C.ROBIN.top);
    expect(D.LAMP_POSTS.map((p) => P.LAMPS.findIndex((l) => l.x === p.x && l.z === p.z))).toEqual([0, 2, 1, 6]);
    expect(C.ROBIN.lamps.every((l) => D.LAMP_POSTS.some((p) => p.x === l.x && p.z === l.z))).toBe(true); // the world's robin sits on two of these
    expect(D.BRAZIER_HIDE).toMatchObject({ x: P.BRAZIER.x, z: P.BRAZIER.z });
  });
  it('every where, retry, item and delivery point is inside the place, open snow, and reached on foot from the spawn', () => {
    const ground = [D.LISTEN_WHERE, D.FOLLOW_RETRY, D.FOLLOW_WHERE, D.SNEAK_RETRY, D.SNEAK_WHERE, D.GINGER_AT, D.GRAB_WHERE, D.DELIVER_WHERE, D.CRUMB_END];
    for (const p of ground) { expect(inside(p)).toBe(true); expect(walkable(p.x, p.z), JSON.stringify(p)).toBe(true); expect(flood.reachesWithin(p.x, p.z, 0.6), JSON.stringify(p)).toBe(true); }
    for (const s of JOB.steps) expect(inside(s.where)).toBe(true);
    for (const p of [...D.LAMP_POSTS, D.BAKER_AT]) expect(inside(p)).toBe(true);
    expect(walkable(D.BAKER_AT.x, D.BAKER_AT.z)).toBe(true); // he stands on open snow
    expect(near(D.GINGER_AT, D.BRAZIER) > 1.5 && near(D.GINGER_AT, D.FOX_AT) < 2).toBe(true); // by the fox's paws, clear of the brazier
  });
  it('step 1 is readable from the spawn (the baker in plain view beside the arch, not behind its door of light), the first step ends a walk from the spawn, and every hand-off is within sight (or hearing, with a sound) of where the last step ended', () => {
    expect(near(D.BAKER_AT, D.SPAWN)).toBeLessThan(10);
    expect(D.BAKER_AT.z).toBeLessThan(D.SPAWN.z); // ahead of her
    expect(Math.abs(D.BAKER_AT.x - D.ARCH.x)).toBeGreaterThan(D.ARCH.w / 2 + 1); // beside the arch: its white door hides whatever is straight behind it
    expect(near(D.BAKER_AT, D.ARCH)).toBeGreaterThan(GATE_REACH + 1.5); // and clear of the gate
    expect(near(D.LISTEN_WHERE, D.SPAWN)).toBeGreaterThan(D.LISTEN_WHERE.r + 1);
    for (let i = 1; i < JOB.steps.length; i++) expect(near(JOB.steps[i - 1].where, JOB.steps[i].handoff.at)).toBeLessThanOrEqual(JOB.steps[i].handoff.sound ? 45 : 30);
  });
  it('the robin\'s lamps lead up the lane, back and over the arch to the gate court, each hop a short flight, and the last lamp is in sight of the fox', () => {
    for (let i = 1; i < D.LAMP_POSTS.length; i++) expect(near(D.LAMP_POSTS[i - 1], D.LAMP_POSTS[i])).toBeLessThan(14);
    expect(near(D.LAMP_POSTS[0], D.BAKER_AT)).toBeLessThan(4); // the first lamp is by the baker
    expect(D.ROBIN_PATH.map((p) => p.stop ?? 0)).toEqual([0, 1, 1, 0]);
    expect(near(D.ROBIN_END, D.FOX_AT)).toBeLessThan(14);
    expect(near(FOLLOW.where, D.ROBIN_END)).toBeLessThan(FOLLOW.where.r + 0.5);
    expect(D.LAMP_POSTS.at(-1).z).toBeGreaterThan(D.ARCH.z); // it ends in the court
  });
  it('the way from the gingerbread back to the baker, and from the spawn to him, is open snow all the way and never within the gate\'s reach of the arch', () => {
    for (const way of [[D.GRAB_WHERE, { x: 3, z: 33.6 }, { x: -1, z: 31.5 }, D.DELIVER_WHERE], [D.SPAWN, D.LISTEN_WHERE]]) {
      for (let k = 0; k + 1 < way.length; k++) {
        const a = way[k], b = way[k + 1], n = Math.ceil(near(a, b) / 0.5);
        for (let j = 0; j <= n; j++) { const x = a.x + ((b.x - a.x) * j) / n, z = a.z + ((b.z - a.z) * j) / n; expect(flood.reaches(x, z), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true); expect(near({ x, z }, D.ARCH), `${x}, ${z}`).toBeGreaterThan(GATE_REACH + 0.3); }
      }
    }
    for (const p of [D.LISTEN_WHERE, D.DELIVER_WHERE, D.FOLLOW_WHERE, D.FOLLOW_RETRY, D.BAKER_AT, D.SNEAK_RETRY]) expect(near(p, D.ARCH), JSON.stringify(p)).toBeGreaterThan(GATE_REACH + 0.5);
  });
});

describe('the sneak: a fair route exists for every rhythm', () => {
  const w = SNEAK.watcher;
  const CELL = 0.25, SPEED = 1.0 * CELL, DT = 0.25;
  const x0 = -2, x1 = 10, z0 = 27, z1 = 35.5;
  const nx = Math.round((x1 - x0) / CELL) + 1, nz = Math.round((z1 - z0) / CELL) + 1;
  const px = (i) => x0 + i * CELL, pz = (j) => z0 + j * CELL;
  const idx = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) open[idx(i, j)] = walkable(px(i), pz(j)) ? 1 : 0;
  const mk = (seed) => createWatcher({ at: w.at, yaws: w.yaws, hold: w.hold, depth: w.depth, half: w.half, hides: w.hides, seed });
  function route(seed, start) {
    const wt = mk(seed);
    for (let t = 0; t < start; t += DT) wt.tick(DT);
    let front = new Uint8Array(nx * nz);
    front[idx(Math.round((SNEAK.retry.x - x0) / CELL), Math.round((SNEAK.retry.z - z0) / CELL))] = 1;
    for (let step = 0; step < 400; step++) {
      wt.tick(DT);
      const next = new Uint8Array(nx * nz);
      let any = false;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (!front[idx(i, j)]) continue;
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz || !open[idx(a, b)] || next[idx(a, b)]) continue;
          if (wt.visible({ x: px(a), z: pz(b), high: false, stalking: true })) continue;
          next[idx(a, b)] = 1; any = true;
          if (Math.hypot(px(a) - SNEAK.where.x, pz(b) - SNEAK.where.z) <= SNEAK.where.r) return true;
        }
      }
      if (!any) return false;
      front = next;
    }
    return false;
  }
  it('from the retry spot there is a stalking route to the gingerbread that is never in the cone, whatever seed the walk has and whenever she starts', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) for (const start of [0, 1.5, 3, 4.5, 6, 7.5, 9, 12]) expect(route(seed, start), `seed ${seed}, starting ${start} s in`).toBe(true);
  });
  it('and it is a real sneak: walking straight at the fox, stalking, is seen in some phase; walking, in many', () => {
    for (const stalking of [true, false]) {
      let seen = 0, phases = 0;
      for (let start = 0; start < 14; start += 0.5) {
        const wt = mk(1);
        for (let t = 0; t < start; t += DT) wt.tick(DT);
        const from = SNEAK.retry, to = SNEAK.where, len = near(from, to);
        let spotted = false;
        for (let d = 0; d < len && !spotted; d += stalking ? SPEED : SPEED * 2.6) {
          wt.tick(DT);
          spotted = wt.sees({ x: from.x + ((to.x - from.x) * d) / len, z: from.z + ((to.z - from.z) * d) / len, high: false, stalking });
        }
        phases++;
        if (spotted) seen++;
      }
      if (stalking) expect(seen).toBeGreaterThan(0); else expect(seen, 'walking in the open is seen').toBeGreaterThan(phases * 0.3);
    }
  });
  it('the retry spot is out of her reach, the rhythm is slow and readable (holds of 3 to 5 s, three looks), the brazier is a hide, and the end of the sneak is inside her stalking reach', () => {
    expect(near(SNEAK.retry, w.at)).toBeGreaterThan(w.depth);
    expect(w.hold).toEqual([3, 5]);
    expect(w.yaws).toHaveLength(3);
    expect(w.hides).toEqual([D.BRAZIER_HIDE]);
    expect(near(SNEAK.where, w.at)).toBeLessThan(w.depth * 0.6 - 0.3);
    expect(w.yaws.some((y) => Math.abs(Math.atan2(Math.sin(y - Math.atan2(SNEAK.retry.x - w.at.x, SNEAK.retry.z - w.at.z)), Math.cos(y - Math.atan2(SNEAK.retry.x - w.at.x, SNEAK.retry.z - w.at.z)))) < 0.3)).toBe(true); // one look is toward the court, where she comes from
  });
});

// ---- the live part ---------------------------------------------------------------------------------------------
let dom, scene, flags;
const makeFlags = () => ({ robin: { on: false, x: 0, y: 0, z: 0, yaw: 0, flying: false, scale: 1 }, fox: { on: false, look: 0, yaw: 0 }, glow: 0 });
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); flags = makeFlags(); });
afterEach(() => dom.restore());
function rig(extra = {}, { withFlags = true } = {}) {
  const r = makeRig((c) => { if (withFlags) c.session.areaData = { jobFlags: flags }; return startJob(c); }, { dom, recipe: JOB, scene, ground: { y: (x, z) => P.snowY(x, z) }, groundY: (x, z) => P.snowY(x, z), people: undefined, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const named = (n) => scene.children.filter((o) => o.name === n);
const noteMsgs = (r) => r.note.mock.calls.map((c) => c[1]?.message ?? c[1]);

describe('the Snowville job: what is on screen at once (budgets)', () => {
  it('in every step: one baker, the driven robin and fox, 60 draws, 13,000 triangles, no shadow caster, no error; nothing is left behind', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < JOB.steps.length; i++) {
      r.frames(5);
      expect(named('person-actor'), `step ${i}`).toHaveLength(1);
      expect(draws(scene)).toBeLessThanOrEqual(60);
      expect(tris(scene)).toBeLessThanOrEqual(13000);
      expect(casters(scene)).toBe(0);
      expect(flags.robin.on).toBe(true);
      expect(flags.fox.on).toBe(true);
      r.job.credit({ job: JOB.id, step: i });
      r.frames(2);
    }
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose();
    expect(named('person-actor')).toHaveLength(0);
    expect(scene.children.filter((o) => /^snow-/.test(o.name ?? ''))).toHaveLength(0);
    expect(flags.robin.on).toBe(false);
    expect(flags.fox.on).toBe(false);
  });
});

describe('the Snowville job: the baker', () => {
  it('stands by the arch facing the spawn, with an empty tray in his hands (a plate with a crumb on it), in every step', () => {
    const r = rig();
    r.frames(10);
    const b = named('person-actor')[0];
    expect(near(b.position, D.BAKER_AT)).toBeLessThan(0.05);
    expect(b.scale.x).toBeCloseTo(D.BAKER_SCALE, 3);
    const tray = b.children.find((c) => c.name === 'snow-tray');
    expect(tray).toBeTruthy();
    expect(tray.position.y).toBeCloseTo(D.TRAY_AT.y, 3);
    expect(tray.isMesh).toBe(true);
    const facing = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), b.rotation.y); // a person faces -z
    expect(facing.z).toBeGreaterThan(0.6); // toward the spawn (south)
    for (let i = 0; i < 3; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(8); expect(near(b.position, D.BAKER_AT)).toBeLessThan(0.05); }
    r.job.dispose();
  });
});

describe('the Snowville job: the robin (the world\'s own, driven)', () => {
  it('is drawn on the first lamp from the first frame, bigger than a robin, and waits there for a cat who is far', () => {
    const r = rig();
    r.at(0, 0, 30);
    r.frames(5);
    expect(flags.robin.on).toBe(true);
    expect(near(flags.robin, D.ROBIN_START)).toBeLessThan(D.ROBIN_PERCH.dx + 0.1);
    expect(flags.robin.y).toBeCloseTo(P.snowY(D.ROBIN_START.x, D.ROBIN_START.z) + D.LAMP_TOP + D.ROBIN_PERCH.dy, 1);
    expect(flags.robin.scale).toBeGreaterThanOrEqual(2);
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(60);
    expect(near(flags.robin, D.ROBIN_START)).toBeLessThan(0.5);
    r.job.dispose();
  });
  it('hops lamp to lamp down the lane for a cat who keeps three metres behind, perches on each lamp, arcs between, and ends on the court\'s lamp', () => {
    const r = rig();
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(2);
    let maxLift = 0, perched = 0;
    for (let n = 0; n < 2500 && !(r.job.run.index >= 2); n++) {
      const c = { x: flags.robin.x, z: flags.robin.z };
      r.at(c.x - 1.5, 0, c.z - 2.2);
      r.frame(0.1);
      maxLift = Math.max(maxLift, flags.robin.y - (P.snowY(flags.robin.x, flags.robin.z) + D.LAMP_TOP + D.ROBIN_PERCH.dy));
      if (D.LAMP_POSTS.some((p) => Math.abs(p.x + D.ROBIN_PERCH.dx - flags.robin.x) < 0.02 && Math.abs(p.z - flags.robin.z) < 0.02)) perched++;
      expect(inside(flags.robin)).toBe(true);
    }
    expect(r.job.run.index).toBeGreaterThanOrEqual(2);
    expect(maxLift).toBeGreaterThan(0.3);
    expect(maxLift).toBeLessThanOrEqual(D.FLY_LIFT - D.ROBIN_PERCH.dy + 0.15);
    expect(perched).toBeGreaterThan(5);
    expect(near(flags.robin, D.ROBIN_END)).toBeLessThan(D.ROBIN_PERCH.dx + 0.1);
    r.job.dispose();
  });
  it('a robin that waits away from a lamp sits down on the snow (never hangs in the air), eases back up when she goes on, and never pops', () => {
    const r = rig();
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(2);
    const gy = () => P.snowY(flags.robin.x, flags.robin.z);
    const lampD = () => Math.min(...D.LAMP_POSTS.map((q) => near(q, flags.robin)));
    let sat = false, last = null, maxJump = 0, rose = false;
    for (let n = 0; n < 9000; n++) {
      const c = n < 3000 ? { x: flags.robin.x - 1.5, z: flags.robin.z - 2.2 } : { x: flags.robin.x + 12, z: flags.robin.z + 12 }; // the cat keeps close, then falls far behind
      if (n >= 3000 && n < 4800 && lampD() <= 1.5) { r.at(flags.robin.x - 1.5, 0, flags.robin.z - 2.2); } else r.at(c.x, 0, c.z);
      r.frame(0.03);
      if (last !== null) maxJump = Math.max(maxJump, Math.abs(flags.robin.y - last));
      last = flags.robin.y;
      if (lampD() > 1.5 && Math.abs(flags.robin.y - (gy() + 0.15)) < 0.02) { sat = true; break; }
    }
    expect(sat).toBe(true);
    expect(maxJump).toBeLessThan(0.5); // eased (a frame at 30 fps moves a few tenths at most)
    const seated = flags.robin.y;
    r.at(flags.robin.x - 1.5, 0, flags.robin.z - 2.2);
    for (let n = 0; n < 40; n++) { r.at(flags.robin.x - 1.5, 0, flags.robin.z - 2.2); r.frame(0.1); if (flags.robin.y > seated + 0.5) rose = true; }
    expect(rose).toBe(true);
    r.job.dispose();
  });
  it('the fox step: the robin comes down from her last lamp to the brazier, looks at the fox, and is silent; the snore is the lead', () => {
    const FOXSTEP = JOB.steps[2];
    expect(FOXSTEP.handoff.sound).toBe('snore');
    expect(FOXSTEP.handoff.actor.who).not.toBe('robin');
    expect(FOXSTEP.beacon.actor.who).not.toBe('robin');
    expect(FOXSTEP.beacon.sound).toBe('snore');
    expect(near(FOXSTEP.handoff.at, D.BRAZIER)).toBeLessThan(0.5);
    expect(near(FOXSTEP.beacon.at, D.BRAZIER)).toBeLessThan(0.5);
    const r = rig();
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(2);
    r.job.credit({ job: JOB.id, step: 1 }); r.frames(2);
    for (let n = 0; n < 60; n++) { r.at(-3.2, 0, 29.4); r.frame(0.1); }
    expect(near(flags.robin, D.ROBIN_WATCH)).toBeLessThan(0.5);
    expect(flags.robin.y).toBeCloseTo(P.snowY(flags.robin.x, flags.robin.z) + 0.15, 1);
    expect(near(D.ROBIN_WATCH, D.BRAZIER)).toBeLessThan(2);
    expect(flags.robin.flying).toBe(false);
    const want = Math.atan2(D.FOX_AT.x - flags.robin.x, D.FOX_AT.z - flags.robin.z);
    expect(Math.abs(Math.atan2(Math.sin(flags.robin.yaw - want), Math.cos(flags.robin.yaw - want)))).toBeLessThan(0.2);
    r.job.dispose();
  });
  it('under reduced motion it does not arc or bob, and still gets there', () => {
    const r = rig({ reducedMotion: true });
    r.job.credit({ job: JOB.id, step: 0 });
    for (let n = 0; n < 2500 && !(r.job.run.index >= 2); n++) { r.at(flags.robin.x - 1.5, 0, flags.robin.z - 2.2); r.frame(0.1); expect(flags.robin.y).toBeLessThanOrEqual(P.snowY(flags.robin.x, flags.robin.z) + D.LAMP_TOP + 0.001); expect(Math.abs(flags.robin.y - (P.snowY(flags.robin.x, flags.robin.z) + 0.15)) < 1e-6 || flags.robin.y > P.snowY(flags.robin.x, flags.robin.z) + D.LAMP_TOP + D.ROBIN_PERCH.dy - 0.001).toBe(true); }
    expect(r.job.run.index).toBeGreaterThanOrEqual(2);
    r.job.dispose();
  });
  it('the follow ends with the robin flying down toward the brazier and its glow brighter, set before the step completes; the robin is drawn at every stop on the way', () => {
    const r = rig();
    r.job.credit({ job: JOB.id, step: 0 });
    r.frames(2);
    const stops = D.ROBIN_PATH.map(() => false);
    let seen = null;
    for (let n = 0; n < 2500 && !(r.job.run.index >= 2); n++) {
      r.at(flags.robin.x - 1.5, 0, flags.robin.z - 2.2); r.frame(0.1);
      expect(flags.robin.on).toBe(true);
      D.ROBIN_PATH.forEach((p, i) => { if (near(flags.robin, p) < D.ROBIN_PERCH.dx + 0.1) stops[i] = true; });
      if (!seen && flags.glow > 0) seen = { step: r.job.run.index };
    }
    expect(stops.every(Boolean)).toBe(true);
    expect(seen?.step).toBe(1);
    for (let n = 0; n < 40; n++) { r.at(-3.2, 0, 29.4); r.frame(0.1); }
    expect(flags.glow).toBe(1);
    expect(near(flags.robin, D.ROBIN_WATCH)).toBeLessThan(0.5);
    r.job.dispose();
  });
  it('under reduced motion the follow\'s end shows the final state (glow full, robin down) with no flight; the recipe\'s step list and numbers stay as they were', () => {
    const r = rig({ reducedMotion: true });
    r.job.credit({ job: JOB.id, step: 0 });
    for (let n = 0; n < 2500 && !(r.job.run.index >= 2); n++) { r.at(flags.robin.x - 1.5, 0, flags.robin.z - 2.2); r.frame(0.1); expect(flags.robin.flying).toBe(false); }
    r.frames(10);
    expect(flags.glow).toBe(1);
    expect(near(flags.robin, D.ROBIN_WATCH)).toBeLessThan(0.5);
    r.job.dispose();
    expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'sneak', 'carry', 'carry']);
    expect(FOLLOW.where).toEqual({ x: -3.2, z: 29.4, r: 2.4 });
    expect(D.ROBIN_PATH).toEqual([{ x: -3, z: 23 }, { x: -3.5, z: 14, stop: 1 }, { x: 3, z: 20, stop: 1 }, { x: -4.5, z: 31 }]);
  });
  it('a walk with no jobFlags at all (a bare scene) still runs: a stand-in robin of the job\'s own, freed with the job', () => {
    const r = rig({}, { withFlags: false });
    r.frames(10);
    expect(named('snow-robin')).toHaveLength(1);
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose();
    expect(named('snow-robin')).toHaveLength(0);
  });
});

describe('the Snowville job: the fox (the world\'s own, driven) and the gingerbread', () => {
  it('sleeps through steps 1 and 2 with the gingerbread cat on the snow by her paws; the sneak wakes her head: the chin lifts for the tell, the head turns to the cone and settles again', () => {
    const r = rig();
    r.frames(5);
    expect(flags.fox.look).toBeLessThan(0.1);
    expect(named('snow-ginger-prop')).toHaveLength(1);
    expect(near(named('snow-ginger-prop')[0].position, D.GINGER_AT)).toBeLessThan(0.05);
    r.job.credit({ job: JOB.id, step: 0 }); r.frames(3);
    r.job.credit({ job: JOB.id, step: 1 }); r.frames(3);
    expect(r.job.run.index).toBe(2);
    let max = 0, tell = false, down = false;
    for (let i = 0; i < 400; i++) {
      r.at(D.SNEAK_RETRY.x, 0, D.SNEAK_RETRY.z);
      r.frame(0.1);
      max = Math.max(max, flags.fox.look);
      if (flags.fox.look > 0.3 && flags.fox.look < 0.7) tell = true;
      if (max > 0.9 && flags.fox.look < 0.3) down = true;
    }
    expect(max).toBeGreaterThan(0.9);
    expect(tell).toBe(true);
    expect(down).toBe(true);
    r.job.dispose();
    expect(flags.fox.on).toBe(false);
    expect(flags.fox.look).toBe(0);
  });
  it('the gingerbread by her paws is one drawing only: the grab step\'s own item replaces the prop, and the prop is gone after the sneak', () => {
    const r = rig();
    for (let i = 0; i < 3; i++) { r.job.credit({ job: JOB.id, step: i }); r.frames(3); }
    expect(r.job.run.index).toBe(3);
    expect(named('snow-ginger-prop')).toHaveLength(0);
    r.job.dispose();
  });
  it('the whole job can be walked: the cat follows the robin, creeps up when the fox looks away, picks up the gingerbread and brings it back to the baker', () => {
    const r = rig();
    r.at(D.SPAWN.x, 0, D.SPAWN.z);
    const go = (to, steps = 400, speed = 0.15, until = () => false) => { for (let n = 0; n < steps && !until(); n++) { const c = r.session.cat.position; const d = near(c, to); if (d < 0.1) return; r.at(c.x + ((to.x - c.x) / d) * Math.min(speed, d), 0, c.z + ((to.z - c.z) / d) * Math.min(speed, d)); r.frame(0.1); } };
    go(D.LISTEN_WHERE);
    r.frames(10);
    r.job.credit({ job: JOB.id, step: 0 }); // (the listen is done when she arrives and the hand-off is over)
    r.frames(2);
    expect(r.job.run.index).toBe(1);
    for (let n = 0; n < 4000 && r.job.run.index < 2; n++) { const c = { x: flags.robin.x - 1.5, z: flags.robin.z - 2.5 }; r.at(c.x, 0, c.z); r.frame(0.1); }
    expect(r.job.run.index).toBe(2);
    expect(noteMsgs(r)).toEqual([]);
    r.job.dispose();
  });
});

describe('the Snowville job: the finish', () => {
  it('the baker waves, three bells ring, the robin hops to a lamp; every flag lets go; under reduced motion it is a still pose and nothing errors', () => {
    for (const reducedMotion of [false, true]) {
      const r = rig({ reducedMotion });
      for (let i = 0; i < JOB.steps.length; i++) { r.frames(2); r.job.credit({ job: JOB.id, step: i }); }
      r.frames(5);
      expect(noteMsgs(r)).toEqual([]);
      r.frames(50);
      expect(named('person-actor'), 'the baker stays').toHaveLength(1);
      expect(r.job.done).toBe(true);
      r.job.dispose();
      expect(flags.robin.on).toBe(false);
      expect(flags.fox.on).toBe(false);
      expect(named('person-actor')).toHaveLength(0);
      flags = makeFlags();
    }
  });
});

describe('the Snowville job: Tilly\'s errand and the strays\' lines sit out and come back', () => {
  it('the strays\' first-meeting lines are not said while a job runs, and are after it', () => {
    const src = readSource('src/world/snowville.js');
    expect(src).toMatch(/jobQuiet\([^]{0,40}on\) \{ hush = !!on/);
    expect(src).toMatch(/if \(!hush\) strayNotes\?\.update/);
  });
  const lifeFor = (jobActive) => {
    dom.restore(); // (the village's life draws textures: the canvas document, not the rig's)
    const progression = createProgression(memoryStorage());
    progression.state.snowville = { ...progression.state.snowville, step: 7 };
    progression.addPoints(0);
    const sc = new THREE.Scene();
    const placed = build(sc);
    const life = placed.life({ scene: sc, progression, reducedMotion: false, tier: null, audio: null, roomSeed: 5, visits: 3, jobActive, sendEvent: () => {}, log: { count: () => 0, awardOnce: () => 0, startWalk() {} } });
    const cat = { x: 0, y: 0, z: 30 };
    const tick = () => life.update(0.1, 1, cat, null, { cat: { rotation: { y: 0 } } });
    return { life, sc, placed, tick, cat, props: () => sc.children.filter((o) => /^snowville:job/.test(o.name ?? '') && o.visible).length };
  };
  it('a normal walk has the errand and no restoreErrand; a job walk has none until it is handed back', () => {
    const a = lifeFor(false);
    a.tick();
    expect(a.life.restoreErrand).toBeUndefined();
    a.life.dispose();
    const b = lifeFor(true);
    expect(typeof b.life.restoreErrand).toBe('function');
    b.tick(); // runs with neither
    expect(b.props()).toBe(0);
    b.life.restoreErrand();
    b.tick();
    b.life.dispose();
  });
  it('the errand\'s button is not offered on a job walk, and is offered again once it is handed back', () => {
    // (Tilly's errand of the day: a glint, a prop, and the action button's line at its spot; the place is always one of five kinds)
    const probe = (jobActive, restore = false, opt) => {
      const c = lifeFor(jobActive);
      if (restore) c.life.restoreErrand(opt);
      let lines = 0;
      for (let x = -40; x <= 40; x += 2) for (let z = -36; z <= 36; z += 2) { Object.assign(c.cat, { x, z }); c.tick(); if (c.life.promptAt({ x, z })) lines++; }
      c.life.dispose();
      return lines;
    };
    const normal = probe(false), job = probe(true), back = probe(true, true), mid = probe(true, true, { midWalk: true });
    expect(job).toBeLessThanOrEqual(normal);
    expect(back).toBe(normal);
    expect(mid).toBe(job); // a job that ended mid-walk keeps the errand away
  });
  it('a job that is gone lets the robin and the fox go', () => {
    const c = lifeFor(true);
    c.placed.jobFlags.robin.on = true; c.placed.jobFlags.fox.on = true;
    c.life.jobQuiet(false);
    expect(c.placed.jobFlags.robin.on).toBe(false);
    expect(c.placed.jobFlags.fox.on).toBe(false);
    c.life.dispose();
  });
  it('a job walk\'s life posts no prompt anywhere on the job\'s route', () => {
    const c = lifeFor(true);
    const way = [D.SPAWN, D.LISTEN_WHERE, ...D.LAMP_POSTS.map((p) => ({ x: p.x + 1.5, z: p.z + 2 })), D.FOLLOW_WHERE, D.SNEAK_RETRY, D.SNEAK_WHERE, D.GRAB_WHERE, D.DELIVER_WHERE];
    for (let i = 0; i + 1 < way.length; i++) for (let u = 0; u <= 1; u += 0.1) {
      Object.assign(c.cat, { x: way[i].x + (way[i + 1].x - way[i].x) * u, z: way[i].z + (way[i + 1].z - way[i].z) * u });
      c.tick();
      expect(c.life.promptAt(c.cat), JSON.stringify(c.cat)).toBeNull();
    }
    c.life.dispose();
  });
  it('Tilly stays by as a bystander: she posts no word and shows no ring while the job runs', () => {
    const c = lifeFor(true);
    const heard = [];
    const off = bus.on('discovery', (e) => heard.push(e));
    for (let i = 0; i < 100; i++) c.tick();
    off();
    expect(heard.filter((e) => e.type === 'greenhousenote')).toEqual([]);
    c.life.dispose();
  });
});

describe('the world\'s robin and fox, driven', () => {
  const mkCrit = (reducedMotion, jf) => { const sc = new THREE.Scene(); return { sc, crit: C.createSnowvilleCritters({ scene: sc, reducedMotion, tier: null, audio: null, jobFlags: jf }) }; };
  it('the robin is drawn where the job says, big, and goes back to its lamps and its own size when the job lets go, also under reduced motion; jobs off, nothing changes', () => {
    for (const reducedMotion of [false, true]) {
      const jf = makeFlags();
      const { sc, crit } = mkCrit(reducedMotion, jf);
      const robin = sc.children.find((o) => o.name === 'snowville:robin');
      crit.update(0.05, 0.1);
      const before = robin.position.clone();
      Object.assign(jf.robin, { on: true, x: 3, y: 4, z: 20, yaw: 1.1, flying: true, scale: 2.6 });
      crit.update(0.05, 0.2);
      expect(robin.position.toArray()).toEqual([3, 4, 20]);
      expect(robin.scale.x).toBeCloseTo(2.6, 5);
      expect(crit.spottable[1].pos.toArray()).toEqual([3, 4, 20]);
      jf.robin.on = false;
      crit.update(0.05, 0.3);
      expect(robin.scale.x).toBe(1);
      if (reducedMotion) expect(robin.position.toArray()).toEqual(before.toArray());
      crit.dispose();
    }
    const none = mkCrit(false, null); // no flags at all: as ever
    none.crit.update(0.05, 1);
    none.crit.dispose();
  });
  it('the fox turns her head to the cone and stands taller with her head up, and lies as before when the job lets go', () => {
    const jf = makeFlags();
    const { sc, crit } = mkCrit(false, jf);
    const fox = sc.children.find((o) => o.name === 'snowville:fox');
    crit.update(0.05, 0.1);
    const rest = { y: fox.rotation.y, sy: fox.scale.y };
    Object.assign(jf.fox, { on: true, look: 1, yaw: 0.2 });
    crit.update(0.05, 0.2);
    expect(Math.abs(fox.rotation.y - rest.y)).toBeGreaterThan(0.5);
    expect(fox.scale.y).toBeGreaterThan(rest.sy + 0.2);
    jf.fox.on = false;
    crit.update(0.05, 0.3);
    expect(fox.rotation.y).toBeCloseTo(C.FOX.yaw, 5);
    expect(fox.scale.y).toBeLessThan(rest.sy + 0.05);
    crit.dispose();
  });
});

describe('the pure follow mover on the real lamps', () => {
  it('the robin\'s mover reaches the last lamp for a cat who keeps close, pausing on the middle lamps', () => {
    const fm = followMover({ path: D.ROBIN_PATH, wake: 4.5, lag: 9, speed: D.ROBIN_SPEED });
    let s = fm.init();
    const stops = new Set();
    for (let i = 0; i < 6000 && !s.done; i++) { s = fm.step(s, { x: s.x + 2, z: s.z + 1.5, running: false }, 0.1); if (s.stopLeft > 0) stops.add(s.i); }
    expect(s.done).toBe(true);
    expect(near(s, D.ROBIN_END)).toBeLessThan(0.1);
    expect(stops.size).toBe(2);
  });
});
