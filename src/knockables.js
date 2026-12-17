import * as THREE from 'three';
import { litMaterial } from './render/materials.js';
import { FLAT_GROUND } from './ground.js';

// =============================================================================
// Knockables — the cup on the car roof, the geranium on the porch roof, the
// book on the bench (v21 Stream 3b, Task 10). A cat perched beside one can
// knock it off: it falls in a short arc to its curated `fallTo` on the ground,
// tips onto its side, settles, and STAYS THERE for the rest of the walk.
// Nothing is saved; the next walk builds them all standing again.
//
// The fall is a pure function of the curated entry (propsets.js) and the time
// since the knock, and the final pose is snapped exactly, so both co-walkers'
// devices land it at the same spot in the same pose whatever their frame
// rates. No randomness of any kind.
//
// Shadows. Nothing here casts a real one: walk.js's castShadow pass only
// lets a mesh cast when it is at least 0.12 m tall AND either 1.3 m tall or
// 1.0 m across, and a cup is neither. Nor are these registered with walk.js's
// live contact-decal rig: a mover decal is a circle on the GROUND under its
// object, so a cup on a car roof would get a blob on the road beneath the car
// and a falling one would drag it along. Instead each one lays its own small,
// fixed, flat decal (scent.js's CircleGeometry + MeshBasicMaterial idiom, soft
// at the rim) under where it lands, shown from the moment it touches down and
// never while it stands or falls.
//
// Each mesh and material is created per item and disposed exactly once in
// dispose() (the carryables.js pattern), which runs before endWalk's scene
// traversal so that traversal never frees them a second time.
// =============================================================================

const FALL = 0.5;    // seconds: the arc off the ledge, tipping as it goes
const SETTLE = 0.18; // seconds: one small bounce where it lands
const DURATION = FALL + SETTLE;
const HOP = 0.12;    // metres: the little lift a swatted thing gets off the ledge
const BOUNCE = 0.03; // metres: the settle's bounce
const LEVEL = 0.3;   // metres: how far the cat's perch may sit from the item's ledge
const DECAL_ALPHA = 0.4;  // the landed decal's darkness at its centre, fading to 0 at the rim
const DECAL_LIFT = 0.004; // metres above the ground, so it never fights the ground for depth
const DECAL_SPREAD = 1.3; // decal radius over the landed thing's half-width

// How far over it ends up, about its own local x axis (so its top swings
// toward fallTo). A book lying flat lands face down; everything else on its side.
const TIP = /** @type {Record<string, number>} */ ({ book: Math.PI });
const SIDE = Math.PI / 2;

function mesh(/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

// buildKnockMesh(kind) → a small Group with its base near y 0 (the exact rest
// height is measured, not assumed). Unknown kinds become a small grey sphere.
export function buildKnockMesh(/** @type {string} */ kind) {
  const g = new THREE.Group();
  const lit = (/** @type {number} */ c) => litMaterial(c);
  switch (kind) {
    case 'cup': {
      const china = lit(0xf2efe8);
      g.add(mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 10), china, 0, 0.05, 0));
      g.add(mesh(new THREE.TorusGeometry(0.025, 0.007, 5, 10), china, 0.055, 0.055, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.005, 10), lit(0x6b4226), 0, 0.093, 0)); // the coffee
      break;
    }
    case 'flowerpot': {
      g.add(mesh(new THREE.CylinderGeometry(0.12, 0.085, 0.18, 8), lit(0xc06a48), 0, 0.09, 0));
      g.add(mesh(new THREE.IcosahedronGeometry(0.1, 0), lit(0x4e9440), 0, 0.24, 0));
      g.add(mesh(new THREE.SphereGeometry(0.045, 6, 5), lit(0xd8433c), 0.03, 0.33, 0.02)); // a geranium
      break;
    }
    case 'can': {
      g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 10), lit(0x9aa4ae), 0, 0.07, 0));
      g.add(mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.02, 10), lit(0x3f7fc0), 0, 0.13, 0)); // a lick of blue paint
      break;
    }
    case 'book': {
      g.add(mesh(new THREE.BoxGeometry(0.16, 0.035, 0.22), lit(0x3a6ab0), 0, 0.0175, 0));
      g.add(mesh(new THREE.BoxGeometry(0.15, 0.03, 0.212), lit(0xf4efe0), 0.008, 0.0175, 0)); // the pages' edge
      break;
    }
    case 'bucket': {
      const tin = lit(0x5a8fb0);
      g.add(mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.2, 10), tin, 0, 0.1, 0));
      g.add(mesh(new THREE.TorusGeometry(0.12, 0.008, 4, 12, Math.PI), tin, 0, 0.2, 0));
      break;
    }
    default:
      g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), lit(0x9a9a9a), 0, 0.05, 0));
  }
  return g;
}

// How far the group must be lifted for its lowest point to sit at y 0, in a
// given pose. Measured with the group at the origin, before it joins a scene.
function liftFor(/** @type {THREE.Object3D} */ group, /** @type {number} */ yaw, /** @type {number} */ tip) {
  group.position.set(0, 0, 0);
  group.rotation.set(tip, yaw, 0, 'YXZ');
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  return Number.isFinite(box.min.y) ? -box.min.y : 0;
}

// Where it lands: on the ground (y 0) unless the curated fallTo names the
// height of the deck or kerb it lands on.
const groundY = (/** @type {{ y?: number }} */ fallTo) => (Number.isFinite(fallTo.y) ? fallTo.y : 0);

// A small dark disc lying flat, darkest at its centre and clear at its rim
// (per-vertex alpha on a CircleGeometry fan: vertex 0 is the centre). Hidden
// until the thing lands. userData.contactDecal keeps walk.js's shadow pass off
// it, as render/contactshadows.js does for its own decals.
function buildDecal(/** @type {number} */ radius) {
  const geo = new THREE.CircleGeometry(radius, 16);
  const rgba = new Float32Array(geo.attributes.position.count * 4); // black, clear
  rgba[3] = DECAL_ALPHA;
  geo.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false });
  const decal = new THREE.Mesh(geo, mat);
  decal.rotation.x = -Math.PI / 2;
  decal.castShadow = false;
  decal.receiveShadow = false;
  decal.userData.contactDecal = true;
  decal.visible = false;
  return decal;
}

// Every distinct geometry / material under an object, so each is freed once.
function collect(/** @type {THREE.Object3D} */ root, /** @type {Set<THREE.BufferGeometry>} */ geos, /** @type {Set<THREE.Material>} */ mats) {
  root.traverse((ob) => {
    const o = /** @type {{ geometry?: THREE.BufferGeometry, material?: THREE.Material | THREE.Material[] }} */ (ob);
    if (o.geometry) geos.add(o.geometry);
    if (o.material) {
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.add(m);
    }
  });
}

// createKnockables(scene, list) — list is propsFor(areaId).knockables:
// [{ id, kind, x, z, y, fallTo: { x, z } }]. Everything starts standing on its
// ledge. Entries are { id, kind, group, decal, down, anim }; `anim` is the
// seconds of fall still to play (0 standing, and 0 again once it has landed);
// `decal` is the contact decal it lies on once landed.
//
// Gorge part 1: `ground` (FLAT_GROUND by default). A ledge's y and a fallTo's
// y are metres above the ground at their own x, z; on flat ground every
// number is exactly the one that shipped.
export function createKnockables(/** @type {THREE.Object3D} */ scene, /** @type {readonly unknown[] | null | undefined} */ list, { ground = FLAT_GROUND } = /** @type {any} */ ({})) {
  const items = /** @type {import('./types/knockables').KnockEntry[]} */ ([]);
  const motion = /** @type {Map<import('./types/knockables').KnockEntry, import('./types/knockables').KnockMotion>} */ (new Map()); // entry → its curated fall, kept off the public shape
  let disposed = false;

  for (const k of /** @type {readonly import('./types/knockables').KnockSpec[]} */ (list ?? [])) {
    const group = buildKnockMesh(k.kind);
    const dx = k.fallTo.x - k.x;
    const dz = k.fallTo.z - k.z;
    const yaw = Math.atan2(dx, dz); // local +z faces where it will fall
    const tip = TIP[k.kind] ?? SIDE;
    const downLift = liftFor(group, yaw, tip);
    const standLift = liftFor(group, yaw, 0);
    const ledgeWorldY = ground.flat ? k.y : ground.y(k.x, k.z) + k.y;
    const landY = ground.flat ? groundY(k.fallTo) : ground.y(k.fallTo.x, k.fallTo.z) + groundY(k.fallTo);
    const m = {
      x: k.x, z: k.z, ledgeWorldY,
      from: new THREE.Vector3(k.x, ledgeWorldY + standLift, k.z),
      to: new THREE.Vector3(k.fallTo.x, landY + downLift, k.fallTo.z),
      yaw, tip,
    };
    // Measure where it will lie, once, for the decal under it.
    group.position.copy(m.to);
    group.rotation.set(tip, yaw, 0, 'YXZ');
    group.updateMatrixWorld(true);
    const lying = new THREE.Box3().setFromObject(group);
    const size = lying.getSize(new THREE.Vector3());
    const centre = lying.getCenter(new THREE.Vector3());
    const decal = buildDecal((Math.max(size.x, size.z) / 2) * DECAL_SPREAD);
    decal.position.set(centre.x, landY + DECAL_LIFT, centre.z);
    scene.add(decal);
    group.rotation.set(0, yaw, 0, 'YXZ');
    group.position.copy(m.from);
    scene.add(group);
    const entry = { id: k.id, kind: k.kind, group, decal, down: false, anim: 0 };
    items.push(entry);
    motion.set(entry, m);
  }

  // The pose `t` seconds after the knock. t >= DURATION is the resting pose,
  // set exactly, so every device ends on the same numbers.
  function pose(/** @type {import('./types/knockables').KnockEntry} */ entry, /** @type {number} */ t) {
    const m = /** @type {import('./types/knockables').KnockMotion} */ (motion.get(entry));
    const g = entry.group;
    entry.decal.visible = t >= FALL; // touched down: the settle and after
    if (t >= DURATION) {
      g.position.copy(m.to);
      g.rotation.set(m.tip, m.yaw, 0, 'YXZ');
      return;
    }
    if (t <= FALL) {
      const k = t / FALL;
      g.position.set(
        m.from.x + (m.to.x - m.from.x) * k,
        // gravity-ish: slow off the ledge, fast at the ground, with a little hop
        m.from.y + (m.to.y - m.from.y) * k * k + HOP * 4 * k * (1 - k),
        m.from.z + (m.to.z - m.from.z) * k,
      );
      g.rotation.set(m.tip * (1 - (1 - k) * (1 - k)), m.yaw, 0, 'YXZ');
      return;
    }
    const u = (t - FALL) / SETTLE;
    g.position.set(m.to.x, m.to.y + BOUNCE * Math.sin(u * Math.PI) * (1 - u), m.to.z);
    g.rotation.set(m.tip, m.yaw, 0, 'YXZ');
  }

  function knockEntry(/** @type {import('./types/knockables').KnockEntry | undefined} */ entry) {
    if (!entry || entry.down || !motion.has(entry)) return false;
    entry.down = true;
    entry.anim = DURATION;
    return true;
  }

  return {
    list: items,
    // The nearest item still standing on a ledge at the cat's perch height
    // (|worldY - its ledge's world y| < 0.3), within maxDist horizontally, or
    // null. worldY is the perch's world height (its relative y on flat ground).
    nearest(/** @type {{ x: number, z: number }} */ pos, /** @type {number} */ worldY, /** @type {number} */ maxDist) {
      let best = /** @type {import('./types/knockables').KnockEntry | null} */ (null);
      let bestD = maxDist;
      for (const e of items) {
        if (e.down) continue;
        const m = /** @type {import('./types/knockables').KnockMotion} */ (motion.get(e));
        if (!(Math.abs(worldY - m.ledgeWorldY) < LEVEL)) continue;
        const d = Math.hypot(m.x - pos.x, m.z - pos.z);
        if (d <= bestD) {
          bestD = d;
          best = e;
        }
      }
      return best;
    },
    // Whether THIS knock sent it over: false for anything already down, or
    // not one of this walk's entries.
    knock(/** @type {import('./types/knockables').KnockEntry} */ entry) {
      return knockEntry(entry);
    },
    // A co-walker's knock, by id. Found with list.find, so an unknown,
    // non-string or '__proto__' id is simply not found.
    knockById(/** @type {unknown} */ id) {
      if (typeof id !== 'string') return false;
      return knockEntry(items.find((e) => e.id === id));
    },
    update(/** @type {number} */ dt) {
      if (!(dt > 0)) return;
      for (const e of items) {
        if (!e.down || e.anim <= 0) continue;
        e.anim = Math.max(0, e.anim - dt);
        pose(e, DURATION - e.anim);
      }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      const geos = /** @type {Set<THREE.BufferGeometry>} */ (new Set());
      const mats = /** @type {Set<THREE.Material>} */ (new Set());
      for (const e of items) {
        scene.remove(e.group);
        scene.remove(e.decal);
        collect(e.group, geos, mats);
        collect(e.decal, geos, mats);
      }
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      items.length = 0;
      motion.clear();
    },
  };
}
