// Where each name goes on the landscape map, so that no two names ever sit on each other and no name covers another place's
// dot (slice 2, docs/superpowers/plans/2026-12-22-landscape-2d.md). Pure and lazy. Sizes are in map units at the land tier;
// the pan only ever shrinks the words from there (ui/landscapemap.js), so a layout that is clear here stays clear.

export const NAME_FONT = 46; // a name, in map units (about 12 px on a phone at the land tier, 16 px on an iPad)
export const HOME_FONT = 58; // Peopleville's, larger (spec section 8)
export const DOT_R = 24; // a place's dot (the home marker is larger)
const GAP = 14; // between a dot and its name
const PLATE_X = 14; // the pale plate's side margin
const PLATE_Y = 8;

/** @typedef {{ id: string, x: number, y: number, lines: string[], font: number, extra?: number, home?: boolean }} LabelIn */
/** @typedef {{ id: string, cx: number, cy: number, w: number, h: number, lines: string[], font: number }} LabelOut */

// A rough width of a line of bold sans text: most letters are about 0.56 em, capitals and wide letters more, an emoji 1.2 em.
/** @param {string} text @param {number} font */
export function textWidth(text, font) {
  let em = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    em += c > 0x2000 ? 1.2 : /[MWmw@]/.test(ch) ? 0.86 : /[A-Z]/.test(ch) ? 0.68 : /[il.,'’ ]/.test(ch) ? 0.3 : 0.56;
  }
  return em * font;
}
/** @param {LabelIn} p @param {string[]} lines */
const sizeOf = (p, lines) => ({ w: Math.max(...lines.map((t) => textWidth(t, p.font))) + 2 * PLATE_X + (p.extra ?? 0), h: lines.length * p.font * 1.18 + 2 * PLATE_Y });

// A long name may break in two near its middle, at a space, when one line finds no room.
/** @param {string} text @returns {string[] | null} */
export function twoLines(text) {
  const words = text.split(' ');
  if (words.length < 2) return null;
  let best = /** @type {string[] | null} */ (null);
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    if (!best || Math.max(a.length, b.length) < Math.max(best[0].length, best[1].length)) best = [a, b];
  }
  return best;
}

/** @typedef {{ x0: number, y0: number, x1: number, y1: number }} Rect */
/** @param {Rect} a @param {Rect} b */
const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
/** @param {number} cx @param {number} cy @param {number} w @param {number} h @returns {Rect} */
const rect = (cx, cy, w, h) => ({ x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 });

// Where a name may go round its dot, in the order tried: under, over, right, left, then the four corners.
/** @param {number} w @param {number} h @param {number} r */
const spots = (w, h, r) => {
  const dy = r + GAP + h / 2, dx = r + GAP + w / 2;
  return [[0, dy], [0, -dy], [dx, 0], [-dx, 0], [dx * 0.8, dy * 0.8], [-dx * 0.8, dy * 0.8], [dx * 0.8, -dy * 0.8], [-dx * 0.8, -dy * 0.8]];
};

/**
 * Lays out every name: the most crowded places first (they have the least choice), then the first spot that touches no name
 * already placed and no other dot; a long name that finds none is tried in two lines; failing all, the spot that overlaps least.
 * @param {LabelIn[]} places @returns {Map<string, LabelOut>}
 */
export function layoutLabels(places) {
  const dots = places.map((p) => ({ id: p.id, r: rect(p.x, p.y, 2 * (p.home ? DOT_R * 1.5 : DOT_R) + 8, 2 * (p.home ? DOT_R * 1.5 : DOT_R) + 8) }));
  const crowd = (/** @type {LabelIn} */ p) => places.filter((o) => o !== p && Math.hypot(o.x - p.x, o.y - p.y) < 520).length;
  const order = [...places].sort((a, b) => Number(!!b.home) - Number(!!a.home) || crowd(b) - crowd(a) || a.y - b.y || a.x - b.x);
  /** @type {Rect[]} */
  const placed = [];
  /** @type {Map<string, LabelOut>} */
  const out = new Map();
  for (const p of order) {
    const r = p.home ? DOT_R * 1.5 : DOT_R;
    const forms = [p.lines, ...(p.lines.length === 1 ? [twoLines(p.lines[0])].filter((l) => !!l) : [])];
    let best = /** @type {{ cost: number, cx: number, cy: number, w: number, h: number, lines: string[] } | null} */ (null);
    for (const lines of /** @type {string[][]} */ (forms)) {
      const { w, h } = sizeOf(p, lines);
      for (const [dx, dy] of spots(w, h, r)) {
        const box = rect(p.x + dx, p.y + dy, w, h);
        let cost = 0;
        for (const q of placed) cost += overlap(box, q);
        for (const d of dots) if (d.id !== p.id) cost += overlap(box, d.r) * 4;
        if (!best || cost < best.cost) best = { cost, cx: p.x + dx, cy: p.y + dy, w, h, lines };
        if (cost === 0) break;
      }
      if (best && best.cost === 0) break;
    }
    const b = /** @type {NonNullable<typeof best>} */ (best);
    placed.push(rect(b.cx, b.cy, b.w, b.h));
    out.set(p.id, { id: p.id, cx: b.cx, cy: b.cy, w: b.w, h: b.h, lines: b.lines, font: p.font });
  }
  return out;
}
/** @param {LabelOut} l @returns {Rect} */
export const labelRect = (l) => rect(l.cx, l.cy, l.w, l.h);
export { overlap as rectOverlap };

// Which names to show at a zoom where they no longer fit as laid out (from afar, where they keep a readable size): the most
// important first (by `rank`, then by order), each only where it touches no name already shown, no other place's dot and no
// kept-clear box (a region's caption). Pure. `r` is a dot's radius with its margin, in map units at this zoom.
/** @param {(Rect & { rank: number, x: number, y: number })[]} boxes @param {Rect[]} clear @param {number} r @param {number} gap @returns {boolean[]} */
export function pickNames(boxes, clear, r, gap) {
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[a].rank - boxes[b].rank || a - b);
  const out = boxes.map(() => false), shown = [...clear];
  const grow = (/** @type {Rect} */ b) => ({ x0: b.x0 - gap, y0: b.y0 - gap, x1: b.x1 + gap, y1: b.y1 + gap });
  for (const i of order) {
    const b = boxes[i], g = grow(b);
    if (shown.some((o) => overlap(o, g) > 0)) continue;
    if (boxes.some((d, j) => j !== i && d.x > b.x0 - r && d.x < b.x1 + r && d.y > b.y0 - r && d.y < b.y1 + r)) continue;
    shown.push(b);
    out[i] = true;
  }
  return out;
}
