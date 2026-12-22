#!/usr/bin/env node
// The play-test runner: a player (`claude -p` in an empty temporary folder, with no tool but the game's own) plays the built game,
// and the judge records it. docs/playtest.md.
//   npm run build && node scripts/playtest/run.mjs [lighthouse docks seaside] [--model sonnet] [--max-usd 10]
//   node scripts/playtest/run.mjs --item castlehill-story --player impatient [--out playtest-out/<round>]   (one item, one player)
// A whole world with all three players: node scripts/playtest/batch.mjs run --world castlehill
import { spawn } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PLACES } from './places.mjs';
import { toolsFor } from './session.mjs';
import { report } from './report.mjs';
import { itemById } from './items.mjs';
import { recordRun } from './results.mjs';
import { PLAYERS } from './players.mjs';

const HERE = new URL('.', import.meta.url).pathname;
const ROOT = resolve(HERE, '../..');

export function parseArgs(argv) {
  const o = { places: /** @type {string[]} */ ([]), model: 'sonnet', maxUsd: 10, item: /** @type {string | undefined} */ (undefined), player: 'careful', out: /** @type {string | undefined} */ (undefined) };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--model') o.model = argv[++i];
    else if (argv[i] === '--item') {
      o.item = argv[++i];
      if (!itemById(o.item)) throw new Error(`no such item "${o.item}" (docs/reviews/playtest/inventory.md lists them)`);
    } else if (argv[i] === '--player') {
      o.player = argv[++i];
      if (!Object.hasOwn(PLAYERS, o.player)) throw new Error(`no such player "${o.player}" (${Object.keys(PLAYERS).join(', ')})`);
    } else if (argv[i] === '--out') o.out = argv[++i];
    else if (argv[i] === '--max-usd') o.maxUsd = Number(argv[++i]);
    else if (Object.hasOwn(PLACES, argv[i])) o.places.push(argv[i]);
    else throw new Error(`unknown argument "${argv[i]}" (places: ${Object.keys(PLACES).join(', ')}; --item, --player, --out, --model, --max-usd)`);
  }
  if (!o.places.length && !o.item) o.places = Object.keys(PLACES);
  return o;
}

/** The player's command line: every built-in tool off, no settings or project files read, only the game's tools allowed. */
export function playerArgs({ model, mcpConfig, system, maxUsd, player = 'careful' }) {
  return ['-p', 'Look at the screen and start playing.', '--model', model, '--system-prompt', system, '--tools', '', '--setting-sources', '', '--disable-slash-commands',
    '--strict-mcp-config', '--mcp-config', mcpConfig, '--allowedTools', toolsFor(player).map((t) => `mcp__game__${t.name}`).join(','), '--permission-mode', 'dontAsk',
    '--max-budget-usd', String(maxUsd), '--output-format', 'stream-json', '--verbose'];
}

/** The player's environment. No API key or other endpoint is passed on, so a run uses the signed-in Claude plan and never bills API credits. */
export function playerEnv(env) {
  const kept = Object.fromEntries(Object.entries(env).filter(([k]) => !/^ANTHROPIC_(API_KEY|AUTH_TOKEN|BASE_URL)$/.test(k)));
  return { ...kept, MCP_TIMEOUT: '180000', MCP_TOOL_TIMEOUT: '300000', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
}

/** From the player's stream: the tools it was given, and what it spent. */
export function readStream(text) {
  let tools = /** @type {string[] | null} */ (null);
  let usage = null;
  let ended = /** @type {string | null} */ (null); // why the player stopped, when it was not by finishing its turn
  for (const line of text.split('\n')) {
    let m;
    try { m = JSON.parse(line); } catch { continue; }
    if (m.type === 'system' && m.subtype === 'init') tools = m.tools;
    if (m.type === 'result') {
      if (m.is_error || (m.subtype && m.subtype !== 'success')) ended = String(m.result ?? m.subtype).slice(0, 300);
      const all = Object.entries(m.modelUsage ?? {});
      const sum = (k) => all.reduce((n, [, u]) => n + (u[k] ?? 0), 0);
      usage = { model: all.map(([name]) => name).join(', '), input: sum('inputTokens'), output: sum('outputTokens'), cacheRead: sum('cacheReadInputTokens'), cacheWrite: sum('cacheCreationInputTokens'), cost: m.total_cost_usd ?? 0 };
    }
  }
  return { tools, usage, ended };
}

async function playOne(place, { model, maxUsd, player = 'careful' }, outDir, item = undefined) {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const empty = mkdtempSync(join(tmpdir(), 'pt-player-'));
  const mcpConfig = join(outDir, 'mcp.json');
  writeFileSync(mcpConfig, JSON.stringify({ mcpServers: { game: { command: process.execPath, args: [join(HERE, 'mcp.mjs')], env: { PT_PLACE: place, PT_OUT: outDir, PT_PLAYER: player, ...(item ? { PT_ITEM: item } : {}) } } } }));
  const system = readFileSync(join(HERE, PLAYERS[/** @type {keyof typeof PLAYERS} */ (player)].prompt), 'utf8');
  const child = spawn('claude', playerArgs({ model, mcpConfig, system, maxUsd, player }), { cwd: empty, stdio: ['ignore', 'pipe', 'pipe'], env: playerEnv(process.env) });
  let out = '', err = '';
  child.stdout.on('data', (d) => { out += d; appendFileSync(join(outDir, 'player.ndjson'), d); }); // (appended: rewriting a stream of many MB on every chunk slowed a loaded machine)
  child.stderr.on('data', (d) => { err += d; });
  const code = await new Promise((r) => child.on('close', r));
  rmSync(empty, { recursive: true, force: true });
  const { tools, usage, ended } = readStream(out);
  const extra = (tools ?? []).filter((t) => !t.startsWith('mcp__game__'));
  if (extra.length) throw new Error(`the player had tools it must not have: ${extra.join(', ')}`);
  if (!existsSync(join(outDir, 'judge.json'))) throw new Error(`no judge record for ${place} (claude exit ${code}): ${err.slice(-600) || out.slice(-600)}`);
  return { judge: JSON.parse(readFileSync(join(outDir, 'judge.json'), 'utf8')), usage, code, ended };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const date = new Date().toISOString().slice(0, 10);
  if (o.item) {
    const item = /** @type {NonNullable<ReturnType<typeof itemById>>} */ (itemById(o.item));
    const outDir = join(resolve(o.out ?? join(ROOT, 'playtest-out', date)), item.id, o.player);
    const played = await playOne(item.place, o, outDir, item.id);
    const run = recordRun({ outDir, date, item, player: o.player, ...played });
    console.log(`${item.id} (${o.player}): ${run.result}${run.stuck.length ? ` at ${run.stuck.map((s) => s + 1).join(', ')}` : ''}, ${run.actions} actions, ${run.minutes} min`);
    return;
  }
  const docs = join(ROOT, 'docs/reviews/playtest');
  mkdirSync(docs, { recursive: true });
  for (const place of o.places) {
    console.log(`playing ${place} ...`);
    const { judge, usage, code } = await playOne(place, o, join(ROOT, 'playtest-out', place));
    const file = join(docs, `${date}-${place}.md`);
    // the barriers' pictures go beside the report (the rest stay in playtest-out/)
    mkdirSync(join(docs, 'pictures'), { recursive: true });
    for (const [i, b] of judge.barriers.entries()) {
      const name = `${date}-${place}-barrier${i + 1}.jpg`;
      copyFileSync(join(ROOT, 'playtest-out', place, b.picture), join(docs, 'pictures', name));
      b.picture = `![barrier ${i + 1}](pictures/${name})`;
    }
    writeFileSync(file, `${report({ date, judge, usage })}\n`);
    console.log(`${place}: ${judge.done ? 'finished' : 'not finished'}, ${judge.barriers.length} barrier(s), ${judge.playerActions} actions (claude exit ${code}) -> ${file}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
