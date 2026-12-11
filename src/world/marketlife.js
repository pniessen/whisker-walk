// =============================================================================
// THE MARKET'S LIFE (Market step 3). The square's area life (areaData.life):
// walk.js makes it once per walk with its context ({ scene, dusk,
// reducedMotion, ... }), main.js calls update(dt, t, catPos, camera, session)
// every frame, endWalk calls dispose(). Part of the Market chunk.
//
// THE LOOK. It sets the square's dusk once, as the old look hook did
// (setMarketDusk: the lanterns lit and the stalls packed up on a dusk walk).
//
// THE APPLES (V1, world/marketfruit.js). Each frame, until it has happened, it
// looks for the fruit stall's crate (the tippable of kind 'applecrate') in
// session.tippables.list turning `tipped`, by her paw (tip) or her partner's
// (tipById, the `tip` net event): both screens see the same entry go over.
// Once it is nearly over (ROLL_AT) it makes the six apples once, on paths
// over the plan's square (PLAN_AREA) from the crate's spot and the tipped crate's yaw (its group.rotation.y, which tippables.js derives from
// the spot, so it is the same on both screens), and rolls them on walk
// seconds.
//
// THE PETALS (V2). It watches session.knockables for the flower stall's
// bucket (MARKET_BUCKET_ID) to land (down, its fall played out), on either
// screen, and then shows the petals, made at the start, hidden, round the
// bucket's curated landing spot. Once. The bucket holds a bunch of blooms
// (marketfruit.js createBucketBlooms), put in the knockable's own group the
// first frame it sees it, so they fall with it.
//
// THE STREET MUSICIAN (V7, world/marketfolk.js). When the walk hands it the
// people factory (ctx.people, the pack's createPeopleKit), it stands one
// person at the plan's pitch (MUSICIAN), built through the one figure
// function the stallholders use, bowing a fiddle on the walk's seconds. They
// never move. No factory (the picture pages, the plain tests): nobody. Each
// frame they are near or far detail by her distance (ctx.lodNear, the live
// rung's near distance, comes with the factory; the figure's switch).
//
// THE SOUNDS (V9, world/marketsound.js). When the walk hands it the game's
// audio (ctx.audio), the tune by the musician, the pigeons' coos (the walk's
// pigeons, ctx.critters' birds that read as pigeons; their patch,
// PIGEON_PATCH, without critters), the chatter by the four treat stalls; the
// bicycle's bell (below). All silent, the context never asked for, while the
// game is muted.
//
// THE BREEZE AND THE SMOKE (beauty pass 2). Each frame the walk's seconds go to the awnings' and the
// bunting's cloth shader (area.flutter: uMkT; marketparts.js addFlutter), and the three smoking
// chimneys' puffs (area.chimneys, the Rooftops' own smoke, roofsair.js) are moved. Under reduced
// motion the cloth holds still (amplitude 0) and the smoke runs at its half speed; on the lite rung
// (no shadows, or rung 3 and up) neither is drawn.
//
// THE SQUARE REACTS AND LIVES (beauty pass 3, world/marketreact.js). Each frame the life drives the
// shared uniforms (area.react): the part of the day (the cobbles' and paint's tone: cool morning,
// bright midday, warm evening, over DAY_PERIOD walk seconds; a dusk walk stays warm), a drifting
// cloud's shadow, the rings her paws send over a puddle, the wishing-coins' glint (more as she
// nears the fountain), the pool's glints, and how hard the awnings and bunting sway as she brushes
// past; now and then a gust lifts the whole breeze. Under reduced motion the clock for all this
// stands still (no cloud, no gust, no rings, no sway; the glints are steady); on the lite rung
// only the tone remains. The part of the day also goes to the sounds (marketsound.js setPart).
//
// THE SIX FINDS (V6, world/marketfinds.js findAt). Every frame it fills one
// spot from her paws (catPos), the session (rest, perched, the cat's heading),
// her paws' own speed over the frame (a perch snap or a respawn not counted:
// the walk's session holds no player, so this is the speed), how long she has stood
// still, a pigeon taking off near her this frame, and the apple crate going
// over this frame, and asks findAt which of the six she is at. A find not yet
// seen this walk is noted on her save (noteMarketFind: the first time ever
// pays AWARDS.marketfind and says its line; every walk counts once on its
// page, by the discovery log's key, so a walk picked up again counts nothing
// twice).
//   * Without a log or a progression (the picture pages) nothing is noted;
//     the moments still play.
//   * In a room each device runs its own walk, so each player is noted on her
//     own save, once. The crate's going over is the tippable's `tipped`, the
//     same on both screens (her paw or her partner's, the `tip` event).
//   * STILL is the Rooftops' (roofsmoments.js): her paws within STILL_EPS of
//     where she came to rest; a step further starts it again. It also starts
//     again when a rest (a drink, a nap) ends, so standing on at the fountain
//     after a drink is not listening to the musician 2 m off.
//   * A PIGEON TAKES OFF when one of the walk's pigeons turns `fleeing`
//     (critters.js: she came within its reach, or a meow); the nearest that
//     did this frame is the spot's pigeonFlush.
//
// THE BICYCLE (V8). When she lands in its basket (session.perched on the
// basket's perch), the bicycle (area.bicycle, its own group) rocks on its
// stand, ±BASKET_ROCK.amp about its own length, dying away over
// BASKET_ROCK.secs, and its bell rings twice (sound.bell()). Every landing,
// not only the first. Under reduced motion it is held still, and still rings.
// When her partner lands in it (a remote's cat at the basket, up at its
// height: remotecats.js entry.h), it rocks the same, and the bell rings as
// loud as she is near (loudness(d, BELL.ear)), or not at all out of earshot.
// Nothing is sent: each screen sees each cat land.
//
// Nothing per frame allocates: the watches are index loops over the session's
// own lists and the life's own arrays, the spot is one object filled in place,
// and the apples write into their one InstancedMesh.
// =============================================================================
import { createDuskGlow } from './marketglow.js';
import { setMarketDusk, LANTERN_DAY, LANTERN_MAX } from './marketdusk.js';
import { MARKET_REGISTRATION, marketArea, MUSICIAN, PIGEON_PATCH, TREAT_STALLS, STALLS, stallById, CAFE } from './marketplan.js';
import { applePaths, createApples, createPetals, createBucketBlooms, rollPaths, createRollers, WOOL, WOOL_COLOURS, MARKET_WOOL_SALT } from './marketfruit.js';
import { inWatchZone } from '../marketrules.js';
import { createMusician } from './marketfolk.js';
import { createMarketSound, BELL } from './marketsound.js';
import { loudness } from './roofssound.js';
import { findAt, noteMarketFind, marketFindKey, MARKET_FIND_ANCHORS } from './marketfinds.js';
import { findMarks } from '../cues.js';
import { createErrands } from './marketerrandlive.js';
import { createRoofsSmoke } from './roofssmoke.js';
import { dayPart, toneAt, openAt, closeAt } from './marketreact.js';
import { createCreatures } from './marketcreatures.js';
import { createMarketWeather } from './marketweather.js';
import { createVista } from './marketvista.js';
import { seasonOf, applySeason, createDrift } from './marketseason.js';
import { createRhythm } from './marketrhythm.js';
import { createFest } from './marketfest.js';
import { nightOn } from './marketnight.js';
import { bus } from '../events.js';

/** @typedef {import('three').Object3D} Obj3 */
/** @typedef {NonNullable<Parameters<typeof createMarketWeather>[2]>} WeatherCtx */
/** @typedef {NonNullable<Parameters<typeof createFest>[1]>} FestCtx */
/** @typedef {{ x: number, y: number, z: number }} Pos3 */
/** @typedef {{ value: number }} NumUniform */
/** @typedef {{ lantern: { emissive?: import('three').Color, emissiveIntensity: number }, windows: { emissiveIntensity: number }, windowBoost?: number, packing: { visible: boolean }, baskets: { visible: boolean }, level?: number }} MarketLook */
/** @typedef {{ uMkPud?: { value: { x: number, y: number, z: number, w: number }[] }, uMkTone: { value: import('three').Vector3 }, uMkWet: NumUniform, uMkVig: NumUniform, uMkDay: { value: import('three').Vector2 }, uMkCat: { value: import('three').Vector3 }, uMkR: NumUniform, uMkSpark: NumUniform, uMkRip: NumUniform, uMkCloud: NumUniform, uMkSway: NumUniform }} MarketReact */
/** @typedef {{ vista: unknown, update: (...a: unknown[]) => void, dispose: () => void, glow?: number, amp?: number, gust?: number, mood?: { wet?: number } }} Weather */
/** @typedef {import('../types/walkdeps.js').LiveEntry & { group: Obj3 }} Entry */
/** @typedef {{ look?: MarketLook, anchors?: { apples?: { x: number, z: number } | null }, flutter?: { uMkAmp: NumUniform, uMkT: NumUniform }[], react?: MarketReact | null, chimneys?: unknown[], bicycle?: Obj3 | null, keepers?: Record<string, { live?: import('../types/marketrhythm.js').KeeperLive | null }>, jobFlags?: { quiet?: boolean, keeperAway?: boolean } }} MarketBuilt */
/** @typedef {{ dusk?: boolean, scene?: import('three').Scene | null, reducedMotion?: boolean, tier?: import('../types/walkdeps.js').WalkTier | null, season?: string, now?: Date, ground?: { y?: (x: number, z: number) => number } | null, force?: string, weather?: WeatherCtx['weather'], sun?: WeatherCtx['sun'], fill?: WeatherCtx['fill'], festival?: WeatherCtx['festival'], night?: WeatherCtx['night'], vista?: string, vgold?: unknown, rhythm?: string, festive?: string, voice?: string, fest?: FestCtx['fest'], vforce?: FestCtx['vforce'], street?: FestCtx['street'], visits?: FestCtx['visits'], parade?: FestCtx['parade'], people?: unknown, lodNear?: number, critters?: { list?: { type?: string, def?: { labelAs?: string }, fleeing?: boolean, group: Obj3 }[] }, audio?: Parameters<typeof createMarketSound>[0], log?: { count(key: string): number } | null, progression?: unknown, jobActive?: boolean, jobSet?: boolean }} MarketCtx */

export const MARKET_BUCKET_ID = 'market-bucket-1';
const CRATE_KIND = 'applecrate';
const BASKET_KIND = 'yarnbasket';
// The apples roll once the crate is nearly over: its tip animation (0.5 s,
// tippables.js) has this much left. Both screens play the same anim.
const ROLL_AT = 0.25;
// The paths are walked on the plan's own square, never the live record: the
// walk adds this device's own colliders to it (scratch posts, gate frames,
// rests, a birthday cake), which differ between screens (walk.js).
const PLAN_AREA = marketArea();
// The wool rolls only across calm cobbles: out of every treat stall's watch zone (a metre of margin
// round it, in its own frame) and off each hide's dash to its treat, so a ball never lands where a stallholder looks
const DASH_CLEAR = 0.6;
function woolAvoid(/** @type {number} */ x, /** @type {number} */ z) {
  for (const id of TREAT_STALLS) {
    const s = /** @type {any} */ (stallById(id));
    if (inWatchZone(s, x, z, false)) return true;
    const ax = s.hide.x, az = s.hide.z, bx = s.treat.x, bz = s.treat.z;
    const L2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2));
    if (Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)) < DASH_CLEAR) return true;
  }
  return false;
}
// still: her paws within this of where she came to rest (roofsmoments.js's)
export const STILL_EPS = 0.05; // m
// a step over this speed is a perch snap or a respawn, not her running
const SNAP_SPEED = 12; // m/s
// the bicycle's rock when a cat lands in its basket: ±amp rad about its own
// length, `hz` times a second, dying away to still over `secs`
export const BASKET_ROCK = Object.freeze({ amp: (2 * Math.PI) / 180, secs: 1.5, hz: 1.6 });
// a partner is in the basket: her cat within `near` m of it, drawn at least
// its height less `below` up (remotecats.js entry.h)
const PARTNER_IN = Object.freeze({ near: 0.15, below: 0.2 });
const BASKET = MARKET_FIND_ANCHORS.basket;

function findBy(/** @type {import('../types/walkdeps.js').LiveEntry[] | undefined | null} */ list, /** @type {'kind' | 'id'} */ key, /** @type {string} */ value) {
  if (!list) return null;
  for (let i = 0; i < list.length; i++) if (list[i][key] === value) return /** @type {Entry} */ (list[i]);
  return null;
}

// createMarketLife(area, ctx) -> { update(dt, t, catPos, camera, session), dispose(), musician, sound }.
// `area` is the built record (its look and its anchors.apples). `musician`
// and `sound` are marketfolk.js's and marketsound.js's, or null without a
// people factory or an audio.
const KEEPER_ID = 'cheese'; // the cheese stall's keeper, who sits out on a job walk (src/jobs/places/marketdata.js KEEPER_ID)
export function createMarketLife(/** @type {MarketBuilt} */ area, ctx = /** @type {MarketCtx} */ ({})) {
  setMarketDusk(area, ctx.dusk ? 1 : 0);
  const scene = ctx.scene ?? null;
  const reducedMotion = ctx.reducedMotion ?? false;
  const crateAt = area?.anchors?.apples ?? null;
  const bucketRow = /** @type {any} */ (MARKET_REGISTRATION.propSet.knockables).find((/** @type {{ id: string }} */ k) => k.id === MARKET_BUCKET_ID);
  let petals = scene && bucketRow ? createPetals(scene, bucketRow.fallTo) : null;
  let blooms = scene && bucketRow ? createBucketBlooms() : null;
  let bloomsIn = false;
  let apples = /** @type {ReturnType<typeof createApples> | null} */ (null);
  let crate = /** @type {{ tipped?: boolean, anim: number, group: import('three').Object3D, down?: boolean } | null} */ (null);
  let wool = /** @type {ReturnType<typeof createRollers> | null} */ (null);
  let basketEntry = /** @type {{ tipped?: boolean, anim: number, group: import('three').Object3D, down?: boolean } | null} */ (null);
  let bucket = /** @type {{ tipped?: boolean, anim: number, group: import('three').Object3D, down?: boolean } | null} */ (null);
  let shown = false;
  let disposed = false;
  const lite = !!ctx.tier && (ctx.tier.shadows === false || ctx.tier.name === 'low' || (ctx.tier.rung ?? 0) >= 3);
  const flutter = area?.flutter ?? [];
  for (const u of flutter) u.uMkAmp.value = reducedMotion || lite ? 0 : 1;
  const react = area?.react ?? null;
  // beauty pass 4 (marketseason.js): the date's season tints the square, and one Points carries its air and a rare fountain burst
  const season = ctx.season ?? seasonOf(ctx.now ?? new Date());
  applySeason(react, season);
  if (season === 'winter' && area?.look?.lantern?.emissive) area.look.lantern.emissive.multiplyScalar(1.3); // winter: the lanterns warmer
  const glow = createDuskGlow(scene, { dusk: ctx.dusk, tier: ctx.tier, ground: ctx.ground }); // beauty MKT-2 (marketglow.js)
  const drift = scene && react ? createDrift(scene, { season, reducedMotion, tier: ctx.tier }) : null;
  let rip = 0;
  // beauty pass 5 (marketcreatures.js): the square's small creatures, one pooled Points
  const creatures = scene && react ? createCreatures(scene, { reducedMotion, tier: ctx.tier }) : null;
  // beauty pass 6 (marketweather.js): weather and atmosphere as events: rain, morning mist, golden hour, a festival evening, a gust
  const weather = /** @type {Weather | null} */ (/** @type {unknown} */ (scene && react && ctx.force !== 'off' ? createMarketWeather(scene, area, { reducedMotion, tier: ctx.tier, dusk: ctx.dusk, now: ctx.now, weather: ctx.weather, sun: ctx.sun, fill: ctx.fill, force: ctx.force, festival: ctx.festival, night: ctx.night }) : null));
  // beauty pass 7 (marketvista.js): five photogenic spots tuned for the play camera and a golden moment; ctx.vista 'off' is the square without them (a picture's 'before'), ctx.vgold a picture's quick moment
  const vista = weather && ctx.vista !== 'off' ? createVista({ reducedMotion, force: !!ctx.vgold }) : null;
  // beauty pass 10 (marketrhythm.js): the square's people and rhythm, one pooled Points and the stallholders' left arm
  const rhythm = scene && react && ctx.rhythm !== 'off' ? createRhythm(scene, area, { reducedMotion, tier: ctx.tier, season, dusk: ctx.dusk, night: nightOn(ctx), ground: ctx.ground }) : null;
  // beauty pass 11 (marketfest.js): the real holiday's evening lights, the music box and the rare parade, one pooled Points (ctx.fest comes from marketstagelife.js)
  const fest = scene && react && ctx.rhythm !== 'off' && (ctx.festive !== 'off' || ctx.voice !== 'off') ? createFest(scene, { reducedMotion, tier: ctx.tier, fest: ctx.fest, festive: ctx.festive, voice: ctx.voice, vforce: ctx.vforce, street: ctx.street, onToll: () => rhythm?.flutter(), puddles: (react.uMkPud?.value ?? []).filter((v) => v.x < 1e3).map((v) => [v.x, v.y, v.z, v.w]), dusk: ctx.dusk, night: nightOn(ctx), visits: ctx.visits, parade: ctx.parade, ground: ctx.ground }) : null;
  // beauty pass 12 (marketvoice.js): her voice and moves. The game's own events, heard here once each frame: a meow (the 'call' tip) and a landing
  let meowed = false;
  let landed = false;
  const offVoice = fest || rhythm ? [bus.on('tip:did', (/** @type {{ id?: string } | null} */ e) => { if (e && e.id === 'call') meowed = true; }), bus.on('pounce:land', () => { landed = true; })] : [];
  let greeted = false;
  const still = reducedMotion || lite;
  const smoke = scene && !lite && area?.chimneys?.length ? createRoofsSmoke(scene, area.chimneys, { reducedMotion }) : null;
  const people = typeof ctx.people === 'function' ? ctx.people : null;
  let musician = scene && people
    ? createMusician(scene, MUSICIAN, { people, lodNear: ctx.lodNear, reducedMotion, y: ctx.ground?.y?.(MUSICIAN.x, MUSICIAN.z) })
    : null;
  // the walk's pigeons (critters.js): birds whose spawn reads as a pigeon
  const pigeons = (ctx.critters?.list ?? []).filter((c) => c?.type === 'bird' && c.def?.labelAs === 'pigeon');
  const pigeonWas = pigeons.map((c) => !!c.fleeing);
  let sound = ctx.audio
    ? createMarketSound(ctx.audio, { pigeons: pigeons.length ? /** @type {import('./marketsound.js').Pigeon[]} */ (/** @type {unknown} */ (pigeons)) : [PIGEON_PATCH], musician: MUSICIAN, stalls: TREAT_STALLS.map((id) => stallById(id).at), chimes: STALLS.filter((st) => st.w > 0).map((st) => st.at), zones: { bees: stallById('flowers').at, gulls: stallById('fish').at, bells: stallById('baker').at, till: stallById('milk').at, accordion: CAFE.tables[0] } })
    : null;

  // finding
  const log = ctx.log ?? null;
  const progression = ctx.progression ?? null;
  const found = new Set(); // this walk's
  const marks = scene ? findMarks(scene, Object.fromEntries(Object.entries(MARKET_FIND_ANCHORS).map(([id, a]) => [id, { x: a.x, y: /** @type {{ y?: number }} */ (a).y ?? (id === 'musician' ? 1.2 : 0), z: a.z }])), { reduced: reducedMotion, found, log, key: marketFindKey }) : null; // ?cues=1: a Twinkle on each find still to make (over the musician's head)
  const spot = { x: 0, y: 0, z: 0, speed: 0, still: 0, perched: /** @type {boolean | null} */ (null), rest: /** @type {unknown} */ (null), pigeonFlush: /** @type {{ x: number, z: number } | null} */ (null), crateTipped: false, yaw: /** @type {number | null} */ (null) };
  const flush = { x: 0, z: 0 };
  const restAt = { x: 0, y: 0, z: 0, set: false };
  let restWas = false;
  const last = { x: 0, z: 0, set: false, speed: 0 };
  let crateWas = /** @type {boolean | null} */ (null); // the crate's `tipped` last frame, once it is found

  // the six missions (marketerrandlive.js): only on a walk with a scene
  // PLACE JOBS (src/jobs/places/market.js): WHILE a job runs the stallholders' treats and the cheese stall's own keeper sit out (the job's seller stands in for him: area.jobFlags,
  // read by marketlive.js actionFor and below): jobQuiet. The job's ending already lets the keeper back (jobFlags.keeperAway = false). restoreErrand() gives a dealt job's walk its missions.
  const jobFlags = area?.jobFlags ?? null;
  const makeErrands = () => (scene ? createErrands({ scene, ground: ctx.ground, area, log, progression, reducedMotion, tink: (/** @type {number} */ d) => sound?.voice('tink', d) }) : null);
  let errands = ctx.jobActive && !ctx.jobSet ? null : makeErrands(); // (on a job set walk the missions wait their turn, jobgate.js)

  // the bicycle
  const bicycle = area?.bicycle ?? null;
  const rockFrom = bicycle ? bicycle.rotation.x : 0;
  let rockT = -1; // seconds into a rock, or -1
  let inBasket = false;
  const partnersIn = new Set(); // remotes' entries in the basket now (a partner who left is dropped)
  let listNow = /** @type {unknown[] | null} */ (null); // the remotes' list this frame, for dropGone
  const dropGone = (/** @type {unknown} */ e) => { if (!listNow || !listNow.includes(e)) partnersIn.delete(e); };

  function stillness(/** @type {number} */ dt, /** @type {Pos3} */ p, /** @type {boolean} */ resting) {
    const moved = !restAt.set || Math.hypot(p.x - restAt.x, p.y - restAt.y, p.z - restAt.z) >= STILL_EPS;
    if (moved || (restWas && !resting)) {
      restAt.x = p.x;
      restAt.y = p.y;
      restAt.z = p.z;
      restAt.set = true;
      spot.still = 0;
    } else {
      spot.still += dt;
    }
    restWas = resting;
  }

  // her speed: her paws' over the frame (a snap keeps the last)
  function speedOf(/** @type {number} */ dt, /** @type {Pos3} */ p) {
    if (last.set && dt > 0) {
      const v = Math.hypot(p.x - last.x, p.z - last.z) / dt;
      if (v <= SNAP_SPEED) last.speed = v;
    }
    last.x = p.x;
    last.z = p.z;
    last.set = true;
    return last.speed;
  }

  // the nearest pigeon that took off this frame, within 3 m or not (findAt judges)
  function pigeonsUp(/** @type {Pos3 | null} */ p) {
    let best = Infinity;
    for (let i = 0; i < pigeons.length; i++) {
      const c = pigeons[i];
      const now = !!c.fleeing;
      if (now && !pigeonWas[i] && p) {
        const q = c.group.position;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < best) {
          best = d;
          flush.x = q.x;
          flush.z = q.z;
        }
      }
      pigeonWas[i] = now;
    }
    return best < Infinity ? flush : null;
  }

  function rock() {
    if (!bicycle || reducedMotion) return;
    rockT = 0;
  }

  function rocking(/** @type {number} */ dt) {
    if (rockT < 0 || !bicycle) return;
    rockT += dt;
    if (rockT >= BASKET_ROCK.secs) {
      rockT = -1;
      bicycle.rotation.x = rockFrom;
      return;
    }
    const k = 1 - rockT / BASKET_ROCK.secs;
    bicycle.rotation.x = rockFrom + BASKET_ROCK.amp * k * Math.sin(2 * Math.PI * BASKET_ROCK.hz * rockT);
  }

  const atBasket = (/** @type {{ x: number, z: number } | null | undefined} */ p) => !!p && Math.hypot(p.x - BASKET.x, p.z - BASKET.z) <= 0.05;

  // her landing, and her partners'
  function basket(/** @type {Pos3 | null} */ catPos, /** @type {import('../types/walkdeps.js').LiveSession | null} */ session) {
    const now = atBasket(/** @type {{ x: number, z: number } | null | undefined} */ (/** @type {unknown} */ (session?.perched)));
    if (now && !inBasket) {
      errands?.bellRung();
      rock();
      sound?.bell(1);
    }
    inBasket = now;
    const list = session?.remotes?.list;
    listNow = Array.isArray(list) ? list : null;
    if (partnersIn.size) partnersIn.forEach(dropGone); // gone from the room: no longer in it
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      const q = e?.group?.position;
      const isIn = !!q && Math.hypot(q.x - BASKET.x, q.z - BASKET.z) <= PARTNER_IN.near && (/** @type {number | undefined} */ (e.h) ?? 0) >= BASKET.y - PARTNER_IN.below;
      if (isIn && !partnersIn.has(e)) {
        partnersIn.add(e);
        rock();
        if (catPos) sound?.bell(loudness(Math.hypot(catPos.x - BASKET.x, catPos.z - BASKET.z), BELL.ear));
      } else if (!isIn && partnersIn.has(e)) partnersIn.delete(e);
    }
  }

  return {
    get musician() { return musician; }, lift: (/** @type {Pos3} */ cat) => bikeLift(cat, ctx.ground, inBasket, () => sound?.bell(1)), // (the bicycle's own E line, below)
    jobOffers: () => errands?.open?.() ?? [], // the missions still to do (the welcome card, game/walkjobs.js)
    jobQuiet(/** @type {boolean} */ on) { if (jobFlags) jobFlags.quiet = jobFlags.keeperAway = !!on; },
    ...(ctx.jobActive ? { restoreErrand() { errands ??= makeErrands(); } } : {}), // only on a job walk: the missions are back
    get sound() { return sound; },
    get fest() { return fest; }, // beauty pass 12: the fest's voice (state), for the tests and the pictures
    get rhythm() { return rhythm; },
    meow() { meowed = true; }, land() { landed = true; }, // beauty pass 12: a picture's or a test's own meow and landing
    get vista() { return vista; }, // beauty pass 7: the vista (state, done), for the tests and the pictures
    // Couch play's cat two (src/coop/finds.js), once a frame: its spot, speed and mouth for the six missions; null when it leaves.
    second(/** @type {Pos3 | null} */ p, session = null) { errands?.second(p, session); },
    update(/** @type {number} */ dt, /** @type {number} */ t, catPos = /** @type {{ x: number, y: number, z: number } | null} */ (null), camera = null, session = /** @type {import('../types/walkdeps.js').LiveSession | null} */ (null)) {
      if (disposed) return;
      if (jobFlags) { const keeper = area.keepers?.[KEEPER_ID]?.live?.group; if (keeper && keeper.visible === jobFlags.keeperAway) keeper.visible = !jobFlags.keeperAway; }
      for (const u of flutter) u.uMkT.value = t;
      smoke?.update(t);
      drift?.update(t, catPos, sound, camera);
      if (creatures && typeof window !== 'undefined' && window.innerHeight) creatures.setViewHeight(window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
      if (creatures && catPos && !creatures.arrived) { creatures.arrive(t); sound?.arrive(); }
      musician?.update(t);
      if (musician && catPos) musician.detail(Math.hypot(catPos.x - MUSICIAN.x, catPos.z - MUSICIAN.z));
      sound?.update(dt, catPos);
      crate ??= findBy(session?.tippables?.list, 'kind', CRATE_KIND);
      const tippedNow = !!crate?.tipped;
      const wentOver = crateWas !== null && tippedNow && !crateWas;
      if (crate) crateWas = tippedNow;
      const up = pigeonsUp(catPos);
      basket(catPos, session);
      rocking(dt);
      if (catPos) errands?.update(dt, t, catPos, session);
      marks?.update(dt, catPos);
      if (catPos) {
        const resting = !!session?.rest;
        stillness(dt, catPos, resting);
        spot.x = catPos.x;
        spot.y = catPos.y;
        spot.z = catPos.z;
        spot.speed = speedOf(dt, catPos);
        spot.perched = session?.perched ?? null;
        spot.rest = session?.rest ?? null;
        spot.yaw = session?.cat?.rotation?.y ?? null;
        spot.pigeonFlush = up;
        spot.crateTipped = wentOver;
        const here = findAt(MARKET_FIND_ANCHORS, spot);
        if (here && !found.has(here)) {
          found.add(here);
          if (log && progression) noteMarketFind(here, { log, progression });
        }
      }
      if (react) {
        const part = ctx.dusk ? 0.8 : reducedMotion ? 0.35 : dayPart(t);
        toneAt(part, react.uMkTone.value);
        sound?.setPart(part);
        // beauty pass 5: the day's rhythm. The awnings lift in the morning and dim at dusk, as the lanterns brighten
        const open = openAt(part);
        const close = closeAt(part);
        react.uMkDay.value.set(lite ? 0 : open, lite ? 0 : close);
        if (weather) weather.vista = vista ? vista.update(dt, t, catPos, camera, sound) : null;
        weather?.update(dt, t, catPos, camera, part, session, sound);
        if (area?.look?.lantern && (!ctx.dusk || weather)) area.look.lantern.emissiveIntensity = (ctx.dusk ? LANTERN_MAX : LANTERN_DAY + (LANTERN_MAX - LANTERN_DAY) * close * 0.85) + (weather?.glow ?? 0);
        creatures?.update(dt, t, catPos, { part, tone: react.uMkTone.value, dusk: !!ctx.dusk });
        rhythm?.update(dt, t, catPos, camera, session, sound, react.uMkTone.value, spot.speed, spot.still);
        if (catPos && meowed) { rhythm?.meow(catPos); fest?.meow(); }
        if (landed) fest?.land();
        meowed = landed = false;
        fest?.update(dt, t, catPos, camera, react.uMkTone.value, part, spot.still, sound, weather?.mood?.wet ?? 0);
        sound?.zones(dt, catPos);
        if (!greeted && catPos && sound) greeted = sound.greetNear(catPos);
        if (!reducedMotion) react.uMkR.value = t;
        if (catPos) react.uMkCat.value.set(catPos.x, catPos.y, catPos.z);
        react.uMkSpark.value = lite ? 0 : reducedMotion ? 0.5 : 1;
        if (!still) {
          const moving = catPos ? spot.speed > 0.4 : false;
          const k = moving ? 1 : 0;
          rip += (k - rip) * Math.min(1, dt * (k > rip ? 10 : 2.5));
          react.uMkRip.value = rip;
          react.uMkCloud.value = 1;
          react.uMkSway.value = Math.max(moving ? 1 : 0.4, weather?.gust ?? 0);
          const gust = Math.max(0, Math.sin(t * 0.23) * Math.sin(t * 0.37 + 1.1));
          for (const u of flutter) u.uMkAmp.value = (1 + 0.9 * gust * gust) * (weather?.amp ?? 1);
        }
      }
      if (!apples && scene && crateAt) {
        if (crate?.tipped && crate.anim <= ROLL_AT) {
          apples = createApples(scene, applePaths(PLAN_AREA, crateAt, crate.group.rotation.y), { reducedMotion });
          apples.start();
        }
      }
      apples?.update(dt);
      // the yarn basket: the wool rolls once it is nearly over, the same on both screens
      basketEntry ??= findBy(session?.tippables?.list, 'kind', BASKET_KIND);
      if (!wool && scene && basketEntry?.tipped && basketEntry.anim <= ROLL_AT) {
        const at = basketEntry.group.position;
        wool = createRollers(scene, rollPaths(PLAN_AREA, at, basketEntry.group.rotation.y, WOOL, MARKET_WOOL_SALT, woolAvoid), {
          reducedMotion, spec: WOOL, salt: MARKET_WOOL_SALT, colours: WOOL_COLOURS, name: 'marketWool',
        });
        wool.start();
      }
      wool?.update(dt);
      if (blooms && !bloomsIn) {
        bucket ??= findBy(session?.knockables?.list, 'id', MARKET_BUCKET_ID);
        if (bucket?.group) {
          bucket.group.add(blooms.mesh);
          bloomsIn = true;
        }
      }
      if (petals && !shown) {
        bucket ??= findBy(session?.knockables?.list, 'id', MARKET_BUCKET_ID);
        if (bucket?.down && bucket.anim <= 0) {
          petals.show();
          shown = true;
        }
      }
    },
    dispose() {
      disposed = true;
      marks?.dispose();
      found.clear();
      partnersIn.clear();
      if (bicycle) bicycle.rotation.x = rockFrom;
      for (const u of flutter) u.uMkAmp.value = 0;
      smoke?.dispose();
      glow?.dispose();
      drift?.dispose();
      creatures?.dispose();
      rhythm?.dispose();
      fest?.dispose();
      for (const off of offVoice) off?.();
      weather?.dispose();
      apples?.dispose();
      wool?.dispose();
      petals?.dispose();
      blooms?.dispose();
      musician?.dispose();
      sound?.dispose();
      errands?.dispose();
      apples = null;
      wool = null;
      petals = null;
      blooms = null;
      musician = null;
      sound = null;
    },
  };
}

// THE BICYCLE BY ONE BUTTON (the owner, 2026-12-10): the bell rings when she is in the basket, so beside it E hops her in
// (game/interactactions.js doLift); in it, E rings the bell again.
const BIKE_M = 3; // m across
export function bikeLift(/** @type {{ x: number, y: number, z: number }} */ cat, /** @type {{ y?: (x: number, z: number) => number } | null | undefined} */ ground, /** @type {boolean} */ inIt, /** @type {() => void} */ ring) {
  if (inIt) return { line: 'E — ring the bell', then: ring };
  const base = ground?.y?.(BASKET.x, BASKET.z) ?? 0;
  if (Math.hypot(cat.x - BASKET.x, cat.z - BASKET.z) > BIKE_M || cat.y > base + 2.5) return null;
  return { x: BASKET.x, y: base + BASKET.y, z: BASKET.z, line: 'E — hop in and ring the bell' };
}
