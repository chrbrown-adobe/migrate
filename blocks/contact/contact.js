/**
 * Contact (classic template sidebar): a title bar over the address lines (a label line, then
 * the phone and mail links). Rows are classified by content: a row of headings only is the
 * title, the rest the address. Nodes are moved, never rebuilt. `contact (groups)` (article
 * template): the source stacks one contact card per person; each address row is its own group,
 * ruled off from the one before it.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .contact-body')) return;
  const head = document.createElement('div');
  head.className = 'contact-head';
  const body = document.createElement('div');
  body.className = 'contact-body';
  let address = document.createElement('address');
  body.append(address);
  const groups = [body];
  [...block.children].forEach((row) => {
    const kids = [...row.children].flatMap((c) => [...c.children]);
    if (kids.length && !head.children.length && !address.children.length
      && kids.every((el) => /^H[1-6]$/.test(el.tagName))) {
      head.append(...kids);
      return;
    }
    if (block.classList.contains('groups') && address.children.length && kids.length) {
      const group = document.createElement('div');
      group.className = 'contact-body';
      address = document.createElement('address');
      group.append(address);
      groups.push(group);
    }
    address.append(...kids);
  });
  block.replaceChildren(...(head.children.length ? [head] : []), ...groups);
  // the source's <wbr> break points (mail addresses wrap before the @) arrive as U+200B
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const zw = [];
  while (walker.nextNode()) if (walker.currentNode.data.includes('​')) zw.push(walker.currentNode);
  zw.forEach((node) => {
    const parts = node.data.split('​');
    const frag = document.createDocumentFragment();
    parts.forEach((part, i) => {
      if (i) frag.append(document.createElement('wbr'));
      if (part) frag.append(part);
    });
    node.replaceWith(frag);
  });
}
