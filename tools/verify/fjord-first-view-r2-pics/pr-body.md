Fjord Harbour beauty pass: first view

Second round. HQ found the reed beds (a few wide bent planks) and the flower heads (loose diamonds) poor. All of them are taken out; src/world/fjordfirst.js is deleted. The varied shore stones from round one stay (sizes 0.6 to 1.3 m, flatness varied, sunk into the shore).

What changed against main: only the shore stones in `drawScatter` (fjordstageb.js). Nothing added: 0 new triangles, 0 new draw calls (the arrival view is 57 draw calls and 44,286 triangles both before and after). The fjord triangle ceiling goes back to 23,700 (round one had raised it to 25,000 only for the reeds); fjord.json and the solidsoft fixture are as on main.

Biggest things in the arrival view (rough share of the picture): water 25%, cliff walls and falls 20%, lawns and path 30%, jetty 8%, trees 5%. The pass touches none of these big things; HQ asked for the plants out and the stones kept.

Brightness: the only pixels that differ are the stones; scripts/brightness could not be run here (python is refused on this machine), so the 0-over-2% print is NOT included. Looked at by eye: arrival and village-east are as bright as before.

What I saw and changed (one line a round):
1. Round 1: reeds and flowers added; HQ refused them.
2. Round 2: removed all reeds and flower heads; compared arrival before/after: the stone row now has big and small, flat and round stones instead of one row of the same stone.

Pictures (gitignored): tools/verify/fjord-first-view-r2-pics/before and /after, arrival, village-west, village-east, close-lane, shelf-foot (1280x800). The cat is in every picture.

Still weak: the shore is still bare apart from the stones; the water's edge would need the shared plant kit for dense clumps, which HQ has not asked for yet. Full suite left to GitHub.
