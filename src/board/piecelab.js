// The piece lab (docs/board/2026-12-05-board-native-plan.md, P2 step a): a read-only screen that shows and logs each
// Piece's glyph id, position and angle exactly as the Board's sensor reports them. Loaded only by src/board/boot.js,
// on the console, behind ?piecelab=1. It keeps nothing: no storage, no Board.save, no gameplay.
//
// Rows are keyed by contactId, not glyphId (the opposite of src/board/pieces.js) on purpose: the lab is there to show
// the glyph id flickering, contact ids churning and one glyph appearing twice, so nothing is smoothed or debounced.
// Position is in display pixels and angle in degrees, as sent (only rounded to one decimal).

const GLYPH = 1; // BoardContactType.Glyph (not imported: this file stays free of the SDK, so it is tested as plain code)
const BLOB = 2;
const ENDED = 3;
const CANCELED = 4;
const PHASES = ['none', 'began', 'moved', 'ended', 'canceled', 'still'];

// A still piece jitters a little: a new log line needs a change this big, and moves are logged at most this often.
export const MOVE_PX = 5;
export const TURN_DEG = 3;
export const EVERY_MS = 250;

/**
 * @typedef {{ contactId: number, x: number, y: number, orientation: number, type: number, phase: number, glyphId: number, isTouched: boolean }} LabContact
 * @typedef {{ contactId: number, glyphId: number, x: number, y: number, angle: number, touched: boolean, phase: string }} LabRow
 */
const round = (/** @type {number} */ n) => Math.round(n * 10) / 10;

/** @param {LabContact} c  @returns {LabRow} */
export const readContact = (c) => ({ contactId: c.contactId, glyphId: c.glyphId, x: round(c.x), y: round(c.y), angle: round(c.orientation), touched: !!c.isTouched, phase: PHASES[c.phase] ?? String(c.phase) });

/** @param {LabRow} r */
export const formatRow = (r) => `glyph ${r.glyphId} | contact ${r.contactId} | x ${r.x} y ${r.y} | angle ${r.angle} | ${r.touched ? 'touched' : 'not touched'} | ${r.phase}`;

const turned = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(((a - b + 540) % 360) - 180); // 359 and 1 are 2 degrees apart

/**
 * Turns sensor frames into the rows on the glass now, and logs what changes.
 * @param {(line: string) => void} log
 */
export function createPieceLog(log) {
  /** @type {Map<number, { row: LabRow, logged: LabRow, at: number }>} */
  const live = new Map(); // by contactId
  /** @type {Set<number>} */ const ids = new Set();
  return {
    /**
     * @param {ReadonlyArray<LabContact>} contacts  one Board.input frame
     * @param {number} now  ms
     */
    feed(contacts, now) {
      const here = new Set();
      let blobs = 0;
      for (const c of contacts) {
        if (c.type === BLOB) blobs++;
        if (c.type !== GLYPH) continue; // a piece that is now reported as something else is "gone" below
        const prev = live.get(c.contactId);
        const row = readContact(c);
        if (c.phase === ENDED || c.phase === CANCELED) {
          log(`up    ${formatRow(row)}`);
          live.delete(c.contactId);
          continue;
        }
        here.add(c.contactId);
        if (!ids.has(row.glyphId)) { ids.add(row.glyphId); log(`new glyph id ${row.glyphId}`); }
        if (!prev) {
          log(`down  ${formatRow(row)}`);
          live.set(c.contactId, { row, logged: row, at: now });
          continue;
        }
        prev.row = row;
        const was = prev.logged;
        const identity = row.glyphId !== was.glyphId || row.touched !== was.touched; // never held back
        const moved = Math.hypot(row.x - was.x, row.y - was.y) >= MOVE_PX || turned(row.angle, was.angle) >= TURN_DEG;
        if (identity || (moved && now - prev.at >= EVERY_MS)) {
          log(`${row.glyphId !== was.glyphId ? `id ${was.glyphId} -> ${row.glyphId}` : 'move '} ${formatRow(row)}`);
          prev.logged = row;
          prev.at = now;
        }
      }
      for (const [id, p] of live) {
        if (here.has(id)) continue;
        log(`gone  ${formatRow(p.row)}`); // left the snapshot with no Ended frame
        live.delete(id);
      }
      return { rows: [...live.values()].map((p) => p.row), ids: [...ids].sort((a, b) => a - b), blobs };
    },
  };
}

/**
 * The screen. Does nothing off the console. All text goes in with textContent.
 * @param {{ board: { isOnDevice: boolean, input: { subscribe: (cb: (contacts: ReadonlyArray<LabContact>) => void) => void }, pause: { setContext: (c: { gameName: string, offerSaveOption: boolean }) => void, onResult: (cb: (r: { action: string }) => void) => void }, application: { quit: () => void } }, doc: Document, log: (line: string) => void, now?: () => number, dpr?: number }} deps
 * @returns {boolean}  whether the lab started
 */
export function startPieceLab({ board, doc, log, now = () => performance.now(), dpr = globalThis.devicePixelRatio || 1 }) {
  if (!board.isOnDevice) return false;
  const el = (/** @type {string} */ css, /** @type {HTMLElement} */ parent) => {
    const e = doc.createElement('div');
    e.style.cssText = css;
    parent.appendChild(e);
    return e;
  };
  const screen = el('position:fixed;inset:0;z-index:2147483647;background:#10141c;color:#f4f4f4;font:22px/1.5 monospace;white-space:pre;overflow:hidden;touch-action:none', doc.body);
  screen.id = 'piece-lab';
  const text = el('position:absolute;left:40px;top:120px', screen);
  const marks = el('position:absolute;inset:0;pointer-events:none', screen);
  const pieces = createPieceLog((line) => log(`piecelab: ${line}`));
  const draw = (/** @type {{ rows: LabRow[], ids: number[], blobs: number }} */ { rows, ids, blobs }) => {
    const shown = [`PIECE LAB (read only)   display px, degrees, dpr ${dpr}`, `glyph ids seen: ${ids.join(', ') || 'none yet'}`, `pieces on the glass: ${rows.length}   unclassified blobs: ${blobs}`, '', ...rows.map(formatRow)].join('\n');
    if (text.textContent !== shown) text.textContent = shown;
    marks.textContent = '';
    for (const r of rows) {
      // A ring round the piece, with a line from its centre along the reported angle (the screen's clockwise).
      const ring = el(`position:absolute;left:${r.x / dpr - 80}px;top:${r.y / dpr - 80}px;width:160px;height:160px;border:3px solid #6cf;border-radius:50%`, marks);
      el(`position:absolute;left:80px;top:78px;width:110px;height:4px;background:#fc6;transform-origin:0 50%;transform:rotate(${r.angle}deg)`, ring);
      el('position:absolute;left:0;top:-36px;color:#6cf', ring).textContent = `glyph ${r.glyphId}`;
    }
  };
  draw({ rows: [], ids: [], blobs: 0 });
  // The system menu: without this, Quit would do nothing.
  try {
    board.pause.setContext({ gameName: 'Whisker Walk piece lab', offerSaveOption: false });
    board.pause.onResult((r) => { if (r.action === 'quit' || r.action === 'save_and_quit') board.application.quit(); });
  } catch (err) {
    log(`piecelab: pause menu failed ${String(err)}`);
  }
  board.input.subscribe((contacts) => draw(pieces.feed(contacts, now())));
  log('piecelab: on');
  return true;
}
