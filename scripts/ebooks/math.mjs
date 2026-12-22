/**
 * Formulas as images. Kindle's support for MathML in personal documents is unreliable, so every
 * formula that is not simple enough for plain HTML (see `simple` in extract.js) is drawn by KaTeX in a
 * browser and cut out. Sizes are in em, so formulas follow the reader's font size.
 */
import { createHash } from 'node:crypto';
import { greyPng } from './files.mjs';

const FONT = 18, SCALE = 4; // 72 pixels per em
/** KaTeX's letters are small for their size; enlarge them a little next to the reader's text font. */
export const MATH_EM = 1.08;

export const mathKey = (html) => createHash('sha1').update(html).digest('hex').slice(0, 12);

/** formulas: Map(key → html). Returns Map(key → { png, width, height, depth }) with lengths in em. */
export async function renderMath(browser, origin, formulas) {
  const out = new Map(), all = [...formulas], batches = [];
  for (let i = 0; i < all.length; i += 90) batches.push(all.slice(i, i + 90));
  const worker = async () => {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: SCALE });
    const page = await context.newPage();
    await page.goto(`${origin}/__blank`);
    await page.addStyleTag({ url: `${origin}/__katex/katex.min.css` });
    await page.addStyleTag({
      content: `body{margin:0;font-size:${FONT}px;background:#fff}
        .cell{display:block;width:max-content;padding:9px;line-height:1.2;white-space:nowrap}
        .cell *{color:#000!important}
        .cell .katex{font-size:1em}.cell .katex-display{margin:0;display:inline-block}
        .cell .katex-html>.tag,.cell .katex-html>.katex-tag{position:static!important;display:inline-block;margin-left:2em}
        .mark{display:inline-block;width:0;height:0}`,
    });
    for (let batch; (batch = batches.pop()); ) {
      const cells = await page.evaluate(async (items) => {
        document.body.innerHTML = items.map(([, html]) => `<div class="cell"><span class="mark"></span><span class="ink">${html}</span></div>`).join('');
        await document.fonts.ready;
        await Promise.all([...document.fonts].filter((f) => f.status === 'loading').map((f) => f.loaded));
        return [...document.querySelectorAll('.cell')].map((c) => {
          const box = c.getBoundingClientRect(), ink = c.querySelector('.ink').getBoundingClientRect();
          return { x: box.x, y: box.y, w: box.width, h: box.height, left: ink.left, right: ink.right, base: c.querySelector('.mark').getBoundingClientRect().bottom };
        });
      }, batch);
      const width = Math.ceil(Math.max(...cells.map((c) => c.w))), height = Math.ceil(cells.at(-1).y + cells.at(-1).h);
      await page.setViewportSize({ width: Math.max(width, 200), height });
      const shot = (await page.screenshot({ type: 'png' })).toString('base64');
      const cut = await page.evaluate(async ([shot, cells, S]) => {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
        return cells.map((c) => {
          const x0 = Math.round(c.x * S), y0 = Math.round(c.y * S), w = Math.round(c.w * S), h = Math.round(c.h * S);
          const canvas = new OffscreenCanvas(w, h), g = canvas.getContext('2d');
          g.drawImage(bitmap, -x0, -y0);
          const d = g.getImageData(0, 0, w, h).data;
          // Vertically, crop to the ink; horizontally, keep the advance width as well, so that spacing survives.
          let top = h, bottom = -1, left = Math.round((c.left - c.x) * S), right = Math.round((c.right - c.x) * S) - 1;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 1] < 245) {
            if (y < top) top = y;
            if (y > bottom) bottom = y;
            if (x < left) left = x;
            if (x > right) right = x;
          }
          if (bottom < 0) return null;
          const W = right - left + 1, H = bottom - top + 1;
          let bytes = '';
          for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) bytes += String.fromCharCode(d[(y * w + x) * 4 + 1]);
          return { W, H, depth: bottom + 1 - (c.base - c.y) * S, bytes: btoa(bytes) };
        });
      }, [shot, cells, SCALE]);
      batch.forEach(([key], i) => {
        const c = cut[i];
        if (!c) return;
        const em = (px) => +((px / (FONT * SCALE)) * MATH_EM).toFixed(3);
        out.set(key, { png: greyPng(Buffer.from(c.bytes, 'base64'), c.W, c.H), width: em(c.W), height: em(c.H), depth: em(c.depth) });
      });
    }
    await context.close();
  };
  await Promise.all([worker(), worker(), worker()]);
  return out;
}
