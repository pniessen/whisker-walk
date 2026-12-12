// Makes the flat mock-up pages for docs/superpowers/specs/2026-12-10-star-observatory-design.md and photographs them.
//   node tools/verify/star-observatory/make.mjs [--no-shot]
// The star positions are the Moon's own (src/world/moonstars.js CONSTELLATIONS, starSky), read here, not copied. Pages and PNGs go to
// tools/verify/star-observatory/ (the PNGs are gitignored); the PNGs the spec shows are copied to docs/superpowers/specs/img/.
// Flat paint only: composition, sizes and mood, NOT the game's renderer. Headless shell or $WW_CHROME only.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP_CHROME, pickChrome } from '../../../scripts/chromepath.mjs';
import { CONSTELLATIONS, STAR_COUNT, starSky, skyDir } from '../../../src/world/moonstars.js';

const DEG = Math.PI / 180;
const DIR = resolve('tools/verify/star-observatory');
const IMG = resolve('docs/superpowers/specs/img');
const LAT = 45; // the pole star's height: a design number

// The turn of the sky: the Moon's stars (bearing/elevation at "hour 0") turned about the pole by h degrees (Rodrigues' formula).
export function turned(b, e, h, lat = LAT) {
  const v = skyDir(b, e), a = skyDir(0, lat), t = h * DEG, c = Math.cos(t), s = Math.sin(t);
  const dot = a.x * v.x + a.y * v.y + a.z * v.z;
  const cr = { x: a.y * v.z - a.z * v.y, y: a.z * v.x - a.x * v.z, z: a.x * v.y - a.y * v.x };
  const r = { x: v.x * c + cr.x * s + a.x * dot * (1 - c), y: v.y * c + cr.y * s + a.y * dot * (1 - c), z: v.z * c + cr.z * s + a.z * dot * (1 - c) };
  return { b: ((Math.atan2(r.x, -r.z) / DEG) + 360) % 360, e: Math.asin(Math.max(-1, Math.min(1, r.y))) / DEG };
}
const stars = CONSTELLATIONS.flatMap((c) => c.pts.map((_, i) => ({ pic: c.id, i, ...starSky(c, i) })));
if (stars.length !== STAR_COUNT) throw new Error('star count');

const page = (title, body) => `<!doctype html><meta charset="utf-8"><title>${title}</title>
<style>html,body{margin:0;background:#1b2147}svg{display:block}text{font-family:system-ui,sans-serif;fill:#e9ecff}.d{fill:#aab4e8}.k{fill:#2a2a3c}</style>
<!-- Flat mock-up for docs/superpowers/specs/2026-12-10-star-observatory-design.md. Plain shapes only; the PNG is a picture of this page. -->
<svg width="960" height="540" viewBox="0 0 960 540" xmlns="http://www.w3.org/2000/svg">
<defs><radialGradient id="glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232a6b"/><stop offset=".7" stop-color="#4a4f94"/><stop offset="1" stop-color="#8a78a8"/></linearGradient></defs>
${body}</svg><script>window.__ready=true;window.__shot=function(n){return n};</script>`;
const star = (x, y, r = 2.4, f = '#fff7d8') => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${f}"/>`;
const cat = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="14" rx="30" ry="20" fill="#e89a3c"/><circle cx="-24" cy="-4" r="17" fill="#e89a3c"/><path d="M-36 -18 l-3 -17 l-11 13z M-19 -20 l-11 -14 l-4 18z" fill="#e89a3c"/><circle cx="-30" cy="-6" r="2.4" fill="#2a2a3c"/><path d="M30 12 q26 -4 30 -30" stroke="#e89a3c" stroke-width="9" fill="none" stroke-linecap="round"/></g>`;
const lamp = (x, y, on = true, r = 14) => `${on ? `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="url(#glow)"/>` : ''}<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="${on ? '#fff3c4' : '#6d7099'}" stroke="#2a2a3c" stroke-width="1.5"/>`;

// ---- 1. the plan: a hill, a spiral of 24 stepping lamps, the dome ------------------------------------------------------------
function plan() {
  const cx = 480, cy = 292, m = 5.2; // 5.2 px a metre across, 0.78 of that down the page (a tilted view)
  const X = (x) => cx + x * m, Z = (z) => cy + z * m * 0.78;
  const pts = [];
  for (let k = 0; k < 24; k++) { // from the south gate round the hill to the dome door: radius 31 m down to 9 m, 1.5 turns
    const t = k / 23, ang = Math.PI / 2 - t * 2 * Math.PI * 1.5, r = 31 - t * 22;
    pts.push([r * Math.cos(ang), r * Math.sin(ang)]);
  }
  const path = pts.map(([x, z], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Z(z).toFixed(1)}`).join(' ');
  const lamps = pts.map(([x, z], k) => lamp(X(x).toFixed(1), Z(z).toFixed(1), k < 9, 9) + `<text x="${X(x).toFixed(0)}" y="${(Z(z) + 22).toFixed(0)}" font-size="9" text-anchor="middle" class="d">${k + 1}</text>`).join('');
  const rings = [1, .8, .6, .42, .26].map((k, i) => `<ellipse cx="${cx}" cy="${cy}" rx="${(36 * m * k).toFixed(0)}" ry="${(36 * m * k * 0.78).toFixed(0)}" fill="${['#33407a', '#3c4a88', '#475796', '#5463a3', '#6572b0'][i]}" stroke="#7d8bc8" stroke-width="1" stroke-dasharray="${i ? '4 5' : '0'}"/>`).join('');
  const body = `<rect width="960" height="540" fill="#262c6e"/>
<text x="480" y="26" text-anchor="middle" font-size="19" font-weight="bold">The Star Observatory from above: 72 x 72 m, one hill, one spiral of 24 lamp stones</text>
<text x="480" y="46" text-anchor="middle" font-size="12" class="d">Contours drawn as rings. The path is 1.5 turns, about 135 m: roughly 50 seconds to the door at the cat's pace.</text>
${rings}
<path d="${path}" fill="none" stroke="#ffe9a8" stroke-opacity=".35" stroke-width="12" stroke-linecap="round"/>${lamps}
<circle cx="${X(0)}" cy="${Z(-6)}" r="${(9 * m).toFixed(0)}" fill="#e8e1d2" stroke="#8a7c62" stroke-width="3"/><circle cx="${X(0)}" cy="${Z(-6)}" r="${(5.5 * m).toFixed(0)}" fill="#cfc6b4" stroke="#8a7c62" stroke-width="3"/>
<rect x="${X(-1.2)}" y="${Z(-14)}" width="${(2.4 * m).toFixed(0)}" height="${(8 * m * 0.78).toFixed(0)}" fill="#1b2147" opacity=".75"/><text x="${X(0)}" y="${Z(-6) + 6}" text-anchor="middle" font-size="13" class="k" font-weight="bold">dome</text>
<circle cx="${X(0)}" cy="${Z(-6)}" r="${(11 * m).toFixed(0)}" fill="none" stroke="#35d3e6" stroke-width="2" stroke-dasharray="3 5"/><text x="${X(-36)}" y="${Z(-20)}" font-size="11" style="fill:#35d3e6">ring walk (3 m wide)</text>
<rect x="${X(-30)}" y="${Z(-12)}" width="${(9 * m).toFixed(0)}" height="${(7 * m * 0.78).toFixed(0)}" rx="6" fill="#c9a06a" stroke="#7a5a2a" stroke-width="3"/><text x="${X(-25.5)}" y="${Z(-8.2)}" text-anchor="middle" font-size="11" class="k">Quill's hut</text>
<circle cx="${X(27)}" cy="${Z(-4)}" r="${(4 * m).toFixed(0)}" fill="#3b2f66" stroke="#c9b27a" stroke-width="3"/><text x="${X(27)}" y="${Z(-3)}" text-anchor="middle" font-size="11">chart table</text>
<ellipse cx="${X(-23)}" cy="${Z(16)}" rx="${(7 * m).toFixed(0)}" ry="${(5 * m * 0.78).toFixed(0)}" fill="#5a78c8" stroke="#a9c0ff" stroke-width="2"/><text x="${X(-23)}" y="${Z(16.6)}" text-anchor="middle" font-size="11">mirror pond</text>
<rect x="${X(-3.5)}" y="${Z(33)}" width="${(7 * m).toFixed(0)}" height="10" fill="#8a7c62"/><text x="${X(0) + 70}" y="${Z(33) + 22}" text-anchor="middle" font-size="12">gate and start (south)</text>
<g transform="translate(${X(0) - 14},${Z(31)})">${cat(0, 0, 0.5)}</g>
<g transform="translate(900,90)"><path d="M0 18 L0 -16 M0 -16 l-6 10 M0 -16 l6 10" stroke="#e9ecff" stroke-width="3" fill="none"/><text x="0" y="-24" text-anchor="middle" font-size="13">N</text></g>
<path d="M40 500 h52" stroke="#e9ecff" stroke-width="3"/><text x="40" y="520" font-size="11">10 m</text>
<g font-size="12"><circle cx="700" cy="478" r="6" fill="#fff3c4"/><text x="714" y="482">lit lamp stone (the first nine, part way up)</text><circle cx="700" cy="500" r="5" fill="#6d7099"/><text x="714" y="504">unlit: lights when she steps on it, stays lit</text></g>`;
  return page('Star Observatory: plan', body);
}

// ---- 2. the hilltop at night, with the Moon's real star positions -------------------------------------------------------------
function view() {
  const px = (b) => 480 + ((((b - 0) + 540) % 360) - 180) * 5.3, py = (e) => 410 - e * 5.2; // facing south at the left? bearing 0 is the middle: 180 degrees across
  const place = (b) => { const d = ((b + 180) % 360) - 180; return 480 + d * 5.3; };
  const lines = CONSTELLATIONS.map((c) => { const p = c.pts.map((_, i) => starSky(c, i)); return `<path d="${p.map((q, i) => `${i ? 'L' : 'M'}${place(q.b).toFixed(1)} ${py(q.e).toFixed(1)}`).join(' ')}" fill="none" stroke="#9fb4ff" stroke-opacity=".35" stroke-width="1.5"/>`; }).join('');
  const faint = stars.map((s) => star(place(s.b), py(s.e), 2.3)).join('');
  let dots = '';
  for (let i = 0; i < 160; i++) dots += star((i * 197) % 960, ((i * 83) % 330) + 60, i % 9 ? 1 : 1.6, '#cfd6ff');
  const stepLamps = [[300, 505], [340, 488], [390, 474], [430, 462], [470, 452]].map(([x, y], k) => lamp(x, y, k < 4, 12)).join('');
  const t0 = starSky(CONSTELLATIONS[0], 0), tx = place(t0.b), ty = py(t0.e);
  void px;
  const body = `<rect width="960" height="540" fill="url(#sky)"/>${dots}${lines}${faint}
<text x="480" y="26" text-anchor="middle" font-size="19" font-weight="bold">Night on the hill: the slit is open, the lamp stones lead up, the stars are the Moon's own</text>
<text x="480" y="46" text-anchor="middle" font-size="12" class="d">Faint lines are the five Moon star pictures from moonstars.js (drawn faint: here she is not asked to trace them). A bright night: indigo and rose, never black.</text>
<path d="M0 540 L0 440 Q200 400 480 392 Q760 400 960 440 L960 540 Z" fill="#3a4a86"/><path d="M0 540 L0 480 Q300 440 480 436 Q700 440 960 480 L960 540 Z" fill="#46579a"/>
<g transform="translate(480,395)"><rect x="-70" y="-70" width="140" height="70" fill="#e8e1d2" stroke="#8a7c62" stroke-width="3"/><path d="M-70 -70 A70 66 0 0 1 70 -70 Z" fill="#efe9db" stroke="#8a7c62" stroke-width="3"/>
<path d="M-12 -136 L12 -136 L16 -70 L-16 -70 Z" fill="#1b2147"/><path d="M-4 -104 L90 -176" stroke="#b9a478" stroke-width="12" stroke-linecap="round"/><ellipse cx="92" cy="-178" rx="9" ry="12" transform="rotate(-38 92 -178)" fill="#d8c68e" stroke="#8a7c62" stroke-width="3"/>
<rect x="-14" y="-40" width="28" height="40" rx="4" fill="#5a3a1a"/><circle cx="0" cy="-90" r="30" fill="url(#glow)" opacity=".5"/></g>
<text x="480" y="343" text-anchor="middle" font-size="10" class="k">brass ring turns the dome</text>
${stepLamps}<g transform="translate(240,512)">${cat(0, 0, 0.9)}</g>
<circle cx="${tx}" cy="${ty}" r="16" fill="none" stroke="#ffd466" stroke-width="2.5"/><text x="${tx + 22}" y="${ty - 10}" font-size="13" style="fill:#ffd466">tonight's first star (the Mouse's first)</text>
<rect x="130" y="418" width="64" height="44" rx="6" fill="#c9a06a" stroke="#7a5a2a" stroke-width="3"/><rect x="148" y="430" width="14" height="14" fill="#fff3c4"/><circle cx="155" cy="437" r="26" fill="url(#glow)" opacity=".7"/>`;
  return page('Star Observatory: night view', body);
}

// ---- 3. the sky turns: all-sky discs, with the real stars ---------------------------------------------------------------------
function turns() {
  const disc = (cx, cy, R, h, label) => {
    const P = (b, e) => { const r = ((90 - e) / 90) * R; return [cx + r * Math.sin(b * DEG), cy - r * Math.cos(b * DEG)]; };
    let s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#232a6b" stroke="#aab4e8" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${R * 0.5}" fill="none" stroke="#aab4e8" stroke-opacity=".3"/><circle cx="${cx}" cy="${cy}" r="${R * 0.8333}" fill="none" stroke="#aab4e8" stroke-opacity=".3" stroke-dasharray="3 4"/>`;
    s += `<text x="${cx}" y="${cy - R - 8}" text-anchor="middle" font-size="12">N</text><text x="${cx + R - 16}" y="${cy + 4}" font-size="12">E</text><text x="${cx}" y="${cy + R + 18}" text-anchor="middle" font-size="12">S</text><text x="${cx - R + 6}" y="${cy + 4}" font-size="12">W</text>`;
    let up = 0;
    for (const c of CONSTELLATIONS) {
      const q = c.pts.map((_, i) => { const a = starSky(c, i); return turned(a.b, a.e, h); });
      up += q.filter((t) => t.e > 0).length;
      s += `<path d="${q.map((t, i) => { const [x, y] = P(t.b, Math.max(t.e, 0)); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ')}" fill="none" stroke="#9fb4ff" stroke-opacity=".28" stroke-width="1.5"/>`;
      s += q.map((t) => { if (t.e <= 0) return ''; const [x, y] = P(t.b, t.e); return star(x, y, 3); }).join('');
    }
    const [px0, py0] = P(0, LAT);
    s += `<circle cx="${px0.toFixed(1)}" cy="${py0.toFixed(1)}" r="5" fill="#ffd466"/><text x="${px0 + 9}" y="${py0 + 3}" font-size="10" style="fill:#ffd466">pole star</text>`;
    s += `<text x="${cx}" y="${cy + R + 40}" text-anchor="middle" font-size="14" font-weight="bold">${label}</text><text x="${cx}" y="${cy + R + 58}" text-anchor="middle" font-size="12" class="d">${up} of ${STAR_COUNT} stars above the horizon</text>`;
    return s;
  };
  const rows = [0, 30, 60, 90, 120, 180, 270].map((h) => [h, stars.filter((a) => { const t = turned(a.b, a.e, h); return t.e >= 15; }).length]);
  const body = `<rect width="960" height="540" fill="#1b2147"/><text x="480" y="26" text-anchor="middle" font-size="19" font-weight="bold">The sky turns round the pole star: the same ${STAR_COUNT} stars, a little to one side each minute</text>
${disc(190, 235, 150, 0, 'Start of the night (turn 0)')}${disc(500, 235, 150, 60, '5 minutes later (turned 60 degrees)')}
<g font-size="12"><text x="700" y="110" font-weight="bold" font-size="14">Stars at least 15 degrees up</text>${rows.map(([h, n], i) => `<text x="700" y="${134 + i * 22}">turned ${h} degrees:</text><text x="880" y="${134 + i * 22}" text-anchor="end">${n} of ${STAR_COUNT}</text>`).join('')}
<text x="700" y="304" class="d">Design rate: 0.2 degrees a second,</text><text x="700" y="322" class="d">one full turn in 30 minutes.</text><text x="700" y="346" class="d">A 4 degree ring is crossed in 20 s,</text><text x="700" y="364" class="d">enough to catch it; the clock drive</text><text x="700" y="382" class="d">holds it still for 60 s.</text></g>
<text x="480" y="520" text-anchor="middle" font-size="12" class="d">Computed with the Moon's star data (moonstars.js starSky) turned about a pole star 45 degrees up (a design number). Flat picture, not the game's sky.</text>`;
  return { html: page('Star Observatory: the sky turns', body), rows };
}

// ---- 4. the verb: shown, aim, line up; and the cue ladder ---------------------------------------------------------------------
function aim() {
  const eye = (cx, cy, dx, dy, locked) => {
    let s = `<circle cx="${cx}" cy="${cy}" r="100" fill="#10153a" stroke="#b9a478" stroke-width="8"/>`;
    for (let i = 0; i < 40; i++) s += star(cx + ((i * 71) % 170) - 85, cy + ((i * 37) % 170) - 85, 1.2, '#8892d8');
    s += `<circle cx="${cx}" cy="${cy}" r="30" fill="none" stroke="#ffe9a8" stroke-width="2.5" ${locked ? '' : 'stroke-dasharray="6 6"'}/>`;
    s += `<circle cx="${cx + dx}" cy="${cy + dy}" r="${locked ? 11 : 7}" fill="#fff7d8"/>${locked ? `<circle cx="${cx + dx}" cy="${cy + dy}" r="36" fill="url(#glow)"/>` : ''}`;
    return s;
  };
  const chart = [[70, 150], [110, 120], [160, 130], [200, 95], [225, 150]].map(([x, y], i, a) => `${i ? `<path d="M${a[i - 1][0]} ${a[i - 1][1]}L${x} ${y}" stroke="#7a5a2a" stroke-width="2"/>` : ''}<circle cx="${x}" cy="${y}" r="${i === 0 ? 9 : 5}" fill="${i === 0 ? '#ffd466' : '#7a5a2a'}" stroke="#7a5a2a" stroke-width="2"/>`).join('');
  const panel = (x, title, inner) => `<g transform="translate(${x},50)"><rect width="290" height="400" rx="14" fill="#3b2f66" stroke="#c9b27a" stroke-width="3"/><text x="145" y="30" text-anchor="middle" font-size="15" font-weight="bold">${title}</text>${inner}</g>`;
  const body = `<rect width="960" height="540" fill="#262c6e"/><text x="480" y="26" text-anchor="middle" font-size="19" font-weight="bold">The verb: she is shown a star, turns the dome and tilts the tube until the star sits in the ring</text>
${panel(20, '1. Quill shows her', `<rect x="30" y="52" width="230" height="170" rx="8" fill="#e9dfc4"/>${chart}<text x="145" y="240" text-anchor="middle" font-size="11" style="fill:#e9ecff">the chart: one star gold, with the picture it belongs to</text>
<g transform="translate(90,320) scale(1.2)"><ellipse cx="0" cy="20" rx="28" ry="30" fill="#b89a6a"/><circle cx="0" cy="-12" r="22" fill="#c9ab7a"/><circle cx="-9" cy="-14" r="8" fill="#fff"/><circle cx="9" cy="-14" r="8" fill="#fff"/><circle cx="-9" cy="-14" r="3.5" fill="#2a2a3c"/><circle cx="9" cy="-14" r="3.5" fill="#2a2a3c"/><path d="M-3 -4 L3 -4 L0 3Z" fill="#e8a23c"/></g>
<text x="150" y="312" font-size="12">"Look! There.</text><text x="150" y="328" font-size="12">Can you catch it?"</text><text x="145" y="385" text-anchor="middle" font-size="11" class="d">one line, one picture, no reading needed</text>`)}
${panel(335, '2. She aims', `${eye(145, 150, 62, -48, false)}<text x="145" y="278" text-anchor="middle" font-size="12">the star is off to the upper right</text>
<path d="M165 140 L200 112" stroke="#ffd466" stroke-width="2.5" stroke-dasharray="4 4" fill="none"/>
<g font-size="12"><rect x="26" y="300" width="112" height="32" rx="16" fill="#46579a"/><text x="82" y="321" text-anchor="middle">turn the dome</text><rect x="152" y="300" width="112" height="32" rx="16" fill="#46579a"/><text x="208" y="321" text-anchor="middle">tilt the tube</text></g>
<text x="145" y="362" text-anchor="middle" font-size="11" class="d">stick or arrows: left/right turn, up/down tilt;</text><text x="145" y="378" text-anchor="middle" font-size="11" class="d">the dome and tube really move, behind her</text>`)}
${panel(650, '3. It lines up', `${eye(145, 150, 3, -2, true)}<text x="145" y="278" text-anchor="middle" font-size="12">inside 4 degrees: the ring clicks round it</text>
<text x="145" y="304" text-anchor="middle" font-size="12">a soft chime, the star grows, and the</text><text x="145" y="320" text-anchor="middle" font-size="12">scope holds it (the clock drive, 60 s)</text>
<text x="145" y="362" text-anchor="middle" font-size="11" class="d">no wrong answer: it just does not click yet</text>`)}
<g transform="translate(20,474)" font-size="12"><text x="0" y="0" font-weight="bold">If she waits (the cue language's ladder; fail-soft, nothing is ever lost):</text>
<text x="0" y="20">0 s: Twinkle on the chart's gold star.  10 s: Quill looks up at the sky.  20 s: Pillar of light over the star.</text>
<text x="0" y="36">Meow (asking): Call rings round Quill, then a Paw trail on the ring walk toward the way to turn.</text>
<text x="0" y="52">45 s with no progress: the dome and tube drift the last stretch by themselves and the ring clicks. She always gets the star, only sooner.</text></g>`;
  return page('Star Observatory: the verb', body);
}

const t = turns();
const pages = { plan: plan(), view: view(), aim: aim(), turns: t.html };
mkdirSync(DIR, { recursive: true });
for (const [n, h] of Object.entries(pages)) writeFileSync(`${DIR}/${n}.html`, h);
console.log('stars at least 15 degrees up:', JSON.stringify(t.rows));
if (!process.argv.includes('--no-shot')) {
  const CHROME = pickChrome();
  if (CHROME === APP_CHROME) throw new Error('no headless shell: set WW_CHROME (the installed Google Chrome is not used here)');
  mkdirSync(IMG, { recursive: true });
  for (const n of Object.keys(pages)) {
    const file = `${DIR}/${n}.png`;
    execFileSync(CHROME, ['--headless', '--no-sandbox', '--window-size=960,540', '--virtual-time-budget=3000', `--screenshot=${file}`, pathToFileURL(`${DIR}/${n}.html`).href], { stdio: 'inherit', timeout: 120000 });
    copyFileSync(file, `${IMG}/star-observatory-${n}.png`);
    console.log('wrote', file);
  }
}
