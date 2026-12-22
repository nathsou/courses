/** Static server for a built course, plus KaTeX's stylesheet and fonts under /__katex/. */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2',
};

export async function serve(dist, katex, base = '') {
  const server = createServer((req, res) => {
    let url = normalize(decodeURIComponent(req.url.split('?')[0]));
    if (url === '/__blank') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>');
    let file;
    if (url.startsWith('/__katex/')) file = join(katex, url.slice(9));
    else file = join(dist, base && url.startsWith(base) ? url.slice(base.length) : url);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } };
}
