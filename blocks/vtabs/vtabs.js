const PLAYER_HOSTS = ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'];

/** presentational clones carry no Experience Workspace instrumentation (EW4) */
function stripInstrumentation(el) {
  [el, ...el.querySelectorAll('*')].forEach((n) => {
    [...n.attributes].forEach((attr) => {
      if (attr.name.startsWith('data-') && attr.name.endsWith('-index')) n.removeAttribute(attr.name);
    });
    n.removeAttribute('id');
  });
  return el;
}

/** a player link alone in its paragraph (cover picture before it) → video block, in place */
async function buildVideos(root) {
  const players = [...root.querySelectorAll('p > a[href]')].filter((a) => {
    let host = '';
    try {
      host = new URL(a.href).hostname;
    } catch { /* not a player */ }
    return PLAYER_HOSTS.includes(host)
      && a.parentElement.textContent.trim() === a.textContent.trim();
  });
  if (!players.length) return;
  const { buildBlock, decorateBlock, loadBlock } = await import('../../scripts/aem.js');
  await Promise.all(players.map((a) => {
    const p = a.parentElement;
    const prev = p.previousElementSibling;
    const elems = [];
    if (prev?.tagName === 'P' && prev.querySelector('picture, img') && !prev.textContent.trim()) {
      elems.push(prev);
    }
    const wrapper = document.createElement('div');
    wrapper.className = 'vtabs-media';
    p.before(wrapper);
    const video = buildBlock('video', [[{ elems: [...elems, p] }]]);
    wrapper.append(video);
    decorateBlock(video);
    return loadBlock(video);
  }));
}

let instance = 0;

/**
 * Vertical tabs (program template): tabs on the left on desktop, stacked toggles on phones.
 * Rows: label | content opens a tab; code | title | description is a course of the tab's course
 * list (an expandable row; no description = a static row); an empty first cell continues the tab.
 * The authored label moves into the phone toggle; the desktop tab is its presentational clone.
 * @param {Element} block
 */
export default async function decorate(block) {
  if (block.querySelector(':scope > .vtabs-panes')) return;
  instance += 1;
  const nav = document.createElement('nav');
  nav.className = 'vtabs-nav';
  nav.setAttribute('role', 'tablist');
  nav.setAttribute('aria-label', 'Tab Navigation');
  const panes = document.createElement('div');
  panes.className = 'vtabs-panes';
  const tabs = [];
  let pane = null;
  let courses = null;
  let n = 0;

  const openTab = (labelCell) => {
    const id = `vtabs-${instance}-${n}`;
    const toggle = document.createElement('div');
    toggle.className = 'vtabs-toggle';
    toggle.setAttribute('role', 'button');
    toggle.setAttribute('tabindex', '0');
    toggle.setAttribute('aria-controls', id);
    toggle.append(...labelCell.childNodes);
    const tab = document.createElement('a');
    tab.className = 'vtabs-tab';
    tab.setAttribute('role', 'tab');
    tab.setAttribute('tabindex', '0');
    tab.setAttribute('aria-controls', id);
    tab.append(...[...toggle.childNodes].map((node) => node.cloneNode(true)));
    stripInstrumentation(tab);
    pane = document.createElement('div');
    pane.className = 'vtabs-pane';
    pane.id = id;
    pane.setAttribute('role', 'tabpanel');
    panes.append(toggle, pane);
    nav.append(tab);
    tabs.push({ tab, toggle, pane });
    courses = null;
    n += 1;
  };

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length >= 3) {
      if (!pane) return;
      if (!courses) {
        courses = document.createElement('div');
        courses.className = 'vtabs-courses';
        pane.append(courses);
      }
      const item = document.createElement('div');
      item.className = 'vtabs-course';
      const trigger = document.createElement('div');
      trigger.className = 'vtabs-course-trigger';
      const code = document.createElement('div');
      code.className = 'vtabs-course-code';
      code.append(...cells[0].childNodes);
      const name = document.createElement('div');
      name.className = 'vtabs-course-name';
      name.append(...cells[1].childNodes);
      trigger.append(code, name);
      item.append(trigger);
      if (cells[2].textContent.trim()) {
        const id = `${pane.id}-c${courses.children.length}`;
        trigger.setAttribute('role', 'button');
        trigger.setAttribute('tabindex', '0');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', id);
        const panel = document.createElement('div');
        panel.className = 'vtabs-course-panel';
        panel.id = id;
        panel.setAttribute('role', 'region');
        const inner = document.createElement('div');
        inner.className = 'vtabs-course-inner';
        inner.append(...cells[2].childNodes);
        panel.append(inner);
        item.append(panel);
      } else {
        item.classList.add('is-static');
      }
      courses.append(item);
      return;
    }
    const [label, content] = cells.length > 1 ? cells : [null, cells[0]];
    if (label && label.textContent.trim()) openTab(label);
    if (!pane || !content) return;
    courses = null;
    pane.append(...content.childNodes);
  });

  tabs.forEach(({ pane: p }) => {
    // a picture alone in its paragraph is the source's floated portrait
    [...p.querySelectorAll(':scope > p')].forEach((para) => {
      if (para.querySelector('picture, img') && !para.textContent.trim()
        && !para.nextElementSibling?.querySelector('a[href*="youtube"], a[href*="vimeo"]')) {
        const figure = document.createElement('div');
        figure.className = 'vtabs-figure';
        para.before(figure);
        figure.append(para);
      }
    });
  });

  const show = (i, open = true) => {
    tabs.forEach(({ tab, toggle, pane: p }, k) => {
      const on = k === i && open;
      tab.setAttribute('aria-selected', String(k === i));
      toggle.setAttribute('aria-expanded', String(on));
      p.hidden = !on;
    });
  };
  show(0);
  tabs.forEach(({ tab, toggle }, i) => {
    tab.addEventListener('click', () => show(i));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        show(i);
      }
    });
    const flip = () => show(i, toggle.getAttribute('aria-expanded') !== 'true');
    toggle.addEventListener('click', flip);
    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flip();
      }
    });
  });
  panes.addEventListener('click', (e) => {
    const t = e.target.closest('.vtabs-course-trigger[role="button"]');
    if (t && !e.target.closest('a')) {
      t.setAttribute('aria-expanded', String(t.getAttribute('aria-expanded') !== 'true'));
    }
  });
  panes.addEventListener('keydown', (e) => {
    const t = e.target.closest('.vtabs-course-trigger[role="button"]');
    if (t && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      t.setAttribute('aria-expanded', String(t.getAttribute('aria-expanded') !== 'true'));
    }
  });
  block.replaceChildren(nav, panes);
  try {
    await buildVideos(panes);
  } catch { /* the player stays a link */ }
}
