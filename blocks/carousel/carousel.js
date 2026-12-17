/**
 * Video carousel (`carousel (video)`, article template, media library): the block holds its
 * title row only; the slides follow it in its section — each an auto-blocked player (scripts.js
 * buildVideoAutoBlocks; D1: no player URL inside a block) and its caption as default content —
 * and are moved into the track. One slide shows at a time; round arrows under the track step
 * through them, disabled at the ends. Each player mounts over its cover after the first paint
 * (the video block), as the source's YouTube placeholder does.
 * @param {Element} block
 */
function decorateVideo(block) {
  if (block.querySelector(':scope > .carousel-video-track')) return;
  const title = document.createElement('div');
  title.className = 'carousel-title';
  const cells = [...(block.firstElementChild?.children || [])];
  if (cells.length === 1) title.append(...cells[0].children);
  const track = document.createElement('div');
  track.className = 'carousel-video-track';
  const wrapper = block.parentElement;
  let slide = null;
  let next = wrapper?.nextElementSibling;
  while (next) {
    const after = next.nextElementSibling;
    if (next.classList.contains('video-wrapper')) {
      slide = document.createElement('div');
      slide.className = 'carousel-video-slide';
      slide.setAttribute('role', 'group');
      track.append(slide);
    }
    if (!slide) break;
    slide.append(next);
    next = after;
  }
  const slides = [...track.children];
  slides.forEach((s, i) => s.setAttribute('aria-label', `${i + 1} of ${slides.length}`));
  const arrows = document.createElement('div');
  arrows.className = 'carousel-video-arrows';
  const button = (dir, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `carousel-video-${dir}`;
    b.setAttribute('aria-label', label);
    arrows.append(b);
    return b;
  };
  const prev = button('prev', 'Previous Slide');
  const nextButton = button('next', 'Next Slide');
  let at = 0;
  const show = (n) => {
    at = Math.max(0, Math.min(slides.length - 1, n));
    // not `hidden` (styles.css draws [hidden] display:none !important): an off slide keeps its
    // box in the track's grid cell, so the track is as tall as the tallest slide, as on the source
    slides.forEach((s, i) => {
      s.classList.toggle('carousel-video-off', i !== at);
      s.inert = i !== at;
    });
    prev.disabled = at === 0;
    nextButton.disabled = at >= slides.length - 1;
  };
  prev.addEventListener('click', () => show(at - 1));
  nextButton.addEventListener('click', () => show(at + 1));
  show(0);
  block.setAttribute('aria-roledescription', 'carousel');
  block.setAttribute('aria-label', 'Video carousel');
  block.replaceChildren(...(title.children.length ? [title] : []), track, arrows);
}

/**
 * Card carousel (program template, ways to save): a title row, then one card per row (title,
 * copy, CTA). Desktop shows arrows that scroll the track one card at a time, as on the source.
 * The `video` variant is the media library's one-at-a-time player carousel (decorateVideo).
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.classList.contains('video')) {
    decorateVideo(block);
    return;
  }
  if (block.querySelector(':scope > .carousel-wrap')) return;
  const title = document.createElement('div');
  title.className = 'carousel-title';
  const track = document.createElement('div');
  track.className = 'carousel-track';
  [...block.children].forEach((row, i) => {
    const cells = [...row.children];
    const isTitle = i === 0 && cells.length === 1 && cells[0].querySelector('h2, h3')
      && !cells[0].querySelector('.button-wrapper');
    if (isTitle) {
      title.append(...cells[0].childNodes);
      return;
    }
    const slide = document.createElement('div');
    slide.className = 'carousel-slide';
    slide.setAttribute('role', 'group');
    const card = document.createElement('div');
    card.className = 'carousel-card';
    const body = document.createElement('div');
    body.className = 'carousel-body';
    const footer = document.createElement('div');
    footer.className = 'carousel-footer';
    cells.forEach((c) => [...c.children].forEach((el) => {
      (el.classList.contains('button-wrapper') ? footer : body).append(el);
    }));
    card.append(body, footer);
    slide.append(card);
    track.append(slide);
  });
  const wrap = document.createElement('div');
  wrap.className = 'carousel-wrap';
  const arrow = (dir, label) => {
    const holder = document.createElement('div');
    holder.className = `carousel-arrow carousel-arrow-${dir}`;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `carousel-${dir}-icon`;
    b.setAttribute('aria-label', label);
    holder.append(b);
    return holder;
  };
  const prev = arrow('prev', 'Previous Slide');
  const next = arrow('next', 'Next Slide');
  const slides = [...track.children];
  slides.forEach((s, i) => s.setAttribute('aria-label', `Slide ${i + 1} of ${slides.length}`));
  prev.hidden = true;
  wrap.append(track, prev, next);
  const step = () => (track.querySelector('.carousel-slide')?.getBoundingClientRect().width || 0) + 42;
  const sync = () => {
    prev.hidden = track.scrollLeft <= 0;
    next.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
  };
  next.querySelector('button').addEventListener('click', () => {
    track.scrollLeft += step();
    sync();
  });
  prev.querySelector('button').addEventListener('click', () => {
    track.scrollLeft -= step();
    sync();
  });
  block.setAttribute('aria-label', 'Card carousel');
  block.replaceChildren(...(title.childNodes.length ? [title] : []), wrap);
}
