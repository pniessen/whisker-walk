import { describe, it, expect } from 'vitest';
import { createPauseCardA11y } from '../src/ui/pausecard.js';
import { pauseCardHtml, pauseCardFor } from '../src/game/walk.js';

// The pause / Ready card takes keyboard focus, the walk's HUD and touch buttons go inert behind it, and focus is
// handed back when it closes (docs/a11y-audit.md finding 1). Driven with small fakes: the repo has no DOM library.
function fake() {
  const body = {};
  const doc = {
    body,
    activeElement: body,
    groups: { '#hud': [], '.touch-ui': [] },
    byId: {},
    querySelectorAll(sel) { return this.groups[sel] || []; },
    querySelector(sel) { return this.byId[sel.slice(1)] || null; },
  };
  const el = (id) => {
    const e = { id, attrs: {}, isConnected: true, setAttribute(k, v) { e.attrs[k] = v; }, removeAttribute(k) { delete e.attrs[k]; }, focus() { doc.activeElement = e; } };
    return e;
  };
  doc.groups['#hud'].push(el('hud'));
  doc.groups['.touch-ui'].push(el('tui'));
  const pauseBtn = el('tui-pause');
  doc.byId['tui-pause'] = pauseBtn;
  const handlers = {};
  const overlay = {
    hidden: false,
    card: false,
    kids: [],
    classList: { contains: (c) => (c === 'hidden' ? overlay.hidden : false) },
    addEventListener: (t, h) => { handlers[t] = h; },
    contains: (e) => overlay.kids.includes(e),
    querySelector(sel) {
      if (sel === '.pause-card') return overlay.card ? {} : null;
      if (sel.includes('#btn-resume')) return overlay.kids.find((k) => k.id === 'btn-resume' || k.id === 'btn-summary-continue') || null;
      if (sel === 'button') return overlay.kids[0] || null;
      return overlay.kids.find((k) => k.id === sel.slice(1)) || null;
    },
  };
  const show = (ids = ['btn-resume', 'snd']) => { overlay.kids = ids.map(el); overlay.card = true; overlay.hidden = false; };
  return { doc, overlay, handlers, pauseBtn, show, el };
}

describe('pause card keyboard focus and inert background', () => {
  it('moves focus onto Resume and makes the HUD and touch buttons inert while the card is up', () => {
    const f = fake();
    const a = createPauseCardA11y({ overlay: f.overlay, doc: f.doc, observe: false });
    a.start();
    expect(f.doc.groups['#hud'][0].attrs.inert).toBeUndefined();
    f.show();
    a.sync();
    expect(f.doc.activeElement.id).toBe('btn-resume');
    expect(f.doc.groups['#hud'][0].attrs).toHaveProperty('inert');
    expect(f.doc.groups['.touch-ui'][0].attrs).toHaveProperty('inert');
  });

  it('removes the inert marks and returns focus to where it was when the card goes away', () => {
    const f = fake();
    const a = createPauseCardA11y({ overlay: f.overlay, doc: f.doc, observe: false });
    a.start();
    f.pauseBtn.focus(); // she tapped Pause
    f.show();
    a.sync();
    f.overlay.hidden = true;
    f.doc.activeElement = f.doc.body; // the card's button vanished with it
    a.sync();
    expect(f.doc.groups['#hud'][0].attrs.inert).toBeUndefined();
    expect(f.doc.groups['.touch-ui'][0].attrs.inert).toBeUndefined();
    expect(f.doc.activeElement).toBe(f.pauseBtn);
  });

  it('keeps her on the same control when the card is drawn afresh (a switch flipped)', () => {
    const f = fake();
    const a = createPauseCardA11y({ overlay: f.overlay, doc: f.doc, observe: false });
    a.start();
    f.show(['btn-resume', 'set-sound']);
    a.sync();
    const sound = f.overlay.kids.find((k) => k.id === 'set-sound');
    sound.focus();
    f.handlers.focusin({ target: sound });
    f.show(['btn-resume', 'set-sound']); // innerHTML replaced: new nodes, focus fell to the page
    f.doc.activeElement = f.doc.body;
    a.sync();
    expect(f.doc.activeElement.id).toBe('set-sound');
  });

  it('does nothing while no card is up, and does not steal focus from the page when the card closes elsewhere', () => {
    const f = fake();
    const a = createPauseCardA11y({ overlay: f.overlay, doc: f.doc, observe: false });
    a.start();
    a.sync();
    expect(f.doc.activeElement).toBe(f.doc.body);
    expect(f.doc.groups['#hud'][0].attrs.inert).toBeUndefined();
    expect(a.isUp()).toBe(false);
  });
});

describe('the pause card markup', () => {
  it('is a modal dialog named by its heading', () => {
    for (const mode of ['ready', 'paused', 'back']) {
      const html = pauseCardHtml({ welcome: 'Hi', touch: false, mode });
      expect(html).toMatch(/^<div class="pause-card" role="dialog" aria-modal="true" aria-labelledby="pause-title">/);
      expect(html).toContain('<h1 id="pause-title">');
    }
  });
});

describe('a job on the pause card (place jobs)', () => {
  const extras = [{ text: 'Find <3 fish>', progress: 1, target: 3, done: false }, { text: 'Sniff a bush', progress: 1, target: 1, done: true }];
  it('lists the extras under their heading only when given', () => {
    const html = pauseCardHtml({ welcome: null, touch: true, mode: 'paused', extras, extrasLabel: "Today's <extras>" });
    expect(html).toContain("Today&#39;s &lt;extras&gt;");
    expect(html).toContain('○ Find &lt;3 fish&gt; — 1/3');
    expect(html).toContain('✓ Sniff a bush');
    expect(html).not.toContain('<3 fish>');
    const none = pauseCardHtml({ welcome: null, touch: true, mode: 'paused', extras: null, extrasLabel: 'Extras' });
    expect(none).not.toContain('Extras');
    expect(pauseCardHtml({ welcome: null, touch: true, mode: 'paused' })).not.toContain('pause-extras');
  });
  it('shows the premise under the title in ready and back modes only, escaped', () => {
    for (const mode of ['ready', 'back']) {
      const html = pauseCardHtml({ welcome: 'Hi', touch: true, mode, premise: 'Mail <run>' });
      expect(html).toContain('<p class="pause-premise">Mail &lt;run&gt;</p>');
    }
    expect(pauseCardHtml({ welcome: null, touch: true, mode: 'paused', premise: 'Mail run' })).not.toContain('pause-premise');
    expect(pauseCardHtml({ welcome: 'Hi', touch: true, mode: 'ready' })).not.toContain('pause-premise');
  });
  it('pauseCardFor passes the job through, and hides the extras once the job is done', () => {
    const goals = { goals: [{ text: 'Meow twice', progress: 0, target: 2, done: false }], bonus: null };
    const s = { started: true, welcome: null, portrait: null, goals, job: { done: false, premiseText: 'Mail run', extrasLabel: 'Extras' } };
    const html = pauseCardFor(s, true);
    expect(html).toContain('Meow twice — 0/2');
    expect(html).not.toContain('pause-premise');
    expect(pauseCardFor({ ...s, job: { ...s.job, done: true } }, true)).not.toContain('Meow twice');
    expect(pauseCardFor({ ...s, started: false, job: { ...s.job } }, true)).toContain('Mail run');
    expect(pauseCardFor({ started: true, welcome: null, portrait: null, goals }, true)).not.toContain('Meow twice');
  });
});
