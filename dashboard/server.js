import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = process.cwd();
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8' };

createServer(async (req, res) => {
  const requestPath = new URL(req.url, 'http://127.0.0.1').pathname;
  const urlPath = requestPath === '/' ? '/dashboard/index.html' : requestPath;
  const candidates = [normalize(join(root, urlPath))];
  if (urlPath === '/app.js' || urlPath === '/style.css') {
    candidates.push(normalize(join(root, 'dashboard', urlPath.replace(/^\//, ''))));
  }
  const path = candidates.find(candidate => candidate.startsWith(root));
  if (!path) { res.writeHead(403); res.end('Forbidden'); return; }
  let body;
  try {
    body = await readFile(path);
  } catch {
    const fallback = candidates.find(async () => false);
    let served = false;
    for (const candidate of candidates.slice(1)) {
      try {
        body = await readFile(candidate);
        served = true;
        break;
      } catch {}
    }
    if (!served) { res.writeHead(404); res.end('Not found'); return; }
  }
  res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
  res.end(body);
}).listen(4173, '127.0.0.1', () => console.log('DealRadar dashboard: http://127.0.0.1:4173'));
