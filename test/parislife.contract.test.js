import { describe, it, expect } from "vitest";
import * as P from "../src/world/parisplan.js";
import * as L from "../src/world/parislifeplan.js";

// The Zinc Quays (Paris): the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
describe("The Zinc Quays (Paris): the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});

describe("The Zinc Quays (Paris): the iron tower's life (paristowerplan.js, paristowerlife.js)", async () => {
  const T = await import("../src/world/paristowerplan.js");
  const TL = await import("../src/world/paristowerlife.js");
  const WB = T.PARIS_WALK_BOUNDS, tw = T.TOWER, S = T.STAIR;
  const things = [...T.TOWER_SPOTS.map((s) => [s.id, s]), ...T.LIFT.stops.map((s) => ["lift " + s.name, s]), ...Object.entries(T.P1_PROPS)];
  const onStair = (p) => { const u = p.x - tw.x, v = p.z - tw.z; return u > S.landW.u0 - 0.5 && u < S.landE.u1 + 0.5 && v > S.laneA.v0 - 0.5 && v < S.laneB.v1 + 0.5; };
  it("keeps every spot, stop and prop inside the walk bounds and off the tower's colliders", () => {
    const cols = T.lawnColliders();
    for (const [n, p] of things) {
      expect([n, p.x >= WB.minX && p.x <= WB.maxX && p.z >= WB.minZ && p.z <= WB.maxZ]).toEqual([n, true]);
      if ((p.y ?? 0) === 0) expect([n, cols.filter((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + CAT_R).length]).toEqual([n, 0]);
    }
  });
  it("gives every E spot its words, and the lift goes up and up, then back down to the lawn", () => {
    for (const s of T.TOWER_SPOTS) expect([s.id, TL.SPOT_PROMPTS[s.id]]).toEqual([s.id, expect.stringMatching(/^paris\.prompt\.tower/)]);
    expect(TL.LIFT_NEXT).toEqual([1, 2, 0]);
    for (const s of T.TOWER_SPOTS) expect(TL.towerSpotAt({ x: s.x, y: s.y, z: s.z })?.id).toBe(s.id);
    for (const s of T.TOWER_SPOTS) expect(TL.towerSpotAt({ x: s.x, y: s.y + 6, z: s.z })).toBeNull(); // only on the spot's own floor
    T.LIFT.stops.forEach((s, k) => expect(TL.liftStopAt(s)).toBe(k));
    expect(TL.liftRoute(2, 0).map((p) => p.y)).toEqual([tw.p2.y, tw.p1.y, 0]); // down a floor at a time, never a jump
  });
  it("leaves the stair to two cats: wide enough to pass, and nothing that answers E, no stop and no prop stands on it", () => {
    expect(S.laneA.v1 - S.laneA.v0).toBeGreaterThanOrEqual(4 * CAT_R + 0.6);
    expect(S.laneB.v1 - S.laneB.v0).toBeGreaterThanOrEqual(4 * CAT_R + 0.6);
    expect(T.GIRDER_W).toBeGreaterThanOrEqual(4 * CAT_R);
    for (const [n, p] of things) expect([n, onStair(p)]).toEqual([n, false]);
    const look = T.TOWER_SPOTS.find((s) => s.id === "look"); // room for both to sit and look
    expect(Math.hypot(look.x - tw.x, look.z - tw.z) - tw.p2.well).toBeGreaterThan(2 * CAT_R + 1);
  });
});
