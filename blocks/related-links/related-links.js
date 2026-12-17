/**
 * Related links (classic sidebar): a gray box with a title and a list of links. Rows: the title
 * (a heading), then the list. Nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .related-links-head')) return;
  const head = document.createElement('div');
  head.className = 'related-links-head';
  const body = document.createElement('div');
  body.className = 'related-links-body';
  [...block.querySelectorAll(':scope > div > div > *')].forEach((el) => {
    if (/^H[1-6]$/.test(el.tagName) && !body.children.length) head.append(el);
    else body.append(el);
  });
  block.replaceChildren(...(head.children.length ? [head] : []), body);
}
