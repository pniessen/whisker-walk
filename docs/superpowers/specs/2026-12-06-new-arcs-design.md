# New arcs for players new to clan cats (design)

Status: design proposal, 2026-12-06. Docs only: no game code was changed. Nothing here is built, and nothing here has
been seen in a child's hands. It is written to be built in thin slices and cut early if the first slice does not hold.

Read alongside:
- `docs/game-strategy-review-2026-12.md` on branch `game-strategy-review-2026-12` (the strategy review of the same day).
  This document builds on its diagnosis, its guidance toolkit (ten channels, its section 2.4) and its firing rules
  (2.5), and does not repeat them. A number in brackets below, such as "(9)", is a channel from that table.
- `docs/guidance.md` on branch `guidance-audit-2026-12`: want before path, path before help, help before words.
- `docs/fun-review-2026-12.md` on branch `fun-review-2026-12`.
- `docs/story-host.md`, and the specs for cat stats, job sets and errands, skill trials and the Long Dry
  (`docs/superpowers/specs/2026-12-03-*.md`), with the Long Dry's plan
  (`docs/superpowers/plans/2026-12-05-long-dry.md`).

**What this is based on.** The design record above and the code on `origin/main` at `29dc725a`. I did not play the game
and no child was watched. Where I say what a player "sees", it comes from the code. Where I say how a child will react,
it is a prediction, and section 6 says how to check it.

**Owner decisions this design keeps to.** Stories lead and skills serve them. Skills are keys, earned by practice and
then a trial in play. Cat stats work as in a driving game: every cat can do everything, and a weak stat only means more
practice. No cue-card toasts: the world guides, and a short preview card at the start of a walk is fine. One story of
its own per place, plus the shared errands. A partial content freeze runs to about 20 December (no new places, no beauty
passes), so every arc here reuses the places that exist.

Effort sizes are the review's: **S** up to two days of one builder, **M** up to a week, **L** more than a week.

---

## One-page summary

**The problem.** The game's one big arc, the Long Dry, has the shape of the clan books: rival groups, territories,
ranks, a ceremony. The public build swaps the words ("Forest Crew", "scout", "ranger") and keeps the shape. A child who
has not read the books has no reason to care which crew trusts her. The Long Dry stays, for readers. A newcomer needs an
arc whose promise needs no background at all.

**The needs model (section 1).** Self-Determination Theory (competence, autonomy, relatedness) as the trunk, with three
needs it under-names and a pet game lives on: curiosity, care for something smaller, and a safe home to come back to.
The shape that ties them together is **out and back**: leave home because something pulls, get tested, help someone,
bring something back, find home a little richer.

**Three arcs (section 2), in one line each.**
1. **Mochi Grows Up.** *"I found a kitten. She copies everything I do, and I'm teaching her to be a cat."* The spine is
   the kitten herself: what she dares, where she can follow, how big she is.
2. **The Sea-Cat's Map.** *"An old ship's cat left pieces of a map. Each one shows a wonder, and I have to learn a new
   move to reach it."* The spine is a picture map that fills in, and five movement skills as keys.
3. **The Cat House.** *"Everyone I help comes to visit or moves in, and my den is turning into the cosiest cat house in
   town."* The spine is the den, which fills with friends and their gifts.

**Recommendation (section 3).** Build **Mochi Grows Up** as the newcomers' spine, and take one rule from each of the
other two: everything she earns comes home to her corner of the den, and every lesson ends by showing a place worth
wanting. The deciding reason is the owner's own point about the ambiguity of play. Of the three, it is the only arc
whose spine walks beside the cat in every place and on every walk. The kitten is the want, the guide, the recap and the
reward in one body, so the arc does not have to be found, remembered or read. She already exists: Mochi is in the game
today, found on the first walks and waiting at every gate (`src/kitten.js`). The honest risks are the escort problem (a
follower who is a nuisance), the cost of a follower that works on real ground, and that it is one more unwatched design.

**The first slice (section 5.4), about a week.** *She comes along, and she can't get up.* Behind a switch, in the
Neighbourhood and the Park only: Mochi comes when greeted, follows on the cat's own track, never blocks and never gets
lost, stops under the first thing the cat hops onto, and learns to hop up by watching the child do it three times. One
bead on her collar. No set piece, no den, no map. It is worth having even if nothing follows it, and it has written kill
criteria (section 6.3).

**What the owner must decide (section 7).** The main ones: whether to build slice 1 during the freeze; one new story
record in the save (`mochi`, the existing shape); whether Mochi may run in walks together (she is drawn on each device
only, and nothing is sent); and which spine the public home screen shows (Mochi's collar, with clan rank kept for the
family's word set).

---

## 1. The needs model

### 1.1 The framework, and why this one

**Self-Determination Theory** (Deci and Ryan; for games, Ryan, Rigby and Przybylski 2006) says people keep doing what
feeds three needs: **competence** (I am getting better), **autonomy** (it is my choice) and **relatedness** (I matter to
someone). It is the best-tested account of why a game holds a player, and the skill-trials spec already cites it. I use
it as the trunk and add three things it folds away, because for a child with a cat game they are not small:

- **Curiosity** (Loewenstein's information gap): wanting to close a gap you can see. It is what "discovery" feeds.
- **Care** (in SDT's later work "beneficence", Martela and Ryan 2016): being needed by something smaller than you, and
  seeing it do better because of you. This is relatedness given, where belonging is relatedness received.
- **A safe home** (attachment theory's secure base): children go further from a base they trust and can return to.

I also split two of the trunk needs, because the brief names both halves and the game feeds them differently: competence
into **mastery** (the child got better) and **achievement** (it shows, and it lasts), and autonomy into **choice** and
**identity**. **Play** for its own sake (pouncing, knocking things over, boxes) is the ground all of it stands on.
Whisker Walk already has plenty of it, and an arc must not bury it under tasks.

### 1.2 The shape: out and back

The needs are not a checklist. They chain into one loop, the shape of most stories children love:

> **Home** (safe) → something **pulls** her out (curiosity) → she is **tested** (mastery) → she **helps** someone (care,
> purpose) → she **brings something back** (achievement) → **home is richer** (belonging, identity) → out again.

A walk that goes once round this loop has a beginning and an end. Today a walk ends when attention runs out (the review,
section 1). The clan saga goes round the loop only for a reader of the books, because its "home" is a clan she already
loves.

### 1.3 Each need: in play, fed today, starved today

| Need | What it looks like in play, for a young player | What feeds it in Whisker Walk today | What starves it |
|---|---|---|---|
| **A safe home** | "This place is mine. Nothing goes wrong here, and it remembers what I did." | The den: 12 pieces, tamed cats with their own spots, keepsakes carried home. Nothing anywhere can be lost. | The den is a tile in a menu and is finished in a day. A walk neither starts nor ends there. Almost nothing that happens outside comes home. |
| **Curiosity and wonder** | "What is that? What is over there? What happens if I...?" | 22 places that are truly different, the far places, golden mice, found outfits, the locked gaps on the Rooftops. | The drip pays for standing near things (about 20 "discoveries" in 150 seconds), so discovery is wallpaper. Almost nothing is seen before it can be reached. Places open by counting walks, not by wanting them. |
| **Mastery** | "I couldn't, and now I can. Me, not only my cat." | The Long Leap trial, the Fairground show, the punt, the stalk errand, reading a fight. | Leaps cannot be missed, 13 of 14 skills arrive silently, the tests are solo and unwatched. The cat gets better and the child does not. |
| **Achievement** | "Look what I did. It is still there." | Story keepsakes to wear, journal pages, the water coming back in the Long Dry. | About eighteen meters (the review, 3.1). Most rewards are numbers. A finished job leaves nothing in the world. |
| **Choice** | "I decide where, what and in what order." | 22 doors, errands chosen by walking up to them, nothing forced. | Choice without a reason is not autonomy: nothing says why to pick one place over another, and story starts are hidden. |
| **Identity** | "This is my cat, and she is like nobody else's." | The cat builder, about 80 things to wear, a stat profile from the choices made in the builder. | Nobody sees it. Stats grow much the same for everyone. The world does not reflect what kind of player she is. |
| **Belonging** | "They know me here. They are glad I came." | Strays remember greetings; the friends made in the town stories (the porch mouse, Marmalade, Old Thimble); the colony; the clan camps. | A friend made in a story does nothing afterwards. A newcomer has no clan to belong to. Together, the two players get first-come pick-ups and no story. |
| **Care and purpose** | "Someone small needs me, and is better off because of me." | Feeding strays, Pebble's rescue, Lend a paw, the jobs' creatures (the duckling, the baby bat). | Everything cared for is helped once and never seen again. Nothing grows because of her. Feeding is a bar. |
| **Play** | Pouncing, zoomies, boxes, mischief. | Strong everywhere. | Nothing, yet. The risk is drowning it. |

**What this says about a new arc.** The weakest needs for a newcomer are care (nothing grows because of her), home (the
walk does not come back to it), mastery (the child is not tested) and achievement that can be seen. Curiosity is fed by
breadth and starved of depth. An arc for newcomers should therefore have something that **grows because of the child**,
should be **seen in the world and at home** and not on a meter, and should **test the child safely**.

---

## 2. Three arcs

None of the three has rival groups, territories, ranks or a ceremony. Each uses only places that exist.

### 2.1 Mochi Grows Up

- **The promise a child could say.** "I found a kitten called Mochi. She copies everything I do, and I'm teaching her to
  be a cat."
- **The fantasy.** Being the big one. Every child has been the small one who cannot reach; here she is the one who can,
  with someone small watching her every move.
- **Needs.** Care and purpose first. Mastery, because the kitten does what the child did, so doing it well matters.
  Identity, because the cat Mochi becomes is shaped by how she was raised. Belonging, home and curiosity through where
  the lessons end.
- **The spine: what grows, and how you see it grow.** Mochi. She gets bigger in steps. She follows over more kinds of
  ground (first only flat ground, then up onto things, through shallows, past the dog). Her collar gains a bead for each
  of six lessons. Her corner of the den fills with what she carried home. At the end she is a cat the child can walk,
  with a stat profile the child's own play wrote.
- **Existing places and systems.** Mochi herself and her saved stage (`src/kitten.js`). The six shared errands (each
  place has the ones that fit it) are the lessons' practice, and the six cat stats are the six lessons (errands and
  stats already line up one to one: `ERRAND_STATS` in `src/catstats/tags.js`). The four places with no story (Farm,
  Park, Seaside, Greenhouse) host four of the six set pieces. The den, the story host, lead-and-wait
  (`src/leadwait.js`), the trials' soft tumble and hazards.
- **Why a newcomer cares in the first five minutes.** A thin mew from somewhere off the road, small paw prints, a scared
  kitten who stops mewing when the cat sits by her and then follows her home. No background is needed, and it is built
  today.
- **What it asks at session 1, 10 and 50.** *Session 1:* notice a mew, comfort a kitten, take her home. *Session 10:*
  three or four lessons taught; two set pieces done, each of which needed the child to lead well, not only to arrive;
  she picks places because of the kitten ("Mochi wants the Seaside"). *Session 50:* Mochi is grown and playable, with
  her own stats to raise; harder lessons that need the child's own keys (deep water, long gaps); a second, different
  kitten; a small daily wish. By then the arc proper is over, and what holds is the loop it leaves behind. That is its
  thin end, and I say so.

### 2.2 The Sea-Cat's Map

- **The promise.** "An old ship's cat left pieces of a map all over the world. Each piece shows a wonder, and I have to
  learn a new move to get there."
- **The fantasy.** The explorer with a treasure map. The cat who went everywhere.
- **Needs.** Curiosity and wonder first, then mastery and choice. Achievement through the map. Weak on care and
  belonging: it is a solitary arc.
- **The spine.** A picture map on the den wall, torn into eight pieces (the six far places, Gull Rock and the lantern
  roof), and the five movement skills as keys, shown as badges on the cat. The map fills in; the cat gains keys. Both
  are pictures.
- **How it plays.** A piece is a rolled scrap with the warm sparkle, found at the end of a town story or a job. It
  unrolls into a drawing of a view, with no words. Standing where the artist stood and facing the same way shows the way
  on. That is the Old House story's mechanic (`src/placestory/house/`), reused. The way leads to a wonder behind a lock
  that names its key: the rock cleft at the Seaside pier foot (the Reef) behind deep water and Sea Legs; a climb down
  the quay (the Crystal Cave) behind Sure Claws; Gull Rock and the lantern roof behind Long Leap (built). The key is
  earned as the owner decided: practice, then a trial in play.
- **Existing places and systems.** The far places and their gates (`src/gateways.js`, `src/teleport.js`), the skill
  trials (`src/trials/`), the Old House's drawings, the world map.
- **Why a newcomer cares in the first five minutes.** The guided first walk already ends with the guide cat leading to a
  treasure (`src/tutorial.js`, step 4). Make that treasure the first scrap: it unrolls to show the Park's stone ring
  with the Moon over it. "What is that?" is the hook.
- **Session 1, 10 and 50.** *1:* find a scrap, see one wonder she cannot reach. *10:* two keys earned by trial, three
  wonders reached. *50:* all eight; then she draws her own scraps for the other player to find (Gift Paws exists).
- **Honest weaknesses.** It needs four more trials (about M each) when one exists and none has been watched. It is
  hollow for the two young playtesters, whose far places are all open: nothing can be taken away, so it would be an arc
  for new saves only. A failed trial is a wall for the younger player in a way a kitten's tumble is not. And it feeds
  the habit the review warns about: breadth, more places, more looking.

### 2.3 The Cat House

- **The promise.** "Everyone I help comes to visit or moves in, and I'm turning my den into the cosiest cat house in
  town."
- **The fantasy.** The host. The house where every cat is welcome.
- **Needs.** Home and belonging first, then achievement and identity (it is her house, arranged her way). Care through
  the residents. Little mastery.
- **The spine.** The den. Every finished town story leaves that friend's gift there and makes the friend a visitor
  (Marmalade asleep on the cat tree, the porch mouse behind the skirting board). Every tamed stray lives there (built:
  `src/dencats.js`). Every job leaves its postcard on the mantel. The finale is an open house, with everyone there at
  once.
- **How it plays.** Walks start and end at the den door, so a walk has an end: go home with something. Each day one
  visitor acts out a small want (sits by an empty bowl, kneads a bare patch of floor), which sends her to one place for
  one thing, carried home in her mouth (`src/carry.js` already turns a carried thing into a den keepsake).
- **Existing places and systems.** The den, the colony, the keepsakes, the town stories' friends, the jobs' postcards,
  the shop (rooms and big pieces as the paw sink the review asks for).
- **Why a newcomer cares in the first five minutes.** This is its weak point. A new player has an empty room. The hook
  has to come from outside the house.
- **Session 1, 10 and 50.** *1:* a first resident. *10:* a house half full, a visitor a day. *50:* a full house,
  open-house days, rearranging.
- **Honest weaknesses.** The pull lives in a room off a menu, not in the walk. It turns into the "collection mop-up" the
  review describes unless each arrival is a story. The den is 16 by 16 metres and already full, so "more rooms" is place
  building, which the freeze rules out. The child's skill is hardly tested.

### 2.4 Considered and not carried

A town festival that every friend helps to prepare (a calendar event more than an arc, and close to the Gathering's
shape); a detective serial growing out of the Odd Sock Mystery (the most reading-led idea, which is the wrong
direction).

---

## 3. Recommendation

**Build Mochi Grows Up as the spine. Borrow one rule from each of the others.**

- From the Cat House: **everything comes home.** What Mochi earns is a thing she carries to her own corner of the den,
  and the friends she makes visit there. The den becomes the arc's trophy shelf and the walk's end.
- From the Sea-Cat's Map: **every lesson ends on a place worth wanting.** Each set piece finishes somewhere neither cat
  has been, looking at something still out of reach (the Reef's cleft, the hidden stone ring).

| | Mochi Grows Up | The Sea-Cat's Map | The Cat House |
|---|---|---|---|
| Lead needs | care, mastery by teaching, identity | curiosity, mastery, choice | home, belonging, achievement |
| Where the spine is seen | beside the cat, on every walk | on a wall at home, and on the map | at home |
| What carries the guidance | a character in the world | drawings and locked gates | visitors at home |
| The first five minutes | a mew and a kitten (built) | a scrap of map (a small change) | an empty room (weak) |
| For saves that exist | works: Mochi is already home | hollow: the far places are open | partly |
| Two players | natural roles for both | each alone (trials are solo) | a shared home (the colony does this) |
| Is the child tested? | yes, and the kitten takes the fall | yes, most sharply | hardly |
| What must be built | a follower, six lessons, set pieces | four trials, and locks on finished places | den rooms (place building) |
| The biggest risk | a follower who is a nuisance | the younger player stalls at a wall | a collection in a menu |

**Why this one, honestly.**

1. **The spine is in the walk.** The owner's worry is the gap between a paragraph and play. The Long Dry's five
   playthroughs show where that gap opens: the child has to be in the right place, alone, at the right moment, looking
   the right way, and has to remember next week what she was doing. A companion closes most of those at once, because
   the arc stands at the gate of every walk and comes along.
2. **A character can carry what text carried.** Mochi is four of the toolkit's ten channels in one body: staging (1), a
   sound from a direction (4), her own cat noticing (8, at one remove) and a cat who leads (9). The Long Dry needed
   about 190 lines of words. This design's rule is that the arc never speaks a toast.
3. **It needs no background.** Everyone knows what a kitten is and that little ones copy big ones.
4. **It gives the six stats and the six errands a reason without a new meter.** They become how she teaches. The meter
   is the kitten.
5. **The child is tested, and the failure is safe.** Mochi does what the child did, a beat later. A sloppy show makes a
   funny tumble, not a punishment. In the set pieces the test is harder than doing the thing herself: she has to lead so
   that someone a beat behind her gets through.
6. **Two players have roles.** One shows and one calls; either cat can teach.
7. **It is cheap to begin.** The model, her saved stage, her place at every gate, the errands and the story host exist.
8. **It serves the readers too.** The review's next step after warrior is "a mentor with her own apprentice". The
   follower built here is that system. One piece of engineering, two audiences.

**The risks, honestly.**

- **The escort problem.** A companion who gets stuck, lags, blocks a ledge or has to be minded is one of the most
  disliked things in games. The rules in 4.2 exist to prevent it (she never blocks, never needs protecting, cannot be
  lost, comes only when greeted), and slice 1 exists to find out. If it fails, the arc fails.
- **Real ground.** 22 places with roofs, water, gaps and slopes. The design turns this around: she follows only where
  the cat has just walked, and what she cannot yet cross is the next lesson. It is still the main engineering risk.
- **Repetition.** "Show her three times" can turn into a chore. The first lesson is tuned to about a minute and a half.
- **Tone.** A kitten who fails must be funny and never pitiful. Her "can't" sound must not be a cry. The younger
  player's face is the test.
- **It may read as young** to the older player. The role swap at the end (playing as Mochi) and a cat whose stats she
  wrote are aimed at that. It is a prediction.
- **It bends two standing rules.** Stories run alone only; hazards and tumbles exist only inside a trial. Sections 4.4
  and 7 say how, and both are the owner's to decide.
- **It is one more design nobody has watched.** That is the disease the review diagnosed. The answer is the size of
  slice 1.

---

## 4. Mochi Grows Up, as playable beats

### 4.1 What breaks an arc in play, and the rule that answers it

| What happens in real play | The rule in this design |
|---|---|
| She never finds out the arc exists. | The arc stands at the gate of every walk, in the first frame. |
| She does not know what is next, or where. | Mochi acts out the next want within 20 seconds of a walk starting. A set piece puts her face on that place on the map. |
| She wanders off in the middle. | A lesson floats: the moves count wherever she makes them, so wandering is the lesson. A set piece waits, for ever. |
| The pay-off happens behind her. | Every pay-off is something Mochi does beside the cat, and it waits until both are in the picture. |
| Everything talks at once. | One order of speaking (4.4), ambient toasts held while a beat plays, at most one "can't" every two minutes. |
| She quits in the middle. | A lesson's progress is saved in half-steps the moment it is earned. A set piece is two or three minutes long. |
| She comes back three days later. | The kitten shows the open lesson again at the gate. Nothing decays. She is glad to see her. |
| She plays with the other player. | Mochi is drawn on each device only, so nothing has to agree. Either cat can show her. |
| She does not read, or the sound is off. | No words in a walk. Four kitten sounds, each with a pose that says the same thing. |
| One player is stronger than the other. | The kitten fails, not the child. Help is silent. A clean run earns a gold rim nobody is told to chase. |
| A phone, one thumb, no camera. | The view is never needed. When a beat needs both cats in view, the game frames them. |
| It was only ever tested by agents. | Two watched first plays for each slice, with the kill criteria written first (6.3). |

### 4.2 Mochi's rules (true on every walk)

1. **She is at the gate.** Every walk alone starts with her two or three metres in front of the cat, in the first frame
   (where she stands today: `areaData.kittenHome`, or the place's spawn). She play-bows and chirps.
2. **She comes when greeted.** One press beside her (the prompt "nuzzle Mochi" exists today) and she falls in for the
   walk. Not greeted, she trots after the cat for about ten metres, sits, gives one mew and goes back to play at the
   gate. The offer is still there whenever the cat passes. She never follows uninvited and never sulks. The greeting is
   a daily ritual on purpose, and "how often is she invited" is the arc's main measure.
3. **She is never a burden.** She walks the cat's own track a metre or two behind. She never blocks a ledge or a doorway
   (she has no collider against the cat). She cannot be hurt, lost, taken or left behind: at the next walk she is at the
   gate. Dogs do not chase her; she tucks in behind the cat. If the cat runs, she does not struggle and wail: she stops,
   and when the cat is more than 25 metres off or she has been out of view for eight seconds, she is put, out of view, a
   few metres behind the cat on ground she knows. A child sees a kitten who "found her own way round".
4. **A "can't" never costs the child anything.** It never spoils the cat's own stalk, greeting, race or job.
5. **She helps.** Once or twice a walk she chirps "look!", trots ahead (never more than six metres, waiting until the
   cat is within three and a half: `src/leadwait.js`), and sits by a small find the child has not picked up. A child who
   does not follow within 20 seconds gets her back at heel, with no complaint.
6. **She is a soft compass.** When a set piece waits in this place and the cat stands idle, she looks toward it. Walking
   toward it, she bounces ahead with her tail up. Walking away, she drops back. No arrow, no number (channel 5, warmer
   and colder).
7. **She speaks cat: four sounds, each with a pose.** *Can't:* two falling notes, sitting, one paw raised at the thing.
   *Watching:* a chirp and the crouch-and-wiggle. *Did it:* a rising trill and a jump. *Look!:* a chirrup, ears forward,
   setting off. Each means one thing everywhere. All four are made from the voice the game has (`audio.trill`,
   `src/catvoice.js`) at a kitten's pitch.
8. **What she learns is hers for good,** and saved at once.
9. **She grows where the child can see it.** Half size when found (`KITTEN_LOOK`), a step bigger after every second
   lesson, a young cat at about nine tenths at the end. One bead on her collar per lesson, in that stat's colour.
10. **Meow and she shows you.** A meow beside her is the ask (the stories' ask, today). She answers by doing: she runs
    to the nearest example of the open lesson, or to the next landing of a set piece, and looks back. A second meow
    within a minute adds a picture thought over her head. A third puts one line on the story card. Words come last, and
    only when asked.

| Thing | Starting value, to tune by watching |
|---|---|
| Following distance | 1.5 to 2.5 m behind, on the cat's own track |
| Catch-up | more than 25 m away, or out of view for 8 s: she reappears out of view within 6 m |
| A "can't" | at most one every 2 minutes; never during a job, a story part, an errand, a fight, a ride or a run |
| A show counts | made within 8 m of her, in her sight |
| A try | starts 1 s after the show and lasts 2.5 to 4 s |
| Steps to learn a lesson | 3 (a clean show is a whole step, a sloppy one a half) |
| Pay-off framing | 3 s with both cats in view; with reduced motion the view stays and she still celebrates |
| "Look!" | at most 6 m ahead, waits at 3.5 m, gives up after 20 s, at most twice a walk |
| Help in a set piece | 30 s without progress: her cat looks at the next landing. 75 s with the stick idle: her cat trots 3 to 4 m. (The review's one set of timings.) |
| Silent help in a set piece | after 3 tumbles at one spot the hazard runs at half pace; after 6 it stops |
| A set piece | 2 to 3 minutes, four or five landings, a tumble costs at most 8 s |

### 4.3 The grammar of a lesson: can't, show, try, got it, and a First

Every lesson has the same five moves. The first lesson teaches the grammar, and the other five reuse it, so a child
learns to read it once.

1. **Can't.** Mochi meets something she cannot do. She stops, sits, looks at it, looks at the cat, and gives the "can't"
   sound. Nothing has to be found: the lock is wherever the cat has just gone.
2. **Show.** The child does the move again where Mochi can see. Mochi turns to watch and does the crouch-and-wiggle.
   Doing it well (each lesson says what "clean" is, from the rule its errand already has) counts for a whole step. Doing
   it sloppily counts for half. A weak show never fails. It only takes more shows, which is the cat-stats rule turned on
   the kitten.
3. **Try.** A second later Mochi does **what the child did.** If the child rushed the bird, Mochi rushes it. If the
   child crept, Mochi creeps. Her try *is* the progress bar: the first try fails early and funnily, the second nearly
   makes it, the third makes it. This mirror is the heart of the design. It puts the child's own skill outside her where
   she can see it, turns failing into comedy, and needs no words.
4. **Got it.** She makes it: the "did it" trill, a jump, a head bump with the cat, a bead clicks onto her collar with a
   chime, and the view holds both cats for three seconds. The cat's own stat grows (teaching is practice). From now on
   she follows over that kind of ground everywhere. Then, at once, she uses the new move to go somewhere the child has
   not been in this place and chirps "look!": the reward is also the signpost (the review's rule 7).
5. **A First.** Each lesson has one set piece in one place: her first real climb, her first swim. It is the arc's
   version of "practice, then a trial". The child goes first and Mochi follows live, a beat behind. One hazard runs on a
   rhythm, with a tell about a second ahead (the trials' rule). The test is to **lead with her in mind**: to move when
   the one behind will get through, not only when she herself will. It ends somewhere new, with a friend made, a
   keepsake that Mochi carries home in her own mouth, and a look at the next thing to want. Leading someone smaller is
   the arc's signature skill, and it is the same skill in every First, in a different costume.

The six lessons are the six cat stats, and their practice is the six shared errands (each place has the ones that fit):

| Lesson | Stat | Practised by | A clean show is | The First |
|---|---|---|---|---|
| **Up** | Agility | hopping onto things; the hop course | every hop counts (this one teaches the grammar) | the Hayloft, at the Farm |
| **Hush** | Stealth | creeping up on prey; the stalk errand | reached pouncing range without a scare | the Ducks' Nest, in the Park |
| **Brave** | Courage | the shallows, the dog; Brave it | went in and came back without bolting | the Rock Pools, at the Seaside |
| **Sniff** | Senses | following a trail; Sniff out | kept to the trail to its end | the Hidden Ring, in the Greenhouse |
| **Zoom** | Speed | a run; the race | finished the race inside a generous time | the Runaway Balloon, at the Fairground |
| **Hello** | Heart | greeting a stray gently; Lend a paw | the stray never startled | the Shy One, in the Neighbourhood |

Any order. The first un-learned move the child happens to make with Mochi along becomes the open lesson, one at a time.
Four of the six Firsts are in the four places that have no story today. That gives each of them a story of its own
without building a place, and answers the review's decision 7 another way.

The six base lessons need no key. Later lessons (deep water, long gaps, ropes, high claws) are in "Ever after" (beat
13), and for those the child must hold the key herself before she can show it. That is the owner's "skills are keys",
and the review's "every key worth earning twice".

### 4.4 Rules that hold in every beat

- **Order of speaking.** A place's own story part comes first, then a running job or errand, then Mochi. While either of
  the first two is busy (`story.busy()`, `host.jobBusy()`), Mochi follows and watches and opens nothing. The start card
  names one thing: the place's story chapter if one is open, else Mochi's First if it is in this place, else the job.
  While a beat of hers plays (from her "can't" to the end of the pay-off), ambient toasts, new-skill cards and job
  notices wait (`hud.setToastHold`, built for the Long Dry).
- **Ignored.** Nothing is lost and nothing nags. An open lesson stays open for ever. She repeats a "can't" only when the
  situation comes up again by itself, and at most once in two minutes.
- **Wandered off.** The help clock stops while the cat rides, rests, reads a card, runs an errand or chases something. A
  show made anywhere, during anything, still counts, because Mochi is watching.
- **Failed.** In a lesson only Mochi fails. In a First a miss sets Mochi, or the thing the cats are after, back a little
  (a few seconds); the child's own cat is never moved. Nothing is lost, ever. After three tumbles at one spot the hazard
  slows without a word; after six it stops. A First tried on three separate walks without a finish gets an easier line
  on the fourth (a helper stacks one more bale), as the Rooftops story's windy day does, so nobody is stuck.
- **Quit in the middle.** A lesson's step is saved in halves as it is earned. A First starts again from its foot on the
  next walk. It is two or three minutes long, and its opening glimpse does not replay.
- **Back days later.** Three things re-stage where she is, none of them a paragraph. (a) On the map, Mochi's face sits
  on the place where a First waits, and the home line says "Mochi wants to go to the Farm". (b) At the gate, within the
  first 20 seconds, Mochi acts out the open lesson's "can't" on the nearest example. (c) The start card's "so far" line,
  one sentence. After two days or more away she runs to the cat from the gate, rolls over, and has left a small present
  in her corner of the den (a leaf, a feather). Coming back is rewarded; staying away costs nothing.
- **Two players.** Slice 1 runs on walks alone. From the "Together" slice: Mochi is drawn on each device only, belongs
  to that device's save, and nothing about her is sent, so two saves never have to agree (the errands' rule: "each cat
  does her own"). Online, each child sees her own kitten. On the couch there is one kitten, the save's. Either cat can
  show, and Mochi watches whichever is nearer. Lessons count for the save that owns her. The helper is paid the same
  paws and stat growth. Each First has one thing a second cat can do (given beat by beat below). Nothing is ever
  first-come.
- **Phone.** The child is never asked to turn the view. While a beat plays and she has not dragged for two seconds, the
  camera eases to hold both cats (the couch camera's maths, `src/coop/framing.js`); any drag takes it back at once.
  Every sound has a pose that says the same, for a muted phone. Tells in a First are big, slow shapes plus a tick of
  haptics (`src/haptics.js`). The start card is two lines.
- **TV and controllers.** The same framing. Prompts show the pad's own glyphs (built). The split screen joins while a
  pay-off plays. A rumble on the hazard's tell.

### 4.5 The beats

#### Act 1: Found

**Beat 0. A tiny mew** (built today; two small changes)

- **Where and when.** The Neighbourhood, a walk alone. For a new save, the first walk after the guided lesson ends.
- **First seen and heard.** Five pairs of small dark prints leading off the sunny crossroads toward a spot about 19
  metres to the west (`KITTEN_SPOT`), and a thin mew every six to nine seconds. *Change 1:* today the mew starts only
  once the kitten is there and comes from nowhere in particular. Make it come from her spot, panned and fading with
  distance (4), from the first trail walk on.
- **Free to do.** Anything. The trail lies there on every Neighbourhood walk alone until it is followed.
- **What pulls.** The sound (4) and the prints (7). After 30 seconds without getting closer, her cat's ears and head
  turn toward the mew (8). No card names it.
- **Progress, and how the world says so.** At the spot, one press ("investigate the tiny mew", then "comfort the
  kitten": both prompts exist). She stops mewing, purrs and follows the cat for the rest of the walk. *Change 2:* today
  these are two walks (the trail, then the meeting). For a save that has never met her, make them one walk, so the first
  session can end with a kitten. The walk's end already says she came home.
- **Ignored, quit, back later.** Her stage is saved the moment it changes; the trail waits.
- **Two players.** Alone only, as today. It happens once.
- **Saved.** `state.kitten.stage`, unchanged.

**Beat 1. Come on, then** (the invitation, and proof that she is worth bringing)

- **Where and when.** Any place she can follow in (the Neighbourhood and the Park in slice 1), on the first walk after
  she is home. For the young playtesters, whose Mochi has been home for weeks, this is their next walk: a familiar thing
  behaves in a new way.
- **First seen and heard.** At the gate, where she has always been, Mochi no longer walks her circle. She faces the cat,
  bows, wiggles and chirps.
- **Free to do.** Walk off (she trots after for ten metres, sits, mews once, goes back). Or nuzzle her.
- **What pulls.** Staging (1): she is the first thing in view and she is doing something new.
- **Progress, and how the world says so.** The nuzzle. She circles the cat once and falls in behind. About a minute into
  the walk she chirps "look!", trots ahead and sits by a small find (in the Neighbourhood, the red marble near the
  gate), patting it. The child picks it up; Mochi trills. Before she ever asks for anything, she has given something.
- **Ignored, quit, back later.** The offer is made at every walk's start, for ever. The bond is saved at the nuzzle.
- **Two players.** From the "Together" slice, either cat may nuzzle her and she follows that cat.
- **Phone and TV.** One prompt chip; on a pad, X.
- **Saved.** `mochi.step = 1`.

#### Act 2: Six lessons

**Beat 2. Up, picked up** (the first lesson; it teaches the grammar; about a minute and a half)

- **Where and when.** Anywhere, the first time the cat hops onto something with Mochi along: the playground bench in the
  Neighbourhood (0.58 m), a crate, a parked car, the Park's fountain rim. In ordinary play that is within a few minutes.
- **First seen and heard.** The cat lands on top. Below, Mochi stops, puts her front paws up the side, slides down,
  sits, looks up, and gives the "can't". If the child is not dragging the view, it eases back to hold both cats.
- **Free to do.** Stay up there. Hop down (she is delighted and follows on). Walk away along the top (she follows below
  where she can, else waits and then goes round).
- **What pulls.** She stays by the thing for 20 seconds, looking from the cat to the top and back. The natural move,
  coming down to her and going up again, is the show.
- **Progress, and how the world says so.** Three shows, three tries. *Try 1:* wiggle, jump, front paws on the edge, back
  legs paddling, slide, sit, shake of the head. *Try 2:* her belly gets onto the edge, she hangs, plops back and rolls.
  *Try 3:* wiggle, jump, scrabble, up. The trill, a turn on the spot, a head bump, the first bead with its chime, three
  seconds with both cats in view. Then she trots along to the next higher thing in sight, looks up at it, and looks at
  the cat. She does not ask. She has seen "higher", and so has the child.
- **Ignored, quit, back later.** The half-steps are saved. Next walk, at the gate, she paws at the nearest low thing
  within 15 metres and looks back.
- **Two players.** One cat can show while the other waits on top and meows. A called kitten tries at once, which
  shortens the loop. Both are paid.
- **Saved.** `slot[0]` the open lesson, `slot[1]` its step in halves; then flag "Up learned".

**Beat 3. Up's First: the Hayloft** (the Farm; two to three minutes)

- **Where and when.** The Farm, any walk alone after "Up" is learned. The Farm's own barn-kitten job is hushed while
  this waits (the host's `quiet` list), because it borrows the same cats.
- **First seen and heard.** The start card, two lines: "Something is mewing up in the barn. Mochi has heard it too." A
  three-second glimpse, skippable, from the gate to the hay door at the top of the bales (2): an orange kitten's face
  looks out, mews and ducks back. Mochi's ears go up. She trots to the foot of the hay bales in front of the barn
  (`BARN_BALES`), looks up, looks back (9).
- **Free to do.** The whole Farm. The errands and the other jobs stay open.
- **What pulls.** The orange kitten's mew from the hay door every few seconds (4). Mochi waiting at the foot (9). The
  bales themselves: four hops, the highest step 1.2 m (the hop-course errand already uses this climb).
- **The test.** A goat by the bales butts the stack on a rhythm. The tell: it backs up two steps, lowers its head and
  bleats; a second later it butts and the stack shudders. A cat in mid-hop on a shudder is fine, because the game's
  leaps land exactly. A **kitten** in mid-hop is shaken off into the loose hay below, and pops up with straw on her
  head. Mochi hops a beat after the cat. So the child must hop just after a butt, so that the one behind her has landed
  before the next. Hop on the tell and she herself is fine, and the kitten is in the hay.
- **Progress, and how the world says so.** Each bale top is a landing. At the hay door the two kittens tumble over each
  other, the barn cat touches noses with the cat, and the view opens over the whole Farm from the hayloft (a lookout
  that exists). Behind the hay is the orange kitten's corn-husk mouse. Mochi picks it up and carries it for the rest of
  the walk. Zero tumbles gives her bead a gold rim. Then the orange kitten creeps up on a barn mouse, slowly and well,
  and Mochi barges in to copy it and sends the mouse running: the next want ("Hush") has been shown by a kitten her own
  size.
- **Ignored, wandered.** The First waits for ever. On every Farm walk Mochi goes to the foot of the bales and looks up;
  the glimpse plays only the first time.
- **Failed.** A tumble puts Mochi in the hay at the foot. She climbs back to the cat's bale in about five seconds. Three
  tumbles: the goat takes longer between butts. Six: it wanders off to eat.
- **Quit, back later.** Nothing inside the climb is saved; it restarts at the foot. Her face is on the Farm on the map.
  The card's "so far": "Mochi can climb now. Something mews in the hayloft."
- **Two players.** A cat who sits in front of the goat stops it butting. One distracts and one leads; the younger player
  can take either part.
- **Phone and TV.** A fixed three-quarter view of the bales and the goat while the cat is on them (as the Gorge climb's
  `climbview.js` does), so the tell is always in the picture. The goat's backing-up is a big shape; a haptic tick on the
  tell; a rumble on the butt.
- **Home.** "Head home" after a First opens the den for a few seconds first (`beginDenWalk` exists): Mochi trots to her
  basket and puts the corn-husk mouse on her shelf. Then the usual card. Out, and back.
- **Saved.** Flags: First seen, First done, clean. `keeps` bit 0. The step goes up.

**Beat 4. Hush, picked up**

- **Where and when.** Anywhere with prey or birds: the Park's birds and mice, the Market's pigeons, the Seaside's crabs,
  or the stalk errand's grass mark.
- **First seen and heard.** While the cat is only walking near some birds, Mochi sees them first and charges. They
  scatter. She sits in the empty space, looks about, and gives the "can't". (It is her own doing, never during the cat's
  stalk: rule 4.) The birds come back in a few seconds.
- **The show.** Creep to pouncing range. *Clean:* no scare on the way (the stalk errand's own rule). *Sloppy:* it bolted
  once and she got there on the second go.
- **The tries.** *1:* she creeps two steps, cannot bear it and rushes. *2:* she creeps nearly all the way, but her tail
  lashes and the bird sees it. *3:* a perfect creep, the wiggle, a pounce that lands beside the bird, which hops off
  unhurt.
- **Afterwards.** When the cat creeps, Mochi goes flat and creeps too, and never spoils a stalk.
- **Everything else** as the standing rules. **Two players:** the second cat can sit in plain view on the far side as a
  decoy, so the bird looks that way.

**Beat 5. Hush's First: the Ducks' Nest** (the Park)

- **First seen and heard.** The card: "The ducks have something hidden in the reeds. Mochi is dying to see." A glimpse
  over the duck pond to the reeds: three ducklings follow their mother out of sight. Mochi sets off for the pond's edge.
- **The test.** A game every child knows: statues. The mother duck's head sweeps round on a rhythm. She lifts her chin
  just before each turn, and a cool-coloured cone shows where she is looking (the jobs' watcher, `src/jobs/watcher.js`).
  Move between reed clumps while she looks away; stand still when she looks. Mochi freezes a beat after the cat does, so
  the child must stop **early**.
- **Failed.** Seen: a quack, and the ducklings bob away into the reeds. They come out again once both cats are back
  behind the last clump (a few steps, walked by the child).
- **Pay-off.** The nest in the reeds; the ducklings swim round the cats; one follows Mochi about for a few steps, as if
  she were its mother. A downy feather to carry home. Then the ducklings swim off across the pond where Mochi cannot
  follow: she stands at the water's edge with one paw lifted (the next want: "Brave").
- **Two players.** The second cat sits in plain view on the far bank; the duck watches that side longer.
- **Everything else** as the standing rules (4.4): it waits for ever, restarts at the pond's edge, and her face is on
  the Park on the map.
- **Note.** Stealth has no skill or trial yet. This First is the stealth test the review asks for (its section 5).

**Beat 6. Brave, picked up**

- **Where and when.** Any shallows (the pond's edge, a rain puddle, the river bank) or the yard dog's gate.
- **First seen and heard.** The cat wades in or walks past the dog. Mochi stops at the edge, dips one paw, shakes it,
  backs away; or tucks behind a gatepost. The "can't".
- **The show.** Go in and come back to her, or walk past the dog at a walk. *Clean:* no bolting and no backing out (the
  Brave it errand's rule).
- **The tries.** *1:* one paw in, a leap backwards. *2:* belly deep, a scramble out, and she shakes herself all over the
  cat. *3:* she wades beside the cat with her tail straight up like a mast.
- **Afterwards.** She follows through the shallows and past dogs. Deep water stays a later lesson that needs Sea Legs.
- **Everything else** as the standing rules. **Two players:** the second cat can wait in the water and meow.

**Beat 7. Brave's First: the Rock Pools** (the Seaside)

- **First seen and heard.** The card: "The tide is out, and something glitters among the rocks." A glimpse along the
  crashing shoreline to the rocks at the foot of the pier.
- **The test.** Waves come in sets. The tell: the water draws back with a hiss, and a second later the wave breaks (the
  Lighthouse course's wave hazard, `src/trials/hazards.js`). Three sand bars to cross. A wave that catches Mochi bowls
  her back up the beach in froth, and she sits up with a small crab on her head. Go when a wave has just broken, so the
  one behind is across before the next.
- **Pay-off.** A rock pool with a starfish and a hermit crab; a spiral shell to carry home. Beyond it, the cleft in the
  rock at the pier foot glows blue, and a seal's head pops up in the gap and is gone. That is the Reef's gate
  (`src/teleport.js`), shown as a wonder before it is wanted as a place.
- **Two players.** The second cat stands on the next bar and meows; a called kitten runs straight and gets across
  faster.
- **Failed, quit, back later.** As the standing rules: only Mochi is bowled back, by one bar; the crossing restarts at
  the top of the beach on another walk.
- **Note.** The Seaside opens late (200 paws, after the Docks). For a newcomer, Mochi's face on a place she cannot go to
  yet is a reason to open it, and something to save paws for.

**Beats 8, 9 and 10. Sniff, Zoom and Hello** (the same grammar; what differs)

| | **Sniff** (Senses) | **Zoom** (Speed) | **Hello** (Heart) |
|---|---|---|---|
| Her "can't" | She chases a butterfly, loses it, and sits sniffing the air the wrong way. | The cat runs; she pelts after, falls behind, flops. (Rule 3 still brings her along.) | After the cat has greeted a stray, she bounces at its face; it turns its back on her. The cat's own greeting is never spoiled. |
| A clean show | A scent trail followed to its end without straying (Sniff out). | The place's race finished inside a generous time, which a stronger Speed makes longer (as the trial's clock grows with Agility, `src/trials/clock.js`). | A stray greeted gently, with no startle (Lend a paw's rule). |
| Her tries | Nose down for three prints, then distracted; then most of the trail; then she runs the whole trail ahead of the cat. | Two hoops and a butterfly; then all but the last, where she trips over her own feet; then all of them, with a skid. | Too fast, and a soft bop on the nose; then slowly, but she cannot resist the tail; then a slow blink, a sit, and noses touch. |
| Afterwards | Her "look!" gets better: once a walk she leads to that walk's hidden find. She is now worth bringing for her own sake. | She keeps up at a run. | Strays let her come near, and a stray's first greeting counts a little more with her along. |
| The First | **The Hidden Ring** (Greenhouse). A scent trail through the glasshouse; the sprinklers wash it out on a rhythm (the pipes rattle first). Look where it goes, then walk it from memory while it is gone. | **The Runaway Balloon** (Fairground). A balloon blows down the midway in gusts (the bunting flaps first). Mochi chases it; the cat must judge where it is going and head it off, without leaving her more than 15 m behind. | **The Shy One** (Neighbourhood). A grey kitten Mochi's age hides under the playground slide. Any quick move sends it back under. Mochi takes one step for every three seconds the cat sits still. Doing nothing is the action, and by now it has been taught. |
| Failing | The trail lost: back to the last mark. | The balloon snags and drifts back to the start. | The grey kitten goes back under; begin again from where Mochi sits. |
| Pay-off and next want | Behind the big leaves, the mossy stone ring among butterflies (the Jungle's gate). A seed pod that rattles. | The balloon's ribbon. The view from where it lands. | Two kittens batting a bottle cap. The grey one walks them to the gate, and from then on visits the den on some days. |
| A second cat | Stands on the last mark it found, as a marker. | Waits at the far end to turn the balloon. | Sits still too; the grey kitten comes out sooner for two calm cats. |

#### Act 3: Her own paws

**Beat 11. This way!** (she leads; no test)

- **Where and when.** The Neighbourhood, the first walk alone after her fifth bead. Five, not six, so that one stubborn
  lesson cannot wall off the ending.
- **First seen and heard.** At the gate Mochi does not wait to be greeted. She chirps "look!" and sets off.
- **What she does.** She leads (9) along a way that uses each thing she has learned once: up the crates by the
  billboard, along and down; through a puddle; a creep past the birds at the feeder; past the yard dog's gate at a walk;
  a dash down the lane; a hello to the grey kitten. (She leaves out anything she has not learned.) It ends on the roof
  the game calls the rooftop scout, looking down on the whole street, with the lamps on if that walk has the evening
  light. She sits down beside the cat. For ten seconds nothing happens, and nothing has to.
- **Why.** The pay-off of care is to be led by the one you taught. It is the quiet beat before the last one.
- **Ignored.** Not followed within 20 seconds, she comes back to heel and tries again on the next walk. Once a walk,
  never more.
- **Saved.** One flag.

**Beat 12. Mochi's Big Day** (the child plays as Mochi)

- **The offer.** On the next walk alone in the Neighbourhood, a card, in the way the trial offer is made: "Play as Mochi
  today?" Yes, or Not now. Not now leaves a small marker at the gate, and the offer comes back.
- **What the player does.** She is Mochi. Six stations around the Neighbourhood (five, if one lesson is still open), in
  any order, each a short version of a lesson done *as her*: up to the car roof, the creep to the feeder, the puddle,
  the dog's gate, the dash, the hello. The hazards are the Firsts' (the trials' rules: a soft tumble, "again" under the
  thumb, nothing lost, silent help).
- **What pulls.** The child's own first cat. She sits on a perch by the next station, in view, and gives a slow blink
  and a meow when a station is done. The one who led is now the one who waits and watches.
- **Pay-off.** At the crossroads the six beads flash in turn and Mochi is drawn at her grown size. She joins the child's
  cats as a cat to walk, with a stats card whose shape the child's play wrote (5.2) and one line: "She takes after you."
- **Why it is not a ceremony.** Nobody confers anything. The child plays the proof.
- **Two players.** The second cat can be the one who waits on the perches.
- **Saved.** `done`. Save change B (5.2).

**Beat 13. Ever after** (the loop it leaves; build it only if the play diary shows they come back)

- Either cat can be walked, and the other comes along when greeted.
- **Big-cat lessons.** Deep water, long gaps, ropes, high claws. Each needs the child to hold that key first. This is
  where the remaining skill trials get a second purpose.
- **Mochi's wish.** Each day, at the gate, she acts out one small want (she sits by an errand's flag; she carries the
  balloon ribbon about). The same wish for both players that day, picked by the date. No penalty for missing one.
- **A second small one.** The orange kitten or the grey kitten asks to come along, with a different temper (the bold one
  leaps before she looks, so her lessons are about holding back).

### 4.6 Where discovery, achievement and tested skill sit

| | Where |
|---|---|
| **Discovery** | A kitten at the end of a trail of prints. What she does when shown (the mirror is a discovery in itself). The hayloft and its view; the nest in the reeds; the rock pool and the blue cleft; the hidden stone ring; the evening roof. What she left in her corner while the child was away. The stats card at the end. |
| **Achievement** (seen, lasting) | Six beads, some with a gold rim, on a collar in every frame. Six keepsakes on her shelf. Her size. Friends who visit the den. A cat to walk, with a profile the child's play wrote. |
| **Tested skill** (safe to fail) | Shown well or badly in every lesson, with the kitten as the mirror. Timing a hop, a freeze and a dash for someone a beat behind (Hayloft, the Ducks' Nest, Rock Pools). Memory (Hidden Ring). Judging where something is going (Runaway Balloon). Stillness (the Shy One). All six, as the small one, on the Big Day. |

### 4.7 The word budget

No toast is ever spoken by this arc: `host.say` is called zero times, as in the five wordless town stories, and a test
pins it. The whole arc's words are: three prompts that exist ("investigate the tiny mew", "comfort the kitten", "nuzzle
Mochi"); a title and two lines on the start card for each First; one "so far" sentence per lesson; the offer "Play as
Mochi today?"; the home line "Mochi wants to go to …"; one journal line; "She takes after you." That is about forty
short lines, against the Long Dry's about 190. None of them is a route, a control or a thing on the HUD, and they are
the same in both word sets.

---

## 5. The implementation translation

### 5.1 The systems it needs

| System | Exists? | Where | What is left to do |
|---|---|---|---|
| The kitten's model, her look, her saved stage | Yes | `src/kitten.js` (`KITTEN_LOOK`), `state.kitten.stage` | A size step by lessons learned; the collar and its beads. |
| Mochi at the gate of every place | Yes | `kitten.js` `createHome`, `areaData.kittenHome` | The companion takes her over the way the Old House job already does (`group.userData.jobHeld` stops her circle), so the follower needs no new lines in `kitten.js` or `walk.js`. (Beat 0's two changes are in `kitten.js`.) |
| A hook that runs beside the place's own story | Partly | `src/placestory/hook.js`, `host.js`: `session.story` is called from the walk's frame, prompts, meow, jump and walk end | Let the host join two (the place's story and the companion) behind the one `session.story`. Start-up grows by a few lines in `hook.js`. No change to `walk.js`. |
| The story record, its cleaning and merging | Yes | `src/placestory/save.js`, `change.js`, `merge.js` | One new id (5.2). |
| **A follower on real ground** | **No** | | New, and the main risk. A pure module: Mochi walks the **cat's own breadcrumbs** (the last 30 m of where the cat stood, each crumb tagged *walk, hop, climb, wade, swim, leap, balance*). She can only be where the cat has just been, so no path-finding is needed. A crumb with a tag she has not learned is where she stops, and that is the "can't". The jobs' follow mover (`src/jobs/movers.js`) cannot be imported without pulling the jobs core into the download. |
| Lead and wait | Yes | `src/leadwait.js` (pure) | Used as it is for "look!" and beat 11. |
| **The mirror** (she replays what the child did) | **No** | | New, and small once the breadcrumbs exist: a try replays the show's crumbs at kitten size and stops early at step 1 and 2 with a fail pose. |
| The six errands and what "clean" is | Mostly | `src/errands/` | Each errand already knows a scare, a restart, a back-out and a time. It needs to say so on finishing (a small edit per errand, in the errands chunk). |
| Stat growth from teaching | Yes | `src/catstats/grow.js`, `tags.js` | A lesson pays as a quest (`host.part`: no new award type). Growing the *taught* stat needs either a new tag (a new award type, which adds a lifetime tally to the save) or a direct call through the growth seam. For a builder to check; if it needs the tag, it is the owner's to approve. |
| Framing two cats | Yes | `src/coop/framing.js` (pure maths) | Reuse for the cat and the kitten. The Long Dry's `climbview.js` and the Old House story already move the view from a story, so the seam exists. |
| A help clock | Yes | `src/jobs/ladder.js` (pure) | The review's shared guidance kit if it gets a byte budget; else a copy of this 30-line file, as the Long Dry made. |
| A glimpse at a First's start | Yes | `src/jobs/glimpse.js` | The same caveat about the jobs chunk. |
| Hazards with a tell, the soft tumble, a clock that a stat lengthens | Yes | `src/trials/hazards.js`, `tumble.js`, `clock.js` | Reuse for the Firsts. The wave exists; the goat's butt and the sprinkler are new and small. |
| The watcher's cone | Yes | `src/jobs/watcher.js` | For the Ducks' Nest; the same caveat. |
| Something in her mouth | Yes | `src/carryables.js` (a held thing is placed at its holder's mouth; the holder can be any cat) | Her keepsake rides in her mouth and is written as a `keeps` bit. |
| Her corner of the den | No | `src/world/den.js` (fixtures are data) | One fixture: a basket and a shelf with six places. A small edit in a world file. |
| The den at the end of a walk | Partly | `beginDenWalk` (`src/game/walk.js`) | After a First, "Head home" passes through the den. `walk.js` is at its size baseline: the edit must be line-neutral or live in the walk-end module. |
| The start card, the journal page | Yes | `src/placestory/cards.js`, `list.js` | Rows for the Farm, Park, Seaside and Greenhouse sharing one record, as the Long Dry's five rows do. `STORY_PLACE_IDS` already lists those four places, with no story using them. |
| Her face on the map; the home line | Partly | `src/ui/territorymap.js`, `src/ui/nextthing.js` (both start-up) | One mark and one rule. This is the review's `whatsNext`, of which Mochi's First is one answer. |
| Playing as the kitten; a cat that is given | Yes | `buildCat(..., { kitten: true })`; the catalogue's prize cat (`ribbonkit` in `src/progression.js`) | Beat 12. Save change B. |
| A log on the device | No | (the review's item 7) | The story-step log's shape, with the rows in 6.2. |

### 5.2 What each beat stores

Everything goes in one record of the existing story shape, `state.placeStories.mochi` (`{ step, done, flags, keeps,
best, time, slot }`). No text is saved. The flags are the truth and `step` is only a rough marker of how far along she
is (it is what two devices compare first). A builder may repack the bits.

| Beat | Stored | Where |
|---|---|---|
| 0 | found, home | `state.kitten.stage` (exists; unchanged) |
| 1 | she comes along | `step` 1 |
| Lessons picked up | the open lesson and whether its First is under way; its step in halves; then "learned" | `slot[0]`, `slot[1]`; `flags` bits 0 to 5 |
| What the child did most with her along | six small tallies, one per stat (clean shows, errands done together), each stopping at 255 | `slot[2]` to `slot[7]` (on a merge they come from the device further along, which is near enough for a profile) |
| Firsts | seen; done; clean; the keepsake | `flags` bits 6 to 11, 12 to 17, 18 to 23; `keeps` bits 0 to 5 |
| A First not finished on several walks | counted 1, 3, 7, as the Lighthouse story counts | `flags` bits 24 to 26 (bits only turn on, so two devices keep the larger) |
| 11 | she led | `flags` bit 27; `step` 8 |
| 12 | the Big Day | `done`, `flags` bit 28; `step` 9 |
| Her size, her "look!" skill, her following | nothing | worked out from the flags |
| Inside a First, inside a try | nothing | a First restarts; a try is three seconds |

**Save-format changes. The owner approves these.**

- **Change A (slice 1): one new id, `mochi`, in `STORY_PLACE_IDS`.** The record shape, the cleaning and the merge rule
  (the larger step, flags from both sides, slots from the side further along) are the existing ones, unchanged. It is
  the same kind of change as the Long Dry's change A. A save without it reads as today. An older build drops the key it
  does not know when it re-saves, so lesson progress could go back on a device that has not updated, as for every story
  so far. No Supabase DDL: the cloud keeps the save as one value.
- **Change B (the Big Day slice): Mochi becomes a cat she owns.** One catalogue row (`mochi`, a prize cat that is given
  and never sold, as `ribbonkit` is), her id in `unlocked.cats`, and from then an ordinary `state.catStats.mochi`. Her
  *starting* profile is not stored: it is worked out from the record each time it is needed. For example: twelve stars
  as for every cat; one in each stat; one more in each of the three stats with the highest tallies; one more for each
  gold rim, up to three; none above four. If the Long Dry is on she starts as a kitten in rank, like any cat got later.
- **Not a change:** a walk together (nothing is stored or sent for it); the log (on the device, like the job log);
  `JOBS_KEY` (no recipe or room rule changes); the privacy page (nothing new leaves the device).
- **Possibly a change:** a growth tag for a lesson (5.1). To be checked before the slice that needs it.

### 5.3 Sizes and budgets

- **Start-up.** The Long Dry's plan measured about 0.2 kB between the recorded size and its slack on 5 December, and
  about 11 kB under the 720 kB ceiling. Slice 1 adds the companion's loader and a switch (an estimate: 0.2 to 0.4 kB).
  The map mark and the home line, later, add about the same again. Each is recorded once with the reason in the commit.
  The ceiling is not touched.
- **A companion chunk of its own**, lazy, fetched with a walk once Mochi is home. The walk's extras chunk, where
  `kitten.js` lives, had about 3 kB spare, so the new code cannot go there. It needs a ceiling written into
  `scripts/buildjson.mjs`; I suggest 30 kB, the story ceiling, and aim at 20.
- **Each First** is a story chunk under the existing 30 kB story ceiling; aim at 15.
- **The jobs' tools** (glimpse, cue sounds, watcher, ladder) cannot be imported from a story chunk without bringing the
  jobs core, which is 0.1 kB under its own ceiling. Either the review's shared guidance kit gets its byte budget (its
  decision 5, and this arc would be its second customer), or the companion chunk carries small copies, as the Long Dry
  did.
- **Triangles and draws.** Mochi is drawn on every walk alone already. A First adds a few props; the goat, the ducks and
  the barn kittens exist. Each pull request states what it added, because the area tests do not see what a story adds.
- **Files at their size baseline** (`walk.js`, `progression.js`, `main.js`): no new lines. Everything goes through the
  host.

### 5.4 The slices: order, cost, risk

Every slice ships behind `?mochi=1`, off by default, until its first plays have been watched. With the switch off, a
walk is exactly as today: Mochi circles her gate.

| # | Slice | What a child can do after it | Effort | Main risks |
|---|---|---|---|---|
| **1** | **She comes along, and she can't get up.** Save change A; the companion chunk and the hook; the breadcrumb follower (flat ground and slopes), catch-up out of view, never blocking; greeting; "look!" to one find; the **Up** lesson with its three tries, the bead, the framing and the toast hold; the log's rows. The Neighbourhood and the Park only: everywhere else she circles her gate as today. | Take Mochi along and teach her to hop up. | **M, about a week** | How the follower feels (jitter, corners, steps): a pure module with tests keeps it honest, and only a thumb can judge it. The order of the frame for the camera ease. Start-up bytes. The Old House job that borrows Mochi must still work. One more animated cat in view all the time on the oldest tablet (she is drawn today, standing mostly out of view). |
| **2** | **The Hayloft, and her corner.** The First kit (a fixed view, landings, a hazard with a tell, silent help, the keepsake in her mouth); the Farm's row and card; the goat; her basket and shelf in the den; home by way of the den; her face on the map and the home line. | Lead her up to the hayloft; see the corn-husk mouse on her shelf; be told where she wants to go. | **M** | Whether the goat's tell reads on a phone. A world-file edit in the den while another session works in `src/world/`. A `walk.js` edit that must be line-neutral. Start-up bytes again. |
| **3** | **Hush and Brave.** Two lessons; the Ducks' Nest and the Rock Pools; the errands report "clean". | Three beads; three Firsts; a reason to open the Seaside. | **M to L** | The statues rule with a follower's delay may be too hard or too fiddly for the younger player. The Seaside is far away for a new save. The watcher and the wave are borrowed from other chunks. |
| **4** | **Together.** Mochi on walks together (drawn on each device only) and on the couch; either cat shows; the helper's pay; one second-cat role per First. | Teach her with the other player. | **S to M** | It is an exception to "stories run alone". It moves up to second if watching shows the two mostly play together (the review's caution in its section 6). |
| **5** | **Sniff, Zoom, Hello.** Three lessons and their Firsts. | Six beads. | **L** | Three set pieces in a row is where a pattern goes stale. Build one, watch it, then the next. |
| **6** | **This way! and the Big Day.** She leads; playing as Mochi; she joins the cats (save change B). | The ending, and a new cat with a profile she wrote. | **M to L** | Playing as a different cat in the middle of a save; the roster, rank and outfit edges; the offer card. |
| **7** | **Ever after.** The daily wish; the big-cat lessons; a second kitten. | A reason for tomorrow. | **M each** | Only worth building if the diary shows they return. |

The whole is about the size of the Long Dry (ten milestones there; seven slices here, three of them large). Three
differences in how it is spent: slice 1 stands alone and is playable; nothing after it is built until it has been
watched; and it can stop after slice 3 and still be a finished small thing (a kitten who learned three things).

**What the Long Dry's five playthroughs taught, and what this design does about each.**

| What went wrong | Here |
|---|---|
| Told in toasts (74 calls to `say`) | `say` is never called; a test pins it. |
| Routes in words ("Go left. At the fork...") | In a lesson the route is whatever the child just did. In a First she goes first and can see the top. |
| Pay-offs out of view (the dam) | Every pay-off is Mochi, beside the cat, and waits for the framing. |
| A chapter's start that is hard to find (the Gorge climb) | A beat starts at the gate, in the first frame, or wherever the cat just went. |
| A second help ladder, because of byte ceilings | One set of timings. The shared kit is asked for; otherwise one small copy. |
| "Drag the screen to turn round" | The view is never needed. |
| All five chapters had to exist before anyone could begin | Slice 1 is playable by itself. |
| Alone only | Drawn on each device only, so it can run together. |
| Five rounds played by an agent | Two watched first plays for each slice. |

---

## 6. How to know it works

This builds on the review's sections 2.7 and 8 (silent first play, "How did you know to go there?", the mute test, older
first then fix then younger) and on `docs/PLAYTEST-SCRIPT.md`. Only what is particular to this arc is written here.

### 6.1 The protocol, for each slice

1. **Silent first play.** One child, their usual device, about fifteen minutes, the device's own screen recording on.
   Say the script's opening line and then nothing. For slice 1: "Take your cat for a walk in the Neighbourhood." Do not
   mention Mochi.
2. **What to watch, and write down as it happens.**
   - How many seconds until they notice that Mochi is behaving differently. Do they greet her without being told?
   - At the first "can't": the seconds from her mew to the child's first hop made on purpose. Do they come down to her?
     Do they try something the game does not have (pushing her, picking her up)? That would be a verb worth building.
   - **Do they see that she copies them?** Listen for it in their own words. This is the one thing the whole arc rests
     on.
   - How many shows it takes. Their face when she fails: a laugh, a worry, nothing.
   - After "got it": do they follow her "look!"?
   - Signs that she is a nuisance: running from her mew, a sigh, leaving her at the gate on the next walk.
   - Whether they ever turn the view. Whether they read the card.
3. **Afterwards, five questions,** with the answers written word for word. "What does Mochi want?" "How did you know?"
   (code it: saw it, heard it, she showed me, my cat showed me, read it, guessed, was told). "What happened when she
   tried?" "What will you do with her next time?" "Is anything about her annoying?"
4. **The next day, away from the game:** "Tell me about Mochi." Can they say the promise in their own words? And the
   review's weekly question: "What are you going to do next in Whisker Walk?"
5. **The second child** plays after the fixes, alone, not having watched. Swap who goes first with each slice.
6. **Two more passes, once each.** *The mute test:* a lesson with the sound off. *The no-card test:* a First with its
   start card hidden. If the child still gets through, the design holds without them.
7. **Together,** from slice 4: ten minutes, silent. Count each "that was mine" and each time one waits for the other,
   and who shows and who calls.
8. **The owner as the third player,** once per slice, on a phone, with one thumb.

### 6.2 What the game writes down, on the device

One row per walk and one per beat, in the story-step log's shape, under "For grown-ups". Nothing leaves the device.

- **Per walk:** was she greeted; seconds to the greeting; metres walked together; how often she was put back behind the
  cat (a measure of "she could not keep up"); how often the cat ran more than 25 m from her within ten seconds of a
  "can't" (a measure of "go away"); how many "look!"s were followed and how many were not.
- **Per lesson:** seconds from the "can't" to the first show; clean and sloppy shows; tries; walks it took; the highest
  help rung; asks; whether the walk was left during it.
- **Per First:** attempts; tumbles at each landing; the level of silent help reached; clean or not; whether the child
  came to the place within two walks of the pin appearing; whether the den was visited afterwards.
- **Over days:** the days between sessions, set beside what was open at the time. Does an open First bring them back
  sooner?

### 6.3 Kill or change, slice by slice

With three players these are behaviours to see, not statistics.

| Slice | Keep going if | Change if | Stop if |
|---|---|---|---|
| **1** | Each child greets Mochi on at least three of their next five walks alone, unprompted; each teaches "Up" with no help beyond the first rung; at least one says, in their own words, that she copies them. | They like her but do not see the mirror: make her copy sooner and more exactly, and bring the picture thought forward. Or she is put back behind the cat more than three times a walk: the follower is too slow. | A child leaves her at the gate on four walks of five, runs from her mew twice, or calls her annoying; or the younger player is upset when she fails. Then keep "Mochi follows and finds things" as a pleasure and drop the lessons. |
| **2** | Both finish the Hayloft within two walks, with silent help no higher than the first level; at least one goes to the Farm *because* of her and says so; someone goes to look at the shelf. | Both stall for a minute at the same landing: that hazard is wrong, not the child. | Tumbles bring frustration, nobody mentions it the next day, and nobody tries for the gold rim. Then keep floating lessons and drop Firsts. |
| **3** | The statues and wave rhythms are read without a word by both; a child chooses a place for Mochi's sake at least twice in a week. | The younger player needs the top level of help on both Firsts: lengthen every tell, and shorten the kitten's lag. | After three lessons, neither child's answer to "what will you do next?" has Mochi in it for two weeks running. Then finish what is built as a small thing and build no more lessons. |
| **4** | In a session together, both cats show her and nobody says "that was mine". | One child always shows and the other drifts away: give the caller more to do. | They leave her at the gate whenever they play together. |
| **5 and 6** | They ask when the next lesson is; they want to play as Mochi. | | The third First of a kind is played without interest: build one more and go to the ending. |

The one number to watch across all of it is **the greeting**: on what share of walks alone, where she could come, did
the child ask her to? An arc the child has to be reminded of is not working.

---

## 7. Owner decisions

1. **Is Mochi Grows Up the arc to build for newcomers?** *Recommendation: yes, slice 1 only for now, behind a switch,
   judged by watching.* The Sea-Cat's Map is worth keeping as a later season for new saves, once more trials exist.
2. **Build slice 1 during the freeze, or after it?** It adds no place and no decoration, but it is new building, and the
   review's first move is to watch what is already there. *Recommendation: after the first watched plays of the Long Dry
   have happened, or in parallel only if it stays behind its switch and takes no watching time from them.*
3. **Save change A:** one new story record, `mochi`, in the existing shape. *Recommendation: yes.* Needed before slice 1
   merges.
4. **Save change B (later):** Mochi becomes a cat she owns, with a starting profile worked out from how she was raised.
   *Recommendation: yes in principle; approve it when the Big Day slice is specified.*
5. **May Mochi run on walks together and on the couch?** She is drawn on each device only and nothing is sent, but it is
   an exception to "stories run alone". *Recommendation: yes, from the "Together" slice; slice 1 alone only.* On an
   online walk each child would see her own kitten and not the other's.
6. **Are a First's hazards and tumbles allowed?** The skill-trials spec says no falls or hazards outside a trial.
   *Recommendation: treat a First as a trial for this purpose, with the same rules: only inside it, a soft tumble,
   "again" at once, nothing lost, silent help. Only the kitten tumbles.*
7. **May the four places with no story (Farm, Park, Seaside, Greenhouse) take Mochi's Firsts as their story?**
   *Recommendation: yes.* It keeps "one story per place" without building four more tales.
8. **Which spine does the public home screen show?** The review proposes clan rank as the one ladder (its decision 3).
   For a player who has never heard of clans, I would show Mochi's collar in that place in the everyday word set, and
   keep rank as the spine for the family's word set. Both are small pictures in the same spot. *Recommendation: decide
   after slice 1 has been watched, not before.*
9. **A byte budget:** a ceiling for a companion chunk (*recommendation: 30 kB*), start-up growth of up to about 0.5 kB
   per slice recorded with its reason, and the review's shared guidance chunk (its decision 5), which this arc would use
   too.
10. **Her name.** She is Mochi in the game today and no text is saved. *Recommendation: she stays Mochi. A pick from a
    short fixed list of names could come with the Big Day, when she becomes the child's own cat.*
11. **A gold rim for a clean First** (the review's decision 9 on ribbons). *Recommendation: yes, shown only on her own
    collar, never set beside the other player's.*
12. **For saves that exist:** on a save where Mochi is already home, the arc begins at "Come on, then" on the next
    walk. Nothing is taken away, and the old "my kitten ran off" neighbour quest stays as it is. *Recommendation: yes.*
13. **Home by way of the den after a First.** It makes home the end of a walk, and it adds a few seconds before the walk
    card. *Recommendation: yes, after a First only; watch whether they skip it.*
14. **A daily wish** (a real-calendar rhythm, as in the review's decision 11). *Recommendation: only after three lessons
    have held.*
15. **Playing as Mochi earlier, as the second player on the couch.** Tempting, and unproven. *Recommendation: try it
    once by hand when she has three lessons, and decide from what the two players do.*
