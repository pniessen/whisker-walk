// The cue language's marks (docs/superpowers/specs/2026-12-08-cue-language-design.md): five builders, so every system looks the same. The colours are cues.js's.
// Each builder returns { obj, update(dt, cat?), dispose() }: geometries and textures are shared, nothing is allocated per frame,
// and `reduced` (reduced motion) holds the motion still. Not start-up code: the lazy chunks that draw marks import it (the jobs kit, later the stories).
import { AdditiveBlending, Box3, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three';
import { CUE, cueCss } from './cues.js';
import { stillMotion } from './reducedmotion.js';

// ---- shared pieces, made on first use ----------------------------------------------------------------------------------------
/** @type {{ star?: SpriteMaterial, col?: CylinderGeometry, disc?: RingGeometry, ring?: RingGeometry, paw?: CanvasTexture, plane?: PlaneGeometry }} */ const S = {};
const tex = (/** @type {number} */ w, /** @type {(g: CanvasRenderingContext2D) => void} */ draw) => {
  const c = document.createElement('canvas');
  c.width = c.height = w;
  draw(/** @type {CanvasRenderingContext2D} */ (c.getContext('2d')));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};
const flag = (/** @type {import('three').Object3D} */ o) => { o.userData.noMerge = true; o.userData.noCast = true; o.castShadow = false; o.receiveShadow = false; return o; };
const mat = (/** @type {number} */ color, /** @type {number} */ opacity, /** @type {object} */ more = {}) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide, fog: false, ...more });
const free = (/** @type {import('three').Object3D} */ o, /** @type {import('three').Material[]} */ own) => { o.parent?.remove(o); for (const m of own) m.dispose(); };

// ---- the limits (owner 2026-12-10: the marks help, they never fill the screen) -----------------------------------------------------------
// Every Twinkle and every set of Call rings is listed here, whoever made it, and just before each frame is drawn it is decided which show: at most STARS
// stars, the nearest to the cat among those in view and within STAR_RANGE (the current job's or story's own come first); at most ONE set of rings, within
// RING_RANGE, none while a card or popup is up. A far target keeps only the map pin (and the Pillar when the help ladder asks). A mark held back has its
// material off; `obj.visible` stays its owner's.
export const STARS = 2, STAR_RANGE = 8, RING_RANGE = 15; // (metres)
export const RING_FAINT = 0.4; // the most a call ring is ever opaque
export const STAR_SIZE = 0.5, STAR_LIFT = 0.9; // metres: a star is about the size of what lies under it, STAR_LIFT above its foot, and does not grow with distance
/** @typedef {{ obj: import('three').Object3D, mats: import('three').Material[], rings: boolean, job: boolean, cat: { x: number, z: number } | null, d: number }} Mark */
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
/** Which marks of `scene` show in the frame `camera` is about to draw. */
export function limitMarks(/** @type {import('three').Object3D} */ scene, /** @type {import('three').Camera} */ camera) {
  let cat = /** @type {{ x: number, z: number } | null} */ (null);
  for (const m of marks) if (m.cat) { let o = m.obj; while (o.parent) o = o.parent; if (o === scene) { cat = m.cat; break; } }
  const at = cat ?? camera.position, card = cardUp();
  let first = /** @type {Mark | null} */ (null), second = /** @type {Mark | null} */ (null), ring = /** @type {Mark | null} */ (null);
  for (const m of marks) {
    let o = m.obj, seen = true;
    for (; o.parent; o = o.parent) seen &&= o.visible;
    if (o !== scene) continue;
    shows(m, false);
    if (!seen) continue;
    m.d = Math.hypot(at.x - m.obj.position.x, at.z - m.obj.position.z);
    if (m.rings) { if (!card && m.d <= RING_RANGE && better(m, ring)) ring = m; continue; }
    if (m.d > STAR_RANGE || !inView(m.obj, camera)) continue;
    if (better(m, first)) { second = first; first = m; } else if (better(m, second)) second = m;
  }
  if (first) shows(first, true);
  if (second) shows(second, true);
  if (ring) shows(ring, true);
}
// The scene asks before every frame it draws; hooked the first time a mark is put in it.
function watch(/** @type {Mark} */ m) {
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
export function twinkle(/** @type {{ x: number, y?: number, z: number }} */ at, { size = STAR_SIZE, reduced = false, job = false } = {}) {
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
  /** @type {Mark} */ const mark = { obj: s, mats: [s.material], rings: false, job, cat: null, d: 0 };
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

// Pillar: "go here". A soft gold column, brightest at the foot, that fades as the cat gets close. Callers keep at most one in view.
const BANDS = 5, FOOT_LIFT = 0.05; // the foot disc sits just above the ground the group stands on
export function pillar(/** @type {{ x: number, y?: number, z: number }} */ at, { height = 24, radius = 0.8 } = {}) {
  S.col ??= new CylinderGeometry(1, 1.2, 1, 14, 1, true);
  S.disc ??= new RingGeometry(0, 1, 28).rotateX(-Math.PI / 2);
  const g = flag(new Group());
  g.name = 'cue:pillar'; g.position.set(at.x, at.y ?? 0, at.z);
  /** @type {MeshBasicMaterial[]} */ const mats = [];
  for (let i = 0; i < BANDS; i++) {
    const m = new Mesh(S.col, mat(CUE.go, 0, { blending: AdditiveBlending })); mats.push(m.material);
    m.scale.set(radius * (1 - 0.07 * i), height / BANDS, radius * (1 - 0.07 * i)); m.position.y = ((i + 0.5) * height) / BANDS; g.add(flag(m));
  }
  const foot = new Mesh(S.disc, mat(CUE.go, 0, { blending: AdditiveBlending })); foot.scale.setScalar(radius * 2.2); foot.position.y = FOOT_LIFT; g.add(flag(foot)); mats.push(foot.material);
  const upd = (/** @type {{ x: number, z: number } | undefined} */ cat) => {
    const d = cat ? Math.hypot(cat.x - g.position.x, cat.z - g.position.z) : 99, f = Math.min(1, Math.max(0, (d - 3) / 14));
    for (let i = 0; i < BANDS; i++) mats[i].opacity = 0.7 * (1 - i / BANDS) ** 1.2 * f;
    mats[BANDS].opacity = 0.6 * f;
    const w = cat ? Math.max(1, d / 20) : 1; g.scale.set(w, 1, w); // wider from far off: seen across the whole place
    g.visible = f > 0.01;
  };
  upd(undefined);
  return { obj: g, update: (/** @type {number} */ _dt, /** @type {{ x: number, z: number }} */ cat) => upd(cat), dispose: () => free(g, mats) };
}

// Call rings: "someone is calling you". Faint pale rings spreading on the ground from the caller; `at` is read each frame, so it can follow a walking caller.
// `job`: the caller the current job or story step wants (kept before any other set).
export function callRings(/** @type {() => { x: number, y?: number, z: number } | null | undefined} */ at, { reduced = false, max = 1.8, job = false } = {}) {
  S.ring ??= new RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2); // a band, so from a distance and a low angle it still reads as a ring on the ground, never a sparkle
  const g = flag(new Group());
  g.name = 'cue:rings';
  reduced = stillMotion(reduced);
  const ms = [0, 1, 2].map(() => { const m = flag(new Mesh(S.ring, mat(CUE.call, 0))); g.add(m); return m; });
  const mats = ms.map((m) => /** @type {MeshBasicMaterial} */ (m.material));
  /** @type {Mark} */ const mark = { obj: g, mats, rings: true, job, cat: null, d: 0 };
  watch(mark);
  let t = 0;
  const upd = () => {
    const p = at();
    g.visible = !!p;
    if (p) g.position.set(p.x, (p.y ?? 0) + 0.08, p.z);
    for (let i = 0; i < ms.length; i++) {
      const u = reduced ? 0.35 + 0.3 * i : (((t / 3.2 - i / 3) % 1) + 1) % 1;
      ms[i].scale.setScalar(0.3 + max * u); mats[i].opacity = RING_FAINT * (1 - u) ** 1.1;
    }
  };
  upd();
  return { obj: g, update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat = null) { t += dt; mark.cat = cat ?? mark.cat; upd(); }, dispose: () => free(g, mats) };
}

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
export function pawTrail(/** @type {{ x: number, y?: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to, { steps = 6, size = 0.5 } = {}) {
  const g = flag(new Group());
  g.name = 'cue:trail';
  /** @type {MeshBasicMaterial[]} */ const own = [];
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1;
  for (let i = 0; i < steps; i++) {
    const u = (i + 0.5) / steps, side = i % 2 ? 1 : -1;
    const m = pawDecal(Math.atan2(dx, dz), 0.95 - 0.35 * u, size); own.push(/** @type {MeshBasicMaterial} */ (m.material));
    m.position.set(from.x + dx * u - (dz / d) * 0.22 * side, (from.y ?? 0) + 0.06, from.z + dz * u + (dx / d) * 0.22 * side);
    g.add(m);
  }
  return { obj: g, update() {}, dispose: () => free(g, own) };
}

// Celebration: "you did it". A short burst of confetti, white and many colours, never a gold star. update(dt) says whether it is still going.
const CONFETTI = [0xffffff, 0xff6f86, 0x6fe88a, 0x6fb4ff, 0xc78bff];
export const BURST_SECONDS = 1.4;
export function burst(/** @type {{ x: number, y?: number, z: number }} */ at, { reduced = false, bits = 25 } = {}) {
  const g = flag(new Group());
  g.name = 'cue:burst'; g.position.set(at.x, (at.y ?? 0) + 0.6, at.z);
  reduced = stillMotion(reduced);
  const own = CONFETTI.map((c) => new SpriteMaterial({ color: c, transparent: true, depthWrite: false, fog: false }));
  const parts = Array.from({ length: bits }, (_, i) => {
    const s = flag(new Sprite(own[i % own.length])), a = i * 2.4, r = 0.45 + 0.55 * ((i * 7) % bits) / bits;
    s.scale.setScalar(0.09); g.add(s);
    return { s, vx: Math.cos(a) * r, vy: 0.5 + 0.9 * ((i * 3) % bits) / bits, vz: Math.sin(a) * r };
  });
  let t = 0;
  const upd = () => {
    const u = reduced ? 0.4 : Math.min(1, t / BURST_SECONDS);
    for (const p of parts) p.s.position.set(p.vx * u * 1.4, p.vy * u * 2.2 - 1.6 * u * u, p.vz * u * 1.4);
    for (const m of own) m.opacity = reduced ? 1 - t / BURST_SECONDS : 1 - u ** 3;
  };
  upd();
  return { obj: g, update(/** @type {number} */ dt) { t += dt; upd(); return t < BURST_SECONDS; }, dispose: () => free(g, own) };
}

/** The longest side of an object's box, in metres (how big a carried thing is drawn). */
export function widest(/** @type {import('three').Object3D} */ o) {
  const s = new Box3().setFromObject(o).getSize(new Vector3());
  return Math.max(s.x, s.y, s.z);
}
