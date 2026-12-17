// Builds stardust/prototypes/<slug>-proposed.html for the `form` archetype (admission/request-information lead form,
// admission/apply-now choice page: a title and a form or a choice deck in the classic SNHU template's content column)
// from the captured page: clean re-authored markup, every string, href, option and value taken verbatim from the
// capture (no rewording, no DOM copy). Footer = the gated canon footer from the home prototype, unchanged. Header =
// the canon header, or — when the source header carries no primary navigation (no nav.mega-menu) — its MINIMAL
// variant: the same .site-header / .header-top / .brand / .utility markup with the source's own utility links only,
// selected by `site-header--minimal` + data-nav="/nav-minimal" (EDS: page metadata `nav: /nav-minimal`, a nav
// document holding brand + tools sections only; header.js adds the class when the nav document has no sections
// list). The classic template (OpenSans/Oswald) lives in classic.css; the form archetype's own modules in --css.
// The lead form is rebuilt native (stardust/dynamic-features.md row 8, f-request-info: rebuild-native, interim —
// the UI is rebuilt, the submit posts nowhere until the owner wires the endpoint, decision A3): no action, data-
// endpoint="pending"; the source's Vue cascade (attend → degree level → area → program) reads a catalogue written
// from the capture's data_ExperienceAchievement blob to assets/data/<slug>-programs.json. Hidden attribution
// inputs (utm_*, click ids) are martech of the source endpoint and are not carried (counted on stderr).
// Written for the archetype and its sibling form pages: blocks it does not model are reported on stderr
// ("unhandled block …") and never silently dropped.
// usage: node stardust/scripts/local/build-form.mjs [slug] [--out <file>] [--css <page css>] [--state <k=v;…>] [--focus <id>]
//   slug defaults to admission-request-information; the page URL comes from the capture's JSON (finalUrl / url).
//   --css     the archetype stylesheet linked after canon.css + classic.css (default admission-request-information.css)
//   --state   the OBSERVED initial field state of the gate instrument's session, by control id and option TEXT, e.g.
//             "inqAppModality=Online;inqAppProgramGroup=Bachelor's;inqAppCategory=Business;inqAppExpAchievement=BS
//             Business Admin;inqAppCountry=United States" — the live page restores the visitor's program of interest
//             (a personalization slot: one captured value frozen, logged as a residual). Dependent selects are filled
//             from the catalogue for the chosen parents. Radios take the capture's IsSelected defaults.
//   --focus   id of the control the live page focuses once the program is restored (autofocus)
// Writes: stardust/prototypes/<slug>-proposed.html (or --out), stardust/prototypes/assets/data/<slug>-programs.json
//   (when the page has the program cascade)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as cheerio from 'cheerio';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).join('\n'));
  process.exit(0);
}
const VALUED = ['--out', '--css', '--state', '--focus'];
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const SLUG = args.find((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1])) || 'admission-request-information';
const CAP = 'stardust/current';
const OUT = 'stardust/prototypes';
const OUT_FILE = opt('--out') || `${OUT}/${SLUG}-proposed.html`;
const PAGE_CSS = opt('--css') || 'admission-request-information.css';
const STATE = Object.fromEntries((opt('--state') || '').split(';').filter(Boolean).map((kv) => {
  const i = kv.indexOf('='); return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
}));
const FOCUS = opt('--focus');
const $ = cheerio.load(readFileSync(`${CAP}/pages/${SLUG}.html`, 'utf8'));
const T = (s) => String(s ?? '').replace(/[ \t\n\r\f]+/g, ' ').replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const txt = (el) => esc(T($(el).text()));
const unhandled = (what, el) => console.error(`unhandled ${what}:`, el.tagName, $(el).attr('class') || '', `"${T($(el).text()).slice(0, 60)}"`);
const hiddenStyle = (el) => /display:\s*none/.test($(el).attr('style') || '');

// the capture's option data blobs (data_<control id>): radio defaults (IsSelected) and the program catalogue
const data = {};
$('[id^="data_"]').each((_, d) => {
  try { data[$(d).attr('id').slice(5)] = JSON.parse($(d).text()); } catch { console.error('unparsed data blob', $(d).attr('id')); }
});
let catalogue = null;
if (Array.isArray(data.ExperienceAchievement)) {
  const seen = new Set();
  catalogue = [];
  for (const r of data.ExperienceAchievement) {
    const row = [r.Location?.Value, r.ProgramGroup?.Text, r.ProgramGroup?.Value, r.Category?.Text, r.Category?.Value, r.ExperienceAchievement?.Text, r.ExperienceAchievement?.Value];
    const k = row.join('|');
    if (!seen.has(k)) { seen.add(k); catalogue.push(row); }
  }
}
// option lists of the cascade for the observed state: [value, text] pairs, first-seen order of the catalogue
// the source lists each level alphabetically; the area list leads with "Undecided" and the source's own "All Subjects"
// entry (every program of the level — value "all" here, the source's value is not in the capture)
const uniq = (rows, vi, ti) => {
  const m = new Map(); rows.forEach((r) => { if (!m.has(r[vi])) m.set(r[vi], r[ti]); });
  const list = [...m].sort((a, b) => a[1].localeCompare(b[1], 'en'));
  if (vi !== 4) return list;
  const und = list.filter(([, t]) => t === 'Undecided');
  return [...und, ['all', 'All Subjects'], ...list.filter(([, t]) => t !== 'Undecided')];
};
const cascade = {};
if (catalogue) {
  const modSel = $('#inqAppModality');
  const mod = modSel.find('option').filter((_, o) => T($(o).text()) === STATE.inqAppModality).attr('value');
  if (STATE.inqAppModality && !mod) console.error('state: no inqAppModality option', STATE.inqAppModality);
  let rows = mod ? catalogue.filter((r) => r[0] === mod) : [];
  const levels = [['inqAppProgramGroup', 2, 1], ['inqAppCategory', 4, 3], ['inqAppExpAchievement', 6, 5]];
  for (const [id, vi, ti] of levels) {
    if (!rows.length) break;
    const opts = uniq(rows, vi, ti);
    cascade[id] = opts;
    const pick = opts.find(([, t]) => t === STATE[id]);
    if (STATE[id] && !pick) { console.error(`state: no ${id} option "${STATE[id]}" under the chosen parents`); break; }
    if (!pick) break;
    if (pick[0] !== 'all') rows = rows.filter((r) => r[vi] === pick[0]);
  }
}

// ---- form controls -------------------------------------------------------------------------------------------
let hiddenInputs = 0;
const colClass = (el) => {
  const cls = ($(el).attr('class') || '').split(/\s+/);
  const mods = cls.map((c) => c.match(/^col-(lg|sm)-(\d+)$/)).filter(Boolean).map((m) => `lead-form__col--${m[1]}-${m[2]}`);
  return cls.some((c) => /^col(-|$)/.test(c)) ? ` lead-form__col${mods.map((m) => ` ${m}`).join('')}` : '';
};
// the source's client-validation contract, carried verbatim: pattern / inputmode and the per-field messages
// (data-invalidrequired / data-invalidpattern → data-error-required / data-error-pattern)
const vattrs = (el) => {
  const $e = $(el);
  return [['pattern', 'pattern'], ['inputmode', 'inputmode'], ['maxlength', 'maxlength'], ['data-invalidrequired', 'data-error-required'], ['data-invalidpattern', 'data-error-pattern']]
    .filter(([a]) => $e.attr(a) !== undefined).map(([a, b]) => ` ${b}="${esc($e.attr(a))}"`).join('');
};
const errorSlot = '<span class="lead-form__error" aria-live="polite"></span>';
function selectEl(sel) {
  const $s = $(sel);
  const id = $s.attr('id');
  let options = $s.find('option').map((_, o) => [[$(o).attr('value') || '', T($(o).text())]]).get();
  if (cascade[id]) options = [options[0], ...cascade[id]];
  const chosen = STATE[id];
  const picked = chosen ? options.find(([v, t]) => v && t === chosen) : null;
  if (chosen && !picked) console.error(`state: no option "${chosen}" on #${id}`);
  const disabled = $s.is('[disabled]') && !(cascade[id] && picked);
  const req = $s.is('[required]');
  const html = `<select class="lead-form__select" id="${esc(id)}" name="${esc($s.attr('name') || id)}"${req ? ' required' : ''}${disabled ? ' disabled' : ''}${vattrs(sel)}>${options.map(([v, t]) => `<option value="${esc(v)}"${picked && picked[0] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  return { html, valid: Boolean(picked && picked[0]) };
}
function choiceGroup(fs, groupEl) {
  const $fs = $(fs);
  const legend = T($fs.children('legend').text());
  const items = $fs.find('.custom-control').map((_, c) => {
    const inp = $(c).find('input').first();
    const lab = $(c).find('label').first();
    const type = inp.attr('type') === 'checkbox' ? 'checkbox' : 'radio';
    const name = inp.attr('name');
    const opt0 = (data[name] || []).find((d) => d.ID === inp.attr('id'));
    const id = `${name}-${inp.attr('value')}`.replace(/[^\w-]+/g, '-');
    return `<div class="lead-form__choice lead-form__choice--${type}${$(c).hasClass('custom-control-inline') ? ' lead-form__choice--inline' : ''}"><input class="lead-form__check" type="${type}" id="${esc(id)}" name="${esc(name)}" value="${esc(inp.attr('value') || '')}"${inp.is('[required]') ? ' required' : ''}${opt0?.IsSelected ? ' checked' : ''}${vattrs(inp)}><label for="${esc(id)}">${txt(lab)}</label></div>`;
  }).get().join('');
  return `<fieldset class="lead-form__fieldset">${legend ? `<legend>${esc(legend)}</legend>` : ''}${items}</fieldset>`;
}
// one .form-group → one field wrapper; null when the group carries nothing
function group(g, extraCls = '') {
  const $g = $(g);
  const hidden = hiddenStyle(g);
  const parts = [];
  let valid = false;
  let kind = 'field';
  $g.children().each((_, c) => {
    const $c = $(c);
    if (/^data_/.test($c.attr('id') || '') || c.tagName === 'script') return; // option data blobs (read above)
    if ($c.hasClass('select-group') || ($c.is('div') && $c.find('> select').length)) {
      const s = selectEl($c.find('select')[0]);
      valid = valid || s.valid;
      parts.push(`<label class="sr-only" for="${esc($c.find('select').attr('id'))}">${txt($c.find('label').first())}</label>${s.html}${errorSlot}`);
    } else if (c.tagName === 'input' && $c.hasClass('form-control')) {
      const lab = $g.children(`label[for="${$c.attr('id')}"]`);
      const id = $c.attr('id');
      parts.push(`<input class="lead-form__input" type="${esc($c.attr('type') || 'text')}" id="${esc(id)}" name="${esc($c.attr('name') || id)}"${$c.attr('autocomplete') ? ` autocomplete="${esc($c.attr('autocomplete'))}"` : ''}${$c.is('[required]') ? ' required' : ''}${$c.is('[disabled]') ? ' disabled' : ''}${FOCUS === id ? ' autofocus' : ''}${vattrs(c)}><label class="lead-form__float" for="${esc(id)}">${txt(lab)}</label>${errorSlot}`);
    } else if (c.tagName === 'label' && $c.hasClass('form-control-placeholder')) { /* paired with its input above */
    } else if (c.tagName === 'fieldset') {
      kind = 'choices';
      if ($c.find('.custom-control').length) parts.push(choiceGroup(c, g) + errorSlot);
      else if (T($c.text())) parts.push(`<p class="lead-form__note">${txt($c.find('legend'))}</p>`);
    } else if (c.tagName === 'span' && $c.hasClass('error')) {
      if (T($c.text())) { kind = 'message'; parts.push(`<p class="lead-form__message">${txt(c)}</p>`); }
    } else if (c.tagName === 'button') {
      const type = $c.attr('type') || 'button';
      const cls = $c.attr('class') || '';
      kind = type === 'submit' ? 'submit' : 'button';
      parts.push(`<button class="btn ${/btn-cta/.test(cls) ? 'btn-cta' : 'btn-primary'}${/btn-block/.test(cls) ? ' btn-block' : ''}${type === 'submit' ? ' lead-form__submit' : ''}" type="${esc(type)}">${txt(c)}</button>`);
    } else if (c.tagName === 'small') {
      kind = 'consent';
      parts.push(`<p class="lead-form__consent"><small>${inline(c)}</small></p>`);
    } else if (c.tagName === 'h2') {
      kind = 'heading';
      parts.push(`<h2 class="lead-form__heading"><span>${txt(c)}</span></h2>`);
    } else if ($c.hasClass('form-group')) {
      const inner = group(c);
      if (inner) parts.push(inner);
    } else if ($c.hasClass('form-row')) {
      parts.push(row(c, hiddenStyle(c)));
    } else if (T($c.text()) || $c.find('input:not([type=hidden]),select,button').length) unhandled('form group child', c);
  });
  const col = colClass(g);
  if (!parts.length && !col) return null;
  return `<div class="lead-form__group lead-form__group--${kind}${col}${valid ? ' is-valid' : ''}${extraCls}"${hidden ? ' hidden' : ''}>${parts.join('')}</div>`;
}
function inline(node) {
  return (node.children || []).map((n) => {
    if (n.type === 'text') return esc(n.data.replace(/[ \t\n\r\f]+/g, ' '));
    if (n.type !== 'tag') return '';
    if (n.tagName === 'a') return `<a href="${esc($(n).attr('href') || '')}">${inline(n)}</a>`;
    if (['b', 'strong', 'em', 'i', 'span'].includes(n.tagName)) return n.tagName === 'span' ? inline(n) : `<${n.tagName}>${inline(n)}</${n.tagName}>`;
    if (n.tagName === 'br') return '<br>';
    unhandled('inline', n);
    return inline(n);
  }).join('').replace(/^ +| +$/g, '');
}
function row(r, hid) {
  const cols = $(r).children().map((__, g) => ($(g).hasClass('form-group') ? group(g) : (T($(g).text()) ? (unhandled('form row child', g), null) : null))).get().filter(Boolean);
  return `<div class="lead-form__row"${hid ? ' hidden' : ''}>${cols.join('')}</div>`;
}
// walk a container of the form in source order: groups, rows, plain wrappers (a hidden wrapper hides its fields)
function walk(el, hiddenParent = false) {
  const out = [];
  $(el).children().each((_, c) => {
    const $c = $(c);
    const hid = hiddenParent || hiddenStyle(c);
    if (c.tagName === 'input' && $c.attr('type') === 'hidden') { hiddenInputs++; return; }
    if (c.tagName === 'span' && $c.attr('aria-hidden') === 'true') { // the thank-you path: the source's hidden config label
      if (T($c.text())) out.push(`<p class="sr-only lead-form__config" aria-hidden="true" data-config="thank-you">${txt(c)}</p>`);
      return;
    }
    if (/^data_/.test($c.attr('id') || '')) return;
    if ($c.hasClass('form-row')) {
      out.push(row(c, hid));
    } else if ($c.hasClass('form-group')) {
      const g = group(c, '');
      if (g) out.push(hid && !hiddenStyle(c) ? g.replace(/^<div /, '<div hidden ') : g);
    } else if (c.tagName === 'div' && !($c.attr('class') || '').trim()) {
      const inner = walk(c, hid);
      if (inner.length) out.push(hid ? `<div class="lead-form__set" hidden>${inner.join('')}</div>` : inner.join(''));
    } else if (c.tagName === 'div' && $c.attr('id') && !T($c.text()) && !$c.find('input:not([type=hidden]),select').length) {
      /* an empty client-rendered slot (previous-college table) */
    } else if (T($c.text()) || $c.find('input:not([type=hidden]),select,button').length) unhandled('form block', c);
  });
  return out;
}
function leadForm(app) {
  const form = $(app).find('form').first();
  const thanks = T(form.find('#errorTYP').text());
  const body = walk(form[0]);
  if (catalogue) {
    mkdirSync(`${OUT}/assets/data`, { recursive: true });
    writeFileSync(`${OUT}/assets/data/${SLUG}-programs.json`, JSON.stringify({ columns: ['location', 'level', 'levelValue', 'area', 'areaValue', 'program', 'programValue'], rows: catalogue }));
  }
  return `<form class="lead-form" novalidate data-endpoint="pending"${catalogue ? ` data-programs="assets/data/${SLUG}-programs.json"` : ''}${thanks ? ` data-thank-you="${esc(thanks)}"` : ''}>
${body.join('\n')}
</form>`;
}

// choice deck (card-group of color-block cards: heading, text, one CTA) — the canon apply-card markup
function choiceDeck(el) {
  const $d = $(el);
  const head = $d.find('.card-group-header').children('h2,h3').first();
  const cards = $d.find('.card').map((_, c) => {
    const a = $(c).find('.card-footer a').first();
    return `<div class="apply-card"><h3>${txt($(c).find('h3,h2').first())}</h3>${$(c).find('.card-text p').map((__, p) => `<p>${txt(p)}</p>`).get().join('')}${a.length ? `<a class="btn btn-primary" href="${esc(a.attr('href') || '')}">${txt(a)}</a>` : ''}</div>`;
  }).get();
  return `<section class="choice-deck">${head.length ? `<h2>${txt(head)}</h2>` : ''}<div class="choice-deck__cards">\n${cards.join('\n')}\n</div></section>`;
}

// ---- page ------------------------------------------------------------------------------------------------------
const out = [];
const w = (s) => out.push(s);
w(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(T($('title').first().text()))}</title>
<meta name="description" content="${esc($('meta[name="description"]').attr('content') || '')}">
<link rel="stylesheet" href="canon.css">
<link rel="stylesheet" href="classic.css">
<link rel="stylesheet" href="${esc(PAGE_CSS)}">
</head>
<body class="tpl-classic">`);
const home = readFileSync(`${OUT}/index-proposed.html`, 'utf8').split('\n');
const hs = home.findIndex((l) => l.startsWith('<header')); const he = home.findIndex((l) => l.startsWith('</header>'));
const fs0 = home.findIndex((l) => l.startsWith('<footer')); const fe = home.findIndex((l) => l.startsWith('</footer>'));
const srcHeader = $('header').first();
if (srcHeader.find('nav.mega-menu').length) {
  w(home.slice(hs, he + 1).join('\n'));
} else {
  // minimal variant: canon brand + skip link, the source's utility links verbatim
  const brand = home.slice(hs, he + 1).find((l) => l.startsWith('<a class="brand"'));
  const skip = srcHeader.find('a.skip-navigation').first();
  const links = srcHeader.find('nav.utility a').map((_, a) => `<li><a href="${esc($(a).attr('href') || '')}">${txt(a)}</a></li>`).get();
  srcHeader.children().find('*').each((_, n) => {
    if (n.tagName === 'nav' && !$(n).hasClass('utility')) unhandled('header nav', n);
  });
  w(`<header class="site-header site-header--minimal" data-nav="/nav-minimal">
<div class="container header-top">
<a class="skip-link" href="${esc(skip.attr('href') || '#main-content')}">${txt(skip) || 'Skip to main content'}</a>
${brand}
<div class="header-actions">
<nav class="utility" aria-label="${esc(srcHeader.find('nav.utility').attr('aria-label') || 'Header Utility Links')}"><ul>
${links.join('\n')}
</ul></nav>
</div>
</div>
</header>`);
}

const main = $('main').first();
const parts = [];
let hasForm = false;
main.find('h1').first().each((_, h) => parts.push(`<h1 class="form-page__title">${txt($(h).find('.main').length ? $(h).find('.main') : h)}</h1>`));
const col = main.find('h1').first().parent();
col.children().each((_, c) => {
  const $c = $(c);
  if (c.tagName === 'h1' || c.tagName === 'script') return;
  if ($c.hasClass('inqAppForm') || $c.find('form').length) { hasForm = true; parts.push(leadForm(c)); } else if ($c.hasClass('card-group')) parts.push(choiceDeck(c));
  else if (T($c.text()) || $c.find('img,iframe,video').length) unhandled('block', c);
});
// anything in main outside the title's column (the aside, other rows) is reported
main.find('aside').each((_, a) => { if (T($(a).text())) unhandled('aside', a); });
const hasAside = main.find('aside').length > 0;
if (hiddenInputs) console.error(`note: ${hiddenInputs} hidden attribution input(s) of the source endpoint not carried (dynamic-features row 8, A3)`);

w(`<main id="main-content" class="form-page" tabindex="-1">
<div class="container"><div class="form-page__layout${hasAside ? '' : ' form-page__layout--full'}">
<div class="form-page__content">
${parts.join('\n')}
</div>${hasAside ? '\n<aside class="form-page__aside"></aside>' : ''}
</div></div>
</main>`);
w(home.slice(fs0, fe + 1).join('\n'));
w(`<script src="site.js" defer></script>${hasForm ? '\n<script src="form.js" defer></script>' : ''}
</body>
</html>`);
writeFileSync(OUT_FILE, out.join('\n'));
console.log(`wrote ${OUT_FILE} (${out.join('\n').length} chars)`);
