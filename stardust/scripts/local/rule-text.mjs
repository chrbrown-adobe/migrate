// rule-text.mjs <css> <selector-regex> — print full rule text (selector{decls}) of matching top-level/@media rules, untruncated
import { readFileSync } from 'node:fs';
const css = readFileSync(process.argv[2], 'utf8'); const re = new RegExp(process.argv[3]);
// naive tokenizer for minified css: walk braces
let i = 0, depth = 0, start = 0, media = [];
const out = [];
while (i < css.length) {
  const ch = css[i];
  if (ch === '"' || ch === "'") { const q = ch; i++; while (i < css.length && css[i] !== q) { if (css[i] === '\\') i++; i++; } i++; continue; }
  if (ch === '{') { const sel = css.slice(start, i).trim(); if (sel.startsWith('@')) { media.push(sel); start = i + 1; i++; continue; } const end = (() => { let j = i + 1; while (j < css.length && css[j] !== '}') { if (css[j] === '"' || css[j] === "'") { const q = css[j]; j++; while (css[j] !== q) { if (css[j] === '\\') j++; j++; } } j++; } return j; })(); if (re.test(sel)) out.push((media.length ? media.join(' ') + ' ' : '') + sel + '{' + css.slice(i + 1, end) + '}'); i = end + 1; start = i; continue; }
  if (ch === '}') { media.pop(); i++; start = i; continue; }
  i++;
}
console.log(out.join('\n'));
