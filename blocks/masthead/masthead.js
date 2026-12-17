/**
 * Masthead (program template): the full-bleed photo with the program-facts card over it — label |
 * value rows (cost per credit, total courses, term length) and the CTAs. Rows are classified by
 * content: the row with a picture is the photo, a row with buttons the CTAs, the rest facts.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .masthead-info')) return;
  const image = document.createElement('div');
  image.className = 'masthead-image';
  const container = document.createElement('div');
  container.className = 'masthead-inner';
  const info = document.createElement('div');
  info.className = 'masthead-info';
  const ctas = document.createElement('div');
  ctas.className = 'masthead-ctas';
  // variant `title` (classic template, static pages): the row holding the page heading is the
  // overlay title, centred over the cover image
  const title = document.createElement('div');
  title.className = 'masthead-title';
  const isTitle = block.classList.contains('title');
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const pic = row.querySelector('picture, img');
    if (pic && !row.textContent.trim()) {
      image.append(pic);
      return;
    }
    if (isTitle && row.querySelector('h1, h2')) {
      cells.forEach((c) => title.append(...c.children));
      return;
    }
    if (row.querySelector('.button-wrapper, a.button')) {
      cells.forEach((c) => ctas.append(...c.children));
      return;
    }
    const fact = document.createElement('div');
    fact.className = 'masthead-fact';
    cells.forEach((c, i) => {
      const part = document.createElement('div');
      part.className = i === 0 ? 'masthead-label' : 'masthead-value';
      part.append(...c.childNodes);
      fact.append(part);
    });
    info.append(fact);
  });
  if (ctas.children.length) info.append(ctas);
  container.append(info);
  block.replaceChildren(image, container, ...(title.children.length ? [title] : []));
}
