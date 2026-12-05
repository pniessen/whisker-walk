// houseFlood(area, start, step): a 4-neighbour flood over the area's bounds grid.
// A cell is open when isWalkableAt(area, x, z); a move is allowed when the
// area's ground says canStep. The house's split levels mean the flood follows
// real stairs, so it reaches a room only by walking there.
import { isWalkableAt } from '../../src/player.js';

// A stacked area (ground.focus: floors over one another) floods in three dimensions: a cell is (x, z, her floor), the
// ground is read with her floor as the focus, and the walls she meets are those of her floor (the colliders' spans).
function stackedFlood(area, start, step) {
  const ground = area.ground;
  const key = (i, j, y) => `${i},${j},${Math.round(y * 50)}`;
  const at = (i, j) => ({ x: start.x + i * step, z: start.z + j * step });
  const sets = new Map();
  const walkableAt = (x, z, y) => {
    const k = Math.round(y * 50);
    if (!sets.has(k)) sets.set(k, { ...area, colliders: area.colliders.filter((c) => c.y0 === undefined || (y >= c.y0 && y < c.y1)) });
    return isWalkableAt(sets.get(k), x, z);
  };
  ground.focus(Infinity, start.x, start.z);
  const y0 = ground.y(start.x, start.z);
  const seen = new Set();
  const cells = [];
  const queue = [];
  if (walkableAt(start.x, start.z, y0)) { seen.add(key(0, 0, y0)); queue.push([0, 0, y0]); }
  while (queue.length) {
    const [i, j, y] = queue.shift();
    const a = at(i, j);
    cells.push({ x: a.x, z: a.z, y });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const b = at(i + di, j + dj);
      ground.focus(y, a.x, a.z);
      if (!area.bounds || (b.x >= area.bounds.minX && b.x <= area.bounds.maxX && b.z >= area.bounds.minZ && b.z <= area.bounds.maxZ)) {
        if (!ground.canStep(a.x, a.z, b.x, b.z)) continue;
        const by = ground.y(b.x, b.z);
        const k = key(i + di, j + dj, by);
        if (seen.has(k) || !walkableAt(b.x, b.z, by)) continue;
        seen.add(k);
        queue.push([i + di, j + dj, by]);
      }
    }
  }
  function reachesWithin(x, z, r, y) {
    return cells.some((c) => Math.hypot(c.x - x, c.z - z) <= r + 1e-9 && (y === undefined || Math.abs(c.y - y) < 0.5));
  }
  return { cells, reaches: (x, z, y) => reachesWithin(x, z, step * 0.75, y), reachesWithin };
}

export function houseFlood(shut, start = shut.spawn, step = 0.5) {
  if (shut.ground.focus) return stackedFlood(shut, start, step);
  // walks as if the kids' wardrobe stood open (its shut colliders left out): the wonder room is a place she reaches, by its stair, once she has opened it
  const area = shut.colliders.some((c) => c.wardrobe) ? { ...shut, colliders: shut.colliders.filter((c) => !c.wardrobe) } : shut;
  const key = (i, j) => `${i},${j}`;
  const at = (i, j) => ({ x: start.x + i * step, z: start.z + j * step });
  const seen = new Set();
  const cells = [];
  const queue = [[0, 0]];
  if (isWalkableAt(area, start.x, start.z)) seen.add(key(0, 0));
  else queue.length = 0;
  while (queue.length) {
    const [i, j] = queue.shift();
    const a = at(i, j);
    cells.push(a);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      const k = key(ni, nj);
      if (seen.has(k)) continue;
      const b = at(ni, nj);
      if (!isWalkableAt(area, b.x, b.z)) continue;
      if (!area.ground.canStep(a.x, a.z, b.x, b.z)) continue;
      seen.add(k);
      queue.push([ni, nj]);
    }
  }
  function reachesWithin(x, z, r) {
    return cells.some((c) => Math.hypot(c.x - x, c.z - z) <= r + 1e-9);
  }
  return {
    cells,
    reaches: (x, z) => reachesWithin(x, z, step * 0.75),
    reachesWithin,
  };
}
