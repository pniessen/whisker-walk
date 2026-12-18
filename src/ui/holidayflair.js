// Holiday flair on the home screen and the Menu (docs/superpowers/specs/2026-11-27-holiday-merch-design.md, D23 to D29).
// A LAZY chunk: homebase.js imports it only while a window is open and the Settings choice is not Off, so outside the
// season nothing here is loaded. Plain DOM and CSS (its own <style>, added once), no canvas, no images. Everything is
// aria-hidden and takes no focus except the greeting, which is real text. Pink stays Start's alone.
//
// Equal treatment (D24): one strip, one greeting, one badge and one tint for each holiday, the same size and place. On the
// days two holidays overlap the home shows the NEARER one (the one whose own day is closer: Christmas is 25 Dec, Hanukkah
// its first night; a tie goes to the one that began first) and the Menu header says both, the shown one first.
import { HOLIDAY_IDS, holidayOn, holidayWindow, holidayOwnDay, nightOf } from '../holidays.js';
import { escapeHtml } from '../escapehtml.js';

const DAY = 86400000;
const startOfDay = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };

// The live calendar; a test hands pickHoliday its own over future ids (the rule is one, the rows are data).
const LIVE = { ids: HOLIDAY_IDS, on: holidayOn, window: holidayWindow, ownDay: holidayOwnDay };

// Which holiday the home shows: { id, other, others, night }, or null (nothing in its window, or Off). `pick` is the Settings
// choice: 'auto', 'off' or any listed holiday id; a chosen holiday that is not in its window falls back to Automatic.
// Open holidays rank by the distance of their own day (holidays.js holidayOwnDay), a tie going to the one that began first.
// `others` is every other open holiday in that order (the Menu names up to three); `other` is the first of them, or null.
// Winter Lights, the shared umbrella, shows only when no other holiday is in its window.
export function pickHoliday(pick = 'auto', now = new Date(), cal = LIVE) {
  if (pick === 'off') return null;
  const on = cal.ids.filter((id) => id !== 'winter' && cal.on(id, now));
  const t = startOfDay(now), y = new Date(now).getFullYear();
  // Days to the nearest own day (this year's, last year's or next year's: a window can cross New Year), counted in whole days.
  const far = (h) => Math.min(...[y - 1, y, y + 1].map((yy) => { const d = cal.ownDay(h, yy); return d === null ? Infinity : Math.abs(Math.round((d - t) / DAY)); }));
  const began = (h) => { for (const yy of [y, y - 1]) { const w = cal.window(h, yy); if (w && t >= w.from && t < w.to) return w.from; } return 0; };
  const ranked = [...on].sort((a, b) => far(a) - far(b) || began(a) - began(b));
  let id;
  if (pick !== 'auto' && on.includes(pick)) id = pick;
  else if (ranked.length) id = ranked[0];
  else if (cal.on('winter', now)) id = 'winter';
  else return null;
  const others = ranked.filter((h) => h !== id);
  return { id, other: others[0] ?? null, others, night: nightOf(now) };
}

// The greeting line, plain words, the same in both word sets.
export function greeting(id, night = 0) {
  if (id === 'christmas') return 'Merry Christmas! Lights are up all over.';
  if (id === 'hanukkah') return night >= 1 && night <= 8 ? `Happy Hanukkah! Tonight is night ${night}.` : 'Happy Hanukkah!';
  return 'Happy Winter Lights!';
}

// ---- the badges (one small inline SVG each; no text in them, no six-pointed star) ----
// The menorah: nine lights, the shamash higher in the middle, lit left to right, one more each night.
export function menorahSvg(night) {
  let s = '<svg viewBox="0 0 40 30" aria-hidden="true" focusable="false"><rect x="3" y="24" width="34" height="2.5" rx="1" fill="#c9d3e0"/><rect x="18.6" y="12" width="2.8" height="13" fill="#c9d3e0"/>';
  const light = (x, y, h, on) => `<rect x="${x - 0.9}" y="${y}" width="1.8" height="${h}" fill="#dfe6ee"/><ellipse cx="${x}" cy="${y - 2}" rx="1.3" ry="2.1" fill="${on ? '#ffc247' : '#6f7d94'}"/>`;
  for (let i = 0; i < 8; i++) s += light(i < 4 ? 4.5 + i * 3.4 : 24.5 + (i - 4) * 3.4, 17, 7, i < night);
  return s + light(20, 7, 5, true) + '</svg>';
}
const TREE_SVG = '<svg viewBox="0 0 40 30" aria-hidden="true" focusable="false"><path d="M12 24 20 8 28 24Z" fill="#2f7a4a"/><path d="M14 18 20 5 26 18Z" fill="#3a8a58"/><rect x="18.5" y="24" width="3" height="4" fill="#7a4e2a"/><circle cx="20" cy="14" r="1.3" fill="#f2c14e"/><circle cx="17" cy="21" r="1.2" fill="#d8303c"/><circle cx="23.5" cy="20" r="1.2" fill="#d8303c"/>'
  + '<circle cx="33" cy="20" r="5.5" fill="none" stroke="#2f7a4a" stroke-width="2.6"/><circle cx="30" cy="17" r="1.1" fill="#d8303c"/><circle cx="36" cy="22" r="1.1" fill="#d8303c"/></svg>';
const SNOW_SVG = '<svg viewBox="0 0 40 30" aria-hidden="true" focusable="false"><circle cx="20" cy="15" r="9" fill="none" stroke="#f2c14e" stroke-width="2"/><circle cx="20" cy="15" r="2.2" fill="#fff"/></svg>';

// ---- the styles (added once; steady lights, a slow fade under 1 Hz that stops with reduced motion) ----
export const FLAIR_CSS = `
.dr-top.hf-on { position: relative; }
.hf-strip { position: absolute; left: 0; right: 0; bottom: -9px; height: 8px; pointer-events: none; opacity: .9;
  background-size: 56px 100%; background-repeat: repeat-x; animation: hf-fade 6s ease-in-out infinite; }
html.phone .hf-strip { height: 6px; bottom: -7px; }
html.tv .hf-strip { height: calc(8px * var(--tv-s, 1)); bottom: calc(-9px * var(--tv-s, 1)); }
.hf-strip[data-hf="christmas"] { background-image: radial-gradient(circle at 12.5% 50%, #d8303c 0 2.6px, transparent 3.4px), radial-gradient(circle at 37.5% 50%, #f2c14e 0 2.6px, transparent 3.4px), radial-gradient(circle at 62.5% 50%, #3fae5e 0 2.6px, transparent 3.4px), radial-gradient(circle at 87.5% 50%, #f2c14e 0 2.6px, transparent 3.4px); }
.hf-strip[data-hf="hanukkah"] { background-image: radial-gradient(circle at 12.5% 50%, #4a7fd8 0 2.6px, transparent 3.4px), radial-gradient(circle at 37.5% 50%, #dfe6ee 0 2.6px, transparent 3.4px), radial-gradient(circle at 62.5% 50%, #2f5fb0 0 2.6px, transparent 3.4px), radial-gradient(circle at 87.5% 50%, #dfe6ee 0 2.6px, transparent 3.4px); }
.hf-strip[data-hf="winter"] { background-image: radial-gradient(circle at 12.5% 50%, #f2c14e 0 2.6px, transparent 3.4px), radial-gradient(circle at 37.5% 50%, #9ad0f0 0 2.6px, transparent 3.4px), radial-gradient(circle at 62.5% 50%, #f2ead2 0 2.6px, transparent 3.4px), radial-gradient(circle at 87.5% 50%, #9ad0f0 0 2.6px, transparent 3.4px); }
.hf-badge { display: inline-flex; align-items: center; height: 32px; padding: 0 6px; background: var(--hud); border-radius: 999px; }
.hf-badge svg { height: 26px; width: auto; display: block; }
html.phone .hf-badge { height: 28px; padding: 0 4px; }
html.phone .hf-badge svg { height: 20px; }
html.tv .hf-badge { height: calc(32px * var(--tv-s, 1)); } html.tv .hf-badge svg { height: calc(24px * var(--tv-s, 1)); }
.hf-greet { position: absolute; top: 10px; left: 12px; max-width: calc(100% - 112px); z-index: 1; margin: 0; padding: 3px 10px; border-radius: 999px; background: var(--hud); color: #fff;
  font-size: 13px; font-weight: 600; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none; }
html.phone .hf-greet { max-width: calc(100% - 24px); }
html.tv .hf-greet { font-size: calc(24px * var(--tv-s, 1)); max-width: 15em; white-space: normal; line-height: 1.25; } html.tv .dr-stage:has(.hf-greet) .dr-choose { top: calc(24px + 60px * var(--tv-s, 1)); }
.dr-stage.party-on .hf-greet { display: none; }
@media (min-height: 501px) {
html:not(.tv):has(.hf-greet) .visit-cel.style-c .visit-cel-bubble { top: 38px; }
}
@media (max-height: 500px) { /* a phone on its side has no room under it (the present would lie on the bubble): the greeting waits instead */
html:not(.tv):has(.visit-cel.style-c:not(.away)) .hf-greet { visibility: hidden; }
}
html:not(.tv):has(.hf-greet) .visit-welcome { margin-top: 30px; }
html.tv:has(.hf-greet) .visit-cel.style-c .visit-cel-bubble { top: calc(24px + 60px * var(--tv-s, 1)); } /* the Board's greeting is two lines: the bubble hangs below it */
.dr-title.hf-snow { position: relative; }
.dr-title.hf-snow::after { content: ""; position: absolute; left: 6px; top: -3px; width: 3px; height: 3px; border-radius: 50%; background: #fff;
  box-shadow: 22px 3px #fffc, 58px -1px #fff, 96px 4px #fffc, 140px 0 #fff, 7px 22px #fff8, 66px 24px #fffc, 118px 21px #fff8; opacity: .85; animation: hf-drift 6s ease-in-out infinite; pointer-events: none; }
.hf-menu > h2, #homebase .hf-menu > h2 { padding: 4px 12px; border-radius: 10px; color: #fff; }
.hf-menu[data-hf="christmas"] > h2 { background: linear-gradient(90deg, #1f5a38, #8a2230); }
.hf-menu[data-hf="hanukkah"] > h2 { background: linear-gradient(90deg, #1e3a78, #6f86b0); }
.hf-menu-line { margin: 0 0 4px; font-size: 14px; color: #f1e0c2; }
html.tv .hf-menu-line { font-size: calc(24px * var(--tv-s, 1)); }
@keyframes hf-fade { 0%, 100% { opacity: .95; } 50% { opacity: .7; } }
@keyframes hf-drift { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(2px); } }
html.hf-still .hf-strip, html.hf-still .hf-snow::after { animation: none; }
@media (prefers-reduced-motion: reduce) { .hf-strip, .hf-snow::after { animation: none; } }
`;

let styled = false;
function addStyle(doc) {
  if (styled || doc.getElementById?.('hf-style')) { styled = true; return; }
  const el = doc.createElement('style');
  el.id = 'hf-style';
  el.textContent = FLAIR_CSS;
  doc.head.appendChild(el);
  styled = true;
}

// Put the flair on whatever of home and the Menu header `root` holds now (called after every render, so it is idempotent:
// a rebuilt root has none of it yet, a root it already dressed is left alone). `reduced` freezes the lights and the snow.
export function mountFlair(root, { pick = 'auto', reduced = false, now = new Date() } = /** @type {any} */ ({})) {
  const doc = root?.ownerDocument;
  const hol = pickHoliday(pick, now);
  if (!doc || !hol) return false;
  addStyle(doc);
  doc.documentElement.classList.toggle('hf-still', !!reduced);
  const { id, others, night } = hol;
  const top = root.querySelector('.dr-top');
  if (top && !top.classList.contains('hf-on')) {
    top.classList.add('hf-on');
    const strip = doc.createElement('div');
    strip.className = 'hf-strip'; strip.dataset.hf = id; strip.setAttribute('aria-hidden', 'true');
    top.appendChild(strip);
    const badge = doc.createElement('span');
    badge.className = 'hf-badge'; badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = id === 'hanukkah' ? menorahSvg(night) : id === 'christmas' ? TREE_SVG : SNOW_SVG;
    top.querySelector('.dr-visit')?.after(badge) ?? top.querySelector('.hb-menu-btn')?.before(badge);
    if (id === 'winter') top.querySelector('.dr-title')?.classList.add('hf-snow');
    const stage = root.querySelector('#dr-stage');
    if (stage) {
      const p = doc.createElement('p');
      p.className = 'hf-greet'; p.textContent = greeting(id, night);
      stage.appendChild(p);
    }
  }
  const menu = root.querySelector('.hb-menu');
  if (menu && !menu.classList.contains('hf-menu')) {
    menu.classList.add('hf-menu'); menu.dataset.hf = id;
    const line = doc.createElement('p');
    line.className = 'hf-menu-line';
    line.innerHTML = escapeHtml(greeting(id, night)) + others.slice(0, 3).map((o) => ` ${escapeHtml(greeting(o, night))}`).join('');
    menu.querySelector('h2')?.after(line);
  }
  // Lazy-load the New Year flair if needed.
  const stage = root.querySelector('#dr-stage');
  if (stage) {
    import('./newyear.js').then((ny) => {
      ny.mountNewYear(root, { now, isWinterLights: id === 'winter' });
    });
  }
  return true;
}
