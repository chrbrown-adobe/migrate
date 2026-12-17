import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
  getMetadata,
} from './aem.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Builds video blocks from player links authored as default content: a paragraph holding only a
 * YouTube / Vimeo link (its text is the video title), optionally preceded by a paragraph holding
 * only the cover picture, becomes a `video` block (D1: embeds are auto-blocked, never authored).
 * @param {Element} main The container element
 */
function buildVideoAutoBlocks(main) {
  const hosts = ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'];
  main.querySelectorAll(':scope > div > p > a[href]').forEach((a) => {
    let url;
    try {
      url = new URL(a.href);
    } catch {
      return;
    }
    const p = a.parentElement;
    if (!hosts.includes(url.hostname) || p.textContent.trim() !== a.textContent.trim()) return;
    if (p.querySelectorAll('a').length !== 1) return;
    const elems = [];
    const prev = p.previousElementSibling;
    if (prev?.tagName === 'P' && prev.querySelector('picture, img') && !prev.textContent.trim()) {
      elems.push(prev);
    }
    const block = buildBlock('video', { elems: [...elems] });
    p.replaceWith(block);
    block.querySelector(':scope > div > div').append(a);
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
    buildVideoAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Classic template: the sections styled `aside` become the 3/12 sidebar of a content + sidebar row,
 * every other section up to the last aside its 9/12 main column; sections styled `full-width`
 * (a masthead) stay outside the row, before it. The sections are moved, never rebuilt.
 * @param {Element} main The main element
 */
function buildClassicLayout(main) {
  if (!document.body.classList.contains('classic')) return;
  const sections = [...main.querySelectorAll(':scope > div.section')];
  const asides = sections.filter((s) => s.classList.contains('aside'));
  if (!asides.length) return;
  const row = sections
    .slice(0, sections.indexOf(asides[asides.length - 1]) + 1)
    .filter((s) => !s.classList.contains('full-width'));
  const layout = document.createElement('div');
  layout.className = 'classic-layout';
  const content = document.createElement('div');
  content.className = 'classic-content';
  const aside = document.createElement('aside');
  aside.className = 'classic-aside';
  row[0].before(layout);
  row.forEach((s) => (s.classList.contains('aside') ? aside : content).append(s));
  layout.append(content, aside);
}

/**
 * Header variant from the page's `nav` metadata: `/nav-minimal` → body.header-minimal (reserves
 * the minimal header's height before the header block loads).
 */
function decorateHeaderVariant() {
  const nav = getMetadata('nav');
  if (!nav) return;
  const name = new URL(nav, window.location).pathname.split('/').pop();
  const variant = name.match(/^nav-([a-z0-9-]+)$/);
  if (variant) document.body.classList.add(`header-${variant[1]}`);
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  buildClassicLayout(main);
  decorateBlocks(main);
  decorateButtons(main);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  import('./martech.js').then((m) => m.loadConsent());
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  decorateHeaderVariant();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts().then(() => {
    // classic template: the source has every Oswald weight of its menu loaded at rest (an opened
    // mega menu renders 600/700), so an opened menu never paints a fallback face
    if (document.body.classList.contains('classic') && document.fonts) {
      ['600 1rem Oswald', '700 1rem Oswald'].forEach((f) => document.fonts.load(f));
    }
  });
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./consent-check.js');
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
