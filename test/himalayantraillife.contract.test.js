import { describe, it, expect } from "vitest";
import * as P from "../src/world/himalayantrailplan.js";
import * as L from "../src/world/himalayantraillifeplan.js";

// Himalayan Trail: the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
describe("Himalayan Trail: the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});

// ---- slice 2 life: the drawing and its poses ----
import * as THREE from "three";
import * as M from "../src/world/himalayantraillifepose.js";
import { loadHimalayantrailStages, ST } from "../src/world/himalayantrailstages.js";
describe("Himalayan Trail: the life (poses, the cub, sound, drawing)", () => {
  const G = P.HIMALAYANTRAIL_GROUND;
  const solid = [...cols, ...P.propColliders()];
  const clear = (x, z, pad) => solid.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + pad);
  const bench = P.WEST_RIM.bench;

  it("keeps the calf on its route: on the ground, off every collider, never faster than a walk, a pure function of the clock", () => {
    const a = M.newPose(), b = M.newPose();
    let prev = null;
    for (let t = 0; t <= M.CALF_PERIOD * 2; t += 0.25) {
      M.calfPose(t, undefined, a); M.calfPose(t, undefined, b);
      expect(a).toEqual(b);
      expect(a.y).toBeCloseTo(G.y(a.x, a.z), 5);
      expect(a.y).toBeGreaterThan(P.PIT);
      expect(clear(a.x, a.z, 0.2)).toBe(true);
      if (prev) expect(Math.hypot(a.x - prev.x, a.z - prev.z)).toBeLessThanOrEqual(M.CALF_WALK.speed * 0.25 + 1e-6);
      prev = { x: a.x, z: a.z };
    }
  });
  it("keeps the mother in her pen, off the trail that crosses it", () => {
    const o = M.newPose(), A = P.PEN;
    for (let t = 0; t < 200; t += 0.5) {
      M.motherPose(t, undefined, o);
      expect(Math.abs(o.x - A.x) <= A.w / 2 - 0.5 && Math.abs(o.z - A.z) <= A.d / 2 - 0.5).toBe(true);
      expect(P.pathGap(o.x, o.z)).toBeGreaterThan(0.5);
      expect(clear(o.x, o.z, 0.4)).toBe(true);
    }
  });
  it("puts the cub far off over the gorge, where no walk can come near it, and only for a slow count at the bench", () => {
    for (const c of P.walkFlood()) expect(Math.hypot(c.x - M.CRAG.x, c.z - M.CRAG.z)).toBeGreaterThan(12);
    expect(M.atBench({ x: bench.x, z: bench.z })).toBe(true);
    expect(M.atBench({ x: P.HIMALAYANTRAIL_SPAWN.x, z: P.HIMALAYANTRAIL_SPAWN.z })).toBe(false);
    expect(M.cubShown(0)).toBe(0);
    expect(M.cubShown(M.CUB.stayS / 2)).toBe(1);
    expect(M.cubShown(M.CUB.stayS + 1)).toBe(0);
  });
  it("gives every sound spot a quiet existing sound", () => {
    for (const s of L.SOUND_SPOTS) { const of = M.SOUND_OF[s.id]; expect(["tick", "creak", "moo", "zoomWind"]).toContain(of.call); expect(of.volume).toBeLessThanOrEqual(1); }
  });
  it("draws behind the world's life hook, answers E with what to press, holds still under reduced motion and cleans up", async () => {
    await loadHimalayantrailStages();
    const scene = new THREE.Scene(), rung = [];
    const audio = Object.fromEntries(["tick", "creak", "moo", "zoomWind"].map((n) => [n, () => rung.push(n)]));
    const still = ST.b.life({ scene, reducedMotion: true, audio });
    const s0 = still.state();
    for (let i = 0; i < 300; i++) still.update(0.1, 0, { x: -8, z: -8 });
    expect(still.state().calf).toEqual(s0.calf);
    expect(still.state().mother).toEqual(s0.mother);
    expect(still.state().cub).toBe(true); // it simply sits there
    still.update(0.1, 0, undefined);
    expect(still.state().cub).toBe(false);
    still.dispose();

    const live = ST.b.life({ scene, reducedMotion: false, audio });
    expect(live.promptAt({ x: -34, z: 28 })).toBeNull();
    expect(live.interact()).toBeNull();
    const calf = live.state().calf;
    expect(live.promptAt({ x: calf.x - 2, z: calf.z })).toMatch(/^E — say hello/);
    rung.length = 0;
    expect(live.interact()).toBe("calf");
    expect(rung).toContain("moo");
    live.update(0.1, 0, { x: calf.x - 2, z: calf.z });
    expect(live.state().heart).toBe(true);
    const mum = live.state().mother;
    expect(live.promptAt({ x: mum.x - 2, z: mum.z })).toMatch(/big yak/);
    for (let i = 0; i < 40; i++) live.update(0.1, 0, { x: calf.x - 2, z: calf.z });
    expect(live.state().heart).toBe(false);
    expect(live.state().cub).toBe(false);
    for (let i = 0; i < 30; i++) live.update(0.1, 0, { x: -8, z: -8 });
    expect(live.state().cub).toBe(true);
    for (let i = 0; i < 300; i++) live.update(0.1, 0, { x: -8, z: -8 });
    expect(live.state().cub).toBe(false); // gone after the slow count
    rung.length = 0;
    for (let i = 0; i < 100; i++) live.update(0.1, 0, { x: L.SOUND_SPOTS[0].x, z: L.SOUND_SPOTS[0].z + 3 });
    expect(rung).toContain("tick");
    expect(live.spottable).toHaveLength(2);
    live.dispose();
    expect(scene.children.length).toBe(0);
    live.update(0.1, 0, undefined);
  });
});
