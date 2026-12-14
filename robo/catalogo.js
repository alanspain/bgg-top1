// Gera itens.json a partir do catálogo público da wiki do jogo.
// Uso: node robo/catalogo.js [saida.json]
// Não executa código da wiki: só lê os blocos de dados (JSON e literais simples).
const fs = require('fs');
const WIKI = 'https://badgamegangster.com/wiki/pt/';
const UA = { 'User-Agent': 'bgg-acompanhamento-robo/1.0' };

const literal = s => JSON.parse(s.replace(/!0\b/g, 'true').replace(/!1\b/g, 'false').replace(/([{,])([A-Za-z_]\w*):/g, '$1"$2":').replace(/:\.(\d)/g, ':0.$1').replace(/:-\.(\d)/g, ':-0.$1').replace(/\[\.(\d)/g, '[0.$1').replace(/,\.(\d)/g, ',0.$1'));
function blocos(src) {
  const out = [], re = /JSON\.parse\((['`])/g; let m;
  while ((m = re.exec(src))) {
    const q = m[1]; let i = m.index + m[0].length, s = '';
    while (i < src.length) { const c = src[i]; if (c === '\\') { s += src[i] + src[i + 1]; i += 2; continue; } if (c === q) break; s += c; i++; }
    try { out.push(JSON.parse(s.replace(/\\(["'`\\])/g, '$1').replace(/\\n/g, '\n'))); } catch { }
  }
  return out;
}
(async () => {
  const html = await (await fetch(WIKI, { headers: UA })).text();
  const cat = html.match(/\/wiki\/assets\/catalog-[\w-]+\.js/)?.[0]; if (!cat) throw new Error('catálogo não encontrado');
  const src = await (await fetch('https://badgamegangster.com' + cat, { headers: UA })).text();
  const b = blocos(src), lista = sub => b.find(x => Array.isArray(x) && typeof x[0]?.id === 'string' && x.some(y => y.sub === sub));
  const arr = (re) => literal(src.match(re)[1]);
  const pt = b.find(x => x?.pt?.MafiaAvatarScreen_itemEffect_1)?.pt || {};
  const efeitos = {}; Object.entries(pt).forEach(([k, v]) => { const m = k.match(/itemEffect_(\d+)$/); if (m) efeitos[m[1]] = v.replace(/​/g, ''); });
  const classes = [...src.matchAll(/\{id:(\d),code:"(\w+)",name:\{pt:"([^"]+)"[^}]*\},lifeFactor:([\d.]+),dodge:([\d.]+),defensePct:(\d+),weaponPerLevel:([\d.]+),weaponBase:([\d.]+),spread:\[([\d.,]+)\]\}/g)]
    .map(m => ({ id: +m[1], code: m[2], nome: m[3], vida: +m[4], esquiva: +m[5], defesa: +m[6], porNivel: +m[7], base: +m[8], spread: m[9].split(',').map(Number) }));
  const kinds = b.find(x => Array.isArray(x) && x[0]?.kind && x[0]?.subtype);
  const slots = b.find(x => Array.isArray(x) && x[0]?.slot && x[0]?.looks);
  const nome = o => o?.pt ?? o;
  const item = x => ({ id: x.id, nome: nome(x.name), cat: nome(x.category), sub: x.sub, tier: x.tier, q: x.quality, nv: x.level, classe: x.class, cash: x.cash, gold: x.gold, venda: x.sell, pacote: x.pack, loja: x.buyable, w: x.w, h: x.h, dur: x.duration, rounds: x.rounds, attr: ['attack', 'endurance', 'luck', 'toughness'].map(k => x[k] || 0), pct: ['attackPct', 'endurancePct', 'luckPct', 'toughnessPct'].map(k => x[k] || 0), dmg: x.dmgMin != null ? [x.dmgMin, x.dmgMax] : undefined, fx: x.fx, pic: x.pic });
  const out = {
    gerado: new Date().toISOString(), fonte: WIKI,
    passos: arr(/,W2=(\{[^}]*\})/),
    tiersEquip: arr(/Z2=(\[\{code:"cash"[^\]]*\])/),
    tiersArma: arr(/nl=(\[\{code:"cash"[^\]]*\])/),
    classes, efeitos,
    armas: kinds.map(k => ({ kind: k.kind, sub: k.subtype, nome: nome(k.name), w: k.w, h: k.h, vs: k.vs, fx: k.fx })),
    espacos: slots.map(s => ({ slot: s.slot, nome: nome(s.name), visuais: s.looks.map(l => ({ id: l.id, de: l.from, nome: nome(l.name), pic: l.pics[0] })) })),
    itens: [lista('HEALING'), lista('SKILL'), b.find(x => Array.isArray(x) && x[0]?.sub === 'ACCESSORY' && x.every(y => y.sub === 'ACCESSORY')), b.find(x => Array.isArray(x) && String(x[0]?.id).startsWith('event_'))].filter(Boolean).flat().map(item),
  };
  if (!out.classes.length || !out.itens.length) throw new Error('formato da wiki mudou');
  fs.writeFileSync(process.argv[2] || 'itens.json', JSON.stringify(out));
  console.log(`itens.json: ${out.itens.length} itens, ${out.armas.length} tipos de arma, ${out.espacos.length} espaços, ${Object.keys(efeitos).length} efeitos`);
})().catch(e => { console.error(e.message); process.exit(1); });
