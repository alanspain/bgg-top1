// ===================================================================
// Camada de progressão: 4 áreas, próximo passo, missões, metas, linha do
// tempo automática, marcos, simulador "e se", ranking da ferramenta,
// imagem para compartilhar, lembrete, primeira visita e modo compacto.
// Carrega depois do app.js e usa as funções dele.
// ===================================================================
S.miss = S.miss || {}; S.metas = S.metas || []; S.auto = S.auto || {}; S.marcos = S.marcos || {}; S.novos = S.novos || {};
const hid = t => { let h = 0; for (const c of String(t).replace(/<[^>]+>/g, '').replace(/[\d.,%+−-]+/g, '#')) h = (h * 31 + c.charCodeAt(0)) | 0; return 'm' + (h >>> 0).toString(36); };
const plain = t => String(t).replace(/<[^>]+>/g, '');
const hoje = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

// ---------- 4 áreas ----------
const AREAS = [
  ['eu', 'Eu', [['inicio', 'Próximo passo'], ['sug', 'Missões'], ['conte', 'Conte o que mudou'], ['painel', 'Ficha e variação']]],
  ['evol', 'Evolução', [['metas', 'Metas'], ['linha', 'Linha do tempo'], ['evo', 'Gráfico'], ['est', 'Estimativas'], ['marcos', 'Marcos']]],
  ['cmp', 'Comparar', [['ref', 'Você × referência'], ['sim', 'Simulador “e se”'], ['duelos', 'Duelos'], ['rank', 'Ranking da ferramenta']]],
  ['aj', 'Ajustes', [['ajustes', 'Personagens e dados'], ['reg', 'Recursos']]],
];
const areaOf = m => AREAS.find(a => a[0] === m || a[2].some(s => s[0] === m));
S.areaTab = S.areaTab || {};
$('nav').innerHTML = AREAS.map(a => `<button data-m="${a[0]}"><span class="n">${({eu:'🕴️',evol:'📈',cmp:'⚔️',aj:'⚙️'})[a[0]]}</span>${a[1]}</button>`).join('');
const subnav = document.createElement('div'); subnav.id = 'subnav'; document.querySelector('main').prepend(subnav);
subnav.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.m); });
const go0 = go;
window.go = function (m) {
  const a = areaOf(m) || AREAS[0]; if (m === a[0]) m = S.areaTab[a[0]] || a[2][0][0];
  S.areaTab[a[0]] = m;
  subnav.innerHTML = a[2].map(s => `<button data-m="${s[0]}" class="${s[0] === m ? 'on' : ''}">${s[1]}</button>`).join('');
  go0(m);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.m === a[0]));
  if (innerWidth < 860) scrollTo({ top: 0, behavior: 'smooth' });
};
const render0 = render;
window.render = function (m = S.tab || 'inicio') {
  render0(m);
  ({ inicio: rInicio, metas: rMetas, linha: rLinha, marcos: rMarcos, sim: rSim, rank: rRank, ajustes: rAjustes })[m]?.();
  pickBar(); checkMarcos();
};

// ---------- personagens escolhidos viram uma barra compacta ----------
function pickBar() {
  const pc = $('pickCard'); let mini = $('pickMini');
  if (!mini) { mini = document.createElement('div'); mini.id = 'pickMini'; pc.prepend(mini); }
  const ok = S.me.name && S.ref.name && !S.pickOpen; pc.classList.toggle('mini', !!ok);
  mini.innerHTML = ok ? `<span>🕴️ <b>${esc(S.me.name)}</b> <span class="sm">nív. ${last('me')?.lv ?? '—'}</span></span><span class="vs">×</span><span>🎯 <b>${esc(S.ref.name)}</b> <span class="sm">nív. ${last('ref')?.lv ?? '—'}</span></span><button class="btn gh sm2" data-onclick="trocar()">Trocar</button>` : '';
}
function trocar() { S.pickOpen = true; pickBar(); $('meName').focus(); }
const pick0 = pick; window.pick = async who => { S.pickOpen = false; await pick0(who); pickBar(); };

// ---------- missões (sugestões com Feito / Ignorar) ----------
const ativa = o => { const st = S.miss[hid(o.txt)]; return !st || (st.s === 'ignorado' && Date.now() - st.t > 7 * DAY) || (st.s === 'feito' && Date.now() - st.t > 3 * DAY); };
const PRI = { 3: ['Alta', 'dn'], 2: ['Média', 'nt'], 1: ['Dica', 'up'] };
function missaoHTML(o, i, grande) {
  const id = hid(o.txt);
  return `<div class="ins miss${grande ? ' grande' : ''}" style="animation-delay:${i * .05}s" id="ms-${id}"><span class="e">${o.ico}</span><div style="flex:1"><span class="pill ${PRI[o.pri][1]}">${PRI[o.pri][0]}</span> ${o.txt}
   <div class="row" style="margin-top:8px"><button class="btn sm2" data-onclick="missao('${id}','feito')">✔ Feito</button><button class="btn gh sm2" data-onclick="missao('${id}','ignorado')">Ignorar por 7 dias</button></div></div></div>`;
}
function renderMissoes(out) {
  const at = out.filter(ativa), fe = out.filter(o => !ativa(o));
  $('sug').innerHTML = (at.length ? at.map((o, i) => missaoHTML(o, i)).join('') : '<div class="verdict">Nenhuma missão pendente. Volte depois da próxima foto da ficha.</div>')
    + (fe.length ? `<details class="card" style="padding-top:12px"><summary class="sm">Concluídas ou ignoradas (${fe.length})</summary>${fe.map(o => { const st = S.miss[hid(o.txt)]; return `<div class="ins" style="opacity:.6;animation:none"><span class="e">${st.s === 'feito' ? '✔' : '⏭️'}</span><div>${o.txt}<br><small>${st.s} em ${new Date(st.t).toLocaleDateString('pt-BR')} · <a href="#" data-onclick="missao('${hid(o.txt)}','volta')">desfazer</a></small></div></div>`; }).join('')}</details>` : '');
}
function missao(id, s) {
  const o = (window.SUGS || []).find(x => hid(x.txt) === id);
  if (s === 'volta') delete S.miss[id];
  else {
    S.miss[id] = { s, t: Date.now() };
    if (s === 'feito' && o) { S.diario = S.diario || []; S.diario.push({ t: new Date().toISOString(), texto: 'Missão cumprida: ' + plain(o.txt).slice(0, 160), eventos: [] }); confete(); toast('Missão cumprida!'); }
  }
  save(); const el = $('ms-' + id);
  if (el && s !== 'volta') { el.classList.add('saindo'); setTimeout(() => render(), 350); } else render();
}

// ---------- INÍCIO: meu próximo passo ----------
function rInicio() {
  const s = last('me');
  if (!s) { $('iniPasso').innerHTML = `<div class="passo"><span class="e">👋</span><div><h3>Comece pelo seu personagem</h3><p>Digite o seu nome do jogo no topo e escolha uma referência: alguém que você quer alcançar. Eu sugiro uma se você não souber.</p><button class="btn" data-onclick="tour()">Me mostre como funciona</button></div></div>`; $('iniMeio').innerHTML = ''; $('fxInicio').innerHTML = ''; return; }
  if (!window.SUGS) rSug();
  const fila = (window.SUGS || []).filter(ativa), o = fila[0];
  $('iniPasso').innerHTML = o ? `<div class="passo" id="ms-${hid(o.txt)}"><span class="e">${o.ico}</span><div><small class="sm">SEU PRÓXIMO PASSO · ${fila.length > 1 ? `mais ${fila.length - 1} na fila` : 'último da fila'}</small><p>${o.txt}</p>
    <div class="row"><button class="btn" data-onclick="missao('${hid(o.txt)}','feito')">✔ Feito</button><button class="btn gh" data-onclick="missao('${hid(o.txt)}','ignorado')">Pular</button><button class="btn gh" data-onclick="go('sug')">Ver todas</button></div></div></div>`
    : `<div class="passo"><span class="e">🏁</span><div><h3>Tudo em dia</h3><p>Você cumpriu as missões de agora. Conte o que mudou ou volte depois da próxima foto da ficha.</p></div></div>`;
  const metas = S.metas.slice(0, 2).map(metaHTML).join('') || `<p class="sm">Nenhuma meta. <a href="#" data-onclick="go('metas')">Criar uma meta</a></p>`;
  const lin = (S.auto[key(S.me.name)] || []).slice(-4).reverse().map(e => `<div class="tl-mini"><span>${e.ico}</span>${esc(e.txt)}<small>${quando(e.t)}</small></div>`).join('') || '<p class="sm">As mudanças da sua ficha aparecem aqui sozinhas.</p>';
  const R = last('ref'), d7 = ago('me', 7 * DAY);
  $('iniMeio').innerHTML = `<div class="grid3">
   <div class="card"><h3>Metas</h3>${metas}</div>
   <div class="card"><h3>Mudou recentemente</h3>${lin}<a href="#" class="sm" data-onclick="go('linha')">linha do tempo completa →</a></div>
   <div class="card"><h3>Esta semana</h3>
    <div class="mini-k"><b>${d7 ? sgn(s.lv - d7.lv) : '—'}</b><span>níveis</span></div><div class="mini-k"><b>${d7 ? sgn(sum(s.b) - sum(d7.b)) : '—'}</b><span>pontos base</span></div>
    <div class="mini-k"><b>${sequencia()}</b><span>dias seguidos usando</span></div>
    ${R ? `<div class="mini-k"><b>${fmt(Math.max(0, R.lv - s.lv))}</b><span>níveis até ${esc(S.ref.name)}</span></div>` : ''}
    <div class="row"><button class="btn gh sm2" data-onclick="compartilhar()">📸 Compartilhar ficha</button></div></div></div>`;
  fichasLado('fxInicio');
}
function quando(t) { const d = (Date.now() - Date.parse(t)) / 36e5; return d < 1 ? 'agora há pouco' : d < 24 ? `há ${Math.round(d)} h` : `há ${Math.round(d / 24)} d`; }
function sequencia() {
  const dias = new Set([...(S.diario || []).map(d => hoje(Date.parse(d.t))), ...Object.values(S.miss).filter(m => m.s === 'feito').map(m => hoje(m.t)), ...(S.visitas || [])]);
  let n = 0, t = Date.now(); while (dias.has(hoje(t))) { n++; t -= DAY; } return n;
}
S.visitas = [...new Set([...(S.visitas || []), hoje()])].slice(-60);

// ---------- METAS ----------
const META_TIPOS = [['lv', 'Nível'], ['b0', 'Força base'], ['b1', 'Físico base'], ['b2', 'Sorte base'], ['b3', 'Tenacidade base'], ['base', 'Atributos base (soma)'], ['hp', 'Vida'], ['dmg', 'Dano'], ['honor', 'Honra'], ['wr', 'Vitórias em duelos (%)']];
function metaHTML(m) {
  const s = last('me'), nome = META_TIPOS.find(x => x[0] === m.k)?.[1] || m.k; if (!s) return '';
  const cur = V[m.k](s) ?? 0, p = Math.max(0, Math.min(1, (cur - m.ini) / ((m.alvo - m.ini) || 1))), r = rate('me', V[m.k], 14);
  const falta = m.alvo - cur, dias = r && r.v > 0 ? falta / r.v : null, prev = dias != null ? Date.now() + dias * DAY : null;
  const st = p >= 1 ? ['up', 'Batida!'] : !prev ? ['nt', 'sem ritmo ainda'] : m.ate && prev > Date.parse(m.ate) + DAY ? ['dn', 'atrasada'] : ['up', 'no ritmo'];
  return `<div class="meta"><div class="meta-t"><b>${nome}: ${fmt(m.alvo)}</b><span class="pill ${st[0]}">${st[1]}</span></div>
   <div class="bar"><i style="--p:${(p * 100).toFixed(1)}%"></i></div>
   <small class="sm">${fmt(cur, m.k === 'wr' ? 1 : 0)} de ${fmt(m.alvo)} · ${p >= 1 ? 'concluída' : prev ? `chega por volta de ${new Date(prev).toLocaleDateString('pt-BR')}` : 'preciso de mais fotos para prever'}${m.ate ? ` · prazo ${new Date(m.ate + 'T12:00').toLocaleDateString('pt-BR')}` : ''}</small></div>`;
}
function rMetas() {
  const s = last('me');
  $('metaTipo').innerHTML = META_TIPOS.map(t => `<option value="${t[0]}">${t[1]}${s ? ` (agora ${fmt(V[t[0]](s), t[0] === 'wr' ? 1 : 0)})` : ''}</option>`).join('');
  $('metaLista').innerHTML = S.metas.length ? S.metas.map((m, i) => `<div class="card meta-card">${metaHTML(m)}<a href="#" class="sm" data-onclick="apagaMeta('${i}')">remover</a></div>`).join('') : '<p class="sm">Crie a primeira meta acima. Eu acompanho e aviso quando estiver atrasada.</p>';
}
function criaMeta() {
  const s = last('me'); if (!s) return toast('Escolha o seu personagem primeiro');
  const k = $('metaTipo').value, alvo = +$('metaAlvo').value; if (!alvo) return toast('Informe o valor da meta');
  S.metas.push({ k, alvo, ini: V[k](s) ?? 0, t0: Date.now(), ate: $('metaAte').value || null }); save(); $('metaAlvo').value = ''; toast('Meta criada'); render();
}
function apagaMeta(i) { S.metas.splice(+i, 1); save(); render(); }

// ---------- LINHA DO TEMPO automática ----------
function diffs(a, b, pa, pb) {
  const ev = [], add = (ico, txt) => ev.push({ t: b.t, ico, txt });
  if (b.lv > a.lv) add('⬆️', `Subiu para o nível ${b.lv}`);
  b.b.forEach((v, i) => { const d = v - a.b[i]; if (d && Math.sign(b.a[i] - a.a[i]) === Math.sign(d)) add(d > 0 ? '💪' : '🔻', `${AL[i]} base ${sgn(d)} (agora ${fmt(v)})`); });
  if (a.rank && b.rank && a.rank !== b.rank && Math.abs(a.rank - b.rank) >= 3) add(b.rank < a.rank ? '🏆' : '📉', `Ranking: ${a.rank}º → ${b.rank}º`);
  if (b.dw != null && a.dw != null && b.dt - a.dt > 0) add('⚔️', `${b.dt - a.dt} duelo(s): ${b.dw - a.dw} vitória(s)`);
  if (pa && pb) {
    const g = p => Object.fromEntries(gearOf(p).map(i => [i.gearSlot, i])), ga = g(pa), gb = g(pb);
    Object.keys(gb).forEach(k => { if (ga[k]?.name !== gb[k].name) add('🎁', `${SLOT[k]}: ${ga[k] ? esc(ga[k].name) + ' → ' : ''}${gb[k].name} (${QUAL[gb[k].quality]?.[0] || ''})`); });
    const fa = foodOf(pa).map(i => i.name).sort().join(), fb = foodOf(pb).map(i => i.name).sort().join(); if (fa !== fb && fb) add('🍝', `Comidas: ${foodOf(pb).map(i => i.name).join(', ')}`);
    const wa = new Set((pa.grid?.items || []).map(i => i.name)); (pb.grid?.items || []).filter(i => !wa.has(i.name)).forEach(i => add(i.type === 'WEAPON' ? '🔫' : '🧳', `Novo na grade: ${i.name}${i.damageMin != null ? ` (${i.damageMin}–${i.damageMax})` : ''}`));
  }
  return ev;
}
function novosItens(k, pa, pb) {
  if (!pa || !pb) return; const ant = new Set([...(pa.equipped || []), ...(pa.grid?.items || [])].map(i => i.name));
  [...(pb.equipped || []), ...(pb.grid?.items || [])].forEach(i => { if (!ant.has(i.name)) { S.novos[k] = S.novos[k] || {}; S.novos[k][i.name] = Date.now(); } });
}
const merge0 = merge;
window.merge = function (name, hist, p) {
  const k = key(name), antes = S.snaps[k]?.at(-1), pa = S.prof[k];
  merge0(name, hist, p);
  const arr = S.snaps[k] || [], depois = arr.at(-1);
  S.auto[k] = S.auto[k] || [];
  if (!S.auto[k].length && arr.length > 1) { for (let i = 1; i < arr.length; i++) S.auto[k].push(...diffs(arr[i - 1], arr[i])); }
  else if (antes && depois && antes.t !== depois.t) { S.auto[k].push(...diffs(antes, depois, pa, p || S.prof[k])); novosItens(k, pa, p); }
  S.auto[k] = S.auto[k].slice(-400);
};
let linhaQuem = 'me';
function rLinha() {
  $('linQuem').innerHTML = ['me', 'ref'].map(w => `<button class="chip ${w === linhaQuem ? 'on' : ''}" data-onclick="linhaDe('${w}')">${esc(S[w].name || (w === 'me' ? 'Você' : 'Referência'))}</button>`).join('');
  const ev = (S.auto[key(S[linhaQuem].name)] || []).slice().reverse(), dias = {};
  ev.forEach(e => (dias[hoje(Date.parse(e.t))] = dias[hoje(Date.parse(e.t))] || []).push(e));
  $('linha').innerHTML = Object.keys(dias).length ? Object.entries(dias).slice(0, 30).map(([d, es]) => `<div class="tl-dia"><div class="tl-d">${new Date(d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</div>${es.map((e, i) => `<div class="tl-e" style="animation-delay:${i * .03}s"><span>${e.ico}</span><div>${esc(e.txt)}<small>${new Date(e.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small></div></div>`).join('')}</div>`).join('')
    : '<p class="sm">Ainda sem mudanças registradas. A cada foto da ficha (página aberta ou robô de hora em hora) eu comparo com a anterior e anoto aqui.</p>';
}
function linhaDe(w) { linhaQuem = w; rLinha(); }

// ---------- MARCOS ----------
const MARCOS = [
  ['seq3', '🔥', '3 dias seguidos', 'Usou a ferramenta 3 dias seguidos', () => sequencia() >= 3],
  ['seq7', '🔥', '7 dias seguidos', 'Uma semana inteira acompanhando', () => sequencia() >= 7],
  ['miss1', '✔', 'Primeira missão', 'Cumpriu a primeira missão', () => Object.values(S.miss).some(m => m.s === 'feito')],
  ['miss10', '🎖️', '10 missões', 'Cumpriu 10 missões', () => Object.values(S.miss).filter(m => m.s === 'feito').length >= 10],
  ['meta1', '🎯', 'Meta batida', 'Bateu uma meta', () => S.metas.some(m => { const s = last('me'); return s && (V[m.k](s) ?? 0) >= m.alvo; })],
  ['conta1', '💬', 'Contou a primeira mudança', 'Usou o Conte o que mudou', () => (S.diario || []).some(d => d.eventos?.length)],
  ['epico', '🟥', 'Primeiro épico', 'Tem um item Épico ou melhor', () => { const p = prof('me'); return [...(p?.equipped || []), ...(p?.grid?.items || [])].some(i => ['EPIC', 'LEGENDARY', 'UNIQUE'].includes(i.quality)); }],
  ['lend', '🟪', 'Lendário', 'Tem um item Lendário ou Único', () => { const p = prof('me'); return [...(p?.equipped || []), ...(p?.grid?.items || [])].some(i => ['LEGENDARY', 'UNIQUE'].includes(i.quality)); }],
  ['cheio', '🧰', 'Equipamento completo', 'Os 8 espaços de equipamento ocupados', () => gearOf(prof('me')).length >= 8],
  ['comida', '🍝', 'Barriga cheia', '3 comidas ativas', () => (last('me')?.food || 0) >= 3],
  ['lv25', '⭐', 'Nível 25', '', () => (last('me')?.lv || 0) >= 25], ['lv50', '⭐', 'Nível 50', '', () => (last('me')?.lv || 0) >= 50],
  ['lv75', '🌟', 'Nível 75', '', () => (last('me')?.lv || 0) >= 75], ['lv100', '💫', 'Nível 100', '', () => (last('me')?.lv || 0) >= 100],
  ['d100', '⚔️', '100 vitórias', '100 duelos vencidos', () => (last('me')?.dw || 0) >= 100], ['d500', '🗡️', '500 vitórias', '500 duelos vencidos', () => (last('me')?.dw || 0) >= 500],
  ['passou', '🚀', 'Passou a referência', 'Mais pontos base por nível que a referência em algum atributo', () => { const s = last('me'), R = last('ref'); return s && R && s.b.some((v, i) => v / s.lv > R.b[i] / R.lv); }],
];
function checkMarcos() {
  if (!last('me')) return; const novos = [];
  MARCOS.forEach(m => { if (!S.marcos[m[0]] && m[4]()) { S.marcos[m[0]] = Date.now(); novos.push(m); } });
  if (!S.marcosIni) { S.marcosIni = 1; save(); return; } // primeira vez: só registra o que já tinha
  if (novos.length) { save(); confete(); toast(`${novos[0][1]} Marco: ${novos[0][2]}`); }
}
function rMarcos() {
  const n = MARCOS.filter(m => S.marcos[m[0]]).length;
  $('marcos').innerHTML = `<p class="sm">${n} de ${MARCOS.length} conquistados</p><div class="bar" style="margin-bottom:14px"><i style="--p:${n / MARCOS.length * 100}%"></i></div><div class="marcos">${MARCOS.map((m, i) => `<div class="marco ${S.marcos[m[0]] ? 'on' : ''}" style="animation-delay:${i * .03}s"><span>${m[1]}</span><b>${m[2]}</b><small>${m[3] || ''}${S.marcos[m[0]] ? `<br>${new Date(S.marcos[m[0]]).toLocaleDateString('pt-BR')}` : ''}</small></div>`).join('')}</div>`;
}

// ---------- SIMULADOR "e se" ----------
function pctDe(p) { const pct = [0, 0, 0, 0]; [...(p?.grid?.items || []), ...(p?.equipped || [])].filter(i => i.active !== false).forEach(i => ATK.forEach((k, n) => pct[n] += i.percent?.[k] || 0)); return pct; }
function orcamento() { const r = S.reg.at(-1) || {}; return (r.free || 0) + Math.floor(Math.max(0, (r.money || 0) - (r.reserve || 0)) / PONTO); }
function simCalc(dv) {
  const s = last('me'), p = prof('me'), R = last('ref'), pct = pctDe(p);
  const a = s.a.map((v, i) => v + dv[i] * (1 + pct[i] / 100));
  const o = { hp: s.hp * a[1] / (s.a[1] || 1), dmg: s.dmg * a[0] / (s.a[0] || 1), crit: Math.min(50, s.crit * a[2] / (s.a[2] || 1)), res: Math.min(40, s.res * a[3] / (s.a[3] || 1)), a };
  if (R) { const meu = o.dmg * (1 + o.crit / 100 * (1 - R.res / 100)), dele = R.dmg * (1 + R.crit / 100 * (1 - o.res / 100)); o.eu = Math.ceil(R.hp / meu); o.ele = Math.ceil(o.hp / dele); }
  return o;
}
function rSim() {
  const s = last('me'); if (!s) { $('simRes').innerHTML = '<p class="sm">Escolha o seu personagem.</p>'; $('simSl').innerHTML = ''; return; }
  const orc = orcamento(), max = Math.max(orc, 30);
  $('simOrc').innerHTML = orc ? `Você tem <b>${orc} pontos</b> para usar (pontos grátis + dinheiro registrado ÷ ${fmt(PONTO)} $).` : `Registre dinheiro e pontos grátis em <a href="#" data-onclick="go('reg')">Recursos</a> para eu usar o seu orçamento real. Por enquanto, simule até ${max} pontos.`;
  $('simSl').innerHTML = AL.map((l, i) => `<label class="sl"><span>${l} <small>base ${fmt(s.b[i])}</small></span><input type="range" min="0" max="${max}" value="0" data-i="${i}"><b id="slv${i}">+0</b></label>`).join('');
  $('simSl').querySelectorAll('input').forEach(r => r.addEventListener('input', () => simUpd()));
  simUpd();
}
function simVals() { return [0, 1, 2, 3].map(i => +document.querySelector(`#simSl input[data-i="${i}"]`).value); }
function simUpd() {
  const s = last('me'), R = last('ref'), dv = simVals(), tot = dv.reduce((a, b) => a + b, 0), orc = orcamento();
  dv.forEach((v, i) => $('slv' + i).textContent = '+' + v);
  const a = simCalc([0, 0, 0, 0]), b = simCalc(dv);
  const linha = (n, x, y, d = 0, bom = 1) => `<tr><td>${n}</td><td>${fmt(x, d)}</td><td><b>${fmt(y, d)}</b> ${pill(y - x, bom, d)}</td></tr>`;
  $('simRes').innerHTML = `<p class="sm">${tot} ponto(s) · custo ${fmt(Math.max(0, tot - ((S.reg.at(-1) || {}).free || 0)) * PONTO)} $${orc && tot > orc ? ' · <b style="color:var(--win-red)">acima do seu orçamento</b>' : ''}</p>
   <table><tr><th></th><th>Hoje</th><th>Com a simulação</th></tr>${linha('Vida', a.hp, b.hp)}${linha('Dano', a.dmg, b.dmg)}${linha('Crítico %', a.crit, b.crit, 1)}${linha('Resist. a crítico %', a.res, b.res, 1)}</table>
   ${R ? `<div class="duelo-sim"><div><small>Você derruba ${esc(S.ref.name)} em</small><b>${fmt(b.eu)}</b><small>golpes ${b.eu < a.eu ? `<span class="pill up">${a.eu - b.eu} a menos</span>` : ''}</small></div><div class="vs">×</div><div><small>${esc(S.ref.name)} derruba você em</small><b>${fmt(b.ele)}</b><small>golpes ${b.ele > a.ele ? `<span class="pill up">${b.ele - a.ele} a mais</span>` : ''}</small></div></div>
   <p class="sm" style="color:var(--mu)">Estimativa simples: dano por golpe com chance de crítico (dobro) descontada a resistência do outro; esquiva, armas e consumíveis ficam de fora. Serve para comparar divisões de pontos, não para prever o resultado.</p>` : ''}`;
}
function simAuto() {
  const s = last('me'); if (!s) return; const R = last('ref'), n = orcamento() || 10, dv = [0, 0, 0, 0];
  for (let k = 0; k < n; k++) {
    let best = 0, bv = -Infinity;
    for (let i = 0; i < 4; i++) { const t = dv.slice(); t[i]++; const o = simCalc(t); const v = R ? o.ele / o.eu * 1000 + o.ele - o.eu : o.hp / s.hp + o.dmg / s.dmg; if (v > bv) { bv = v; best = i; } }
    dv[best]++;
  }
  dv.forEach((v, i) => { const r = document.querySelector(`#simSl input[data-i="${i}"]`); r.max = Math.max(+r.max, v); r.value = v; });
  simUpd(); toast('Divisão sugerida para ' + n + ' pontos');
}
function simZera() { document.querySelectorAll('#simSl input').forEach(r => r.value = 0); simUpd(); }

// ---------- RANKING da ferramenta ----------
let rankCache = null;
async function rRank() {
  if (rankCache && Date.now() - rankCache.t < 10 * 60e3) return pintaRank(rankCache.rows);
  $('rank').innerHTML = '<p class="sm"><span class="spin"></span> Juntando o histórico de quem usa a ferramenta…</p>';
  try {
    const lista = (await getJSON(`https://raw.githubusercontent.com/${REPO}/main/acompanhados.json?t=${Date.now()}`)).personagens.slice(0, 80);
    const rows = [], fila = lista.slice();
    await Promise.all(Array.from({ length: 6 }, async () => { while (fila.length) { const n = fila.shift(); try { const d = await getJSON(RAW + encodeURIComponent(key(n)) + '.json'); const h = d.historico || []; if (!h.length) continue; const a = h.at(-1), t = Date.parse(a.t) - 7 * DAY; let b = h[0]; for (const x of h) if (Date.parse(x.t) <= t) b = x; rows.push({ n: d.nome || n, lv: a.lv, cls: a.cls, dl: a.lv - b.lv, db: sum(a.b) - sum(b.b), dias: (Date.parse(a.t) - Date.parse(b.t)) / DAY }); } catch { } } }));
    rankCache = { t: Date.now(), rows }; pintaRank(rows);
  } catch { $('rank').innerHTML = '<p class="sm">Não consegui ler a lista agora. Tente de novo em instantes.</p>'; }
}
let rankPor = 'db';
function pintaRank(rows) {
  const r = rows.slice().sort((a, b) => b[rankPor] - a[rankPor] || b.lv - a.lv);
  $('rank').innerHTML = `<div class="row" style="margin-top:0">${[['db', 'Pontos base na semana'], ['dl', 'Níveis na semana'], ['lv', 'Nível']].map(o => `<button class="chip ${o[0] === rankPor ? 'on' : ''}" data-onclick="rankOrd('${o[0]}')">${o[1]}</button>`).join('')}</div>
   <table style="margin-top:10px"><tr><th>#</th><th>Personagem</th><th>Classe</th><th>Nível</th><th>+Níveis</th><th>+Pontos base</th></tr>${r.map((x, i) => `<tr class="${key(x.n) === key(S.me.name) ? 'eu' : key(x.n) === key(S.ref.name) ? 'ele' : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td><b>${esc(x.n)}</b></td><td>${CLS[x.cls]?.n || ''}</td><td>${x.lv}</td><td>${pill(x.dl) || '0'}</td><td>${pill(x.db) || '0'}</td></tr>`).join('')}</table>
   <p class="sm" style="color:var(--mu);margin-top:6px">Só entra quem é acompanhado pelo robô (${rows.length} personagens). Últimos 7 dias, ou desde o início do acompanhamento.</p>`;
}
function rankOrd(k) { rankPor = k; pintaRank(rankCache?.rows || []); }

// ---------- IMAGEM para compartilhar ----------
async function compartilhar() {
  const s = last('me'), R = last('ref'), p = prof('me'); if (!s) return toast('Escolha o seu personagem');
  await document.fonts.ready; const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const cor = getComputedStyle(document.documentElement).getPropertyValue('--win-red').trim() || '#ea5244', cc = { 1: '#c25417', 2: '#1d6fa8', 3: '#2b7c38' }[s.cls] || cor;
  g.fillStyle = '#0b0d10'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff6ee'; g.beginPath(); g.roundRect(60, 60, W - 120, H - 120, 24); g.fill();
  g.fillStyle = cor; g.beginPath(); g.roundRect(60, 60, W - 120, 150, [24, 24, 0, 0]); g.fill();
  g.fillStyle = '#fff'; g.font = '64px Anton'; g.fillText(String(p?.name || S.me.name).toUpperCase(), 100, 160);
  g.font = '28px "Courier Prime"'; g.fillText(`Nível ${s.lv} · ${CLS[s.cls]?.n || ''} · rank ${fmt(s.rank)}`, 100, 195);
  g.fillStyle = '#3a3028'; g.font = '34px Anton'; g.fillText('ATRIBUTOS', 100, 290);
  const mx = Math.max(...s.a, ...(R ? R.a : [0]));
  AL.forEach((l, i) => {
    const y = 330 + i * 90; g.font = '28px "Courier Prime"'; g.fillStyle = '#3a3028'; g.fillText(l, 100, y + 22); g.textAlign = 'right'; g.fillText(fmt(s.a[i]), W - 100, y + 22); g.textAlign = 'left';
    g.fillStyle = '#eee3d8'; g.fillRect(100, y + 36, W - 200, 18); g.fillStyle = cc; g.fillRect(100, y + 36, (W - 200) * s.a[i] / mx, 18);
    if (R) { g.fillStyle = '#8a7f75'; g.fillRect(100 + (W - 200) * R.a[i] / mx - 2, y + 30, 4, 30); }
  });
  const d7 = ago('me', 7 * DAY), box = (x, t, v) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, 720, 280, 150, 14); g.fill(); g.fillStyle = '#8a7f75'; g.font = '24px "Courier Prime"'; g.fillText(t, x + 20, 760); g.fillStyle = cor; g.font = '54px Anton'; g.fillText(v, x + 20, 835); };
  box(100, 'Vida', fmt(s.hp)); box(400, 'Dano', fmt(s.dmg)); box(700, 'Crítico', fmt(s.crit, 1) + '%');
  g.fillStyle = '#3a3028'; g.font = '34px Anton'; g.fillText('ÚLTIMOS 7 DIAS', 100, 940);
  g.font = '30px "Courier Prime"'; g.fillText(d7 ? `${sgn(s.lv - d7.lv)} níveis · ${sgn(sum(s.b) - sum(d7.b))} pontos base` : 'acompanhamento começando', 100, 990);
  if (R) { g.fillText(`Referência: ${S.ref.name} (nív. ${R.lv})`, 100, 1050); g.fillStyle = '#8a7f75'; g.fillText('▮ = atributo da referência', 100, 1095); }
  const m = S.metas[0]; if (m) { const cur = V[m.k](s) ?? 0, pp = Math.max(0, Math.min(1, (cur - m.ini) / ((m.alvo - m.ini) || 1))); g.fillStyle = '#3a3028'; g.fillText(`Meta: ${META_TIPOS.find(x => x[0] === m.k)?.[1]} ${fmt(m.alvo)} (${fmt(pp * 100)}%)`, 100, 1150); g.fillStyle = '#eee3d8'; g.fillRect(100, 1165, W - 200, 16); g.fillStyle = '#2b7c38'; g.fillRect(100, 1165, (W - 200) * pp, 16); }
  g.fillStyle = '#8a7f75'; g.font = '24px "Courier Prime"'; g.fillText('BadGameGangster · acompanhamento do personagem', 100, H - 100);
  c.toBlob(async b => {
    const f = new File([b], `ficha-${S.me.name}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Minha ficha' }); return; } catch { } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); toast('Imagem baixada');
  }, 'image/png');
}

// ---------- AJUSTES, lembrete e tour ----------
function rAjustes() {
  $('ajNotif').textContent = !('Notification' in window) ? 'Este navegador não tem notificações.' : Notification.permission === 'granted' && S.notif ? 'Lembrete ativo: aviso às 20h30 (Brasília), com a página aberta.' : 'Desativado.';
}
async function lembrete() {
  if (!('Notification' in window)) return toast('Navegador sem notificações');
  const r = await Notification.requestPermission(); S.notif = r === 'granted'; save(); rAjustes(); toast(S.notif ? 'Lembrete ativado' : 'Permissão negada');
}
setInterval(() => {
  if (!S.notif || Notification.permission !== 'granted') return;
  const h = new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
  if (h >= '20:30' && h < '21:00' && S.notifDia !== hoje()) {
    S.notifDia = hoje(); save(); const o = (window.SUGS || []).filter(ativa)[0];
    new Notification('Faltam 30 min para a virada do dia', { body: o ? plain(o.txt).slice(0, 140) : 'Use a energia e os ataques do dia antes das 21h.', icon: 'https://badgamegangster.com/wiki/img/ui/logo-150.webp' });
  }
}, 60e3);
const PASSOS = [
  ['#pickCard', 'Comece aqui: digite o seu nome do jogo e o de quem você quer alcançar. Eu sugiro uma referência da sua classe.'],
  ['nav', 'A ferramenta tem 4 áreas: <b>Eu</b> (o que fazer agora), <b>Evolução</b> (metas e histórico), <b>Comparar</b> (referência, simulador, ranking) e <b>Ajustes</b>.'],
  ['#iniPasso', 'Este é o seu próximo passo: uma ação por vez. Marque <b>Feito</b> e a próxima aparece.'],
  ['#fab', 'Mudou algo no jogo? Toque aqui e conte do seu jeito: "upei, coloquei 3 em força e ganhei uma M70".'],
];
let passo = 0;
function tour() { go('inicio'); passo = 0; mostraPasso(); }
function mostraPasso() {
  document.querySelectorAll('.tour-on').forEach(e => e.classList.remove('tour-on')); $('tourBox')?.remove();
  if (passo >= PASSOS.length) { S.tour = 1; if (S.me.name && S.ref.name) S.pickOpen = false; save(); pickBar(); return; }
  const [sel, txt] = PASSOS[passo], el = document.querySelector(sel); if (!el) { passo++; return mostraPasso(); }
  if (sel === '#pickCard') { S.pickOpen = true; pickBar(); }
  el.classList.add('tour-on'); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const b = document.createElement('div'); b.id = 'tourBox'; b.className = 'tour-box';
  b.innerHTML = `<small>${passo + 1} de ${PASSOS.length}</small><p>${txt}</p><div class="row"><button class="btn sm2" data-onclick="tourProx()">${passo + 1 < PASSOS.length ? 'Próximo' : 'Entendi'}</button><button class="btn gh sm2" data-onclick="tourFim()">Pular</button></div>`;
  document.body.appendChild(b);
}
function tourProx() { passo++; mostraPasso(); }
function tourFim() { passo = PASSOS.length; mostraPasso(); }

// ---------- transições: confete e realce entre fichas ----------
function confete() {
  const cores = ['#ea5244', '#a7740a', '#7b3fb4', '#0f7f9b', '#2b7c38', '#fff6ee'];
  for (let i = 0; i < 46; i++) { const d = document.createElement('i'); d.className = 'cf'; d.style.cssText = `left:${50 + (Math.random() - .5) * 40}vw;background:${cores[i % 6]};--x:${(Math.random() - .5) * 70}vw;--r:${Math.random() * 720}deg;animation-delay:${Math.random() * .2}s`; document.body.appendChild(d); setTimeout(() => d.remove(), 1800); }
}
document.addEventListener('mouseover', e => {
  const it = e.target.closest?.('.fx-it[data-slot]'); document.querySelectorAll('.fx-par .par').forEach(x => x.classList.remove('par'));
  if (!it || !it.dataset.slot) return; const par = it.closest('.fx-par'); if (!par) return;
  par.querySelectorAll(`.fx-it[data-slot="${it.dataset.slot}"]`).forEach(x => x !== it && x.classList.add('par'));
});

// ---------- botão flutuante e modo compacto ----------
const fab = document.createElement('button'); fab.id = 'fab'; fab.title = 'Conte o que mudou'; fab.innerHTML = '💬'; document.body.appendChild(fab);
fab.addEventListener('click', () => { go('conte'); setTimeout(() => $('cTxt').focus(), 300); });
if (new URLSearchParams(location.search).has('compacto') || window.self !== window.top) document.body.classList.add('compacto');

// ---------- arranque ----------
save();
go(areaOf(S.tab) ? S.tab : 'inicio');
if (!S.tour && !S.me.name) setTimeout(tour, 900);
