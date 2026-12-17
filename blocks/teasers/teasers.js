const ARROW = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7.41394 0.985107L14.485 8.05617M14.485 8.05617L7.49972 15.0562M14.485 8.05617L-0.000122264 8.05615" stroke-width="2"></path></svg>';

/**
 * Teasers: clickable cards (image, optional meta line, linked title), with an optional lead row
 * (a title, or a title with copy and a CTA). Rows are classified by content: a row with an image
 * is a teaser, the first row without one is the lead. The card is a link through its title's
 * anchor (stretched over the card in CSS), so the authored link stays the one link.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .teasers-grid')) return;
  const lead = document.createElement('div');
  lead.className = 'teasers-lead';
  const grid = document.createElement('div');
  grid.className = 'teasers-grid';
  [...block.children].forEach((row) => {
    const img = row.querySelector('img');
    if (!img) {
      if (!lead.children.length) {
        [...row.children].forEach((cell) => lead.append(...cell.children));
      }
      return;
    }
    const card = document.createElement('article');
    card.className = 'teaser';
    const title = document.createElement('div');
    title.className = 'teaser-title';
    const meta = document.createElement('div');
    meta.className = 'teaser-meta';
    const media = document.createElement('div');
    media.className = 'teaser-image';
    media.append(img.closest('picture') || img);
    [...row.children].forEach((cell) => {
      [...cell.children].forEach((el) => {
        if (/^H[1-6]$/.test(el.tagName)) title.append(el);
        else if (el.textContent.trim()) meta.append(el);
      });
    });
    const arrow = document.createElement('span');
    arrow.className = 'teaser-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = ARROW;
    card.append(title);
    if (meta.children.length) card.append(meta);
    card.append(media, arrow);
    grid.append(card);
  });
  // the lead's copy paragraphs sit in one copy wrapper, as on the source
  const copy = document.createElement('div');
  copy.className = 'teasers-copy';
  const cta = [...lead.children].find((el) => el.classList.contains('button-wrapper'));
  [...lead.children].forEach((el) => {
    if (el.tagName === 'P' && !el.classList.contains('button-wrapper')) copy.append(el);
  });
  if (copy.children.length) {
    if (cta) cta.before(copy);
    else lead.append(copy);
  }
  block.replaceChildren(...(lead.children.length ? [lead] : []), grid);
}
