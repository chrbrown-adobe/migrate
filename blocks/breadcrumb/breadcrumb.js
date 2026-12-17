/**
 * Breadcrumb — the classic template's trail of parent links (one link per row or list item).
 * An authored list is the trail itself (moved into the nav, EW1); links authored one per row
 * are gathered into a list.
 * Contract: design/components/breadcrumb.json
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > nav')) return;
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Breadcrumb');
  const list = block.querySelector('ol, ul');
  const trail = list || document.createElement('ol');
  if (!list) {
    [...block.querySelectorAll('a[href]')].forEach((a) => {
      const li = document.createElement('li');
      li.append(a);
      trail.append(li);
    });
  }
  // the source names each crumb by its text
  trail.querySelectorAll('a[href]').forEach((a) => {
    a.setAttribute('aria-label', a.title || a.textContent.trim());
    a.removeAttribute('title');
  });
  nav.append(trail);
  block.replaceChildren(nav);
}
