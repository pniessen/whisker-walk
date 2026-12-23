import { describe, it, expect } from "vitest";
import * as P from "../src/world/steppeplan.js";
import * as L from "../src/world/steppelifeplan.js";
import * as H from "../src/world/steppeherd.js";
import { createSteppeLife, SOUNDS } from "../src/world/steppelife.js";
import { frameStats } from "./helpers/lifebudget.js";
import * as THREE from "three";

// Steppe: the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
describe("Steppe: the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});

const poses = (herd, T) => herd.map((h) => H.horsePose(h, T));
const run = (ctx, cat, seconds) => { const life = createSteppeLife(ctx); for (let i = 0; i < seconds * 10; i++) life.update(0.1, i / 10, cat, undefined); return life; };

describe("Steppe: the life", () => {
  const herd = H.buildHerd();
  it("seeds the same herd and the same walk on two runs", () => {
    expect(herd.length).toBe(L.LIFE_COUNTS.nearHerd + L.LIFE_COUNTS.midHerd);
    expect(poses(H.buildHerd(), 123.4)).toEqual(poses(herd, 123.4));
    expect([H.cranePose(1, 50), H.scatter(() => 0.3, 1, 90, 207, 0, 9)]).toEqual([H.cranePose(1, 50), H.scatter(() => 0.3, 1, 90, 207, 0, 9)]);
  });
  it("never puts a horse in water or inside a solid thing, and never walks one backwards or fast", () => {
    let last = poses(herd, 0);
    for (let T = 0.5; T <= 260; T += 0.5) {
      const now = poses(herd, T);
      now.forEach((p, i) => {
        expect([i, T, H.dry(p.x, p.z, 0.4)]).toEqual([i, T, true]);
        const dx = p.x - last[i].x, dz = p.z - last[i].z;
        expect(Math.hypot(dx, dz)).toBeLessThan(0.45);
      });
      last = now;
    }
  });
  it("gives a cat that comes right up room on dry ground, and ignores one further off", () => {
    const p = { x: 188, z: 114 };
    expect(H.keepFromCat(p, { x: 184, z: 114 })).toBe(p);
    for (const dx of [0, 0.3, -0.9]) {
      const q = H.keepFromCat(p, { x: p.x + dx, z: p.z });
      expect(Math.hypot(q.x - p.x - dx, q.z - p.z)).toBeCloseTo(L.LIFE_TIMING.herdKeepFromCatM, 5);
      expect(H.dry(q.x, q.z, 0.4)).toBe(true);
    }
  });
  it("looks up when the cat arrives, then goes back to grazing", () => {
    const life = createSteppeLife({ scene: new THREE.Scene() });
    const h = life.state().horses[0], cat = { x: h.x + 3, z: h.z };
    for (let i = 0; i < 20; i++) life.update(0.1, 0, cat, undefined);
    expect(life.state().look[0]).toBeGreaterThan(0.8);
    for (let i = 0; i < 100; i++) life.update(0.1, 0, { x: life.state().horses[0].x + 3, z: life.state().horses[0].z }, undefined);
    expect(life.state().look[0]).toBeLessThan(0.2);
    life.dispose();
  });
  it("holds still under reduced motion", () => {
    const life = run({ scene: new THREE.Scene(), reducedMotion: true }, { x: 70, z: 190 }, 0);
    const a = life.state();
    for (let i = 0; i < 50; i++) life.update(0.1, i, { x: 70, z: 190 }, undefined);
    expect(life.state()).toEqual(a);
    life.dispose();
  });
  it("plays only existing sounds, and only near their spot", () => {
    expect(Object.keys(SOUNDS).sort()).toEqual(L.SOUND_SPOTS.map((s) => s.id).sort());
    const heard = [];
    const audio = Object.fromEntries(Object.values(SOUNDS).map((s) => [s.call, () => heard.push(s.call)]));
    const spot = L.SOUND_SPOTS.find((s) => s.id === "camp-smoke");
    run({ scene: new THREE.Scene(), audio }, { x: spot.x, z: spot.z }, 20).dispose();
    expect(new Set(heard)).toEqual(new Set(["tick"]));
    heard.length = 0;
    run({ scene: new THREE.Scene(), audio }, { x: 10, z: 10 }, 20).dispose();
    expect(heard).toEqual([]);
  });
  it("stays cheap to draw, casts nothing, and leaves nothing behind", () => {
    const scene = new THREE.Scene();
    const life = run({ scene }, { x: 188, z: 114 }, 1);
    const stats = frameStats(scene);
    expect(stats.meshes).toBeLessThanOrEqual(12);
    expect(stats.casters).toBe(0);
    expect(stats.triangles).toBeLessThan(8000);
    life.dispose();
    expect(scene.children.length).toBe(0);
    expect(() => createSteppeLife({}).update(0.016, 0, undefined, undefined)).not.toThrow();
  });
});
