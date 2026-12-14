// startWalk's cast of cats (strays, clan, visitors, lesson), lifted out of walk.js's startWalk unchanged (engineering review F).

import { rosterIsPartnerOnly } from './lobby.js';
import { catsInArea, colonyWear } from '../colony.js';
import { territoryCastExcludes, walkWanderer, wanderSpotFor, wanderStart, wanderStrayCount, collarFor } from '../housecats.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { legendaryFor, legendaryRoll } from '../legendary.js';
import { clearSpot } from '../world/spots.js';
import { clanWalkableFor } from '../world/clanground.js';
import { DISCS, rivalFor } from '../rivalclans.js';
import { capStrayCount, createStrayCats, strayStream } from '../straycats.js';
import { lonersFor, clanHomeFor, borderWarriorFor, castFor, clanCountFor, roamHomes, CLAN_COLOURS } from '../clancast.js';
import { campDiscs, campLayout } from '../world/camplayout.js';
import { picksOf } from '../clanhomes.js';
import { BDAY_AREA, birthdayDue, speakerFor } from '../birthday.js';
import { createClanCats } from '../clancats.js';
import { NO_CLAN_CATS } from './walkconsts.js';
import { CATALOG } from '../progression.js';
import { buildFirstLesson, placeCampGuide, headingToward } from './guidewalk.js';
import { findPath } from '../pathfind.js';

// Who is on this walk besides the cat: the colony's cats, the legendary and wandering visitors, the strays, the clan's cats, the border patrol warrior, the birthday gathering's cast and the guided lesson.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['arrive']} arrive @param {W['birthday']} birthday @param {W['getPendingRoom']} getPendingRoom @param {W['ground']} ground @param {W['indoor']} indoor @param {W['isDen']} isDen @param {W['lessonPlan']} lessonPlan @param {W['pace']} pace @param {W['pack']} pack @param {W['pid']} pid @param {W['progression']} progression @param {W['reducedMotion']} reducedMotion @param {W['resume']} resume @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['soloSeed']} soloSeed @param {W['state']} state @param {W['tier']} tier @param {W['walkStamp']} walkStamp @returns {[W['strayCats'], W['bdayLife'], W['bdayOn'], W['bdayPerClan'], W['bdaySpeaker'], W['clanCats'], W['lesson'], W['roomAtStart'], W['campMarker'], W['colonyWalk'], W['clanWalkable'], (fn: (cat: unknown, reason: string, secs: number) => void) => void, W['borderFoe'], W['borderScars'], W['wanderName']]} */
export function setupCast(areaData, areaId, arrive, birthday, getPendingRoom, ground, indoor, isDen, lessonPlan, pace, pack, pid, progression, reducedMotion, resume, roomSeed, scene, soloSeed, state, tier, walkStamp,) {
  // v20 Ruffled Fur (D1): the grudges this save is carrying, handed to the
  // strays at spawn so a cat that took against you on an earlier walk is
  // born cross — cross tag, cross pose, no greet prompt — rather than
  // popping into a grudge a frame later. Keyed on the NAME, which is the
  // only identity a stray has across walks, so it re-attaches to whichever
  // of this walk's 22-of-48 names it matches.
  //
  // Read off the save, never off the wire: hostility is a private per-device
  // relationship fact (D4), so this is the same shape as state.friends and
  // adds no broadcast kind. Two co-walkers may disagree about which cats are
  // cross — accepted, and already true of every friendship fact in the game.
  // It draws nothing from walkRng, so the shared stream is untouched.
  //
  // The strays spawn from their own room-seeded stream, strayStream(roomSeed),
  // not walkRng, so how many a device spawns (tier.strays: 22, or 14 on the
  // low rung) costs walkRng nothing and treats and goals land the same
  // everywhere.
  //
  // roomSeed is handed over as well, and is NOT a second walkRng consumer:
  // straycats uses it only to seed one private mulberry32 per cat for that
  // cat's own wander draws, so co-walkers' strays keep wandering in step
  // rather than only spawning in step. It draws nothing from walkRng, and
  // the per-cat streams are order-independent — which is precisely why the
  // wander FSM must not be given walkRng itself (see the warning at the
  // top of startWalk: a per-frame consumer of the shared stream is the
  // worst case of the lazy-consumer bug). Solo, roomSeed is undefined and
  // straycats falls back to a random base, exactly as sky life does below.
  //
  // v21 Stream 2 — the colony's cats, at their fixed spots. colonyWalk is
  // "every other member of this walk is my colony partner": always true
  // solo, and in a room walk only when the roster (read off the pending
  // room, as it stands right now at startWalk) holds nobody but me and my
  // partner. Off a colony walk the colony list is EMPTY, so a room with a
  // non-partner gets exactly the strays it got before the colony existed,
  // and both co-walkers see the same cats (decisions.md, "Live co-walk").
  // A room walk whose pending room has gone missing reads as NOT a colony
  // walk: no roster, no proof that everyone is my partner.
  //
  // Neither of these touches walkRng. colonyWalk is pure over the roster
  // and the save, and the colony cats consume exactly the draws the strays
  // they replace would have, from the strays' own stream (see the
  // createStrayCats header) — so a colony difference never shifts that
  // stream, and this is not a walkRng consumer of any kind, lazy or eager. The den gets no strays at all, so
  // it gets no colony cats either (its tamed cats are Task 7's).
  const roomAtStart = roomSeed !== undefined ? getPendingRoom() : null;
  const colonyWalk = roomSeed === undefined || (!!roomAtStart && rosterIsPartnerOnly(
    (Array.isArray(roomAtStart.roster) ? roomAtStart.roster : []).map((p) => p?.playerId),
    pid, state.colony?.partner?.playerId,
  ));
  //
  // On a colony walk EVERY colony name is also kept out of the ordinary
  // strays (excludeNames): a tamed cat is waiting in the den, and a cat
  // found in another area lives at its spot THERE — neither may wander in
  // here at a random spot. Off a colony walk the list is empty, so the cast
  // is byte-for-byte what a non-partner co-walker computes. Excluding names
  // filters the already-drawn shuffle, so it costs no draws from any stream either.
  const colonyCats = colonyWalk && !isDen && state.colony
    ? catsInArea(state.colony, areaId).map((c) => ({
      name: c.name, x: c.x, z: c.z, wear: colonyWear(c.wear, CATALOG.accessories),
    }))
    : [];
  // Kittypets: a territory's ordinary cast never holds a kittypet, on every
  // walk (the list is the area id's alone, so every co-walker agrees).
  const excludeNames = [...(colonyWalk && !isDen && state.colony ? state.colony.cats.map((c) => c.name) : []), ...territoryCastExcludes(areaId)];
  // v21 3b — this area's legendary cat, on a colony walk only (ruling P6):
  // solo or partner-only, never with a non-partner (whose walk must be
  // exactly today's) and never in the den. legendary.js decides from the
  // save and one roll; the roll is legendaryRoll's own stream (Math.random
  // solo, a salted mulberry32 off the room seed for partners, so both roll
  // the same number) and the extra's spot is its own mulberry32 over its
  // name and the room seed, so partners see it in the same place. Neither
  // is walkRng: createStrayCats draws the extra after the ordinary cast and
  // only from its own rng, and nothing here is computed off a colony walk.
  // On a partner walk (ruling R40) the decision is `shared`: it reads only
  // the shared roll and the shared colony, never my own greets, so both
  // sisters' screens give the same answer.
  // Solo the roll comes off the walk's own seed, so a walk picked up again
  // rolls the same visitor (its spot too: the extras' rng below).
  const soloLegendRoll = roomSeed === undefined ? mulberry32((/** @type {number} */ (soloSeed) ^ 0x1e6e2d) >>> 0)() : 0;
  const legend = colonyWalk && !indoor ? legendaryFor(state, areaId, roomSeed === undefined ? soloLegendRoll : legendaryRoll(roomSeed), { shared: roomSeed !== undefined }) : null;
  // Kittypets — now and then a kittypet wanders into the Woods, the River or
  // the Moor. housecats.js decides from the UTC day and the area (plus the
  // shared colony on a colony walk), so it draws nothing from walkRng or the
  // strays' stream and nothing goes on the wire. The roll and the spot are
  // the same in every edition: a Legacy co-walker sees the same cat in the
  // same place, only without the word, the collar or the toast. Its spot is
  // clan ground near the spawn and away from the camp (wanderSpotFor), off
  // the map as built; no spot means no wanderer this walk. It takes an
  // ordinary loner's slot, never a fed colony cat's (wanderStrayCount), and
  // the legend wins: at most one visitor a walk.
  const wanderToday = new Date().toISOString().slice(0, 10);   // UTC, the race's and the streak's day
  // An area record with strays: false (the Rooftops) has no strays and no wanderer.
  const noStrays = areaData.strays === false;
  const wanderName = noStrays ? null : walkWanderer(state, areaId, { ymd: wanderToday, colonyWalk, isDen });
  const wanderSpot = wanderName && !legend ? wanderSpotFor(clearSpot(wanderStart(areaData.spawn), areaData.colliders ?? [], areaData.bounds, areaData.waters ?? []), clanWalkableFor(areaData, areaId), DISCS[/** @type {keyof typeof DISCS} */ (areaId)]) : null;
  const extras = legend ? [{
    name: legend,
    rng: mulberry32((seedFromCode(legend) ^ /** @type {number} */ (roomSeed ?? soloSeed)) >>> 0),
  }] : wanderSpot ? [{
    name: /** @type {string} */ (wanderName), wanderer: true, spot: wanderSpot,
    rng: mulberry32((seedFromCode(/** @type {string} */ (wanderName)) ^ /** @type {number} */ (roomSeed ?? soloSeed)) >>> 0),
  }] : [];
  // Clan Life Part 1 — in a territory with a camp, the clan's cats replace
  // strays one for one: lonersFor gives tier.strays − the clan shown − the
  // intruder slot (Part 2), and tier.strays itself everywhere else, so the
  // old areas and the den spawn exactly what they always did. Fewer strays
  // from the same stream are a PREFIX of the longer cast (createStrayCats
  // draws each cat's x, z, facing, personality and timer in turn, after one
  // name shuffle that does not depend on the count), so no cat that is
  // spawned moves, and no draw shifts on any stream. fedHere is the colony
  // cats already read for this area: empty off a colony walk, so a
  // non-partner co-walk gets 0 on both devices and the two agree.
  const fedHere = colonyCats.length;
  // Snowville keeps a few friendly cats at their own homes (area.strayCap, fewer on the lower rungs); the cap only ever shortens the same cast, so no draw shifts.
  const loners = indoor && !(/** @type {number} */ (areaData.strayCap) > 0) ? 0 : capStrayCount(areaData.strayCap, lonersFor(areaId, tier.strays, fedHere), tier.strays); // an indoor place with its own cap (a yard's homes) has that many
  // The wanderer takes an ordinary loner's slot, never a colony cat's.
  // The lite rung's count is small enough to fall below her colony here
  // (createStrayCats counts fed cats inside the number and drops the ones
  // that do not fit), and a cat she has fed is never what a slow device
  // gives up: tier.keepFedCats raises the count to the colony's size. It
  // is a longer prefix of the same cast on the strays' own stream, like
  // every other count, so no draw shifts anywhere.
  const strayCount = /** @type {number} */ (areaData.strayCap) > 0 ? loners : wanderStrayCount(tier.keepFedCats ? Math.max(loners, fedHere) : loners, fedHere, !!wanderSpot);
  const strayCats = createStrayCats(scene, areaData, strayCount, strayStream(roomSeed ?? soloSeed), {
    grudges: progression.grudgeNames?.() ?? [],
    collarFor: (name) => collarFor(progression.state, name),
    roomSeed,
    colonyCats,
    colonyAvoid: campDiscs(areaId),
    excludeNames,
    extras,
    reducedMotion,
    ground,
    // Gorge part 3 (C8): the Snug Cave's cat. No homes off the Gorge.
    homes: areaData.strayHomes ?? [],
  });
  // The clan walks on the map AS BUILT, frozen here, before anything is
  // added to it: the live areaData.colliders later gains this device's own
  // scratch posts and gate frames, which differ between devices, and the
  // clan must not see them or co-walkers' cats would wander apart. Its
  // ground is clan ground (world/clanground.js, ruling P2): never water or a
  // wade band, never the island's keep-out or the Pines' truce path.
  const clanArea = { ...areaData, colliders: Object.freeze(areaData.colliders.map((c) => ({ ...c }))) };
  const clanWalkable = clanWalkableFor(clanArea, areaId);
  // The prefix of the cast this tier shows (clancast.js): the core nine on
  // every device, sixteen on HIGH less any slots fed colony cats took back.
  // Derived, never stored, the same on every device; Legacy spawns the same
  // cats in the same places, only without names.
  // The border patrol fight (2026-11-04, rulings B1, B2): in another clan's
  // territory its border patrol is one of its warriors, picked from the room
  // seed on a co-walk (both screens agree) or else this walk. That warrior is
  // out on patrol, so it is left out of the roaming cats below. Only where
  // this device has a patrol: Clan Edition, a territory's camp, not at home.
  const borderPicks = picksOf(progression.state);
  const borderClan = !isDen && !clanHomeFor(areaId, progression.state.edition, borderPicks)
    ? rivalFor(areaId, borderPicks)?.clan ?? null : null;
  const borderFoe = borderClan ? borderWarriorFor(borderClan, roomSeed ?? seedFromCode(walkStamp)) : null;
  const borderScars = borderFoe ? progression.intruderScars(borderFoe.id) : [];
  // Her birthday Gathering (world/birthdaygathering.js, the Pines' own
  // download): a solo Pines walk while the event is on and today's candles
  // are lit. Its cats come from every clan; the Pines' own who go are not
  // in their camp on this walk. Nothing here draws from any stream.
  const bdayLife = /** @type {W['bdayLife']} */ (pack.life.planGathering ? pack.life : null);
  const bdayOn = !!bdayLife && roomSeed === undefined && !isDen && areaId === BDAY_AREA && birthdayDue(progression);
  const bdaySpeaker = bdayOn ? speakerFor(state) : null;
  const bdayPerClan = tier.strays >= 20 ? 3 : 2;
  const bdayAway = bdayOn ? new Set([bdaySpeaker?.id, ...bdayLife.gatheringCast(bdaySpeaker, bdayPerClan).map((m) => m.id)]) : null;
  const clanCast = (isDen ? [] : castFor(areaId).slice(0, clanCountFor(tier.strays, fedHere)))
    .filter((/** @type {{ id: string }} */ m) => m !== borderFoe && !bdayAway?.has(m.id));
  // Task 6 (patrol together): set to interactions.js's endClanPatrol once
  // `session` exists below. The clan cats only call it from update, which
  // first runs after the session is built.
  let onClanBuddyEnd = /** @type {any} */ (() => {});
  const clanCats = clanCast.length ? createClanCats(scene, areaData, clanCast, {
    campLayout: campLayout(areaId),
    roamHomes: roamHomes(areaId, clanArea, clanWalkable),
    isWalkable: clanWalkable,
    roomSeed,
    showNames: true,
    reducedMotion,
    onBuddyEnd: (/** @type {unknown} */ cat, /** @type {string} */ reason, /** @type {number} */ secs) => onClanBuddyEnd(cat, reason, secs),
    // A patrol ends at this territory's camp disc (rivalclans.isTrespassing).
    areaId,
    ground,
    // A camp cat she beat wears her scar (applied at build).
    scarsFor: (/** @type {string} */ id) => progression.intruderScars(id),
  }) : NO_CLAN_CATS;
  const setClanBuddyEnd = (/** @type {(cat: unknown, reason: string, secs: number) => void} */ fn) => { onClanBuddyEnd = fn; };
  // The camp on the corner map (Clan Edition only; Legacy shows no clan layer).
  const campAt = clanCast.length ? campLayout(areaId) : null;
  // This walk's lesson, now that its cats exist. The guided first walk
  // moves ONE of the strays above to wait ahead of the start; the first
  // camp walk moves one of the group's roaming cats onto the way to the
  // camp (solo only). Neither draws from any stream: the cast, and every
  // other cat's spot, are exactly what they were. No stray (or no camp)
  // means no lesson, and an ordinary walk.
  let lesson = /** @type {W['lesson']} */ (null);
  if (lessonPlan?.kind === 'first') {
    lesson = buildFirstLesson(/** @type {Parameters<typeof buildFirstLesson>[0]} */ (lessonPlan), { strayCats, areaData, goals: null, resume, pace });
  } else if (lessonPlan?.kind === 'camp' && campAt && !birthday) {
    const camp = { x: campAt.cx, z: campAt.cz, r: DISCS[/** @type {keyof typeof DISCS} */ (areaId)]?.r ?? 6 };
    // From where she starts: a walk picked up again, a walk walked on into
    // (Task 10: a border post's arrival), else the spawn.
    const start = resume ?? arrive;
    const from = start ? { x: start.x, z: start.z } : areaData.spawn;
    const canStep = ground.flat ? null : (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => ground.canStep(ax, az, bx, bz);
    const way = roomSeed === undefined ? findPath(clanWalkable, areaData.bounds, from, camp, { canStep }) : null;
    lesson = {
      kind: 'camp', camp, pace, open: false, room: roomSeed !== undefined, walkable: clanWalkable,
      cat: way ? placeCampGuide(clanCats, way, from) : null,
      heading: headingToward(from, camp),
      heldGoals: null, finished: false, skipped: false,
    };
  }
  const campMarker = !isDen && campAt
    ? { x: campAt.cx, z: campAt.cz, color: CLAN_COLOURS[/** @type {keyof typeof CLAN_COLOURS} */ (areaId)] }
    : null;
  return [strayCats, bdayLife, bdayOn, bdayPerClan, bdaySpeaker, clanCats, lesson, roomAtStart, campMarker, colonyWalk, clanWalkable, setClanBuddyEnd, borderFoe, borderScars, wanderName];
}
