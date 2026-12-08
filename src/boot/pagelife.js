// Page-level listeners that outlive any one walk (a hidden tab ends a fight, stops the purr and notes the walk; the
// wheel zooms; a mouse press takes a photo), lifted out of init() in main.js (review F). Pure move, same order.

import { writeResume, snapshotWalk } from '../game/walkresume.js';
import { createWheelStepper } from '../camzoom.js';

/**
 * Answers noteWalk: the note of the walk in progress (the render loop writes it every few seconds).
 * @param {import('../types/bootdeps.js').PageLifeDeps} d
 */
export function attachPageLife(d) {
  const { storage, player, log, haptics, zoomBy, snapPhoto, getSession, getIsTouch } = d;
  // Clan Life Part 2: a fight never waits in a hidden tab. Hiding the page
  // ends it the way the walk's end does: the intruder walks on, nothing paid.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) getSession()?.clanFight?.abort();
  });
  // Put away (the home screen, another app, the screen locked): the purr
  // stops now, not when the page next gets time to run.
  document.addEventListener('visibilitychange', () => { if (document.hidden) haptics.stopPurr(); });
  // Mid-walk resume: the note of the walk in progress. Written every few
  // seconds by the render loop, and here the moment the game is hidden, which
  // on an iPad is the last thing that happens before it can be closed.
  // snapshotWalk gives null for a walk that cannot be picked up (a walk
  // together, the den) and writeResume ignores null.
  const noteWalk = () => {
    if (getSession()) writeResume(storage, snapshotWalk(getSession(), { yaw: player.viewYaw(), now: Date.now(), paid: log.entries() }));
  };
  // Put away while the walk is running well (it has drawn frames for a
  // while): that is the ordinary way a walk is left, so the count of failed
  // tries starts over. Only here: a walk the page is killed in mid-play never
  // gets this far, and uses its tries up (walkresume.js markTried).
  const noteWalkOnHide = () => {
    const s = getSession();
    if (s?.healthy) s.resumeTries = 0;
    noteWalk();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) noteWalkOnHide(); });
  window.addEventListener('pagehide', noteWalkOnHide);
  // Mouse wheel / trackpad zoom. Only cancelled (and only acted on) during an
  // engaged walk, so the browser's own ctrl+wheel zoom still works everywhere
  // else; a Mac trackpad pinch inside the game arrives here as ctrl+wheel and
  // zooms the camera instead of the page.
  const wheelStep = createWheelStepper();
  document.addEventListener('wheel', (e) => {
    if (!getSession() || !player.engaged) return;
    e.preventDefault();
    const dir = wheelStep(e.deltaY, e.deltaMode, performance.now());
    if (dir) zoomBy(dir);
  }, { passive: false });
  document.addEventListener('mousedown', () => {
    if (getIsTouch()) return; // touch snapping goes through tapWorld — a synthesized
    // mousedown from a button tap must not double-snap.
    const s = getSession();
    if (s && player.engaged && s.cameraMode) snapPhoto(s);
  });
  return noteWalk;
}
