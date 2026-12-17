// Search block — site search over the migrated corpus (dynamic-features row 6, index-backed):
// reads /query-index.json; every page whose title, description or body text holds all the
// terms is a result, title matches first, then description, then body text (the source's
// full-text search, over the migrated corpus only); results show title, URL and snippet.
const PAGE_SIZE = 10;
const TITLE_SUFFIX = / - Southern New Hampshire University.*$/i;

export async function loadIndex(url) {
  const rows = [];
  for (let offset = 0; ; offset += 500) {
    // eslint-disable-next-line no-await-in-loop
    const resp = await fetch(`${url}?offset=${offset}&limit=500`);
    if (!resp.ok) break;
    // eslint-disable-next-line no-await-in-loop
    const json = await resp.json();
    rows.push(...json.data);
    if (offset + 500 >= json.total) break;
  }
  // the classic sidebar (related links, contact, finder) is indexed apart and left out
  return rows.filter((r) => !/noindex/i.test(r.robots || ''))
    .map((r) => ({ ...r, text: String(r.text || '').replace(r.asidetext || '\u0000', '') }));
}

function titleOf(row) {
  const h1 = String(row.title || '').split('\n')[0].trim();
  return h1 || String(row.metatitle || '').replace(TITLE_SUFFIX, '').trim();
}

export function rank(rows, query) {
  const terms = query.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  if (!terms.length) return [];
  const hasAll = (s) => terms.every((t) => String(s || '').toLowerCase().includes(t));
  const titleHits = rows.filter((r) => hasAll(titleOf(r)));
  const descHits = rows.filter((r) => !hasAll(titleOf(r)) && hasAll(r.description));
  const textHits = rows.filter((r) => !hasAll(titleOf(r)) && !hasAll(r.description)
    && hasAll(r.text));
  const seen = new Set();
  return [...titleHits, ...descHits, ...textHits].filter((r) => {
    const key = `${titleOf(r)}|${r.description}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function snippet(row, query) {
  if (row.description) return row.description;
  const text = String(row.text || '');
  const at = text.toLowerCase().indexOf(query.toLowerCase().split(/\s+/)[0]);
  const start = Math.max(0, at - 80);
  return `${start ? '…' : ''}${text.slice(start, start + 220).trim()}…`;
}

function renderItem(row, query) {
  const li = document.createElement('li');
  li.className = 'search-item';
  const url = new URL(row.path, window.location.origin).href;
  li.innerHTML = '<div class="search-item-head"><a class="search-item-title"></a></div>'
    + '<a class="search-item-url"></a><p class="search-item-snippet"></p>';
  const title = li.querySelector('.search-item-title');
  title.href = row.path;
  title.textContent = titleOf(row);
  const link = li.querySelector('.search-item-url');
  link.href = row.path;
  link.textContent = url;
  const text = snippet(row, query);
  if (text) li.querySelector('.search-item-snippet').textContent = text;
  else li.querySelector('.search-item-snippet').remove();
  return li;
}

const MARKUP = `<form class="search-form" role="search" action="/search">
  <label class="sr-only" for="search-page-q">Search</label>
  <input id="search-page-q" class="search-input" name="q" type="search" autocomplete="off">
  <button class="search-submit" type="submit">Search</button>
</form>
<div class="search-results" aria-live="polite">
  <h2 class="search-heading" hidden></h2>
  <ul class="search-list"></ul>
  <button class="search-more" type="button" hidden>Show more results</button>
</div>`;

/**
 * The block's one cell is the input placeholder (default "Search"); the page reads `?q=`
 * (the source's parameter; `?query=` accepted too) and renders the results below the form.
 * @param {Element} block
 */
export default async function decorate(block) {
  const placeholder = block.textContent.trim() || 'Search';
  block.innerHTML = MARKUP;
  const params = new URLSearchParams(window.location.search);
  const query = (params.get('q') || params.get('query') || '').trim();
  const input = block.querySelector('.search-input');
  input.placeholder = placeholder;
  input.value = query;
  if (!query) return;

  const heading = block.querySelector('.search-heading');
  const list = block.querySelector('.search-list');
  const more = block.querySelector('.search-more');
  const hits = rank(await loadIndex('/query-index.json'), query);

  heading.hidden = false;
  heading.textContent = hits.length
    ? `${hits.length} search result${hits.length === 1 ? '' : 's'} for your query "${query}"`
    : `No results for your query "${query}"`;
  let shown = 0;
  const showMore = () => {
    hits.slice(shown, shown + PAGE_SIZE).forEach((row) => list.append(renderItem(row, query)));
    shown += PAGE_SIZE;
    more.hidden = shown >= hits.length;
  };
  more.addEventListener('click', showMore);
  showMore();
}
