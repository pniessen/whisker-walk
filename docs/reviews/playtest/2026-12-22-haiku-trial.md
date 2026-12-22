# Play-test trial: Haiku as the newcomer, Granite Valley, 2026-12-22

Can Haiku play the careful and the impatient newcomer as usefully as Sonnet, at about a third of the cost? Same game
(`playtest-newworlds-opus`, no fix merged), same players' instructions, same judge, no hints. Eight runs: Granite Valley's story
and the jobs snack, fish and hay, each with both players, `--model haiku`, two at a time. No control runs (Sonnet's report has them).
The only code change: `scripts/playtest/batch.mjs` now passes `--model` on to `run.mjs` (default still sonnet).
Sonnet's side is `2026-12-22-new-worlds.md`; its run folders (`playtest-out/newworlds-2026-12-22/`) were not committed and are not
on this machine, so Sonnet's action counts per run and its token counts **cannot be given** (the report only gives results).
Pictures: `pictures/2026-12-22-haiku-<name>.jpg`, beside this file.

**Model check:** every run's `player.ndjson` names `claude-haiku-5-5` (313 lines in the first one, no other model), and each
`result.json` usage block says `claude-haiku-5-5`.

## 1. Results side by side

"finished with help": the judge moved the player on at a barrier. "step N": the step the run ended at (as in Sonnet's report).
Haiku's actions are the player's own tool calls.

| Item | Player | Sonnet | Haiku |
|---|---|---|---|
| story | careful | not finished (step 2, hay) | not finished (step 2, hay), 111 actions, 11.8 min |
| story | impatient | not finished (step 4), gave up 3 times | not finished (**step 2**), gave up once, 127 actions, 11.0 min |
| snack | careful | finished with help | finished with help, 128 actions, 11.4 min |
| snack | impatient | finished with help | finished with help, 109 actions, 9.4 min |
| fish | careful | not finished (step 5) | not finished (step 5), 160 actions (the cap), 13.9 min |
| fish | impatient | finished with help | finished with help, gave up once, 160 actions, 11.8 min |
| hay | careful | finished with help | finished with help, 125 actions, 11.8 min |
| hay | impatient | **finished** (no help) | finished with help, gave up once, 130 actions, 9.8 min |

Same result in 6 of 8 items; both differences are Haiku doing worse (the impatient story ended two steps earlier; the impatient
hay needed the judge, where Sonnet did not). Haiku never did better. Where it was "finished with help", the judge moved it on at
2 to 4 steps of every job (barriers at 0 find, 1 listen, 2 follow/sneak, 4 carry), so its "finish" says less than Sonnet's.

## 2. Unclear steps in Granite Valley (Sonnet's list, items 4 to 6 and the small one)

**Also found by Haiku**
- **4, story and Snack Safe job at the same locker.** Both story runs reached step 2 with the job's box on top ("A pika ran off
  with the locker's jar. Follow it") and "Press E to pick up the jar" while the story wanted hay: careful followed the Ramen/bridge
  area for 35 actions, impatient chased the cats and gave up. Picture `haiku-granite-jar-prompt` (the jar prompt, no jar in
  sight). Same cause as Sonnet's.
- **6, the fish rings are hard to find.** Both fish runs spent 26 and 18 actions on "walk up to each ring" ("The splash might be the
  rings or the trout", "no new animals or rings"). Picture `haiku-granite-fish-lost`: the pool is out of view and the cat walks away
  from it, which is the "rings are faint from the bank" finding in another form.

**Missed by Haiku**
- **5, E works the pump instead of picking up the jar.** Never hit: no Haiku run got to the jar by the Nap Puffer with a free E
  (the word "pump" appears only inside the name Pumpkin).
- **The latch prompt without "E —".** Not remarked on (Haiku reads the box, not the prompt wording).

**New, and real (small)**
- **The hay carry prompt says "E — put the seed bag down"** while the step says "put the hay in the pikas' box"
  (hay impatient, step 4; the cat is plainly holding the bag). A label that does not match the step's words; not in Sonnet's list.
  I did not keep the picture (82 kB, over the limit); it is `playtest-out/.../granite-hay/impatient/look-132.jpg` on the run machine only.
  One run saw it, so call it "worth a look".
- Picture `haiku-granite-basket-near`: on fish step 5 the basket and its "Press E to pick up the basket" prompt were right
  beside the cat, and Haiku walked off anyway. That is Haiku not reading the prompt, not a game problem (Sonnet's #6 area is the rings).

**Only Haiku playing badly**
- Story impatient pressed against a cliff or locker wall for many actions, then gave up (`haiku-granite-wall`; the prompt "Press E to
  pick up the jar" is up, the jar nowhere). Its camera got stuck, it said, and its "gave up" lines are the kind Sonnet's 10 give-ups were.
- Hay impatient gave up at the sneak step because "nothing picked up the hay" and "the bird keeps sitting on it"; two actions later
  the picture shows it carrying the bag. It misread the screen (the pickup had happened).
- Fish careful and impatient: repeats ("keep exploring toward the rings"), walks past the pool, and the impatient one stopped on a
  wrong belief that all errands were done.
- Both players' runs ran to the action cap in fish (160); Haiku repeats the same short holds more than Sonnet's notes suggest.
- Haiku found no unclear step that Sonnet's runs had not; its extra "confusion" is mostly its own.

## 3. Tokens per run

Haiku's usage (from each `result.json`), per run: input about 14 to 22k (mean 16.7k), output 43 to 76k (mean 55k), cache reads
3.0 to 5.4M (mean 4.1M), cache writes 0.24 to 0.37M (mean 0.30M). Cost as the CLI reports it: **$0.10 to $0.17 a run, $1.04 for the
eight** (mean $0.13).

| Run | Input | Output | Cache read | Cache write | Cost |
|---|---|---|---|---|---|
| story careful | 14.5k | 53.0k | 3.66M | 0.26M | $0.117 |
| story impatient | 16.1k | 45.1k | 3.50M | 0.27M | $0.114 |
| snack careful | 14.5k | 58.1k | 4.32M | 0.30M | $0.133 |
| snack impatient | 14.4k | 42.6k | 2.98M | 0.24M | $0.101 |
| fish careful | 21.7k | 76.0k | 5.39M | 0.37M | $0.169 |
| fish impatient | 21.4k | 61.3k | 4.45M | 0.35M | $0.148 |
| hay careful | 14.6k | 59.8k | 4.17M | 0.29M | $0.132 |
| hay impatient | 16.1k | 47.8k | 3.99M | 0.28M | $0.122 |

Sonnet's: **not available** (its run folders are gone), so "a third of the cost" is not checked here. Haiku's runs were not
shorter in actions (109 to 160, same caps), so any saving is price per token, not fewer tokens.

## 4. Verdict

**Neither**, for now: Haiku matched Sonnet's results in 6 of 8 runs but only by being as lost as Sonnet; it found 2 of Sonnet's 3
Granite findings, missed the third, was worse on both impatient runs that differed, and its extra "unclear" steps are its own
misreading. If one must be cheaper, the careful player is the safer one to try (it matched Sonnet in all four items).

## Notes
- Eight runs, one each: a pass or fail is weak evidence. Haiku and Sonnet both ran against `playtest-newworlds-opus`.
- Recordings stay in `playtest-out/haiku-round/` in the worktree (not committed; I delete it after the commit).
