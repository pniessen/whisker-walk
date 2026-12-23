// LIVELY WORLDS: A PLAN, ADDED TO A WORLD. A plan file (plans/<id>.js) is pure data: where the small things stand, what she can find, sit on, tip, chase and
// look at, and where the friendly strays live. `livelyStage(plan)` is what the world's lazy stage puts in its slot: called once at build, it draws the plan
// (draw.js) and hands back the world's data with the plan added. Every list it fills is one the walk already reads (walkcritters, walkprops, walkcast, the
// moments, goals, the prompts), so a plan needs no new system and no save key. A world with no plan is untouched.
import { hollowMaterials } from '../hollowkit.js';
import { drawPlan, stackTop, tipBuild } from './draw.js';
import { SOLID_R } from './pieces.js';
import { familyOf, familyPiece } from './families.js';
import { lazyPlaythings } from './playlazy.js';

/** @typedef {[string, number, number, { y?: number, s?: number, c?: number, yaw?: number }?]} Piece */
/** @typedef {{ x: number, z: number, y?: number, yaw?: number, family?: string, pieces: Piece[] }} Cluster */
/** @typedef {{ x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, y0: number, y1: number, base?: number, every?: number, kinds?: string[], c?: number }} Wall */
/** @typedef {{ x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, y: number, base?: number, c?: number }} Roof */
/** @typedef {{ id: string, x: number, z: number, kind: 'low' | 'high' | 'barrel' | 'bales' | 'logs', yaw?: number, c?: number, family?: string, label?: string, vantage?: boolean }} Stack */
/** @typedef {{ id: string, x: number, z: number, on?: string, label: string }} Find */
/** @typedef {{ id: string, x: number, z: number, label: string }} Scenic */
/** @typedef {{ type: string, x: number, z: number, x2?: number, z2?: number }} Animal */
/** @typedef {{ id: string, label: string, x: number, z: number, from: { x: number, z: number }, type?: string }} Moment */
/** @typedef {{ x: number, z: number, piece: string, prompt: string, c?: number }} Tip */
/** @typedef {{ x: number, z: number, yaw?: number }} Box */
/** @typedef {{ x: number, z: number, roam: number }} Home */
/**
 * @typedef {{ id: string, family?: string, clusters?: Cluster[], walls?: Wall[], roofs?: Roof[], stacks?: Stack[], finds?: Find[], scenics?: Scenic[], animals?: Animal[], moments?: Moment[], tips?: Tip[], boxes?: Box[], yarn?: { x: number, z: number }[], strayCap?: number, strayHomes?: Home[], playthings?: import('./play.js').Plaything[], noCast?: boolean }} Plan
 */

/** The errands a lively world can finish (goals.js): everything a plan gives her a thing for. Never 'pet' (its friend cats have no pet errand). */
export const LIVELY_GOALS = Object.freeze(['critter', 'collectible', 'mischief', 'friend', 'photo', 'play', 'treasure', 'sits', 'scenic', 'hunt']);

/** The perch and the collider a stack makes (the perch's y is above the ground at the stack). */
export function stackPerch(/** @type {Stack} */ s) {
  const k = stackTop(s);
  return { perch: { x: s.x, z: s.z, y: k.top, kind: 'furniture', ...(s.label ? { label: s.label } : {}), ...(s.vantage ? { vantage: true } : {}) }, collider: { x: s.x, z: s.z, r: k.r } };
}

/** One collider for each solid piece a cluster stands on the ground (SOLID_R, of the piece its family makes it), where draw.js puts it; a piece lifted on another, or a cluster up on a roof (its own y), needs none. */
export function clusterColliders(/** @type {Plan} */ plan) {
  return (plan.clusters ?? []).filter((cl) => cl.y == null).flatMap((cl) => {
    const cy = Math.cos(cl.yaw ?? 0), sy = Math.sin(cl.yaw ?? 0);
    const fam = familyOf(plan, cl.family); // (the piece as the world's family has it: a farm's crate is an apple crate)
    return cl.pieces.map(([kind, dx, dz, o = {}]) => /** @type {const} */ ([familyPiece(fam, kind).kind, dx, dz, o])).filter(([kind, , , o]) => SOLID_R[kind] && !((o.y ?? 0) > 0.1))
      .map(([kind, dx, dz, o]) => ({ x: cl.x + dx * cy + dz * sy, z: cl.z - dx * sy + dz * cy, r: SOLID_R[kind] * (o.s ?? 1) }));
  });
}

/** The find's spot: on its stack's top when it names one, on the ground when not. */
export function findSpot(/** @type {Plan} */ plan, /** @type {Find} */ f) {
  const s = f.on ? (plan.stacks ?? []).find((t) => t.id === f.on) : null;
  if (f.on && !s) throw new Error(`lively: find ${f.id} is on ${f.on}, which ${plan.id}'s plan has no stack called`);
  return s ? { id: f.id, x: s.x, z: s.z, y: stackTop(s).top, label: f.label } : { id: f.id, x: f.x, z: f.z, label: f.label };
}

/** The world's data with the plan added. Pure: it draws nothing, and gives new lists (the world's own are left as they were). */
export function applyPlan(/** @type {Record<string, unknown>} */ area, /** @type {Plan} */ plan, /** @type {import('three').Material | null} */ tipMat = null) {
  const made = (plan.stacks ?? []).map(stackPerch);
  const add = (/** @type {string} */ key, /** @type {unknown[]} */ more) => [.../** @type {unknown[]} */ (area[key] ?? []), ...more];
  return {
    ...area,
    colliders: add('colliders', [...made.map((m) => m.collider), ...clusterColliders(plan)]), // (the playthings' own join on their first frame: playlazy.js)
    perches: add('perches', made.map((m) => m.perch)),
    collectibles: add('collectibles', (plan.finds ?? []).map((f) => findSpot(plan, f))),
    scenics: add('scenics', (plan.scenics ?? []).map((s) => ({ ...s }))),
    critterSpawns: add('critterSpawns', (plan.animals ?? []).map((a) => ({ ...a }))),
    moments: add('moments', (plan.moments ?? []).map((m) => ({ ...m, from: { ...m.from } }))),
    tippables: add('tippables', (plan.tips ?? []).map((t) => ({ x: t.x, z: t.z, kind: t.piece, prompt: t.prompt, ...(tipMat ? { build: tipBuild(t.piece, t.c, tipMat) } : {}) }))),
    boxes: add('boxes', (plan.boxes ?? []).map((b) => ({ x: b.x, z: b.z }))),
    ...(plan.yarn?.length ? { yarnSpots: plan.yarn.map((y) => ({ ...y })) } : {}),
    ...(plan.strayCap ? { strayCap: plan.strayCap, strayHomes: (plan.strayHomes ?? []).map((h) => ({ ...h })) } : {}),
    goalTypes: LIVELY_GOALS,
  };
}

/** What a world's lazy stage puts in its slot: `(scene, area) => area`, drawing the plan's one mesh into the scene on the way. */
export function livelyStage(/** @type {Plan} */ plan) {
  return (/** @type {import('three').Object3D} */ scene, /** @type {Record<string, unknown>} */ area) => {
    const ground = /** @type {import('./draw.js').Ground} */ (area.ground ?? { y: () => 0 });
    const mat = hollowMaterials().paint;
    for (const m of drawPlan(plan, ground, mat)) scene.add(m);
    const done = applyPlan(area, plan, mat);
    if (!plan.playthings?.length) return done;
    const inner = /** @type {((ctx: Record<string, unknown>) => import('./play.js').Life | null | undefined) | undefined} */ (area.life);
    const solid = /** @type {{ x: number, z: number, r: number }[]} */ (done.colliders);
    return { ...done, life: (/** @type {Record<string, unknown>} */ ctx) => lazyPlaythings(inner?.(ctx) ?? { update() {}, dispose() {} }, plan, { ...ctx, scene: /** @type {import('three').Object3D} */ (ctx?.scene ?? scene) }, mat, solid) }; // (the playthings: play.js, a lazy chunk fetched when the walk starts)
  };
}
