import * as THREE from 'three';
import { fitCentre } from './shadowfit.js';
import { GUST_DEPTH, GUST_FREQUENCY, MAX_INTENSITY } from './wind.js';
import { WIND_DIR } from './grass.js';
import { groundOf } from '../ground.js';
import { mulberry32 } from '../rng.js';
import { makeSprite, makeMaterial } from './ambientsprite.js';
import { createMotion, smooth, clamp, KEEP_OUT_PAD, MOTH_RESORT } from './ambientmotion.js';
export { KEEP_OUT_PAD };

// ---------------------------------------------------------------------------
// AMBIENT LIFE — small, gentle motion that makes each outdoor area feel lived
// in (Stream 4 round four, docs/VISUAL-PASS.md "Stream 4 round four —
// ambient life"). One effect per area:
//
//   park          leaves drift down from under the real tree canopies, tumble,
//                 rest on the ground for a few seconds, then fade
//   seaside       fine mist puffs where the surf meets the sand
//   docks         at dusk, a few moths circling the lamp posts nearest the
//                 view; by day, a handful of sunlit motes over the canal
//   neighborhood  a few dandelion seeds riding the breeze
//   farm          the same seed down, over the fields
//   fair          the same seed down, over the fairground
//   market        the same seed down, over the square
//   roofs         moths round the alley lamp (always evening)
//   den           nothing
//
// THE BUDGET. One THREE.Points per walk with one soft sprite drawn on a
// canvas: ONE main-pass draw call, NO shadow-pass draws (castShadow false,
// and it is created after rig.js's caster sweep anyway). Positions are
// simulated on the CPU into fixed-size buffers allocated once at walk start;
// update() allocates nothing.
//
// PURELY LOCAL. Nothing here touches the walk's seeded RNG or the network:
// co-walkers each see their own leaves, which is fine because nothing in the
// game reads where a leaf is. The module keeps its own small PRNG (seeded from
// Math.random unless a test passes `seed`).
//
// KIDS' COMFORT. Sparse (40 leaves at most), slow, and nothing ever sits right
// in front of the lens or over the cat: every particle inside KEEP_CLEAR of
// the camera, near the cat, or on the line from the camera to the cat is
// faded out and drawn at size zero.
// ---------------------------------------------------------------------------

// Per-effect settings.
//   base    particle count at ambientScale 1 (quality.js). Deliberately small.
//   size    PointsMaterial size. With size attenuation three draws a point
//           size * (H/2) / depth pixels across, which is size * tan(fov/2)
//           world metres at the game's 55-degree fov: 0.4 is a ~20cm sprite,
//           a storybook-sized leaf that still reads from 10m away.
//   sprite  which canvas sprite (makeSprite below)
//   additive  sunlit glints add light rather than cover what is behind them
const KINDS = Object.freeze({
  leaves: Object.freeze({ base: 40, size: 0.4, sprite: 'leaf' }),
  // Small since polish-water Task 4: the foam strip (waterdress.js) draws the
  // surf, so the mist is only a faint flat haze lying over it.
  spray: Object.freeze({ base: 26, size: 0.45, sprite: 'soft' }),
  moths: Object.freeze({ base: 24, size: 0.24, sprite: 'moth' }),
  motes: Object.freeze({ base: 14, size: 0.12, sprite: 'soft', additive: true }),
  fluff: Object.freeze({ base: 12, size: 0.4, sprite: 'fluff' }),
});
export const AMBIENT_KINDS = Object.freeze(Object.keys(KINDS));

// The keep-clear sphere around the camera, metres. The game camera sits ~4.5m
// behind the cat (catcam.js), so 1.5m is well short of the cat and still big
// enough that a mist puff or a leaf can never fill the lens. Particles fade
// out over KEEP_FADE before they reach it.
export const KEEP_CLEAR = 1.5;
const KEEP_FADE = 0.8;
// Around the cat: a sphere at its middle and a thin capsule along the line of
// sight from the camera to it, so a leaf never sits over the cat on screen.
const CAT_CLEAR = 0.55;
const SIGHT_CLEAR = 0.3;
const CAT_MID_Y = 0.25;

// Where the effects gather: this far in front of the camera on the ground,
// the same idea as grass.js's patch centre. Past the cat, where the eye is.
const LEAD = 6;



// Weather (weather.js). The points are unlit, so the weather's darker light
// has to be multiplied in: rain dims everything to ~65% (a touch cool), a
// sunset walk to ~75% and warm. In rain the motes and the dandelion fluff are
// hidden outright, since sunny drifting fluff in a shower looks wrong; leaves
// and surf mist stay. A rainy walk's shower stops after a minute or two
// (weather.isRaining()), so the rain look eases in and out over WEATHER_EASE
// seconds rather than snapping. Dusk walks roll no weather, so this never
// stacks on the dusk dim below.
export const RAIN_TINT = Object.freeze([0.64, 0.65, 0.68]);
export const SUNSET_TINT = Object.freeze([0.82, 0.74, 0.62]);
const WEATHER_EASE = 2;

// ambientKind(areaId, { dusk }) — which effect an area gets, or null.
export function ambientKind(/** @type {string} */ areaId, /** @type {{ dusk?: boolean }} */ { dusk = false } = {}) {
  switch (areaId) {
    case 'park':
    case 'woods': return 'leaves';
    case 'seaside': return 'spray';
    case 'lighthouse': return 'spray'; // surf mist off the cove's sea (the `sea` water), always evening
    case 'greenhouse': return 'fluff'; // seed down and pollen drifting over the lawns, day and dusk
    case 'docks': return dusk ? 'moths' : 'motes';
    case 'neighborhood': return 'fluff';
    case 'farm': return 'fluff'; // dandelion and thistle down over the fields, day and dusk
    case 'market': return 'fluff'; // seed down over the cobbles, day and dusk
    case 'roofs': return 'moths'; // the alley lamp is the lamp, always evening
    case 'fair': return 'fluff'; // the same drifting seed down as the Park, day and dusk
    case 'pines': return dusk ? null : 'fluff'; // pollen by day; motes would hang over the far lake and moths need lamps
    case 'moor': return 'fluff'; // seed down on the wind, day and dusk
    case 'river': return dusk ? 'moths' : 'fluff'; // reed seed by day, moths over the water at dusk
    // Seed down by day, nothing at dusk. Not 'motes': they take the first
    // rectangular water for a canal and would all hang over the 1.5 m stream.
    case 'gorge': return dusk ? null : 'fluff';
    default: return null; // the den, and anything new until it is given one
  }
}

// ambientCapacity(kind, tier) — the fixed particle buffer size for a tier.
export function ambientCapacity(/** @type {string | null} */ kind, /** @type {{ ambientScale?: number } | null | undefined} */ tier) {
  const scale = tier?.ambientScale ?? 0;
  if (!KINDS[/** @type {keyof typeof KINDS} */ (kind)] || !(scale > 0)) return 0;
  return Math.max(1, Math.round(KINDS[/** @type {keyof typeof KINDS} */ (kind)].base * Math.min(scale, 1)));
}

// findTrees(scene) — every builder.tree() in the scene, read off the
// `userData.canopy` it tags its Group with: [{ x, z, y, r }] in world space,
// y and r being the canopy centre height and radius. Works after
// mergeStaticProps, which keeps every top-level Group and its transform.
export function findTrees(/** @type {import('three').Object3D} */ scene) {
  /** @type {import('../types/render.js').Tree[]} */ const out = [];
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse((/** @type {import('three').Object3D} */ o) => {
    const c = o.userData?.canopy;
    if (!c) return;
    o.getWorldPosition(p);
    o.getWorldScale(s);
    out.push({ x: p.x, z: p.z, y: p.y + c.y * s.y, r: c.r * s.x });
  });
  return out;
}

// findLamps(scene) — every builder.lampPost(): [{ x, z, y }], y = globe height.
export function findLamps(/** @type {import('three').Object3D} */ scene) {
  /** @type {import('../types/render.js').XYZ[]} */ const out = [];
  const p = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse((/** @type {import('three').Object3D} */ o) => {
    const y = o.userData?.lampGlobeY;
    if (!(y > 0)) return;
    o.getWorldPosition(p);
    out.push({ x: p.x, z: p.z, y: p.y + y });
  });
  return out;
}

const NO_AMBIENT = Object.freeze({
  mesh: null, kind: null, capacity: 0, visibleCount: 0, update() {}, dispose() {},
});

// createAmbient(scene, { areaId, areaData, tier, camera, dusk, reducedMotion,
// cat, keepOut, weather, seed, prewarm }) — the per-walk rig, in the session's
// { update, dispose } shape. Call it AFTER rig.js's assignShadowCasters and
// mergeStaticProps / createContactShadows (walk.js does, beside grass), so
// none of them sees the points.
//
// `cat` (optional) is the player's cat Group; its position is read each frame
// to keep particles off it. `dusk` is walk.js's eveningLook (the dusk look,
// every walk on the Rooftops). `keepOut` is a list of { x, z, r } ground
// circles no leaf may rest in (see KEEP_OUT_PAD).
// `weather` (optional) is weather.js's api: its `condition` ('clear', 'rain'
// or 'sunset') and, for rain, `isRaining()`, read every frame.
//
// Reduced motion: the stub, nothing drawn at all. A frozen leaf hanging in mid
// air reads as a glitch, not as calm, and every effect here IS motion.
export function createAmbient(/** @type {import('three').Object3D} */ scene, {
  areaId, areaData, tier, camera, dusk = false, reducedMotion = false, cat = null,
  keepOut = [], weather = null, seed, prewarm = true,
} = /** @type {any} */ ({})) {
  if (reducedMotion) return NO_AMBIENT;
  const kind = ambientKind(areaId, { dusk });
  const cap = ambientCapacity(kind, tier);
  if (!kind || cap === 0 || !camera) return NO_AMBIENT;
  const bounds = areaData?.bounds ?? { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
  // Gorge part 1 (R14): a leaf comes to rest on the ground and the spray
  // rises from it (y 0 on every shipped map).
  const ground = groundOf(areaData);

  // Anchors: where an effect may live. Without them the effect has nowhere
  // to be, so the area gets the stub rather than a mesh drawing nothing.
  /** @type {import('../types/render.js').Tree[]} */ let anchors = [];
  let shore = /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number } | null} */ (null);
  let canal = /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number } | null} */ (null);
  if (kind === 'leaves') anchors = findTrees(scene);
  else if (kind === 'moths') anchors = /** @type {import('../types/render.js').Tree[]} */ (findLamps(scene));
  else if (kind === 'spray') shore = (areaData?.waters ?? []).find((/** @type {import('../types/render.js').Water} */ w) => w.id === 'sea') ?? null;
  else if (kind === 'motes') canal = (areaData?.waters ?? []).find((/** @type {import('../types/render.js').Water} */ w) => w.kind === 'rect') ?? null;
  if ((kind === 'leaves' || kind === 'moths') && anchors.length === 0) return NO_AMBIENT;
  if (kind === 'spray' && !shore) return NO_AMBIENT;
  if (kind === 'motes' && !canal) return NO_AMBIENT;

  const rand = mulberry32(seed ?? Math.floor(Math.random() * 4294967296)); // its own stream (rng.js), never the walk's
  const colliders = areaData?.colliders ?? [];
  // Keep-out circles, flattened once: x, z, (r + pad)^2.
  const keep = new Float32Array((keepOut?.length ?? 0) * 3);
  for (let k = 0; k < keep.length / 3; k++) {
    const c = keepOut[k];
    keep[k * 3] = c.x;
    keep[k * 3 + 1] = c.z;
    keep[k * 3 + 2] = (c.r + KEEP_OUT_PAD) ** 2;
  }
  const kept = (/** @type {number} */ x, /** @type {number} */ z) => {
    for (let k = 0; k < keep.length; k += 3) {
      if ((x - keep[k]) ** 2 + (z - keep[k + 1]) ** 2 < keep[k + 2]) return true;
    }
    return false;
  };

  // ---- fixed buffers: GPU attributes and CPU particle state ----------------
  const pos = new Float32Array(cap * 3);
  const col = new Float32Array(cap * 4);
  const size = new Float32Array(cap);
  const spin = new Float32Array(cap * 2);
  const geometry = new THREE.BufferGeometry();
  const attr = (/** @type {Float32Array} */ arr, /** @type {number} */ n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attr(pos, 3));
  geometry.setAttribute('color', attr(col, 4));
  geometry.setAttribute('aSize', attr(size, 1));
  geometry.setAttribute('aSpin', attr(spin, 2));
  const attrs = geometry.attributes;
  geometry.setDrawRange(0, cap);

  // Per particle: mode (0 waiting, 1 alive / falling, 2 resting), age,
  // life, base x/y/z (where the motion is measured from), four tuning values
  // drawn at spawn, its anchor, its alpha before the keep-clear pass, and its
  // base colour.
  const mode = new Uint8Array(cap);
  const age = new Float32Array(cap);
  const life = new Float32Array(cap);
  const bx = new Float32Array(cap);
  const by = new Float32Array(cap);
  const bz = new Float32Array(cap);
  const p0 = new Float32Array(cap); // phase
  const p1 = new Float32Array(cap);
  const p2 = new Float32Array(cap);
  const p3 = new Float32Array(cap);
  const anchor = new Int16Array(cap).fill(-1);
  const alpha = new Float32Array(cap);
  const rgb = new Float32Array(cap * 3);

  // Dusk dims everything but the moths: PointsMaterial is unlit, so a bright
  // daytime leaf would glow in the dusk light. Moths are lit by their lamp.
  const dim = dusk && kind !== 'moths' ? 0.45 : 1;
  const tint = new THREE.Color();
  const setColour = (/** @type {number} */ i, /** @type {number} */ hex) => {
    tint.setHex(hex);
    rgb[i * 3] = tint.r * dim;
    rgb[i * 3 + 1] = tint.g * dim;
    rgb[i * 3 + 2] = tint.b * dim;
  };

  const focusA = new THREE.Vector3();
  const focusB = new THREE.Vector3(); // split screen (coop/splitsys.js): cat two's view
  const second = { camera: /** @type {THREE.Camera | null} */ (null), cat: /** @type {{ x: number, y: number, z: number } | null} */ (null), ttl: 0 };
  // The lens and cat each particle keeps clear of: [0] cat one's, [1] cat two's (split screen only).
  const views = [0, 1].map(() => ({ cam: /** @type {{ x: number, y: number, z: number } | null} */ (null), has: false, mid: new THREE.Vector3(), sx: 0, sy: 0, sz: 0, sl2: 1 }));
  function aim(/** @type {(typeof views)[number]} */ v, /** @type {import('../types/render.js').XYZ} */ camPos, /** @type {import('../types/render.js').XYZ | null | undefined} */ catPos) {
    v.cam = camPos;
    v.has = !!catPos;
    if (!v.has) return;
    v.mid.set(/** @type {import('../types/render.js').XYZ} */ (catPos).x, /** @type {import('../types/render.js').XYZ} */ (catPos).y + CAT_MID_Y, /** @type {import('../types/render.js').XYZ} */ (catPos).z);
    // Camera-to-cat sight line, for the capsule test.
    v.sx = v.mid.x - camPos.x; v.sy = v.mid.y - camPos.y; v.sz = v.mid.z - camPos.z;
    v.sl2 = v.sx * v.sx + v.sy * v.sy + v.sz * v.sz || 1;
  }
  // Shared with ambientmotion.js: focus is what the spawn and recycle rules read (odd particles read focusB while split).
  const st = { focus: focusA, wx: 0, wz: 0, wet: 0 };


  const m = createMotion({
    kind, cap, st, rand, anchors, shore, canal, bounds, colliders, ground, kept, setColour,
    buf: { mode, age, life, bx, by, bz, p0, p1, p2, p3, anchor, alpha },
  });

  // ---- the frame ----------------------------------------------------------
  const out = { x: 0, y: 0, z: 0, rot: 0, squash: 1, scale: 1 };
  const pad = KINDS[kind].size * 0.3; // roughly a sprite's visible half-width
  const keepIn = KEEP_CLEAR + pad;
  let lastT = /** @type {number | null} */ (null);
  let visibleCount = 0;
  let resortIn = 0;
  // 0 dry .. 1 raining, eased; see RAIN_TINT.
  const isRainWalk = weather?.condition === 'rain';
  const raining = () => isRainWalk && (weather.isRaining ? weather.isRaining() : true);
  st.wet = raining() ? 1 : 0;
  const sunsetWalk = weather?.condition === 'sunset';
  if (kind === 'moths') for (let i = 0; i < cap; i++) m.initMoth(i);
  // Staggered first births: leaves over a whole fall (~10s) so the prewarm
  // below does not land them all together, the others over two seconds.
  else for (let i = 0; i < cap; i++) m.wait(i, 0, kind === 'leaves' ? 10 : 2);

  function simulate(/** @type {number} */ t, /** @type {number} */ dt, /** @type {number} */ intensity) {
    fitCentre(camera, LEAD, focusA);
    st.focus = focusA;
    const two = second.ttl > 0 && !!second.camera;
    if (second.ttl > 0) second.ttl--;
    if (two) fitCentre(/** @type {THREE.Camera} */ (second.camera), LEAD, focusB);
    const k = clamp(intensity, 0, MAX_INTENSITY);
    const gust = 1 + GUST_DEPTH * Math.sin(t * GUST_FREQUENCY);
    st.wx = WIND_DIR[0] * gust * k;
    st.wz = WIND_DIR[1] * gust * k;
    if (kind === 'moths') {
      resortIn -= dt;
      if (resortIn <= 0) { m.pickLamps(); resortIn = MOTH_RESORT; }
    }
    // The weather's light: a few multiplies a frame, none per particle beyond
    // the three below.
    if (isRainWalk) st.wet += ((raining() ? 1 : 0) - st.wet) * Math.min(1, dt / WEATHER_EASE);
    let tr = 1;
    let tg = 1;
    let tb = 1;
    if (sunsetWalk) { tr = SUNSET_TINT[0]; tg = SUNSET_TINT[1]; tb = SUNSET_TINT[2]; }
    if (st.wet > 0) {
      tr += (RAIN_TINT[0] - tr) * st.wet;
      tg += (RAIN_TINT[1] - tg) * st.wet;
      tb += (RAIN_TINT[2] - tb) * st.wet;
    }
    aim(views[0], camera.position, cat?.position);
    if (two) aim(views[1], /** @type {NonNullable<typeof second.camera>} */ (second.camera).position, second.cat);
    visibleCount = 0;
    for (let i = 0; i < cap; i++) {
      out.rot = 0;
      out.squash = 1;
      out.scale = 1;
      // Split screen: odd particles belong to cat two's view, so each half carries half the density.
      const v = views[two ? i & 1 : 0];
      st.focus = v === views[1] ? focusB : focusA;
      if (kind === 'leaves') m.stepLeaf(i, dt, out);
      else if (kind === 'spray') m.stepSpray(i, dt, out);
      else if (kind === 'moths') m.stepMoth(i, dt, t, out);
      else m.stepDrifter(i, dt, out);
      // Keep-clear: the lens, the cat, and the line between them.
      const dx = out.x - /** @type {NonNullable<typeof v.cam>} */ (v.cam).x;
      const dy = out.y - /** @type {NonNullable<typeof v.cam>} */ (v.cam).y;
      const dz = out.z - /** @type {NonNullable<typeof v.cam>} */ (v.cam).z;
      let f = smooth(keepIn, keepIn + KEEP_FADE, Math.sqrt(dx * dx + dy * dy + dz * dz));
      if (v.has && f > 0) {
        const cx = out.x - v.mid.x;
        const cy = out.y - v.mid.y;
        const cz = out.z - v.mid.z;
        f *= smooth(CAT_CLEAR + pad, CAT_CLEAR + pad + 0.3, Math.sqrt(cx * cx + cy * cy + cz * cz));
        const u = clamp((dx * v.sx + dy * v.sy + dz * v.sz) / v.sl2, 0, 1);
        const ex = dx - v.sx * u;
        const ey = dy - v.sy * u;
        const ez = dz - v.sz * u;
        f *= smooth(SIGHT_CLEAR + pad, SIGHT_CLEAR + pad + 0.2, Math.sqrt(ex * ex + ey * ey + ez * ez));
      }
      const a = alpha[i] * f;
      const visible = a > 0.004;
      if (visible) visibleCount++;
      pos[i * 3] = out.x;
      pos[i * 3 + 1] = out.y;
      pos[i * 3 + 2] = out.z;
      col[i * 4] = rgb[i * 3] * tr;
      col[i * 4 + 1] = rgb[i * 3 + 1] * tg;
      col[i * 4 + 2] = rgb[i * 3 + 2] * tb;
      col[i * 4 + 3] = visible ? a : 0;
      // Size zero for an invisible point: the GPU drops it before any
      // fragment work, so a hidden particle costs a vertex and nothing more.
      size[i] = visible ? out.scale : 0;
      spin[i * 2] = out.rot;
      spin[i * 2 + 1] = out.squash;
    }
  }

  const map = makeSprite(KINDS[kind].sprite);
  const material = makeMaterial(KINDS[kind], map);
  const mesh = new THREE.Points(geometry, material);
  mesh.name = 'ambient';
  mesh.userData.ambient = kind;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  // Never culled: the points move every frame and a cached bounding sphere
  // would go stale (grass.js has the same note). Always near the view anyway.
  mesh.frustumCulled = false;
  scene.add(mesh);

  // update(t, intensity) — once per rendered frame, after the camera moved,
  // with exactly what wind.update and grass.update take (absolute elapsed
  // seconds; 1 = breeze, 1.7 in rain). dt is derived from t and capped, so a
  // long hitch (a backgrounded tab) does not fling every leaf to the ground.
  function update(t = 0, intensity = 1) {
    const dt = lastT === null ? 0 : clamp(t - lastT, 0, 0.1);
    lastT = t;
    simulate(t, dt, intensity);
    attrs.position.needsUpdate = true;
    attrs.color.needsUpdate = true;
    attrs.aSize.needsUpdate = true;
    attrs.aSpin.needsUpdate = true;
  }

  // Prewarm: run ten seconds of leaf-fall up front so the first frame already
  // has leaves at every height, not a sky full of leaves letting go at once.
  // Run on time before 0, so the walk's own t starts where it always does.
  if (prewarm && kind !== 'moths') {
    for (let s = -10; s < 0; s += 0.1) simulate(s, 0.1, 1);
  }
  update(0, 1);

  function dispose() {
    scene.remove(mesh);
    geometry.dispose();
    material.dispose();
    map.dispose();
  }

  return {
    mesh, kind, capacity: cap, anchors,
    get visibleCount() { return visibleCount; },
    get wet() { return st.wet; },
    update, dispose,
    // Split screen (coop/splitsys.js): cat two's camera and position; live for a few updates, so it lapses by itself.
    setSecond(/** @type {import('three').Camera} */ cam, /** @type {import('../types/render.js').XYZ | null} */ catPos) { second.camera = cam; second.cat = catPos; second.ttl = 3; },
  };
}