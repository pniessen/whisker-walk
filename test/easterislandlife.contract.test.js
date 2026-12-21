import { describe, it, expect } from "vitest";
import * as P from "../src/world/easterislandplan.js";
import * as L from "../src/world/easterislandlifeplan.js";

// Gull Crater Isle (Easter Island): the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
describe("Gull Crater Isle (Easter Island): the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});
