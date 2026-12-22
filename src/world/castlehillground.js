// CASTLE HILL, BEAUTY PASS: THE GROUND. The meadow, the winding path and the grassy bank were three flat colours. Now each has a surface a child can see from the path, and the verge has things in it.
//   WHY THESE: a hill castle on chalky, free-draining ground (the design's invented place, no real one) really has short fine turf of fescue and meadow grass, white clover in the gaps, drier straw-coloured
//   patches where the soil is thin, bare loam where feet wear it, a gravel-and-soil path whose edge is lined by the pale limestone the hill is made of, and tall clumps of cocksfoot grass that the mower
//   misses along a verge. Nothing sacred, nothing real, no words.
//   WHAT: (1) two painted tiles (grass, gravel) laid by world position on the meadow plane, the hill, the bank and the path: no new draw call, no new triangle; (2) ONE merged mesh (one draw call, at most
//   2,500 triangles on HIGH, half of that on LOW, none on LITE): grass clumps (a fan of blades each, dark at the root, pale at the tip) and limestone stones (edge stones along the winding path, pebbles
//   in the turf). Seeded (hash01 / mulberry32), clear of the paths, colliders, bench, hop-downs and the spawn; no collider, no light; nothing moves and nothing reads a clock, so reduced motion is the same still frame.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './castlehillplan.js';

/** The rung a tier asks for: 'high', 'low' or 'lite' (no shadows at all). @param {unknown} tier */
export function groundRung(tier) {
  if (typeof tier === 'string') return tier === 'lite' || tier === 'low' ? tier : 'high';
  const t = /** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ (tier);
  if (!t) return 'high';
  if (t.shadows === false || t.name === 'lite') return 'lite';
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'high';
}

export const GROUND_TRI_CAP = 2500;
const TILE_M = { grass: 6, path: 4.5 }; // the metres one painted tile covers
const GROUND = P.createCastleHillGround();
const COLLIDERS = P.castleHillColliders();
const STONE_TONES = [0xc9bfa8, 0xb8ae98, 0xd2c7ac, 0xa59d8a, 0x8d887c, 0xbfae88]; // limestone, a little flint-grey, a little iron-stained
const GRASS_ROOT = [0x4f7a38, 0x587f3c, 0x486f35], GRASS_TIP = [0xc2cf7c, 0xa8c670, 0xd5d58a, 0x9fbf6a]; // fescue and cocksfoot: deep green at the root, straw and sun at the tip

// ---- the painted tiles ---------------------------------------------------------------------------------------------------------------------------------------------------------------
/** Runs `fn` at the point and at every wrap-round copy, so a tile has no seam. @param {number} S @param {number} x @param {number} y @param {number} r @param {(x: number, y: number) => void} fn */
function wrapped(S, x, y, r, fn) {
  for (const ox of [0, x < r ? S : x > S - r ? -S : 0]) for (const oy of [0, y < r ? S : y > S - r ? -S : 0]) fn(x + ox, y + oy);
}
/** @param {CanvasRenderingContext2D} g @param {number} S @param {() => number} rnd @param {number} n @param {number[]} rgb @param {number} a @param {number} r0 @param {number} r1 */
function soft(g, S, rnd, n, rgb, a, r0, r1) {
  for (let i = 0; i < n; i++) {
    const r = r0 + rnd() * (r1 - r0);
    wrapped(S, rnd() * S, rnd() * S, r, (x, y) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    });
  }
}
/** The turf: fine blades in four greens and a straw, clover rosettes, drier and bare patches, a few flecks of chalk. Mid-light overall (the vertex colours carry the hue); seamless. @param {number} S */
function paintGrass(S) {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const rnd = mulberry32(0x6a55);
  g.fillStyle = 'rgb(240,246,224)'; g.fillRect(0, 0, S, S);
  soft(g, S, rnd, 22, [170, 204, 140], 0.3, 40, 90); // lush, damp patches
  soft(g, S, rnd, 16, [246, 232, 160], 0.4, 30, 80); // thin, dry, straw-coloured soil
  soft(g, S, rnd, 9, [205, 176, 132], 0.5, 12, 30); // bare loam worn through
  const blades = [[140, 176, 104], [172, 202, 124], [204, 222, 140], [238, 232, 160], [116, 154, 88]];
  g.lineCap = 'round';
  for (let i = 0; i < 7500; i++) { // the blades: a short stroke leaning away from the root, light on dark
    const L = 5 + rnd() * 9, a = -Math.PI / 2 + (rnd() - 0.5) * 1.5, col = blades[Math.floor(rnd() * blades.length)];
    g.strokeStyle = `rgba(${col},${0.3 + rnd() * 0.35})`; g.lineWidth = 1 + rnd() * 1.1;
    wrapped(S, rnd() * S, rnd() * S, L, (x, y) => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.4 + 2, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); });
  }
  for (let i = 0; i < 34; i++) { // white clover: three round leaves with a pale ring on each
    wrapped(S, rnd() * S, rnd() * S, 12, (x, y) => {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * 6.28 + i, px = x + Math.cos(a) * 5, py = y + Math.sin(a) * 4;
        g.fillStyle = 'rgba(128,174,96,0.55)'; g.beginPath(); g.ellipse(px, py, 4, 3.1, a, 0, 6.3); g.fill();
        g.fillStyle = 'rgba(214,230,176,0.5)'; g.beginPath(); g.ellipse(px, py, 2.2, 1.4, a, 0, 6.3); g.fill();
      }
    });
  }
  for (let i = 0; i < 46; i++) { // chalk and flint flecks in the thin places
    wrapped(S, rnd() * S, rnd() * S, 6, (x, y) => {
      g.fillStyle = 'rgba(120,108,90,0.45)'; g.beginPath(); g.ellipse(x + 1.3, y + 1.3, 3.4, 2.4, 0.4, 0, 6.3); g.fill();
      g.fillStyle = `rgba(${250 - (i % 3) * 14},${244 - (i % 3) * 14},${228 - (i % 3) * 16},0.95)`; g.beginPath(); g.ellipse(x, y, 3.4, 2.4, 0.4, 0, 6.3); g.fill();
    });
  }
  return c;
}
/** The path, the calmest strip on the screen: tamped fine gravel of one family of sandy tones, medium grain, no outlines, no shadows under the grains, and only very faint, very wide shifts of tone (nothing that repeats as a blotch). Seamless. @param {number} S */
function paintPath(S) {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const rnd = mulberry32(0x9a7c);
  g.fillStyle = 'rgb(238,230,212)'; g.fillRect(0, 0, S, S);
  soft(g, S, rnd, 10, [226, 212, 186], 0.22, S * 0.25, S * 0.5); // a barely-there slow drift between a slightly darker and a slightly lighter sand
  soft(g, S, rnd, 10, [250, 244, 228], 0.2, S * 0.25, S * 0.5);
  const tones = [[214, 200, 174], [230, 218, 194], [248, 242, 224], [224, 210, 184], [206, 192, 166], [242, 234, 214]]; // all close to the base
  for (let i = 0; i < 9000; i++) { // the grain: small, flat, soft-edged, every one about the colour of what is round it
    const r = 2.6 + rnd() * 3.2, col = tones[Math.floor(rnd() * tones.length)], sq = 0.65 + rnd() * 0.35, a = rnd() * 3.14;
    wrapped(S, rnd() * S, rnd() * S, r + 1, (x, y) => {
      g.fillStyle = `rgba(${col},${0.35 + rnd() * 0.3})`; g.beginPath(); g.ellipse(x, y, r, r * sq, a, 0, 6.3); g.fill();
    });
  }
  return c;
}

/** Where the vertex colour is the path's tan rather than green (the courtyard's worn lane, the gateway floor), shows the turf tile blurred to its average instead of its blades: a calm floor, a soft join into the turf. @param {THREE.MeshStandardMaterial} mat */
function calmUnderTan(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
      float calm = smoothstep(-0.1, 0.06, vColor.r - vColor.g);
      diffuseColor *= mix(texture2D(map, vMapUv), mix(texture2D(map, vMapUv, 3.0), vec4(0.94, 0.9, 0.8, 1.0), 0.55), calm);
    #endif`);
  };
  mat.customProgramCacheKey = () => 'castlehill-calm-tan';
}

/** @param {HTMLCanvasElement} canvas @param {number} rep */
function toTexture(canvas, rep) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.repeat.set(rep, rep);
  return t;
}

/** World-position coordinates for a mesh: each triangle looks along the axis its face mostly faces, so slopes and sides are not smeared. @param {THREE.BufferGeometry} geo @param {number} metres */
export function worldUV(geo, metres) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = new Float32Array(pos.count * 2), s = 1 / metres;
  const put = (/** @type {number} */ i, /** @type {number} */ u, /** @type {number} */ v) => { uv[i * 2] = u * s; uv[i * 2 + 1] = v * s; };
  const axis = (/** @type {number} */ i) => { const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i)); return ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2; };
  if (!geo.index) {
    for (let t = 0; t < pos.count; t += 3) {
      const k = axis(t) === 1 && axis(t + 1) === 1 && axis(t + 2) === 1 ? 1 : axis(t); // the first vertex's face decides, so a triangle never splits its map
      for (let i = t; i < t + 3; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); k === 1 ? put(i, x, z) : k === 0 ? put(i, z, y) : put(i, x, y); }
    }
  } else for (let i = 0; i < pos.count; i++) put(i, pos.getX(i), pos.getZ(i));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Gives the meadow, the hill, the bank and the path their painted surfaces. No draw call and no triangle is added. No canvas (a headless test): nothing happens. @param {THREE.Scene} scene */
export function paintGroundSurfaces(scene) {
  if (typeof document === 'undefined') return 0;
  const probe = /** @type {Partial<CanvasRenderingContext2D> | null} */ (document.createElement('canvas').getContext?.('2d'));
  if (!probe || typeof probe.createRadialGradient !== 'function' || typeof probe.ellipse !== 'function' || typeof probe.quadraticCurveTo !== 'function') return 0; // a headless stub canvas
  const grass = paintGrass(512), path = paintPath(1024);
  let n = 0;
  /** @type {THREE.CanvasTexture | null} */ let grassTex = null;
  /** @type {THREE.CanvasTexture | null} */ let pathTex = null;
  const gt = () => (grassTex ??= toTexture(grass, 1)), pt = () => (pathTex ??= toTexture(path, 1));
  for (const m of scene.children) {
    if (!(/** @type {THREE.Mesh} */ (m).isMesh)) continue;
    const mesh = /** @type {THREE.Mesh} */ (m), old = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
    if (mesh.userData.ground && mesh.geometry.type === 'PlaneGeometry') { // the meadow plane: 320 m, its uv 0..1
      const mat = old.clone(), t = gt().clone();
      t.repeat.set(320 / TILE_M.grass, 320 / TILE_M.grass); t.needsUpdate = true;
      mat.map = t; mat.normalMap = null; mat.vertexColors = true;
      mesh.material = mat; n++;
    } else if (/^castlehill:(hill|bank|lawn|path)$/.test(mesh.name)) {
      const isPath = mesh.name.endsWith('path');
      const mat = old.clone();
      mat.map = isPath ? pt() : gt(); mat.vertexColors = true;
      if (!isPath) calmUnderTan(mat);
      mesh.material = mat;
      worldUV(mesh.geometry, isPath ? TILE_M.path : TILE_M.grass);
      if (mesh.name.endsWith('bank')) { // the bank's own green was dark beside the meadow's: lift it, the turf's strokes darken it again
        const col = mesh.geometry.attributes.color;
        for (let i = 0; i < col.count * 3; i++) col.array[i] = Math.min(1, col.array[i] * 1.14);
      }
      n++;
    }
  }
  return n;
}

// ---- the things in the verge ---------------------------------------------------------------------------------------------------------------------------------------------------------
const _c = new THREE.Color();
/** @param {number[]} out @param {number} hex @param {number} k */
const pushRgb = (out, hex, k = 1) => { _c.setHex(hex); out.push(_c.r * k, _c.g * k, _c.b * k); };

/** Where one thing may stand: the meadow's turf (not the hill's slope) or the courtyard's lawn, clear of every path, collider, the bench, the hop-downs, the spawn and the ditch. @param {number} x @param {number} z @param {number} gap the least distance past a path's edge */
function fits(x, z, gap) {
  const B = P.CASTLEHILL_BOUNDS;
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 3 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < gap) return false;
  const y = GROUND.y(x, z);
  const meadow = y === 0 && z > P.DITCH.maxZ + 2.5;
  const yard = y === P.HILL.y && x > -17 && x < 17 && z > -25 && z < -1.5;
  if (!meadow && !yard) return false;
  if (COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7)) return false;
  return Math.hypot(x - P.BENCH.x, z - P.BENCH.z) > 1.6 && Math.hypot(x - P.CASTLEHILL_SPAWN.x, z - P.CASTLEHILL_SPAWN.z) > 2.5;
}

/** A clump of grass: `n` blades, each one triangle leaning out from the root, dark at its foot and pale at its tip. @param {{ pos: number[], col: number[] }} out @param {number} x @param {number} y @param {number} z @param {number} h @param {number} n @param {number} salt */
function clump(out, x, y, z, h, n, salt) {
  for (let b = 0; b < n; b++) {
    const a = (b / n) * 6.283 + hash01(x, z, salt + b) * 1.2, lean = 0.12 + hash01(z, x, salt + b) * 0.5, hh = h * (0.55 + hash01(x + b, z, salt) * 0.6), w = 0.03 + hh * 0.045;
    const bx = x + Math.cos(a) * 0.05, bz = z + Math.sin(a) * 0.05, tx = bx + Math.cos(a) * lean * hh, tz = bz + Math.sin(a) * lean * hh;
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    out.pos.push(bx - px, y, bz - pz, bx + px, y, bz + pz, tx, y + hh, tz);
    pushRgb(out.col, GRASS_ROOT[b % 3], 0.8); pushRgb(out.col, GRASS_ROOT[(b + 1) % 3], 0.8); pushRgb(out.col, GRASS_TIP[(b + salt) % 4]);
  }
}
/** A stone: a twenty-faced rock, pushed about, squashed flat and half sunk. @param {{ pos: number[], col: number[] }} out @param {number} x @param {number} y @param {number} z @param {number} r @param {number} salt @param {boolean} [small] */
function stone(out, x, y, z, r, salt, small = false) {
  const g = small ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, key = new Map(), sq = 0.42 + hash01(x, z, salt) * 0.25;
  const hex = STONE_TONES[Math.floor(hash01(z, x, salt) * STONE_TONES.length)], yaw = hash01(x, z, salt + 4) * 6.283, cy = Math.cos(yaw), sy = Math.sin(yaw);
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    if (!key.has(k)) key.set(k, 0.86 + hash01(p.getX(i) * 9 + x, p.getZ(i) * 9 + z, salt + Math.round(p.getY(i) * 7)) * 0.3);
    const f = key.get(k) * r, vx = p.getX(i) * f * 1.15, vy = Math.max(p.getY(i) * f * sq, -r * 0.1), vz = p.getZ(i) * f;
    out.pos.push(x + vx * cy - vz * sy, y + r * sq * 0.45 + vy, z + vx * sy + vz * cy);
    pushRgb(out.col, hex, 0.86 + (p.getY(i) > 0 ? 0.07 : -0.1) + (i % 3) * 0.015); // lighter on top, darker at the foot
  }
  g.dispose();
}

/** The verge things for a rung: { geometry, tris, tufts, stones }. 'lite' builds nothing. Pure and seeded: the same call gives the same geometry. @param {string} rung */
export function buildGroundDetail(rung) {
  const out = { pos: /** @type {number[]} */ ([]), col: /** @type {number[]} */ ([]) }, tout = { pos: /** @type {number[]} */ ([]), col: /** @type {number[]} */ ([]) };
  const stats = { tufts: 0, stones: 0, positions: /** @type {number[][]} */ ([]) };
  if (rung === 'lite') return { geometry: null, tuftGeometry: null, tris: 0, ...stats };
  const every = rung === 'low' ? 2 : 1, rnd = mulberry32(0xca51), wind = P.PATHS[0].segs;
  let i = 0;
  for (const [ax, az, bx, bz] of wind) { // the limestone along the winding path's edge, a few at a time, as a hand would have laid them and the years moved them
    const len = Math.hypot(bx - ax, bz - az);
    for (let d = 0.6; d < len - 0.4; d += 0.9 + rnd() * 0.9) {
      const side = i % 2 ? 1 : -1, t = d / len, off = P.PATHS[0].w / 2 + 0.4 + rnd() * 0.5, nx = -(bz - az) / len, nz = (bx - ax) / len;
      const x = ax + (bx - ax) * t + nx * off * side, z = az + (bz - az) * t + nz * off * side;
      if (rnd() < 0.8 && fits(x, z, 0.3) && i++ % every === 0) { stone(out, x, 0, z, 0.16 + rnd() * 0.16, 31 + i); stats.stones++; stats.positions.push([x, z]); }
    }
  }
  let seenPebbles = 0, seenTufts = 0;
  for (let k = 0; k < 400 && seenPebbles < 60; k++) { // pebbles in the turf (LOW keeps every other one)
    const x = (rnd() * 2 - 1) * 42, z = (rnd() * 2 - 1) * 38;
    if (fits(x, z, 1.1) && seenPebbles++ % every === 0) { stone(out, x, GROUND.y(x, z), z, 0.07 + rnd() * 0.08, 71 + k, true); stats.stones++; stats.positions.push([x, z]); }
  }
  for (let k = 0; k < 900 && seenTufts < 160; k++) { // grass clumps: thick along the verge where nothing mows, thinner out in the meadow, a few in the yard
    const nearPath = k % 3 !== 2, x = (rnd() * 2 - 1) * 42, z = (rnd() * 2 - 1) * 38, gap = P.pathGap(x, z);
    if (!fits(x, z, nearPath ? 0.12 : 1.0) || (nearPath && gap > 1.5) || seenTufts++ % every !== 0) continue;
    clump(tout, x, GROUND.y(x, z) - 0.02, z, 0.55 + rnd() * 0.6, 7, 53 + k);
    stats.tufts++; stats.positions.push([x, z]);
  }
  const make = (/** @type {{ pos: number[], col: number[] }} */ o) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
    g.computeVertexNormals(); // non-indexed: every face its own plane, the low-poly look
    return g;
  };
  return { geometry: make(out), tuftGeometry: make(tout), tris: (out.pos.length + tout.pos.length) / 9, ...stats };
}

/** The whole pass: painted surfaces on the existing meshes, and the verge things as two meshes, hard (stones) and soft (grass clumps: test/fixtures/solidsoft/castlehill.json). None on LITE. Returns the meshes. @param {THREE.Scene} scene @param {unknown} tier */
export function addGroundDetail(scene, tier) {
  paintGroundSurfaces(scene);
  const { geometry, tuftGeometry } = buildGroundDetail(groundRung(tier));
  if (!geometry || !tuftGeometry) return [];
  return [['castlehill:verge', geometry], ['castlehill:tufts', tuftGeometry]].map(([name, geo]) => {
    const mesh = new THREE.Mesh(/** @type {THREE.BufferGeometry} */ (geo), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }));
    mesh.name = /** @type {string} */ (name);
    mesh.castShadow = false; mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
    scene.add(mesh);
    return mesh;
  });
}
