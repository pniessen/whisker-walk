// The secret tunnels' words, card and crawl (docs/superpowers/specs/2026-12-07-teleport-doors-design.md 3.3, 3.8). LAZY, in the
// teleport chunk with src/tunnel.js: the lines join the phrase table when this file comes, so none is in the start-up download.
// Both word sets say the same except the first question, where the clan set is a little more excited (the `plainGates` rule,
// as teleui.js); none uses a series word (test/tunnel.test.js). The journal's one line ("Secret tunnels: 1 of 4") is
// src/journal.js's own: the journal is start-up code and may not wait for this file.
import { addPhrases, phrase } from './clanphrases.js';
import { wordRule } from './wordset.js';
import { ensureStyle } from './teleui.js';

/** @type {(tag: string) => string} */ let padTag = () => '';
/** @type {(s: string) => string} */ let lower = (s) => s;
/** @type {(s: unknown) => string} */ let escapeHtml = (s) => String(s);
export function setup(host) { ({ padTag, lower, escapeHtml } = host); }

const plain = () => wordRule('plainGates');
export const LINES = Object.freeze({
  'tunnel.pill': 'Crawl in',
  'tunnel.notnow': 'Not now',
  'tunnel.first': () => (plain() ? 'Crawl in? You don’t know where it goes!' : 'A secret tunnel! Crawl in? You don’t know where it goes.'),
  'tunnel.go': (name) => `Crawl through to ${name}?`,
  'tunnel.guest': (name) => `This way to ${name}.`,
  'tunnel.coop': 'The tunnel is waiting. Two cats go together when we’re ready!',
});
addPhrases(LINES);

export const CRAWL_MS = 1000; // the dark circle closes, the root shapes go by, the circle opens at the other end
export const CRAWL_FADE_MS = 400; // reduced motion
export const crawlMs = (reducedMotion) => (reducedMotion ? CRAWL_FADE_MS : CRAWL_MS);

export const CSS = `
.tn-crawl{position:absolute;inset:0;overflow:hidden;background:#1d1611;clip-path:circle(0% at 50% 50%);animation:tn-close 1s cubic-bezier(.5,0,.8,1) forwards}
.tn-root{position:absolute;top:-30%;width:14px;height:160%;border-radius:7px;background:#4a3524;opacity:.7;animation:tn-go 1s linear forwards}
.tn-root:nth-child(1){left:12%;transform:rotate(8deg)}.tn-root:nth-child(2){left:36%;width:10px;animation-delay:.15s;transform:rotate(-6deg)}
.tn-root:nth-child(3){left:61%;animation-delay:.05s;transform:rotate(5deg)}.tn-root:nth-child(4){left:84%;width:10px;animation-delay:.25s;transform:rotate(-9deg)}
.tn-crawl .tele-line{position:relative;color:#f1e4c9;padding:0 16px;text-align:center;font:700 clamp(1.4rem,5vw,2.4rem)/1.25 Avenir,'Trebuchet MS',sans-serif;display:grid;place-items:center;height:100%}
.tn-crawl.opening{position:fixed;z-index:12;pointer-events:none;clip-path:circle(75% at 50% 50%);animation:tn-open .6s ease-out forwards}
.tn-crawl.opening .tn-root,.tn-crawl.opening .tele-line{display:none}
.tn-crawl.calm,.tn-crawl.calm.opening{clip-path:none;opacity:0;animation:tele-fade .4s ease forwards}
.tn-crawl.calm .tn-root{animation:none}
.tn-crawl.calm.opening{opacity:1;animation:tele-fadeout .4s ease forwards}
.tn-emblem{width:84px;height:62px;border-radius:50% 50% 8px 8px;background:radial-gradient(ellipse at 50% 70%,#120d09 0,#241a12 55%,#6b4f33 58%,#6b4f33 100%)}
html.tv .tn-emblem{width:calc(140px * var(--tv-s,1));height:calc(104px * var(--tv-s,1));grid-column:1/-1;justify-self:center}
@keyframes tn-close{from{clip-path:circle(0% at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}}
@keyframes tn-go{from{transform:translateY(-30%)}to{transform:translateY(30%)}}
@keyframes tn-open{from{opacity:1;clip-path:circle(75% at 50% 50%)}to{opacity:0;clip-path:circle(0% at 50% 50%)}}
@media (prefers-reduced-motion:reduce){.tn-crawl{clip-path:none;opacity:0;animation:tele-fade .4s ease forwards}.tn-root{animation:none}.tn-crawl.opening{opacity:1;animation:tele-fadeout .4s ease forwards}}
`;
let styled = false;
function style(doc = globalThis.document) {
  ensureStyle(doc); // (the swirl's fade keyframes)
  if (styled) return;
  try {
    const el = doc.createElement('style');
    el.textContent = CSS;
    doc.head.append(el);
    styled = true;
  } catch { /* no page (a test) */ }
}

// The crawl, as the overlay's content while the next place comes: a dark circle closing on her. The line stays empty until
// the place is slow ("Nearly there!"), and there is no toast on arrival (src/tunnel.js).
export function crawlHtml({ calm = false } = {}) {
  style();
  return `<div class="tn-crawl${calm ? ' calm' : ''}" aria-hidden="true"><i class="tn-root"></i><i class="tn-root"></i><i class="tn-root"></i><i class="tn-root"></i><p class="tele-line"></p></div>`;
}
// The dark circle opening on the arrival, gone in under a second.
export function opening({ calm = false, doc = globalThis.document, later = setTimeout } = /** @type {{ calm?: boolean, doc?: Document, later?: (fn: () => void, ms: number) => unknown }} */ ({})) {
  try {
    style(doc);
    const el = doc.createElement('div');
    el.className = `tn-crawl opening${calm ? ' calm' : ''}`;
    el.setAttribute('aria-hidden', 'true');
    doc.body.append(el);
    later(() => el.remove(), 700);
  } catch { /* nothing to open on */ }
}

// The question at a tunnel she can crawl into. The first time: "Crawl in? You don't know where it goes!"; once found, the far
// place is named. The buttons are the crossing card's own (crossing.js wires them by id), 48 px high, with the pad's tags.
export function cardHtml({ name, known = false, extras = [] }) {
  style();
  const question = known ? phrase('tunnel.go', lower(name)) : phrase('tunnel.first');
  return `<div class="pause-card cross-card tele-card">
      <div class="tn-emblem" aria-hidden="true"></div>
      <h2>${escapeHtml(question)}</h2>
      ${(Array.isArray(extras) ? extras : []).map((e) => `<p>${escapeHtml(e)}</p>`).join('')}
      <button id="btn-cross-yes" class="btn" type="button">${escapeHtml(phrase('tunnel.pill'))}${padTag('⟦confirm⟧')}</button>
      <button id="btn-cross-no" class="btn" type="button">${escapeHtml(phrase('tunnel.notnow'))}${padTag('⟦back⟧')}</button>
    </div>`;
}
