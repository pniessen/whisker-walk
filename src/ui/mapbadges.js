import { LANDS } from '../maplands.js';
import { escapeHtml } from '../escapehtml.js';

const n = (/** @type {number} */ v) => Math.round(v * 10) / 10;

// The world tier badges (M1): one for each land plus the atlas. Hidden by default, shown only in world tier.
// Badge size: at world tier (0.108 px/unit), a 150 px badge on screen ≈ 1400 board units diameter.
export function badgesHtml() {
  const badges = LANDS.map((land) => {
    if (land.badgePos[0] === 0 && land.badgePos[1] === 0) return ''; // skip virtual lands
    const [x, y] = land.badgePos;
    const r = 700; // 150 px on screen at world tier
    return `<g class="wm-badge" data-land="${escapeHtml(land.key)}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" class="wm-badge-bg"/><text x="${n(x)}" y="${n(y + 50)}" text-anchor="middle" class="wm-badge-text">${escapeHtml(land.name)}</text></g>`;
  });
  return `<g class="wm-badges">${badges.join('')}</g>`;
}
