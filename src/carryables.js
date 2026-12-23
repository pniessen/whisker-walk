import { hooks } from './lazyhooks.js';
import * as THREE from 'three';
import { litMaterial } from './render/materials.js';
import { FLAT_GROUND } from './ground.js';
import { MOUTH, placeInMouth, leaveMouth } from './carrylook.js';
export { MOUTH, placeInMouth };

// =============================================================================
// Carryables — the things a cat can pick up in its mouth (v21 Stream 3b).
//
// A held item is a SCENE CHILD, repositioned every update at its holder's
// mouth. It is never parented to the cat: remotecats.js disposes every child of
// a removed remote's group, which would destroy the item's geometry while this
// module still owns it. A holder that has left the scene (!holder.parent) hides
// the item rather than leaving it floating where the cat was.
//
// Each mesh and material is created per item and disposed once in dispose()
// (the goldmice.js pattern).
// =============================================================================

function mesh(/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

// buildCarryMesh(kind) → a small Object3D (< 0.25 m), origin at its middle.
// Unknown kinds become a small grey sphere. Never throws.
export function buildCarryMesh(/** @type {unknown} */ kind) {
  const g = new THREE.Group();
  /** @type {(c: THREE.ColorRepresentation, extra?: Parameters<typeof litMaterial>[1]) => ReturnType<typeof litMaterial>} */
  const lit = (c, extra) => litMaterial(c, extra);
  switch (kind) {
    case 'sock': {
      const m = lit(0xe8e2d0);
      g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 8), m));
      const foot = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8), lit(0xd9573f), 0, -0.065, 0.035);
      foot.rotation.x = Math.PI / 2;
      g.add(foot);
      break;
    }
    case 'toymouse': {
      const m = lit(0x9a9aa6);
      g.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), m));
      g.add(mesh(new THREE.ConeGeometry(0.03, 0.05, 6), m, 0, 0, -0.06).rotateX(-Math.PI / 2));
      g.add(mesh(new THREE.BoxGeometry(0.01, 0.01, 0.1), lit(0xd98a9a), 0, -0.01, 0.1));
      break;
    }
    case 'leaf': {
      const l = mesh(new THREE.CircleGeometry(0.07, 8), lit(0x6aa84f, { side: THREE.DoubleSide }));
      l.rotation.x = -Math.PI / 2;
      g.add(l);
      break;
    }
    case 'stick': {
      const s = mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.22, 6), lit(0x7a5a38));
      s.rotation.z = Math.PI / 2;
      g.add(s);
      break;
    }
    case 'pinecone': {
      g.add(mesh(new THREE.ConeGeometry(0.05, 0.13, 7), lit(0x6b4a2e)).rotateX(Math.PI));
      break;
    }
    case 'acorn': {
      g.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), lit(0xb07a3c), 0, -0.01, 0));
      g.add(mesh(new THREE.SphereGeometry(0.043, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), lit(0x5a3e24), 0, 0.005, 0));
      break;
    }
    case 'shell': {
      const s = mesh(new THREE.SphereGeometry(0.06, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), lit(0xf3d9cf));
      s.scale.set(1, 0.5, 0.85);
      g.add(s);
      break;
    }
    case 'driftwood': {
      const s = mesh(new THREE.BoxGeometry(0.2, 0.04, 0.05), lit(0xb9a98c));
      s.rotation.y = 0.3;
      g.add(s);
      break;
    }
    case 'cap': {
      const m = lit(0x3f6fb0);
      g.add(mesh(new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m));
      g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 10, 1, false, 0, Math.PI), m, 0, 0, 0.07));
      break;
    }
    case 'rope': {
      const t = mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 12), lit(0xc9a55c));
      t.rotation.x = Math.PI / 2;
      g.add(t);
      break;
    }
    case 'glove': {
      // A work glove drawn as one at any size (in her mouth it is about 7x): a cream cuff, a palm, four fingers apart and a thumb
      const m = lit(0xd05a5a);
      g.add(mesh(new THREE.BoxGeometry(0.07, 0.022, 0.05), m, 0, 0, -0.005));
      g.add(mesh(new THREE.BoxGeometry(0.076, 0.028, 0.03), lit(0xf3e6c8), 0, 0, -0.045));
      for (let i = 0; i < 4; i++) { const len = i === 1 || i === 2 ? 0.055 : 0.044; g.add(mesh(new THREE.BoxGeometry(0.013, 0.018, len), m, -0.0285 + i * 0.019, 0, 0.02 + len / 2)); }
      g.add(mesh(new THREE.BoxGeometry(0.018, 0.018, 0.045), m, 0.048, 0, 0.008).rotateY(0.7));
      break;
    }
    case 'ribbon': {
      const m = lit(0xe05a9a, { side: THREE.DoubleSide });
      g.add(mesh(new THREE.PlaneGeometry(0.03, 0.2), m).rotateX(-Math.PI / 2));
      g.add(mesh(new THREE.SphereGeometry(0.02, 6, 6), m));
      break;
    }
    case 'strawhat': {
      // The farmer's straw hat (Appletree Farm's goat job, src/farmjobs.js):
      // the scarecrow's hat, at the size a cat can carry by the brim.
      const k = 0.44;
      g.add(mesh(new THREE.CylinderGeometry(0.5 * k, 0.5 * k, 0.04 * k, 12), lit(0xb9963f), 0, 0.02 * k, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.2 * k, 0.27 * k, 0.18 * k, 12), lit(0xdcbb5c), 0, 0.13 * k, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.275 * k, 0.28 * k, 0.05 * k, 12), lit(0xc2463a), 0, 0.065 * k, 0));
      break;
    }
    case 'fishhead': {
      // The Market's fish head (the hungry stray's mission, world/marketerrandlive.js)
      const m = lit(0xaab4bc);
      const body = mesh(new THREE.SphereGeometry(0.05, 8, 6), m);
      body.scale.set(1, 1, 1.5);
      g.add(body);
      g.add(mesh(new THREE.ConeGeometry(0.045, 0.08, 6), lit(0x8f9aa3), 0, 0, 0.1).rotateX(Math.PI / 2));
      break;
    }
    default:
      g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), lit(0x9a9a9a)));
  }
  return g;
}

// Every distinct geometry / material under an object, so each is freed once.
function collect(/** @type {THREE.Object3D} */ root, /** @type {Set<THREE.BufferGeometry>} */ geos, /** @type {Set<THREE.Material>} */ mats) {
  root.traverse((/** @type {THREE.Object3D & { geometry?: THREE.BufferGeometry, material?: THREE.Material | THREE.Material[] }} */ o) => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.add(m);
    }
  });
}

// createCarryables(scene, list) — list is [{ id, kind, x, z }] (propsFor's
// carryables). Items start on the ground at their home.
// Gorge part 1: items rest on `ground` (FLAT_GROUND: y 0), at home and put down.
/** @typedef {{ id: string, kind: string, label?: string, mesh: THREE.Object3D, onGround: boolean, holder: THREE.Object3D | null, homeX: number, homeZ: number, lift: number, job?: boolean, reach?: number }} CarryItem */
/** @typedef {{ id: string, kind: string, x: number, z: number, label?: string, mesh?: THREE.Object3D }} CarrySpec */
export function createCarryables(/** @type {THREE.Object3D} */ scene, /** @type {CarrySpec[] | null | undefined} */ list, { ground = FLAT_GROUND } = /** @type {{ ground?: typeof FLAT_GROUND }} */ ({})) {
  const items = /** @type {CarryItem[]} */ ([]);
  const byId = /** @type {Map<string, CarryItem>} */ (new Map());
  let disposed = false;

  function make(/** @type {CarrySpec} */ c) {
    const obj = c.mesh ?? buildCarryMesh(c.kind);
    // Rest the mesh on the ground: lift by however far it extends below its origin.
    const box = new THREE.Box3().setFromObject(obj);
    const lift = Number.isFinite(box.min.y) ? -box.min.y : 0;
    const item = /** @type {CarryItem} */ ({ id: c.id, kind: c.kind, label: c.label, mesh: obj, onGround: true, holder: null, homeX: c.x, homeZ: c.z, lift });
    obj.position.set(c.x, ground.y(c.x, c.z) + lift, c.z);
    scene.add(obj); // (at home it lies where the world put it)
    items.push(item);
    byId.set(c.id, item);
    return item;
  }
  for (const c of list ?? []) make(c);

  function place(/** @type {CarryItem} */ item, /** @type {number} */ x, /** @type {number} */ z, from = /** @type {number} */ (-Infinity)) {
    item.onGround = true;
    item.holder = null;
    leaveMouth(item.mesh);
    item.mesh.position.set(x, hooks.rest(scene, x, z, Math.max(from, ground.y(x, z)), items.map((i) => i.mesh)) + item.lift, z);
    item.mesh.quaternion.identity();
    item.mesh.visible = true;
  }

  return {
    list: items,
    placeInMouth, leaveMouth, // (carrylook.js, for a place's own mission whose chunk may import its own files alone: the Moon's errands, the Sealab's fuses)
    // One more thing, made after the walk began and out of sight until it is
    // put somewhere (placeAt): a job's own item (the Farm's straw hat). `job`
    // marks it as this device's alone: it is never sent to a co-walker and
    // never becomes a mark (carry.js walkEndMarks). `label` (a plain
    // string) names a place job's item in the prompts; `mesh` is a prebuilt Object3D used instead of buildCarryMesh.
    addHidden(/** @type {CarrySpec} */ c) {
      if (disposed || byId.has(c.id)) return byId.get(c.id) ?? null;
      const item = make(c);
      item.job = true;
      item.onGround = false;
      item.mesh.visible = false;
      return item;
    },
    // Shown where it is put, and no longer something to pick up.
    showAt(/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z) {
      const it = byId.get(id);
      if (!it) return;
      place(it, x, z);
      it.onGround = false;
    },
    // The nearest item lying on the ground within maxDist (horizontal), or null; `jobOnly`: a job's or a story's own things alone.
    nearest(/** @type {{ x: number, z: number }} */ pos, /** @type {number} */ maxDist, jobOnly = false) {
      let best = /** @type {CarryItem | null} */ (null);
      let bestD = Infinity;
      for (const it of items) {
        if (!it.onGround || (jobOnly && !it.job)) continue;
        const d = Math.hypot(it.mesh.position.x - pos.x, it.mesh.position.z - pos.z);
        if (d <= Math.max(maxDist, it.reach ?? 0) && d <= bestD) { // (a story's own thing may reach further, so a running cat is offered it in time)
          bestD = d;
          best = it;
        }
      }
      return best;
    },
    hold(/** @type {string} */ id, /** @type {THREE.Object3D | null | undefined} */ holder) {
      const it = byId.get(id);
      if (!it) return;
      it.onGround = false;
      it.holder = holder ?? null;
      it.mesh.visible = !!holder;
    },
    placeAt(/** @type {string} */ id, /** @type {number} */ x, /** @type {number} */ z, /** @type {number | undefined} */ y = undefined) {
      const it = byId.get(id);
      if (it) place(it, x, z, y);
    },
    // Off the ground and held by nobody visible (a keepsake already in the den).
    take(/** @type {string} */ id) {
      const it = byId.get(id);
      if (!it) return;
      it.onGround = false;
      it.holder = null;
      it.mesh.visible = false;
      leaveMouth(it.mesh);
    },
    update() {
      for (const it of items) {
        const h = it.holder;
        if (!h) continue;
        if (!h.parent) {
          it.mesh.visible = false;
          continue;
        }
        it.mesh.visible = true;
        placeInMouth(it.mesh, h);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      const geos = /** @type {Set<THREE.BufferGeometry>} */ (new Set());
      const mats = /** @type {Set<THREE.Material>} */ (new Set());
      for (const it of items) {
        scene.remove(it.mesh);
        collect(it.mesh, geos, mats);
        it.holder = null;
      }
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      items.length = 0;
      byId.clear();
    },
  };
}
