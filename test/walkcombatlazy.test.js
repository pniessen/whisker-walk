// The fights (home, border patrol, away) are only ever built inside a walk, so they are a walk chunk (game/walkcombat.js) the area's pack
// waits for, never part of start-up.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { AREA_LOADERS } from '../src/world/areas.js';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const LATER = ['src/game/clanfight.js', 'src/game/clanfightstage.js', 'src/game/walkfight.js', 'src/game/borderfight.js', 'src/game/awayfight.js', 'src/ui/fightui.js', 'src/game/walkcombat.js'];
// every file reached from src/main.js by static import or re-export
function startupSources() {
  const seen = new Set();
  const walk = (file) => {
    if (seen.has(file) || !existsSync(file)) return;
    seen.add(file);
    const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of src.matchAll(/^\s*(?:import|export)\s(?:[^'"();]*?\sfrom\s*)?['"](\.[^'"]+)['"]/gm)) walk(join(dirname(file), m[1]));
  };
  walk(join(ROOT, 'src/main.js'));
  return [...seen].map((f) => f.slice(ROOT.length + 1));
}

describe('the fights are not part of start-up', () => {
  it('nothing start-up imports statically reaches a fight module', () => {
    const start = startupSources();
    expect(start).toContain('src/game/walk.js'); // the walker does follow the graph
    expect(start.filter((f) => LATER.includes(f))).toEqual([]);
  });

  it('a place\'s pack has them before its walk can start', async () => {
    const pack = await AREA_LOADERS.woods();
    for (const k of ['createClanFight', 'setupPatrolFights', 'createFightUi']) expect(typeof pack.life.walk[k], k).toBe('function');
  });
});
