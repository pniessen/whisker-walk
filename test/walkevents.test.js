// game/walkevents.js, run for real: a made-up bus and recording stubs, the real
// helpers it calls (arrival and move lines, the pause card, the haptic table,
// the ranks). These replace the text pins that read the discovery and
// pointer-lock handlers out of main.js: haptics.test.js (the discovery moment,
// the rank-up beat, the purr stopping on pause), foundwiring (the find card
// hears the lock), straycats (the arrival line, once, on the first engage) and
// walk.clan (the moves toasts).

import { describe, it, expect } from 'vitest';
import { createWalkEvents } from '../src/game/walkevents.js';
import { createEmitter } from '../src/events.js';
import { hapticForDiscovery } from '../src/haptics.js';
import { rankFor } from '../src/progression.js';
import { chatHintLine } from '../src/game/walkcards.js';
import { storeOf } from './helpers/sessionstore.js';

function makeSession(more = {}) {
  return {
    areaId: 'meadow', cat: { position: { x: 0, y: 0, z: 0 } }, fx: null, discoveryCount: 0, rankTitle: null,
    started: false, resumed: false, startLines: null, arrivalLine: null, moveLines: null, chatHintPending: false,
    cameraMode: false, goals: null, net: null, walkingOn: false, ...more,
  };
}

function setup({ session = makeSession(), touch = false, lifetimePoints = 0, crossing = null, findCard = null, overlayHasResume = false } = {}) {
  const bus = createEmitter();
  const store = storeOf(session);
  /** @type {any[]} */ const log = [];
  const rec = (name) => (...args) => log.push([name, ...args]);
  const overlay = {
    innerHTML: '',
    classList: { toggle: rec('overlay.hidden') },
    querySelector: (sel) => (overlayHasResume && sel === '#btn-resume' ? {} : null),
  };
  const progression = { state: { points: 7, lifetimePoints } };
  const events = createWalkEvents(/** @type {any} */ ({
    sessionStore: store,
    hud: { setPoints: rec('hud.points'), toast: rec('hud.toast'), setRank: rec('hud.rank'), setGoals: rec('hud.goals'), setCamera: rec('hud.camera') },
    haptics: { play: rec('haptics.play'), stopPurr: rec('haptics.stopPurr') },
    audio: { fanfare: rec('audio.fanfare'), collectArp: rec('audio.collectArp'), chime: rec('audio.chime') },
    progression,
    log: { award: rec('log.award'), awardOnce: rec('log.awardOnce') },
    tips: { begin: rec('tips.begin') },
    overlay,
    getIsTouch: () => touch,
    pauseSound: () => null,
    handleTouchAction: rec('touchAction'),
    getCrossing: () => crossing,
    getFindCard: () => findCard,
    bus,
  }));
  return { bus, store, log, overlay, progression, events, session };
}
const names = (log) => log.map((l) => l[0]);

describe('a discovery', () => {
  it('buzzes the haptic for its type, and shows the points', () => {
    const t = setup();
    t.bus.emit('discovery', { type: 'critter', points: 5 });
    expect(t.log).toContainEqual(['haptics.play', hapticForDiscovery('critter')]);
    expect(t.log).toContainEqual(['hud.points', 7]);
  });

  it('plays the fanfare for a jackpot, the arpeggio for a find, the chime for the rest', () => {
    const sound = (type) => { const t = setup(); t.bus.emit('discovery', { type, points: 0 }); return names(t.log).filter((n) => n.startsWith('audio.')); };
    expect(sound('jackpot')).toEqual(['audio.fanfare']);
    expect(sound('collectible')).toEqual(['audio.collectArp']);
    expect(sound('treasure')).toEqual(['audio.collectArp']);
    expect(sound('critter')).toEqual(['audio.chime']);
  });

  it('counts toward the walk, except a goal or the jackpot (those are not finds)', () => {
    const count = (type) => { const t = setup(); t.bus.emit('discovery', { type, points: 0 }); return t.session.discoveryCount; };
    expect(count('critter')).toBe(1);
    expect(count('goal')).toBe(0);
    expect(count('jackpot')).toBe(0);
  });

  it('floats the points over the cat; critters fold into one floater, the rest stack', () => {
    const pops = [];
    const fx = { popup: (pos, text, opts) => pops.push({ text, opts }) };
    const s = makeSession({ fx });
    const t = setup({ session: s });
    t.bus.emit('discovery', { type: 'critter', points: 5 });
    t.bus.emit('discovery', { type: 'treasure', points: 20 });
    t.bus.emit('discovery', { type: 'treasure', points: 0 }); // no points, no floater
    expect(pops.map((p) => p.text)).toEqual(['+5 🐾', '+20 🐾']);
    expect(pops[0].opts.merge).toBe('critter');
    expect(pops[0].opts.mergeText(30)).toBe('+30 🐾');
    expect(pops[1].opts).toEqual({ value: 20 });
  });

  it('a rank-up toasts, buzzes success right after, and happens once', () => {
    const lifetimePoints = 400;
    const title = rankFor(lifetimePoints).title;
    const t = setup({ lifetimePoints, session: makeSession({ rankTitle: 'Somebody Else' }) });
    t.bus.emit('discovery', { type: 'critter', points: 5 });
    const toastAt = t.log.findIndex((l) => l[0] === 'hud.toast' && l[1] === `RANK UP — ${title}! 🏆`);
    expect(toastAt).toBeGreaterThan(-1);
    expect(t.log[toastAt + 1]).toEqual(['haptics.play', 'success']);
    expect(t.log).toContainEqual(['hud.rank', title]);
    expect(t.session.rankTitle).toBe(title);
    t.log.length = 0;
    t.bus.emit('discovery', { type: 'critter', points: 5 });
    expect(t.log.filter((l) => l[0] === 'hud.toast')).toEqual([]);
  });

  it('after the walk has ended it still pays out the sound, but touches no walk', () => {
    const t = setup();
    t.store.set(null);
    expect(() => t.bus.emit('discovery', { type: 'critter', points: 5 })).not.toThrow();
    expect(t.log).toContainEqual(['haptics.play', hapticForDiscovery('critter')]);
    expect(t.log.some((l) => l[0] === 'hud.rank')).toBe(false);
  });
});

describe('a goal', () => {
  const duoGoals = (done = false) => ({
    goals: [{ id: 'together', duo: true, done }], bonus: null,
    note: () => ({ completed: null, bonus: null, jackpot: false }),
  });

  it('a friend meeting is broadcast to the partner when it moves the duo goal on', () => {
    const sent = [];
    const s = makeSession({ goals: duoGoals(false), net: { sendEvent: (e) => sent.push(e) }, playerId: 'p1' });
    const t = setup({ session: s });
    t.events.noteGoal('friend');
    expect(sent).toEqual([{ v: 1, id: 'p1', type: 'goal-progress', goalId: 'together' }]);
  });

  it('...not when it was done already, not for another kind of find, and not alone', () => {
    const sent = [];
    const net = { sendEvent: (e) => sent.push(e) };
    setup({ session: makeSession({ goals: duoGoals(true), net }) }).events.noteGoal('friend');
    setup({ session: makeSession({ goals: duoGoals(false), net }) }).events.noteGoal('critter');
    setup({ session: makeSession({ goals: duoGoals(false), net: null }) }).events.noteGoal('friend');
    expect(sent).toEqual([]);
  });

  it('a completed goal pays its award, a duo goal pays the together bonus, all goals pay the jackpot', () => {
    const t = setup({ session: makeSession({ goals: { goals: [], bonus: null }, fx: { burst() {} } }) });
    t.events.applyGoalResult(t.session, { completed: { id: 'together', text: 'meet a friend', duo: true }, bonus: null, jackpot: true });
    expect(names(t.log.filter((l) => l[0].startsWith('log.')))).toEqual(['log.award', 'log.awardOnce', 'log.award']);
    expect(t.log).toContainEqual(['log.award', 'jackpot', 'jackpot', 'ALL GOALS COMPLETE! 🎯']);
  });

  it('noteGoal in a walk with no goals does nothing', () => {
    const t = setup();
    expect(() => t.events.noteGoal('critter')).not.toThrow();
    expect(t.log).toEqual([]);
  });
});

describe('the pointer lock', () => {
  it('letting go stops the purr and shows the card', () => {
    const t = setup({ session: makeSession({ started: true }) });
    t.bus.emit('player:lockchange', { locked: false });
    expect(t.log).toContainEqual(['haptics.stopPurr']);
    expect(t.log).toContainEqual(['overlay.hidden', 'hidden', false]);
  });

  it('the first engage is the walk beginning: the card behind it becomes the Paused one, the tips begin, the start lines toast', () => {
    const s = makeSession({ startLines: ['Welcome!', 'Joystick to move'] });
    const t = setup({ session: s });
    t.bus.emit('player:lockchange', { locked: true });
    expect(s.started).toBe(true);
    expect(t.log).toContainEqual(['tips.begin', s]);
    expect(t.overlay.innerHTML).toContain('pause-title');
    expect(t.overlay.innerHTML).toContain('Paused');
    expect(t.log.filter((l) => l[0] === 'hud.toast').map((l) => l[1])).toEqual(['Welcome!', 'Joystick to move']);
    expect(s.startLines).toBe(null);
    // locking again later is not a second beginning
    t.log.length = 0;
    t.bus.emit('player:lockchange', { locked: true });
    expect(names(t.log)).not.toContain('tips.begin');
  });

  it('pausing again draws the card afresh, but only when the pause card itself is up', () => {
    const up = setup({ session: makeSession({ started: true }), overlayHasResume: true });
    up.bus.emit('player:lockchange', { locked: false });
    expect(up.overlay.innerHTML).toContain('pause-title');
    const other = setup({ session: makeSession({ started: true }), overlayHasResume: false });
    other.bus.emit('player:lockchange', { locked: false });
    expect(other.overlay.innerHTML).toBe(''); // a crossing card keeps its place
  });

  it('the arrival line is given once, on the first engage, and never again', () => {
    const s = makeSession({ started: true, arrivalLine: 'A wanderer pads in.' });
    const t = setup({ session: s });
    t.bus.emit('player:lockchange', { locked: true });
    t.bus.emit('player:lockchange', { locked: false });
    t.bus.emit('player:lockchange', { locked: true });
    expect(t.log.filter((l) => l[0] === 'hud.toast')).toEqual([['hud.toast', 'A wanderer pads in.']]);
    expect(s.arrivalLine).toBe(null);
  });

  it('the chat hint goes first, then the arrival line, then the unlocked moves', () => {
    const s = makeSession({ started: true, chatHintPending: true, arrivalLine: 'ARRIVAL', moveLines: ['MOVE 1', 'MOVE 2', ''] });
    const t = setup({ session: s, touch: true });
    t.bus.emit('player:lockchange', { locked: true });
    expect(t.log.filter((l) => l[0] === 'hud.toast').map((l) => l[1])).toEqual([chatHintLine(true), 'ARRIVAL', 'MOVE 1', 'MOVE 2']);
    expect(s.chatHintPending).toBe(false);
    expect(s.moveLines).toBe(null);
  });

  it('a walk-on waiting for its place goes straight back to pause and gives nothing out', () => {
    const s = makeSession({ walkingOn: true, started: true, arrivalLine: 'ARRIVAL' });
    const t = setup({ session: s });
    t.bus.emit('player:lockchange', { locked: true });
    expect(t.log).toEqual([['touchAction', 'pause']]);
    expect(s.arrivalLine).toBe('ARRIVAL');
  });

  it('the crossing card and the find card both hear it, with the lock as it is', () => {
    const heard = [];
    const crossing = { onLockChange: (l) => heard.push(['crossing', l]) };
    const findCard = { onLockChange: (l) => heard.push(['find', l]) };
    const t = setup({ session: makeSession({ started: true }), crossing, findCard });
    t.bus.emit('player:lockchange', { locked: false });
    t.bus.emit('player:lockchange', { locked: true });
    expect(heard).toEqual([['crossing', false], ['find', false], ['crossing', true], ['find', true]]);
  });

  it('pausing takes the photo camera back down', () => {
    const s = makeSession({ started: true, cameraMode: true });
    const t = setup({ session: s });
    t.bus.emit('player:lockchange', { locked: false });
    expect(s.cameraMode).toBe(false);
    expect(t.log).toContainEqual(['hud.camera', false]);
  });

  it('if the crossing card ends the walk, the ended walk is left alone', () => {
    const s = makeSession({ started: true, cameraMode: true, arrivalLine: 'ARRIVAL' });
    /** @type {any} */ let t;
    const crossing = { onLockChange: () => t.store.set(null) };
    t = setup({ session: s, crossing });
    t.bus.emit('player:lockchange', { locked: false });
    expect(s.cameraMode).toBe(true);
    expect(names(t.log)).not.toContain('hud.camera');
  });

  it('with no walk at all, a lock change just stops the purr and moves nothing else', () => {
    const t = setup({ session: null });
    t.bus.emit('player:lockchange', { locked: false });
    expect(names(t.log)).toEqual(['haptics.stopPurr']);
  });
});
