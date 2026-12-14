// Turns the production line's data (line-all.json) into one static HTML page: no scripts, inline CSS, readable at 390 px.
//   node scripts/ops/linepage.mjs [line-all.json] [line.html]
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHIP = { green: ['g', 'green'], queued: ['g', 'queued'], running: ['a', 'checks running'], red: ['r', 'red'], conflict: ['r', 'conflict'], owner: ['a', 'owner pictures'], held: ['x', 'held'] };

const light = (kind, v) => (v == null ? '' : kind === 'load' ? (v < 0.6 ? 'g' : v <= 1 ? 'a' : 'r') : (v < 70 ? 'g' : v <= 85 ? 'a' : 'r'));
const wt = (j) => (j.weight != null ? ` <span class="n">w${esc(j.weight)}</span>` : '');
/** Capacity bar plus load and memory chips; empty when the snapshot lacks the fields. */
const gauge = (m) => {
  let o = '';
  if (m.capacity != null) { const pct = Math.min(100, Math.round(((m.usedUnits ?? 0) / m.capacity) * 100)); o += `<div class="n">used ${esc(m.usedUnits ?? 0)} of ${esc(m.capacity)} units</div><div class="bar"><i style="width:${pct}%"></i></div>`; }
  if (m.load != null) o += `<span class="chip ${light('load', m.load)}">load ${esc(m.load)}</span>`;
  if (m.mem != null) o += `<span class="chip ${light('mem', m.mem)}">mem ${esc(m.mem)}%</span>`;
  return o;
};
const CSS = `.bar{background:#ddd;border-radius:5px;height:10px;margin:3px 0}.bar i{display:block;height:10px;border-radius:5px;background:#2a8a3c}body{font:15px/1.4 system-ui,sans-serif;margin:0;padding:12px;background:#f6f4ef;color:#222}h1{font-size:20px;margin:0 0 4px}h2{font-size:16px;margin:18px 0 6px;border-bottom:2px solid #ccc}
.cols{display:grid;grid-template-columns:1fr;gap:12px}@media(min-width:760px){.cols{grid-template-columns:1fr 1fr}}
.card{background:#fff;border-radius:8px;padding:8px 10px;box-shadow:0 1px 2px #0002}ol,ul{margin:4px 0;padding-left:20px}li{margin:2px 0}
.chip{display:inline-block;border-radius:10px;padding:0 8px;font-size:12px;font-weight:600;color:#fff;margin-right:6px}.g{background:#2a8a3c}.a{background:#c98a00}.r{background:#c0392b}.x{background:#777}
.card table{border-collapse:collapse;font-size:14px;width:100%}td,th{padding:2px 6px;text-align:left}.spark{display:flex;align-items:flex-end;gap:3px;height:32px;margin:4px 0}.spark i{display:block;width:14px;background:#2a8a3c;border-radius:2px}.n{color:#666;font-size:13px}details summary{cursor:pointer;font-weight:600;margin:4px 0}.tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:10px 0}@media(min-width:760px){.tiles{grid-template-columns:repeat(4,1fr)}}.tile b{font-size:26px}.more{margin-top:18px}li{overflow-wrap:anywhere}`;

const NAMES = { laptop: 'Laptop', mini: 'Mac mini', gcp: 'Google cloud machines', cloud: 'Claude cloud' };
const PR_URL = 'https://github.com/pniessen/whisker-walk/pull/';
const prItem = (p) => { const [cls, label] = CHIP[p.state] || ['x', p.state]; return `<li><span class="chip ${cls}">${esc(label)}</span><a href="${PR_URL}${esc(p.number)}">#${esc(p.number)}</a> ${esc(p.title)}</li>`; };
const LEVEL_CHIP = { red: 'r', amber: 'a', info: 'x' };
/** One problem: a coloured chip, where, what; the fix folded away so the list stays short. */
const problemItem = (p) => `<li><span class="chip ${LEVEL_CHIP[p.level] || 'x'}">${esc(p.level)}</span><b>${esc(p.site)}</b>: ${esc(p.what)}${p.fix ? `<details><summary class="n">What to do</summary><div class="n">${esc(p.fix)}</div></details>` : ''}</li>`;
const tile = (n, what) => `<div class="card tile"><b>${esc(n)}</b><div class="n">${esc(what)}</div></div>`;
const fold = (summary, body) => `<details><summary>${summary}</summary>${body}</details>`;

/** The numbers that are only wanted now and then: shipped per day, use of the machines, backlog counts, what is queued next. */
function more(all) {
  const h = [];
  if (all.shippedDaily) {
    const mx = Math.max(1, ...all.shippedDaily);
    h.push(`<p><b>Shipped per day, last 7 days</b></p><div class="spark">${all.shippedDaily.map((v) => `<i title="${esc(v)}" style="height:${Math.round((v / mx) * 28) + 2}px"></i>`).join('')}</div><div class="n">${esc(all.shippedDaily.join(' · '))}</div>`);
    if (all.nudges7d != null) h.push(`<p><b>Times you had to nudge</b> <span class="n">${esc(all.nudges24h)} today, ${esc(all.nudges7d)} this week${all.lastNudge ? ` · latest: ${esc(all.lastNudge.what)}` : ''}</span></p>`);
  }
  if (all.hardware) {
    const p = (v) => (v == null ? 'n/a' : v.toFixed(0) + '%');
    h.push('<p><b>Machine use, last 24 hours</b></p><table><tr><th></th><th>useful</th><th>busy</th></tr>');
    for (const k of ['combined', 'laptop', 'mini', 'gcp', 'cloud']) { const x = all.hardware['24h'][k]; if (x?.availableUM) h.push(`<tr><td>${esc(NAMES[k] || 'All together')}</td><td>${p(x.utilization)}</td><td>${p(x.busy)}</td></tr>`); }
    h.push('</table>');
  }
  const depts = Object.entries(all.backlog);
  if (depts.length) {
    h.push('<p><b>Ideas and jobs on file</b></p><ul>');
    for (const [d, v] of depts) {
      const c = (b) => v.items.filter((i) => i.bucket === b).length;
      h.push(`<li>${esc(d)}: <span class="n">${c('Now')} now, ${c('Next')} next, ${c('Waiting')} waiting, ${c('Later')} later</span></li>`);
    }
    h.push('</ul>');
  }
  for (const m of all.macs) {
    if (!m.queued.length) continue;
    h.push(`<p><b>Next on ${esc(NAMES[m.machine] || m.machine)}</b> <span class="n">${m.queued.length} queued</span></p><ol>${m.queued.slice(0, 5).map((j) => `<li>${esc(j.name)}${wt(j)}</li>`).join('')}</ol>`);
  }
  if (all.merges.recent.length) h.push(`<p><b>Latest merge log</b></p>${all.merges.recent.map((l) => `<div class="n">${esc(l)}</div>`).join('')}`);
  return h.join('');
}

export function renderPage(all) {
  const h = [`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Production line</title><style>${CSS}</style></head><body>`];
  h.push(`<h1>Production line</h1><div class="n">Updated ${esc(new Date(all.asOf).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))}</div>`);
  const prs = all.merges.prs, f = all.flow || {}, building = all.macs.reduce((n, m) => n + m.running.length, 0);
  h.push(`<div class="tiles">${tile(f.merged24h ?? '?', 'landed in 24 hours')}${tile(all.merges.unknown ? '?' : (f.waiting ?? prs.length), 'waiting to land')}${tile(f.mergedPerHour ?? '?', 'landing per hour')}${tile(building, 'being built now')}</div>`);
  if (all.paused) h.push('<p class="card">New builds are paused until the waiting list shrinks. Your requests still get built.</p>');

  if (all.problems) h.push(`<h2>Needs attention</h2><div class="card">${all.problems.length ? `<ul>${all.problems.map(problemItem).join('')}</ul>` : 'Nothing.'}</div>`);

  const yours = prs.filter((p) => /OWNER APPROVAL/.test(p.title));
  h.push(`<h2>Waiting for you</h2><div class="card">${yours.length ? `<ul>${yours.map(prItem).join('')}</ul>` : all.merges.unknown ? 'GitHub did not answer just now.' : 'Nothing.'}</div>`);

  const count = (...s) => prs.filter((p) => s.includes(p.state)).length;
  h.push(`<h2>Merge line</h2><div class="card"><span class="chip g">${count('green', 'queued', 'owner')} ready</span><span class="chip a">${count('running')} being checked</span><span class="chip r">${count('red', 'conflict')} being repaired</span>${count('held') ? `<span class="chip x">${count('held')} on hold</span>` : ''}`);
  h.push(prs.length ? fold(`Show all ${prs.length}`, `<ul>${prs.map(prItem).join('')}</ul>`) : `<div class="n">${all.merges.unknown ? 'GitHub did not answer just now' : 'none open'}</div>`);
  h.push('</div><h2>Being built</h2><div class="card">');
  for (const m of all.macs) {
    const name = esc(NAMES[m.machine] || m.machine), what = `${name}: ${m.running.length} job${m.running.length === 1 ? '' : 's'}${m.source === 'unreachable' ? ' (cannot reach it)' : ''}${m.note ? ` <span class="n">${esc(m.note)}</span>` : ''}`;
    h.push(m.running.length ? fold(what, `${gauge(m)}<ul>${m.running.map((r) => `<li>${esc(r.name)} <span class="n">${esc(r.minutes)} min</span>${wt(r)}</li>`).join('')}</ul>`) : `<div class="n">${what}</div>`);
  }
  h.push(`</div><details class="card more"><summary>More numbers</summary>${more(all)}</details></body></html>`);
  return h.join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = process.env.TRIPQ_DIR || join(homedir(), 'tripq-laptop');
  const [src = join(dir, 'line-all.json'), dst = join(dir, 'line.html')] = process.argv.slice(2);
  writeFileSync(dst, renderPage(JSON.parse(readFileSync(src, 'utf8'))));
}
