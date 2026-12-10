import { it, beforeAll } from 'vitest';
import { walkHarness, areas, anything } from './helpers/walkharness.js';
import { jobPage as page } from './helpers/jobpage.js';
import { createInteractions } from '../src/game/interactions.js';

beforeAll(async () => { globalThis.location = { search: '' }; globalThis.document = page(); await areas.ensureAll(['seaside']); }, 120_000);

it('repro', async () => {
  const save = (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push('seaside'); p.setArea('seaside'); };
  for (let v = 0; v < 4; v++) {
    const h = walkHarness({ save: (p) => { save(p); p.state.walks.seaside = v; } });
    await h.w.startWalkWhenReady({ areaOverride: 'seaside' });
    const s = h.getSession();
    const frame = (n, at) => { for (let i = 0; i < n; i++) { if (at) s.cat.position.set(at.x, 0, at.z); s.job?.update(0.05, i * 0.05, s.cat.position, h.camera, s); s.errands?.update(0.05, i * 0.05); s.toy.update(0.05, s.areaData.bounds); } };
    const inter = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => s, getIsTouch: () => false, player: anything({ swimming: false, inWater: false, perchY: 0, forward: () => new (s.cat.position.constructor)(0, 0, -1) }), progression: h.progression, log: anything({ count: () => 0 }), hud: anything(), audio: anything(), catVoice: () => {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {} });
    const out = [`visit ${v} job=${s.job?.recipe?.id} active=${s.job?.active} troubles=${s.job?.troubles?.length} yarn=${s.toy.mesh.position.toArray()}`];
    if (v === 0) { for (const j of ['job']) { s[j]?.dispose?.(); s[j] = null; } } else frame(80, { x: 16.8, z: 27.5 });
    out.push(`after notice job=${s.job?.recipe?.id} active=${s.job?.active}`);
    for (const [name, at] of [['parcel', { x: 16, z: 19 }], ['stalk', { x: -18, z: 2 }], ['yarnA', { x: -26, z: 18.6 }], ['yarnB', { x: 20.4, z: 24.4 }]]) {
      s.toy.placeAt(name.startsWith('yarn') ? at : { x: 0, z: 40 });
      frame(10, { x: at.x, z: at.z + 0.9 });
      inter.updateInteractions(s);
      const takes = Object.fromEntries(['lend', 'stalk', 'hop', 'sniff', 'brave'].map((k) => [k, s.errands?.[k]?.cue().take ? 'STAR' : '-']));
      out.push(`${name}: prompt=${s.prompt?.kind} stepNear=${s.stepNear} takes=${JSON.stringify(takes)} states=${['race', 'lend', 'stalk', 'hop', 'brave'].map((k) => `${k}:${s.errands?.[k]?.state}`).join(',')}`);
    }
    frame(80, { x: 0, z: 40 }); s.toy.placeAt({ x: -26, z: 18.6 }); frame(6, { x: -25.4, z: 18.4 }); frame(6, { x: -26, z: 19.5 }); inter.updateInteractions(s); out.push(`after passing the hop mark: hop=${s.errands.hop.state} prompt=${s.prompt?.kind} stepNear=${s.stepNear}`);
    process.stdout.write(`${out.join('\n')}\n`);
    h.w.endWalk();
  }
}, 120_000);
