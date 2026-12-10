# Privacy policy against the code, 2026-12-10

Does what the code sends match what `docs/PRIVACY.md` says it sends? Read at `main` `ae5ff457c`; line numbers are at that
commit. Nothing was changed but this file. **`docs/PRIVACY.md` is not edited: every wording below is a proposal for the owner.**

**How it was checked.** By reading the code, not by watching a browser or a device. The client code is `src/`, `public/sw.js`
and the iOS names in `ios/`. Where a claim is about what the server keeps or deletes (retention, the delete path, rooms, IP
addresses), it was read from the migration files in `supabase/migrations/`. The live database was not touched or read, so
those answers are "what the files say", not "what is running".

**Result.** No call was found that goes out before a child turns something on, apart from the play and speed reports, which
the policy says are on by default. Six places need the owner: the policy leaves out or contradicts something the code does
(findings 1 to 6), and one report behaviour breaks "turn it off and nothing is sent" (finding 7).

## Findings for the owner, worst first

### 1. Other players' cat names go up in your cloud save (high)

- **Policy (line 89):** "Cloud save: your save (with its counts of screens opened), photo album, cat code, a secret, the cat's id, the ids of players met and hidden, ..." It names ids of other players, never their names.
- **Code:** a photo of a friend's or co-walker's cat is labelled with that cat's name (`src/game/photo.js:45`, `:47`, `:71`), and the album uploads with **Save cat** (`src/game/cloudpayload.js:37`). A shared colony's save also holds the partner's id and cat name (`src/game/colonysync.js:190`, `src/colony.js:436`).
- **So:** deleting that other player's data leaves their cat name in your photo labels, and so in your cloud save. (The partner's name in the colony record is dropped at your next colony check.)
- **Proposed wording** (add to the "Cloud save" list): "other players' cat names, where you photographed their cat or share a colony with them. Their own delete does not remove the names on your photos."

### 2. Shared rooms are stored, and Delete my online data does not remove them (high)

- **Policy (line 93):** "Walking together: ... Not stored by the game | Nothing to delete". Line 250, on the delete: "the cat's profile, friend links and colony sharing".
- **Code:** hosting or joining with a typed code sends the cat's id, secret and the code (`src/game/roomaccess.js:19`). The server keeps a row per room and per member: **cat id, cat name, when it joined, whether it was sent away** (`supabase/migrations/0010_coop_rooms_private.sql`, `coop_rooms`, `coop_members`).
- A room stops working after 6 hours, but its rows are only removed when somebody next opens a room (or, for one member, on leaving; a sent-away row stays). `ww_purge_player` and `ww_cleanup` (`0003_limits_v10.sql`) never touch these tables.
- **Proposed wording** (table row): "Where your cat is and what it does: not stored. Which cats are in a room (cat id and name) is stored for the room, which closes after 6 hours; the record is cleared when a later room is opened." Or have the owner approve a database change that clears it (and adds it to the delete).

### 3. After Delete my online data the device still contacts the database (medium)

- **Policy (line 250):** "Once the profile and the cloud save are both gone, the game on that device stops contacting the database, until a cat name is saved or Save cat is tapped again."
- **Code:** the delete clears the name and the link (`src/game/onlinedelete.js:43`, `:69`) but not the report switch, which is on by default (`src/settings.js:55`). Reports keep going (`src/logsend.js:39`).
- **Proposed wording:** "... stops contacting the database, apart from the play and speed reports while that switch is on, until ..."

### 4. "The game itself does not record IP addresses" (medium)

- **Policy (line 213).**
- **Code (server file):** to limit abuse, the database keeps a **salted hash of the visitor's IP address** with a counter (`0003_limits_v10.sql`, `ww_visitor`, `ww_counts`). The salt changes each day and the old counters are then deleted. The report tables count through the same function, so each report adds to such a counter. Whether the address header reaches the database on the live project was not checked (the policy's appendix item 5 says the same).
- **Proposed wording:** "The game does not keep your IP address. To stop abuse, the database keeps a scrambled fingerprint of it with a count for up to about a day."  (The clean-up that drops it runs on use and twice a week, so "about a day" is a promise to check before printing.)

### 5. The reports send more device facts than the policy names (medium)

- **Policy (lines 139, 143):** "how long it took to start and whether the last time ended normally. After each walk: the place, how long the walk and its loading took, how smooth it ran, the graphics setting and memory. In the iPhone and iPad app, also the device model and whether it was hot or in Low Power Mode."
- **Code:** each start also sends, from every version including the website: **screen size (rounded), pixel ratio, processor count, whether it has a touch screen, a device class (phone, tablet, laptop, TV, desktop), memory**, and time until the game could be used (`src/telemetry.js:288`). Every row also has which edition sent it (`product`) and the build. Graphics reports add draw and triangle counts and time to the first walk (`src/perfupload.js:46`, `:80`). Crash rows add a repeat count (`src/crashlog.js:172`). `docs/telemetry.md` lists all of these; the policy does not.
- This matters for line 144 ("or any other id that tells one device from another"): none of these is an id, but together they narrow down a device.
- **Proposed wording** (after "ended normally"): "and what kind of device it is: phone, tablet or computer, screen size, memory, number of processors, touch or not, and which version of the game it is."

### 6. The public profile and the room carry fields the policy does not name (medium)

- **Policy (line 182):** "your cat's name, its breed and look, what it is wearing, and your rank title". **Line 191:** "where your cat is, what it is doing, and its name and look".
- **Code:** the stored public profile also carries **the clan the child picked** (`accessories.home`, `src/game/roomaccess.js:82`); the look includes battle scars (`src/customcats.js:299`). What the others in a room receive (`src/game/rooms.js:109`) also has the cat's random id, its clan role, **which place stories it has finished**, the game's build and a few version flags. None of the room fields is stored by the profile call.
- **Proposed wording:** line 182 add "and the clan you picked"; line 191 add "its random id, its role, which stories it has finished, and the game's version".

### 7. Turning reports off does not drop what happened while they were off (medium-low, a code matter)

- **Policy (line 134):** "Turn it off in Settings ... and nothing below is sent."
- **Code:** nothing is sent *while* it is off. But events from that time can be sent after it is turned back on: up to 60 waiting events (`src/boot/devicelogs.js:79`), the walk kept from when the page was put away (`src/telemetry.js:326`, sent at `:293`), and the daily speed summary, which reads the last 24 hours of the on-device log (`src/perfupload.js:80`).
- **Fix to consider** (code, not wording): clear those three when the switch is off. Or the wording: "nothing is sent while it is off".

### 8. Smaller points (low)

| # | Policy | Code | Proposed wording |
|---|---|---|---|
| 8a | Line 193: "The room is a private channel: only a device that has the code and a valid cat secret can get into it" | True for typed-code rooms. A colony partners' room (no typed code) uses a **public** channel named from the colony id (`src/game/rooms.js:252`, `src/net.js:674`); only the two members are told that id. | "A room joined with a code is a private channel ... The room two colony partners share has no code; it is hidden behind a long random name." |
| 8b | Line 161: "They are numbers only: no names, no text you typed, no times of day" | Said of the counts, and true of them. The save around them does hold typed cat names (walking name, made cats) and times (`savedAt`, `changedAt`, walk stamps). | "The save also holds the names you gave your cats and when things were last changed." |
| 8c | Line 244: reports "deleted automatically after 180 days" | The delete runs on about 1 in 200 new reports (`0012_report_retention_v17.sql`), so a row can outlive 180 days, longest when nobody plays. | "deleted automatically some time after 180 days" |
| 8d | Line 150: "The request carries the cat's random id and its secret" | When friends are found, a second request asks for their profiles by **their ids** (`src/game/walkghosts.js:34`). Greeting a visiting friend also adds to the greet count (`src/game/interacthandle.js:160`). | add "and then asks for those friends' profiles" |
| 8e | Line 101: "small pictures the game takes of the game world" | Each also has a label (can be a friend's cat name, see 1), the place and the date (`src/game/photo.js:71`). | "... with a short label, the place and the date" |
| 8f | Owner notes and appendix | Appendix item 1 says nearby search starts "cat name or not": it is now behind the online gate (`src/boot/systems.js:133`, `src/game/nearby.js`). Item 4 speaks of "guessable 4-letter codes ... being fixed now": codes are 6 characters on private channels. | Update or cut before publishing |

## Every network call site

"Gate" is what must be true before the call can happen. "Name saved" is a walking name in Play together; "linked" is a cloud
save made or loaded on this device. Only field names are listed.

### Report senders (default on)

| Call site | What goes | When / gate | PRIVACY.md |
|---|---|---|---|
| `src/logsend.js:39` `fetch` POST `crash_reports` (from `src/boot/devicelogs.js:30`) | id (hash of the failure), kind, message, file, line, place, build, tier, couch, room, crumbs, count, product | New failure, 5 a session; switch on (default) | l.138 (count, product not named) |
| same `fetch`, `perf_reports` telemetry rows (from `src/boot/devicelogs.js:73`) | kind, product, build, device, memory_gb, app, place, rung, tier, median_ms, p95_ms, slow_share, thermal, low_power, first_frame_s, detail (per kind: `docs/telemetry.md`) | Start, walk end, page hidden; switch on (default) | l.139 to 143, finding 5 |
| same `fetch`, `perf_reports` speed rows (from `src/boot/devicelogs.js:46`) | the above, plus time, draws, triangles, first_walk_s, token (always empty) | Daily summary, graphics changes; switch on (default) | l.139, finding 5 |

### Database functions (all through `src/cloud.js:359`, one row per function)

| Function | What goes (field names) | When / gate | PRIVACY.md |
|---|---|---|---|
| `upsert_save` | code, secret, payload (save, savedAt, album, cat id, met and hidden ids), lifetime | **Save cat** tap; later by hand on an older server (`src/game/cloudsync.js:254`, `:306`) | l.159 to 164, findings 1 and 8b |
| `sync_save` | code, secret, base revision, payload without album, lifetime | Linked: after walks and changes at home (`src/game/catsync.js:176`) | l.159, l.166 |
| `peek_save` | code, secret | Linked: when the game opens (`src/game/catsync.js:254`) | l.166 |
| `load_save` | code, empty secret | **Find my cat** tap; linked: catch-up on an older server (`src/game/cloudsync.js:336`, `src/game/catsync.js:224`) | l.127 |
| `rotate_cat_code` | old and new code and secret | **Change my cat code** tap | l.170 |
| `delete_save` | code, secret | **Delete my online data** tap, linked | l.128, l.250 |
| `delete_player` | cat id, secret | **Delete my online data** tap, even on a new device | l.128, l.250 |
| `upsert_profile` | cat id, secret, name, breed, accessories (worn items, look, scars, clan), rank title | Name saved: after walks and look changes (`src/game/roomaccess.js:72`) | l.180 to 183, finding 6 |
| `record_friend_greet` | cat id, secret, other cat id, walk stamp (or `friendcode`) | Name saved: a greeting or a friend-code add (`src/game/netevents.js:166`, `src/game/interacthandle.js:160`) | l.185 |
| `friendships_of` | cat id, secret | Name saved: walk start, Play together (`src/game/walkghosts.js:21`, `src/ui/homecolony.js:138`) | l.150, l.151 |
| `profiles_by_ids` | other cats' ids | Name saved: after friends or a partner are found (`src/game/walkghosts.js:34`, `src/game/colonypick.js:40`) | **not named**, 8d |
| `find_by_friend_code` | the typed friend code | Name saved: a tap (`src/ui/hometogetherclick.js:208`) | l.185 |
| `coop_room_open` / `join` / `kick` / `leave` | cat id, secret, room code (kick: also the other cat's id) | Name saved: Host, Join, sending away, leaving | l.193, finding 2 |
| `colony_invite_open` / `join` / `answer` | cat id, secret; typed code; yes or no | Name saved: colony sharing taps (`src/game/colonyactions.js:50`) | l.199 |
| `colony_sync` | cat id, secret, tradeable accessories | Name saved: home and colony screens (`src/game/colonysync.js:150`) | l.197. The list is sent even unpaired; the file does not store it then |
| `colony_feed` | cat id, secret, stray name, walk stamp, place, x, z, head start, tamed | Paired: feeding and catch-up | l.199 |
| `colony_dress` | cat id, secret, stray name, item | Paired: dressing | l.199 |
| `colony_trade_offer` / `answer` / `cancel` | cat id, secret; item given and wanted; trade id | Paired: trade taps | l.199 |
| `hop_open` / `join` / `poll` / `answer` | code, secret; hop code; ticket; yes or no | **Never now**: the screens are off (`src/ui/catlogin.js:19`) | l.176 |

### Live rooms, nearby and the site itself

| Call site | What goes | When / gate | PRIVACY.md |
|---|---|---|---|
| `src/net.js:532` `createClient`, `:576` `channel` | the public key, the room's channel name | Name saved, in a room (whether `createClient` sends anything by itself was not checked) | l.193, 8a |
| `src/net.js:611`, `:685` presence `track` | the room profile (finding 6) | In a room | l.191, finding 6 |
| `src/net.js:690` broadcast `state`, `event`, `chat` | position, heading, pose, speed, toy, height, place; game events; a phrase id | In a room | l.191 |
| `src/net.js:699` broadcast `ctl` | a "check the room again" note | Host sends a cat away | l.193 |
| `src/game/nearby.js:196` message to the iOS app | room code, cat name | App only, online, Play together opened once | l.203 |
| `src/samples.js:49`, `:64` `fetch` | requests for the game's own sound files | Always; same site | l.130, l.223 |
| `public/sw.js:108`, `:124`, `:259`, `:288`, `:303`; registered at `src/main.js:93` | requests for the game's own files (other sites are never intercepted) | Website | l.110, l.130 |

Not shipped to players, so not in the tables: `.github/workflows/keepalive.yml` calls `profiles_by_ids` with an empty list and
`ww_cleanup_tick` twice a week; `scripts/crashreports.mjs` reads reports for the developer.

## The "never" claims, retention and delete

| Claim in PRIVACY.md | Where the code does it | Matches? | Note |
|---|---|---|---|
| l.76, l.122: nothing goes before opt-in except reports | gate `src/game/cloudsync.js:192`, `:200`, `:210` | Yes | |
| l.122: the secret is not made until first needed | `src/game/cloudsync.js` `getPsecret`, `src/cloud.js:65` | Yes | |
| l.127: three buttons reach the database early | `src/game/cloudsync.js:174` `openCloud` | Yes | |
| l.144: reports never hold a name, anything typed, a save, a code, a secret or an id | `src/telemetry.js:76`, `src/crashlog.js` `sanitizeMessage`, `toRow` | Yes, no path found | Crash message text is cleaned by pattern. Tried with made-up values: upper-case codes, ids and secrets are removed; a bare cat name or a lower-case code in an error message would not be. No error in the code was found that carries either |
| l.144: a failed report is dropped, not retried; nothing offline | `src/logsend.js` `postReport` | Yes | The walk kept for next start (l.105) is not a retry |
| l.159: later uploads leave the photos | `src/game/catsync.js:169` | Yes | Except the fallback for a server without the v11 functions (`src/game/cloudsync.js:254`), which sends them |
| l.207: never real names, ages, emails, phones, addresses | no field asks for them | Yes | A child can type a real name as a cat name (l.229 says so) |
| l.208 to 211: never location, camera, microphone, contacts, ad ids, payments | no `geolocation`, `getUserMedia`, contacts or payment call in `src/` | Yes | The app's local-network search is not location |
| l.213: the game does not record IP addresses | `0003_limits_v10.sql` | **No** | Finding 4 |
| l.223: loads nothing from elsewhere | CSP in `index.html`, `vite.config.js` | Yes | |
| l.239: cloud save removed after 12 months without a save | `ww_cleanup` (`saves.updated_at`), run by `keepalive.yml:93` | Yes (files) | At most 200 of each a run. Whether a run has answered ok was not checked |
| l.240: profile removed after 12 months, with friend links and colony part | `ww_cleanup`, `ww_purge_player` | Yes (files) | Room rows are not included (finding 2) |
| l.242: sharing code 20 minutes; 50 trades; counters reset | `0002_colony.sql`, `0003_limits_v10.sql` | Yes (files) | |
| l.244: reports 180 days | `0012_report_retention_v17.sql` | Mostly | 8c |
| l.249: Start over keeps a copy, the key and code; deletes nothing online | `src/progression.js` `reset` | Yes | |
| l.250: what the online delete removes | `src/game/onlinedelete.js`, `delete_player`, `delete_save` | **Partly** | Findings 2 and 3 |
| l.251, l.253: several devices; what stays | `ww_purge_player` | Yes (files) | Also stays: findings 1 and 2 |

## Checked and matches

- The report switch: one setting, on by default, read before every send; off at start means the report code does not send (`src/settings.js:55`, `src/telemetry.js:185`). Finding 7 is the exception.
- The family build makes no cloud client but does send reports, as line 134 says (`src/net.js` `getSupabaseClient`, `src/cloud.js` `createLiveCloud`, `src/logsend.js`).
- A device with a cloud save and no cat name asks for no friend links, hosts no room and publishes no profile.
- Hop codes have no button and no switch turns one on.
- Chat sends a phrase id from a fixed list, never typed text (`src/chat.js`).
- Gift codes and family words are checked on the device. A used gift code is kept as a hash in the save, so it travels with a cloud save (l.109, l.161 cover it).
- Cat codes are four words of 3 letters or more, so the crash-message cleaner catches them as written.
- Nearby shares the room code and cat name only, under a fixed device name (`ios/WhiskerWalk/Nearby.swift`).
- The friend code is the first part of the cat's id (`src/ui/togethersheet.js:114`).
