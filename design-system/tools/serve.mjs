// A small static server with byte ranges (audio seeks need them). node serve.mjs <dir> <port>
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { pipeline } from 'node:stream';
import { pathToFileURL } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf' };
export function serve(dir, port) {
  const root = resolve(dir);
  const server = http.createServer((req, res) => {
    let file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root)) return res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) return res.writeHead(404).end('not found');
    const size = statSync(file).size;
    const head = { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range ?? '');
    if (!range) { res.writeHead(200, { ...head, 'Content-Length': size }); return pipeline(createReadStream(file), res, () => {}); }
    const [start, end] = [Number(range[1]), range[2] ? Math.min(Number(range[2]), size - 1) : size - 1];
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    pipeline(createReadStream(file, { start, end }), res, () => {}); // a browser that leaves mid-file closes it
  });
  return new Promise((done) => server.listen(port, '127.0.0.1', () => done(server)));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [dir = 'storybook-static', port = '6007'] = process.argv.slice(2);
  await serve(dir, Number(port));
  console.log(`${dir} on http://127.0.0.1:${port}/`);
}
