# Nearby one-tap joining on Android: design (2026-12-09)

Design only; no code. This is Android phase 2: the shell on pull request #376 (`android-shell`, a draft, compiled but not
yet run on a phone) has a `Nearby.kt` stub. Builds on [the Android design](2026-11-28-android-design.md). No Play Store work.

## Summary

- **Use Android's NSD (`NsdManager`, DNS-SD over mDNS), on the same service iOS already advertises.** No new library,
  no permission question at the shell's current `targetSdk 35`, no iOS change, one very small page change.
- **An iPad and an Android phone can find each other**, on the same Wi-Fi, as far as a Mac test can tell (below).
  It relies on Apple's record format, which Apple does not document, and on a framework Apple deprecated in iOS 27.
  So: confirm on real devices before building (slice 0), and plan to move iOS to the Network framework later (slice 5).
- Where it does not work (different networks, a router that blocks mDNS), the typed code works as it does today.

## What exists today

- The page (`src/game/nearby.js`) decides everything about *when*: four ops (`advertise` with `code` and `name`,
  `stopAdvertising`, `browse`, `stopBrowsing`), a `whisker-nearby` event back with `{ rooms: [{ code, name }] }`, nothing
  before Play together or Host has been opened and the device has been put online by choice, at most 6 rooms, and
  `sanitizeNearby` reads every field again (six-character typed code, a valid pet name).
- iOS (`ios/WhiskerWalk/Nearby.swift`) uses MultipeerConnectivity for discovery only; no session, invitations declined.
- `pickBridge` looks only for `window.webkit.messageHandlers.nearby`, so Android has "no nearby": type the code.

## What MultipeerConnectivity puts on the network

Measured on 2026-12-09 with a short-lived advertiser and made-up values, on **one Mac running macOS 27.2** (the same
framework as iOS, but not an iPad), read back with `dns-sd`:

| Part | Seen |
|---|---|
| Service type | `_<serviceType>._tcp` (ours: `_whisker-walk._tcp`). (`._udp` was not conclusively checked.) |
| Instance name | a random-looking string, not the display name |
| TXT record | our two entries `c=` and `n=`, plus `_d=Whisker Walk` (the peer's display name) |
| Host (SRV) | a random `<uuid>.local`, **not** the device's name |
| Port | a real listening TCP port |

The other direction: an `MCNearbyServiceBrowser` was shown records published with `dns-sd -R`.

| Published record | Multipeer browser |
|---|---|
| `c`, `n` and `_d`, any instance name (tried a shaped one and one with spaces) | **found it**, with `info = {c, n}`; reported it lost when the record was withdrawn |
| `c` and `n` without `_d` | did not report it |

**So the plain answer:** the advertisement is ordinary DNS-SD, and Android can both read it and imitate it. It is *not*
a supported interface: the `_d` key and the browser's tolerance of a foreign record are observed behaviour that an iOS
update could change. Multipeer also finds Apple devices over AWDL (Apple's own device-to-device Wi-Fi) and Bluetooth;
Android sees neither, so **iPad to Android needs a shared Wi-Fi network** that passes multicast. iPad to iPad is untouched.

Not verified: the same on an iPad or iPhone (iOS 17 to 27); whether older iOS versions use the same format; how the test
behaves between two machines (both ends ran on one).

**Deprecation:** the macOS 27 SDK headers mark the Multipeer classes `API_DEPRECATED("Use Network Framework instead",
ios(7.0, 27.0))`. Deprecated is not removed, but iOS will want a new radio sooner or later whatever Android does.

## Options

| | **A. Android NSD (mDNS)** | **B. Google Nearby Connections** | **C. None: typed code** |
|---|---|---|---|
| The family is asked | Android 8 to 16 with `targetSdk 35`: nothing (`INTERNET`, already held). If the shell later targets 37: one local-network question on Android 17 | Several: Bluetooth scan, advertise, connect; nearby Wi-Fi devices; location on Android 12L and older; local network at target 37 | Nothing |
| iPad and Android find each other | Yes on shared Wi-Fi (see caveats above) | Only if iOS also adopts Google's SDK, whose iOS side is documented as Wi-Fi LAN only | No |
| Dependencies | None (in the platform) | Google Play services on Android; Google's Swift package on iOS | None |
| iOS change | None now | Replace the radio | None |
| Effort | Small to medium | Large | Zero |
| Test without a device | Pure rules in JVM unit tests; wire format against a Mac | Radio cannot be exercised off-device (unverified) | Nothing to test |

**Rejected: B.** More questions to the family, a Google dependency in a children's app on both platforms, a new iOS
radio, and (not checked) quite possibly different privacy wording, to reach the same Wi-Fi case A already covers.
**C** stays the fallback in every case and is a fair choice if the family has no mixed pair of devices.

Sources for the Android and Google claims, read 2026-12-09:
[local network permission](https://developer.android.com/privacy-and-security/local-network-permission) ("required only
if your app targets Android 17 (SDK 37) or higher"; `NsdManager` is named),
[Nearby Connections for Android](https://developers.google.com/nearby/connections/android/get-started),
[google/nearby connections README](https://github.com/google/nearby/blob/main/connections/README.md) (its iOS text says
"The only medium supported is Wi-Fi LAN" while its own table lists more; treat as unsettled).

The stub's comment on #376 says Android 13+ needs `NEARBY_WIFI_DEVICES`. Google's
[Wi-Fi permissions page](https://developer.android.com/develop/connectivity/wifi/wifi-permissions) does not list
`NsdManager` among the APIs that need it. Fix the comment when slice 2 lands; confirm on a phone.

## Design (option A)

### Page protocol

Same four ops, same event, same event shape. Only the way *in* differs, as it already does for haptics:

- `pickBridge` also accepts `window.WhiskerAndroid.nearby` and wraps it as
  `{ postMessage: (m) => a.nearby(m.op, m.code ?? null, m.name ?? null) }`. About six lines, the twin of
  `androidHapticBridge` in `src/haptics.js`. Plain strings, so Kotlin parses no JSON.
- Way out: `webView.evaluateJavascript` dispatching `whisker-nearby`, exactly as `NearbyNews.eventScript` does on iOS.

The alternative, a document-start script that fakes `window.webkit.messageHandlers.nearby`, needs no web change but
makes Android pretend to be WebKit and depends on a WebView feature the shell already has to work around. Not chosen.

### The record (matching Multipeer)

- Type `_whisker-walk._tcp`.
- Instance name: the fixed words `Whisker Walk` (the system renames a clash, for example `Whisker Walk (2)`). Never
  `Build.MODEL`, the device name or a stored id.
- TXT: `c` = code, `n` = cat name, `_d` = `Whisker Walk`. Nothing else.
- Port: `NsdServiceInfo` wants one. Open a `ServerSocket(0)` while advertising, close every connection at once, never
  read from it. (Our iOS app never invites, so nothing should connect.)

### Shell behaviour (the iOS rules, copied)

- `Nearby.kt` holds pure parts: `NearbyRoom` (ASCII-checked bytes; nothing trimmed or repaired), `NearbyCommand`,
  `NearbyPlan` (never findable and looking at once; nothing in the background) and `NearbyNews` (dedupe by code, sorted,
  at most 6, JSON built by an encoder or from the already-checked characters only).
- `NsdRadio` is the only file that touches Android, behind a `NearbyRadio` interface.
- Nothing is created until the page asks. Stop in `onStop`, restore in `onStart` (not `onPause`: a permission dialog
  pauses the activity). Forget the plan when the renderer is rebuilt (`onRenderProcessGone`).
- Bridge calls arrive off the main thread: post to the main thread, as `painted()` does.
- Discovery gives only a name; the TXT entries need a resolve. Queue resolves one at a time (older Android is understood
  to refuse overlapping ones; unverified here), cap the services tracked at 32, and drop results that arrive after
  browsing stopped. Ignore our own registered name.
- A refused permission, no Wi-Fi or a failed registration is silence, never an error to the child.

### Privacy

Same rule as iOS: the code and the cat's name, and nothing else of ours. Everything received is untrusted and checked in
the shell and again by `sanitizeNearby`. Any app on the same network can publish a record, so a stranger could offer a
fake room; it can only show a valid-looking pet name and a code, as today.

Not ours to choose: the IP address, and the **host name Android puts in the SRV record**. If that carries the device's
name on some phone, it would break the "no device name" rule. Slice 0 and slice 2 check it (`dns-sd -L`); if it does,
stop and ask the owner.

### For the owner: wording (flagged, not written)

1. `docs/PRIVACY.md`, "Finding a player in the same room (iPhone and iPad app only)": the heading and "iOS asks your
   permission first" stop being the whole truth when Android ships. At target 35, Android asks nothing.
2. `docs/PRIVACY.md`, appendix item 1, says the iOS nearby search is not behind the online-by-choice gate. The code now
   has it behind the gate (`onlineAllowed` in `src/game/nearby.js`). This looks stale today, with or without Android.
3. Whether a family should be asked in the game before an Android device advertises, since Android will not ask.

## Testing without a device

| Layer | How | In CI today? |
|---|---|---|
| Page: `pickBridge` and the ops | Vitest, a fake `WhiskerAndroid`, in `test/nearby.test.js` | yes |
| Names both sides must agree on (type, keys `c` `n` `_d`, event, cap) | Vitest reading the Kotlin and Swift as text with `readFileSync`, like "the two sides agree" | yes |
| Kotlin rules (room, command, plan, news; hostile input) | JUnit, mirroring `NearbyTests.swift`; `./gradlew testDebugUnitTest` | **no**: CI has no Android job. Run on the build box (SDK under `~/soak`), or add a job |
| `NsdRadio` against a fake `NearbyRadio` | JUnit for the bridge; the radio itself stays thin | no |
| The wire format against Apple's framework | A Mac script: advertise and browse with Multipeer, publish and read with `dns-sd`, as above | no (needs a Mac and a network; manual) |

An Android emulator's network is understood not to carry multicast to the host or to another emulator (unverified), so
do not plan on it for discovery.

## Slices

Weights: XS under an hour, S a few hours, M about a day. All after #376 is merged and the game runs on a real phone.

| # | Slice | Files | Weight |
|---|---|---|---|
| 0 | **Real-device check, no code.** iPad hosts; on a Mac `dns-sd -B _whisker-walk._tcp` and `-L`. Then publish a `c`/`n`/`_d` record from the Mac and see whether the iPad offers Join. | note results in this file | XS, needs the owner's test iPad |
| 1 | Pure Kotlin rules and their tests | `android/.../Nearby.kt`, new `android/app/src/test/.../NearbyTest.kt` | S |
| 2 | The radio, the bridge method, lifecycle | new `NsdRadio.kt`, `MainActivity.kt`, `android/README.md`, `docs/csp.md` if its Android paragraph needs it | M |
| 3 | Page side | `src/game/nearby.js`, `test/nearby.test.js`, `test/androidshell.test.js`; the note in `features/editions.json` | XS (well under the 0.5 kB start-up allowance, to be measured) |
| 4 | Only when the shell targets 37: declare and request `ACCESS_LOCAL_NETWORK` on the first `browse` or `advertise`, never at launch | `AndroidManifest.xml`, `MainActivity.kt` | S |
| 5 | Separate, driven by the deprecation: iOS radio on the Network framework (`NWListener`/`NWBrowser`, peer-to-peer on), same type and keys; keep `_d` so older builds still see it | `ios/WhiskerWalk/Nearby.swift`, `NearbyTests.swift`, `ios/README.md` | M; check it against older builds and iPad to iPad with no Wi-Fi |

Slices 1 to 3 can be one pull request. If slice 0 fails in the iPad-sees-the-record direction, do slice 5 first (then the
record is ours on both sides) and then 1 to 3.

## Only a real device can confirm

- An iPad's actual record (type, TXT keys, host name) and whether it lists an Android phone's record.
- Both directions end to end: iPad hosts and Android taps Join; Android hosts and iPad taps Join.
- Android's SRV host name and anything else on the air that names the phone.
- No permission question at target 35, including on Android 16 and 17.
- Whether discovery needs a multicast lock (`CHANGE_WIFI_MULTICAST_STATE`) on this phone.
- How fast a room appears and disappears; recovery after screen lock, app switching and a Wi-Fi change.
- The home router: mesh networks, guest networks and "client isolation" can block mDNS.

## Noticed in passing

- `Nearby.swift`'s comment on `NearbyRoom.code` says four characters; the code and `TYPED_CODE` are six.
- `features/editions.json` has `nearby` as `android: on`, which is not true of the app shell's one-tap joining. Slice 3
  should say so in that row's note.
