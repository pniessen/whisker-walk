// A lazy file of the Moon or the Lighthouse that does not download (offline, a bad network): no unhandled rejection (it would be recorded as a crash), one note,
// and the walk plays on; on the Moon what has not arrived stays shut (docs/reviews/2026-12-10-service-worker-offline.md, finding 6).
import { describe, it, expect, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const unhandled = [];
process.on('unhandledRejection', (err) => unhandled.push(err));
const settle = () => new Promise((r) => setTimeout(r, 100));
afterEach(() => { unhandled.length = 0; vi.doUnmock('../src/world/moonlate.js'); vi.doUnmock('../src/world/lighthousecues.js'); vi.resetModules(); });

const moon = async (held) => {
  vi.resetModules();
  vi.doMock('../src/world/moonlate.js', () => { throw new Error('offline'); });
  const { HELD } = await import('../src/world/moonstages.js');
  for (const id of held) HELD.add(id);
  const { build } = await import('../src/world/moon.js');
  const { diagnostics } = await import('../src/diagnostics.js');
  diagnostics.clear();
  const scene = new THREE.Scene();
  const area = build(scene);
  const life = area.life({ scene, ground: area.ground, progression: { state: {} }, tier: {} });
  await life.lateReady;
  await settle();
  const cam = new THREE.PerspectiveCamera();
  const session = { pounceTime: 0, perched: null, hopLift: 0, fx: { burst() {} }, collectibleMeshes: new Map() };
  const frame = (p) => life.update(1 / 60, 1, p, cam, session);
  const noted = () => diagnostics.entries().filter((e) => e.kind === 'area').map((e) => e.count);
  return { area, life, frame, noted, HELD };
};

describe('the Moon without its late file', () => {
  it('stages still on their way: noted once, their places and the station are shut with the one line, the walk plays on', async () => {
    const { area, life, frame, noted, HELD } = await moon(['rover', 'hill', 'launch']);
    const { REGIONS, ringFor } = await import('../src/world/moonregions.js');
    const { STATION_GATE } = await import('../src/world/moonshut.js');
    const { bus } = await import('../src/events.js');
    const { phrase } = await import('../src/clanphrases.js');
    const key = (c) => `${c.x},${c.z},${c.r}`;
    const rings = () => area.colliders.filter((c) => c.moonRing).map(key);
    const want = [...Object.values(REGIONS).flat(), STATION_GATE].flatMap(ringFor).map(key);
    expect(rings().sort()).toEqual(want.sort());
    const said = [];
    const off = bus.on('discovery', (e) => { if (e?.label === phrase('moon.stage.wait')) said.push(e); });
    const d = REGIONS.hill[0];
    for (let i = 0; i < 30; i++) frame(new THREE.Vector3(d.x + d.r + 1.5, 0, d.z));
    off();
    expect(said).toHaveLength(1);
    expect(noted()).toEqual([1]);
    expect(unhandled).toEqual([]);
    expect(() => life.dispose()).not.toThrow();
    expect(rings()).toEqual([]);
    HELD.clear();
  });
  it('every landing stage in: noted once, only the station (which only the late file draws) is shut', async () => {
    const { area, life, frame, noted } = await moon([]);
    const { ringFor } = await import('../src/world/moonregions.js');
    const { STATION_GATE } = await import('../src/world/moonshut.js');
    expect(area.colliders.filter((c) => c.moonRing)).toHaveLength(ringFor(STATION_GATE).length);
    for (let i = 0; i < 30; i++) frame(new THREE.Vector3(0, 0, 45));
    expect(noted()).toEqual([1]);
    expect(unhandled).toEqual([]);
    life.dispose();
    expect(area.colliders.filter((c) => c.moonRing)).toEqual([]);
  });
});

describe('the Lighthouse without its cue file', () => {
  it('noted once, no unhandled rejection, and the kitten errand plays as without cues', async () => {
    vi.resetModules();
    vi.doMock('../src/world/lighthousecues.js', () => { throw new Error('offline'); });
    const cues = await import('../src/cues.js');
    const { diagnostics } = await import('../src/diagnostics.js');
    const { lightRig } = await import('./helpers/lighthouselife.js');
    cues.setCuesForced(true);
    diagnostics.clear();
    const rig = lightRig({});
    try {
      await settle();
      const s = rig.life.cats.spot;
      rig.step(0.2, { x: s.x + 1.5, y: 0, z: s.z });
      expect(rig.life.cats.interact()).toBe('found'); // the update is running
      expect(diagnostics.entries().filter((e) => e.kind === 'area').map((e) => e.count)).toEqual([1]);
      expect(unhandled).toEqual([]);
    } finally { rig.dispose(); cues.setCuesForced(null); }
  });
});
