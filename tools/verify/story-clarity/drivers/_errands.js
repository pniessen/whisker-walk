// The six errands (src/errands/), each in two places, and the daily tallies. A walk with the jobs switch on (errands come with it).
// The start spots are the game's own (errands/spots.js); the errand's own state (session.errands.<kind>) is what says a step counted.
import { ERRAND_SPOTS } from '../../../../src/errands/spots.js';

const WORDS = {
  race: 'A flag: touch it, run through the hoops in order, against the clock',
  lend: 'Someone needs a small kindness (the quest marker and paw prints show the way; no words until the end)',
  hop: 'A chalk mark: five hoops over climbs and leaps, the next one glowing',
  sniff: 'A faint scent mark: a trail of pale prints leads to something hidden',
  stalk: 'A patch of long grass: creep up on the prey',
  brave: 'A paw mark by something frightening: reach the far mark',
};

// one small move per frame of the game, so the game reads her speed as creeping (travel()'s coarser moves read as a rush)
function creep(h, to, speed = 1) {
  const w = h.win(), from = { ...h.at }, d = h.dist(from, to);
  return new Promise((resolve) => {
    let t0 = null;
    const move = (t) => {
      t0 ??= t;
      const k = Math.min(1, (((t - t0) / 1000) * speed) / (d || 1));
      h.put({ x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k }, to);
      if (k < 1) w.requestAnimationFrame(move); else { h.at = { x: to.x, z: to.z }; resolve(); }
    };
    w.requestAnimationFrame(move);
  });
}
const errand = (h, kind) => (kind === 'race' ? h.S().race : h.S().errands?.[kind]);
const flat = (p) => ({ x: p.x, z: p.z });

async function begin(h, place, kind) {
  await h.load({ place, url: '/?jobs=1' });
  await h.explore();
  const first = await h.arrive();
  await h.until(() => h.S().errands, 'the errands');
  if (!errand(h, kind)) throw new Error(`no ${kind} errand in ${place}`);
  return first;
}
const idle = (h, kind) => errand(h, kind).state === 'idle';

// the first step of every errand: from where she arrived, see the mark and walk onto it
function startStep(h, place, kind, spot, title) {
  const from = { ...h.at };
  const d = h.dist(from, spot);
  return h.step({
    title, kind: 'start', intent: WORDS[kind], cue: spot,
    // she stops short first (the pre picture shows the mark), then steps onto it
    at: h.shortOf(spot, from, Math.min(3.2, Math.max(2.8, d))), face: spot,
    act: async () => { await h.travel([h.at, spot], 2.5); h.put(spot, h.cat.position); },
    check: () => !idle(h, kind),
  });
}

async function* done(h, kind) {
  await h.sleep(1500);
  yield h.shot('finish', 'bottom', `after the end · errand state: ${errand(h, kind).state}`);
}

const KINDS = {
  async *race(h, place) {
    const spot = ERRAND_SPOTS[place].race;
    yield* startStep(h, place, 'race', spot, 'touch the flag');
    const rings = errand(h, 'race').rings.map(flat);
    const n = rings.length;
    for (let i = 0; i < n; i++) {
      const to = rings[i];
      const run = async () => { await h.travel([h.at, to], 4); h.put(to, { x: to.x * 2 - h.at.x, z: to.z * 2 - h.at.z }, false); };
      if (i === 0 || i === 1 || i === n - 1) {
        yield* h.step({
          title: `hoop ${i + 1} of ${n}`, kind: 'run', intent: i === n - 1 ? 'Through the last hoop: the race is done' : 'Run through the glowing hoop', cue: to,
          go: async () => { await h.travel([h.at, h.shortOf(to, h.at, 3)], 4); h.put(h.at, to); await h.sleep(500); },
          act: run, check: () => errand(h, 'race').state === 'done' || errand(h, 'race').currentRing > i + 1,
        });
      } else { await run(); await h.sleep(400); }
    }
    yield* done(h, 'race');
  },
  async *hop(h, place) {
    const spot = ERRAND_SPOTS[place].hop;
    yield* startStep(h, place, 'hop', spot, 'touch the chalk mark');
    const hoops = errand(h, 'hop').hoops;
    const n = hoops.length;
    for (let i = 0; i < n; i++) {
      const hp = hoops[i], on = { x: hp.x, z: hp.z, y: hp.foot + 0.05 };
      // (placed at the hoop's height: the jump itself is not filmed)
      const hit = async () => {
        const past = { x: hp.x * 2 - h.at.x, z: hp.z * 2 - h.at.z };
        for (let k = 0; k < 20; k++) { h.put(on, past, false); h.S().perched = { x: on.x, y: on.y, z: on.z, r: 0.6, h: on.y }; await h.sleep(30); } // (held there: a hoop in the open air has nothing under it)
        h.at = on;
      };
      const by = h.shortOf(hp, h.at, 2.6);
      delete by.y;
      if (i === 0 || i === 1 || i === n - 1) {
        yield* h.step({ title: `hoop ${i + 1} of ${n}`, kind: 'jump', intent: 'Jump through the glowing hoop', cue: hp, at: by, face: hp, act: hit, check: () => errand(h, 'hop').state === 'done' || errand(h, 'hop').at() > i });
      } else { await hit(); await h.sleep(400); }
    }
    yield* done(h, 'hop');
  },
  async *lend(h, place) {
    const spot = ERRAND_SPOTS[place].lend;
    const e = errand(h, 'lend');
    h.note(`lend a paw here dealt the deed "${e.deed}"`);
    // where the friend is now: the marker is over what is next
    const neighbour = () => flat(h.S().critters.list.filter((c) => c.type === 'villager')[1].group.position);
    const villager = () => { const c = h.S().critters.list.filter((x) => x.type === 'villager')[1]; const p = (c.figure ?? c.group).getWorldPosition(h.cat.position.clone()); return { x: p.x, z: p.z }; };
    const friend = () => (spot.who === 'neighbor' ? villager() ?? neighbour() : spot.to);
    if (e.deed === 'greet') {
      const from = { ...h.at };
      let trusted = false;
      const watch = setInterval(() => { trusted ||= e.state === 'done'; }, 100);
      yield* h.step({ title: 'sit gently by the stray', kind: 'greet', intent: 'Stay close and gentle until it trusts her; rushing starts it again', cue: spot, at: h.shortOf(spot, from, 4), face: spot, act: () => creep(h, h.shortOf(spot, from, 1.8), 1), after: 100, check: () => trusted || e.state !== 'idle' });
      yield* h.step({ title: 'stay until it trusts her', kind: 'wait', intent: 'It ends with a heart and one line', cue: spot, act: () => h.until(() => trusted, 'trust', 8000).catch(() => {}), after: 200, check: () => trusted });
      clearInterval(watch);
    } else if (e.deed === 'fetch') {
      const who = friend();
      yield* h.step({ title: 'go up to the one under the marker', kind: 'ask', intent: WORDS.lend, cue: who, at: h.shortOf(who, h.at, 4), face: who, act: async () => { await h.travel([h.at, h.shortOf(friend(), h.at, 1.4)], 1.5); await h.sleep(500); }, check: () => e.stage !== 'idle' });
      yield* h.step({ title: 'find what they lost', kind: 'find', intent: 'The marker and paw prints lead to the lost thing', cue: spot, go: async () => { const mid = h.shortOf(spot, h.at, 3); await h.travel([h.at, mid], 6); h.put(h.at, spot); await h.sleep(800); }, act: async () => { await h.travel([h.at, spot], 2); await h.sleep(500); }, check: () => e.stage === 'carry' || e.stage === 'done' });
      yield* h.step({ title: 'bring it back', kind: 'carry', intent: 'Carry it back to the one who lost it', cue: friend(), go: async () => { await h.travel([h.at, h.shortOf(friend(), h.at, 4)], 6); h.put(h.at, friend()); await h.sleep(800); }, act: async () => { await h.travel([h.at, h.shortOf(friend(), h.at, 1.4)], 2); await h.sleep(600); }, check: () => e.stage === 'done' });
    } else {
      yield* startStep(h, place, 'lend', spot, 'touch the parcel');
      yield* h.step({ title: 'carry it to the one waiting', kind: 'carry', intent: 'Take it to the one under the marker', cue: friend(), go: async () => { await h.travel([h.at, h.shortOf(friend(), h.at, 4)], 6); h.put(h.at, friend()); await h.sleep(800); }, act: async () => { await h.travel([h.at, h.shortOf(friend(), h.at, 1.4)], 2); await h.sleep(600); }, check: () => e.stage === 'done' });
    }
    yield* done(h, 'lend');
  },
  async *sniff(h, place) {
    const spot = ERRAND_SPOTS[place].sniff;
    yield* startStep(h, place, 'sniff', spot, 'touch the scent mark');
    const e = errand(h, 'sniff');
    const target = e.target();
    const trail = [flat(spot), ...e.trail().map(flat)];
    const half = trail.slice(0, Math.max(2, Math.ceil(trail.length / 2)));
    yield* h.step({ title: 'follow the prints', kind: 'follow', intent: 'Only the prints near her show', cue: half[Math.min(4, half.length - 1)], act: () => h.travel([h.at, ...half.slice(1)], 3), check: () => e.state === 'running' });
    const rest = trail.slice(half.length);
    yield* h.step({ title: 'reach the hidden thing', kind: 'find', intent: 'At the end the thing shows', cue: rest[Math.min(3, rest.length - 1)] ?? target, go: async () => { const way = [h.at, ...rest, target]; await h.travel(way, 3, { shortBy: 2.4 }); h.put(h.at, target); await h.sleep(800); }, act: async () => { await h.travel([h.at, h.shortOf(target, h.at, 0.8)], 1.5); await h.sleep(400); }, check: () => e.state === 'done' });
    yield* done(h, 'sniff');
  },
  async *stalk(h, place) {
    const spot = ERRAND_SPOTS[place].stalk;
    const home = spot.to;
    yield* startStep(h, place, 'stalk', spot, 'touch the long grass');
    const e = errand(h, 'stalk');
    yield* h.step({
      title: `creep up on the ${spot.prey}`, kind: 'sneak', intent: 'Creeping lets her close; rushing sends it scurrying', cue: home,
      at: h.shortOf(home, spot, 4.5), face: home,
      act: async () => { await creep(h, h.shortOf(home, h.at, 1.1), 0.6); await h.sleep(500); },
      check: () => e.state === 'done',
    });
    if (e.state !== 'done') h.note(`stalk: she ended ${h.dist(h.cat.position, e.prey().position).toFixed(1)} m from the prey, which was in mode ${e.mode()} (${h.dist(e.prey().position, home).toFixed(1)} m from its patch)`);
    yield* done(h, 'stalk');
  },
  async *brave(h, place) {
    const spot = ERRAND_SPOTS[place].brave;
    yield* startStep(h, place, 'brave', spot, 'touch the paw mark');
    const e = errand(h, 'brave');
    const far = spot.to;
    yield* h.step({ title: `reach the far mark (${spot.look})`, kind: 'dare', intent: spot.look === 'dog' ? 'A glint past the yard dog; it barks as she goes by' : 'A glint across a dark place; the dark closes in', cue: far, at: h.shortOf(far, spot, 3.5), face: far, act: async () => { await h.travel([h.at, h.shortOf(far, h.at, 0.8)], 1.8); await h.sleep(300); }, check: () => e.state === 'done' });
    yield* done(h, 'brave');
  },
};

export function errandDriver(kind, place) {
  return {
    id: `errand-${kind}-${place}`, place, title: `Errand: ${kind} (${place})`, premise: WORDS[kind],
    async *run(h) {
      yield await begin(h, place, kind);
      yield* KINDS[kind](h, place);
    },
  };
}
