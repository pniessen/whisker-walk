import './helpers/jobtools.js';
// Cat two (a second pad) does one carry job in each of the new worlds, from the asker's call to the end: pick the thing up under its light, bring it back, and the job pays once.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { couchWalk, sameDice } from './helpers/couchwalk.js';
import { areas, fakeDocument } from './helpers/walkharness.js';
import { bus } from '../src/events.js';
import { makeDom, watchedNote } from './helpers/joblive.js';
import { startJob } from '../src/jobs/live.js';
import { RECIPES as PC } from '../src/jobs/places/piratecove.js';
import { RECIPES as CH } from '../src/jobs/places/castlehill.js';
import { RECIPES as NM } from '../src/jobs/places/nightmarket.js';

const WORLDS = [['piratecove', PC, 'piratecove-kite'], ['castlehill', CH, 'castlehill-flag'], ['nightmarket', NM, 'nightmarket-parcel']];
const pays = [];
bus.on('discovery', (e) => pays.push(e.type));
let c = null, dice = null;
beforeEach(() => { pays.length = 0; dice = sameDice(); globalThis.document = fakeDocument(); globalThis.innerWidth = 1920; globalThis.innerHeight = 1080; });
afterEach(() => { c?.end(); c = null; dice(); delete globalThis.document; delete globalThis.innerWidth; delete globalThis.innerHeight; });

describe('a new world job by cat two alone', () => {
  it.each(WORLDS)('%s: %s', async (place, recipes, id) => {
    await areas.ensureAll([place]);
    c = await couchWalk(place, { save: (p) => { p.state.unlocked.areas.push(place); } });
    const row = recipes.find((r) => r.id === id);
    const asker = row.cast[0].at, thing = row.steps[1].itemAt;
    const s = c.session;
    s.cat.scale.setScalar(1);
    c.go(0, { x: asker.x + 40, z: asker.z + 40 }); // cat one waits far away
    const dom = makeDom(), watch = watchedNote();
    s.job = startJob({ recipe: row, hudRoot: dom.hudRoot, note: watch.note, session: s, hud: c.hud, camera: c.camera, scene: s.scene, player: c.player, audio: new Proxy({}, { get: () => () => {} }), log: c.log, progression: c.progression,
      ground: s.ground, reducedMotion: false });
    dom.restore();
    const index = () => s.job?.run?.index;
    c.frame(1);
    c.go(1, { x: asker.x + 1, z: asker.z }, 4);
    c.press(1);
    c.frame(2);
    expect(index(), 'the call is answered').toBeGreaterThanOrEqual(1);
    c.go(1, { x: thing.x + 0.4, z: thing.z }, 1);
    c.press(1);
    c.frame(0.5);
    expect(c.handle.finds.mouth.held, 'the thing is in cat two\'s mouth').toBeTruthy();
    c.go(1, { x: asker.x + 0.5, z: asker.z }, 4);
    c.frame(3);
    expect(pays.filter((t) => t === 'placejob').length, 'paid once').toBe(1);
    expect(watch.errors?.length ?? 0).toBe(0);
  }, 60_000);
});
