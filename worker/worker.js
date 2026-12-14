// Intermediário (Cloudflare Worker) do acompanhamento.
//  GET  /api/player?name=  |  /api/players?q=  |  /api/ranking?...  → repassa a API pública do jogo (com CORS)
//  POST /acompanhar  {"name": "..."}  → confere se o personagem existe no jogo e, se for novo,
//       inclui em acompanhados.json com um commit (o robô passa a coletar de hora em hora).
// Segredos/variáveis (wrangler secret / vars): GITHUB_TOKEN (fine-grained, só "Contents: write" neste repo),
// REPO ("alanspain/bgg-top1"), ORIGINS ("https://alanspain.github.io,https://badgamegangster.com").
const GAME = 'https://badgamegangster.com';
const PROXY = ['/api/player', '/api/players', '/api/ranking'];
const MAX_NOMES = 300;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    const allowed = (env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = { 'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0] || '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors } });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    if (req.method === 'GET' && PROXY.includes(url.pathname)) {
      const r = await fetch(GAME + url.pathname + url.search, { headers: { Accept: 'application/json', 'User-Agent': 'bgg-acompanhamento/1.0' }, cf: { cacheTtl: 60, cacheEverything: true } });
      return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60', ...cors } });
    }

    // imagens dos itens e avatares (só pastas de arte do jogo; o jogo bloqueia uso fora do domínio dele)
    if (req.method === 'GET' && /^\/arte\/(items|ava|ui|bg)\/[\w\/.-]+\.(webp|png|svg)$/.test(url.pathname)) {
      const r = await fetch('https://jogar.badgamegangster.com/v/ad9db6b2a0a/art/' + url.pathname.slice(6), { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'image/*' }, cf: { cacheTtl: 86400, cacheEverything: true } });
      if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) return new Response(null, { status: 404 });
      return new Response(r.body, { headers: { 'Content-Type': r.headers.get('content-type'), 'Cache-Control': 'public, max-age=86400', 'Cross-Origin-Resource-Policy': 'cross-origin' } });
    }
    if (req.method === 'POST' && url.pathname === '/acompanhar') {
      if (allowed.length && !allowed.includes(origin)) return json({ ok: false, erro: 'origem' }, 403);
      let name = '';
      try { name = String((await req.json()).name || '').trim(); } catch { }
      if (!/^[\p{L}\p{N}_.\- ]{2,32}$/u.test(name)) return json({ ok: false, erro: 'nome' }, 400);
      // só entra quem existe no jogo (nome oficial, com maiúsculas corretas)
      let p = await fetch(`${GAME}/api/player?name=${encodeURIComponent(name)}`, { headers: { Accept: 'application/json' } });
      if (p.status === 404) {
        const l = await fetch(`${GAME}/api/players?q=${encodeURIComponent(name)}`).then(r => r.json()).catch(() => ({}));
        const c = (l.players || [])[0]; if (!c) return json({ ok: false, erro: 'nao_existe' }, 404);
        name = c.name;
      } else if (p.ok) name = (await p.json()).name; else return json({ ok: false, erro: 'jogo_indisponivel' }, 502);

      const gh = (path, init = {}) => fetch(`https://api.github.com/repos/${env.REPO}/${path}`, { ...init, headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'bgg-acompanhamento', ...(init.headers || {}) } });
      for (let tent = 0; tent < 3; tent++) {
        const f = await gh('contents/acompanhados.json?ref=main'); if (!f.ok) return json({ ok: false, erro: 'github' }, 502);
        const meta = await f.json(), dados = JSON.parse(decodeURIComponent(escape(atob(meta.content.replace(/\n/g, ''))))), lista = dados.personagens || [];
        if (lista.some(n => n.toLowerCase() === name.toLowerCase())) return json({ ok: true, nome: name, novo: false });
        if (lista.length >= MAX_NOMES) return json({ ok: false, erro: 'lista_cheia' }, 429);
        dados.personagens = [...lista, name];
        const body = btoa(unescape(encodeURIComponent(JSON.stringify(dados, null, 2) + '\n')));
        const put = await gh('contents/acompanhados.json', { method: 'PUT', body: JSON.stringify({ message: `Acompanha ${name}`, content: body, sha: meta.sha, branch: 'main' }) });
        if (put.ok) return json({ ok: true, nome: name, novo: true });
        if (put.status !== 409) return json({ ok: false, erro: 'github_' + put.status }, 502); // 409 = outro commit no meio; tenta de novo
      }
      return json({ ok: false, erro: 'conflito' }, 409);
    }
    return json({ ok: false, erro: 'rota' }, 404);
  },
};
