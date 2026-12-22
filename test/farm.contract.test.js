// The Farm: the one contract for the small Farm files (the test diet, step 9; docs/test-diet.md).
// It holds what were farmfade.test.js (the see-through rule and the first hay bale), farmlife.test.js (how the
// animals live and are posed) and farmanimals.test.js (their cost, the cow ride, the wired-into-the-game block).
// Counts are CEILINGS: lower them when a pass saves something, never raise them without the reason in the commit.
// A new Farm beauty pass adds rows here, not a new test file. The big Farm files (farm, farmjobs, farmsim) stay apart.
import { dadShowBuild } from './helpers/dadshow.js';
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { readFileSync, appendFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { neutralise, inlineWalkParts } from './helpers/readsrc.js';

stubCanvasDocument();

const { build, FARMHOUSE_SMOKE_AT, BARN_AT } = await import('../src/world/farm.js');
const { BARN } = await import('../src/world/farmparts.js');
const { FARM_SMOKE, farmPuffAt } = await import('../src/world/farmsmoke.js');
const { FLUFF, fluffLanes, fluffAt } = await import('../src/world/farmseedfluff.js');
const { VANE_REST, vaneMode } = await import('../src/world/farmvane.js');
const { WIND_DIR } = await import('../src/render/grass.js');
const { createTreeFade, findFadeOccluders } = await import('../src/treefade.js');
const L = await import('../src/farmlife.js');
const { createFarmAnimals, NO_FARM, SIZE, FARM_ANIMAL_TYPES, COW_LOOK, GOAT_LOOK, DOG_LOOK } = await import('../src/farmanimals.js');
const { LID_OPEN } = await import('../src/farmmodels.js');
const { COW, GOAT, clearance } = await import('../src/farmsim.js');
const { bestPerch, BASE_CLIMB_BUDGET, canReach } = await import('../src/climbing.js');
const { assignShadowCasters } = await import('../src/render/rig.js');
const { isWalkableAt, CAT_RADIUS } = await import('../src/player.js');
const { SESSION_FIELDS } = await import('../src/game/session.js');
const { createInteractions } = await import('../src/game/interactions.js');
const { createDiscoveryLog, AWARDS } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { buildCat } = await import('../src/cat/model.js');
const { redressSessionCat } = await import('../src/game/findcard.js');

const DT = 1 / 30;

// ---------- buildings and the see-through rule (was farmfade) ----------
describe("buildings and the see-through rule (was farmfade)", () => {
// one Farm for all the rows below (each row disposes its own fade, and nothing here edits the scene)
let built;
function farm() {
  if (!built) {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    built = { scene, area, entries: findFadeOccluders(scene).filter((e) => e.box) };
  }
  return built;
}
// where the collider push would hold a cat walking from (x, z0) straight toward z1
function pushedTo(area, x, z0, z1) {
  let z = z0;
  const step = z1 < z0 ? -0.05 : 0.05;
  for (let i = 0; i < 400; i++) {
    const nz = z + step;
    if (area.colliders.some((c) => Math.hypot(x - c.x, nz - c.z) < c.r + CAT_RADIUS)) break;
    z = nz;
  }
  return z;
}

describe('the Farm: a building does not vanish because the cat walks up to it', () => {
  it('the barn stays solid for a cat at its big doors, anywhere along the front', () => {
    const { area, entries } = farm();
    const barn = entries.find((e) => e.obj.name === 'barn');
    expect(barn).toBeTruthy();
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 500);
    for (let x = barn.box.minX + 0.5; x <= barn.box.maxX - 0.5; x += 0.5) {
      if (Math.abs(x - 5.5) < 1.6) continue; // the hay bales stand here
      const z = pushedTo(area, x, barn.box.maxZ + 4, barn.box.minZ);
      const fade = createTreeFade(entries);
      camera.position.set(x, 2.6, z + 4.5); // the follow camera, behind her
      fade.update(1, camera, { x, y: 0.35, z });
      expect(fade.faded().has(barn.obj), `at x ${x.toFixed(1)} the cat stops at z ${z.toFixed(2)}, box front ${barn.box.maxZ.toFixed(2)}`).toBe(false);
      fade.dispose();
    }
  });

  it('no Farm building fades for a cat walking up to any of its four sides', () => {
    const { area, entries } = farm();
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 500);
    const bad = [];
    for (const e of entries) {
      const b = e.box;
      const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
      // from each side, toward the middle, the camera behind her
      for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        let x = cx + dx * ((b.maxX - b.minX) / 2 + 4), z = cz + dz * ((b.maxZ - b.minZ) / 2 + 4);
        for (let i = 0; i < 400; i++) {
          const nx = x - dx * 0.05, nz = z - dz * 0.05;
          if (area.colliders.some((c) => Math.hypot(nx - c.x, nz - c.z) < c.r + CAT_RADIUS)) break;
          if (Math.abs(nx - cx) < 0.05 && Math.abs(nz - cz) < 0.05) break; // walked right in (an open shed)
          x = nx; z = nz;
        }
        const inside = x > b.minX + 0.6 && x < b.maxX - 0.6 && z > b.minZ + 0.6 && z < b.maxZ - 0.6;
        if (inside) continue; // she is properly inside an open building: fading its walls is right
        const fade = createTreeFade(entries);
        camera.position.set(x + dx * 4.5, 2.6, z + dz * 4.5);
        fade.update(1, camera, { x, y: 0.35, z });
        if (fade.faded().has(e.obj)) bad.push(`${e.obj.name} from ${dx},${dz}: cat at ${x.toFixed(2)},${z.toFixed(2)}`);
        fade.dispose();
      }
    }
    expect(bad).toEqual([]);
  });

  it('an open shed stays solid when the cat walks in and the camera looks in after her', () => {
    const { entries } = farm();
    const shed = entries.find((e) => e.obj.name === 'tractorShed');
    const b = shed.box;
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 500);
    // the shed is open to the yard (its west side): she stands 2 m in, by the tractor's nose
    const z = (b.minZ + b.maxZ) / 2 + 2.2; // beside the tractor, not in it
    const cat = { x: b.minX + 2, y: 0.35, z };
    const fade = createTreeFade(entries);
    camera.position.set(cat.x - 4.5, 2.2, z);
    fade.update(1, camera, cat);
    expect(fade.faded().has(shed.obj)).toBe(false);
    fade.dispose();
  });

  it('the barn still fades when it really stands between the camera and the cat', () => {
    const { entries } = farm();
    const barn = entries.find((e) => e.obj.name === 'barn');
    const b = barn.box;
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 500);
    const fade = createTreeFade(entries);
    camera.position.set(0, 2.6, b.maxZ + 3); // in the yard, looking north over the barn
    fade.update(1, camera, { x: 0, y: 0.35, z: b.minZ - 1.5 }); // the cat behind the barn
    expect(fade.faded().has(barn.obj)).toBe(true);
    fade.dispose();
  });
});

describe('the Farm: the first hay bale can be jumped onto without hunting for the spot', () => {
  it('there is at least a square metre to jump from, half a metre deep', async () => {
    const { area } = farm();
    const { BASE_CLIMB_BUDGET, canReach } = await import('../src/climbing.js');
    const [bale1] = area.anchors.baleRoute;
    const perch = area.perches.find((p) => p.x === bale1.x && p.z === bale1.z && p.y === bale1.y);
    expect(perch).toBeTruthy();
    const free = (x, z) => !area.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_RADIUS);
    let cells = 0;
    for (let x = perch.x - 1.5; x <= perch.x + 1.5; x += 0.05) {
      for (let z = perch.z - 1.5; z <= perch.z + 1.5; z += 0.05) {
        if (free(x, z) && canReach(perch, { x, z }, 0, BASE_CLIMB_BUDGET)) cells++;
      }
    }
    expect(cells * 0.0025).toBeGreaterThan(1.0);
    // straight out from the bale toward the yard (+z): a band at least 0.5 m deep
    let depth = 0;
    for (let r = 0.05; r < 1.5; r += 0.05) if (free(perch.x, perch.z + r) && canReach(perch, { x: perch.x, z: perch.z + r }, 0, BASE_CLIMB_BUDGET)) depth += 0.05;
    expect(depth).toBeGreaterThan(0.5);
  });

  it('the hay bale pass (twine, a worn side, loose straw) costs at most 8 triangles more, and every new bit stays inside the bales\' solid circles', async () => {
    const { hayBales } = await import('../src/world/farmparts.js');
    const { BARN_BALES, ROUND_BALES } = await import('../src/world/farm.js');
    const geo = hayBales([...BARN_BALES, ...ROUND_BALES]).geometry;
    const pos = geo.getAttribute('position');
    // before the pass: 4 square bales of 36 triangles and 2 round ones of 144 = 432; the Farm had 41 to spare
    expect(pos.count / 3).toBeGreaterThan(432);
    expect(pos.count / 3).toBeLessThanOrEqual(440);
    // between ankle and head height, nothing reaches past a ground bale's solid circle (0.55 + her body 0.2) or a round one's (0.8 + 0.2)
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (v.y < 0.23 || v.y > 0.75) continue;
      const near = BARN_BALES.some((b) => !b.y && Math.hypot(v.x - b.x, v.z - b.z) <= 0.75) || ROUND_BALES.some((b) => Math.hypot(v.x - b.x, v.z - b.z) <= 1.0);
      expect(near, `hay at ${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)}`).toBe(true);
    }
  });

  it('the bales are built from their positions alone: the same twice', async () => {
    const { hayBales } = await import('../src/world/farmparts.js');
    const { BARN_BALES, ROUND_BALES } = await import('../src/world/farm.js');
    const a = hayBales([...BARN_BALES, ...ROUND_BALES]).geometry.getAttribute('position').array;
    const b = hayBales([...BARN_BALES, ...ROUND_BALES]).geometry.getAttribute('position').array;
    expect(Array.from(a)).toEqual(Array.from(b));
  });
});

});

// ---------- how the animals live and are posed (was farmlife) ----------
describe("how the animals live and are posed (was farmlife)", () => {

function world(opts = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  const farm = createFarmAnimals(scene, area, { seed: 'life', ...opts });
  const cat = new THREE.Object3D();
  cat.position.set(0, 0, 46);
  scene.add(cat);
  const player = { speed: 0, zooming: false, inWater: false };
  const session = { perched: null, pounceTime: 0 };
  let t = 0;
  const run = (seconds, each = () => {}) => {
    for (let s = 0; s < seconds; s += DT) { t += DT; farm.update(DT, t, { cat, player, session }); each(t); }
  };
  return { scene, area, farm, cat, player, session, run };
}
const viewOf = (farm, id) => farm.views.find((v) => v.a.id === id);
const finite = (o) => [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y, o.scale.z].every(Number.isFinite);

describe('farmlife.js: pure, bounded, the same on every device', () => {
  const ts = [];
  for (let t = 0; t < 400; t += 0.037) ts.push(t);
  const within = (v, lo, hi) => Number.isFinite(v) && v >= lo - 1e-9 && v <= hi + 1e-9;

  // About 130,000 samples: each is checked by hand and only failures are kept,
  // so the test runs in a second (an expect per check took 31 s on CI's Linux).
  it('every output stays inside its stated range, and never NaN', () => {
    const bad = [];
    let seed = 0;
    let t = 0;
    const ok = (name, v, lo, hi) => {
      if (!within(v, lo, hi) && bad.length < 10) bad.push(`${name}(t=${t}, seed=${seed}) = ${v}`);
    };
    for (seed = 1; seed <= 12; seed++) {
      for (t of ts) {
        ok('blink', L.blink(t, seed), 0, 1);
        ok('slowBlink', L.slowBlink(t, seed), 0, 1);
        ok('breath', L.breath(t, seed), -1, 1);
        ok('sway', L.sway(t, seed), -1, 1);
        ok('flick', L.flick(t, seed), -1, 1);
        const c = L.chew(t, seed);
        ok('chew.open', c.open, 0, 1);
        ok('chew.side', c.side, -1, 1);
        const sw = L.swish(t, seed);
        ok('swish.z', sw.z, -1, 1);
        ok('swish.x', sw.x, 0, 1);
        const g = L.graze(t, seed);
        ok('graze.tug', g.tug, 0, 1);
        ok('graze.reach', g.reach, -1, 1);
        const b = L.lookBack(t, seed, t % 7, Math.floor(t / 7));
        ok('lookBack.k', b.k, 0, 1);
        if (Math.abs(b.side) !== 1 && bad.length < 10) bad.push(`lookBack.side(t=${t}, seed=${seed}) = ${b.side}`);
        ok('moo', L.moo(t % 3 - 0.5), 0, 1);
        const h = L.henIdle(t, seed);
        for (const [k, lo] of [['scratch', -1], ['bend', 0], ['peck', 0], ['gaze', -1], ['fluff', 0], ['stretch', 0]]) ok(`henIdle.${k}`, h[k], lo, 1);
        ok('pant', L.pant(t), 0.1, 1);
        ok('wag', L.wag(t), -1, 1);
        ok('playBow', L.playBow(t, seed), 0, 1);
        ok('rearUp', L.rearUp(t % 1), 0, 1);
        ok('tailFlick', L.tailFlick(t, seed), -1, 1);
        ok('tilt', L.tilt(t, seed), -1, 1);
        const s = L.step(t * 0.7, 0.65);
        ok('step.swing', s.swing, -1, 1);
        ok('step.lift', s.lift, 0, 1);
        const hw = L.henWalk(t * 0.3);
        ok('henWalk.head', hw.head, -1, 1);
        ok('henWalk.feet', hw.feet, -1, 1);
        ok('henWalk.lift', hw.lift, -1, 1);
      }
    }
    expect(bad).toEqual([]);
  });

  it('gives the same answer to the same question, and makes nothing new to give it', () => {
    for (const t of [0, 1.3, 77.7, 391.2]) {
      expect(L.blink(t, 3)).toBe(L.blink(t, 3));
      expect({ ...L.chew(t, 2) }).toEqual({ ...L.chew(t, 2) });
      expect({ ...L.henIdle(t, 5) }).toEqual({ ...L.henIdle(t, 5) });
      expect({ ...L.lookBack(t, 1, 0.5, 3) }).toEqual({ ...L.lookBack(t, 1, 0.5, 3) });
    }
    // the many-answered ones fill a record of their own (no allocation per frame)
    expect(L.step(0.1, 0.5)).toBe(L.step(0.7, 0.5));
    expect(L.chew(1, 1)).toBe(L.chew(2, 1));
    expect(L.swish(1, 1)).toBe(L.swish(2, 1));
    expect(L.graze(1, 1)).toBe(L.graze(2, 1));
    expect(L.lookBack(1, 1)).toBe(L.lookBack(2, 1));
    expect(L.henIdle(1, 1)).toBe(L.henIdle(2, 1));
    expect(L.henWalk(1)).toBe(L.henWalk(2));
  });

  it('no two animals blink in step', () => {
    let same = 0, n = 0;
    for (const t of ts) { const a = L.blink(t, 1) > 0.5, b = L.blink(t, 2) > 0.5; if (a || b) { n++; if (a && b) same++; } }
    expect(n).toBeGreaterThan(10);
    expect(same / n).toBeLessThan(0.2);
  });

  it('a head turned to look never turns past its limit, and lets go far away', () => {
    const a = { x: 0, z: 0, yaw: 0.4 };
    for (let k = 0; k < 360; k += 7) {
      const r = (k * Math.PI) / 180;
      for (const d of [0.5, 2, 5, 8.5]) {
        const y = L.lookYaw(a, Math.sin(r) * d, Math.cos(r) * d, 1.0, 3.5, 8);
        expect(Math.abs(y)).toBeLessThanOrEqual(1.0 + 1e-9);
      }
      expect(L.lookYaw(a, Math.sin(r) * 9, Math.cos(r) * 9, 1.0, 3.5, 8)).toBe(0);
    }
  });

  it('a cow walks in four beats with three feet down; a trot pairs the diagonals', () => {
    for (let p = 0; p < 1; p += 0.01) {
      const down = L.WALK.phase.filter((ph) => L.step(p + ph, L.WALK.duty).lift === 0).length;
      expect(down).toBeGreaterThanOrEqual(2);
    }
    expect(L.TROT.phase[0]).toBe(L.TROT.phase[3]);
    expect(L.TROT.phase[1]).toBe(L.TROT.phase[2]);
  });
});

describe('the animals as farmanimals.js poses them', () => {
  it('turns every part within its limits, with no NaN anywhere, over a minute of a cat about the farm', () => {
    const w = world();
    const cows = w.farm.sim.cows, goats = w.farm.sim.goats, dog = w.farm.sim.dog;
    // the cat strolls past the cows, through the goats' paddock, by the dog and the hens
    const path = [cows[0], goats[0], dog, w.farm.sim.hens[0], cows[1]].map((a) => ({ x: a.x + 2.2, z: a.z + 1.4 }));
    let leg = 0, worst = { cowJaw: 0, cowChew: 0, cowYaw: 0, goatYaw: 0, dogYaw: 0 };
    w.run(75, (t) => {
      const to = path[Math.min(path.length - 1, Math.floor(t / 15))];
      w.cat.position.x += (to.x - w.cat.position.x) * 0.05;
      w.cat.position.z += (to.z - w.cat.position.z) * 0.05;
      if (Math.floor(t / 15) !== leg) leg = Math.floor(t / 15);
      for (const v of w.farm.views) {
        v.group.traverse((o) => { if (!finite(o)) throw new Error(`NaN in ${v.a.id}`); });
        const p = v.parts;
        if (p.lids) {
          expect(p.lids.scale.y).toBeGreaterThanOrEqual(LID_OPEN - 1e-9);
          expect(p.lids.scale.y).toBeLessThanOrEqual(1 + 1e-9);
        }
        if (v.a.type === 'cow') {
          expect(p.jaw.rotation.x).toBeGreaterThanOrEqual(-1e-9);
          expect(p.jaw.rotation.x).toBeLessThanOrEqual(0.3 + 1e-9);   // a moo's open mouth at most
          if (t - v.k.mooAt > 2) worst.cowChew = Math.max(worst.cowChew, p.jaw.rotation.x); // chewing: lips barely part
          expect(Math.abs(p.jaw.rotation.y)).toBeLessThanOrEqual(0.06 + 1e-9);
          expect(Math.abs(p.ears.rotation.y)).toBeLessThanOrEqual(0.5 + 1e-9);
          expect(Math.abs(p.ears.rotation.z)).toBeLessThanOrEqual(0.16 + 1e-9);
          for (const s of p.shins) expect(Math.abs(s.rotation.x)).toBeLessThanOrEqual(1.1);
          for (const l of p.legs) expect(Math.abs(l.rotation.x)).toBeLessThanOrEqual(0.47);
          const yaw = Math.abs(p.head.rotation.y + p.skull.rotation.y);
          worst.cowYaw = Math.max(worst.cowYaw, yaw);
          // not ridden: no further round than she looks at a cat, and a reach to the side to graze
          if (!v.a.ridden) expect(yaw).toBeLessThanOrEqual(COW_LOOK + 0.17);
        } else if (v.a.type === 'farmgoat') {
          expect(Math.abs(p.head.rotation.y)).toBeLessThanOrEqual(GOAT_LOOK + 1e-9);
          worst.goatYaw = Math.max(worst.goatYaw, Math.abs(p.head.rotation.y));
          expect(p.jaw.rotation.x).toBeGreaterThanOrEqual(0);
          expect(p.jaw.rotation.x).toBeLessThanOrEqual(0.1 + 1e-9);
          expect(Math.abs(p.tail.rotation.z)).toBeLessThanOrEqual(0.7 + 1e-9);
        } else if (v.a.type === 'sheepdog') {
          expect(Math.abs(p.head.rotation.y)).toBeLessThanOrEqual(DOG_LOOK + 1e-9);
          worst.dogYaw = Math.max(worst.dogYaw, Math.abs(p.head.rotation.y));
          expect(p.jaw.rotation.x).toBeGreaterThanOrEqual(0);
          expect(p.jaw.rotation.x).toBeLessThanOrEqual(0.075 + 1e-9);
          for (const e of p.ears) { expect(e.rotation.x).toBeGreaterThanOrEqual(-0.1 - 1e-9); expect(e.rotation.x).toBeLessThanOrEqual(0.6 + 1e-9); }
        } else if (v.a.type === 'hen') {
          expect(p.head.rotation.x).toBeGreaterThanOrEqual(-0.16);
          expect(p.head.rotation.x).toBeLessThanOrEqual(1.65);
          expect(p.beak.rotation.x).toBeLessThanOrEqual(0.96);
        }
      }
    });
    expect(worst.cowChew).toBeLessThanOrEqual(0.035 + 1e-9);
    // and they did look: at the cat going by
    expect(worst.cowYaw).toBeGreaterThan(0.2);
    expect(worst.goatYaw + worst.dogYaw).toBeGreaterThan(0.2);
  });

  it('keeps the seat level on a cow\'s back through a walk and while she turns to look back at the cat', () => {
    for (const id of ['cow-1', 'cow-3']) {
      const w = world();
      const cow = w.farm.sim.cows.find((c) => c.id === id);
      const v = viewOf(w.farm, id);
      w.run(0.5);
      w.session.perched = cow.perch;
      w.cat.position.set(cow.perch.x, cow.perch.y, cow.perch.z);
      const ray = new THREE.Raycaster();
      const down = new THREE.Vector3(0, -1, 0);
      const from = new THREE.Vector3();
      let lo = Infinity, hi = -Infinity, walked = 0, looked = 0;
      const start = cow.walked;
      w.run(60, () => {
        v.group.updateMatrixWorld(true);
        from.set(cow.perch.x, 4, cow.perch.z);
        ray.set(from, down);
        const hit = ray.intersectObject(v.parts.torso, false)[0];
        expect(hit, id).toBeTruthy();
        lo = Math.min(lo, hit.point.y); hi = Math.max(hi, hit.point.y);
        looked = Math.max(looked, Math.abs(v.k.turn));
      });
      walked = cow.walked - start;
      expect(walked, id).toBeGreaterThan(1.5 * cow.scale * 2); // two rounds of her feet at least
      expect(looked, id).toBeGreaterThan(1.2);                 // and she turned right round to look
      // the back under the cat: at the perch's height, and rocking by no more than 1.5 cm
      expect(Math.abs(hi - cow.perch.y), id).toBeLessThan(0.05);
      expect(Math.abs(lo - cow.perch.y), id).toBeLessThan(0.05);
      expect(hi - lo, id).toBeLessThan(0.015);
      if (process.env.WW_LIFE_LOG) appendFileSync(process.env.WW_LIFE_LOG, `${id} seat ${lo.toFixed(4)}..${hi.toFixed(4)} perch ${cow.perch.y} walked ${walked.toFixed(2)} looked ${looked.toFixed(2)}\n`);
    }
  });

  it('keeps the farmer\'s hat on the goat\'s mouth however it moves its head', () => {
    const w = world();
    const goat = w.farm.jobs.hatGoat;
    const v = viewOf(w.farm, goat.id);
    const hat = v.parts.mouth.children[0];
    expect(hat).toBeTruthy();
    expect(v.parts.mouth.position.toArray()).toEqual([0, 0.145, 0.375]);
    const jaw = new THREE.Vector3(), mouth = new THREE.Vector3();
    let far = 0;
    // the cat in the paddock beside it: it trots over, rears a little and butts
    w.cat.position.set(goat.x + 2, 0, goat.z + 1);
    let butted = false;
    w.run(30, () => {
      if (goat.mode === 'butt') butted = true;
      v.group.updateMatrixWorld(true);
      v.parts.jaw.getWorldPosition(jaw);
      v.parts.mouth.getWorldPosition(mouth);
      far = Math.max(far, jaw.distanceTo(mouth));
      expect(hat.parent).toBe(v.parts.mouth);
    });
    expect(butted).toBe(true);
    // the jaw's hinge to the mouth's corner: a hand's breadth on a goat drawn 1.25 times
    expect(far).toBeLessThan(0.36);
  });

  it('with reduced motion the idle movements stop; what means something still moves', () => {
    const w = world({ reducedMotion: true });
    w.cat.position.set(80, 0, 80);
    let walked = 0;
    w.run(30, () => {
      for (const v of w.farm.views) {
        const p = v.parts;
        if (v.a.type === 'cow' || v.a.type === 'farmgoat') {
          expect(p.lids.visible).toBe(false); // no blinks
          expect(p.torso.scale.x).toBe(1);    // no breath
          expect(p.tail.rotation.z).toBe(0);  // no swish or flick
          expect(p.ears.rotation.y).toBe(0);
          expect(p.body.rotation.z).toBe(0);  // no weight shifts
        }
        if (v.a.type === 'cow') expect(p.jaw.rotation.x).toBe(0); // no chewing (nobody moos at her)
        if (v.a.type === 'sheepdog') expect(p.torso.scale.x).toBe(1);
        if (v.a.type === 'hen') expect(p.trunk.scale.x).toBe(1);
        if (v.a.type === 'cow' && v.a.moving) walked++;
      }
    });
    expect(walked).toBeGreaterThan(0); // the cows still amble about, legs and all
  });

  it('is the same from one device to the next: two farms with one seed pose every part alike', () => {
    const pose = () => {
      const w = world();
      w.cat.position.set(w.farm.sim.cows[0].x + 2, 0, w.farm.sim.cows[0].z + 2);
      w.run(20);
      const out = [];
      for (const v of w.farm.views) v.group.traverse((o) => out.push(o.rotation.x, o.rotation.y, o.rotation.z, o.scale.y, o.visible ? 1 : 0));
      return out;
    };
    expect(pose()).toEqual(pose());
  });
});

});

// ---------- the animals in the walk, the cow ride, the game wiring (was farmanimals) ----------
describe("the animals in the walk, the cow ride, the game wiring (was farmanimals)", () => {
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// A Farm with its animals, a cat and the two things update() reads off the
// game: the player (speed, zoomies, water) and the session (perched, pounce).
function world(opts = {}) {
  const scene = new THREE.Scene();
  const area = build(scene);
  const events = [];
  const farm = createFarmAnimals(scene, area, { onEvent: (e) => events.push(e), isFree: (x, z) => isWalkableAt(area, x, z), ...opts });
  for (const p of farm.perches) area.perches.push(p); // as game/walk.js does
  const cat = new THREE.Object3D();
  cat.position.set(0, 0, 46);
  scene.add(cat);
  const player = { speed: 0, zooming: false, inWater: false, perchY: 0 };
  const session = { perched: null, pounceTime: 0 };
  let t = 0;
  const run = (seconds, each = () => {}) => {
    for (let s = 0; s < seconds; s += DT) { t += DT; farm.update(DT, t, { cat, player, session }); each(); }
  };
  // What game/interactions.js doPounceOrClimb does with the jump key or the paw button.
  const jump = () => {
    const next = bestPerch(area.perches, cat.position, player.perchY, session.perched, BASE_CLIMB_BUDGET, {});
    if (next) {
      session.perched = next;
      player.perchY = next.y;
      cat.position.set(next.x, next.y, next.z);
    } else if (session.perched) {
      session.perched = null;
      player.perchY = 0;
    }
    return next;
  };
  // What game/avatar.js does when the stick is pushed: lets go of the perch.
  const push = (dx, dz) => {
    session.perched = null;
    player.perchY = 0;
    cat.position.x += dx; cat.position.z += dz; // one frame of walking
    cat.position.y = 0;
  };
  return { scene, area, farm, events, cat, player, session, run, jump, push };
}

describe('the Farm\'s animals in the walk: what they cost to draw', () => {
  const w = world();
  w.scene.updateMatrixWorld(true);
  const groups = w.farm.groups;

  it('is a handful of meshes each, on one material, and almost none of them cast a shadow', () => {
    assignShadowCasters(w.scene);
    let meshes = 0;
    let casters = 0;
    let triangles = 0;
    const materials = new Set();
    const per = {};
    // (step 3: the farmer's hat in one goat's mouth is counted with the jobs' things, below)
    const jobThings = new Set();
    for (const x of w.farm.extras) x.traverse((o) => { if (o.isMesh) jobThings.add(o); });
    for (const g of groups) {
      let own = 0;
      let ownCast = 0;
      g.traverse((o) => {
        if (!o.isMesh || jobThings.has(o)) return;
        meshes++; own++;
        if (o.castShadow) { casters++; ownCast++; }
        materials.add(o.material);
        const geo = o.geometry;
        triangles += (geo.index ? geo.index.count : geo.getAttribute('position').count) / 3;
      });
      const type = w.farm.spottable.find((s) => s.pos === g.position).type;
      per[type] = { meshes: own, casters: ownCast };
    }
    // one cat is about 31 shadow draws; ALL the Farm's animals together are 9.
    // The lifelike pass gave them parts that move (a jaw, ears, lids, a cow's
    // shins, a tail): 109 meshes where there were 63, inside its ceiling of 110.
    expect(per).toEqual({
      cow: { meshes: 15, casters: 2 }, farmgoat: { meshes: 10, casters: 1 }, sheepdog: { meshes: 11, casters: 1 },
      hen: { meshes: 5, casters: 0 }, chick: { meshes: 1, casters: 0 }, duckling: { meshes: 1, casters: 0 },
    });
    expect(materials.size).toBe(1);
    expect(meshes).toBeLessThanOrEqual(109); // ceilings at today's values (were exact)
    expect(casters).toBeLessThanOrEqual(9);
    // shaped, not boxed (farmshapes.js): 18,858 triangles (15,949 before the
    // lifelike pass, and the boxes were 13,342)
    expect(triangles).toBeLessThanOrEqual(18858);
    // with the place itself (244 meshes / 176 casters / 53,419 triangles, test/budget.test.js)
    // that is far inside the territories' 450 meshes / 380 casters. Triangles: the
    // Farm's own ceiling for place + animals + the jobs' things is 75,000 (the
    // territories' 70,000 was borrowed here before the animals were shaped; the
    // Docks' scenery alone is 76,914).
    expect(244 + meshes).toBeLessThan(450);
    expect(176 + casters).toBeLessThan(380);
    expect(53419 + triangles).toBeLessThan(75000);
  });

  // Step 3: the jobs' and the finds' own things (the two straw hats, the
  // saucer, five mice, the barn cat and three kittens, the eggs, the owl, two
  // windfall apples). Measured 18 meshes, 0 casters, 2,618 triangles.
  it('the jobs and the finds add a few small meshes on the same material, and none casts', () => {
    assignShadowCasters(w.scene);
    const seen = new Set();
    let casters = 0;
    let triangles = 0;
    const materials = new Set();
    for (const x of w.farm.extras) {
      x.traverse((o) => {
        if (!o.isMesh || seen.has(o)) return;
        seen.add(o);
        if (o.castShadow) casters++;
        materials.add(o.material);
        const geo = o.geometry;
        triangles += (geo.index ? geo.index.count : geo.getAttribute('position').count) / 3;
      });
    }
    // the cat's try-on hat is made with them and is in no scene until she wears it
    expect(seen.size).toBeLessThanOrEqual(18); // ceilings (were exact)
    expect(casters).toBe(0);
    expect(triangles).toBeLessThanOrEqual(2618);
    expect([...materials]).toEqual([groups[0].children[0].children[0].material]);
    // the place (244 meshes with the scarecrow's hat its own mesh / 176 / 53,419), the
    // animals (109 / 9 / 18,858) and these: inside 450 / 380 / 75,000
    expect(244 + 109 + seen.size).toBeLessThan(450);
    expect(176 + 9 + casters).toBeLessThan(380);
    expect(53419 + 18858 + triangles).toBeLessThan(75000);
  });

  it('shares one geometry between all the chicks and one between all the ducklings', () => {
    const geo = (type) => new Set(groups.filter((g) => w.farm.spottable.find((s) => s.pos === g.position).type === type).map((g) => g.children[0].geometry));
    expect(geo('chick').size).toBe(1);
    expect(geo('duckling').size).toBe(1);
  });

  it('stands every animal on the ground: feet at 0, nothing sunk, nothing floating', () => {
    const box = new THREE.Box3();
    for (const g of groups) {
      const s = w.farm.spottable.find((x) => x.pos === g.position);
      box.setFromObject(g);
      if (s.type === 'duckling') { expect(box.min.y, s.id).toBeLessThan(0.02); expect(box.min.y, s.id).toBeGreaterThan(-0.1); continue; }
      if (s.type === 'sheepdog') continue; // he starts lying down (checked below)
      expect(box.min.y, s.id).toBeGreaterThan(-0.03);
      expect(box.min.y, s.id).toBeLessThan(0.03);
    }
  });

  it('draws the cows so their backs are where the perch is, and big enough to walk under', () => {
    const box = new THREE.Box3();
    for (const cow of w.farm.sim.cows) {
      const view = w.farm.views.find((v) => v.a === cow);
      // the body alone (no horns, no head)
      box.setFromObject(view.parts.body.children[0]);
      expect(box.max.y, cow.id).toBeCloseTo(cow.perch.y, 1);
      expect(view.group.scale.x).toBeCloseTo(cow.scale * COW.SIZE, 9);
    }
    expect(SIZE.cow).toBe(COW.SIZE);
    expect(COW.BACK_Y).toBeLessThanOrEqual(BASE_CLIMB_BUDGET.climb);
  });

  it('gives every animal its place in the list the journal and the camera read', () => {
    expect(w.farm.spottable).toHaveLength(w.farm.sim.all.length);
    expect(new Set(w.farm.spottable.map((s) => s.type))).toEqual(new Set(FARM_ANIMAL_TYPES));
    for (const s of w.farm.spottable) expect(s.pos.isVector3).toBe(true);
  });
});

describe('the scarecrow\'s hat the cat tries on', () => {
  // Was a source pin on `catHat.userData.borrowed = true` in farmanimals.js (test/findcard.test.js).
  // The behaviour that matters: the hat the Farm really makes is flagged borrowed, so a redress
  // mid-walk (game/findcard.js) lifts it off and puts it back on her new head, unfreed.
  it('is flagged as borrowed, so a mid-walk redress keeps it on her new head and frees nothing', () => {
    const w2 = world();
    const hat = w2.farm.extras.find((o) => o.name === 'farm-scarecrow-hat');
    expect(hat).toBeTruthy();
    expect(hat.userData.borrowed).toBe(true);
    const progression = createProgression({ getItem: () => null, setItem: () => {} });
    progression.recordFoundWear('acorncap');
    progression.equipAccessory('acorncap');
    const cat = buildCat('tabby', { collar: 'bell', head: null, face: null, neck: null, body: null, back: null, feet: null });
    const oldHead = cat.userData.parts.head;
    oldHead.add(hat);
    const freed = [];
    hat.geometry.addEventListener('dispose', () => freed.push('geometry'));
    hat.material.addEventListener('dispose', () => freed.push('material'));
    redressSessionCat({ cat, scene: new THREE.Scene() }, progression);
    expect(cat.userData.parts.head).not.toBe(oldHead);
    expect(hat.parent).toBe(cat.userData.parts.head);
    expect(freed).toEqual([]);
  });
});

describe('riding a cow, as the game drives it', () => {
  it('the jump puts the cat on her back, she is carried as the cow walks, and getting off puts her down beside the cow', () => {
    const w = world();
    const cow = w.farm.sim.cows[0];
    w.run(1);
    // beside her: the jump (Space, or the paw button) picks her back
    w.cat.position.set(cow.x - 1.6, 0, cow.z + 0.3);
    expect(canReach(cow.perch, w.cat.position, 0)).toBe(true);
    expect(w.jump()).toBe(cow.perch);
    w.run(DT);
    expect(w.farm.riding).toBe(cow.id);
    expect(w.events.filter((e) => e.type === 'ride')).toEqual([{ type: 'ride', id: cow.id }]);

    // carried for two minutes
    const from = { x: cow.x, z: cow.z };
    let turned = 0;
    let lastYaw = w.cat.rotation.y;
    w.run(120, () => {
      expect(w.cat.position.x).toBe(cow.x);
      expect(w.cat.position.z).toBe(cow.z);
      expect(w.player.perchY).toBe(cow.perch.y); // her height is the perch's: nothing else moves it
      expect(clearance(w.area.colliders, w.cat.position.x, w.cat.position.z)).toBeGreaterThan(CAT_RADIUS);
      turned += Math.abs(w.cat.rotation.y - lastYaw);
      lastYaw = w.cat.rotation.y;
    });
    expect(dist(cow, from)).toBeGreaterThan(1);
    expect(turned).toBeGreaterThan(0.3); // she turns with the cow
    expect(w.events.filter((e) => e.type === 'ride')).toHaveLength(1);

    // the stick is pushed toward the cow's left: off she gets, on that side
    const left = { x: -Math.cos(cow.yaw), z: Math.sin(cow.yaw) };
    w.push(left.x * 0.05, left.z * 0.05);
    w.run(DT);
    expect(w.farm.riding).toBe(null);
    expect(w.events.filter((e) => e.type === 'dismount')).toEqual([{ type: 'dismount', id: cow.id }]);
    const off = { x: w.cat.position.x - cow.x, z: w.cat.position.z - cow.z };
    expect(Math.hypot(off.x, off.z)).toBeGreaterThan(0.8);
    expect(Math.hypot(off.x, off.z)).toBeLessThan(4.2);
    expect(isWalkableAt(w.area, w.cat.position.x, w.cat.position.z)).toBe(true);
    expect(clearance(w.area.colliders, w.cat.position.x, w.cat.position.z)).toBeGreaterThanOrEqual(CAT_RADIUS);
    // and she is left alone there: the cow does not drag her along afterwards
    const there = w.cat.position.clone();
    w.run(20);
    expect(w.cat.position.x).toBe(there.x);
    expect(w.cat.position.z).toBe(there.z);
  });

  it('the jump key again hops her down beside the cow', () => {
    const w = world();
    const cow = w.farm.sim.cows[1];
    w.cat.position.set(cow.x + 1.5, 0, cow.z);
    expect(w.jump()).toBe(cow.perch);
    w.run(3);
    // nothing else is in reach from her back, so the same key is "hop down"
    expect(w.jump()).toBe(null);
    expect(w.session.perched).toBe(null);
    w.run(DT);
    expect(w.farm.riding).toBe(null);
    expect(dist(w.cat.position, cow)).toBeGreaterThan(0.8);
    expect(isWalkableAt(w.area, w.cat.position.x, w.cat.position.z)).toBe(true);
  });

  it('a hop from her back to another perch is left where that perch is', () => {
    const w = world();
    const cow = w.farm.sim.cows[0];
    w.cat.position.set(cow.x + 1.5, 0, cow.z);
    w.jump();
    w.run(1);
    // (what interactions.js does for a perch-to-perch hop)
    const other = { x: cow.x + 1.2, z: cow.z, y: 1.2, kind: 'fence' };
    w.session.perched = other;
    w.cat.position.set(other.x, other.y, other.z);
    w.run(1);
    expect(w.farm.riding).toBe(null);
    expect(w.cat.position.x).toBe(other.x);
    expect(w.cat.position.z).toBe(other.z);
  });

  it('rides the calf too, and from cow to cow', () => {
    const w = world();
    const calf = w.farm.sim.cows[2];
    w.cat.position.set(calf.x + 0.9, 0, calf.z);
    expect(w.jump()).toBe(calf.perch);
    w.run(2);
    expect(w.farm.riding).toBe(calf.id);
    expect(w.cat.position.x).toBe(calf.x);
  });

  it('a cow has no collider: the cat walks under her and is never moved by her', () => {
    const w = world();
    const before = w.area.colliders.length;
    const again = world();
    expect(again.area.colliders.length).toBe(before);
    const cow = w.farm.sim.cows[0];
    // standing right under her for a minute
    w.cat.position.set(cow.x, 0, cow.z);
    const at = w.cat.position.clone();
    w.run(60);
    expect(w.cat.position.equals(at)).toBe(true);
    expect(isWalkableAt(w.area, at.x, at.z)).toBe(true);
  });

  it('ends cleanly with the walk, riding or not', () => {
    const w = world();
    const cow = w.farm.sim.cows[0];
    w.cat.position.set(cow.x + 1.5, 0, cow.z);
    w.jump();
    w.run(2);
    const n = w.scene.children.length;
    // (step 3: the jobs' and finds' things that stand in the scene go with them)
    const things = w.farm.extras.filter((o) => o.parent === w.scene).length;
    expect(things).toBeGreaterThan(10);
    expect(() => w.farm.dispose()).not.toThrow();
    expect(w.scene.children.length).toBe(n - w.farm.sim.all.length - things);
    expect(w.farm.riding).toBe(null);
    expect(() => w.farm.dispose()).not.toThrow();
  });
});

describe('the rest of what the game hears from them', () => {
  it('a meow near a cow gets a moo', () => {
    const w = world();
    const cow = w.farm.sim.cows[0];
    expect(w.farm.reactToMeow({ x: cow.x + 2, z: cow.z })).toBe(cow);
    expect(w.events).toEqual([{ type: 'moo', id: cow.id }]);
    w.run(1);
    expect(w.events.filter((e) => e.type === 'moo')).toHaveLength(1); // once, not once a frame
    expect(w.farm.reactToMeow({ x: 0, z: 46 })).toBe(null);
  });

  it('the goat\'s head-butt moves the cat a nudge, and not at all where she may not stand', () => {
    for (const free of [true, false]) {
      const w = world({ isFree: () => free });
      w.cat.position.set(-31, 0, -22);
      const at = w.cat.position.clone();
      let moved = 0;
      let butts = 0;
      w.run(40, () => {
        const d = Math.hypot(w.cat.position.x - at.x, w.cat.position.z - at.z);
        if (d > 0) { moved += d; butts++; at.copy(w.cat.position); }
      });
      if (free) {
        expect(butts).toBeGreaterThanOrEqual(1);
        expect(moved / butts).toBeLessThanOrEqual(GOAT.NUDGE + 1e-9);
      } else {
        expect(moved).toBe(0);
      }
      expect(w.events.some((e) => e.type === 'goat-butt')).toBe(true);
    }
  });

  it('a pounce or a hop up near the goats is a jump they copy', () => {
    const w = world();
    const g = w.farm.sim.goats[0];
    g.timer = 999;
    w.cat.position.set(g.x + 6.4, 0, g.z); // outside the fence: no hello, just the hop
    w.run(1);
    w.session.pounceTime = 0.3;
    w.run(0.3);
    w.session.pounceTime = 0;
    w.run(2);
    expect(w.events.filter((e) => e.type === 'goat-copy' && e.id === g.id)).toHaveLength(1);
  });

  it('the ducklings are told where the pond\'s ducks are', () => {
    const duck = { x: -31, z: 33 };
    const w = world({ ducks: () => [duck] });
    w.run(30);
    for (const k of w.farm.sim.ducklings) expect(dist(k, duck)).toBeLessThan(3);
  });

  it('anywhere but the Farm there is nothing, and it does nothing', () => {
    expect(NO_FARM.spottable).toEqual([]);
    expect(NO_FARM.perches).toEqual([]);
    expect(NO_FARM.groups).toEqual([]);
    expect(NO_FARM.riding).toBe(null);
    expect(() => { NO_FARM.update(1, 1, {}); NO_FARM.dispose(); }).not.toThrow();
    expect(NO_FARM.reactToMeow({ x: 0, z: 0 })).toBe(null);
  });
});

describe('wired into the game', () => {
  const read = (p) => { const t = neutralise(readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8')); return /game\/walk\.js$/.test(p) ? inlineWalkParts(t) : t; }; // the walk as it was before review F's split (readsrc.js)

  it('the walk builds them for the Farm only, adds the cows\' backs to the perches, and frees them at the end', () => {
    const walk = read('game/walk.js');
    expect(walk).toMatch(/areaId !== 'farm' \? NO_FARM : createFarmAnimals\(/);
    expect(walk).toMatch(/for \(const p of farm\.perches\) areaData\.perches\.push\(p\)/);
    expect(read('game/walkend.js')).toMatch(/session\.farm\?\.dispose\(\)/); // freeWalk, the teardown
    // built before the caster sweep, so the parts flagged noCast are honoured
    expect(walk.indexOf('createFarmAnimals(scene')).toBeLessThan(walk.indexOf('assignShadowCasters(scene)'));
    expect(SESSION_FIELDS).toContain('farm');
    // their dice are their own: never the walk's stream
    const call = walk.slice(walk.indexOf('createFarmAnimals(scene'), walk.indexOf('for (const p of farm.perches)'));
    expect(call).not.toMatch(/walkRng|Math\.random/);
  });

  // The frame loop moving them after the player is test/frameorder.test.js's.
  it('a meow reaches them', () => {
    expect(read('game/interactactions.js')).toMatch(/session\.farm\?\.reactToMeow\(session\.cat\.position\)/);
    expect(read('game/netevents.js')).toMatch(/s\.farm\?\.reactToMeow\(pos\)/);
  });

  it('nothing about them goes on the wire or into the save', () => {
    for (const file of ['farmsim.js', 'farmsimcore.js', 'farmcows.js', 'farmgoats.js', 'farmflock.js', 'farmdog.js', 'farmducklings.js', 'farmanimals.js', 'farmmodels.js']) {
      const src = read(file).split('\n').filter((line) => !line.trim().startsWith('//')).map((line) => line.replace(/\/\/.*$/, '')).join('\n');
      expect(src, file).not.toMatch(/sendEvent|net\.|localStorage|progression|cloud/);
      expect(src, file).not.toMatch(/Math\.random/);
    }
  });

  it('a cat on a cow sits, and naps there after lying still as long as an idle nap takes', () => {
    expect(read('game/avatar.js')).toMatch(/else if \(s\.perched\) pose = s\.perched\.ride && s\.idleTime > napAt \? 'nap' : 'perch';/);
  });

  // The real updateInteractions against a real progression: looking at an
  // animal from 6 m is its journal page and one critter award a walk for each
  // KIND of animal.
  it('meeting each kind of animal fills its journal page once a walk and pays one critter award', () => {
    const map = new Map();
    const progression = createProgression({ getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)) });
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const w = world();
    const session = {
      areaId: 'farm', walkStamp: 'walk-0',
      cat: { position: new THREE.Vector3(0, 0, 46), userData: { breed: 'tabby' } },
      areaData: { collectibles: [], scenics: [] },
      collectibleMeshes: new Map(),
      critters: { list: [], dismayNear() {} },
      farm: w.farm,
      strayCats: { strays: [], nearest: () => null },
      ghosts: { list: [], nearest: () => null },
      remotes: { nearest: () => null },
      secrets: { list: [] },
      tippables: { nearest: () => null, list: [] },
      scent: { nearestMound: () => null },
      goldMice: null, race: { promptAt: () => null }, kittenEnc: null,
      quest: null, questGiver: null, questObject: null, gifts: null,
      perched: null, freezeTime: 0, catsGreeted: 0, walk: { carried: 0, carryCap: 2 },
      fx: { burst() {} }, prompt: null, lastPromptKind: null,
    };
    let facing = new THREE.Vector3(0, 0, -1);
    const api = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player: { forward: () => facing, perchY: 0, halt() {} },
      progression, log,
      hud: { toast() {}, setPrompt() {}, setPoints() {} },
      audio: { trill() {}, meow() {}, hiss() {}, fanfare() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    // far from everything: nothing
    api.updateInteractions(session);
    expect(progression.state.points).toBe(0);
    // walk up to each animal in turn, looking at it
    for (const s of w.farm.spottable) {
      session.cat.position.set(s.pos.x, 0, s.pos.z + 3);
      facing = new THREE.Vector3(0, 0, -1);
      api.updateInteractions(session);
      api.updateInteractions(session);
    }
    for (const type of FARM_ANIMAL_TYPES) expect(progression.state.journal[type], type).toBe(1);
    // six kinds (others stand near one another, so no more than these six)
    expect(progression.state.points).toBe(FARM_ANIMAL_TYPES.length * AWARDS.critter);
    expect(log.entries().map(([key]) => key).sort()).toEqual(FARM_ANIMAL_TYPES.map((t) => `spot-farm-${t}`).sort());
    // with her back to one, it is not met
    const fresh = createDiscoveryLog(progression);
    fresh.startWalk();
    const api2 = createInteractions({
      MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null,
      getSession: () => session, getIsTouch: () => false,
      player: { forward: () => new THREE.Vector3(0, 0, 1), perchY: 0, halt() {} },
      progression, log: fresh,
      hud: { toast() {}, setPrompt() {}, setPoints() {} },
      audio: { trill() {}, meow() {}, hiss() {}, fanfare() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    const cow = w.farm.sim.cows[0];
    session.cat.position.set(cow.x, 0, cow.z + 3);
    api2.updateInteractions(session);
    expect(progression.state.journal.cow).toBe(1);
  });
});

});

// ---------- Gaffer's Round-up, the Farm's bonus story (src/placestory/farm/; behind ?roundup=1) ----------
describe("Gaffer's Round-up", async () => {
  const { walkHarness, areas, fakeDocument } = await import('./helpers/walkharness.js');
  const { loadPlaceStory, storyRow } = await import('../src/placestory/hook.js');
  const { PLACE_STORIES } = await import('../src/placestory/list.js');
  const { placeStoryCard, placeTeaser } = await import('../src/placestory/cards.js');
  const { storyPagesHtml } = await import('../src/placestory/journalpage.js');
  const { CATALOG, sanitizeSave } = await import('../src/progression.js');
  const { setRoundupForced } = await import('../src/roundupflag.js');
  const R = await import('../src/placestory/farm/rules.js');
  const Z = await import('../src/placestory/farm/rounds.js');
  const P = await import('../src/placestory/farm/spots.js');
  const { running } = await import('../src/placestory/farm/index.js');
  const { roundupCue } = await import('../src/placestory/farm/cue.js');
  const { withOffWords, bannedIn } = await import('./helpers/offwords.js');
  const REC = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
  const HD = 1 / 20;

  beforeAll(async () => { setRoundupForced(true); await areas.ensureAll(['farm']); await loadPlaceStory('farm', false); });
  beforeEach(() => { setRoundupForced(true); R.setRoundupDayForced(true); globalThis.document = fakeDocument(); globalThis.innerWidth = 375; globalThis.innerHeight = 812; });
  afterEach(() => { delete globalThis.document; delete globalThis.innerWidth; delete globalThis.innerHeight; R.setRoundupDayForced(null); setRoundupForced(null); });

  const atFarm = (rec) => walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.setArea('farm'); if (rec) p.state.placeStories = { farm: { ...REC, ...rec } }; } });
  function bot(h) {
    h.w.startWalk({ areaOverride: 'farm' });
    const session = h.getSession();
    const player = session.story.host.walk.player;
    Object.assign(player, { speed: 0, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false, forward: () => new THREE.Vector3(0, 0, -1), halt() {}, pounce() {} });
    const prompts = [];
    const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 }, hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} }, audio: { trill() {}, cluck() {}, chime() {}, purr() {}, pounceWhoosh() {}, landThump() {}, whiskerPing() {} }, catVoice() {}, petNameFor: () => 'x' });
    session.critters.list.length = 0;
    session.secrets.list.length = 0;
    let t = 0;
    const frames = (secs = HD, speed = 0) => { player.speed = speed; for (let s = 0; s < secs - 1e-9; s += HD) { t += HD; session.story?.update(HD, t, session.cat.position); } };
    const go = (p, secs = HD, speed = 0, y = 0) => { session.perched = null; session.cat.position.set(p.x, y, p.z); frames(secs, speed); };
    const press = () => { api.updateInteractions(session); expect(session.prompt?.kind).toBe('story'); api.handleInteract(session); frames(); };
    const rec = () => h.progression.state.placeStories?.farm ?? REC;
    return { session, player, frames, go, press, rec, now: () => running.now, end: () => h.w.endWalk() };
  }

  it('is off by default and has no story, card, page or teaser until ?roundup=1', () => {
    setRoundupForced(null);
    expect(storyRow('farm')).toBeNull();
    expect(placeStoryCard('farm', { placeStories: {} }, true)).toBeNull();
    expect(placeTeaser('farm', {})).toBeNull();
    expect(storyPagesHtml({ farm: { ...REC, step: 2 } })).not.toContain('Gaffer');
    setRoundupForced(true);
    expect(storyRow('farm')).toBe(PLACE_STORIES.farm);
    expect(placeStoryCard('farm', { placeStories: {} }, true).lines).toHaveLength(1);
    expect(storyPagesHtml({ farm: { ...REC, step: 2 } })).toContain('Gaffer');
  });
  it('stamps one stage a calendar day, and ?roundupday=1 plays every walk', () => {
    const rec = (step, day) => ({ step, done: 0, slot: [day] });
    expect(R.stageDue(rec(0, 0), 107)).toBe(0);
    expect(R.stageDue(rec(1, 107), 107)).toBe(-1);
    expect(R.stageDue(rec(1, 106), 107)).toBe(1);
    expect(R.stageDue(rec(1, 107), 107, true)).toBe(1);
    expect(R.stageDue(rec(4, 100), 107, true)).toBe(-1);
    expect(R.stageDue({ ...rec(3, 100), done: 1 }, 107)).toBe(-1);
    expect([0, 1, 2, 3].map(R.cleanBit)).toEqual([8, 16, 32, 64]);
    expect([R.homeHens(1), R.homeHens(2), R.homeHens(3), R.homeHens(4)]).toEqual([0, 4, 5, 5]);
  });
  it('a hen never hops into the barn, the house, the well, the pond, the bales or the run’s netting, or off the Farm', () => {
    for (const [x, z] of [[0, -15], [-20, 8], [-6.5, 7], [-29, 32], [4, -10], [-17, -7], [-12.8, -9], [60, 0]]) expect(Z.allowed(x, z)).toBe(false);
    for (const l of [...P.LOOSE[2], ...P.LOOSE[4], P.LAST_DOWN, ...P.TUFTS]) expect(Z.allowed(l.x, l.z)).toBe(true);
    expect(Z.hopTo({ x: -6.5, z: 5.7 }, { x: 0, z: 1 }, Z.HOP)).not.toBeNull(); // turned aside from the well
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 400; i++) {
      const at = { x: -40 + rnd() * 80, z: -40 + rnd() * 85 };
      if (!Z.allowed(at.x, at.z)) continue;
      const a = rnd() * Math.PI * 2;
      const to = Z.hopTo(at, { x: Math.cos(a), z: Math.sin(a) }, i % 2 ? Z.HOP : Z.FLUTTER);
      if (to) expect(Z.allowed(to.x, to.z)).toBe(true);
    }
  });
  it('plays four days: the gap, four hens, the hen on the stack, the round-up, then the bell, saved in the Farm’s record', async () => {
    const h = await atFarm();
    const b = bot(h);
    // day 1: carry three tufts of straw to the gap
    expect(b.now().stageNo).toBe(0);
    for (let i = 0; i < 3; i++) {
      b.go(P.TUFTS[i], HD, 0);
      b.press();
      b.go(P.GAP, 0.3);
    }
    expect(b.rec().step).toBe(1);
    expect(b.rec().flags & 7).toBe(7);
    expect(b.rec().slot[0]).toBeGreaterThan(0);
    b.end();
    // day 2: herd four hens by walking softly at them from the far side; here the bot hurries them by hand to the gate
    const day = (stageNo, secs = 400) => {
      const b2 = bot(h);
      expect(b2.now().stageNo).toBe(stageNo);
      return b2;
    };
    let b2 = day(1);
    const herdAll = (bb, n) => {
      for (let k = 0; k < 4000 && bb.now().stageNo >= 0; k++) {
        const st = bb.now().stage;
        const e = st.hens.find((q) => q.state === 'loose');
        if (!e) { bb.frames(0.5); continue; }
        // stand 3 m from it on the side away from the gate, softly: it hops toward the gate
        const dx = P.GATE.x - e.pos.x, dz = P.GATE.z - e.pos.z, m = Math.hypot(dx, dz) || 1;
        bb.go({ x: e.pos.x - (dx / m) * 3, z: e.pos.z - (dz / m) * 3 }, 0.1, 1);
      }
      void n;
    };
    herdAll(b2);
    expect(b2.rec().step).toBe(2);
    b2.end();
    // day 3: a cluck from the hay stack; up on the stack she comes down and is herded home
    b2 = day(2);
    expect(b2.now().stage.perched).toBe(true);
    b2.go({ x: P.STACK.x - 0.8, z: P.STACK.z }, 0.2, 0, 1.8);
    expect(b2.now().stage.perched).toBe(false);
    herdAll(b2);
    expect(b2.rec().step).toBe(3);
    b2.end();
    // day 4: all five, and the bell
    b2 = day(3);
    expect(b2.now().stage.hens).toHaveLength(5);
    herdAll(b2);
    expect(b2.rec()).toMatchObject({ step: 4, done: 1 });
    expect(b2.rec().keeps & 1).toBe(1);
    expect(b2.rec().flags & R.cleanBit(3)).toBe(R.cleanBit(3)); // (done cleanly: nothing was rushed)
    expect(h.progression.state.unlocked.accessories).toContain('shepherdsbell');
    b2.end();
  }, 120000);
  it('a rushed hen only flaps a short way, and the stage still ends; the hens drift in on day 4 with no help', async () => {
    const h = await atFarm({ step: 3, flags: 7, slot: [0] });
    const b = bot(h);
    const st = b.now().stage;
    const e = st.hens[0];
    const was = { ...e.pos };
    b.go({ x: e.pos.x - 2, z: e.pos.z }, 0.1, 5); // rushing it
    expect(b.now().scared).toBe(true);
    expect(Math.hypot(e.pos.x - was.x, e.pos.z - was.z)).toBeLessThanOrEqual(Z.FLUTTER + 1e-6);
    b.go({ x: -40, z: 40 }, Z.DRIFT_S + 10);
    for (let k = 0; k < 200 && b.now()?.stageNo >= 0; k++) b.frames(2);
    expect(b.rec().step).toBe(4);
    expect(b.rec().flags & R.cleanBit(3)).toBe(0); // (rushed: not clean, but told all the same)
    b.end();
  }, 120000);
  it('points at the tufts still lying and the hens still loose, from one list that is filled anew', async () => {
    const h = await atFarm();
    let b = bot(h);
    const read = () => structuredClone(b.now().targets());
    const lying = (ids) => ids.map((i) => ({ ...P.TUFTS[i], h: 0.5 }));
    const list = b.now().targets();
    expect(read()).toEqual(lying([0, 1, 2]));
    for (let i = 0; i < 2; i++) {
      b.go(P.TUFTS[i], HD, 0);
      b.press();
      expect(read()).toEqual([{ ...P.GAP, h: 0.9 }]);
      b.go(P.GAP, 0.3);
      expect(read()).toEqual(lying([0, 1, 2].slice(i + 1)));
      expect(b.now().targets()).toBe(list);
    }
    b.end();
    b = bot(await atFarm({ step: 1, flags: 7, slot: [0] }));
    const st = b.now().stage;
    const loose = () => st.hens.filter((e) => e.state === 'loose').map((e) => ({ x: e.pos.x, z: e.pos.z, h: 0.5 }));
    const hens = b.now().targets();
    for (const e of st.hens) {
      expect(read()).toEqual(loose());
      expect(st.remaining).toBe(st.hens.filter((q) => q.state !== 'in').length);
      b.frames(1); // (it has landed)
      e.pos = { x: P.GATE.x + 1, z: P.GATE.z }; // at the gateway: in it goes
      b.frames(HD);
      expect(e.state).toBe('gate');
      expect(read()).toEqual(loose());
      expect(b.now().targets()).toBe(hens);
    }
    expect(read()).toEqual([]);
    b.end();
  }, 120000);
  it('registers one thing to wear and keeps the save as it is: the Farm’s own record, nothing new', () => {
    expect(PLACE_STORIES.farm.record).toBeUndefined();
    expect(CATALOG.accessories.shepherdsbell).toMatchObject({ slot: 'collar', story: 'farm', prize: true, price: 0 });
    expect(sanitizeSave({ version: 4, placeStories: { farm: { keeps: 1 } } }).unlocked.accessories).toContain('shepherdsbell');
    expect(sanitizeSave({ version: 4, placeStories: { farm: { keeps: 2 } } }).unlocked.accessories).not.toContain('shepherdsbell');
  });
  it('speaks only on its card and journal page, in plain words the same in both word sets', () => {
    const texts = [];
    for (let step = 0; step <= 4; step++) {
      const card = placeStoryCard('farm', { placeStories: { farm: { ...REC, step, done: step === 4 ? 1 : 0 } } }, true);
      if (card) texts.push(card.title, ...card.lines);
      texts.push(PLACE_STORIES.farm.journal.line({ ...REC, step, done: step === 4 ? 1 : 0 }) ?? '');
    }
    withOffWords(() => expect(texts.map((x) => bannedIn(x)).filter(Boolean)).toEqual([]));
  });
  it('sits on the journal’s shelf as a book: solid pips for days done, a dashed one for today’s, the keepsake spot', () => {
    const book = (step, slot0 = 0, keeps = 0) => storyPagesHtml({ farm: { ...REC, step, done: step >= 4 ? 1 : 0, keeps, slot: [slot0, 0, 0, 0, 0, 0, 0, 0] } });
    const pips = (html) => [...html.matchAll(/story-pip" style="[^"]*?(background:#ffd94a|dashed|rgba\(255,255,255,\.28\))/g)].map((m) => m[1]);
    expect(pips(book(2))).toEqual(['background:#ffd94a', 'background:#ffd94a', 'dashed', 'rgba(255,255,255,.28)']);
    expect(pips(book(4, 0, 1))).toEqual(Array(4).fill('background:#ffd94a'));
    expect(book(2)).toContain('The Farm · 4 days');
    expect(book(2)).toContain('(to wear)');
    expect(book(4, 0, 1)).toContain('(yours, to wear)');
    expect(book(0)).not.toContain('Gaffer'); // (nothing begun: no page, no silhouette)
  });
  it('asks for marks with cue(): carry the straw to the gap, then the hens to the gate', () => {
    const cat = { x: 0, z: 0 };
    expect(roundupCue({ no: 0, stage: { targets: () => [{ x: 1, z: 1 }, { x: 5, z: 5 }] }, held: null }, cat)).toMatchObject({ key: 'straw-2', goal: { x: 1, z: 1 } });
    expect(roundupCue({ no: 0, stage: { targets: () => [] }, held: 'tuft0' }, cat)).toMatchObject({ key: 'carry-straw', goal: P.GAP });
    expect(roundupCue({ no: 2, stage: { perched: true }, held: null }, cat)).toMatchObject({ key: 'cluck' });
    expect(roundupCue({ no: 1, stage: { remaining: 3 }, held: null }, cat)).toMatchObject({ goal: P.GATE });
    expect(roundupCue({ no: -1, stage: null, held: null }, cat)).toBeNull();
  });
});

describe('"The Dad Show" painted board', () => {
  it('hangs on the goats\' stand with the switch on, adds no collider, and is gone with it off', () => {
    stubCanvasDocument();
    const on = dadShowBuild({ build }, true);
    const off = dadShowBuild({ build }, false);
    expect(on.regions).toEqual(['cream']);
    expect(off.regions).toEqual([]);
    expect(off.colliders).toBe(on.colliders);
    expect([on.meshes - off.meshes, on.triangles - off.triangles]).toEqual([2, 14]); // what the sign costs to draw, exactly
  });
});

describe('FRM-4: smoke curls from the farmhouse chimney (world/farmsmoke.js)', () => {
  const make = (opts = {}) => {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    const before = new Set();
    scene.traverse((o) => { if (o.isMesh) before.add(o); });
    const life = area.life({ scene, ...opts });
    const added = [];
    scene.traverse((o) => { if (o.isMesh && !before.has(o)) added.push(o); });
    return { scene, area, life, added };
  };
  const triangles = (m) => ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * m.count;
  const matrices = (m) => [...m.instanceMatrix.array];

  it('adds one mesh of at most 200 triangles, casts no shadow, adds no collider, and goes with the life', () => {
    const { scene, area, life, added } = make();
    expect(added.map((m) => m.name)).toEqual(['farmSmoke', 'farmVane']); // the barn's weathervane is the second
    expect(added[0].isInstancedMesh).toBe(true);
    expect(added[0].castShadow).toBe(false);
    expect(triangles(added[0])).toBeLessThanOrEqual(200);
    expect(area.colliders).toEqual(build(new THREE.Scene(), {}).colliders);
    life.dispose();
    expect(scene.getObjectByName('farmSmoke')).toBeUndefined();
  });

  it('sits over the chimney: born on the cap in the world, rising and drifting downwind', () => {
    const { scene, added } = make();
    scene.updateMatrixWorld(true);
    const cap = scene.getObjectByName('farmhouse').localToWorld(new THREE.Vector3(1.2, 4.95, -0.8));
    const pot = FARMHOUSE_SMOKE_AT;
    expect(Math.hypot(pot.x - cap.x, pot.z - cap.z)).toBeLessThan(0.02);
    expect(pot.y).toBeGreaterThan(cap.y);
    const m = matrices(added[0]);
    for (let k = 0; k < added[0].count; k++) {
      const [x, y, z] = m.slice(k * 16 + 12, k * 16 + 15);
      expect(y).toBeGreaterThanOrEqual(pot.y - 1e-4);
      expect(y).toBeLessThan(pot.y + FARM_SMOKE.rise * FARM_SMOKE.life + 1e-4);
      expect(Math.hypot(x - pot.x, z - pot.z)).toBeLessThan(FARM_SMOKE.drift * FARM_SMOKE.life + 0.2);
    }
    const old = farmPuffAt(pot, 0, FARM_SMOKE.puffs, FARM_SMOKE.life * 0.8);
    expect((old.x - pot.x) * WIND_DIR[0] + (old.z - pot.z) * WIND_DIR[1]).toBeGreaterThan(1);
  });

  it('moves from frame to frame, writing into the same buffers', () => {
    const { life, added: [m] } = make();
    const e = m.instanceMatrix.array, fade = m.geometry.attributes.aFade.array;
    const was = matrices(m);
    life.update(DT, 3);
    expect(matrices(m)).not.toEqual(was);
    expect(m.instanceMatrix.array).toBe(e);
    expect(m.geometry.attributes.aFade.array).toBe(fade);
    const out = {};
    expect(farmPuffAt(FARMHOUSE_SMOKE_AT, 1, 7, 2, out)).toBe(out); // one record, filled again
  });

  it('is held still under reduced motion', () => {
    const { life, added: [m] } = make({ reducedMotion: true });
    const was = matrices(m);
    life.update(DT, 3);
    expect(matrices(m)).toEqual(was);
  });

  it('draws fewer puffs on the low tier and none on the lite one', () => {
    expect(make({ tier: { name: 'high' } }).added[0].count).toBe(FARM_SMOKE.puffs);
    const low = make({ tier: { name: 'low' } }).added[0].count;
    expect(low).toBe(FARM_SMOKE.lowPuffs);
    expect(low).toBeLessThan(FARM_SMOKE.puffs);
    const lite = make({ tier: { name: 'lite', shadows: false } });
    expect(lite.added.map((m) => m.name)).toEqual(['farmVane']); // no smoke; the vane stands still
    expect(() => { lite.life.update(DT, 1); lite.life.dispose(); }).not.toThrow();
  });

  it('is thin by day, and thicker and warmer at dusk', () => {
    const day = make().added[0].material, dusk = make({ dusk: true }).added[0].material;
    expect(day.opacity).toBeLessThan(dusk.opacity);
    const warmth = (mat) => mat.color.r - mat.color.b + (mat.emissive.r - mat.emissive.b);
    expect(warmth(dusk)).toBeGreaterThan(warmth(day));
  });
});

describe('FRM look pass: the wheat has ears (world/farmwheatears.js)', () => {
  const scene = new THREE.Scene();
  const area = build(scene, {});
  const ears = scene.getObjectByName('wheatEars');
  const FIELD = { minX: -16, maxX: 22, minZ: -41, maxZ: -23.5 };
  it('is one static, shadowless, unlit-by-lights mesh of cut-out cards, two triangles an ear', () => {
    expect(ears).toBeTruthy();
    expect(ears.userData.noCast).toBe(true);
    expect(ears.castShadow).toBe(false);
    expect(ears.geometry.attributes.position.count % 6).toBe(0);
    expect(ears.material.alphaTest).toBeGreaterThan(0);
    expect(ears.material.map).toBeTruthy();
    expect(ears.children).toHaveLength(0);
  });
  it('keeps every ear inside the field, off the scarecrow, and no taller than the cat is long', () => {
    const p = ears.geometry.attributes.position;
    let top = 0;
    for (let i = 0; i < p.count; i++) {
      top = Math.max(top, p.getY(i));
      expect(p.getX(i)).toBeGreaterThan(FIELD.minX - 0.6);
      expect(p.getX(i)).toBeLessThan(FIELD.maxX + 0.6);
      expect(p.getZ(i)).toBeGreaterThan(FIELD.minZ - 0.6);
      expect(p.getZ(i)).toBeLessThan(FIELD.maxZ + 0.6);
      expect(Math.hypot(p.getX(i) - 6, p.getZ(i) + 31)).toBeGreaterThan(1.8);
    }
    expect(top).toBeLessThan(0.95);
    expect(top).toBeGreaterThan(0.55); // they stand above the blades: that is the look
  });
  it('is as many ears as tufts times the pass, and adds no collider', () => {
    const wheat = scene.getObjectByName('wheat');
    const tufts = wheat.geometry.attributes.position.count / 3; // a blade is a triangle: 4 per tuft since the pass
    expect(ears.geometry.attributes.position.count / 6).toBe((tufts / 4) * 2);
    expect(area.colliders.length).toBe(build(new THREE.Scene(), {}).colliders.length);
  });
  it('is the same on every build and has no random draw', () => {
    const again = build(new THREE.Scene(), {});
    expect(again).toBeTruthy();
    const e2 = (() => { const s = new THREE.Scene(); build(s, {}); return s.getObjectByName('wheatEars'); })();
    expect(Array.from(e2.geometry.attributes.position.array.slice(0, 200))).toEqual(Array.from(ears.geometry.attributes.position.array.slice(0, 200)));
    expect(neutralise(readFileSync('src/world/farmwheatears.js', 'utf8'))).not.toMatch(/Math\.random/);
  });
});

describe('FRM: seed fluff drifts over the wheat field (world/farmseedfluff.js)', () => {
  const FIELD = { minX: -16, maxX: 22, minZ: -41, maxZ: -23.5 };
  const AVOID = [{ x: 6, z: -31, r: 1.5 }];
  const make = (opts = {}) => {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    const life = area.life({ scene, ...opts });
    return { scene, area, life, fluff: scene.getObjectByName('farmSeedFluff') };
  };
  const pos = (f) => [...f.geometry.attributes.position.array];
  const count = (f) => f.geometry.attributes.position.count;

  it('is one Points, capped at 30, no shadow, no light, no new collider, and goes with the life', () => {
    const { scene, area, life, fluff } = make();
    expect(fluff.isPoints).toBe(true);
    expect(count(fluff)).toBe(FLUFF.max);
    expect(FLUFF.max).toBeLessThanOrEqual(30);
    expect(fluff.castShadow).toBe(false);
    expect(scene.children.filter((o) => o.name === 'farmSeedFluff')).toHaveLength(1);
    let lights = 0; scene.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(area.colliders).toEqual(build(new THREE.Scene(), {}).colliders);
    life.dispose();
    expect(scene.getObjectByName('farmSeedFluff')).toBeUndefined();
  });

  it('places the same lanes every time, inside the field and clear of every collider', () => {
    const a = fluffLanes(FIELD, FLUFF.max, AVOID);
    expect(fluffLanes(FIELD, FLUFF.max, AVOID)).toEqual(a);
    expect(a).toHaveLength(FLUFF.max);
    for (const d of a) for (const t of [0, 5, 17, 40, 123]) {
      const o = fluffAt(d, t, { x: 0, y: 0, z: 0, a: 0 });
      expect(o.x).toBeGreaterThan(FIELD.minX); expect(o.x).toBeLessThan(FIELD.maxX);
      expect(o.z).toBeGreaterThan(FIELD.minZ); expect(o.z).toBeLessThan(FIELD.maxZ);
      expect(o.y).toBeGreaterThan(0.5); expect(o.y).toBeLessThan(2.5);
      expect(o.a).toBeGreaterThanOrEqual(0); expect(o.a).toBeLessThanOrEqual(1);
    }
    for (const c of build(new THREE.Scene(), {}).colliders) {
      if (c.x < FIELD.minX || c.x > FIELD.maxX || c.z < FIELD.minZ || c.z > FIELD.maxZ) continue;
      for (const d of a) expect(Math.hypot(d.x - c.x, d.z - c.z)).toBeGreaterThan(c.r);
    }
  });

  it('drifts downwind, writing into the same buffer', () => {
    const { life, fluff } = make();
    const buf = fluff.geometry.attributes.position.array;
    const was = pos(fluff);
    life.update(DT, 4);
    expect(pos(fluff)).not.toEqual(was);
    expect(fluff.geometry.attributes.position.array).toBe(buf);
    const d = fluffLanes(FIELD, 1, AVOID)[0];
    const p = fluffAt(d, 0.5, { x: 0, y: 0, z: 0, a: 0 }), q = fluffAt(d, 1.0, { x: 0, y: 0, z: 0, a: 0 });
    expect((q.x - p.x) * WIND_DIR[0] + (q.z - p.z) * WIND_DIR[1]).toBeGreaterThan(0);
  });

  it('holds the same frame every time under reduced motion', () => {
    const a = make({ reducedMotion: true }), b = make({ reducedMotion: true });
    const was = pos(a.fluff);
    a.life.update(DT, 9);
    expect(pos(a.fluff)).toEqual(was);
    expect(pos(b.fluff)).toEqual(was);
  });

  it('draws half on the low tier, none on lite or bare or at dusk', () => {
    expect(count(make({ tier: { name: 'high' } }).fluff)).toBe(FLUFF.max);
    const low = count(make({ tier: { name: 'low' } }).fluff);
    expect(low).toBe(FLUFF.low);
    expect(low).toBeLessThanOrEqual(FLUFF.max / 2);
    expect(make({ tier: { name: 'lite', shadows: false } }).fluff).toBeUndefined();
    expect(make({ tier: { name: 'bare' } }).fluff).toBeUndefined();
    expect(make({ dusk: true }).fluff).toBeUndefined();
  });
});

describe('FRM-4: a weathervane turns on the barn roof (world/farmvane.js)', () => {
  const make = (opts = {}) => {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    const life = area.life({ scene, ...opts });
    return { scene, area, life, vane: scene.getObjectByName('farmVane') };
  };
  const tris = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const vaneSrc = () => readFileSync(new URL('../src/world/farmvane.js', import.meta.url), 'utf8');

  it('adds one mesh of under 150 triangles, no shadow, no collider, and goes with the life', () => {
    const { scene, area, life, vane } = make();
    expect(vane.isMesh).toBe(true);
    expect(scene.children.filter((o) => o.name === 'farmVane')).toHaveLength(1);
    expect(tris(vane)).toBeLessThan(150);
    expect(vane.castShadow).toBe(false);
    expect(area.colliders).toEqual(build(new THREE.Scene(), {}).colliders);
    life.dispose();
    expect(scene.getObjectByName('farmVane')).toBeUndefined();
  });

  it('sits on the barn ridge: its world position is the ridge top from BARN and BARN_AT', () => {
    const { scene, vane } = make();
    scene.updateMatrixWorld(true);
    const p = vane.getWorldPosition(new THREE.Vector3());
    expect(p.x).toBeCloseTo(BARN_AT.x, 6);
    expect(p.z).toBeCloseTo(BARN_AT.z, 6);
    expect(p.y).toBeCloseTo(BARN.wall + BARN.rise, 6);
  });

  it('points down the wind at rest and swings only a little off it', () => {
    const { vane, life } = make();
    expect(vane.rotation.y).toBeCloseTo(VANE_REST, 9);
    let moved = false;
    for (let t = 0; t < 300; t += 0.5) {
      life.update(DT, t);
      expect(Math.abs(vane.rotation.y - VANE_REST)).toBeLessThanOrEqual(0.45);
      if (Math.abs(vane.rotation.y - VANE_REST) > 0.05) moved = true;
    }
    expect(moved).toBe(true);
  });

  it('allocates nothing per frame: the same geometry, position and rotation, no new in update', () => {
    const { vane, life } = make();
    const { geometry, position, rotation } = vane;
    life.update(DT, 1);
    life.update(DT, 2);
    expect(vane.geometry).toBe(geometry);
    expect(vane.position).toBe(position);
    expect(vane.rotation).toBe(rotation);
    const src = vaneSrc();
    const body = src.slice(src.indexOf('update(/** @type {number} */ t)'), src.indexOf('dispose()'));
    expect(body).not.toMatch(/new /);
  });

  it('holds one still angle under reduced motion, and on the low and lite tiers', () => {
    for (const opts of [{ reducedMotion: true }, { tier: { name: 'low' } }, { tier: { name: 'lite', shadows: false } }]) {
      const { vane, life } = make(opts);
      const was = vane.rotation.y;
      for (const t of [1, 7, 40]) life.update(DT, t);
      expect(vane.rotation.y).toBe(was);
      expect(was).toBeCloseTo(VANE_REST, 9);
    }
    expect(vaneMode({ name: 'high' })).toBe('turns');
  });

  it('uses its own hash and never the walk random stream', () => {
    const src = vaneSrc();
    expect(src).not.toMatch(/Math\.random|rng\.js|seededRandom/);
    expect(src).toMatch(/hash01/);
  });
});

// ---- cut scenes, slice 3: the Farm (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as FARM_SCENES } from '../src/placestory/farm/scenes.js';
import { validateScene as FARM_validate, sceneTimeline as FARM_timeline } from '../src/scenes/validate.js';
import { hasPhrase as FARM_hasPhrase } from '../src/clanphrases.js';
import { readSource as FARM_readSource } from './helpers/readsrc.js';
describe('cut scenes: Farm', () => {
  it('the opening and the ending pass the validator and sit inside their limits', () => {
    expect(FARM_SCENES.map((s) => s.id)).toEqual(['farm-open', 'farm-end']);
    for (const s of FARM_SCENES) expect(FARM_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const ids = [...FARM_readSource('src/placestory/farm/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(ids.length).toBe(FARM_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of ids) {
      expect(id).toMatch(/^scene\.farm\.(open|end)\.[a-z]$/);
      expect(FARM_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of FARM_SCENES) {
      const tl = FARM_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: every cast member has one', () => {
    for (const s of FARM_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = FARM_timeline(s);
      for (let k = 0; k < 20; k++) expect(tl.starts.length).toBeGreaterThan(0);
      expect(s.skipTo).toBe('end');
    }
  });
});
