import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { capacityLine, parseJobs, parseLanes, parseBacklog, classifyPr, deptKey, fromFiles, lastMerges } from '../scripts/ops/line.mjs';
import { renderPage } from '../scripts/ops/linepage.mjs';

const fx = (f) => readFileSync(new URL(`./fixtures/ops/${f}`, import.meta.url), 'utf8');

describe('production line parsing', () => {
  it('reads jobs.txt, skipping comments', () => {
    const jobs = parseJobs(fx('jobs.txt'));
    expect(jobs.map((j) => j.name)).toEqual(['juggler-look', 'cues-stories-a', 'beauty-den1']);
    expect(jobs[1].after).toBe('pr:cues-base');
  });
  it('maps lanes to departments and finds the held list', () => {
    const { lanes, held } = parseLanes(fx('lanes.md'));
    const dept = Object.fromEntries(lanes.map((l) => [l.id, l.dept]));
    expect(dept).toEqual({ L1: 'Core', L5: 'Engineering', L7: 'Swift', E3: 'Core', E7: 'R&D' });
    expect(held.some((h) => /Long Dry/.test(h))).toBe(true);
  });
  it('splits the backlog by department and drops the capacity block', () => {
    const b = parseBacklog(fx('backlog.md'));
    expect(b.map((d) => deptKey(d.name))).toEqual(['Core', 'Swift']);
    expect(b[0].items.map((i) => i.bucket)).toEqual(['Now', 'Next']);
  });
  it('classifies pull requests', () => {
    const states = JSON.parse(fx('prs.json')).map((p) => classifyPr(p, [2]).state);
    expect(states).toEqual(['green', 'queued', 'red', 'running', 'held', 'owner']);
  });
  it('falls back to files: only live agents without an exit file count', () => {
    const now = 10 * 60000;
    const s = fromFiles('mini', 'MAXRUN=5', [], [{ name: 'a', started: 0, alive: true, exited: false }, { name: 'b', started: 0, alive: false, exited: true }], now);
    expect(s.running).toEqual([{ name: 'a', lane: '', started: new Date(0).toISOString(), minutes: 10 }]);
    expect(s.cap).toBe(5);
  });
  it('keeps the last merge lines and renders a page with escaped text', () => {
    expect(lastMerges('x\n#1 merged\n#2 merged', 1)).toEqual(['#2 merged']);
    const html = renderPage({ asOf: '2026-12-08T10:00:00Z', backlog: {}, held: [], macs: [], merges: { prs: [{ number: 1, title: '<b>x', state: 'red' }], recent: [] } });
    expect(html).toContain('&lt;b&gt;x');
    expect(html).not.toContain('<script');
  });
  it('shows capacity, load and memory when present and nothing when absent', () => {
    expect(capacityLine({ capacity: 10, usedUnits: 4, load: 0.7, mem: 90 })).toMatch(/used 4 of 10 units .*load 0.7 amber.*mem 90% red/);
    expect(capacityLine({})).toBe('');
    const html = renderPage({ asOf: '2026-12-08T10:00:00Z', backlog: {}, held: [], macs: [{ machine: 'm', capacity: 10, usedUnits: 4, load: 0.3, mem: 50, queued: [{ name: 'q', weight: 2 }], running: [{ name: 'r', weight: 3, minutes: 1 }] }], merges: { prs: [], recent: [] } });
    expect(html).toContain('used 4 of 10 units');
    expect(html).toContain('w3');
  });
});
