// Small shared helpers of the Farm's jobs (farmjobs.js, farmgoat.js, farmfinds.js): pure, no imports.
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const pt = (x, z, more) => Object.freeze({ x, z, ...more });

export function inWater(waters, x, z, margin = 0) {
  for (const w of waters ?? []) {
    if (w.kind === 'circle' && Math.hypot(x - w.x, z - w.z) < w.r + margin) return true;
  }
  return false;
}
