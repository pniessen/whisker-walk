// What the balloon view (?balloonview=1) sees below the basket: the landscape map's own land (src/worldwalk/landscape/: its relief,
// rivers, lake, roads and her places' miniatures, never a second copy), the sea to the horizon, cloud shadows sliding over the
// land, a few clouds, the cloud bank over the northern sea and a flock of birds below. Four meshes: the land (under the map's
// 50,000 triangle ceiling), the sea, the clouds and the birds. Only three.js classes start-up already carries.
import { Scene, Color, Fog, HemisphereLight, DirectionalLight, Mesh, MeshLambertMaterial, PlaneGeometry, BufferGeometry, Float32BufferAttribute, DoubleSide } from 'three';
import { ROUTE, BANK, along } from './path.js';

/** @typedef {typeof import('../../worldwalk/landscape/index.js')} Kit the landscape chunk (fetched whole: the map's own chunks stay as they are) */
/** @typedef {import('../../worldwalk/soup.js').Soup} Soup */

const SKY = 0xbfe6f5, HAZE = 0xd3ebf6, WHITE = 0xf6f8fa, SEA = 0x5fb8e0;
const BIRDS = 9;
const SHADE = 0.3; // how dark a cloud's shadow is

/** The land's own material, with cloud shadows drifting over it (a soft noise in the land's own x, z, moved by the wind). */
function shadowedLand() {
  const mat = new MeshLambertMaterial({ vertexColors: true });
  const clock = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uBvT = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBvXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBvXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vBvXZ;
uniform float uBvT;
float bvHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bvNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(bvHash(i), bvHash(i + vec2(1.0, 0.0)), u.x), mix(bvHash(i + vec2(0.0, 1.0)), bvHash(i + vec2(1.0, 1.0)), u.x), u.y); }`)
      .replace('#include <opaque_fragment>', `vec2 bvQ = vBvXZ / 34.0 + vec2(uBvT * 0.045, uBvT * 0.02);
float bvN = bvNoise(bvQ) * 0.62 + bvNoise(bvQ * 2.3 + 7.0) * 0.38;
outgoingLight *= 1.0 - ${SHADE.toFixed(2)} * smoothstep(0.56, 0.7, bvN);
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'tour-balloon-land';
  return { mat, clock };
}

/** A soft puff: a flattened ball with smooth normals (a cloud, not a rock). @param {Pick<Soup, 'tri'>} soup */
export function puff(soup, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ r, rows = 4, segs = 8, sy = 0.6) {
  /** @type {(p: number, a: number) => [number[], number[]]} */
  const P = (p, a) => { const n = [Math.cos(p) * Math.sin(a), Math.sin(p), Math.cos(p) * Math.cos(a)]; return [[cx + n[0] * r, cy + n[1] * r * sy, cz + n[2] * r], n]; };
  for (let j = 0; j < rows; j++) {
    const p0 = -Math.PI / 2 + (j / rows) * Math.PI, p1 = -Math.PI / 2 + ((j + 1) / rows) * Math.PI;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const [A, nA] = P(p0, a0), [B, nB] = P(p0, a1), [C, nC] = P(p1, a1), [D, nD] = P(p1, a0);
      if (j > 0) soup.tri(A, B, C, [1, 1, 1], nA, nB, nC);
      if (j < rows - 1) soup.tri(A, C, D, [1, 1, 1], nA, nC, nD);
    }
  }
}

/** A cloud: a heap of puffs round (x, y, z), `r` across. @param {Soup} soup @param {Kit['hash']} hash */
function cloud(soup, hash, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ seed, puffs = 5) {
  for (let i = 0; i < puffs; i++) {
    const a = hash(seed, i, 1) * Math.PI * 2, d = (i ? 0.35 + hash(seed, i, 2) * 0.35 : 0) * r, pr = r * (i ? 0.3 + hash(seed, i, 3) * 0.25 : 0.55);
    puff(soup, x + Math.cos(a) * d, y + hash(seed, i, 4) * r * 0.12, z + Math.sin(a) * d * 0.6, pr);
  }
}

/** The clouds: a few high over the land, off to both sides of the way (their shadows are the land's), and the bank the balloon flies into. */
export function cloudSoup(/** @type {Kit} */ kit) {
  const { hash, W, H } = kit, soup = new kit.Soup();
  for (let i = 0; i < 8; i++) { // off the way, high: they hang in the sky ahead and drift
    const [x, z] = along(20 + i * 18), side = i % 2 ? 1 : -1;
    cloud(soup, hash, x - 20 - hash(i, 3, 9) * 30, 36 + hash(i, 2, 9) * 16, z + side * (34 + hash(i, 1, 9) * 40), 12 + hash(i, 4, 9) * 8, i, 4);
  }
  for (let i = 0; i < 5; i++) cloud(soup, hash, 30 + hash(i, 5, 9) * (W - 60), 50 + hash(i, 6, 9) * 14, 20 + hash(i, 7, 9) * (H - 40), 18 + hash(i, 8, 9) * 12, 40 + i, 3); // far ones, the horizon's
  for (let i = 0; i < 10; i++) { // the bank: a wall of cloud from the treetops to above the basket, across the way
    const x = BANK.x + 6 - Math.floor(i / 5) * 14 + hash(i, 1, 5) * 6, z = BANK.z - 44 + (i % 5) * 22 + hash(i, 4, 5) * 8, y = 10 + hash(i, 2, 5) * 16;
    cloud(soup, hash, x, y, z, 20 + hash(i, 3, 5) * 8, 80 + i, 4);
  }
  return soup;
}

/**
 * The scene below the basket, for one save's map. `landmarks` draws each place's miniature (its chunk; null: bare plazas).
 * @param {{ kit: Kit, state: import('../../types/save.js').State | null | undefined, catalog: typeof import('../../progression.js').CATALOG, landmarks?: typeof import('../../worldwalk/landmarks.js').drawLandmark | null }} o
 */
export function createBelow({ kit, state, catalog, landmarks = null }) {
  const { W, H, SEA_Y, groundH } = kit;
  const scene = new Scene();
  scene.background = new Color(SKY);
  const fog = new Fog(HAZE, 90, 330);
  scene.fog = fog;
  scene.add(new HemisphereLight(0xeef6ff, 0x8a9a70, 1.25));
  const sun = new DirectionalLight(0xffe2b4, 1.75);
  sun.position.set(-30, 60, 20);
  scene.add(sun);
  const model = kit.landscapeModel(state, catalog, {});
  const { mat, clock } = shadowedLand();
  const land = new Mesh(kit.landscapeTerrain(model, null, null, landmarks), mat);
  scene.add(land);
  const sea = new Mesh(new PlaneGeometry(2400, 2000), new MeshLambertMaterial({ color: SEA }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(W / 2, SEA_Y, H / 2);
  scene.add(sea);
  const clouds = new Mesh(cloudSoup(kit).geometry(), new MeshLambertMaterial({ vertexColors: true, emissive: 0x7d868f }));
  scene.add(clouds);
  // the birds: a loose V below the basket, each two wings round its body, flapping out of step
  const pos = new Float32Array(BIRDS * 6 * 3);
  const birdGeo = new BufferGeometry();
  birdGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const birds = new Mesh(birdGeo, new MeshLambertMaterial({ color: 0xf4f4f0, emissive: 0x404040, side: DoubleSide }));
  birds.frustumCulled = false;
  scene.add(birds);
  const sky = /** @type {Color} */ (scene.background), haze = new Color(HAZE), white = new Color(WHITE), skyCol = new Color(SKY);

  /** One frame: t seconds of flight, the basket's pose. @param {number} t @param {{ x: number, y: number, z: number, yaw: number, white: number }} p */
  function update(t, p) {
    clock.value = t;
    clouds.position.x = t * 0.9; // (the wind)
    fog.near = 90 * (1 - p.white); fog.far = 330 - 318 * p.white;
    fog.color.copy(haze).lerp(white, p.white);
    sky.copy(skyCol).lerp(white, p.white);
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    for (let i = 0; i < BIRDS; i++) {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, lead = 16 + Math.sin(t * 0.3) * 3 - row * 1.6;
      const bx = p.x + fx * lead + rx * side * row * 1.5 + Math.sin(t * 0.8 + i) * 0.3, bz = p.z + fz * lead + rz * side * row * 1.5;
      const by = Math.max(p.y - 11 + Math.sin(t * 0.5 + i * 0.7) * 0.4, groundH(bx, bz) + 3);
      const flap = Math.sin(t * 7 + i * 1.9) * 0.28, span = 0.75, back = 0.22;
      const body = [bx, by, bz], tail = [bx - fx * back, by, bz - fz * back];
      const tipL = [bx - rx * span - fx * back, by + flap, bz - rz * span - fz * back], tipR = [bx + rx * span - fx * back, by + flap, bz + rz * span - fz * back];
      pos.set([...body, ...tail, ...tipL, ...body, ...tipR, ...tail], i * 18);
    }
    birdGeo.attributes.position.needsUpdate = true;
  }
  /** The triangles drawn (the land is the map's; the ceiling test counts this). */
  const tris = () => (land.geometry.getAttribute('position').count + clouds.geometry.getAttribute('position').count) / 3 + BIRDS * 2 + 2;
  function dispose() {
    for (const m of [land, sea, clouds, birds]) { m.geometry.dispose(); /** @type {import('three').Material} */ (m.material).dispose(); }
  }
  return { scene, update, dispose, tris, start: ROUTE[0] };
}
