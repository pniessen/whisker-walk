// The Moon's landing (its first load, 65 kB ceiling) leaves out what is not needed to show the place: the written guide and the story flow come with the late file,
// the postcard stamps with the launch stage, and the decor placing with the rover stage, which brings its drawing.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ST, loadMoonStages } from '../src/world/moonstages.js';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const LATER = ['moonguidelive', 'moonguide', 'moonflowlive', 'moonflow', 'moonstamps', 'moondecor'].map((m) => `src/world/${m}.js`);
// every file reached from `entry` by static import or re-export
function sources(entry) {
  const seen = new Set();
  const walk = (file) => {
    if (seen.has(file) || !existsSync(file)) return;
    seen.add(file);
    const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of src.matchAll(/^\s*(?:import|export)\s(?:[^'"();]*?\sfrom\s*)?['"](\.[^'"]+)['"]/gm)) walk(join(dirname(file), m[1]));
  };
  walk(join(ROOT, entry));
  return [...seen].map((f) => f.slice(ROOT.length + 1));
}

describe('the guide, the story flow, the stamps and the decor placing are not part of the Moon\'s landing', () => {
  it('nothing the landing imports statically reaches them', () => {
    const landing = sources('src/world/moon.js');
    expect(landing).toContain('src/world/moonlife.js'); // the walker does follow the graph
    expect(landing.filter((f) => LATER.includes(f))).toEqual([]);
  });

  it('the later files that need them bring them', async () => {
    const late = await import('../src/world/moonlate.js');
    expect(typeof late.createGuideLive).toBe('function');
    expect(typeof late.createFlowLive).toBe('function');
    expect(sources('src/world/moonstagelaunch.js')).toContain('src/world/moonstamps.js');
    expect(sources('src/world/moonstagerover.js')).toContain('src/world/moondecor.js');
    await loadMoonStages();
    expect(typeof ST.drawStampLights).toBe('function'); // Earth's reply in lights (moonsky.js)
    expect(typeof ST.decorList).toBe('function');
  });
});
