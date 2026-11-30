import { describe, it, expect } from 'vitest';
import { summarize, renderJobLog } from '../src/jobs/logview.js';


// A tiny stand-in for the DOM (the project has no jsdom): enough for createElement/append/textContent.
class N {
  constructor(tag) { this.tag = tag; this.kids = []; this._t = ''; this.ownerDocument = { createElement: (t) => new N(t) }; }
  set textContent(v) { this._t = String(v); this.kids = []; }
  get textContent() { return this._t + this.kids.map((k) => k.textContent).join(''); }
  append(...n) { this.kids.push(...n); }
  get firstChild() { return this.kids[0]; }
  get lastChild() { return this.kids[this.kids.length - 1]; }
  get innerHTML() { return this.textContent; }
  all(tag) { return this.kids.flatMap((k) => [...(k.tag === tag ? [k] : []), ...k.all(tag)]); }
  querySelectorAll(sel) { return sel === 'tbody tr' ? this.all('tbody').flatMap((b) => b.kids) : this.all(sel); }
  querySelector(sel) { return this.all(sel)[0] ?? null; }
}
const div = () => new N('div');

const step = (job, s, secs, rung = 0, retries = 0) => ({ t: 'step', job, step: s, secs, rung, retries });
const end = (job, outcome) => ({ t: 'job', job, outcome });
const LOG = [
  step('docks-sardine', 0, 10, 0), step('docks-sardine', 1, 40, 2, 1), end('docks-sardine', 'done'),
  step('docks-sardine', 0, 30, 1), step('docks-sardine', 1, 60, 3, 2), end('docks-sardine', 'left'),
  step('docks-sardine', 0, 20, 0), end('docks-sardine', 'done'),
  step('woods-x', 0, 5, 0), end('woods-x', 'left'),
];
const fakeStore = (v) => ({ getItem: () => v, setItem() {}, removeItem() {} });

describe('job log view', () => {
  it('summarizes per job: finished, left, median secs, top rung, retries', () => {
    const s = summarize(LOG);
    expect(s.map((r) => r.id)).toEqual(['docks-sardine', 'woods-x']);
    const d = s[0];
    expect(d.done).toBe(2); expect(d.left).toBe(1);
    expect(d.medians).toEqual([20, 50]); // step 0: 10,30,20 -> 20; step 1: 40,60 -> 50
    expect(d.rungs).toEqual([1, 3]);
    expect(d.retries).toBe(3);
  });
  it('renders rows with textContent', () => {
    const el = div();
    renderJobLog(el, LOG, (id) => (id === 'docks-sardine' ? 'Old <b>Salty</b>' : id));
    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Old <b>Salty</b>');
        expect(rows[0].textContent).toContain('20 · 50');
    expect(rows[0].textContent).toContain('1 · 3');
    expect(rows[1].textContent).toContain('woods-x');
  });
  it('shows help level 0 as a dot', () => {
    const el = div();
    renderJobLog(el, [step('a-b', 0, 9, 0), step('a-b', 1, 9, 2)]);
    expect(el.textContent).toContain('· · 2');
  });
  it('empty log shows nothing', () => {
    const el = div();
    renderJobLog(el, []);
    expect(el.innerHTML).toBe('');
  });
  it('corrupt log shows nothing and does not throw', () => {
    const el = div();
    expect(() => renderJobLog(el, null)).not.toThrow();
    expect(() => renderJobLog(el, [null, 5, { t: 'step' }, { t: 'step', job: 'x-y', step: 'q', secs: 'z' }])).not.toThrow();
    expect(el.innerHTML).toBe('');
  });
  it('showJobLog reads storage; garbage in storage shows nothing', async () => {
    const { showJobLog } = await import('../src/jobs/logview.js');
    const el = div();
    await showJobLog(el, { storage: fakeStore('{{not json'), title: (i) => i });
    expect(el.innerHTML).toBe('');
    await showJobLog(el, { storage: fakeStore(JSON.stringify(LOG)), title: (i) => i });
    expect(el.querySelectorAll('tbody tr').length).toBe(2);
  });
});
