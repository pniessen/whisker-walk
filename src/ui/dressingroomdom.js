// The dressing room's DOM and focus helpers: the portrait strip's scroll, focus after a render, the builder's live
// inputs and the name box's glow (split out of dressingroomview.js; none keeps state of its own).
import { buildBuilderModel, doneLabel, DONE_WAIT_CLASS } from './catbuilder.js';
import { lookKey } from '../customcats.js';
import { liveStats } from '../catstats/liveload.js';

const ROOM_POSE = 'stand'; // the dressing room (the launch screen included) always stands
const YOUR_CAT = 'Your cat'; // the builder's hero name while the name box is empty

/** Put the strip back where she scrolled it, then bring a new pick into view; returns the pick last revealed. */
// The portrait strip: put back where she had scrolled it, then make sure the
// cat she is walking (or previewing) is in view: after Done or ✏️ Change
// her own cat sits at the far end. Only for a new pick (or the first
// render, or after the builder): a background render for the same pick
// leaves the strip where she has scrolled it (Polish 3: it snapped back to
// her cat mid-scroll). (Test fakes have no layout: skipped.)
/** @param {Element} rootEl @param {number | null} stripScroll @param {{ cat?: string | null, custom?: string | null } | null | undefined} equipped @param {string | null} previewCat @param {string | null} revealedFor @returns {string | null} */
export function revealStrip(rootEl, stripScroll, equipped, previewCat, revealedFor) {
  const strip = rootEl.querySelector?.('.dr-strip');
  if (!strip || typeof strip.getBoundingClientRect !== 'function') return revealedFor;
  if (stripScroll !== null) strip.scrollLeft = stripScroll;
  const { cat, custom } = equipped ?? {};
  const pick = JSON.stringify([cat ?? null, custom ?? null, previewCat]);
  if (pick === revealedFor) return revealedFor;
  const tile = strip.querySelector?.('.dr-portrait[aria-pressed="true"]');
  if (!tile || typeof tile.getBoundingClientRect !== 'function') return pick;
  const s = strip.getBoundingClientRect();
  const t = tile.getBoundingClientRect();
  const pad = 12;
  if (t.left < s.left + pad) strip.scrollLeft += t.left - s.left - pad;
  else if (t.right > s.right - pad) strip.scrollLeft += t.right - s.right + pad;
  return pick;
}

/** Focus the twin of the control tapped, then the kept pose toggle or name box (and its caret). */
/** @param {Element | null | undefined} root @param {string | null} twin @param {{ pose?: boolean, start?: number | null, end?: number | null } | null | undefined} saved */
export function applyFocus(root, twin, saved) {
  if (twin) {
    try { root?.querySelector?.(twin)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
  }
  if (!saved) return;
  if (saved.pose) {
    try { root?.querySelector?.('[data-dr-pose]')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
    return;
  }
  const el = /** @type {HTMLInputElement | null | undefined} */ (root?.querySelector?.('[data-cb-name]'));
  if (!el) return;
  try { el.focus({ preventScroll: true }); } catch { /* a nicety */ }
  if (saved.start != null && saved.end != null) {
    try { el.setSelectionRange(/** @type {number} */ (saved.start), /** @type {number} */ (saved.end)); } catch { /* not every input has a caret */ }
  }
}

/** The builder's name box and size slider change the draft without a render; only what shows the change is patched. true = it was ours. */
/**
 * @param {{ target?: (HTMLElement & { value?: string }) | null } | null | undefined} e
 * @param {{ getUi: () => import('./dressingroomstate.js').DressingUi, stage: { setPose?: Function, show: Function } | null, builderOp: (a: import('../types/ui-dressing.js').BuilderAction) => void,
 *   builderKey: (bm: import('../types/ui-dressing.js').BuilderModel) => string, builderPose: string, progression: ReturnType<typeof import('../progression.js').createProgression>, onChange: () => void, setLastShown: (k: string) => void }} c
 */
export function patchBuilderInput(e, { getUi, stage, builderOp, builderKey, builderPose, progression, onChange, setLastShown }) {
  const t = e?.target;
  const d = t?.dataset;
  if (!d || !getUi().builder) return false;
  if (d.cbName !== undefined) {
    builderOp({ type: 'name', value: String(t.value ?? '') });
    const bm = buildBuilderModel(/** @type {NonNullable<ReturnType<typeof getUi>['builder']>} */ (getUi().builder));
    const root = t.closest?.('.dr');
    const done = root?.querySelector?.('[data-cb-done]');
    if (done) { done.classList?.toggle?.(DONE_WAIT_CLASS, !bm.canDone); done.textContent = doneLabel(bm.canDone); }
    const name = root?.querySelector?.('.dr-hero-name');
    if (name) name.textContent = bm.name || YOUR_CAT;
    return true;
  }
  if (d.cbSize !== undefined) {
    builderOp({ type: 'size', value: Number(t.value) }); // a range value is a string
    const bm = buildBuilderModel(/** @type {NonNullable<ReturnType<typeof getUi>['builder']>} */ (getUi().builder));
    if (stage) {
      setLastShown(builderKey(bm));
      stage.setPose?.(builderPose, { redraw: false });
      stage.show(bm.breed, {}, bm.look);
    }
    const card = t.closest?.('.dr')?.querySelector?.('.cs-live');
    const live = card ? liveStats(onChange) : null;
    if (card && live) live.patchBuilderStats(card, progression.state, /** @type {NonNullable<ReturnType<typeof getUi>["builder"]>} */ (getUi().builder));
    return true;
  }
  return false;
}

/** Scroll the name box into view, focus it and glow its row once; returns the timer that ends the glow. */
/** @param {HTMLElement} box @param {ReturnType<typeof setTimeout> | null} attentionTimer */
export function glowNameBox(box, attentionTimer) {
  const still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  try { box.scrollIntoView?.({ block: 'center', behavior: still ? 'auto' : 'smooth' }); } catch { /* a nicety */ }
  try { box.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
  const row = /** @type {HTMLElement | null | undefined} */ (box.closest?.('.cb-row'));
  if (!row?.classList) return attentionTimer;
  row.classList.remove('cb-attention');
  void row.offsetWidth; // restart the glow on a second tap
  row.classList.add('cb-attention');
  clearTimeout(/** @type {number} */ (attentionTimer));
  return setTimeout(() => row.classList.remove('cb-attention'), 1600);
}

/** Show the builder's draft, or the cat on show in its outfit, on the stage when it differs from what was last shown; returns the new key. */
/**
 * @param {{ stage: { mount: Function, setPose?: Function, show: Function, failed?: boolean }, ui: import('./dressingroomstate.js').DressingUi, model: () => ReturnType<typeof import('./dressingroom.js').buildDressingModel>, builderKey: (bm: import('../types/ui-dressing.js').BuilderModel) => string,
 *   builderPose: string, lastShown: string | null, progression: { catScars?: (id: string) => unknown[] } }} c
 * @returns {string | null}
 */
export function showOnStage({ stage, ui, model, builderKey, builderPose, lastShown, progression }) {
  if (ui.builder) {
    // ruling 11: the builder always shows the draft bare
    const bm = buildBuilderModel(ui.builder);
    const key = builderKey(bm);
    if (key !== lastShown || stage.failed) {
      lastShown = key;
      stage.setPose?.(builderPose, { redraw: false });
      stage.show(bm.breed, {}, bm.look);
    }
    return lastShown;
  }
  const m = model();
  // equipped slots with the try-on applied (the model already folds it in)
  const accessories = Object.fromEntries(m.slots.map((s) => [s.slot, s.itemId]));
  // Fight moves and scars: a cat she owns shows its own scars (by its preset
  // or custom id); a preview of one she doesn't, none.
  const scars = m.hero.owned ? (progression.catScars?.(m.hero.id) ?? []) : [];
  const key = JSON.stringify([m.hero.breed, accessories, m.hero.look ? lookKey(m.hero.look) : null, scars, ROOM_POSE]);
  if (key !== lastShown || stage.failed) {
    lastShown = key;
    stage.setPose?.(ROOM_POSE, { redraw: false });
    if (scars.length > 0) stage.show(m.hero.breed, accessories, m.hero.look, scars);
    else stage.show(m.hero.breed, accessories, m.hero.look);
  }
  return lastShown;
}
