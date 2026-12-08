// The walk summary's small pieces: a warm cheer line, the stat tiles, the
// numbers that count up, and confetti for a new best walk. Looks only — the
// numbers come in already worked out, and nothing here touches the save.
// No Math.random: the confetti draws from a seeded mulberry32.

import { escapeHtml } from '../game/util.js';
import { PAW } from './pawicon.js';
import { confettiHtml } from './visitcelebration.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { MARKET_LINES } from '../marketwords.js';

const CHEERS = ['What a trip!', 'Great exploring!', 'Happy paws!', 'You did it!', 'What fun!'];

// Same walk, same cheer: a fixed pick, never a random one.
export function summaryCheer(/** @type {unknown} */ earned, /** @type {unknown} */ discoveries) {
  const n = Math.abs(Math.trunc((Number(earned) || 0) + (Number(discoveries) || 0)));
  return CHEERS[n % CHEERS.length];
}

// The in-game setting OR the OS setting. Tests (and old browsers) have no
// matchMedia; then the setting alone decides.
export function prefersReducedMotion(/** @type {{ get?: (key: 'reducedMotion') => unknown } | null | undefined} */ settings) {
  if (settings?.get?.('reducedMotion')) return true;
  const mm = globalThis.matchMedia;
  if (typeof mm !== 'function') return false;
  try { return !!mm('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

// Every [data-count] inside root counts 0 → N with an ease-out. The markup
// already holds the final text, so nothing is written until the first frame
// and a frame that never comes leaves the right number. Reduced motion: the
// final text at once, no frames.
export function countUp(/** @type {ParentNode | null | undefined} */ root, {
  reduced = false,
  raf = globalThis.requestAnimationFrame,
  now = () => performance.now(),
  ms = 900,
} = /** @type {any} */ ({})) {
  const items = [...(root?.querySelectorAll?.('[data-count]') ?? [])].map((el) => ({
    el, n: Number(el.dataset.count) || 0, suffix: el.dataset.suffix ?? '',
  }));
  const write = (/** @type {number} */ k) => {
    for (const { el, n, suffix } of items) el.textContent = `${Math.round(n * k)}${suffix}`;
  };
  if (!items.length) return;
  if (reduced || typeof raf !== 'function') { write(1); return; }
  const start = now();
  const frame = () => {
    const t = Math.min(1, Math.max(0, (now() - start) / ms));
    write(1 - (1 - t) ** 3);
    if (t < 1) raf(frame);
  };
  raf(frame);
}

// A new best walk gets a shower of confetti, the same every time for the
// same score. None under reduced motion.
export function bestWalkConfetti(/** @type {unknown} */ earned, /** @type {{ reduced?: boolean }} */ { reduced = false } = {}) {
  if (reduced) return '';
  return confettiHtml(0, mulberry32(seedFromCode(`best-walk-${earned}`)), 40);
}

function tile(/** @type {string} */ emoji, /** @type {unknown} */ value, /** @type {string} */ label, suffix = '') {
  // 🐾 is drawn as the light paw; the other tiles keep their emoji.
  if (emoji === '🐾') emoji = PAW;
  const v = Number(value) || 0;
  const suf = suffix ? ` data-suffix="${escapeHtml(suffix)}"` : '';
  return `<div class="stat"><span class="stat-emoji" aria-hidden="true">${emoji}</span>`
    + `<span class="stat-value" data-count="${v}"${suf}>${v}${escapeHtml(suffix)}</span>`
    + `<span class="stat-label">${label}</span></div>`;
}

// The stat tiles. A walk with no goals (the den) has no goals tile at all,
// rather than a "0/3". `treats` (the Market's tally, an integer on a Market
// walk only) adds its tile after the cats greeted; without it, nothing changes.
// Five tiles (a Market walk with goals) are marked `five`, so style.css keeps
// them in one row instead of the goals tile wrapping alone.
export function summaryStatsHtml(/** @type {{ earned: number, discoveries: number, friendsGreeted: number, goalsDone: number, hasGoals: boolean, treats?: number }} */ { earned, discoveries, friendsGreeted, goalsDone, hasGoals, treats }) {
  const five = Number.isInteger(treats) && hasGoals;
  return `<div class="summary-stats${five ? ' five' : ''}">${tile('🐾', earned, 'paw points')}`
    + `${tile('🔍', discoveries, 'discoveries')}`
    + `${tile('😺', friendsGreeted, 'cats greeted')}`
    + `${Number.isInteger(treats) ? tile('😋', treats, MARKET_LINES.summaryTreats()) : ''}`
    + `${hasGoals ? tile('⭐', goalsDone, 'errands done', '/3') : ''}</div>`;
}

// One Settings toggle row. The whole row is a <label>, so tapping the words
// flips it; the real checkbox stays underneath (role="switch", keyboard,
// focus) and the drawn track + knob after it is only a picture of it.
export function settingsSwitchHtml(/** @type {string} */ id, /** @type {boolean} */ checked, /** @type {string} */ text) {
  return `<label class="settings-row settings-switch"><span class="settings-label">${escapeHtml(text)}</span>`
    + `<input type="checkbox" role="switch" id="${escapeHtml(id)}" ${checked ? 'checked ' : ''}/><span class="switch" aria-hidden="true"></span></label>`;
}
