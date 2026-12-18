// =============================================================================
// SUNSET SAVANNA (slice 1: layout + trail). Every coordinate of the walkable savanna: the ground, the watering hole, the kopje
// (rock outcrop), the tall-grass patch, the gazelle ribbon line, the acacias, the safari trail and its stops, Zuri's den at the
// kopje's foot, and the cat's arrival: pure data and pure functions (no THREE, no clock, no Math.random; the scatters use seeded streams).
// savanna.js draws from these; test/savanna.contract.test.js reads them. North is -z, east is +x, metres.
// =============================================================================

import { mulberry32 } from '../rng.js';

export const SAVANNA_NAME = 'Sunset Savanna';
export const SAVANNA_BOUNDS = Object.freeze({ minX: -55, maxX: 55, minZ: -55, maxZ: 55 });
export const SAVANNA_SPAWN = Object.freeze({ x: -40, z: 45 }); // arrival on the trail from the south-west

// ---- Watering hole (irregular oval, centre) -------------------------------------------------------------------------------------
export const HOLE = Object.freeze({ cx: 0, cz: 0, rx: 15, rz: 7, mudR: 2 }); // centre, semi-axes, mud ring radius

// ---- Kopje (stepped rock outcrop, north-west) -----------------------------------------------------------------------------------
export const KOPJE = Object.freeze({
  baseX: -25,
  baseZ: -20,
  steps: [
    { x: -25, z: -20, r: 6, h: 0.8 }, // base
    { x: -25, z: -20, r: 4, h: 1.8 }, // mid
    { x: -25, z: -20, r: 2, h: 2.8 }, // top
  ],
  topPerch: { x: -25, z: -20, y: 2.8, r: 1.5, rTop: 0.6 }, // perch at the top for photo job
  rampX: -20, // ramp starts east of the base, runs up to the top
  rampZ: -20,
});
export const KOPJE_DEN = Object.freeze({ x: -27, z: -16, r: 1.2, doorR: 0.4 }); // hollow mouth at kopje's foot

// ---- Tall-grass patch (south-east, stalk job) ------------------------------------------------------------------
export const TALL_GRASS_PATCH = Object.freeze({ minX: 30, maxX: 42, minZ: 25, maxZ: 33 });

// ---- Gazelle ribbon line (east-west run on plains) ---------------------------------------------------------------
export const RIBBON_LINE = Object.freeze({ x1: 20, z1: 15, x2: 60, z2: 15, poleR: 0.3 }); // flat run, 40 m long (or just one pole for now)

// ---- Acacias (flat-topped trees, scattered) -------------------------------------------------------------------------------------
function acacia(x, z, s) {
  return Object.freeze({ x, z, s });
}
export const ACACIAS = Object.freeze([
  acacia(-35, 10, 1.1), acacia(-10, 15, 0.95), acacia(10, 20, 1.0), acacia(25, 10, 0.9),
  acacia(-40, -5, 1.05), acacia(-15, -10, 1.15), acacia(15, -15, 0.95), acacia(35, -10, 1.0),
  acacia(-45, 25, 0.85), acacia(0, 35, 1.1), acacia(40, 25, 0.95), acacia(45, -25, 1.0),
  acacia(-20, 30, 0.9), acacia(30, -30, 1.05), acacia(10, -35, 0.95), acacia(-30, -35, 1.0),
  acacia(20, 35, 0.85), acacia(35, 15, 1.1), acacia(-35, -25, 0.95), acacia(45, 10, 1.0),
  acacia(-10, 40, 0.9), acacia(25, -20, 1.05), acacia(-50, 0, 0.85), acacia(50, 20, 1.0),
  acacia(0, -40, 0.95), acacia(-25, 15, 1.1), acacia(15, 25, 0.9), acacia(40, -15, 1.0),
]);

// ---- Colliders (solids: trees, rock, den) --------------------------------------------------------------------------------------
export function savannaColliders() {
  const cols = [];

  // Kopje steps
  for (const step of KOPJE.steps) {
    cols.push({ x: step.x, z: step.z, r: step.r - 0.3 });
  }

  // Acacias (tree trunks)
  for (const acc of ACACIAS) {
    cols.push({ x: acc.x, z: acc.z, r: 0.35 * acc.s });
  }

  // Den mouth
  cols.push({ x: KOPJE_DEN.x, z: KOPJE_DEN.z, r: KOPJE_DEN.r - 0.2 });

  return cols;
}

// ---- The look (colours and atmosphere) -----------------------------------------------------------------------------------------
export const LOOK = Object.freeze({
  top: 0x87ceeb, horizon: 0xf5deb3, // clear blue over pale sand horizon
  grass: 0xc4a747, soil: 0x8b7355, // golden savanna grass; hole's mud
  sunColor: 0xffa500, sunIntensity: 0.9, hemiSky: 0xe8d4a2, hemiIntensity: 0.65, envScale: 0.5, fogNear: 40, fogFar: 150,
  mudTint: Object.freeze([1.0, 0.95, 0.85]), // slight warm tint for mud
});

// ---- Points of interest (walk gnome spots) --------------------------------------------------------------------------------------
export const SAVANNA_POIS = Object.freeze([
  [-40, 45], // arrival
  [-25, -20], // kopje top
  [0, 0], // hole
  [35, 15], // acacia grove
  [-27, -16], // den
  [30, 28], // tall grass
].map(([x, z]) => Object.freeze({ x, z })));

// ---- Ground tint function: golden grass, mud ring ---------------------------------------------------------------
export function savannaGroundTint(x, z) {
  const c = [1, 1, 1]; // start white

  // Mud ring around hole
  const holeDist = Math.hypot(x - HOLE.cx, z - HOLE.cz);
  const mudStart = Math.sqrt(HOLE.rx * HOLE.rz);
  const mudEnd = mudStart + HOLE.mudR;
  if (holeDist >= mudStart - 0.5 && holeDist <= mudEnd + 0.5) {
    const mudBlend = Math.max(0, Math.min(1, (holeDist - (mudStart - 0.5)) / (HOLE.mudR + 1)));
    c[0] = 1 + (LOOK.mudTint[0] - 1) * mudBlend;
    c[1] = 1 + (LOOK.mudTint[1] - 1) * mudBlend;
    c[2] = 1 + (LOOK.mudTint[2] - 1) * mudBlend;
  }

  // Tall grass patch (darker, bare earth)
  const patchDist = Math.max(
    TALL_GRASS_PATCH.minX - x,
    x - TALL_GRASS_PATCH.maxX,
    TALL_GRASS_PATCH.minZ - z,
    z - TALL_GRASS_PATCH.maxZ,
  );
  if (patchDist <= 0) {
    // Inside patch: more brown
    c[0] *= 0.9; c[1] *= 0.85; c[2] *= 0.8;
  }

  return c;
}
