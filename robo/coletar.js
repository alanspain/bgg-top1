// Robô de coleta: lê acompanhados.json, consulta a API pública de personagens do jogo
// e grava em ./saida/<nome>.json o último perfil completo e o histórico de fotos.
// Roda no GitHub Actions (ver .github/workflows/coleta.yml). Node 18+.
const fs = require('fs');
const path = require('path');

const API = 'https://badgamegangster.com';
const SAIDA = process.argv[2] || 'saida';
const LISTA = process.env.LISTA || path.join(__dirname, '..', 'acompanhados.json');
const MAX_FOTOS = 2000; // ~83 dias de hora em hora

const ATK = ['attack', 'endurance', 'luck', 'toughness'];
function foto(p) {
  const itens = [...(p.grid?.items || []), ...(p.equipped || [])].filter(i => i.active !== false);
  const flat = {}, pct = {}, base = {};
  ATK.forEach(k => { flat[k] = 0; pct[k] = 0; });
  itens.forEach(i => ATK.forEach(k => {
    if (i.type !== 'CONSUMABLE') flat[k] += i.bonus?.[k] || 0;
    pct[k] += i.percent?.[k] || 0;
  }));
  ATK.forEach(k => base[k] = Math.max(0, Math.round((p.attributes?.[k] || 0) / (1 + pct[k] / 100) - flat[k])));
  const s = p.sheet || {};
  return {
    t: new Date().toISOString(), lv: p.level, honor: p.honor, rank: p.rank, cls: p.class,
    a: ATK.map(k => p.attributes?.[k] || 0), b: ATK.map(k => base[k]),
    dmg: s.damage, hp: s.health, crit: +(+s.critical || 0).toFixed(2), res: +(+s.resistance || 0).toFixed(2), hit: s.hitChance,
    dw: p.duels?.won ?? null, dt: p.duels?.total ?? null,
    gear: (p.equipped || []).filter(i => i.place !== 'food').reduce((t, i) => t + ATK.reduce((u, k) => u + (i.bonus?.[k] || 0), 0), 0),
    food: (p.equipped || []).filter(i => i.place === 'food').length,
  };
}
// mudou algo que importa? (evita encher o histórico de fotos iguais)
const chave = f => JSON.stringify([f.lv, f.honor, f.rank, f.a, f.dmg, f.hp, f.dw, f.dt, f.gear, f.food]);

async function main() {
  const nomes = JSON.parse(fs.readFileSync(LISTA, 'utf8')).personagens || [];
  fs.mkdirSync(SAIDA, { recursive: true });
  for (const nome of nomes) {
    const arq = path.join(SAIDA, encodeURIComponent(nome.toLowerCase()) + '.json');
    try {
      const r = await fetch(`${API}/api/player?name=${encodeURIComponent(nome)}`, { headers: { Accept: 'application/json', 'User-Agent': 'bgg-acompanhamento-robo/1.0' } });
      if (!r.ok) { console.log(`${nome}: HTTP ${r.status}`); continue; }
      const p = await r.json();
      const antigo = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, 'utf8')) : { historico: [] };
      const f = foto(p);
      const ult = antigo.historico[antigo.historico.length - 1];
      if (!ult || chave(ult) !== chave(f) || Date.now() - Date.parse(ult.t) > 24 * 3600e3) antigo.historico.push(f);
      const out = { nome: p.name, atualizado: f.t, perfil: p, historico: antigo.historico.slice(-MAX_FOTOS) };
      fs.writeFileSync(arq, JSON.stringify(out));
      console.log(`${nome}: nível ${p.level}, ${out.historico.length} fotos`);
    } catch (e) { console.log(`${nome}: erro ${e.message}`); }
    await new Promise(r => setTimeout(r, 1500)); // educado com o servidor do jogo
  }
}
main();
