#!/usr/bin/env node
// build-newsroom.mjs — unique render of about-us/newsroom (refused by the listing and static renders:
// cover-sm masthead with the title over it, an 8/4 content + sidebar row, then full-width rails).
// Clean re-authored markup from the capture, every string, href and alt verbatim (no rewording, no
// DOM copy); media from the harvest (stardust/current/assets/harvest/<slug>/manifest.json). Header
// and footer = the gated canon chrome from the home prototype. Written as the migrate ENCODER INPUT
// stardust/prototypes/<slug>-sibling.html (encoded by eds-unique.mjs), never a gated prototype.
// Modules (source → render):
//   .masthead-cover-sm + h1          → .masthead.masthead--cover.masthead--title.masthead--small
//   .col-lg-8 > .card (gray, media)  → .feature.feature--boxed.feature--gray
//   .col-lg-8 > .card-deck           → section.deck.deck--stories.deck--lead (first card full width)
//   .col-lg-4 card-group + address   → aside .contact; aside a.btn → p.cta
//   .card-group-gray (media cards)   → section.deck.deck--cards.deck--band
//   .explore-more-content-ferris-wheel → section.explore (categories, the first category's panel;
//                                       the other panels are filled client-side on the source)
//   .card > h2.card-header           → .feature.feature--boxed.feature--header
//   anything else → stderr "unhandled …", never dropped silently.
// usage: node stardust/scripts/local/build-newsroom.mjs [slug] [--out <file>]
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  const lines = readFileSync(new URL(import.meta.url), 'utf8').split('\n');
  console.log(lines.slice(1, lines.findIndex((l) => l.startsWith('import')))
    .map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const SLUG = args[0] && !args[0].startsWith('--') ? args[0] : 'about-us-newsroom';
const CAP = 'stardust/current';
const OUT = 'stardust/prototypes';
const OUTFILE = opt('--out') || `${OUT}/${SLUG}-sibling.html`;
const PAGE_URL = JSON.parse(readFileSync(`${CAP}/pages/${SLUG}.json`, 'utf8')).url;
const $ = cheerio.load(readFileSync(`${CAP}/pages/${SLUG}.html`, 'utf8'));
const HARVEST = `${CAP}/assets/harvest/${SLUG}`;
const manifest = JSON.parse(readFileSync(`${HARVEST}/manifest.json`, 'utf8'));
const byPath = {};
for (const [u, v] of Object.entries(manifest)) {
  try { const p = new URL(u); byPath[p.hostname + p.pathname] = v; } catch { /* skip */ }
}
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').trim();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
const unhandled = (what, el) => console.error(`unhandled ${what}:`, el.tagName,
  $(el).attr('class') || '', `"${T($(el).text()).slice(0, 60)}"`);

mkdirSync(`${OUT}/assets/media`, { recursive: true });
function media(src) {
  for (const base of ['https://www.snhu.edu/', PAGE_URL]) {
    let u;
    try { u = new URL(src, base); } catch { continue; }
    const file = byPath[u.hostname + u.pathname]?.file;
    if (!file) continue;
    const name = path.basename(file);
    const dst = `${OUT}/assets/media/${name}`;
    if (!existsSync(dst)) copyFileSync(`${HARVEST}/${file}`, dst);
    return `assets/media/${name}`;
  }
  console.error('no media for', src);
  return src;
}
const img = (el) => (el && $(el).length
  ? `<img src="${esc(media($(el).attr('src')))}" alt="${esc($(el).attr('alt') || '')}">` : '');
// inline rich text: a, strong/b, em/i, sup kept; spans unwrapped
function inline(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const kids = (node.children || []).map(inline).join('');
  const t = node.tagName;
  if (t === 'a') return `<a href="${esc($(node).attr('href') || '')}">${kids}</a>`;
  if (t === 'b' || t === 'strong') return `<strong>${kids}</strong>`;
  if (t === 'i' || t === 'em') return `<em>${kids}</em>`;
  if (t === 'sup' || t === 'sub') return `<${t}>${kids}</${t}>`;
  if (t === 'br') return '<br>';
  if (['script', 'style', 'svg', 'img', 'button'].includes(t)) return '';
  return kids;
}
const inl = (el) => ($(el).get(0)?.children || []).map(inline).join('').replace(/\s+/g, ' ').trim();
const btn = (a) => `<a class="btn ${/btn-cta/.test($(a).attr('class') || '') ? 'btn-cta' : 'btn-outline-primary'}" `
  + `href="${esc($(a).attr('href') || '')}">${txt(a)}</a>`;

// a news card: media, linked title, byline lines (author, date, category), the text
function story(card, cls = 'story') {
  const $k = $(card);
  const h = $k.find('.card-content h2, .card-content h3').first();
  const tag = h.get(0)?.tagName || 'h3';
  const by = $k.find('.byline').first();
  const lines = by.children().map((_, b) => {
    const k = $(b);
    if (k.hasClass('byline-category')) return `<p class="byline__category">${inl(b)}</p>`;
    return `<p class="byline__${k.is('time') ? 'date' : 'author'}">${inl(b)}</p>`;
  }).get();
  const text = $k.find('.card-text').first().children().not('.byline').map((_, p) => {
    if (p.tagName === 'p') return `<p>${inl(p)}</p>`;
    const ps = $(p).find('p');
    return ps.length ? ps.map((__, q) => `<p>${inl(q)}</p>`).get().join('') : `<p>${inl(p)}</p>`;
  }).get();
  return `<article class="${cls}"><div class="${cls}__media">${img($k.find('.card-media img').first())}</div>`
    + `<div class="${cls}__body"><${tag}>${inl(h)}</${tag}>`
    + `${lines.length ? `<div class="byline">${lines.join('')}</div>` : ''}${text.join('')}</div></article>`;
}

const main = $('main').first();
const parts = [];
// masthead
const mh = main.children('.masthead').first();
if (mh.length) {
  parts.push(`<div class="masthead masthead--cover masthead--title masthead--small">${img(mh.find('img').first())}`
    + `<h1>${txt(mh.find('h1 .main').length ? mh.find('h1 .main') : mh.find('h1'))}</h1></div>`);
}
const containers = main.children('.container');
const row = containers.eq(0).children('.row').first();
const content = [];
row.children('.col-lg-8').children().each((_, c) => {
  const $c = $(c);
  if ($c.hasClass('card') && $c.find('.card-media img').length) {
    const h = $c.find('.card-content h2, .card-content h3').first();
    const tag = h.get(0)?.tagName || 'h2';
    content.push(`<div class="feature feature--boxed feature--gray"><div class="feature__media">`
      + `${img($c.find('.card-media img').first())}</div><div class="feature__body"><${tag}>${inl(h)}</${tag}>`
      + `${$c.find('.card-text p').map((__, p) => `<p>${inl(p)}</p>`).get().join('')}</div></div>`);
  } else if ($c.hasClass('card-deck')) {
    const h = $c.find('.card-deck-header h2').first();
    content.push(`<section class="deck deck--stories deck--lead"><h2>${inl(h)}</h2>`
      + `${$c.find('.card-deck-body .card').map((__, k) => story(k)).get().join('\n')}</section>`);
  } else if (T($c.text())) unhandled('content block', c);
});
const aside = [];
row.children('.col-lg-4').children().each((_, c) => {
  const $c = $(c);
  if ($c.find('address').length) {
    const lines = $c.find('address').children('div').map((__, d) => (
      $(d).hasClass('font-weight-bold') ? `<p><strong>${inl(d)}</strong></p>` : `<p>${inl(d)}</p>`)).get();
    aside.push(`<section class="contact"><h2>${txt($c.find('.card-group-header h2'))}</h2>`
      + `<address>${lines.join('')}</address></section>`);
  } else if ($c.find('a.btn').length && $c.children().length === $c.children('a.btn').length) {
    aside.push(`<p class="cta">${$c.find('a.btn').map((__, a) => btn(a)).get().join(' ')}</p>`);
  } else if (T($c.text())) unhandled('aside block', c);
});
const rails = [];
containers.slice(1).find('.row > .col-12').first().children().each((_, c) => {
  const $c = $(c);
  if (['script', 'style'].includes(c.tagName)) return; // the explore feed's client init
  if ($c.hasClass('card-group-gray')) {
    rails.push(`<section class="deck deck--cards deck--band"><h2>${inl($c.find('.card-group-header h2'))}</h2>`
      + `${$c.find('.card-group-body .card').map((__, k) => story(k, 'card-item')).get().join('\n')}</section>`);
  } else if ($c.find('.explore-more-content-ferris-wheel').length) {
    const ex = $c.find('.explore-more-content-ferris-wheel').first();
    const cats = ex.find('.emf-category button').map((i, b) => (
      `<li${$(b).hasClass('active') ? ' class="is-active"' : ''}>${txt(b)}</li>`)).get();
    const panel = ex.find('.tab-panel').filter((__, p) => T($(p).text())).first();
    const empty = ex.find('.tab-panel').length - (panel.length ? 1 : 0);
    if (empty) console.error(`note: explore — ${empty} empty category panel(s) (filled client-side on the source)`);
    const first = panel.find('.emf-first .card').map((__, k) => story(k)).get();
    const rest = panel.find('.emf-rest .card').not('.category-link-content').map((__, k) => story(k)).get();
    const more = panel.find('.category-link-content a.btn').map((__, a) => btn(a)).get();
    rails.push(`<section class="explore"><h2>${inl(ex.find('.card-group-header h2'))}</h2>`
      + `<ul class="explore__categories">${cats.join('')}</ul><div class="explore__first">${first.join('')}</div>`
      + `<div class="explore__rest">${rest.join('')}${more.length ? `<p class="cta">${more.join('')}</p>` : ''}`
      + '</div></section>');
  } else if ($c.hasClass('card') && $c.find('h2.card-header').length) {
    rails.push(`<div class="feature feature--boxed feature--header"><h2>${inl($c.find('h2.card-header'))}</h2>`
      + `<div class="feature__media">${img($c.find('.card-media img').first())}</div><div class="feature__body">`
      + `${$c.find('.card-text p').map((__, p) => `<p>${inl(p)}</p>`).get().join('')}</div></div>`);
  } else if (T($c.text())) unhandled('rail block', c);
});
main.children().each((_, c) => {
  if (!$(c).is('.masthead, .container, script, style')) unhandled('main child', c);
});

const home = readFileSync(`${OUT}/index-proposed.html`, 'utf8').split('\n');
const hs = home.findIndex((l) => l.startsWith('<header'));
const he = home.findIndex((l) => l.startsWith('</header>'));
const fs0 = home.findIndex((l) => l.startsWith('<footer'));
const fe = home.findIndex((l) => l.startsWith('</footer>'));
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(T($('title').first().text()))}</title>
<meta name="description" content="${esc($('meta[name="description"]').attr('content') || '')}">
<link rel="stylesheet" href="canon.css">
<link rel="stylesheet" href="classic.css">
</head>
<body class="tpl-classic">
${home.slice(hs, he + 1).join('\n')}
<main id="main-content" class="newsroom" tabindex="-1">
${parts.join('\n')}
<div class="container"><div class="newsroom__row">
<div class="newsroom__content">
${content.join('\n')}
</div>
<aside class="newsroom__aside">
${aside.join('\n')}
</aside>
</div>
<div class="newsroom__rails">
${rails.join('\n')}
</div></div>
</main>
${home.slice(fs0, fe + 1).join('\n')}
<script src="site.js" defer></script>
</body>
</html>
`;
writeFileSync(OUTFILE, html);
console.log(`wrote ${OUTFILE} (${html.length} chars)`);
