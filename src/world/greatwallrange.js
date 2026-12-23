// THE GREAT WALL: THE RANGE (a look pass). Before, the wall stopped at the two ends of the walk and every view past it was a flat painted ridge: the wall was never seen
// crossing the hills. Here the land goes on: (1) ONE GROUND of real hills all round the walk (a coarse grid, cells finer near the walk), a valley below the wall to the north,
// the relay ridge across it (its crest is the plan's own ridgeCrest(1, x), where the relay lights stand), a second valley, then high mountains with rock tops; pine hills to the south.
// (2) THE WALL GOES ON: from both ends of the walk it climbs away over ridge after ridge, east and west, up to the far crest and along it, with a tower at every turn, and a
// second line runs along the relay ridge with a tower under each relay light. (3) WOODS of dark pines in clumps on the slopes, (4) ROCK on the steep faces and the tops,
// (5) MIST lying in the two valleys. True to the place: the Ming wall runs along ridge crests through pine-forested limestone hills, its towers on every rise.
// Look only: no collider (all of it is beyond the play bounds), no light, no words, no random draw (hash01 of the place). The scene's fog is capped on these meshes so that a
// hill 250 m off is hazy but still there, and their depth is clamped inside the camera's 300 m far plane. Part of the lazy life stage, by way of greatwallfar.js.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';

/** The near ground's rectangle (greatwallparts.js terrainMesh): the range is every grid cell outside it. */
export const NEAR = Object.freeze({ x0: -60, x1: 60, z0: -44, z1: 48 });
/** The grid lines at each level: closer together near the walk. */
export const GRIDS = Object.freeze({
  high: Object.freeze({
    xs: Object.freeze([-290, -240, -195, -155, -122, -95, -70, -60, -40, -22, -8, 6, 24, 40, 56, 60, 72, 88, 105, 125, 155, 195, 240, 290]),
    zs: Object.freeze([-290, -255, -225, -200, -175, -150, -128, -105, -85, -62, -44, -20, 0, 24, 48, 75, 105, 140, 180, 225, 270]),
    piece: 7, woods: 11, rocks: 22,
  }),
  low: Object.freeze({
    xs: Object.freeze([-290, -195, -122, -70, -60, -22, 24, 60, 72, 125, 195, 290]),
    zs: Object.freeze([-290, -225, -175, -128, -105, -62, -44, 0, 48, 105, 180, 270]),
    piece: 11, woods: 17, rocks: 34,
  }),
});
/** The wall's lines beyond the walk: [x, z, ground height it lifts the hills to]. East and west leave the two ends of the walk's wall and meet on the far crest. */
export const ROUTES = Object.freeze({
  east: [[55, -4, 10.4], [78, -3, 17], [104, -9, 28], [126, -30, 38], [132, -60, 44], [128, -84, 44], [118, -108, 40], [112, -140, 50], [100, -175, 68], [84, -200, 80]],
  crest: [[84, -200, 80], [50, -205, 86], [15, -198, 82], [-20, -206, 90], [-55, -199, 84], [-90, -204, 82]],
  west: [[-90, -204, 82], [-112, -175, 66], [-128, -140, 48], [-122, -105, 36], [-112, -75, 28], [-95, -45, 18], [-75, -20, 8], [-55, -4, 0]],
});
/** The relay line: along the relay ridge just behind its lights (greatwalllifeplan.js FAR_GLOW stands at z -104.3, in front of it). */
export const RELAY = Object.freeze({ z: -107.2, x0: -122, x1: 118, towerZ: -106.8, towerD: 4.4 });
const WALL = Object.freeze({ up: 4, down: 3, w: 3.6 }), TOWER = Object.freeze({ w: 6, h: 11.5, sink: 3 });
const COL = Object.freeze({ forest: 0x4c7148, meadow: 0x7d9a5c, rock: 0x8a8576, pale: 0xa9a493, wall: 0xc4baa1, body: 0xcdc3ab, roof: 0x5b5d60, pine: 0x2f5135, stone: 0x8d887a, mist: 0xdce7e3 });
const MIST = Object.freeze([[-52, -68, -84, -9, 0.3], [-114, -128, -143, 11, 0.42]]);

const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => Math.min(b, Math.max(a, v));
/** Height between keys [z, y] (z falling). */
function keyed(/** @type {number[][]} */ keys, /** @type {number} */ z) {
  for (let i = 0; i < keys.length - 1; i++) {
    const [za, ya] = keys[i], [zb, yb] = keys[i + 1];
    if ((z <= za && z >= zb) || (z >= za && z <= zb)) return ya + ((z - za) / (zb - za)) * (yb - ya);
  }
  return keys[keys.length - 1][1];
}
/** How far (m) a point lies outside the near rectangle. */
const outside = (/** @type {number} */ x, /** @type {number} */ z) => Math.max(Math.max(0, Math.abs(x) - NEAR.x1), z < NEAR.z0 ? NEAR.z0 - z : z > NEAR.z1 ? z - NEAR.z1 : 0);
const inNear = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(x) <= NEAR.x1 && z >= NEAR.z0 && z <= NEAR.z1;

/** The lie of the land before the wall lifts it: the shoulder's own slope at the near edge, then valleys and ridges outward. */
function landY(/** @type {number} */ x, /** @type {number} */ z) {
  const ax = Math.abs(x), cx = clamp(x, NEAR.x0, NEAR.x1), band = 0.22 * Math.max(0, ax - NEAR.x1);
  if (z >= NEAR.z0 && z <= NEAR.z1) return P.terrainY(cx, z) - 1.2 + band;
  if (z > NEAR.z1) return P.terrainY(cx, NEAR.z1) - 1.2 + keyed([[48, 0], [75, 8], [105, 18], [140, 30], [180, 42], [225, 50], [270, 46]], z) + band * 0.6;
  const side = 0.2 * Math.max(0, ax - 95), peak = 22 * (0.5 + 0.5 * Math.sin(x * 0.017 + 0.8)) + 8 * hash01(Math.round(x / 40), 0, 7);
  return keyed([[-44, P.terrainY(cx, NEAR.z0) - 1.2 + band], [-66, -16 + side], [-86, 6 + side], [-105, P.ridgeCrest(1, x) + side], [-128, 2 + side], [-150, 30 + side],
    [-175, 58 + side], [-200, 80 + side], [-225, 92 + side], [-255, 112 + side + peak], [-290, 96 + side]], z);
}

/** Where a point lies against a route: the nearest distance and the route's height there. */
function nearRoute(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity, y = 0;
  for (const line of [ROUTES.east, ROUTES.crest, ROUTES.west]) for (let i = 0; i < line.length - 1; i++) {
    const [ax, az, ay] = line[i], [bx, bz, by] = line[i + 1], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (d < best) { best = d; y = ay + t * (by - ay); }
  }
  return { d: best, y };
}

/** A grid corner's height: the land, a little roughness away from the walk (none on the near edge, none on the relay crest), lifted under the wall's lines. */
export function vertexY(/** @type {number} */ x, /** @type {number} */ z) {
  const far = outside(x, z);
  let y = landY(x, z);
  if (far <= 0) return y;
  const crest = z === -105 && Math.abs(x) <= 95;
  const n = 9 * Math.sin(0.031 * x + 0.017 * z + 1) + 6 * Math.sin(0.067 * x - 0.041 * z + 2) + 5 * (hash01(x, z, 61) - 0.5);
  const face = z < NEAR.z0 && z > -105 ? 0.35 : 1; // the face the walk looks at stays even enough to hold its woods
  if (!crest) y += n * face * clamp(far / 40, 0, 1) * (0.7 + far / 250);
  const r = nearRoute(x, z);
  return Math.max(y, r.y - 0.5 * r.d);
}

/** The cell a coordinate falls in along one axis. */
function cell(/** @type {readonly number[]} */ lines, /** @type {number} */ v) {
  let i = 0;
  while (i < lines.length - 2 && v > lines[i + 1]) i++;
  return i;
}

/** The range's own ground height at (x, z), exactly as its triangles lie (the diagonal runs from a cell's low corner to its high one). */
export function gridY(/** @type {'high' | 'low'} */ level, /** @type {number} */ x, /** @type {number} */ z) {
  const { xs, zs } = GRIDS[level], i = cell(xs, x), j = cell(zs, z);
  const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1];
  const u = clamp((x - x0) / (x1 - x0), 0, 1), v = clamp((z - z0) / (z1 - z0), 0, 1);
  const y00 = vertexY(x0, z0), y10 = vertexY(x1, z0), y11 = vertexY(x1, z1), y01 = vertexY(x0, z1);
  return u >= v ? y00 + u * (y10 - y00) + v * (y11 - y10) : y00 + v * (y01 - y00) + u * (y11 - y01);
}
/** The ground under a far piece: the walk's own ground inside the near rectangle, the range's outside it. */
const groundAt = (/** @type {'high' | 'low'} */ level, /** @type {number} */ x, /** @type {number} */ z) => (inNear(x, z) ? P.terrainY(x, z) : gridY(level, x, z));

/** Cuts a polyline into pieces no longer than `piece`, each end on the ground: [[x, y, z], ...]. */
function walkLine(/** @type {'high' | 'low'} */ level, /** @type {readonly number[][]} */ line, /** @type {number} */ piece) {
  const pts = [[line[0][0], groundAt(level, line[0][0], line[0][1]), line[0][1]]];
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / piece));
    for (let k = 1; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; pts.push([x, groundAt(level, x, z), z]); }
  }
  return pts;
}

/** The plan of the range at a level ('high', 'low'; 'lite' lays none): plain numbers only. */
export function rangePlan(/** @type {string} */ level) {
  if (level !== 'high' && level !== 'low') return null;
  const lv = /** @type {'high' | 'low'} */ (level), G = GRIDS[lv];
  const lines = [...Object.values(ROUTES), [[RELAY.x0, RELAY.z], [RELAY.x1, RELAY.z]]].map((l) => walkLine(lv, l, G.piece));
  const towers = /** @type {number[][]} */ ([]); // [x, y, z, yaw, relay]
  for (const line of Object.values(ROUTES)) line.forEach(([x, z], i) => {
    if (i === 0 || (line === ROUTES.west && i === line.length - 1) || (line !== ROUTES.east && i === 0)) return;
    const [px, pz] = line[i - 1];
    towers.push([x, groundAt(lv, x, z), z, Math.atan2(-(z - pz), x - px), 0]);
  });
  for (const x of P.FAR_TOWERS) towers.push([x, P.ridgeCrest(1, x), RELAY.towerZ, 0, 1]);
  const slope = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(gridY(lv, x + 3, z) - gridY(lv, x - 3, z), gridY(lv, x, z + 3) - gridY(lv, x, z - 3)) / 6;
  const awayFromWall = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => nearRoute(x, z).d > d && Math.abs(z - RELAY.z) > d;
  const woods = /** @type {number[][]} */ ([]), rocks = /** @type {number[][]} */ ([]); // [x, y, z, height, width, shade] and [x, y, z, size, yaw]
  for (let gx = -285; gx <= 285; gx += G.woods) for (let gz = -285; gz <= 265; gz += G.woods) {
    const x = gx + (hash01(gx, gz, 71) - 0.5) * G.woods * 0.9, z = gz + (hash01(gx, gz, 72) - 0.5) * G.woods * 0.9;
    if (outside(x, z) < 9 || !awayFromWall(x, z, 6)) continue;
    const clump = 0.5 + 0.3 * Math.sin(x * 0.043 + z * 0.029) + 0.2 * Math.sin(x * 0.011 - z * 0.057 + 1.3);
    if (clump + 0.35 * hash01(gx, gz, 73) < (z < NEAR.z0 && z > -103 ? 0.45 : 0.72)) continue; // the face in view of the walk is wooded thickly
    const y = gridY(lv, x, z), s = slope(x, z);
    if (y > 84 || s > 1.15 || (z < NEAR.z0 && y < -36)) continue;
    const h = 9 + 6 * hash01(gx, gz, 74);
    woods.push([x, y - 1 - 2.5 * s, z, h, h * (0.62 + 0.12 * hash01(gx, gz, 75)), 0.8 + 0.35 * hash01(gx, gz, 76)]);
  }
  for (let gx = -280; gx <= 280; gx += G.rocks) for (let gz = -280; gz <= 260; gz += G.rocks) {
    const x = gx + (hash01(gx, gz, 81) - 0.5) * G.rocks * 0.8, z = gz + (hash01(gx, gz, 82) - 0.5) * G.rocks * 0.8;
    if (outside(x, z) < 12 || !awayFromWall(x, z, 5)) continue;
    const y = gridY(lv, x, z), s = slope(x, z);
    if (!(s > 0.45 || y > 80) || s > 1.1 || hash01(gx, gz, 83) < 0.35) continue;
    const size = 2.2 + 2.6 * hash01(gx, gz, 84);
    rocks.push([x, y - size * (0.25 + 0.4 * s), z, size, hash01(gx, gz, 85) * 6.28]); // sunk into the slope, so no rock stands proud of a face like a boulder in the air
  }
  return { level: lv, xs: G.xs, zs: G.zs, lines, towers, woods, rocks };
}
/** @typedef {NonNullable<ReturnType<typeof rangePlan>>} RangePlan */

/** The range's ground as one geometry: every grid cell outside the near rectangle, two triangles each, coloured by height and steepness (meadow in the valleys, forest, rock, pale tops). */
export function rangeGeometry(/** @type {RangePlan} */ plan) {
  const { xs, zs } = plan, pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]), at = new Map();
  const vert = (/** @type {number} */ i, /** @type {number} */ j) => {
    const key = i * 1000 + j;
    if (!at.has(key)) { at.set(key, pos.length / 3); pos.push(xs[i], vertexY(xs[i], zs[j]), zs[j]); }
    return /** @type {number} */ (at.get(key));
  };
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    if (xs[i] >= NEAR.x0 && xs[i + 1] <= NEAR.x1 && zs[j] >= NEAR.z0 && zs[j + 1] <= NEAR.z1) continue;
    const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1);
    idx.push(a, c, b, a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal, col = /** @type {number[]} */ ([]), c = new THREE.Color(), t = new THREE.Color();
  for (let v = 0; v < pos.length / 3; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], up = n.getY(v);
    c.set(COL.forest);
    c.lerp(t.set(COL.meadow), clamp((-12 - y) / 8, 0, 1) * (z < 0 ? 1 : 0) + clamp((up - 0.97) / 0.03, 0, 1) * 0.5);
    c.lerp(t.set(COL.rock), clamp((0.7 - up) / 0.15, 0, 1)); // only true crags go grey: a wooded slope stays green through the fog
    c.lerp(t.set(COL.pale), clamp((y - 82) / 16, 0, 1));
    c.multiplyScalar(0.92 + 0.14 * hash01(x, z, 62));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** The mist lying in the two north valleys: soft sheets, clear at their edges. */
export function mistGeometry() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]), c = new THREE.Color(COL.mist), N = 17;
  for (const [za, zm, zb, y, a] of MIST) {
    const base = pos.length / 3;
    for (let i = 0; i < N; i++) {
      const x = -290 + (580 * i) / (N - 1), fade = a * (0.75 + 0.25 * Math.sin(i * 1.7)) * (1 - clamp((Math.abs(x) - 200) / 90, 0, 1) * 0.6);
      for (const [z, k] of [[za, 0], [zm, 1], [zb, 0]]) { pos.push(x, y + 2 * Math.sin(i * 0.9 + z), z); col.push(c.r, c.g, c.b, fade * k); }
    }
    for (let i = 0; i < N - 1; i++) for (let r = 0; r < 2; r++) {
      const p = base + i * 3 + r, q = p + 3;
      idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

/** Fog held short of white on the far meshes (a hill 250 m off stays a hill), and their depth kept inside the camera's far plane. */
function farMaterial(/** @type {THREE.Material} */ mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tgl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>',
      '#ifdef USE_FOG\n\tfloat fogFactor = min(smoothstep(fogNear, fogFar, vFogDepth), 0.3 + 0.42 * smoothstep(fogFar, 330.0, vFogDepth));\n\tgl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\n#endif');
  };
  mat.customProgramCacheKey = () => 'greatwall-far-range';
  return mat;
}

/** Paints a geometry one colour (non-indexed, so pieces merge). */
function painted(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  const c = new THREE.Color(hex), col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) { col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return g;
}
/** Joins painted pieces into one geometry. */
function join(/** @type {THREE.BufferGeometry[]} */ parts) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const arr = /** @type {number[]} */ ([]);
    for (const p of parts) arr.push(...Array.from(/** @type {THREE.BufferAttribute} */ (p.getAttribute(name)).array));
    out.setAttribute(name, new THREE.Float32BufferAttribute(arr, 3));
  }
  for (const p of parts) p.dispose();
  return out;
}

/** The pieces' shapes: a wall block (unit box), a tower (body and a flared flat-topped roof), a pine (two open cones), a rock. */
function shapes() {
  const roof = new THREE.CylinderGeometry(2.6, 4.5, 1.9, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.72).translate(0, TOWER.h + 0.95, 0);
  const body = new THREE.BoxGeometry(TOWER.w, TOWER.h, RELAY.towerD).translate(0, TOWER.h / 2, 0);
  return {
    wall: painted(new THREE.BoxGeometry(1, 1, 1), COL.wall),
    tower: join([painted(body, COL.body), painted(roof, COL.roof)]),
    pine: join([painted(new THREE.ConeGeometry(0.44, 0.66, 6, 1, true).translate(0, 0.37, 0), COL.pine), painted(new THREE.ConeGeometry(0.3, 0.5, 6, 1, true).translate(0, 0.78, 0), COL.pine)]),
    rock: painted(new THREE.IcosahedronGeometry(1, 0), COL.stone),
  };
}

/** Lays the range: the ground, the wall, its towers, the woods, the rocks and the mist. Returns the meshes and `dispose`. */
export function addRange(/** @type {THREE.Object3D} */ scene, /** @type {RangePlan} */ plan) {
  const S = shapes(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  const lit = () => farMaterial(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const ground = new THREE.Mesh(rangeGeometry(plan), lit());
  const segs = plan.lines.flatMap((pts) => pts.slice(1).map((b, i) => [pts[i], b]));
  const inst = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ n) => new THREE.InstancedMesh(geo, lit(), n);
  const wall = inst(S.wall, segs.length), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  segs.forEach(([a, b], i) => {
    X.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = X.length();
    X.normalize(); Z.crossVectors(X, up).normalize(); Y.crossVectors(Z, X);
    m4.makeBasis(X, Y, Z).scale(sc.set(len + 0.6, WALL.up + WALL.down, WALL.w));
    m4.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (WALL.up - WALL.down) / 2, (a[2] + b[2]) / 2);
    wall.setMatrixAt(i, m4);
    wall.setColorAt(i, c.setScalar(0.9 + 0.14 * hash01(a[0], a[2], 63)));
  });
  const towers = inst(S.tower, plan.towers.length);
  plan.towers.forEach(([x, y, z, yaw], i) => {
    towers.setMatrixAt(i, m4.compose(v.set(x, y - TOWER.sink, z), q.setFromAxisAngle(up, yaw), sc.set(1, 1, 1)));
    towers.setColorAt(i, c.setScalar(0.94 + 0.1 * hash01(x, z, 64)));
  });
  const woods = inst(S.pine, plan.woods.length);
  plan.woods.forEach(([x, y, z, h, w, shade], i) => {
    woods.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, hash01(x, z, 65) * 6.28), sc.set(w, h, w)));
    woods.setColorAt(i, c.setRGB(shade * (0.9 + 0.2 * hash01(x, z, 66)), shade, shade * 0.95));
  });
  const rocks = inst(S.rock, plan.rocks.length);
  plan.rocks.forEach(([x, y, z, s, yaw], i) => {
    rocks.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, yaw), sc.set(s * 1.4, s * 0.6, s)));
    rocks.setColorAt(i, c.setScalar(0.62 + 0.16 * hash01(x, z, 86))); // weathered grey, darker than the lit pale tops
  });
  const mm = farMaterial(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  const mist = new THREE.Mesh(mistGeometry(), mm);
  const meshes = [ground, wall, towers, woods, rocks, mist];
  ['farview', 'farwall', 'fartowers', 'farwoods', 'farrocks', 'farmist'].forEach((name, i) => (meshes[i].name = `greatwall:${name}`));
  for (const m of meshes) {
    m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    scene.add(m);
  }
  let done = false;
  return {
    meshes,
    dispose() {
      if (done) return;
      done = true;
      for (const m of meshes) { scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
    },
  };
}
