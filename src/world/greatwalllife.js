// THE GREAT WALL: ITS LIFE (slice 1: the camera only). Made once a walk by greatwall.js (the area's `life`). The Wall's camera looks no more than about 26 degrees down
// (the design's height rule: a parapet always sits between the lens and the drop), the way Skyreach's glide does it (skyglidelive.js); dispose gives the walk's own 0.85 back.
// The beacons, the lamps and the magpie are later slices. No random number, no clock, nothing saved or sent.
import { PITCH_MAX } from '../player.js';
import { CAMERA_PITCH_MAX } from './greatwallplan.js';

/** @param {{ player?: { pitchMax: number, addOrbit?: (dx: number, dy: number) => void } | null }} [ctx] */
export function createGreatwallLife({ player = null } = {}) {
  if (player) { player.pitchMax = CAMERA_PITCH_MAX; player.addOrbit?.(0, 0); } // the cap, and the pitch brought inside it now
  return {
    update() {},
    dispose() { if (player) player.pitchMax = PITCH_MAX; },
  };
}
