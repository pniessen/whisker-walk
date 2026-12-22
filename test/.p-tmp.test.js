import { it, vi } from 'vitest';
const { canvasDocument } = await import('./helpers/canvas.js');
vi.stubGlobal('document', canvasDocument());
const { loadWorld } = await import('./helpers/gaterules.js');
it('p', async () => { try { await loadWorld('granite'); } catch (e) { console.log(String(e.stack).split('\n').slice(0, 5).join('\n')); } });
