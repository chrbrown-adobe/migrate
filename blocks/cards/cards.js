const ITEM = {
  values: 'value',
  badges: 'badge-card',
};

/**
 * Cards: a row of repeating units. Each authored row is one card; each cell keeps its authored
 * nodes (moved, never rebuilt). A cell holding only images is the card's media. Variants
 * (values, badges) carry the source's look.
 * @param {Element} block
 */
export default function decorate(block) {
  const variant = Object.keys(ITEM).find((v) => block.classList.contains(v));
  const itemClass = ITEM[variant] || 'cards-card';
  [...block.children].forEach((row) => {
    if (row.classList.contains(itemClass)) return;
    row.classList.add(itemClass);
    [...row.children].forEach((cell) => {
      if (cell.querySelector('img') && !cell.textContent.trim()) {
        cell.className = 'cards-media';
      } else {
        cell.className = 'cards-body';
      }
      if (variant === 'values') {
        // the source sets the title in a display-3 span inside a smaller h2 (its line box shows it)
        cell.querySelectorAll('h2').forEach((h) => {
          if (h.querySelector(':scope > .display')) return;
          const span = document.createElement('span');
          span.className = 'display';
          span.append(...h.childNodes);
          h.append(span);
        });
      }
    });
  });
}
