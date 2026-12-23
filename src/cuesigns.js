// The cue language's bigger signs: the Pillar ("go here"), the Call rings ("someone is calling you") and the confetti ("you did it").
// Beside cuemarks.js (the Twinkle, the paw trail and the limits) so that a chunk which only twinkles does not carry them. Same rules: shared
// shapes, nothing allocated per frame, `reduced` holds the motion still. Not start-up code.
import { AdditiveBlending, CylinderGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, Sprite, SpriteMaterial } from 'three';
import { CUE } from './cues.js';
import { stillMotion } from './reducedmotion.js';
import { RING_FAINT, flag, free, mat, watch } from './cuemarks.js';

/** @typedef {import('./cuemarks.js').Mark} Mark */
/** @type {{ col?: CylinderGeometry, disc?: RingGeometry, ring?: RingGeometry, thin?: RingGeometry }} */ const S = {};

// Pillar: "go here". A soft gold column, brightest at the foot, that fades as the cat gets close (to `keep`, until she stands on it). Callers keep at most one in view.
const BANDS = 5, FOOT_LIFT = 0.05; // the foot disc sits just above the ground the group stands on
export function pillar(/** @type {{ x: number, y?: number, z: number }} */ at, /** @type {{ height?: number, radius?: number, keep?: number, tag?: import('./cuemarks.js').HintTag }} */ { height = 24, radius = 0.8, keep = 0, tag } = {}) {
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
  /** @type {Mark} */ const mark = { obj: g, mats, rings: false, job: false, cat: null, d: 0, tag: tag ?? { cls: 2, next: true } };
  watch(mark);
  const upd = (/** @type {{ x: number, z: number } | undefined} */ cat) => {
    const d = cat ? Math.hypot(cat.x - g.position.x, cat.z - g.position.z) : 99, f = Math.min(1, Math.max(d > 1.5 ? keep : 0, (d - 3) / 14)); // `keep`: a floor, so a goal she is stuck beside still shows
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
// `soft`: smaller, thinner rings (the River: broad pale discs spread over the water and past its banks).
export function callRings(/** @type {() => { x: number, y?: number, z: number } | null | undefined} */ at, /** @type {{ reduced?: boolean, max?: number, job?: boolean, soft?: boolean, tag?: import('./cuemarks.js').HintTag }} */ { reduced = false, max = 1.8, job = false, soft = false, tag } = {}) {
  S.ring ??= new RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2); // a band, so from a distance and a low angle it still reads as a ring on the ground, never a sparkle
  const geo = soft ? (S.thin ??= new RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2)) : S.ring, from = soft ? 0.4 : 0.3, reach = soft ? 0.8 : max;
  const g = flag(new Group());
  g.name = 'cue:rings';
  reduced = stillMotion(reduced);
  const ms = [0, 1, 2].map(() => { const m = flag(new Mesh(geo, mat(CUE.call, 0))); g.add(m); return m; });
  const mats = ms.map((m) => /** @type {MeshBasicMaterial} */ (m.material));
  /** @type {Mark} */ const mark = { obj: g, mats, rings: true, job, cat: null, d: 0, tag: tag ?? { cls: job ? 0 : 4 } };
  watch(mark);
  let t = 0;
  const upd = () => {
    const p = at();
    g.visible = !!p;
    if (p) g.position.set(p.x, (p.y ?? 0) + 0.08, p.z);
    for (let i = 0; i < ms.length; i++) {
      const u = reduced ? 0.35 + 0.3 * i : (((t / 3.2 - i / 3) % 1) + 1) % 1;
      ms[i].scale.setScalar(from + reach * u); mats[i].opacity = RING_FAINT * (1 - u) ** 1.1;
    }
  };
  upd();
  return { obj: g, update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat = null) { t += dt; mark.cat = cat ?? mark.cat; upd(); }, dispose: () => free(g, mats) };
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
