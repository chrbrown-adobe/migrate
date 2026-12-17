// Lift line ranges of a prototype stylesheet into EDS block/foundation CSS:
// BEM class names → kebab-case (`a__b--c` → `a-b-c`), min-width queries → range notation,
// every selector scoped under a prefix (kept as-is when it starts with `body`, `html` or `:root`).
// usage: node eds-lift.mjs <css> <from-to[,from-to…]> <prefix|-> [--root <cls>=<sel>,…]
import { readFileSync } from 'node:fs';
import postcss from 'postcss';

const [file, ranges, prefix, ...rest] = process.argv.slice(2);
const roots = {};
const ri = rest.indexOf('--root');
if (ri >= 0) rest[ri + 1].split(',').forEach((p) => { const [k, v] = p.split('='); roots[k] = v; });

const lines = readFileSync(file, 'utf8').split('\n');
const picked = ranges.split(',').flatMap((r) => {
  const [a, b] = r.split('-').map(Number);
  return lines.slice(a - 1, b);
}).join('\n');

const kebab = (s) => s.replace(/\.([A-Za-z0-9_-]+)/g, (m, c) => `.${c.replace(/__/g, '-').replace(/--/g, '-')}`);
const scope = (sel) => {
  const s = kebab(sel.trim());
  if (/^(body|html|:root)\b/.test(s) || prefix === '-') return s;
  const m = s.match(/^\.([a-z0-9-]+)/);
  if (m && roots[m[1]] !== undefined) return roots[m[1]] + s.slice(m[0].length);
  return `${prefix} ${s}`;
};

const root = postcss.parse(picked);
root.walkRules((rule) => {
  if (rule.parent?.type === 'atrule' && /keyframes/.test(rule.parent.name)) return;
  rule.selectors = rule.selectors.map(scope);
});
root.walkAtRules('media', (at) => {
  at.params = at.params.replace(/\(min-width:\s*([\d.]+px)\)/g, '(width >= $1)');
});
root.walkAtRules('container', (at) => {
  at.params = at.params.replace(/\(width > ([\d.]+px)\)/g, '(width > $1)');
});
process.stdout.write(`${root.toString().trim()}\n`);
