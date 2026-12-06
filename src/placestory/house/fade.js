// THE OLD HOUSE STORY, THE SOFT FADE (lazy story chunk): a dark veil over the picture that comes and goes round the little door's jump, driven by the walk's
// own dt. It never takes a tap. A page that cannot draw it still gets the same timing.
export function createFade(doc = globalThis.document) {
  let el = /** @type {HTMLElement | null} */ (null);
  let t = -1;
  let half = 0.3;
  let passed = false;
  const drop = () => { el?.remove?.(); el = null; };
  return {
    get active() { return t >= 0; },
    start(/** @type {number} */ secs) {
      half = secs;
      t = 0;
      passed = false;
      if (!doc?.body || !doc.createElement) return;
      drop();
      el = doc.createElement('div');
      Object.assign(el.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', background: '#1c1218', opacity: '0', pointerEvents: 'none', zIndex: '1' });
      (doc.getElementById?.('hud') ?? doc.body).appendChild(el);
    },
    /** 'middle' on the one frame the veil is at its darkest (move her then), else null. */
    update(/** @type {number} */ dt) {
      if (t < 0) return null;
      t += dt > 0 ? dt : 0;
      let out = /** @type {'middle' | null} */ (null);
      if (!passed && t >= half) { passed = true; out = 'middle'; }
      if (el) el.style.opacity = String(Math.max(0, 1 - Math.abs(t - half) / half));
      if (t >= half * 2) { t = -1; drop(); }
      return out;
    },
    dispose() { t = -1; drop(); },
  };
}
