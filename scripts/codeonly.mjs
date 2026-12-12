// A JavaScript source reduced to what it does: no comments, JSDoc included, no layout and no optional punctuation.
// It is the parsed tree, so a "//" inside a string or a pattern is never taken for a comment, and the brackets a JSDoc
// cast needs (/** @type {X} */ (y)) do not count either. scripts/placehash.mjs hashes this, not the raw text.
import { parse } from 'acorn';

/** @param {string} src an ES module */
export function parseModule(src) {
  return parse(src, { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true });
}

/** @param {import('acorn').Node} tree @returns {string} the tree without positions or the spelling of literals */
export function codeOnly(tree) {
  return JSON.stringify(tree, function (key, value) {
    if (key === 'start' || key === 'end') return undefined;
    if (key === 'raw' && /** @type {{ type?: string }} */ (this).type === 'Literal') return undefined; // 'a' is "a"
    return typeof value === 'bigint' ? `${value}n` : value;
  });
}

/** @param {unknown} node @returns {string[]} what the module imports: static, re-exported and literal import() calls */
export function importedSpecs(node) {
  /** @type {string[]} */
  const specs = [];
  const walk = (/** @type {any} */ n) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!n || typeof n !== 'object') return;
    if (/^(ImportDeclaration|ImportExpression|ExportNamedDeclaration|ExportAllDeclaration)$/.test(n.type) && typeof n.source?.value === 'string') specs.push(n.source.value);
    Object.values(n).forEach(walk);
  };
  walk(node);
  return specs;
}
