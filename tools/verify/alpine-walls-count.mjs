// Prints the triangle count of the walls pass (high / low). node tools/verify/alpine-walls-count.mjs
import * as THREE from 'three';
import { makeAcc } from '../../src/world/alpinestone.js';
import { wallsAll } from '../../src/world/alpinewalls.js';
for (const low of [false, true]) { const acc = makeAcc(low); wallsAll(acc); console.log(low ? 'low' : 'high', acc.triangles()); }
void THREE;
