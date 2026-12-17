/**
 * Page title (program template): the trail of parent links, then the page's h1 — its emphasised
 * tail is the program line under the title (Bachelor of Science (BS) Program).
 * Rows are classified by content: the row with links and no heading is the trail.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > nav')) return;
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Breadcrumb');
  nav.className = 'page-title-trail';
  const heading = document.createElement('div');
  heading.className = 'page-title-heading';
  [...block.children].forEach((row) => {
    const h = row.querySelector('h1, h2');
    if (h) {
      // the title line is its own span, as on the source (the emphasised tail is the program line)
      const main = document.createElement('span');
      main.className = 'page-title-main';
      main.append(...[...h.childNodes].filter((n) => !(n.nodeType === 1 && n.tagName === 'EM')));
      h.prepend(main);
      heading.append(...[...row.children].flatMap((c) => [...c.children]));
      return;
    }
    const list = row.querySelector('ul, ol');
    if (list) {
      list.querySelectorAll('a[href]').forEach((a) => {
        a.setAttribute('aria-label', a.textContent.trim());
      });
      nav.append(list);
    }
  });
  block.replaceChildren(nav, heading);
}
