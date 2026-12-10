import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

// Secret tunnels (docs/superpowers/specs/2026-12-07-teleport-doors-design.md, owner decisions 2026-12-06), behind ?tunnels=1:
// the table and where the ends stand, the looks' budgets, plugged until both places are hers, the animal's cue, the prompt,
// the words in both sets, the room, the journal ids and the one journal line, and the map's marks and shortcut. The whole walk
// through is test/tunnel.walk.test.js.

const { teleKit } = await import('./helpers/tele.js');
const { setTele } = await import('../src/teleflag.js');
const { setTunnels, tunnelsOn } = await import('../src/tunnelflag.js');
const { GATEWAY_ENDS, GATE_REACH, GATE_PREFETCH_REACH } = await import('../src/gateways.js');
const { CATALOG, createProgression, JOURNAL_TYPES } = await import('../src/progression.js');
const { memStorage } = await import('./helpers/walkharness.js');
const { phrase } = await import('../src/clanphrases.js');
const { withOffWords, bannedIn } = await import('./helpers/offwords.js');
const { isWalkableAt } = await import('../src/player.js');
const { floodFrom } = await import('./helpers/flood.js');
const { GOLD_MICE } = await import('../src/goldmice.js');
const { setGrow } = await import('../src/grow.js');
const { TUNNEL_PAIRS } = await import('../src/tunnelpairs.js');
const { TUNNEL_IDS, tunnelsFound } = await import('../src/tunnelfound.js');
const { renderJournalHtml } = await import('../src/journal.js');
const T = await import('../src/teleport.js');
const X = await import('../src/tunnel.js');
const UI = await import('../src/tunnelui.js');
const { buildTunnelEnd, TUNNEL_BUDGET, TUNNEL_LOOKS, buildCueAnimal, ANIMAL_KINDS, cuePose, CUE_MS } = await import('../src/world/tunnelend.js');

await teleKit();
const { TUNNEL_ENDS, tunnelEnds, tunnelStatus, tunnelPlan, tunnelPrompt, cueFrame, recordTrip, tunnelRoom, drawTunnels } = X;
const ALL = Object.values(TUNNEL_ENDS).flat();

beforeEach(() => { setTele(true); setTunnels(true); });
afterEach(() => { setTele(null); setTunnels(null); });

const saveWith = (...areas) => {
  const p = createProgression(memStorage());
  p.setTutorialFirst('done');
  for (const a of areas) p.state.unlocked.areas.push(a);
  return p;
};

describe('the table', () => {
  it('is four pairs, each two ends that name each other, one end to a place, under its own cap', () => {
    expect(TUNNEL_PAIRS.map((p) => [p.a, p.b])).toEqual([['river', 'seaside'], ['pines', 'farm'], ['moor', 'lighthouse'], ['gorge', 'park']]);
    expect(ALL).toHaveLength(8);
    expect(TUNNEL_PAIRS.length).toBeLessThanOrEqual(X.TUNNEL_PAIR_CAP);
    expect(Object.keys(TUNNEL_ENDS).sort()).toEqual(TUNNEL_PAIRS.flatMap((p) => [p.a, p.b]).sort());
    for (const [areaId, ends] of Object.entries(TUNNEL_ENDS)) {
      expect(ends).toHaveLength(1);
      const e = ends[0];
      expect(e.id).toBe(`tn-${areaId}`);
      const twin = ALL.find((t) => t.id === e.twin);
      expect(twin.twin, e.id).toBe(e.id);
      expect(twin.to, e.id).toBe(areaId);
      expect(e.to).toBe(Object.keys(TUNNEL_ENDS).find((k) => TUNNEL_ENDS[k][0] === twin));
      expect(e.pair).toBe(twin.pair);
      expect(TUNNEL_LOOKS).toContain(e.look);
      expect(ANIMAL_KINDS).toContain(e.animal);
    }
  });
  it('never joins neighbours (an edge gateway is already there) and never sits in the gates\' table', () => {
    for (const e of ALL) {
      const host = Object.keys(TUNNEL_ENDS).find((k) => TUNNEL_ENDS[k][0] === e);
      expect((GATEWAY_ENDS[host] ?? []).map((g) => g.to), e.id).not.toContain(e.to);
      expect(Object.values(T.TELE_ENDS).flat().map((g) => g.id)).not.toContain(e.id);
    }
  });
  it('is nothing without ?tunnels=1', () => {
    setTunnels(false);
    expect(tunnelsOn()).toBe(false);
    expect(tunnelEnds('park')).toEqual([]);
    expect(T.roomLook.ends('park').every((e) => !e.id.startsWith('tn-'))).toBe(true);
    expect(T.planFor('tn-park')).toBeNull();
    setTunnels(true);
    expect(tunnelEnds('park')).toHaveLength(1);
  });
  it('a plan goes to the twin\'s arrival spot, 3.6 m out in front of it', () => {
    const plan = tunnelPlan('tn-gorge');
    expect(plan.from).toBe('gorge');
    expect(plan.to).toBe('park');
    const twin = TUNNEL_ENDS.park[0];
    expect(Math.hypot(plan.arrive.x - twin.x, plan.arrive.z - twin.z)).toBeCloseTo(3.6, 9);
    expect(T.planFor('tn-gorge')).toEqual(plan);
    expect(tunnelPlan('nope')).toBeNull();
  });
});

describe('where the ends stand', () => {
  setGrow(false);
  const mods = { river: 'river', seaside: 'seaside', pines: 'pines', farm: 'farm', moor: 'moor', lighthouse: 'lighthouse', gorge: 'gorge', park: 'park' };
  const built = {};
  const load = async (id) => {
    if (built[id]) return built[id];
    const m = await import(`../src/world/${mods[id]}.js`);
    const area = m.build(new THREE.Scene(), {});
    const spawn = m.SPAWN ?? m.LIGHTHOUSE_SPAWN;
    return (built[id] = { area, spawn, flood: floodFrom(area, spawn, (x, z) => isWalkableAt(area, x, z)) });
  };
  for (const e of ALL) {
    const id = Object.keys(TUNNEL_ENDS).find((k) => TUNNEL_ENDS[k][0] === e);
    it(`${e.id}: open ground clear of every collider and thing, reached on foot, and her landing spot is open too`, async () => {
      const { area, spawn, flood } = await load(id);
      for (const c of area.colliders) expect(Math.hypot(c.x - e.x, c.z - e.z) - (c.r ?? 0), `collider (${c.x}, ${c.z})`).toBeGreaterThanOrEqual(3.5);
      const things = [...(area.pois ?? []), ...(area.collectibles ?? []), ...(area.scenics ?? []), ...(area.perches ?? []), ...(GOLD_MICE[id] ?? []), spawn];
      for (const t of things) expect(Math.hypot(t.x - e.x, t.z - e.z), `thing at (${t.x}, ${t.z})`).toBeGreaterThanOrEqual(6);
      expect(isWalkableAt(area, e.x, e.z)).toBe(true);
      expect(flood.reaches(e.x, e.z)).toBe(true);
      for (let a = 0; a < 16; a++) for (const r of [1, 2, 3]) expect(isWalkableAt(area, e.x + Math.cos(a * Math.PI / 8) * r, e.z + Math.sin(a * Math.PI / 8) * r), `ring ${a} at ${r} m`).toBe(true);
      // she can stand within reach (reached on foot)
      let near = 0;
      for (let dx = -GATE_REACH; dx <= GATE_REACH; dx += 0.1) for (let dz = -GATE_REACH; dz <= GATE_REACH; dz += 0.1) if (Math.hypot(dx, dz) <= GATE_REACH - 0.05 && isWalkableAt(area, e.x + dx, e.z + dz) && flood.reaches(e.x + dx, e.z + dz)) near++;
      expect(near).toBeGreaterThan(50);
      // the landing spot: open, reached on foot, out of reach of the end (no sooner in than asked), within the prefetch's warm-up
      const land = e.arrive;
      expect(isWalkableAt(area, land.x, land.z)).toBe(true);
      expect(flood.reaches(land.x, land.z)).toBe(true);
      expect(Math.hypot(land.x - e.x, land.z - e.z)).toBeGreaterThan(GATE_REACH + 1);
      expect(GATE_PREFETCH_REACH).toBeGreaterThan(Math.hypot(land.x - e.x, land.z - e.z));
      expect(Math.hypot(spawn.x - e.x, spawn.z - e.z)).toBeLessThan(45);
    }, 60000);
  }
});

describe('the looks', () => {
  for (const look of TUNNEL_LOOKS) {
    for (const awake of [true, false]) {
      it(`${look}${awake ? '' : ' (plugged)'}: at most ${TUNNEL_BUDGET.meshes} meshes and ${TUNNEL_BUDGET.triangles} triangles, nothing transparent`, () => {
        const g = buildTunnelEnd({ id: 't', x: 0, z: 0, faces: 'north', look, to: 'seaside' }, { awake });
        let meshes = 0; let tris = 0;
        g.traverse((o) => {
          if (!o.isMesh) return;
          meshes++;
          tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
          expect(o.material.transparent, o.name).toBe(false);
        });
        expect(meshes).toBeLessThanOrEqual(TUNNEL_BUDGET.meshes);
        expect(tris).toBeLessThanOrEqual(TUNNEL_BUDGET.triangles);
        expect(g.userData.awake).toBe(awake);
        if (!awake) expect(meshes).toBe(1); // a plugged end draws no motes
      });
    }
  }
  it('each of the six animals is one small mesh', () => {
    for (const k of ANIMAL_KINDS) {
      const rig = buildCueAnimal(k);
      let meshes = 0; let tris = 0;
      rig.traverse((o) => { if (o.isMesh) { meshes++; tris += o.geometry.attributes.position.count / 3; } });
      expect(meshes, k).toBe(1);
      expect(tris, k).toBeLessThan(150);
      expect(rig.visible).toBe(false);
    }
  });
  it('the animal pops out, looks, ducks back, and is over; reduced motion just shows it, still', () => {
    expect(cuePose(-1)).toBeNull();
    expect(cuePose(0).out).toBe(0);
    expect(cuePose(800).out).toBe(1);
    expect(cuePose(1400).out).toBe(1);
    expect(cuePose(2400).out).toBeGreaterThan(0);
    expect(cuePose(2400).out).toBeLessThan(1);
    expect(cuePose(CUE_MS)).toBeNull();
    expect(cuePose(100, true)).toEqual({ out: 1, turn: 0 });
  });
  it('an end draws its solid parts as colliders, a plugged one too', () => {
    const scene = new THREE.Scene();
    const state = saveWith('river').state; // (Seaside is not hers: plugged)
    const cols = drawTunnels(scene, 'river', state, undefined);
    expect(cols.length).toBeGreaterThan(0);
    const g = scene.children.find((o) => o.name === 'tunnelend');
    expect(g.userData.awake).toBe(false);
  });
});

describe('plugged until both places are hers', () => {
  const E = TUNNEL_ENDS.gorge[0];
  it('plugged with neither, with one; go with both', () => {
    expect(tunnelStatus(E, saveWith().state, CATALOG).kind).toBe('plugged');
    expect(tunnelStatus(E, saveWith('park').state, CATALOG).kind).toBe('plugged');
    expect(tunnelStatus(E, saveWith('gorge').state, CATALOG).kind).toBe('plugged');
    const both = tunnelStatus(E, saveWith('park', 'gorge').state, CATALOG);
    expect(both.kind).toBe('go');
    expect(both.to).toBe('park');
    expect(both.known).toBe(false);
  });
  it('known once the pair\'s journal page counts a trip', () => {
    const p = saveWith('park', 'gorge');
    p.state.journal.tngorgepark = 1;
    expect(tunnelStatus(E, p.state, CATALOG).known).toBe(true);
  });
  it('a couch of two waits where a place is not couch-ready', async () => {
    const p = saveWith('park', 'gorge');
    expect(tunnelStatus(E, p.state, CATALOG, { couch: true }).kind).toBe('go'); // (every place is couch-ready today)
    await teleKit({ coopReady: (id) => id !== 'gorge' });
    try { expect(tunnelStatus(E, p.state, CATALOG, { couch: true }).kind).toBe('coop'); } finally { await teleKit(); }
  });
});

describe('the cue and the prompt', () => {
  const E = TUNNEL_ENDS.park[0];
  const mk = (...owned) => {
    const p = saveWith(...owned);
    const scene = new THREE.Scene();
    drawTunnels(scene, 'park', p.state, undefined);
    return { p, scene, s: { areaId: 'park' }, rig: scene.getObjectByName('tunnelCueRig') };
  };
  it('the animal comes out once per walk when she is within 10 m, and only an awake, unfound end has one', () => {
    const { p, s, rig } = mk('gorge', 'park');
    expect(rig).toBeTruthy();
    cueFrame(s, { x: E.x + 12, z: E.z }, p.state, 0);
    expect(rig.visible).toBe(false);
    cueFrame(s, { x: E.x + 9, z: E.z }, p.state, 1000);
    expect(rig.visible).toBe(true);
    cueFrame(s, { x: E.x + 30, z: E.z }, p.state, 1000 + 900);
    expect(rig.visible).toBe(true); // (it finishes its cue)
    cueFrame(s, { x: E.x + 30, z: E.z }, p.state, 1000 + CUE_MS + 1);
    expect(rig.visible).toBe(false);
    cueFrame(s, { x: E.x + 5, z: E.z }, p.state, 20000);
    expect(rig.visible).toBe(false); // once per walk
    cueFrame({ areaId: 'park' }, { x: E.x + 5, z: E.z }, p.state, 30000);
    expect(rig.visible).toBe(true); // the next walk again
    p.state.journal.tngorgepark = 1;
    cueFrame({ areaId: 'park' }, { x: E.x + 5, z: E.z }, p.state, 40000);
    expect(rig.visible).toBe(false); // found: no more
  });
  it('a plugged end has no animal', () => {
    const { rig } = mk('park');
    expect(rig).toBeUndefined();
  });
  it('the pill: "Crawl in" as a gate prompt with its own card; a guest reads the sign; plugged says nothing', () => {
    const { p, s } = mk('gorge', 'park');
    const prefetched = [];
    const at = { x: E.x + 0.5, z: E.z };
    const pr = tunnelPrompt(s, at, p.state, false, (a) => prefetched.push(a), true, true);
    expect(pr.text).toBe(`E — ${phrase('tunnel.pill')}`);
    expect(pr.prompt.kind).toBe('gate');
    expect(pr.prompt.data.end.id).toBe('tn-park');
    expect(pr.prompt.data.status.kind).toBe('go');
    expect(prefetched).toEqual(['gorge']);
    expect(pr.prompt.data.card([])).toContain('Crawl in? You don’t know where it goes');
    p.state.journal.tngorgepark = 1;
    const known = tunnelPrompt(s, at, p.state, false, () => {}, true, true);
    expect(known.prompt.data.card([])).toContain('Crawl through to');
    const guest = tunnelPrompt(s, at, p.state, true, () => {}, true, false);
    expect(guest.prompt.kind).toBe('gate-info');
    expect(guest.text).toContain('This way to');
    expect(tunnelPrompt(s, at, p.state, false, () => {}, false, true)).toBeNull(); // (something else is prompting)
    expect(tunnelPrompt(s, { x: E.x + 8, z: E.z }, p.state, false, () => {}, true, true)).toBeNull(); // too far
    const plugged = saveWith('park').state;
    expect(tunnelPrompt(s, at, plugged, false, () => {}, true, true)).toBeNull();
  });
  it('the teleport chunk\'s prompt hands it on', () => {
    const { p, s } = mk('gorge', 'park');
    const pr = T.prompt(s, { x: E.x + 0.5, z: E.z }, p.state, false, () => {}, true, true);
    expect(pr.prompt.data.end.id).toBe('tn-park');
  });
});

describe('the find is written once, and pays once ever', () => {
  it('a trip counts on the pair\'s page, the first ever pays 12 paws, the second trip and the other pair pay nothing', () => {
    const p = saveWith('park', 'gorge', 'moor', 'lighthouse');
    const before = p.state.points;
    const plan = tunnelPlan('tn-gorge');
    expect(recordTrip(p, plan)).toBe(true);
    expect(p.state.journal.tngorgepark).toBe(1);
    expect(p.state.points).toBe(before + X.TUNNEL_FIRST_PAWS);
    recordTrip(p, tunnelPlan('tn-park'));
    expect(p.state.journal.tngorgepark).toBe(2);
    recordTrip(p, tunnelPlan('tn-moor'));
    expect(p.state.journal.tnmoorlight).toBe(1);
    expect(p.state.points).toBe(before + 12);
  });
  it('a guest carried through to a place that is not hers finds nothing', () => {
    const p = saveWith('park');
    const before = p.state.points;
    expect(recordTrip(p, tunnelPlan('tn-park'))).toBe(false);
    expect(p.state.journal.tngorgepark ?? 0).toBe(0);
    expect(p.state.points).toBe(before);
  });
});

describe('the words', () => {
  it('say the same in both sets except the first question, and carry no series word', () => {
    const ids = Object.keys(UI.LINES);
    const read = () => Object.fromEntries(ids.map((id) => [id, phrase(id, 'the Seaside')]));
    const clan = read();
    const everyday = withOffWords(read);
    for (const id of ids) {
      if (id === 'tunnel.first') expect(everyday[id]).not.toBe(clan[id]);
      else expect(everyday[id], id).toBe(clan[id]);
      expect(bannedIn(everyday[id]), id).toBeNull();
    }
    expect(everyday['tunnel.pill']).toBe('Crawl in');
    expect(everyday['tunnel.first']).toBe('Crawl in? You don’t know where it goes!');
    expect(everyday['tunnel.go']).toBe('Crawl through to the Seaside?');
    expect(everyday['tunnel.guest']).toBe('This way to the Seaside.');
    withOffWords(() => {
      expect(bannedIn(UI.cardHtml({ name: 'The Seaside' }))).toBeNull();
      expect(bannedIn(UI.cardHtml({ name: 'The Seaside', known: true }))).toBeNull();
      expect(bannedIn(UI.crawlHtml({}))).toBeNull();
    });
  });
  it('the card is the crossing card\'s (the buttons by id), the crawl is 1 s, 0.4 s under reduced motion, and says nothing', () => {
    const html = UI.cardHtml({ name: 'The Seaside' });
    expect(html).toContain('id="btn-cross-yes"');
    expect(html).toContain('id="btn-cross-no"');
    expect(UI.crawlMs(false)).toBe(1000);
    expect(UI.crawlMs(true)).toBe(400);
    expect(UI.crawlHtml({})).toContain('aria-hidden="true"');
    expect(UI.crawlHtml({ calm: true })).toContain('calm');
    const w = X.tunnelWalkOn('tn-gorge', saveWith('park', 'gorge').state, false);
    expect(w.line).toBeNull(); // no toast: she is standing in another place, and that is the message
    expect(w.ms).toBe(1000);
    expect(w.twin).toBe('tn-park');
    expect(w.suitLine).toBeNull();
    expect(T.walkOn('tn-gorge', saveWith('park', 'gorge').state).line).toBeNull();
  });
});

describe('the room comes along', () => {
  it('a room\'s walk-on sees the tunnel ends of its place, and the place an id belongs to', () => {
    expect(T.roomLook.ends('gorge').map((e) => e.id)).toContain('tn-gorge');
    expect(T.roomLook.areaOf('tn-park')).toBe('park');
    expect(tunnelRoom.areaOf('tn-park')).toBe('park');
    expect(T.roomLook.areaOf('park-moon')).toBe('park'); // (the gates' ids as before)
    expect(T.roomLook.areaOf('zzz')).toBeNull();
    const h = T.teleHandoff({ via: 'tn-gorge', state: saveWith('park', 'gorge').state, catalog: CATALOG, inRoom: true });
    expect(h.to).toBe('park');
    expect(h.keepRoom).toBe(true);
    expect(h.seedFrom).toBe('tn-gorge');
    expect(h.suit).toBeNull();
  });
});

describe('the journal and the save', () => {
  it('the four ids are journal pages, equal to the pairs\'; the count is the trips', () => {
    expect(TUNNEL_IDS).toEqual(['tnriverseaside', 'tnpinesfarm', 'tnmoorlight', 'tngorgepark']);
    for (const id of TUNNEL_IDS) expect(JOURNAL_TYPES.filter((t) => t === id)).toHaveLength(1);
    expect(tunnelsFound({ tnpinesfarm: 2, tngorgepark: 1, tnmoorlight: 0 })).toBe(2);
    expect(tunnelsFound(null)).toBe(0);
  });
  it('round-trips through the save without a new field', () => {
    const storage = memStorage();
    const p = createProgression(storage);
    p.recordSighting('tngorgepark');
    p.recordSighting('tngorgepark');
    const reloaded = createProgression(storage);
    expect(reloaded.state.journal.tngorgepark).toBe(2);
    expect(Object.keys(reloaded.state)).not.toContain('doors');
    expect(Object.keys(reloaded.state).sort()).toEqual(Object.keys(createProgression(memStorage()).state).sort());
  });
  it('the journal shows one line, only once one is found, and only behind the switch', () => {
    expect(renderJournalHtml({}, 0, 5)).not.toContain('Secret tunnels');
    expect(renderJournalHtml({ tngorgepark: 1 }, 0, 5)).toContain('Secret tunnels: 1 of 4');
    expect(renderJournalHtml({ tngorgepark: 1, tnpinesfarm: 3 }, 0, 5)).toContain('Secret tunnels: 2 of 4');
    setTunnels(false);
    expect(renderJournalHtml({ tngorgepark: 1 }, 0, 5)).not.toContain('Secret tunnels');
  });
});
