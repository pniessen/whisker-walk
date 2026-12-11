// The Jungle Lodge's vine swing and the leaf beside the low branch (owner's play test, 2026-12-10: "Can I use the swing, or jump up on the green disc?"). The swing: "Swing" beside it, the
// action button hops her onto the seat, it swings gently with the camera steady, the action button or the jump button hops her off onto a free spot, and a walk that ends mid-swing leaves
// her on the ground. The leaf: a perch the plain jump reaches and gets down from. The low branch's one hop is checked the way the game asks it (perch heights are above the ground there).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument();

const { createProgression } = await import('../src/progression.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { phrase } = await import('../src/clanphrases.js');
const { loadJungleStages } = await import('../src/world/junglestages.js');
await loadJungleStages();
const { build } = await import('../src/world/jungle.js');
const P = await import('../src/world/jungleplan.js');
const W = await import('../src/world/junglewingplan.js');
const { bestPerch, BASE_CLIMB_BUDGET, stickTakesOff } = await import('../src/climbing.js');
const { isWalkableAt } = await import('../src/player.js');
const { NO_FAIR } = await import('../src/fairnone.js');

const area = build(new THREE.Scene());
const ground = area.ground;
const free = (x, z) => isWalkableAt(area, x, z);
/** The jump button's own pick (game/interactactions.js): the cat's height is relative to the ground under her. */
const jumpFrom = (x, z, perchY = 0, perched = null) => bestPerch(area.perches, { x, y: P.jungleY(x, z) + perchY, z }, perchY, perched, BASE_CLIMB_BUDGET, { ground, state: {} });
const branch = () => area.perches.find((p) => p.x === W.BRANCH.x);
const leaf = () => area.perches.find((p) => p.x === W.LEAF.x && p.z === W.LEAF.z);

describe('the low branch and the leaf beside it', () => {
  it('the plain jump puts her on the low branch from the ground beside it, at the height the branch is drawn', () => {
    expect(jumpFrom(25, -25.1)).toBe(branch());
    expect(P.jungleY(branch().x, branch().z) + branch().y).toBeCloseTo(W.branchY(), 1);
  });
  it('the leaf is a perch the plain jump reaches, with something drawn under her paws', () => {
    expect(leaf()).toBeTruthy();
    expect(jumpFrom(W.LEAF.x, W.LEAF.z + 1.8)).toBe(leaf());
    const scene = new THREE.Scene();
    build(scene);
    scene.updateMatrixWorld(true);
    const top = P.jungleY(W.LEAF.x, W.LEAF.z) + leaf().y;
    const meshes = [];
    scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const [dx, dz] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
      const hit = new THREE.Raycaster(new THREE.Vector3(W.LEAF.x + dx, top + 0.5, W.LEAF.z + dz), new THREE.Vector3(0, -1, 0)).intersectObjects(meshes, false)[0];
      expect(Math.abs(hit.point.y - top), `${dx},${dz}`).toBeLessThan(0.15);
    }
  });
  it('the way down: from either perch the jump finds no other perch (so it hops her down), onto open ground; the stick does too', () => {
    for (const p of area.perches) {
      expect(jumpFrom(p.x, p.z, p.y, p)).toBe(null);
      expect(free(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    }
  });
});

// ---- the swing on a walk: the area's life, the walk's session and the hooks it puts on session.fair (boot/walkframe.js's order) ---------------------------------------------------
function rig({ reducedMotion = false } = {}) {
  const progression = createProgression(memoryStorage());
  const scene = new THREE.Scene();
  const placed = build(scene);
  const log = createDiscoveryLog(progression);
  log.startWalk();
  const life = placed.life({ scene, log, progression, reducedMotion, tier: null, audio: null, sendEvent: () => {} });
  const cat = new THREE.Object3D();
  const camera = new THREE.PerspectiveCamera();
  const player = { perchY: 0, inputActive: false, halt() {}, inputDirection: () => ({ x: 0, z: 0 }) };
  const session = { cat, ground: placed.ground, perched: null, perchHold: null, fair: NO_FAIR, idleTime: 0 };
  let t = 0;
  const stand = (x, z) => { cat.position.set(x, P.jungleY(x, z), z); session.perched = null; player.perchY = 0; };
  const OFF = new THREE.Vector3(0, 2, 4);
  const frame = (dt = 0.05) => {
    t += dt;
    cat.position.y = P.jungleY(cat.position.x, cat.position.z) + player.perchY; // player.update
    camera.position.copy(cat.position).add(OFF); // the follow camera
    life.update(dt, t, cat.position, camera, session);
    session.fair.update(dt, t, { cat, player, session });
    if (stickTakesOff(session, player.inputActive)) { session.perched = null; player.perchY = 0; } // game/avatar.js
    session.fair.late?.(dt, t, { cat, player, session });
  };
  const run = (secs) => { for (let i = 0; i < Math.round(secs * 20); i++) frame(); };
  const ask = (pos = cat.position) => life.promptAt(pos);
  const board = () => { stand(W.SWING.x - 1.2, W.SWING.z + 0.6); frame(); expect(ask()).toBe(phrase('jungle.swing.on')); life.interact(); run(2); };
  const grounded = () => { expect(session.perched).toBe(null); expect(player.perchY).toBe(0); expect(free(cat.position.x, cat.position.z), `${cat.position.x},${cat.position.z}`).toBe(true); expect(cat.position.y).toBeCloseTo(P.jungleY(cat.position.x, cat.position.z), 2); expect(session.fair.hopOff ?? null).toBe(null); };
  return { life, scene, placed, cat, camera, player, session, frame, run, stand, ask, board, grounded, OFF };
}

describe('the vine swing', () => {
  /** @type {ReturnType<typeof rig> | null} */ let r = null;
  afterEach(() => { r?.life.dispose(); r = null; });

  it('says "Swing" beside it (generously, from all round), not from far off or from a perch', () => {
    r = rig();
    for (let a = 0; a < 8; a++) { r.stand(W.SWING.x + 1.7 * Math.cos((a * Math.PI) / 4), W.SWING.z + 1.7 * Math.sin((a * Math.PI) / 4)); r.frame(); expect(r.ask(), `side ${a}`).toBe(phrase('jungle.swing.on')); }
    r.stand(W.SWING.x + 3.5, W.SWING.z); r.frame();
    expect(r.ask()).toBe(null);
    r.stand(W.SWING.x + 1, W.SWING.z); r.session.perched = leaf(); r.frame();
    expect(r.ask()).toBe(null);
  });

  it('she hops onto the seat and it swings gently; the camera holds still; the drawn seat goes with her', () => {
    r = rig();
    r.board();
    expect(r.session.perched).toBeTruthy();
    expect(r.session.fair.hopOff.line).toBe(phrase('jungle.swing.off'));
    expect(r.session.fair.pawKind(r.cat, r.player, r.session)).toBe('down');
    const seat = r.scene.getObjectByName('jungle:swing');
    const xs = []; const cams = [];
    for (let i = 0; i < 200; i++) {
      r.frame();
      xs.push(r.cat.position.x); cams.push(r.camera.position.clone());
      const at = new THREE.Vector3(0, -seat.userData.length, 0).applyQuaternion(seat.quaternion).add(seat.position);
      expect(at.distanceTo(r.cat.position)).toBeLessThan(0.15);
    }
    const reach = Math.max(...xs) - Math.min(...xs);
    expect(reach).toBeGreaterThan(0.4); expect(reach).toBeLessThan(1.5);
    for (const c of cams.slice(1)) expect(c.distanceTo(cams[0])).toBeLessThan(0.1);
  });

  it('under reduced motion it only rocks a little', () => {
    r = rig({ reducedMotion: true });
    r.board();
    const xs = [];
    for (let i = 0; i < 200; i++) { r.frame(); xs.push(r.cat.position.x); }
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(0.2);
  });

  it('never stuck: the jump button and the action button set her on open ground from any point of the swing, and the stick does too', () => {
    r = rig();
    for (let i = 0; i < 12; i++) {
      r.board();
      r.run(i * 0.45);
      if (i % 3 === 0) expect(r.session.fair.jump({ cat: r.cat, player: r.player, session: r.session })).toBe(true);
      else if (i % 3 === 1) r.session.fair.hopOff.interact();
      else { r.player.inputActive = true; r.frame(); r.player.inputActive = false; }
      r.run(2);
      r.grounded();
    }
  });

  it('a walk that ends while she swings (or while she is in the air) leaves her on open ground and puts the walk\'s own hooks back', () => {
    for (const wait of [2, 0.1]) {
      r = rig();
      r.stand(W.SWING.x - 1.2, W.SWING.z + 0.6); r.frame(); r.ask(); r.life.interact(); r.run(wait);
      const g = r.session.fair.groundSpot();
      expect(free(g.x, g.z)).toBe(true);
      r.life.dispose();
      r.cat.position.y = P.jungleY(r.cat.position.x, r.cat.position.z) + r.player.perchY;
      expect(r.session.perched).toBe(null);
      expect(free(r.cat.position.x, r.cat.position.z)).toBe(true);
      expect(r.player.perchY).toBeLessThan(0.01);
      expect(r.session.fair).toBe(NO_FAIR);
      expect(r.scene.getObjectByName('jungle:swing')).toBeUndefined();
      r = null;
    }
  });

  it('a co-op partner is not blocked: no ride is claimed for the household, and the second cat is not offered the seat', () => {
    r = rig();
    r.stand(0, 0); r.frame();
    expect(r.ask({ x: W.SWING.x - 1, y: P.jungleY(W.SWING.x - 1, W.SWING.z), z: W.SWING.z })).toBe(null);
    r.board();
    expect(r.session.fair.riding ?? null).toBe(null);
  });
});
