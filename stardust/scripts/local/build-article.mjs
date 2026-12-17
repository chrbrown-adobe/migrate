// Builds stardust/prototypes/<slug>-proposed.html for the `article` archetype (document page without masthead:
// breadcrumb + h1 + long-form copy, related-links sidebar) from the captured page: clean re-authored markup, every
// string, href and alt taken verbatim from the capture (no rewording, no DOM copy). The header and footer are the
// gated canon chrome, taken from the home prototype unchanged; the classic SNHU template (OpenSans/Oswald) is themed
// by body.tpl-classic in the shared classic.css layer. Written for the archetype and its sibling article pages:
// blocks it does not model yet are reported on stderr ("unhandled block"), never silently dropped.
// usage: node stardust/scripts/local/build-article.mjs [slug] [--out <file>]
//   slug defaults to consumer-information-withdrawal-policy; the page URL comes from the capture's JSON (url).
// Siblings (any slug but the archetype): the same structural clone, written as the migrate ENCODER INPUT
//   stardust/prototypes/<slug>-sibling.html (never a gated prototype), styled by the archetype's css plus the
//   listing siblings' shared modules (listing-siblings.css) and article-siblings.css / article-siblings.js:
//   accordions (.faq), card decks (.deck--cards), standalone cards (.feature), tables in copy, the video
//   carousel, the aside contact card and aside CTA button. The archetype's output is unchanged by the sibling code.
//   Media (if the page has any) resolve through stardust/current/assets/harvest/<slug>/manifest.json
//   (stardust/scripts/local/harvest.mjs); without a manifest they keep their live URL and are reported.
// Writes: stardust/prototypes/<slug>-proposed.html (or --out), copies harvested media to stardust/prototypes/assets/media/
import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n'));
  process.exit(0);
}
const oi = args.indexOf('--out');
const ARCH = 'consumer-information-withdrawal-policy';
const SLUG = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out') || ARCH;
const SIBLING = SLUG !== ARCH;
const CAP = 'stardust/current';
const HARVEST = `${CAP}/assets/harvest/${SLUG}`;
const OUT = 'stardust/prototypes';
const OUT_FILE = oi >= 0 ? args[oi + 1] : `${OUT}/${SLUG}${SIBLING ? '-sibling' : '-proposed'}.html`;
const record = JSON.parse(readFileSync(`${CAP}/pages/${SLUG}.json`, 'utf8'));
const PAGE_URL = record.finalUrl || record.url;
const $ = cheerio.load(readFileSync(`${CAP}/pages/${SLUG}.html`, 'utf8'));
const manifest = existsSync(`${HARVEST}/manifest.json`) ? JSON.parse(readFileSync(`${HARVEST}/manifest.json`, 'utf8')) : {};
const byPath = {};
for (const [u, v] of Object.entries(manifest)) {
  try { const p = new URL(u); byPath[p.hostname + p.pathname] = v; } catch { /* skip */ }
}
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
const attr = (el, a) => { const v = $(el).attr(a); return v ? ` ${a}="${esc(v)}"` : ''; };

function media(src) {
  if (!src) return '';
  const cands = [];
  try { cands.push(new URL(src, PAGE_URL)); } catch { /* skip */ }
  for (const u of cands) {
    const file = byPath[u.hostname + u.pathname]?.file;
    if (!file) continue;
    const name = path.basename(file);
    mkdirSync(`${OUT}/assets/media`, { recursive: true });
    const dst = `${OUT}/assets/media/${name}`;
    if (!existsSync(dst)) copyFileSync(`${HARVEST}/${file}`, dst);
    return `assets/media/${name}`;
  }
  console.error('no harvested media for', src, '(run stardust/scripts/local/harvest.mjs)');
  return cands[0]?.href || src;
}
function imgTag(node) {
  const own = ($(node).attr('class') || '').split(/\s+/).filter((c) => /^align-(left|right)$/.test(c));
  const w = $(node).attr('width'); const h = $(node).attr('height');
  return `<img${own.length ? ` class="${own.join(' ')}"` : ''} src="${media($(node).attr('src'))}" alt="${esc($(node).attr('alt') || '')}"${w ? ` width="${w}"` : ''}${h ? ` height="${h}"` : ''} loading="lazy">`;
}

// rich text: the source's block and inline structure, attributes stripped (href/title kept), spans unwrapped,
// empty decoration dropped
const INLINE = new Set(['strong', 'b', 'em', 'i', 'sup', 'sub', 'small', 'u', 'span']);
const BLOCK = new Set(['p', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'address', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption', 'dl', 'dt', 'dd', 'hr']);
function rich(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  if (SIBLING) { const r = sibRich(node, tag); if (r !== null) return r; }
  if (['script', 'style', 'svg', 'noscript', 'iframe'].includes(tag)) return '';
  const kids = () => (node.children || []).map(rich).join('');
  if (tag === 'br') return '<br>';
  if (tag === 'hr') return '<hr>';
  if (tag === 'img') return imgTag(node);
  if (tag === 'a') return `<a href="${esc($(node).attr('href') || '')}"${attr(node, 'title')}${attr(node, 'target')}>${kids()}</a>`;
  if (INLINE.has(tag)) {
    const inner = kids();
    if (!T($(node).text()) && !/<br>|<img/.test(inner)) return /[ \t\n\r\f]/.test(inner) ? ' ' : '';
    return tag === 'span' ? inner : `<${tag}>${inner}</${tag}>`;
  }
  if (BLOCK.has(tag)) {
    const span = ['th', 'td'].includes(tag) ? `${attr(node, 'colspan')}${attr(node, 'rowspan')}${attr(node, 'scope')}` : '';
    return `<${tag}${span}>${kids()}</${tag}>`;
  }
  return kids();
}
const blockHtml = (el) => rich($(el)[0]).replace(/>[ \t\n\r\f]+</g, '> <');
const copy = (el) => `<div class="copy">\n${$(el).children().map((_, c) => blockHtml(c)).get().filter(Boolean).join('\n')}\n</div>`;

// related-links sidebar card (card--color-block gray): header + link list
function related(card) {
  const $c = $(card);
  const links = $c.find('ul.link-list > li > a, ul.list-unstyled > li > a');
  return `<section class="related">
<h2 class="related__title">${txt($c.find('.card-header').first())}</h2>
<nav class="related__body"><ul class="related__list">
${links.map((_, a) => `<li><a href="${esc($(a).attr('href') || '')}">${txt(a)}</a></li>`).get().join('\n')}
</ul></nav>
</section>`;
}

// ---------- sibling mode: modules the archetype does not carry (encoder input of the article siblings).
// Module markup is the listing siblings' (build-listing.mjs sibling mode: .faq, .deck--cards, .feature,
// .contact), so the shared blocks and their variants carry over; the article layout is the archetype's.
function btn(a, extraCls = '') {
  const c = $(a).attr('class') || '';
  const kind = /btn-cta/.test(c) ? 'btn-cta' : /btn-outline/.test(c) ? 'btn-outline' : 'btn-primary';
  return `<a class="btn ${kind}${extraCls}" href="${esc($(a).attr('href') || '')}"${attr(a, 'title')}${attr(a, 'aria-label')}>${txt(a)}</a>`;
}
// rich-text hook: CTA links keep their kind, links keep aria-label, sr-only text kept, empty tables dropped
function sibRich(node, tag) {
  const $n = $(node);
  if (tag === 'a') {
    if (/\bbtn\b/.test($n.attr('class') || '')) return btn(node);
    return `<a href="${esc($n.attr('href') || '')}"${attr(node, 'title')}${attr(node, 'target')}${attr(node, 'aria-label')}>${(node.children || []).map(rich).join('')}</a>`;
  }
  if (tag === 'span' && /text-decoration:\s*underline/.test($n.attr('style') || '') && T($n.text())) return `<u>${(node.children || []).map(rich).join('')}</u>`;
  if (tag === 'span' && $n.hasClass('sr-only')) return `<span class="sr-only">${(node.children || []).map(rich).join('')}</span>`;
  if (tag === 'table' && !T($n.text())) return '';
  return null;
}
const lgSpan = (c) => +((($(c).attr('class') || '').match(/col-lg-(\d+)/) || [])[1] || 12);
// a block's children in order; bare text runs between blocks (the source has some) become paragraphs
function kidsHtml(el) {
  const out2 = [];
  let run = [];
  const flush = () => {
    const h = run.map(rich).join('').replace(/^(\s|<br>)+|(\s|<br>)+$/g, '');
    if (T(h.replace(/<[^>]+>/g, ''))) out2.push(`<p>${h}</p>`);
    run = [];
  };
  ($(el)[0]?.children || []).forEach((n) => {
    if (n.type === 'text' || (n.type === 'tag' && (INLINE.has(n.tagName) || ['a', 'br'].includes(n.tagName)))) { run.push(n); return; }
    if (n.type !== 'tag') return;
    flush();
    const h = blockHtml(n);
    if (h) out2.push(h);
  });
  flush();
  return out2.join('\n');
}
const sibCopy = (el) => `<div class="copy${$(el).hasClass('contentCopyGray') ? ' copy--gray' : ''}">\n${kidsHtml(el)}\n</div>`;
// a card's body: the content column's blocks in order (heading at its source level, copy, CTAs)
function cardBody($k) {
  const content = $k.find('.card-content').first();
  const body = kidsHtml(content);
  const foot = $k.find('.card-footer').filter((_, f) => !$(f).closest('.card-content').length)
    .find('a.btn').map((_, a) => btn(a)).get().join(' ');
  return { body, foot };
}
// FAQ / accordion: the question keeps the source's heading level; a list without a title has none
let faqN = 0;
function sibFaq(el) {
  const $f = $(el);
  const items = $f.find('.accordion-item').map((_, it) => {
    const id = `faq-${faqN++}`;
    const h = $(it).find('.accordion-heading').first();
    const tag = /^h[1-6]$/.test(h[0]?.tagName || '') ? h[0].tagName : 'h3';
    const panelEl = $(it).find('.accordion-panel').first();
    // every block of the panel in order (several copy runs, a CTA row), the copy wrappers unwrapped
    const panel = `<div class="copy">\n${panelEl.children().map((__, k) => ($(k).hasClass('contentCopy') ? kidsHtml(k) : blockHtml(k))).get().filter(Boolean).join('\n')}\n</div>`;
    return `<div class="faq__item"><${tag} class="faq__heading"${attr(h, 'aria-label')}><button class="faq__trigger" type="button" id="${id}-t" aria-expanded="false" aria-controls="${id}"><span class="faq__title">${txt($(it).find('.accordion-title'))}<span class="faq__icon" aria-hidden="true"></span></span></button></${tag}><div class="faq__panel" id="${id}" role="region" aria-labelledby="${id}-t" hidden>${panel}</div></div>`;
  }).get();
  const h2 = $f.children('h2, h3').first();
  return `<section class="faq">${h2.length && T(h2.text()) ? `<${h2[0].tagName}>${txt(h2)}</${h2[0].tagName}>` : ''}<div class="faq__list">\n${items.join('\n')}\n</div></section>`;
}
// card deck: the listing siblings' generic card deck (cols-N, gray, minimal; center when the copy is centred)
function sibDeck(el) {
  const $d = $(el);
  const cols = $d.find('.card-deck-body').first().children('[class*=col-]')
    .filter((_, c) => $(c).children('.card').length > 0);
  if (!cols.length) { if (T($d.text())) console.error('unhandled deck without cards'); return ''; }
  const first = $(cols[0]).children('.card').first();
  const mods = [`cols-${Math.round(12 / lgSpan(cols[0]))}`];
  if (first.hasClass('card--color-block')) mods.push('gray');
  if (first.hasClass('card-minimal')) mods.push('minimal');
  if (first.find('.card-content .text-center, .card-content.text-center').length) mods.push('center');
  const cells = cols.map((_, c) => {
    const $k = $(c).children('.card').first();
    const img = $k.find('.card-media img').first();
    const { body, foot } = cardBody($k);
    return `<div class="deck__cell"><article class="card-item">${img.length ? `<div class="card-item__media">${imgTag(img[0])}</div>` : ''}`
      + `<div class="card-item__body">${body}${foot ? `<div class="card-item__footer">${foot}</div>` : ''}</div></article></div>`;
  }).get();
  const h = $d.find('.card-deck-header').find('h2, h3').first();
  const head = h.length && T(h.text()) ? `<div class="deck__head"><${h[0].tagName}>${txt(h)}</${h[0].tagName}></div>\n` : '';
  const foot = $d.find('.card-deck-footer a.btn');
  return `<section class="deck deck--cards ${mods.map((m) => `deck--${m}`).join(' ')}">\n${head}<div class="deck__grid">\n${cells.join('\n')}\n</div>`
    + `${foot.length ? `\n<div class="deck__foot">${btn(foot[0])}</div>` : ''}\n</section>`;
}
// a standalone card: boxed (bordered / gray) unless card-minimal; media column when it has one
function sibFeature(el) {
  const $k = $(el);
  const img = $k.find('.card-media img').first();
  const { body, foot } = cardBody($k);
  const cls = ['feature'];
  if (!img.length) cls.push('feature--text');
  if (!$k.hasClass('card-minimal')) cls.push('feature--card');
  if ($k.hasClass('card--color-block')) cls.push('feature--gray');
  return `<div class="${cls.join(' ')}">${img.length ? `<div class="feature__media">${imgTag(img[0])}</div>` : ''}<div class="feature__body">${body}${foot ? `\n${foot}` : ''}</div></div>`;
}
// video carousel (YouTube slides, one shown at a time, prev/next arrows as on the source)
function video(ph) {
  const img = $(ph).find('img.ytcover').first();
  const fr = $(ph).find('iframe').first();
  const embed = (fr.attr('data-src') || fr.attr('src') || '').split('?')[0] + '?rel=0';
  return `<div class="video" data-embed="${esc(embed)}"><img class="video__cover" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" loading="lazy"><iframe src="${esc(embed)}" title="${esc(fr.attr('title') || img.attr('alt') || '')}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
}
function videoCarousel(el) {
  const $s = $(el);
  const slides = $s.find('.carousel-slide').map((i, sl) => {
    const $sl = $(sl);
    return `<div class="video-carousel__slide" role="group" aria-roledescription="slide"${attr(sl, 'aria-label')}${i ? ' hidden' : ''}>`
      + `${video($sl.find('.ytplaceholder').first())}<div class="video-carousel__body">${kidsHtml($sl.find('.card-text').first())}</div></div>`;
  }).get();
  const arrows = $s.find('.carousel-arrows button').map((i, b) => `<button class="video-carousel__${i ? 'next' : 'prev'}" type="button"${attr(b, 'aria-label')}${i ? '' : ' disabled'}></button>`).get().join('');
  return `<section class="video-carousel" aria-roledescription="carousel"${attr(el, 'aria-label')}><h2>${txt($s.children('h2').first())}</h2>`
    + `<div class="video-carousel__track">\n${slides.join('\n')}\n</div><div class="video-carousel__arrows">${arrows}</div></section>`;
}
// content column dispatch (recurses through bare wrapper divs)
function sibModule(c) {
  const $c = $(c);
  if (c.type !== 'tag' || ['script', 'style', 'noscript'].includes(c.tagName)) return [];
  if (c.tagName === 'nav' && $c.find('.breadcrumb').length) {
    return [`<nav class="breadcrumb" aria-label="${esc($c.attr('aria-label') || 'Breadcrumb')}"><ol>${$c.find('a').map((__, a) => `<li><a href="${esc($(a).attr('href'))}"${attr(a, 'aria-label')}>${txt(a)}</a></li>`).get().join('')}</ol></nav>`];
  }
  // the title line keeps the source's span (the h1's text sits in span.main on the source)
  if (c.tagName === 'h1') return [`<h1 class="article__title">${$c.find('.main').length ? `<span>${txt($c.find('.main'))}</span>` : txt($c)}</h1>`];
  if ($c.hasClass('contentCopy')) return [sibCopy(c)];
  if ($c.find('.accordion').length && $c.hasClass('pb-spacing-2')) return [sibFaq(c)];
  if ($c.hasClass('card-deck')) { const d = sibDeck(c); return d ? [d] : []; }
  if ($c.hasClass('carousel-container') && $c.find('.ytplaceholder').length) return [videoCarousel(c)];
  if ($c.hasClass('card')) return [sibFeature(c)];
  if ($c.children().not('script, style').length) return $c.children().map((_, k) => sibModule(k)).get();
  if (T($c.clone().find('script, style').remove().end().text())) console.error('unhandled block', c.tagName, $c.attr('class'));
  return [];
}
function sibContact($c) {
  const h = $c.find('.card-group-header').find('h2, h3').first();
  const ht = h[0]?.tagName || 'h2';
  const lines = $c.find('address').children('div').map((__, d) => `<div${$(d).hasClass('font-weight-bold') ? ' class="contact__label"' : ''}>${(d.children || []).map(rich).join('').replace(/^\s+|\s+$/g, '')}</div>`).get().join('');
  return `<section class="contact"><div class="contact__head"><${ht}>${txt(h)}</${ht}></div><div class="contact__body"><address>${lines}</address></div></section>`;
}
function sibAside(aside) {
  const parts2 = [];
  aside.children().each((_, c) => {
    const $c = $(c);
    if (c.type !== 'tag' || c.tagName === 'script') return;
    if ($c.hasClass('related-links')) parts2.push(related(c));
    else if ($c.find('address').length) parts2.push(sibContact($c));
    else if ($c.children('a.btn').length && $c.children().length === $c.children('a.btn').length) {
      parts2.push(`<div class="aside-cta">${$c.children('a.btn').map((__, a) => btn(a, /btn-block/.test($(a).attr('class') || '') ? ' btn-block' : '')).get().join(' ')}</div>`);
    } else if (T($c.text())) console.error('unhandled aside block', c.tagName, $c.attr('class'));
  });
  return parts2;
}
function sibMain() {
  const main = $('main').first();
  const col = main.find('.col-lg-9 > .row > .col-12').first();
  if (!col.length) console.error('unhandled layout: no .col-lg-9 > .row > .col-12 content column (not the article composition)');
  const parts2 = col.children().map((_, c) => sibModule(c)).get();
  const aside = main.find('aside').first();
  return `<main id="main-content" class="article" tabindex="-1">
<div class="container"><div class="article__layout">
<div class="article__content">
${parts2.join('\n')}
</div>
<aside class="article__aside">
${(aside.length ? sibAside(aside) : []).join('\n')}
</aside>
</div></div>
</main>`;
}


const out = [];
const w = (s) => out.push(s);
const title = T($('title').first().text());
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
<link rel="stylesheet" href="consumer-information-withdrawal-policy.css">${SIBLING ? `
<link rel="stylesheet" href="listing-siblings.css">
<link rel="stylesheet" href="article-siblings.css">` : ''}
</head>
<body class="tpl-classic">`);
const home = readFileSync(`${OUT}/index-proposed.html`, 'utf8').split('\n');
const hs = home.findIndex((l) => l.startsWith('<header')); const he = home.findIndex((l) => l.startsWith('</header>'));
const fs0 = home.findIndex((l) => l.startsWith('<footer')); const fe = home.findIndex((l) => l.startsWith('</footer>'));
w(home.slice(hs, he + 1).join('\n'));

if (SIBLING) w(sibMain());
else {
const main = $('main').first();
const col = main.find('.col-lg-9 > .row > .col-12').first();
if (!col.length) console.error('unhandled layout: no .col-lg-9 > .row > .col-12 content column');
const parts = [];
col.children().each((_, c) => {
  const $c = $(c);
  if (c.tagName === 'script') return;
  if (c.tagName === 'nav' && $c.find('.breadcrumb').length) {
    parts.push(`<nav class="breadcrumb" aria-label="${esc($c.attr('aria-label') || 'Breadcrumb')}"><ol>${$c.find('a').map((__, a) => `<li><a href="${esc($(a).attr('href'))}"${attr(a, 'aria-label')}>${txt(a)}</a></li>`).get().join('')}</ol></nav>`);
  } else if (c.tagName === 'h1') {
    parts.push(`<h1 class="article__title">${txt($c.find('.main').length ? $c.find('.main') : $c)}</h1>`);
  } else if ($c.hasClass('contentCopy')) {
    parts.push(copy(c));
  } else if (T($c.text()) || $c.find('img,iframe,video').length) {
    console.error('unhandled block', c.tagName, $c.attr('class'));
  }
});

const asideParts = [];
main.find('aside').first().children().each((_, c) => {
  const $c = $(c);
  if ($c.hasClass('related-links')) asideParts.push(related(c));
  else if (T($c.text())) console.error('unhandled aside block', c.tagName, $c.attr('class'));
});

w(`<main id="main-content" class="article" tabindex="-1">
<div class="container"><div class="article__layout">
<div class="article__content">
${parts.join('\n')}
</div>
<aside class="article__aside">
${asideParts.join('\n')}
</aside>
</div></div>
</main>`);
}
w(home.slice(fs0, fe + 1).join('\n'));
w(`<script src="site.js" defer></script>${SIBLING ? `
<script src="listing.js" defer></script>
<script src="article-siblings.js" defer></script>` : ''}
</body>
</html>`);
writeFileSync(OUT_FILE, out.join('\n'));
console.log(`wrote ${OUT_FILE} (${out.join('\n').length} chars)`);
