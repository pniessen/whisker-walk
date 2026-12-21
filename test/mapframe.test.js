// Change place opened before the sheet kit (the map's pan) has landed: the map is framed round today's place by start-up
// code (ui/mapframe.js), and the pan, when it arrives, keeps that framing.
import { describe, it, expect } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { worldMapModel, tapTargets, focusOf } from '../src/worldmap.js';
import { WORLD_VIEW } from '../src/ui/territorymap.js';
import { frameMap, viewBoxAttr } from '../src/ui/mapframe.js';
import { attachMapPan } from '../src/ui/mappan.js';
import { nudge, wordScale }from '../src/ui/mapnames.js';

const save = { edition: 'canon', points: 0, walks: { neighborhood: 0, park: 0, seaside: 0, den: 0, docks: 0, woods: 0 },
  unlocked: { cats: ['tabby'], accessories: [], areas: ['neighborhood'] }, equipped: { cat: 'tabby' }, area: 'neighborhood' };
const model = worldMapModel(save, CATALOG);
const targets = tapTargets(model);
const focus = focusOf(model);

function fakeFrame(width = 390, height = 560) {
  const svg = { attrs: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width, height }), setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() {}, removeEventListener() {} };
  return { svg, frame: { querySelector: (s) => (s === 'svg.world-map' ? svg : null), addEventListener() {}, removeEventListener() {} } };
}
const whole = viewBoxAttr(WORLD_VIEW);

describe('a map opened before the kit has landed', () => {
  it('is framed on today’s place, not the whole world, and stays the same when the kit lands', () => {
    const { svg, frame } = fakeFrame();
    const view = frameMap(frame, WORLD_VIEW, targets, focus, null);
    const before = svg.attrs.viewBox;
    expect(before).not.toBe(whole);
    expect(view.w).toBeLessThan(WORLD_VIEW.w);
    const pan = attachMapPan(frame, { world: WORLD_VIEW, targets, focus, view });
    expect(svg.attrs.viewBox).toBe(before);
    expect(pan.view).toEqual(view);
  });

  it('matches what the pan would have framed itself, so nothing jumps', () => {
    const early = fakeFrame();
    frameMap(early.frame, WORLD_VIEW, targets, focus, null);
    const late = fakeFrame();
    attachMapPan(late.frame, { world: WORLD_VIEW, targets, focus });
    expect(early.svg.attrs.viewBox).toBe(late.svg.attrs.viewBox);
  });

  it('on an upright phone shows no empty sky, with today’s place in view', () => {
    const { frame } = fakeFrame(362, 600);
    const v = frameMap(frame, WORLD_VIEW, targets, focus, null);
    // (the bigger world no longer fits a phone's height at the 44 px floor: the view keeps below the sky's lower edge, inside the world)
    expect(v.y).toBeGreaterThanOrEqual(-45 - 1e-6);
    expect(v.y + v.h).toBeLessThanOrEqual(WORLD_VIEW.y + WORLD_VIEW.h + 1e-6);
    expect(focus[1]).toBeGreaterThan(v.y);
    expect(focus[1]).toBeLessThan(v.y + v.h);
    expect(focus[0]).toBeGreaterThan(v.x);
    expect(focus[0]).toBeLessThan(v.x + v.w);
  });

  it('keeps a name inside the screen: nudged in from a side edge, hidden when its place is off-screen', () => {
    const view = { x: 100, w: 600 };
    expect(nudge({ x: 300, width: 200 }, view)).toBe(0);
    expect(nudge({ x: 40, width: 200 }, view)).toBe(66);
    expect(nudge({ x: 560, width: 200 }, view)).toBe(-66);
    expect(nudge({ x: -150, width: 200 }, view)).toBeNull();
  });

  it('keeps a phone’s words at the floor’s size on screen when it is zoomed in, never bigger than drawn', () => {
    expect(wordScale(362, 362 / 0.62, 0.48)).toBeCloseTo(0.48 / 0.62, 9);
    expect(wordScale(362, 362 / 0.48, 0.48)).toBe(1);
    expect(wordScale(900, 900 / 2, 0.48)).toBe(1);
  });

  it('keeps a view she already has, and does nothing for a map with no size', () => {
    const { svg, frame } = fakeFrame();
    const v = { x: 100, y: 0, w: 390 * 2, h: 560 * 2 };
    expect(frameMap(frame, WORLD_VIEW, targets, focus, v)).toEqual(v);
    expect(svg.attrs.viewBox).toBe(viewBoxAttr(v));
    expect(frameMap(fakeFrame(0, 0).frame, WORLD_VIEW, targets, focus, null)).toBeNull();
    expect(frameMap(null, WORLD_VIEW, targets, focus, null)).toBeNull();
  });
});
