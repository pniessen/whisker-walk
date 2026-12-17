// The parts of a walk that start-up never needs: weather, the friends' ghosts, the yard dog, the kitten
// and the race (the strip tiles ride with walkrival.js, which holds the fight camera they read). They are one lazy chunk, fetched beside a place's own chunk (world/areas.js puts it in every
// pack's `life.walk`), so the first screen does not carry them. walk.js reads them from there when a walk
// starts; nothing else imports this file.
export { rollWeather, createWeather, rainPuddleSpots } from '../weather.js';
export { rollGhosts, createGhosts } from '../ghosts.js';
export { buildDuck } from '../duckmodel.js'; // (importing it hands critters.js the duck)
export { createYardDog } from '../yarddog.js';
export { kittenPlan, createKittenEncounter } from '../kitten.js';
export { raceCourse, createRace } from '../race.js';
export { startGrowthWatch } from '../catstats/grow.js';
export { growthCardHtml } from '../catstats/growcard.js';
export { watchSummaryCard } from '../ui/summaryfit.js';
import './walkreach.js';
