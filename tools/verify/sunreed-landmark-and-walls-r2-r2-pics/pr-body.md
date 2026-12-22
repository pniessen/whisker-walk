Sunreed beauty pass: landmark and walls

Second round. The approved look stays; one clash is solved: the six market stalls now wear the first view's striped cloth with pointed edges, and this pass's own plain cloth is gone.

**What changed (round two, on top of round one)**
- `sunreedbuilt.js`: the rebuilt stalls no longer draw their own sagging cloth and valance (about 300 triangles fewer). The poles, rails, counters, goods, granaries, wall and Sphinx are as in round one. The rails' tops now sit 4 cm under the striped cloth (cloth 2.02 m up, tilted 0.12), and the posts end just under it: no second cloth, no gap, no rail poking through.
- `sunreedstageb.js` (merge of origin/main): keeps first view's `drawStallCloth`, which is not marked "old", so it stays when the life rebuilds the rest.
- Test row in `test/sunreed.contract.test.js`: "one cloth for each stall" (rays down through five points of every stall, on HIGH and LOW: exactly one cloth, resting on its rail within 10 cm, none through it) plus a source check that the built stalls hold no cloth.
- Earlier in this round (already on the branch): the Sphinx chest closed and the neck sunk into the body.

**Biggest things in the three path views (before, rough share of the picture)**: sky and haze 30%, sand and grass ground 28%, date palms 17%, market stalls 12% (cloths 6%), clay stores / Sphinx / wall 5%.

**Pictures** (full paths, before and after with the same names, 1280x800):
tools/verify/sunreed-landmark-and-walls-r2-r2-pics/before|after/ : market-in, stall-cat (the cat in view), stall-close, stall-side, stores, sphinx-front, sphinx-north, sphinx-south, sphinx-below, sphinx (before has the same set).

**What I saw and changed**
1. Rails first rose 4 cm into the striped cloth and showed as brown streaks on it: lowered the rails and posts 4 cm; picture taken again, clean.
2. Market-in, stall close-up, stores, Sphinx from front and below: looked at, nothing floating, chest closed, one cloth per stall.

**Triangles and draw calls**: the two merged built meshes stay at 2 draw calls; the stalls cost about 300 triangles less than in round one. Start-up unchanged. Baselines untouched (typecheck 0, nia 8498, any 564, unchanged).

**Tests**: sunreed contract test 57 passed; mapframe, editions, budget, newworld.smoke, solidprops, silhouette passed; typecheck, nia, anycheck, filesize, cycles, fnlength, lint, build and headroom green. Full suite left to GitHub.

**Still weak**: the rails are plain thin boxes under the cloth; the stall's tilt differs slightly from the old built one (flatter, to match the first view).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
