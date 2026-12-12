import * as R from './src/world/roofsplan.js';

const area = R.roofsArea();

console.log('Checking landing options from garages (11.4, 31.5, GARAGE 2.8):\n');

console.log('Option 1: Land on shed (y=2.0, dy=-0.8) - TOO SHORT (need 0.9)');
console.log('  Take-off: (11.4, 31.5)');
console.log('  Possible landing: (14.5, 31.5)');
console.log('  Distance: 3.1 m - TOO FAR (need 2.5 m)\n');

console.log('Option 2: Land on bunker level (y=1.2, dy=-1.6)');
console.log('  Bunker-4 is at x -13.3, z 20.8-20.9 - too far away');
console.log('  Bunkers only at k=1,4,8,12 (extensions 1,4,8,12)\n');

console.log('Option 3: Land on ground level (y=0, dy=-2.8)');
console.log('  Alley starts at z=34, so landing must be z >= 34');
console.log('  Distance from (11.4, 31.5) to (11.4, 34): 2.5 m - AT LIMIT');
const y34 = area.ground.y(11.4, 34);
const y34_1 = area.ground.y(11.4, 34.1);
console.log(`  Ground at (11.4, 34.0): y = ${y34.toFixed(2)}`);
console.log(`  Ground at (11.4, 34.1): y = ${y34_1.toFixed(2)}`);
