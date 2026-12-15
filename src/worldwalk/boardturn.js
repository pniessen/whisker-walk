// The board turned a quarter for a screen taller than wide (a phone held upright): the board is much wider than deep, so
// fitted to such a screen's width it filled about a third of it. The layout is turned (the east end goes to the top), not
// the camera, so tokens and landmarks still face the player. Only the picture turns: the walk, the roads and the save keep
// the map's own coordinates, and turningScene translates between the two at the scene's door.
import { groundH } from './terrain.js';

const MID = [92, 47]; // the middle it turns about
const FORESHORTEN = 0.82; // the camera's look down: a depth shows this much of itself

/** A map point where the turned board draws it (into `out`, if given one to reuse). @returns {number[]} [x, z] */
export const turnPoint = (/** @type {number} */ x, /** @type {number} */ z, out = [0, 0]) => { out[0] = MID[0] + (z - MID[1]); out[1] = MID[1] - (x - MID[0]); return out; };
/** And back: a point of the turned picture on the map. @returns {number[]} [x, z] */
export const unturnPoint = (/** @type {number} */ x, /** @type {number} */ z, out = [0, 0]) => { out[0] = MID[0] - (z - MID[1]); out[1] = MID[1] + (x - MID[0]); return out; };

/** The model with its places, roads and gates where the turned board draws them (a copy: the walk's own is untouched). */
export function turnModel(/** @type {ReturnType<typeof import('./model.js').walkMapModel>} */ model) {
  /** @template {{ x: number, z: number }} P @param {P} p @returns {P} */
  const at = (p) => { const [x, z] = turnPoint(p.x, p.z); return { ...p, x, z }; };
  return {
    ...model,
    stops: model.stops.map((s) => /** @type {typeof s} */ (at(s))),
    links: model.links.map((l) => ({ ...l, pts: l.pts.map((/** @type {number[]} */ p) => [...turnPoint(p[0], p[1]), ...p.slice(2)]) })),
    graph: { ...model.graph, nodes: new Map([...model.graph.nodes].map(([id, n]) => [id, { ...at(n), dx: n.dz ?? 1, dz: -(n.dx ?? 0) }])) },
  };
}

/** Does the turned board show clearly bigger on a view of w x h px? Never on one as wide as it is tall. */
export function turnFits(/** @type {number} */ w, /** @type {number} */ h, /** @type {{ x0: number, x1: number, z0: number, z1: number }} */ board) {
  if (w >= h) return false;
  const bw = board.x1 - board.x0, bd = board.z1 - board.z0;
  const scale = (/** @type {number} */ across, /** @type {number} */ deep) => Math.min(w / across, h / (deep * FORESHORTEN));
  return scale(bd, bw) > scale(bw, bd) * 1.15;
}

/**
 * The board's scene, turning the picture when the view's shape asks for it. Everything it is told and everything it answers
 * stays in the map's own coordinates.
 * @param {ReturnType<typeof import('./scene.js').createWorldScene>} inner
 * @param {{ turned: boolean, view: { w: number, h: number }, bounds(): { x0: number, x1: number, z0: number, z1: number } }} style
 * @returns {ReturnType<typeof import('./scene.js').createWorldScene>}
 */
export function turningScene(inner, style) {
  /** @type {ReturnType<typeof import('./model.js').walkMapModel> | null} */ let model = null;
  /** The board as the map lies (unturned), for the choice. */
  let flat = style.bounds();
  const seen = [0, 0]; // the answer of `to` and `back`, reused (every frame of a walk): read it at once
  const asIs = (/** @type {number} */ x, /** @type {number} */ z) => { seen[0] = x; seen[1] = z; return seen; };
  const to = (/** @type {number} */ x, /** @type {number} */ z) => (style.turned ? turnPoint(x, z, seen) : asIs(x, z));
  const back = (/** @type {number} */ x, /** @type {number} */ z) => (style.turned ? unturnPoint(x, z, seen) : asIs(x, z));
  const draw = () => {
    if (!model) return;
    inner.setModel(style.turned ? turnModel(model) : model);
    const b = style.bounds();
    flat = style.turned ? { x0: b.z0, x1: b.z1, z0: b.x0, z1: b.x1 } : b; // (only its width and depth are read)
  };
  const api = /** @type {typeof inner} */ (Object.create(inner));
  return Object.assign(api, {
    setModel(/** @type {NonNullable<typeof model>} */ m) { model = m; draw(); },
    resize(/** @type {number} */ w, /** @type {number} */ h) {
      style.view = { w, h };
      const want = turnFits(w, h, flat);
      if (want !== style.turned) { style.turned = want; draw(); inner.cam.backToCat(); }
      inner.resize(w, h);
    },
    putCat(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ yaw) { const v = to(x, z); inner.putCat(v[0], v[1], h, style.turned ? yaw + Math.PI / 2 : yaw); },
    follow(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h) { const v = to(x, z); inner.follow(v[0], v[1], h); },
    anchor(/** @type {{ id: string, x: number, z: number, h: number }} */ s) { const a = inner.anchor(s); if (!a) return null; const [x, z] = back(a.x, a.z); return { x, z, h: a.h }; },
    project(/** @type {number} */ x, /** @type {number} */ z, h = 0) { const [vx, vz] = to(x, z); return inner.project(vx, vz, h); },
    pick(/** @type {number} */ px, /** @type {number} */ py) { const g = inner.pick(px, py); if (!g) return null; const [x, z] = back(g.x, g.z); return { x, z }; },
    /** A push on the screen (right, down) as a direction on the map. */
    steer: (/** @type {number} */ dx, /** @type {number} */ dz) => (style.turned ? [-dz, dx] : [dx, dz]),
  });
}

/** The land's height under a point of the picture (a tap's ray lands by this, scene.js's `ground` hook). */
export function pictureGround(/** @type {boolean} */ turned, /** @type {number} */ x, /** @type {number} */ z) {
  const [mx, mz] = turned ? unturnPoint(x, z) : [x, z];
  return groundH(mx, mz);
}
