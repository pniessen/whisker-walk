// The Board console build (`npm run build:board`, trial). Loaded only in that mode (src/main.js), so no other
// build carries the Board SDK. Off the console (`vite --mode board` in a browser) it does nothing.
//
// What it does on the console:
// 1. The system menu: Quit lands back in the console's launcher (Board.application.quit, never window.close).
// 2. Touch: Board reports fingers through its own bridge (Board.input). If the WebView also sends ordinary browser
//    touch events, the game's own touch controls (src/ui/touchui.js) just work and this stays out of the way. If it
//    does not, each Board finger is replayed as browser touch events (and a click for a short tap) on whatever is
//    under it, so the game sees the same events a phone would send.
// 3. A trial readout in the console log (`board-connect logs <appId>`): the GPU, the screen, the frame rate every
//    5 seconds (screen refreshes and the longest stall; the game's own frame times are in the mirrored perf rows), and
//    which touch path is in use.
import { Board, BoardContactPhase } from '@board.fun/web-sdk';
import { loadRows } from '../perflogcore.js';
import { safeStorage } from '../safestorage.js';
import { forceTv, getProfile } from '../profile.js';
import { startBoardSaves, watchWrites } from './save.js';
import { RAW_STORAGE } from '../playerboot.js';
import { watchStuckTouches } from './stuck.js';
import { settleWithin, watchPause } from './lifecycle.js';
import { decidePath, onNativeTouch } from './touchpath.js';
import { createTouchPlay, BOARD_TAP_PX } from './touchplay.js';
import { createEdgeTray } from './tray.js';
import { createPieceTracker } from './pieces.js';
import { createSpotter, spotterOn } from './spotter.js';
import { tracksFor, applyTracks, tracksKey, reportsButton, toggleReports, REPORTS_BUTTON } from './menu.js';
import { decide, apply as applyProfile, readMap } from './profiles.js';
import { readIndex, MAX_PLAYERS } from '../players.js';
import { SAVE_KEY } from '../progression.js';
import { BUILD_STAMP } from '../buildstamp.js';

const log = (/** @type {unknown[]} */ ...a) => console.log('[board]', ...a);
const TAP_PX = BOARD_TAP_PX; // a finger that moved less than this (CSS px) and lifted within TAP_MS is a tap: it also clicks
const TAP_MS = 500;
const NATIVE_WAIT_MS = 400; // how long after a Board finger lands to wait for the browser's own touch event (a busy start-up is slow)

/**
 * @param {{ settings?: import('./menu.js').SettingsLike, applySettings?: () => void, onVolumeHeard?: () => void, getSession?: () => unknown, player?: import('./touchplay.js').WalkPlayer & { engaged: boolean }, camera?: import('three').Camera, act?: (name: string) => void, zoomBy?: (dir: number) => void, ping?: () => void, home?: () => void, photo?: () => void, hold?: (on: boolean) => void }} [game]  main.js's settings and their applier, and what the walk is made of (boardWalk)
 */
export function startBoard(game = {}) {
  if (!Board.isOnDevice) {
    log('not on a Board: nothing to do');
    return;
  }
  // ?piecelab=1 (docs/board/): the read-only piece lab instead of everything below, so no save or profile is touched.
  if (new URLSearchParams(location.search).get('piecelab') === '1') {
    import('./piecelab.js').then((m) => m.startPieceLab({ board: Board, doc: document, log })).catch((err) => log('piece lab failed', String(err)));
    return;
  }
  readout();
  bigText();
  perfMirror();
  const saves = boardSaves();
  boardProfiles(saves);
  const stuck = watchStuckTouches({ win: window, doc: document, log });
  const play = touchPlay(game);
  edgeTray();
  const pause = watchPause({ win: window, doc: document, hold: (on) => game.hold?.(on), release: (why) => { stuck.releaseAll(why); play?.reset(); }, log });
  pauseMenu(saves, stuck, game, play, pause);
  touchBridge(stuck, play);
}

// The cats' second home: Board.save (src/board/save.js). Resolves to the mirror, or null when it is not running.
function boardSaves() {
  // The raw store, not window.localStorage: for a second or later player that is a view of their keys alone
  // (src/players.js), and the Board save must hold every player's cat.
  const storage = RAW_STORAGE ?? safeStorage();
  return startBoardSaves({
    save: Board.save, ready: () => Board.session.areServicesReady(), storage, log,
    reload: () => location.reload(), version: String(BUILD_STAMP).slice(0, 32),
  }).then((m) => {
    if (m) {
      watchWrites(storage, m);
      m.flush(); // a first install has no Board save yet: write one now, not at the game's next write
      document.addEventListener('visibilitychange', () => { if (document.hidden) m.flush(true); });
      window.addEventListener('pagehide', () => { m.flush(true); }); // the page may end without ever being hidden first
    }
    return m;
  }).catch((err) => { log('saves: failed to start', String(err)); return null; });
}

// Board profiles as the game's players (src/board/profiles.js): checked every 2 s while the home screen is up (a
// switch mid-walk waits for home, so a walk is never cut off), and the console's profile switcher shown only there
// (Board draws it top left, over the walk's HUD). Starts once the saves are settled: a restore reloads first.
/** @param {Promise<{ flush: (force?: boolean) => Promise<void> } | null>} saves */
function boardProfiles(saves) {
  const raw = RAW_STORAGE ?? safeStorage();
  const onHome = () => { const h = document.getElementById('homebase'); return !!h && !h.classList.contains('hidden'); };
  /** @type {string | null} */ let seen = null;
  /** @type {boolean | null} */ let switcher = null;
  let busy = false;
  const check = async () => {
    const home = onHome();
    if (home !== switcher) {
      switcher = home;
      try { if (home) Board.application.showProfileSwitcher(); else Board.application.hideProfileSwitcher(); } catch { /* not offered */ }
      document.documentElement.classList.toggle('board-switcher', home); // board.css keeps the corner it sits in clear
    }
    const prof = Board.session.getActiveProfile();
    avatarBadge(prof);
    const badge = document.getElementById('board-avatar');
    if (badge) badge.hidden = !home; // home screen only, never over a walk
    if (!home || busy) return;
    const id = prof?.playerId ?? null;
    if (id === seen) return;
    seen = id;
    if (!id) return;
    const plan = decide(readMap(raw), id, readIndex(raw), MAX_PLAYERS, prof?.type);
    if (plan.do === 'stay') return;
    log(`profiles: this profile -> ${plan.do}${'id' in plan ? ` ${plan.id}` : ''}`); // never the child's name
    if (!applyProfile(raw, id, plan, SAVE_KEY)) return;
    busy = true;
    const m = await saves;
    await m?.flush(); // the index and the map go to the Board before the reload
    location.reload();
  };
  saves.then((m) => {
    if (!m) { log('profiles: off (no Board saves)'); return; }
    check().catch((err) => log('profiles: failed', String(err)));
    setInterval(() => { check().catch((err) => log('profiles: failed', String(err))); }, 2000);
    // Back from the console's own profile switcher or the launcher: look at once, not at the next 2 s tick.
    const again = () => { if (!document.hidden) check().catch((err) => log('profiles: failed', String(err))); };
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
  });
}

// The Board profile's picture, a small badge by the cat's name on the home screen (board.css .board-avatar). The picture is a
// data URI from the console, set as an image's src (never markup) and only if it is a PNG data URI; shown on home only.
/** @type {string | null} */ let badgeFor = null;
/** @param {{ playerId: string } | null | undefined} prof */
function avatarBadge(prof) {
  const id = prof?.playerId ?? null;
  if (id === badgeFor) return;
  badgeFor = id;
  const old = document.getElementById('board-avatar');
  if (!prof) { old?.remove(); return; }
  Board.avatar.forPlayer(/** @type {import('@board.fun/web-sdk').BoardPlayer} */ (prof)).then((uri) => {
    if (badgeFor !== id || typeof uri !== 'string' || !uri.startsWith('data:image/png;base64,')) return;
    const img = /** @type {HTMLImageElement} */ (old ?? document.createElement('img'));
    img.id = 'board-avatar';
    img.alt = '';
    img.src = uri;
    img.hidden = !document.documentElement.classList.contains('board-switcher');
    if (!img.parentNode) document.body.appendChild(img);
  }).catch(() => { /* no picture: no badge */ });
}

// TV mode's large type, without the rest of TV mode. Its look is plain CSS under html.tv, sized by --tv-s
// (src/tv/tv.css, fonts.css); its controller parts (button pictures, the letter picker, longer toasts) are
// JavaScript in src/tv/index.js, which is not loaded here, so touch play is unchanged. The Board is read from
// arm's length rather than a sofa, so the scale is a little under TV's, and it has a bezel instead of TV
// overscan, so the 5 % safe margins shrink to a sliver.
const BOARD_TEXT_SCALE = 1.3; // 1.3 x TV mode's 1080p size: body text 31 px, capitals about 6 mm on the 24-inch glass (93 ppi), read from 60-90 cm. 1 read like a phone from across the table (owner playtest 2026-12-06)
function bigText() {
  Promise.all([import('../tv/fonts.css'), import('../tv/tv.css')]).then(() => import('./board.css')).then(() => {
    const root = document.documentElement;
    root.style.setProperty('--tv-s', String(BOARD_TEXT_SCALE));
    root.style.setProperty('--tv-safe-x', '1.5vw');
    root.style.setProperty('--tv-safe-y', '2vh');
    // The Board is a TV as far as the device profile goes (src/profile.js): the profile owns the html classes and
    // rewrites them when its guess changes (a first touch made it 'tablet', which took html.tv off). Telling it keeps
    // html.tv. Only the profile: TV mode itself (src/tv/index.js, pad prompts) loads from its own switch, never here.
    forceTv(true, document);
    // The large type lands after the home screen has laid out: a resize makes anchored pieces (the visit bubble
    // beside the cat) measure again, or they keep their small-type places and sit over the bigger top bar.
    window.dispatchEvent(new Event('resize'));
    log(`big text on (scale ${BOARD_TEXT_SCALE}, profile ${getProfile()})`);
  }).catch((err) => log('big text failed', String(err)));
}

// The game's own performance log (src/perflog.js) keeps its rows on the device only. On the console nobody can open
// that storage, so each new row is also printed to the console log, where `board-connect logs` reads it.
function perfMirror() {
  const storage = safeStorage();
  let seen = loadRows(storage).length;
  log(`perf log: ${seen} row(s) already on this Board`);
  setInterval(() => {
    const rows = loadRows(storage);
    if (rows.length < seen) seen = 0; // the log was cleared or trimmed
    for (const row of rows.slice(seen)) log('perf row', JSON.stringify(row));
    seen = rows.length;
  }, 10000);
}

/**
 * @param {Promise<{ flush: (force?: boolean) => Promise<void> } | null>} saves
 * @param {ReturnType<typeof watchStuckTouches>} stuck
 * @param {{ settings?: import('./menu.js').SettingsLike, applySettings?: () => void, onVolumeHeard?: () => void, home?: () => void, photo?: () => void, hold?: (on: boolean) => void }} game
 * @param {ReturnType<typeof createTouchPlay> | null} play
 * @param {ReturnType<typeof watchPause>} pause
 */
function pauseMenu(saves, stuck, game, play, pause) {
  try {
    const { settings, applySettings, onVolumeHeard } = game;
    // Quit and "Save & quit" both keep the cat first (below).
    // "Turn the screen around" for a child on the far edge of the table (board.css html.flipped; the touch controls
    // turn with it, src/touchinput.js pagePoint). Not kept: every launch starts the right way up.
    // "Joystick or finger": the walk's touch controls as on a phone, or the finger leading the cat (src/board/touchplay.js). Not kept either.
    // The last button is the one "Send play and speed reports" switch (docs/telemetry.md), so a family can turn it off here too.
    const buttons = () => [...(game.home ? [{ id: 'home', title: 'Home', icon: '' }] : []), ...(game.photo ? [{ id: 'photo', title: 'Photo mode', icon: '' }] : []), { id: 'flip', title: 'Turn the screen around', icon: 'circulararrow' }, ...(play ? [{ id: 'controls', title: 'Joystick or finger', icon: '' }] : []), ...(settings ? [reportsButton(settings)] : [])];
    Board.pause.setContext({ gameName: 'Whisker Walk', offerSaveOption: true, customButtons: buttons(), ...(settings && { audioTracks: tracksFor(settings) }) });
    // The home screen's own Settings move the same two volumes and the same reports switch: keep the menu showing them.
    let shown = settings ? tracksKey(settings) : '';
    let reportsShown = settings?.get('crashUpload') === true;
    if (settings) {
      setInterval(() => {
        const now = tracksKey(settings);
        const reports = settings.get('crashUpload') === true;
        if (now === shown && reports === reportsShown) return;
        shown = now;
        reportsShown = reports;
        try { Board.pause.updateContext({ audioTracks: tracksFor(settings), customButtons: buttons() }); } catch { /* the next change tries again */ }
      }, 2000);
    }
    Board.pause.onResult((r) => {
      log('pause menu:', r.action, r.audioTracks ? JSON.stringify(r.audioTracks) : '(no sliders)');
      // Board reports the sliders only when the menu closes (pause.d.ts: "before dismissing"), never while one is
      // dragged, so nothing changes while it is open. A chime at the new Sounds volume makes the change heard at once.
      if (settings && applyTracks(settings, r.audioTracks)) {
        applySettings?.();
        onVolumeHeard?.();
        shown = tracksKey(settings);
        log(`pause menu: volume now sounds ${Math.round(Number(settings.get('volume')) * 100)}, music ${Math.round(Number(settings.get('musicVolume')) * 100)}`);
      }
      // The menu took the glass: any finger the game still holds (the joystick) was lifted while it was open.
      pause.resume('menu result'); // whatever the menu was, it is closed now
      if (r.action === 'resume' || r.action === 'custom_button') { stuck.releaseAll('system menu closed'); play?.reset(); }
      if (r.action === 'custom_button' && r.customButtonId === 'controls' && play) {
        play.setMode(play.mode === 'finger' ? 'joystick' : 'finger');
        document.documentElement.classList.toggle('board-joystick', play.mode === 'joystick');
        log(`controls: ${play.mode}`);
      }
      if (r.action === 'custom_button' && r.customButtonId === 'home') game.home?.(); // ends the walk; on the home screen already, nothing
      if (r.action === 'custom_button' && r.customButtonId === 'photo') game.photo?.(); // one photo of what is in the middle of the view
      if (r.action === 'custom_button' && r.customButtonId === REPORTS_BUTTON && settings) {
        const on = toggleReports(settings);
        reportsShown = on;
        applySettings?.();
        try { Board.pause.updateContext({ customButtons: buttons() }); } catch { /* the interval puts it right */ }
        log(`play and speed reports ${on ? 'on' : 'off'}`);
      }
      if (r.action === 'custom_button' && r.customButtonId === 'flip') {
        const on = document.documentElement.classList.toggle('flipped');
        window.dispatchEvent(new Event('resize'));
        log(`screen turned ${on ? 'around' : 'back'}`);
      }
      // Quit keeps the cat first: the last few seconds of play may not be on the Board yet.
      // Never longer than QUIT_WAIT_MS: a save that does not settle must not trap the player in the game.
      if (r.action === 'quit' || r.action === 'save_and_quit') settleWithin(saves.then((m) => m?.flush(true))).then((how) => { if (how !== 'done') log(`quit: the save ${how}; quitting anyway`); Board.application.quit(); });
    });
  } catch (err) {
    log('pause menu failed', String(err));
  }
}

/**
 * The walk the glass steers, or null when there is none to steer (home, or the pause card is up). The camera is the game's own: a walk's
 * session has none, and without it no finger can lead (2026-12-27: every touch threw and the cat sat still, in every place).
 * @param {NonNullable<Parameters<typeof startBoard>[0]>} game
 */
export function boardWalk({ getSession, player, camera, act }) {
  if (!getSession || !player || !camera || !act) return null;
  return () => {
    const session = /** @type {import('./touchplay.js').WalkSession | null | undefined} */ (getSession());
    return session && player.engaged ? { player, session, camera, act } : null;
  };
}

// Finger leads, tap to walk, two fingers for the camera (src/board/touchplay.js). Null when the walk's HUD is not there.
/** @param {NonNullable<Parameters<typeof startBoard>[0]>} game */
function touchPlay(game) {
  const root = document.getElementById('hud');
  const wrap = root?.querySelector('.touch-ui');
  const getWalk = boardWalk(game);
  if (!root || !wrap || !getWalk || !game.zoomBy) { log('touch play: off (no HUD)'); return null; }
  // ?spotter=1: a second finger is a helper, not the camera (src/board/spotter.js)
  const spotter = spotterOn(location.search) ? createSpotter({ getWalk, size: () => ({ w: window.innerWidth, h: window.innerHeight }), draw: (m) => drawSpots(root, m), drawTrail: (d) => drawTrail(root, d), sound: () => game.ping?.() }) : undefined;
  const play = createTouchPlay({ root, wrap: /** @type {HTMLElement} */ (wrap), getWalk, onZoom: game.zoomBy, spotter, ring: (x, y, kind) => ring(root, x, y, kind), sound: () => game.ping?.(), toyMark: (t) => toyMark(root, t) });
  log('touch play: finger leads, tap to walk');
  return play;
}

// The walk's buttons again along the top edge, turned for a child across the table (src/board/tray.js).
function edgeTray() {
  const wrap = /** @type {HTMLElement | null} */ (document.querySelector('#hud .touch-ui'));
  log(wrap && createEdgeTray({ wrap }) ? 'edge tray: on' : 'edge tray: off (no walk buttons)');
}

// A soft ring where a finger tapped (board.css .board-ring): a paw-print bloom for a walk, a faint one for a place that cannot be reached.
/** @param {HTMLElement} root @param {number} x @param {number} y @param {string} kind */
function ring(root, x, y, kind) {
  const el = document.createElement('div');
  el.className = `board-ring board-ring-${kind}`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  root.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

// The helper's rings (board.css .board-spot): one element per ring, moved to where its thing is on the glass each frame, faded at the end.
/** @param {HTMLElement} root @param {{ x: number, y: number, kind: string, alpha: number }[]} marks */
function drawSpots(root, marks) {
  const have = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('.board-spot')]);
  while (have.length > marks.length) /** @type {HTMLElement} */ (have.pop()).remove();
  while (have.length < marks.length) { const el = document.createElement('div'); root.appendChild(el); have.push(el); }
  marks.forEach((m, i) => {
    const el = have[i];
    el.className = `board-spot board-spot-${m.kind}`;
    el.style.left = `${m.x}px`;
    el.style.top = `${m.y}px`;
    el.style.opacity = String(m.alpha);
  });
}

// The helper's drawn trail (board.css .board-trail): one soft dot per point, faded at the end.
/** @param {HTMLElement} root @param {{ x: number, y: number, alpha: number }[]} dots */
function drawTrail(root, dots) {
  const have = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('.board-trail')]);
  while (have.length > dots.length) /** @type {HTMLElement} */ (have.pop()).remove();
  while (have.length < dots.length) { const el = document.createElement('div'); el.className = 'board-trail'; root.appendChild(el); have.push(el); }
  dots.forEach((d, i) => { const el = have[i]; el.style.left = `${d.x}px`; el.style.top = `${d.y}px`; el.style.opacity = String(d.alpha); });
}

// The toy's halo under a piece (board.css .board-toy): the plastic hides the ground under it, so the ring is wider than the piece.
/** @param {HTMLElement} root @param {{ x: number, y: number } | null} t */
function toyMark(root, t) {
  let el = /** @type {HTMLElement | null} */ (root.querySelector('.board-toy'));
  if (!t) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'board-toy'; root.appendChild(el); }
  el.style.left = `${t.x}px`;
  el.style.top = `${t.y}px`;
}

function readout() {
  let gpu = 'unknown';
  try {
    const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    gpu = gl ? String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : 'no webgl';
  } catch { /* keep unknown */ }
  log(`sdk ${Board.sdkVersion} | gpu ${gpu} | css ${innerWidth}x${innerHeight} | dpr ${devicePixelRatio} | screen ${screen.width}x${screen.height}`);
  log(`ua ${navigator.userAgent}`);
  let frames = 0;
  let worst = 0;
  let last = performance.now();
  let since = last;
  const tick = (/** @type {number} */ now) => {
    frames++;
    worst = Math.max(worst, now - last);
    last = now;
    if (now - since >= 5000) {
      const mem = /** @type {{ memory?: { usedJSHeapSize: number } }} */ (/** @type {unknown} */ (performance)).memory;
      log(`screen refreshes ${((frames * 1000) / (now - since)).toFixed(1)}/s (not the game's frame rate: see perf rows) | longest stall ${worst.toFixed(0)} ms${mem ? ` | js heap ${(mem.usedJSHeapSize / 1048576).toFixed(0)} MB` : ''}`);
      frames = 0;
      worst = 0;
      since = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/**
 * @param {ReturnType<typeof watchStuckTouches>} stuck
 * @param {ReturnType<typeof createTouchPlay> | null} play
 */
function touchBridge(stuck, play) {
  const pieces = createPieceTracker(); // any piece on the glass is the cat's toy (src/board/pieces.js)
  let lastNative = -Infinity; // when the browser last sent its own touch or pointer event
  let mode = /** @type {import('./touchpath.js').TouchPath} */ ('deciding');
  // The browser's own touch events always win. A late one (a slow start-up made the decision below pick replay) means
  // every finger was reaching the game twice: the joystick and its copy read as a pinch, the zoom swung far and close and
  // the joystick dropped (owner report, Gorge, 2026-12-05). So the replayed copies end at once and replay stops for good.
  const seenNative = (/** @type {Event} */ e) => {
    if (!e.isTrusted) return;
    lastNative = performance.now();
    const next = onNativeTouch(mode);
    mode = next.mode;
    if (!next.endReplay) return;
    for (const [id, l] of [...live]) { live.delete(id); fire('touchcancel', l.target, [l.touch]); }
    log('touch path: the browser sends its own touch events after all (replay stopped)');
  };
  for (const t of ['touchstart', 'pointerdown']) window.addEventListener(t, seenNative, { capture: true, passive: true });

  /** @type {Map<number, { target: EventTarget, touch: Touch, x0: number, y0: number, t0: number }>} */
  const live = new Map();
  let frames = 0;

  const toCss = (/** @type {{ x: number, y: number }} */ c) => ({ x: c.x / devicePixelRatio, y: c.y / devicePixelRatio });
  const makeTouch = (/** @type {number} */ id, /** @type {EventTarget} */ target, /** @type {number} */ x, /** @type {number} */ y) => new Touch({ identifier: id, target, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y, radiusX: 8, radiusY: 8, force: 1 });
  const fire = (/** @type {string} */ type, /** @type {EventTarget} */ target, /** @type {Touch[]} */ changed) => {
    const all = [...live.values()].map((l) => l.touch);
    target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches: type === 'touchend' || type === 'touchcancel' ? all.filter((t) => !changed.includes(t)) : all, targetTouches: all.filter((t) => t.target === target), changedTouches: changed }));
  };

  const decide = (/** @type {number} */ landedAt) => {
    setTimeout(() => {
      if (mode !== 'deciding') return;
      mode = decidePath(mode, landedAt, lastNative);
      log(`touch path: ${mode === 'native' ? 'the browser sends its own touch events (no replay needed)' : 'replaying Board fingers as browser touch events'}`);
    }, NATIVE_WAIT_MS);
  };

  Board.input.subscribe((contacts) => {
    if (frames++ === 0) log('first Board input frame');
    stuck.feed(contacts.some((c) => c.glyphId === 0 && c.phase !== BoardContactPhase.Ended && c.phase !== BoardContactPhase.Canceled));
    const now = performance.now();
    if (play) {
      const toy = pieces.feed(contacts, now);
      play.setToy(toy ? { ...toCss(toy), touched: toy.touched } : null);
    }
    const seen = new Set();
    for (const c of contacts) {
      if (c.glyphId !== 0) continue; // fingers only; Pieces are not part of this game
      seen.add(c.contactId);
      const { x, y } = toCss(c);
      const prev = live.get(c.contactId);
      if (!prev && c.phase !== BoardContactPhase.Ended && c.phase !== BoardContactPhase.Canceled) {
        if (mode === 'deciding') decide(now);
        const target = document.elementFromPoint(x, y) || document.body;
        const touch = makeTouch(c.contactId, target, x, y);
        live.set(c.contactId, { target, touch, x0: x, y0: y, t0: now });
        if (mode === 'replay') fire('touchstart', target, [touch]);
        continue;
      }
      if (!prev) continue;
      if (c.phase === BoardContactPhase.Ended || c.phase === BoardContactPhase.Canceled) {
        end(c.contactId, prev, x, y, now, c.phase === BoardContactPhase.Canceled);
      } else if (x !== prev.touch.clientX || y !== prev.touch.clientY) {
        prev.touch = makeTouch(c.contactId, prev.target, x, y);
        if (mode === 'replay') fire('touchmove', prev.target, [prev.touch]);
      }
    }
    // A finger that vanished from the snapshot without an Ended frame still ends.
    for (const [id, prev] of live) if (!seen.has(id)) end(id, prev, prev.touch.clientX, prev.touch.clientY, now, false);
  });

  /** @param {number} id @param {{ target: EventTarget, touch: Touch, x0: number, y0: number, t0: number }} prev @param {number} x @param {number} y @param {number} now @param {boolean} cancel */
  function end(id, prev, x, y, now, cancel) {
    prev.touch = makeTouch(id, prev.target, x, y);
    const changed = [prev.touch];
    if (mode === 'replay') fire(cancel ? 'touchcancel' : 'touchend', prev.target, changed);
    live.delete(id);
    const tap = !cancel && Math.hypot(x - prev.x0, y - prev.y0) < TAP_PX && now - prev.t0 < TAP_MS;
    if (mode === 'replay' && tap && prev.target instanceof HTMLElement) prev.target.click();
  }
}
