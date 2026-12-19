import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { problems, parseLaunchctl, scanAgents, readProblemInputs, STUCK_MIN } from '../scripts/ops/problems.mjs';
import { panel } from '../scripts/ops/line.mjs';
import { renderPage } from '../scripts/ops/linepage.mjs';

const now = Date.parse('2026-12-13T12:00:00Z');
const ago = (min) => now - min * 60000;
const up = { 'merge-daemon': 100, intake: 101, runner: 102 };
const ids = (inp) => problems({ services: up, ...inp }, now).map((p) => p.id);
const done = (name, code, error, min = 10) => ({ name, exited: true, exitCode: code, finishedMs: ago(min), error });

describe('problems: the merge line', () => {
  it('says "halted" once, not also "down", when the daemon stopped itself', () => {
    expect(ids({ hq: { mergeHalt: ago(30) }, services: { ...up, 'merge-daemon': null } })).toEqual(['merge-halt']);
  });
  it('flags a dead daemon or intake (not loaded counts as down) and nothing when launchctl is unreadable', () => {
    expect(ids({ services: { runner: 1, intake: null } }).sort()).toEqual(['intake-down', 'merge-down']);
    expect(ids({ services: null })).toEqual([]);
  });
  it('lists held pull requests as info and stranded ones (done but open and green) as amber, unless GitHub did not answer', () => {
    const prs = [{ number: 5, state: 'green' }, { number: 6, state: 'red' }, { number: 7, state: 'queued' }];
    const p = problems({ services: up, hq: { heldPrs: [8, 9] }, prs, done: [5, 6, 7, 99] }, now);
    expect(p.map((x) => [x.id, x.level])).toEqual([['stranded', 'amber'], ['held', 'info']]);
    expect(p[0].what).toContain('#5, #7');
    expect(ids({ prs, done: [5], prsUnknown: true })).toEqual([]);
  });
});

describe('problems: runners and jobs', () => {
  it('treats a STOP file as deliberate (amber) and a dead runner as red; reports a hold', () => {
    expect(ids({ laptop: { runnerAlive: false, stop: ago(5) } })).toEqual(['runner-stop']);
    expect(ids({ laptop: { runnerAlive: false } })).toEqual(['runner-down']);
    expect(ids({ laptop: { runnerAlive: true, hold: ago(3) } })).toEqual(['runner-hold']);
  });
  it('turns jobs that failed at once with a sign-in or credit error into one red item with the fix', () => {
    const sites = [{ name: 'GCP VM 2', agents: [done('a', '1', 'Failed: OAuth session expired and could not be refreshed'), done('b', '1', 'Credit balance is too low'), done('c', '1', 'tests failed')] }];
    const p = problems({ services: up, sites }, now);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ id: 'auth-GCP VM 2', level: 'red', site: 'GCP VM 2' });
    expect(p[0].what).toContain('2 jobs');
    expect(p[0].fix).toContain('/login');
    expect(p[0].since).toBe(new Date(ago(10)).toISOString());
  });
  it('ignores kills, successes and failures older than six hours; groups ordinary failures from three up', () => {
    const agents = [done('k', '143', 'x'), done('ok', '0', ''), done('old', '1', 'boom', 400), done('f1', '1', 'boom'), done('f2', '1', 'boom')];
    expect(ids({ sites: [{ name: 'Laptop', agents }] })).toEqual([]);
    expect(ids({ sites: [{ name: 'Laptop', agents: [...agents, done('f3', '2', 'boom')] }] })).toEqual(['failed-Laptop']);
  });
  it('reports a rejected local-model key apart from sign-in problems', () => {
    expect(ids({ sites: [{ name: 'Laptop', agents: [done('local-x', '1', 'API Error: 401 {"error":"Invalid API key"}')] }] })).toEqual(['key-Laptop']);
  });
  it(`flags a running job with no session activity for ${STUCK_MIN} minutes, but not one whose activity is unknown or recent`, () => {
    const run = (name, started, activity) => ({ name, alive: true, exited: false, startedMs: ago(started), activityMs: activity == null ? activity : ago(activity) });
    const sites = [{ name: 'Laptop', agents: [run('hung', 200, 90), run('busy', 200, 3), run('new', 20, 20), run('unknown', 200, null)] }];
    const p = problems({ services: up, sites }, now);
    expect(p.map((x) => x.id)).toEqual(['stuck-Laptop-hung']);
    expect(p[0].what).toContain('90 minutes');
  });
});

describe('problems: sites seen through their snapshot', () => {
  it('flags an unreachable Mac and a stale mirror, and stays quiet about a VM that was stopped on purpose', () => {
    const macs = [{ machine: 'mini', source: 'unreachable' }, { machine: 'gcp', source: 'mirror', syncAgeMin: 95 }, { machine: 'cloud', source: 'cloud.csv' }];
    expect(ids({ macs })).toEqual(['unreachable-mini', 'stale-gcp']);
    expect(ids({ macs, hq: { gcpStopped: true } })).toEqual(['unreachable-mini']);
  });
  it('lists red before amber before info', () => {
    const p = problems({ services: up, hq: { heldPrs: [1], mergeHalt: ago(1) }, laptop: { hold: ago(1) } }, now);
    expect(p.map((x) => x.level)).toEqual(['red', 'amber', 'info']);
  });
});

describe('problems: reading the machine', () => {
  it('reads launchctl output into label to pid', () => {
    const text = '-\t0\tcom.other\n57223\t0\torg.whiskerwalk.runner\n28261\t-15\torg.whiskerwalk.intake\n-\t9\torg.whiskerwalk.merge-daemon';
    expect(parseLaunchctl(text)).toEqual({ runner: 57223, intake: 28261, 'merge-daemon': null });
    expect(parseLaunchctl(null)).toBe(null);
  });
  it('scans job folders: failures with their error, kills, old jobs skipped, a live job with its session activity', () => {
    const root = mkdtempSync(join(tmpdir(), 'problems-'));
    const agents = join(root, 'agents'), claude = join(root, 'claude'), wt = join(root, '.worktrees', 'live-job');
    const job = (name, files, ageMin = 5) => {
      mkdirSync(join(agents, name), { recursive: true });
      for (const [f, text] of Object.entries(files)) { const p = join(agents, name, f); writeFileSync(p, text); const t = new Date(now - ageMin * 60000); utimesSync(p, t, t); }
    };
    job('failed', { pid: '1', exit: '1', 'result.json': JSON.stringify({ is_error: true, result: 'OAuth session expired' }) });
    job('killed', { pid: '1', exit: '143' });
    job('ancient', { pid: '1', exit: '1' }, 60 * 24);
    job('live', { pid: String(process.pid), worktree: wt }, 120);
    const session = join(claude, wt.replace(/[/.]/g, '-'));
    mkdirSync(session, { recursive: true });
    writeFileSync(join(session, 's.jsonl'), '{}'); utimesSync(join(session, 's.jsonl'), new Date(now - 60 * 60000), new Date(now - 60 * 60000));
    const got = Object.fromEntries(scanAgents(agents, { live: true, now, claudeDir: claude }).map((a) => [a.name, a]));
    expect(Object.keys(got).sort()).toEqual(['failed', 'killed', 'live']);
    expect(got.failed).toMatchObject({ exited: true, exitCode: '1', error: 'OAuth session expired' });
    expect(got.live).toMatchObject({ alive: true, exited: false });
    expect(got.live.activityMs).toBeCloseTo(now - 60 * 60000, -3);
    const all = problems({ services: up, sites: [{ name: 'Laptop', agents: Object.values(got) }] }, now);
    expect(all.map((p) => p.id).sort()).toEqual(['auth-Laptop', 'stuck-Laptop-live']);
  });
  it('reads the HQ folder: halt file, held pull requests, stopped VMs', () => {
    const hq = mkdtempSync(join(tmpdir(), 'hq-')), q = mkdtempSync(join(tmpdir(), 'q-'));
    writeFileSync(join(hq, 'merge-queue.halt'), ''); writeFileSync(join(hq, 'intake-hold.txt'), '584 783 780\n958\n958\n'); writeFileSync(join(hq, 'gcp.stopped-ww-builder-1'), '');
    const inp = readProblemInputs({ LINE_HQ_DIR: hq, TRIPQ_DIR: q, TRIPQ_AGENTS: join(q, 'none'), LINE_GCP_ROOT: q }, { now, services: up, macs: [], prs: [], done: [], unknown: false });
    expect(inp.hq).toMatchObject({ heldPrs: [584, 783, 780, 958], gcpStopped: true });
    expect(inp.hq.mergeHalt).toBeGreaterThan(0);
    expect(inp.laptop.runnerAlive).toBe(null);
    expect(problems(inp, now).map((p) => p.id)).toEqual(['merge-halt', 'held']);
  });
});

describe('problems: the views', () => {
  const base = { asOf: '2026-12-13T10:00:00Z', backlog: {}, held: [], macs: [], merges: { prs: [], recent: [] } };
  const list = [{ id: 'x', level: 'red', site: 'Laptop', what: 'jobs <b>failed</b>', fix: 'sign in' }, { id: 'y', level: 'info', site: 'Merge line', what: '2 held', fix: 'later' }];
  it('the page puts "Needs attention" before "Waiting for you", escapes the text, and says nothing when the data has no problems field', () => {
    const html = renderPage({ ...base, problems: list });
    expect(html.indexOf('Needs attention')).toBeLessThan(html.indexOf('Waiting for you'));
    expect(html).toContain('jobs &lt;b&gt;failed&lt;/b&gt;');
    expect(html).not.toContain('<script');
    expect(renderPage({ ...base, problems: [] })).toMatch(/Needs attention<\/h2><div class="card">Nothing\./);
    expect(renderPage(base)).not.toContain('Needs attention');
  });
  it('the terminal panel lists them with the fix for anything but info, and shows no section when there are none', () => {
    const text = panel({ ...base, problems: list });
    expect(text).toMatch(/NEEDS ATTENTION[\s\S]*RED +Laptop: jobs <b>failed<\/b>[\s\S]*fix: sign in[\s\S]*INFO +Merge line: 2 held/);
    expect(text).not.toContain('fix: later');
    expect(panel({ ...base, problems: [] })).not.toContain('NEEDS ATTENTION');
  });
});
