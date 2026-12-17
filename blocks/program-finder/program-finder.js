/**
 * Program finder (/program-finder, dynamic feature f-program-finder, client-only): checkbox
 * filter groups beside the programs table; the rows are filtered in the page by their location,
 * level and category tags. Rows, classified by content (never by index):
 * - key rows `reset | label`, `submit | label` (the filter buttons, in order), `caption | text`,
 *   `header | Program | Offered`;
 * - a filter group: a heading | the option list (its first option selects the whole group);
 * - a program: its name link (a concentration: the link in a list) | online link | campus link |
 *   locations | levels | categories (the group options it matches, comma-separated; the first tag
 *   cell matches the first group, and so on).
 * Authored nodes are moved into the form and the table, never rebuilt.
 * @ew-exempt the key cells (reset, submit, caption, header) and the tag cells are configuration:
 *   read for the filter, not displayed
 * @param {Element} block
 */
const KEYS = ['reset', 'submit', 'caption', 'header'];
const textOf = (cell) => (cell?.textContent || '').replace(/\s+/g, ' ').trim();
const tagsOf = (cell) => textOf(cell).split(',').map((t) => t.trim()).filter(Boolean);

function filterButton(cell, kind) {
  const btn = document.createElement('div');
  btn.className = `program-finder-button ${kind}`;
  btn.setAttribute('role', 'button');
  btn.tabIndex = 0;
  btn.append(...cell.childNodes);
  return btn;
}

export default function decorate(block) {
  if (block.querySelector(':scope > .program-finder-filters')) return;
  const filters = document.createElement('form');
  filters.className = 'program-finder-form';
  filters.setAttribute('novalidate', '');
  const table = document.createElement('table');
  table.className = 'program-finder-table';
  const groups = [];
  let tbody = null;
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const key = textOf(cells[0]).toLowerCase();
    if (KEYS.includes(key) && !cells[0].querySelector('a')) {
      if (key === 'reset' || key === 'submit') filters.append(filterButton(cells[1], key));
      if (key === 'caption') {
        const cap = document.createElement('caption');
        cap.className = 'program-finder-caption';
        cap.append(...cells[1].childNodes);
        table.prepend(cap);
      }
      if (key === 'header') {
        const thead = document.createElement('thead');
        const tr = document.createElement('tr');
        cells.slice(1).forEach((c, i, all) => {
          const th = document.createElement('th');
          th.scope = 'col';
          if (i === all.length - 1 && i > 0) th.colSpan = 2;
          th.append(...c.childNodes);
          tr.append(th);
        });
        thead.append(tr);
        table.append(thead);
      }
      return;
    }
    const heading = cells[0]?.querySelector('h1, h2, h3, h4, h5, h6');
    const list = cells[1]?.querySelector('ul, ol');
    if (heading && list) {
      const n = groups.length;
      const group = document.createElement('div');
      group.className = 'program-finder-group';
      const trigger = document.createElement('div');
      trigger.className = 'program-finder-trigger';
      trigger.setAttribute('role', 'button');
      trigger.tabIndex = 0;
      trigger.setAttribute('aria-expanded', 'true');
      trigger.setAttribute('aria-controls', `program-finder-group-${n}`);
      // the title in a span, as the source's button > span.accordion-title
      const title = document.createElement('span');
      title.className = 'program-finder-title';
      title.append(...heading.childNodes);
      heading.append(title);
      trigger.append(heading);
      const panel = document.createElement('fieldset');
      panel.className = 'program-finder-panel';
      panel.id = `program-finder-group-${n}`;
      [...list.children].forEach((li, i) => {
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.name = `program-finder-${n}`;
        input.id = `program-finder-${n}-${i}`;
        input.value = i === 0 ? 'All' : textOf(li);
        // the source opens with each group's "select all" checked (every program listed)
        input.checked = i === 0;
        const label = document.createElement('label');
        label.htmlFor = input.id;
        label.append(...li.childNodes);
        li.append(input, label);
      });
      panel.append(list);
      group.append(trigger, panel);
      filters.append(group);
      groups.push(n);
      trigger.addEventListener('click', () => {
        const open = trigger.getAttribute('aria-expanded') !== 'true';
        trigger.setAttribute('aria-expanded', String(open));
        panel.hidden = !open;
      });
      return;
    }
    if (!cells[0]?.querySelector('a[href]')) return;
    const conc = cells[0].querySelector('li');
    if (!conc || !tbody) {
      tbody = document.createElement('tbody');
      table.append(tbody);
    }
    const tr = document.createElement('tr');
    tr.className = conc ? 'program-finder-conc' : 'program-finder-name';
    [0, 1, 2].forEach((i) => {
      const td = document.createElement('td');
      if (cells[i]) td.append(...(conc && i === 0 ? conc.childNodes : cells[i].childNodes));
      tr.append(td);
    });
    tr.dataset.tags = JSON.stringify(cells.slice(3).map(tagsOf));
    tbody.append(tr);
  });

  const apply = () => {
    const picked = groups.map((n) => [...filters.querySelectorAll(`input[name="program-finder-${n}"]:checked`)]
      .map((i) => i.value).filter((v) => v !== 'All'));
    let shown = 0;
    table.querySelectorAll('tbody').forEach((tb) => {
      let any = false;
      tb.querySelectorAll('tr').forEach((tr) => {
        const tags = JSON.parse(tr.dataset.tags || '[]');
        const ok = picked.every((vals, n) => !vals.length
          || (tags[n] || []).some((t) => vals.includes(t)));
        tr.hidden = !ok;
        any = any || ok;
        // the source stripes the visible rows: odd gray, even white
        if (ok) shown += 1;
        tr.classList.toggle('odd', ok && shown % 2 === 1);
      });
      tb.hidden = !any;
    });
  };
  filters.addEventListener('change', (e) => {
    const t = e.target;
    if (t.value === 'All') {
      filters.querySelectorAll(`input[name="${t.name}"]`).forEach((i) => { i.checked = t.checked; });
    }
    apply();
  });
  const press = (btn) => {
    if (btn.classList.contains('reset')) {
      filters.querySelectorAll('input[type=checkbox]').forEach((i) => { i.checked = false; });
    }
    apply();
  };
  filters.querySelectorAll('.program-finder-button').forEach((btn) => {
    btn.addEventListener('click', () => press(btn));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        press(btn);
      }
    });
  });

  apply();
  const side = document.createElement('div');
  side.className = 'program-finder-filters';
  side.append(filters);
  const results = document.createElement('div');
  results.className = 'program-finder-results';
  results.append(table);
  block.replaceChildren(side, results);
}
