// STACKED FLOORS: the walk's colliders for the floor she is on (plan.stack, houseplan.js houseColliders).
// Rooms of a stacked plan lie over one another in plan, so a wall on another floor must not hold her: each wall's
// row carries y0..y1, the heights of her floor it holds her from (houseplan.js). This keeps the walk's live list (the
// one array player.js, the camera pull and the walk read) to the rows that hold her floor, in place: rows without a
// span (the posts, the gates, the lawn's flues) always stay. No THREE, allocates only when her floor crosses a span.
// A row is held aside while it does not hold her floor and put back when it does; dispose puts them all back.
export function createStackColliders(live) {
  const aside = [];
  const spanned = (c) => c.y0 !== undefined && c.y1 !== undefined;
  const holds = (c, fy) => fy >= c.y0 && fy < c.y1;
  let last = NaN;
  return {
    update(fy) {
      if (fy === last || !Number.isFinite(fy)) return;
      last = fy;
      for (let i = aside.length - 1; i >= 0; i--) {
        if (holds(aside[i], fy)) live.push(...aside.splice(i, 1));
      }
      for (let i = live.length - 1; i >= 0; i--) {
        const c = live[i];
        if (spanned(c) && !holds(c, fy)) aside.push(...live.splice(i, 1));
      }
    },
    get held() { return aside.length; },
    dispose() {
      live.push(...aside.splice(0));
      last = NaN;
    },
  };
}
