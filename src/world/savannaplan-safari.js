// Safari trail plan: path segments and stops for the cartride (later slice adds animals and cart)
// Used by savannaplan.js and later by savannalife.js when the cart is added.

export const SAFARI_PATH_SEGMENTS = Object.freeze([
  [-35, 20, -35, -20],  // west leg
  [-35, -20, 20, -25],  // south leg
  [20, -25, 35, 10],    // east leg
  [35, 10, 10, 30],     // north-east to north-west
  [10, 30, -35, 20],    // close to start
]);

export const SAFARI_STOPS = Object.freeze([
  { name: 'Gate', s: 0.0, desc: 'The safari begins' },
  { name: 'Zebra Bend', s: 0.2, desc: 'Watch the zebras graze' },
  { name: 'Giraffe Grove', s: 0.4, desc: 'Giraffes browse the trees' },
  { name: 'Rhino Rock', s: 0.65, desc: 'A resting rhino' },
  { name: 'Sundown Hole', s: 0.9, desc: 'The gathering at dusk' },
]);
