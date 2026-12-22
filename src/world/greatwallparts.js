// THE GREAT WALL: THE DRAWN PIECES (slice 1). Painted one colour each (vertex colours) and merged by bucket (hollowkit.js), the wall's repeating module as one InstancedMesh,
// the far ridges flat and in haze. No canvas, no Math.random: every number is greatwallplan.js's; the little jitter is hash01 of a piece's own place.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place, blob } from './hollowkit.js';
import * as P from './greatwallplan.js'; import { isBigSpot } from './greatwallplantspots.js';

const L = P.LOOK;
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */

export function wallMaterials() {
  return { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 }) };
}

/** The visible hillside: a 2 m grid of the plan's terrainY, green on the shoulder, a worn path along it, grey rock on the north slope. */
export function terrainMesh(/** @type {Mats} */ M) {
  const xs = /** @type {number[]} */ ([]), zs = /** @type {number[]} */ ([]);
  for (let x = -60; x <= 60; x += 2) xs.push(x);
  for (let z = -44; z <= 48; z += 2) zs.push(z);
  const nz = zs.length, pos = new Float32Array(xs.length * nz * 3), col = new Float32Array(xs.length * nz * 3), c = new THREE.Color(), tmp = new THREE.Color();
  xs.forEach((x, i) => zs.forEach((z, j) => {
    const k = i * nz + j;
    pos.set([x, P.terrainY(x, z), z], k * 3);
    const wob = hash01(x, z, 3) - 0.5;
    if (z < -8) c.set(L.rock).offsetHSL(0, 0, wob * 0.05);
    else if (z > 28) c.set(L.pine).lerp(tmp.set(L.pineLight), 0.4 + wob).offsetHSL(0, 0, -0.02);
    else {
      c.set(L.grass).lerp(tmp.set(L.grassDry), 0.5 + wob);
      const pathT = Math.max(0, 1 - Math.abs(z - 16.5) / 2.6); // the worn path along the shoulder
      c.lerp(tmp.set(L.path), pathT * 0.85);
    }
    col.set([c.r, c.g, c.b], k * 3);
  }));
  const idx = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < nz - 1; j++) { const a = i * nz + j, b = a + 1, d = a + nz, e = d + 1; idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.paint);
  m.name = 'greatwall:hill';
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true, ground: true });
  return m;
}

/** One 4 m module of the wall's top: the deck slab, a parapet each side and four crenels along each (origin at the deck's middle, top of the slab at y 0). */
function moduleGeometry() {
  const parts = [paint(place(box(4, 0.5, P.DECK.w), 0, -0.25, 0), L.stone, 0.4)];
  for (const s of [-1, 1]) {
    parts.push(paint(place(box(4, P.DECK.parapetH, P.DECK.parapetT), 0, P.DECK.parapetH / 2, s * 2.25), L.stoneLight, 0));
    for (const x of [-1.5, -0.5, 0.5, 1.5]) parts.push(paint(place(box(0.62, 0.42, P.DECK.parapetT + 0.1), x, P.DECK.parapetH + 0.21, s * 2.25), L.stoneLight, 1));
  }
  return paintMerge(parts);
}
function paintMerge(/** @type {THREE.BufferGeometry[]} */ parts) {
  const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color']) {
    const size = parts[0].attributes[name].itemSize, arr = new Float32Array(n * size);
    let o = 0;
    for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

/** The wall itself: the module repeated along the ridge (one InstancedMesh, each tilted to the 1-in-10 climb) and the masonry body under each (a second, stretched). */
export function wallMeshes(/** @type {Mats} */ M) {
  const count = Math.round((P.RIDGE.x1 - P.RIDGE.x0) / 4), tilt = Math.atan(P.RIDGE.slope), len = 4 / Math.cos(tilt);
  const top = new THREE.InstancedMesh(moduleGeometry(), M.paint, count);
  const bodyG = paint(place(box(1, 1, 1), 0, -0.5, 0), L.stoneDark, 0);
  const body = new THREE.InstancedMesh(bodyG, M.paint, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), tone = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const x = P.RIDGE.x0 + 2 + i * 4, y = P.deckY(x);
    q.setFromEuler(e.set(0, 0, tilt));
    m.compose(p.set(x, y, P.DECK.z), q, s.set(len / 4, 1, 1));
    top.setMatrixAt(i, m);
    tone.setScalar(0.94 + 0.06 * hash01(x, 1, 5));
    top.setColorAt(i, tone);
    const bottom = P.shoulderY(x) - 2;
    m.compose(p.set(x, y - 0.5, P.DECK.z), q.identity(), s.set(len + 0.02, y - 0.5 - bottom, 5.4));
    body.setMatrixAt(i, m);
    body.setColorAt(i, tone);
  }
  for (const mesh of [top, body]) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false; // one box round the whole instanced strip is the whole place anyway
    Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  }
  top.name = 'greatwall:wall';
  body.name = 'greatwall:wallbody';
  return [top, body];
}

/** A flight of stairs drawn on a strip: a solid masonry ramp sunk into the hill, treads on it and a low rail each side. */
export function stairs(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ zA, /** @type {number} */ yA, /** @type {number} */ zB, /** @type {number} */ yB, /** @type {number} */ w, sink = 9.5) {
  const dz = zB - zA, dy = yB - yA, len = Math.hypot(dz, dy), phi = -Math.sign(dz) * Math.asin(dy / len);
  const along = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ t, /** @type {number} */ ox = 0, /** @type {number} */ oy = 0) => g.rotateX(phi).translate(x + ox, yA + dy * t + oy, zA + dz * t);
  kit.put('stone', M.paint, paint(along(box(w, sink, len).translate(0, -sink / 2, 0), 0.5), L.stone, 0.6));
  const n = Math.round(len / 0.4);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    kit.put('stonelight', M.paint, paint(place(box(w, 0.1, len / n * 1.02), 0, 0, 0).rotateX(phi).translate(x, yA + dy * t + 0.05, zA + dz * t), i % 2 ? L.stoneLight : L.stone, 0.5));
  }
  for (const s of [-1, 1]) kit.put('stonelight', M.paint, paint(along(box(0.4, 0.9, len).translate(0, 0.45, 0), 0.5, s * (w / 2 - 0.2)), L.stoneLight, 0.3));
}

/** A tower: the masonry block under its platform, the parapet ring (open at the stair), four corner posts with tiled caps and the brazier. */
export function tower(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ cx) {
  const T = P.TOWER, py = P.platformY(cx), z0 = T.platZ0 - 0.2, z1 = T.platZ1 + 0.2, zc = (T.platZ0 + T.platZ1) / 2, floor = P.shoulderY(cx) - 2;
  kit.put('stone', M.paint, paint(place(box(T.platW + 0.5, py - floor, z1 - z0), cx, (py + floor) / 2 - 0.05, zc), L.stone, 0.4));
  kit.put('stonelight', M.paint, paint(place(box(T.platW + 0.8, 0.3, z1 - z0 + 0.3), cx, py - 0.15, zc), L.stoneLight, 0.2)); // the overhanging floor slab
  const h = T.parapetH;
  const wall = (/** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ z) => kit.put('stonelight', M.paint, paint(place(box(w, h, d), x, py + h / 2, z), L.stoneLight, 0.2));
  wall(T.platW + 0.5, 0.5, cx, T.platZ1 + 0.05); // south
  wall(0.5, T.platZ1 - T.platZ0 + 0.5, cx - T.platW / 2 - 0.05, zc); // west
  wall(0.5, T.platZ1 - T.platZ0 + 0.5, cx + T.platW / 2 + 0.05, zc); // east
  const gap = 1.9; // the stair's mouth in the north parapet
  for (const s of [-1, 1]) wall(T.platW / 2 - gap + 0.25, 0.5, cx + s * ((T.platW / 2 + gap) / 2 + 0.12), T.platZ0 - 0.05);
  for (const sx of [-1, 1]) for (const sz of [T.platZ0 - 0.05, T.platZ1 + 0.05]) {
    const px = cx + sx * (T.platW / 2 + 0.05);
    kit.put('stone', M.paint, paint(place(box(0.8, 2.5, 0.8), px, py + 1.25, sz), L.stone, 0.5));
    kit.put('tile', M.paint, paint(place(new THREE.ConeGeometry(0.85, 0.9, 4).rotateY(Math.PI / 4), px, py + 2.95, sz), L.tile, 0.5));
    kit.put('tile', M.paint, paint(place(box(0.3, 0.12, 0.3), px, py + 3.45, sz), L.roofTrim, 0));
  }
  kit.put('stone', M.paint, paint(place(new THREE.CylinderGeometry(0.28, 0.4, 0.55, 7), cx, py + 0.28, zc), L.stoneDark, 0)); // the brazier: a stand,
  kit.put('stone', M.paint, paint(place(new THREE.CylinderGeometry(0.52, 0.3, 0.38, 8), cx, py + 0.72, zc), 0x3c3a38, 0)); // a dark bowl (cold: it lights in slice 2)
  stairs(kit, M, cx, T.zFoot, P.deckY(cx), T.zHead, py, T.stairW);
}

/** The Gate: the stair from the shoulder, and a stone arch of two posts, a lintel, a tiled roof and two paper lanterns at its foot. */
export function gate(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const G = P.GATE, y0 = P.shoulderY(G.x), z = G.zFoot + 0.4, span = 5;
  stairs(kit, M, G.x, G.zFoot, y0, G.zHead, P.deckY(G.x), G.w);
  for (const s of [-1, 1]) kit.put('stone', M.paint, paint(place(box(0.9, 4.2, 0.9), G.x + s * span / 2, y0 + 2.1, z), L.stone, 0.4));
  kit.put('stone', M.paint, paint(place(box(span + 1.4, 0.7, 1.1), G.x, y0 + 4.55, z), L.stoneLight, 0));
  kit.put('tile', M.paint, paint(place(box(span + 2.4, 0.3, 1.9), G.x, y0 + 5.05, z), L.tile, 0));
  kit.put('tile', M.paint, paint(place(box(span + 1.2, 0.4, 1.0), G.x, y0 + 5.4, z), L.tile, 1));
  kit.put('tile', M.paint, paint(place(box(span + 2.6, 0.12, 0.3), G.x, y0 + 5.0, z + 0.95), L.roofTrim, 0));
  for (const s of [-1, 1]) kit.put('lamp', M.paint, paint(place(new THREE.SphereGeometry(0.28, 8, 6), G.x + s * 1.3, y0 + 3.9, z + 0.35, { sy: 1.3 }), 0xe8a24a, 0));
}

/** Low masonry blocks to either side of the Gate's arch (the wall's foot), so the arch stands in something. */
export function gateWings(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const y0 = P.shoulderY(P.GATE.x);
  P.GATE_WINGS.forEach((b, i) => kit.put('stone', M.paint, paint(place(box(1.4, b.h, 0.9), b.x, y0 + b.h / 2, b.z), L.stone, i)));
}

/** The garden court: slabs paved along the slope, the pond with its stone ring, a bench and a plum tree in blossom. */
export function court(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const C = P.COURT, y = (/** @type {number} */ x) => P.shoulderY(x) + 0.04;
  const g = new THREE.BufferGeometry(), v = [[C.minX, C.minZ], [C.maxX, C.minZ], [C.minX, C.maxZ], [C.maxX, C.maxZ]];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v.flatMap(([x, z]) => [x, y(x), z])), 3));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  g.computeVertexNormals();
  kit.put('court', M.paint, paint(g, L.stoneLight, 0), { noCast: true });
  const pondY = y(C.pond.x) + 0.02;
  kit.put('water', M.paint, paint(place(new THREE.CylinderGeometry(C.pond.r, C.pond.r, 0.05, 20), C.pond.x, pondY, C.pond.z), L.water, 0), { noCast: true });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = C.pond.r + 0.15;
    kit.put('stone', M.paint, paint(place(box(0.7, 0.22, 0.5), C.pond.x + Math.cos(a) * r, pondY + 0.05, C.pond.z + Math.sin(a) * r, { yaw: -a }), L.stoneDark, i));
  }
  const b = C.bench;
  kit.put('wood', M.paint, paint(place(box(1.8, 0.12, 0.55), b.x, y(b.x) + 0.5, b.z), L.wood, 0));
  kit.put('wood', M.paint, paint(place(box(1.8, 0.5, 0.1), b.x, y(b.x) + 0.85, b.z - 0.25), L.wood, 1));
  for (const s of [-0.75, 0.75]) kit.put('wood', M.paint, paint(place(box(0.1, 0.5, 0.45), b.x + s, y(b.x) + 0.25, b.z), L.wood, 2));
  const t = C.plum, ty = y(t.x);
  kit.put('wood', M.paint, paint(place(new THREE.CylinderGeometry(0.14, 0.24, 2.4, 6), t.x, ty + 1.2, t.z, { roll: 0.1 }), L.wood, 0));
  kit.put('blossom', M.paint, paint(blob(t.x, ty + 3.0, t.z, 1.9, 61, { detail: 1, squash: 0.75 }), L.plum, 0));
  kit.put('blossom', M.paint, paint(blob(t.x + 1.0, ty + 2.6, t.z + 0.5, 1.2, 67, { detail: 1, squash: 0.8 }), L.plum, 1));
  kit.put('leaf', M.paint, paint(blob(t.x - 0.9, ty + 2.5, t.z - 0.4, 1.1, 71, { detail: 1, squash: 0.8 }), L.plumLeaf, 0));
}

/** One pine of size `s` (1 is about 4.5 m): a trunk and three stacked cones. `tag` puts it in its own meshes (the big-plants layer hides those when it stands a taller tree there). */
export function pine(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, tag = '') {
  const y = P.terrainY(x, z), hue = hash01(x, z, 9) * 2 - 1;
  kit.put('wood' + tag, M.paint, paint(place(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 1.4 * s, 5), x, y + 0.7 * s, z), L.wood, 0));
  for (let i = 0; i < 3; i++) kit.put('pine' + tag, M.paint, paint(place(new THREE.ConeGeometry((1.35 - i * 0.32) * s, 1.7 * s, 6), x, y + (1.9 + i * 1.0) * s, z, { yaw: hash01(x, z, i) * 3 }), i === 2 ? L.pineLight : L.pine, hue));
}

/** The pines: the shoulder's own, then a backdrop of them climbing the hills past the south edge (on the hill's drawn height, so none float). */
export function pines(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const p of [...P.PINES, ...P.FACE_PINES]) pine(kit, M, p.x, p.z, p.s, isBigSpot(p.x, p.z) ? ':big' : '');
  for (let gx = -58; gx <= 58; gx += 5.5) for (let gz = 27; gz <= 46; gz += 5) {
    const x = gx + (hash01(gx, gz, 1) - 0.5) * 4, z = gz + (hash01(gx, gz, 2) - 0.5) * 3;
    if (hash01(gx, gz, 3) > 0.8) continue;
    pine(kit, M, x, z, 1 + hash01(gx, gz, 4) * 0.6);
  }
}

/** The far skyline: three ridges, each paler, a thin wall along the middle one and six tower cut-outs on it. All flat, all in haze (the fog does the rest). */
export function farSkyline() {
  const out = /** @type {THREE.Mesh[]} */ ([]);
  const mat = (/** @type {number} */ hex) => new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide });
  P.FAR_RIDGES.forEach((r, k) => {
    const shape = new THREE.Shape();
    shape.moveTo(-190, -30);
    for (let x = -190; x <= 190; x += 6) shape.lineTo(x, P.ridgeCrest(k, x));
    shape.lineTo(190, -30);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(L.ridgeFar[k]));
    m.position.z = r.z;
    m.name = `greatwall:ridge${k}`;
    out.push(m);
  });
  const k = 1, hex = 0x9fb3ba, wallShape = new THREE.Shape(), xs = P.FAR_TOWERS;
  wallShape.moveTo(xs[0], P.ridgeCrest(k, xs[0]) + 1.4);
  for (let x = xs[0]; x <= xs[xs.length - 1]; x += 4) wallShape.lineTo(x, P.ridgeCrest(k, x) + 1.4);
  for (let x = xs[xs.length - 1]; x >= xs[0]; x -= 4) wallShape.lineTo(x, P.ridgeCrest(k, x) + 0.4);
  const wallM = new THREE.Mesh(new THREE.ShapeGeometry(wallShape), mat(hex));
  wallM.position.z = P.FAR_RIDGES[k].z + 0.2;
  wallM.name = 'greatwall:farwall';
  out.push(wallM);
  for (const x of xs) {
    const s = new THREE.Shape(), y = P.ridgeCrest(k, x);
    // a squat tower with a flared, flat-topped roof (not a spire: a spire reads as an arrow at that distance)
    s.moveTo(x - 2, y - 1); s.lineTo(x - 2, y + 4.6); s.lineTo(x - 3.2, y + 4.6); s.lineTo(x - 1.9, y + 6.4); s.lineTo(x + 1.9, y + 6.4); s.lineTo(x + 3.2, y + 4.6); s.lineTo(x + 2, y + 4.6); s.lineTo(x + 2, y - 1);
    const t = new THREE.Mesh(new THREE.ShapeGeometry(s), mat(0x8fa4ad));
    t.position.z = P.FAR_RIDGES[k].z + 0.4;
    t.name = 'greatwall:fartower';
    out.push(t);
  }
  for (const m of out) { m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = false; m.receiveShadow = false; Object.assign(m.userData, { noContactShadow: true, noMerge: true }); }
  return out;
}
