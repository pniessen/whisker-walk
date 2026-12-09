// The fight sheet's top edge in NDC (-1 the screen's bottom), from its height and the viewport's, both in CSS px; null with no
// sheet. A leaf of its own (start-up diet 5) so the render loop (boot/walkframe.js) does not keep the fight camera in start-up.
// fightcam.js re-exports it.
/** @param {number} sheetPx @param {number} viewportPx */
export function sheetTopFrom(sheetPx, viewportPx) {
  if (!(sheetPx > 0) || !(viewportPx > 0)) return null;
  return -1 + (2 * sheetPx) / viewportPx;
}
