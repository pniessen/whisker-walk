#!/usr/bin/env node
// Writes the Peekaboo lockup as the markup the flat loading screen draws (index.html #splash-stage, viewBox "150 0 500 450").
// The designer's splash frame is 500 x 450 with the ground at 402; the stage is that frame moved 150 right. The last letter,
// the k of "Walk", is its own group (id letterK, with its shadow and outline) so the player's cat can bat it.
// Run: node design/logo/src/stage.mjs [--name-only]   (prints the fragment; --name-only leaves the logo's own peeking tabby out)
import { C, layout, drawLine, letterAt, catHead, paw, f } from './parts.mjs';

const nameOnly = process.argv.includes('--name-only');
const at = (x, y, s, body, extra = '') => `<g transform="translate(${f(x)} ${f(y)})${s !== 1 ? ` scale(${f(s)})` : ''}${extra}">${body}</g>`;
const mid = (line, idx) => { const L = letterAt(line, idx); return L.x + L.g.w / 2; };
const style = (opts) => ({ fill: C.cream, outline: C.navy, shadow: C.coral, sdy: 9, ...opts });

const l1 = layout('Whisker', { bounce: 0.6 });
const l2 = layout('Walk', { bounce: 0.6, start: 7 });
const x1 = -l1.width / 2, x2 = -l2.width / 2;
const e = mid(l1, 5) + x1, r = mid(l1, 6) + x1;
const s = 0.62;
const behind = at((e + r) / 2 + 4, -128, s, catHead({ whisk: C.cream, outline: C.navy, earR: 8 }), ' rotate(-6)');
const paws = at(e - 4, -88, s, paw({ outline: C.navy })) + at(r + 8, -86, s, paw({ outline: C.navy }), ' rotate(8)');
const word = { ...l2, letters: l2.letters.filter((L) => L.idx !== 3) };
const k = { ...l2, letters: l2.letters.filter((L) => L.idx === 3) };

// the same fit as the designer's splash mock: lockup viewBox into 400 x 230 at the top of the 500 x 450 frame
const vb = [x1 - 40, -232, l1.width + 80, 412];
const sc = Math.min(400 / vb[2], 230 / vb[3]);
const tx = 250 - (vb[0] + vb[2] / 2) * sc + 150;
const ty = -16 + (230 - vb[3] * sc) / 2 - vb[1] * sc;
const body = (nameOnly ? '' : `<g id="logocat">${behind}</g>\n`) + drawLine(l1, style({ x: x1, y: 0 })) + '\n' + (nameOnly ? '' : `<g id="logopaws">${paws}</g>\n`)
  + drawLine(word, style({ x: x2, y: 142 })) + `\n<g id="letterK" style="transform-box: fill-box; transform-origin: 50% 90%">${drawLine(k, style({ x: x2, y: 142 }))}</g>`;
console.log(`<g id="logo" transform="translate(${f(tx)} ${f(ty)}) scale(${f(sc)})">\n${body}\n</g>`);
