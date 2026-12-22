// =============================================================================
// THE SEASIDE'S GULL: one smooth herring gull, used by every Seaside gull (the flock in seasidegulls.js, the walk's ground gulls in seasidelife.js, the
// job's thief and gliders in jobs/places/seasideacts.js, the raft story's gull). Plain data and no import, so the lazy chunks that share it stay apart
// from start-up: whoever draws it hands in THREE (the jobs chunk gets its own handed in).
//
// It faces +z with its feet at y 0, about 0.4 tall, 0.67 long and 1.17 across the open wings. Each piece is indexed (smooth shading) and closed, wound
// outward. The two wings carry two shapes with the same vertices, open and folded along the body, and gullBlend() moves between them.
// =============================================================================

export const GULL_COLOURS = Object.freeze({ white: 0xf6f4ef, grey: 0xa9b0b9, black: 0x22252a, yellow: 0xf2b522, red: 0xd9322b, orange: 0xf08a24, dark: 0x1b1b1d });
const C = GULL_COLOURS;
/** The joint of each piece, in the gull's frame. */
export const GULL_JOINTS = Object.freeze({
  body: [0, 0.23, 0], head: [0, 0.29, 0.14], wingR: [0.085, 0.3, 0.03], wingL: [-0.085, 0.3, 0.03], legR: [0.04, 0.16, 0], legL: [-0.04, 0.16, 0],
});

/** @typedef {'body' | 'head' | 'wingR' | 'wingL' | 'legR' | 'legL'} GullPartName */
/** @typedef {{ pos: number[], hex: number[], index: number[] }} Mesh0 */
/** @typedef {{ name: GullPartName, pos: Float32Array, nor: Float32Array, hex: number[], index: number[], shut?: { pos: Float32Array, nor: Float32Array } }} GullPiece */
/** @typedef {{ z: number, y: number, rx: number, ry: number }} Ring */

// vertex normals of an indexed mesh (area weighted)
export function normals(/** @type {number[]} */ p, /** @type {number[]} */ index) {
  const n = new Float32Array(p.length);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { n[i] += x; n[i + 1] += y; n[i + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
  }
  return n;
}
// turn the triangles round when the solid is inside out
export function outward(/** @type {Mesh0} */ m) {
  const p = m.pos; let vol = 0;
  for (let t = 0; t < m.index.length; t += 3) {
    const [a, b, c] = [m.index[t] * 3, m.index[t + 1] * 3, m.index[t + 2] * 3];
    vol += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  if (vol < 0) flip(m.index);
  return m;
}
export function flip(/** @type {number[]} */ index) {
  for (let t = 0; t < index.length; t += 3) { const k = index[t + 1]; index[t + 1] = index[t + 2]; index[t + 2] = k; }
}
export const empty = () => /** @type {Mesh0} */ ({ pos: [], hex: [], index: [] });
export function join(/** @type {Mesh0} */ into, /** @type {Mesh0} */ m) {
  const base = into.pos.length / 3;
  into.pos.push(...m.pos); into.hex.push(...m.hex);
  for (const i of m.index) into.index.push(base + i);
  return into;
}
// A smooth tube through `rings` (each an ellipse in the x/y plane at its z), closed at both ends. x0 moves it sideways.
function loft(/** @type {Ring[]} */ rings, /** @type {number} */ sides, /** @type {number | ((x: number, y: number, z: number, ring: Ring) => number)} */ colour, x0 = 0) {
  const m = empty();
  const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Ring} */ r) => { m.pos.push(x + x0, y, z); m.hex.push(typeof colour === 'number' ? colour : colour(x, y, z, r)); };
  for (const r of rings) {
    for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; put(Math.sin(a) * r.rx, r.y + Math.cos(a) * r.ry, r.z, r); }
  }
  for (let k = 0; k + 1 < rings.length; k++) {
    for (let i = 0; i < sides; i++) {
      const a = k * sides + i, b = k * sides + ((i + 1) % sides), c = a + sides, d = b + sides;
      m.index.push(a, b, c, b, d, c);
    }
  }
  const last = rings.length - 1;
  for (const [k, end] of [[0, rings[0]], [last, rings[last]]]) {
    const at = m.pos.length / 3, ring = /** @type {Ring} */ (end);
    put(0, ring.y, ring.z, ring);
    for (let i = 0; i < sides; i++) {
      const a = /** @type {number} */ (k) * sides + i, b = /** @type {number} */ (k) * sides + ((i + 1) % sides);
      if (k === 0) m.index.push(at, b, a); else m.index.push(at, a, b);
    }
  }
  return outward(m);
}
const rings = (/** @type {number[][]} */ list) => list.map(([z, y, rx, ry]) => ({ z, y, rx, ry }));
// a ball (or egg), as a loft
function ball(/** @type {number[]} */ at, /** @type {number[]} */ r, /** @type {number} */ colour, sides = 8, steps = 6) {
  const list = [];
  for (let i = 1; i < steps; i++) { const a = (i / steps) * Math.PI; list.push({ z: at[2] - Math.cos(a) * r[2], y: at[1], rx: Math.sin(a) * r[0], ry: Math.sin(a) * r[1] }); }
  return loft(list, sides, colour, at[0]);
}

// THE BODY: a teardrop, round at the breast and drawn out to a flat tail; a grey saddle on its back
const BODY = rings([
  [-0.292, 0.25, 0.026, 0.004], [-0.262, 0.25, 0.048, 0.01], [-0.2, 0.246, 0.044, 0.028], [-0.14, 0.24, 0.063, 0.053], [-0.07, 0.232, 0.087, 0.081],
  [0, 0.23, 0.101, 0.097], [0.065, 0.234, 0.098, 0.098], [0.12, 0.244, 0.08, 0.08], [0.157, 0.25, 0.05, 0.052], [0.175, 0.253, 0.016, 0.018],
]);
const bodyColour = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Ring} */ r) => (z > -0.18 && z < 0.1 && y > r.y + 0.55 * r.ry ? C.grey : C.white);
// the body's ellipse at z (for the folded wing to lie on)
function bodyAt(/** @type {number} */ z) {
  let i = 1;
  while (i < BODY.length - 1 && BODY[i].z < z) i++;
  const a = BODY[i - 1], b = BODY[i], k = Math.min(1, Math.max(0, (z - a.z) / (b.z - a.z)));
  return { y: a.y + (b.y - a.y) * k, rx: a.rx + (b.rx - a.rx) * k, ry: a.ry + (b.ry - a.ry) * k };
}

function headMesh(/** @type {boolean} */ far) {
  if (far) return join(ball([0, 0.345, 0.178], [0.062, 0.06, 0.074], C.white, 8, 6), loft(rings([[0.23, 0.338, 0.021, 0.023], [0.29, 0.335, 0.012, 0.015], [0.334, 0.317, 0.003, 0.005]]), 5, C.yellow));
  const m = loft(rings([[0.085, 0.262, 0.052, 0.056], [0.125, 0.29, 0.05, 0.05], [0.153, 0.318, 0.05, 0.051], [0.174, 0.34, 0.046, 0.045]]), 8, C.white);
  join(m, ball([0, 0.345, 0.18], [0.059, 0.057, 0.068], C.white, 10, 8));
  // the beak: stout, curving down to a hooked tip, with the red spot under it
  join(m, loft(rings([[0.23, 0.338, 0.021, 0.023], [0.265, 0.337, 0.015, 0.018], [0.3, 0.335, 0.011, 0.014], [0.322, 0.329, 0.009, 0.012], [0.334, 0.317, 0.003, 0.005]]), 7, C.yellow));
  join(m, ball([0, 0.322, 0.299], [0.0105, 0.0075, 0.015], C.red, 6, 4));
  for (const s of [-1, 1]) join(m, ball([s * 0.0488, 0.358, 0.209], [0.0075, 0.0088, 0.0088], C.dark, 6, 4));
  return m;
}

// a thin leg with a small joint, and a webbed foot of three toes
function legMesh(/** @type {number} */ s) {
  // (a tube standing on y: lofted along z, then turned up)
  const m = loft(rings([[0.01, 0, 0.0065, 0.0065], [0.055, 0.001, 0.0065, 0.0065], [0.085, -0.008, 0.01, 0.01], [0.17, 0.002, 0.013, 0.013]]), 5, C.orange);
  for (let i = 0; i < m.pos.length; i += 3) { const y = m.pos[i + 1], z = m.pos[i + 2]; m.pos[i] += s * 0.04; m.pos[i + 1] = z; m.pos[i + 2] = y; }
  outward(m);
  const web = [[0, -0.014], [0.016, 0.006], [0.034, 0.045], [0.014, 0.037], [0, 0.062], [-0.014, 0.037], [-0.034, 0.045], [-0.016, 0.006]];
  const foot = empty();
  const n = web.length;
  for (const [x, z] of web) { foot.pos.push(s * 0.04 + x, 0, z); foot.hex.push(C.orange); }
  foot.pos.push(s * 0.04, 0.014, 0.006); foot.hex.push(C.orange); // the instep
  foot.pos.push(s * 0.04, 0, 0.012); foot.hex.push(C.orange); // the sole
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; foot.index.push(n, i, j, n + 1, j, i); }
  return join(m, outward(foot));
}

// THE WINGS: stations from shoulder to tip, each [u (0 shoulder, 1 tip), leading z, trailing z (open, from the shoulder), the folded station's z (body frame), its two angles from the top of the back, colour]
const WING = [
  [0, 0.062, -0.112, 0.1, 1.5, 0.55, C.grey], [0.2, 0.088, -0.128, 0.045, 1.75, 0.3, C.grey], [0.42, 0.096, -0.128, -0.04, 1.8, 0.2, C.grey],
  [0.62, 0.06, -0.125, -0.13, 1.6, 0.15, C.grey], [0.7, 0.042, -0.122, -0.17, 1.45, 0.14, C.grey], [0.74, 0.033, -0.121, -0.195, 1.35, 0.13, C.black],
  [0.9, -0.025, -0.115, -0.28, 0.9, 0.12, C.black], [1, -0.083, -0.103, -0.35, 0.35, 0.1, C.black],
];
const SPAN = 0.5; // shoulder to tip
const CHORD = 4; // vertices from leading to trailing edge
// one side's wing: top sheet and under sheet over the same stations. -> { open, shut }, the same vertices in each
function wingMeshes(/** @type {number} */ s, /** @type {boolean} */ far) {
  const stations = far ? [0, 2, 4, 5, 7].map((i) => WING[i]) : WING, chord = far ? 3 : CHORD;
  const open = empty(), shut = empty();
  const [jx, jy, jz] = GULL_JOINTS.wingR;
  for (const under of [false, true]) {
    const base = open.pos.length / 3;
    for (const [u, lead, trail, z, a0, a1, colour] of stations) {
      for (let j = 0; j < chord; j++) {
        const v = j / (chord - 1), arch = Math.sin(Math.PI * v);
        // open: an arched blade, thick at its leading half, white along the back edge inside the tip
        const th = under ? 0 : 0.016 * arch * (1 - 0.8 * u);
        open.pos.push(s * (jx - 0.02 * (1 - u) + u * SPAN), jy + 0.034 * Math.sin(Math.PI * u * 0.85) - 0.006 * u + 0.008 * arch + th, jz + lead + (trail - lead) * v);
        // folded: wrapped on the body's side and back, the tips crossing past the tail
        const w = z - 0.035 * (v - 0.5) * (u < 0.9 ? 1 : 0), b = bodyAt(w), ang = a0 + (a1 - a0) * v;
        const out = (under ? 0.002 : 0.006 + 0.009 * arch) + 0.002 * u;
        const tail = Math.min(1, Math.max(0, (-0.14 - w) / 0.2));
        shut.pos.push(
          s * Math.max(0.006, Math.sin(ang) * (b.rx + out) * (1 - 0.35 * tail)),
          b.y + Math.cos(ang) * (b.ry + out) + 0.022 * tail,
          w,
        );
        const hex = colour === C.grey && (under || (j === chord - 1 && u > 0.1)) ? C.white : colour; // pale underneath
        open.hex.push(hex); shut.hex.push(hex);
      }
    }
    for (let i = 0; i + 1 < stations.length; i++) {
      for (let j = 0; j + 1 < chord; j++) {
        const a = base + i * chord + j, b = a + chord, c = a + 1, d = b + 1;
        const quad = [a, b, c, b, d, c];
        if ((s < 0) !== under) flip(quad);
        open.index.push(...quad);
      }
    }
  }
  shut.index = open.index;
  return { open, shut };
}

const piece = (/** @type {GullPartName} */ name, /** @type {Mesh0} */ m) => /** @type {GullPiece} */ ({ name, pos: new Float32Array(m.pos), nor: normals(m.pos, m.index), hex: m.hex, index: m.index });
/**
 * The gull's pieces. The wings' pos/nor are open; piece.shut is the folded shape. `far`: far fewer triangles, for a gull only seen from a way off.
 * @returns {GullPiece[]}
 */
export function gullPieces({ far = false } = {}) {
  const wing = (/** @type {GullPartName} */ name, /** @type {number} */ s) => {
    const { open, shut } = wingMeshes(s, far);
    return { ...piece(name, open), shut: { pos: new Float32Array(shut.pos), nor: normals(shut.pos, shut.index) } };
  };
  return [
    piece('body', far ? loft(BODY.filter((_, i) => i % 3 !== 1), 8, bodyColour) : loft(BODY, 12, bodyColour)), piece('head', headMesh(far)),
    wing('wingR', 1), wing('wingL', -1), piece('legR', legMesh(1)), piece('legL', legMesh(-1)),
  ];
}

/**
 * Write the wing's positions and normals, `fold` 0 open .. 1 folded, into `pos` and `nor` from vertex `at`. `turn` and `origin` as in gullGeometry().
 * @param {GullPiece} w @param {number} fold @param {Float32Array} pos @param {Float32Array} nor
 */
export function gullBlend(w, fold, pos, nor, at = 0, { turn = false, origin = [0, 0, 0] } = {}) {
  const shut = /** @type {NonNullable<GullPiece['shut']>} */ (w.shut), s = turn ? -1 : 1;
  for (let i = 0, o = at * 3; i < w.pos.length; i++, o++) {
    const k = i % 3 === 1 ? 1 : s;
    pos[o] = k * (w.pos[i] + (shut.pos[i] - w.pos[i]) * fold - origin[i % 3]);
    nor[o] = k * (w.nor[i] + (shut.nor[i] - w.nor[i]) * fold);
  }
}

/**
 * Pieces as one BufferGeometry (indexed, position + normal + vertex colour). `turn`: faces -z instead (the models of the jobs' cast do).
 * `origin`: the point that becomes (0, 0, 0), given in the gull's own frame.
 * THREE: only the three classes named, never the whole namespace (that would keep all of three.js in start-up).
 * @param {Pick<typeof import('three'), 'BufferGeometry' | 'BufferAttribute' | 'Color'>} THREE @param {GullPiece[]} pieces
 */
export function gullGeometry(THREE, pieces, { turn = false, origin = [0, 0, 0] } = {}) {
  const pos = [], nor = [], col = [], index = [];
  const c = new THREE.Color(), s = turn ? -1 : 1;
  for (const p of pieces) {
    const base = pos.length / 3;
    for (let i = 0; i < p.pos.length; i += 3) {
      pos.push(s * (p.pos[i] - origin[0]), p.pos[i + 1] - origin[1], s * (p.pos[i + 2] - origin[2]));
      nor.push(s * p.nor[i], p.nor[i + 1], s * p.nor[i + 2]);
      c.setHex(p.hex[i / 3]);
      col.push(c.r, c.g, c.b);
    }
    for (const i of p.index) index.push(base + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.setIndex(index);
  return g;
}
