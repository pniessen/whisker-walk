// Harvest Hollow, stage b (empty until it is drawn): fills ST.b when it loads (hollowstages.js).
import { ST } from './hollowstages.js';

ST.b = Object.freeze({ draw() {}, colliders: () => [] });
