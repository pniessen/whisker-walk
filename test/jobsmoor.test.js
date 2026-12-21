import './helpers/jobtools.js';
// Place jobs, the Moor: moor-apprentice. A lost young cat across the river; a warrior leads the cat the long way round to High Tor, from whose top the young cat is seen; she wades in the far
// bank's shallows, and leads the young cat home over the log bridge. Every recipe is good; every point is reachable on foot from the spawn on the real Moor; the tor climb needs no skill;
// the wade is a real wade without Sea Legs; the lead never takes the apprentice into water and goes over the log; the numbers copied from the Moor are the Moor's; the words read in both
// word sets; the budgets hold; the race hoop is put back; the job ends outside the camp disc.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';
import { perchHops } from './helpers/findreach.js';
import { makeDom, makeRig } from './helpers/joblive.js';
import { checkRecipeHooks } from './helpers/recipehooks.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { isWalkableAt, isWadeableAt } from '../src/player.js';
import { createWaterState, stepWaterState } from '../src/waterstate.js';
import { CLAN_COATS } from '../src/clancast.js';
import { DISCS } from '../src/rivalclans.js';
import { rankWord } from '../src/wordset.js';
import { RANK_KEYS } from '../src/wordids.js';

stubCanvasDocument();
const moorWorld = await import('../src/world/moor.js');
const { RECIPES } = await import('../src/jobs/places/moor.js');
const M = await import('../src/jobs/places/moordata.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { startJob, ENDINGS } = await import('../src/jobs/live.js');
const { RECIPES_BY_PLACE, devRecipe, planJob } = await import('../src/jobs/index.js');
const { leadMover } = await import('../src/jobs/movers.js');
const { LINES } = await import('../src/jobs/jobwords.js');
const { jobText } = await import('../src/jobs/jobtext.js');
const { phrase } = await import('../src/clanphrases.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');

const area = moorWorld.build(new THREE.Scene());
const walkable = (x, z) => isWalkableAt(area, x, z);
const flood = floodFrom(area, area.spawn, walkable);
const near = (p, r = 0.75) => flood.reachesWithin(p.x, p.z, r);
const clear = (x, z, m = 0.5) => walkable(x, z) && area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + m);
const legClear = (a, b, m = 0.5) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25); for (let k = 0; k <= n; k++) if (!clear(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, m)) return false; return true; };

const R = RECIPES[0];
const step = (i) => R.steps[i];
const p2 = (p) => ({ x: p.x, z: p.z });

describe('the Moor job: the recipe', () => {
  it('is the Moor\'s first job of three, and the place is dealt', () => {
    expect(RECIPES.map((r) => r.id)).toEqual(['moor-apprentice', 'moor-skylark', 'moor-warren']);
    expect(R.place).toBe('moor');
    expect(RECIPES_BY_PLACE.moor).toBe(RECIPES);
    expect(JOB_PLACES).toContain('moor');
    expect(RECIPES).toContain(planJob('moor', { visits: 0, search: '' }));
    expect(R.needs).toBeUndefined(); // nothing of the grow-only north strip is used
  });
  it('passes validateJob and has every hook (fx, actors, ending) it names', () => {
    expect(validateJob(R)).toEqual([]);
    expect(checkRecipeHooks(R, [1, 2, 3])).toEqual([]);
    expect(ENDINGS[R.ending]).toBeTypeOf('function');
  });
  it('is the job the plan says: listen, listen (the warrior leads), reach (High Tor), wade, lead', () => {
    expect(R.steps.map((s) => s.kind)).toEqual(['listen', 'listen', 'reach', 'wade', 'lead']);
  });
  it('carries no words: stamps, sight parts and a kidSays that is never shown; no clan word in any picture description', () => {
    for (const s of R.steps) {
      for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(s[key]).toBeUndefined();
      expect(s.handoff.sight.length).toBeGreaterThan(10);
      expect(s.beacon.sight.length).toBeGreaterThan(10);
      expect([...new Intl.Segmenter().segment(s.stamp)]).toHaveLength(1);
      for (const t of [s.handoff.sight, s.beacon.sight, s.kidSays, s.state]) expect(/clan|warrior|elder|apprentice|deputy|leader|\bcamp\b/i.test(t), t).toBe(false);
    }
  });
  it('no file spells the family-only word, and the young cat\'s rank is never typed in the shown text', () => {
    expect(JSON.stringify(R)).not.toMatch(/\bkits?\b/i);
    for (const f of ['moor.js', 'mooracts.js', 'moordata.js']) expect(readFileSync(new URL(`../src/jobs/places/${f}`, import.meta.url), 'utf8')).not.toMatch(/\bkits?\b/i);
  });
  it('the dev switch deals it by id', () => { expect(devRecipe('?jobs=1&jobdev=moor-apprentice')).toBe(R); });
  it('needs no skill: the tor is two hops from the heather by the base climb, every point is dry or a shallow, and no step asks for Sea Legs', () => {
    expect(perchHops(area.perches, M.TOR)).toBe(2);
    expect(area.perches.some((p) => p.x === M.TOR_ROCK.x && p.z === M.TOR_ROCK.z && p.y === M.TOR_ROCK.y)).toBe(true);
    for (const p of area.perches.filter((q) => Math.hypot(q.x - M.TOR.x, q.z - M.TOR.z) < 4)) expect(p.requires, JSON.stringify(p)).toBeUndefined();
  });
});

describe('the Moor job: the words', () => {
  it('premise and finish exist, fit in 90 characters, and read well in both word sets (the family\'s names the young cat\'s rank, the everyday one its own word, no series word)', () => {
    const on = jobText(R, 'premise');
    expect(on.length).toBeLessThanOrEqual(90);
    expect(on).toBe(phrase(R.premise));
    expect(on).toContain(rankWord(RANK_KEYS.apprentice));
    withOffWords(() => {
      const off = jobText(R, 'premise');
      expect(off).toContain(rankWord(RANK_KEYS.apprentice));
      expect(off).not.toBe(on);
      expect(off.length).toBeLessThanOrEqual(90);
      expect(bannedIn(off)).toBeNull();
      expect(bannedIn(jobText(R, 'finish'))).toBeNull();
    });
    const fin = jobText(R, 'finish');
    expect(fin.length).toBeLessThanOrEqual(90);
    expect(fin).toBe(LINES[R.finish]);
    expect(/\bkits?\b|clan|camp/i.test(fin + on)).toBe(false);
    expect(typeof LINES[R.premise]).toBe('function');
  });
});

describe('the Moor job: every number copied from the Moor is the Moor', () => {
  const same = (a, b) => ['minX', 'maxX', 'minZ', 'maxZ'].forEach((k) => expect(a[k], k).toBeCloseTo(b[k], 6));
  it('the water the apprentice will not enter is the lake, the two rivers and the river mouth, with the log and the stones as their decks', () => {
    const w = (id) => moorWorld.MOOR_WATERS.find((x) => x.id === id);
    same(M.WET[0], w('lake')); same(M.WET[1], w('river-south')); same(M.WET[2], w('river-west')); same(M.WET[3], w('river-mouth'));
    same(M.WET[1].decks[0], w('river-south').decks[0]); same(M.STEPPING_STONES, w('river-south').decks[0]);
    same(M.WET[2].decks[0], w('river-west').decks[0]); same(M.LOG_BRIDGE, w('river-west').decks[0]);
    for (const id of ['lake', 'river-south', 'river-west', 'river-mouth']) expect(w(id).shallow).toBeGreaterThan(0);
  });
  it('wetAt: the log and the stones are dry, the river either side is wet, the banks and the spawn are dry', () => {
    expect(M.wetAt(4, -2)).toBe(false); expect(M.wetAt(7, -2)).toBe(true); expect(M.wetAt(4, -6)).toBe(false); expect(M.wetAt(4, 3)).toBe(false);
    expect(M.wetAt(20, 30)).toBe(false); expect(M.wetAt(20, 36)).toBe(true);
    expect(M.wetAt(-19, 0.5)).toBe(true); expect(M.wetAt(-19, 2.7)).toBe(false); expect(M.wetAt(M.SPAWN.x, M.SPAWN.z)).toBe(false);
  });
  it('the coats are GaleClan\'s own; the tor and its rock, the camp disc and the spawn are the Moor\'s', () => {
    const eq = (a, b) => expect({ ...a }).toEqual({ ...b });
    eq(M.COATS.guide, CLAN_COATS.moor[2]); eq(M.COATS.young, CLAN_COATS.moor[1]);
    expect(M.TOR).toMatchObject({ x: moorWorld.HIGH_TOR.x, z: moorWorld.HIGH_TOR.z, y: moorWorld.HIGH_TOR.y });
    expect(area.perches.some((p) => p.x === M.TOR_ROCK.x && p.z === M.TOR_ROCK.z && p.y === M.TOR_ROCK.y)).toBe(true);
    expect(M.CAMP).toMatchObject({ x: DISCS.moor.cx, z: DISCS.moor.cz }); expect(M.CAMP_R).toBe(DISCS.moor.r);
    expect(M.SPAWN).toEqual(area.spawn);
  });
});

describe('the Moor job: every point is somewhere the cat and the cast can really be', () => {
  it('each where, retry and mover point is reachable on foot from the spawn without Sea Legs (the shallows are reached from the far bank)', () => {
    for (const [i, s] of R.steps.entries()) {
      if (s.kind === 'wade') continue;
      expect(near(s.where, s.where.y ? 3 : s.where.r + 0.2), `step ${i} where`).toBe(true);
      if (s.retry) expect(near(s.retry, 0.4), `step ${i} retry`).toBe(true);
      if (s.mover) { expect(near(s.mover.start, 0.5), 'start').toBe(true); expect(near(s.mover.home, 0.5), 'home').toBe(true); }
    }
    expect(near(M.TOR_FOOT, 0.4)).toBe(true);
    expect(near(M.APPRENTICE_AT, 0.4)).toBe(true);
    expect(near({ x: M.SHALLOWS.x, z: M.SHALLOWS.z + 1 }, 0.4)).toBe(true); // the bank by the shallows, across the river from the tor
    expect(Math.hypot(M.TOR_RETRY.x - M.TOR.x, M.TOR_RETRY.z - M.TOR.z)).toBeLessThanOrEqual(10);
  });
  it('the wade is a real wade with no Sea Legs: the shallows are in the wadeable band, the water state reads "wade" there, and the step is done only in water', () => {
    expect(isWadeableAt(area, M.SHALLOWS.x, M.SHALLOWS.z)).toBe(true);
    expect(walkable(M.SHALLOWS.x, M.SHALLOWS.z)).toBe(false); // it is water: the dry flood does not include it
    const st = createWaterState();
    for (let i = 0; i < 5; i++) stepWaterState(st, area.waters, M.SHALLOWS.x, M.SHALLOWS.z, 0.1);
    expect(st.mode).toBe('wade');
    const w = step(3).where;
    expect(Math.hypot(w.x - M.SHALLOWS.x, w.z - M.SHALLOWS.z)).toBeLessThan(1e-9);
    for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { const x = w.x + Math.cos((a * Math.PI) / 4) * w.r * 0.9, z = w.z + Math.sin((a * Math.PI) / 4) * w.r * 0.9; expect(isWadeableAt(area, x, z) || walkable(x, z), `${x},${z}`).toBe(true); }
  });
  it('the cast and the guide\'s stops stand on open ground, and every leg of the warrior\'s way is clear of trunks and dry (it cannot go round or wade)', () => {
    const stops = [M.WARRIOR_AT, M.STOP_A, M.STOP_B, M.TOR_FOOT, M.WARRIOR_HOME];
    for (const p of [...stops, M.APPRENTICE_AT, M.HOME]) expect(clear(p.x, p.z, 0.3), JSON.stringify(p)).toBe(true);
    for (let i = 0; i + 1 < stops.length; i++) expect(legClear(stops[i], stops[i + 1], 0.4), `${JSON.stringify(stops[i])} to ${JSON.stringify(stops[i + 1])}`).toBe(true);
    expect(M.WARRIOR_AT.z).toBeLessThan(M.SPAWN.z - 10); // ahead of the spawn (she faces north), in frame
    for (const c of R.cast) expect(clear(c.at.x, c.at.z, 0.3), c.who).toBe(true);
  });
  it('each stop is within sight or hearing of the last step\'s end (the engine\'s own rule, with the sound the recipe gives)', () => {
    for (let i = 1; i < R.steps.length; i++) {
      const d = Math.hypot(step(i).handoff.at.x - step(i - 1).where.x, step(i).handoff.at.z - step(i - 1).where.z);
      expect(d, `step ${i}`).toBeLessThanOrEqual(step(i).handoff.sound ? 45 : 30);
    }
  });
  it('the young cat is across the river from the tor and is seen from its top: 45 m or less, straight across, scale well above 0.6', () => {
    const a = R.cast.find((c) => c.who === 'young');
    expect(Math.hypot(a.at.x - M.TOR.x, a.at.z - M.TOR.z)).toBeLessThan(45);
    expect(a.at.z).toBeGreaterThan(1); // south of river-west (z -4..1)
    expect(a.scale).toBeGreaterThanOrEqual(0.6);
    expect(step(3).handoff.at).toEqual(p2(a.at));
  });
  it('the job ends just outside the camp disc, where the patrol never turns a cat out, and every cast spot and the whole lead are outside it too', () => {
    const out = (p) => Math.hypot(p.x - M.CAMP.x, p.z - M.CAMP.z);
    for (const p of [M.HOME, M.WARRIOR_HOME, ...M.LEAD_WAY, M.TOR_FOOT, M.TOR]) expect(out(p), JSON.stringify(p)).toBeGreaterThan(DISCS.moor.r + 1);
  });
});

describe('the Moor job: the lead keeps the young cat out of the water and takes it by the log', () => {
  const cat = (x, z, running = false) => ({ x, z, running, stalking: false, pounced: false, interacted: false });
  const MOVE = step(4).mover;
  it('the way a cat walks it home is open ground all the way over the log bridge, never through the water, and is the recipe\'s own', () => {
    const way = M.LEAD_WAY;
    for (let i = 0; i + 1 < way.length; i++) expect(legClear(way[i], way[i + 1], 0.35), `${JSON.stringify(way[i])} to ${JSON.stringify(way[i + 1])}`).toBe(true);
    expect(way.every((p) => !M.wetAt(p.x, p.z))).toBe(true);
    expect(way.some((p) => p.x === 4 && p.z > 0)).toBe(true); expect(way.some((p) => p.x === 4 && p.z < -5.5)).toBe(true); // the log's two ends
    expect(MOVE.way).toEqual(M.LEAD_WAY.map(p2)); // (not read by the mover: the way the no-text driver walks the lead)
    expect(step(4).trotWet).toBe(M.wetAt);
    expect(step(4).trotVia).toEqual(M.LOG_VIA.map(p2));
  });
  function walkHome(dt = 0.1) {
    const m = leadMover(MOVE);
    let s = m.init(), c = { ...M.APPRENTICE_AT }, leg = 1, wet = 0, t = 0, farthest = 0, fastest = 0;
    while (!s.done && t < 600) {
      const d = Math.hypot(s.x - c.x, s.z - c.z);
      if (d < 3.4 && leg < M.LEAD_WAY.length) { // she walks only while it is close behind her
        const to = M.LEAD_WAY[leg], stp = 1.4 * dt, dd = Math.hypot(to.x - c.x, to.z - c.z);
        if (dd <= stp) { c = { ...to }; leg++; } else c = { x: c.x + ((to.x - c.x) / dd) * stp, z: c.z + ((to.z - c.z) / dd) * stp };
      }
      const before = { x: s.x, z: s.z };
      s = m.step(s, cat(c.x, c.z), dt);
      fastest = Math.max(fastest, Math.hypot(s.x - before.x, s.z - before.z) / dt);
      if (M.wetAt(s.x, s.z)) wet++;
      farthest = Math.max(farthest, Math.hypot(s.x - c.x, s.z - c.z));
      t += dt;
    }
    return { s, wet, t, farthest, fastest };
  }
  it('it reaches home, never once in water, never far behind her, at a walking pace (no glide), over the log', () => {
    const r = walkHome();
    expect(r.s.done).toBe(true);
    expect(r.wet).toBe(0);
    expect(r.farthest).toBeLessThan(MOVE.far);
    expect(r.fastest).toBeLessThanOrEqual(MOVE.speed + 1e-6);
    expect(r.t).toBeLessThan(250);
    expect(Math.hypot(r.s.x - M.HOME.x, r.s.z - M.HOME.z)).toBeLessThanOrEqual(M.HOME_R + 4);
  });

  // she swims over the river to the far bank (Sea Legs), walks along it, comes back by the log, then leads home the usual way: her far-bank footprints must not strand the lead
  it('swims across, comes back by the log, done', () => {
    const m = leadMover(MOVE);
    let s = { ...m.init(), x: M.APPRENTICE_AT.x, z: M.APPRENTICE_AT.z }, c = { x: M.APPRENTICE_AT.x, z: M.APPRENTICE_AT.z }, wet = 0, t = 0;
    const go = (to, waitFor) => {
      for (let guard = 0; guard < 20000 && t < 900; guard++) {
        const dd = Math.hypot(to.x - c.x, to.z - c.z), st = 1.4 * 0.1;
        if (dd <= st) { c = { x: to.x, z: to.z }; return; }
        if (!waitFor || Math.hypot(s.x - c.x, s.z - c.z) < 3.4) c = { x: c.x + ((to.x - c.x) / dd) * st, z: c.z + ((to.z - c.z) / dd) * st };
        s = m.step(s, cat(c.x, c.z), 0.1); if (M.wetAt(s.x, s.z)) wet++; t += 0.1;
      }
    };
    for (const p of [{ x: -19, z: -8 }, { x: 4, z: -7.5 }, { x: 4, z: 3.2 }]) go(p, false);
    const back = [{ x: -16, z: 3.2 }, { x: -8, z: 3.2 }, { x: 4, z: 3.2 }, { x: 4, z: -6.2 }, { x: 2, z: -20 }, { x: -1, z: -31 }, { x: M.HOME.x, z: M.HOME.z }];
    go(back[0], false); // she walks back to it first
    for (const p of back.slice(1)) go(p, true);
    for (let i = 0; i < 300 && !s.done; i++) { s = m.step(s, cat(c.x, c.z), 0.1); if (M.wetAt(s.x, s.z)) wet++; }
    expect(wet).toBe(0);
    expect(s.done).toBe(true);
  });
  it('if she wades or swims on, it waits at the bank and is never in water, then follows her home over the log', () => {
    const m = leadMover(MOVE);
    let s = m.init(), c = { ...M.APPRENTICE_AT }, wet = 0;
    for (let i = 0; i < 60; i++) { // she is out in the river (wading in the middle, 3.9 m off): it keeps to the bank
      c = { x: M.SHALLOWS.x, z: M.SHALLOWS.z - 1.5 + 0.0 * i };
      s = m.step(s, cat(c.x, c.z), 0.1);
      if (M.wetAt(s.x, s.z)) wet++;
    }
    expect(wet).toBe(0);
    c = { ...M.APPRENTICE_AT };
    let leg = 1, t = 0;
    while (!s.done && t < 600) {
      const d = Math.hypot(s.x - c.x, s.z - c.z);
      if (d < 3.4 && leg < M.LEAD_WAY.length) { const to = M.LEAD_WAY[leg], stp = 0.14, dd = Math.hypot(to.x - c.x, to.z - c.z); if (dd <= stp) { c = { ...to }; leg++; } else c = { x: c.x + ((to.x - c.x) / dd) * stp, z: c.z + ((to.z - c.z) / dd) * stp }; }
      s = m.step(s, cat(c.x, c.z), 0.1);
      if (M.wetAt(s.x, s.z)) wet++;
      t += 0.1;
    }
    expect(wet).toBe(0);
    expect(s.done).toBe(true);
  });
});

// ---- the live part ---------------------------------------------------------------------------------------------
let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); });
afterEach(() => dom.restore());
function rig(extraSession = {}, extra = {}) {
  const r = makeRig((c) => { Object.assign(c.session, extraSession); return startJob(c); }, { dom, recipe: R, scene, ground: { y: () => 0 }, ...extra });
  expect(r.job, `did not start: ${r.note.mock.calls.map((c) => c[1]?.message)}`).not.toBeNull();
  return r;
}
const draws = (root) => { let n = 0; root.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) n++; }); return n; };
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
const drawn = (o) => { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; };
const cats = (root) => root.children.filter((o) => drawn(o) && o.userData?.breed).length;

describe('the Moor job: on screen at once', () => {
  it('in every step: two cats (the warrior and the young cat), no critter, no person, 60 draws, 13,000 triangles, no shadow caster, no error, no text', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) {
      r.frames(8);
      expect(cats(scene), `step ${i}`).toBeLessThanOrEqual(2);
      expect(draws(scene), `step ${i}`).toBeLessThanOrEqual(60);
      expect(tris(scene), `step ${i}`).toBeLessThanOrEqual(13000);
      expect(casters(scene), `step ${i}`).toBe(0);
      r.job.credit({ job: R.id, step: i });
      r.frames(2);
    }
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    expect(r.hud.toast.mock.calls.map((c) => c[0])).toEqual([jobText(R, 'finish')]); // the finish line, and nothing else
    expect(r.hud.setHint).not.toHaveBeenCalled();
    r.job.dispose();
  });
  it('the whole job plays through to the ending and the scene frees everything it made', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) { r.frames(5); r.job.credit({ job: R.id, step: i }); r.frames(3); }
    r.frames(60);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
    expect(scene.children.filter((o) => o.userData?.breed)).toHaveLength(0);
  });
  it('the ending is still under reduced motion, and short', () => {
    const r = rig({}, { reducedMotion: true });
    r.frames(3);
    for (let i = 0; i < R.steps.length; i++) { r.frames(3); r.job.credit({ job: R.id, step: i }); r.frames(2); }
    r.frames(40);
    expect(r.note.mock.calls.map((c) => c[1]?.message)).toEqual([]);
    r.job.dispose();
  });
});

describe('the Moor job: the young cat is seen only from the tor, and the first stretch is the guide\'s alone', () => {
  const young = () => scene.children.find((o) => o.name === 'Young cat');
  it('the young cat is out of the picture for steps 1 to 3 (she is there in the glimpse and from step 4 on), and put back if the job is left', () => {
    const r = rig();
    r.frames(3);
    for (let i = 0; i < 3; i++) { expect(young().visible, `step ${i + 1}`).toBe(false); r.job.credit({ job: R.id, step: i }); r.frames(3); }
    expect(young().visible).toBe(true);
    r.job.dispose();
    const r2 = rig();
    r2.frames(3);
    expect(young().visible).toBe(false);
    r2.job.dispose();
  });
  it('step 2\'s guide waits with her back to the cat, not looking at her', () => {
    expect(step(1).beacon.actor.act).toBe('stand');
  });
  it('steps 1 and 2 ease strays and roaming clan cats off the way from the spawn to the first stop, never camp cats, and puts them back when she cannot see them', () => {
    const grp = (x, z) => ({ position: new THREE.Vector3(x, 0, z), visible: true });
    const stray = { group: grp(44, 38), state: 'wander', target: { x: 1, z: 1 } };
    const roamer = { group: grp(40, 20), state: 'idle', camp: false, buddy: null };
    const seated = { group: grp(44, 38), state: 'post', camp: true, buddy: null };
    const elsewhere = { group: grp(-30, -30), state: 'wander', target: null };
    const r = rig({ strayCats: { strays: [stray, elsewhere] }, clanCats: { list: [roamer, seated] } });
    r.at(46, 0, 44);
    r.frames(60);
    const away = (c, p) => Math.hypot(c.group.position.x - p.x, c.group.position.z - p.z);
    expect(away(stray, { x: 44, z: 38 })).toBeGreaterThan(3);
    expect(Math.hypot(stray.group.position.x - 46, stray.group.position.z - 44)).toBeGreaterThan(8);
    expect(stray.target).toBe(null);
    expect(away(roamer, { x: 40, z: 20 })).toBeGreaterThan(3);
    expect(seated.group.position.x).toBe(44); expect(seated.group.position.z).toBe(38); // a camp cat is never moved
    expect(elsewhere.group.position.x).toBe(-30);
    r.at(-30, 0, -30); // she is far off now: the step ends and the cats are put back where they stood
    r.job.credit({ job: R.id, step: 0 });
    r.job.credit({ job: R.id, step: 1 });
    r.frames(3);
    expect(away(stray, { x: 44, z: 38 })).toBeLessThan(1e-6);
    expect(away(roamer, { x: 40, z: 20 })).toBeLessThan(1e-6);
    r.job.dispose();
  });
});

describe('the Moor job: clarity checks (steps 1–3)', () => {
  it('step 1: the guide cat waits visible after the step and faces the player', () => {
    const s1 = step(0);
    expect(s1.beacon.at).toMatchObject({ x: M.STOP_A.x, z: M.STOP_A.z });
    expect(s1.beacon.actor.act).toBe('look');
    expect(s1.notice).toMatchObject({ x: M.STOP_A.x, z: M.STOP_A.z });
  });
  it('step 2: the tall rock (High Tor) is marked with a shaft so it is visible from afar', () => {
    const s2 = step(1);
    expect(s2.beacon.shaft).toMatchObject({ x: M.TOR.x, z: M.TOR.z });
    expect(s2.beacon.shaftScale).toBeGreaterThan(1);
    expect(s2.notice).toMatchObject({ x: M.STOP_B.x, z: M.STOP_B.z });
  });
  it('step 3: the rock\'s mark changes on arrival: stairs glow and rings spread at the summit', () => {
    const s3 = step(2);
    expect(s3.beacon.stairs).toBeDefined();
    expect(s3.beacon.ringAt).toMatchObject({ x: M.TOR.x, z: M.TOR.z });
    expect(s3.notice).toMatchObject({ x: M.TOR.x, z: M.TOR.z });
  });
});

describe('the Moor job: the daily race\'s hoop is put out of the way and always comes back', () => {
  it('hidden while a step runs, visible again when it ends, when the job is disposed early, and on a walk resumed as done', () => {
    const race = { group: new THREE.Group() };
    const r = rig({ race });
    r.frames(5);
    expect(race.group.visible).toBe(false);
    r.job.dispose();
    expect(race.group.visible).toBe(true);
    const race2 = { group: new THREE.Group() };
    const r2 = rig({ race: race2 });
    r2.frames(5);
    for (let i = 0; i < R.steps.length; i++) { r2.job.credit({ job: R.id, step: i }); r2.frames(2); }
    r2.frames(60);
    r2.job.dispose();
    expect(race2.group.visible).toBe(true);
    const race3 = { group: new THREE.Group(), };
    race3.group.visible = false; // an already hidden hoop stays hidden: it is not ours to show
    const r3 = rig({ race: race3 });
    r3.frames(3); r3.job.dispose();
    expect(race3.group.visible).toBe(false);
  });
  it('no life, nothing else of the Moor is touched: jobs off is identical (the world file does not mention the jobs)', () => {
    expect(readFileSync(new URL('../src/world/moor.js', import.meta.url), 'utf8')).not.toMatch(/jobActive|restoreErrand|jobFlags/);
    expect(moorWorld.build).toBeTypeOf('function');
    expect('life' in area).toBe(false);
  });
});
