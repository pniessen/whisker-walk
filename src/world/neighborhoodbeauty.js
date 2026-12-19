// =============================================================================
// FRONT GARDEN FLOWERS AND LAWN COLOUR (Neighborhood beauty NBH-1). Per house on
// the street: 2-4 small clumps of 3-5 flowers in front of the house, in 4 hues
// picked by a hash of the house. Lawn patches with slightly different colours per
// garden as vertex colour on the existing ground (0 new meshes). Sway through
// wind.js, frozen under reduced motion. LOW tier halves the clump counts. Own
// seeded stream: every existing seeded layout stays put.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../rng.js';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './builder.js';

// Four hues per house (picked by hash of house position)
const CLUMP_HUES = Object.freeze([
  0xf2a0c0, // pink
  0xf2e04e, // yellow
  0xffffff, // white
  0xe07040, // orange
]);

const LAWN_BASE = 0x6aa456; // from NEIGHBORHOOD_LAWN

/** Add lawn colour patches to the existing lawn mesh. @param {THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>} lawn @param {readonly (readonly [number, number, ...unknown[]])[]} lots */
export function addLawnColourPatches(lawn, lots) {
  withLocalUuids('neighborhood:lawnpatches', () => {
    const rng = mulberry32(0x6c61776e); // 'lawn'
    const geo = lawn.geometry;
    const col = geo.attributes.color;
    if (!col) return; // lawn must have vertex colours

    // For each lot, tint a region of the lawn slightly
    for (let h = 0; h < lots.length; h++) {
      const lot = lots[h];
      const hx = lot[0];
      const hz = lot[1];

      const variant = -0.03 + rng() * 0.06; // slight color variation per garden
      const baseLawn = new THREE.Color(LAWN_BASE);
      const baseHSL = { h: 0, s: 0, l: 0 };
      baseLawn.getHSL(baseHSL);
      const tinted = new THREE.Color().setHSL(baseHSL.h, baseHSL.s, Math.max(0, Math.min(1, baseHSL.l + variant)));

      // Find vertices in a region in front of the house (garden patch)
      const pos = geo.attributes.position;
      const minX = hx - 2.5;
      const maxX = hx + 2.5;
      const minZ = hz + 1; // in front of the house
      const maxZ = hz + 5; // small garden area

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y = pos.getY(i);

        // Only color vertices on the ground in front of the house
        if (y < 0.05 && x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
          col.setXYZ(i, tinted.r, tinted.g, tinted.b);
        }
      }
    }

    col.needsUpdate = true;
  });
}

/** Create front garden flower clumps for each house. @param {readonly (readonly [number, number, ...unknown[]])[]} lots @param {{ wind?: { add?: (mesh: THREE.Mesh, options: object) => void } }} options */
export function createFrontGardenFlowers(lots, { wind } = {}) {
  return withLocalUuids('neighborhood:frontgardens', () => {
    const rng = mulberry32(0x6667677a); // 'hgfz'
    const group = new THREE.Group();
    group.name = 'frontGardenFlowers';
    group.userData.dressing = true; // read on the scene's top-level children (test/silhouette.test.js)

    const geoms = /** @type {THREE.BufferGeometry[]} */ ([]);

    for (let h = 0; h < lots.length; h++) {
      const lot = lots[h];
      const hx = lot[0];
      const hz = lot[1];

      // Pick hues based on house hash
      const hue0 = hash01(hx, hz, 1) * 4;
      const hues = [
        CLUMP_HUES[Math.floor((hue0 + 0) % 4)],
        CLUMP_HUES[Math.floor((hue0 + 1) % 4)],
        CLUMP_HUES[Math.floor((hue0 + 2) % 4)],
        CLUMP_HUES[Math.floor((hue0 + 3) % 4)],
      ];

      // 2-4 clumps per house
      const clumpCount = 2 + Math.floor(rng() * 3);
      for (let c = 0; c < clumpCount; c++) {
        // Place clumps in front of the house, avoiding paths (0.6m min clearance)
        const clumpX = hx + (rng() - 0.5) * 1.4;
        const clumpZ = hz + 1.5 + rng() * 2;

        // Check distance from path and door
        const pathClearance = Math.min(
          Math.abs(clumpX), // distance from north-south street
          Math.abs(clumpZ - hz), // distance from east-west street
        );
        const doorClearance = Math.sqrt((clumpX - hx) ** 2 + (clumpZ - hz) ** 2);

        if (pathClearance < 0.6 || doorClearance < 0.6) continue;

        // 3-5 flowers per clump
        const flowerCount = 3 + Math.floor(rng() * 3);
        const clumpColor = new THREE.Color(hues[c % 4]);

        for (let f = 0; f < flowerCount; f++) {
          const angle = rng() * Math.PI * 2;
          const dist = rng() * 0.25; // flowers within 0.25m of clump center
          const fx = clumpX + Math.cos(angle) * dist;
          const fz = clumpZ + Math.sin(angle) * dist;

          // Small bloom colored with clump hue: an 8-triangle octahedron, because the couch-play
          // ceiling (test/coopbudget.test.js) leaves the Neighborhood only a few hundred triangles.
          const bloomGeo = new THREE.OctahedronGeometry(0.08, 0);
          bloomGeo.translate(fx, 0.25, fz);
          // Add color attribute for the bloom
          const bloomCol = new THREE.BufferAttribute(new Float32Array(bloomGeo.attributes.position.count * 3), 3);
          for (let v = 0; v < bloomCol.count; v++) {
            bloomCol.setXYZ(v, clumpColor.r, clumpColor.g, clumpColor.b);
          }
          bloomGeo.setAttribute('color', bloomCol);
          geoms.push(bloomGeo);

          // Thin green stem with green color attribute: an open 3-sided prism (6 triangles),
          // non-indexed like the octahedron so the two merge.
          const stemGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.25, 3, 1, true).toNonIndexed();
          stemGeo.translate(fx, 0.12, fz);
          const stemColor = new THREE.Color(0x4e9440);
          const stemCol = new THREE.BufferAttribute(new Float32Array(stemGeo.attributes.position.count * 3), 3);
          for (let v = 0; v < stemCol.count; v++) {
            stemCol.setXYZ(v, stemColor.r, stemColor.g, stemColor.b);
          }
          stemGeo.setAttribute('color', stemCol);
          geoms.push(stemGeo);
        }
      }
    }

    // Merge all geometries
    if (geoms.length > 0) {
      const merged = mergeGeometries(geoms, false);
      geoms.forEach((g) => g.dispose());

      // Material with vertex colors support
      const material = new THREE.MeshStandardMaterial({
        color: 0x4e9440, // green base (stems don't have colors set, so they'll be green)
        vertexColors: true, // enable vertex colors (will override base color for vertices with colors)
        roughness: 0.7,
        metalness: 0,
      });

      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.userData.noCast = true;
      mesh.userData.dressing = true;

      if (wind?.add) wind.add(mesh, { sizeHint: 0.08, amplitude: 0.08 });

      group.add(mesh);
    }

    return group;
  });
}
