// game/walkkeys.js, run for real: a made-up page hands it key events and every
// action is a recording stub. These replace the text pin that read main.js's
// keydown handler ("hands every key to the fight sheet first"): the order and
// guards are what the child feels, and a run shows them where a string match
// only shows that the words are there.

import { describe, it, expect } from 'vitest';
import { createWalkKeys } from '../src/game/walkkeys.js';
import { phraseIdForDigit } from '../src/chatkeys.js';
import { storeOf } from './helpers/sessionstore.js';

function fightSheet(uiShowing) {
  const keys = [];
  return { uiShowing, key: (k) => keys.push(k), keys };
}

function setup({ session = /** @type {any} */ ({}), engaged = true, typing = false, swatch = null } = {}) {
  let handler = null;
  const doc = {
    activeElement: typing ? { tagName: 'INPUT' } : null,
    addEventListener(type, fn) { if (type === 'keydown') handler = fn; },
  };
  const calls = [];
  const data = { muted: false };
  const toasts = [];
  const tap = { fn: /** @type {null | (() => void)} */ (null) }; // the HUD speaker button's tap, handed to hud.onSoundTap
  const hints = {};
  const progression = {
    state: { tutorial: { hints } },
    countHint: (id) => { hints[id] = (hints[id] ?? 0) + 1; },
  };
  const overlay = { querySelector: () => swatch };
  createWalkKeys(/** @type {any} */ ({
    sessionStore: storeOf(session),
    player: { engaged },
    hud: { toast: (m) => toasts.push(m), onSoundTap: (fn) => { tap.fn = fn; } },
    settings: { get: (k) => data[k], set: (k, v) => { data[k] = v; } },
    progression,
    homebase: { refresh: () => calls.push('refresh') },
    overlay,
    applySettings: () => calls.push('apply'),
    handleInteract: (s) => calls.push(['interact', s]),
    doMeow: () => calls.push('meow'),
    doPounceOrClimb: () => calls.push('pounce'),
    doCameraToggle: () => calls.push('camera'),
    zoomBy: (d) => calls.push(['zoom', d]),
    doc,
  }));
  function press(code, extra = {}) {
    const e = {
      code, key: '', repeat: false, metaKey: false, ctrlKey: false, altKey: false, prevented: false,
      preventDefault() { this.prevented = true; },
      ...extra,
    };
    handler(e);
    return e;
  }
  return { press, calls, toasts, data, session, hints, doc, tap };
}

describe('the HUD speaker button', () => {
  it('flips the same stored setting as the M key, with the same refresh and toast', () => {
    const t = setup();
    expect(t.tap.fn).toBeTypeOf('function');
    t.tap.fn();
    expect(t.data.muted).toBe(true);
    expect(t.calls).toEqual(['apply', 'refresh']);
    expect(t.toasts).toEqual(['Sound off 🔇']);
    t.press('KeyM');
    expect(t.data.muted).toBe(false);
    t.tap.fn();
    expect(t.data.muted).toBe(true);
  });
});

describe('the keydown listener', () => {
  it('is one listener on the page it is given', () => {
    const { press } = setup();
    expect(() => press('KeyZ')).not.toThrow(); // nothing bound: nothing happens
  });

  describe('the fight sheet has every key', () => {
    const fighting = () => ({ clanFight: fightSheet('fight'), prompt: { id: 'x' }, net: { id: 1 }, sendPhrase() {}, cameraMode: false, freezeTime: 0 });

    it('1, 2 and 3 answer it, and the browser does not see them', () => {
      const s = fighting();
      const { press } = setup({ session: s });
      const e = press('Digit1', { key: '1' });
      expect(s.clanFight.keys).toEqual(['1']);
      expect(e.prevented).toBe(true);
    });

    it('E, Space, M and the chat digits are the fight\'s too: no interact, no pounce, no mute, no phrase', () => {
      const sent = [];
      const s = { ...fighting(), sendPhrase: (id) => sent.push(id) };
      const { press, calls, data } = setup({ session: s });
      press('KeyE', { key: 'e' });
      press('Space', { key: ' ' });
      press('KeyM', { key: 'm' });
      press('Digit2', { key: '2' });
      expect(s.clanFight.keys).toEqual(['e', ' ', 'm', '2']);
      expect(calls).toEqual([]);
      expect(data.muted).toBe(false);
      expect(sent).toEqual([]);
    });

    it('a held key answers once: the repeats are swallowed but answer nothing', () => {
      const s = fighting();
      const { press } = setup({ session: s });
      press('Digit1', { key: '1' });
      const again = press('Digit1', { key: '1', repeat: true });
      expect(s.clanFight.keys).toEqual(['1']);
      expect(again.prevented).toBe(true);
    });

    it('a Cmd, Ctrl or Alt combo is the browser\'s: not swallowed, not answered', () => {
      for (const mod of ['metaKey', 'ctrlKey', 'altKey']) {
        const s = fighting();
        const { press } = setup({ session: s });
        const e = press('KeyR', { key: 'r', [mod]: true });
        expect(s.clanFight.keys, mod).toEqual([]);
        expect(e.prevented, mod).toBe(false);
      }
    });

    it('from the pause card (not engaged) nothing is swallowed: Enter and Space work on its buttons', () => {
      const s = fighting();
      const { press } = setup({ session: s, engaged: false });
      const e = press('Enter', { key: 'Enter' });
      expect(s.clanFight.keys).toEqual([]);
      expect(e.prevented).toBe(false);
    });
  });

  describe('while only the challenge pill is up', () => {
    const pill = () => ({ clanFight: fightSheet('challenge'), prompt: { id: 'x' } });

    it('E is Fight! and Q is Back off, before E\'s own interact', () => {
      const s = pill();
      const { press, calls } = setup({ session: s });
      press('KeyE', { key: 'e' });
      press('KeyQ', { key: 'q' });
      expect(s.clanFight.keys).toEqual(['e', 'q']);
      expect(calls).toEqual([]); // the prompt's interact did not also fire
    });

    it('a held E, or a key typed into a box, does not answer it', () => {
      const s = pill();
      const held = setup({ session: s });
      held.press('KeyE', { key: 'e', repeat: true });
      const boxed = setup({ session: s, typing: true });
      boxed.press('KeyQ', { key: 'q' });
      expect(s.clanFight.keys).toEqual([]);
    });

    it('every other key behaves as normal', () => {
      const s = pill();
      const { press, calls } = setup({ session: { ...s, cameraMode: false, freezeTime: 0 } });
      press('Space', { key: ' ' });
      expect(calls).toEqual(['pounce']);
    });
  });

  describe('the walk\'s own keys', () => {
    const walking = (more = {}) => ({ cameraMode: false, freezeTime: 0, prompt: null, ...more });

    it('E interacts with the prompt, once per press, only while engaged', () => {
      const s = walking({ prompt: { id: 'door' } });
      const a = setup({ session: s });
      a.press('KeyE', { key: 'e' });
      expect(a.calls).toEqual([['interact', s]]);
      const held = setup({ session: s });
      held.press('KeyE', { key: 'e', repeat: true });
      const paused = setup({ session: s, engaged: false });
      paused.press('KeyE', { key: 'e' });
      expect(held.calls).toEqual([]);
      expect(paused.calls).toEqual([]);
    });

    it('V meows, once per press', () => {
      const a = setup({ session: walking() });
      a.press('KeyV');
      a.press('KeyV', { repeat: true });
      expect(a.calls).toEqual(['meow']);
    });

    it('Space pounces or climbs unless the camera is up, time is frozen, or the key is held', () => {
      const run = (s, extra = {}, engaged = true) => { const t = setup({ session: s, engaged }); t.press('Space', extra); return t.calls; };
      expect(run(walking())).toEqual(['pounce']);
      expect(run(walking({ cameraMode: true }))).toEqual([]);
      expect(run(walking({ freezeTime: 0.5 }))).toEqual([]);
      expect(run(walking(), { repeat: true })).toEqual([]);
      expect(run(walking(), {}, false)).toEqual([]);
    });

    it('C toggles the photo camera, only during a walk', () => {
      const walk = setup({ session: walking() });
      walk.press('KeyC');
      expect(walk.calls).toEqual(['camera']);
      const none = setup({ session: null });
      none.press('KeyC');
      expect(none.calls).toEqual([]);
    });

    it('a held C toggles the camera once, not on every key repeat', () => {
      const held = setup({ session: walking() });
      held.press('KeyC');
      held.press('KeyC', { repeat: true });
      held.press('KeyC', { repeat: true });
      expect(held.calls).toEqual(['camera']);
    });

    it('M flips the one muted setting, redraws, and moves the pause card\'s Sound switch', () => {
      const sw = { checked: true };
      const t = setup({ session: walking(), swatch: sw });
      t.press('KeyM');
      expect(t.data.muted).toBe(true);
      expect(t.calls).toEqual(['apply', 'refresh']);
      expect(sw.checked).toBe(false);
      expect(t.toasts).toEqual(['Sound off 🔇']);
      t.press('KeyM');
      expect(t.data.muted).toBe(false);
      expect(sw.checked).toBe(true);
      expect(t.toasts.at(-1)).toBe('Sound on 🔊');
    });

    it('M typed into a home-base box is not a hotkey', () => {
      const t = setup({ session: walking(), typing: true });
      t.press('KeyM');
      expect(t.data.muted).toBe(false);
      expect(t.calls).toEqual([]);
    });

    it('+ and = zoom in, - zooms out (by character, then by key position); the page does not zoom too', () => {
      const t = setup({ session: walking() });
      const plus = t.press('Equal', { key: '+' });
      t.press('Minus', { key: '-' });
      t.press('NumpadAdd', { key: 'Unidentified' });
      expect(t.calls).toEqual([['zoom', -1], ['zoom', 1], ['zoom', -1]]);
      expect(plus.prevented).toBe(true);
    });

    it('a held zoom key does not run through the steps, and typing never zooms', () => {
      const held = setup({ session: walking() });
      const e = held.press('Equal', { key: '+', repeat: true });
      expect(held.calls).toEqual([]);
      expect(e.prevented).toBe(true);
      const typed = setup({ session: walking(), typing: true });
      typed.press('Equal', { key: '+' });
      expect(typed.calls).toEqual([]);
    });

    it('T says once a walk that yarn is not thrown any more, for her first few walks', () => {
      const s = walking();
      const t = setup({ session: s });
      t.press('KeyT');
      t.press('KeyT');
      expect(t.hints.tkey).toBe(1);
      expect(t.toasts).toHaveLength(1);
      expect(s.tKeyTold).toBe(true);
    });
  });

  describe('the chat keys', () => {
    it('a digit says its phrase, in a walk together only', () => {
      const sent = [];
      const together = { cameraMode: false, freezeTime: 0, net: { id: 1 }, sendPhrase: (id) => sent.push(id) };
      setup({ session: together }).press('Digit1');
      expect(sent).toEqual([phraseIdForDigit('Digit1')]);
      const alone = { cameraMode: false, freezeTime: 0, net: null, sendPhrase: (id) => sent.push(id) };
      setup({ session: alone }).press('Digit1');
      expect(sent).toHaveLength(1);
    });

    it('Enter opens the wheel in a room, Escape closes it, and typing in a box does neither', () => {
      const log = [];
      const wheel = { openFromKeyboard: () => log.push('open'), closeFromKeyboard: () => log.push('close') };
      const room = { cameraMode: false, freezeTime: 0, net: { id: 1 }, chatWheel: wheel };
      const t = setup({ session: room });
      t.press('Enter');
      t.press('Escape');
      expect(log).toEqual(['open', 'close']);
      const boxed = setup({ session: room, typing: true });
      boxed.press('Enter');
      boxed.press('Escape');
      expect(log).toEqual(['open', 'close']);
      const solo = setup({ session: { ...room, net: null } });
      solo.press('Enter');
      expect(log).toEqual(['open', 'close']);
    });
  });

  it('with no walk, keys do nothing but M', () => {
    const t = setup({ session: null });
    for (const code of ['KeyE', 'KeyV', 'Space', 'KeyC', 'KeyT', 'Digit1', 'Enter']) t.press(code);
    expect(t.calls).toEqual([]);
    t.press('KeyM');
    expect(t.data.muted).toBe(true);
  });
});
