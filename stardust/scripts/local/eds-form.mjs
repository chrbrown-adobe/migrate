#!/usr/bin/env node
// eds-form.mjs — encode a `form` page (classic template, MINIMAL header: a title and a lead form in
// the 9/12 content column beside an empty 3/12 aside) as its DA document.
//
// Input: the page's prototype-shaped render — stardust/migrated/<path>/index.html (migrate's render)
// when present, else stardust/prototypes/<slug>-proposed.html (build-form.mjs), or --from <file>.
// Strings, hrefs and option texts/values are carried verbatim from that render (itself verbatim from
// the capture); nothing is reworded. Output: content/<path>.html (/a/b → content/a/b.html) plus the
// form's option data blocks/lead-form/data/<page name>.json (the select option lists by control
// name + the program catalogue of the cascade — the source's Vue data blobs, served beside the
// block until the owner wires the lead endpoint, dynamic-features row 8 / decision A3).
//
// Encoding (page metadata `Template: classic`, `nav: /nav-minimal` when the render's header is the
// minimal variant; the aside is the last section, styled `aside`, empty on the archetype):
//   h1.form-page__title → default content h1
//   form.lead-form → block lead-form, one row per control group, in source order:
//     cell 1  the authored text: the label (selects, inputs), legend + one list item per choice label
//             (radios / checkboxes), the message / note / heading / consent / button text
//     cell 2  configuration: `<kind> [<name>] [flags…]` — kinds select, text, tel, email, number,
//             radio, checkbox, message, note, heading, button, submit, consent, config, data;
//             flags required, disabled, hidden, inline, autofocus, row (opens a form row),
//             row-hidden (opens a hidden form row), col=lg-6[,sm-3], autocomplete=…, pattern=…,
//             inputmode=…, values=No|Yes, checked=No, msg=required|pattern (order of cell 3)
//     cell 3  validation messages, one paragraph each (data-error-required, then data-error-pattern)
//     cell 4  the initial value: the selected option's text (the OBSERVED state of the gate session);
//             every row has the four cells, empty where unused
//   p.lead-form__config (the sr-only thank-you path) → a `config thank-you` row
//   section.choice-deck (admission/apply-now) → block choice-deck (title row, one row per card:
//   heading, text, CTA as a bold link = primary button); no aside in the render → no aside section;
//   anything else → warned `unhandled module`, never dropped silently.
// Links: internal hrefs are written absolute on the source host (https://www.snhu.edu/<path>);
// localize-links.mjs then turns the ones that resolve in content/ root-relative.
//
// usage: node stardust/scripts/local/eds-form.mjs <slug> [--from <render.html>] [--out <file>]
//        [--data <json>] [--dry-run]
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
if (!pageRow) { console.error(`eds-form: ${SLUG} is not a stardust/state.json page`); process.exit(2); }
const pagePath = new URL(pageRow.url).pathname.replace(/\/$/, '');
const candidates = [opt('--from'), `stardust/migrated${pagePath}/index.html`,
  `stardust/prototypes/${SLUG}-proposed.html`].filter(Boolean);
const FROM = candidates.find((f) => existsSync(f));
if (!FROM) {
  console.error(`eds-form: no render for ${SLUG} (looked at ${candidates.join(', ')})`);
  process.exit(2);
}
const OUT = opt('--out') || `content${pagePath}.html`;
const DATA_URL = `/blocks/lead-form/data/${path.basename(pagePath)}.json`;
const DATA = opt('--data') || DATA_URL.slice(1);
const $ = cheerio.load(readFileSync(FROM, 'utf8'), { decodeEntities: false });

// ---------- helpers
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').trim();
const esc = (s) => String(s).replace(/&(?![a-z]+;|#\d+;|#x[0-9a-f]+;)/gi, '&amp;')
  .replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dec = (s) => cheerio.load(`<p>${s}</p>`)('p').text();
const txt = (el) => esc(T($(el).text()));
const warn = [];

function href(h) {
  const v = String(h || '');
  if (!v || /^(#|mailto:|tel:|javascript:)/i.test(v)) return v;
  let u;
  try { u = new URL(v, `${SOURCE}${pagePath}/`); } catch { return v; }
  if (u.hostname !== 'www.snhu.edu') return /^https?:/i.test(v) ? v : u.href;
  const p = u.pathname.replace(/\/index\.html$/, '').replace(/\.html$/, '') || '/';
  return `${SOURCE}${p}${u.search}${u.hash}`;
}
// inline content: a, strong/b, em/i, sup, sub, br kept; small and spans unwrapped
function inline(node) {
  if (node.type === 'text') return esc(node.data.replace(/[ \t\n\r\f]+/g, ' '));
  if (node.type !== 'tag') return '';
  const tag = node.tagName;
  const inner = (node.children || []).map(inline).join('');
  if (tag === 'br') return '<br>';
  if (['svg', 'script', 'style', 'button', 'iframe', 'img'].includes(tag)) return '';
  if (tag === 'a') return `<a href="${esc(href($(node).attr('href')))}">${inner}</a>`;
  if (tag === 'b' || tag === 'strong') return `<strong>${inner}</strong>`;
  if (tag === 'i' || tag === 'em') return `<em>${inner}</em>`;
  if (['sup', 'sub', 'u'].includes(tag)) return `<${tag}>${inner}</${tag}>`;
  return inner;
}
const inl = (el) => ($(el).get(0)?.children || []).map(inline).join('')
  .replace(/[ \t\n\r\f]+/g, ' ').replace(/^ | $/g, '');
const p = (html) => (html ? `<p>${html}</p>` : '');
const cell = (html) => `<div>${html}</div>`;
const block = (name, rows) => `<div class="${name}">${rows.map((r) => `<div>${r.map(cell).join('')}</div>`).join('')}</div>`;

// ---------- the lead form
const options = {};
const rows = [];
const isHidden = (el) => $(el).attr('hidden') !== undefined;
const colOf = (el) => {
  const m = [...($(el).attr('class') || '').matchAll(/lead-form__col--((?:lg|sm)-\d+)/g)].map((x) => x[1]);
  return m.length ? `col=${m.join(',')}` : '';
};
// row-opening flags waiting for the next control row
let pending = [];
function push(text, conf, msgs = '', value = '') {
  const c = [...conf.slice(0, conf[0] === 'data' || conf[0] === 'config' ? 2 : 2), ...pending,
    ...conf.slice(2)].filter(Boolean).join(' ');
  pending = [];
  // every row carries the four cells (text | configuration | messages | initial value)
  rows.push([text, esc(c), msgs, value ? p(value) : '']);
}
function messages(c, conf) {
  const req = $(c).attr('data-error-required');
  const pat = $(c).attr('data-error-pattern');
  if (!req && pat) conf.push('msg=pattern');
  return [req, pat].filter(Boolean).map((m) => p(esc(m))).join('');
}
function control(group, hidden) {
  const $g = $(group);
  const hid = hidden || isHidden(group);
  const flags = (c) => ['required', 'disabled', 'autofocus'].filter((f) => $(c).attr(f) !== undefined);
  const sel = $g.children('select').get(0);
  const inp = $g.children('input').get(0);
  const fs = $g.children('fieldset').get(0);
  if (sel) {
    const name = $(sel).attr('name');
    const label = $g.find(`label[for="${$(sel).attr('id')}"]`);
    const opts = $(sel).find('option').map((_, o) => [[$(o).attr('value') ?? '', dec(T($(o).html()))]]).get();
    if (opts[0]?.[0] === '' && T(opts[0][1]) !== T(label.text())) warn.push(`${name}: placeholder "${opts[0][1]}" ≠ label "${T(label.text())}"`);
    options[name] = opts.filter(([v]) => v !== '');
    const picked = $(sel).find('option[selected]').first();
    const conf = ['select', name, ...flags(sel), hid && 'hidden', colOf(group)];
    const msgs = messages(sel, conf);
    push(p(txt(label)), conf, msgs, picked.length ? txt(picked) : '');
  } else if (inp) {
    const $i = $(inp);
    const label = $g.find(`label[for="${$i.attr('id')}"]`);
    const conf = [$i.attr('type') || 'text', $i.attr('name'), ...flags(inp), hid && 'hidden', colOf(group),
      ...['autocomplete', 'pattern', 'inputmode'].filter((a) => $i.attr(a)).map((a) => `${a}=${$i.attr(a)}`)];
    const msgs = messages(inp, conf);
    push(p(txt(label)), conf, msgs);
  } else if (fs) {
    const checks = $(fs).find('input');
    const first = checks.get(0);
    const type = $(first).attr('type');
    const name = $(first).attr('name');
    const labels = checks.map((_, c) => $(fs).find(`label[for="${$(c).attr('id')}"]`).get(0)).get();
    const vals = checks.map((_, c) => $(c).attr('value')).get();
    const sameAsLabel = vals.every((v, i) => T(v) === T($(labels[i]).text()));
    const checked = checks.filter((_, c) => $(c).attr('checked') !== undefined).map((_, c) => $(c).attr('value')).get();
    const inline = $(fs).find('.lead-form__choice--inline').length ? 'inline' : '';
    const conf = [type, name, ...flags(first), hid && 'hidden', inline, colOf(group),
      sameAsLabel ? '' : `values=${vals.join('|')}`, checked.length ? `checked=${checked.join('|')}` : ''];
    const msgs = messages(first, conf);
    const legend = $(fs).children('legend');
    push(`${p(txt(legend))}<ul>${labels.map((l) => `<li>${txt(l)}</li>`).join('')}</ul>`, conf, msgs);
  } else if ($g.find('p.lead-form__note').length) {
    push(p(inl($g.find('p.lead-form__note'))), ['note', '', hid && 'hidden']);
  } else if ($g.find('h2, h3').length) {
    const h = $g.find('h2, h3').first();
    push(`<${h.get(0).tagName}>${txt(h)}</${h.get(0).tagName}>`, ['heading', '', hid && 'hidden']);
  } else if ($g.find('p.lead-form__message').length) {
    push(p(inl($g.find('p.lead-form__message'))), ['message', '', hid && 'hidden']);
  } else if ($g.hasClass('lead-form__group--button')) {
    push(p(txt($g.find('button'))), ['button', '', hid && 'hidden', colOf(group)]);
  } else if ($g.hasClass('lead-form__group--submit')) {
    push(p(txt($g.find('button'))), ['submit', '']);
  } else if ($g.hasClass('lead-form__group--consent')) {
    push(p(inl($g.find('.lead-form__consent small').get(0) || $g.find('p').get(0))), ['consent', '']);
  } else if (!T($g.text()) && !$g.children().length) {
    // an empty grid column (the source's spacer beside the military question): layout only
  } else {
    warn.push(`unhandled form group <div class="${$g.attr('class')}">`);
  }
}
function walk(el, hidden) {
  $(el).children().each((_, c) => {
    const $c = $(c);
    const hid = hidden || isHidden(c);
    if ($c.hasClass('lead-form__row')) {
      pending = [isHidden(c) ? 'row-hidden' : 'row'];
      walk(c, hidden);
    } else if ($c.hasClass('lead-form__set')) {
      walk(c, hid);
    } else if ($c.hasClass('lead-form__group') && $c.children('.lead-form__group, .lead-form__row').length) {
      walk(c, hid);
    } else if ($c.hasClass('lead-form__group')) {
      control(c, hid);
    } else if ($c.is('p.lead-form__config')) {
      push(p(txt(c)), ['config', $c.attr('data-config') || '']);
    } else {
      warn.push(`unhandled form child <${c.tagName} class="${$c.attr('class') || ''}">`);
    }
  });
}

const sections = [];
const $main = $('main');
const h1 = $main.find('h1').first();
const form = $main.find('form.lead-form').first();
let content = h1.length ? `<h1>${inl(h1)}</h1>` : '';
let catalogue = null;
if (form.length) {
  rows.push(['', esc(`data ${DATA_URL}`), '', '']);
  walk(form.get(0), false);
  content += block('lead-form', rows);
  const progSrc = form.attr('data-programs');
  if (progSrc) {
    const file = [path.resolve(path.dirname(FROM), progSrc), `stardust/prototypes/${progSrc}`]
      .find((f) => existsSync(f));
    if (file) catalogue = JSON.parse(readFileSync(file, 'utf8'));
    else warn.push(`program catalogue not found: ${progSrc}`);
  }
}
// choice deck (apply-now sibling) → block choice-deck: title row, one row per card (heading,
// text, the CTA as a bold link paragraph = primary button)
function choiceDeck(m) {
  const deckRows = [];
  const head = $(m).children('h2,h3').first();
  if (head.length) deckRows.push([`<${head.get(0).tagName}>${inl(head)}</${head.get(0).tagName}>`]);
  $(m).find('.apply-card').each((_, c) => {
    const parts = [];
    $(c).children().each((__, n) => {
      if (/^h[2-6]$/.test(n.tagName)) parts.push(`<${n.tagName}>${inl(n)}</${n.tagName}>`);
      else if (n.tagName === 'p') parts.push(p(inl(n)));
      else if (n.tagName === 'a') {
        parts.push(p(`<strong><a href="${esc(href($(n).attr('href')))}">${inl(n)}</a></strong>`));
      } else warn.push(`choice-deck: unhandled <${n.tagName}>`);
    });
    deckRows.push([parts.join('')]);
  });
  return block('choice-deck', deckRows);
}
// any other module of the content column
$main.find('.form-page__content').children().each((_, m) => {
  if (m === h1.get(0) || m === form.get(0)) return;
  if ($(m).is('section.choice-deck')) { content += choiceDeck(m); return; }
  warn.push(`unhandled module <${m.tagName} class="${$(m).attr('class') || ''}">`);
});
sections.push(content);
const aside = $main.find('.form-page__aside');
if (T(aside.text())) warn.push('unhandled module: a non-empty aside');
// the 9/12 + 3/12 row only when the render has the aside (a full-width sibling has none)
if (aside.length) sections.push(block('section-metadata', [['style', 'aside']]));

const title = T($('title').first().text());
const desc = $('meta[name="description"]').attr('content') || '';
const meta = [['Title', esc(title)], ['Description', esc(desc)], ['Template', 'classic']];
const nav = $('header.site-header').attr('data-nav');
if (nav) meta.push(['nav', nav]);
sections.push(block('metadata', meta));
const doc = `<body>
  <header></header>
  <main>
${sections.map((s) => `    <div>${s}</div>`).join('\n')}
  </main>
  <footer></footer>
</body>
`;
const data = { options, ...(catalogue ? { programs: catalogue } : {}) };
if (DRY) {
  console.log(doc);
} else {
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, doc);
  if (form.length) {
    mkdirSync(path.dirname(DATA), { recursive: true });
    writeFileSync(DATA, `${JSON.stringify(data)}\n`);
  }
}
console.error(`eds-form: ${SLUG} from ${FROM} → ${OUT} (${rows.length} form rows, ${Object.keys(options).length} option lists${catalogue ? `, ${catalogue.rows.length} catalogue rows` : ''} → ${DATA})`);
warn.forEach((w) => console.error(`eds-form: warn: ${w}`));
