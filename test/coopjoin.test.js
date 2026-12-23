// Joining is easy: any face button, shoulder or Start of a second pad; the menus keep their own pad; a browser's virtual copy of a
// pad never becomes cat two; and a press off the walk is answered and remembered.
import { describe, it, expect, afterEach } from 'vitest';
import { rig, pad, set, reset, find, newSession, coop } from './helpers/couchrig.js';
import { createPadHub } from '../src/coop/padhub.js';

afterEach(reset);
const hubWith = () => { const h = createPadHub(); h.step([pad(0, [2])]); h.step([pad(0), pad(1)]); return h; };
const open = { joinOpen: true };
const idle = (n) => { for (let i = 0; i < n; i++) coop.poll(1 / 60); }; // no walk: only the chunk's own frame runs

describe('joining', () => {
  it.each([0, 1, 2, 3, 4, 5, 6, 7, 9])('button %i on a second pad joins', (b) => {
    expect(hubWith().step([pad(0), pad(1, [b])], open).events).toContainEqual({ type: 'join', slot: 1 });
  });
  it('the joining press is swallowed', () => {
    const h = hubWith();
    h.step([pad(0), pad(1, [9])], open);
    expect(h.step([pad(0), pad(1, [9])], open).events).toEqual([]);
  });
  it('with nobody seated, a second pad pressing first does not take the menus pad', () => {
    const h = createPadHub();
    h.step([pad(0), pad(1, [0])], { joinOpen: true, keepDriver: true });
    expect(h.seats().map((s) => s?.index)).toEqual([0, 1]);
  });
  it('a copy that mirrors the seated pad never joins and is not counted, even while its button stays down', () => {
    const h = createPadHub();
    const frames = [[[0], [0]], [[0], [0]], [[], [0]], [[], []], [[2], [2]], [[], []]];
    for (const [a, b] of frames) expect(h.step([pad(0, a), pad(1, b)], open).events.filter((e) => e.type === 'join')).toEqual([]);
    expect(h.seats()[1]).toBeNull();
    expect(h.distinct([pad(0), pad(1)])).toHaveLength(1);
  });
  it('a copy one frame behind the real pad does not join either', () => {
    const h = hubWith();
    h.step([pad(0, [0]), pad(1)], open);
    expect(h.step([pad(0), pad(1, [0])], open).events).toEqual([]);
  });
  it('two real pads with one id join normally, also after pressing the same button at once', () => {
    const h = hubWith();
    h.step([pad(0, [0]), pad(1, [0])], open);
    h.step([pad(0), pad(1)], open);
    h.step([pad(0), pad(1)], open);
    expect(h.step([pad(0), pad(1, [0])], open).events).toContainEqual({ type: 'join', slot: 1 });
    expect(h.distinct([pad(0), pad(1)])).toHaveLength(2);
  });
});

describe('off the walk', () => {
  const pill = (r) => find(r.doc, 'coop-join');
  it('a press on the home screen is answered, and cat two arrives with the first walk', () => {
    const r = rig();
    r.setSession(null);
    r.player.setTouchEngaged(false);
    set(r, pad(0), pad(1)); idle(2);
    set(r, pad(0), pad(1, [0])); idle(2);
    expect(pill(r).hidden).toBe(false);
    expect(pill(r).innerHTML).toContain('The second controller is ready');
    expect(r.h.hub.seats().map((s) => s?.index)).toEqual([0, 1]);
    set(r, pad(0), pad(1)); idle(2);
    const s = newSession('neighborhood');
    r.player.setAvatar(s.cat, 3.5);
    r.setSession(s);
    r.player.setTouchEngaged(true); r.tick(4);
    expect(r.h.state.joined).toBe(true);
  });
  it('a solo place says so on the press', () => {
    const r = rig({ areaId: 'family' });
    set(r, pad(0), pad(1)); r.tick(2);
    set(r, pad(0), pad(1, [3])); r.tick(1);
    expect(pill(r).hidden).toBe(false);
    expect(pill(r).innerHTML).toContain('Two cats do not play here yet');
  });
  it('one pad alone on the home screen takes no seat', () => {
    const r = rig();
    r.setSession(null);
    set(r, pad(0, [0])); idle(2);
    expect(r.h.hub.seats()).toEqual([null, null]);
  });
});
