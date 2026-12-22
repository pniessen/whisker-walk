// HARVEST HOLLOW: THE BIG PLANTS PASS (beauty pass, lazy: loaded with the stage, hollowstageb.js). The biggest things on screen are the trees, and every one was the same lollipop (a straight peg and four
// lumps). This redraws EVERY tree (the great oak, the whole orchard, every ring tree) as the nature kit's broadleaf: a trunk that forks into limbs, each carrying its own leaf cluster, sky between them
// (docs/nature-kit/plants.md). One drawing style for the whole place, never a few new trees among old lumps. The path's side gets the full crown (the orchard, the oak, ring trees within P.NEAR_PATH of a path);
// the trees further back get the kit's cheap crown (about a fifth of the triangles). Every tree is drawn on every setting (kit option keep: 'all': LOW the cheap crown, LITE the far shape) and casts a shadow
// (kit option shadow). Three instanced draws (autumn near, apple near, cheap far), each with a shadow stand-in; no collider, no light. The orchard's apples hang on the kit crowns' own leaves (HIGH only).
// The plain trees this replaces are still drawn in a "spare" mesh (hollow.js, hollowstageb.js) that this hides, so a walk with no life still shows trees. Seeded only; the walk's clock comes in through update.
import * as THREE from 'three';
import * as P from './hollowplan.js';
import { hash01 } from './hashmath.js';
import { makeTreeCrown } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';

/** Autumn maple and oak: gold, amber and red lumps on the same tree (the kit alternates them by limb). */
const BROADLEAF = Object.freeze([0xe0a830, 0xd8782c, 0xc84c30]);
/** Apple trees not yet turned: green-gold, as the plain ones were. */
const ORCHARD_GREEN = Object.freeze([0xb4c458, 0xa4b84c, 0xc2cf62]);
const BARK = 0x6b4a2e;
const APPLE_SEED = 9;

/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Spot */
const withYaw = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ scale) => ({ x, z, scale, yaw: hash01(x, z, 17) * Math.PI * 2 });

/** The placements: `autumn` (the great oak and the ring trees by a path, full crown), `apple` (all twelve orchard trees, full crown, index = the orchard's own), `far` (the other ring trees, cheap crown). Pure and seeded: the same every call. */
export function bigTreePlan() {
  const o = P.GREAT_OAK;
  /** @type {Spot[]} */ const autumn = [withYaw(o.x, o.z, o.s * 1.08)], far = /** @type {Spot[]} */ ([]);
  for (const t of P.ringTrees()) (P.pathGap(t.x, t.z) < P.NEAR_PATH ? autumn : far).push(withYaw(t.x, t.z, t.s * 1.2));
  const apple = P.orchardTrees().map((t) => withYaw(t.x, t.z, t.s * 1.08));
  return { autumn, apple, far };
}

/** @type {{ x: number, y: number, z: number, tone: number }[] | null} */
let probe = null;
/** Where an apple may hang on one orchard crown at scale 1 and yaw 0: points on the leaf skin's under side, read from the kit's own crown (so each sits on a leaf cluster), chosen by a seeded hash. */
function crownSpots() {
  if (probe) return probe;
  const tree = makeTreeCrown({ tier: 'high', kind: 'broadleaf', placements: [{ x: 0, z: 0, scale: 1, yaw: 0 }], colours: [...ORCHARD_GREEN], trunk: BARK, seed: APPLE_SEED });
  const mesh = /** @type {THREE.InstancedMesh | undefined} */ (tree.object.children.find((c) => /** @type {THREE.InstancedMesh} */ (c).isInstancedMesh));
  /** @type {{ x: number, y: number, z: number, nx: number, ny: number, nz: number }[]} */ const skin = [];
  if (mesh) {
    const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal, col = mesh.geometry.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const leaf = col.getY(i) >= col.getX(i) * 0.9; // bark is brown (red over green)
      if (leaf && y > 2.0 && y < 3.0 && Math.hypot(x, z) > 0.45 && nor.getY(i) < 0.25) skin.push({ x, y, z, nx: nor.getX(i), ny: nor.getY(i), nz: nor.getZ(i) });
    }
  }
  tree.dispose();
  skin.sort((a, b) => hash01(a.x, a.z, 71 + Math.round(a.y * 10)) - hash01(b.x, b.z, 71 + Math.round(b.y * 10)));
  /** @type {{ x: number, y: number, z: number, tone: number }[]} */ const out = [];
  for (const s of skin) {
    if (out.length >= P.ORCHARD.apples) break;
    if (out.some((p) => Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) < 0.45)) continue;
    out.push({ x: s.x + s.nx * 0.05, y: s.y + s.ny * 0.05, z: s.z + s.nz * 0.05, tone: hash01(s.x, s.y, 5) * 2 - 1 });
  }
  return (probe = out);
}

/** The hanging apples of orchard tree `i`, in the world (the crown's skin points turned by that tree's yaw and scaled): P.ORCHARD.apples of them. */
export function appleSpots(/** @type {number} */ i) {
  const t = bigTreePlan().apple[i], c = Math.cos(t.yaw), s = Math.sin(t.yaw);
  return crownSpots().map((p) => ({ x: t.x + (p.x * c + p.z * s) * t.scale, y: p.y * t.scale, z: t.z + (-p.x * s + p.z * c) * t.scale, tone: p.tone }));
}

/**
 * Draws the pass into the scene and ties it to the life's clock. Returns { update, dispose } like the stage's own life; `inner` is that life, called through.
 * @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: import('./natureplantbase.js').TierLike }} ctx
 * @param {{ update: Function, dispose: Function }} inner
 */
export function withBigTrees(ctx, inner) {
  const plan = bigTreePlan(), tier = tierName(ctx.tier), common = { reducedMotion: !!ctx.reducedMotion, keep: /** @type {'all'} */ ('all'), shadow: true };
  const near = { ...common, tier: ctx.tier }, back = { ...common, tier: tier === 'lite' ? 'lite' : 'low' }; // the cheap crown further back, on HIGH too
  const broad = makeTreeCrown({ ...near, kind: 'broadleaf', placements: plan.autumn, colours: [...BROADLEAF], trunk: BARK, seed: 6 });
  const apple = makeTreeCrown({ ...near, kind: 'broadleaf', placements: plan.apple, colours: [...ORCHARD_GREEN], trunk: BARK, seed: APPLE_SEED });
  const distant = makeTreeCrown({ ...back, kind: 'broadleaf', placements: plan.far, colours: [...BROADLEAF], trunk: BARK, seed: 11 });
  const spares = /** @type {import('three').Object3D[]} */ ([]), hanging = /** @type {import('three').Object3D[]} */ ([]);
  ctx.scene.traverse((m) => { if (m.name.startsWith('hollowspare') || m.name.startsWith('hollowbspare')) spares.push(m); else if (m.name.startsWith('hollowhang')) hanging.push(m); });
  for (const m of spares) m.visible = false; // the kit draws every tree on every setting
  for (const m of hanging) m.visible = tier === 'high'; // the apples sit on the full crown only
  const group = new THREE.Group();
  group.name = 'hollow:bigplants';
  group.add(broad.object, apple.object, distant.object);
  ctx.scene.add(group);
  return {
    ...inner,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown} */ cam) {
      inner.update(dt, t, cat, cam);
      broad.update(t, cat);
      apple.update(t, cat);
      distant.update(t, cat);
    },
    dispose() {
      inner.dispose();
      ctx.scene.remove(group);
      broad.dispose(); apple.dispose(); distant.dispose();
      for (const m of spares) m.visible = true;
      for (const m of hanging) m.visible = true;
    },
  };
}
