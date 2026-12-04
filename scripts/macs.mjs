// A live view of both Macs side by side: how busy each is and what each builder is doing.
//   node scripts/macs.mjs            refreshes every 5 s until Ctrl-C
//   node scripts/macs.mjs --once     prints one snapshot
// It only reads. The build box is reached over SSH (WW_BUILD_BOX, default as in scripts/mini-agent.sh); the same file is
// sent to it and run there with --collect. Builder activity comes from the Claude Code logs each Mac keeps.
import { execFileSync, execFile } from 'node:child_process';
import { readdirSync, readFileSync, statSync, openSync, readSync, closeSync, existsSync } from 'node:fs';
import { cpus, homedir, loadavg } from 'node:os';
import { join, basename } from 'node:path';

const HOME = homedir();
const PROJECTS = join(HOME, '.claude/projects');
const RECENT_MS = 15 * 60 * 1000;

const sh = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 8e6 }); } catch (e) { return String(e.stdout || ''); } };
const list = (dir) => { try { return readdirSync(dir); } catch { return []; } };
const text = (file) => { try { return readFileSync(file, 'utf8').trim(); } catch { return ''; } };
const mtime = (file) => { try { return statSync(file).mtimeMs; } catch { return 0; } };

/** The last `bytes` of a file, as lines. */
function tail(file, bytes = 200000) {
  try {
    const size = statSync(file).size, len = Math.min(size, bytes), buf = Buffer.alloc(len), fd = openSync(file, 'r');
    readSync(fd, buf, 0, len, size - len);
    closeSync(fd);
    return buf.toString('utf8').split('\n');
  } catch { return []; }
}

/** What the log's newest tool call was, in a few words. */
function lastStep(file) {
  const lines = tail(file);
  for (let i = lines.length - 1; i >= 0; i--) {
    let row;
    try { row = JSON.parse(lines[i]); } catch { continue; }
    const content = row?.message?.content;
    if (row?.message?.role !== 'assistant' || !Array.isArray(content)) continue;
    for (let j = content.length - 1; j >= 0; j--) {
      const c = content[j];
      if (c.type !== 'tool_use') continue;
      const input = c.input || {};
      if (input.description) return String(input.description);
      if (input.file_path) return `${c.name} ${basename(String(input.file_path))}`;
      if (input.pattern) return `search for ${String(input.pattern)}`;
      return c.name;
    }
  }
  return 'thinking';
}

const age = (ms) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };

/** Builders started with scripts/mini-agent.sh (they live on the build box). */
function boxAgents(now) {
  const root = join(HOME, 'agents'), out = [];
  for (const name of list(root)) {
    const d = join(root, name), pid = Number(text(join(d, 'pid')));
    if (!pid) continue;
    let running = true;
    try { process.kill(pid, 0); } catch { running = false; }
    const ended = mtime(join(d, 'exit'));
    if (!running && now - ended > RECENT_MS) continue;
    const key = text(join(d, 'worktree')).replace(/[/.]/g, '-');
    const logs = list(join(PROJECTS, key)).filter((f) => f.endsWith('.jsonl')).map((f) => join(PROJECTS, key, f)).sort((a, b) => mtime(b) - mtime(a));
    const state = running ? 'working' : text(join(d, 'exit')) === '0' ? 'finished' : 'stopped';
    out.push({ name, model: text(join(d, 'model')), state, for: age((running ? now : ended) - mtime(join(d, 'pid'))), doing: running && logs[0] ? lastStep(logs[0]) : '', quiet: logs[0] ? age(now - mtime(logs[0])) : '' });
  }
  return out;
}

/** Helpers inside Claude sessions on this Mac whose log changed lately and that have not finished. */
function localHelpers(now) {
  const out = [];
  for (const proj of list(PROJECTS).filter((p) => p.includes('CLAUDE-CODE-projects'))) {
    for (const session of list(join(PROJECTS, proj))) {
      const dir = join(PROJECTS, proj, session, 'subagents');
      for (const f of list(dir).filter((n) => n.endsWith('.meta.json'))) {
        const log = join(dir, f.replace('.meta.json', '.jsonl')), changed = mtime(log);
        if (now - changed > RECENT_MS) continue;
        let meta = {};
        try { meta = JSON.parse(text(join(dir, f))); } catch { continue; }
        if (meta.finished) continue;
        out.push({ name: meta.description || f, model: meta.model || '', state: 'working', for: '', doing: lastStep(log), quiet: age(now - changed) });
      }
    }
  }
  return out;
}

/** Test runs, builds and dev servers, with the folder each runs in. */
function jobsRunning() {
  const found = new Map();
  for (const line of sh('ps', ['-A', '-o', 'pid=,command=']).split('\n')) {
    const m = line.match(/^\s*(\d+)\s+(.*)$/);
    if (!m) continue;
    const cmd = m[2];
    const kind = /vitest(\.mjs)? run|\.bin\/vitest/.test(cmd) && !/node \(vitest/.test(cmd) ? 'tests' : /vite(\.js)? build|\.bin\/vite build/.test(cmd) ? 'build' : /\.bin\/vite( |$)/.test(cmd) ? 'dev server' : null;
    if (!kind || /^(\/bin\/)?(ba|z)?sh /.test(cmd)) continue;
    const cwd = sh('lsof', ['-a', '-p', m[1], '-d', 'cwd', '-Fn']).split('\n').find((l) => l.startsWith('n'));
    found.set(`${kind}  ${cwd ? basename(cwd.slice(1)) : '?'}`, true);
  }
  return [...found.keys()].sort();
}

/** How busy the graphics processor is, in percent (no password needed); null where the Mac does not say. */
const gpuBusy = () => {
  const found = [...sh('ioreg', ['-r', '-d', '1', '-c', 'IOAccelerator']).matchAll(/"Device Utilization %"=(\d+)/g)].map((m) => Number(m[1]));
  return found.length ? Math.max(...found) : null;
};

function collect(isBox) {
  const now = Date.now(), cores = cpus().length;
  const busy = sh('ps', ['-A', '-o', '%cpu=']).split('\n').reduce((s, v) => s + (parseFloat(v) || 0), 0) / cores;
  const free = Number(sh('memory_pressure', ['-Q']).match(/free percentage:\s*(\d+)/)?.[1] ?? NaN);
  return { cores, gpu: gpuBusy(), busy: Math.min(100, Math.round(busy)), memory: Number.isNaN(free) ? null : 100 - free, load: loadavg()[0], agents: isBox ? boxAgents(now) : localHelpers(now), jobs: jobsRunning() };
}

// ---- drawing -----------------------------------------------------------------------------------------------------------
const bar = (pct, w = 20) => { const n = Math.round((Math.min(100, pct) / 100) * w); return '█'.repeat(n) + '░'.repeat(w - n); };
const cut = (s, w) => (s.length > w ? s.slice(0, w - 1) + '…' : s.padEnd(w));

function column(title, d, w) {
  const out = [title, '─'.repeat(w)];
  if (!d) return [...out, 'not reachable (asleep, off, or off the network)'];
  out.push(`processor ${bar(d.busy)} ${d.busy}%`);
  if (d.gpu !== null && d.gpu !== undefined) out.push(`graphics  ${bar(d.gpu)} ${d.gpu}%`);
  if (d.memory !== null) out.push(`memory    ${bar(d.memory)} ${d.memory}%`);
  out.push(`waiting work ${d.load.toFixed(1)} on ${d.cores} cores${d.load > d.cores * 2 ? '  ⚠ overloaded' : ''}`, '', `builders (${d.agents.length})`);
  for (const a of d.agents) {
    out.push(`• ${a.name}`, `  ${[a.state, a.for, a.model].filter(Boolean).join(' · ')}${a.state === 'working' && a.quiet !== '0m' && a.quiet ? ` · quiet ${a.quiet}` : ''}`);
    if (a.doing) out.push(`  ↳ ${a.doing}`);
  }
  if (!d.agents.length) out.push('  none');
  out.push('', 'tests, builds, servers', ...(d.jobs.length ? d.jobs.map((j) => `  ${j}`) : ['  none']));
  return out;
}

function draw(here, box) {
  const cols = process.stdout.columns || 100, wide = cols >= 90, w = wide ? Math.floor((cols - 3) / 2) : cols;
  const a = column('THIS MAC', here, w), b = column('MAC MINI (build box)', box, w);
  const rows = wide ? Array.from({ length: Math.max(a.length, b.length) }, (_, i) => `${cut(a[i] || '', w)} │ ${cut(b[i] || '', w)}`) : [...a, '', ...b].map((l) => cut(l, w));
  return `${new Date().toLocaleTimeString()}   (Ctrl-C to stop)\n\n${rows.join('\n')}\n`;
}

// ---- main --------------------------------------------------------------------------------------------------------------
if (process.argv.includes('--collect')) {
  process.stdout.write(JSON.stringify(collect(true)));
} else {
  const box = process.env.WW_BUILD_BOX || 'pniessen@Peters-Mac-mini.local';
  const source = readFileSync(new URL(import.meta.url), 'utf8');
  const ssh = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8', '-o', 'ControlMaster=auto', '-o', 'ControlPersist=60', '-o', `ControlPath=${existsSync(join(HOME, '.ssh')) ? join(HOME, '.ssh') : '/tmp'}/ww-%C`];
  const remote = () => new Promise((resolve) => {
    const child = execFile('ssh', [...ssh, box, 'exec "$(ls -d $HOME/soak/node-v*-darwin-arm64 | tail -1)/bin/node" --input-type=module - --collect'], { encoding: 'utf8', timeout: 30000, maxBuffer: 4e6 }, (err, stdout) => {
      try { resolve(err ? null : JSON.parse(stdout)); } catch { resolve(null); }
    });
    child.stdin?.end(source);
  });
  const once = process.argv.includes('--once');
  const frame = async () => {
    const theirs = await remote();
    const screen = draw(collect(false), theirs);
    process.stdout.write((once ? '' : '\x1b[2J\x1b[H') + screen);
    if (!once) setTimeout(frame, 5000);
  };
  await frame();
}
