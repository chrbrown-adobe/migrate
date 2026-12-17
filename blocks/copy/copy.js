/**
 * Copy (classic template): a run of copy whose portraits float beside the text, as the source's
 * `.copy` with `.align-left` / `.align-right` images. The float side is the block variant
 * (`left` | `right`); an image opening a paragraph floats at that paragraph. The authored nodes
 * are moved into one wrapper, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .copy-body')) return;
  const body = document.createElement('div');
  body.className = 'copy-body';
  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => body.append(...cell.children));
  });
  block.replaceChildren(body);
}
