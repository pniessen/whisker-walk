import { LANDS, MAPLANDS } from '../maplands.js';
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { LAND_LINES } from '../maplandwords.js';
import { HOME_LAND } from './mapframe.js';
import { landsOn } from '../landsflag.js';

addPhrases(LAND_LINES);

const n = (/** @type {number} */ v) => Math.round(v * 10) / 10;
const landName = (/** @type {string} */ key) => phrase(`land.name.${key}`);

// The world tier badges (M1): one for each land plus the atlas. Hidden by default, shown only in world tier.
// Badge size: at the phone's world tier (about 0.1 px/unit) a 260-unit disc is 52 px across, over the 44 px a finger needs; the name sits under it.
// The land plates (lands on): at the land and place tiers, each land besides the Home Land shows its name and, while it has no place, a calm line, so opening an empty land is never a blank sea.
export function badgesHtml() {
  const badges = LANDS.map((land) => {
    if (land.badgePos[0] === 0 && land.badgePos[1] === 0) return ''; // skip virtual lands
    const [x, y] = land.badgePos;
    const r = 260;
    return `<g class="wm-badge" data-land="${escapeHtml(land.key)}"><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" class="wm-badge-bg"/><text x="${n(x)}" y="${n(y + r + 150)}" text-anchor="middle" class="wm-badge-text">${escapeHtml(landName(land.key))}</text></g>`;
  });
  return `<g class="wm-badges">${badges.join('')}</g>${landsOn() ? platesHtml() : ''}`;
}

// A plate stops at the edge of the opening view (HOME_LAND), so the Home Land's sky and coast look as they always did.
function plateBox(/** @type {{ x: number, y: number, w: number, h: number }} */ b) {
  const edge = (/** @type {{ x: number, y: number, w: number, h: number }} */ o) => o.x > b.x && o.x < b.x + b.w && o.y < b.y + b.h && o.y + o.h > b.y;
  let { x, y, w, h } = b;
  const H = HOME_LAND;
  if (y < H.y && y + h > H.y && x < H.x + H.w && x + w > H.x) h = H.y - y; // north of it
  else if (x < H.x && x + w > H.x && y < H.y + H.h && y + h > H.y) w = H.x - x; // west of it
  for (const [k, o] of Object.entries(MAPLANDS)) if (k !== 'homeLand' && o.bounds.w > 0 && edge(o.bounds)) w = Math.min(w, o.bounds.x - x); // a neighbour's edge (the Sky inside the Cold North's width)
  return { x, y, w, h };
}

export function platesHtml() {
  const plates = Object.entries(MAPLANDS).filter(([key, land]) => key !== 'homeLand' && key !== 'atlas' && land.bounds.w > 0).map(([key, land]) => {
    const b = plateBox(land.bounds);
    const cx = b.x + b.w / 2, ny = b.y + b.h * 0.4;
    const line = land.ids.length ? '' : phrase('land.empty'); // (a land with a place has its places to read, so no line)
    return `<g class="wm-landplate" data-land-plate="${escapeHtml(key)}" pointer-events="none"><rect x="${n(b.x + 20)}" y="${n(b.y + 20)}" width="${n(b.w - 40)}" height="${n(b.h - 40)}" rx="80" class="wm-landplate-bg"/>`
      + `<text x="${n(cx)}" y="${n(ny)}" text-anchor="middle" class="wm-landplate-name">${escapeHtml(landName(key))}</text>`
      + (line ? `<text x="${n(cx)}" y="${n(ny + 130)}" text-anchor="middle" class="wm-landplate-line">${escapeHtml(line)}</text>` : '') + '</g>';
  });
  return `<g class="wm-landplates">${plates.join('')}</g>`;
}
