# Review: docs/android-check-for-owner.md (2026-12-18)

First review of the owner's ten-minute Android phone check. Docs only. There is no `android/` folder in the repo: the page
tests the **web edition** in Chrome (`docs/superpowers/specs/2026-11-28-android-design.md`, option a), and nothing here claims an Android shell.

| # | The page says | The code does | Where | Verdict |
|---|---|---|---|---|
| Addr | Two addresses (line 5) | `pniessen.github.io/whisker-walk/` is in README and RELEASING (smoke step). whiskerwalk.org appears only in mail addresses and notes; no CNAME or custom-domain file | README.md:8, docs/RELEASING.md:121 | **Fixed**: said "once it is live", now says it is not live |
| H1 | Open in Chrome | Plain web page | n/a | OK |
| H2 | Three dots | Chrome UI, not ours | n/a | OK (not checkable here) |
| H3 | Install app | Manifest is installable: `display: standalone`, `start_url: "."`, `scope`, `id`, 192 and 512 PNG icons plus SVG | public/manifest.webmanifest:4,6,10-34 | OK |
| H4 | Cat-face icon on Home screen | Icons exist; the page cannot prove the picture is a cat face | public/icon*.png, icon.svg | OK (the owner's eyes decide) |
| H5 | Is the icon cut off by the mask? | A separate maskable icon is declared, so Android uses it | manifest:29-34, public/icon-maskable-512.png | OK, a real question |
| 1 | Chrome version, `chrome://gpu` | Chrome's own pages | n/a | OK |
| 2 | Walk the Neighborhood, touch controls, sound after first tap | Neighborhood is on for android; touch is the default on coarse pointers | features/editions.json:4, src/main.js:~160 | OK |
| 3 | `?perf` shows fps and cpu | `?perf` turns the readout on for the page load, never saved | src/main.js:162,294 | OK |
| 3b | `?rung=2&perf`, `?rung=4&perf`; "note which rung Auto picked" | `?rung=N` is real (0 up to the bare rung), but it **forces** the rung, and the readout says "forced rung ... (?rung)", so Auto picks nothing there | src/render/quality.js:358, src/ui/perfhud.js:49-55 | **Fixed**: Auto's rung is read on plain `?perf`; the `?rung` runs are labelled as forced |
| 4a | Home screen icon opens fullscreen, no address bar | `standalone` display | manifest:6 | OK |
| 4b | Airplane mode, close, reopen: does it start? | Navigations are network-first, falling back to the cached shell (index.html); every file of a build is cached on install | public/sw.js:279-300, :30-33 | OK, but **fixed**: the first run must be online and given a minute to cache, or a "failure" is only an unfilled cache |
| 4c | Walk into Farm and House offline | Places load on demand as files; the SW precaches all of a build's `assets/` | sw.js:30-33,39-42 | OK |
| 5 | Rotate, shade, switch app | `orientation: any`; runtime behaviour is the owner's to observe | manifest:7 | OK |
| 6 | "Menu, Save: note the cloud code" | There is no "Save" in Menu. The Menu tile is "Use my cat on another device" (menu.myCat), opening the sheet with a **Save cat** button; the four-word cat code shows once saved | src/clanphrases.js:496, src/ui/dressingroom.js:42,54, src/ui/catloginwords.js:9, catlogin.js:135-146 | **Fixed**: wording and "cat code" |
| 6b | Force-stop and reopen: cat still there | Saves live in the browser's storage; `storage.persist()` is asked for | src/savekeep.js:14-31 | OK |
| 7a | Bluetooth pad: press a button, walk with the stick | Standard-layout buttons and left stick are mapped (A pounce, B meow, X interact, Y photo, L1/R1 zoom, Start pause); Chrome Android shows a pad after a first button press | src/gamepadinput.js:9-18, src/gamepad.js | OK |
| 7b | "open the map" | No pad button opens the map. Start pauses. The map is under Menu, Change place, reached with the pad's menu navigation | src/gamepadinput.js:9-16, src/gamepadnav.js:111-114 | **Fixed** |

Not checked (stays as written): "Android 9 or newer" (no minimum is in the code), and what the icon looks like.
