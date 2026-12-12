// Is something going on that her own cat has to attend to? The glance (headlife.js) and the air sniff (airsniff.js) both
// ask, from the walk session. It has its own module so the two do not import each other in a circle.

/** @param {import('./headlife.js').Walk} s */
export function busy(s) {
  if (!s.started || s.fight || s.chasing || (s.freezeTime ?? 0) > 0 || s.rest || s.lookAt || s.notice || s.glimpseHold || s.autoTrot || s.leaping) return true;
  if ((s.pounceTime ?? 0) > 0 || (s.climbT ?? 0) > 0 || (s.landTime ?? 0) > 0 || (s.sniffTime ?? 0) > 0 || (s.boxTime ?? 0) > 0 || s.traversal?.busy) return true;
  if (s.perched?.ride || s.perched?.swim || s.crossing || s.clanFight?.uiShowing || s.findCard || s.trial?.busy || s.cameraMode) return true;
  if (s.storyCard?.isOpen?.() || (s.job?.active && !s.job.done && !s.job.over)) return true;
  const list = s.critters?.list; // a head scratch: a person's hand is on her head
  if (list) for (let i = 0; i < list.length; i++) if (list[i].scratch) return true;
  return false;
}
