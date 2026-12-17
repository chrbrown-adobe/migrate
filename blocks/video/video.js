const PLAYER_HOSTS = ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'];

function afterFirstPaint(fn) {
  const painted = (l) => l.getEntriesByName('first-contentful-paint').length > 0;
  if (painted(performance)) {
    fn();
    return;
  }
  if (!window.PerformanceObserver?.supportedEntryTypes?.includes('paint')) {
    if (document.readyState === 'complete') fn();
    else window.addEventListener('load', fn, { once: true });
    return;
  }
  const po = new PerformanceObserver((l) => {
    if (painted(l)) {
      po.disconnect();
      fn();
    }
  });
  po.observe({ type: 'paint', buffered: true });
}

/**
 * Video (auto-blocked from a player link, scripts.js buildVideoAutoBlocks): the captured cover
 * image, with the player mounted over it after the first paint, as the source mounts the same
 * YouTube player over its cover.
 * @ew-exempt the link text is the player's title; the mounted iframe replaces the link
 * @param {Element} block
 */
export default function decorate(block) {
  const a = block.querySelector('a[href]');
  if (!a || block.querySelector(':scope > iframe')) return;
  const picture = block.querySelector('picture') || block.querySelector('img');
  block.replaceChildren(...(picture ? [picture] : []), a);
  let url;
  try {
    url = new URL(a.href);
  } catch {
    return;
  }
  if (url.protocol !== 'https:' || !PLAYER_HOSTS.includes(url.hostname)) return;
  afterFirstPaint(() => {
    const f = document.createElement('iframe');
    Object.assign(f, {
      src: url.href,
      title: a.textContent.trim() || 'Video',
      allow: 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture',
    });
    f.setAttribute('allowfullscreen', '');
    a.replaceWith(f);
  });
}
