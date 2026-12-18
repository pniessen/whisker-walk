# Perf census review, 2026-12-17

A check of `docs/perf-census.md` (generated 2026-12-12). The generated files were left alone: the header of
`scripts/perfcensus.mjs` only says what it writes, and a plain `node` run is now partly broken (below).

## Findings

- **Numbers are current.** A full run (through Vite, 22 areas, 27 s) moved no area's triangles or draws by more than 5%, except Treehouse Village.
- **Treehouse Village:** 56,653 to 51,623 triangles (-8.9%); draws unchanged at 8.
- **Venice** is new in the catalog and absent from the census; measured now at 3,220 triangles, 24 draws. Its stages are not loaded by the script, so the figure is the base scene only.
- **The Reef** is in the game but not in the census, before or after: `reef.js` needs its stage modules loaded first and the script does not load them (`Cannot read properties of undefined (reading 'install')`).
- **Plain `node scripts/perfcensus.mjs` now measures only 14 areas.** `src/world/builderlate.js` reads `import.meta.env.MODE`, which exists only under Vite, so nine areas fail to import and the script skips them silently. Run it through Vite's `ssrLoadModule` to get all of them.
- **Reading guide:** the three device readings are unchanged and still match the script's text (`scripts/perfcensus.mjs:258-260`). It does not explain the columns or the Verdict thresholds (over 73,000 triangles is "Near", over 83,000 is "Over"); that would be a script edit.
