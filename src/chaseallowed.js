// The chase gate the rival patrol, the yard dog and the away fight share. A leaf of its own (start-up diet 5), so the walk's
// encounters do not keep the rival cats in start-up; rivalcats.js re-exports it.

// chaseAllowed(player, session) -> bool: the walk's canChase. No chase while
// the cat is perched (perchY above the ground) or while photo mode is open, so
// a child framing a photo of the rival cat is never scampered out mid-shot.
// Nor while another chase already owns the cat (session.chasing — v21 3b Task
// 16's yard dog shares this gate), so the rival and the dog never both write
// the cat's position: whichever started first finishes, and the other waits.
// Nor while my cat is in a clan fight (Clan Life Part 2): nothing moves a
// fighting cat but the fight. Nor during the guided first walk's steps
// (session.lesson.open, game/guidewalk.js): nothing takes the cat out of a
// new child's hands (the dog still barks).
// Nor while she is on a crossing or in a hop: the moves own her position.
/** @param {{ perchY: number }} player @param {{ cameraMode?: unknown, chasing?: boolean, fight?: unknown, lesson?: { open?: boolean } | null, traversal?: { busy?: boolean } | null }} session */
export const chaseAllowed = (player, session) => player.perchY === 0 && !session.cameraMode && session.chasing !== true
  && session.fight == null && session.lesson?.open !== true && session.traversal?.busy !== true;
