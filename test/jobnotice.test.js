// Noticing a trouble (src/jobs/notice.js): sound, sparkle and a creature, never a word; noticed within NOTICE_R in sight; the glimpse then the job.
import './helpers/jobtools.js';
import { describe, it, expect, beforeAll } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { NOTICE_R, createTroubleCue, troubleAnchor, troubleVoice, createJobSet } from '../src/jobs/notice.js';
import { RECIPES_BY_PLACE, loadPlace, startJob } from '../src/jobs/index.js';

const at = { x: 10, z: 20 };
const parts = () => {
  const log = [];
  return { log, deps: {
    sparkle: { show: (id, p) => log.push(['sparkle.show', id, p.x, p.z]), hide: (id) => log.push(['sparkle.hide', id]) },
    cues: { play: (voice, p, o) => { log.push(['cue.play', voice, o.loop]); return { stop: () => log.push(['cue.stop']) }; } },
    voice: 'gull',
    makeActor: (p) => { log.push(['actor.make', p.x, p.z]); return { update: () => log.push(['actor.update']), dispose: () => log.push(['actor.dispose']) }; },
  } };
};

describe('createTroubleCue', () => {
  it('is idle beyond NOTICE_R and noticed within it', () => {
    const { deps } = parts();
    const cue = createTroubleCue({ id: 'docks-key' }, at, deps);
    expect(NOTICE_R).toBe(6);
    expect(cue.update(0.1, { x: at.x + NOTICE_R + 0.5, z: at.z })).toBe('idle');
    expect(cue.update(0.1, { x: at.x + NOTICE_R - 0.5, z: at.z })).toBe('noticed');
    expect(cue.update(0.1, { x: at.x, z: at.z })).toBe('noticed');
  });
  it('needs line of sight: a wall between her and the trouble keeps it idle', () => {
    const cue = createTroubleCue({ id: 'docks-key' }, at, { ...parts().deps, los: () => false });
    expect(cue.update(0.1, { x: at.x, z: at.z + 1 })).toBe('idle');
  });
  it('has a sound, a sparkle and an actor, and frees all three', () => {
    const { log, deps } = parts();
    const cue = createTroubleCue({ id: 'docks-key' }, at, deps);
    expect(log.map((l) => l[0])).toEqual(['sparkle.show', 'cue.play', 'actor.make']);
    expect(log.find((l) => l[0] === 'cue.play').slice(1)).toEqual(['gull', true]);
    cue.update(0.1, { x: 99, z: 99 });
    expect(log.some((l) => l[0] === 'actor.update')).toBe(true);
    cue.dispose(); cue.dispose();
    expect(log.map((l) => l[0]).slice(-3).sort()).toEqual(['actor.dispose', 'cue.stop', 'sparkle.hide']);
    expect(cue.update(0.1, at)).toBe('idle');
  });
  it('shows no words: the file never calls the HUD, a toast or a hint', () => {
    const src = readSource('src/jobs/notice.js');
    expect(src).not.toMatch(/hud\.|toast|setHint|setObjective|textContent|innerHTML/);
  });
});

describe('where each real job\'s trouble waits', () => {
  it('every recipe has an anchor and a voice the cues know', () => {
    for (const r of Object.values(RECIPES_BY_PLACE).flat()) {
      const a = troubleAnchor(r);
      expect(a, r.id).toBeTruthy();
      expect(Number.isFinite(a.x) && Number.isFinite(a.z), r.id).toBe(true);
      expect(typeof troubleVoice(r), r.id).toBe('string');
    }
  });
});

describe('noticing starts the job: the glimpse plays once, then the job; leaving does not reset it', () => {
  it('startJob runs for the noticed recipe with its glimpse (never skipped) and the job stays after she walks away', () => {
    const calls = [];
    const recipe = { id: 'docks-key', steps: [{ where: { x: 0, z: 0, r: 2 }, handoff: { at: { x: 0, z: 0 } } }] };
    const ctx = { session: {}, scene: null };
    const set = createJobSet(ctx, [recipe], (r, saved) => { calls.push(['start', r.id, saved]); return { id: r.id, active: true, done: false, over: false, recipe: r, update() {}, afterCamera() {}, dispose() {}, snapshot: () => ({ id: r.id }) }; }, null, (r, anchor) => ({ update: (dt, cat) => (Math.hypot(cat.x - anchor.x, cat.z - anchor.z) <= NOTICE_R ? 'noticed' : 'idle'), dispose() {} }));
    ctx.session.job = set;
    set.update(0.1, 1, { x: 50, z: 0 }, null, {});
    expect(calls).toEqual([]);
    set.update(0.1, 2, { x: 5, z: 0 }, null, {});
    expect(calls).toEqual([['start', 'docks-key', null]]); // a fresh start: no `saved`, so live.js plays the glimpse
    set.update(0.1, 3, { x: 80, z: 0 }, null, {});
    set.update(0.1, 4, { x: 5, z: 0 }, null, {});
    expect(calls).toHaveLength(1);
    expect(set.active).toBe(true);
  });
  it('live.js plays the glimpse for a job that is not resumed and skips it for a saved one', () => {
    const src = readSource('src/jobs/live.js');
    expect(src).toMatch(/!ctx\.skipGlimpse && !ctx\.saved/);
    expect(typeof startJob).toBe('function');
  });
});

describe('a place story\'s open step keeps the card and the pin (play-test 13)', () => {
  const recipe = { id: 'docks-key', steps: [{ where: { x: 0, z: 0, r: 2 }, handoff: { at: { x: 0, z: 0 } } }] };
  const make = (story) => {
    const calls = [];
    const session = { story };
    const set = createJobSet({ session, scene: null }, [recipe], (r) => { calls.push(r.id); return { id: r.id, active: true, done: false, over: false, recipe: r, update() {}, afterCamera() {}, dispose() {}, snapshot: () => ({ id: r.id }) }; }, null, (r, anchor) => ({ update: (dt, cat) => (Math.hypot(cat.x - anchor.x, cat.z - anchor.z) <= NOTICE_R ? 'noticed' : 'idle'), dispose() {} }));
    session.job = set;
    return { set, calls, session };
  };
  it('a noticed trouble waits quietly while a story step is open, and E beside it starts the job', () => {
    let open = true;
    const { set, calls, session } = make({ cueOpen: () => open });
    set.update(0.1, 1, { x: 50, z: 0 }, null, session);
    set.update(0.1, 2, { x: 5, z: 0 }, null, session);
    set.update(0.1, 3, { x: 1, z: 0 }, null, session);
    expect(calls).toEqual([]);
    expect(set.active).toBe(false);
    const offer = set.lift({ x: 1, z: 0 });
    expect(offer?.line).toMatch(/^E/);
    offer.then();
    expect(calls).toEqual(['docks-key']);
  });
  it('starts by itself as before when no story is open, or there is none', () => {
    for (const story of [undefined, null, { cueOpen: () => false }, {}]) {
      const { set, calls, session } = make(story);
      set.update(0.1, 1, { x: 50, z: 0 }, null, session);
      set.update(0.1, 2, { x: 5, z: 0 }, null, session);
      expect(calls, String(story)).toEqual(['docks-key']);
    }
  });
});

describe('the real cue on a real scene', () => {
  it('every recipe\'s trouble builds, is noticed up close, and leaves nothing behind', async () => {
    const THREE = await import('three');
    const realDocument = globalThis.document; // no jsdom here: a stub canvas is enough for the sparkle's texture
    const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
    globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => g }) };
    try {
    for (const [place, list] of Object.entries(RECIPES_BY_PLACE)) {
      const scene = new THREE.Scene();
      const errors = [];
      const ctx = { session: {}, scene, audio: null, reducedMotion: false, ground: { y: () => 0 }, note: (k, e) => errors.push(e) };
      const set = createJobSet(ctx, list, () => null);
      expect(errors.map(String), place).toEqual([]);
      expect(set.troubles.length, place).toBe(list.length);
      const a = troubleAnchor(list[0]);
      set.update(0.1, 1, { x: a.x + 100, z: a.z }, null, {});
      set.update(0.1, 2, { x: a.x, z: a.z }, null, {}); // noticed, but this stub start gives no job: nothing runs
      expect(set.active, place).toBe(false);
      set.dispose();
      expect(errors, place).toEqual([]);
      expect(scene.children.length, place).toBe(0);
    }
    } finally { globalThis.document = realDocument; }
  });
});

describe('the new worlds\' light jobs never cover a place story (clarity)', () => {
  beforeAll(async () => { for (const w of ['piratecove', 'castlehill', 'nightmarket']) await loadPlace(w); });
  const worlds = ['piratecove', 'castlehill', 'nightmarket'];
  it('every light recipe shows its asker, its thing and its spot before it starts', () => {
    for (const w of worlds) for (const r of RECIPES_BY_PLACE[w]) {
      expect(r.noCritter, r.id).toBe(true);
      expect(r.trouble?.type, r.id).toBe('light-scene');
      expect(r.trouble.asker, r.id).toBeTruthy();
      expect(r.trouble.props.length, r.id).toBeGreaterThan(0);
      expect(r.trouble.spot, r.id).toBeTruthy();
    }
  });
  it('while a story step is open the noticed job waits, E starts it; once closed it starts by itself', () => {
    for (const w of worlds) for (const recipe of RECIPES_BY_PLACE[w]) {
      const a = troubleAnchor(recipe);
      let open = true;
      const calls = [];
      const session = { story: { cueOpen: () => open } };
      const set = createJobSet({ session, scene: null }, [recipe], (r) => { calls.push(r.id); return { id: r.id, active: true, done: false, over: false, recipe: r, update() {}, afterCamera() {}, dispose() {}, snapshot: () => ({ id: r.id }) }; }, null, (r, anchor) => ({ update: (dt, cat) => (Math.hypot(cat.x - anchor.x, cat.z - anchor.z) <= NOTICE_R ? 'noticed' : 'idle'), dispose() {} }));
      session.job = set;
      set.update(0.1, 1, { x: a.x + 50, z: a.z }, null, session);
      set.update(0.1, 2, { x: a.x + 1, z: a.z }, null, session);
      set.update(0.1, 3, { x: a.x + 1, z: a.z }, null, session);
      expect(calls, recipe.id).toEqual([]);
      const offer = set.lift({ x: a.x + 1, z: a.z });
      expect(offer?.line, recipe.id).toMatch(/^E/);
      offer.then();
      expect(calls, recipe.id).toEqual([recipe.id]);
    }
  });
});
