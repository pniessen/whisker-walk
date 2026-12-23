// The walk session: the one list of every field a walk session can hold.
//
// startWalk (game/walk.js) builds a session with createSession({...}) and
// hands it to setSession; main.js, game/interactions.js, game/netevents.js,
// game/avatar.js, game/clanfight.js, game/crossing.js and friends read and
// write it from then on. Before this file the only way to know what a
// session held was to read all of them: the literal in startWalk named some
// fields, and dozens more were assigned onto it later, one by one.
//
// createSession returns a plain, mutable object with EVERY field below
// present from the start: the ones passed in keep their values, the rest
// start as `undefined` — exactly what code saw before the late assignment
// existed, so no reader's behaviour changes (nothing enumerates a session's
// keys). It throws on a key it does not know, so a typo at construction
// fails loudly. It does not seal or proxy the object: production code may
// still assign any field at any time, and test/session.test.js is what
// keeps this list honest — it scans src/ for session field assignments and
// fails on any name missing here.
//
// "Passed in" fields are the ones startWalk's literal supplies (the
// comments beside each initialiser in walk.js say how it is built);
// "late" fields are assigned after construction, by the file named.

/** Each name, with its one-line description in a comment (a string would be downloaded at start-up). In groups; order here is documentation only. */
const FIELDS = [
  // ── World: the scene and the area it was built from ─────────────────────
  'scene', // the THREE.Scene this walk renders
  'areaData', // the area definition (bounds, colliders, spawn, scenics…) the walk was built from
  'areaId', // late (walk.js): the area id, set beside the race
  'ofWalk', // late (game/avatar.js): answers this session, hung on her own cat so she can glance about (cat/headlife.js)
  'swim', // late (game/avatar.js): the Reef swim pose blend, 0 on the sand to 1 when floating
  'story', // late (placestory/hook.js): the place story running on this walk (placestory/host.js), or null
  'job', // late (walk.js): the walk's place job (jobs/live.js startJob), or null when this walk has none
  'jobsMod', // late (walk.js): the lazily loaded place-jobs module (src/jobs/index.js), null when this walk got no job chunk
  'swimMod', // late (game/avatar.js): the lazily loaded swim pose module (src/cat/reefswim.js), null until a place floats
  'ground', // the area's ground (groundOf(areaData)) every system stands on
  'tier', // the render quality tier this walk was built at
  'useComposer', // whether frames go through the post-fx composer (tier.postFx; adaptquality.js may turn it off)
  'duskMode', // the walk was asked for at dusk
  'duskActive', // the walk was ACTUALLY dusk (glow-collar gated): the secrets roll, the fireflies, room configs
  'countsDusk', // the walk counts as a dusk walk (walkDusk below) — endWalk credits duskWalks from this, and the resume note keeps it
  'reducedMotion', // the reduced-motion setting, read once per walk rather than per frame
  'weather', // this walk's weather (condition, rain…)
  'areaLife', // the area's own life (Gorge birds, cave glow, ambience mix) or NO_AREA_LIFE
  'walkStamp', // this walk's id stamp (kept across a mid-walk resume)
  'soloSeed', // a solo walk's seed for walkresume.js (undefined on a room walk)
  'resumeTries', // how many times picking this walk up has failed (main.js clears it once it runs)
  'resumed', // late (walk.js): this walk was picked up again from a mid-walk save
  'healthy', // late (main.js): the last frame ran clean — false after a frame error, true again after a good frame

  // ── Render rigs: each a { update, dispose }-shaped helper ───────────────
  'fx', // one-shot particle effects (createFx)
  'water', // the area's water surfaces bundled as one rig (safe with no water)
  'waterDress', // the area's water dressing (reeds, lily pads…)
  'wind', // the wind field the area registered into
  'grass', // lawn tufts, updated beside wind
  'duskLawn', // the dusk tint on ground and grass (when the walk has a dusk look)
  'paws', // paw prints the cat leaves
  'balloons', // the birthday balloons behind her cat (render/partyballoons.js)
  'splash', // water splashes
  'fish', // fish jumping in the water
  'clouds', // drifting sky clouds (render/clouds.js), per-area seed, never walkRng
  'ambient', // drifting leaves and fluff (reads the weather live)
  'shadows', // the sun's view-following shadow camera rig, refitted every frame after the player moves
  'decals', // contact-shadow decals, updated once per frame after everything that owns one moved
  'skyLife', // sky birds on their own rng stream (no-op stub in the den)
  'treeFade', // late (walk.js): fades trees that hide the cat from the camera
  'stripTiles', // late (walk.js): bigger areas, the strip tiles drawn near the cat (render/striptiles.js)
  'rustle', // late (walk.js): bush rustles as the cat brushes past
  'glimpseHold', // late (jobs/glimpselive.js): true while the opening glimpse runs; avatar.js holds the cat still
  'fightCam', // late (walk.js): the fight camera, or null where no fight can happen
  'minimap', // late (walk.js): the corner map, or null in the den
  'minimapKit', // late (walk.js): { createMinimap, buildMapLayer } for the split HUD second corner maps, or null in the den
  'minimapShown', // late (walk.js, main.js): the player's engaged state the corner map last showed, or null
  'raceRingShown', // late (walk.js, main.js): the race ring the HUD last pointed at, or null

  // ── The player's cat ────────────────────────────────────────────────────
  'cat', // the player's cat group
  'pose', // the wire pose this frame (avatar.js), sent to co-walkers
  'idleTime', // seconds standing still (avatar.js)
  'lookAt', // late (marketlive.js): where her head turns to look (the Market's coo; avatar.js aims her head at it), or null
  'notice', // late (jobs/ladderlive.js): { at, until, kind } a job cue she perks at, until on the walk clock; avatar.js ages it out, or null
  'cueAsk', // late (cueladder.js, ?cues=1): asks the open step for help (the meow calls it), or null
  'cuePin', // late (cueladder.js, ?cues=1): { x, z, place } the map pin: where the open job or story step waits, or null
  'cueRoute', // late (placestory/cuestory.js, cueroute.js): { pinFor(pos, pin) } the second cat's own pin on the way round, or null
  'autoTrot', // late (jobs/ladderlive.js): { to, left } the help ladder rung 2 trot; avatar.js walks it and clears it, or null
  'jobLies', // late (jobs/kindslive.js): { x, z } where a place job's item she put down lies, or null
  'freezeTime', // seconds the cat is frozen (a scuffle, a fright)
  'boxTime', // seconds sitting in a box
  'perched', // the perch the cat is on, or null
  'perchHold', // the perch a jump put her on with the stick already held, or null: a push does not take her off it until the stick is let go (climbing.js stickTakesOff)
  'pounceTime', // seconds left in the current pounce
  'climbT', // seconds left in a perch climb drawn as a jump (game/interactions.js; avatar.js plays the pounce pose off it)
  'leapArc', // a ride's leap in or hop down, drawn as a jump: { dx, dy, dz }, from less to as climbarc.js has it (src/fairleap.js, game/rideleap.js; game/jumpclock.js picks the jump's kind from it)
  'leaping', // late (game/rideleap.js): in the air on the way onto or off a place's own ride, so no other ride offers itself
  'drawOff', // the climb jump's draw-only offset (avatar.js; game/composer.js applies it around the render)
  'pounceCooldown', // seconds until the next pounce
  'landTime', // seconds of landing squash left
  'stepPhase', // the walk-cycle phase
  'slowmoTime', // seconds of slow-mo left (a stalked hunt)
  'stretchTime', // seconds of wake-up stretch left
  'sniffTime', // seconds of sniff left
  'rest', // the current rest { kind, t } (a drink, a nap), or null
  'chasing', // late (walk.js): a dog or rival is chasing the cat (avatar.js plays the run gait)
  'slopeTilt', // late (avatar.js): the eased { pitch, roll } lean into the slope
  'rideTilt', // late (skate/boardlive.js): { pitch, roll } of a rider's lean with her board, or null
  'cameraMode', // photo camera mode is on
  'wasZooming', // the cat was doing zoomies last frame
  'zoomTrailAccum', // seconds since the last zoomies trail puff

  // ── Other cats and creatures ────────────────────────────────────────────
  'critters', // mice, birds and other critters to hunt
  'strayCats', // the stray cats (straycats.js)
  'clanCats', // the cats who live in this territory, a list apart from the strays
  'denCats', // colony cats lounging in the den (den only)
  'ghosts', // friends' ghost cats (NO_GHOSTS until rolled)
  'remotes', // co-walkers' cats
  'clanBuddy', // the clanmate on patrol with me, or null (interactions.js)
  'birthday', // late (walk.js): her birthday party on the island (world/birthdaygathering.js), or null
  'birthdayVisit', // late (walk.js): a birthday walk in a place she has not opened, so endWalk counts no walk there
  'intruders', // late (walk.js): a neighbouring territory's cat crossing this one, or NO_INTRUDERS
  'fightButtons', // walk.js: Settings "Fights: Buttons", read before the fights are built
  'clanFight', // late (walk.js): the territory fight / border-patrol fight, or NO_CLAN_FIGHT
  'awayFights', // late (walk.js): the walk's book of away fights with the roaming cats (awayfights.js), or null
  'rival', // late (walk.js): the rival's border and its patrol, or NO_RIVAL
  'dog', // late (walk.js): the yard dog
  'farm', // Appletree Farm's animals (farmanimals.js), or NO_FARM anywhere else
  'fair', // the Fairground's rides (fairlive.js), or NO_FAIR anywhere else
  'market', // the Market Square's stallholders and treats (marketlive.js), or NO_MARKET
  'traversal', // the balance walk, leaps, drops and climb-ups (traversallive.js), or NO_TRAVERSAL where the area places none
  'homeCue', // late (game/homecue.js): the one gentle pointer home after ALL GOALS COMPLETE, or null
  'farmObjective', // late (interactions.js): whether the HUD's objective line is showing a Farm job
  'kittenEnc', // late (walk.js): the lost-kitten encounter, or null
  'kittenPlanKind', // late (walk.js): which kitten encounter was planned, or null
  'enemies', // the enemy system's per-walk scratch log (who swatted, who was forgiven)

  // ── Clan and territory ──────────────────────────────────────────────────
  'campMarker', // the camp's marker for the corner map, or null
  'postMarkers', // border posts for the corner map (null in the den and in Legacy)
  'clanPaid', // per-walk pay caps for the territory verbs (interactions.js CLAN_PAY_CAP)
  'clanHome', // late (walk.js): the group whose home this territory is, or null
  'colonyWalk', // solo, or a room of only my colony partner — gates the live colony-feed event
  'crossing', // late (crossing.js): the crossing card being asked { to, name, via?, kind?, asking?, going?, room? }, or null
  'crossLed', // late (crossing.js): a co-walker already led this walk across a border or through a gate
  'walkOnAnswer', // late (crossing.js): a guest's answer to the host's walk-on ask { via, at, pending }, so the ask's resend is not answered twice
  'walkOnWatch', // late (crossing.js): the remover of a guest's watch for the host's state from the place she last said yes to (ruling R18), or null
  'gates', // the gateways drawn at this place's edges (world/gateway.js addGatewayDressing), or NO_GATES (the den, Legacy)
  'arrivedVia', // late (walk.js): the gate end or border post she came in by on a walk-on, or null (none, or the spawn)
  'cameFrom', // the place walked on from (Back button), or null
  'backName', // late (walk.js): its name, or null
  'walkingOn', // late (walk.js): a walk-on is waiting for its place to load (the moment is up over this walk), else false

  // ── Things in the world ─────────────────────────────────────────────────
  'collectibleMeshes', // collectible id → mesh
  'goldMice', // late (walk.js): golden mice, or the inert NO_GOLD_MICE stub
  'find', // late (walk.js): this walk's find (foundwear/live.js), or NO_FIND
  'findCard', // late (findcard.js): the find card being shown { id }, or null
  'findNoseAt', // late (foundwear/live.js): walkTime of the last Twitchy Nose trail to the find, or of the last skill check it failed
  'holidayFinds', // late (walk.js): the holiday errand finds (world/holidayfinds.js), or null off season
  'cueTakes', // late (walk.js, ?cues=1): the Twinkles on collectibles and finds lying about (cuetakes.js), or null
  'winterLights', // late (walk.js): the walk's Light the Lights tracker (game/winterlights.js), or null when the lights are not on
  'winterLit', // late (walk.js): this place's lit thirds 0..3 at the walk's start, or null when the lights are not on
  'storyOn', // late (walkcards.js): this place has a story card (the pause card then offers Story so far)
  'storyCard', // late (walkcards.js): the story card (ui/storycard.js, a lazy chunk), or null until it has loaded or where there is none
  'trial', // late (trialhook.js)
  'trialWake', // late (trialhook.js)
  'tallyFeat', // late (walkareas.js): records a crossing or leap feat and shows a new skill's card at once (cat two's crossings, src/coop/acts.js)
  'wants', // late (trialhook.js): the keyed spots' wants (trials/keywants.js, a lazy chunk), or undefined
  'trialStory', // late
  'storyLooking', // late (placestory/roofs): she may look for the spike, so no moon over the telescope view
  'secrets', // secret spots to find
  'tippables', // things the cat can tip over
  'knockables', // things the cat can knock off a ledge
  'pushThroughs', // cat flaps and other push-through gaps
  'rests', // places to drink or nap (birdbaths…)
  'playerMarks', // the player's scent marks and scratch posts
  'gifts', // gifts stashed at scenics
  'scent', // the scent trail system (draws on walkRng)
  'scenicsVisited', // late (walk.js): scenic ids visited this walk, or null in the den
  'balkedPuddles', // puddles the cat has already balked at
  'race', // late (walk.js): the climb race, or null
  'raceDate', // late (walk.js): today's date, for the race's once-a-day best
  'errandRows', // late (walkencounters.js): the world errands she has started this walk, as rows of the one errands list (goals.js goalRows), or null
  'errands', // late (walk.js): the walk's errands (src/errands/index.js), or null with the jobs switch off

  // ── Quest, carry, toy ───────────────────────────────────────────────────
  'quest', // the current quest, or null
  'questGiver', // the quest giver's cat
  'questObject', // the quest object to find
  'questTrailAt', // late (interactions.js): when the quest trail was last laid
  'carry', // carrying: the mouth, the carryable items, and the deck test
  'walk', // per-walk carry tally { carried, carryCap }
  'toy', // the found yarn ball (toy.js): lying at its spot, rolling, or in the mouth
  'toyGhost', // the yarn-rally ghost ball: a marker at a remote player's toy, batted to ask for authority
  'remoteToy', // a co-walker's toy state { ownerId, pos, at }, or null
  'batCount', // how many times the yarn ball has been batted this walk
  'batReady', // the toy can be batted again
  'yarnSpot', // today's yarn spot { x, z, where } (propsets.js yarnSpotFor), or null
  'yarnStuck', // seconds the yarn ball has been out of every cat's reach (avatar.js rolls it home at 25)
  'yarnCheck', // late (avatar.js): seconds since the yarn ball's reach was last checked
  'together', // late (walknet.js, each roster sync): true while every room member advertises the together key, so a co-walker's find pays this cat too (together.js)
  'yarnGrace', // late (netevents.js): until when a ball just handed to me cannot lose a tie (yarnshare.js)
  'yarnAlone', // late (yarnshare.js): seconds with no yarn ball on any screen of a walk together
  'tKeyTold', // late (main.js): T's "yarn balls lie around now" toast has been shown this walk
  'climbAccum', // late (main.js): seconds since the paw's climb badge was last worked out

  // ── Senses, prompts, moments ────────────────────────────────────────────
  'noseNextAt', // late (interactions.js): when the nose hint may refresh next
  'whiskerNextAt', // late (interactions.js): when the whisker tingle may fire next
  'prompt', // the action prompt on screen, or null
  'answer', // late (walk.js): answers presses with world reactions, sounds and lines (src/answers/index.js), or null until loaded
  'hints', // late (tips.js): the hint engine for this walk (src/hints.js), or undefined in the den
  'lesson', // the guided first walk or the first camp walk on this walk (game/guidewalk.js), or null: { kind, open, … }
  'autoSniffAt', // late (autosniff.js): the walk time of the last stand-still sniff
  'walkTime', // late (autosniff.js): seconds this walk has been played
  'lastPromptKind', // the kind of the last prompt shown, or null
  'momentTimer', // seconds until the next ambient moment
  'activeMoment', // the ambient moment playing { m, timeLeft }, or null

  // ── Score and goals ─────────────────────────────────────────────────────
  'goals', // this walk's goals, or null in the den (every consumer treats null as no goal HUD)
  'roleWalk', // late (walk.js): her made cat's lazy role module (game/rolewalk.js: the goal row and the line a cat says to her), or null
  'greetCue', // late: greet cue or null
  'startPoints', // points at walk start
  'startLifetime', // lifetimePoints at walk start, for the summary: paws earned this walk (walkresume.js walkEarned)
  'discoveryCount', // discoveries this walk
  'catsGreeted', // cats greeted this walk
  'rankTitle', // the rank title shown, updated when it changes

  // ── Fight (clanfight.js) ────────────────────────────────────────────────
  'fight', // late (clanfight.js): the fight in progress, or null
  'fightPose', // late (clanfight.js): the cat's pose in the fight
  'fightLift', // late (clanfight.js): the cat's lift in the fight
  'hopLift', // late (marketlive.js): the cat's lift in the Market's shoo hop
  'fightPitch', // late (clanfight.js): the cat's pitch in the fight
  'fightRoll', // late (clanfight.js): the cat's roll in the fight
  'fightGait', // late (clanfight.js): the cat's run speed walking over to the fight

  // ── Online: rooms and co-walks ──────────────────────────────────────────
  'net', // late (walk.js): the room connection — undefined on a solo walk
  'playerId', // late (walk.js): my id in the room — undefined on a solo walk
  'petName', // late (walk.js): my cat's name as co-walkers see it — undefined on a solo walk
  'netSendAccum', // seconds since the last position send
  'isBlocked', // late (walk.js): (id) → whether I blocked that player — room walks only
  'chatBubbles', // late (walk.js): chat bubbles over cats
  'chatWheel', // late (walk.js): the phrase wheel
  'sendPhrase', // late (walk.js): sends a chat phrase (keyboard-driven send)
  'chatHintPending', // late (walk.js, main.js): the chat hint is still to be shown
  'pendingBoop', // a boop I asked for, or null
  'incomingBoop', // a boop asked of me, or null
  'tagChain', // the pounce-tag chain, or null
  'groomTimers', // player id → mutual-grooming timer
  'duetWindow', // the open meow-duet window, or null
  'rally', // the yarn rally in progress { count, lastId, at }, or null
  'roomSeed', // the room walk's seed, the one a walk-on derives the next room walk's from (undefined on a solo walk)
  'netOffs', // the removers of this walk's net handlers (net.on*): freeWalk calls each, so a room kept for the next walk hands nothing to this one

  // ── Start and end of the walk ───────────────────────────────────────────
  'welcome', // late (walk.js): the welcome line on the Ready card
  'portrait', // late (walk.js): her cat's picture for the Ready card and summary
  'started', // late (walk.js, main.js): the Ready card has been dismissed
  'startLines', // late (walk.js): lines to toast once the walk starts, or null
  'arrivalLine', // late (walk.js): the wanderer's arrival line, or null
  'moveLines', // late (walk.js): toasts for newly unlocked fight moves, or null
];

/**
 * walkDusk({ duskMode, room, collar, evening }) → { duskActive, eveningLook, countsDusk }
 * — what a walk makes of dusk, worked out once, in startWalk (game/walk.js).
 *
 *   duskActive   the walk was asked for at dusk and really is: a solo walk
 *                only with the Glow Collar on; a room walk takes the host's
 *                choice (`room`), already gated on the host's own collar, so
 *                every device rolls the same weather and secrets.
 *   eveningLook  the walk looks like dusk (the dusk light, sky, night sky,
 *                ambience and music): a dusk walk, or an area that is always
 *                evening (areaData.evening, the Rooftops), whatever was asked.
 *   countsDusk   it counts as a dusk walk (Night Eyes' tally, the resume
 *                note): a dusk walk, or an evening area with the Glow Collar
 *                on — "only when the Glow Collar is on, as the rule is today".
 */
export function walkDusk(/** @type {{ duskMode?: unknown, room?: unknown, collar?: string | null, evening?: unknown }} */ { duskMode, room, collar, evening }) {
  const glow = collar === 'glow';
  const duskActive = room ? !!duskMode : !!duskMode && glow;
  const always = evening === true;
  return { duskActive, eveningLook: duskActive || always, countsDusk: duskActive || (always && glow) };
}

/** Every field a walk session can hold, in the order above. */
export const SESSION_FIELDS = Object.freeze([...FIELDS]);

const KNOWN = new Set(SESSION_FIELDS);

/**
 * createSession(fields) → a plain mutable session with every SESSION_FIELDS
 * key present: the values passed in, `undefined` for the rest. Throws on an
 * unknown key (a typo at construction).
 * @param {Record<string, unknown>} fields
 * @returns {import('../types/session.js').WalkSession}
 */
export function createSession(fields) {
  for (const key of Object.keys(fields)) {
    if (!KNOWN.has(key)) throw new Error(`createSession: unknown session field "${key}" (add it to src/game/session.js)`);
  }
  /** @type {Record<string, unknown>} */ const session = {};
  for (const name of SESSION_FIELDS) session[name] = Object.hasOwn(fields, name) ? fields[name] : undefined;
  return /** @type {import('../types/session.js').WalkSession} */ (/** @type {unknown} */ (session));
}

/**
 * createSessionStore() → the one holder of the current walk session (or null).
 * main.js makes one and hands it down; only the walk lifecycle calls set().
 * isCurrent(s) is the stale-callback guard: true only while s is still THE session.
 * onChange(fn) calls fn(next, prev) on every set and returns its unsubscribe.
 * @template [T=import('../types/session.js').WalkSession]
 */
export function createSessionStore() {
  /** @type {T | null} */ let current = null;
  /** @type {Set<(next: T | null, prev: T | null) => void>} */ const listeners = new Set();
  return {
    get: () => current,
    set(/** @type {T | null} */ next) {
      const prev = current;
      current = next;
      for (const fn of [...listeners]) fn(next, prev);
    },
    isCurrent: (/** @type {unknown} */ s) => current === s,
    onChange(/** @type {(next: T | null, prev: T | null) => void} */ fn) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
  };
}
