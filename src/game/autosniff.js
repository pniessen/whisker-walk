// The stand-still sniff (guided-first-walk design, section 5; the owner's
// answer 3). The cat sniffs by itself when it has stood still for two seconds
// within sniffing range of a buried treasure, at most once every twenty
// seconds: it lowers its nose and the paw prints appear. A touch player has
// no E key and so no other way to sniff; E still works on a keyboard.
//
// It throws no dice: the trail's wobble is a fixed pattern (scent.js
// standSniff), so standing still never moves a draw of the walk's stream.
// Nothing goes on the wire: the trail is this player's own, as E's is.

import { sniffReach } from '../catstats/effects.js';
import { bus } from '../events.js';

export const AUTO_SNIFF_STILL_S = 2;
export const AUTO_SNIFF_EVERY_S = 20;

// How far the nose reaches: the same as an E sniff (main.js).
export function sniffRange(breed, stars) {
  return sniffReach(breed, stars);
}

// Once a frame while the walk is played. Returns the treasure sniffed out, or
// null. Not while the cat is busy: on a perch, in a photo, a fight, a rest, a
// chase or a fright, or already at the treasure with its dig button up. Any
// other button does not stop it: a friendly cat that follows her keeps its
// button up for minutes, and she must still be able to sniff.
export function tickAutoSniff(session, dt) {
  session.walkTime = (session.walkTime ?? 0) + dt;
  if (!session.scent?.standSniff) return null;
  if (session.job?.active || session.stepNear || session.areaLife?.holdsNose?.(session.cat.position)) return null; // (the Scent Meadow's unfinished smell has the nose) a step's target is at hand, or a place job is open: no trail, no tip (the job's own sniff, keySniff, asks its help ladder)
  if ((session.idleTime ?? 0) < AUTO_SNIFF_STILL_S) return null;
  if (session.walkTime - (session.autoSniffAt ?? -Infinity) < AUTO_SNIFF_EVERY_S) return null;
  if (session.prompt?.kind === 'dig' || session.perched || session.cameraMode || session.fight || session.rest
    || session.chasing || session.freezeTime > 0) return null;
  const found = session.scent.standSniff(session.cat.position, sniffRange(session.cat.userData?.breed, session.cat.userData?.stars));
  if (!found) return null;
  session.autoSniffAt = session.walkTime;
  session.sniffTime = 1; // the nose goes down (avatar.js plays the pose)
  bus.emit('tip', { id: 'sniff' });
  return found;
}

// The E-key sniff. During a place job it is the job's quiet ask (pose only, no words, no trail of its own); otherwise today's: nose down, the trail, a toast.
export function keySniff(session, toast, hop = () => false) {
  session.sniffTime = 1;
  if (session.job?.active) { if (session.job.near?.(session.cat.position) || !hop()) session.job.ask(); return null; }
  if (session.stepNear || session.areaLife?.holdsNose?.(session.cat.position)) return null; // by an open step's target, or a smell trail the area is laying (Scent Meadow): the nose goes down, no trail of another thing
  const found = session.scent.sniff(session.cat.position, sniffRange(session.cat.userData.breed, session.cat.userData.stars));
  if (found) toast('You smell something… follow the paw prints! 👃');
  else if (!hop()) toast(stepWords(session) ?? 'Nothing on the breeze.'); // (something to get up on beside her is never "nothing": E gets up on it; a story step open says what it wants, play-test 15)
  return found;
}

// The open story step's own words, for a sniff that finds nothing (play-test 15: "Nothing on the breeze" in the Dunes' paw-print step was a dead end), else null.
function stepWords(/** @type {{ story?: { cue?: () => { paused?: boolean, cueText?: string | null } | null } | null }} */ session) {
  try { const c = session.story?.cue?.(); return c && !c.paused && c.cueText ? `Nothing on the breeze. ${c.cueText}.` : null; } catch { return null; }
}
