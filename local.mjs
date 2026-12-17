import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import api from './worker/live.mjs';

const root = await realpath(fileURLToPath(new URL('./dist/client/', import.meta.url)));
const formats = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png',
  '.csv': 'text/csv; charset=utf-8', '.bin': 'application/octet-stream'
};

export function localServer() {
  return createServer(async (req, res) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/api/sati') {
        const response = await api.fetch(new Request(url), {});
        res.writeHead(response.status, Object.fromEntries(response.headers));
        return res.end(Buffer.from(await response.arrayBuffer()));
      }
      const name = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
      const path = await realpath(resolve(root, name));
      if (!path.startsWith(root + sep)) return res.writeHead(404).end();
      const data = await readFile(path);
      res.writeHead(200, {
        'Content-Type': formats[extname(path)] || 'text/plain; charset=utf-8',
        'Content-Length': data.length, 'X-Content-Type-Options': 'nosniff'
      });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const port = Number(process.env.PORT || 4173);
  localServer().listen(port, '127.0.0.1', () => console.log('Atlas zraka · http://127.0.0.1:' + port));
}
