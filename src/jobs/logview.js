// The grown-up's view of the device-only job log (Game settings, "What gets used"). Lazy file: loaded when that panel opens. Numbers and the job's own
// premise line only; every string goes in by textContent.
import { createJobLog } from './joblog.js';

/** @typedef {{ t: string, job: string, step: number, secs: number, rung: number, retries: number, outcome?: string }} Entry */
const med = (/** @type {number[]} */ a) => { const s = [...a].sort((p, q) => p - q); const m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
const num = (/** @type {number} */ v) => (Number.isFinite(v) && v >= 0 ? v : null);

export function summarize(/** @type {Entry[]} */ entries) {
  const by = new Map();
  for (const e of Array.isArray(entries) ? entries : []) {
    if (!e || typeof e !== 'object' || typeof e.job !== 'string') continue;
    const r = by.get(e.job) ?? { id: e.job, done: 0, left: 0, retries: 0, secs: [], rungs: [] };
    if (e.t === 'job') { if (e.outcome === 'done') r.done++; else if (e.outcome === 'left') r.left++; }
    else if (e.t === 'step' && Number.isInteger(e.step) && e.step >= 0 && e.step < 40) {
      const s = num(e.secs); if (s !== null) (r.secs[e.step] ??= []).push(s);
      r.rungs[e.step] = Math.max(r.rungs[e.step] ?? 0, Math.min(3, num(e.rung) ?? 0));
      r.retries += num(e.retries) ?? 0;
    } else continue;
    by.set(e.job, r);
  }
  return [...by.values()].map((r) => ({
    id: r.id, done: r.done, left: r.left, retries: r.retries,
    medians: Array.from(r.secs, (a) => (a ? med(a) : null)),
    rungs: Array.from(r.rungs, (v) => v ?? 0),
  }));
}

export function renderJobLog(/** @type {HTMLElement} */ el, /** @type {Entry[]} */ entries, title = (/** @type {string} */ id) => id) {
  el.textContent = '';
  const rows = summarize(entries);
  if (!rows.length) return;
  const doc = el.ownerDocument;
  const mk = /** @type {(tag: string, text?: string) => HTMLElement} */ ((tag, text) => { const n = doc.createElement(tag); if (text !== undefined) n.textContent = text; return n; });
  el.append(mk('p', 'Place jobs on this device: how each step went. Times are seconds per step; help is 0 (none) to 3 (most).'));
  /** @type {HTMLElement} */ (el.lastChild).className = 'settings-note';
  const table = mk('table'); table.className = 'hb-usage-table';
  const head = mk('tr'); for (const h of ['Job', 'Done', 'Left', 'Secs per step', 'Help per step', 'Retries']) head.append(mk('th', h));
  table.append(mk('thead')); /** @type {HTMLElement} */ (table.firstChild).append(head);
  const body = mk('tbody'); table.append(body);
  for (const r of rows) {
    const tr = mk('tr'); let t = r.id; try { t = title(r.id) || r.id; } catch { /* keep the id */ }
    tr.append(mk('th', t), mk('td', String(r.done)), mk('td', String(r.left)),
      mk('td', r.medians.map((m) => (m === null ? '–' : m)).join(' · ')),
      mk('td', r.rungs.map((v) => (v ? v : '·')).join(' · ')), mk('td', String(r.retries)));
    /** @type {HTMLTableCellElement} */ (tr.firstChild).scope = 'row';
    body.append(tr);
  }
  el.append(table);
}

// The job's premise line if the jobs chunk can say it, else the id.
async function defaultTitle() {
  try {
    const { RECIPES_BY_PLACE } = await import('./index.js');
    const { jobText } = await import('./jobtext.js');
    const all = new Map(Object.values(RECIPES_BY_PLACE).flat().map((r) => [r.id, r]));
    return (/** @type {string} */ id) => { try { return jobText(all.get(id), 'premise'); } catch { return id; } };
  } catch { return (/** @type {string} */ id) => id; }
}

export async function showJobLog(/** @type {HTMLElement | null} */ el, /** @type {{ storage?: Storage, title?: Parameters<typeof renderJobLog>[2] }} */ { storage, title } = {}) {
  try {
    const entries = createJobLog(storage).entries();
    if (!summarize(entries).length) { /** @type {HTMLElement} */ (el).textContent = ''; return; }
    renderJobLog(/** @type {HTMLElement} */ (el), entries, title ?? await defaultTitle());
  } catch { try { /** @type {HTMLElement} */ (el).textContent = ''; } catch { /* ignore */ } }
}
