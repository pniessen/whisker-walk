// THE EAR AIM (place jobs, Task 14): her ears prick and turn toward what she
// notices. Runs after animateCat (which rewrites earL/earR every frame), as a
// blend by `weight` (0..1) toward "up and turned toward the target": the
// outward droop (rotation.z) eases to nearly upright, and each ear turns
// toward the target's side (yaw). Weight 0, no target, Hagrid (his "ears" are
// his comb) or missing parts: writes nothing.
const TAU = 2 * Math.PI;
const wrap = (/** @type {number} */ a) => a - TAU * Math.round(a / TAU);


/** @param {import('three').Object3D} cat @param {{ x: number, z: number } | null | undefined} target @param {number} weight */ export function aimEars(cat, target, weight) {
  const ud = cat?.userData;
  const { earL, earR } = ud?.parts ?? {};
  if (!earL || !earR || ud.breed === 'hagrid') return;
  if (!target || !(weight > 0)) { const b = ud.earBase, sx = ud.earShare?.x ?? 0, sy = ud.earShare?.y ?? 0; if (b) { earL.rotation.x = b.x + sx; earL.rotation.y = b.y + sy; earR.rotation.x = b.xr + sx; earR.rotation.y = b.yr + sy; } return; }
  const dx = target.x - cat.position.x, dz = target.z - cat.position.z;
  const yaw = wrap(Math.atan2(-dx, -dz) - cat.rotation.y);
  if (!Number.isFinite(yaw)) return;
  const w = Math.min(1, weight);
  // the ears ride the head, which already turned: only a small extra ear turn
  const turn = Math.max(-0.25, Math.min(0.25, yaw * 0.2));
  // the animator writes only rotation.z each frame: x and y are blended from the rest values kept on first use
  const base = ud.earBase ??= { x: earL.rotation.x, y: earL.rotation.y, xr: earR.rotation.x, yr: earR.rotation.y };
  earL.rotation.x = base.x - 0.12 * w; earL.rotation.y = base.y + turn * w;
  earR.rotation.x = base.xr - 0.12 * w; earR.rotation.y = base.yr + turn * w;
  earL.rotation.z += (0.04 - earL.rotation.z) * w;
  earR.rotation.z += (-0.04 - earR.rotation.z) * w;
}
