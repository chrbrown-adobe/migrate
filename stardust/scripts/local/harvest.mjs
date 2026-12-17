// Asset harvest by intercepting the page's own responses (recreation-procedure § Asset harvest).
// usage: node harvest.mjs <url> <outDir> [--widths 1440,360] [--fill <capture.html>]
// --fill: images the capture's <main> references that never loaded (closed accordions/tabs, lazy panes) are
// fetched from inside the live page (same-origin, the site is bot-managed for bare clients) into media/.
// Writes: <outDir>/fonts/*, <outDir>/media/*, <outDir>/manifest.json, <outDir>/svgs.json (inline svgs by nearest label)
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const { openBrowser, newLiveContext, gotoLive } = await import(pathToFileURL('stardust/scripts/stardust/browser.mjs').href);
const [url, out] = process.argv.slice(2);
const wi = process.argv.indexOf('--widths');
const widths = (wi > 0 ? process.argv[wi + 1] : '1440,360').split(',').map(Number);
const fi = process.argv.indexOf('--fill');
const fillFrom = fi > 0 ? process.argv[fi + 1] : null;
await mkdir(path.join(out, 'fonts'), { recursive: true });
await mkdir(path.join(out, 'media'), { recursive: true });
const mfPath = path.join(out, 'manifest.json');
const manifest = existsSync(mfPath) ? JSON.parse(await readFile(mfPath, 'utf8')) : {};
const browser = await openBrowser({ mode: 'chrome' });
const svgs = {};
for (const w of widths) {
  const context = await newLiveContext(browser, { viewport: { width: w, height: 900 }, stateUrl: url });
  const page = await context.newPage();
  const pending = [];
  page.on('response', (r) => pending.push((async () => {
    try {
      const u = r.url(); const ct = (r.headers()['content-type'] || '').split(';')[0];
      if (manifest[u] || r.status() !== 200) return;
      const isFont = /font|woff/.test(ct) || /\.(woff2?|ttf|otf)(\?|$)/i.test(u);
      const isImg = /^image\//.test(ct) || /^video\//.test(ct);
      if (!isFont && !isImg) return;
      const body = await r.body();
      const base = decodeURIComponent(new URL(u).pathname.split('/').pop() || 'asset').replace(/[^\w.-]+/g, '_').slice(-60);
      const h = crypto.createHash('sha1').update(u).digest('hex').slice(0, 8);
      let ext = path.extname(base); if (!ext) ext = '.' + (ct.split('/')[1] || 'bin').replace('svg+xml', 'svg').replace('jpeg', 'jpg');
      const file = path.join(isFont ? 'fonts' : 'media', `${path.basename(base, path.extname(base))}-${h}${ext}`);
      await writeFile(path.join(out, file), body);
      manifest[u] = { file, ct, bytes: body.length, width: w };
    } catch {}
  })()));
  await gotoLive(page, url);
  for (let y = 0; y < 30; y++) { await page.mouse.wheel(0, 700); await page.waitForTimeout(250); }
  await page.waitForTimeout(1500);
  const found = await page.evaluate(() => [...document.querySelectorAll('svg')].slice(0, 300).map((s) => {
    const host = s.closest('a,button,li,div');
    const label = (s.getAttribute('aria-label') || host?.getAttribute('aria-label') || host?.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    return { label, cls: s.getAttribute('class') || host?.getAttribute('class') || '', html: s.outerHTML.slice(0, 6000) };
  }));
  svgs[w] = found;
  await Promise.all(pending);
  if (fillFrom && w === widths[0]) {
    const cap = await readFile(fillFrom, 'utf8');
    const main = cap.slice(cap.indexOf('<main'), cap.lastIndexOf('</main>'));
    const srcs = [...main.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    for (const src of new Set(srcs)) {
      let abs; try { abs = new URL(src, url).href; } catch { continue; }
      const u0 = new URL(abs); const key = u0.hostname + u0.pathname;
      if (Object.keys(manifest).some((k) => { try { const v = new URL(k); return v.hostname + v.pathname === key; } catch { return false; } })) continue;
      const got = await page.evaluate(async (h) => {
        try {
          const r = await fetch(h, { credentials: 'include' }); if (!r.ok) return { status: r.status };
          const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 1) s += String.fromCharCode(b[i]);
          return { status: 200, ct: (r.headers.get('content-type') || '').split(';')[0], b64: btoa(s) };
        } catch (e) { return { status: 0 }; }
      }, abs);
      if (got.status !== 200 || !/^image\//.test(got.ct)) { console.log(`fill: ${got.status} ${abs}`); continue; }
      const base = decodeURIComponent(u0.pathname.split('/').pop() || 'asset').replace(/[^\w.-]+/g, '_').slice(-60);
      const h = crypto.createHash('sha1').update(abs).digest('hex').slice(0, 8);
      let ext = path.extname(base); if (!ext) ext = '.' + (got.ct.split('/')[1] || 'bin').replace('svg+xml', 'svg').replace('jpeg', 'jpg');
      const file = path.join('media', `${path.basename(base, path.extname(base))}-${h}${ext}`);
      const body = Buffer.from(got.b64, 'base64');
      await writeFile(path.join(out, file), body);
      manifest[abs] = { file, ct: got.ct, bytes: body.length, width: w, filled: true };
      console.log(`fill: ok ${file}`);
    }
  }
  await context.close();
}
await browser.close();
await writeFile(mfPath, JSON.stringify(manifest, null, 1));
await writeFile(path.join(out, 'svgs.json'), JSON.stringify(svgs, null, 1));
const n = Object.values(manifest);
console.log(`harvest: ${n.filter((x) => x.file.startsWith('fonts')).length} fonts, ${n.filter((x) => x.file.startsWith('media')).length} media, ${svgs[widths[0]]?.length} inline svgs → ${out}`);
