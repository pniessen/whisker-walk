# Whisker Walk 2 on Android

A thin Kotlin shell around the web game, the Android twin of `ios/`: tap the cat icon and you are in the game,
full screen, with no browser around it. It carries its own copy of the game, so it starts without the internet
(cloud saves and walking together still need it).

**Status: compiles.** `./gradlew assembleDebug` succeeded on the Mac mini build box (2026-12-09, JDK 21 Temurin,
Android SDK platform 35, build-tools 35.0.0, Gradle 8.10.2): no code changes were needed. Not yet run on a phone.

Family use first: installed on a phone over USB with `adb`. No Play Store, no signing key (a debug build).

## How it works

| iOS (`ios/WhiskerWalk/`) | Android (`android/app/src/main/java/org/whiskerwalk/app/`) |
|---|---|
| `WebRoot`, `BundleSchemeHandler`, `AppScheme` (`whiskerwalk://app/`) | `WebRoot.kt` and androidx.webkit `WebViewAssetLoader`: the game is served from `https://appassets.androidplatform.net/assets/web/` |
| `NavigationRule` | `NavigationRule.kt` (same rules: outside links open in the browser only when a person taps one, nothing else navigates away) |
| `Haptics` (`webkit.messageHandlers.haptic`) | `Haptics.kt` (`window.WhiskerAndroid.haptic(word)`, `VibrationEffect`) |
| `CrashRecovery` (web process ended) | `CrashRecovery.kt` + `onRenderProcessGone` in `MainActivity.kt` (a new web view, the game loads again, save kept; at most 3 times a minute) |
| `DeviceProfile` (`window.__whiskerDevice`, `whisker-device`) | `DeviceProfile.kt`: same object and keys: model, memoryGB, thermal (`PowerManager`), lowPower (Battery Saver), haptics (has a motor) |
| `LaunchCover` (`webkit.messageHandlers.launch`) | `LaunchCover.kt` (`window.WhiskerAndroid.painted()`; gone after 20 s regardless) |
| `Nearby` | `Nearby.kt`: **stub**, see below |
| `ExpiryWarning` | not needed: a debug build does not expire |
| `isIdleTimerDisabled` | `FLAG_KEEP_SCREEN_ON` |

The game itself is built by `npm run build:android` (Vite `android` mode: relative base, no service worker, output in
`android/app/src/main/assets/web/`, git-ignored). The page's Content-Security-Policy needs no change: the page's own
origin is the asset loader's https origin, so `'self'` matches it, and the Supabase origin is added at build time exactly
as for the website (`docs/csp.md`, "Android app").

## What is stubbed

- **Nearby (co-walk by one tap) is phase 2.** The page looks for `window.webkit.messageHandlers.nearby`, finds
  nothing on Android, and behaves as "no nearby": a room is joined by typing its code, as in a browser. `Nearby.kt`
  holds the plan (NsdManager on the same service type as iOS's Bonjour, a `window.WhiskerAndroid.nearby(json)` call and
  a `whisker-nearby` event, the message shape `src/game/nearby.js` already sanitizes).
- Safe-area insets: the game is drawn under the camera cut-out, and the page's `env(safe-area-inset-*)` is whatever the
  WebView reports. Check on the phone.
- No release signing, no Play Store, no app icon art beyond the splash cat on the splash colour.

## Prerequisites (user-space installs; no Homebrew)

1. **JDK 17** (for example Temurin 17 from adoptium.net, unpacked under `~/`), with `JAVA_HOME` pointing at it.
2. **Android command-line tools** (`cmdline-tools`, from developer.android.com/studio), unpacked to
   `~/android-sdk/cmdline-tools/latest/`. Set `ANDROID_HOME=~/android-sdk`.
3. Install the pieces (accepting the licences):
   ```bash
   sdkmanager --licenses
   sdkmanager "platform-tools" "platforms;android-35" "build-tools;35.0.0"
   ```
   `platform-tools` is `adb`. `npm run android:install` looks for `adb` in `$ANDROID_HOME/platform-tools`,
   `~/Library/Android/sdk`, `~/android-sdk`, then the `PATH`.
4. **The Gradle wrapper jar** is not in the repo (a binary; the scripts and `gradle-wrapper.properties`, pinned to
   Gradle 8.10.2, are). Generate it once, with any Gradle 8.x on the machine, or by unzipping a Gradle distribution:
   ```bash
   cd android && gradle wrapper --gradle-version 8.10.2
   ```
   That writes `gradle/wrapper/gradle-wrapper.jar` (and rewrites the two scripts with Gradle's own, which is fine).
   Commit the jar then.
5. Node and the repo's `npm install`, as for the rest of the game, and `.env.local` with the Supabase URL and anon
   key (the build refuses a game without cloud saves, as the iOS refresh does).

### Build box recipe (tools under `~/soak`, nothing system-wide)

```bash
export JAVA_HOME=~/soak/jdk/jdk-21.0.13.1+2/Contents/Home   # Temurin 21 (17 also works)
export ANDROID_HOME=~/soak/android-sdk                       # cmdline-tools/latest/ inside
export PATH=$JAVA_HOME/bin:$PATH
yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platform-tools" "platforms;android-35" "build-tools;35.0.0"
npm run android:build
```

The wrapper jar is already in the repo, so step 4 above is not needed. Without `.env.local` the build refuses; a build
with placeholder cloud values compiles but has no working cloud saves.

## Setting up the phone (once)

1. **Settings, About phone**: tap **Build number** seven times (Developer options turns on).
2. **Settings, System, Developer options**: turn on **USB debugging**.
3. Plug the phone into this computer, unlock it, and accept **Allow USB debugging?** (tick "Always allow").
4. `adb devices` should list it as `device` (not `unauthorized`).

## Build and install

```bash
npm run android:build      # the game build, then ./gradlew assembleDebug
npm run android:install    # the same, then `adb install -r` on the phone
```

The app is `android/app/build/outputs/apk/debug/app-debug.apk`. `install -r` replaces the app and **keeps its data**,
so a child's save survives an update. **Never uninstall it to "fix" it**: that deletes the save on that phone.

### Install over Wi-Fi

1. On the phone: Settings, System, Developer options, turn on **Wireless debugging**.
2. Once: `adb pair IP:PORT` (the pairing address on the phone's "Pair device with pairing code" screen); type the code yourself.
3. `adb connect IP:PORT` (the port on the main Wireless debugging screen, or from `adb mdns services`).
4. `npm run android:install`. The same phone listed twice (IP and mDNS name) counts as one. With several phones, set
   `ANDROID_SERIAL=<serial from adb devices>` to pick one.

Unit tests of the shell's pure rules (haptic words, device profile JSON, crash budget):
`cd android && ./gradlew testDebugUnitTest`.

## Looking inside

With a debug build and the phone plugged in, open `chrome://inspect` in Chrome on the computer: the game's page is
listed, with its console. (Debug builds only; the release build does not allow it.)
