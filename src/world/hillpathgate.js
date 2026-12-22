// THE LONG HILL: THE GATE, REBUILT (beauty pass, landmark and walls). The red post-and-beam gates are what this hill is known for and fill most of the walk view, so their build comes first.
// One geometry at unit height (hillpathstageb.js draws it instanced, 70 times, scaled in y by each gate's own height). What a real timber gate has, that the plain one did not:
//   the top beam sags between its ends and turns up at both tips, and is black on its underside and top (the dark cap and the dark under-beam of lacquered gates), red on its faces
//   the tie beam runs on past both posts (its ends stand out beyond them, as the joints do on a real gate)
//   a short upright strut between the tie beam and the top beam
//   the foot stones lose the face nobody sees (their underside, in the ground), so the rebuild costs 12 triangles a gate more than the old one (about 840 over the hill)
// Plain matte red, nothing written, no rope, no paper (the spec's R1 to R9). No random draw, nothing moves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';
import * as P from './hillpathplan.js';

const BLACK = 0x1a1512;

/** A tiny quad writer: every quad is two triangles with their own colour, turned to face `out`. */
export function quadMesh() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3();
  /** Corners as [x, y, z] in order round the quad; `out` is the direction the face looks; `hex` a colour, or four (one per corner) for a soft wash. */
  const quad = (/** @type {number[][]} */ p, /** @type {number | number[]} */ hex, /** @type {number[]} */ out) => {
    a.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
    b.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
    n.crossVectors(a, b);
    o.set(out[0], out[1], out[2]);
    const idx = n.dot(o) < 0 ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3];
    for (const i of idx) {
      pos.push(p[i][0], p[i][1], p[i][2]);
      c.setHex(Array.isArray(hex) ? hex[i] : hex);
      col.push(c.r, c.g, c.b);
    }
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  };
  return { quad, geometry, count: () => pos.length / 9 };
}

/** The top beam: three sections across (flat in the middle, a section rising to each tip), 24 triangles. Unit height; its middle at y 1. */
function topBeam(/** @type {ReturnType<typeof quadMesh>} */ q) {
  const X = [-1.9, -0.7, 0.7, 1.9], LIFT = [0.036, 0, 0, 0.036], hz = 0.13, top = 1.025, bot = 0.975;
  const RED = P.LOOK.red;
  for (let i = 0; i < 3; i++) {
    const x0 = X[i], x1 = X[i + 1], t0 = top + LIFT[i], t1 = top + LIFT[i + 1], b0 = bot + LIFT[i], b1 = bot + LIFT[i + 1];
    q.quad([[x0, b0, hz], [x1, b1, hz], [x1, t1, hz], [x0, t0, hz]], RED, [0, 0, 1]);
    q.quad([[x0, b0, -hz], [x1, b1, -hz], [x1, t1, -hz], [x0, t0, -hz]], RED, [0, 0, -1]);
    q.quad([[x0, t0, hz], [x1, t1, hz], [x1, t1, -hz], [x0, t0, -hz]], BLACK, [0, 1, 0]); // the dark cap
    q.quad([[x0, b0, hz], [x1, b1, hz], [x1, b1, -hz], [x0, b0, -hz]], BLACK, [0, -1, 0]); // the dark under-beam
  }
  for (const s of [-1, 1]) q.quad([[s * 1.9, bot + 0.036, hz], [s * 1.9, top + 0.036, hz], [s * 1.9, top + 0.036, -hz], [s * 1.9, bot + 0.036, -hz]], RED, [s, 0, 0]);
}

/** Stone is never one grey: each face of the foot stone has its own tone, and the damp green of the ground climbs its lower edge. Colour only, no triangle. */
function weather(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ cx) {
  const pos = g.attributes.position, col = g.attributes.color, moss = new THREE.Color(0x6f7c58), c = new THREE.Color();
  for (let t = 0; t < pos.count / 3; t++) {
    const tone = 1 + (((t >> 1) * 37 + (cx > 0 ? 11 : 0)) % 7 - 3) * 0.028;
    for (let k = 0; k < 3; k++) {
      const i = t * 3 + k, low = pos.getY(i) < 0.03 ? 0.5 : 0;
      c.setRGB(col.getX(i) * tone, col.getY(i) * tone, col.getZ(i) * tone).lerp(moss, low);
      col.setXYZ(i, c.r, c.g, c.b);
    }
  }
  return g;
}

/** One gate at unit height: two six-sided posts on foot stones (no underside), the sagging top beam, a tie beam that runs on past the posts and a strut between them. */
export function gateGeometry() {
  const off = P.POSTS.off, r = P.POSTS.r, parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (const sx of [-1, 1]) {
    parts.push(K.paint(K.place(new THREE.CylinderGeometry(r * 0.85, r, 1, 6, 1, true), sx * off, 0.5, 0), P.LOOK.red));
    const foot = new THREE.CylinderGeometry(r * 1.7, r * 2, 0.12, 6);
    foot.setIndex(Array.from(/** @type {THREE.BufferAttribute} */ (foot.index).array).slice(0, 54)); // the side and the top; the underside sits in the ground
    parts.push(weather(K.paint(K.place(foot, sx * off, 0.06, 0), P.LOOK.stone), sx * off));
  }
  const q = quadMesh();
  topBeam(q);
  const hz = 0.05, sx = 0.035, y0 = 0.82, y1 = 0.975; // the strut: a thin four-sided upright
  const R = P.LOOK.red;
  q.quad([[-sx, y0, hz], [sx, y0, hz], [sx, y1, hz], [-sx, y1, hz]], R, [0, 0, 1]);
  q.quad([[-sx, y0, -hz], [sx, y0, -hz], [sx, y1, -hz], [-sx, y1, -hz]], R, [0, 0, -1]);
  q.quad([[sx, y0, hz], [sx, y0, -hz], [sx, y1, -hz], [sx, y1, hz]], R, [1, 0, 0]);
  q.quad([[-sx, y0, hz], [-sx, y0, -hz], [-sx, y1, -hz], [-sx, y1, hz]], R, [-1, 0, 0]);
  parts.push(q.geometry());
  parts.push(K.paint(K.place(new THREE.BoxGeometry(2 * off + 0.3, 0.04, 0.12), 0, 0.8, 0), P.LOOK.red)); // the tie beam, its ends standing out past the posts
  const prepared = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const g = mergeGeometries(prepared);
  for (const p of parts) p.dispose();
  for (const p of prepared) p.dispose();
  return g;
}
