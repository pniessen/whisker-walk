#!/usr/bin/env node
// The player's only tools, as a small MCP server over stdin and stdout (newline-delimited JSON-RPC). The runner starts
// `claude -p` with every built-in tool off, so these are all the player can do: no files, no shell, no web.
import { createInterface } from 'node:readline';
import { createSession, toolsFor } from './session.mjs';
import { openGame } from './game.mjs';
import { itemById } from './items.mjs';

const { PT_PLACE: place, PT_OUT: outDir } = process.env;
const player = process.env.PT_PLAYER ?? 'careful';
const item = process.env.PT_ITEM ? itemById(process.env.PT_ITEM) : undefined;
if ((!place && !item) || !outDir) { console.error('PT_PLACE and PT_OUT are needed (scripts/playtest/run.mjs sets them)'); process.exit(2); }
const session = createSession({ place, item, outDir, player, open: (what, extra) => openGame({ place: what.place, item, extra }) });
const send = (msg) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...msg })}\n`);

let queue = Promise.resolve();
async function handle({ id, method, params }) {
  if (method === 'initialize') return send({ id, result: { protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'game', version: '1' } } });
  if (method === 'tools/list') return send({ id, result: { tools: toolsFor(player) } });
  if (method === 'ping') return send({ id, result: {} });
  if (method === 'tools/call') {
    try { return send({ id, result: { content: await session.call(params.name, params.arguments ?? {}) } }); } catch (e) {
      console.error(e);
      return send({ id, result: { isError: true, content: [{ type: 'text', text: 'The game stopped working. Stop here.' }] } });
    }
  }
  if (id !== undefined) send({ id, error: { code: -32601, message: 'unknown method' } });
}
createInterface({ input: process.stdin })
  .on('line', (line) => { let msg; try { msg = JSON.parse(line); } catch { return; } queue = queue.then(() => handle(msg)); })
  .on('close', () => queue.then(() => session.close()).finally(() => process.exit(0)));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => session.close().finally(() => process.exit(0)));
