# The people's clothes: aprons, oilskins and work wear that tell who they are (design)

Status: design only. No code, no save change. For the owner's read before any build. Date: 2026-12-10.

> ## OWNER READ REQUIRED BEFORE ANY BUILD
>
> 1. **Look at the six pictures** (section 9). They are mock-ups on the real figure with throwaway garment shapes, standing still. Say which
>    pieces read as a job and which do not.
> 2. **Two of the people you might expect do not exist.** The Fairground has no ride keeper and the Old House has no cook (no people at all).
>    This design adds nobody, so neither gets an outfit.
> 3. **The Market square is nearly full.** Its triangle pin has room for **three aprons and nothing else** (section 4). The first slice stays
>    inside it. Dressing more of the Market later needs either a saving elsewhere on the square or your raise of that pin.
> 4. **The Docks fishmonger's sex.** The words call the fishmonger "he"; today the figure's sex is whatever the spot's hash gives. The first
>    slice sets it to a man to match the words. Say if not.
> 5. **Merge order.** The open Fairground visitors pass (PR #547) adds fields to the same files (`look.js`, `parts.js`, `types/people.d.ts`).
>    Build this after it lands, or expect to resolve those by hand.

## 1. The problem

A person is dressed from a short list: every top is a `tshirt`, `jumper`, `coat` or `dress` (`src/people/look.js:73`, `:79`, `:86`) in a
colour from `TOPS` or `KID_TOPS` (`:43-44`), bottoms are shorts, trousers or a skirt (`:74`, `:80`, `:87-89`), and the only extras are a
bobble hat, a cap, a sun hat and glasses (`:75`, `:82`, `:90-91`). A place can override any of that through `def` (`:97-102`), and
several do: the Market's eight stallholders (`TRADE_DRESS`, `src/marketkeeper.js:79`), the lighthouse keeper (`KEEPER_DRESS`,
`src/jobs/places/lighthouseacts.js:235`), the Snowville baker (`BAKER_DRESS`, `src/jobs/places/snowville.js:27`, whose comment already
says "apron-white jumper"). But an override can only pick colours of the same four tops, so the cheese seller is a person in a mustard
jumper, the baker a person in a cream one, and the Docks fishmonger (`src/jobs/places/docks.js:58`, no `dress` at all) is any passer-by.
The cheese seller who stars in the Market's job walk (`src/jobs/places/marketacts.js:99`) is worse off: not even the stall's colours.

## 2. What is already done or planned, and what is new here

| Work | State | What it does | What it leaves to this design |
|---|---|---|---|
| `people-market-keepers` (#509) | merged | colour, hat, hair, height and girth per stallholder, jumpers and trousers only | names apron, striped top, headscarf and waistcoat as out of scope |
| `people-seaside-folk` (#485) | merged | beach clothes within the kit, poses, idle phases | new garment kinds are out of scope (rash vest, towel, swim cap) |
| `people-fair-visitors` (#547) | open | things carried in the hand, face paint, hats and jumpers for visitors | no garments; adds a `carry` look field, the same pattern as `wear` here |
| `people-street-villagers` | no such brief, branch or PR found | | nothing to reconcile |
| `people-hair-design` | brief only | hair shapes, **including headscarf and turban** | headscarf is left to it |
| `people-walk-design` (#952), hands design (branch) | open | gaits; hands | no overlap |

**New here:** a shared set of **garment pieces worn over today's clothes**, one data field to name them, and one table of who wears what.
No new people, nobody moves, no pose changes. Beachwear is not in this set.

## 3. The pieces

Each piece is a few small solids built in the figure's rest frame, bound to existing joints and **merged into the person's one mesh**. So
every piece costs **0 draws, 0 materials and 0 real `Math.random` draws**: `PERSON_REAL_DRAWS` stays 36 (`src/people/figure.js:19`; pinned
by `test/people.contract.test.js:43`). They follow the segment tables (`SEGMENTS`, `src/people/parts.js:37`: near torso 10, limb 8;
far torso 6, limb 4).

Triangles per person. "Measured (prototype)" means counted from the throwaway shapes in the mock-ups; the builder's real ones may differ a
little, so treat them as (est.).

| Piece | What it is | Joint(s) | Near | Far | Reads at a glance? |
|---|---|---|---|---|---|
| **Apron** | a curved sheet: bib, skirt to the knee (draped like a skirt), waist tie, two neck straps | chest, pelvis, thighs | 64 | 32 | **Yes**, even at 12 m. The best of the set |
| **Sou'wester** | a hat: crown shell and a brim long at the back | head | 126 | 42 | Yes with the yellow coat; from the front alone it is close to a sun hat |
| **Wellies** | a tube over the lower shin (the shoe takes the same colour) | shins | 64 | 32 | Yes |
| **Waistcoat** | a shell over the chest, open down the front, over a light shirt | chest | 80 | 36 | Yes, if the shirt under it contrasts |
| **Rolled sleeves** | bare forearms (a colour change, free) and a cuff at the elbow | upper arms | 64 | 32 | Modest: a "working" accent, not a job |
| **Neckerchief** | a ring at the neck and a point on the chest | chest | 21 | 13 | Weakest: small, and gone by 12 m |
| Boater (a new hat) | not mocked up | head | about 90 (est.) | about 36 (est.) | The stallholders already have hats since #509; not recommended |
| Striped top | not mocked up | chest, arms | about 0 extra (est.) | 0 (est.) | Stripes need more chest rings and blur in vertex colour; not recommended |
| Oilskin | **not a new piece**: today's `coat` in yellow | | +100 over a jumper (measured) | +24 (measured) | Yes |

For scale, today's figures (measured on `main`): a jumper and trousers 2,172 near and 410 far; glasses +156 near; a sun hat +90 and +36.
The heaviest combination of today's options is 2,762 near and 510 far, against the parts test's ceilings of 2,800 and 600
(`test/people.parts.test.js:387`, `:402`). **Pieces therefore do not fit on every combination** (2,762 + an apron is 2,826). That is
fine because pieces are only ever dressed by hand: the rule is that **every named outfit** must fit 2,800 and 600. No ceiling is raised.

**Recommended set (five):** apron, sou'wester, wellies, waistcoat, rolled sleeves. The neckerchief is a cheap extra for people who
already have room (the pier fisherman, the teller); drop it without loss. Colours carry as much as shape: a white apron for the baker,
green for cheese, navy for the butcher.

## 4. The budget that bites: the Market square

`test/marketlive.test.js:414` holds the square's ten people and their brooms, all at near detail, to **23,640** triangles. Measured today:
**23,382**. Room: **258**.

| Added to the Market | Triangles (near) | Fits? |
|---|---|---|
| Aprons on the baker, cheese seller, butcher | 192 | **yes** (23,574, 66 spare) |
| A fourth apron | 256 | only just (2 spare); not worth it |
| Those three plus rolled sleeves on two | 320 | no |
| A waistcoat as well | 272 | no |

The job walk's cheese seller is not on the square's count (the stall's own keeper sits out on that walk). The Fairground visitors have an
exact pin (`MEASURED_PEOPLE`, `test/fairgames.test.js`) under a cap of 8,000; this design puts nothing on them.

## 5. How a place names an outfit (no save change)

- `PersonDef` and `PersonLook` gain one optional list: `wear?: Garment[]` (`{ kind, color }`; `rolled` ignores the colour).
- `personFor` copies it: `wear: def.wear ?? []`. **It never comes from the spot's hash**, so no passer-by is ever dealt an apron (the
  juggler's costume works the same way, `look.js`).
- The shapes live in a new `src/people/wear.js` (as `jester.js` does). `personParts` makes one call to it, which keeps that function under
  the 300-line limit. The sou'wester is a new `hat.kind`, so hair is flattened under it as under any hat.
- Each place keeps its own data where it already is (`TRADE_DRESS`, `BAKER_DRESS`, `KEEPER_DRESS`, an actor's `dress:`). No central
  registry and no outfit names: places must not import `src/people/` statically (`src/marketkeeper.js`'s header), and plain data
  already travels through `def`.
- **Save:** nothing. A look is built from code each time a place loads; no `PersonDef` is stored or sent. A co-walker sees the same
  clothes because both builds have the same data.
- A person with no `wear` is built **vertex for vertex as today**.

## 6. Who wears what

| Place | Person | Outfit (new in bold) | Slice |
|---|---|---|---|
| Market | baker (stall) | cream jumper, white cap, **white apron** | 1 |
| Market | cheese seller (stall) | mustard jumper, straw sun hat, **green apron** | 1 |
| Market | butcher (stall) | white shirt colour, **navy apron** (today: red jumper, no hat) | 1 |
| Market | cheese seller (job walk) | the stall's clothes and **apron**, so the person in the job is the person at the stall (colours and pieces only; their sex and body stay as the spot gives) | 1 |
| Docks | fishmonger (job) | **yellow coat, sou'wester, green wellies** | 1 |
| Snowville | baker (job) | as today plus **an apron** | 2 |
| Seaside | pier fisherman (job) | blue jumper, **sou'wester, dark wellies**, **neckerchief** (today: a cap) | 2 |
| Seaside | ice cream and lemonade sellers | as today plus **an apron** (check the beach's own triangle ceiling first) | 2 |
| Fairground | fortune teller (job) | **waistcoat**, **neckerchief** | 2 |
| Market | toy seller | **waistcoat** over a cream shirt colour | later: no room on the square |
| Market | fishmonger, milk seller, florist, bric-a-brac seller | as #509 | later: no room |
| Lighthouse | keeper (job) | **wellies** | later |
| Fairground | juggler; strolling visitors | unchanged (own costume; #547) | none |
| Fairground | ride keeper | **does not exist** | none |
| Old House | cook | **does not exist** (the Old House has no people) | none |
| Neighbourhood, Park, Docks, Seaside | street villagers, beach folk | unchanged: passers-by should stay passers-by, so the workers stand out | none |

## 7. First slice (one builder)

**Apron and the fisher's set, Market and Docks only.**

1. `src/people/wear.js` with `apron`, `souwester`, `wellies`; `wear` on `PersonDef`/`PersonLook`; the one call in `parts.js`.
2. Market: `wear` on `baker`, `cheese`, `butcher` in `TRADE_DRESS` (and the butcher's shirt colour). The job walk's cheese seller gets
   `dress` with the same clothes.
3. Docks: a `dress` on both `monger` actor definitions in `src/jobs/places/docks.js`.
4. Pictures from the real game, near and far, back to the owner.

Every wearer in this slice stands still (a stallholder is posed once; the two job actors only turn, trot or wave), which keeps the risk of
legs poking through an apron out of the first step. Before an apron goes on anyone who kneels or strolls, it needs pose rows (section 8).
Start-up growth: 0 kB expected (est.; the people kit loads with the places, not at start).

## 8. Test plan

New rows only, in existing files. No new test file, no pin or ceiling raised.

| File | Rows |
|---|---|
| `test/people.contract.test.js` | each piece's near and far triangles at or under the table's; every outfit in section 6 at or under 2,800 and 600; a def without `wear` has the same vertices as today; 200 spawn spots are never dealt a piece; a dressed person is still one mesh and takes the same 36 real draws; the pieces are in both near and far geometry; every vertex bound with weights adding to 1; dispose unchanged |
| `test/people.contract.test.js` (slice 2) | the apron's skirt stays in front of both thighs through a stride and a kneel |
| `test/market.contract.test.js` | the three named stallholders wear an apron; the job's cheese seller wears the same clothes as the stall |
| `test/docks.contract.test.js` | the fishmonger wears the coat, sou'wester and wellies in both job steps |
| Existing, unchanged | `test/marketlive.test.js` (23,640 and eight different top and hat pairs), `test/people.parts.test.js`, the flat-trace fixtures |

The builder also checks whether `features/editions.json` wants a line (#509 added none for a look pass).

## 9. The pictures

Throwaway, gitignored or never committed, in `tools/verify/people-clothes/` (the page is `verify-clothes.html`; render with
`scripts/record-page.mjs --shots apron,fisher,waistcoat,sleeves,cateye,far` against a dev server). Each person appears twice: **today**,
then **new**. The "today" Docks fishmonger is a stand-in passer-by, not that spot's exact hash.

| Picture | What to judge |
|---|---|
| `out/apron.png` | do the three read as stall and bakery workers at once? |
| `out/fisher.png` | yellow coat, sou'wester and wellies: a fisher, or just a rainy day? |
| `out/waistcoat.png` | does the waistcoat say showman or stall keeper? is the neckerchief worth anything? |
| `out/sleeves.png` | rolled sleeves close up: worth a piece? |
| `out/cateye.png` | from the cat's eye height, do the hats and aprons still read? |
| `out/far.png` | beyond 12 m, which pieces survive? |

Not checked: the pieces in motion (stride, kneel, wave), from behind, and in dusk light. The apron is a single front-facing sheet, so from
behind only its tie shows.

## 10. Verdict

**Build, with changes** to the brief's list: apron first, then the fisher's set (the oilskin is today's coat, so only the hat and boots
are new), then the waistcoat. Treat sleeves as optional and the neckerchief as decoration. Do not add a stall keeper's hat (they have hats
now), and do not look for a ride keeper or a cook: there are none. The first slice fits every existing ceiling and changes no save.
