// THE OLD HOUSE STORY, THE DRAWINGS (lazy story chunk): a small child's crayon drawings, as data and one painter. Each is a piece of a room seen from very
// low, very high or sideways, 320 x 240, thick lines, few shapes, so it reads on a phone. No picture file, no HTML, no words.
//   ['l', colour, points]          a line through [x, y, x, y, ...]
//   ['a', colour, points]          a filled shape, outlined
//   ['c', colour, x, y, r]         a ring          ['d', colour, x, y, r]   a filled dot
const INK = '#4a3b32', BROWN = '#8a5a32', RED = '#c8484a', BLUE = '#3f6fb0', GREEN = '#4f8a4a', YELLOW = '#f2b632', GREY = '#8a8a92', PAPER = '#fff6e0';

const rect = (/** @type {string} */ col, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, fill = false) => [fill ? 'a' : 'l', col, [x, y, x + w, y, x + w, y + h, x, y + h, x, y]];
const line = (/** @type {string} */ col, /** @type {...number} */ ...p) => ['l', col, p];
const ring = (/** @type {string} */ col, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) => ['c', col, x, y, r];
const dot = (/** @type {string} */ col, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) => ['d', col, x, y, r];

// a standing lamp: a thin pole, a foot and a shade
const tallLamp = (/** @type {number} */ x) => [line(INK, x, 66, x, 190), line(INK, x - 16, 192, x + 16, 192), ['a', YELLOW, [x - 26, 70, x + 26, 70, x + 13, 34, x - 13, 34, x - 26, 70]], line(YELLOW, x - 34, 82, x - 46, 98), line(YELLOW, x + 34, 82, x + 46, 98)];
const roundWindow = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) => [ring(BROWN, x, y, r), ring(BLUE, x, y, r - 8), line(BROWN, x - r, y, x + r, y), line(BROWN, x, y - r, x, y + r)];
// a square window at night, with its moon
const nightWindow = (/** @type {number} */ x, /** @type {number} */ y) => [rect(BLUE, x, y, 54, 58, true), line(BROWN, x + 27, y, x + 27, y + 58), line(BROWN, x, y + 29, x + 54, y + 29), dot(YELLOW, x + 40, y + 15, 9)];
// a painting in its frame, with something small in it
const painting = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h) => [rect(YELLOW, x, y, w, h), line(GREEN, x + 4, y + h - 8, x + w / 2, y + h - 18, x + w - 4, y + h - 8), dot(RED, x + w - 14, y + 12, 5)];
// a pile of books lying flat
const books = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ n) => [...Array(n)].map((_, i) => rect([BLUE, RED, GREY, GREEN][i % 4], x + (i % 2) * 5, y - 16 * (i + 1), 40, 14, true));

// a barrel with its two blue hoops, `k` times the size of the nearest one; its own paper goes down first, so one in front hides what is behind it
const barrel = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ k) => {
  const at = (/** @type {number[]} */ ...p) => p.map((v, i) => (i % 2 ? y : x) + v * k);
  const body = at(-30, -44, 30, -44, 44, -16, 44, 16, 30, 54, -30, 54, -44, 16, -44, -16, -30, -44);
  return [['p', PAPER, body], ['a', '#d98a2c', body], line(BLUE, ...at(-40, -22, 40, -22)), line(BLUE, ...at(-40, 28, 40, 28))];
};

export const PICTURES = Object.freeze({
  // an armchair from the floor: the pile of books on one side, the window behind, the tall lamp on the other
  chair: [
    ...nightWindow(176, 40), ...books(18, 192, 5), ...tallLamp(268),
    ['a', GREEN, [96, 76, 170, 76, 178, 150, 90, 150, 96, 76]], rect(GREEN, 74, 122, 28, 60, true), rect(GREEN, 168, 122, 28, 60, true), rect(GREEN, 100, 146, 70, 30, true),
    line(INK, 82, 182, 80, 202), line(INK, 188, 182, 190, 202), line(BROWN, 8, 212, 312, 212),
  ],
  // under the table: the near chair, the table's legs, and behind them the blue stove, the clock and the red curtains
  table: [
    rect(RED, 26, 34, 14, 66, true), rect(RED, 84, 34, 14, 66, true), rect(GREY, 40, 42, 44, 50), rect(RED, 232, 34, 14, 66, true), rect(RED, 290, 34, 14, 66, true), rect(GREY, 246, 42, 44, 50),
    ring(BROWN, 160, 40, 22), line(INK, 160, 40, 160, 28), line(INK, 160, 40, 170, 44),
    rect(BLUE, 128, 116, 66, 66, true), line(INK, 161, 124, 161, 176), rect(INK, 144, 84, 30, 18, true),
    rect(BROWN, 50, 102, 220, 16, true), line(BROWN, 68, 118, 68, 200), line(BROWN, 100, 118, 100, 184),
    rect(BROWN, 196, 156, 74, 14, true), line(INK, 200, 170, 198, 232), line(INK, 266, 170, 268, 232), line(INK, 200, 156, 200, 76), line(INK, 266, 156, 266, 76), line(INK, 200, 86, 266, 86), line(INK, 200, 118, 266, 118),
    line(GREEN, 40, 222, 180, 222, 190, 236),
  ],
  // from high up: the globe near on one side, the desk and its mat beyond, the rug far below and the ladder at the bookcase's foot. All of it is in the
  // view of a phone held upright from the spot (no window or books off to the sides)
  high: [
    rect(BROWN, 184, 40, 76, 30, true), line(BROWN, 190, 70, 190, 86), line(BROWN, 254, 70, 254, 86), rect(INK, 204, 40, 36, 30), rect(GREEN, 172, 94, 80, 18),
    dot(BLUE, 88, 58, 24), dot(GREEN, 80, 50, 9), dot(GREEN, 98, 66, 7), ring(BROWN, 88, 58, 29), line(INK, 88, 82, 88, 114), line(INK, 70, 114, 106, 114),
    ['a', RED, [138, 122, 270, 122, 298, 188, 112, 188, 138, 122]], line(BLUE, 146, 130, 262, 130, 282, 180, 126, 180, 146, 130), ['a', BLUE, [204, 136, 234, 155, 204, 174, 174, 155, 204, 136]],
    line(YELLOW, 26, 106, 46, 206), line(YELLOW, 54, 106, 78, 206), ...[128, 154, 180].map((y) => line(YELLOW, 26 + (y - 106) * 0.2, y, 54 + (y - 106) * 0.24, y)),
    rect(BROWN, 0, 206, 320, 34, true),
  ],
  // looking along the row of barrels at the boxes stacked beyond. The cellar's lamp is behind her from the spot, so it is not drawn
  barrels: [
    rect(BROWN, 134, 10, 52, 40), line(BROWN, 134, 10, 186, 50), line(BROWN, 186, 10, 134, 50), rect(BROWN, 120, 50, 80, 46), line(BROWN, 120, 50, 200, 96), line(BROWN, 200, 50, 120, 96),
    ...barrel(160, 98, 0.55), ...barrel(160, 128, 0.75), ...barrel(160, 174, 1),
    line(BROWN, 30, 228, 116, 70), line(BROWN, 290, 228, 204, 70),
  ],
  // a sliver seen in a looking glass: the round window, and the rocking chair and striped rug on the wrong sides
  mirror: [
    ['c', INK, 160, 114, 112, 0.74], ['c', GREY, 160, 114, 120, 0.74], line(INK, 160, 226, 160, 238),
    ...roundWindow(190, 74, 34), rect(BROWN, 158, 128, 66, 36, true), rect(RED, 158, 118, 66, 10, true),
    line(BROWN, 100, 78, 100, 184), line(BROWN, 100, 86, 130, 86, 130, 138), rect(BROWN, 100, 138, 50, 12, true), line(BROWN, 146, 150, 146, 184), line(INK, 88, 176, 104, 188, 142, 188, 158, 176),
    ['a', BLUE, [106, 196, 158, 196, 150, 220, 94, 220, 106, 196]], line(RED, 124, 199, 114, 217), line(RED, 140, 199, 132, 217),
  ],
  // torn in two: a tiny door beside the shelves of plates, and a tiny door under two pictures beside the boxes
  torn: [
    line(INK, 160, 6, 148, 44, 164, 80, 146, 122, 162, 160, 150, 200, 160, 234),
    rect(BROWN, 14, 54, 62, 152), line(BROWN, 14, 92, 76, 92), line(BROWN, 14, 128, 76, 128), rect(BROWN, 14, 158, 62, 48, true), ring(BLUE, 30, 76, 11), ring(BLUE, 58, 76, 11), ring(BLUE, 30, 112, 11), ring(BLUE, 58, 112, 11),
    ...painting(94, 54, 40, 48), rect(BLUE, 92, 138, 46, 68, true), dot(YELLOW, 128, 174, 5),
    rect(GREY, 178, 54, 28, 48), ...painting(244, 60, 52, 38), rect(BLUE, 206, 138, 46, 68, true), dot(YELLOW, 242, 174, 5), rect(BROWN, 270, 168, 38, 38), rect(BROWN, 276, 136, 28, 32),
    line(GREY, 10, 208, 140, 208), line(GREY, 172, 208, 312, 208),
  ],
  // her dreams
  clock: [
    rect(BROWN, 122, 30, 76, 190), ring(INK, 160, 70, 28), line(INK, 160, 70, 160, 52), line(INK, 160, 70, 174, 76), line(INK, 160, 108, 150, 168), dot(YELLOW, 150, 174, 14), rect(BROWN, 110, 220, 100, 14, true),
  ],
  piano: [
    ...painting(124, 14, 72, 46), line(YELLOW, 80, 54, 80, 74), line(YELLOW, 240, 54, 240, 74),
    rect(BROWN, 70, 76, 180, 46, true), rect(INK, 58, 122, 204, 30), ...[...Array(9)].map((_, i) => line(INK, 78 + i * 20, 124, 78 + i * 20, 150)), ...[0, 1, 3, 4, 5, 7, 8].map((i) => rect(INK, 72 + i * 20, 124, 10, 14, true)),
    line(BROWN, 70, 152, 70, 222), line(BROWN, 250, 152, 250, 222), rect(BROWN, 88, 154, 144, 56, true),
  ],
  bed: [
    ...painting(122, 20, 78, 54), line(YELLOW, 74, 52, 74, 66), line(YELLOW, 248, 52, 248, 66),
    rect(BROWN, 106, 96, 108, 30, true), rect(PAPER, 118, 116, 84, 18, true), rect(RED, 100, 134, 120, 28, true), rect(BROWN, 86, 160, 148, 36, true), line(BROWN, 86, 150, 86, 224), line(BROWN, 234, 150, 234, 224),
    rect(BROWN, 34, 128, 34, 46, true), line(YELLOW, 52, 128, 52, 110),
  ],
});

/** @typedef {keyof typeof PICTURES} PictureId */

// The painter. A little wobble from the point's own place, so a line looks drawn by hand and is the same every time.
const wobble = (/** @type {number} */ x, /** @type {number} */ y) => Math.sin(x * 12.9 + y * 4.1) * 1.8;

/** @param {CanvasRenderingContext2D} g @param {keyof typeof PICTURES} id */
export function paintPicture(g, id) {
  g.fillStyle = PAPER;
  g.fillRect(0, 0, 320, 240);
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const shape of PICTURES[id] ?? []) {
    const kind = shape[0], colour = /** @type {string} */ (shape[1]);
    g.strokeStyle = colour;
    g.fillStyle = colour;
    g.beginPath();
    if (kind === 'c' || kind === 'd') {
      const [, , x, y, r, sx = 1] = /** @type {[string, string, number, number, number, number?]} */ (shape);
      g.ellipse(x, y, r * sx, r, 0, 0, Math.PI * 2);
      if (kind === 'd') g.fill();
      else g.stroke();
      continue;
    }
    const p = /** @type {number[]} */ (shape[2]);
    for (let i = 0; i + 1 < p.length; i += 2) {
      const x = p[i] + wobble(p[i], p[i + 1]), y = p[i + 1] + wobble(p[i + 1], p[i]);
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    if (kind === 'p') {
      g.fill();
      continue;
    }
    if (kind === 'a') {
      g.globalAlpha = 0.55;
      g.fill();
      g.globalAlpha = 1;
    }
    g.stroke();
  }
}
