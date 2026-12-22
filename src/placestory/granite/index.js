// Granite Valley's story, "One Quiet Nap" (the place story host, docs/story-host.md; rules.js has the four stages). It is a lazy chunk beside the place, reached only in Granite Valley (?granite=1 for now).
// The life (src/world/granitelive.js) owns the latch gag, the pulley and the cast; the story watches them (session.areaLife) and asks the cast to gather on the lookout for the picnic.
// THE RULES (design sections 5 and 6): Bramwell is never scary; the cat never eats the spread (she carries hay and a fish basket, lifts a latch and tugs a rope); the spread and the trout are never in one scene
// (the basket is gone before the picnic is laid, and the cast's trout rest while it is on); wildlife is never fed, and the postcard says so. No Pillar is shown while the glow plays (cue.js).
// Saves only through the host (step, flags, three slots). The picnic is never saved: a walk that ends inside it plays it again. No random number, no clock (the caller's dt).
import { storyAnswers } from '../../answers/index.js';
import { createFallsLife } from '../../world/granitefalls.js';
import { LATCH_GAG } from '../../world/graniteliveplan.js';
import { graniteCue } from './cue.js';
import { readState, slotsOf, stageOf, hayCount, rippleCount, FLAG } from './rules.js';
import { HAY_SPOTS, HAY_BOX, HAY_REACH, RIPPLES, RIPPLE_R, BASKET_AT, SUPPER, SUPPER_REACH, LOOKOUT, LOOKOUT_R, ROPE, ROPE_REACH, CLOTH, PICNIC_SECONDS, NAP_SECONDS } from './layout.js';
import { POSTCARD_LINES } from './postcard.js';
import { hayBundle, fishBasket, rippleRing, picnic } from './props.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */

export const LINES = Object.freeze({
  latch: 'Nib runs off with the jar. Bramwell sighs, then laughs.',
  hay: 'Bramwell lies down on the pillow of hay. "Eep!" says a jay, and he sits up. The pikas giggle, and he pats the nearest one.',
  ripple: 'A ripple! Something is rising in the pool.',
  caught: 'Bramwell caught a trout. Wick wants to borrow it. Take the basket back to the campsite.',
  supper: 'Wick shares the trout with you and Bramwell. Supper for three, with a little hay for Wick.',
  picnic: 'The falls turn orange. Bramwell and the pikas share the jar of spread, and nobody gives any to the deer.',
  nap: 'Bramwell lies down at last, with three pikas on his tummy. One quiet nap.',
  tug: 'You tug the rope, and the basket rolls up.',
  hayIn: 'Into the pikas\' hay box it goes.',
});
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  let st = readState(host.record());
  const { session } = host;
  const walk = /** @type {{ audio?: { trill?: (v: number) => void, chime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const say = storyAnswers(host, walk);
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const life = () => /** @type {{ state?: { gagT: number | null, shows: Record<string, number | null> }, cast?: { gather(m: 'picnic' | 'nap' | null): void }, falls?: { glowing: boolean } } | null | undefined} */ (/** @type {{ areaLife?: unknown }} */ (/** @type {unknown} */ (session)).areaLife);

  function save() {
    host.setFlags(st.flags);
    slotsOf(st).forEach((v, i) => host.setSlot(i, v));
  }
  function complete(/** @type {number} */ n, /** @type {number} */ flag, /** @type {string} */ line) {
    st = { ...st, step: n, flags: st.flags | flag };
    save();
    host.advance(n);
    showRipples(); // (the pool's rings come up the moment stage 3 opens, not at the first one she happens on)
    if (n === 4) host.finish('the nap');
    walk.audio?.chime?.();
    host.say(line);
  }

  // the things she carries (stage 2's bundles, stage 3's basket) and the ripples (stage 3)
  const layHay = () => HAY_SPOTS.forEach((p, i) => { if (!(st.hay & (1 << i))) host.addItem({ id: `hay${i}`, kind: 'ribbon', label: 'a bundle of hay', mesh: hayBundle(), x: p.x, z: p.z }); });
  const layBasket = () => host.addItem({ id: 'basket', kind: 'ribbon', label: 'Bramwell\'s fish basket', mesh: fishBasket(), x: BASKET_AT.x, z: BASKET_AT.z });
  const rings = RIPPLES.map((p) => { const r = host.add(rippleRing()); r.position.set(p.x, gy(p) + 0.08, p.z); r.visible = false; return r; });
  const showRipples = () => rings.forEach((r, i) => { r.visible = stageOf(st.step) === 3 && !(st.ripples & (1 << i)); });
  if (stageOf(st.step) === 2) layHay();
  if (stageOf(st.step) === 3) { showRipples(); if (st.caught) layBasket(); }

  // stage 4's picnic (in memory only): 0 climbing, 1 the rope, 2 the picnic, 3 the nap, 4 told
  let phase = 0, timer = 0, clock = 0;
  /** @type {import('three').Object3D | null} */ let cloth = null;
  /** @type {ReturnType<typeof createFallsLife> | null} */ let glow = null;
  const onLookout = (/** @type {Pt} */ p) => dist(p, LOOKOUT) < LOOKOUT_R && host.cat.position.y > LOOKOUT.y - 1;
  const pulley = () => life()?.state?.shows?.pulley ?? null;
  const stuck = () => { const t = pulley(); return phase === 1 && t !== null && t >= 4.2 && t < 6.2; };

  function startPicnic() {
    phase = 2; timer = 0;
    cloth = host.add(picnic());
    cloth.position.set(CLOTH.x, gy(CLOTH) + 0.02, CLOTH.z);
    life()?.cast?.gather('picnic');
    if (!life()?.falls?.glowing) glow = createFallsLife({ scene: host.scene, reducedMotion: !!host.reducedMotion, dusk: true });
    walk.audio?.trill?.(1);
    host.say(LINES.picnic);
  }

  /** Candidates for the press: the story's own things only. */
  function act(/** @type {Pt} */ p) {
    const stage = stageOf(st.step), held = host.holding();
    if (stage === 2 && held?.startsWith('hay') && dist(p, HAY_BOX) <= HAY_REACH) {
      return { text: 'E — put the hay in the pikas\' box', run() {
        const i = Number(held.slice(3));
        host.removeItem(held);
        st = { ...st, hay: st.hay | (1 << i) };
        save();
        say('give', { x: HAY_BOX.x, y: gy(HAY_BOX) + 0.6, z: HAY_BOX.z }, { line: LINES.hayIn });
        if (hayCount(st) === 3) complete(2, FLAG.HAY, LINES.hay);
      } };
    }
    if (stage === 3 && held === 'basket' && dist(p, SUPPER) <= SUPPER_REACH) {
      return { text: 'E — set the basket down for supper', run() {
        host.removeItem('basket');
        say('give', { x: SUPPER.x, y: gy(SUPPER) + 0.5, z: SUPPER.z });
        complete(3, FLAG.SUPPER, LINES.supper);
      } };
    }
    if (stage === 4 && stuck() && dist(p, ROPE) <= ROPE_REACH) {
      return { text: 'E — give the rope a tug', run() {
        const sh = life()?.state?.shows;
        if (sh && sh.pulley !== null && sh.pulley >= 4.2 && sh.pulley < 6.2) sh.pulley = 6.2; // the basket rolls on
        say('use', { x: ROPE.x, y: LOOKOUT.y + 1.2, z: ROPE.z }, { line: LINES.tug });
      } };
    }
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);

  return {
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      const stage = stageOf(st.step), lf = life();
      if (stage === 1) {
        const g = lf?.state?.gagT;
        if (typeof g === 'number' && g >= LATCH_GAG.out) { complete(1, FLAG.LATCH, LINES.latch); if (stageOf(st.step) === 2) layHay(); }
      } else if (stage === 3) {
        rings.forEach((r, i) => { if (r.visible) r.scale.setScalar(host.reducedMotion ? 1.3 : 1 + 0.45 * (0.5 + 0.5 * Math.sin(clock * 2.4 + i))); });
        if (!st.caught) {
          RIPPLES.forEach((rp, i) => {
            if (st.ripples & (1 << i) || dist(p, rp) > RIPPLE_R) return;
            st = { ...st, ripples: st.ripples | (1 << i) };
            save();
            showRipples();
            say('look', { x: rp.x, y: gy(rp) + 0.2, z: rp.z }, { line: LINES.ripple });
          });
          if (rippleCount(st) === 3) { st = { ...st, caught: true }; save(); layBasket(); host.say(LINES.caught); }
        }
      } else if (stage === 4) {
        timer += d;
        if (phase === 0 && onLookout(p)) { phase = 1; if (lf?.state?.shows && lf.state.shows.pulley === null) lf.state.shows.pulley = 0; }
        else if (phase === 1) {
          const t = pulley();
          if (t === null && lf?.state?.shows) lf.state.shows.pulley = 0; // the basket is sent up again: never stuck
          else if (t !== null && t >= 8.9) startPicnic();
        } else if (phase === 2 && timer >= PICNIC_SECONDS) { phase = 3; timer = 0; lf?.cast?.gather('nap'); host.say(LINES.nap); }
        else if (phase === 3 && timer >= NAP_SECONDS) {
          phase = 4;
          complete(4, FLAG.PICNIC, POSTCARD_LINES[0]);
          host.say(POSTCARD_LINES[1]);
        }
      }
      glow?.update(clock);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    cue: () => graniteCue(st, { holding: host.holding(), atLookout: onLookout(host.cat.position), rope: stuck(), glow: phase >= 2 }),
    interact() { lastAct?.run(); lastAct = null; },
    paused() {},
    dispose() { glow?.dispose(); glow = null; life()?.cast?.gather(null); },
    get state() { return st; },
  };
}

export const story = { start };
