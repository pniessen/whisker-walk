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
