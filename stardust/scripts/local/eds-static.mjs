#!/usr/bin/env node
// eds-static.mjs — encode a `static` page (classic template: optional full-width cover masthead,
// then a 9/12 content column of copy bands and modules beside a contact / finder sidebar) as its
// DA document.
//
// Input: the page's prototype-shaped render — stardust/migrated/<path>/index.html (migrate's render)
// when present, else stardust/prototypes/<slug>-proposed.html (build-static.mjs), or --from <file>.
// Strings, hrefs and alts are carried verbatim from that render (itself verbatim from the capture);
// nothing is reworded. Output: content/<path>.html (/a/b → content/a/b.html) plus the media manifest
// the upload needs (stardust/.work/rollout/static/<slug>-media.json). Inline SVG icons (the step
// panels) are written to stardust/.work/rollout/static/media/ (content-hashed) and queued as media.
//
// Encoding (page metadata `Template: classic`; the sidebar is the last section, styled `aside`):
//   main > .masthead (cover image) → masthead (cover), its own section styled `full-width`
//   .static__content:
//     nav.breadcrumb → breadcrumb (an authored list, one link per item)
//     .term-start → term-start (icon | one paragraph per date item)
//     .copy → default content (h1–h6, p, ul/ol, player → auto-blocked video); a .copy holding
//     floated images (img.align-left/right) → copy (left|right); .copy--gray → its own section,
//     style gray; a .copy opened and closed by <hr> → its own section, style ruled (the rules are
//     drawn by the section; an <hr> elsewhere is a DA section break → warned)
//     .cta-row → cta-row (one cell, one CTA paragraph per button)
//     .deck with .panel cells → panels [cols-N] (title row: the head heading | one row per panel:
//     the heading (a step's icon inside it, as on the source), the body; span.h4 figures → strong)
//     .deck of cards (listing/article siblings) → deck (cards, …) as eds-article.mjs
//     .feature → feature (media | body); .feature--card → feature (card[, gray]); .feature--text →
//     default content
//     .text-card → text-card (left|right) (one cell: portrait paragraph, heading, body)
//     .faq → accordion (classic) (title row when the source has one | question at its source level |
//     answer); .stacked region lists in an answer are flattened (warned: no columns in a cell); an
//     answer holding a table → a fragment document /fragments/static/<slug>-<question> (linked)
//     table → table (first row the header; `no-header` when it has no th)
//   .static__aside: .contact → contact; .finder → finder; .related → link-card; .aside-cta → CTAs
// Sibling modules (build-static.mjs sibling mode; the listing / article siblings' module markup, so the same
// blocks and variants): .masthead--title (cover masthead whose overlay holds the h1) → masthead (cover, title):
//   image row | h1 row (a second line as <br><em>) | .hero-box → hero (box[, subtitle]) as eds-listing.mjs |
//   .deck--articles/tiles/logos → deck (stories | tiles | logos) | .quotes → deck (quotes[, inline][, gray]
//   [, cols-N]) | .media-card → feature (boxed) + its player as default content | .video-carousel → carousel
//   (video) as eds-article.mjs | a card heading's inline svg icon → an icon in the heading
//   (:icon-<heading slug>:, the svg written to icons/ when missing, as eds-listing.mjs) | .text-card
//   without a floated portrait → text-card | aside .feature → feature,
//   aside .inquiry → inquiry (lead form UI, f-request-info held) as eds-listing.mjs
// Anything else is warned (`unhandled module`), never dropped silently.
// Links: internal hrefs are written absolute on the source host (https://www.snhu.edu/<path>);
// localize-links.mjs then turns the ones that resolve in content/ root-relative.
//
// usage: node stardust/scripts/local/eds-static.mjs <slug> [--from <render.html>] [--out <file>]
//        [--scope <media scope>] [--dry-run]
import {
  readFileSync, writeFileSync, mkdirSync, existsSync, statSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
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
const SCOPE = opt('--scope') || 'static';
const ORG = 'aemcoder';
const REPO = 'e6d01cfb';
const SOURCE = 'https://www.snhu.edu';
const ICON_DIR = 'stardust/.work/rollout/static/media';

const state = JSON.parse(readFileSync('stardust/state.json', 'utf8'));
const pageRow = state.pages.find((p) => p.slug === SLUG);
if (!pageRow) { console.error(`eds-static: ${SLUG} is not a stardust/state.json page`); process.exit(2); }
const pagePath = new URL(pageRow.url).pathname.replace(/\/$/, '');
const candidates = [opt('--from'), `stardust/migrated${pagePath}/index.html`,
  `stardust/prototypes/${SLUG}-proposed.html`].filter(Boolean);
const FROM = candidates.find((f) => existsSync(f));
if (!FROM) {
  console.error(`eds-static: no render for ${SLUG} (looked at ${candidates.join(', ')}); run migrate.mjs render or build-static.mjs first`);
  process.exit(2);
}
const OUT = opt('--out') || `content${pagePath}.html`;
const $ = cheerio.load(readFileSync(FROM, 'utf8'), { decodeEntities: false });

// ---------- helpers
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').trim();
const esc = (s) => String(s).replace(/&(?![a-z]+;|#\d+;|#x[0-9a-f]+;)/gi, '&amp;')
  .replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
const warn = [];

// media: the DA URL a file already has in the upload ledger, else the scope's URL (queued for upload)
const ledger = existsSync('stardust/deploy/media-ledger.json')
  ? JSON.parse(readFileSync('stardust/deploy/media-ledger.json', 'utf8')) : {};
const manifest = new Map();
function mediaFile(file, local) {
  const hit = Object.entries(ledger).find(([k, v]) => k.endsWith(`/${file}`) && v.status === 'uploaded');
  if (hit) return hit[1].contentUrl;
  if (!local) warn.push(`media not found locally: ${file}`);
  else manifest.set(file, path.relative(process.cwd(), local));
  return `https://content.da.live/${ORG}/${REPO}/media/${SCOPE}/${file}`;
}
// an SVG over DA's 40 KB cap (or holding raster) is authored as its 2x PNG raster when one was made
// (<ICON_DIR>/<name>.png, stardust/.work/rollout/cluster-static/probes/rasterize-svg.mjs)
function media(src) {
  const file = path.basename(String(src).split(/[?#]/)[0]);
  const local = [path.resolve(path.dirname(FROM), src), `stardust/prototypes/assets/media/${file}`,
    `stardust/migrated/assets/media/${file}`].find((f) => existsSync(f));
  if (local && /\.svg$/i.test(file) && statSync(local).size > 40000) {
    const png = path.join(ICON_DIR, file.replace(/\.svg$/i, '.png'));
    if (existsSync(png)) return mediaFile(path.basename(png), png);
    warn.push(`svg over 40 KB, no PNG raster: ${file}`);
  }
  return mediaFile(file, local);
}
// an SVG drawn at a size of its own (the render's width/height) while the file carries only a
// viewBox: the delivery reads the viewBox as the intrinsic size, so a sized copy is uploaded instead
// (<name>-<w>x<h>.svg, width/height set on its root; written under ICON_DIR)
function sizedSvg(el) {
  const src = String($(el).attr('src') || '');
  const w = $(el).attr('width');
  const h = $(el).attr('height');
  if (!/\.svg$/i.test(src.split(/[?#]/)[0]) || !w || !h) return null;
  const file = path.basename(src.split(/[?#]/)[0]);
  const local = [path.resolve(path.dirname(FROM), src), `stardust/prototypes/assets/media/${file}`,
    `stardust/migrated/assets/media/${file}`].find((f) => existsSync(f));
  if (!local) return null;
  const svg = readFileSync(local, 'utf8');
  const root = svg.match(/<svg\b[^>]*>/)?.[0] || '';
  if (/\swidth=/.test(root)) return null;
  const vb = root.match(/viewBox="[\d.\s-]+?\s([\d.]+)\s+([\d.]+)"/);
  if (!vb || Math.round(+vb[1]) === +w) return null;
  const name = `${file.replace(/\.svg$/i, '')}-${w}x${h}.svg`;
  const out = path.join(ICON_DIR, name);
  if (!DRY) {
    mkdirSync(ICON_DIR, { recursive: true });
    writeFileSync(out, svg.replace(root, root.replace(/^<svg\b/, `<svg width="${w}" height="${h}"`)));
  }
  return mediaFile(name, out);
}
// an SVG embedding raster data (DA refuses it, 409) drawn at a size of its own: its PNG raster at that
// size (<ICON_DIR>/<name>-<w>x<h>.png, rasterize-svg.mjs <in> <out> <w> <h>) when one was made
function rasterSvg(el) {
  const src = String($(el).attr('src') || '').split(/[?#]/)[0];
  const w = $(el).attr('width');
  const h = $(el).attr('height');
  if (!/\.svg$/i.test(src) || !w || !h) return null;
  const png = path.join(ICON_DIR, `${path.basename(src).replace(/\.svg$/i, '')}-${w}x${h}.png`);
  return existsSync(png) ? mediaFile(path.basename(png), png) : null;
}
const imgTag = (el) => `<img src="${rasterSvg(el) || sizedSvg(el) || media($(el).attr('src'))}" alt="${esc($(el).attr('alt') || '')}">`;
// an inline svg icon → a content-hashed .svg file (queued as media), authored as a decorative image
function svgTag(el) {
  const $s = $(el).clone();
  if (!$s.attr('xmlns')) $s.attr('xmlns', 'http://www.w3.org/2000/svg');
  $s.removeAttr('aria-hidden').removeAttr('focusable');
  const svg = `${$.html($s)}\n`;
  const file = `icon-${createHash('sha256').update(svg).digest('hex').slice(0, 8)}.svg`;
  const local = path.join(ICON_DIR, file);
  if (!DRY) { mkdirSync(ICON_DIR, { recursive: true }); writeFileSync(local, svg); }
  return `<img src="${mediaFile(file, local)}" alt="">`;
}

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

// sibling decks / cards: an inline svg icon (a card heading's) is kept as a content-hashed image
let keepSvg = false;
// inline content: a, strong/b, em/i, sup, sub, br, img kept; span.h4 (a display figure) → strong;
// everything else unwrapped
function inline(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  const inner = (node.children || []).map(inline).join('');
  if (tag === 'br') return '<br>';
  // a source <wbr> (DA cannot carry it) → U+200B; the contact block turns it back into <wbr>
  if (tag === 'wbr') return '\u200B';
  if (tag === 'img') return imgTag(node);
  if (tag === 'svg' && keepSvg) return svgTag(node);
  if (['svg', 'script', 'style', 'button', 'iframe'].includes(tag)) return '';
  if (tag === 'a') {
    const t = $(node).attr('title');
    return `<a href="${esc(href($(node).attr('href')))}"${t ? ` title="${esc(t)}"` : ''}>${inner}</a>`;
  }
  if (tag === 'b' || tag === 'strong') return `<strong>${inner}</strong>`;
  if (tag === 'i' || tag === 'em') return `<em>${inner}</em>`;
  if (['sup', 'sub', 'u'].includes(tag)) return `<${tag}>${inner}</${tag}>`;
  if (tag === 'span' && $(node).hasClass('sr-only')) return '';
  if (tag === 'span' && $(node).hasClass('h4')) return `<strong>${inner}</strong>`;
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
// an image opening a paragraph (or its leading strong) is hoisted to the paragraph's start, the
// position a float takes on the source
function hoistLead(html) {
  const m = html.match(/^((?:<(?:strong|em)>)+)(<img [^>]*>)/);
  return m ? `${m[2]}${m[1]}${html.slice(m[0].length)}` : html;
}
const cell = (html) => `<div>${html}</div>`;
const block = (name, rows) => `<div class="${name}">${rows.map((r) => `<div>${r.map(cell).join('')}</div>`).join('')}</div>`;
const metaBlock = (style) => (style ? block('section-metadata', [['style', style]]) : '');
const heading = (h) => (h && h.length ? `<${h.get(0).tagName}>${inl(h)}</${h.get(0).tagName}>` : '');
// a CTA as authored: strong + em = accent (gold), em = secondary (outline), strong = primary
function cta(a) {
  const c = $(a).attr('class') || '';
  const link = `<a href="${esc(href($(a).attr('href')))}">${txt(a)}</a>`;
  if (/btn-cta/.test(c)) return `<p><strong><em>${link}</em></strong></p>`;
  if (/btn-outline/.test(c)) return `<p><em>${link}</em></p>`;
  return `<p><strong>${link}</strong></p>`;
}
// a player: its cover picture and its link (the link text is the player's title), auto-blocked
function video(box) {
  const cover = $(box).find('img').get(0);
  const fr = $(box).find('iframe');
  const src = $(box).attr('data-embed') || fr.attr('src');
  return `${cover ? `<p>${imgTag(cover)}</p>` : ''}<p><a href="${esc(src)}">${esc(T(fr.attr('title') || $(cover).attr('alt') || ''))}</a></p>`;
}
// a table: one row per tr, one cell per th/td; a rowspan cell is written once, the rows it spans
// get an empty cell in its column
let nested = 0;
function table(t) {
  const trs = $(t).find('tr').toArray().filter((tr) => $(tr).closest('table').get(0) === t);
  if (!trs.length || !T($(t).text())) return '';
  const pending = [];
  let spans = 0;
  const rows = trs.map((tr) => {
    const cells = [];
    let col = 0;
    $(tr).children('th, td').each((_, c) => {
      while (pending[col] > 0) { pending[col] -= 1; cells.push(''); col += 1; }
      const rs = +($(c).attr('rowspan') || 1);
      if (rs > 1) { pending[col] = rs - 1; spans += 1; }
      const kids = $(c).children().toArray();
      // eslint-disable-next-line no-use-before-define
      cells.push(kids.some((k) => !INLINE.has(k.tagName)) ? flow(c) : inl(c));
      col += 1;
    });
    while (col < pending.length) { if (pending[col] > 0) { pending[col] -= 1; cells.push(''); } col += 1; }
    return cells;
  });
  if (spans) warn.push(`table: ${spans} row-spanning cell(s) written once with empty cells below (the table block draws no spans)`);
  if (nested) warn.push('table inside an accordion answer: a block nested in a block cell (the accordion has to decorate it)');
  return block($(trs[0]).children('th').length ? 'table' : 'table no-header', rows);
}

// ---------- flow: block-level children → html (p / h* / lists / blockquote / images / players);
// mixed inline runs become paragraphs; CTAs become CTA paragraphs; empty paragraphs go
function flow(root) {
  const out = [];
  let run = [];
  const flush = () => {
    const h = tidy(run.map(inline).join(''));
    run = [];
    if (h && h !== '<br>') out.push(`<p>${hoistLead(h)}</p>`);
  };
  ($(root).get(0)?.children || []).forEach((n) => {
    if (n.type === 'text') { run.push(n); return; }
    if (n.type !== 'tag') return;
    const $n = $(n);
    const tag = n.tagName;
    if (['script', 'style', 'noscript', 'label', 'select', 'form'].includes(tag)) return;
    if ($n.is('a.btn')) { flush(); out.push(cta(n)); return; }
    if (tag === 'img' && /align-|float-/.test($n.attr('class') || '')) { flush(); out.push(`<p>${imgTag(n)}</p>`); return; }
    if (INLINE.has(tag)) { run.push(n); return; }
    flush();
    if (tag === 'table') { out.push(table(n)); return; }
    if (tag === 'hr') {
      if (nested) out.push('<hr>'); // a rule inside a block cell (a top-level one is a section break)
      else warn.push('<hr> inside a copy run (a DA section break): not encoded, decide (section style ruled?)');
      return;
    }
    if (/^h[1-6]$/.test(tag)) { out.push(`<${tag}>${inl(n)}</${tag}>`); return; }
    if (tag === 'p') { const h = inl(n); if (h && h !== '<br>') out.push(`<p>${hoistLead(h)}</p>`); return; }
    if (tag === 'ul' || tag === 'ol') {
      // inside a floated copy block, a source check-mark list (ul.circle--check; the render drops
      // the class) → each item opens with :check: (copy styles it as the source's check circle)
      const first = T($n.children('li').first().text());
      const check = inCopy && $src && first && $src('ul.circle--check').filter((_, u) => T($src(u)
        .children('li').first().text()) === first).length ? ':check: ' : '';
      out.push(`<${tag}>${$n.children('li').map((_, li) => `<li>${check}${inl(li)}</li>`).get().join('')}</${tag}>`);
      return;
    }
    if ($n.hasClass('video')) { out.push(video(n)); return; }
    if (tag === 'blockquote') { out.push(`<blockquote>${flow(n)}</blockquote>`); return; }
    if (['div', 'section', 'article', 'figure', 'address'].includes(tag)) {
      if ($n.hasClass('stacked') && !nested) {
        // region lists side by side from 992px (as eds-listing.mjs): columns (lists), a cell each
        out.push(block('columns lists', [$n.children().toArray().map((k) => flow(k))]));
        return;
      }
      if ($n.hasClass('stacked')) warn.push('.stacked lists flattened (the source sets them side by side from 992px)');
      const kids = $n.children().toArray();
      // a card footer holding only buttons: one CTA paragraph per button
      if (kids.length && kids.every((k) => $(k).is('a.btn')) && !T($n.clone().children().remove().end().text())) {
        kids.forEach((k) => out.push(cta(k)));
        return;
      }
      if (kids.every((k) => INLINE.has(k.tagName))) {
        const h = inl(n);
        if (h && h !== '<br>') out.push(`<p>${hoistLead(h)}</p>`);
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
let inCopy = false;
function copyModule(el) {
  const sides = floats(el);
  if (!sides.length) return flow(el);
  if (sides.length > 1) warn.push('a copy run floats images both ways; encoded with the first side');
  // the source sets a wider gap on its floated image (style="margin-left|right: 50px") → `gap`
  const alt = $(el).find('img[class*="align-"]').first().attr('alt');
  const style = $src && alt ? $src('img[class*="align-"]').filter((_, i) => $src(i).attr('alt') === alt).first().attr('style') || '' : '';
  const gap = /margin-(left|right):\s*50px/.test(style) ? ' gap' : '';
  inCopy = true;
  const body = flow(el);
  inCopy = false;
  return block(`copy ${sides[0]}${gap}`, [[body]]);
}
// a copy run opened and closed by a rule: the rules belong to the section (style ruled)
function ruled(el) {
  const kids = $(el).children().toArray();
  return kids.length > 2 && kids[0].tagName === 'hr' && kids[kids.length - 1].tagName === 'hr'
    && !$(kids.slice(1, -1)).filter('hr').length;
}
function masthead(el) {
  const img = $(el).find('img').get(0);
  if (!$(el).hasClass('masthead--cover') || T($(el).text())) warn.push('masthead other than an image-only cover: encoded as its image only');
  return block('masthead cover', [[img ? imgTag(img) : '']]);
}
function termStart(el) {
  const icon = $(el).find('img').get(0);
  const items = $(el).find('.term-start__item');
  const dates = items.length ? items.map((_, i) => `<p>${inl(i)}</p>`).get().join('') : flow($(el).find('.term-start__dates'));
  return block('term-start', [[icon ? imgTag(icon) : '', dates]]);
}
function ctaRow(el) {
  return block('cta-row', [[$(el).find('a.btn').map((_, a) => cta(a)).get().join('')]]);
}
function panels(el) {
  const $d = $(el);
  const mods = (($d.attr('class') || '').match(/deck--cols-\d/g) || []).map((m) => m.slice(6));
  const rows = [];
  const h = $d.children('.deck__head').find('h2, h3').first();
  if (h.length) rows.push([heading(h)]);
  $d.find('.panel').each((_, p) => {
    const $p = $(p);
    let html = '';
    $p.children().each((__, c) => {
      const $c = $(c);
      if (/^h[1-6]$/.test(c.tagName) && $c.find('svg').length) {
        // a step: the icon inside the step heading, as on the source (h3 > svg + text)
        html += `<${c.tagName}>${svgTag($c.find('svg').get(0))}${inl(c)}</${c.tagName}>`;
      } else html += flow($('<div>').append($c.clone()));
    });
    // a source stat card (p centered: span.h6 label <br> span.h2 figure; the render drops the
    // spans) → label and figure as their own paragraphs, `panels (stat)`
    const stat = $src && $src('p[style*="center"]').filter((_, q) => $src(q).children('span.h6').length
      && $src(q).children('span.h2').length && T($p.text()) === T($src(q).text())).first();
    if (stat && stat.length) {
      html = `<p>${esc(T(stat.children('span.h6').text()))}</p><p>${esc(T(stat.children('span.h2').text()))}</p>`;
      if (!mods.includes('stat')) mods.push('stat');
    }
    rows.push([html]);
  });
  return block(`panels ${mods.join(' ')}`.trim(), rows);
}
// minimal cards whose text the source centers (as eds-listing.mjs: a `.text-center` wrapper or an
// inline `text-align: center` on every paragraph or on a wrapper of it) — the render drops the
// alignment, so the capture decides: the deck's first card matched to its source `.card-minimal`
const SRC_HTML = `stardust/current/pages/${SLUG}.html`;
const $src = existsSync(SRC_HTML) ? cheerio.load(readFileSync(SRC_HTML, 'utf8')) : null;
function minimalCentered($d) {
  if (!$src) return false;
  const first = T($d.find('.card-item__body').first().text()).slice(0, 60);
  if (!first) return false;
  const card = $src('.card-minimal').filter((_, c) => T($src(c).find('.card-text').text())
    .includes(first)).first();
  const ps = card.find('.card-text p');
  return ps.length > 0 && ps.toArray().every((q) => /text-align:\s*center/.test($src(q).attr('style') || '')
    || $src(q).closest('.text-center, [style*="text-align: center"]').length > 0);
}
function deck(el) {
  const $d = $(el);
  const mods = (($d.attr('class') || '').match(/deck--(cols-\d|gray|minimal|center)/g) || []).map((m) => m.slice(6));
  const rows = [];
  const h = $d.children('.deck__head').find('h2, h3').first();
  if (h.length) rows.push([heading(h)]);
  const kind = { articles: 'stories', tiles: 'tiles', logos: 'logos' }[(($d.attr('class') || '').match(/deck--(articles|tiles|logos)\b/) || [])[1]] || 'cards';
  // the source's full-bleed color-block cards (.card-full-bleed: the image edge to edge, no inset)
  // → `bleed`, keyed by the first card image's alt
  const alt0 = $d.find('.deck__cell img').first().attr('alt');
  if (kind === 'cards' && $src && alt0 && $src('img').filter((_, i) => $src(i).attr('alt') === alt0)
    .first().closest('.card-full-bleed').length) mods.push('bleed');
  let linkTitles = false;
  // every card titled by a link alone (the source's .card-content h2 a: a bold 16px body link)
  const titles = $d.find('.card-item__body').map((_, b) => $(b).find('h2, h3, h4').filter((__, h) => T($(h).clone().find('svg').remove().end().text())).first().get(0)).get();
  if (titles.length && titles.every((h) => $(h).children('a').length === 1
    && T($(h).text()) === T($(h).children('a').text()))) linkTitles = true;
  keepSvg = true;
  nested += 1; // a rule inside a card cell stays in the cell
  $d.find('.deck__cell').each((_, cellEl) => { rows.push(cardRow($(cellEl).children().get(0))); });
  keepSvg = false;
  nested -= 1;
  const foot = $d.children('.deck__foot').find('a').get(0);
  if (foot) rows.push([cta(foot)]);
  if ($d.find('.card-item .video').length) mods.push('video');
  if (linkTitles) mods.push('link-titles');
  if (mods.includes('minimal') && !mods.includes('center') && minimalCentered($d)) mods.push('center');
  // a story deck whose first story spans the row on the source (col-lg-12, then col-lg-4 cells; the
  // render reads it as cols-1) → `lead` (+ `news` when the stories carry bylines), as the newsroom
  if (kind === 'stories' && $src) {
    const first = T($d.find('.story__body').first().find('h2, h3, h4').first().text()).slice(0, 50);
    const card = first ? $src('.card').filter((_, c) => T($src(c).find('h2, h3, h4').first().text()).startsWith(first)).first() : null;
    const cols = card ? card.closest('.card-deck-body').children('[class*="col-"]') : null;
    if (cols && cols.length > 1 && /col-lg-12/.test(cols.first().attr('class') || '')
      && /col-lg-4/.test($src(cols.get(1)).attr('class') || '')) {
      mods.splice(0, mods.length, ...mods.filter((m) => !/^cols-/.test(m)), 'lead');
      if (card.closest('.card-deck-body').find('.byline').length) mods.push('news');
    } else if (card && card.find('.byline-date').length && !card.find('.byline-author').length) {
      // a related-articles deck whose cards carry a date + category byline (www .byline: 0.8rem
      // lines under the title) → `byline`
      mods.push('byline');
    }
  }
  return block(`deck ${kind} ${mods.join(' ')}`.trim(), rows);
}
// one deck row per card (the listing's cells): tile = picture | story = picture, title + text | card-item =
// media, body (a video card: its cover linked to the player) | quote = portrait, text
function cardRow(card) {
  const $c = $(card);
  if ($c.hasClass('tile')) return [$c.find('img').map((_, i) => imgTag(i)).get().join('')];
  if ($c.hasClass('story')) {
    const img = $c.find('.story__media img').get(0);
    const h = $c.find('.story__body').children('h2, h3, h4').first();
    return [img ? imgTag(img) : '', `<${h.get(0).tagName}>${inl(h)}</${h.get(0).tagName}>${flow($c.find('.story__text'))}`];
  }
  if ($c.hasClass('card-item')) {
    const img = $c.find('.card-item__media img').get(0);
    // a heading's inline svg icon → :icon-<heading slug>: (as eds-listing.mjs; the deck draws such a
    // title as the source's centred display line); the svg is written to icons/<name>.svg when missing
    $c.find('h2 svg, h3 svg, h4 svg').each((_, s) => {
      const h = $(s).closest('h2, h3, h4').clone();
      h.find('svg').remove();
      const $s = $(s).clone();
      if (!$s.attr('xmlns')) $s.attr('xmlns', 'http://www.w3.org/2000/svg');
      $s.removeAttr('aria-hidden').removeAttr('focusable').removeAttr('class');
      const svg = `${$.html($s)}\n`;
      // an icon-only heading has no text to name it: the svg's content hash does
      const slug = T(h.text()).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        || createHash('sha256').update(svg).digest('hex').slice(0, 8);
      const name = `icon-${slug}`;
      if (!existsSync(`icons/${name}.svg`) && !DRY) {
        writeFileSync(`icons/${name}.svg`, svg);
        warn.push(`icon written: icons/${name}.svg`);
      }
      $(s).replaceWith(`:${name}: `);
    });
    // a video card (its player in the media slot, or in the body between two rules): the cover
    // only, as eds-listing.mjs (a player link in a block cell is auto-blocked by the delivery — D1;
    // an <hr> in a cell breaks the section — dropped); the deck takes the `video` variant
    const vid = $c.find('.card-item__media .video, .card-item__body .video').get(0);
    if (vid) {
      const cover = img || $(vid).find('img').get(0);
      const $b = $c.find('.card-item__body').first().clone();
      $b.find('.video, hr').remove();
      return [cover ? imgTag(cover) : '', flow($b)];
    }
    return [img ? imgTag(img) : '', flow($c.find('.card-item__body'))];
  }
  if ($c.hasClass('quote')) {
    const img = $c.find('.quote__media img').get(0);
    return [img ? imgTag(img) : '', flow($c.find('.quote__text'))];
  }
  warn.push(`unhandled card <${card?.tagName} class="${$c.attr('class') || ''}">`);
  return [flow(card)];
}
function quotes(el) {
  const $q = $(el);
  const mods = (($q.attr('class') || '').match(/quotes--(inline|gray|cols-\d)/g) || []).map((m) => m.slice(8));
  // the listing's defaults: media quotes three across, inline quotes two across (only another count is a variant)
  const dflt = mods.includes('inline') ? 'cols-2' : 'cols-3';
  if (mods.includes(dflt)) mods.splice(mods.indexOf(dflt), 1);
  const rows = [];
  const h = $q.children('.quotes__head').find('h2, h3').first();
  if (h.length) rows.push([heading(h)]);
  $q.find('.quote').each((_, c) => { rows.push(cardRow(c)); });
  // inline quotes whose source portrait floats (style="float: left|right") → the deck's
  // `left` / `right` (the render drops the inline style)
  const alt = $q.find('.quote img').first().attr('alt');
  if (mods.includes('inline') && $src && alt) {
    const style = $src('img').filter((_, i) => $src(i).attr('alt') === alt).first().attr('style') || '';
    const side = style.match(/float:\s*(left|right)/)?.[1];
    if (side) mods.push(side);
  }
  // a source card group with a minimal header (.card-group-header-minimal: the title on white,
  // no title bar) → `plain`
  if ($src && h.length && $src('.card-group-header-minimal').filter((_, g) => T($src(g)
    .find('.card-group-header h2, .card-group-header h3').first().text()) === T(h.text())).length) mods.push('plain');
  return block(`deck quotes ${mods.join(' ')}`.trim(), rows);
}
// listing's hero box: picture row | h1 (+ second line as <br><em>) and lead / CTAs
function heroBox(el) {
  const img = $(el).find('img').first().get(0);
  const lead = $(el).find('.hero-box__copy').first();
  const ctas = (lead.length ? flow(lead) : '') + $(el).find('a.btn').map((_, a) => cta(a)).get().join('');
  const sub = $(el).find('.hero-box__sub').first();
  // the source's Page Headline puts its small line ABOVE the title (h1 > span.top + span.main; the
  // render reverses them) → `hero (box, kicker)`: <em> first, then the title
  const top = $src ? $src('h1 > span.top').first() : null;
  if (sub.length && top && top.length && $src('h1 > span.main').length
    && T(top.text()) === T(sub.text())) {
    const h = `<em>${inl(sub)}</em><br>${inl($(el).find('.hero-box__title').first())}`;
    return block('hero box kicker', [[img ? imgTag(img) : ''], [`<h1>${h}</h1>${ctas}`]]);
  }
  if (sub.length) {
    const h = `${inl($(el).find('.hero-box__title').first())}<br><em>${inl(sub)}</em>`;
    return block('hero box subtitle', [[img ? imgTag(img) : ''], [`<h1>${h}</h1>${ctas}`]]);
  }
  return block('hero box', [[img ? imgTag(img) : ''], [`<h1>${inl($(el).find('h1').first())}</h1>${ctas}`]]);
}
// a cover masthead whose overlay holds the page title
function mastheadTitle(el) {
  const img = $(el).find('img').get(0);
  const sub = $(el).find('.masthead__sub').first();
  const h = `${inl($(el).find('.masthead__main').first())}${sub.length ? `<br><em>${inl(sub)}</em>` : ''}`;
  return block(`masthead cover title${sub.length ? ' subtitle' : ''}`, [[img ? imgTag(img) : ''], [`<h1>${h}</h1>`]]);
}
// listing's boxed video card: feature (boxed), its player authored right after the block
function mediaCard(el) {
  const body = $(el).find('.media-card__body').first();
  const vid = $(el).find('.media-card__media .video').get(0);
  return block('feature boxed', [['', flow(body)]]) + (vid ? video(vid) : '');
}
// as eds-article.mjs: the carousel block holds the title row; each slide's player (auto-blocked)
// and caption follow it as default content (D1: no player link in a block cell)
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
function inquiry(el) {
  const $q = $(el);
  const rows = [[`<h2>${inl($q.find('.inquiry__title').first())}</h2>`]];
  $q.find('form').children().each((_, c) => {
    const $c = $(c);
    if ($c.is('[hidden]') || $c.hasClass('sr-only') || !$c.hasClass('inquiry__field')) return;
    const sel = $c.find('select').first();
    const btn = $c.find('button').first();
    const small = $c.find('small').first();
    if (sel.length) {
      rows.push([`<p>${esc(T($c.find('label').first().text()))}</p>`, '<p>select</p>',
        `<ul>${sel.find('option').map((__, o) => `<li>${txt(o)}</li>`).get().join('')}</ul>`]);
    } else if ($c.find('input[type=radio], input[type=checkbox]').length) {
      const type = $c.find('input[type=radio]').length ? 'radio' : 'checkbox';
      rows.push([`<p>${esc(T($c.find('legend').first().text()))}</p>`, `<p>${type}</p>`,
        `<ul>${$c.find('fieldset label').map((__, l) => `<li>${txt(l)}</li>`).get().join('')}</ul>`]);
    } else if ($c.find('input').length) {
      rows.push([`<p>${esc(T($c.find('label').first().text()))}</p>`, `<p>${esc($c.find('input').attr('type') || 'text')}</p>`]);
    } else if (btn.length) {
      rows.push([`<p>${txt(btn)}</p>`, '<p>submit</p>']);
    } else if (small.length) {
      rows.push([`<p>${inl(small)}</p>`]);
    } else if (T($c.text())) warn.push('inquiry: unhandled field');
  });
  return block('inquiry', rows);
}
function feature(el) {
  const $f = $(el);
  if ($f.hasClass('feature--text') && !$f.hasClass('feature--card')) return flow($f.find('.feature__body'));
  const img = $f.find('.feature__media img').get(0);
  let variant = '';
  if ($f.hasClass('feature--card')) variant = $f.hasClass('feature--gray') ? ' card gray' : ' card';
  // a source teaser card (img.img-background at the 439×275 teaser crop, about-us/why-snhu) sets
  // its media narrower than the boxed card's 5/12 column → `teaser`
  const alt = img ? $(img).attr('alt') : '';
  if (variant === ' card' && $src && alt && $src('img.img-background').filter((_, i) => $src(i).attr('alt') === alt
    && $src(i).attr('width') === '439').length) variant += ' teaser';
  return block(`feature${variant}`, [[img ? imgTag(img) : '', flow($f.find('.feature__body'))]]);
}
function textCard(el) {
  const img = $(el).children('img').first();
  const side = (img.attr('class') || '').match(/(?:float|align)-(left|right)/)?.[1];
  // no portrait: the source's bordered Card (h2 + copy + inline buttons) → `text-card (box)`
  if (!$(el).find('img').length) return block('text-card box', [[flow(el)]]);
  // the source draws this portrait at 125px (width="125": the SNHU Explains icon, a stat badge),
  // not the 150px default → `small`
  const alt = $(el).find('img').first().attr('alt');
  const small = $src && alt && $src('img').filter((_, i) => $src(i).attr('alt') === alt).first().attr('width') === '125';
  const mods = [side, small ? 'small' : ''].filter(Boolean).join(' ');
  return block(mods ? `text-card ${mods}` : 'text-card', [[flow(el)]]);
}

// an accordion answer holding tables → its own fragment document (as eds-article.mjs): one section
// per run between <hr> rules, tables as top-level blocks, Robots noindex; the answer cell carries
// the fragment link (no block nested in a block cell); returns the root-relative fragment path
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
  const secs = parts.map((p) => flow($('<div></div>').append(p.map((n) => $(n).clone()))))
    .filter(Boolean);
  nested = saved;
  secs[secs.length - 1] = `${secs[secs.length - 1] || ''}${block('metadata', [['Robots', 'noindex']])}`;
  let fpath = `/fragments/static/${name}`;
  for (let k = 2; fragments.some((f) => f.path === fpath); k += 1) {
    fpath = `/fragments/static/${name}-${k}`;
  }
  fragments.push({ path: fpath, html: secs });
  return fpath;
}
function faq(el) {
  const rows = [];
  const h = $(el).children('h2, h3').first();
  if (h.length) rows.push([heading(h)]);
  nested += 1;
  $(el).find('.faq__item').each((_, it) => {
    const q = $(it).find('.faq__title').first().clone();
    q.find('.faq__icon').remove();
    const qh = $(it).find('.faq__heading').first().get(0)?.tagName;
    const qt = /^h[1-6]$/.test(qh || '') ? qh : 'p';
    const panel = $(it).find('.faq__panel > .copy').first();
    const $a = panel.length ? panel : $(it).find('.faq__panel');
    if ($a.find('table').length) {
      const fp = fragment($a, T(q.text()));
      rows.push([`<${qt}>${inl(q)}</${qt}>`, `<p><a href="${fp}">${fp}</a></p>`]);
      return;
    }
    rows.push([`<${qt}>${inl(q)}</${qt}>`, flow($a)]);
  });
  nested -= 1;
  // the source serves its first item open (the first trigger aria-expanded="true", e.g.
  // about-us/ai-at-snhu) → `accordion (classic, open)`; the render drops the state
  const firstQ = T($(el).find('.faq__item .faq__title').first().text());
  const openFirst = $src && firstQ && $src('.accordion').toArray().some((acc) => {
    const t = $src(acc).find('.accordion-trigger').first();
    return t.attr('aria-expanded') === 'true' && T(t.find('.accordion-title').text()) === firstQ;
  });
  return block(openFirst ? 'accordion classic open' : 'accordion classic', rows);
}
function linkCard(el) {
  const h = $(el).find('h2, h3').first();
  const ht = h.get(0)?.tagName || 'h2';
  return block('link-card', [[`<${ht}>${inl(h)}</${ht}>`],
    [`<ul>${$(el).find('li a').map((_, a) => `<li><a href="${esc(href($(a).attr('href')))}">${txt(a)}</a></li>`)
      .get().join('')}</ul>`]]);
}
function finder(el) {
  const rows = [[`<h2>${inl($(el).find('.finder__title, h2').first())}</h2>`]];
  $(el).find('.finder__field').each((_, f) => {
    const sel = $(f).find('select');
    if (sel.length) {
      rows.push([`<p>${esc(T($(f).find('label').text()))}</p>`,
        `<ul>${sel.find('option').map((__, o) => `<li>${txt(o)}</li>`).get().join('')}</ul>`]);
      return;
    }
    const a = $(f).find('a').get(0);
    if (a) rows.push([cta(a)]);
  });
  return block('finder', rows);
}
function contact(el) {
  const h = $(el).find('h2, h3').first();
  const rows = [[heading(h) || '<h2></h2>']];
  const addr = $(el).find('address').first().length ? $(el).find('address').first() : $(el).find('.contact__body');
  // as eds-article.mjs: one source contact card per label line (the render stacks them in one
  // address) → a row each, `contact (groups)`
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
  // a source card deck of contact cards (one <p> per card, each led by its bold name line) →
  // a row each, `contact (groups)` (student-experience/career)
  const ps = addr.children('p').get();
  if (ps.length > 1 && ps.length === kids.length
    && ps.every((p) => $(p).children().first().is('strong') && $(p).find('a').length)) {
    ps.forEach((p) => rows.push([flow($('<div></div>').append($(p).clone()))]));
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
const content = main.find('.static__content').first();
const aside = main.find('.static__aside').first();
if (!content.length) warn.push('no .static__content column in the render');

const done = new Set();
main.children('.masthead').each((_, m) => { buf += $(m).hasClass('masthead--title') ? mastheadTitle(m) : masthead(m); close('full-width'); });
content.children().each((_, m) => {
  const $m = $(m);
  const cls = $m.attr('class') || '';
  if ($m.is('nav.breadcrumb')) {
    const crumbs = $m.find('a').map((__, a) => `<li><a href="${esc(href($(a).attr('href')))}">${txt(a)}</a></li>`).get().join('');
    buf += block('breadcrumb', [[`<ul>${crumbs}</ul>`]]);
  } else if (m.tagName === 'h1') buf += `<h1>${inl(m)}</h1>`;
  else if ($m.hasClass('term-start')) buf += termStart(m);
  else if ($m.hasClass('cta-row')) buf += ctaRow(m);
  else if ($m.hasClass('copy') && $m.hasClass('copy--gray')) {
    close();
    buf += copyModule(m);
    close('gray');
  } else if ($m.hasClass('copy') && ruled(m)) {
    close();
    const inner = $('<div>').append($m.children().slice(1, -1).clone());
    buf += flow(inner);
    if (floats(m).length) warn.push('a ruled copy run with floated images: floats not encoded');
    close('ruled');
  } else if ($m.hasClass('copy') && $m.children('hr').length >= 2 && $m.children('hr').length % 2 === 0) {
    // sibling: a copy run holding rule pairs mid-run — each band between two rules is its own section,
    // style ruled (as the archetype's ruled band); the runs around it stay in the current section
    let seg = $('<div>');
    let inRule = false;
    const flushSeg = () => {
      if (seg.children().length || T(seg.text())) {
        if (inRule) { close(); buf += flow(seg); if (floats(seg).length) warn.push('a ruled band with floated images: floats not encoded'); close('ruled'); } else buf += copyModule(seg);
      }
      seg = $('<div>');
    };
    $m.contents().each((__, n) => {
      if (n.type === 'tag' && n.tagName === 'hr') { flushSeg(); inRule = !inRule; return; }
      seg.append($(n).clone());
    });
    flushSeg();
  } else if ($m.hasClass('copy')) buf += copyModule(m);
  else if ($m.hasClass('hero-box')) buf += heroBox(m);
  else if (done.has(m)) { /* consumed with the module before it */ } else if ($m.hasClass('deck') && $m.find('.panel').length && $m.next().hasClass('finder')) {
    // a panel deck whose second gray card is the program finder (the source's card-group-gray row:
    // two col-lg-6 color-block cards) → its own section: panels (…, finder) + finder (panel)
    close();
    buf += panels(m).replace('<div class="panels ', '<div class="panels finder ');
    buf += finder($m.next().get(0)).replace('<div class="finder">', '<div class="finder panel">');
    done.add($m.next().get(0));
    close();
  } else if ($m.hasClass('deck') && $m.find('.panel').length) buf += panels(m);
  else if ($m.hasClass('quotes')) buf += quotes(m);
  else if ($m.hasClass('media-card')) buf += mediaCard(m);
  else if ($m.hasClass('video-carousel')) {
    // the carousel moves every sibling after it in its section into its slides: its own section
    close();
    buf += videoCarousel(m);
    close();
  }
  else if ($m.hasClass('deck')) buf += deck(m);
  else if ($m.hasClass('feature')) buf += feature(m);
  else if ($m.hasClass('text-card')) buf += textCard(m);
  else if ($m.hasClass('faq')) buf += faq(m);
  else if ($m.hasClass('finder')) buf += finder(m);
  else if (m.tagName === 'table') buf += table(m);
  else warn.push(`unhandled module <${m.tagName} class="${cls}">`);
});
close();
aside.children().each((_, m) => {
  const $m = $(m);
  if ($m.hasClass('contact')) buf += contact(m);
  else if ($m.hasClass('finder')) buf += finder(m);
  else if ($m.hasClass('related')) buf += linkCard(m);
  else if ($m.hasClass('aside-cta')) buf += $m.find('a.btn').map((__, a) => cta(a)).get().join('');
  else if ($m.hasClass('feature') && !$m.find('.feature__media img').length
    && $m.find('.feature__body').children('h2, h3').length) {
    // a sidebar card with no media under a heading (the source's card-header box, e.g. Contact Us)
    // → contact: the heading row, then the body
    const body = $m.find('.feature__body').first().clone();
    const h = body.children('h2, h3').first();
    const head = heading(h);
    h.remove();
    buf += block('contact', [[head], [flow(body)]]);
  } else if ($m.hasClass('feature')) buf += feature(m);
  else if ($m.hasClass('text-card')) buf += textCard(m);
  else if ($m.hasClass('inquiry')) buf += inquiry(m);
  else warn.push(`unhandled aside module <${m.tagName} class="${$m.attr('class') || ''}">`);
});
close('aside');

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

const mediaOut = `stardust/.work/rollout/static/${SLUG}-media.json`;
if (DRY) {
  console.log(doc);
} else {
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, doc);
  fragments.forEach((f) => {
    const file = `content${f.path}.html`;
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, `<body>\n  <header></header>\n  <main>\n${f.html.map((x) => `    <div>${x}</div>`).join('\n')}\n  </main>\n  <footer></footer>\n</body>\n`);
    console.error(`eds-static: ${SLUG} fragment → ${file}`);
  });
  mkdirSync(path.dirname(mediaOut), { recursive: true });
  writeFileSync(mediaOut, `${JSON.stringify([...manifest.values()].map((file) => ({ file })), null, 2)}\n`);
}
console.error(`eds-static: ${SLUG} from ${FROM} → ${OUT} (${sections.length} sections, ${manifest.size} media to upload under media/${SCOPE})`);
warn.forEach((w) => console.error(`eds-static: warn: ${w}`));
