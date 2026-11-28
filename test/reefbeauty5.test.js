import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
stubCanvasDocument();
const { loadReefStages } = await import('../src/world/reefstages.js');
await loadReefStages();
const B = await import('../src/world/reefbeauty5.js');
const B4 = await import('../src/world/reefbeauty4.js');
const S = await import('../src/world/reefsound.js');
const P = await import('../src/world/reefplan.js');
const D = await import('../src/world/reefdecor.js');
const { paint } = await import('../src/world/reefparts.js');
const { build } = await import('../src/world/reef.js');
const { measureWithLife } = await import('./helpers/lifebudget.js');

const cat = (x, z, dy = 0) => ({ x, y: P.reefY(x, z) + dy, z });
const lit = (pts, a, z) => { const c = pts.geometry.attributes.color.array; let n = 0; for (let i = a; i < z; i++) if (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2] > 0.01) n++; return n; };
const withDecor = (scene) => { const g = paint(new THREE.BoxGeometry(1, 1, 1), 0xffffff); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.name = 'reef:decor'; scene.add(m); return m; };
const base = (p) => new THREE.Vector3(...p);

describe('reef beauty pass 5: the night', () => {
  it('after dark is 8 pm to 5 am by the real clock, unless the walk says otherwise', () => {
    const at = (h) => new Date(2026, 5, 10, h, 30);
    expect([at(19), at(20), at(23), at(4), at(5), at(12)].map((d) => B.clockNight(d))).toEqual([false, true, true, true, false, false]);
    expect(B.nightOn({ now: at(22) })).toBe(true); expect(B.nightOn({ now: at(12) })).toBe(false);
    expect(B.nightOn({ night: true, now: at(12) })).toBe(true); expect(B.nightOn({ force: 'night' })).toBe(true); expect(B.nightOn({ force: 'day', now: at(22) })).toBe(false);
  });
  it('by day the pool is hidden and dark; by night it lights, grades the water and puts everything back', () => {
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x3a88a8, 6, 40);
    const hemi = new THREE.HemisphereLight(0xcdeeff, 0x2a5a60, 1.6); scene.add(hemi); const sun = new THREE.DirectionalLight(0xfff2d0, 2.4); const fill = new THREE.DirectionalLight(0xbfe0ff, 0.6);
    const day = B.createReefBeauty5({ scene, night: false, sun, fill, turtle: false });
    for (let i = 0; i < 30; i++) day.update(1 / 30, cat(0, 20));
    expect(day.points.visible).toBe(false); expect(lit(day.points, 0, day.counts.additive)).toBe(0); expect(hemi.intensity).toBeCloseTo(1.6, 5);
    day.dispose();
    const n = B.createReefBeauty5({ scene, night: true, sun, fill, turtle: false });
    for (let i = 0; i < 30; i++) n.update(1 / 30, cat(0, 20));
    expect(n.points.visible).toBe(true); expect(lit(n.points, 0, n.counts.additive)).toBeGreaterThan(40);
    expect(hemi.intensity).toBeLessThan(0.4); expect(sun.intensity).toBeLessThan(0.5); expect(scene.backgroundIntensity).toBeLessThan(0.5);
    expect(n.points.userData.noCast).toBe(true);
    n.dispose();
    expect(hemi.intensity).toBeCloseTo(1.6, 5); expect(sun.intensity).toBeCloseTo(2.4, 5); expect(sun.color.getHex()).toBe(0xfff2d0); expect(scene.backgroundIntensity).toBe(1);
  });
  it('plankton swirl round her and flare; nothing under reduced motion', () => {
    const [sx, sz] = B.PLANKTON.sites[0];
    const mk = (reducedMotion) => B.createReefBeauty5({ scene: new THREE.Scene(), night: true, reducedMotion, turtle: false });
    const spread = (b) => { const p = b.points.geometry.attributes.position; let m = 0; for (let i = 0; i < B.PLANKTON.n; i++) m += Math.hypot(p.getX(i), p.getZ(i)); return m; };
    const a = mk(false); const r = mk(true);
    for (let i = 0; i < 20; i++) { a.update(1 / 30, null); r.update(1 / 30, null); }
    const rest = spread(a); const restR = spread(r);
    const flare = (b) => { const c = b.points.geometry.attributes.color.array; let s = 0; for (let i = 0; i < B.PLANKTON.n; i++) s += c[i * 3 + 2]; return s; };
    const calm = flare(a);
    let moved = 0; let top = 0;
    for (let i = 0; i < 90; i++) { const c = cat(sx + Math.sin(i * 0.1) * 0.6, sz + 0.02 * i - 1, 0.6); a.update(1 / 30, c); r.update(1 / 30, c); moved = Math.max(moved, Math.abs(spread(a) - rest)); top = Math.max(top, flare(a)); }
    expect(moved).toBeGreaterThan(0.5); expect(top).toBeGreaterThan(calm * 1.3);
    expect(Math.abs(spread(r) - restR)).toBeLessThan(0.01);
    a.dispose(); r.dispose();
  });
  it('the ceiling gets its aurora and moon lines, and gives them back', () => {
    const scene = new THREE.Scene();
    const mat = new THREE.MeshBasicMaterial({ color: 0xdffcf8 }); const ceil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); ceil.name = 'reef:shimmer'; scene.add(ceil);
    const b = B.createReefBeauty5({ scene, night: true, weights: [0, 0, 0, 1], turtle: false });
    const sh = { uniforms: {}, vertexShader: '', fragmentShader: '#include <common>\n#include <map_fragment>\n' };
    mat.onBeforeCompile(sh, null);
    expect(sh.fragmentShader).toContain('uMoon'); expect(sh.fragmentShader).toContain('uAur'); expect(Object.keys(sh.uniforms).sort()).toEqual(['uAur', 'uMoon', 'uNight', 'uT']);
    b.update(1 / 30, cat(0, 20)); expect(b.uniforms.uAur.value).toBeGreaterThan(1); expect(b.uniforms.uNight.value).toBe(1);
    b.dispose(); expect(mat.color.getHex()).toBe(0xdffcf8);
  });
});

describe('reef beauty pass 5: the sleeping turtle', () => {
  const site = () => ({ x: B.SITE.x, z: B.SITE.z });
  it('is 66 triangles of the decor mesh, sleeping on clear sand, and nothing else of the decor moves', () => {
    expect(B.turtleTriangles()).toBeLessThanOrEqual(70);
    const scene = new THREE.Scene(); const dm = withDecor(scene); const before = dm.geometry.attributes.position.array.slice(); const n0 = dm.geometry.attributes.position.count;
    const b = B.createReefBeauty5({ scene, night: false });
    expect(dm.geometry.attributes.position.count).toBe(n0 + b.counts.turtleTris * 3);
    for (let i = 0; i < 40; i++) b.update(1 / 30, cat(site().x + 6, site().z + 6));
    expect(Array.from(dm.geometry.attributes.position.array.slice(0, n0 * 3))).toEqual(Array.from(before));
    const p = dm.geometry.attributes.position; let lo = 1e9; let hi = -1e9; for (let v = n0; v < p.count; v++) { lo = Math.min(lo, p.getY(v)); hi = Math.max(hi, p.getY(v)); }
    const gy = P.reefY(B.SITE.x, B.SITE.z); expect(lo).toBeGreaterThan(gy - 0.05); expect(hi).toBeLessThan(gy + 0.6);
    expect(D.decorClear(B.SITE.x, B.SITE.z, 2.6)).toBe(true); expect(P.reefColliders().every((c) => Math.hypot(B.SITE.x - c.x, B.SITE.z - c.z) > c.r + 1.5)).toBe(true);
    expect(b.state.turtle).toBe('sleep'); b.dispose(); expect(dm.geometry.attributes.position.count).toBe(n0);
  });
  it('lets her swim beside it slowly for a while, then stirs, glides away slowly and is back later', () => {
    const scene = new THREE.Scene(); withDecor(scene);
    const b = B.createReefBeauty5({ scene, night: false });
    const c = cat(site().x + 2.2, site().z + 2.2, 0.4); const dt = 1 / 30;
    for (let i = 0; i < 4 * 30; i++) b.update(dt, c);
    expect(b.state.turtle).toBe('sleep'); // four seconds beside it: still asleep
    for (let i = 0; i < 6 * 30; i++) b.update(dt, c);
    expect(['stir', 'glide']).toContain(b.state.turtle); expect(b.state.wakes).toBe(1);
    let top = 0; let prev = { x: b.state.x, z: b.state.z };
    for (let i = 0; i < 30 * 30; i++) { b.update(dt, c); const s = b.state; if (s.turtle === 'glide') top = Math.max(top, Math.hypot(s.x - prev.x, s.z - prev.z) / dt); prev = { x: s.x, z: s.z }; }
    expect(top).toBeLessThan(1.2); // slow: about a metre a second at most
    expect(Math.hypot(prev.x - B.SITE.x, prev.z - B.SITE.z)).toBeGreaterThan(12);
    expect(prev.x - B.SITE.x).toBeLessThan(0.1); // away from her (she is on its east and south)
    const far = cat(-30, 0);
    for (let i = 0; i < 90 * 30; i++) b.update(dt, far);
    expect(b.state.turtle).toBe('sleep'); expect(b.state.x).toBe(B.SITE.x); expect(b.state.glides).toBe(1);
    b.dispose();
  });
  it('a touch or a rush wakes it at once; reduced motion lets it sleep for good', () => {
    const mk = (r) => { const sc = new THREE.Scene(); withDecor(sc); return B.createReefBeauty5({ scene: sc, night: false, reducedMotion: r }); };
    const a = mk(false);
    a.update(1 / 30, cat(site().x + 1.0, site().z + 0.5, 0.2)); expect(a.state.turtle).toBe('stir');
    a.dispose();
    const r = mk(true);
    for (let i = 0; i < 20 * 30; i++) r.update(1 / 30, cat(site().x + 0.8, site().z + 0.5, 0.2));
    expect(r.state.turtle).toBe('sleep'); r.force('wake'); r.update(1 / 30, cat(site().x + 0.8, site().z)); expect(r.state.turtle).toBe('sleep');
    r.dispose();
  });
  it('the lower rungs get no turtle (no decor edit)', () => {
    const scene = new THREE.Scene(); const dm = withDecor(scene); const g = dm.geometry;
    const b = B.createReefBeauty5({ scene, night: false, turtle: false }); expect(dm.geometry).toBe(g); expect(b.counts.turtleTris).toBe(0); b.dispose();
  });
});

describe('reef beauty pass 5: polish', () => {
  it('the season tint is stronger than pass 4 had it, never past the water colour itself', () => {
    expect(B4.TINT_MIX).toBeGreaterThan(0.4); expect(B4.TINT_MIX).toBeLessThan(0.8);
    expect(B.GROUND_LEAN).toBeLessThan(0.5);
  });
  it('the octopus is bigger and clearer: a large head and six arms of beads', () => {
    const b = B4.createReefBeauty4({ scene: new THREE.Scene(), season: 'summer', props: false });
    for (let i = 0; i < 90; i++) b.update(1 / 30, cat(B4.OCTO.x + 7, B4.OCTO.z));
    const s = b.solid.geometry.attributes.aS.array; const head = 36 + 10; // leaves, turtle sprites
    expect(s[head]).toBeGreaterThan(2.5); let beads = 0; for (let k = 2; k < 14; k++) if (s[head + k] > 0.5) beads++;
    expect(beads).toBe(12); b.dispose();
  });
});

describe('reef beauty pass 5: sound and the budget', () => {
  it('the night is quieter and the whale sings rarer', () => {
    const run = (night) => {
      const gains = []; const sings = { n: 0 };
      const node = () => ({ gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime(v) { gains.push(v); }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} }, frequency: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() { sings.n++; }, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {}, type: '' });
      const ac = { currentTime: 0, createGain: node, createOscillator: node, destination: {} };
      const s = S.createReefSound({ audio: { getContext: () => ac, isMuted: () => false }, night });
      for (let i = 0; i < 600 * 5; i++) s.update(0.2);
      return { hum: gains[0], songs: s.songs };
    };
    const d = run(false); const n = run(true);
    expect(n.hum).toBeLessThan(d.hum); expect(n.songs).toBeLessThan(d.songs); expect(n.songs).toBeGreaterThan(0);
  });
  it('no new mesh, no caster, fewer triangles than pass 4 left (71,225)', () => {
    const r = measureWithLife(build);
    expect(r.whole.meshes).toBeLessThanOrEqual(96); expect(r.whole.casters).toBeLessThanOrEqual(1);
    expect(r.whole.triangles).toBeLessThanOrEqual(71225);
  });
});

describe('reef beauty pass 5: the real clock never decides a test', () => {
  it('the walk\'s own night flag beats the clock at 12:00 and at 22:00', async () => {
    const { vi } = await import('vitest');
    for (const hour of [12, 22]) {
      vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 5, 10, hour, 0));
      expect(B.nightOn({})).toBe(hour === 22);
      expect(B.nightOn({ night: false })).toBe(false); expect(B.nightOn({ night: true })).toBe(true);
      const g = B.createReefBeauty5({ scene: new THREE.Scene(), night: hour === 12, turtle: false }); expect(g.night).toBe(hour === 12); g.dispose();
      vi.useRealTimers();
    }
  });
});
