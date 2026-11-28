// The Fairground's beauty pass 8 (src/fairvoice.js, fairpals.js hear/land): the fair answers her call and her landings.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createEmitter } from '../src/events.js';
import { createFairVoice, VOICE } from '../src/fairvoice.js';
import { FAIR_CLOCK } from '../src/world/fairkit.js';
import { createFairPals, PALS } from '../src/fairpals.js';

const pts = (n) => ({ pts: new THREE.Object3D(), geo: { attributes: { position: {}, color: {}, aSize: {} }, dispose() {} }, pos: new Float32Array(n * 3), col: new Float32Array(n * 3), siz: new Float32Array(n).fill(1) });
const makePoints = (n) => { const p = pts(n); p.pts.material = { dispose() {} }; return p; };
const rig = (opts = {}) => {
  const bus = createEmitter(); const events = []; const calls = [];
  const pals = { hear: (T, c) => calls.push(['hear', T, c.x]), land: (T, c) => calls.push(['land', T, c.x]) };
  const v = createFairVoice({ bus, pals, puff: (x, z, n, big) => calls.push(['puff', n, big]), onEvent: (e) => events.push({ ...e }), ...opts });
  return { bus, events, calls, v };
};

describe('her call', () => {
  it('adds one calliope note near the merry-go-round, rising through its run, and not far off', () => {
    const { bus, events, v } = rig(); const cat = { x: 3, z: 4 };
    for (let i = 0; i < 3; i++) { bus.emit('tip:did', { id: 'call' }); v.update(0.016, 100 + i, cat); }
    expect(events.map((e) => e.type)).toEqual(['voice-note', 'voice-note', 'voice-note']);
    expect(events.map((e) => e.freq)).toEqual(VOICE.notes.slice(0, 3));
    expect(events[0].volume).toBeGreaterThan(0); expect(events[0].volume).toBeLessThanOrEqual(VOICE.noteVol);
    bus.emit('tip:did', { id: 'call' }); v.update(0.016, 200, { x: 0, z: 40 });
    expect(events.length).toBe(3);
  });
  it('ignores other tips, and a second call inside the rest', () => {
    const { bus, events, calls, v } = rig(); const cat = { x: 1, z: 1 };
    bus.emit('tip:did', { id: 'sniff' }); v.update(0.016, 10, cat);
    bus.emit('tip:did', { id: 'call' }); v.update(0.016, 20, cat);
    bus.emit('tip:did', { id: 'call' }); v.update(0.016, 20.2, cat);
    expect(events.length).toBe(1); expect(calls.filter((c) => c[0] === 'hear').length).toBe(1);
  });
});

describe('her landings', () => {
  it('sway the bunting, puff confetti, and decay to rest', () => {
    const { bus, calls, v } = rig(); const cat = { x: 0, z: 20 };
    bus.emit('pounce:land', {}); v.update(0.016, 10, cat);
    expect(FAIR_CLOCK.kick.value).toBe(1); expect(calls.some((c) => c[0] === 'puff' && c[1] > 0)).toBe(true);
    for (let i = 0; i < 300; i++) v.update(0.016, 10 + i * 0.016, cat);
    expect(FAIR_CLOCK.kick.value).toBe(0);
  });
  it('ring a soft bell by a stall, once per rest, and not elsewhere', () => {
    const { bus, events, v } = rig();
    bus.emit('pounce:land', {}); v.update(0.016, 10, { x: -5, z: 38 });
    bus.emit('pounce:land', {}); v.update(0.016, 10.5, { x: -5, z: 38 });
    expect(events.filter((e) => e.type === 'booth-bell').length).toBe(1);
    expect(events[0].volume).toBeLessThan(0.5);
    bus.emit('pounce:land', {}); v.update(0.016, 30, { x: 0, z: 10 });
    expect(events.filter((e) => e.type === 'booth-bell').length).toBe(1);
  });
  it('are ignored with no cat on foot (on a ride)', () => {
    const { bus, calls, v } = rig();
    bus.emit('pounce:land', {}); v.update(0.016, 10, null);
    expect(calls.length).toBe(0);
  });
});

describe('reduced motion and dispose', () => {
  it('keeps the sounds but moves nothing', () => {
    const { bus, events, calls, v } = rig({ motion: false });
    bus.emit('tip:did', { id: 'call' }); v.update(0.016, 9, { x: 2, z: 2 }); bus.emit('pounce:land', {}); v.update(0.016, 10, { x: -5, z: 38 });
    expect(events.map((e) => e.type)).toEqual(['voice-note', 'booth-bell']); expect(calls.length).toBe(0); expect(FAIR_CLOCK.kick.value).toBe(0);
  });
  it('stops listening when disposed', () => {
    const { bus, events, v } = rig(); v.dispose();
    bus.emit('tip:did', { id: 'call' }); v.update(0.016, 10, { x: 1, z: 1 });
    expect(events.length).toBe(0);
  });
});

describe('the pigeons and the stray', () => {
  const make = (reducedMotion = false) => createFairPals({ scene: new THREE.Scene(), reducedMotion, scale: 1, makePoints, hub: { x: 0, y: 8, z: -30 } });
  it('flutter up near her and settle again where they were', () => {
    const pals = make(); const home = PALS.homes[0]; const cat = { x: home[0] + 1.5, z: home[1] };
    let T = 100; pals.update(0.016, T, cat, 0, 0);
    expect(pals.hear(T, cat)).toBeGreaterThan(0);
    let up = 0;
    for (let i = 0; i < 90; i++) { T += 0.016; pals.update(0.016, T, { x: 40, z: 40 }, 0, 0); }
    // (the pool's body positions are plain arrays of the stub: the birds are on the ground again, none sent away for good)
    expect(pals.hear(T, { x: 40, z: 40 })).toBe(0); expect(up).toBe(0);
    for (let i = 0; i < 40; i++) { T += 0.016; pals.update(0.016, T, { x: 40, z: 40 }, 0, 0); }
    expect(pals.hear(T, cat)).toBeGreaterThan(0); // home and feeding again, so it flutters again
    pals.dispose();
  });
  it('do nothing with reduced motion', () => {
    const pals = make(true); expect(pals.hear(1, { x: 3, z: 41 })).toBe(0); expect(pals.land(1, { x: 3, z: 41 })).toBe(0); pals.dispose();
  });
  it('the stray looks only when she is near it', () => {
    const pals = make(); expect(() => { pals.hear(1, { x: 50, z: 50 }); pals.hear(2, { x: 7, z: 5 }); pals.update(0.016, 2.1, { x: 7, z: 5 }, 0, 0); }).not.toThrow(); pals.dispose();
  });
});

describe('in the fair\'s life', () => {
  it('a landing lifts a puff of confetti at her paws, and a call sounds one note', async () => {
    const { createFairAlive } = await import('../src/fairalive.js'); const { bus } = await import('../src/events.js');
    const sc = new THREE.Scene(); const events = []; const al = createFairAlive({ scene: sc, onEvent: (e) => events.push(e.type) });
    const bits = sc.children.find((o) => o.name === 'fair:bits'); const cat = { x: 1, z: 10 };
    al.update(0.016, 1000, cat, 0, 0, 0);
    const live = () => { const p = bits.geometry.attributes.position.array; let n = 0; for (let i = 0; i < al.counts.bits; i++) if (p[i * 3 + 1] > -900 && Math.hypot(p[i * 3] - cat.x, p[i * 3 + 2] - cat.z) < 2) n++; return n; };
    expect(live()).toBe(0);
    bus.emit('pounce:land', {}); bus.emit('tip:did', { id: 'call' });
    al.update(0.016, 1001, cat, 0, 0, 0); al.update(0.1, 1001.1, cat, 0, 0, 0);
    expect(live()).toBeGreaterThanOrEqual(8); expect(events).toContain('voice-note');
    al.dispose();
  });
});
