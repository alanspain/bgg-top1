// ===================================================================
// Acompanhamento do personagem • BadGameGangster
// Evolução, estimativas e sugestões com base no histórico e na referência.
// Regras: guia "Projeto Top 1" + wiki oficial (consultada em 14/12/2026).
// ===================================================================

// ---------- regras do jogo ----------
const CLS = {
  1: { n: 'Atacador', cor: 'var(--c-bully)', ico: '🛡️', vida: 4.4, prot: 50, esq: 9.1, fraco: 'espingarda sniper', forte: 'espingarda', teste: '+2 Força e +1 Físico', mudar: 'Se aumentar Força não reduz os turnos, compare Físico ou Sorte.', comida: 'Macarrão (+Força)' },
  2: { n: 'Tático', cor: 'var(--c-tactician)', ico: '💥', vida: 2, prot: 10, esq: 7.1, fraco: 'espingarda', forte: 'fuzil de assalto', teste: '+2 Físico e +1 Força', mudar: 'Se já aguenta a luta e falta pouco para vencer, inverta a divisão.', comida: 'Café (+Físico)' },
  3: { n: 'Vilão', cor: 'var(--c-rogue)', ico: '⚖️', vida: 3.85, prot: 25, esq: 10.1, fraco: 'fuzil de assalto', forte: 'espingarda sniper', teste: '+1 Força e +1 Físico; o 3º no que mais ajuda', mudar: 'Falta sobreviver: Físico. Falta encerrar antes: Força.', comida: 'Barra energética (+12% em tudo)' },
};
const ARMA_VS = { SHOTGUN: [2, 1], RIFLE: [3, 2], SNIPER: [1, 3] }; // [forte contra, fraco contra] por id de classe
const GRID = [['4×4', 1], ['5×4', 1], ['6×4', 4], ['6×5', 7], ['7×5', 11], ['8×5', 16], ['8×6', 22], ['9×6', 29], ['10×6', 37], ['10×7', 46], ['11×7', 56], ['12×7', 67], ['12×8', 79]];
const PONTO = 1500; // $ por ponto de atributo
const ATK = ['attack', 'endurance', 'luck', 'toughness'], AL = ['Força', 'Físico', 'Sorte', 'Tenacidade'];
const QUAL = { COMMON: ['Comum', '--t-cash', 0], UNCOMMON: ['Ouro', '--t-gold', 1], RARE: ['Ouro', '--t-gold', 2], EPIC: ['Épico', '--t-epic', 4], LEGENDARY: ['Lendário', '--t-leg', 6], UNIQUE: ['Único', '--t-uni', 7] };
const SLOT = { VEHICLE: 'Veículo', HOUSE: 'Casa', PET: 'Animal', LUXURY: 'Luxo', BODYGUARD: 'Guarda-costas', ACCESSORY: 'Ferramenta', TATTOO: 'Tatuagem', LUCKY_CHARM: 'Amuleto' };
const SUB = { PISTOL: 'Pistola', SMG: 'Submetralhadora', SHOTGUN: 'Espingarda', RIFLE: 'Fuzil de assalto', SNIPER: 'Espingarda sniper', SURPRISE: 'Início da luta', AMMUNITION: 'Munição', FOOD: 'Comida', SKILL: 'Habilidade', ACCESSORY: 'Acessório' };

// ---------- utilidades ----------
const $ = id => document.getElementById(id);
const fmt = (n, d = 0) => n == null || isNaN(n) ? '—' : (+n).toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });
const sgn = (n, d = 0) => n == null || isNaN(n) ? '' : (n > 0 ? '+' : '') + fmt(n, d);
const pc = v => (v > 0 ? '+' : '') + fmt(v * 100) + '%';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const key = n => String(n || '').toLowerCase();
const DAY = 864e5;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); setTimeout(() => e.classList.remove('on'), 2200); }
function anim(el, to, d) { const s = performance.now(); const f = t => { const p = Math.min(1, (t - s) / 700); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)), d); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function kpis(id, arr) {
  $(id).innerHTML = arr.map((k, i) => `<div class="kpi" style="animation:in .5s ${i * .05}s both"><small>${k[0]}</small><b data-v="${typeof k[1] == 'number' ? k[1] : ''}" data-d="${k[3] || 0}">${typeof k[1] == 'number' ? '0' : k[1]}</b><i>${k[2] || ''}</i></div>`).join('');
  $(id).querySelectorAll('b[data-v]').forEach(b => { if (b.dataset.v !== '') anim(b, +b.dataset.v, +b.dataset.d); });
}
const pill = (v, good = 1, d = 0, suf = '') => v == null || isNaN(v) || v === 0 ? '' : `<span class="pill ${(v > 0) == (good > 0) ? 'up' : 'dn'}">${sgn(v, d)}${suf}</span>`;
const qTag = q => { const x = QUAL[q] || [q, '--t-cash']; return `<span class="pill" style="background:var(${x[1]});color:#fff">${x[0]}</span>`; };

// ---------- estado ----------
let S = JSON.parse(localStorage.getItem('bggAcomp') || '{}');
const traduz = p => { if (p && window.PT) [...(p.grid?.items || []), ...(p.equipped || [])].forEach(i => { const n = PT[i.nameKey]; if (n && !i.nomeEN) { i.nomeEN = i.name; i.name = n; } }); return p; };
S.snaps = S.snaps || {}; S.prof = S.prof || {}; S.reg = S.reg || []; S.me = S.me || {}; S.ref = S.ref || {}; Object.values(S.prof).forEach(traduz);
const save = () => localStorage.setItem('bggAcomp', JSON.stringify(S));

// ---------- fontes de dados (automáticas, em ordem) ----------
// 1) mesma origem: site do jogo ou server.js;  2) API direta (se o jogo liberar CORS);
// 3) branch "dados" do repositório, preenchida pelo robô de hora em hora.
const ON_GAME = location.hostname.endsWith('badgamegangster.com');
const ON_PAGES = location.hostname.endsWith('github.io');
const REPO = ON_PAGES ? `${location.hostname.split('.')[0]}/${location.pathname.split('/')[1]}` : 'alanspain/bgg-top1';
const RAW = `https://raw.githubusercontent.com/${REPO}/dados/`;
// Endereço do intermediário (pasta worker/). Ele repassa a API do jogo e inclui nomes novos no robô com commit.
const RELAY = 'https://bgg-top1.alanspain.workers.dev';
const getJSON = async u => { const r = await fetch(u, { headers: { Accept: 'application/json' }, cache: 'no-store' }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status }); return r.json(); };
async function api(path) {
  const bases = [...(ON_PAGES ? [] : ['']), ...(RELAY ? [RELAY] : []), 'https://badgamegangster.com'];
  let err; for (const b of bases) { try { return await getJSON(b + path); } catch (e) { err = e; if (e.status === 404) throw e; } }
  throw err;
}
async function load(name) {
  const out = { p: null, hist: [], src: [] };
  try { out.p = await api('/api/player?name=' + encodeURIComponent(name)); out.src.push('API do jogo'); }
  catch (e) { if (e.status === 404) { const l = await api('/api/players?q=' + encodeURIComponent(name)).catch(() => null); const c = l?.players?.[0]; if (c) { out.p = await api('/api/player?name=' + encodeURIComponent(c.name)); out.src.push('API do jogo'); } } }
  try { const d = await getJSON(RAW + encodeURIComponent(key(out.p?.name || name)) + '.json?t=' + Date.now()); out.hist = d.historico || []; if (!out.p) { out.p = d.perfil; out.src.push('robô (' + new Date(d.atualizado).toLocaleString('pt-BR') + ')'); } else out.src.push('histórico do robô'); } catch { }
  traduz(out.p);
  return out;
}

// ---------- foto da ficha (igual ao robô) ----------
function foto(p) {
  const itens = [...(p.grid?.items || []), ...(p.equipped || [])].filter(i => i.active !== false);
  const flat = {}, pct = {};
  ATK.forEach(k => { flat[k] = 0; pct[k] = 0; });
  itens.forEach(i => ATK.forEach(k => { if (i.type !== 'CONSUMABLE') flat[k] += i.bonus?.[k] || 0; pct[k] += i.percent?.[k] || 0; }));
  const s = p.sheet || {};
  return {
    t: new Date().toISOString(), lv: p.level, honor: p.honor, rank: p.rank, cls: p.class,
    a: ATK.map(k => p.attributes?.[k] || 0), b: ATK.map(k => Math.max(0, Math.round((p.attributes?.[k] || 0) / (1 + pct[k] / 100) - flat[k]))),
    dmg: s.damage, hp: s.health, crit: +(+s.critical || 0).toFixed(2), res: +(+s.resistance || 0).toFixed(2), hit: s.hitChance,
    dw: p.duels?.won ?? null, dt: p.duels?.total ?? null,
    gear: (p.equipped || []).filter(i => i.place !== 'food').reduce((t, i) => t + ATK.reduce((u, k) => u + (i.bonus?.[k] || 0), 0), 0),
    food: (p.equipped || []).filter(i => i.place === 'food').length,
  };
}
const sameSnap = (a, b) => JSON.stringify([a.lv, a.honor, a.rank, a.a, a.dmg, a.hp, a.dw, a.dt, a.gear, a.food]) === JSON.stringify([b.lv, b.honor, b.rank, b.a, b.dmg, b.hp, b.dw, b.dt, b.gear, b.food]);
function merge(name, hist, p) {
  const k = key(name), arr = S.snaps[k] || [];
  const all = [...arr, ...hist].sort((x, y) => x.t < y.t ? -1 : 1);
  const out = []; for (const s of all) { const l = out[out.length - 1]; if (!l || l.t !== s.t) out.push(s); }
  if (p) { const f = foto(p), l = out[out.length - 1]; if (!l || !sameSnap(l, f) || Date.now() - Date.parse(l.t) > 6 * 3600e3) out.push(f); S.prof[k] = p; }
  S.snaps[k] = out.slice(-3000);
}
const snaps = who => S.snaps[key(S[who].name)] || [];
const prof = who => S.prof[key(S[who].name)];
const last = who => snaps(who).at(-1);
const sum = a => (a || []).reduce((x, y) => x + y, 0);
function ago(who, ms) { const a = snaps(who), t = Date.now() - ms; let r = null; for (const s of a) if (Date.parse(s.t) <= t) r = s; return r; }
// derivadas
const V = {
  lv: s => s.lv, honor: s => s.honor, rank: s => s.rank, dmg: s => s.dmg, hp: s => s.hp, crit: s => s.crit, res: s => s.res,
  base: s => sum(s.b), tot: s => sum(s.a), gear: s => s.gear, wr: s => s.dt ? s.dw / s.dt * 100 : null,
  b0: s => s.b[0], b1: s => s.b[1], b2: s => s.b[2], b3: s => s.b[3], ppl: s => sum(s.b) / s.lv,
};
const SERIES = [['lv', 'Nível'], ['honor', 'Honra'], ['rank', 'Posição no ranking'], ['base', 'Atributos base (soma)'], ['ppl', 'Pontos base por nível'], ['b0', 'Força base'], ['b1', 'Físico base'], ['b2', 'Sorte base'], ['b3', 'Tenacidade base'], ['tot', 'Atributos totais'], ['gear', 'Bônus do equipamento'], ['dmg', 'Dano'], ['hp', 'Vida'], ['crit', 'Crítico %'], ['res', 'Resistência %'], ['wr', 'Vitórias em duelos %']];
// ritmo por dia (mínimos quadrados) numa janela
function rate(who, f, days = 14) {
  const a = snaps(who).filter(s => Date.parse(s.t) >= Date.now() - days * DAY && f(s) != null);
  if (a.length < 2) return null; const t0 = Date.parse(a[0].t), span = (Date.parse(a.at(-1).t) - t0) / DAY;
  if (span < .5) return null;
  const xs = a.map(s => (Date.parse(s.t) - t0) / DAY), ys = a.map(f), n = xs.length, mx = sum(xs) / n, my = sum(ys) / n;
  const num = xs.reduce((t, x, i) => t + (x - mx) * (ys[i] - my), 0), den = xs.reduce((t, x) => t + (x - mx) ** 2, 0);
  return { v: den ? num / den : 0, span };
}
const histDays = who => { const a = snaps(who); return a.length < 2 ? 0 : (Date.parse(a.at(-1).t) - Date.parse(a[0].t)) / DAY; };

// ---------- navegação ----------
const MODS = [['painel', 'Painel'], ['conte', 'Conte o que mudou'], ['evo', 'Evolução'], ['est', 'Estimativas'], ['sug', 'Sugestões'], ['ref', 'Referência'], ['duelos', 'Duelos'], ['reg', 'Recursos'], ['resumo', 'Resumo']];
$('nav').innerHTML = MODS.map((m, i) => `<button data-m="${m[0]}"><span class="n">${String(i + 1).padStart(2, '0')}</span>${m[1]}</button>`).join('');
$('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.m); });
function go(m) { document.querySelectorAll('.mod').forEach(x => x.classList.toggle('on', x.id == 'm-' + m)); document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.m == m)); S.tab = m; save(); render(m); }
function render(m = S.tab || 'painel') { hdr(); ({ painel: rPainel, conte: rConte, evo: rEvo, est: rEst, sug: rSug, ref: rRef, duelos: rDuel, reg: rReg, resumo: rRes })[m]?.(); }
function hdr() { const s = last('me'), c = CLS[s?.cls]; $('hName').textContent = S.me.name || '—'; $('hLv').textContent = 'Nív. ' + (s?.lv ?? '—'); document.documentElement.style.setProperty('--cc', c?.cor || 'var(--win-red)'); $('meName').value = S.me.name || ''; $('refName').value = S.ref.name || ''; }

// ---------- carregar e atualizar ----------
async function pick(who) { const n = $(who + 'Name').value.trim(); if (!n) return; S[who] = { name: n }; save(); await refresh(who, true); }
async function refresh(who, loud) {
  if (!S[who].name) return;
  $('hSync').textContent = 'atualizando…';
  try {
    const r = await load(S[who].name);
    if (!r.hist.length) track(S[who].name);
    if (!r.p) { firstLoad(who); return; }
    stopWait(who);
    S[who].name = r.p.name; merge(r.p.name, r.hist, r.src[0] === 'API do jogo' ? r.p : null); if (!S.prof[key(r.p.name)]) S.prof[key(r.p.name)] = r.p;
    S[who].src = r.src.join(' + '); S[who].at = new Date().toISOString(); save();
    $('srcMsg').textContent = `Você: ${S.me.src || '—'} · Referência: ${S.ref.src || '—'}`;
    $('hSync').textContent = 'atualizado ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (loud) toast(r.p.name + ' carregado');
    render(); if (who == 'me') suggestRefs();
  } catch (e) { firstLoad(who); }
}
// ---------- primeira carga: inclui no robô e espera, sem mostrar erro ----------
const waiting = {};
async function track(name) {
  if (!RELAY || S.tracked?.[key(name)]) return;
  try {
    const r = await fetch(RELAY + '/acompanhar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
    const d = await r.json();
    if (d.ok) { S.tracked = { ...(S.tracked || {}), [key(d.nome)]: Date.now() }; save(); }
  } catch { }
}
function firstLoad(who) {
  const n = S[who].name;
  track(n);
  $('hSync').textContent = 'carregando pela primeira vez…';
  $('srcMsg').innerHTML = `<span class="spin"></span> Carregando <b>${esc(n)}</b> pela primeira vez. Os dados aparecem aqui sozinhos em alguns minutos; pode deixar a página aberta.`;
  if (!waiting[who]) waiting[who] = setInterval(() => refresh(who), 60e3);
}
function stopWait(who) { if (waiting[who]) { clearInterval(waiting[who]); delete waiting[who]; } }

// sugestões de nomes enquanto digita (quando a API responde)
['meName', 'refName'].forEach(id => { let t; $(id).addEventListener('input', () => { clearTimeout(t); const q = $(id).value.trim(); if (q.length < 3) return; t = setTimeout(async () => { try { const l = await api('/api/players?q=' + encodeURIComponent(q)); $('dlNames').innerHTML = (l.players || []).map(p => `<option value="${esc(p.name)}">Nív. ${p.level} · ${CLS[p.class]?.n || ''}</option>`).join(''); } catch { } }, 350); }); $(id).addEventListener('keydown', e => { if (e.key == 'Enter') pick(id.slice(0, -4)); }); });
// referências sugeridas: jogadores do ranking de honra, mesma classe, um pouco acima do seu nível
async function suggestRefs() {
  const s = last('me'); if (!s) return;
  try {
    const r = await api('/api/ranking?kind=players&fame=0&page=0&sort=rank&asc=1');
    const c = (r.rows || []).filter(x => x.class == s.cls && x.level >= s.lv && x.level <= s.lv + 25 && key(x.name) != key(S.me.name)).slice(0, 5);
    $('refSug').innerHTML = c.length ? `<p class="sm" style="color:var(--ink)">Referências sugeridas (mesma classe, ranking de honra, até 25 níveis acima): ${c.map(x => `<a href="#" data-onclick="setRef('${esc(x.name)}')">${esc(x.name)}</a> (nív. ${x.level}, #${x.rank})`).join(' · ')}</p>` : '';
  } catch { $('refSug').innerHTML = ''; }
}
function setRef(n) { $('refName').value = n; pick('ref'); }

// ---------- PAINEL ----------
function delta(who, f, ms) { const a = last(who), b = ago(who, ms); return a && b && f(a) != null && f(b) != null ? f(a) - f(b) : null; }
function rPainel() {
  fichasLado('fxPainel');
  const s = last('me');
  if (!s) { $('kHoje').innerHTML = ''; $('sheet').innerHTML = '<p class="sm">Escolha o seu personagem acima para começar.</p>'; return; }
  const prev = snaps('me').at(-2), d1 = (f) => prev ? f(s) - f(prev) : null, d7 = f => delta('me', f, 7 * DAY);
  const row = (lbl, f, dec = 0, good = 1) => { const a = d1(f), b = d7(f); return [lbl, f(s) ?? '—', `${a ? 'desde a última: ' + sgn(a * good > 0 ? a : a, dec) : 'sem mudança'}${b ? ' · 7 dias: ' + sgn(b, dec) : ''}`, dec]; };
  kpis('kHoje', [row('Nível', V.lv), row('Honra', V.honor), row('Ranking', V.rank, 0, -1), row('Atributos base', V.base), row('Dano', V.dmg), row('Vida', V.hp), row('Crítico %', V.crit, 1), row('Resistência %', V.res, 1), row('Vitórias %', V.wr, 1)]);
  $('painelLead').textContent = `${snaps('me').length} fotos em ${fmt(histDays('me'), 1)} dias. Última: ${new Date(s.t).toLocaleString('pt-BR')}.`;
  const p = prof('me'), c = CLS[s.cls] || {}, g = GRID.find(x => x[1] > s.lv);
  $('sheet').innerHTML = `<div class="ava">${c.ico || '🕴️'}<span class="lv">NÍV. ${s.lv}</span></div><div>
   <h3 style="font-size:30px">${esc(p?.name || S.me.name)} <span class="sm">${c.n || ''}${p?.family ? ' · ' + esc(p.family?.name || p.family) : ''} · #${s.rank ?? '—'} em honra</span></h3>
   <div class="attr" style="margin:10px 0">${AL.map((l, i) => `<div class="at"><span>${l} <small style="font-weight:400">base ${fmt(s.b[i])}</small></span><b>${fmt(s.a[i])}</b></div>`).join('')}
   ${[['Dano', s.dmg], ['Vida', s.hp], ['Crítico', fmt(s.crit, 1) + '%'], ['Resistência', fmt(s.res, 1) + '%']].map(a => `<div class="at d"><span>${a[0]}</span><b>${typeof a[1] == 'number' ? fmt(a[1]) : a[1]}</b></div>`).join('')}</div>
   <p class="sm">Precisão ${fmt(s.hit)}% · duelos ${fmt(s.dw)}/${fmt(s.dt)} · comidas ${s.food}/3 · grade ${p?.grid ? p.grid.columns + '×' + p.grid.rows : '—'}${g ? ` (próxima ${g[0]} no nível ${g[1]})` : ''}</p>
   ${gearHTML(p)}</div>`;
}
function effTxt(e) {
  const tpl = window.PT?.['MafiaAvatarScreen_itemEffect_' + e.id], n = v => fmt(Math.abs(v) * 100);
  if (tpl && (e.b != null || !tpl.includes('{1}')) && !tpl.includes('{2}')) return tpl.replace(/\{0\}/g, n(e.a)).replace(/\{1\}/g, n(e.b ?? 0)).replace(/\u200b/g, '');
  const a = e.a, b = e.b; switch (e.id) {
    case 36: { const t = window.PT?.[`MafiaAvatarScreen_text_bonusDamage${a >= 0 ? 'Positive' : 'Negative'}_class${({ 1: 1, 2: 3, 3: 2 })[b]}`]; return t ? t.replace('{0}', fmt(Math.abs(a) * 100)) : `${pc(a)} dano vs ${CLS[b]?.n || 'classe ' + b}`; } case 14: return `${fmt(a * 100)}% de chance de tirar ${fmt((b ?? a) * 100)}% da vida antes da luta`;
    case 1: return `${pc(a)} dano de golpe crítico`; case 3: return `reduz em ${fmt(a * 100)}% a chance de o rival acertar`; case 7: return `${pc(a)} precisão`;
    case 9: return `reduz em ${fmt(a * 100)}% o dano de explosões`; case 30: return `dano ${pc(a)} · precisão ${pc(b)}`; case 31: return `dano ${pc(a)} · crítico ${pc(b)}`; case 32: return `dano ${pc(a)}`;
    case 8: return `reduz em ${fmt(a * 100)}% o dano recebido`;
    case 2: return `+${fmt(a * 100)}% na cura recebida`; case 4: return `${fmt(a * 100)}% de chance de esquivar de golpes inimigos`; case 5: return `${fmt(a * 100)}% de chance de atacar primeiro`;
    case 19: return `com o tipo de arma da especialização: +${fmt(a * 100)}% de acerto e +${fmt(b * 100)}% de dano`; case 20: return `${fmt(a * 100)}% de chance de dano extra`; case 21: return `+${fmt(a * 100)}% de chance de crítico`;
    case 39: return `${fmt(a * 100)}% de chance de reduzir em ${fmt(b * 100)}% a cura do rival`; case 10: return `${fmt(a * 100)}% de chance de atordoar o rival por 1 turno`; case 16: return `${fmt(a * 100)}% de chance de reduzir em ${fmt(b * 100)}% a chance de acerto do rival`;
    case 11: return `cura ${fmt(a * 100)}% da vida ao levar o primeiro golpe crítico da luta`; case 17: return `cura ${fmt(b * 100)}% da vida quando ela cai abaixo de ${fmt(a * 100)}%`; case 18: return `${fmt(a * 100)}% de chance de curar ${fmt(b * 100)}% da vida após levar um golpe (1 vez por luta)`;
    case 33: return `cura ${fmt(b * 100)}% da vida quando ela cai abaixo de ${fmt(a * 100)}%`; case 34: return `cura ${fmt(b * 100)}% da vida quando ela cai abaixo de ${fmt(a * 100)}%`; case 6: return `${pc(a)} dano causado`;
    case 38: return `${fmt(a * 100)}% de chance de interceptação da polícia`;
    default: return `efeito ${e.id}: ${pc(a)}`;
  }
}
const bTxt = (b, p) => { const r = []; ATK.forEach((k, i) => { if (b?.[k]) r.push(`${AL[i]} +${b[k]}`); if (p?.[k]) r.push(`${AL[i]} ${p[k] > 0 ? '+' : ''}${p[k]}%`); }); return r.join(' · ') || '—'; };
const gearOf = p => (p?.equipped || []).filter(i => i.place !== 'food');
const foodOf = p => (p?.equipped || []).filter(i => i.place === 'food');
const isum = i => ATK.reduce((t, k) => t + (i?.bonus?.[k] || 0), 0);
function gearHTML(p) {
  if (!p) return '';
  return `<table style="margin-top:8px"><tr><th>Espaço</th><th>Item</th><th>Raridade</th><th class="r">Nív.</th><th>Bônus</th></tr>${gearOf(p).map(i => `<tr><td>${SLOT[i.gearSlot] || i.gearSlot}</td><td>${esc(i.name)}</td><td>${qTag(i.quality)}</td><td class="r">${i.level}</td><td>${bTxt(i.bonus, i.percent)}</td></tr>`).join('')}
  ${foodOf(p).map(i => `<tr><td>Comida</td><td>${esc(i.name)}</td><td>${qTag(i.quality)}</td><td></td><td>${bTxt(null, i.percent)}</td></tr>`).join('')}
  ${(p.grid?.items || []).map(i => `<tr><td>${SUB[i.subtype] || i.subtype}</td><td>${esc(i.name)}${i.amount > 1 ? ' ×' + fmt(i.amount) : ''}</td><td>${qTag(i.quality)}</td><td class="r">${i.level}</td><td>${[i.damageMin ? `dano ${i.damageMin}–${i.damageMax}` : '', ...(i.effects || []).map(effTxt)].filter(Boolean).join(' · ') || '—'}</td></tr>`).join('')}</table>`;
}

// ---------- EVOLUÇÃO ----------
$('serie').innerHTML = SERIES.map(s => `<option value="${s[0]}">${s[1]}</option>`).join('');
$('serie').addEventListener('change', drawEvo); $('janela').addEventListener('change', drawEvo);
function rEvo() { drawEvo(); diario(); }
function drawEvo() {
  const cv = $('cv'), x = cv.getContext('2d'), W = cv.clientWidth, H = 300; cv.width = W * 2; cv.height = H * 2; x.scale(2, 2); x.clearRect(0, 0, W, H);
  const f = V[$('serie').value], days = +$('janela').value, t0 = Date.now() - days * DAY;
  const pts = w => snaps(w).filter(s => Date.parse(s.t) >= t0 && f(s) != null).map(s => [Date.parse(s.t), f(s)]);
  const A = pts('me'), B = S.ref.name ? pts('ref') : [];
  x.font = '12px "Courier Prime",monospace'; x.fillStyle = '#8a7f75';
  if (A.length < 2) { x.fillText('Precisa de ao menos duas fotos neste período. O robô e as visitas vão juntando.', 14, H / 2); $('cvNote').textContent = ''; return; }
  const all = [...A, ...B], tmin = Math.min(...all.map(p => p[0])), tmax = Math.max(...all.map(p => p[0])) || tmin + 1;
  let ymin = Math.min(...all.map(p => p[1])), ymax = Math.max(...all.map(p => p[1])); if (ymin == ymax) { ymin -= 1; ymax += 1; }
  const L = 60, px = t => L + (t - tmin) / ((tmax - tmin) || 1) * (W - L - 14), py = y => H - 28 - (y - ymin) / (ymax - ymin) * (H - 50);
  x.strokeStyle = '#eee3d8'; for (let i = 0; i <= 4; i++) { const y = 22 + i * (H - 50) / 4; x.beginPath(); x.moveTo(L, y); x.lineTo(W - 10, y); x.stroke(); x.fillText(fmt(ymax - (ymax - ymin) * i / 4, ymax - ymin < 10 ? 1 : 0), 4, y + 4); }
  x.fillText(new Date(tmin).toLocaleDateString('pt-BR'), L, H - 8); const e = new Date(tmax).toLocaleDateString('pt-BR'); x.fillText(e, W - 10 - x.measureText(e).width, H - 8);
  const line = (P, col, w, fill) => { let k = 0; const step = () => { k = Math.min(P.length, k + Math.max(1, P.length / 30)); x.beginPath(); P.slice(0, Math.ceil(k)).forEach((p, i) => i ? x.lineTo(px(p[0]), py(p[1])) : x.moveTo(px(p[0]), py(p[1]))); x.strokeStyle = col; x.lineWidth = w; x.stroke(); if (k < P.length) requestAnimationFrame(step); else if (fill) { x.fillStyle = col; P.forEach(p => { x.beginPath(); x.arc(px(p[0]), py(p[1]), 2.5, 0, 7); x.fill(); }); } }; step(); };
  if (B.length > 1) line(B, '#b9aea3', 2, false);
  line(A, '#ea5244', 2.5, A.length < 80);
  const r = rate('me', f, Math.min(days, 14));
  $('cvNote').textContent = `${A.length} fotos suas${B.length ? `, ${B.length} da referência` : ''}. ${r ? `Ritmo: ${sgn(r.v, 2)} por dia.` : ''}`;
}
function diario() {
  const a = snaps('me'); if (!a.length) { $('diario').innerHTML = '—'; return; }
  const byDay = {}; a.forEach(s => { const d = new Date(Date.parse(s.t) - 3 * 3600e3 + 3 * 3600e3).toLocaleDateString('pt-BR'); byDay[d] = s; });
  const rows = Object.entries(byDay).slice(-21).reverse(), arr = rows.map(r => r[1]);
  $('diario').innerHTML = `<table><tr><th>Dia</th><th class="r">Nível</th><th class="r">Honra</th><th class="r">Ranking</th><th class="r">Base</th><th class="r">Dano</th><th class="r">Vida</th><th class="r">Duelos (V/T)</th></tr>${rows.map(([d, s], i) => { const p = arr[i + 1]; return `<tr><td>${d}</td><td class="r">${s.lv} ${p ? pill(s.lv - p.lv) : ''}</td><td class="r">${fmt(s.honor)} ${p ? pill(s.honor - p.honor) : ''}</td><td class="r">#${s.rank ?? '—'} ${p && s.rank && p.rank ? pill(s.rank - p.rank, -1) : ''}</td><td class="r">${sum(s.b)} ${p ? pill(sum(s.b) - sum(p.b)) : ''}</td><td class="r">${fmt(s.dmg)}</td><td class="r">${fmt(s.hp)}</td><td class="r">${p && s.dt != null ? `${s.dw - p.dw}/${s.dt - p.dt}` : `${fmt(s.dw)}/${fmt(s.dt)}`}</td></tr>`; }).join('')}</table>`;
}

// ---------- ESTIMATIVAS ----------
function conf(who) { const d = histDays(who); return d >= 7 ? 'boa' : d >= 2 ? 'média' : 'baixa'; }
function rEst() {
  const s = last('me'); if (!s) { $('kEst').innerHTML = ''; $('est').innerHTML = 'Escolha o seu personagem.'; return; }
  const rl = rate('me', V.lv), rb = rate('me', V.base), rh = rate('me', V.honor), rr = rate('me', V.rank), rd = rate('me', V.dmg), rv = rate('me', V.hp);
  const R = last('ref'), Rl = R ? rate('ref', V.lv) : null, Rb = R ? rate('ref', V.base) : null;
  const money = moneyRate(), reg = S.reg.at(-1);
  const free = reg?.free || 0, avail = Math.max(0, (reg?.money || 0) - (reg?.reserve || 0)), buy = Math.floor(avail / PONTO);
  kpis('kEst', [
    ['Níveis por dia', rl ? rl.v : '—', `confiança ${conf('me')}`, 2], ['Pontos base por dia', rb ? rb.v : '—', '', 1], ['Honra por dia', rh ? rh.v : '—', 'já com a queda diária de 2%', 0],
    ['Ranking por dia', rr ? -rr.v : '—', 'posições ganhas', 1], ['Pontos a comprar agora', reg ? free + buy : '—', reg ? `${free} grátis + ${buy} com dinheiro` : 'registre em Recursos'],
  ]);
  const L = [];
  const proj = (lbl, cur, r, d, dec = 0) => r ? `<tr><td>${lbl}</td><td class="r">${fmt(cur, dec)}</td><td class="r">${fmt(cur + r.v * 7, dec)}</td><td class="r">${fmt(cur + r.v * 30, dec)}</td></tr>` : `<tr><td>${lbl}</td><td class="r">${fmt(cur, dec)}</td><td class="r" colspan="2">sem histórico suficiente</td></tr>`;
  L.push(`<table><tr><th>Indicador</th><th class="r">Hoje</th><th class="r">Em 7 dias</th><th class="r">Em 30 dias</th></tr>${proj('Nível', s.lv, rl, 0, 1)}${proj('Honra', s.honor, rh)}${proj('Atributos base', sum(s.b), rb)}${proj('Dano', s.dmg, rd)}${proj('Vida', s.hp, rv)}${rr ? `<tr><td>Ranking</td><td class="r">#${s.rank}</td><td class="r">#${fmt(Math.max(1, s.rank + rr.v * 7))}</td><td class="r">#${fmt(Math.max(1, s.rank + rr.v * 30))}</td></tr>` : ''}</table>`);
  if (R) {
    const gapLv = R.lv - s.lv, closing = (rl?.v || 0) - (Rl?.v || 0);
    const pplR = sum(R.b) / R.lv, needPts = Math.max(0, Math.round(pplR * s.lv - sum(s.b)));
    const daysLv = gapLv <= 0 ? 0 : closing > 0 ? gapLv / closing : null;
    const daysPts = needPts == 0 ? 0 : rb?.v > 0 ? needPts / rb.v : null;
    L.push(`<div class="verdict"><b>Para alcançar ${esc(S.ref.name)}</b><br>
     Nível: ${gapLv > 0 ? `faltam ${gapLv} níveis. ${daysLv != null ? `No ritmo atual dos dois, ~${fmt(daysLv)} dias.` : Rl ? 'A referência sobe mais rápido que você: a distância está aumentando.' : 'Sem ritmo suficiente para estimar.'}` : 'você já está no mesmo nível ou acima.'}<br>
     Atributos: para ter a mesma proporção dele no seu nível faltam <b>${fmt(needPts)} pontos base</b> (${fmt(needPts * PONTO)} $). ${daysPts ? `No seu ritmo, ~${fmt(daysPts)} dias.` : ''} ${money?.v > 0 ? `Com o dinheiro que você junta por dia (~${fmt(money.v)} $), dá ~${fmt(money.v / PONTO, 1)} pontos/dia só comprando.` : ''}</div>`);
  }
  if (s.dt != null) { const w = deltaWR('me', 7); if (w) L.push(`<p class="sm" style="color:var(--ink)">Duelos nos últimos 7 dias: ${w.w} vitórias em ${w.t} (${fmt(w.w / w.t * 100, 1)}%). Total da conta: ${fmt(s.dw / s.dt * 100, 1)}%.</p>`); }
  L.push(`<p class="sm" style="color:var(--mu)">Confiança ${conf('me')}: ${fmt(histDays('me'), 1)} dias de histórico. Estimativas lineares; eventos, compras e mudança de rotina alteram o ritmo.</p>`);
  $('est').innerHTML = L.join('');
}
function deltaWR(who, days) { const a = last(who), b = ago(who, days * DAY) || snaps(who)[0]; if (!a || !b || a.dt == null || b.dt == null || a.dt == b.dt) return null; return { w: a.dw - b.dw, t: a.dt - b.dt }; }
function moneyRate() { const a = S.reg.filter(r => r.money != null); if (a.length < 2) return null; const f = a[0], l = a.at(-1), d = (Date.parse(l.t) - Date.parse(f.t)) / DAY; return d > .5 ? { v: (l.money - f.money) / d } : null; }

// ---------- SUGESTÕES ----------
function rSug() {
  const s = last('me'), p = prof('me'); if (!s || !p) { $('sug').innerHTML = '<p class="sm">Escolha o seu personagem.</p>'; return; }
  const c = CLS[s.cls], R = last('ref'), rp = prof('ref'), reg = S.reg.at(-1), out = [];
  const add = (pri, ico, txt) => out.push({ pri, ico, txt });
  // 1. pontos parados
  if (reg) { const n = (reg.free || 0) + Math.floor(Math.max(0, (reg.money || 0) - (reg.reserve || 0)) / PONTO); if (n > 0) add(3, '💰', `Você tem <b>${n} pontos</b> para distribuir (${reg.free || 0} grátis + compra a ${fmt(PONTO)} $). Teste inicial para ${c.n}: <b>${c.teste}</b>. ${c.mudar}`); }
  else add(1, '📝', 'Registre dinheiro, ouro e pontos grátis em <b>Recursos</b> para eu calcular quantos pontos dá para comprar agora.');
  // 2. limites de crítico e resistência
  if (s.crit >= 49.5) add(3, '🎯', `Crítico em ${fmt(s.crit, 1)}%, no teto de 50%. Sorte extra não ajuda mais; leve os pontos para Força ou Físico.`);
  if (s.res >= 39.5) add(3, '🛡️', `Resistência a críticos em ${fmt(s.res, 1)}%, no teto de 40%. Pare de colocar Tenacidade.`);
  // 3. proporção x referência
  if (R) {
    const gaps = AL.map((l, i) => ({ l, d: R.b[i] / R.lv * s.lv - s.b[i] })).sort((a, b) => b.d - a.d);
    if (gaps[0].d > 3) add(2, '📐', `No seu nível, a proporção de ${esc(S.ref.name)} daria <b>+${fmt(gaps[0].d)} de ${gaps[0].l}</b> base${gaps[1].d > 3 ? ` e +${fmt(gaps[1].d)} de ${gaps[1].l}` : ''}. É onde os próximos pontos rendem mais para chegar no estilo dele.`);
    if (R.cls != s.cls) add(1, 'ℹ️', `A referência é ${CLS[R.cls]?.n}, você é ${c.n}. Os fatores de Vida e Proteção mudam: copie o ritmo de evolução, não a divisão de atributos.`);
  }
  // 4. equipamento: espaços mais fracos
  const g = gearOf(p), gR = gearOf(rp);
  const weak = g.map(i => { const r = gR.find(x => x.gearSlot == i.gearSlot); return { i, r, d: r ? isum(r) - isum(i) : 0, old: s.lv - i.level }; });
  const old = weak.filter(w => w.old >= 10).sort((a, b) => b.old - a.old);
  if (old.length) add(2, '🧰', `Itens bem abaixo do seu nível: ${old.slice(0, 3).map(w => `<b>${esc(w.i.name)}</b> (${SLOT[w.i.gearSlot]}, nív. ${w.i.level})`).join(', ')}. Equipamento acompanha o nível; trocar esses rende mais do que os outros.`);
  const behind = weak.filter(w => w.d > 0).sort((a, b) => b.d - a.d);
  if (behind.length) add(2, '🔁', `Onde a referência tem mais atributos por item: ${behind.slice(0, 3).map(w => `${SLOT[w.i.gearSlot]} (+${w.d} com ${esc(w.r.name)})`).join(', ')}.`);
  if (g.length < 8) add(3, '➕', `Só ${g.length} de 8 espaços de equipamento estão ocupados. Qualquer peça do quiosque nos vazios é ganho direto.`);
  // 5. comida
  if (s.food < 3) add(2, '🍝', `${3 - s.food} lugar(es) de comida vazio(s). Para ${c.n}, comece por <b>${c.comida}</b>. A Barra energética dá +12% nos quatro atributos.`);
  // 6. arma
  const w = (p.grid?.items || []).filter(i => i.type == 'WEAPON').sort((a, b) => (b.damageMax || 0) - (a.damageMax || 0))[0];
  if (w) {
    if (s.lv - w.level >= 8) add(3, '🔫', `Sua arma (${esc(w.name)}) é do nível ${w.level}; você está no ${s.lv}. A arma bate conforme o nível em que foi obtida: trocar por uma do seu nível é o maior salto de Dano.`);
    if ((QUAL[w.quality]?.[2] ?? 0) == 0 && s.lv >= 20) add(1, '✨', `A arma é Comum. Raridades Ouro sobem precisão (93% a 109%) e dano; Épicas saem da guerra de gangues.`);
    const vs = ARMA_VS[w.subtype]; if (vs) add(1, '🎯', `${SUB[w.subtype]}: +15% contra ${CLS[vs[0]].n} e −15% contra ${CLS[vs[1]].n}. Prefira duelar com ${CLS[vs[0]].n}.`);
  } else add(3, '🔫', 'Nenhuma arma na grade: punhos tiram só 20–24.');
  // 7. duelos
  const rec = p.duels?.recent || [];
  if (rec.length >= 5) {
    const byC = {}; rec.forEach(d => { const k = d.opponent?.class; byC[k] = byC[k] || { w: 0, t: 0 }; byC[k].t++; if (d.won) byC[k].w++; });
    const worst = Object.entries(byC).filter(([, v]) => v.t >= 3).sort((a, b) => a[1].w / a[1].t - b[1].w / b[1].t)[0];
    if (worst && worst[1].w / worst[1].t < .4) add(2, '⚔️', `Nos últimos duelos você venceu só ${worst[1].w} de ${worst[1].t} contra <b>${CLS[worst[0]]?.n}</b>. Evite atacar essa classe até mudar a montagem.`);
    const def = rec.filter(d => !d.attacker), lostDef = def.filter(d => !d.won).length;
    if (def.length >= 5 && lostDef / def.length > .7) add(2, '🧱', `Você perdeu ${lostDef} de ${def.length} defesas recentes. Defensor sempre usa consumíveis: kits, curativos e TNT na grade ajudam.`);
    const easy = {}; rec.filter(d => d.won && d.attacker).forEach(d => easy[d.opponent.name] = (easy[d.opponent.name] || 0) + 1);
    const e = Object.entries(easy).sort((a, b) => b[1] - a[1])[0]; if (e) add(1, '💵', `Você vence ${esc(e[0])} com frequência. Dá para atacar o mesmo jogador até 3× por dia; o teto diário de dinheiro em duelos é 20.000 $.`);
  }
  const wr7 = deltaWR('me', 7), wrAll = s.dt ? s.dw / s.dt : null;
  if (wr7 && wr7.t >= 5 && wrAll != null && wr7.w / wr7.t < wrAll - .1) add(2, '📉', `Sua taxa de vitória da semana (${fmt(wr7.w / wr7.t * 100)}%) caiu em relação à média da conta (${fmt(wrAll * 100)}%). Reveja rivais e a comida ativa.`);
  // 8. regras de nível e progresso
  if (s.lv >= 35) add(1, '⚠️', 'A partir do nível 35, vencer alguém 10 ou mais níveis abaixo não paga dinheiro. Escolha rivais próximos.');
  if (s.lv < 30) add(1, '🚀', `Até o nível 30 o XP recebido é de 115%; depois cai para 110%. Faltam ${30 - s.lv} níveis com bônus máximo.`);
  const st = ago('me', 3 * DAY); if (st && st.lv == s.lv && histDays('me') >= 3) add(2, '⏸️', 'Nenhum nível nos últimos 3 dias. A energia recarrega 144 por dia (tanque de 200): gaste antes de encher. Bebida custa 125 de ouro por 20 de energia.');
  const gn = GRID.find(x => x[1] > s.lv); if (gn && gn[1] - s.lv <= 4) add(1, '🔲', `A grade ${gn[0]} chega de graça no nível ${gn[1]}. Comprar antes custa 750 de ouro.`);
  add(1, '🎖️', `Honra ${fmt(s.honor)}: cai 2% por dia (≈ ${fmt(s.honor * .02)}), nunca abaixo de 50. Vencer quem está acima no ranking de honra paga 6% da honra dele.`);
  const Rl = R ? rate('ref', V.lv) : null;
  if (R && Rl && rate('me', V.lv) && Rl.v > rate('me', V.lv).v) add(2, '🏃', `${esc(S.ref.name)} sobe ${fmt(Rl.v, 2)} níveis/dia; você, ${fmt(rate('me', V.lv).v, 2)}. A distância está aumentando.`);
  const pt = pendentesTexto(); if (pt) add(2, '🗒️', `${pt} coisa(s) que você contou em <b>Conte o que mudou</b> ainda não aparecem na ficha depois de 2 horas. Confira se os pontos foram aplicados e os itens equipados.`);
  out.sort((a, b) => b.pri - a.pri);
  const P = { 3: ['Alta', 'dn'], 2: ['Média', 'nt'], 1: ['Dica', 'up'] };
  window.SUGS = out; if (typeof renderMissoes == 'function') renderMissoes(out); else $('sug').innerHTML = out.map((o, i) => `<div class="ins" style="animation-delay:${i * .06}s"><span class="e">${o.ico}</span><div><span class="pill ${P[o.pri][1]}">${P[o.pri][0]}</span> ${o.txt}</div></div>`).join('');
  S.lastSug = out.slice(0, 6).map(o => o.txt.replace(/<[^>]+>/g, '')); save();
}

// ---------- REFERÊNCIA ----------
function rRef() {
  fichasLado('fxRef');
  const s = last('me'), R = last('ref');
  if (!s || !R) { $('kRef').innerHTML = ''; $('refAttr').innerHTML = $('refGear').innerHTML = 'Escolha o seu personagem e a referência no topo.'; const cv = $('cvRef'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); return; }
  const rl = rate('me', V.lv), Rl = rate('ref', V.lv);
  kpis('kRef', [['Diferença de nível', R.lv - s.lv, `${esc(S.ref.name)}: nível ${R.lv}`], ['Pontos base', sum(s.b), `referência: ${fmt(sum(R.b))}`], ['Pontos base por nível', sum(s.b) / s.lv, `referência: ${fmt(sum(R.b) / R.lv, 1)}`, 1], ['Seu ritmo', rl ? rl.v : '—', `níveis/dia · ref.: ${Rl ? fmt(Rl.v, 2) : '—'}`, 2], ['Honra', s.honor, `referência: ${fmt(R.honor)}`]]);
  const cv = $('cvRef'), x = cv.getContext('2d'), W = cv.clientWidth; cv.width = W * 2; cv.height = 520; x.scale(2, 2); x.font = '12px "Courier Prime",monospace';
  const sh = v => v.map(x => x / (sum(v) || 1)), A = sh(s.b), B = sh(R.b), mx = Math.max(...A, ...B), bw = W / 4;
  AL.forEach((l, i) => { [[A[i], '#ea5244', -16], [B[i], '#4f4943', 2]].forEach(([v, c, o]) => { const h = v / mx * 190; x.fillStyle = c; x.fillRect(i * bw + bw / 2 + o, 230 - h, 14, h); x.fillStyle = '#3a3028'; x.fillText(fmt(v * 100) + '%', i * bw + bw / 2 + o - 4, 224 - h); }); x.fillStyle = '#8a7f75'; x.fillText(l, i * bw + bw / 2 - 24, 250); });
  x.fillStyle = '#ea5244'; x.fillText('■ você', 6, 14); x.fillStyle = '#4f4943'; x.fillText('■ ' + S.ref.name, 70, 14);
  $('refAttr').innerHTML = `<table><tr><th>Atributo</th><th class="r">Você (base)</th><th class="r">Ref. (base)</th><th class="r">Ref. no seu nível</th><th class="r">Falta</th></tr>${AL.map((l, i) => { const t = R.b[i] / R.lv * s.lv; return `<tr><td>${l}</td><td class="r">${fmt(s.b[i])}</td><td class="r">${fmt(R.b[i])}</td><td class="r">${fmt(t)}</td><td class="r">${t - s.b[i] > 0 ? `<span class="pill dn">${fmt(t - s.b[i])}</span>` : '<span class="pill up">ok</span>'}</td></tr>`; }).join('')}
   <tr><td>Dano</td><td class="r">${fmt(s.dmg)}</td><td class="r">${fmt(R.dmg)}</td><td colspan="2"></td></tr><tr><td>Vida</td><td class="r">${fmt(s.hp)}</td><td class="r">${fmt(R.hp)}</td><td colspan="2"></td></tr></table>`;
  const p = prof('me'), rp = prof('ref'), slots = [...new Set([...gearOf(p), ...gearOf(rp)].map(i => i.gearSlot))];
  $('refGear').innerHTML = `<table><tr><th>Espaço</th><th>Você</th><th class="r">Soma</th><th>${esc(S.ref.name)}</th><th class="r">Soma</th></tr>${slots.map(sl => { const a = gearOf(p).find(i => i.gearSlot == sl), b = gearOf(rp).find(i => i.gearSlot == sl), d = isum(b) - isum(a); return `<tr><td>${SLOT[sl] || sl}</td><td>${a ? esc(a.name) + ' ' + qTag(a.quality) + ` <small>nív. ${a.level}</small>` : '—'}</td><td class="r">${isum(a)}</td><td>${b ? esc(b.name) + ' ' + qTag(b.quality) + ` <small>nív. ${b.level}</small>` : '—'}</td><td class="r">${isum(b)} ${pill(d, -1)}</td></tr>`; }).join('')}</table>
   <p class="sm" style="color:var(--ink);margin-top:6px">Comidas dele: ${foodOf(rp).map(i => `${esc(i.name)} (${bTxt(null, i.percent)})`).join(', ') || 'nenhuma'} · suas: ${foodOf(p).map(i => esc(i.name)).join(', ') || 'nenhuma'}.</p>`;
}

// ---------- DUELOS ----------
function rDuel() {
  const p = prof('me'), rec = p?.duels?.recent || [];
  if (!rec.length) { $('kDuel').innerHTML = ''; $('duelCls').innerHTML = $('duelRiv').innerHTML = $('duelList').innerHTML = 'Sem duelos recentes no perfil.'; return; }
  const W = rec.filter(d => d.won).length, at = rec.filter(d => d.attacker), df = rec.filter(d => !d.attacker), w7 = deltaWR('me', 7);
  kpis('kDuel', [['Total da conta', p.duels.total ? p.duels.won / p.duels.total * 100 : '—', `${fmt(p.duels.won)}/${fmt(p.duels.total)}`, 1], ['Recentes', W / rec.length * 100, `${W}/${rec.length}`, 1], ['Atacando', at.length ? at.filter(d => d.won).length / at.length * 100 : '—', `${at.length} duelos`, 1], ['Defendendo', df.length ? df.filter(d => d.won).length / df.length * 100 : '—', `${df.length} duelos`, 1], ['Últimos 7 dias', w7 ? w7.w / w7.t * 100 : '—', w7 ? `${w7.w}/${w7.t}` : 'pelo histórico', 1]]);
  const grp = (f) => { const m = {}; rec.forEach(d => { const k = f(d); m[k] = m[k] || { w: 0, t: 0, turns: 0 }; m[k].t++; m[k].turns += d.turns || 0; if (d.won) m[k].w++; }); return Object.entries(m).sort((a, b) => b[1].t - a[1].t); };
  $('duelCls').innerHTML = `<table><tr><th>Classe</th><th class="r">V/T</th><th class="r">%</th><th class="r">Turnos médios</th></tr>${grp(d => CLS[d.opponent?.class]?.n || '?').map(([k, v]) => `<tr><td>${k}</td><td class="r">${v.w}/${v.t}</td><td class="r">${fmt(v.w / v.t * 100)}%</td><td class="r">${fmt(v.turns / v.t)}</td></tr>`).join('')}</table>`;
  $('duelRiv').innerHTML = `<table><tr><th>Rival</th><th class="r">Nív.</th><th class="r">V/T</th></tr>${grp(d => d.opponent?.name).slice(0, 8).map(([k, v]) => { const o = rec.find(d => d.opponent?.name == k).opponent; return `<tr><td>${esc(k)} <small>${CLS[o.class]?.n || ''}</small></td><td class="r">${o.level}</td><td class="r">${v.w}/${v.t}</td></tr>`; }).join('')}</table>`;
  $('duelList').innerHTML = `<table><tr><th>Quando</th><th>Rival</th><th>Papel</th><th>Resultado</th><th class="r">Turnos</th></tr>${rec.map(d => `<tr><td>${new Date(d.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(d.opponent?.name)} <small>nív. ${d.opponent?.level} · ${CLS[d.opponent?.class]?.n || ''}</small></td><td>${d.attacker ? 'Atacou' : 'Defendeu'}</td><td>${d.won ? '<span class="pill up">Vitória</span>' : '<span class="pill dn">Derrota</span>'}</td><td class="r">${d.turns}</td></tr>`).join('')}</table>`;
}

// ---------- RECURSOS ----------
function rReg() {
  const r = S.reg.at(-1) || {}; ['money', 'gold', 'free', 'energy', 'reserve'].forEach(k => $('r_' + k).value = r[k] ?? ''); $('r_goal').value = r.goal || 'duelos';
  $('regHist').innerHTML = S.reg.length ? `<table><tr><th>Quando</th><th class="r">Dinheiro</th><th class="r">Ouro</th><th class="r">Pontos grátis</th></tr>${S.reg.slice(-15).reverse().map(x => `<tr><td>${new Date(x.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td class="r">${fmt(x.money)}</td><td class="r">${fmt(x.gold)}</td><td class="r">${fmt(x.free)}</td></tr>`).join('')}</table>${moneyRate() ? `<p class="sm" style="color:var(--ink)">Ritmo de dinheiro: ${sgn(moneyRate().v)} $/dia.</p>` : ''}` : 'Nenhum registro ainda.';
}
function saveReg() { const o = { t: new Date().toISOString() }; ['money', 'gold', 'free', 'energy', 'reserve'].forEach(k => { const v = $('r_' + k).value; o[k] = v === '' ? null : +v; }); o.goal = $('r_goal').value; S.reg.push(o); S.reg = S.reg.slice(-500); save(); rReg(); toast('Recursos salvos'); }

// ---------- RESUMO ----------
function rRes() {
  const s = last('me'), R = last('ref'), r = S.reg.at(-1) || {}, rl = rate('me', V.lv);
  const p = prof('me');
  $('resTxt').value = s ? `RESUMO • Projeto Top 1 (${new Date().toLocaleDateString('pt-BR')})
Classe e nível = ${CLS[s.cls]?.n} ${s.lv}
Objetivo = ${r.goal || 'duelos'}
Força de ataque | Físico | Sorte | Tenacidade (totais) = ${s.a.join(' | ')}
Atributos base (sem itens e comida) = ${s.b.join(' | ')}
Dano | Vida | Golpe crítico % | Resistência % = ${s.dmg} | ${s.hp} | ${s.crit} | ${s.res}
Dinheiro | Pontos grátis disponíveis = ${r.money ?? '?'} | ${r.free ?? '?'}
Ouro | Energia | Reserva de dinheiro desejada = ${r.gold ?? '?'} | ${r.energy ?? '?'} | ${r.reserve ?? 0}
Itens equipados = ${gearOf(p).map(i => `${i.name} (${QUAL[i.quality]?.[0]}, nív. ${i.level})`).join('; ')}
Comidas ativas = ${foodOf(p).map(i => i.name).join(', ') || 'nenhuma'}
Arma = ${(p?.grid?.items || []).filter(i => i.type == 'WEAPON').map(i => `${i.name} ${i.damageMin}-${i.damageMax}`).join(', ') || '—'}
Honra | Ranking = ${s.honor} | #${s.rank}
Duelos = ${s.dw}/${s.dt}
Evolução = ${snaps('me').length} fotos em ${fmt(histDays('me'), 1)} dias; ritmo ${rl ? fmt(rl.v, 2) + ' níveis/dia' : 'indefinido'}
Referência = ${R ? `${S.ref.name} (${CLS[R.cls]?.n} ${R.lv}), base ${R.b.join('/')}` : '—'}
Sugestões pendentes =
${(S.lastSug || []).map(x => '- ' + x).join('\n')}` : 'Escolha o seu personagem.';
}
function copyRes() { navigator.clipboard.writeText($('resTxt').value); toast('Resumo copiado'); }
function exportJSON() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = 'acompanhamento-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); }
$('impF').addEventListener('change', e => { const r = new FileReader(); r.onload = () => { try { S = JSON.parse(r.result); save(); location.reload(); } catch { toast('Arquivo inválido'); } }; r.readAsText(e.target.files[0]); });
function resetAll() { if (confirm('Apagar todo o histórico deste navegador?')) { localStorage.removeItem('bggAcomp'); location.reload(); } }
function clickEl(id) { $(id).click(); }


// ---------- CONTE O QUE MUDOU (texto livre → eventos) ----------
let pend = [];
const ctxL = () => ({ me: S.me.name, ref: S.ref.name });
$('cTxt').addEventListener('keydown', e => { if (e.key == 'Enter' && (e.ctrlKey || e.metaKey)) lerTexto(); });
function lerTexto() {
  const t = $('cTxt').value.trim(); if (!t) return;
  pend = window.Leitor.ler(t, ctxL());
  if (!pend.length) { $('cPrev').innerHTML = '<div class="verdict">Não identifiquei nenhuma mudança nesse texto. Tente citar números e nomes: <i>"coloquei 3 em força"</i>, <i>"tenho 5 mil"</i>, <i>"ganhei uma Big House"</i>.</div>'; return; }
  $('cPrev').innerHTML = `<p class="sm" style="color:var(--ink)">Entendi isto. Desmarque o que estiver errado e registre:</p>
   ${pend.map((e, i) => `<label class="ins" style="opacity:1;animation:none;cursor:pointer;align-items:center"><input type="checkbox" checked data-i="${i}" style="width:auto"><span class="e">${ICO[e.tipo] || '•'}</span><div>${esc(window.Leitor.descrever(e, ctxL()))}${e.quem === 'outro' ? ' <span class="pill nt">outra pessoa: não entra na sua ficha</span>' : ''}</div></label>`).join('')}
   <div class="row"><button class="btn" data-onclick="registrarTexto()">Registrar</button><button class="btn gh" data-onclick="limparTexto()">Cancelar</button></div>`;
}
const ICO = { nivel: '⬆️', atributo: '💪', pontos: '🎯', dinheiro: '💵', ouro: '🥇', energia: '⚡', honra: '🎖️', duelos: '⚔️', duelo: '⚔️', comida: '🍝', item: '🎁', venda: '💱', equipou: '🧥', objetivo: '🧭' };
function limparTexto() { pend = []; $('cPrev').innerHTML = ''; }
function registrarTexto() {
  const keep = [...document.querySelectorAll('#cPrev input[data-i]')].filter(c => c.checked).map(c => pend[+c.dataset.i]);
  if (!keep.length) return limparTexto();
  const t = new Date().toISOString();
  // recursos (só do próprio jogador)
  const mine = keep.filter(e => e.quem === 'me'), base = { ...(S.reg.at(-1) || {}) }; let mudou = false;
  const ap = (k, e) => { if (e.valor != null) base[k] = e.valor; else if (e.delta != null) base[k] = (base[k] || 0) + e.delta; mudou = true; };
  mine.forEach(e => { if (e.tipo === 'dinheiro') ap('money', e); if (e.tipo === 'ouro') ap('gold', e); if (e.tipo === 'pontos') ap('free', e); if (e.tipo === 'energia') ap('energy', e); if (e.tipo === 'objetivo') { base.goal = e.valor; mudou = true; } });
  if (mudou) { base.t = t; base.origem = 'texto'; S.reg.push(base); }
  S.diario = S.diario || [];
  S.diario.push({ t, texto: $('cTxt').value.trim(), eventos: keep.map(({ frase, ...e }) => e), lv: last('me')?.lv, b: last('me')?.b });
  S.diario = S.diario.slice(-300); save();
  $('cTxt').value = ''; limparTexto(); toast(keep.length + ' mudança(s) registradas'); rConte();
}
// confere o que a pessoa contou com o que o perfil mostra
const FOOD_EN = [[/macarr/i, /pasta/i], [/caf[eé]/i, /coffee/i], [/cenoura/i, /carrot/i], [/suco/i, /juice/i], [/barra/i, /power bar/i], [/energ[eé]tico/i, /energy drink/i], [/adrenalina/i, /adrenal/i], [/t[oô]nico|fantasma/i, /ghost/i], [/soro|ferro/i, /iron/i], [/sobrecarga/i, /overdrive/i]];
function conferir(ent, e) {
  const p = prof('me'), s = last('me'); if (!p || !s) return null;
  const depois = snaps('me').filter(x => x.t >= ent.t), antes = ent.b;
  const nomes = [...(p.equipped || []), ...(p.grid?.items || [])].map(i => i.name.toLowerCase());
  const idx = ['attack', 'endurance', 'luck', 'toughness'].indexOf(e.attr);
  switch (e.tipo) {
    case 'nivel': { const alvo = e.valor ?? ((ent.lv || 0) + (e.delta || 1)); return s.lv >= alvo ? [true, `nível ${s.lv} na ficha`] : [false, `ficha ainda no nível ${s.lv}`]; }
    case 'atributo': {
      if (e.valor != null) return s.a[idx] >= e.valor ? [true, `${e.nome} total ${s.a[idx]}`] : [false, `${e.nome} total ${s.a[idx]} na ficha`];
      if (!antes || e.delta == null) return null;
      const d = s.b[idx] - antes[idx]; return d >= e.delta ? [true, `${e.nome} base subiu ${d}`] : [false, `${e.nome} base subiu ${d} de ${e.delta}`];
    }
    case 'item': case 'equipou': { const n = e.item.toLowerCase(); const ok = nomes.some(x => x.includes(n) || n.includes(x)); return ok ? [true, 'aparece no perfil'] : [false, 'ainda não aparece equipado (pode estar na bolsa)']; }
    case 'comida': { const m = FOOD_EN.find(([pt]) => pt.test(e.item)); const ok = (p.equipped || []).filter(i => i.place === 'food').some(i => m ? m[1].test(i.name) : i.name.toLowerCase().includes(e.item.toLowerCase())); return ok ? [true, 'comida ativa no perfil'] : [false, 'não aparece entre as comidas ativas']; }
    case 'duelo': { const d = (p.duels?.recent || []).find(x => x.opponent?.name?.toLowerCase() === e.rival.toLowerCase() && Date.parse(x.at) >= Date.parse(ent.t) - 2 * DAY); return d ? (d.won === e.venceu ? [true, 'duelo no histórico'] : [false, 'no histórico o resultado foi o contrário']) : [false, 'não está nos últimos duelos do perfil']; }
  }
  return null;
}
function rConte() {
  const D = (S.diario || []).slice().reverse();
  $('cHist').innerHTML = D.length ? D.slice(0, 15).map(d => `<div style="border-bottom:1px solid #eee3d8;padding:6px 0;color:var(--ink)"><small style="color:var(--mu)">${new Date(d.t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small><br>“${esc(d.texto)}”<br>${d.eventos.map(e => `<span class="pill nt" style="margin:2px 2px 0 0">${esc(window.Leitor.descrever(e, ctxL()))}</span>`).join('')}</div>`).join('') : 'Nada registrado ainda.';
  const linhas = [];
  D.slice(0, 20).forEach(d => d.eventos.filter(e => e.quem === 'me').forEach(e => { const c = conferir(d, e); if (c) linhas.push(`<tr><td>${esc(window.Leitor.descrever(e, ctxL()))}</td><td>${c[0] ? '<span class="pill up">confere</span>' : '<span class="pill dn">pendente</span>'}</td><td>${esc(c[1])}</td></tr>`); }));
  $('cConf').innerHTML = linhas.length ? `<table><tr><th>Você contou</th><th>Status</th><th>Ficha</th></tr>${linhas.slice(0, 20).join('')}</table><p class="sm" style="color:var(--mu);margin-top:6px">A ficha atualiza quando a página ou o robô tiram uma nova foto.</p>` : 'Quando você contar mudanças, eu confiro aqui com o perfil do jogo.';
}
function pendentesTexto() { let n = 0; (S.diario || []).slice(-20).forEach(d => d.eventos.filter(e => e.quem === 'me').forEach(e => { const c = conferir(d, e); if (c && !c[0] && Date.now() - Date.parse(d.t) > 2 * 3600e3) n++; })); return n; }


// ---------- FICHA NO ESTILO DO JOGO (as duas pessoas lado a lado) ----------
const ART = location.hostname.endsWith('badgamegangster.com') ? 'https://jogar.badgamegangster.com/v/ad9db6b2a0a/art/' : RELAY ? RELAY + '/arte/' : '';
const CLS_IMG = { 1: 'ui/lib1/s/557.svg', 2: 'ui/lib1/s/553.svg', 3: 'ui/lib1/s/555.svg' };
const artImg = (path, alt, cls, ic) => ART ? `<img src="${ART}${path}" alt="${esc(alt)}" class="${cls}" data-ic="${ic}">` : `<span class="fx-ic">${ic}</span>`;
const NO_JOGO = location.hostname.endsWith('badgamegangster.com');
const ORDEM = ['VEHICLE', 'HOUSE', 'PET', 'LUXURY', 'BODYGUARD', 'ACCESSORY', 'TATTOO', 'LUCKY_CHARM'];
const ICO_SLOT = { VEHICLE: '🚗', HOUSE: '🏠', PET: '🐯', LUXURY: '💎', BODYGUARD: '🕴️', ACCESSORY: '🧰', TATTOO: '🖋️', LUCKY_CHARM: '🍀', FOOD: '🍝', WEAPON: '🔫', SKILL: '🎓', AMMUNITION: '🧨', SURPRISE: '💥' };
const TIP = {}; let tipN = 0;
// imagens que existem no jogo (catálogo hashes.json de 14/12/2026): liga cada item à melhor versão disponível
const IMGS = new Set('accessory_6_0_1_1,accessory_6_0_2_1,accessory_6_0_3_1,accessory_6_0_4_1,accessory_6_0_5_1,accessory_6_0_6_1,accessory_6_0_7_1,accessory_6_0_8_1,consumables_4_1_1_1,consumables_4_1_1_2,consumables_4_1_1_4,consumables_4_1_2_1,consumables_4_1_2_2,consumables_4_1_2_4,consumables_4_1_3_1,consumables_4_1_3_2,consumables_4_1_3_4,consumables_4_1_4_1,consumables_4_1_4_2,consumables_4_1_4_4,consumables_4_1_5_1,consumables_4_1_5_2,consumables_4_1_5_4,consumables_4_1_6_1,consumables_4_1_6_2,consumables_4_1_6_4,consumables_4_1_7_1,consumables_4_1_7_2,consumables_4_1_7_4,consumables_4_1_8_1,consumables_4_1_8_2,consumables_4_1_8_4,consumables_4_1_9_1,consumables_4_1_9_2,consumables_4_1_9_4,consumables_4_2_10_1,consumables_4_2_10_2,consumables_4_2_10_3,consumables_4_2_10_4,consumables_4_2_11_1,consumables_4_2_11_2,consumables_4_2_11_4,consumables_4_2_20_3,consumables_4_2_20_4,consumables_4_3_14_1,consumables_4_3_14_2,consumables_4_3_14_4,consumables_4_3_15_1,consumables_4_3_15_2,consumables_4_3_15_4,consumables_4_3_16_1,consumables_4_3_16_2,consumables_4_3_16_4,consumables_4_3_17_1,consumables_4_3_17_2,consumables_4_3_17_4,consumables_4_3_18_1,consumables_4_3_18_2,consumables_4_3_18_4,consumables_4_3_19_1,consumables_4_3_19_2,consumables_4_3_19_4,consumables_4_4_12_1,consumables_4_4_12_2,consumables_4_4_12_4,consumables_4_4_13_1,consumables_4_4_13_2,consumables_4_4_13_4,energy_drink_attack,energy_drink_luck,energy_drink_toughness,extra_7_1_1_1,food_2_0_0_0,food_2_0_10_1,food_2_0_11_2,food_2_0_12_2,food_2_0_13_2,food_2_0_14_2,food_2_0_1_1,food_2_0_1_2,food_2_0_2_1,food_2_0_2_2,food_2_0_3_1,food_2_0_3_2,food_2_0_4_1,food_2_0_4_2,food_2_0_5_1,food_2_0_5_2,food_2_0_5_4,food_2_0_6_1,food_2_0_7_1,food_2_0_8_1,food_2_0_9_1,gear_1_1_0_0,gear_1_1_10_1,gear_1_1_11_1,gear_1_1_12_1,gear_1_1_13_1,gear_1_1_14_1,gear_1_1_15_1,gear_1_1_16_1,gear_1_1_17_1,gear_1_1_18_1,gear_1_1_190_1,gear_1_1_191_1,gear_1_1_193_4,gear_1_1_19_1,gear_1_1_1_1,gear_1_1_20_1,gear_1_1_21_1,gear_1_1_22_1,gear_1_1_23_1,gear_1_1_24_1,gear_1_1_25_1,gear_1_1_26_1,gear_1_1_27_1,gear_1_1_28_1,gear_1_1_29_1,gear_1_1_2_1,gear_1_1_30_1,gear_1_1_31_1,gear_1_1_32_1,gear_1_1_33_1,gear_1_1_34_1,gear_1_1_35_1,gear_1_1_36_1,gear_1_1_37_1,gear_1_1_3_1,gear_1_1_4_1,gear_1_1_5_1,gear_1_1_6_1,gear_1_1_7_1,gear_1_1_8_1,gear_1_1_9_1,gear_1_2_0_0,gear_1_2_38_1,gear_1_2_39_1,gear_1_2_40_1,gear_1_2_41_1,gear_1_2_42_1,gear_1_2_43_1,gear_1_2_44_1,gear_1_2_45_1,gear_1_2_46_1,gear_1_2_47_1,gear_1_2_48_1,gear_1_2_49_1,gear_1_2_50_1,gear_1_2_51_1,gear_1_2_52_1,gear_1_2_53_1,gear_1_2_54_1,gear_1_2_55_1,gear_1_2_56_1,gear_1_2_57_1,gear_1_2_58_1,gear_1_3_0_0,gear_1_3_59_1,gear_1_3_60_1,gear_1_3_61_1,gear_1_3_62_1,gear_1_3_63_1,gear_1_3_64_1,gear_1_3_65_1,gear_1_3_66_1,gear_1_3_67_1,gear_1_3_68_1,gear_1_3_69_1,gear_1_3_70_1,gear_1_3_71_1,gear_1_3_72_1,gear_1_3_73_1,gear_1_3_74_1,gear_1_3_75_1,gear_1_3_76_1,gear_1_3_77_1,gear_1_3_78_1,gear_1_4_0_0,gear_1_4_100_1,gear_1_4_101_1,gear_1_4_102_1,gear_1_4_79_1,gear_1_4_80_1,gear_1_4_81_1,gear_1_4_82_1,gear_1_4_83_1,gear_1_4_84_1,gear_1_4_85_1,gear_1_4_86_1,gear_1_4_87_1,gear_1_4_88_1,gear_1_4_89_1,gear_1_4_90_1,gear_1_4_91_1,gear_1_4_92_1,gear_1_4_93_1,gear_1_4_94_1,gear_1_4_95_1,gear_1_4_96_1,gear_1_4_97_1,gear_1_4_98_1,gear_1_4_99_1,gear_1_5_0_0,gear_1_5_103_1,gear_1_5_104_1,gear_1_5_105_1,gear_1_5_106_1,gear_1_5_107_1,gear_1_5_108_1,gear_1_5_109_1,gear_1_5_110_1,gear_1_5_111_1,gear_1_5_112_1,gear_1_5_113_1,gear_1_5_114_1,gear_1_5_115_1,gear_1_5_116_1,gear_1_5_117_1,gear_1_5_118_1,gear_1_5_119_1,gear_1_5_120_1,gear_1_5_121_1,gear_1_5_122_1,gear_1_5_123_1,gear_1_5_124_1,gear_1_5_125_1,gear_1_5_126_1,gear_1_6_0_0,gear_1_6_127_1,gear_1_6_128_1,gear_1_6_129_1,gear_1_6_130_1,gear_1_6_131_1,gear_1_6_132_1,gear_1_6_133_1,gear_1_6_134_1,gear_1_6_135_1,gear_1_6_136_1,gear_1_6_137_1,gear_1_6_138_1,gear_1_6_139_1,gear_1_6_140_1,gear_1_6_141_1,gear_1_6_142_1,gear_1_6_143_1,gear_1_6_144_1,gear_1_6_145_1,gear_1_6_146_1,gear_1_6_147_1,gear_1_6_148_1,gear_1_6_149_1,gear_1_6_192_4,gear_1_7_0_0,gear_1_7_150_1,gear_1_7_151_1,gear_1_7_152_1,gear_1_7_153_1,gear_1_7_154_1,gear_1_7_155_1,gear_1_7_156_1,gear_1_7_157_1,gear_1_7_158_1,gear_1_7_159_1,gear_1_7_160_1,gear_1_7_161_1,gear_1_7_162_1,gear_1_7_163_1,gear_1_7_164_1,gear_1_7_165_1,gear_1_7_166_1,gear_1_7_167_1,gear_1_7_168_1,gear_1_7_169_1,gear_1_7_170_1,gear_1_7_171_1,gear_1_7_172_1,gear_1_8_0_0,gear_1_8_173_1,gear_1_8_174_1,gear_1_8_175_1,gear_1_8_176_1,gear_1_8_177_1,gear_1_8_178_1,gear_1_8_179_1,gear_1_8_180_1,gear_1_8_181_1,gear_1_8_182_1,gear_1_8_183_1,gear_1_8_184_1,gear_1_8_185_1,gear_1_8_186_1,gear_1_8_187_1,gear_1_8_188_1,gear_1_8_189_1,skill_5_0_10_1,skill_5_0_11_1,skill_5_0_12_1,skill_5_0_13_1,skill_5_0_14_1,skill_5_0_15_1,skill_5_0_16_1,skill_5_0_17_1,skill_5_0_18_1,skill_5_0_19_1,skill_5_0_1_1,skill_5_0_2_1,skill_5_0_3_1,skill_5_0_4_1,skill_5_0_5_1,skill_5_0_6_1,skill_5_0_7_1,skill_5_0_8_1,skill_5_0_9_1,weapon_3_0_0_1,weapon_3_1_0_0,weapon_3_1_1_0,weapon_3_1_1_1,weapon_3_1_2_1,weapon_3_1_3_1,weapon_3_1_4_1,weapon_3_1_5_1,weapon_3_1_6_1,weapon_3_1_7_1,weapon_3_1_8_1,weapon_3_2_10_1,weapon_3_2_11_1,weapon_3_2_12_1,weapon_3_2_13_1,weapon_3_2_14_1,weapon_3_2_15_1,weapon_3_2_16_1,weapon_3_2_17_1,weapon_3_2_52_1,weapon_3_2_9_1,weapon_3_3_18_1,weapon_3_3_19_1,weapon_3_3_20_1,weapon_3_3_21_1,weapon_3_3_22_1,weapon_3_3_23_1,weapon_3_3_24_1,weapon_3_3_25_1,weapon_3_3_26_1,weapon_3_3_27_1,weapon_3_3_49_1,weapon_3_3_50_1,weapon_3_3_51_1,weapon_3_4_28_1,weapon_3_4_29_1,weapon_3_4_30_1,weapon_3_4_31_1,weapon_3_4_32_1,weapon_3_4_33_1,weapon_3_4_34_1,weapon_3_4_35_1,weapon_3_4_36_1,weapon_3_4_37_1,weapon_3_4_38_1,weapon_3_4_39_1,weapon_3_4_48_4,weapon_3_5_40_1,weapon_3_5_41_1,weapon_3_5_42_1,weapon_3_5_43_1,weapon_3_5_44_1,weapon_3_5_45_1,weapon_3_5_46_1,weapon_3_5_47_1,weapon_don_sanchez_ak,weapon_don_sanchez_ak_v2,weapon_don_sanchez_ak_v3,weapon_don_sanchez_ak_v4,weapon_don_sanchez_ak_v5'.split(','));
const melhorImg = i => (i.pictures || []).find(p => IMGS.has(p.replace(/\.webp$/, ''))) || (i.pictures || []).at(-1);
function slotImg(i, who) {
  const q = QUAL[i.quality] || QUAL.COMMON, pics = i.pictures || [], pic = melhorImg(i), id = 't' + (++tipN); TIP[id] = { ...i, _who: who };
  const nv = who && S.novos?.[key(S[who].name)]?.[i.name] > Date.now() - 2 * DAY ? ' novo' : '';
  const ic = ICO_SLOT[i.gearSlot] || ICO_SLOT[i.subtype] || ICO_SLOT[i.type] || '📦';
  const sel = i.damageMin != null ? `<span class="fx-dm">${fmt(i.damageMin)}–${fmt(i.damageMax)}</span>` : i.amount > 1 ? `<span class="fx-dm">×${fmt(i.amount)}</span>` : '';
  return `<div class="fx-it${nv}" data-tip="${id}" data-slot="${i.gearSlot || ''}"${['EPIC', 'LEGENDARY', 'UNIQUE'].includes(i.quality) ? ` data-q="${i.quality}"` : ''} style="--q:var(${q[1]})">${sel}${pic && ART ? `<img src="${ART}items/${esc(pic)}" alt="${esc(i.name)}" loading="lazy" data-ic="${ic}" data-alt="${esc(pics.slice(1).join('|'))}">` : `<span class="fx-ic">${ic}</span>`}</div>`;
}
function tipHTML(i) {
  const q = QUAL[i.quality] || QUAL.COMMON;
  const tipo = i.gearSlot ? SLOT[i.gearSlot] : SUB[i.subtype] || i.type;
  const linhas = [];
  ATK.forEach((k, n) => { if (i.bonus?.[k]) linhas.push(`${AL[n]} <b>+${fmt(i.bonus[k])}</b>`); if (i.percent?.[k]) linhas.push(`${AL[n]} <b>${i.percent[k] > 0 ? '+' : ''}${i.percent[k]}%</b>`); });
  if (i.damageMin != null) linhas.unshift(`Dano <b>${fmt(i.damageMin)} – ${fmt(i.damageMax)}</b>`);
  (i.effects || []).forEach(e => linhas.push(effTxt(e)));
  if (i.gearSlot && i._who) { const o = i._who === 'me' ? 'ref' : 'me', x = gearOf(prof(o)).find(g => g.gearSlot === i.gearSlot); if (x && S[o].name) { const d = isum(i) - isum(x); linhas.push(`<hr style="border:0;border-top:1px dashed #d9cfc4;margin:4px 0"><small>${esc(S[o].name)}: ${esc(x.name)} (nív. ${x.level})</small><br>${d === 0 ? 'mesmo total de atributos' : `<b style="color:${d > 0 ? 'var(--ok)' : 'var(--win-red)'}">${d > 0 ? '+' : ''}${fmt(d)}</b> de atributos ${d > 0 ? 'a mais' : 'a menos'} que o dele(a)`}`); } }
  return `<div class="tt-h" style="background:var(${q[1]})">${esc(i.name)}</div><div class="tt-b"><small>${esc(tipo || '')} · ${q[0]}${i.level ? ' · nível ' + i.level : ''}${i.amount > 1 ? ' · ×' + i.amount : ''}</small>${linhas.map(l => `<div>${l}</div>`).join('') || '<div>sem bônus de atributo</div>'}</div>`;
}
function fichaJogo(who) {
  const p = prof(who), s = last(who); if (!p || !s) return `<div class="fx vazio">${who === 'ref' ? 'Escolha a referência no topo.' : 'Escolha o seu personagem no topo.'}</div>`;
  const c = CLS[p.class] || {}, gear = gearOf(p), food = foodOf(p), g = p.grid || { columns: 0, rows: 0, items: [] };
  const porSlot = Object.fromEntries(gear.map(i => [i.gearSlot, i]));
  const cel = 34;
  return `<div class="fx" style="--cc:${c.cor || 'var(--win-red)'}">
   <div class="fx-top">${NO_JOGO ? `<div class="fx-av fx-avj"><iframe src="https://jogar.badgamegangster.com/perfil?nome=${encodeURIComponent(p.name)}&lang=pt" loading="lazy" tabindex="-1" title="Avatar de ${esc(p.name)}"></iframe></div>` : ''}<div class="fx-av${NO_JOGO ? ' fx-off' : ''}"${ART ? ` style="background-image:url(${ART}bg/0_49.webp)"` : ''}>${artImg(CLS_IMG[p.class] || CLS_IMG[1], c.n || '', 'fx-cl', c.ico || '🕴️')}<b>${p.level}</b></div>
    <div class="fx-id"><div class="fx-nm">${esc(p.name)} ${artImg(CLS_IMG[p.class] || CLS_IMG[1], c.n || '', 'fx-cls', '')}</div><small>${esc(p.family?.name || p.family || 'sem família')} · ${c.n || ''} · rank ${fmt(p.rank)} · honra ${fmt(p.honor)}</small>
     <table class="fx-at">${AL.map((l, n) => `<tr><td>${l}</td><td>${fmt(s.a[n])}</td></tr>`).join('')}</table></div></div>
   <div class="fx-sec">Equipamento</div>
   <div class="fx-gear">${ORDEM.map(k => porSlot[k] ? slotImg(porSlot[k], who) : `<div class="fx-it vz" title="${SLOT[k]} vazio"><span class="fx-ic">${ICO_SLOT[k]}</span></div>`).join('')}</div>
   <div class="fx-food">${[0, 1, 2].map(n => food[n] ? slotImg(food[n], who) : '<div class="fx-it vz" title="comida vazia"><span class="fx-ic">🍽️</span></div>').join('')}
    <div class="fx-sd">${(() => { const w = (g.items || []).filter(i => i.type === 'WEAPON').sort((a, b) => b.damageMax - a.damageMax)[0]; return w ? `Arma <b>${esc(w.name)}</b> ${fmt(w.damageMin)}–${fmt(w.damageMax)}<br>` : ''; })()}Vida <b>${fmt(s.hp)}</b><br>Dano <b>${fmt(s.dmg)}</b><br>Crít. <b>${fmt(s.crit, 1)}%</b> · Res. <b>${fmt(s.res, 1)}%</b></div></div>
   <div class="fx-sec">Equipamentos de combate <small>${g.columns}×${g.rows}</small></div>
   <div class="fx-grid" style="grid-template-columns:repeat(${g.columns},1fr);grid-template-rows:repeat(${g.rows},1fr);aspect-ratio:${g.columns}/${g.rows};background-size:calc(100% / ${g.columns}) calc(100% / ${g.rows})">
    ${(g.items || []).map(i => `<div class="fx-gi" data-t="${i.type}" style="grid-column:${i.x + 1}/span ${i.w};grid-row:${i.y + 1}/span ${i.h}">${slotImg(i, who)}</div>`).join('')}</div>
  </div>`;
}
function fichasLado(alvo) {
  const el = $(alvo); if (!el) return;
  el.innerHTML = `<div class="fx-par">${fichaJogo('me')}${fichaJogo('ref')}</div>`;
  el.querySelectorAll('img[data-ic]').forEach(im => im.addEventListener('error', () => { const alt = (im.dataset.alt || '').split('|').filter(Boolean); if (alt.length) { im.dataset.alt = alt.slice(1).join('|'); im.src = ART + 'items/' + alt[0]; } else im.outerHTML = `<span class="fx-ic">${im.dataset.ic}</span>`; }));
}
// balão ao passar o mouse (ou tocar)
(() => {
  const tt = document.createElement('div'); tt.className = 'fx-tt'; document.body.appendChild(tt);
  const show = (el, x, y) => { const i = TIP[el.dataset.tip]; if (!i) return; tt.innerHTML = tipHTML(i); tt.style.display = 'block'; const w = tt.offsetWidth, h = tt.offsetHeight; tt.style.left = Math.min(x + 14, innerWidth - w - 8) + 'px'; tt.style.top = (y + 14 + h > innerHeight ? y - h - 10 : y + 14) + 'px'; };
  document.addEventListener('mousemove', e => { const el = e.target.closest?.('[data-tip]'); el ? show(el, e.clientX, e.clientY) : tt.style.display = 'none'; });
  document.addEventListener('touchstart', e => { const el = e.target.closest?.('[data-tip]'); if (el) { const t = e.touches[0]; show(el, t.clientX, t.clientY); } else tt.style.display = 'none'; }, { passive: true });
})();

// ---------- cliques sem script inline (compatível com a CSP do site) ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-onclick]'); if (!el) return; e.preventDefault();
  const m = el.getAttribute('data-onclick').match(/^(\w+)\((.*)\)$/); if (!m || typeof window[m[1]] != 'function') return;
  window[m[1]](...(m[2] ? m[2].split(',').map(a => a.trim().replace(/^'|'$/g, '')) : []));
});

// ---------- início e atualização automática ----------
if (typeof AREAS == 'undefined') go(S.tab || 'painel');
(async () => { await refresh('me'); await refresh('ref'); })();
setInterval(() => { if (!document.hidden) { refresh('me'); refresh('ref'); } }, 10 * 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me.at && Date.now() - Date.parse(S.me.at) > 10 * 60e3) { refresh('me'); refresh('ref'); } });
