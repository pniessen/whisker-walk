# Content-Security-Policy

Audit finding F1 (`docs/security-audit.md`): the page had no CSP, one inline script and four inline `onerror=`
attributes. Now it has a policy that the real game runs under with zero violations (see "How it was proved").

## Where it lives

A `<meta http-equiv="Content-Security-Policy">` at the top of `index.html`. GitHub Pages cannot send headers, so
a meta is the only place. A meta policy **ignores** `frame-ancestors`, `report-uri`/`report-to` and `sandbox`, so
clickjacking protection and violation reporting are not available on Pages. If the site ever moves behind a host
that can set headers, send the same policy as a header and add `frame-ancestors 'none'`.

`vite.config.js` (`applyCsp`, plugin `csp-policy`) rewrites the meta at build time, for every mode:

- the `sha256-` of the inline boot-splash script is re-computed, so editing that script cannot leave a stale hash
  that silently blocks it (test/csp.test.js also fails if the committed hash is stale);
- the Supabase origin from `VITE_SUPABASE_URL` is added to `connect-src` as `https://HOST` and `wss://HOST`
  (`src/net.js` getSupabaseClient builds the client from that URL; the realtime channel and `src/cloud.js` share it).
  Nothing else is added. A malformed URL fails the build. The family builds (`--mode family`, `--mode board-family`)
  never make a cloud client (`IS_FAMILY` in `src/net.js`) and get the `https://HOST` origin **alone**, for the play
  and speed reports only (see "The family build: a logs-only connect-src" below);
- the iOS build (`--mode ios`) also names `whiskerwalk://app` next to every `'self'` (see below).

## The policy (source form; the website build adds the Supabase origins to connect-src)

```
default-src 'self';
script-src 'self' 'sha256-iJbgo03JOxPxtLq4QGlc51JGBJ7fp/KFNl14t4xBkQY=';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
media-src 'self' data: blob:;
font-src 'self' data:;
connect-src 'self';
worker-src 'self';
manifest-src 'self';
object-src 'none';
base-uri 'self';
form-action 'self'
```

| Directive | Why |
| --- | --- |
| `script-src 'self' + hash` | The bundle and its lazy chunks are same-origin modules; the one inline script (boot splash) is allowed by hash. No `'unsafe-inline'`, no `'unsafe-eval'`: the game and three.js need neither (proved in a browser). |
| `style-src 'unsafe-inline'` | **Required and the main residual risk.** The game creates `<style>` elements (`src/ui/freshcat.js`, `holidayflair.js`, `coop/splithud.js`, `teleui.js`) and writes `style="..."` attributes in templates and `el.style.cssText` (`visitcelebration.js`, `coop/splitview.js`, `world/reeflife.js`, ...). Attribute styles need `'unsafe-inline'` (a hash needs `'unsafe-hashes'` and a hash per value, which is not workable for computed positions). Cost: an attacker who can inject markup could restyle or overlay the page (UI redress), but cannot run script. CSSOM writes (`el.style.x = ...`) are not blocked by CSP at all. Removing this means moving those four stylesheets into `src/style.css` and the template `style=` values onto classes/custom properties: a larger refactor, not done here. |
| `img-src data: blob:` | Cat thumbnails and album photos are `canvas.toDataURL` data URIs (`thumbnails.js`, `game/photo.js`); `blob:` for texture/bitmap decoding. The CSS has `data:` SVG backgrounds (`style.css` select arrow, paw mask). |
| `media-src data: blob:` | No `<audio>`/`<video>` is used (audio is WebAudio, sample buffers come through `fetch`, so they are `connect-src`); kept for data:/blob: media so nothing breaks if one is added. Could be dropped. |
| `font-src data:` | No web fonts are loaded; system font stacks only. `data:` is harmless headroom and could be dropped. |
| `connect-src 'self' + Supabase` | Same-origin `fetch` (sound samples, `precache.json`, the service worker's own requests) plus Supabase REST/auth (https) and Realtime (wss). The only third-party origin. The family builds get the https origin only (the reports). |
| `worker-src 'self'` | The service worker (`sw.js`, website build only). The game starts no Web Workers. |
| `manifest-src 'self'` | `manifest.webmanifest`. |
| `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` | Plugins, `<base>` injection and form exfiltration closed. |

## The family build: a logs-only connect-src (2026-12-06)

The owner decided that every product, the private family edition included, sends the play and speed reports to the
central Supabase project (`docs/telemetry.md`). The family build is cloud-less by design: no saves, no rooms, no
profiles, and `getSupabaseClient` returns `null` there. So the reports do not use the cloud client at all. They go
through `src/logsend.js`, one plain `fetch` POST to `https://HOST/rest/v1/crash_reports` or `/rest/v1/perf_reports`
with the public key, asking for nothing back.

What changes in the family policy: `connect-src 'self' https://HOST` (it was `'self'`). No `wss://HOST`, so no
realtime channel can open; the anon key can only INSERT into the two report tables and read nothing
(`supabase/migrations/0011_telemetry_v16.sql`). Nothing about the family is in a report: the rows carry content ids
and numbers only, and the `product` column says `family`. With "Send play and speed reports" off (Settings), no
request is made. `test/csp.test.js` pins the family policy to exactly `'self'` plus the https origin.

## Inline handlers removed

The four inline `onerror=` attributes (place pictures in `src/ui/dressingroom.js` x2, `src/ui/homebase.js`,
`src/ui/placecard.js`) are now `data-hide-on-error` / `data-remove-on-error`, handled by one capture-phase `error`
listener on `document` (`watchBrokenPictures` in `src/ui/placecard.js`, installed on import; `homebase.js` imports it
for the effect). `error` does not bubble, so the listener has to capture. Behaviour is identical: the picture is
hidden (`display:none`) or, in the homebase dock, removed. `test/csp.test.js` fails if any `on...="` attribute or
`javascript:` URL is added to a template under `src/`.

## iOS app

`ios/WhiskerWalk` serves the build from `whiskerwalk://app/` (`AppScheme.swift`, `BundleSchemeHandler.swift`). The
app build has no service worker and, like the website build, may have Supabase baked in. `'self'` should match the
custom scheme's own origin; because that is the one thing here that cannot be proved without a device or simulator,
`--mode ios` additionally lists `whiskerwalk://app` beside every `'self'` (the page's own origin, so it widens
nothing). The WKWebView `launch` message handler and `window.webkit.messageHandlers.haptic` are native bridges, not
network loads, and are unaffected by CSP. **Unverified on a device**: check the first launch after the change.

## Android app

`android/` serves the build from `https://appassets.androidplatform.net/assets/web/` (androidx.webkit
`WebViewAssetLoader`, `MainActivity.kt`). That is a real https origin to the page, so `'self'` matches it and
**nothing in the policy is changed** for `--mode android`; the Supabase origins are added from `VITE_SUPABASE_URL`
as for the website, so cloud saves connect the same way (`test/androidshell.test.js` pins both). The
`window.WhiskerAndroid` interface (`haptic`, `painted`) is a native bridge, not a network load, and CSP does not
touch it. **Unverified on a device**: the shell has not been compiled yet.

## What this does not cover

- Style injection (above). Framing/clickjacking and reporting (meta limitation).
- Anything a browser loads before the meta is parsed: the meta is the first element after `charset`.
- `localStorage` is still readable by any script that runs; the policy's job is to stop one from running.

## How it was proved (2026-11-29, Chromium via Playwright, SwiftShader WebGL)

Production build with a stand-in `VITE_SUPABASE_URL=https://abcd.supabase.co`, served under `/whisker-walk/`; a
`securitypolicyviolation` listener plus console, page-error and failed-request capture; requests to the Supabase
origin answered by a route stub. Walked: home, dressing room, Change place map and a place card, the Menu sheets
album, sound & controls, grown-ups and skills, and a walk in five places (neighborhood for 20 s, then reef, moon,
market, snowville for 6 s each) driving the cat with the keys. **Zero violations.** With every place picture
blocked, the picture on the home card, the dock and the map's place card was hidden or removed, as the old
`onerror` did. Negative controls on the same page were all blocked and reported: an inline script, an inline
`onerror`, `eval`, a foreign script, `fetch` and `WebSocket` to another origin; `fetch` to the Supabase origin was
allowed (200 from the stub) and the game's own Supabase requests went out (2-3 per page).

Not proved: a real Supabase project (the stub answered; the Realtime `wss` handshake could not complete here because
the sandbox proxy refuses it, and that failure is a proxy error, not a CSP violation); the iOS app on a device or
simulator; Safari/WebKit (only Chromium ran); the service worker under the policy (website build only; no violation was reported while it
registered, but its offline caching was not exercised); the Menu sheets not listed above.
Rerun the same way after any change to loading, to `index.html`, or when adding a third-party origin (add it in
`vite.config.js`, not by loosening a directive).
