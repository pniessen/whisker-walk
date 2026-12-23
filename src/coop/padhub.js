// The pad hub: who holds which pad. Two slots, one cat each. Pure: it reads
// the pad snapshots it is handed and says what happened; it touches no page,
// no cat and no clock (src/coop/index.js does).
//
// Identity is the SLOT, never the pad's `index` or `id`: two DualSenses share
// one id string and Chrome may hand a reconnected pad another index. The slot
// is taken by a press, in press order, and a slot whose pad went away stays
// reserved ("lost") until a pad that is not already seated presses something.
//   slot 0 (cat one): the first pad to show any life; reclaimed first.
//   slot 1 (cat two): a face button, a shoulder or Start on a pad that is not
//   seated, while joining is open.
// A browser may also list a virtual copy of a real pad (macOS: "GamePad-1", with
// Xbox 360 ids): a button down on a seated pad in the same frame (or the one
// before) is that pad's press, never a join, and a pad that only ever does that
// is not counted (distinct()).
// A button held when a pad is seated is ignored until it is let go, so the
// press that joined never also hops.
import { createHold, DPAD_DOWN, DPAD_LEFT } from './rules.js';
import { createPadState, stepPad, isPressed, pressedEdges, PAD_BUTTONS } from '../gamepadinput.js';

const SELECT = 8; // Back / View / Create: held on pad two, it steps out of the walk
export const LEAVE_HOLD = 0.8; // seconds
const FIRM = 0.5; // a stick push that counts as "somebody is there"
const JOIN = [0, 1, 2, 3, 4, 5, 6, 7, 9]; // the four face buttons, L1 R1 L2 R2, Start / Options

const live = (/** @type {import('../types/coop.js').PadSnapshot} */ pad) => (pad.buttons ?? []).some(isPressed)
  || Math.hypot(pad.axes?.[0] || 0, pad.axes?.[1] || 0) > FIRM
  || Math.hypot(pad.axes?.[2] || 0, pad.axes?.[3] || 0) > FIRM;

const downSet = (/** @type {import('../types/coop.js').PadSnapshot} */ pad) => new Set((pad.buttons ?? []).flatMap((b, i) => (isPressed(b) ? [i] : [])));

const seat = (/** @type {number} */ index) => ({ index, lost: false, held: /** @type {Set<number>} */ (new Set()), prev: /** @type {boolean[]} */ ([]), pad: createPadState(), hold: createHold(), progress: 0, out: 0 });

export function createPadHub() {
  const slots = /** @type {(ReturnType<typeof seat> | null)[]} */ ([null, null]);

  const echoes = /** @type {Map<number, Set<number>>} */ (new Map()); // per unseated pad: buttons down that a seated pad pressed too
  const mirrors = new Set(/** @type {number[]} */ ([])); // pads that have only ever echoed a seated one
  let before = new Set(/** @type {number[]} */ ([])); // what the seated pads held last frame

  /** The buttons of `pad` that are its own (not an echo of a seated pad's). */
  const ownPress = (/** @type {import('../types/coop.js').PadSnapshot} */ pad, /** @type {Set<number>} */ seated) => {
    const down = downSet(pad), old = echoes.get(pad.index);
    const echo = new Set([...down].filter((b) => seated.has(b) || old?.has(b)));
    echoes.set(pad.index, echo);
    const own = [...down].filter((b) => !echo.has(b));
    if (own.length) mirrors.delete(pad.index); else if (echo.size) mirrors.add(pad.index);
    return own;
  };

  const claim = (/** @type {number} */ slot, /** @type {import('../types/coop.js').PadSnapshot} */ pad, /** @type {import('../types/coop.js').PadEvent['type']} */ type, /** @type {import('../types/coop.js').PadEvent[]} */ events) => {
    const was = slots[slot];
    slots[slot] = Object.assign(was ?? seat(pad.index), { index: pad.index, lost: false, held: downSet(pad), prev: /** @type {boolean[]} */ ([]), pad: createPadState(), hold: createHold(), progress: 0, out: 0 });
    events.push({ type, slot });
  };

  return {
    /** Who holds each slot: null, or { index, lost }. */
    seats() { return slots.map((s) => (s ? { index: s.index, lost: s.lost } : null)); },
    /** Gives a slot back (the walk went on without it). */
    release(/** @type {number} */ slot) { slots[slot] = null; },
    /** How far each slot's hop-to-friend hold has filled (0 to 1). */
    holds() { return slots.map((s) => (s && !s.lost ? s.progress : 0)); },
    reset() { slots[0] = null; slots[1] = null; },
    /** The pads that are really there: a copy of a seated pad is left out. */
    distinct(/** @type {import('../types/coop.js').PadSnapshot[]} */ pads) { return pads.filter((p) => !mirrors.has(p.index) || slots.some((s) => s?.index === p.index)); },
    /** The two pads change seats (who is cat one): only when both are seated. */
    swap() { if (slots[0] && slots[1]) [slots[0], slots[1]] = [slots[1], slots[0]]; },
    /**
     * One frame. `pads`: the connected standard pads. opts: joinOpen (a second
     * cat may join), engaged (the walk is live for cat two's pad), dt, keepDriver
     * (with two pads and nobody seated, slot 0 is the lowest one: the pad the menus already read, so a second pad's press never takes it).
     * Returns { events, two, pressed }: `pressed[slot]` says that seat's pad had a new button or a firm stick push this frame (who is using the menu); events are { type: 'seat' | 'join' | 'back' | 'lost' | 'turn' | 'start' | 'hop' | 'groom', slot, dir? };
     * `two` is stepPad's answer for slot 1's pad ({ move, actions }) or null.
     */
    step(/** @type {import('../types/coop.js').PadSnapshot[]} */ pads, /** @type {{ joinOpen?: boolean, engaged?: boolean, dt?: number, keepDriver?: boolean }} */ { joinOpen = false, engaged = true, dt = 1 / 60, keepDriver = false } = {}) {
      const events = /** @type {import('../types/coop.js').PadEvent[]} */ ([]);
      const byIndex = new Map(pads.map((p) => [p.index, p]));
      for (let i = 0; i < 2; i++) {
        const s = slots[i];
        if (s && !s.lost && !byIndex.has(s.index)) { s.lost = true; events.push({ type: 'lost', slot: i }); }
      }
      if (keepDriver && !slots[0] && pads.length >= 2) claim(0, [...pads].sort((a, b) => a.index - b.index)[0], 'seat', events);
      const owned = new Set(slots.flatMap((s) => (s && !s.lost ? [s.index] : [])));
      const now = new Set(pads.filter((p) => owned.has(p.index)).flatMap((p) => [...downSet(p)]));
      const seatedDown = new Set([...now, ...before]);
      before = now;
      // One claim a frame, lowest pad first; a lost slot is won back before a new one is taken.
      for (const pad of [...pads].sort((a, b) => a.index - b.index)) {
        if (owned.has(pad.index)) continue;
        const own = ownPress(pad, seatedDown);
        if (!live(pad)) continue;
        const lost = slots.findIndex((s) => s?.lost);
        if (lost >= 0) claim(lost, pad, 'back', events);
        else if (!slots[0]) claim(0, pad, 'seat', events);
        else if (!slots[1] && joinOpen && own.some((b) => JOIN.includes(b))) claim(1, pad, 'join', events);
        else continue;
        break;
      }
      let two = /** @type {ReturnType<typeof stepPad> | null} */ (null);
      const pressed = [false, false];
      for (let i = 0; i < 2; i++) {
        const s = slots[i];
        if (!s || s.lost) continue;
        const pad = /** @type {import('../types/coop.js').PadSnapshot} */ (byIndex.get(s.index));
        const raw = (pad.buttons ?? []).map(isPressed);
        for (const b of [...s.held]) if (!raw[b]) s.held.delete(b);
        const cur = raw.map((d, b) => d && !s.held.has(b));
        const edges = pressedEdges(s.prev, cur);
        pressed[i] = edges.length > 0 || Math.hypot(pad.axes?.[0] || 0, pad.axes?.[1] || 0) > FIRM;
        for (const b of edges) {
          if (b === PAD_BUTTONS.Y && i === 1) events.push({ type: 'swap', slot: i });
          else if (b === PAD_BUTTONS.L1) events.push({ type: 'turn', slot: i, dir: 1 });
          else if (b === PAD_BUTTONS.R1) events.push({ type: 'turn', slot: i, dir: -1 });
          else if (b === PAD_BUTTONS.START) events.push({ type: 'start', slot: i });
          else if (b === DPAD_LEFT) events.push({ type: 'groom', slot: i });
        }
        s.prev = cur;
        if (i === 1) { // Select held: pad two steps out (one event a hold; let go and hold again to do it twice)
          const down = !!raw[SELECT];
          if (!down) s.out = 0;
          else if (s.out >= 0 && (s.out += dt) >= LEAVE_HOLD) { s.out = -1; events.push({ type: 'leave', slot: i }); }
        }
        if (engaged) { // D-pad Down held: hop to my friend (a hold, or two quick taps)
          const r = s.hold.step(dt, !!cur[DPAD_DOWN]);
          s.progress = r.progress;
          if (r.fired) events.push({ type: 'hop', slot: i });
        } else { s.hold.reset(); s.progress = 0; }
        if (i === 1) {
          const masked = s.held.size ? { ...pad, buttons: cur } : pad;
          two = stepPad(s.pad, masked, dt, { engaged });
        }
      }
      return { events, two, pressed };
    },
    /** The pad snapshot cat one's walk code should read (or undefined for "whichever, as today"). */
    padOf(/** @type {number} */ slot, /** @type {import('../types/coop.js').PadSnapshot[]} */ pads) {
      const s = slots[slot];
      return s && !s.lost ? pads.find((p) => p.index === s.index) : undefined;
    },
  };
}

/**
 * What the walk's own pad code (src/gamepad.js) is given for cat one's pad: in
 * a walk the right stick and the shoulder buttons are the couch view's (the
 * view has a fixed heading and turns in quarters), so they are taken out; in a
 * menu the pad is whole. A new object, so the browser's snapshot is untouched.
 */
export function padForWalk(/** @type {import('../types/coop.js').PadSnapshot | null | undefined} */ pad, /** @type {boolean} */ engaged, split = false) {
  if (!pad || !engaged || split) return pad; // split (docs/split-screen-s4.md): each cat has its own camera, so the right stick and L1/R1 are whole
  const a = pad.axes ?? [];
  return { ...pad, axes: [a[0] || 0, a[1] || 0, 0, 0], buttons: (pad.buttons ?? []).map((b, i) => (i === PAD_BUTTONS.L1 || i === PAD_BUTTONS.R1 ? false : b)) };
}
