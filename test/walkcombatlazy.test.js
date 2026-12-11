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

// Start-up diet 4: the ground's dressing, critters and corner map (walkscenery.js) and the walk's chat (walksocial.js) come the same way.
describe('the walk\'s scenery and chat are not part of start-up', () => {
  const DIET4 = ['walkscenery', 'walksocial', 'walkdress', 'walkcritters', 'walkchat'].map((n) => `src/game/${n}.js`).concat('src/render/grass.js', 'src/render/ambient.js');

  it('nothing start-up imports statically reaches them', () => {
    expect(startupSources().filter((f) => DIET4.includes(f))).toEqual([]);
  });

  it('a place\'s pack has them before its walk can start', async () => {
    const pack = await AREA_LOADERS.woods();
    for (const k of ['dressGround', 'setupGoalsAndLife', 'setupCritters', 'buildMapLayer', 'createMinimap', 'wireChat']) expect(typeof pack.life.walk[k], k).toBe('function');
  });
});

// Start-up diet 5: the rival border, the intruders and the fight camera (walkrival.js) come the same way.
describe('the rival cats and intruders are not part of start-up', () => {
  const DIET5 = ['src/game/walkrival.js', 'src/intruders.js', 'src/rivalcats.js', 'src/fightcam.js', 'src/treefade.js', 'src/markcontest.js', 'src/render/bordermarks.js', 'src/render/striptiles.js', 'src/game/fightrecord.js'];

  it('nothing start-up imports statically reaches them', () => {
    expect(startupSources().filter((f) => DIET5.includes(f))).toEqual([]);
  });

  it('a place\'s pack has them before its walk can start', async () => {
    const pack = await AREA_LOADERS.woods();
    for (const k of ['setupRival', 'setupIntruders', 'createStripTiles']) expect(typeof pack.life.walk[k], k).toBe('function');
  });

  it('the role quests\' runner leaves the deputy\'s and leader\'s deeds to their own download', () => {
    const src = readFileSync(join(ROOT, 'src/rolequest/index.js'), 'utf8');
    expect(src).not.toMatch(/^import [^\n]*(deputydeeds|leaderdeeds|borderspots|seniordeeds|intruders)\.js/m);
    expect(src).toContain("import('./seniordeeds.js')");
  });
});

// Start-up diet 6: what startWalk builds with, the teardown (walkcore.js) and the corner map come the same way.
describe('the walk\'s building blocks are not part of start-up', () => {
  const DIET6 = ['walkcore', 'walkself', 'walklook', 'walkcast', 'walkprops', 'walkencounters', 'walkstart', 'walkend', 'walkghosts'].map((n) => `src/game/${n}.js`).concat('src/render/dusk.js');

  it('nothing start-up imports statically reaches them', () => {
    expect(startupSources().filter((f) => DIET6.includes(f))).toEqual([]);
  });

  it('a place\'s pack has them before its walk can start', async () => {
    for (const id of ['woods', 'den']) {
      const pack = await AREA_LOADERS[id]();
      for (const k of ['setupSelf', 'setupLook', 'setupCast', 'setupGiftsAndDen', 'setupProps', 'setupEncounters', 'finishStart', 'createWalkTeardown', 'spawnGhostsFor', 'createShadowFit', 'createNoShadows']) expect(typeof pack.life.walk[k], k).toBe('function');
    }
  });
});
