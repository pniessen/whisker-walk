// THE TOUCH LAYER (.touch-ui) covers the whole screen of a walk and takes every touch above it in the paint order
// (docs/reviews/2026-12-10-phone-ux.md, finding 1: the sound button, the errands pill and the messages could not be tapped).
// So whatever in the HUD takes taps must be positioned and rank above that layer. Every rule that turns taps on is
// listed here: a new one fails until it says where it stands. Read from the CSS (no browser); real taps were checked in one.
import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';

// selector that takes taps -> the HUD element whose z-index carries it (itself, or the box round it)
const IN_HUD = {
  '.hud-sound': '.hud-sound',
  'html.phone #hud:not(.lesson-on) .hud-goals': '.hud-goals',
  '.hud-goals.folded': '.hud-goals', // folded to its title while a story step is open: a press opens it
  '.toast': '.hud-toasts',
  '.hud-job.tap': '.hud-job.tap',
  '.hud-badge': '.hud-badges',
  '.hud-prompt-btn': '.hud-prompt',
  '.hud-fight-ask': '.hud-prompt', // the challenge pill rides the prompt's place
  '.hud-fight': '.hud-fight',
  '.hud-flow button': '.hud-flow',
  '.hud-den-shop': '.hud-den-shop',
  '.party-present': '.party-layer',
};
// ...and those that are not under the layer at all, each with the reason
const ELSEWHERE = {
  '.tui-actions': 'inside .touch-ui', '.tui-zoom': 'inside .touch-ui', '.board-tray .board-tray-btn': 'inside .touch-ui',
  '.flow-mates .flow-key': 'its own full-screen box, checked below',
  '.style-c .visit-cel-side': 'home screen', '.dr .dr-hero-buy': 'home screen', '.dr .dr-pose': 'home screen', '.dr .dr-hero-edit': 'home screen',
  '.visit-cel-dim': 'home screen (document.body)', '.style-c .visit-cel-gift': 'home screen',
  '.style-c .visit-cel-bubble': 'home screen', '.visit-cel-card': 'home screen', '.wwm-stop': 'the world map, a page of its own', '.wwm-region': 'the world map, a page of its own (the far zoom\'s region chips)',
};
// Script that turns taps on by itself: the z-index it writes beside them (or why none is needed)
const IN_SCRIPT = {
  'src/placestory/house/card.js': /pointerEvents: 'auto', zIndex: '3'/,
  'src/placestory/market/view.js': /pointer-events:auto;z-index:3;/,
  'src/placestory/steppe/camp.js': /z-index:3;pointer-events:auto;/, // the Back to the tent button, above the layer (1)
  'src/placestory/mochi/hayloft.js': /z-index:40;pointer-events:auto/, // on document.body
  'src/ui/homestory.js': /zIndex: '60', pointerEvents: 'auto'/,
  'src/splash/swallow.js': /host\.style\.pointerEvents = 'auto'/, // the splash itself: position fixed, z-index 50 (style.css), above the layer (1)
  'src/ui/storycard.js': /pointerEvents: 'none', zIndex: '2'/, // the card ranks; its OK turns taps on
  'src/ui/minimap.js': /canvas\.style\.pointerEvents = 'auto'/, // inside .hud-map
  'src/trials/ui.js': /zIndex: '3', padding: '0.6em 0.9em', borderRadius: '1em', pointerEvents: 'none'/, // the card ranks; its buttons turn taps on
  'src/world/arrivalcard.js': /pointerEvents: 'none', zIndex: '2'/, // the card ranks; its OK turns taps on
  'src/tour/land.js': /z-index:5;display:none;pointer-events:auto/, // the balloon's home button, above the layer (1)
  'src/world/reefguidelive.js': /pointerEvents: 'none', zIndex: '2'[\s\S]*zIndex = tv \? '30' : '2'/, // the layer ranks; its card's OK turns taps on
};

const files = readdirSync(new URL('../src', import.meta.url), { recursive: true }).map((f) => `src/${f}`);
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const jobCss = readSource('src/jobs/jobbox.js').split('const CSS = `')[1].split('`;')[0];
const sheets = [...files.filter((f) => f.endsWith('.css')).map((f) => readSource(f)), jobCss];
// flat rules, with those inside an @media marked
const rules = sheets.flatMap((css) => {
  const out = [];
  let depth = 0;
  for (const m of strip(css).matchAll(/([^{}]*)(\{|\})/g)) {
    if (m[2] === '{') { out.push({ sel: m[1].trim(), body: '', depth }); depth++; continue; }
    depth--;
    const open = out.findLast((r) => r.depth === depth);
    if (open) open.body ||= m[1];
  }
  return out.filter((r) => !r.sel.startsWith('@')).flatMap((r) => r.sel.split(',').map((s) => ({ sel: s.trim(), body: r.body, media: r.depth > 0 })));
});
const z = (body) => { const m = /(?:^|[;\s])z-index:\s*(-?\d+)/.exec(body); return m ? Number(m[1]) : null; };
const LAYER = z(rules.find((r) => r.sel === '.touch-ui').body);
const taps = [...new Set(rules.filter((r) => /pointer-events:\s*auto/.test(r.body) && r.sel !== '.touch-ui').map((r) => r.sel))];

describe('what can be tapped on a walk is above the touch layer', () => {
  it('the layer is read from the CSS', () => {
    expect(LAYER).toBe(1);
    expect(taps.length).toBeGreaterThan(15);
  });
  it('every rule that turns taps on is listed here', () => {
    expect(taps.filter((s) => !(s in IN_HUD) && !(s in ELSEWHERE))).toEqual([]);
    expect([...Object.keys(IN_HUD), ...Object.keys(ELSEWHERE)].filter((s) => !taps.includes(s))).toEqual([]);
  });
  for (const [tap, box] of Object.entries(IN_HUD)) {
    it(`${tap}: ${box} is positioned and ranks above the layer`, () => {
      const base = rules.filter((r) => !r.media && (r.sel === box || r.sel === box.replace('.tap', ''))); // (.hud-job is placed by its plain rule)
      expect(base.map((r) => r.body).join(';'), 'positioned').toMatch(/position:\s*(relative|absolute|fixed)/);
      expect(Math.max(...base.map((r) => z(r.body) ?? -Infinity)), 'z-index').toBeGreaterThan(LAYER);
      // no later rule for the same box puts it back under
      for (const r of rules.filter((x) => x.sel.endsWith(box) && z(x.body) != null)) expect(z(r.body), r.sel).toBeGreaterThan(LAYER);
    });
  }
  it('the flow fight\'s mate picker covers the layer itself', () => {
    expect(readSource('src/ui/flowfight.css')).toMatch(/\.flow-mates \{[^}]*z-index: ([2-9]|\d\d)/);
  });
  it('a script that turns taps on says how it ranks', () => {
    const doing = files.filter((f) => f.endsWith('.js') && f !== 'src/jobs/jobbox.js' && /pointer-?[eE]vents(\.pointerEvents)?\s*[:=]\s*'?auto/.test(readSource(f)));
    expect(doing.filter((f) => !(f in IN_SCRIPT))).toEqual([]);
    for (const [f, how] of Object.entries(IN_SCRIPT)) expect(readSource(f), f).toMatch(how);
  });
});
