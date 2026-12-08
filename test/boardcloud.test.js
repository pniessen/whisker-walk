import { describe, it, expect } from 'vitest';
import { boardCloudProblem } from '../vite.config.js';

describe('the public Board build needs the cloud settings', () => {
  const env = { VITE_SUPABASE_URL: 'https://abcd.supabase.co', VITE_SUPABASE_ANON_KEY: 'anon-key' };
  it('refuses mode board without them', () => {
    expect(boardCloudProblem('board', {})).toMatch(/cloud saves/);
    expect(boardCloudProblem('board', { ...env, VITE_SUPABASE_ANON_KEY: '' })).toMatch(/ANON_KEY/);
  });
  it('passes mode board with them', () => {
    expect(boardCloudProblem('board', env)).toBeNull();
  });
  it('lets board-family and every other mode build with none', () => {
    for (const m of ['board-family', 'family', 'production', 'ios']) expect(boardCloudProblem(m, {})).toBeNull();
  });
});

describe('Advanced settings says which edition this is', () => {
  it('names the edition and whether cloud saves are in it', async () => {
    const { editionLine } = await import('../src/tutorialwords.js');
    expect(editionLine(true)).toMatch(/Cloud saves: on/);
    expect(editionLine(false)).toMatch(/Cloud saves: off/);
  });
  it('is drawn in the Advanced fold, not a For grown-ups door', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/ui/settingsadvanced.js')).toContain('editionLine(!!cloudOn)');
  });
});
