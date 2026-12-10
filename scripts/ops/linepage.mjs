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
.card table{border-collapse:collapse;font-size:14px;width:100%}td,th{padding:2px 6px;text-align:left}.spark{display:flex;align-items:flex-end;gap:3px;height:32px;margin:4px 0}.spark i{display:block;width:14px;background:#2a8a3c;border-radius:2px}.n{color:#666;font-size:13px}details summary{cursor:pointer;font-weight:600}`;

export function renderPage(all) {
  const h = [`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Production line</title><style>${CSS}</style></head><body>`];
  h.push(`<h1>Production line</h1><div class="n">as of ${esc(all.asOf.slice(11, 16))} UTC (${esc(all.asOf.slice(0, 10))})</div>`);
  if (all.shippedDaily) {
    const mx = Math.max(1, ...all.shippedDaily), n = all.nudges24h > 0 || all.nudges7d > 0;
    h.push(`<div class="card"><b>Shipped work per day</b> <span class="chip g">${esc(all.shipped24h)} units</span> ${esc(all.merged24h)} PRs merged in 24 h<div class="spark">${all.shippedDaily.map((v) => `<i title="${esc(v)}" style="height:${Math.round((v / mx) * 28) + 2}px"></i>`).join('')}</div><div class="n">last 7 days: ${esc(all.shippedDaily.join(' '))}</div>`);
    h.push(`<div><b>Owner nudges</b> <span class="chip ${n ? 'r' : 'g'}">24 h ${esc(all.nudges24h)}</span><span class="chip ${all.nudges7d > 0 ? 'r' : 'g'}">7 d ${esc(all.nudges7d)}</span>${all.lastNudge ? `<div class="n">latest: ${esc(all.lastNudge.what)} (should have caught: ${esc(all.lastNudge.should)})</div>` : ''}</div></div>`);
  }
  if (all.hardware) {
    const p = (v) => (v == null ? 'n/a' : v.toFixed(1) + '%');
    h.push('<div class="card"><b>Merged-work utilization</b> <span class="n">= busy x yield</span><table>');
    h.push('<tr><th></th><th>util</th><th>busy</th><th>yield</th><th>load&gt;1/core</th></tr>');
    for (const w of ['24h', '7d']) for (const k of ['combined', 'laptop', 'mini', 'gcp', 'cloud']) {
      const x = all.hardware[w][k];
      if (!x) continue;
      if (!x.availableUM) { h.push(`<tr><td>${w} ${k}</td><td colspan="4" class="n">no runs yet</td></tr>`); continue; }
      h.push(`<tr><td>${w} ${k}</td><td><b>${p(x.utilization)}</b></td><td>${p(x.busy)}</td><td>${p(x.yield)}</td><td><span class="chip ${x.hotPct > 10 ? 'r' : 'g'}">${p(x.hotPct)}</span></td></tr>`);
    }
    h.push('</table></div>');
  }
  if (all.flow) {
    const f = all.flow, med = Object.entries(f.medians || {}).map(([k, v]) => `${esc(k)} ${esc(v)}m`).join(' · ');
    h.push(`<div class="card"><b>Flow</b> <span class="chip ${f.outrunsMerging ? 'r' : 'g'}">${f.outrunsMerging ? 'production outruns merging' : 'merging keeps up'}</span><br>finished ${esc(f.finishedPerHour ?? '?')}/h · merged ${esc(f.mergedPerHour)}/h (${esc(f.merged24h)} in 24 h) · ${esc(f.waiting)} PRs waiting${med ? `<div class="n">median minutes per lane: ${med}</div>` : ''}</div>`);
  }
  h.push('<h2>Backlog by department</h2>');
  for (const [d, v] of Object.entries(all.backlog)) {
    const c = (b) => v.items.filter((i) => i.bucket === b).length;
    h.push(`<details class="card"><summary>${esc(d)} <span class="n">now ${c('Now')} / next ${c('Next')} / waiting ${c('Waiting')} / later ${c('Later')}</span></summary><ul>`);
    for (const l of v.lanes) h.push(`<li><b>${esc(l.id)}</b> ${esc(l.name)} <span class="n">standing lane</span></li>`);
    for (const i of v.items) h.push(`<li><b>${esc(i.bucket)}</b> ${esc(i.text)}</li>`);
    h.push('</ul></details>');
  }
  if (all.held?.length) h.push(`<p class="n">Held: ${esc(all.held.join('; '))}</p>`);
  h.push('<h2>Next 10 per Mac</h2><div class="cols">');
  for (const m of all.macs) {
    h.push(`<div class="card"><b>${esc(m.machine)}</b> <span class="n">${m.queued.length} queued${m.source === 'files' ? ' (from files)' : ''}${m.note ? ' - ' + esc(m.note) : ''}</span><ol>`);
    for (const j of m.queued.slice(0, 10)) h.push(`<li>${esc(j.name)}${j.lane ? ` <span class="n">${esc(j.lane)}</span>` : ''}${wt(j)}${j.after && j.after !== '-' ? ` <span class="n">after ${esc(j.after)}</span>` : ''}</li>`);
    h.push('</ol></div>');
  }
  h.push('</div><h2>In flight</h2><div class="cols">');
  for (const m of all.macs) {
    h.push(`<div class="card"><b>${esc(m.machine)}</b> <span class="n">${m.running.length} jobs${m.capacity != null ? `, ${esc(m.usedUnits ?? 0)}/${esc(m.capacity)} units` : ''}${m.source === 'unreachable' ? ' (unreachable)' : ''}${m.note ? ' - ' + esc(m.note) : ''}</span>${gauge(m)}<ul>`);
    for (const r of m.running) h.push(`<li>${esc(r.name)} <span class="n">${esc(r.lane || '')} ${esc(r.minutes)} min</span>${wt(r)}</li>`);
    h.push('</ul></div>');
  }
  h.push('</div><h2>Pending merges</h2><div class="card"><ul>');
  for (const p of all.merges.prs) { const [cls, label] = CHIP[p.state] || ['x', p.state]; h.push(`<li><span class="chip ${cls}">${esc(label)}</span>#${esc(p.number)} ${esc(p.title)}</li>`); }
  if (!all.merges.prs.length) h.push('<li>none open</li>');
  h.push('</ul>');
  for (const l of all.merges.recent) h.push(`<div class="n">${esc(l)}</div>`);
  h.push('</div></body></html>');
  return h.join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dir = process.env.TRIPQ_DIR || join(homedir(), 'tripq-laptop');
  const [src = join(dir, 'line-all.json'), dst = join(dir, 'line.html')] = process.argv.slice(2);
  writeFileSync(dst, renderPage(JSON.parse(readFileSync(src, 'utf8'))));
}
