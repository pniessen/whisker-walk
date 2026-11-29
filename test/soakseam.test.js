import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { install } from '../src/soakseam.js';
import { createDiagnostics } from '../src/diagnostics.js';
import { readSource } from './helpers/readsrc.js';

function fake() {
  const diag = createDiagnostics();
  diag.note('error', new Error('x'));
  diag.noteMemory({ memory: { geometries: 1, textures: 2 }, programs: [1] });
  diag.crumb('walk');
  const gl = { getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 7 }), getParameter: () => 'Fake GPU', isContextLost: () => false };
  const renderer = { info: { memory: { geometries: 10, textures: 4 }, programs: [1, 2, 3], render: { calls: 50, triangles: 9000 } }, getContext: () => gl };
  const session = { areaId: 'river', walkingOn: true, cat: { position: { x: 3, y: 0, z: -4 } }, perched: null, fair: { riding: { rideId: 'boat' } }, tier: { name: 'High' }, quest: { state: 'active', target: { x: 8, z: 9 } } };
  return { diag, renderer, session };
}

describe('the soak seam', () => {
  it('is absent until installed, and main.js installs it only for ?soak=1', () => {
    const t = {};
    expect(t.__wwSoak).toBeUndefined();
    const src = readSource('src/main.js');
    expect(src).toMatch(/if \(\/\[\?&\]soak=1\\b\/\.test\(location\.search\)\) import\('\.\/soakseam\.js'\)/);
    expect(/[?&]soak=1\b/.test('?a=1&soak=1')).toBe(true);
    expect(/[?&]soak=1\b/.test('?soak=10')).toBe(false);
  });

  it('installs the API on a fake renderer and reads it', () => {
    const f = fake(); const t = {};
    install({ renderer: f.renderer, getSession: () => f.session, diagnostics: f.diag, getRung: () => 2 }, t);
    const a = t.__wwSoak;
    expect(a.info()).toEqual({ geometries: 10, textures: 4, programs: 3, calls: 50, triangles: 9000 });
    expect(a.where()).toEqual({ area: 'river', phase: 'walk', x: 3, z: -4, seated: false, ride: 'boat', rung: 2, tier: 'High' });
    expect(a.goal()).toEqual({ x: 8, z: 9 });
    expect(a.gl()).toEqual({ renderer: 'Fake GPU', lost: false });
    const d = a.diag();
    expect(d.entries).toHaveLength(1);
    expect(d.memory).toHaveLength(1);
    expect(d.crumbs).toEqual(['walk']);
  });

  it('is read-only: calling everything twice changes nothing', () => {
    const f = fake(); const t = {};
    const a = install({ renderer: f.renderer, getSession: () => f.session, diagnostics: f.diag, getRung: () => 1 }, t);
    const snap = () => JSON.stringify([f.renderer.info, f.session, f.diag.entries(), f.diag.memory(), f.diag.crumbs(), f.diag.total, f.diag.version]);
    const before = snap();
    for (let i = 0; i < 2; i++) for (const k of Object.keys(a)) a[k]();
    expect(snap()).toBe(before);
    expect(Object.isFrozen(t.__wwSoak)).toBe(true);
    // answers are copies: editing one never reaches the game
    a.diag().entries[0].message = 'changed';
    expect(snap()).toBe(before);
  });

  it('where() on stub sessions: home, paused, seated, no goal', () => {
    let s = null;
    const a = install({ renderer: fake().renderer, getSession: () => s, diagnostics: fake().diag, getRung: () => undefined }, null);
    expect(a.where()).toMatchObject({ area: null, phase: 'home', x: null, seated: false, ride: null, rung: null });
    expect(a.goal()).toBeNull();
    s = { areaId: 'farm', walkingOn: false, cat: { position: { x: 1, z: 2 } }, perched: { id: 'p' } };
    expect(a.where()).toMatchObject({ area: 'farm', phase: 'paused', seated: true, ride: null });
    expect(a.goal()).toBeNull();
  });
});
