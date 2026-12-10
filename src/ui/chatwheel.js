import { PHRASES } from '../chat.js';

// The in-walk chat control: a 💬 button that toggles a tray of curated
// phrase/emote buttons plus a per-player mute list. Co-walk-only — walk.js
// calls setVisible(true) when in a room and setVisible(false) otherwise.
// The tray opens above the walk's buttons (style.css) and closes the moment
// any other button is pressed (the paw, meow, photo, pause, the prompt), so
// it never sits over a control (controls review, 2026-11-19).
// A mute row's accessible label. Its visible text is only an emoji and a
// name. The label stays "Mute <name>" and aria-pressed carries whether that
// is on, the usual toggle-button pattern (a flipping label as well would be
// read as "Unmute Robin, pressed").
export function muteRowLabel(/** @type {string} */ name) {
  return `Mute ${name}`;
}

export function createChatWheel(/** @type {HTMLElement} */ root, /** @type {{ onPick: (id: string) => void, getPlayers?: () => { id: string, name: string }[] | null | undefined, isMuted?: (id: string) => boolean, toggleMute: (id: string) => void }} */ { onPick, getPlayers, isMuted, toggleMute }) {
  const wrap = document.createElement('div');
  wrap.className = 'chat-wheel hidden';
  wrap.innerHTML = `
    <button class="chat-toggle" type="button" aria-label="Chat" aria-expanded="false">💬</button>
    <div class="chat-tray hidden" role="menu">
      <div class="chat-phrases"></div>
      <div class="chat-mutes"></div>
    </div>`;
  root.appendChild(wrap);

  const toggle = /** @type {HTMLElement} */ (wrap.querySelector('.chat-toggle'));
  const tray = /** @type {HTMLElement} */ (wrap.querySelector('.chat-tray'));
  const phrases = /** @type {HTMLElement} */ (wrap.querySelector('.chat-phrases'));
  const mutes = /** @type {HTMLElement} */ (wrap.querySelector('.chat-mutes'));

  for (const p of PHRASES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chat-phrase' + (p.kind === 'emote' ? ' chat-emote' : '');
    b.textContent = p.text;
    b.addEventListener('click', () => { onPick(p.id); closeTray(); });
    phrases.appendChild(b);
  }

  function renderMutes() {
    mutes.innerHTML = '';
    const players = (getPlayers && getPlayers()) || [];
    for (const pl of players) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'chat-mute-row';
      const muted = isMuted && isMuted(pl.id);
      row.textContent = `${muted ? '🔇' : '🔈'} ${pl.name}`;
      row.setAttribute('aria-label', muteRowLabel(pl.name));
      row.setAttribute('aria-pressed', muted ? 'true' : 'false');
      row.addEventListener('click', () => { toggleMute(pl.id); renderMutes(); });
      mutes.appendChild(row);
    }
  }

  function openTray() { renderMutes(); tray.classList.remove('hidden'); toggle.setAttribute('aria-expanded', 'true'); }
  function closeTray() { tray.classList.add('hidden'); toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', () => {
    if (tray.classList.contains('hidden')) openTray(); else closeTray();
  });
  // Any other button closes it (pointerdown: before that button's own click).
  const onOtherButton = (/** @type {Event} */ e) => {
    if (tray.classList.contains('hidden')) return;
    const btn = /** @type {HTMLElement | null} */ (e.target)?.closest?.('button');
    if (btn && !wrap.contains(btn)) closeTray();
  };
  document.addEventListener('pointerdown', onOtherButton, true);

  return {
    setVisible(/** @type {boolean} */ v) { wrap.classList.toggle('hidden', !v); if (!v) closeTray(); },
    refresh() { if (!tray.classList.contains('hidden')) renderMutes(); },
    destroy() { document.removeEventListener('pointerdown', onOtherButton, true); wrap.remove(); },
    // Keyboard-driven open/close (Task 3): Enter opens the tray and releases
    // pointer lock so the cursor comes back to click a phrase; Escape closes
    // it. Kept separate from the toggle-button click handler above so mouse
    // interaction is untouched.
    openFromKeyboard() {
      openTray();
      if (document.exitPointerLock) document.exitPointerLock();
    },
    closeFromKeyboard() { closeTray(); },
  };
}
