// BEAUTY PASS 16 (2026-11-28), the nook grows: a woodpecker on the oak, an acorn that drops, a blue bird on the rail, a stronger wind chime with a gust of leaves, a bigger shooting star, a rope's creak (treehousenook.js, treehousenooksound.js).
// BEAUTY PASS 15 (2026-11-28), little living details and rare surprises: treehousenook.js (a napping cat, a wind chime, a ladybird, a mouse in the oak's roots, a moth, dew, a shooting star), the hedgehog and the letter read larger.
// BEAUTY PASS 14 (2026-11-28), villagers, sound and surprises: treehousefolk.js (a baker, kids on swings, a lantern-lighter, a hedgehog, a paper balloon, a knothole post office), more readable rainbow and windows.
// BEAUTY PASS 12 (2026-11-28), voice and moves, and pass 11 made readable (same pooled Points, still no mesh, caster or gameplay): the meow is answered (the bell's soft echo, the lanterns' glow pulse,
//   the chicks open their beaks, a squirrel pops up at a tree's foot); a pounce sifts dust down from a bridge and drops a few leaves; a landing on a platform gives a small wooden knock and a puff of leaf-dust;
//   the nests (a painted twig cup with two fluffy chicks, beaks that open, a warm halo), big petals and big leaves, and the model and post box are larger; and on rare dusks a lantern-lit tea party (a fourth little Points,
//   made only on those walks): cat-sized chairs, tiny cups, a kettle that steams. Nothing to pick up. Every slot is chosen at the start; a frame only writes numbers.
// =============================================================================
// THE TREEHOUSE VILLAGE: BEAUTY PASS 11 (2026-11-28), seasons, festivals and surprises, round two. NET ZERO triangles, no mesh, no caster, no light, no collider, no gameplay effect.
// Three pooled Points the story stage makes once a walk (normal blend, RGBA vertex colours, so a fade is a real fade over pale decks and leaves): sparkles (small round), friends (larger round) and soft warm glows. Every slot is chosen once at the start; a frame only writes numbers into slots already there (nothing is made per frame, nothing grows).
//   THE DATE'S SEASON (treehouseseason.js, one season per walk, thinned out near a boundary): SPRING blossom drifting on the wind and two nests whose chicks open their beaks when the mother comes in;
//     SUMMER fireflies at dusk and a rope swing under the Bookshop deck with a glint on its seat; AUTUMN leaves falling over the bridges and paper lanterns hung along them; WINTER frost on the rails and warm window glow.
//   ONE GENTLE EVENT FOR EACH PART OF THE DAY (dawn, day, dusk, night) in each season, a slow 26 s moment every 70 s (dew glints, a pair of butterflies, a drift of petals or flakes, quiet twinkles).
//   SURPRISES TIED TO WHAT SHE DOES (each rare, calm, never a rule, a find or a danger; only by day, one at a time, never over the older rare surprise): a squirrel races her along a bridge rail;
//     the Crown's bell rings by itself as she crosses the middle of the high bridge; the hanging lanterns (and the swing) sway after her landing; a shy cat peeks round the big oak.
//   STORY PROPS (treehouseprops.js; drawn as real flat shapes by treehousetrim.js, 132 triangles paid for by lighter moss): a half-built treehouse model on a little table on the Bookshop deck, letters peeking out of the
//     post box, three pinned drawings on the Bookshop's wall. Here only a little sawdust rises from the model.
// Reduced motion: one still frame at time zero, no surprise, no sound. Lite: fewer of everything. The bare rung is not made at all (the caller) and the gate hides Points in one place anyway.
// Pure numbers: a hash of an index, no random number, no clock (time arrives as `t`). Stage chunk code (made by treehousecritters.js).
// =============================================================================
import * as THREE from 'three'; import { deco, decoRgb } from '../cues.js';
import * as P from './treehouseplan.js';
import { rhythm, hourOf } from './treehouseliving.js';
import { takeVoice, gate } from './treehousecaps.js';
import { planProps } from './treehouseprops.js';
import { planEve, createEve, eveFestival, NIGHT_BELL_GAP } from './treehouseeve.js';
import { planFolk, createFolk } from './treehousefolk.js';
import { planNook, createNook } from './treehousenook.js';

const TAU = Math.PI * 2;
const fr = (/** @type {number} */ v) => v - Math.floor(v);
const sm = (/** @type {number} */ u) => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); };
const hx = (/** @type {number} */ i, /** @type {number} */ k) => fr(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
export const FEST = { on: true }; // the picture page switches this off for its 'before' shots
export const KEEP = Object.freeze({ high: 1, low: 0.6, lite: 0.35 });
export const CYCLE = Object.freeze({ every: 70, live: 26 }); // the day-part event: seconds between starts, seconds it lasts
export const GAPS = Object.freeze({ first: 28, squirrel: 120, bell: 100, peek: 150, land: 3, answer: 1.5, pop: 14, touch: 0.8 }); // seconds before the first surprise, then between two of a kind
export const SEASON_NAMES = Object.freeze(['spring', 'summer', 'autumn', 'winter']);
const WIND = Object.freeze({ x: 0.8, z: 0.6 });

// ---- the plan: where things are (pure, from the village's own plan) ----------------------------------------------------------------------------
const D = (/** @type {string} */ id) => /** @type {NonNullable<ReturnType<typeof P.deckOf>> & { hut: NonNullable<NonNullable<ReturnType<typeof P.deckOf>>['hut']> }} */ (P.deckOf(id));
const LINES = P.BRIDGE_LINES;
const CUM = LINES.map((l) => { const c = [0]; for (let i = 0; i + 1 < l.length; i++) c.push(c[i] + Math.hypot(l[i + 1].x - l[i].x, l[i + 1].z - l[i].z)); return c; });
/** a point p (0..1) along bridge li, `off` metres to its side, on the rail's top -> out { x, y, z } */
export function railAt(/** @type {number} */ li, /** @type {number} */ p, /** @type {number} */ off, /** @type {{ x?: number, y?: number, z?: number }} */ out) {
  const l = LINES[li]; const c = CUM[li]; const d = Math.min(1, Math.max(0, p)) * /** @type {number} */ (c.at(-1));
  let i = 0; while (i + 2 < l.length && d > c[i + 1]) i++;
  const a = l[i]; const b = l[i + 1]; const s = c[i + 1] - c[i]; const u = Math.min(1, (d - c[i]) / s);
  out.x = a.x + (b.x - a.x) * u - ((b.z - a.z) / s) * off; out.z = a.z + (b.z - a.z) * u + ((b.x - a.x) / s) * off; out.y = a.y + (b.y - a.y) * u + P.RAIL_H + 0.03;
  return out;
}
/** where (x, z) lies along bridge li: out { p 0..1 by length, d metres off the line, y the line's height there } */
export function bridgeParam(/** @type {number} */ li, /** @type {number} */ x, /** @type {number} */ z, /** @type {{ p?: number, d?: number, y?: number }} */ out) {
  const l = LINES[li]; const c = CUM[li]; let best = Infinity;
  for (let i = 0; i + 1 < l.length; i++) {
    const a = l[i]; const b = l[i + 1]; const dx = b.x - a.x; const dz = b.z - a.z; const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u));
    if (d < best) { best = d; out.p = (c[i] + u * (c[i + 1] - c[i])) / /** @type {number} */ (c.at(-1)); out.d = d; out.y = a.y + (b.y - a.y) * u; }
  }
  return out;
}
const WINDOWS = (() => { const b = D('bakery'); const o = D('books'); const c = D('crown'); return [
  { x: b.hut.x - b.hut.r * 0.55 - 0.12, y: b.y + b.hut.h * 0.62, z: b.hut.z + b.hut.r * 0.82 + 0.1 },
  { x: o.hut.x - o.hut.r * 0.55 - 0.12, y: o.y + o.hut.h * 0.62, z: o.hut.z + o.hut.r * 0.82 + 0.1 },
  { x: c.hut.x, y: c.y + c.hut.h * 0.62, z: c.hut.z + c.hut.r * 0.95 + 0.1 }]; })();
export const BELL = (() => { const c = D('crown'); return { x: 0, y: c.y + c.hut.h - 0.9, z: c.hut.z + c.hut.r * 0.95 + 0.28 }; })();
const FROST = (() => { // rail tops that wear frost (and dew, and a glint): each deck's north rail and both bridges
  const out = [];
  for (const k of P.DECKS) for (const f of [0.18, 0.5, 0.82]) out.push({ x: k.x - k.w / 2 + k.w * f, y: k.y + P.RAIL_H + 0.04, z: k.z - k.d / 2 });
  [0.1, 0.3, 0.5, 0.7, 0.9].forEach((p, i) => out.push(railAt(0, p, i % 2 ? 0.55 : -0.55, {})));
  [0.2, 0.5, 0.8].forEach((p, i) => out.push(railAt(1, p, i % 2 ? 0.55 : -0.55, {})));
  return out;
})();
const NEST_TREE = (() => { const a = 0.5; const r = P.OAK.r * (1 - 0.38 * (3.4 / P.OAK.h)) * 0.97 + 0.12; const f = P.FRIEND_TREES[6]; // nest 1 on the oak's face; nest 2 in a friend tree by the path in
  return [{ x: P.OAK.x + r * Math.sin(a), y: 3.4, z: P.OAK.z + r * Math.cos(a), a }, { x: f[0] + (f[2] + 0.12) * Math.sin(0.8), y: 2.3, z: f[1] + (f[2] + 0.12) * Math.cos(0.8), a: 0.8 }]; })();
const SWING = (() => { const k = D('books'); return { x: k.x + 1, y: k.y - P.DECK_THICK - 0.03, z: k.z + k.d / 2 + 0.05, len: 1.55 }; })(); // hung from the Bookshop deck's front edge
const TABLE = planProps().table; // the little table on the Bookshop deck (treehousetrim.js draws it)
const OAKPEEK = Object.freeze({ x: P.OAK.x, z: P.OAK.z, r: P.OAK.r });
const FLY_AT = Object.freeze([[-9.5, 1.9, 13.6], [0, 1.2, 17], [9, 3.3, 3.8], [-5, 0.9, 22]]);
const LANTERNS = Object.freeze([{ li: 0, p: 0.28, off: 0.55 }, { li: 1, p: 0.75, off: -0.55 }, { li: 0, p: 0.72, off: -0.55 }, { li: 1, p: 0.25, off: 0.55 }]); // the first two all year, the last two join in autumn
// What each part of the day does, in each season: [kind, r, g, b] (kind 0 dew/frost glints on the rails, 1 a pair of butterflies, 2 a slow drift, 3 quiet twinkles); parts: dawn, day, dusk, night.
export const EVENTS = Object.freeze([
  [[0, 0.8, 0.95, 1], [1, 1, 0.95, 0.55], [2, 1, 0.75, 0.82], [3, 0.95, 0.85, 0.95]],
  [[0, 0.85, 0.95, 0.85], [1, 0.45, 0.85, 0.85], [2, 1, 0.88, 0.5], [3, 0.7, 1, 0.55]],
  [[0, 1, 0.85, 0.6], [2, 0.82, 0.5, 0.2], [2, 1, 0.55, 0.2], [3, 1, 0.85, 0.55]],
  [[0, 0.95, 0.98, 1], [2, 1, 1, 1], [2, 1, 0.8, 0.4], [3, 0.7, 0.85, 1]],
]);
export const partOf = (/** @type {Record<string, number>} */ rh) => { let b = 0; const v = [rh.dawn, rh.noon, rh.gold, rh.night]; for (let i = 1; i < 4; i++) if (v[i] > v[b]) b = i; return b; };
export const dominantOf = (/** @type {number[]} */ w) => { let b = 0; for (let i = 1; i < 4; i++) if (w[i] > w[b]) b = i; return b; };
// ---- the tea party (pass 12): where it is and its little dots (pure numbers; the fourth Points draws them) -----------------------------------------
const FAR = D('far');
export const TEA = Object.freeze({ x: FAR.x + 1.0, z: FAR.z - 0.7, y: FAR.y }); // on the far platform, east of the stairs' line, clear of the rope bridge's end
/** where the party's pieces stand: the table (with its kettle and cups) in the middle, three cat-sized chairs round it, two hanging lanterns above and a ring of little bulbs. Pure numbers. */
export function teaPlan() {
  const ring = (/** @type {number} */ r, /** @type {number} */ a0, /** @type {number} */ k) => ({ x: TEA.x + Math.cos(a0 + k * 2.094) * r, z: TEA.z + Math.sin(a0 + k * 2.094) * r });
  return {
    table: { x: TEA.x, y: TEA.y + 0.4, z: TEA.z, size: 1.35 },
    chairs: [0, 1, 2].map((k) => ({ ...ring(0.72, 0.5, k), y: TEA.y + 0.3, size: 0.84 })),
    lanterns: [-1, 1].map((sg) => ({ x: TEA.x + sg * 0.62, y: TEA.y + 1.2, z: TEA.z + sg * 0.2 })),
    bulbs: Array.from({ length: 6 }, (_, i) => ({ x: TEA.x + Math.cos((i / 6) * TAU) * 0.95, y: TEA.y + 0.95 + 0.06 * Math.sin(i * 2), z: TEA.z + Math.sin((i / 6) * TAU) * 0.95 })),
    kettleSpout: { x: TEA.x + 0.12, y: TEA.y + 0.66, z: TEA.z + 0.02 },
  };
}
const TEA_PLAN = teaPlan();
const TREES = Object.freeze([{ x: P.OAK.x, z: P.OAK.z, r: P.OAK.r }, ...P.FRIEND_TREES.map(([x, z, r]) => ({ x, z, r }))]); // a squirrel may pop up at the foot of any of these
const onWood = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { // she stands on a deck or a bridge (never the ground)
  if (!Number.isFinite(y)) return false;
  for (const k of P.DECKS) if (Math.abs(x - k.x) < k.w / 2 && Math.abs(z - k.z) < k.d / 2 && Math.abs(y - k.y) < 0.8) return true;
  const q = { p: 0, d: 0, y: 0 }; for (let li = 0; li < LINES.length; li++) { bridgeParam(li, x, z, q); if (q.d < 0.9 && Math.abs(y - q.y) < 1.2) return true; }
  return false;
};
// the two paintings (canvas, drawn once on the rare walks that have the party): a table with a cream-and-rose cloth, a copper kettle and two cups; a small chair, seen from the front
function paintTable(/** @type {CanvasRenderingContext2D} */ g) {
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#7a4f2c'; g.beginPath(); g.moveTo(54, 84); g.lineTo(74, 84); g.lineTo(82, 122); g.lineTo(46, 122); g.closePath(); g.fill(); // the foot
  g.fillStyle = '#f6ead0'; g.beginPath(); g.ellipse(64, 80, 54, 12, 0, 0, TAU); g.fill(); // the cloth
  g.fillStyle = '#e88aa0'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(14 + i * 12, 86, 6, 0, Math.PI); g.fill(); } // its scalloped edge
  g.fillStyle = '#c9803c'; g.beginPath(); g.ellipse(64, 56, 17, 15, 0, 0, TAU); g.fill(); g.fillStyle = '#a8642a'; g.fillRect(48, 66, 32, 5); // the kettle
  g.fillStyle = '#dca058'; g.beginPath(); g.ellipse(64, 41, 8, 4, 0, 0, TAU); g.fill(); g.fillRect(62, 34, 4, 6); // lid and knob
  g.strokeStyle = '#c9803c'; g.lineWidth = 5; g.beginPath(); g.moveTo(80, 52); g.lineTo(96, 40); g.stroke(); // spout
  g.strokeStyle = '#6a3f20'; g.lineWidth = 4; g.beginPath(); g.arc(46, 56, 10, Math.PI * 0.6, Math.PI * 1.45); g.stroke(); // handle
  for (const x of [26, 104]) { g.fillStyle = '#fbfbff'; g.beginPath(); g.ellipse(x, 74, 9, 7, 0, 0, Math.PI); g.fill(); g.fillRect(x - 9, 66, 18, 8); g.fillStyle = '#9ab8e8'; g.fillRect(x - 9, 66, 18, 3); } // two tiny cups
}
function paintNest(/** @type {CanvasRenderingContext2D} */ g) {
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#7a4a24'; g.beginPath(); g.ellipse(64, 92, 54, 26, 0, 0, TAU); g.fill(); // the cup of twigs, back
  for (const [x, y, r, c] of /** @type {[number, number, number, string][]} */ ([[44, 82, 17, '#ffd648'], [84, 82, 17, '#ffd648'], [44, 60, 14, '#ffe680'], [84, 60, 14, '#ffe680']])) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } // two chicks: body and head
  g.fillStyle = '#2a1a10'; for (const x of [38, 50, 78, 90]) { g.beginPath(); g.arc(x, 58, 2.6, 0, TAU); g.fill(); } // eyes
  g.fillStyle = '#8f5a2c'; g.beginPath(); g.ellipse(64, 100, 56, 20, 0, 0, Math.PI); g.fill(); // the cup's front rim
  g.strokeStyle = '#5a3418'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(14 + i * 16, 96); g.lineTo(22 + i * 16, 114); g.stroke(); } // twigs
}
function paintFolk(/** @type {CanvasRenderingContext2D} */ g) { // a villager (pass 14): a ginger cat in a blue coat and a cream apron, outlined so it reads against pale walls; vertex colours tint it a little (the kids are pink and green)
  g.clearRect(0, 0, 128, 128); g.lineJoin = 'round'; g.strokeStyle = '#3a2418'; g.lineWidth = 3.5;
  const blob = (/** @type {() => void} */ fn, /** @type {string} */ fill) => { g.beginPath(); fn(); g.fillStyle = fill; g.fill(); g.stroke(); };
  g.beginPath(); g.lineWidth = 8; g.strokeStyle = '#e59a50'; g.moveTo(88, 112); g.quadraticCurveTo(116, 108, 108, 80); g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#3a2418'; // the tail
  blob(() => g.ellipse(64, 94, 29, 33, 0, 0, TAU), '#4f86d6'); // the coat
  blob(() => g.ellipse(64, 102, 15, 22, 0, 0, TAU), '#fff4de'); // the apron
  blob(() => g.ellipse(33, 94, 8, 18, 0.1, 0, TAU), '#4f86d6'); blob(() => g.ellipse(95, 94, 8, 18, -0.1, 0, TAU), '#4f86d6'); // the arms
  blob(() => g.ellipse(32, 113, 7, 6, 0, 0, TAU), '#f2ad61'); blob(() => g.ellipse(96, 113, 7, 6, 0, 0, TAU), '#f2ad61'); // paws
  blob(() => g.ellipse(50, 125, 10, 5, 0, 0, TAU), '#f2ad61'); blob(() => g.ellipse(78, 125, 10, 5, 0, 0, TAU), '#f2ad61'); // feet
  blob(() => { g.moveTo(40, 36); g.lineTo(44, 8); g.lineTo(62, 22); g.closePath(); }, '#f2ad61'); blob(() => { g.moveTo(88, 36); g.lineTo(84, 8); g.lineTo(66, 22); g.closePath(); }, '#f2ad61'); // ears
  blob(() => g.arc(64, 46, 26, 0, TAU), '#f2ad61'); // the head
  g.fillStyle = '#e58a8a'; g.beginPath(); g.moveTo(46, 28); g.lineTo(47, 16); g.lineTo(56, 24); g.fill(); g.beginPath(); g.moveTo(82, 28); g.lineTo(81, 16); g.lineTo(72, 24); g.fill(); // inner ears
  g.fillStyle = '#fff0d6'; g.beginPath(); g.ellipse(64, 57, 12, 8, 0, 0, TAU); g.fill(); // the muzzle
  g.fillStyle = '#2a1a14'; g.beginPath(); g.ellipse(54, 44, 3.2, 4.6, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(74, 44, 3.2, 4.6, 0, 0, TAU); g.fill(); // eyes
  g.fillStyle = '#c0607a'; g.beginPath(); g.moveTo(61, 52); g.lineTo(67, 52); g.lineTo(64, 56); g.fill(); // the nose
  g.strokeStyle = '#d8822f'; g.lineWidth = 3; for (const x of [58, 64, 70]) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x, 29); g.stroke(); } // forehead stripes
}
function paintArt(/** @type {CanvasRenderingContext2D} */ g) { // pass 18: one atlas of twelve 128 px cells (the nook's painted lives): 0 flying squirrel, 1 butterfly open, 2 butterfly folded, 3 hummingbird, 4 caterpillar arched, 5 caterpillar flat, 6 straw hive, 7 bee, 8 jay, 9 envelope, 10 hedgehog walking, 11 hedgehog curled; pass 20: 12 jar by day, 13 jar lit with fireflies, 14 squirrel upright with an acorn, 15 squirrel digging, 16 snail, 17 earth mound; pass 21: 18 dragonfly, 19 tree frog sitting, 20 tree frog with its throat swollen; pass 22: 21 pale moth, wings spread; pass 24: 25 a chickadee, 26 two mice at a stump table with acorn-cap cups, 27 a leaf (pale, tinted by its point), 28 the leaf turned edge-on; pass 25: 29 a cocoa mug with marshmallows on a ledge, 30 a dewy spiderweb, 31 a hooded night walker holding a lantern; pass 26 (row two): 32 a hawk's shadow, 33 and 34 a berry bush (summer, autumn), 35 a twig nest; pass 27: 37 tandem dragonflies, 38 an owlet, 39 the owlet with wings spread; pass 29: 43 a snowflake, 44 a glowing toadstool; pass 30: 45 a rabbit sitting up, 46 nibbling, 47 mid-leap; pass 28: 40 a far hot-air balloon, 41 and 42 a cardinal (perched, wings up), 36 a bluebird with a twig; pass 23: 22 and 23 a pinwheel on a stake (two turns, a half-step apart), 24 a woodpecker chick in its hole with its beak wide
  g.clearRect(0, 0, 4096, 256); g.lineJoin = 'round'; g.lineCap = 'round';
  const at = (/** @type {number} */ c, /** @type {() => void} */ fn) => { g.save(); g.translate((c % 32) * 128, (c >> 5) * 128); fn(); g.restore(); };
  const dot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {string} */ c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const eli = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rot, /** @type {string} */ c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
  const ln = (/** @type {string} */ c, /** @type {number} */ w, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ x2, /** @type {number} */ y2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); };
  const blob = (/** @type {() => void} */ fn, /** @type {string} */ fill, line = '#3a2418', w = 3) => { g.beginPath(); fn(); g.fillStyle = fill; g.fill(); g.lineWidth = w; g.strokeStyle = line; g.stroke(); };
  at(0, () => { // seen from below and a little ahead: the membrane out like a kite, four paws, a round head with huge dark eyes, a long flat tail trailing down
    for (const sd of [-1, 1]) { const X = (/** @type {number} */ x) => 64 + sd * (64 - x); // mirror helper: x given for the left side
      blob(() => { g.moveTo(X(52), 52); g.lineTo(X(5), 34); g.quadraticCurveTo(X(2), 72, X(24), 96); g.lineTo(X(52), 92); g.closePath(); }, '#d9c3a0'); // the membrane
      g.strokeStyle = '#b9a07c'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(50), 60); g.lineTo(X(12), 48); g.moveTo(X(50), 80); g.lineTo(X(24), 88); g.stroke(); // its folds
      blob(() => g.ellipse(X(8), 34, 7, 6, 0, 0, TAU), '#8a6a4c'); blob(() => g.ellipse(X(26), 98, 8, 6, 0, 0, TAU), '#8a6a4c'); } // the four paws
    blob(() => { g.moveTo(52, 90); g.quadraticCurveTo(40, 112, 54, 126); g.lineTo(74, 126); g.quadraticCurveTo(88, 112, 76, 90); g.closePath(); }, '#8f7456'); // the flat feathery tail
    ln('#c4aa86', 2.5, 64, 96, 64, 122);
    blob(() => g.ellipse(64, 72, 15, 24, 0, 0, TAU), '#b8946c'); blob(() => g.ellipse(64, 78, 9, 16, 0, 0, TAU), '#f2e4cc', '#b8946c', 1.5); // the body and its pale belly
    blob(() => g.arc(64, 38, 16, 0, TAU), '#c9a77e'); blob(() => g.arc(51, 26, 6, 0, TAU), '#c9a77e'); blob(() => g.arc(77, 26, 6, 0, TAU), '#c9a77e'); // the head and two round ears
    g.fillStyle = '#e6a0a0'; g.beginPath(); g.arc(51, 26, 2.6, 0, TAU); g.arc(77, 26, 2.6, 0, TAU); g.fill();
    g.fillStyle = '#1c1210'; g.beginPath(); g.ellipse(57, 38, 5, 6.4, 0, 0, TAU); g.ellipse(71, 38, 5, 6.4, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(58.5, 36, 1.8, 0, TAU); g.arc(72.5, 36, 1.8, 0, TAU); g.fill(); // big dark eyes
    eli(64, 46, 2.4, 1.8, 0, '#d27f86'); });
  at(1, () => { for (const sd of [-1, 1]) { const X = (/** @type {number} */ x) => 64 + sd * x; // wings open: two orange upper, two smaller lower, dark edge, pale spots
      blob(() => { g.moveTo(64, 62); g.quadraticCurveTo(X(46), 8, X(42), 36); g.quadraticCurveTo(X(40), 56, 64, 66); g.closePath(); }, '#f08a24', '#2a1608', 2.5);
      blob(() => { g.moveTo(64, 66); g.quadraticCurveTo(X(40), 62, X(34), 84); g.quadraticCurveTo(X(24), 100, 64, 74); g.closePath(); }, '#f7b03a', '#2a1608', 2.5);
      g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(X(30), 30, 3, 0, TAU); g.arc(X(25), 84, 2.4, 0, TAU); g.fill(); }
    blob(() => g.ellipse(64, 66, 3, 15, 0, 0, TAU), '#2a1608', '#2a1608', 1); g.strokeStyle = '#2a1608'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(63, 50); g.lineTo(55, 40); g.moveTo(65, 50); g.lineTo(73, 40); g.stroke(); }); // the body and feelers
  at(2, () => { blob(() => g.ellipse(58, 62, 9, 24, -0.15, 0, TAU), '#f08a24', '#2a1608', 2.5); blob(() => g.ellipse(69, 66, 7, 19, 0.2, 0, TAU), '#f7b03a', '#2a1608', 2.5); // wings folded up: two narrow ones
    dot(58, 52, 2.4, '#fff6dc'); blob(() => g.ellipse(64, 70, 2.6, 13, 0, 0, TAU), '#2a1608', '#2a1608', 1); });
  at(3, () => { // a hummingbird from the side, facing left: a green back, a ruby throat, a long thin beak, and a pale blur of wing
    eli(74, 40, 30, 11, -0.9, 'rgba(210,240,230,0.7)'); g.beginPath(); g.ellipse(84, 44, 26, 9, -0.35, 0, TAU); g.fill(); // the wing blur
    blob(() => { g.moveTo(88, 62); g.lineTo(112, 84); g.lineTo(98, 88); g.lineTo(82, 74); g.closePath(); }, '#1f8a6a'); // the tail
    blob(() => g.ellipse(76, 66, 20, 12, 0.4, 0, TAU), '#2fb584'); blob(() => g.arc(52, 58, 11, 0, TAU), '#2fb584'); // the body and the head
    eli(56, 66, 7, 5, 0.3, '#d82a44'); // the ruby throat
    ln('#2a1a14', 2.4, 42, 56, 8, 50); dot(49, 55, 2.2, '#10100e'); }); // beak and eye
  const seg = (/** @type {number[]} */ xs, /** @type {number[]} */ ys, /** @type {number[]} */ rs, /** @type {string} */ fill) => { for (let i = xs.length - 1; i >= 0; i--) blob(() => g.arc(xs[i], ys[i], rs[i], 0, TAU), i === 0 ? '#e3b13a' : fill, '#24401a', 2.2); };
  at(4, () => { seg([42, 52, 63, 74, 85], [70, 54, 48, 54, 70], [9, 9, 9, 9, 9], '#7fcf4a'); dot(39, 67, 1.8, '#1a1a14'); ln('#24401a', 1.6, 40, 61, 35, 54); }); // arched
  at(5, () => { seg([32, 44, 56, 68, 80, 92], [66, 66, 66, 66, 66, 66], [9, 9, 9, 9, 9, 8], '#7fcf4a'); dot(29, 63, 1.8, '#1a1a14'); ln('#24401a', 1.6, 31, 58, 26, 51); }); // stretched flat
  at(6, () => { ln('#6a4a2a', 3, 64, 4, 64, 24); // a straw skep hanging by a cord: four bands, a dark door
    const band = (/** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ c) => blob(() => g.ellipse(64, y, w, h, 0, 0, TAU), c, '#7a5418', 2.5);
    band(98, 36, 13, '#d9a43c'); band(80, 33, 14, '#e2b04a'); band(62, 28, 14, '#d9a43c'); band(44, 21, 13, '#e6b958'); band(30, 11, 8, '#d9a43c');
    g.strokeStyle = '#a97a22'; g.lineWidth = 2; for (const y of [71, 89]) { g.beginPath(); g.moveTo(64 - 31, y); g.quadraticCurveTo(64, y + 9, 64 + 31, y); g.stroke(); }
    eli(64, 96, 8, 6, 0, '#2a1608'); });
  at(7, () => { g.fillStyle = 'rgba(230,245,255,0.85)'; g.strokeStyle = '#7a8a9a'; g.lineWidth = 1.5; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(64 + sd * 8, 50, 8, 14, sd * 0.5, 0, TAU); g.fill(); g.stroke(); }
    blob(() => g.ellipse(64, 70, 15, 11, 0, 0, TAU), '#f2c230', '#2a1608', 2.5); g.fillStyle = '#2a1608'; for (const x of [58, 67]) g.fillRect(x, 60, 4, 20); // a round striped bee, wings up
    blob(() => g.arc(46, 70, 7, 0, TAU), '#2a1608', '#2a1608', 1); g.beginPath(); g.moveTo(79, 70); g.lineTo(86, 70); g.stroke(); });
  at(8, () => { blob(() => { g.moveTo(92, 66); g.lineTo(122, 84); g.lineTo(116, 92); g.lineTo(88, 78); g.closePath(); }, '#2a5aa6'); // a blue jay from the side, facing left, a letter in its beak
    blob(() => g.ellipse(76, 66, 24, 14, -0.2, 0, TAU), '#4a8ae0'); blob(() => g.ellipse(70, 74, 15, 7, -0.2, 0, TAU), '#f4f0e8', '#4a8ae0', 1.5);
    blob(() => g.ellipse(84, 46, 9, 24, 0.7, 0, TAU), '#2a5aa6'); ln('#f4f0e8', 2, 80, 36, 92, 52); // the raised wing, one pale bar
    blob(() => g.arc(50, 54, 12, 0, TAU), '#4a8ae0'); blob(() => { g.moveTo(52, 44); g.lineTo(60, 26); g.lineTo(62, 46); g.closePath(); }, '#2a5aa6'); // the head and its crest
    g.strokeStyle = '#1a1a1e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(40, 62); g.quadraticCurveTo(52, 70, 62, 64); g.stroke(); dot(47, 51, 2.4, '#10100e'); // the necklace and the eye
    blob(() => { g.moveTo(40, 54); g.lineTo(26, 58); g.lineTo(40, 60); g.closePath(); }, '#1a1a1e', '#1a1a1e', 1); }); // the beak (the letter in it is the next cell, a separate point)
  at(9, () => { blob(() => g.rect(40, 50, 48, 30), '#fffaf0', '#8a7a5a', 2.5); g.strokeStyle = '#8a7a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 50); g.lineTo(64, 68); g.lineTo(88, 50); g.stroke();
    dot(64, 66, 4, '#d8584a'); });
  const hog = (/** @type {boolean} */ curl) => { const spines = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ n, /** @type {number} */ len, /** @type {string} */ c) => { g.strokeStyle = c; g.lineWidth = 2.4; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const x = cx + rx * Math.cos(a); const y = cy + ry * Math.sin(a); g.beginPath(); g.moveTo(x, y); g.lineTo(x + len * Math.cos(a), y + len * Math.sin(a)); g.stroke(); } };
    if (curl) { spines(64, 70, 26, 24, 0, TAU, 26, 11, '#3a2818'); blob(() => g.ellipse(64, 70, 28, 25, 0, 0, TAU), '#6e4e30', '#3a2818', 2.5); spines(64, 70, 18, 16, 0, TAU, 14, 8, '#a8845c'); blob(() => g.ellipse(52, 84, 8, 5, 0, 0, TAU), '#e0c090', '#3a2818', 1.8); return; }
    spines(70, 66, 26, 22, Math.PI, TAU, 24, 11, '#3a2818'); blob(() => g.ellipse(70, 70, 29, 22, 0, Math.PI, TAU + 0.2), '#6e4e30', '#3a2818', 2.5); spines(70, 70, 17, 14, Math.PI, TAU, 12, 8, '#a8845c');
    blob(() => { g.moveTo(44, 72); g.quadraticCurveTo(28, 78, 14, 86); g.lineTo(46, 90); g.closePath(); }, '#e0c090', '#3a2818', 2.2); g.fillStyle = '#1a1210'; g.beginPath(); g.arc(14, 85, 3, 0, TAU); g.arc(33, 78, 2, 0, TAU); g.fill(); // snout, nose and eye
    for (const x of [50, 82]) blob(() => g.ellipse(x, 91, 7, 4, 0, 0, TAU), '#e0c090', '#3a2818', 1.8); };
  at(10, () => hog(false)); at(11, () => hog(true));
  const jar = (/** @type {boolean} */ lit) => { ln('#6a4a2a', 2.5, 64, 2, 64, 40); // a jam jar hung by a cord from the rail
    blob(() => g.roundRect(46, 46, 36, 46, 8), lit ? 'rgba(244,250,130,0.92)' : 'rgba(196,224,226,0.5)', '#5a6a6a', 2.2); blob(() => g.rect(48, 38, 32, 9), '#b8873a', '#5a3c18', 2);
    for (const [x, y] of [[56, 62], [70, 56], [62, 76], [73, 80], [54, 84]]) { if (lit) { dot(x, y, 5.5, 'rgba(190,230,40,0.75)'); } dot(x, y, lit ? 2.8 : 1.6, lit ? '#fffbc0' : '#2a3a28'); } };
  at(12, () => jar(false)); at(13, () => jar(true));
  at(14, () => { g.strokeStyle = '#3a2418'; blob(() => g.ellipse(100, 70, 12, 30, 0.35, 0, TAU), '#c47a42'); // squirrel upright, facing left, an acorn in its paws: the big curled tail behind
    blob(() => g.ellipse(76, 80, 18, 24, -0.15, 0, TAU), '#b0683a'); blob(() => g.ellipse(70, 84, 10, 16, -0.15, 0, TAU), '#ecd2a6', '#b0683a', 1.5);
    blob(() => g.arc(60, 50, 13, 0, TAU), '#b0683a'); blob(() => { g.moveTo(62, 40); g.lineTo(70, 28); g.lineTo(72, 42); g.closePath(); }, '#8a4a28');
    dot(55, 48, 2.4, '#10100e'); g.beginPath(); g.arc(48, 55, 2, 0, TAU); g.fill();
    blob(() => g.ellipse(52, 72, 6, 7, 0.3, 0, TAU), '#9a6a2a', '#3a2418', 1.8); blob(() => g.ellipse(52, 66, 6.5, 3.5, 0, Math.PI, TAU), '#6a4a22', '#3a2418', 1.4); });
  at(15, () => { blob(() => g.ellipse(100, 58, 11, 30, -0.4, 0, TAU), '#c47a42', '#3a2418', 3); // squirrel crouched, head down, paws digging: the tail an arch above
    blob(() => g.ellipse(78, 78, 24, 15, -0.2, 0, TAU), '#b0683a', '#3a2418', 3); blob(() => g.arc(50, 90, 12, 0, TAU), '#b0683a', '#3a2418', 3); blob(() => { g.moveTo(52, 80); g.lineTo(56, 68); g.lineTo(62, 82); g.closePath(); }, '#8a4a28', '#3a2418', 2);
    dot(46, 88, 2.2, '#10100e'); g.strokeStyle = '#3a2418'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 100); g.lineTo(30, 106); g.moveTo(46, 102); g.lineTo(38, 110); g.stroke();
    g.fillStyle = '#6a4a2c'; for (const [x, y] of [[26, 100], [20, 94], [30, 92], [16, 104]]) { g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); } });
  at(16, () => { blob(() => { g.moveTo(22, 84); g.quadraticCurveTo(48, 70, 84, 84); g.quadraticCurveTo(100, 90, 98, 96); g.lineTo(22, 96); g.closePath(); }, '#cdbb98', '#6a5a3e', 2.2); // a snail, facing left: a soft body, two eye stalks and a spiral shell
    g.strokeStyle = '#6a5a3e'; g.lineWidth = 2; g.beginPath(); g.moveTo(26, 82); g.lineTo(22, 68); g.moveTo(32, 80); g.lineTo(34, 66); g.stroke(); g.fillStyle = '#1a1410'; for (const [x, y] of [[22, 66], [34, 64]]) { g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
    blob(() => g.arc(64, 68, 22, 0, TAU), '#d99a52', '#6a3e1a', 2.5); g.strokeStyle = '#8a5a2a'; g.lineWidth = 2.5; g.beginPath(); for (let a = 0; a < 11; a += 0.25) { const r = 3 + a * 1.7; g.lineTo(64 + r * Math.cos(a), 68 + r * Math.sin(a)); } g.stroke(); });
  at(17, () => { blob(() => { g.moveTo(34, 92); g.quadraticCurveTo(64, 56, 94, 92); g.closePath(); }, '#7a5232', '#4a3018', 2.4); g.fillStyle = '#9a6e46'; for (const [x, y] of [[54, 84], [70, 80], [78, 88]]) { g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill(); }
    blob(() => { g.moveTo(60, 74); g.quadraticCurveTo(68, 64, 76, 70); g.quadraticCurveTo(70, 78, 60, 74); }, '#c88a2e', '#7a4a14', 1.5); });
  at(18, () => { g.save(); g.translate(64, 64); // a dragonfly seen from the side, facing left: a long jointed body, a round head with big eyes, four glassy wings fanned up and down
    const wing = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ rot) => blob(() => g.ellipse(x, y, 30, 8, rot, 0, TAU), 'rgba(214,236,246,0.62)', '#4a6a7a', 1.8);
    wing(2, -14, -0.35); wing(18, -15, -0.18); wing(4, 14, 0.35); wing(20, 15, 0.18);
    ln('#1e6a9a', 7, -30, 0, 52, 2); g.strokeStyle = '#142a40'; g.lineWidth = 2.5; for (let x = -10; x < 50; x += 12) { g.beginPath(); g.moveTo(x, -3); g.lineTo(x, 5); g.stroke(); }
    blob(() => g.arc(-34, 0, 9, 0, TAU), '#2a9a8a', '#14403a', 2.2); dot(-38, -3, 4, '#1a2a30'); dot(-39, -4, 1.3, '#e8f6ff'); g.restore(); });
  const frog = (/** @type {boolean} */ puff) => { g.strokeStyle = '#2a4a1c'; blob(() => g.ellipse(84, 98, 20, 11, -0.4, 0, TAU), '#5e9a34', '#2a4a1c', 2.5); // a tree frog sitting, facing left: folded thigh, plump body, big head, gold-ringed eyes
    blob(() => g.ellipse(68, 86, 26, 20, 0, 0, TAU), '#6fae3c', '#2a4a1c', 2.5); blob(() => g.ellipse(70, 92, 15, 11, 0, 0, TAU), '#e8e4b8', '#8a8a5a', 1.5);
    blob(() => g.ellipse(42, 78, 17, 13, 0, 0, TAU), '#78b844', '#2a4a1c', 2.5);
    for (const [x, y] of [[36, 63], [49, 62]]) { blob(() => g.arc(x, y, 7, 0, TAU), '#d8a830', '#2a4a1c', 2); dot(x - 1, y, 3.2, '#10100e'); }
    if (puff) blob(() => g.ellipse(32, 92, 10, 9, 0, 0, TAU), '#f4e8c0', '#9a8a5a', 1.8); g.strokeStyle = '#2a4a1c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(28, 78); g.quadraticCurveTo(36, 83, 46, 80); g.stroke();
    g.strokeStyle = '#4e8a2c'; g.lineWidth = 5; g.beginPath(); g.moveTo(52, 100); g.lineTo(44, 108); g.moveTo(94, 108); g.lineTo(104, 112); g.stroke(); g.fillStyle = '#c8e070'; for (const [x, y] of [[42, 109], [47, 110], [106, 113], [100, 113]]) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } };
  const pin = (/** @type {number} */ rot) => { g.save(); g.translate(64, 46); ln('#7a5a34', 6, 0, 0, 0, 80); g.rotate(rot); const col = ['#e8483a', '#f2c83a', '#3a7ad8', '#f4f0e0']; for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); blob(() => { g.moveTo(0, 0); g.lineTo(32, -2); g.quadraticCurveTo(34, 26, 4, 28); g.closePath(); }, col[i], '#4a3018', 2); g.restore(); } g.restore(); dot(64, 46, 4.5, '#7a5a34'); }; // pass 23: a pinwheel on its stake
  at(19, () => frog(false)); at(20, () => frog(true));
  at(21, () => { for (const m of [-1, 1]) { blob(() => { g.moveTo(64, 62); g.quadraticCurveTo(64 + m * 44, 22, 64 + m * 48, 56); g.quadraticCurveTo(64 + m * 40, 72, 64, 66); }, '#e8e0cc', '#6a5a44', 2); blob(() => { g.moveTo(64, 68); g.quadraticCurveTo(64 + m * 34, 62, 64 + m * 34, 90); g.quadraticCurveTo(64 + m * 14, 86, 64, 72); }, '#d4c8ac', '#6a5a44', 2); dot(64 + m * 30, 48, 4.5, '#8a6a44'); g.strokeStyle = '#6a5a44'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 54); g.quadraticCurveTo(64 + m * 8, 36, 64 + m * 16, 34); g.stroke(); }
    blob(() => g.ellipse(64, 70, 5, 16, 0, 0, TAU), '#b8a888', '#5a4a34', 2); });
  at(22, () => pin(0)); at(23, () => pin(Math.PI / 4));
  at(24, () => { g.translate(64, 64); g.scale(1.4, 1.4); g.translate(-64, -80); blob(() => g.ellipse(64, 84, 30, 36, 0, 0, TAU), '#2a1a0e', '#7a5a38', 4); blob(() => g.ellipse(64, 78, 21, 20, 0, 0, TAU), '#e6d8a0', '#6a5a34', 2.2); // a woodpecker chick in a round hole: a downy head, a red tuft, shut eyes, a big open beak
    blob(() => { g.moveTo(52, 60); g.lineTo(64, 48); g.lineTo(76, 60); g.closePath(); }, '#d63a2a', '#7a1a10', 2); g.strokeStyle = '#3a2a14'; g.lineWidth = 2.4; for (const x of [55, 73]) { g.beginPath(); g.moveTo(x - 4, 74); g.quadraticCurveTo(x, 78, x + 4, 74); g.stroke(); }
    blob(() => { g.moveTo(46, 88); g.lineTo(64, 70); g.lineTo(82, 88); g.closePath(); }, '#e0743a', '#7a3a14', 2); blob(() => { g.moveTo(52, 88); g.lineTo(64, 78); g.lineTo(76, 88); g.closePath(); }, '#f2a0a0', '#a0505a', 1.5); });
  at(25, () => { blob(() => { g.moveTo(80, 70); g.lineTo(112, 92); g.lineTo(106, 98); g.lineTo(76, 82); g.closePath(); }, '#6a6a72', '#2a2a30', 2); // a chickadee seen from the side, facing left: a black cap and bib, a white cheek, a grey back, a buff flank, a short dark beak
    blob(() => g.ellipse(66, 74, 26, 19, 0.15, 0, TAU), '#8c8c96', '#2a2a30', 2.4); blob(() => g.ellipse(62, 82, 17, 10, 0.1, 0, TAU), '#e8c89a', '#a08058', 1.5);
    blob(() => g.arc(44, 58, 15, 0, TAU), '#f4f2ee', '#2a2a30', 2.4); g.fillStyle = '#1a1a1e'; g.beginPath(); g.arc(44, 58, 15, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(44, 55); g.closePath(); g.fill(); g.beginPath(); g.ellipse(46, 71, 8, 6, 0, 0, TAU); g.fill();
    dot(40, 56, 2.4, '#fff'); dot(40, 56, 1.4, '#10100e'); blob(() => { g.moveTo(30, 58); g.lineTo(21, 60); g.lineTo(30, 63); g.closePath(); }, '#2a2a30', '#2a2a30', 1);
    g.strokeStyle = '#a07a3a'; g.lineWidth = 2.4; for (const x of [58, 70]) { g.beginPath(); g.moveTo(x, 90); g.lineTo(x - 2, 104); g.stroke(); } });
  at(26, () => { blob(() => { g.moveTo(52, 98); g.lineTo(76, 98); g.lineTo(80, 118); g.lineTo(48, 118); g.closePath(); }, '#8a6038', '#4a3018', 2.4); blob(() => g.ellipse(64, 98, 30, 8, 0, 0, TAU), '#c89a62', '#4a3018', 2.4); // a stump table with two mice sitting at it and acorn-cap cups of tea
    for (const m of [-1, 1]) { const X = (/** @type {number} */ x) => 64 + m * x; blob(() => g.ellipse(X(46), 94, 11, 16, 0, 0, TAU), '#a6968a', '#4a3a30', 2.2); blob(() => g.ellipse(X(41), 100, 6, 9, 0, 0, TAU), '#e8dccc', '#8a7a6a', 1.2);
      blob(() => g.arc(X(38), 70, 11, 0, TAU), '#b4a498', '#4a3a30', 2.2); blob(() => g.arc(X(46), 60, 6.5, 0, TAU), '#b4a498', '#4a3a30', 2); blob(() => g.arc(X(31), 60, 5.5, 0, TAU), '#b4a498', '#4a3a30', 2); dot(X(46), 60, 3.2, '#e8a0a8'); dot(X(31), 60, 2.8, '#e8a0a8');
      dot(X(33), 69, 1.8, '#10100e'); dot(X(28), 74, 1.8, '#d27f86'); g.strokeStyle = '#4a3a30'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(28), 74); g.lineTo(X(17), 72); g.stroke();
      g.strokeStyle = '#d8a8a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(52), 100); g.quadraticCurveTo(X(60), 110, X(68), 104); g.stroke(); } // (the tails)
    for (const x of [44, 84]) { blob(() => { g.moveTo(x - 10, 88); g.quadraticCurveTo(x, 104, x + 10, 88); g.closePath(); }, '#9a6a34', '#4a3018', 2); blob(() => g.ellipse(x, 88, 10, 3.2, 0, 0, TAU), '#e8d4a0', '#7a5a2a', 1.6); } // the acorn caps and their tea
  });
  at(27, () => { g.translate(64, 64); g.rotate(-0.5); blob(() => { g.moveTo(0, -40); g.quadraticCurveTo(26, -22, 24, 6); g.quadraticCurveTo(18, 30, 0, 38); g.quadraticCurveTo(-18, 30, -24, 6); g.quadraticCurveTo(-26, -22, 0, -40); }, '#f6ecd4', '#a08058', 2.4); // a leaf, pale so the point's colour tints it: veins and a stalk
    g.strokeStyle = '#b89868'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -34); g.lineTo(0, 42); for (const y of [-16, -2, 12, 24]) { g.moveTo(0, y); g.lineTo(-13, y - 8); g.moveTo(0, y); g.lineTo(13, y - 8); } g.stroke(); });
  at(28, () => { g.translate(64, 64); g.rotate(0.9); blob(() => { g.moveTo(0, -36); g.quadraticCurveTo(7, -14, 6, 8); g.quadraticCurveTo(4, 26, 0, 34); g.quadraticCurveTo(-4, 26, -6, 8); g.quadraticCurveTo(-7, -14, 0, -36); }, '#e8d6b0', '#a08058', 2.2); }); // the leaf turned edge-on
  at(29, () => { blob(() => { g.rect(14, 100, 100, 12); }, '#a07a4a', '#4a3018', 2.4); blob(() => { g.moveTo(40, 58); g.lineTo(84, 58); g.lineTo(80, 100); g.lineTo(44, 100); g.closePath(); }, '#d8584a', '#5a2018', 2.6); // a cocoa mug on the hut's ledge: red mug, a handle, a brown top with two marshmallows
    g.strokeStyle = '#5a2018'; g.lineWidth = 6; g.beginPath(); g.arc(88, 78, 12, -1.4, 1.4); g.stroke(); g.strokeStyle = '#d8584a'; g.lineWidth = 3; g.beginPath(); g.arc(88, 78, 12, -1.4, 1.4); g.stroke();
    blob(() => g.ellipse(62, 58, 22, 6, 0, 0, TAU), '#6a3a22', '#3a2010', 2); blob(() => g.ellipse(54, 55, 7, 5, 0, 0, TAU), '#fff6ea', '#a08a74', 1.6); blob(() => g.ellipse(70, 56, 6, 4.5, 0, 0, TAU), '#fff6ea', '#a08a74', 1.6);
    dot(54, 80, 4, '#fff0e0'); dot(66, 84, 3, '#fff0e0'); });
  at(30, () => { const C = [64, 62]; const pt = (/** @type {number} */ a, /** @type {number} */ r) => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r * 0.9]; const web = (/** @type {string} */ col, /** @type {number} */ w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let k = 0; k < 9; k++) { const q = pt(k * TAU / 9 + 0.2, 52); g.moveTo(C[0], C[1]); g.lineTo(q[0], q[1]); }
      for (const r of [14, 26, 38, 50]) for (let k = 0; k <= 9; k++) { const q = pt(k * TAU / 9 + 0.2, r * (1 - 0.04 * (k % 2))); if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.stroke(); }; // a dewy orb web: spokes and rings, a dark underlay for bright backgrounds, then silver, then beads of dew
    web('rgba(70,78,96,0.6)', 5); web('#eef2fa', 2.6); g.strokeStyle = '#8a94a8'; g.lineWidth = 2; g.beginPath(); g.moveTo(C[0], C[1]); g.lineTo(14, 6); g.moveTo(C[0], C[1]); g.lineTo(118, 10); g.stroke();
    for (const [a, r] of [[0.2, 26], [1.6, 38], [2.9, 26], [4.1, 50], [5.2, 38], [0.9, 50], [3.6, 14], [5.9, 14]]) { const q = pt(a, r); dot(q[0], q[1], 4.2, '#7a8ca8'); dot(q[0], q[1], 3.2, '#f4f8ff'); dot(q[0] - 1, q[1] - 1, 1.2, '#fff'); } });
  at(31, () => { blob(() => { g.moveTo(64, 12); g.quadraticCurveTo(88, 20, 90, 50); g.lineTo(100, 112); g.lineTo(28, 112); g.lineTo(38, 50); g.quadraticCurveTo(40, 20, 64, 12); g.closePath(); }, '#2e4a5a', '#101c24', 2.8); // a firefly keeper: a hooded night walker in a teal cloak, a pale face, a long arm holding a lantern out
    blob(() => g.ellipse(64, 40, 12, 14, 0, 0, TAU), '#e8d4b8', '#4a3a2a', 2); dot(59, 40, 1.8, '#10100e'); dot(69, 40, 1.8, '#10100e'); g.strokeStyle = '#a0605a'; g.lineWidth = 1.6; g.beginPath(); g.arc(64, 46, 3.5, 0.2, 2.9); g.stroke();
    blob(() => { g.moveTo(40, 100); g.lineTo(64, 90); g.lineTo(88, 100); g.lineTo(88, 108); g.lineTo(40, 108); g.closePath(); }, '#3e6a7a', '#101c24', 2); ln('#101c24', 3.2, 86, 70, 100, 66);
    ln('#4a3a2a', 2, 104, 60, 104, 66); blob(() => { g.rect(97, 66, 14, 18); }, '#ffe08a', '#4a3018', 2.2); dot(104, 75, 4, '#fff8d0');
    blob(() => { g.moveTo(98, 66); g.lineTo(104, 60); g.lineTo(110, 66); g.closePath(); }, '#4a3018', '#2a1a10', 1.4); });
  at(32, () => { g.translate(64, 64); g.scale(1, 0.55); const R = [[0, -24], [10, -18], [26, -14], [60, -6], [56, 2], [46, 0], [44, 8], [34, 6], [30, 14], [16, 12], [10, 40]]; // a hawk's shadow from above, squashed so it lies on the ground: wings out, fanned tail
    for (const [w, a] of [[10, 0.2], [5, 0.35], [0, 1]]) { g.beginPath(); R.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); [...R].reverse().forEach(([x, y]) => g.lineTo(-x, y)); g.closePath(); g.fillStyle = `rgba(20,20,30,${a})`; g.fill(); if (w) { g.strokeStyle = `rgba(20,20,30,${a})`; g.lineWidth = w; g.stroke(); } } });
  for (const [c, ripe] of [[33, 0], [34, 1]]) at(c, () => { for (const [x, y, r] of [[40, 92, 24], [90, 94, 22], [66, 84, 28], [56, 68, 20], [80, 66, 20]]) { dot(x, y, r + 2, '#24501f'); dot(x, y, r, '#3f7a3a'); } for (const [x, y] of [[50, 62], [84, 60], [66, 76]]) dot(x, y, 9, '#58a04c'); // a leafy bush; the berries redden as the year goes (a mix in summer, all deep red in autumn)
    [[44, 86], [60, 70], [74, 92], [88, 74], [52, 100], [70, 62], [96, 92], [36, 76], [80, 82]].forEach(([x, y], i) => { const col = ripe ? (i % 2 ? '#b0182e' : '#7a1840') : ['#c8283a', '#9ad06a', '#e89aa0'][i % 3]; dot(x, y, 6.2, '#3a1018'); dot(x, y, 5, col); dot(x - 1.5, y - 1.6, 1.4, '#ffffffc0'); }); });
  at(35, () => { blob(() => g.ellipse(64, 92, 38, 15, 0, 0, TAU), '#8a6238', '#3a2210', 2.6); blob(() => g.ellipse(64, 87, 26, 8, 0, 0, TAU), '#4a3018', '#2a1a0c', 2); g.strokeStyle = '#5a3c1c'; g.lineWidth = 2.4; // a twig nest with two pale blue eggs
    for (const [a, b, c2, d] of [[22, 96, 46, 84], [106, 96, 84, 82], [30, 88, 62, 104], [96, 90, 70, 106], [40, 80, 84, 80]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); } dot(56, 86, 5, '#9ad0e8'); dot(70, 86, 5, '#a8d8ec'); });
  at(36, () => { blob(() => { g.moveTo(56, 66); g.lineTo(34, 30); g.lineTo(68, 58); g.closePath(); }, '#2a5fb0', '#10244a', 2.4); blob(() => { g.moveTo(40, 76); g.lineTo(14, 86); g.lineTo(40, 82); g.closePath(); }, '#2a5fb0', '#10244a', 2.2); // a bluebird flying in with a twig: wing up, orange breast
    blob(() => g.ellipse(62, 74, 24, 12, -0.15, 0, TAU), '#3a7ad0', '#10244a', 2.6); blob(() => g.ellipse(68, 80, 13, 6, -0.15, 0, TAU), '#e8a468', '#8a5a2a', 1.6); blob(() => g.ellipse(84, 64, 10, 9, 0, 0, TAU), '#3a7ad0', '#10244a', 2.4);
    blob(() => { g.moveTo(92, 62); g.lineTo(103, 65); g.lineTo(92, 69); g.closePath(); }, '#f0b040', '#6a4a10', 1.4); dot(86, 62, 2.2, '#111'); ln('#6a4a22', 3, 98, 67, 122, 58); });
  at(37, () => { // pass 27: two dragonflies in tandem, joined at the tail so their bodies make one heart; four glassy wings across each
    g.strokeStyle = '#1a4a6a'; g.lineWidth = 2; for (const k of [-1, 1]) { g.save(); g.translate(64, 108); g.scale(k, 1); g.fillStyle = 'rgba(200,236,248,0.85)';
      for (const [y, r] of [[-62, 0.35], [-50, -0.3]]) { g.beginPath(); g.ellipse(-26, y, 27, 7, r, 0, TAU); g.fill(); g.stroke(); }
      g.strokeStyle = '#2a8ac0'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-16, -14, -44, -34, -26, -76); g.stroke(); g.strokeStyle = '#1a4a6a'; g.lineWidth = 2; dot(-26, -80, 6.5, '#2a8ac0'); dot(-29, -81, 2, '#f0f8ff'); g.restore(); } });
  for (const [c, wing] of [[38, 0], [39, 1]]) at(c, () => { // an owlet: fluffy body, pale belly, big yellow eyes; the second cell has its wings spread out wide
    if (wing) for (const k of [-1, 1]) blob(() => { g.moveTo(64 + k * 14, 62); g.lineTo(64 + k * 62, 44); g.lineTo(64 + k * 58, 70); g.lineTo(64 + k * 14, 92); }, '#8a6c44', '#3a2810', 2.6);
    blob(() => g.ellipse(64, 78, 28, 32, 0, 0, TAU), '#a8895c', '#3a2810', 2.6); blob(() => g.ellipse(64, 90, 16, 18, 0, 0, TAU), '#ddc9a0', '#6a5230', 1.6); blob(() => g.ellipse(64, 44, 27, 23, 0, 0, TAU), '#b89a6c', '#3a2810', 2.6);
    if (!wing) for (const k of [-1, 1]) blob(() => { g.moveTo(64 + k * 24, 30); g.lineTo(64 + k * 22, 16); g.lineTo(64 + k * 10, 26); }, '#8a6c44', '#3a2810', 2);
    for (const k of [-1, 1]) { dot(64 + k * 12, 46, 11, '#efe4c8'); dot(64 + k * 12, 46, 7.5, '#f0c030'); dot(64 + k * 12, 46, 4, '#111'); }
    blob(() => { g.moveTo(60, 52); g.lineTo(68, 52); g.lineTo(64, 60); }, '#d8a040', '#6a4a10', 1.4); });
  at(40, () => { // pass 28: a far hot-air balloon: a round striped envelope (red, cream, blue gores), ropes, a small wicker basket
    g.strokeStyle = '#4a3a2a'; g.lineWidth = 2; for (const x of [50, 58, 70, 78]) { g.beginPath(); g.moveTo(x, 88); g.lineTo(x < 64 ? 58 : 70, 108); g.stroke(); }
    blob(() => g.rect(56, 108, 16, 12), '#a8743c', '#4a2c10', 2); g.save(); g.beginPath(); g.ellipse(64, 50, 38, 42, 0, 0, TAU); g.clip();
    ['#c0453a', '#f0e2c0', '#3a6aa8', '#f0e2c0', '#c0453a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(26 + i * 15.2, 0, 15.4, 100); }); g.restore(); g.lineWidth = 2.6; g.beginPath(); g.ellipse(64, 50, 38, 42, 0, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(34, 78); g.quadraticCurveTo(64, 94, 94, 78); g.stroke(); });
  for (const [c, up] of [[41, 0], [42, 1]]) at(c, () => { // pass 28: a cardinal (red body, black mask, orange beak, crest); the second cell has its wings raised
    blob(() => { g.moveTo(40, 82); g.lineTo(12, 104); g.lineTo(18, 92); g.lineTo(36, 74); g.closePath(); }, '#b02a2a', '#4a1010', 2.4); if (up) blob(() => { g.moveTo(54, 70); g.lineTo(40, 30); g.lineTo(74, 56); g.closePath(); }, '#a02424', '#4a1010', 2.4);
    blob(() => g.ellipse(64, 78, 28, 22, -0.1, 0, TAU), '#c83a32', '#4a1010', 2.6); if (!up) blob(() => { g.moveTo(44, 78); g.lineTo(24, 90); g.lineTo(58, 90); g.closePath(); }, '#a02424', '#4a1010', 2);
    blob(() => { g.moveTo(74, 48); g.lineTo(82, 34); g.lineTo(88, 52); g.closePath(); }, '#c83a32', '#4a1010', 2); blob(() => g.ellipse(82, 60, 16, 15, 0, 0, TAU), '#d0443a', '#4a1010', 2.6);
    blob(() => g.ellipse(85, 62, 9, 8, 0, 0, TAU), '#2a1414', '#2a1414', 1); blob(() => { g.moveTo(94, 58); g.lineTo(106, 63); g.lineTo(94, 69); g.closePath(); }, '#e8903a', '#6a3a10', 1.6); dot(86, 58, 2.6, '#f4f0e8'); dot(87, 58, 1.4, '#111');
    g.strokeStyle = '#5a4020'; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 98); g.lineTo(60, 112); g.moveTo(72, 98); g.lineTo(72, 112); g.stroke(); });
  at(43, () => { // pass 29: a snowflake, six arms with side branches: a blue-grey ring first, then white over it, so it reads on pale snow and on dark sky
    for (const [w, c] of /** @type {[number, string][]} */ ([[13, '#6f8fb8'], [6, '#f6fbff']])) { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 6; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -50); g.moveTo(0, -26); g.lineTo(-13, -40); g.moveTo(0, -26); g.lineTo(13, -40); g.stroke(); g.restore(); } }
    dot(64, 64, 9, '#f6fbff'); });
  at(44, () => { // pass 29: a glowing toadstool for the fairy ring: a soft cyan halo, a cream stem, a teal dome with pale spots
    const gr = g.createRadialGradient(64, 82, 4, 64, 82, 60); gr.addColorStop(0, 'rgba(120,255,225,0.6)'); gr.addColorStop(1, 'rgba(120,255,225,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    blob(() => g.rect(55, 84, 18, 32), '#f2e8c8', '#6a5a3a', 2.4); blob(() => { g.moveTo(24, 90); g.quadraticCurveTo(64, 14, 104, 90); g.closePath(); }, '#2fb8a8', '#0e4a52', 3);
    for (const [x, y, r] of [[48, 68, 6], [70, 56, 7], [86, 76, 5], [60, 80, 4]]) dot(x, y, r, '#e8fff2'); });
  const bunny = (/** @type {number} */ pose) => { // pass 30: a wild rabbit facing right; a dark rim first so it reads on pale grass and on dark ground. 0 sitting up (ears tall), 1 nibbling (head down), 2 mid-leap (stretched, ears back)
    const R = '#a98d6e'; const L = '#c9b08c'; const E = '#3a2418';
    if (pose === 2) {
      blob(() => g.ellipse(62, 72, 34, 15, -0.12, 0, TAU), R, E, 3); blob(() => g.ellipse(30, 70, 12, 11, 0, 0, TAU), L, E, 2.4); // body, the white-ish tail
      blob(() => g.ellipse(30, 92, 20, 8, -0.6, 0, TAU), R, E, 3); blob(() => g.ellipse(96, 88, 17, 6.5, 0.5, 0, TAU), R, E, 3); blob(() => g.ellipse(18, 104, 8, 5, -0.3, 0, TAU), L, E, 2); blob(() => g.ellipse(110, 98, 6, 4.5, 0.4, 0, TAU), L, E, 2); // hind and fore legs thrown out, with paws
      blob(() => g.ellipse(94, 58, 15, 12, 0, 0, TAU), R, E, 3); blob(() => { g.moveTo(88, 50); g.quadraticCurveTo(64, 28, 50, 36); g.quadraticCurveTo(70, 46, 84, 56); g.closePath(); }, L, E, 2.4); // head, one ear laid back
    } else {
      const hy = pose ? 88 : 56; const hx = pose ? 94 : 86;
      blob(() => g.ellipse(58, 88, 30, 26, 0, 0, TAU), R, E, 3); blob(() => g.ellipse(34, 96, 11, 11, 0, 0, TAU), L, E, 2.4); blob(() => g.ellipse(46, 104, 22, 9, 0, 0, TAU), L, E, 2.4); // body, tail puff, the folded hind foot
      blob(() => g.ellipse(hx - 6, hy + 14, 9, 22, pose ? -0.5 : 0.1, 0, TAU), R, E, 2.4);
      blob(() => g.ellipse(hx, hy, 17, 14, 0, 0, TAU), R, E, 3);
      if (pose) { blob(() => g.ellipse(hx - 14, hy - 8, 7, 18, -1.1, 0, TAU), R, E, 2.6); blob(() => g.ellipse(hx - 10, hy - 14, 5, 12, -1.0, 0, TAU), '#d99aa0', '#d99aa0', 1); }
      else { blob(() => g.ellipse(hx - 8, hy - 26, 7, 22, -0.15, 0, TAU), R, E, 2.6); blob(() => g.ellipse(hx - 8, hy - 26, 3.4, 15, -0.15, 0, TAU), '#d99aa0', '#d99aa0', 1); blob(() => g.ellipse(hx + 4, hy - 24, 6.5, 20, 0.3, 0, TAU), R, E, 2.6); }
      dot(hx + 17, hy + 3, 3.2, '#c0607a'); dot(hx + 6, hy - 3, 3, '#1a1010'); dot(hx + 7, hy - 4, 1, '#fff'); // nose, eye
      blob(() => g.ellipse(hx + 4, hy + 20, 7, 5, 0, 0, TAU), L, E, 2); // a fore paw
    } };
  at(45, () => bunny(0)); at(46, () => bunny(1)); at(47, () => bunny(2));
  const tort = (/** @type {number} */ tuck) => { // pass 31: a little box turtle facing right, a dark rim first so it reads on grass and earth. 48 walking (head out on a neck, four legs down), 49 tucked in (feet under the rim, a dark slit where the head went)
    const E = '#2a1a0c'; const Sk = '#b4bf78'; const Sh = '#7a6230';
    if (!tuck) {
      for (const x of [26, 44, 68, 82]) blob(() => g.ellipse(x, 104, 7, 13, 0, 0, TAU), Sk, E, 2.6); blob(() => g.ellipse(10, 92, 9, 4, 0.3, 0, TAU), Sk, E, 2.2); // four legs, the little tail
      blob(() => { g.moveTo(84, 82); g.quadraticCurveTo(96, 54, 112, 58); g.quadraticCurveTo(126, 62, 120, 78); g.quadraticCurveTo(110, 86, 96, 90); g.closePath(); }, Sk, E, 2.8); dot(113, 64, 3, '#10100e'); dot(114, 63, 1, '#fff'); // the neck and head, one eye
    } else for (const x of [28, 52, 78]) blob(() => g.ellipse(x, 100, 9, 7, 0, 0, TAU), Sk, E, 2.2); // feet showing under the rim
    blob(() => { g.moveTo(10, 92); g.quadraticCurveTo(8, 22, 50, 20); g.quadraticCurveTo(92, 22, 94, 92); g.closePath(); }, Sh, E, 3.6); // the dome of the shell
    g.strokeStyle = '#33260f'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(50, 22); g.lineTo(50, 50); g.moveTo(20, 60); g.lineTo(84, 60); g.moveTo(30, 36); g.lineTo(36, 60); g.moveTo(70, 36); g.lineTo(64, 60); g.stroke();
    eli(50, 42, 13, 9, 0, '#c4aa5a'); blob(() => g.rect(8, 84, 88, 10), '#4a3a1c', E, 2.6); if (tuck) { dot(90, 90, 4, E); dot(90, 88, 1.6, '#d8d098'); } };
  at(48, () => tort(0)); at(49, () => tort(1));
  const ants = (/** @type {number} */ ph) => { // pass 32: three ants in file facing right, each holding a bright crumb or green leaf-piece over its head; 50 and 51 swap the legs (a walking pair of frames)
    const E = '#1c0e08'; const B = '#a8401e';
    /** @type {any[][]} */ ([[22, '#7fd050'], [64, '#f4ecc8'], [106, '#7fd050']]).forEach(([x, c], i) => { const q = (i + ph) % 2 ? 4 : -4;
      for (const d of [-9, 0, 8]) { ln(E, 3.4, x + d, 98, x + d + q * (d === 0 ? -1 : 1), 112); ln(B, 1.6, x + d, 98, x + d + q * (d === 0 ? -1 : 1), 112); }
      ln(E, 2.4, x + 11, 92, x + 17, 82); blob(() => g.ellipse(x - 11, 98, 9, 7, 0, 0, TAU), B, E, 2.4); blob(() => g.ellipse(x, 97, 5.5, 4.5, 0, 0, TAU), B, E, 2.2); blob(() => g.ellipse(x + 10, 95, 6, 5.5, 0, 0, TAU), B, E, 2.4);
      ln(E, 3, x + 12, 91, x + 14, 82); blob(() => g.ellipse(x + 9, 76, 12, 6, -0.35, 0, TAU), c, E, 2.4); ln(E, 1.4, x - 1, 80, x + 19, 72); }); };
  at(50, () => ants(0)); at(51, () => ants(1));
  const beetle = (/** @type {number} */ ph) => { // pass 33: a dung beetle (blue-black shell, pale rim) pushing a big round ball ahead of it, facing right; 52 and 53 swap the legs and turn the ball's marks
    const E = '#14100c';
    for (const d of [-12, -1, 10]) { const q = (d + ph * 7) % 2 ? 5 : -5; ln(E, 3.4, 36 + d, 90, 36 + d + q, 108); }
    blob(() => g.arc(86, 76, 27, 0, TAU), '#7a5430', E, 3); const r = ph ? 0.9 : 0; for (const [a, d] of [[0.3, 15], [2.1, 12], [3.9, 17], [5.3, 9]]) dot(86 + Math.cos(a + r) * d, 76 + Math.sin(a + r) * d, 3.6, '#4a3018'); dot(78, 64, 5, '#9a7448');
    blob(() => g.ellipse(36, 82, 24, 17, 0, 0, TAU), '#23304a', E, 3); ln('#8fa8d0', 2, 22, 72, 44, 70); blob(() => g.ellipse(58, 80, 8, 8.5, 0, 0, TAU), '#23304a', E, 3); ln(E, 2.6, 62, 90, 70, 100);
    ln(E, 2.2, 36, 66, 36, 96); dot(63, 77, 1.8, '#f4ecc8'); };
  at(52, () => beetle(0)); at(53, () => beetle(1));
  const hopper = (/** @type {number} */ leap) => { // pass 34: a grasshopper (green, pale wings, long hind leg) facing right: 54 sitting with the hind leg folded, 55 mid-leap with it stretched
    const E = '#1c2a10'; const G = '#7ab83a'; const rot = leap ? -0.5 : -0.1;
    ln(E, 3, 74, 80, leap ? 52 : 70, leap ? 104 : 100); ln(E, 2.6, 84, 82, leap ? 100 : 88, leap ? 96 : 102);
    if (leap) { ln(E, 3.4, 52, 76, 16, 100); ln(E, 3.4, 16, 100, 8, 108); }
    blob(() => g.ellipse(58, 76, 30, 11, rot, 0, TAU), G, E, 3); blob(() => g.ellipse(leap ? 38 : 40, leap ? 66 : 70, 24, 6, rot - 0.1, 0, TAU), '#dff0b0', E, 2); blob(() => g.ellipse(88, leap ? 62 : 72, 11, 10, 0, 0, TAU), G, E, 3);
    dot(92, leap ? 59 : 69, 3.2, '#14100c'); ln(E, 1.6, 96, leap ? 56 : 66, 112, leap ? 34 : 50); ln('#e6d070', 2, 54, 72, 70, 70); if (!leap) { ln(E, 3.6, 46, 80, 34, 60); ln(E, 3.6, 34, 60, 58, 100); } };
  at(54, () => hopper(0)); at(55, () => hopper(1));
  const toad = (/** @type {number} */ puff) => { // pass 35: a warty brown toad (drawn facing right, mirrored when placed), gold eye, pale throat: 56 throat in, 57 throat puffed round
    const E = '#2a1c10'; const B = '#8a6a3c';
    ln(E, 4, 82, 98, 90, 110); ln(E, 4, 98, 98, 104, 110); blob(() => g.ellipse(40, 98, 18, 10, -0.25, 0, TAU), '#7a5a30', E, 3); ln(E, 3.4, 24, 106, 52, 108);
    blob(() => g.ellipse(64, 84, 38, 25, 0, 0, TAU), B, E, 3); eli(58, 70, 20, 5, -0.1, '#b89a62');
    for (const [x, y] of [[44, 82], [58, 86], [72, 80], [50, 94], [66, 94], [34, 88]]) dot(x, y, 2.6, '#5a4024');
    blob(() => g.ellipse(98, 82, 18, 14, 0, 0, TAU), B, E, 3); blob(() => g.ellipse(100, 92, puff ? 15 : 8, puff ? 13 : 5, 0, 0, TAU), '#e4d6a4', E, 2);
    dot(100, 68, 7, '#d9a520'); dot(101, 68, 3.4, '#14100c'); ln(E, 2, 108, 84, 114, 84); }; at(56, () => { g.translate(128, 0); g.scale(-1, 1); toad(0); }); at(57, () => { g.translate(128, 0); g.scale(-1, 1); toad(1); });
  const bat = (/** @type {number} */ up) => { // pass 36: a bat seen from below, wings raised (58) and lowered (59)
    const E = '#1c1620'; const Y = up ? 30 : 96; const Y2 = up ? 56 : 76; const Y3 = up ? 50 : 82; const Y4 = up ? 66 : 70;
    for (const sd of [-1, 1]) { const X = (/** @type {number} */ x) => 64 + sd * x; blob(() => { g.moveTo(X(6), 64); g.lineTo(X(52), Y); g.lineTo(X(40), Y2); g.lineTo(X(30), Y3); g.lineTo(X(20), Y4); g.closePath(); }, '#3a3044', E, 3); }
    blob(() => g.ellipse(64, 70, 9, 15, 0, 0, TAU), '#4a3c54', E, 3); blob(() => g.arc(64, 52, 9, 0, TAU), '#4a3c54', E, 3); ln(E, 3, 58, 46, 56, 38); ln(E, 3, 70, 46, 72, 38); dot(60, 52, 1.8, '#f0d890'); dot(68, 52, 1.8, '#f0d890'); };
  at(58, () => bat(1)); at(59, () => bat(0));
  const robin = (/** @type {number} */ peck) => { // pass 36: a robin facing right, orange breast: 60 standing, 61 head down pecking
    const E = '#3a2418'; const hx = peck ? 96 : 90; const hy = peck ? 86 : 62;
    ln(E, 3, 62, 100, 62, 112); ln(E, 3, 74, 100, 74, 112); blob(() => g.ellipse(62, peck ? 84 : 80, 28, 20, peck ? 0.5 : 0, 0, TAU), '#7a6048', E, 3); blob(() => g.ellipse(76, peck ? 90 : 86, 15, 13, 0, 0, TAU), '#e0762e', E, 2.5);
    blob(() => { g.moveTo(36, 90); g.lineTo(18, 106); g.lineTo(42, 98); g.closePath(); }, '#5a4632', E, 2.5); blob(() => g.arc(hx, hy, 13, 0, TAU), '#7a6048', E, 3); eli(hx + 4, hy + 8, 9, 7, 0, '#e0762e');
    blob(() => { g.moveTo(hx + 11, hy - 2); g.lineTo(hx + 24, hy + (peck ? 8 : 2)); g.lineTo(hx + 11, hy + 5); g.closePath(); }, '#d9a830', E, 2); dot(hx + 3, hy - 4, 2.4, '#14100c'); };
  at(60, () => robin(0)); at(61, () => robin(1)); // mirrored: she faces west, the way she hops off
}
function paintChair(/** @type {CanvasRenderingContext2D} */ g) {
  g.clearRect(0, 0, 96, 96);
  g.fillStyle = '#8a5a34'; g.fillRect(24, 10, 6, 52); g.fillRect(66, 10, 6, 52); // the back's two posts
  g.fillStyle = '#a8703c'; for (const y of [16, 28, 40]) g.fillRect(30, y, 36, 7); // its slats
  g.fillStyle = '#e88aa0'; g.beginPath(); g.ellipse(48, 62, 28, 9, 0, 0, TAU); g.fill(); // the cushion
  g.fillStyle = '#8a5a34'; g.fillRect(24, 66, 6, 24); g.fillRect(66, 66, 6, 24); g.fillRect(36, 68, 5, 20); g.fillRect(55, 68, 5, 20); // legs
}
// ---- the creation ----------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ getContext?: () => AudioContext | null, isMuted?: () => boolean, getMaster?: () => AudioNode }} FestAudio */
/** @typedef {{ scene: THREE.Scene, audio?: FestAudio | null, holidayDecor?: string, now?: Date, post?: boolean, roomSeed?: number, doc?: Document | null, ground?: { y?: (x: number, z: number) => number }, eve?: string | null, jobFlags?: { quiet?: boolean, owl?: unknown } }} FestCtx */
/** @typedef {{ rung: keyof typeof KEEP, reducedMotion: boolean, season: number[], dotTexture: () => THREE.Texture, voice?: { chime: (k: number, p: number) => void, bird: (k: number) => void, squirrel: (k: number) => void, [more: string]: ((...a: number[]) => void) | undefined } | null, busy?: () => boolean, tea?: boolean, festival?: ReturnType<typeof eveFestival> }} FestEnv */
/** @typedef {{ pts: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>, geo: THREE.BufferGeometry, pos: Float32Array, col: Float32Array, cell?: Float32Array, scale?: Float32Array }} PtsBuf */
/** createFest(ctx, env) -> { update(t, dt, catPos), land(t, catPos), counts, dispose() }; env { rung, reducedMotion, season (the four weights), dotTexture, voice { chime(k, pitch), bird(k), squirrel(k) }, busy() }. */
export function createFest(/** @type {FestCtx} */ ctx, /** @type {FestEnv} */ env) {
  const { scene, audio = null } = ctx; const { rung, reducedMotion: still, season, voice = null } = env; const busy = env.busy ?? (() => false);
  const sd = dominantOf(season); const K = KEEP[rung]; const n = (/** @type {number} */ v) => Math.max(1, Math.round(v * K));
  const fade = sm((season[sd] - 0.5) * 2); // 0 at a boundary, 1 in the middle of a season: slots thin out and come back rather than jump
  const cnt = { s: 0, m: 0, g: 0 }; const A = (/** @type {'s' | 'm' | 'g'} */ k, /** @type {number} */ c) => { const o = cnt[k]; cnt[k] += c; return o; };
  // allocation (offsets only; arrays below): the order matches slotsFor
  const nPet = n(34); const nBig = n(8); const nFly = n(14); const nLeaf = n(24); const nFrost = Math.min(FROST.length, n(20)); const nNest = rung === 'lite' ? 1 : 2; const nLan = n(2);
  const nEv = n(8);
  const o = /** @type {Record<string, number>} */ ({});
  if (sd === 0) { o.pet = A('s', nPet); o.bigPet = A('m', nBig); o.beak = A('s', nNest * 2); o.nest = A('m', nNest); o.nestG = A('g', nNest); }
  if (sd === 1) { o.fly = A('s', nFly); o.rope = A('s', 4); o.glint = A('s', 1); o.seat = A('m', 1); }
  if (sd === 2) { o.leaf = A('s', nLeaf); o.bigLeaf = A('m', nBig); }
  if (sd === 3) { o.frost = A('s', nFrost); o.win = A('g', 3); }
  const lanCount = nLan + (sd === 2 ? 2 : 0); o.lanBody = A('m', lanCount); o.lanCord = A('s', lanCount); o.lanG = A('g', lanCount);
  o.evS = A('s', nEv); o.evM = A('m', 2);
  o.sq = A('m', 2); o.bellRing = A('s', 6); o.bellGlint = A('m', 1); o.bellG = A('g', 1); o.peekFace = A('m', 1); o.peekS = A('s', 4);
  o.dust = A('s', 2); // (two motes of sawdust)
  const nSift = n(8); const nPuff = n(8); const nDrop = n(4); const tea = !!env.tea; const nSteam = n(5); // pass 12: dust from a bridge, leaf-dust from a landing, leaves from a branch, the tea kettle's steam
  o.sift = A('s', nSift); o.puff = A('s', nPuff); o.drop = A('s', nDrop); o.pop = A('m', 2); if (tea) { o.steam = A('s', nSteam); o.teaB = A('s', 6); o.teaL = A('m', 2); o.teaG = A('g', 3); }
  // pass 13 (treehouseeve.js): the season's weather event, the night's strings and windows, the festive evening; and a halo and a pale belly and tail tip so a squirrel reads from the play camera
  const festival = env.festival !== undefined ? env.festival : eveFestival(ctx.holidayDecor, ctx.now ?? new Date(), sd === 2); const L = /** @type {Record<string, number>} */ (/** @type {unknown} */ (planEve({ sd, fest: festival, n, trunks: 3 })));
  o.tail = A('s', L.tail); o.silH = A('s', L.sil); o.splash = A('s', L.splash); o.band = A('g', 4 * L.band); o.flakes = A('s', L.flakes); o.sqS = A('s', 4);
  o.strM = A('m', L.strM); o.trunkM = A('m', L.trunkM); o.sil = A('m', L.sil); o.drops = A('m', L.drops);
  o.strG = A('g', L.strG); o.trunkG = A('g', L.trunkG); o.winN = A('g', L.winN); o.mistG = A('g', L.mistG); o.sqG = A('g', 2);
  // pass 14 (treehousefolk.js): the baker, the kids on their swings, the lantern-lighter, a hedgehog, a paper balloon, the knothole post office (some walks), the windows' bright panes
  const FK = /** @type {Record<string, number>} */ (/** @type {unknown} */ (planFolk({ n, post: ctx.post !== undefined ? !!ctx.post : hx(ctx.roomSeed ?? 0, 910) < 0.35 }))); o.fS = A('s', FK.s); o.fM = A('m', FK.m); o.fG = A('g', FK.g);
  const NK = /** @type {{ s: number, m: number, g: number, art: number, lite?: boolean }} */ (/** @type {unknown} */ (planNook({ n }))); o.nS = A('s', NK.s); o.nM = A('m', NK.m); o.nG = A('g', NK.g); // pass 15 (treehousenook.js): the napping cat, the chime, the ladybird, the mouse, the moth, the dew, the shooting star

  const mk = (/** @type {number} */ count, /** @type {string} */ name, /** @type {number} */ size, /** @type {THREE.Texture | null} */ map, opacity = 1, cut = 0.02, fog = true) => {
    const pos = new Float32Array(count * 3); const col = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) pos[i * 3 + 1] = -200;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map, alphaTest: cut, size, sizeAttenuation: true, vertexColors: true, transparent: true, opacity, depthWrite: false, fog }));
    pts.name = name; pts.frustumCulled = false; pts.castShadow = pts.receiveShadow = false; Object.assign(pts.userData, { noMerge: true, noCast: true, noContactShadow: true }); scene.add(pts);
    return /** @type {PtsBuf} */ ({ pts, geo, pos, col });
  };
  const dot = env.dotTexture();
  const S = mk(Math.max(1, cnt.s), 'treehouse:festsparks', 0.55, dot); const M = mk(Math.max(1, cnt.m), 'treehouse:festfriends', 1.1, dot, 0.95, 0.02, false); const G = mk(Math.max(1, cnt.g), 'treehouse:festglow', 2.4, dot, 0.8, 0.02, false);
  // the tea party's two little Points (a painted table, painted chairs; billboards that always face her), made only on the rare walks that have it
  const doc = ctx.doc ?? (typeof document !== 'undefined' ? document : null);
  const paint = (/** @type {number} */ w, /** @type {number} */ h, /** @type {(g: CanvasRenderingContext2D) => void} */ fn) => { if (!doc) return dot; const cv = doc.createElement('canvas'); cv.width = w; cv.height = h; const g = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')); fn(g); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx; };
  const TT = tea ? mk(1, 'treehouse:teatable', TEA_PLAN.table.size, paint(128, 128, paintTable), 1, 0.3) : null; const TC = tea ? mk(3, 'treehouse:teachairs', TEA_PLAN.chairs[0].size, paint(96, 96, paintChair), 1, 0.3) : null;
  const NST = sd === 0 ? mk(nNest, 'treehouse:nests', 1.3, paint(128, 128, paintNest), 1, 0.3) : null; // (spring walks only)
  const FP = mk(FK.p, 'treehouse:folk', 1.35, paint(128, 128, paintFolk), 1, 0.3); // the painted villagers (pass 14): the baker, two kids on swings, the lantern-lighter
  // pass 18: the nook's painted lives (the flying squirrel, butterflies, a hummingbird, a caterpillar): ONE tiny Points over a six-cell atlas; each point's own cell is a vertex attribute the shader reads. Not made without a canvas.
  const ART = doc ? mk(NK.art, 'treehouse:nookart', 1.1, paint(4096, 256, paintArt), 1, 0.3) : null;
  if (ART) {
    ART.cell = new Float32Array(NK.art); ART.geo.setAttribute('aCell', new THREE.BufferAttribute(ART.cell, 1)); ART.scale = new Float32Array(NK.art).fill(1); ART.geo.setAttribute('aScale', new THREE.BufferAttribute(ART.scale, 1)); // pass 26: each point's own size factor and a two-row atlas (cell c is column c % 32, row c >> 5)
    ART.pts.material.onBeforeCompile = (/** @type {THREE.WebGLProgramParametersWithUniforms} */ sh, /** @type {THREE.WebGLRenderer} */ rend) => {
      let pmax = 64; try { const gl = rend.getContext(); const r = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE); if (r && r[1] >= 1) pmax = r[1]; } catch { /* keep the safe 64 */ } // pass 27: a point never asks for more than the GPU's own limit (iOS can be small)
      sh.uniforms.uPtMax = { value: pmax };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', 'attribute float aCell;\nattribute float aScale;\nvarying float vCell;\nuniform float uPtMax;\n#include <common>').replace('#include <logdepthbuf_vertex>', 'gl_PointSize = clamp( gl_PointSize, 1.0, uPtMax );\n#include <logdepthbuf_vertex>').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = aCell;').replace('gl_PointSize = size;', 'gl_PointSize = size * aScale;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', 'varying float vCell;\n#include <common>').replace('#include <map_particle_fragment>', 'float c = floor( vCell + 0.5 ); diffuseColor *= texture2D( map, vec2( ( gl_PointCoord.x + mod( c, 32.0 ) ) / 32.0, 1.0 - ( gl_PointCoord.y + floor( c / 32.0 ) ) / 2.0 ) );');
    };
    ART.pts.material.customProgramCacheKey = () => 'nookart2row-clamp';
  }
  NK.lite = rung === 'lite';
  const PTS = [S, M, G, FP]; if (ART) PTS.push(ART); if (NST) PTS.push(NST); if (tea) PTS.push(/** @type {typeof S} */ (TT), /** @type {typeof S} */ (TC));
  const put = (/** @type {PtsBuf} */ G, /** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b, /** @type {number | boolean} */ a = 1) => { G.pos[i * 3] = x; G.pos[i * 3 + 1] = y; G.pos[i * 3 + 2] = z; G.col[i * 4] = r; G.col[i * 4 + 1] = g; G.col[i * 4 + 2] = b; G.col[i * 4 + 3] = /** @type {number} */ (a); };
  const away = (/** @type {PtsBuf} */ G, /** @type {number} */ i) => { G.pos[i * 3 + 1] = -200; G.col[i * 4 + 3] = 0; };
  const awayRange = (/** @type {PtsBuf} */ G, /** @type {number} */ i0, /** @type {number} */ c) => { for (let i = i0; i < i0 + c; i++) away(G, i); };

  const ef = { dusk: 0, dim: 1, night: 0, rh: /** @type {Record<string, number> | null} */ (null), sway: 0, pulse: 0 };
  const rh = /** @type {Record<string, number>} */ (rhythm(0, {})); ef.rh = rh; let lastClock = -99; let part = 1; let dim = 1; let nightK = 0; let dusk = 0;
  function clock(/** @type {number} */ t) { // the day's four weights, read every 5 s (the walk's own clock rule)
    if (t - lastClock < 5 && lastClock >= 0) return; lastClock = t; rhythm(hourOf(ctx), rh); part = partOf(rh);
    nightK = rh.night; dim = 1 - 0.5 * rh.night; dusk = Math.min(1, rh.gold * 0.8 + rh.night);
  }
  const live = { x: 0, y: 0, z: 0 };
  const cat = { x: 0, y: 0, z: 0, ok: false, speed: 0, still: 0 };
  let swingT = -99; let swingK = 0; // her landing sets the lanterns and the swing swaying; swingK 0..1 is how hard
  const swayAt = (/** @type {number} */ t) => (still ? 0 : swingK * Math.exp(-(t - swingT) / 2.4));
  // pass 12: her voice and moves. meowAt is when the village last answered a meow; the envelopes below are read by the season, the lanterns and the bell.
  let meowAt = -99; let meowPending = false; let echoDue = -1; let ringSoft = 1; let nextPop = 0; let popN = 0; let lastTouch = -99; let prevPt = 0; let teaShown = false;
  const answerK = (/** @type {number} */ t) => { const a = t - meowAt; return a >= 0 && a < 2 ? sm(a / 0.15) * (1 - sm((a - 1.5) / 0.5)) : 0; }; // the chicks' beaks
  const pulseAt = (/** @type {number} */ t) => { const a = t - meowAt; return a >= 0 && a < 2.2 ? sm(a / 0.12) * Math.exp(-Math.max(0, a - 0.12) * 1.8) : 0; }; // the lanterns' glow
  const alive = (/** @type {number} */ i, /** @type {number} */ k) => hx(i, k) < fade; // a slot of this season shows when its own hash is under the season's strength

  // ---- the season -------------------------------------------------------------------------------------------------------------------------
  const mother = [{ u: 0 }, { u: 0 }];
  function drawSeason(/** @type {number} */ t) {
    const ph = still ? 0 : t;
    if (sd === 0) {
      for (let i = 0; i < nPet; i++) { // blossom drifting on the wind, in over the village and out the far side
        const u = still ? hx(i, 3) : fr(t / (55 + 20 * hx(i, 5)) + hx(i, 3)); const a = alive(i, 11) ? Math.sin(u * Math.PI) ** 0.6 : 0;
        const pink = i % 3 === 0 ? [0.99, 0.93, 0.95] : [0.97, 0.7, 0.8];
        put(S, o.pet + i, (hx(i, 1) - 0.5) * 40 + (u - 0.5) * 34 * WIND.x + 0.5 * Math.sin(ph * 0.8 + i), 1.1 + 6.5 * hx(i, 4) + 0.5 * Math.sin(ph * 0.6 + i * 1.9), (hx(i, 2) - 0.5) * 40 + (u - 0.5) * 34 * WIND.z + 0.4 * Math.cos(ph * 0.7 + i), pink[0], pink[1], pink[2], a * 0.95);
      }
      for (let i = 0; i < nBig; i++) { // a few big petals, easy to see from the play camera
        const u = still ? hx(i, 43) : fr(t / (48 + 18 * hx(i, 45)) + hx(i, 43)); const a = alive(i, 21) ? Math.sin(u * Math.PI) ** 0.6 : 0;
        put(M, o.bigPet + i, (hx(i, 41) - 0.5) * 26 + (u - 0.5) * 30 * WIND.x + 0.5 * Math.sin(ph * 0.7 + i * 2.1), 1.6 + 4.2 * hx(i, 44) + 0.4 * Math.sin(ph * 0.5 + i), 4 + (hx(i, 42) - 0.5) * 26 + (u - 0.5) * 30 * WIND.z, 0.99, i % 2 ? 0.78 : 0.88, i % 2 ? 0.86 : 0.92, a * 0.8);
      }
      const ans = answerK(t); // her meow: the chicks open wide
      for (let j = 0; j < nNest; j++) { // a nest on a branch with two chicks; the mother flies in, the chicks open their beaks, she leaves
        const nt = NEST_TREE[j]; const u = still ? 0.3 : fr(t / 16 + j * 0.37); const was = mother[j].u; mother[j].u = u;
        const on = alive(j, 12) ? 1 : 0; const feed = on * Math.max(sm((u - 0.22) / 0.04) * (1 - sm((u - 0.4) / 0.04)), ans);
        const tx = Math.cos(nt.a); const tz = -Math.sin(nt.a); const nx = Math.sin(nt.a); const nz = Math.cos(nt.a); // along the branch's face, and out from it
        const lift = 0.025 * feed; // the nest is a painted sprite (a twig cup and two fluffy chicks, about a metre across) so it reads from the play camera; its beaks are warm dots that open wide when she comes
        put(/** @type {PtsBuf} */ (NST), j, nt.x + nx * 0.06, nt.y + 0.38 + lift, nt.z + nz * 0.06, 1, 1, 1, on);
        put(G, o.nestG + j, nt.x, nt.y + 0.2, nt.z, 1, 0.85, 0.5, on * (0.3 + 0.25 * feed));
        for (let c = 0; c < 2; c++) put(S, o.beak + j * 2 + c, nt.x + tx * (c ? 0.15 : -0.15) + nx * 0.14, nt.y + 0.36 + lift + 0.03 * feed, nt.z + tz * (c ? 0.15 : -0.15) + nz * 0.14, 0.95, 0.2, 0.05, on * (0.2 + 0.8 * feed));
        let mx = 0; let my = -200; let mz = 0; let ma = 0; // she flies in from one side (u 0..0.22), feeds (to 0.4), leaves to the other (to 0.6), then is away
        if (u < 0.6) {
          const k = u < 0.22 ? 1 - sm(u / 0.22) : u < 0.4 ? 0 : sm((u - 0.4) / 0.2); const sgn = u < 0.4 ? 1 : -1; const fx = Math.cos(nt.a + 1.2); const fz = Math.sin(nt.a + 1.2);
          mx = nt.x + sgn * fx * 4.5 * k; mz = nt.z + sgn * fz * 4.5 * k; my = nt.y + 0.2 + 1.5 * k + 3.6 * k * (1 - k); ma = on * (1 - 0.2 * k);
        }
        put(M, o.nest + j, mx, my, mz, 0.38, 0.55, 0.78, ma);
        if (!still && voice && was < 0.22 && u >= 0.22 && on && cat.ok && Math.hypot(cat.x - nt.x, cat.z - nt.z) < 16) voice.bird(j + 11);
      }
    } else if (sd === 1) {
      for (let i = 0; i < nFly; i++) { // fireflies low in the evening: the grass by the huts and the path in
        const c = FLY_AT[i % FLY_AT.length]; const tw = still ? 0.8 : 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * (0.9 + 0.4 * hx(i, 5)) + i * 3)) ** 2; const q = ph * (0.3 + 0.1 * hx(i, 6));
        put(S, o.fly + i, c[0] + 1.6 * Math.sin(q + i * 2) + hx(i, 7) - 0.5, c[1] + 0.35 * Math.sin(ph * 0.5 + i), c[2] + 1.6 * Math.cos(q * 0.8 + i), flyRgb[0], flyRgb[1], flyRgb[2], alive(i, 13) ? tw * dusk : 0);
      }
      const th = still ? 0.15 : (0.14 + 0.22 * swayAt(t)) * Math.sin(2.5 * t + 0.4); // the rope swing hangs under the Bookshop deck's edge, swaying a little in the wind
      for (let r = 0; r < 4; r++) { const f = (r + 1) / 5; put(S, o.rope + r, SWING.x, SWING.y - SWING.len * f * Math.cos(th), SWING.z + SWING.len * f * Math.sin(th), 0.55, 0.4, 0.25, 0.9); }
      const sx = SWING.x; const sy = SWING.y - SWING.len * Math.cos(th); const sz = SWING.z + SWING.len * Math.sin(th);
      put(M, o.seat, sx, sy - 0.04, sz, 0.62, 0.42, 0.22, 1);
      const gl = still ? 0.8 : sm(1 - Math.abs(fr(t / 6 + 0.3) - 0.05) / 0.07); put(S, o.glint, sx + 0.11, sy + 0.1, sz, 1, 1, 0.9, gl); // a glint on the seat now and then
    } else if (sd === 2) {
      for (let i = 0; i < nLeaf; i++) { // leaves let go over the bridges and settle on them
        const u = still ? hx(i, 3) : fr(t / (17 + 8 * hx(i, 5)) + hx(i, 3)); railAt(i % 2, hx(i, 2), 0, live);
        const c = i % 3; const a = alive(i, 14) ? sm(u * 10) * (1 - sm((u - 0.9) / 0.1)) : 0;
        put(S, o.leaf + i, live.x + 0.9 * Math.sin(u * 9 + i) + u * 1.6, live.y - 0.7 + 5.6 * (1 - u), live.z + 0.7 * Math.cos(u * 7 + i * 1.3), c === 0 ? 0.85 : c === 1 ? 0.78 : 0.62, c === 0 ? 0.62 : c === 1 ? 0.4 : 0.25, c === 0 ? 0.25 : c === 1 ? 0.18 : 0.14, a * 0.95);
      }
      for (let i = 0; i < nBig; i++) { // a few big leaves turning slowly as they fall, the size of a paw
        const u = still ? hx(i, 53) : fr(t / (21 + 9 * hx(i, 55)) + hx(i, 53)); railAt(i % 2, hx(i, 52), 0.3, live); const c = i % 3; const a = alive(i, 24) ? sm(u * 10) * (1 - sm((u - 0.9) / 0.1)) : 0;
        put(M, o.bigLeaf + i, live.x + 0.8 * Math.sin(u * 7 + i * 1.7) + u * 1.4, live.y - 0.5 + 5 * (1 - u), live.z + 0.6 * Math.cos(u * 6 + i), c === 0 ? 0.9 : c === 1 ? 0.82 : 0.66, c === 0 ? 0.6 : c === 1 ? 0.38 : 0.22, c === 0 ? 0.2 : 0.14, a * 0.9);
      }
    } else {
      for (let i = 0; i < nFrost; i++) { // frost glinting on the rail tops
        const f = FROST[i]; const tw = still ? 0.8 : 0.3 + 0.7 * Math.max(0, Math.sin(t * 0.8 + hx(i, 4) * TAU)) ** 2;
        put(S, o.frost + i, f.x, f.y + 0.02, f.z, 0.88, 0.95, 1, alive(i, 15) ? Math.max(tw, 0.95 * EV.out.winter) : 0);
      }
      for (let w = 0; w < 3; w++) { const q = WINDOWS[w]; put(G, o.win + w, q.x, q.y, q.z, 1, 0.72, 0.35, alive(w, 16) ? Math.min(0.95, 0.28 + 0.6 * (rh.gold + rh.night)) * (still ? 1 : 0.93 + 0.07 * Math.sin(t * 1.7 + w)) : 0); }
    }
    for (let i = 0; i < lanCount; i++) { // hanging lanterns: the cord and the paper body; she lands and they swing (more of them in autumn)
      const L = LANTERNS[i]; railAt(L.li, L.p, L.off, live); const sw = swayAt(t) * Math.sin(5 * t + i * 1.7) * 0.32 + (still ? 0 : 0.03 * Math.sin(t * 0.9 + i));
      const glow = 0.55 + 0.45 * Math.min(1, rh.gold + rh.night) + 0.7 * pulseAt(t); // (her meow makes every lantern glow a little brighter for a breath)
      put(S, o.lanCord + i, live.x, live.y + 0.08, live.z, 0.35, 0.25, 0.18, 0.95);
      put(G, o.lanG + i, live.x + sw, live.y - 0.3 * Math.cos(sw), live.z + sw * 0.4, 1, 0.7, 0.3, Math.min(1, 0.25 + 0.6 * glow));
      put(M, o.lanBody + i, live.x + sw, live.y - 0.3 * Math.cos(sw), live.z + sw * 0.4, 1, 0.62 + 0.15 * Math.min(1, glow), 0.28, Math.min(1, 0.5 + 0.5 * glow));
    }
  }
  const flyRgb = deco([0.78, 1, 0.35], [0.85, 0.95, 1]); const bellRgb = deco([1, 0.9, 0.55], [1, 0.96, 1]); const events = EVENTS[sd].map(([kind, ...c]) => [kind, ...decoRgb(c)]);
  // ---- the day-part event ---------------------------------------------------------------------------------------------------------------------
  function drawEvent(/** @type {number} */ t) {
    const cyc = still ? 0.5 : (t - hx(part, 7) * 20) / CYCLE.every; const u = still ? 0.4 : ((cyc - Math.floor(cyc)) * CYCLE.every) / CYCLE.live; const w = still ? 0.8 : u >= 0 && u <= 1 ? sm(u / 0.15) * (1 - sm((u - 0.8) / 0.2)) : 0;
    const [kind, r, g, b] = events[part];
    awayRange(S, o.evS, nEv); awayRange(M, o.evM, 2);
    if (w <= 0.001) return;
    if (kind === 0) for (let i = 0; i < nEv; i++) { const f = FROST[(i * 2 + part) % FROST.length]; put(S, o.evS + i, f.x, f.y + 0.05, f.z, r, g, b, w * (0.3 + 0.7 * (still ? 0.8 : Math.max(0, Math.sin(t * 1.3 + i * 2.1)) ** 2))); }
    else if (kind === 1) for (let j = 0; j < 2; j++) { const q = still ? 0 : t; put(M, o.evM + j, -4 + 3 * Math.sin(q * 0.5 + j * 3), 3 + 0.6 * Math.sin(q * 1.3 + j), 12 + 2.5 * Math.cos(q * 0.37 + j * 2), r, g, b, w * (still ? 0.9 : 0.65 + 0.35 * Math.sin(q * 18 + j))); }
    else if (kind === 2) for (let i = 0; i < nEv; i++) { const a = (still ? 0 : t * 0.35) + (i * TAU) / nEv; const v = still ? i / nEv : fr(t / 14 + i / nEv); put(S, o.evS + i, Math.cos(a) * (2.4 + Math.sin(i)), 0.8 + 5 * v, 14 + Math.sin(a) * (2.4 + Math.cos(i)), r, g, b, w * Math.sin(v * Math.PI)); }
    else for (let i = 0; i < nEv; i++) put(S, o.evS + i, P.OAK.x + (hx(i, 21) - 0.5) * 22, 4 + 5 * hx(i, 22), P.OAK.z + (hx(i, 23) - 0.5) * 18 + 6, r, g, b, w * (still ? 0.8 : 0.2 + 0.8 * Math.max(0, Math.sin(t * 1.1 + i * 2.7)) ** 2));
  }
  // ---- a little sawdust rising from the half-built model (the props themselves are shapes: treehousetrim.js) --------------------------------------------
  function drawProps(/** @type {number} */ t) {
    const Tb = TABLE;
    for (let i = 0; i < 2; i++) { const v = still ? i / 2 : fr(t / 6 + i / 2); put(S, o.dust + i, Tb.x + 0.3 + 0.1 * Math.sin(v * 5 + i), Tb.y + Tb.top + 0.2 + 0.7 * v, Tb.z, 0.95 * dim, 0.88 * dim, 0.7 * dim, Math.sin(v * Math.PI) * 0.8); }
  }
  // ---- surprises ----------------------------------------------------------------------------------------------------------------------------
  const sq = { on: false, li: 0, p: 0, dir: 1, t0: 0, rest: 0 };
  let nextSq = GAPS.first + 12; let nextBell = 0; let nextPeek = GAPS.first + 30; let sqCount = 0; let peekCount = 0;
  const pk = { on: false, t0: 0, side: 1, ux: 0, uz: 1, k: 0 }; let stillFor = 0;
  const free = (/** @type {number} */ t) => !still && !busy() && gate.visitor > 0 && !sq.on && !pk.on && rh.night < 0.5 && t > GAPS.first;
  function sqLook(/** @type {number} */ j, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ bz, /** @type {number} */ tx, /** @type {number} */ ty, /** @type {number} */ a) { // pass 13: a warm halo behind it, a pale belly and a pale tail tip, so it reads as a squirrel from the play camera
    put(G, o.sqG + j, bx, by + 0.1, bz, 1, 0.72, 0.4, a * 0.4); put(S, o.sqS + j * 2, bx, by - 0.02, bz, 0.95, 0.9, 0.78, a); put(S, o.sqS + j * 2 + 1, tx, ty + 0.12, bz, 0.98, 0.9, 0.7, a);
  }
  function drawSquirrel(/** @type {number} */ t, /** @type {number} */ dt) {
    if (!sq.on) { away(M, o.sq); away(M, o.sq + 1); away(G, o.sqG); away(S, o.sqS); away(S, o.sqS + 1); return; }
    const len = /** @type {number} */ (CUM[sq.li].at(-1)); const age = t - sq.t0; let a = 1;
    if (sq.rest === 0) { sq.p += (sq.dir * 3.4 * dt) / len; if (sq.p >= 0.96 || sq.p <= 0.04 || age > 15) { sq.p = Math.min(0.96, Math.max(0.04, sq.p)); sq.rest = t; } }
    const sitting = sq.rest > 0; if (sitting) { a = 1 - sm((t - sq.rest - 2.2) / 0.8); if (a <= 0) { sq.on = false; away(M, o.sq); away(M, o.sq + 1); away(G, o.sqG); away(S, o.sqS); away(S, o.sqS + 1); return; } }
    railAt(sq.li, sq.p, 0.5, live); const hop = sitting ? 0 : 0.06 * Math.abs(Math.sin(age * 12)); const tail = sitting ? 0.05 * Math.sin(t * 5) : 0;
    put(M, o.sq, live.x, live.y + 0.07 + hop, live.z, 0.54, 0.35, 0.2, a);
    put(M, o.sq + 1, live.x - 0.04 + tail, live.y + 0.22 + hop, live.z - sq.dir * 0.0, 0.78, 0.58, 0.38, a); // bushy tail up
    sqLook(0, live.x, live.y + 0.07 + hop, live.z, live.x - 0.04 + tail, live.y + 0.22 + hop, a);
  }
  function drawBell(/** @type {number} */ t) {
    const age = t - ringAt; const on = age >= 0 && age < 2.6;
    if (!on) { away(M, o.bellGlint); away(G, o.bellG); awayRange(S, o.bellRing, 6); return; }
    const k = (sm(age / 0.3) * (1 - sm((age - 1.2) / 1.4))) * ringSoft; put(M, o.bellGlint, BELL.x, BELL.y, BELL.z, bellRgb[0], bellRgb[1], bellRgb[2], 0.9 * k); put(G, o.bellG, BELL.x, BELL.y, BELL.z, bellRgb[0], bellRgb[1], bellRgb[2], 0.8 * k);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + age * 0.8; const r = 0.15 + 0.6 * sm(age / 1.8); put(S, o.bellRing + i, BELL.x + Math.cos(a) * r, BELL.y + Math.sin(a) * r * 0.9, BELL.z + 0.05, bellRgb[0], bellRgb[1], bellRgb[2], 0.85 * (1 - sm((age - 0.4) / 2)) ); }
  }
  let ringAt = -99;
  function ring(/** @type {number} */ t, soft = false) {
    ringAt = t; ringSoft = soft ? 0.55 : 1; nextBell = soft ? Math.max(nextBell, t + 20) : t + GAPS.bell;
    const ac = audio && typeof audio.getContext === 'function' && !audio.isMuted?.() ? audio.getContext() : null; // the bell's own two soft strokes (only on the walk's real audio object)
    if (!ac || !ac.createOscillator || !ac.createGain || !takeVoice(ac.currentTime, 2.6)) return;
    for (const [f, g0, d] of [[262, 0.016, 2.6], [723, 0.004, 1.3]]) { const g = g0 * (soft ? 0.45 : 1); const os = ac.createOscillator(); const gn = ac.createGain(); const at = ac.currentTime; os.type = 'sine'; os.frequency.value = f; gn.gain.setValueAtTime(0.0001, at); gn.gain.exponentialRampToValueAtTime(g, at + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, at + d); os.connect(gn); gn.connect(/** @type {FestAudio} */ (audio).getMaster?.() ?? ac.destination); os.start(at); os.stop(at + d + 0.05); }
  }
  function drawPeek(/** @type {number} */ t) {
    if (!pk.on) { away(M, o.peekFace); awayRange(S, o.peekS, 4); return; }
    const age = t - pk.t0; const stay = 7.5; if (age > stay + 1.4) { pk.on = false; return; }
    if (age < stay && cat.ok && Math.hypot(cat.x - (OAKPEEK.x - pk.ux * OAKPEEK.r), cat.z - (OAKPEEK.z - pk.uz * OAKPEEK.r)) < 2.4) pk.t0 = t - stay; // shy: she comes close and it ducks back
    const k = sm(age / 1.3) * (1 - sm((age - stay) / 1.3)); const r = OAKPEEK.r; const s0 = r * 0.8; const s1 = Math.sqrt((r + 0.22) ** 2 - (0.3 * r) ** 2); const s = s0 + (s1 - s0) * k; // slides out from behind the trunk
    const px = -pk.uz * pk.side; const pz = pk.ux * pk.side; const bx = OAKPEEK.x + pk.ux * r * 0.3 + px * s; const bz = OAKPEEK.z + pk.uz * r * 0.3 + pz * s;
    const gy = ctx.ground?.y ? ctx.ground.y(bx, bz) : 0; const blink = fr(age / 2.4) < 0.07 ? 0 : 1; const ear = fr(age / 3) < 0.15 ? 0.03 * Math.sin(age * 20) : 0;
    put(M, o.peekFace, bx, gy + 0.5, bz, 0.85, 0.6, 0.35, 1);
    for (let e = 0; e < 2; e++) { const sg = e ? 1 : -1; put(S, o.peekS + e, bx + px * sg * 0.1, gy + 0.7 + (e ? ear : 0), bz + pz * sg * 0.1, 0.6, 0.4, 0.22, 1); put(S, o.peekS + 2 + e, bx + px * sg * 0.055 - pk.ux * 0.1, gy + 0.53, bz + pz * sg * 0.055 - pk.uz * 0.1, 0.25, 0.75, 0.3, blink); }
  }
  // ---- pass 12: the three little bursts (dust from a bridge, leaf-dust from a landing, leaves from a branch), the squirrel that pops up, the tea party ----------------------
  const bst = { sift: { t0: -99, x: 0, y: 0, z: 0, on: false }, puff: { t0: -99, x: 0, y: 0, z: 0, on: false }, drop: { t0: -99, x: 0, y: 0, z: 0, on: false } };
  const burst = (/** @type {{ t0: number, x: number, y: number, z: number }} */ b, /** @type {number} */ t, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { b.t0 = t; b.x = x; b.y = y; b.z = z; };
  function drawBursts(/** @type {number} */ t) {
    let b = bst.sift; let age = t - b.t0;
    if (age >= 0 && age < 1.8) { b.on = true; const u = age / 1.8; for (let i = 0; i < nSift; i++) put(S, o.sift + i, b.x + (hx(i, 62) - 0.5) * 1.1 + 0.2 * u * Math.sin(i), b.y - 0.05 - 1.4 * u * (0.55 + 0.45 * hx(i, 63)), b.z + (hx(i, 64) - 0.5) * 0.8, 0.62, 0.5, 0.3, Math.sin(u * Math.PI) * 0.95); } else if (b.on) { b.on = false; awayRange(S, o.sift, nSift); }
    b = bst.puff; age = t - b.t0;
    if (age >= 0 && age < 1.4) { b.on = true; const u = age / 1.4; for (let i = 0; i < nPuff; i++) { const a = (i / nPuff) * TAU + hx(i, 65); const r = 0.15 + 0.75 * sm(u * 1.4) * (0.7 + 0.3 * hx(i, 66)); put(S, o.puff + i, b.x + Math.cos(a) * r, b.y + 0.1 + 0.5 * u * (0.6 + 0.4 * hx(i, 67)), b.z + Math.sin(a) * r, i % 2 ? 0.38 : 0.66, i % 2 ? 0.58 : 0.56, i % 2 ? 0.14 : 0.3, (1 - sm(u)) * 0.95); } } else if (b.on) { b.on = false; awayRange(S, o.puff, nPuff); }
    b = bst.drop; age = t - b.t0;
    if (age >= 0 && age < 2.4) { b.on = true; for (let i = 0; i < nDrop; i++) { const u = Math.min(1, Math.max(0, (age - 0.15 * i) / 1.8)); put(S, o.drop + i, b.x + (hx(i, 68) - 0.5) * 1.6 + 0.35 * Math.sin(u * 9 + i * 2), b.y + 2.6 - 2.45 * u, b.z + (hx(i, 69) - 0.5) * 1.6, i % 2 ? 0.45 : 0.72, i % 2 ? 0.6 : 0.4, i % 2 ? 0.1 : 0.05, sm(u * 8) * (1 - sm((u - 0.85) / 0.15)) * 0.95); } } else if (b.on) { b.on = false; awayRange(S, o.drop, nDrop); }
  }
  const pop = { on: false, t0: 0, x: 0, z: 0, ux: 0, uz: 1 };
  function startPop(/** @type {number} */ t) { // a squirrel pops up at the foot of the nearest tree, sits up a moment and ducks away again
    let best = /** @type {{ x: number, z: number, r: number } | null} */ (null); let bd = 14; for (const k of TREES) { const d = Math.hypot(cat.x - k.x, cat.z - k.z) - k.r; if (d > 1.8 && d < bd) { bd = d; best = k; } }
    popN++; nextPop = t + GAPS.pop; if (!best || hx(popN, 71) > 0.85) return;
    const dx = cat.x - best.x; const dz = cat.z - best.z; const d = Math.hypot(dx, dz) || 1;
    Object.assign(pop, { on: true, t0: t, ux: dx / d, uz: dz / d, x: best.x + (dx / d) * (best.r + 0.12), z: best.z + (dz / d) * (best.r + 0.12) });
  }
  function drawPop(/** @type {number} */ t) {
    if (!pop.on) { away(M, o.pop); away(M, o.pop + 1); away(G, o.sqG + 1); away(S, o.sqS + 2); away(S, o.sqS + 3); return; }
    let age = t - pop.t0; if (age < 2.9 && cat.ok && Math.hypot(cat.x - pop.x, cat.z - pop.z) < 1.5) { pop.t0 = t - 2.9; age = 2.9; } // she comes close: it ducks
    if (age > 3.5) { pop.on = false; away(M, o.pop); away(M, o.pop + 1); away(G, o.sqG + 1); away(S, o.sqS + 2); away(S, o.sqS + 3); return; }
    const k = sm(age / 0.5) * (1 - sm((age - 2.9) / 0.5)); const gy = ctx.ground?.y ? ctx.ground.y(pop.x, pop.z) : 0; const twitch = 0.05 * Math.sin(age * 7);
    sqLook(1, pop.x, gy + 0.05 + 0.2 * k, pop.z, pop.x - pop.ux * 0.08 + twitch, gy + 0.2 + 0.28 * k, k);
    put(M, o.pop, pop.x, gy + 0.05 + 0.2 * k, pop.z, 0.54, 0.35, 0.2, k); put(M, o.pop + 1, pop.x - pop.ux * 0.08 + twitch, gy + 0.2 + 0.28 * k, pop.z - pop.uz * 0.08, 0.78, 0.58, 0.38, k);
  }
  function drawTea(/** @type {number} */ t) {
    if (!tea) return;
    const dk = Math.min(1, rh.gold + rh.night); const k = still ? (dk > 0.4 ? 1 : 0) : sm((dk - 0.2) / 0.25); // it appears as the gold hour turns to dusk and stays through the night
    if (k <= 0.001) { if (teaShown) { teaShown = false; away(/** @type {PtsBuf} */ (TT), 0); for (let i = 0; i < 3; i++) away(/** @type {PtsBuf} */ (TC), i); awayRange(S, o.steam, nSteam); awayRange(S, o.teaB, 6); awayRange(M, o.teaL, 2); awayRange(G, o.teaG, 3); } return; }
    teaShown = true; const ph = still ? 0 : t; const tb = TEA_PLAN.table;
    put(/** @type {PtsBuf} */ (TT), 0, tb.x, tb.y, tb.z, 1, 1, 1, k); for (let i = 0; i < 3; i++) { const c = TEA_PLAN.chairs[i]; put(/** @type {PtsBuf} */ (TC), i, c.x, c.y, c.z, 1, 1, 1, k); }
    for (let i = 0; i < nSteam; i++) { const u = still ? i / nSteam : fr(t / 3.2 + i / nSteam); const sp = TEA_PLAN.kettleSpout; put(S, o.steam + i, sp.x + 0.05 * Math.sin(u * 6 + i) + 0.1 * u, sp.y + 0.7 * u, sp.z + 0.03 * Math.cos(u * 5 + i), 0.95, 0.95, 0.98, k * Math.sin(u * Math.PI) * 0.6); }
    for (let i = 0; i < 6; i++) { const b = TEA_PLAN.bulbs[i]; put(S, o.teaB + i, b.x, b.y, b.z, 1, 0.86, 0.5, k * (still ? 0.9 : 0.5 + 0.5 * Math.sin(ph * 2.2 + i * 1.9) ** 2)); }
    const fl = still ? 1 : 0.92 + 0.08 * Math.sin(ph * 3.3);
    for (let i = 0; i < 2; i++) { const l = TEA_PLAN.lanterns[i]; put(M, o.teaL + i, l.x, l.y, l.z, 1, 0.7, 0.3, k * 0.95 * fl); put(G, o.teaG + i, l.x, l.y, l.z, 1, 0.72, 0.32, k * 0.7 * fl); }
    put(G, o.teaG + 2, tb.x, tb.y + 0.1, tb.z, 1, 0.78, 0.45, k * 0.35 * fl);
  }
  // her meow, answered (pending until the next frame, which knows the time), and the pounce's start and end
  function answer(/** @type {number} */ t) {
    if (still || t - meowAt < GAPS.answer) return;
    meowAt = t; echoDue = t + 1.1;
    if (sd === 0 && voice && cat.ok) for (let j = 0; j < nNest; j++) if (alive(j, 12) && Math.hypot(cat.x - NEST_TREE[j].x, cat.z - NEST_TREE[j].z) < 16) { voice.bird(j + 21); break; } // a chick calls back
    if (t >= nextPop && !sq.on && !pop.on && rh.night < 0.5 && cat.ok && !busy()) startPop(t);
  }
  function knock(/** @type {number} */ strength) { // a small wooden knock, on the walk's own audio object only
    const ac = audio && typeof audio.getContext === 'function' && !audio.isMuted?.() ? audio.getContext() : null;
    if (!ac || !ac.createOscillator || !ac.createGain || !takeVoice(ac.currentTime, 0.3)) return;
    const os = ac.createOscillator(); const gn = ac.createGain(); const at = ac.currentTime; os.type = 'triangle'; os.frequency.setValueAtTime(210, at); os.frequency.exponentialRampToValueAtTime(120, at + 0.1);
    gn.gain.setValueAtTime(0.0001, at); gn.gain.exponentialRampToValueAtTime(0.012 + 0.012 * strength, at + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    os.connect(gn); gn.connect(/** @type {FestAudio} */ (audio).getMaster?.() ?? ac.destination); os.start(at); os.stop(at + 0.2);
  }
  function touch(/** @type {number} */ t, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ strength) { // she lands on a platform or a bridge: the knock and a puff of leaf-dust (the puff only while motion is allowed: this runs only then)
    if (t - lastTouch < GAPS.touch || !onWood(x, y, z)) return;
    lastTouch = t; burst(bst.puff, t, x, y, z); knock(strength);
  }
  function hop(/** @type {number} */ t) { // a pounce begins: on a bridge dust sifts down and the lanterns sway; a few leaves drop from a branch overhead
    if (!cat.ok) return; const q = { p: 0, d: 0, y: 0 };
    for (let li = 0; li < LINES.length; li++) { bridgeParam(li, cat.x, cat.z, q); if (q.d < 0.9 && Math.abs(cat.y - q.y) < 1.2) { burst(bst.sift, t, cat.x, cat.y, cat.z); swingT = t; swingK = Math.max(swingK * 0.5, 0.45); break; } }
    if (t - bst.drop.t0 > 2.5) burst(bst.drop, t, cat.x, cat.y, cat.z);
  }
  function moves(/** @type {number} */ t, /** @type {{ pounceTime: number } | null} */ session) {
    const pt = session ? +session.pounceTime || 0 : 0;
    if (pt > 0 && prevPt <= 0) hop(t); else if (pt <= 0 && prevPt > 0 && cat.ok) touch(t, cat.x, cat.y, cat.z, 0.5);
    prevPt = pt;
    if (meowPending) { meowPending = false; answer(t); }
    if (echoDue > 0 && t >= echoDue) { echoDue = -1; if (t - ringAt > 3.2 && !busy()) ring(t, true); }
  }
  const prevP = [-1, -1]; const bpa = { p: 0, d: 0, y: 0 };
  function surprises(/** @type {number} */ t) {
    if (!cat.ok) return;
    const free0 = free(t);
    for (let li = 0; li < 2; li++) { // where she is along each bridge, and which way she is going
      bridgeParam(li, cat.x, cat.z, bpa); const on = bpa.d < 0.9 && Number.isFinite(cat.y) && Math.abs(cat.y - bpa.y) < 1.2; const dp = on && prevP[li] >= 0 ? bpa.p - prevP[li] : 0;
      if (on && li === 1 && t >= nextBell && ((prevP[1] < 0.5 && bpa.p >= 0.5) || (prevP[1] > 0.5 && bpa.p <= 0.5)) && prevP[1] >= 0) ring(t); // the Crown's bell, once she crosses the middle of the high bridge
      if (on && !sq.on && free0 && t >= nextSq && cat.speed > 0.8 && Math.abs(dp) > 0.0005) { // a squirrel races her along the rail, a head start ahead
        nextSq = t + GAPS.squirrel; sqCount++;
        if (hx(sqCount, 31) <= 0.7) { const dir = dp > 0 ? 1 : -1; Object.assign(sq, { on: true, li, dir, p: Math.min(0.9, Math.max(0.1, bpa.p + dir * 0.16)), t0: t, rest: 0 }); if (voice) voice.squirrel(sqCount); }
      }
      prevP[li] = on ? bpa.p : -1;
    }
    if (!pk.on && free0 && t >= nextPeek && cat.y < 1.2 && stillFor > 1.5) {
      const dx = OAKPEEK.x - cat.x; const dz = OAKPEEK.z - cat.z; const d = Math.hypot(dx, dz);
      if (d > 5.5 && d < 13) { nextPeek = t + GAPS.peek; peekCount++; if (hx(peekCount, 41) < 0.6) Object.assign(pk, { on: true, t0: t, side: hx(peekCount, 42) < 0.5 ? -1 : 1, ux: dx / d, uz: dz / d }); }
    }
  }
  const EV = createEve({ S, M, G, put, o, L, still, sd, fest: festival, ground: ctx.ground, railAt, trees: [TREES[0], TREES[7], TREES[8]], windows: WINDOWS, decks: P.DECKS, seed: ctx.roomSeed ?? 0, forced: ctx.eve ?? null });
  const FOLK = createFolk({ S, M, G, P: FP, put, base: { s: o.fS, m: o.fM, g: o.fG }, L: FK, still, railAt, ground: ctx.ground, windows: WINDOWS, jobFlags: ctx.jobFlags });
  const NOOK = createNook(/** @type {Parameters<typeof createNook>[0]} */ (/** @type {unknown} */ ({ S, M, G, A: ART, sd, put, base: { s: o.nS, m: o.nM, g: o.nG }, L: NK, still, railAt, ground: ctx.ground, windows: WINDOWS, voice, bridgeAt: bridgeParam })));
  const drawFolk = (/** @type {number} */ t) => { ef.dusk = dusk; FOLK.draw(t, ef, gate, cat); NOOK.draw(t, ef, gate, cat); };
  const drawEve = (/** @type {number} */ t) => { ef.dusk = dusk; ef.dim = dim; ef.night = nightK; ef.sway = swayAt(t); ef.pulse = still ? 0 : pulseAt(t); EV.draw(t, ef, gate.eve, cat); };
  let nextNightBell = 20;
  clock(0); drawFolk(0); drawEve(0); drawSeason(0); drawEvent(0); drawProps(0); drawSquirrel(0, 0); drawBell(0); drawPeek(0); drawBursts(0); drawPop(0); drawTea(0); for (const Gx of PTS) { Gx.geo.attributes.position.needsUpdate = true; Gx.geo.attributes.color.needsUpdate = true; if (Gx.cell) Gx.geo.attributes.aCell.needsUpdate = true; }

  let lastX = 0; let lastZ = 0; let haveLast = false;
  return {
    counts: { s: cnt.s, m: cnt.m, g: cnt.g, season: SEASON_NAMES[sd], festival: festival?.kind ?? null, post: FK.post },
    folk: FOLK.out, nook: NOOK.out, nookAt: { s: o.nS, m: o.nM, g: o.nG, plan: NK }, folkAt: { s: o.fS, m: o.fM, g: o.fG, plan: FK },
    get eveOn() { return EV.out.wx > 0.05; }, eve: EV.out,
    state: { sq, pk, pop, bst, get ringAt() { return ringAt; }, get meowAt() { return meowAt; } },
    /** she meowed: the next frame answers (the bell's soft echo, the lanterns' pulse, a chick's call, maybe a squirrel) */
    meow() { if (!still) meowPending = true; },
    update(/** @type {number} */ t, /** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ catPos, session = null) {
      if (still) return; // one still frame was drawn at the start
      clock(t);
      if (catPos && Number.isFinite(catPos.x) && Number.isFinite(catPos.z)) {
        const mv = haveLast ? Math.hypot(catPos.x - lastX, catPos.z - lastZ) : 0; if (dt > 0 && mv < 3) cat.speed = mv / dt; // a jump of a few metres is a hop through a door, not a stride
        stillFor = cat.speed < 0.3 ? stillFor + dt : 0; cat.x = catPos.x; cat.y = catPos.y; cat.z = catPos.z; cat.ok = true; lastX = catPos.x; lastZ = catPos.z; haveLast = true;
      } else cat.ok = false;
      moves(t, session); surprises(t);
      if (rh.night > 0.6 && t >= nextNightBell && !busy() && t - ringAt > 3.2) { nextNightBell = t + NIGHT_BELL_GAP * (0.8 + 0.5 * hx(Math.floor(t), 9)); ring(t, true); } // a distant bell now and then at night
      drawFolk(t); drawEve(t); drawSeason(t); drawEvent(t); drawProps(t); drawSquirrel(t, dt); drawBell(t); drawPeek(t); drawBursts(t); drawPop(t); drawTea(t);
      for (const Gx of PTS) { Gx.geo.attributes.position.needsUpdate = true; Gx.geo.attributes.color.needsUpdate = true; if (Gx.cell) Gx.geo.attributes.aCell.needsUpdate = true; }
    },
    /** she has landed: lanterns and the swing sway (harder the nearer she is), a tiny ting */
    land(/** @type {number} */ t, /** @type {{ x: number, y: number, z: number }} */ catPos) {
      if (still || !catPos) return;
      touch(t, catPos.x, catPos.y, catPos.z, 1); // a landing on a platform knocks and puffs leaf-dust wherever it is
      if (t - swingT < GAPS.land) return;
      let d = sd === 1 ? Math.hypot(catPos.x - SWING.x, catPos.z - SWING.z) : 99;
      for (let i = 0; i < lanCount; i++) { railAt(LANTERNS[i].li, LANTERNS[i].p, 0, live); d = Math.min(d, Math.hypot(catPos.x - live.x, catPos.z - live.z)); }
      const k = sm(1 - d / 15); if (k <= 0.05) return;
      swingT = t; swingK = Math.max(0.35, k); if (voice) voice.chime(70, 1.8);
    },
    dispose() { for (const Gx of PTS) scene.remove(Gx.pts); for (const Gx of PTS) { Gx.geo.dispose(); if (Gx.pts.material.map && Gx.pts.material.map !== dot) Gx.pts.material.map.dispose(); Gx.pts.material.dispose(); } },
  };
}
