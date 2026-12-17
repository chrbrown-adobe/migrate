/**
 * Table (article template: tables in long-form copy, and in accordion answers loaded from their
 * fragment): one block row per table row, one cell per column. The first row is the header row
 * (th) unless the block carries `no-header`. Authored cell content is moved into the cells, never
 * rebuilt. A cell the source spanned over several rows is authored once with empty cells below.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > table')) return;
  const head = !block.classList.contains('no-header');
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');
  [...block.children].forEach((row, i) => {
    const header = head && i === 0;
    const tr = document.createElement('tr');
    [...row.children].forEach((cell) => {
      const c = document.createElement(header ? 'th' : 'td');
      if (header) c.scope = 'col';
      c.append(...cell.childNodes);
      tr.append(c);
    });
    (header ? thead : tbody).append(tr);
  });
  if (thead.children.length) table.append(thead);
  table.append(tbody);
  block.replaceChildren(table);
}
