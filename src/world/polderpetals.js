// TULIP POLDER: fallen petals. Small flat petals in the stripe colours rest on the water of the field ditches and on their banks, thickest on the field's side of each ditch (the
// stripes they fell from). Flat quads in the existing non-casting 'flat' bucket (no new draw), static, no collider, no light, no words; every number is hash01 of the petal's own
// place (no random draw), so two builds give the same petals. HIGH 160, LOW 80, LITE and bare none. Petals keep off the plank bridges and clear of the trees' feet.
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import { flat } from './polderland.js';
import * as P from './polderplan.js';

/** @typedef {string | { shadows?: boolean, name?: string, rung?: number } | null | undefined} Tier */
export const PETAL_COUNTS = Object.freeze({ high: 160, low: 80, lite: 0 });
const Y = 0.05; // above the water (0.035), the bank (0.02) and the leaf strips (0.03)
const BANK = 0.14; // how far past the water's edge the bank reaches

/** 'high' | 'low' | 'lite' from the walk's tier (a name string or a resolveQuality() tier), as the Reef and the cave read it. */
export function petalRung(/** @type {Tier} */ tier) {
  const t = typeof tier === 'string' ? { name: tier } : tier;
  if (!t) return 'high';
  if (/** @type {{ shadows?: boolean }} */ (t).shadows === false || t.name === 'lite' || t.name === 'bare') return 'lite';
  if (t.name === 'low' || (/** @type {{ rung?: number }} */ (t).rung ?? 0) >= 3) return 'low';
  return 'high';
}

/** The petals as plain records: deterministic, on a ditch ring's water or bank, off its decks and the trees' feet. */
export function petalSpots(/** @type {Tier} */ tier) {
  const cap = PETAL_COUNTS[petalRung(tier)];
  /** @type {{ x: number, z: number, yaw: number, w: number, d: number, hex: number, jit: number }[]} */
  const out = [];
  if (!cap) return out;
  const rings = P.WATERS.filter((w) => /^F\d-[nswe]$/.test(w.id));
  const total = rings.reduce((s, w) => s + Math.max(w.maxX - w.minX, w.maxZ - w.minZ), 0);
  const trees = P.polderColliders();
  for (const w of rings) {
    const f = P.FIELDS.find((q) => q.id === w.id.slice(0, 2));
    if (!f) continue;
    const side = w.id.slice(-1); // which edge of its field the ditch lies on; the field is on the ditch's inner side
    const alongX = side === 'n' || side === 's', len = alongX ? w.maxX - w.minX : w.maxZ - w.minZ, wide = alongX ? w.maxZ - w.minZ : w.maxX - w.minX;
    const want = Math.floor((cap * len) / total);
    let got = 0;
    for (let i = 0; i < want * 6 && got < want; i++) {
      const a = hash01(w.minX + i, w.minZ, 71), b = hash01(w.maxX, w.maxZ + i, 72);
      const s = -BANK + (wide + 2 * BANK) * b ** 1.8; // from the field-facing edge outward: thickest beside the field
      const along = (alongX ? w.minX : w.minZ) + len * a;
      // the field-facing edge is the far one (maxZ or maxX) for n and w, the near one (minZ or minX) for s and e
      const px = alongX ? along : side === 'w' ? w.maxX - s : w.minX + s;
      const pz = alongX ? (side === 'n' ? w.maxZ - s : w.minZ + s) : along;
      if (w.decks.some((d) => px > d.minX - 0.15 && px < d.maxX + 0.15 && pz > d.minZ - 0.15 && pz < d.maxZ + 0.15)) continue;
      if (trees.some((c) => Math.hypot(px - c.x, pz - c.z) < ('r' in c ? c.r : 0) + 0.2)) continue;
      const h = hash01(px, pz, 73);
      out.push({ x: px, z: pz, yaw: h * Math.PI, w: 0.09 + 0.05 * hash01(pz, px, 74), d: 0.06 + 0.03 * hash01(px, pz, 75), hex: P.LOOK.tulips[/** @type {keyof typeof P.LOOK.tulips} */ (f.stripes[h < 0.5 ? 0 : 1])], jit: hash01(px, px, 76) - 0.5 });
      got++;
    }
  }
  return out.slice(0, cap);
}

/** Puts the petals into the kit's non-casting bucket (no new draw). */
export function drawPetals(/** @type {import('./polderland.js').Kit} */ kit, /** @type {import('./polderland.js').Mats} */ M, /** @type {Tier} */ tier = 'high') {
  for (const p of petalSpots(tier)) kit.put('petal', M.paint, paint(place(flat(p.w, p.d), p.x, Y, p.z, { yaw: p.yaw }), p.hex, p.jit * 0.5), { noCast: true });
}
