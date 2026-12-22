Secret Garden beauty pass: big plants

**What changed (round two, third try).** The kit trees (apple trees with small apples, quince, lime/ash, poplars) are as HQ approved. New here: they load in their own lazy stage (`lazyTrees` in `garden.js` imports `gardentrees.js` on demand, so the kit code and the trees leave the Garden's own chunk). Garden place: 44.3 -> 19.3 kB gzipped (limit 40, none raised). Start-up 635.5 kB (limit 720). `world.treesReady` settles when the trees are in; they join the scene a moment after the world is built. Merged origin/main (water and weather pass): conflicts in garden.js and its test kept both sides. origin/main did not hold the first round at fetch time, so there was nothing to revert.

**Triangles:** scene 20,536 (main) -> 26,954 = 6,418 net, both rounds counted (crowns, trunks, apples), 3 instanced draws. This is above the 5,000 big-plants budget; the test cap for the trees is 9,200 including the old trees removed. Said plainly, for HQ to judge.

**Checks:** secretgarden, walkthrough, solidprops, budget, editions, mapframe, silhouette tests pass; typecheck, nia, anycheck, filesize, cycles, fnlength, lint pass; build + headroom OK. Full suite left to GitHub. Baselines untouched.

**Pictures:** tools/verify/garden-big-plants-r2-r2-pics/before and /after (same names; arrive, path-east/north/orchard/south/gate, close, close-cat, close-east, wide, below; phone 390x844 only for close and arrive, after only).

**Still weak:** no before phone pictures; the trees appear a moment after the world loads (not seen in a real browser).
