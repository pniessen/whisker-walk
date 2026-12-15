#!/usr/bin/env node
// Builds the five Whisker Walk logo options as SVG files under design/logo/svg/<option>/ and the splash mocks.
// Run: node design/logo/src/build.mjs   (then node design/logo/src/render.mjs for the PNGs)
// Each option writes: lockup-navy.svg, lockup-white.svg, header-navy.svg, header-white.svg, icon-512.svg,
// icon-small.svg (the simplified icon for 16-48 px) and splash.svg (the logo in a mock of the flat loading screen).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { page } from './page.mjs';
import { C, GLYPHS, layout, drawLine, letterAt, arch, bat, catHead, paw, pawPrint, sittingCat, walkingCat, svgDoc, f } from './parts.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NAVY = { bg: C.navy, ol: C.navy, whisk: C.cream, shadow: C.shadow, print: C.cream, ink: C.cream };
const WHITE = { bg: C.white, ol: C.navy, whisk: C.navy, shadow: C.navy, print: C.caramel, ink: C.navy };

/** A group placed at x, y and scaled. */
const at = (x, y, s, body, extra = '') => `<g transform="translate(${f(x)} ${f(y)})${s !== 1 ? ` scale(${f(s)})` : ''}${extra}">${body}</g>`;
/** A stroked band with a navy outline (tails, ledges). */
const band = (d, w, col, ol, ow = 7) => `<path d="${d}" fill="none" stroke="${ol}" stroke-width="${w + ow * 2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const tile = (body, bg = C.navy) => `<rect width="512" height="512" rx="112" fill="${bg}"/>\n<clipPath id="t"><rect width="512" height="512" rx="112"/></clipPath>\n<g clip-path="url(#t)">${body}</g>`;
/** Centre of a laid-out letter (text index) in the line's own coordinates. */
const mid = (line, idx) => { const L = letterAt(line, idx); return L.x + L.g.w / 2; };

// ---------------------------------------------------------------------------------------------------------------
// 1. PEEKABOO: the cat peeks over the top of the name, paws hooked over the e and the r.
const peekaboo = {
  slug: '1-peekaboo',
  name: 'Peekaboo',
  idea: 'The cat peeks over the top of the name, both front paws hooked over the e and the r.',

  lettering: (t, opts = {}) => ({ fill: C.cream, outline: C.navy, shadow: C.coral, sdy: 9, ...opts }),
  // the cat behind a line of letters; letters is the line (already placed at ox, oy)
  cat(line, ox, oy, t, s = 0.62) {
    const e = mid(line, 5) + ox;
    const r = mid(line, 6) + ox;
    const hx = (e + r) / 2 + 4;
    const behind = at(hx, oy - 128, s, catHead({ whisk: t.whisk, outline: t.ol, earR: 8 }), ' rotate(-6)');
    const paws = at(e - 4, oy - 88, s, paw({ outline: t.ol })) + at(r + 8, oy - 86, s, paw({ outline: t.ol }), ' rotate(8)');
    return { behind, paws };
  },
  lockup(t, batIdx) {
    let l1 = layout('Whisker', { bounce: 0.6 });
    let l2 = layout('Walk', { bounce: 0.6, start: 7 });
    if (batIdx != null) l2 = bat(l2, batIdx, 18);
    const x1 = -l1.width / 2;
    const x2 = -l2.width / 2;
    const cat = this.cat(l1, x1, 0, t);
    const body = cat.behind + drawLine(l1, this.lettering(t, { x: x1, y: 0 })) + cat.paws + drawLine(l2, this.lettering(t, { x: x2, y: 142 }));
    return { vb: [x1 - 40, -232, l1.width + 80, 412], body };
  },
  header(t) {
    const l = layout('Whisker Walk', { bounce: 0.5 });
    const cat = this.cat(l, 0, 0, t);
    return { vb: [-30, -222, l.width + 60, 257], body: cat.behind + drawLine(l, this.lettering(t)) + cat.paws };
  },
  icon(small) {
    const ledge = band('M60,404 H452', 96, C.yellow, C.navy, 9);
    const head = at(256, 262, 1.42, catHead({ whisk: small ? null : C.cream, small, earR: 8 }), ' rotate(-6)');
    const paws = at(178, 380, 1.4, paw({ ow: small ? 12 : 10 })) + at(338, 380, 1.4, paw({ ow: small ? 12 : 10 }), ' rotate(8)');
    return tile(head + ledge + paws);
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 2. TAIL TRAIL: the cat sits beside the name and her long striped tail sweeps under it as the underline.
const tailTrail = {
  slug: '2-tail-trail',
  name: 'Tail Trail',
  idea: 'The cat sits beside the name and her long striped tail sweeps under it as the underline, ending in a curl.',

  lettering: (t, opts = {}) => ({ fill: C.yellow, outline: C.navy, ...opts }),
  tail(x0, y0, x1, y1, w) {
    // from the hip (x0, y0) down and along to x1 at height y1, then a curl up at the end
    const d = `M${f(x0)},${f(y0)} C${f(x0 + 30)},${f(y1 + 6)} ${f(x0 + 80)},${f(y1)} ${f(x0 + 140)},${f(y1)} L${f(x1 - 40)},${f(y1)} C${f(x1)},${f(y1)} ${f(x1 + 26)},${f(y1 - 26)} ${f(x1 + 8)},${f(y1 - 50)} C${f(x1 - 4)},${f(y1 - 64)} ${f(x1 - 26)},${f(y1 - 56)} ${f(x1 - 22)},${f(y1 - 40)}`;
    const n = Math.floor((x1 - x0 - 140) / 60);
    let st = '';
    for (let i = 1; i <= n; i++) { const x = x0 + 120 + i * 60; st += `M${f(x)},${f(y1 - w / 2 + 2)} l-6,${f(w - 4)} `; }
    return band(d, w, C.cream, C.navy, 7) + `<path d="${st}" stroke="${C.caramel}" stroke-width="7" stroke-linecap="round"/>`;
  },
  lockup(t, batIdx) {
    const l1 = layout('Whisker', { bounce: 0.4 });
    let l2 = layout('Walk', { bounce: 0.4, start: 7 });
    if (batIdx != null) l2 = bat(l2, batIdx, 18);
    const tx = 120;
    const tail = this.tail(30, 150, tx + l2.width + 84, 202, 24);
    const cat = at(0, -10, 0.66, sittingCat({ whisk: t.whisk, outline: t.ol }), ' rotate(4)');
    const body = tail + cat + drawLine(l1, this.lettering(t, { x: tx, y: 24 })) + drawLine(l2, this.lettering(t, { x: tx + 30, y: 160 }));
    return { vb: [-120, -125, tx + l1.width + 170, 370], body };
  },
  header(t) {
    const l = layout('Whisker Walk', { bounce: 0.35 });
    const tx = 110;
    const tail = this.tail(26, 120, tx + l.width + 20, 150, 20);
    const cat = at(0, -10, 0.56, sittingCat({ whisk: t.whisk, outline: t.ol }), ' rotate(4)');
    return { vb: [-90, -100, tx + l.width + 150, 290], body: tail + cat + drawLine(l, this.lettering(t, { x: tx, y: 104 })) };
  },
  icon(small) {
    const cat = sittingCat({
      whisk: small ? null : C.cream, small,
      tailOver: 'M66,198 C110,228 60,252 0,248 C-50,244 -82,236 -84,212',
      tailOverStripes: small ? '' : 'M50,246 l4,-18 M10,250 l0,-18 M-30,246 l-2,-18',
      tailW: 28,
    });
    return tile(`<ellipse cx="256" cy="470" rx="170" ry="22" fill="${C.shadow}" opacity=".45"/>` + at(256, 180, 1.12, cat));
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 3. PAW PARADE: bright many-coloured letters, a paw print for the dot of the i, and the cat walking off the end.
const PARADE = [C.yellow, C.coral, C.mint, C.sky, C.pink, C.cream];
const outlinedPrint = (ol, fill, sc = 1) => `<g transform="scale(${sc})"><g stroke="${ol}" stroke-width="12" stroke-linejoin="round">${pawPrint(ol)}</g>${pawPrint(fill)}</g>`;
const paradeI = (ol) => ({ ...GLYPHS.i, dot: null, over: () => `<g transform="translate(0 -106) rotate(-10)">${outlinedPrint(ol, C.cream, 0.9)}</g>` });
const parade = {
  slug: '3-paw-parade',
  name: 'Paw Parade',
  idea: 'Many-coloured bouncing letters, a paw print for the dot of the i, and the cat walking off the end of the name.',

  lettering: (t, opts = {}) => ({ fills: PARADE, outline: C.navy, shadow: t.shadow, sdy: 8, ...opts }),
  prints(x0, x1, y, col, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / (n - 1);
      s += at(x, y + (i % 2 ? -9 : 9), 0.5, pawPrint(col), ` rotate(90)`);
    }
    return `<g opacity=".7">${s}</g>`;
  },
  lockup(t, batIdx) {
    const l1 = layout('Whisker', { bounce: 1, custom: { 2: paradeI(t.ol) } });
    let l2 = layout('Walk', { bounce: 1, start: 7 });
    if (batIdx != null) l2 = bat(l2, batIdx, 18);
    const y2 = 150;
    const cx = l2.width + 150;
    const cat = at(cx, y2 + 12, 0.6, walkingCat({ whisk: t.whisk, outline: t.ol, shadowOp: 0 }));
    const prints = this.prints(20, cx - 110, y2 + 36, t.print, 6);
    const body = drawLine(l1, this.lettering(t)) + prints + drawLine(l2, this.lettering(t, { y: y2 })) + cat;
    return { vb: [-40, -150, Math.max(l1.width, cx + 90) + 80, 372], body };
  },
  header(t) {
    const l = layout('Whisker Walk', { bounce: 0.8, custom: { 2: paradeI(t.ol) } });
    const cx = l.width + 130;
    const cat = at(cx, 12, 0.6, walkingCat({ whisk: t.whisk, outline: t.ol, shadowOp: 0 }));
    return { vb: [-30, -170, cx + 160, 220], body: drawLine(l, this.lettering(t)) + cat };
  },
  icon(small) {
    const ol = C.navy;
    // the near front paw raised beside her cheek, toe beans showing: she is waving
    const arm = band('M430,580 C424,480 406,410 400,356', 76, C.cream, ol, 10);
    const pad = `<g transform="translate(400 330)"><ellipse rx="52" ry="48" fill="${ol}"/><ellipse rx="42" ry="38" fill="${C.cream}"/>`
      + `<g fill="${C.ear}"><ellipse cx="0" cy="10" rx="17" ry="13"/><circle cx="-22" cy="-12" r="8"/><circle cx="-7" cy="-24" r="8"/><circle cx="9" cy="-24" r="8"/><circle cx="23" cy="-12" r="8"/></g></g>`;
    const wave = small ? '' : `<g stroke="${C.yellow}" stroke-width="10" stroke-linecap="round" fill="none"><path d="M462,262 q20,22 14,52 M486,236 q30,34 20,78"/></g>`;
    return tile(at(222, 286, 1.32, catHead({ whisk: small ? null : C.cream, small, earL: -4 })) + arm + pad + wave);
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 4. CAT-IN-THE-A: the name on a rainbow arch; the a of Walk is the cat's face with the stem beside it.
const faceA = (ol) => ({
  w: 80,
  layer: (kind, stroke, width) => `<path d="M80,-70 V0" stroke="${stroke}" stroke-width="${width}"/>`,
  over: () => at(31, -40, 0.4, catHead({ outline: ol, ow: 14, small: false, whisk: null })),
});
const catA = {
  slug: '4-cat-in-the-a',
  name: 'Cat in the A',
  idea: 'The name on a rainbow arch, and the a of Walk is the cat\'s own face.',

  lettering: (t, opts = {}) => ({ fill: C.coral, outline: C.navy, shadow: t.shadow, sdy: 8, ...opts }),
  line(t, bounce) { return layout('Whisker Walk', { bounce, custom: { 9: faceA(t.ol) } }); },
  lockup(t, batIdx) {
    let l = arch(this.line(t, 0.3), 1100);
    if (batIdx != null) l = bat(l, batIdx, 18);
    const sparkle = (x, y, s) => at(x, y, s, `<path d="M0,-20 C3,-5 5,-3 20,0 C5,3 3,5 0,20 C-3,5 -5,3 -20,0 C-5,-3 -3,-5 0,-20 Z" fill="${C.yellow}"/>`);
    const body = drawLine(l, this.lettering(t, { x: -l.width / 2 })) + sparkle(-l.width / 2 + 10, -150, 1) + sparkle(l.width / 2 - 6, -160, 0.8) + sparkle(l.width / 2 - 50, -205, 0.55);
    return { vb: [-l.width / 2 - 50, -225, l.width + 100, 340], body };
  },
  header(t) {
    const l = this.line(t, 0.3);
    return { vb: [-30, -140, l.width + 60, 175], body: drawLine(l, this.lettering(t)) };
  },
  icon(small) {
    return tile(at(256, 290, 1.62, catHead({ whisk: small ? null : C.cream, small })));
  },
};

// ---------------------------------------------------------------------------------------------------------------
// 5. STICKER POP: a chunky die-cut sticker; the cat pops up behind its corner with a wink and a tongue out.
const sticker = {
  slug: '5-sticker-pop',
  name: 'Sticker Pop',
  idea: 'A chunky die-cut sticker with the name on it; the cat pops up behind its corner with a wink and her tongue out.',

  lettering: (t, opts = {}) => ({ fill: C.cream, outline: C.navy, shadow: C.navy, sdy: 10, ...opts }),
  badge(x, y, w, h, r) {
    const d = `M${f(x + r)},${f(y)} H${f(x + w - r)} Q${f(x + w)},${f(y)} ${f(x + w)},${f(y + r)} V${f(y + h - r)} Q${f(x + w)},${f(y + h)} ${f(x + w - r)},${f(y + h)} H${f(x + r)} Q${f(x)},${f(y + h)} ${f(x)},${f(y + h - r)} V${f(y + r)} Q${f(x)},${f(y)} ${f(x + r)},${f(y)} Z`;
    return `<path d="${d}" fill="${C.navy}" stroke="${C.navy}" stroke-width="40" stroke-linejoin="round"/><path d="${d}" fill="${C.white}" stroke="${C.white}" stroke-width="26" stroke-linejoin="round"/><path d="${d}" fill="${C.coral}"/>`
      + `<path d="M${f(x + 24)},${f(y + h - 22)} H${f(x + w - 24)}" stroke="#d9654f" stroke-width="10" stroke-linecap="round" opacity=".7"/>`;
  },
  popCat(x, y, s, t) {
    return at(x, y, s, catHead({ whisk: t.whisk, outline: C.navy, ow: 12, expr: 'winkblep', earL: -6 }), ' rotate(14)');
  },
  lockup(t, batIdx) {
    const l1 = layout('Whisker', { bounce: 0.5 });
    let l2 = layout('Walk', { bounce: 0.5, start: 7 });
    if (batIdx != null) l2 = bat(l2, batIdx, 18);
    const W = l1.width + 110;
    const g = `<g transform="rotate(-4)">${this.popCat(W / 2 - 100, -214, 0.66, t)}${this.badge(-W / 2, -150, W, 330, 56)}`
      + `${at(W / 2 - 150, -148, 0.66, paw({ outline: C.navy, ow: 12 }), ' rotate(12)')}`
      + drawLine(l1, this.lettering(t, { x: -l1.width / 2, y: -10 })) + drawLine(l2, this.lettering(t, { x: -l2.width / 2, y: 130 })) + '</g>';
    return { vb: [-W / 2 - 50, -330, W + 100, 560], body: g };
  },
  header(t) {
    const l = layout('Whisker Walk', { bounce: 0.4 });
    const W = l.width + 90;
    const g = this.popCat(W / 2 - 40, -112, 0.5, t) + this.badge(-W / 2, -86, W, 150, 75) + drawLine(l, this.lettering(t, { x: -l.width / 2, y: 30, sdy: 8 }));
    return { vb: [-W / 2 - 40, -196, W + 120, 296], body: g };
  },
  icon(small) {
    const ring = `<circle cx="256" cy="300" r="196" fill="${C.white}"/><circle cx="256" cy="300" r="178" fill="${C.coral}"/>`;
    const head = at(256, 262, 1.3, catHead({ whisk: small ? null : C.cream, small, expr: 'winkblep', earL: -6, ow: small ? 12 : 10 }), ' rotate(10)');
    return tile(ring + head);
  },
};

export const OPTIONS = [peekaboo, tailTrail, parade, catA, sticker];

// ---------------------------------------------------------------------------------------------------------------
// The splash mock: the flat loading screen's frame (500 x 450, ground at 402, as in src/splash on splash-flat),
// with the logo at the top and the cat under it, just after batting the last letter (the k is still tipped).
function splashMock(opt) {
  const { vb, body } = opt.lockup(NAVY, BAT[opt.slug]);
  const [x, y, w, h] = vb;
  const s = Math.min(400 / w, 230 / h);
  const logo = `<g transform="translate(${f(250 - (x + w / 2) * s)} ${f(24 + (230 - h * s) / 2 - y * s)}) scale(${f(s)})">${body}</g>`;
  const ground = `<rect x="0" y="402" width="500" height="48" fill="${C.ground}"/><path d="M0,402 H500" stroke="${C.groundLine}" stroke-width="5" opacity=".7"/>`;
  const cat = at(300, 404, 0.5, walkingCat({ whisk: C.cream, shadowOp: 0.35 }));
  return svgDoc([0, 0, 500, 450], logo + ground + cat, { bg: C.navy, title: `Whisker Walk logo, ${opt.name}, in the loading screen` });
}
// which letter of "Walk" the splash cat bats (text index within that line; for Cat in the A, the whole-line index)
const BAT = { '1-peekaboo': 3, '2-tail-trail': 3, '3-paw-parade': 3, '4-cat-in-the-a': 11, '5-sticker-pop': 3 };

function write(rel, text) {
  const p = join(ROOT, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
}

for (const opt of OPTIONS) {
  const dir = `svg/${opt.slug}`;
  for (const [tn, t] of [['navy', NAVY], ['white', WHITE]]) {
    const L = opt.lockup(t);
    write(`${dir}/lockup-${tn}.svg`, svgDoc(L.vb, L.body, { bg: t.bg, title: `Whisker Walk logo, ${opt.name}` }));
    const H = opt.header(t);
    write(`${dir}/header-${tn}.svg`, svgDoc(H.vb, H.body, { bg: t.bg, title: `Whisker Walk header, ${opt.name}` }));
  }
  write(`${dir}/icon-512.svg`, svgDoc([0, 0, 512, 512], opt.icon(false), { title: `Whisker Walk icon, ${opt.name}` }));
  write(`${dir}/icon-small.svg`, svgDoc([0, 0, 512, 512], opt.icon(true), { title: `Whisker Walk small icon, ${opt.name}` }));
  write(`${dir}/splash.svg`, splashMock(opt));
}
write('index.html', page(OPTIONS));
console.log(`wrote ${OPTIONS.length} options to ${join(ROOT, 'svg')}`);
