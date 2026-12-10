// MORE HOLIDAY DECOR, SPRINKLED ABOUT (2026-12, the owner: "double the bling"): new kinds of thing in spots that were bare, in
// every place that dresses. Part of the lazy decor chunk (holidaydecor.js imports it and hands it its own drawing kit, so this file
// imports no three.js and nothing from the decor: no cycle). Where each thing stands is holidayblingspots.js.
//
// The same rules as the decor beside it: look only (no collider, no prompt, no text, no perch), no figure of a person, no Star of
// David, no cross (the stars are five-pointed). Everything is merged into the place's own meshes. Its own seeded stream, so no
// other piece's colours move.
//
// WHICH SHOWS WHEN (equal care for both holidays):
//   Christmas window    little trees, wreaths on posts, candy canes, stockings on a line, a sledge of presents, door garlands
//   Hanukkah window     menorahs (lit by the night, never earned), plates of doughnuts, blue-and-white banners
//   all Winter Lights   big dreidels and gelt (not when Settings chooses Christmas alone), presents, snow cats, stars,
//                       lanterns, candles, pennants, cat ornaments, strings of lights on posts
// Strings of lights and little trees light with the place's other bulbs (holidaydecor.js setLit); lanterns, candles, stars and
// flames are always lit.
import { BLING } from './holidayblingspots.js';
/** @typedef {import('./holidaydecor.js').Kit} Kit */
/** @typedef {ReturnType<Kit['at']>} Frame */
/** @typedef {import('./holidaydecor.js').DecorSet} DecorSet */
/** @typedef {{ menorah: (kit: Kit, x: number, y: number, z: number, yaw: number, s: number, night: number) => void, dreidel: (kit: Kit, x: number, y: number, z: number, yaw: number, s: number, hex: number) => void, gelt: (kit: Kit, x: number, y: number, z: number, n: number, s?: number) => void, string: (kit: Kit, points: number[][], n: number | null, sag: number, rng: () => number, colors: number[], sparse: boolean) => void, world: (x: number, z: number, yaw: number, lx: number, ly: number, lz: number) => [number, number, number], onSkirts: typeof import('./holidaytreefit.js').onSkirts, WARM: number[], BLUEWHITE: number[], STAKE: number }} Tools */
/** @typedef {{ kit: Kit, set: DecorSet, rng: () => number, sparse: boolean, colours: number[], tools: Tools, index: number, x: number, y: number, z: number, yaw: number, s: number, areaId: string, F: Frame, world: (lx: number, ly: number, lz: number) => [number, number, number] }} Piece */

// the window each kind belongs to: x Christmas, h Hanukkah, j the toys (the whole window, hidden by a chosen Christmas), w any
export const BLING_KINDS = Object.freeze({
  minitree: 'x', wreathpost: 'x', canes: 'x', stockings: 'x', sled: 'x', doorgarland: 'x',
  menorah: 'h', donuts: 'h', banner: 'h',
  dreidel: 'j', gelt: 'j',
  presents: 'w', snowcat: 'w', star: 'w', lanterns: 'w', candles: 'w', bunting: 'w', bauble: 'w', lights: 'w', windowcandle: 'w', hanger: 'w',
});
// how much larger than drawn each kind stands, so it reads from the follow camera (the wide ones less: they need their room)
export const BLING_SIZE = Object.freeze({
  presents: 1.35, snowcat: 1.35, minitree: 1.45, wreathpost: 1.3, canes: 1.4, sled: 1.35, menorah: 1.35, donuts: 1.45, dreidel: 1.35, gelt: 1.7,
  star: 1.35, lanterns: 1.3, candles: 1.5, bauble: 1.35, banner: 1.2, bunting: 1.2, stockings: 1.2, lights: 1.15, hanger: 1.2,
});
export const shows = (/** @type {string} */ kind, /** @type {{ christmas: boolean, hanukkah: boolean, toys?: boolean }} */ set) => {
  const w = /** @type {Record<string, string>} */ (BLING_KINDS)[kind];
  return w === 'x' ? set.christmas : w === 'h' ? set.hanukkah : w === 'j' ? !!set.toys : w === 'w';
};

// places that stay ONE mesh (their mesh rows are full, or they are under water, underground or in space, where every piece reads as
// a lantern anyway): the solid parts are shaded by hand and ride the glow mesh.
export const GLOW_ONLY = Object.freeze(['reef', 'crystal', 'jungle', 'moon']);

const RED = 0xd03a3a, GREEN = 0x2f8a4a, DEEPGREEN = 0x2a6a40, GOLD = 0xf0bc40, WHITE = 0xf4efe4, SNOW = 0xf6faff, SILVER = 0xb9c6d8;
const BLUE = 0x2f64b8, SKY = 0x7ab4ee, PINK = 0xe87aa0, PURPLE = 0x9a6ad0, WOOD = 0x8a5e36, DARKWOOD = 0x5a4028, DARK = 0x2a2a34;
const WARMLIGHT = 0xffd878, ICELIGHT = 0xcfe4ff, FLAME = 0xffc247;

// the wrapping, ribbon and pennant colours of the day: both holidays' when Automatic shows both, a chosen one's own alone
const wraps = (/** @type {DecorSet} */ set) => (set.christmas && !set.hanukkah ? [RED, GREEN, GOLD, WHITE] : set.hanukkah && !set.christmas ? [BLUE, SILVER, SKY, WHITE] : set.christmas ? [RED, BLUE, GREEN, SILVER] : [PURPLE, SKY, RED, GREEN]);

const parcel = (/** @type {Frame} */ F, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ body, /** @type {number} */ ribbon, bow = true) => {
  F.box(w, h, w, x, y + h / 2, z, body);
  F.box(w * 0.18, h + 0.012, w + 0.012, x, y + h / 2, z, ribbon);
  F.box(w + 0.012, h + 0.012, w * 0.18, x, y + h / 2, z, ribbon);
  if (!bow) return;
  F.ball(w * 0.13, x - w * 0.12, y + h + w * 0.07, z, ribbon, { d: 0 });
  F.ball(w * 0.13, x + w * 0.12, y + h + w * 0.07, z, ribbon, { d: 0 });
};

const posts = (/** @type {Frame} */ F, /** @type {number} */ half, /** @type {number} */ h, /** @type {number} */ hex) => { for (const s of [-1, 1]) F.box(0.07, h, 0.07, s * half, h / 2, 0, hex); };

// a row of little pennants on a cord between two posts
function pennants(/** @type {Frame} */ F, /** @type {number[]} */ colours) {
  posts(F, 1.0, 1.25, WOOD);
  F.box(2.0, 0.025, 0.025, 0, 1.2, 0, DARKWOOD);
  for (let i = 0; i < 7; i++) F.cone(0.12, 0.28, 3, -0.78 + i * 0.26, 1.05, 0, colours[i % colours.length], { down: true });
}

// the pieces: (c) => draws one thing in its own frame, facing local +z, standing on y 0
const PIECES = {
  presents(/** @type {Piece} */ c) {
    const col = wraps(c.set), i = c.index;
    parcel(c.F, 0.52, 0.42, -0.14, 0, 0, col[i % 4], i % 2 ? WHITE : GOLD, false); // the small one stands on it
    parcel(c.F, 0.34, 0.3, 0.36, 0, 0.14, col[(i + 1) % 4], i % 2 ? GOLD : WHITE);
    parcel(c.F, 0.24, 0.22, -0.16, 0.42, 0.02, col[(i + 2) % 4], WHITE);
  },
  // a snow figure of a sitting cat: haunches and chest, front legs and paws, a wide head with pointed ears, eyes and a nose, a scarf, a curled tail
  // (about as many triangles as the two-ball figure it replaced: the places' rows have no room for more)
  snowcat(/** @type {Piece} */ c) {
    const F = c.F, scarf = wraps(c.set)[c.index % 4], SHADE = 0xd3e0f4;
    F.ball(0.27, 0, 0.23, -0.06, SNOW, { size: [1.1, 0.9, 1] }); // haunches
    F.ball(0.18, 0, 0.42, 0.06, SNOW, { size: [1, 1.4, 0.95] }); // chest
    F.ball(0.22, 0, 0.8, 0.07, SNOW, { d: 2, size: [1.16, 0.92, 1] }); // head, wider than tall
    for (const s of [-1, 1]) {
      F.box(0.09, 0.34, 0.09, s * 0.075, 0.2, 0.23, SHADE); // front leg
      F.ball(0.08, s * 0.085, 0.045, 0.27, SNOW, { d: 0, soft: true, size: [1, 0.65, 1.35] }); // paw
      F.cone(0.095, 0.21, 4, s * 0.16, 1.01, 0.05, SNOW, { tilt: -s * 0.4 });
      F.cone(0.05, 0.12, 4, s * 0.155, 0.995, 0.1, PINK, { tilt: -s * 0.4 }); // inside the ear
      F.ball(0.043, s * 0.095, 0.815, 0.275, DARK, { d: 0, soft: true, size: [0.85, 1.15, 0.7] }); // eye
    }
    F.ball(0.032, 0, 0.745, 0.3, PINK, { d: 0, soft: true, size: [1.25, 0.8, 1] }); // nose
    F.ring(0.155, 0.045, 3, 7, 0, 0.6, 0.06, scarf, { flat: true });
    F.box(0.09, 0.2, 0.05, 0.1, 0.49, 0.25, scarf, { tilt: 0.18 });
    // the tail: a fat curl of snow lying round the foot (a ring, flat on the ground)
    F.ring(0.37, 0.07, 3, 5, 0, 0.07, 0, SHADE, { flat: true, arc: 3.2, from: -2 });
  },
  // a small potted fir with coloured baubles; its few lights come on in the place's thirds, as a background tree's do
  minitree(/** @type {Piece} */ c) {
    const F = c.F, balls = [RED, GOLD, SKY, PINK, WHITE];
    F.cyl(0.17, 0.12, 0.24, 6, 0, 0.12, 0, 0xb05a38);
    const skirts = [[0.46, 0.5, 0.46], [0.36, 0.46, 0.74], [0.25, 0.42, 1.0]];
    skirts.forEach(([r, h, y], i) => F.cone(r, h, 7, 0, y, 0, i % 2 ? GREEN : DEEPGREEN));
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7, a = i * 2.4, y = 0.3 + t * 0.78, rad = c.tools.onSkirts(skirts, y, a, 0.065);
      F.ball(0.065, Math.sin(a) * rad, y, Math.cos(a) * rad, balls[i % 5], { d: 0 });
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.9, y = 0.42 + i * 0.2, rad = c.tools.onSkirts(skirts, y, a, 0.045);
      F.bead(0.045, Math.sin(a) * rad, y, Math.cos(a) * rad, WARMLIGHT, `Tm${c.index}`);
    }
    F.bead(0.1, 0, 1.28, 0, GOLD, `Tm${c.index}`);
  },
  wreathpost(/** @type {Piece} */ c) {
    const F = c.F;
    F.box(0.09, 1.05, 0.09, 0, 0.525, 0, WOOD);
    F.box(0.4, 0.07, 0.4, 0, 0.035, 0, DARKWOOD);
    F.ring(0.29, 0.09, 4, 10, 0, 1.12, 0.06, c.index % 2 ? GREEN : DEEPGREEN);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5; F.ball(0.05, Math.cos(a) * 0.29, 1.12 + Math.sin(a) * 0.29, 0.16, i % 2 ? GOLD : RED, { d: 0 }); }
    F.box(0.19, 0.08, 0.05, -0.1, 0.82, 0.16, RED, { tilt: 0.55 });
    F.box(0.19, 0.08, 0.05, 0.1, 0.82, 0.16, RED, { tilt: -0.55 });
    F.box(0.08, 0.08, 0.07, 0, 0.85, 0.17, RED);
  },
  canes(/** @type {Piece} */ c) {
    const F = c.F;
    for (const [x, tall] of [[-0.24, 1.0], [0.24, 0.78]]) {
      for (let i = 0; i < 5; i++) F.box(0.1, tall / 5, 0.1, x, (i + 0.5) * (tall / 5), 0, i % 2 ? WHITE : RED);
      F.box(0.18, 0.1, 0.1, x + 0.09 * Math.sign(-x), tall + 0.04, 0, WHITE, { tilt: 0.5 * Math.sign(x) });
      F.box(0.1, 0.16, 0.1, x + 0.18 * Math.sign(-x), tall - 0.04, 0, RED);
    }
  },
  stockings(/** @type {Piece} */ c) {
    const F = c.F;
    posts(F, 0.8, 1.2, WOOD);
    F.box(1.6, 0.03, 0.03, 0, 1.15, 0, DARKWOOD);
    [-0.45, 0, 0.45].forEach((x, i) => {
      const hex = [RED, GREEN, RED][i];
      F.box(0.17, 0.36, 0.09, x, 0.9, 0, hex);
      F.box(0.25, 0.13, 0.09, x + 0.04, 0.7, 0, hex);
      F.box(0.21, 0.1, 0.11, x, 1.09, 0, WHITE);
    });
  },
  sled(/** @type {Piece} */ c) {
    const F = c.F;
    F.box(1.05, 0.07, 0.5, 0, 0.19, 0, WOOD);
    for (const s of [-1, 1]) {
      F.box(1.15, 0.05, 0.05, 0, 0.03, s * 0.2, RED);
      F.box(0.05, 0.16, 0.05, 0.3 * s, 0.1, 0.2, RED);
      F.box(0.05, 0.16, 0.05, 0.3 * s, 0.1, -0.2, RED);
    }
    parcel(F, 0.38, 0.34, -0.24, 0.22, 0, GREEN, GOLD);
    parcel(F, 0.28, 0.26, 0.22, 0.22, 0.04, RED, WHITE);
  },
  // five-pointed, on a stake, always lit
  star(/** @type {Piece} */ c) {
    const F = c.F, hex = c.index % 2 ? ICELIGHT : c.tools.STAKE ?? GOLD, y = 1.2;
    F.box(0.06, y, 0.06, 0, y / 2, 0, WOOD);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      F.cone(0.085, 0.26, 4, -Math.sin(a) * 0.19, y + 0.05 + Math.cos(a) * 0.19, 0, hex, { glow: true, tilt: a });
    }
    F.ball(0.12, 0, y + 0.05, 0, hex, { glow: true, d: 0 });
  },
  lanterns(/** @type {Piece} */ c) {
    const F = c.F;
    F.box(0.08, 1.35, 0.08, 0, 0.675, 0, DARKWOOD);
    F.box(0.72, 0.05, 0.05, 0, 1.32, 0, DARKWOOD);
    [-0.32, 0.32].forEach((x, i) => {
      const glass = (i + c.index) % 2 ? ICELIGHT : WARMLIGHT;
      F.box(0.2, 0.04, 0.2, x, 1.24, 0, DARK);
      F.box(0.15, 0.22, 0.15, x, 1.11, 0, glass, { glow: true });
      F.box(0.2, 0.04, 0.2, x, 0.98, 0, DARK);
    });
  },
  candles(/** @type {Piece} */ c) {
    const F = c.F, hex = wraps(c.set)[(c.index + 1) % 4];
    F.box(0.64, 0.14, 0.26, 0, 0.07, 0, WOOD);
    [[-0.21, 0.34, WHITE], [0, 0.46, hex], [0.21, 0.26, WHITE]].forEach(([x, h, col]) => {
      F.cyl(0.055, 0.055, h, 5, x, 0.14 + h / 2, 0, col);
      F.cone(0.045, 0.12, 4, x, 0.14 + h + 0.07, 0, FLAME, { glow: true });
    });
  },
  bunting(/** @type {Piece} */ c) {
    pennants(c.F, c.set.christmas && c.set.hanukkah ? [RED, WHITE, BLUE, GOLD, GREEN, SILVER] : c.set.christmas ? [RED, WHITE, GREEN, GOLD] : c.set.hanukkah ? [BLUE, WHITE, SKY, SILVER] : [PURPLE, WHITE, SKY, GOLD]);
  },
  banner(/** @type {Piece} */ c) {
    const F = c.F;
    pennants(F, [BLUE, WHITE]);
    // a golden dreidel hanging from the middle of the cord
    F.box(0.14, 0.14, 0.14, 0, 0.74, 0.02, GOLD);
    F.cone(0.1, 0.13, 4, 0, 0.605, 0.02, GOLD, { down: true });
    F.box(0.025, 0.12, 0.025, 0, 0.86, 0.02, SILVER);
  },
  // a crook with one big ornament: a paw print on a ball of yarn (a fish in the water places)
  bauble(/** @type {Piece} */ c) {
    const F = c.F, hex = wraps(c.set)[(c.index + 2) % 4];
    F.box(0.07, 1.35, 0.07, -0.25, 0.675, 0, DARKWOOD);
    F.box(0.34, 0.06, 0.06, -0.1, 1.33, 0, DARKWOOD);
    F.box(0.02, 0.2, 0.02, 0.05, 1.21, 0, SILVER);
    F.cyl(0.07, 0.07, 0.07, 6, 0.05, 1.1, 0, GOLD);
    F.ball(0.27, 0.05, 0.83, 0, hex);
    if (c.areaId === 'reef') {
      F.cone(0.11, 0.17, 3, -0.08, 0.83, 0.28, WHITE, { tilt: -1.57 });
      F.ball(0.09, 0.07, 0.83, 0.25, WHITE, { d: 0 });
      return;
    }
    F.ball(0.085, 0.05, 0.77, 0.25, WHITE, { d: 0 });
    for (const [x, y] of [[-0.065, 0.89], [0.05, 0.94], [0.165, 0.89]]) F.ball(0.045, x, y, 0.245, WHITE, { d: 0 });
  },
  donuts(/** @type {Piece} */ c) {
    const F = c.F;
    F.box(0.1, 0.4, 0.1, 0, 0.2, 0, DARKWOOD);
    F.box(0.66, 0.06, 0.5, 0, 0.43, 0, BLUE);
    F.cyl(0.27, 0.22, 0.05, 8, 0, 0.49, 0, WHITE);
    [[-0.11, 0.55, 0.05], [0.11, 0.55, 0.05], [0, 0.65, -0.04]].forEach(([x, y, z]) => {
      F.ball(0.12, x, y, z, 0xd8903a);
      F.ball(0.045, x, y + 0.105, z + 0.02, RED, { d: 0 });
    });
  },
  menorah(/** @type {Piece} */ c) {
    c.F.box(1.0, 0.34, 0.4, 0, 0.17, 0, WOOD);
    c.F.box(1.08, 0.05, 0.46, 0, 0.36, 0, WHITE);
    c.tools.menorah(c.kit, c.x, c.y + 0.385 * c.s, c.z, c.yaw, 1.05 * c.s, c.set.night);
  },
  dreidel(/** @type {Piece} */ c) {
    const T = c.tools;
    T.dreidel(c.kit, ...c.world(-0.12, -0.02, 0), c.yaw + 0.5, 3.4 * c.s, BLUE);
    T.dreidel(c.kit, ...c.world(0.44, -0.01, 0.2), c.yaw - 0.4, 2.4 * c.s, GOLD);
  },
  gelt(/** @type {Piece} */ c) {
    c.F.cone(0.22, 0.36, 7, -0.2, 0.18, -0.05, BLUE);
    c.F.cyl(0.075, 0.075, 0.05, 7, -0.2, 0.32, -0.05, GOLD);
    c.tools.gelt(c.kit, ...c.world(0.12, 0, 0.08), 4, 2.3 * c.s);
    c.tools.gelt(c.kit, ...c.world(0.34, 0, -0.04), 2, 2.3 * c.s);
  },
  // a string of Winter Lights on two posts of its own
  lights(/** @type {Piece} */ c) {
    posts(c.F, 1.15, 1.45, DARKWOOD);
    const set = c.set;
    const colours = set.mixed ? (c.index % 2 ? c.tools.BLUEWHITE : c.tools.WARM) : c.colours;
    c.tools.string(c.kit, [c.world(-1.15, 1.45, 0), c.world(1.15, 1.45, 0)], 7, 0.24, c.rng, colours, c.sparse);
  },
  // a green swag with red berries and a bow, over a door (the spot is its middle)
  doorgarland(/** @type {Piece} */ c) {
    const F = c.F;
    for (let i = -3; i <= 3; i++) {
      const y = -0.025 * i * i;
      F.ball(0.14, i * 0.22, y, 0, i % 2 ? GREEN : DEEPGREEN, { d: 0 });
      if (i % 2) F.ball(0.05, i * 0.22, y - 0.03, 0.12, RED, { d: 0 });
    }
    F.box(0.17, 0.08, 0.05, -0.08, 0.05, 0.14, RED, { tilt: -0.5 });
    F.box(0.17, 0.08, 0.05, 0.08, 0.05, 0.14, RED, { tilt: 0.5 });
  },
  // one candle on a window sill (the spot is the sill)
  windowcandle(/** @type {Piece} */ c) {
    const F = c.F;
    F.box(0.2, 0.05, 0.12, 0, 0.025, 0, GOLD);
    F.cyl(0.04, 0.04, 0.26, 5, 0, 0.18, 0, c.index % 2 ? WHITE : RED);
    F.cone(0.045, 0.13, 4, 0, 0.38, 0, FLAME, { glow: true });
  },
  // a ball or a lit star hanging from an awning or an eave (the spot is where the thread starts)
  hanger(/** @type {Piece} */ c) {
    const F = c.F, hex = wraps(c.set)[c.index % 4];
    F.box(0.015, 0.2, 0.015, 0, -0.1, 0, SILVER);
    if (c.index % 2) { F.ball(0.13, 0, -0.31, 0, hex); return; }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; F.cone(0.05, 0.15, 4, -Math.sin(a) * 0.11, -0.33 + Math.cos(a) * 0.11, 0, GOLD, { glow: true, tilt: a }); }
    F.ball(0.07, 0, -0.33, 0, GOLD, { glow: true, d: 0 });
  },
};

// shade a solid part by hand (a fixed sun from above and the front), for the places whose solid parts ride the unlit glow mesh
function shade(/** @type {import('three').BufferGeometry} */ geo) {
  const n = geo.attributes.normal.array, c = geo.attributes.color.array;
  for (let i = 0; i < c.length; i += 3) {
    const k = 0.42 + 0.4 * Math.max(0, n[i] * 0.4 + n[i + 1] * 0.8 + n[i + 2] * 0.45) + 0.08 * Math.abs(n[i]);
    c[i] *= k; c[i + 1] *= k; c[i + 2] *= k;
  }
  return geo;
}

// Draw a place's pieces into `kit` (a kit of their own). `tools` is the decor's own drawing (menorah, dreidel, gelt, string, world,
// the bulb colours). Returns the record of what was put down: [{ kind, x, y, z }].
export function addBling(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {{ rng: () => number, sparse: boolean, colours: number[] }} */ { rng, sparse, colours }, /** @type {Tools} */ tools) {
  const list = /** @type {Record<string, [string, number, number, number, number, number?][]>} */ (/** @type {unknown} */ (BLING))[kit.areaId] ?? [];
  const out = /** @type {{ kind: string, x: number, y: number, z: number }[]} */ ([]);
  list.forEach(([kind, x, y, z, yaw, spot = 1], index) => {
    if (!shows(kind, set) || (sparse && index % 3 === 2)) return;
    const s = spot * (/** @type {Record<string, number>} */ (BLING_SIZE)[kind] ?? 1); // `spot`: smaller indoors and on a deck
    const c = {
      kit, set, rng, sparse, colours, tools, index, x, y, z, yaw, s, areaId: kit.areaId,
      F: kit.at(x, y, z, yaw, s),
      world: (/** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz) => tools.world(x, z, yaw, lx * s, y + ly * s, lz * s),
    };
    /** @type {Record<string, (c: Piece) => void>} */ (PIECES)[kind](c);
    out.push({ kind, x, y, z });
  });
  if (GLOW_ONLY.includes(kit.areaId)) for (const g of kit.solid.splice(0)) kit.glow.push(shade(g));
  return out;
}
