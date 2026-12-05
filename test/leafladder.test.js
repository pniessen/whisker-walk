// TRIAL (docs/trials/leaf-ladder.md): the Greenhouse leaf ladder prototype, a development-server switch only.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { stubCanvasDocument } from './helpers/canvas.js';
import { bestPerch, stickTakesOff } from '../src/climbing.js';
import { createEmitter } from '../src/events.js';

stubCanvasDocument();
const L = await import('../src/dev/leafladder.js');
const Live = await import('../src/dev/leafladderlive.js');
const { greenhouseArea, GREENHOUSE_BOUNDS, TREE_SPOTS } = await import('../src/world/greenhouseplan.js');
const Greenhouse = await import('../src/world/greenhouse.js');
const { splitTrees } = await import('../src/dev/leafwillow.js');
const { CAT_LOOK_Y } = await import('../src/cat/model.js');
const { createPlayer } = await import('../src/player.js');

// a six-leaf ladder that fits from the root: south, south, east, east, north, north
const PATH = [4, 4, 6, 6, 0, 0];

// every ladder that can be grown from the root: one yaw per bud
function ladders(leaves = [], out = []) {
  for (let s = 0; s < L.SLOTS; s++) {
    const leaf = L.nextLeaf(leaves, L.slotYaw(s));
    if (!leaf) continue;
    const next = [...leaves, leaf];
    out.push(next);
    if (next.length < L.BUDS) ladders(next, out);
  }
  return out;
}
const ALL = ladders();

describe('the switch', () => {
  it('is on only on the development server with ?ladder=1', () => {
    expect(L.ladderWanted('?ladder=1', true)).toBe(true);
    expect(L.ladderWanted('?greenhouse=1&ladder=1', true)).toBe(true);
    expect(L.ladderWanted('?ladder=1', false)).toBe(false);
    for (const q of ['', '?ladder=0', '?ladder=2', '?greenhouse=1']) expect(L.ladderWanted(q, true), q).toBe(false);
  });
  it('is imported by main.js only behind import.meta.env.DEV', () => {
    const lines = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').split('\n').filter((l) => l.includes('./dev/leafladder'));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/if \(import\.meta\.env\.DEV && [^)]*ladder=1/);
  });
});

describe('aiming and growing', () => {
  it('snaps the camera yaw to eight aims, 45 degrees each', () => {
    expect(L.SLOTS).toBe(8);
    expect(L.slotOf(0)).toBe(0);
    expect(L.slotOf(Math.PI / 8 - 0.01)).toBe(0);
    expect(L.slotOf(Math.PI / 8 + 0.01)).toBe(1);
    expect(L.slotOf(-Math.PI / 4)).toBe(7);
    expect(L.slotOf(Math.PI * 10)).toBe(0);
  });
  it('puts the next leaf one hop higher, the way the camera looks', () => {
    const a = L.nextLeaf([], 0);
    expect(a).toMatchObject({ x: L.ROOT.x, z: L.ROOT.z - L.STEP, y: L.RISE });
    const b = L.nextLeaf([a], -Math.PI / 2); // looking toward +x
    expect(b.x).toBeCloseTo(a.x + L.STEP);
    expect(b.z).toBeCloseTo(a.z);
    expect(b.y).toBeCloseTo(2 * L.RISE);
  });
  it('has a fixed number of buds', () => {
    const l = L.createLadder();
    expect(l.grow(0)).toBeNull(); // not planted yet
    l.plant();
    let n = 0;
    for (let i = 0; i < 20; i++) if (l.grow(L.slotYaw(PATH[i % 6]))) n++;
    expect(n).toBe(L.BUDS);
    expect(l.budsLeft).toBe(0);
    expect(l.next(0)).toBeNull();
  });
  it('shows nothing where a leaf cannot fit: the trees, the west edge, or back over a leaf', () => {
    const bad = [];
    for (const lad of ALL) {
      const p = lad.at(-1);
      for (const [x, z] of TREE_SPOTS) if (Math.hypot(p.x - x, p.z - z) < (p.y > 2 ? 2.4 : 1)) bad.push(['tree', p]);
      if (p.y > 2 && Math.hypot(p.x - L.WILLOW[0], p.z - L.WILLOW[1]) < 3) bad.push(['willow', p]);
      if (p.x < GREENHOUSE_BOUNDS.minX + 4.5) bad.push(['edge', p]);
      for (const q of lad.slice(0, -1)) if (Math.hypot(p.x - q.x, p.z - q.z) < 0.9 && p.y - q.y <= 2.5) bad.push(['over', p]);
    }
    expect(bad).toEqual([]);
    const a = L.nextLeaf([], 0);
    const b = L.nextLeaf([a], 0);
    expect(L.nextLeaf([a, b], Math.PI)).toBeNull(); // straight back over leaf one
    expect(L.WILLOW).toEqual([-34.5, 12.5, 9]);
  });
  it('the twinkle can be reached with the buds, but not by every ladder', () => {
    const won = ALL.filter((lad) => L.besideTwinkle(lad.at(-1)));
    expect(won.length).toBeGreaterThan(0);
    expect(won.length).toBeLessThan(ALL.length / 20);
  });
});

describe('C4: the real jump rule, with the leaves the walk lists', () => {
  it('from every leaf of every ladder: up one, nothing from the top (so she hops down), leaf one from the ground', () => {
    const area = greenhouseArea().perches;
    const spring = { climb: 2.2, reachHigh: 2.6, reachLow: 1.2, climbKinds: {} };
    const wrong = { up: 0, top: 0, ground: 0 };
    let presses = 0;
    for (const lad of ALL) {
      const mine = lad.map(L.perchOf);
      const k = lad.length - 1; // the newest leaf
      for (const budget of [undefined, spring]) {
        presses++;
        // on the leaf below the newest (the list is that leaf and up), or on the ground by the root
        const on = k === 0 ? null : mine[k - 1];
        if (bestPerch([...area, ...mine.slice(Math.max(0, k - 1))], k === 0 ? L.ROOT : on, on ? on.y : 0, on, budget) !== mine[k]) wrong.up++;
        if (bestPerch([...area, mine[k]], mine[k], mine[k].y, mine[k], budget) !== null) wrong.top++;
        if (bestPerch([...area, ...mine], L.ROOT, 0, null, budget) !== mine[0]) wrong.ground++;
      }
    }
    expect(presses).toBeGreaterThan(1000);
    expect(wrong).toEqual({ up: 0, top: 0, ground: 0 });
  });
});

// The walk with the real player: jump is game/interactactions.js's two branches, and `frame` is the order of a real
// frame (the player moves, avatar.js's let-go rule, then the trial's tick).
function rig() {
  const area = greenhouseArea();
  const cat = new THREE.Group();
  cat.position.set(L.ROOT.x, 0, L.ROOT.z + 1);
  const session = { areaId: 'greenhouse', areaData: area, scene: new THREE.Scene(), cat, perched: null, perchHold: null };
  const camera = new THREE.PerspectiveCamera(70, 375 / 812, 0.1, 300);
  const player = createPlayer(camera, null, { headless: true });
  player.setAvatar(cat, 3.5);
  player.enable();
  const bus = createEmitter();
  let ms = 0;
  const ctl = Live.install({ getSession: () => session, player, bus, camera, doc: null, raf: null, now: () => (ms += 1000 / 60) });
  const frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      player.update(1 / 60, area.colliders, area.bounds);
      if (stickTakesOff(session, player.inputActive)) { session.perched = null; player.perchY = 0; }
      player.speedFactor = session.perched ? 0 : 1;
      ctl.tick();
    }
  };
  const meow = () => { bus.emit('guide:did', { what: 'meow' }); ctl.tick(); };
  const jump = () => {
    const next = bestPerch(session.areaData.perches, cat.position, player.perchY, session.perched);
    if (next) {
      session.perched = next; session.perchHold = player.inputActive ? next : null;
      player.perchY = next.y; player.halt(); player.speedFactor = 0; cat.position.set(next.x, next.y, next.z);
    } else if (session.perched) { session.perched = null; player.perchY = 0; cat.position.y = 0; }
    frame();
    return next;
  };
  const stick = (x, z) => player.setTouchMove(x || z ? { x, z, mag: Math.min(1, Math.hypot(x, z)) } : null);
  const turn = (v) => { player.setViewYaw(v); frame(); };
  const climb = (n) => { meow(); for (const slot of PATH.slice(0, n)) { turn(L.slotYaw(slot)); meow(); jump(); } };
  return { session, player, camera, cat, ctl, frame, meow, jump, stick, turn, climb };
}
const named = (scene, n) => scene.children.find((c) => c.name === n);

describe('the walk', () => {
  it('plant, aim, confirm, hop on, aim again; the outline, stem and shadow are where the leaf grows', () => {
    const r = rig();
    r.frame();
    expect(r.ctl.ladder.planted).toBe(false);
    r.meow();
    expect(r.ctl.ladder.planted).toBe(true);
    expect(r.ctl.ladder.leaves).toHaveLength(0);
    const ghost = named(r.session.scene, 'ladderGhost');
    const stem = named(r.session.scene, 'ladderStem');
    const shadow = named(r.session.scene, 'ladderShadow');
    let from = new THREE.Vector3(L.ROOT.x, 0, L.ROOT.z);
    for (const s of [4, 6]) {
      r.turn(L.slotYaw(s) + 0.1);
      const at = ghost.position.clone();
      expect(ghost.visible && stem.visible && shadow.visible).toBe(true);
      expect([shadow.position.x, shadow.position.z]).toEqual([at.x, at.z]);
      const ends = [-0.5, 0.5].map((y) => new THREE.Vector3(0, y * stem.scale.y, 0).applyQuaternion(stem.quaternion).add(stem.position));
      expect(ends[0].distanceTo(from)).toBeLessThan(0.01);
      expect(ends[1].distanceTo(at)).toBeLessThan(0.11);
      r.meow();
      const leaf = r.ctl.ladder.leaves.at(-1);
      expect([leaf.x, leaf.y, leaf.z]).toEqual(at.toArray());
      expect(r.jump()).toMatchObject({ x: leaf.x, y: leaf.y, z: leaf.z });
      from = at;
    }
    expect(r.ctl.ladder.leaves).toHaveLength(2);
    expect(r.cat.rotation.y).toBeCloseTo(L.slotYaw(6)); // on the top leaf she faces the aim
  });
  it('meow grows only from the root before the first leaf and from the top leaf after it', () => {
    const r = rig();
    r.meow();
    r.cat.position.set(20, 0, 20);
    r.meow();
    expect(r.ctl.ladder.leaves).toHaveLength(0);
    r.cat.position.set(L.ROOT.x, 0, L.ROOT.z + 1);
    r.meow();
    expect(r.ctl.ladder.leaves).toHaveLength(1);
    r.meow(); // still on the ground: no second leaf
    expect(r.ctl.ladder.leaves).toHaveLength(1);
  });
  it('C2: on every leaf, no stick push of any direction, strength or length moves or drops her', () => {
    const r = rig();
    r.meow();
    for (const slot of PATH) {
      r.turn(L.slotYaw(slot));
      r.meow();
      r.jump();
      r.stick(0, 0); r.frame(2);
      const on = r.session.perched;
      const at = r.cat.position.toArray();
      for (let a = 0; a < 16; a++) for (const mag of [0.2, 0.5, 1]) {
        r.stick(Math.cos((a * Math.PI) / 8) * mag, Math.sin((a * Math.PI) / 8) * mag);
        r.frame(a % 2 ? 90 : 3);
        r.stick(0, 0); r.frame();
        expect(r.session.perched).toBe(on);
        expect(r.cat.position.toArray()).toEqual(at);
      }
      r.turn(L.slotYaw(slot));
    }
  });
  it('C2: left and right turn the aim, up and down do not, and dragging never moves her', () => {
    const r = rig();
    r.climb(2);
    r.player.setViewYaw(0); r.frame();
    r.stick(1, 0); r.frame(60);
    expect(r.player.viewYaw()).toBeCloseTo(-L.TURN_RATE, 1); // right looks right
    r.stick(-1, 0); r.frame(60);
    expect(r.player.viewYaw()).toBeCloseTo(0, 1);
    r.stick(0, 1); r.frame(60);
    expect(r.player.viewYaw()).toBeCloseTo(0, 1);
    r.player.addOrbit(200, 0); r.frame();
    expect(r.session.perched).toBeTruthy();
  });
  it('a stick still held as she lands does not turn the aim until it is let go once', () => {
    const r = rig();
    r.meow(); r.turn(L.slotYaw(4)); r.meow();
    r.stick(1, 0);
    r.jump();
    const yaw = r.player.viewYaw();
    r.frame(60);
    expect(r.session.perched).toBeTruthy();
    expect(r.player.viewYaw()).toBe(yaw);
    r.stick(0, 0); r.frame(); r.stick(1, 0); r.frame(30);
    expect(r.player.viewYaw()).toBeLessThan(yaw - 0.5);
  });
  it('jump goes down from the top leaf, and the same button climbs back one leaf a press', () => {
    const r = rig();
    r.climb(3);
    const top = r.session.perched;
    expect(r.jump()).toBeNull();
    expect(r.session.perched).toBeNull();
    r.cat.position.set(L.ROOT.x, 0, L.ROOT.z); // (she walks back to the foot first)
    let presses = 0;
    while (r.session.perched !== top && presses < 10) { r.jump(); presses++; }
    expect(presses).toBe(3);
  });
  it('on the ground the stick walks as ever', () => {
    const r = rig();
    r.climb(1);
    r.jump();
    const x = r.cat.position.x;
    r.stick(1, 0); r.frame(30);
    expect(Math.hypot(r.cat.position.x - x, r.cat.position.z - L.ROOT.z)).toBeGreaterThan(0.5);
  });
  it('leaves nothing behind when the walk ends, and does nothing outside the Greenhouse', () => {
    const r = rig();
    r.meow(); r.meow();
    const before = greenhouseArea().perches.length;
    expect(r.session.areaData.perches).toHaveLength(before + 1);
    r.ctl.dispose();
    expect(r.session.areaData.perches).toHaveLength(before);
    expect(r.session.scene.children).toHaveLength(0);
    const other = { areaId: 'park', areaData: { perches: [] }, scene: new THREE.Scene(), cat: new THREE.Group() };
    const ctl = Live.install({ getSession: () => other, player: r.player, bus: createEmitter(), doc: null, raf: null });
    ctl.tick();
    expect(other.scene.children).toHaveLength(0);
  });
});

const trisOf = (o) => ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);

describe('C5: cost, counting every copy', () => {
  it('stays under 1,400 triangles and 6 meshes with every leaf grown and the outline up', () => {
    const r = rig();
    r.meow();
    for (let i = 0; i < L.BUDS; i++) { r.turn(L.slotYaw(PATH[i])); r.meow(); if (i < L.BUDS - 1) r.jump(); }
    let meshes = 0;
    let tris = 0;
    r.session.scene.traverse((o) => { if (o.isMesh) { meshes++; tris += trisOf(o); } });
    expect(r.ctl.ladder.leaves).toHaveLength(L.BUDS);
    expect(meshes).toBeLessThanOrEqual(6);
    expect(tris).toBeLessThanOrEqual(1400);
    console.info(`ladder: ${meshes} meshes, ${tris} triangles`);
  });
  it('cutting the near trees out for the fade moves triangles, adds none, and puts the one mesh back', () => {
    const scene = new THREE.Scene();
    Greenhouse.build(scene);
    const mesh = scene.getObjectByName('ghTrees');
    const whole = mesh.geometry;
    const before = trisOf(mesh);
    const cut = splitTrees(scene, L.ROOT);
    let after = trisOf(mesh);
    for (const g of cut.groups) after += trisOf(g.children[0]);
    expect(after).toBe(before);
    expect(cut.groups.length).toBeGreaterThanOrEqual(2);
    console.info(`near trees: ${cut.groups.length} extra meshes, ${before} triangles moved or kept`);
    cut.restore();
    expect(mesh.geometry).toBe(whole);
    expect(scene.getObjectByName('ladderTree-crown')).toBeUndefined();
  });
});

describe('C1 and C6: the real follow camera at the willow', () => {
  const SCREENS = [[375, 812], [820, 1180], [1180, 820]];
  // where she can stand to aim, per height: the root, then each distinct leaf, with one ladder that leads there
  const STANDS = [[[]]];
  for (let k = 1; k < L.BUDS; k++) {
    const seen = new Map();
    for (const lad of ALL) {
      if (lad.length !== k) continue;
      const p = lad.at(-1);
      const key = `${p.x.toFixed(1)},${p.z.toFixed(1)}`;
      if (!seen.has(key)) seen.set(key, lad);
    }
    STANDS.push([...seen.values()]);
  }
  const standOf = (lad) => (lad.length ? lad.at(-1) : { x: L.ROOT.x, y: 0, z: L.ROOT.z });

  function view(w, h, pitchDrag = 0) {
    const camera = new THREE.PerspectiveCamera(70, w / h, 0.1, 300);
    const player = createPlayer(camera, null, { headless: true });
    const cat = new THREE.Object3D();
    const area = greenhouseArea();
    return {
      camera, cat,
      at(from, yaw) {
        player.setAvatar(cat, 3.5);
        cat.position.set(from.x, from.y, from.z);
        player.perchY = from.y;
        player.setViewYaw(yaw);
        if (pitchDrag) player.addOrbit(0, pitchDrag);
        player.setCameraZoom(1, { instant: true });
        player.enable();
        player.update(1 / 60, area.colliders, area.bounds);
        camera.updateMatrixWorld();
      },
      px(v) { const p = v.clone().project(camera); return { x: ((p.x + 1) * w) / 2, y: ((1 - p.y) * h) / 2, on: p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 }; },
    };
  }

  it.each(SCREENS)('%i x %i: outline on screen, 24 px or wider, clear of her; stem on screen; shadow', (w, h) => {
    const v = view(w, h);
    let minW = Infinity;
    let minGap = Infinity;
    let cases = 0;
    const shadow = Array.from({ length: L.BUDS }, () => [0, 0]);
    let noStem = 0;
    let off = 0;
    for (const stands of STANDS) for (const lad of stands) {
      const from = standOf(lad);
      for (let s = 0; s < L.SLOTS; s++) {
        const next = L.nextLeaf(lad, L.slotYaw(s));
        if (!next) continue;
        for (const d of [-0.38, 0, 0.38]) {
          v.at(from, L.slotYaw(s) + d);
          cases++;
          const ghost = new THREE.Vector3(next.x, next.y, next.z);
          const right = new THREE.Vector3().setFromMatrixColumn(v.camera.matrixWorld, 0);
          const c = v.px(ghost);
          if (!c.on) off++;
          const width = 2 * Math.abs(v.px(ghost.clone().addScaledVector(right, L.LEAF_R)).x - c.x);
          const me = v.px(v.cat.position.clone().add(new THREE.Vector3(0, 0.4, 0)));
          minW = Math.min(minW, width);
          minGap = Math.min(minGap, Math.hypot(c.x - me.x, c.y - me.y) - width / 2);
          const foot = new THREE.Vector3(from.x, from.y, from.z);
          if (![0, 0.25, 0.5, 0.75, 1].some((t) => v.px(foot.clone().lerp(ghost, t)).on)) noStem++;
          shadow[lad.length][1]++;
          if (v.px(new THREE.Vector3(next.x, 0.07, next.z)).on) shadow[lad.length][0]++;
        }
      }
    }
    console.info(`${w}x${h}: ${cases} cases; outline at least ${minW.toFixed(0)} px wide, its middle at least ${minGap.toFixed(0)} px more than half its width from her middle; off screen ${off}; no stem ${noStem}; shadow on screen by leaf ${shadow.map(([a, b]) => `${((100 * a) / b).toFixed(0)}%`).join(' ')}`);
    expect(off).toBe(0);
    expect(minW).toBeGreaterThanOrEqual(24);
    expect(minGap).toBeGreaterThan(0);
    expect(noStem).toBe(0);
    for (let k = 0; k < 3; k++) expect(shadow[k][0]).toBe(shadow[k][1]);
  });

  // Nothing opaque between the camera and her, or the camera and the outline: the real garden, the real fade.
  function sight(pitchDrag, fading = true) {
    const scene = new THREE.Scene();
    Greenhouse.build(scene);
    const cut = splitTrees(scene, L.ROOT);
    scene.updateMatrixWorld(true);
    const solid = [];
    scene.traverse((o) => { if (o.isMesh && !/water|sky|cloud|horizon|Mist|Shaft|Dapple|glass/i.test(o.name)) solid.push(o); });
    const ray = new THREE.Raycaster();
    const v = view(375, 812, pitchDrag);
    const dir = new THREE.Vector3();
    const blockers = new Map();
    const clear = (to, lad) => {
      dir.copy(to).sub(v.camera.position);
      const len = dir.length();
      ray.set(v.camera.position, dir.normalize());
      ray.far = len - 0.1;
      const hit = ray.intersectObjects(solid, false).find((h) => h.object.material.opacity >= 0.5);
      if (hit) { blockers.set(hit.object.name, (blockers.get(hit.object.name) ?? 0) + 1); return false; }
      // her own lower leaves
      return lad.every((q) => {
        const t = (q.y - v.camera.position.y) / dir.y;
        return !(t > 0 && t < len - 0.1) || Math.hypot(v.camera.position.x + dir.x * t - q.x, v.camera.position.z + dir.z * t - q.z) >= L.LEAF_R;
      });
    };
    const tally = { cases: 0, root: 0, hidMe: 0, hidMeRoot: 0, hidOutline: 0, hidOutlineRoot: 0, hidShadow: 0, outside: 0 };
    for (const stands of STANDS) {
      const every = Math.max(1, Math.floor(stands.length / 40));
      for (let i = 0; i < stands.length; i += every) {
        const lad = stands[i];
        const from = standOf(lad);
        for (let s = 0; s < L.SLOTS; s++) for (const d of [-0.38, 0, 0.38]) {
          v.at(from, L.slotYaw(s) + d);
          const next = L.nextLeaf(lad, L.slotYaw(s));
          const me = v.cat.position.clone();
          me.y += CAT_LOOK_Y;
          const out = next ? new THREE.Vector3(next.x, next.y, next.z) : null;
          if (fading) {
            if (out) cut.fade.setSecond(v.camera, out);
            cut.fade.update(1, v.camera, me);
          }
          scene.updateMatrixWorld(true);
          tally.cases++;
          if (!lad.length) tally.root++;
          const p = v.camera.position;
          const B = GREENHOUSE_BOUNDS;
          if (p.x < B.minX || p.x > B.maxX || p.z < B.minZ || p.z > B.maxZ || p.y <= 0) tally.outside++;
          const lower = lad.slice(0, -1);
          if (!clear(me, lower)) { tally.hidMe++; if (!lad.length) tally.hidMeRoot++; }
          if (out && !clear(out, lad)) { tally.hidOutline++; if (!lad.length) tally.hidOutlineRoot++; }
          if (out && !clear(new THREE.Vector3(out.x, 0.07, out.z), lad)) tally.hidShadow++;
        }
      }
    }
    cut.restore();
    return { tally, blockers: Object.fromEntries(blockers) };
  }

  it('at every height the camera is in the map, and she and the outline are in plain sight', () => {
    const { tally, blockers } = sight(0);
    console.info(`sight, default pitch: ${JSON.stringify(tally)} blockers ${JSON.stringify(blockers)}`);
    expect(tally.outside).toBe(0);
    expect(tally.hidMeRoot).toBe(0);
    expect(tally.hidMe).toBeLessThanOrEqual(tally.cases * 0.05);
    expect(tally.hidOutline).toBeLessThanOrEqual(tally.cases * 0.05);
  }, 120000);

  it('reported only: without the fade', () => {
    const { tally, blockers } = sight(0, false);
    console.info(`sight, no fade: ${JSON.stringify(tally)} blockers ${JSON.stringify(blockers)}`);
    expect(tally.cases).toBeGreaterThan(0);
  }, 120000);

  it('reported only: the camera dragged to its lowest', () => {
    const { tally, blockers } = sight(-1000);
    console.info(`sight, lowest pitch: ${JSON.stringify(tally)} blockers ${JSON.stringify(blockers)}`);
    expect(tally.cases).toBeGreaterThan(0);
  }, 120000);
});
