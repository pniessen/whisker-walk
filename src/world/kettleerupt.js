// GEYSER BASIN: the big geyser's eruption, as one small shared state (no THREE, no clock). The story (src/placestory/kettle/index.js) writes it while the big one goes
// (`level` 0..1 is beats.js's plumeAt, `t` the seconds into the run); the plume the life draws (kettleplume.js) reads it. Both are lazy chunks of the same place, so this
// file is the only thing they share. Nothing is saved: the run is walk-scoped, and `level` is 0 whenever no eruption is going.
export const erupt = { level: 0, t: 0 };
