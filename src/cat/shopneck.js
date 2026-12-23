// The bigger shop's face, neck and collar pieces (2026-12-22; the rows are in src/shophook.js). Lazy: src/cat/shopkit.js
// loads this. Built with foundneck.js's own toolbox (NECK_KIT) at the found pieces' anchors (FaceAt, NeckAt, CollarAt in
// src/types/catfound.d.ts), so each sits where a found piece sits, on every breed, a kitten and Hagrid. Nothing here reads
// the clock or throws dice; no colour is emissive.
/** @import { FaceAt, NeckAt, CollarAt, CollarDress, PaintAt } from '../types/catfound.js' */ import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { NECK_KIT } from './foundneck.js';

const { colour, painted, paintedTorus, neckRing, onRing, fan, ringPoints, mixHex, kerchief } = NECK_KIT;
/** @typedef {THREE.BufferGeometry[]} Geos */

// ---- faces ------------------------------------------------------------------

// A lens's outline, centred, radius r: round, oval, a rounded square or a heart.
function outline(/** @type {string} */ kind, /** @type {number} */ r) {
  const s = new THREE.Shape();
  if (kind === 'heart') {
    s.moveTo(0, -r);
    s.bezierCurveTo(r * 0.6, -r * 0.45, r * 1.15, -r * 0.05, r * 0.95, r * 0.45);
    s.bezierCurveTo(r * 0.8, r * 0.95, r * 0.15, r * 0.95, 0, r * 0.5);
    s.bezierCurveTo(-r * 0.15, r * 0.95, -r * 0.8, r * 0.95, -r * 0.95, r * 0.45);
    s.bezierCurveTo(-r * 1.15, -r * 0.05, -r * 0.6, -r * 0.45, 0, -r);
  } else if (kind === 'square') {
    const w = r * 1.05, h = r * 0.85, c = r * 0.3;
    s.moveTo(-w + c, -h); s.lineTo(w - c, -h); s.quadraticCurveTo(w, -h, w, -h + c); s.lineTo(w, h - c); s.quadraticCurveTo(w, h, w - c, h);
    s.lineTo(-w + c, h); s.quadraticCurveTo(-w, h, -w, h - c); s.lineTo(-w, -h + c); s.quadraticCurveTo(-w, -h, -w + c, -h);
  } else s.absellipse(0, 0, kind === 'oval' ? r * 1.25 : r, kind === 'oval' ? r * 0.82 : r, 0, Math.PI * 2, false, 0);
  return s;
}
// A pair of specs: per side a rim (the outline with its inner outline cut out, lit on its front and top) round a lens
// painted lens(x, y) (its own frame, -z out), yawed to the cheek as the found glasses are, a bridge between; `strap` a
// band right round the head at the eyes; `more(side, put)` adds small pieces in a lens's frame. Rims (with bridge and
// strap) are one mesh, lenses another (two-sided).
/** @typedef {{ kind: string, r: number, w: number, rim: [number, number], lens: (x: number, y: number) => number, strap?: number, segs?: number, more?: (side: number, put: (g: THREE.BufferGeometry, onLens?: boolean) => void) => void }} SpecsLook */
const specs = (/** @type {SpecsLook} */ L) => (/** @type {THREE.Object3D} */ head, /** @type {FaceAt} */ { k, x, y, starZ, skull }) => {
  const rims = /** @type {Geos} */ ([]), lenses = /** @type {Geos} */ ([]), R = L.r * k, W = L.w * k, D = 0.011 * k;
  for (const side of [-1, 1]) {
    const at = (/** @type {THREE.BufferGeometry} */ g) => g.rotateY(-side * 0.4).translate(side * x, y, starZ);
    const shape = outline(L.kind, R);
    const segs = L.segs ?? 5;
    shape.holes.push(new THREE.Path(outline(L.kind, R - W).getPoints(segs).reverse()));
    const rim = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false, curveSegments: segs }).translate(0, 0, -D / 2).rotateY(Math.PI);
    rims.push(at(colour(rim, (px, py, pz) => (pz < -D * 0.4 ? mixHex(L.rim[1], L.rim[0], 0.55 + 0.45 * py / R) : L.rim[1]))));
    const lens = new THREE.ShapeGeometry(outline(L.kind, R - W * 0.5), segs).rotateY(Math.PI).translate(0, 0, -0.002 * k);
    lenses.push(at(colour(lens, (px, py) => L.lens(px / R, py / R))));
    L.more?.(side, (g, onLens = false) => (onLens ? lenses : rims).push(at(g)));
  }
  rims.push(colour(new THREE.TorusGeometry(0.018 * k, 0.005 * k, 3, 6, 2.2).rotateZ((Math.PI - 2.2) / 2).translate(0, y - 0.004 * k, starZ + 0.004), L.rim[1]));
  if (L.strap) rims.push(colour(new THREE.TorusGeometry(1, 0.013 * k, 3, 14).rotateX(Math.PI / 2).scale(skull[0] * 1.05, 1.4, skull[2] * 1.05).translate(0, y, 0), (px, py) => (py > y ? mixHex(/** @type {number} */ (L.strap), 0xffffff, 0.15) : /** @type {number} */ (L.strap))));
  for (const [list, side] of /** @type {[Geos, THREE.Side][]} */ ([[rims, THREE.FrontSide], [lenses, THREE.DoubleSide]])) {
    head.add(new THREE.Mesh(mergeGeometries(list), litMaterial(0xffffff, { vertexColors: true, roughness: list === lenses ? 0.35 : 0.6, side })));
  }
};
const dot = (/** @type {number} */ r, /** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ hex) => colour(new THREE.CircleGeometry(r, 6).rotateY(Math.PI).translate(px, py, -0.004), hex);

export const SHOP_FACES = Object.freeze({
  // Peak Goggles (250): wide oval snow goggles, a charcoal rim lit grey, a mirrored lens sky-blue to violet with a white
  // glint, and a thick orange strap round the head.
  peakgoggles: specs({ kind: 'oval', r: 0.06, w: 0.013, rim: [0x8a919e, 0x2e333c], strap: 0xe8742a,
    lens: (u, v) => (u * 0.6 + v > 0.55 && u * 0.6 + v < 0.75 ? 0xf2f8ff : mixHex(0x6a4ac8, 0x6ec8f2, 0.5 + v * 0.6)),
  }),
  // Comet Specs (120): round silver specs, deep-blue lenses dusted with white stars, a tiny gold comet on each outer rim.
  cometspecs: specs({ kind: 'round', r: 0.05, w: 0.011, rim: [0xf0f2f8, 0x8a90a0],
    lens: (u, v) => mixHex(0x1c2458, 0x3a4c9a, 0.5 + v * 0.5),
    more: (side, put) => {
      for (const [px, py] of [[-0.018, 0.016], [0.014, -0.012], [0.006, 0.026], [-0.01, -0.024]]) put(dot(0.004, px, py, 0xffffff), true);
      put(colour(new THREE.SphereGeometry(0.009, 5, 3).translate(side * 0.05, 0.04, -0.006), 0xf6c838));
      put(colour(new THREE.ConeGeometry(0.006, 0.03, 4).rotateZ(side * -2.2).translate(side * 0.062, 0.05, -0.006), 0xffe890));
    },
  }),
  // Tune Specs (120): bold rounded-square specs, plum rims lit pink, pale lilac lenses, a gold note at each outer corner.
  tunespecs: specs({ kind: 'square', r: 0.052, w: 0.014, segs: 2, rim: [0xd87ac0, 0x5a2a6a],
    lens: (u, v) => (u - v > 0.5 && u - v < 0.75 ? 0xffffff : mixHex(0xd6c8f0, 0xf2ecff, 0.5 + v * 0.5)),
    more: (side, put) => {
      put(colour(new THREE.SphereGeometry(0.008, 5, 3).scale(1.3, 1, 0.6).translate(side * 0.056, -0.044, -0.008), 0xf2c14e));
      put(colour(new THREE.BoxGeometry(0.0035, 0.026, 0.004).translate(side * 0.056 + 0.008, -0.032, -0.008), 0xf2c14e));
    },
  }),
  // Heart Specs (60): little heart specs, mint rims with pink dots, strawberry lenses lighter at the top.
  candyhearts: specs({ kind: 'heart', r: 0.05, w: 0.012, segs: 4, rim: [0xb8f2dc, 0x4aa88a],
    lens: (u, v) => mixHex(0xe84a7a, 0xffa8c8, 0.45 + v * 0.55),
    more: (side, put) => {
      for (const a of [0.5, 1.6, 2.6, 3.7, 5.3]) put(dot(0.0045, Math.cos(a) * 0.046, Math.sin(a) * 0.04, 0xff7ab0));
    },
  }),
});

// ---- necks ------------------------------------------------------------------

// Harbour Scarf (120): a chunky knitted scarf in navy and white stripes, ribbed, and two short striped tails hanging down
// the chest, red fringe at their ends.
/** @param {THREE.Object3D} head @param {NeckAt} a */ function harbourscarf(head, a) {
  const { k } = a, tube = 0.026 * k, R = a.ringR + 0.006 * k;
  const stripe = (/** @type {number} */ t) => (((t * 6) | 0) % 2 ? 0xf4f4f0 : 0x22386e);
  const tails = [-1, 1].map((s) => {
    const parts = [colour(new THREE.BoxGeometry(0.046 * k, 0.085 * k, 0.014 * k, 2, 6, 1).translate(0, -0.042 * k, 0), (px, py) => stripe(-py / (0.085 * k) * 1.5 + 0.01))];
    for (let i = 0; i < 4; i++) parts.push(colour(new THREE.ConeGeometry(0.005 * k, 0.018 * k, 3).rotateZ(Math.PI).translate((-0.016 + i * 0.011) * k, -0.093 * k, 0), 0xd8403a));
    return onRing(mergeGeometries(parts).rotateZ(s * 0.12), -Math.PI / 2 + s * 0.42, R + tube * 0.7, tube * 0.4);
  });
  neckRing(head, a, paintedTorus(R, tube, 6, 20, (u, v) => ((((u * 20) / Math.PI) | 0) % 4 < 2 ? 0x22386e : 0xf4f4f0)), painted({ roughness: 0.95 }), tails, { roughness: 0.95 });
}
// Peak Snood (250): a deep cable-knit snood in oatmeal, two rolled rows round the neck, the top one ridged with cables, a
// little green pine-tree patch at the front.
/** @param {THREE.Object3D} head @param {NeckAt} a */ function peaksnood(head, a) {
  const { k } = a, tube = 0.028 * k, R = a.ringR + 0.008 * k;
  const knit = (/** @type {number} */ u, /** @type {number} */ v) => (Math.cos(u * 12 + Math.sin(v * 2) * 1.5) > 0.3 ? 0xf2e6cc : 0xcab894);
  const lower = paintedTorus(R + 0.004 * k, tube * 0.9, 5, 16, (u, v) => mixHex(0xcab894, 0xe8dcc0, 0.5 + 0.5 * Math.cos(v))).translate(0, 0, tube * 1.4);
  const tree = fan([[0, 0.03 * k], [0.02 * k, -0.002 * k], [0.008 * k, 0], [0.016 * k, -0.02 * k], [-0.016 * k, -0.02 * k], [-0.008 * k, 0], [-0.02 * k, -0.002 * k], [0, 0.03 * k]], 0x2f7a4a, [0, 0.002 * k], 0.002 * k, null, 0x4aa864);
  neckRing(head, a, paintedTorus(R, tube, 6, 20, knit), painted({ roughness: 0.95 }), [colour(lower, (px, py, pz) => (Math.sin(Math.atan2(py, px) * 12) > 0 ? 0xe2d4b4 : 0xcab894)), onRing(tree, -Math.PI / 2, R + tube * 1.05, tube * 0.6)], { roughness: 0.95 });
}
// Garden Leaf Scarf (60): a green twine ring with twelve leaves round it, two greens in turn, each with a pale vein, and a
// red ladybird with black spots sitting on the front leaf.
/** @param {THREE.Object3D} head @param {NeckAt} a */ function gardenleaf(head, a) {
  const { k } = a, tube = 0.008 * k, R = a.ringR + 0.012 * k, kids = /** @type {Geos} */ ([]);
  for (let i = 0; i < 12; i++) {
    const L = (i % 3 === 0 ? 0.05 : 0.04) * k, W = L * 0.42, dark = i % 2 ? 0x3f8a3a : 0x5aaa48;
    const leaf = fan([[0, 0], [W, -L * 0.35], [W * 0.7, -L * 0.75], [0, -L], [-W * 0.7, -L * 0.75], [-W, -L * 0.35], [0, 0]], dark, [0, -L * 0.45], 0.004 * k, null, mixHex(dark, 0xe8f2b0, 0.45));
    kids.push(onRing(leaf.rotateZ(i % 2 ? 0.25 : -0.25), (i / 12) * Math.PI * 2 - Math.PI / 2, R + tube, 0.002 * k));
  }
  const bug = mergeGeometries([colour(new THREE.SphereGeometry(0.011 * k, 6, 4).scale(1, 1.2, 0.6), (px, py) => (Math.abs(px) < 0.0012 * k ? 0x1a1a1a : Math.hypot(Math.abs(px) - 0.005 * k, py) < 0.003 * k ? 0x1a1a1a : 0xd83a2a)), colour(new THREE.SphereGeometry(0.006 * k, 5, 3).translate(0, 0.012 * k, 0), 0x1a1a1a)]);
  kids.push(onRing(bug.translate(0, -0.02 * k, 0.007 * k), -Math.PI / 2, R + tube));
  neckRing(head, a, paintedTorus(R, tube, 4, 16, (u) => ((((u * 16) / Math.PI) | 0) % 2 ? 0x4a7a2a : 0x6a9a3a)), painted(), kids);
}
// Castle Cowl (500): a pleated ruff of cream linen, its scalloped pleats edged gold, standing out from a deep-red velvet
// band, a gold button at the front.
/** @param {THREE.Object3D} head @param {NeckAt} a */ function castlecowl(head, a) {
  const { k } = a, tube = 0.016 * k, R = a.ringR + 0.006 * k, kids = /** @type {Geos} */ ([]);
  for (let i = 0; i < 18; i++) {
    const pleat = fan(ringPoints(6, 0.026 * k, 0.026 * k, Math.PI * 1.1, Math.PI * 1.9), 0xfbf4e2, [0, 0], 0.006 * k, (j) => (j === 0 || j === 6 ? 0xd8b04a : 0xfbf4e2), 0xe8dcc0);
    kids.push(onRing(pleat.translate(0, 0.004 * k, 0).rotateX(-0.5), (i / 18) * Math.PI * 2, R + tube * 0.6, -tube * 0.2));
  }
  kids.push(onRing(colour(new THREE.SphereGeometry(0.011 * k, 6, 4).scale(1, 1, 0.6), (px, py) => (py > 0 ? 0xffe27a : 0xc89a2a)), -Math.PI / 2, R + tube, tube * 0.3));
  neckRing(head, a, paintedTorus(R, tube, 6, 18, (u, v) => mixHex(0x6a1426, 0xb02a44, 0.5 + 0.5 * Math.cos(v))), painted({ roughness: 0.85 }), kids);
}
// Tune Bow (250): a slim purple band and a big bow tie at the throat, purple with white dots, a darker knot.
/** @param {THREE.Object3D} head @param {NeckAt} a */ function tunebow(head, a) {
  const { k } = a, tube = 0.008 * k, R = a.ringR + 0.006 * k, w = 0.062 * k, h = 0.044 * k;
  const spots = (/** @type {number} */ px, /** @type {number} */ py) => (Math.hypot(((px / k) * 160) % 2 - 1, ((py / k) * 160) % 2 - 1) < 0.45 ? 0xffffff : 0x7a3ab8);
  const wings = [-1, 1].map((s) => fan([[s * 0.004 * k, 0], [s * w, h], [s * w * 1.08, 0], [s * w, -h], [s * 0.004 * k, 0]], 0x7a3ab8, [s * w * 0.5, 0], 0.012 * k).translate(0, 0, 0));
  const bow = mergeGeometries([...wings.map((g) => colour(g, spots)), ...wings.map((g) => colour(g.clone().scale(1, 1, -0.4), 0x5a2a8a)), colour(new THREE.SphereGeometry(0.011 * k, 6, 4).scale(1, 1.2, 0.8), 0x4a1a78)]);
  neckRing(head, a, paintedTorus(R, tube, 4, 14, () => 0x6a2aa8), painted(), [onRing(bow.translate(0, -0.006 * k, 0.008 * k), -Math.PI / 2, R + tube)]);
}

export const SHOP_NECKS = Object.freeze({
  harbourscarf,
  peaksnood,
  gardenleaf,
  // Baker's Kerchief (120): blue and white gingham, a blue band, tied at the throat.
  bakerkerchief: kerchief('bakerkerchief', { cloth: [0xfaf7f0, 0x9cc0e8, 0x3f74c0], band: [0x3f74c0, 0xfaf7f0], knot: [0x2f5aa0, 0x4f84d0] }),
  castlecowl,
  tunebow,
});

// ---- collars ----------------------------------------------------------------

// A collar's dress: the band painted band(u, v) (u round the ring, v round its tube), and one charm at the throat, the
// pieces parts(u) facing -z (u the charm's unit), hung from a small ring.
/** @param {(u: number, v: number) => number} band @param {(u: number) => Geos} parts @param {number} loop @returns {CollarDress} */ const dress = (band, parts, loop) => (group, ring, { ringR, tubeR, charmPos }) => {
  ring.geometry = paintedTorus(ringR, tubeR, 6, 16, band);
  ring.material = painted();
  const u = tubeR * 1.25, piece = new THREE.Mesh(mergeGeometries([...parts(u), colour(new THREE.TorusGeometry(0.22 * u, 0.06 * u, 3, 6).translate(0, 0.85 * u, 0), loop)]), painted());
  piece.position.copy(charmPos);
  group.add(piece);
};
const piped = (/** @type {number} */ body, /** @type {number} */ edge) => (/** @type {number} */ u, /** @type {number} */ v) => (Math.abs(Math.sin(v)) > 0.85 ? edge : body);
const twist = (/** @type {number} */ c0, /** @type {number} */ c1) => (/** @type {number} */ u, /** @type {number} */ v) => (Math.cos(2 * v - 10 * u) > 0 ? c0 : c1);
const disc = (/** @type {number} */ r, /** @type {number} */ d, /** @type {number | PaintAt} */ hex, segs = 12) => colour(new THREE.CylinderGeometry(r, r, d, segs, 1).rotateX(Math.PI / 2), hex);
const ball = (/** @type {number} */ r, /** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz, /** @type {number | PaintAt} */ hex) => colour(new THREE.SphereGeometry(r, 6, 4).translate(px, py, pz), hex);
const star = (/** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ middle) => fan(ringPoints(10, r, r * 0.45, Math.PI / 2, Math.PI * 2.5), hex, [0, 0], r * 0.3, null, middle).rotateY(Math.PI);
const GOLD = 0xf2c14e, BRASS = 0xd9a63a;

const COLLARS = /** @type {Record<string, [number, (u: number, v: number) => number, (u: number) => Geos]>} */ ({
  // Harbour Rope (60): a twisted rope band, sand and brown, and a little brass ship's wheel: a rim, eight spokes, a hub.
  harbourrope: [0xc89a58, twist(0xd8aa68, 0x8a6234), (u) => [
    colour(new THREE.TorusGeometry(0.5 * u, 0.09 * u, 3, 12), BRASS),
    ...[0, 1, 2, 3].map((i) => colour(new THREE.CylinderGeometry(0.05 * u, 0.05 * u, 1.3 * u, 4).rotateZ((i * Math.PI) / 4), (px, py, pz) => (Math.hypot(px, py) > 0.55 * u ? 0x8a5a2a : BRASS))),
    disc(0.15 * u, 0.16 * u, 0xf2cf6a, 8),
  ]],
  // Peak Cord (60): a braided red and white cord, and a round enamel badge: a grey mountain with a snowy top on sky blue.
  peakcord: [0xd83a3a, twist(0xd83a3a, 0xf4f4f0), (u) => [
    disc(0.55 * u, 0.12 * u, (px, py, pz) => (Math.hypot(px, py) > 0.47 * u ? 0xe8e8ee : 0x7ab8e8)),
    fan([[-0.42 * u, -0.22 * u], [0, 0.32 * u], [0.42 * u, -0.22 * u]], 0x6a7484, [0, 0], 0, (i) => (i === 1 ? 0xffffff : 0x6a7484)).rotateY(Math.PI).translate(0, 0, -0.07 * u),
  ]],
  // Star Tag (60): a midnight band piped gold, and a gold star with a comet's tail of three beads trailing up and away.
  cometstar: [0x1c2458, piped(0x1c2458, GOLD), (u) => [
    star(0.6 * u, 0xffd23a, 0xfff3b0),
    ...[1, 2, 3].map((i) => ball((0.16 - i * 0.03) * u, (0.35 + i * 0.28) * u, (0.3 + i * 0.2) * u, 0, i === 1 ? 0xffe890 : 0xbfe4ff)),
  ]],
  // Garden Daisy (60): a leaf-green band, and one big daisy: ten white petals round a domed gold middle.
  gardendaisy: [0x4f9a4a, piped(0x4f9a4a, 0xcfe8a8), (u) => [
    ...Array.from({ length: 10 }, (_, i) => colour(new THREE.SphereGeometry(0.2 * u, 4, 3).scale(0.55, 1.5, 0.25).translate(0, 0.42 * u, 0).rotateZ((i * Math.PI) / 5), i % 2 ? 0xfdfdf8 : 0xf2ece8)),
    colour(new THREE.SphereGeometry(0.22 * u, 6, 4).scale(1, 1, 0.6).translate(0, 0, -0.08 * u), (px, py) => (py > 0.05 * u ? 0xffd040 : 0xe8a420)),
  ]],
  // Baker's Bow (60): a cream band, and a red and white gingham bow, its knot red.
  bakerbow: [0xf8f0dc, piped(0xf8f0dc, 0xd84040), (u) => {
    const check = (/** @type {number} */ px, /** @type {number} */ py) => [0xfaf6ee, 0xec9a9a, 0xd23a3a][(Math.floor(px / (0.16 * u) + 8) & 1) + (Math.floor(py / (0.16 * u) + 8) & 1)];
    return [
      ...[-1, 1].map((s) => colour(new THREE.SphereGeometry(0.36 * u, 7, 5).scale(1.5, 0.95, 0.45).translate(s * 0.48 * u, 0.15 * u, 0), check)),
      ...[-1, 1].map((s) => colour(new THREE.BoxGeometry(0.24 * u, 0.7 * u, 0.08 * u, 1, 3, 1).rotateZ(s * 0.35).translate(s * 0.26 * u, -0.38 * u, 0), check)),
      ball(0.2 * u, 0, 0.15 * u, -0.1 * u, 0xc8303a),
    ];
  }],
  // Castle Crest (120): a royal-blue band piped gold, and an oval crest: a gold rim, a red field, a small gold tower on it.
  castlecrest: [0x2a3c8a, piped(0x2a3c8a, GOLD), (u) => [
    colour(new THREE.CylinderGeometry(0.5 * u, 0.5 * u, 0.14 * u, 12, 1).rotateX(Math.PI / 2).scale(0.85, 1.1, 1), (px, py) => (Math.hypot(px / 0.85, py / 1.1) > 0.42 * u ? GOLD : 0xb8283a)),
    colour(new THREE.BoxGeometry(0.3 * u, 0.42 * u, 0.06 * u).translate(0, -0.05 * u, -0.09 * u), 0xffd860),
    ...[-1, 0, 1].map((s) => colour(new THREE.BoxGeometry(0.08 * u, 0.1 * u, 0.06 * u).translate(s * 0.11 * u, 0.2 * u, -0.09 * u), 0xffd860)),
    colour(new THREE.BoxGeometry(0.1 * u, 0.14 * u, 0.02 * u).translate(0, -0.18 * u, -0.125 * u), 0x5a2a1a),
  ]],
  // Music Note Tag (60): a black band piped silver, and a gold quaver: a slanted round head, a stem, a curling flag.
  tunenote: [0x1e1e24, piped(0x1e1e24, 0xc8ccd4), (u) => [
    colour(new THREE.SphereGeometry(0.28 * u, 6, 4).scale(1.3, 0.95, 0.55).rotateZ(0.4).translate(-0.14 * u, -0.38 * u, 0), (px, py) => (py > -0.3 * u ? 0xffe27a : GOLD)),
    colour(new THREE.BoxGeometry(0.08 * u, 0.95 * u, 0.08 * u).translate(0.16 * u, 0.06 * u, 0), GOLD),
    colour(new THREE.TorusGeometry(0.24 * u, 0.06 * u, 3, 6, Math.PI * 0.9).rotateZ(-Math.PI * 0.35).translate(0.36 * u, 0.36 * u, 0), GOLD),
  ]],
  // Lolly Charm (60): a pink and white twisted band, and a swirled lollipop: a pink and white spiral disc on a white stick.
  candylolly: [0xf28ab8, twist(0xf28ab8, 0xfdf4f8), (u) => [
    colour(new THREE.RingGeometry(0.04 * u, 0.5 * u, 16, 3).rotateY(Math.PI).translate(0, 0.1 * u, -0.06 * u), (px, py) => ((Math.floor(((Math.atan2(py - 0.1 * u, px) / Math.PI) + Math.hypot(px, py - 0.1 * u) / (0.18 * u)) * 2) & 1) ? 0xf25ca0 : 0xfff0f6)),
    disc(0.5 * u, 0.1 * u, 0xf8a8cc, 14),
    colour(new THREE.CylinderGeometry(0.05 * u, 0.05 * u, 0.6 * u, 4).translate(0, -0.6 * u, 0), 0xf8f8f8),
  ]],
});
export const SHOP_COLLARS = Object.freeze(Object.fromEntries(Object.entries(COLLARS).map(([id, [ring, band, parts]]) => [id, Object.freeze({ ring, charmed: true, dress: dress(band, parts, ring === 0x1e1e24 ? 0xc8ccd4 : GOLD) })])));
