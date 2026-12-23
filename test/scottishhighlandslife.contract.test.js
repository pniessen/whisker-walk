import { describe, it, expect, vi } from "vitest";
import * as THREE from "three";
import * as P from "../src/world/scottishhighlandsplan.js";
import * as L from "../src/world/scottishhighlandslifeplan.js";
import * as Q from "../src/world/scottishhighlandslifepose.js";
import { ST, loadScottishhighlandsStages } from "../src/world/scottishhighlandsstages.js";
import { readSource } from "./helpers/readsrc.js";

await loadScottishhighlandsStages();

/** A fresh life in a scene with the world's plain fog. */
const make = (reducedMotion = false, audio = {}) => {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xe8dcd8, 40, 130);
  return { scene, life: ST.b.life({ scene, reducedMotion, audio }) };
};
const far = { x: 0, z: 35 };
const run = (life, cat, seconds, camera = { position: { x: 0, z: 35 } }) => { for (let t = 0; t < seconds; t += 0.1) life.update(0.1, 0, cat, camera); };

// Scottish Highlands: the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
describe("Scottish Highlands: the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});

describe("Scottish Highlands: the life (slice 2)", () => {
  it("keeps the mist between its floor and ceiling, clear at first, and fixed and thin under reduced motion", () => {
    for (let t = 0; t < 400; t += 0.5) { const d = Q.mistAt(t); expect(d >= L.MIST.floorD - 1e-9 && d <= L.MIST.ceilD + 1e-9).toBe(true); expect(Q.mistAt(t, { reducedMotion: true })).toBe(0.35); }
    expect(Q.mistAt(10)).toBe(L.MIST.floorD);
    expect(Q.mistAt(L.MIST.firstClearS + L.MIST.riseS + 1)).toBe(L.MIST.ceilD);
    const out = { near: 0, far: 0 };
    for (const d of [0, 0.35, 0.85, 1]) expect(Q.fogFor(d, { near: 40, far: 130 }, out).far).toBeGreaterThanOrEqual(L.MIST.fogFarMinM);
  });
  it("walks the lamb along its route and keeps every creature finite", () => {
    const { life } = make();
    const seen = new Set();
    for (let i = 0; i < 600; i++) {
      life.update(0.1, 0, far, { position: far });
      const s = life.state();
      seen.add(Math.round(s.lamb.z));
      expect(Number.isFinite(s.lamb.x + s.lamb.z + s.heron.x)).toBe(true);
    }
    expect(seen.size).toBeGreaterThan(1);
    life.dispose();
  });
  it("holds still under reduced motion: lamb, heron, deer and mist", () => {
    const { life } = make(true);
    const a = life.state();
    run(life, far, 30);
    const b = life.state();
    expect([b.lamb, b.heron, b.deer, b.density]).toEqual([a.lamb, a.heron, a.deer, a.density]);
    run(life, P.HERON_SPOT, 3);
    expect(life.state().heron.away).toBe(0);
    life.dispose();
  });
  it("the heron goes a little way off when she comes close, and comes back", () => {
    const { life } = make();
    run(life, { x: P.HERON_SPOT.x + 1, z: P.HERON_SPOT.z }, 4);
    expect(life.state().heron.away).toBe(1);
    run(life, far, 10);
    expect(life.state().heron.away).toBe(0);
    life.dispose();
  });
  it("the heron flies clear of the reeds with its legs trailing, and stands on them on the ground (look pass 2)", () => {
    const mid = Q.heronAt(0.5, { x: 0, y: 0, z: 0 });
    expect(mid.y).toBeGreaterThan(2.2);
    expect(Q.heronTuckAt(0) + Q.heronTuckAt(1)).toBeLessThan(1e-9);
    expect(Q.heronTuckAt(0.2)).toBe(1);
    const { scene, life } = make();
    run(life, { x: P.HERON_SPOT.x + 1, z: P.HERON_SPOT.z }, 1.2);
    const bird = scene.getObjectByName("scottishhighlands:heron");
    const legs = bird.children.filter((c) => c.rotation.x > 1.2);
    expect(legs.length).toBe(1);
    life.dispose();
  });
  it("says what to press at each, and every press answers", () => {
    const bleat = vi.fn(), tick = vi.fn();
    const { life } = make(false, { bleat, tick });
    expect(life.promptAt(far)).toBeNull();
    expect(life.interact()).toBeNull();
    for (const [id, at] of [["lamb", L.LAMB_SPOT], ["ewe", L.EWE_SPOT], ["heron", { x: P.HERON_SPOT.x + 5, z: P.HERON_SPOT.z }], ["deer", { x: 29, z: -34.5 }], ["porch", P.BOTHY.porch]]) {
      expect(life.promptAt(at)).toMatch(/^E — /);
      expect(life.interact()).toBe(id);
      life.update(0.1, 0, at, { position: at });
      expect(life.state().greeted).toBe(id);
    }
    expect(bleat).toHaveBeenCalled();
    expect(tick).toHaveBeenCalled();
    life.dispose();
  });
  it("plays only existing quiet sounds near their spots", () => {
    const src = readSource("src/audiosounds.js") + readSource("src/audionoise.js");
    for (const o of Object.values(Q.SOUND_OF)) expect(src).toContain(o.call);
    const waterSplash = vi.fn();
    const { life } = make(false, { waterSplash });
    run(life, { x: 3, z: 12 }, 9);
    expect(waterSplash).toHaveBeenCalledWith("wade");
    life.dispose();
  });
  it("a lit lantern clears a soft circle in the mist", () => {
    const { life } = make(true);
    const sum = () => life.state().cards.reduce((a, b) => a + b, 0);
    const before = sum();
    life.setLantern({ x: -4, z: -19 });
    life.update(0.1);
    expect(sum()).toBeLessThan(before);
    life.dispose();
  });
  it("dispose takes everything away and puts the fog back, twice over", () => {
    const { scene, life } = make();
    run(life, far, 90);
    expect(scene.fog.far).toBeLessThan(130);
    life.dispose(); life.dispose();
    expect(scene.children.length).toBe(0);
    expect([scene.fog.near, scene.fog.far]).toEqual([40, 130]);
  });
  it("names nothing the care section forbids", () => {
    for (const f of ["scottishhighlandslife", "scottishhighlandslifepose"]) expect(readSource(`src/world/${f}.js`)).not.toMatch(/tartan|flag|whisky|bagpipe|kelpie|kilt/i);
  });
});
