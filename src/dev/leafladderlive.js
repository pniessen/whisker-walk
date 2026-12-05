// TRIAL ONLY (docs/trials/leaf-ladder.md): the leaf ladder in a Greenhouse walk. Its leaves are real hop spots, so the
// game's own jump and drawn hop apply. Plant with a meow by the seed, aim (camera drag, or the stick on a leaf), meow to grow.
// On a leaf the stick never takes her off; the jump button goes up, and from the top leaf down.
import * as THREE from 'three';
import * as L from './leafladder.js';
import { splitTrees } from './leafwillow.js';
import { CAT_LOOK_Y } from '../cat/model.js';

const NEAR = 1.1; // from the root, close enough that leaf one is inside the hop's reach whichever way it grows
const LEAF_SIDES = 10; // a 10-sided pad: 40 triangles
const OUTLINE = 0xff1fa8; // hot pink: nothing in the garden or the sky is it
const UP = new THREE.Vector3(0, 1, 0);
const SHADOW_Y = 0.07; // over the pond and its lily pads too

/** @typedef {{ areaId: string, areaData: { perches?: object[], bounds?: object }, scene: THREE.Scene, cat: THREE.Object3D, perched?: unknown, perchHold?: unknown }} LadderWalk */
/** @typedef {{ viewYaw: () => number, setViewYaw: (v: number) => void, stickInput: (out: { x: number, z: number }) => { x: number, z: number }, readonly inputActive: boolean }} LadderPlayer */

/** @param {{ getSession: () => LadderWalk | null, player: LadderPlayer, bus: { on: (e: string, f: (p: { what?: string }) => void) => () => void }, camera?: THREE.Camera | null, doc?: Document | null, raf?: ((f: () => void) => unknown) | null, now?: () => number }} deps */
export function install({ getSession, player, bus, camera = null, now = () => performance.now(), doc = globalThis.document ?? null, raf = globalThis.requestAnimationFrame?.bind(globalThis) ?? null }) {
  let ladder = L.createLadder();
  let walk = /** @type {LadderWalk | null} */ (null);
  let kit = /** @type {ReturnType<typeof build> | null} */ (null);
  let perches = /** @type {object[]} */ ([]);
  let pips = /** @type {HTMLElement | null} */ (null);
  let trees = /** @type {ReturnType<typeof splitTrees>} */ (null);
  let last = now();
  let stood = /** @type {unknown} */ (null); // the ladder leaf she was on last frame
  let armed = false; // the stick turns the aim only once it has been let go on this leaf
  let listed = -1; // the lowest leaf in the walk's perch list
  const stick = { x: 0, z: 0 };
  const look = new THREE.Vector3();
  const aimed = new THREE.Vector3();
  const along = new THREE.Vector3();

  function build(/** @type {THREE.Scene} */ scene) {
    const pad = new THREE.CylinderGeometry(L.LEAF_R, L.LEAF_R * 0.6, 0.1, LEAF_SIDES).translate(0, -0.05, 0);
    const green = new THREE.MeshLambertMaterial({ color: 0x4faa3c });
    const leaves = new THREE.InstancedMesh(pad, green, L.BUDS);
    leaves.count = 0;
    leaves.frustumCulled = false;
    const ghost = new THREE.Mesh(pad.clone(), new THREE.MeshBasicMaterial({ color: OUTLINE, transparent: true, opacity: 0.85, depthWrite: false }));
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 5, 1, true), new THREE.MeshBasicMaterial({ color: OUTLINE }));
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(L.LEAF_R, LEAF_SIDES).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x102008, transparent: true, opacity: 0.5, depthWrite: false }));
    const seed = new THREE.Mesh(new THREE.OctahedronGeometry(0.25).translate(0, 0.25, 0), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); // the Greenhouse is flat ground
    seed.position.x = L.ROOT.x; seed.position.z = L.ROOT.z;
    const twinkle = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), seed.material);
    twinkle.position.set(L.TWINKLE.x, L.TWINKLE.y + 1.4, L.TWINKLE.z); // over her head, not in the lens
    const meshes = [leaves, ghost, stem, shadow, seed, twinkle];
    for (const [i, name] of ['ladderLeaves', 'ladderGhost', 'ladderStem', 'ladderShadow', 'ladderSeed', 'ladderTwinkle'].entries()) meshes[i].name = name;
    ghost.visible = stem.visible = shadow.visible = false;
    scene.add(...meshes);
    return { leaves, ghost, stem, shadow, seed, twinkle, meshes };
  }

  function drop() {
    if (!walk) return;
    const list = walk.areaData.perches ?? [];
    for (const p of perches) if (list.includes(p)) list.splice(list.indexOf(p), 1);
    for (const m of kit?.meshes ?? []) { walk.scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
    trees?.restore();
    pips?.remove();
    walk = null; kit = null; pips = null; perches = []; trees = null; stood = null; listed = -1;
    ladder = L.createLadder();
  }

  const onTop = () => !!perches.length && walk?.perched === perches.at(-1);
  const atRoot = () => !!walk && !walk.perched && Math.hypot(walk.cat.position.x - L.ROOT.x, walk.cat.position.z - L.ROOT.z) <= NEAR;
  const canGrow = () => ladder.planted && (ladder.leaves.length ? onTop() : atRoot());

  // The jump button takes the highest spot in reach other than the one she is on. So while she is on leaf k only the
  // leaves from k up are listed: it goes up, and from the top finds nothing and hops her down. On the ground all are.
  function listPerches(/** @type {number} */ from) {
    if (!walk || from === listed) return;
    const list = walk.areaData.perches ??= [];
    for (const p of perches) if (list.includes(p)) list.splice(list.indexOf(p), 1);
    list.push(...perches.slice(from));
    listed = from;
  }

  // On a leaf the stick is held off the let-go rule (climbing.js stickTakesOff) and turns the aim instead.
  function steer(/** @type {number} */ dt) {
    const k = walk ? perches.indexOf(/** @type {object} */ (walk.perched)) : -1;
    listPerches(Math.max(k, 0));
    if (!walk || k < 0) { stood = null; return; }
    walk.perchHold = walk.perched;
    if (stood !== walk.perched) { stood = walk.perched; armed = false; }
    if (!player.inputActive) armed = true;
    else if (armed) player.setViewYaw(L.turnYaw(player.viewYaw(), player.stickInput(stick).x, dt));
  }

  // The outline, the stem to it from the last leaf (or the seed) and its shadow on the ground.
  function outline(/** @type {import('./leafladder.js').Leaf | null} */ at) {
    if (!kit) return;
    kit.ghost.visible = kit.stem.visible = kit.shadow.visible = !!at;
    if (!at) return;
    const from = ladder.leaves.at(-1) ?? { x: L.ROOT.x, y: 0, z: L.ROOT.z };
    kit.ghost.position.set(at.x, at.y, at.z);
    along.set(at.x - from.x, at.y - 0.1 - from.y, at.z - from.z);
    kit.stem.scale.y = along.length();
    kit.stem.position.set(from.x, from.y, from.z).addScaledVector(along, 0.5);
    kit.stem.quaternion.setFromUnitVectors(UP, along.normalize());
    kit.shadow.position.set(at.x, SHADOW_Y, at.z);
  }

  // The trees near the ladder fade when they are between the camera and her, or the camera and the outline.
  function clearView(/** @type {number} */ dt) {
    if (!trees || !camera || !walk || !kit) return;
    look.copy(walk.cat.position).y += CAT_LOOK_Y;
    if (kit.ghost.visible) trees.fade.setSecond(camera, aimed.copy(kit.ghost.position));
    trees.fade.update(dt, camera, look);
  }

  function tick() {
    const session = getSession();
    if (session !== walk) {
      drop();
      if (session?.areaId !== 'greenhouse') return;
      walk = session;
      trees = splitTrees(session.scene, L.ROOT);
      kit = build(session.scene);
      if (doc) {
        pips = doc.createElement('div');
        pips.style.cssText = 'position:fixed;top:30%;right:10px;z-index:50;pointer-events:none;color:#fff;text-shadow:0 0 4px #000;font-size:22px;writing-mode:vertical-rl';
        doc.body.appendChild(pips);
      }
    }
    if (!walk || !kit) return;
    const t = now();
    const dt = Math.min(0.1, Math.max(0, (t - last) / 1000));
    last = t;
    steer(dt);
    outline(canGrow() ? ladder.next(player.viewYaw()) : null);
    clearView(dt);
    if (onTop()) walk.cat.rotation.y = L.slotYaw(L.slotOf(player.viewYaw())); // she faces the aim
    if (pips) pips.textContent = '●'.repeat(ladder.budsLeft) + '○'.repeat(L.BUDS - ladder.budsLeft);
  }

  function meow() {
    tick();
    if (!walk || !kit) return;
    if (!ladder.planted) {
      if (atRoot()) { ladder.plant(); kit.seed.scale.setScalar(0.5); } // small: a tall one hid the stem
    } else if (canGrow()) {
      const leaf = ladder.grow(player.viewYaw());
      if (leaf) {
        const perch = L.perchOf(leaf);
        perches.push(perch);
        (walk.areaData.perches ??= []).push(perch); // above every listed leaf: the list stays right
        kit.leaves.setMatrixAt(kit.leaves.count++, new THREE.Matrix4().makeTranslation(leaf.x, leaf.y, leaf.z));
        kit.leaves.instanceMatrix.needsUpdate = true;
        if (L.besideTwinkle(leaf)) kit.twinkle.visible = false; // got it: nothing left in front of the camera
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
