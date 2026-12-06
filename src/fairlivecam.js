// =============================================================================
// The Fairground rides' own camera (split out of fairlive.js): where it stands
// for the seat she is on, and which side of the ride it was on when she got on.
// Pure placement into camPos / camLook; fairlive.js eases it in and out.
// =============================================================================
import * as THREE from 'three';
import { CAT_LOOK_Y } from './cat/model.js';

// The big wheel's camera (cameraFor below). In front of the wheel while her
// gondola is below LOW, behind and above it over HIGH, and round the outside
// of the wheel in between (ROUND metres further out at the middle of the way).
export const WHEEL_CAM = Object.freeze({
  LOW: 0.75, HIGH: 10.0,
  FRONT_X: 2.2, FRONT_UP: 2.0, FRONT_Z: 3.8,
  BACK_X: 2.6, BACK_UP: 2.5, BACK_Z: -6.2,
  ROUND: 1.8,
  SIDE_FROM: 0.4, SIDE_OVER: 5.6, // west of the hub by this much and more, the camera is on the west side
});
const CAM_EASE = 2.6; // 1/seconds: how fast the ride's camera takes over, and lets go
const smooth01 = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

// createRideCamera({ sim, musicBox, camera }) → { camPos, camLook, board, noteBoardSide, cameraFor }
export function createRideCamera({ sim, musicBox, camera }) {
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  // the ride's camera: camW is how much of it is in the picture (0: the game's own)
  let camW = 0;
  const look = new THREE.Vector3();
  const before = new THREE.Vector3();
  const off = new THREE.Vector3();
  // which side of a ride the camera was on when she got on (a unit vector on the ground)
  const board = { x: 0, z: 1 };
  function noteBoardSide(cx, cz) {
    const dx = camera ? camera.position.x - cx : 0;
    const dz = camera ? camera.position.z - cz : 1;
    const d = Math.hypot(dx, dz);
    if (d > 0.5) { board.x = dx / d; board.z = dz / d; } else { board.x = 0; board.z = 1; }
  }
  // Where the ride's own camera would be for `seat`, into camPos / camLook.
  // Returns how much of it to use (0: the game's follow camera, carried).
  function cameraFor(seat, cat, dt) {
    if (seat.rideId === 'mgr') {
      // From outside the ride, level with the horses and in line with her: she
      // is always on the near side, under the canopy's rim, and the camera is
      // never inside the ride. It goes round with her, as slowly as she does.
      const dx = seat.x - sim.mgr.cx;
      const dz = seat.z - sim.mgr.cz;
      const d = Math.hypot(dx, dz) || 1;
      const out = sim.mgr.baseR + 3.8;
      // ...and it lifts as it passes behind the music box, to look over its pipes
      const toBox = Math.atan2(musicBox.x - sim.mgr.cx, musicBox.z - sim.mgr.cz) - Math.atan2(dx, dz);
      const near = Math.abs(Math.atan2(Math.sin(toBox), Math.cos(toBox))) / 0.7;
      const lift = near < 1 ? (1 - near * near) ** 2 : 0;
      camPos.set(sim.mgr.cx + (dx / d) * out, 2.3 + lift, sim.mgr.cz + (dz / d) * out);
      camLook.set(cat.position.x, cat.position.y + CAT_LOOK_Y, cat.position.z);
      return 1;
    }
    if (seat.rideId === 'wheel') {
      // Up in the air: behind her and above, a little to one side (clear of
      // the lookout's mast): over her shoulder, the fair falls away below.
      // Down at the bottom that spot is behind the wheel's rear frame and the
      // mast, so there the camera is in FRONT of the wheel, on the plaza
      // side, close, looking in at her over the boarding deck. Between the
      // two it goes round the OUTSIDE of the wheel (never through it), on
      // whichever side she is: up the east side, down the west.
      const up = smooth01((seat.y - WHEEL_CAM.LOW) / (WHEEL_CAM.HIGH - WHEEL_CAM.LOW));
      const side = 1 - 2 * smooth01((sim.wheel.cx - seat.x - WHEEL_CAM.SIDE_FROM) / WHEEL_CAM.SIDE_OVER);
      const out = WHEEL_CAM.FRONT_X + (WHEEL_CAM.BACK_X - WHEEL_CAM.FRONT_X) * up + WHEEL_CAM.ROUND * Math.sin(Math.PI * up);
      camPos.set(
        seat.x + side * out,
        seat.y + WHEEL_CAM.FRONT_UP + (WHEEL_CAM.BACK_UP - WHEEL_CAM.FRONT_UP) * up,
        seat.z + WHEEL_CAM.FRONT_Z + (WHEEL_CAM.BACK_Z - WHEEL_CAM.FRONT_Z) * up,
      );
      camLook.set(seat.x - 0.3 * side * up, seat.y + CAT_LOOK_Y - 0.2 * up, seat.z + 1.5 * up);
      return 1;
    }
    if (seat.rideId === 'cups') {
      // Still, outside the ride and above it, where the camera already was
      // when she hopped in: the floor turns in front of it. It looks at the
      // middle of the ride and only leans towards her cup, so the picture
      // neither spins with the cup nor swings round with the floor.
      camPos.set(sim.cups.cx + board.x * 8.8, 5.0, sim.cups.cz + board.z * 8.8);
      camLook.set(sim.cups.cx + (seat.x - sim.cups.cx) * 0.28, 0.9, sim.cups.cz + (seat.z - sim.cups.cz) * 0.28);
      return 1;
    }
    if (seat.rideId === 'boat') {
      // Still, out to the side the camera was on when she got on, level with the hull: the ship swings across the picture.
      camPos.set(sim.boat.cx + board.x * 10.5, 3.4, sim.boat.cz + board.z * 10.5);
      camLook.set(sim.boat.cx, 2.6, sim.boat.cz);
      return 1;
    }
    if (seat.seatKind === 'car') {
      // behind the train and above it, eased (fairsim.js chase)
      const c = sim.chase(seat, dt);
      camPos.set(c.x, c.y, c.z);
      camLook.set(c.lx, c.ly, c.lz);
      return 1;
    }
    if (seat.seatKind === 'chute') {
      // Still and well back, on the side the camera already was, coming down
      // as she comes down: she goes round the tower in the picture; the
      // picture does not go round with her.
      camPos.set(sim.slide.cx + board.x * 9, seat.y + 2.8, sim.slide.cz + board.z * 9);
      camLook.set(sim.slide.cx + (seat.x - sim.slide.cx) * 0.5, seat.y + 0.6, sim.slide.cz + (seat.z - sim.slide.cz) * 0.5);
      return 1;
    }
    return 0;
  }

  // mark(cat): where the cat is before the rides move her this frame.
  const mark = (cat) => { before.copy(cat.position); };

  // carry(cat, player, seat, hopOn, dt): once a frame, after she has been moved.
  function carry(cat, player, seat, hopOn, dt) {
    // The camera. player.update placed it for where the cat WAS; carry it by
    // however far she has just been moved, then lean it to the ride's own.
    if (camera && (seat || hopOn || camW > 0)) {
      off.copy(cat.position).sub(before);
      camera.position.add(off);
      look.set(cat.position.x, cat.position.y + CAT_LOOK_Y, cat.position.z);
      const want = seat ? cameraFor(seat, cat, dt) : 0;
      if (!seat || seat.seatKind !== 'car') sim.resetChase();
      camW += (want - camW) * Math.min(1, dt * CAM_EASE);
      if (camW < 0.002 && want === 0) camW = 0;
      else if (camW > 0.995 && want === 1) camW = 1; // all the ride's: a still camera is exactly still
      if (camW > 0) {
        camera.position.lerp(camPos, camW);
        if (!seat) camLook.copy(look); // getting off: the ride's camera keeps looking at her
        look.lerp(camLook, camW);
        // her own view turns to match, so the picture does not swing when the ride lets go
        if (seat && camW > 0.5) player.setViewYaw?.(Math.atan2(camera.position.x - cat.position.x, camera.position.z - cat.position.z));
      }
      camera.lookAt(look);
    }
  }

  return { noteBoardSide, mark, carry, weight: () => camW, reset: () => { camW = 0; } };
}
