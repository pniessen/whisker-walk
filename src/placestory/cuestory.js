// A PLACE STORY'S CUES (?cues=1; docs/superpowers/specs/2026-12-08-cue-language-design.md). Lazy, in the story host's chunk, fetched only with the flag.
// A story that wants marks gives its live object a `cue()`: what the open step wants of her, or null. This engine (one per walk) turns that into the
// shared marks and the one help ladder at story level: a camera beat on the goal when a step opens, the cat's head turn after 10 s, the Pillar after 20 s
// or when she meows, the paw trail and a call on the next asks, the map pin while the step is open, a Twinkle on every thing to take and Call rings from
// the one who wants her. When a step is over something in the world answers (a round white and pink burst where it was).
//   cue() -> null | { key, goal?, caller?, take?, n?, line? }
//     key     the step's name: a new key is a new step      goal    { x, z } the one place the step wants her to reach
//     caller  { x, z } the character who wants her (Call rings)      take  [{ x, z }] things to take or use (a Twinkle each)
//     n       a count that changes when she makes progress inside the step      line  () => void  one line from the character (it may say an existing line)
//     paused  she is busy elsewhere (a ride): the help clock and the camera beat wait      a take point may carry `up`: metres above the ground it lies on
//     beat    false: no camera beat for this step (a timed moment, or indoors where a beat would look through walls)
//     cueText the step's words (action, thing, where), kept on screen while the step is open: every step has them (test/storycuetext.contract.test.js)
//     via     { x, z } or [{ x, z }, ...]: way-points on the way to the goal ("over the red bridge"). The pin, the rings and the Pillar go to the first
//             one not yet reached (she comes within 3 m), then the next, then the goal. A world adds one beside its goal: `goal: at(G), via: at(BRIDGE)`; viaLive: the list is what lies ahead of her now.
// The Call rings stand on the thing itself (the goal, else the nearest take, else the caller) under a tall light, so every open step marks its place.
//   A point may carry `level` (the world height it stands at: a roof, a floor above) and a thing to take `id` (a moving one keeps its Twinkle).
// A story kept in a world area (not placestory/list.js) hooks up through areacues.js.
import { openStep } from '../cueladder.js';
import { answer as sharedAnswer } from '../answers/index.js';
import { stillMotion } from '../reducedmotion.js';
import { pawTrail, twinkle } from '../cuemarks.js';
import { callRings, pillar } from '../cuesigns.js';
import { trailRoute } from '../trailroute.js';
import { Raycaster, Vector3 } from 'three';
import { frameBeat } from '../cuebeat.js';
import { createGlimpseLive } from '../jobs/glimpselive.js';
import { GLANCE_HOLD } from '../jobs/glimpse.js';
import { cardsNow } from './cards.js';
import { placeCue } from './cueplace.js';
import { createCueRoute, cueRouteOn } from '../cueroute.js';
import { goalBeacon } from './goalmark.js';
import { edgePointer } from '../edgepointer.js';
import { stepTurns } from './viewease.js';
import { coop } from '../coopseam.js';
import { tvState, padText, padFix } from '../tvseam.js';
import { touchNow } from '../touchwords.js';

/** @typedef {{ x: number, z: number, level?: number, id?: string, up?: number }} Pt */
/** @typedef {{ key: string, goal?: Pt | null, caller?: Pt | null, take?: readonly Pt[] | null, n?: number, line?: (() => void) | null, beat?: boolean, turn?: boolean, paused?: boolean, cueText?: string | null, via?: Pt | readonly Pt[] | null, viaLive?: boolean }} Cue */
/** @typedef {import('../types/placestory.js').StoryHost} StoryHost */

const BEAT_FAR = 10; // metres: a goal nearer than this is already in her view
const BEAT_FIRST = 4; // seconds into the walk before the first beat (the card and the first sight come first)
const TRAIL_SECONDS = 10;
const HEAD_SECONDS = 1.5;
const MOVED = 2; // metres a goal may drift (a character walking) before the ladder and the map pin are told
const near = (/** @type {Pt | null | undefined} */ a, /** @type {Pt | null | undefined} */ b, /** @type {number} */ r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r;
const VIA_REACHED = 3; // metres: a way-point she comes this near is passed
const PILLAR_KEEP = 0.45; // the Pillar's faintest, until she stands on the spot (a goal under 10 m away is still marked: play-test 2026-12-22)
const TURN_AFTER = 0.5; // seconds after the card has closed before her look turns toward the step (viewease.js): the card goes, then the turn
const ROUTE_MS = 0.5; // milliseconds a frame the way round may build for (cueroute.js: the grid, then the field)
const viaCount = (/** @type {Cue['via']} */ v) => (!v ? 0 : 'x' in v ? 1 : v.length);
const viaAt = (/** @type {Pt | readonly Pt[]} */ v, /** @type {number} */ i) => ('x' in v ? v : v[i]);

/** @type {readonly Pt[]} */ const NONE = [];
const nearestOf = (/** @type {readonly Pt[] | null | undefined} */ list, /** @type {Pt} */ cat) => { let b = /** @type {Pt | null} */ (null), bd = Infinity; for (const p of list ?? NONE) { const d = Math.hypot(p.x - cat.x, p.z - cat.z); if (d < bd) { bd = d; b = p; } } return b; };

/** @param {StoryHost} host */
export function createStoryCues(host) {
  const { session, scene } = host;
  const walk = /** @type {{ camera?: import('three').Camera, player?: import('./viewease.js').Look, audio?: { meow?: (v?: number, p?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const ses = /** @type {{ perched?: unknown, job?: { active?: boolean }, notice?: unknown, glimpseHold?: boolean, rest?: unknown, chasing?: unknown, fair?: { riding?: unknown }, fx?: { burst?(at: object, color: number, count?: number): void } }} */ (/** @type {unknown} */ (session));
  const gy = (/** @type {Pt} */ p) => p.level ?? host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z, level: p.level }); // a copy: a story's point may be a live thing
  const reduced = stillMotion(host.reducedMotion); // (the marks and the camera beat)
  let age = 0, now = 0, broken = false;
  /** @type {{ key: string, n: number, goal: Pt | null, setAt: Pt | null, caller: Pt | null, line: (() => void) | null, h: ReturnType<typeof openStep>, col: ReturnType<typeof pillar> | null, trail: ReturnType<typeof pawTrail> | null, trailLeft: number, beatIn: number, via: number, way: Pt | null, shown?: Pt | null, thing?: Pt | null, turnIn: number, turns: ReturnType<typeof stepTurns> | null } | null} */
  let cur = null;
  const ringAt = { x: 0, y: 0, z: 0 }; // (reused each frame: the rings copy it at once)
  // THE MARK AT THE THING (story-findable, 2026-12-23): the rings stand on the thing the step wants (the goal, else the nearest thing to take, else the
  // one who wants her), with the tall light over it (goalmark.js) and, only while it is off screen, one quiet pointer at the screen's edge (edgepointer.js)
  const callerAt = () => {
    const p = cur?.way ?? cur?.thing ?? cur?.caller;
    if (!p || near(p, host.cat.position, p === cur?.caller ? 3.5 : 1.5)) return null;
    ringAt.x = p.x; ringAt.y = gy(p); ringAt.z = p.z; return ringAt;
  };
  const rings = callRings(callerAt, { reduced, job: true, max: 4.5, tag: { cls: 0 } });
  scene.add(rings.obj);
  const beacon = goalBeacon(/** @type {never} */ (scene)); scene.add(beacon.obj);
  /** @type {ReturnType<typeof edgePointer> | null} */ let pointer = null;
  const thingAt = { x: 0, y: 0, z: 0 }; // (reused: where the pointer points)
  let cueCard = /** @type {HTMLElement | null} */ (null);
  let stopFit = /** @type {(() => void) | null} */ (null);
  let cueMarker = /** @type {HTMLElement | null} */ (null);
  let cueMode = ''; // which input's words are on screen (keys, touch or pad), so a change of input re-words the line at once
  const shownMode = () => (tvState.input === 'pad' ? 'pad' : touchNow() ? 'touch' : 'keys');
  let cueShown = ''; // the words on screen now: a step's words stay up until the step is over, whatever the camera does (play-test 2026-12-22)
  // The Twinkles. `x`, `z`, `level`: the spot (of a point with no id) that last gave this key, so the same spot next frame needs no new string.
  /** @type {{ key: string, x: number, z: number, level: number | undefined, t: ReturnType<typeof twinkle>, seen: number }[]} */ const stars = [];
  let sweep = 0;
  /** @type {Element | null | undefined} */ let card = null; // the story card, looked up again only while there is none or it has left the page
  const frame = { event: false, paused: false }; // what the ladder is told each frame, reused
  /** @type {ReturnType<typeof createGlimpseLive> | null} */ let beat = null;
  // THE WAY ROUND (cueroute.js): where no hand-written way-point leads, the pin, the edge arrow and the Pillar show the next turn of the walkable way
  // she can see, not the straight line through a river or a wall. Made on the first frame with a step; each cat gets the way from where she stands.
  /** @type {ReturnType<typeof createCueRoute> | null | undefined} */ let route;
  const ses2 = /** @type {{ cueRoute?: { pinFor(pos: Pt, pin: Pt & { still?: boolean }): Pt | null } | null }} */ (/** @type {unknown} */ (session));
  const pin2 = { x: 0, z: 0, place: host.place, still: /** @type {boolean | undefined} */ (undefined) }; // (the second cat's pin, reused)
  /** @type {Pt | null} */ let routeGoal = null; // what the way round leads to now (no way-point open), for the second cat's pin
  const router = () => {
    if (route !== undefined) return route;
    const area = /** @type {{ areaData?: import('../cueroute.js').RouteArea, walk?: { areaData?: import('../cueroute.js').RouteArea } }} */ (/** @type {unknown} */ (host));
    const data = area.areaData ?? area.walk?.areaData ?? null;
    route = cueRouteOn() && data?.bounds ? createCueRoute({ area: data, ground: /** @type {never} */ (host.ground) }) : null;
    if (route) {
      const r = route;
      ses2.cueRoute = { pinFor(pos, pin) { if (!routeGoal) return null; const a = r.aim(1, pos, routeGoal, now); pin2.x = a.x; pin2.z = a.z; pin2.still = pin.still; return pin2; } };
    }
    return route;
  };
  // the point to show for the goal `g`: the next turn of the way round, or `g` itself
  const routed = (/** @type {Pt} */ g, /** @type {Pt} */ cat) => { const r = router(); if (!r) return g; r.work(ROUTE_MS); const a = r.aim(0, cat, g, now); return a === g ? g : { x: a.x, z: a.z }; };

  const dropTrail = () => { if (cur?.trail) { cur.trail.dispose(); cur.trail = null; } };
  const ensureCueCardStyle = () => {
    const doc = typeof globalThis.document !== 'undefined' ? globalThis.document : null;
    if (!doc) return;
    const id = 'hud-story-cue-style';
    if (doc.getElementById(id)) return;
    const st = doc.createElement('style');
    st.id = id;
    st.textContent = '#hud-story-cue{position:absolute;left:50%;top:calc(max(16px,env(safe-area-inset-top)) + 64px);transform:translateX(-50%);width:max-content;max-width:min(520px,calc(100vw - 48px));text-align:center;white-space:pre-line;pointer-events:none;background:rgba(20,26,38,0.6);border-radius:12px;padding:8px 14px;font-size:18px;font-weight:700;text-shadow:0 1px 1px rgba(0,0,0,0.6);overflow-wrap:anywhere;opacity:0;transition:opacity 0.5s ease}#hud-story-cue.on{opacity:1}@media (max-width:600px){#hud-story-cue{top:calc(max(16px,env(safe-area-inset-top)) + 240px);font-size:16px}}#hud-story-cue.reduced{transition:none}html.tv #hud-story-cue{top:calc(var(--tv-s,1)*76px);font-size:calc(32px*var(--tv-s,1));max-width:calc(900px*var(--tv-s,1));padding:calc(10px*var(--tv-s,1))calc(22px*var(--tv-s,1));border-radius:calc(16px*var(--tv-s,1))}';
    (doc.head ?? doc.documentElement)?.appendChild(st); // (a page with no head draws the words unstyled: never a throw that ends the marks)
  };
  const closeCueCard = () => {
    if (stopFit) { stopFit(); stopFit = null; }
    if (cueCard) { cueCard.remove(); cueCard = null; }
    if (cueMarker) { cueMarker.remove(); cueMarker = null; }
    cueShown = '';
  };
  function closeStep() {
    if (!cur) return;
    cur.h.close();
    cur.col?.dispose();
    beacon.hide(); pointer?.hide();
    dropTrail();
    closeCueCard();
    cur = null;
  }
  // the world answers: a round white and pink burst where the step was, never a gold star
  function answer(/** @type {Pt | null} */ at) {
    if (!at) return;
    sharedAnswer('success', at, { session: ses, walk });
  }
  function stopBeat() { beat?.dispose(); beat = null; }
  // A mark that throws ends the marks for this walk, never the story: every cue object is taken down, the Call rings too (no engine is left to
  // move or hide them), and the warning is given once (the engine is off from then on).
  function breakMarks(/** @type {string} */ what, /** @type {unknown} */ err) {
    broken = true;
    try { stopBeat(); closeStep(); syncStars(NONE, null); } catch { /* going anyway: the marks are off */ }
    rings.obj.visible = false; beacon.hide(); pointer?.dispose();
    console.warn(what, err);
  }
  function showCueCard(/** @type {string} */ text) {
    if (text === cueShown && cueCard?.isConnected !== false && cueCard) return;
    closeCueCard();
    cueShown = text;
    const doc = typeof globalThis.document !== 'undefined' ? globalThis.document : null;
    if (!doc) return;
    ensureCueCardStyle();
    const hud = doc.getElementById('hud');
    if (!hud) return;
    cueCard = doc.createElement('div');
    cueCard.id = 'hud-story-cue';
    cueCard.className = reduced ? 'reduced' : '';
    cueCard.textContent = padText(padFix(text));
    cueMode = shownMode();
    hud.appendChild(cueCard);
    stopFit = placeCue(cueCard, doc);
    if (reduced) cueCard.classList.add('on');
    else { void cueCard.offsetWidth; cueCard.classList.add('on'); }
  }
  function startBeat(/** @type {Pt} */ goal, /** @type {Pt} */ cat, /** @type {string | null} */ cueText = null) {
    const cam = walk.camera;
    if (!cam || ses.glimpseHold || ses.perched || ses.fair?.riding || near(goal, cat, BEAT_FAR)) return;
    const ray = new Raycaster();
    // blocked: something solid (a tree, a wall) stands between the camera spot and the goal
    const blocked = (/** @type {{ x: number, y: number, z: number }} */ a, /** @type {{ x: number, y: number, z: number }} */ b) => {
      const from = new Vector3(a.x, a.y, a.z), to = new Vector3(b.x, b.y, b.z), len = from.distanceTo(to);
      ray.set(from, to.sub(from).normalize()); ray.far = len - 2.5; ray.camera = /** @type {never} */ (walk.camera); // (sprites need the camera)
      return ray.intersectObjects(scene.children, true).some((h) => h.object.isMesh && !h.object.name.startsWith('cue:') && h.object.visible);
    };
    // the camera spot itself must not sit inside or behind a block (a wall, a roof): nothing solid straight above it either
    const covered = (/** @type {{ x: number, y: number, z: number }} */ a) => blocked({ x: a.x, y: a.y + 5, z: a.z }, { x: a.x, y: a.y - 3, z: a.z }); // (blocked() stops 2.5 m short: this covers 5.5 m down to just under the camera)
    const f = frameBeat({ x: goal.x, y: gy(goal), z: goal.z }, cat, { blocked: (a, b) => blocked(a, b) || covered(a) });
    const stop = { x: f.pos.x, y: f.pos.y, z: f.pos.z, lookX: f.look.x, lookY: f.look.y, lookZ: f.look.z };
    stopBeat();
    if (cueText) { try { showCueCard(cueText); } catch { cueShown = cueText; } } // (the words are a help, as in update: never the end of the marks)
    const cards = cardsNow();
    const card = cards[host.place];
    const titleText = typeof card?.title === 'function' ? card.title() : (card?.title ?? null);
    beat = createGlimpseLive({ camera: cam, stops: [stop], reduced, hold: GLANCE_HOLD, session: /** @type {never} */ (ses), caption: false, title: titleText ?? undefined, skipHint: true });
  }

  // the first way-point from `i` on that she has not reached yet (reached ones are passed for good), or none: then the goal leads
  const way0 = { i: 0, at: /** @type {Pt | null} */ (null) };
  function nextWay(/** @type {Cue} */ c, /** @type {number} */ i, /** @type {Pt} */ cat) {
    const n = viaCount(c.via);
    while (i < n && near(viaAt(/** @type {Pt | readonly Pt[]} */ (c.via), i), cat, VIA_REACHED)) i++;
    way0.i = i; way0.at = i < n ? viaAt(/** @type {Pt | readonly Pt[]} */ (c.via), i) : null;
    return way0;
  }

  function open(/** @type {Cue} */ c, /** @type {Pt} */ cat) {
    const way = nextWay(c, 0, cat);
    const aim = way.at ?? c.goal ?? c.caller ?? c.take?.[0] ?? cat;
    const me = /** @type {NonNullable<typeof cur>} */ ({ key: c.key, n: c.n ?? 0, goal: c.goal ?? null, setAt: at(aim), caller: c.caller ?? null, line: c.line ?? null, h: /** @type {never} */ (null), col: null, trail: null, trailLeft: 0, beatIn: age < BEAT_FIRST ? BEAT_FIRST - age : 0.4, via: way.i, way: way.at, turnIn: TURN_AFTER, turns: null });
    me.h = openStep({
      kind: 'story', target: at(aim), place: host.place, session: /** @type {never} */ (session),
      hooks: {
        head: (t) => { ses.notice = { at: { x: t.x, y: gy(t) + 1, z: t.z }, until: now + HEAD_SECONDS, kind: 'perk' }; },
        pillar: (on) => {
          me.col?.dispose(); me.col = null;
          const g = me.shown ?? me.way ?? me.goal ?? me.setAt;
          if (on && g) { me.col = pillar({ x: g.x, y: gy(g), z: g.z }, { keep: PILLAR_KEEP, tag: { cls: 0, next: true } }); scene.add(me.col.obj); }
        },
        trail: (t) => {
          me.trail?.dispose();
          const c0 = host.cat.position, n = Math.max(3, Math.min(10, Math.round(Math.hypot(t.x - c0.x, t.z - c0.z) / 1.5)));
          me.trail = pawTrail({ x: c0.x, y: c0.y ?? gy(c0), z: c0.z }, t, { steps: n, ...trailRoute(host.place, c0, t) }); // (from her paws: she may be on a roof)
          scene.add(me.trail.obj);
          me.trailLeft = TRAIL_SECONDS;
        },
        line: () => { walk.audio?.meow?.(0.6, 0.8); me.line?.(); },
      },
    });
    cur = me;
  }

  function starByKey(/** @type {string} */ key) {
    for (let i = 0; i < stars.length; i++) if (stars[i].key === key) return stars[i];
    return null;
  }
  function starAt(/** @type {Pt} */ p) {
    for (let i = 0; i < stars.length; i++) { const s = stars[i]; if (s.x === p.x && s.z === p.z && s.level === p.level) return s; }
    return null;
  }
  // Every frame, so nothing is made unless the list changed (a story may hand over fresh objects each time: they are matched by id, else by spot).
  function syncStars(/** @type {readonly Pt[]} */ list, /** @type {Pt | null} */ cat) {
    sweep++;
    let nearest = -1;
    if (list.length > 0 && cat) {
      let minDist = Infinity;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const d = Math.hypot(cat.x - p.x, cat.z - p.z);
        if (d < minDist) { minDist = d; nearest = i; }
      }
    }
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      let key = p.id, s = key == null ? starAt(p) : starByKey(key), made = false;
      if (!s) {
        key ??= `${p.x.toFixed(1)},${p.z.toFixed(1)},${p.level ?? ''}`;
        s = starByKey(key);
        if (!s) {
          s = { key, x: NaN, z: NaN, level: undefined, t: twinkle({ x: p.x, y: gy(p) + (p.up ?? 0), z: p.z }, { reduced, job: true, tag: { cls: 0, task: cur?.key ?? '', next: i === nearest } }), seen: sweep };
          scene.add(s.t.obj); stars.push(s); made = true;
        }
        if (p.id == null) { s.x = p.x; s.z = p.z; s.level = p.level; }
      }
      if (p.id && !made) { s.t.obj.position.x = p.x; s.t.obj.position.z = p.z; } // (a thing adrift)
      s.seen = sweep;
    }
    for (let i = stars.length - 1; i >= 0; i--) if (stars[i].seen !== sweep) { stars[i].t.dispose(); stars.splice(i, 1); }
  }

  /** @param {number} dt @param {Pt} cat @param {{ cue?: () => Cue | null } | Cue | null} from */
  function tick(dt, cat, from) {
    const c = from && 'cue' in from ? from.cue?.() ?? null : /** @type {Cue | null} */ (from && 'key' in from ? from : null);
    age += dt; now += dt;
    if (!c) {
      if (cur) answer(cur.goal ?? cur.caller);
      stopBeat(); closeStep(); syncStars(NONE, cat); // (the beat too: with no cue, as with a second cat in, afterCamera never ends it and glimpseHold would keep her still)
      rings.update(dt);
      return;
    }
    let event = false;
    if (!cur || cur.key !== c.key) {
      if (cur) answer(cur.goal ?? cur.caller);
      closeStep();
      open(c, cat);
      event = true;
    } else if ((c.n ?? 0) !== cur.n) { cur.n = c.n ?? 0; event = true; }
    const me = /** @type {NonNullable<typeof cur>} */ (cur);
    me.caller = c.caller ?? null; me.line = c.line ?? me.line; me.goal = c.goal ?? null;
    const way = nextWay(c, c.viaLive ? 0 : me.via, cat), passed = c.viaLive ? !!(me.way && way.at !== me.way && near(me.way, cat, VIA_REACHED + 1)) : way.i !== me.via; // (viaLive: the world hands the turns still ahead of her each frame, so the list itself is the progress)
    me.via = way.i; me.way = way.at;
    me.thing = me.way ?? me.goal ?? nearestOf(c.take, cat) ?? me.caller; // (a moving goal, the jay: its mark moves with it)
    const goalAt = me.way ?? me.goal ?? me.caller ?? c.take?.[0];
    routeGoal = !me.way && goalAt ? goalAt : null; // (a hand-written way-point stays in force: no way round while one leads)
    const aim = routeGoal ? routed(routeGoal, cat) : goalAt;
    me.shown = aim ?? null;
    if (passed) event = true; // (a way-point reached is progress: the help clock starts again, the pin moves on)
    if (aim && me.setAt && !near(aim, me.setAt, MOVED)) { me.setAt = at(aim); if (event) me.h.setTarget(me.setAt); else me.h.moveTarget(me.setAt); } // (a walking goal keeps the help clock: review 2026-12-09, finding 7)
    if (aim && me.col) { me.col.obj.position.set(aim.x, gy(aim), aim.z); }
    if (!card || card.isConnected === false) card = globalThis.document?.querySelector?.('[data-story-card]');
    const cardUp = !!(card && /** @type {HTMLElement} */ (card).style.display !== 'none');
    const jobOpen = !!ses.job?.active; // (story first: one thing to do at a time; a light job's own card says what to do, the story line comes back when it is done or left)
    if (cueCard) cueCard.style.visibility = cardUp || jobOpen ? 'hidden' : ''; // (a card is open: the pin's line waits under it, never on top of its words)
    if (cueCard && cueShown && cueMode !== shownMode()) { cueCard.textContent = padText(padFix(cueShown)); cueMode = shownMode(); }
    if (c.cueText && !cardUp && !jobOpen && c.cueText !== cueShown) { try { showCueCard(c.cueText); } catch { cueShown = c.cueText; } } // (the words are a help: a page that cannot draw them never ends the marks) // (every step, near or far, in a nook or after the game took a step: one quiet line, no second box)
    const paused = !!(c.paused || ses.rest|| ses.chasing || ses.glimpseHold || ses.fair?.riding || cardUp);
    frame.event = event; frame.paused = paused;
    me.h.update(dt, cat, frame);
    me.col?.update(dt, cat);
    if (me.trail && (me.trailLeft -= dt) <= 0) dropTrail();
    const turning = turnStep(me, dt, cat, paused || jobOpen || !!c.paused || c.turn === false, goalAt ?? aim, walk.player, reduced); // (turn: false: a story that turns the view itself, Long Dry's moor and gorge)
    if (me.beatIn > 0 && !event && !c.paused && !cardUp && me.turns?.length === 0) { // (the beat waits for the card: the light is seen after it closes; where her look can turn, the turn leads and no beat flies)
      me.beatIn -= dt;
      if (me.beatIn <= 0 && aim && !beat && c.beat !== false) startBeat(goalAt ?? aim, cat, c.cueText ?? null); // (the camera beat looks at the goal itself)
    }
    markThing(me, cat, cardUp || jobOpen || !!beat || turning);
    syncStars(c.take ?? NONE, cat);
    for (let i = 0; i < stars.length; i++) stars[i].t.update(dt, cat);
    rings.update(dt);
  }
  // the tall light on the thing (none while the gold Pillar stands: one tall mark), and the edge pointer while it is off screen (none in a split
  // screen: each half draws its own, coop/splithud.js; none under a card, a job or the camera beat)
  function markThing(/** @type {NonNullable<typeof cur>} */ me, /** @type {Pt} */ cat, /** @type {boolean} */ hush) {
    const t = me.thing;
    beacon.place(t && !me.col ? t : null, t ? gy(t) : 0, cat);
    const doc = globalThis.document;
    if (!t || hush || !doc || doc.documentElement?.classList?.contains?.('coop-split')) { pointer?.hide(); return; }
    if (!pointer) { const hud = doc.getElementById?.('hud'); if (!hud) return; pointer = edgePointer(hud, { once: reduced }); }
    thingAt.x = t.x; thingAt.z = t.z; thingAt.y = gy(t) + 1;
    pointer.update(/** @type {never} */ (walk.camera), cat, thingAt);
  }

  return {
    /** Each frame, with what the story's cue() says (null: no step is open). */
    update(/** @type {number} */ dt, /** @type {Pt} */ cat, /** @type {{ cue?: () => Cue | null } | Cue | null} */ from) {
      if (broken) return;
      try { tick(dt, cat, from); } catch (err) { breakMarks('cue marks off:', err); } // (a mark must never end a story)
    },
    /** After the walk's own camera is placed: the beat writes the camera. */
    afterCamera(/** @type {number} */ dt) {
      if (!beat || broken) return;
      try {
        beat.update(dt);
        if (!beat.active) stopBeat(); // (the words stay: they go with the step, closeStep)
      } catch (err) { breakMarks('cue beat off:', err); }
    },
    get open() { return cur?.key ?? null; },
    dispose() {
      closeStep(); syncStars(NONE, null); stopBeat(); closeCueCard();
      rings.dispose(); beacon.dispose(); pointer?.dispose();
      if (route && ses2.cueRoute) ses2.cueRoute = null;
    },
  };
}

// the gentle turn toward the step, once a step, a moment after its card has closed (viewease.js); true while a turn runs
function turnStep(/** @type {{ turnIn: number, turns: ReturnType<typeof stepTurns> | null }} */ me, /** @type {number} */ dt, /** @type {Pt} */ cat, /** @type {boolean} */ quiet, /** @type {Pt | null | undefined} */ goal, /** @type {Parameters<typeof stepTurns>[0]} */ player, /** @type {boolean} */ reduced) {
  if (!me.turns) {
    if (quiet || !goal || (me.turnIn -= dt) > 0) return false;
    const split = !!globalThis.document?.documentElement?.classList?.contains?.('coop-split');
    me.turns = stepTurns(player, cat, { reduced, two: !!coop.two, split, second: coop.secondPlayer, secondAt: coop.secondPos });
  }
  let on = false; for (const x of me.turns) if (x.turn.update(dt, x.at() ?? cat, goal) === 'turning') on = true; // (every half's turn runs: no early stop)
  return on;
}
