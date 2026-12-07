import { describe, it, expect } from 'vitest';
import { createPieceLog, startPieceLab, readContact, EVERY_MS } from '../src/board/piecelab.js';

const piece = (over = {}) => ({ contactId: 0, x: 100.04, y: 200.06, orientation: 90, type: 1, phase: 1, glyphId: 5, isTouched: false, ...over });

function fakeBoard(isOnDevice = true) {
  const board = {
    isOnDevice, quits: 0,
    /** @type {any} */ frame: null,
    /** @type {any} */ result: null,
    input: { subscribe: (cb) => { board.frame = cb; } },
    pause: { setContext: () => {}, onResult: (cb) => { board.result = cb; } },
    application: { quit: () => { board.quits++; } },
  };
  return board;
}
// Just what the lab touches (no DOM library in this project's tests).
function el() {
  let text = '';
  const o = {
    style: {}, kids: [], id: '',
    appendChild: (c) => { o.kids.push(c); return c; },
    get textContent() { return text; },
    set textContent(v) { text = v; o.kids = []; },
  };
  return o;
}
const fakeDoc = () => ({ body: el(), createElement: () => el() });

describe('the piece lab', () => {
  it('reads glyph id, position and angle as the sensor reports them, to one decimal', () => {
    expect(readContact(piece())).toEqual({ contactId: 0, glyphId: 5, x: 100, y: 200.1, angle: 90, touched: false, phase: 'began' });
  });

  it('logs down, real changes and up, but not jitter, and ignores fingers', () => {
    const lines = [];
    const log = createPieceLog((l) => lines.push(l));
    log.feed([piece(), piece({ contactId: 9, type: 0, glyphId: 0 })], 0);
    expect(lines).toEqual(['new glyph id 5', 'down  glyph 5 | contact 0 | x 100 y 200.1 | angle 90 | not touched | began']);
    log.feed([piece({ phase: 5, x: 102, orientation: 91 })], EVERY_MS);
    expect(lines).toHaveLength(2);
    log.feed([piece({ phase: 2, x: 140 })], EVERY_MS * 2);
    expect(lines.at(-1)).toMatch(/^move .*x 140 /);
    log.feed([piece({ phase: 3, x: 140 })], EVERY_MS * 3);
    expect(lines.at(-1)).toMatch(/^up .*ended$/);
  });

  it('shows a glyph id changing under one contact, a doubled glyph, and a contact that vanishes', () => {
    const lines = [];
    const log = createPieceLog((l) => lines.push(l));
    log.feed([piece({ contactId: 1 }), piece({ contactId: 2 })], 0);
    const out = log.feed([piece({ contactId: 1, glyphId: 6 }), piece({ contactId: 2 })], 1);
    expect(out.rows.map((r) => r.glyphId)).toEqual([6, 5]);
    expect(out.ids).toEqual([5, 6]);
    expect(lines.at(-1)).toMatch(/^id 5 -> 6 /);
    expect(log.feed([], 2).rows).toEqual([]);
    expect(lines.filter((l) => l.startsWith('gone'))).toHaveLength(2);
  });

  it('does not log a move for an angle that only wraps past 360', () => {
    const lines = [];
    const log = createPieceLog((l) => lines.push(l));
    log.feed([piece({ orientation: 359 })], 0);
    log.feed([piece({ orientation: 1 })], EVERY_MS);
    expect(lines).toHaveLength(2);
  });

  it('does nothing off the console', () => {
    const board = fakeBoard(false);
    const doc = fakeDoc();
    const lines = [];
    expect(startPieceLab({ board, doc: /** @type {any} */ (doc), log: (l) => lines.push(l) })).toBe(false);
    expect(doc.body.kids).toEqual([]);
    expect(board.frame).toBeNull();
    expect(lines).toEqual([]);
  });

  it('on the console, draws and logs each frame, and Quit quits', () => {
    const board = fakeBoard();
    const doc = fakeDoc();
    const lines = [];
    expect(startPieceLab({ board, doc: /** @type {any} */ (doc), log: (l) => lines.push(l), now: () => 0, dpr: 1 })).toBe(true);
    board.frame([piece()]);
    const [text, marks] = doc.body.kids[0].kids;
    expect(text.textContent).toContain('glyph 5 | contact 0 | x 100 y 200.1 | angle 90');
    expect(marks.kids).toHaveLength(1);
    expect(lines).toContain('piecelab: new glyph id 5');
    board.result({ action: 'resume' });
    board.result({ action: 'quit' });
    expect(board.quits).toBe(1);
  });
});
