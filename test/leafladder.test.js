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
const { greenhouseArea, PALM_SPOTS } = await import('../src/world/greenhouseplan.js');
const { createPlayer } = await import('../src/player.js');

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
    const b = L.nextLeaf([a], Math.PI / 2); // looking toward -x
    expect(b.x).toBeCloseTo(a.x - L.STEP);
    expect(b.z).toBeCloseTo(a.z);
    expect(b.y).toBeCloseTo(2 * L.RISE);
  });
  it('has a fixed number of buds', () => {
    const l = L.createLadder();
    expect(l.grow(0)).toBeNull(); // not planted yet
    l.plant();
    let n = 0;
    for (let i = 0; i < 20; i++) if (l.grow(L.slotYaw([2, 2, 4, 6, 6, 0][i % 6]))) n++;
    expect(n).toBe(L.BUDS);
    expect(l.budsLeft).toBe(0);
    expect(l.next(0)).toBeNull();
  });
  it('shows nothing where a leaf cannot fit: glass, palms, or back over a leaf', () => {
    const bad = [];
    for (const lad of ALL) {
      const p = lad.at(-1);
      if (p.y >= L.vaultY(p.z)) bad.push(['glass', p]);
      for (const [x, z, h] of PALM_SPOTS) if (p.y < h + 1 && Math.hypot(p.x - x, p.z - z) <= 0.6 + L.LEAF_R) bad.push(['palm', p]);
      for (const q of lad.slice(0, -1)) if (Math.hypot(p.x - q.x, p.z - q.z) < 0.9 && p.y - q.y <= 2.5) bad.push(['over', p]);
    }
    expect(bad).toEqual([]);
    const a = L.nextLeaf([], 0);
    const b = L.nextLeaf([a], 0);
    expect(L.nextLeaf([a, b], Math.PI)).toBeNull(); // straight back over leaf one
  });
  it('the twinkle can be reached with the buds, but not by every ladder', () => {
    const won = ALL.filter((lad) => L.besideTwinkle(lad.at(-1)));
    expect(won.length).toBeGreaterThan(0);
    expect(won.length).toBeLessThan(ALL.length / 20);
  });
});

describe('C4: the real jump rule picks the next leaf up', () => {
  it('from the ground by the root and from every leaf of every ladder, with and without Spring Paws', () => {
    const area = greenhouseArea().perches;
    const spring = { climb: 2.2, reachHigh: 2.6, reachLow: 1.2, climbKinds: {} };
    let wrong = 0;
    let presses = 0;
    for (const lad of ALL) {
      const perches = [...area, ...lad.map(L.perchOf)];
      const k = lad.length - 1; // the newest leaf: she stands on the one below it
      const from = k === 0 ? L.ROOT : lad[k - 1];
      const on = k === 0 ? null : perches[area.length + k - 1];
      for (const budget of [undefined, spring]) {
        presses++;
        if (bestPerch(perches, from, on ? on.y : 0, on, budget) !== perches.at(-1)) wrong++;
      }
    }
    expect(presses).toBeGreaterThan(1000);
    expect(wrong).toBe(0);
  });
});

function rig() {
  const area = greenhouseArea();
  const cat = new THREE.Group();
  cat.position.set(L.ROOT.x, 0, L.ROOT.z + 1);
  const session = { areaId: 'greenhouse', areaData: area, scene: new THREE.Scene(), cat, perched: null, perchHold: null };
  let yaw = 0;
  const player = { viewYaw: () => yaw, perchY: 0 };
  const bus = createEmitter();
  const ctl = Live.install({ getSession: () => session, player, bus, doc: null, raf: null });
  const meow = () => { bus.emit('guide:did', { what: 'meow' }); ctl.tick(); };
  const jump = () => {
    const next = bestPerch(session.areaData.perches, cat.position, player.perchY, session.perched);
    if (!next) return null;
    session.perched = next; player.perchY = next.y; cat.position.set(next.x, next.y, next.z);
    ctl.tick();
    return next;
  };
  return { session, player, cat, ctl, meow, jump, turn: (v) => { yaw = v; ctl.tick(); } };
}
const named = (scene, n) => scene.children.find((c) => c.name === n);

describe('the walk', () => {
  it('plant, aim, confirm, hop on, aim again; the outline is exactly where the leaf grows', () => {
    const r = rig();
    r.ctl.tick();
    expect(r.ctl.ladder.planted).toBe(false);
    r.meow();
    expect(r.ctl.ladder.planted).toBe(true);
    expect(r.ctl.ladder.leaves).toHaveLength(0);
    const ghost = named(r.session.scene, 'ladderGhost');
    for (const s of [0, 2]) {
      r.turn(L.slotYaw(s) + 0.1);
      const at = ghost.position.clone();
      expect(ghost.visible).toBe(true);
      r.meow();
      const leaf = r.ctl.ladder.leaves.at(-1);
      expect([leaf.x, leaf.y, leaf.z]).toEqual(at.toArray());
      expect(r.jump()).toMatchObject({ x: leaf.x, y: leaf.y, z: leaf.z });
    }
    expect(r.ctl.ladder.leaves).toHaveLength(2);
    expect(r.cat.rotation.y).toBeCloseTo(L.slotYaw(2)); // on the top leaf she faces the aim
  });
  it('the jump button on the top leaf goes down one leaf, not off the ladder', () => {
    const r = rig();
    r.meow();
    for (const slot of [2, 2, 4]) { r.turn(L.slotYaw(slot)); r.meow(); r.jump(); }
    expect(r.jump().y).toBeCloseTo(2 * L.RISE);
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
  it('C2: a stick push lets go, and from the ground the climb starts again at leaf one', () => {
    const r = rig();
    r.meow();
    for (const slot of [2, 2, 4]) { r.turn(L.slotYaw(slot)); r.meow(); r.jump(); }
    expect(r.session.perched.y).toBeCloseTo(3 * L.RISE);
    expect(stickTakesOff(r.session, true)).toBe(true);
    r.session.perched = null; r.player.perchY = 0; r.cat.position.y = 0; // as game/avatar.js
    let presses = 0;
    r.cat.position.set(L.ROOT.x, 0, L.ROOT.z); // (she has to walk back to the root first)
    while ((r.session.perched?.y ?? 0) < 3 * L.RISE - 0.01 && presses < 10) { r.jump(); presses++; }
    expect(presses).toBe(3);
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
    const ctl = Live.install({ getSession: () => other, player: { viewYaw: () => 0 }, bus: createEmitter(), doc: null, raf: null });
    ctl.tick();
    expect(other.scene.children).toHaveLength(0);
  });
});

describe('C5: cost, counting every copy', () => {
  it('stays under 1,400 triangles and 6 meshes with every leaf grown and the outline up', () => {
    const r = rig();
    r.meow();
    for (let i = 0; i < L.BUDS; i++) { r.turn(L.slotYaw([2, 2, 4, 6, 6, 0][i])); r.meow(); r.jump(); }
    let meshes = 0;
    let tris = 0;
    r.session.scene.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      const g = o.geometry;
      tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
    });
    expect(r.ctl.ladder.leaves).toHaveLength(L.BUDS);
    expect(meshes).toBeLessThanOrEqual(6);
    expect(tris).toBeLessThanOrEqual(1400);
    console.info(`ladder: ${meshes} meshes, ${tris} triangles`);
  });
});

describe('C1: the outline in the real follow camera', () => {
  const SCREENS = [[375, 812], [820, 1180], [1180, 820]];
  it.each(SCREENS)('%i x %i: on screen, 24 px or wider, clear of the cat, at every aim and height', (w, h) => {
    const camera = new THREE.PerspectiveCamera(70, w / h, 0.1, 300);
    const player = createPlayer(camera, null, { headless: true });
    const cat = new THREE.Object3D();
    const px = (v) => { const p = v.clone().project(camera); return { x: (p.x + 1) * w / 2, y: (1 - p.y) * h / 2, z: p.z }; };
    let minW = Infinity;
    let minGap = Infinity;
    let spreadX = 0;
    for (let k = 0; k < L.BUDS; k++) {
      const y = k * L.RISE;
      for (let a = -22; a <= 337; a += 9) {
        const yaw = (a * Math.PI) / 180;
        player.setAvatar(cat, 3.5);
        cat.position.set(0, y, 0);
        player.perchY = y;
        player.setViewYaw(yaw);
        player.setCameraZoom(1, { instant: true });
        player.enable();
        player.update(1 / 60);
        camera.updateMatrixWorld();
        const dir = L.slotDir(L.slotOf(yaw));
        const ghost = new THREE.Vector3(dir.x * L.STEP, y + L.RISE, dir.z * L.STEP);
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        const c = px(ghost);
        const edge = px(ghost.clone().addScaledVector(right, L.LEAF_R));
        const me = px(cat.position.clone().add(new THREE.Vector3(0, 0.4, 0)));
        const width = 2 * Math.abs(edge.x - c.x);
        expect(c.x).toBeGreaterThan(width / 2);
        expect(c.x).toBeLessThan(w - width / 2);
        expect(c.y).toBeGreaterThan(0);
        expect(c.y).toBeLessThan(h);
        minW = Math.min(minW, width);
        minGap = Math.min(minGap, Math.hypot(c.x - me.x, c.y - me.y));
        spreadX = Math.max(spreadX, Math.abs(c.x - w / 2));
      }
    }
    console.info(`${w}x${h}: outline at least ${minW.toFixed(0)} px wide, ${minGap.toFixed(0)} px from the cat, never more than ${spreadX.toFixed(0)} px off the middle`);
    expect(minW).toBeGreaterThanOrEqual(24);
    expect(minGap).toBeGreaterThan(minW / 2);
  });
});
