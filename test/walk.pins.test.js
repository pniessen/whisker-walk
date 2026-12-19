// Source pins on the walk's and main.js's wiring (docs/test-diet.md, step 6): startWalk and init() need a renderer or a page,
// so the wiring is read as text. What it calls is tested for real elsewhere.
import { describe, expect } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { pinsTable } from './helpers/pins.js';

const walk = () => readSource('src/game/walk.js');
const noLineComments = (s) => s.replace(/\/\/.*$/gm, '');

describe('walk and main.js wiring (source pins)', () => {
  pinsTable('the wiring is as pinned', [
    ['main.js asks for the wide tap on the Board build only', () => {
      expect(readSource('src/main.js')).toMatch(/tapPx: __BOARD__ \? 24 : 10/);
    }],
    ['main.js prefetches through bootPrefetch only (the home screen once downloaded every big place)', () => {
      const main = readSource('src/main.js');
      expect(main).toMatch(/^import \{ bootPrefetch \} from '\.\/bootprefetch\.js';$/m);
      expect(main).toMatch(/bootPrefetch\(areas, progression\.state, CATALOG\)/);
      expect(main).not.toMatch(/^\s*(if \([^\n]*\) )?areas\.(prefetch|ensure|ensureAll)\(/m); // no boot call of its own
    }],
    ['walk.js wires the clan patrol end, and the clan cats know their territory', () => {
      const w = walk();
      expect(w).toMatch(/setClanBuddyEnd\(\(cat, reason, secs\) => endClanPatrol\(session, cat, reason, secs\)\);/);
      const call = w.slice(w.indexOf('createClanCats(scene'), w.indexOf('NO_CLAN_CATS;'));
      expect(call).toMatch(/^\s*areaId,$/m);
      expect(readSource('src/main.js')).toMatch(/endClanPatrol,/);
    }],
    ['the walk end pays nothing for an unfinished patrol', () => {
      const end = readSource('src/game/walkend.js'); // freeWalk, the walk's teardown
      const a = end.indexOf('// Patrol together: a walk-along still going');
      expect(a).toBeGreaterThan(0);
      const slice = end.slice(a, end.indexOf('\n\n', a));
      expect(slice).toContain("type: 'clan-buddy'");
      expect(slice).not.toMatch(/award|endClanPatrol/);
    }],
    ["the walk's teardown frees every texture slot through freeMaterialMaps (review finding A)", () => {
      const src = readSource('src/game/walkend.js');
      expect(src).toMatch(/import \{ freeMaterialMaps \} from '\.\.\/render\/freemaps\.js';/);
      expect(src).toMatch(/freeMaterialMaps\(m\);\s*m\.dispose\(\);/);
    }],
    ['split screen: main.js asks the saved switch only in couch mode', () => {
      expect(readSource('src/main.js')).toContain("splitMode(location.search, couchOn() && settings.get('splitScreen') !== false)");
    }],
    ['Continue after a border crossing opens Change place only when the place was not picked', () => {
      const src = readSource('src/boot/overlayclicks.js'); // the overlay's clicks moved out of init() in main.js (review F)
      const at = src.indexOf("e.target.id === 'btn-summary-continue'");
      const body = src.slice(at, src.indexOf('pullThenNews();', at));
      expect(body).toContain('const c = takeCrossing();');
      expect(body).toContain("homebase.show(c && c.clan && !c.picked ? { sheet: 'places' } : undefined);");
    }],
    ['walk.js tints the lawns at dusk', () => {
      expect(walk()).toContain('tintDuskLawn(');
    }],
    ['the touch buttons and the pad both route through answerChallenge', () => {
      expect(readSource('src/main.js').match(/answerChallenge\(getSession\(\)\?\.clanFight, name\)/g)?.length).toBe(2);
    }],
    ['walkstart makes the greet cue (which sets the HUD) and the frame ticks it', () => {
      expect(readSource('src/game/walkstart.js')).toMatch(/createGreetCue\(session, \{ camera, player, state \}\)/);
      expect(readSource('src/game/walkscene.js')).toMatch(/createGreetCue/);
      expect(readSource('src/boot/walkframe.js')).toMatch(/session\.greetCue\?\.update\(dt\)/);
    }],
    ['knock-overs sit outside the rival slice, with no contact decal', () => {
      const w = walk();
      expect(noLineComments(w)).not.toMatch(/decals\.follow\([^)]*knock/);
      const a = w.indexOf("The rival's border and its patrol");
      const b = w.indexOf('session.rival = {', a);
      expect(a).toBeGreaterThan(0);
      expect(w.slice(a, b)).not.toMatch(/knock/i);
    }],
    ['the walk holds the errands while a story part is on, and the new-skill card while it is played', () => {
      expect(walk()).toContain('session.errands = storyHolds(areaId, state, roomSeed) ? null : jobs.errands(');
      expect(walk()).toContain('createUnlockCelebration(document.body, { held: () => !!sessionStore.get()?.story?.busy(), hudRoot: document.getElementById(\'hud\') })');
    }],
    ['the contact decals are built before the cat joins the scene, and hang on the session', () => {
      const w = walk();
      const built = w.search(/createContactShadows\(scene(, \{ ground \})?\)/);
      expect(built).toBeGreaterThan(-1);
      expect(w.indexOf('scene.add(cat)')).toBeGreaterThan(built);
      expect(w).toMatch(/^\s*decals,\s*$/m);
    }],
    ['the shadow casters are trimmed right after the sweep, only on a rung that asks', () => {
      const src = walk();
      const sweep = src.indexOf('assignShadowCasters(scene);');
      const trim = src.indexOf('if (tier.shadowMinPart > 0) trimShadowCasters(scene, tier.shadowMinPart);');
      expect(sweep).toBeGreaterThan(-1);
      expect(trim).toBeGreaterThan(sweep);
      expect(src.slice(sweep, trim)).not.toContain('create');
    }],
    ['the lite rung gets the empty shadow rig, and every rung keeps the contact decals', () => {
      expect(walk()).toContain('const shadows = tier.shadows === false ? createNoShadows(sun) : createShadowFit(sun, camera, {');
      expect(walk()).toContain('const decals = createContactShadows(scene, { ground });');
    }],
    ['a lost graphics context ends in one guarded reload', () => {
      const loop = readSource('src/boot/frameloop.js'); // the loop and the context-loss handling moved here from init() (review F)
      expect(loop).toContain("canvas.addEventListener('webglcontextlost', (e) => {");
      expect(loop).toContain("canvas.addEventListener('webglcontextrestored',");
      expect(loop).toContain("if (!claimAutoReload(tabStorage, Date.now())) { stopLoop('gl'); return; }");
      expect(readSource('src/main.js')).toContain('listenForErrors(window);');
    }],
    ['the chat wheel shows only on a walk together', () => {
      expect(walk()).toContain('chatWheel.setVisible(!!session.net);');
      expect(walk()).not.toContain('chatWheel.setVisible(true);');
    }],
    ["the Snowville strays' first-meeting lines are not said while a job runs, and are after it", () => {
      const src = readSource('src/world/snowville.js');
      expect(src).toMatch(/jobQuiet\([^]{0,40}on\) \{ hush = !!on/);
      expect(src).toMatch(/if \(!hush\) strayNotes\?\.update/);
    }],
  ]);
});
