#!/usr/bin/env node
// eds-article.mjs — encode an `article` page (classic template: breadcrumb + h1 + long-form copy in
// the content column, link card(s) in the sidebar) as its DA document.
//
// Input: the page's prototype-shaped render — stardust/migrated/<path>/index.html (migrate's render)
// when present, else stardust/prototypes/<slug>-proposed.html (build-article.mjs), or --from <file>.
// Strings, hrefs and alts are carried verbatim from that render (itself verbatim from the capture);
// nothing is reworded. Output: content/<path>.html (/a/b → content/a/b.html) plus the media manifest
// the upload needs (stardust/.work/rollout/article/<slug>-media.json).
//
// Encoding (page metadata `Template: classic`; the sidebar is the last section, styled `aside`):
//   .article__content:
//     nav.breadcrumb → breadcrumb (an authored list, one link per item)
//     h1 (.article__title) → default content h1
//     .copy → default content (h2–h6, p, ul/ol, blockquote); a .copy holding floated images
//     (img.align-left/right) → copy (left|right); .copy--gray → its own section, style gray
//   .article__aside:
//     .related → link-card (title row: the heading | list row: the link list)
//     .contact → contact (title, address lines); several contact cards (one label line each) →
//     contact (groups), one row per card
// Sibling modules (build-article.mjs sibling mode; the listing siblings' module markup, so the same
// blocks and variants):
//   .faq → accordion (classic) (title row when the source has one | question at its source level |
//   answer) | .deck--cards → deck (cards, cols-N[, gray][, minimal][, center]) rows media | body |
//   .feature--card → feature (card[, gray]); .feature--text (a minimal card without media) → default
//   content | .video-carousel → carousel (video) holding its title row only, then per slide the cover
//   picture + player link paragraphs (auto-blocked video, D1) and the caption as default content; the
//   carousel gathers them, so its section closes after it | table → table (first row the header; `no-header` when the source row has no th;
//   `inline` when no cell holds block content — the cell <p> aem.js adds gets no margin);
//   a row-spanning cell is written once, the rows it spans get an empty cell (warned: the block draws
//   no spans) | a.btn → a CTA paragraph (strong = primary, strong+em = accent, em = outline)
//   aside .aside-cta → CTA paragraph(s) after the contact card
// Anything else is warned (`unhandled module`), never dropped silently: <hr> (a DA section break), dl
// and unknown modules need a decision before delivery (an <hr> inside an accordion answer stays an <hr>
// in the cell). An accordion answer holding a table is written as a fragment document
// (content/fragments/article/<slug>-<question>.html, Robots noindex; its <hr> rules become section
// breaks) and the answer cell carries the fragment link (D2: no block nested in a block cell).
// Template bindings shown as text on the source ("{{First Name}}") keep their braces as entities.
// Links: internal hrefs are written absolute on the source host (https://www.snhu.edu/<path>);
// localize-links.mjs then turns the ones that resolve in content/ root-relative.
//
// usage: node stardust/scripts/local/eds-article.mjs <slug> [--from <render.html>] [--out <file>]
//        [--scope <media scope>] [--dry-run]
import {
  readFileSync, writeFileSync, mkdirSync, existsSync,
} from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const args = process.argv.slice(2);
if (!args.length || args.includes('--help')) {
  const lines = readFileSync(new URL(import.meta.url), 'utf8').split('\n');
  console.log(lines.slice(1, lines.findIndex((l) => l.startsWith('import')))
    .map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(args.length ? 0 : 2);
}
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const SLUG = args[0];
const DRY = args.includes('--dry-run');
const SCOPE = opt('--scope') || 'article';
const ORG = 'aemcoder';
const REPO = 'e6d01cfb';
const SOURCE = 'https://www.snhu.edu';

const state = JSON.parse(readFileSync('stardust/state.json', 'utf8'));
const pageRow = state.pages.find((p) => p.slug === SLUG);
if (!pageRow) { console.error(`eds-article: ${SLUG} is not a stardust/state.json page`); process.exit(2); }
const pagePath = new URL(pageRow.url).pathname.replace(/\/$/, '');
const candidates = [opt('--from'), `stardust/migrated${pagePath}/index.html`,
  `stardust/prototypes/${SLUG}-proposed.html`].filter(Boolean);
const FROM = candidates.find((f) => existsSync(f));
if (!FROM) {
  console.error(`eds-article: no render for ${SLUG} (looked at ${candidates.join(', ')}); run migrate.mjs render or build-article.mjs first`);
  process.exit(2);
}
const OUT = opt('--out') || `content${pagePath}.html`;
const $ = cheerio.load(readFileSync(FROM, 'utf8'), { decodeEntities: false });

// ---------- helpers
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').trim();
const esc = (s) => String(s).replace(/&(?![a-z]+;|#\d+;|#x[0-9a-f]+;)/gi, '&amp;')
  .replace(/\{\{/g, '&#123;&#123;').replace(/\}\}/g, '&#125;&#125;')
  .replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
const warn = [];

// media: the DA URL a file already has in the upload ledger, else the scope's URL (queued for upload)
const ledger = existsSync('stardust/deploy/media-ledger.json')
  ? JSON.parse(readFileSync('stardust/deploy/media-ledger.json', 'utf8')) : {};
const manifest = new Map();
function media(src) {
  const file = path.basename(String(src).split(/[?#]/)[0]);
  const hit = Object.entries(ledger).find(([k, v]) => k.endsWith(`/${file}`) && v.status === 'uploaded');
  if (hit) return hit[1].contentUrl;
  const local = [path.resolve(path.dirname(FROM), src), `stardust/prototypes/assets/media/${file}`,
    `stardust/migrated/assets/media/${file}`].find((f) => existsSync(f));
  if (!local) warn.push(`media not found locally: ${src}`);
  else manifest.set(file, path.relative(process.cwd(), local));
  return `https://content.da.live/${ORG}/${REPO}/media/${SCOPE}/${file}`;
}
const imgTag = (el) => `<img src="${media($(el).attr('src'))}" alt="${esc($(el).attr('alt') || '')}">`;

// links: internal → absolute on the source host (localize-links makes the delivered ones relative)
function href(h) {
  const v = String(h || '');
  if (!v || /^(#|mailto:|tel:|javascript:)/i.test(v)) return v;
  let u;
  try { u = new URL(v, `${SOURCE}${pagePath}/`); } catch { return v; }
  if (u.hostname !== 'www.snhu.edu') return /^https?:/i.test(v) ? v : u.href;
  // a migrated render points in-tree links at relative …/index.html files
  const p = u.pathname.replace(/\/index\.html$/, '').replace(/\.html$/, '') || '/';
  return `${SOURCE}${p}${u.search}${u.hash}`;
}

// inline content: a, strong/b, em/i, sup, sub, br, img kept; everything else unwrapped
function inline(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  const inner = (node.children || []).map(inline).join('');
  if (tag === 'br') return '<br>';
  if (tag === 'img') return imgTag(node);
  if (['svg', 'script', 'style', 'button', 'iframe'].includes(tag)) return '';
  if (tag === 'a') {
    const t = $(node).attr('title');
    return `<a href="${esc(href($(node).attr('href')))}"${t ? ` title="${esc(t)}"` : ''}>${inner}</a>`;
  }
  if (tag === 'b' || tag === 'strong') return `<strong>${inner}</strong>`;
  if (tag === 'i' || tag === 'em') return `<em>${inner}</em>`;
  if (['sup', 'sub', 'u'].includes(tag)) return `<${tag}>${inner}</${tag}>`;
  if (tag === 'span' && $(node).hasClass('sr-only')) return '';
  return inner;
}
// a line break closing an inline element moves after it (the delivery drops it inside); empty
// emphasis goes (the delivery drops it too)
function tidy(html) {
  let h = html.replace(/[ \t\n\r\f]+/g, ' ').replace(/^ | $/g, '');
  let prev;
  do {
    prev = h;
    h = h.replace(/(?:<br>\s*)+((?:<\/(?:strong|em|a)>)+)/g, (m, close) => `${close}${m.match(/<br>/g).join('')}`)
      .replace(/<(strong|em|sup|sub|u)>\s*<\/\1>/g, '');
  } while (h !== prev);
  return h;
}
const INLINE = new Set(['a', 'strong', 'b', 'em', 'i', 'sup', 'sub', 'br', 'span', 'img', 'small', 'u']);
const inl = (el) => tidy(($(el).get(0)?.children || []).map(inline).join(''));
const cell = (html) => `<div>${html}</div>`;
const block = (name, rows) => `<div class="${name}">${rows.map((r) => `<div>${r.map(cell).join('')}</div>`).join('')}</div>`;
const metaBlock = (style) => (style ? block('section-metadata', [['style', style]]) : '');
// a CTA as authored: strong + em = accent (gold), em = secondary (outline), strong = primary
function cta(a) {
  const c = $(a).attr('class') || '';
  const t = $(a).attr('title');
  const link = `<a href="${esc(href($(a).attr('href')))}"${t ? ` title="${esc(t)}"` : ''}>${txt(a)}</a>`;
  if (/btn-cta/.test(c)) return `<p><strong><em>${link}</em></strong></p>`;
  if (/btn-outline/.test(c)) return `<p><em>${link}</em></p>`;
  return `<p><strong>${link}</strong></p>`;
}
// a table: one row per tr, one cell per th/td (inline content); a rowspan cell is written once and
// the rows it spans get an empty cell in its column
let nested = 0;
function table(t) {
  const trs = $(t).find('tr').toArray().filter((tr) => $(tr).closest('table').get(0) === t);
  if (!trs.length || !T($(t).text())) return '';
  const pending = []; // column → rows still spanned
  let spans = 0;
  let flowCells = 0;
  const rows = trs.map((tr) => {
    const cells = [];
    let col = 0;
    $(tr).children('th, td').each((_, c) => {
      while (pending[col] > 0) { pending[col] -= 1; cells.push(''); col += 1; }
      const rs = +($(c).attr('rowspan') || 1);
      if (rs > 1) { pending[col] = rs - 1; spans += 1; }
      const kids = $(c).children().toArray();
      const isFlow = kids.some((k) => !INLINE.has(k.tagName));
      if (isFlow) flowCells += 1;
      cells.push(isFlow ? flow(c) : inl(c));
      col += 1;
    });
    while (col < pending.length) { if (pending[col] > 0) { pending[col] -= 1; cells.push(''); } col += 1; }
    return cells;
  });
  if (spans) warn.push(`table: ${spans} row-spanning cell(s) written once with empty cells below (the table block draws no spans)`);
  if (nested) warn.push('table inside an accordion answer: a block nested in a block cell (the accordion has to decorate it)');
  const head = $(trs[0]).children('th').length > 0;
  // `inline`: no cell holds a paragraph on the source, so the <p> aem.js wraps bare cell text in
  // must not add its margin (source rows 60 px, not 76)
  return block(['table', head ? '' : 'no-header', flowCells ? '' : 'inline'].filter(Boolean).join(' '), rows);
}

// lists: an item keeps its inline run; a nested list or paragraph inside it stays inside it; a
// stray child of the list itself (the source's <p> or <ul> between its <li>s) joins the item
// before it, where the browser draws it
function listItem(li) {
  let out = '';
  let run = [];
  const flushRun = () => {
    const h = tidy(run.map(inline).join(''));
    run = [];
    if (h && h !== '<br>') out += out ? `<p>${h}</p>` : h;
  };
  (li.children || []).forEach((n) => {
    if (n.type === 'tag' && (n.tagName === 'ul' || n.tagName === 'ol')) {
      flushRun();
      out += listHtml(n);
    } else if (n.type === 'tag' && (n.tagName === 'p' || n.tagName === 'div')) {
      flushRun();
      const h = inl(n);
      if (h && h !== '<br>') out += `<p>${h}</p>`;
    } else run.push(n);
  });
  flushRun();
  return out;
}
function listHtml(l) {
  const items = [];
  (l.children || []).forEach((n) => {
    if (n.type === 'tag' && n.tagName === 'li') { items.push(listItem(n)); return; }
    if (n.type !== 'tag' || n.tagName === 'br') return;
    const h = n.tagName === 'ul' || n.tagName === 'ol' ? listHtml(n) : `<p>${inl(n)}</p>`;
    if (h === '<p></p>') return;
    if (!items.length) items.push('');
    items[items.length - 1] += h;
  });
  return `<${l.tagName}>${items.map((i) => `<li>${i}</li>`).join('')}</${l.tagName}>`;
}

// ---------- flow: block-level children → html (p / h* / lists / blockquote / images); mixed inline
// runs become paragraphs; empty paragraphs go
function flow(root) {
  const out = [];
  let run = [];
  const flush = () => {
    const h = tidy(run.map(inline).join(''));
    run = [];
    if (h && h !== '<br>') out.push(`<p>${h}</p>`);
  };
  ($(root).get(0)?.children || []).forEach((n) => {
    if (n.type === 'text') { run.push(n); return; }
    if (n.type !== 'tag') return;
    const $n = $(n);
    const tag = n.tagName;
    if (['script', 'style', 'noscript'].includes(tag)) return;
    if (tag === 'img' && /align-/.test($n.attr('class') || '')) { flush(); out.push(`<p>${imgTag(n)}</p>`); return; }
    if ($n.is('a.btn')) { flush(); out.push(cta(n)); return; }
    if (INLINE.has(tag)) { run.push(n); return; }
    flush();
    if (tag === 'table') { out.push(table(n)); return; }
    if (tag === 'hr' && nested) { out.push('<hr>'); return; } // a rule inside a block cell (a top-level one would be a section break)
    if (/^h[1-6]$/.test(tag)) { out.push(`<${tag}>${inl(n)}</${tag}>`); return; }
    if (tag === 'p') { const h = inl(n); if (h && h !== '<br>') out.push(`<p>${h}</p>`); return; }
    if (tag === 'ul' || tag === 'ol') {
      out.push(listHtml(n));
      return;
    }
    if (tag === 'blockquote') { out.push(`<blockquote>${flow(n)}</blockquote>`); return; }
    if (['div', 'section', 'article', 'figure', 'address'].includes(tag)) {
      const kids = $n.children().toArray();
      // a wrapper holding only a button link (a card's Download button) is that CTA
      if (kids.length === 1 && $(kids[0]).is('a.btn') && T($n.text()) === T($(kids[0]).text())) {
        out.push(cta(kids[0]));
        return;
      }
      if (kids.every((k) => INLINE.has(k.tagName))) {
        const h = inl(n);
        if (h && h !== '<br>') out.push(`<p>${h}</p>`);
        return;
      }
      out.push(flow(n));
      return;
    }
    warn.push(`unhandled element <${tag} class="${$n.attr('class') || ''}"> in copy (not encoded)`);
  });
  flush();
  return out.join('');
}

// ---------- modules
function floats(el) {
  const sides = new Set($(el).find('img[class*="align-"]').map((_, i) => (($(i).attr('class') || '').match(/align-(left|right)/) || [])[1]).get());
  return [...sides].filter(Boolean);
}
function copyModule(el) {
  const sides = floats(el);
  if (!sides.length) return flow(el);
  if (sides.length > 1) warn.push('a copy run floats images both ways; encoded with the first side');
  return block(`copy ${sides[0]}`, [[flow(el)]]);
}
function linkCard(el) {
  const h = $(el).find('h2, h3').first();
  const ht = h.get(0)?.tagName || 'h2';
  return block('link-card', [[`<${ht}>${inl(h)}</${ht}>`],
    [`<ul>${$(el).find('li a').map((_, a) => `<li><a href="${esc(href($(a).attr('href')))}">${txt(a)}</a></li>`)
      .get().join('')}</ul>`]]);
}
// an accordion answer holding tables → its own fragment document: one section per run between
// <hr> rules, tables as top-level blocks, Robots noindex; returns the root-relative fragment path
const fragments = [];
function fragment($a, question) {
  const name = `${SLUG}-${question.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '')
    .slice(0, 48).replace(/-+$/, '')}`;
  const parts = [[]];
  $a.contents().each((_, n) => {
    if (n.type === 'tag' && n.tagName === 'hr') parts.push([]);
    else parts[parts.length - 1].push(n);
  });
  const saved = nested;
  nested = 0;
  const secs = parts.map((p) => flow($('<div></div>').append(p.map((n) => $(n).clone())))).filter(Boolean);
  nested = saved;
  secs[secs.length - 1] = `${secs[secs.length - 1] || ''}${block('metadata', [['Robots', 'noindex']])}`;
  let fpath = `/fragments/article/${name}`;
  for (let k = 2; fragments.some((f) => f.path === fpath); k += 1) {
    fpath = `/fragments/article/${name}-${k}`;
  }
  fragments.push({ path: fpath, html: secs });
  return fpath;
}
function faq(el) {
  const rows = [];
  const h = $(el).children('h2, h3').first();
  if (h.length) rows.push([`<${h.get(0).tagName}>${inl(h)}</${h.get(0).tagName}>`]);
  nested += 1;
  $(el).find('.faq__item').each((_, it) => {
    const q = $(it).find('.faq__title').first().clone();
    q.find('.faq__icon').remove();
    const qh = $(it).find('.faq__heading').first().get(0)?.tagName;
    const qt = /^h[1-6]$/.test(qh || '') ? qh : 'p';
    const panel = $(it).find('.faq__panel > .copy').first();
    const $a = panel.length ? panel : $(it).find('.faq__panel');
    if ($a.find('table').length) {
      rows.push([`<${qt}>${inl(q)}</${qt}>`, `<p><a href="${fragment($a, T(q.text()))}">`
        + `${fragments[fragments.length - 1].path}</a></p>`]);
      return;
    }
    rows.push([`<${qt}>${inl(q)}</${qt}>`, flow(panel.length ? panel : $(it).find('.faq__panel'))]);
  });
  nested -= 1;
  return block('accordion classic', rows);
}
function deck(el) {
  const $d = $(el);
  const mods = (($d.attr('class') || '').match(/deck--(cols-\d|gray|minimal|center)/g) || []).map((m) => m.slice(6));
  const rows = [];
  const h = $d.children('.deck__head').find('h2, h3').first();
  if (h.length) rows.push([`<${h.get(0).tagName}>${inl(h)}</${h.get(0).tagName}>`]);
  $d.find('.card-item').each((_, c) => {
    const img = $(c).find('.card-item__media img').get(0);
    rows.push([img ? imgTag(img) : '', flow($(c).find('.card-item__body'))]);
  });
  const foot = $d.children('.deck__foot').find('a').get(0);
  if (foot) rows.push([cta(foot)]);
  return block(`deck cards ${mods.join(' ')}`.trim(), rows);
}
function feature(el) {
  const $f = $(el);
  if ($f.hasClass('feature--text') && !$f.hasClass('feature--card')) return { text: flow($f.find('.feature__body')) };
  const img = $f.find('.feature__media img').get(0);
  return { html: block(`feature card${$f.hasClass('feature--gray') ? ' gray' : ''}`, [[img ? imgTag(img) : '', flow($f.find('.feature__body'))]]) };
}
function videoCarousel(el) {
  const head = block('carousel video', [[`<h2>${inl($(el).children('h2').first())}</h2>`]]);
  const slides = [];
  $(el).find('.video-carousel__slide').each((_, sl) => {
    const v = $(sl).find('.video').first();
    const cover = v.find('img').get(0);
    const fr = v.find('iframe');
    const src = v.attr('data-embed') || fr.attr('src');
    slides.push(`${cover ? `<p>${imgTag(cover)}</p>` : ''}<p><a href="${esc(src)}">${esc(T(fr.attr('title') || $(cover).attr('alt') || ''))}</a></p>`
      + flow($(sl).find('.video-carousel__body')));
  });
  return head + slides.join('');
}
function contact(el) {
  const rows = [[`<h2>${inl($(el).find('h2').first())}</h2>`]];
  const addr = $(el).find('address').first().length ? $(el).find('address').first() : $(el).find('.contact__body');
  // one source contact card per label line (the render stacks them in one address): a row each
  const kids = addr.children().get();
  if (addr.children('.contact__label').length > 1 && $(kids[0]).hasClass('contact__label')) {
    const groups = [];
    kids.forEach((k) => {
      if ($(k).hasClass('contact__label')) groups.push($('<div></div>'));
      groups[groups.length - 1].append($(k).clone());
    });
    groups.forEach((g) => rows.push([flow(g)]));
    return block('contact groups', rows);
  }
  rows.push([flow(addr)]);
  return block('contact', rows);
}

// ---------- page
const sections = [];
let buf = '';
const close = (style) => { if (buf) sections.push(buf + metaBlock(style)); buf = ''; };
const main = $('main').first();
const content = main.find('.article__content').first();
const aside = main.find('.article__aside').first();
if (!content.length) warn.push('no .article__content column in the render');

content.children().each((_, m) => {
  const $m = $(m);
  const cls = $m.attr('class') || '';
  if ($m.is('nav.breadcrumb')) {
    const crumbs = $m.find('a').map((__, a) => `<li><a href="${esc(href($(a).attr('href')))}">${txt(a)}</a></li>`).get().join('');
    buf += block('breadcrumb', [[`<ul>${crumbs}</ul>`]]);
  } else if (m.tagName === 'h1') buf += `<h1>${inl(m)}</h1>`;
  else if ($m.hasClass('copy') && $m.hasClass('copy--gray')) {
    close();
    buf += copyModule(m);
    close('gray');
  } else if ($m.hasClass('copy')) buf += copyModule(m);
  else if ($m.hasClass('faq')) buf += faq(m);
  else if ($m.hasClass('deck')) buf += deck(m);
  else if ($m.hasClass('feature')) { const f = feature(m); buf += f.html || f.text; }
  else if ($m.hasClass('video-carousel')) { buf += videoCarousel(m); close(); }
  else warn.push(`unhandled module <${m.tagName} class="${cls}">`);
});
close();
aside.children().each((_, m) => {
  const $m = $(m);
  if ($m.hasClass('related')) buf += linkCard(m);
  else if ($m.hasClass('contact')) buf += contact(m);
  else if ($m.hasClass('aside-cta')) buf += $m.find('a.btn').map((__, a) => cta(a)).get().join('');
  else warn.push(`unhandled aside module <${m.tagName} class="${$m.attr('class') || ''}">`);
});
// an empty sidebar still holds the 9/12 content column (the source keeps its empty col-lg-3): an
// empty section styled `aside`
if (!buf && aside.length) sections.push(metaBlock('aside'));
else close('aside');

const title = T($('title').first().text());
const desc = $('meta[name="description"]').attr('content') || '';
sections.push(block('metadata', [['Title', esc(title)], ['Description', esc(desc)], ['Template', 'classic']]));
const doc = `<body>
  <header></header>
  <main>
${sections.map((s) => `    <div>${s}</div>`).join('\n')}
  </main>
  <footer></footer>
</body>
`;

const mediaOut = `stardust/.work/rollout/article/${SLUG}-media.json`;
if (DRY) {
  console.log(doc);
} else {
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, doc);
  fragments.forEach((f) => {
    const file = `content${f.path}.html`;
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `<body>\n  <header></header>\n  <main>\n${f.html.map((x) => `    <div>${x}</div>`).join('\n')}\n  </main>\n  <footer></footer>\n</body>\n`);
    console.error(`eds-article: ${SLUG} fragment → ${file}`);
  });
  mkdirSync(path.dirname(mediaOut), { recursive: true });
  writeFileSync(mediaOut, `${JSON.stringify([...manifest.values()].map((file) => ({ file })), null, 2)}\n`);
}
console.error(`eds-article: ${SLUG} from ${FROM} → ${OUT} (${sections.length} sections, ${manifest.size} media to upload under media/${SCOPE})`);
warn.forEach((w) => console.error(`eds-article: warn: ${w}`));
