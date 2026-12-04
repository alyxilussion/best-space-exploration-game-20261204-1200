// Kestrel Drift local server: static files from game/ on 127.0.0.1.
// Usage: node serve.ts [--port 8080]

import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function requestedPort() {
  const args = process.argv.slice(2);
  const flagIndex = args.indexOf('--port');
  if (flagIndex >= 0 && args[flagIndex + 1]) {
    const value = Number(args[flagIndex + 1]);
    if (Number.isInteger(value) && value > 0 && value < 65536) return value;
  }
  return 8080;
}

function gameRoot() {
  return join(dirname(fileURLToPath(import.meta.url)), 'game');
}

function safeFilePath(root, urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const candidate = resolve(join(root, normalize(relative)));
  if (candidate !== root && !candidate.startsWith(root + '/')) return null;
  return candidate;
}

function main() {
  const root = gameRoot();
  const port = requestedPort();
  const server = createServer((request, response) => {
    const filePath = safeFilePath(root, request.url || '/');
    if (!filePath || !existsSync(filePath) || !statSync(filePath).isFile()) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('not found');
      return;
    }
    const type = MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
    response.end(readFileSync(filePath));
  });
  server.listen(port, '127.0.0.1', () => {
    console.log('Kestrel Drift at http://127.0.0.1:' + port + '/');
  });
}

main();
