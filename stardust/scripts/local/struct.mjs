// struct.mjs <page.html> <selector> [index] — compact structure: tag.class, text, href, src/alt; skips bare wrappers
import { readFileSync } from 'node:fs';
import * as cheerio from 'cheerio';
const $ = cheerio.load(readFileSync(process.argv[2], 'utf8'));
const root = $(process.argv[3]).eq(+(process.argv[4] || 0));
const T = (s) => s.replace(/\s+/g, ' ').trim();
function walk(el, d) {
  $(el).children().each((_, c) => {
    const tag = c.tagName; if (['script', 'style', 'noscript', 'svg', 'path'].includes(tag)) { if (tag === 'svg') console.log(`${'  '.repeat(d)}svg.${$(c).attr('class') || ''}`); return; }
    const cls = T($(c).attr('class') || ''); const own = T($(c).contents().filter((_, n) => n.type === 'text').text());
    const attrs = ['href', 'alt', 'aria-label', 'id', 'data-src', 'src', 'role', 'type'].map((a) => $(c).attr(a) ? `${a}=${String($(c).attr(a)).slice(0, 80)}` : '').filter(Boolean).join(' ');
    const bare = tag === 'div' && !own && !attrs;
    if (!bare || cls) console.log(`${'  '.repeat(d)}${tag}${cls ? '.' + cls.replace(/ /g, '.') : ''}${attrs ? ' {' + attrs + '}' : ''}${own ? ' "' + own.slice(0, 160) + '"' : ''}`);
    walk(c, d + 1);
  });
}
walk(root, 0);
