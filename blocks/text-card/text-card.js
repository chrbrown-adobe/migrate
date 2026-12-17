/**
 * Text card (classic template, static pages): the source's plain card holding a quote — a
 * portrait floated to one side (variant `left` | `right`, default right), a heading and the
 * quote. One cell; a paragraph holding only a picture is the portrait. Nodes
 * are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .text-card-body')) return;
  const body = document.createElement('div');
  body.className = 'text-card-body';
  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => body.append(...cell.children));
  });
  body.querySelectorAll(':scope > p').forEach((p) => {
    if (p.querySelector('picture, img') && !p.textContent.trim()) p.classList.add('text-card-portrait');
  });
  block.replaceChildren(body);
}
