/**
 * Testimonials block.
 * @ew-exempt config: an optional third cell names the thumbnail for screen readers (not shown)
 */
const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 61" aria-hidden="true"><path fill="#1B75BA" d="M30 60.5754C46.4467 60.5754 59.7794 47.2427 59.7794 30.796C59.7794 14.3493 46.4467 1.0166 30 1.0166C13.5533 1.0166 0.220566 14.3493 0.220566 30.796C0.220566 47.2427 13.5533 60.5754 30 60.5754Z"/><path d="M27.7213 21.4297C24.4037 23.6069 21.1103 28.579 20.7992 31.8966C20.9029 31.8966 21.3948 31.4334 23.0294 31.4488C25.9323 31.4753 28.0059 33.626 28.0059 36.7363C28.0059 39.7429 25.6213 42.2312 22.511 42.2312C19.0897 42.2312 16.0831 39.4319 16.0831 34.354C16.0831 28.0297 20.4066 22.7885 25.1735 19.3672L27.7213 21.4297Z" fill="white"/><path d="M43.6323 21.4297C40.3147 23.6069 37.0213 28.579 36.7103 31.8966C36.8139 31.8966 37.3059 31.4334 38.9404 31.4488C41.8434 31.4753 43.9169 33.626 43.9169 36.7363C43.9169 39.7429 41.5323 42.2312 38.422 42.2312C35.0007 42.2312 31.9941 39.4319 31.9941 34.354C31.9941 28.0297 36.3176 22.7885 41.0845 19.3672L43.6323 21.4297Z" fill="white"/></svg>';

/** presentational clones carry no Experience Workspace instrumentation (EW4) */
function stripInstrumentation(el) {
  [el, ...el.querySelectorAll('*')].forEach((n) => {
    [...n.attributes].forEach((attr) => {
      if (attr.name.startsWith('data-') && attr.name.endsWith('-index')) n.removeAttribute(attr.name);
    });
  });
  return el;
}

let instance = 0;

/**
 * Testimonials: a title, then one tab per graduate (photo thumbnail) and its panel (photo, quote,
 * name). Rows are classified by content: a row with a heading and no image is the title; every row
 * with an image is a testimonial. Thumbnails are presentational clones of the authored photos.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .testimonials-group')) return;
  instance += 1;
  const title = document.createElement('div');
  title.className = 'testimonials-title';
  const group = document.createElement('div');
  group.className = 'testimonials-group';
  const thumbs = document.createElement('div');
  thumbs.className = 'testimonials-thumbs';
  thumbs.setAttribute('role', 'tablist');
  group.append(thumbs);

  let n = 0;
  [...block.children].forEach((row) => {
    const img = row.querySelector('img');
    if (!img) {
      const h = row.querySelector('h1, h2, h3, h4');
      if (h && !title.children.length) title.append(h);
      return;
    }
    const id = `testimonial-${instance}-${n}`;
    const panel = document.createElement('div');
    panel.className = 'testimonial';
    panel.id = id;
    panel.setAttribute('role', 'tabpanel');
    const media = document.createElement('div');
    media.className = 'testimonial-media';
    media.append(img.closest('picture') || img);
    const mark = document.createElement('span');
    mark.className = 'testimonial-mark';
    mark.innerHTML = MARK;
    media.append(mark);
    const body = document.createElement('div');
    body.className = 'testimonial-body';
    const textCell = [...row.children].find((c) => c.textContent.trim());
    const paras = textCell ? [...textCell.querySelectorAll(':scope > p')] : [];
    paras.forEach((p, i) => {
      const wrap = document.createElement('div');
      if (i === 0) wrap.className = 'testimonial-quote';
      else wrap.className = i === 2 ? 'testimonial-degree' : 'testimonial-name';
      wrap.append(p);
      body.append(wrap);
    });
    panel.append(media, body);
    if (n > 0) panel.hidden = true;

    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'testimonials-thumb';
    thumb.setAttribute('role', 'tab');
    thumb.setAttribute('aria-selected', String(n === 0));
    thumb.setAttribute('aria-controls', id);
    if (n === 0) thumb.classList.add('is-active');
    // the thumbnail's accessible name: an optional third cell (config), else the source's default
    const thumbImg = stripInstrumentation(img.cloneNode(true));
    const named = row.children[2]?.textContent.trim();
    thumbImg.setAttribute('aria-label', named || 'thumbnail of. click to access testimonial.');
    thumb.append(thumbImg);
    thumbs.append(thumb);
    group.append(panel);
    n += 1;
  });

  thumbs.addEventListener('click', (e) => {
    const thumb = e.target.closest('.testimonials-thumb');
    if (!thumb) return;
    thumbs.querySelectorAll('.testimonials-thumb').forEach((t) => {
      const active = t === thumb;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      block.querySelector(`#${t.getAttribute('aria-controls')}`).hidden = !active;
    });
  });

  // a single testimonial has no tab strip on the source (no thumbnail, the panel keeps its offset)
  if (n === 1) {
    thumbs.remove();
    group.querySelector('.testimonial').removeAttribute('role');
  }
  block.replaceChildren(...(title.children.length ? [title] : []), group);
}
