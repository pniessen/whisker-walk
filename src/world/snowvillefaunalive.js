// SNOWVILLE'S FAUNA ON A WALK. The beauty passes still decide where every animal is and what it is doing, in their own slots of the pooled Points (pass 12's night layer, pass 11's marks, pass 5's
// living dots). Each frame this reads those slots: an animal within NEAR of her cat is drawn as its 3D shape (snowvillefauna.js) and its flat sprite is hidden (an `aH` attribute shrinks that point
// to nothing); farther off, where a sprite is a few pixels, the sprite stays. All the shapes shown share ONE non-casting mesh, resized only when the set of animals changes, so the frame counts only
// what is drawn. Reads no clock and no random number; reduced motion needs nothing special (the passes hold still and so do the shapes). Story stage; start-up never imports it.
import * as THREE from 'three';
import * as P from './snowvilleplan.js';
import * as G from './snowvillefauna.js';
import { windowSpot, stepSpot, CATSIT } from './snowvillesmall20.js';
import { PECKB } from './snowvillesmall28.js';
import { JAYDN } from './snowvillesmall29.js';

export const NEAR = Object.freeze({ big: 17, small: 9, keep: 2 }); // metres from her cat; a shape already shown stays `keep` metres longer (no flicker at the edge)
const SZ = 1.55; // (a point's size in the night and marks layers is metres times this)

/** every shape by name: [builder, how far it is drawn] */
const KINDS = Object.freeze(/** @type {Record<string, [() => THREE.BufferGeometry, number]>} */ ({
  foxSit: [G.foxSitGeometry, NEAR.big], foxCurl: [G.foxCurlGeometry, NEAR.big], foxStand: [() => G.foxStandGeometry(0), NEAR.big], foxTrotA: [() => G.foxStandGeometry(1), NEAR.big], foxTrotB: [() => G.foxStandGeometry(-1), NEAR.big], foxDive: [G.foxDiveGeometry, NEAR.big],
  bunny: [G.snowBunnyGeometry, NEAR.big], snowcat0: [() => G.snowCatGeometry(0), NEAR.big], snowcat1: [() => G.snowCatGeometry(1), NEAR.big], snowcat2: [() => G.snowCatGeometry(2), NEAR.big], snowcat3: [() => G.snowCatGeometry(3), NEAR.big], snowcat4: [() => G.snowCatGeometry(4), NEAR.big],
  hare: [G.snowHareGeometry, NEAR.big], owl: [G.owlGeometry, NEAR.big], duck: [() => G.duckGeometry(false), NEAR.big], duckling: [() => G.duckGeometry(true), NEAR.small], deerA: [() => G.reindeerGeometry(1), NEAR.big], deerB: [() => G.reindeerGeometry(-1), NEAR.big],
  squirrel: [G.squirrelGeometry, NEAR.small], mouse: [G.mouseGeometry, NEAR.small], mound: [G.moundGeometry, NEAR.small], bowl: [G.bowlGeometry, NEAR.small], lantern: [G.iceLanternGeometry, Infinity], // (never a disc: its far picture is a big soft ball at head height)
  cardinal: [() => G.cardinalGeometry(false), NEAR.small], cardinalUp: [() => G.cardinalGeometry(true), NEAR.small], crow: [() => G.crowGeometry(false), NEAR.small], crowFly: [() => G.crowGeometry(true), NEAR.small], jay: [() => G.jayGeometry(false), NEAR.small], jayDown: [() => G.jayGeometry(true), NEAR.small],
  chickadee: [G.chickadeeGeometry, NEAR.small], pecker: [() => G.woodpeckerGeometry(false), NEAR.small], peckerPeck: [() => G.woodpeckerGeometry(true), NEAR.small], catSit: [() => G.villageCatGeometry(false), NEAR.small], catLoaf: [() => G.villageCatGeometry(true), NEAR.small],
}));
export const FAUNA_KINDS = Object.freeze(Object.keys(KINDS));
/** @typedef {ReturnType<typeof import('./snowvillenight.js').createNight>} Night */
/** @typedef {ReturnType<typeof import('./snowvillemark.js').createMarks>} Marks */
/** @typedef {ReturnType<typeof import('./snowvilleliving.js').createLiving>} Living */

/** @typedef {{ key: string, kind: string, x: number, y: number, z: number, yaw: number, s: number }} Item */
/** The one mesh that holds every shape being shown. `show(key, kind, x, y, z, yaw, s)` each frame for what should be seen (it answers whether the shape is drawn, so the caller can hide the sprite), then `commit()`. */
export function createFaunaMesh(/** @type {THREE.Scene} */ scene) {
  const shapes = /** @type {Map<string, THREE.BufferGeometry>} */ (new Map());
  const shape = (/** @type {string} */ k) => { let g = shapes.get(k); if (!g) shapes.set(k, g = KINDS[k][0]()); return g; };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  let mesh = /** @type {THREE.Mesh | null} */ (null);
  const items = /** @type {Item[]} */ ([]); let n = 0; let sig = ''; let want = '';
  let shown = new Set(); let next = new Set();
  const written = /** @type {string[]} */ ([]);
  const at = { x: 0, z: 0 };
  return {
    shapes,
    get mesh() { return mesh; },
    get count() { return n; },
    items,
    begin(/** @type {number} */ x, /** @type {number} */ z) { at.x = x; at.z = z; n = 0; want = ''; next.clear(); },
    show(/** @type {string} */ key, /** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, s = 1) {
      if (Math.hypot(x - at.x, z - at.z) > KINDS[kind][1] + (shown.has(key) ? NEAR.keep : 0)) return false;
      const it = items[n] ?? (items[n] = { key, kind, x, y, z, yaw, s });
      it.key = key; it.kind = kind; it.x = x; it.y = y; it.z = z; it.yaw = yaw; it.s = s; n++; next.add(key); want += kind + ',';
      return true;
    },
    commit() {
      const swap = shown; shown = next; next = swap;
      if (!n) { if (mesh) mesh.visible = false; return; }
      if (!mesh) {
        mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.name = 'snowville:fauna'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
        Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true }); scene.add(mesh);
      }
      mesh.visible = true;
      if (want !== sig) { // another set of animals: a geometry of exactly their size
        sig = want; let v = 0; for (let i = 0; i < n; i++) v += shape(items[i].kind).attributes.position.count;
        const geo = new THREE.BufferGeometry();
        for (const a of ['position', 'normal', 'color']) geo.setAttribute(a, new THREE.BufferAttribute(new Float32Array(v * 3), 3));
        mesh.geometry.dispose(); mesh.geometry = geo; written.length = 0;
      }
      const A = mesh.geometry.attributes; const pos = /** @type {Float32Array} */ (A.position.array); const nor = /** @type {Float32Array} */ (A.normal.array); const col = /** @type {Float32Array} */ (A.color.array);
      let o = 0; let moved = false;
      for (let i = 0; i < n; i++) {
        const it = items[i]; const g = shape(it.kind); const p = g.attributes.position.array; const q = g.attributes.normal.array;
        const stamp = `${it.x.toFixed(3)} ${it.y.toFixed(3)} ${it.z.toFixed(3)} ${it.yaw.toFixed(3)} ${it.s.toFixed(3)}`;
        if (written[i] !== stamp) {
          written[i] = stamp; moved = true; const s = Math.sin(it.yaw) * it.s; const c = Math.cos(it.yaw) * it.s;
          for (let j = 0; j < p.length; j += 3) {
            pos[o + j] = it.x + p[j] * c + p[j + 2] * s; pos[o + j + 1] = it.y + p[j + 1] * it.s; pos[o + j + 2] = it.z - p[j] * s + p[j + 2] * c;
            nor[o + j] = (q[j] * c + q[j + 2] * s) / it.s; nor[o + j + 1] = q[j + 1]; nor[o + j + 2] = (-q[j] * s + q[j + 2] * c) / it.s;
          }
          col.set(g.attributes.color.array, o);
        }
        o += p.length;
      }
      if (moved) { A.position.needsUpdate = true; A.normal.needsUpdate = true; A.color.needsUpdate = true; }
    },
    dispose() { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); } for (const g of shapes.values()) g.dispose(); mat.dispose(); },
  };
}

/** Give a Points layer an `aH` flag per point (1: this point is drawn as a shape instead) and teach its shader to drop it. */
function hider(/** @type {THREE.Points} */ points) {
  const flags = new Float32Array(points.geometry.attributes.position.count);
  points.geometry.setAttribute('aH', new THREE.BufferAttribute(flags, 1));
  const mat = /** @type {THREE.PointsMaterial} */ (points.material); const first = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, renderer) => { first.call(mat, sh, renderer); sh.vertexShader = 'attribute float aH;\n' + sh.vertexShader.replace('gl_PointSize = size * aS;', 'gl_PointSize = size * aS * ( 1.0 - aH );'); };
  mat.customProgramCacheKey = () => `fauna:${points.name}`;
  return flags;
}

/**
 * @param {{ scene: THREE.Scene, night?: Night | null, marks?: Marks | null, living?: Living | null }} o the layers whose animals are drawn as shapes
 * @returns {{ step: (cat?: { x: number, z: number } | null) => void, dispose: () => void, fauna: ReturnType<typeof createFaunaMesh> }}
 */
export function createFauna({ scene, night = null, marks = null, living = null }) {
  const fauna = createFaunaMesh(scene);
  const layers = /** @type {{ points: THREE.Points, flags: Float32Array, draw: () => void }[]} */ ([]);
  const layer = (/** @type {THREE.Points | undefined} */ points, /** @type {(flags: Float32Array) => void} */ read) => { if (!points?.geometry) return; const flags = hider(points); layers.push({ points, flags, draw: () => read(flags) }); };
  if (night) layer(night.points, (flags) => nightAnimals(night, fauna, flags, cat, heading));
  if (marks) layer(marks.points, (flags) => markAnimals(marks, fauna, flags));
  if (living) layer(living.points, (flags) => livingAnimals(living, fauna, flags));
  const was = /** @type {Map<number, { x: number, z: number, yaw: number }>} */ (new Map());
  const cat = { x: /** @type {number} */ (P.SNOWVILLE_SPAWN.x), z: /** @type {number} */ (P.SNOWVILLE_SPAWN.z) };
  /** which way something that walks is heading: the way it last moved, else `rest` */
  const heading = (/** @type {number} */ key, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rest) => {
    let w = was.get(key); if (!w) was.set(key, w = { x, z, yaw: rest });
    const dx = x - w.x; const dz = z - w.z; if (dx * dx + dz * dz > 1e-5) { w.yaw = Math.atan2(dx, dz); w.x = x; w.z = z; }
    return w.yaw;
  };
  return {
    fauna,
    step(/** @type {{ x: number, z: number } | null | undefined} */ at) {
      if (at) { cat.x = at.x; cat.z = at.z; }
      fauna.begin(cat.x, cat.z);
      for (const L of layers) { L.flags.fill(0); L.draw(); L.points.geometry.attributes.aH.needsUpdate = true; }
      fauna.commit();
    },
    dispose() { fauna.dispose(); },
  };
}

/** the slots of a Points layer: read one (is it showing? where?), hide some */
function slots(/** @type {THREE.Points} */ points, /** @type {Float32Array} */ flags) {
  const A = points.geometry.attributes; const p = A.position.array; const col = A.color.array; const sz = A.aS.array; const cell = A.aK?.array;
  return {
    on: (/** @type {number} */ i) => sz[i] > 0 && col[i * 4 + 3] > 0.45,
    x: (/** @type {number} */ i) => p[i * 3], y: (/** @type {number} */ i) => p[i * 3 + 1], z: (/** @type {number} */ i) => p[i * 3 + 2],
    size: (/** @type {number} */ i) => sz[i] / SZ, cell: (/** @type {number} */ i) => Math.abs(cell?.[i] ?? 0), mirrored: (/** @type {number} */ i) => (cell?.[i] ?? 0) < 0,
    hide: (/** @type {number} */ i, n = 1) => { flags.fill(1, i, i + n); },
  };
}
const toward = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ c) => Math.atan2(c.x - x, c.z - z);
const ground = (/** @type {number} */ x, /** @type {number} */ z) => P.snowY(x, z);

/** Pass 12's night layer: the animals of passes 15 to 29, each found by its pass's own slot offsets. */
function nightAnimals(/** @type {Night} */ night, /** @type {ReturnType<typeof createFaunaMesh>} */ F, /** @type {Float32Array} */ flags, /** @type {{ x: number, z: number }} */ cat, /** @type {(k: number, x: number, z: number, rest: number) => number} */ head) {
  const S = slots(night.points, flags); const o = night.offsets;
  const draw = (/** @type {number} */ i, /** @type {string} */ kind, /** @type {number} */ y, /** @type {number} */ yaw, s = 1) => F.show(`n${i}`, kind, S.x(i), y, S.z(i), yaw, s);
  beasts(night, o, S, F, cat, head, draw);
  birds(night, o, S, F, cat, head, draw);
}
/** the dog's place (the camp fox), the mouse, the snow bunny, the reindeer, the squirrel, the mousing fox */
function beasts(/** @type {Night} */ night, /** @type {Night['offsets']} */ o, /** @type {ReturnType<typeof slots>} */ S, /** @type {ReturnType<typeof createFaunaMesh>} */ F, /** @type {{ x: number, z: number }} */ cat, /** @type {(k: number, x: number, z: number, rest: number) => number} */ head, /** @type {(i: number, kind: string, y: number, yaw: number, s?: number) => boolean} */ draw) {
  let k = o.small + night.small.offsets.dog;
  const up = S.on(k + 2); const d = up ? k + 2 : k + 1; // (curled asleep, or sitting up to look at her: the pass cross-fades its two pictures)
  if (S.on(d) && F.show('campfox', up ? 'foxSit' : 'foxCurl', S.x(d), ground(S.x(d), S.z(d)), S.z(d), up ? toward(S.x(d), S.z(d), cat) : -1.9, 1.05)) {
    S.hide(k + 1, 2);
    if (F.show('campbowl', 'bowl', S.x(d) + (S.x(k + 3) - S.x(d)) * 0.45, ground(S.x(k + 3), S.z(k + 3)), S.z(k + 3), 0)) S.hide(k + 3);
  }
  k = o.small + night.small.offsets.mouse;
  const n = night.small.offsets.bunny - night.small.offsets.mouse - 3;
  for (let j = 0; j < n; j++) { const i = k + 1 + j; if (S.on(i) && draw(i, 'mound', ground(S.x(i), S.z(i)), 0, 1 - 0.1 * j)) S.hide(i); }
  const m = k + 1 + n; const lip = m + 1;
  if (S.on(m) && draw(m, 'mouse', S.y(m) - 0.4, toward(S.x(m), S.z(m), cat))) S.hide(m);
  if (S.on(lip) && draw(lip, 'mound', ground(S.x(lip), S.z(lip)), 0, 1.1)) S.hide(lip);
  k = o.small + night.small.offsets.bunny;
  if (S.on(k) && draw(k, 'bunny', ground(S.x(k), S.z(k)), 0)) S.hide(k, 9);
  k = o.small + night.small.offsets.deer + 1;
  if (S.on(k) && draw(k, S.cell(k) % 2 ? 'deerB' : 'deerA', ground(S.x(k), S.z(k)), head(k, S.x(k), S.z(k), Math.PI))) S.hide(k - 1, 2);
  k = o.small18 + night.small18.offsets.sq;
  if (S.on(k) && draw(k, 'squirrel', Math.max(ground(S.x(k), S.z(k)), S.y(k) - 0.55), head(k, S.x(k), S.z(k), S.mirrored(k) ? -1.2 : 1.2), 1.15)) S.hide(k);
  k = o.small27; // the mousing fox: trot, stand, leap, dive
  const cell = S.cell(k); const pose = night.small27.state.pose;
  const kind = pose === 4 ? 'foxDive' : pose === 0 ? (cell % 2 ? 'foxTrotB' : 'foxTrotA') : 'foxStand';
  if (S.on(k) && draw(k, kind, S.y(k) - (pose === 4 ? 0.36 : 0.5) * S.size(k), Math.PI / 2, 1)) S.hide(k, 2);
}
/** the cardinal, the crow, the cats, the woodpecker, the jay, the chickadees, and the hearth's ice lanterns */
function birds(/** @type {Night} */ night, /** @type {Night['offsets']} */ o, /** @type {ReturnType<typeof slots>} */ S, /** @type {ReturnType<typeof createFaunaMesh>} */ F, /** @type {{ x: number, z: number }} */ cat, /** @type {(k: number, x: number, z: number, rest: number) => number} */ head, /** @type {(i: number, kind: string, y: number, yaw: number, s?: number) => boolean} */ draw) {
  let k = o.small17 + night.small17.offsets.card;
  for (const i of [k, k + 1]) if (S.on(i)) { const up = S.y(i) - ground(S.x(i), S.z(i)) - 0.38; const flying = up > 0.55; if (draw(i, flying ? 'cardinalUp' : 'cardinal', ground(S.x(i), S.z(i)) + Math.max(0, up), head(i, S.x(i), S.z(i), toward(S.x(i), S.z(i), cat) + 0.9))) S.hide(i); }
  const lamps = night.small17.offsets.lamp; const nL = (night.small17.count - lamps) / 3;
  for (let j = 0; j < nL; j++) { const i = o.small17 + lamps + j * 3 + 1; if (S.on(i) && draw(i, 'lantern', ground(S.x(i), S.z(i)), 0, 1.1)) S.hide(i, 2); }
  k = o.small19 + night.small19.offsets.crow;
  if (S.on(k)) { const up = Math.max(0, S.y(k) - ground(S.x(k), S.z(k)) - 0.34); if (draw(k, up > 0.2 ? 'crowFly' : 'crow', ground(S.x(k), S.z(k)) + up, head(k, S.x(k), S.z(k), S.mirrored(k) ? -Math.PI / 2 : Math.PI / 2), 1.2)) S.hide(k); }
  const wins = night.small20.offsets.win; const nW = (night.small20.offsets.step - wins) / 3;
  for (let j = 0; j < nW; j++) { const i = o.small20 + wins + j * 3; const spot = windowSpot(j); if (S.on(i) && draw(i, 'catSit', S.y(i) - 0.42 * S.size(i) + 0.08, Math.atan2(spot.nx, spot.nz) + (S.mirrored(i) ? -0.35 : 0.35), 0.8)) S.hide(i, 3); }
  k = o.small20 + night.small20.offsets.step;
  if (S.on(k)) { const spot = stepSpot(); const sit = S.cell(k) === CATSIT; if (draw(k, sit ? 'catSit' : 'catLoaf', spot.y, Math.atan2(spot.nx, spot.nz) + (sit ? 0.25 : 0.9), 0.9)) S.hide(k, 2); }
  k = o.small28;
  if (S.on(k) && draw(k, S.cell(k) === PECKB ? 'peckerPeck' : 'pecker', S.y(k) - 0.25, Math.PI / 2, 1.2)) S.hide(k, 3);
  k = o.small29;
  if (S.on(k) && draw(k, S.cell(k) === JAYDN ? 'jayDown' : 'jay', S.y(k) - 0.3 * S.size(k), Math.PI / 2, 1.1)) S.hide(k, 2);
  const T = night.tales.offsets; const nB = (T.mitten - T.birds) / 3;
  for (let j = 0; j < nB; j++) { const i = o.tales + T.birds + j * 3; if (S.on(i) && draw(i, 'chickadee', S.y(i) - 0.2, toward(S.x(i), S.z(i), cat))) S.hide(i, 3); }
}
/** Pass 11's marks: the little snow cat, as far as she has built it. */
function markAnimals(/** @type {Marks} */ marks, /** @type {ReturnType<typeof createFaunaMesh>} */ F, /** @type {Float32Array} */ flags) {
  const S = slots(marks.points, flags); const { i, n, x, z, yaw } = marks.snowcat;
  if (S.on(i + 1) && F.show('snowcat', `snowcat${Math.min(4, marks.state.catVisits)}`, x, ground(x, z), z, yaw)) S.hide(i, n);
}
/** Pass 5's living dots: the lane hares, the treeline fox, the owls and the ducks say where they stand and which dots are theirs. */
function livingAnimals(/** @type {Living} */ living, /** @type {ReturnType<typeof createFaunaMesh>} */ F, /** @type {Float32Array} */ flags) {
  for (const a of living.animals) if (F.show(a.key, a.kind, a.x, a.y, a.z, a.yaw, a.s)) flags.fill(1, a.from, a.to);
}
