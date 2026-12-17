/**
 * Link card (classic template sidebar, the source's `card--color-block gray`): a gray title bar
 * over a list of links. Rows are classified by content: the first row of headings only is the
 * title, every other authored node (the list) goes to the body. Nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .link-card-body')) return;
  const head = document.createElement('div');
  head.className = 'link-card-head';
  const body = document.createElement('nav');
  body.className = 'link-card-body';
  [...block.children].forEach((row) => {
    const kids = [...row.children].flatMap((c) => [...c.children]);
    if (kids.length && !head.children.length && !body.children.length
      && kids.every((el) => /^H[1-6]$/.test(el.tagName))) {
      head.append(...kids);
      return;
    }
    body.append(...kids);
  });
  const label = head.textContent.trim();
  if (label) body.setAttribute('aria-label', label);
  block.replaceChildren(...(head.children.length ? [head] : []), body);
}
