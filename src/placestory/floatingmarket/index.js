// A LUNCH FOR GRAN (the Floating Market's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?floatingmarket=1 with the world). Nobody needs real language: the sellers point (their bubble: a mango, a bird,
// herbs, a bowl, flowers, a mat), hum, ring and nod. The three steps in order, any pace, always ending well:
//   1 Carry the fruit seller's mango over the bridge to Gran      2 The noodle seller has no herbs left: a blue bird shows where they lie on the far walk; carry them back      3 Carry the bowl of noodles and the posy to the lunch mat: everyone shares lunch
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing. The hop from boat to boat is a later slice:
// here she walks the planks, the bridge and the far walk, and never goes near the water. It cannot stall: 90 seconds without a step forward and the story takes the next step itself.
// The cast is the life's (src/world/floatingmarketlife.js: the sellers stand where the plan puts them; the story only reads where they are). No random number, no clock (the caller's dt). Reduced motion gives the end states (no bob on the bubble).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, HEAR, REACH, PICK_REACH, SELLERS, AT, MAT, MAT_REACH, CUSHION, beatAfter } from './beats.js';
import { mango, herbs, bowl, posy, lunchMat, cushion, bubble, blueBird, glint } from './props.js';
import { floatingmarketCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ state?: () => { sellers?: Pt[] } }} MarketLife */
/** @typedef {'fruit' | 'herbs' | 'bowl' | 'posy'} Id */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const MESH = { fruit: mango, herbs, bowl, posy };
/** (literal ids, so the phrase scan can see each one used) */
const ITEM_LABEL = { fruit: () => phrase('floatingmarket.item.fruit'), herbs: () => phrase('floatingmarket.item.herbs'), bowl: () => phrase('floatingmarket.item.bowl'), posy: () => phrase('floatingmarket.item.posy') };
const MAT_PROMPT = { bowl: () => phrase('floatingmarket.prompt.bowl'), posy: () => phrase('floatingmarket.prompt.posy') };

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: MarketLife }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sellers = () => { const s = session.areaLife?.state?.().sellers; return s && s.length === 4 ? s : [SELLERS.fruit, SELLERS.noodles, SELLERS.flowers, SELLERS.gran]; };

  // ---- the things in the world ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  const mat = lunchMat();
  mat.group.position.set(MAT.x, gy(MAT), MAT.z);
  host.add(mat.group);
  const warm = cushion();
  warm.group.position.set(CUSHION.x, gy(CUSHION), CUSHION.z);
  host.add(warm.group);
  const bub = bubble();
  host.add(bub.group);
  const shine = glint(); // (turns over the thing she is sent to pick up)
  host.add(shine);
  const bird = blueBird(); // (flies from the noodle seller to the herbs, and hops there until she takes them)
  bird.group.visible = false;
  host.add(bird.group);
  const PERCH = { x: AT.herbs.x + 0.7, z: AT.herbs.z + 0.35 };
  const birdAt = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ k, /** @type {number} */ up) => {
    bird.group.position.set(a.x + (b.x - a.x) * k, gy(b) + up, a.z + (b.z - a.z) * k);
    bird.group.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
  };
  let landed = false;

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.FRUIT);
  let idle = 0, clock = 0, chimed = 0, gone = false;
  const out = { fruit: false, herbs: false, bowl: false, posy: false }; // laid in the world
  const given = { fruit: false, herbs: false, bowl: false, posy: false }; // done
  const progress = () => { idle = 0; };
  const lay = (/** @type {Id} */ id) => {
    if (out[id]) return;
    out[id] = host.addItem({ id, kind: 'ribbon', label: ITEM_LABEL[id](), mesh: MESH[id](), x: AT[id].x, z: AT[id].z, reach: PICK_REACH });
  };
  const take = (/** @type {Id} */ id) => { if (out[id]) host.removeItem(id); out[id] = false; given[id] = true; progress(); };

  function giveFruit() {
    if (given.fruit) return;
    take('fruit');
    mat.stage('fruit', true);
    say('give', at(SELLERS.gran, 1.5), { line: phrase('floatingmarket.story.fruit') });
    walk.audio?.findChime?.();
  }
  function giveHerbs() {
    if (given.herbs) return;
    take('herbs');
    say('give', at(SELLERS.noodles, 1.5), { line: phrase('floatingmarket.story.give') });
    walk.audio?.findChime?.();
  }
  function setOnMat(/** @type {'bowl' | 'posy'} */ id) {
    if (given[id]) return;
    take(id);
    mat.stage(id, true);
    const last = given.bowl && given.posy;
    say(last ? 'success' : 'use', at(MAT, 0.8), { line: (last ? phrase('floatingmarket.story.told') : id === 'bowl' ? phrase('floatingmarket.story.bowl') : phrase('floatingmarket.story.posy')) });
    if (last) { run(2, (k) => warm.glowAt(k)); walk.audio?.findChime?.(); }
  }
  /** @type {{ t: number, dur: number, fn: (k: number) => void }[]} */
  let anims = [];
  /** Runs `fn(k)` for k 0..1 over `dur` seconds (reduced motion: once, at the end). */
  const run = (/** @type {number} */ dur, /** @type {(k: number) => void} */ fn) => { if (reduced) fn(1); else anims.push({ t: 0, dur, fn }); };

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.HERBS) { lay('herbs'); host.say(phrase('floatingmarket.story.herbs')); flyIn(); }
    else if (next === BEAT.LUNCH) { lay('bowl'); lay('posy'); host.say(phrase('floatingmarket.story.lunch')); }
  }
  /** The blue bird flashes from the noodle seller over the water and lands by the herbs (reduced motion: it is there at once). */
  function flyIn() {
    const from = sellers()[1];
    bird.group.visible = true;
    run(3, (k) => {
      birdAt(from, PERCH, k, 0.4 + 3 * Math.sin(Math.PI * k) + 1.6 * (1 - k));
      bird.flap(Math.sin(k * 40));
      if (k >= 1 && !landed) { landed = true; bird.flap(-0.2); host.say(phrase('floatingmarket.story.bird')); }
    });
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.FRUIT) giveFruit();
    else if (beat === BEAT.HERBS) giveHerbs();
    else if (beat === BEAT.LUNCH) setOnMat(!given.bowl ? 'bowl' : 'posy');
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const h = host.holding();
    if (beat === BEAT.FRUIT && h === 'fruit' && dist(p, SELLERS.gran) <= REACH) return { text: phrase('floatingmarket.prompt.fruit'), run: giveFruit };
    if (beat === BEAT.HERBS && h === 'herbs' && dist(p, SELLERS.noodles) <= REACH) return { text: phrase('floatingmarket.prompt.herbs'), run: giveHerbs };
    if (beat === BEAT.LUNCH && (h === 'bowl' || h === 'posy') && !given[h] && dist(p, MAT) <= MAT_REACH) return { text: MAT_PROMPT[h](), run: () => setOnMat(h) };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  /** What she is sent to now, first the one in her mouth: { where, icon }. */
  const wants = () => {
    const h = host.holding();
    if (beat === BEAT.FRUIT) return [h === 'fruit' ? { p: SELLERS.gran, icon: 'fruit' } : { p: AT.fruit, icon: 'fruit' }];
    if (beat === BEAT.HERBS) return [h === 'herbs' ? { p: SELLERS.noodles, icon: 'herbs' } : { p: AT.herbs, icon: 'bird' }];
    if (beat !== BEAT.LUNCH) return [];
    return /** @type {('bowl' | 'posy')[]} */ (['bowl', 'posy']).filter((id) => !given[id]).sort((a, b) => Number(h === b) - Number(h === a)).map((id) => ({ p: h === id ? MAT : AT[id], icon: h === id ? 'mat' : id }));
  };

  host.say(phrase('floatingmarket.story.look'));
  lay('fruit');
  const live = {
    targets: () => wants().map((w) => ({ x: w.p.x, z: w.p.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      for (const a of anims) { a.t += d; a.fn(Math.min(1, a.t / a.dur)); }
      anims = anims.filter((a) => a.t < a.dur);
      const w = wants()[0];
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      if (w && !chimed && dist(p, w.p) <= HEAR) { chimed = 1; walk.audio?.chime?.(); }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, given);
      if (after !== beat) enter(after);
      // the bubble floats over what the sellers point at
      const now = wants()[0];
      bub.show(now ? /** @type {'fruit'} */ (now.icon) : null);
      if (now) { const o = at(now.p, 2.1); bub.group.position.set(o.x, o.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), o.z); }
      // the glint over the thing lying where she is sent (none once it is in her mouth)
      shine.visible = !!now && !host.holding() && beat !== BEAT.TOLD;
      if (now && shine.visible) { const o = at(now.p, 1.1); shine.position.set(o.x, o.y, o.z); if (!reduced) shine.rotation.y = clock * 2.5; }
      // the bird hops by the herbs while they lie there, and is gone once she has them
      if (landed && (beat !== BEAT.HERBS || host.holding() === 'herbs')) { landed = false; bird.hop(0); run(1.5, (k) => { birdAt(PERCH, sellers()[1], k * 0.5, 0.4 + 4 * k); bird.flap(Math.sin(k * 30)); bird.group.visible = k < 1; }); }
      else if (landed && !reduced) { const k = Math.max(0, Math.sin(clock * 3)); bird.hop(0.12 * k); bird.flap(k > 0.6 ? Math.sin(clock * 30) : -0.2); }
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; the sellers only point)
    cue: () => floatingmarketCue({ beat, holding: host.holding(), out, given, sellers: sellers() }),
    dispose() { gone = true; anims = []; if (running.now === live) running.now = null; },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, ...given, out: { ...out }, idle, told: beat === BEAT.TOLD }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
