// The home screen's party part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { CATALOG } from '../progression.js';
import { phrase } from '../clanphrases.js';
import { note } from '../diagnostics.js';
import { createHomeParty, birthdayPartyOn, partyBannerText, partyCatName, presentDue } from './party.js';
import { BIRTHDAY_EVENT, localDay } from '../giftevents.js';
import { activeHolidays } from '../holidays.js';

export function createHomeFlair(/** @type {import('../types/ui-home.js').HomeCtx} */ ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { homeVisible, onAudioWake, onBirthdaySong, onCelebrate, progression, reducedNow, root, settings, toast } = P;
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
  function openPresentNow(/** @type {HTMLElement} */ box) {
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
      H.render();
      try { toast?.(phrase('present.opened', CATALOG.cats[/** @type {keyof typeof CATALOG.cats} */ (cat)].name)); } catch { /* a toast is never worth a crash */ }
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
    const present = presentDue(progression) && !S.dressing?.ui?.wardrobe ? { label: phrase('present.label'), onOpen: openPresentNow } : null;
    if (partyOn() && !S.dressing?.ui?.builder) party.mount(st, partyBannerText(partyCatName(progression.state, CATALOG)), present);
    else party.unmount(st);
  }

  // Holiday flair (src/ui/holidayflair.js, a lazy chunk): only while a window is open and the Settings choice is not Off.
  let flairP = /** @type {Promise<typeof import('./holidayflair.js')> | null} */ (null);
  function syncFlair() {
    const pick = settings?.get?.('holidayDecor') ?? 'auto';
    if (pick === 'off' || !activeHolidays().length) return;
    (flairP ??= import('./holidayflair.js')).then((m) => m.mountFlair(root, { pick, reduced: reducedNow() })).catch((err) => { flairP = null; note('ui', err); });
  }
  Object.assign(H, { party, partyOn, playBirthdaySong, armSong, syncParty, syncFlair });
}
