/**
 * Appends a stylesheet or script element to the head once.
 * @param {string} tag `link` or `script`
 * @param {string} url Absolute URL
 * @returns {Promise<void>}
 */
function load(tag, url) {
  return new Promise((resolve) => {
    if (document.head.querySelector(`[src="${url}"], [href="${url}"]`)) {
      resolve();
      return;
    }
    const el = document.createElement(tag);
    if (tag === 'link') {
      el.rel = 'stylesheet';
      el.href = url;
    } else el.src = url;
    el.addEventListener('load', () => resolve());
    el.addEventListener('error', () => resolve());
    document.head.append(el);
  });
}

/**
 * Catalog embed (unique archetype, admission/academic-catalogs): the source's own Kuali catalog
 * app, passed through (dynamic-features row 14, embed-passthrough). Two config rows —
 * `subdomain | https://<tenant>.kuali.co` and `catalog | <catalog id>` — become the embed's
 * globals; the Kuali stylesheet and runtime load from that origin and hydrate #kuali-catalog.
 * The config rows stay in the DOM, hidden.
 * @ew-exempt config rows (embed origin and catalog id, not displayed text)
 * @param {Element} block
 */
export default async function decorate(block) {
  if (block.querySelector('#kuali-catalog')) return;
  const config = {};
  [...block.children].forEach((row) => {
    row.classList.add('catalog-embed-config');
    const [key, value] = row.children;
    if (key && value) config[key.textContent.trim().toLowerCase()] = value.textContent.trim();
  });
  let origin;
  try {
    origin = new URL(config.subdomain).origin;
  } catch {
    return;
  }
  if (!/^https:\/\/[a-z0-9-]+\.kuali\.co$/.test(origin) || !config.catalog) return;
  const mount = document.createElement('div');
  mount.id = 'kuali-catalog';
  block.append(mount);
  window.subdomain = origin;
  window.catalogId = config.catalog;
  await load('link', `${origin}/catalog/build/style.css`);
  await load('script', `${origin}/catalog/build/catalog.js`);
}
