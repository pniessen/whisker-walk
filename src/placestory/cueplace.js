// Where the story line at the top stands: between "Today's errands" (left) and the round map (right), on two lines if it must.
// Measured from the real boxes, so every size, TV scale and one or two players share the same rule; words are never shortened.
const GAP = 12;
const MIN_ROOM = 180;

/** @param {HTMLElement | null} el @returns {DOMRect | null} the box if it is drawn, else null */
function shown(el) {
  if (!el || el.classList.contains('hidden')) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? r : null;
}

/** The free span [from, to] across the top, in px, between the errands box and the map. */
export function cueSpan(/** @type {Document} */ doc, /** @type {number} */ vw) {
  const g = shown(doc.getElementById('hud-goals'));
  const m = shown(doc.getElementById('hud-map'));
  const from = g ? g.right + GAP : 0;
  const to = m ? m.left - GAP : vw;
  return { from, to };
}

/** Fits the cue card between the two boxes; keeps it fitted while they change. Returns a function that stops that. */
export function placeCue(/** @type {HTMLElement} */ cue, /** @type {Document} */ doc) {
  const win = doc.defaultView;
  const fit = () => {
    const vw = win?.innerWidth ?? 0;
    if (!win || vw <= 600) return; // a phone's own rule puts the line lower down
    const base = cue.offsetParent?.getBoundingClientRect().left ?? 0; // (the HUD may sit inside a TV safe margin)
    const { from, to } = cueSpan(doc, vw);
    const room = to - from;
    if (room < MIN_ROOM) return;
    cue.style.left = `${Math.round((from + to) / 2 - base)}px`;
    cue.style.maxWidth = `${Math.floor(room)}px`;
    cue.style.whiteSpace = 'normal';
  };
  fit();
  win?.addEventListener('resize', fit);
  const RO = win && /** @type {{ ResizeObserver?: typeof ResizeObserver }} */ (win).ResizeObserver;
  const ro = RO ? new RO(fit) : null;
  for (const id of ['hud-goals', 'hud-map']) { const e = doc.getElementById(id); if (e) ro?.observe(e); }
  return () => { win?.removeEventListener('resize', fit); ro?.disconnect(); };
}
