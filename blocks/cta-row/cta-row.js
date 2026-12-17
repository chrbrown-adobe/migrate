/**
 * CTA row (classic template, static pages): the source's row of buttons under the page intro.
 * One cell, one CTA paragraph per button (strong + em = accent, strong = primary, em = outline);
 * the authored paragraphs are moved into one row, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .cta-row-body')) return;
  const body = document.createElement('div');
  body.className = 'cta-row-body';
  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => body.append(...cell.children));
  });
  block.replaceChildren(body);
}
