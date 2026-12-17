// Encode the gated home prototype as DA documents: content/index.html, content/nav.html,
// content/footer.html. Strings and hrefs are taken verbatim from the prototype (itself verbatim
// from stardust/current/pages/index.json); images point at the DA media the upload ledger lists.
// usage: node build-home-content.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as cheerio from 'cheerio';

const PROTO = 'stardust/prototypes/index-proposed.html';
const page = JSON.parse(readFileSync('stardust/current/pages/index.json', 'utf8'));
const MEDIA = 'https://content.da.live/aemcoder/e6d01cfb/media/home/';
const $ = cheerio.load(readFileSync(PROTO, 'utf8'), { decodeEntities: false });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const img = (el) => {
  const src = $(el).attr('src').replace(/^assets\/media\//, MEDIA);
  return `<img src="${src}" alt="${esc($(el).attr('alt') || '')}">`;
};
const inner = (el) => $(el).html().trim();
const block = (name, rows) => `<div class="${name}">${rows.map((cells) => `<div>${cells.map((c) => `<div>${c}</div>`).join('')}</div>`).join('')}</div>`;
const sectionMeta = (style) => block('section-metadata', [['style', style]]);
// CTA marks: strong = primary (blue), em = secondary (outline), strong + em = accent (gold)
const cta = (a) => {
  const cls = $(a).attr('class') || '';
  const link = `<a href="${esc($(a).attr('href'))}">${inner(a)}</a>`;
  if (/btn-cta/.test(cls)) return `<p><strong><em>${link}</em></strong></p>`;
  if (/btn-outline/.test(cls)) return `<p><em>${link}</em></p>`;
  return `<p><strong>${link}</strong></p>`;
};
// a video is default content: the cover picture, then the player link alone in its paragraph
// (scripts.js auto-blocks it into the video block)
const video = (box) => {
  const cover = $(box).find('img').get(0);
  const frame = $(box).find('iframe');
  return `<p>${img(cover)}</p><p><a href="${esc(frame.attr('src'))}">${esc(frame.attr('title') || '')}</a></p>`;
};
const paras = (els) => els.map((i, p) => `<${p.tagName}>${inner(p)}</${p.tagName}>`).get().join('');

const secs = $('main > section').toArray();
const out = [];

// 1 hero
{
  const s = secs[0];
  out.push(`<div>${block('hero', [
    [img($(s).find('.hero__image'))],
    [`<h1>${inner($(s).find('h1'))}</h1><p>${inner($(s).find('.hero__lede'))}</p>${$(s).find('.hero__buttons a').map((i, a) => cta(a)).get().join('')}`],
  ])}</div>`);
}
// 2 values
{
  const rows = $(secs[1]).find('.value').map((i, v) => [[img($(v).find('img')), `<h2>${$(v).find('h2').text().trim()}</h2><p>${inner($(v).find('p'))}</p>`]]).get();
  out.push(`<div>${block('cards values', rows)}</div>`);
}
// media + text split: default content on the `split` section style, in the source's order
const split = (s) => {
  const media = video($(s).find('.video'));
  const t = $(s).find('.split__text');
  const text = `<h2>${inner(t.find('h2'))}</h2>${paras(t.find('.split__copy > p'))}${t.find('a.btn').map((i, a) => cta(a)).get().join('')}`;
  const body = $(s).find('.split--media-end').length ? text + media : media + text;
  return `<div>${body}${sectionMeta('split')}</div>`;
};
// 3 split
out.push(split(secs[2]));
// 4 terms (ink)
{
  const s = $(secs[3]);
  const intro = `<h2>${inner(s.find('.terms__intro h2'))}</h2>${paras(s.find('.terms__intro p'))}`;
  const rows = [[intro], ...s.find('.term').map((i, t) => [[`<h3>${$(t).find('h3').text().trim()}</h3><p>${inner($(t).find('p'))}</p>${cta($(t).find('a'))}`]]).get()];
  out.push(`<div>${block('terms', rows)}${sectionMeta('ink')}</div>`);
}
// 5 split, media at the end
out.push(split(secs[4]));
// 6 testimonials (gray)
{
  const s = $(secs[5]);
  const rows = [[`<h2>${inner(s.find('.testimonials > h2'))}</h2>`], ...s.find('.testimonial').map((i, t) => [[
    img($(t).find('.testimonial__media img')),
    `<p>${inner($(t).find('.testimonial__quote'))}</p><p>${inner($(t).find('.testimonial__name'))}</p>`,
  ]]).get()];
  out.push(`<div>${block('testimonials', rows)}${sectionMeta('gray')}</div>`);
}
const teaserRow = (t) => {
  const a = $(t).find('.teaser__title a');
  const meta = $(t).find('.teaser__meta');
  return [img($(t).find('.teaser__image')), `<h2><a href="${esc(a.attr('href'))}">${inner(a)}</a></h2>${meta.length ? `<p>${inner(meta)}</p>` : ''}`];
};
// 7 programs
{
  const s = $(secs[6]);
  const t = s.find('.programs__text');
  const lead = `<h2>${inner(t.find('h2'))}</h2>${paras(t.find('.split__copy > p'))}${cta(t.find('a.btn'))}`;
  out.push(`<div>${block('teasers programs', [[lead], ...s.find('.teaser').map((i, x) => [teaserRow(x)]).get()])}</div>`);
}
// 8 badges (gray): the title as default content
{
  const s = $(secs[7]);
  const rows = s.find('.badge-card').map((i, c) => [[
    `<h3>${inner($(c).find('h3'))}</h3>${paras($(c).children('p'))}`,
    $(c).find('.badge-card__logos img').map((j, m) => `<p>${img(m)}</p>`).get().join(''),
  ]]).get();
  out.push(`<div><h2>${inner(s.find('.section__title'))}</h2>${block('cards badges', rows)}${sectionMeta('gray')}</div>`);
}
// 9 faculty
{
  const s = $(secs[8]);
  const intro = `<h2>${inner(s.find('.faculty__intro h2'))}</h2>${paras(s.find('.faculty__intro p'))}`;
  const rows = [[intro], ...s.find('.person').map((i, p) => [[img($(p).find('img')), `<h3>${inner($(p).find('h3'))}</h3>${paras($(p).find('.person__text p'))}`]]).get()];
  out.push(`<div>${block('faculty', rows)}</div>`);
}
// 10 learning: default content on the `learning` section style (title, then video + text twice)
{
  const s = $(secs[9]);
  const items = s.find('.learning__item').map((i, it) => `${video($(it).find('.video'))}<h2>${inner($(it).find('h2'))}</h2>${paras($(it).children('p'))}${cta($(it).find('a.btn'))}`).get().join('');
  out.push(`<div><h2>${inner(s.find('.learning__title'))}</h2>${items}${sectionMeta('learning')}</div>`);
}
const accordionRows = (root) => {
  const rows = [];
  $(root).find('.accordion__trigger').each((i, b) => {
    rows.push([`<p>${inner(b)}</p>`, inner($(b).next('.accordion__panel').find('.accordion__content'))]);
  });
  return rows;
};
// 11 FAQ + news
{
  const s = $(secs[10]);
  const faq = block('accordion faq', [[`<h3>${inner(s.find('.faq__title'))}</h3>`], ...accordionRows(s.find('.faq'))]);
  const news = block('teasers news', [[`<h2>${inner(s.find('.news__title'))}</h2>`], ...s.find('.news .teaser').map((i, x) => [teaserRow(x)]).get()]);
  out.push(`<div>${faq}${news}</div>`);
}
// 12 ready to get started: default content on the ink cta-band style
{
  const s = $(secs[11]);
  out.push(`<div><h2>${inner(s.find('.cta-band h2'))}</h2>${paras(s.find('.cta-band p'))}${cta(s.find('.cta-band a'))}${sectionMeta('cta-band')}</div>`);
}
// 13 references (gray)
{
  const s = $(secs[12]);
  out.push(`<div>${block('accordion references', [[`<h3>${inner(s.find('.references h3'))}</h3>`], ...accordionRows(s.find('.references'))])}${sectionMeta('gray')}</div>`);
}

const metadata = block('metadata', [
  ['Title', esc(page.title)],
  ['Description', esc(page.description)],
]);
out[out.length - 1] = out[out.length - 1].replace(/<\/div>$/, `${metadata}</div>`);

const doc = (sections) => `<body>\n  <header></header>\n  <main>\n${sections.map((x) => `    ${x}`).join('\n')}\n  </main>\n  <footer></footer>\n</body>\n`;

mkdirSync('content', { recursive: true });
writeFileSync('content/index.html', doc(out));

// nav: brand | utility | primary navigation | Apply Now dialog
{
  const h = $('header.site-header');
  const brand = h.find('a.brand');
  const brandSec = `<div>${h.find('.brand img').map((i, m) => `<p>${img(m)}</p>`).get().join('')}<p><a href="${esc(brand.attr('href'))}" title="${esc(brand.attr('title'))}">${esc(brand.attr('title'))}</a></p></div>`;
  const link = (a) => {
    const label = $(a).attr('aria-label');
    return `<a href="${esc($(a).attr('href'))}"${label ? ` title="${esc(label)}"` : ''}>${inner(a)}</a>`;
  };
  const utility = `<div><ul>${h.find('.utility li a').map((i, a) => `<li>${link(a)}</li>`).get().join('')}</ul></div>`;
  const items = h.find('.nav-list > .nav-item').map((i, li) => {
    const top = $(li).children('a.nav-link');
    const cols = $(li).find('.dropdown__col').map((j, col) => {
      const heading = $(col).children('.dropdown__heading').text().trim();
      const links = $(col).find('a.dropdown__item').map((k, a) => `<li>${link(a)}</li>`).get().join('');
      return heading ? `<li>${esc(heading)}<ul>${links}</ul></li>` : links;
    }).get().join('');
    return `<li>${link(top)}<ul>${cols}</ul></li>`;
  }).get().join('');
  const primary = `<div><ul>${items}</ul></div>`;
  const m = h.find('.apply-modal');
  const cards = m.find('.apply-card').map((i, c) => {
    const a = $(c).find('a');
    return `<h2>${inner($(c).find('h2'))}</h2><p>${inner($(c).find('p'))}</p><p><strong><a href="${esc(a.attr('href'))}" title="${esc(a.attr('title'))}">${inner(a)}</a></strong></p>`;
  }).get().join('');
  const apply = `<div><h2>${inner(m.find('.apply-modal__header h2'))}</h2>${cards}</div>`;
  writeFileSync('content/nav.html', doc([brandSec, utility, primary, apply]));
}

// footer: utility lists | signature | legal links | social links
{
  const f = $('footer.site-footer');
  const list = (ul) => `<ul>${$(ul).find('a').map((i, a) => `<li><a href="${esc($(a).attr('href'))}">${inner(a)}</a></li>`).get().join('')}</ul>`;
  const utility = `<div>${f.find('.footer-utility ul').map((i, ul) => list(ul)).get().join('')}</div>`;
  const rows = f.find('.signature__row').map((i, r) => {
    const parts = $(r).children().map((j, c) => (c.tagName === 'b' ? `<strong>${inner(c)}</strong>` : inner(c))).get();
    return i === 0 ? `<p>${parts.join(' ')}</p>` : `<p>${parts.join('<br>')}</p>`;
  }).get().join('');
  const signature = `<div>${rows}</div>`;
  const links = `<div>${list(f.find('.footer-links ul'))}</div>`;
  const social = `<div><ul>${f.find('.social-links a').map((i, a) => {
    const icon = ($(a).find('.icon').attr('class') || '').split(' ').find((c) => c.startsWith('icon-')).replace(/^icon-/, '').replace('--', '-');
    return `<li><a href="${esc($(a).attr('href'))}" title="${esc($(a).attr('aria-label'))}">:${icon}:</a></li>`;
  }).get().join('')}</ul></div>`;
  writeFileSync('content/footer.html', doc([utility, signature, links, social]));
}
console.log('content/index.html, content/nav.html, content/footer.html written');
