// Which way the Board's fingers reach the game: the browser's own touch events ('native') or touches replayed from
// Board.input ('replay', src/board/boot.js touchBridge). Never both: a finger seen twice reads as a pinch (the zoom
// swings and the joystick drops). Pure; the page wiring stays in boot.js.

/** @typedef {'deciding' | 'native' | 'replay'} TouchPath */

/** After the wait: native if the browser sent its own event since just before the finger landed. @returns {TouchPath} */
export function decidePath(/** @type {TouchPath} */ mode, /** @type {number} */ landedAt, /** @type {number} */ lastNative) {
  if (mode !== 'deciding') return mode;
  return lastNative >= landedAt - 50 ? 'native' : 'replay';
}

/** A trusted browser touch arrived: native from now on. `endReplay` is true when replayed touches must be cancelled. */
export function onNativeTouch(/** @type {TouchPath} */ mode) {
  return { mode: /** @type {TouchPath} */ (mode === 'replay' ? 'native' : mode), endReplay: mode === 'replay' };
}
