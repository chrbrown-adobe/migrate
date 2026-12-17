#!/usr/bin/env node
// eds-unique.mjs — encode the `unique` archetype (admission/academic-catalogs: breadcrumb + h1 +
// intro copy + the source's own Kuali catalog embed, classic template, full container, no aside)
// as its DA document.
//
// Input: stardust/migrated/<path>/index.html (migrate's render) when present, else
// stardust/prototypes/<slug>-proposed.html (build-unique.mjs), or --from <file>. Strings and hrefs
// verbatim from that render; nothing reworded. Output: content/<path>.html.
//
// Encoding (page metadata `Template: classic`; one section, no aside):
//   nav.breadcrumb            → block breadcrumb (one cell, the authored list)
//   h1                        → default content h1
//   .copy                     → default content paragraphs
//   .catalog-embed            → block catalog-embed: `subdomain | <origin>`, `catalog | <id>` rows
//                               read from the embed's window.subdomain / window.catalogId glue
//                               (dynamic-features row 14, embed-passthrough)
//   anything else             → warned `unhandled module`, never dropped silently
// The newsroom render (main.newsroom, build-newsroom.mjs) — sections in order:
//   .masthead--small          → masthead (cover, title, small) in a section styled full-width
//   .feature--boxed.--gray    → feature (boxed, gray, linked): media | linked title + text
//   .deck--stories.--lead     → deck (stories, lead, news): title row, one row per story
//                               (media | linked h3, byline lines as paragraphs, the text last)
//   aside .contact / p.cta    → contact (title | lines) + CTA paragraphs; section `aside, wide`
//   .deck--cards.--band       → deck (cards, cols-4, gray, band, linked)
//   section.explore           → explore: title row, categories row (list, the active one bold),
//                               one row per story (the first = the lead column), CTA row
//   .feature--header          → feature (boxed, header): title row, media | text
//   Media: the DA URL from the upload ledger, else queued in stardust/.work/rollout/refused/
//   <slug>-media.json for da-media-upload (scope `unique`).
// Links: internal hrefs root-relative when the target is delivered (content/<path>.html exists),
// else absolute on the source host (https://www.snhu.edu/<path>).
//
// usage: node stardust/scripts/local/eds-unique.mjs <slug> [--from <render.html>] [--out <file>]
//        [--dry-run]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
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
const SOURCE = 'https://www.snhu.edu';

const state = JSON.parse(readFileSync('stardust/state.json', 'utf8'));
const pageRow = state.pages.find((p) => p.slug === SLUG);
if (!pageRow) { console.error(`eds-unique: ${SLUG} is not a stardust/state.json page`); process.exit(2); }
const pagePath = new URL(pageRow.url).pathname.replace(/\/$/, '');
const candidates = [opt('--from'), `stardust/migrated${pagePath}/index.html`,
  `stardust/prototypes/${SLUG}-proposed.html`].filter(Boolean);
const FROM = candidates.find((f) => existsSync(f));
if (!FROM) {
  console.error(`eds-unique: no render for ${SLUG} (looked at ${candidates.join(', ')})`);
  process.exit(2);
}
const OUT = opt('--out') || `content${pagePath}.html`;
const $ = cheerio.load(readFileSync(FROM, 'utf8'), { decodeEntities: false });

const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').trim();
const esc = (s) => String(s).replace(/&(?![a-z]+;|#\d+;|#x[0-9a-f]+;)/gi, '&amp;')
  .replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const warn = [];

function href(h) {
  const v = String(h || '');
  if (!v || /^(#|mailto:|tel:|javascript:)/i.test(v)) return v;
  let u;
  try { u = new URL(v, `${SOURCE}${pagePath}/`); } catch { return v; }
  if (u.hostname !== 'www.snhu.edu') return /^https?:/i.test(v) ? v : u.href;
  const p = u.pathname.replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const delivered = p === '/' ? existsSync('content/index.html') : existsSync(`content${p}.html`);
  return delivered ? `${p}${u.search}${u.hash}` : `${SOURCE}${p}${u.search}${u.hash}`;
}
function inline(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  const inner = (node.children || []).map(inline).join('');
  if (tag === 'br') return '<br>';
  if (['svg', 'script', 'style', 'button', 'iframe', 'img', 'link'].includes(tag)) return '';
  if (tag === 'a') return `<a href="${esc(href($(node).attr('href')))}">${inner}</a>`;
  if (tag === 'b' || tag === 'strong') return `<strong>${inner}</strong>`;
  if (tag === 'i' || tag === 'em') return `<em>${inner}</em>`;
  if (['sup', 'sub', 'u'].includes(tag)) return `<${tag}>${inner}</${tag}>`;
  return inner;
}
const inl = (el) => ($(el).get(0)?.children || []).map(inline).join('')
  .replace(/[ \t\n\r\f]+/g, ' ').replace(/^ | $/g, '');
const cell = (html) => `<div>${html}</div>`;
const block = (name, rows) => `<div class="${name}">${rows
  .map((r) => `<div>${r.map(cell).join('')}</div>`).join('')}</div>`;

// ---------- modules, in source order
const out = [];
// ---------- media (newsroom): the ledger's DA URL, else queued for upload under media/unique/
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
  return `https://content.da.live/aemcoder/e6d01cfb/media/unique/${file}`;
}
const imgTag = (el) => (el && $(el).length
  ? `<img src="${media($(el).attr('src'))}" alt="${esc($(el).attr('alt') || '')}">` : '');
const heading = (el) => (el && $(el).length
  ? `<${el.get(0).tagName}>${inl(el)}</${el.get(0).tagName}>` : '');
const meta = (style) => block('section-metadata', [['style', style]]);
// a CTA as authored: strong + em = accent (btn-cta), em = secondary (outline)
const ctaP = (a) => {
  const link = `<a href="${esc(href($(a).attr('href')))}">${inl(a)}</a>`;
  return /btn-cta/.test($(a).attr('class') || '') ? `<p><strong><em>${link}</em></strong></p>`
    : `<p><em>${link}</em></p>`;
};
// a story / card row: media cell | linked title, byline lines, the text
function storyRow(el) {
  const $k = $(el);
  const body = [heading($k.find('[class$="__body"]').children('h2, h3').first())];
  $k.find('.byline p').each((_, b) => {
    // the category stays a plain link paragraph (bold in CSS: a strong link alone is a button)
    body.push(`<p>${inl(b)}</p>`);
  });
  $k.find('[class$="__body"]').children('p').each((_, q) => { body.push(`<p>${inl(q)}</p>`); });
  return [imgTag($k.find('[class$="__media"] img').first()), body.join('')];
}
function newsroom() {
  const sections = [];
  const m = $('main .masthead').first();
  if (m.length) {
    sections.push(block('masthead cover title small', [[imgTag(m.find('img').first())],
      [`<h1>${inl(m.find('h1'))}</h1>`]]) + meta('full-width'));
  }
  let buf = '';
  $('main .newsroom__content').children().each((_, el) => {
    const $el = $(el);
    if ($el.is('.feature')) {
      const b = $el.find('.feature__body');
      buf += block('feature boxed gray linked', [[imgTag($el.find('.feature__media img').first()),
        heading(b.children('h2, h3').first()) + b.children('p').map((__, q) => `<p>${inl(q)}</p>`).get().join('')]]);
    } else if ($el.is('.deck--stories')) {
      buf += block('deck stories lead news', [[heading($el.children('h2').first())],
        ...$el.children('article').map((__, a) => [storyRow(a)]).get()]);
    } else warn.push(`unhandled content module ${el.tagName}.${$el.attr('class') || ''}`);
  });
  sections.push(buf);
  buf = '';
  $('main .newsroom__aside').children().each((_, el) => {
    const $el = $(el);
    if ($el.is('.contact')) {
      buf += block('contact', [[heading($el.children('h2').first())],
        [$el.find('address p').map((__, q) => `<p>${inl(q)}</p>`).get().join('')]]);
    } else if ($el.is('p.cta')) buf += $el.find('a.btn').map((__, a) => ctaP(a)).get().join('');
    else warn.push(`unhandled aside module ${el.tagName}.${$el.attr('class') || ''}`);
  });
  sections.push(buf + meta('aside, wide'));
  $('main .newsroom__rails').children().each((_, el) => {
    const $el = $(el);
    if ($el.is('.deck--band')) {
      sections.push(block('deck cards cols-4 gray band linked', [[heading($el.children('h2').first())],
        ...$el.children('article').map((__, a) => [storyRow(a)]).get()]));
    } else if ($el.is('.explore')) {
      const cats = $el.find('.explore__categories li').map((__, li) => (
        $(li).hasClass('is-active') ? `<li><strong>${inl(li)}</strong></li>` : `<li>${inl(li)}</li>`)).get();
      const rows = [[heading($el.children('h2').first())], [`<ul>${cats.join('')}</ul>`],
        ...$el.find('article').map((__, a) => [storyRow(a)]).get()];
      const more = $el.find('p.cta a.btn');
      if (more.length) rows.push([more.map((__, a) => ctaP(a)).get().join('')]);
      sections.push(block('explore', rows));
    } else if ($el.is('.feature--header')) {
      sections.push(block('feature boxed header', [[heading($el.children('h2').first())],
        [imgTag($el.find('.feature__media img').first()),
          $el.find('.feature__body p').map((__, q) => `<p>${inl(q)}</p>`).get().join('')]]));
    } else warn.push(`unhandled rail module ${el.tagName}.${$el.attr('class') || ''}`);
  });
  return sections;
}
function copy(el) {
  $(el).children().each((_, c) => {
    const tag = c.tagName;
    if (tag === 'p') out.push(`<p>${inl(c)}</p>`);
    else if (/^h[2-6]$/.test(tag)) out.push(`<${tag}>${inl(c)}</${tag}>`);
    else if (tag === 'ul' || tag === 'ol') {
      out.push(`<${tag}>${$(c).children('li').toArray().map((li) => `<li>${inl(li)}</li>`).join('')}</${tag}>`);
    } else warn.push(`copy: unhandled ${tag}`);
  });
}
const NEWS = $('main.newsroom').length > 0;
const container = NEWS ? $() : $('main .container').first();
container.children().each((_, el) => {
  const $el = $(el);
  if ($el.is('nav.breadcrumb')) {
    const items = $el.find('li').toArray().map((li) => `<li>${inl(li)}</li>`).join('');
    out.push(block('breadcrumb', [[`<ul>${items}</ul>`]]));
  } else if (el.tagName === 'h1') out.push(`<h1>${inl(el)}</h1>`);
  else if ($el.is('.copy')) copy(el);
  else if ($el.is('.catalog-embed')) {
    const glue = $el.find('script:not([src])').text();
    const sub = (glue.match(/window\.subdomain\s*=\s*'([^']+)'/) || [])[1];
    const id = (glue.match(/window\.catalogId\s*=\s*'([^']+)'/) || [])[1];
    if (!sub || !id) warn.push('catalog-embed: subdomain / catalogId not found');
    out.push(block('catalog-embed', [['subdomain', esc(sub || '')], ['catalog', esc(id || '')]]));
  } else warn.push(`unhandled module ${el.tagName}.${($el.attr('class') || '').replace(/ /g, '.')}`);
});

const title = T($('title').first().text());
const desc = $('meta[name="description"]').attr('content') || '';
const metaDoc = block('metadata', [['Title', esc(title)], ['Description', esc(desc)],
  ['Template', 'classic']]);
const sections = NEWS ? newsroom() : [out.join('')];
const html = `<body>
  <header></header>
  <main>
${sections.map((x) => `    <div>${x}</div>`).join('\n')}
    <div>${metaDoc}</div>
  </main>
  <footer></footer>
</body>
`;
warn.forEach((w) => console.error(`eds-unique: ${SLUG}: ${w}`));
if (DRY) { console.log(html); process.exit(0); }
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
if (manifest.size) {
  const mf = `stardust/.work/rollout/refused/${SLUG}-media.json`;
  mkdirSync(path.dirname(mf), { recursive: true });
  writeFileSync(mf, `${JSON.stringify([...manifest.values()].map((file) => ({ file })), null, 2)}\n`);
}
console.log(`eds-unique: ${SLUG} → ${OUT} (${sections.length} sections, ${manifest.size} media to upload, `
  + `${warn.length} warnings)`);
