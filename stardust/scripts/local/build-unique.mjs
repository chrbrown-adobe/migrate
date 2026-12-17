// Builds stardust/prototypes/<slug>-proposed.html for the `unique` archetype (admission/academic-catalogs: classic SNHU
// template, breadcrumb + h1 + intro copy, then the embedded Kuali academic-catalog app) from the captured page: clean
// re-authored markup, every string, href and alt taken verbatim from the capture (no rewording, no DOM copy). The header
// and footer are the gated canon chrome, taken from the home prototype unchanged; the classic template and its shared
// modules (breadcrumb, copy) live in classic.css; this archetype's own rules in admission-academic-catalogs.css.
// The catalog widget is dynamic-features row 14 `catalog-app` (embed-passthrough): it is NOT recreated. The builder
// emits the source's own embed — the Kuali stylesheet, an empty #kuali-catalog mount, the window.subdomain /
// window.catalogId globals and the Kuali runtime script, all read from the capture — so the catalog stays on kuali and
// hydrates exactly as on the live page (CSS-portation fallback, JS-hydrated widget). The source's inline glue script
// after the runtime (header-form submit suppression / input#Search reset) targets elements that do not exist and is
// dropped. Blocks it does not model are reported on stderr ("unhandled block …"), never silently dropped.
// usage: node stardust/scripts/local/build-unique.mjs [slug] [--out <file>] [--css <page css>]
//   slug defaults to admission-academic-catalogs; the page URL comes from the capture's JSON (finalUrl / url).
//   --css   the archetype stylesheet linked after canon.css + classic.css (default <slug>.css)
//   The page <title> is the capture's og:title: the captured <title> ("Home") is the Kuali runtime's retitle, which the
//   embed repeats at runtime.
// Writes: stardust/prototypes/<slug>-proposed.html (or --out)
import { readFileSync, writeFileSync } from 'node:fs';
import * as cheerio from 'cheerio';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n'));
  process.exit(0);
}
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const SLUG = args.find((a, i) => !a.startsWith('--') && !['--out', '--css'].includes(args[i - 1])) || 'admission-academic-catalogs';
const CAP = 'stardust/current';
const OUT = 'stardust/prototypes';
const OUT_FILE = opt('--out') || `${OUT}/${SLUG}-proposed.html`;
const PAGE_CSS = opt('--css') || `${SLUG}.css`;
const record = JSON.parse(readFileSync(`${CAP}/pages/${SLUG}.json`, 'utf8'));
const PAGE_URL = record.finalUrl || record.url;
const $ = cheerio.load(readFileSync(`${CAP}/pages/${SLUG}.html`, 'utf8'));
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
const attr = (el, a) => { const v = $(el).attr(a); return v ? ` ${a}="${esc(v)}"` : ''; };
const unhandled = (what, el) => console.error(`unhandled ${what}:`, el.tagName, $(el).attr('class') || '', `"${T($(el).text()).slice(0, 60)}"`);

// rich text: the source's block and inline structure, attributes stripped (href/title kept), spans unwrapped
const INLINE = new Set(['strong', 'b', 'em', 'i', 'sup', 'sub', 'small', 'u', 'span']);
const BLOCK = new Set(['p', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'address', 'blockquote', 'hr']);
function rich(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  if (['script', 'style', 'svg', 'noscript'].includes(tag)) return '';
  if (['img', 'iframe', 'video', 'table'].includes(tag)) { unhandled('copy element', node); return ''; }
  const kids = () => (node.children || []).map(rich).join('');
  if (tag === 'br') return '<br>';
  if (tag === 'a') return `<a href="${esc($(node).attr('href') || '')}"${attr(node, 'title')}${attr(node, 'target')}>${kids()}</a>`;
  if (INLINE.has(tag)) {
    const inner = kids();
    if (!T($(node).text()) && !/<br>/.test(inner)) return /[ \t\n\r\f]/.test(inner) ? ' ' : '';
    return tag === 'span' ? inner : `<${tag}>${inner}</${tag}>`;
  }
  if (BLOCK.has(tag)) return `<${tag}>${kids()}</${tag}>`;
  return kids();
}
const blockHtml = (el) => rich($(el)[0]).replace(/>[ \t\n\r\f]+</g, '> <');
const copy = (el) => `<div class="copy copy--flush">\n${$(el).children().map((_, c) => blockHtml(c)).get().filter(Boolean).join('\n')}\n</div>`;

// the Kuali embed: stylesheet + mount + globals + runtime, read from the capture (never the hydrated DOM)
function kualiEmbed(el) {
  const $e = $(el);
  const sheet = $e.find('link[href*="kuali"]').first().attr('href');
  const runtime = $('script[src*="kuali"]').first().attr('src');
  const globals = $('script:not([src])').filter((_, s) => /window\.catalogId/.test($(s).html() || '')).first().html() || '';
  const sub = globals.match(/window\.subdomain\s*=\s*'([^']+)'/)?.[1];
  const id = globals.match(/window\.catalogId\s*=\s*'([^']+)'/)?.[1];
  if (!sheet || !runtime || !sub || !id) console.error('unhandled kuali embed: missing', { sheet, runtime, sub, id });
  return `<div class="catalog-embed">
<link rel="stylesheet" href="${esc(sheet)}">
<div id="kuali-catalog"></div>
<script>
window.subdomain = '${sub}';
window.catalogId = '${id}';
</script>
<script src="${esc(runtime)}"></script>
</div>`;
}

const out = [];
const w = (s) => out.push(s);
const title = $('meta[property="og:title"]').attr('content') || T($('title').first().text());
const desc = $('meta[name="description"]').attr('content') || '';
w(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="stylesheet" href="canon.css">
<link rel="stylesheet" href="classic.css">
<link rel="stylesheet" href="${PAGE_CSS}">
</head>
<body class="tpl-classic">`);
const home = readFileSync(`${OUT}/index-proposed.html`, 'utf8').split('\n');
const hs = home.findIndex((l) => l.startsWith('<header')); const he = home.findIndex((l) => l.startsWith('</header>'));
const fs0 = home.findIndex((l) => l.startsWith('<footer')); const fe = home.findIndex((l) => l.startsWith('</footer>'));
w(home.slice(hs, he + 1).join('\n'));

const col = $('main').first().find('.container > .row > .col-12').first();
if (!col.length) console.error('unhandled layout: no .container > .row > .col-12 content column');
const parts = [];
col.children().each((_, c) => {
  const $c = $(c);
  if (['script', 'style', 'link'].includes(c.tagName)) return;
  if (c.tagName === 'nav' && $c.find('.breadcrumb').length) {
    parts.push(`<nav class="breadcrumb" aria-label="${esc($c.attr('aria-label') || 'Breadcrumb')}"><ol>${$c.find('a').map((__, a) => `<li><a href="${esc($(a).attr('href'))}"${attr(a, 'aria-label')}>${txt(a)}</a></li>`).get().join('')}</ol></nav>`);
  } else if (c.tagName === 'h1') {
    parts.push(`<h1 class="catalog-page__title">${txt($c.find('.main').length ? $c.find('.main') : $c)}</h1>`);
  } else if ($c.hasClass('contentCopy')) {
    parts.push(copy(c));
  } else if ($c.find('#kuali-catalog').length) {
    parts.push(kualiEmbed(c));
  } else if (T($c.text()) || $c.find('img,iframe,video').length) {
    unhandled('block', c);
  }
});

w(`<main id="main-content" class="catalog-page" tabindex="-1">
<div class="container">
${parts.join('\n')}
</div>
</main>`);
w(home.slice(fs0, fe + 1).join('\n'));
w(`<script src="site.js" defer></script>
</body>
</html>`);
writeFileSync(OUT_FILE, out.join('\n'));
console.log(`wrote ${OUT_FILE} (${out.join('\n').length} chars) for ${PAGE_URL}`);
