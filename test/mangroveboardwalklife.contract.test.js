import { describe, it, expect } from "vitest";
import * as P from "../src/world/mangroveboardwalkplan.js";
import * as L from "../src/world/mangroveboardwalklifeplan.js";

// Mangrove Boardwalk: the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
const mkLife = async (reducedMotion = false, audio = null) => {
  const THREE = await import("three");
  const { createMangroveBoardwalkLife } = await import("../src/world/mangroveboardwalklife.js");
  const scene = new THREE.Scene();
  return { scene, life: createMangroveBoardwalkLife({ scene, reducedMotion, audio }) };
};
describe("Mangrove Boardwalk: the life (slice 2)", () => {
  it("places the heron, every crab and the mudskippers inside the world, and the heron within 2 m of its marks", async () => {
    const { life } = await mkLife();
    life.update(0.1, 0, { x: -40, z: 0 });
    const s = life.state();
    expect(s.crabs).toHaveLength(L.BURROW_ROWS.length);
    expect(s.mudskippers).toHaveLength(L.LIFE_COUNTS.mudskippers);
    for (const p of [s.heron, ...s.crabs, ...s.mudskippers]) expect(p.x >= B.minX && p.x <= B.maxX && p.z >= B.minZ && p.z <= B.maxZ).toBe(true);
    for (const m of L.HERON_ROUTE) expect(Math.hypot(s.heron.x - m.x, s.heron.z - m.z)).toBeLessThan(2);
    life.dispose();
  });
  it("the heron steps aside when she comes near, and a crab scuttles away from her, never toward her", async () => {
    const { life } = await mkLife();
    life.update(0.1, 0, { x: -40, z: 0 });
    const far = life.state();
    life.update(0.1, 0, { x: L.HERON_SPOT.x - 2, z: L.HERON_SPOT.z });
    expect(life.state().heron.noticed).toBeGreaterThan(0.5);
    const b = L.BURROW_ROWS[2];
    life.update(0.1, 0, { x: b.x - 1.2, z: b.z });
    const near = life.state();
    expect(near.crabs[2].x).toBeGreaterThan(far.crabs[2].x);
    life.dispose();
  });
  it("holds still under reduced motion", async () => {
    const { life } = await mkLife(true);
    life.update(0.1, 0, { x: -40, z: 0 });
    const a = JSON.stringify(life.state().crabs) + JSON.stringify(life.state().mudskippers);
    for (let i = 0; i < 50; i++) life.update(0.1, 0, { x: L.HERON_SPOT.x - 1, z: L.HERON_SPOT.z });
    expect(JSON.stringify(life.state().crabs) + JSON.stringify(life.state().mudskippers)).toBe(a);
    life.dispose();
  });
  it("rings only existing sounds, softly, near a spot", async () => {
    const names = [];
    const audio = new Proxy({}, { get: (_t, k) => (v) => names.push([k, v]) });
    const { life } = await mkLife(false, audio);
    for (let i = 0; i < 200; i++) life.update(0.1, 0, { x: L.SOUND_SPOTS[3].x, z: L.SOUND_SPOTS[3].z });
    expect(names.length).toBeGreaterThan(0);
    for (const [k, v] of names) { expect(["creak", "trill", "tick"]).toContain(k); expect(v).toBeLessThanOrEqual(0.4); }
    life.dispose();
  });
  it("is behind the stage, pure in its pose, with no clock, no random number and no prey", async () => {
    const { readSource } = await import("./helpers/readsrc.js");
    expect(readSource("src/world/mangroveboardwalkstageb.js")).toMatch(/life: .*createMangroveBoardwalkLife/);
    expect(readSource("src/world/mangroveboardwalk.js")).not.toMatch(/from '\.\/mangroveboardwalklife/);
    for (const f of ["mangroveboardwalklife", "mangroveboardwalklifepose"]) expect(readSource(`src/world/${f}.js`).replace(/\/\/.*$/gm, ""), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|prey|hunt\(|catch\(/);
    expect(readSource("src/world/mangroveboardwalklifepose.js")).not.toMatch(/from 'three'/);
  });
  it("draws the heron as one joined body with a head pivot (S-neck, dagger bill, long wings), two meshes in all", async () => {
    const { scene, life } = await mkLife();
    const root = scene.getObjectByName("mangroveboardwalk:heron");
    const meshes = [];
    root.traverse((o) => { if (o.isMesh) meshes.push(o.name); });
    expect(meshes.sort()).toEqual(["mangroveboardwalk:heron-body", "mangroveboardwalk:heron-head"]);
    life.dispose();
  });
});
describe("Mangrove Boardwalk: the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});
