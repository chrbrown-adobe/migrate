// SNHU replica — interactions observed on the source: mobile menu and sub-menus (slide in, page scroll
// locked), desktop search (Escape / outside click close it, focus returns), Apply Now dialog, testimonial
// tabs, accordions, the Virtual Assistant shell. No motion the source does not show.
(() => {
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const desktop = () => window.matchMedia('(min-width: 992px)').matches;
  const body = document.body;

  // skip link: as on the source, focus moves to main and the address keeps no hash
  document.querySelector('.skip-link')?.addEventListener('click', (e) => {
    const main = document.getElementById('main-content');
    if (!main) return;
    e.preventDefault();
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    main.focus();
  });

  // mobile menu
  const nav = document.querySelector('.mega-menu');
  const navToggle = document.querySelector('.nav-toggle');
  const closeSubs = () => $$('.nav-item.is-open').forEach((i) => {
    i.classList.remove('is-open');
    i.querySelector('.nav-sub-toggle').setAttribute('aria-expanded', 'false');
  });
  const setMenu = (open) => {
    navToggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    body.classList.toggle('menu-open', open);
    if (!open) closeSubs();
  };
  navToggle?.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') !== 'true'));

  $$('.nav-sub-toggle').forEach((btn) => btn.addEventListener('click', () => {
    const item = btn.closest('.nav-item');
    const open = !item.classList.contains('is-open');
    closeSubs();
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open && !desktop()) item.querySelector('.dropdown__back')?.focus();
  }));
  $$('.dropdown__back').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const item = a.closest('.nav-item');
    item.classList.remove('is-open');
    const btn = item.querySelector('.nav-sub-toggle');
    btn.setAttribute('aria-expanded', 'false');
    btn.focus();
  }));
  // desktop: the hover menu also closes on Escape for keyboard users
  $$('.nav-item').forEach((item) => item.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && item.classList.contains('is-open')) {
      closeSubs();
      item.querySelector('.nav-sub-toggle').focus();
    }
  }));

  // desktop search
  const searchToggle = document.querySelector('.search-toggle');
  const search = document.getElementById('site-search');
  const setSearch = (open, refocus) => {
    searchToggle.setAttribute('aria-expanded', String(open));
    search.classList.toggle('is-open', open);
    if (open) search.querySelector('input').focus();
    else if (refocus) searchToggle.focus();
  };
  searchToggle?.addEventListener('click', () => setSearch(searchToggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && search?.classList.contains('is-open') && desktop()) setSearch(false, true);
  });
  document.addEventListener('click', (e) => {
    if (search?.classList.contains('is-open') && desktop() && !search.contains(e.target) && !searchToggle.contains(e.target)) setSearch(false);
  });

  // Apply Now dialog
  const modal = document.getElementById('ModalCardDeck');
  let modalOpener = null;
  const setModal = (open) => {
    modal.hidden = !open;
    body.classList.toggle('modal-open', open);
    if (open) modal.querySelector('.apply-modal__close').focus();
    else modalOpener?.focus();
  };
  $$('a[href="#ModalCardDeck"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    modalOpener = a;
    setModal(true);
  }));
  modal?.addEventListener('click', (e) => {
    if (e.target.closest('.apply-modal__close') || !e.target.closest('.apply-modal__body')) setModal(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal && !modal.hidden) setModal(false); });

  // testimonials
  $$('.testimonials__thumb').forEach((thumb) => thumb.addEventListener('click', () => {
    const group = thumb.closest('.testimonials__group');
    $$('.testimonials__thumb', group).forEach((t) => {
      const active = t === thumb;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      document.getElementById(t.getAttribute('aria-controls')).hidden = !active;
    });
  }));

  // accordions
  $$('.accordion__trigger').forEach((btn) => btn.addEventListener('click', () => {
    btn.setAttribute('aria-expanded', String(btn.getAttribute('aria-expanded') !== 'true'));
  }));

  // Virtual Assistant shell (the conversation itself is a dynamic feature wired at delivery)
  const chatPopup = document.getElementById('chatbot-popup');
  const chatOpen = document.getElementById('open-ai-chat');
  const setChat = (open) => {
    chatPopup.hidden = !open;
    chatOpen.setAttribute('aria-expanded', String(open));
    body.classList.toggle('chat-open', open);
    if (open) chatPopup.querySelector('.chatbot__webchat').focus();
    else chatOpen.focus();
  };
  chatOpen?.addEventListener('click', () => setChat(chatPopup.hidden));
  const chatClose = document.querySelector('.chatbot__close');
  chatClose?.addEventListener('click', () => setChat(false));
  chatPopup?.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && chatPopup && !chatPopup.hidden) setChat(false); });
  chatClose?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setChat(false); } });
})();
