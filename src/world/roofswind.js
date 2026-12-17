// The wind tonight (Rooftops step 3): `from` is the heading it blows from (radians, x = cos, z = sin), the one the
// weathervane's arrow points along. The washing leans and the smoke drifts the other way (downwind). roofsplan.js hands
// these on; they live here so a place that only wants smoke does not download the rooftops' plan.
export const ROOFS_WIND = Object.freeze({ from: 0.6 });
export function downwind() {
  return [-Math.cos(ROOFS_WIND.from), -Math.sin(ROOFS_WIND.from)];
}
