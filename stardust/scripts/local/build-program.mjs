// Builds stardust/prototypes/<slug>-proposed.html for the `program` archetype from the captured page: clean
// re-authored markup, every string, href and alt taken verbatim from the capture (no rewording, no DOM copy).
// The header and footer are the gated canon chrome, taken from the home prototype unchanged.
// usage: node stardust/scripts/local/build-program.mjs [slug]
// Siblings (any slug but the archetype): the same structural clone, written as the migrate ENCODER INPUT
// stardust/prototypes/<slug>-sibling.html (never a gated prototype), styled by the archetype's css plus
// program-siblings.css (modules the archetype does not carry: icon-card decks, centred copy rows).
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const SLUG = process.argv[2] || 'online-degrees-bachelors-bs-in-business-administration';
const CAP = 'stardust/current';
const HARVEST = `${CAP}/assets/harvest/${SLUG}`;
const OUT = 'stardust/prototypes';
const ARCH = 'online-degrees-bachelors-bs-in-business-administration';
const SIBLING = SLUG !== ARCH;
const OUTFILE = SIBLING ? `${OUT}/${SLUG}-sibling.html` : `${OUT}/${SLUG}-proposed.html`;
const $ = cheerio.load(readFileSync(`${CAP}/pages/${SLUG}.html`, 'utf8'));
const manifest = JSON.parse(readFileSync(`${HARVEST}/manifest.json`, 'utf8'));
const svgs = JSON.parse(readFileSync(`${HARVEST}/svgs.json`, 'utf8'));
const byPath = {};
for (const [u, v] of Object.entries(manifest)) {
  try { const p = new URL(u); byPath[p.hostname + p.pathname] = v; } catch { /* skip */ }
}
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
const extra = { 'i.ytimg.com/vi/O03iCa9IYes/maxresdefault.jpg': 'media/maxresdefault-O03iCa9IYes.jpg' };
function media(src) {
  if (!src) return '';
  let u; try { u = new URL(src, 'https://www.snhu.edu/'); } catch { return src; }
  const key = u.hostname + u.pathname;
  const file = byPath[key]?.file || extra[key];
  if (!file) { console.error('no media for', src); return u.href; }
  const name = path.basename(file);
  const dst = `${OUT}/assets/media/${name}`;
  if (!existsSync(dst)) copyFileSync(`${HARVEST}/${file}`, dst);
  return `assets/media/${name}`;
}
const attr = (el, a) => { const v = $(el).attr(a); return v ? ` ${a}="${esc(v)}"` : ''; };

// inline content: a, strong, b, em, i, sup, br, small, img kept; spans unwrapped; attributes stripped but href/title
function inline(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  const inner = (node.children || []).map(inline).join('');
  if (tag === 'br') return '<br>';
  if (tag === 'img') return imgTag(node);
  if (tag === 'svg' || tag === 'script' || tag === 'style') return '';
  if (tag === 'a') return `<a href="${esc($(node).attr('href') || '')}"${attr(node, 'title')}>${inner}</a>`;
  if (['strong', 'b', 'em', 'i', 'sup', 'small'].includes(tag)) return `<${tag}>${inner}</${tag}>`;
  if (tag === 'span' && $(node).hasClass('text-goldenyellow')) return `<span class="term-date">${inner.trim()}</span>`;
  return inner;
}
const inl = (el) => (el.children || []).map(inline).join('').replace(/[ \t\n\r\f]+/g, ' ').replace(/^ | $/g, '');
function imgTag(node) {
  const cls = ($(node).attr('class') || '').split(/\s+/).filter((c) => /^align-(left|right)$/.test(c));
  return `<img${cls.length ? ` class="${cls.join(' ')}"` : ''} src="${media($(node).attr('src'))}" alt="${esc($(node).attr('alt') || '')}" loading="lazy">`;
}
function video(el, extraCls = '') {
  const img = $(el).find('img.ytcover');
  const fr = $(el).find('iframe');
  const src = (fr.attr('src') || '').replace(/[?&](enablejsapi|origin|widgetid|forigin|aoriginsup|vf|gporigin|aohistory|embedsShowRelatedInfo|width|height)=[^&]*/g, '');
  const embed = src.split('?')[0] + '?rel=0';
  return `<div class="video${extraCls}" data-embed="${esc(embed)}"><img class="video__cover" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" loading="lazy"><iframe src="${esc(embed)}" title="${esc(fr.attr('title') || img.attr('alt') || '')}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
}
// block flow of a content container
function flow(el) {
  if (!el || el.tagName === 'script' || (el[0] && el[0].tagName === 'script')) return '';
  const parts = [];
  $(el).contents().each((_, n) => {
    if (n.type !== 'tag') { if (n.type === 'text' && T(n.data)) parts.push(`<p>${esc(T(n.data))}</p>`); return; }
    const tag = n.tagName; const $n = $(n);
    if (['script', 'style', 'svg', 'noscript'].includes(tag)) return;
    if (tag === 'p') { const h = inl(n); if (h) parts.push(`<p>${h}</p>`); return; }
    if (/^h[2-6]$/.test(tag)) { parts.push(`<${tag}>${inl(n)}</${tag}>`); return; }
    if (tag === 'ul' || tag === 'ol') {
      const cls = $n.hasClass('circle--check') ? ' class="checklist"' : '';
      parts.push(`<${tag}${cls}>${$n.children('li').map((__, li) => `<li>${inl(li)}</li>`).get().join('')}</${tag}>`);
      return;
    }
    if (tag === 'img') { parts.push(imgTag(n)); return; }
    if (tag === 'small') { parts.push(`<p class="note">${inl(n.children.find((c) => c.tagName === 'p') || n)}</p>`); return; }
    if ($n.hasClass('stacked-uls')) { parts.push(`<div class="checklist-cols">${flow(n)}</div>`); return; }
    if ($n.hasClass('ytplaceholder')) { parts.push(video(n)); return; }
    if ($n.hasClass('container') && $n.find('a.btn').length && !$n.find('p').length) {
      parts.push(`<div class="cta-row">${$n.find('a.btn').map((__, a) => btn(a)).get().join('')}</div>`);
      return;
    }
    parts.push(flow(n));
  });
  return parts.join('\n');
}
function btn(a, extraCls = '') {
  const c = $(a).attr('class') || '';
  const kind = /btn-outline-primary/.test(c) ? 'btn-outline-primary' : /btn-cta/.test(c) ? 'btn-cta' : 'btn-primary';
  return `<a class="btn ${kind}${extraCls}" href="${esc($(a).attr('href'))}"${attr(a, 'title')}>${txt(a)}</a>`;
}
let accN = 0;
function accordion(root, cls = '') {
  const items = [];
  $(root).find('.accordion-trigger').each((_, t) => {
    const id = `acc-${accN++}`;
    const panel = $(t).next('.accordion-panel');
    items.push(`<button class="accordion__trigger" type="button" aria-expanded="false" aria-controls="${id}" id="${id}-t">${txt(t)}</button><div class="accordion__panel" id="${id}" role="region" aria-labelledby="${id}-t"><div class="accordion__inner"><div class="accordion__content">${flow(panel.find('.ease-in-out').first())}</div></div></div>`);
  });
  return `<div class="accordion${cls}">${items.join('\n')}</div>`;
}
function courses(root) {
  const items = [];
  $(root).find('.course-accordion-item').each((_, it) => {
    const trig = $(it).children('[role=button]').first();
    const code = trig.find('.course-detail');
    const label = T(code.find('.course-id-label').text());
    const codeText = T(code.text()).replace(label, '').trim();
    const name = T(trig.clone().children().remove().end().text());
    const det = $(it).find('.course-details');
    const head = `<span class="course__code"><span class="course__label">${esc(label)} </span>${esc(codeText)}</span> ${esc(name)}`;
    if (!det.length) { items.push(`<div class="accordion__trigger course__trigger course__trigger--static">${head}</div>`); return; }
    const id = `acc-${accN++}`;
    items.push(`<button class="accordion__trigger course__trigger" type="button" aria-expanded="false" aria-controls="${id}" id="${id}-t">${head}</button><div class="accordion__panel" id="${id}" role="region" aria-labelledby="${id}-t"><div class="accordion__inner"><div class="accordion__content"><p>${txt(det.find('.course-description'))}</p></div></div></div>`);
  });
  return `<div class="accordion courses">${items.join('\n')}</div>`;
}
let tabN = 0;
function vtabs(wrap) {
  const g = `vt${tabN++}`;
  const tabs = $(wrap).find('a.vertical-tabs-tab');
  const nav = tabs.map((i, a) => `<a class="vtabs__tab" role="tab" tabindex="0" id="${g}-tab-${i}" aria-selected="${i === 0}" aria-controls="${g}-pane-${i}">${txt(a)}</a>`).get().join('');
  const panes = [];
  $(wrap).find('.vertical-tabs-pane').each((i, p) => {
    const btnEl = $(p).prev('.vertical-tabs-button');
    const body = [];
    $(p).children().each((__, c) => {
      if ($(c).find('.course-accordion').length) {
        $(c).children().each((___, cc) => {
          if (cc.tagName === 'script') return;
          if ($(cc).hasClass('course-accordion')) body.push(courses(cc));
          else if (/^h[3-6]$/.test(cc.tagName)) body.push(`<${cc.tagName}>${inl(cc)}</${cc.tagName}>`);
          else body.push(flow(cc));
        });
      } else body.push(flow(c));
    });
    panes.push(`<button class="vtabs__button" type="button" aria-expanded="${i === 0}" aria-controls="${g}-pane-${i}">${txt(btnEl)}</button><div class="vtabs__pane" id="${g}-pane-${i}" role="tabpanel" aria-labelledby="${g}-tab-${i}"${i === 0 ? '' : ' hidden'}>${body.join('\n')}</div>`);
  });
  return `<div class="vtabs"><div class="vtabs__nav" role="tablist" aria-label="${esc($(wrap).find('nav.vertical-tabs-navlist').attr('aria-label') || '')}">${nav}</div><div class="vtabs__panes">${panes.join('\n')}</div></div>`;
}
// the two-span section heading (kicker + title)
function eyebrow(h2) {
  const spans = $(h2).children('span');
  return `<h2 class="eyebrow"${attr(h2, 'id')}><span class="eyebrow__kicker">${txt(spans.eq(0))}</span><span class="eyebrow__title">${txt(spans.eq(1))}</span></h2>`;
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
<link rel="stylesheet" href="index.css">
<link rel="stylesheet" href="${ARCH}.css">${SIBLING ? '\n<link rel="stylesheet" href="program-siblings.css">' : ''}
</head>
<body>`);
// gated canon header, verbatim from the home prototype
const home = readFileSync(`${OUT}/index-proposed.html`, 'utf8').split('\n');
const hs = home.findIndex((l) => l.startsWith('<header')); const he = home.findIndex((l) => l.startsWith('</header>'));
const fs0 = home.findIndex((l) => l.startsWith('<footer')); const fe = home.findIndex((l) => l.startsWith('</footer>'));
w(home.slice(hs, he + 1).join('\n'));

const main = $('main').first();
const blocks = main.children('div, nav');
w('<main id="main-content" class="program" tabindex="-1">');
// 1 title
const b0 = blocks.eq(0);
const h1 = b0.find('h1');
w(`<section class="page-title"><div class="container">
<nav aria-label="Breadcrumb"><ol class="breadcrumb">${b0.find('.breadcrumb a').map((_, a) => `<li><a href="${esc($(a).attr('href'))}"${attr(a, 'aria-label')}>${txt(a)}</a></li>`).get().join('')}</ol></nav>
<h1><span class="page-title__main">${txt(h1.find('span').eq(0))}</span> <span class="page-title__sub">${txt(h1.find('span').eq(1))}</span></h1>
</div></section>`);
// 2 masthead
const mh = main.find('.masthead-minimal');
const mimg = mh.find('img.masthead-image');
w(`<section class="masthead"><img class="masthead__image" src="${media(mimg.attr('src'))}" alt="${esc(mimg.attr('alt'))}" width="1920" height="803">
<div class="container"><div class="program-info">
${mh.find('.program-info-comp > p').map((_, p) => `<p><span>${txt($(p).find('span').eq(0))}</span> <span class="program-info__value">${txt($(p).find('span').eq(1))}</span></p>`).get().join('\n')}
<div class="program-info__ctas">${mh.find('.program-info__ctas a').map((_, a) => btn(a, ' btn-block')).get().join('')}</div>
</div></div></section>`);
// 3 in-page navigation
w(`<nav class="inner-nav" id="innerNavbar" aria-label="On this page"><div class="container"><ul class="inner-nav__list">${main.find('#innerNav a').map((_, a) => `<li><a class="inner-nav__link" href="${esc($(a).attr('href'))}">${txt(a)}</a></li>`).get().join('')}</ul></div></nav>`);

const sections = blocks.slice(3);
const bgOf = (b) => ($(b).hasClass('bg-gray') ? ' section--gray' : $(b).hasClass('bg-inkblue') ? ' section--ink' : $(b).hasClass('bg-paleblue') ? ' section--pale' : $(b).hasClass('bg-gentlegrey') ? ' section--gentle' : '');
sections.each((si, b) => {
  const rows = $(b).find('> .container > .row');
  const parts = [];
  rows.each((ri, row) => {
    const $r = $(row);
    const cols = $r.children('[class*=col-]');
    if ($r.find('.vertical-tabs-wrapper').length) { parts.push(vtabs($r.find('.vertical-tabs-wrapper'))); return; }
    if ($r.find('.masthead-minimal').length) return;
    if ($r.find('.testimonials-group-wrap').length) { parts.push(testimonials($r)); return; }
    if ($r.find('.carousel-container').length) { parts.push(carousel($r.find('.carousel-container'))); return; }
    if ($r.find('.related-links').length) {
      const rl = $r.find('.related-links');
      parts.push(`<div class="related-links"><h2>${txt(rl.find('h2'))}</h2><ul>${rl.find('li a').map((_, a) => `<li><a href="${esc($(a).attr('href'))}">${txt(a)}</a></li>`).get().join('')}</ul></div>`);
      return;
    }
    if ($r.find('.related-articles').length) { parts.push(articles($r.find('.related-articles'))); return; }
    parts.push(rowLayout($r, cols, si));
  });
  w(`<section class="section${bgOf(b)}"><div class="container">\n${parts.join('\n')}\n</div></section>`);
});

function colContent(col) {
  const out2 = [];
  $(col).find('h2').filter((_, h) => $(h).children('span').length === 2 && $(h).children('span').eq(0).hasClass('d-block')).each((_, h) => { $(h).attr('data-eyebrow', '1'); });
  const walk = (el) => {
    $(el).contents().each((_, c) => {
      // a bare text run authored between blocks (visible on the source) is its own paragraph
      if (c.type === 'text') { if (T(c.data)) out2.push(`<p>${esc(T(c.data))}</p>`); return; }
      if (c.type !== 'tag') return;
      const $c = $(c);
      if (c.tagName === 'h2' && $c.attr('data-eyebrow')) { out2.push(eyebrow(c)); return; }
      if ($c.hasClass('row') && $c.children('[class*=col-]').length > 1) { out2.push(rowLayout($c, $c.children('[class*=col-]'))); return; }
      if ($c.hasClass('card-media')) { out2.push(video($c.find('.ytplaceholder'), $c.find('.yt-short').length ? ' video--short' : '')); return; }
      if ($c.children('.accordion-trigger').length || $c.find('> div > .accordion-trigger').length) { out2.push(accordion(c)); return; }
      if ($c.hasClass('card-deck') && !$c.find('.card-deck-header').length) { out2.push(iconCards($c)); return; }
      if ($c.hasClass('card-deck')) { out2.push(expect($c)); return; }
      if ($c.hasClass('course-costs')) { out2.push(costs($c)); return; }
      if ($c.hasClass('transfer-credits')) { out2.push(calculator($c)); return; }
      if ($c.hasClass('statistic')) { out2.push(stat($c)); return; }
      if ($c.hasClass('accreditation-logos')) { out2.push(`<div class="logos">${$c.find('img').map((__, i) => imgTag(i)).get().join('')}</div>`); return; }
      if ($c.hasClass('disclaimer')) { out2.push(`<div class="disclaimer"><small>${flow($c.find('small').first())}</small></div>`); return; }
      if (c.tagName === 'h2' && $c.find('br').length && $c.children('span').length === 2) { out2.push(`<h2 class="faq-title"><span class="faq-title__kicker">${txt($c.children('span').eq(0))}</span> <br> <span class="faq-title__title">${txt($c.children('span').eq(1))}</span></h2>`); return; }
      // a title-only section heading (one display-2 span, no kicker): its copy column sits 1rem down on the source
      if (SIBLING && c.tagName === 'h2' && $c.children().length === 1 && $c.children('span.display-2').length
        && !T($c.clone().children().remove().end().text())) { out2.push(`<h2 class="title-only"${attr(c, 'id')}>${txt($c.children('span'))}</h2>`); return; }
      if (['p', 'ul', 'ol', 'h2', 'h3', 'h4', 'h5', 'img', 'small'].includes(c.tagName) || $c.hasClass('stacked-uls') || $c.hasClass('ytplaceholder')) {
        const wrap = $('<div></div>').append($c.clone());
        const html = flow(wrap[0]);
        out2.push(c.tagName === 'h2' && $c.hasClass('display-3') ? html.replace('<h2>', '<h2 class="display-3">') : html);
        return;
      }
      if ($c.hasClass('container') && $c.find('a.btn').length && !$c.find('p').length) { out2.push(`<div class="cta-row">${$c.find('a.btn').map((__, a) => btn(a, $(a).hasClass('btn-block') ? ' btn-block' : '')).get().join('')}</div>`); return; }
      if ($c.hasClass('font-weight-bold') && $c.find('h3').length) { out2.push(`<h3>${inl($c.find('h3')[0])}</h3>`); return; }
      if ($c.hasClass('contentCopyGray')) { out2.push(`<div class="note-box">${flow(c)}</div>`); return; }
      if ($c.hasClass('contentCopy') && $c.hasClass('pt-spacing-1')) { out2.push('<div class="copy-pt">'); walk(c); out2.push('</div>'); return; }
      walk(c);
    });
  };
  walk(col);
  return out2.join('\n');
}
function rowLayout($r, cols, si) {
  const spans = cols.map((_, c) => { const m = ($(c).attr('class') || '').match(/col-lg-(\d+)/); return m ? +m[1] : 12; }).get();
  const cls = spans.join('-');
  const center = cols.first().hasClass('mx-auto') ? ' grid--center' : '';
  // copy authored centred on every block (inline text-align on the source) → the centred-copy variant
  const blocksIn = cols.find('p, h2, h3, h4, ul, ol');
  const centred = blocksIn.length && blocksIn.toArray().every((e) => /text-align:\s*center/.test($(e).attr('style') || '') || $(e).closest('.text-center').length) ? ' grid--text-center' : '';
  const inner = cols.map((i, c) => {
    const $c = $(c);
    const pt = $c.hasClass('pt-spacing-1') ? ($c.hasClass('pt-lg-0') ? ' grid__col--pt' : ' grid__col--pt-all') : '';
    let body = colContent(c);
    if ($c.hasClass('accreditation-logos')) body = `<div class="logos">${$c.find('img').map((_, im) => imgTag(im)).get().join('')}</div>`;
    else if ($c.hasClass('contentCopy') && $c.hasClass('pt-spacing-1')) body = `<div class="copy-pt">${body}</div>`;
    return `<div class="grid__col${pt.replace(' grid__col--pt-all', $c.hasClass('contentCopy') ? '' : ' grid__col--pt-all')}">${body}</div>`;
  }).get().join('\n');
  return `<div class="grid grid--${cls}${center}${centred}">${inner}</div>`;
}
function expect($c) {
  const cards = $c.find('.card-text');
  return `<div class="expect"><div class="expect__head"><h3>${txt($c.find('.card-deck-header h3'))}</h3></div><div class="expect__cards">${cards.map((i, ct) => {
    const label = T($(ct).find('h4 span').text());
    const svg = (svgs['1440'] || []).find((s) => s.cls === 'card-text' && s.label.includes(label));
    return `<div class="expect__item"><h4 class="expect__card">${svg ? svg.html.replace(/<svg/, '<svg aria-hidden="true"') : ''} <span>${esc(label)}</span></h4></div>`;
  }).get().join('')}</div></div>`;
}
// decorative icon cards (course pages): icon + titled heading (level kept) + centred copy, three across
// cards the source authored all in ONE column (the others empty) stay one row at every width: the
// source lays them side by side past the viewport below 992px (digital-marketing)
function iconCards($c) {
  const cols = $c.find('.card-deck-body').first().children('[class*=col-]');
  const filled = cols.filter((_, col) => $(col).find('.card-text').length > 0).length;
  const oneCol = cols.length > 1 && filled === 1 && $c.find('.card-text').length > 1;
  return `<div class="icon-cards${oneCol ? ' one-column' : ''}">${$c.find('.card-text').map((_, ct) => {
    const h = $(ct).children('h2, h3, h4').first();
    const tag = h.length ? h[0].tagName : 'h3';
    const svg = h.find('svg').first();
    const icon = svg.length ? $.html(svg).replace(/<svg/, '<svg aria-hidden="true"') : '';
    return `<div class="icon-card"><${tag} class="icon-card__title">${icon} <span>${txt(h.find('span').first())}</span></${tag}><div class="icon-card__text">${flow($(ct).children('div').first())}</div></div>`;
  }).get().join('')}</div>`;
}
function costs($c) {
  const heads = $c.find('.course-header-row .header-item').map((_, h) => `<span class="costs__head">${txt(h)}</span>`).get().join('');
  const sr = T($c.find('.course-header-row .sr-only').text());
  const rows = $c.find('.course-costs-item').map((i, it) => {
    const type = $(it).find('.student-type');
    const id = `cost-${i}`;
    const cells = $(it).find('.student-type-detail').children('div');
    const pairs = [];
    for (let k = 0; k < cells.length; k += 2) pairs.push(`<div class="costs__cell"><span class="costs__label">${txt(cells.eq(k))}</span> <span class="costs__value">${txt(cells.eq(k + 1))}</span></div>`);
    return `<div class="costs__row${i === 0 ? ' is-open' : ''}" role="row"><button class="costs__type" type="button" aria-expanded="${i === 0}" aria-controls="${id}">${txt(type)}</button><div class="costs__details" id="${id}">${pairs.join('')}</div></div>`;
  }).get().join('');
  return `<div class="costs" role="table"><div class="costs__header"><div class="costs__heads" role="row"><span class="sr-only">${esc(sr)}</span>${heads}</div></div><div class="costs__rows">${rows}</div></div>`;
}
function calculator($c) {
  const amounts = $c.find('[id^=credit-amount-]');
  const labels = $c.find('fieldset label');
  const legend = $c.find('fieldset legend');
  const descs = $c.find('[id^=credit-description-]');
  return `<div class="calc">
<h3 class="calc__title">${txt($c.find('h3'))}</h3>
${amounts.map((i, a) => `<span class="calc__amount" data-step="${i}"${i === 0 ? '' : ' hidden'}>${txt(a)}</span>`).get().join('')}
<fieldset class="calc__steps">${legend.length ? `<legend class="sr-only">${txt(legend)}</legend>` : ''}${labels.map((i, l) => `<div><input type="radio" name="calc" id="calc-${i}" data-i="${i}"${i === 0 ? ' checked' : ''}><label for="calc-${i}">${esc(T($(l).clone().children().remove().end().text()))} <span class="sr-only">${txt($(l).find('.sr-only'))}</span></label></div>`).get().join('')}</fieldset>
${descs.map((i, d) => `<div class="calc__desc" data-step="${i}"${i === 0 ? '' : ' hidden'}>${flow(d)}</div>`).get().join('\n')}
<div class="disclaimer calc__note"><small>${flow($c.find('.disclaimer small').first())}</small></div>
</div>`;
}
function stat($c) {
  const vals = $c.find('.stat-value');
  return `<div class="stats">${vals.map((i, v) => {
    const lab = $(v).next('.stat-label');
    return `<div class="stat"><div class="stat__value">${txt(v)}</div><div class="stat__label">${imgTag(lab.find('img')[0])}<div class="stat__text">${flow(lab.find('.stat-label--text'))}</div></div></div>`;
  }).get().join('')}</div>`;
}
function testimonials($r) {
  const g = $r.find('.testimonials-group-wrap');
  const thumbs = g.find('.testimonial-thumbnail');
  const det = g.find('.testimonial-detail');
  const tb = thumbs.map((i, t) => `<button class="testimonials__thumb${i === 0 ? ' is-active' : ''}" type="button" role="tab" aria-selected="${i === 0}" aria-controls="testimonial-${i}"${attr(t, 'aria-label')}><img src="${media($(t).attr('src'))}" alt="${esc($(t).attr('alt') || '')}"></button>`).get().join('\n');
  const ds = det.map((i, d) => {
    const img = $(d).find('img.testimonial-image');
    const q = $(d).find('.testimonial-quote');
    const qp = q.find('p').length ? inl(q.find('p')[0]) : inl(q[0]);
    const nameEl = $(d).find('.testimonial-name');
    const nameP = nameEl.children('p');
    // a name authored without its paragraph (some siblings) is the name line itself
    const name = nameP.length ? nameP.map((__, p) => `<p class="testimonial__name">${inl(p)}</p>`).get().join(' <br> ') : (nameEl.length ? `<p class="testimonial__name">${inl(nameEl[0])}</p>` : '');
    const deg = $(d).find('.testimonial-degree');
    return `<div class="testimonial" id="testimonial-${i}" role="tabpanel"${i === 0 ? '' : ' hidden'}>
<div class="testimonial__media"><img src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" width="400" height="300"><span class="testimonial__mark"></span></div>
<div class="testimonial__body"><p class="testimonial__quote">${qp}</p><div class="testimonial__who">${name}</div>${deg.length ? `<p class="testimonial__degree">${txt(deg)}</p>` : ''}</div>
</div>`;
  }).get().join('\n');
  return `<div class="testimonials"><h2 class="display-3">${txt(g.find('h2'))}</h2><div class="testimonials__group"><div class="testimonials__thumbs" role="tablist">${tb}</div>\n${ds}</div></div>`;
}
function carousel($c) {
  const slides = $c.find('[role=group]');
  return `<section class="carousel" aria-label="${esc($c.attr('aria-label') || '')}"><h3>${txt($c.find('h3'))}</h3><div class="carousel__wrap"><div class="carousel__track">${slides.map((i, s) => {
    const a = $(s).find('.card-footer a');
    return `<div class="carousel__slide" role="group" aria-label="${esc($(s).attr('aria-label') || '')}"><div class="save-card"><div class="save-card__body"><span class="save-card__title">${txt($(s).find('.card-content span').first())}</span><div class="save-card__text">${flow($(s).find('.card-text'))}</div></div><div class="save-card__footer">${a.length ? btn(a[0]) : ''}</div></div></div>`;
  }).get().join('')}</div><div class="carousel__arrow carousel__arrow--prev" hidden><button class="carousel__prev-icon" type="button" aria-label="${esc($c.find('.prev-icon').attr('aria-label') || '')}"></button></div><div class="carousel__arrow carousel__arrow--next"><button class="carousel__next-icon" type="button" aria-label="${esc($c.find('.next-icon').attr('aria-label') || '')}"></button></div></div></section>`;
}
function articles($s) {
  const arrow = '<span class="teaser__arrow" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7.41394 0.985107L14.485 8.05617M14.485 8.05617L7.49972 15.0562M14.485 8.05617L-0.000122264 8.05615" stroke-width="2"></path></svg></span>';
  return `<div class="news related-articles"><h2 class="news__title">${txt($s.find('.card-deck-header'))}</h2><div class="news__grid">${$s.find('article').map((_, a) => {
    const link = $(a).find('a.teaser-title-link'); const img = $(a).find('img.teaser-image');
    return `<article class="teaser teaser--news"><h2 class="teaser__title"><a href="${esc(link.attr('href'))}">${txt(link)}</a></h2><small class="teaser__meta">${txt($(a).find('.teaser-meta'))}</small><img class="teaser__image" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt') || '')}" loading="lazy">${arrow}</article>`;
  }).get().join('\n')}</div></div>`;
}
w('</main>');
w(home.slice(fs0, fe + 1).join('\n'));
w(`<script src="site.js" defer></script>
<script src="program.js" defer></script>
</body>
</html>`);
// an icon-card deck or a gray note box authored inside a single copy column becomes its own grid row, splitting
// the column's grid into lead copy | module | trailing copy — the order and blocks the encoder writes (one block
// each), so the render and the delivered page pair block-for-block; text, order and markup otherwise unchanged
let html = out.join('\n');
const SPLIT = '.icon-cards, .note-box';
if (SIBLING && /class="(icon-cards|note-box)"/.test(html)) {
  const $o = cheerio.load(html, { decodeEntities: false });
  const keep = (el) => T(el.text()) || el.find('img, iframe').length;
  for (let guard = 0; guard < 50; guard += 1) {
    const g = $o('main section.section > .container > .grid.grid--12').filter((_, e) => $o(e).find(SPLIT).length
      && !($o(e).children('.grid__col').children().length === 1 && $o(e).children('.grid__col').children().first().is(SPLIT))).first();
    if (!g.length) break;
    const lead = g.clone(); const trail = g.clone();
    const prune = (root, keepAfter) => {
      let node = root.find(SPLIT).first();
      while (node.length && !node.is(root)) {
        (keepAfter ? node.prevAll() : node.nextAll()).remove();
        node = node.parent();
      }
      root.find(SPLIT).first().remove();
    };
    prune(lead, false); prune(trail, true);
    const mod = g.find(SPLIT).first();
    const own = `<div class="grid grid--12${mod.hasClass('note-box') ? ' grid--note' : ''}"><div class="grid__col">${$o.html(mod)}</div></div>`;
    trail.addClass('grid--cont'); // the copy that continues the split column (no row gap)
    g.replaceWith(`${keep(lead) ? $o.html(lead) : ''}\n${own}${keep(trail) ? `\n${$o.html(trail)}` : ''}`);
  }
  html = $o.html();
}
writeFileSync(OUTFILE, html);
console.log(`wrote ${OUTFILE} (${html.length} chars)`);
