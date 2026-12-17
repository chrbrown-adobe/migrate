const isHeading = (el) => /^H[1-6]$/.test(el.tagName);

/**
 * Choice deck (classic template, form siblings — admission/apply-now): a gray card group under a
 * centred title bar; each card a heading, its text and one CTA. Reconstructive: a first row of
 * headings only is the title bar, every other row one card. Nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .choice-deck-cards')) return;
  const head = document.createElement('div');
  head.className = 'choice-deck-head';
  const cards = document.createElement('div');
  cards.className = 'choice-deck-cards';
  [...block.children].forEach((row) => {
    const kids = [...row.children].flatMap((cell) => [...cell.children]);
    if (!cards.children.length && !head.children.length && kids.length && kids.every(isHeading)) {
      head.append(...kids);
      return;
    }
    if (!kids.length) return;
    const card = document.createElement('div');
    card.className = 'choice-deck-card';
    card.append(...kids);
    cards.append(card);
  });
  block.replaceChildren(...(head.children.length ? [head] : []), cards);
}
