// SNHU replica — article siblings: the media library's video carousel (prev/next show one slide at a time, the
// arrows disable at the ends, as on the source); a cover click plays its YouTube embed (dynamic-features
// v-youtube: embed-passthrough).
(() => {
  document.querySelectorAll('.video-carousel').forEach((car) => {
    const slides = [...car.querySelectorAll('.video-carousel__slide')];
    const prev = car.querySelector('.video-carousel__prev');
    const next = car.querySelector('.video-carousel__next');
    let i = 0;
    const show = (n) => {
      i = Math.max(0, Math.min(slides.length - 1, n));
      slides.forEach((s, k) => { s.hidden = k !== i; });
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === slides.length - 1;
    };
    prev?.addEventListener('click', () => show(i - 1));
    next?.addEventListener('click', () => show(i + 1));
    show(0);
  });
  document.querySelectorAll('.video-carousel .video__cover').forEach((img) => img.addEventListener('click', () => {
    img.closest('.video').classList.add('is-playing');
  }));
})();
