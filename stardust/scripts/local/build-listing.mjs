// Builds stardust/prototypes/<slug>-proposed.html for the `listing` archetype from the captured page: clean
// re-authored markup, every string, href and alt taken verbatim from the capture (no rewording, no DOM copy).
// The header and footer are the gated canon chrome, taken from the home prototype unchanged; this template
// family (the "classic" SNHU template: OpenSans/Oswald) is themed by body.tpl-classic in the shared classic.css layer.
// usage: node stardust/scripts/local/build-listing.mjs [slug]
// Siblings (any slug but the archetype): the same structural clone, written as the migrate ENCODER
//  INPUT
// stardust/prototypes/<slug>-sibling.html (never a gated prototype), styled by the archetype's css
//  plus
// listing-siblings.css / listing-siblings.js (modules the archetype does not carry: program lists,
//  card
// decks, inline-image quotes, boxed feature cards, aside testimonial / related links / inquiry
//  form, and
// the /program-finder tool, client-only). The archetype's output is unchanged by the sibling code.
import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const ARCH = 'online-degrees-bachelors';
const SLUG = process.argv[2] || ARCH;
const SIBLING = SLUG !== ARCH;
const CAP = 'stardust/current';
const HARVEST = `${CAP}/assets/harvest/${SLUG}`;
const OUT = 'stardust/prototypes';
const PAGE_URL = SIBLING ? JSON.parse(readFileSync(`${CAP}/pages/${SLUG}.json`, 'utf8')).url
  : 'https://www.snhu.edu/online-degrees/bachelors';
const OUTFILE = SIBLING ? `${OUT}/${SLUG}-sibling.html` : `${OUT}/${SLUG}-proposed.html`;
const $ = cheerio.load(readFileSync(`${CAP}/pages/${SLUG}.html`, 'utf8'));
const manifest = JSON.parse(readFileSync(`${HARVEST}/manifest.json`, 'utf8'));
const byPath = {};
for (const [u, v] of Object.entries(manifest)) {
  try { const p = new URL(u); byPath[p.hostname + p.pathname] = v; } catch { /* skip */ }
}
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
const attr = (el, a) => { const v = $(el).attr(a); return v ? ` ${a}="${esc(v)}"` : ''; };

// self-host the template family's faces (the source's own files)
mkdirSync(`${OUT}/assets/fonts`, { recursive: true });
for (const [u, v] of Object.entries(manifest)) {
  if (!/fonts\//.test(v.file) || !/open-sans|oswald/.test(v.file)) continue;
  const name = path.basename(new URL(u).pathname);
  const dst = `${OUT}/assets/fonts/${name}`;
  if (!existsSync(dst)) copyFileSync(`${HARVEST}/${v.file}`, dst);
}
mkdirSync(`${OUT}/assets/media`, { recursive: true });
function media(src) {
  if (!src) return '';
  const cands = [];
  try { cands.push(new URL(src, 'https://www.snhu.edu/')); } catch { /* skip */ }
  try { cands.push(new URL(src, PAGE_URL)); } catch { /* skip */ }
  for (const u of cands) {
    const file = byPath[u.hostname + u.pathname]?.file;
    if (!file) continue;
    const name = path.basename(file);
    const dst = `${OUT}/assets/media/${name}`;
    if (!existsSync(dst)) copyFileSync(`${HARVEST}/${file}`, dst);
    return `assets/media/${name}`;
  }
  console.error('no media for', src);
  return cands[0]?.href || src;
}
function imgTag(node, cls = '') {
  const own = ($(node).attr('class') || '').split(/\s+/).filter((c) => /^align-(left|right)$/.test(c));
  // a sibling's image floated by inline style takes the float's align class
  const fl = SIBLING && !own.length && (($(node).attr('style') || '').match(/float:\s*(left|right)/)
      || [])[1];
  if (fl) own.push(`align-${fl}`);
  const all = [...own, ...(cls ? [cls] : [])];
  const w = $(node).attr('width'); const h = $(node).attr('height');
  return `<img${all.length ? ` class="${all.join(' ')}"` : ''} src="${media($(node).attr('src'))}" alt="${esc($(node).attr('alt') || '')}"${w ? ` width="${w}"` : ''}${h ? ` height="${h}"` : ''} loading="lazy">`;
}

// rich text: the source's block and inline structure, attributes stripped (href/title kept), spans unwrapped,
// empty decoration dropped
const INLINE = new Set(['strong', 'b', 'em', 'i', 'sup', 'sub', 'small', 'u', 'span']);
const BLOCK = new Set(['p', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'h5', 'div', 'address', 'blockquote']);
function rich(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  if (SIBLING) { const r = sibRich(node, tag); if (r !== null) return r; }
  if (['script', 'style', 'svg', 'noscript', 'iframe'].includes(tag)) return '';
  const kids = () => (node.children || []).map(rich).join('');
  if (tag === 'br') return '<br>';
  if (tag === 'img') return imgTag(node);
  if (tag === 'a') return `<a href="${esc($(node).attr('href') || '')}"${attr(node, 'title')}>${kids()}</a>`;
  if (INLINE.has(tag)) {
    const inner = kids();
    if (!T($(node).text()) && !/<br>|<img/.test(inner)) return /[ \t\n\r\f]/.test(inner) ? ' ' : ''; // empty decoration (its space kept)
    return `<${tag}>${inner}</${tag}>`;
  }
  if (BLOCK.has(tag)) return `<${tag}>${kids()}</${tag}>`;
  return kids();
}
const richKids = (el) => ($(el)[0]?.children || []).map(rich).join('').replace(/^\s+|\s+$/g, '');
const blockHtml = (el) => rich($(el)[0]).replace(/>[ \t\n\r\f]+</g, '> <');
function video(el) {
  const img = $(el).find('img.ytcover');
  const fr = $(el).find('iframe');
  const embed = (fr.attr('data-src') || fr.attr('src') || '').split('?')[0] + '?rel=0';
  return `<div class="video" data-embed="${esc(embed)}"><img class="video__cover" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" loading="lazy"><iframe src="${esc(embed)}" title="${esc(fr.attr('title') || img.attr('alt') || '')}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
}
function btn(a, extraCls = '') {
  const c = $(a).attr('class') || '';
  const kind = /btn-cta/.test(c) ? 'btn-cta' : 'btn-primary';
  return `<a class="btn ${kind}${extraCls}" href="${esc($(a).attr('href'))}"${attr(a, 'title')}>${txt(a)}</a>`;
}

// copy block (.contentCopy): its children verbatim as rich text
function copy(el, extra = '') {
  return `<div class="copy${extra}">\n${$(el).children().map((_, c) => blockHtml(c)).get().join('\n')}\n</div>`;
}
// feature card (card-minimal outside a deck): optional media + text
function feature(el) {
  const img = $(el).find('.card-media img');
  const text = $(el).find('.card-text');
  const media = img.length ? `<div class="feature__media">${imgTag(img[0])}</div>` : '';
  return `<div class="feature${img.length ? '' : ' feature--text'}">${media}<div class="feature__body">${text.children().map((_, c) => blockHtml(c)).get().join('\n')}</div></div>`;
}
function deck(el) {
  const $d = $(el);
  const h2 = $d.find('.card-deck-header h2');
  const cols = $d.find('.card-deck-body').children('[class*=col-]').filter((_, c) => $(c).children('.card').length > 0);
  const span = (($(cols[0]).attr('class') || '').match(/col-lg-(\d+)/) || [])[1] || '12';
  let kind = 'plain';
  const items = cols.map((_, col) => {
    const card = $(col).children('.card').first();
    const img = card.find('.card-media img').first();
    const header = card.find('.card-header');
    const footerBtn = card.find('.card-footer a.btn');
    const textEl = card.find('.card-text').first();
    const h3 = card.find('.card-content h3').not('.card-header').first();
    if (header.length) { // area of study
      kind = 'areas';
      return `<article class="area"><h3 class="area__title">${txt(header)}</h3><div class="area__media">${imgTag(img[0])}</div><div class="area__body"><div class="area__text">${textEl.children().map((__, c) => blockHtml(c)).get().join('\n')}</div><div class="area__footer">${btn(footerBtn[0], ' btn-block')}</div></div></article>`;
    }
    if (card.hasClass('card--color-block')) { // faculty profile
      kind = 'faculty';
      return `<article class="profile"><div class="profile__media">${imgTag(img[0])}</div><div class="profile__body"><h3>${txt(h3)}</h3><div class="profile__text">${richKids(textEl)}</div><div class="profile__footer">${btn(footerBtn[0])}</div></div></article>`;
    }
    if (card.hasClass('card-minimal')) { // image tile (stats, logos)
      kind = span === '3' ? 'logos' : 'tiles';
      return `<div class="tile">${imgTag(img[0])}</div>`;
    }
    kind = 'articles';
    const link = h3.find('a');
    const textHtml = textEl.children().filter((__, c) => BLOCK.has(c.tagName)).length ? textEl.children().map((__, c) => blockHtml(c)).get().join('\n') : richKids(textEl);
    return `<article class="story"><div class="story__frame"><div class="story__media">${imgTag(img[0])}</div><div class="story__body"><h3><a href="${esc(link.attr('href'))}">${txt(link)}</a></h3><div class="story__text">${textHtml}</div></div></div></article>`;
  }).get();
  const foot = $d.find('.card-deck-footer a.btn');
  return `<section class="deck deck--${kind}">
<div class="deck__head"><h2>${txt(h2)}</h2></div>
<div class="deck__grid">
${items.map((it) => `<div class="deck__cell">${it}</div>`).join('\n')}
</div>${foot.length ? `\n<div class="deck__foot">${btn(foot[0])}</div>` : ''}
</section>`;
}
function quotes(el) {
  const $g = $(el);
  const cards = $g.find('.card-group-body .card').map((_, c) => {
    const img = $(c).find('.card-media img');
    return `<figure class="quote"><div class="quote__media">${imgTag(img[0])}</div><div class="quote__text">${$(c).find('.card-text').children().map((__, k) => blockHtml(k)).get().join('\n')}</div></figure>`;
  }).get();
  return `<section class="quotes"><div class="quotes__head"><h2>${txt($g.find('.card-group-header h2'))}</h2></div><div class="quotes__grid">\n${cards.join('\n')}\n</div></section>`;
}
function expect(el) {
  const $s = $(el);
  const slide = $s.find('.carousel-slide').first();
  return `<section class="media-card media-card--bleed" aria-label="${esc($s.attr('aria-label') || '')}"><h2>${txt($s.children('h2'))}</h2>
<div class="media-card__card" role="group" aria-label="${esc(slide.attr('aria-label') || '')}"><div class="media-card__media">${video(slide.find('.ytplaceholder'))}</div><div class="media-card__body">${slide.find('.card-text').children().map((_, c) => blockHtml(c)).get().join('\n')}</div></div>
</section>`;
}
function videoCard(el) {
  const $c = $(el);
  return `<div class="media-card media-card--boxed"><div class="media-card__card"><div class="media-card__media">${video($c.find('.ytplaceholder'))}</div><div class="media-card__body"><h3>${txt($c.find('.card-content h3'))}</h3>${$c.find('.card-text').children().map((_, c) => blockHtml(c)).get().join('\n')}</div></div></div>`;
}
let faqN = 0;
function faq(el) {
  const $f = $(el);
  const items = $f.find('.accordion-item').map((_, it) => {
    const id = `faq-${faqN++}`;
    const h3 = $(it).find('.accordion-heading');
    const panel = $(it).find('.accordion-panel .contentCopy').first();
    return `<div class="faq__item"><h3 class="faq__heading"${attr(h3, 'aria-label')}><button class="faq__trigger" type="button" id="${id}-t" aria-expanded="false" aria-controls="${id}"><span class="faq__title">${txt($(it).find('.accordion-title'))}<span class="faq__icon" aria-hidden="true"></span></span></button></h3><div class="faq__panel" id="${id}" role="region" aria-labelledby="${id}-t" hidden>${copy(panel)}</div></div>`;
  }).get();
  return `<section class="faq"><h2>${txt($f.children('h2'))}</h2><div class="faq__list">\n${items.join('\n')}\n</div></section>`;
}

// ---------- sibling mode: modules the archetype does not carry (encoder input of the listing
//  siblings)
// rich-text hook: links keep aria-label (and CTA classes), inline svg icons and sr-only text are
//  kept, a
// player inside copy is a player, h1 is a block
function sibRich(node, tag) {
  const $n = $(node);
  const kids = () => (node.children || []).map(rich).join('');
  if (tag === 'a') {
    if (/\bbtn\b/.test($n.attr('class') || '')) return btn(node);
    return `<a href="${esc($n.attr('href') || '')}"${attr(node, 'title')}${attr(node,
        'aria-label')}>`
      + `${kids()}</a>`;
  }
  if (tag === 'svg') return $.html(node).replace(/^<svg(?![^>]*aria-hidden)/,
      '<svg aria-hidden="true"');
  if (tag === 'h1' || tag === 'h6') return `<${tag}>${kids()}</${tag}>`;
  if (tag === 'span' && $n.hasClass('sr-only')) return `<span class="sr-only">${kids()}</span>`;
  if (tag === 'div' && $n.hasClass('ytplaceholder')) return video(node);
  return null;
}
const lgSpan = (c) => +((($(c).attr('class') || '').match(/col-lg-(\d+)/) || [])[1] || 12);
const dropEmptyHead = (html) =>
    html.replace(/<div class="(deck|quotes)__head"><h2><\/h2><\/div>\n?/, '');
const sibHead = (el, cls) => {
  const h = $(el).find('h2, h3').first();
  return h.length && T(h.text()) ?
      `<div class="${cls}"><${h[0].tagName}>${txt(h)}</${h[0].tagName}></div>\n` : '';
};
// a card's body: the content column's blocks in order (heading at its source level, copy, CTAs)
function cardBody($k) {
  const content = $k.find('.card-content').first();
  const body = content.children().map((_, c) => blockHtml(c)).get().join('\n');
  const foot = $k.find('.card-footer').filter((_, f) => !$(f).closest('.card-content').length)
    .find('a.btn').map((_, a) => btn(a)).get().join(' ');
  return { body, foot };
}
function sibMasthead($c) {
  const img = $c.find('img').first();
  const sub = $c.find('h1 span').not('.main').filter((_, e) => T($(e).text())).first();
  const subHtml = sub.length ? `<span class="hero-box__sub">${txt(sub)}</span>` : '';
  const mcopy = $c.find('.overlay .contentCopy').first(); // a masthead lead line under the h1
  return `<div class="hero-box${sub.length ? ' hero-box--sub' : ''}"><img class="hero-box__image" `
    + `src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') ||
        '')}" width="890" height="340">\n`
    + '<div class="hero-box__overlay"><div class="hero-box__content">'
    + '<h1><span class="hero-box__title">'
    + `${txt($c.find('h1 .main'))}</span>${subHtml}</h1>${mcopy.length ?
        `<div class="hero-box__copy">`
      + `${mcopy.children().map((_, k) => blockHtml(k)).get().join('')}</div>` : ''}`
      + `<div class="hero-box__ctas">`
    + `${$c.find('.overlay a.btn').map((__, a) => btn(a)).get().join(' ')}</div></div></div></div>`;
}
// deck: the archetype's kinds when every card is one of them, else the generic card deck
function cardKind(card, sp) {
  const $k = $(card);
  const img = $k.find('.card-media img').length > 0;
  const text = T($k.find('.card-content').text());
  if ($k.find('.card-header').length) return 'area';
  if ($k.hasClass('card--color-block') && sp === 12 && img) return 'faculty';
  if ($k.hasClass('card-minimal') && img && !text) return 'tile';
  if (!$k.is('.card--color-block, .card-minimal') && img && $k.find('.card-content h3 a').length)
      return 'story';
  return 'cards';
}
function sibDeck(el) {
  const $d = $(el);
  const cols = $d.find('.card-deck-body').first().children('[class*=col-]')
    .filter((_, c) => $(c).children('.card').length > 0);
  const sp = lgSpan(cols[0]);
  const kinds = new Set(cols.map((_, c) => cardKind($(c).children('.card')[0], sp)).get());
  if (kinds.size === 1 && !kinds.has('cards')) return dropEmptyHead(deck(el));
  const first = $(cols[0]).children('.card').first();
  const mods = [`cols-${Math.round(12 / sp)}`];
  if (first.hasClass('card--color-block')) mods.push('gray');
  if (first.hasClass('card-minimal')) mods.push('minimal');
  const cells = cols.map((_, c) => {
    const $k = $(c).children('.card').first();
    const img = $k.find('.card-media img').first();
    const yt = $k.find('.card-media .ytplaceholder').first();
    const { body, foot } = cardBody($k);
    const mediaHtml = yt.length ? video(yt) : img.length ? imgTag(img[0]) : '';
    return `<div class="deck__cell"><article class="card-item">${mediaHtml
      ? `<div class="card-item__media">${mediaHtml}</div>` : ''}`
      + `<div class="card-item__body">${body}`
      + `${foot ? `<div class="card-item__footer">${foot}</div>` : ''}</div></article></div>`;
  }).get();
  const foot = $d.find('.card-deck-footer a.btn');
  return `<section class="deck deck--cards ${mods.map((m) => `deck--${m}`).join(' ')}">\n`
    + `${sibHead($d.find('.card-deck-header'),
        'deck__head')}<div class="deck__grid">\n${cells.join('\n')}\n</div>`
    + `${foot.length ? `\n<div class="deck__foot">${btn(foot[0])}</div>` : ''}\n</section>`;
}
// quotes whose portrait sits inside the copy (no media column): the inline-quote variant
function sibQuotes(el) {
  const $g = $(el);
  const cards = $g.find('.card-group-body .card');
  if (cards.toArray().every((c) => $(c).find('.card-media img').length))
      return dropEmptyHead(quotes(el));
  const sp = lgSpan(cards.first().parent());
  const gray = cards.first().hasClass('card--color-block') ? ' quotes--gray' : '';
  const items = cards.map((_, c) => `<figure class="quote quote--inline"><div class="quote__text">`
    + `${cardBody($(c)).body}</div></figure>`).get();
  return `<section class="quotes quotes--inline quotes--cols-${Math.round(12 / sp)}${gray}">`
    + `${sibHead($g.find('.card-group-header'),
        'quotes__head')}<div class="quotes__grid">\n${items.join('\n')}`
    + '\n</div></section>';
}
// FAQ: the question keeps the source's heading level; a list without a title has none
function sibFaq(el) {
  const $f = $(el);
  const items = $f.find('.accordion-item').map((_, it) => {
    const id = `faq-${faqN++}`;
    const h = $(it).find('.accordion-heading').first();
    const tag = /^h[1-6]$/.test(h[0]?.tagName || '') ? h[0].tagName : 'h3';
    const panelEl = $(it).find('.accordion-panel').first();
    const cc = panelEl.find('.contentCopy').first();
    const panel = cc.length ? copy(cc) : `<div class="copy">\n${panelEl.children().map((__, c) =>
        blockHtml(c))
      .get().join('\n')}\n</div>`;
    return `<div class="faq__item"><${tag} class="faq__heading"${attr(h, 'aria-label')}><button `
      + `class="faq__trigger" type="button" id="${id}-t" aria-expanded="false" `
      + `aria-controls="${id}"><span `
      + `class="faq__title">${txt($(it).find('.accordion-title'))}`
      + `<span class="faq__icon" aria-hidden="true">`
      + `</span></span></button></${tag}><div class="faq__panel" id="${id}" role="region" `
      + `aria-labelledby="${id}-t" hidden>${panel}</div></div>`;
  }).get();
  const h2 = $f.children('h2, h3').first();
  return `<section class="faq">${h2.length && T(h2.text()) ?
      `<${h2[0].tagName}>${txt(h2)}</${h2[0].tagName}>`
    : ''}<div class="faq__list">\n${items.join('\n')}\n</div></section>`;
}
// a boxed video card whose title keeps its source level (h2 or h3)
function sibVideoCard(el) {
  const $c = $(el);
  const h = $c.find('.card-content').find('h2, h3, h4').first();
  const tag = h[0]?.tagName || 'h3';
  return `<div class="media-card media-card--boxed"><div class="media-card__card">`
    + `<div class="media-card__media">`
    + `${video($c.find('.ytplaceholder'))}</div>`
    + `<div class="media-card__body"><${tag}>${txt(h)}</${tag}>`
    + `${$c.find('.card-text').children().map((_, k) =>
        blockHtml(k)).get().join('\n')}</div></div></div>`;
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
  return `<div class="${cls.join(' ')}">${img.length ?
      `<div class="feature__media">${imgTag(img[0])}</div>`
    : ''}<div class="feature__body">${body}${foot ? `\n${foot}` : ''}</div></div>`;
}
// program list table: level header, program rows, indented concentration rows (links keep
//  aria-label)
function programs(el) {
  const t = $(el).find('table').first();
  const cap = t.find('caption').first();
  const rows = t.find('tbody tr').map((_, tr) => {
    const td = $(tr).children('td').first();
    const kind = td.hasClass('program-concentration') ? 'conc' : 'name';
    return `<tr class="programs__${kind}"><td>${richKids(td)}</td></tr>`;
  }).get();
  return `<div class="programs"><table class="programs__table">${cap.length
    ? `<caption class="sr-only">${txt(cap)}</caption>` :
        ''}<thead><tr><th>${txt(t.find('thead th').first())}`
    + `</th></tr></thead><tbody>\n${rows.join('\n')}\n</tbody></table></div>`;
}
// the /program-finder tool (dynamic-features f-program-finder: client-only): filter groups as
//  authored,
// the results table verbatim; each row carries its locations / levels / categories from the page's
//  own
// program data so the client filter needs no service
function pfTool(el, blob) {
  const $w = $(el);
  const byUrl = new Map();
  for (const e of blob) {
    for (const k of ['OnlinePage', 'CampusPage', 'DegreesPage']) {
      const u = e.ExperienceAchievement?.[k]?.URL;
      if (!u) continue;
      if (!byUrl.has(u)) byUrl.set(u, []);
      byUrl.get(u).push(e);
    }
  }
  const btnOf = (g, cls) => `<button type="button" class="btn btn-primary btn-block ${cls}">`
    + `${txt($w.find(g).first().find('button'))}</button>`;
  const groups = $w.find('.pf-filters .accordion-item').map((gi, it) => {
    const id = `pf-group-${gi}`;
    const checks = $(it).find('.custom-checkbox').map((_, c) => {
      const inp = $(c).find('input');
      return `<div class="pf-check"><input type="checkbox" id="${esc(inp.attr('id'))}" name="`
        + `${esc(inp.attr('name'))}" value="${esc(inp.attr('value'))}">`
        + `<label for="${esc(inp.attr('id'))}">`
        + `${txt($(c).find('label'))}</label></div>`;
    }).get().join('\n');
    const h = $(it).find('.accordion-heading').first();
    return `<div class="pf-group"><${h[0].tagName} class="pf-group__heading"><button type="button" `
      + `class="pf-group__trigger" id="${id}-t" aria-expanded="true" aria-controls="${id}">`
      + `<span class="pf-group__title">${txt($(it).find('.accordion-title'))}`
      + `<span class="pf-group__icon" `
      + 'aria-hidden="true"></span></span>'
      + `</button></${h[0].tagName}><div class="pf-group__panel" id="${id}" role="region" `
      + `aria-labelledby="${id}-t"><fieldset>`
      + `<legend class="sr-only">${txt($(it).find('legend').first())}`
      + `</legend>\n${checks}\n</fieldset></div></div>`;
  }).get().join('\n');
  const t = $w.find('table.program-finder-results-table').first();
  const ths = t.find('thead th').map((_, th) => `<th${attr(th,
      'colspan')}>${txt(th)}</th>`).get().join(' ');
  const bodies = t.find('tbody').map((_, tb) => `<tbody>${$(tb).find('tr').map((__, tr) => {
    const tds = $(tr).children('td');
    const kind = tds.first().hasClass('program-concentration') ? 'conc' : 'name';
    const hits = tds.find('a').map((___, a) => byUrl.get($(a).attr('href')) || []).get();
    const set = (f) => [...new Set(hits.map(f).filter(Boolean))].join(' ');
    const data = ` data-locs="${esc(set((e) => e.Location?.Value))}" data-levels="`
      + `${esc(set((e) => e.ProgramGroup?.Value))}" data-cats="${esc(set((e) =>
          e.Category?.Value))}"`;
    const cells = tds.map((___, td) => `<td>${$(td).find('a').map((____, a) => `<a href="`
      + `${esc($(a).attr('href'))}"${attr(a,
          'aria-label')}>${txt(a)}</a>`).get().join('')}</td>`).get().join(' ');
    return `<tr class="pf-results__${kind}"${data}>${cells}</tr>`;
  }).get().join('\n')}</tbody>`).get().join('\n');
  return `<div class="pf-tool"><div class="pf-tool__filters">`
    + `<form class="pf-filters" data-client-only>\n`
    + `${btnOf('.pf-filters-reset', 'pf-filters__reset')}\n${groups}\n`
    + `${btnOf('.pf-filters-submit', 'pf-filters__submit')}\n${btnOf('.pf-filters-reset',
        'pf-filters__reset')}\n`
    + '</form></div><div class="pf-tool__results">'
    + '<table class="pf-results"><caption class="sr-only">'
    + `${txt(t.find('caption'))}</caption><thead><tr>${ths}</tr></thead>\n${bodies}`
    + `\n</table></div></div>`;
}
// content column dispatch (recurses through bare wrapper divs)
// term-start alert (static's module) with the source's CTA at the row end (ai-training-course)
function sibTermStart($c) {
  const img = $c.find('.termStartImg img').first();
  const items = $c.find('.termStartItem').map((_, it) => {
    const date = $(it).find('.termStartDate');
    const label = T($(it).clone().children('.termStartDate').remove().end().text());
    return `<span class="term-start__item">${esc(label)} <strong>${txt(date)}</strong></span>`;
  }).get();
  const a = $c.find('.termStartCTA a.btn').first();
  return `<div class="term-start">${img.length ? imgTag(img[0], 'term-start__icon') : ''}`
    + `<p class="term-start__dates">${items.join(' ')}</p>`
    + `${a.length ? `<div class="term-start__cta">${btn(a)}</div>` : ''}</div>`;
}
function sibModule(c, blob) {
  const $c = $(c);
  const out2 = [];
  if (c.type !== 'tag' || ['script', 'style', 'noscript'].includes(c.tagName)) return out2;
  if (c.tagName === 'nav') {
    out2.push(`<nav class="breadcrumb" aria-label="${esc($c.attr('aria-label'))}"><ol>${$c.find('a')
      .map((__, a) => `<li><a href="${esc($(a).attr('href'))}"${attr(a,
          'aria-label')}>${txt(a)}</a></li>`)
      .get().join('')}</ol></nav>`);
  } else if ($c.hasClass('masthead')) out2.push(sibMasthead($c));
  else if ($c.hasClass('termStart')) out2.push(sibTermStart($c));
  else if (/^h[1-6]$/.test(c.tagName)) out2.push(`<div class="copy">\n${blockHtml(c)}\n</div>`);
  else if ($c.hasClass('contentCopy')) out2.push(copy(c, $c.hasClass('contentCopyGray') ?
      ' copy--gray' : ''));
  else if ($c.hasClass('card-deck')) out2.push(sibDeck(c));
  else if ($c.hasClass('card-group-gray')) out2.push(sibQuotes(c));
  else if ($c.hasClass('carousel-container')) out2.push(expect(c));
  else if ($c.find('.accordion').length && !$c.find('.pf-filters').length &&
      $c.hasClass('pb-spacing-2')) {
    out2.push(sibFaq(c));
  } else if ($c.hasClass('card') && $c.find('.ytplaceholder').length) out2.push(sibVideoCard(c));
  else if ($c.hasClass('card')) out2.push(sibFeature(c));
  else if ($c.hasClass('program-list')) out2.push(programs(c));
  else if ($c.find('.pf-filters').length) out2.push(pfTool(c, blob));
  else if (!$c.children().length && /^\s*\[\{/.test($c.text())) return out2;
      // the finder's data blob
  else if ($c.children().not('script, style').length) $c.children().each((_, k) =>
      out2.push(...sibModule(k, blob)));
  else if (T($c.clone().find('script, style').remove().end().text())) {
    console.error('unhandled block', c.tagName, $c.attr('class'));
  }
  return out2;
}
function sibFinder($c) {
  const form = $c.find('form.pf-widget');
  const selects = form.find('.form-group').filter((_, g) => $(g).find('select').length).map((_,
      g) => {
    const s = $(g).find('select'); const l = $(g).find('label');
    return `<div class="finder__field"><label class="sr-only" for="${esc(s.attr('id'))}">`
      + `${txt(l)}</label>`
      + `<select class="finder__select" id="${esc(s.attr('id'))}" name="${esc(s.attr('name') ||
          s.attr('id'))}">`
      + `${s.find('option').map((__, o) => `<option value="${esc($(o).attr('value') || '')}"`
        + `${$(o).is('[selected]') ? ' selected' :
            ''}>${txt(o)}</option>`).get().join('')}</select></div>`;
  }).get().join('\n');
  const h = $c.find('.card-header').first();
  const ht = /^h[1-6]$/.test(h[0]?.tagName || '') ? h[0].tagName : 'h2';
  return `<section class="finder"><${ht} class="finder__title">${txt(h)}</${ht}>`
    + `<div class="finder__body">`
    + `<form class="finder__form">\n${selects}\n<div class="finder__field finder__field--cta">`
    + `${btn(form.find('a.btn')[0], ' btn-block')}</div>\n</form></div></section>`;
}
function sibContact($c) {
  const addr = $c.find('address');
  const h = $c.find('.card-group-header').find('h2, h3').first();
  const ht = h[0]?.tagName || 'h2';
  return `<section class="contact"><div class="contact__head"><${ht}>${txt(h)}`
    + `</${ht}></div><div class="contact__body"><address>`
    + `${addr.children('div').map((__, d) => `<div${$(d).hasClass('font-weight-bold') ?
        ' class="contact__label"'
      : ''}>${richKids(d)}</div>`).get().join('')}</address></div></section>`;
}
// aside testimonial (a one-slide carousel): portrait, who, quote
function asideQuote($c) {
  const tm = $c.find('.carousel-slide').first().find('.testimonial');
  const img = tm.find('img').first();
  const who = tm.children('div').first().children('span')
    .map((i, s) => `<span${i === 0 ? ' class="aside-quote__author"' :
        ''}>${txt(s)}</span>`).get().join('<br>');
  const h = $c.children('h2, h3').first();
  const slide = $c.find('.carousel-slide').first();
  return `<section class="aside-quote"${attr($c, 'aria-label')}>${h.length ? `<h2>${txt(h)}</h2>` :
      ''}`
    + `<figure class="quote" role="group"${attr(slide, 'aria-label')}>`
    + `<div class="quote__media">${imgTag(img[0])}</div>`
    + `<div class="quote__text"><p class="aside-quote__who">`
    + `${who}</p><blockquote><p>${txt(tm.find('blockquote'))}</p></blockquote>`
    + `</div></figure></section>`;
}
function relatedLinks($c) {
  return `<section class="related-links"><h2>${txt($c.find('.card-header').first())}</h2>`
    + `<ul>${$c.find('li a')
    .map((_, a) => `<li><a href="${esc($(a).attr('href'))}"${attr(a,
        'aria-label')}>${txt(a)}</a></li>`)
    .get().join('')}</ul></section>`;
}
// sidebar inquiry form (dynamic-features f-request-info: UI rebuilt, submission held): the visible
// controls in order, labels and options verbatim; hidden tracking inputs and data blobs dropped
function inquiry($c) {
  const form = $c.find('form').first().clone();
  form.find('input[type=hidden], script, style, span.error').remove();
  // conditional fields and the form's option data stay, hidden as on the source
  form.find('[style*="display: none"], [style*="display:none"]').attr('hidden', '');
  const KEEP = new Set(['id', 'name', 'type', 'for', 'value', 'href', 'hidden', 'aria-label',
      'aria-describedby',
    'placeholder', 'autocomplete', 'maxlength', 'required']);
  form.find('*').each((_, e) => {
    const cls = $(e).attr('class') || '';
    for (const a of Object.keys(e.attribs || {})) if (!KEEP.has(a)) $(e).removeAttr(a);
    if (/form-group/.test(cls)) $(e).addClass('inquiry__field');
    if (/\bsr-only\b/.test(cls)) $(e).addClass('sr-only');
    if (/\bbtn\b/.test(cls)) $(e).addClass('btn btn-primary btn-block');
  });
  const h = $c.find('.card-header').first();
  return `<section class="inquiry"><h2 class="inquiry__title">${txt(h)}</h2>`
    + `<div class="inquiry__body">`
    + `<form class="inquiry__form" novalidate data-endpoint="pending">`
    + `${form.html().replace(/>\s+</g, '> <')}`
    + '</form></div></section>';
}
function sibAside(aside) {
  const parts2 = [];
  aside.children().each((_, c) => {
    const $c = $(c);
    if (c.type !== 'tag' || c.tagName === 'script') return;
    if ($c.find('form.pf-widget').length) parts2.push(sibFinder($c));
    else if ($c.find('address').length) parts2.push(sibContact($c));
    else if ($c.hasClass('carousel-container')) parts2.push(asideQuote($c));
    else if ($c.hasClass('related-links')) parts2.push(relatedLinks($c));
    else if ($c.find('form').length) parts2.push(inquiry($c));
    else if (T($c.text())) console.error('unhandled aside module', c.tagName, $c.attr('class'));
  });
  return parts2;
}
function sibMain() {
  const main = $('main').first();
  let col = main.find('.col-lg-9 > .row > .col-12').first();
  const full = !col.length;
  if (full) col = main.find('.container > .row > .col-12').first();
  const blobEl = col.children('div').filter((_, d) => !$(d).children().length &&
      /^\s*\[\{/.test($(d).text()));
  const blob = blobEl.length ? JSON.parse(blobEl.first().text()) : [];
  const parts2 = [];
  // a breadcrumb authored above both columns (its own row) leads the content column, marked wide
  const crumb = col.children('nav').length ? null : main.find('nav[aria-label=Breadcrumb]').first();
  if (crumb && crumb.length) parts2.push(sibModule(crumb[0], blob)[0].replace('"breadcrumb"',
      '"breadcrumb breadcrumb--wide"'));
  col.children().each((_, c) => parts2.push(...sibModule(c, blob)));
  const aside = main.find('aside').first();
  const asideParts = aside.length ? sibAside(aside) : [];
  return `<main id="main-content" class="listing${full ? ' listing--full' : ''}" tabindex="-1">
<div class="container"><div class="listing__layout">
<div class="listing__content">
${parts2.join('\n')}
</div>
${asideParts.length ? `<aside class="listing__aside">\n${asideParts.join('\n')}\n</aside>\n` :
    ''}</div></div>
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
${SIBLING ? `<link rel="stylesheet" href="${ARCH}.css">
<link rel="stylesheet" href="listing-siblings.css">` : `<link rel="stylesheet" href="${SLUG}.css">`}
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
const parts = [];
col.children().each((_, c) => {
  const $c = $(c);
  if (c.tagName === 'nav') {
    parts.push(`<nav class="breadcrumb" aria-label="${esc($c.attr('aria-label'))}"><ol>${$c.find('a').map((__, a) => `<li><a href="${esc($(a).attr('href'))}"${attr(a, 'aria-label')}>${txt(a)}</a></li>`).get().join('')}</ol></nav>`);
  } else if ($c.hasClass('masthead')) {
    const img = $c.find('img').first();
    parts.push(`<div class="hero-box"><img class="hero-box__image" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" width="890" height="340">
<div class="hero-box__overlay"><div class="hero-box__content"><h1><span class="hero-box__title">${txt($c.find('h1 .main'))}</span></h1><div class="hero-box__ctas">${$c.find('.overlay a.btn').map((__, a) => btn(a)).get().join(' ')}</div></div></div></div>`);
  } else if ($c.hasClass('contentCopy')) {
    parts.push(copy(c, $c.hasClass('contentCopyGray') ? ' copy--gray' : ''));
  } else if ($c.hasClass('card-deck')) {
    parts.push(deck(c));
  } else if ($c.hasClass('card-group-gray')) {
    parts.push(quotes(c));
  } else if ($c.hasClass('carousel-container')) {
    parts.push(expect(c));
  } else if ($c.hasClass('pb-spacing-2') && $c.find('.accordion').length) {
    parts.push(faq(c));
  } else if ($c.hasClass('card') && $c.find('.ytplaceholder').length) {
    parts.push(videoCard(c));
  } else if ($c.hasClass('card-minimal')) {
    parts.push(feature(c));
  } else {
    if (c.tagName !== 'script' && $c.children().not('script').length) console.error('unhandled block', c.tagName, $c.attr('class'));
  }
});

// aside: program finder + contact
const aside = main.find('aside').first();
const form = aside.find('form.pf-widget');
const selects = form.find('.form-group').filter((_, g) => $(g).find('select').length).map((_, g) => {
  const s = $(g).find('select'); const l = $(g).find('label');
  return `<div class="finder__field"><label class="sr-only" for="${esc(s.attr('id'))}">${txt(l)}</label><select class="finder__select" id="${esc(s.attr('id'))}" name="${esc(s.attr('name') || s.attr('id'))}">${s.find('option').map((__, o) => `<option value="${esc($(o).attr('value') || '')}"${$(o).is('[selected]') ? ' selected' : ''}>${txt(o)}</option>`).get().join('')}</select></div>`;
}).get().join('\n');
const addr = aside.find('address');
const asideHtml = `<aside class="listing__aside">
<section class="finder"><h2 class="finder__title">${txt(aside.find('.card-header').first())}</h2><div class="finder__body"><form class="finder__form">
${selects}
<div class="finder__field finder__field--cta">${btn(form.find('a.btn')[0], ' btn-block')}</div>
</form></div></section>
<section class="contact"><div class="contact__head"><h2>${txt(aside.find('.card-group-header h2'))}</h2></div><div class="contact__body"><address>${addr.children('div').map((__, d) => `<div${$(d).hasClass('font-weight-bold') ? ' class="contact__label"' : ''}>${richKids(d)}</div>`).get().join('')}</address></div></section>
</aside>`;

w(`<main id="main-content" class="listing" tabindex="-1">
<div class="container"><div class="listing__layout">
<div class="listing__content">
${parts.join('\n')}
</div>
${asideHtml}
</div></div>
</main>`);
}
w(home.slice(fs0, fe + 1).join('\n'));
w(`<script src="site.js" defer></script>
<script src="listing.js" defer></script>${SIBLING ?
    '\n<script src="listing-siblings.js" defer></script>' : ''}
</body>
</html>`);
writeFileSync(OUTFILE, out.join('\n'));
console.log(`wrote ${OUTFILE} (${out.join('\n').length} chars)`);
