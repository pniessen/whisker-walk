// Jungle Lodge blown highlights: the shaft cap and the pooled lights are eased at noon and at the golden hour
// (passes 12 and 15), guarded by the uniform values themselves, with no clock read (the day is walk time t, the season is named).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const B = await import('../src/world/junglebeauty2.js');

const DAY = 420;
const HR = { noon: 0.3, golden: 0.54 }; // hr = t / 420; the day's own phase p = hr + 0.12 (noon p 0.42, golden hour p 0.66)
const ARRIVAL = { x: 0, z: 31.5 };
const at = (hr, o = {}) => {
  const air = B.createJungleBeauty2({ scene: new THREE.Scene(), reducedMotion: false, tier: { name: 'high' }, season: 'wet' });
  const t0 = hr * DAY;
  let moteMax = 0, shaft = 0, motes = 0;
  for (let i = 0; i < 90; i++) {
    air.update(1 / 30, t0 + i / 30, ARRIVAL, 0, null);
    shaft = air.shafts.material.opacity;
  }
  const col = air.motes.geometry.attributes.color.array; for (let k = 0; k < col.length; k++) { moteMax = Math.max(moteMax, col[k]); motes += col[k]; }
  air.dispose();
  return { shaft, moteMax, motes };
};

describe('jungle highlight caps', () => {
  it('the cap and the pooled ease by their values: noon 0.85 and 0.78, golden peak 0.60 and 0.78 x 0.85, other hours untouched', () => {
    expect(B.shaftCapAt(1, 0)).toBeCloseTo(0.85, 6); expect(B.shaftCapAt(0, 0)).toBeCloseTo(1.35, 6);
    expect(B.shaftCapAt(0, 1)).toBeLessThanOrEqual(0.6 + 1e-6);
    expect(B.poolEase(1, 0)).toBeCloseTo(0.78, 6); expect(B.poolEase(0, 0)).toBe(1);
    expect(B.poolEase(0, 1)).toBeLessThanOrEqual(0.78 * 0.85 + 1e-6);
    for (const [n, g] of [[0.3, 0.5], [0, 0.4], [0.8, 0]]) { expect(B.shaftCapAt(n, g)).toBeLessThanOrEqual(1.35 - 0.5 * Math.max(n, g) + 1e-9); expect(B.poolEase(n, g)).toBeLessThanOrEqual(1 - 0.22 * Math.max(n, g) + 1e-9); }
  });
  it('names the golden-hour easing by value', () => {
    expect(B.GOLD_LIGHT.shaftCap).toBeGreaterThanOrEqual(0.2); // never relaxed below pass 15's cut
    expect(B.GOLD_LIGHT.pooled).toBeGreaterThanOrEqual(0.12);
    expect(Object.isFrozen(B.GOLD_LIGHT)).toBe(true);
  });
  it('the noon shaft opacity is capped by pass 12 (1.35 less 0.5), and no pooled light exceeds 1', () => {
    const n = at(HR.noon);
    expect(n.shaft).toBeLessThanOrEqual(0.2 * (1.35 - 0.5) + 1e-6);
    expect(n.moteMax).toBeLessThanOrEqual(1);
  });
  it('the golden-hour shaft opacity is capped lower again (1.35 less 0.5 less the golden cut)', () => {
    const g = at(HR.golden);
    expect(g.shaft).toBeLessThanOrEqual(0.2 * (1.35 - 0.5 - B.GOLD_LIGHT.shaftCap) + 1e-6);
    expect(g.moteMax).toBeLessThanOrEqual(1);
  });
  it('leaves the other hours as pass 12 left them (dawn and dusk cut by the golden term only where gold > 0)', () => {
    // dawn (hr 0.93) and the deep night are far from the golden peak: opacity is the same formula with gold 0
    const d = at(0.93);
    expect(d.shaft).toBeLessThanOrEqual(0.2 * 1.35 + 1e-6);
  });
});
