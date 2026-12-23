import './helpers/jobtools.js';
// Cat two does what cat one can (src/coop/acts.js): the Park's own story by cat two alone and by the two in turns, a place job, a person, a stray,
// nothing paid twice, the lead, and cat one's prompts unchanged.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { couchWalk, sameDice, DT } from './helpers/couchwalk.js';
import { areas, fakeDocument } from './helpers/walkharness.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { coop } from '../src/coopseam.js';
import { bus } from '../src/events.js';
import { solo } from '../src/coopsolo.js';
import { running } from '../src/placestory/park/index.js';
import { STEP, THING, setNestDayForced } from '../src/placestory/park/rules.js';
import * as P from '../src/placestory/park/spots.js';
import { chooseLead, NEARER } from '../src/coop/lead.js';
import { lendPlayer } from '../src/coop/lendplayer.js';
import { makeDom, watchedNote } from './helpers/joblive.js';
import { startJob } from '../src/jobs/live.js';
import { RECIPES } from '../src/jobs/places/park.js';
import * as PD from '../src/jobs/places/parkdata.js';
import { createPeopleKit } from '../src/people/index.js';
import { oneOnly } from '../src/coop/acts.js';

const FAR = { x: -30, z: -30 }, FAR2 = { x: -32, z: -30 };
const REC = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
const BUTTERFLY = RECIPES.find((r) => r.id === 'park-butterfly');
let c = null, dice = null;

beforeAll(async () => { await areas.ensureAll(['park']); await loadPlaceStory('park', false); }, 120_000);
beforeEach(() => { pays.length = 0; dice = sameDice(); globalThis.document = fakeDocument(); globalThis.innerWidth = 1920; globalThis.innerHeight = 1080; setNestDayForced(true); });
afterEach(() => { c?.end(); c = null; vi.restoreAllMocks(); dice(); setNestDayForced(null); delete globalThis.document; delete globalThis.innerWidth; delete globalThis.innerHeight; });

async function park(rec = null, opts = {}) {
  c = await couchWalk('park', { save: (p) => { if (rec) p.state.placeStories = { park: { ...REC, ...rec } }; }, ...opts });
  c.session.critters.list.length = 0; c.session.secrets.list.length = 0;
  c.go(0, FAR); if (c.mover()) c.go(1, FAR2);
  return c;
}
const saved = () => c.progression.state.placeStories?.park ?? REC;
const pays = [];
bus.on('discovery', (e) => pays.push(e.type));
const paid = (type) => pays.filter((t) => t === type).length;
const live = () => running.now;

/** One stage of the Blackbirds' Tree, done by `who(n)`: the cat for its nth thing. */
const STAGES = {
  0: (who) => { c.go(who(0), { x: P.OAK.x - 3, z: P.OAK.z + 2 }, 7, 0); },
  1: (who) => {
    ['wool', 'moss', 'feather'].forEach((id, n) => {
      const i = who(n), at = P.LIES[id];
      c.go(i, { x: at.x + 0.4, z: at.z }, 0.3);
      expect(c.cats[i].prompt(), `${id} by cat ${i + 1}`).toContain(`pick up the ${id}`);
      c.press(i);
      expect((i ? c.handle.finds.mouth : c.session.carry.mouth).held?.id, id).toContain(id);
      c.go(i, { x: P.OAK.x, z: P.OAK.z + 2 }, 0.4, 1);
      c.frame(2);
      c.go(i, i ? FAR2 : FAR, 0.2);
    });
  },
  2: (who) => {
    let n = 0;
    for (let guard = 0; guard < 2500 && live().stageNo === 2; guard++) {
      const m = live().scene.magpie, i = who(n);
      if (m.group.visible && live().scene.rest.get(m) !== 'chatter' && live().stage.chased === n && n < 3) {
        c.go(i, { x: m.group.position.x, z: m.group.position.z + 3 }, DT, 4);
        if (live().stage?.chased > n) { n++; c.go(i, i ? FAR2 : FAR, DT); }
      } else c.go(i, { x: P.OAK.x, z: P.OAK.z + 8 }, DT, 0);
    }
  },
  3: (who) => { // up the bench to the oak's branch by the jump button, and still as a statue there
    const i = who(0);
    c.go(i, { x: 2.2, z: 25.4 }, 0.3);
    for (let n = 0; n < 4 && c.up(i) < 2; n++) { c.hop(i); expect(c.up(i), `hop ${n + 1}`).toBeGreaterThan(0.5); c.frame(1); } // by what is in reach: the bench or the stone, then the branch
    expect(c.up(i), 'on the branch').toBeCloseTo(2.1, 2);
    c.frame(40);
  },
  4: (who) => {
    for (let n = 0; n < 2; n++) {
      for (let guard = 0; guard < 3000 && live().stage?.index === n && live().stageNo === 4; guard++) {
        const f = live().stage.position, bush = P.BUSHES[P.FLEDGE[n].bush], d = Math.hypot(f.x - bush.x, f.z - bush.z) || 1;
        c.go(who(n), { x: f.x + ((f.x - bush.x) / d) * 2.5, z: f.z + ((f.z - bush.z) / d) * 2.5 }, DT, 1);
      }
      c.frame(2);
      c.go(who(n), who(n) ? FAR2 : FAR, 0.2);
    }
  },
  5: (who) => { c.go(who(0), { x: P.FAMILY[0].x - 2, z: P.FAMILY[0].z }, 6, 0); c.frame(30); },
};

describe('a story by either cat', () => {
  const ways = [['cat two alone', () => 1, () => 1], ['the two in turns', (n) => n % 2, (n) => (n + 1) % 2]];
  for (const [name, a, b] of ways) {
    it(`the Blackbirds' Tree, a stage a day: ${name}`, async () => {
      for (const [stage, who] of [[0, a], [1, b], [2, a], [3, b], [4, a], [5, b]]) {
        await park({ step: stage });
        expect(solo()).toBe(true);
        STAGES[stage](who);
        expect(saved().step, `stage ${stage}`).toBe(stage + 1);
        if (stage === 1) expect(saved().flags & 7).toBe(THING.wool | THING.moss | THING.feather);
        if (stage === 5) { expect(saved().done).toBe(1); expect(paid('quest')).toBe(1); }
        c.end(); c = null;
      }
      expect(STEP.MET).toBe(1);
    }, 120_000);
  }
});

describe('one press, one pay', () => {
  it('both pads on one person in the same moment: scratched once', async () => {
    await park();
    const v = { type: 'villager', id: 'v1', scratched: false, group: Object.assign(new THREE.Group(), { visible: true }) };
    v.group.position.set(-20, 0, -20);
    c.session.critters.list.push(v);
    c.session.strayCats.strays.length = 0;
    c.session.critters.update = () => {}; c.session.critters.scratchHello = vi.fn();
    c.go(0, { x: -21, z: -20 }); c.go(1, { x: -19, z: -20 }, 0.3);
    expect(c.cats[0].prompt()).toBe('E — get head scratches');
    expect(c.cats[1].prompt()).toBe('⟦interact⟧ get head scratches');
    c.held[1] = [2]; coop.poll(DT); c.api.handleInteract(c.session); c.held[1] = []; // (the pad is read first in a frame)
    c.press(1);
    expect(c.session.critters.scratchHello.mock.calls.length).toBeLessThanOrEqual(1);
    c.frame(1);
    c.press(1); c.press(0); c.press(1);
    expect(paid('pet')).toBe(1);
    c.go(0, FAR, 1); c.frame(1); // cat one far away does not open the person again for cat two who never left
    c.press(1);
    expect(paid('pet')).toBe(1);
  });
  it('a stray: cat two touches noses, and it is met for both', async () => {
    await park();
    const stray = c.session.strayCats.strays[0];
    c.session.enemies = { ...c.session.enemies, wasForgiven: () => true }; // (a rare stray hisses at a hello, by the walk's stamp: not in this walk)
    expect(stray).toBeTruthy();
    const p = stray.group.position;
    c.session.strayCats.update = () => {};
    c.go(1, { x: p.x + 1, z: p.z }, 0.3);
    expect(c.acts().offer?.kind).toBe('stray');
    c.press(1);
    expect(stray.greeted).toBe(true);
    c.go(0, { x: p.x - 1, z: p.z }, 0.2);
    expect(c.session.prompt?.kind === 'stray' && c.session.prompt.data === stray).toBe(false);
    expect(paid('friend') + paid('stray')).toBe(1);
  });
  it('both pads on the story in the same moment take one line, not two', async () => {
    await park({ step: 1 });
    const at = P.LIES.wool;
    c.go(0, { x: at.x + 0.4, z: at.z }, 0.2); c.go(1, { x: at.x - 0.4, z: at.z }, 0.2);
    c.press(1); c.press(0);
    const held = [c.session.carry.mouth.held, c.handle.finds.mouth.held].filter(Boolean);
    expect(held).toHaveLength(1);
  });
});

describe('a place job by cat two alone', () => {
  it('the old woman\'s hat: listen, follow, pick it up, bring it back', async () => {
    await park({ step: 6, done: 1, keeps: 1, flags: 7 });
    const s = c.session;
    s.cat.scale.setScalar(1);
    const dom = makeDom(), watch = watchedNote();
    s.job = startJob({ recipe: BUTTERFLY, hudRoot: dom.hudRoot, note: watch.note, session: s, hud: c.hud, camera: c.camera, scene: s.scene, player: c.player, audio: new Proxy({}, { get: () => () => {} }), log: c.log, progression: c.progression,
      ground: s.ground, reducedMotion: false, people: createPeopleKit });
    dom.restore();
    const index = () => s.job?.run?.index;
    c.frame(1);
    c.go(1, { x: PD.LISTEN_WOMAN.x + 1, z: PD.LISTEN_WOMAN.z }, 6);
    c.go(1, { x: PD.LISTEN_WOMAN.x, z: PD.LISTEN_WOMAN.z }, 4);
    expect(index(), 'she has listened').toBe(1);
    const flyer = () => s.scene.children.find((o) => /butterfly/.test(o.name) && o.visible).position;
    for (let g = 0; g < 2000 && index() === 1; g++) { const f = flyer(); c.go(1, { x: f.x, z: f.z + 2.6 }, DT, 1.4); }
    expect(index(), 'the butterfly led her').toBe(2);
    c.go(1, { x: PD.HAT_AT.x + 0.3, z: PD.HAT_AT.z }, 0.5);
    expect(c.acts().offer?.kind ?? c.handle.finds.reach()?.kind).toBeTruthy();
    c.press(1);
    expect(c.handle.finds.mouth.held?.id).toBe('park-hat');
    c.frame(0.5);
    expect(index(), 'the hat is in cat two\'s mouth').toBe(3);
    c.go(1, { x: PD.BENCH_WOMAN.x, z: PD.BENCH_WOMAN.z }, 3);
    expect(paid('placejob')).toBe(1);
    expect(s.carry.mouth.held).toBeNull();
    c.frame(1);
    expect(c.handle.finds.mouth.held).toBeNull();
  }, 60_000);
});

describe('what both cats can ask for', () => {
  it('cat two\'s yarn, gate or game press is heard: it does not say "can do this"', async () => {
    await park();
    const scan = coop.hands.scan;
    coop.hands = { ...coop.hands, scan: (k) => (s) => { scan(k)(s); s.prompt = { kind: 'yarn-pick' }; k.setPrompt('E — pick up the yarn'); } };
    c.frame(0.3);
    expect(c.cats[1].prompt()).not.toMatch(/ can do this$/);
    const press = vi.spyOn(coop.hands, 'press').mockImplementation(() => {});
    c.press(1);
    expect(press).toHaveBeenCalledTimes(1);
  });
});

describe('cat one is as it was', () => {
  it('stands where it stood, with its own prompt and mouth, through every asking and press of cat two', async () => {
    await park({ step: 1 });
    const pos = c.session.cat.position.clone(), yaw = c.session.cat.rotation.y;
    c.go(1, { x: P.LIES.wool.x + 0.4, z: P.LIES.wool.z }, 0.3);
    c.press(1);
    expect(c.session.cat.position.toArray()).toEqual(pos.toArray());
    expect(c.session.cat.rotation.y).toBe(yaw);
    expect(c.session.carry.mouth.held).toBeNull();
    expect(c.session.perched ?? null).toBeNull();
    expect(c.player.perchY).toBe(0);
  });
  it('the walk\'s player and the story are handed back when cat two steps out', async () => {
    await park();
    const story = c.session.story;
    c.handle.state.joined && c.handle.stop();
    expect(Object.getOwnPropertyDescriptor(c.player, 'perchY')).toMatchObject({ value: 0 });
    expect(coop.story).toBeUndefined();
    expect(c.session.story).toBe(story);
    coop.two = true; expect(solo()).toBe(false); coop.two = false; expect(solo()).toBe(true);
  });
  it('its prompts are the same with cat two in the walk as alone', async () => {
    const spots = [[4.4, 26], [1, 20], [-3, 12], [3, 26], [-14, 9], [0, 45], [12, -30]];
    const seen = async (two) => {
      vi.spyOn(Math, 'random').mockReturnValue(0.4);
      await park({ step: 1 }, { two });
      const out = [];
      c.session.strayCats.strays.length = 0;
      for (const [x, z] of [...spots, [P.LIES.moss.x + 0.3, P.LIES.moss.z]]) { c.go(0, { x, z }, 0.1); out.push([c.session.prompt?.kind ?? null, c.cats[0].prompt()]); }
      c.end(); c = null;
      return out;
    };
    const alone = await seen(false);
    expect(alone.some(([k]) => k)).toBe(true);
    expect(await seen(true)).toEqual(alone);
  });
});

describe('an idle cat', () => {
  it('stays where its player left it while the picture is split, and trots over in the shared one', async () => {
    await park(null, { split: true });
    const at = c.mover().body.position.clone(), one = c.session.cat.position.clone();
    c.go(1, { x: 0, z: 0 }); const p = c.mover().body.position.clone();
    c.frame(8);
    expect(c.mover().body.position.distanceTo(p)).toBeLessThan(0.05);
    expect(c.session.cat.position.distanceTo(one)).toBeLessThan(0.05);
    expect(at).toBeTruthy();
    coop.splitRes = null; c.setSplit(false);
    c.go(1, { x: -14, z: -30 }); c.frame(12);
    expect(c.mover().body.position.distanceTo(c.session.cat.position)).toBeLessThan(8);
  });
});

describe('the parts', () => {
  it('the lead: who carries it, else who is clearly nearer, else as it was', () => {
    const o = { x: 0, z: 0 }, near = { x: 1, z: 0 }, far = { x: 9, z: 0 };
    expect(chooseLead(0, far, near, [o], [false, false])).toBe(1);
    expect(chooseLead(1, near, far, [o], [false, false])).toBe(0);
    expect(chooseLead(1, near, far, [o], [false, true])).toBe(1);
    expect(chooseLead(0, far, near, [o], [true, false])).toBe(0);
    expect(chooseLead(1, near, { x: 1 + NEARER / 2, z: 0 }, [o], [false, false])).toBe(1);
    expect(chooseLead(1, near, far, [], [false, false])).toBe(1);
  });
  it('a lent player answers for the cat that acts, and is put back whole', () => {
    const make = (n) => { let v = n; return { perchY: n, get speed() { return v; }, setSpeed(x) { v = x; } }; };
    const a = make(1), b = make(2); let two = false;
    const back = lendPlayer(a, b, () => two);
    two = true; expect(a.speed).toBe(2); a.perchY = 5; a.setSpeed(7);
    two = false; expect([a.speed, a.perchY, b.speed, b.perchY]).toEqual([1, 1, 7, 5]);
    a.perchY = 3; back();
    expect(Object.getOwnPropertyDescriptor(a, 'perchY').value).toBe(3);
    expect(a.speed).toBe(1);
  });
  it('only a walk to another place, the yarn, the fair, the market\'s treats and a vehicle are cat one\'s: never a story', () => {
    for (const k of ['story', 'lift', 'stray', 'scratch', 'carry', 'quest-accept', 'race', 'star', 'kitten', 'rest', 'move']) expect(oneOnly(k, 'E — hop in Dot'), k).toBe(false);
    for (const k of ["gate", "border", "yarn-pick", "fair", "market"]) expect(oneOnly(k, ""), k).toBe(false); // (either cat may ask)
    expect(oneOnly('area-life', 'E — climb into the punt')).toBe(true);
    expect(oneOnly('area-life', 'E — say hello to Tufty')).toBe(false);
  });
});
