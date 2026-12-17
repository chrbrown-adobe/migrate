#!/usr/bin/env node
// eds-listing.mjs — encode a `listing` page (classic template: content column + sidebar) as its DA
// document.
//
// Input: the page's prototype-shaped render — stardust/migrated/<path>/index.html (migrate's render)
// when present, else stardust/prototypes/<slug>-proposed.html (build-listing.mjs), or --from <file>.
// Strings, hrefs and alts are carried verbatim from that render (itself verbatim from the capture);
// nothing is reworded. Output: content/<path>.html (/a/b → content/a/b.html) plus the media manifest
// the upload needs (stardust/.work/rollout/listing/<slug>-media.json).
//
// Encoding (page metadata `Template: classic`; the sidebar is the section styled `aside`):
//   nav.breadcrumb → breadcrumb (a --wide trail: breadcrumb (wide) in its own full-width section)
//   | .hero-box → hero (box)
//   .copy → default content; a .copy holding floated images (img.align-left/right) → copy (left|right)
//   (the float side is the block's variant); .copy--gray → its own section, style gray
//   .feature → feature (media | body); .feature--text → default content
//   .media-card--bleed / --boxed → feature (bleed | boxed); its player is authored right after the
//   block as default content (auto-blocked to video) and taken into the empty media cell
//   .deck--areas/tiles/logos/faculty/articles → deck (areas | tiles | logos | profiles | stories):
//   a title row, one row per card (cells: title heading | picture | body), an optional CTA row;
//   .quotes → deck (quotes)
//   .faq → accordion (classic) with its h2 title row (question | answer)
//   aside .finder → finder (title, one row per select: label | option list, CTA row);
//   aside .contact → contact (title, address lines)
//   .term-start → term-start (icon | one paragraph per date [| CTA paragraph])
//   a minimal card deck of media + linked title only → deck (cards, …, minimal, linked)
// Sibling modules (build-listing.mjs sibling mode): .hero-box--sub → hero (box, subtitle), the
//  subtitle
// an <em> line after a <br> in the h1 | .deck--cards → deck (cards, cols-N[, gray][, minimal]),
//  rows
//   media | body | .quotes--inline → deck (quotes, inline[, gray][, cols-1]) | .feature--card →
// feature (card[, gray]) | .programs → programs (caption | level, then program link | concentration
// list) | aside .aside-quote → deck (quotes, aside) | aside .related-links → related-links (title,
//   list) | aside .inquiry → inquiry (lead form UI: title, label | type [| options] rows, submit,
//   consent) | .pf-tool → program-finder (key rows, filter groups, one row per program)
// Links: internal hrefs are written absolute on the source host (https://www.snhu.edu/<path>);
// localize-links.mjs then turns the ones that resolve in content/ root-relative.
//
// usage: node stardust/scripts/local/eds-listing.mjs <slug> [--from <render.html>] [--out <file>]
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
const SCOPE = opt('--scope') || 'listing';
const ORG = 'aemcoder';
const REPO = 'e6d01cfb';
const SOURCE = 'https://www.snhu.edu';

const state = JSON.parse(readFileSync('stardust/state.json', 'utf8'));
const pageRow = state.pages.find((p) => p.slug === SLUG);
if (!pageRow) { console.error(`eds-listing: ${SLUG} is not a stardust/state.json page`); process.exit(2); }
const pagePath = new URL(pageRow.url).pathname.replace(/\/$/, '');
const candidates = [opt('--from'), `stardust/migrated${pagePath}/index.html`,
  `stardust/prototypes/${SLUG}-proposed.html`].filter(Boolean);
const FROM = candidates.find((f) => existsSync(f));
if (!FROM) {
  console.error(`eds-listing: no render for ${SLUG} (looked at ${candidates.join(', ')}); run migrate.mjs render or build-listing.mjs first`);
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
  if (node.type === 'text') return node.data.replace(/[ \t\n\r\f]+/g, ' ');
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
  if (['sup', 'sub'].includes(tag)) return `<${tag}>${inner}</${tag}>`;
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
      .replace(/<(strong|em|sup|sub)>\s*<\/\1>/g, '');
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

// a CTA as authored: strong + em = accent (gold), em = secondary (outline), strong = primary
function cta(a) {
  const c = $(a).attr('class') || '';
  const link = `<a href="${esc(href($(a).attr('href')))}">${txt(a)}</a>`;
  if (/btn-cta/.test(c)) return `<p><strong><em>${link}</em></strong></p>`;
  if (/btn-outline/.test(c)) return `<p><em>${link}</em></p>`;
  return `<p><strong>${link}</strong></p>`;
}
const isCta = (el) => $(el).is('a.btn');
// a player: its cover picture and its link (the link text is the player's title), auto-blocked
function video(box) {
  const cover = $(box).find('img').get(0);
  const fr = $(box).find('iframe');
  const src = $(box).attr('data-embed') || fr.attr('src');
  return `${cover ? `<p>${imgTag(cover)}</p>` : ''}<p><a href="${esc(src)}">${esc(T(fr.attr('title') || $(cover).attr('alt') || ''))}</a></p>`;
}

// ---------- flow: block-level children → html (p / h* / lists / images); mixed inline runs become
// paragraphs; CTAs become CTA paragraphs; empty paragraphs go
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
    if (isCta(n)) { flush(); out.push(cta(n)); return; }
    if (tag === 'img' && /align-/.test($n.attr('class') || '')) { flush(); out.push(`<p>${imgTag(n)}</p>`); return; }
    if (INLINE.has(tag)) { run.push(n); return; }
    flush();
    if (/^h[1-6]$/.test(tag)) { out.push(`<${tag}>${inl(n)}</${tag}>`); return; }
    if (tag === 'p') { const h = inl(n); if (h && h !== '<br>') out.push(`<p>${hoistLead(h)}</p>`); return; }
    if (tag === 'ul' || tag === 'ol') {
      out.push(`<${tag}>${$n.children('li').map((_, li) => `<li>${inl(li)}</li>`).get().join('')}</${tag}>`);
      return;
    }
    if ($n.hasClass('video')) { out.push(video(n)); return; }
    if (['div', 'section', 'article', 'figure', 'address', 'blockquote'].includes(tag)) {
      // a div of inline content only is one paragraph
      const kids = $n.children().toArray();
      // stacked lists (two or more wrappers each holding one list) → columns (lists), one cell per
      // list, side by side from 992px as the source's .stacked-uls
      if (kids.length > 1 && kids.every((k) => k.tagName === 'div' && $(k).children().length === 1
        && $(k).children('ul, ol').length === 1)) {
        out.push(block('columns lists', [kids.map((k) => flow(k))]));
        return;
      }
      // a wrapper holding only CTAs (sibling card bodies): each is its own CTA paragraph
      if (kids.length && kids.every((k) => isCta(k))) {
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
    warn.push(`unhandled element <${tag} class="${$n.attr('class') || ''}"> in flow`);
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
  if (!sides.length) return { kind: 'text', html: flow(el) };
  if (sides.length > 1) warn.push('a copy run floats images both ways; encoded with the first side');
  return { kind: 'block', html: block(`copy ${sides[0]}`, [[flow(el)]]) };
}
function heroBox(el) {
  const img = $(el).find('img').first().get(0);
  const h1 = $(el).find('h1').first();
  const lead = $(el).find('.hero-box__copy').first(); // sibling: a lead line under the h1
  const ctas = (lead.length ? flow(lead) : '') + $(el).find('a.btn').map((_, a) =>
      cta(a)).get().join('');
  const sub = $(el).find('.hero-box__sub').first();
  if (sub.length) {
    const h = `${inl($(el).find('.hero-box__title').first())}<br><em>${inl(sub)}</em>`;
    return block('hero box subtitle', [[img ? imgTag(img) : ''], [`<h1>${h}</h1>${ctas}`]]);
  }
  return block('hero box', [[img ? imgTag(img) : ''], [`<h1>${inl(h1)}</h1>${ctas}`]]);
}
function feature(el, variant) {
  const rows = [];
  const head = $(el).children('h2, h3').first();
  if (head.length) rows.push([`<${head.get(0).tagName}>${inl(head)}</${head.get(0).tagName}>`]);
  const mediaEl = $(el).find('[class$="__media"]').first();
  const body = $(el).find('[class$="__body"]').first();
  const vid = mediaEl.find('.video').get(0);
  const img = mediaEl.find('img').get(0);
  let after = '';
  let mediaCell = '';
  if (vid) after = video(vid);
  else if (img) mediaCell = imgTag(img);
  // the media-card render repeats its title (one source h2); a heading repeated back to back goes
  rows.push([mediaCell, flow(body).replace(/(<h([1-6])>[^<]*<\/h\2>)\1/g, '$1')]);
  // a card whose portrait floats in its copy (img.align-left/right): the float side is a variant
  const side = (body.find('img[class*="align-"]').attr('class') || '').match(/align-(left|right)/);
  const v = side && /\bcard\b/.test(variant) ? `${variant} ${side[1]}` : variant;
  return block(`feature ${v}`.trim(), rows) + after;
}
const DECK = {
  areas: 'areas', tiles: 'tiles', logos: 'logos', faculty: 'profiles', articles: 'stories', cards:
      'cards',
};
function cardRow(card) {
  const $c = $(card);
  if ($c.hasClass('tile')) return [$c.find('img').map((_, i) => imgTag(i)).get().join('')];
  if ($c.hasClass('area')) {
    const t = $c.find('.area__title').first();
    const img = $c.find('.area__media img').get(0);
    return [`<h3>${inl(t)}</h3>`, img ? imgTag(img) : '',
      flow($c.find('.area__text')) + $c.find('.area__footer a').map((_, a) => cta(a)).get().join('')];
  }
  if ($c.hasClass('profile')) {
    const img = $c.find('.profile__media img').get(0);
    const b = $c.find('.profile__body');
    const h = b.children('h2, h3, h4').first();
    return [img ? imgTag(img) : '', `<${h.get(0).tagName}>${inl(h)}</${h.get(0).tagName}>${flow(b.find('.profile__text'))}`
      + `${b.find('.profile__footer a').map((_, a) => cta(a)).get().join('')}`];
  }
  if ($c.hasClass('story')) {
    const img = $c.find('.story__media img').get(0);
    const h = $c.find('.story__body').children('h2, h3, h4').first();
    return [img ? imgTag(img) : '', `<${h.get(0).tagName}>${inl(h)}</${h.get(0).tagName}>${flow($c.find('.story__text'))}`];
  }
  if ($c.hasClass('card-item')) {
    const img = $c.find('.card-item__media img').get(0);
    // a heading's inline svg icon → :icon-<heading slug>: when icons/<name>.svg exists
    $c.find('h2 svg, h3 svg, h4 svg').each((_, s) => {
      const h = $(s).closest('h2, h3, h4').clone();
      h.find('svg').remove();
      const name = `icon-${T(h.text()).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
      if (existsSync(`icons/${name}.svg`)) $(s).replaceWith(`:${name}: `);
      else warn.push(`a card heading svg icon has no icons/${name}.svg (dropped)`);
    });
    // a video card keeps its cover only (the deck takes the `video` variant: 16:9); a player link
    // in a block cell is auto-blocked by the delivery into a full-width video — deviation logged
    return [img ? imgTag(img) : '', flow($c.find('.card-item__body'))];
  }
  if ($c.hasClass('quote')) {
    const img = $c.find('.quote__media img').get(0);
    return [img ? imgTag(img) : '', flow($c.find('.quote__text'))];
  }
  warn.push(`unhandled card <${card.tagName} class="${$c.attr('class') || ''}">`);
  return [flow(card)];
}
// minimal cards whose text the source centers (`.text-center` wrapper or an inline
// `text-align: center` on every paragraph) — the render drops the alignment, so the capture
// decides: the deck's first card is matched to its source `.card-minimal` by text
const SRC_HTML = `stardust/current/pages/${SLUG}.html`;
const $src = existsSync(SRC_HTML) ? cheerio.load(readFileSync(SRC_HTML, 'utf8')) : null;
// a boxed media card the source draws as a borderless .card-minimal (matched by body text)
function sourceMinimal($body) {
  if (!$src) return false;
  const first = T($body.find('h2, h3, p').first().text()).slice(0, 60);
  if (!first) return false;
  const card = $src('.card').filter((_, c) => T($src(c).text()).includes(first)).last();
  return card.hasClass('card-minimal');
}
function minimalCentered($d) {
  if (!$src) return false;
  const first = T($d.find('.card-item__body').first().text()).slice(0, 60);
  if (!first) return false;
  const card = $src('.card-minimal').filter((_, c) => T($src(c).find('.card-text').text())
    .includes(first)).first();
  const ps = card.find('.card-text p');
  return ps.length > 0 && ps.toArray().every((q) => /text-align:\s*center/
    .test($src(q).attr('style') || '') || $src(q).closest('.text-center').length > 0);
}
function deck(el) {
  const $d = $(el);
  const quotes = $d.hasClass('quotes');
  const kind = quotes ? 'quotes' : DECK[(($d.attr('class') || '').match(/deck--([a-z]+)/) || [])[1]];
  if (!kind) warn.push(`unknown deck variant <${el.tagName} class="${$d.attr('class') || ''}">`);
  // sibling variants (none on the archetype): layout and surface modifiers after the kind
  const mods = (($d.attr('class') || '').match(/(?:deck|quotes)--(cols-\d|gray|minimal|inline)/g) ||
      [])
    .map((m) => m.replace(/^(deck|quotes)--/, ''));
  if (quotes && $d.hasClass('quotes--cols-2')) mods.splice(mods.indexOf('cols-2'), 1);
  if (!quotes && $d.find('.card-item__media .video').length) mods.push('video');
  if (mods.includes('minimal') && minimalCentered($d)) mods.push('center');
  // media-first minimal cards titled by a link only (about-us/partnerships): `linked`
  const items = $d.find('.card-item').toArray();
  if (!quotes && mods.includes('minimal') && items.length && items.every((k) => {
    const h = $(k).find('.card-item__body').find('h2, h3').first();
    return $(k).find('.card-item__media img').length && h.children('a').length === 1
      && T(h.text()) === T(h.children('a').text()) && !$(k).find('.card-item__body p').length;
  })) mods.push('linked');
  // inline quotes whose portrait floats in the copy: the float side is a variant
  if (quotes) {
    const side = ($d.find('.quote__text img[class*="align-"]').attr('class') || '').match(/align-(left|right)/);
    if (side) mods.push(side[1]);
  }
  const rows = [];
  const head = $d.find(quotes ? '.quotes__head h2' : '.deck__head h2').first();
  if (head.length) rows.push([`<h2>${inl(head)}</h2>`]);
  const cards = quotes ? $d.find('.quote') : $d.find('.deck__cell').map((_, c) => $(c).children().get(0));
  cards.each((_, c) => { rows.push(cardRow(c)); });
  const foot = $d.find('.deck__foot a');
  if (foot.length) rows.push([foot.map((_, a) => cta(a)).get().join('')]);
  return block(`deck ${kind || ''}${mods.length ? ` ${mods.join(' ')}` : ''}`.trim(), rows);
}
// sibling: program list → programs (caption | level header, then one row per program: its link |
// the list of its concentrations)
function programs(el) {
  const t = $(el).find('table').first();
  // an empty program table (no level, no rows) is not drawn on the source: nothing authored
  if (!t.find('tbody tr').length && !T(t.find('thead').text())) return '';
  const rows = [[`<p>${txt(t.find('caption'))}</p>`, `<p>${txt(t.find('thead th').first())}</p>`]];
  t.find('tbody tr').each((_, tr) => {
    const a = $(tr).find('a').first();
    const link = `<a href="${esc(href(a.attr('href')))}">${txt(a)}</a>`;
    if ($(tr).hasClass('programs__conc') && rows.length > 1) {
      const last = rows[rows.length - 1];
      last[1] = `${(last[1] || '').replace(/<\/ul>$/, '') || '<ul>'}<li>${link}</li></ul>`;
    } else rows.push([`<p>${link}</p>`, '']);
  });
  if (t.find('a[aria-label]').length)
      warn.push('programs: link aria-labels are not carried (DA has none)');
  return block('programs', rows);
}
// /program-finder tool → program-finder: key rows `reset | label`, `submit | label`, `caption |
// text`, `header | Program | Offered`; filter groups `<h2>group</h2> | option list` (first option =
// select all); one row per program: name link (a concentration: the link in a list) | online link |
// campus link | locations | levels | categories (the filter option labels, comma-separated)
function programFinder(el) {
  const $t = $(el);
  const label = {};
  const rows = [];
  $t.find('.pf-filters').children().each((_, c) => {
    const $c = $(c);
    if ($c.is('button')) {
      rows.push([`<p>${$c.hasClass('pf-filters__submit') ? 'submit' : 'reset'}</p>`, `<p>${txt(c)}</p>`]);
      return;
    }
    if (!$c.hasClass('pf-group')) { warn.push(`program-finder: unhandled filter <${c.tagName}>`); return; }
    const items = $c.find('.pf-check').map((__, k) => {
      const inp = $(k).find('input');
      const lab = T($(k).find('label').text());
      if (inp.attr('value') !== 'All') label[inp.attr('value')] = lab;
      return `<li>${esc(lab)}</li>`;
    }).get().join('');
    const head = $c.find('.pf-group__title').first().clone();
    head.find('.pf-group__icon').remove();
    rows.push([`<h2>${esc(T(head.text()))}</h2>`, `<ul>${items}</ul>`]);
  });
  const tbl = $t.find('table.pf-results').first();
  rows.push(['<p>caption</p>', `<p>${txt(tbl.find('caption'))}</p>`]);
  rows.push(['<p>header</p>', ...tbl.find('thead th').map((_, th) => `<p>${txt(th)}</p>`).get()]);
  const tags = (v) => String(v || '').split(/\s+/).filter(Boolean).map((k) => {
    if (!label[k]) warn.push(`program-finder: no filter label for ${k}`);
    if (/,/.test(label[k] || '')) warn.push(`program-finder: a filter label holds a comma: ${label[k]}`);
    return label[k] || k;
  }).join(', ');
  let aria = 0;
  tbl.find('tbody tr').each((_, tr) => {
    const $r = $(tr);
    const tds = $r.children('td').toArray();
    const linkP = (td) => $(td).find('a').map((__, a) => {
      if ($(a).attr('aria-label')) aria += 1;
      return `<p><a href="${esc(href($(a).attr('href')))}">${txt(a)}</a></p>`;
    }).get().join('');
    const name = $(tds[0]).find('a').first();
    const nameLink = `<a href="${esc(href(name.attr('href')))}">${txt(name)}</a>`;
    const first = $r.hasClass('pf-results__conc') ? `<ul><li>${nameLink}</li></ul>` : `<p>${nameLink}</p>`;
    rows.push([first, linkP(tds[1]), linkP(tds[2]), `<p>${esc(tags($r.attr('data-locs')))}</p>`,
      `<p>${esc(tags($r.attr('data-levels')))}</p>`, `<p>${esc(tags($r.attr('data-cats')))}</p>`]);
  });
  if (aria) warn.push(`program-finder: ${aria} link aria-labels are not carried (DA has none)`);
  return block('program-finder', rows);
}
// sidebar lead form (f-request-info, UI only, endpoint pending A3) → inquiry: a title row, one row
// per visible field (label | type [| option list]), the submit row (label | submit), the consent
// paragraph row; hidden conditional fields are not authored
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
function relatedLinks(el) {
  return block('related-links', [[`<h2>${inl($(el).find('h2').first())}</h2>`],
    [`<ul>${$(el).find('li a').map((_, a) =>
        `<li><a href="${esc(href($(a).attr('href')))}">${txt(a)}</a></li>`)
      .get().join('')}</ul>`]]);
}
function asideQuote(el) {
  const rows = [];
  // the author's name is the bold line of the attribution
  $(el).find('.aside-quote__author').each((_, a) => { $(a).replaceWith(`<strong>${$(a).html()}</strong>`); });
  const h = $(el).children('h2').first();
  if (h.length) rows.push([`<h2>${inl(h)}</h2>`]);
  $(el).find('.quote').each((_, q) => rows.push(cardRow(q)));
  return block('deck quotes aside', rows);
}
function faq(el) {
  const rows = [];
  const h = $(el).children('h2, h3').first();
  if (h.length) rows.push([`<${h.get(0).tagName}>${inl(h)}</${h.get(0).tagName}>`]);
  $(el).find('.faq__item').each((_, it) => {
    const q = $(it).find('.faq__title').first().clone();
    q.find('.faq__icon').remove();
    // the question keeps the source's heading level (h3.faq__heading), else a paragraph
    const qh = $(it).find('.faq__heading').first().get(0)?.tagName;
    const qt = /^h[1-6]$/.test(qh || '') ? qh : 'p';
    rows.push([`<${qt}>${inl(q)}</${qt}>`, flow($(it).find('.faq__panel > .copy').first().length
      ? $(it).find('.faq__panel > .copy').first() : $(it).find('.faq__panel'))]);
  });
  return block('accordion classic', rows);
}
function finder(el) {
  const rows = [[`<h2>${inl($(el).find('.finder__title, h2').first())}</h2>`]];
  $(el).find('.finder__field').each((_, f) => {
    const sel = $(f).find('select');
    if (sel.length) {
      const label = T($(f).find('label').text());
      rows.push([`<p>${esc(label)}</p>`,
        `<ul>${sel.find('option').map((__, o) => `<li>${txt(o)}</li>`).get().join('')}</ul>`]);
      return;
    }
    const a = $(f).find('a').get(0);
    if (a) rows.push([cta(a)]);
  });
  return block('finder', rows);
}
// term-start alert: icon | one paragraph per date item [| the CTA paragraph] → term-start
function termStart(el) {
  const icon = $(el).find('img').first();
  const items = $(el).find('.term-start__item').map((_, i) => `<p>${inl(i)}</p>`).get().join('');
  const a = $(el).find('.term-start__cta a.btn').first();
  return block('term-start', [[icon.length ? imgTag(icon) : '', items, ...(a.length ? [cta(a)] : [])]]);
}
function contact(el) {
  // the title keeps the source's heading level (h3 on some siblings)
  const h = $(el).find('h2, h3').first();
  const tag = h.get(0)?.tagName || 'h2';
  const rows = [[`<${tag}>${inl(h)}</${tag}>`]];
  rows.push([flow($(el).find('address').first().length ? $(el).find('address').first() : $(el).find('.contact__body'))]);
  return block('contact', rows);
}

// ---------- page
const sections = [];
let buf = '';
const close = (style) => { if (buf) sections.push(buf + metaBlock(style)); buf = ''; };
const main = $('main').first();
const content = main.find('.listing__content').first();
const aside = main.find('.listing__aside').first();
if (!content.length) warn.push('no .listing__content column in the render');

content.children().each((_, m) => {
  const $m = $(m);
  const cls = $m.attr('class') || '';
  if ($m.is('nav.breadcrumb')) {
    const crumbs = $m.find('a').map((__, a) => `<li><a href="${esc(href($(a).attr('href')))}">${txt(a)}</a></li>`).get().join('');
    // a wide trail sits above both columns: its own section, styled full-width (outside the row)
    if ($m.hasClass('breadcrumb--wide')) {
      close();
      buf += block('breadcrumb wide', [[`<ul>${crumbs}</ul>`]]);
      close('full-width');
    } else buf += block('breadcrumb', [[`<ul>${crumbs}</ul>`]]);
  } else if ($m.hasClass('hero-box')) buf += heroBox(m);
  else if ($m.hasClass('term-start')) buf += termStart(m);
  else if ($m.hasClass('copy') && $m.hasClass('copy--gray')) {
    close();
    buf += copyModule(m).html;
    close('gray');
  } else if ($m.hasClass('copy')) buf += copyModule(m).html;
  else if ($m.hasClass('feature--card')) buf += feature(m, $m.hasClass('feature--gray') ?
      'card gray' : 'card');
  else if ($m.hasClass('feature--text')) buf += flow($m.find('.feature__body'));
  else if ($m.hasClass('feature')) buf += feature(m, '');
  else if ($m.hasClass('media-card')) {
    buf += feature(m, /media-card--boxed/.test(cls)
      ? `boxed${sourceMinimal($m.find('[class$="__body"]').first()) ? ' minimal' : ''}` : 'bleed');
  }
  else if ($m.hasClass('deck') || $m.hasClass('quotes')) buf += deck(m);
  else if ($m.hasClass('faq')) buf += faq(m);
  else if ($m.hasClass('programs')) buf += programs(m);
  else if ($m.hasClass('pf-tool')) buf += programFinder(m);
  else warn.push(`unhandled module <${m.tagName} class="${cls}">`);
});
close();
aside.children().each((_, m) => {
  const $m = $(m);
  if ($m.hasClass('finder')) buf += finder(m);
  else if ($m.hasClass('contact')) buf += contact(m);
  else if ($m.hasClass('aside-quote')) buf += asideQuote(m);
  else if ($m.hasClass('related-links')) buf += relatedLinks(m);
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

const mediaOut = `stardust/.work/rollout/listing/${SLUG}-media.json`;
if (DRY) {
  console.log(doc);
} else {
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, doc);
  mkdirSync(path.dirname(mediaOut), { recursive: true });
  writeFileSync(mediaOut, `${JSON.stringify([...manifest.values()].map((file) => ({ file })), null, 2)}\n`);
}
console.error(`eds-listing: ${SLUG} from ${FROM} → ${OUT} (${sections.length} sections, ${manifest.size} media to upload under media/${SCOPE})`);
warn.forEach((w) => console.error(`eds-listing: warn: ${w}`));
