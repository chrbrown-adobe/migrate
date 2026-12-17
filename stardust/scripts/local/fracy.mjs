// fracy.mjs <width> <url> <selectors;;-separated> — fractional top/height of each match (all matches)
import { pathToFileURL } from 'node:url';
const { openBrowser, newLiveContext, gotoLive } = await import(pathToFileURL('stardust/scripts/stardust/browser.mjs').href);
const [w, url, sels] = process.argv.slice(2);
const browser = await openBrowser({ mode: 'chrome' });
const context = await newLiveContext(browser, { viewport: { width: +w, height: 900 }, stateUrl: url });
const page = await context.newPage();
if (url.startsWith('http://localhost')) await page.goto(url, { waitUntil: 'networkidle' }); else await gotoLive(page, url);
await page.waitForTimeout(3000);
const out = await page.evaluate((sels) => sels.split(';;').map((s) => `${s}: ` + [...document.querySelectorAll(s)].slice(0, 12).map((e) => { const r = e.getBoundingClientRect(); return `${(r.top + scrollY).toFixed(2)}+${r.height.toFixed(2)}`; }).join(' ')), sels);
console.log(out.join('\n'));
await browser.close();
