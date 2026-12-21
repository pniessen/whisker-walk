// THE BLUE SKEIN (the Lantern Souk's story, design section 7; a lazy chunk on the place story host, docs/story-host.md; behind ?souk=1 with the world). Nobody speaks: Cumin, the lamp maker's cat, points (her bubble: an arrow, a tray, a skein, a lamp),
// the dyer waves, the lamps glow. The four stages in order, any pace, always ending well:
//   1 Follow Cumin along the bright bands to the courtyard      2 Tip the courtyard tray: its spot of sun finds the dyer's skein in the dark arcade; carry it to the dyer, who hangs it up bright blue
//   3 Climb to the roof and tip the roof tray down through the slats: it finds a tile picture, a lamp and a sleepy cat      4 Turn the three trays so each spot lands on a lamp: the courtyard glows
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing.
// Stage 4 is a state, not the day moving: the sun does not move and nothing is timed. It cannot stall: 90 seconds without a step forward and the story takes the next step itself.
// The cast is the life's (src/world/souklife.js: Cumin strolls by her stripe; the story only reads where she is). No random number, no clock (the caller's dt). Reduced motion gives the end states (the spots at full size, no glint).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, SPOT_S, BEAM_S, HEAR, COURTYARD, COURTYARD_NEAR, TRAYS, TRAY_REACH, TRAY_KEYS, SKEIN_CORNER, SKEIN_REACH, DYER_LINE, DYER_REACH, LOST, LAMPS, spotAt, beamAt, beatAfter } from './beats.js';
import { tray, sunSpot, skein, dryingPole, tilePicture, lamp, sleepyCat, beam, bubble } from './props.js';
import { soukCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ state?: () => { cumin: { x: number, z: number, yaw: number } } }} SoukLife */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const START = Object.freeze({ x: 1.2, z: 21 }); // where Cumin sleeps if the life is not there (a test)

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: SoukLife }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const cumin = () => session.areaLife?.state?.().cumin ?? { ...START, yaw: 0 };

  // ---- the things in the world ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  /** @type {Record<string, ReturnType<typeof tray>>} */
  const trays = {};
  for (const key of TRAY_KEYS) {
    const t = tray();
    const home = TRAYS[/** @type {keyof typeof TRAYS} */ (key)];
    t.group.position.set(home.x, gy(home), home.z);
    host.add(t.group);
    trays[key] = t;
  }
  const spots = /** @type {Record<string, ReturnType<typeof sunSpot>>} */ ({});
  const spot = (/** @type {string} */ id, /** @type {Pt} */ p) => {
    if (!spots[id]) { spots[id] = sunSpot(); host.add(spots[id].group); }
    spots[id].group.position.set(p.x, gy(p), p.z);
    return spots[id];
  };
  const dull = skein();
  dull.group.position.set(SKEIN_CORNER.x, gy(SKEIN_CORNER), SKEIN_CORNER.z);
  host.add(dull.group);
  const pole = host.add(dryingPole());
  pole.position.set(DYER_LINE.x, gy(DYER_LINE), DYER_LINE.z);
  const hung = skein();
  hung.blue(true);
  hung.group.position.set(DYER_LINE.x, gy(DYER_LINE) + 1.3, DYER_LINE.z);
  hung.group.rotation.x = Math.PI / 2;
  hung.group.visible = false;
  host.add(hung.group);
  const lost = {
    tile: host.add(tilePicture()),
    lamp: host.add(lamp().group),
    cat: sleepyCat(),
  };
  host.add(lost.cat.group);
  for (const l of LOST) {
    const o = l.id === 'cat' ? lost.cat.group : lost[/** @type {'tile' | 'lamp'} */ (l.id)];
    o.position.set(l.x, gy(l), l.z);
    o.visible = false;
  }
  const lamps = LAMPS.map((l) => {
    const p = lamp();
    p.group.position.set(l.x, gy(l), l.z);
    host.add(p.group);
    return p;
  });
  const beams = [beam(), beam(), beam()];
  for (const b of beams) host.add(b.group);
  const bub = bubble();
  host.add(bub.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.WARM);
  let idle = 0, clock = 0, chimed = 0;
  let arrived = false, tipped = false, skeinOut = false, hungUp = false, found = false;
  const set = { court: false, roof: false, lane: false };
  /** @type {{ t: number, dur: number, fn: (k: number) => void }[]} */
  let anims = [];
  const progress = () => { idle = 0; };
  const litCount = () => TRAY_KEYS.filter((k) => set[/** @type {keyof typeof set} */ (k)]).length;
  /** Runs `fn(k)` for k 0..1 over `dur` seconds (reduced motion: once, at the end). */
  const run = (/** @type {number} */ dur, /** @type {(k: number) => void} */ fn) => { if (reduced) fn(1); else anims.push({ t: 0, dur, fn }); };
  const head = (/** @type {keyof typeof TRAYS} */ key) => ({ x: TRAYS[key].x, y: gy(TRAYS[key]) + 1.0, z: TRAYS[key].z });
  const glint = (/** @type {number} */ i, /** @type {keyof typeof TRAYS} */ from, /** @type {Pt} */ to) => {
    if (reduced) return;
    beams[i].between(head(from), at(to, 0.1));
    run(BEAM_S, (k) => beams[i].show(beamAt(k * BEAM_S)));
  };
  const lightSpot = (/** @type {string} */ id, /** @type {Pt} */ p) => { const s = spot(id, p); run(SPOT_S, (k) => s.show(spotAt(k * SPOT_S))); };

  function arrive() {
    if (arrived) return;
    arrived = true; progress();
    walk.audio?.chime?.();
    host.say(phrase('souk.story.court'));
  }
  function tipCourt() {
    if (tipped) return;
    tipped = true; progress();
    trays.court.set(1);
    say('use', at(TRAYS.court, 1.0), { line: phrase('souk.story.tip') });
    lightSpot('corner', SKEIN_CORNER);
    glint(0, 'court', SKEIN_CORNER);
    dull.group.visible = false;
    skeinOut = host.addItem({ id: 'skein', kind: 'ribbon', label: phrase('souk.item.skein'), mesh: skein().group, x: SKEIN_CORNER.x, z: SKEIN_CORNER.z });
    host.say(phrase('souk.story.skein'));
  }
  function hangSkein() {
    if (hungUp) return;
    hungUp = true; progress();
    if (skeinOut) host.removeItem('skein');
    hung.group.visible = true;
    spots.corner?.show(0);
    say('give', at(DYER_LINE, 1.5), { line: phrase('souk.story.hang') });
    walk.audio?.findChime?.();
  }
  function tipRoof() {
    if (found) return;
    found = true; progress();
    trays.roof.set(1);
    say('success', at(TRAYS.roof, 1.0), { line: phrase('souk.story.found') });
    LOST.forEach((l, i) => {
      const o = l.id === 'cat' ? lost.cat.group : lost[/** @type {'tile' | 'lamp'} */ (l.id)];
      o.visible = true;
      lightSpot(l.id, l);
      glint(i, 'roof', l);
    });
    walk.audio?.findChime?.();
  }
  function setTray(/** @type {keyof typeof TRAYS} */ key) {
    if (set[key]) return;
    set[key] = true; progress();
    const i = LAMPS.findIndex((l) => l.tray === key), l = LAMPS[i];
    trays[key].set(1, Math.atan2(l.x - TRAYS[key].x, l.z - TRAYS[key].z));
    say('use', at(TRAYS[key], 1.0), { line: phrase(litCount() >= 3 ? 'souk.story.told' : 'souk.story.set') });
    lightSpot(`lamp${i}`, l);
    glint(i, key, l);
    run(SPOT_S, (k) => lamps[i].glowAt(spotAt(k * SPOT_S)));
    if (litCount() >= 3) walk.audio?.findChime?.();
  }

  // ---- the beats ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0; chimed = 0;
    if (next === BEAT.ROOF) host.say(phrase('souk.story.roof'));
    else if (next === BEAT.LATE) host.say(phrase('souk.story.late'));
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.WARM) arrive();
    else if (beat === BEAT.SKEIN) { if (!tipped) tipCourt(); else hangSkein(); } else if (beat === BEAT.ROOF) tipRoof();
    else if (beat === BEAT.LATE) { const k = TRAY_KEYS.find((x) => !set[/** @type {keyof typeof set} */ (x)]); if (k) setTray(/** @type {keyof typeof TRAYS} */ (k)); }
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const near = (/** @type {keyof typeof TRAYS} */ k) => dist(p, TRAYS[k]) <= TRAY_REACH && Math.abs(gy(p) - TRAYS[k].y) < 1.5;
    if (beat === BEAT.SKEIN && !tipped && near('court')) return { text: phrase('souk.prompt.tip'), run: tipCourt };
    if (beat === BEAT.SKEIN && tipped && !hungUp && host.holding() === 'skein' && dist(p, DYER_LINE) <= DYER_REACH) return { text: phrase('souk.prompt.hang'), run: hangSkein };
    if (beat === BEAT.ROOF && !found && near('roof')) return { text: phrase('souk.prompt.roof'), run: tipRoof };
    if (beat === BEAT.LATE) {
      const key = TRAY_KEYS.find((k) => !set[/** @type {keyof typeof set} */ (k)] && near(/** @type {keyof typeof TRAYS} */ (k)));
      if (key) return { text: phrase('souk.prompt.set'), run: () => setTray(/** @type {keyof typeof TRAYS} */ (key)) };
    }
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const goals = () => {
    if (beat === BEAT.WARM) return [cumin(), COURTYARD];
    if (beat === BEAT.SKEIN) return [!tipped ? TRAYS.court : host.holding() === 'skein' ? DYER_LINE : SKEIN_CORNER];
    if (beat === BEAT.ROOF) return [TRAYS.roof];
    return beat === BEAT.LATE ? LAMPS.filter((l) => !set[/** @type {keyof typeof set} */ (l.tray)]).map((l) => TRAYS[/** @type {keyof typeof TRAYS} */ (l.tray)]) : [];
  };

  host.say(phrase('souk.story.look'));
  const live = {
    targets: () => goals().map((g) => ({ x: g.x, z: g.z })),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      for (const a of anims) { a.t += d; a.fn(Math.min(1, a.t / a.dur)); }
      anims = anims.filter((a) => a.t < a.dur);
      if (!reduced) lost.cat.breathe(Math.sin(clock * 1.1));
      // the faint chime, once, when she first comes near the next place (the clue is never the sound alone)
      const next = beat === BEAT.WARM ? COURTYARD : beat === BEAT.SKEIN ? (tipped ? SKEIN_CORNER : TRAYS.court) : beat === BEAT.ROOF ? TRAYS.roof : null;
      if (next && !chimed && dist(p, next) <= HEAR && (beat !== BEAT.ROOF || gy(p) > 1)) { chimed = 1; walk.audio?.chime?.(); }
      if (beat === BEAT.WARM && !arrived && dist(p, COURTYARD) <= COURTYARD_NEAR) arrive();
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { arrived, hung: hungUp, found, lit: litCount() });
      if (after !== beat) enter(after);
      // Cumin's bubble floats over what she points at
      const c = cumin();
      const where = beat === BEAT.WARM ? at(c, 1.3) : beat === BEAT.SKEIN ? at(!tipped ? TRAYS.court : host.holding() === 'skein' ? DYER_LINE : SKEIN_CORNER, 2.1) : beat === BEAT.ROOF ? at(TRAYS.roof, 2.1) : at(goals()[0] ?? c, 2.1);
      const icon = beat === BEAT.WARM ? 'arrow' : beat === BEAT.SKEIN ? (tipped ? 'skein' : 'tray') : beat === BEAT.ROOF ? 'tray' : beat === BEAT.LATE ? 'lamp' : null;
      bub.show(icon);
      bub.group.position.set(where.x, where.y + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), where.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Cumin only points)
    cue: () => soukCue({ beat, cumin: cumin(), holding: host.holding(), tipped, skeinOut, set }),
    dispose() { gone = true; anims = []; if (running.now === live) running.now = null; },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, arrived, tipped, hung: hungUp, found, lit: litCount(), set: { ...set }, idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
