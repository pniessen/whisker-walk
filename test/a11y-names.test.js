import { describe, it, expect } from 'vitest';
import { CATALOG } from '../src/progression.js';
import { buildDressingModel, renderDressingRoomHtml, renderSlotPickerHtml, renderPlacesSheetHtml } from '../src/ui/dressingroom.js';
import { pauseCardHtml } from '../src/game/walk.js';
import { readSource } from './helpers/readsrc.js';

// Every control the main screens draw has a name a screen reader can say (docs/a11y-audit.md, "a regression check").
// The pages are built from pure render functions, so this renders them with a fixed model and reads the HTML string
// with a small tag scanner (the repo has no DOM library). It checks: buttons have visible text or an aria-label,
// images have an alt (empty is fine for decoration), inputs and selects are labelled, role="button" can take focus,
// and a dialog is labelled. A control that is hidden from assistive technology (aria-hidden) is skipped.

const TAG = /<(button|img|input|select|textarea|[a-z0-9]+)\b([^>]*)>/gi;
// replace until the text stops changing: one pass can leave a tag behind ('<<b>b>')
const until = (s, re, to = '') => { for (let prev = null; prev !== s;) { prev = s; s = s.replace(re, to); } return s; };
const attr = (attrs, name) => {
  const m = new RegExp(`(?:^|\\s)${name}(?:\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+)))?(?=\\s|$|/)`, 'i').exec(attrs);
  return m ? (m[2] ?? m[3] ?? m[4] ?? '') : null;
};
// the text a button shows: its inner HTML minus aria-hidden spans and tags; an <img alt="x"> counts as its alt
function buttonText(html, from) {
  const end = html.indexOf('</button>', from);
  let inner = html.slice(from, end < 0 ? html.length : end);
  inner = until(inner, /<(span|i|b|small|svg)\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/gi);
  inner = inner.replace(/<img\b[^>]*\balt="([^"]+)"[^>]*>/gi, ' $1 ');
  return until(inner, /<[^>]*>/g).replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
}
// an input inside a <label> that shows text is named by it (the Settings and pause-card switches are built this way)
function labelledByWrapper(html, at) {
  const open = html.lastIndexOf('<label', at);
  if (open < 0 || html.lastIndexOf('</label>', at) > open) return false;
  const end = html.indexOf('</label>', at);
  const text = until(html.slice(open, end < 0 ? html.length : end), /<[^>]*>/g).replace(/\s+/g, ' ').trim();
  return text.length > 0;
}
export function audit(html) {
  const problems = [];
  for (const m of html.matchAll(TAG)) {
    const [whole, tag, attrs] = m;
    const t = tag.toLowerCase();
    if (attr(attrs, 'aria-hidden') === 'true' || attr(attrs, 'hidden') !== null) continue;
    const named = (attr(attrs, 'aria-label') || '').trim() || (attr(attrs, 'aria-labelledby') || '').trim() || (attr(attrs, 'title') || '').trim();
    if (t === 'button' && !named && !buttonText(html, m.index + whole.length)) problems.push(`button without a name: ${whole.slice(0, 90)}`);
    if (t === 'img' && attr(attrs, 'alt') === null) problems.push(`img without alt: ${whole.slice(0, 90)}`);
    if ((t === 'input' || t === 'select' || t === 'textarea') && attr(attrs, 'type') !== 'hidden' && !named && !labelledByWrapper(html, m.index)) problems.push(`${t} without a label: ${whole.slice(0, 90)}`);
    if (attr(attrs, 'role') === 'button' && attr(attrs, 'tabindex') === null && t !== 'button') problems.push(`role=button that cannot take focus: ${whole.slice(0, 90)}`);
    if (['dialog', 'alertdialog'].includes(attr(attrs, 'role')) && !named) problems.push(`dialog without a name: ${whole.slice(0, 90)}`);
  }
  return problems;
}

function state(over = {}) {
  return {
    points: 120,
    walks: { neighborhood: 3, park: 1, seaside: 0, den: 0, docks: 0 },
    unlocked: { cats: ['tabby', 'siamese', 'persian'], accessories: ['bell', 'bandana'], areas: ['neighborhood', 'park'] },
    equipped: { cat: 'tabby', collar: 'bell', head: null, face: null, neck: null, body: null, back: null, feet: null },
    area: 'neighborhood',
    ...over,
  };
}
const room = (ui = {}, mopts) => renderDressingRoomHtml({ model: buildDressingModel(state(), CATALOG, mopts), headerHtml: '<h1>Home</h1>', startHtml: '<button id="start" class="primary">Explore</button>', extrasHtml: '', ui: { wardrobe: false, moreCats: false, openSlot: null, pickerHtml: '', ...ui } });

describe('the audit itself', () => {
  it('flags an unnamed button, an img without alt and an unlabelled input, and accepts the named forms', () => {
    expect(audit('<button class="x"><span aria-hidden="true">🐾</span></button>')).toHaveLength(1);
    expect(audit('<button aria-label="Menu"><span aria-hidden="true">☰</span></button>')).toEqual([]);
    expect(audit('<button><span aria-hidden="true">🐾</span> Go</button>')).toEqual([]);
    expect(audit('<img src="a.png">')).toHaveLength(1);
    expect(audit('<img src="a.png" alt="">')).toEqual([]);
    expect(audit('<input type="range" id="v">')).toHaveLength(1);
    expect(audit('<input type="range" aria-label="Volume">')).toEqual([]);
    expect(audit('<label><span>Sound</span><input type="checkbox" role="switch"></label>')).toEqual([]);
    expect(audit('<label><span aria-hidden="true"></span><input type="checkbox"></label>')).toHaveLength(1);
    expect(audit('<div role="button">x</div>')).toHaveLength(1);
    expect(audit('<div role="dialog" aria-modal="true">x</div>')).toHaveLength(1);
    expect(audit('<div role="dialog" aria-labelledby="t">x</div>')).toEqual([]);
  });
});

describe('every control on the main screens has a name', () => {
  it('the pause / Ready / Welcome-back card, in each mode, on touch and keyboard', () => {
    for (const mode of ['ready', 'paused', 'back']) {
      for (const touch of [true, false]) {
        const html = pauseCardHtml({ welcome: 'Hi', touch, mode, portrait: 'data:image/png;base64,AA', sound: { sound: true, music: true }, back: null, story: true });
        expect(audit(html), `${mode} touch=${touch}`).toEqual([]);
      }
    }
  });
  it('the home screen / dressing room, with the wardrobe open and closed', () => {
    expect(audit(room())).toEqual([]);
    expect(audit(room({ wardrobe: true }))).toEqual([]);
    expect(audit(room({ moreCats: true }))).toEqual([]);
  });
  it('a slot picker for each slot', () => {
    for (const slot of ['collar', 'head', 'face', 'neck', 'body', 'back', 'feet']) {
      expect(audit(renderSlotPickerHtml(state(), CATALOG, slot, null)), slot).toEqual([]);
    }
  });
  it('the places sheet', () => {
    const model = buildDressingModel(state(), CATALOG);
    expect(audit(renderPlacesSheetHtml(model))).toEqual([]);
  });
});

// Helper functions for contrast ratio calculation
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : null;
}

function rgbToLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(x => {
    x = x / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getTextColor() {
  const rgb = hexToRgb('#ffffff');
  return rgbToLuminance(...rgb);
}

function blendColors(fgRgb, fgAlpha, bgRgb) {
  return fgRgb.map((c, i) => Math.round(c * fgAlpha + bgRgb[i] * (1 - fgAlpha)));
}

function calculateContrast(lum1, lum2) {
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

function getContrastRatio(fg, fgAlpha, bg) {
  const fgRgb = hexToRgb(fg);
  const bgRgb = hexToRgb(bg);
  const blended = blendColors(fgRgb, fgAlpha, bgRgb);
  const fgLum = rgbToLuminance(...blended);
  const bgLum = rgbToLuminance(...bgRgb);
  return calculateContrast(fgLum, bgLum);
}

describe('contrast ratios for small text', () => {
  it('.hud-roster-chip has at least 4.5:1 contrast', () => {
    const css = readSource('src/style.css');
    // Extract the opacity from the .hud-roster-chip rule (multiline)
    const rosterChipMatch = css.match(/\.hud-roster-chip\s*\{[\s\S]*?background:\s*rgba\(20,26,38,([\d.]+)\)/);
    const rosterOpacity = rosterChipMatch ? parseFloat(rosterChipMatch[1]) : null;
    expect(rosterOpacity).not.toBeNull();

    // The pill is semi-transparent dark, composited over the game canvas.
    // Check contrast between white text and the composited background.
    const pillRgb = [20, 26, 38];
    const textLum = rgbToLuminance(255, 255, 255);

    // Against dark canvas
    const darkCanvasRgb = hexToRgb('#1c2431');
    const blendedDark = blendColors(pillRgb, rosterOpacity, darkCanvasRgb);
    const contrastDark = calculateContrast(textLum, rgbToLuminance(...blendedDark));

    // Against mid-tone canvas (more typical game scene)
    const midCanvasRgb = hexToRgb('#4a5a7a');
    const blendedMid = blendColors(pillRgb, rosterOpacity, midCanvasRgb);
    const contrastMid = calculateContrast(textLum, rgbToLuminance(...blendedMid));

    expect(Math.min(contrastDark, contrastMid)).toBeGreaterThanOrEqual(4.5);
  });

  it('.dr-spin-hint has at least 4.5:1 contrast', () => {
    const css = readSource('src/style.css');
    // Extract the opacity from the .dr-spin-hint rule (handles .45 or 0.45 format)
    const spinHintMatch = css.match(/\.dr-spin-hint\s*\{[\s\S]*?opacity:\s*([\d.]+)/);
    const spinOpacity = spinHintMatch ? parseFloat(spinHintMatch[1]) : null;
    expect(spinOpacity).not.toBeNull();

    // Calculate contrast against the dressing room stage gradient
    // Worst case: darkest part (#223047) or lightest part (#3d5680)
    const contrastDark = getContrastRatio('#f1e0c2', spinOpacity, '#223047');
    const contrastMid = getContrastRatio('#f1e0c2', spinOpacity, '#3d5680');
    expect(Math.min(contrastDark, contrastMid)).toBeGreaterThanOrEqual(4.5);
  });

  it('.dr-slot small has at least 4.5:1 contrast', () => {
    const css = readSource('src/style.css');
    // Extract the opacity from the .dr-slot small rule (handles .6 or 0.6 format)
    const slotSmallMatch = css.match(/\.dr-slot\s+small\s*\{[\s\S]*?opacity:\s*([\d.]+)/);
    const slotOpacity = slotSmallMatch ? parseFloat(slotSmallMatch[1]) : null;
    expect(slotOpacity).not.toBeNull();

    // Calculate contrast against the slot background color (#2c3d58, --panel)
    const contrast = getContrastRatio('#f1e0c2', slotOpacity, '#2c3d58');
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });
});
