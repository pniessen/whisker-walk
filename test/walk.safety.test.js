import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';

// Child-safety pass on the walk's co-walk wiring (game/walk.js). startWalk
// needs a renderer, so the wiring is pinned as source; what it calls is tested
// for real in netevents.safety, netsafety and metplayers.

const src = () => readSource('src/game/walk.js');
const net = () => readSource('src/game/walknet.js'); // the walk's room handlers, lifted out of startWalk
const rosterBlock = () => {
  const s = net();
  const a = s.indexOf('net.onRoster((roster) => {');
  return s.slice(a, s.indexOf('net.onState((state) => {', a));
};

describe('walk.js: who is drawn and named', () => {
  it('a hidden visitor is never upserted (not drawn, no name tag, not in the HUD roster)', () => {
    const r = rosterBlock();
    expect(r).toContain('const liveIds = new Set(roster.filter((p) => !blockList.has(p.playerId)).map((p) => p.playerId));');
    expect(r).toContain('if (!liveIds.has(p.playerId)) continue;');
    expect(r.indexOf('if (!liveIds.has(p.playerId)) continue;')).toBeLessThan(r.indexOf('remotes.upsert(p, nowSec())'));
  });
  it('netevents is told who is hidden, through the session', () => {
    expect(net()).toContain('session.isBlocked = (id) => blockList.has(id);');
  });
  it('a cat arriving mid-walk is toasted by its sanitized name, but not the ones there at the start', () => {
    const r = rosterBlock();
    expect(r).toContain("if (!firstSync) hud.toast(`${entry.petName} joined in 🐾`);");
  });
  it('ghosts come only from players this device met', () => {
    expect(readSource('src/game/walkghosts.js')).toContain('const otherIds = metOnly(deviceMetPlayers(), allIds);'); // spawnGhosts lives in walkghosts.js (review F)
  });
});
