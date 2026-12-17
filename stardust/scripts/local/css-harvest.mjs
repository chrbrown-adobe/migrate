// Harvest the page's stylesheets (response interception) + inline <style> into <outDir>/*.css
// usage: node css-harvest.mjs <url> <outDir>
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const { openBrowser, newLiveContext, gotoLive } = await import(pathToFileURL('stardust/scripts/stardust/browser.mjs').href);
const [url, out] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await openBrowser({ mode: 'chrome' });
const context = await newLiveContext(browser, { viewport: { width: 1440, height: 900 }, stateUrl: url });
const page = await context.newPage();
const pending = []; let n = 0; const list = [];
page.on('response', (r) => pending.push((async () => {
  try {
    const ct = r.headers()['content-type'] || '';
    if (!/text\/css/.test(ct) || r.status() !== 200) return;
    const body = await r.text();
    const name = `${String(++n).padStart(2, '0')}-${path.basename(new URL(r.url()).pathname).replace(/[^\w.-]+/g, '_').slice(-50) || 'sheet'}`;
    await writeFile(path.join(out, name.endsWith('.css') ? name : name + '.css'), body);
    list.push(`${name} ${body.length} ${r.url()}`);
  } catch {}
})()));
await gotoLive(page, url);
await page.waitForTimeout(3000);
const inline = await page.evaluate(() => [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n/* --- */\n'));
await writeFile(path.join(out, 'inline.css'), inline);
await Promise.all(pending);
await browser.close();
console.log(list.join('\n') + `\ninline.css ${inline.length}`);
