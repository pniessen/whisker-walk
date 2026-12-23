// Where the walk's bottom message stands during shared couch play: under the story line (or the errands), in the free
// span between the left column and the map, so it never stands on a cat or over a prompt. Measured, not a fixed offset.
/** @param {Document} doc @param {number} vw @returns {{ top: number, left: number, width: number } | null} */
export function toastSpot(doc, vw) {
  const r = (/** @type {string} */ id) => { const e = doc.getElementById(id); return e && !e.hidden && e.getBoundingClientRect ? e.getBoundingClientRect() : null; };
  const goals = r('hud-goals'), map = r('hud-map'), cue = r('hud-story-cue');
  const chip = /** @type {HTMLElement | null} */ (doc.querySelector?.('.coop-chip'));
  const chipB = chip && !chip.hidden ? chip.getBoundingClientRect().bottom : 0;
  const left = goals && goals.width ? goals.right + 12 : 12;
  const right = map && map.width ? map.left - 12 : vw - 12;
  const width = Math.min(560, right - left);
  if (!(width >= 180)) return null;
  const top = Math.max(goals?.bottom ?? 0, cue?.bottom ?? 0, chipB) + 8;
  return { top, left: left + (right - left - width) / 2, width };
}

/** Stands the prompt slots just above the button lines (measured), and the toast under the story line; the toast is hidden when it would not fit above the prompts. @param {Document} doc @param {number} vw @param {number} vh */
export function placeToast(doc, vw, vh) {
  if (typeof doc.getElementById !== 'function') return; // (a test's stand-in page)
  const hints = /** @type {HTMLElement | null} */ (doc.querySelector?.('.coop-hints'));
  const hintsTop = hints && !hints.hidden ? hints.getBoundingClientRect().top : 0;
  let limit = vh;
  for (const e of /** @type {HTMLElement[]} */ ([...(doc.querySelectorAll?.('.coop-slot') ?? [])])) {
    if (hintsTop > 0 && vh >= 300) e.style.bottom = `${Math.round(vh - hintsTop + 6)}px`; else e.style.bottom = '';
    if (!e.hidden) limit = Math.min(limit, e.getBoundingClientRect().top);
  }
  if (doc.documentElement?.classList?.contains('coop-split')) { placeSplitCue(doc); return; }
  const t = doc.getElementById('hud-toasts');
  if (!t) return;
  const s = toastSpot(doc, vw);
  const st = t.style;
  if (!s) { st.top = st.left = st.width = st.transform = st.bottom = st.visibility = ''; return; }
  st.bottom = 'auto'; st.transform = 'none'; st.top = `${Math.round(s.top)}px`; st.left = `${Math.round(s.left)}px`; st.width = `${Math.round(s.width)}px`;
  st.visibility = s.top + (t.getBoundingClientRect?.().height ?? 0) > limit - 6 ? 'hidden' : '';
}

/** Split screen: the story line stands under the two halves' top boxes (errands, badges, map, place name), measured. @param {Document} doc */
function placeSplitCue(doc) {
  const cue = doc.getElementById('hud-story-cue');
  if (!cue) return;
  let b = 0;
  for (const e of /** @type {HTMLElement[]} */ ([...(doc.querySelectorAll?.('.sp-hud .sp-map, .sp-hud .sp-goals, .sp-hud .sp-badges') ?? [])])) {
    const r = e.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) b = Math.max(b, r.bottom);
  }
  if (b > 0) cue.style.setProperty('top', `${Math.round(b + 8)}px`, 'important');
}
