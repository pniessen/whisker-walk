// REAL WALKS WITH JOBS ON, as a browser with nothing in the address walks them since the switch-on (2026-12-04): the first walk in a place waits for the jobs' download, walking on
// through a gate carries them, a walk ended in the middle of a job leaves nothing behind, a walk put down in a job picks it up, the pause card tells it, and a room with an older
// build has no job. The walk machinery without jobs is test/walkon, walkready, walkfreed and their kind.
import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import { walkHarness, areas, anything } from './helpers/walkharness.js';
import { jobPage as page } from './helpers/jobpage.js';
import { jobsOn, setJobsForced } from '../src/jobs/jobflag.js';
import { snapshotWalk } from '../src/game/walkresume.js';
import { pauseCardFor } from '../src/game/walk.js';
import { troubleAnchor } from '../src/jobs/notice.js';
import { RECIPES_BY_PLACE } from '../src/jobs/places/registry.js';
import { contactShadowTexture } from '../src/render/contactshadows.js';
import { diagnostics } from '../src/diagnostics.js';
import { FLAG } from '../src/placestory/market/rules.js';

const WALK_MS = 90_000;
// (the Market's and the Park's stories are told in these saves: until it is, the Market has no job set at all. The stories beside the jobs: test/jobsstories.test.js)
const save = (p) => {
  p.state.placeStories = { market: { step: 6, done: 1, flags: Object.values(FLAG).reduce((a, b) => a | b, 0), keeps: 1, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }, park: { step: 6, done: 1, flags: 15, keeps: 1, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] } };
  p.setTutorialFirst('done');
  p.state.unlocked.areas.push('park', 'farm', 'market');
  p.state.walks.park = 2;
  p.setArea('park');
  p.addPoints(100);
};
// the headless thumbnail pass notes one 'gl' failure; anything else is a real failure the walk made
const failures = () => diagnostics.entries().filter((e) => !(e.kind === 'gl' && /precision/.test(e.message))).map((e) => `${e.kind}: ${e.message} (${e.source})`);

beforeAll(async () => { globalThis.location = { search: '' }; globalThis.document = page(); await areas.ensureAll(['park', 'farm', 'market', 'crystal', 'greenhouse', 'reef']); }, 120_000);
beforeEach(() => { globalThis.document = page(); diagnostics.clear(); });
afterAll(() => { setJobsForced(null); delete globalThis.location; });

// frames of the walk as main.js drives the parts under test, with the cat standing at `at`
function frames(session, camera, n, at = null) {
  if (at) session.cat.position.set(at.x, Math.max(at.y ?? 0, 0), at.z);
  for (let i = 0; i < n; i++) {
    session.areaLife.update?.(0.05, i * 0.05, session.cat.position, camera, session);
    session.job?.update(0.05, i * 0.05, session.cat.position, camera, session);
    session.errands?.update(0.05, session.cat.position);
    session.job?.afterCamera(0.05);
  }
}
// walk up to a job's trouble and stand there: it is noticed and begins. -> its recipe
function startAJob(session, camera) {
  for (const recipe of RECIPES_BY_PLACE[session.areaId]) {
    const at = recipe.noticeAt ?? troubleAnchor(recipe);
    frames(session, camera, 60, { x: at.x, z: at.z, y: recipe.noticeY });
    if (session.job.active) return session.job.recipe;
  }
  throw new Error(`no job of ${session.areaId} was noticed (troubles: ${session.job.troubles}, own claim: ${session.job.busyOwn}; noted: ${failures().join(' / ')})`);
}

describe('a walk with jobs on', () => {
  it('is what a browser with nothing in the address gets', () => { expect(jobsOn()).toBe(true); });

  it('waits for the jobs and the errands the first time, and starts in the same tick after', async () => {
    const h = walkHarness({ save });
    const going = h.w.startWalkWhenReady({});
    expect(h.getSession()).toBeNull();
    expect(await going).toBe('started');
    const first = h.getSession();
    expect(first.job.troubles.length).toBeGreaterThanOrEqual(3);
    expect(first.errands).toBeTruthy();
    h.w.endWalk();
    expect(await h.w.startWalkWhenReady({})).toBe('started');
    expect(h.getSession().job.troubles.length).toBeGreaterThanOrEqual(3);
    h.w.endWalk();
    expect(failures()).toEqual([]);
  }, WALK_MS);

  it.each(['park', 'farm', 'market'])('the welcome card names one job of the walk (%s), whatever the visit picks, errands among them', async (place) => {
    const named = new Set();
    for (let visits = 0; visits < 8; visits++) {
      const h = walkHarness({ save: (p) => { save(p); p.state.walks[place] = visits; } });
      await h.w.startWalkWhenReady({ areaOverride: place });
      const session = h.getSession();
      await vi.waitFor(() => expect(session.storyCard).toBeTruthy(), { timeout: 20_000, interval: 20 });
      session.storyCard.open();
      const line = session.storyCard.state.text.lines.find((l) => /could/.test(l));
      expect(line, session.storyCard.state.text.lines.join(' | ')).toBeTruthy();
      named.add(line);
      h.w.endWalk();
    }
    expect(named.size).toBeGreaterThan(1);
    expect(failures()).toEqual([]);
  }, WALK_MS);

  it('walked on through a gate from the middle of a job: the next place has its own jobs', async () => {
    const h = walkHarness({ save });
    await h.w.startWalkWhenReady({});
    const park = h.getSession();
    startAJob(park, h.camera);
    expect(await h.w.walkOn({ via: 'park-farm' })).toBe('walked');
    await vi.waitFor(() => expect(h.getSession()?.areaId).toBe('farm'), { timeout: 20_000, interval: 50 });
    const farm = h.getSession();
    expect(farm.job.troubles).toEqual(['farm-kitten']);
    expect(farm.errands).toBeTruthy();
    frames(farm, h.camera, 5);
    h.w.endWalk();
    expect(failures()).toEqual([]);
  }, WALK_MS);

  it('put down in the middle of a job, it is picked up with that job; its pause card tells it', async () => {
    const h = walkHarness({ save });
    await h.w.startWalkWhenReady({});
    const session = h.getSession();
    const recipe = startAJob(session, h.camera);
    const card = pauseCardFor(session, false);
    expect(card).toContain('pause-premise');
    const data = snapshotWalk(session, { yaw: 0.5, now: Date.now() });
    expect(data.job.id).toBe(recipe.id);
    h.w.endWalk();
    const again = walkHarness({ save });
    await again.w.startWalkWhenReady({ areaOverride: data.areaId, resume: data });
    expect(again.getSession().job.active).toBe(true);
    expect(again.getSession().job.recipe.id).toBe(recipe.id);
    frames(again.getSession(), again.camera, 5);
    again.w.endWalk();
    expect(failures()).toEqual([]);
  }, WALK_MS);

  it('in a room with an older build there is no job, and the walk goes on', async () => {
    const member = (playerId, extra = {}) => ({ playerId, petName: 'Pip', breed: 'tabby', walkOn: 2, ...extra });
    const room = { net: anything(), roster: [member('me'), member('pip')] }; // (pip sends no `jobs`: a build from before)
    const h = walkHarness({ save, pendingRoom: room });
    expect(await h.w.startWalkWhenReady({ roomSeed: 7 })).toBe('started');
    expect(h.getSession().job).toBeNull();
    frames(h.getSession(), h.camera, 5);
    expect(() => pauseCardFor(h.getSession(), false)).not.toThrow();
    h.w.endWalk();
    expect(failures()).toEqual([]);
  }, WALK_MS);
});

// The written guides (the goal line, ring and arrow of the Crystal Cave, the Greenhouse and the Reef) step aside only while a job runs: every walk after a story is a jobs walk,
// and the later chapters there (the Echo Deep, the Sealab) are found by them.
describe('the written guides on a jobs walk', () => {
  const told = (p) => { save(p); p.state.unlocked.areas.push('crystal', 'greenhouse', 'reef'); p.state.crystal = { ...p.state.crystal, step: 7 }; p.state.reef = { ...p.state.reef, step: 7, shells: 7 }; };
  const shown = { crystal: (s) => !!s.areaLife.guide, greenhouse: (s) => !!s.areaLife.guide, reef: (s) => !s.areaLife.errand.quiet };
  it.each(['crystal', 'greenhouse', 'reef'])('%s: there before a job, away while it runs, back after it', async (place) => {
    const h = walkHarness({ save: told });
    await h.w.startWalkWhenReady({ areaOverride: place });
    const session = h.getSession();
    expect(session.job.troubles.length, 'a jobs walk').toBeGreaterThan(0);
    expect(shown[place](session), 'before').toBe(true);
    session.areaLife.jobQuiet(true);
    expect(shown[place](session), 'while a job runs').toBe(false);
    session.areaLife.jobQuiet(false);
    expect(shown[place](session), 'after').toBe(true);
    frames(session, h.camera, 5);
    startAJob(session, h.camera);
    expect(shown[place](session), 'a real job').toBe(false);
    h.w.endWalk();
    expect(failures()).toEqual([]);
  }, WALK_MS);
});

// What jobs and errands put in a walk is freed with it: no geometry, material or texture is left undisposed by a walk with them that a walk without them would not leave.
describe('a walk with jobs on leaves nothing more behind than one without', () => {
  function track(scene) {
    const found = new Map();
    const add = (res, holder) => {
      if (!res || found.has(res)) return;
      const rec = { what: `${res.type ?? 'resource'} ${res.name || ''} in ${holder}`, freed: false };
      found.set(res, rec);
      res.addEventListener?.('dispose', () => { rec.freed = true; });
    };
    return {
      look() {
        scene.traverse((o) => {
          let named = o; while (named && !named.name) named = named.parent;
          const holder = named?.name || o.type;
          if (o.geometry?.isBufferGeometry) add(o.geometry, holder);
          for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
            if (!m?.isMaterial) continue;
            add(m, holder);
            for (const v of Object.values(m)) if (v?.isTexture) add(v, holder);
          }
        });
      },
      left: () => [...found].filter(([res, r]) => !r.freed && res !== contactShadowTexture() && !String(res.name ?? '').startsWith('surface:')).map(([, r]) => r.what),
    };
  }
  async function leftBehind(area, on) {
    setJobsForced(on);
    diagnostics.clear();
    const h = walkHarness({ save });
    await h.w.startWalkWhenReady({ areaOverride: area });
    const session = h.getSession();
    const t = track(session.scene);
    t.look();
    if (on) { startAJob(session, h.camera); t.look(); frames(session, h.camera, 20); t.look(); }
    h.w.endWalk();
    expect(failures(), `${area} ${on}`).toEqual([]);
    return t.left();
  }
  it.each(['park', 'farm', 'market'])('%s', async (area) => {
    const without = await leftBehind(area, false);
    const withJobs = await leftBehind(area, true);
    const count = (list) => list.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map());
    const base = count(without);
    expect([...count(withJobs)].filter(([k, n]) => n > (base.get(k) ?? 0))).toEqual([]);
  }, WALK_MS);
});
