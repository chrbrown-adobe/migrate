// hover-probe.mjs <url> <width> <hoverSel> <listSels ;;-sep> — hover (or click with --click) then print rects + key styles
import { pathToFileURL } from 'node:url';
const { openBrowser, newLiveContext, gotoLive } = await import(pathToFileURL('stardust/scripts/stardust/browser.mjs').href);
const [url, w, hov, sels] = process.argv.slice(2); const click = process.argv.includes('--click');
const browser = await openBrowser({ mode: 'chrome' });
const context = await newLiveContext(browser, { viewport: { width: +w, height: 900 }, stateUrl: url });
const page = await context.newPage();
if (url.startsWith('http://localhost')) await page.goto(url, { waitUntil: 'load' }); else await gotoLive(page, url);
await page.waitForTimeout(2500);
for (const h of hov.split('>>')) { if (click) await page.click(h.trim()); else await page.hover(h.trim()); await page.waitForTimeout(600); }
const out = await page.evaluate((sels) => sels.split(';;').map((s) => `== ${s}\n` + [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).slice(0, 14).map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return `  ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} pad:${c.padding} fs:${c.fontSize}/${c.lineHeight} fw:${c.fontWeight} col:${c.color} bg:${c.backgroundColor} bb:${c.borderBottom} bt:${c.borderTop} "${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}"`; }).join('\n')).join('\n'), sels);
console.log(out);
await browser.close();
