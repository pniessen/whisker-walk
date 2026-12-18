// The Driftwood Raft, slice 1 (src/placestory/seaside/, behind ?raft=1), played through on a real walk: nothing at all with the
// switch off; dig the frame out, carry three planks onto it; the record, the card, the journal, the home line; and what it draws.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { loadPlaceStory, storyRow } from '../src/placestory/hook.js';
import { createInteractions } from '../src/game/interactions.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { cardsNow, placeStoryCard, placeTeaser, STORY_CARDS } from '../src/placestory/cards.js';
import { storyPagesHtml } from '../src/journal.js';
import { nextOpen } from '../src/nextjob/pointer.js';
import { wantsAuto } from '../src/ui/storycard.js';
import { STORY_HOOKS } from '../src/nextjob/nextjobwords.js';
import { CATALOG, sanitizeSave } from '../src/progression.js';
import { raftOn, setRaftForced } from '../src/raftflag.js';
import { setJobsForced, JOB_PLACES } from '../src/jobs/jobflag.js';
import { dayCode } from '../src/placestory/seaside/index.js';
import * as L from '../src/placestory/seaside/layout.js';
import * as ANS from '../src/answers/index.js';

const DT = 1 / 20;
const FAR = { x: -30, z: 30 };

beforeAll(async () => { await areas.ensureAll(['seaside']); });
beforeEach(() => { globalThis.document = fakeDocument(); setRaftForced(true); });
afterEach(() => { delete globalThis.document; delete globalThis.location; setRaftForced(null); setJobsForced(null); });

const record = (rec) => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0], ...rec });
const atHome = (rec) => walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('seaside'); if (rec) p.state.placeStories = { seaside: record(rec) }; } });

async function bot(h) {
  await loadPlaceStory('seaside', false);
  h.w.startWalk({ areaOverride: 'seaside' });
  const session = h.getSession();
  const prompts = [];
  const player = { perchY: 0, speed: 0, halt() {}, viewYaw: () => 0, setViewYaw() {}, forward: () => new THREE.Vector3(0, 0, -1), stalking: false, zooming: false, inWater: false, swimming: false, inputActive: false, canFloat: false, pounce() {} };
  const api = createInteractions({
    MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {},
    player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} },
    audio: { trill() {}, pounceWhoosh() {}, landThump() {}, chime() {}, purr() {} }, catVoice() {}, petNameFor: () => 'x',
  });
  if (session.strayCats) session.strayCats.nearest = () => null;
  session.critters.list.length = 0;
  session.gnome = null;
  session.secrets.list.length = 0;
  session.cat.position.set(FAR.x, 0, FAR.z);
  let t = 0;
  const frames = (seconds = DT) => {
    for (let s = 0; s < seconds - 1e-9; s += DT) {
      t += DT;
      session.story?.update(DT, t, session.cat.position);
      session.story?.afterCamera(DT);
      session.carry.items.update();
    }
  };
  const go = (p) => { session.perched = null; session.cat.position.set(p.x, 0, p.z); frames(); };
  const prompt = () => { api.updateInteractions(session); return session.prompt ? prompts.at(-1) : null; };
  const press = (expected) => { expect(prompt()).toBe(expected); api.handleInteract(session); frames(); };
  const obj = (name) => session.scene.getObjectByName(`raftStory:${name}`);
  const rec = () => h.progression.state.placeStories?.seaside;
  return { h, session, frames, go, prompt, press, obj, rec, end: () => h.w.endWalk() };
}

const digAll = (b) => { for (const d of L.DIGS) { b.go(d); b.press('E — dig the sand away'); } b.frames(4); };
const carry = (b, i) => {
  b.go(L.PLANKS[i]);
  b.press('E — pick up the driftwood plank');
  expect(b.session.carry.mouth.held?.id).toBe(`story-seaside-plank${i}`);
};
const pieces = (b) => {
  let tris = 0, meshes = 0;
  b.session.scene.traverseVisible((o) => {
    if (!o.isMesh || !o.name.startsWith('raftStory:')) return;
    meshes++;
    tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  return { tris: Math.round(tris), meshes };
};

describe('the switch', () => {
  it('is off unless the page was loaded with ?raft=1', () => {
    setRaftForced(null);
    expect(raftOn()).toBe(false);
    for (const [search, on] of [['', false], ['?raft=0', false], ['?raft', false], ['?raft=1', true]]) {
      globalThis.location = { search };
      expect(raftOn(), search).toBe(on);
    }
  });

  it('off: nothing is fetched, written or shown', async () => {
    setRaftForced(false);
    setJobsForced(true);
    expect(storyRow('seaside')).toBeNull();
    expect(loadPlaceStory('seaside', false)).toBeNull();
    const h = atHome();
    h.w.startWalk({ areaOverride: 'seaside' });
    const session = h.getSession();
    expect(session.story).toBeNull();
    let mine = 0;
    session.scene.traverse((o) => { if (o.name.startsWith('raftStory:')) mine++; });
    expect(mine).toBe(0);
    expect(h.progression.state.placeStories?.seaside).toBeUndefined();
    h.w.endWalk();
    // a record made with the switch on is kept, and says nothing
    const stories = { seaside: record({ step: 1 }) };
    expect(storyPagesHtml(stories)).not.toContain('Driftwood'); // (the Long Dry's own page is always there)
    expect(placeStoryCard('seaside', { placeStories: stories }, true)).toBeNull();
    expect(placeTeaser('seaside', { placeStories: stories })).toBeNull();
    expect(cardsNow()).toBe(STORY_CARDS);
    expect(wantsAuto({ place: 'seaside' })).toBe(false);
    const state = { ...h.progression.state, placeStories: stories, unlocked: { ...h.progression.state.unlocked, areas: ['seaside'] } };
    expect(nextOpen(state, CATALOG, 'seaside')?.kind).not.toBe('story');
    expect(sanitizeSave({ placeStories: stories }).placeStories.seaside).toEqual(record({ step: 1 }));
  });
});

describe('The Driftwood Raft, slice 1, played through', () => {
  it('digs the frame out and lays three planks on it, writing only the seaside record', async () => {
    const h = atHome();
    const b = await bot(h);
    expect(b.session.story).toBeTruthy();
    expect(b.obj('sandbar')).toBeTruthy();
    expect(b.obj('gull')).toBeTruthy();
    // two heaps are not enough, and nothing is written yet
    for (const d of L.DIGS.slice(0, 2)) { b.go(d); b.press('E — dig the sand away'); }
    expect(b.rec()).toBeUndefined();
    expect(b.obj('plank0')).toBeUndefined();
    b.go(L.DIGS[2]);
    b.press('E — dig the sand away');
    expect(b.rec()).toEqual(record({ step: 1 }));
    expect(b.session.glimpseHold).toBe(true); // the look out to the sandbar
    b.frames(5.5);
    expect(b.session.glimpseHold).toBe(true); // it holds on the sandbar 3 s after getting there
    b.frames(1);
    expect(b.session.glimpseHold).toBe(false);
    for (let i = 0; i < 3; i++) {
      carry(b, i);
      expect(b.obj('mark').visible).toBe(true);
      expect(b.obj(`deck${i}`).visible).toBe(false);
      b.go(L.SLOTS[i]);
      b.press('E — lay the plank on the raft');
      expect(b.session.carry.mouth.held).toBeNull();
      expect(b.obj(`deck${i}`).visible).toBe(true);
    }
    expect(b.rec()).toEqual(record({ step: 2, slot: [dayCode(), 0, 0, 0, 0, 0, 0, 0] }));
    expect(b.obj('mark').visible).toBe(false);
    expect(Object.keys(h.progression.state.placeStories)).toEqual(['seaside']);
    b.end();
  }, 60_000);

  it('puts every spot where she can stand: in bounds, on the sand, clear of anything solid', async () => {
    const b = await bot(atHome());
    const { bounds, colliders } = b.session.areaData;
    for (const p of [...L.DIGS, ...L.PLANKS, ...L.SLOTS]) {
      const at = `${p.x}, ${p.z}`;
      expect(p.x > bounds.minX && p.x < bounds.maxX && p.z > bounds.minZ && p.z < bounds.maxZ, at).toBe(true);
      expect(p.x, at).toBeLessThan(25); // the sea's near edge
      for (const c of colliders) if (Number.isFinite(c.r)) expect(Math.hypot(c.x - p.x, c.z - p.z), at).toBeGreaterThan(c.r + 0.3);
    }
    b.end();
  }, 60_000);

  it('starts a half-done stage again, and keeps a done one', async () => {
    const first = await bot(atHome({ step: 1 }));
    expect(first.obj('heap0').visible).toBe(false);
    carry(first, 0);
    first.go(L.SLOTS[0]);
    first.press('E — lay the plank on the raft');
    first.end();
    const again = await bot(atHome({ step: 1 }));
    expect(again.obj('deck0').visible).toBe(false);
    carry(again, 0);
    again.end();
    const after = await bot(atHome({ step: 2 }));
    for (let i = 0; i < 3; i++) expect(after.obj(`deck${i}`).visible).toBe(true);
    expect(after.obj('plank0')).toBeUndefined();
    after.go(L.PLANKS[0]);
    expect(after.prompt() ?? '').not.toMatch(/driftwood plank|dig the sand/);
    after.end();
  }, 90_000);

  it('keeps its pieces small at every stage', async () => {
    for (const [what, rec] of [['buried', null], ['planks', { step: 1 }], ['decked', { step: 2 }]]) {
      const b = await bot(atHome(rec));
      b.frames();
      const { tris, meshes } = pieces(b);
      expect(tris, what).toBeGreaterThan(200);
      expect(tris, what).toBeLessThanOrEqual(1500);
      expect(meshes, what).toBeLessThanOrEqual(17);
      console.log(`raft pieces, ${what}: ${tris} triangles, ${meshes} meshes`);
      b.end();
    }
  }, 90_000);

  it('gives the card, the journal line and the home line, with no word from the series', () => {
    setJobsForced(true);
    expect(JOB_PLACES).toContain('seaside');
    const row = PLACE_STORIES.seaside;
    expect(row.journal.line(record({}))).toBeNull();
    expect(storyPagesHtml({ seaside: record({ step: 1 }) })).toContain('The Driftwood Raft');
    expect(placeStoryCard('seaside', { placeStories: {} }, true).title).toBe('The Driftwood Raft');
    expect(placeStoryCard('seaside', { placeStories: { seaside: record({ step: 1 }) } }, true).lines[0]).toBe('An old raft. It needs five things.');
    const h = atHome();
    const at = (rec) => nextOpen({ ...h.progression.state, placeStories: { seaside: record(rec) }, unlocked: { ...h.progression.state.unlocked, areas: ['seaside'] } }, CATALOG, 'seaside');
    expect(at({ step: 1 }).text).toBe(`Seaside: ${STORY_HOOKS.raftPlanks}`);
    expect(at({ step: 2 })?.kind).not.toBe('story');
    const texts = () => {
      const card = cardsNow().seaside;
      return [card.title, card.preview, ...card.soFar(record({ step: 1 })), ...card.soFar(record({ step: 2 })),
        row.journal.title, row.journal.line(record({ step: 1 })), row.journal.line(record({ step: 2 })), STORY_HOOKS.seaside, STORY_HOOKS.raftPlanks,
        'E — dig the sand away', 'E — lay the plank on the raft', 'driftwood plank'];
    };
    for (const read of [texts, () => withOffWords(texts)]) for (const text of read()) withOffWords(() => expect(bannedIn(text), text).toBeFalsy());
  });

  it('keeps the day as the design says: days since 2026-01-01, 1 to 255', () => {
    expect(dayCode(new Date(2026, 11, 7))).toBe(86);
    expect(dayCode(new Date(2026, 0, 1))).toBe(1);
  });
});

// Every press answers (docs/superpowers/specs/2026-12-12-every-press-answers-design.md, slice 3): a dug heap answers take, a plank
// laid on the raft answers give, and the last one answers success (src/answers/index.js, the ledger). A real walk, as the rows above.
describe('every press answers: the Driftwood Raft', () => {
  it('digging a heap answers take, with its line', async () => {
    const b = await bot(atHome());
    b.go(L.DIGS[0]);
    b.press('E — dig the sand away');
    expect(ANS.getLedger()?.lastKind).toBe('take');
    expect(ANS.getLedger()?.lastLine).toBe('The sand is cleared away.');
    b.end();
  }, 90_000);

  it('laying a plank on the raft answers give, and the last plank answers success', async () => {
    const b = await bot(atHome());
    digAll(b);
    for (let i = 0; i < 400 && b.session.glimpseHold; i++) b.frames(); // (the look out to the sandbar, once the last heap is dug, is over first)
    for (let i = 0; i < L.PLANKS.length; i++) {
      carry(b, i);
      b.go(L.SLOTS[i]);
      b.press('E — lay the plank on the raft');
      const last = i === L.PLANKS.length - 1;
      expect(ANS.getLedger()?.lastKind).toBe(last ? 'success' : 'give');
      expect(ANS.getLedger()?.lastLine).toBe(last ? 'The raft is ready!' : 'The plank is on the raft.');
    }
    b.end();
  }, 90_000);
});
