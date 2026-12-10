// The home screen's mutable state (split out of createHomeBase in src/ui/homebase.js): one object, so the handlers and the parts of the screen
// (src/ui/home*.js) can live in their own modules and share it. Pure move: every field is what its `let` (or the old `S`) was.
import { createDressingRoom } from './dressingroomview.js';
import { sheets } from './sheetseam.js';
import { createCatStage } from './catstage.js';
import { menuThumbnails } from '../thumbnails.js';

export function createHomeState() {
  return {
    petNameError: /** @type {string | null} */ (null),
    joinError: /** @type {string | null} */ (null),
    joinOpen: false,
    editingName: false,
    joinCodeDraft: '',
    openSheet: /** @type {string | null} */ (null),
    duskWanted: false,
    replayNote: false,
    pairCode: '',
    tradeBusy: false,
    tradeError: /** @type {string | null} */ (null),
    colonyOpenCat: /** @type {string | null} */ (null),
    tradeGive: /** @type {string | null} */ (null),
    tradeWant: /** @type {string | null} */ (null),
    tradeConfirmId: /** @type {number | null} */ (null),
    tradeConfirmShownAt: 0,
    friendCodeBusy: false,
    friendCodeError: /** @type {string | null} */ (null),
    friendCodeCandidate: /** @type {{ playerId: string, petName: string, breed: string } | null} */ (null),
    friendCodeSuccess: /** @type {string | null} */ (null),
    backupMsg: /** @type {string | null} */ (null),
    deleteMsg: /** @type {string | null} */ (null),
    deleting: false,
    dressing: /** @type {ReturnType<typeof createDressingRoom> | null} */ (null),
    rolecard: /** @type {typeof import('./rolecard.js') | null} */ (null),
    catlogin: /** @type {typeof import('./catlogin.js') | null} */ (null),
    redeemer: /** @type {ReturnType<NonNullable<typeof sheets.kit>['createRedeemer']> | null} */ (null),
    redeemText: '',
    redeemResult: /** @type {{ kind: string } | null} */ (null),
    redeemBusy: false,
    // She was sent to the name box with no friend name: Play together says
    // why above it until she has one. 'walk' (Host, Join, a nearby Join) or
    // 'colony' (the Colony sheet's button); false when she just opened it.
    nameNeeded: /** @type {any} */ (false),
    // Play together's two view flags (menu review #8), both back to false when
    // the sheet closes: Join a room was tapped, so the room-code box shows under
    // the two choices; the ✏️ on her saved friend name was tapped, so the name
    // box shows again with it filled in.
    // The room code she has typed, kept as pairCode is: a re-render (the name
    // box she is sent to, a saved name, closing and opening the box again) must
    // not lose it. Cleared when the sheet closes.
    // v21 Stream 5: the home screen is the dressing room (openSheet null) or
    // one sheet from HOME_SHEETS.
    // Day or dusk, chosen in Change place: remembered across renders and walks
    // for this session (home shows a moon while it stands), never saved. It
    // only counts while the Glow Collar is on.
    // A place's code is loading (F6): Start waits and says so. The walk lifecycle sets and clears it.
    gettingReady: false,
    // "Play the first walk again" was pressed on this visit: its one line shows.
    shown: false, // between show() and hide()

    // Colony pairing (Task 9). The draft code lives here, not in the DOM, because
    // render() rebuilds the panel (a roster change or a poll that found news
    // would otherwise wipe a half-typed code).
    pairBusy: false,
    pairError: /** @type {string | null} */ (null),
    // Fix wave #7: the roster is fetched once per open of My clan (two cloud
    // reads), not on every render while it is open. playerPetsDue is set on the
    // way into the sheet and spent by the next render that can fetch;
    // playerPetsShown keeps what the last fetch drew ({ roster, hidden } HTML,
    // or 'failed'), so a re-render redraws it with no "loading…" flicker.
    playerPetsDue: false,
    newsEl: /** @type {HTMLDivElement | null} */ (null),

    // showNotice(text): a one-line card (the Rosa farewell) over the home base,
    // with its own element and handlers. It is not the news, so dismissing it
    // never marks anything read; showNews yields to it and the news stays unread.
    noticeEl: /** @type {HTMLDivElement | null} */ (null),

    // ---- The nearby card ------------------------------------------------------
    // "<Name> is starting a walk nearby. Join?" over the cat's screen, when the
    // app has found a room on the local network (game/nearby.js). It is the
    // lowest card there is: it goes up only when no other card, sheet, room or
    // walk is, and when any other card goes up it steps aside without being
    // dismissed, to come back after. Each card's show and close, and every
    // render, ends in syncNearbyCard, which is the one place that decides.
    nearbyEl: /** @type {HTMLDivElement | null} */ (null),
    nearbyNotNow: /** @type {(() => void) | null} */ (null), // the card's "Not now", for back()

    // ---- The clan moment (Launch A) -------------------------------------------
    // "The clans have noticed you!": the five clan cards, once, when the Woods
    // opens for a Clan Edition kid with no pick (clanpicker.clanMomentDue). Like
    // the news card it lives outside #homebase, so render() can't wipe it. It
    // never stacks: it waits for the visit celebration, the Rosa notice and the
    // news card (each one's close tries it again), and they wait for it. This
    // device remembers it was dismissed (localStorage); the pick itself is the
    // save's clanPick, as before.
    momentEl: /** @type {HTMLDivElement | null} */ (null),
    greeted: false, // the boot greeting has run: show() may now bring the moment up

    // The dressing room's hero cat: ONE stage (one WebGL canvas) and ONE
    // controller per home base, made on the first render that needs them. The
    // canvas is re-mounted into the fresh #dr-stage after every render
    // (afterRender), so a colony poll or a roster change mid-drag keeps the cat.
    stage: /** @type {ReturnType<typeof createCatStage> | null} */ (null),
    nudgePlace: /** @type {string | null} */ (null), // a place she could not open: wobbles once, on the next render
    thumbs: /** @type {ReturnType<typeof menuThumbnails> | null} */ (null), // menuThumbnails(), made once with the dressing room
    // The world map's pan and pinch (ui/mappan.js), wired to the map each render
    // of Change place draws (Clan Edition), and the view it shows: kept across
    // renders (a card opening, a colony poll), forgotten when Change place is
    // opened afresh. Every render detaches the last one first, so no listener is left on a map that is gone.
    mapPan: /** @type {ReturnType<typeof import('./mappan.js').attachMapPan>} */ (null),
    mapView: /** @type {NonNullable<ReturnType<typeof import('./mappan.js').attachMapPan>>['view']} */ (null),

    // null (or anything not on offer) = back to the dressing room. Where a sheet's
    // Back goes is a small chain: a sheet opened from the Menu goes back to the
    // Menu; a sheet For grown-ups opened goes back to For grown-ups, which goes
    // back where it came from (grownupsBackTo); the Menu and Change place go home.
    backTo: /** @type {string | null} */ (null),

    // The world map's first-time line (hints.js 'map', once). Decided when the
    // sheet comes up, whichever door she came through (the home card, the Menu,
    // show({ sheet })), kept for that sheet's life, forgotten when it closes.
    // Picture-card Legacy has no map, so no line and no count; tips off, none.
    // 🗺️ is the same picture game/tips.js has for 'map' (not imported: that
    // module pulls in three.js).
    mapHintOn: false,
  };
}
