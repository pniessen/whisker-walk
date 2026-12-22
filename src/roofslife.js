// =============================================================================
// THE ROOFTOPS' EVENING (Rooftops step 2). An area life (areaData.life, as the
// Gorge's): walk.js calls it once per walk, main.js calls update() every
// frame, endWalk calls dispose().
//
// ALWAYS EVENING. The Rooftops has its own evening sky, so a walk there
// always has the dusk look (walk.js's eveningLook): render/dusk.js's lights,
// the lamps lit, the stars and the moon. This file deepens it over the walk:
// the sky starts at the place's sunset (area.skySunset) and reaches its dusk
// (area.skyDusk) by EVENING_RAMP walk seconds, eased (eveningAt).
//   * The sky is a canvas gradient (render/sky.js), so it is rebuilt only when
//     the step floor(eveningAt(t) * EVENING_STEPS) changes: once at the start
//     and six times on the way. The old texture is disposed each time (sky.js
//     memoises them, and a disposed texture is uploaded again if it is used
//     again). The last one is let go by dispose(): the walk's teardown does not
//     reach scene.background, and three keeps a cube map of it until then.
//   * The fog colour (the sky's horizon, which fog must agree with) and the
//     sun's and the fill's intensities follow every frame, set on the objects
//     the walk already has: nothing is allocated between steps.
//   * The sun and the fill start brighter, by SUNSET_SUN and SUNSET_FILL, and
//     end at what applyDusk set (read once, when the life is made).
//   * The sky glow (roofs.js's additive band low round the horizon,
//     area.skyGlow) is coloured every frame, its material's colour moved
//     channel by channel from its userData.skyGlow.sunset to .dusk by
//     eveningAt: warm and strong at sunset, rose and weaker at dusk. It is set
//     in place, like the fog.
//   * The take-off glows (roofs.js's merged disc mesh, area.markGlow): their
//     material's opacity moves from userData.glowOpacity.sunset (strong, on
//     the sunlit felt) to .dusk (soft, a hint, not a puddle) by eveningAt,
//     every frame, on the walk's own copy of the material (beauty Task D).
//
// THE BUS (busAt) runs along the street below, x from BUS.x0 to BUS.x1 over
// BUS.run seconds, once every BUS.every; between runs, and while it is inside
// the arches at either end of the street (BUS.seen), it is hidden.
//
// WALK TIME. The evening and the bus are functions of the walk's own seconds:
// the sum of the dt each update is given. main.js's second argument is its
// app clock (it runs on from walk to walk, and through a pause), so it is not
// read: every walk starts at sunset, and a pause holds the evening still.
// Nothing here draws on a random stream or the network.
//
// THE FLOCK (Rooftops step 3, world/roofsbirds.js): where the place has bird
// perches (area.birdPerches), the life makes the fourteen birds, hands them
// her spot and the camera every frame, and takes them away at the walk's end.
// It hands them the walk's critters (the birds are critters for tag; the
// flock flies them) and her walks here before this one, and the guide's
// memory: the context's `guideStore` where it has one (the picture pages'),
// else the device's (roofsbirds.js deviceGuideStore). update() runs after
// critters.update (main.js), so the flock's spots are the critters' this
// frame. A record without perches (older tests' fake areas) has no flock.
//
// THE WIND (Rooftops step 3, Task 5, world/roofsair.js): every frame the
// washing's clock (area.washSway's uWashT) is set to walk seconds, and its
// amplitude to WASH.amp, or 0 under reduced motion (a still downwind lean).
// Where the place has smoking pots (area.smokePots) the life makes the smoke,
// runs it on walk seconds (half speed under reduced motion: roofsair.js) and
// takes it away at the walk's end.
//
// THE WINDOWS (beauty ROF-1, world/roofsglow.js): the windows' flicker runs on
// walk seconds, off under reduced motion and on the low tiers.
//
// THE SLEEPING CATS (Rooftops step 3, Task 6, S1): the two house cats on their
// sills (area.sleepers, roofs.js) breathe, every frame and under reduced
// motion too: scale.y = 1 + BREATH.amp * sin(BREATH.rate * t + i), t walk
// seconds, i the sleeper's place in the list. Nothing else reads them.
//
// ...AND THEY STIR (fix wave): a sleeper's STIR.sniff walk seconds of her
// nose within STIR.r of it (and her paws within STIR.dy of its sill) wake it a
// little (stirSleeper below, a pure machine): it lifts its head and turns,
// over STIR.stir s, then dozes again for STIR.doze s before it will stir once
// more. The first stir of a walk says one line (a discovery toast, no points:
// the log's key roofs-sleeper-<id>). Under reduced motion it still stirs and
// says its line, but nothing moves. Walk seconds only: no clock, no random.
//
// THE SIX FINDS (Rooftops step 5, world/roofsmoments.js): where the place has
// its discoveries (area.anchors.discoveries) the life makes the moments with
// the walk's log and progression (walk.js's context; a picture page has
// none, and then nothing is noted), and hands them her spot, the camera and
// her session every frame, after the flock: update's fifth argument (main.js).
// An older caller's four arguments still work (no session: no perch).
//   * Their looks (Task 5): the warm chimney's smoke ring (one mesh, where
//     the place has its pots), the attic's pane under the skylight (one mesh,
//     where there is a page: the context's `doc`, else the game's document;
//     none headless), the moon over the screen from the telescope, and the
//     view from the vane, which leans the camera player.update placed (so the
//     moments run after it: main.js calls this after player.update).
//
// THE BIRDS' SOUNDS (Rooftops step 5, world/roofssound.js): where there is a
// flock and the context has the game's `audio`, the life hears it every
// frame after the flock (so a take-off or a landing is this frame's): the
// loft's cooing, pigeons, sparrows, gulls and wings, by her distance. Silent
// while the game is muted (audio.isMuted), and a picture page hands no audio.
// =============================================================================
import { Vector3 } from 'three';
import { bus as events } from './events.js';
import { phrase } from './clanphrases.js';
import { createClockTicker } from './world/clockhands.js';
import { skyBackground } from './render/sky.js';
import { BUS, ROOFS_SLEEPERS, TELESCOPE_CRATE } from './world/roofsplan.js';
import { createRoofsBirds } from './world/roofsbirds.js';
import { GUIDE } from './world/roofsflock.js';
import { WASH, createRoofsSmoke } from './world/roofsair.js';
import { setLights } from './world/roofslights.js';
import { createRoofsMoments } from './world/roofsmoments.js';
import { createRoofsSound } from './world/roofssound.js';
import { createRoofsSkyDress } from './world/roofssky.js';
import { createRoofDrips } from './world/roofsdrips.js';
import { noticeScale } from './catstats/effects.js';
import { catStars, walkedId } from './catstats/held.js';

export const EVENING_RAMP = 240; // s, sunset to dusk
export const EVENING_STEPS = 6; // the sky's rebuilds on the way
export const SUNSET_SUN = 1.8; // x the dusk sun, at the start
export const SUNSET_FILL = 1.3; // x the dusk fill, at the start
// The lit windows, clock faces and garden bulbs: GLOW.sunset of their built
// brightness at sunset, all of it at dusk (by eveningAt); the bulbs breathe
// GLOW.breathe about it, a swell every 2pi / GLOW.rate s, still under reduced motion.
export const GLOW = Object.freeze({ sunset: 0.55, breathe: 0.06, rate: 1.1 });
export const BREATH = Object.freeze({ amp: 0.02, rate: 1.3 }); // the sleeping cats': under 3%, a breath every 4.8 s

// The stirring sleeper: a sniff of STIR.sniff s within STIR.r m (paws within
// STIR.dy of the sill) wakes it a little for STIR.stir s, then it dozes
// STIR.doze s (it cannot be stirred again) and sleeps as before. A stealthy
// cat's nose must stay a little longer (catstats/effects.js noticeScale).
export const STIR = Object.freeze({ r: 1.6, dy: 1.0, sniff: 0.6, stir: 3, doze: 10 });
export const newSleeper = () => ({ phase: 'asleep', t: 0, near: 0 });
// One step: s = { phase, t, near } changes in place; returns 'stir' on the frame it wakes, else null.
export function stirSleeper(s, dt, isNear, sniff = /** @type {number} */ (STIR.sniff)) {
  if (s.phase === 'asleep') {
    s.near = isNear ? s.near + dt : Math.max(0, s.near - dt);
    if (s.near < sniff) return null;
    s.phase = 'stirring';
    s.t = 0;
    s.near = 0;
    return 'stir';
  }
  s.t += dt;
  if (s.phase === 'stirring' && s.t >= STIR.stir) {
    s.phase = 'dozing';
    s.t = 0;
  } else if (s.phase === 'dozing' && s.t >= STIR.doze) {
    s.phase = 'asleep';
    s.t = 0;
  }
  return null;
}
// How far it has stirred, 0..1 (a swell up and down over STIR.stir).
export const stirLift = (s) => (s.phase === 'stirring' ? Math.sin(Math.PI * Math.min(1, s.t / STIR.stir)) ** 2 : 0);

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// How far into the evening walk second `t` is: 0 at sunset, 1 at dusk.
export function eveningAt(t) {
  return smoothstep(0, EVENING_RAMP, t);
}

// Two sRGB hex colours mixed channel by channel (k 0: a, 1: b), as a hex.
export function mixHex(a, b, k) {
  const ch = (s) => {
    const p = (a >> s) & 255;
    const q = (b >> s) & 255;
    return Math.round(p + (q - p) * k);
  };
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// Where the bus is at walk second `t`: out.x, out.z, out.visible. Pure.
export function busAt(t, out = {}) {
  const phase = ((t % BUS.every) + BUS.every) % BUS.every;
  const running = phase < BUS.run;
  out.x = running ? BUS.x0 + ((BUS.x1 - BUS.x0) * phase) / BUS.run : BUS.x0;
  out.z = BUS.z;
  out.visible = running && out.x >= BUS.seen[0] && out.x <= BUS.seen[1];
  return out;
}

// createRoofsLife(area) -> (ctx) => { update(dt, t, catPos, camera, session), dispose() }.
// `area` is the built record (its skySunset, skyDusk, skyGlow, markGlow, bus,
// birdPerches, washSway, smokePots, sleepers and anchors); ctx is walk.js's life context ({ scene, sun, fill,
// critters, visits, reducedMotion, log, progression, viewYaw, ... }), or a picture
// page's (which may add a `guideStore`).
export function createRoofsLife(area) {
  return ({ scene, sun, fill, critters, visits, reducedMotion, guideStore, log, progression, doc, audio, viewYaw, now, tier, weather = /** @type {{ isRaining?: () => boolean } | null} */ (null) }) => {
    const from = area.skySunset;
    const to = area.skyDusk;
    const sunEnd = sun.intensity;
    const fillEnd = fill.intensity;
    const bus = area.bus ?? null;
    const glow = area.skyGlow ?? null;
    const glowFrom = glow?.userData.skyGlow.sunset;
    const glowTo = glow?.userData.skyGlow.dusk;
    const marks = area.markGlow ?? null;
    const marksFrom = marks?.userData.glowOpacity.sunset;
    const marksTo = marks?.userData.glowOpacity.dusk;
    const lights = area.eveningLights ?? null;
    const lit = lights ? Object.values(lights).filter(Boolean) : [];
    const bulbs = lights?.bulbs ?? null;
    const at = { x: 0, z: 0, visible: false };
    let walk = 0;
    let step = -1;
    let dtLast = 0;
    let camLast = null;
    // The night sky's own dressing (world/roofssky.js): the sky canvas, the
    // stars, the moon and the clouds' light. Headless it does nothing.
    const dress = createRoofsSkyDress({ reducedMotion: reducedMotion ?? false });
    /** @type {import('three').Texture | import('three').Color | null} */ let mine = null; // the sky last put up here

    function sky(k) {
      const old = scene.background;
      const e = k / EVENING_STEPS;
      const top = mixHex(from.top, to.top, e);
      const horizon = mixHex(from.horizon, to.horizon, e);
      scene.background = mine = dress.skyTexture(top, horizon, e) ?? skyBackground(top, horizon);
      if (old && old !== scene.background && old.isTexture) old.dispose();
    }

    function apply() {
      const e = eveningAt(walk);
      const k = Math.floor(e * EVENING_STEPS);
      if (k !== step) {
        step = k;
        sky(k);
      }
      scene.fog?.color.setHex(mixHex(from.horizon, to.horizon, e));
      sun.intensity = sunEnd * (SUNSET_SUN + (1 - SUNSET_SUN) * e);
      fill.intensity = fillEnd * (SUNSET_FILL + (1 - SUNSET_FILL) * e);
      if (glow) {
        glow.material.color.setRGB(
          glowFrom[0] + (glowTo[0] - glowFrom[0]) * e,
          glowFrom[1] + (glowTo[1] - glowFrom[1]) * e,
          glowFrom[2] + (glowTo[2] - glowFrom[2]) * e,
        );
      }
      if (lit.length) {
        const k = GLOW.sunset + (1 - GLOW.sunset) * e;
        for (let i = 0; i < lit.length; i++) {
          const m = lit[i];
          m.emissiveIntensity = m.userData.glowBase * (m === bulbs && !reducedMotion ? k * (1 + GLOW.breathe * Math.sin(GLOW.rate * walk)) : k);
        }
      }
      dress.update(dtLast, walk, e, camLast, scene);
      if (marks) marks.material.opacity = marksFrom + (marksTo - marksFrom) * e;
      if (bus) {
        busAt(walk, at);
        bus.position.x = at.x;
        bus.position.z = at.z;
        bus.visible = at.visible;
      }
    }

    const birds = area.birdPerches
      ? createRoofsBirds(area, { scene, critters: critters ?? null, visits: visits ?? 0, reducedMotion: reducedMotion ?? false, guideStore })
      : null;

    // PLACE JOBS (src/jobs/places/roofs.js): on a job walk the job's own white pigeon leads, so the flock's guide sits out (hidden) until the job's ending lets it back
    // (jobFlags.guideAway = false); jobQuiet(false) is the job gone. The Rooftops have no errand, so that is all it quiets.
    const jobFlags = (area.jobFlags ??= { guideAway: false });
    jobFlags.guideAway = false;
    let guideHeld = false;

    const wash = area.washSway ?? null;
    const washAmp = reducedMotion ? 0 : WASH.amp;
    const smoke = area.smokePots ? createRoofsSmoke(scene, area.smokePots, { reducedMotion: reducedMotion ?? false }) : null;
    // The windows' flicker (world/roofsglow.js): none under reduced motion or on a low tier.
    const flick = lights?.windows?.userData.flicker ?? null;
    const flickAmp = reducedMotion || tier?.name === 'low' || tier?.shadows === false ? 0 : 1;
    // The damp patches on the flat roofs (world/roofspuddles.js): none on a low tier.
    const damp = area.roofPuddles ?? null;
    if (damp && (tier?.name === 'low' || tier?.shadows === false)) {
      damp.removeFromParent();
      damp.geometry.dispose();
      damp.material.dispose();
    }
    // The rain drips off the outlets and the garages' gutter (world/roofsdrips.js): only while it rains; none on lite, half on low, held under reduced motion.
    const drips = area.roofDrips ? createRoofDrips(scene, { spots: area.roofDrips, tier, reducedMotion: reducedMotion ?? false, weather }) : null;
    // The string lights between the aerials (world/roofslights.js): lit by the windows' own evening; no shimmer under reduced motion, wires only on a low tier.
    const strings = area.stringLights ?? null;
    const lowTier = tier?.name === 'low' || tier?.shadows === false;
    function wind() {
      if (strings) setLights(strings, { evening: eveningAt(walk), walk, still: reducedMotion || lowTier, wiresOnly: lowTier });
      if (flick) {
        flick.uFlickT.value = walk;
        flick.uFlickAmp.value = flickAmp;
      }
      if (wash) {
        wash.uWashT.value = walk;
        wash.uWashAmp.value = washAmp;
      }
      smoke?.update(walk);
      drips?.update(walk);
    }

    const sleepers = area.sleepers ?? [];
    const stirs = sleepers.map(() => newSleeper());
    const sniff = STIR.sniff / noticeScale({ stealth: catStars(progression?.state, walkedId(progression?.state), 'stealth') });
    function breathe() {
      for (let i = 0; i < sleepers.length; i++) {
        const m = sleepers[i];
        const lift = reducedMotion ? 0 : stirLift(stirs[i]);
        m.scale.y = 1 + BREATH.amp * Math.sin(BREATH.rate * walk + i) + 0.06 * lift;
        m.rotation.y = (ROOFS_SLEEPERS[i]?.yaw ?? m.rotation.y) + (ROOFS_SLEEPERS[i]?.mirror ? -0.25 : 0.25) * lift;
      }
    }
    function stir(dt, catPos) {
      for (let i = 0; i < sleepers.length; i++) {
        const m = sleepers[i];
        const near = !!catPos && Math.abs(catPos.y - m.position.y) <= STIR.dy && Math.hypot(catPos.x - m.position.x, catPos.z - m.position.z) <= STIR.r;
        if (stirSleeper(stirs[i], dt, near, sniff) !== 'stir') continue;
        const key = `roofs-sleeper-${ROOFS_SLEEPERS[i]?.id ?? i}`;
        if (log && log.count(key) === 0) {
          log.mark(key);
          events.emit('discovery', { type: 'greenhousenote', key, label: phrase('roofs.sleeper.stir'), points: 0, repeat: false });
        }
      }
    }

    // The page the moon and the attic's pane are made on: the context's (a
    // test's), else the game's own; headless there is none, and no pane.
    const page = doc !== undefined ? doc : (globalThis.document ?? null);
    const moments = area.anchors?.discoveries
      ? createRoofsMoments(area, { log, progression, birds, scene, reducedMotion: reducedMotion ?? false, doc: page, viewYaw })
      : null;

    // The birds' sounds (world/roofssound.js): where there is a flock and the
    // walk's audio; silent while the game is muted.
    const sound = birds && audio ? createRoofsSound(audio, { birds, loft: area.anchors?.discoveries?.loft ?? null }) : null;

    // The tower's hands at the real local time (`now`, a Date's source, is a
    // test's or a picture's to fake): redrawn when the minute moves and the
    // faces are in view, looked at once a second.
    const tower = area.clockTower ?? null;
    const probe = new Vector3();
    let seen = /** @type {import('three').Camera | null} */ (null);
    const inView = () => {
      if (!seen) return true; // no camera (a picture page): draw
      probe.set(tower.focus.x, tower.focus.y, tower.focus.z).applyMatrix4(seen.matrixWorldInverse);
      if (probe.z > 3) return false; // behind her
      probe.applyMatrix4(seen.projectionMatrix);
      return Math.abs(probe.x) < 1.4 && Math.abs(probe.y) < 1.4;
    };
    const clock = tower
      ? createClockTicker({ now: now ?? (() => new Date()), visible: inView, apply: (m) => tower.redraw(m) })
      : null;

    apply(); // the first frame is already sunset
    wind();
    breathe();
    return {
      update(dt, t, catPos = null, camera = null, session = null) {
        walk += dt;
        dtLast = dt;
        camLast = camera;
        apply();
        wind();
        stir(dt, catPos);
        breathe();
        if (clock) {
          seen = camera;
          clock.update(dt);
        }
        if (jobFlags.guideAway !== guideHeld) { guideHeld = jobFlags.guideAway; birds?.hold(GUIDE.bird, guideHeld); }
        birds?.gazeAt(jobFlags.lookUp ?? null); // a job's kite (jobs/notice.js): the pigeons look up at it
        birds?.update(dt, catPos, camera);
        moments?.update(dt, catPos, camera, session);
        sound?.update(dt, catPos);
      },
      jobQuiet(/** @type {boolean} */ on) { jobFlags.guideAway = on; },
      lift: (/** @type {{ x: number, y: number, z: number }} */ cat) => telescopeLift(area.anchors?.discoveries?.telescope, cat),
      dispose() {
        // mine, and what the scene holds now (rain gives an earlier sky back before this)
        for (const s of new Set([mine, scene.background])) if (s && 'isTexture' in s) s.dispose();
        dress.dispose();
        sound?.dispose();
        moments?.dispose();
        birds?.dispose();
        smoke?.dispose();
        drips?.dispose();
        sleepers.forEach((s, i) => { s.scale.y = 1; s.rotation.y = ROOFS_SLEEPERS[i]?.yaw ?? s.rotation.y; });
        for (const m of lit) m.emissiveIntensity = m.userData.glowBase;
        if (flick) flick.uFlickAmp.value = 0;
      },
    };
  };
}

// THE TELESCOPE BY ONE BUTTON (the owner, 2026-12-10): near it, E hops onto the crate and looks (game/interactactions.js doLift; the moon is
// roofsmoments.js's, from the perch). Up there the line says what she is seeing. `at` = the find's anchor, on the shop's roof.
const SCOPE_R = 3.5; // m across
export function telescopeLift(/** @type {{ y: number } | null | undefined} */ at, /** @type {{ x: number, y: number, z: number }} */ cat) {
  if (!at || cat.y > at.y + 1.5 || at.y - cat.y > 4) return null;
  const top = at.y + TELESCOPE_CRATE.s, d = Math.hypot(cat.x - TELESCOPE_CRATE.x, cat.z - TELESCOPE_CRATE.z);
  if (d > SCOPE_R) return null;
  if (d < 0.1 && cat.y > top - 0.1) return { line: phrase('roofs.find.telescope') };
  return { x: TELESCOPE_CRATE.x, y: top, z: TELESCOPE_CRATE.z, line: 'E — look through the telescope' };
}
