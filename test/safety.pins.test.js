// Child-safety, privacy and co-walk (cloud) pins (docs/test-diet.md, step 6). startWalk needs a renderer, so the wiring is
// pinned as source; what it calls is tested for real in netevents.safety, netsafety and metplayers.
import { describe, expect } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { pinsTable } from './helpers/pins.js';

const net = () => readSource('src/game/walknet.js'); // the walk's room handlers, lifted out of startWalk
const rosterBlock = () => {
  const s = net();
  const a = s.indexOf('net.onRoster((roster) => {');
  return s.slice(a, s.indexOf('net.onState((state) => {', a));
};

describe('who is drawn, named and told (source pins)', () => {
  pinsTable('the safety and co-walk wiring is as pinned', [
    ['a hidden visitor is never upserted (not drawn, no name tag, not in the HUD roster)', () => {
      const r = rosterBlock();
      expect(r).toContain('const liveIds = new Set(roster.filter((p) => !blockList.has(p.playerId)).map((p) => p.playerId));');
      expect(r).toContain('if (!liveIds.has(p.playerId)) continue;');
      expect(r.indexOf('if (!liveIds.has(p.playerId)) continue;')).toBeLessThan(r.indexOf('remotes.upsert(p, nowSec())'));
    }],
    ['netevents is told who is hidden, through the session', () => {
      expect(net()).toContain('session.isBlocked = (id) => blockList.has(id);');
    }],
    ['a cat arriving mid-walk is toasted by its sanitized name, but not the ones there at the start', () => {
      expect(rosterBlock()).toContain("if (!firstSync) hud.toast(`${entry.petName} joined in 🐾`);");
    }],
    ['ghosts come only from players this device met', () => {
      expect(readSource('src/game/walkghosts.js')).toContain('const otherIds = metOnly(deviceMetPlayers(), allIds);'); // spawnGhosts
    }],
    ['every room profile carries the together key and every roster sync re-checks it', () => {
      expect(readSource('src/game/rooms.js')).toContain('together: TOGETHER_KEY');
      expect(net()).toContain('session.together = togetherAgreed(roster, session.playerId)');
    }],
    ['the clan branches touch no colony, recordGreet or grudge, and send only clan-buddy', () => {
      const src = readSource('src/game/interacthandle.js');
      const a = src.indexOf("s.prompt.kind === 'clan-greet'");
      expect(a).toBeGreaterThan(0);
      let end = a;
      const re = /\} else if \(s\.prompt\.kind === '([^']+)'/g;
      re.lastIndex = a + 10;
      let m;
      while ((m = re.exec(src))) {
        if (!/^clan-/.test(m[1])) { end = m.index; break; }
      }
      expect(end).toBeGreaterThan(a);
      const slice = src.slice(a, end).replace(/\/\/.*$/gm, '');
      for (const bad of ['colony', 'recordGreet', 'Grudge', 'completeBoop']) expect(slice).not.toContain(bad);
      const sends = [...slice.matchAll(/sendEvent\(\{[^}]*type: '([^']+)'/g)].map((x) => x[1]);
      expect(slice.split('sendEvent').length - 1).toBe(sends.length);
      for (const t of sends) expect(t).toBe('clan-buddy');
    }],
  ]);
});
