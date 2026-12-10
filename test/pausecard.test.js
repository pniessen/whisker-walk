import { describe, it, expect } from 'vitest';
import { createPauseCardA11y } from '../src/ui/pausecard.js';
import { pauseCardHtml, pauseCardFor } from '../src/game/walk.js';
import { readFileSync } from 'node:fs';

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

describe('the trimmed pause card (the owner, 2026-12-08)', () => {
  it('keeps the cat, the title, Keep exploring, Head home and Story so far, and drops the rank, the errands list, Sound, Music, View and the controls list', () => {
    const html = pauseCardHtml({ welcome: null, touch: true, mode: 'paused', portrait: 'data:image/png;base64,AA', story: true, rank: 'Whisker Legend', extras: [{ text: 'Spot 4 animals', done: false, progress: 0, target: 4 }], sound: { sound: true, music: true, zoom: 1 } });
    expect(html).toContain('class="screen-cat"');
    expect(html).toContain('<h1 id="pause-title">Paused</h1>');
    expect(html).toContain('id="btn-resume"');
    expect(html).toContain('id="btn-end"');
    expect(html).toContain('id="btn-story"');
    for (const gone of ['pause-rank', 'Whisker Legend', 'pause-extras', 'Spot 4 animals', 'pause-sound', 'pause-music', 'pause-view', 'controls-hint']) expect(html, gone).not.toContain(gone);
    expect(pauseCardHtml({ welcome: null, touch: true, mode: 'paused' })).not.toContain('btn-story');
  });
  it('shows the premise under the title in ready and back modes only, escaped', () => {
    for (const mode of ['ready', 'back']) {
      const html = pauseCardHtml({ welcome: 'Hi', touch: true, mode, premise: 'Mail <run>' });
      expect(html).toContain('<p class="pause-premise">Mail &lt;run&gt;</p>');
    }
    expect(pauseCardHtml({ welcome: null, touch: true, mode: 'paused', premise: 'Mail run' })).not.toContain('pause-premise');
    expect(pauseCardHtml({ welcome: 'Hi', touch: true, mode: 'ready' })).not.toContain('pause-premise');
  });
  it('pauseCardFor passes the job\'s premise through and never lists the errands (they are in the HUD)', () => {
    const goals = { goals: [{ text: 'Meow twice', progress: 0, target: 2, done: false }], bonus: null };
    const s = { started: true, welcome: null, portrait: null, goals, job: { done: false, premiseText: 'Mail run' } };
    expect(pauseCardFor(s, true)).not.toContain('Meow twice');
    expect(pauseCardFor(s, true)).not.toContain('pause-premise');
    expect(pauseCardFor({ ...s, started: false }, true)).toContain('Mail run');
    expect(pauseCardFor({ ...s, started: false }, true)).not.toContain('Meow twice');
  });
});

// ---- Folded from test/pausestable.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
const { pauseCardHtml } = await import('../src/game/walkcards.js');

// The pause menu must not move under the finger (blind playthrough, walk 2): the premise is drawn
// above the buttons, and a card centred on the screen shifted its buttons ~50 px when they came after the card opened. jsdom has no layout,
// so this pins the two halves: the buttons and everything below them are the same HTML with or without the list, and the touch card is
// anchored to the bottom edge (so growth above goes upward). The measured proof was a real Chrome run at 390x844 (see the pull request).
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const tail = (html) => html.slice(html.indexOf('<div class="screen-actions">'));

describe('the pause card keeps its buttons still', () => {
  it('draws the premise above the buttons, and the buttons block the same either way', () => {
    const plain = pauseCardHtml({ welcome: null, touch: true, mode: 'back', story: true });
    const withPremise = pauseCardHtml({ welcome: null, touch: true, mode: 'back', story: true, premise: 'A sock is lost.' });
    expect(withPremise).toContain('pause-premise');
    expect(withPremise.indexOf('pause-premise')).toBeLessThan(withPremise.indexOf('btn-resume'));
    expect(tail(withPremise)).toBe(tail(plain));
    expect(withPremise).not.toContain('pause-extras'); // the errands list is in the HUD only
  });
  it('anchors the touch card to the bottom edge, so a list that appears pushes upward', () => {
    const rule = css.match(/body\.touch-mode \.pause-card\s*\{([^}]*)\}/);
    expect(rule, 'a touch-mode .pause-card rule').toBeTruthy();
    expect(rule[1]).toMatch(/align-content:\s*end/);
  });
  it('the card is still the grid that rule works on, full height', () => {
    const base = css.match(/\n\.pause-card\s*\{([^}]*)\}/)[1];
    expect(base).toMatch(/display:\s*grid/);
    expect(base).toMatch(/height:\s*100%/);
  });
});
}
