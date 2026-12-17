/**
 * Terms: an intro (h2 + copy) beside the term-start cards. Rows are classified by content:
 * the row whose heading is an h2 is the intro, every other row is a card.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .terms-cards')) return;
  const intro = document.createElement('div');
  intro.className = 'terms-intro';
  const cards = document.createElement('div');
  cards.className = 'terms-cards';
  [...block.children].forEach((row) => {
    const cell = row.firstElementChild;
    if (!cell) return;
    if (!intro.children.length && cell.querySelector('h2')) {
      intro.append(...cell.children);
      row.remove();
      return;
    }
    row.className = 'term';
    // as on the source, the card title's text sits in a span inside the h3
    row.querySelectorAll('h3').forEach((h) => {
      if (h.querySelector(':scope > span')) return;
      const span = document.createElement('span');
      span.append(...h.childNodes);
      h.append(span);
    });
    [...row.children].forEach((c) => { c.className = 'term-body'; });
    cards.append(row);
  });
  block.replaceChildren(...(intro.children.length ? [intro] : []), cards);
}
