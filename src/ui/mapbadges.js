import { LANDS } from '../maplands.js';
import { escapeHtml } from '../escapehtml.js';

const n = (/** @type {number} */ v) => Math.round(v * 10) / 10;

// The world tier badges (M1): one for each land plus the atlas. Hidden by default, shown only in world tier.
// Badge size: at the phone's world tier (about 0.1 px/unit) a 260-unit disc is 52 px across, over the 44 px a finger needs; the name sits under it.
export function badgesHtml() {
  const badges = LANDS.map((land) => {
    if (land.badgePos[0] === 0 && land.badgePos[1] === 0) return ''; // skip virtual lands
    const [x, y] = land.badgePos;
    const r = 260;
    return `<g class="wm-badge" data-land="${escapeHtml(land.key)}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" class="wm-badge-bg"/><text x="${n(x)}" y="${n(y + r + 150)}" text-anchor="middle" class="wm-badge-text">${escapeHtml(land.name)}</text></g>`;
  });
  return `<g class="wm-badges">${badges.join('')}</g>`;
}
