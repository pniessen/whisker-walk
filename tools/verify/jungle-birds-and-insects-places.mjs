// Prints where the birds and insects of junglewings.js stand. node tools/verify/jungle-birds-and-insects-places.mjs
const w = await import('../../src/world/junglewings.js');
console.log(JSON.stringify(w.birdPlaces().map((b) => [b.kind, b.x, b.z])), JSON.stringify(w.insectPlaces().map((i) => [i.kind, i.x, +i.y.toFixed(2), i.z])));
