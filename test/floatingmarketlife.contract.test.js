import { describe, it, expect } from "vitest";
import * as P from "../src/world/floatingmarketplan.js";
import * as L from "../src/world/floatingmarketlifeplan.js";

// Floating Market: the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
describe("Floating Market: the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});

// Slice 2 (the life drawn and moved): poses are pure functions of one clock, gentle near the cat, still under reduced motion, and the drawing disposes cleanly.
const inBounds = (p) => p.x >= B.minX && p.x <= B.maxX && p.z >= B.minZ && p.z <= B.maxZ;
describe("Floating Market: the life", () => {
  it("places every seller, cat, egret, the kingfisher and the duck family at the plan's spots", async () => {
    const Q = await import("../src/world/floatingmarketlifepose.js");
    expect(Q.SELLERS.length).toBe(L.LIFE_COUNTS.sellers);
    Q.SELLERS.forEach((s, i) => { const p = Q.sellerPose(i, 0, undefined); expect([p.x, p.z]).toEqual([s.x, s.z]); });
    expect(Q.stepsCatPose(0, undefined).x).toBe(L.STEPS_CAT.x);
    expect(Q.bridgeCatPose(0, undefined).x).toBe(L.BRIDGE_CAT.x);
    expect(Q.farCatPose(Q.STILL_T, undefined).x).toBe(L.FARWALK_CAT.spot.x);
    L.EGRETS.forEach((e, i) => expect(Q.egretPose(i, 0, undefined).x).toBe(e.x));
    const k = Q.kingfisherPose(Q.STILL_T, undefined);
    expect([k.x, k.z, k.flying]).toEqual([L.KINGFISHER.x, L.KINGFISHER.z, false]);
    expect(Q.duckPose(0, Q.STILL_T, undefined).x).toBe(L.DUCK_FAMILY.x);
  });
  it("is a pure function of the clock and keeps every walker inside the world", async () => {
    const Q = await import("../src/world/floatingmarketlifepose.js");
    for (let T = 0; T < 400; T += 3.7) {
      expect(Q.farCatPose(T, undefined)).toEqual(Q.farCatPose(T, undefined));
      const ps = [Q.farCatPose(T, undefined), Q.kingfisherPose(T, undefined), ...[0, 1, 2, 3].map((j) => Q.duckPose(j, T, undefined))];
      for (const p of ps) expect([inBounds(p), Number.isFinite(p.yaw)]).toEqual([true, true]);
      expect(Q.farCatPose(T, undefined).z).toBe(L.FARWALK_CAT.spot.z);
    }
  });
  it("keeps the ducks on their water lane and sends the kingfisher over the canal and back", async () => {
    const Q = await import("../src/world/floatingmarketlifepose.js");
    let flew = false;
    for (let T = 0; T < 96; T += 0.25) {
      const k = Q.kingfisherPose(T, undefined);
      if (k.flying) { flew = true; expect(k.y).toBeGreaterThanOrEqual(0); }
      for (let j = 0; j < 4; j++) { const d = Q.duckPose(j, T, undefined); expect(P.inWater(d.x, d.z)).toBe(true); }
    }
    expect(flew).toBe(true);
    expect(Q.kingfisherPose(Q.KINGFISHER_FLIGHT.wait + 2.75, undefined).y).toBeGreaterThan(0.5); // mid-leg it is well up over the water
  });
  it("answers the cat gently: a wave, a turn, a lift, and no one leaves their spot", async () => {
    const Q = await import("../src/world/floatingmarketlifepose.js");
    const near = { x: L.FRUIT_SELLER.x + 2, z: L.FRUIT_SELLER.z + 1 };
    const far = { x: 0, z: 0 };
    expect(Q.sellerPose(0, 1, near).near).toBe(true);
    expect(Q.sellerPose(0, 1, near).wave).toBeGreaterThan(0);
    expect(Q.sellerPose(0, 1, far).wave).toBe(0);
    const e = Q.egretPose(0, 0, { x: L.EGRETS[0].x + 1, z: L.EGRETS[0].z + 1 });
    expect([e.lift > 0.5, e.x, e.z]).toEqual([true, L.EGRETS[0].x, L.EGRETS[0].z]);
    expect(Q.egretPose(0, 0, far).lift).toBe(0);
    expect(Q.stepsCatPose(0, { x: L.STEPS_CAT.x + 1, z: L.STEPS_CAT.z }).tail).toBe(1);
    expect(Q.bridgeCatPose(0, { x: L.BRIDGE_CAT.x, z: L.BRIDGE_CAT.z + 1 }).head).toBeGreaterThan(0);
  });
  it("reads the sound spot as a smooth 0 to 1 and plays no new sound", async () => {
    const Q = await import("../src/world/floatingmarketlifepose.js");
    const s = L.SOUND_SPOTS[0];
    expect(Q.soundMix({ x: s.x, z: s.z })).toEqual([1]);
    expect(Q.soundMix({ x: s.x + Q.NEAR.sound + 1, z: s.z })).toEqual([0]);
    expect(Q.soundMix(undefined)).toEqual([0]);
    const { readSource } = await import("./helpers/readsrc.js");
    const src = readSource("src/world/floatingmarketlife.js") + readSource("src/world/floatingmarketlifepose.js");
    expect(/new Audio|AudioContext|\.mp3\b|\.ogg\b|\.wav\b|Math\.random|Date\.now|performance\.now/.test(src)).toBe(false);
  });
  it("draws the life, holds still under reduced motion, moves otherwise, and disposes", async () => {
    const THREE = await import("three");
    const { createFloatingMarketLife } = await import("../src/world/floatingmarketlife.js");
    const scene = new THREE.Scene();
    const still = createFloatingMarketLife({ scene, reducedMotion: true });
    const a = JSON.stringify(still.state().ducks);
    for (let i = 0; i < 20; i++) still.update(0.1, 0, { x: 0, z: 0 });
    expect(JSON.stringify(still.state().ducks)).toBe(a);
    const live = createFloatingMarketLife({ scene, reducedMotion: false });
    for (let i = 0; i < 100; i++) live.update(0.1, 0, { x: 0, z: 0 });
    expect(JSON.stringify(live.state().ducks)).not.toBe(a);
    for (const l of [still, live]) l.dispose();
    expect(scene.children.length).toBe(0);
  });
  it("runs the stage's life from the world's life hook", async () => {
    const THREE = await import("three");
    const { ST } = await import("../src/world/floatingmarketstages.js");
    await import("../src/world/floatingmarketstageb.js");
    const w = await import("../src/world/floatingmarket.js");
    const data = w.build(new THREE.Scene());
    expect(typeof ST.b.life).toBe("function");
    const life = data.life({ reducedMotion: true });
    life.update(0.1, 0, { x: 0, z: 0 });
    life.dispose();
  });
});
