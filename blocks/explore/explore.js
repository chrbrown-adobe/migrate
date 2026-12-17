const isHeading = (el) => /^H[1-6]$/.test(el.tagName);
const isCta = (el) => el.classList.contains('button-wrapper') || !!el.querySelector(':scope > a.button');

/**
 * Explore (classic template, about-us/newsroom — the source's "Explore More" rail): a blue title
 * bar over three columns — the category list, the lead story, the other stories and a CTA.
 * Reconstructive: a first row of headings only is the title, a row holding a list the categories
 * (the bold item is the active one), a row of CTA paragraphs only the foot, every other row one
 * story (media cell | body: linked title, byline lines, the text last); the first story leads.
 * The source fills the other categories client-side from its own feed: only the default category
 * is authored, so the list is shown as the source shows it at rest, without switching.
 * Nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .explore-body')) return;
  const head = document.createElement('div');
  head.className = 'explore-head';
  const body = document.createElement('div');
  body.className = 'explore-body';
  const cats = document.createElement('div');
  cats.className = 'explore-categories';
  const first = document.createElement('div');
  first.className = 'explore-first';
  const rest = document.createElement('div');
  rest.className = 'explore-rest';
  const foot = document.createElement('div');
  foot.className = 'explore-foot';
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const kids = cells.flatMap((c) => [...c.children]);
    if (cells.length === 1 && kids.length && kids.every(isHeading) && !head.children.length) {
      head.append(...kids);
      return;
    }
    if (cells.length === 1 && kids.length && kids.every((k) => k.tagName === 'UL')) {
      kids.forEach((ul) => ul.querySelectorAll(':scope > li').forEach((li) => {
        if (li.querySelector('strong')) li.classList.add('is-active');
      }));
      cats.append(...kids);
      return;
    }
    if (cells.length === 1 && kids.length && kids.every(isCta)) {
      foot.append(...kids);
      return;
    }
    const card = document.createElement('div');
    card.className = 'explore-card';
    cells.forEach((c) => {
      const part = document.createElement('div');
      if (!c.textContent.trim() && c.querySelector('picture, img')) {
        part.className = 'explore-card-media';
        part.append(...c.children);
      } else {
        part.className = 'explore-card-body';
        const text = document.createElement('div');
        text.className = 'explore-card-text';
        [...c.children].forEach((el) => {
          if (isHeading(el) && !text.children.length) part.append(el);
          else text.append(el);
        });
        if (text.children.length) part.append(text);
      }
      card.append(part);
    });
    (first.children.length ? rest : first).append(card);
  });
  if (foot.children.length) rest.append(foot);
  body.append(cats, first, rest);
  block.replaceChildren(...(head.children.length ? [head] : []), body);
}
