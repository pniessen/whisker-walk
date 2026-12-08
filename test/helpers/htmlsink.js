// HTML-sink scanner (see docs/htmlsink-check.md). Pure functions, no vitest import,
// so a test can point it at scratch files: scanFiles(['/abs/or/rel/file.js'], { root }).
//
// SINK MODEL (deliberately simple, a superset of "reaches innerHTML"):
//   1. every TemplateLiteral whose text has an HTML tag (/<[A-Za-z\/!]/), wherever it sits
//      (HTML is usually built in a helper and returned, so tracking the assignment is not enough);
//   2. every `+` string chain with a string literal / template quasi holding a tag;
//   3. the right side of `x.innerHTML = rhs`, `x.outerHTML = rhs`, and the 2nd argument of
//      `insertAdjacentHTML(pos, rhs)`, when rhs is not itself a literal/template/safe helper
//      (kind 'rhs'; a plain identifier there is fine only if it is on the allowlist).
// Each `${expr}` (or non-literal `+` operand) is classified SAFE or UNCLASSIFIED.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import * as espree from 'espree';

const TAG = /<[A-Za-z/!]/;
// Escaper function names. `e` is accepted only in files that bind it (`const e = escapeHtml`
// or `= a.escapeHtml`); `esc` is escapeHtml imported under that name (confirmcard, letterpickerview); `escapeHtml` also covers denshop.js's local copy.
// glyphify (src/tv/glyphs.js) escapes every non-token run; padHtml routes to it (audit finding 7).
const ESCAPERS = new Set(['escapeHtml', 'esc', 'glyphify', 'padHtml']);
// Pass-through helpers: their result is catalog text / markup built only from their arguments, so the call
// is SAFE exactly when every argument is SAFE. phrase(id, ...args) (src/clanphrases.js) substitutes args into
// a constant catalog line; padTag(token) (src/tvseam.js); pawify(escapedHtml) (src/ui/pawicon.js).
const TRANSPARENT = new Set(['phrase', 'padTag', 'pawify']);
const NUMERIC_CALLS = new Set(['Number', 'parseInt', 'parseFloat', 'Boolean']);
const NUMERIC_METHODS = new Set(['toFixed']);
const ALL_CAPS = /^[A-Z][A-Z0-9_]*$/;
// Bare identifiers like these must be escaped in src, never allowlisted.
export const DATA_LOOKING = /^(name|label|code|thumb|text|msg|message|title|caption|petName|nickname|.*(Name|Label|Caption|Thumb|Text|Msg|Message|Title|Nickname))$/;
export const SINK_PROPS = new Set(['innerHTML', 'outerHTML']);

export function listSrcFiles(root, dir = 'src') {
  const out = [];
  const walk = (d) => {
    for (const n of readdirSync(join(root, d)).sort()) {
      const rel = `${d}/${n}`;
      const st = statSync(join(root, rel));
      if (st.isDirectory()) walk(rel);
      else if (n.endsWith('.js') && !n.endsWith('.d.ts')) out.push(rel);
    }
  };
  walk(dir);
  return out;
}

function parse(code) {
  return espree.parse(code, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true });
}

const isTagLit = (n) => n.type === 'TemplateLiteral' && n.quasis.some((q) => TAG.test(q.value.raw));
const isStrLit = (n) => n.type === 'Literal' && typeof n.value === 'string';
const calleeName = (c) => (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null);
const rootOf = (n) => {
  while (n.type === 'MemberExpression' || n.type === 'CallExpression' || n.type === 'ChainExpression') {
    n = n.type === 'MemberExpression' ? n.object : n.type === 'ChainExpression' ? n.expression : n.callee;
  }
  return n;
};

// Returns a reason string if node is SAFE, else null. `ctx.e` is true when the file binds `e` to an escaper.
export function classify(node, ctx) {
  const safe = (n) => classify(n, ctx);
  switch (node.type) {
    case 'Literal': return 'literal';
    case 'TemplateLiteral':
      // A tag-bearing template is scanned on its own; a plain one must have only safe parts.
      if (isTagLit(node)) return 'nested-html';
      return node.expressions.every(safe) ? 'nested-plain' : null;
    case 'Identifier': {
      if (ALL_CAPS.test(node.name)) return 'const-name';
      return resolveIdent(node.name, ctx) ? 'local-safe' : null;
    }
    case 'UnaryExpression': return ['+', '-', '!', 'typeof', '~'].includes(node.operator) ? 'numeric' : null;
    case 'UpdateExpression': return 'numeric';
    case 'ChainExpression': return safe(node.expression);
    case 'ConditionalExpression': return safe(node.consequent) && safe(node.alternate) ? 'ternary-safe' : null;
    case 'LogicalExpression':
      return safe(node.left) && safe(node.right) ? 'logical-safe' : null;
    case 'BinaryExpression': {
      const op = node.operator;
      if (['-', '*', '/', '%', '**', '|', '&', '^', '<<', '>>', '>>>', '<', '>', '<=', '>=', '==', '===', '!=', '!==', 'in', 'instanceof'].includes(op)) return 'numeric';
      if (op === '+') return safe(node.left) && safe(node.right) ? 'concat-safe' : null;
      return null;
    }
    case 'MemberExpression': {
      if (!node.computed && node.property.name === 'length') return 'length';
      return constChain(node, ctx) ? 'const-member' : null;
    }
    case 'CallExpression': {
      const c = node.callee;
      const name = calleeName(c);
      if (c.type === 'Identifier' && (ESCAPERS.has(name) || (name === 'e' && ctx.e))) return 'escaper';
      if (c.type === 'MemberExpression' && !c.computed && c.property.name === 'escapeHtml') return 'escaper';
      if (c.type === 'Identifier' && TRANSPARENT.has(name) && node.arguments.every((a) => a.type !== 'SpreadElement' && safe(a))) return 'transparent-call';
      if (c.type === 'Identifier' && NUMERIC_CALLS.has(name)) return 'numeric';
      if (c.type === 'MemberExpression' && !c.computed && c.object.type === 'Identifier' && c.object.name === 'Math') return 'numeric';
      if (c.type === 'MemberExpression' && !c.computed && NUMERIC_METHODS.has(c.property.name)) return 'numeric';
      if (c.type === 'Identifier' && name === 'String' && node.arguments.length === 1 && safe(node.arguments[0])) return 'string-of-safe';
      if (name && /(Html|HTML|Svg)$/.test(name)) return 'html-helper';
      // list.map(x => `<li>..</li>`).join(''): safe if the callback yields html/safe values.
      if (name === 'join' && c.type === 'MemberExpression' && elemsSafe(c.object, ctx)) return 'join-safe';
      if (c.type === 'Identifier' && localFnReturnsSafe(name, ctx)) return 'local-fn-safe';
      if (constChain(node, ctx)) return 'const-call';
      return null;
    }
    default: return null;
  }
}

// MEMBER/CALL chain rooted at an ALL_CAPS identifier; computed keys and call args must be safe.
function constChain(node, ctx) {
  let n = node;
  for (;;) {
    if (n.type === 'ChainExpression') n = n.expression;
    else if (n.type === 'MemberExpression') {
      if (n.computed && !classify(n.property, ctx)) return false;
      n = n.object;
    } else if (n.type === 'CallExpression') {
      if (!n.arguments.every((a) => classify(a, ctx))) return false;
      n = n.callee;
    } else break;
  }
  return n.type === 'Identifier' && ALL_CAPS.test(n.name);
}

// ---- local data flow (same file only; sound but conservative) ----
// A bare identifier is SAFE when it resolves (innermost enclosing function, then outwards) to a binding
// that is not a parameter / destructured / imported / loop variable and every value ever assigned to it
// (its initialiser and each later `x = ...`, `x += ...`) is itself SAFE. Cycles are assumed safe
// (`html += `<b>${n}</b>`` after `let html = ''`).
function lookup(name, scope) {
  for (let s = scope; s; s = s.parent) { const b = s.bindings.get(name); if (b) return { b, scope: s }; }
  return null;
}
function withScope(ctx, scope, f) { const old = ctx.scope; ctx.scope = scope; try { return f(); } finally { ctx.scope = old; } }
function resolveIdent(name, ctx) {
  const hit = lookup(name, ctx.scope);
  if (!hit || hit.b.poisoned || hit.b.fn) return false;
  const { b, scope } = hit;
  if (b.visiting) return true;
  b.visiting = true;
  try {
    // Element of an array (callback parameter / for-of variable): SAFE when the array's elements are.
    if (b.cbParam) {
      return withScope(ctx, b.cbParam.scope, () => constChain(b.cbParam.recv, ctx) || elemsSafe(b.cbParam.recv, ctx));
    }
    if (b.param) {
      // A parameter is SAFE when its function is private to this file (never exported, never used as a
      // value, one definition), has call sites, and every call site passes a SAFE argument (or none).
      const nb = b.param.nameB;
      if (nb.escapes || nb.vals.length !== 1 || !nb.calls || nb.calls.length === 0) return false;
      const ok = nb.calls.every((c) => {
        const spread = c.args.slice(0, b.param.index + 1).some((a) => a.type === 'SpreadElement');
        if (spread) return false;
        const a = c.args[b.param.index];
        return !a || withScope(ctx, c.scope, () => !!classify(a, ctx));
      });
      if (!ok) return false;
      return withScope(ctx, scope, () => b.vals.every((v) => classify(v, ctx)));
    }
    if (b.vals.length === 0 && b.elems.length === 0) return false;
    return withScope(ctx, scope, () => b.vals.every((v) => classify(v, ctx)));
  } finally { b.visiting = false; }
}
function fnReturnsSafe(fn, ctx, scopeOf) {
  if (fn.__visiting) return true;
  fn.__visiting = true;
  try {
    return withScope(ctx, scopeOf.get(fn) || ctx.scope, () => {
      if (fn.body.type !== 'BlockStatement') return !!classify(fn.body, ctx);
      const rets = [];
      const find = (x) => {
        if (!x || typeof x.type !== 'string') return;
        if (x.type === 'ReturnStatement') { rets.push(x); return; }
        if (x !== fn.body && /Function/.test(x.type)) return;
        for (const k of Object.keys(x)) {
          if (k === 'loc' || k === 'range') continue;
          const v = x[k];
          if (Array.isArray(v)) v.forEach(find); else if (v && typeof v === 'object') find(v);
        }
      };
      find(fn.body);
      const withArg = rets.filter((r) => r.argument);
      return withArg.length > 0 && withArg.every((r) => classify(r.argument, ctx));
    });
  } finally { fn.__visiting = false; }
}
function localFnReturnsSafe(name, ctx) {
  const hit = lookup(name, ctx.scope);
  if (!hit || hit.b.poisoned || !hit.b.fn || hit.b.vals.length === 0) return false;
  return hit.b.vals.every((f) => /Function/.test(f.type) && fnReturnsSafe(f, ctx, ctx.scopeOf));
}
// Does this array-valued expression hold only SAFE elements?
function elemsSafe(n, ctx) {
  if (n.type === 'ChainExpression') n = n.expression;
  if (n.type === 'ConditionalExpression') return elemsSafe(n.consequent, ctx) && elemsSafe(n.alternate, ctx);
  if (n.type === 'ArrayExpression') return n.elements.every((x) => x && (x.type === 'SpreadElement' ? elemsSafe(x.argument, ctx) : classify(x, ctx)));
  if (n.type === 'Identifier') {
    const hit = lookup(n.name, ctx.scope);
    if (!hit || hit.b.poisoned || hit.b.fn || hit.b.vals.length === 0) return false;
    if (hit.b.visiting) return true;
    hit.b.visiting = true;
    try {
      return withScope(ctx, hit.scope, () => hit.b.vals.every((v) => elemsSafe(v, ctx)) && hit.b.elems.every((x) => classify(x, ctx)));
    } finally { hit.b.visiting = false; }
  }
  if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed) {
    const m = n.callee.property.name;
    if (['filter', 'slice', 'reverse', 'sort', 'flat'].includes(m)) return elemsSafe(n.callee.object, ctx);
    if (m === 'concat') return elemsSafe(n.callee.object, ctx) && n.arguments.every((a) => elemsSafe(a, ctx));
    if (m === 'map') {
      const fn = n.arguments[0];
      if (!fn) return false;
      if (fn.type === 'Identifier' && (ESCAPERS.has(fn.name) || (fn.name === 'e' && ctx.e))) return true;
      if (fn.type === 'Identifier' && ['Number', 'String'].includes(fn.name) && fn.name === 'Number') return true;
      if (fn.type === 'ArrowFunctionExpression' || fn.type === 'FunctionExpression') return fnReturnsSafe(fn, ctx, ctx.scopeOf);
      if (fn.type === 'Identifier') return localFnReturnsSafe(fn.name, ctx);
    }
  }
  return false;
}

function fnName(stack) {
  for (let i = stack.length - 1; i >= 0; i--) {
    const n = stack[i];
    if (n.type === 'FunctionDeclaration' && n.id) return n.id.name;
    if (n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression') {
      const p = stack[i - 1];
      if (p && p.type === 'VariableDeclarator' && p.id.type === 'Identifier') return p.id.name;
      if (p && (p.type === 'MethodDefinition' || p.type === 'Property') && !p.computed && p.key.name) return p.key.name;
      if (p && p.type === 'AssignmentExpression' && p.left.type === 'MemberExpression' && !p.left.computed) return p.left.property.name;
      if (n.type === 'FunctionExpression' && n.id) return n.id.name;
    }
  }
  return '<module>';
}

const ITER_METHODS = new Set(['map', 'forEach', 'filter', 'some', 'every', 'find', 'findIndex', 'flatMap']);
const isFn = (n) => n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';
function patternNames(p, out = []) {
  if (!p) return out;
  switch (p.type) {
    case 'Identifier': out.push(p.name); break;
    case 'ObjectPattern': p.properties.forEach((x) => patternNames(x.type === 'RestElement' ? x.argument : x.value, out)); break;
    case 'ArrayPattern': p.elements.forEach((x) => patternNames(x, out)); break;
    case 'RestElement': patternNames(p.argument, out); break;
    case 'AssignmentPattern': patternNames(p.left, out); break;
    default: break;
  }
  return out;
}
// Pass 1: scopes (Program + each function) with bindings; pass 2: later assignments / array pushes.
function buildScopes(ast, ctx) {
  const mk = (parent) => ({ parent, bindings: new Map() });
  const bind = (scope, name) => { let b = scope.bindings.get(name); if (!b) { b = { vals: [], elems: [], poisoned: false, fn: false }; scope.bindings.set(name, b); } return b; };
  const poison = (scope, names) => names.forEach((n) => { bind(scope, n).poisoned = true; });
  const kids = (node, f) => {
    for (const k of Object.keys(node)) {
      if (k === 'loc' || k === 'range') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && f(c, k));
      else if (v && typeof v.type === 'string') f(v, k);
    }
  };
  const loopHeads = new WeakMap();
  const root = mk(null);
  ctx.scopeOf.set(ast, root);
  const p1 = (node, scope, parent, key) => {
    let sc = scope;
    if (isFn(node)) {
      if (node.type === 'FunctionDeclaration' && node.id) { const b = bind(scope, node.id.name); b.fn = true; b.vals.push(node); }
      sc = mk(scope);
      ctx.scopeOf.set(node, sc);
      // Name binding of this function, if it has one (declaration, or `const f = () => ...`).
      let nameB = null;
      if (node.type === 'FunctionDeclaration' && node.id) nameB = scope.bindings.get(node.id.name);
      else if (parent && parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier' && key === 'init') nameB = scope.bindings.get(parent.id.name);
      const cbCall = parent && parent.type === 'CallExpression' && key === 'arguments' && parent.callee.type === 'MemberExpression'
        && !parent.callee.computed && ITER_METHODS.has(parent.callee.property.name) && parent.arguments[0] === node ? parent : null;
      node.params.forEach((pp, index) => {
        const id = pp.type === 'AssignmentPattern' ? pp.left : pp;
        if (cbCall && pp.type === 'Identifier' && index === 0) bind(sc, id.name).cbParam = { recv: cbCall.callee.object, scope };
        else if (cbCall && pp.type === 'Identifier' && index === 1) bind(sc, id.name).vals.push({ type: 'Literal', value: 0, range: pp.range, loc: pp.loc });
        else if (id.type === 'Identifier' && nameB) {
          const pb = bind(sc, id.name);
          pb.param = { index, nameB };
          if (pp.type === 'AssignmentPattern') pb.vals.push(pp.right);
        } else poison(sc, patternNames(pp));
      });
      if (node.type === 'FunctionExpression' && node.id) poison(sc, [node.id.name]);
    } else if (node.type === 'VariableDeclarator') {
      const loop = parent && parent.type === 'VariableDeclaration' ? loopHeads.get(parent) : null;
      const inLoopHead = !!loop;
      if (inLoopHead && node.id.type === 'Identifier' && loop.type === 'ForOfStatement') bind(scope, node.id.name).cbParam = { recv: loop.right, scope };
      else if (node.id.type !== 'Identifier' || inLoopHead) poison(scope, patternNames(node.id));
      else {
        const b = bind(scope, node.id.name);
        if (node.init) {
          if (isFn(node.init)) b.fn = true;
          if (node.init.type === 'ArrayExpression') b.elems.push(...node.init.elements.filter((x) => x && x.type !== 'SpreadElement'));
          b.vals.push(node.init.type === 'ArrayExpression' && node.init.elements.some((x) => x && x.type === 'SpreadElement') ? node.init : node.init.type === 'ArrayExpression' ? { type: 'ArrayExpression', elements: [], range: node.init.range, loc: node.init.loc } : node.init);
        }
      }
    } else if (node.type === 'ImportDeclaration') poison(scope, node.specifiers.map((x) => x.local.name));
    else if (node.type === 'ClassDeclaration' && node.id) poison(scope, [node.id.name]);
    else if (node.type === 'CatchClause' && node.param) poison(scope, patternNames(node.param));
    if ((node.type === 'ForOfStatement' || node.type === 'ForInStatement') && node.left.type === 'VariableDeclaration') loopHeads.set(node.left, node);
    if ((node.type === 'ForOfStatement' || node.type === 'ForInStatement') && node.left.type !== 'VariableDeclaration') poison(scope, patternNames(node.left));
    kids(node, (c, k) => p1(c, sc, node, k));
  };
  p1(ast, root, null, null);
  const p2 = (node, scope, parent, key) => {
    let sc = scope;
    if (ctx.scopeOf.has(node)) sc = ctx.scopeOf.get(node);
    if (node.type === 'Identifier' && parent) {
      const declId = (key === 'id' && (parent.type === 'FunctionDeclaration' || parent.type === 'VariableDeclarator' || parent.type === 'FunctionExpression' || parent.type === 'ClassDeclaration'));
      const isCallee = parent.type === 'CallExpression' && key === 'callee';
      const isProp = (parent.type === 'MemberExpression' && key === 'property' && !parent.computed) || (parent.type === 'Property' && key === 'key' && !parent.computed && !parent.shorthand);
      if (!declId && !isCallee && !isProp) { const hit = lookup(node.name, sc); if (hit && hit.b.fn) hit.b.escapes = true; }
    }
    if (node.type === 'ExportNamedDeclaration' && node.declaration) {
      const d = node.declaration;
      const names = d.type === 'FunctionDeclaration' && d.id ? [d.id.name] : d.type === 'VariableDeclaration' ? d.declarations.flatMap((x) => patternNames(x.id)) : [];
      names.forEach((n) => { const hit = lookup(n, sc); if (hit) hit.b.escapes = true; });
    }
    if (node.type === 'CallExpression' && node.callee.type === 'Identifier') {
      const hit = lookup(node.callee.name, sc);
      if (hit && hit.b.fn) (hit.b.calls ||= []).push({ args: node.arguments, scope: sc });
    }
    if (node.type === 'AssignmentExpression') {
      const l = node.left;
      if (l.type === 'Identifier') {
        const hit = lookup(l.name, sc);
        if (hit) { if (node.operator === '=' || node.operator === '+=' || node.operator === '||=' || node.operator === '??=') hit.b.vals.push(node.right); else hit.b.vals.push({ type: 'Literal', value: 0, range: node.range, loc: node.loc }); }
      } else if (l.type === 'MemberExpression' && l.computed && l.object.type === 'Identifier') {
        const hit = lookup(l.object.name, sc);
        if (hit) hit.b.elems.push(node.right);
      } else if (l.type !== 'MemberExpression') poison(sc, patternNames(l.type === 'ObjectPattern' || l.type === 'ArrayPattern' ? l : null));
    }
    if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && !node.callee.computed && node.callee.object.type === 'Identifier') {
      const m = node.callee.property.name;
      if (['push', 'unshift', 'splice', 'fill'].includes(m)) {
        const hit = lookup(node.callee.object.name, sc);
        if (hit) hit.b.elems.push(...node.arguments.map((a) => (a.type === 'SpreadElement' ? { type: 'Identifier', name: '__spread__', range: a.range, loc: a.loc } : a)));
      }
    }
    kids(node, (c, k) => p2(c, sc, node, k));
  };
  p2(ast, root, null, null);
}

// Scan files (paths relative to root). Returns [{key, file, fn, expr, kind, line, safe, reason}].
export function scanFiles(files, { root = process.cwd() } = {}) {
  const items = [];
  for (const file of files) {
    const abs = join(root, file);
    const code = readFileSync(abs, 'utf8');
    const rel = relative(root, abs).split(sep).join('/');
    let ast;
    try { ast = parse(code); } catch (err) { throw new Error(`htmlsink: cannot parse ${rel}: ${err.message}`); }
    const ctx = { e: /\bconst\s+e\s*=\s*(?:\w+\.)?escapeHtml\b/.test(code), scope: null, scopeOf: new Map() };
    buildScopes(ast, ctx);
    const add = (node, kind, stack) => {
      const expr = code.slice(node.range[0], node.range[1]).replace(/\s+/g, ' ').trim();
      const reason = kind === 'rhs' ? classifyRhs(node, ctx) : classify(node, ctx);
      items.push({ key: `${rel}::${fnName(stack)}::${kind === 'rhs' ? 'sink=' : ''}${expr}`, file: rel, fn: fnName(stack), expr, kind, line: node.loc.start.line, safe: !!reason, reason });
    };
    const walk = (node, stack) => {
      if (ctx.scopeOf.has(node)) ctx.scope = ctx.scopeOf.get(node);
      if (isTagLit(node)) node.expressions.forEach((x) => add(x, 'tpl', stack));
      if (node.type === 'BinaryExpression' && node.operator === '+') {
        const parent = stack[stack.length - 1];
        if (!(parent && parent.type === 'BinaryExpression' && parent.operator === '+')) {
          const parts = [];
          const flat = (n) => (n.type === 'BinaryExpression' && n.operator === '+' ? (flat(n.left), flat(n.right)) : parts.push(n));
          flat(node);
          if (parts.some((p) => isStrLit(p) && TAG.test(p.value))) {
            parts.filter((p) => !isStrLit(p)).forEach((p) => add(p, 'cat', stack));
          }
        }
      }
      if (node.type === 'AssignmentExpression' && node.left.type === 'MemberExpression' && !node.left.computed && SINK_PROPS.has(node.left.property.name) && node.operator === '=') {
        if (!rhsTrivial(node.right)) add(node.right, 'rhs', stack);
      }
      if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && !node.callee.computed && node.callee.property.name === 'insertAdjacentHTML' && node.arguments[1]) {
        if (!rhsTrivial(node.arguments[1])) add(node.arguments[1], 'rhs', stack);
      }
      stack.push(node);
      for (const k of Object.keys(node)) {
        if (k === 'loc' || k === 'range') continue;
        const v = node[k];
        if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && walk(c, stack));
        else if (v && typeof v.type === 'string') walk(v, stack);
      }
      stack.pop();
      if (ctx.scopeOf.has(node)) ctx.scope = ctx.scopeOf.get(node).parent;
    };
    walk(ast, []);
  }
  return items;
}

// A sink right-hand side that needs no entry: literals (incl. ''), tag templates (their holes are
// scanned), calls to *Html helpers / escapers.
function rhsTrivial(n) {
  if (n.type === 'Literal') return true;
  if (n.type === 'TemplateLiteral') return isTagLit(n) || n.expressions.length === 0;
  return false;
}
function classifyRhs(n, ctx) {
  // Same rules as holes; additionally an Html-named identifier is a helper result.
  const r = classify(n, ctx);
  if (r) return r;
  if (n.type === 'Identifier' && /(Html|HTML)$/.test(n.name)) return 'html-named-var';
  return null;
}

// "Bare identifier that looks like user data" inside a hole (never allowlistable).
export function isDataLookingBare(item) {
  return item.kind !== 'rhs' && /^[A-Za-z_$][\w$]*$/.test(item.expr) && DATA_LOOKING.test(item.expr);
}

// ---- allowlist evaluation -------------------------------------------------------------------------
// Allowlist file shape (test/htmlsink.allow.json):
//   { "groups": [ { "file": "src/x.js", "why": "reason", "items": { "enclosingFn::expression": count, ... } } ] }
// The full key of an item is `${file}::${enclosingFn}::${expression}` (rhs sinks: `...::sink=${expression}`).
// `count` is exact: more means a new unreviewed use, fewer means a stale entry (ratchet).
export function flattenAllow(doc) {
  const problems = [];
  const entries = new Map(); // fullKey -> { count, why }
  if (!doc || !Array.isArray(doc.groups)) return { entries, problems: ['allowlist: missing "groups" array'] };
  doc.groups.forEach((g, gi) => {
    const where = `allowlist group #${gi} (${g && g.file})`;
    if (!g || typeof g.file !== 'string' || !g.file.startsWith('src/')) { problems.push(`${where}: "file" must be a src/ path`); return; }
    if (typeof g.why !== 'string' || g.why.trim().length < 8 || /^(todo|tbd|fixme|\?+)$/i.test(g.why.trim())) problems.push(`${where}: "why" is required (a real reason, not TODO)`);
    if (!g.items || typeof g.items !== 'object') { problems.push(`${where}: "items" missing`); return; }
    for (const [k, n] of Object.entries(g.items)) {
      if (!Number.isInteger(n) || n < 1) problems.push(`${where}: count for "${k}" must be a positive integer`);
      const full = `${g.file}::${k}`;
      if (entries.has(full)) problems.push(`${where}: duplicate entry ${full}`);
      entries.set(full, { count: n, why: g.why });
    }
  });
  return { entries, problems };
}

const exprOfKey = (full) => {
  const parts = full.split('::');
  return parts.slice(2).join('::').replace(/^sink=/, '');
};

// Compare scan results with the allowlist. Returns { problems, stats }.
export function evaluate(items, allowDoc) {
  const { entries, problems } = flattenAllow(allowDoc);
  const found = new Map();
  for (const it of items) if (!it.safe) found.set(it.key, (found.get(it.key) ?? 0) + 1);
  for (const [key, n] of found) {
    const expr = exprOfKey(key);
    if (/^[A-Za-z_$][\w$]*$/.test(expr) && DATA_LOOKING.test(expr) && !key.includes('::sink=')) {
      problems.push(`FINDING (never allowlist, escape it in src): bare data-looking identifier unescaped in HTML: ${key}`);
      continue;
    }
    const a = entries.get(key);
    if (!a) problems.push(`unreviewed interpolation (escape it, or add to test/htmlsink.allow.json with a why): ${key} x${n}`);
    else if (n > a.count) problems.push(`more uses than allowlisted (${n} > ${a.count}): ${key}`);
    else if (n < a.count) problems.push(`allowlist count too high (found ${n}, allowlisted ${a.count}); lower it: ${key}`);
  }
  for (const [key, a] of entries) {
    const expr = exprOfKey(key);
    if (/^[A-Za-z_$][\w$]*$/.test(expr) && DATA_LOOKING.test(expr) && !key.includes('::sink=')) problems.push(`allowlist entry for a bare data-looking identifier is not allowed: ${key}`);
    if (!found.has(key)) problems.push(`stale allowlist entry (no longer found; delete it): ${key}`);
  }
  const total = items.length;
  const auto = items.filter((i) => i.safe).length;
  const listed = [...found.values()].reduce((x, y) => x + y, 0);
  return { problems, stats: { total, autoSafe: auto, allowlisted: listed, distinctEntries: entries.size } };
}

// ---- documented audit findings that are not interpolations --------------------------------------------
// F2 (progression.js sanitizeState petName not validated on load) and F3 (colony.js server-row names checked
// with validPetName only, which has no blocklist) from docs/security-audit.md. Returns the ids still present.
const NAME_GUARDS = new Set(['validPetName', 'safeRemoteName', 'goodNewPetName', 'sanitizePetName']);
function hasCall(node, names) {
  let hit = false;
  const go = (n) => {
    if (hit || !n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && names.has(n.callee.name)) { hit = true; return; }
    for (const k of Object.keys(n)) {
      if (k === 'loc' || k === 'range') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(go); else if (v && typeof v === 'object') go(v);
    }
  };
  go(node);
  return hit;
}
function propsNamed(node, re, out = []) {
  if (!node || typeof node.type !== 'string') return out;
  if (node.type === 'Property' && !node.computed && re.test(node.key.name ?? '')) out.push(node);
  for (const k of Object.keys(node)) {
    if (k === 'loc' || k === 'range') continue;
    const v = node[k];
    if (Array.isArray(v)) v.forEach((c) => propsNamed(c, re, out)); else if (v && typeof v === 'object') propsNamed(v, re, out);
  }
  return out;
}
export function knownFindings({ root = process.cwd() } = {}) {
  const found = [];
  const progFiles = ['src/progression.js', 'src/progsanitize.js'].filter((f) => existsSync(join(root, f))); // the cleaning moved to progsanitize.js (#264)
  const pn = progFiles.flatMap((f) => propsNamed(parse(readFileSync(join(root, f), 'utf8')), /^petName$/)).filter((p) => p.value.type !== 'Literal');
  if (pn.length && pn.some((p) => !hasCall(p.value, NAME_GUARDS))) found.push('F2');
  const colony = parse(readFileSync(join(root, 'src/colony.js'), 'utf8'));
  const names = propsNamed(colony, /^(petName|joinerPetName|inviterPetName)$/);
  if (names.some((p) => hasCall(p.value, new Set(['validPetName'])) && !hasCall(p.value, new Set(['safeRemoteName', 'goodNewPetName'])))) found.push('F3');
  return found;
}
