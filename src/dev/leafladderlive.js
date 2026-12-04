// TRIAL ONLY (docs/trials/leaf-ladder.md): the leaf ladder in a Greenhouse walk. Its leaves are real hop spots, so the
// game's own jump, drawn hop and stick let-go apply. Plant with a meow by the seed, turn the camera, meow to grow.
import * as THREE from 'three';
import * as L from './leafladder.js';

const NEAR = 1.1; // from the root, close enough that leaf one is inside the hop's reach whichever way it grows
const LEAF_SIDES = 10; // a 10-sided pad: 40 triangles

/** @typedef {{ areaId: string, areaData: { perches?: object[], bounds?: object }, scene: THREE.Scene, cat: THREE.Object3D, perched?: unknown }} LadderWalk */

/** @param {{ getSession: () => LadderWalk | null, player: { viewYaw: () => number }, bus: { on: (e: string, f: (p: { what?: string }) => void) => () => void }, doc?: Document | null, raf?: ((f: () => void) => unknown) | null }} deps */
export function install({ getSession, player, bus, doc = globalThis.document ?? null, raf = globalThis.requestAnimationFrame?.bind(globalThis) ?? null }) {
  let ladder = L.createLadder();
  let walk = /** @type {LadderWalk | null} */ (null);
  let kit = /** @type {ReturnType<typeof build> | null} */ (null);
  let perches = /** @type {object[]} */ ([]);
  let pips = /** @type {HTMLElement | null} */ (null);

  function build(/** @type {THREE.Scene} */ scene) {
    const pad = new THREE.CylinderGeometry(L.LEAF_R, L.LEAF_R * 0.6, 0.1, LEAF_SIDES).translate(0, -0.05, 0);
    const green = new THREE.MeshLambertMaterial({ color: 0x4faa3c });
    const leaves = new THREE.InstancedMesh(pad, green, L.BUDS);
    leaves.count = 0;
    leaves.frustumCulled = false;
    const ghost = new THREE.Mesh(pad, new THREE.MeshBasicMaterial({ color: 0xeaffd0, transparent: true, opacity: 0.55, depthWrite: false }));
    const seed = new THREE.Mesh(new THREE.OctahedronGeometry(0.25).translate(0, 0.25, 0), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); // the Greenhouse is flat
    seed.position.x = L.ROOT.x; seed.position.z = L.ROOT.z;
    const twinkle = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), seed.material);
    twinkle.position.set(L.TWINKLE.x, L.TWINKLE.y + 0.6, L.TWINKLE.z);
    const meshes = [leaves, ghost, seed, twinkle];
    for (const [i, name] of ['ladderLeaves', 'ladderGhost', 'ladderSeed', 'ladderTwinkle'].entries()) meshes[i].name = name;
    ghost.visible = false;
    scene.add(...meshes);
    return { leaves, ghost, seed, twinkle, meshes };
  }

  function drop() {
    if (!walk) return;
    const list = walk.areaData.perches ?? [];
    for (const p of perches) if (list.includes(p)) list.splice(list.indexOf(p), 1);
    for (const m of kit?.meshes ?? []) { walk.scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
    pips?.remove();
    walk = null; kit = null; pips = null; perches = [];
    ladder = L.createLadder();
  }

  const onTop = () => !!perches.length && walk?.perched === perches.at(-1);
  const atRoot = () => !!walk && !walk.perched && Math.hypot(walk.cat.position.x - L.ROOT.x, walk.cat.position.z - L.ROOT.z) <= NEAR;
  const canGrow = () => ladder.planted && (ladder.leaves.length ? onTop() : atRoot());

  function tick() {
    const session = getSession();
    if (session !== walk) {
      drop();
      if (session?.areaId !== 'greenhouse') return;
      walk = session;
      kit = build(session.scene);
      if (doc) {
        pips = doc.createElement('div');
        pips.style.cssText = 'position:fixed;top:30%;right:10px;z-index:50;pointer-events:none;color:#fff;text-shadow:0 0 4px #000;font-size:22px;writing-mode:vertical-rl';
        doc.body.appendChild(pips);
      }
    }
    if (!walk || !kit) return;
    const at = canGrow() ? ladder.next(player.viewYaw()) : null;
    kit.ghost.visible = !!at;
    if (at) kit.ghost.position.set(at.x, at.y, at.z);
    if (onTop()) walk.cat.rotation.y = L.slotYaw(L.slotOf(player.viewYaw())); // she faces the aim
    if (pips) pips.textContent = '●'.repeat(ladder.budsLeft) + '○'.repeat(L.BUDS - ladder.budsLeft);
  }

  function meow() {
    tick();
    if (!walk || !kit) return;
    if (!ladder.planted) {
      if (atRoot()) { ladder.plant(); kit.seed.scale.set(0.6, 3, 0.6); }
    } else if (canGrow()) {
      const leaf = ladder.grow(player.viewYaw());
      if (leaf) {
        const perch = L.perchOf(leaf);
        perches.push(perch);
        (walk.areaData.perches ??= []).push(perch);
        kit.leaves.setMatrixAt(kit.leaves.count++, new THREE.Matrix4().makeTranslation(leaf.x, leaf.y, leaf.z));
        kit.leaves.instanceMatrix.needsUpdate = true;
        if (L.besideTwinkle(leaf)) kit.twinkle.scale.setScalar(2.5);
      }
    }
    tick();
  }

  const off = bus.on('guide:did', (e) => { if (e?.what === 'meow') meow(); });
  let live = true;
  const frame = () => { if (!live) return; tick(); raf?.(frame); };
  raf?.(frame);

  return {
    get ladder() { return ladder; },
    tick,
    dispose() { live = false; off(); drop(); },
  };
}
