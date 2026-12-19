# HTML sink check

Keeps player-controlled text out of `innerHTML`. Background: `docs/security-audit.md`.

## What runs

- `npm run lint`: ESLint bans in `eslint.config.js`, for `src/**/*.js` (not `src/family/private/test/`): `document.write` and `document.writeln`, `eval`, `new Function`, string `setTimeout`/`setInterval` (`no-implied-eval`), any `outerHTML =`, `innerHTML +=` / `outerHTML +=`, `insertAdjacentHTML` whose second argument is not a literal, `href = ` / `srcdoc = ` assigned a non-literal, and `setAttribute(name, nonLiteral)` where the literal name is `on*`, `href`, `src`, `srcdoc`, `style`, `formaction` or `xlink:href` (any case). A plain `innerHTML = rhs` is **not** a lint ban: the scan below covers it. `setAttribute` with a computed name is not banned either (three.js geometry uses it). A reviewed exception is a `files:` override in that config that lifts exactly one ban (today: `homecolony.js` for `outerHTML =`; `freshcat.js`, `main.js`, `boot/frameloop.js` for `insertAdjacentHTML`), with a comment. Do not use `eslint-disable`.
- `npx vitest run test/htmlsink.scan.test.js` (about 6 s alone, about 10 s on a busy machine; most of it is parsing): the test file only loads `test/htmlsink.allow.json` and runs three checks (the scan covers over 1000 interpolations, every unsafe one is on the allowlist exactly, and the open audit findings match the known list, now empty). The scanning rules are in `test/helpers/htmlsink.js` (espree over every `src/**/*.js`).

## What the scan looks at

Every `${expr}` in a template literal that contains an HTML tag (`<` followed by a letter, `/` or `!`), every non-literal operand of a `+` string chain with a tag, and the right side of `x.innerHTML = rhs` / `outerHTML = rhs` / `insertAdjacentHTML(pos, rhs)` when it is not a literal or a tag template. (`innerHTML +=`, computed `el['innerHTML']` and other sinks are not scanned; the first is a lint ban, the others do not occur in `src/`.) (Superset of "reaches a sink": HTML is usually built in a helper and returned.)

An expression is **safe** automatically when it is: a literal; an escaper call (`escapeHtml`, `esc`, `a.escapeHtml`, `e` where the file binds `e` to it, `glyphify`, `padHtml`); a number (`Number`, `parseInt`, `parseFloat`, `Boolean`, `Math.*`, `.toFixed`, `| 0` and other bit operators, unary `+ - ! ~ typeof`, `++`/`--`, `- * / % **`, `.length`, comparisons; but `a + b` is safe only when both sides are), `String(safe)`; a call to any function or method whose name ends in `Html`, `HTML` or `Svg` (trusted by name, so name nothing `...Html` that returns unescaped text), a call to a same-file function whose every `return` is safe, or a nested tag template (their own holes are scanned separately); `phrase(...)`/`padTag(...)`/`pawify(...)` with only safe arguments; `list.join()` where every element is safe (`.map` callbacks, `push`ed values, array literals); a ternary or `&&`/`||` of safe parts; an ALL_CAPS name or a member/call chain rooted at one (be conservative: only use ALL_CAPS for frozen constants); a local `const`/`let` whose every assigned value is safe; a parameter of a file-private function (not exported, not passed around, defined once, with at least one call) whose every call site passes a safe argument or none; the first parameter of an iteration callback (`map`, `forEach`, `filter`, ...) or a `for...of` variable over a safe array. Destructured, imported, `catch` and `for...in` names are never safe. In a sink position (`innerHTML = html`) an identifier ending in `Html`/`HTML` also passes.

Everything else is unclassified and must be on the allowlist.

## Add an allowlist entry

1. Run the test; it prints `unreviewed interpolation: src/x.js::fn::expr xN`.
2. First try to escape it in `src/` (wrap in `escapeHtml(...)`). That is almost always the right fix.
3. If it really is constant or numeric, add it to `test/htmlsink.allow.json`: find the group for that file with a fitting `why` (or add a group) and add `"fn::expr": count`. The key is `enclosingFunction::expression-source` (whitespace collapsed); `count` is exact. For an assignment sink the expression is written `sink=<rhs>`. `why` is required: at least 8 characters and not `TODO`/`TBD`/`FIXME` (the test cannot judge the reason; a reviewer does). Counts must be positive integers and a key may appear once.
4. When code is deleted or escaped, the test reports a stale entry or a count that is too high: delete or lower it. The list only shrinks.

Never allowlisted: a bare identifier named like player text (`name`, `label`, `text`, `title`, `caption`, `code`, `thumb`, `msg`, `message`, `petName`, `nickname`, or ending in Name/Label/Caption/Thumb/Text/Msg/Message/Title/Nickname; not applied to `sink=` entries). The test reports it as a FINDING; escape it in `src/`.

## Extend the scanner

`test/helpers/htmlsink.js` exports `scanFiles(files, { root })`, `evaluate(items, allowDoc)` and `knownFindings({ root })`. Point `scanFiles` at a scratch directory to try a rule without touching `src/`. Add a new trusted escaper to `ESCAPERS` or a pass-through helper to `TRANSPARENT` only after reading its source.
