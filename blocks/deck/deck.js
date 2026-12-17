const isHeading = (el) => /^H[1-6]$/.test(el.tagName);
const isCta = (el) => el.classList.contains('button-wrapper') || !!el.querySelector(':scope > a.button');

/**
 * Deck (classic template): a titled run of cards — areas of study, image tiles, accreditation
 * logos, faculty profiles, related stories, student quotes (variants `areas`, `tiles`, `logos`,
 * `profiles`, `stories`, `quotes`). Reconstructive: rows are classified by content, never by
 * index — a one-cell row of headings only is the title, a one-cell row of CTAs only (after the
 * cards) the foot, every other row one card. In a card, a cell with a picture and no text is the
 * media, a cell holding one heading only (beside other cells) the card title, the rest the body;
 * the body's CTAs move into its footer. Nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .deck-grid')) return;
  const head = document.createElement('div');
  head.className = 'deck-head';
  const grid = document.createElement('div');
  grid.className = 'deck-grid';
  const foot = document.createElement('div');
  foot.className = 'deck-foot';
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const only = cells.length === 1 ? [...cells[0].children] : null;
    if (only?.length && only.every(isHeading) && !grid.children.length && !head.children.length) {
      head.append(...only);
      return;
    }
    if (only?.length && only.every(isCta) && grid.children.length) {
      foot.append(...only);
      return;
    }
    const cell = document.createElement('div');
    cell.className = 'deck-cell';
    const card = document.createElement('div');
    card.className = 'deck-card';
    let media = null;
    let title = null;
    let body = null;
    cells.forEach((c) => {
      const kids = [...c.children];
      if (!c.textContent.trim() && c.querySelector('picture, img')) {
        media = media || document.createElement('div');
        media.className = 'deck-card-media';
        media.append(...kids);
      } else if (cells.length > 1 && kids.length === 1 && isHeading(kids[0]) && !title) {
        title = document.createElement('div');
        title.className = 'deck-card-title';
        title.append(...kids);
      } else if (kids.length) {
        body = body || document.createElement('div');
        body.className = 'deck-card-body';
        const text = body.querySelector(':scope > .deck-card-text') || document.createElement('div');
        text.className = 'deck-card-text';
        const footer = body.querySelector(':scope > .deck-card-footer') || document.createElement('div');
        footer.className = 'deck-card-footer';
        kids.forEach((el) => {
          if (isCta(el)) footer.append(el);
          else if (isHeading(el) && !text.children.length) body.append(el);
          else text.append(el);
        });
        if (text.children.length) body.append(text);
        if (footer.children.length) body.append(footer);
      }
    });
    // stories: the parts sit in an outlined frame inside the card, as the source's card-body
    const host = block.classList.contains('stories') ? document.createElement('div') : card;
    if (host !== card) {
      host.className = 'deck-card-frame';
      card.append(host);
    }
    [title, media, body].forEach((part) => { if (part) host.append(part); });
    cell.append(card);
    grid.append(cell);
  });
  const parts = [head, grid, foot].filter((part) => part === grid || part.children.length);
  block.replaceChildren(...parts);
}
