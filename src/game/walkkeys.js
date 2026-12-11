// The keyboard during a walk: E interact, V meow, M mute, T (the yarn-ball
// note), Space pounce or climb, C camera, +/- zoom, and the chat keys. It lived
// in main.js and read its `session` variable; it reads the session store now.
//
// createWalkKeys({...}) registers one keydown listener on the document. The
// session is read when a key is pressed, once: a key does one thing, and the
// branches after an action that could end the walk (E) match other keys.

import { keySniff } from './autosniff.js';
import { keyZoomDir } from '../camzoom.js';
import { phraseIdForDigit } from '../chatkeys.js';
import { hintMax } from '../hints.js';
import { line as tutorialLine } from '../tutorialwords.js';
import { PAUSE_SOUND_ID } from './walk.js';

// M, and the HUD's speaker button: settings.muted is the single source of truth (see applySettings); this just flips it, as the homebase
// checkbox does. Audio only reads it back through applySettings()'s audio.setMuted() call.
export function toggleMuted(/** @type {Pick<import('../types/walkkeys.js').WalkKeysDeps, 'settings' | 'applySettings' | 'homebase' | 'hud' | 'overlay'>} */ { settings, applySettings, homebase, hud, overlay }) {
  const next = !settings.get('muted');
  settings.set('muted', next);
  applySettings();
  homebase.refresh();
  const sw = /** @type {HTMLInputElement | null} */ (overlay.querySelector(`#${PAUSE_SOUND_ID}`));
  if (sw) sw.checked = !next; // the pause card's Sound switch, if it is up
  hud.toast(next ? 'Sound off 🔇' : 'Sound on 🔊');
  return next;
}

/** @param {import('../types/walkkeys.js').WalkKeysDeps} deps */
export function createWalkKeys({
  sessionStore, player, hud, settings, progression, homebase, overlay,
  applySettings, handleInteract, doMeow, doPounceOrClimb, doCameraToggle, doHopIfAny, zoomBy,
  doc = document, // the page; a test hands its own
}) {
  hud.onSoundTap(() => toggleMuted({ settings, applySettings, homebase, hud, overlay })); // the HUD's speaker button: the M key's own flip
  doc.addEventListener('keydown', (e) => {
    const session = sessionStore.get();
    // Clan Life Part 2: while the fight sheet is up, every key is the fight's
    // (1 / 2 / 3 answer): no E interact, no chat phrases, no Space pounce.
    // Only while the walk is being played: from the pause card the keys are
    // the browser's (Enter / Space on a focused button, F5), and a Cmd / Ctrl /
    // Alt combo (Cmd-R, say) is left to the browser untouched. A held key's
    // repeats answer nothing, so a held "1" never answers the next round.
    if (session?.clanFight?.uiShowing === 'fight') {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (player.engaged) {
        e.preventDefault();
        if (!e.repeat) session.clanFight.key(e.key);
      }
      return;
    }
    // Typing in a home-base box (code, pet name, friend code) must never fire
    // hotkeys like M, which would also rebuild the panel and steal focus.
    const typing = /^(INPUT|TEXTAREA)$/.test(doc.activeElement?.tagName || '');
    // While only the challenge pill is up, E is Fight! and Q is Back off;
    // every other key behaves as normal.
    if (session?.clanFight?.uiShowing === 'challenge' && (e.code === 'KeyE' || e.code === 'KeyQ')
        && player.engaged && !e.repeat && !typing) {
      session.clanFight.key(e.code === 'KeyE' ? 'e' : 'q');
      return;
    }
    if (e.code === 'KeyE' && session && player.engaged && !e.repeat) {
      if (session.prompt) handleInteract(session);
      else {
        keySniff(session, (/** @type {string} */ m) => hud.toast(m), doHopIfAny);
      }
    }
    if (e.code === 'KeyV' && session && player.engaged && !e.repeat) {
      doMeow();
    }
    if (e.code === 'KeyM' && !typing) {
      toggleMuted({ settings, applySettings, homebase, hud, overlay });
    }
    // T threw the yarn ball until the controls review (2026-11-19); yarn balls
    // lie around to find now. For her first few walks after, T says so,
    // kindly, once a walk (counted on the save like a hint, 'tkey').
    if (e.code === 'KeyT' && session && player.engaged && !e.repeat && !typing && !session.tKeyTold) {
      session.tKeyTold = true;
      if ((progression.state.tutorial.hints.tkey ?? 0) < hintMax('tkey')) {
        progression.countHint('tkey');
        hud.toast(tutorialLine('hint.tkey'));
      }
    }
    if (e.code === 'Space' && session && player.engaged && !e.repeat &&
        !session.cameraMode && session.freezeTime <= 0) {
      doPounceOrClimb();
    }
    if (e.code === 'KeyC' && session && player.engaged && !e.repeat) {
      doCameraToggle();
    }
    // + / = zoom in, - zooms out, by character first (non-US layouts) then
    // by key position. A held key does not auto-repeat through the steps.
    const zoomDir = keyZoomDir(e.key, e.code);
    if (zoomDir && !typing && session && player.engaged) {
      e.preventDefault(); // ctrl/cmd +/- would otherwise also zoom the page
      if (!e.repeat) zoomBy(zoomDir);
    }
    // chat keys — only during an active engaged walk, never while typing
    // (guards home-base pet-name/friend-code/room-code inputs).
    if (session && player.engaged && !typing) {
      const digitPhrase = phraseIdForDigit(e.code);
      // A walk together only: alone there is no chat (controls review).
      if (digitPhrase && session.net) { session.sendPhrase(digitPhrase); return; }
      if (e.code === 'Enter' && session.net) { session.chatWheel?.openFromKeyboard?.(); return; }
      if (e.code === 'Escape') { session.chatWheel?.closeFromKeyboard?.(); return; }
    }
  });
}
