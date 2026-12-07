// The chosen (owner-picked, 2026-12-06) establishing camera of each place's baked picture (scripts/bake-places.mjs), as 'px,py,pz,lx,ly,lz' in world metres.
// Most are candidates()'s a/b/c below, written out; seaside, gorge (a '|flags' tail: nofog, thin:K, exp:E; see bake-places.html) and moon (Dot and Earth are added by
// the page) were aimed by hand. A place not listed is drawn from its arrival view. Edit a row and run `node scripts/bake-places.mjs --only <id>` to re-bake one place.
export const PLACE_VIEWS = {
  neighborhood: '14.2,24.8,63.1,0,0,10|thin:0.2',
  park: '12.9,22.5,48.3,0,0,0|thin:0.2',
  seaside: '-10,10,30,12,0.5,5',
  den: '3.6,6.8,13.5,0,0.5,0',
  docks: '-41,15,28.7,0,0,0',
  woods: '-57.3,21,60.2,0,0,20|thin:0.2',
  river: '43.4,42,49.6,-20,0,20|thin:0.2',
  moor: '-57.3,21,20.2,0,0,-20|thin:0.2',
  pines: '0.7,36,57.3,-20,0,-20|thin:0.2',
  gorge: '-3,16,-44,-6,0,0|nofog',
  farm: '12.9,23.5,40.3,0,1,-8',
  fair: '-49.1,20,34.4,0,2,0',
  roofs: '54.4,39,20.4,0,3,-5',
  market: '36.3,25,16.9,0,1,0',
  house: '29.5,29,56,14,2,-2',
  lighthouse: '-72.3,27,30.2,-15,6,-10',
  greenhouse: '14.2,27.8,43.1,0,3,-10',
  moon: '31,2.2,47,27.5,3.95,27',
  reef: '32.1,15,-5.5,14,1,-14|thin:0.15',
  crystal: '18,8,3,10,1,-8|exp:2.4',
  treehouse: '12.9,26.5,48.3,0,4,0',
  jungle: '-41,17,28.7,0,2,0',
  snowville: '-36.9,15.5,25.8,0,2,0',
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
