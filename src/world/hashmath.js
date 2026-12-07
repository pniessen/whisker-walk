// The few pure helpers start-up code needs from the world builders (start-up diet 3): builder.js re-exports them, but
// start-up modules import them from here so that builder.js and the shared builders stay in the lazy place chunks.
export function hash01(x, z, salt) {
  const h = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return h - Math.floor(h);
}

export const SWAY_TREE = 0.026; // ~1.5° at scale 1; see swayFor() in builder.js for the growth
