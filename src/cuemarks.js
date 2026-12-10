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

// Twinkle: "you can take or use this". One four-point warm-gold star, upright to the camera, swelling slowly (about 3 s).
const FAR = 12; // metres: past this the star and the column grow with distance, so they keep their size on screen (fog and rain do not hide them)
export function twinkle(/** @type {{ x: number, y?: number, z: number }} */ at, { size = 1.7, reduced = false } = {}) {
  S.star ??= new SpriteMaterial({ map: tex(128, (g) => {
    const h = g.createRadialGradient(64, 64, 0, 64, 64, 60);
    h.addColorStop(0, 'rgba(255,214,110,.55)'); h.addColorStop(1, 'rgba(255,200,60,0)');
    g.fillStyle = h; g.fillRect(0, 0, 128, 128);
    g.fillStyle = cueCss(CUE.take); g.strokeStyle = 'rgba(110,60,0,.8)'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, r = i % 2 ? 11 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    g.closePath(); g.stroke(); g.fill(); // (a dark rim so it parts from yellow litter on the ground)
    g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill();
  }), transparent: true, depthWrite: false, fog: false });
  const s = flag(new Sprite(S.star));
  s.name = 'cue:twinkle'; s.position.set(at.x, (at.y ?? 0) + 0.9, at.z); s.scale.setScalar(size); s.renderOrder = 5;
  reduced = stillMotion(reduced);
  let t = at.x * 7 + at.z * 3, k = 1; // each star starts at its own point of the swell; k: the growth with distance
  s.onBeforeRender = (_r, _s, camera) => { k = Math.max(1, Math.hypot(camera.position.x - s.position.x, camera.position.y - s.position.y, camera.position.z - s.position.z) / FAR); };
  return { obj: s, move(/** @type {{ x: number, y?: number, z: number }} */ p) { s.position.set(p.x, (p.y ?? 0) + 0.9, p.z); }, update(/** @type {number} */ dt) { t += dt; s.scale.setScalar(size * k * (reduced ? 1 : 1 + 0.18 * Math.sin((t * 2 * Math.PI) / 3))); }, dispose: () => free(s, []) };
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

// Call rings: "someone is calling you". Pale rings spreading on the ground from the caller; `at` is read each frame, so it can follow a walking caller.
export function callRings(/** @type {() => { x: number, y?: number, z: number } | null | undefined} */ at, { reduced = false, max = 3.4 } = {}) {
  S.ring ??= new RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2); // a broad band, so from a distance and a low angle it still reads as a ring on the ground, never a sparkle
  const g = flag(new Group());
  g.name = 'cue:rings';
  reduced = stillMotion(reduced);
  const ms = [0, 1, 2].map(() => { const m = flag(new Mesh(S.ring, mat(CUE.call, 0))); g.add(m); return m; });
  let t = 0, k = 1; // k: growth with distance (past 10 m the rings keep their size on screen)
  ms[0].onBeforeRender = (_r, _s, camera) => { k = Math.max(1, Math.hypot(camera.position.x - g.position.x, camera.position.y - g.position.y, camera.position.z - g.position.z) / 10); };
  const upd = () => {
    const p = at();
    g.visible = !!p;
    if (p) g.position.set(p.x, (p.y ?? 0) + 0.08, p.z);
    ms.forEach((m, i) => {
      const u = reduced ? 0.35 + 0.3 * i : (((t / 2.4 - i / 3) % 1) + 1) % 1;
      m.scale.setScalar(k * (0.4 + max * u)); /** @type {MeshBasicMaterial} */ (m.material).opacity = 0.9 * (1 - u) ** 1.1;
    });
  };
  upd();
  return { obj: g, update(/** @type {number} */ dt) { t += dt; upd(); }, dispose: () => free(g, ms.map((m) => /** @type {MeshBasicMaterial} */ (m.material))) };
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
// The Docks' canal (world/docks.js: |z| <= 3.5) has two dry crossings, the main bridge (x 0) and the plank bridge (x -24): a trail leads over one, never into the water.
const CANAL = 3.5, BRIDGES = [{ x: 0, end: 7.5, deck: 6.5, half: 2.5, lift: 0.2 }, { x: -24, end: 6.5, deck: 5.5, half: 1.1, lift: 0.1 }];
/** The corners a trail turns between `from` and `to` (none: it runs straight). */
export function trailVia(/** @type {string | undefined} */ place, /** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) {
  if (place !== 'docks' || Math.abs(to.z) < CANAL) return [];
  const side = Math.sign(to.z), onBridge = Math.abs(from.z) < CANAL;
  if (!onBridge && Math.sign(from.z) === side) return [];
  const length = (/** @type {typeof BRIDGES[number]} */ b) => Math.hypot(from.x - b.x, from.z + side * b.end) + Math.hypot(to.x - b.x, to.z - side * b.end);
  const b = length(BRIDGES[0]) <= length(BRIDGES[1]) ? BRIDGES[0] : BRIDGES[1];
  return onBridge ? [{ x: b.x, z: side * b.end }] : [{ x: b.x, z: -side * b.end }, { x: b.x, z: side * b.end }];
}
const deckLift = (/** @type {string | undefined} */ place, /** @type {number} */ x, /** @type {number} */ z) => (place === 'docks' ? BRIDGES.find((b) => Math.abs(x - b.x) < b.half && Math.abs(z) < b.deck)?.lift ?? 0 : 0);
export function pawTrail(/** @type {{ x: number, y?: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to, { steps = 6, size = 0.5, place = /** @type {string | undefined} */ (undefined) } = {}) {
  const g = flag(new Group());
  g.name = 'cue:trail';
  /** @type {MeshBasicMaterial[]} */ const own = [];
  const via = trailVia(place, from, to), pts = [from, ...via, to];
  const legs = pts.slice(1).map((b, i) => ({ a: pts[i], dx: b.x - pts[i].x, dz: b.z - pts[i].z, d: Math.hypot(b.x - pts[i].x, b.z - pts[i].z) || 1 }));
  const total = legs.reduce((sum, l) => sum + l.d, 0), prints = via.length ? Math.max(steps, Math.min(24, Math.round(total / 1.8))) : steps; // (the long way round gets more prints, so it has no gap)
  for (let i = 0; i < prints; i++) {
    const u = (i + 0.5) / prints, side = i % 2 ? 1 : -1;
    let s = u * total, n = 0;
    while (n < legs.length - 1 && s > legs[n].d) s -= legs[n++].d;
    const { a, dx, dz, d } = legs[n], x = a.x + (dx * s) / d, z = a.z + (dz * s) / d;
    const m = pawDecal(Math.atan2(dx, dz), 0.95 - 0.35 * u, size); own.push(/** @type {MeshBasicMaterial} */ (m.material));
    m.position.set(x - (dz / d) * 0.22 * side, (from.y ?? 0) + 0.06 + deckLift(place, x, z), z + (dx / d) * 0.22 * side);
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
