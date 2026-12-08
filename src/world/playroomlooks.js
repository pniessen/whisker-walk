// The Playroom's six pieces (src/denrooms.js PLAYROOM_ITEMS), as look tables in the Travelling Cart's format
// (world/dencart.js: a part is [shape, size, [x, y, z], colour, scale?], built by its buildLook). Bright toy colours.
// `r` is the piece's one round collider; none is a perch. The widest is 0.95 (the tunnel maze and the rope bridge).
import { lookPart as P } from './dencart.js';

const RED = 0xe85a5a;
const YELLOW = 0xf2c14e;
const BLUE = 0x4fa8e0;
const GREEN = 0x6ac46a;
const WOOD = 0xa8743a;
const ROPE = 0xe8d8b0;
const BALLS = [RED, YELLOW, GREEN, BLUE];

export const PLAYROOM_LOOKS = Object.freeze({
  kickerfish: { r: 0.45, parts: [
    P('sph', [0.2], [0, 0.15, 0], 0xf08a3a, [2, 0.75, 0.95]), P('box', [0.05, 0.26, 0.28], [-0.44, 0.15, 0], YELLOW),
    P('box', [0.05, 0.27, 0.36], [0.02, 0.15, 0], 0xfff4e0), P('sph', [0.035], [0.3, 0.21, 0.12], 0x222222), P('sph', [0.035], [0.3, 0.21, -0.12], 0x222222),
  ] },
  toymobile: { r: 0.35, parts: [
    P('cyl', [0.25, 0.3, 0.06], [0, 0.03, 0], WOOD), P('cyl', [0.03, 0.03, 1.4], [0, 0.73, 0], 0xd8c8a8),
    P('box', [0.9, 0.03, 0.03], [0, 1.42, 0], 0xd8c8a8), P('box', [0.03, 0.03, 0.9], [0, 1.38, 0], 0xd8c8a8),
    ...[[0.42, 0, RED], [-0.42, 0, BLUE], [0, 0.42, YELLOW], [0, -0.42, GREEN]].flatMap(([x, z, c]) => [
      P('cyl', [0.006, 0.006, 0.28], [x, 1.27, z], 0x666666), P('sph', [0.08], [x, 1.1, z], c),
    ]),
  ] },
  tunnelmaze: { r: 0.95, parts: [
    P('cylx', [0.28, 0.28, 1.7], [0, 0.28, 0], BLUE), P('cylx', [0.21, 0.21, 1.72], [0, 0.28, 0], 0x1a2a3a),
    P('cylz', [0.26, 0.26, 1.3], [0, 0.27, 0], 0xe85a8a), P('cylz', [0.19, 0.19, 1.32], [0, 0.27, 0], 0x2a1a2a),
    P('sph', [0.38], [0, 0.32, 0], YELLOW, [1, 0.85, 1]),
  ] },
  ropebridge: { r: 0.95, parts: [
    P('box', [0.36, 0.9, 0.42], [-0.78, 0.45, 0], WOOD), P('box', [0.36, 0.9, 0.42], [0.78, 0.45, 0], WOOD),
    P('box', [0.42, 0.06, 0.48], [-0.78, 0.93, 0], RED), P('box', [0.42, 0.06, 0.48], [0.78, 0.93, 0], RED),
    ...[-0.44, -0.22, 0, 0.22, 0.44].map((x, i) => P('box', [0.19, 0.05, 0.4], [x, 0.8 - (i === 2 ? 0.06 : i % 4 ? 0.03 : 0), 0], 0xc89a5a)),
    P('cylx', [0.015, 0.015, 1.5], [0, 1.02, 0.2], ROPE), P('cylx', [0.015, 0.015, 1.5], [0, 1.02, -0.2], ROPE),
  ] },
  climbwall: { r: 0.85, parts: [
    P('box', [1.5, 0.1, 0.5], [0, 0.05, 0.25], RED), P('box', [1.4, 1.5, 0.12], [0, 0.85, -0.2], BLUE),
    P('box', [0.08, 1.6, 0.16], [-0.72, 0.8, -0.2], WOOD), P('box', [0.08, 1.6, 0.16], [0.72, 0.8, -0.2], WOOD),
    ...[[-0.45, 0.35], [0.1, 0.5], [0.45, 0.75], [-0.2, 0.9], [0.3, 1.15], [-0.45, 1.25], [0.05, 1.45], [0.5, 1.4]].map(([x, y], i) => P('sph', [0.065], [x, y, -0.12], BALLS[i % 4], [1, 1, 0.6])),
  ] },
  ballpit: { r: 0.8, parts: [
    P('cyl', [0.72, 0.72, 0.3], [0, 0.15, 0], 0x3a88c8), P('tor', [0.7, 0.1], [0, 0.32, 0], 0xf4f4f4),
    ...Array.from({ length: 12 }, (_, i) => {
      const a = i * 2.4;
      const d = i < 4 ? 0.18 : 0.42;
      return P('sph', [0.1], [Math.cos(a) * d, 0.33 + (i % 3) * 0.03, Math.sin(a) * d], BALLS[i % 4]);
    }),
  ] },
});
export const PLAYROOM_PARTS = Object.freeze(Object.fromEntries(Object.entries(PLAYROOM_LOOKS).map(([id, l]) => [id, l.parts.length])));
