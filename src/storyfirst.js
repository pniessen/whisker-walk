// STORY FIRST (the owner, 2026-12-23, after the Scent Meadow play-test: a newcomer found one trail, then chased "Dig up a treasure" and its ring
// for 90 actions). In a world with a story of its own, as long as that story is not finished, Today's errands wait: the panel is one folded line
// ("Errands: later", opened by its present key or press: Tab or a tap, style.css `.hud-goals.folded`), and the errands' rings, the daily race's pad
// and the dig rows are not drawn, unless she opened the panel on this visit. When the story is told, the errands come as before. Worlds without a
// story: no change. ?storyfirst=0 puts back the old rule (#2431: the errands fold only while a story step is open). Start-up code, tiny, no imports.

/** @type {boolean | null} */ let forced = null;
export const setStoryFirstForced = (/** @type {boolean | null | undefined} */ v) => { forced = v === null || v === undefined ? null : !!v; };
/** On by default; ?storyfirst=0 turns it off. Read at call time. */
export function storyFirstOn() {
  if (forced !== null) return forced;
  try { return new URLSearchParams(globalThis.location?.search ?? '').get('storyfirst') !== '0'; } catch { return true; }
}

/** @typedef {{ story?: { host?: { isDone?: () => boolean } } | null, areaStory?: { done(): boolean } | null, lesson?: unknown }} StorySession */
/** The world's own story is here and not told yet: a place story (placestory/host.js) or a world's own (session.areaStory, e.g. Scent Meadow's trails). */
export function storyUnfinished(/** @type {unknown} */ session) {
  const s = /** @type {StorySession | null | undefined} */ (session);
  if (!s) return false;
  try {
    const done = s.story?.host?.isDone;
    if (done) return !done();
    return !!s.areaStory && !s.areaStory.done();
  } catch { return false; }
}

const opened = new WeakSet();
/** @type {object | null} */ let asked = null;
/** She opened the errands panel on this visit: from now on the errands are drawn as before. */
export const openErrands = (/** @type {object | null | undefined} */ session) => { if (session) opened.add(session); };
export const errandsOpened = (/** @type {object | null | undefined} */ session) => !!session && opened.has(session);

/** The errands wait for the story on this walk (not on a guided first walk, which shows its goals itself). */
export function errandsLater(/** @type {unknown} */ session) {
  if (!session || typeof session !== 'object' || !storyFirstOn()) return false;
  asked = session;
  if (opened.has(session) || /** @type {StorySession} */ (session).lesson) return false;
  return storyUnfinished(session);
}

/** @typedef {{ group?: { visible: boolean }, state?: string, held?: boolean }} HeldRace */
/** Once a frame (boot/walkframe.js): while the errands wait, the daily race's pad (and its prompt and map ring: race.held) and the errands' marks
 * layer (errands/index.js) are put away; afterwards they come back, and only what this put away (a job walk's own hiding is left alone). */
export function holdErrands(/** @type {object | null | undefined} */ s) {
  const session = /** @type {{ race?: HeldRace | null, errands?: { marks?: { visible: boolean } } | null } | null | undefined} */ (s);
  if (!session) return;
  const later = errandsLater(session), r = session.race;
  if (r?.group && r.state !== 'running') {
    if (later && !r.held && r.group.visible) { r.group.visible = false; r.held = true; }
    else if (!later && r.held) { r.group.visible = true; r.held = false; }
  }
  const m = session.errands?.marks;
  if (m) m.visible = !later;
}

// The panel is opened by a press or by focus (Tab): the walk that last asked is the one on screen.
try {
  const doc = globalThis.document;
  const open = (/** @type {Event} */ e) => { const t = /** @type {{ closest?: (s: string) => unknown } | null} */ (e.target); if (asked && t?.closest?.('#hud-goals')) openErrands(asked); };
  doc?.addEventListener?.('pointerdown', open, true);
  doc?.addEventListener?.('focusin', open, true);
} catch { /* no page */ }
