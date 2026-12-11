// The places' miniatures as the world map fetches them: a lazy chunk of their own (landmarks.js, landmarks2.js), so the map's chunk has
// room for new places. An entry of its own because the board style imports landmarks.js too (scripts/buildjson.mjs budgets it by this name).
export { drawLandmark } from './landmarks.js';
