// crop.mjs <in.png> <out.png> <y> <h> [x] [w] — one crop of a capture
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
const [i, o, y, h, x = 0, w] = process.argv.slice(2);
const src = PNG.sync.read(readFileSync(i));
const W = w ? +w : src.width - +x; const H = Math.min(+h, src.height - +y);
const dst = new PNG({ width: W, height: H });
PNG.bitblt(src, dst, +x, +y, W, H, 0, 0);
writeFileSync(o, PNG.sync.write(dst)); console.log(`${o} ${W}x${H}`);
