// THE TREEHOUSE VILLAGE: HOW STRONG ITS GLOWS MAY BE, AND WHEN A WINDOW'S LIGHT MAY SHOW (owner, 2026-12-10: "glow is too glowy"). Every halo, pool and borrowed light takes its ceiling from HALO,
// so the huts read as warm lit windows: no surface is pushed to white and her cat stays clear. A window's panes, halos and figure are drawn only when the window is really on show: seen from its front,
// with the hut's wall not faded out of the camera's way (viewfade.js). Pure numbers and one small shared list; no clock, no THREE.
import * as P from './treehouseplan.js';

export const HALO = Object.freeze({
  // the shader's warm light (treehouseglow.js): it may only fill the headroom under this warm ceiling (linear red, green, blue), so it can never wash a surface to white
  ceil: Object.freeze([0.82, 0.6, 0.38]),
  lamp: 0.45, // the most the lantern pools add (before the ceiling), as a share of the surface's own colour
  focal: 0.3, // the most a vista's focal key adds
  rim: Object.freeze({ base: 0.7, gold: 0.4 }), // the borrowed real light behind her at a vista
  alpha: 0.4, // the most any soft glow dot (treehouse:festglow) covers
  window: 0.3, // a window's own halo
  pane: 0.6, // the small warm pane in the window
  sprite: 0.3, // a big soft dot is never taller than this share of half the screen (it filled the picture when the camera came close)
});

/** the warm light a surface gets: `lit` is its own lit colour on one channel, `glow` what the lamps would add, `ceil` HALO.ceil's channel (the shader does exactly this) */
export const warmAdd = (/** @type {number} */ lit, /** @type {number} */ glow, /** @type {number} */ ceil) => Math.min(glow, Math.max(ceil - lit, 0));

/** @typedef {{ x: number, y: number, z: number }} Pt */
const HUTS = P.DECKS.flatMap((k) => (k.hut ? [{ x: k.hut.x, z: k.hut.z, r: k.hut.r, y0: k.y, y1: k.y + k.hut.h }] : []));

/** whether the light of a window at `w` may be drawn: the camera is on its front side, and the camera-to-cat line does not go into that hut (which would fade its wall away). No camera: yes. */
export function windowSeen(/** @type {Pt} */ w, /** @type {Pt | null | undefined} */ cam, /** @type {Pt | null | undefined} */ cat = null) {
  if (!cam) return true;
  let h = HUTS[0]; let best = Infinity;
  for (const q of HUTS) { const d = Math.hypot(w.x - q.x, w.z - q.z); if (d < best) { best = d; h = q; } }
  const nx = (w.x - h.x) / (best || 1); const nz = (w.z - h.z) / (best || 1);
  const dx = cam.x - w.x; const dz = cam.z - w.z;
  if ((dx * nx + dz * nz) < 0.2 * Math.hypot(dx, dz)) return false; // from behind, or edge on
  if (!cat) return true;
  const ex = cat.x - cam.x; const ez = cat.z - cam.z; const len = ex * ex + ez * ez;
  const u = len > 0 ? Math.min(1, Math.max(0, ((h.x - cam.x) * ex + (h.z - cam.z) * ez) / len)) : 0;
  const y = cam.y + (cat.y + 0.4 - cam.y) * u;
  return !(Math.hypot(cam.x + ex * u - h.x, cam.z + ez * u - h.z) < h.r - 0.1 && y > h.y0 - 0.2 && y < h.y1 + 0.6);
}

/** this frame's view, set once by the village's life (treehousecritters.js); the drawers of window light ask `onShow` */
const view = { cam: /** @type {Pt | null} */ (null), cat: /** @type {Pt | null} */ (null) };
export function setWindowView(/** @type {Pt | null | undefined} */ cam = null, /** @type {Pt | null | undefined} */ cat = null) { view.cam = cam ?? null; view.cat = cat ?? null; }
export const onShow = (/** @type {Pt} */ w) => (windowSeen(w, view.cam, view.cat) ? 1 : 0);

/** a Points material whose dots never grow past HALO.sprite of half the screen, however close the camera comes */
export function capPointSize(/** @type {import('three').PointsMaterial} */ material) {
  material.onBeforeCompile = (shader) => { shader.vertexShader = shader.vertexShader.replace('#include <logdepthbuf_vertex>', `gl_PointSize = min( gl_PointSize, scale * ${HALO.sprite.toFixed(2)} );\n#include <logdepthbuf_vertex>`); };
  material.customProgramCacheKey = () => 'treehouse-halo-cap';
}
