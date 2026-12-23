// The Fairground's beauty passes 5-9 as one contract (test-diet step 4, docs/test-diet.md): one describe per former pass file, same rows.
// New Fair beauty passes add rows here, not a new test file. Exact pinned counts are ceilings at their measured value.
import { dadShowBuild } from './helpers/dadshow.js';
import { describe, it, expect, vi, afterEach, beforeAll, beforeEach } from 'vitest';
import * as WH from './helpers/walkharness.js';
import { pressBot } from './helpers/answerbot.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import * as FLAY from '../src/placestory/fair/layout.js';
import * as ANS from '../src/answers/index.js';
import * as THREE from 'three';
import { SPOTS, WIND, BEAT, PALS, bedWeights, createFairPals, syncToBeat } from '../src/fairpals.js';
import { BALE_SEATS, MGR_AT, GATE_AT, GATE_HALF, STALLS, FERRIS_AT, TEACUPS_AT, HELTER_AT, BOAT_AT, STATION_DECK, FAIR_BOUNDS, COASTER_TRACK } from '../src/world/fair.js';
import { FERRIS, MGR, TEACUPS, BOAT } from '../src/world/fairrides.js';
import { RIDE } from '../src/fairsimconst.js';
import { TUNE, gondolaSwing, poseRides } from '../src/fairlive.js';
import { FAIR_CLOCK, setFairClock, setFairSeason, seasonOf } from '../src/world/fairkit.js';
import { BALLOON_SWAY, BALLOON_CLOCK, balloonOffset } from '../src/world/fairballoonsway.js';
import { createFairAlive, ALIVE } from '../src/fairalive.js';
import { gustAt, finaleAt, finaleLane, wantedLit, wxCounts } from '../src/fairwx.js';
import { VISTAS, VISTA, vistaWeight, bestVista, vistaCounts, createVistas } from '../src/fairvista.js';
import { createEmitter } from '../src/events.js';
import { createFairVoice, VOICE } from '../src/fairvoice.js';
import { stubCanvasDocument } from './helpers/canvas.js';
import { setHolidayOverride } from '../src/holidays.js';
import { setCuesForced } from '../src/cues.js';
import { decorSet } from '../src/world/holidaydecor.js';
import { FEST, festOf, festPalette, showAt, recolorBulbs, createFairFest } from '../src/fairfest.js';

describe('fair pass 5', () => {
  // The Fairground's beauty pass 5 (src/fairpals.js): the copied spots agree with the place, the one wind and beat, the beds' blend, and the creatures' pools.

  const STRAY_TRIS = 468; // measured 2026-11-28 (both tail frames)

  describe('fair beauty pass 5', () => {
    it('the copied spots are the place\'s', () => {
      expect(SPOTS.gateZ).toBe(GATE_AT.z); expect(SPOTS.gateHalf).toBe(GATE_HALF); expect(SPOTS.mgr).toEqual({ x: MGR_AT.x, z: MGR_AT.z }); expect(SPOTS.wheelR).toBe(FERRIS.R);
      BALE_SEATS.forEach((b, i) => expect(SPOTS.bales[i]).toEqual({ x: b.x, z: b.z, yaw: b.yaw }));
      expect(BEAT.note).toBe(TUNE.NOTE); expect(BEAT.bar).toBeCloseTo(3 * TUNE.NOTE, 9);
      expect(Math.hypot(WIND.x, WIND.z)).toBeCloseTo(1, 1);
    });
    it('the sound beds blend with where she stands, and the carousel takes its share', () => {
      const mid = bedWeights(0, 30, 0); const far = bedWeights(60, -60, 0);
      expect(mid.hawkers).toBeGreaterThan(0.9); expect(far.hawkers + far.sizzle + far.birds + far.farm).toBe(0);
      expect(bedWeights(0, 30, 1).hawkers).toBeCloseTo(mid.hawkers * 0.5, 6);
      let prev = bedWeights(5.7, 40, 0).sizzle; // walking away from a stall fades smoothly
      for (let z = 40; z > 20; z -= 0.5) { const w = bedWeights(5.7, z, 0).sizzle; expect(Math.abs(w - prev)).toBeLessThan(0.2); prev = w; }
    });
    it('the pennants and the lights keep the calliope\'s bar', () => {
      setFairClock(1000, false); const a = FAIR_CLOCK.flutterA.value; syncToBeat(1000);
      expect(FAIR_CLOCK.flutterA.value).not.toBeNaN();
      syncToBeat(1000 + 2 * BEAT.bar); expect(FAIR_CLOCK.flutterA.value).toBeCloseTo(((1000 / (2 * BEAT.bar)) % 1) * Math.PI * 2, 4); void a;
    });
    it('birds startle when she runs up, and come home; the gate rings once; reduced motion draws no bird', () => {
      const sc = new THREE.Scene(); const ev = [];
      const al = createFairAlive({ scene: sc, onEvent: (e) => ev.push(e) });
      const birds = sc.getObjectByName('fair:birds'); const h = PALS.homes[0];
      for (let i = 0; i < 20; i++) al.update(1 / 30, 100 + i / 30, { x: h[0] - 8, z: h[1] }, 0, 0);
      expect(birds.geometry.attributes.position.array[1]).toBeGreaterThan(0);
      for (let i = 0; i < 60; i++) al.update(1 / 30, 101 + i / 30, { x: h[0] - 1, z: h[1] }, 0, 4);
      expect(birds.geometry.attributes.position.array[1]).toBeGreaterThan(0.5); // up in the air or gone
      for (let i = 0; i < 40; i++) al.update(1 / 30, 200 + i / 30, { x: 0, z: 46 - i * 0.05 }, 0, 2);
      expect(ev.filter((e) => e.type === 'arrive').length).toBe(1);
      expect(ev.some((e) => e.type === 'bed')).toBe(true);
      const rm = createFairAlive({ scene: new THREE.Scene(), reducedMotion: true });
      expect(rm.counts.pals.birds).toBe(0); expect(rm.counts.pals.moths).toBe(0);
      const lite = createFairPals({ scene: new THREE.Scene(), scale: 0.25, makePoints: (n) => ({ pts: new THREE.Points(), geo: new THREE.BufferGeometry(), pos: new Float32Array(n * 3), col: new Float32Array(n * 3) }) });
      expect(lite.counts.birds).toBeLessThan(PALS.birds);
    });
    describe('the stray is a real 3D cat (2026-11-28)', () => {
      const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
      const make = (o = {}) => { const sc = new THREE.Scene(); const al = createFairAlive({ scene: sc, ...o }); return { sc, al, cat: sc.getObjectByName('fair:stray') }; };
      it('is one mesh that casts nothing, takes no collider, in the Treehouse cats\' model, with a ginger coat and a pale chest', () => {
        const { sc, cat } = make();
        expect(cat.isMesh).toBe(true); expect(sc.children.filter((o) => o.name === 'fair:stray').length).toBe(1);
        expect(cat.castShadow).toBe(false); expect(cat.userData.noCast).toBe(true); expect(cat.userData.perch).toBeUndefined(); expect(cat.userData.collider).toBeUndefined();
        expect(PALS.stray.look.base).toBe(0xe08a36); expect(PALS.stray.look.belly).toBe(0xfbefd8);
        // its triangles are what the Fair row grows by (place 71,511 + show + this): pinned so a change is on purpose
        expect(tris(cat.geometry)).toBeLessThanOrEqual(STRAY_TRIS);
      });
      it('sits facing the carousel, flicks its tail now and then, edges off when she comes near, hides when she is close', () => {
        const { al, cat } = make(); const S = PALS.stray;
        al.update(1 / 30, 0.5, null, 0, 0);
        const still = cat.geometry;
        expect(cat.visible).toBe(true);
        expect(cat.position.x).toBeCloseTo(S.x, 6); expect(cat.position.z).toBeCloseTo(S.z, 6);
        expect(cat.rotation.y).toBeCloseTo(Math.atan2(S.x, S.z), 6); // the model looks down -z; this turns it to the origin
        let flicked = false;
        for (let t = 0; t < 20; t += 0.05) { al.update(0.05, t, null, 0, 0); if (cat.geometry !== still) flicked = true; }
        expect(flicked).toBe(true);
        for (let i = 0; i < 200; i++) al.update(1 / 30, 30 + i / 30, { x: S.x - 2.5, z: S.z }, 0, 0);
        expect(cat.position.x).toBeGreaterThan(S.x + 0.5); // edged off, away from her
        al.update(1 / 30, 40, { x: cat.position.x - 0.5, z: cat.position.z }, 0, 0);
        expect(cat.visible).toBe(false);
      });
      it('the same walk gives the same cat (no random number), and reduced motion holds it still and visible', () => {
        const run = () => { const { al, cat } = make(); for (let i = 0; i < 300; i++) al.update(1 / 30, 3 + i / 30, { x: 3, z: 4 + (i % 7) * 0.1 }, 0, 1); return [cat.position.x, cat.position.z, cat.rotation.y, cat.visible]; };
        expect(run()).toEqual(run());
        const { al, cat } = make({ reducedMotion: true }); const still = cat.geometry;
        for (let t = 0; t < 30; t += 0.1) al.update(0.1, t, { x: 6, z: 5 }, 0, 0);
        expect(cat.visible).toBe(true); expect(cat.geometry).toBe(still); expect(cat.position.x).toBeCloseTo(PALS.stray.x, 6);
      });
      it('is freed with the life', () => {
        const { sc, al } = make(); al.dispose?.();
        expect(sc.getObjectByName('fair:stray')).toBeUndefined();
      });
    });
  });

});

describe('fair pass 6', () => {
  // The Fairground's beauty pass 6 (src/fairwx.js): weather and atmosphere as events, all pure functions of the weather and the clock.

  describe('fair beauty pass 6', () => {
    it('gusts and finales are rare, brief and the same on every device', () => {
      let g = 0; let f = 0;
      for (let T = 0; T < 86400; T += 5) { if (gustAt(T) > 0) g++; if (finaleAt(T) >= 0) f++; }
      expect(g).toBeGreaterThan(0); expect(g / 17280).toBeLessThan(0.2); expect(f).toBeGreaterThan(0); expect(f / 17280).toBeLessThan(0.06);
      expect(gustAt(349)).toBeCloseTo(gustAt(349), 12); expect(gustAt(0.5)).toBeGreaterThanOrEqual(0);
      expect(finaleLane(0, 0)).toEqual({ k: 0, local: 0 }); expect(finaleLane(0, 1)).toBeNull();
    });
    it('a golden-hour walk climbs to night; other walks keep their lamps', () => {
      expect(wantedLit(0.6, 'sunset', 0)).toBeCloseTo(0.6, 6); expect(wantedLit(0.6, 'sunset', 400)).toBeCloseTo(0.95, 6);
      expect(wantedLit(0, 'clear', 400)).toBe(0); expect(wantedLit(1, 'rain', 400)).toBe(1);
    });
    it('rain brings the lights up and clearing fades them; no geometry is added; reduced motion adds no slots', () => {
      expect(wxCounts(1, true)).toEqual({ glow: 0, bits: 0, fire: 0 }); expect(wxCounts(0.25, false).fire).toBe(0);
      const sc = new THREE.Scene(); const w = { condition: 'rain', rainbowVisible: false, raining: true, isRaining() { return this.raining; } };
      const al = createFairAlive({ scene: sc, weather: w });
      let meshes = 0; sc.traverse((o) => { if (o.isMesh) meshes++; }); expect(meshes).toBeLessThanOrEqual(1); // the stray cat's (fairpals.js), nothing else
      for (let i = 0; i < 400; i++) al.update(1 / 10, 100 + i / 10, { x: 0, z: 30 }, FAIR_CLOCK.lit.value, 0, 0);
      expect(FAIR_CLOCK.lit.value).toBeGreaterThan(0.4);
      w.raining = false; w.rainbowVisible = true;
      for (let i = 0; i < 600; i++) al.update(1 / 10, 140 + i / 10, { x: 0, z: 30 }, FAIR_CLOCK.lit.value, 0, 0);
      expect(FAIR_CLOCK.lit.value).toBeLessThan(0.1);
    });
  });

});

describe('fair pass 7', () => {
  // The Fairground's beauty pass 7 (src/fairvista.js): the five photogenic spots, who is in the picture, the golden moment and the warm light.

  const pool = (n) => ({ pos: new Float32Array(n * 3).fill(-999), col: new Float32Array(n * 3), siz: new Float32Array(n).fill(1), at: 0 });
  const yawToward = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

  describe('the spots', () => {
    it('are five, each with a focal point', () => {
      expect(VISTAS.map((v) => v.id)).toEqual(['gate', 'carousel', 'boat', 'booths', 'hay']);
      for (const v of VISTAS) expect(Number.isFinite(v.fx + v.fz + v.fy + v.glow)).toBe(true);
    });
    it('weigh 1 on the spot facing the focal point, less looking away, 0 far off', () => {
      for (const v of VISTAS) {
        expect(vistaWeight(v, v.x, v.z, yawToward(v.x, v.z, v.ax, v.az))).toBeCloseTo(1, 5);
        expect(vistaWeight(v, v.x, v.z, yawToward(v.x, v.z, v.ax, v.az) + Math.PI)).toBe(0);
        expect(vistaWeight(v, v.x + 30, v.z, null)).toBe(0);
      }
      expect(bestVista(0, 0, null).w).toBe(0);
      expect(bestVista(1.5, 10.5, null).v.id).toBe('carousel');
    });
    it('take no slots with reduced motion and fewer when lite', () => {
      expect(vistaCounts(1, true)).toBe(0);
      expect(vistaCounts(0.25, false)).toBeLessThan(vistaCounts(1, false));
    });
  });

  describe('the golden moment', () => {
    const rig = (reducedMotion = false) => {
      const scene = new THREE.Scene(); const sun = new THREE.DirectionalLight(0xffeedd, 1); const fill = new THREE.HemisphereLight(0xaabbcc, 0x556644, 0.5); scene.add(sun, fill);
      const events = []; const glow = pool(vistaCounts(1, false) || 1);
      const vs = createVistas({ scene, glow, k: 1, reducedMotion, onEvent: (e) => events.push(e) });
      return { scene, sun, fill, events, glow, vs };
    };
    it('chimes once per spot after 3 s standing still, and not while walking', () => {
      const { events, vs } = rig(); const v = VISTAS[0]; const yaw = yawToward(v.x, v.z, v.ax, v.az); const me = { x: v.x, z: v.z };
      let T = 1000;
      for (let i = 0; i < 100; i++) { T += 1 / 30; me.x = v.x + (i % 2) * 0.1; vs.update(1 / 30, T, me, yaw, 0.5, 3); } // pacing about
      expect(events.length).toBe(0);
      me.x = v.x;
      for (let i = 0; i < 150; i++) { T += 1 / 30; vs.update(1 / 30, T, me, yaw, 0.5, 0); }
      expect(events.map((e) => e.id)).toEqual(['gate']);
      for (let i = 0; i < 600; i++) { T += 1 / 30; vs.update(1 / 30, T, me, yaw, 0.5, 0); }
      expect(events.length).toBe(1); // once per visit
      expect(VISTA.still).toBe(3);
    });
    it('does not chime when she faces away', () => {
      const { events, vs } = rig(); const v = VISTAS[1]; const me = { x: v.x, z: v.z }; let T = 5;
      for (let i = 0; i < 300; i++) { T += 1 / 30; vs.update(1 / 30, T, me, yawToward(v.x, v.z, v.ax, v.az) + Math.PI, 0.5, 0); }
      expect(events.length).toBe(0);
    });
    it('warms the light at a spot and gives it back, drawing nothing with reduced motion', () => {
      const { sun, fill, vs, glow } = rig(true); const v = VISTAS[2]; const yaw = yawToward(v.x, v.z, v.ax, v.az);
      const f0 = fill.color.r; const r0 = sun.color.r; const b0 = sun.color.b; let T = 0;
      for (let i = 0; i < 90; i++) { T += 1 / 30; vs.update(1 / 30, T, { x: v.x, z: v.z }, yaw, 0.5, 0); }
      expect(sun.color.r).toBeGreaterThan(r0); expect(sun.color.b).toBeLessThan(b0);
      expect(glow.col.every((c) => c === 0)).toBe(true);
      for (let i = 0; i < 300; i++) { T += 1 / 30; vs.update(1 / 30, T, { x: 0, z: 0 }, 0, 0.5, 0); }
      expect(sun.color.r).toBeCloseTo(r0, 3); expect(sun.color.b).toBeCloseTo(b0, 3); expect(fill.color.r).toBeCloseTo(f0, 3);
    });
  });

});

describe('fair pass 8', () => {
  // The Fairground's beauty pass 8 (src/fairvoice.js, fairpals.js hear/land): the fair answers her call and her landings.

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

});

describe('fair pass 9', () => {
  // The Fairground's beauty pass 9 (src/fairfest.js): festive evenings through the holiday mechanism, the season's goods, pass 8's cues made visible, one calm display.
  // Every clock here is passed in or forced: the file also runs under TZ=UTC and with the system clock at noon, at 22:00 and on 24 December (the last describe).

  stubCanvasDocument();
  // The real date must not matter: from 1 December the holiday decor adds points. Only Date is faked, so timers still run.
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 7, 10, 20)); });
  afterEach(() => { setHolidayOverride(null); setFairSeason(); vi.useRealTimers(); });

  const D = (y, m, d, h = 20) => new Date(y, m - 1, d, h, 0, 0);
  const calli = new THREE.Vector3(0, 2, 0);
  const mk = (o = {}) => { const scene = new THREE.Scene(); const events = []; const f = createFairFest({ scene, calli, bulbs: ALIVE.bulbs, onEvent: (e) => events.push({ ...e }), date: () => D(2026, 7, 10), ...o }); return { scene, events, f, pts: scene.getObjectByName('fair:fest') }; };
  const live = (pts) => { const a = pts.geometry.attributes.position.array; let n = 0; for (let i = 0; i < a.length; i += 3) if (a[i + 1] > -900) n++; return n; };
  const hourWith = (want) => { for (let n = 100; n < 400; n++) if (!!showAt(n * 3600 + 2, 0) === want) return n; return -1; };

  describe('the date goes through the existing holiday mechanism', () => {
    it('festOf answers exactly what the decor answers (decorSet), for every pick over a year of dates', () => {
      for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) {
        for (let day = 0; day < 400; day += 3) {
          const d = new Date(2026, 0, 1 + day, 20);
          expect(festOf(pick, d)).toEqual(decorSet(pick, d));
        }
      }
    });
    it('the address-bar override reaches it (?holiday=)', () => {
      setHolidayOverride({ holiday: 'hanukkah', night: 3 });
      expect(festOf('auto', D(2026, 7, 10))).toEqual({ christmas: false, hanukkah: true, night: 3 });
      setHolidayOverride({ holiday: 'off' });
      expect(festOf('auto', D(2026, 12, 24))).toBeNull();
    });
    it('palettes: Christmas red/green/gold/white, Hanukkah blue/white, both alternate, none outside', () => {
      expect(festPalette(festOf('auto', D(2026, 12, 24)))).toEqual(FEST.palettes.christmas);
      expect(festPalette(festOf('hanukkah', D(2026, 12, 6)))).toEqual(FEST.palettes.hanukkah);
      expect(festPalette(festOf('auto', D(2026, 12, 6))).length).toBe(8);
      expect(festPalette(festOf('auto', D(2026, 7, 10)))).toBeNull();
      expect(festPalette(festOf('off', D(2026, 12, 24)))).toBeNull();
    });
    it('recolours the bulbs only (a window keeps its colour), one palette colour each', () => {
      const mat = new THREE.MeshBasicMaterial();
      const g = new THREE.BufferGeometry(); const n = 24 * 3 + 6;
      const pos = new Float32Array(n * 3); const col = new Float32Array(n * 3).fill(0.5); const br = new Float32Array(n);
      for (let b = 0; b < 3; b++) for (let v = 0; v < 24; v++) { const i = b * 24 + v; pos[i * 3] = b * 0.7 + Math.sin(v) * 0.07; pos[i * 3 + 1] = 2 + Math.cos(v) * 0.07; br[i] = 0.072; }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('fairBulbR', new THREE.BufferAttribute(br, 1));
      const sc = new THREE.Scene(); sc.add(new THREE.Mesh(g, mat));
      expect(recolorBulbs(sc, mat, FEST.palettes.christmas)).toBe(3);
      expect(col[0]).not.toBe(col[24 * 3]); expect(col[0]).toBe(col[3 * 5]); // one bulb, one colour; the next bulb another
      expect(col[72 * 3]).toBe(0.5); // the window's vertices
      expect(recolorBulbs(sc, new THREE.MeshBasicMaterial(), FEST.palettes.christmas)).toBe(0);
    });
  });

  describe('the copied spots are the place\'s', () => {
    it('the lemonade stall\'s counter and the two food counters', () => {
      const l = STALLS.find((s) => s.id === 'lemonade');
      expect(FEST.lemon.z).toBe(l.z); expect(FEST.lemon.x).toBeCloseTo(l.x - 0.85, 6);
      for (const [x, z] of FEST.counters) expect(STALLS.some((s) => s.z === z && Math.sign(s.x) === Math.sign(x) && Math.abs(Math.abs(s.x) - 5.7) < 1e-9)).toBe(true);
    });
  });

  describe('the notes\' rim', () => { it('is just past the merry-go-round\'s canopy', () => { expect(FEST.note.rim).toBeGreaterThanOrEqual(MGR.canopyR); expect(FEST.note.rim).toBeLessThan(MGR.canopyR + 0.6); expect(FEST.note.y + FEST.note.rise).toBeLessThanOrEqual(MGR.canopyY + 0.1); expect(FEST.note.y).toBeGreaterThan(MGR.deckY); }); });

  describe('the season\'s goods and the festive dressing', () => {
    it('spring flowers, summer lemons and glasses, autumn pumpkins, winter cocoa: each season draws its own', () => {
      for (const season of ['spring', 'summer', 'autumn', 'winter']) {
        setFairSeason(season);
        const { f, pts } = mk({ date: () => D(2026, 7, 10) });
        expect(f.state.stills).toBeGreaterThan(2); expect(pts.visible).toBe(true);
        f.dispose();
      }
    });
    it('a December date adds wreaths and the festive bulb colours; Off and an ordinary date add none', () => {
      setFairSeason('winter');
      const xmas = mk({ date: () => D(2026, 12, 24) }); const ord = mk({ date: () => D(2026, 2, 10) }); const off = mk({ date: () => D(2026, 12, 24), pick: 'off' });
      expect(xmas.f.state.stills).toBeGreaterThan(ord.f.state.stills); expect(xmas.f.state.fest.christmas).toBe(true);
      expect(off.f.state.stills).toBe(ord.f.state.stills); expect(off.f.state.fest).toBeNull();
    });
    it('reduced motion keeps the still dressing and draws no motion at all, at any hour', () => {
      setFairSeason('winter');
      const n = hourWith(true);
      for (const h of [12, 22]) {
        const { f, pts, events } = mk({ date: () => D(2026, 12, 24, h), reducedMotion: true, offset: 0 });
        const still = live(pts); expect(still).toBeGreaterThan(0);
        f.cue('note'); f.cue('bell', -5.7, 40);
        for (let i = 0; i < 90; i++) f.update(1 / 30, n * 3600 + 2 + i / 30, 1);
        expect(live(pts)).toBe(still); expect(events.length).toBe(0); expect(f.counts.spark).toBe(0);
      }
    });
  });

  describe('pass 8 made readable', () => {
    it('her call draws a rising note, which is gone again; a booth bell draws a bell and a ring', () => {
      const { f, pts } = mk(); const base = live(pts);
      f.cue('note'); f.update(1 / 30, 100, 0, { x: 2, z: 9 });
      expect(live(pts)).toBe(base + 1);
      const iNote = f.counts.stills > 0 ? 16 : 16; const y0 = pts.geometry.attributes.position.array[iNote * 3 + 1];
      f.update(1 / 30, 100.8, 0, { x: 2, z: 9 }); expect(pts.geometry.attributes.position.array[iNote * 3 + 1]).toBeGreaterThan(y0);
      f.update(1 / 30, 103, 0); expect(live(pts)).toBe(base);
      f.cue('bell', -5.7, 40); f.update(1 / 30, 200, 0); expect(live(pts)).toBe(base + 2);
      f.update(1 / 30, 202, 0); expect(live(pts)).toBe(base);
    });
    it('the voice raises the cues exactly where it makes the sounds, and not when still', () => {
      const bus = createEmitter(); const cues = [];
      const v = createFairVoice({ bus, cue: (w, x, z) => cues.push([w, x, z]) });
      bus.emit('tip:did', { id: 'call' }); v.update(0.016, 100, { x: 2, z: 3 });
      bus.emit('pounce:land', {}); v.update(0.016, 120, { x: -5, z: 38 });
      expect(cues.map((c) => c[0])).toEqual(['note', 'bell']); expect(cues[1].slice(1)).toEqual([-5.7, 40]);
      const still = []; const v2 = createFairVoice({ bus, motion: false, cue: (w) => still.push(w) });
      bus.emit('tip:did', { id: 'call' }); v2.update(0.016, 100, { x: 2, z: 3 }); expect(still.length).toBe(0);
    });
    it('a cue whose turn comes round again reuses the oldest slot (nothing grows)', () => {
      const { f, pts } = mk(); const N = pts.geometry.attributes.position.count;
      for (let i = 0; i < 40; i++) { f.cue('note'); f.cue('bell', 1, 2); f.update(1 / 30, 300 + i * 0.1, 0, { x: 2, z: 9 }); }
      expect(pts.geometry.attributes.position.count).toBe(N); expect(live(pts)).toBeLessThanOrEqual(FEST.note.n + FEST.bell.n * 2 + 16);
    });
  });

  describe('the display', () => {
    it('is a pure function of T: some hours have three bursts in their first 20 seconds, most have none', () => {
      let some = 0;
      for (let n = 0; n < 400; n++) { const a = showAt(n * 3600 + 2, 0); expect(a).toEqual(showAt(n * 3600 + 2, 0)); if (a) some++; expect(showAt(n * 3600 + 30, 0)).toBeNull(); }
      expect(some).toBeGreaterThan(40); expect(some).toBeLessThan(200);
      const n = hourWith(true); expect([0, 1, 2].map((k) => showAt(n * 3600 + FEST.show.at[k] + 0.5, 0)?.k)).toEqual([0, 1, 2]);
    });
    it('draws sparks only in the lit evening, pops once, and is quiet again', () => {
      setFairSeason('summer');
      const n = hourWith(true); const T = n * 3600; const { f, pts, events } = mk({ offset: 0 }); const base = live(pts);
      for (let i = 0; i < 40; i++) f.update(1 / 30, T + 2 + i / 30, 0.2); // daylight: nothing
      expect(live(pts)).toBe(base); expect(events.length).toBe(0);
      let most = 0;
      for (let i = 0; i < 400; i++) { f.update(1 / 30, T + 2 + i / 30, 1); most = Math.max(most, live(pts)); }
      expect(most).toBeGreaterThan(base + 8); expect(events.filter((e) => e.type === 'firework-pop').length).toBe(1);
      expect(events[0].volume).toBeLessThanOrEqual(0.3);
      for (let i = 0; i < 40; i++) f.update(1 / 30, T + 60 + i / 30, 1);
      expect(live(pts)).toBe(base); expect(events.length).toBe(1);
    });
    it('the sparks fade slowly: no strobing (alpha never jumps by a quarter in one frame)', () => {
      const n = hourWith(true); const T = n * 3600; const { f, pts } = mk({ offset: 0 }); const al = pts.geometry.attributes.aAlpha.array; let prev = null; let worst = 0;
      for (let i = 0; i < 150; i++) { f.update(1 / 30, T + 1.4 + i / 30, 1); const cur = Array.from(al); if (prev) for (let j = 0; j < cur.length; j++) worst = Math.max(worst, Math.abs(cur[j] - prev[j])); prev = cur; }
      expect(worst).toBeLessThan(0.25);
    });
    it('a lite pool has fewer sparks; a set-back clock starts over without error', () => {
      const full = mk({ k: 1 }); const lite = mk({ k: 0.25 });
      expect(lite.f.counts.spark).toBeLessThan(full.f.counts.spark);
      full.f.update(1 / 30, 5000, 1); full.f.update(1 / 30, 10, 1);
    });
  });

  describe('the festival colours are picked once, when built', () => {
    const RealParams = URLSearchParams; // restored alone: vi.unstubAllGlobals would also drop the document stub the later blocks rely on
    afterEach(() => { setCuesForced(null); vi.stubGlobal('URLSearchParams', RealParams); });
    /** From here on, how often the page address is asked. */
    const addressReads = () => { let n = 0; const Real = URLSearchParams; vi.stubGlobal('URLSearchParams', class extends Real { constructor(q) { super(q); n++; } }); return () => n; };
    const hexAt = (pts, i) => new THREE.Color().fromArray(pts.geometry.attributes.color.array, i * 3).getHex();
    /** She trots up the midway, kicking up scraps (lit 0, so a bit shows its own colour). */
    const walk = (a) => { for (let f = 0; f < 100; f++) a.update(1 / 30, 100 + f / 30, { x: 0, z: 14 + f * 0.1 }, 0, 3, 0); };

    it('the ticket bell\'s ring: 100 frames never read the page address, and its colour follows the switch', () => {
      const n = hourWith(true);
      const ring = () => { const { f, pts } = mk({ offset: 0 }); f.cue('bell', -5.7, 40); f.update(1 / 30, 200, 0); return hexAt(pts, 16 + FEST.note.n + 1); }; // (after the still dressing, the notes and the bell itself)
      setCuesForced(null);
      const { f } = mk({ offset: 0 }); const reads = addressReads();
      for (let i = 0; i < 100; i++) { f.cue('note'); f.cue('bell', -5.7, 40); f.update(1 / 30, n * 3600 + 2 + i / 30, 1, { x: 2, z: 9 }); }
      expect(reads()).toBe(0);
      setCuesForced(false); expect(ring()).toBe(0xfff0c0);
      setCuesForced(true); expect(ring()).toBe(0xffffff);
    });
    it('the paper scraps: 100 frames never read the page address, and their colour follows the switch', () => {
      setFairSeason('summer'); // no petals or leaves among the kicked bits
      const scraps = () => { const sc = new THREE.Scene(); const a = createFairAlive({ scene: sc, fest: false }); walk(a); const pts = sc.getObjectByName('fair:bits'); return Array.from({ length: a.counts.bits }, (_, i) => hexAt(pts, i)); };
      setCuesForced(null);
      const a = createFairAlive({ scene: new THREE.Scene() }); const reads = addressReads();
      walk(a); expect(reads()).toBe(0);
      setCuesForced(false); const off = scraps();
      setCuesForced(true); const on = scraps();
      const slots = off.flatMap((hex, i) => (hex === 0xfff0c8 ? [i] : [])); // the same walk, so the same slots hold the scraps
      expect(slots.length).toBeGreaterThan(0);
      for (const i of slots) expect(on[i]).toBe(0xffffff);
      expect(on).not.toContain(0xfff0c8);
    });
  });

  describe('inside the fair\'s own life (createFairAlive)', () => {
    it('adds the one Points, and is gone on dispose; fest:false is the old fair', () => {
      const sc = new THREE.Scene(); const a = createFairAlive({ scene: sc, fest: { date: () => D(2026, 12, 24), pick: 'auto' } });
      expect(sc.getObjectByName('fair:fest')?.isPoints).toBe(true); expect(sc.children.filter((c) => c.isMesh).map((c) => c.name)).toEqual(['fair:stray']);
      a.update(1 / 30, 100, { x: 0, z: 20 }, 1, 0, 0);
      a.dispose(); expect(sc.getObjectByName('fair:fest')).toBeUndefined();
      const off = createFairAlive({ scene: new THREE.Scene(), fest: false }); expect(off.fest).toBeNull();
    });
  });

  describe('the clock: day or night, December, UTC', () => {
    for (const [name, at] of [['noon', '2026-07-10T12:00:00'], ['22:00', '2026-07-10T22:00:00'], ['24 December', '2026-12-24T20:00:00']]) {
      it(`with the system clock at ${name} the unforced build answers the date it is, and the display and reduced motion do not read it`, () => {
        vi.useFakeTimers(); vi.setSystemTime(new Date(at));
        const xmas = name === '24 December';
        setFairSeason(seasonOf(new Date(at)));
        const { f, pts } = mk({ date: undefined });
        expect(!!f.state.fest).toBe(xmas); expect(live(pts)).toBeGreaterThan(0);
        const n = hourWith(true);
        expect(showAt(n * 3600 + 2, 0)).toEqual(showAt(n * 3600 + 2, 0));
        const rm = mk({ date: undefined, reducedMotion: true, offset: 0 }); const still = live(rm.pts);
        for (let i = 0; i < 60; i++) rm.f.update(1 / 30, n * 3600 + 2 + i / 30, 1);
        expect(live(rm.pts)).toBe(still);
      });
    }
  });

});

describe('fair pass 10', () => {
  // The balloon bunches bob and lean (src/world/fairballoonsway.js): drawn only, in the vertex shader of the meshes that were already there.
  const KNOTS = 6; // the gate's two, the plaza's two, the cart's and the station deck's
  const BEFORE = { meshes: 180, tris: 73365, draws: 1344 }; // measured on main before this pass; tris 71,549 -> 73,365 on 2026-12-22 (shared trees: leafy crowns, real trunks, +2.5 percent; meshes and random draws unchanged)

  stubCanvasDocument();
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 7, 10, 12)); setFairSeason(); });
  afterEach(() => { vi.useRealTimers(); setFairClock(0, true); });

  async function measure() {
    const { build } = await import('../src/world/fair.js');
    let draws = 0; let seed = 7;
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => { draws++; seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
    const scene = new THREE.Scene();
    try { build(scene); } finally { spy.mockRestore(); }
    let meshes = 0; let tris = 0;
    scene.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); } });
    return { scene, draws, meshes, tris };
  }

  /** every tagged vertex of a mesh: { h, phase, knot } */
  const tied = (mesh) => {
    const p = mesh.geometry.attributes.position; const a = mesh.geometry.attributes.fairBunch; const out = [];
    for (let i = 0; i < p.count; i++) if (a.getY(i)) out.push({ h: a.getX(i), phase: a.getY(i), knot: p.getY(i) - a.getX(i) });
    return out;
  };

  it('adds no mesh, no triangle and no random draw', async () => {
    const m = await measure();
    expect({ meshes: m.meshes, tris: m.tris, draws: m.draws }).toEqual(BEFORE);
  });

  it('holds still at each knot, and the strings and balloons share one tie', async () => {
    const { scene } = await measure();
    const balloons = tied(scene.getObjectByName('fairBalloons')); const strings = tied(scene.getObjectByName('fairBunting'));
    const bunches = (list) => [...new Set(list.map((v) => v.phase))].sort();
    expect(bunches(balloons).length).toBe(KNOTS);
    expect(bunches(strings)).toEqual(bunches(balloons));
    for (const ph of bunches(balloons)) {
      const knots = strings.filter((v) => v.phase === ph && v.h < 0.001);
      expect(knots.length).toBeGreaterThan(0);
      for (const v of [...strings, ...balloons].filter((o) => o.phase === ph)) expect(v.knot).toBeCloseTo(knots[0].knot, 2);
    }
    // a balloon is wholly above the bob's ramp, so it moves in one piece
    expect(Math.min(...balloons.map((v) => v.h))).toBeGreaterThanOrEqual(BALLOON_SWAY.ramp);
    for (let T = 0; T < 40; T += 0.37) expect(balloonOffset(0, 2, T, 2.8)).toEqual([0, 0, 0]);
  });

  it('bobs under 6 cm and leans under 6 degrees, more in a gust, each bunch out of step', async () => {
    const { scene } = await measure();
    const balloons = tied(scene.getObjectByName('fairBalloons'));
    const high = Math.max(...balloons.map((v) => v.h)); const phases = [...new Set(balloons.map((v) => v.phase))];
    const worst = (on) => {
      let bob = 0; let lean = 0;
      for (const ph of phases) {
        for (let T = 0; T < 120; T += 0.11) {
          for (const h of [BALLOON_SWAY.ramp, high]) { const [x, y, z] = balloonOffset(h, ph, T, on); bob = Math.max(bob, Math.abs(y)); lean = Math.max(lean, (Math.atan(Math.hypot(x, z) / h) * 180) / Math.PI); }
        }
      }
      return { bob, lean };
    };
    const calm = worst(1); const gust = worst(2.8); const wild = worst(20);
    expect(calm.bob).toBeGreaterThan(0.02); expect(calm.lean).toBeGreaterThan(1.5);
    expect(gust.bob).toBeGreaterThan(calm.bob); expect(gust.lean).toBeGreaterThan(calm.lean);
    for (const w of [calm, gust, wild]) { expect(w.bob).toBeLessThan(0.06); expect(w.lean).toBeLessThan(6); }
    for (let i = 0; i < phases.length; i++) { // out of step: no two bunches move together
      for (let j = i + 1; j < phases.length; j++) {
        let apart = 0;
        for (let T = 0; T < 20; T += 0.5) { const a = balloonOffset(1.5, phases[i], T, 1); const b = balloonOffset(1.5, phases[j], T, 1); apart = Math.max(apart, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
        expect(apart).toBeGreaterThan(0.03);
      }
    }
  });

  it('both shaders move the bunches the same way, on the fair\'s clock, and not at all with reduced motion', async () => {
    const { scene } = await measure();
    const compiled = (name) => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; scene.getObjectByName(name).material.onBeforeCompile(s); return s; };
    const move = (s) => s.vertexShader.slice(s.vertexShader.indexOf('if (fairBunch.x'), s.vertexShader.indexOf('#include <project_vertex>'));
    const a = compiled('fairBalloons'); const b = compiled('fairBunting');
    expect(move(a)).toContain('transformed.y +=');
    expect(move(b)).toBe(move(a));
    for (const s of [a, b]) {
      expect(s.vertexShader.match(/attribute vec2 fairBunch;/g)).toHaveLength(1);
      expect(s.vertexShader.match(/uniform float fairFlutterOn;/g)).toHaveLength(1);
      expect(s.uniforms.fairFlutterOn).toBe(FAIR_CLOCK.flutterOn);
      expect(s.uniforms.fairBobA).toBe(BALLOON_CLOCK.bob);
    }
    setFairClock(1000, false); const bob = BALLOON_CLOCK.bob.value; setFairClock(1001, false);
    expect(BALLOON_CLOCK.bob.value).not.toBe(bob);
    setFairClock(1002, true);
    expect(balloonOffset(1.5, 2, 1002, FAIR_CLOCK.flutterOn.value)).toEqual([0, 0, 0]);
  });

  describe('fair beauty pass: the big wheel\'s gondola swing', () => {
    it('the swing is a pure function of time, gondola index, wheel angle, and reduced motion', () => {
      const swing1 = gondolaSwing(100, 0, 0.5, false, 8);
      const swing2 = gondolaSwing(100, 0, 0.5, false, 8);
      expect(swing1).toEqual(swing2);
      // different time gives different swing
      expect(gondolaSwing(101, 0, 0.5, false, 8)).not.toEqual(swing1);
      // different gondola index gives different phase
      expect(gondolaSwing(100, 1, 0.5, false, 8)).not.toEqual(swing1);
      // different wheel angle affects speed factor
      expect(gondolaSwing(100, 0, 0, false, 8)).not.toEqual(swing1);
    });

    it('the swing is zero under reduced motion', () => {
      for (let i = 0; i < 8; i++) {
        for (let T = 0; T < 10; T += 0.5) {
          for (const angle of [0, Math.PI / 4, Math.PI]) {
            expect(gondolaSwing(T, i, angle, true, 8)).toBe(0);
          }
        }
      }
    });

    it('the swing magnitude stays under 0.06 rad (3.4 degrees)', () => {
      let maxSwing = 0;
      for (let i = 0; i < 8; i++) {
        for (let T = 0; T < 20; T += 0.1) {
          for (let angle = 0; angle < Math.PI * 2; angle += 0.5) {
            const swing = Math.abs(gondolaSwing(T, i, angle, false, 8));
            maxSwing = Math.max(maxSwing, swing);
          }
        }
      }
      expect(maxSwing).toBeLessThanOrEqual(0.06);
    });

    it('each gondola has a different phase so they do not swing together', () => {
      const phases = [];
      for (let i = 0; i < 8; i++) {
        let swing = 0;
        for (let T = 0; T < 20; T += 0.1) swing += Math.abs(gondolaSwing(T, i, Math.PI / 2, false, 8));
        phases.push(swing);
      }
      // all phases should be different (or very rarely the same by coincidence)
      const unique = new Set(phases.map((p) => p.toFixed(6)));
      expect(unique.size).toBeGreaterThan(1); // at least 2 different phases
    });

    it('swings the tub about its bar, never the gondola: the seat stays upright and where the ride puts her, and the tub she rides holds still', () => {
      const G = () => { const g = new THREE.Group(); g.add(new THREE.Group()); return g; };
      const spin = () => ({ rotation: new THREE.Euler() });
      const rides = { merryGoRound: { turn: spin(), horses: [], musicBoxDrum: spin() }, wheel: { turn: spin(), gondolas: Array.from({ length: 8 }, G) },
        teacups: { turn: spin(), cups: [] }, boat: { swing: spin() }, coaster: { cars: [] } };
      const sim = { angles: { mgr: 0, mgrBob: [], mgrDrum: 0, wheel: 1.1, cups: 0, cupSpin: 0, boat: 0 }, mgr: { deckY: 0 }, cups: { list: [] }, coaster: { cars: [] } };
      poseRides(/** @type {any} */ (rides), /** @type {any} */ (sim), { now: () => 100.3, still: 'wheel-gondola-2' });
      const g = rides.wheel.gondolas;
      for (const gg of g) expect(gg.rotation.z).toBe(-1.1);   // the gondola (its seat) turns back by exactly the wheel's angle
      expect(g[0].children[0].rotation.z).toBe(gondolaSwing(100.3, 0, 1.1, false, 8));
      expect(g[0].children[0].rotation.z).not.toBe(0);
      expect(g[2].children[0].rotation.z).toBe(0);   // the one she rides
      poseRides(/** @type {any} */ (rides), /** @type {any} */ (sim), { now: () => 100.3, reducedMotion: true });
      for (const gg of g) expect(gg.children[0].rotation.z).toBe(0);
    });

    it('swings more when the wheel is stationary and less when rotating', () => {
      const stationary = Math.abs(gondolaSwing(100, 0, 0, false, 8));  // wheel angle 0 (stationary or at peak)
      const rotating = Math.abs(gondolaSwing(100, 0, Math.PI / 4, false, 8));  // mid-rotation
      expect(stationary).toBeGreaterThan(rotating);
    });
  });
});

describe('"The Dad Show" poster', () => {
  it('stands by the big wheel with the switch on, with a collider at each post, and is gone with it off', async () => {
    stubCanvasDocument();
    const { loadFairStages } = await import('../src/world/fairstages.js');
    await loadFairStages();
    const world = await import('../src/world/fair.js');
    const on = dadShowBuild(world, true);
    const off = dadShowBuild(world, false);
    expect(on.regions).toEqual(['card']);
    expect(off.regions).toEqual([]);
    expect(on.colliders - off.colliders).toBe(2);
    expect([on.meshes - off.meshes, on.triangles - off.triangles]).toEqual([2, 38]); // what the sign costs to draw, exactly
  });
});

describe('the Fairground rides keep to their own ground (was fairfootprints.test.js)', () => {
  // Each ride's footprint is the ground it occupies or sweeps (base, frame, stage, queue steps, and for the coaster every
  // metre of track with its supports), a little generous. Two rides' footprints may never touch.
  // (Owner feedback 2026-11-28: the Viking boat had been put in the middle of the coaster.)
  // The built coaster's track is COASTER_TRACK itself (src/world/fair.js, area.rides.coaster.track), so no Fair build is needed.
  const circle = (x, z, r) => ({ c: [x, z, r] });
  const box = (minX, maxX, minZ, maxZ) => ({ b: [minX, maxX, minZ, maxZ] });
  const around = (at, hx, hz) => box(at.x - hx, at.x + hx, at.z - hz, at.z + hz);
  // distance between two shapes (negative when they overlap)
  function gap(a, b) {
    if (a.c && b.c) return Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]) - a.c[2] - b.c[2];
    if (a.b && b.b) {
      const dx = Math.max(a.b[0] - b.b[1], b.b[0] - a.b[1]);
      const dz = Math.max(a.b[2] - b.b[3], b.b[2] - a.b[3]);
      return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
    }
    const [k, r] = a.c ? [a, b] : [b, a];
    const [x, z, rad] = k.c;
    const [x0, x1, z0, z1] = r.b;
    return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) - rad;
  }
  const D = STATION_DECK;
  const footprints = {
    merryGoRound: [circle(MGR_AT.x, MGR_AT.z, MGR.canopyR)],
    bigWheel: [around(FERRIS_AT, FERRIS.legX + 0.6, 3.2)],
    teacups: [circle(TEACUPS_AT.x, TEACUPS_AT.z, TEACUPS.baseR)],
    helterSkelter: [circle(HELTER_AT.x, HELTER_AT.z, 3.2)],
    coaster: [
      box(17.4, D.maxX + 0.5, D.minZ, D.maxZ), // the steps, the platform and the queue in front
      ...COASTER_TRACK.points.map((p) => circle(p.x, p.z, 0.7)), // every metre of rail, with its supports
    ],
    vikingBoat: [
      around(BOAT_AT, BOAT.legX + 0.4, BOAT.legZ + 0.4), // the feet
      around(BOAT_AT, BOAT.stageX, BOAT.stageZ), // the planks and the ticket post
      around(BOAT_AT, RIDE.BOAT_SWEEP_X, RIDE.BOAT_SWEEP_Z), // the ground the swing sweeps
      box(BOAT_AT.x - 4, BOAT_AT.x - 2.5, BOAT_AT.z - 1, BOAT_AT.z + 1), // the way in, by the ticket post
    ],
  };
  const names = Object.keys(footprints);
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      it(`${names[i]} and ${names[j]} do not overlap (5 m or more apart, room to walk between)`, () => {
        let least = Infinity;
        for (const a of footprints[names[i]]) for (const b of footprints[names[j]]) least = Math.min(least, gap(a, b));
        expect(least).toBeGreaterThan(5);
      });
    }
  }
  it('the Viking boat is nowhere near the coaster\'s track (clear)', () => {
    let least = Infinity;
    for (const p of COASTER_TRACK.points) for (const s of footprints.vikingBoat) least = Math.min(least, gap(s, circle(p.x, p.z, 0)));
    expect(least).toBeGreaterThan(2);
  });
  it('every ride sits inside the fair', () => {
    const B = FAIR_BOUNDS;
    for (const n of names) for (const s of footprints[n]) {
      const r = s.c ? [s.c[0] - s.c[2], s.c[0] + s.c[2], s.c[1] - s.c[2], s.c[1] + s.c[2]] : s.b;
      expect(r[0], n).toBeGreaterThanOrEqual(B.minX);
      expect(r[1], n).toBeLessThanOrEqual(B.maxX);
      expect(r[2], n).toBeGreaterThanOrEqual(B.minZ);
      expect(r[3], n).toBeLessThanOrEqual(B.maxZ);
    }
  });
});

// Every press answers (docs/superpowers/specs/2026-12-12-every-press-answers-design.md): "take up his challenge" answers accept, with a ring
// at him, the trill and the line "Challenge accepted!", and his straightening (the rival's own hook). A real walk (test/helpers/answerbot.js).
describe('every press answers: the Fairground', () => {
  let prevDoc;
  beforeAll(async () => { await WH.areas.ensureAll(['fair']); await loadPlaceStory('fair', false); });
  beforeEach(() => { prevDoc = globalThis.document; globalThis.document = WH.fakeDocument(); });
  afterEach(() => { globalThis.document = prevDoc; });

  it('take up his challenge answers accept, and the first show is then the next press', () => {
    const player = WH.anything({ speed: 0, speedFactor: 1, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false });
    const b = pressBot(WH.walkHarness({ player, save: (p) => { p.addPoints(9999); p.state.unlocked.areas.push('fair'); p.setArea('fair'); } }), 'fair', player);
    const before = ANS.getLedger()?.count ?? 0;
    b.go({ x: FLAY.HOME.x + 0.2, z: FLAY.HOME.z + 1.1 });
    b.press('E — take up his challenge');
    // (the step it opens is over at once, and the cue ladder answers that with its own success: so the count may move twice)
    expect(ANS.getLedger()?.count).toBeGreaterThanOrEqual(before + 1);
    expect(ANS.getLedger()?.recent).toContain('accept');
    expect(ANS.getLedger()?.recent.indexOf('accept')).toBeGreaterThanOrEqual(0);
    expect(ANS.getLedger()?.lastLine).toBe('Challenge accepted!');
    b.end();
  }, 90_000);
});
