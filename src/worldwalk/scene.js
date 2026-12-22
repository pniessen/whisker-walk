// The walkable world map's picture: a low-poly continent of hills with water around it (terrain.js), scenery between the places
// (scenery.js), a plaza and a landmark for each place (landmarks.js: a lazy chunk, handed in as `landmarks`), the roads between them and a gate on the road to a place she
// cannot enter yet. One merged mesh for all of it, a few small meshes for the parts that may move one day, and the cat on top.
// (three.js is start-up's: a class used here that start-up does not use would be pulled into start-up, so the few helpers
// the game does not already carry -- a ray marched to the land, an octahedron -- are written here, small, rather than imported.)
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, BufferGeometry,
  Mesh, MeshLambertMaterial, PlaneGeometry, Vector3, Group, Box3,
} from 'three';
import { PLAZA_R } from './graph.js';
import { burrowMarks } from './tunnels.js';
import { Soup, shade } from './soup.js';
import { groundH, slopeAt, drawLand, placeTints, SEA_Y, COAST, PAN_LAND } from './terrain.js';
import { placeScenery, drawScenery, drawRiver } from './scenery.js';
import { createCameraRig, NEAR } from './camera.js';
import { seam } from './lsseam.js';

const LM_SCALE = 1.4; // landmarks are drawn about 9 units tall and scaled up so they read from the overview
const SEA = 0x5fb8e0;
const SEA_AT = [92, SEA_Y, 47]; // the water (terrain.js: the land rises out of it and the coves dip under it)
const SUN_AT = [-30, 60, 20];
const SKY = 0xbfe6f5;
export const ROAD_LIFT = 0.2; // a road is drawn this far over the land (its straights between points never cut a fold of it)
const MAX_H = 16; // nothing on the land is higher (the ray for a tap starts down from here)
const rgb = (/** @type {number | string} */ hex) => { const c = new Color(hex); return [c.r, c.g, c.b]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => a.map((v, i) => v + (b[i] - v) * t);

export { Soup };

/** @type {Record<string, number[]>} */
const PATH = { road: rgb(0xe8d6a3), beam: rgb(0xf4f1ff), pier: rgb(0xb98a58) };
const LOCK_RAIL = rgb(0xd9534f), LOCK_POST = rgb(0x7a4a2a), LOCK_GOLD = rgb(0xf2c230);

const normalAt = (/** @type {number} */ x, /** @type {number} */ z) => slopeAt(x, z).n;

/** @typedef {typeof import('./landmarks.js').drawLandmark} Landmarks */

/** A soft round patch, darker in the middle (a landmark's contact shadow on its plaza). */
function pool(/** @type {Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number[]} */ mid, /** @type {number[]} */ rim, segs = 14) {
  const up = [0, 1, 0];
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
    soup.tri([x, y, z], [x + Math.sin(a0) * r, y, z + Math.cos(a0) * r], [x + Math.sin(a1) * r, y, z + Math.cos(a1) * r], rim, up, up, up);
    soup.c.splice(soup.c.length - 9, 3, ...mid);
  }
}

/**
 * The land, the river, the plazas, the roads, the scenery and the landmarks for this model (the gates are their own, below), as
 * one geometry. `parts`: when given, the landmarks' moving parts (the Ferris wheel, the boats, the flags ...) are left out of
 * it and listed there instead, each in its own frame round its pivot, so they can be turned without a rebuild. `glow`: when
 * given, the house windows and lamp bulbs are poured into it instead (their own mesh, so they can be lit at night). `landmarks`
 * draws each place's miniature; without it (its chunk could not load) the plazas are bare.
 * @param {{ id: string, pivot: number[], geometry: BufferGeometry }[] | null} parts @param {Soup | null} glow
 * @param {Landmarks | null} [landmarks]
 */
export function buildTerrain(/** @type {import('./model.js').WalkModel} */ model, parts = null, glow = null, landmarks = null) {
  if (seam.parts) return seam.parts.buildTerrain(model, parts, glow, landmarks); // (the landscape map, ?landscape=1)
  const soup = new Soup();
  drawLand(soup, placeTints(Object.fromEntries(model.stops.filter((s) => !s.afar).map((s) => [s.regionId ?? s.id, s.color]))));
  drawRiver(soup, model.links, model.camps);
  model.stops.forEach((s, i) => { if (s.afar && s.id === 'reef') soup.disc(s.x, -0.3 + i * 0.001, s.z, 9.5, rgb(0x7fc3cc), 40); });
  for (const l of model.links) {
    if (l.kind === 'pier') for (let i = 2; i < l.pts.length - 2; i += 3) for (const k of [-1, 1]) { const [x, z, h] = l.pts[i]; soup.box(x, SEA_Y - 0.4, z + k * 0.95, 0.3, h - SEA_Y + 0.3, 0.3, rgb(0x6b4426)); }
    soup.band(l.pts, l.kind === 'pier' ? 2.2 : 2.4, l.kind === 'road' ? ROAD_LIFT : 0.08, PATH[l.kind] ?? PATH.road, l.kind === 'road' ? groundH : null, l.kind === 'road' ? normalAt : null);
  }
  drawScenery(soup, placeScenery(model), glow);
  model.stops.forEach((s) => {
    const land = rgb(s.color);
    if (s.id === 'moon') soup.cone(s.x, s.h - 6, s.z, PLAZA_R + 1, 6, shade(rgb(0xb7bad0), 0.9), 18);
    if (s.id === 'skyreach') soup.cone(s.x, s.h - 6, s.z, PLAZA_R + 1, 6, shade(rgb(0xe4edf8), 0.9), 18);
    soup.drum(s.x, s.h - 0.25, s.h + 0.18, s.z, PLAZA_R, shade(land, 1.05), shade(land, 0.7), 40);
    soup.ring(s.x, s.h + 0.2, s.z, PLAZA_R - 0.45, PLAZA_R, shade(land, 0.82), 48);
    if (s.selected) soup.ring(s.x, s.h + 0.24, s.z, PLAZA_R + 0.3, PLAZA_R + 1.1, rgb(0xf2c230), 48);
    pool(soup, s.x + 0.5, s.h + 0.19, s.z - 2.2, 3.6, shade(land, 0.72), shade(land, 1.0)); // the landmark's own shadow on its plaza
    const from = soup.p.length, lit = glow?.p.length ?? 0, y0 = s.h + 0.2;
    const big = (/** @type {number[]} */ p, i0 = 0) => { for (let i = i0; i < p.length; i += 3) { p[i] = s.x + (p[i] - s.x) * LM_SCALE; p[i + 1] = y0 + (p[i + 1] - y0) * LM_SCALE; p[i + 2] = s.z + (p[i + 2] - s.z) * LM_SCALE; } }; // bigger, so it reads at phone size
    landmarks?.(soup, s, rgb,(name, pivot, draw) => {
      if (!parts) { draw(soup); return; } // (all in the one mesh: scaled with the rest below)
      const ps = new Soup();
      draw(ps);
      big(ps.p); const at = [...pivot]; big(at);
      parts.push({ id: `${s.id}:${name}`, pivot: at, geometry: ps.geometry(at) });
    }, glow);
    big(soup.p, from);
    if (glow) big(glow.p, lit);
  });
  // the found secret tunnels (?tunnels=1): a burrow mark at each end and a dotted line along the way under the ground
  if (model.tunnels?.length) {
    const { holes, dots } = burrowMarks(model.stops, model.tunnels);
    const spot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number[]} */ col, /** @type {number} */ segs) => soup.disc(x, y, z, r, col, segs);
    for (const b of holes) { spot(b.x, b.h + 0.3, b.z, 2.1, rgb(0x6b4f33), 14); spot(b.x, b.h + 0.34, b.z, 1.4, rgb(0x17110d), 14); }
    for (const d of dots) spot(d.x, d.h + 0.3, d.z, 0.6, rgb(0x5a3f26), 6);
  }
  return soup.geometry();
}


/** A gate across the road, in its own frame (x across the road, z along it): the posts, and two leaves hinged at them. */
function gateParts() {
  const posts = new Soup();
  for (const k of [-1, 1]) posts.box(2.3 * k, 0, 0, 0.6, 2.6, 0.6, LOCK_POST);
  const leaf = (/** @type {number} */ k) => { // hinged at x = 2.3 * k, reaching to the middle
    const l = new Soup();
    l.box(-1.15 * k, 0.5, 0, 2.3, 0.4, 0.4, LOCK_RAIL);
    l.box(-1.15 * k, 1.5, 0, 2.3, 0.4, 0.4, LOCK_RAIL);
    if (k > 0) l.box(-2.1, 0.7, 0, 0.9, 0.9, 0.7, LOCK_GOLD);
    return l.geometry();
  };
  return { posts: posts.geometry(), right: leaf(1), left: leaf(-1) };
}
const GATE_OPEN_S = 0.9; // the leaves swing, then the whole gate fades
const GATE_FADE_S = 0.4; // (reduced motion: no swing, no fade: gone at once)
const smooth = (/** @type {number} */ t) => t * t * (3 - 2 * t);

const LM_TOP = 9 * LM_SCALE + 0.6; // how tall a landmark stands over its plaza (camera.js keeps out of it)
const LM_REACH = 8; // and how far from the plaza's middle it reaches (a little more, then it eases off)
const LAND = PAN_LAND; // (the coast the camera's pan keeps over: terrain.js's outline, before its coves; with ?aurora=1 a spur north to the Cold North's island)

/**
 * The ONE seam for "how high is it here" (the camera keeps above it): the land's height (terrain.js groundH, the hills as drawn;
 * the water where the land dips under it), and the landmarks standing on the plazas.
 * @param {{ x: number, z: number, h: number }[]} stops
 */
export function groundHeight(stops, /** @type {number} */ x, /** @type {number} */ z) {
  let y = Math.max(groundH(x, z), SEA_Y); // the land (or the water over a cove)
  for (const s of stops) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < LM_REACH + 4) y = Math.max(y, s.h + LM_TOP * Math.min(1, (LM_REACH + 4 - d) / 4));
  }
  return y;
}

/** @typedef {import('./board.js').MapStyle} MapStyle a map style's hooks (board.js; ?mapstyle=board), or none: today's look */
/** @param {{ reduced?: boolean, createRenderer?: () => WebGLRenderer, style?: MapStyle | null, landmarks?: Landmarks | null }} [o] */
export function createWorldScene({ reduced = false, createRenderer = () => new WebGLRenderer({ antialias: true }), style = null, landmarks = null } = {}) {
  const renderer = createRenderer();
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  const scene = new Scene();
  scene.background = new Color(SKY);
  const hemi = new HemisphereLight(0xeef6ff, 0x8a9a70, 1.25); // a cool sky, a warm low sun
  scene.add(hemi);
  const sun = new DirectionalLight(0xffe2b4, 1.75);
  sun.position.fromArray(SUN_AT);
  scene.add(sun);
  const sea = new Mesh(new PlaneGeometry(700, 500), new MeshLambertMaterial({ color: SEA }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.fromArray(SEA_AT);
  const L = seam.parts?.frame; // (the landscape map's frame, ?landscape=1: a bigger land)
  if (L) { sea.position.fromArray(L.sea); sea.scale.set(L.seaScale, L.seaScale, 1); }
  scene.add(sea);
  const land = new Mesh(new BufferGeometry(), new MeshLambertMaterial({ vertexColors: true }));
  scene.add(land);
  const glowMat = new MeshLambertMaterial({ vertexColors: true }); // the windows and lamp bulbs: the land's own look by day
  const glow = new Mesh(new BufferGeometry(), glowMat);
  glow.visible = false;
  scene.add(glow);
  const props = new Group(); // the landmarks' moving parts, each its own small mesh round its pivot (still: nothing turns them yet)
  scene.add(props);
  /** @type {Map<string, Mesh>} */
  const movers = new Map();
  const gp = gateParts();
  const gateMat = new MeshLambertMaterial({ vertexColors: true });
  /** @type {Map<string, { group: Group, left: Group, right: Group, mat: MeshLambertMaterial | null, t: number }>} */
  const gates = new Map(); // a gate for each place that is shut; one that opens plays a short animation, then goes
  /** @type {{ group: Group, left: Group, right: Group, mat: MeshLambertMaterial | null, t: number }[]} */
  const opening = [];
  const standGate = (/** @type {Group} */ group, /** @type {{ x: number, z: number, h: number, dx?: number, dz?: number }} */ n) => { group.position.set(n.x, n.h, n.z); group.rotation.y = Math.atan2(-(n.dx ?? 0), -(n.dz ?? 1)); };
  const makeGate = (/** @type {{ x: number, z: number, h: number, dx?: number, dz?: number }} */ n) => {
    const group = new Group(), left = new Group(), right = new Group();
    standGate(group, n);
    left.position.x = -2.3; right.position.x = 2.3;
    left.add(new Mesh(gp.left, gateMat)); right.add(new Mesh(gp.right, gateMat));
    group.add(new Mesh(gp.posts, gateMat), left, right);
    scene.add(group);
    return { group, left, right, mat: null, t: 0 };
  };
  /** A gate starts to open: its own material, to fade. @param {{ group: Group, left: Group, right: Group, mat: MeshLambertMaterial | null, t: number }} g */
  const openGate = (g) => {
    g.mat = gateMat.clone(); g.mat.transparent = true;
    g.group.traverse((o) => { const m = /** @type {Mesh} */ (o); if (m.isMesh) m.material = /** @type {MeshLambertMaterial} */ (g.mat); });
    opening.push(g);
  };
  const rig = new Group(); // the cat, standing where the map says
  scene.add(rig);
  const gem = new Soup(); // the "where next" gem: an octahedron
  for (const sy of [1, -1]) for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b = a + Math.PI / 2; gem.tri([Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9], [Math.sin(b) * 0.9, 0, Math.cos(b) * 0.9], [0, sy * 0.9, 0], [0.95, 0.76, 0.19]); }
  const cue = new Mesh(gem.geometry(), new MeshLambertMaterial({ vertexColors: true }));
  cue.visible = false;
  scene.add(cue);

  const camera = new PerspectiveCamera(38, 1, 1, L?.far ?? 600);
  style?.setup?.({ scene, sea, land, rig, camera });
  let stops = /** @type {ReturnType<typeof import('./model.js').walkMapModel>['stops']} */ ([]);
  const groundAt = (/** @type {number} */ x, /** @type {number} */ z) => groundHeight(stops, x, z);
  const cam = createCameraRig({ land: L?.pan ?? LAND, groundAt, reduced, fov: camera.fov }); // zoom, pan and tilt (camera.js)
  if (L) cam.setFrame({ centre: L.centre, land: L.pan });
  let cueOn = true;
  let w = 1, h = 1, cat = /** @type {import('three').Object3D | null} */ (null), cueAt = /** @type {{ x: number, z: number, h: number } | null} */ (null);
  const tmp = new Vector3();
  const far = new Vector3();

  const posed = cam.pose(); // filled anew each time
  function aim() {
    const p = cam.pose(posed);
    camera.position.set(p.pos.x, p.pos.y, p.pos.z);
    camera.lookAt(p.look.x, p.look.y, p.look.z);
    camera.updateMatrixWorld(true);
  }
  function overviewDist() {
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const [fw, fh] = L?.size ?? [205, 112];
    return Math.max(fw / (2 * t * camera.aspect), fh / (2 * t)) * 1.02;
  }
  function fit() {
    const t = cam.wantTilt; // (a style frames along it: today's angle, or one held, the table's)
    const o = style?.overview?.(camera, new Vector3(0, Math.sin(t), Math.cos(t))); // the style's own whole-map framing (the board's), else the land's
    if (o) { cam.setFrame({ centre: o.at, land: o.land, lockTilt: true }); cam.setRange(NEAR, o.dist); aim(); } else cam.setRange(NEAR, overviewDist());
  }

  const api = {
    canvas, camera, cam, groundAt, style,
    /** Where a place's name goes (the style's), or null: over its plaza. */
    anchor: (/** @type {{ id: string, x: number, z: number, h: number }} */ s) => style?.anchor?.(s) ?? null,
    /** A tap the style takes for itself (a die, a token), or null. */
    tap: (/** @type {number} */ px, /** @type {number} */ py) => style?.tap?.(px, py, w, h) ?? null,
    /** Zoomed all the way out (or nearly): the whole map. */
    get overview() { return cam.whole; },
    get catObject() { return cat; },
    /** The landmarks' moving parts by id ('fair:wheel', 'docks:boat' ...): each turns about its own position. */
    get parts() { return movers; },
    /** Draw only the gates of these places; the ?maplocks=hidden trial. */
    showGatesOf(/** @type {Set<string>} */ ids) { for (const [id, g] of gates) g.group.visible = ids.has(id.replace('#gate', '')); },
    /** How many gates are playing their opening now. */
    get opening() { return opening.length; },
    /** Is the gold "where next" gem on the map? */
    get cueShown() { return cue.visible; },
    /** What the map's extras may touch (sceneapi.js). */
    get api() { return world; },
    /** Glide to the whole map, or back to the close view of the cat (reduced motion: jump). */
    setOverview(/** @type {boolean} */ on) { cam.setWhole(!!on); if (reduced) aim(); },
    resize(/** @type {number} */ nw, /** @type {number} */ nh) {
      w = Math.max(1, Math.floor(nw)); h = Math.max(1, Math.floor(nh));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      fit();
      aim();
    },
    setModel(/** @type {import('./model.js').WalkModel} */ model) {
      land.geometry.dispose();
      /** @type {{ id: string, pivot: number[], geometry: BufferGeometry }[]} */
      const list = [];
      const lights = new Soup();
      land.geometry = style ? style.terrain(model) : buildTerrain(model, list, lights, landmarks);
      glow.geometry.dispose();
      glow.geometry = lights.tris ? lights.geometry() : new BufferGeometry();
      glow.visible = lights.tris > 0;
      stops = model.stops;
      for (const m of movers.values()) { movers.delete(m.name); m.geometry.dispose(); props.remove(m); }
      for (const pt of list) { const m = new Mesh(pt.geometry, land.material); m.name = pt.id; m.position.fromArray(pt.pivot); m.userData.at = m.position.clone(); props.add(m); movers.set(pt.id, m); } // (at: where it stands when still)
      if (style) fit();
      const now = new Set([...model.graph.nodes.values()].filter((n) => n.gate).map((n) => n.id));
      for (const [id, g] of gates) {
        if (now.has(id)) continue;
        gates.delete(id);
        openGate(g);
      }
      for (const id of now) { // (a standing gate moves with its place: a style may redraw the map turned)
        const n = /** @type {NonNullable<ReturnType<typeof model.graph.nodes.get>>} */ (model.graph.nodes.get(id)), had = gates.get(id);
        if (had) standGate(had.group, n); else gates.set(id, makeGate(n));
      }
      const nx = model.stops.find((s) => s.next);
      cueAt = nx ? { x: nx.x, z: nx.z, h: nx.h } : null;
      cue.visible = cueOn && !!cueAt;
    },
    setCat(/** @type {import('three').Object3D | null} */ obj, length = 5.6) {
      if (cat) rig.remove(cat);
      cat = obj;
      if (!cat) return;
      const b = new Box3().setFromObject(cat);
      const size = b.getSize(new Vector3());
      const k = length / (Math.max(size.x, size.z) || 1);
      cat.scale.multiplyScalar(k);
      const lo = new Box3().setFromObject(cat);
      cat.position.y -= lo.min.y - (style?.catLift ?? 0); // feet on the ground (or the style's base)
      rig.add(cat);
    },
    /** The cat stands here, facing this way. */
    putCat(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hh, /** @type {number} */ yaw) { rig.position.set(x, style?.catY ? style.catY(x, z, hh) : hh + 0.2, z); rig.rotation.y = yaw; },
    follow(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hh) { cam.follow(x, z, hh); },
    /** Move the camera toward where it wants to be; true while it still moves. */
    step(/** @type {number} */ dt) {
      for (let i = opening.length - 1; i >= 0; i--) {
        const g = opening[i];
        g.t += dt;
        const swing = reduced ? 0 : smooth(Math.min(1, g.t / GATE_OPEN_S));
        g.right.rotation.y = swing * 1.5; g.left.rotation.y = -swing * 1.5;
        const fadeAt = reduced ? -GATE_FADE_S : GATE_OPEN_S; // (reduced motion: already faded out)
        if (g.mat) g.mat.opacity = Math.max(0, 1 - (g.t - fadeAt) / GATE_FADE_S);
        if (g.t >= fadeAt + GATE_FADE_S) { scene.remove(g.group); g.mat?.dispose(); opening.splice(i, 1); }
      }
      const styled = !!style?.step?.(dt); // every frame: the hop and the dice must not wait for the camera to settle
      const moved = cam.step(dt) || opening.length > 0 || styled;
      aim();
      return moved;
    },
    render(time = 0) {
      if (cueAt && cue.visible) {
        cue.position.set(cueAt.x, cueAt.h + 9 + (reduced ? 0 : Math.sin(time * 2.4) * 0.5), cueAt.z);
        if (!reduced) cue.rotation.y = time * 1.5;
      }
      renderer.render(scene, camera);
    },
    /** Where a point of the map lands on the screen, in px from the top left of the canvas, or null behind the camera. */
    project(/** @type {number} */ x, /** @type {number} */ z, hh = 0) {
      tmp.set(x, hh, z).project(camera);
      if (tmp.z > 1 || tmp.z < -1) return null;
      return { x: (tmp.x * 0.5 + 0.5) * w, y: (1 - (tmp.y * 0.5 + 0.5)) * h };
    },
    /** A push on the screen (right, down) as a direction on the map (a style may turn the picture: boardturn.js). */
    steer: (/** @type {number} */ dx, /** @type {number} */ dz) => [dx, dz],
    /** The ground point under a pixel (px from the canvas's top left). */
    pick(/** @type {number} */ px, /** @type {number} */ py) {
      // the ray through the pixel, down from MAX_H to the first point under the land (or the water), then narrowed down
      far.set((px / w) * 2 - 1, -(py / h) * 2 + 1, 0.5).unproject(camera);
      const o = camera.position;
      const dx = far.x - o.x, dy = far.y - o.y, dz = far.z - o.z;
      if (dy >= -1e-6) return null;
      const surf = (/** @type {number} */ t) => { const x = o.x + dx * t, z = o.z + dz * t; return o.y + dy * t - Math.max(style?.ground ? style.ground(x, z) : groundH(x, z), SEA_Y); };
      let t0 = Math.max(0, (MAX_H - o.y) / dy), t1 = (SEA_Y - o.y) / dy;
      const step = Math.max(0.4 / Math.hypot(dx, dy, dz), (t1 - t0) / 2000);
      for (let t = t0; t < t1; t += step) if (surf(t) <= 0) { t1 = t; break; } else t0 = t;
      for (let i = 0; i < 24; i++) { const m = (t0 + t1) / 2; if (surf(m) > 0) t0 = m; else t1 = m; }
      return { x: o.x + dx * t1, z: o.z + dz * t1 };
    },
    dispose() {
      for (const m of movers.values()) m.geometry.dispose();
      land.geometry.dispose(); land.material.dispose(); sea.geometry.dispose(); sea.material.dispose();
      glow.geometry.dispose(); glowMat.dispose();
      cue.geometry.dispose(); cue.material.dispose(); style?.dispose?.();
      for (const g of [gp.posts, gp.left, gp.right]) g.dispose();
      gateMat.dispose();
      for (const g of opening) g.mat?.dispose();
      if (cat) rig.remove(cat);
      renderer.dispose();
    },
  };
  /** @type {import('./sceneapi.js').WorldSceneApi} */
  const world = {
    style, glowMat, gateMat, cam,
    add: (o) => void scene.add(o),
    remove: (o) => void scene.remove(o),
    lights: { hemi, sun, get sky() { return /** @type {Color} */ (scene.background); }, seaMat: sea.material },
    parts: movers,
    partRest: (id) => movers.get(id)?.userData.at ?? null,
    setCue: (on) => { cueOn = !!on; cue.visible = cueOn && !!cueAt; },
    anchorOf: (stopId) => { const s = stops.find((x) => x.id === stopId); return s ? { x: s.x, z: s.z, h: s.h, r: PLAZA_R } : null; },
    coast: style ? null : seam.parts?.coast ?? COAST,
    playGate: (node) => openGate(makeGate(node)),
    refit: () => { fit(); aim(); },
  };
  return api;
}
