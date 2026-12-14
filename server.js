// Servidor de testes: entrega a página e repassa só as duas rotas públicas de personagens
// do jogo (a chamada sai daqui, do servidor, então o CORS do navegador não se aplica).
// Uso: node server.js  (porta em PORT, padrão 5178)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 5178;
const UPSTREAM = 'https://badgamegangster.com';
const ROOT = __dirname;
const ALLOWED = ['/api/player', '/api/players', '/api/ranking']; // nada além disso é repassado
const TTL = 60_000;                              // cache de 60 s para não sobrecarregar o jogo
const cache = new Map();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

async function proxy(url, res) {
  const key = url.pathname + url.search;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < TTL) return send(res, hit.status, hit.body, 'application/json; charset=utf-8', 'HIT');
  try {
    const r = await fetch(UPSTREAM + key, { headers: { Accept: 'application/json', 'User-Agent': 'bgg-acompanhamento-teste/1.0' } });
    const body = await r.text();
    if (r.ok || r.status === 404) cache.set(key, { t: Date.now(), status: r.status, body });
    send(res, r.status, body, 'application/json; charset=utf-8', 'MISS');
  } catch (e) {
    send(res, 502, JSON.stringify({ error: 'upstream', detail: e.message }), 'application/json');
  }
}

function send(res, status, body, type, cacheState) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...(cacheState ? { 'X-Proxy-Cache': cacheState } : {}) });
  res.end(body);
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method !== 'GET') return send(res, 405, 'Método não permitido', 'text/plain');
  if (ALLOWED.includes(url.pathname)) return proxy(url, res);
  if (url.pathname.startsWith('/api/')) return send(res, 404, '{"error":"rota não liberada"}', 'application/json');
  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  if (!file.startsWith(ROOT)) return send(res, 403, 'Proibido', 'text/plain');
  if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
  const base = path.basename(file);
  if (base.startsWith('.') || ['server.js', 'package.json', 'render.yaml'].includes(base)) return send(res, 404, 'Não encontrado', 'text/plain');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Não encontrado', 'text/plain');
    send(res, 200, data, TYPES[path.extname(file)] || 'application/octet-stream');
  });
}).listen(PORT, () => console.log(`Servidor em http://localhost:${PORT}`));
