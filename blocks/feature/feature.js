/**
 * Feature (classic template): a media column (5/12 from 992px) beside a body column, with an
 * optional title row (a heading alone) above the card. Variants carry the source's media cards:
 * `bleed` (the "what to expect" card under its own title) and `boxed` (an outlined card).
 * Rows are classified by content: a one-cell row holding only a heading is the title; in a card
 * row the cell holding only a picture (or nothing) is the media, the other the body. An empty
 * media cell takes the player authored right after the block (auto-blocked default content,
 * D1: no embed URL inside a block). Nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .feature-card')) return;
  const head = document.createElement('div');
  head.className = 'feature-head';
  const card = document.createElement('div');
  card.className = 'feature-card';
  const media = document.createElement('div');
  media.className = 'feature-media';
  const body = document.createElement('div');
  body.className = 'feature-body';
  const isMedia = (c) => !c.textContent.trim();
  let hasMedia = false;
  let emptyMedia = false;
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const headingOnly = cells.length === 1 && cells[0].children.length
      && [...cells[0].children].every((el) => /^H[1-6]$/.test(el.tagName));
    if (headingOnly && !hasMedia && !body.children.length) {
      head.append(...cells[0].children);
      return;
    }
    cells.forEach((c) => {
      if (isMedia(c) && !hasMedia) {
        hasMedia = true;
        if (!c.children.length) emptyMedia = true;
        media.append(...c.children);
      } else body.append(...c.children);
    });
  });
  if (emptyMedia) {
    const next = block.parentElement?.nextElementSibling;
    if (next?.classList.contains('video-wrapper')) media.append(next);
  }
  // an empty media cell with no player to take (a text-only card) adds no column
  if (hasMedia && media.children.length) card.append(media);
  card.append(body);
  block.replaceChildren(...(head.children.length ? [head] : []), card);
}
