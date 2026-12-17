// Dump header mega menu + footer link structure from a captured page as compact text.
import { readFileSync } from 'node:fs';
import * as cheerio from 'cheerio';
const $ = cheerio.load(readFileSync(process.argv[2], 'utf8'));
const t = (e) => $(e).text().replace(/\s+/g, ' ').trim();
const sel = process.argv[3] || 'header';
function walk(el, d) {
  $(el).children().each((_, c) => {
    const tag = c.tagName; const cls = ($(c).attr('class') || '').trim();
    if (tag === 'a') { console.log(`${'  '.repeat(d)}A "${t(c)}" -> ${$(c).attr('href')}${$(c).attr('aria-label') ? ' [aria=' + $(c).attr('aria-label') + ']' : ''} .${cls.replace(/ /g, '.')}`); return; }
    if (tag === 'li' && $(c).children().length === 0) { console.log(`${'  '.repeat(d)}LI "${t(c)}" .${cls}`); return; }
    if (/^h\d$|^p$|^button$/.test(tag)) { console.log(`${'  '.repeat(d)}${tag.toUpperCase()} "${t(c)}" .${cls}`); }
    if (['ul', 'li', 'nav', 'div', 'section', 'form'].includes(tag) && /menu|dropdown|col|row|nav|footer|list/.test(cls + tag)) console.log(`${'  '.repeat(d)}<${tag} .${cls.replace(/ /g, '.')}>`);
    if (tag !== 'button' && tag !== 'svg' && tag !== 'script') walk(c, d + 1);
  });
}
walk($(sel).first(), 0);
