// TUFTY AT THE BRIDGE (the Himalayan Trail's story; a lazy chunk on the place story host, docs/story-host.md; behind ?himalayantrail=1 with the world). Animals only: Tufty hums, nods and calls, with a little icon
// bubble. The beats (beats.js) in order, any pace. The arc is spec section 6 (he is shy of the swaying bridge, she crosses first, he follows, the tea house is warm), with the tea carry and the blown-away wool.
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written, so there is no save-format change), so the story plays again on every walk. No danger, no chase, no loss, no
// timer. It cannot stall: 90 seconds without getting on and the story takes the next step itself. Tufty is the life's own calf (src/world/himalayantraillife.js): the story only moves him (life.story.calf).
// No random number, no clock (the caller's dt). Reduced motion gives the end states (he is simply there, the wool is simply blown, no bobbing).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUDGE_S, NEARER_M, CALL_S, FOLLOW_MPS, GUST_S, FLASK_AT, TUFTY_WAIT, FAR_END, STOVE, WOOL_LINE, HANKS, PICK_REACH, HELLO_REACH, STOVE_REACH, LINE_REACH, WAY_LEN, alongWay, alongTrail, beatAfter } from './beats.js';
import { flask, stove as makeStove, hank, woolLine, hangSpot, LINE_HALF, bubble, callRing } from './props.js';
import { himalayantrailCue, isAcross } from './cue.js';
import { POSTCARD_LINES, POSTCARD_AFTER_S } from './postcard.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ story?: { calf(at: { x: number, z: number, yaw: number, walking: boolean, head: number } | null): void } }} Life */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const facing = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.atan2(b.x - a.x, b.z - a.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, moo?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: Life, carry?: { items?: { list?: { id: string, mesh?: { position: Pt } }[] } }, fx?: { burst(at: object, color: number, count?: number): void } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const sparkle = (/** @type {Pt} */ p, up = 0.6, color = 0xf6f0cf) => session.fx?.burst(at(p, up), color, 10);
  const life = () => (session.areaLife?.story ? session.areaLife : null);

  // ---- the things the story puts in the world --------------------------------------------------------------------------------------------------------------------------------------------------
  const stoveApi = makeStove();
  stoveApi.group.position.set(STOVE.x, gy(STOVE), STOVE.z);
  host.add(stoveApi.group);
  host.addCollider({ x: STOVE.x, z: STOVE.z, r: 0.35 });
  const line = woolLine();
  line.position.set(WOOL_LINE.x, gy(WOOL_LINE), WOOL_LINE.z);
  host.add(line);
  for (const sx of [-1, 1]) host.addCollider({ x: WOOL_LINE.x + sx * LINE_HALF, z: WOOL_LINE.z, r: 0.12 });
  const hung = HANKS.map((h, i) => { const m = hank(h.hex), s = hangSpot(i); m.position.set(WOOL_LINE.x + s.x, gy(WOOL_LINE) + s.y, WOOL_LINE.z); return host.add(m); });
  const onStove = host.add(flask());
  onStove.position.set(STOVE.x, gy(STOVE) + 0.52, STOVE.z);
  onStove.visible = false;
  const bubbleApi = bubble();
  const bub = host.add(bubbleApi.group);
  const ring = host.add(callRing());
  ring.position.set(FAR_END.x, gy(FAR_END) + 0.08, FAR_END.z);

  // ---- the story's state (in memory only) -----------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.FLASK);
  let idle = 0, clock = 0, callIn = 1, best = Infinity, postIn = -1, postLine = 0, gustT = -1, way = 0, across = false, /** @type {Pt | null} */ catAt = null;
  let taken = false, met = false, called = false, arrived = false, served = false, hungN = 0;
  let flaskOut = false;
  /** @type {{ h: typeof HANKS[number], mesh: import('three').Object3D }[]} */ let flying = [];
  const out = /** @type {Set<string>} */ (new Set()); // hanks in the world: lying, or in her mouth
  const progress = () => { idle = 0; best = Infinity; };

  flaskOut = host.addItem({ id: 'flask', kind: 'ribbon', label: phrase('himalayantrail.item.flask'), mesh: flask(), x: FLASK_AT.x, z: FLASK_AT.z });

  /** Where a thing of the story's lies now (she may have put it down somewhere else), or null when it is in her mouth or gone. */
  const lyingAt = (/** @type {string} */ id, /** @type {Pt} */ home) => {
    if (host.holding() === id) return null;
    const p = session.carry?.items?.list?.find((i) => i.id.endsWith(`-${id}`))?.mesh?.position;
    return p ? { x: p.x, z: p.z } : { x: home.x, z: home.z };
  };
  const flaskSpot = () => (flaskOut ? lyingAt('flask', FLASK_AT) : null);
  const hankSpots = () => HANKS.filter((h) => out.has(h.id) && host.holding() !== h.id).map((h) => ({ id: h.id, .../** @type {Pt} */ (lyingAt(h.id, h)) }));
  const tufty = () => (called ? alongWay(way) : { x: TUFTY_WAIT.x, z: TUFTY_WAIT.z, yaw: facing(TUFTY_WAIT, FAR_END) });

  // ---- the steps ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function take() {
    if (taken) return;
    taken = true; progress();
    say('take', at(FLASK_AT, 0.6), { line: phrase('himalayantrail.story.flask') });
  }
  function greet() {
    if (met) return;
    met = true; progress();
    walk.audio?.moo?.(0.4);
    say('success', at(tufty(), 1.1), { line: phrase('himalayantrail.story.met') });
  }
  function call() {
    if (called) return;
    called = true; progress();
    walk.audio?.moo?.(0.45);
    say('success', at(TUFTY_WAIT, 1.1), { line: phrase('himalayantrail.story.called') });
    if (reduced) way = WAY_LEN;
  }
  function serve() {
    if (served) return;
    served = true; progress();
    if (flaskOut) { host.removeItem('flask'); flaskOut = false; }
    onStove.visible = true;
    say('give', at(STOVE, 0.9), { line: phrase('himalayantrail.story.served') });
    walk.audio?.chime?.();
    sparkle(STOVE, 1);
  }
  /** The gust: the three hanks leave the line, and land as things she can pick up. */
  function gust() {
    flying = HANKS.map((h, i) => ({ h, mesh: hung[i] }));
    gustT = reduced ? GUST_S : 0;
    host.say(phrase('himalayantrail.story.gust'));
    walk.audio?.chime?.();
  }
  function flyOn(/** @type {number} */ dt) {
    if (!flying.length) return;
    gustT += dt;
    const k = Math.min(1, gustT / GUST_S);
    flying.forEach((f, i) => {
      const s = hangSpot(i), from = { x: WOOL_LINE.x + s.x, y: gy(WOOL_LINE) + s.y, z: WOOL_LINE.z };
      f.mesh.position.set(from.x + (f.h.x - from.x) * k, from.y + (gy(f.h) - from.y) * k + Math.sin(k * Math.PI) * 2.5, from.z + (f.h.z - from.z) * k);
      f.mesh.rotation.z = k < 1 ? k * 8 : 0;
    });
    if (k < 1) return;
    for (const f of flying) {
      f.mesh.visible = false;
      if (host.addItem({ id: f.h.id, kind: 'ribbon', label: phrase('himalayantrail.item.hank'), mesh: hank(f.h.hex), x: f.h.x, z: f.h.z })) out.add(f.h.id);
    }
    flying = [];
  }
  function hang(/** @type {string} */ id) {
    const i = HANKS.findIndex((h) => h.id === id);
    if (i < 0 || !out.has(id)) return;
    host.removeItem(id);
    out.delete(id);
    const s = hangSpot(i), m = hung[i];
    m.position.set(WOOL_LINE.x + s.x, gy(WOOL_LINE) + s.y, WOOL_LINE.z);
    m.rotation.z = 0;
    m.visible = true;
    hungN++; progress();
    say('give', at(WOOL_LINE, 1.2), hungN < HANKS.length ? { line: phrase('himalayantrail.story.hung') } : {}); // (the last one is answered by the ending's own line)
    sparkle(WOOL_LINE, 1.1, HANKS[i].hex);
  }

  function enter(/** @type {number} */ next) {
    beat = next;
    progress();
    if (next === BEAT.WOOL) gust();
    else if (next === BEAT.TOLD) {
      host.say(phrase('himalayantrail.story.told'));
      walk.audio?.findChime?.();
      sparkle(tufty(), 1.2, 0xf4a8bc);
      postIn = POSTCARD_AFTER_S;
    }
  }
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0; best = Infinity;
    if (beat === BEAT.FLASK) { if (flaskOut) host.hold('flask'); take(); }
    else if (beat === BEAT.HELLO) greet();
    else if (beat === BEAT.CROSS) call();
    else if (beat === BEAT.STOVE) serve();
    else if (beat === BEAT.WOOL && !flying.length) { const id = [...out][0]; if (id) hang(id); }
  }

  // ---- what she is offered --------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const held = host.holding();
    const press = (/** @type {string} */ text, /** @type {() => void} */ run) => ({ text, run });
    const pickUp = (/** @type {string} */ id, /** @type {Pt | null} */ spot, /** @type {() => void} */ after) => (!held && spot && dist(p, spot) <= PICK_REACH ? () => { if (host.hold(id)) after(); } : null);
    if (beat === BEAT.FLASK || (beat === BEAT.STOVE && !served)) {
      const run = pickUp('flask', flaskSpot(), take);
      if (run) return press(phrase('himalayantrail.prompt.flask'), run);
    }
    if (beat === BEAT.HELLO && dist(p, tufty()) <= HELLO_REACH) return press(phrase('himalayantrail.prompt.hello'), greet);
    if (beat === BEAT.CROSS && isAcross(p)) return press(phrase('himalayantrail.prompt.call'), call);
    if (beat === BEAT.STOVE && !served && held === 'flask' && dist(p, STOVE) <= STOVE_REACH) return press(phrase('himalayantrail.prompt.stove'), serve);
    if (beat === BEAT.WOOL) {
      if (held?.startsWith('hank')) return dist(p, WOOL_LINE) <= LINE_REACH ? press(phrase('himalayantrail.prompt.hang'), () => hang(held)) : null;
      const near = hankSpots().find((h) => dist(p, h) <= PICK_REACH);
      const run = near ? pickUp(near.id, near, () => say('take', at(near, 0.6), { line: phrase('himalayantrail.story.found') })) : null;
      if (run) return press(phrase('himalayantrail.prompt.hank'), run);
    }
    return null;
  }

  const cue = () => himalayantrailCue({ beat, tufty: tufty(), holding: host.holding(), flask: flaskSpot(), hanks: hankSpots(), hung: hungN, across, at: catAt });
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  /** The bubble: what it shows, and over where. */
  function picture() {
    if (beat === BEAT.FLASK) return { name: /** @type {const} */ ('cup'), p: flaskSpot(), up: 1.4 };
    if (beat === BEAT.HELLO || beat === BEAT.CROSS) return { name: /** @type {const} */ ('bridge'), p: tufty(), up: 1.9 };
    if (beat === BEAT.STOVE) return served ? { name: /** @type {const} */ ('heart'), p: tufty(), up: 1.9 } : { name: /** @type {const} */ ('cup'), p: STOVE, up: 1.8 };
    if (beat === BEAT.WOOL) return { name: /** @type {const} */ ('wool'), p: WOOL_LINE, up: 2.2 };
    return { name: /** @type {const} */ ('heart'), p: tufty(), up: 1.9 };
  }

  host.say(phrase('himalayantrail.story.look'));
  const live = {
    targets: () => { const c = cue(); return c?.goal ? [{ x: c.goal.x, z: c.goal.z }] : []; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      idle += d;
      across = isAcross(p); catAt = p;
      if (beat === BEAT.FLASK && host.holding() === 'flask') take(); // (the walk's own pick-up takes it too)
      if (called) way = Math.min(WAY_LEN, way + FOLLOW_MPS * d);
      arrived = called && way >= WAY_LEN;
      flyOn(d);
      // walking toward the goal is getting on: only standing about (or wandering) lets the 90 seconds run
      const goal = cue()?.goal;
      if (goal) {
        const to = p.x < FAR_END.x ? Math.max(dist(p, goal), Math.abs(alongTrail(p) - alongTrail(goal))) : dist(p, goal); // the way left along the trail: up a switchback leg she walks away from him and is still getting on (play-test 2026-12-23)
        if (to < best - NEARER_M) { if (best !== Infinity) idle = 0; best = to; }
      }
      if (idle >= NUDGE_S && beat !== BEAT.TOLD) nudge();
      const after = beatAfter(beat, { taken, met, called, served, arrived, hung: hungN });
      if (after !== beat) enter(after);
      // his low call while he waits
      if (!called && (callIn -= d) <= 0) { callIn = CALL_S; walk.audio?.moo?.(0.3); }
      if (postIn > 0 && (postIn -= d) <= 0) { host.say(POSTCARD_LINES[postLine++]); postIn = postLine < POSTCARD_LINES.length ? POSTCARD_AFTER_S : -1; }
      const t = tufty();
      life()?.story?.calf({ x: t.x, z: t.z, yaw: arrived ? facing(t, STOVE) : t.yaw, walking: called && !arrived, head: !met ? -1 : arrived ? 1 : 0 });
      const atStove = beat === BEAT.STOVE && !served;
      stoveApi.steam(served || atStove ? (reduced ? 0.6 : clock) : null, atStove); // the ring stands round the stove too: a newcomer walked past it to the back of the house (play-test 2026-12-23); and it smokes, tall, till the tea is on
      const toLine = beat === BEAT.WOOL && !!host.holding()?.startsWith('hank'); // and in front of the wool line while she carries a hank: newcomers took the washing line for it (play-test r2f)
      ring.visible = beat === BEAT.CROSS || atStove || toLine;
      if (atStove || toLine) { const at = atStove ? STOVE : { x: WOOL_LINE.x, z: WOOL_LINE.z + 1.2 }; ring.position.set(at.x, gy(at) + 0.08, at.z); ring.scale.setScalar(1.5); }
      const pic = picture();
      bubbleApi.show(pic.p ? pic.name : null);
      if (pic.p) bub.position.set(pic.p.x, gy(pic.p) + pic.up + (reduced ? 0 : 0.06 * Math.sin(clock * 2.2)), pic.p.z);
      if (pic.p && dist(p, pic.p) > 0.3) bub.rotation.y = facing(pic.p, p); // (the little picture turns to her, never edge on)
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow(/** @type {Pt} */ p) { if (beat === BEAT.CROSS && isAcross(p)) call(); }, // (a meow from the far side calls him too)
    cue,
    dispose() {
      gone = true;
      life()?.story?.calf(null);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, told: beat === BEAT.TOLD, taken, met, called, arrived, served, hung: hungN, lying: [...out], tufty: tufty(), idle }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
