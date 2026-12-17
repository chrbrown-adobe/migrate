/**
 * Statistics (program template, career outlook): one row per figure (value | icon | text), and a
 * one-cell row for the "understanding the numbers" note box. Rows are classified by cell count.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .stats-item, :scope > .stats-note')) return;
  const out = [];
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length === 1) {
      const note = document.createElement('div');
      note.className = 'stats-note';
      note.append(...cells[0].childNodes);
      out.push(note);
      return;
    }
    const [value, icon, text] = cells.length > 2 ? cells : [cells[0], null, cells[1]];
    const item = document.createElement('div');
    item.className = 'stats-item';
    const v = document.createElement('div');
    v.className = 'stats-value';
    v.append(...value.childNodes);
    const label = document.createElement('div');
    label.className = 'stats-label';
    if (icon) {
      const i = document.createElement('div');
      i.className = 'stats-icon';
      i.append(...icon.childNodes);
      label.append(i);
    }
    const t = document.createElement('div');
    t.className = 'stats-text';
    t.append(...text.childNodes);
    label.append(t);
    item.append(v, label);
    out.push(item);
  });
  block.replaceChildren(...out);
}
