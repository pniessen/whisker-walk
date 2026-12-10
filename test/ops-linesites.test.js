import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gcpSnapshot, cloudJobs, cloudSnapshot, siteSums, parseBoxJobs } from '../scripts/ops/linesites.mjs';
import { renderPage } from '../scripts/ops/linepage.mjs';

const now = Date.parse('2026-12-09T06:00:00Z');

describe('GCP VM and cloud jobsites', () => {
  it('a GCP mirror that never synced says so', () => {
    const s = gcpSnapshot(join(tmpdir(), 'no-such-gcp-mirror'), now);
    expect(s.note).toBe('waiting for first sync');
    expect(s.running).toEqual([]);
  });
  it('a synced mirror with no runs reads capacity and says no runs yet', () => {
    const d = mkdtempSync(join(tmpdir(), 'gcp-'));
    mkdirSync(join(d, 'tripq'));
    writeFileSync(join(d, 'last-sync'), String(now / 1000 - 60));
    writeFileSync(join(d, 'tripq/queue.env'), 'CAPACITY=12\nMAXRUN=99   # x\n');
    writeFileSync(join(d, 'tripq/jobs.txt'), '# head\nfoo main - 3\n');
    const s = gcpSnapshot(d, now);
    expect(s.capacity).toBe(12);
    expect(s.queued).toEqual([{ name: 'foo', lane: '', from: 'main', after: '-', weight: 3 }]);
    expect(s.note).toBe('no runs yet');
  });
  it('joins cloud jobs to their pull requests', () => {
    const rows = [{ time: '2026-12-09T05:00Z', name: 'a', from: 'mini' }, { time: '2026-12-09T05:00Z', name: 'b', from: 'mini' }, { time: '2026-12-09T05:00Z', name: 'c', from: 'hq' }];
    const prs = [{ headRefName: 'cloud-a', state: 'MERGED', number: 7, createdAt: '2026-12-09T05:30:00Z', mergedAt: '2026-12-09T05:40:00Z' }, { headRefName: 'cloud-b', state: 'OPEN', number: 8, createdAt: '2026-12-09T05:20:00Z' }];
    const jobs = cloudJobs(rows, prs, now);
    expect(jobs.map((j) => j.state)).toEqual(['merged', 'pr open', 'running']);
    const snap = cloudSnapshot(jobs, [['laptop', 'fix-x', '/b']], 3, now);
    expect(snap.running).toHaveLength(1);
    expect(snap.capacity).toBe(6);
    expect(snap.queued[0].name).toBe('fix-x');
    const sums = siteSums({ ...snap, rosterRows: snap.rosterRows.map((r) => ({ ...r, mergedPr: r.pr === '7' })) }, now, 864e5);
    expect(sums.mergedUM).toBe(60);
  });
  it('an empty cloud log is not an error', () => {
    const s = cloudSnapshot([], [], 3, now);
    expect(s.note).toBe('no runs yet');
    expect(siteSums(s, now, 864e5).availableUM).toBe(0);
    expect(parseBoxJobs('')).toEqual([]);
  });
  it('the page shows the four jobsites', () => {
    const m = (machine, note) => ({ machine, note, queued: [], running: [] });
    const html = renderPage({ asOf: '2026-12-08T10:00:00Z', backlog: {}, held: [], macs: [m('laptop'), m('mini'), m('gcp', 'waiting for first sync'), m('cloud', 'no runs yet')], merges: { prs: [], recent: [] } });
    expect(html).toContain('waiting for first sync');
    expect(html).toContain('no runs yet');
  });
});
