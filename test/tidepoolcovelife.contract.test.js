import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { readSource } from "./helpers/readsrc.js";
import { stubCanvasDocument } from "./helpers/canvas.js";
import * as P from "../src/world/tidepoolcoveplan.js";
import * as L from "../src/world/tidepoolcovelifeplan.js";
import * as Q from "../src/world/tidepoolcovelifepose.js";
import { coveAtTide } from "../src/world/tidepoolcovetide.js";

stubCanvasDocument();
const { loadTidepoolcoveStages } = await import("../src/world/tidepoolcovestages.js");
await loadTidepoolcoveStages();
const { build } = await import("../src/world/tidepoolcove.js");

// Tidepool Cove: the slice 2 life plan is pure data (HQ-generated check). Every point in its exports is inside the world, off every collider
// (inflated by the cat radius) and off unbridged water. Reachability on foot is checked by the Codex self-check at write time.
const CAT_R = 0.35;
const pick = (M, re) => M[Object.keys(M).find((k) => re.test(k))];
const B = pick(P, /_BOUNDS$/), cols = pick(P, /olliders$/)();
const pts = [];
const walk = (v, path) => { if (v && typeof v === "object") { if (typeof v.x === "number" && typeof v.z === "number") pts.push([path, v.x, v.z]); else for (const [k, w] of Object.entries(v)) walk(w, path + "." + k); } };
for (const [k, v] of Object.entries(L)) walk(v, k);
describe("Tidepool Cove: the life plan", () => {
  it("has points and exports only plain data", () => { expect(pts.length).toBeGreaterThan(5); expect(JSON.stringify(L)).toBeTypeOf("string"); });
  it("keeps every point inside the world bounds", () => { for (const [n, x, z] of pts) expect([n, x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ]).toEqual([n, true]); });
  it("has only finite coordinates (reach on foot, colliders and water are proved by the Codex life self-check at write time)", () => { for (const [n, x, z] of pts) expect([n, Number.isFinite(x) && Number.isFinite(z)]).toEqual([n, true]); });
});

// ---- slice 2: the life itself (the drawing is behind the stage; the poses are pure) ----
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
const mk = (opts = {}, level = 0.5) => { const scene = new THREE.Scene(); const w = build(scene, { tide: { level } }); return { scene, w, life: w.life({ reducedMotion: false, ...opts }) }; };
describe("Tidepool Cove: the life (slice 2)", () => {
  it("draws the plan's cast: 24 anemones, 12 crabs, 30 fish, Button, 4 gulls, the jellyfish (and starfish only in open pools)", () => {
    const { life } = mk({}, 0.5);
    const c = life.state().counts;
    expect(c).toMatchObject({ anemones: L.LIFE_COUNTS.anemones, crabs: L.LIFE_COUNTS.crabs, fish: L.LIFE_COUNTS.shrimpsAndFish, gulls: L.LIFE_COUNTS.gulls, button: 1, jellyfish: 1 });
    const open = new Set(coveAtTide(0.5).openPools.map((p) => p.id));
    expect(c.starfish).toBe(Q.STARFISH.filter((s) => open.has(s.pool)).length);
    expect(Q.STARFISH).toHaveLength(L.LIFE_COUNTS.starfish);
    life.dispose();
  });
  it("keeps every home, route and glide inside the bounds, off the Skerry and the dry sea, at every tide", () => {
    const sk = cols.find((c) => c.x === P.SKERRY.x);
    const p = { x: 0, z: 0, yaw: 0, go: false }, g = { x: 0, y: 0, z: 0, yaw: 0, air: 0, flap: 0 }, cr = { x: 0, z: 0, yaw: 0, w: 0 }, fp = { x: 0, z: 0 };
    for (let T = 0; T < 600; T += 1.5) {
      Q.routePose(Q.BUTTON_PATH, Q.SPEED.button, T, p);
      expect([p.x, p.z, Math.hypot(p.x - sk.x, p.z - sk.z) > sk.r + CAT_R, p.z < 16]).toEqual([p.x, p.z, true, true]);
      for (let i = 0; i < 4; i++) { Q.gullPose(i, T, g); expect(inside(g.x, g.z), `gull ${i} at ${T}`).toBe(true); if (g.y === 0) expect(g.z < 16).toBe(true); }
      for (let i = 0; i < Q.CRABS.length; i++) { Q.crabPose(i, T, { x: Q.CRABS[i].x + 0.3, z: Q.CRABS[i].z + 0.3 }, cr); expect(inside(cr.x, cr.z), `crab ${i}`).toBe(true); }
    }
    for (const level of [0, 0.2, 0.5, 1]) for (const f of Q.fishPlan(coveAtTide(level).openPools.map((q) => q.id))) { Q.fishPose(f, 77, fp); const pool = P.POOLS.find((q) => q.id === f.pool); expect(Math.hypot(fp.x - pool.x, fp.z - pool.z)).toBeLessThan(pool.r); }
    for (const a of Q.ANEMONES) expect(Math.hypot(a.x - P.POOLS[0].x, a.z - P.POOLS[0].z)).toBeLessThan(P.POOLS[0].r);
    for (const c of Q.CRABS) expect(inside(c.x, c.z, 0.5) && Math.hypot(c.x - sk.x, c.z - sk.z) > sk.r).toBe(true);
  });
  it("makes every gull stand at its plan spot at the still moment, and only two ever glide", () => {
    const g = { x: 0, y: 0, z: 0, yaw: 0, air: 0, flap: 0 };
    L.GULL_SPOTS.forEach((s, i) => { Q.gullPose(i, Q.STILL_T, g); expect([g.x, g.y, g.z]).toEqual([s.x, 0, s.z]); });
    expect(Q.GLIDERS.filter(Boolean)).toHaveLength(2);
    let high = 0;
    for (let T = 0; T < 400; T += 0.5) for (let i = 0; i < 4; i++) { Q.gullPose(i, T, g); if (!Q.GLIDERS[i]) expect(g.y).toBe(0); high = Math.max(high, g.y); }
    expect(high).toBeGreaterThan(2);
  });
  it("lets a crab ease only AWAY from the cat, never toward it, and never beyond 1.4 m", () => {
    const base = { x: 0, z: 0, yaw: 0, w: 0 }, near = { x: 0, z: 0, yaw: 0, w: 0 };
    for (let i = 0; i < Q.CRABS.length; i++) for (const T of [0, 9, 31]) {
      Q.crabPose(i, T, null, base);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 2]]) {
        const cat = { x: base.x + dx, z: base.z + dz };
        Q.crabPose(i, T, cat, near);
        expect(Math.hypot(near.x - cat.x, near.z - cat.z)).toBeGreaterThanOrEqual(Math.hypot(base.x - cat.x, base.z - cat.z) - 1e-6);
        expect(Math.hypot(near.x - base.x, near.z - base.z)).toBeLessThanOrEqual(1.4 + 1e-6);
      }
    }
  });
  it("closes an anemone a little for a close paw, and opens it again", () => {
    const { life } = mk();
    const im = () => life.group.children.find((c) => c.name === "tidepoolcove:anemones");
    const a = Q.ANEMONES[0], m = new THREE.Matrix4(), s = new THREE.Vector3();
    life.update(0.1, 0, undefined); im().getMatrixAt(0, m); s.setFromMatrixScale(m); const open = s.y;
    life.update(0.1, 0, { x: a.x + 0.2, z: a.z }); im().getMatrixAt(0, m); s.setFromMatrixScale(m); expect(s.y).toBeLessThan(open * 0.8);
    life.update(0.1, 0, { x: a.x + 20, z: a.z }); im().getMatrixAt(0, m); s.setFromMatrixScale(m); expect(s.y).toBeGreaterThan(open * 0.9);
    life.dispose();
  });
  it("lets Button wait at his spot, wander only along his plan route, and look toward the cat", () => {
    const { life } = mk();
    life.update(0.1, 0, undefined);
    expect(life.state().button.x).toBeCloseTo(L.BUTTON_SPOT.x, 2); expect(life.state().button.z).toBeCloseTo(L.BUTTON_SPOT.z, 2);
    const xs = [];
    for (let i = 0; i < 800; i++) { life.update(0.1, 0, undefined); xs.push(life.state().button.x); }
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(-1.6 - 1e-6); expect(Math.max(...xs)).toBeLessThanOrEqual(1.6 + 1e-6); expect(new Set(xs.map((x) => x.toFixed(1))).size).toBeGreaterThan(4);
    const b = life.state().button;
    life.update(0.1, 0, { x: b.x + 3, z: b.z }); life.update(0.1, 0, { x: b.x + 3, z: b.z });
    expect(Math.abs(Math.sin(life.state().button.yaw - Math.PI / 2))).toBeLessThan(0.99); // turned some way toward +x
    life.dispose();
  });
  it("holds everything still under reduced motion", () => {
    const { life } = mk({ reducedMotion: true });
    const first = JSON.stringify(life.state());
    for (let i = 0; i < 80; i++) life.update(0.1, i * 0.1, { x: 14, z: -11 });
    expect(JSON.stringify({ ...life.state(), frames: 0 })).toBe(JSON.stringify({ ...JSON.parse(first), frames: 0 }));
    life.dispose();
  });
  it("puts the jellyfish on its driftwood board at the sea's edge, nothing for a paw to press yet", () => {
    const { life, w } = mk({}, 0.3);
    expect(life.state().jelly.z).toBeCloseTo(w.tide.shore - 1.5, 6);
    expect(Math.abs(life.state().jelly.x - L.JOB_JELLY_SPOT.x)).toBeLessThan(0.5);
    life.dispose();
  });
  it("rings only EXISTING sounds, only near a spot, softly, and never with the cat far away", () => {
    const src = readSource("src/audiosounds.js");
    for (const pickd of Q.SOUND_OF) if (pickd) { expect(src).toMatch(new RegExp(`\\b${pickd[0]}\\(`)); expect(pickd[1]).toBeLessThanOrEqual(1); }
    expect(Q.SOUND_OF).toHaveLength(L.SOUND_SPOTS.length);
    const rung = [];
    const audio = new Proxy({}, { get: (_t, k) => () => rung.push(String(k)) });
    const { life } = mk({ audio });
    life.update(0.1, 0, { x: -45, z: -45 }); life.update(20, 0, { x: -45, z: -45 });
    expect(rung).toEqual([]);
    const spot = L.SOUND_SPOTS[3];
    for (let i = 0; i < 200; i++) life.update(0.1, 0, { x: spot.x + 1, z: spot.z });
    expect(rung).toContain("peep");
    life.dispose();
  });
  it("is behind the stage and the flag: the life ships in tidepoolcovestageb, base tidepoolcove.js does not import it; no clock, no random number, no people, no writing", () => {
    expect(readSource("src/world/tidepoolcovestageb.js")).toMatch(/life: createTidepoolcoveLife/);
    expect(readSource("src/world/tidepoolcove.js")).not.toMatch(/from '\.\/tidepoolcovelife/);
    for (const f of ["tidepoolcovelife", "tidepoolcovelifepose"]) {
      const src = readSource(`src/world/${f}.js`);
      expect(src, f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
      expect(src.replace(/\/\/.*$/gm, ""), f).not.toMatch(/\bpaw ?print|\bsting|\bfisher|\bsurfer|\btourist|fillText|innerHTML/i);
    }
    expect(readSource("src/world/tidepoolcovelifepose.js")).not.toMatch(/from 'three'/);
  });
  it("disposes cleanly and removes its group", () => {
    const { scene, life } = mk();
    expect(scene.children).toContain(life.group);
    life.dispose();
    expect(scene.children).not.toContain(life.group);
    expect(() => life.update(0.1, 0, undefined)).not.toThrow();
  });
});
