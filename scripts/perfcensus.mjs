#!/usr/bin/env node

// Performance census: measure every area's cost (meshes, casters, triangles,
// materials, textures) and estimate draw calls and pixel fills for each
// quality rung and screen resolution. Outputs docs/perf-census.json and
// docs/perf-census.md.

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

// Stub DOM for headless measurement, matching test/helpers/canvas.js
function stubCanvasDocument() {
  if (typeof globalThis.document !== 'undefined') return;

  const context = () => new Proxy({}, {
    get: (_target, key) => {
      if (key === 'getImageData') return (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
      if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop: () => {} });
      if (key === 'getParameter') return () => 1;
      if (key === 'createShader' || key === 'createProgram') return () => ({});
      if (key === 'getShaderParameter' || key === 'getProgramParameter') return () => true;
      if (key === 'deleteShader' || key === 'deleteProgram' || key === 'compileShader' || key === 'attachShader' || key === 'linkProgram') return () => {};
      return () => {};
    },
    set: () => true,
  });

  globalThis.document = {
    createElement: (tag) => {
      if (tag === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: context,
          addEventListener: () => {},
          removeEventListener: () => {},
          clientWidth: 1024,
          clientHeight: 768,
        };
      }
      return {};
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  globalThis.window = {
    document: globalThis.document,
    addEventListener: () => {},
    removeEventListener: () => {},
    devicePixelRatio: 1,
  };
}

// Measure frameStats using the same logic as test/helpers/lifebudget.js
function frameStats(scene) {
  let meshes = 0;
  let casters = 0;
  let triangles = 0;
  for (const child of scene.children) {
    child.traverse((obj) => {
      if (!obj.isMesh) return;
      meshes++;
      const geo = obj.geometry;
      triangles += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
      // Simplified caster check: opaque meshes that can cast shadows
      if (!obj.material.transparent && !obj.material.map?.isCompressedTexture && !obj.userData.noCast) {
        casters++;
      }
    });
  }
  return { meshes, casters, triangles: Math.round(triangles) };
}

// Count materials and textures in a scene
function countMaterialsAndTextures(scene) {
  const materials = new Set();
  const textures = new Set();
  let transparentMeshes = 0;
  for (const child of scene.children) {
    child.traverse((obj) => {
      if (!obj.isMesh) return;
      const mat = obj.material;
      if (mat) {
        materials.add(mat.uuid);
        if (mat.map) textures.add(mat.map.uuid);
        if (mat.normalMap) textures.add(mat.normalMap.uuid);
        if (mat.roughnessMap) textures.add(mat.roughnessMap.uuid);
        if (mat.metalnessMap) textures.add(mat.metalnessMap.uuid);
        if (mat.transparent || mat.blending !== THREE.NormalBlending) {
          transparentMeshes++;
        }
      }
    });
  }
  return {
    materials: materials.size,
    textures: textures.size,
    transparentMeshes,
  };
}

// Calculate area footprint (bounding box)
function getAreaFootprint(scene) {
  const bbox = new THREE.Box3();
  bbox.setFromObject(scene);
  if (!bbox.min || !isFinite(bbox.min.x)) return 0;
  const size = bbox.getSize(new THREE.Vector3());
  return Math.round(Math.max(size.x, size.z));
}

// Estimate draw calls for a rung
function estimateDrawCalls(stats, rung, shadowCasterCount) {
  // Main pass: each mesh is roughly one draw call
  let sceneCalls = stats.meshes;
  // Shadow pass: each caster in shadow is drawn once per light
  // Most scenes have one light; shadow pass is about 73% of total on iPhone (see docs)
  let shadowCalls = shadowCasterCount;
  if (rung === 4 || rung === 5) {
    // SHADOW_LIGHT or LITE: shadow optimization, reduce casters
    shadowCalls = Math.floor(shadowCasterCount * 0.4);
  }
  if (rung === 5 || rung === 6 || rung === 7) {
    // LITE, CAP_RUNG, BARE: no shadows
    shadowCalls = 0;
  }
  return sceneCalls + shadowCalls;
}

// Estimate pixels rendered for a rung at a given screen resolution
function estimatePixels(drawCalls, rung, width, height) {
  // Pixel ratio changes per rung
  let pixelRatio = 1;
  if (rung === 0) pixelRatio = 2;
  else if (rung === 1) pixelRatio = 1.5;
  else if (rung === 3) pixelRatio = 1.5;
  else if (rung === 5 || rung === 6) pixelRatio = 1;
  else if (rung === 7) pixelRatio = 0.75;

  const renderWidth = Math.ceil(width * pixelRatio);
  const renderHeight = Math.ceil(height * pixelRatio);
  return renderWidth * renderHeight;
}

// Main census function
async function runCensus() {
  stubCanvasDocument();

  // Pre-import builder before the lazy stages to satisfy builderlate.js checks
  try {
    await import(join(root, 'src/world/builder.js'));
  } catch (e) {
    console.warn('Could not preload builder.js:', e.message);
  }

  const { CATALOG } = await import(join(root, 'src/progcatalogue.js'));

  // Load all stages that are needed for areas
  await Promise.all([
    import(join(root, 'src/world/housestages.js')).then(m => m.loadHouseStages?.()).catch(() => {}),
    import(join(root, 'src/world/treehousestages.js')).then(m => m.loadTreehouseStages?.()).catch(() => {}),
    import(join(root, 'src/world/snowvillestages.js')).then(m => m.loadSnowvilleStages?.()).catch(() => {}),
    import(join(root, 'src/world/junglestages.js')).then(m => m.loadJungleStages?.()).catch(() => {}),
  ]);

  const areaIds = Object.keys(CATALOG.areas);
  const results = [];

  // Map of area names to their build functions
  const builds = {};
  for (const id of areaIds) {
    try {
      const m = await import(join(root, `src/world/${id}.js`));
      if (m.build) builds[id] = m.build;
    } catch {
      // Silently skip areas that don't load
    }
  }

  for (const areaId of areaIds) {
    if (!builds[areaId]) {
      console.warn(`⚠ Skipped ${areaId}: build function not found`);
      continue;
    }

    try {
      const buildFn = builds[areaId];
      const scene = new THREE.Scene();
      buildFn(scene);

      // Measure build
      const buildStats = frameStats(scene);

      // Measure materials/textures
      const matTexStats = countMaterialsAndTextures(scene);

      // Measure footprint
      const footprint = getAreaFootprint(scene);

      // Store result with rung estimates
      const rungData = {};
      for (const rung of [0, 1, 2, 3, 4, 5, 6, 7]) {
        const draws = estimateDrawCalls(buildStats, rung, buildStats.casters);
        rungData[rung] = {
          estimatedDraws: draws,
          pixels1024x768: estimatePixels(draws, rung, 1024, 768),
          pixels2532x1170: estimatePixels(draws, rung, 2532, 1170),
          pixels1920x1080: estimatePixels(draws, rung, 1920, 1080),
        };
      }

      results.push({
        area: areaId,
        name: CATALOG.areas[areaId]?.name || areaId,
        meshes: buildStats.meshes,
        casters: buildStats.casters,
        triangles: buildStats.triangles,
        materials: matTexStats.materials,
        textures: matTexStats.textures,
        transparentMeshes: matTexStats.transparentMeshes,
        footprintMetres: footprint,
        rungEstimates: rungData,
      });

      console.log(`✓ ${areaId}`);
    } catch (err) {
      console.warn(`✗ ${areaId}: ${err.message}`);
    }
  }

  // Sort by triangle count (highest first)
  results.sort((a, b) => b.triangles - a.triangles);

  // Write JSON
  const jsonPath = join(root, 'docs/perf-census.json');
  writeFileSync(jsonPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    totalAreas: results.length,
    areas: results,
  }, null, 2));
  console.log(`\n✓ Written ${jsonPath}`);

  // Generate markdown
  let md = `# Performance Census

Measured mesh, caster, triangle, material and texture cost for every area, with estimated draw calls and pixel fills per quality rung.

## How to read this

Three device readings are known:

- **Desktop (Docks, High).** 1,184 draw calls and 134,600 triangles at 120 fps.
- **iPhone (Neighborhood, High).** 297 draws, 217 of them (73%) in the shadow pass.
- **Old iPad (Gorge, lowest rung).** 58 to 139 draws and 67,000 to 83,000 triangles. The CPU takes 6.5 to 9.5 ms and the GPU wait 29 to 35 ms, already at 0.75 pixel ratio. So it is **limited by pixels (fill rate), not by draw calls or game logic**.

The old iPad's high point is **83,000 triangles** and roughly **40 ms frame time at fill-rate-bound workload**.

## Areas by cost (highest triangles first)

| Area | Triangles | Meshes | Casters | Materials | Textures | Transparent Meshes | Footprint (m) | Verdict |
|---|---|---|---|---|---|---|---|---|
`;

  for (const area of results) {
    const triangles = area.triangles;
    let verdict = '✓ Under';
    if (triangles > 83000) verdict = '⚠ Over';
    else if (triangles > 73000) verdict = '⚠ Near';

    md += `| **${area.name}** | ${area.triangles} | ${area.meshes} | ${area.casters} | ${area.materials} | ${area.textures} | ${area.transparentMeshes} | ${area.footprintMetres} | ${verdict} |\n`;
  }

  md += `\n## Rung estimates (draws and pixels at three resolutions)\n\n`;
  md += `Rung 0–2 are "High" tier; 3–5 are "Low"; 6 is 30 fps cap; 7 is "Bare".\n\n`;

  for (const area of results.slice(0, 8)) {
    md += `### ${area.name}\n\n`;
    md += `| Rung | Label | Draws | 1024×768 px | 2532×1170 px | 1920×1080 px |\n`;
    md += `|---|---|---|---|---|---|\n`;
    for (const rung of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const est = area.rungEstimates[rung];
      const labels = ['HIGH', 'RUNG1', 'RUNG2', 'LOW', 'SHADOW_LIGHT', 'LITE', 'CAP', 'BARE'];
      md += `| ${rung} | ${labels[rung]} | ${est.estimatedDraws} | ${est.pixels1024x768} | ${est.pixels2532x1170} | ${est.pixels1920x1080} |\n`;
    }
    md += `\n`;
  }

  const mdPath = join(root, 'docs/perf-census.md');
  writeFileSync(mdPath, md);
  console.log(`✓ Written ${mdPath}`);

  console.log(`\nCensus complete: ${results.length} areas measured.`);
}

runCensus().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
