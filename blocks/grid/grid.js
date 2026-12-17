/**
 * Groups runs inside a column: consecutive lists sit side by side, consecutive icon headings
 * (what to expect) form a row of cards, a column of pictures only is a logo row. The authored
 * nodes are moved into wrappers, never rebuilt.
 * @param {Element} col
 */
function groupRuns(col) {
  // a section heading: its kicker (em) and its title line, each its own span as on the source
  col.querySelectorAll('h4').forEach((h) => {
    const icon = h.querySelector(':scope > .icon');
    if (!icon || h.querySelector(':scope > .grid-expect-label')) return;
    const label = document.createElement('span');
    label.className = 'grid-expect-label';
    label.append(...[...h.childNodes].filter((n) => n !== icon));
    h.append(label);
  });
  col.querySelectorAll('h2').forEach((h) => {
    const kicker = h.querySelector(':scope > em');
    if (!kicker || h.querySelector(':scope > .grid-heading-title')) return;
    const title = document.createElement('span');
    title.className = 'grid-heading-title';
    title.append(...[...h.childNodes].filter((n) => n !== kicker));
    h.append(title);
  });
  const kids = [...col.children];
  let run = null;
  let runKind = null;
  kids.forEach((el) => {
    let kind = null;
    if (el.tagName === 'UL') kind = 'lists';
    else if (el.tagName === 'H4' && el.querySelector('.icon')) kind = 'expect';
    if (!kind) {
      run = null;
      runKind = null;
      return;
    }
    if (kind !== runKind) {
      run = document.createElement('div');
      run.className = `grid-${kind}`;
      el.before(run);
      runKind = kind;
    }
    run.append(el);
  });
  // each expect card sits in its own item, as on the source
  col.querySelectorAll(':scope > .grid-expect > h4').forEach((h) => {
    const item = document.createElement('div');
    item.className = 'grid-expect-item';
    h.before(item);
    item.append(h);
  });
  col.querySelectorAll(':scope > .grid-lists').forEach((w) => {
    if (w.children.length < 2) w.replaceWith(...w.children);
  });
  const pictures = [...col.children].filter((el) => el.querySelector('picture, img'));
  if (pictures.length && pictures.length === col.children.length
    && !col.textContent.trim()) col.classList.add('grid-logos');
}

/**
 * Grid: one row per grid row, one cell per column; the variant `cols-A-B` gives the 12-column
 * spans (as the source's col-lg-*). With `flow`, everything authored after the grid in its
 * section joins a column: blocks with the `aside` variant the narrow one, the rest the wide one —
 * the composition the source nests (an accordion, a tuition table, statistics inside a column),
 * which authored content cannot nest. Nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .grid-row')) return;
  const spans = ([...block.classList].find((c) => /^cols-[\d-]+$/.test(c)) || 'cols-12')
    .slice(5).split('-').map(Number);
  const rows = [...block.children];
  rows.forEach((row) => {
    row.className = 'grid-row';
    const cells = [...row.children];
    while (cells.length < spans.length) {
      const empty = document.createElement('div');
      row.append(empty);
      cells.push(empty);
    }
    cells.forEach((c, i) => {
      c.className = `grid-col grid-col-${spans[i] || 12}`;
      groupRuns(c);
    });
  });
  // an empty cell takes the player authored right after the grid (auto-blocked default content)
  if (rows[0]) {
    const wrapper = block.parentElement;
    [...rows[0].children].filter((c) => !c.childNodes.length).forEach((c) => {
      const next = wrapper.nextElementSibling;
      if (next?.classList.contains('video-wrapper')) c.append(next);
    });
  }
  if (block.classList.contains('flow') && rows[0]) {
    const cols = [...rows[0].children];
    const wide = spans.indexOf(Math.max(...spans));
    const narrow = cols.findIndex((c, i) => i !== wide);
    const wrapper = block.parentElement;
    const section = wrapper.parentElement;
    let next = wrapper.nextElementSibling;
    while (next && section.contains(next)) {
      const after = next.nextElementSibling;
      const aside = next.querySelector(':scope > .aside');
      const target = aside && narrow >= 0 ? cols[narrow] : cols[wide];
      target.append(next);
      next = after;
    }
  }
}
