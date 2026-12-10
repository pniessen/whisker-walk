// The first half of the place stories in the cue language (?cues=1; Neighbourhood, Fair, Old House, Lighthouse, Docks, Rooftops, Park): what each
// story's open step wants, what the shared engine does with heights and moving things, and on a real walk that the marks come only with the flag.
import { describe, it, expect, afterEach } from 'vitest';
import { Scene } from 'three';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';
import { setCuesForced } from '../src/cues.js';
import { createStoryCues } from '../src/placestory/cuestory.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { sockCue, WAIT_AT } from '../src/placestory/neighborhood/cue.js';
import { FLAG, CLUES, HOOKS, SOCKS_HOME } from '../src/placestory/neighborhood/rules.js';
import * as NL from '../src/placestory/neighborhood/layout.js';
import { fairCue } from '../src/placestory/fair/cue.js';
import * as FL from '../src/placestory/fair/layout.js';
import { houseCue } from '../src/placestory/house/cue.js';
import { CAT_AT, CORNERS, DOORS } from '../src/placestory/house/spots.js';
import { pebbleCue } from '../src/placestory/lighthouse/cue.js';
import * as LS from '../src/placestory/lighthouse/spots.js';
import { dockCue } from '../src/placestory/docks/cue.js';
import { newFollow, newDrift, FLAG as DOCK } from '../src/placestory/docks/rules.js';
import { magpieCue } from '../src/placestory/roofs/cue.js';
import { FLAG as MAG } from '../src/placestory/roofs/rules.js';
import { PILE, HIGH_Y, TOP_Y } from '../src/placestory/roofs/spots.js';
import { parkCue } from '../src/placestory/park/cue.js';

const here = { x: 0, z: 0 };
const say = { watching() {}, everybody() {} };

describe('the Odd Sock Mystery', () => {
  const now = (flags, more = {}) => ({ st: { flags, mouth: '', trail: 0, open: 0, ...more }, lying: [], fetched: false, following: false, canOpen: false });
  it('starts at the clues, with the woman calling', () => {
    const c = sockCue(now(0), here, say);
    expect(c.take).toEqual([NL.PEG, NL.DRAG_FROM]);
    expect(c.caller).toBe(NL.WOMAN);
  });
  it('"go away and wait" points far enough from all three patches for them to change, with no camera beat', () => {
    const c = sockCue(now(CLUES | HOOKS), here, say);
    expect(c).toMatchObject({ key: 'away', goal: WAIT_AT, beat: false });
    for (const who of NL.SUSPECTS) expect(Math.hypot(WAIT_AT.x - NL.PATCHES[who].x, WAIT_AT.z - NL.PATCHES[who].z)).toBeGreaterThan(NL.AWAY_R + 1);
  });
  it('then calls her back to the stubs, and with one in her mouth to the woman', () => {
    const all = FLAG.STUB_DOG | FLAG.STUB_SQUIRREL | FLAG.STUB_MOUSE;
    const c = sockCue({ ...now(CLUES | HOOKS | all), lying: ['stub-dog', 'stub-squirrel', 'stub-mouse'] }, here, say);
    expect(c.key).toBe('stub');
    expect(c.take).toHaveLength(3);
    expect(sockCue(now(CLUES | HOOKS | all, { mouth: 'stub-mouse' }), here, say).goal).toBe(NL.WOMAN);
  });
  it('is over once the socks are home, until the next case', () => {
    expect(sockCue(now(SOCKS_HOME), here, say)).toBeNull();
    expect(sockCue({ ...now(SOCKS_HOME), canOpen: true }, here, say).key).toBe('case');
  });
});

describe('the Ginger Show-off', () => {
  const now = (more) => ({ step: 0, show: null, demo: false, practice: false, lost: false, friend: false, wonNow: false, tried: { ding: false, hop: false }, rival: FL.HOME, perched: null, onRoof: false, crouched: false, ...more });
  it('he calls on arrival; then the pad, the star, and him again', () => {
    expect(fairCue(now({})).caller).toEqual({ x: FL.HOME.x, z: FL.HOME.z });
    expect(fairCue(now({ step: 1 })).key).toBe('ding');
    expect(fairCue(now({ step: 1, tried: { ding: true, hop: false } })).key).toBe('flag');
    expect(fairCue(now({ step: 1, tried: { ding: true, hop: true } })).key).toBe('start');
  });
  it('marks her turns in the show, and the leg-up only on the walk she won', () => {
    expect(fairCue(now({ step: 2, show: { phase: 'his' } }))).toBeNull();
    expect(fairCue(now({ step: 2, show: { phase: 'herDing' } })).key).toBe('herDing');
    expect(fairCue(now({ step: 3, friend: true }))).toBeNull();
    expect(fairCue(now({ step: 3, friend: true, wonNow: true })).key).toBe('mark');
    expect(fairCue(now({ step: 3, friend: true, wonNow: true, onRoof: true }))).toBeNull();
  });
});

describe('the Old House', () => {
  const now = (more) => ({ slot: 0, waiting: 1, torn: false, heard: false, done: false, ...more });
  it('Old Thimble calls, then the corner at its own floor, never with a camera beat', () => {
    expect(houseCue(now({}))).toMatchObject({ goal: { x: CAT_AT.x, z: CAT_AT.z }, caller: { x: CAT_AT.x, z: CAT_AT.z }, beat: false });
    const cellar = houseCue(now({ slot: 4, waiting: 4 }));
    expect(cellar).toMatchObject({ key: 'corner4', goal: { level: CORNERS[3].spot.y }, beat: false });
  });
  it('the attic door once the torn drawing is in hand; nothing once told', () => {
    expect(houseCue(now({ slot: 6, torn: true })).goal.level).toBe(DOORS.attic.y);
    expect(houseCue(now({ slot: 6, torn: true, heard: true })).key).toBe('latch');
    expect(houseCue(now({ done: true, waiting: 7 }))).toBeNull();
  });
});

describe('Pebble on Gull Rock', () => {
  const now = (more) => ({ step: 1, held: null, tied: false, wrong: 0, leaps: true, phase: 'hidden', pulls: 0, ...more });
  it('Biscuit calls; the coils twinkle; after two wrong ones the right one is the goal', () => {
    expect(pebbleCue(now({ step: 0 }), here).caller.level).toBe(LS.TOP);
    expect(pebbleCue(now({}), here).take).toHaveLength(3);
    const right = LS.COILS.find((c) => c.id === LS.RIGHT);
    expect(pebbleCue(now({ wrong: 2 }), here).goal).toEqual({ x: right.x, z: right.z });
  });
  it('the blanket, then each pull is a step of its own', () => {
    expect(pebbleCue(now({ step: 2, phase: 'blanket' }), here).key).toBe('blanket');
    expect(pebbleCue(now({ step: 2, phase: 'ride' }), here).key).toBe('pull0');
    expect(pebbleCue(now({ step: 2, phase: 'ride', pulls: 1 }), here).key).toBe('pull1');
    expect(pebbleCue(now({ step: 3 }), here)).toBeNull();
  });
});

describe('Where Does the Supper Go?', () => {
  const now = (more) => ({ step: 0, follow: newFollow(0), tipping: false, aboard: false, punt: { x: 28.3, z: 2.2 }, drift: null, flags: 0, ...more });
  it('the plate first, then a hiding place per corner with no camera beat', () => {
    expect(dockCue(now({})).key).toBe('plate');
    const walking = { ...newFollow(1), mode: 'walk' };
    expect(dockCue(now({ follow: walking }))).toMatchObject({ key: 'hide1', beat: false });
  });
  it('the thing adrift keeps one Twinkle by its id', () => {
    const c = dockCue(now({ step: 2, aboard: true, drift: newDrift('blanket', 'north') }));
    expect(c.take[0].id).toBe('drift');
    expect(dockCue(now({ step: 2, aboard: true, flags: DOCK.BLANKET })).key).toBe('fish-supper');
    expect(dockCue(now({ step: 4 }))).toBeNull();
  });
});

describe('the Magpie’s Stash', () => {
  const st = (flags, mouth = '', step = 2) => ({ step, flags, mouth });
  it('everything stands at its roof’s height', () => {
    expect(magpieCue(st(0, '', 0), true)).toBeNull();
    expect(magpieCue(st(0, '', 1), true).goal.level).toBeGreaterThan(9);
    expect(magpieCue(st(MAG.DOWN), true)).toMatchObject({ key: 'bell', goal: { level: PILE.bell.y } });
    expect(magpieCue(st(MAG.DOWN, 'bell'), true)).toMatchObject({ goal: { level: HIGH_Y }, beat: false });
    expect(magpieCue(st(MAG.DOWN | MAG.BELL | MAG.EYE | MAG.LOOKED, 'cock'), true).goal.level).toBe(TOP_Y);
  });
});

describe('the Blackbirds’ Tree', () => {
  const stage = { targets: () => [{ x: 3, z: 3 }, { x: -3, z: 4 }] };
  it('nothing on a day that is done; the soft things twinkle, and with one in her mouth the oak', () => {
    expect(parkCue({ no: -1, stage: null, held: null, magpie: null }, here, () => {})).toBeNull();
    expect(parkCue({ no: 1, stage, held: null, magpie: null }, here, () => {}).take).toHaveLength(2);
    expect(parkCue({ no: 1, stage, held: 'wool', magpie: null }, here, () => {}).key).toBe('carry-wool');
  });
  it('its one line goes on the story card', () => {
    const said = [];
    parkCue({ no: 0, stage: {}, held: null, magpie: null }, here, (t) => said.push(t)).line();
    expect(said[0]).toMatch(/still/);
  });
});

// ---- the engine's additions --------------------------------------------------------------------------------------------
const noCanvas = () => {
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
};

describe('the story cue engine, heights and moving things', () => {
  afterEach(() => { delete globalThis.document; });
  const make = () => {
    noCanvas();
    const scene = new Scene();
    const session = { cuePin: null, cueAsk: null, notice: null };
    return { scene, session, eng: createStoryCues({ place: 'roofs', session, scene, ground: { y: () => 0 }, cat: { position: { x: 0, y: 11.1, z: 0 } }, reducedMotion: true, walk: {} }) };
  };
  it('a mark with a level stands on it, not on the ground below', () => {
    const { scene, session, eng } = make();
    eng.update(0.1, here, { key: 'a', goal: { x: 20, z: 0, level: 12.6 }, take: [{ x: 5, z: 0, level: 11.1 }] });
    session.cueAsk();
    session.cueAsk();
    expect(scene.getObjectByName('cue:pillar').position.y).toBe(12.6);
    expect(scene.getObjectByName('cue:twinkle').position.y).toBeCloseTo(12, 5);
    expect(scene.getObjectByName('cue:trail').children[0].position.y).toBeGreaterThan(11); // from her paws on the roof
    eng.dispose();
  });
  it('a thing adrift keeps the same Twinkle as it moves', () => {
    const { scene, eng } = make();
    const c = (x) => ({ key: 'fish', goal: { x, z: 0 }, take: [{ x, z: 0, id: 'drift' }] });
    eng.update(0.1, here, c(5));
    const first = scene.getObjectByName('cue:twinkle');
    eng.update(0.1, here, c(9));
    expect(scene.getObjectByName('cue:twinkle')).toBe(first);
    expect(first.position.x).toBe(9);
    eng.dispose();
  });
});

// ---- on a real walk ---------------------------------------------------------------------------------------------------
const WALKS = {
  neighborhood: () => {},
  fair: () => {},
  house: () => {},
  lighthouse: (p) => { p.state.journal.lhjobkitten = 2; p.state.skills = ['long-leap']; p.state.catStats.tabby = { grow: { speed: 0, agility: 1.5, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: ['long-leap'] }; p.state.trialRule = 1; },
  docks: () => {},
  roofs: (p) => { p.state.skills = ['long-leap']; p.state.catStats.tabby = { grow: { speed: 0, agility: 1.5, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: ['long-leap'] }; p.state.trialRule = 1; p.savePlaceStory((s) => { s.placeStories = { ...s.placeStories, roofs: { step: 1, done: 0, flags: 0, keeps: 0, best: [], time: [], slot: [0, 0] } }; return true; }); },
  park: () => {},
};

describe('on a real walk', () => {
  let h = null;
  const doc = globalThis.document;
  afterEach(() => { h?.w.endWalk(); h = null; setCuesForced(null); globalThis.document = doc; });

  // (the flag-on walks come first in a fresh module registry per place: hook.js fetches the engine with the story's chunk)
  it.each(Object.keys(WALKS))('%s: with the flag on the open step shows marks and a map pin', async (place) => {
    globalThis.document = fakeDocument();
    setCuesForced(true);
    await areas.ensureAll([place]);
    await loadPlaceStory(place, false, (_w, err) => { throw err; });
    h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push(place); p.setArea(place); WALKS[place](p); } });
    h.w.startWalk({ areaOverride: place });
    const session = h.getSession();
    expect(session.story).toBeTruthy();
    for (let i = 0; i < 5; i++) session.story.update(0.05, i * 0.05, session.cat.position);
    expect(session.story.cueOpen()).toBe(true);
    expect(session.cuePin).toBeTruthy();
    session.cueAsk();
    expect(session.scene.getObjectByName('cue:pillar')).toBeTruthy();
    h.w.endWalk();
    expect(session.cuePin).toBeNull();
    h = null;
  });
});
