#!/usr/bin/env node
// eds-program.mjs — encode a `program` page (degree / course template) as its DA document.
//
// Input: the page's prototype-shaped render — stardust/migrated/<path>/index.html (migrate's render)
// when present, else stardust/prototypes/<slug>-proposed.html (build-program.mjs), or --from <file>.
// Strings, hrefs and alts are carried verbatim from that render (itself verbatim from the capture);
// nothing is reworded. Output: content/<path>.html (a leaf: /a/b/c → content/a/b/c.html), plus the
// media manifest the upload needs (stardust/.work/rollout/program/<slug>-media.json) and any
// "what to expect" icons under icons/ (written only when absent).
//
// Encoding (blocks: page-title, masthead, inner-nav, grid, vtabs, costs, calculator, stats, carousel;
// reused: accordion, testimonials, teasers, video):
//   section.page-title → page-title | section.masthead → masthead | nav.inner-nav → inner-nav
//   section.section (style gray / ink / pale / gentle) → one EDS section per module run:
//     .grid with only text-like columns → grid (cols-A-B); a column holding a sub-module (accordion,
//     tuition table, calculator, statistics) → grid (cols-A-B, flow): the leading text of each column
//     in its cell, the rest authored after the grid (the grid moves it into its column at runtime;
//     blocks of the narrow column carry the `aside` variant). A flow grid ends its EDS section.
//     .vtabs → vtabs (tab rows label | content, course rows code | title | description)
//     .testimonials → testimonials, .news → teasers (news), .related-links → grid (links),
//     section.carousel → carousel, single-column accordion → accordion (program | faq) with title row.
//   Siblings (course pages): .icon-cards → grid (cols-4-4-4, icon-cards), one cell per card
//     (heading with :icon-<title>: + copy; cards authored in one source column → `nowrap`: one row
//     at every width); a copy row authored centred (.grid--text-center) → grid (center-text).
// Links: every internal href is written absolute on the source host (https://www.snhu.edu/<path>);
// localize-links.mjs then turns the ones that resolve in content/ root-relative.
//
// usage: node stardust/scripts/local/eds-program.mjs <slug> [--from <render.html>] [--out <file>]
//        [--scope <media scope>] [--dry-run]
import {
  readFileSync, writeFileSync, mkdirSync, existsSync,
} from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const args = process.argv.slice(2);
if (!args.length || args.includes('--help')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 27)
    .map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(args.length ? 0 : 2);
}
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const SLUG = args[0];
const DRY = args.includes('--dry-run');
const SCOPE = opt('--scope') || 'program';
const ORG = 'aemcoder';
const REPO = 'e6d01cfb';
const SOURCE = 'https://www.snhu.edu';

const state = JSON.parse(readFileSync('stardust/state.json', 'utf8'));
const pageRow = state.pages.find((p) => p.slug === SLUG);
if (!pageRow) { console.error(`eds-program: ${SLUG} is not a stardust/state.json page`); process.exit(2); }
const pagePath = new URL(pageRow.url).pathname.replace(/\/$/, '');
const candidates = [opt('--from'), `stardust/migrated${pagePath}/index.html`,
  `stardust/prototypes/${SLUG}-proposed.html`].filter(Boolean);
const FROM = candidates.find((f) => existsSync(f));
if (!FROM) {
  console.error(`eds-program: no render for ${SLUG} (looked at ${candidates.join(', ')}); run migrate.mjs render or build-program.mjs first`);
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
  if (['svg', 'script', 'style', 'button'].includes(tag)) return '';
  if (tag === 'a') {
    const t = $(node).attr('title');
    return `<a href="${esc(href($(node).attr('href')))}"${t ? ` title="${esc(t)}"` : ''}>${inner}</a>`;
  }
  if (tag === 'b' || tag === 'strong') return `<strong>${inner}</strong>`;
  if (tag === 'i' || tag === 'em') return `<em>${inner}</em>`;
  if (['sup', 'sub'].includes(tag)) return `<${tag}>${inner}</${tag}>`;
  if (tag === 'span' && $(node).hasClass('term-date')) return `<strong>${inner.trim()}</strong>`;
  if (tag === 'span' && $(node).hasClass('sr-only')) return '';
  return inner;
}
// a line break closing an inline element moves after it (the delivery drops it inside)
const inl = (el) => ($(el).get(0)?.children || []).map(inline).join('')
  .replace(/[ \t\n\r\f]+/g, ' ').replace(/^ | $/g, '')
  .replace(/(?:<br>\s*)+((?:<\/(?:strong|em|a)>)+)/g, '$1<br>');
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
function video(box) {
  const cover = $(box).find('img').get(0);
  const fr = $(box).find('iframe');
  const src = $(box).attr('data-embed') || fr.attr('src');
  return `${cover ? `<p>${imgTag(cover)}</p>` : ''}<p><a href="${esc(src)}">${esc(T(fr.attr('title') || $(cover).attr('alt') || ''))}</a></p>`;
}
// icon names stay letters and hyphens: the delivery only turns :letters-and-hyphens: into icons
const iconName = (label) => `expect-${T(label).toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')}`;
const icons = new Map();

// ---------- items: a column (or pane, or panel) flattened into typed items
// kinds: text (cell-able html) | accordion | costs | calc | stats | courses
function items(root) {
  const out = [];
  const push = (kind, html, el) => out.push({ kind, html, el });
  const walk = (el) => {
    $(el).children().each((_, c) => {
      const $c = $(c);
      const tag = c.tagName;
      if (['script', 'style', 'noscript'].includes(tag)) return;
      if ($c.hasClass('grid')) {
        const spans = $c.children('.grid__col');
        if ($c.is('[class*="grid--12-12"]') || spans.length <= 1) { spans.each((__, s) => walk(s)); return; }
        push('grid', null, c);
        return;
      }
      if ($c.hasClass('grid__col') || $c.hasClass('copy-pt') || $c.hasClass('accordion__inner')) { walk(c); return; }
      if (tag === 'h2' && $c.hasClass('eyebrow')) {
        push('text', `<h2><em>${txt($c.find('.eyebrow__kicker'))}</em> ${txt($c.find('.eyebrow__title'))}</h2>`);
        return;
      }
      if (tag === 'h2' && $c.hasClass('faq-title')) {
        push('text', `<h2><em>${txt($c.find('.faq-title__kicker'))}</em><br>${txt($c.find('.faq-title__title'))}</h2>`);
        return;
      }
      if (/^h[1-6]$/.test(tag)) { push('text', `<${tag}>${inl(c)}</${tag}>`); return; }
      if (tag === 'p') { const h = inl(c); if (h) push('text', `<p>${h}</p>`); return; }
      if (tag === 'small') { $c.children().length ? walk(c) : push('text', `<p>${inl(c)}</p>`); return; }
      if (tag === 'ul' || tag === 'ol') {
        const check = $c.hasClass('checklist') ? ':check:' : '';
        push('text', `<${tag}>${$c.children('li').map((__, li) => `<li>${check}${inl(li)}</li>`).get().join('')}</${tag}>`);
        return;
      }
      if (tag === 'img') { push('text', `<p>${imgTag(c)}</p>`); return; }
      if ($c.hasClass('video')) { out.push({ kind: 'text', html: video(c), media: true }); return; }
      if ($c.hasClass('cta-row') || $c.hasClass('program-info__ctas')) {
        push('text', $c.find('a').map((__, a) => cta(a)).get().join(''));
        return;
      }
      if ($c.hasClass('expect')) {
        const head = `<h3>${txt($c.find('.expect__head h3'))}</h3>`;
        const cards = $c.find('.expect__card').map((__, h4) => {
          const label = T($(h4).find('span').text());
          const svg = $(h4).find('svg');
          const name = iconName(label);
          if (svg.length) icons.set(name, $.html(svg).replace(/ aria-hidden="true"/, ''));
          return `<h4>:${name}:${esc(label)}</h4>`;
        }).get().join('');
        push('text', head + cards);
        return;
      }
      if ($c.hasClass('icon-cards')) { push('iconcards', null, c); return; }
      if ($c.hasClass('logos')) { push('text', $c.find('img').map((__, im) => `<p>${imgTag(im)}</p>`).get().join('')); return; }
      if ($c.hasClass('checklist-cols')) { walk(c); return; }
      if ($c.hasClass('accordion') && $c.hasClass('courses')) { push('courses', null, c); return; }
      if ($c.hasClass('accordion')) { push('accordion', null, c); return; }
      if ($c.hasClass('costs')) { push('costs', null, c); return; }
      if ($c.hasClass('calc')) { push('calc', null, c); return; }
      if ($c.hasClass('stats')) { push('stats', null, c); return; }
      if ($c.hasClass('note-box')) { push('note', null, c); return; }
      if ($c.hasClass('disclaimer')) { push('disclaimer', null, c); return; }
      if (tag === 'div' || tag === 'section' || tag === 'small') { walk(c); return; }
      warn.push(`unhandled element <${tag} class="${$c.attr('class') || ''}">`);
    });
  };
  walk(root);
  return out;
}
const flat = (list) => list.map((i) => i.html).join('');
const panelHtml = (panel) => flat(items($(panel).find('.accordion__content').first()));

// ---------- module blocks
function accordionBlock(el, variant, titleHtml) {
  const rows = [];
  if (titleHtml) rows.push([titleHtml]);
  $(el).children('.accordion__trigger').each((_, t) => {
    rows.push([`<p>${inl(t)}</p>`, panelHtml($(t).next('.accordion__panel'))]);
  });
  return block(`accordion ${variant}`.trim(), rows);
}
function costsBlock(el, disclaimerEl) {
  const heads = $(el).find('.costs__head').map((_, h) => `<p>${txt(h)}</p>`).get();
  const rows = [[`<p>${esc(T($(el).find('.costs__heads .sr-only').text()))}</p>`, ...heads]];
  $(el).find('.costs__row').each((_, r) => {
    rows.push([`<p>${txt($(r).find('.costs__type'))}</p>`,
      ...$(r).find('.costs__value').map((__, v) => `<p>${txt(v)}</p>`).get()]);
  });
  if (disclaimerEl) rows.push([flat(items(disclaimerEl))]);
  return block('costs', rows);
}
function calcBlock(el, variant) {
  const rows = [[`<h3>${txt($(el).find('.calc__title'))}</h3>`]];
  const amounts = $(el).find('.calc__amount');
  const descs = $(el).find('.calc__desc');
  $(el).find('.calc__steps label').each((i, l) => {
    const sr = T($(l).find('.sr-only').text());
    const label = T($(l).clone().children('.sr-only').remove().end().text());
    rows.push([`<p>${esc(label)}</p>${sr ? `<p>${esc(sr)}</p>` : ''}`, `<p>${txt(amounts.eq(i))}</p>`,
      flat(items(descs.eq(i)))]);
  });
  const note = $(el).find('.calc__note');
  if (note.length) rows.push([flat(items(note))]);
  return block(`calculator ${variant}`.trim(), rows);
}
function statsBlock(list, variant) {
  const rows = [];
  list.forEach((it) => {
    if (it.kind === 'note') { rows.push([it.el ? flat(items(it.el)) : it.html]); return; }
    $(it.el).find('.stat').each((_, s) => {
      const img = $(s).find('.stat__label img').get(0);
      rows.push([`<p>${txt($(s).find('.stat__value'))}</p>`, img ? `<p>${imgTag(img)}</p>` : '',
        flat(items($(s).find('.stat__text')))]);
    });
  });
  return block(`stats ${variant}`.trim(), rows);
}
function coursesRows(el) {
  const rows = [];
  $(el).children('.course__trigger').each((_, t) => {
    const code = $(t).find('.course__code').clone();
    code.find('.course__label').remove();
    const name = T($(t).clone().children('.course__code').remove().end().text());
    const panel = $(t).next('.accordion__panel');
    rows.push([`<p>${esc(T(code.text()))}</p>`, `<p>${esc(name)}</p>`,
      $(t).hasClass('course__trigger--static') || !panel.length ? '' : panelHtml(panel)]);
  });
  return rows;
}
function vtabsBlock(el) {
  const rows = [];
  const labels = $(el).find('.vtabs__tab').map((_, a) => txt(a)).get();
  $(el).find('.vtabs__pane').each((i, pane) => {
    let first = true;
    let buf = [];
    const flush = () => {
      if (!buf.length && !first) return;
      rows.push([first ? `<p>${labels[i] || txt($(pane).prev('.vtabs__button'))}</p>` : '', flat(buf)]);
      first = false;
      buf = [];
    };
    items(pane).forEach((it) => {
      if (it.kind === 'courses') { flush(); rows.push(...coursesRows(it.el)); return; }
      if (it.kind === 'accordion') { warn.push('accordion inside a tab pane encoded as text'); }
      if (it.html) buf.push(it);
    });
    flush();
  });
  return block('vtabs', rows);
}
function testimonialsBlock(el) {
  const rows = [[`<h2>${txt($(el).find('h2').first())}</h2>`]];
  const thumbs = $(el).find('.testimonials__thumb');
  $(el).find('.testimonial').each((i, t) => {
    const img = $(t).find('.testimonial__media img').get(0);
    // a thumbnail name other than the source's default rides a third cell (the block reads it)
    const named = T(thumbs.eq(i).attr('aria-label'));
    const label = named && named !== 'thumbnail of. click to access testimonial.' ? [`<p>${esc(named)}</p>`] : [];
    const names = $(t).find('.testimonial__name').map((__, p) => `<p>${inl(p)}</p>`).get().join('');
    const deg = $(t).find('.testimonial__degree');
    rows.push([imgTag(img), `<p>${inl($(t).find('.testimonial__quote'))}</p>${names}${deg.length ? `<p>${inl(deg)}</p>` : ''}`, ...label]);
  });
  return block('testimonials', rows);
}
function newsBlock(el) {
  const rows = [[`<h2>${txt($(el).find('.news__title'))}</h2>`]];
  $(el).find('article').each((_, a) => {
    const link = $(a).find('.teaser__title a');
    rows.push([imgTag($(a).find('img').get(0)),
      `<h2><a href="${esc(href(link.attr('href')))}">${txt(link)}</a></h2><p>${txt($(a).find('.teaser__meta'))}</p>`]);
  });
  return block('teasers news', rows);
}
function carouselBlock(el) {
  const rows = [[`<h3>${txt($(el).find('h3').first())}</h3>`]];
  $(el).find('.carousel__slide').each((_, s) => {
    const a = $(s).find('.save-card__footer a').get(0);
    rows.push([`<p><strong>${txt($(s).find('.save-card__title'))}</strong></p>${flat(items($(s).find('.save-card__text')))}${a ? cta(a) : ''}`]);
  });
  return block('carousel', rows);
}
function linksBlock(el) {
  const ul = $(el).find('ul').first();
  return block('grid links', [[`<h2>${txt($(el).find('h2'))}</h2><ul>${ul.children('li').map((_, li) => `<li>${inl(li)}</li>`).get().join('')}</ul>`]]);
}

// a flow item authored after a flow grid: a block (with the aside variant in the narrow column) or text
function flowParts(list, aside) {
  const parts = [];
  for (let k = 0; k < list.length; k += 1) {
    const it = list[k];
    const v = aside ? 'aside' : '';
    if (it.kind === 'text') parts.push(it.html);
    else if (it.kind === 'accordion') parts.push(accordionBlock(it.el, `program ${v}`.trim()));
    else if (it.kind === 'costs') {
      const next = list[k + 1];
      const disc = next && next.kind === 'disclaimer' ? next.el : null;
      if (disc) k += 1;
      parts.push(costsBlock(it.el, disc).replace('class="costs"', `class="${`costs ${v}`.trim()}"`));
    } else if (it.kind === 'calc') parts.push(calcBlock(it.el, v));
    else if (it.kind === 'stats' || it.kind === 'note') {
      const run = [it];
      while (list[k + 1] && ['stats', 'note'].includes(list[k + 1].kind)) { k += 1; run.push(list[k]); }
      parts.push(statsBlock(run, v));
    } else if (it.kind === 'disclaimer') parts.push(flat(items(it.el)));
    else if (it.kind === 'iconcards') parts.push(iconCardsBlock(it.el));
    else warn.push(`flow item ${it.kind} not encoded`);
  }
  return parts.join('');
}
// decorative icon cards: one grid row, one cell per card; the heading keeps its level and carries the icon
function iconCardsBlock(el) {
  const cells = $(el).find('.icon-card').map((_, card) => {
    const h = $(card).find('.icon-card__title').first();
    const tag = h.get(0)?.tagName || 'h3';
    const label = T(h.find('span').first().text());
    const svg = h.find('svg');
    const name = `icon-${T(label).toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')}`;
    if (svg.length) icons.set(name, $.html(svg).replace(/ aria-hidden="true"/, ''));
    return `<${tag}>${svg.length ? `:${name}:` : ''}${esc(label)}</${tag}>${flat(items($(card).find('.icon-card__text').first()))}`;
  }).get();
  const row = $(el).hasClass('one-column') ? ' nowrap' : '';
  return block(`grid cols-${cells.map(() => 12 / cells.length).join('-')} icon-cards${row}`, [cells]);
}
const span = (col) => +((($(col).attr('class') || '').match(/col-lg-(\d+)/) || [])[1] || 0);

const titleGap = (g) => ($(g).find('h2.title-only').length ? ' title-gap' : '')
  + ($(g).hasClass('grid--cont') ? ' cont' : '');
// a .grid module → { html, flow }
function gridModule(g) {
  const cls = $(g).attr('class') || '';
  const spans = (cls.match(/grid--([\d-]+)/) || [, '12'])[1].split('-').map(Number);
  const cols = $(g).children('.grid__col').toArray();
  const center = /grid--center/.test(cls);
  // a single column that only wraps a multi-column grid is that grid
  if (cols.length === 1) {
    const inner = items(cols[0]);
    if (inner.length === 1 && inner[0].kind === 'grid') return gridModule(inner[0].el);
    const lead = [];
    let k = 0;
    while (k < inner.length && inner[k].kind === 'text') { lead.push(inner[k]); k += 1; }
    if (k === inner.length) return { html: block(`grid${/grid--text-center/.test(cls) ? ' center-text' : ''}${titleGap(g)}`, [[flat(lead)]]), flow: false };
    if (inner[k].kind === 'accordion') {
      const variant = center ? 'faq' : 'program';
      const acc = accordionBlock(inner[k].el, variant, lead.length ? flat(lead) : null);
      return { html: acc + flowParts(inner.slice(k + 1), false), flow: false };
    }
    return { html: (lead.length ? block(`grid${titleGap(g)}`, [[flat(lead)]]) : '') + flowParts(inner.slice(k), false), flow: false };
  }
  const per = cols.map((c) => items(c));
  // a column holding one photo only (not a logo row) → photo; a title-only heading → title-gap
  const photo = cols.some((c) => $(c).children().length === 1 && $(c).children('img').length === 1) ? ' photo' : '';
  const variant = `cols-${spans.join('-')}${photo}${titleGap(g)}`;
  // a column holding only a player is left empty: the player is authored right after the grid as
  // default content (auto-blocked), and the grid takes it into its empty cell
  let media = '';
  per.forEach((l, i) => {
    if (l.length && l.every((it) => it.media)) {
      media += flat(l);
      per[i] = [];
    }
  });
  const hasBlocks = per.some((l) => l.some((i) => i.kind !== 'text'));
  if (!hasBlocks) return { html: block(`grid ${variant}`, [per.map(flat)]) + media, flow: false };
  const main = spans.indexOf(Math.max(...spans));
  const cells = [];
  const rest = [];
  per.forEach((l) => {
    let k = 0;
    while (k < l.length && l[k].kind === 'text') k += 1;
    cells.push(flat(l.slice(0, k)));
    rest.push(l.slice(k));
  });
  let html = block(`grid ${variant} flow`, [cells]) + media;
  html += flowParts(rest[main], false);
  rest.forEach((l, i) => {
    if (i === main || !l.length) return;
    // text after a sub-module in the narrow column stays there: after statistics it is their note
    // row; anywhere else it would flow into the wide column (reported)
    const list = l.map((it, k) => (it.kind === 'text' && k > 0 && ['stats', 'note'].includes(l[k - 1].kind)
      ? { kind: 'note', html: it.html } : it));
    if (list.some((it) => it.kind === 'text')) {
      warn.push(`text after a sub-module in the narrow column of ${variant} flows into the main column`);
    }
    html += flowParts(list, true);
  });
  return { html, flow: true };
}

// ---------- page
const sections = [];
const main = $('main').first();
main.children().each((_, s) => {
  const $s = $(s);
  if ($s.hasClass('page-title')) {
    const crumbs = $s.find('.breadcrumb a').map((__, a) => `<li><a href="${esc(href($(a).attr('href')))}">${txt(a)}</a></li>`).get().join('');
    const h1 = $s.find('h1');
    const sub = h1.find('.page-title__sub');
    const title = sub.length ? `${txt(h1.find('.page-title__main'))} <em>${txt(sub)}</em>` : inl(h1);
    sections.push(block('page-title', [[`<ul>${crumbs}</ul>`], [`<h1>${title}</h1>`]]));
    return;
  }
  if ($s.hasClass('masthead')) {
    const rows = [[imgTag($s.find('img.masthead__image').get(0))]];
    $s.find('.program-info > p').each((__, p) => {
      rows.push([`<p>${txt($(p).children('span').eq(0))}</p>`, `<p>${txt($(p).children('span').eq(1))}</p>`]);
    });
    const ctas = $s.find('.program-info__ctas a').map((__, a) => cta(a)).get().join('');
    if (ctas) rows.push([ctas]);
    sections.push(block('masthead', rows));
    return;
  }
  if ($s.hasClass('inner-nav')) {
    // siblings: an anchor whose target is a title-only heading (no kicker) points at that heading's delivered id
    // (the delivery ids headings from their text); kicker targets keep the archetype's n-th-kicker fallback
    const anchor = (h) => {
      const t = String(h || '').startsWith('#') ? $(`[id="${String(h).slice(1)}"]`).first() : null;
      if (!t || !t.length || !t.hasClass('title-only')) return h;
      return `#${T(t.text()).toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s/g, '-')}`;
    };
    const links = $s.find('a').map((__, a) => `<li><a href="${esc(anchor($(a).attr('href')))}">${txt(a)}</a></li>`).get().join('');
    sections.push(block('inner-nav', [[`<ul>${links}</ul>`]]));
    return;
  }
  if (!$s.hasClass('section')) { warn.push(`unhandled top-level <${s.tagName} class="${$s.attr('class') || ''}">`); return; }
  const cls = $s.attr('class') || '';
  const style = (cls.match(/section--(gray|ink|pale|gentle)/) || [])[1] || '';
  let buf = '';
  const close = () => { if (buf) sections.push(buf + metaBlock(style)); buf = ''; };
  $s.children('.container').children().each((__, m) => {
    const $m = $(m);
    if ($m.hasClass('grid')) {
      const { html, flow } = gridModule(m);
      buf += html;
      if (flow) close();
    } else if ($m.hasClass('vtabs')) buf += vtabsBlock(m);
    else if ($m.hasClass('testimonials')) buf += testimonialsBlock(m);
    else if ($m.hasClass('news')) buf += newsBlock(m);
    else if ($m.hasClass('related-links')) buf += linksBlock(m);
    else if ($m.hasClass('carousel')) buf += carouselBlock(m);
    else if ($m.hasClass('accordion')) buf += accordionBlock(m, 'program');
    else warn.push(`unhandled module <${m.tagName} class="${$m.attr('class') || ''}">`);
  });
  close();
});

const title = T($('title').first().text());
const desc = $('meta[name="description"]').attr('content') || '';
sections.push(block('metadata', [['Title', esc(title)], ['Description', esc(desc)], ['Template', 'program']]));
const doc = `<body>
  <header></header>
  <main>
${sections.map((s) => `    <div>${s}</div>`).join('\n')}
  </main>
  <footer></footer>
</body>
`;

const mediaOut = `stardust/.work/rollout/program/${SLUG}-media.json`;
if (DRY) {
  console.log(doc);
} else {
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, doc);
  mkdirSync(path.dirname(mediaOut), { recursive: true });
  writeFileSync(mediaOut, `${JSON.stringify([...manifest.values()].map((file) => ({ file })), null, 2)}\n`);
  icons.forEach((svg, name) => {
    const f = `icons/${name}.svg`;
    if (!existsSync(f)) writeFileSync(f, `${svg}\n`);
  });
}
console.error(`eds-program: ${SLUG} from ${FROM} → ${OUT} (${sections.length} sections, ${manifest.size} media to upload under media/${SCOPE}, ${icons.size} icons)`);
warn.forEach((w) => console.error(`eds-program: warn: ${w}`));
