import { BUILD_STAMP } from '../buildstamp.js';
import { escapeHtml } from '../game/util.js';
import { CATALOG, rankFor, asFiniteNonNeg } from '../progression.js'; import { themeCue } from '../music.js';
import { listPlayers, addPlayer, setActive, MAX_PLAYERS } from '../players.js';
import { menuThumbnails, fillFoundThumbs } from '../thumbnails.js';
import { validPetName, goodNewPetName, safeRemoteName, safeRemoteBreed } from '../net.js';
import { rosterChipHtml, joinTypedRoom } from './roomui.js';
import { metOnly, deviceMetPlayers } from '../metplayers.js';
import { activeCat, ownRole, ownRoleStep } from '../customcats.js';
import {
  WALKING_NAME, WALKING_NAME_HELP, WALKING_NAME_SAFETY, WALKING_NAME_RULE, walkingNameIntro, offeredWalkingName,
} from './walkingname.js';
import { renderStarNamePicker, goldenFound, renderGoldenTallyHtml } from './hometabs.js';
import { HOME_SHEETS, MENU_TILES, GROWNUP_SHEETS, SHEET_ICON, SHEET_NAME, resolveSheet, PLACE_PICTURE, placeWhyLine } from './dressingroom.js';
import { createDressingRoom } from './dressingroomview.js';
import { registerMap } from '../gamepadnav.js';
import { WORLD_VIEW, ICON, STREET_ICON } from './territorymap.js';
import { worldMapModel, tapTargets, focusOf } from '../worldmap.js'; import { createWalkMapDoor } from './walkmaphook.js';
import { createCatStage } from './catstage.js';
import { buildCat } from '../cat/model.js';
import { candidateStarNames } from '../clannames.js';
import { ownClanTitle, alliesName } from '../clanhomes.js';
import { phrase, addPhrases } from '../clanphrases.js';
import {
  PICK_ATTR, MOMENT_ATTR, MOMENT_SEEN_KEY, clanPickerModel, clanMomentDue, renderClanMomentHtml, clanLineHtml, woodsOpen,
} from './clanpicker.js';
import { SKILLS, hasSkill } from '../skills.js';
import { editionTitle, gameTitle, placeName, effectiveArea } from '../edition.js';
import {
  sanitizeInviteCode, shouldPollPairing, pairingPending, pairingErrorLine, PAIRING_POLL_MS,
  theySaidNo, PAIR_DECLINED_LINE, tradeErrorLine, confirmClickAllowed,
  renderStartButtonHtml, renderPartnerWalkHtml, renderRoomTitleHtml,
} from './colonypanel.js';
import { sheets, loadSheetKit, lateSheetHtml, frameMap, prefetchKitWhenIdle } from './sheetseam.js'; // the Journal, things to wear and gift-code drawing: a lazy chunk
import { goldForEdition } from '../goldmice.js';
import { usageHtml } from '../usage.js';
import { isMilestone, welcomeLine } from '../visits.js';
import { createVisitCelebration } from './visitcelebration.js';
import { settingsSwitchHtml } from './screencards.js';
import { seriesAvailable, seriesMode, SERIES_ON } from '../wordset.js';
import { emptyStateHtml } from './emptystates.js';
import { PAW } from './pawicon.js';
import { createConfirmCard, spendAsk } from './confirmcard.js';
import { moveById } from '../fightmoves.js';
import { note, track } from '../diagnostics.js';
import { line as tutorialLine } from '../tutorialwords.js';
import { tvState, tvHooks } from '../tvseam.js';
import { hintMax } from '../hints.js';
import { nextThing, nextThingHtml, NEXT_ATTR, loadPointer } from './nextthing.js';
import { createHomeParty, birthdayPartyOn, partyBannerText, partyCatName, presentDue } from './party.js';
import { BIRTHDAY_EVENT, localDay } from '../giftevents.js';
import { birthdayDue } from '../birthday.js';
import { activeHolidays } from '../holidays.js';
import './placecard.js'; // installs the document-wide broken-picture fallback (data-remove-on-error); no inline onerror under the CSP

const LEVEL_ICON = { best: '💕', friend: '♥', met: '♡' };

// The top bar's visit pill: "🐾 Visit 23", or "🎉 Visit 30" on a milestone
// visit; nothing before the first visit. A quiet HUD pill (Launch A: pink is
// Start's alone). visits comes from the save, so it is coerced to a whole
// number before it reaches innerHTML.
export function visitBadgeHtml(visits) {
  const n = Math.floor(asFiniteNonNeg(visits, 0));
  if (n < 1) return '';
  return isMilestone(n)
    ? `<div class="hb-pill dr-visit milestone">🎉 Visit ${n}</div>`
    : `<div class="hb-pill dr-visit">${PAW} Visit ${n}</div>`;
}

// How long the welcome line stays before it is removed (its CSS fade ends
// just before this).
const WELCOME_MS = 4600;

// last_seen (profiles) / a fetch timestamp rendered as a short relative
// string ("2h ago"). Anything not a valid date collapses to '' rather than
// "NaNh ago".
function relativeTime(iso) {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

// same 1/3/6 ladder as LEVEL_ICON above, applied to a friendships row's
// greets count instead of a local friend's.
function heartFor(greets) {
  if (greets >= 6) return '💕';
  if (greets >= 3) return '♥';
  return '♡';
}

// Friend codes (Task 4): a code is just "CAT-" + the first 8 hex chars of
// a playerId (the first hyphen-free chunk of the underlying UUID) —
// normalizing strips a leading "CAT-" (any case), trims, and lowercases so
// it matches the lowercase hex `player_id` column that findByFriendCode's
// `like`-prefix query runs against (Postgres `like` is case-sensitive).
function normalizeFriendCode(input) {
  return String(input ?? '').trim().replace(/^cat-/i, '').toLowerCase();
}
const FRIEND_CODE_RE = /^[0-9a-f]{6,32}$/;

// settings: the createSettings(storage) handle (src/settings.js) — this
// module reads/writes it directly (settings.get/set/all), same "thin
// adapter, no local copy of the data" pattern sync/cloud already use here.
// onSettingsChange: called after every settings.set() from this screen so
// main.js can push the new value into audio/player/touchUI immediately —
// settings apply live, no walk restart or reload required.
// onVisitDen: the den button's own start callback (Task 7.2) — kept
// separate from onStartWalk (beginWalkFromHomebase) because the den never
// joins a room walk; main.js wires it to walk.js's beginDenWalk, which starts
// the den through startWalkWhenReady({ areaOverride: 'den' }) (waiting for the
// den to load if it has not), bypassing the host/joiner room branch
// onStartWalk goes through.
// colonySync (v21 Stream 2, game/colonysync.js) is optional: the Colony tab
// (Tasks 8-11) reads its status() and calls its actions.
// myId is the player id (main.js `pid`), passed explicitly because the cloud
// adapter above can be absent when multiplayer is off, and the Colony tab
// must still tell "my" finds and feeds from my partner's.
// toast(text) is optional: main.js's cloud toast, used for "You're sharing a
// colony with …". It is called with plain text and never with markup.
// onCelebrate() is optional: called when a visit celebration opens its present
// (or a style-B / cycle-back card shows) — main.js plays the unlock fanfare.
// The page title and the boot splash name the save's edition. index.html
// ships both neutral ("Whisker Walk 2"), because the splash is up before the
// save is read; every home-screen render fills them in, so the first render
// names the word set's one edition. (Legacy Edition is retired: there is one edition, so no argument.)
export function showEditionTitle(doc) {
  if (!doc) return;
  doc.title = gameTitle('canon');
  const word = doc.querySelector?.('#splash .splash-edition');
  if (word) word.textContent = editionTitle('canon');
  doc.getElementById?.('splash')?.setAttribute('aria-label', gameTitle('canon'));
}

// The once-per-device card for a player whose save came from Legacy Edition (retired 2026-11-28, docs/superpowers/specs/2026-11-28-legacy-retirement-design.md).
// Plain words, no series word in it, so it reads the same in both word sets. The owner approves the text.
const MOVED_TITLE = 'Legacy Edition has moved on';
const MOVED_TEXT = 'Nothing is lost. Your cat, your paws, your outfits and every place you opened are all still yours. There are new places to find on the map, and more golden mice to look for, so your count may look bigger. Have fun!';

// createHomeBase takes one options object:
//   progression, album: the saved game and the photo album
//   onStartWalk: called to begin a walk; rooms, sync, cloud, colonySync: the
//     online pieces (each may be null)
//   onlineDelete (optional): game/onlinedelete.js, the Cloud save sheet's
//     "Delete my online data"; absent, the button isn't drawn
//   settings, onSettingsChange: the settings store and its change hook
//   onVisitDen: called to walk into a family den
//   onOpenDen (optional): opens the den sheet on this screen, no walk; called with { onWalkIn }.
//     Absent, the My den button and tile walk straight in as they did.
//   myId: this player's id; toast: shows a short message
//   onCelebrate (optional): called when a milestone celebration starts
//   onCardsClosed (optional): called when she dismisses the clan moment, so
//     main.js can show the news card that waited for it
//   haptics: whether this device can buzz at all (src/haptics.js); the
//     Vibration switch is only drawn where it can
//   nearby: game/nearby.js, the rooms the app found on the local network.
//     Absent, or not available (Safari, desktop), nothing of it is drawn
//   metPlayers: src/metplayers.js (the device's own list when absent)
export function createHomeBase({ players = /** @type {{ raw: Storage, saveKey: string } | null} */ (null), progression, album, onStartWalk, rooms, sync, onlineDelete = /** @type {ReturnType<typeof import('../game/onlinedelete.js').createOnlineDelete> | null} */ (null), cloud, settings, onSettingsChange, onTvChange = /** @type {((on: boolean) => void) | null} */ (null), onVisitDen, onOpenDen = /** @type {((o: { onWalkIn: () => void }) => void) | null} */ (null), colonySync, myId, toast, onCelebrate, onBirthdaySong, onAudioWake, onCardsClosed, haptics: canBuzz = false, nearby = /** @type {ReturnType<typeof import('../game/nearby.js').createNearby> | null} */ (null), metPlayers = null, getIsTouch = () => false, reload = () => globalThis.location?.reload?.(), family = /** @type {{ tryCode: (normalized: string) => Promise<"no" | "unlocked" | "unsupported"> } | null} */ (null), onWordsChange = /** @type {(() => void) | null} */ (null) }) {
  const met = () => metPlayers ?? deviceMetPlayers();
  const root = /** @type {HTMLElement} */ (document.getElementById('homebase'));
  let petNameError = /** @type {string | null} */ (null);
  let joinError = /** @type {string | null} */ (null);
  // She was sent to the name box with no friend name: Play together says
  // why above it until she has one. 'walk' (Host, Join, a nearby Join) or
  // 'colony' (the Colony sheet's button); false when she just opened it.
  let nameNeeded = /** @type {any} */ (false);
  // Play together's two view flags (menu review #8), both back to false when
  // the sheet closes: Join a room was tapped, so the room-code box shows under
  // the two choices; the ✏️ on her saved friend name was tapped, so the name
  // box shows again with it filled in.
  let joinOpen = false;
  let editingName = false;
  // The room code she has typed, kept as pairCode is: a re-render (the name
  // box she is sent to, a saved name, closing and opening the box again) must
  // not lose it. Cleared when the sheet closes.
  let joinCodeDraft = '';
  // v21 Stream 5: the home screen is the dressing room (openSheet null) or
  // one sheet from HOME_SHEETS.
  let openSheet = /** @type {string | null} */ (null);
  // Day or dusk, chosen in Change place: remembered across renders and walks
  // for this session (home shows a moon while it stands), never saved. It
  // only counts while the Glow Collar is on.
  let duskWanted = false;
  // A place's code is loading (F6): Start waits and says so. The walk lifecycle sets and clears it.
  let gettingReady = false;
  // "Play the first walk again" was pressed on this visit: its one line shows.
  let replayNote = false;
  let shown = false; // between show() and hide()

  // Gift-code box (its own sheet). Typed text, the last result and the busy flag
  // live here because render() rebuilds the panel.
  let redeemer = /** @type {ReturnType<NonNullable<typeof sheets.kit>['createRedeemer']> | null} */ (null); // made on the first submit, once the kit is here
  let redeemText = '';
  let redeemResult = /** @type {{ kind: string } | null} */ (null);
  let redeemBusy = false;

  // The birthday party (ui/party.js) while the birthday is on: the banner and
  // balloons on the hero stage (put back after every render), a confetti
  // burst on each open and when a code is opened, and the music-box song once
  // a day (the day kept on this device only), on the first tap at home: a
  // browser lets sound start only from a tap.
  const reducedNow = () => !!settings?.all?.()?.reducedMotion
    || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const party = createHomeParty({ reduced: reducedNow });
  const SONG_DAY_KEY = 'whisker-walk-bday-song';
  const songStore = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
  const songPlayedToday = () => { try { return songStore()?.getItem(SONG_DAY_KEY) === localDay(); } catch { return false; } };
  const partyOn = () => birthdayPartyOn(progression);
  // The day is spent only when the song really played (muted, or music at
  // 0, it waits for a later tap when she is home again).
  function playBirthdaySong() {
    let played = 0;
    try { played = Number(onBirthdaySong?.()) || 0; } catch (err) { console.warn('Whisker Walk: the birthday song failed', err); note('audio', err); }
    if (played > 0) { try { songStore()?.setItem(SONG_DAY_KEY, localDay()); } catch { /* this visit only */ } }
  }
  let songArmed = false;
  function onSongTap() {
    document.removeEventListener('pointerdown', onSongTap, true);
    document.removeEventListener('keydown', onSongTap, true);
    songArmed = false;
    try { onAudioWake?.(); } catch { /* the song just stays quiet */ }
    // After the tap has done its work: a tap on Start leaves home, and the
    // song waits for the next time she is home (show() arms it again).
    setTimeout(() => {
      if (homeVisible() && partyOn() && !songPlayedToday()) playBirthdaySong();
    }, 0);
  }
  function armSong() {
    if (songArmed || !partyOn() || songPlayedToday()) return;
    songArmed = true;
    document.addEventListener('pointerdown', onSongTap, true);
    document.addEventListener('keydown', onSongTap, true);
  }
  // The present (ui/party.js presentDue): one tap opens it with a burst and
  // the fanfare (muted, silent), and the birthday kitten is hers and on show.
  // The kitten is hers the moment the box is tapped; she stays on the cat she
  // was playing, and the kitten's new tile in the picker glows for a moment
  // after the 0.9 s of unwrapping (newCatUntil, put back after each render).
  let newCat = /** @type {string | null} */ (null);
  let newCatUntil = 0;
  function openPresentNow(box) {
    const cat = progression.openPresent(BIRTHDAY_EVENT);
    if (!cat) { box?.remove?.(); return; }
    newCat = cat;
    newCatUntil = Date.now() + 900 + 3600;
    // the glow goes when its time is up, whatever renders there were
    setTimeout(() => { try { root.querySelector('.party-new')?.classList.remove('party-new', 'still'); } catch { /* a nicety */ } }, 900 + 3600);
    party.burst();
    try { onCelebrate?.(); } catch (err) { console.warn('Whisker Walk: the present sound failed', err); note('audio', err); }
    setTimeout(() => {
      if (!homeVisible()) return; // a walk started: home shows her when it is back
      render();
      try { toast?.(phrase('present.opened', CATALOG.cats[cat].name)); } catch { /* a toast is never worth a crash */ }
    }, reducedNow() ? 0 : 900);
  }
  function syncParty() {
    if (newCat && Date.now() < newCatUntil) {
      try {
        const tile = root.querySelector(`[data-dr-cat="${newCat}"]`);
        if (tile && !tile.classList.contains('party-new')) {
          tile.classList.add('party-new');
          if (reducedNow()) tile.classList.add('still');
          tile.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
        }
      } catch { /* a nicety */ }
    }
    const st = root.querySelector('#dr-stage');
    if (!st) return;
    const present = presentDue(progression) && !dressing?.ui?.wardrobe ? { label: phrase('present.label'), onOpen: openPresentNow } : null;
    if (partyOn() && !dressing?.ui?.builder) party.mount(st, partyBannerText(partyCatName(progression.state, CATALOG)), present);
    else party.unmount(st);
  }

  // Holiday flair (src/ui/holidayflair.js, a lazy chunk): only while a window is open and the Settings choice is not Off.
  let flairP = /** @type {Promise<typeof import('./holidayflair.js')> | null} */ (null);
  function syncFlair() {
    const pick = settings?.get?.('holidayDecor') ?? 'auto';
    if (pick === 'off' || !activeHolidays().length) return;
    (flairP ??= import('./holidayflair.js')).then((m) => m.mountFlair(root, { pick, reduced: reducedNow() })).catch((err) => { flairP = null; note('ui', err); });
  }

  // Colony pairing (Task 9). The draft code lives here, not in the DOM, because
  // render() rebuilds the panel (a roster change or a poll that found news
  // would otherwise wipe a half-typed code).
  let pairBusy = false;
  let pairError = /** @type {string | null} */ (null);
  let pairCode = '';
  let pairingWasPending = false; // a pairing was waiting when we last looked
  let lastPairStatus = /** @type {import('../types/net.js').PairingStatus | null} */ (null);     // the status noteColonyPairing last saw (for "they said no")
  let pairTimer = /** @type {ReturnType<typeof setInterval> | null} */ (null);          // THE single poll handle; null when not polling

  // Colony trading (Task 11). Kept here for the same reason as the draft code:
  // render() rebuilds the panel, which would reset the two selects and, worse,
  // forget that "Swap!" was clicked once and is waiting for its second click.
  let tradeBusy = false;
  let tradeError = /** @type {string | null} */ (null);
  let perfLogText = /** @type {string | null} */ (null);        // the Performance log summary, or the CSV when the clipboard is not available
  let crashReportText = /** @type {string | null} */ (null);    // the Copy report text, shown in a box when the clipboard is not available
  let tradeGive = /** @type {string | null} */ (null);          // the selected items, remembered across renders
  let tradeWant = /** @type {string | null} */ (null);
  let tradeConfirmId = /** @type {number | null} */ (null);     // the incoming offer whose first click was made
  let tradeConfirmShownAt = 0;   // when its confirm step appeared (ms): a double-tap must not reach "Yes"

  // Player pets 🐾🐾 (Task 3) — render() is synchronous and re-runs its
  // entire innerHTML on nearly every interaction (buy/equip/room changes),
  // so this section can't hold fetched data as component state the way
  // the Cloud sheet's state (cl) above: render() always emits a fresh "loading…"
  // placeholder with a stable id, and a separate async function fills it
  // in afterward. `playerPetsToken` guards re-entrancy — if render() (and
  // therefore loadPlayerPets()) runs again before an in-flight fetch
  // resolves, the stale fetch's token no longer matches and it no-ops
  // instead of writing fetched-for-the-old-DOM data into the new one.
  let playerPetsToken = 0;
  const playerPetNames = new Map(); // playerId -> safe name, from the last roster fetch
  // Fix wave #7: the roster is fetched once per open of My clan (two cloud
  // reads), not on every render while it is open. playerPetsDue is set on the
  // way into the sheet and spent by the next render that can fetch;
  // playerPetsShown keeps what the last fetch drew ({ roster, hidden } HTML,
  // or 'failed'), so a re-render redraws it with no "loading…" flicker.
  let playerPetsDue = false;
  let playerPetsShown = /** @type {{ roster: string, hidden: string } | 'failed' | null} */ (null);

  // Friend codes (Task 4) section state — mirrors the wt-*/joinError
  // pattern above: busy flag, an error string, and (once a code resolves
  // to a real, non-self profile) a pending confirm-card candidate.
  let friendCodeBusy = false;
  let friendCodeError = /** @type {string | null} */ (null);
  let friendCodeCandidate = /** @type {{ playerId: string, petName: string, breed: string } | null} */ (null); // { playerId, petName, breed } | null
  let friendCodeSuccess = /** @type {string | null} */ (null); // short "Added X!" line shown once after confirm

  // Sync ☁️ section state: the sheet's state, drawn and changed by the lazy chunk
  // src/ui/catlogin.js (busy, error, status, preview, bringing, ...).
  const cl = { busy: false, error: /** @type {string | null} */ (null), status: /** @type {string | null} */ (null), preview: /** @type {unknown} */ (null), bringing: /** @type {{ name: string } | null} */ (null) };
  const RELOAD_AFTER_MS = 800; // long enough to read the words
  // Set while a loaded cat's key is adopted: the page reloads once (it reads the
  // cat's id at boot), and the sheet says "Bringing ... here" meanwhile.
  function bringHere() {
    cl.bringing = { name: progression.state.petName || '' };
    render();
    setTimeout(() => { try { reload(); } catch (err) { note('save', err); } }, RELOAD_AFTER_MS);
    // if the page did not reload after all, the sheet comes back rather than stick
    setTimeout(() => { if (cl.bringing) { cl.bringing = null; render(); } }, RELOAD_AFTER_MS + 5000);
  }
  let backupMsg = /** @type {string | null} */ (null); // the result line after putting a kept copy back
  let deleteMsg = /** @type {string | null} */ (null); // the result line after "Delete my online data"
  let deleting = false; // that delete is on its way (cl.busy is set too)

  // The cats in the room this child can see: a hidden visitor (src/blocklist.js)
  // is not listed or named.
  const roomCats = (roster) => roster.filter((p) => !cloud?.isBlocked?.(p?.playerId));

  // "<Name> joined" for each cat that comes into the room after this child,
  // so she always knows who is there. Whoever was already in it when she
  // arrived is in the list she sees, so is not toasted.
  let arrivalsRoom = /** @type {{ code: string, ids: Set<string> } | null} */ (null); // { code, ids }
  function noteRoomArrivals() {
    const st = rooms.getState();
    if (!st) { arrivalsRoom = null; return; }
    const cats = roomCats(st.roster).filter((p) => p?.playerId !== myId);
    if (!arrivalsRoom || arrivalsRoom.code !== st.code) {
      arrivalsRoom = { code: st.code, ids: new Set(cats.map((p) => p.playerId)) };
      return;
    }
    for (const p of cats) {
      if (arrivalsRoom.ids.has(p.playerId)) continue;
      arrivalsRoom.ids.add(p.playerId);
      if (!homeVisible()) continue; // in a walk, game/walk.js says it
      try { toast?.(`${safeRemoteName(p.petName)} joined 🐾`); } catch { /* a toast is never worth a crash */ }
    }
  }

  function renderWalkTogether() {
    if (!rooms || !rooms.available) {
      return `<div class="tag">multiplayer not configured</div>`;
    }
    const st = rooms.getState();
    const colony = progression.state.colony;
    if (st) {
      return `
        <div class="wt-room">
          <div class="wt-room-code">${renderRoomTitleHtml(st, colony)}</div>
          <div class="wt-roster">
            ${st.roster.length
              ? roomCats(st.roster).map((p) => rosterChipHtml(p, st, myId)).join('')
              : '<span class="tag">waiting for friends…</span>'}
          </div>
          ${nearby?.available && nearby.advertising() ? '<div class="tag wt-nearby-on">Nearby cats can join with one tap</div>' : ''}
          <button id="wt-leave">Leave room</button>
        </div>`;
    }
    const name = progression.state.petName ?? '';
    // a joiner with no valid pet name can never build a profile row (their
    // own recordGreet calls are denied server-side), so their greets would
    // silently fail — Join is gated the same as Host, not just Host. Both
    // stay tappable: with no name a tap leads to the name box (needName).
    const hasValidPetName = validPetName(name);
    // Paired siblings get their own room with nothing to type (Task 12).
    const pairWalk = renderPartnerWalkHtml({ status: colonySync ? colonySync.status() : null, colony, room: st });
    // Menu review #8, from the top. Play now: the two big choices (quiet, side
    // by side; pink is only on Start), the room-code box once Join a room is
    // tapped, the rooms found nearby, the walk with her sibling. Friends: her
    // friend name (the box until one is saved, then one row with a pencil),
    // the star names (Clan Edition), her friend code.
    return `
      <h3 class="wt-heading">Play now</h3>
      <div class="wt-choices">
        <button id="wt-host" class="wt-choice">Start a room</button>
        <button id="wt-join-open" class="wt-choice" aria-expanded="${joinOpen ? 'true' : 'false'}">Join a room</button>
      </div>
      ${joinOpen ? `<div class="wt-actions">
        <div class="code-field">
          <label class="code-label" for="wt-join-code">Room code</label>
          <div class="wt-join-row">
            <input type="text" id="wt-join-code" maxlength="12" placeholder="CODE" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Room code" class="wt-code-input wt-room-code-input" value="${escapeHtml(joinCodeDraft)}" />
            <button id="wt-join">Join</button>
          </div>
        </div>
      </div>` : ''}
      ${joinError ? `<div class="tag error wt-join-error">${escapeHtml(joinError)}</div>` : ''}
      ${nearby?.available ? `<div id="wt-nearby" class="wt-nearby">${nearbyRowsHtml()}</div>` : ''}
      ${pairWalk && hasValidPetName ? `<div class="wt-pair">${pairWalk}</div>` : ''}
      <h3 class="wt-heading">Friends</h3>
      ${hasValidPetName && !editingName ? renderSavedName(name) : renderNameBox(name, hasValidPetName)}
      ${renderStarNamePicker(candidateStarNames(myId), name)}
      ${cloud && cloud.available ? renderFriendCode() : ''}`;
  }

  // Her friend name, saved: one quiet row, and the ✏️ opens the box again.
  function renderSavedName(name) {
    return `
      <div class="wt-name-row">
        <span class="wt-name-saved">${escapeHtml(WALKING_NAME)}: <strong>${escapeHtml(name)}</strong></span>
        <button type="button" id="wt-name-edit" class="wt-name-edit" aria-label="Change your friend name">✏️</button>
      </div>
      ${petNameError ? `<div class="tag error">${escapeHtml(petNameError)}</div>` : ''}`;
  }

  // The name box. The line above it names it until a name is saved; after
  // that (the pencil reopened it) its label does.
  function renderNameBox(name, hasValidPetName) {
    // Walking a cat she made and named, with no friend name yet: that name
    // is offered as a button. A tap saves it; nothing saves it for her.
    const offered = offeredWalkingName(progression.state);
    return `
      ${hasValidPetName ? '' : `<p class="wt-first${nameNeeded ? ' wt-name-needed' : ''}">${escapeHtml(walkingNameIntro(nameNeeded, { touch: !!getIsTouch() }))}</p>`}
      <div class="wt-petname">
        ${hasValidPetName ? `<label class="wt-name-label" for="wt-petname-input">${escapeHtml(WALKING_NAME)}</label>` : ''}
        ${tvState.on && typeof tvHooks.picker === 'function' ? `<button type="button" id="wt-petname-open" class="wt-name-open">${escapeHtml(name || tvState.padLine?.('pad.picker.empty') || '')} ✏️</button>` : ''}
        <input type="text" id="wt-petname-input" maxlength="16" placeholder="Type a name" aria-label="${escapeHtml(WALKING_NAME)}" value="${escapeHtml(name)}" />
        <button id="wt-petname-save">Save</button>
        ${offered ? `<button type="button" id="wt-petname-use" class="wt-name-use">Use “${escapeHtml(offered)}”</button>` : ''}
        <div class="tag wt-name-hint">${escapeHtml(WALKING_NAME_HELP)} ${escapeHtml(WALKING_NAME_SAFETY)}</div>
        ${petNameError ? `<div class="tag error">${escapeHtml(petNameError)}</div>` : ''}
      </div>`;
  }

  // One row per room the app found nearby, each with its own Join. No row
  // when there is none: nothing says "searching", because most of the time
  // nobody is hosting and that is not a fault. The Join is never disabled:
  // with no cat name yet it leads to the name box instead (joinNearby).
  // Anyone near enough can put any cat's name on the air, so each row and
  // the card show the room code too, to check against the host's screen.
  const nearbyCodeLine = (code) => `Room ${code}: check it's the code on their screen`;
  function nearbyRowsHtml() {
    return /** @type {NonNullable<typeof nearby>} */ (nearby).rooms().map((r) => `<div class="wt-nearby-row">`
      + `<span class="wt-nearby-who">${PAW} <b>${escapeHtml(safeRemoteName(r.name))}</b> is exploring nearby</span>`
      + `<span class="wt-nearby-code">${escapeHtml(nearbyCodeLine(r.code))}</span>`
      + `<button class="primary wt-nearby-join" data-nearby-code="${escapeHtml(r.code)}">Join</button></div>`).join('');
  }

  // What follows a confirmed load: the key changed (one reload), or the home base is drawn again.
  function afterCloudConfirm(res) {
    backupMsg = null;
    if (!res.ok) cl.error = res.error;
    if (res.ok && res.reload) { bringHere(); return; }
    render();
    // A pre-update cloud save with Rosa equipped queued her farewell while
    // loading; say it now, over the freshly drawn home base. While a visit
    // celebration is up the notice would be refused, so leave it queued:
    // the celebration's close (visitboot's afterCards) shows it.
    if (res.ok && !visitOpen()) {
      const farewell = progression.takeFarewell();
      if (farewell) showNotice(farewell);
    }
  }

  // The Journal's passport page (src/passport.js) is a lazy chunk: it draws on the next render once it has come.
  let passport = /** @type {typeof import('../passport.js') | null} */ (null);
  let passportP = /** @type {Promise<void> | null} */ (null);
  function passportHtml(s) {
    if (passport) return passport.renderPassportHtml(s, { icons: { ...ICON, ...STREET_ICON }, name: (id) => placeName(id, s.edition, CATALOG), esc: escapeHtml });
    passportP ??= import('../passport.js').then((m) => { passport = m; if (openSheet === 'journal') render(); }).catch((err) => { passportP = null; note('ui', err); });
    return '';
  }

  // ---- My role (milestone 2 of "choose your cat's role", src/ui/rolecard.js) -------------------
  // The card, its name list and the step card are a lazy chunk, loaded when first wanted.
  let rolecard = /** @type {typeof import('./rolecard.js') | null} */ (null);
  let rolecardP = /** @type {Promise<typeof import('./rolecard.js') | null> | null} */ (null);
  const roleUi = { page: 0 };
  function loadRolecard() {
    return (rolecardP ??= import('./rolecard.js').then((m) => { rolecard = m; return m; })
      .catch((err) => { rolecardP = null; note('ui', err); return null; }));
  }
  function renderRole() {
    if (!rolecard) {
      loadRolecard().then((m) => { if (m && openSheet === 'role') render(); });
      return '<div class="sync-loading" aria-busy="true"></div>';
    }
    return rolecard.roleCardHtml(rolecard.roleCardModel(progression.state, roleUi.page));
  }
  // The card for an earned step: once per step per cat (the save's `seen`), after the other cards, never over a walk.
  let roleStepAsked = false;
  function showRoleStep() {
    if (!shown || !greeted || roleStepAsked || !homeVisible() || openSheet || dressing?.ui?.builder) return false;
    const due = ownRoleStep(progression.state);
    if (!due || momentEl || newsEl || noticeEl || visitOpen() || confirmCard.isOpen()) return false;
    roleStepAsked = true;
    loadRolecard().then((m) => {
      roleStepAsked = false;
      const card = m && shown && homeVisible() && !openSheet ? m.stepCard(progression.state, due.step) : null;
      if (!card || noticeEl || momentEl || newsEl || visitOpen() || confirmCard.isOpen()) return;
      themeCue('hook'); showNotice(card.line, { title: card.title, ok: card.ok, celebrate: !settings?.all?.()?.reducedMotion, onClose: () => progression.markRoleSeen(due.id, due.step) });
    });
    return true;
  }

  // The sheet itself is a lazy chunk (cat login M3): drawn and handled there; this is the door.
  let catlogin = /** @type {typeof import('./catlogin.js') | null} */ (null);
  let catloginP = /** @type {Promise<typeof import('./catlogin.js') | null> | null} */ (null);
  const catApi = {
    sync, escapeHtml, phrase, addPhrases, tvState, root, get confirmCard() { return confirmCard; },
    render: () => render(), afterConfirm: (res) => afterCloudConfirm(res),
    sheetOpen: () => openSheet === 'sync',
    notice: (t) => showNotice?.(t),
    // New player lives in the My cat sheet: room() is null when the page has no per-player storage.
    newPlayer: {
      room: () => (players ? playerList().length < MAX_PLAYERS : null),
      start: () => {
        const r = players ? addPlayer(players.raw, { saveKey: players.saveKey }) : { ok: false };
        if (r.ok) reload();
        return r.ok;
      },
    },
  };
  function loadCatlogin() {
    return (catloginP ??= import('./catlogin.js').then((m) => {
      catlogin = m;
      m.wire(root, cl, catApi);
      return m;
    }).catch((err) => { catloginP = null; note('cloud', err); return null; }));
  }
  function catloginReady() {
    if (!catlogin) loadCatlogin().then(() => { try { if (catlogin && openSheet === 'sync') render(); } catch (err) { note('cloud', err); } });
    return !!catlogin;
  }
  function renderSync() {
    if (!sync || !sync.available) return '';
    if (!catloginReady()) return '<div class="sync-loading" aria-busy="true"></div>';
    return /** @type {NonNullable<typeof catlogin>} */ (catlogin).sheetHtml(cl, catApi, renderBackups() + renderOnlineDelete());
  }

  // "Delete my online data": drawn whether or not this device is linked (a
  // device can have a cat profile and colony sharing online with no cloud
  // save). Not while a room is open or the colony is mid-pairing: the room
  // and the pairing poll would put the cat name straight back, so the button
  // waits, and says why, until she has left the room or the pairing is over.
  function onlineDeleteBlocked() {
    if (rooms?.getState?.()) return 'Leave the room first, then you can delete.';
    const st = colonySync ? colonySync.status() : null;
    const expires = st?.invite && typeof st.invite.expiresAt === 'string' ? Date.parse(st.invite.expiresAt) : NaN;
    if (pairBusy || st?.joining || (Number.isFinite(expires) && expires > Date.now())) {
      return 'Colony sharing is in the middle of pairing. Try again once that’s finished.';
    }
    return null;
  }
  function renderOnlineDelete() {
    if (!onlineDelete?.available) return '';
    const blocked = onlineDeleteBlocked();
    return `
      <div class="sync-delete">
        <button id="sync-delete-online" class="danger" ${cl.busy || blocked ? 'disabled' : ''}>${deleting ? 'Deleting…' : 'Delete my online data'}</button>
        ${blocked ? `<div class="tag">${escapeHtml(blocked)}</div>` : ''}
        ${deleteMsg ? `<div class="tag">${escapeHtml(deleteMsg)}</div>` : ''}
      </div>`;
  }

  // The kept copies of the save (progression's backups), under the cloud
  // controls: each only while it exists. The copy a restore itself keeps
  // ('restore') has no button; a mistaken undo is put right by loading
  // from the cloud again.
  function renderBackups() {
    let info = [];
    try { info = progression.backupInfo?.() ?? []; } catch { info = []; }
    const find = (kind) => info.find((b) => b.kind === kind);
    const pts = (b) => (b.points === null ? '' : ` <small class="sync-backup-pts">(${escapeHtml(b.points)} 🐾)</small>`);
    const rows = [];
    const cloudCopy = find('cloud');
    if (cloudCopy?.restorable) rows.push(`<button data-backup-restore="cloud">Undo the last cloud load${pts(cloudCopy)}</button>`);
    const resetCopy = find('reset');
    if (resetCopy?.restorable) rows.push(`<button data-backup-restore="reset">Bring back the save from before Start over${pts(resetCopy)}</button>`);
    const bad = find('unreadable');
    if (bad?.restorable) {
      rows.push('<p class="sync-backup-line">This device found a save it couldn’t open, and kept a copy.</p>'
        + `<button data-backup-restore="unreadable">Try to restore${pts(bad)}</button>`);
    } else if (bad?.newer) {
      rows.push('<p class="sync-backup-line">This device has a save from a newer version of the game. It’s kept safe: update the game to get it back.</p>');
    } else if (bad) {
      rows.push('<p class="sync-backup-line">This device found a save it couldn’t open, and kept a copy in case it can be fixed.</p>');
    }
    if (!rows.length && !backupMsg) return '';
    return `<div class="sync-backups">${rows.join('')}${backupMsg ? `<div class="tag">${escapeHtml(backupMsg)}</div>` : ''}</div>`;
  }

  // "Delete my online data": the confirm card, and the line for each answer.
  const KEEPS = 'The game on this device stays as it is, except that your friend name is cleared. This can’t be undone.';
  function onlineDeleteAsk(code) {
    return {
      text: 'Delete this device’s online data?',
      note: code
        ? `Deletes the cloud save and photo album under the code ${code}, and this device’s cat profile, friends and colony sharing. ${KEEPS} Another device linked to the same save code will upload the save again, unless you unlink it or delete there too.`
        : `Deletes this device’s cat profile, friends and colony sharing. ${KEEPS}`,
      yes: 'Yes, delete it',
      danger: true,
    };
  }
  const NOTHING = 'Nothing was deleted.';
  function onlineDeleteMessage({ outcome, player, save }) {
    if (outcome === 'done') return 'Done. Your online data is deleted. To play together again, pick a friend name in Play together.';
    if (outcome === 'unavailable') return `Deleting isn’t switched on yet. ${NOTHING}`;
    if (outcome === 'denied') return `The cloud wouldn’t let this device delete it. ${NOTHING}`;
    if (outcome === 'busy') return `The cloud is busy right now — try again later. ${NOTHING}`;
    if (outcome === 'partial') {
      const playerGone = player === 'ok' || player === 'none';
      const again = `${getIsTouch() ? 'Tap' : 'Click'} Delete my online data again to finish.`;
      return playerGone
        ? `The cat profile, friends and colony sharing are deleted, but the cloud save isn’t yet. ${again}`
        : `The cloud save is deleted and this device is unlinked, but the cat profile, friends and colony sharing aren’t yet. ${again}`;
    }
    return `Could not reach the cloud — check your connection and try again. ${NOTHING}`;
  }

  // What each kept copy's confirm says.
  const BACKUP_ASK = {
    cloud: { text: 'Undo the last cloud load?', note: 'This device goes back to what it had before. Photos don’t come back.', yes: 'Yes, undo it' },
    reset: { text: 'Bring back the save from before Start over?', note: 'It replaces what’s on this device now.', yes: 'Yes, bring it back' },
    unreadable: { text: 'Try to restore the save this device kept?', note: 'It replaces what’s on this device now.', yes: 'Yes, try it' },
  };

  // Settings ⚙️ (Task 6), in two halves since the navigation review: Sound &
  // controls (the children's: volume, music, mute, the touch and look
  // controls, the map, reduced motion, chat) and Game settings (the
  // grown-ups': the edition, graphics, the fps readout and Start over, last
  // with nothing under it). Only where each control is drawn changed: every
  // id and its wiring below is as it was. Every control applies live via
  // onSettingsChange — no reload, no walk restart. The volume slider is wired
  // separately (an 'input' listener below, not this delegated click handler)
  // so dragging it doesn't fight a render() every tick; the checkboxes and
  // Start-over button DO go through the normal click-then-render() path since
  // a discrete toggle has no drag to disrupt.
  function renderControls() {
    if (!settings) return '';
    const s = settings.all();
    const pct = Math.round(s.volume * 100);
    const musicPct = Math.round(s.musicVolume * 100);
    // The corner map's mode is kept on the save, not in settings, because
    // tapping the map during a walk flips the same value.
    const mapMode = progression.state.mapMode;
    return `
      <section class="settings-section"><h2>Sound &amp; controls 🔊</h2>
        <div class="settings-grid">
          <label class="settings-row settings-volume">
            <span class="settings-label">Volume</span>
            <input type="range" class="settings-range" id="set-volume" style="--fill:${pct}%" min="0" max="100" step="1" value="${pct}" />
            <span id="set-volume-value" class="settings-volume-value">${pct}%</span>
          </label>
          <label class="settings-row settings-volume">
            <span class="settings-label">Music 🎵</span>
            <input type="range" class="settings-range" id="set-music-volume" style="--fill:${musicPct}%" min="0" max="100" step="5" value="${musicPct}" />
            <span id="set-music-volume-value" class="settings-volume-value">${musicPct}%</span>
          </label>
          ${settingsSwitchHtml('set-muted', !!s.muted, 'Mute all sound')}
          ${canBuzz ? settingsSwitchHtml('set-haptics', s.haptics !== false, 'Vibration') : ''}
          ${settingsSwitchHtml('set-left-handed', !!s.leftHanded, 'Left-handed touch controls')}
          ${settingsSwitchHtml('set-invert-y', !!s.invertY, 'Invert look (Y axis)')}
          ${settingsSwitchHtml('set-zoom-buttons', !!s.zoomButtons, 'Zoom buttons on screen')}${typeof WebGLRenderingContext === 'undefined' ? '' : settingsSwitchHtml('set-walk-map', !!s.walkMap, 'Walk-around map')}
          <label class="settings-row settings-quality">
            <span class="settings-label">Map</span>
            <select id="set-map-mode">
              <option value="north" ${mapMode === 'north' ? 'selected' : ''}>North up</option>
              <option value="turn" ${mapMode === 'turn' ? 'selected' : ''}>Turns with me</option>
            </select>
          </label>
          ${settingsSwitchHtml('set-reduced-motion', !!s.reducedMotion, 'Reduced motion')}
          <label class="settings-row settings-quality">
            <span class="settings-label">Holiday decorations</span>
            <select id="set-holiday">${['auto', 'christmas', 'hanukkah', 'off'].map((v) => `<option value="${v}"${s.holidayDecor === v ? ' selected' : ''}>${v === 'auto' ? 'Automatic' : v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select>
          </label>
          <label class="settings-row settings-quality">
            <span class="settings-label">Two-player couch mode</span>
            <select id="set-couch"><option>Off</option><option${s.couchMode ? ' selected' : ''}>On</option></select>
          </label>
          ${settingsSwitchHtml('set-split', s.splitScreen !== false, 'Split screen when the cats wander apart')}${settingsSwitchHtml('set-hide-chat', !!s.hideChat, 'Hide chat bubbles')}
          ${settingsSwitchHtml('set-tv-mode', !!(tvState.on || tvState.pending), tutorialLine('pad.settings.tv'))}
          <p class="settings-note" id="set-tv-note">${escapeHtml(tutorialLine('pad.settings.tv-note', { touch: !!getIsTouch() }))}</p>
          ${settingsSwitchHtml('set-crash-upload', s.crashUpload === true, tutorialLine('settings.crash-upload'))}
          <p class="settings-note" id="set-crash-note">${escapeHtml(tutorialLine('settings.crash-upload-note'))}</p>
          <button type="button" id="set-crash-copy" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine('settings.crash-copy'))}</span></button>
          <p class="settings-note" id="set-perf-note">${escapeHtml(tutorialLine('settings.perf-note'))}</p>
          <button type="button" id="set-perf-show" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine('settings.perf-show'))}</span></button>
          <button type="button" id="set-perf-copy" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine('settings.perf-copy'))}</span></button>
          <button type="button" id="set-perf-clear" class="hb-row"><span class="hb-row-name">${escapeHtml(tutorialLine('settings.perf-clear'))}</span></button>
          ${perfLogText === null ? '' : `<textarea id="set-perf-text" class="settings-crash-text" readonly rows="8">${escapeHtml(perfLogText)}</textarea>`}
          ${crashReportText === null ? '' : `<p class="settings-note">${escapeHtml(tutorialLine('settings.crash-copy-hint'))}</p><textarea id="set-crash-text" class="settings-crash-text" readonly rows="8">${escapeHtml(crashReportText)}</textarea>`}
        </div>
      </section>`;
  }

  // For grown-ups (menu review #6 and #14): one quiet door on the Menu to the
  // grown-ups' sheets, plus Do the first lesson again (moved here from Sound &
  // controls). Quiet full-width rows: pink is Start's alone. Cloud save only
  // where cloud saves are set up.
  function renderGrownups() {
    const on = availableSheets();
    const rows = GROWNUP_SHEETS.filter((id) => on.includes(id))
      .map((id) => `<button class="hb-row" data-dr-sheet="${id}"><span class="hb-row-icon" aria-hidden="true">${SHEET_ICON[id]}</span>`
        + `<span class="hb-row-name">${escapeHtml(SHEET_NAME[id])}</span><span class="hb-row-go" aria-hidden="true">›</span></button>`).join('');
    return `
      <section class="hb-grownups"><h2>For grown-ups ⚙️</h2>
        <div class="hb-rows">${rows}
          <div class="settings-replay">
            <button type="button" id="set-replay-first" class="hb-row"><span class="hb-row-icon" aria-hidden="true">🎓</span><span class="hb-row-name">${escapeHtml(tutorialLine('guide.replay'))}</span><span class="hb-row-go" aria-hidden="true">›</span></button>
            ${replayNote ? `<p class="settings-note" id="set-replay-note" role="status">${escapeHtml(tutorialLine('guide.replay-set'))}</p>` : ''}
          </div>
        </div>
      </section>`;
  }

  // Start a fresh cat (src/ui/freshcat.js, a lazy chunk): only the two doors are here. Bring back my old cat shows once a
  // fresh cat has been started (the rollback slot is there); a slot made by that very button's swap says so.
  const freshSlot = () => {
    try {
      const v = globalThis.localStorage?.getItem('whisker-walk-fresh-backup');
      return v ? `<button id="btn-fresh-back" class="danger">${v.startsWith('{"role":"swap"') ? 'Switch back to the other cat' : 'Bring back my old cat'}</button>` : '';
    } catch { return ''; }
  };
  const openFresh = (back) => import('./freshcat.js')
    .then((m) => m[back ? 'openBack' : 'open']({ ...catApi, progression, album, reload, doc: document, storage: () => globalThis.localStorage, rooms: () => rooms?.getState?.(), notice: showNotice, reduced: reducedNow }))
    .catch((err) => note('ui', err));

  // More than one player on this device (src/players.js): New player (now in the My cat sheet) keeps this player exactly as is and
  // starts a brand-new one; Switch player lists everyone on the device, tap to switch. Both only write the
  // small player list and reload (New player is in the My cat sheet). Hidden when the page could not set up its own storage per player.
  const playerList = () => (players ? listPlayers(players.raw, { saveKey: players.saveKey, nameOf: (id) => CATALOG.cats[id]?.name ?? null }) : []);
  function playersHtml() {
    if (!players) return '';
    const list = playerList();
    const rows = list.length > 1 ? `<div class="hb-players" role="group" aria-label="Players on this device">`
      + list.map((p) => `<button type="button" class="hb-row" data-switch-player="${escapeHtml(p.id)}"${p.active ? ' aria-current="true" disabled' : ''}>`
        + `<span class="hb-row-name">${escapeHtml(p.label)}${p.active ? ' (playing now)' : ''}</span><span class="hb-row-go" aria-hidden="true">${p.points} 🐾</span></button>`).join('')
      + '</div>' : '';
    return rows ? `<h3 class="hb-players-title">Players on this device</h3>${rows}` : '';
  }
  function switchPlayerTo(id) {
    if (!players || !setActive(players.raw, id)) { showNotice?.('Could not switch players here. Nothing was changed.'); return; }
    reload();
  }

  // The family's words (src/serieslock.js): a switch once this device can show them. A save made with
  // them, opened on a device that cannot, says so once; any other locked device shows nothing at all.
  function familyWordsHtml() {
    if (seriesAvailable()) {
      return `${settingsSwitchHtml('set-family-words', seriesMode() === SERIES_ON, 'Family words')}
          <p class="settings-note" id="set-family-note">Your family code turned these on. Switching changes only the words. Nothing is lost.</p>`;
    }
    if (progression.state.wordSet === SERIES_ON) {
      return '<p class="settings-note" id="set-family-locked">This save was made with the family words. Type the family code in Gift code to see them on this device.</p>';
    }
    return '';
  }

  function renderSettings() {
    if (!settings) return '';
    const s = settings.all();
    return `
      <section class="settings-section"><h2>Game settings ⚙️</h2>
        <div class="settings-grid">
          ${familyWordsHtml()}
          ${settingsSwitchHtml('set-show-tips', s.showTips !== false, tutorialLine('settings.tips'))}
          ${progression.saveWriteFailed ? `<p class="settings-note" id="set-save-note" role="status">${escapeHtml(tutorialLine('settings.save-failed'))}</p>` : ''}
        </div>
        <h3 class="settings-group">Advanced</h3>
        <div class="settings-grid settings-advanced">
          ${settingsSwitchHtml('set-perf-readout', !!s.perfReadout, 'Performance readout (fps counter)')}
          <label class="settings-row settings-quality">
            <span class="settings-label">Graphics quality (changes next time you explore)</span>
            <select id="set-quality">
              <option value="auto" ${s.quality === 'auto' ? 'selected' : ''}>Auto</option>
              <option value="high" ${s.quality === 'high' ? 'selected' : ''}>High detail</option>
              <option value="low" ${s.quality === 'low' ? 'selected' : ''}>Low detail</option>
              <option value="bare" ${s.quality === 'bare' ? 'selected' : ''}>Smoothest (older iPads)</option>
            </select>
          </label>
        </div>${usageHtml(progression.state.usage, { visits: progression.state.visits, walks: Object.values(progression.state.walks ?? {}).reduce((a, b) => a + asFiniteNonNeg(b, 0), 0) })}
        <p class="settings-note" id="hb-build">Build ${escapeHtml(BUILD_STAMP)}</p>
        <button id="btn-reset" class="danger">Start over</button>
        <button id="btn-fresh" class="danger">Start a fresh cat</button>${freshSlot()}${playersHtml()}
      </section>`;
  }

  function renderFriendCode() {
    const code = `CAT-${cloud.myId.slice(0, 8).toUpperCase()}`;
    // Gated the same as Host/Join above: addFriendByCode's recordGreet call
    // validates the CALLER's own profile row, which only exists once a
    // valid pet name has been set — without one, "Add a friend by code"
    // would always fail server-side, so disable it up front rather than
    // let the player hit that error blind.
    const hasValidPetName = validPetName(progression.state.petName ?? '');
    return `
      <div class="friend-code-block">
        <div class="tag">Your friend code: <strong>${escapeHtml(code)}</strong></div>
        <p class="tag friend-code-share">Only share it with people you know.</p>
        <div class="code-field">
          <label class="code-label" for="friend-code-input">Friend code</label>
          <div class="wt-join-row">
            <input type="text" id="friend-code-input" maxlength="20" placeholder="CAT-XXXXXXXX" class="wt-code-input sync-code-input" ${hasValidPetName ? '' : 'disabled'} />
            <button id="friend-code-add" ${friendCodeBusy || !hasValidPetName ? 'disabled' : ''}>Add a friend by code</button>
          </div>
        </div>
        ${!hasValidPetName ? '<div class="tag">Pick your friend name above to add friends by code.</div>' : ''}
        ${friendCodeError ? `<div class="tag error">${escapeHtml(friendCodeError)}</div>` : ''}
        ${friendCodeSuccess ? `<div class="tag on">${escapeHtml(friendCodeSuccess)}</div>` : ''}
        ${friendCodeCandidate ? `
          <div class="friend-code-confirm">
            <div class="tag">Add <strong>${escapeHtml(friendCodeCandidate.petName)}</strong>
              (${escapeHtml(friendCodeCandidate.breed)}) as a friend?</div>
            <div class="sync-actions">
              <button id="friend-code-confirm" class="primary" ${friendCodeBusy ? 'disabled' : ''}>Add friend</button>
              <button id="friend-code-cancel" ${friendCodeBusy ? 'disabled' : ''}>Cancel</button>
            </div>
          </div>` : ''}
      </div>`;
  }

  function renderPlayerPets() {
    if (!cloud || !cloud.available || playerPetsShown === 'failed') return '';
    return `
      <div id="player-pets-section" class="player-pets">
        <h3>Player pets</h3>
        ${playerPetsShown ? playerPetsShown.roster : '<div id="player-pets-roster" class="tag">loading…</div>'}
        <div id="player-pets-hidden">${playerPetsShown ? playerPetsShown.hidden : ''}</div>
      </div>`;
  }

  function renderStrayFriends() {
    const s = progression.state;
    const entries = Object.entries(s.friends);
    return `<h3>Stray cats</h3>
      <div class="friends-list">
        ${entries.length
          ? entries
              .sort(([, a], [, b]) => b.greets - a.greets)
              .map(([name, f]) => `<div class="friend-row">
                <span class="friend-icon">${LEVEL_ICON[progression.friendLevel(name)] ?? '♡'}</span>
                <span class="friend-name">${escapeHtml(name)}</span> — ${escapeHtml(f.breed)}, ${f.greets} greets
              </div>`).join('')
          : emptyStateHtml('friends')}
      </div>`;
  }

  // Fetches this device's cross-walk friendships + the other players'
  // public profiles, then fills the "#player-pets-roster" placeholder that
  // render() just emitted. Must be called AFTER root.innerHTML is set (the
  // placeholder has to already exist in the DOM). Errors omit the whole
  // subsection quietly rather than leaving a stuck "loading…" — profiles
  // of players you've walked with are a nice-to-have, not core UI.
  // On the way into My clan: the next render fetches the roster afresh (the
  // last visit's rows show meanwhile, so nothing flickers).
  function wantPlayerPets() {
    playerPetsDue = true;
    if (playerPetsShown === 'failed') playerPetsShown = null;
  }
  async function loadPlayerPets() {
    const token = ++playerPetsToken;
    try {
      const rows = await cloud.fetchFriendships(cloud.myId);
      // Only players this device booped or added by code (src/metplayers.js):
      // anyone can write a friendships row naming this child.
      const shown = new Set(metOnly(met(), [...new Set(rows.map((r) => (r.a_id === cloud.myId ? r.b_id : r.a_id)))]));
      const otherIds = [...shown];
      const profiles = otherIds.length ? await cloud.fetchProfiles(otherIds) : [];
      if (token !== playerPetsToken) return; // a newer loadPlayerPets() superseded this fetch
      const profileById = new Map(profiles.map((p) => [p.player_id, p]));
      playerPetNames.clear();
      for (const p of profiles) playerPetNames.set(p.player_id, safeRemoteName(p.pet_name));
      // petName/breed/last_seen all arrive from OTHER players' pushProfile
      // calls — untrusted, same class as walk-together roster names —
      // escapeHtml every one of them before interpolating. A blocked
      // playerId (Task 3 — unilateral-friendship mitigation, see
      // src/blocklist.js) is dropped from the roster entirely: greets can
      // still land on this pair server-side, but the player no longer has
      // to look at them here.
      const rowsHtml = rows
        .map((r) => {
          const otherId = r.a_id === cloud.myId ? r.b_id : r.a_id;
          if (!shown.has(otherId) || cloud.isBlocked?.(otherId)) return '';
          const p = profileById.get(otherId);
          if (!p) return '';
          return `<div class="friend-row" data-player-id="${escapeHtml(otherId)}">
            <span class="friend-icon">${heartFor(r.greets)}</span>
            <span class="friend-name">${escapeHtml(safeRemoteName(p.pet_name))}</span> — ${escapeHtml(safeRemoteBreed(p.breed))}, ${escapeHtml(relativeTime(p.last_seen))}
            <button class="friend-hide" data-action="hide-player" data-player-id="${escapeHtml(otherId)}"
              aria-label="Hide ${escapeHtml(safeRemoteName(p.pet_name))}">Hide</button>
          </div>`;
        })
        .filter(Boolean)
        .join('');
      const roster = rowsHtml
        ? `<div id="player-pets-roster" class="friends-list">${rowsHtml}</div>`
        : `<div id="player-pets-roster" class="tag">No player pets yet — explore together and touch noses!</div>`;
      // The cats she hid, each with a way back. Only ids are kept on this
      // device: a name shows only when that cat came back in this fetch
      // (a cat she met); otherwise "A hidden cat". Nobody is looked up.
      const hidden = cloud.blockedPlayers?.() ?? [];
      const hiddenHtml = hidden.length
        ? `<p class="player-pets-hidden-count">Hidden cats: ${hidden.length}</p>`
          + hidden.map((id) => {
            const name = playerPetNames.get(id);
            return `<div class="friend-row friend-row-hidden"><span class="friend-name">${name ? escapeHtml(name) : 'A hidden cat'}</span>`
              + `<button class="friend-hide" data-action="unhide-player" data-player-id="${escapeHtml(id)}"${name ? ` aria-label="Show ${escapeHtml(name)} again"` : ''}>Show again</button></div>`;
          }).join('')
        : '';
      playerPetsShown = { roster, hidden: hiddenHtml }; // kept for the renders until the sheet is opened again
      const el = root.querySelector('#player-pets-roster');
      if (el) el.outerHTML = roster; // not there when the sheet was re-rendered away (or cloud went unavailable)
      const hiddenEl = root.querySelector('#player-pets-hidden');
      if (hiddenEl) hiddenEl.innerHTML = hiddenHtml;
    } catch (err) {
      note('cloud', err);
      if (token !== playerPetsToken) return;
      playerPetsShown = 'failed';
      root.querySelector('#player-pets-section')?.remove();
    }
  }

  // ---- Colony pairing ------------------------------------------------------
  const homeVisible = () => !root.classList.contains('hidden');

  // Exactly one interval: started only when shouldPollPairing says so and none
  // is running, cleared the moment it no longer holds. Called after every
  // render, tab change, show and hide, so the timer can never outlive its
  // reasons (and never doubles).
  function syncPairingPoll() {
    const status = colonySync ? colonySync.status() : null;
    const want = shouldPollPairing(status, { tab: openSheet, visible: homeVisible() });
    if (want && pairTimer === null) {
      pairTimer = setInterval(() => {
        // Re-check on every tick: a tick must never run on stale reasons.
        if (!shouldPollPairing(colonySync.status(), { tab: openSheet, visible: homeVisible() })) {
          syncPairingPoll();
          return;
        }
        colonySync.pull(); // single-flight, never rejects; onChange re-renders on news
      }, PAIRING_POLL_MS);
    } else if (!want && pairTimer !== null) {
      clearInterval(pairTimer);
      pairTimer = null;
    }
  }

  // Toast once when a pending pairing turns into a shared colony, whichever
  // way it got there: my accept, or my join answered on a poll. The flag is
  // cleared the moment it fires, so a second render cannot repeat it.
  function noteColonyPairing(status) {
    if (!colonySync) return;
    // My typed code's join vanished on a good sync and I'm still unpaired: the
    // inviter said No. Set once, here, on the transition; the next pairing
    // step clears it (runPairing).
    if (theySaidNo(lastPairStatus, status)) pairError = PAIR_DECLINED_LINE;
    lastPairStatus = status;
    if (status.mode === 'paired' && pairingWasPending) {
      pairingWasPending = false;
      const partner = progression.state.colony && progression.state.colony.partner;
      const name = partner && partner.petName ? String(partner.petName) : 'your partner';
      try { toast?.(phrase('mycats.nowSharing', name)); } catch { /* a toast is never worth a crash */ }
      // Deferred one tick: this runs inside render(), which runs inside the
      // in-flight pull's onChange, so a pull() right now is single-flight and
      // would just return the running promise. After the tick the inviter
      // really fetches the joiner's cats. It cannot loop: onChange re-renders
      // only on a real change.
      setTimeout(() => colonySync.pull(), 0); // uploads both players' earlier local cats (Task 5's catch-up)
    } else {
      pairingWasPending = pairingPending(status);
    }
  }

  // One pairing step: show busy, run it, show the plain-English outcome.
  async function runPairing(step, afterOk) {
    if (!colonySync || pairBusy) return;
    pairBusy = true;
    pairError = null;
    render();
    let res;
    try {
      res = await step();
    } catch (err) {
      note('cloud', err);
      res = { ok: false, status: 'error' };
    }
    pairBusy = false;
    pairError = pairingErrorLine(res && res.ok ? 'ok' : res && res.status);
    if (res && res.ok) afterOk?.(res);
    render();
  }

  // One trade step: show busy, run it, show the plain-English outcome. The
  // "Swapped! You got …" toast is NOT raised here: colonySync reports each
  // applied trade once (onTradesApplied, wired in main.js), whichever pull
  // applied it.
  async function runTrade(step) {
    if (!colonySync || tradeBusy) return;
    tradeBusy = true;
    tradeError = null;
    render();
    let res;
    try {
      res = await step();
    } catch (err) {
      note('cloud', err);
      res = { ok: false, status: 'error' };
    }
    tradeBusy = false;
    tradeConfirmId = null; // whatever happened, the next accept starts from its first click
    tradeError = tradeErrorLine(res && res.ok ? 'ok' : res && res.status);
    render();
  }

  // ---- "While you were out" (Task 10) ---------------------------------------
  // The card lives OUTSIDE #homebase: render() rebuilds root.innerHTML on every
  // roster change and sync, which would wipe a card mounted inside it.
  const utcToday = () => new Date().toISOString().slice(0, 10);
  let newsEl = /** @type {HTMLDivElement | null} */ (null);
  let newsShown = /** @type {object | null} */ (null); // what the card displayed, for markColonySeen on dismiss

  function closeNews(markSeen) {
    if (!newsEl) return;
    newsEl.remove();
    newsEl = null;
    const seen = newsShown;
    newsShown = null;
    // Dismissing is what marks it read; closing because a walk began is not.
    // Only what the card showed is marked, not what merged while it was up.
    if (markSeen) {
      try { progression.markColonySeen(utcToday(), seen || undefined); } catch (err) { console.warn('Whisker Walk: could not mark news seen', err); note('save', err); }
      showClanMoment(); // it waited for this card
    }
    syncNearbyCard();
  }

  // showNews(html, seen): put the card over the home base. html is renderNewsHtml's
  // output (already escaped); '' or a card already up shows nothing. `seen` is
  // colonyNews's snapshot of what the card shows, marked read on dismiss. Returns
  // whether it was shown.
  function showNews(html, seen) {
    if (typeof html !== 'string' || !html || newsEl || noticeEl || momentEl || visitOpen() || confirmCard.isOpen() || !homeVisible()) return false;
    newsShown = seen && typeof seen === 'object' ? seen : null;
    newsEl = document.createElement('div');
    newsEl.id = 'colony-news';
    newsEl.className = 'colony-news';
    newsEl.setAttribute?.('data-pad-layer', '');
    newsEl.innerHTML = html;
    newsEl.addEventListener('click', (ev) => { const e = /** @type {import('../types/domevent.js').TargetEvent<PointerEvent>} */ (ev);
      if (e.target.id === 'colony-news-ok') closeNews(true);
    });
    newsEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNews(true);
    });
    root.after(newsEl);
    syncNearbyCard(); // the nearby card steps aside
    newsEl.querySelector('#colony-news-ok')?.focus();
    return true;
  }

  // showNotice(text): a one-line card (the Rosa farewell) over the home base,
  // with its own element and handlers. It is not the news, so dismissing it
  // never marks anything read; showNews yields to it and the news stays unread.
  let noticeEl = /** @type {HTMLDivElement | null} */ (null);

  let noticeClosed = /** @type {(() => void) | null} */ (null); // the open card's own "it was seen" hook (a step card), or null
  function closeNotice(seen = true) {
    if (!noticeEl) return;
    noticeEl.remove();
    noticeEl = null;
    const done = noticeClosed;
    noticeClosed = null;
    if (seen !== false) { try { done?.(); } catch (err) { note('ui', err); } }
    if (!showMovedNotice() && !showClanMoment()) showRoleStep(); // it waited for this card
    syncNearbyCard();
  }

  // opts (a step card): title (a heading above the line), ok (the button's words), celebrate (a gentle
  // sparkle; left off for reduced motion), onClose (runs once when she closes it, not when a walk starts).
  function showNotice(text, opts = {}) {
    if (typeof text !== 'string' || !text || noticeEl || momentEl || visitOpen() || confirmCard.isOpen() || !homeVisible()) return false;
    noticeEl = document.createElement('div');
    noticeEl.id = 'home-notice';
    noticeEl.className = 'colony-news';
    noticeEl.setAttribute?.('data-pad-layer', '');
    const card = document.createElement('div');
    card.className = 'colony-news-card';
    if (typeof opts.title === 'string' && opts.title) {
      const h = document.createElement('h2');
      h.className = `role-up-title${opts.celebrate ? ' celebrate' : ''}`;
      h.textContent = opts.title;
      card.append(h);
    }
    const line = document.createElement('p');
    line.className = 'colony-notice-line';
    line.textContent = text;
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'colony-news-btn';
    ok.textContent = typeof opts.ok === 'string' && opts.ok ? opts.ok : 'OK';
    ok.addEventListener('click', /** @type {any} */ (closeNotice));
    noticeEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNotice();
    });
    card.append(line, ok);
    noticeEl.append(card);
    noticeClosed = typeof opts.onClose === 'function' ? opts.onClose : null;
    root.after(noticeEl);
    syncNearbyCard(); // the nearby card steps aside
    ok.focus();
    return true;
  }

  // "Are you sure?" (confirmcard.js), for Start over and putting a kept copy
  // back. It goes up only when no other card is, and they wait for it.
  const confirmCard = createConfirmCard({
    mount: (el) => {
      root.after(el);
      syncNearbyCard(); // the nearby card steps aside
    },
    // A celebration put away under a sheet does not hold up that sheet's own
    // question (Start over, Unlink…).
    blocked: () => !homeVisible() || !!(newsEl || noticeEl || momentEl || celebration.isShowing()),
    onClosed: () => {
      // the cards that waited behind this one may go up now
      if (!showClanMoment()) { try { onCardsClosed?.(); } catch (err) { console.warn('Whisker Walk: cards-closed hook failed', err); note('ui', err); } }
      syncNearbyCard();
    },
  });

  // ---- The nearby card ------------------------------------------------------
  // "<Name> is starting a walk nearby. Join?" over the cat's screen, when the
  // app has found a room on the local network (game/nearby.js). It is the
  // lowest card there is: it goes up only when no other card, sheet, room or
  // walk is, and when any other card goes up it steps aside without being
  // dismissed, to come back after. Each card's show and close, and every
  // render, ends in syncNearbyCard, which is the one place that decides.
  let nearbyEl = /** @type {HTMLDivElement | null} */ (null);
  let nearbyShown = /** @type {ReturnType<typeof nearbyCardDue>} */ (null); // the room the card is for
  let nearbyBusy = false; // a Join from the card is on its way
  let nearbyNotNow = /** @type {(() => void) | null} */ (null); // the card's "Not now", for back()

  function removeNearbyCard() {
    if (!nearbyEl) return;
    nearbyEl.remove();
    nearbyEl = null;
    nearbyShown = null;
    nearbyNotNow = null;
  }

  function nearbyCardDue() {
    if (!nearby?.available || nearbyBusy || !shown || !greeted || !homeVisible()) return null;
    if (openSheet || dressing?.ui?.builder || newsEl || noticeEl || momentEl || visitOpen() || confirmCard.isOpen()) return null;
    return nearby.cardRoom(); // null while a room is pending
  }

  function syncNearbyCard() {
    if (!nearby?.available) return;
    const due = nearbyCardDue();
    if (nearbyEl && (!due || due.code !== /** @type {NonNullable<typeof nearbyShown>} */ (nearbyShown).code)) removeNearbyCard();
    if (!due || nearbyEl) return;
    nearbyShown = due;
    nearbyEl = document.createElement('div');
    nearbyEl.id = 'nearby-card';
    nearbyEl.className = 'colony-news nearby-card';
    nearbyEl.setAttribute?.('data-pad-layer', '');
    const card = document.createElement('div');
    card.className = 'colony-news-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'A friend exploring nearby');
    card.setAttribute('tabindex', '-1');
    const line = document.createElement('p');
    line.className = 'colony-notice-line';
    line.textContent = `${safeRemoteName(due.name)} is exploring nearby. Join?`; // text, never markup
    const codeLine = document.createElement('p');
    codeLine.className = 'nearby-card-code';
    codeLine.textContent = nearbyCodeLine(due.code);
    const btns = document.createElement('div');
    btns.className = 'nearby-card-btns';
    const join = document.createElement('button');
    join.type = 'button';
    join.className = 'colony-news-btn';
    join.textContent = 'Join';
    join.addEventListener('click', () => joinNearby(due.code, null));
    const later = document.createElement('button');
    later.type = 'button';
    later.className = 'nearby-card-later';
    later.textContent = 'Not now';
    const notNow = () => {
      nearby.dismiss(due.code); // its change comes back here and takes the card down
      removeNearbyCard();
      // the cards that waited behind this one may go up now
      if (!showClanMoment()) { try { onCardsClosed?.(); } catch (err) { console.warn('Whisker Walk: cards-closed hook failed', err); note('ui', err); } }
    };
    later.addEventListener('click', notNow);
    nearbyNotNow = notNow;
    nearbyEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') notNow();
    });
    btns.append(join, later);
    card.append(line, codeLine, btns);
    nearbyEl.append(card);
    root.after(nearbyEl);
    // The card takes focus, not Join: it arrives by itself, and an Enter
    // already on its way to Start must never join a room.
    try { card.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
  }

  // Join a room found nearby, from a row's button (btn) or from the card
  // (btn null). The join itself is the typed code's: rooms.join(code), which
  // checks the code's shape again. Without a cat name there is nobody to
  // join as, so she is taken to the name box and told why.
  // No friend name yet: Play together says so above the name box (why:
  // 'walk' or 'colony'), and the box takes focus.
  function needName(why = 'walk') {
    nameNeeded = why;
    if (openSheet === 'together') render(); else setSheet('together');
    // The box sits under Friends, below the choices, the code box and the
    // rooms nearby, so it may be off the screen: the reason line and the box
    // are brought into view, then she is put in the box.
    try {
      root.querySelector('.wt-name-needed')?.scrollIntoView?.({ block: 'nearest' });
      const box = root.querySelector('#wt-petname-input');
      box?.scrollIntoView?.({ block: 'nearest' });
      box?.focus?.({ preventScroll: true });
    } catch { /* a nicety */ }
  }

  async function joinNearby(code, btn) {
    if (nearbyBusy) return;
    const fromCard = !btn;
    if (!validPetName(progression.state.petName ?? '')) {
      removeNearbyCard();
      needName();
      return;
    }
    joinError = null;
    if (btn) btn.disabled = true;
    nearbyBusy = true;
    removeNearbyCard();
    let res;
    try { res = await rooms.join(code); } catch { res = { ok: false }; } finally { nearbyBusy = false; }
    if (!res || !res.ok) {
      joinError = 'Could not join that room — try again, or type the room code.';
      joinOpen = true; // the room-code box is open, for the code the line asks for
      if (fromCard) /** @type {NonNullable<typeof nearby>} */ (nearby).dismiss(code); // the card does not ask again; the row stays
    }
    if (!homeVisible()) return; // a walk began meanwhile
    // From the card she lands in the room: who is in it, and Start.
    if (fromCard && openSheet !== 'together') setSheet('together'); else render();
  }

  // Tells game/nearby.js what is showing (it decides what the app may do on
  // the local network from that), and counts opening Play together as the
  // first use. Called wherever the pairing poll is synced: after every
  // render, and on show and hide.
  function syncNearby() {
    if (!nearby?.available) return;
    const visible = homeVisible();
    if (visible && openSheet === 'together') nearby.noteOptIn();
    nearby.setScreen(!visible ? 'hidden' : !openSheet ? 'home' : openSheet === 'together' ? 'together' : 'other');
    // Whether the device is online by choice can change with no change of
    // screen (a walking name saved, a cloud save linked, online data
    // deleted): game/nearby.js asks again here. It only tells the app when
    // the answer is different.
    nearby.refresh();
    syncNearbyCard();
  }

  // ---- The clan moment (Launch A) -------------------------------------------
  // "The clans have noticed you!": the five clan cards, once, when the Woods
  // opens for a Clan Edition kid with no pick (clanpicker.clanMomentDue). Like
  // the news card it lives outside #homebase, so render() can't wipe it. It
  // never stacks: it waits for the visit celebration, the Rosa notice and the
  // news card (each one's close tries it again), and they wait for it. This
  // device remembers it was dismissed (localStorage); the pick itself is the
  // save's clanPick, as before.
  let momentEl = /** @type {HTMLDivElement | null} */ (null);
  let greeted = false; // the boot greeting has run: show() may now bring the moment up
  const momentStore = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
  let momentDismissed = false; // this session's memory, for a device with no storage
  function momentSeen() {
    if (momentDismissed) return true;
    try { return momentStore()?.getItem?.(MOMENT_SEEN_KEY) === '1'; } catch { return false; }
  }
  function markMomentSeen() {
    momentDismissed = true;
    try { momentStore()?.setItem?.(MOMENT_SEEN_KEY, '1'); } catch { /* private window: this session only */ }
  }
  function closeClanMoment(seen) {
    if (!momentEl) return;
    momentEl.remove();
    momentEl = null;
    if (!seen) return; // a walk is starting: nothing more goes up now
    markMomentSeen();
    try { root.querySelector('#btn-start')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
    // the news card gave way to the moment: it may show now
    try { onCardsClosed?.(); } catch (err) { console.warn('Whisker Walk: cards-closed hook failed', err); note('ui', err); }
    syncNearbyCard();
  }
  // A save that came from Legacy Edition (state.movedFromLegacy, never stored): the notice waits here until this device has shown it (the
  // device setting legacyMoveWalks holds her walk count then, or null), and the pick-your-crew card waits for her NEXT walk after it.
  const walkCount = (s) => Object.values(s.walks ?? {}).reduce((n, v) => n + (Number.isFinite(v) ? v : 0), 0);
  const movedHold = (s) => {
    if (!s.movedFromLegacy || !settings) return false;
    const at = settings.get('legacyMoveWalks');
    return at === null || walkCount(s) <= at;
  };
  function showMovedNotice() {
    const s = progression.state;
    if (!settings || !s.movedFromLegacy || settings.get('legacyMoveWalks') !== null) return false;
    if (!shown || !greeted || !homeVisible() || openSheet || dressing?.ui?.builder || momentEl || newsEl || noticeEl || visitOpen() || confirmCard.isOpen()) return false;
    return showNotice(MOVED_TEXT, { title: MOVED_TITLE, ok: 'OK', onClose: () => settings.set('legacyMoveWalks', walkCount(progression.state)) });
  }
  // force: Change place's clan line (shown even after "Not yet", and with a
  // clan already picked, to change it: that line is the only way to).
  function showClanMoment({ force = false } = {}) {
    if (!shown || momentEl || newsEl || noticeEl || visitOpen() || confirmCard.isOpen() || !homeVisible() || dressing?.ui?.builder) return false;
    // home, or Change place (a border crossing lands there); never over another sheet
    if (!force && openSheet && openSheet !== 'places') return false;
    const s = progression.state;
    const due = clanMomentDue(s, CATALOG) || (force && !!clanPickerModel(s).mine);
    if (!due || (!force && (momentSeen() || movedHold(s)))) return false;
    closeWelcome();
    const partner = s.colony?.partner?.petName;
    momentEl = document.createElement('div');
    momentEl.id = 'clan-moment'; track('clan-pick', { at: 'shown' });
    momentEl.className = 'colony-news join-moment';
    momentEl.setAttribute?.('data-pad-layer', '');
    momentEl.innerHTML = renderClanMomentHtml(clanPickerModel(s), typeof partner === 'string' && partner ? partner : 'your partner', { touch: !!getIsTouch() });
    momentEl.addEventListener('click', (ev) => { const e = /** @type {import('../types/domevent.js').TargetEvent<PointerEvent>} */ (ev);
      const card = e.target.closest?.(`[${PICK_ATTR}]`);
      if (card) {
        track('clan-pick', { at: 'card', id: card.getAttribute(PICK_ATTR) }); pickClan(card.getAttribute(PICK_ATTR)); // renders home under the card first,
        closeClanMoment(true); // so focus lands on the new Start
        return;
      }
      if (e.target.closest?.('.join-moment-later')) { track('clan-pick', { at: 'not-yet' }); closeClanMoment(true); }
    });
    momentEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeClanMoment(true); return; }
      // aria-modal: Tab stays inside the card
      if (e.key !== 'Tab') return;
      const btns = [...(/** @type {HTMLDivElement} */ (momentEl).querySelectorAll?.('button:not([aria-disabled="true"])') ?? [])];
      if (!btns.length) return;
      const i = btns.indexOf(/** @type {HTMLElement} */ (document.activeElement));
      const next = e.shiftKey ? (i <= 0 ? btns.length - 1 : i - 1) : (i === -1 || i === btns.length - 1 ? 0 : i + 1);
      e.preventDefault();
      btns[next].focus?.();
    });
    root.after(momentEl);
    syncNearbyCard(); // the nearby card steps aside
    // The card itself takes focus, not a clan: an Enter still held from the
    // button that brought her here must never pick one.
    momentEl.querySelector('.join-moment-card')?.focus?.({ preventScroll: true });
    return true;
  }

  // ---- Visit milestones ----------------------------------------------------
  // The celebration is mounted on document.body, outside #homebase, like the
  // news card, so render() can't wipe it. It never touches the save itself:
  // wearing happens here, and only through wearPendingVisitPrize() (a no-op
  // when nothing is pending, so a cycle-back's outfit is never changed) or the
  // explicit "Wear it" button. Every wear re-renders, so the hero cat shows the
  // prize (that is style C's reveal).
  let visitClosed = /** @type {((reason?: string) => void) | null} */ (null); // the caller's onClosed for the celebration that is up
  const celebration = createVisitCelebration(document.body, {
    onOpen: () => {
      confirmCard.close(); // never under the celebration: the question goes unanswered
      try { onCelebrate?.(); } catch (err) { console.warn('Whisker Walk: celebration sound failed', err); note('audio', err); }
      progression.wearPendingVisitPrize();
      render();
    },
    onWear: (id) => {
      progression.equipAccessory(id);
      render();
    },
    onClose: (reason) => {
      progression.wearPendingVisitPrize(); // a mid-celebration Start still wears it
      render();
      const cb = visitClosed;
      visitClosed = null;
      cb?.(reason);
      if (reason !== 'walk') showClanMoment(); // after the farewell and news, which go first
    },
  });
  function visitOpen() { return celebration.isOpen(); }
  // The celebration floats on document.body, so a sheet, the wardrobe or the
  // builder would sit under it: it is put away while one is open, and back
  // (still unopened, nothing marked) when home returns.
  function syncCelebration() {
    celebration.setAway(!!(openSheet || dressing?.ui?.builder || dressing?.ui?.choosing || dressing?.ui?.wardrobe));
  }
  const heroStage = () => root.querySelector('#dr-stage');

  // The welcome line: a small line over the hero stage that fades by itself
  // and never takes a click (pointer-events: none in style.css).
  let welcomeEl = /** @type {HTMLDivElement | null} */ (null);
  let welcomeTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
  let welcomeArmTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
  let welcomeArmed = false;
  // The bubble is position: fixed beside the cat's head; if the page scrolls
  // (a tap on "Where to" does) it would float over other buttons, so any
  // scroll closes it. Scrolls in the first moments (the render that put the
  // bubble up) are ignored.
  function onWelcomeScroll() { if (welcomeArmed) closeWelcome(); }
  function closeWelcome() {
    if (welcomeTimer !== null) clearTimeout(welcomeTimer);
    if (welcomeArmTimer !== null) clearTimeout(welcomeArmTimer);
    welcomeTimer = null;
    welcomeArmTimer = null;
    welcomeArmed = false;
    document.removeEventListener?.('scroll', onWelcomeScroll, { capture: true });
    welcomeEl?.remove();
    welcomeEl = null;
  }
  function showWelcome(text) {
    closeWelcome();
    if (!text || !homeVisible() || openSheet || dressing?.ui?.builder || dressing?.ui?.choosing) return;
    welcomeEl = document.createElement('div');
    welcomeEl.className = 'visit-welcome';
    welcomeEl.setAttribute('role', 'status');
    welcomeEl.textContent = text;
    let rect = /** @type {DOMRect | null} */ (null);
    try { rect = heroStage()?.getBoundingClientRect?.() ?? null; } catch { rect = null; }
    // A speech bubble that stays off the cat's face: in the stage's top-left
    // corner (the cat rests at a three-quarter turn, so that corner is empty);
    // on a narrow stage it runs along the top edge instead, above the head.
    welcomeEl.setAttribute('data-side', 'corner');
    if (rect && rect.width > 0) {
      const narrow = rect.width < 480;
      if (narrow) welcomeEl.style.fontSize = '0.8rem';
      welcomeEl.style.top = `${Math.round(rect.top + 10)}px`;
      welcomeEl.style.left = `${Math.round(rect.left + 12)}px`;
      welcomeEl.style.maxWidth = `${Math.round(narrow ? rect.width - 120 : Math.min(190, rect.width * 0.3))}px`;
    }
    document.body.appendChild(welcomeEl);
    document.addEventListener?.('scroll', onWelcomeScroll, { capture: true, passive: true });
    welcomeArmTimer = setTimeout(() => { welcomeArmTimer = null; welcomeArmed = true; }, 60);
    welcomeTimer = setTimeout(closeWelcome, WELCOME_MS);
  }

  // showVisit(result, { onClosed }): result is progression.recordVisit()'s.
  // A milestone shows the celebration and returns true; onClosed(reason) runs
  // once when it closes ('done', or 'walk' when a walk started over it).
  // Otherwise the welcome line shows, it returns false, and onClosed is not called.
  /** @param {any} result @param {{ onClosed?: any }} [opts] */
  function showVisit(result, { onClosed } = {}) {
    greeted = true;
    // The birthday: confetti on every open while it is on, and the song armed.
    if (partyOn() && homeVisible()) { party.burst(); armSong(); }
    // Hidden: a walk already started (a room partner pressed Start during the
    // splash). Nothing goes up over the walk, but the prize is still worn.
    if (!homeVisible()) {
      progression.wearPendingVisitPrize();
      return false;
    }
    const milestone = result && result.milestone;
    if (milestone && !visitOpen()) {
      visitClosed = typeof onClosed === 'function' ? onClosed : null;
      const shownOk = celebration.show(milestone, {
        petName: activeCat(progression.state).name || '',
        anchor: () => heroStage()?.getBoundingClientRect?.(),
        thumb: thumbs?.accessories?.[milestone.prize?.id],
      });
      if (shownOk) {
        // The "next thing" line now says there is a present to open.
        if (celebration.hasPresent()) render();
        // The badge pops once now that the greeting is in view (not on the
        // first render, which the splash covers).
        try { root.querySelector('.dr-visit')?.classList.add('pop'); } catch { /* a nicety */ }
        syncNearbyCard(); // the nearby card steps aside
        return true;
      }
      visitClosed = null;
    }
    const n = Math.floor(asFiniteNonNeg(result && result.visits, 0));
    // The cat speaks only on a first or milestone visit (one voice on Home).
    if (isMilestone(n)) showWelcome(welcomeLine(n));
    if (!showMovedNotice() && !showClanMoment()) showRoleStep();
    syncNearbyCard(); // the greeting has run: a room found meanwhile may ask now
    return false;
  }

  // The dressing room's hero cat: ONE stage (one WebGL canvas) and ONE
  // controller per home base, made on the first render that needs them. The
  // canvas is re-mounted into the fresh #dr-stage after every render
  // (afterRender), so a colony poll or a roster change mid-drag keeps the cat.
  let stage = /** @type {ReturnType<typeof createCatStage> | null} */ (null);
  let dressing = /** @type {ReturnType<typeof createDressingRoom> | null} */ (null);
  let nudgePlace = /** @type {string | null} */ (null); // a place she could not open: wobbles once, on the next render
  let thumbs = /** @type {ReturnType<typeof menuThumbnails> | null} */ (null); // menuThumbnails(), made once with the dressing room
  // The world map's pan and pinch (ui/mappan.js), wired to the map each render
  // of Change place draws (Clan Edition), and the view it shows: kept across
  // renders (a card opening, a colony poll), forgotten when Change place is
  // opened afresh. Every render detaches the last one first, so no listener is left on a map that is gone.
  let mapPan = /** @type {ReturnType<typeof import('./mappan.js').attachMapPan>} */ (null);
  let mapView = /** @type {NonNullable<ReturnType<typeof import('./mappan.js').attachMapPan>>['view']} */ (null);
  let shownCard = /** @type {string | null} */ (null); // the place card the last render drew (scrolled into view when new)
  const walkDoor = createWalkMapDoor({ root, getState: () => progression.state, getIsTouch, reduced: reducedNow, settings, live: () => shown && openSheet === 'places' }); // the walkable Change place (src/worldwalk/), kept across renders
  function dropMapPan() {
    walkDoor.drop(shown && openSheet === 'places'); const pan = mapPan;
    mapPan = null;
    registerMap(null);
    try { pan?.detach?.(); } catch { /* the map is gone anyway */ }
  }
  function attachWorldMap(s) {
    if (walkDoor.on()) { walkDoor.mount(); return; } const kit = sheets.kit; if (openSheet !== 'places') return; if (!kit) { const model = worldMapModel(s, CATALOG); mapView = frameMap(root.querySelector?.('.wm-frame'), WORLD_VIEW, tapTargets(model), focusOf(model), mapView) ?? mapView; loadSheetKit().then(() => { if (shown && openSheet === 'places' && !mapPan) attachWorldMap(s); }, (err) => note('ui', err)); return; } // the pan arrives a moment after the map is drawn
    try {
      const model = worldMapModel(s, CATALOG);
      // The drawn box (WORLD_VIEW), not the bare world: her Moor reaches
      // above its top edge and is never cut off.
      mapPan = kit.attachMapPan(root.querySelector?.('.wm-frame'), {
        world: WORLD_VIEW, targets: tapTargets(model), focus: focusOf(model), view: mapView,
        onView: (v) => { mapView = v; },
      });
      if (mapPan?.view) mapView = mapPan.view;
      registerMap(mapPan);
    } catch (err) {
      console.warn('Whisker Walk: the world map could not pan', err);
      note('ui', err);
    }
  }
  // A backstop where the map's 260 px floor wins (a short screen, a zoomed
  // browser, a long lock line): a card that has just opened is scrolled into
  // view, the least that shows it. Never smoothly under reduced motion (the
  // game's switch or the system's).
  function revealMapCard() {
    const id = openSheet === 'places' ? dressing?.ui?.mapCard ?? null : null;
    const fresh = !!id && id !== shownCard;
    shownCard = id;
    if (!fresh) return;
    try {
      const reduce = !!settings?.all?.()?.reducedMotion
        || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      root.querySelector?.('.wm-card')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    } catch { /* a nicety */ }
  }
  function ensureDressing() {
    if (dressing) return dressing;
    thumbs = menuThumbnails();
    fillFoundThumbs(thumbs, progression.state.unlocked.accessories);
    stage = createCatStage({ buildCat, thumbs });
    dressing = createDressingRoom({
      progression, catalog: CATALOG, stage, sync, thumbs, getIsTouch,
      onChange: render,
      onOpenSheet: (id) => setSheet(id),
      onProfileChange: () => rooms?.retrackProfile?.(),
      onCatSaved: () => rooms?.pushProfileNow?.(),
      // Spending paw points asks first ("Get it?"), on the same card as Start over.
      confirmSpend: (opts) => confirmCard.ask(opts),
      // Change place: a place she can walk is picked and she is back home with
      // its card; a locked or unaffordable one stays, but answers the tap: it
      // wobbles (the render this tap causes) and one line says what is missing.
      onPlaced: (id, outcome) => {
        if (outcome) {
          if (openSheet === 'places') { openSheet = null; backTo = null; }
          return;
        }
        const why = placeWhyLine(progression.state, CATALOG, id);
        if (!why) return;
        nudgePlace = id;
        try { toast?.(why); } catch { /* a toast is never worth a crash */ }
      },
    });
    return dressing;
  }

  // The sheets on offer: Sync only when cloud saves are set up, Play together
  // only when multiplayer is. Menu and Change place always. (The den shop
  // lives inside the den now — ui/denshopview.js.)
  function availableSheets() {
    return HOME_SHEETS.filter((id) => {
      if (id === 'sync') return !!(sync && sync.available);
      if (id === 'together') return !!(rooms && rooms.available);
      if (id === 'role') return !!(activeCat(progression.state).custom || ownRole(progression.state)); // a made cat has a role; a ready-made one only a rank, by deeds
      return true;
    });
  }

  // The 👫 button beside Start, on the dressing room and on every sheet but
  // its own: one tap to the party screen. In a room it says how many are in.
  // (A phone shows it round, the 👫 only; the words stay its name.)
  function playTogetherHtml(roomState) {
    if (!rooms || !rooms.available || openSheet === 'together') return '';
    const n = roomState && Array.isArray(roomState.roster) ? roomState.roster.length : 0;
    const words = roomState ? `${n} together` : 'Play together';
    return `<button id="btn-play-together" class="dr-together" type="button" aria-label="${escapeHtml(words)}">`
      + `<span aria-hidden="true">👫</span><span class="dr-together-words" aria-hidden="true">${escapeHtml(words)}</span></button>`;
  }

  // The 🏠 My den button beside Start (den shop UX M4): opens the den sheet, no walk. Not in a
  // room (the den never joins one) and not on the Play together sheet's dock.
  function denButtonHtml(roomState) {
    if (roomState || openSheet === 'together') return '';
    return '<button id="btn-my-den" class="dr-together dr-den" type="button" aria-label="My den">'
      + '<span aria-hidden="true">🏠</span><span class="dr-together-words" aria-hidden="true">My den</span></button>';
  }
  // Opens the sheet (or, with no sheet wired, walks in as before). "Walk in" inside it does the old walk.
  function openDen() {
    if (!onOpenDen) { noteDenVisit(); onVisitDen?.(); return; }
    onOpenDen({ onWalkIn: () => { noteDenVisit(); onVisitDen?.(); } });
  }

  // "I already have a cat" (cat login M5.2): a small link under Start on a device that has never been played
  // and is not linked to a cloud save (a brand-new iPad on day one). It goes straight to the Load cat box.
  // Drawing it asks nothing of the network. Gone once there is any progress, a link, or a guided walk begun.
  function haveCatHtml(roomState) {
    if (roomState || dressing?.ui?.wardrobe || !sync?.available) return '';
    const s = progression.state;
    try {
      if (sync.getCode?.()) return '';
      if (s.tutorial?.first !== null || s.points > 0 || s.lifetimePoints > 0 || Object.values(s.walks ?? {}).some((n) => n > 0)) return '';
    } catch { return ''; }
    return '<button id="btn-have-cat" class="hb-have-cat" type="button">I already have a cat</button>';
  }
  // Opens the My cat sheet with the Load cat box open and focused. The box is in the lazy chunk, so it
  // is focused again when the chunk has drawn it.
  function haveCat() {
    cl.bringOpen = true; cl.error = null; cl.hopEntry = false;
    setSheet('sync');
    const focusBox = () => { try { root.querySelector('#sync-load-code')?.focus?.(); } catch { /* a nicety */ } };
    focusBox();
    loadCatlogin().then(() => { if (openSheet === 'sync') focusBox(); });
  }

  // The cat Start walks, named while a locked cat or a try-on is on show.
  function startAs() {
    try { return dressing?.walkingAs?.() ?? null; } catch { return null; }
  }

  // Start, with Play together beside it when multiplayer is on.
  function startRowHtml(roomState) {
    return `<div class="dr-start-row">${playTogetherHtml(roomState)}${denButtonHtml(roomState)}${renderStartButtonHtml(roomState, { as: startAs(), gettingReady })}</div>`;
  }

  // null (or anything not on offer) = back to the dressing room. Where a sheet's
  // Back goes is a small chain: a sheet opened from the Menu goes back to the
  // Menu; a sheet For grown-ups opened goes back to For grown-ups, which goes
  // back where it came from (grownupsBackTo); the Menu and Change place go home.
  let backTo = /** @type {string | null} */ (null);
  let grownupsBackTo = /** @type {string | null} */ (null);
  let journalBackTo = /** @type {string | null} */ (null); // where the Journal's own Back goes while My clan (opened from it) is on top
  function backTargetFor(next, prev) {
    if (!next || next === 'menu' || next === 'places') return null;
    if (prev === 'grownups' && GROWNUP_SHEETS.includes(next)) return 'grownups';
    // back to For grown-ups from one of its sheets: it keeps its own way back
    if (next === 'grownups' && backTo === 'grownups') return grownupsBackTo;
    // My clan opened from the Journal's line goes back to the Journal, which keeps its own way back
    if (prev === 'journal' && next === 'colony') return 'journal';
    if (next === 'journal' && backTo === 'journal') return journalBackTo;
    return prev === 'menu' ? 'menu' : null;
  }
  function setSheet(id) {
    const want = resolveSheet(id);
    const next = want && availableSheets().includes(want) ? want : null;
    const prev = openSheet;
    // Play together's open room-code box and name box close with the sheet.
    if (prev === 'together' && next !== 'together') { joinOpen = false; editingName = false; joinCodeDraft = ''; }
    // Back to the sheet under this one is not an open of it (for the counts).
    const returning = !!prev && !!next && (next === 'menu' || (next === 'grownups' && backTo === 'grownups') || (next === 'journal' && backTo === 'journal'));
    if (next === 'colony' && prev === 'journal') journalBackTo = backTo; // the Journal's own way back, before it changes
    backTo = backTargetFor(next, prev);
    if (next === 'grownups') grownupsBackTo = backTo;
    if (next === 'colony' && prev !== 'colony') wantPlayerPets();
    openSheet = next;
    // The world map opens afresh, round today's place, from any other screen.
    if (next === 'places' && prev !== 'places') mapView = null;
    // Leaving Change place with a place's card open: the card goes with it,
    // so the map is bare when she comes back.
    if (prev === 'places' && next !== 'places' && dressing?.ui?.mapCard) dressing.back?.();
    backupMsg = null; // a restore's result line is for the sheet it happened on
    cl.moreOpen = false; // the My cat sheet opens with More shut
    // Usage counts: a sheet opened from somewhere else, not a re-open of itself.
    // (Back from a sheet to the Menu, or to For grown-ups, is not an open of it.)
    if (next && next !== prev && !returning) { try { progression.noteUse?.(next); track('use', `sheet:${next}`); } catch { /* a count, never a blocker */ } }
    render();
    root.scrollTop = 0; // a sheet (or the room) opens at its top
    // Keyboard and screen-reader users land on the new screen's first control,
    // or, going back, on the door they came through (the Menu, a tile, the card).
    try {
      const back = (next === null || next === 'menu' || next === 'grownups' || next === 'journal') && prev ? root.querySelector(`[data-dr-sheet="${prev}"]`) : null;
      (back?.querySelector?.('.cs-open') ?? back ?? (next ? root.querySelector('#hb-back') : null))?.focus?.({ preventScroll: true }); // (the stats card: its button)
    } catch { /* a nicety */ }
  }

  // The sheet's "← Back" button, and the browser's Back and Escape (back()).
  function sheetBack() { setSheet(backTo); }

  // ---- The Menu sheet (Launch A) -------------------------------------------
  // The old header's stats line, the rank's next step in plain words, six big
  // kid tiles (My den last), a slim Sound & controls row and one quiet For
  // grown-ups door.
  function menuStatsHtml(s) {
    const rank = rankFor(s.lifetimePoints);
    const life = asFiniteNonNeg(s.lifetimePoints, 0);
    const nextLine = rank.next
      ? `${Math.max(0, rank.next.at - life)} ${PAW} more to ${escapeHtml(rank.next.title)}`
      : 'Top rank!';
    // s.streak / s.race come through progression's sanitizers on every load,
    // but this is an innerHTML display path: coerce again here.
    const streakCount = asFiniteNonNeg(s.streak?.count, 0);
    const today = new Date().toISOString().slice(0, 10);
    const raceBestMs = s.race?.date === today ? asFiniteNonNeg(s.race?.bestMs, null) : null;
    const gold = goldForEdition();
    return [
      `<span>🏆 ${escapeHtml(rank.title)} · ${nextLine}</span>`,
      streakCount >= 2 ? `<span>🔥 ${streakCount} days in a row</span>` : '',
      `<span>Best ever ${asFiniteNonNeg(s.bestWalk, 0)} ${PAW}</span>`,
      renderGoldenTallyHtml(goldenFound(s.golden, gold), gold.size),
      raceBestMs != null ? `<span>Today’s race best: ${(raceBestMs / 1000).toFixed(1)}s 🏁</span>` : '',
      s.kitten?.stage === 3 ? '<span>🐱 Mochi lives with you now</span>' : '',
    ].filter(Boolean).join('');
  }

  function menuTileSub(id, s, roomState) {
    if (id === 'skills') return `${SKILLS.filter((k) => hasSkill(s, k.id)).length} of ${SKILLS.length} earned`;
    if (id === 'journal') return 'critters + golden mice';
    if (id === 'together' && roomState) {
      const n = Array.isArray(roomState.roster) ? roomState.roster.length : 0;
      return `${n} together now`;
    }
    return '';
  }

  // My den is a tile, not a sheet: a tap goes straight there (onVisitDen), as
  // its old card at the bottom of Change place did, so it says "go now". The
  // den never joins a room walk (main.js starts it on its own), so a room
  // hides it, as before.
  function denTileHtml(roomState) {
    if (roomState) return '';
    const n = Object.keys(progression.state?.den?.placed ?? {}).length;
    const sub = !onOpenDen ? 'go now' : n ? `${n} placed` : 'shop and arrange';
    return '<button class="hb-tile hb-tile-den" id="btn-visit-den" type="button"><span class="hb-tile-icon" aria-hidden="true">🏠</span>'
      + `<span class="hb-tile-name">My den</span><small>${sub}</small></button>`;
  }

  function renderMenu(s, roomState) {
    const on = availableSheets();
    const tiles = MENU_TILES.filter((id) => on.includes(id)).map((id) => {
      const sub = menuTileSub(id, s, roomState);
      return `<button class="hb-tile" data-dr-sheet="${id}"><span class="hb-tile-icon" aria-hidden="true">${SHEET_ICON[id]}</span>`
        + `<span class="hb-tile-name">${escapeHtml(SHEET_NAME[id])}</span>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}</button>`;
    }).join('') + denTileHtml(roomState); // the den is the sixth tile, after Skills
    const door = (id, cls) => `<button class="${cls}" data-dr-sheet="${id}"><span class="hb-row-icon" aria-hidden="true">${SHEET_ICON[id]}</span>`
      + `<span class="hb-row-name">${escapeHtml(SHEET_NAME[id])}</span><span class="hb-row-go" aria-hidden="true">›</span></button>`;
    return `<section class="hb-menu" aria-labelledby="hb-menu-title"><h2 id="hb-menu-title">Menu</h2>
      <p class="hb-menu-stats">${menuStatsHtml(s)}</p>
      <div class="hb-tiles">${tiles}</div>
      ${on.includes('role') ? door('role', 'hb-row') : ''}
      ${door('controls', 'hb-row')}
      ${door('grownups', 'hb-grownups-door')}
    </section>`;
  }

  // ---- The Change place sheet (Launch A) -----------------------------------
  // Her map and places (the dressing room's) and her clan in one line. The den
  // is a Menu tile now: unlike every place here it starts a walk at once.
  // Day / Dusk, at the top of Change place: the one place it is chosen. Dusk
  // needs the Glow Collar, so without it the choice shows greyed and says so
  // (hidden, she could never find out dusk exists). id dusk-toggle is the real
  // control Start reads when it is on screen.
  function duskChoiceHtml(s) {
    const glow = s.equipped.collar === 'glow';
    return `<div class="hb-dusk${glow ? '' : ' off'}">
      <label class="hb-dusk-switch"><input type="checkbox" id="dusk-toggle" role="switch" aria-label="Explore at dusk"${glow ? '' : ' aria-describedby="dusk-why" disabled'} ${glow && duskWanted ? 'checked' : ''} /><span class="hb-dusk-day">☀️ Day</span><span class="hb-dusk-night">🌙 Dusk</span></label>
      ${glow ? '' : '<small class="hb-dusk-why" id="dusk-why">wear the Glow Collar</small>'}
    </div>`;
  }

  // The world map's first-time line (hints.js 'map', once). Decided when the
  // sheet comes up, whichever door she came through (the home card, the Menu,
  // show({ sheet })), kept for that sheet's life, forgotten when it closes.
  // Picture-card Legacy has no map, so no line and no count; tips off, none.
  // 🗺️ is the same picture game/tips.js has for 'map' (not imported: that
  // module pulls in three.js).
  let mapHintOn = false;
  function syncMapHint() {
    if (openSheet !== 'places') { mapHintOn = false; return; }
    if (mapHintOn || !shown) return;
    const s = progression.state;
    if (settings?.get?.('showTips') === false) return;
    if ((s.tutorial?.hints?.map ?? 0) >= hintMax('map')) return;
    mapHintOn = true;
    progression.countHint('map');
  }
  function mapHintHtml() {
    return mapHintOn ? `<p class="wm-hint">🗺️ ${escapeHtml(tutorialLine('hint.map', { touch: !!getIsTouch() }))}</p>` : '';
  }

  function renderPlaces(s, roomState) {
    const d = ensureDressing();
    const partner = s.colony?.partner?.petName;
    const line = clanLineHtml(clanPickerModel(s), typeof partner === 'string' && partner ? partner : 'your partner', { canChoose: woodsOpen(s, CATALOG) });
    return `<section class="hb-places" aria-labelledby="hb-places-title"><h2 id="hb-places-title">Change place</h2>
      ${duskChoiceHtml(s)}
      ${d.placesHtml(walkDoor.on() ? { clanLineHtml: line, frameHtml: walkDoor.html } : { clanLineHtml: line, hintHtml: mapHintHtml() })}
    </section>`;
  }

  // One sheet's content: the same sections the old tabs held.
  function renderSheetBody(id, s, colonyStatus, roomState) {
    switch (id) {
      case 'menu': loadSheetKit().catch(() => {}); return renderMenu(s, roomState); // the Journal, Gift code and map pan are one tap on: fetched before she asks
      case 'grownups': loadSheetKit().catch(() => {}); return renderGrownups();
      case 'places': loadSheetKit().catch(() => {}); return renderPlaces(s, roomState);
      case 'skills': if (!sheets.kit) return lateSheetHtml(() => shown && openSheet === 'skills', render); return `
        <section class="skills-section"><h2>Skills ⭐</h2>
          <p class="skills-intro">Abilities aren’t bought — they’re earned. Each cat earns her own: grow a stat
            to the star it asks for and the ability stays with her.</p>
          ${sheets.kit.renderSkillsHtml(s)}
          ${sheets.kit.renderFightMovesHtml(s, { owned: progression.ownedMoves(), canBuy: (id) => progression.canBuyMove(id) })}
        </section>`;
      case 'colony': if (!sheets.kit) return lateSheetHtml(() => shown && openSheet === 'colony', render); return `
        <section class="colony-section"><h2>${escapeHtml(SHEET_NAME.colony)} 🐈</h2>
          ${sheets.kit.renderColonyHtml({
            colony: s.colony, me: myId, members: progression.colonyMembers(), now: Date.now(),
            status: colonyStatus, clanRoles: s.clanRoles, clanName: ownClanTitle(s), alliesName: alliesName(s),
            owned: s.unlocked.accessories, catalog: CATALOG,
            pairing: {
              busy: pairBusy, error: pairError, code: pairCode,
              hasPetName: validPetName(s.petName ?? ''),
            },
            trades: { give: tradeGive, want: tradeWant, confirmId: tradeConfirmId, busy: tradeBusy, error: tradeError },
          })}
        </section>
        <section class="friends-section">
          ${renderStrayFriends()}
          ${renderPlayerPets()}
        </section>`;
      // Play together holds every code a child meets: the room's, then (from
      // the old Friends sheet) her friend code. Outside a room the friend code
      // sits in its Friends part (renderWalkTogether); in a room it stays
      // under the room, as it always was.
      case 'together': {
        const choosing = !!rooms?.available && !rooms.getState();
        return `
        <section class="walk-together"><h2>Play together 👫</h2>
          ${renderWalkTogether()}
        </section>
        ${cloud && cloud.available && !choosing ? `<section class="friends-section">
          ${renderFriendCode()}
        </section>` : ''}`;
      }
      case 'journal': {
        const k = sheets.kit; if (!k) return lateSheetHtml(() => shown && openSheet === 'journal', render); const gold = goldForEdition(); k.loadPageHints(() => { if (shown && openSheet === 'journal') render(); }); // the lazy places' hints
        return `
        <section class="journal-section"><h2>Journal 📖</h2>
          ${k.storyPagesAboveHtml(s.placeStories, s.clanPick?.mine)}${k.renderJournalHtml(s.journal ?? {}, goldenFound(s.golden, gold), gold.size,
    { chasedOff: s.feats?.intruder ?? 0 })}
          ${k.storyPagesBelowHtml(s.placeStories)}${k.renderThingsToWearHtml(s, CATALOG)}${passportHtml(s)}
          <button type="button" class="hb-journal-friends" data-dr-sheet="colony">${escapeHtml(phrase('journal.friendsMoved'))}</button>
        </section>`;
      }
      case 'album': return `
        <section><h2>Album 📸</h2><div class="photos">
          ${album.photos.length
            ? album.photos.map((p) => {
              // p.date is sanitize-shaped (YYYY-MM-DD or absent — see
              // album.js's sanitizePhoto/YMD_PATTERN) via the
              // cloud-load path, but a plain local-storage load never
              // routes through that sanitizer — escapeHtml it too, same
              // as label/area, rather than trust the shape to hold.
              const caption = [escapeHtml(p.label), escapeHtml(p.area), ...(p.date ? [escapeHtml(p.date)] : [])].join(' · ');
              return `<figure class="photo-framed"><img src="${escapeHtml(p.thumb)}" alt="${escapeHtml(p.label)}"><figcaption>${caption}</figcaption></figure>`;
            }).join('')
            : emptyStateHtml('album')}
        </div></section>`;
      case 'role': return renderRole();
      case 'sync': return `<section class="walk-together sync-cloud"><h2>${escapeHtml(SHEET_NAME.sync)} ☁️</h2>${renderSync()}</section>`;
      case 'settings': return renderSettings();
      case 'controls': return renderControls();
      case 'code': return sheets.kit ? sheets.kit.renderRedeemHtml({ text: redeemText, busy: redeemBusy, result: redeemResult, catalog: CATALOG }) : lateSheetHtml(() => shown && openSheet === 'code', render);
      default: return '';
    }
  }

  // A re-render rebuilds the controls, so the one she was on (a Settings
  // switch, a select) would lose keyboard focus: put it back on its twin.
  function focusedId() {
    try {
      const a = document.activeElement;
      return a && a.id && root.contains?.(a) ? a.id : null;
    } catch { return null; }
  }
  function refocus(id) {
    if (!id) return;
    try {
      const a = document.activeElement;
      if (a && a.id === id && root.contains?.(a)) return; // already there (the dressing room put it back)
      const sel = typeof CSS !== 'undefined' && CSS.escape ? `#${CSS.escape(id)}` : (/^[\w-]+$/.test(id) ? `#${id}` : null);
      if (sel) root.querySelector(sel)?.focus?.({ preventScroll: true });
    } catch { /* focus is a nicety */ }
  }

  function render() {
    const fid = focusedId();
    dropMapPan(); // this render replaces the map (or leaves it)
    // The welcome line belongs to the cat on the home screen: a sheet or the
    // cat builder sends it away at once.
    if (openSheet || dressing?.ui?.builder || dressing?.ui?.choosing) closeWelcome();
    const s = progression.state;
    showEditionTitle(document);
    const colonyStatus = colonySync ? colonySync.status() : { mode: 'local' };
    noteColonyPairing(colonyStatus);
    if (openSheet && !availableSheets().includes(openSheet)) openSheet = null;
    syncMapHint();
    const glowReady = s.equipped.collar === 'glow';
    const roomState = rooms && rooms.available ? rooms.getState() : null;
    // Home's Today's walk card says when dusk is chosen: a small moon, status
    // only (the choice itself is in Change place).
    const duskBadge = glowReady && duskWanted ? '<span class="dr-dusk-badge" role="img" aria-label="Explore at dusk">🌙</span>' : '';
    if (openSheet) {
      // Ruling 10: every sheet keeps Start pinned at the bottom (the host-a-
      // room flow presses "Explore together" from 👫 Play together). The room
      // isn't rendered here, so this is still the only #btn-start.
      const chosen = Object.prototype.hasOwnProperty.call(CATALOG.areas, s.area) ? s.area : Object.keys(CATALOG.areas)[0];
      // Where the walk actually happens: Legacy walks the Neighborhood in place
      // of a Clan-only choice, and must not name it.
      const areaId = effectiveArea({ area: chosen, edition: s.edition }, CATALOG);
      // Menu and Change place are doors, not screens of their own: no dock.
      const door = openSheet === 'menu' || openSheet === 'places';
      // The dock by sheet: none on the doors or the grown-ups' sheets (no
      // "Explore" under "Start over"); the whole dock (Start and Play
      // together) on Play together, whose room starts from it; on the other
      // sheets only where and Start. Dusk is chosen in Change place only; a
      // Start from any dock reads that choice (duskWanted).
      const dock = door || openSheet === 'grownups' || GROWNUP_SHEETS.includes(openSheet) || openSheet === 'sync' ? 'none' : openSheet === 'together' ? 'full' : 'slim';
      const back = backTo === 'menu' ? '← Back to the menu' : backTo === 'grownups' ? '← Back' : backTo === 'journal' ? '← Back to the journal' : '← Back to my cat';
      // From a sheet the Menu (or For grown-ups) opened, home is two Backs or
      // more: a cat face at the row's right goes straight there.
      const home = backTo
        ? '<button id="hb-home" class="hb-home" type="button" aria-label="Back to my cat"><span aria-hidden="true">🐱</span></button>' : '';
      // Change place is the world map, which takes the height
      // left on the screen (style.css, .hb-sheet-map).
      const worldMap = openSheet === 'places';
      root.innerHTML = `
      <div class="homebase-scroll hb-sheet${door ? ' hb-door' : ''}${worldMap ? ' hb-sheet-map' : ''}" data-sheet="${escapeHtml(openSheet)}">
        <div class="hb-sheet-head"><button id="hb-back" class="hb-back">${back}</button>${home}</div>
        ${renderSheetBody(openSheet, s, colonyStatus, roomState)}
        ${dock === 'none' ? '' : `<footer class="hb-sheet-dock">
          <div class="where"><img src="${escapeHtml(PLACE_PICTURE(areaId))}" alt="" data-remove-on-error>Going to <b>${escapeHtml(placeName(areaId, s.edition, CATALOG))}</b></div>
          ${dock === 'full' ? startRowHtml(roomState) : `<div class="dr-start-row">${renderStartButtonHtml(roomState, { as: startAs(), gettingReady })}</div>`}
        </footer>`}
      </div>`;
      if (openSheet === 'places') {
        attachWorldMap(s);
        // A tap on the map (a place, its card's ✕) puts focus back on its
        // twin in the fresh map.
        dressing?.restoreFocus?.(root, null);
      }
      revealMapCard();
      refocus(fid);
      // The wobble: the card (or map region) she tapped, in the fresh DOM.
      // Skipped when she asked for reduced motion (the CSS also skips it for
      // the system setting).
      const nudge = nudgePlace;
      nudgePlace = null;
      if (nudge && !settings?.all?.()?.reducedMotion) {
        try {
          const q = String(nudge).replace(/["\\]/g, '');
          for (const el of root.querySelectorAll?.(`[data-dr-place="${q}"]`) ?? []) el.classList.add('nudge');
          for (const el of root.querySelectorAll?.(`[data-dr-map-place="${q}"]`) ?? []) el.classList.add('nudge');
        } catch { /* a nicety */ }
      }
      if (stage) stage.setVisible(false); // no frames for a cat nobody can see
      syncFlair();
      syncCelebration();
      syncPairingPoll();
      syncNearby();
      // Player pets: fetched once per open of My clan (see playerPetsDue).
      if (cloud && cloud.available && openSheet === 'colony' && playerPetsDue) { playerPetsDue = false; loadPlayerPets(); }
      return;
    }
    const rank = rankFor(s.lifetimePoints);
    const points = asFiniteNonNeg(s.points, 0);
    // The top bar copies the walk HUD: the title as plain words (Launch A: the
    // edition switch lives in Settings only), the points and rank pills, the
    // quiet visit pill and the Menu door.
    const headerHtml = `<h1 class="dr-title">${PAW} Whisker Walk 2 · <span class="dr-edition">${escapeHtml(editionTitle())}</span></h1>`
      + `<div class="hb-pill hb-points" role="img" aria-label="${points} paw points">${PAW} ${points}</div>`
      + `<div class="hb-pill hb-rank">🏆 ${escapeHtml(rank.title)}</div>`
      + visitBadgeHtml(s.visits)
      + '<button class="hb-menu-btn" data-dr-sheet="menu" aria-label="Menu"><span aria-hidden="true">☰</span><span class="hb-menu-word"> Menu</span></button>';
    const room = ensureDressing();
    if (room.deferRender?.(root)) return; // she is typing her cat's name: runs on blur
    const f = room.captureFocus(root);
    root.innerHTML = room.html({
      headerHtml, startHtml: nextLineHtml(s, roomState) + startRowHtml(roomState) + haveCatHtml(roomState), extrasHtml: duskBadge, rankTitle: rank.title,
    });
    room.afterRender(root);
    // The first pick (or the line's own tap) changed today's walk: its card
    // wobbles once, as a tapped place does on the map.
    if (nudgeToday) {
      nudgeToday = false;
      if (!settings?.all?.()?.reducedMotion) { try { root.querySelector('.dr-today-card')?.classList.add('nudge'); } catch { /* a nicety */ } }
    }
    room.restoreFocus(root, f);
    refocus(fid);
    syncParty();
    syncFlair();
    /** @type {NonNullable<typeof stage>} */ (stage).setVisible(shown);
    syncCelebration();
    syncPairingPoll();
    syncNearby();
  }

  // ---- The "next thing" line (ui/nextthing.js) ------------------------------
  // One line above Start on the home view: not in the wardrobe, and not while
  // she is in a room with someone (the room panel is the next thing there). What it is about this render is kept for the tap.
  let nudgeToday = false;
  let toldNow = /** @type {string | null} */ (null); // the thing to wear the line pointed at on this visit
  const DEN_DAY_KEY = 'whisker-walk-den-day';
  const denVisitedToday = () => { try { return momentStore()?.getItem?.(DEN_DAY_KEY) === utcToday(); } catch { return false; } };
  const noteDenVisit = () => { try { momentStore()?.setItem?.(DEN_DAY_KEY, utcToday()); } catch { /* this visit only */ } };
  function nextLineHtml(s, roomState) {
    if (roomState || dressing?.ui?.wardrobe) return '';
    loadPointer(() => { if (shown && typeof document !== 'undefined') render(); }); // (the job line's lazy chunk: drawn again when it comes)
    let thing = /** @type {(ReturnType<typeof nextThing> & { thing?: string }) | null} */ (null);
    try {
      const ctx = () => ({ catalog: CATALOG, present: celebration.hasPresent(), toldNow, denVisitedToday: denVisitedToday(), guideName: s.tutorial?.guide ?? null, touch: !!getIsTouch(), birthday: birthdayDue(progression) });
      thing = nextThing(s, ctx());
      // Rule 8 counts the visits it has pointed at a thing, once a visit.
      if (thing?.rule === 8 && thing.thing && toldNow !== thing.thing) {
        toldNow = thing.thing;
        progression.noteTold?.(thing.thing);
      }
    } catch (err) {
      console.warn('Whisker Walk: the next-thing line failed', err);
      note('ui', err);
      return '';
    }
    return nextThingHtml(thing);
  }
  // A tap on the line does the obvious thing.
  function nextTap(btn) {
    const action = btn.getAttribute(NEXT_ATTR);
    if (action === 'present') { celebration.openPresent(); return; }
    if (action === 'start') { root.querySelector('#btn-start')?.click?.(); return; }
    if (action === 'pick') { showClanMoment({ force: true }); return; }
    if (action === 'dressup') { root.querySelector('[data-dr-wardrobe]')?.click?.(); return; }
    if (action === 'den') { noteDenVisit(); onVisitDen?.(); return; }
    if (action === 'place') {
      const id = btn.getAttribute('data-next-place');
      const before = progression.state.area;
      if (progression.pickPlace(id) && progression.state.area !== before) sync?.autoSync?.();
      nudgeToday = true;
      render();
      try { root.querySelector('#btn-start')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
    }
  }

  // A clan card: save the pick, then tell the sibling's
  // device (fire-and-forget; a refusal changes nothing and sends nothing).
  // Re-picking the clan already picked sends nothing once that pick has been
  // pushed; after a failed push a re-tap is the way to try again.
  let pushedPick;
  function pickClan(id) {
    const before = progression.state.clanPick?.mine ?? null;
    // The FIRST pick also opens that land and makes it today's walk
    // (progression.pickHome; guided-first-walk design, section 7).
    const picked = progression.pickHome ? progression.pickHome(id) : progression.setClanPick(id); if (picked) themeCue('hook');
    if (picked === 'first') nudgeToday = true;
    if (picked && (progression.state.clanPick?.mine !== before || pushedPick !== id)) {
      pushedPick = id;
      Promise.resolve(colonySync?.noteOwnPick())
        .then((ok) => { if (ok === false && pushedPick === id) pushedPick = undefined; })
        .catch(() => { if (pushedPick === id) pushedPick = undefined; });
    }
    render();
  }

  // The world map's places are <g role="button">s, not <button>s: Enter and
  // Space on one go to the dressing room, which does what a tap does.
  // Holding Enter on a place: the first press opens its card and puts focus
  // on Go here, where the key's repeats would press it (a button acts on
  // Enter's keydown). They are swallowed.
  root.addEventListener('keydown', (e) => {
    if (e.repeat && e.key === 'Enter' && e.target?.closest?.('.wm-card')) { e.preventDefault?.(); return; }
    if (catlogin?.keydown()) return;
    dressing?.handleKeydown?.(e);
  });

  root.addEventListener('click', async (ev) => { const e = /** @type {import('../types/domevent.js').TargetEvent<PointerEvent>} */ (ev);
    // The dressing room's own controls (portraits, slots, picker, places,
    // the wardrobe, the sheet doors and tiles) go to its controller first.
    const nextBtn = e.target.closest?.(`button[${NEXT_ATTR}]`);
    if (nextBtn) {
      nextTap(nextBtn);
      return;
    }
    if (dressing && dressing.handleClick(e)) return;
    if (e.target.closest?.('#hb-back')) {
      sheetBack();
      return;
    }
    if (e.target.closest?.('#hb-home')) {
      setSheet(null);
      return;
    }
    // Change place's clan line (Choose, or Change once picked): the cards again.
    if (e.target.closest?.(`[${MOMENT_ATTR}]`)) {
      showClanMoment({ force: true });
      return;
    }
    const buyMoveBtn = e.target.closest?.('[data-buy-move]');
    if (buyMoveBtn) {
      // Learn now only asks; Yes is the same buyMove as before.
      const id = buyMoveBtn.dataset.buyMove;
      const m = progression.canBuyMove(id) ? moveById(id) : null;
      if (!m) return;
      const q = String(id).replace(/["\\]/g, '');
      confirmCard.ask({
        ...spendAsk({ kind: 'move', name: m.name, price: /** @type {number} */ (m.price), points: progression.state.points }),
        returnFocus: () => root.querySelector(`[data-buy-move="${q}"]`)?.focus?.({ preventScroll: true }),
        onYes: () => {
          progression.buyMove(id); // refused (and nothing spent) if she can no longer afford it
          render();
          // its button is gone once learned: the sheet's way back
          if (!root.querySelector(`[data-buy-move="${q}"]`)) root.querySelector('#hb-back, #hb-home')?.focus?.({ preventScroll: true });
        },
      });
      return;
    }
    const clanCard = e.target.closest?.(`[${PICK_ATTR}]`);
    if (clanCard) {
      track('clan-pick', { at: 'pill', id: clanCard.dataset.clanPick }); pickClan(clanCard.dataset.clanPick);
      return;
    }
    // Colony, no walking name yet: its button leads to the name box.
    if (e.target.id === 'colony-pair-name') {
      needName('colony');
      return;
    }
    if (e.target.id === 'colony-pair-open') {
      await runPairing(() => colonySync.pairing.open());
      return;
    }
    if (e.target.id === 'colony-pair-join') {
      const input = root.querySelector('#colony-pair-code');
      pairCode = sanitizeInviteCode(input ? input.value : pairCode);
      await runPairing(() => colonySync.pairing.join(pairCode), () => { pairCode = ''; });
      return;
    }
    if (e.target.id === 'colony-pair-yes' || e.target.id === 'colony-pair-no') {
      const accept = e.target.id === 'colony-pair-yes';
      await runPairing(() => colonySync.pairing.answer(accept));
      return;
    }
    // Trading. Every button carries data-trade-action. "accept" (the Swap!
    // button) only asks "are you sure?": it must NOT answer. The swap is final,
    // so the answer goes out only from "confirm" (Yes — swap forever).
    const tradeBtn = e.target.closest('[data-trade-action]');
    if (tradeBtn && colonySync) {
      const action = tradeBtn.dataset.tradeAction;
      const id = Number(tradeBtn.dataset.tradeId);
      const hasId = Number.isSafeInteger(id) && id > 0;
      if (tradeBusy) return;
      if (action === 'offer') {
        const give = root.querySelector('[data-trade-give]');
        const want = root.querySelector('[data-trade-want]');
        if (!give || !want) return;
        tradeGive = give.value;
        tradeWant = want.value;
        await runTrade(() => colonySync.trade.offer(tradeGive, tradeWant));
      } else if (action === 'cancel' && hasId) {
        await runTrade(() => colonySync.trade.cancel(id));
      } else if (action === 'decline' && hasId) {
        await runTrade(() => colonySync.trade.answer(id, false));
      } else if (action === 'accept' && hasId) {
        tradeConfirmId = id;
        tradeConfirmShownAt = Date.now();
        tradeError = null;
        render();
      } else if (action === 'back') {
        tradeConfirmId = null;
        render();
      } else if (action === 'confirm' && hasId) {
        // The swap is final: only a deliberate second click counts, never the
        // tail of a double-tap on Swap! (see confirmClickAllowed).
        if (!confirmClickAllowed({ confirmId: tradeConfirmId, id, shownAt: tradeConfirmShownAt, now: Date.now(), detail: e.detail })) return;
        await runTrade(() => colonySync.trade.answer(id, true));
      }
      return;
    }
    if (e.target.id === 'btn-start') {
      if (dressing && !dressing.startAllowed({ detail: e.detail })) return; // the tail of a double-tap on Done
      const dusk = root.querySelector('#dusk-toggle');
      // A previewed cat or a tried-on accessory is never walked: the walk
      // reads the save's equipped cat and accessories (Review Focus 1).
      // Start is never beside the dusk switch now (it is in Change place, which
      // has no dock), so the choice made there stands (while the Glow Collar
      // that allows it is still on).
      const duskMode = dusk ? !!dusk.checked : !!(duskWanted && progression.state.equipped.collar === 'glow');
      dressing?.clearPreview();
      // Redraw without the preview, so "(trying)" can't linger if this start
      // doesn't leave home (a room start that fails).
      render();
      onStartWalk({ duskMode });
      return;
    }
    if (e.target.closest?.('#btn-play-together')) {
      setSheet('together');
      return;
    }
    if (e.target.closest?.('#btn-have-cat')) {
      haveCat();
      return;
    }
    if (e.target.closest?.('#btn-visit-den') || e.target.closest?.('#btn-my-den')) {
      openDen();
      return;
    }
    // Start over asks first, in the page (window.confirm is a silent "no" in
    // the iOS app). Progression keeps a copy of what it erases, which Cloud
    // save can bring back; the album's photos are not kept.
    // "Play the first walk again": the next solo walk on the street is the
    // guided first walk (no second gift: progression gives it once a save).
    if (e.target.id === 'set-replay-first' || e.target.closest?.('#set-replay-first')) { // the tap may land on its icon or words
      progression.setTutorialFirst?.(null);
      replayNote = true;
      render();
      return;
    }
    if (e.target.id === 'btn-fresh' || e.target.id === 'btn-fresh-back') {
      openFresh(e.target.id === 'btn-fresh-back');
      return;
    }
    const swBtn = e.target.closest?.('[data-switch-player]');
    if (swBtn && !swBtn.disabled) { switchPlayerTo(swBtn.getAttribute('data-switch-player')); return; }
    if (e.target.id === 'btn-reset') {
      confirmCard.ask({
        text: 'Erase all progress and start over?',
        note: sync && sync.available ? 'A copy is kept, so Cloud save ☁️ can bring it back. Photos are not kept.' : '',
        yes: 'Yes, start over',
        danger: true,
        returnFocus: () => root.querySelector('#btn-reset')?.focus?.({ preventScroll: true }),
        onYes: () => {
          progression.reset();
          album.clear();
          backupMsg = null;
          dressing?.clearPreview(); // a preview of the old save means nothing now
          openSheet = null; // back to the (fresh) cat
          render();
          root.scrollTop = 0;
        },
      });
      return;
    }
    // Cloud save's kept copies: put one back, after asking.
    const restoreBtn = e.target.closest?.('[data-backup-restore]');
    if (restoreBtn) {
      const kind = /** @type {string} */ (restoreBtn.getAttribute('data-backup-restore'));
      if (!Object.hasOwn(BACKUP_ASK, kind)) return;
      confirmCard.ask({
        ...BACKUP_ASK[kind],
        returnFocus: () => root.querySelector(`[data-backup-restore="${kind}"]`)?.focus?.({ preventScroll: true }),
        onYes: () => {
          let ok = false;
          try { ok = progression.restoreBackup(kind); } catch (err) { console.warn('Whisker Walk: restore failed', err); note('save', err); }
          if (ok) dressing?.clearPreview();
          backupMsg = ok ? 'Done! Your earlier progress is back.' : 'That didn’t work, so nothing was changed.';
          // an Undo that put an earlier cat's key back needs the same one reload
          if (ok && progression.takeKeyChanged?.()) { bringHere(); return; }
          render();
          // a copy from before Rosa's retirement says her farewell, as a cloud load does
          if (ok) {
            const farewell = progression.takeFarewell();
            if (farewell) showNotice(farewell);
          }
        },
      });
      return;
    }
    // A picked star name goes through the same validated path as the text
    // field: the chosen name IS state.petName (no new field, spec §6.1).
    const starPick = e.target.dataset?.topName;
    if (starPick !== undefined) {
      if (goodNewPetName(starPick)) {
        progression.setPetName(starPick);
        petNameError = null;
        editingName = false;
      } else {
        petNameError = WALKING_NAME_RULE;
      }
      render();
      return;
    }
    // "Use {her cat's name}": the offer is worked out again from the save,
    // never read back from the page.
    if (e.target.id === 'wt-petname-use') {
      const offer = offeredWalkingName(progression.state);
      if (offer) {
        progression.setPetName(offer);
        petNameError = null;
      }
      render();
      return;
    }
    // TV mode: the walking name is typed with the letter picker (same rule as Save).
    if (e.target.id === 'wt-petname-open') {
      Promise.resolve(tvHooks.picker?.({ initial: root.querySelector('#wt-petname-input')?.value ?? '', valid: goodNewPetName, titleId: 'pad.picker.title.walker' }))
        .catch(() => null)
        .then((picked) => {
          if (picked != null && goodNewPetName(picked)) {
            progression.setPetName(picked);
            petNameError = null;
            editingName = false;
          }
          render();
        });
      return;
    }
    if (e.target.id === 'wt-petname-save') {
      const input = root.querySelector('#wt-petname-input');
      const name = (input?.value ?? '').trim();
      if (goodNewPetName(name)) {
        progression.setPetName(name);
        petNameError = null;
        editingName = false;
      } else {
        petNameError = validPetName(name) ? 'Please pick a different name.' : WALKING_NAME_RULE;
      }
      render();
      return;
    }
    // The ✏️ on her saved friend name: the box again, her name in it.
    if (e.target.id === 'wt-name-edit') {
      editingName = true;
      petNameError = null;
      render();
      try { root.querySelector('#wt-petname-input')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
      return;
    }
    // Join a room: the room-code box opens under the two choices, and she is
    // put in it. With no name yet its Join leads to the name box (below). A
    // second tap closes it again; what she typed is kept for this visit.
    if (e.target.id === 'wt-join-open') {
      if (joinOpen) {
        const typed = root.querySelector('#wt-join-code')?.value;
        if (typeof typed === 'string') joinCodeDraft = typed.slice(0, 12);
        joinOpen = false;
        joinError = null; // the line was about the closed box
        render();
        return;
      }
      joinOpen = true;
      render();
      try { root.querySelector('#wt-join-code')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
      return;
    }
    // Host or Join with no cat name yet: say so above the name box and go
    // there, as a nearby Join does, instead of a dead button.
    if ((e.target.id === 'wt-host' || e.target.id === 'wt-join') && !validPetName(progression.state.petName ?? '')) {
      if (e.target.id === 'wt-join') {
        const typed = root.querySelector('#wt-join-code')?.value; // kept for when she has a name
        if (typeof typed === 'string') joinCodeDraft = typed.slice(0, 12);
      }
      needName();
      return;
    }
    if (e.target.id === 'wt-host') {
      nearby?.noteOptIn(); // hosting is what makes this device findable nearby
      joinError = null;
      e.target.disabled = true;
      const res = await rooms.host();
      if (!res.ok) joinError = 'Could not host a room — try again.';
      render();
      return;
    }
    if (e.target.id === 'wt-join') {
      const input = root.querySelector('#wt-join-code');
      if (typeof input?.value === 'string') joinCodeDraft = input.value.slice(0, 12);
      e.target.disabled = true;
      const out = await joinTypedRoom(rooms, input?.value ?? '');
      joinError = out.error;
      if (out.ok) joinCodeDraft = '';
      render();
      return;
    }
    // A room found nearby: its row's Join.
    const nearbyCode = e.target.dataset?.nearbyCode;
    if (nearbyCode !== undefined && nearby?.available) {
      await joinNearby(nearbyCode, e.target);
      return;
    }
    if (e.target.id === 'wt-pair-walk') {
      joinError = null;
      e.target.disabled = true;
      const res = await rooms.walkWithPartner();
      if (!res.ok) joinError = 'Could not start exploring together — try again.';
      render();
      return;
    }
    if (e.target.dataset?.kickId !== undefined) { // the host's Send away on a cat's chip (ui/roomui.js)
      e.target.disabled = true;
      if (!(await rooms.kick(e.target.dataset.kickId)).ok) joinError = 'Could not send that cat away — try again.';
      render(); return;
    }
    if (e.target.id === 'wt-leave') {
      await rooms.leave();
      render();
      return;
    }
    if (e.target.dataset.action === 'hide-player') {
      // Unilateral-friendship mitigation (Task 3, final fix wave): stop
      // showing this visitor in the roster (and, on future walks, as a
      // ghost) on THIS device — see src/blocklist.js for why this can't be
      // a server-side fix. Asks first; Show again undoes it. Re-fetches +
      // re-filters the roster rather than just removing the DOM row, so the
      // "No player pets yet…" empty state appears correctly if this was the
      // last one.
      const id = e.target.dataset.playerId;
      const name = playerPetNames.get(id) ?? 'this cat';
      const q = String(id).replace(/["\\]/g, '');
      confirmCard.ask({
        text: `Hide ${name}?`,
        note: 'You won’t see their cat any more.',
        yes: 'Yes, hide',
        returnFocus: () => root.querySelector(`[data-action="hide-player"][data-player-id="${q}"]`)?.focus?.({ preventScroll: true }),
        onYes: () => {
          cloud.blockPlayer?.(id);
          loadPlayerPets();
        },
      });
      return;
    }
    if (e.target.dataset.action === 'unhide-player') {
      cloud.unblockPlayer?.(e.target.dataset.playerId);
      loadPlayerPets();
      return;
    }
    if (e.target.id === 'friend-code-add') {
      const input = root.querySelector('#friend-code-input');
      const prefix = normalizeFriendCode(input?.value ?? '');
      friendCodeError = null;
      friendCodeCandidate = null;
      friendCodeSuccess = null;
      if (!FRIEND_CODE_RE.test(prefix)) {
        friendCodeError = 'Enter a valid friend code, e.g. CAT-3FA85F64.';
        render();
        return;
      }
      friendCodeBusy = true;
      render();
      try {
        const rows = await cloud.findByFriendCode(prefix);
        const self = rows.some((r) => r.player_id === cloud.myId);
        const match = rows.find((r) => r.player_id !== cloud.myId);
        if (match) {
          friendCodeCandidate = { playerId: match.player_id, petName: safeRemoteName(match.pet_name), breed: safeRemoteBreed(match.breed) };
        } else {
          friendCodeError = self ? "That's your own code!" : 'No player found with that code.';
        }
      } catch (err) {
        note('cloud', err);
        friendCodeError = 'Could not look up that code — try again.';
      }
      friendCodeBusy = false;
      render();
      return;
    }
    if (e.target.id === 'friend-code-confirm') {
      friendCodeBusy = true;
      render();
      try {
        const result = await cloud.addFriendByCode(/** @type {import('../types/domevent.js').FriendCodeCandidate} */ (friendCodeCandidate).playerId);
        // 'already': a friendship row for this pair already exists (any
        // greets > 0) — addFriendByCode deliberately skipped recordGreet
        // rather than re-sending it, so repeated add clicks on the same
        // code can't farm greets. 'failed': recordGreet was denied (-1) —
        // almost always because the CALLER's own profile row doesn't exist
        // yet, even though the UI gates this section on a valid pet name
        // (the push could still have failed, e.g. offline). 'self'/anything
        // else: no-op, shouldn't be reachable since the UI already excludes
        // your own code above.
        // A friend added by code is one this child chose: she shows in Player pets.
        if (result?.status === 'already' || result?.status === 'added') met().add(/** @type {import('../types/domevent.js').FriendCodeCandidate} */ (friendCodeCandidate).playerId);
        if (result?.status === 'already') {
          friendCodeSuccess = `You're already friends with ${/** @type {import('../types/domevent.js').FriendCodeCandidate} */ (friendCodeCandidate).petName}!`;
          friendCodeError = null;
        } else if (result?.status === 'added') {
          friendCodeSuccess = `Added ${/** @type {import('../types/domevent.js').FriendCodeCandidate} */ (friendCodeCandidate).petName} as a friend!`;
          friendCodeError = null;
        } else if (result?.status === 'failed') {
          friendCodeSuccess = null;
          friendCodeError = "Couldn't add friend — pick your friend name first";
        } else {
          friendCodeSuccess = null;
          friendCodeError = null;
        }
        friendCodeCandidate = null;
      } catch (err) {
        friendCodeSuccess = null;
        note('cloud', err);
        friendCodeError = 'Could not add that friend — try again.';
      }
      friendCodeBusy = false;
      render();
      return;
    }
    if (e.target.id === 'friend-code-cancel') {
      friendCodeCandidate = null;
      render();
      return;
    }
    // The My role card's taps are handled by its lazy chunk (src/ui/rolecard.js).
    if (openSheet === 'role' && rolecard?.click(e, { progression, state: progression.state, ui: roleUi, render: () => render(), changed: () => rooms?.retrackProfile?.() })) return;
    // The Cloud save sheet's own taps are handled by its lazy chunk (src/ui/catlogin.js).
    if (/^(sync|catlogin)-(?!delete)/.test(e.target.id) && await (await loadCatlogin())?.click(e, cl, catApi)) return;
    if (e.target.id === 'sync-delete-online') {
      if (!onlineDelete?.available || cl.busy || onlineDeleteBlocked()) return;
      confirmCard.ask({
        ...onlineDeleteAsk(sync?.getCode?.() ?? null),
        returnFocus: () => root.querySelector('#sync-delete-online')?.focus?.({ preventScroll: true }),
        onYes: async () => {
          if (cl.busy) return;
          cl.busy = true; deleting = true; deleteMsg = null; cl.status = null; cl.error = null; render();
          let res;
          try {
            res = await onlineDelete.run();
          } catch (err) {
            note('cloud', err);
            res = { outcome: 'offline' };
          }
          cl.busy = false; deleting = false;
          deleteMsg = onlineDeleteMessage(res);
          render();
        },
      });
      return;
    }
    if (e.target.id === 'set-crash-upload' && settings) { settings.set('crashUpload', e.target.checked === true); onSettingsChange?.(); render(); return; }
    if (e.target.closest?.('#set-crash-copy')) {
      // The report (sanitised, bounded) is read from this device's crash log, in its own small chunk.
      try {
        const m = await import('../crashlog.js');
        const text = m.reportText(globalThis.localStorage, BUILD_STAMP);
        let copied = false;
        try { await globalThis.navigator?.clipboard?.writeText(text); copied = true; } catch { copied = false; }
        if (copied) { crashReportText = null; toast?.(tutorialLine('settings.crash-copied')); } else crashReportText = text; // no clipboard (an iPad page): show it for a long-press copy
      } catch (err) {
        note('error', err);
      }
      render();
      return;
    }
    if (e.target.closest?.('#set-perf-show, #set-perf-copy, #set-perf-clear')) {
      // The performance log is read from this device's own storage, in its own small chunk.
      const id = /** @type {HTMLElement} */ (e.target.closest('#set-perf-show, #set-perf-copy, #set-perf-clear')).id;
      try {
        const m = await import('../perflog.js');
        const store = globalThis.localStorage;
        if (id === 'set-perf-clear') { m.clearRows(store); perfLogText = null; toast?.(tutorialLine('settings.perf-cleared')); }
        else {
          const rows = m.loadRows(store);
          if (id === 'set-perf-show') perfLogText = rows.length ? m.summaryLines(rows).join('\n') : tutorialLine('settings.perf-empty');
          else {
            let copied = false;
            try { await globalThis.navigator?.clipboard?.writeText(m.toCsv(rows)); copied = true; } catch { copied = false; }
            if (copied) { perfLogText = null; toast?.(tutorialLine('settings.perf-copied')); } else perfLogText = m.toCsv(rows); // no clipboard: show it for a long-press copy
          }
        }
      } catch (err) {
        note('error', err);
      }
      render();
      return;
    }
    if (e.target.id === 'set-muted') {
      settings.set('muted', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-haptics') {
      settings.set('haptics', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-invert-y') {
      settings.set('invertY', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-zoom-buttons' || e.target.id === 'set-walk-map') {
      settings.set(e.target.id === 'set-walk-map' ? 'walkMap' : 'zoomButtons', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-left-handed') {
      settings.set('leftHanded', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-reduced-motion') {
      settings.set('reducedMotion', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    // "Show tips": the hint lines on a walk (src/hints.js). Read live by the
    // walk, so there is nothing to push.
    if (e.target.id === 'set-show-tips') {
      settings.set('showTips', e.target.checked);
      render();
      return;
    }
    if (e.target.id === 'set-split') { settings.set('splitScreen', e.target.checked); onSettingsChange?.(); return; } // two-player split screen: takes effect from the next walk
    if (e.target.id === 'set-hide-chat') {
      settings.set('hideChat', e.target.checked);
      onSettingsChange?.(); render();
      return;
    }
    // TV mode: the chunk loads (or leaves) live, no reload. A failed load puts
    // the switch back off through refresh() (main.js).
    if (e.target.id === 'set-tv-mode') {
      settings.set('tvMode', e.target.checked);
      onTvChange?.(!!e.target.checked);
      render();
      return;
    }
    if (e.target.id === 'set-perf-readout') {
      settings.set('perfReadout', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
  });

  // The gift-code form (delegated: render() rebuilds it). While hashing the
  // box and button are disabled, so a second submit cannot return the first
  // result. A thrown error reads as the kind 'unsupported' line.
  root.addEventListener('submit', async (ev) => { const e = /** @type {import('../types/domevent.js').TargetEvent<SubmitEvent>} */ (ev);
    if (!e.target.classList || !e.target.classList.contains('redeem-form')) return;
    e.preventDefault();
    if (redeemBusy) return;
    // The tap that may open a birthday: sound may start now, not after the hash.
    try { onAudioWake?.(); } catch { /* the song just stays quiet */ }
    const field = root.querySelector('#redeem-input');
    if (field) redeemText = field.value;
    redeemBusy = true;
    redeemResult = null;
    render();
    let res;
    try {
      res = await (redeemer ??= (await loadSheetKit()).createRedeemer({ progression, family })).redeem(redeemText);
    } catch {
      res = { kind: 'unsupported' };
    }
    redeemBusy = false;
    redeemResult = res;
    if (res.kind === 'gift' || res.kind === 'used') redeemText = '';
    if (res.kind === 'gift') sync?.autoSync?.();
    render();
    // The birthday's own code starts the party; the brother's throws confetti.
    if (res.kind === 'gift' && Array.isArray(res.events) && res.events.includes(BIRTHDAY_EVENT) && partyOn()) {
      party.burst();
      playBirthdaySong();
    } else if (res.kind === 'gift' && res.confetti) {
      party.burst(phrase('party.time'));
    }
    if (res.kind !== 'gift') root.querySelector('#redeem-input')?.focus();
  });

  // Volume slider: a dedicated 'input' listener (fires continuously while
  // dragging) rather than the delegated click handler above — applying live
  // + patching just the % label keeps the drag smooth. A full render() here
  // would tear down and recreate the <input type="range"> element on every
  // tick, which fights native drag handling.
  root.addEventListener('input', (ev) => { const e = /** @type {import('../types/domevent.js').TargetEvent<InputEvent>} */ (ev);
    if (dressing?.handleInput(e)) return;
    if (catlogin?.typing(e.target, cl, catApi)) return;
    if (e.target.id === 'redeem-input') {
      redeemText = e.target.value;
      return;
    }
    if (e.target.id === 'wt-join-code') {
      joinCodeDraft = String(e.target.value ?? '').slice(0, 12);
      return;
    }
    // The pairing code box: uppercase, invite characters only, 6 at most. The
    // draft is kept so a re-render does not lose it; the box is only written
    // to when cleaning changed something, to leave the cursor alone otherwise.
    if (e.target.id === 'colony-pair-code') {
      pairCode = sanitizeInviteCode(e.target.value);
      if (e.target.value !== pairCode) e.target.value = pairCode;
      return;
    }
    if (!settings) return;
    // Looks only: the pink fill under a Settings slider follows the thumb.
    if (e.target.classList?.contains('settings-range')) e.target.style.setProperty('--fill', `${e.target.value}%`);
    if (e.target.id === 'set-volume') {
      const vol = Number(e.target.value) / 100;
      settings.set('volume', vol);
      onSettingsChange?.();
      const label = root.querySelector('#set-volume-value');
      if (label) label.textContent = `${e.target.value}%`;
      return;
    }
    // Music slider: same dedicated-'input'-listener pattern as the volume
    // slider above (live updates + label patch, no full render() mid-drag).
    if (e.target.id === 'set-music-volume') {
      const vol = Number(e.target.value) / 100;
      settings.set('musicVolume', vol);
      onSettingsChange?.();
      const label = root.querySelector('#set-music-volume-value');
      if (label) label.textContent = `${e.target.value}%`;
    }
  });

  // Quality select: a dedicated 'change' listener (not the delegated click
  // handler above) since choosing a <select> option doesn't reliably fire a
  // click on the <select> itself in every browser. The tier is resolved from
  // this setting at walk start (Task 5), so this never applies live — just
  // persist it and re-render to reflect the chosen value.
  root.addEventListener('change', (ev) => { const e = /** @type {import('../types/domevent.js').TargetEvent<Event>} */ (ev);
    if (e.target.id === 'dusk-toggle') { duskWanted = /** @type {boolean} */ (e.target.checked); return; }
    if (e.target.id === 'set-quality' && settings) {
      settings.set('quality', e.target.value);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-couch') { settings.set('couchMode', e.target.value === 'On'); onSettingsChange?.(); return; }
    if (e.target.id === 'set-holiday' && settings) { settings.set('holidayDecor', e.target.value); onSettingsChange?.(); render(); return; }
    if (e.target.id === 'set-map-mode') {
      progression.setMapMode(e.target.value);
      render();
      return;
    }
    if (e.target.id === 'set-family-words') {
      progression.setWordSet(e.target.checked ? 'on' : 'off');
      onWordsChange?.();
      render();
      return;
    }
    // Trade pickers: remember the choice so a re-render (a poll, a sync) keeps it.
    if (e.target.matches && e.target.matches('[data-trade-give]')) { tradeGive = e.target.value; return; }
    if (e.target.matches && e.target.matches('[data-trade-want]')) { tradeWant = e.target.value; return; }
    // Colony dressing: a finder gives one of their cats an accessory they own
    // ("" = nothing). colonySync.dress does the save and, when paired, the
    // push; its onChange re-renders the home base (main.js wires that to
    // refresh()), and a bad item is refused there, not here.
    const dressCat = e.target.dataset.colonyDress;
    if (dressCat) {
      Promise.resolve(colonySync?.dress(dressCat, e.target.value || null))
        .then((r) => { if (r && !r.ok) render(); }, () => render()); // a refusal puts the select back
    }
  });

  root.addEventListener('focusout', (e) => { dressing?.onFocusOut?.(e, render); });
  root.addEventListener('toggle', (e) => { const d = /** @type {HTMLDetailsElement} */ (e.target); if (d.id === 'hb-usage' && d.open) import('../jobs/logview.js').then((m) => m.showJobLog(d.querySelector('#hb-joblog'))).catch(() => {}); }, true); // the job log, grown-ups only
  // Enter starts the walk from home (Launch A), when nothing else would take
  // it: no sheet, no card over home, not the builder, and no control has
  // focus (a focused button's own Enter is its own, a field's is typing).
  function enterStarts(e) {
    if (e.key !== 'Enter' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (!shown || !greeted || !homeVisible() || openSheet || dressing?.ui?.builder) return;
    if (momentEl || newsEl || noticeEl || nearbyEl || visitOpen() || confirmCard.isOpen()) return;
    const a = document.activeElement;
    if (a && a !== document.body && a !== document.documentElement && a !== root) return;
    const start = root.querySelector('#btn-start');
    if (!start || start.disabled) return;
    e.preventDefault();
    start.click();
  }
  document.addEventListener?.('keydown', enterStarts);

  // room state (roster arrivals, host migration) can change while sitting on
  // this screen waiting for friends — re-render to keep the roster/host
  // status live, but only while home base is actually visible.
  if (rooms) {
    rooms.onChange(() => {
      noteRoomArrivals();
      if (!root.classList.contains('hidden')) render();
    });
  }

  // A room found nearby came or went (or "Not now"): only the rows are
  // redrawn, not the sheet, so a half-typed code or name is never wiped; and
  // the card over home follows.
  if (nearby?.available) {
    nearby.onChange(() => {
      if (homeVisible() && openSheet === 'together') {
        const slot = root.querySelector('#wt-nearby');
        if (slot) slot.innerHTML = nearbyRowsHtml();
      }
      syncNearbyCard();
    });
  }

  // The browser's Back and Escape (ui/backstack.js, wired in main.js).
  // depth(): how many layers are open over the bare home screen. A sheet the
  // Menu opened is two (its Back goes to the Menu); a sheet For grown-ups
  // opened is one more than For grown-ups (three from the Menu); the visit
  // celebration and the welcome line are not layers (they go by themselves).
  function sheetLayers(to) {
    if (to === 'menu') return 2;
    if (to === 'grownups') return 1 + sheetLayers(grownupsBackTo);
    if (to === 'journal') return 1 + sheetLayers(journalBackTo);
    return 1;
  }
  function depth() {
    if (!shown || !homeVisible()) return 0;
    let n = 0;
    if (dressing?.ui?.wardrobe) n += 1;
    if (dressing?.ui?.builder) n += 1;
    if (openSheet) n += sheetLayers(backTo);
    if (openSheet === 'places') n += walkDoor.depth() + (dressing?.ui?.mapCard ? 1 : 0); // a place's card (and the walkable map's card or list), over the map
    if (newsEl || noticeEl || momentEl || nearbyEl) n += 1;
    if (confirmCard.isOpen()) n += 1;
    return n;
  }
  // back(): close the top layer the way its own button does (a question is
  // answered "Not now"). true when there was one.
  function back() {
    if (!shown || !homeVisible()) return false;
    if (confirmCard.isOpen()) { confirmCard.cancel(); return true; }
    if (momentEl) { closeClanMoment(true); return true; }
    if (noticeEl) { closeNotice(); return true; }
    if (newsEl) { closeNews(true); return true; }
    if (nearbyEl && nearbyNotNow) { nearbyNotNow(); return true; }
    // A place's card closes first (its ✕); Change place stays under it.
    if (openSheet === 'places' && (walkDoor.back() || (dressing?.ui?.mapCard && dressing.back?.()))) return true;
    if (openSheet) { sheetBack(); return true; }
    return !!dressing?.back?.();
  }

  return {
    depth,
    back,
    // Start reads "Getting ready…" (disabled) while a place's code loads.
    // show() leaves it alone; whoever set it clears it.
    setGettingReady(on) {
      const next = !!on;
      if (next === gettingReady) return;
      gettingReady = next;
      if (shown && !root.classList.contains('hidden')) render();
    },
    // show({ sheet }): a border crossing that could not pick its place opens
    // Change place ('places'); one that picked it lands on the cat, like
    // every other walk.
    show(opts) {
      const sheet = resolveSheet(opts?.sheet);
      redeemResult = null; // a stale "Surprise!" or catnap line must not outlive a walk
      // duskWanted stands across walks this session: home's moon shows it.
      shown = true;
      // Coming home always lands on the cat, whatever sheet the walk was
      // started from (the Journal's dock, say), unless a sheet is asked for.
      openSheet = null;
      backTo = null;
      joinOpen = false; // Play together opens on its two choices again
      editingName = false;
      joinCodeDraft = '';
      mapView = null; // the world map opens afresh, round today's place
      mapHintOn = false; // and its first-time line is decided afresh
      if (sheet && availableSheets().includes(sheet)) openSheet = sheet;
      if (openSheet === 'colony') wantPlayerPets();
      render(); // also turns the hero stage back on
      root.classList.remove('hidden');
      // The map had no size while the screen was hidden: wire its pan now.
      if (!mapPan) attachWorldMap(progression.state); prefetchKitWhenIdle(() => shown); // the kit, once, when the browser is idle
      syncPairingPoll(); // render() ran while still hidden
      syncNearby();
      // Back from a walk: the walk that opened the Woods brings the clan
      // moment up now. (The boot's first show() waits for the greeting.)
      if (greeted && !showMovedNotice()) { showClanMoment(); showRoleStep(); }
      if (greeted) armSong(); // a new day since the last home: the song again
    },
    showNews,
    showNotice,
    showVisit,
    visitOpen,
    hide() {
      // A walk is starting: the celebration closes with 'walk' (its onClose
      // wears a pending prize), before anything else is torn down. (shown goes
      // false first, so no card's close brings the clan moment up now.)
      shown = false;
      celebration.close('walk');
      closeWelcome();
      party.clearBurst();
      closeNews(false); // a walk is starting: leave the news unread for next time
      closeNotice(false); // a walk is starting: a step card comes back next time
      closeClanMoment(false); // a walk is starting: it comes back next time
      confirmCard.close(); // a walk is starting: unanswered, nothing happens
      removeNearbyCard(); // a walk is starting: not dismissed, it may ask again at home
      shown = false;
      // A walk is starting: stop the hero's frames and drop any preview.
      if (stage) stage.setVisible(false);
      dropMapPan(); // no pan listening on a hidden map
      dressing?.clearPreview();
      dressing?.closeWardrobe?.(); // home again is the cat, not the wardrobe
      root.classList.add('hidden');
      syncPairingPoll(); // clears the poll: nothing pulls every 3 s during a walk
      syncNearby(); // and nothing is looked for or findable during a walk
    },
    // Re-renders only if currently visible — used by main.js's M-key mute
    // handler so a mute toggled from the keyboard while sitting on this
    // screen keeps the "Mute all sound" checkbox in sync (settings.muted is
    // the single source of truth; this just reflects it into the DOM).
    refresh() {
      if (!root.classList.contains('hidden')) render();
    },
    // The catch-up's line changed: draw it only if the Cloud save sheet is the
    // one open, so nothing else on the home screen is redrawn under a child's finger.
    refreshSync() {
      if (shown && openSheet === 'sync' && !root.classList.contains('hidden')) render();
    },
    // The pad's right stick turns the hero cat while the home screen shows it (true when it did).
    spinHero(rad) {
      return !root.classList.contains('hidden') && !!stage && !!heroStage() && stage.spinBy(rad);
    },
  };
}
