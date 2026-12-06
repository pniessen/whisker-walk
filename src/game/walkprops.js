// startWalk's props, marks and collider list, lifted out of walk.js's startWalk unchanged (engineering review F).

import { ownStream, TOY_BAT_SALT, NO_DEN_CATS } from './walkconsts.js';
import { yarnSpotFor, propsFor } from '../propsets.js';
import { createMouth } from '../carry.js';
import { createCarryables } from '../carryables.js';
import { takeHeldItemsWithRemotes } from './netevents.js';
import { createRests } from '../rests.js';
import { onAnyDeck } from '../world/builder.js';
import { isWalkableAt } from '../player.js';
import { NO_GIFTS, createGifts, pickFoundGift } from '../gifts.js';
import { denResidents, colonyWear, denMoment } from '../colony.js';
import { placedKits } from '../clanroles.js';
import { strayBreed } from '../straynames.js';
import { CATALOG } from '../progression.js';
import { mulberry32 } from '../rng.js';

// The things on the ground: the yarn ball, tippables, carryables, knockables, the player's marks, the scent, push-throughs, rests, the birthday cake, and the colliders each one adds.
export function setupProps({
  areaData, areaId, bdayLife, bdayOn, bdayPerClan, bdaySpeaker, buildYarnBall, cat, clanCats,
  createKnockables, createPlayerMarks, createPushThroughs, createScent, createTippables, createToy, dressing,
  gates, ground, isDen, progression, reducedMotion, remotes, roomSeed, scene, soloSeed, teleColliders,
  walkRng,
}) {
  const toy = createToy(scene, { ground, rng: ownStream(roomSeed ?? soloSeed, TOY_BAT_SALT) });
  // The yarn ball lies at one of the area's two spots (controls review,
  // 2026-11-19): picked by the day on a walk alone, by the room's seed on a
  // walk together, so both players find it in the same place. A hash, never
  // walkRng. It is nobody's until someone touches it (toy.js `claimed`).
  const yarnSpot = yarnSpotFor(areaId, roomSeed ?? new Date().toISOString().slice(0, 10), areaData.yarnSpots);
  if (yarnSpot) {
    toy.spot = { x: yarnSpot.x, z: yarnSpot.z };
    toy.placeAt(yarnSpot);
  }
  // yarn-rally ghost ball: a single shared marker rendered wherever a
  // REMOTE player's state message currently reports an active toy
  // position (session.remoteToy, kept in sync by net.onState below) — it's
  // not a real toy.js instance, just a visual + hit-test target for
  // "bat the ghost to request authority". The same yarn ball to look at.
  const toyGhost = buildYarnBall();
  toyGhost.visible = false;
  scene.add(toyGhost);
  // v18 CF-1: without this getter Big Swat never activated in the running
  // game — tippables.js accepted opts.getState from the day it shipped, but
  // this call still passed two arguments, so hasSkill saw a null save and
  // every path stayed on its pre-v18 behaviour.
  //
  // A live GETTER, not a snapshot of progression.state: the walk session is
  // built before the ability is ever queried, and hasSkill reads the feat
  // tally off the save, so a player who crosses 40 tip-overs mid-walk gets
  // Big Swat on the very next swat instead of after a reload.
  const tippables = createTippables(scene, areaData.tippables ?? [], {
    getState: () => progression.state,
    ground,
  });
  // v21 3b — the things a cat can pick up in its mouth, and the mouth that
  // holds one. Created long after mergeStaticProps, so nothing here is
  // merged. The den has nothing to carry: an empty list keeps the per-frame
  // update and endWalk's marks unconditional. `onDeck` is the builder's deck
  // test over this area's waters (the seaside pier, the Docks bridges):
  // interactions.js holds the drop and the rain slip there (ruling R42),
  // since a thing put down lands at ground height, under the boards, and
  // netevents.js ignores a co-walker's drop onto one.
  const carry = {
    mouth: createMouth(),
    items: createCarryables(scene, isDen ? [] : propsFor(areaId).carryables, { ground }),
    onDeck: (x, z) => onAnyDeck(areaData.waters, x, z),
  };
  // Task 8 — in a co-walk, a remote cat that leaves or goes quiet takes what
  // she was holding with her (netevents.js). Harmless solo: no remote ever
  // holds anything there.
  // Found outfits: a partner rebuilt for a new look keeps her clan escort.
  takeHeldItemsWithRemotes(remotes, carry.items, cat, { getClanCats: () => clanCats });
  // v21 3b Task 10 — the cups, pots and books a perched cat can knock off a
  // ledge. A knocked one stays down for the rest of this walk and nothing is
  // saved. Created after mergeStaticProps, so nothing here is merged; the
  // den's list is empty. Deliberately NOT registered with the mover decals
  // below: a mover decal sits on the ground under its object, so a cup on a
  // car roof (or in mid-fall) would trail a shadow blob along the road.
  // knockables.js lays its own fixed decal under each one once it lands.
  const knockables = createKnockables(scene, areaData.knockables ?? propsFor(areaId).knockables, { ground });
  // v21 3b — the things this player has left behind. In the den that is what
  // they carried home, laid out in front of the hearth; outdoors, the posts
  // they scratched, the holes they dug, the things they set down somewhere
  // new, and (Task 12) the paws they left on a rival's border — plus a post
  // at each markable that has nothing standing there. The colliders, the
  // walkable test and the spawn tell a scratch which side of its post to
  // face. Created after mergeStaticProps, so nothing here is merged. Nothing
  // here animates (no render-loop update). Private: never on any wire.
  const playerMarks = createPlayerMarks(scene, areaId, progression.marksIn(areaId), {
    keepSlots: propsFor(areaId).keepSlots,
    colliders: areaData.colliders,
    isWalkable: (x, z) => isWalkableAt(areaData, x, z),
    spawn: areaData.spawn,
    ground,
  });
  const scent = createScent(scene, areaData, walkRng);
  // The posts playerMarks put up are solid: the cat stops at them, as at any
  // other post. Added to this walk's own collider list (a fresh array per
  // area build) before the first frame — main.js hands that list to
  // player.update every frame. Added AFTER the scent is laid, so the buried
  // treats land exactly where they always did.
  for (const p of playerMarks.posts) areaData.colliders.push({ ...p.collider });
  // The border posts' colliders (R13): live list only, after clearSpot, the clan's
  // frozen copy and the scent, so shared systems never see them.
  for (const c of dressing?.colliders ?? []) areaData.colliders.push({ ...c });
  // The gates' posts beside them, and (R11) the leaf circles of every gate
  // shut now: attach() keeps the list, so a gate opened mid-walk takes its
  // circles off it again.
  for (const c of gates.colliders) areaData.colliders.push({ ...c });
  gates.attach(areaData.colliders);
  for (const c of teleColliders) areaData.colliders.push({ ...c });
  // v21 3b Task 14 — the cat flaps in garden gates and the gaps in hedges. A
  // cat that walks through one swings it the way it went, and it keeps a
  // gentle sway for the rest of the walk. Its frame is solid and its opening
  // is not: the frame circles join this walk's collider list here, AFTER
  // clearSpot moved the POIs (so no race ring or quest spot shifts for them)
  // and before the player's first update. Created after mergeStaticProps,
  // so nothing here is merged; the den has none. Pays nothing, saves
  // nothing, and sends nothing: main.js hands it every cat on my screen, so
  // a partner's push swings it here too.
  const pushThroughs = createPushThroughs(scene, propsFor(areaId).flaps, { reducedMotion, ground });
  for (const c of pushThroughs.colliders) areaData.colliders.push({ ...c });
  // v21 3b Task 15 — somewhere to drink, eat and nap: a bowl or a birdbath,
  // a dish or a fish crate, a cushion or a doormat. The den's are the bowls
  // and the hearth rug it already has, so it gets no new mesh. Only the
  // birdbaths are solid: their colliders join the list here, after clearSpot
  // (as the flaps' do). Nothing animates, created after mergeStaticProps
  // (nothing merged). Pays nothing, saves nothing, sends nothing;
  // session.rest is the one in progress.
  const rests = createRests(scene, propsFor(areaId).rests, { ground });
  // Bigger areas: a strip's own rest spots (areaData.rests) join the area's.
  rests.add(areaData.rests);
  for (const c of rests.colliders) areaData.colliders.push({ ...c });
  // The birthday cake is solid: its collider joins the list once every
  // prop's is in it, so its spot keeps clear of them all.
  const bdayPlan = bdayOn ? bdayLife.planGathering(areaData, { speaker: bdaySpeaker, perClan: bdayPerClan }) : null;
  if (bdayPlan) areaData.colliders.push({ x: bdayPlan.cake.x, z: bdayPlan.cake.z, r: bdayPlan.cake.r });
  return { carry, yarnSpot, toy, knockables, playerMarks, pushThroughs, rests, scent, tippables, toyGhost, bdayPlan };
}

// The gifts stashed at scenic spots, the den's tamed cats, and the solo walk's gift rolls (best friends, the one found gift).
export function setupGiftsAndDen({
  areaData, areaId, createDenCats, ground, isDen, progression, reducedMotion, roomSeed, scene, soloSeed,
  state, strayCats,
}) {
  // v18 Task 3.2 Gift Paws — the gifts this player has stashed at scenic
  // spots on earlier walks, rendered where they were left. Read off the
  // save, joined onto THIS area's scenics by gifts.js (a spot id that no
  // longer exists is skipped, never defaulted to the origin). The den has
  // no scenics, so it gets the inert stub.
  const gifts = isDen ? NO_GIFTS : createGifts(scene, areaData.scenics ?? [], progression.giftsIn(areaId), { ground });

  // v21 Stream 2: the colony's tamed cats live in the den, each at its fixed
  // home spot (taming order -> DEN_HOMES index), and each UTC day gets into
  // something different. Built from the save, draws nothing from walkRng.
  // denResidents leaves out a tamed cat past the last home (tamed cats are
  // never trimmed, so there can be more of them than COLONY_MAX).
  const denCats = isDen && state.colony
    ? createDenCats(scene, denResidents(state.colony).map(({ cat: c, home }) => ({
      name: c.name,
      breed: strayBreed(c.name),
      wear: colonyWear(c.wear, CATALOG.accessories),
      home: { x: home.x, z: home.z },
      moment: denMoment(c.name, new Date().toISOString().slice(0, 10)),
    })), {
      reducedMotion,
      // A queen's little ones sit beside her: derived from the same residents
      // and the colony's cats (a fed one is a colony cat, so it drops out),
      // nothing stored and no den slot of their own.
      kits: placedKits(denResidents(state.colony), state.colony.cats),
      // Keep cats off the den's fixed props and the furniture the player
      // placed: areaData.colliders already holds both (fixtures plus
      // placed pieces); boxes are the cardboard box, the paper bag and any
      // placed box, which have no collider.
      obstacles: [
        ...areaData.colliders.map((c) => ({ x: c.x, z: c.z, r: c.r })),
        ...(areaData.boxes ?? []).map((bx) => ({ x: bx.x, z: bx.z, r: 0.5 })),
      ],
    })
    : NO_DEN_CATS;

  if (roomSeed === undefined) {
    const soloGiftRng = mulberry32((soloSeed ^ 0x61f75a3) >>> 0);
    for (const stray of strayCats.strays) {
      // CF-7: was a bare Math.random(). Harmless as written — this whole
      // block is already solo-only, where walkRng IS Math.random — but the
      // guard and the roll were two separate facts a future edit could
      // separate, so the roll now names the walk's stream explicitly.
      //
      // Mid-walk resume: these draws (and the found gift's below) depend on
      // the save, which changes during a walk: a new best friend or a first
      // stashed gift would shift every walkRng draw after them on a walk
      // picked up again. So solo they have a stream of their own, and the
      // scent and the goals behind them draw the same either way.
      if (progression.friendLevel(stray.name) === 'best' && soloGiftRng() < 0.3) stray.hasGift = true;
    }
    // ...and at most ONE stashed gift may be found this walk. Solo-only,
    // exactly like the best-friend roll above: the draw is conditional on
    // a list only this client can see, so taking it off a room walk's
    // shared walkRng would desync every downstream draw for the co-walker
    // who has no gifts of their own.
    //
    // The finder is a wandering stray by default and is handed over to a
    // ghost visitor if one turns up (see spawnGhosts) — ghosts arrive
    // asynchronously and may never arrive at all, so assigning the stray
    // first is what keeps the ability from being dead for an offline
    // player. claimGift() is the single point of truth for the payout, so
    // the hand-over can never award twice.
    const found = pickFoundGift(soloGiftRng, gifts.list);
    if (found && strayCats.strays.length) {
      const finder = strayCats.strays[Math.floor(soloGiftRng() * strayCats.strays.length)];
      if (finder) finder.foundGift = found;
    }
  }
  return { denCats, gifts };
}
