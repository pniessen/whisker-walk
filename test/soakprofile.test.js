import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { PROFILES, profileSettings } from '../scripts/soak/profiles.mjs';
import { parseSoakArgs } from '../scripts/soak/args.mjs';
import { seedSettings } from '../scripts/soak/save.mjs';
import { createTouchState, touchCommands } from '../scripts/soak/touch.mjs';
import { botModules, injectedSource, pageUrl } from '../scripts/soak.mjs';
import { sanitizeProfile, startRungFor } from '../src/render/deviceprofile.js';

describe('profiles', () => {
  it('has desk, ipad7, phone and tv', () => {
    expect(Object.keys(PROFILES).sort()).toEqual(['desk', 'ipad7', 'phone', 'tv']);
    expect(profileSettings({ profile: 'ipad7', size: '1280x720' })).toMatchObject({ w: 1080, h: 810, scale: 2, mobile: true, touch: true });
    expect(profileSettings({ profile: 'phone', size: '1280x720' })).toMatchObject({ w: 852, h: 393, scale: 3 });
    expect(profileSettings({ profile: 'desk', size: '1280x720' })).toMatchObject({ w: 1280, h: 720, touch: false, bridge: null });
    expect(profileSettings({ profile: 'tv', size: '1280x720' })).toMatchObject({ w: 1920, h: 1080 });
    expect(profileSettings({ profile: 'ipad7', size: '800x600' })).toMatchObject({ w: 800, h: 600 });
  });
  it('the ipad7 bridge is accepted by the game\'s own sanitiser', () => {
    expect(sanitizeProfile(PROFILES.ipad7.bridge)).toMatchObject({ model: 'iPad7,11', memoryGB: 2.9 });
    expect(sanitizeProfile(PROFILES.phone.bridge)).not.toBeNull();
  });
});

describe('real-play settings', () => {
  it('audio on seeds an unmuted game, off keeps the old muted one', () => {
    expect(seedSettings({ tv: 0, couch: 0 })).toMatchObject({ muted: false, volume: 0.8, musicVolume: 0.5 });
    expect(seedSettings({ tv: 0, couch: 0, audio: 'off' })).toMatchObject({ muted: true, volume: 0, musicVolume: 0 });
  });
  it('the page url carries rung and split', () => {
    expect(pageUrl('http://127.0.0.1:1/whisker-walk/', { tv: 0, couch: 0, rung: 7, split: 1 })).toBe('http://127.0.0.1:1/whisker-walk/?soak=1&perf=1&tv=0&coop=0&rung=7&split=1');
    expect(pageUrl('http://x/', { tv: 0, couch: 0, rung: null, split: 0 })).toBe('http://x/?soak=1&perf=1&tv=0&coop=0');
  });
  it('the injected script plants the bridge for ipad7 only, and joins every bot module before the core', () => {
    const ipad = injectedSource(parseSoakArgs(['--profile', 'ipad7'], 'linux'));
    const desk = injectedSource(parseSoakArgs([], 'linux'));
    expect(ipad).toContain('__whiskerDevice');
    expect(ipad).toContain('iPad7,11');
    expect(desk).not.toContain('__whiskerDevice');
    expect(botModules().length).toBeGreaterThanOrEqual(3);
    expect(ipad.indexOf('__soakMods')).toBeLessThan(ipad.indexOf('const cfg = window.__SOAK_CFG'));
    expect(ipad).toContain('"touchCdp":true');
    expect(desk).toContain('"touchCdp":false');
  });
  it('the page fault module is on for the stuck and lose plants even with no --faults list', () => {
    for (const plant of ['stuck', 'lose']) expect(injectedSource(parseSoakArgs(['--plant', plant], 'linux'))).toContain('"faults":true');
    expect(injectedSource(parseSoakArgs(['--plant', 'throw'], 'linux'))).toContain('"faults":false');
  });
  it('the whole injected script is valid JavaScript', () => {
    expect(() => new vm.Script(injectedSource(parseSoakArgs(['--profile', 'phone'], 'linux')))).not.toThrow();
  });
});

describe('the bridge makes the game pick rung 7 itself', () => {
  it('iPad7,11 with 2.9 GB', () => {
    expect(startRungFor(sanitizeProfile(PROFILES.ipad7.bridge))).toBe(7);
  });
});

describe('touch commands', () => {
  it('start, move, end for one finger', () => {
    const st = createTouchState();
    expect(touchCommands(st, { type: 'start', id: 1, x: 10, y: 20 })).toEqual([{ type: 'touchStart', touchPoints: [{ id: 1, x: 10, y: 20 }] }]);
    expect(touchCommands(st, { type: 'move', id: 1, x: 30, y: 20 })[0].type).toBe('touchMove');
    expect(touchCommands(st, { type: 'end', id: 1 })).toEqual([{ type: 'touchEnd', touchPoints: [] }]);
    expect(touchCommands(st, { type: 'move', id: 1, x: 1, y: 1 })).toEqual([]);
  });
  it('lifting one of two fingers puts the other down again', () => {
    const st = createTouchState();
    touchCommands(st, { type: 'start', id: 1, x: 10, y: 10 });
    expect(touchCommands(st, { type: 'start', id: 2, x: 90, y: 90 })[0].touchPoints).toHaveLength(2);
    const out = touchCommands(st, { type: 'end', id: 2 });
    expect(out.map((c) => c.type)).toEqual(['touchEnd', 'touchStart']);
    expect(out[1].touchPoints).toEqual([{ id: 1, x: 10, y: 10 }]);
  });
});
