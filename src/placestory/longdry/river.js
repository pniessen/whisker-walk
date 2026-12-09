// The Long Dry's River chapter (docs/superpowers/plans/2026-12-05-long-dry.md, M4). The reeds are straw and the mud is showing:
// two old cats wait by the stepping stones (with the mentor, when this is her prologue), a heron is at the last fish across the
// deep water, and she runs it off and touches the flat-tailed print it was standing by. That is the clan's trust and the clue.
// She gets across by swimming (Sea Legs) or dry-pawed: the stepping stones, or the long way by the log bridge. Nothing but trust
// and the clue is saved: a walk left half way starts the chapter again. Cat stats only make it easier (Courage: the heron
// goes from further off; Agility: a slower run will do).
import { createChapter, createLadder, createClue, createWay } from './core.js';
import { createDryLook } from './water.js';
import { createActor } from './actors.js';
import { TERRITORIES, trustBit } from './rules.js';
import { riverWords } from './riverwords.js';
import { buildCeremony } from './ceremony.js';
import { heron, fish, print } from './riverprops.js';
import { canSwim } from '../../player.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */

// Every water drawn low. No bank is wider than the water's shallows, so all of the mud can be walked on (a cat with no Sea Legs
// is held at the shallows' inner line); each stops where another water begins.
const WIDE = 1.1; // (the rivers and the lake are shallow for 1.2 m)
const NARROW = 0.9; // (the pools for 1 m)
const BANKS = /** @type {readonly import('./water.js').Bank[]} */ (Object.freeze([
  { id: 'river-west', edge: 'minZ', from: -90, to: 14, width: WIDE },
  { id: 'river-west', edge: 'maxZ', from: -90, to: 14, width: WIDE },
  { id: 'river-bend', edge: 'minX', from: -29, to: -14, width: WIDE },
  { id: 'river-bend', edge: 'maxX', from: -34, to: -14, width: WIDE },
  { id: 'river-east', edge: 'minZ', from: 19, to: 50, width: WIDE },
  { id: 'river-east', edge: 'maxZ', from: 14, to: 38, width: WIDE },
  { id: 'lake', edge: 'maxZ', from: 28, to: 50, width: WIDE },
  { id: 'lake', edge: 'minX', from: -50, to: -35.5, width: WIDE },
  { id: 'pond', from: -0.4, to: 3.54, width: NARROW }, // (its north side opens into the river)
  ...['pool-1', 'pool-2', 'pool-3', 'pool-west', 'pool-south'].map((id) => ({ id, width: NARROW })),
]));

const STRAW = 0xc9a861;

// The low water, and the reed beds gone straw-brown with it.
function look(/** @type {StoryHost} */ host) {
  const mud = createDryLook(host, BANKS);
  const reeds = /** @type {{ material?: { color?: import('three').Color } } | undefined} */ (/** @type {unknown} */ (host.scene.getObjectByName('reeds')));
  const colour = reeds?.material?.color;
  const green = colour?.getHex() ?? 0;
  const show = (/** @type {boolean} */ on) => { mud.show(on); colour?.setHex(on ? STRAW : green); };
  show(true);
  return { show };
}

// The old cats wait where the sandy path ends, at the stepping stones' near bank.
const ELDERS = Object.freeze([{ x: 26.4, z: -6.4 }, { x: 29.7, z: -6.2 }]);
const MENTOR = Object.freeze({ x: 25.6, z: -4.6 });
const SILVER = Object.freeze({ base: 0x8d99a6, belly: 0xdde3e8, accent: 0x5d6874 });
const FAWN = Object.freeze({ base: 0xa89070, belly: 0xe0d2ba, accent: 0x70583c });
const TABBY = Object.freeze({ base: 0x6a6f78, belly: 0xc3c8cf, accent: 0x3c4048 });
// Across the deep water: the heron on the lake's shore, the fish off it, the print in the mud beside where it stood.
const HERON = Object.freeze({ x: 39, z: -33.3 });
const FISH = Object.freeze({ x: 39.5, z: -37 });
const PRINT = Object.freeze({ x: 39.2, z: -34.5 });
const STONES = Object.freeze({ x: 28, near: -6.5, far: -17.5 }); // either end of the stepping stones
// from where the walk starts to the old cats: west along the sandy path, then the fork's right-hand branch to its end
const WAY = Object.freeze([[28, 40], [34, 8], [28, -4]].map(([x, z]) => Object.freeze({ x, z })));
const TALK_R = 2.4;
const SURFACE = 0.03; // the lake's height over its ground
const FISH_SCENT = 0xbfe6ff;
const SCARE_R = 3.2;
const RUN = 2; // m/s toward it that counts as running
const BOLD = 2.4; // this near and not running: it stays put

const dist = (/** @type {Point} */ a, /** @type {Point} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// Where the spots lead next: straight at it, or by the stepping stones for a cat who keeps her paws dry.
function nextStep(/** @type {Point} */ cat, /** @type {boolean} */ swimmer) {
  const across = cat.z < -14 && cat.x > 19; // (over river-east, or round by the north bank)
  if (swimmer || across || cat.z < -34) return HERON;
  if (Math.abs(cat.x - STONES.x) < 1 && cat.z < STONES.near + 1.5) return { x: STONES.x, z: STONES.far };
  return { x: STONES.x, z: STONES.near };
}

/** @param {StoryHost} host @param {import('./rules.js').Due} due */
function build(host, due) {
  if (!host.scene.getObjectByName('water:river-east')) return null;
  const words = riverWords();
  const prologue = due.kind === 'prologue';
  const lines = prologue ? words.prologue() : words.visit();
  const walk = /** @type {{ audio?: { meow?: (volume?: number, pitch?: number) => void, findChime?: () => void }, reducedMotion?: boolean }} */ (/** @type {unknown} */ (host.walk));
  const stars = /** @type {{ courage?: number, agility?: number }} */ (host.cat?.userData?.stars ?? {});
  const scareR = SCARE_R + 0.6 * ((stars.courage ?? 1) - 1);
  const run = RUN - 0.2 * ((stars.agility ?? 1) - 1);
  const swimmer = canSwim(host.progression.state);

  const old = [SILVER, FAWN].map((coat, i) => createActor(host, { name: `longdry:old${i + 1}`, coat, scale: 0.86, ...ELDERS[i] }));
  const mentor = prologue ? createActor(host, { name: 'longdry:mentor', coat: TABBY, scale: 0.95, ...MENTOR }) : null;
  const all = mentor ? [...old, mentor] : old;

  const bird = heron();
  bird.group.position.set(HERON.x, host.ground.y(HERON.x, HERON.z), HERON.z);
  bird.group.rotation.y = -0.7; // (side on to the way she comes, watching the water)
  host.add(bird.group);
  const shoal = fish();
  shoal.group.position.set(FISH.x, host.ground.y(FISH.x, FISH.z) + SURFACE, FISH.z);
  host.add(shoal.group);
  const mark = print();
  const clue = createClue(host, { territory: 'river', mesh: mark, ...PRINT, reach: 0.95 });
  const kept = !mark.visible;
  mark.visible = false;

  let stage = /** @type {'meet' | 'go' | 'flying' | 'print' | 'done'} */ ('meet');
  let said = 0, clock = 0, sinceScent = 99, sinceCall = 6, flight = 0, creeps = 0, was = Infinity, close = false, warned = false, shown = true;
  const ladder = createLadder({ ears: 12, steps: 20, scent: 28 });
  const still = () => !!(walk.reducedMotion || host.reducedMotion);

  const way = createWay([{ x: host.cat.position.x, z: host.cat.position.z }, ...WAY]);
  const reach = 6;

  const call = (volume = 0.6) => walk.audio?.meow?.(volume, 0.75);
  const scent = (/** @type {Point} */ from, /** @type {Point} */ to, every = 2.2) => {
    if (sinceScent < every) return;
    sinceScent = 0;
    const trail = /** @type {{ scent?: { trailTo?: (from: Point, to: Point, opts: object) => unknown } }} */ (/** @type {unknown} */ (host.session)).scent;
    trail?.trailTo?.(from, to, { maxDist: 7, steps: 6, life: 3.5, peak: 0.9, color: FISH_SCENT, rand: host.rng });
  };
  const nearCats = (/** @type {Point} */ cat) => all.some((a) => dist(a.group.position, cat) < TALK_R);

  function meet(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const level = ladder.update(dt);
    const far = dist(old[0].group.position, cat);
    if (far < 9 || level >= 1) for (const a of all) a.face(cat);
    if (sinceCall > 8 && far < 70 && said === 0) { sinceCall = 0; call(Math.max(0.2, 1 - far / 70)); } // (heard from where the walk starts)
    const guide = mentor ?? old[0];
    const post = mentor ? MENTOR : ELDERS[0];
    if (level >= 2 && said === 0 && far > TALK_R && dist(guide.group.position, post) < 2.5) guide.walkTo(cat, 1.4, dt);
    if (said === 0 && far > 6) scent(cat, way.pointAt(way.along(cat) + reach), 3); // (pale spots from the first step: the card's words alone do not do it)
    if (!warned && said === 0 && dist(cat, HERON) < 8) { warned = true; host.say(words.early()); }
  }

  function takeOff() {
    stage = 'flying';
    bird.group.userData.flying = true;
    walk.audio?.meow?.(0.4, 1.6);
  }

  // Running at it sends it off. Creeping does not, until she has tried it a few times: then any step near will do.
  function chase(/** @type {number} */ dt, /** @type {Point} */ cat) {
    for (const a of old) a.face(cat);
    scent(cat, nextStep(cat, swimmer), 2.5);
    const d = dist(cat, HERON);
    const closing = dt > 0 ? (was - d) / dt : 0;
    was = d;
    if (d < scareR && Number.isFinite(closing) && (closing >= run || (creeps >= 3 && closing > 0))) { takeOff(); return; }
    if (d < BOLD && !close) {
      close = true;
      creeps += 1;
      if (creeps < 3) host.say(words.stays());
      else takeOff();
    } else if (d > scareR) close = false;
  }

  function fly(/** @type {number} */ dt) {
    flight += dt;
    bird.wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * Math.sin(flight * 11) * 0.7; });
    bird.group.position.y += dt * 2.4;
    bird.group.position.z -= dt * 4.5;
    bird.group.rotation.y = 0;
    if (flight < (still() ? 0 : 2.6)) return;
    bird.group.visible = false;
    host.say(words.flies());
    walk.audio?.findChime?.();
    if (kept) { finish(); return; }
    stage = 'print';
    sinceScent = 99;
    mark.visible = true;
    host.say(words.print());
  }

  function finish() {
    stage = 'done';
    host.say(words.trust('river'));
    // (paid after the lines, so the award does not take the screen from the clue)
    host.part(trustBit('river'), words.award(), prologue ? { step: 1, slot: [0, TERRITORIES.indexOf('river') + 1] } : {});
  }

  function find(/** @type {Point} */ cat) {
    scent(cat, PRINT, 3);
    if (clue.near(cat) && clue.take()) {
      host.say(words.clue());
      finish();
    }
  }

  const gone = () => stage === 'print' || stage === 'done';
  const show = (/** @type {boolean} */ on) => {
    if (on === shown) return;
    shown = on;
    for (const a of all) a.group.visible = on;
    bird.group.visible = on && !gone();
    shoal.group.visible = on;
    mark.visible = on && stage === 'print';
  };

  return {
    over: () => stage === 'done',
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {import('three').Vector3} */ cat) {
      show(true);
      clock += dt; sinceScent += dt; sinceCall += dt;
      if (stage === 'meet') meet(dt, cat);
      else if (stage === 'go') chase(dt, cat);
      else if (stage === 'flying') fly(dt);
      else if (stage === 'print') find(cat);
      if (!still()) {
        shoal.leap(clock);
        if (stage === 'meet' || stage === 'go') bird.neck.rotation.x = -(Math.max(0, Math.sin(clock * 1.3)) ** 6) * 1.6; // (a stab at the water)
      }
      for (const a of all) a.animate(dt);
    },
    // what the open step wants of her, for the cue marks (?cues=1)
    cue() {
      const old0 = old[0].group.position;
      if (stage === 'meet') return { key: 'meet', goal: old0, caller: old0, n: said };
      if (stage === 'go' || stage === 'flying') return { key: 'go', goal: nextStep(host.cat.position, swimmer) };
      return stage === 'print' ? { key: 'print', goal: PRINT, take: [PRINT] } : null;
    },
    soFar() {
      if (stage === 'meet') return said ? [words.nowListen()] : null;
      if (stage === 'print') return [words.nowPrint()];
      return stage === 'done' ? null : [words.nowChase()];
    },
    prompt: (/** @type {import('three').Vector3} */ cat) => (stage === 'meet' && nearCats(cat) ? (said ? words.listen() : words.look()) : null),
    interact() {
      if (stage !== 'meet' || !nearCats(host.cat.position)) return;
      if (prologue && said === 0) host.setSlot(0, TERRITORIES.indexOf('river') + 1); // the home is fixed as the story starts
      call(0.8);
      host.say(lines[said]);
      said += 1;
      if (said === lines.length) {
        stage = 'go';
        sinceScent = 99;
        host.say(swimmer ? words.swim() : words.stones());
      }
    },
    meow(/** @type {import('three').Vector3} */ cat) {
      if (stage === 'meet' && dist(old[0].group.position, cat) < 70) call();
      if (stage === 'go' && dist(old[0].group.position, cat) < 40) { call(); sinceScent = 99; host.say(words.cheer()); }
    },
    paused: () => show(false),
  };
}

export const story = createChapter('river', build, look, undefined, { ceremony: buildCeremony });
