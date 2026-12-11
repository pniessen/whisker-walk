// Source pins on the found-outfit wiring (docs/test-diet.md, step 6). The rules and the card are tested by running them in
// foundwiring.test.js and the found* tests.
import { describe, expect } from 'vitest';
import { globSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readSource } from './helpers/readsrc.js';
import { pinsTable } from './helpers/pins.js';

const noComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const read = (...files) => noComments(files.map((f) => readSource(f)).join(''));

describe('found outfits wiring (source pins)', () => {
  pinsTable('the find wiring is as pinned', [
    ['walk.js plans the find from the room or solo seed, never walkRng, and restores and disposes it', () => {
      const w = read('src/game/walk.js');
      expect(w).toMatch(/planFind\(\{[^}]*seed: roomSeed \?\? soloSeed/);
      expect(w).toMatch(/lessonKind: lessonPlan\?\.kind/);
      expect(w).toMatch(/planFind\(\{[^}]*\bisDen\b/);
      expect(w).toContain('restoreFind(session.find, { log })');
      expect(read('src/game/walknet.js')).toContain('session.find.dispose()');
      expect(w.indexOf('session.find = ')).toBeGreaterThan(w.indexOf('assignShadowCasters(scene)'));
    }],
    ["a room walk is planned against the room as it was at the start, with her own key, and drops the find when the room stops agreeing", () => {
      const w = read('src/game/walk.js');
      expect(w).toContain('roomFindRoster(roomAtStart?.roster ?? [], pid)');
      const n = read('src/game/walknet.js');
      const onRoster = n.slice(n.indexOf('net.onRoster((roster) => {'), n.indexOf('net.onState('));
      expect(onRoster).toContain('findsAgreed(roomFindRoster(roster, session.playerId))');
      expect(onRoster).toContain('session.find = NO_FIND');
      expect(w).toContain('onNear: () => audio.findChime?.()');
    }],
    ["main.js routes the find card's buttons, Back and the lock to it", () => {
      const m = read('src/main.js', 'src/boot/overlayclicks.js', 'src/boot/backwiring.js'); // the buttons and Back moved out of init() (review F)
      for (const s of ["'btn-find-wear'", "'btn-find-later'", 'getFindCard: () => findCard', "'find-later'", 'rooms.retrackProfile()']) expect(m).toContain(s);
    }],
    ['main.js hands the card the live shadow trim and the sound switches, and notes a taken find at once', () => {
      const m = read('src/main.js', 'src/boot/walkframe.js', 'src/boot/backwiring.js');
      expect(m).toContain('shadowMinPart: (s) => shadowMinPartNow(s.tier, qualityAdapter.status.rung)');
      expect(m).toMatch(/createFindCard\(\{[\s\S]*?getSound: pauseSound/);
      expect(m).toContain('findCard: !!getSession()?.findCard');
      expect(m).toContain('handleFindArrival(session, arrival, { progression, log, hud, audio, card: findCard })');
      // a find taken is noted into the resume note at once, so a resumed walk never gives a second one
      expect(m).toContain('if (arrival && handleFindArrival(session, arrival, { progression, log, hud, audio, card: findCard })) noteWalk();');
    }],
    ['nothing in the find code throws its own dice or reads the clock', () => {
      const found = globSync('src/cat/found*.js', { cwd: fileURLToPath(new URL('..', import.meta.url)) }).sort(); // the cat-side files too
      expect(found).toEqual(expect.arrayContaining(['src/cat/foundhead.js', 'src/cat/foundface.js', 'src/cat/foundneck.js', 'src/cat/foundbody.js', 'src/cat/foundfeet.js']));
      for (const f of ['src/foundwear/rules.js', 'src/foundwear/live.js', 'src/foundwear/play.js', 'src/foundwear/display.js', 'src/foundwear/spots/index.js', 'src/game/findcard.js', ...found]) {
        expect(read(f), f).not.toMatch(/Math\.random|walkRng|Date\.now|performance\.now/);
      }
    }],
    ['the state message is unchanged by the find (it still carries pos as before)', () => {
      expect(read('src/boot/walkframe.js')).toContain('pos: [session.cat.position.x, session.cat.position.z],');
    }],
  ]);
});
