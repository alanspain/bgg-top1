// ===================================================================
// Verificador de itens: preço, venda, o que faz, atributos e a decisão
// (usar, guardar, vender) comparando com o que você já tem.
// Dados: catálogo da wiki (itens.json, atualizado pelo robô) + sua ficha.
// ===================================================================
let CAT = null;
const WIKI_IMG = 'https://badgamegangster.com/wiki/img/game/items/';
async function catalogo() {
  if (CAT) return CAT;
  for (const u of [RAW + 'itens.json', 'itens.json']) { try { CAT = await getJSON(u + '?d=' + hoje()); break; } catch { } }
  return CAT;
}
const TIER_PT = { cash: 'Comum', gold1: 'Ouro I', gold2: 'Ouro II', gold3: 'Ouro III', epic1: 'Épico I', epic2: 'Épico II', legendary: 'Lendário', unique: 'Único' };
const TIER_Q = { cash: 'COMMON', gold1: 'UNCOMMON', gold2: 'UNCOMMON', gold3: 'RARE', epic1: 'EPIC', epic2: 'EPIC', legendary: 'LEGENDARY', unique: 'UNIQUE' };
const ARMA_PT = { PISTOL: 'Pistola', SUBMACHINE: 'Submetralhadora', SHOTGUN: 'Espingarda', RIFLE: 'Fuzil de assalto', SNIPER: 'Espingarda sniper' };
const CAT_TIPOS = [['ACCESSORY', 'Acessório'], ['HEALING', 'Consumível (cura e efeitos)'], ['ACTION', 'Consumível (ação)'], ['AMMUNITION', 'Munição'], ['SURPRISE', 'Início da luta'], ['FOOD', 'Comida'], ['SKILL', 'Habilidade'], ['EVENT', 'Item de evento']];
const tierDe = id => (String(id).match(/(cash|gold\d|epic\d|legendary|unique)/) || [])[1] || 'cash';
const pontosEquip = (nv, tier) => { const st = CAT.passos[tier]; if (st == null) return null; const n = Math.floor(nv * 1.333 + (nv / 8) * (nv / 8)), s = Math.floor(n + 12 + nv * .2); return Math.ceil(n + (s - n) * st); };
function danoArma(cls, nv, tier, sorte = .5) {
  const c = CAT.classes.find(x => x.id === cls) || CAT.classes[0], t = CAT.tiersArma.find(x => x.code === tier) || CAT.tiersArma[0];
  const i = (c.porNivel * nv + c.base) * t.damageMult * (.99 + .02 * sorte), l = c.spread[t.spreadRow ?? 0] * (.9 + .2 * (1 - sorte)), mn = Math.floor(i / (2 + l));
  return [mn, Math.floor(i + .5) - mn];
}
function fxTxt(e) {
  if (e.id === 36) return `${e.a > 0 ? '+' : ''}${fmt(e.a * 100)}% de dano contra ${CLS[e.b]?.n || 'classe ' + e.b}`;
  const t = CAT?.efeitos?.[e.id]; if (!t) return effTxt(e);
  return t.replace('{0}', fmt(e.a * 100)).replace('{1}', fmt((e.b ?? 0) * 100)).replace('{2}', fmt(e.c ?? e.r ?? 3));
}
const valorVenda = (it) => { // item da ficha
  const t = tierDe(it.definitionId);
  if (it.type === 'WEAPON') return CAT.tiersArma.find(x => x.code === t)?.sell;
  if (it.type === 'ARMOR' || it.gearSlot) return CAT.tiersEquip.find(x => x.code === t)?.sell;
  const c = CAT.itens.find(x => x.id === it.definitionId) || CAT.itens.find(x => x.id === it.definitionId.replace(/_(gold\d|epic\d|legendary|unique)$/, ''));
  return c?.venda != null ? Math.round(c.venda * (it.amount || 1) / (c.pacote || 1)) : null;
};

// ---------- montar a tela ----------
let modo = 'escolher', alvo = null;
async function rItens() {
  await catalogo();
  if (!CAT) { $('itForm').innerHTML = '<p class="sm">Não consegui carregar o catálogo da wiki agora. Tente de novo em instantes.</p>'; return; }
  $('itModo').innerHTML = [['escolher', '✋ Escolher'], ['print', '📷 Enviar print'], ['meu', '🎒 Dos meus itens']].map(m => `<button class="chip ${m[0] === modo ? 'on' : ''}" data-onclick="itModo('${m[0]}')">${m[1]}</button>`).join('');
  const s = last('me'), lv = s?.lv || 1;
  if (modo === 'meu') {
    const p = prof('me'); const todos = [...gearOf(p), ...(p?.grid?.items || [])];
    $('itForm').innerHTML = todos.length ? `<div class="meus-pick">${todos.map((i, n) => `<button class="mi" data-onclick="itMeu('${n}')">${slotImg(i, 'me')}<small>${esc(i.name)}</small></button>`).join('')}</div>` : '<p class="sm">Escolha o seu personagem em Ajustes.</p>';
    return;
  }
  $('itForm').innerHTML = `${modo === 'print' ? `<div class="print-box"><input type="file" id="itImg" accept="image/*"><div id="itPrev" class="sm">Envie o print da tela do item (loja, bolsa ou recompensa). Eu tento ler o nome, a raridade, o nível e o preço; confira e ajuste abaixo.</div></div>` : ''}
   <div class="grid2">
    <div><label>Tipo</label><select id="itTipo"><optgroup label="Armas">${Object.entries(ARMA_PT).map(([k, v]) => `<option value="A:${k}">${v}</option>`).join('')}</optgroup><optgroup label="Equipamento">${CAT.espacos.map(e => `<option value="E:${e.slot}">${e.nome}</option>`).join('')}</optgroup><optgroup label="Outros">${CAT_TIPOS.map(([k, v]) => `<option value="C:${k}">${v}</option>`).join('')}</optgroup></select></div>
    <div id="itNomeBox"><label>Item</label><select id="itNome"></select></div>
    <div id="itAtrBox" style="grid-column:1/-1"><label>O que ele dá (o que aparece no item)</label><div class="atr-in">${AL.map((l, i) => `<label>${l}<input id="itA${i}" type="number" min="0" placeholder="0"></label>`).join('')}</div></div>
    <div id="itDmgBox" style="grid-column:1/-1"><label>Dano (o que aparece na arma)</label><div class="atr-in"><label>Mínimo<input id="itDmin" type="number" min="0"></label><label>Máximo<input id="itDmax" type="number" min="0"></label></div></div>
    <details id="itOpc" style="grid-column:1/-1"><summary class="sm">Sabe a raridade ou o nível? (opcional)</summary><div class="grid2" style="margin-top:8px">
     <div id="itTierBox"><label>Raridade</label><select id="itTier"></select></div>
     <div id="itNvBox"><label>Nível do item</label><input id="itNv" type="number" min="1" placeholder="não sei"></div></div></details>
    <div><label>Como veio</label><select id="itOrig"><option value="cash">Para comprar (dinheiro)</option><option value="gold">Para comprar (ouro)</option><option value="ganho">Ganhei (missão, drop, evento)</option></select></div>
   </div>
   <div class="row"><button class="btn" data-onclick="itAnalisar()">Analisar item</button></div>`;
  $('itTipo').addEventListener('change', itTipoMuda); $('itNome').addEventListener('change', itTiers);
  if (modo === 'print') $('itImg').addEventListener('change', itPrint);
  itTipoMuda();
}
function itModo(m) { modo = m; rItens(); }
function itTipoMuda() {
  const [g, k] = $('itTipo').value.split(':');
  $('itNomeBox').style.display = g === 'C' ? '' : 'none'; $('itNvBox').style.display = g === 'C' ? 'none' : '';
  $('itAtrBox').style.display = g === 'E' ? '' : 'none'; $('itDmgBox').style.display = g === 'A' ? '' : 'none'; $('itOpc').open = g === 'C';
  if (g === 'C') {
    const lista = CAT.itens.filter(x => k === 'EVENT' ? x.id.startsWith('event_') : x.sub === k && !x.id.startsWith('event_'));
    const bases = [...new Map(lista.map(x => [x.id.replace(/_(gold\d|epic\d|legendary|unique)$/, ''), x])).values()];
    $('itNome').innerHTML = bases.map(x => `<option value="${x.id.replace(/_(gold\d|epic\d|legendary|unique)$/, '')}">${esc(x.nome)}${x.nv > 1 ? ` (nív. ${x.nv})` : ''}</option>`).join('');
    itTiers();
  } else {
    const tiers = g === 'A' ? CAT.tiersArma : CAT.tiersEquip;
    $('itTier').innerHTML = '<option value="">não sei</option>' + tiers.map(t => `<option value="${t.code}">${TIER_PT[t.code]}</option>`).join('');
  }
}
function itTiers() {
  const base = $('itNome').value, ts = CAT.itens.filter(x => x.id === base || x.id.replace(/_(gold\d|epic\d|legendary|unique)$/, '') === base);
  $('itTier').innerHTML = ts.map(x => `<option value="${x.id}">${TIER_PT[x.tier] || x.tier || 'Única'}</option>`).join('');
}
function itMeu(n) { const p = prof('me'), i = [...gearOf(p), ...(p?.grid?.items || [])][+n]; alvo = doMeu(i); mostra(alvo, true); }

// ---------- normalizar ----------
// acha raridade e nível que geram exatamente esses números
function descobreEquip(pts, tierFix, nvFix, lvMeu) {
  const out = [];
  for (const t of CAT.tiersEquip) { if (tierFix && t.code !== tierFix) continue; for (let nv = 1; nv <= 250; nv++) { if (nvFix && nv !== nvFix) continue; if (pontosEquip(nv, t.code) === pts) out.push({ tier: t.code, nv }); } }
  return out.sort((a, b) => Math.abs(a.nv - lvMeu) - Math.abs(b.nv - lvMeu));
}
function descobreArma(cls, mn, mx, tierFix, nvFix, lvMeu) {
  const out = [];
  for (const t of CAT.tiersArma) { if (tierFix && t.code !== tierFix) continue; for (let nv = 1; nv <= 250; nv++) { if (nvFix && nv !== nvFix) continue; const [a, b] = danoArma(cls, nv, t.code, .5), [a0] = danoArma(cls, nv, t.code, 1), [, b1] = danoArma(cls, nv, t.code, 0); const err = Math.abs(a - mn) + Math.abs(b - mx); if (mn >= Math.min(a0, a) - 2 && mx <= Math.max(b1, b) + 2 && err <= Math.max(6, (mn + mx) * .03)) out.push({ tier: t.code, nv, err }); } }
  return out.sort((a, b) => a.err - b.err || Math.abs(a.nv - lvMeu) - Math.abs(b.nv - lvMeu));
}
function doForm() {
  const [g, k] = $('itTipo').value.split(':'), orig = $('itOrig').value, s = last('me');
  if (g === 'C') { const c = CAT.itens.find(x => x.id === $('itTier').value); return { kind: 'cat', ...c, tierN: c.tier, orig }; }
  let tier = $('itTier').value, nv = +$('itNv').value || 0, alt = null, aviso = '';
  const lvMeu = s?.lv || 1;
  if (g === 'E') {
    const at = [0, 1, 2, 3].map(i => +$('itA' + i).value || 0), pts = sum(at);
    if (pts) { const c = descobreEquip(pts, tier, nv, lvMeu); if (c.length) { tier = c[0].tier; nv = c[0].nv; alt = c.slice(1, 4); } else aviso = 'Não achei raridade e nível que deem exatamente esses números; usei os valores informados.'; }
    if (!tier || !nv) { if (!pts) return toast('Informe os atributos que o item dá'), null; tier = tier || 'cash'; nv = nv || lvMeu; }
    const r = descobreFim('E', k, tier, nv); r.pontos = pts || r.pontos; if (pts) r.attrs = at; r.alt = alt; r.aviso = aviso; return r;
  }
  const mn = +$('itDmin').value || 0, mx = +$('itDmax').value || 0;
  if (mn && mx) { const c = descobreArma(s?.cls || 1, mn, mx, tier, nv, lvMeu); if (c.length) { tier = c[0].tier; nv = c[0].nv; alt = c.slice(1, 4); } else aviso = 'Não achei raridade e nível que deem esse dano para a sua classe; usei o dano informado.'; }
  if (!tier || !nv) { if (!mn) return toast('Informe o dano da arma'), null; tier = tier || 'cash'; nv = nv || lvMeu; }
  const r = descobreFim('A', k, tier, nv); if (mn && mx) r.dmg = [mn, mx]; r.alt = alt; r.aviso = aviso; return r;
}
function descobreFim(g, k, tier, nv) {
  const s = last('me'), orig = $('itOrig').value;
  if (g === 'A') {
    const a = CAT.armas.find(x => x.sub === k), t = CAT.tiersArma.find(x => x.code === tier);
    return { kind: 'arma', sub: k, nome: ARMA_PT[k], tier, q: TIER_Q[tier], nv, w: a.w, h: a.h, dmg: danoArma(s?.cls || 1, nv, tier), hit: t.hit, cash: t.cash, gold: t.gold, venda: t.sell, fx: a.fx?.[tier] || [], vs: a.vs, orig };
  }
  const e = CAT.espacos.find(x => x.slot === k), t = CAT.tiersEquip.find(x => x.code === tier), vis = e.visuais.filter(v => v.de <= nv).at(-1);
  return { kind: 'equip', slot: k, nome: `${vis?.nome || e.nome} (${e.nome})`, tier, q: TIER_Q[tier], nv, pic: vis?.pic, pontos: pontosEquip(nv, tier), cash: t.cash, gold: t.gold, venda: t.sell, orig };
}
function doMeu(i) {
  const tier = tierDe(i.definitionId), base = { nome: i.name, tier, q: i.quality, nv: i.level, venda: valorVenda(i), orig: 'meu', meu: i, picApi: (i.pictures || []).at(-1) };
  if (i.type === 'WEAPON') return { ...base, kind: 'arma', sub: i.subtype, w: i.w, h: i.h, dmg: [i.damageMin, i.damageMax], hit: CAT.tiersArma.find(x => x.code === tier)?.hit, fx: i.effects || [], vs: CAT.armas.find(x => x.sub === i.subtype)?.vs };
  if (i.gearSlot) return { ...base, kind: 'equip', slot: i.gearSlot, pontos: isum(i), attrs: ATK.map(k => i.bonus?.[k] || 0) };
  return { ...base, kind: 'cat', sub: i.subtype, w: i.w, h: i.h, fx: i.effects || [], pct: ATK.map(k => i.percent?.[k] || 0), attr: ATK.map(k => i.bonus?.[k] || 0), pacote: i.amount };
}
function itEscolhe(t, n) { const t0 = $('itTier').value, n0 = $('itNv').value; $('itTier').value = t; $('itNv').value = n; alvo = doForm(); $('itTier').value = t0; $('itNv').value = n0; if (alvo) { const op = [{ tier: t, nv: +n }, ...(window._ops || []).filter(o => o.tier !== t)]; alvo.alt = op.slice(1); mostra(alvo, false); } }
function itAnalisar() { alvo = doForm(); if (alvo) { window._ops = [{ tier: alvo.tier, nv: alvo.nv }, ...(alvo.alt || [])]; mostra(alvo, false); } }

// ---------- grade: onde cabe e o que sai ----------
function encaixe(grid, tira, w, h) {
  const C = grid.columns, R = grid.rows, itens = (grid.items || []).filter(i => i !== tira);
  let melhor = null;
  for (const [ww, hh] of w === h ? [[w, h]] : [[w, h], [h, w]]) for (let y = 0; y + hh <= R; y++) for (let x = 0; x + ww <= C; x++) {
    const sai = itens.filter(i => i.x < x + ww && x < i.x + i.w && i.y < y + hh && y < i.y + i.h);
    const custo = sai.length * 1000 + sai.reduce((t, i) => t + i.w * i.h, 0);
    if (!melhor || custo < melhor.custo) melhor = { x, y, w: ww, h: hh, sai, custo };
    if (!sai.length) return melhor;
  }
  return melhor;
}
function gradeHTML(grid, tira, pos) {
  const cel = Math.min(26, Math.floor(300 / grid.columns));
  return `<div class="gsim" style="grid-template-columns:repeat(${grid.columns},${cel}px);grid-template-rows:repeat(${grid.rows},${cel}px)">
   ${(grid.items || []).map(i => { const cls = i === tira ? 'old' : pos?.sai.includes(i) ? 'sai' : ''; return `<div class="gi ${cls}" style="grid-column:${i.x + 1}/span ${i.w};grid-row:${i.y + 1}/span ${i.h}" title="${esc(i.name)}"><span>${esc(i.name)}</span></div>`; }).join('')}
   ${pos ? `<div class="gi novo" style="grid-column:${pos.x + 1}/span ${pos.w};grid-row:${pos.y + 1}/span ${pos.h}"><span>novo</span></div>` : ''}</div>
   <div class="gleg"><span class="gi novo"></span>item novo <span class="gi old"></span>sai (o atual) <span class="gi sai"></span>deixa de funcionar</div>`;
}

// ---------- a análise ----------
function mostra(it, meu) {
  const s = last('me'), p = prof('me'), reg = S.reg.at(-1) || {}, out = [], dec = [];
  const pic = it.picApi && ART ? `${ART}items/${it.picApi}` : it.pic ? WIKI_IMG + it.pic : null;
  const preco = it.orig === 'cash' ? (it.cash ? `${fmt(it.cash)} $` : null) : it.orig === 'gold' ? (it.gold ? `${fmt(it.gold)} de ouro` : null) : null;
  const semLoja = (it.orig === 'cash' && !it.cash) || (it.orig === 'gold' && !it.gold);
  const custo$ = it.orig === 'cash' ? it.cash || 0 : 0;
  const ICON = { arma: '🔫', equip: ICO_SLOT[it.slot] || '🧰', cat: ICO_SLOT[it.sub] || '📦' }[it.kind];
  let cab = `<div class="it-cab" style="--q:var(${(QUAL[it.q] || QUAL.COMMON)[1]})"><div class="it-img">${pic ? `<img src="${pic}" alt="">` : `<span>${ICON}</span>`}</div><div><h3>${esc(it.nome)}</h3>
   <span class="pill" style="background:var(${(QUAL[it.q] || QUAL.COMMON)[1]});color:#fff">${TIER_PT[it.tier] || (QUAL[it.q] || [''])[0]}</span> ${it.nv ? `<span class="pill nt">nível ${it.nv}</span>` : ''} ${it.w ? `<span class="pill nt">${it.w}×${it.h} na grade</span>` : ''}</div></div>`;
  const ficha = [];
  if (it.alt) { const op = [{ tier: it.tier, nv: it.nv }, ...it.alt]; cab += `<div class="cor-q"><p class="sm">${op.length > 1 ? 'Esses números batem com mais de uma raridade. <b>Qual a cor da borda do item no jogo?</b> A decisão de usar ou vender não muda; o preço e a venda sim.' : 'Descobri pela soma:'}</p>${op.map((o, n) => `<button class="cq ${n ? '' : 'on'}" style="--q:var(${(QUAL[TIER_Q[o.tier]] || QUAL.COMMON)[1]})" data-onclick="itEscolhe('${o.tier}','${o.nv}')">${TIER_PT[o.tier]} · nív. ${o.nv}</button>`).join('')}</div>`; }
  if (it.aviso) ficha.push(['Atenção', it.aviso]);
  ficha.push(['Preço', meu ? 'já é seu' : semLoja ? (it.cash || it.gold ? `à venda só por ${it.cash ? fmt(it.cash) + ' $' : fmt(it.gold) + ' de ouro'}` : 'a loja não vende esta raridade') : it.orig === 'ganho' ? 'ganho (sem custo)' : preco || '—']);
  if (it.cash || it.gold) ficha.push(['Na loja', [it.cash && `${fmt(it.cash)} $`, it.gold && `${fmt(it.gold)} de ouro`].filter(Boolean).join(' ou ')]);
  ficha.push(['Venda', it.venda != null ? `${fmt(it.venda)} $${it.pacote > 1 && it.kind === 'cat' && !meu ? ` (pacote de ${it.pacote})` : ''}` : '—']);
  if (it.kind === 'equip') ficha.push(['Atributos', it.attrs ? AL.map((l, i) => it.attrs[i] ? `${l} +${it.attrs[i]}` : '').filter(Boolean).join(' · ') : `${fmt(it.pontos)} pontos, divididos pelo jogo em 2 ou 3 atributos`]);
  if (it.kind === 'arma') { ficha.push(['Dano', `${fmt(it.dmg[0])} – ${fmt(it.dmg[1])}${meu ? '' : ' (estimado para a sua classe)'}`]); ficha.push(['Precisão', it.hit ? it.hit + '%' : '—']); if (it.vs) ficha.push(['Contra classes', Object.entries(it.vs).map(([c, v]) => `${v > 0 ? '+' : ''}${fmt(v * 100)}% vs ${CLS[c]?.n}`).join(' · ')]); }
  if (it.kind === 'cat') { if (it.attr?.some(Boolean)) ficha.push(['Atributos', AL.map((l, i) => it.attr[i] ? `${l} +${it.attr[i]}` : '').filter(Boolean).join(' · ')]); if (it.pct?.some(Boolean)) ficha.push(['Bônus', AL.map((l, i) => it.pct[i] ? `${l} +${it.pct[i]}%` : '').filter(Boolean).join(' · ')]); if (it.dur) ficha.push(['Dura', `${fmt(it.dur / 60)} min`]); if (it.rounds) ficha.push(['Rodadas', it.rounds]); }
  const fx = (it.fx || []).map(fxTxt); if (fx.length) ficha.push(['O que faz', fx.join('<br>')]);
  if (it.kind === 'equip' && !meu) ficha.push(['Nível', it.nv > (s?.lv || 0) ? `<b style="color:var(--win-red)">acima do seu nível (${s?.lv}): só equipa quando chegar lá</b>` : 'você pode equipar']);

  // ---- decisão ----
  let proj = '', grade = '';
  if (s && p) {
    if (it.kind === 'equip') {
      const cur = gearOf(p).find(i => i.gearSlot === it.slot), dp = it.pontos - (cur && cur !== it.meu ? isum(cur) : 0);
      if (meu) {
        const novoPossivel = pontosEquip(s.lv, it.tier) || 0;
        if (s.lv - it.nv >= 8) dec.push(['🔁', 'Trocar quando puder', `Está ${s.lv - it.nv} níveis abaixo de você. A mesma raridade no seu nível daria <b>${fmt(novoPossivel)} pontos</b> (hoje: ${fmt(it.pontos)}, ${sgn(novoPossivel - it.pontos)}). Ao trocar, venda este por ${fmt(it.venda)} $.`]);
        else dec.push(['✔', 'Manter equipado', `Ainda está perto do seu nível. Só troque por um de raridade maior ou ${Math.max(8, 10)} níveis acima.`]);
      } else if (!cur) dec.push(['✔', 'Usar', `O espaço ${SLOT[it.slot]} está vazio: qualquer peça é ganho direto de ${fmt(it.pontos)} pontos.`]);
      else if (it.nv > s.lv) dec.push(['📦', 'Guardar', `Só equipa no nível ${it.nv}. Vale guardar se for melhor que ${esc(cur.name)} (${fmt(isum(cur))} pontos): ${dp > 0 ? `será <b>+${fmt(dp)}</b>` : 'não é'}.`]);
      else if (dp > 0) {
        const liq = custo$ - (valorVenda(cur) || 0), vale = dp * PONTO;
        dec.push(['✔', 'Usar e vender o atual', `<b>+${fmt(dp)} pontos</b> em relação a ${esc(cur.name)} (nív. ${cur.level}). Venda o atual por <b>${fmt(valorVenda(cur))} $</b>.${it.orig === 'cash' ? ` Custo líquido: ${fmt(liq)} $. Comprar ${dp} pontos de atributo custaria ${fmt(vale)} $: ${liq < vale ? '<b>o item compensa</b>' : 'sai mais caro que comprar pontos'}.` : it.orig === 'gold' ? ` Sai a ${fmt(it.gold / dp, 1)} de ouro por ponto.` : ''}`]);
      } else dec.push(['💱', it.orig === 'ganho' ? 'Vender' : 'Não comprar', `${esc(cur.name)} já dá ${fmt(isum(cur))} pontos (${dp === 0 ? 'o mesmo que este' : fmt(-dp) + ' a mais'}). ${it.orig === 'ganho' ? `Venda por <b>${fmt(it.venda)} $</b> = ${fmt(Math.floor(it.venda / PONTO))} ponto(s) de atributo.` : 'Não melhora sua ficha.'}`]);
      if (!meu && cur && dp) { const peso = cur.bonus ? ATK.map(k => cur.bonus[k] || 0) : [1, 1, 0, 0], tp = sum(peso) || 1, dv = peso.map(x => Math.round(dp * x / tp)); const o = simCalc(dv); proj = projHTML(s, o, `${AL.filter((l, i) => dv[i]).map((l, i2) => l).join(', ')} (pela divisão do item atual)`); }
    }
    if (it.kind === 'arma') {
      const armas = (p.grid?.items || []).filter(i => i.type === 'WEAPON'), cur = armas.filter(i => i !== it.meu).sort((a, b) => b.damageMax - a.damageMax)[0];
      const med = x => (x[0] + x[1]) / 2, ganho = cur ? med(it.dmg) / med([cur.damageMin, cur.damageMax]) - 1 : null;
      if (!meu) {
        const pos = encaixe(p.grid, cur, it.w, it.h);
        grade = `<h4>Na sua grade (${p.grid.columns}×${p.grid.rows})</h4>${gradeHTML(p.grid, cur, pos)}<p class="sm">${pos.sai.length ? `Para caber, <b>${pos.sai.length} item(ns) deixam de funcionar</b>: ${pos.sai.map(i => esc(i.name)).join(', ')}. Só funciona o que está na grade.` : cur && it.w * it.h < cur.w * cur.h ? `Cabe no lugar da ${esc(cur.name)} e ainda <b>libera ${cur.w * cur.h - it.w * it.h} casas</b> para consumíveis.` : 'Cabe sem tirar nenhum outro item.'}</p>`;
        if (ganho == null) dec.push(['✔', 'Usar', 'Você está sem arma: qualquer arma é muito melhor que os punhos (20–24).']);
        else if (it.nv > s.lv) dec.push(['📦', 'Guardar', `Só usa no nível ${it.nv}.`]);
        else if (ganho > .02) dec.push(['✔', pos.sai.length ? 'Usar, mas veja a grade' : 'Usar e vender a atual', `<b>${sgn(ganho * 100)}% de dano médio</b> sobre a ${esc(cur.name)} (${cur.damageMin}–${cur.damageMax}). ${pos.sai.length ? `Custa tirar ${pos.sai.length} item(ns) da grade; ` : ''}venda a atual por <b>${fmt(valorVenda(cur))} $</b>.`]);
        else dec.push(['💱', it.orig === 'ganho' ? 'Vender' : 'Não comprar', `Não supera a ${esc(cur.name)} (${cur.damageMin}–${cur.damageMax})${ganho != null ? `: ${sgn(ganho * 100)}% de dano` : ''}. ${it.orig === 'ganho' ? `Venda por ${fmt(it.venda)} $.` : ''}`]);
        if (ganho != null) proj = projHTML(s, { hp: s.hp, dmg: s.dmg * (1 + ganho), crit: s.crit, res: s.res }, 'troca de arma');
      } else {
        const melhor = armas.sort((a, b) => b.damageMax - a.damageMax)[0] === it.meu;
        const nova = danoArma(s.cls, s.lv, it.tier);
        dec.push(melhor ? ['✔', 'Sua arma principal', `É a que mais bate. Uma ${TIER_PT[it.tier]} do seu nível daria ${fmt(nova[0])}–${fmt(nova[1])} (${sgn((med(nova) / med(it.dmg) - 1) * 100)}%).`] : ['💱', 'Vender', `Não é a sua arma mais forte e ocupa ${it.w * it.h} casas. Vendida, rende ${fmt(it.venda)} $ e libera espaço.`]);
      }
    }
    if (it.kind === 'cat') {
      const baseId = String(it.id || it.meu?.definitionId || '').replace(/_(gold\d|epic\d|legendary|unique)$/, '');
      const tenho = [...(p.grid?.items || []), ...foodOf(p)].filter(i => i !== it.meu && i.definitionId?.replace(/_(gold\d|epic\d|legendary|unique)$/, '') === baseId);
      if (it.sub === 'FOOD') {
        const ativas = foodOf(p);
        dec.push(ativas.length < 3 ? ['✔', 'Usar', `Você tem ${3 - ativas.length} lugar(es) de comida livre.`] : ['🍽️', 'Usar quando uma acabar', `Os 3 lugares estão ocupados (${ativas.map(i => esc(i.name)).join(', ')}).`]);
      } else if (!meu) {
        const ord = Object.keys(TIER_PT), melhorT = tenho.sort((a, b) => ord.indexOf(tierDe(b.definitionId)) - ord.indexOf(tierDe(a.definitionId)))[0];
        if (melhorT && ord.indexOf(tierDe(melhorT.definitionId)) >= ord.indexOf(it.tier)) dec.push(['💱', it.orig === 'ganho' ? 'Vender ou empilhar' : 'Não comprar', `Você já usa ${esc(melhorT.name)} ${TIER_PT[tierDe(melhorT.definitionId)]}, igual ou melhor.`]);
        else {
          const pos = it.w ? encaixe(p.grid, melhorT, it.w, it.h) : null;
          if (pos) grade = `<h4>Na sua grade</h4>${gradeHTML(p.grid, melhorT, pos)}<p class="sm">${pos.sai.length ? `Para caber, saem: ${pos.sai.map(i => esc(i.name)).join(', ')}.` : 'Cabe sem tirar nada.'}</p>`;
          dec.push(['✔', melhorT ? 'Usar e vender o atual' : 'Usar', melhorT ? `Melhor que o seu ${esc(melhorT.name)} ${TIER_PT[tierDe(melhorT.definitionId)]}. Venda o atual por ${fmt(valorVenda(melhorT))} $.` : 'Você ainda não tem este efeito na grade.']);
        }
      } else dec.push(['✔', 'Em uso', `Na grade, funciona em toda luta. Vendido, renderia ${fmt(it.venda)} $.`]);
    }
  } else dec.push(['ℹ️', 'Escolha o seu personagem', 'Com a sua ficha eu comparo com o que você já tem.']);

  $('itRes').innerHTML = `<div class="card it-card">${cab}
   <div class="it-dec">${dec.map(d => `<div class="dec"><span>${d[0]}</span><div><b>${d[1]}</b><p>${d[2]}</p></div></div>`).join('')}</div>
   <table class="it-tab">${ficha.map(f => `<tr><td>${f[0]}</td><td>${f[1]}</td></tr>`).join('')}</table>${proj}${grade}</div>`;
  $('itRes').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function projHTML(s, o, como) {
  const l = (n, a, b, d = 0) => `<tr><td>${n}</td><td>${fmt(a, d)}</td><td><b>${fmt(b, d)}</b> ${pill(b - a, 1, d)}</td></tr>`;
  return `<h4>Como fica a sua ficha</h4><table><tr><th></th><th>Hoje</th><th>Com o item</th></tr>${l('Vida', s.hp, o.hp)}${l('Dano', s.dmg, o.dmg)}${l('Crítico %', s.crit, o.crit, 1)}${l('Resist. crítico %', s.res, o.res, 1)}</table><p class="sm" style="color:var(--mu)">Estimativa: ${como}.</p>`;
}

// ---------- print: leitura do texto (OCR) ----------
async function itPrint(e) {
  const f = e.target.files[0]; if (!f) return; const url = URL.createObjectURL(f);
  $('itPrev').innerHTML = `<img src="${url}" class="print-img"><p class="sm"><span class="spin"></span> Lendo o print…</p>`;
  try {
    if (!window.Tesseract) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
    const { data } = await Tesseract.recognize(f, 'por+eng');
    const achou = lerPrint(data.text);
    $('itPrev').innerHTML = `<img src="${url}" class="print-img"><p class="sm">${achou.length ? 'Encontrei: ' + achou.join(' · ') + '. Confira abaixo e toque em Analisar.' : 'Não consegui ler o item. Preencha abaixo olhando o print.'}</p>`;
  } catch { $('itPrev').innerHTML = `<img src="${url}" class="print-img"><p class="sm">A leitura automática não está disponível aqui. Preencha abaixo olhando o print.</p>`; }
}
function lerPrint(txt) {
  const t = txt.replace(/\s+/g, ' '), n = norm => norm.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), T = n(t), achou = [];
  const sel = (id, v) => { const el = $(id); if ([...el.options].some(o => o.value === v)) { el.value = v; el.dispatchEvent(new Event('change')); return true; } };
  let tipo = null;
  const it = CAT.itens.slice().sort((a, b) => b.nome.length - a.nome.length).find(x => x.nome.length > 3 && T.includes(n(x.nome)));
  if (it) { const k = it.id.startsWith('event_') ? 'EVENT' : it.sub; if (sel('itTipo', 'C:' + k)) { sel('itNome', it.id.replace(/_(gold\d|epic\d|legendary|unique)$/, '')); tipo = 'C'; achou.push(it.nome); } }
  if (!tipo) for (const e of CAT.espacos) { const v = e.visuais.find(v => v.nome.length > 3 && T.includes(n(v.nome))); if (v || T.includes(n(e.nome))) { sel('itTipo', 'E:' + e.slot); tipo = 'E'; achou.push(v?.nome || e.nome); break; } }
  if (!tipo) for (const [k, v] of Object.entries(ARMA_PT)) if (T.includes(n(v)) || T.includes(k.toLowerCase())) { sel('itTipo', 'A:' + k); tipo = 'A'; achou.push(v); break; }
  const tiers = [['unique', /unic/], ['legendary', /lendar|legend/], ['epic2', /epico ii|epic ii/], ['epic1', /epic/], ['gold3', /ouro iii|gold iii/], ['gold2', /ouro ii|gold ii/], ['gold1', /ouro i|gold i/], ['cash', /comum|common/]];
  const tr = tiers.find(([, re]) => re.test(T)); if (tr) { const opt = [...$('itTier').options].find(o => o.value === tr[0] || o.value.endsWith('_' + tr[0])); if (opt) { $('itTier').value = opt.value; achou.push(TIER_PT[tr[0]]); } }
  const nv = T.match(/(?:nivel|nv|lvl|level)\.?\s*(\d{1,3})/); if (nv) { $('itNv').value = nv[1]; achou.push('nível ' + nv[1]); }
  if (/ouro|gold/.test(T) && /\b\d[\d.]*\s*(de )?ouro\b/.test(T)) $('itOrig').value = 'gold'; else if (/\$/.test(t)) $('itOrig').value = 'cash';
  return achou;
}

// ---------- MEUS ITENS: o que manter e o que vender ----------
async function rMeus() {
  await catalogo(); const p = prof('me'), s = last('me'); if (!p || !CAT) { $('meus').innerHTML = '<p class="sm">Escolha o seu personagem.</p>'; return; }
  const armas = (p.grid?.items || []).filter(i => i.type === 'WEAPON').sort((a, b) => b.damageMax - a.damageMax);
  const linhas = [...gearOf(p), ...(p.grid?.items || []), ...foodOf(p)].map(i => {
    const v = valorVenda(i); let r = ['✔', 'manter', 'up'];
    if (i.type === 'WEAPON' && i !== armas[0]) r = ['💱', 'vender: não é a arma principal', 'dn'];
    else if (i.gearSlot && s.lv - i.level >= 10) r = ['🔁', `trocar: ${s.lv - i.level} níveis abaixo`, 'nt'];
    return { i, v, r };
  });
  const venda = linhas.filter(l => l.r[2] === 'dn').reduce((t, l) => t + (l.v || 0), 0);
  $('meus').innerHTML = `${venda ? `<div class="verdict">Vendendo o que não ajuda, você junta <b>${fmt(venda)} $</b> = ${fmt(Math.floor(venda / PONTO))} ponto(s) de atributo.</div>` : ''}
   <table><tr><th></th><th>Item</th><th>Raridade</th><th>Nív.</th><th>Venda</th><th>Sugestão</th></tr>${linhas.map((l, n) => `<tr><td style="width:46px">${slotImg(l.i, 'me')}</td><td><b>${esc(l.i.name)}</b><br><small>${l.i.gearSlot ? SLOT[l.i.gearSlot] : SUB[l.i.subtype] || l.i.type}</small></td><td>${TIER_PT[tierDe(l.i.definitionId)] || ''}</td><td>${l.i.level || ''}</td><td>${l.v != null ? fmt(l.v) + ' $' : '—'}</td><td><span class="pill ${l.r[2]}">${l.r[0]} ${l.r[1]}</span> <a href="#" class="sm" data-onclick="itVer('${n}')">analisar</a></td></tr>`).join('')}</table>`;
  window._meus = linhas.map(l => l.i);
}
function itVer(n) { modo = 'meu'; go('itens'); setTimeout(() => { alvo = doMeu(window._meus[+n]); mostra(alvo, true); }, 400); }
window.rItens = rItens; window.rMeus = rMeus;
