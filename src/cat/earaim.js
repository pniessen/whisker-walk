// THE EAR AIM (place jobs, Task 14): her ears prick and turn toward what she
// notices. Runs after animateCat (which rewrites earL/earR every frame), as a
// blend by `weight` (0..1) toward "up and turned toward the target": the
// outward droop (rotation.z) eases to nearly upright, and each ear turns
// toward the target's side (yaw). Weight 0, no target, Hagrid (his "ears" are
// his comb) or missing parts: writes nothing.
const TAU = 2 * Math.PI;
const wrap = (a) => a - TAU * Math.round(a / TAU);


export function aimEars(cat, target, weight) {
  const ud = cat?.userData;
  const { earL, earR } = ud?.parts ?? {};
  if (!earL || !earR || ud.breed === 'hagrid' || !target || !(weight > 0)) return;
  const dx = target.x - cat.position.x, dz = target.z - cat.position.z;
  const yaw = wrap(Math.atan2(-dx, -dz) - cat.rotation.y);
  if (!Number.isFinite(yaw)) return;
  const w = Math.min(1, weight);
  const turn = Math.max(-0.5, Math.min(0.5, yaw * 0.45));
  for (const [e, u] of [[earL, 0.04], [earR, -0.04]]) {
    e.rotation.z += (u - e.rotation.z) * w;
    e.rotation.y += (turn - e.rotation.y) * w;
    e.rotation.x -= 0.12 * w;
  }
}
