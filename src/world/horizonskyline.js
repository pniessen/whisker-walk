// What stands on the horizon band: side tints, the skyline blocks and rooftops, the cottages and their lit windows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './hashmath.js';
import { smoothstep, squarePoint } from './horizonmath.js';
import { dropBottom } from './horizonshapes.js';

// Skyline facade tones, as multipliers on the band's own colour (so an area's
// palette still decides the overall value; these only vary hue and value a
// little between buildings). Kept within about +-18%: the far bank is seen
// through 60-110m of fog, and anything stronger turns a hazy town into a
// patchwork of coloured boxes.
export const SKYLINE_PLAIN = [1, 1, 1];
const SKYLINE_TONES = [
  SKYLINE_PLAIN,
  [1.18, 0.94, 0.86], // brick
  [1.12, 1.05, 0.88], // ochre render
  [0.9, 0.95, 1.06], // slate
  [0.84, 0.85, 0.9], // soot-dark
];
// Window glass, darker and a touch blue: daylight windows read darker than
// the wall around them, which is the whole cue that a box is a building.
const SKYLINE_WINDOW = [0.6, 0.66, 0.78];

// Adds a grid of window quads to `out`, on the block's local -z face (the face
// that looks back at the area once horizonBand rotates the block to its yaw),
// in the block's own local frame, centred on the block like the BoxGeometry.
// Floors every 2.6m, bays every 2.4m, a few windows left out per block by hash
// so no two buildings share a pattern. Each window is one 2-triangle quad, so
// a full 52-block skyline adds roughly a thousand triangles and no draw calls.
function addSkylineWindows(/** @type {THREE.BufferGeometry[]} */ out, /** @type {number} */ bw, /** @type {number} */ bh, /** @type {number} */ bd, /** @type {number} */ k, /** @type {number} */ salt, gap = 1) {
  // `gap` (default 1, the old grid): 2 doubles the spacing and the size of a far block's windows, a quarter as many quads
  const floors = Math.floor((bh - 1.6) / (2.6 * gap));
  const bays = Math.floor((bw - 1.4) / (2.4 * gap));
  if (floors < 1 || bays < 1) return;
  const x0 = -((bays - 1) * 2.4 * gap) / 2;
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < bays; c++) {
      if (hash01(k * 31 + f, c, salt + 11) < 0.14) continue;
      const w = new THREE.PlaneGeometry(1.1 * gap, 1.3 * gap);
      w.rotateY(Math.PI);
      w.translate(x0 + c * 2.4 * gap, -bh / 2 + 1.5 + f * 2.6 * gap, -bd / 2 - 0.04);
      out.push(w);
    }
  }
}

// Side tints. The ring is a square, so "which side is a point on" is whichever
// axis it is furthest along, and "how far along that side" is the other
// coordinate over the first. Within CORNER_BLEND of a side's length from a
// corner the neighbouring side's colour mixes in by smoothstep, reaching an
// even mix at the corner itself, so two sides with different tints meet
// without a seam. Returns a THREE.Color in the working (linear) space, which is
// what a vertex colour wants; sideTint() is the same rule as a hex.
const CORNER_BLEND = 0.15;
const tintScratch = new THREE.Color();
export function sideTintColor(/** @type {number} */ x, /** @type {number} */ z, /** @type {import('../types/builder.js').SideTints} */ tints) {
  const ax = Math.abs(x);
  const az = Math.abs(z);
  let side;
  let adjacent;
  let along;
  if (ax >= az) {
    side = x >= 0 ? tints.east : tints.west;
    along = ax > 0 ? z / ax : 0;
    adjacent = along >= 0 ? tints.south : tints.north;
  } else {
    side = z >= 0 ? tints.south : tints.north;
    along = az > 0 ? x / az : 0;
    adjacent = along >= 0 ? tints.east : tints.west;
  }
  // A side's length is 2 in these units, so 15% of it is 0.3 from the corner.
  const mix = 0.5 * smoothstep(1 - 2 * CORNER_BLEND, 1, Math.abs(along));
  const c = new THREE.Color(side);
  if (mix > 0) c.lerp(tintScratch.set(adjacent), mix);
  return c;
}

export function sideTint(/** @type {number} */ x, /** @type {number} */ z, /** @type {import('../types/builder.js').SideTints} */ tints) {
  return sideTintColor(x, z, tints).getHex();
}

// Where `count` rooftop blocks go on the perimeter arc u in [from, to): the
// same hash01 draws the skyline kind uses, so a rooftop row looks like the
// Docks' far bank. Pure, so a test can check the placement without a mesh.
// The outer half of the band only, for the reason given in horizonBand.
// What a band's `rooftops` add to its salt, so their blocks are salted apart
// from the skyline kind's: rooftopSpots(rooftops, inner, outer, salt +
// ROOFTOP_SALT) are the spots horizonBand draws them at (wet ones skipped).
export const ROOFTOP_SALT = 100;
export function rooftopSpots(/** @type {import('../types/builder.js').RooftopRow} */ { from, to, count }, /** @type {number} */ inner, /** @type {number} */ outer, /** @type {number} */ salt) {
  const span = outer - inner;
  const spots = [];
  for (let k = 0; k < count; k++) {
    const u = from + (to - from) * ((k + 0.15 + 0.7 * hash01(k, 0, salt + 1)) / count);
    const [px, pz] = squarePoint(u);
    const s = inner + (0.50 + 0.44 * hash01(k, 1, salt + 2)) * span;
    spots.push({ x: px * s, z: pz * s, yaw: Math.atan2(px, pz) });
  }
  return spots;
}

// One skyline block (a box, its window quads and maybe a roof feature) in the
// band's local frame, pushed onto `parts` with its tone and, when the band has
// side tints, the tint its position falls under. Shared by the skyline kind and
// by `rooftops` so the two cannot drift apart.
//
// `pitched` (rooftops only; the skyline kind leaves it off and is unchanged):
// the walls take the side tint warmed toward cream, and a terracotta prism
// roof is added, its colour not multiplied by any tint. `tint` must then be a
// Color (the band's own colour when it has no side tints).
const ROOF_TERRACOTTA = [0xb5533c, 0xa04a36, 0x8e4a3a].map((h) => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
});
const WALL_CREAM = new THREE.Color(0xe6d6bc);
const WHITE_TINT = new THREE.Color(1, 1, 1);

// A triangular prism over a bw x bd footprint, ridge (along local x) `rise`
// above its base at y = 0, indexed with position/normal/uv like a Box.
function roofPrism(/** @type {number} */ bw, /** @type {number} */ bd, /** @type {number} */ rise) {
  const hw = bw / 2;
  const hd = bd / 2;
  const pos = [
    -hw, 0, -hd, hw, 0, -hd, // 0,1 back eave
    -hw, 0, hd, hw, 0, hd, // 2,3 front eave
    -hw, rise, 0, hw, rise, 0, // 4,5 ridge
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex([
    2, 3, 5, 2, 5, 4, // front slope
    1, 0, 4, 1, 4, 5, // back slope
    0, 2, 4, // gable -x
    3, 1, 5, // gable +x
  ]);
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
  return g;
}

export function addRoofBlock(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {number[][]} */ tones, /** @type {(THREE.Color | null)[]} */ bases, /** @type {{ k: number, x: number, z: number, yaw: number, base: number, bh: number, salt: number, tint: THREE.Color | null, pitched?: boolean, windowGap?: number }} */ { k, x, z, yaw, base, bh, salt, tint, pitched = false, windowGap = 1 }) {
  const before = parts.length;
  const wallTint = pitched ? /** @type {THREE.Color} */ (tint).clone().lerp(WALL_CREAM, 0.55) : tint;
  const bw = 6 + 13 * hash01(k, 2, salt + 3);
  const bd = 5 + 11 * hash01(k, 3, salt + 4);
  const g = new THREE.BoxGeometry(bw, bh, bd);
  // Stream 4 round two: each block gets its own facade tone and a grid of
  // windows on the face that looks back at the area, both carried as
  // vertex colours on the SAME merged mesh — still one draw call. Before
  // this the far bank was 52 identical grey boxes, the flattest thing on
  // screen right behind the cat at the Docks' spawn.
  const tone = SKYLINE_TONES[Math.floor(hash01(k, 9, salt + 10) * SKYLINE_TONES.length)];
  const facade = [g];
  addSkylineWindows(facade, bw, bh, bd, k, salt, windowGap);
  for (const f of facade) {
    f.rotateY(yaw);
    f.translate(x, base + bh / 2, z);
    parts.push(f);
    tones.push(f === g ? tone : SKYLINE_WINDOW);
    if (pitched) bases.push(f === g ? wallTint : tint);
  }
  // A roof feature on the taller half, because a skyline with a level top
  // edge is a wall. Chimneys and tanks are what break a real one.
  if (hash01(k, 5, salt + 6) > 0.45) {
    const cw = 1.2 + 2.4 * hash01(k, 6, salt + 7);
    const ch = 1.5 + 3.5 * hash01(k, 7, salt + 8);
    const cx2 = (hash01(k, 8, salt + 9) - 0.5) * bw * 0.5;
    const c = new THREE.BoxGeometry(cw, ch, cw);
    c.rotateY(yaw);
    c.translate(x + Math.cos(yaw) * cx2, base + bh + ch / 2, z - Math.sin(yaw) * cx2);
    parts.push(c);
    tones.push(tone);
    if (pitched) bases.push(wallTint);
  }
  if (pitched) {
    const rt = ROOF_TERRACOTTA[Math.floor(hash01(k, 10, salt + 11) * ROOF_TERRACOTTA.length)];
    const roof = withLocalUuids(`band-roofs-${salt}`, () => roofPrism(bw, bd, 0.35 * bd));
    roof.rotateY(yaw);
    roof.translate(x, base + bh, z);
    parts.push(roof);
    tones.push(rt);
    bases.push(WHITE_TINT);
    return;
  }
  for (let i = before; i < parts.length; i++) bases.push(tint);
}

// rooftops.style 'houses' (polish-places): the Woods' Twolegplace as small
// cottages sunk behind the crest, rather than skyline blocks. The blocks were
// up to 19 x 16 m and 7 m tall on a 6 m wall of hill, windowless at that
// distance, and from the Woods' spawn they filled the top of the screen.
// Each cottage is 5-8.5 m by 4-6.5 m, its walls `height` x 0.75-1.1, sunk
// 55% of that into the band (so from the area it is mostly roof over the
// crest), with a terracotta pitched roof (rise 0.45 of its depth), 1-3 small
// windows and a door on the face turned toward the area, and sometimes a
// short chimney. Same arc, spots and tints as the blocks. Made under the
// caller's withLocalUuids, so it moves no area's Math.random draw count.
const HOUSE_WINDOW = [0.16, 0.17, 0.21];
const HOUSE_DOOR = [0.3, 0.19, 0.12];
const HOUSE_SINK = 0.55;
// Lit windows at dusk: a second, slightly smaller quad (leaving a dark frame) just in front of most
// windows (and always the first), collected apart from the band's own
// geometry so the dusk look can reveal them as one hidden mesh.
const HOUSE_LIGHT = 0xffd27a;
export function addHouse(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {number[][]} */ tones, /** @type {(THREE.Color | null)[]} */ bases, /** @type {{ k: number, x: number, z: number, yaw: number, surface: number, height: number, salt: number, tint: THREE.Color }} */ { k, x, z, yaw, surface, height, salt, tint }, lit = /** @type {THREE.BufferGeometry[] | null} */ (null)) {
  const bw = 5 + 3.5 * hash01(k, 2, salt + 3);
  const bd = 4 + 2.5 * hash01(k, 3, salt + 4);
  const wh = height * (0.75 + 0.35 * hash01(k, 4, salt + 5));
  const rise = 0.45 * bd;
  const base = surface - HOUSE_SINK * wh;
  const wallTint = tint.clone().lerp(WALL_CREAM, 0.7);
  const tone = SKYLINE_TONES[Math.floor(hash01(k, 9, salt + 10) * 3)];
  const place = (/** @type {THREE.BufferGeometry} */ g, /** @type {number[]} */ tn, /** @type {THREE.Color} */ tt, /** @type {number} */ y) => {
    g.rotateY(yaw);
    g.translate(x, y, z);
    parts.push(g);
    tones.push(tn);
    bases.push(tt);
  };
  // The walls: a box without its buried bottom face.
  place(dropBottom(new THREE.BoxGeometry(bw, wh, bd)), tone, wallTint, base + wh / 2);
  // The face toward the area is local -z (yaw turns +z outward). A door at
  // one end of it, then 1-3 windows spread along the rest, all up in the
  // part of the wall that shows over the crest.
  const front = -bd / 2 - 0.06;
  const doorAt = (hash01(k, 12, salt + 13) < 0.5 ? -1 : 1) * (bw / 2 - 1.1);
  const door = new THREE.PlaneGeometry(0.9, 1.7);
  door.rotateY(Math.PI);
  door.translate(doorAt, wh / 2 - 0.3 - 0.85, front);
  place(door, HOUSE_DOOR, WHITE_TINT, base + wh / 2);
  // The windows share out the stretch of wall from the far corner to the door.
  const sd = Math.sign(doorAt);
  const from = -sd * (bw / 2 - 0.6);
  const to = doorAt - sd * 0.9;
  const nWin = Math.max(1, Math.min(1 + Math.floor(hash01(k, 13, salt + 14) * 2.999), Math.floor(Math.abs(to - from) / 1.1)));
  for (let i = 0; i < nWin; i++) {
    const w = new THREE.PlaneGeometry(0.7, 0.8);
    w.rotateY(Math.PI);
    w.translate(from + (to - from) * (i + 0.5) / nWin, wh / 2 - 0.7, front);
    place(w, HOUSE_WINDOW, WHITE_TINT, base + wh / 2);
    if (lit && (i === 0 || hash01(k, 20 + i, salt + 21) >= 0.2)) {
      const l = new THREE.PlaneGeometry(0.62, 0.72);
      l.rotateY(Math.PI);
      l.translate(from + (to - from) * (i + 0.5) / nWin, wh / 2 - 0.7, front - 0.04);
      l.rotateY(yaw);
      l.translate(x, base + wh / 2, z);
      lit.push(l);
    }
  }
  // The roof, with a little eave over the front and back walls.
  const rt = ROOF_TERRACOTTA[Math.floor(hash01(k, 10, salt + 11) * ROOF_TERRACOTTA.length)];
  place(roofPrism(bw + 0.2, bd + 0.4, rise), rt, WHITE_TINT, base + wh);
  // A short chimney on some, its top under the ridge + 0.4 m.
  if (hash01(k, 5, salt + 6) > 0.5) {
    const cx2 = (hash01(k, 8, salt + 9) - 0.5) * bw * 0.6;
    const ch = 0.6 * rise + 0.4;
    const c = new THREE.BoxGeometry(0.55, ch, 0.55);
    c.translate(cx2, 0, bd * 0.15);
    place(c, tone, wallTint, base + wh + 0.4 * rise + ch / 2);
  }
}

// The Woods' lit cottage windows: one hidden mesh, a child of the band, that
// render/dusk.js reveals at dusk (userData.duskWindow). Basic material, no fog
// and toneMapped:false, so the panes stay a warm yellow however far off. (On
// the composer path the output pass tone-maps the whole frame, sky and all, so
// they still agree.) Made
// wholly under its own uuid stream (the area's Math.random draw count is pinned).
export function houseLightsMesh(/** @type {THREE.BufferGeometry[]} */ geos, /** @type {number} */ rsalt) {
  return withLocalUuids(`band-houselights-${rsalt}`, () => {
    const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (geos.length > 1) for (const g of geos) g.dispose();
    geo.deleteAttribute('normal');
    geo.deleteAttribute('uv');
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: HOUSE_LIGHT, fog: false, toneMapped: false }));
    mesh.name = 'houseLights';
    mesh.userData = { duskWindow: true, noCast: true, noMerge: true };
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    return mesh;
  });
}
