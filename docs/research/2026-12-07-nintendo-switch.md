# A Nintendo Switch edition of Whisker Walk: research (2026-12-07)

Research only. No code changed. Method: web search and page fetches (December 2026), plus measurements of this
repository and of the Swift edition (`../whisker-walk-native`). Numbered references like [3] point to the source list at
the end. Where a source is a blog, a forum or a second-hand report, the text says so. Nintendo keeps most platform
details (dev kit prices, the certification checklist, the SDK) behind its developer NDA, so some answers here can only be
settled by registering.

## Summary

Whisker Walk cannot go to the Switch as it is. Nintendo offers no browser engine or JavaScript runtime to games, so the
three.js code cannot run there. A Switch edition would be a **rebuild in a console engine** (Godot or Unity are the
realistic choices). Our game rules, stories, word tables and the cat and world shapes carry over as *design and baked
assets*, but none of the code runs as it is. That is less bad than it sounds: the Swift edition reached near-full parity
in about a week of AI-assisted work, using exporters that turn our procedurally built places into data files. The
same exporters would feed a Switch engine. The realistic target is the **Switch 2**: the original Switch's graphics are
about as weak as the old iPad that already struggles, and Nintendo is now putting its attention on Switch 2. The hard
parts are not technical. Dev kits for Switch 2 are hard to get, the certification rules are under NDA, children's online
features bring in Nintendo's account and parental-control rules plus COPPA, and the Clan words point at a book series whose
official game is also coming to the Switch.

**Recommendation: not now as a full project.** Do two cheap things first. (1) The owner registers on the Nintendo
Developer Portal and applies for Switch 2 access. It costs nothing, the wait is the longest part of the whole effort, and
registering is the only way to learn the dev kit price and the certification rules. (2) Only if the owner wants to go on: a
one-to-two-week **Godot prototype of one place** (City Park), built from the Swift edition's exporters, run on a Mac or
PC. A full port makes sense after the game has launched publicly on the web or iOS and its content has settled. Plan it
as **offline-only, everyday words only, with two-player play on one console**, and no Supabase in the Switch edition.

### Owner decisions (three, none urgent)

| # | Decision | Recommended answer |
|---|---|---|
| **D1** | Is a paid Switch release a real goal (yes, later, or no)? | "Later": register now, decide on a port after the public web or iOS launch. |
| **D2** | Register on the Nintendo Developer Portal yourself, now? (It needs an adult to accept the NDA and terms; an AI session must not accept agreements.) | Yes, as an individual today. Set up an LLC before signing a publishing agreement (see D2 notes in section 4). |
| **D3** | Approve a 1-2 week Godot prototype of City Park (desktop only, no Nintendo tools)? | Only after D1 is "yes" or "later", and when there is spare builder capacity. |

Defaults the owner can overrule but does not need to decide now: Switch 2 only; Godot first, with Unity as the fallback;
offline-only at launch; everyday words only; Nintendo NDA material never goes into this public repository.

---

## 1. Getting access

| Question | Answer | Confidence |
|---|---|---|
| Who can register? | Anyone of legal age. Nintendo's FAQ says minors cannot register, no prior experience is needed, you don't need to be a company, and a home office is fine [1]. The form has an "Individual" option for one-person businesses. An individual account cannot add other users [2]. | Nintendo's own pages |
| Cost to register | Free: "Registering for the portal and downloading the tools is completely free" [1]. | Nintendo |
| NDA | Yes. After registering you sign in and accept a Non-Disclosure Agreement and Terms of Service. Switch information needs **a separate application** after that [3]. | Nintendo |
| Dev kit price | Not public: it is shown only inside the portal [1]. The only public figure is about ¥50,000 (about $450) for a Switch 1 kit in 2017 [4]. One 2026 blog says Switch 2 kit pricing is under NDA and delivery takes 3 to 6 weeks [5]. | Weak for Switch 2 |
| Switch 2 kit availability | Gated and slow. Developers described kits as "like hen's teeth" for months after launch. Nintendo seems to favour games that need the extra power [6]. One report says only about 5% of indies had kits four months after launch [7]. As of March 2026, approval *to ship* on Switch 2 was also described as cautious [7]. | Press reports, consistent |
| Switch 1 | Still gets new games in 2026, and Switch 1 games run on Switch 2 [8]. Whether new Switch 1 kits are still sold could not be confirmed (one forum comment says not) [4]. | Mixed |

**Which target is realistic now: Switch 2.** Three reasons:

- **Performance.** Section 3 shows the original Switch would need a cut-down "lite" edition.
- **Nintendo's attention.** That is where it is now, and a Switch 2 game reaches every Switch 2 owner.
- **The kit application.** Nintendo seems to prioritise games that need the power, and our open places with
  shadows, grass and water are a fair case for that.

The risk is the gate itself: a gentle children's walking game may not be first in line.

**An NDA rule for us.** This repository is public. Anything learned under Nintendo's NDA (SDK documentation, the
certification checklist, the kit price, forum answers) must never be committed here or published on the site. It would go
in a private repository and the encrypted secrets store.

## 2. Technology paths

### Can a WebGL / three.js game run on Switch at all?

**No, not as a licensed release.**

- Nintendo had an HTML5 framework on Wii U, but has none on Switch. Construct's developers state that Nintendo doesn't
  support HTML5 games on Switch [9].
- In a 2025 PlayCanvas forum thread, the conclusion was that a commercial release means turning the game into a native
  program built with the Switch SDK. Consoles avoid shipping a browser for security reasons [10].
- The JavaScript-on-Switch projects that do exist are **homebrew**: nx.js (QuickJS), Brewser (V8 plus WebGL2) and
  NetSurf. They need a modded console and cannot be sold on the eShop [11][12].
- A vendor sells QuickJS-based console runtimes, but only for RPG Maker and Ren'Py (2D, no WebGL) [13].
- Babylon Native, which runs Babylon.js scripts natively, lists no console target [14].

The routes other web games have taken to Switch were rewrites:

- Vampire Survivors went from Phaser to Unity [10].
- CrossCode went from JavaScript to Haxe and then C++ through the Kha framework [10].
- Construct games were ported by porting houses, which rewrote the player code [9].

### What share of Whisker Walk is portable?

Measured in this repository (`src/`, 1,569 JavaScript files, about 317,000 lines):

| Part | Size | How it moves to a console engine |
|---|---|---|
| Files that import three.js (world building, cat model, rendering, effects) | 477 files, about 170,000 lines (about 54%) | **Not as code.** The places and the cat are built in code. The Swift edition's exporters (`Tools/export-*.html`, 368 asset files) already bake them into mesh and placement data. A Switch engine imports the same data (as glTF or JSON), so the *shapes* carry over, but the shaders, water, grass, sky, shadows and quality ladder are rewritten. |
| UI code that touches the page (`document`, `innerHTML`) | about 43,000 lines (about 13%) | **Rewritten.** HTML and CSS do not exist on Switch. The TV mode (`src/tv/`) and the pad navigation (`src/gamepad*.js`) are a ready design for a controller-first UI. |
| Everything else: rules, progression and the save sanitizer, stories, jobs, errands, skills, word tables, seeded RNG | about 105,000 lines (about 33%) | **Translated, not run.** It is pure logic, so it is the easiest to translate (to GDScript, C# or C++). The Vitest suites give the expected answers to check the translation against. |
| Platform code: Supabase, iOS shell, Board edition, service worker | small | **Replaced** by Nintendo SDK saves, users, controllers and errors. |

So almost **0% of the code runs unchanged**, but about **80% of the game carries over as design, data and baked
assets**. The rest (renderer, UI, platform) is new work.

### The options

| Path | Runs our JS? | Switch 1 / Switch 2 | Money | Fit for this codebase |
|---|---|---|---|---|
| **Web wrapper / browser runtime** | It would | Not offered; homebrew only | n/a | **Not possible** for a licensed release [9][10][11]. |
| **Godot 4** with the console port (W4 Consoles, now donated to the Godot Foundation) | No: GDScript or C# (C# in beta on consoles [15]) | W4 had a **Switch 2 beta** from October 2025 [16]. On 2026-12-04 W4 gave the port to the Godot Foundation: **free from 2027**, open source (MIT) where it can be, and only for licensed console developers. Its Switch support was "still in development" at the hand-over [17]. | Engine $0. The port was $800+/year before [16]; free from 2027 [17]. | **Good.** A light open engine, a small build, and no seat fees. It suits stylised procedural art and runs on Mac, PC and mobile for the prototype. Risk: console tooling is mid-transition. |
| **Unity 6** | No: C# | Mature Switch 1 and **Switch 2** support for approved Nintendo developers [18] | **Unity Pro needed for console builds: from $2,310 per seat per year**, unless the platform holder provides a licence key [19]. | **Good and the most proven** small-indie route to Switch (Vampire Survivors). The fallback if Godot's Switch 2 port is late. |
| **Unreal Engine 5** | No: C++ or Blueprints | Switch 2 supported [20] | Free to start; royalty above a revenue threshold | **Poor.** Heavy for a stylised kids' game, with long builds and a big learning curve. |
| **Native C++ on the NintendoSDK** | No | Both | $0 beyond the kit | **Poor.** We would write our own renderer, UI and tools. The most work of any path. |
| **Defold** | No: Lua | Switch 1 free with Nintendo approval; Switch 2 not confirmed [21] | $0 | **Poor for 3D.** It is mostly a 2D engine. |
| **Swift + RealityKit edition** | n/a | **No.** RealityKit is Apple-only, and there is no supported Swift toolchain for Switch. | n/a | **The code does not help, but the pipeline does.** Its exporters, its parity checklist (`docs/PARITY-STATUS.md`) and its record of what a rewrite takes are the best head start we have. |

**Choice: Godot first, Unity as the fallback.** Godot costs nothing and its console tools become free in 2027. That fits
a prototype now and a port later. If a Switch 2 kit arrives before the Foundation's Switch support is ready, Unity Pro
(about $2,300 a year) is the safe, proven route. Both read the same exported assets, so the prototype's asset work is
not lost if the engine changes.

## 3. Performance

### The hardware

| | Switch 1 | Switch 2 | Our reference: older iPad (iPad 7) |
|---|---|---|---|
| GPU | Tegra X1 (Maxwell): 768 MHz docked, 307-460 MHz handheld [22] | Custom Ampere T239, 1,536 CUDA cores: about 3.1 TFLOPS docked (1,007 MHz), about 1.7 handheld (561 MHz) [23][24]. About 10x Switch 1 per Nvidia [25]. | GPU-bound at about 40 ms a frame in the Gorge |
| Memory for games | about 3.2 GB of 4 GB, 25.6 GB/s [22] | about 9 GB of 12 GB, 102 GB/s docked, 68 handheld [23] | — |
| Screen | 720p handheld, 1080p docked | 1080p handheld; up to 4K docked [24] | — |

### Our scenes

Today's numbers come from `test/fixtures/area-budgets.json` and the owner's perf readings:

- **Budget ceilings.** Up to 600 meshes, 500 shadow casters and 90,000 triangles a place (the Docks). Most places sit at
  450 meshes, 380 casters and 70,000 triangles.
- **Desktop (Docks, High).** 1,184 draw calls and 134,600 triangles at 120 fps.
- **iPhone (Neighborhood, High).** 297 draws, 217 of them (73%) in the shadow pass.
- **Old iPad (Gorge, lowest rung).** 58 to 139 draws and 67,000 to 83,000 triangles. The CPU takes 6.5 to 9.5 ms and
  the GPU wait 29 to 35 ms, already at 0.75 pixel ratio. So it is **limited by pixels (fill rate), not by draw calls or
  game logic**.

### What that means

- **Switch 2: fine with modest work.** A few hundred to about a thousand draws and under 150,000 triangles are small for
  a native engine. Draw calls on a native API cost far less than WebGL calls through a browser. Target 1080p/60 docked
  and dynamic-resolution 60 fps handheld, which a 2026 developer blog calls the indie baseline [5]. Expected work:
  - merge the Docks' unmerged props, as already planned for the iPhone;
  - fewer shadow casters, or baked shadows for static props, since the shadow pass is most of the draws;
  - check grass and water overdraw in handheld mode.

  Memory is no concern: the Swift edition's full asset set is about 293 MB.
- **Switch 1: a "lite" edition.** Its GPU is in the same class as the iPad that already runs at about 40 ms. It would
  need 30 fps and dynamic 540p-720p handheld, real-time shadows only on the cat and a few props, about half the grass,
  simpler water and sky, and possibly smaller places. That is extra design and testing for an older console.
  **Not recommended.**

## 4. Publishing

| Item | What we found |
|---|---|
| **Steps** | Register, accept the NDA, apply for Switch access, build, then sign a **publishing agreement**, get an **age rating**, submit for Nintendo's review, and send eShop materials [3]. |
| **Certification ("Lotcheck")** | The checklist is under NDA. Nintendo's review checks that the game "can be safely played and meets production standards" [3]. Developers report that testers focus on clean start-up, no slowdowns, and correct suspend and resume. Blocking bugs force a resubmission, and tests repeat the same way each time [26][27]. A 2026 blog budgets **3 to 6 weeks** for certification cycles [5]. |
| **Age rating** | **IARC is free for digital-only titles** on the eShop [1]. One questionnaire gives ESRB, PEGI, USK and the others. A physical release needs separate (paid) ratings. Expect E / PEGI 3 or 7: there is mild cartoon "fighting" (clan and border fights) and nothing else. |
| **eShop listing** | You set the price, date and content [1]. Send screenshots, trailer and descriptions [3]. Since 2025 the eShop charts rank by revenue, not copies sold, which buries cheap indie games [28]. |
| **Fees and split** | No listing fee found. Nintendo takes about **30% of digital sales** [28][5]. A 2026 blog says payouts are monthly with a 30-45 day lag [5]. |
| **Do we need a publisher?** | **No.** Nintendo's portal is its one developer programme and supports self-publishing [1]. A publisher or porting house can do certification and marketing for a share of revenue. Not needed for a small digital release. |
| **Company?** | Nintendo says a company is not required [1]. A porting-industry article says console contracts in practice want a registered company (LLC), with a setup cost of $500-1,500 plus accounting [29]. An LLC also limits personal liability for a children's product, so it is worth having before the publishing agreement (D2). |

## 5. Online features and privacy

| Question | Answer |
|---|---|
| **Saves** | The SDK has local save data. **Save Data Cloud** backs saves up for players with a paid Nintendo Switch Online membership, and a game can opt out [30][31]. |
| **Online play** | Many games need a **Nintendo Switch Online membership** for online play; some free-to-play games do not [32]. The exact rule for a paid game with a co-op room is under NDA. |
| **Our own backend (Supabase)** | Technically allowed: big third-party games run their own servers and accounts. But it brings in Nintendo Account sharing rules: a child's account data goes to a third party only with the parent's approval [33]. The game must honour the **"Free Communication with Others"** parental control, which also covers sharing user-made content. Young-child presets switch it off [34]. |
| **COPPA** | The amended COPPA Rule took full effect on **22 April 2026** [35]. A child-directed online service that collects personal information (persistent identifiers count) must get verifiable parental consent and meet the new data-retention and security duties. Our web edition already lives under this. A Switch edition that talks to Supabase would too, with Nintendo's rules on top. |
| **GDPR-K / UK Children's Code** | Same direction for European players: data minimisation, high privacy by default, and parental consent under 13 to 16 depending on the country. |

**Recommendation: ship the Switch edition offline-only.**

- Saves stay on the console, with Nintendo's Save Data Cloud for families who have it.
- No Supabase, no co-walk rooms, no friends list and no chat.
- Replace co-walk with **two players on one console** (two Joy-Cons). The web game already has couch play (`src/coop/`) and the Swift
  edition has it too, and it is the natural Switch way to play together.

This keeps us from collecting any child's personal information on Switch, which leaves COPPA and GDPR-K out of that
edition. It also removes the online parts of certification and the membership question. Online co-walk can come later
through Nintendo's own networking, if it is wanted.

## 6. IP: the Clan words

- The Clan word set comes from the *Warriors* ("Warrior Cats") books. The licence holder is the Coolabi Group, and the
  books are published by HarperCollins [36][37].
- **The first official Warrior Cats video game**, *Warrior Cats: Clans of the Forest* (TRAILMARK Games with Coolabi), was
  announced in August 2026 for PC, PlayStation, Xbox, **Switch and Switch 2**, for a fall 2026 window [37][38].
- So the licence holder is actively selling on the same store, to the same audience, a cat-clan game. A paid Switch
  game with the series' words would be an easy complaint to make, and Nintendo can pull a listing on a rights complaint.

Plain advice, not legal advice:

- **The Switch edition ships with the everyday word set only.** No encrypted "on" vault, no family-code unlock.
- Leave out the list of book character names (`DENIED_NAMES`) and any comment that names the series.
- Keep "Warrior", "Warriors" and anything close to the books' clan names out of the title, store text and art.
- Generic words on their own ("clan", "loner") are not the problem. The recognisable combination is.
- A short review of the final word list and store page by an IP lawyer (a small fixed fee) is worth it before
  submission.

The web edition's existing plan (option C: series words encrypted behind a family code) is unaffected.

## 7. Effort and cost

### What the Swift edition tells us

The Swift edition grew from a first slice on 2026-11-30 to near-full parity (23 places, stories, jobs, skills, saves, pad
and TV input) by 2026-12-05. That is about 148,000 lines of Swift in about 1,340 commits, AI-assisted (its README and git
history). Translating code at that pace is proven. That edition never had to deal with these Switch-only costs:

- a console SDK under NDA;
- certification;
- a GPU budget set by a handheld;
- a UI built for controllers from scratch;
- an eShop release.

### Phases

| Phase | What | AI-assisted solo (owner plus agents) | Small team (2-3 experienced developers) |
|---|---|---|---|
| 0. Paperwork | Portal registration, Switch 2 application, NDA, LLC, kit order | Owner: a few hours; **calendar 1-3 months** (kit approval and delivery) | same |
| 1. Prototype | City Park in Godot from exported assets: cat, walk, camera, pad, one job, saves. Desktop first, then on the kit. | 1-2 weeks | 1 person-month |
| 2. Full port | All places, stories, jobs, skills, shop, dressing room, controller-first UI, two-player couch play | 2-4 months calendar (the owner's review and play-testing is the limit) | 6-9 person-months |
| 3. Switch integration | Users and saves, suspend and resume, docked/handheld switching, controller applet, error screens, performance pass on the kit | 1-2 months | 2-3 person-months |
| 4. Certification and launch | Lotcheck cycles, IARC rating, eShop page and trailer | 1-2 months calendar | 1-2 person-months |
| **Total** | | **about 5-9 months calendar** | **about 10-15 person-months** (4-6 months calendar) |

### Money (rough; the kit price is under NDA)

| Item | Cost |
|---|---|
| Portal, SDK, IARC rating (digital) | $0 [1] |
| Switch 2 dev kit | Unknown (NDA). Switch 1 kits were about $450 [4]; budget **$500-2,000** until known. |
| Retail Switch 2 and extra Joy-Cons for play-testing | a few hundred dollars |
| Engine | Godot $0 (console tools free from 2027 [17]), or Unity Pro **$2,310/year** [19] |
| LLC setup and accounting | $500-1,500 setup plus yearly accounting [29] |
| IP and privacy review of the final build and store page | low thousands |
| **Total cash before launch** | **about $1,500-6,000**, plus AI usage and the owner's time |

Revenue: 70% of the price, after any taxes. With revenue-ranked charts, a small kids' game should not count on eShop
discovery [28].

### Biggest risks

1. **Kit approval for Switch 2.** Gated and slow, with a preference for games that need the power [6][7]. This is the
   longest lead item, which is why D2 says to register now.
2. **Keeping editions in step.** There are already the web, iOS, Board and Swift editions, and new places and beauty passes
   land on `main` daily. A Switch edition would be a *snapshot* of the web game, released in versions and fed by the
   exporters, never kept in step place by place.
3. **Certification is unknown territory.** The rules are under NDA and every failed cycle costs weeks.
4. **Godot's console tools are changing hands** (W4 to the Godot Foundation, free in 2027, Switch support in progress [17]).
   The fallback is Unity.
5. **IP.** Handled by shipping only the everyday words (section 6).
6. **Launching first on the hardest platform.** The game is not public anywhere yet. A console is the slowest place to
   find out what players like.

## 8. Recommendation

**Is it worth it now?** Not as a full project. The game is still unreleased and changing fast. Launching publicly on the
web and iOS first is cheaper, quicker to fix, and teaches us what to put on a console. A Switch port is very possible,
probably 5 to 9 months AI-assisted. But it earns its cost only once the game is public and its content has settled.

**Cheapest first steps:**

1. **Owner registers on the Nintendo Developer Portal and applies for Switch 2 access (D2).** Cost: $0 and a few hours.
   It starts the slow approval clock and unlocks the real kit price and certification checklist. R&D then updates this
   report in a private place, never in this public repository.
2. **If D1 is "yes" or "later": a 1-2 week Godot prototype of City Park (D3).** It uses the Swift edition's exporters
   and runs on a Mac or PC with no Nintendo tools. It measures the real port cost and the frame time, and gives the
   Switch 2 application something to show.
3. **Defer the port** until after the public web or iOS launch. Then decide between Godot and Unity, depending on whether
   the Godot Foundation's Switch 2 support has shipped.

**What we need from the owner:** the three decisions at the top (D1-D3). Only D2 needs him in person: an adult must
accept Nintendo's NDA and terms.

---

## Sources

1. Nintendo Developer Portal, FAQ. https://developer.nintendo.com/faq
2. Nintendo Developer Portal, registration. https://developer.nintendo.com/register
3. Nintendo Developer Portal, "The process". https://developer.nintendo.com/the-process
4. GameDeveloper, "Nintendo Switch dev kits could run as low as $440" (2017). https://gamedeveloper.com/game-platforms/nintendo-switch-dev-kits-could-run-as-low-as-440 ; and a gamedev.net thread on kit pricing (forum). https://hehe.gamedev.net/forums/topic/690028-nintendo-switch-dev-kit-pricing
5. StraySpark devlog, "Nintendo Switch 2 + Unreal Engine indie development 2026" (blog, 2026-04-17; second-hand). https://www.strayspark.studio/blog/nintendo-switch-2-unreal-engine-indie-development-2026
6. Nintendo Life, "Nintendo prioritising Switch 2 dev kits for indies needing extra oomph, say devs" (2025-06). https://www.nintendolife.com/news/2025/06/nintendo-prioritising-switch-2-dev-kits-for-indies-needing-extra-oomph-say-devs
7. Notebookcheck, "Indie game studio says Switch 2 dev kits are more accessible but Nintendo fears shovelware". https://www.notebookcheck.net/Indie-game-studio-says-Switch-2-dev-kits-are-more-accessible-but-Nintendo-fears-shovelware-slop.1244947.0.html ; Nintendo Life, "Developers reportedly still struggling to get Switch 2 dev kits" (2025-08). https://www.nintendolife.com/news/2025/08/developers-reportedly-still-struggling-to-get-switch-2-dev-kits
8. Nintendo Life, "Most anticipated Nintendo Switch 1 and 2 games in 2026". https://www.nintendolife.com/guides/our-most-anticipated-nintendo-switch-1-and-2-games-in-2026 ; Nintendo Everything, Switch 1 compatibility fixes on Switch 2. https://nintendoeverything.com/nintendo-has-fixed-a-new-batch-of-switch-1-games-on-switch-2-for-backwards-compatibility/
9. Construct forum, "Will Construct 3 support Nintendo Switch?" https://www.construct.net/en/forum/construct-3/general-discussion-7/construct-support-nintendo-132951/page-2 ; "Need Nintendo Switch port". https://www.construct.net/en/forum/construct-3/general-discussion-7/need-nintendo-switch-port-149715
10. PlayCanvas forum, "Nintendo Switch port" (2025-02 to 2025-03). https://forum.playcanvas.com/t/nintendo-switch-port/39020
11. GameBrew, Brewser Switch (homebrew). https://www.gamebrew.org/wiki/Brewser_Switch
12. nx.js (homebrew JavaScript runtime for Switch, QuickJS). https://awesome.ecosyste.ms/projects/github.com%2Ftootallnate%2Fnx.js
13. General Arcade, Console Runtimes (vendor page). https://generalarcade.com/runtimes/
14. Babylon Native (GitHub). https://github.com/babylonjs/BabylonNative ; forum, "Wrapping HTML/JS/Babylon.js game for consoles". https://forum.babylonjs.com/t/wrapping-html-js-babylon-js-game-app-for-consoles/35333
15. W4 Games, W4 Consoles product page. https://w4games.com/w4consoles ; Godot docs, "Console support in Godot". https://docs.godotengine.org/en/4.5/tutorials/platform/consoles.html
16. GameFromScratch, "W4 Games release Godot W4 Console pricing". https://gamefromscratch.com/w4-games-release-godot-w4-console-pricing/ ; W4 Games blog, Switch 2 beta (2025-10-17, as quoted in search results). https://www.w4games.com/blog/w4-games-news-1/tag/consoles-8
17. Automaton (JP), W4 Games donates W4 Consoles to the Godot Foundation (2026-12-04). https://automaton-media.com/articles/newsjp/20261204-482805/
18. Unity, "Unity to support developers targeting Nintendo Switch 2 for launch" (2025-04-02). https://unity.com/news/unity-to-support-developers-targeting-nintendo-switch-2-for-launch
19. Unity Pro pricing. https://unity.com/products/unity-pro ; GameDeveloper, "Unity devs will need Unity Pro to publish on consoles". https://www.gamedeveloper.com/programming/going-forward-unity-devs-will-need-unity-pro-to-publish-on-consoles
20. Epic Games, Unreal Engine documentation, Nintendo Switch 2. https://dev.epicgames.com/documentation/unreal-engine/nintendo-switch-2
21. Defold, "Nintendo Switch access is now free" (2022-11-07). https://defold.com/2022/11/07/Nintendo-Switch-access-is-now-free/ ; Defold manual, Nintendo Switch. https://defold.com/manuals/nintendo-switch
22. Nintendo Life, "Nintendo Switch 2 specs" (includes the Switch 1 comparison table). https://nintendolife.com/guides/nintendo-switch-2-specs-how-powerful-is-the-new-switch ; Chips and Cheese, "Nintendo Switch's iGPU: Maxwell nerfed edition". https://chipsandcheese.com/p/nintendo-switchs-igpu-maxwell-nerfed-edition
23. Notebookcheck, "Digital Foundry confirms Nintendo Switch 2 specs with CPU, GPU and memory allocation details". https://www.notebookcheck.net/Digital-Foundry-confirms-Nintendo-Switch-2-specs-with-CPU-GPU-and-surprising-memory-allocation-details.1015981.0.html ; Habr summary of the same figures. https://habr.com/ru/post/909718
24. Nintendo Life, "Nintendo Switch 2 final tech specs have been confirmed" (2025-05). https://www.nintendolife.com/news/2025/05/nintendo-switch-2-final-tech-specs-have-been-confirmed
25. Notebookcheck, "10x faster than the original: Nvidia unveils technical details of the Switch 2". https://www.notebookcheck.net/10x-faster-than-the-original-Nvidia-unveils-technical-details-and-TFLOPs-of-the-Nintendo-Switch-2.992584.0.html
26. gamedev.net, "Lotcheck compliance" (forum, 2019). https://humor.gamedev.net/forums/topic/704260-lotcheck-compliance
27. Prism News, "Nintendo certification and localization workflows" (blog). https://www.prismnews.com/workplace/nintendo/nintendo-certification-and-localization-workflows-a
28. GamesRadar, "Nintendo makes a big change to the eShop ahead of Switch 2". https://www.gamesradar.com/games/nintendo-makes-a-big-change-to-the-eshop-ahead-of-switch-2-pushing-down-shovelware-but-potentially-hurting-good-indies-too ; Wayline, "Understanding game revenue shares". https://wayline.io/blog/understanding-game-revenue-shares-indie-devs
29. Gamespress, "The hidden costs of self publishing on consoles" (undated). https://www.gamespress.com/zh-TW/The-hidden-costs-of-self-publishing-on-consoles
30. Nintendo Support, Save Data Cloud (Switch 2). https://en-americas-support.nintendo.com/app/answers/detail/a_id/68306/p/1096
31. Nintendo Life, "Nintendo removes worrying cloud save note from select Switch 2 game pages" (2025-04). https://www.nintendolife.com/news/2025/04/nintendo-removes-worrying-cloud-save-note-from-select-switch-2-game-pages ; KitGuru, games forgoing cloud saves to prevent cheating. https://www.kitguru.net/?p=386411
32. Nintendo Support, Nintendo Switch Online Service FAQ. https://en-americas-support.nintendo.com/app/answers/detail/a_id/22521/p/1076/c/874
33. Nintendo Support, COPPA and child accounts. https://en-americas-support.nintendo.com/app/answers/detail/a_id/387/p/603/c/184 ; "How to share Nintendo Account information with third-party services". https://en-americas-support.nintendo.com/app/answers/detail/a_id/27499
34. Nintendo, Parental Controls for Switch 2 and Switch, overview and FAQ. https://www.nintendo.com/au/support/articles/parental-controls-for-nintendo-switch-2-and-nintendo-switch-overview-faq/
35. Federal Register, Children's Online Privacy Protection Rule (2025-04-22). https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule ; Hunton, "COPPA rule amendment compliance deadline approaches". https://www.hunton.com/privacy-and-cybersecurity-law-blog/coppa-rule-amendment-compliance-deadline-approaches
36. Wikipedia, Erin Hunter. https://en.wikipedia.com/wiki/Erin_Hunter
37. SAMLover, "Warrior Cats: Clans of the Forest officially announced" (2026-08-07). https://samlover.com/2026/08/07/warrior-cats-clans-of-the-forest-announced/
38. Gamespress, press release for *Warrior Cats: Clans of the Forest*. https://www.gamespress.com/Warrior-Cats-Clans-of-the-Forest-The-New-Action-Adventure-RPG-Set-in-t
