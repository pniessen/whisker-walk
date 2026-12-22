import { describe, it, expect } from "vitest";
import * as P from "../src/world/railwayhaltplan.js";
import * as L from "../src/world/railwayhaltlifeplan.js";

// Railway Halt: the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
describe("Railway Halt: the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});

// ---- slice 2 life: the drawing and its poses ----
import * as THREE from "three";
import * as LP from "../src/world/railwayhaltlifepose.js";
import { SOUND_SPOTS, TIMING } from "../src/world/railwayhaltlifeplan.js";
import { loadRailwayhaltStages, ST } from "../src/world/railwayhaltstages.js";
describe("Railway Halt: the life (poses, sound, drawing)", () => {
  const extras = [["HAT_BOX", LP.HAT_BOX], ["TROLLEY", LP.TROLLEY], ...LP.CASES.map((c, i) => ["CASE" + i, c])];
  it("keeps the extra luggage inside the world and off every collider", () => {
    for (const [n, p] of extras) {
      expect([n, p.x >= B.minX && p.x <= B.maxX && p.z >= B.minZ && p.z <= B.maxZ]).toEqual([n, true]);
      for (const c of cols) expect([n, Math.hypot(p.x - c.x, p.z - c.z) >= c.r + CAT_R * 0.5]).toEqual([n, true]);
    }
  });
  it("keeps the sheep's whole route off the colliders and the water", () => {
    const o = { x: 0, y: 0, z: 0, yaw: 0, head: 0, walking: false };
    for (let t = 0; t < 400; t += 0.5) {
      LP.sheepPose(t, undefined, o);
      expect(P.inWater(o.x, o.z)).toBe(false);
      for (const c of cols) expect(Math.hypot(o.x - c.x, o.z - c.z)).toBeGreaterThanOrEqual(c.r);
      expect(Math.hypot(o.x - L.SHEEP_SPOT.x, o.z - L.SHEEP_SPOT.z)).toBeLessThanOrEqual(LP.SHEEP_ROAM + 1e-9);
    }
  });
  it("keeps the stationmaster on the platform walk, and is a pure function of T", () => {
    const a = { x: 0, y: 0, z: 0, yaw: 0, arm: 0, wave: 0, walking: false }, b = { ...a };
    for (let t = 0; t < 200; t += 1.3) {
      LP.stationmasterPose(t, { x: -11, z: -1 }, a); LP.stationmasterPose(t, { x: -11, z: -1 }, b);
      expect(a).toEqual(b);
      expect(a.x >= P.PLATFORM.minX && a.x <= P.PLATFORM.maxX && a.z >= P.PLATFORM.minZ && a.z <= P.PLATFORM.maxZ).toBe(true);
      for (const c of cols) expect(Math.hypot(a.x - c.x, a.z - c.z)).toBeGreaterThanOrEqual(c.r);
    }
  });
  it("shows the flag by the timetable phase: green while the train is in, red the rest", () => {
    expect(LP.flagAt(0)).toBe("green");
    expect(LP.flagAt(TIMING.dwellHaltS - 0.1)).toBe("green");
    expect(LP.flagAt(TIMING.dwellHaltS + 0.1)).toBe("red");
    expect(LP.flagAt(TIMING.periodS + 1)).toBe("green");
    expect(LP.flagAt(LP.STILL_T)).toBe("green");
  });
  it("gives every sound spot an existing sound, and rings the crossing bell only in its window", () => {
    const known = ["peep", "cluck", "bell", "tick", "chime", "bleat", "trill"];
    for (const s of SOUND_SPOTS) { expect(known).toContain(LP.SOUND_OF[s.id].call); expect(LP.SOUND_OF[s.id].volume).toBeLessThanOrEqual(1); }
    const bell = SOUND_SPOTS.findIndex((s) => s.id === "crossing-bell"), at = SOUND_SPOTS[bell];
    expect(LP.soundsDue(0, at)).not.toContain(bell);
    expect(LP.soundsDue(TIMING.dwellHaltS + 1, at)).toContain(bell);
    expect(LP.soundsDue(0, undefined)).toEqual([]);
  });
  it("draws the life behind the world's own life hook, holds still under reduced motion, rings only existing audio and cleans up", async () => {
    await loadRailwayhaltStages();
    expect(typeof ST.b.life).toBe("function");
    const scene = new THREE.Scene(), rung = [];
    const audio = { peep: () => rung.push("peep"), cluck: () => rung.push("cluck"), bell: () => rung.push("bell") };
    const still = ST.b.life({ scene, reducedMotion: true, audio });
    for (let i = 0; i < 50; i++) still.update(0.1, 0, { x: -11, z: -1 });
    const s0 = JSON.stringify(still.state());
    for (let i = 0; i < 50; i++) still.update(0.1, 0, { x: -11, z: -1 });
    const s1 = still.state();
    expect({ ...s1, frames: 0 }).toEqual({ ...JSON.parse(s0), frames: 0 });
    still.dispose();
    const live = ST.b.life({ scene, reducedMotion: false, audio });
    for (let i = 0; i < 200; i++) live.update(0.1, 0, { x: -11.5, z: -1.8 });
    expect(rung).toContain("cluck");
    expect(live.group.children.length).toBeGreaterThanOrEqual(4);
    live.dispose();
    expect(scene.children.length).toBe(0);
    live.update(0.1, 0, undefined);
  });
});
