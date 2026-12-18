import { DEFAULT_ZOOM_STEP, MAX_ZOOM_STEP } from './camzoom.js';
import { note } from './diagnostics.js';
import { markStillMotion } from './reducedmotion.js';
import { isPlainObject } from './plainobject.js';
import { pageStartsQuiet } from './devquiet.js';
import { HOLIDAY_IDS } from './holidays.js';

const KEY = 'whisker-walk-settings';

const DEFAULTS = {
  volume: 0.8,
  musicVolume: 0.5,
  muted: false,
  invertY: false,
  leftHanded: false,
  reducedMotion: false,
  hideChat: false,
  perfReadout: false,
  quality: 'auto',
  // Camera zoom step (src/camzoom.js): 0 close .. 3 far, 1 is the camera the
  // game always had. Per device, like the rest of this file, never the save.
  cameraZoom: DEFAULT_ZOOM_STEP,
  // The Vibration switch (src/haptics.js). On by default: a purr in the
  // hand is the point. Only offered where something can buzz.
  haptics: true,
  // "Show tips" (src/hints.js): the hint lines on a walk. On by default; off
  // hides them all (never the home screen's line).
  showTips: true,
  // "Zoom buttons on screen" (controls review, 2026-11-19): the + and − pair
  // left the walk screen for the pause card's View chips; this brings it back
  // for a child who cannot pinch. Off by default.
  zoomButtons: false,
  // "Walk-around map" (2026-12-07): the 3D map you walk on when you pick a place; off = the flat map.
  // Per device, never in the save. On by default (owner, 2026-12-10). walkMapChosen: the switch or ?map= has been used here;
  // a stored `false` without it is only the old default, written along with some other setting, and does not count.
  walkMap: true,
  walkMapChosen: false,
  // "Fights: Dance / Buttons": the play-fight dance (src/ui/flowfightui.js) is the fight; true gives the button panel, the Easy assist. Per device.
  fightButtons: false,
  // The walk-around map's look (src/worldwalk/): 'diorama' (today's, the default) or 'board' (the board-game style, boardstyle.js).
  // Set by ?mapstyle=board / ?mapstyle=diorama (ui/walkmaphook.js); no Settings row yet (the owner decides how players pick). Per device.
  mapStyle: 'diorama',
  // How the walk-around map shows places she cannot enter yet (?maplocks=, a trial): 'all' (today's), 'next' (only the next place is named), 'hidden' (a shut place shows only when she is near). Per device.
  mapLocks: 'all',
  // TV mode (src/tv/, 2026-11-22): big text and button pictures for a Mac on
  // a TV with a pad. Off unless a grown-up turns it on or says yes to the
  // offer; "Not now" to the offer is kept in tvOfferDeclined. Per device,
  // like the rest of this file: neither is in the save or the cloud save.
  tvMode: false,
  tvOfferDeclined: false,
  // "Holiday decorations" (src/ui/holidayflair.js): auto shows the holiday that is on; or Christmas, Hanukkah, off. Per device.
  holidayDecor: 'auto',
  // "Two-player couch mode" (src/coop/): two pads, two cats, one screen. Off unless a grown-up turns it on; ?coop=1 / ?coop=0 override for one page load. Per device.
  couchMode: false,
  // "Split screen when the cats wander apart": with couch mode on, the screen splits when the cats part (src/coop/splitview.js). On by default (owner, 2026-12-05); ?split=0 / ?split=1 override for one page load. Per device.
  splitScreen: true,
  // Legacy Edition's move (2026-11-28): null until this device has shown the one-time "has moved on" card, then her walk count at that moment (the
  // pick-your-crew card comes after her next walk). Per device; never in the save.
  legacyMoveWalks: null,
  // "Send play and speed reports": the ONE switch for everything sent to the game maker (crash reports, speed, walk summaries,
  // the R&D counts; docs/telemetry.md). On by default in every build (owner, 2026-12-06: three players in development);
  // a family turns it off in Settings, and then nothing is sent. Per device; never in the save.
  crashUpload: true,
};

export const HOLIDAY_DECOR = ['auto', ...HOLIDAY_IDS.filter((id) => id !== 'winter'), 'off']; // follows the listed ids
const MAP_STYLES = ['diorama', 'board'];
const MAP_LOCKS = ['all', 'next', 'hidden'];

// Resolved into a render tier by src/render/quality.js (resolveQuality) —
// 'auto' starts every device on the high rung and adapts to its frame times
// (game/adaptquality.js; prefers-reduced-motion stays low), 'high'/'low'/'bare'
// force a tier and turn adaptation off. Applied at walk start, so a change
// here takes effect on the next walk, not live.
const QUALITY = ['auto', 'high', 'low', 'bare'];

// A whole step inside the zoom range, or the fallback. Junk (a string, a
// fraction, an out-of-range number from some future build) gives the
// fallback rather than the nearest end, so a corrupt value means today's view.
function zoomStep(v, fallback) {
  return Number.isInteger(v) && v >= 0 && v <= MAX_ZOOM_STEP ? v : fallback;
}


function clampVolume(v, fallback) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
}

function clampEnum(v, allowed, fallback) {
  return allowed.includes(v) ? v : fallback;
}

// Same "sanitize on the way in" shape as album.js/progression.js: a
// corrupt/foreign payload (or one from an older/newer save format) never
// reaches live state — every field is individually type-checked against
// DEFAULTS, so a partial or malformed object still yields a fully-populated,
// safe settings object rather than throwing or storing garbage.
function sanitize(raw) {
  if (!isPlainObject(raw)) return { ...DEFAULTS };
  return {
    volume: clampVolume(raw.volume, DEFAULTS.volume),
    musicVolume: clampVolume(raw.musicVolume, DEFAULTS.musicVolume),
    muted: typeof raw.muted === 'boolean' ? raw.muted : DEFAULTS.muted,
    invertY: typeof raw.invertY === 'boolean' ? raw.invertY : DEFAULTS.invertY,
    leftHanded: typeof raw.leftHanded === 'boolean' ? raw.leftHanded : DEFAULTS.leftHanded,
    reducedMotion: typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : DEFAULTS.reducedMotion,
    hideChat: typeof raw.hideChat === 'boolean' ? raw.hideChat : DEFAULTS.hideChat,
    perfReadout: typeof raw.perfReadout === 'boolean' ? raw.perfReadout : DEFAULTS.perfReadout,
    quality: clampEnum(raw.quality, QUALITY, DEFAULTS.quality),
    cameraZoom: zoomStep(raw.cameraZoom, DEFAULTS.cameraZoom),
    haptics: typeof raw.haptics === 'boolean' ? raw.haptics : DEFAULTS.haptics,
    showTips: typeof raw.showTips === 'boolean' ? raw.showTips : DEFAULTS.showTips,
    zoomButtons: typeof raw.zoomButtons === 'boolean' ? raw.zoomButtons : DEFAULTS.zoomButtons,
    walkMap: raw.walkMapChosen === true || raw.walkMap === true ? raw.walkMap === true : DEFAULTS.walkMap,
    walkMapChosen: raw.walkMapChosen === true,
    fightButtons: raw.fightButtons === true,
    mapStyle: clampEnum(raw.mapStyle, MAP_STYLES, DEFAULTS.mapStyle),
    mapLocks: clampEnum(raw.mapLocks, MAP_LOCKS, DEFAULTS.mapLocks),
    tvMode: typeof raw.tvMode === 'boolean' ? raw.tvMode : DEFAULTS.tvMode,
    tvOfferDeclined: typeof raw.tvOfferDeclined === 'boolean' ? raw.tvOfferDeclined : DEFAULTS.tvOfferDeclined,
    holidayDecor: clampEnum(raw.holidayDecor, HOLIDAY_DECOR, DEFAULTS.holidayDecor),
    couchMode: raw.couchMode === true,
    splitScreen: typeof raw.splitScreen === 'boolean' ? raw.splitScreen : DEFAULTS.splitScreen,
    legacyMoveWalks: Number.isInteger(raw.legacyMoveWalks) && raw.legacyMoveWalks >= 0 && raw.legacyMoveWalks < 1e9 ? raw.legacyMoveWalks : DEFAULTS.legacyMoveWalks,
    crashUpload: typeof raw.crashUpload === 'boolean' ? raw.crashUpload : DEFAULTS.crashUpload,
  };
}

function load(storage) {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    return sanitize(JSON.parse(raw));
  } catch (err) {
    console.warn('Whisker Walk: could not read settings, using defaults', err);
    note('save', err);
    return { ...DEFAULTS };
  }
}

// storage: any localStorage-shaped object ({ getItem, setItem }) — mirrors
// createProgression(storage)/createAlbum(storage) so main.js wires this up
// the same way (window.localStorage in the browser, a fake in tests).
// `quiet`: a development window starts muted until the player's own first choice (devquiet.js); never saved.
export function createSettings(storage, { quiet = pageStartsQuiet() } = {}) {
  let state = load(storage);
  if (state.reducedMotion) markStillMotion(true);

  function save() {
    try {
      storage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Whisker Walk: could not save settings', err);
      note('save', err);
    }
  }

  /** @type {((key: string) => void)[]} */ const watchers = []; // told after every set (src/boot/devicelogs.js: the reports switch)

  return {
    watch(/** @type {(key: string) => void} */ fn) { watchers.push(fn); },
    get(key) {
      return key === 'muted' && quiet ? true : state[key];
    },
    // Unknown keys are silently ignored rather than polluting the persisted
    // object — settings.js is the only writer, so any real key always comes
    // from DEFAULTS.
    set(key, val) {
      if (!(key in DEFAULTS)) return;
      if (key === 'muted') quiet = false; // her own choice takes over from a dev window's quiet start
      if (key === 'volume') state = { ...state, volume: clampVolume(val, state.volume) };
      else if (key === 'musicVolume') state = { ...state, musicVolume: clampVolume(val, state.musicVolume) };
      else if (key === 'quality') state = { ...state, quality: clampEnum(val, QUALITY, state.quality) };
      else if (key === 'mapLocks') state = { ...state, mapLocks: clampEnum(val, MAP_LOCKS, state.mapLocks) };
      else if (key === 'mapStyle') state = { ...state, mapStyle: clampEnum(val, MAP_STYLES, state.mapStyle) };
      else if (key === 'holidayDecor') state = { ...state, holidayDecor: clampEnum(val, HOLIDAY_DECOR, state.holidayDecor) };
      else if (key === 'legacyMoveWalks') state = { ...state, legacyMoveWalks: Number.isInteger(val) && val >= 0 && val < 1e9 ? val : state.legacyMoveWalks };
      else if (key === 'cameraZoom') state = { ...state, cameraZoom: zoomStep(val, state.cameraZoom) };
      else if (key === 'walkMap') state = { ...state, walkMap: !!val, walkMapChosen: true };
      else state = { ...state, [key]: !!val };
      if (key === 'reducedMotion') markStillMotion(state.reducedMotion);
      save();
      for (const fn of watchers) { try { fn(key); } catch (err) { note('save', err); } }
    },
    all() {
      return quiet ? { ...state, muted: true } : { ...state };
    },
  };
}
