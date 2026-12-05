// A window opened for development starts quiet (the owner, 2026-12-05), so the computer's sound can stay on for real play:
// the Claude app's own browser pane (its user agent names it), a page a testing tool drives (navigator.webdriver), a page
// the dev server serves, or any page with ?mute=1. ?sound=1 lets such a page play. Nothing here is saved: settings.js reads
// the game as muted until the player's first own choice (the M key, a Sound switch), which takes over and is kept.
// Real play (the website, the iPad app, a build served from another machine) never starts quiet.
export function startsQuiet({ userAgent = '', webdriver = false, search = '', devServer = false } = {}) {
  if (/[?&]sound=1\b/.test(search)) return false;
  return /[?&]mute=1\b/.test(search) || webdriver === true || / Claude\//.test(userAgent) || devServer;
}

// This page's answer (the browser's own facts; false where there is no browser, as under the tests).
export function pageStartsQuiet() {
  const nav = globalThis.navigator;
  const env = /** @type {{ DEV?: boolean, MODE?: string } | undefined} */ (import.meta.env);
  return startsQuiet({
    userAgent: typeof nav?.userAgent === 'string' ? nav.userAgent : '',
    webdriver: nav?.webdriver === true,
    search: typeof globalThis.location?.search === 'string' ? globalThis.location.search : '',
    devServer: !!env?.DEV && env?.MODE !== 'test',
  });
}
