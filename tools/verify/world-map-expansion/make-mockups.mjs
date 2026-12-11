// Writes world-map-mockups.html: flat mock-ups (NOT the game's renderer) for
// docs/superpowers/specs/2026-12-10-world-map-expansion-design.md. The home land is read from the real src/worldmap.js
// (LAYOUT, GATEWAYS) so the places the players know stand exactly where they stand today; the new lands are the proposal.
// Page protocol of scripts/record-page.mjs: window.__ready, window.__shot(name), name in
//   overview-b | overview-a | phones | atlas | sheet
// Run:  node tools/verify/world-map-expansion/make-mockups.mjs   (also prints the density counts the spec quotes)
//       node scripts/record-page.mjs --url file://<repo>/tools/verify/world-map-expansion/world-map-mockups.html --out docs/pictures/world-map-expansion --shots overview-b,overview-a,phones,atlas,sheet --size 1600x1000
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYOUT, GATEWAYS, PLACE_R } from '../../../src/worldmap.js';
import { declutter, labelRank } from '../../../src/worldwalk/declutter.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const R = PLACE_R;
const FRAME = { x: -900, y: -640, w: 3600, h: 2340 };

const NAMES = { pines: 'The Pines', moor: 'The Moor', snowville: 'Snowville', treehouse: 'Treehouse', greenhouse: 'Greenhouse', jungle: 'Jungle Lodge', roofs: 'Rooftops', gorge: 'The Gorge', fair: 'Fairground', farm: 'The Farm', river: 'The River', woods: 'The Woods', town: 'Town', park: 'City Park', lighthouse: 'Lighthouse', crystal: 'Crystal Cave', house: 'Old House', docks: 'The Docks', market: 'Market', seaside: 'Seaside', reef: 'The Reef', moon: 'The Moon' };
const { family, ...HOME } = LAYOUT;

// ---- the proposal: invented places go on a land by kind (name, x, y); spares are reserved slots, not places ----
const LANDS = {
  home: { name: 'Home Land', fill: '#d6e8bd', badge: '#6f9a4a' },
  wilds: { name: 'The Wilds', fill: '#bfd9a2', badge: '#4f7f3a' },
  cold: { name: 'The Cold North', fill: '#e8f1f8', badge: '#5f8fb0' },
  sky: { name: 'The Sky', fill: '#eef3ff', badge: '#7d86c9' },
  sun: { name: 'The Sunlands', fill: '#f1dca6', badge: '#c0803a' },
  isles: { name: 'The East Sea', fill: '#cfe8f0', badge: '#3f8fb0' },
};
const NEW = [
  ['wilds', 'hollow', 'Hollow', -70, 320], ['wilds', 'fen', 'Lake and Fen', -100, 650], ['wilds', 'bonebrook', 'Bonebrook', -400, 430], ['wilds', 'hillpath', 'Hill Path', -640, 250],
  ['cold', 'aurora', 'Aurora Ice Bay', 650, -400],
  ['sky', 'skyreach', 'Skyreach', 1620, -390],
  ['sun', 'savanna', 'Sunset Savanna', 150, 1440], ['sun', 'oasis', 'Dune Oasis', 560, 1500], ['sun', 'canyon', 'Rock Canyon', 1010, 1430], ['sun', 'redrock', 'Red-rock Desert', 1440, 1480],
];
const SPARE = [['wilds', -380, 740], ['wilds', -690, 560], ['cold', 330, -330], ['cold', 960, -330], ['sun', 790, 1610], ['sun', 1730, 1500], ['isles', 2150, 430], ['isles', 2420, 930]];
const REGION_OF = { moon: 'sky', reef: 'isles' };
const places = [
  ...Object.entries(HOME).map(([id, [x, y]]) => ({ id, name: NAMES[id], x, y, land: REGION_OF[id] ?? 'home' })),
  ...NEW.map(([land, id, name, x, y]) => ({ id, name, x, y, land, fresh: true })),
];
const at = Object.fromEntries(places.map((p) => [p.id, p]));
const ROADS = [
  ['river', 'hollow'], ['hollow', 'fen'], ['hollow', 'bonebrook'], ['bonebrook', 'hillpath'], // by land, west
  ['snowville', 'aurora'], // over the pass, north
  ['savanna', 'oasis'], ['oasis', 'canyon'], ['canyon', 'redrock'], // on the far shore
];
const FERRY = [[860, 780, 860, 1260]]; // Docks to the Sunlands' north shore
const ATLAS = [['Venice', 12.3, 45.4], ['Paris', 2.3, 48.9], ['London', -0.1, 51.5], ['Tulip Polder', 4.9, 52.4], ['Fjord Harbour', 6.1, 61], ['Great Wall', 116, 40.4], ['Pyramids', 31.1, 29.9], ['Andean Terraces', -72.5, -13.2], ['Easter Island', -109.4, -27.1], ['Yosemite', -119.5, 37.8]];

// ---- counts the spec quotes ----
const onMap = places.length;
const byLand = Object.fromEntries(Object.keys(LANDS).map((k) => [k, places.filter((p) => p.land === k).length]));
const PHONE_FLOOR = { w: 390 / (44 / 92), h: 844 / (44 / 92) }; // the zoom-out floor keeps the 92-unit island star at 44 px: 0.478 px per unit
const maxIn = (list, win) => { let best = 0; for (const a of list) for (const b of list) { const x0 = a.x - R, y0 = b.y - R; best = Math.max(best, list.filter((p) => p.x - R >= x0 && p.x + R <= x0 + win.w && p.y - R >= y0 && p.y + R <= y0 + win.h).length); } return best; };
const GRID = []; // alternative A: one continent, 8 columns of 270 x 190 cells, every place on the grid
[...places, ...ATLAS.map(([name], i) => ({ id: `atlas${i}`, name, land: 'atlas', fresh: true }))].forEach((p, i) => GRID.push({ ...p, x: 160 + (i % 8) * 270, y: 150 + Math.floor(i / 8) * 190 }));
const counts = { onMap, byLand, atlas: ATLAS.length, phoneFloor: PHONE_FLOOR, worldScale: 390 / FRAME.w, maxPhoneNow: maxIn(Object.entries(HOME).map(([id, [x, y]]) => ({ id, x, y })), PHONE_FLOOR), maxPhoneB: maxIn(places, PHONE_FLOOR), maxPhoneA: maxIn(GRID, PHONE_FLOOR) };
console.log(JSON.stringify(counts));
// most places a screen can show at once, by zoom (px per map unit): a phone held upright (390 x 844), a laptop (1440 x 800), a TV (1920 x 1080)
const SCREENS = { phone: [390, 844], laptop: [1440, 800], tv: [1920, 1080] };
const table = Object.fromEntries(Object.entries(SCREENS).map(([n, [w, h]]) => [n, Object.fromEntries([0.478, 0.4, 0.3, 0.2].map((k) => [k, { now: maxIn(Object.entries(HOME).map(([id, [x, y]]) => ({ id, x, y })), { w: w / k, h: h / k }), b: maxIn(places, { w: w / k, h: h / k }) }]))]));
console.log(JSON.stringify(table));

// ---- drawing ----
const blob = (pts) => { // a smooth closed path through the points (Catmull-Rom as cubics)
  const n = pts.length, P = (i) => pts[(i + n) % n];
  let d = `M${P(0)[0]} ${P(0)[1]}`;
  for (let i = 0; i < n; i++) { const a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2); d += ` C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c[0]} ${c[1]}`; }
  return `${d}Z`;
};
const SHAPES = {
  home: [[150, -30], [700, -70], [1300, -45], [1850, -60], [1860, 300], [1720, 440], [1600, 445], [1575, 680], [1555, 850], [1450, 925], [900, 950], [400, 930], [150, 880], [105, 500]],
  wilds: [[-790, 120], [-450, 50], [-150, 90], [110, 220], [105, 520], [110, 800], [-200, 920], [-600, 880], [-810, 640]],
  cold: [[130, -350], [500, -570], [900, -610], [1190, -460], [1120, -230], [980, -170], [940, -60], [820, -60], [790, -170], [330, -200]],
  sun: [[-110, 1400], [300, 1260], [800, 1250], [1400, 1250], [1800, 1350], [1860, 1600], [1000, 1690], [200, 1660], [-130, 1590]],
  sky: [[1160, -300], [1260, -520], [1500, -600], [1760, -560], [1850, -380], [1780, -200], [1500, -60], [1250, -50]],
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FS = 40; // a name's size in map units (36 on the real map)
const textW = (s, fs = FS) => s.length * fs * 0.56;
const lines = (name) => { const i = name.lastIndexOf(' '); return i > 0 && name.length > 9 ? [name.slice(0, i), name.slice(i + 1)] : [name]; };
const pill = (p) => { const L = lines(p.name); return { w: Math.max(...L.map((l) => textW(l))) + 22, h: L.length * FS * 1.12 + 12, L }; };

/** One land, the sea around it, the roads and ferry, spares, and the places. tier: 'land' (pins + the names that fit), 'world' (region badges), 'place' (every name) */
function world(tier, frame, { grid = false, selected = 'town', phone = false } = {}) {
  const list = grid ? GRID : places;
  const open = new Set(['town', 'park', 'farm', 'fair', 'docks', 'seaside', 'woods', 'river', 'roofs', 'house', 'market', 'pines', 'moor']);
  const state = (p) => ({ id: p.id, selected: p.id === selected, next: p.id === 'market', open: open.has(p.id) });
  const cap = 99;
  const box = (p) => ({ id: p.id, x: p.x, y: p.y, w: pill(p).w, h: pill(p).h, rank: labelRank(state(p)) });
  const inView = list.filter((p) => p.x > frame.x - 100 && p.x < frame.x + frame.w + 100 && p.y > frame.y - 100 && p.y < frame.y + frame.h + 100);
  const quiet = declutter(inView.map(box), 6);
  const ranked = [...inView].sort((a, b) => labelRank(state(b)) - labelRank(state(a))).filter((p) => !quiet.has(p.id)).slice(0, cap).map((p) => p.id);
  const named = new Set(tier === 'place' ? inView.filter((p) => !quiet.has(p.id)).map((p) => p.id) : ranked);
  let s = `<rect x="${frame.x - 2000}" y="${frame.y - 2000}" width="${frame.w + 4000}" height="${frame.h + 4000}" fill="#cfe8f0"/>`;
  // quiet sea: long wave strokes, a ship, a whale: the eye's rest
  for (let i = 0; i < 46; i++) { const x = -800 + ((i * 397) % 3500), y = -560 + ((i * 631) % 2250); if (SHAPES.home && Math.abs(x - 1000) < 1000 && y > -50 && y < 950) continue; s += `<path d="M${x} ${y} q30 -16 60 0 t60 0" stroke="#fff" stroke-opacity=".7" stroke-width="5" fill="none"/>`; }
  if (!grid) {
    for (const [k, pts] of Object.entries(SHAPES)) s += `<path d="${blob(pts)}" fill="${LANDS[k].fill}" stroke="${k === 'sky' ? '#b8c3ee' : '#8aa57a'}" stroke-width="${k === 'sky' ? 8 : 6}" ${k === 'sky' ? 'stroke-dasharray="26 14" fill-opacity=".85"' : ''}/>`;
    s += `<g fill="#9aa8b4" opacity=".75">${[-790, -740, -770, -700].map((x, i) => `<path d="M${x} ${380 + i * 130} l45 -90 l45 90z"/>`).join('')}</g>`; // the Wilds' west edge: mountains
    s += `<g fill="#fff" opacity=".9">${[[1250, -250], [1400, -150], [1560, -520], [1700, -250], [1330, -480]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="70" ry="30"/>`).join('')}</g>`;
    s += `<text x="1190" y="-625" font-size="34" fill="#7d86c9">sky: reached by the beam and the balloon</text>`;
  } else s += `<path d="${blob([[40, 40], [2200, 20], [2250, 1200], [20, 1230]])}" fill="#d6e8bd" stroke="#8aa57a" stroke-width="6"/>`;
  // roads
  const road = (a, b, c = '#caa86a') => `<path d="M${a.x} ${a.y} L${b.x} ${b.y}" stroke="${c}" stroke-width="14" stroke-linecap="round" fill="none"/>`;
  if (!grid) {
    for (const g of GATEWAYS) { const r = g.road; s += `<path d="M${r[0]} C${r[1]} ${r[2]} ${r[3]}" stroke="#caa86a" stroke-width="12" fill="none" stroke-linecap="round"/>`; }
    for (const [a, b] of ROADS) s += road(at[a], at[b]);
    for (const [x0, y0, x1, y1] of FERRY) s += `<path d="M${x0} ${y0 + R} L${x1} ${y1}" stroke="#2f7fa6" stroke-width="10" stroke-dasharray="4 22" stroke-linecap="round" fill="none"/><circle cx="${x1}" cy="${y1}" r="26" fill="#fff" stroke="#2f7fa6" stroke-width="6"/><text x="${x1 + 40}" y="${y1 + 12}" font-size="34" fill="#2f7fa6">ferry</text>`;
    for (const [land, x, y] of SPARE) s += `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#7a8a7a" stroke-width="5" stroke-dasharray="10 12"/>`;
    s += `<g><circle cx="1130" cy="205" r="30" fill="#fff" stroke="#c0503a" stroke-width="6"/><text x="1130" y="214" font-size="34" text-anchor="middle">B</text><path d="M1160 190 C1300 -40 1700 -60 2400 -280" stroke="#c0503a" stroke-width="7" stroke-dasharray="3 20" stroke-linecap="round" fill="none"/></g>`;
    s += `<g transform="translate(2400 -300)"><ellipse cx="0" cy="-30" rx="60" ry="70" fill="#e8604a"/><path d="M-60 -30 h120" stroke="#fff" stroke-width="10"/><rect x="-24" y="52" width="48" height="30" fill="#8a5a3a"/><text x="0" y="130" font-size="44" text-anchor="middle" font-weight="bold" fill="#c0503a">World Tour atlas</text><text x="0" y="178" font-size="38" text-anchor="middle" fill="#555">${ATLAS.length} real places, by balloon</text></g>`;
  }
  // places
  if (tier === 'world') {
    const centres = { home: [960, 470], wilds: [-340, 450], cold: [650, -380], sky: [1450, -330], sun: [800, 1470], isles: [2250, 650] };
    for (const [k, [x, y]] of Object.entries(centres)) {
      const n = byLand[k] ?? 0;
      s += `<g><circle cx="${x}" cy="${y}" r="205" fill="${LANDS[k].badge}" stroke="#fff" stroke-width="12"/><text x="${x}" y="${y - 10}" font-size="100" text-anchor="middle" fill="#fff" font-weight="bold">${n}</text><text x="${x}" y="${y + 70}" font-size="60" text-anchor="middle" fill="#fff">places</text></g><text x="${x}" y="${y + 290}" font-size="92" text-anchor="middle" fill="#2a3b3f" font-weight="bold" stroke="#fff" stroke-width="14" paint-order="stroke">${LANDS[k].name}</text>`;
    }
    return s;
  }
  for (const p of list) {
    const col = p.fresh ? '#e8a05a' : p.land === 'isles' || p.id === 'reef' ? '#7fc3cc' : '#fff';
    s += `<circle cx="${p.x}" cy="${p.y}" r="${R}" fill="${col}" fill-opacity="${p.fresh ? 0.95 : 0.85}" stroke="${p.fresh ? '#a8641e' : '#6b7d63'}" stroke-width="6"/>`;
    if (named.has(p.id)) { const k = pill(p); s += `<g><rect x="${p.x - k.w / 2}" y="${p.y - k.h / 2}" width="${k.w}" height="${k.h}" rx="14" fill="#fff" fill-opacity=".93"/>${k.L.map((l, i) => `<text x="${p.x}" y="${p.y - k.h / 2 + 6 + FS * 0.95 + i * FS * 1.12}" font-size="${FS}" text-anchor="middle" fill="#2a3b3f">${esc(l)}</text>`).join('')}</g>`; }
    if (p.id === selected) s += `<circle cx="${p.x}" cy="${p.y}" r="${R + 14}" fill="none" stroke="#f2c230" stroke-width="10"/>`;
  }
  return s;
}
const svg = (id, w, h, vb, body, extra = '') => `<svg id="${id}" viewBox="${vb}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,sans-serif">${body}${extra}</svg>`;
const cap = (x, y, t, size = 30, fill = '#2a3b3f') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="bold">${esc(t)}</text>`;

const full = `${FRAME.x} ${FRAME.y} ${FRAME.w} ${FRAME.h}`;
const overviewB = svg('overview-b', 1600, 1000, '-900 -740 3600 2440', `<g>${world('land', { ...FRAME, y: -740, h: 2440 })}</g>`,
  `<g font-family="system-ui,sans-serif"><rect x="-880" y="-720" width="1900" height="150" rx="14" fill="#fff" fill-opacity=".92"/><text x="-850" y="-660" font-size="56" font-weight="bold" fill="#2a3b3f">Recommended (B): one world, six lands, one atlas</text><text x="-850" y="-600" font-size="38" fill="#2a3b3f">${onMap} places on the map (orange = new, dashed = room to grow); the ${ATLAS.length} real-place stops are in the atlas. Home Land stays exactly where it is.</text></g>
   <g><rect x="1700" y="1220" width="980" height="260" rx="14" fill="#fff" fill-opacity=".92"/><text x="1730" y="1275" font-size="38" fill="#2a3b3f">white = places players know today</text><text x="1730" y="1330" font-size="38" fill="#a8641e">orange = new worlds, each in its own slot</text><text x="1730" y="1385" font-size="38" fill="#2f7fa6">dotted blue = ferry   brown = road   red dots = balloon</text><text x="1730" y="1440" font-size="38" fill="#2a3b3f">the empty sea and the mountains are rest for the eye</text></g>`);
const A = { x: 0, y: -100, w: 2300, h: 1450 };
const overviewA = svg('overview-a', 1600, 1000, `${A.x} ${A.y} ${A.w} ${A.h}`, world('land', A, { grid: true }),
  `<rect x="30" y="-90" width="1500" height="130" rx="14" fill="#fff" fill-opacity=".92"/><text x="55" y="-35" font-size="52" font-weight="bold" fill="#2a3b3f">Alternative (A): one big continent, ${onMap + ATLAS.length} places on a grid</text><text x="55" y="15" font-size="36" fill="#2a3b3f">no water, no rest for the eye; at a phone's floor zoom ${counts.maxPhoneA} places are on screen at once</text>
   <rect x="${A.w - 900}" y="${A.y + 20}" width="${PHONE_FLOOR.w}" height="${Math.min(PHONE_FLOOR.h, 1300)}" fill="none" stroke="#c0392b" stroke-width="8"/><text x="${A.w - 900}" y="${A.y + 1340}" font-size="34" fill="#c0392b">a phone's window at the floor zoom</text>`);

// the phones: world tier, land tier, place tier
function phone(x, title, line, vb, tier, opt = {}) {
  const [vx, vy, vw, vh] = vb, s = 410 / vw, H = 880;
  return `<g transform="translate(${x} 40)"><rect x="-14" y="-14" width="438" height="${H + 28}" rx="44" fill="#222"/><svg x="0" y="0" width="410" height="${H}" viewBox="${vx} ${vy} ${vw} ${H / s}" overflow="hidden" preserveAspectRatio="xMidYMin slice">${world(tier, { x: vx, y: vy, w: vw, h: H / s }, { phone: true, ...opt })}</svg>
  ${tier === 'world' ? `<g font-size="26" fill="#2a3b3f"><rect x="0" y="330" width="410" height="${H - 330}" fill="#fff"/>${['Home Land  ·  20', 'The Wilds  ·  4', 'The Cold North  ·  1', 'The Sky  ·  2', 'The Sunlands  ·  4', 'The East Sea  ·  1', 'World Tour atlas  ·  10'].map((t, i) => `<rect x="14" y="${350 + i * 70}" width="382" height="58" rx="14" fill="${i === 6 ? '#fbe3dc' : '#eef3ec'}" stroke="#9db28f"/><text x="30" y="${388 + i * 70}">${t}</text>`).join('')}</g>` : ''}
  </g><text x="${x}" y="1000" font-size="26" font-weight="bold" fill="#2a3b3f">${title}</text><text x="${x}" y="1030" font-size="21" fill="#445">${line}</text>`;
}
const phones = svg('phones', 1600, 1070, '0 0 1600 1070',
  `<rect width="1600" height="1070" fill="#eef1ee"/>${phone(50, '1. World tier (zoomed out)', 'region badges and a list: every target 44 px or more', [FRAME.x, FRAME.y, FRAME.w, FRAME.h], 'world')}${phone(560, '2. Land tier (the old floor zoom)', 'up to 13 places, every name still fits', [450, -400, 816, 1766], 'land')}${phone(1070, '3. Place tier (zoomed in)', 'every name, big and calm', [640, 50, 440, 950], 'place')}`);

// the atlas
const EU = ['Venice', 'Paris', 'London', 'Tulip Polder', 'Fjord Harbour'];
const AW = 1500, AH = 780, ax = (lon) => 50 + ((lon + 180) / 360) * AW, ay = (lat) => 40 + ((78 - lat) / 140) * AH;
const cont = (pts) => `<path d="${blob(pts.map(([lo, la]) => [ax(lo), ay(la)]))}" fill="#e3d6a8" stroke="#a89560" stroke-width="4"/>`;
const atlas = svg('atlas', 1600, 1000, '0 0 1600 1000', `<rect width="1600" height="1000" fill="#f2e8c8"/><rect x="30" y="20" width="1540" height="860" rx="26" fill="#bfe0e8" stroke="#8a7a50" stroke-width="8"/>
  ${cont([[-165, 62], [-120, 72], [-70, 62], [-55, 50], [-80, 28], [-97, 18], [-118, 32], [-135, 52]])}${cont([[-80, 8], [-50, 0], [-38, -10], [-55, -35], [-72, -52], [-75, -20]])}${cont([[-10, 36], [-8, 54], [20, 70], [60, 72], [120, 70], [165, 62], [140, 40], [120, 22], [100, 8], [75, 12], [55, 28], [30, 36]])}${cont([[-16, 22], [10, 36], [34, 32], [50, 10], [38, -20], [20, -34], [10, -10], [-8, 6]])}${cont([[114, -14], [150, -12], [152, -36], [132, -35], [115, -32]])}
  ${ATLAS.filter(([n]) => !EU.includes(n)).map(([n, lo, la]) => `<g><circle cx="${ax(lo)}" cy="${ay(la)}" r="26" fill="#e8a05a" stroke="#a8641e" stroke-width="5"/><text x="${ax(lo) + 36}" y="${ay(la) + 12}" font-size="34" fill="#2a3b3f" stroke="#fff" stroke-width="8" paint-order="stroke">${n}</text></g>`).join('')}
  <g><circle cx="${ax(8)}" cy="${ay(50)}" r="34" fill="#e8a05a" stroke="#a8641e" stroke-width="5"/><text x="${ax(8)}" y="${ay(50) + 13}" font-size="36" text-anchor="middle" font-weight="bold" fill="#fff">5</text><path d="M${ax(8) + 30} ${ay(50) + 16} L1010 560" stroke="#a8641e" stroke-width="4"/></g>
  <rect x="1010" y="380" width="530" height="490" rx="20" fill="#f6efd6" stroke="#a8641e" stroke-width="6"/><text x="1030" y="416" font-size="30" font-weight="bold" fill="#a8641e">Europe, zoomed</text>
  ${ATLAS.filter(([n]) => EU.includes(n)).map(([n, lo, la]) => `<g><circle cx="${1280 + (lo - 8) * 22}" cy="${690 - (la - 50) * 22}" r="24" fill="#e8a05a" stroke="#a8641e" stroke-width="5"/><text x="${1280 + (lo - 8) * 22 + 32}" y="${690 - (la - 50) * 22 + 11}" font-size="30" fill="#2a3b3f">${n}</text></g>`).join('')}
  <path d="M120 830 C300 600 ${ax(-80)} 420 ${ax(-72.5)} ${ay(-13)}" stroke="#c0503a" stroke-width="6" stroke-dasharray="3 18" stroke-linecap="round" fill="none"/>
  <g transform="translate(120 830)"><circle r="44" fill="#fff" stroke="#c0503a" stroke-width="8"/><ellipse cy="-8" rx="16" ry="20" fill="#e8604a"/></g><text x="60" y="930" font-size="34" fill="#2a3b3f">balloon pad (the Fairground)</text>
  <text x="780" y="64" font-size="46" font-weight="bold" fill="#2a3b3f" text-anchor="middle">The World Tour atlas: ${ATLAS.length} real places, one page</text><text x="780" y="960" font-size="30" fill="#556" text-anchor="middle">flat sketch, not to scale: a stop lights up when the balloon has been there; the rest are soft shapes</text>`);

const sheet = '';
const css = `html,body{margin:0;background:#fff;font:14px system-ui,sans-serif}body>svg{display:none}body>svg.on{display:block}body.sheet{display:grid;grid-template-columns:1fr 1fr;width:1600px;height:1000px}body.sheet>svg{display:block;width:800px;height:500px}`;
const html = `<!doctype html><meta charset="utf-8"><title>World map expansion: flat mock-ups (not the game's renderer)</title><style>${css}</style>
<!-- generated by make-mockups.mjs; window.__ready, window.__shot(name) with name in overview-b | overview-a | phones | atlas | sheet -->
${overviewB}${overviewA}${phones}${atlas}
<script>window.__ready = true; window.__shot = (n) => { document.body.classList.toggle('sheet', n === 'sheet'); document.querySelectorAll('svg').forEach((s) => s.classList.toggle('on', s.id === n)); return n; }; window.__shot('overview-b');</script>`;
writeFileSync(join(HERE, 'world-map-mockups.html'), html + sheet);
