// The Board's walk HUD must be big (owner playtest 2026-12-06: "font too small"). The job card (src/jobs/jobbox.js),
// the goals box, the badge row and the paw counter each need an html.tv rule scaled by --tv-s, or they stay phone-sized
// on the console. The Board's own scale is in src/board/boot.js.
import { describe, it, expect } from 'vitest';
import { readSource } from './helpers/readsrc.js';

const TV = readSource('src/tv/tv.css');
const JOBBOX = readSource('src/jobs/jobbox.js');
const GLIMPSE = readSource('src/jobs/glimpselive.js');
const BOOT = readSource('src/board/boot.js');

// The declarations of every rule whose selector list mentions `sel` and starts with html.tv.
const rulesFor = (css, sel) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((m) => m[1].includes('html.tv') && m[1].includes(sel)).map((m) => m[2]);
const scaled = (css, sel, prop) => rulesFor(css, sel).some((body) => new RegExp(`${prop}:[^;]*var\\(--tv-s`).test(body));

describe('Board walk HUD text', () => {
  it.each([
    ['the job card', JOBBOX, '.hud-job', 'font-size'],
    ['the job card heading', JOBBOX, '.job-head', 'font-size'],
    ['the job card step tiles', JOBBOX, '.hud-job li', 'font-size'],
    ['the job card step tile size', JOBBOX, '.hud-job li', 'height'],
    ['the opening caption', GLIMPSE, '#hud-job-caption', 'font-size'],
    ['the goals box', TV, '.hud-goals', 'font-size'],
    ['the badge row', TV, '.hud-badges', 'gap'],
    ['a badge button', TV, '.hud-badge', 'font-size'],
    ['a badge button size', TV, '.hud-badge', 'width'],
    ['the paw counter row', TV, '.hud-top', 'font-size'],
    ['toasts', TV, '.toast', 'font-size'],
  ])('%s has an html.tv rule scaled by --tv-s', (_n, css, sel, prop) => {
    expect(scaled(css, sel, prop)).toBe(true);
  });

  it('the job card stands where the goals box does and beats the touch-mode phone rules', () => {
    expect(JOBBOX).toMatch(/html\.tv body\.touch-mode \.hud-job/);
    expect(rulesFor(JOBBOX, '.hud-job').some((b) => /top:\s*calc\(var\(--tv-s, 1\) \* 76px\)/.test(b))).toBe(true);
  });

  it('the Board scale is a bigger-than-TV scale, in the range 1.2 to 1.4', () => {
    const m = BOOT.match(/const BOARD_TEXT_SCALE = ([\d.]+);/);
    expect(m).not.toBeNull();
    const s = Number(m?.[1]);
    expect(s).toBeGreaterThanOrEqual(1.2);
    expect(s).toBeLessThanOrEqual(1.4);
  });
});
