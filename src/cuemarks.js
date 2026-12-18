// The cue language's marks (docs/superpowers/specs/2026-12-08-cue-language-design.md): the Twinkle, the paw trail and the limits on what shows. The Pillar, the Call rings and
// the confetti are in cuesigns.js, so the walk's own chunk need not carry them. The colours are cues.js's.
// Each builder returns { obj, update(dt, cat?), dispose() }: geometries and textures are shared, nothing is allocated per frame,
// and `reduced` (reduced motion) holds the motion still. Not start-up code: the lazy chunks that draw marks import it (the jobs kit, later the stories).
import { Box3, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three';
import { CUE, cueCss, cuesOn } from './cues.js';
import { stillMotion } from './reducedmotion.js';
import { note } from './diagnostics.js';

// ---- shared pieces, made on first use ----------------------------------------------------------------------------------------
/** @type {{ star?: SpriteMaterial, paw?: CanvasTexture, plane?: PlaneGeometry }} */ const S = {};
const tex = (/** @type {number} */ w, /** @type {(g: CanvasRenderingContext2D) => void} */ draw) => {
  const c = document.createElement('canvas');
  c.width = c.height = w;
  draw(/** @type {CanvasRenderingContext2D} */ (c.getContext('2d')));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};
export const flag = (/** @type {import('three').Object3D} */ o) => { o.userData.noMerge = true; o.userData.noCast = true; o.castShadow = false; o.receiveShadow = false; return o; };
export const mat = (/** @type {number} */ color, /** @type {number} */ opacity, /** @type {object} */ more = {}) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide, fog: false, ...more });
export const free = (/** @type {import('three').Object3D} */ o, /** @type {import('three').Material[]} */ own) => { o.parent?.remove(o); for (const m of own) m.dispose(); };

// ---- the limits (owner 2026-12-10: the marks help, they never fill the screen) -----------------------------------------------------------
// Every Twinkle and every set of Call rings is listed here, whoever made it, and just before each frame is drawn it is decided which show: at most STARS
// stars, the nearest to the cat among those in view and within STAR_RANGE (the current job's or story's own come first); at most ONE set of rings, within
// RING_RANGE, none while a card or popup is up. A far target keeps only the map pin (and the Pillar when the help ladder asks). A mark held back has its
// material off; `obj.visible` stays its owner's.
export const STARS = 2, STAR_RANGE = 8, RING_RANGE = 15; // (metres)
export const RING_FAINT = 0.4; // the most a call ring is ever opaque
export const STAR_SIZE = 0.5, STAR_LIFT = 0.9; // metres: a star is about the size of what lies under it, STAR_LIFT above its foot, and does not grow with distance
/** @typedef {{ cls?: 0|1|2|3|4, task?: string, next?: boolean, reach?: number }} HintTag */
/** @typedef {{ obj: import('three').Object3D, mats: import('three').Material[], rings: boolean, job: boolean, cat: { x: number, z: number } | null, d: number, tag?: HintTag, tier?: number }} Mark */
/** @type {Set<Mark>} */ const marks = new Set();
const CARDS = '#overlay:not(.hidden) .pause-card, [data-story-card], [role="dialog"], [role="alertdialog"]';
const CARD_LOOK = 250; // ms: the page is asked no more often
let cardAt = -Infinity, cardSeen = false, cardDoc = /** @type {unknown} */ (null);
function cardUp() {
  const doc = globalThis.document, now = performance.now();
  if (doc !== cardDoc || now - cardAt >= CARD_LOOK) {
    cardDoc = doc; cardAt = now; cardSeen = false;
    const list = doc?.querySelectorAll?.(CARDS);
    if (list) for (let i = 0; i < list.length; i++) if (/** @type {Element} */ (list[i]).getClientRects().length > 0) { cardSeen = true; break; } // (hidden ones have no box)
  }
  return cardSeen;
}
const eye = new Vector3();
// In this camera's view, a little past the edges.
function inView(/** @type {import('three').Object3D} */ o, /** @type {import('three').Camera} */ camera) {
  eye.setFromMatrixPosition(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  if (eye.z >= 0) return false;
  eye.applyMatrix4(camera.projectionMatrix);
  return Math.abs(eye.x) <= 1.1 && Math.abs(eye.y) <= 1.1;
}
const shows = (/** @type {Mark} */ m, /** @type {boolean} */ on) => { for (let i = 0; i < m.mats.length; i++) m.mats[i].visible = on; };
const better = (/** @type {Mark} */ a, /** @type {Mark | null} */ b) => !b || (a.job !== b.job ? a.job : a.d < b.d);
/** @type {Function | null} */ let decideTierFn = null;
/** @type {Promise<unknown> | null} */ let tierImportPromise = null;
/** Which marks of `scene` show in the frame `camera` is about to draw. */
export function limitMarks(/** @type {import('three').Object3D} */ scene, /** @type {import('three').Camera} */ camera) {
  let cat = /** @type {{ x: number, z: number } | null} */ (null);
  for (const m of marks) if (m.cat) { let o = m.obj; while (o.parent) o = o.parent; if (o === scene) { cat = m.cat; break; } }
  const at = cat ?? camera.position, card = cardUp();

  // Compute distances for all marks in this scene
  const sceneMarks = /** @type {Mark[]} */ ([]);
  for (const m of marks) {
    let o = m.obj, seen = true;
    for (; o.parent; o = o.parent) seen &&= o.visible;
    if (o !== scene || !seen) continue;
    m.d = Math.hypot(at.x - m.obj.position.x, at.z - m.obj.position.z);
    sceneMarks.push(m);
  }

  // Decide tiers if cues are on (cuetier is imported lazily only when first needed)
  if (cuesOn()) {
    if (decideTierFn) decideTierFn(sceneMarks, cat, camera);
    else if (!tierImportPromise) tierImportPromise = import('./cuetier.js').then((mod) => { decideTierFn = mod.decide; if (decideTierFn) decideTierFn(sceneMarks, cat, camera); return mod; }).catch((err) => { note('area', err); return null; }); // no tier chunk: the marks keep their default tier (not retried: this runs every frame)
  }

  // Show/hide based on tier
  let first = /** @type {Mark | null} */ (null), second = /** @type {Mark | null} */ (null), ring = /** @type {Mark | null} */ (null);
  for (const m of sceneMarks) {
    shows(m, false);
    if (m.rings) { if (!card && m.d <= RING_RANGE && better(m, ring)) ring = m; continue; }
    if (m.d > STAR_RANGE || !inView(m.obj, camera)) continue;
    if (better(m, first)) { second = first; first = m; } else if (better(m, second)) second = m;
  }
  if (first) shows(first, true);
  if (second) shows(second, true);
  if (ring) shows(ring, true);
}
// The scene asks before every frame it draws; hooked the first time a mark is put in it.
export function watch(/** @type {Mark} */ m) {
  m.obj.addEventListener('removed', () => marks.delete(m));
  m.obj.addEventListener('added', () => {
    marks.add(m);
    let o = m.obj;
    while (o.parent) o = o.parent;
    const scene = /** @type {import('three').Scene} */ (o);
    if (!scene.isScene || scene.userData.cueLimits) return;
    scene.userData.cueLimits = true;
    const before = scene.onBeforeRender;
    scene.onBeforeRender = (...a) => { before.apply(scene, a); limitMarks(scene, a[2]); };
  });
}

// Twinkle: "you can take or use this". One four-point warm-gold star, upright to the camera, swelling a little and slowly. `job`: the current job's or story's
// own thing (it is kept before a lying collectible when more than two are near).
export function twinkle(/** @type {{ x: number, y?: number, z: number }} */ at, /** @type {{ size?: number, reduced?: boolean, job?: boolean, tag?: HintTag }} */ { size = STAR_SIZE, reduced = false, job = false, tag } = {}) {
  S.star ??= new SpriteMaterial({ map: tex(128, (g) => {
    const h = g.createRadialGradient(64, 64, 0, 64, 64, 60);
    h.addColorStop(0, 'rgba(255,214,110,.55)'); h.addColorStop(1, 'rgba(255,200,60,0)');
    g.fillStyle = h; g.fillRect(0, 0, 128, 128);
    g.fillStyle = cueCss(CUE.take); g.strokeStyle = 'rgba(110,60,0,.8)'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, r = i % 2 ? 11 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    g.closePath(); g.stroke(); g.fill(); // (a dark rim so it parts from yellow litter on the ground)
    g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill();
  }), transparent: true, depthWrite: false, fog: false });
  const s = flag(new Sprite(S.star.clone()));
  s.name = 'cue:twinkle'; s.position.set(at.x, (at.y ?? 0) + STAR_LIFT, at.z); s.scale.setScalar(size); s.renderOrder = 5;
  /** @type {Mark} */ const mark = { obj: s, mats: [s.material], rings: false, job, cat: null, d: 0, tag: tag ?? (job ? { cls: 1, next: true } : { cls: 3 }) };
  watch(mark);
  reduced = stillMotion(reduced);
  let t = at.x * 7 + at.z * 3; // each star starts at its own point of the swell
  return {
    obj: s,
    move(/** @type {{ x: number, y?: number, z: number }} */ p) { s.position.set(p.x, (p.y ?? 0) + STAR_LIFT, p.z); },
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat = null) { t += dt; mark.cat = cat ?? mark.cat; s.scale.setScalar(size * (reduced ? 1 : 1 + 0.08 * Math.sin((t * 2 * Math.PI) / 4))); },
    dispose: () => free(s, [s.material]),
  };
}

// (Call rings belong on the thing to go to now, never a bystander: a caller farther than this from the goal gets none.)
export const RING_NEAR = 4;

// Paw trail: "follow this". Prints in ONE colour, from `from` to `to`, left and right in turn, fading out toward the end.
/** One print, flat on the ground, toes toward `yaw` (atan2(dx, dz) of the way it leads). Its material is its own (a caller may fade it); the shape is shared. */
export function pawDecal(yaw = 0, opacity = 0.95, size = 0.5) {
  S.paw ??= tex(64, (g) => {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 41, 15, 12, 0, 0, 7); g.fill();
    for (const [x, y, a] of [[13, 22, -0.4], [26, 13, -0.1], [38, 13, 0.1], [51, 22, 0.4]]) { g.beginPath(); g.ellipse(x, y, 6, 8, a, 0, 7); g.fill(); }
  });
  S.plane ??= new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const m = new Mesh(S.plane, mat(CUE.trail, opacity, { map: S.paw }));
  m.scale.setScalar(size); m.rotation.y = yaw + Math.PI; m.userData.sharedGeometry = true;
  flag(m);
  return m;
}
export function pawTrail(/** @type {{ x: number, y?: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to, { steps = 6, size = 0.5, via = /** @type {{ x: number, z: number }[]} */ ([]), lift = /** @type {(x: number, z: number) => number} */ (() => 0) } = {}) {
  const g = flag(new Group());
  g.name = 'cue:trail';
  /** @type {MeshBasicMaterial[]} */ const own = [];
  const pts = [from, ...via, to];
  const legs = pts.slice(1).map((b, i) => ({ a: pts[i], dx: b.x - pts[i].x, dz: b.z - pts[i].z, d: Math.hypot(b.x - pts[i].x, b.z - pts[i].z) || 1 }));
  const total = legs.reduce((sum, l) => sum + l.d, 0), prints = via.length ? Math.max(steps, Math.min(24, Math.round(total / 1.8))) : steps; // (the long way round gets more prints, so it has no gap)
  for (let i = 0; i < prints; i++) {
    const u = (i + 0.5) / prints, side = i % 2 ? 1 : -1;
    let s = u * total, n = 0;
    while (n < legs.length - 1 && s > legs[n].d) s -= legs[n++].d;
    const { a, dx, dz, d } = legs[n], x = a.x + (dx * s) / d, z = a.z + (dz * s) / d;
    const m = pawDecal(Math.atan2(dx, dz), 0.95 - 0.35 * u, size); own.push(/** @type {MeshBasicMaterial} */ (m.material));
    m.position.set(x - (dz / d) * 0.22 * side, (from.y ?? 0) + 0.06 + lift(x, z), z + (dx / d) * 0.22 * side);
    g.add(m);
  }
  return { obj: g, update() {}, dispose: () => free(g, own) };
}

/** The longest side of an object's box, in metres (how big a carried thing is drawn). */
export function widest(/** @type {import('three').Object3D} */ o) {
  const s = new Box3().setFromObject(o).getSize(new Vector3());
  return Math.max(s.x, s.y, s.z);
}
