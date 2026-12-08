// The gate reveal: the view glides to a newly opened place, its gate swings open, its name pops, and the view comes back.
// About two seconds a place. Any input skips it. Reduced motion: the gates only fade where they stand, and the view stays.
// Its own lazy chunk (life/index.js), fetched only when there is something to show (life/opened.js, which has already
// written the record). It talks to the picture only through ctx.scene (sceneapi.js); its styles are in life/life.css.
import { buildGraph } from './graph.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { LINES } from './life/words.js';

addPhrases(LINES);

export const WAIT_S = 0.35; // the map settles before anything moves
export const GLIDE_S = 0.6; // to the gate
export const SWING_S = 0.9; // the gate swings, then the name pops
export const POP_S = 0.5;
export const LINE_S = 4.5; // how long the words stay

/** Where the gate of this place stood: the road graph with the place shut again. */
export function gateNodeFor(/** @type {import('./features.js').Model} */ model, /** @type {string} */ id) {
  const shut = [...model.blocked.filter((b) => b !== id), id];
  return buildGraph(model.stops, model.links, shut).nodes.get(`${id}#gate`) ?? null;
}

/** Is a game pad being pushed or pressed? */
function padTouched() {
  try {
    for (const p of globalThis.navigator?.getGamepads?.() ?? []) {
      if (p?.mapping === 'standard' && (p.buttons.some((b) => b.pressed) || p.axes.some((a) => Math.abs(a) > 0.4))) return true;
    }
  } catch { /* no pads here */ }
  return false;
}

/**
 * @param {import('./features.js').FeatureCtx} ctx
 * @param {string[]} [ids] the newly opened places, in the order to show them
 * @returns {import('./features.js').Feature & { readonly done: boolean }}
 */
export function createReveal(ctx, ids = []) {
  const model = ctx.getModel();
  const places = ids.flatMap((id) => { const s = model.stops.find((x) => x.id === id); return s ? [{ id, name: s.name, gate: gateNodeFor(model, id) }] : []; });
  const { cam } = ctx.scene;
  const doc = ctx.root.ownerDocument;
  const line = doc.createElement('p');
  line.className = 'wwm-reveal';
  line.setAttribute('role', 'status');
  line.setAttribute('aria-live', 'polite');
  ctx.view.appendChild(line); // (there before its words, so a screen reader says them)

  let t = 0, said = -1, at = 0, step = /** @type {'wait' | 'glide' | 'swing' | 'pop' | 'over'} */ (places.length ? 'wait' : 'over');
  let away = false; // the view has been moved off her, and is still ours to give back
  let gone = false;

  const pop = (/** @type {string} */ id) => {
    if (ctx.reduced()) return;
    for (const b of ctx.stopsEl.querySelectorAll('[data-wwm-stop]')) if (b.getAttribute('data-wwm-stop') === id) b.classList.add('wwm-pop');
  };
  const open = (/** @type {typeof places[number]} */ p) => { if (p.gate) ctx.scene.playGate(p.gate); ctx.redraw(); };
  const giveBack = () => { if (!away) return; away = false; cam.backToCat(); ctx.redraw(); };
  /** The next step, at once. */
  const to = (/** @type {typeof step} */ next) => { step = next; t = 0; };
  const glideTo = (/** @type {number} */ i) => {
    at = i; to('glide');
    const g = places[i].gate;
    if (g) { away = true; cam.lookAtPoint(g.x, g.z); ctx.redraw(); }
  };
  function begin() {
    line.textContent = phrase('wwm.reveal', ...places.map((p) => p.name));
    said = 0;
    // reduced motion, or she is already looking at something (a card, the list, a moved view): the view stays where it is
    const busy = ctx.root.classList.contains('has-card') || ctx.root.classList.contains('has-list') || cam.panned || cam.whole;
    if (!ctx.reduced() && !busy) { glideTo(0); return; }
    for (const p of places) { open(p); pop(p.id); }
    to('over');
  }
  /** Any input ends the show. The view goes back to her (a finger still down: when it lifts, so the tap lands where it aimed). */
  function skip(/** @type {boolean} */ later) {
    if (step !== 'over') { if (step === 'wait') line.textContent = phrase('wwm.reveal', ...places.map((p) => p.name)); said = Math.max(said, 0); to('over'); }
    if (!later) giveBack();
  }
  const onDown = () => skip(true);
  const onInput = () => skip(false);
  const listen = /** @type {const} */ ([[ctx.root, 'pointerdown', onDown], [ctx.root, 'pointerup', onInput], [ctx.root, 'pointercancel', onInput], [ctx.root, 'wheel', onInput], [ctx.root, 'click', onInput], [doc, 'keydown', onInput]]);
  for (const [el, type, fn] of listen) el.addEventListener(type, fn, true);

  function dispose() {
    if (gone) return;
    gone = true;
    for (const [el, type, fn] of listen) el.removeEventListener(type, fn, true);
    line.remove();
    for (const b of ctx.stopsEl.querySelectorAll('.wwm-pop')) b.classList.remove('wwm-pop');
  }

  return {
    get done() { return gone; },
    tick(dt) {
      if (gone) return false;
      t += dt;
      if (said >= 0) said += dt;
      if (step === 'wait') { if (t >= WAIT_S) begin(); } else if (step !== 'over') {
        if (padTouched()) skip(false);
        else if (step === 'glide' && t >= GLIDE_S) { open(places[at]); to('swing'); } else if (step === 'swing' && t >= SWING_S) { pop(places[at].id); to('pop'); } else if (step === 'pop' && t >= POP_S) {
          if (at + 1 < places.length) glideTo(at + 1); else { to('over'); giveBack(); }
        }
      }
      if (step === 'over' && (said >= LINE_S || !places.length)) dispose();
      return false; // (the picture draws itself while the camera and the gates move)
    },
    intents() { skip(false); },
    dispose,
  };
}
