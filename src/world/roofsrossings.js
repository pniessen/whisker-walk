import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { prep, bake, box, post, beam, rod, turnedBox, triangles, quadTris, extrudeX, makeKit, own, merged, finish, TILE, sub, cross, washPhase } from './roofskit.js';
import { downwindSide } from './roofsair.js';
import { markMesh, MARK_GLOW } from './roofsparts.js';
import { ROOFS_TRAVERSAL, roofsArea } from './roofsplan.js';

// washing lines: `washKind` picks a shape from WASH_KINDS, laid on the line
// horizontally, its top 0.014 m below the line (the line's rod's top). The item
// is built facing +z, translated its top to the origin; `washItem` rotates it
// into a hanging slump (a little turned in its plane, its top 0.014 m up), then
// rotates it slightly (the peg slipped) and swung out in the wind. The shape
// is symmetric: flipped left and right for variety, as 0.012 m tall and 0.6 m
// wide, drying things hung at their middle, their base 1.95 m up and 0.3 m either
// side of its line, so the cat can walk under them. The post, a rod tied at both ends and a rod on its lee side (the
// direction the wind pushes), plus five items hung spaced evenly: three on each
// line, or five on the short yard line, two or three on each. Each item sways:
// it hangs from one point (a crook at its peak, a peg), pulls down from one or
// two (at its hem), and swings out in the wind in its plane. For every item
// on every line, record the line's y, the wind direction (from roofsplan.js's
// ROOFS_WIND, with downwindSide), and the phase (the offsets in its sway
// driven by its own (x, z)). There is one `cloth` material for every mesh,
// painted with CLOTHS, whose sway uniforms the life moves. The model is flat
// and faceted; a sway rotates it about its top peg and translates it, the
// two pulls swinging out as a sway. The vertex shader reads aSway for per-item
// data (lineY, nx, nz, phase) and the material's uniforms (a clock running in
// walk time, the wind direction, speed scaling, amplitude). An item can't
// collide or catch (the traversal does not name it).
//
// washing: `washItem` applies WASH.crook's random rotation slipped pegs and
// WASH.swing's wind. Where one is wide it must have room on the line: the wind
// or a peg under its hem pulls it out there. At the peak a crook hangs it, so
// it's also constrained at the peak. Some pieces hang at the top, some swing
// down. A shirt hangs sleeves down at the sides, its shoulders at the line. A
// towel is a simple rectangle. Trousers have two legs, a sheet is quite long.
// The y drops: each piece from the line down (y 0 at the peg). The x spreads in
// wind (z 0 on the lee side is the sway). Lines are north-south: the wind
// pushes them in the x plane and they drape in y. made along +x (the line), its top at y 0, hanging down in the plane z 0:
// a list of quads, two to four. Then it hangs a little crooked (one peg
// slipped: turned in its plane, lifted back to the line) and swings out in
// the wind (turned about the line), from hash01 of where it hangs.
const WASH_KINDS = Object.freeze(['shirt', 'trousers', 'socks', 'towel', 'sheet']);
const washKind = (/** @type {number} */ x, /** @type {number} */ z) => WASH_KINDS[Math.floor(hash01(x, z, 29) * WASH_KINDS.length) % WASH_KINDS.length];
const WASH = Object.freeze({ crook: 0.14, swing: [0.1, 0.22], sheetH: 0.7 });
function washQuads(/** @type {string} */ kind, /** @type {number} */ w, /** @type {number} */ h) {
  const q = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  if (kind === 'shirt') {
    const s = w / 2;
    return [q(-s, 0, s, -h), [[-s, 0], [-s, -0.16], [-s - 0.17, -0.3], [-s - 0.17, -0.13]], [[s, 0], [s + 0.17, -0.13], [s + 0.17, -0.3], [s, -0.16]]];
  }
  if (kind === 'trousers') {
    const s = Math.min(w, 0.46) / 2;
    return [q(-s, 0, s, -0.1), [[-s, -0.1], [-0.02, -0.1], [-0.05, -h - 0.1], [-s - 0.04, -h - 0.1]], [[0.02, -0.1], [s, -0.1], [s + 0.04, -h - 0.1], [0.05, -h - 0.1]]];
  }
  if (kind === 'socks') {
    return [-0.11, 0.1].flatMap((x) => [q(x - 0.045, 0, x + 0.045, -0.26), [[x - 0.045, -0.26], [x + 0.045, -0.26], [x + 0.13, -0.3], [x + 0.11, -0.36]]]);
  }
  if (kind === 'sheet') return [q(-w * 0.8, 0, w * 0.8, -Math.min(h + 0.15, WASH.sheetH))];
  return [q(-w / 2, 0, w / 2, -h)]; // a towel
}
function washItem(/** @type {string} */ kind, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ z) {
  const tris = [];
  for (const [a, c, d, e] of washQuads(kind, w, h)) tris.push(...[a, c, d, a, d, e].map(([u, v]) => [u, v, 0]));
  const g = triangles(tris);
  g.rotateZ((hash01(x, z, 31) - 0.5) * WASH.crook);
  g.computeBoundingBox();
  g.translate(0, -/** @type {THREE.Box3} */ (g.boundingBox).max.y, 0); // its top back on the line
  const sw = WASH.swing[0] + (WASH.swing[1] - WASH.swing[0]) * hash01(z, x, 37);
  g.rotateX(hash01(x, z, 39) < 0.5 ? sw : -sw);
  return g;
}

// A ridge tile's section at its spigot end (dz across the ridge, dy below the
// rail), six faces from lip to lip: its crown the rail, round-shouldered, its
// flanks 3 cm and more proud of the slopes at 0.15 m out (Task B's guard), its
// feet 0.16 m out, under the slates. Round two, Task F (critique finding 2):
// it was one 0.4 m extrusion the length of the ridge, a flat red carpet at
// cat height; now each ridge is laid in tiles RIDGE_TILES.len long or less.
const RIDGE_CAP = Object.freeze([[-0.16, -0.11], [-0.153, -0.022], [-0.1, -0.008], [0, 0], [0.1, -0.008], [0.153, -0.022], [0.16, -0.11]]);
// A tile's socket end is `socket` m larger than its spigot (the section scaled
// about the crown, so the crown stays on the rail): every joint steps out at
// the flanks. Each tile its own shade of RIDGE_TILE (`shade`, from hash01 of
// where it lies); at each socket the bedding mortar shows on both flanks.
const RIDGE_TILES = Object.freeze({ len: 0.45, socket: 0.012, shade: Object.freeze([0.9, 1.08]), mortar: 0xb8ad9c });

// The tiles of a ridge from x0 to x1, its crown (the rail) at y over z: as
// many as RIDGE_TILES.len goes into its length, each a tapered half-round
// (six quads, its socket at its west end) and two mortar triangles, the
// socket's mouth on its flanks: 14 triangles a tile. Pieces for own().
function ridgeTiles(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ RIDGE_TILE) {
  const R = RIDGE_TILES;
  const n = Math.ceil((x1 - x0) / R.len - 1e-9);
  const len = (x1 - x0) / n;
  const big = 1 + R.socket / RIDGE_CAP[RIDGE_CAP.length - 1][0];
  /** @type {(x: number, p: readonly number[], k: number) => number[]} */ const at = (x, [dz, dy], k) => [x, y + dy * k, z + dz * k];
  const out = [];
  for (let i = 0; i < n; i++) {
    const [xs, xe] = [x0 + i * len, x0 + (i + 1) * len];
    const tris = [];
    for (let j = 0; j + 1 < RIDGE_CAP.length; j++) {
      const [p, q] = [RIDGE_CAP[j], RIDGE_CAP[j + 1]];
      const want = [0, q[0] - p[0], -(q[1] - p[1])]; // out of the section, square to this face
      tris.push(...quadTris(at(xs, p, big), at(xs, q, big), at(xe, q, 1), at(xe, p, 1), want));
    }
    const shade = R.shade[0] + (R.shade[1] - R.shade[0]) * hash01(xs, z, 51);
    out.push({ geo: triangles(tris), color: new THREE.Color(RIDGE_TILE).multiplyScalar(shade) });
    // the mortar in the socket's mouth, facing the tile before it: from the
    // socket's flank top to the spigot's flank top, down to the socket's foot
    const mortar = [];
    for (const [top, foot] of [[RIDGE_CAP[1], RIDGE_CAP[0]], [RIDGE_CAP[RIDGE_CAP.length - 2], RIDGE_CAP[RIDGE_CAP.length - 1]]]) {
      const tri = [at(xs, top, big), at(xs, top, 1), at(xs, foot, big)];
      const nrm = cross(sub(tri[1], tri[0]), sub(tri[2], tri[0]));
      mortar.push(...(nrm[0] <= 0 ? tri : [tri[0], tri[2], tri[1]]));
    }
    out.push({ geo: triangles(mortar), color: R.mortar });
  }
  return out;
}

// --- the crossings: planks, ridge tiles, lead gutters, washing lines. One
// mesh each along its rail; the line's cloths in one mesh of their own.
export function drawCrossings(/** @type {THREE.Group<THREE.Object3DEventMap>} */ group, /** @type {import('../types/roofsrossings.js').RoofMats} */ M, /** @type {import('../types/roofsrossings.js').CrossingContext} */ context) {
  const { L, TERRACE, CLOTHS, RIDGE_TILE } = context;
  const K = makeKit('roofsMoves');
  for (const c of ROOFS_TRAVERSAL.crossings) {
    const p = c.points;
    const first = p[0];
    const last = p[p.length - 1];
    /** @type {{ geo: THREE.BufferGeometry, color: number | THREE.Color }[]} */ const pieces = [];
    let noCast = true;
    if (c.kind === 'plank') {
      noCast = false;
      for (let i = 0; i + 1 < p.length; i++) pieces.push({ geo: beam(p[i], p[i + 1], 0.28, 0.04), color: 0xb8986a });
    } else if (c.kind === 'ridge') {
      // ridge tiles on the slates, stack to stack (the plan runs no ridge over
      // a flat roof): laid one by one (round two, Task F: ridgeTiles), their
      // flanks proud of the slates either side (Task B), their crown the rail she walks
      const x0 = Math.min(first.x, last.x);
      const x1 = Math.max(first.x, last.x);
      pieces.push(...ridgeTiles(x0, x1, first.y, first.z, RIDGE_TILE));
    } else if (c.kind === 'gutter') {
      // a lead-lined box gutter at the back eave, its rim the rail
      const x0 = Math.min(first.x, last.x);
      const x1 = Math.max(first.x, last.x);
      pieces.push({ geo: box(x0, x1, first.y - 0.22, first.y, first.z - 0.04, TERRACE.z1 + 0.1), color: 0x5f6872 });
    } else if (c.kind === 'line') {
      // the line, tied to a short iron post at each end
      for (let i = 0; i + 1 < p.length; i++) {
        pieces.push({ geo: rod({ ...p[i], y: p[i].y + 0.012 }, { ...p[i + 1], y: p[i + 1].y + 0.012 }, 0.012, 4), color: 0xe8e2d0 });
      }
      const dir = Math.sign(last.x - first.x) || 1;
      for (const [q, s] of [[first, -1], [last, 1]]) {
        const px = q.x + s * dir * 0.12;
        pieces.push({ geo: post(px, q.z, q.y, 0.4, 0.025), color: 0x2b2e33 });
        pieces.push({ geo: rod({ x: px, y: q.y + 0.35, z: q.z }, { x: q.x, y: q.y + 0.012, z: q.z }, 0.01, 4), color: 0xe8e2d0 });
      }
      // things drying, along the sagging middle
      const a = p[1];
      const z = p[2];
      const e = p[3];
      const n = 6;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const [s, u] = t < 0.5 ? [a, z] : [z, e];
        const f = t < 0.5 ? t * 2 : (t - 0.5) * 2;
        const cx = s.x + (u.x - s.x) * f;
        const cy = s.y + (u.y - s.y) * f;
        const w = 0.4 + 0.3 * hash01(cx, z.z, 13);
        const h = 0.45 + 0.35 * hash01(z.z, cx, 17);
        const kind = washKind(cx, s.z);
        const g = washItem(kind, w, h, cx, s.z);
        g.translate(cx, cy - 0.01, s.z);
        const [nx, nz] = downwindSide(u.x - s.x, u.z - s.z);
        const sway = { lineY: cy - 0.01, nx, nz, phase: washPhase(cx, s.z) };
        K.put('cloth', M.cloth, g, { noCast: true, color: CLOTHS[Math.floor(hash01(cx, s.z, 19) * CLOTHS.length) % CLOTHS.length], item: { id: `wash:${c.id}:${i}`, kind, line: c.id }, sway });
      }
    } else if (c.kind === 'pipe') {
      // an iron pipe from the tank to the loft, its top the rail, on two
      // trestles; at each end it goes into the tank and the loft's roof
      noCast = false;
      const r = 0.11;
      pieces.push({ geo: rod({ ...first, y: first.y - r }, { ...last, y: last.y - r }, r, 10), color: 0x4a4f55 });
      for (const t of [0.35, 0.68]) {
        const x = first.x + (last.x - first.x) * t;
        const z = first.z + (last.z - first.z) * t;
        pieces.push({ geo: post(x, z, L.WAREHOUSE, first.y - 2 * r - L.WAREHOUSE, 0.035, 0.035, 6), color: 0x2b2e33 });
        pieces.push({ geo: turnedBox(x, z, first.y - 2 * r - 0.06, 0.12, 0.08, 0.4, -Math.atan2(last.z - first.z, last.x - first.x)), color: 0x2b2e33 });
        pieces.push({ geo: turnedBox(x, z, L.WAREHOUSE, 0.4, 0.05, 0.12, -Math.atan2(last.z - first.z, last.x - first.x)), color: 0x2b2e33 });
      }
    } else {
      continue;
    }
    group.add(own(`crossing:${c.id}`, M.paint, pieces, { noCast, tag: { crossing: c.id } }));
  }
  for (const m of K.meshes()) group.add(m);
}

// --- the take-off marks: every hop's mark (roofsparts.js), merged by
// material, each mesh with the vertex ranges of every hop's mark in it. A
// hop with a `prop` (the plan's: a real thing shows the spot) gets its glow
// only; the others a small piece at the roof's edge ahead, found here on the
// ground.
const PROP_OF = new Map([...ROOFS_TRAVERSAL.gaps, ...ROOFS_TRAVERSAL.climbs, ...ROOFS_TRAVERSAL.drops].map((h) => [h.id, h.prop ?? null]));
function edgeAhead(/** @type {{ y: (arg0: number, arg1: number) => number; }} */ ground, /** @type {{ x1: number; x0: number; dist: number; z1: number; z0: number; y0: number; }} */ h) {
  const dx = (h.x1 - h.x0) / h.dist;
  const dz = (h.z1 - h.z0) / h.dist;
  let s = 0;
  while (s < h.dist && Math.abs(ground.y(h.x0 + dx * s, h.z0 + dz * s) - h.y0) < 0.05) s += 0.01;
  return s;
}
// The brick of the wall a mark lies on (a side return's lip: its extension's house).
function brickUnder(/** @type {THREE.BufferGeometry} */ geo, /** @type {import('../types/roofsrossings.js').MarkContext} */ context) {
  const { TERRACE, BLOCK, houseAt, lookOf } = context;
  geo.computeBoundingBox();
  const c = /** @type {THREE.Box3} */ (geo.boundingBox).getCenter(new THREE.Vector3());
  const onTerrace = c.x > TERRACE.x0 && c.x < TERRACE.x1 && c.z > TERRACE.z0 && c.z < BLOCK['ext-1'].z1 + 0.5;
  return onTerrace ? lookOf(houseAt(c.x)).wall : null;
}
export function drawMarks(/** @type {THREE.Group} */ group, /** @type {import('../types/roofsrossings.js').RoofMats} */ M, /** @type {typeof ROOFS_TRAVERSAL} */ traversal, /** @type {import('../types/roofsflock.js').Ground} */ ground, /** @type {import('../types/roofsrossings.js').MarkContext} */ context) {
  const K = makeKit('roofsMarks');
  const names = new Map(Object.entries(M).map(([k, v]) => [v, k]));
  /** @type {THREE.BufferGeometry[]} */ const glows = [];
  /** @type {object[]} */ const glowRanges = [];
  let glowCount = 0;
  let glowMat = /** @type {THREE.Material | null} */ (null);
  for (const hop of traversal.hops) {
    const prop = PROP_OF.get(hop.id);
    const g = markMesh(hop.mark, prop ? { ...hop, prop } : { ...hop, edge: edgeAhead(ground, hop) }, M);
    g.updateMatrixWorld(true);
    const mark = { id: hop.id, kind: hop.mark };
    g.traverse((c) => {
      if (!c.isMesh) return;
      if (c.userData.markGlow) {
        const geo = prep(bake(c.geometry, c.matrixWorld));
        glowRanges.push({ ...mark, start: glowCount, count: geo.attributes.position.count });
        glowCount += geo.attributes.position.count;
        glows.push(geo);
        glowMat = c.material;
      } else {
        const geo = bake(c.geometry, c.matrixWorld);
        K.put(`mark-${names.get(c.material) ?? c.material.uuid}`, c.material, geo, { noCast: true, mark, color: c.material === M.wall ? brickUnder(geo, context) : null });
      }
    });
  }
  for (const m of K.meshes()) group.add(m);
  if (glows.length) {
    // the walk's own copy of the glow's material (its map shared): the evening
    // (roofslife.js) moves its opacity, from glowOpacity.sunset to .dusk (Task D)
    const mat = /** @type {THREE.Material} */ (glowMat).clone();
    mat.opacity = MARK_GLOW.dusk;
    const glow = new THREE.Mesh(merged(glows, 'markGlow'), mat);
    glow.userData.glowOpacity = { sunset: MARK_GLOW.sunset, dusk: MARK_GLOW.dusk };
    glow.name = 'roofsMarks:glow';
    finish(glow, true);
    glow.receiveShadow = false;
    glow.renderOrder = 2;
    glow.userData.markGlow = true;
    glow.userData.noMerge = true;
    glow.userData.markRanges = glowRanges;
    group.add(glow);
    return glow;
  }
  return null;
}

export { ridgeTiles, washKind, washItem, edgeAhead, brickUnder };
