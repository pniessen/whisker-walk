// The Board's pieces as a cat toy (design: docs/board/2026-12-06-full-screen-touch-ideas.md, section 4.1). Any piece set
// down on the glass is a toy: it needs no identity, so flicker in the glyph id cannot hurt it. Pure: boot.js feeds it
// each Board.input frame and reads the toy back; nothing here touches the page.
//
// The rules (Board's own advice and the Holdfast notes): a placement counts only after the piece has stayed put for
// CONFIRM_MS (a hand passing over, a piece slid across to somewhere else); a piece that seems to vanish keeps its toy for
// DROP_MS (the glyph id flickers while a piece is set down), so a flicker does not drop the toy and start the cat over.
// A contact the system cancelled (the system menu opening) drops the toy at once. Fingers (glyph 0) and blobs are not
// pieces. Pieces are keyed by glyphId, never contactId; their orientation is not read.

export const CONFIRM_MS = 200;
export const DROP_MS = 500;
const GLYPH = 1; // BoardContactType.Glyph (not imported: this file stays free of the SDK, so it is tested as plain code)
const CANCELED = 4; // BoardContactPhase.Canceled
const ENDED = 3;

/**
 * @typedef {{ contactId: number, x: number, y: number, type: number, phase: number, glyphId: number, isTouched: boolean }} PieceContact
 * @typedef {{ x: number, y: number, touched: boolean }} Toy  where the toy is (display px) and whether a hand is on the piece
 */
export function createPieceTracker({ confirmMs = CONFIRM_MS, dropMs = DROP_MS } = {}) {
  /** @type {Map<number, { since: number, seen: number, x: number, y: number, touched: boolean, confirmed: boolean }>} */
  const pieces = new Map(); // by glyphId
  return {
    /**
     * @param {ReadonlyArray<PieceContact>} contacts  one Board.input frame
     * @param {number} now  ms
     * @returns {Toy | null}  the toy to play with: the piece that has been confirmed longest, or null
     */
    feed(contacts, now) {
      const here = new Set();
      for (const c of contacts) {
        if (c.type !== GLYPH || !(c.glyphId > 0)) continue;
        if (c.phase === CANCELED) { pieces.delete(c.glyphId); continue; }
        if (c.phase === ENDED) continue; // lifted: it is simply not seen from now on, and DROP_MS runs
        here.add(c.glyphId);
        const p = pieces.get(c.glyphId);
        if (p) {
          p.seen = now; p.x = c.x; p.y = c.y; p.touched = !!c.isTouched;
        } else {
          pieces.set(c.glyphId, { since: now, seen: now, x: c.x, y: c.y, touched: !!c.isTouched, confirmed: false });
        }
      }
      let best = /** @type {{ since: number, x: number, y: number, touched: boolean } | null} */ (null);
      for (const [id, p] of pieces) {
        if (now - p.seen > dropMs) { pieces.delete(id); continue; }
        if (!p.confirmed && here.has(id) && now - p.since >= confirmMs) p.confirmed = true;
        if (p.confirmed && (!best || p.since < best.since)) best = p;
      }
      return best ? { x: best.x, y: best.y, touched: best.touched } : null;
    },
    /** The system menu took the glass, or the walk ended: no pieces are known any more. */
    clear() { pieces.clear(); },
  };
}
