// Builds a self-contained HTML contact sheet (thumbnails embedded as data URIs) for owner review.
// Usage: npm run script scripts/contact-sheet.ts <imageDir> <title> <outHtml> [captions.json]
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {basename, join} from 'node:path';

const [dir, title, out, captionsPath] = process.argv.slice(2);
if (!dir || !title || !out) {
  console.error('usage: contact-sheet <imageDir> <title> <outHtml> [captions.json]');
  process.exit(1);
}
const captions: Record<string, string> =
  captionsPath && existsSync(captionsPath) ? JSON.parse(readFileSync(captionsPath, 'utf8')) : {};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]!);

const cards = readdirSync(dir)
  .filter((f) => f.endsWith('.png'))
  .sort()
  .map((f, i) => {
    const id = basename(f, '.png');
    // 640px JPEG thumbnail keeps the page small.
    const jpg = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', join(dir, f), '-vf', 'scale=640:-1', '-q:v', '4', '-f', 'mjpeg', '-'], {
      maxBuffer: 20 * 1024 * 1024,
    });
    return `<figure class="card"><img src="data:image/jpeg;base64,${jpg.toString('base64')}" alt="Concept ${esc(id)}" width="640" height="640"><figcaption><span class="num">${i + 1}</span><span class="id">${esc(id)}</span>${captions[id] ? `<span class="cap">${esc(captions[id])}</span>` : ''}</figcaption></figure>`;
  });

const html = `<title>${esc(title)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&family=Inter:wght@400;600&display=swap">
<style>
/* Layout: header, then a responsive grid of equal concept cards. */
:root{--bg:#f3f4f7;--surface:#fff;--fg:#1b1e27;--muted:#5b6172;--line:#dadde6;--accent:#178c88;
  --display:"Bricolage Grotesque",Inter,system-ui,sans-serif;--body:Inter,system-ui,sans-serif}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#12141b;--surface:#1b1e28;--fg:#e8eaf2;--muted:#9aa1b5;--line:#2c3040;--accent:#4fd1c5;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#12141b;--surface:#1b1e28;--fg:#e8eaf2;--muted:#9aa1b5;--line:#2c3040;--accent:#4fd1c5;color-scheme:dark}
body{background:var(--bg);color:var(--fg);font-family:var(--body);font-size:15px;line-height:1.5;
  padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:28px 48px}
.wrap{max-width:1180px;margin:0 auto;display:grid;gap:22px}
h1{font-family:var(--display);font-size:clamp(26px,4vw,38px);line-height:1.1;margin:0;text-wrap:balance}
.lede{color:var(--muted);max-width:70ch;margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}
.card{margin:0;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden;display:grid}
.card img{width:100%;height:auto;display:block;background:#fbfaf6}
figcaption{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline;padding:10px 12px}
.num{font-family:var(--display);font-weight:700;color:var(--accent);font-variant-numeric:tabular-nums}
.id{font-weight:600}
.cap{color:var(--muted);font-size:13px;flex-basis:100%}
</style>
<div class="wrap">
<header style="display:grid;gap:8px"><h1>${esc(title)}</h1>
<p class="lede">Draft concepts from a low-cost image model. Pick a direction; the chosen one is redrawn as a vector puppet, so details will be simplified and refined.</p></header>
<div class="grid">${cards.join('\n')}</div>
</div>`;
writeFileSync(out, html);
console.log(`wrote ${out} (${(html.length / 1024).toFixed(0)} KB, ${cards.length} images)`);
