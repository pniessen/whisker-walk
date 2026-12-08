// The walkable world map's picture: a low-poly continent with water around it, a plaza and a marker for each place, the roads
// between them and a gate on the road to a place she cannot enter yet. One merged mesh for all of it (a few draw calls), and the
// cat on top. Each place has its landmark (landmarks.js).
// (three.js is start-up's: a class used here that start-up does not use would be pulled into start-up, so the few helpers
// the game does not already carry -- a triangulator, a ray, an octahedron -- are written here, small, rather than imported.)
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, BufferGeometry, Float32BufferAttribute,
  Mesh, MeshLambertMaterial, Vector3, Group, Box3, DoubleSide,
} from 'three';
import { PLAZA_R } from './graph.js';
import { burrowMarks } from './tunnels.js';
import { boardBounds, drawBoard, drawLandEdge, drawSpaces, drawPlace, drawTrees, drawPawnBase, drawDie, SPACE_TOP, BOARD_TOP } from './board.js';

// The land's outline, in map units (src/worldmap.js's board): the west, the north, the east with its bay, the south shore.
const COAST_MAP = [[120, 20], [1840, 20], [1850, 380], [1740, 445], [1600, 455], [1590, 860], [1500, 935], [1300, 938], [700, 938], [120, 900]];
const S = 0.1;
const GRASS = [0.3, 0.72, 0.16]; // (board-game spike: bright toy colours)
const SAND = [0.98, 0.82, 0.42];
const SUN_AT = [-30, 60, 20];
const SKY = 0x5a3416; // what shows past the table
const rgb = (hex) => { const c = new Color(hex); return [c.r, c.g, c.b]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shade = (c, k) => c.map((v) => Math.min(1, v * k));

/** Ear clipping: the triangles ([i, j, k] into poly, a simple polygon of [x, z], either winding). */
export function triangulate(poly) {
  const area = poly.reduce((a, p, i) => { const q = poly[(i + 1) % poly.length]; return a + (p[0] * q[1] - q[0] * p[1]); }, 0);
  const idx = poly.map((_, i) => i);
  if (area < 0) idx.reverse();
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  const out = [];
  let guard = poly.length * poly.length;
  while (idx.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < idx.length; i++) {
      const [a, b, c] = [idx[(i + idx.length - 1) % idx.length], idx[i], idx[(i + 1) % idx.length]];
      if (cross(poly[a], poly[b], poly[c]) <= 0) continue; // a reflex corner is no ear
      if (idx.some((k) => k !== a && k !== b && k !== c && inside(poly[k], poly[a], poly[b], poly[c]))) continue;
      out.push([a, b, c]);
      idx.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

/** A heap of coloured triangles (flat-shaded), poured into one BufferGeometry. */
export class Soup {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, col) { for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.c.push(col[0], col[1], col[2]); } }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  disc(x, y, z, r, col, segs = 24) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      this.tri([x, y, z], [x + Math.sin(a1) * r, y, z + Math.cos(a1) * r], [x + Math.sin(a0) * r, y, z + Math.cos(a0) * r], col);
    }
  }
  ring(x, y, z, r0, r1, col, segs = 28) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const P = (r, a) => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
      this.quad(P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1), col);
    }
  }
  // a short drum: top face and side
  drum(x, y0, y1, z, r, top, side, segs = 20) {
    this.disc(x, y1, z, r, top, segs);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const A = [x + Math.sin(a0) * r, 0, z + Math.cos(a0) * r], B = [x + Math.sin(a1) * r, 0, z + Math.cos(a1) * r];
      this.quad([A[0], y0, A[2]], [B[0], y0, B[2]], [B[0], y1, B[2]], [A[0], y1, A[2]], side);
    }
  }
  cone(x, y, z, r, h, col, segs = 10) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      this.tri([x + Math.sin(a0) * r, y, z + Math.cos(a0) * r], [x + Math.sin(a1) * r, y, z + Math.cos(a1) * r], [x, y + h, z], col);
    }
  }
  box(x, y, z, sx, sy, sz, col, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const V = (i, j, k) => { const lx = (i - 0.5) * sx, lz = (k - 0.5) * sz; return [x + lx * c + lz * s, y + j * sy, z - lx * s + lz * c]; };
    const f = (a, b, c2, d, k) => this.quad(a, b, c2, d, shade(col, k));
    f(V(0, 1, 0), V(1, 1, 0), V(1, 1, 1), V(0, 1, 1), 1.08); // top
    f(V(0, 0, 1), V(1, 0, 1), V(1, 1, 1), V(0, 1, 1), 1); // +z
    f(V(1, 0, 0), V(0, 0, 0), V(0, 1, 0), V(1, 1, 0), 0.92); // -z
    f(V(1, 0, 1), V(1, 0, 0), V(1, 1, 0), V(1, 1, 1), 0.84); // +x
    f(V(0, 0, 0), V(0, 0, 1), V(0, 1, 1), V(0, 1, 0), 0.8); // -x
  }
  /** A flat band along a polyline, width w, at the heights the polyline carries (plus lift). */
  band(pts, w, lift, col) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az, ah = 0] = pts[i - 1], [bx, bz, bh = 0] = pts[i];
      const dx = bx - ax, dz = bz - az, n = Math.hypot(dx, dz) || 1;
      const px = (-dz / n) * (w / 2), pz = (dx / n) * (w / 2);
      this.quad([ax - px, ah + lift, az - pz], [ax + px, ah + lift, az + pz], [bx + px, bh + lift, bz + pz], [bx - px, bh + lift, bz - pz], col);
    }
    for (const [x, z, h = 0] of pts) this.disc(x, h + lift, z, w / 2, col, 8);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals();
    return g;
  }
}

const LOCK_RAIL = rgb(0xd9534f), LOCK_POST = rgb(0x7a4a2a), LOCK_GOLD = rgb(0xf2c230);

/** The terrain, the plazas, the roads, the markers for this model (the gates are their own, below), as one geometry. */
export function buildTerrain(model) {
  const soup = new Soup();
  const outline = COAST_MAP.map(([x, y]) => [x * S, y * S]);
  const tris = triangulate(outline);
  const flat = (poly, y, col, grow = 1) => {
    const cx = 92, cz = 47;
    const P = (v) => [cx + (v[0] - cx) * grow, y, cz + (v[1] - cz) * grow];
    for (const t of tris) soup.tri(P(poly[t[0]]), P(poly[t[2]]), P(poly[t[1]]), col); // (facing up)
  };
  const board = boardBounds(outline, model.stops);
  drawBoard(soup, board, outline);
  flat(outline, -0.45, SAND, 1.035);
  drawLandEdge(soup, outline, shade(SAND, 0.8));
  flat(outline, 0, GRASS);
  for (const s of model.stops) if (s.afar && s.id === 'reef') soup.disc(s.x, -0.5, s.z, 9.5, rgb(0x3fd0d8), 28);
  drawDie(soup, board.x1 - 14, board.z0 - 13, 7, 0.5, [5, 3, 2]);
  drawDie(soup, board.x1 - 2, board.z0 - 10, 7, -0.35, [2, 6, 1]);
  drawTrees(soup, outline, model);
  drawSpaces(soup, model);
  model.stops.forEach((s) => {
    if (s.id === 'moon') soup.cone(s.x, s.h - 6, s.z, PLAZA_R + 1, 6, shade(rgb(0xb7bad0), 0.9), 12);
    drawPlace(soup, s, model.links, rgb);
  });
  // the found secret tunnels (?tunnels=1): a burrow mark at each end and a dotted line along the way under the ground
  if (model.tunnels?.length) {
    const { holes, dots } = burrowMarks(model.stops, model.tunnels);
    // (a disc seen from above whichever way its corners were wound: both faces)
    const spot = (x, y, z, r, col, segs) => { soup.disc(x, y, z, r, col, segs); for (let i = 0; i < segs; i++) { const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2; soup.tri([x, y, z], [x + Math.sin(a0) * r, y, z + Math.cos(a0) * r], [x + Math.sin(a1) * r, y, z + Math.cos(a1) * r], col); } };
    for (const b of holes) { spot(b.x, b.h + 0.3, b.z, 2.1, rgb(0x6b4f33), 14); spot(b.x, b.h + 0.34, b.z, 1.4, rgb(0x17110d), 14); }
    for (const d of dots) spot(d.x, d.h + 0.3, d.z, 0.6, rgb(0x5a3f26), 6);
  }
  const g = soup.geometry();
  g.userData.board = board;
  return g;
}


/** A gate across the road, in its own frame (x across the road, z along it): the posts, and two leaves hinged at them. */
function gateParts() {
  const posts = new Soup();
  for (const k of [-1, 1]) posts.box(2.3 * k, 0, 0, 0.6, 2.6, 0.6, LOCK_POST);
  const leaf = (k) => { // hinged at x = 2.3 * k, reaching to the middle
    const l = new Soup();
    l.box(-1.15 * k, 0.5, 0, 2.3, 0.4, 0.4, LOCK_RAIL);
    l.box(-1.15 * k, 1.5, 0, 2.3, 0.4, 0.4, LOCK_RAIL);
    if (k > 0) l.box(-2.1, 0.7, 0, 0.9, 0.9, 0.7, LOCK_GOLD);
    return l.geometry();
  };
  return { posts: posts.geometry(), right: leaf(1), left: leaf(-1) };
}
const GATE_OPEN_S = 0.9; // the leaves swing, then the whole gate fades
const GATE_FADE_S = 0.4; // (reduced motion: the fade alone)
const smooth = (t) => t * t * (3 - 2 * t);

/** The camera's way of looking: a point it looks at and how far back it stands. */
const DIR = new Vector3(0, 0.78, 0.62).normalize();

export function createWorldScene({ reduced = false, createRenderer = () => new WebGLRenderer({ antialias: true }) } = {}) {
  const renderer = createRenderer();
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  const scene = new Scene();
  scene.background = new Color(SKY);
  scene.add(new HemisphereLight(0xffffff, 0x8a7a60, 1.25));
  const sun = new DirectionalLight(0xfff4e0, 1.9);
  sun.position.fromArray(SUN_AT);
  scene.add(sun);
  const land = new Mesh(new BufferGeometry(), new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  scene.add(land);
  const gp = gateParts();
  const gateMat = new MeshLambertMaterial({ vertexColors: true });
  /** @type {Map<string, { group: Group, left: Group, right: Group, mat: MeshLambertMaterial | null, t: number }>} */
  const gates = new Map(); // a gate for each place that is shut; one that opens plays a short animation, then goes
  /** @type {{ group: Group, left: Group, right: Group, mat: MeshLambertMaterial | null, t: number }[]} */
  const opening = [];
  const makeGate = (n) => {
    const group = new Group(), left = new Group(), right = new Group();
    const px = -(n.dz ?? 1), pz = n.dx ?? 0;
    group.position.set(n.x, n.h, n.z);
    group.rotation.y = Math.atan2(-pz, px);
    left.position.x = -2.3; right.position.x = 2.3;
    left.add(new Mesh(gp.left, gateMat)); right.add(new Mesh(gp.right, gateMat));
    group.add(new Mesh(gp.posts, gateMat), left, right);
    scene.add(group);
    return { group, left, right, mat: null, t: 0 };
  };
  const rig = new Group(); // the cat, standing where the map says, on her game piece's base
  scene.add(rig);
  const pawn = new Soup();
  const pawnTop = drawPawnBase(pawn);
  const pawnMesh = new Mesh(pawn.geometry(), new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  rig.add(pawnMesh);
  const gem = new Soup(); // the "where next" gem: an octahedron
  for (const sy of [1, -1]) for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b = a + Math.PI / 2; gem.tri([Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9], [Math.sin(b) * 0.9, 0, Math.cos(b) * 0.9], [0, sy * 0.9, 0], [0.95, 0.76, 0.19]); }
  const cue = new Mesh(gem.geometry(), new MeshLambertMaterial({ vertexColors: true }));
  cue.visible = false;
  scene.add(cue);

  const camera = new PerspectiveCamera(38, 1, 1, 900);
  let board = { x0: 0, x1: 196, z0: -8, z1: 104 };
  const look = new Vector3(92, 0, 47); // where the camera is looking now
  const want = new Vector3(92, 0, 47);
  let dist = 60, wantDist = 60, overview = false;
  let w = 1, h = 1, cat = /** @type {import('three').Object3D | null} */ (null), cueAt = /** @type {{ x: number, z: number, h: number } | null} */ (null);
  const tmp = new Vector3();
  const far = new Vector3();

  function aim() {
    camera.position.copy(look).addScaledVector(DIR, dist);
    camera.lookAt(look);
    camera.updateMatrixWorld(true);
  }
  function overviewDist() {
    const t = Math.tan((camera.fov * Math.PI) / 360);
    return Math.max((board.x1 - board.x0 + 6) / (2 * t * camera.aspect), ((board.z1 - board.z0) * 0.86 + 6) / (2 * t)) * 1.0;
  }
  function fit() {
    wantDist = overview ? overviewDist() : 54;
    if (!overview) return;
    // the whole board in view: nudge the look point and the distance until its corners fit, centred
    const L = new Vector3((board.x0 + board.x1) / 2, 0, (board.z0 + board.z1) / 2);
    let d = wantDist;
    const corners = [[board.x0, BOARD_TOP, board.z0], [board.x1, BOARD_TOP, board.z0], [board.x0, -3.4, board.z1], [board.x1, -3.4, board.z1]];
    for (let it = 0; it < 30; it++) {
      camera.position.copy(L).addScaledVector(DIR, d); camera.lookAt(L); camera.updateMatrixWorld(true);
      let x = 0, y0 = Infinity, y1 = -Infinity;
      for (const c of corners) { tmp.set(c[0], c[1], c[2]).project(camera); x = Math.max(x, Math.abs(tmp.x)); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y); }
      L.z -= ((y0 + y1) / 2) * (board.z1 - board.z0) * 0.4;
      d *= Math.max(x, (y1 - y0) / 2) / 0.97;
    }
    want.copy(L); wantDist = d;
    aim();
  }

  const api = {
    canvas, camera,
    get overview() { return overview; },
    get catObject() { return cat; },
    /** How many gates are playing their opening now. */
    get opening() { return opening.length; },
    setOverview(on) { overview = !!on; fit(); if (reduced) { dist = wantDist; look.copy(want); aim(); } },
    resize(nw, nh) {
      w = Math.max(1, Math.floor(nw)); h = Math.max(1, Math.floor(nh));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      fit();
      aim();
    },
    setModel(model) {
      land.geometry.dispose();
      land.geometry = buildTerrain(model);
      board = land.geometry.userData.board ?? board;
      fit();
      const now = new Set([...model.graph.nodes.values()].filter((n) => n.gate).map((n) => n.id));
      for (const [id, g] of gates) {
        if (now.has(id)) continue;
        gates.delete(id);
        g.mat = gateMat.clone(); g.mat.transparent = true; // its own, to fade
        g.group.traverse((o) => { if (o.isMesh) o.material = g.mat; });
        opening.push(g);
      }
      for (const id of now) if (!gates.has(id)) gates.set(id, makeGate(/** @type {NonNullable<ReturnType<typeof model.graph.nodes.get>>} */ (model.graph.nodes.get(id))));
      const nx = model.stops.find((s) => s.next);
      cueAt = nx ? { x: nx.x, z: nx.z, h: nx.h } : null;
      cue.visible = !!cueAt;
    },
    setCat(obj, length = 5.6) {
      if (cat) rig.remove(cat);
      cat = obj;
      if (!cat) return;
      const b = new Box3().setFromObject(cat);
      const size = b.getSize(new Vector3());
      const k = length / (Math.max(size.x, size.z) || 1);
      cat.scale.multiplyScalar(k);
      const lo = new Box3().setFromObject(cat);
      cat.position.y -= lo.min.y - pawnTop; // feet on her base
      rig.add(cat);
    },
    /** The cat stands here, facing this way. */
    putCat(x, z, hh, yaw) { rig.position.set(x, hh + SPACE_TOP, z); rig.rotation.y = yaw; },
    follow(x, z, hh) { if (!overview) want.set(x, hh * 0.5, z + 6); }, // a little below her, so the card does not cover her
    /** Move the camera toward where it wants to be; true while it still moves. */
    step(dt) {
      for (let i = opening.length - 1; i >= 0; i--) {
        const g = opening[i];
        g.t += dt;
        const swing = reduced ? 0 : smooth(Math.min(1, g.t / GATE_OPEN_S));
        g.right.rotation.y = swing * 1.5; g.left.rotation.y = -swing * 1.5;
        const fadeAt = reduced ? 0 : GATE_OPEN_S;
        if (g.mat) g.mat.opacity = Math.max(0, 1 - (g.t - fadeAt) / GATE_FADE_S);
        if (g.t >= fadeAt + GATE_FADE_S) { scene.remove(g.group); g.mat?.dispose(); opening.splice(i, 1); }
      }
      const k = reduced ? 1 : 1 - Math.exp(-dt * 5);
      const moved = look.distanceToSquared(want) > 1e-4 || Math.abs(dist - wantDist) > 0.01 || opening.length > 0;
      look.lerp(want, k);
      dist += (wantDist - dist) * k;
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
    project(x, z, hh = 0) {
      tmp.set(x, hh, z).project(camera);
      if (tmp.z > 1 || tmp.z < -1) return null;
      return { x: (tmp.x * 0.5 + 0.5) * w, y: (1 - (tmp.y * 0.5 + 0.5)) * h };
    },
    /** The ground point under a pixel (px from the canvas's top left). */
    pick(px, py) {
      // the ray through the pixel, down to the ground (y = 0)
      far.set((px / w) * 2 - 1, -(py / h) * 2 + 1, 0.5).unproject(camera);
      const o = camera.position;
      const dy = far.y - o.y;
      if (dy >= -1e-6) return null;
      const t = -o.y / dy;
      return { x: o.x + (far.x - o.x) * t, z: o.z + (far.z - o.z) * t };
    },
    dispose() {
      land.geometry.dispose(); land.material.dispose(); pawnMesh.geometry.dispose(); pawnMesh.material.dispose();
      cue.geometry.dispose(); cue.material.dispose();
      for (const g of [gp.posts, gp.left, gp.right]) g.dispose();
      gateMat.dispose();
      for (const g of opening) g.mat?.dispose();
      if (cat) rig.remove(cat);
      renderer.dispose();
    },
  };
  return api;
}
