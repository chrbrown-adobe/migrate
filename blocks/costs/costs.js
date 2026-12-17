/** presentational clones carry no Experience Workspace instrumentation (EW4) */
function stripInstrumentation(el) {
  [el, ...el.querySelectorAll('*')].forEach((n) => {
    [...n.attributes].forEach((attr) => {
      if (attr.name.startsWith('data-') && attr.name.endsWith('-index')) n.removeAttribute(attr.name);
    });
  });
  return el;
}

let instance = 0;

/**
 * Tuition table (program template): the first row is the header (its first cell names the row
 * headers for screen readers), then one row per student type (type | per credit | per course |
 * per degree), then an optional one-cell note. Desktop shows a table; phones show each type as a
 * toggle over label/value pairs (the labels are presentational clones of the header cells).
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .costs-rows')) return;
  instance += 1;
  const rows = [...block.children];
  const header = rows.find((r) => r.children.length > 1);
  const head = document.createElement('div');
  head.className = 'costs-header';
  head.setAttribute('role', 'row');
  const list = document.createElement('div');
  list.className = 'costs-rows';
  const note = document.createElement('div');
  note.className = 'costs-note';
  const heads = header ? [...header.children] : [];
  heads.forEach((c, i) => {
    const h = document.createElement('div');
    h.className = i === 0 ? 'costs-head sr-only' : 'costs-head';
    h.setAttribute('role', 'columnheader');
    h.append(...c.childNodes);
    head.append(h);
  });
  let n = 0;
  rows.forEach((row) => {
    if (row === header) return;
    const cells = [...row.children];
    if (cells.length === 1) {
      note.append(...cells[0].childNodes);
      return;
    }
    const id = `costs-${instance}-${n}`;
    const item = document.createElement('div');
    item.className = 'costs-row';
    item.setAttribute('role', 'row');
    const type = document.createElement('div');
    type.className = 'costs-type';
    type.setAttribute('role', 'button');
    type.setAttribute('tabindex', '0');
    type.setAttribute('aria-expanded', String(n === 0));
    type.setAttribute('aria-controls', id);
    type.append(...cells[0].childNodes);
    const details = document.createElement('div');
    details.className = 'costs-details';
    details.id = id;
    cells.slice(1).forEach((c, i) => {
      const pair = document.createElement('div');
      pair.className = 'costs-cell';
      pair.setAttribute('role', 'cell');
      const label = document.createElement('div');
      label.className = 'costs-label';
      label.setAttribute('aria-hidden', 'true');
      if (heads[i + 1]) {
        head.children[i + 1].childNodes.forEach((node) => label.append(node.cloneNode(true)));
      }
      const value = document.createElement('div');
      value.className = 'costs-value';
      value.append(...c.childNodes);
      pair.append(stripInstrumentation(label), value);
      details.append(pair);
    });
    item.append(type, details);
    list.append(item);
    n += 1;
  });
  const toggle = (t) => {
    if (window.matchMedia('(width >= 992px)').matches) return;
    t.setAttribute('aria-expanded', String(t.getAttribute('aria-expanded') !== 'true'));
  };
  list.addEventListener('click', (e) => {
    const t = e.target.closest('.costs-type');
    if (t) toggle(t);
  });
  list.addEventListener('keydown', (e) => {
    const t = e.target.closest('.costs-type');
    if (t && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      toggle(t);
    }
  });
  const table = document.createElement('div');
  table.className = 'costs-table';
  table.setAttribute('role', 'table');
  table.append(head, list);
  block.replaceChildren(table, ...(note.childNodes.length ? [note] : []));
}
