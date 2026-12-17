// SNHU replica — program archetype interactions observed on the source: vertical tabs (desktop) that stack
// into toggles (mobile), the tuition rows that toggle on mobile, the transfer-credit calculator, the
// ways-to-save carousel arrows, and the in-page navigation that marks the section in view.
(() => {
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const desktop = () => window.matchMedia('(min-width: 992px)').matches;

  // vertical tabs
  $$('.vtabs').forEach((vt) => {
    const tabs = $$('.vtabs__tab', vt);
    const buttons = $$('.vtabs__button', vt);
    const panes = $$('.vtabs__pane', vt);
    const show = (i, open = true) => {
      tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
      buttons.forEach((b, k) => b.setAttribute('aria-expanded', String(k === i && open)));
      panes.forEach((p, k) => { p.hidden = !(k === i && open); });
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
    buttons.forEach((b, i) => b.addEventListener('click', () => show(i, b.getAttribute('aria-expanded') !== 'true')));
  });

  // tuition rows (mobile toggles)
  $$('.costs__type').forEach((b) => b.addEventListener('click', () => {
    if (desktop()) return;
    b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
  }));

  // transfer-credit calculator
  $$('.calc').forEach((calc) => $$('input[type=radio]', calc).forEach((r) => r.addEventListener('change', () => {
    $$('[data-step]', calc).forEach((el) => { el.hidden = el.dataset.step !== r.dataset.i; });
  })));

  // carousel arrows
  $$('.carousel').forEach((c) => {
    const track = c.querySelector('.carousel__track');
    const prev = c.querySelector('.carousel__arrow--prev');
    const next = c.querySelector('.carousel__arrow--next');
    const step = () => track.querySelector('.carousel__slide').getBoundingClientRect().width + 42;
    const sync = () => {
      prev.hidden = track.scrollLeft <= 0;
      next.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    };
    next.querySelector('button').addEventListener('click', () => { track.scrollLeft += step(); sync(); });
    prev.querySelector('button').addEventListener('click', () => { track.scrollLeft -= step(); sync(); });
  });

  // in-page navigation: the section in view is marked, and the list slides to keep its link visible
  const nav = document.querySelector('.inner-nav');
  if (nav) {
    const list = nav.querySelector('.inner-nav__list');
    const links = $$('.inner-nav__link', nav);
    const targets = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
    // as on the source: the list slides so the marked link (else the last one) ends at the list's right edge
    const align = (link) => {
      const over = list.scrollWidth - list.clientWidth;
      if (over <= 0) { list.style.left = '0px'; return; }
      const end = link ? link.offsetLeft + link.offsetWidth : list.scrollWidth;
      list.style.left = `${-Math.max(0, end - list.clientWidth - 16)}px`;
    };
    const spy = () => {
      const line = nav.getBoundingClientRect().bottom + 1;
      let current = -1;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= line) current = i; });
      links.forEach((a, i) => a.classList.toggle('active', i === current));
      if (current >= 0) align(links[current]);
    };
    align(null);
    window.addEventListener('scroll', spy, { passive: true });
    window.addEventListener('resize', () => { align(links.find((a) => a.classList.contains('active')) || null); });
  }
})();
