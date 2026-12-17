// Builds stardust/prototypes/index-proposed.html from the captured home page: clean re-authored markup,
// every string, href and alt taken verbatim from the capture (no rewording, no DOM copy).
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
const CAP = 'stardust/first-page/current';
const OUT = 'stardust/prototypes';
const $ = cheerio.load(readFileSync(`${CAP}/pages/index.html`, 'utf8'));
const manifest = JSON.parse(readFileSync(`${CAP}/assets/manifest.json`, 'utf8'));
const byPath = {};
for (const [u, v] of Object.entries(manifest)) { try { byPath[new URL(u).pathname + (u.includes('ytimg') ? '' : '')] = v; byPath[u] = v; } catch {} }
const T = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
function media(src) {
  if (!src) return '';
  let u; try { u = new URL(src, 'https://www.snhu.edu/'); } catch { return src; }
  const hit = byPath[u.href] || byPath[u.pathname];
  if (!hit) { console.error('no media for', src); return u.href; }
  const name = path.basename(hit.file);
  const dst = `${OUT}/assets/media/${name}`;
  if (!existsSync(dst)) copyFileSync(`${CAP}/assets/${hit.file}`, dst);
  return `assets/media/${name}`;
}
// rich text: keep p, ul, ol, li, a[href], strong, b, em, i, sup, br — attributes stripped except href
function rich(el) {
  const keep = new Set(['p', 'ul', 'ol', 'li', 'a', 'strong', 'b', 'em', 'i', 'sup', 'br', 'span']);
  const walk = (node) => {
    if (node.type === 'text') return esc(node.data.replace(/\s+/g, ' '));
    if (node.type !== 'tag') return '';
    const inner = (node.children || []).map(walk).join('');
    const tag = node.tagName;
    if (!keep.has(tag)) return inner;
    if (tag === 'span') return inner;
    if (tag === 'br') return '<br>';
    if (tag === 'a') return `<a href="${esc($(node).attr('href') || '')}"${ttl($(node))}>${inner.trim()}</a>`;
    return `<${tag}>${tag === 'p' || tag === 'li' ? inner.trim() : inner}</${tag}>`;
  };
  return (el.children || []).map(walk).join('').replace(/\s*(<\/?(p|ul|ol|li)>)\s*/g, '$1');
}
const ttl = (el) => { const t = $(el).attr('title'); return t ? ` title="${esc(t)}"` : ''; };
const out = [];
const w = (s) => out.push(s);
// ---------- head ----------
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
</head>
<body>`);
// ---------- header ----------
const H = $('header').first();
const logoD = H.find('img.desktopLogoImg'); const logoM = H.find('img.mobileLogoImg');
w(`<header class="site-header">
<div class="container header-top">
<a class="skip-link" href="#main-content">${txt(H.find('a.skip-navigation'))}</a>
<a class="brand" href="${esc(H.find('a.navbar-brand').attr('href'))}"${ttl(H.find('a.navbar-brand'))}><img class="brand-desktop" src="${media(logoD.attr('src'))}" alt="${esc(logoD.attr('alt'))}" width="220" height="61"><img class="brand-mobile" src="${media(logoM.attr('src'))}" alt="${esc(logoM.attr('alt'))}" width="90" height="27"></a>
<div class="header-actions">
<nav class="utility" aria-label="${esc(H.find('nav.utility').attr('aria-label'))}"><ul>`);
H.find('nav.utility a').each((_, a) => w(`<li><a href="${esc($(a).attr('href'))}"${ttl($(a))}>${txt(a)}</a></li>`));
w(`</ul></nav>
<button class="search-toggle" type="button" aria-label="${esc(H.find('button.search-toggle').attr('aria-label'))}" aria-expanded="false" aria-controls="site-search"><span class="icon icon-magnifier--white"></span><span class="icon closer"></span></button>
</div>
</div>`);
// Apply Now dialog (closed by default)
const M = H.find('#ModalCardDeck');
w(`<div class="apply-modal" id="ModalCardDeck" role="dialog" aria-label="${esc(M.attr('aria-label'))}" hidden>
<div class="apply-modal__backdrop"></div>
<div class="apply-modal__dialog"><div class="apply-modal__body">
<button class="apply-modal__close" type="button" aria-label="${esc(M.find('.btn-modal-close').attr('aria-label'))}"><span>×</span></button>
<div class="apply-modal__header"><h2>${txt(M.find('.card-group-header h2'))}</h2></div>
<div class="apply-modal__cards">`);
M.find('.card').each((_, c) => w(`<div class="apply-card"><h2>${txt($(c).find('h2'))}</h2><p>${txt($(c).find('.card-text p'))}</p><a class="btn btn-primary" href="${esc($(c).find('a').attr('href'))}"${ttl($(c).find('a'))}>${txt($(c).find('a'))}</a></div>`));
w(`</div></div></div></div>`);
// primary navigation
const NAV = $('nav.mega-menu');
w(`<nav class="mega-menu" aria-label="${esc(NAV.attr('aria-label'))}">
<div class="container">
<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-menu"><span class="sr-only">${txt(NAV.find('.navbar-toggler .sr-only'))}</span><span class="bar bar-1">|</span><span class="bar bar-2">|</span><span class="bar bar-3">|</span></button>
<div class="mega-menu__panel" id="primary-menu">
<div class="site-search" id="site-search"><form class="site-search__form" role="search" action="/search"><label class="sr-only" for="search-q">${txt(NAV.find('#headerSearchContainer label'))}</label><input id="search-q" name="q" type="text" placeholder="${esc(NAV.find('#search-q').attr('placeholder') || '')}" title="${esc(NAV.find('#search-q').attr('title') || '')}"><button type="submit" aria-label="${esc(NAV.find('#headerSearchContainer button').attr('aria-label'))}"><span class="icon icon-magnifier"></span></button></form></div>
<ul class="nav-list">`);
const navItem = (a, cls = 'dropdown__item') => { const al = $(a).attr('aria-label'); return `<a class="${cls}" href="${esc($(a).attr('href'))}"${al ? ` aria-label="${esc(al)}"` : ''}${ttl(a)}>${txt(a)}</a>`; };
const navCol = (ul) => {
  const parts = [];
  $(ul).children('li').each((_, li) => {
    const $li = $(li);
    if ($li.hasClass('menu-header')) parts.push(`<li class="dropdown__heading">${txt(li)}</li>`);
    else if ($li.hasClass('row')) { parts.push('<li class="dropdown__subcols">'); $li.children('ul').each((_, s) => parts.push(`<ul class="dropdown__subcol">${navCol(s)}</ul>`)); parts.push('</li>'); }
    else if ($li.children('a').length) parts.push(`<li${$li.hasClass('addTopBorder') ? ' class="dropdown__more"' : ''}>${navItem($li.children('a'))}</li>`);
  });
  return parts.join('');
};
NAV.find('li.nav-menuItem').each((i, li) => {
  const top = $(li).children('a.nav-link');
  const back = $(li).find('a.backLink');
  const parent = $(li).find('a.parentLink');
  w(`<li class="nav-item">
<a class="nav-link" href="${esc(top.attr('href'))}">${txt(top)}</a><button class="nav-sub-toggle" type="button" aria-label="${esc($(li).children('button').attr('aria-label'))}" aria-expanded="false"><span class="nav-sub-toggle__label">${txt(top)}</span></button>
<ul class="dropdown">
<li><a class="dropdown__back" href="#" aria-label="${esc(back.attr('aria-label'))}">${txt(back)}</a></li>
<li><a class="dropdown__item dropdown__parent" href="${esc(parent.attr('href'))}">${txt(parent)}</a></li>
<li class="dropdown__row">`);
  $(li).find('ul.dropdown-menu > li.row > ul').each((_, ul) => {
    const cls = ['dropdown__col'];
    if ($(ul).hasClass('three-col')) cls.push('dropdown__col--three');
    if ($(ul).hasClass('col-lg-6')) cls.push('dropdown__col--wide');
    w(`<ul class="${cls.join(' ')}">${navCol(ul)}</ul>`);
  });
  w(`</li></ul></li>`);
});
w(`</ul></div></div></nav>
<div class="chatbot" data-dynamic="virtual-assistant"><div class="chatbot__popup" id="chatbot-popup" hidden><div class="chatbot__header">SNHU Virtual Assistant <span class="chatbot__close" tabindex="0" role="button" aria-label="Close SNHU Virtual Assistant Chat Bot"><svg width="17" height="17" viewBox="0 0 17 17" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2.57324 1.92162L7.2102 6.60702L6.94356 6.87645L2.3066 2.19105L2.57324 1.92162ZM8.35048 8.29807L8.61712 8.02864L8.88377 8.29807L8.61712 8.5675L8.35048 8.29807ZM10.2907 6.87645L10.024 6.60702L14.4268 2.15831L14.6934 2.42774L10.2907 6.87645ZM10.024 9.98912L10.2907 9.71969L15.0931 14.5723L14.8264 14.8417L10.024 9.98912ZM6.94355 9.71969L7.2102 9.98912L2.17357 15.0784L1.90692 14.8089L6.94355 9.71969Z" stroke="#F5F5F5" stroke-width="2"></path></svg></span></div><div class="chatbot__webchat" id="webchat" role="dialog" aria-label="SNHU Virtual Assistant Chat Bot" tabindex="0"><form class="chatbot__form"><input type="text" aria-label="Message"><button type="submit">Send</button></form></div></div><button class="chat-launcher" id="open-ai-chat" type="button" aria-controls="chatbot-popup" aria-expanded="false"><span class="chat-launcher__icon"></span>Virtual Assistant</button></div>
</header>`);
// ---------- main ----------
const MAIN = $('main#main-content');
const secs = MAIN.children('div');
const btn = (a, cls) => `<a class="btn ${cls}" href="${esc($(a).attr('href'))}"${ttl($(a))}>${txt(a)}</a>`;
const LIVE_TITLES = { '8Nq8tlQW4DA': 'Affordable College Tuition | SNHU Online' };
const yt = (ph) => { const img = $(ph).find('img.ytcover'); const fr = $(ph).find('iframe.ytiframe'); return `<div class="video" data-embed="${esc(fr.attr('data-src') || '')}" data-title="${esc(fr.attr('title') || img.attr('alt') || '')}"><img class="video__cover" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt'))}" loading="lazy"><iframe src="${esc(fr.attr('data-src') || '')}" title="${esc(LIVE_TITLES[((fr.attr('data-src') || '').match(/embed\/([^?]+)/) || [])[1]] || fr.attr('title') || img.attr('alt') || '')}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`; };
w(`<main id="main-content" tabindex="-1">`);
// 1 hero
{ const s = secs.eq(0); const img = s.find('img.masthead-image');
  w(`<section class="hero">
<img class="hero__image" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt'))}" width="2350" height="1000">
<div class="hero__inner"><div class="hero__box">
<h1>${txt(s.find('h1'))}</h1>
<p class="hero__lede">${txt(s.find('.display-5'))}</p>
<div class="hero__buttons">${btn(s.find('a.btn-cta'), 'btn-cta')}${btn(s.find('a.btn-outline-primary'), 'btn-outline-light')}</div>
</div></div>
</section>`); }
// 2 value props
{ const s = secs.eq(1);
  w(`<section class="section"><div class="container"><div class="values">`);
  s.find('.card').each((_, c) => { const img = $(c).find('img');
    w(`<div class="value"><img src="${media(img.attr('src'))}" alt="${esc(img.attr('alt'))}" width="1250" height="542"><h2><span class="display-3">${txt($(c).find('h2'))}</span></h2><p>${txt($(c).find('.card-text p'))}</p></div>`); });
  w(`</div></div></section>`); }
// 3 + 5 media/text split
function split(s, mediaFirst) {
  const c = s.find('.card-content'); const ph = s.find('.ytplaceholder');
  const textBlock = `<div class="split__text"><h2>${txt(c.find('h2'))}</h2><div class="split__copy">${c.find('.card-text p').length ? rich(c.find('.card-text')[0]) : `<p>${txt(c.find('.card-text'))}</p>`}</div>${btn(c.find('a.btn'), 'btn-primary')}</div>`;
  const mediaBlock = `<div class="split__media">${yt(ph)}</div>`;
  w(`<section class="section"><div class="container"><div class="split${mediaFirst ? '' : ' split--media-end'}">${mediaFirst ? mediaBlock + textBlock : textBlock + mediaBlock}</div></div></section>`);
}
split(secs.eq(2), true);
// 4 term starts
{ const s = secs.eq(3); const cc = s.find('.contentCopy');
  w(`<section class="section section--ink"><div class="container"><div class="terms">
<div class="terms__intro"><h2>${txt(cc.find('h2'))}</h2><p>${txt(cc.find('p'))}</p></div>
<div class="terms__cards">`);
  s.find('.card').each((_, c) => w(`<div class="term"><h3><span>${txt($(c).find('h3'))}</span></h3><p>${rich($(c).find('.card-text p')[0])}</p>${btn($(c).find('a.btn'), 'btn-cta btn-block')}</div>`));
  w(`</div></div></div></section>`); }
split(secs.eq(4), false);
// 6 testimonials
{ const s = secs.eq(5); const g = s.find('.testimonials-group-wrap');
  w(`<section class="section section--gray"><div class="container"><div class="testimonials">
<h2 class="display-3">${txt(g.find('h2'))}</h2>
<div class="testimonials__group">
<div class="testimonials__thumbs" role="tablist">`);
  g.find('img.testimonial-thumbnail').each((i, t) => w(`<button class="testimonials__thumb${i === 0 ? ' is-active' : ''}" type="button" role="tab" aria-selected="${i === 0}" aria-controls="testimonial-${i}" aria-label="${esc($(t).attr('aria-label'))}"><img src="${media($(t).attr('src'))}" alt="${esc($(t).attr('alt'))}"></button>`));
  w(`</div>`);
  g.find('.testimonial-detail').each((i, d) => { const im = $(d).find('img.testimonial-image'); const nm = $(d).find('.testimonial-name');
    w(`<div class="testimonial" id="testimonial-${i}" role="tabpanel"${i ? ' hidden' : ''}>
<div class="testimonial__media"><img src="${media(im.attr('src'))}" alt="${esc(im.attr('alt'))}" width="1200" height="800"><span class="testimonial__mark"></span></div>
<div class="testimonial__body"><p class="testimonial__quote">${txt($(d).find('.testimonial-quote'))}</p><p class="testimonial__name"><a href="${esc(nm.find('a').attr('href'))}"${ttl(nm.find('a'))}><strong>${txt(nm.find('a'))}</strong></a><strong> ${txt(nm.children('strong'))}</strong></p></div>
</div>`); });
  w(`</div></div></div></section>`); }
// teaser card
const teaser = (a, cls = '') => { const img = $(a).find('img.teaser-image'); const link = $(a).find('a.teaser-title-link'); const meta = $(a).find('.teaser-meta');
  return `<article class="teaser${cls}"><h2 class="teaser__title"><a href="${esc(link.attr('href'))}"${ttl(link)}>${txt(link)}</a></h2>${meta.length ? `<small class="teaser__meta">${txt(meta)}</small>` : ''}<img class="teaser__image" src="${media(img.attr('src'))}" alt="${esc(img.attr('alt'))}" loading="lazy"><span class="teaser__arrow" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7.41394 0.985107L14.485 8.05617M14.485 8.05617L7.49972 15.0562M14.485 8.05617L-0.000122264 8.05615" stroke-width="2"></path></svg></span></article>`; };
// 7 programs
{ const s = secs.eq(6); const c = s.find('.card-content');
  w(`<section class="section"><div class="container"><div class="programs">
<div class="programs__text"><h2>${txt(c.find('h2'))}</h2><div class="split__copy">${rich(c.find('.card-text')[0])}</div>${btn(c.find('a.btn'), 'btn-primary')}</div>
<div class="programs__grid">`);
  s.find('article.article-teaser').each((_, a) => w(teaser(a)));
  w(`</div></div></div></section>`); }
// 8 accreditation
{ const s = secs.eq(7);
  w(`<section class="section section--gray"><div class="container">
<h2 class="section__title">${txt(s.find('.contentCopy h2'))}</h2>
<div class="badges">`);
  s.find('.accreditation-stacked').each((_, b) => { const ps = $(b).find('p');
    w(`<div class="badge-card"><h3>${txt($(b).find('h3'))}</h3>${rich($('<div>').append(ps.clone())[0])}<div class="badge-card__logos">`);
    $(b).find('img').each((_, im) => w(`<img src="${media($(im).attr('src'))}" alt="${esc($(im).attr('alt'))}">`));
    w(`</div></div>`); });
  w(`</div></div></section>`); }
// 9 faculty
{ const s = secs.eq(8); const cc = s.find('.contentCopy');
  w(`<section class="section"><div class="container"><div class="faculty">
<div class="faculty__intro"><h2>${txt(cc.find('h2'))}</h2>${rich($('<div>').append(cc.find('p').clone())[0])}</div>
<div class="faculty__list">`);
  s.find('.row.py-3').each((_, r) => { const im = $(r).find('img'); const ps = $(r).find('p');
    w(`<div class="person"><img src="${media(im.attr('src'))}" alt="${esc(im.attr('alt'))}" width="160" height="160"><div class="person__text"><h3 class="display-4">${txt($(r).find('h3'))}</h3><p>${txt(ps.eq(0))}</p><p><a href="${esc(ps.eq(1).find('a').attr('href'))}"${ttl(ps.eq(1).find('a'))}>${txt(ps.eq(1).find('a'))}</a></p></div></div>`); });
  w(`</div></div></div></section>`); }
// 10 learning
{ const s = secs.eq(9);
  w(`<section class="section section--ink"><div class="container"><h2 class="learning__title">${txt(s.find('.card-deck-header h2'))}</h2><div class="learning">`);
  s.find('.card').each((_, c) => w(`<div class="learning__item">${yt($(c).find('.ytplaceholder'))}<h2>${txt($(c).find('.card-content h2'))}</h2><p>${txt($(c).find('.card-text'))}</p>${btn($(c).find('a.btn'), 'btn-cta')}</div>`));
  w(`</div></div></section>`); }
// accordion
const accordion = (root, id) => { const out2 = [`<div class="accordion">`];
  $(root).find('.accordion-trigger').each((i, t) => { const p = $(t).next('.accordion-panel');
    out2.push(`<button class="accordion__trigger" type="button" aria-expanded="false" aria-controls="${id}-${i}" id="${id}-${i}-t">${txt(t)}</button><div class="accordion__panel" id="${id}-${i}" role="region" aria-labelledby="${id}-${i}-t"><div class="accordion__inner"><div class="accordion__content">${rich(p.find('.contentCopy')[0] || p[0])}</div></div></div>`); });
  out2.push(`</div>`); return out2.join(''); };
// 11 FAQ + news
{ const s = secs.eq(10); const faq = s.find('h3.text-center').parent(); const news = s.find('section.related-articles');
  w(`<section class="section"><div class="container">
<div class="faq"><h3 class="faq__title">${txt(faq.find('h3.text-center'))}</h3>${accordion(faq, 'faq')}</div>
<div class="news"><h2 class="news__title">${txt(news.find('h2.card-deck-header'))}</h2><div class="news__grid">`);
  news.find('article.article-teaser').each((_, a) => w(teaser(a, ' teaser--news')));
  w(`</div></div></div></section>`); }
// 12 ready
{ const s = secs.eq(11); const h = s.find('h2'); const p = s.find('p').first();
  w(`<section class="section section--ink"><div class="container"><div class="cta-band"><h2>${txt(h)}</h2><p>${txt(p)}</p>${btn(s.find('a.btn'), 'btn-cta')}</div></div></section>`); }
// 13 references
{ const s = secs.eq(12);
  w(`<section class="section section--gray"><div class="container"><div class="references"><h3>${txt(s.find('h3').first())}</h3>${accordion(s, 'refs')}</div></div></section>`); }
w(`</main>`);
// ---------- footer ----------
const FT = $('footer').first();
w(`<footer class="site-footer">
<nav class="footer-utility" aria-label="${esc(FT.find('nav.footer-utility').attr('aria-label'))}">`);
FT.find('nav.footer-utility ul').each((_, ul) => { w(`<ul class="link-list">`); $(ul).find('a').each((_, a) => w(`<li><a href="${esc($(a).attr('href'))}"${ttl($(a))}>${txt(a)}</a></li>`)); w(`</ul>`); });
w(`</nav>
<hr>
<address class="signature">`);
FT.find('address .main-rows').each((_, r) => { w(`<div class="signature__row">`); $(r).children().each((_, c) => w(`<${c.tagName === 'b' ? 'b' : 'span'}>${txt(c)}</${c.tagName === 'b' ? 'b' : 'span'}>`)); w(`</div>`); });
w(`</address>
<nav class="footer-links" aria-label="${esc(FT.find('nav').last().attr('aria-label'))}"><ul class="link-list">`);
FT.find('nav').last().find('a').each((_, a) => w(`<li><a href="${esc($(a).attr('href'))}"${ttl($(a))}>${txt(a)}</a></li>`));
w(`</ul></nav>
<div class="social-links" role="group"${FT.find('.social-links').attr('aria-label') ? ` aria-label="${esc(FT.find('.social-links').attr('aria-label'))}"` : ''}><ul>`);
FT.find('.social-links a').each((_, a) => { const ic = ($(a).find('.icon').attr('class') || '').split(/\s+/).find((c) => c.startsWith('icon-'));
  w(`<li><a href="${esc($(a).attr('href'))}"${ttl($(a))} aria-label="${esc($(a).attr('aria-label'))}"><span class="icon ${ic}"></span></a></li>`); });
w(`</ul></div>
</footer>
<script src="site.js" defer></script>
</body>
</html>`);
writeFileSync(`${OUT}/index-proposed.html`, out.join('\n'));
console.log(`wrote ${OUT}/index-proposed.html (${out.join('\n').length} chars)`);
