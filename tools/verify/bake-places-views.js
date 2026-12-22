// The chosen close-up camera of each place's card picture (owner steer 2026-12-06: one or two iconic details per card),
// 'px,py,pz,lx,ly,lz|flags' in world metres (flags: nofog, thin:K, exp:E; see bake-places.html). Picked from the two candidates
// per place in bake-places-closeups.js; seaside and jungle were aimed by hand. Edit a row and run
// `node scripts/bake-places.mjs --only <id>` to re-bake one place.
export const PLACE_VIEWS = {
  neighborhood: '-9.5,1.2,35.5,-10.2,1.5,33|thin:0.3',
  park: '-26,2.5,14,-10,1,0|thin:0.3',
  seaside: '12.5,1.2,21,17.2,1.3,22.2|thin:0.3',
  den: '-1,0.35,3.2,-5.5,0.8,-0.5',
  docks: '10,2,6,14,2.5,0|thin:0.3',
  woods: '-1,1.5,-8,-5,0.5,-12|thin:0.3',
  river: '-26,1,17,-30,0.3,12|thin:0.3',
  moor: '-4,3,-12,-18,3,-30|thin:0.3',
  pines: '-2,2.5,-4,-14,3.5,-26|thin:0.3',
  canyon: '-48,3,4,-20,4,-1|thin:0.3',
  gorge: '-4,2,-8,-9,0.5,-16|thin:0.3',
  farm: '12,2.8,-3,0,2,-15|thin:0.3',
  fair: '7,1.5,6,0,2,0|thin:0.3',
  roofs: '12,10,0,26,13,-17',
  market: '7.5,1.6,0,12,1,0',
  house: '-6,1.5,8,-14,1,2',
  lighthouse: '-4,9,8,-15,11,-9|thin:0.3',
  greenhouse: '0,1.6,6,0,2.5,-4|thin:0.3',
  moon: '30,1.0,44,27.5,3.2,34',
  reef: '12,2,-7,14,1,-14|thin:0.15',
  crystal: '10.5,1.5,1.5,8,2.2,-1.5|thin:0.1,exp:2.4',
  treehouse: '6,2,10,0,6,0|thin:0.3',
  jungle: '-14,1.6,24,-8,3.5,15|thin:0.3',
  snowville: '5,1.5,6,0,1.5,0|thin:0.3',
  savanna: '-8,2.2,-4,-27,2.2,-25|thin:0.3',
  kettlequay: '20,1.8,34,-10,2.2,10|thin:0.3',
  chimneyvale: '-12,2.4,8,-2,5.5,-22|thin:0.3',
  railwayhalt: '-22,2.6,14,-2,1.4,-2|thin:0.3',
  piratecove: '-14,3.2,31,3,1.5,-12',
  tidepoolcove: '0,2.4,-15,2,0.4,8|thin:0.3',
  mangroveboardwalk: '-50,3.4,3,-22,1.6,-1|thin:0.3',
  skyreach: '14,9,26,20,0,-2',
  granite: '-50,6,30,12,12,-30|thin:0.3',
  tinytown: '-10,7,20,6,0,-4|thin:0.3', // the toy table from the south-west: the felt, the tunnel hill and the train loop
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
