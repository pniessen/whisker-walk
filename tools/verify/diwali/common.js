// Shared SVG pieces for the Diwali mock-ups (docs/superpowers/specs/2026-12-10-diwali-design.md). Flat sketches, not the game.
// Colours: marigold, magenta, turquoise, gold, cream; terracotta lamps with a steady round glow (never a flame the cat can touch).
export const C = { marigold: '#f08a1c', yellow: '#f6c33b', magenta: '#c2185b', pink: '#ee6aa7', turq: '#1a9e9a', gold: '#f2c14e', cream: '#fff3d6', clay: '#b65a2e', clayDark: '#7f3b1c', plum: '#3a1838', white: '#ffffff' };

// The glow gradient, once per svg.
export const DEFS = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc247" stop-opacity=".7"/><stop offset="1" stop-color="#ff9a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="glowsoft"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a2a" stop-opacity="0"/></radialGradient></defs>`;

// A little clay lamp at (x, y) (the bowl's rim centre), scale s. lit: the steady glow; flat: the low rung's flat colour, no sprite.
export function diya(x, y, s = 1, { lit = true, flat = false } = {}) {
  const bowl = `<path d="M${x - 9 * s} ${y} Q${x - 7 * s} ${y + 7 * s} ${x} ${y + 7 * s} Q${x + 8 * s} ${y + 7 * s} ${x + 12 * s} ${y - 2 * s} L${x + 6 * s} ${y} Z" fill="${C.clay}" stroke="${C.clayDark}" stroke-width="${0.8 * s}"/>`
    + `<path d="M${x - 9 * s} ${y} L${x + 6 * s} ${y}" stroke="${C.marigold}" stroke-width="${1.2 * s}"/>`;
  if (!lit) return bowl;
  if (flat) return bowl + `<ellipse cx="${x + 7 * s}" cy="${y - 2.2 * s}" rx="${2.6 * s}" ry="${2.2 * s}" fill="#ffc247"/>`;
  return `<circle cx="${x + 7 * s}" cy="${y - 4 * s}" r="${13 * s}" fill="url(#glow)"/>` + bowl + `<circle cx="${x + 7 * s}" cy="${y - 3 * s}" r="${2.4 * s}" fill="#fff6c8"/>`;
}

// A rangoli: petals and dots in rings, flat colour, seen a little from above (ry squashed). No sign, no writing.
export function rangoli(cx, cy, r, squash = 0.45, order = [C.magenta, C.marigold, C.turq, C.gold, C.white]) {
  let s = `<g transform="translate(${cx} ${cy}) scale(1 ${squash})">`;
  s += `<circle r="${r}" fill="${order[2]}"/><circle r="${r * 0.86}" fill="${C.cream}"/>`;
  const ring = (n, rr, pr, col) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; s += `<ellipse cx="${Math.cos(a) * rr}" cy="${Math.sin(a) * rr}" rx="${pr}" ry="${pr * 0.5}" transform="rotate(${(a * 180) / Math.PI} ${Math.cos(a) * rr} ${Math.sin(a) * rr})" fill="${col}"/>`; } };
  ring(16, r * 0.68, r * 0.16, order[0]);
  s += `<circle r="${r * 0.48}" fill="${order[3]}"/>`;
  ring(10, r * 0.33, r * 0.12, order[1]);
  s += `<circle r="${r * 0.17}" fill="${order[0]}"/><circle r="${r * 0.07}" fill="${order[4]}"/>`;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; s += `<circle cx="${Math.cos(a) * r * 0.93}" cy="${Math.sin(a) * r * 0.93}" r="${r * 0.035}" fill="${order[4]}"/>`; }
  return s + '</g>';
}

// A string of lights between two points with a sag; flat: no glow halos.
export function lights(x1, y1, x2, y2, n = 10, sag = 14, flat = false, cols = ['#fff3d6', C.marigold, C.pink]) {
  let s = `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}" stroke="#3a2a22" stroke-width="1.2" fill="none"/>`;
  for (let i = 1; i < n; i++) {
    const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * ((y1 + y2) / 2 + sag * 2) + t * t * y2;
    const c = cols[i % cols.length];
    if (!flat) s += `<circle cx="${x}" cy="${y + 3}" r="7" fill="url(#glowsoft)"/>`;
    s += `<circle cx="${x}" cy="${y + 3}" r="2.6" fill="${c}"/>`;
  }
  return s;
}

// A marigold garland (a drooping line of orange and yellow balls).
export function garland(x1, x2, y, sag = 10) {
  let s = '';
  const n = Math.round((x2 - x1) / 7);
  for (let i = 0; i <= n; i++) { const t = i / n; const x = x1 + (x2 - x1) * t; const yy = y + Math.sin(t * Math.PI) * sag; s += `<circle cx="${x}" cy="${yy}" r="3.6" fill="${i % 2 ? C.yellow : C.marigold}"/>`; }
  return s;
}

// The cat, sitting, seen from the side (a ginger tabby), at (x, y) = the feet, scale s. Optional worn pieces.
export function cat(x, y, s = 1, wear = {}) {
  const k = (n) => n * s;
  let g = `<g transform="translate(${x} ${y})">`;
  g += `<path d="M${k(18)} ${k(-6)} Q${k(44)} ${k(-4)} ${k(40)} ${k(-26)}" stroke="#d9822b" stroke-width="${k(6)}" fill="none" stroke-linecap="round"/>`;
  g += `<ellipse cx="${k(4)}" cy="${k(-22)}" rx="${k(20)}" ry="${k(22)}" fill="#e89a3c"/>`;
  if (wear.sweater) g += `<path d="M${k(-15)} ${k(-30)} Q${k(4)} ${k(-44)} ${k(23)} ${k(-30)} L${k(22)} ${k(-12)} Q${k(4)} ${k(-4)} ${k(-14)} ${k(-12)} Z" fill="${C.marigold}"/>` + [[-8, -24], [0, -20], [8, -24], [15, -18], [-3, -12], [10, -11]].map(([a, b], i) => `<circle cx="${k(a)}" cy="${k(b)}" r="${k(1.8)}" fill="${i % 2 ? C.white : C.pink}"/>`).join('');
  g += `<path d="M${k(-6)} ${k(-38)} q${k(4)} ${k(6)} ${k(0)} ${k(12)} M${k(6)} ${k(-40)} q${k(4)} ${k(6)} ${k(0)} ${k(12)}" stroke="#b8651e" stroke-width="${k(2.4)}" fill="none"/>`;
  g += `<ellipse cx="${k(-10)}" cy="${k(-2)}" rx="${k(6)}" ry="${k(3)}" fill="#f2b468"/><ellipse cx="${k(10)}" cy="${k(-2)}" rx="${k(6)}" ry="${k(3)}" fill="#f2b468"/>`;
  g += `<circle cx="${k(-6)}" cy="${k(-50)}" r="${k(15)}" fill="#e89a3c"/>`;
  g += `<path d="M${k(-18)} ${k(-58)} L${k(-16)} ${k(-74)} L${k(-6)} ${k(-62)} Z M${k(2)} ${k(-62)} L${k(8)} ${k(-74)} L${k(10)} ${k(-56)} Z" fill="#e89a3c"/>`;
  g += `<path d="M${k(-16)} ${k(-61)} L${k(-15)} ${k(-69)} L${k(-10)} ${k(-63)} Z M${k(4)} ${k(-62)} L${k(7)} ${k(-69)} L${k(8)} ${k(-59)} Z" fill="#f6b8b0"/>`;
  g += `<circle cx="${k(-12)}" cy="${k(-52)}" r="${k(2.2)}" fill="#2c3a1a"/><circle cx="${k(0)}" cy="${k(-52)}" r="${k(2.2)}" fill="#2c3a1a"/><path d="M${k(-7)} ${k(-46)} l${k(1.5)} ${k(2)} l${k(1.5)} ${k(-2)} Z" fill="#c6646a"/>`;
  if (wear.scarf) g += `<path d="M${k(-19)} ${k(-40)} Q${k(-6)} ${k(-32)} ${k(9)} ${k(-40)} L${k(9)} ${k(-35)} Q${k(-6)} ${k(-27)} ${k(-19)} ${k(-35)} Z" fill="${C.magenta}" stroke="${C.gold}" stroke-width="${k(1.2)}"/><path d="M${k(4)} ${k(-35)} l${k(4)} ${k(14)} l${k(5)} ${k(-2)} l${k(-3)} ${k(-13)}Z" fill="${C.magenta}" stroke="${C.turq}" stroke-width="${k(1)}"/>`;
  if (wear.collar) { for (let i = 0; i < 7; i++) g += `<circle cx="${k(-18 + i * 4.3)}" cy="${k(-37 + Math.sin((i / 6) * Math.PI) * 3)}" r="${k(2.6)}" fill="${i % 2 ? C.yellow : C.marigold}"/>`; }
  if (wear.star) g += `<path d="M${k(28)} ${k(-50)} l${k(4)} ${k(8)} l${k(9)} ${k(1)} l${k(-7)} ${k(6)} l${k(3)} ${k(9)} l${k(-9)} ${k(-5)} l${k(-9)} ${k(5)} l${k(3)} ${k(-9)} l${k(-7)} ${k(-6)} l${k(9)} ${k(-1)} Z" fill="${C.marigold}" stroke="${C.gold}" stroke-width="${k(1)}"/><circle cx="${k(28)}" cy="${k(-38)}" r="${k(5)}" fill="url(#glowsoft)"/><path d="M${k(20)} ${k(-34)} L${k(26)} ${k(-44)}" stroke="#7a4e2a" stroke-width="${k(1.2)}"/>`;
  if (wear.lamp) g += `<circle cx="${k(16)}" cy="${k(-66)}" r="${k(14)}" fill="url(#glow)"/>` + diya(k(10), k(-60), s * 0.75);
  return g + '</g>';
}

// The page contract for scripts/record-page.mjs (when a page is recorded directly).
export function ready() {
  window.__shot = (/** @type {string} */ n) => n;
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__ready = true; }));
}
