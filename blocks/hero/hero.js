/**
 * Hero: the masthead image behind a rounded blue box holding the heading, the lede and the CTAs.
 * Template-slotted: authored nodes are moved into the box by role, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .hero-inner')) return;
  const picture = block.querySelector('picture') || block.querySelector('img');
  const media = document.createElement('div');
  media.className = 'hero-media';
  const inner = document.createElement('div');
  inner.className = 'hero-inner';
  const box = document.createElement('div');
  box.className = 'hero-box';
  const heading = document.createElement('div');
  heading.className = 'hero-heading';
  const lede = document.createElement('div');
  lede.className = 'hero-lede';
  const buttons = document.createElement('div');
  buttons.className = 'hero-buttons';
  inner.append(box);

  const nodes = [...block.querySelectorAll(':scope > div > div > *')];
  nodes.forEach((el) => {
    if (picture && (el === picture || el.contains(picture))) return;
    if (/^H[1-6]$/.test(el.tagName)) heading.append(el);
    else if (el.querySelector('a.button') || el.classList.contains('button-wrapper')) buttons.append(el);
    else if (el.textContent.trim()) lede.append(el);
  });
  [heading, lede, buttons].forEach((part) => {
    if (part.children.length) box.append(part);
  });
  if (picture) {
    const img = picture.querySelector('img') || picture;
    img.loading = 'eager';
    img.fetchPriority = 'high';
    media.append(picture);
  }
  block.replaceChildren(media, inner);
}
