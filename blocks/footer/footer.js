import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else e.setAttribute(k, v);
  });
  e.append(...children);
  return e;
}

/** the signature rows: each authored line becomes one span, bold runs stay as authored */
function signatureRow(p) {
  const row = el('div', { class: 'signature-row' });
  [...p.childNodes].forEach((n) => {
    // the source's rows separate their parts with white space
    if (row.childNodes.length) row.append(' ');
    if (n.nodeType === Node.TEXT_NODE) {
      if (n.textContent.trim()) {
        n.textContent = n.textContent.trim();
        row.append(el('span', {}, n));
      }
    } else if (n.tagName !== 'BR') {
      row.append(n);
    }
  });
  row.normalize();
  return row;
}

/**
 * Footer — the site footer from the /footer document.
 * Contract: design/components/footer.json
 * @param {Element} block
 */
export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);
  if (!fragment) return;
  fragment.querySelectorAll('li > p').forEach((p) => p.replaceWith(...p.childNodes));
  const [utilitySec, signatureSec, linksSec, socialSec] = [...fragment.querySelectorAll(':scope > .section')];
  const root = el('div', { class: 'site-footer' });

  if (utilitySec) {
    const nav = el('nav', { class: 'footer-utility', 'aria-label': 'Footer Utility Links' });
    utilitySec.querySelectorAll('ul').forEach((ul) => {
      ul.className = 'link-list';
      nav.append(ul);
    });
    root.append(nav, el('hr'));
  }
  if (signatureSec) {
    const address = el('address', { class: 'signature' });
    signatureSec.querySelectorAll('p').forEach((p) => address.append(signatureRow(p)));
    root.append(address);
  }
  if (linksSec) {
    const nav = el('nav', { class: 'footer-links', 'aria-label': 'Footer Links' });
    const ul = linksSec.querySelector('ul');
    if (ul) {
      ul.className = 'link-list';
      nav.append(ul);
    }
    root.append(nav);
  }
  if (socialSec) {
    const social = el('div', { class: 'social-links', role: 'group' });
    const ul = socialSec.querySelector('ul');
    if (ul) {
      // the source paints its social icons as backgrounds (footer.css), not images
      ul.querySelectorAll('.icon img').forEach((img) => img.remove());
      ul.querySelectorAll('a').forEach((a) => {
        if (a.title) a.setAttribute('aria-label', a.title);
        a.removeAttribute('title');
      });
      social.append(ul);
    }
    root.append(social);
  }
  block.replaceChildren(root);
}
