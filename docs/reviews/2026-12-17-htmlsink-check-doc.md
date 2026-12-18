# Review: docs/htmlsink-check.md against the lint bans, the scan and the allowlist (2026-12-17)

Checked against `eslint.config.js` (EC), `test/htmlsink.scan.test.js` (T), `test/helpers/htmlsink.js` (H, where the scan's rules live),
`test/htmlsink.allow.json` (AL) and `src/escapehtml.js`. Doc last touched 2026-11-29.

| Doc claim | Verdict | Settled by |
|---|---|---|
| Bans: `document.write`, `eval`, `new Function`, string `setTimeout` | true; also `document.writeln` and string `setInterval` (not listed) | EC `no-restricted-properties`, `no-eval`, `no-new-func`, `no-implied-eval` |
| `innerHTML +=` banned | true, and `outerHTML +=` too | EC `innerHTMLPlus` |
| `outerHTML =` banned | true, any right side (the doc did not say so) | EC `outerHTML` |
| non-literal `insertAdjacentHTML` banned | true: the second argument being non-literal | EC `insertAdjacent` |
| `href`/`srcdoc` assignment banned | true only for a non-literal right side (a literal is allowed) | EC `urlAttrs` |
| `setAttribute('href'\|'src'\|'srcdoc'\|'style'\|'on*', nonLiteral)` | **incomplete**: also `formaction` and `xlink:href`, case-insensitive | EC `setAttrDynamic` |
| Exceptions are `files:` overrides, one ban each | true: `homecolony.js` (`outerHTML`); `freshcat.js`, `main.js`, `boot/frameloop.js` (`insertAdjacent`) | EC overrides |
| (not in doc) `innerHTML =` is not a lint ban; lint covers `src/**/*.js` except `src/family/private/test/` | added | EC |
| Scan "about 6 s", espree over `src/**/*.js` | true alone (5.8 s user); about 10 s under load, so now "6 s alone, 10 s busy". The test file itself has no rules: they are in H, which the doc only named under "Extend the scanner" | measured; T; H `listSrcFiles` |
| Tag test `<a`, `</`, `<!` | **imprecise**: `<` plus any letter, `/` or `!` | H `TAG` |
| Looks at `${}` in tag templates, non-literal `+` operands with a tag, right side of `innerHTML =`/`outerHTML =`/`insertAdjacentHTML(pos, rhs)` | true; `rhs` skipped only if a literal, a tag template, or a template with no holes. `+=` is not scanned | H `scanFiles`, `rhsTrivial` |
| Safe: literal, escaper call (`escapeHtml`, `esc`, `a.escapeHtml`, `e` when bound, `glyphify`, `padHtml`) | true | H `ESCAPERS`, `classify` |
| Safe: number (`Number`, `Math.*`, `parseInt`, `.toFixed`, `\| 0`, unary `+`, arithmetic, `.length`, comparisons) | **imprecise**: also `parseFloat`, `Boolean`, `++`/`--`, other unary operators and bit operators; `a + b` is *not* arithmetic-safe, it needs both sides safe; `String(safe)` is safe (not listed) | H `classify` |
| Safe: call to `*Html`/`*Svg` | **imprecise**: any callee name ending `Html`, `HTML` or `Svg`, free function or method, trusted by name; same-file functions whose returns are all safe also pass (not listed) | H `classify` |
| `phrase`/`padTag`/`pawify` with safe arguments | true | H `TRANSPARENT` |
| `.join()` of safe elements, ternary/`&&`/`\|\|`, ALL_CAPS chains, local `const`/`let` with safe values | true | H `elemsSafe`, `constChain`, `resolveIdent` |
| Private-function parameter, every call safe | true; also: defined once, at least one call, a missing argument counts as safe | H `resolveIdent` |
| Callback or `for...of` variable over a safe array | true for the first callback parameter of `map`, `forEach`, `filter`, ... (the index is safe too) | H `ITER_METHODS` |
| Allowlist: `fn::expr` keys, exact counts, `sink=` for assignments | true; counts must be positive integers, a key once only | H `flattenAllow` |
| `why` required, "real reason (not TODO)" | true but what is enforced is at least 8 characters and not TODO/TBD/FIXME/`?`; the quality is up to a reviewer | H `flattenAllow` |
| Stale entry or count too high is reported | true (three messages: stale, too high, more uses than allowed) | H `evaluate` |
| Never allowlisted: bare data-like names | true; list was short: the regex also has Caption, Thumb, Msg, Message, Nickname endings. Not applied to `sink=` entries | H `DATA_LOOKING`, `evaluate` |
| Extend: `scanFiles(files, {root})`, `evaluate(items, allowDoc)`, `knownFindings({root})`, `ESCAPERS`, `TRANSPARENT` | true | H exports |

## Allowlist audit

- 67 groups, 147 entries (`"fn::expr": count`). Every group has a `why` (shortest 45 characters), every `file` exists, no entry is empty-reasoned.
- **No stale entries and no too-high counts**: `evaluate` reports both and `npx vitest run test/htmlsink.scan.test.js` passes (3 tests).
  `npm run lint` passes. Entry targets are checked by that test (a key is matched against the real function and expression), not by line number: there
  are no line numbers in the file.
- 29 files have more than one group (different reasons per function); that is allowed. 61 of 67 reasons carry no date of checking; not required.

## Sink patterns the scan misses

Searched `src/` for `createContextualFragment`, `setHTMLUnsafe`, `DOMParser`/`parseFromString`, `setHTML(`, computed `['innerHTML']`, `{innerHTML: ...}`,
`document.write`, `.href =`, `srcdoc`: **none present**. Left to note, none of them a finding:

- `img.src = uri` in `src/board/boot.js:143` (checked: the value must start with `data:image/png;base64,`) and `src/ui/catstage.js:372` (a cat image path). `src` assignment is not
  a lint ban (only `setAttribute('src', ...)` is) and not a scan sink. An image `src` runs no script.
- A sink right side that is an identifier ending `Html`/`HTML` passes without review (trusted by name, as are `*Html()` calls). That is a design choice of the scan.
- `innerHTML +=` is not scanned but is a lint error; a new helper that sets `innerHTML` through an unusual form (computed key, `Object.assign`) would be missed by both.

## Findings

**No unescaped player-text sink found.** Nothing in the code was changed.

## Edits to docs/htmlsink-check.md

Lint list made exact (extra names, `outerHTML` any value, `formaction`/`xlink:href`, scope, overrides named); the scan's rules located in `test/helpers/htmlsink.js`;
run time given alone and busy; tag regex, numeric, `*Html`, parameter, callback and `why` rules made precise; the data-name regex list completed.
