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
