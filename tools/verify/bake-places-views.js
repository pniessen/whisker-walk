// The fixed camera of each place's baked picture (scripts/bake-places.mjs), as 'px,py,pz,lx,ly,lz' in world metres.
// A place not listed is drawn from its arrival view (the walk's own start: a little behind and above the spawn, looking
// north). Edit a row and run `node scripts/bake-places.mjs --only <id>` to re-bake one place.
export const PLACE_VIEWS = {
  neighborhood: '1,4.5,47,-1,0.5,31',
  park: '-14,3.4,16,-14,0.2,0',
  seaside: '5,1.1,6,14,0.8,-2',
  docks: '0,3.6,16,0,0.4,0',
  woods: '44,2.9,16.5,44,0.4,4',
  river: '-24,1.8,9,-33,0.5,15',
  moor: '24,4.5,-14,4,0.3,6',
  pines: '-6,1.6,-2,28,1.0,28',
  gorge: '-3,15,-40,-6,0,0',
  farm: '9.5,2.2,6,0.5,2.4,-12',
  house: '22,4.5,30,6,2.4,2',
};

/** @param {{ x: number, z: number } | undefined} spawn */
export function arrivalView(spawn) {
  const x = spawn?.x ?? 0, z = spawn?.z ?? 0;
  return `${x},2.6,${z + 5},${x},1.2,${z - 14}`;
}

// Establishing ("postcard") candidates: a high three-quarter camera above and beside a place's signature spot, looking
// down at it. TARGETS[id] = { t: [x, y, z] the spot, k: distance scale (1 = a 100 m place), az: [3 azimuths in degrees,
// 0 = from the south], h: [3 heights as a fraction of the distance] }.
const AZ = [15, -55, 65], HF = [0.45, 0.3, 0.6];
const TARGETS = {
  neighborhood: { t: [0, 0, 10], k: 0.55 }, park: { t: [0, 0, 0], k: 0.5 }, seaside: { t: [-6, 0, 4], k: 0.6 },
  den: { t: [0, 0.5, 0], k: 0.14 }, docks: { t: [0, 0, 0], k: 0.5 }, woods: { t: [0, 0, 20], k: 0.7 },
  river: { t: [-20, 0, 20], k: 0.7 }, moor: { t: [0, 0, -20], k: 0.7 }, pines: { t: [-20, 0, -20], k: 0.8 },
  gorge: { t: [0, 0, 0], k: 0.9, h: [0.9, 0.6, 1.2] }, farm: { t: [0, 1, -8], k: 0.5 }, fair: { t: [0, 2, 0], k: 0.6 },
  roofs: { t: [0, 3, -5], k: 0.6 }, market: { t: [0, 1, 0], k: 0.4 }, house: { t: [14, 2, -2], k: 0.6 },
  lighthouse: { t: [-15, 6, -10], k: 0.7 }, greenhouse: { t: [0, 3, -10], k: 0.55 }, moon: { t: [0, 1, 36], k: 0.35 },
  reef: { t: [0, 1, -6], k: 0.2, h: [0.5, 0.35, 0.7], ts: [[0, 1, -6], [-12, 1, -14], [14, 1, -14]] }, crystal: { t: [0, 1, 0], k: 0.22, h: [0.5, 0.35, 0.7], ts: [[0, 1, 0], [-10, 1, -8], [10, 1, -8]] }, treehouse: { t: [0, 4, 0], k: 0.5 },
  jungle: { t: [0, 2, 0], k: 0.5 }, snowville: { t: [0, 2, 0], k: 0.45 },
};

/** @param {string} id @returns {string[]} three 'px,py,pz,lx,ly,lz' views */
export function candidates(id) {
  const T = TARGETS[id] ?? { t: [0, 0, 0], k: 0.5 };
  return [0, 1, 2].map((i) => {
    const [tx, ty, tz] = T.ts?.[i] ?? T.t;
    const a = ((T.az ?? AZ)[i] * Math.PI) / 180, d = 100 * T.k, h = d * (T.h ?? HF)[i];
    return [tx + Math.sin(a) * d, ty + h, tz + Math.cos(a) * d, tx, ty, tz].map((n) => Math.round(n * 10) / 10).join(',');
  });
}
