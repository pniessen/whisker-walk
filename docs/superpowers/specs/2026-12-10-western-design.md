# Tumbleford: a frontier-town world (cowboys and all), design and honest verdict (design only, 2026-12-10)

Lane E7 (future world planning), job `world-plan-western`. Docs only: nothing in `src/`, `test/` or `features/` changes (one added place card in `docs/research/2026-12-08-world-landmarks-pack.md`, section 0). The owner asked on 2026-12-10 for a Western Town. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session (file named), **[J]** my judgment, **(est.)** an estimate with no measurement behind it. Pictures: `tools/verify/western-mockups/{plan,spot,lead,ride,drive,phone}.png` (not in git; the page `tools/verify/western-mockups/index.html` is, and re-makes them with `scripts/record-page.mjs`). They are **flat primitive shapes**: composition, sizes and mood, not the game's renderer or final art. (The brief named the page `verify-london-mockups.html`; that file already exists for the London design, so this one has its own folder, as the Savanna and Canyon mock-ups have.) Format as `2026-12-09-london-design.md` and `2026-11-28-viking-boat-design.md`.

**Names.** The in-game place is **Tumbleford** (id `tumbleford`): an invented town, not a real one. Lead **Saffron**, pony **Chaparral**. All grepped free in `src`, `docs`, `features` on 2026-12-10 (`tumbleford`, `saffron`, `chaparral`: no hit). Taken, so not used: Sorrel, Biscuit, Clover, Nutmeg, Juniper (clan words, stray names, the tour's balloon cat). Every fact about the real frontier is **from my general knowledge and flagged "check against a reliable source"** before it goes on any card (landmarks pack `:5-7`).

## 0. Should we build it? Verdict: **build with changes**

**Build it, as a stop on the World Tour after Venice's first slice has passed its gate, with four changes to the pitch.** Reasons, in one read:

1. **Children ask for this and the game has none of it.** No horse, cactus, tumbleweed, windmill, water tower or cattle exists in the walkable game: `grep -i "horse|cactus|tumbleweed|cowboy|corral|mesa" src` finds only carousel horses in the Fairground (`src/fairsim*.js`), a Reef seahorse, a Greenhouse cactus journal page (`src/greenhousepages.js:7`) and the cat-code word list **[E]**. A town built as one dusty street, with a horse you ride and a herd that walks past you, is new to the player's eye.
2. **Cheap where it counts.** The ride is a proven path ride (`src/world/pathride.js`) with a perch seat taken from the Farm's cow ride (`src/farmanimals.js:1-18`); the herd is the Farm's cow model with a longhorn row in its look table (`src/farmmodels.js:106,129`); buildings are boxes with porches (low triangles, few meshes). About **27,000 built triangles and about 24 builder-days (est.)**, against Venice's 40 to 45 and Clockbend's 28.
3. **The IP risk is real but avoidable, and one of the risks is easy to miss:** a **calico cat sheriff in an animal-cast western town is the premise of a published children's series** (*Sheriff Callie's Wild West*, from my recollection of a Disney Junior show; **check**). So our lead is **not a sheriff, not a calico, has no bird sidekick** (section 2). Guns, a jail, wanted posters, a saloon with alcohol, gambling, branding irons and every Native American image are **not drawn at all**.
4. **It must not be a fourth warm, dry, open world in a row.** Dune Oasis, Rock Canyon and Sunset Savanna are all designed (`2026-12-09-*-design.md`) and share "dry, warm, wide". Tumbleford's defence is that it is the **only one with a built street, a horse and a herd that comes to you**; if the owner builds more than two of the four, they should not share a sky or a verb (section 3).

**The four changes to the pitch.** (a) **No sheriff character**: the sheriff's star is a *town trophy on a hook* (section 2); the cat may be given it at the end only as a keepsake that is "save change: the owner's yes" (section 12). (b) **"Cowboys and all" means two ranch hands in ordinary work clothes** (hats, neckerchiefs, no holsters), optional, never a costume party; the default cast is animals (landmarks pack section 5, rule 8), the owner decides (D2). (c) **A milk bar, not a saloon**: milk, cocoa, pie, no bottles on shelves, no card tables, no dice. (d) **The drive goes "to the summer grass"**, not to a sale: nothing about slaughter, branding irons or selling animals; check the postcard wording (section 2).

**Do not build it first.** Venice V1+V2 proves the Postcard Voyage frame (`landmarks-pack.md` section 8.8); Tumbleford reuses its balloon arrival, album page and tour plumbing. If the tour's gate fails, Tumbleford still stands alone as a flagged place.

## 1. The place card (what the research would have written)

| Field | Tumbleford |
|---|---|
| **Place** | A made-up frontier town in a dry plain with red mesas on the horizon (about 90 x 78 m), our own name |
| **Lead** | **Saffron**, the Milk Bar's keeper, a cream cat with dark-brown mask, ears, socks and tail (own invention); helper animals: **Chaparral** the old pony, calves and cattle, prairie dogs, a jackrabbit, a circling hawk |
| **Signature move / ride** | **The pony on the Long Trail**: board at the corral, sit, ride a 150 m loop out to the windmill and home, hop off any time; plus the **tumbleweed pounce** and, as the finale, **the herd coming down Main Street** |
| **Postcard fact (verify all)** | A **tumbleweed is a plant that dries, breaks off at the root and rolls with the wind to scatter its seeds**. Second, for the water tower: steam trains needed water every so often, so towns on the line built tall tanks; I recall the water was let down through a spout. **Check both and the age claims before a card says them** |
| **Effort** | M, about 24 builder-days (est.), slices in section 13 |
| **IP risk** | Medium, all avoidable by the list in section 2 |
| **Distinct** (research scale 1-5) | 3 to 4: nothing in `src` is a horse, a herd or a western street; clear overlaps with the Farm (animals) and the Fairground (a ride on an animal) |

(The same card is added as a new first section of `docs/research/2026-12-08-world-landmarks-pack.md`.)

## 2. IP, trademark, respect and tone: an honest check

Not legal advice; recollection; a lawyer decides (landmarks pack `:5-7`). The rule: **draw our own simple shapes and name nothing real in the game.**

| Thing | The worry (as I recall it) | What we do |
|---|---|---|
| **A cat sheriff with an animal town** | The children's series above has a calico cat sheriff, a cowgirl and animal friends (**check**; I recall a bird sidekick and an armadillo). A cat who is a sheriff, a calico, or has those friends would read as a copy | Saffron keeps a **milk bar**; no badge on her; **no calico**; the helper animals are a pony, calves, prairie dogs: **no armadillo, no bird sidekick, no "deputy"**. The star is a town trophy (below) |
| **Films, shows, books, characters** | A lasso-twirling toy cowboy, a lawman in a mask with a faithful friend, a Belgian gunslinger cartoon, a lizard in a desert town, a roadrunner and a coyote, a Texas desert-bird cartoon | **None.** No mask, no sidekick, no lizard in a hat, no "beep", no "yeehaw" catchphrases; the words stay plain in both word sets |
| **Real towns and shows** | Tombstone, Dodge City, the famous corral gunfight, Wild West shows, rodeo names | **Never named**; Tumbleford is invented; "Wild West" appears nowhere in the game (the postcard says "the frontier towns of the 1800s", **check**) |
| **Brands** | Hat, jeans, boot, whisky, tobacco, cola, rifle and wagon names; the stagecoach-and-express company logos; the mail-rider's name | **None.** Plain painted lettering ("MILK BAR", "GENERAL STORE", no logo, no real company); the stagecoach is **not drawn**; the mail is not a service |
| **The sheriff's star** | A star badge is generic, but real departments' badges, and the Texas lawmen's badge, carry protected shapes and words | A **plain six-point tin star, no lettering, no circle tips**, hanging on a hook over the Lost-and-Found (`lead.png` states it). No sheriff, no deputy, no "law" |
| **Guns, fights, violence** | The genre's centre; the brief says none | **No firearm, holster, toy gun, knife, rope-as-weapon, duel, "showdown", jail cell, wanted poster, hanging tree or fight between people.** A "wanted poster" is a **lost-pet notice** (a drawn animal, "Have you seen me?"). The lasso is **not a verb** (a rope is a hitching rope on a post) |
| **Alcohol, tobacco, gambling** | The saloon trade | A **milk bar**: milk, cocoa, pie. No bottles, no barrel taps, no pipes, no cigars; **no cards, dice or betting** (a checkers board is fine) |
| **Native American people, symbols and sacred places** | The genre's worst habit: tipis as decor, feathered headdresses, war paint, "Indian" as a costume or a foe, totem poles, the sacred buttes of a real people drawn as a backdrop. The real history is displacement and loss, not a children's backdrop | **None drawn: no figures, costume, tipi, headdress, totem, pattern or place name.** The mesas are **generic far flat cards in haze, never named, never climbable** (rule 3: sacred places are admired, not playgrounds; `landmarks-pack.md:189`); **no copy of any famous butte silhouette**: ours are trapezoids of our own proportions. If the owner ever wants the people of the plains in the game, that is its own design with consultation (D5), not a prop |
| **Mexican and Black cowhands, vaqueros** | The trade grew from vaquero work and many cowhands were Black or Mexican (**check**); the "sombrero and poncho" joke is a stereotype | The two optional ranch hands are drawn with **varied skin tones and plain work clothes**; no sombrero, poncho or accent; the postcard may thank the vaqueros **only after a reader checks it** |
| **Cattle drive and animals** | Drives went to railheads to be sold; branding is hot iron; whips and spurs | **To the summer grass**; no branding (a calf's patch is paint); **no whip, no spurs, no reins to pull**; the pony trots; nothing is hurt; no stampede |
| **Burial and ghost-town sites** | "Boot Hill", saloon ghosts, curses | **None.** No graves, no ghost story, no "curse" |
| **People** | Cowboy costumes are stereotypes | Animals by default; the two ranch hands are optional (D2), figures from `src/people/` (hats exist as a `bobble` kind in `look.js:75`; a brimmed hat is **not verified**, slice 2 checks) |

**What we do not need a lawyer for [J]:** a dusty street, a water tower, a windmill, a pony, cattle, a cactus, a tumbleweed, red mesas in the distance, a plain tin star. Orange and red are an accent for rock; nothing carries a logo.

## 3. How it differs, honestly: the nearest places

The nearest existing places, and why Tumbleford is not a copy:

| Nearest | What it has [E] | Why Tumbleford is not it |
|---|---|---|
| **Appletree Farm** (`farm`, bounds 88 x 94, `farm.js:63`; row 62,000 / 280 / 210; cows and goats, a ridable cow as a perch, a goat paddock, hens: `src/farmanimals.js:1-18`) | animals, fences, a perch ride on an animal, a barn, green | **The most honest overlap**: both have a fence, a ride on an animal and cattle. Differences a child sees: Farm is *green, tame, a working yard of five-ish animal kinds, with a hayloft to climb*; Tumbleford is *dry, wide, built as a street*, its animal is a **pony on a trail** (a path ride that goes somewhere), and its cattle are **a herd that walks through the town**, not a pen. We **reuse the cow rig on purpose** (a longhorn row), so it costs little and looks related but not the same |
| **The Fairground** (`fair`, 88 x 94, row 80,000; rides on a platform, carousel horses: `fairsimconst.js:16-48`) | rides, a merry-go-round with horses, loud, bright pink-and-red | A fair ride is a **fixed machine you board from a platform**. The pony is a **living animal on open ground** that follows a trail across the map. No ticket, no platform, no lights, no music loop; the mood is **quiet and wide**, not festive |
| **Dune Oasis** (`2026-12-09-dune-oasis-design.md`, #511; 96 x 84, dune board, digging, camel, three springs, a day that slides from noon to dawn) | a dry, warm, open place, a camel caravan, a water story | The Oasis is **land and water, no buildings except a ruined gate and tents, the verbs are sliding and digging**, the sky changes across the walk. Tumbleford is **a built street**, the verbs are **riding, pouncing, watching a herd**, and the light is **one long golden hour** (sundown at the finale). Both are about water getting somewhere (a pool; a tower), so **do not give both a "bring the water back" story** (D4): ours is about a **jammed windmill**, the Oasis's about three springs and a cracked jar |
| **Rock Canyon** and **Sunset Savanna** (designs) | red rock walls; wide wild herds | Canyon is a **narrow carved gorge**; Savanna is **wild herds that ignore the cat**. Tumbleford's mesas are only far cards, its herd is **tame, led by hands and in the town's service**. Still: four dry-and-warm designs is too many in a row (D4) |
| **Market Square** (`market`, 42 x 44, 62,000, stalls, a baker) | a street, stalls, a café-like counter, lanterns | One counter and a porch, **no stalls, no stallholder game, no square**. Tumbleford's street is **long and empty-looking on purpose** (wide sightlines to mesas), the Market's is a tight crowd |

**Versus Venice (stop 1) and Clockbend (stop 2), one line each [E from their docs]:** Venice is *warm, narrow, water streets, boats as ground, a bell*; Clockbend is *cool, wide river, a bus ride, a stopped clock, drizzle*. Tumbleford is *dry, huge sky, one long street, a horse ride, a jammed windmill, the golden hour*. The palette is **sand, dust-orange, timber brown and sky-blue, with red only on mesas and flags** (Venice is terracotta and blue; Clockbend grey and green). The verbs differ: Venice hops boats, Clockbend rides a bus and searches a beach, Tumbleford **rides a pony and pounces on wind-blown weeds**. They share one thing, deliberately: a seated ride that follows a path.

## 4. The World Tour: how a cat arrives, and why it does not feel like the others

**The travel moment** is the tour's, not Tumbleford's: **the Postcard Voyage balloon** (`landmarks-pack.md` section 4; the arrival, album page and stamp are the tour's). Tumbleford adds only its **arrival**: the balloon comes in low over red mesas in warm, clear light (a break from Clockbend's grey), **a gust drops it on the Depot platform**, a few tumbleweeds roll away from the basket (the first play object, `spot.png`), Juniper hands over the postcard, and **Saffron is already on the Milk Bar porch** (the 3-second glimpse of `landmarks-pack.md` section 8.7 ends on her). Leaving: at the end of the arc the balloon lifts from the Depot at sundown, over the herd.

**The postcard fact and stamp** are derived from the story record, no extra field (`great-outdoors-adversarial-review.md:296`): section 12.

**What makes the stop its own, in three sentences [J]:** the first thing you see is **sky and distance**, not a street of walls; you ride **a living pony out along a trail** instead of a boat or a bus; and the place's heart is a **windmill that is jammed by a ball of weed**, freed by a pounce, that lets the whole town's water, and then the herd, come in.

## 5. Layout: about 90 x 78 m, one long street

Picture: `plan.png` (top down), `spot.png`, `phone.png`. All numbers are **(est.)** starting values for slice 1 unless a source is named. 90 x 78 is in the range of the others (Farm and Fair 88 x 94 bounds, `farm.js:63`; Dune 96 x 84; research "70 to 90 m across", `landmarks-pack.md:11`).

- **Main Street, 8 m x about 54 m, east to west across the middle.** Dust ground; **no kerb, no drop**. North side, west to east: the **General Store** (a porch, barrels, a hay bale, one job stop), the **Milk Bar** (the heart: a wide porch with two stools, a counter you can sit behind, milk glasses; **spot 2**) and the **Lost-and-Found** (a small office with the tin star on its hook; lost-pet notices; no cell). Each is a **false-front timber box** with a porch roof (the cat can walk under, never onto the roof: no roof walk, Rooftops owns that).
- **South-west, the Depot and Water Tower (spot 1, spawn).** A small station platform where the balloon lands, a **tall timber water tank on stilts** (we do not climb it; it is seen, its spout drips), a short **straight rail siding (30 m)** with a hand-pushed cart (the stretch ride, section 6.3).
- **South-centre, the Corral (spot 3).** A 20 x 12 m rail fence ring, a **stable** lean-to, a water trough, **three ponies** (Chaparral the oldest). The ride starts at the gate. The fence has a gap (the gate) so she is never walled in.
- **The Long Trail (the ride).** A closed loop of about 150 m leaving the corral to the east, across the **tumbleweed flats**, past a **cactus garden** (cacti as rounded green shapes, never a spined hazard; **a cat cannot get pricked: the game has no damage**), up to the **Windmill Lookout (spot 4)** at the north-east, and back along the north edge of the street. Red **trail flags** on posts mark it.
- **Edges.** West and east: hitching rails, rail fences, a **prickly-pear hedge** (a solid collider). North: the building fronts and a continuous timber hoarding. South: a **dry creek bed (an arroyo)**, 3 m wide, 0.6 m deep, **ramped and walkable** (no wading, no water, no holes), then a fence. The **horizon**: far **flat red-orange mesa cards in haze** (the Gorge's fog trick, `gorge.js:133`, `GORGE_FOG`) and a huge pale sky. **Nothing is climbable beyond the fences.** No cliff edges anywhere.
- **The four spots worth a walk:** the Depot and tower (arrival, view), the Milk Bar porch (hub, story), the Corral (ponies, the ride), the Windmill Lookout (the story's key moment, the best view). The General Store and the cacti are on the way.
- **Paths.** Main Street spine; a short boardwalk along the north fronts; the Long Trail loop; a path to the arroyo ramp; the rail siding. **No stairs steeper than the existing worlds'**; the Lookout is a **low earth rise** (under 15 degrees), not a tower.

## 6. What the cat does: the pony, the pounce, the handcar and the herd

### 6.1 The pony on the Long Trail (signature ride), on the cow ride's seat and the path sim

**What it is.** A friendly old pony, **Chaparral**, waits at the corral gate. The cat walks up and presses the action button (jump), like every ride in the game; she sits on a **saddle blanket** (the walk's sit pose, no new triangles). The pony **trots a 150 m loop at 1.6 to 4.5 m/s** (est.; the stick only nudges its pace: it never leaves the trail). **Jump or the stick gets off at any moment**, onto the nearest of the precomputed free spots beside the trail. A ride ends at the corral in under 60 s at the slowest speed. No reins, no whip, no spurs, never a gallop (`ride.png`).

**How it is built (checked).**
- `src/world/pathride.js` is a **pure path sim** for a mount riding a polyline: `SPECS` has `boat`, `cart` and `sled`; a spec has `vMin`, `vMax`, `laneHalf`, `loop`, `bumpers`, `accel`, `ease`, `latSpeed` and `stops` (`pathride.js:19-23`) **[E]**. The pony is **a new `SPECS.pony` row** (`vMin 1.6, vMax 4.5, laneHalf 0.8, loop: true, bumpers: false`), a one-line shared-file change, as Dune's `SPECS.board` and Clockbend's `SPECS.bus` ask. A pure test beside `pathride` covers it.
- **Boarding and hand-back** are `createRideLeap` (`src/game/rideleap.js:14`) and `createCameraHandback` (`:82`), as the sled and the Crystal cart use them **[E: `snowvillesledlive.js:15-16`, `crystalcartlive.js:1-12`]**. The live file swaps the walk's `session.fair` for a copy and hands over while she is not on the pony (the river boat's way, **[E]** `crystalcartlive.js:6-8`); a co-walk partner sees `session.fair.riding = { id: 'tumbleford-pony' }`.
- **The seat** follows the Farm's cow ride: "a cow's back is a perch record that this module moves with her" and sets her down "beside the cow on free ground, inside the bounds" (`farmanimals.js:1-18`) **[E]**.
- **Not reused:** the Fairground's boarding (`src/world/fairrides.js`, `fairsimconst.js`) is for **fixed machines with seat ids and a platform**; the pony needs neither. It is the pattern for the **handcar's rail seats** only.
- **What is new:** the **pony rig** (`buildHorse`, a look table and one builder, the farm animals' pattern `farmmodels.js:106,129,405,420`), about **600 to 700 triangles** [J], recoloured copies (3 at most; one on the lite rung), a four-pose gait (stand, two trot frames, rest), the trail's flags, and the hoof sounds (existing helpers only).

**Reward.** One friendly line the first time (`Giddy-up, Chaparral!` as a walk toast, once a walk). **No paws in slice 2**: the Viking boat pays 6 paws (`viking-boat-design.md`, `AWARDS.boatride`); whether a ride pays is **the owner's choice (D3)**, an `AWARDS` tally and not a new save key, but I have not re-verified.

### 6.2 The tumbleweed pounce (the second verb)

Tumbleweeds are **light, pooled, round shapes of crossed rings** (about 100 triangles each, instanced, 8 in view). A **wind** (a per-walk seed from the walk's own second, no clock) rolls them across the flats; they **never hit her, never stop her** (no collider). The action button near one is **"Pounce"**: the existing pounce paw swipe (**[E]** `'pounce'`, per the Dune doc, whose animator check is **not verified** here either: slice 2 checks) bats it on, it spins away and puffs a few seed-dots. **It cannot fail, has no tool, no timer, no count**; the same button is **"Hop off"** first when she rides (the arbiter order, section 6.4). The tumbleweed is the Market's **wet-cobble ripples' cousin**: pooled points in the Market's way, `marketweather.js:1-6`, no triangle, mesh or caster added beyond the instances.

### 6.3 The handcar (stretch, cut first)

The reused **cart kit**: the Crystal Cave's `crystalcartplan.js` and `crystalcartlive.js` (`SPECS.cart`, 1 to 3 m/s, bumpers, stops, one seat, "Hop on", "Hop off", **[E]**) as **a hand-pumped handcar on the 30 m siding**, Depot to a buffer stop and back, **no shared-file change at all** (the spec exists). It is **not needed for the stop**; it is a **stretch slice** only if the pony plays well (a second ride that is a retune would otherwise feel like Dune's attack 1).

### 6.4 The herd (cattle drive) and the rest

- **The herd** is **8 to 12 cattle** (the Farm's cow rig, `COW_LOOKS` plus a longhorn row, **[E]** `farmmodels.js:106,129`) that **walk down Main Street once, in the finale** (and as an ambient crossing once a walk at a fixed walk second, so the place is alive on a day with no story). They follow a spline, **ignore her, never push, have no colliders** (the Farm's cows have none: "a cat walks round her and under her and is never shoved", `farmanimals.js:1-18` **[E]**), and **keep 1.5 m from her path** (Dune's camel rule). Two ranch hands, if the owner keeps them, **walk beside the herd**; they carry nothing.
- **Rests (existing):** the Milk Bar's stools and counter, the porch bench, a hay bale, the stable rail, the Depot bench; the Greenhouse's rest pattern **[E]**.
- **Prairie dogs** (6, pop up from burrows, retreat when she nears, never hunted), **a jackrabbit** crossing, **a hawk** circling the Lookout. All scenery with head turns; **no prey, no chasing, no harm**.
- **Water and weather:** none. **Wind** is the one system: a per-walk wind seed rolls tumbleweeds and turns the windmill; reduced motion holds the windmill still and the tumbleweeds still.
- **One action-button arbiter**, in priority order as Snowville's (`snowvillelife.js:451-455`): "Hop off" (a rider always gets it), then boarding, Saffron, the pounce, the Milk Bar stool, the tin star's hook.

## 7. The arc: "The Jammed Windmill" (4 beats, one a day, told in a walk or a story record: section 12)

**Hook.** The town's water tower is dry and the herd arrives at sundown. Saffron says the windmill out at the Lookout has stopped. Not a thief, a lost bell or a lost key (Roofs, Venice and Clockbend already use those shapes, `great-outdoors-adversarial-review.md:267, 324`): **a ball of tumbleweed has jammed the wheel**, and the cat is the one small enough to reach it.

Cues follow the cue-language page: a story gets the most help (Twinkle always; Call rings always; camera beat on every step; Pillar after 20 s or on a meow; paw trail on request; a line from a character on a second ask; map pin while a step is open: `cue-language-design.md`, "How much help").

| # | Beat | The child's step | Cue (cue language) | What it teaches / feels |
|---|---|---|---|---|
| 1 | **The Quiet Street** | Arrive by balloon; the camera drifts down Main Street, past the dry trough to the stilled windmill on the far rise, ending on Saffron on the porch. She calls (Call rings). Walk to her | Camera beat on Saffron; Call rings from her; first Map pin on Saffron; no Pillar unless she waits 20 s | Curious: a town waiting; sky and silence |
| 2 | **Ride Out** | Walk to the corral; board **Chaparral** (the signature ride); ride the Long Trail to the Lookout; hop off at the windmill's foot | **Pillar** on the corral gate; camera beat on the pony; the Lookout's flag is the next Pillar | The ride; the first view of mesas and the stilled wheel |
| 3 | **The Jam** | The wheel is jammed with a ball of tumbleweed. **Pounce** it free (the existing pounce, no fail): it rolls off, the sails turn, the pump coughs, water runs down the pipe | Call rings from the windmill (a creak); Pillar on the ball after 20 s; **Celebration burst when the wheel turns** (white and many colours, never gold four-point stars) | Detective, then triumph; wind made visible |
| 4 | **The Herd Comes In** | Ride or walk home; the tower fills; at sundown the **herd walks down Main Street**; the cat sits on the Milk Bar porch beside Saffron as it passes; the **balloon waits at the Depot**; the postcard and stamp | **Pillar** on the porch, Map pin; the herd and the sunset are the celebration | Joy; the shared ending; what the postcard fact explains |

**Tone [J].** Gentle, no enemy, no danger. A herd is large, so it is **slow, in a line along the street's far side, and never turns toward her**; no stampede, no dust cloud that hides her. **Not repeated from existing arcs [E]:** Roofs' *Magpie's Stash* (a stolen bell), Venice's bell, Clockbend's key, the Wall's beacons, Snowville's lanterns. The nearest existing verb is the **follow** and **carry** shapes; the new parts are the *ride out* and the *pounce that frees a machine*.

## 8. Place jobs: three, in the existing step kinds

`STEP_KINDS` are `listen, reach, sneak, follow, lead, carry, search, repeat, hunt, wade` (`src/jobs/recipe.js:8`) **[E]**, so **no new job kind**. The review's repetition lens (`great-outdoors-adversarial-review.md:32-57`: "a different X by day is not variety") is applied: the real replay is **the wind**, which changes the tumbleweeds' routes by walk, and the **ride**, not a new prop.

| # | Job (kid words) | Steps (existing kinds) | Replay | Needs two |
|---|---|---|---|---|
| **W1** | **"Tumbleweed Round-up"** | `follow` three rolling tumbleweeds as the wind carries them to the catch pen by the corral (the follow mover **waits for her**, `src/jobs/movers.js:82`), pounce one into the pen, `reach` the gate | the wind seed changes each weed's route | no |
| **W2** | **"Calf on the Trail"** | `listen` for a calf's bleat, `lead` it from the cactus garden to the corral | a different spot by walk seed (a hash variant exists) | **calm** (the existing needs-two kind: both cats stand at the gap so the calf walks through, a calm moment, never a barrier: `needstwo.js`, behind `?needstwo=1`, 90 s give-up, solo walks never see one, **[E: the Wall's page, `great-wall-design.md:62`]**) |
| **W3** | **"Milk for the Bar"** | `carry` a milk can from the General Store to the Milk Bar counter | none, honestly: this is the review's "carry X" template (`:36`) | **push** (two cats push the handcar with the can, only if the handcar stretch is built) |

W3 is the weakest and is **cut first** if the owner wants two jobs. W2's `lead` shape is the **duckling-follow** the review lists as a repeat; its saving grace is that the calf is a cow-rig animal, **big and slow, not a chase**. The recipes live in `src/jobs/places/tumbleford.js`, loaded by the `PLACE_LOADERS` row (`src/jobs/places/registry.js`) and `JOB_PLACES` (`src/jobs/jobflag.js:17`).

## 9. The lead and the cast

- **Saffron** (own invention; the spice, a plain English word, found no hit in `src`, `docs`, `features`): a lanky **cream cat with a dark-brown mask, ears, socks and tail** (a pointed coat), blue eyes, a **red neckerchief** (`lead.png`). She keeps the Milk Bar, knows everyone's order, is a little dramatic and never cross. **She is not a sheriff, not a calico, not a clan name**; she wears no hat and no badge. The lint tests run per word set (`src/clanwords.js`, `src/offclanwords.js`, as the Wall's page says, `great-wall-design.md:89`).
- **Chaparral** (the pony; a desert-shrub word, free): old, brown, a white blaze, patient. The ride's friend.
- **Calves and cattle** (the Farm rig), **prairie dogs, a jackrabbit, a hawk**. **No armadillo, no coyote, no roadrunner, no snake, no vulture.**
- **Two ranch hands (optional, D2):** a woman and a man in plain work clothes, varied skin tones, no holster, no spurs. They never speak (Saffron speaks for the town).

## 10. Budget: triangles and meshes against the per-area rows in `test/budget.test.js`

**The rules.** The game is draw-call bound, not triangle bound (`VISUAL-PASS.md` section 0): "every new mesh is expensive; detail is paid for in merges and instances" **[E]**. A new area needs **its own row** in `test/fixtures/area-budgets.json`, and the **budget test builds it** (`test/budget.test.js:6-25` builds each area); slice 1 measures and records. Existing rows for reference **[E]**: Farm 280 / 210 / 62,000; Market 280 / 210 / 62,000; Docks 600 / 500 / 90,000; Fair 250 / 180 / 80,000; staged worlds merge to very few meshes: Snowville 6 / 3 / 47,400, Jungle 9 / 4 / 55,900.

**My estimate of the built triangles (est., thousands):**

| Part | Triangles |
|---|---|
| Ground (dust heightfield, trail, arroyo, flats; vertex-coloured, 0 extra meshes) | 3.0 |
| Seven timber buildings with porches (General Store, Milk Bar, Lost-and-Found, Depot, stable, two sheds) at about 0.7 each | 4.9 |
| Water tower (tank on stilts) | 1.2 |
| Windmill and Lookout rise | 1.0 |
| Corral rails and trail fence (instanced) | 1.2 |
| Cacti, 40 of about 120 (merged) | 4.8 |
| Hitching rails, barrels, troughs, hay bales, lamp posts, signs | 3.0 |
| Rail siding and the handcar (stretch) | 1.0 |
| Rocks, scrub, the prickly-pear hedge | 1.5 |
| Far flat mesa cards (8) and sky cards | 0.6 |
| Tumbleweeds, 12 instanced of about 100 | 1.2 |
| **Built total** | **about 23.4** |
| With the +12% the budget file's rows use | **about 26.2 (so a row of about 30,000)** |

The life (the pony and two more, 3 x 650; 10 cattle; Saffron 450; prairie dogs; hawk; ranch hands) is counted **outside** the build count, as the Lighthouse's is (`area-budgets.json`, lighthouse note), about **9,000 more triangles (est.)** in about 25 meshes within 48 m.

**The proposed row (est.).** `{ "name": "tumbleford", "meshes": 60, "casters": 16, "triangles": 30000 }`, *measured and re-set by slice 1*, never raised afterwards. Compare: Dune about 12,000 to 14,000 (target 20,000; Dune doc section 6), Wall about 17,000 to 19,000, Snowville 47,400. **What stays out on purpose:** no transparent layers beyond the haze cards (the iPad 7 is graphics-bound: `world-pack-ideas.md:139`); **one PointLight at most** (the Milk Bar's lamp at dusk); the dust and seeds are one pooled `Points`; the heat shimmer of the Dune doc is **not used** (a warm fog tint and `dayLook` only, `weather.js:138-149`, **[E]** per the Dune doc: 0 draws).

## 11. Start-up cost, the manifest row and the editions line

**Start-up cost: 0 kB.** Recorded start-up is **625.93 kB** with 0.5 kB of slack (`test/fixtures/startup-kb.json` **[E]**), ceiling 720 kB, never raised. A world is a lazy chunk: one `loaders` line in `src/world/areas.js` plus its `AREA_ENTRY_MODULES` line; the map and catalogue rows add a few hundred bytes **if** they sit in start-up code (**the Snowville precedent**; the Viking boat's one phrase grew start-up by 0.1 kB, `viking-boat-design.md`). **Goal: growth under 0.5 kB**; slice 1 measures with `npm run build && npm run headroom`.

**The lazy download (est.):** world and ground 6 kB gz, buildings and props 5, pony ride and rig 4, tumbleweeds and wind 2, herd and life 3, jobs 3, story 4, words 2: **about 29 kB gz**, far under `AREA_GZIP_CEILING_KB` 110 (`scripts/buildjson.mjs:54` **[E]**). **Start as one chunk (`budget: "area"`), stage only if a measurement says so**, as Clockbend and the Wall do.

**The manifest row** (`features/worlds.json`; rows sorted by `id`, keys in the file's order, a blank line between rows; `docs/new-world.md`). **Drafted here; not added by this PR** (the manifest test fails on a half-added world):

```json
    {
      "budget": "area",
      "flag": "tumbleford",
      "gate": "tele",
      "id": "tumbleford",
      "jobs": "src/jobs/places/tumbleford.js",
      "map": {
        "node": "tumbleford",
        "table": "GATE_PLACES"
      },
      "modules": [
        "src/world/tumbleford.js"
      ],
      "nameKey": "CATALOG.areas.tumbleford.name",
      "region": "other",
      "storyPlace": true,
      "storyRecord": "tumbleford",
      "walksKey": "tumbleford"
    },
```

`flag`/`gate`: a World Tour stop opens by the tour's own rule (the balloon on the map, `landmarks-pack.md` section 4), not a town gate; `gate: "tele"` and `GATE_PLACES` (Reef, Crystal, Moon, Jungle, Snowville, `src/worldmap.js:76-82` **[E]**) are the closest existing slot, and **the tour's real rule replaces them when Venice's PR defines it** (**not verified**: no Venice PR was read). `region: "other"` ("Other worlds", `src/regions.js:29`): no new region.

**The editions line** (`features/editions.json`; shaped like `place-snowville`, `editions.json:18` **[E]**; **not added by this PR**):

```json
{"id":"place-tumbleford","kind":"place","desc":"Tumbleford: a frontier-style town with a pony ride, tumbleweeds, a windmill story and a herd on Main Street (a World Tour stop)","area":"tumbleford","switches":["?tumbleford"],"default":"off; ?tumbleford=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not started"}
```

`test/editions.test.js` fails without it.

**Other hand tables** the manifest test lists (`docs/new-world.md`): `AREA_LOADERS`/`AREA_ENTRY_MODULES`, `CATALOG.areas.tumbleford`, `defaultState().walks.tumbleford`, `STORY_PLACE_IDS` and `PLACE_STORIES`, `REGIONS`, `LAYOUT` and the map list, `ICON`, `PLACE_WORDS` (both word sets), `JOB_PLACES`, `PLACE_LOADERS`, `public/places/tumbleford.jpg` and `thumb/tumbleford.webp` (`scripts/bake-places.mjs`). Slice 1 adds each **from the world generator** `scripts/newworld.mjs` once Hollow's PR merges (**it is not on `main` today**: `git ls-files | grep newworld` finds none); until then by the hand steps of `docs/new-world.md`. **A switch** needs `src/tumblefordflag.js` (the `snowvilleflag.js` shape) and one `areaShown` line in `src/edition.js`.

## 12. Save: only what the owner approved in principle, and what is not

**Approved in principle (the owner, 2026-12-09): new-world area ids, story records and their save keys.** For the real world (not a flagged slice):

| Key | Where | Why |
|---|---|---|
| `walks.tumbleford` | `defaultState().walks` (`src/progsanitize.js`) | without it the walk count "becomes `NaN` for good" (`new-world.md`) |
| the area id `tumbleford` | `CATALOG.areas` | the sanitiser keeps only catalogued ids |
| story record `tumbleford` | `STORY_PLACE_IDS` (`src/placestory/save.js`) | the arc's saved step; the album's **stamp is derived** from it (`great-outdoors-adversarial-review.md:296`) |

Each is a `SAVE_FORMAT` bump if it grows the save (`docs/save-format.md`; **today `SAVE_FORMAT` is 10**, `src/saveformat.js:10` **[E]**), the new `save-keys.json` entry being the previous one plus the new keys **byte for byte**, per `CLAUDE.md`'s approved-in-principle rule.

**Not covered; each is "save change: the owner's yes":**
1. **Place jobs writing the save**: listing `tumbleford` in `JOB_PLACES` may record a new job id (`src/jobs/jobsave.js:1`). **[Not verified]** whether that is only a new place id (covered) or a new field; slice 3 checks.
2. **Winter Lights third** `winter2026.tumbleford` for the "all areas" rule (`light-the-lights-design.md:123-127`).
3. **A keepsake or outfit** (the tin star on her collar, a neckerchief, a hat, a pony-blanket den item): new catalogue ids are a `SAVE_FORMAT` bump. **None is in slices 1 to 3.**
4. **Paws for the ride** (D3): an `AWARDS` feat tally.
5. **"Saffron remembers you"** (a per-cat fact).

**Slice 1 is save-free** (a flagged place, `countArea: false` as the Garden: `progrecords.js:40-41` per the Clockbend doc, and a `KNOWN_GAPS` entry for each table it rightly lacks, with a reason: `worldmanifest.test.js`). **The frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) stay byte-identical**: the place is reachable only by its flag and the ground is a new heightfield, not the flat-ground physics.

## 13. Slice plan for lane L8 d): layout, then life, then story (each one job, one pull request, behind `?tumbleford=1`)

Weights as the sibling pages use (1 about a day, 2 two days, 3 three to four, 4 a week). **Total 11, about 24 builder-days (est.) with review slack.** Built from the world generator `scripts/newworld.mjs` once it lands.

| Slice | One job: what | Weight | Done when | Pictures |
|---|---|---|---|---|
| **1. Layout** | The generator's skeleton (or the hand steps); the dust ground with trail and arroyo, bounds and edges, the seven buildings, the Depot and water tower, the corral and stable (empty), the cacti, the Lookout and windmill (still), the far mesa cards and sky, the flag, loader, entry module, `KNOWN_GAPS`, editions line and the **budget row** (measured); the **never-stuck flood** (`test/helpers/flood.js`) and the edge-containment test. **No save.** | 4 | the owner can walk the whole place; flood green; budget measured; start-up growth under 0.5 kB | the place from above, Main Street, the Lookout, the phone view at 390 x 844 (real renderer this time) |
| **2. Life** | `SPECS.pony` and its pure test; the **pony rig**; the **ride** (boarding, trail, hop-off, camera, co-walk `riding` id, reduced motion); the **tumbleweeds, wind and pounce**; the **herd's ambient crossing**; prairie dogs, jackrabbit, hawk; the Milk Bar stools and rests; the seated-ride **sweep test** (never off the trail, never stuck, always set down free: the sled's sweep, `snowvilleskis.test.js:226` method **[E]** per the Dune doc); sounds with existing helpers; the optional handcar | 4 | the ride runs and ends, the pounce works, on keyboard, pad and phone; a film; the **"does it feel new?" check** against the Farm | the ride, the pounce, the herd, a phone shot |
| **3. Story** | **Saffron**, the four-beat arc, the three jobs (recipes, `JOB_PLACES`, `PLACE_LOADERS`), the cue marks, both word sets, the postcard fact (sourced) and the album stamp, the finale's herd, one iPhone run. **Stop at the owner's yes** for the saved parts (section 12) | 3 | a child finishes the story in one walk; save keys only as approved | the lead, the jammed wheel, the herd at sundown |

Stretch (not scheduled): the handcar if not in slice 2, the two ranch hands, a keepsake (a save change). **Each slice may merge only on green required checks** (CLAUDE.md); slice 3's save keys wait for the owner's go-ahead per CLAUDE.md "Ask the owner first".

## 14. Tests (a plan; none written here)

New area, so new files are right: `test/tumbleford.test.js`, `test/tumblefordride.test.js`. Pure Node, no browser.

1. **The never-stuck flood** (`test/helpers/flood.js`): from the spawn, flood Main Street, the corral (through its gate), the trail, the arroyo ramps and the Lookout; **every free point reachable**, every goal spot free, **the edge line closed**.
2. **Seeded random-walk bot** (200 seeds, 300 simulated seconds): always on free ground inside bounds.
3. **Pony sweep**: every stick and every moment of the lap, she is set down on a free spot; the ride cannot leave the polyline; the slowest speed finishes in under 60 s.
4. **Wind and pounce**: tumbleweed paths finite and in bounds for any seed; a pounce twice gives one bat; no collider ever moves; reduced motion holds still.
5. **Herd**: never within 1.5 m of the paths; never on a hop-off spot; no collider; a copy of one geometry.
6. **Respect tests** (the review's suggestion, `great-outdoors-adversarial-review.md` section 15): **no mesh or text names a gun, holster, badge lettering, brand or real town** (a name list the test scans), **no tipi, headdress or totem**, no jump-onto collider on the mesas or the tower.
7. **Gates** (`CLAUDE.md`): manifest `KNOWN_GAPS` with reasons, editions line, budget row, both word sets, `htmlsink` scan, typecheck, filesize, fnlength.
8. **Pictures** at 960 x 540 and 390 x 844 before slice 2 merges. **Not covered by any test:** whether the golden hour reads as welcoming, whether the herd feels gentle, how the ground *looks*.

## 15. Attacks and answers

1. **"It is a Farm with a hat."** [E] Honest: the cow rig, a fence and an animal ride are shared. The answer is what a child sees and does: a **built street and mesa skyline** in the first second, a **trail ride that goes somewhere** (the Farm's cow ride is a stationary perch ride), a herd that **comes to her**, and a windmill story. If the owner thinks the overlap is too much, the **cheapest honest cut** is slice 1 plus the pounce (no pony) [J].
2. **"The ride is a sixth path ride."** [E] Boat, cart, sled, skis, snowmobile and board/bus exist or are designed. The pony is the first with **a living animal's gait** and the first that can lap **a whole town**. If the owner thinks the game is "ride-full", ship the place without it (a walk, a pounce, a herd, a story).
3. **"The cattle drive is the genre's violence in disguise."** [J] A drive can be a stampede; ours is a **slow line walking past a seated cat**, no whip, no spurs, no branding, no sale. If the owner is unsure, cut the herd to **calves and one mother cow** (3 animals).
4. **"Western means guns, and the Native American question."** [J] We draw none of either (section 2). The honest cost: some children (and adults) expect them; the place is *cosy frontier*, a genre of its own. If that is not "cowboys and all" to the owner, that is **D1**, not something to fix with a prop.
5. **"A calico cat in a western town: is that Sheriff Callie?"** [J, from recollection] That is why the lead is a **cream pointed cat who keeps a milk bar**, with no sheriff, no sidekick bird and no armadillo. **Check the show's details**; if the lead still seems close, change her coat and trade first.
6. **"A fourth warm, dry, open world."** [E: Dune, Canyon, Savanna designs] Yes: the single largest risk to **distinctness** (section 3). Rule: **no two of the four share a verb or a story shape**; Tumbleford is the town one. Build at most two of the four in the first season.
7. **"Fun on the fifth visit?"** [J] Honest: low replay, as with every story-in-a-walk. Save-free mitigations: the wind seed varies the tumbleweeds and the herd's crossing time; the pony ride is a toy that stays. This is the weak half, as in the Dune and Clockbend docs.
8. **"The tour's travel moment is a balloon every time."** [E] It is the tour's frame (`landmarks-pack.md` section 4); each stop varies only the **arrival** (grey drizzle, golden gust). Tumbleford's gust and drifting weeds are the third variation.
9. **"A tall water tower is a thing to climb."** [J] It is **seen, never climbed**: no ladder, no perch, no jump-onto collider (test 6). Rooftops owns height.
10. **"A new world needs about a dozen hand tables."** [E] `docs/new-world.md` lists a dozen; the generator is expected to remove most, **not verified** until Hollow's PR lands.
11. **"Privacy and security."** No player text, no network, no HTML interpolation of anything typed, no storage beyond the walk count and story step. Nothing touches Supabase.
12. **"Did you verify?"** **Read:** `pathride.js` header and `SPECS`; `crystalcartlive.js` and `crystalcartplan.js` headers; `farmanimals.js` header; `fairsimconst.js`; `farm.js:63` and `fair.js:71` bounds; `startup-kb.json`; `area-budgets.json` rows; `regions.js`, `worldmap.js` and `worlds.json` row shapes; `saveformat.js` (10); `snowville` editions line; the cue-language page; the London, Dune and Savanna designs. **Not verified:** the pounce's animator pose, a brimmed hat in the people kit, whether `JOB_PLACES` writes a new save field, the generator (`newworld.mjs`) which is not on `main`, the existence and details of the published series named in section 2, and every fact about the real frontier (all flagged "check").

## 16. Decisions for the owner

- **D1.** Build as a World Tour stop (recommended), build as a standalone place, or not at all. **Default: build with changes, after Venice's first slice.**
- **D2.** The cast: animals only, or two ranch hands in work clothes (recommended: optional, slice 3 stretch).
- **D3.** Does the pony ride pay paws (Viking-boat precedent, 6 paws, two a walk)? Default: no in slice 2.
- **D4.** How many of the four dry-and-warm designs (Dune Oasis, Rock Canyon, Sunset Savanna, Tumbleford) to build in the first season (recommended: at most two), and that no two share a "bring water back" story.
- **D5.** The Native American question: **default is none drawn**; any inclusion is its own design with consultation.
- **D6.** The saved parts (section 12): the three approved keys go ahead after slice 2; keepsakes, paws and Winter Lights wait for his yes.
- **D7.** The name *Tumbleford*, *Saffron* and *Chaparral*, and the region (`other`).
