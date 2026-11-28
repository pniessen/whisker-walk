// Bot module: real touch play. Node turns each message into CDP Input.dispatchTouchEvent through the
// Runtime binding window.__soakTouch (added by scripts/soak.mjs only for touch profiles). The stick is the
// game's floating joystick (touch down in the left 40% of the screen, drag up to 60 px); the buttons are
// tapped at their centres. Pad Start (menus, pause) still goes through the stand-in pad.
(window.__soakMods = window.__soakMods || []).push(function (ctx) {
  const { cfg, state, ext, BTN, $ } = ctx;
  if (!cfg.touchCdp || typeof window.__soakTouch !== 'function') return;
  const R = 55;
  const stick = { down: false, ox: 0, oy: 0 };
  state.touchSent = 0;
  const send = (type, id, x, y) => { state.touchSent += 1; try { window.__soakTouch(JSON.stringify({ type, id, x: Math.round(x), y: Math.round(y) })); } catch (e) { /* binding gone */ } };
  ext.setMove = function (x, y) {
    if (Math.abs(x) < 0.08 && Math.abs(y) < 0.08) {
      if (stick.down) { send('end', 1, stick.ox, stick.oy); stick.down = false; }
      return;
    }
    if (!stick.down) {
      stick.ox = window.innerWidth * 0.2; stick.oy = window.innerHeight * 0.68;
      send('start', 1, stick.ox, stick.oy); stick.down = true;
    }
    send('move', 1, stick.ox + x * R, stick.oy + y * R);
  };
  const ACTION = new Map([[BTN.A, 'pounce'], [BTN.B, 'meow'], [BTN.Y, 'camera']]);
  function tapAt(x, y) { send('start', 2, x, y); setTimeout(() => send('end', 2, x, y), 70); }
  ext.press = function (button) {
    const action = ACTION.get(button);
    if (action) {
      const el = $(`.tui-btn[data-action="${action}"]`);
      if (!el || !el.offsetWidth) return false;
      const r = el.getBoundingClientRect(); tapAt(r.left + r.width / 2, r.top + r.height / 2); return true;
    }
    if (button === BTN.X) { // interact: tap the prompt pill when one shows
      const el = $('#hud-prompt');
      if (!el || !el.offsetWidth) return false;
      const r = el.getBoundingClientRect(); tapAt(r.left + r.width / 2, r.top + r.height / 2); return true;
    }
    return false;
  };
  state.touchMode = true;
});
