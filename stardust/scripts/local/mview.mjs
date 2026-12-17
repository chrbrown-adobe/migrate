// mview.mjs <measure.json> <selector-regex> [width] — compact: rect + non-default props, first 3 matches
import { readFileSync } from 'node:fs';
const j = JSON.parse(readFileSync(process.argv[2], 'utf8')); const re = new RegExp(process.argv[3]); const W = process.argv[4];
const DEF = { position: 'static', boxSizing: 'content-box', maxWidth: 'none', margin: '0px', padding: '0px', gap: 'normal', backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none', letterSpacing: 'normal', textTransform: 'none', borderRadius: '0px', boxShadow: 'none', opacity: '1', objectFit: 'fill', fontFamily: 'Inter, Inter-fallback, sans-serif' };
for (const [url, byW] of Object.entries(j.pages)) for (const [w, sels] of Object.entries(byW)) {
  if (W && w !== W) continue;
  for (const [sel, arr] of Object.entries(sels)) {
    if (!re.test(sel)) continue;
    const list = Array.isArray(arr) ? arr : [arr];
    list.slice(0, 3).forEach((m) => {
      if (!m || !m.rect) { console.log(`@${w} ${sel}: none`); return; }
      const pr = Object.entries(m.props || {}).filter(([k, v]) => DEF[k] !== v && !(k === 'border' && /^0px/.test(v))).map(([k, v]) => `${k}:${String(v).slice(0, 90)}`).join('; ');
      console.log(`@${w} ${sel} [${m.index}/${m.of}] ${m.rect.x},${m.rect.y} ${m.rect.w}x${m.rect.h}${m.visible ? '' : ' HIDDEN'} | ${pr}`);
    });
  }
}
