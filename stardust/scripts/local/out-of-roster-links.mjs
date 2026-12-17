// Point root-relative links whose target is outside the run's roster (stardust/state.json pages)
// back at the source origin, so they never 404 on the EDS origin. Usage: node out-of-roster-links.mjs <source-origin> <file.html>...
import fs from 'node:fs';

const [origin, ...files] = process.argv.slice(2);
const roster = new Set(JSON.parse(fs.readFileSync('stardust/state.json', 'utf8')).pages
  .map((p) => new URL(p.url).pathname.replace(/\/$/, '') || '/'));
const norm = (p) => p.split(/[?#]/)[0].replace(/\.html$/, '').replace(/\/$/, '') || '/';
for (const f of files) {
  let n = 0;
  const html = fs.readFileSync(f, 'utf8').replace(/href="(\/[^"/][^"]*|\/)"/g, (m, href) => {
    if (roster.has(norm(href)) || norm(href) === '/nav' || norm(href) === '/footer') return m;
    n += 1;
    return `href="${origin}${href}"`;
  });
  fs.writeFileSync(f, html);
  console.log(`${f}: ${n} out-of-roster link(s) pointed at ${origin}`);
}
