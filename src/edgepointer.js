// One small quiet pointer at the screen's edge, on the side to turn to, shown only while the open story step's goal is off screen
// (the play-tests of 2026-12-21 to 12-23: "the pin was only on the minimap"). The world leads: the tall light and the ring stand at the goal
// itself; this pointer is only the hint to turn when they are behind her. Built with no HTML string (a class and inline styles only).
// The story's cue engine (placestory/cuestory.js) draws one over the whole screen; in a split screen each half draws its own (coop/splithud.js).
import { CUE, cueCss } from './cues.js';
import { arrowFor, edgePoint, makeArrow, makeView, viewOf } from './world/guidegeo.js';

const STYLE_ID = 'edge-pointer-style';
// About 44 px, in the map pin's gold with its dark rim (ui/mappin.js), so the two read as one sign: an arrowhead (the element, dark, clipped) with
// a gold arrowhead inset in it (::before). It breathes twice when it comes, once with reduced motion (.once); then it is still.
const ARROW = 'clip-path:polygon(50% 0,100% 88%,50% 68%,0 88%)';
const CSS = `.edge-pointer{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:none;z-index:3;background:#2a2620;${ARROW};`
  + 'opacity:0;transition:opacity .35s ease}'
  + `.edge-pointer::before{content:"";position:absolute;inset:6px 6px 3px;background:${cueCss(CUE.take)};${ARROW}}`
  + '.edge-pointer.on{opacity:.95;animation:edge-pointer-in 1.1s ease-in-out 2}.edge-pointer.on.once{animation-iteration-count:1}'
  + '@keyframes edge-pointer-in{0%,100%{opacity:.95}50%{opacity:.5}}';
const INSET = { side: 38, top: 64, bottom: 54 }; // pixels from the edges
// Always on a side, in its middle band: clear of the top bar and the corner map (top right) and of the bottom prompt and touch buttons.
const band = (/** @type {number} */ H) => ({ t: Math.max(H * 0.3, 210), b: Math.min(H * 0.72, H - 140) });

function ensureStyle(/** @type {Document} */ doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID; st.textContent = CSS;
  doc.head?.appendChild(st);
}

/** @typedef {{ x: number, y?: number, z: number }} P3 */
/** @typedef {{ position: { x: number, y: number, z: number }, quaternion: { x: number, y: number, z: number, w: number }, fov?: number, aspect?: number }} CamLike */

/**
 * @param {HTMLElement | null | undefined} parent where the pointer lives (the HUD, or one half's box)
 * @param {{ once?: boolean }} [opt] once: breathe one time only (reduced motion)
 */
export function edgePointer(parent, opt) {
  const doc = parent?.ownerDocument ?? null;
  /** @type {HTMLElement | null} */ let el = null;
  const view = makeView(), arrow = makeArrow(), spot = { x: 0, y: 0 }, goal = { x: 0, y: 0, z: 0 };
  let on = false;
  const hide = () => { if (on && el) el.classList.remove('on'); on = false; };
  return {
    get on() { return on; },
    /**
     * @param {CamLike | null | undefined} cam
     * @param {P3 | null | undefined} from where her paws are
     * @param {P3 | null | undefined} at the goal (null: no pointer)
     */
    update(cam, from, at) {
      if (!parent || !doc || !cam || !from || !at) { hide(); return; }
      goal.x = at.x; goal.z = at.z; goal.y = at.y ?? (from.y ?? 0) + 1;
      viewOf(/** @type {never} */ (cam), view);
      arrowFor(view, from, goal, arrow);
      if (!arrow.show) { hide(); return; }
      const W = parent.clientWidth || doc.defaultView?.innerWidth || 0, H = parent.clientHeight || doc.defaultView?.innerHeight || 0;
      if (W < 120 || H < 120) { hide(); return; }
      if (!el) { ensureStyle(doc); el = doc.createElement('div'); el.className = opt?.once ? 'edge-pointer once' : 'edge-pointer'; el.setAttribute('aria-hidden', 'true'); parent.appendChild(el); }
      // Behind her: "turn this way", at the middle of that side, pointing sideways (round 1 did not see one in a bottom corner).
      const rel = Math.abs(arrow.rel) > Math.PI / 2 ? (arrow.rel < 0 ? -1 : 1) * Math.PI / 2 : arrow.rel;
      edgePoint(rel, { l: INSET.side, t: INSET.top, r: W - INSET.side, b: H - INSET.bottom }, spot);
      const bd = band(H); // on the side she should turn to, in its middle band
      spot.x = rel < 0 ? INSET.side : W - INSET.side; spot.y = Math.min(bd.b, Math.max(bd.t, spot.y));
      el.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) rotate(${rel.toFixed(3)}rad)`;
      if (!on) { el.classList.add('on'); on = true; }
    },
    hide,
    dispose() { el?.remove(); el = null; on = false; },
  };
}
