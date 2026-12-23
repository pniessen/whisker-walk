// One small quiet pointer at the screen's edge, on the side to turn to, shown only while the open story step's goal is off screen
// (the play-tests of 2026-12-21 to 12-23: "the pin was only on the minimap"). The world leads: the tall light and the ring stand at the goal
// itself; this pointer is only the hint to turn when they are behind her. Built with no HTML string (a class and inline styles only).
// The story's cue engine (placestory/cuestory.js) draws one over the whole screen; in a split screen each half draws its own (coop/splithud.js).
import { arrowFor, edgePoint, makeArrow, makeView, viewOf } from './world/guidegeo.js';

const STYLE_ID = 'edge-pointer-style';
const CSS = '.edge-pointer{position:absolute;left:0;top:0;width:16px;height:16px;margin:-8px 0 0 -8px;pointer-events:none;z-index:3;'
  + 'border-top:3px solid rgba(255,247,222,.9);border-left:3px solid rgba(255,247,222,.9);border-radius:3px 0 0 0;'
  + 'filter:drop-shadow(0 0 2px rgba(40,30,10,.55));opacity:0;transition:opacity .35s ease}'
  + '.edge-pointer.on{opacity:.8}';
const INSET = { side: 34, top: 64, bottom: 54 }; // pixels from the edges: clear of the top bar and the bottom prompt

function ensureStyle(/** @type {Document} */ doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID; st.textContent = CSS;
  doc.head?.appendChild(st);
}

/** @typedef {{ x: number, y?: number, z: number }} P3 */
/** @typedef {{ position: { x: number, y: number, z: number }, quaternion: { x: number, y: number, z: number, w: number }, fov?: number, aspect?: number }} CamLike */

/** @param {HTMLElement | null | undefined} parent where the pointer lives (the HUD, or one half's box) */
export function edgePointer(parent) {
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
      if (!el) { ensureStyle(doc); el = doc.createElement('div'); el.className = 'edge-pointer'; el.setAttribute('aria-hidden', 'true'); parent.appendChild(el); }
      edgePoint(arrow.rel, { l: INSET.side, t: INSET.top, r: W - INSET.side, b: H - INSET.bottom }, spot);
      el.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) rotate(${(arrow.rel + Math.PI / 4).toFixed(3)}rad)`;
      if (!on) { el.classList.add('on'); on = true; }
    },
    hide,
    dispose() { el?.remove(); el = null; on = false; },
  };
}
