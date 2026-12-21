// Sunreed's story, "The Grain Watch" (the place story host, docs/story-host.md; rules.js has the four stages). It is a lazy chunk beside the place, reached only in Sunreed (?sunreed=1 for now).
// THE RULES (design sections 2 and 6): nobody is chased, hunted, lost or hurried; a missed day costs nothing (the saved step is all there is, and a walk that ends mid-way starts that stage again). The animals never speak:
// they hum, point, ring and nod. The mice are neighbours, the cat never touches them, and they get a basket of grain of their own, never the stores'. No tomb, no god, no writing, nothing to climb at the monuments.
// The life (src/world/sunreedlife.js) owns Mishmish and the mice; the story only asks it to stand the three mice where it says (setFamily). Saves only through the host (step, flags, one slot). No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { sunreedCue } from './cue.js';
import { readState, slotsOf, stageOf, FLAG } from './rules.js';
import { MAT, MAT_REACH, TRAIL, NEST, NEST_REACH, NEST_MICE, REEDS_AT, HOME, HOME_REACH, HOME_MICE, BASKET, LOOKOUT, LOOKOUT_REACH, LAMPS, FOLLOW } from './layout.js';
import { POSTCARD_LINES } from './postcard.js';
import { grainHeap, wetNest, reedBundle, grainBasket, lamp } from './props.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

export const LINES = Object.freeze({
  sit: 'You sit beside Mishmish, and she hums. A sack by the stores has a hole, and spilled grain leads away along the bank.',
  nest: 'The trail ends at a little reed nest, soaked through. A mother mouse and two little ones sit up and look at you.',
  reedsTaken: 'Dry reeds from the jetty. Mishmish nods: take them to the grain yard.',
  reeds: 'The dry reeds make a snug corner, with a basket of grain of their own. The mice sit up and point their noses at you.',
  follow: 'The mice come with you, one behind the other. If you stop, they wait.',
  home: 'The mouse family hops into the dry corner. Everyone has supper.',
  hum: 'Mishmish hums.',
  tuck: 'Into the dry corner they go.',
  lamps: 'You sit with Mishmish at the wall, and the lamps light up. The watch is kept. We look from here.',
});
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const LAG_POINTS = Object.freeze([2, 4, 6]); // how many breadcrumbs behind her each mouse trails (FOLLOW.gaps in metres at about 0.4 m a crumb)
const CRUMB = 0.4;

/** @param {StoryHost} host */
export function start(host) {
  let st = readState(host.record());
  const { session } = host;
  const walk = /** @type {{ audio?: { trill?: (v: number) => void, chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const life = () => /** @type {{ setFamily?: (spots: readonly { x: number, z: number, yaw: number }[] | null) => void } | null | undefined} */ (/** @type {{ areaLife?: unknown }} */ (/** @type {unknown} */ (session)).areaLife);

  function save() {
    host.setFlags(st.flags);
    slotsOf(st).forEach((v, i) => host.setSlot(i, v));
  }
  function complete(/** @type {number} */ n, /** @type {number} */ flag, /** @type {string} */ line) {
    st = { ...st, step: n, flags: st.flags | flag };
    save();
    host.advance(n);
    if (n === 4) host.finish('the grain watch');
    walk.audio?.chime?.();
    host.say(line);
  }
  const put = (/** @type {import('three').Object3D} */ o, /** @type {Pt} */ p, up = 0.02) => { o.position.set(p.x, gy(p) + up, p.z); return o; };

  // the story's own scenery: the spilled grain (once the sack is found), the wet nest (until the family is home), the dry corner's reeds and basket, the lamps
  const grain = TRAIL.flatMap((a, i) => {
    const b = TRAIL[i + 1];
    if (!b) return [];
    const n = Math.max(1, Math.floor(dist(a, b) / 3));
    return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }));
  }).map((p) => put(host.add(grainHeap()), p));
  const nest = put(host.add(wetNest()), NEST);
  const dryReeds = put(host.add(reedBundle()), HOME);
  const basket = put(host.add(grainBasket()), BASKET);
  const lamps = LAMPS.map((p) => put(host.add(lamp()), p, 0));
  const setLamps = (/** @type {boolean} */ on) => lamps.forEach((l) => l.userData.setLit(on));
  const show = () => {
    grain.forEach((g) => { g.visible = st.step >= 1; });
    nest.visible = st.step >= 1 && !st.home;
    dryReeds.visible = st.step >= 3;
    basket.visible = st.step >= 3;
    lamps.forEach((l) => { l.visible = st.step >= 3; });
  };
  const layReeds = () => host.addItem({ id: 'reeds', kind: 'ribbon', label: 'a bundle of dry reeds', mesh: reedBundle(), x: REEDS_AT.x, z: REEDS_AT.z });
  const spotsAt = (/** @type {readonly Pt[]} */ ps, yaw = 0) => ps.map((p) => ({ x: p.x, z: p.z, yaw }));

  // the family: by the wet nest from the trail's end, then following her (stage 4), then home
  let leading = false;
  /** @type {Pt[]} */ let crumbs = [];
  /** @type {{ x: number, z: number, yaw: number, at: number }[]} */ let mice = [];
  const placeFamily = () => {
    if (st.home) life()?.setFamily?.(spotsAt(HOME_MICE, 2.4));
    else if (st.step >= 1 && !leading) life()?.setFamily?.(spotsAt(NEST_MICE, 1.2));
    else if (st.step < 1) life()?.setFamily?.(null);
  };
  function startLeading() {
    leading = true;
    crumbs = [{ x: host.cat.position.x, z: host.cat.position.z }];
    mice = NEST_MICE.map((p) => ({ x: p.x, z: p.z, yaw: 0, at: 0 }));
    host.say(LINES.follow);
    walk.audio?.trill?.(1);
  }
  function lead(/** @type {number} */ d, /** @type {Pt} */ p) {
    const last = crumbs[crumbs.length - 1];
    if (dist(last, p) >= CRUMB) { crumbs.push({ x: p.x, z: p.z }); if (crumbs.length > 600) { crumbs.shift(); mice.forEach((m) => { m.at = Math.max(0, m.at - 1); }); } }
    mice.forEach((m, i) => {
      const limit = crumbs.length - 1 - LAG_POINTS[i]; // the crumb this mouse may walk to: never closer than its place behind her
      let step = FOLLOW.speed * d;
      while (step > 0 && m.at <= limit) {
        const c = crumbs[m.at], dx = c.x - m.x, dz = c.z - m.z, len = Math.hypot(dx, dz);
        if (len > 0.001) m.yaw = Math.atan2(dx, dz);
        if (len <= step) { m.x = c.x; m.z = c.z; step -= len; m.at++; } else { m.x += (dx / len) * step; m.z += (dz / len) * step; step = 0; }
      }
    });
    life()?.setFamily?.(mice.map((m) => ({ x: m.x, z: m.z, yaw: m.yaw })));
    if (dist(p, HOME) < HOME_REACH + 1.5 && mice.every((m) => dist(m, HOME) < FOLLOW.home)) {
      leading = false;
      st = { ...st, home: true };
      save();
      placeFamily();
      show();
      say('success', { x: HOME.x, y: gy(HOME) + 0.6, z: HOME.z });
      host.say(LINES.home);
      walk.audio?.chime?.();
    }
  }

  show();
  placeFamily();
  setLamps(st.step === 4);
  if (stageOf(st.step) === 3) layReeds();

  /** Candidates for the press: the story's own things only. */
  function act(/** @type {Pt} */ p) {
    const stage = stageOf(st.step), held = host.holding();
    if (stage === 1 && dist(p, MAT) <= MAT_REACH) {
      return { text: 'E — sit beside Mishmish', run() {
        say('look', { x: MAT.x, y: gy(MAT) + 0.6, z: MAT.z }, { line: LINES.hum });
        complete(1, FLAG.SIT, LINES.sit);
        show();
        placeFamily();
      } };
    }
    if (stage === 3 && held === 'reeds' && dist(p, HOME) <= HOME_REACH) {
      return { text: 'E — lay the reeds in the dry corner', run() {
        host.removeItem('reeds');
        say('give', { x: HOME.x, y: gy(HOME) + 0.5, z: HOME.z }, { line: LINES.tuck });
        complete(3, FLAG.REEDS, LINES.reeds);
        show();
      } };
    }
    if (stage === 4 && st.home && dist(p, LOOKOUT) <= LOOKOUT_REACH) {
      return { text: 'E — sit with Mishmish and look', run() {
        setLamps(true);
        say('success', { x: LOOKOUT.x, y: gy(LOOKOUT) + 0.8, z: LOOKOUT.z }, { line: LINES.hum });
        complete(4, FLAG.LAMPS, LINES.lamps);
        host.say(POSTCARD_LINES[0]);
        host.say(POSTCARD_LINES[1]);
        show();
      } };
    }
    return null;
  }
  let reedsSaid = false;
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  return {
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      const d = Math.min(Math.max(dt, 0), 0.25);
      const stage = stageOf(st.step);
      if (stage === 2 && dist(p, NEST) <= NEST_REACH) {
        say('look', { x: NEST.x, y: gy(NEST) + 0.4, z: NEST.z });
        complete(2, FLAG.NEST, LINES.nest);
        layReeds();
        show();
        placeFamily();
      } else if (stage === 3 && host.holding() === 'reeds' && !reedsSaid) {
        reedsSaid = true;
        host.say(LINES.reedsTaken);
      } else if (stage === 4 && !st.home) {
        if (!leading && dist(p, NEST) <= NEST_REACH) startLeading();
        if (leading) lead(d, p);
      }
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    cue: () => sunreedCue(st, { holding: host.holding(), leading }),
    interact() { lastAct?.run(); lastAct = null; },
    paused() {},
    dispose() { life()?.setFamily?.(null); },
    get state() { return st; },
  };
}

export const story = { start };
