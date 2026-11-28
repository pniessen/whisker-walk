#!/usr/bin/env node
// Exit 10 when the night's heartbeat is stale (the watchdog then restarts the night), else 0.
//   node heartbeat-check.mjs <soak-out/heartbeat.json>
import { readFileSync, statSync } from 'node:fs';
import { heartbeatStale } from '../hygiene.mjs';

const file = process.argv[2];
let hb = null; let mtimeMs = 0;
try { hb = JSON.parse(readFileSync(file, 'utf8')); mtimeMs = statSync(file).mtimeMs; } catch { /* none yet */ }
const r = heartbeatStale({ hb, mtimeMs });
console.log(`heartbeat: ${r.why}`);
process.exit(r.stale ? 10 : 0);
