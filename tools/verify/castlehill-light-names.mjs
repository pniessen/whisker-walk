// Lists the built scene's meshes (name, vertices, whether they carry a colour attribute) and the light decals, headless. node tools/verify/castlehill-light-names.mjs
import { createServer } from 'vite';
const server = await createServer({ root: process.cwd(), server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const THREE = await server.ssrLoadModule('three');
const { loadCastlehillStages } = await server.ssrLoadModule('/src/world/castlehillstages.js');
const { build } = await server.ssrLoadModule('/src/world/castlehill.js');
const L = await server.ssrLoadModule('/src/world/castlehilllight.js');
await loadCastlehillStages();
const scene = new THREE.Scene();
build(scene, {});
for (const m of scene.children) if (m.isMesh) console.log(m.name, m.geometry.attributes.position.count, !!m.geometry.attributes.color, m.userData.castlehillLit ? 'LIT' : '');
for (const r of ['high', 'low', 'lite']) { const d = L.buildLightDecals(r); console.log(r, d.tris, d.discs.length, d.discs.filter((x) => x.kind !== 'shade').length); }
await server.close();
process.exit(0);
