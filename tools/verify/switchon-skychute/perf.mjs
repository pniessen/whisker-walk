// Item 4: frame cost. The ?perf readout at Skyreach's start, with the parachute on and off, one cat and the couch (two pads).
import { open, sleep, enter } from './drive.mjs';
const runs = [['one, chute on', '/?skyreach=1&skychute=1&tv=1&perf', 1], ['one, chute off', '/?skyreach=1&skychute=0&tv=1&perf', 1],
  ['couch, chute on', '/?skyreach=1&skychute=1&tv=1&coop=1&perf', 2], ['couch, chute off', '/?skyreach=1&skychute=0&tv=1&coop=1&perf', 2]];
for (const [name, url, pads] of runs) {
  const p = await open({ url, pads, settings: { tv: true, couch: pads > 1 } });
  try {
    await enter(p);
    if (pads > 1) for (let n = 0; n < 6; n++) { await p.tap(0, 1); await sleep(1500); }
    await sleep(8000);
    const text = await p.ev(`(document.querySelector('#perf-readout')?.textContent || '').replace(/\\n/g, ' | ')`);
    const scene = await p.ev(`(() => { let m = 0, t = 0; window.__ww.session.scene?.traverse((o) => { if (o.isMesh && o.visible) { m++; const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position?.count || 0) / 3 * (o.isInstancedMesh ? o.count : 1); } }); return { meshes: m, tris: Math.round(t) }; })()`);
    console.log(name, '::', text, '::', JSON.stringify(scene));
    await p.shot(`perf-${name.replace(/[^a-z]+/g, '-')}`);
  } catch (e) { console.log(name, 'ERR', e.message); }
  await p.close();
}
