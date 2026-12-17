// Builds stardust/prototypes/<slug>-proposed.html for the `static` archetype (about / admission / student-experience
// content page on the classic SNHU template: optional full-width masthead, breadcrumb, content bands in a 9/12 column,
// contact + program-finder sidebar) from the captured page: clean re-authored markup, every string, href and alt taken
// verbatim from the capture (no rewording, no DOM copy). The header and footer are the gated canon chrome, taken from
// the home prototype unchanged; the classic template (OpenSans/Oswald) and its shared modules (breadcrumb, copy,
// feature, deck, faq, finder, contact) live in classic.css; the static archetype's own modules in admission-online.css.
// Written for the archetype and its sibling static pages: blocks it does not model are reported on stderr
// ("unhandled block …") and never silently dropped.
// usage: node stardust/scripts/local/build-static.mjs [slug] [--out <file>] [--css <page css>]
//   slug defaults to admission-online; the page URL comes from the capture's JSON (finalUrl / url).
//   --css   the archetype stylesheet linked after canon.css + classic.css (default admission-online.css)
//   Media resolve through stardust/current/assets/harvest/<slug>/manifest.json (stardust/scripts/local/harvest.mjs);
//   without a manifest entry they keep their live URL and are reported.
// Siblings (any slug but the archetype): the same structural clone, written as the migrate ENCODER INPUT
//   stardust/prototypes/<slug>-sibling.html (never a gated prototype), styled by the archetype's css plus the
//   listing / article siblings' shared module css and static-siblings.css. Sibling modules reuse the listing and
//   article siblings' markup so the encoder emits the same blocks and variants: masthead box (.hero-box), cover
//   masthead with its overlay title (.masthead--title), card decks (.deck--cards, listing kinds stories/tiles),
//   quote groups (.quotes), standalone cards (.feature--card / .text-card), video card (.media-card), video
//   carousel (.video-carousel), aside related links (.related), aside cards and CTAs, sidebar inquiry form
//   (.inquiry, f-request-info: UI only). The archetype's output is unchanged by the sibling code.
// Writes: stardust/prototypes/<slug>-proposed.html (or --out), copies harvested media to stardust/prototypes/assets/media/
import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n'));
  process.exit(0);
}
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const ARCH = 'admission-online';
const SLUG = args.find((a, i) => !a.startsWith('--') && !['--out', '--css'].includes(args[i - 1])) || ARCH;
const SIBLING = SLUG !== ARCH;
const CAP = 'stardust/current';
const HARVEST = `${CAP}/assets/harvest/${SLUG}`;
const OUT = 'stardust/prototypes';
const OUT_FILE = opt('--out') || `${OUT}/${SLUG}${SIBLING ? '-sibling' : '-proposed'}.html`;
const PAGE_CSS = opt('--css') || 'admission-online.css';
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
const unhandled = (what, el) => console.error(`unhandled ${what}:`, el.tagName, $(el).attr('class') || '', `"${T($(el).text()).slice(0, 60)}"`);

function media(src) {
  if (!src) return '';
  let u;
  try { u = new URL(src, PAGE_URL); } catch { return src; }
  const file = byPath[u.hostname + u.pathname]?.file;
  if (!file) { console.error('no harvested media for', src, '(run stardust/scripts/local/harvest.mjs)'); return u.href; }
  const name = path.basename(file);
  mkdirSync(`${OUT}/assets/media`, { recursive: true });
  const dst = `${OUT}/assets/media/${name}`;
  if (!existsSync(dst)) copyFileSync(`${HARVEST}/${file}`, dst);
  return `assets/media/${name}`;
}
// <img>: the source's align-left/right classes kept (copy floats), the legacy align attribute as float-<side>
function imgTag(node, cls = '') {
  const own = ($(node).attr('class') || '').split(/\s+/).filter((c) => /^align-(left|right)$/.test(c));
  const al = $(node).attr('align');
  if (al) own.push(`float-${al.toLowerCase()}`);
  if (cls) own.unshift(cls);
  const w = $(node).attr('width'); const h = $(node).attr('height');
  return `<img${own.length ? ` class="${own.join(' ')}"` : ''} src="${media($(node).attr('src'))}" alt="${esc($(node).attr('alt') || '')}"${w ? ` width="${w}"` : ''}${h ? ` height="${h}"` : ''} loading="lazy">`;
}
function btn(a, extraCls = '') {
  const kind = /btn-cta/.test($(a).attr('class') || '') ? 'btn-cta' : 'btn-primary';
  return `<a class="btn ${kind}${extraCls}" href="${esc($(a).attr('href') || '')}"${attr(a, 'title')}>${txt(a)}</a>`;
}
// YouTube placeholder: the captured cover + the player the source mounts over it (canon .video)
function video(el) {
  const img = $(el).find('img').first();
  const fr = $(el).find('iframe').first();
  const embed = (fr.attr('data-src') || fr.attr('src') || '').split('?')[0] + '?rel=0';
  return `<div class="video" data-embed="${esc(embed)}"><img class="video__cover" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" loading="lazy"><iframe src="${esc(embed)}" title="${esc(fr.attr('title') || img.attr('alt') || '')}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
}

// inline SVG icons: the source's <style> class rules are document-global (a later icon's .st0 repaints an earlier
// one's), so resolve them in document order once and write the winning values as presentation attributes
const svgRules = {};
$('svg style').each((_, s) => {
  for (const m of $(s).text().matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)) {
    svgRules[m[1]] = { ...(svgRules[m[1]] || {}), ...Object.fromEntries(m[2].split(';').map((d) => d.split(':').map((x) => x.trim())).filter((d) => d[0] && d[1])) };
  }
});
function svg(el) {
  const $s = cheerio.load($.html(el), { xml: true });
  $s('style, title, metadata').remove();
  $s('[class]').each((_, n) => {
    const decl = Object.assign({}, ...String($s(n).attr('class')).split(/\s+/).map((c) => svgRules[c] || {}));
    for (const [k, v] of Object.entries(decl)) if (!$s(n).attr(k)) $s(n).attr(k, v);
    $s(n).removeAttr('class');
  });
  const root = $s('svg').first();
  ['id', 'style', 'x', 'y', 'xml:space', 'xmlns:xlink', 'version', 'enable-background'].forEach((a) => root.removeAttr(a));
  root.attr('aria-hidden', 'true').attr('focusable', 'false');
  return $s.xml(root).replace(/>\s+</g, '><');
}

// rich text: the source's block and inline structure, attributes stripped (href/title kept), spans unwrapped,
// empty decoration dropped; the two structured blocks copy carries (video placeholder, stacked lists) re-authored
const INLINE = new Set(['strong', 'b', 'em', 'i', 'sup', 'sub', 'small', 'u', 'span']);
const BLOCK = new Set(['p', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'div', 'address', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption', 'dl', 'dt', 'dd', 'hr']);
function rich(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  const cls = $(node).attr('class') || '';
  if (SIBLING) { const r = sibRich(node, tag); if (r !== null) return r; }
  if (['script', 'style', 'noscript'].includes(tag)) return '';
  if (tag === 'svg') return svg(node);
  const kids = () => (node.children || []).map(rich).join('');
  if (tag === 'div' && /\bytplaceholder\b/.test(cls)) return video(node);
  if (tag === 'iframe') { unhandled('embed', node); return ''; }
  if (tag === 'br') return '<br>';
  if (tag === 'hr') return '<hr>';
  if (tag === 'img') return imgTag(node);
  if (tag === 'a') return `<a href="${esc($(node).attr('href') || '')}"${attr(node, 'title')}${attr(node, 'target')}>${kids()}</a>`;
  if (INLINE.has(tag)) {
    const inner = kids();
    if (!T($(node).text()) && !/<br>|<img|<svg/.test(inner)) return /[ \t\n\r\f]/.test(inner) ? ' ' : '';
    if (tag === 'span' && /\bh[1-6]\b/.test(cls)) return `<span class="${cls.match(/\bh[1-6]\b/)[0]}">${inner}</span>`;
    return tag === 'span' ? inner : `<${tag}>${inner}</${tag}>`;
  }
  if (BLOCK.has(tag)) {
    const span = ['th', 'td'].includes(tag) ? `${attr(node, 'colspan')}${attr(node, 'rowspan')}${attr(node, 'scope')}` : '';
    const keep = tag === 'div' && /\bstacked-uls\b/.test(cls) ? ' class="stacked"' : '';
    return `<${tag}${keep}${span}>${kids()}</${tag}>`;
  }
  return kids();
}
const blockHtml = (el) => rich($(el)[0]).replace(/>[ \t\n\r\f]+</g, '> <');
const kidsHtml = (el) => $(el).children().map((_, c) => blockHtml(c)).get().filter(Boolean).join('\n');
const copy = (el) => `<div class="copy${$(el).hasClass('contentCopyGray') ? ' copy--gray' : ''}">\n${kidsHtml(el)}\n</div>`;

// masthead (masthead-c cover image; an overlay with content is not modelled yet)
function masthead(el) {
  const img = $(el).find('img').first();
  if (T($(el).find('.overlay').text())) unhandled('masthead overlay content', $(el).find('.overlay')[0]);
  const cover = $(el).is('[class*=masthead-cover]') ? ' masthead--cover' : '';
  return `<div class="masthead${cover}"><img class="masthead__image" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" fetchpriority="high"></div>`;
}
// term-start alert: icon + start dates
function termStart(el) {
  const img = $(el).find('.termStartImg img').first();
  const items = $(el).find('.termStartItem').map((_, it) => {
    const date = $(it).find('.termStartDate');
    const label = T($(it).clone().children('.termStartDate').remove().end().text());
    return `<span class="term-start__item">${esc(label)} <strong>${txt(date)}</strong></span>`;
  }).get();
  if ($(el).find('.termStartCTA a').length) unhandled('term-start CTA', $(el).find('.termStartCTA')[0]);
  return `<div class="term-start">${img.length ? imgTag(img[0], 'term-start__icon') : ''}<p class="term-start__dates">${items.join(' ')}</p></div>`;
}
// button row (bootstrap .container > .row of a.btn)
const ctaRow = (el) => `<div class="cta-row">${$(el).find('a.btn').map((_, a) => btn(a)).get().join(' ')}</div>`;
// feature card (card-minimal outside a deck): optional media + text
function feature(el) {
  const img = $(el).find('.card-media img');
  const text = $(el).find('.card-text');
  const med = img.length ? `<div class="feature__media">${imgTag(img[0])}</div>` : '';
  return `<div class="feature${img.length ? '' : ' feature--text'}">${med}<div class="feature__body">${kidsHtml(text)}</div></div>`;
}
// plain text card (bordered white card: quotes, notes) — floats inside are contained
function textCard(el) {
  return `<div class="text-card">${kidsHtml($(el).find('.card-text').first())}</div>`;
}
// card deck: header + 3/4/6-column cells of gray text panels (step icons, figures) or image tiles
function deck(el) {
  const $d = $(el);
  const head = $d.find('.card-deck-header').children('h2,h3').first();
  const cols = $d.find('.card-deck-body').children('[class*=col-]').filter((_, c) => $(c).children('.card').length > 0);
  const span = (($(cols[0]).attr('class') || '').match(/col-lg-(\d+)/) || [])[1] || '12';
  const items = cols.map((_, col) => {
    const card = $(col).children('.card').first();
    const textEl = card.find('.card-text').first();
    const img = card.find('.card-media img').first();
    if (card.hasClass('card-minimal') && img.length && !T(textEl.text())) return `<div class="tile">${imgTag(img[0])}</div>`;
    if (card.is('.card--color-block') && !img.length && !card.find('.card-header, .card-footer a').length) {
      const isStep = textEl.find('.has-svg').length > 0;
      const inner = textEl.children().map((__, c) => {
        if ($(c).hasClass('has-svg')) {
          const svgEl = $(c).children('svg')[0];
          return `<${c.tagName} class="panel__step">${svgEl ? svg(svgEl) : ''}<span>${txt($(c).find('span').last().length ? $(c).find('span').last() : c)}</span></${c.tagName}>`;
        }
        return blockHtml(c);
      }).get().join('\n');
      return `<div class="panel${isStep ? ' panel--step' : ''}">${inner}</div>`;
    }
    unhandled('deck card', card[0]);
    return '';
  }).get().filter(Boolean);
  if ($d.find('.card-deck-footer').length) unhandled('deck footer', $d.find('.card-deck-footer')[0]);
  const h = head.length ? `<div class="deck__head"><${head[0].tagName}>${txt(head)}</${head[0].tagName}></div>\n` : '';
  return `<section class="deck deck--cols-${12 / Number(span) || 1}">
${h}<div class="deck__grid">
${items.map((it) => `<div class="deck__cell">${it}</div>`).join('\n')}
</div>
</section>`;
}
// accordion (FAQ / requirements): optional section heading, item headings at the source's level
let faqN = 0;
function faq(el) {
  const $f = $(el);
  const acc = $f.find('.accordion').first();
  const h2 = $f.children('h2,h3').first();
  const items = acc.children('.accordion-item').map((_, it) => {
    const hd = $(it).children('.accordion-heading').first();
    const panel = $(it).children('.accordion-panel').first();
    const id = `faq-${faqN++}`;
    const body = panel.children().map((__, c) => ($(c).hasClass('contentCopy') ? copy(c) : (unhandled('accordion panel block', c), ''))).get().join('\n');
    const tag = hd[0]?.tagName || 'h3';
    return `<div class="faq__item"><${tag} class="faq__heading"${attr(hd, 'aria-label')}><button class="faq__trigger" type="button" id="${id}-t" aria-expanded="false" aria-controls="${id}"><span class="faq__title">${txt($(it).find('.accordion-title').first())}<span class="faq__icon" aria-hidden="true"></span></span></button></${tag}><div class="faq__panel" id="${id}" role="region" aria-labelledby="${id}-t" hidden>${body}</div></div>`;
  }).get();
  return `<section class="faq">${h2.length ? `<h2>${txt(h2)}</h2>` : ''}<div class="faq__list">\n${items.join('\n')}\n</div></section>`;
}

// ---------- sibling mode: modules the archetype does not carry (encoder input of the static siblings).
// Module markup is the listing / article siblings' (build-listing.mjs, build-article.mjs sibling mode), so the
// shared blocks and their variants carry over; the static layout (cover masthead, 9/12 column, sidebar) is the
// archetype's.
function sibBtn(a, extraCls = '') {
  const c = $(a).attr('class') || '';
  const kind = /btn-cta/.test(c) ? 'btn-cta' : /btn-outline/.test(c) ? 'btn-outline' : 'btn-primary';
  return `<a class="btn ${kind}${extraCls}" href="${esc($(a).attr('href') || '')}"${attr(a, 'title')}${attr(a, 'target')}${attr(a, 'aria-label')}>${txt(a)}</a>`;
}
// rich-text hook: CTA links keep their kind, links keep aria-label, sr-only text kept, underlined spans → u,
// empty tables dropped, a heading's svg icon kept (resolved as the archetype's step icons)
function sibRich(node, tag) {
  const $n = $(node);
  const kids = () => (node.children || []).map(rich).join('');
  if (tag === 'a') {
    if (/\bbtn\b/.test($n.attr('class') || '')) return sibBtn(node);
    return `<a href="${esc($n.attr('href') || '')}"${attr(node, 'title')}${attr(node, 'target')}${attr(node, 'aria-label')}>${kids()}</a>`;
  }
  if (tag === 'span' && /text-decoration:\s*underline/.test($n.attr('style') || '') && T($n.text())) return `<u>${kids()}</u>`;
  if (tag === 'span' && $n.hasClass('sr-only')) return `<span class="sr-only">${kids()}</span>`;
  if (tag === 'table' && !T($n.text())) return '';
  if (tag === 'time') return kids();
  if (tag === 'wbr') return '<wbr>';
  // a heading whose text sits in a span (the source's display-size / icon-label spans) keeps the span
  if (tag === 'span' && /^h[1-6]$/.test(node.parent?.tagName || '') && T($n.text()) && !/\bh[1-6]\b/.test($n.attr('class') || '')) return `<span>${kids()}</span>`;
  return null;
}
const lgSpan = (c) => +((($(c).attr('class') || '').match(/col-lg-(\d+)/) || [])[1] || 12);
// a block's children in order; bare text runs between blocks (the source has some) become paragraphs
function sibKids(el) {
  const res = [];
  let run = [];
  const flush = () => {
    const h = run.map(rich).join('').replace(/^(\s|<br>)+|(\s|<br>)+$/g, '');
    if (T(h.replace(/<[^>]+>/g, '')) || /<img|<svg/.test(h)) res.push(`<p>${h}</p>`);
    run = [];
  };
  ($(el)[0]?.children || []).forEach((n) => {
    if (n.type === 'text' || (n.type === 'tag' && (INLINE.has(n.tagName) || ['a', 'br', 'img', 'wbr'].includes(n.tagName)))) { run.push(n); return; }
    if (n.type !== 'tag' || ['script', 'style', 'noscript'].includes(n.tagName)) return;
    flush();
    const h = blockHtml(n);
    if (h && (T($(n).text()) || /<img|<svg|<iframe|<hr/.test(h))) res.push(h);
  });
  flush();
  return res.join('\n');
}
const sibCopy = (el) => `<div class="copy${$(el).hasClass('contentCopyGray') ? ' copy--gray' : ''}">\n${sibKids(el)}\n</div>`;
// a card's body: its header (at its source level), the content column's blocks in order, footer CTAs
function cardBody($k) {
  const head = $k.children('.row').find('.card-header').first();
  const ht = /^h[1-6]$/.test(head[0]?.tagName || '') ? head[0].tagName : 'h2';
  const content = $k.find('.card-content').first();
  const inner = content.children('div').not('.card-footer');
  const body = (head.length && T(head.text()) ? `<${ht}>${txt(head)}</${ht}>\n` : '')
    + inner.map((_, d) => sibKids(d)).get().filter(Boolean).join('\n');
  const foot = $k.find('.card-footer a.btn').map((_, a) => sibBtn(a, /btn-block/.test($(a).attr('class') || '') ? ' btn-block' : '')).get().join(' ');
  return { body, foot };
}
// masthead inside the content column (listing's hero box): image, h1 (+ second line), lead copy, CTAs
function sibHeroBox($c) {
  const img = $c.find('img').first();
  const sub = $c.find('h1 span').not('.main').filter((_, e) => T($(e).text())).first();
  const mcopy = $c.find('.overlay .contentCopy').first();
  return `<div class="hero-box${sub.length ? ' hero-box--sub' : ''}"><img class="hero-box__image" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" width="890" height="340">\n`
    + '<div class="hero-box__overlay"><div class="hero-box__content"><h1><span class="hero-box__title">'
    + `${txt($c.find('h1 .main').length ? $c.find('h1 .main') : $c.find('h1'))}</span>${sub.length ? `<span class="hero-box__sub">${txt(sub)}</span>` : ''}</h1>`
    + `${mcopy.length ? `<div class="hero-box__copy">${sibKids(mcopy)}</div>` : ''}`
    + `<div class="hero-box__ctas">${$c.find('.overlay a.btn').map((__, a) => sibBtn(a)).get().join(' ')}</div></div></div></div>`;
}
// cover masthead (full width above both columns) whose overlay carries the page title (+ a second line)
function sibMasthead(el) {
  const $m = $(el);
  const img = $m.find('img').first();
  const h1 = $m.find('.overlay h1').first();
  const cover = $m.is('[class*=masthead-cover]') ? ' masthead--cover' : '';
  if (!h1.length) {
    if (T($m.find('.overlay').text())) unhandled('masthead overlay content', $m.find('.overlay')[0]);
    return masthead(el);
  }
  const sub = h1.find('span').not('.main').filter((_, e) => T($(e).text())).first();
  const rest = $m.find('.overlay').children().clone();
  rest.find('h1').remove();
  if (T(rest.text())) unhandled('masthead overlay content besides the h1', $m.find('.overlay')[0]);
  return `<div class="masthead${cover} masthead--title"><img class="masthead__image" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" fetchpriority="high">`
    + `<div class="masthead__overlay"><h1 class="masthead__title"><span class="masthead__main">${txt(h1.find('.main').length ? h1.find('.main') : h1)}</span>`
    + `${sub.length ? `<span class="masthead__sub">${txt(sub)}</span>` : ''}</h1></div></div>`;
}
// deck: the archetype's panel deck when every card is a gray text panel; the listing's story / tile kinds when
// every card is one; else the generic card deck (cols-N, gray, minimal, center)
function cardKind(card) {
  const $k = $(card);
  const img = $k.find('.card-media img').length > 0;
  const text = T($k.find('.card-content').text());
  if ($k.is('.card--color-block') && !img && !$k.find('.card-header, .card-footer a, .card-media').length) return 'panel';
  if ($k.hasClass('card-minimal') && img && !text) return 'tile';
  if (!$k.is('.card--color-block, .card-minimal') && img && $k.find('.card-content h3 a').length && $k.find('.byline').length) return 'story';
  return 'cards';
}
function sibDeck(el, bodySel = '.card-deck-body', headSel = '.card-deck-header') {
  const $d = $(el);
  const cols = $d.find(bodySel).first().children('[class*=col-]').filter((_, c) => $(c).children('.card').length > 0);
  if (!cols.length) { if (T($d.text())) unhandled('deck without cards', el); return ''; }
  const kinds = new Set(cols.map((_, c) => cardKind($(c).children('.card')[0])).get());
  const h = $d.find(headSel).first().find('h2, h3, h4').first();
  const head = h.length && T(h.text()) ? `<div class="deck__head"><${h[0].tagName}>${txt(h)}</${h[0].tagName}></div>\n` : '';
  const foot = $d.find('.card-deck-footer a.btn');
  const footHtml = foot.length ? `\n<div class="deck__foot">${foot.map((_, a) => sibBtn(a)).get().join(' ')}</div>` : '';
  const span = lgSpan(cols[0]);
  if (kinds.size === 1 && kinds.has('panel')) {
    // the archetype's gray text panels (its deck markup), the whole card body kept (a heading outside the card text)
    const items = cols.map((_, c) => {
      const $k = $(c).children('.card').first();
      const isStep = $k.find('.has-svg').length > 0;
      return `<div class="deck__cell"><div class="panel${isStep ? ' panel--step' : ''}">${cardBody($k).body}</div></div>`;
    }).get();
    return `<section class="deck deck--cols-${Math.round(12 / span)}">\n${head}<div class="deck__grid">\n${items.join('\n')}\n</div>${footHtml}\n</section>`;
  }
  if (kinds.size === 1 && (kinds.has('tile') || kinds.has('story'))) {
    const kind = kinds.has('tile') ? (span === 3 ? 'logos' : 'tiles') : 'articles';
    const items = cols.map((_, c) => {
      const $k = $(c).children('.card').first();
      const img = $k.find('.card-media img').first();
      if (kind !== 'articles') return `<div class="tile">${imgTag(img[0])}</div>`;
      const link = $k.find('.card-content h3 a').first();
      return `<article class="story"><div class="story__frame"><div class="story__media">${imgTag(img[0])}</div><div class="story__body"><h3><a href="${esc(link.attr('href'))}">${txt(link)}</a></h3><div class="story__text">${sibKids($k.find('.card-text').first())}</div></div></div></article>`;
    }).get();
    // the listing's kinds are three across (stories) / as authored (tiles, logos): only another count is a variant
    const colsMod = kind === 'articles' && span !== 4 ? ` deck--cols-${Math.round(12 / span)}` : '';
    return `<section class="deck deck--${kind}${colsMod}">\n${head}<div class="deck__grid">\n${items.map((it) => `<div class="deck__cell">${it}</div>`).join('\n')}\n</div>${footHtml}\n</section>`;
  }
  const first = $(cols[0]).children('.card').first();
  const mods = [`cols-${Math.round(12 / span)}`];
  if (first.hasClass('card--color-block')) mods.push('gray');
  if (first.hasClass('card-minimal')) mods.push('minimal');
  const cells = cols.map((_, c) => {
    const $k = $(c).children('.card').first();
    const img = $k.find('.card-media img').first();
    const yt = $k.find('.card-media .ytplaceholder').first();
    const { body, foot: f } = cardBody($k);
    const mediaHtml = yt.length ? video(yt) : img.length ? imgTag(img[0]) : '';
    return `<div class="deck__cell"><article class="card-item">${mediaHtml ? `<div class="card-item__media">${mediaHtml}</div>` : ''}`
      + `<div class="card-item__body">${body}${f ? `<div class="card-item__footer">${f}</div>` : ''}</div></article></div>`;
  }).get();
  return `<section class="deck deck--cards ${mods.map((m) => `deck--${m}`).join(' ')}">\n${head}<div class="deck__grid">\n${cells.join('\n')}\n</div>${footHtml}\n</section>`;
}
// quote group (card-group-gray): portrait inside the copy → the listing's inline quotes; else media + text
function sibQuotes(el) {
  const $g = $(el);
  const cards = $g.find('.card-group-body .card');
  const sp = lgSpan(cards.first().parent());
  const inline = !cards.toArray().every((c) => $(c).find('.card-media img').length);
  const gray = cards.first().hasClass('card--color-block') ? ' quotes--gray' : '';
  const items = cards.map((_, c) => {
    const img = $(c).find('.card-media img').first();
    return `<figure class="quote${inline ? ' quote--inline' : ''}">${!inline ? `<div class="quote__media">${imgTag(img[0])}</div>` : ''}<div class="quote__text">${cardBody($(c)).body}</div></figure>`;
  }).get();
  const h = $g.find('.card-group-header').find('h2, h3, h4').first();
  const head = h.length && T(h.text()) ? `<div class="quotes__head"><${h[0].tagName}>${txt(h)}</${h[0].tagName}></div>` : '';
  return `<section class="quotes${inline ? ' quotes--inline' : ''} quotes--cols-${Math.round(12 / sp)}${gray}">${head}<div class="quotes__grid">\n${items.join('\n')}\n</div></section>`;
}
// FAQ / accordion: the question keeps the source's heading level; every block of the panel in order
function sibFaq(el) {
  const $f = $(el);
  const items = $f.find('.accordion-item').map((_, it) => {
    const id = `faq-${faqN++}`;
    const h = $(it).find('.accordion-heading').first();
    const tag = /^h[1-6]$/.test(h[0]?.tagName || '') ? h[0].tagName : 'h3';
    const panelEl = $(it).find('.accordion-panel').first();
    const panel = `<div class="copy">\n${panelEl.children().map((__, k) => ($(k).hasClass('contentCopy') ? sibKids(k) : blockHtml(k))).get().filter(Boolean).join('\n')}\n</div>`;
    return `<div class="faq__item"><${tag} class="faq__heading"${attr(h, 'aria-label')}><button class="faq__trigger" type="button" id="${id}-t" aria-expanded="false" aria-controls="${id}"><span class="faq__title">${txt($(it).find('.accordion-title').first())}<span class="faq__icon" aria-hidden="true"></span></span></button></${tag}><div class="faq__panel" id="${id}" role="region" aria-labelledby="${id}-t" hidden>${panel}</div></div>`;
  }).get();
  const h2 = $f.children('h2, h3').first();
  return `<section class="faq">${h2.length && T(h2.text()) ? `<${h2[0].tagName}>${txt(h2)}</${h2[0].tagName}>` : ''}<div class="faq__list">\n${items.join('\n')}\n</div></section>`;
}
// a boxed video card (listing's media card): player + titled copy
function sibVideoCard(el) {
  const $c = $(el);
  const { body, foot } = cardBody($c);
  return `<div class="media-card media-card--boxed"><div class="media-card__card"><div class="media-card__media">${video($c.find('.ytplaceholder').first())}</div>`
    + `<div class="media-card__body">${body}${foot ? `\n${foot}` : ''}</div></div></div>`;
}
// a standalone card: a bordered text-only card is the archetype's text card; else the listing siblings'
// feature (boxed unless card-minimal, gray on card--color-block, media column when it has one)
function sibCard(el) {
  const $k = $(el);
  const img = $k.find('.card-media img').first();
  if (!$k.is('.card-minimal, .card--color-block') && !img.length && !$k.find('.card-header, .card-footer a, form').length
    && $k.find('.card-text').length) {
    return `<div class="text-card">${cardBody($k).body}</div>`;
  }
  const { body, foot } = cardBody($k);
  const cls = ['feature'];
  if (!img.length) cls.push('feature--text');
  if (!$k.hasClass('card-minimal')) cls.push('feature--card');
  if ($k.hasClass('card--color-block')) cls.push('feature--gray');
  return `<div class="${cls.join(' ')}">${img.length ? `<div class="feature__media">${imgTag(img[0])}</div>` : ''}<div class="feature__body">${body}${foot ? `\n${foot}` : ''}</div></div>`;
}
// video carousel (YouTube slides, one shown at a time, prev/next arrows as on the source) — article siblings'
function sibCarousel(el) {
  const $s = $(el);
  const slides = $s.find('.carousel-slide').map((i, sl) => {
    const $sl = $(sl);
    return `<div class="video-carousel__slide" role="group" aria-roledescription="slide"${attr(sl, 'aria-label')}${i ? ' hidden' : ''}>`
      + `${video($sl.find('.ytplaceholder').first())}<div class="video-carousel__body">${sibKids($sl.find('.card-text').first())}</div></div>`;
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
  if (c.tagName === 'h1') return [`<h1 class="page-title">${$c.find('.main').length ? `<span>${txt($c.find('.main'))}</span>` : txt($c)}</h1>`];
  if ($c.hasClass('masthead')) return [sibHeroBox($c)];
  if ($c.hasClass('card') && $c.find('form.pf-widget').length) return [sibFinder($c)];
  if ($c.hasClass('termStart')) return [termStart(c)];
  if ($c.hasClass('contentCopy')) return T($c.text()) || $c.find('img,iframe,svg').length ? [sibCopy(c)] : [];
  if ($c.hasClass('card-deck')) { const d = sibDeck(c); return d ? [d] : []; }
  if ($c.hasClass('card-group-gray') && $c.find('form.pf-widget').length) {
    // a gray card pair whose second card is the program finder: the text card(s) as the generic gray deck, the
    // finder as its own module after it (no form inside a deck cell; side-by-side → stacked, a logged deviation)
    const g = $c.clone();
    const fcard = $c.find('form.pf-widget').closest('.card');
    g.find('form.pf-widget').closest('[class*=col-]').remove();
    return [sibDeck(g[0], '.card-group-body', '.card-group-header'), sibFinder(fcard)].filter(Boolean);
  }
  if ($c.hasClass('card-group-gray')) return [sibQuotes(c)];
  if ($c.hasClass('card-group')) { const d = sibDeck(c, '.card-group-body', '.card-group-header'); return d ? [d] : []; }
  if ($c.hasClass('carousel-container') && $c.find('.ytplaceholder').length) return [sibCarousel(c)];
  if ($c.find('.accordion').length && $c.hasClass('pb-spacing-2')) return [sibFaq(c)];
  if ($c.hasClass('card') && $c.find('.ytplaceholder').length) return [sibVideoCard(c)];
  if ($c.hasClass('card')) return [sibCard(c)];
  if ($c.is('.container') && $c.find('a.btn').length && !T($c.clone().find('a.btn').remove().end().text())) {
    return [`<div class="cta-row">${$c.find('a.btn').map((_, a) => sibBtn(a)).get().join(' ')}</div>`];
  }
  if ($c.children().not('script, style').length) return $c.children().map((_, k) => sibModule(k)).get();
  if (T($c.clone().find('script, style').remove().end().text())) unhandled('block', c);
  return [];
}
function sibContact($c) {
  const h = $c.find('.card-group-header').find('h2, h3').first();
  const ht = h[0]?.tagName || 'h2';
  if (!$c.find('address').length) { // a contact group of text cards (one per office)
    return `<section class="contact"><div class="contact__head"><${ht}>${txt(h)}</${ht}></div><div class="contact__body">${$c.find('.card-text').map((__, t) => sibKids(t)).get().join('\n')}</div></section>`;
  }
  const lines = $c.find('address').children('div').map((__, d) => `<div${$(d).hasClass('font-weight-bold') ? ' class="contact__label"' : ''}>${(d.children || []).map(rich).join('').trim()}</div>`).get().join('');
  return `<section class="contact"><div class="contact__head"><${ht}>${txt(h)}</${ht}></div><div class="contact__body"><address>${lines}</address></div></section>`;
}
function sibFinder($c) {
  const form = $c.find('form.pf-widget');
  const selects = form.find('.form-group').filter((_, g) => $(g).find('select').length).map((_, g) => {
    const s = $(g).find('select'); const l = $(g).find('label');
    return `<div class="finder__field"><label class="sr-only" for="${esc(s.attr('id'))}">${txt(l)}</label><select class="finder__select" id="${esc(s.attr('id'))}" name="${esc(s.attr('name') || s.attr('id'))}">${s.find('option').map((__, o) => `<option value="${esc($(o).attr('value') || '')}"${$(o).is('[selected]') ? ' selected' : ''}>${txt(o)}</option>`).get().join('')}</select></div>`;
  }).get().join('\n');
  const h = $c.find('.card-header').length ? $c.find('.card-header').first() : $c.find('h2, h3').first();
  const ht = /^h[1-6]$/.test(h[0]?.tagName || '') ? h[0].tagName : 'h2';
  return `<section class="finder"><${ht} class="finder__title">${txt(h)}</${ht}><div class="finder__body"><form class="finder__form">
${selects}
<div class="finder__field finder__field--cta">${btn(form.find('a.btn')[0], ' btn-block')}</div>
</form></div></section>`;
}
// related-links sidebar card (the article archetype's .related → link-card)
function sibRelated(card) {
  const $c = $(card);
  const h = $c.find('.card-header').first();
  const ht = /^h[1-6]$/.test(h[0]?.tagName || '') ? h[0].tagName : 'h2';
  return `<section class="related"><${ht} class="related__title">${txt(h)}</${ht}><nav class="related__body"><ul class="related__list">
${$c.find('ul > li > a').map((_, a) => `<li><a href="${esc($(a).attr('href') || '')}"${attr(a, 'aria-label')}>${txt(a)}</a></li>`).get().join('\n')}
</ul></nav></section>`;
}
// sidebar inquiry form (dynamic-features f-request-info: UI rebuilt, submission held) — listing siblings'
function sibInquiry($c) {
  const form = $c.find('form').first().clone();
  form.find('input[type=hidden], script, style, span.error').remove();
  form.find('[style*="display: none"], [style*="display:none"]').attr('hidden', '');
  const KEEP = new Set(['id', 'name', 'type', 'for', 'value', 'href', 'hidden', 'aria-label', 'aria-describedby', 'placeholder', 'autocomplete', 'maxlength', 'required']);
  form.find('*').each((_, e) => {
    const cls = $(e).attr('class') || '';
    for (const a of Object.keys(e.attribs || {})) if (!KEEP.has(a)) $(e).removeAttr(a);
    if (/form-group/.test(cls)) $(e).addClass('inquiry__field');
    if (/\bsr-only\b/.test(cls)) $(e).addClass('sr-only');
    if (/\bbtn\b/.test(cls)) $(e).addClass('btn btn-primary btn-block');
  });
  form.find('div').filter((_, d) => !$(d).children().length && /^\s*\[\{/.test($(d).text())).remove();
  return `<section class="inquiry"><h2 class="inquiry__title">${txt($c.find('.card-header').first())}</h2><div class="inquiry__body"><form class="inquiry__form" novalidate data-endpoint="pending">${form.html().replace(/>\s+</g, '> <')}</form></div></section>`;
}
function sibAside(aside) {
  const res = [];
  aside.children().each((_, c) => {
    const $c = $(c);
    if (c.type !== 'tag' || ['script', 'style'].includes(c.tagName)) return;
    if ($c.find('form.pf-widget').length) res.push(sibFinder($c));
    else if ($c.hasClass('related-links')) res.push(sibRelated(c));
    else if ($c.find('address').length || ($c.hasClass('card-group') && $c.find('.card-group-header').length)) res.push(sibContact($c));
    else if ($c.find('form').length) res.push(sibInquiry($c));
    else if ($c.children('a.btn').length && $c.children().length === $c.children('a.btn').length) {
      res.push(`<div class="aside-cta">${$c.children('a.btn').map((__, a) => sibBtn(a, /btn-block/.test($(a).attr('class') || '') ? ' btn-block' : '')).get().join(' ')}</div>`);
    } else if ($c.hasClass('card') && !$c.find('.card-media img').length && !T($c.find('.card-content').clone().find('.card-footer').remove().end().text()) && !$c.find('.card-header').length && $c.find('.card-footer a.btn').length) {
      // a card holding only its CTA button(s)
      res.push(`<div class="aside-cta">${$c.find('.card-footer a.btn').map((__, a) => sibBtn(a, /btn-block/.test($(a).attr('class') || '') ? ' btn-block' : '')).get().join(' ')}</div>`);
    } else if ($c.hasClass('card')) res.push(sibCard(c));
    else if (T($c.text()) || $c.find('img').length) unhandled('aside block', c);
  });
  return res;
}
function sibMain() {
  const main = $('main').first();
  const before = main.children('.masthead').map((_, m) => sibMasthead(m)).get();
  const colEl = main.find('.col-lg-9').first();
  if (!colEl.length) console.error('unhandled layout: no .col-lg-9 content column (not the static composition)');
  // the breadcrumb may sit in its own row above both columns (graduation): kept first in the column
  const crumbAbove = main.children('.container').first().find('nav .breadcrumb').filter((_, b) => !$(b).closest('.col-lg-9, aside, .col-lg-3').length);
  const parts = [...crumbAbove.map((_, b) => sibModule($(b).closest('nav')[0])).get(), ...colEl.children().map((_, c) => sibModule(c)).get()];
  const aside = main.find('aside').first().length ? main.find('aside').first() : main.find('.col-lg-3').first();
  return `<main id="main-content" class="static" tabindex="-1">
${before.join('\n')}
<div class="container"><div class="static__layout">
<div class="static__content">
${parts.join('\n')}
</div>
<aside class="static__aside">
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
<link rel="stylesheet" href="${esc(PAGE_CSS)}">${SIBLING ? `
<link rel="stylesheet" href="online-degrees-bachelors.css">
<link rel="stylesheet" href="consumer-information-withdrawal-policy.css">
<link rel="stylesheet" href="listing-siblings.css">
<link rel="stylesheet" href="article-siblings.css">
<link rel="stylesheet" href="static-siblings.css">` : ''}
</head>
<body class="tpl-classic">`);
const home = readFileSync(`${OUT}/index-proposed.html`, 'utf8').split('\n');
const hs = home.findIndex((l) => l.startsWith('<header')); const he = home.findIndex((l) => l.startsWith('</header>'));
const fs0 = home.findIndex((l) => l.startsWith('<footer')); const fe = home.findIndex((l) => l.startsWith('</footer>'));
w(home.slice(hs, he + 1).join('\n'));

if (SIBLING) w(sibMain());
else {
const main = $('main').first();
const before = [];
main.children().each((_, c) => {
  const $c = $(c);
  if ($c.hasClass('masthead')) before.push(masthead(c));
  else if ($c.is('.container') && $c.find('.col-lg-9').length) { /* the content row, below */ } else if (T($c.text()) || $c.find('img,iframe,video').length) unhandled('main block', c);
});
const col = main.find('.col-lg-9 > .row > .col-12').first();
if (!col.length) console.error('unhandled layout: no .col-lg-9 > .row > .col-12 content column');
const parts = [];
col.children().each((_, c) => {
  const $c = $(c);
  if (c.tagName === 'script') return;
  if (c.tagName === 'nav' && $c.find('.breadcrumb').length) {
    parts.push(`<nav class="breadcrumb" aria-label="${esc($c.attr('aria-label') || 'Breadcrumb')}"><ol>${$c.find('a').map((__, a) => `<li><a href="${esc($(a).attr('href'))}"${attr(a, 'aria-label')}>${txt(a)}</a></li>`).get().join('')}</ol></nav>`);
  } else if (c.tagName === 'h1') {
    parts.push(`<h1 class="page-title">${txt($c.find('.main').length ? $c.find('.main') : $c)}</h1>`);
  } else if ($c.hasClass('termStart')) parts.push(termStart(c));
  else if ($c.hasClass('contentCopy')) parts.push(copy(c));
  else if ($c.hasClass('card-deck')) parts.push(deck(c));
  else if ($c.find('.accordion').length && !$c.hasClass('card')) parts.push(faq(c));
  else if ($c.hasClass('card') && $c.hasClass('card-minimal')) parts.push(feature(c));
  else if ($c.hasClass('card') && $c.find('.card-text').length && !$c.find('.card-media, .card-header, form').length) parts.push(textCard(c));
  else if ($c.is('.container') && $c.find('a.btn').length && !T($c.clone().find('a.btn').remove().end().text())) parts.push(ctaRow(c));
  else if (T($c.clone().find('script, style, noscript').remove().end().text()) || $c.find('img,iframe,video,svg').length) unhandled('block', c);
});

// sidebar: contact card group and program finder, in source order
const asideParts = [];
main.find('aside').first().children().each((_, c) => {
  const $c = $(c);
  if ($c.hasClass('card-group') && $c.find('address').length) {
    const addr = $c.find('address').first();
    asideParts.push(`<section class="contact"><div class="contact__head"><h2>${txt($c.find('.card-group-header h2'))}</h2></div><div class="contact__body"><address>${addr.children('div').map((__, d) => `<div${$(d).hasClass('font-weight-bold') ? ' class="contact__label"' : ''}>${(d.children || []).map(rich).join('').trim()}</div>`).get().join('')}</address></div></section>`);
  } else if ($c.find('form.pf-widget').length) {
    const form = $c.find('form.pf-widget');
    const selects = form.find('.form-group').filter((_, g) => $(g).find('select').length).map((_, g) => {
      const s = $(g).find('select'); const l = $(g).find('label');
      return `<div class="finder__field"><label class="sr-only" for="${esc(s.attr('id'))}">${txt(l)}</label><select class="finder__select" id="${esc(s.attr('id'))}" name="${esc(s.attr('name') || s.attr('id'))}">${s.find('option').map((__, o) => `<option value="${esc($(o).attr('value') || '')}"${$(o).is('[selected]') ? ' selected' : ''}>${txt(o)}</option>`).get().join('')}</select></div>`;
    }).get().join('\n');
    asideParts.push(`<section class="finder"><h2 class="finder__title">${txt($c.find('.card-header').first())}</h2><div class="finder__body"><form class="finder__form">
${selects}
<div class="finder__field finder__field--cta">${btn(form.find('a.btn')[0], ' btn-block')}</div>
</form></div></section>`);
  } else if (T($c.text())) unhandled('aside block', c);
});

w(`<main id="main-content" class="static" tabindex="-1">
${before.join('\n')}
<div class="container"><div class="static__layout">
<div class="static__content">
${parts.join('\n')}
</div>
<aside class="static__aside">
${asideParts.join('\n')}
</aside>
</div></div>
</main>`);
}
w(home.slice(fs0, fe + 1).join('\n'));
w(`<script src="site.js" defer></script>
<script src="static.js" defer></script>${SIBLING ? `
<script src="article-siblings.js" defer></script>` : ''}
</body>
</html>`);
writeFileSync(OUT_FILE, out.join('\n'));
console.log(`wrote ${OUT_FILE} (${out.join('\n').length} chars)`);
