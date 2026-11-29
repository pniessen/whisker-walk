# HTML sink check

Keeps player-controlled text out of `innerHTML`. Background: `docs/security-audit.md`.

## What runs

- `npm run lint`: ESLint bans in `eslint.config.js` (`document.write`, `eval`, `new Function`, string `setTimeout`, `innerHTML +=`, `outerHTML =`, non-literal `insertAdjacentHTML`, `href`/`srcdoc` assignment, `setAttribute('href'|'src'|'srcdoc'|'style'|'on*', nonLiteral)`). A reviewed exception is an `files:` override in that config that lifts exactly one ban, with a comment. Do not use `eslint-disable`.
- `npx vitest run test/htmlsink.scan.test.js` (about 6 s): parses every `src/**/*.js` with espree.

## What the scan looks at

Every `${expr}` in a template literal that contains an HTML tag (`<a`, `</`, `<!`), every non-literal operand of a `+` string chain with a tag, and the right side of `x.innerHTML = rhs` / `outerHTML = rhs` / `insertAdjacentHTML(pos, rhs)` when it is not a literal. (Superset of "reaches a sink": HTML is usually built in a helper and returned.)

An expression is **safe** automatically when it is: a literal; an escaper call (`escapeHtml`, `esc`, `a.escapeHtml`, `e` where the file binds `e` to it, `glyphify`, `padHtml`); a number (`Number`, `Math.*`, `parseInt`, `.toFixed`, `| 0`, unary `+`, arithmetic, `.length`, comparisons); a call to a function named `*Html`/`*Svg`, or a nested tag template (their own holes are scanned separately); `phrase(...)`/`padTag(...)`/`pawify(...)` with only safe arguments; `list.join()` where every element is safe (`.map` callbacks, `push`ed values, array literals); a ternary or `&&`/`||` of safe parts; an ALL_CAPS name or a member/call chain rooted at one (be conservative: only use ALL_CAPS for frozen constants); a local `const`/`let` whose every assigned value is safe; a parameter of a file-private function (not exported, not passed around) whose every call site passes a safe argument; a callback or `for...of` variable over a safe array.

Everything else is unclassified and must be on the allowlist.

## Add an allowlist entry

1. Run the test; it prints `unreviewed interpolation: src/x.js::fn::expr xN`.
2. First try to escape it in `src/` (wrap in `escapeHtml(...)`). That is almost always the right fix.
3. If it really is constant or numeric, add it to `test/htmlsink.allow.json`: find the group for that file with a fitting `why` (or add a group) and add `"fn::expr": count`. The key is `enclosingFunction::expression-source` (whitespace collapsed); `count` is exact. For an assignment sink the expression is written `sink=<rhs>`. `why` is required and must be a real reason (not `TODO`).
4. When code is deleted or escaped, the test reports a stale entry or a count that is too high: delete or lower it. The list only shrinks.

Never allowlisted: a bare identifier named like player text (`name`, `label`, `text`, `title`, `caption`, `code`, `thumb`, `msg`, `message`, `petName`, `nickname`, or ending in Name/Label/Text/Title...). The test reports it as a FINDING; escape it in `src/`.

## Extend the scanner

`test/helpers/htmlsink.js` exports `scanFiles(files, { root })`, `evaluate(items, allowDoc)` and `knownFindings({ root })`. Point `scanFiles` at a scratch directory to try a rule without touching `src/`. Add a new trusted escaper to `ESCAPERS` or a pass-through helper to `TRANSPARENT` only after reading its source.
