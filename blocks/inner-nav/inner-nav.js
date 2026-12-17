/**
 * In-page navigation (program template): one list of #anchor links, sticky under the header. A
 * link whose anchor names no element points at the n-th section heading with a kicker (the
 * source's ids; headings get ids from their text in the delivery). The link of the section in
 * view is marked, and the list slides so it stays visible, as on the source.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > nav')) return;
  const list = block.querySelector('ul, ol');
  if (!list) return;
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'On this page');
  nav.className = 'inner-nav-bar';
  nav.append(list);
  block.replaceChildren(nav);

  const links = [...list.querySelectorAll('a[href^="#"]')];
  const heads = [...document.querySelectorAll('main h2')].filter((h) => h.querySelector('em'));
  const targets = links.map((a, i) => {
    const id = decodeURIComponent(a.hash.slice(1));
    let t = id && document.getElementById(id);
    if (!t && heads[i]) {
      t = heads[i];
      t.id = id;
    }
    return t;
  });

  const align = (link) => {
    const over = list.scrollWidth - list.clientWidth;
    if (over <= 0) {
      list.style.left = '0px';
      return;
    }
    const end = link ? link.offsetLeft + link.offsetWidth : list.scrollWidth;
    list.style.left = `${-Math.max(0, end - list.clientWidth - 16)}px`;
  };
  const spy = () => {
    const line = block.getBoundingClientRect().bottom + 1;
    let current = -1;
    targets.forEach((t, i) => {
      if (t && t.getBoundingClientRect().top <= line) current = i;
    });
    links.forEach((a, i) => a.classList.toggle('active', i === current));
    if (current >= 0) align(links[current]);
  };
  align(null);
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', () => {
    align(links.find((a) => a.classList.contains('active')) || null);
  });
}
