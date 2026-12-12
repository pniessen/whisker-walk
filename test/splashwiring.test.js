// The loading screen is wired: the page's own script reaches splash3d.js for ?splash=3d. The 3-D cat once sat in the repo with nothing
// importing it, so the switch did nothing. This walks the real chain (index.html -> gate.js -> boot.js -> render3d.js -> splash3d.js)
// with only the 3-D scene itself faked.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';

const scene = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock('../src/splash/splash3d.js', () => ({ createSplash3d: scene.create }));

/** A page as index.html's inline script leaves it: `__splashHide` set only when a show is asked for. */
function page(search, asked) {
  const host = { classList: { add() {}, remove() {} }, addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ width: 0, height: 0 }) };
  const stage = { style: { removeProperty() {} } };
  const doc = { readyState: 'loading', getElementById: (id) => (id === 'splash' ? host : id === 'splash-stage' ? stage : null), querySelector: () => null };
  host.ownerDocument = doc;
  const win = { location: { search }, matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, setTimeout: (f, ms) => (ms ? 1 : setTimeout(f, 0)), clearTimeout() {}, ...(asked ? { __splashHide: vi.fn() } : {}) };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
}

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); scene.create.mockReset(); });

describe('?splash=3d loads and starts the 3-D splash', () => {
  it('index.html runs gate.js ahead of the game', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const at = html.indexOf('<script type="module" src="/src/splash/gate.js">');
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(html.indexOf('src="/src/main.js"'));
  });
  it('the chain reaches splash3d.js and starts it', async () => {
    const start = vi.fn();
    scene.create.mockReturnValue({ onDone: null, start, skip() {}, dispose() {} });
    page('?splash=3d', true);
    const { splashBooted } = await import('../src/splash/gate.js');
    await splashBooted;
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(1), { timeout: 10000 });
  });
  it('with no show asked for, nothing more is loaded', async () => {
    page('', false);
    const { splashBooted } = await import('../src/splash/gate.js');
    await splashBooted;
    await new Promise((r) => setTimeout(r, 50));
    expect(scene.create).not.toHaveBeenCalled();
  });
});

// A wide screen shows past the drawing's edges (the stage overflows), so anything parked "off screen" must be hidden until its own show starts.
describe('the drawn cat and butterfly are hidden while parked', () => {
  const css = readFileSync('src/splash/flat.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const hidden = [...css.matchAll(/([^{}]+)\{[^{}]*visibility:\s*hidden[^{}]*\}/g)].flatMap((m) => m[1].split(',').map((s) => s.trim()));
  it('the cat: hidden under the 3-D show (no ending set), seen when an ending or the still pose is set', () => {
    expect(hidden).toContain('#splash-stage:not([data-e]):not(.rm) #walker');
  });
  it('the kitten: parked with her', () => {
    expect(hidden).toContain('#splash-stage:not([data-e]):not(.rm) #kwalker');
  });
  it('the butterfly: only ending 4 shows it', () => {
    expect(hidden).toContain('#splash-stage:not([data-e="4"]) #bf');
  });
});
