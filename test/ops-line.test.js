import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { shipped, nudges, parseCsv, utilization, hardware, mergeRate, flow, capacityLine, parseJobs, parseLanes, parseBacklog, classifyPr, deptKey, fromFiles, lastMerges, panel } from '../scripts/ops/line.mjs';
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
    const states = JSON.parse(fx('prs.json')).slice(0, 6).map((p) => classifyPr(p, [2]).state);
    expect(states).toEqual(['green', 'queued', 'red', 'running', 'held', 'owner']);
  });
  it('treats DIRTY as a conflict whatever the checks say and reads weighted lane lines', () => {
    const ok = [{ status: 'COMPLETED', conclusion: 'SUCCESS' }];
    expect(classifyPr({ number: 9, title: 't', mergeStateStatus: 'DIRTY', statusCheckRollup: ok }).state).toBe('conflict');
    expect(classifyPr({ number: 9, title: 't', mergeStateStatus: 'BLOCKED', statusCheckRollup: [{ status: 'IN_PROGRESS' }] }).state).toBe('running');
    const { lanes } = parseLanes('L5 [weight 2 (4 for start-up diet)] CODE HEALTH (tags "long function"): x\nE1 [weight 1] DAILY CODE REVIEW (tag "code review"): y');
    expect(lanes.map((l) => l.dept)).toEqual(['Engineering', 'Engineering']);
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
  it('keeps the page short: what matters up front, the lane rules left out, the rest folded away', () => {
    const html = renderPage({ asOf: '2026-12-08T10:00:00Z', backlog: {}, held: ['L8 WORLDS: four at once'], paused: true, macs: [{ machine: 'mini', queued: [], running: [{ name: 'r', minutes: 1 }] }], flow: { merged24h: 322, mergedPerHour: 13.4, waiting: 100 }, merges: { prs: [{ number: 7, title: 'x (OWNER APPROVAL: look)', state: 'green' }], recent: ['== train: 1 2'] } });
    expect(html).not.toContain('L8 WORLDS');
    expect(html).toMatch(/Waiting for you[\s\S]*#7/);
    expect(html).toContain('New builds are paused');
    expect(html.indexOf('<summary>More numbers')).toBeGreaterThan(html.indexOf('Merge line'));
    expect(html.indexOf('== train')).toBeGreaterThan(html.indexOf('<summary>More numbers'));
  });
  it('the terminal view says the same things: headline numbers, what waits for you, no lane rules, short job lists', () => {
    const jobs = Array.from({ length: 9 }, (_, i) => ({ name: `job-${i}`, minutes: 1 }));
    const text = panel({ asOf: '2026-12-08T10:00:00Z', backlog: {}, held: ['L8 WORLDS: four at once'], paused: true, macs: [{ machine: 'mini', queued: [], running: jobs }], flow: { merged24h: 322, mergedPerHour: 13.4, waiting: 100 }, merges: { prs: [{ number: 7, title: 'x (OWNER APPROVAL: look)', state: 'green' }, { number: 8, title: 'y', state: 'red' }], recent: [] } });
    expect(text).not.toContain('L8 WORLDS');
    expect(text).toMatch(/322 landed in 24 h +100 waiting/);
    expect(text).toMatch(/WAITING FOR YOU[\s\S]*#7/);
    expect(text).toMatch(/1 ready .* 1 being repaired/);
    expect(text).toContain('New builds are paused');
    expect(text).toContain('+3 more');
  });
  it('works out merges per hour across midnight and compares with finished jobs', () => {
    const log = '23:00 #1 merged as a\n23:30 #2 merged as b\n00:30 #3 merged as c\n== train: 4 00:40';
    expect(mergeRate(log)).toEqual({ merged24h: 3, perHour: 2 });
    const f = flow([{ roster: { finishedPerHour: 3, medianMinutesByLane: { L3: 40 }, last24h: { started: 5, finished: 4, failed: 1 } } }, {}], { perHour: 2, merged24h: 3, waiting: 7 });
    expect(f).toMatchObject({ finishedPerHour: 3, outrunsMerging: true, waiting: 7, medians: { L3: 40 } });
    expect(flow([{}], { perHour: 1, merged24h: 1, waiting: 0 }).finishedPerHour).toBe(null);
  });
  it('works out utilization, busy, yield and the load guard rail', () => {
    const now = new Date('2026-12-09T01:00:00').getTime(), iso = (h, m) => new Date(2026, 11, 9, h, m).toISOString();
    const load = parseCsv('time,load,mem,capacity,used,running\n2026-12-09 00:00:00,24,10,10,5,x\n2026-12-09 00:10:00,6,10,10,5,x');
    const roster = parseCsv('name,machine,lane,weight,from,started,finished,minutes,exit,pr\na,m,L1,3,main,x,' + iso(0, 30) + ',10,0,7\nb,m,L1,,main,x,' + iso(0, 40) + ',5,0,8\nc,m,L1,2,main,x,' + iso(0, 40) + ',50,0,9');
    const u = utilization(roster, load, new Set(['7', '8']), now, 864e5, 12);
    // two 10-minute rows hold: 200 available and 100 used unit-minutes; merged = 3x10 + 2x5 = 40; hot only in the first row
    expect(u).toMatchObject({ availableUM: 200, usedUM: 100, mergedUM: 40, hotMin: 10, spanMin: 20 });
    expect(hardware(u)).toMatchObject({ utilization: 20, busy: 50, yield: 40, hotPct: 50 });
  });
  it('counts shipped work, cancels reverted and red-deploy merges, and reads nudges', () => {
    const now = Date.parse('2026-12-09T12:00:00Z'), ago = (h) => new Date(now - h * 36e5).toISOString();
    const merged = new Map([['1', { number: 1, title: 'A', mergedAt: ago(2) }], ['2', { number: 2, title: 'B', mergedAt: ago(3) }], ['3', { number: 3, title: 'C', mergedAt: ago(4) }], ['4', { number: 4, title: 'Revert #2', mergedAt: ago(1) }], ['5', { number: 5, title: 'D', mergedAt: ago(30) }]]);
    const roster = [[{ pr: '1', weight: '3' }, { pr: '2', weight: '3' }, { pr: '3', weight: '' }, { pr: '5', weight: '4' }]];
    const s = shipped(roster, merged, now, '10:00 #3 merged as abc12345\n10:10 gate: deploy of abc12345 red');
    expect(s).toMatchObject({ shipped24h: 3, merged24h: 3 });
    expect(s.shippedDaily).toEqual([0, 0, 0, 0, 0, 4, 3]);
    const n = nudges('time,what,should\n2026-12-09 10:00:00,"the cat, again",check x\n2026-11-01 10:00:00,old,old', now);
    expect(n).toMatchObject({ nudges24h: 1, nudges7d: 1, lastNudge: { what: 'the cat, again' } });
    expect(nudges('', now)).toMatchObject({ nudges24h: 0, lastNudge: null });
  });
});
