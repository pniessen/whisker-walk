// The world map's triangle allowances, slice by slice (wave 2). The whole map, with everything a slice adds, stays under
// MAP_TRI_CEILING for the iPad 7. A slice's own test holds what it adds to its row; to need more, move triangles between rows
// here on purpose, with the reason.
export const MAP_TRI_CEILING = 40000;
export const MAP_TRI_ALLOWANCE = Object.freeze({ MOTION: 1500, MEMORY: 3000, INVITE: 600, TABLE: 400 });
