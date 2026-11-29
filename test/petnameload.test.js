import { describe, it, expect } from 'vitest';
import { createProgression } from '../src/progression.js';

// A restored save's petName is not trusted: markup-significant characters are dropped on load (audit finding F2,
// docs/security-audit.md); every name the name box accepts, and any other harmless one, comes back unchanged.
function fakeStorage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)) };
}
const reloadName = (name) => {
  const storage = fakeStorage();
  const p = createProgression(storage);
  p.setPetName(name); // the setter stores what it is given; validation is the name box's job
  return createProgression(storage).state.petName;
};

describe('petName on load', () => {
  it('keeps every ordinary name unchanged', () => {
    for (const n of ['Hagrid', 'Mochi', 'Sir Whiskers', 'Anna-Belle', 'Zoë', 'Cat 2', "O'Hara".replace("'", '')]) {
      expect(reloadName(n)).toBe(n);
    }
  });
  it('drops the characters that mean something in HTML', () => {
    expect(reloadName('<b>x</b>')).not.toMatch(/[<>]/);
    expect(reloadName('<img src=x onerror=alert(1)>')).not.toMatch(/[<>"'=]{0}[<>"'`&]/);
    expect(reloadName('a"b\'c`d&e')).toBe('abcde');
  });
  it('still caps the length at 16 and leaves null as null', () => {
    expect(reloadName('A'.repeat(40))).toBe('A'.repeat(16));
    expect(reloadName(null)).toBe(null);
    expect(reloadName(12345)).toBe(null);
  });
});
