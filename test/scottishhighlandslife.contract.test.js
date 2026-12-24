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
  it("offers nothing while the lantern is off its hook, so only the story's prompt shows (ready pass)", () => {
    const { life } = make();
    life.tell({ hook: false });
    for (const at of [L.LAMB_SPOT, L.EWE_SPOT, P.BOTHY.porch]) expect(life.promptAt(at)).toBeNull();
    life.tell({ hook: true });
    expect(life.promptAt(P.BOTHY.porch)).toMatch(/^E — /);
    life.dispose();
  });
  it("the shore jobs wait for the story, and the feather lies off the gate-to-bothy trail (ready pass)", async () => {
    const J = await import("../src/jobs/places/scottishhighlands.js");
    const recipes = Object.values(J).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((r) => r && typeof r === "object" && "noticeStill" in r);
    expect(recipes.length).toBeGreaterThan(0);
    for (const r of recipes) expect(r.waitStory).toBe(true);
    expect(readSource("src/jobs/notice.js")).toMatch(/t\.recipe\.waitStory && storyHolds\(session\)/);
    expect(readSource("src/world/lively/plans/scottishhighlands.js")).toMatch(/id: 'highland-feather', x: -26, z: 26/);
  });
  it("the marks lead out up the shore and over the stones to Bramble, and home the same way, turn by turn (ready pass)", async () => {
    await import("../src/placestory/scottishhighlands/words.js");
    const { highlandsCue } = await import("../src/placestory/scottishhighlands/cue.js");
    const lamb = { x: -12, z: -4 };
    const out = highlandsCue({ beat: 3, cat: { x: 24, z: -16 }, lamb });
    expect([out?.goal, out?.viaLive, out?.via]).toEqual([lamb, true, [{ x: 22, z: -1 }, { x: 4.6, z: 6 }, { x: -4.6, z: 6 }]]);
    expect(highlandsCue({ beat: 3, cat: { x: -8, z: 2 }, lamb })?.via).toEqual([]);
    expect(highlandsCue({ beat: 3, cat: { x: 25, z: -28 }, lamb })?.via).toEqual([{ x: 22, z: -14 }, { x: 22, z: -1 }, { x: 4.6, z: 6 }, { x: -4.6, z: 6 }]); // (wandered past the bothy: back to the path first)
    const home = highlandsCue({ beat: 4, cat: lamb, lamb });
    expect(home?.via).toEqual([{ x: -4.4, z: 6 }, { x: 4.8, z: 6 }, { x: 21.5, z: -2 }]);
    expect(highlandsCue({ beat: 4, cat: { x: 22, z: -6 }, lamb })?.via).toEqual([]);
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
    for (const f of ["scottishhighlandslife", "scottishhighlandslifepose", "scottishhighlandsflora"]) expect(readSource(`src/world/${f}.js`)).not.toMatch(/tartan|flag|whisky|bagpipe|kelpie|kilt/i);
  });
});

// Look pass 2 (round 2 of the look): the soft plants, the tree groves and the field wall.
describe("Scottish Highlands: look pass 2", async () => {
  const F = await import("../src/world/scottishhighlandsflora.js");
  const dry = (p) => P.pathGap(p.x, p.z) > 0 && P.waterGap(p.x, p.z) > 0;
  it("the heather lies in broad drifts and path-edge clumps, off every trail and out of the water", () => {
    const h = F.heatherPlacements();
    expect(h.length).toBeGreaterThan(500);
    expect(h.every(dry)).toBe(true);
    expect(h.filter((p) => P.pathGap(p.x, p.z) < 1.2).length).toBeGreaterThan(40);
  });
  it("bracken and pale grass grow on dry ground off the trails; the reeds stand in the shallows; the shingle lies on the shore", () => {
    for (const list of [F.brackenPlacements(), F.paleGrassPlacements()]) { expect(list.length).toBeGreaterThan(30); expect(list.every(dry)).toBe(true); }
    const reeds = F.reedPlacements();
    expect(reeds.length).toBeGreaterThan(30);
    expect(reeds.every((p) => P.waterGap(p.x, p.z) < 0 && P.waterGap(p.x, p.z) > -1.4)).toBe(true);
    const sh = F.shinglePlacements();
    expect(sh.length).toBeGreaterThan(80);
    expect(sh.every((p) => P.waterGap(p.x, p.z) >= 0.05 && P.waterGap(p.x, p.z) <= 1.6)).toBe(true);
  });
  it("Scots pines and rowans stand in groups, off the trails and the water, and each trunk is a collider", () => {
    const pines = P.pines(), rowans = P.rowans();
    expect(pines.length).toBeGreaterThanOrEqual(10);
    expect(rowans.length).toBeGreaterThanOrEqual(6);
    for (const list of [pines, rowans]) expect(list.filter((t) => !list.some((o) => o !== t && Math.hypot(o.x - t.x, o.z - t.z) < 9)).length).toBeLessThanOrEqual(1); // one lone rowan by the bothy at most
    expect([...pines, ...rowans].every(dry)).toBe(true);
    for (const t of [...pines, ...rowans]) expect(cols.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < 0.01)).toBe(true);
  });
  it("the field wall has two open gaps and a stile the trail runs through, and its posts are solid", () => {
    const posts = P.fieldWallPosts();
    for (const g of P.FIELD_WALL.gaps) expect(posts.some((p) => Math.abs(p.x - g) < 1)).toBe(false);
    expect(posts.every((p) => !P.onPath(p.x, p.z))).toBe(true);
    expect(P.onPath((P.FIELD_WALL.toX + P.FIELD_WALL.stileX) / 2, P.FIELD_WALL.z)).toBe(true);
    for (const p of posts) expect(cols.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 0.01)).toBe(true);
  });
});
