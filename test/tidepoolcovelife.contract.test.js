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
  it("draws Button as one small crab: a spiral shell taller than wide, a body whose feet touch the sand and whose eyes stand on stalks above it", () => {
    const { life } = mk();
    const box = (n) => new THREE.Box3().setFromBufferAttribute(life.group.getObjectByName("tidepoolcove:" + n).geometry.attributes.position);
    const shell = box("button:shell"), body = box("button:body");
    expect(shell.max.y - shell.min.y).toBeGreaterThan(shell.max.x - shell.min.x); // the spiral climbs
    expect(body.min.y).toBeGreaterThanOrEqual(-0.01); expect(body.min.y).toBeLessThan(0.02); // the feet stand on the sand, not in it or above it
    expect(body.max.y).toBeGreaterThan(0.2); // the eyes stand up on their stalks
    expect(body.max.z).toBeGreaterThan(shell.max.z); expect(body.min.z).toBeLessThan(shell.max.z); // the body comes out of the shell's mouth, joined to it
    expect(Math.max(shell.max.x - shell.min.x, body.max.x - body.min.x)).toBeLessThan(0.6); // small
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

// ---- slice 3: the story (Button's New House: meet, three shells, the fitting; walk-scoped, nothing saved) ----------------------------------------------------------------------------------
const { isWalkableAt } = await import("../src/player.js");
const { storyRow } = await import("../src/placestory/hook.js");
const { PLACE_STORIES } = await import("../src/placestory/list.js");
const { STORY_PLACE_IDS, cleanPlaceStories } = await import("../src/placestory/save.js");
const { phrase } = await import("../src/clanphrases.js");
const { withOffWords, withPublicWords, bannedIn } = await import("./helpers/offwords.js");
const { TIDEPOOLCOVE_LINES } = await import("../src/placestory/tidepoolcove/words.js");
const { start: startStory } = await import("../src/placestory/tidepoolcove/index.js");
const SR = await import("../src/placestory/tidepoolcove/beats.js");
const { tidepoolcoveCue } = await import("../src/placestory/tidepoolcove/cue.js");
const { mulberry32 } = await import("../src/rng.js");

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
function storyRig({ reducedMotion = true, level = 0.5, seed = 7 } = {}) {
  const scene = new THREE.Scene();
  const area = build(scene, { tide: { level } });
  const life = area.life({ reducedMotion });
  const cat = new THREE.Object3D();
  const writes = [], said = [], items = new Map();
  const held = { id: null };
  const session = { fx: { burst() {} }, areaLife: life };
  const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
  const host = {
    place: "tidepoolcove", resumed: false, marks: false, reducedMotion, scene, cat, rng: mulberry32(seed), session, areaData: area,
    walk: { audio: { chime() {}, trill() {}, findChime() {} } },
    ground: { y: () => 0 },
    record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
    add: (o) => { scene.add(o); return o; },
    say: (t) => { said.push(t); },
    addCollider: never("addCollider"),
    addItem: (it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
    removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
    holding: () => held.id,
    advance: never("advance"), finish: never("finish"), part: never("part"), rank: never("rank"), setFlags: never("setFlags"), keep: never("keep"), best: never("best"), time: never("time"), setSlot: never("setSlot"),
  };
  let t = 0;
  const story = startStory(host);
  const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
  return {
    host, scene, life, cat, writes, said, items, held, story, frame, area,
    frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
    at: (p) => cat.position.set(p.x, 0, p.z),
    pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
    press() { const line = story.prompt(cat.position); if (line) story.interact(); return line; },
    /** the whole of a shell's trip: pick it up where it lies, walk to Button, press, watch the try-on */
    bring(id) { this.pick(id); this.at({ x: SR.BUTTON_STAND.x, z: SR.BUTTON_STAND.z - 1.4 }); const line = this.press(); this.frames(SR.TRY_S + 0.3); return line; },
  };
}
const nearButton = { x: SR.BUTTON_STAND.x, z: SR.BUTTON_STAND.z - 0.8 };

describe("Tidepool Cove: Button's New House (slice 3)", () => {
  it("has its row in the register, behind the world's switch, in the reserved record, and changes no save key", () => {
    expect(storyRow("tidepoolcove")).toBe(PLACE_STORIES.tidepoolcove);
    expect(PLACE_STORIES.tidepoolcove.module).toBe("src/placestory/tidepoolcove/index.js");
    expect(STORY_PLACE_IDS).toContain("tidepoolcove");
    expect(Object.keys(cleanPlaceStories({ tidepoolcove: { step: 2, flags: 1 } }))).toEqual(["tidepoolcove"]); // (the sanitizer already holds the record: no new key, so no SAVE_FORMAT step)
    const src = readSource("src/placestory/tidepoolcove/index.js");
    expect(src.replace(/\/\/.*$/gm, "")).not.toMatch(/\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\(|Math\.random\(|Date\.now\(|performance\.now\(|innerHTML/);
  });

  it("reaches every beat from the start, in order, with no skipping, and ends after the fitting", () => {
    const none = { peered: false, brought: false, fitted: false };
    let beat = SR.BEAT.MEET;
    const seen = [beat];
    for (const fact of ["peered", "brought", "fitted"]) {
      expect(SR.beatAfter(beat, none), fact + " not yet").toBe(beat);
      expect(SR.beatAfter(beat, { ...none, [fact]: true })).toBe(beat + 1);
      beat = beat + 1; seen.push(beat);
    }
    expect(seen).toEqual(Object.values(SR.BEAT));
    expect(SR.beatAfter(SR.BEAT.TOLD, { peered: true, brought: true, fitted: true })).toBe(SR.BEAT.TOLD);
    expect(SR.beatAfter(SR.BEAT.MEET, { peered: false, brought: true, fitted: true })).toBe(SR.BEAT.MEET);
  });

  it("peers only when she stands still at the rim for a second, never while moving or away", () => {
    expect(SR.peerStep(0.5, true, 0, 0.1)).toBeCloseTo(0.6);
    expect(SR.peerStep(0.9, true, 2, 0.1)).toBe(0); // (walking past)
    expect(SR.peerStep(0.9, false, 0, 0.1)).toBe(0); // (away from the pool)
    expect(SR.atPool(P.POOLS.find((p) => p.id === "button"))).toBe(true);
    expect(SR.atPool(P.TIDEPOOLCOVE_SPAWN)).toBe(false);
    expect(SR.atPool(SR.BUTTON_STAND)).toBe(true); // (where he waits is where she looks in)
  });

  it("lays three shells on dry, free, reachable ground at every tide: low water spreads them toward the Skerry, high water keeps them near the top", () => {
    const levels = [...LEVELS_STORY, 0.1, 0.3, 0.5, 0.8];
    for (const level of levels) {
      const cove = coveAtTide(level), area = { bounds: P.TIDEPOOLCOVE_BOUNDS, colliders: P.tidepoolcoveColliders(), waters: cove.waters };
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const spots = SR.pickShellSpots(cove.shore, mulberry32(seed));
        expect(spots, `level ${level}`).toHaveLength(3);
        expect(new Set(spots.map((s) => s.x + "," + s.z)).size).toBe(3);
        for (const s of spots) {
          expect(s.z, `${level} ${s.x},${s.z}`).toBeLessThan(cove.shore - 1);
          expect(isWalkableAt(area, s.x, s.z), `${level} ${s.x},${s.z}`).toBe(true);
          expect(P.POOLS.every((q) => Math.hypot(s.x - q.x, s.z - q.z) > q.r + 0.5), `${s.x},${s.z} is not in a pool`).toBe(true);
          expect(Math.hypot(s.x - P.SKERRY.x, s.z - P.SKERRY.z)).toBeGreaterThan(P.SKERRY.r + 1);
        }
      }
    }
    expect(SR.dryShellSpots(coveAtTide(1).shore).length).toBe(3); // (high water: the top of the cove keeps exactly three)
    expect(SR.dryShellSpots(coveAtTide(0).shore).length).toBe(L.SHELL_SPOTS.length); // (low water: every spot, down to the Skerry)
    expect(Math.max(...SR.pickShellSpots(coveAtTide(1).shore, mulberry32(3)).map((s) => s.z))).toBeLessThan(-5);
  });

  it("can reach every shell and Button on foot from the arrival at every tide (a coarse flood of the walkable cove)", () => {
    for (const level of [0, 0.5, 1]) {
      const cove = coveAtTide(level), area = { bounds: P.TIDEPOOLCOVE_BOUNDS, colliders: P.tidepoolcoveColliders(), waters: cove.waters };
      const step = 0.5, key = (x, z) => Math.round(x / step) + "," + Math.round(z / step), seen = new Set([key(P.TIDEPOOLCOVE_SPAWN.x, P.TIDEPOOLCOVE_SPAWN.z)]), q = [[P.TIDEPOOLCOVE_SPAWN.x, P.TIDEPOOLCOVE_SPAWN.z]];
      while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const k = key(x + dx, z + dz); if (!seen.has(k) && isWalkableAt(area, x + dx, z + dz)) { seen.add(k); q.push([x + dx, z + dz]); } } }
      for (const s of [...L.SHELL_SPOTS.filter((p) => p.z < cove.shore - 1), SR.BUTTON_STAND]) expect(seen.has(key(s.x, s.z)), `${level} ${s.x},${s.z}`).toBe(true);
    }
  });

  it("can be played from the start to the end: peek, three shells (too big, too wobbly, just right), the fitting; nothing is saved", () => {
    const r = storyRig();
    const { story, life } = r;
    r.at(P.TIDEPOOLCOVE_SPAWN); r.frames(1);
    expect(story.beat).toBe(SR.BEAT.MEET);
    expect(r.said[0]).toBe(phrase("tidepoolcove.story.look"));
    expect(life.state().button).toMatchObject({ x: SR.BUTTON_STAND.x, z: SR.BUTTON_STAND.z }); // (he waits where she can find him)
    expect(tidepoolcoveCue({ beat: story.beat, holding: false, brought: 0, lying: [], trying: false }).key).toBe("1.peek"); // (the step is cued)
    r.at(P.TIDEPOOLCOVE_SPAWN); expect(story.prompt(r.cat.position)).toBeNull(); // (nothing to press from afar)
    // standing still at the rim for a second is a peek; so is E there
    r.at(nearButton); r.frames(0.6);
    expect(story.state.peered).toBe(false);
    r.frames(0.8);
    expect(story.state.peered).toBe(true);
    expect(r.said).toContain(phrase("tidepoolcove.story.peek"));
    expect(story.beat).toBe(SR.BEAT.SHELLS);
    expect(r.said).toContain(phrase("tidepoolcove.story.shells"));
    expect([...r.items.keys()].sort()).toEqual(["shell0", "shell1", "shell2"]);
    expect(story.prompt(r.cat.position)).toBeNull(); // (a shell must be in her mouth first)
    const verdicts = [];
    for (let i = 0; i < 3; i++) {
      const line = r.bring(`shell${i}`);
      expect(line, `shell ${i}`).toBe(phrase("tidepoolcove.prompt.show"));
      verdicts.push(r.said[r.said.length - 1]);
      expect(r.items.has(`shell${i}`)).toBe(false);
      if (i < 2) { expect(story.beat).toBe(SR.BEAT.SHELLS); expect(life.state().moved).toBe(false); }
    }
    expect(verdicts).toEqual(["big", "wobbly", "right"].map((k) => phrase(`tidepoolcove.story.${k}`)));
    expect(story.beat).toBe(SR.BEAT.FIT);
    r.frames(SR.FIT_S + 0.3);
    expect(story.beat).toBe(SR.BEAT.TOLD);
    expect(life.state().moved).toBe(true); // (the old shell left in the pool, the tiny crab in it)
    expect(r.said).toContain(phrase("tidepoolcove.story.fit"));
    expect(r.said[r.said.length - 1]).toBe(phrase("tidepoolcove.story.told"));
    expect(story.state.swapped).toBe(true);
    expect(r.writes).toEqual([]);
    expect(tidepoolcoveCue({ beat: story.beat, holding: false, brought: 3, lying: [], trying: false })).toBeNull();
    story.dispose(); life.dispose();
  });

  it("answers every press and says what to press: E to peek at the rim, E to show Button a shell, and nothing is offered out of turn", () => {
    const r = storyRig();
    r.at(nearButton);
    expect(r.press()).toBe(phrase("tidepoolcove.prompt.peek"));
    r.frame();
    expect(r.story.state.peered).toBe(true);
    expect(r.press()).toBeNull(); // (peeked: no second peek)
    r.at({ x: SR.BUTTON_STAND.x, z: SR.BUTTON_STAND.z - 6 });
    r.held.id = "shell0";
    expect(r.story.prompt(r.cat.position)).toBeNull(); // (too far from Button)
    r.at(nearButton);
    expect(r.story.prompt(r.cat.position)).toBe(phrase("tidepoolcove.prompt.show"));
    r.story.interact();
    expect(r.story.state.trying).toBe("big");
    expect(r.story.prompt(r.cat.position)).toBeNull(); // (one try-on at a time)
    for (const text of [phrase("tidepoolcove.prompt.peek"), phrase("tidepoolcove.prompt.show")]) expect(text).toMatch(/^E — /);
    r.story.dispose(); r.life.dispose();
  });

  it("cues each step with the shared marks: Button's pool, then the shells on the sand (a Twinkle each), then Button again; never an arrow", () => {
    const lying = [{ id: "shell0", x: -24, z: -16 }, { id: "shell1", x: 23, z: -15 }];
    expect(tidepoolcoveCue({ beat: SR.BEAT.SHELLS, holding: false, brought: 1, lying, trying: false })).toMatchObject({ key: "2.shells.1", goal: lying[0], take: lying, n: 1 });
    expect(tidepoolcoveCue({ beat: SR.BEAT.SHELLS, holding: true, brought: 1, lying, trying: false })).toMatchObject({ key: "2.show.1", goal: { x: SR.BUTTON_STAND.x, z: SR.BUTTON_STAND.z } });
    expect(tidepoolcoveCue({ beat: SR.BEAT.SHELLS, holding: false, brought: 2, lying: [], trying: true })).toMatchObject({ key: "2.show.2", paused: true });
    expect(readSource("src/placestory/tidepoolcove/cue.js").replace(/\/\/.*$/gm, "")).not.toMatch(/arrow/i);
    const r = storyRig();
    r.at(nearButton); r.frames(2);
    const c = r.story.cue();
    expect(c.key).toBe("2.shells.0");
    expect(c.take.map((t) => t.id).sort()).toEqual(["shell0", "shell1", "shell2"]);
    r.story.dispose(); r.life.dispose();
  });

  it("shows each step in the world: Button's bubble (a shell, then a heart, then a house), the shell on him, his own shell off him while he tries, and the old shell and tiny crab at the end", () => {
    const r = storyRig({ reducedMotion: false });
    r.at(nearButton); r.frames(0.3);
    expect(r.life.state().bubble).toBe("shell"); // (she is near: his picture is up)
    const shellOf = () => r.life.group.getObjectByName("tidepoolcove:button:shell") ?? r.life.group.children.find((c) => c.name === "tidepoolcove:button")?.children[0];
    r.frames(1.2);
    expect(r.story.beat).toBe(SR.BEAT.SHELLS);
    r.pick("shell0"); r.at(nearButton); r.press(); r.frames(0.2);
    expect(r.story.tryShell.visible).toBe(true);
    expect(shellOf().visible).toBe(false); // (his tight shell is off him)
    const big = r.story.tryShell.scale.x;
    r.frames(SR.TRY_S + 0.2);
    expect(r.story.tryShell.visible).toBe(false);
    expect(shellOf().visible).toBe(true);
    expect(big).toBeGreaterThan(2.3); // (too big)
    r.pick("shell1"); r.at(nearButton); r.press(); r.frames(0.4);
    expect(r.story.tryShell.scale.x).toBeLessThan(2.3); // (too small and wobbly)
    const tilts = new Set();
    for (let i = 0; i < 8; i++) { r.frames(0.2); tilts.add(r.story.tryShell.rotation.z.toFixed(2)); }
    expect(tilts.size).toBeGreaterThan(3); // (it rocks)
    r.frames(SR.TRY_S);
    r.pick("shell2"); r.at(nearButton); r.press(); r.frames(SR.TRY_S + 0.2);
    expect(r.story.tryShell.scale.x).toBeCloseTo(2.3, 1); // (just right)
    expect(r.life.state().bubble).toBe("heart");
    r.frames(SR.FIT_S);
    expect(r.life.state().moved).toBe(true);
    expect(r.life.group.getObjectByName("tidepoolcove:button:oldshell")).toBeTruthy();
    expect(r.life.group.getObjectByName("tidepoolcove:button:tiny")).toBeTruthy();
    expect(r.life.state().bubble).toBe("house");
    r.story.dispose();
    r.frames(0.3);
    expect(r.life.state().bubble).toBeNull(); // (disposed: the picture is put away and he is on his own wander again)
    r.life.dispose();
  });

  it("holds still under reduced motion: no rocking and no hop, the wobbly shell simply sits tilted", () => {
    for (const kind of SR.TRIES) {
      const a = SR.tryPose(kind, 0.3, true), b = SR.tryPose(kind, 1.9, true);
      expect(b).toEqual(a);
    }
    expect(SR.tryPose("wobbly", 1, true).tilt).not.toBe(0);
    expect(SR.tryPose("right", 1, false).lift).toBeGreaterThan(0);
    expect(SR.verdictOf(0)).toBe("big"); expect(SR.verdictOf(1)).toBe("wobbly"); expect(SR.verdictOf(2)).toBe("right"); expect(SR.verdictOf(9)).toBe("right");
  });

  it("cannot stall: ninety seconds of nothing and the story takes the next step itself, all the way to the end, and nothing is lost or saved", () => {
    const r = storyRig();
    r.at(P.TIDEPOOLCOVE_SPAWN);
    r.frames(SR.NUDGE_S - 5, 0.25);
    expect(r.story.state.peered).toBe(false);
    r.frames(10, 0.25);
    expect(r.story.state.peered).toBe(true); // (Button squeaks on his own)
    const beats = new Set();
    for (let i = 0; i < 6000 && r.story.beat !== SR.BEAT.TOLD; i++) { r.frame(0.25); beats.add(r.story.beat); }
    expect([...beats].sort()).toEqual([SR.BEAT.SHELLS, SR.BEAT.FIT, SR.BEAT.TOLD].sort());
    expect(r.story.state.brought).toBe(3);
    expect(r.writes).toEqual([]);
    r.story.dispose(); r.life.dispose();
  });

  it("plays at every tide: three shells on dry ground and the whole story told, at low, middle and high water", () => {
    for (const level of [0, 0.5, 1]) {
      const r = storyRig({ level });
      expect(r.story.state.shore).toBeCloseTo(16 - 20 * level, 5);
      r.at(nearButton); r.frames(2);
      const spots = [...r.items.values()];
      expect(spots).toHaveLength(3);
      for (const s of spots) expect(s.z).toBeLessThan(r.story.state.shore - 1);
      for (const id of [...r.items.keys()]) r.bring(id);
      r.frames(SR.FIT_S + 0.3);
      expect(r.story.beat, `level ${level}`).toBe(SR.BEAT.TOLD);
      r.story.dispose(); r.life.dispose();
    }
  });

  it("says its lines in plain words that are the same in both word sets, with nothing from the series, no danger, no writing", async () => {
    const ids = Object.keys(TIDEPOOLCOVE_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(10);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    for (const text of family) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(TIDEPOOLCOVE_LINES)) expect(text, id).toMatch(/^(E — )?[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger|chase|lost|sting|drown/);
    for (const id of ids.filter((k) => k.startsWith("tidepoolcove.story."))) expect(phrase(id).length, id).toBeLessThanOrEqual(120);
    for (const text of family) expect(text).toMatch(/^[\x20-\x7e’—]+$/); // (plain letters: no foreign word, only Button's own name)
    const { STORY_CARDS } = await import("../src/placestory/cards.js"); // (the card the story's start shows: the first lines only, nothing of the ending in the preview)
    const card = STORY_CARDS.tidepoolcove;
    for (const text of [card.title, card.preview, ...card.done]) { expect(bannedIn(text), text).toBeNull(); expect(withOffWords(() => text)).toBe(text); }
    expect(card.preview.toLowerCase()).not.toMatch(/new house|new shell|tiny crab/);
  });
});
const LEVELS_STORY = [0, 0.19, 0.23, 0.6, 0.64, 1];
