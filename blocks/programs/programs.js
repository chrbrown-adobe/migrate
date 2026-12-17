/**
 * Programs (classic listing): a program list table under a blue level header. Rows: the first
 * row is the caption (screen-reader only) | the level header; every other row one program — its
 * link | an optional list of its concentrations (the list moves whole into a row of its own;
 * each item reads as an indented row, as the source table). Template-slotted: the authored
 * paragraphs, lists and links are moved into the table cells, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > table')) return;
  const rows = [...block.children];
  const table = document.createElement('table');
  table.className = 'programs-table';
  const caption = document.createElement('caption');
  caption.className = 'programs-caption';
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');
  const headRow = document.createElement('tr');
  thead.append(headRow);
  const head = rows[0] && !rows[0].querySelector('a[href]') ? rows.shift() : null;
  if (head) {
    const [capCell, levelCell] = [...head.children];
    if (capCell && levelCell) caption.append(...capCell.childNodes);
    const th = document.createElement('th');
    th.scope = 'col';
    th.append(...(levelCell || capCell).childNodes);
    headRow.append(th);
  }
  // stripes run over every visible line (programs and concentrations), as the source's rows
  let line = 0;
  const stripe = (el) => {
    line += 1;
    if (line % 2) el.classList.add('programs-odd');
  };
  rows.forEach((row) => {
    const [name, concs] = [...row.children];
    if (name && name.textContent.trim()) {
      const tr = document.createElement('tr');
      tr.className = 'programs-name';
      const td = document.createElement('td');
      td.append(...name.childNodes);
      tr.append(td);
      stripe(tr);
      tbody.append(tr);
    }
    const list = concs?.querySelector('ul, ol');
    if (list) {
      // the authored concentration list moves whole into one row; each item reads as a row
      const tr = document.createElement('tr');
      tr.className = 'programs-concs';
      const td = document.createElement('td');
      td.append(list);
      list.querySelectorAll(':scope > li').forEach(stripe);
      tr.append(td);
      tbody.append(tr);
    }
  });
  if (caption.childNodes.length) table.append(caption);
  if (headRow.children.length) table.append(thead);
  table.append(tbody);
  block.replaceChildren(table);
}
