/**
 * Panels (classic template, static pages): a deck of gray text panels — the source's
 * `card--color-block gray` cards (step icons with a step heading, or a heading over a figure).
 * An optional title row (a heading alone), then one row per panel (one cell). A panel whose
 * heading holds a picture (the source's h3 > svg + text) is a step; a paragraph holding only a
 * picture is an icon too. Variant `cols-3` sets three
 * panels per row from 992px. Nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .panels-grid')) return;
  const head = document.createElement('div');
  head.className = 'panels-head';
  const grid = document.createElement('div');
  grid.className = 'panels-grid';
  [...block.children].forEach((row, i) => {
    const cells = [...row.children].filter((c) => c.children.length || c.textContent.trim());
    const kids = cells.flatMap((c) => [...c.children]);
    if (i === 0 && cells.length === 1 && kids.length === 1 && /^H[1-6]$/.test(kids[0].tagName)) {
      head.append(kids[0]);
      return;
    }
    const cellEl = document.createElement('div');
    cellEl.className = 'panels-cell';
    const panel = document.createElement('div');
    panel.className = 'panel';
    kids.forEach((k) => {
      if (k.tagName === 'P' && k.querySelector('picture, img') && !k.textContent.trim()) {
        k.classList.add('panel-icon');
        panel.classList.add('panel-step');
      }
      if (/^H[1-6]$/.test(k.tagName) && k.querySelector('picture, img')) panel.classList.add('panel-step');
      panel.append(k);
    });
    cellEl.append(panel);
    grid.append(cellEl);
  });
  block.replaceChildren(...(head.children.length ? [head] : []), grid);
}
