// The Long Dry, M3: the Gorge chapter (src/placestory/longdry/gorge.js). CliffClan cats across the foot of the climb, the walk
// up the east wall to the Lookout Ledge, the hearing, and the new pond seen far out toward the Moor.
// docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { setLongDryForced } from '../src/longdryflag.js';
import { loadPlaceStory, quietStoryJobs } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { cleanRecord } from '../src/placestory/save.js';
import { trustBit, clueBit, dueOn } from '../src/placestory/longdry/rules.js';
import { gorgeWords } from '../src/placestory/longdry/gorgewords.js';
import { isWalkableAt } from '../src/player.js';
import { ROUND, WAIT, FOOT } from '../src/placestory/longdry/gorgeway.js';
import { floodGorge } from './helpers/gorgeflood.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas, anything } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const T = trustBit('gorge');
const C = clueBit('gorge');
const picked = (mine, placeStories = {}) => ({ clanPick: { mine }, placeStories });
const visitRec = () => rec({ step: 1, flags: trustBit('river'), slot: [2] });
const LEDGE = { x: 4, z: -5 };


describe('the chapter on a real Gorge walk', () => {
  beforeAll(async () => { await areas.ensureAll(['gorge']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ mine = 'river', record = visitRec(), on = true } = {}) => {
    setLongDryForced(on);
    await loadPlaceStory('gorge', false);
    let yaw = 0;
    const player = anything({ viewYaw: () => yaw, setViewYaw: (v) => { yaw = v; } });
    const h = walkHarness({ player, save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push('gorge'); p.setArea('gorge'); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: 'gorge' });
    const session = h.getSession();
    const get = (name) => session.scene.getObjectByName(name);
    const cat = session.cat.position;
    const ground = session.areaData.ground;
    const step = (dt = 0.1) => session.story.update(dt, 0, cat);
    const put = (x, z) => { cat.set(x, ground.y(x, z), z); step(); };
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 2000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        put(cat.x + ((x - cat.x) / d) * s, cat.z + ((z - cat.z) / d) * s);
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; session.story.offer({ cat: session.cat, prompt: null }, (t) => { text = t; }); return text; };
    // can a cat get from the floor onto the Lookout Ledge, past what is solid just now? (a fine flood of leg A's foot)
    const wayUp = () => {
      const key = (i, j) => `${i},${j}`, S = 0.2;
      const seen = new Set(), todo = [[Math.round(-1 / S), Math.round(36 / S)]];
      while (todo.length) {
        const [i, j] = todo.pop();
        if (ground.y(i * S, j * S) > 2) return true;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b = j + dj, x = a * S, z = b * S;
          if (seen.has(key(a, b)) || x < -6 || x > 6 || z > 40 || z < 10) continue;
          if (!ground.canStep(i * S, j * S, x, z) || !isWalkableAt({ colliders: session.areaData.colliders }, x, z)) continue;
          seen.add(key(a, b)); todo.push([a, b]);
        }
      }
      return false;
    };
    const talk = () => { const g = get('longdry:cliff1').position; put(g.x, g.z + 1.6); while (/pass|listen$|wrong/.test(prompt() ?? '')) session.story.interact(); };
    const climb = () => { for (const [x, z] of [[3.9, 32], [3.9, 0], [4.2, -4]]) go(x, z); wait(20); };
    const hear = () => { const e = get('longdry:oldcat').position; go(e.x - 1.4, e.z); expect(prompt()).toBe('E — tell about the water'); session.story.interact(); };
    const look = () => { go(2.9, -6.8); expect(prompt()).toBe('E — look out west'); session.story.interact(); };
    return { h, player, session, get, cat, ground, put, go, wait, step, prompt, wayUp, talk, climb, hear, look, record: () => h.progression.state.placeStories?.longdry };
  };

  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  it('the way round: prints from where she stands, the guide at the south end, and a follower never reaches a dead end', async () => {
    const w = await walk();
    const { session } = w;
    w.step();
    w.talk(); w.session.story.interact();
    const trails = [];
    session.scent = { ...(session.scent ?? {}), trailTo: (from, to) => trails.push({ from: { ...from }, to: { ...to } }) };
    w.put(2, 33);
    w.wait(0.5);
    expect(trails.length).toBeGreaterThan(0); // at once, not after a long wait
    expect(dist(trails[0].from, { x: 2, z: 33 })).toBeLessThan(0.5);
    expect(dist(trails[0].to, ROUND)).toBeLessThan(0.5); // round the south end, not along the lip
    w.wait(8);
    w.put(1.8, 35.4); w.wait(6);
    expect(dist(w.get('longdry:cliff1').position, FOOT)).toBeLessThan(0.6); // she is round it: the guide leads on to the foot
    w.put(2, 33); w.wait(8);
    const guide = w.get('longdry:cliff1').position;
    expect(dist(guide, WAIT)).toBeLessThan(0.6); // it waits at the south end, not up the climb
    // a child who follows the guide, step by step on the real ground: never stuck, and on the climb at last
    const ok = (a, b) => session.areaData.ground.canStep(a.x, a.z, b.x, b.z) && isWalkableAt({ colliders: session.areaData.colliders }, b.x, b.z);
    const at = { x: 2, z: 33 };
    const legs = [WAIT, FOOT, { x: 3.9, z: 32 }];
    for (let i = 0; i < 600 && legs.length; i++) {
      const to = legs[0], d = dist(at, to);
      if (d < 0.15) { legs.shift(); continue; }
      const next = { x: at.x + ((to.x - at.x) / d) * 0.2, z: at.z + ((to.z - at.z) / d) * 0.2 };
      if (!ok(at, next)) break;
      at.x = next.x; at.z = next.z;
    }
    expect(legs, `stuck at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`).toEqual([]);
    // the route the prints take is open too: round the south end, east, then north
    const route = [{ x: 2, z: 33 }, { x: 1.2, z: 34.8 }, ROUND, FOOT, { x: 3.9, z: 32 }];
    for (let i = 0; i + 1 < route.length; i++) {
      const a = { ...route[i] }, b = route[i + 1];
      for (let k = 0; k < 200 && dist(a, b) > 0.1; k++) {
        const d = dist(a, b), n = { x: a.x + ((b.x - a.x) / d) * 0.1, z: a.z + ((b.z - a.z) / d) * 0.1 };
        expect(ok(a, n), `blocked at ${n.x.toFixed(1)}, ${n.z.toFixed(1)}`).toBe(true);
        a.x = n.x; a.z = n.z;
      }
    }
    // the view turns to the waiting guide once, when she has gone well up the lip, and not again
    const yaws = [];
    w.player.setViewYaw = (v) => { yaws.push(v); };
    w.put(1.5, 20); w.wait(1); w.put(1.5, 18); w.wait(1); w.put(1.5, 15); w.wait(1);
    expect(yaws).toHaveLength(1);
    // once she is on the climb the guide goes up ahead again
    w.climb();
    expect(guide.y).toBeCloseTo(4, 1);
  }, 120_000);
});
