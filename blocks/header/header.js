import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

// the source's header behaviour: hover mega menu on desktop, a slide-in menu with sub-panels on
// phones (page scroll locked), a search panel, the Apply Now dialog and the Virtual Assistant shell
const desktop = window.matchMedia('(width >= 992px)');

const CLOSE_SVG = '<svg width="17" height="17" viewBox="0 0 17 17" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M2.57324 1.92162L7.2102 6.60702L6.94356 6.87645L2.3066 2.19105L2.57324 1.92162ZM8.35048 8.29807L8.61712 8.02864L8.88377 8.29807L8.61712 8.5675L8.35048 8.29807ZM10.2907 6.87645L10.024 6.60702L14.4268 2.15831L14.6934 2.42774L10.2907 6.87645ZM10.024 9.98912L10.2907 9.71969L15.0931 14.5723L14.8264 14.8417L10.024 9.98912ZM6.94355 9.71969L7.2102 9.98912L2.17357 15.0784L1.90692 14.8089L6.94355 9.71969Z" stroke="#F5F5F5" stroke-width="2"></path></svg>';

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else e.setAttribute(k, v);
  });
  e.append(...children);
  return e;
}

/** presentational clones carry no Experience Workspace instrumentation (EW4) */
function stripInstrumentation(node) {
  [node, ...node.querySelectorAll('*')].forEach((n) => {
    [...n.attributes].forEach((attr) => {
      if (attr.name.startsWith('data-') && attr.name.endsWith('-index')) n.removeAttribute(attr.name);
    });
  });
  return node;
}

/** authored link titles are the source's accessible names */
function titleToLabel(a) {
  if (a.title && a.title !== a.textContent.trim()) a.setAttribute('aria-label', a.title);
  a.removeAttribute('title');
}

/** the pipeline wraps a list item's leading link in a <p> on live (#98) */
function leadLink(li) {
  return li.querySelector(':scope > a, :scope > p > a');
}

function buildBrand(section) {
  const brand = section.querySelector('a');
  const imgs = [...section.querySelectorAll('img')];
  if (!brand) return null;
  brand.className = 'brand';
  brand.setAttribute('title', brand.title || brand.textContent.trim());
  const label = el('span', { class: 'sr-only' });
  label.append(...brand.childNodes);
  imgs.forEach((img, i) => {
    img.classList.add(i === 0 ? 'brand-desktop' : 'brand-mobile');
    img.loading = 'eager';
    brand.append(img);
  });
  brand.append(label);
  return brand;
}

function buildColumn(li, wide) {
  const col = el('ul', { class: 'dropdown-col' });
  const heading = [...li.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE || n.tagName === 'P' || n.tagName === 'STRONG');
  const headingText = heading.map((n) => n.textContent).join('').trim();
  const links = [...li.querySelectorAll(':scope > ul > li')];
  if (headingText) {
    const h = el('li', { class: 'dropdown-heading' });
    h.append(...heading);
    col.append(h);
  }
  links.forEach((item) => {
    const a = leadLink(item);
    if (a) {
      a.className = 'dropdown-item';
      titleToLabel(a);
    }
  });
  if (wide) {
    col.classList.add('dropdown-col-wide');
    const half = Math.ceil(links.length / 2);
    const subcols = el('li', { class: 'dropdown-subcols' });
    const first = el('ul', { class: 'dropdown-subcol' });
    const second = el('ul', { class: 'dropdown-subcol' });
    links.forEach((item, i) => (i < half ? first : second).append(item));
    second.lastElementChild?.classList.add('dropdown-more');
    subcols.append(first, second);
    col.append(subcols);
  } else {
    links.forEach((item) => col.append(item));
  }
  return col;
}

function buildNavItem(li) {
  const link = leadLink(li);
  if (!link) return li;
  if (link.parentElement.tagName === 'P') link.parentElement.replaceWith(link);
  li.className = 'nav-item';
  link.className = 'nav-link';
  const sub = li.querySelector(':scope > ul');
  if (!sub) return li;
  const label = link.textContent.trim();
  const toggle = el(
    'button',
    {
      class: 'nav-sub-toggle', type: 'button', 'aria-label': label, 'aria-expanded': 'false',
    },
    el('span', { class: 'nav-sub-toggle-label' }, label),
  );
  const dropdown = el('ul', { class: 'dropdown' });
  const parent = stripInstrumentation(link.cloneNode(true));
  parent.className = 'dropdown-item dropdown-parent';
  dropdown.append(
    el('li', {}, el('a', { class: 'dropdown-back', href: '#', 'aria-label': 'Return to previous' }, 'Back')),
    el('li', {}, parent),
  );
  const row = el('li', { class: 'dropdown-row' });
  const entries = [...sub.children];
  const grouped = entries.some((e) => e.querySelector(':scope > ul'));
  if (grouped) {
    entries.forEach((e) => {
      const count = e.querySelectorAll(':scope > ul > li').length;
      row.append(buildColumn(e, count > 8));
    });
  } else {
    const col = el('ul', { class: 'dropdown-col dropdown-col-three' });
    entries.forEach((item) => {
      const a = leadLink(item);
      if (a) {
        a.className = 'dropdown-item';
        titleToLabel(a);
      }
      col.append(item);
    });
    row.append(col);
  }
  dropdown.append(row);
  sub.replaceWith(toggle, dropdown);
  // the source's inline white space around the item (its centred line box counts it)
  [...li.childNodes].forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE && !n.textContent.trim()) n.remove();
  });
  li.prepend('\n');
  dropdown.before('\n');
  return li;
}

function buildApplyModal(section) {
  const headings = [...section.querySelectorAll('h2, h3')];
  if (!headings.length) return null;
  const [title, ...cardHeads] = headings;
  const close = el('button', { class: 'apply-modal-close', type: 'button', 'aria-label': 'Close Modal' }, el('span', {}, '×'));
  const header = el('div', { class: 'apply-modal-header' });
  header.append(title);
  const cards = el('div', { class: 'apply-modal-cards' });
  cardHeads.forEach((h) => {
    const card = el('div', { class: 'apply-card' });
    let next = h.nextElementSibling;
    card.append(h);
    while (next && !/^H[23]$/.test(next.tagName)) {
      const after = next.nextElementSibling;
      card.append(next);
      next = after;
    }
    cards.append(card);
  });
  const body = el('div', { class: 'apply-modal-body' }, close, header, cards);
  const modal = el(
    'div',
    {
      class: 'apply-modal', id: 'ModalCardDeck', role: 'dialog', 'aria-label': title.textContent.trim(),
    },
    el('div', { class: 'apply-modal-backdrop' }),
    el('div', { class: 'apply-modal-dialog' }, body),
  );
  modal.hidden = true;
  return modal;
}

function buildChat() {
  const close = el('span', {
    class: 'chatbot-close', tabindex: '0', role: 'button', 'aria-label': 'Close SNHU Virtual Assistant Chat Bot',
  });
  close.innerHTML = CLOSE_SVG;
  const form = el(
    'form',
    { class: 'chatbot-form' },
    el('input', { type: 'text', 'aria-label': 'Message' }),
    el('button', { type: 'submit' }, 'Send'),
  );
  const popup = el(
    'div',
    { class: 'chatbot-popup', id: 'chatbot-popup' },
    el('div', { class: 'chatbot-header' }, 'SNHU Virtual Assistant ', close),
    el('div', {
      class: 'chatbot-webchat', id: 'webchat', role: 'dialog', 'aria-label': 'SNHU Virtual Assistant Chat Bot', tabindex: '0',
    }, form),
  );
  popup.hidden = true;
  const launcher = el(
    'button',
    {
      class: 'chat-launcher', id: 'open-ai-chat', type: 'button', 'aria-controls': 'chatbot-popup', 'aria-expanded': 'false',
    },
    el('span', { class: 'chat-launcher-icon' }),
    'Virtual Assistant',
  );
  return el('div', { class: 'chatbot', 'data-dynamic': 'virtual-assistant' }, popup, launcher);
}

/** as on the source, the skip link focuses main and the address keeps no hash */
function wireSkipLink(root) {
  root.querySelector('.skip-link')?.addEventListener('click', (e) => {
    const main = document.getElementById('main-content');
    if (!main) return;
    e.preventDefault();
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    main.focus();
  });
}

function wire(root) {
  const { body } = document;
  const $$ = (sel) => [...root.querySelectorAll(sel)];

  wireSkipLink(root);

  const nav = root.querySelector('.mega-menu');
  const navToggle = root.querySelector('.nav-toggle');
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
  navToggle.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') !== 'true'));

  $$('.nav-sub-toggle').forEach((btn) => btn.addEventListener('click', () => {
    const item = btn.closest('.nav-item');
    const open = !item.classList.contains('is-open');
    closeSubs();
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    if (open && !desktop.matches) item.querySelector('.dropdown-back')?.focus();
  }));
  $$('.dropdown-back').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const item = a.closest('.nav-item');
    item.classList.remove('is-open');
    const btn = item.querySelector('.nav-sub-toggle');
    btn.setAttribute('aria-expanded', 'false');
    btn.focus();
  }));
  $$('.nav-item').forEach((item) => item.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && item.classList.contains('is-open')) {
      closeSubs();
      item.querySelector('.nav-sub-toggle').focus();
    }
  }));

  const searchToggle = root.querySelector('.search-toggle');
  const search = root.querySelector('#site-search');
  const setSearch = (open, refocus) => {
    searchToggle.setAttribute('aria-expanded', String(open));
    search.classList.toggle('is-open', open);
    if (open) search.querySelector('input').focus();
    else if (refocus) searchToggle.focus();
  };
  searchToggle.addEventListener('click', () => setSearch(searchToggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && search.classList.contains('is-open') && desktop.matches) setSearch(false, true);
  });
  document.addEventListener('click', (e) => {
    if (search.classList.contains('is-open') && desktop.matches
      && !search.contains(e.target) && !searchToggle.contains(e.target)) setSearch(false);
  });

  const modal = root.querySelector('#ModalCardDeck');
  let modalOpener = null;
  const setModal = (open) => {
    modal.hidden = !open;
    body.classList.toggle('modal-open', open);
    if (open) modal.querySelector('.apply-modal-close').focus();
    else modalOpener?.focus();
  };
  if (modal) {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href$="#ModalCardDeck"]');
      if (!a) return;
      e.preventDefault();
      modalOpener = a;
      setModal(true);
    });
    modal.addEventListener('click', (e) => {
      if (e.target.closest('.apply-modal-close') || !e.target.closest('.apply-modal-body')) setModal(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) setModal(false);
    });
  }

  const chatPopup = root.querySelector('#chatbot-popup');
  const chatOpen = root.querySelector('#open-ai-chat');
  const chatClose = root.querySelector('.chatbot-close');
  const setChat = (open) => {
    chatPopup.hidden = !open;
    chatOpen.setAttribute('aria-expanded', String(open));
    body.classList.toggle('chat-open', open);
    if (open) chatPopup.querySelector('.chatbot-webchat').focus();
    else chatOpen.focus();
  };
  chatOpen.addEventListener('click', () => setChat(chatPopup.hidden));
  chatClose.addEventListener('click', () => setChat(false));
  chatClose.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setChat(false);
    }
  });
  chatPopup.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !chatPopup.hidden) setChat(false);
  });
}

/**
 * Header — the site chrome from the page's nav document (/nav full, /nav-minimal minimal).
 * Contract: design/components/header.json
 * @param {Element} block
 */
export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);
  if (!fragment) return;
  // list items arrive as <li><p>…</p></li> on live (#98): unwrap to the source's list markup
  fragment.querySelectorAll('li > p').forEach((p) => p.replaceWith(...p.childNodes));
  const sections = [...fragment.querySelectorAll(':scope > .section')];
  const [brandSec, utilitySec, navSec, applySec] = sections;

  const main = document.querySelector('main');
  if (main && !main.id) main.id = 'main-content';

  const skip = el('a', { class: 'skip-link', href: '#main-content' }, 'Skip to main content');
  const brand = brandSec ? buildBrand(brandSec) : null;
  const utility = el('nav', { class: 'utility', 'aria-label': 'Header Utility Links' });
  const utilityList = utilitySec?.querySelector('ul');
  if (utilityList) {
    utilityList.querySelectorAll('a').forEach(titleToLabel);
    utility.append(utilityList);
  }
  const searchToggle = el(
    'button',
    {
      class: 'search-toggle', type: 'button', 'aria-label': 'Search SNHU', 'aria-expanded': 'false', 'aria-controls': 'site-search',
    },
    el('span', { class: 'icon icon-magnifier-white' }),
    el('span', { class: 'icon closer' }),
  );
  const top = el('div', { class: 'container header-top' }, skip);
  if (brand) top.append(brand);
  const actions = el('div', { class: 'header-actions' }, utility);
  top.append(actions);

  // minimal variant (form pages, `nav: /nav-minimal`): a nav document with brand + utility only —
  // no mega menu, search, Apply Now dialog or Virtual Assistant
  if (!navSec) {
    const minimal = el('div', { class: 'site-header site-header-minimal' }, top);
    block.replaceChildren(minimal);
    wireSkipLink(minimal);
    return;
  }
  actions.append(searchToggle);

  const navList = navSec?.querySelector('ul') || el('ul');
  navList.className = 'nav-list';
  [...navList.children].forEach(buildNavItem);
  const searchForm = el(
    'form',
    { class: 'site-search-form', role: 'search', action: '/search' },
    el('label', { class: 'sr-only', for: 'search-q' }, 'Search'),
    el('input', {
      id: 'search-q', name: 'q', type: 'text', placeholder: 'Search', title: 'Search',
    }),
    el('button', { type: 'submit', 'aria-label': 'Search' }, el('span', { class: 'icon icon-magnifier' })),
  );
  const navToggle = el(
    'button',
    {
      class: 'nav-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'primary-menu',
    },
    el('span', { class: 'sr-only' }, 'Menu'),
    el('span', { class: 'bar bar-1' }, '|'),
    el('span', { class: 'bar bar-2' }, '|'),
    el('span', { class: 'bar bar-3' }, '|'),
  );
  const megaMenu = el(
    'nav',
    { class: 'mega-menu', 'aria-label': 'Primary Navigation' },
    el(
      'div',
      { class: 'container' },
      navToggle,
      el(
        'div',
        { class: 'mega-menu-panel', id: 'primary-menu' },
        el('div', { class: 'site-search', id: 'site-search' }, searchForm),
        navList,
      ),
    ),
  );

  const root = el('div', { class: 'site-header' }, top);
  const modal = applySec ? buildApplyModal(applySec) : null;
  if (modal) root.append(modal);
  root.append(megaMenu, buildChat());
  block.replaceChildren(root);
  wire(root);
}
