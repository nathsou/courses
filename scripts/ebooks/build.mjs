/**
 * Export courses as EPUB, for e-readers such as the Kindle Scribe.
 *
 *   node scripts/ebooks/build.mjs                       all supported courses
 *   node scripts/ebooks/build.mjs primes astrophysics   some of them
 *   … --chapter gauss                                   only chapters whose address contains "gauss" (for testing)
 *
 * Reads each course's built site (courses/<name>/dist, so build it first) in Chromium through Playwright
 * and writes dist/ebooks/<name>.epub. See README.md in this directory.
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COURSES } from './courses.mjs';
import { serve } from './server.mjs';
import { mathKey, renderMath } from './math.mjs';
import { zip } from './files.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..'), out = join(root, 'dist/ebooks');
const args = process.argv.slice(2), at = args.indexOf('--chapter');
const only = at >= 0 ? args.splice(at, 2)[1] : '';
const names = args.length ? args : Object.keys(COURSES);
for (const n of names) if (!COURSES[n]) throw new Error(`Unknown course "${n}". Available: ${Object.keys(COURSES).join(', ')}`);

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  throw new Error('Playwright is needed: npm install --no-save playwright && npx playwright install chromium');
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The expected answers of a chapter's typed-answer exercises: the page only knows how to check them. */
function typedAnswers(name, path) {
  const slug = path.split('/').filter(Boolean).at(-1), content = join(root, 'courses', name, 'content');
  if (!existsSync(content)) return [];
  for (const kind of ['chapters', 'appendices', 'parts']) {
    const dir = existsSync(join(content, kind)) && readdirSync(join(content, kind)).find((d) => d.replace(/^[^-]+-/, '') === slug);
    if (!dir) continue;
    const folder = join(content, kind, dir), md = readdirSync(folder).filter((f) => f.endsWith('.md')).map((f) => readFileSync(join(folder, f), 'utf8')).join('\n');
    return [...md.matchAll(/^```(?:numeric|construct)\n([\s\S]*?)^```/gm)].map((m) => /^answer:\s*['"]?(.*?)['"]?\s*$/m.exec(m[1])?.[1] ?? '');
  }
  return [];
}

/** Code given to components as template literals in MDX (the compiler course). */
function codeSnippets(dir) {
  const content = join(dir, 'src/content');
  if (!existsSync(content)) return [];
  return readdirSync(content, { recursive: true }).filter((f) => f.endsWith('.mdx'))
    .flatMap((f) => [...readFileSync(join(content, f), 'utf8').matchAll(/code=\{`([\s\S]*?)`\}/g)].map((m) => m[1].replace(/\\(.)/g, '$1')));
}

async function buildCourse(browser, name) {
  const course = COURSES[name], dir = join(root, 'courses', name), warnings = [];
  if (!existsSync(join(dir, 'dist'))) throw new Error(`Build the course first: npm run build --prefix courses/${name}`);
  // The stylesheet must match the KaTeX that made the page: rehype-katex may bring its own version.
  const katex = [join(dir, 'node_modules/rehype-katex/node_modules/katex/dist'), join(dir, 'node_modules/katex/dist')].find(existsSync);
  const snippets = codeSnippets(dir);
  const server = await serve(join(dir, 'dist'), katex, course.base);
  const open = async (from = browser) => {
    const page = await (await from.newContext({ viewport: { width: course.width ?? 1100, height: 1200 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce' })).newPage();
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        if (kind === 'webgpu') this.dataset.gpu = '1';
        return original.call(this, kind, ...rest);
      };
      // `freeze(true)` holds the animations, so that a heavy simulation leaves time for its screenshot.
      const next = window.requestAnimationFrame.bind(window), parked = [];
      let frozen = false;
      window.requestAnimationFrame = (f) => next((t) => (frozen ? void parked.push(f) : f(t)));
      window.freeze = (on) => { frozen = on; if (!on) parked.splice(0).forEach((f) => next(f)); };
    });
    return page;
  };

  // The reading order, from the site's sidebar.
  const first = await open();
  await first.goto(server.origin + course.start);
  await first.waitForSelector(`${course.sidebar} a`, { state: 'attached' });
  const contents = await first.evaluate((sel) => {
    const items = [];
    let part = '';
    for (const e of document.querySelectorAll(`${sel} h2, ${sel} .part, ${sel} .toc-part, ${sel} a`)) {
      const t = (x) => x.textContent.replace(/\s+/g, ' ').trim();
      if (e.matches('h2')) { const p = e.querySelector('.part'); part = p ? `${t(p)} · ${t(e).slice(t(p).length).trim()}` : t(e); }
      else if (e.matches('a')) {
        const n = e.querySelector('.n, .num');
        if (n) items.push({ part, url: e.href, number: t(n), name: t(e).slice(t(n).length).trim() });
      } else if (!e.closest('h2')) part = t(e);
    }
    return items;
  }, course.sidebar);
  await first.context().close();
  const chapters = contents.filter((c) => c.url.includes(only)).map((c, i) => ({ ...c, file: `c${String(i + 1).padStart(2, '0')}.xhtml` }));

  const files = new Map(), stored = new Map(); // archive path → bytes; content hash → archive path
  const store = (bytes, ext) => {
    const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 12);
    if (!stored.has(hash)) { stored.set(hash, `img/${hash}.${ext}`); files.set(`img/${hash}.${ext}`, bytes); }
    return stored.get(hash);
  };

  const warnFor = (c) => (m) => warnings.push(`${c.number} ${c.name}: ${m}`);
  const visit = async (c, from) => {
    const page = await open(from);
    await page.goto(c.url);
    await page.waitForSelector(course.ready);
    await page.waitForTimeout(course.settle ?? 700);
    await page.addScriptTag({ path: join(here, 'extract.js') });
    const notes = await page.evaluate((a) => ebook.prepare(...a), [typedAnswers(name, new URL(c.url).pathname), snippets]);
    return { page, notes, count: await page.evaluate(() => ebook.figures()) };
  };

  const queue = [...chapters], later = []; // figures for the second pass
  const worker = async () => {
    for (let c; (c = queue.shift()); ) {
      const warn = warnFor(c), { page, notes, count } = await visit(c, browser), stills = [];
      notes.forEach(warn);
      for (let i = 0; i < count; i++) {
        const still = await photograph(page, i, warn);
        if (still?.retry) later.push({ c, i, gpu: still.retry === 'gpu' });
        stills.push(still?.bytes ? still : null);
      }
      const { html, formulas, images, title } = await page.evaluate((s) => ebook.extract(s), course.root);
      const pictures = [];
      for (const src of images) {
        const jpg = await page.evaluate(async (src) => {
          const b = await createImageBitmap(await (await fetch(src)).blob()), k = Math.min(1, 1500 / Math.max(b.width, b.height));
          const canvas = new OffscreenCanvas(Math.round(b.width * k), Math.round(b.height * k)), g = canvas.getContext('2d');
          g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(b, 0, 0, canvas.width, canvas.height);
          const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })).arrayBuffer());
          let s = ''; for (const x of bytes) s += String.fromCharCode(x);
          return btoa(s);
        }, src).catch(() => null);
        if (!jpg) warn(`image not found: ${src}`);
        pictures.push(jpg && store(Buffer.from(jpg, 'base64'), 'jpg'));
      }
      Object.assign(c, { html, formulas, title, stills: stills.map((s) => s && store(s.bytes, s.ext)), pictures });
      await page.context().close();
      process.stdout.write('.');
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);

  // WebGPU figures, and those a busy machine was too slow for, one at a time.
  for (const { c, i, gpu } of later) {
    const { page } = await visit(c, gpu ? await gpuBrowser() : browser);
    const still = await photograph(page, i, warnFor(c), gpu);
    if (still?.bytes) c.stills[i] = store(still.bytes, still.ext);
    else if (still) warnFor(c)(`figure ${i} left out: ${still.why ?? still.retry}`);
    await page.context().close();
    process.stdout.write('+');
  }

  // Formulas, drawn once each.
  const wanted = new Map();
  for (const c of chapters) c.keys = c.formulas.map((h) => { const k = mathKey(h); wanted.set(k, h); return k; });
  const drawn = await renderMath(browser, server.origin, wanted);
  for (const [k, m] of drawn) files.set(`img/m${k}.png`, m.png);

  // Links between chapters become links between files.
  const address = (url) => { const u = new URL(url); return u.pathname.replace(/\/$/, '') + (u.hash.startsWith('#/') ? u.hash : ''); };
  const byAddress = new Map(chapters.map((c) => [address(c.url), c]));
  for (const c of chapters) c.ids = new Set([...c.html.matchAll(/ id="([^"]*)"/g)].map((m) => m[1]));
  for (const c of chapters) {
    c.html = c.html
      .replace(/<img class="m" data-m="(\d+)"( data-block="1")?/g, (_, i, isBlock) => {
        const k = c.keys[+i], m = drawn.get(k);
        if (!m) { warnings.push(`${c.number} ${c.name}: empty formula`); return `<img src="img/blank.png"`; }
        return `<img class="m" src="img/m${k}.png" style="width:${m.width}em;${isBlock ? '' : `height:${m.height}em;vertical-align:${-m.depth}em`}"`;
      })
      .replace(/<img data-still="(\d+)"([^>]*)\/>/g, (_, i, rest) => (c.stills[+i] ? `<img src="${c.stills[+i]}"${rest}/>` : ''))
      .replace(/<img data-src="(\d+)"([^>]*)\/>/g, (_, i, rest) => (c.pictures[+i] ? `<img src="${c.pictures[+i]}"${rest}/>` : ''))
      .replace(/<a href="([^"#]*)(#[^"]*)?">([\s\S]*?)<\/a>/g, (all, path, hash = '', inner) => {
        if (!path) return all;
        const url = new URL((path + hash).replace(/&amp;/g, '&'));
        if (url.origin !== server.origin) return /^(https?|mailto):$/.test(url.protocol) ? all : inner;
        const target = byAddress.get(address(url)) ?? (url.hash && !url.hash.startsWith('#/') && address(url) === address(c.url).split('#')[0] ? c : null);
        if (!target) return inner;
        const id = url.hash.startsWith('#/') ? '' : decodeURIComponent(url.hash.slice(1));
        if (id && !target.ids.has(id)) return target === c ? inner : `<a href="${target.file}">${inner}</a>`;
        return `<a href="${target === c ? '' : target.file}${id ? `#${id}` : ''}">${inner}</a>`;
      })
      .replace(/<figure class="pic"><\/figure>/g, '');
  }
  server.close();
  const book = await assemble(browser, course, name, chapters, files, katex);
  mkdirSync(out, { recursive: true });
  const target = join(out, `${name}${only ? `-${only}` : ''}.epub`);
  writeFileSync(target, book);
  console.log(`\n${target}: ${chapters.length} chapters, ${drawn.size} formulas, ${stored.size} pictures, ${(book.length / 1e6).toFixed(1)} MB`);
  warnings.forEach((w) => console.log(`  warning: ${w}`));
}

/** Screenshot of one figure; null when there is nothing to see, `retry` when it takes another browser or a second try. */
async function photograph(page, i, warn, inGpuBrowser = false) {
  const el = page.locator(`[data-still="${i}"]`).first();
  try {
    await el.scrollIntoViewIfNeeded({ timeout: 5000 });
    // Simulations load when they come into view, and need a moment before there is something to show.
    const sim = await el.evaluate((e) => e.matches('.sim-host'));
    if (sim) {
      await page.waitForFunction((i) => !document.querySelector(`[data-still="${i}"] .sim-loading`), i, { timeout: 15000 });
      await page.waitForTimeout(1800);
      if (!inGpuBrowser && (await el.locator('canvas[data-gpu]').count())) return { retry: 'gpu' };
    } else if (await page.evaluate((i) => ebook.run(i), i)) {
      // Wait for the result: until the figure has not changed for a second and a half, at most 25 s.
      let before = '', same = 0;
      for (let k = 0; k < 50 && same < 3; k++) {
        await page.waitForTimeout(500);
        const now = await el.evaluate((e) => e.innerHTML);
        same = now === before ? same + 1 : 0;
        before = now;
      }
    }
    const box = await el.evaluate((e) => {
      e.querySelectorAll('.panel, .code-note').forEach((p) => (p.style.display = 'none'));
      if (e.matches('figure')) e.querySelectorAll(':scope > figcaption').forEach((p) => (p.style.display = 'none'));
      e.style.minHeight = '0';
      const r = e.getBoundingClientRect();
      return { w: r.width, h: r.height };
    });
    if (box.h < 24) return null;
    // Playwright enlarges the window for a figure that does not fit, which would clear a canvas; do it first.
    if (box.h > page.viewportSize().height) await page.setViewportSize({ width: page.viewportSize().width, height: Math.ceil(box.h) + 20 });
    await page.waitForTimeout(sim ? 500 : 150); // hiding the controls may resize the canvas, which then draws again
    await page.evaluate(() => freeze(true));
    const png = await el.screenshot({ type: 'png', animations: 'disabled', timeout: inGpuBrowser ? 60000 : 15000 });
    // Mostly one colour, edge to edge: an empty canvas.
    const busy = await page.evaluate(async (b64) => {
      const b = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()), c = new OffscreenCanvas(160, 160), g = c.getContext('2d');
      g.drawImage(b, 0, 0, 160, 160);
      const d = g.getImageData(0, 0, 160, 160).data, count = new Map();
      for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3); count.set(k, (count.get(k) ?? 0) + 1); }
      return 1 - Math.max(...count.values()) / (160 * 160);
    }, png.toString('base64'));
    if (busy < 0.012) { warn(`figure ${i} is blank, left out`); return null; }
    if (png.length < 300_000) return { bytes: png, ext: 'png' };
    return { bytes: await el.screenshot({ type: 'jpeg', quality: 85, animations: 'disabled' }), ext: 'jpg' };
  } catch (e) {
    return { retry: 'slow', why: String(e.message).split('\n')[0] };
  } finally {
    await page.evaluate(() => freeze(false));
  }
}

async function cover(browser, course) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1600 } });
  await page.setContent(`<style>
    body{margin:0;height:1600px;box-sizing:border-box;padding:150px 110px;display:flex;flex-direction:column;background:#fff;color:#000;font-family:'Liberation Serif',Georgia,serif;border:26px solid #000}
    small{font:600 30px 'Liberation Sans',Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase}
    h1{font-size:148px;line-height:1.04;margin:210px 0 60px;font-weight:600}p{font-size:52px;line-height:1.3;margin:0}</style>
    <small>${esc(course.subject)}</small><h1>${esc(course.title)}</h1><p>${esc(course.subtitle)}</p>`);
  const png = await page.screenshot({ type: 'jpeg', quality: 90 });
  await page.close();
  return png;
}

async function assemble(browser, course, name, chapters, files, katex) {
  const doc = (title, body, extra = '') => `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en"><head><meta charset="utf-8"/><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body${extra}>${body}</body></html>\n`;
  files.set('style.css', readFileSync(join(here, 'style.css')));
  files.set('cover.jpg', await cover(browser, course));
  for (const f of ['KaTeX_Math-Italic.ttf', 'KaTeX_Main-Regular.ttf']) files.set(`fonts/${f}`, readFileSync(join(katex, 'fonts', f)));
  files.set('title.xhtml', doc(course.title, `<div class="part"><h1>${esc(course.title)}</h1><p>${esc(course.subtitle)}</p></div>`));

  // Contents: parts › chapters › sections. A part opens with its first chapter's file.
  const spine = ['title.xhtml'], parts = [];
  for (const c of chapters) {
    if (parts.at(-1)?.name !== c.part) parts.push({ name: c.part, chapters: [] });
    parts.at(-1).chapters.push(c);
    c.heading = `${/^[\dA-Z]+$/.test(c.number) ? `${c.number}. ` : ''}${c.title || c.name}`;
    c.sections = [...c.html.matchAll(/<h2 id="([^"]*)">([\s\S]*?)<\/h2>/g)].map((m) => ({ id: m[1], name: m[2].replace(/<img[^>]*?alt="([^"]*)"[^>]*>/g, '$1').replace(/<[^>]+>/g, '') }));
    files.set(c.file, doc(c.heading, c.html));
    spine.push(c.file);
  }
  const tree = parts.map((p) => ({ href: p.chapters[0]?.file, name: p.name, kids: p.chapters.map((c) => ({ href: c.file, name: esc(c.heading), kids: c.sections.map((s) => ({ href: `${c.file}#${s.id}`, name: s.name })) })) }));
  const list = (nodes) => `<ol>${nodes.map((n) => `<li><a href="${n.href}">${n.name.trim() || '…'}</a>${n.kids?.length ? list(n.kids) : ''}</li>`).join('')}</ol>`;
  for (const p of tree) p.name = esc(p.name);
  files.set('nav.xhtml', doc('Contents', `<nav epub:type="toc" id="toc"><h1>Contents</h1>${list(tree.map((p) => ({ ...p, kids: p.kids.map(({ href, name }) => ({ href, name })) })))}</nav>`));
  let serial = 0;
  const order = new Map(); // entries for the same place share their number
  const points = (nodes) => nodes.map((n) => { if (!order.has(n.href)) order.set(n.href, order.size + 1); return `<navPoint id="n${++serial}" playOrder="${order.get(n.href)}"><navLabel><text>${n.name.trim() || '…'}</text></navLabel><content src="${n.href}"/>${n.kids ? points(n.kids) : ''}</navPoint>`; }).join('');
  const id = `urn:interactive-courses:${name}`;
  files.set('toc.ncx', `<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${esc(course.title)}</text></docTitle><navMap>${points(tree)}</navMap></ncx>\n`);

  const types = { xhtml: 'application/xhtml+xml', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', ttf: 'font/ttf', ncx: 'application/x-dtbncx+xml' };
  const manifest = [...files.keys()].map((f, i) => `<item id="${f === 'toc.ncx' ? 'ncx' : f === 'cover.jpg' ? 'cover' : `f${i}`}" href="${f}" media-type="${types[f.split('.').at(-1)]}"${f === 'nav.xhtml' ? ' properties="nav"' : f === 'cover.jpg' ? ' properties="cover-image"' : ''}/>`);
  const ids = new Map([...files.keys()].map((f, i) => [f, `f${i}`]));
  const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="en"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${id}</dc:identifier><dc:title>${esc(course.title)}: ${esc(course.subtitle)}</dc:title><dc:language>en</dc:language><dc:creator>Interactive courses</dc:creator><dc:subject>${esc(course.subject)}</dc:subject><meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+/, '')}</meta><meta name="cover" content="cover"/></metadata><manifest>${manifest.join('')}</manifest><spine toc="ncx">${[spine[0], 'nav.xhtml', ...spine.slice(1)].map((f) => `<itemref idref="${ids.get(f)}"/>`).join('')}</spine></package>\n`;
  const container = '<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>\n';
  return zip([['mimetype', 'application/epub+zip'], ['META-INF/container.xml', container], ['OEBPS/content.opf', opf], ...[...files].map(([f, b]) => [`OEBPS/${f}`, b])]);
}

const WEBGPU = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch({ args: WEBGPU });
// Only the full Chromium shows what a WebGPU canvas holds. It is slow without a graphics card, so it draws just those figures.
let gpu = null, starting = null;
async function gpuBrowser() {
  gpu = await (starting ??= chromium.launch({ channel: 'chromium', args: [...WEBGPU, '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader'] }));
  return gpu;
}
try {
  for (const name of names) await buildCourse(browser, name);
} finally {
  await browser.close();
  await gpu?.close();
}
