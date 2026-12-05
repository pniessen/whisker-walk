import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { scanFiles, listSrcFiles, evaluate, knownFindings } from './helpers/htmlsink.js';

// HTML-sink regression scan (docs/htmlsink-check.md, docs/security-audit.md "Proposal").
// A `${expr}` inside an HTML-building template that is not provably safe must be on the reviewed
// allowlist (test/htmlsink.allow.json) with a reason; stale entries fail (the list only shrinks).
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const allow = JSON.parse(readFileSync(join(root, 'test/htmlsink.allow.json'), 'utf8'));

// Audit findings that are real but not interpolations, still open in src (the audit's F2 petName-on-load
// was fixed by sanitizePetName; F3, the colony server-row names checked with validPetName without the
// blocklist, by safeRemoteName). When one is fixed this test fails: delete it from this list.
const KNOWN_FINDINGS = [];

describe('html sink scan', () => {
  const items = scanFiles(listSrcFiles(root), { root });
  const { problems, stats } = evaluate(items, allow);

  it('scans a plausible amount of the tree', () => {
    expect(stats.total).toBeGreaterThan(1000);
    expect(stats.autoSafe).toBeGreaterThan(1000);
  });

  it('every non-provably-safe interpolation is on the allowlist, exactly, with a why', () => {
    expect(problems).toEqual([]);
  });

  it('documented audit findings still open match the known list (ratchet)', () => {
    expect(knownFindings({ root })).toEqual(KNOWN_FINDINGS);
  });
}, 60000);
