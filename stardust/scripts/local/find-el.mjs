// find-el.mjs <url> <text> — outerHTML + key computed styles of the smallest element containing <text> (incl. open shadow roots)
import { pathToFileURL } from 'node:url';
const { openBrowser, newLiveContext, gotoLive } = await import(pathToFileURL('stardust/scripts/stardust/browser.mjs').href);
const [url, text] = process.argv.slice(2);
const browser = await openBrowser({ mode: 'chrome' });
const context = await newLiveContext(browser, { viewport: { width: 1440, height: 900 }, stateUrl: url });
const page = await context.newPage();
await gotoLive(page, url);
await page.waitForTimeout(4000);
const r = await page.evaluate((text) => {
  const all = []; const walk = (root) => { for (const el of root.querySelectorAll('*')) { all.push(el); if (el.shadowRoot) walk(el.shadowRoot); } }; walk(document);
  const hits = all.filter((e) => e.textContent.includes(text) && e.tagName === 'BUTTON');
  return hits.slice(0, 2).map((b) => { const cs = getComputedStyle(b); const r = b.getBoundingClientRect();
    const kids = [...b.querySelectorAll('*')].map((k) => { const c = getComputedStyle(k); return `${k.tagName} ${Math.round(k.getBoundingClientRect().width)}x${Math.round(k.getBoundingClientRect().height)} color:${c.color} fs:${c.fontSize} fw:${c.fontWeight} lh:${c.lineHeight} ff:${c.fontFamily}`; });
    return { html: b.outerHTML.slice(0, 2500), rect: [r.x, r.y, r.width, r.height], css: ['backgroundColor', 'color', 'borderRadius', 'padding', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'boxShadow', 'border', 'display', 'gap', 'position', 'right', 'bottom', 'zIndex'].map((k) => `${k}:${cs[k]}`).join('; '), kids, host: b.getRootNode().host?.tagName };
  });
}, text);
console.log(JSON.stringify(r, null, 1));
await browser.close();
