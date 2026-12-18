// New Year moment on 31 Dec and 1 Jan, while Winter Lights is open: a greeting line and one soft sparkle.
// Lazy, loaded only inside the holiday flair when Winter Lights is in its window (docs/superpowers/specs/2026-12-11-new-year-moment-design.md).
// A layer: never ranks against Hanukkah or Kwanzaa; the line replaces Winter Lights' greeting only when Winter Lights is the home,
// otherwise it is a second pill under the home holiday's greeting.
// The once-per-day flag is a variable in the page, not stored.

import { holidayOn } from '../holidays.js';
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';

// Add the New Year phrases to the phrase table when this module loads.
addPhrases({
  'holiday.newyear.eve': 'Almost a new year! Happy walking.',
  'holiday.newyear.day': "Happy New Year! Here's to a year of walks.",
});

// Is today (at `now`, local time) 31 Dec (eve) or 1 Jan (day)? Returns 'eve', 'day' or null.
// True only while Winter Lights is open.
export function newYearDay(now = new Date()) {
  if (!holidayOn('winter', now)) return null;
  const d = new Date(now);
  const m = d.getMonth() + 1; // 1-12
  const day = d.getDate();
  if (m === 12 && day === 31) return 'eve';
  if (m === 1 && day === 1) return 'day';
  return null;
}

// The New Year greeting, plain words, the same in both word sets.
function newYearGreeting(/** @type {'eve' | 'day' | null} */ type) {
  if (type === 'eve') return phrase('holiday.newyear.eve');
  if (type === 'day') return phrase('holiday.newyear.day');
  return '';
}

// Pure helper: CSS for the sparkle animation and styling.
export const NEW_YEAR_CSS = `
.ny-pill { margin-top: 6px; padding: 3px 10px; border-radius: 999px; background: var(--hud); color: #fff; max-width: calc(100% - 24px);
  font-size: 12px; font-weight: 600; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
html.phone .ny-pill { font-size: 11px; }
html.tv .ny-pill { font-size: calc(20px * var(--tv-s, 1)); }
.ny-sparkle { position: absolute; left: 50%; top: 50%; width: 2px; height: 2px; border-radius: 50%; background: #f2c14e;
  box-shadow: 0 0 1px 0.5px #fff inset; opacity: 0; animation: ny-rise 4s ease-out forwards; pointer-events: none; }
@keyframes ny-rise { 0% { transform: translate(-50%, 0); opacity: 0.8; } 100% { transform: translate(-50%, -80px); opacity: 0; } }
html.hf-still .ny-sparkle, html.still-motion .ny-sparkle { animation: none; display: none; }
@media (prefers-reduced-motion: reduce) { .ny-sparkle { animation: none; display: none; } }
`;

let styledNY = false;
function addNYStyle(/** @type {any} */ doc) {
  if (styledNY || doc.getElementById?.('ny-style')) { styledNY = true; return; }
  const el = doc.createElement('style');
  el.id = 'ny-style';
  el.textContent = NEW_YEAR_CSS;
  doc.head.appendChild(el);
  styledNY = true;
}

// Track which day string we last played the sparkle for, to avoid replay on rerender.
let lastSparkleDay = '';

// Add the New Year pill below the home holiday's greeting (or replace Winter Lights' if Winter Lights is the home).
// Called from `mountFlair` after the holiday greeting is built.
export function mountNewYear(/** @type {any} */ root, { now = new Date(), isWinterLights = false } = /** @type {any} */ ({})) {
  const doc = root?.ownerDocument;
  const type = newYearDay(now);
  if (!doc || !type) { lastSparkleDay = ''; return false; }

  addNYStyle(doc);

  const stage = root.querySelector('#dr-stage');
  if (!stage) return false;

  if (isWinterLights) {
    // Replace Winter Lights' greeting with the New Year one.
    const greet = stage.querySelector('.hf-greet');
    if (greet) greet.textContent = newYearGreeting(type);
  } else {
    // Add a second pill under the home holiday's greeting.
    const pill = doc.createElement('p');
    pill.className = 'ny-pill';
    pill.textContent = newYearGreeting(type);
    stage.appendChild(pill);
  }

  // Play the sparkle once per day per page load.
  const dayString = `${new Date(now).getFullYear()}-${String(new Date(now).getMonth() + 1).padStart(2, '0')}-${String(new Date(now).getDate()).padStart(2, '0')}`;
  if (lastSparkleDay !== dayString) {
    lastSparkleDay = dayString;
    // Create 18 sparkle dots with staggered animations.
    for (let i = 0; i < 18; i++) {
      const dot = doc.createElement('div');
      dot.className = 'ny-sparkle';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.left = `${50 + (Math.random() - 0.5) * 60}px`;
      dot.style.top = `${50 + (Math.random() - 0.5) * 20}px`;
      dot.style.animationDelay = `${i * 0.15}ms`;
      stage.appendChild(dot);
    }
  }

  return true;
}
