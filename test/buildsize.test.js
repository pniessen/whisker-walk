import { describe, it, expect } from 'vitest';
import { MAIN_GZIP_CEILING_KB, mainScript, sizeProblem, startupFiles, areaDownloads, lazyProblems, areaSizeProblems, TV_ENTRY_MODULES, TV_GZIP_CEILING_KB, tvDownloads, CAT_ENTRY_MODULES, WALK_ENTRY_MODULES, WALK_GZIP_CEILING_KB, FRESH_ENTRY_MODULES, FRESH_GZIP_CEILING_KB, TRIAL_ENTRY_MODULES, TRIAL_GZIP_CEILING_KB, WANTS_GZIP_CEILING_KB, storyDownloads, STORY_ENTRY_MODULES, STORY_GZIP_CEILING_KB } from '../scripts/buildjson.mjs';
import { precacheManifest } from '../scripts/precache.mjs';
import { readSource } from './helpers/readsrc.js';

const M = {
  'index.html': { file: 'assets/index.js', isEntry: true, imports: ['_three.js', 'src/world/park.js'], dynamicImports: ['src/world/woods.js'] },
  '_three.js': { file: 'assets/three.js' },
  'src/world/park.js': { file: 'assets/park.js' },
  'src/world/woods.js': { file: 'assets/woods.js', isDynamicEntry: true, imports: ['_camp.js', '_three.js'] },
  '_camp.js': { file: 'assets/camp.js' },
};

// `npm run build` fails when the main script grows past its gzip ceiling, so
// the download a child's phone makes before the game starts never grows by
// accident.
describe('the main script download ceiling', () => {
  it('is 720 kB gzipped', () => {
    expect(MAIN_GZIP_CEILING_KB).toBe(720);
  });

  it('passes a script under the ceiling, and one exactly at it', () => {
    expect(sizeProblem(601_000)).toBeNull();
    expect(sizeProblem(720_000)).toBeNull();
  });

  it('fails a script over the ceiling, naming the size and the ceiling', () => {
    const problem = sizeProblem(720_001);
    expect(problem).toMatch(/720.0 kB gzipped/);
    expect(problem).toMatch(/ceiling of 720 kB/);
    expect(problem).toMatch(/MAIN_GZIP_CEILING_KB/);
    expect(sizeProblem(1_234_567)).toMatch(/1234\.6 kB gzipped/);
  });

  it('takes another ceiling when given one', () => {
    expect(sizeProblem(500_000, 400)).toMatch(/ceiling of 400 kB/);
    expect(sizeProblem(500_000, 600)).toBeNull();
  });

  it('finds the main script in the built index.html, not the inline ones', () => {
    const html = `<head>
      <script>window.x = 1;</script>
      <script type="module" crossorigin src="/whisker-walk/assets/index-BGpS5vZE.js"></script>
      <link rel="stylesheet" crossorigin href="/whisker-walk/assets/index-CS9Ie2x3.css">
    </head>`;
    expect(mainScript(html)).toBe('/whisker-walk/assets/index-BGpS5vZE.js');
    expect(mainScript('<script>1</script>')).toBeNull();
  });
});

describe('start-up and places in a built manifest', () => {
  it('start-up is the entry and every chunk it imports, never a dynamic one', () => expect(startupFiles(M).sort()).toEqual(['assets/index.js', 'assets/park.js', 'assets/three.js']));
  it("a place downloads its chunk and its own shared chunks, not start-up's", () => expect(areaDownloads(M, { woods: ['src/world/woods.js'] }).woods.sort()).toEqual(['assets/camp.js', 'assets/woods.js']));
  it('names a place pulled into start-up, and one missing', () => {
    expect(lazyProblems(M, { park: ['src/world/park.js'] })[0]).toMatch(/src\/world\/park\.js/);
    expect(lazyProblems(M, { x: ['src/world/x.js'] })[0]).toMatch(/src\/world\/x\.js/);
    expect(lazyProblems(M, { woods: ['src/world/woods.js'] })).toEqual([]);
  });
  it('a place over its ceiling is named with its size', () => expect(areaSizeProblems({ fair: 110.1, park: 5 })).toEqual([expect.stringMatching(/fair.*110\.1 kB.*AREA_GZIP_CEILING_KB/)]));
  it('precacheManifest lists assets only, sorted, with a build id that follows the files', () => {
    const a = precacheManifest(['index.html', 'assets/b.js', 'assets/a.js', 'assets/a.js', '.vite/manifest.json']);
    expect(a.files).toEqual(['assets/a.js', 'assets/b.js']);
    expect(precacheManifest(['assets/a.js', 'assets/b.js']).build).toBe(a.build);
    expect(precacheManifest(['assets/a.js', 'assets/b.js', 'assets/c.js']).build).not.toBe(a.build);
    expect(a.build).toMatch(/^[0-9a-f]{12}$/);
  });
  // The precache holds assets/ only, so the start screen's logo gets there by being imported (a public/ URL would not be).
  it("the header logo is imported, so the build puts it in assets/, never inlined", () => {
    const src = readSource('src/ui/homerender.js');
    expect(src).toContain("import logoUrl from './logo-header.svg?no-inline';");
    expect(src).not.toContain('}logo-header.svg');
    expect(readSource('src/ui/logo-header.svg')).toContain('<svg');
  });
});

describe('the TV chunk guard', () => {
  const tvM = {
    ...M,
    'src/tv/index.js': { file: 'assets/tv.js', isDynamicEntry: true, css: ['assets/tv.css'], imports: ['_three.js'] },
  };
  it('a tv chunk that is lazy passes', () => expect(lazyProblems(tvM, TV_ENTRY_MODULES)).toEqual([]));
  it('names the tv module when start-up imports it statically', () => {
    const bad = { ...tvM, 'index.html': { ...tvM['index.html'], imports: [...tvM['index.html'].imports, 'src/tv/index.js'] } };
    expect(lazyProblems(bad, TV_ENTRY_MODULES)[0]).toMatch(/src\/tv\/index\.js/);
  });
  it('names the tv module when it is missing from the manifest', () => expect(lazyProblems(M, TV_ENTRY_MODULES)[0]).toMatch(/src\/tv\/index\.js/));
  it('a tv chunk over its ceiling is reported', () => {
    expect(TV_GZIP_CEILING_KB).toBe(30);
    expect(areaSizeProblems({ tv: 30.1 }, TV_GZIP_CEILING_KB)[0]).toMatch(/tv.*30\.1 kB/);
    expect(areaSizeProblems({ tv: 30 }, TV_GZIP_CEILING_KB)).toEqual([]);
  });
  it('the tv download is its scripts and its stylesheet, not start-up files', () => {
    expect(tvDownloads(tvM).sort()).toEqual(['assets/tv.css', 'assets/tv.js']);
  });
});

describe('the cat login catch-up chunk guard', () => {
  const catM = { ...M, 'src/game/catsync.js': { file: 'assets/catsync.js', isDynamicEntry: true, imports: ['_three.js'] }, 'src/savecode.js': { file: 'assets/savecode.js', isDynamicEntry: true }, 'src/catcodes.js': { file: 'assets/catcodes.js', isDynamicEntry: true }, 'src/ui/catlogin.js': { file: 'assets/catlogin.js', isDynamicEntry: true, imports: ['_catcodes.js'] }, 'src/game/hop.js': { file: 'assets/hop.js', isDynamicEntry: true } };
  it('a catch-up chunk that is lazy passes', () => expect(lazyProblems(catM, CAT_ENTRY_MODULES)).toEqual([]));
  it('names the module when start-up imports it statically', () => {
    const bad = { ...catM, 'index.html': { ...catM['index.html'], imports: [...catM['index.html'].imports, 'src/game/catsync.js'] } };
    expect(lazyProblems(bad, CAT_ENTRY_MODULES)[0]).toMatch(/src\/game\/catsync\.js/);
  });
  it('names the module when it is missing from the manifest', () => expect(lazyProblems(M, CAT_ENTRY_MODULES)[0]).toMatch(/src\/game\/catsync\.js/));
  it('guards the cat code words and the My cat sheet too (cat login M3): each must stay out of start-up', () => {
    expect(CAT_ENTRY_MODULES.catcodes).toEqual(['src/catcodes.js']);
    expect(CAT_ENTRY_MODULES.catlogin).toEqual(['src/ui/catlogin.js']);
    expect(CAT_ENTRY_MODULES.hop).toEqual(['src/game/hop.js']); // cat login M4
    for (const mod of ['src/catcodes.js', 'src/ui/catlogin.js', 'src/game/hop.js']) {
      const bad = { ...catM, 'index.html': { ...catM['index.html'], imports: [...catM['index.html'].imports, mod] } };
      expect(lazyProblems(bad, CAT_ENTRY_MODULES).join('\n')).toContain(mod);
    }
  });
});

describe('the Start a fresh cat chunk guard', () => {
  const freshM = { ...M, 'src/ui/freshcat.js': { file: 'assets/freshcat.js', isDynamicEntry: true } };
  it('a lazy fresh-cat chunk passes, with its own 30 kB ceiling', () => {
    expect(lazyProblems(freshM, FRESH_ENTRY_MODULES)).toEqual([]);
    expect(FRESH_GZIP_CEILING_KB).toBe(30);
    expect(FRESH_ENTRY_MODULES.fresh).toEqual(['src/ui/freshcat.js']);
    expect(areaSizeProblems({ fresh: 30.1 }, FRESH_GZIP_CEILING_KB)[0]).toMatch(/fresh.*30\.1 kB/);
    expect(areaSizeProblems({ fresh: 5.4 }, FRESH_GZIP_CEILING_KB)).toEqual([]);
  });
  it('names the module when start-up imports it statically, or when it is missing', () => {
    const bad = { ...freshM, 'index.html': { ...freshM['index.html'], imports: [...freshM['index.html'].imports, 'src/ui/freshcat.js'] } };
    expect(lazyProblems(bad, FRESH_ENTRY_MODULES)[0]).toMatch(/src\/ui\/freshcat\.js/);
    expect(lazyProblems(M, FRESH_ENTRY_MODULES)[0]).toMatch(/src\/ui\/freshcat\.js/);
  });
});

describe('the skill trials chunk guard', () => {
  const trialM = { ...M, 'src/trials/index.js': { file: 'assets/trials.js', isDynamicEntry: true }, 'src/trials/keywants.js': { file: 'assets/wants.js', isDynamicEntry: true } };
  it('a lazy trials chunk passes, with its own 25 kB ceiling', () => {
    expect(lazyProblems(trialM, TRIAL_ENTRY_MODULES)).toEqual([]);
    expect(TRIAL_GZIP_CEILING_KB).toBe(25);
    expect(TRIAL_ENTRY_MODULES.trials).toEqual(['src/trials/index.js']);
    expect(TRIAL_ENTRY_MODULES.wants).toEqual(['src/trials/keywants.js']); // the keyed spots' wants, a lazy file per place
    expect(WANTS_GZIP_CEILING_KB).toBe(8);
    expect(areaSizeProblems({ wants: 8.1 }, WANTS_GZIP_CEILING_KB)[0]).toMatch(/wants.*8\.1 kB/);
    expect(areaSizeProblems({ trials: 25.1 }, TRIAL_GZIP_CEILING_KB)[0]).toMatch(/trials.*25\.1 kB/);
    expect(areaSizeProblems({ trials: 4.2 }, TRIAL_GZIP_CEILING_KB)).toEqual([]);
  });
  it('names src/trials/index.js when start-up imports it statically, or when it is missing', () => {
    const bad = { ...trialM, 'index.html': { ...trialM['index.html'], imports: [...trialM['index.html'].imports, 'src/trials/index.js'] } };
    expect(lazyProblems(bad, TRIAL_ENTRY_MODULES)[0]).toMatch(/src\/trials\/index\.js/);
    expect(lazyProblems(M, TRIAL_ENTRY_MODULES)[0]).toMatch(/src\/trials\/index\.js/);
  });
});

describe('the walk extras chunk guard', () => {
  const walkM = { ...M, 'src/game/walkextras.js': { file: 'assets/walkextras.js', isDynamicEntry: true, imports: ['_three.js'] }, 'src/game/walkscene.js': { file: 'assets/walkscene.js', isDynamicEntry: true }, 'src/game/walklive.js': { file: 'assets/walklive.js', isDynamicEntry: true }, 'src/game/walkcombat.js': { file: 'assets/walkcombat.js', isDynamicEntry: true }, 'src/game/walkscenery.js': { file: 'assets/walkscenery.js', isDynamicEntry: true }, 'src/game/walksocial.js': { file: 'assets/walksocial.js', isDynamicEntry: true }, 'src/game/walkrival.js': { file: 'assets/walkrival.js', isDynamicEntry: true }, 'src/game/walkcore.js': { file: 'assets/walkcore.js', isDynamicEntry: true } };
  it('a walk-extras chunk that is lazy passes, with its own 30 kB ceiling', () => {
    expect(lazyProblems(walkM, WALK_ENTRY_MODULES)).toEqual([]);
    expect(WALK_GZIP_CEILING_KB).toBe(30);
  });
  it('names the module when start-up imports it statically', () => {
    const bad = { ...walkM, 'index.html': { ...walkM['index.html'], imports: [...walkM['index.html'].imports, 'src/game/walkextras.js'] } };
    expect(lazyProblems(bad, WALK_ENTRY_MODULES)[0]).toMatch(/src\/game\/walkextras\.js/);
  });
  it('guards the scene and live chunks too', () => {
    for (const mod of ['src/game/walkscene.js', 'src/game/walklive.js', 'src/game/walkcombat.js', 'src/game/walkscenery.js', 'src/game/walksocial.js', 'src/game/walkrival.js', 'src/game/walkcore.js']) {
      const bad = { ...walkM, 'index.html': { ...walkM['index.html'], imports: [...walkM['index.html'].imports, mod] } };
      expect(lazyProblems(bad, WALK_ENTRY_MODULES).join('\n')).toContain(mod);
    }
  });
});

describe('the role quests\' two downloads', () => {
  const entries = { ...Object.fromEntries(Object.values(STORY_ENTRY_MODULES).flat().map((m) => [m, { file: `assets/${m}`, isDynamicEntry: true }])),
    'src/rolequest/index.js': { file: 'assets/runner.js', isDynamicEntry: true, imports: ['_shared.js'] }, 'src/rolequest/seniordeeds.js': { file: 'assets/senior.js', isDynamicEntry: true, imports: ['_shared.js', '_routes.js'] },
    '_shared.js': { file: 'assets/shared.js' }, '_routes.js': { file: 'assets/routes.js' } };
  it('the runner counts all of its files; the senior deeds count only what they add to it', () => {
    const out = storyDownloads({ ...M, ...entries });
    expect(out['story-rolequest']).toEqual(['assets/runner.js', 'assets/shared.js']);
    expect(out['story-rolequest-senior']).toEqual(['assets/senior.js', 'assets/routes.js']);
    expect(STORY_GZIP_CEILING_KB).toBe(30);
  });
});

describe('the layout profile stays tiny', () => {
  it('src/profile.js and src/profilevalues.js are under 1.5 kB gzipped together (as written, comments and all)', async () => {
    const { readFileSync } = await import('node:fs');
    const { gzipSync } = await import('node:zlib');
    const src = ['../src/profile.js', '../src/profilevalues.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
    expect(gzipSync(src).length).toBeLessThanOrEqual(1500);
  });
  it('src/profile.js imports nothing', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readSource('src/profile.js')).not.toMatch(/^\s*import\b/m);
  });
});
