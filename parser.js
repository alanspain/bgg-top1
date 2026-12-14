// ===================================================================
// Leitor de texto livre (português do Brasil), sem IA externa.
// Entende frases como "subi pro 50, coloquei 3 em força e ganhei uma M70 épica"
// e devolve eventos estruturados. Funciona no navegador e no Node.
// ===================================================================
(function (root) {
  const ATTR = [
    ['attack', 'Força', /\b(for[cç]a(?: de ataque)?|ataque|atk|str)\b/i],
    ['endurance', 'Físico', /\b(f[ií]sico|fisico|endurance|end)\b/i],
    ['luck', 'Sorte', /\b(sorte|luck)\b/i],
    ['toughness', 'Tenacidade', /\b(tenacidade|tenac|tough(?:ness)?)\b/i],
  ];
  const ATTR_ANY = '(for[cç]a(?: de ataque)?|ataque|atk|f[ií]sico|fisico|sorte|tenacidade|tenac)';
  const PALAVRAS = { um: 1, uma: 1, dois: 2, duas: 2, 'três': 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, quinze: 15, vinte: 20, trinta: 30, cem: 100, mil: 1000 };
  const NUM = '(\\d[\\d.,]*\\s*(?:mil|k|kk|m)?\\b|\\b(?:um|uma|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|vinte|trinta|cem|mil)\\b)';
  const RAR = [['UNIQUE', /\b[uú]nic[oa]\b/i], ['LEGENDARY', /\blend[aá]ri[oa]\b/i], ['EPIC', /\b[eé]pic[oa]\b/i], ['GOLD', /\b(?:de )?ouro\b|\bdourad[oa]\b/i], ['COMMON', /\bcomum\b/i]];
  const RAR_PT = { UNIQUE: 'Único', LEGENDARY: 'Lendário', EPIC: 'Épico', GOLD: 'Ouro', COMMON: 'Comum' };

  function num(s) {
    if (s == null) return null;
    s = String(s).trim().toLowerCase();
    if (PALAVRAS[s] != null) return PALAVRAS[s];
    if (s === 'três') return 3;
    const m = s.match(/^([\d.,]+)\s*(mil|k|kk|m)?$/); if (!m) return null;
    let v = m[1];
    // 1.500 / 1,5 / 12.000,50
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(v)) v = v.replace(/\./g, '').replace(',', '.');
    else v = v.replace(',', '.');
    let n = parseFloat(v); if (isNaN(n)) return null;
    if (m[2] === 'mil' || m[2] === 'k') n *= 1e3; else if (m[2] === 'kk' || m[2] === 'm') n *= 1e6;
    return Math.round(n);
  }
  const attrOf = s => { for (const a of ATTR) if (a[2].test(s)) return a; return null; };
  const RAR_N = [['UNIQUE', /\bunic[oa]\b/], ['LEGENDARY', /\blendari[oa]\b/], ['EPIC', /\bepic[oa]\b/], ['GOLD', /\b(de )?ouro\b|\bdourad[oa]\b/], ['COMMON', /\bcomum\b/]];
  const rarOf = s => { const t = norm(s); for (const r of RAR_N) if (r[1].test(t)) return r[0]; return null; };
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const limpa = s => s.replace(/^(um|uma|o|a|os|as|uns|umas|mais|outro|outra|novo|nova)\s+/i, '').replace(/\s+(hoje|agora|ontem|tamb[eé]m|finalmente|enfim)$/i, '').trim();

  // quem é o assunto da frase
  const PRIMEIRA = /\b(eu|meu|minha|meus|minhas|me|comigo|t[oô]|estou|tenho|fiquei|sou)\b|\b\w+(ei|ou-me)\b/i;
  const TERCEIRA = /\b(ele|ela|dele|dela|o cara|a mina|meu amigo|minha amiga|o \w+ (subiu|ganhou|comprou|pegou|chegou|colocou|tem|est[aá]))\b|\b\w+(ou|eu|iu)\b(?! de)/i;

  function sujeito(frase, ctx) {
    const f = norm(frase);
    for (const [quem, nome] of [['ref', ctx.ref], ['me', ctx.me]]) if (nome && new RegExp('\\b' + norm(nome).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(f)) {
      // "venci o Zyzz" fala de mim; "o Zyzz subiu" fala dele
      if (quem === 'ref' && /\b(venci|derrotei|ganhei d[eoa]|perdi (pr[oa]|para|d[eoa])|ataquei|bati n[oa])\b/.test(f)) return 'me';
      return quem;
    }
    if (PRIMEIRA.test(frase)) return 'me';
    if (/\b(ele|ela|dele|dela)\b/i.test(frase)) return 'outro';
    return ctx.ultimo || 'me';
  }

  function eventos(frase) {
    const ev = [], f = frase.replace(/\s+/g, ' ');
    let m;
    // ---- nível
    if ((m = f.match(new RegExp(`\\b(?:subi|upei|cheguei|passei|fui|t[oô]|estou|ele est[aá]|ela est[aá]|subiu|chegou|passou|foi)\\s+(?:de\\s+n[ií]vel\\s+)?(?:pr[oa]|para o|pro|ao|no|para)?\\s*(?:n[ií]vel|nv|lvl|lv|level)?\\s*${NUM}(?!\\s*n[ií]veis)`, 'i'))) && !attrOf(f.slice(Math.max(0, m.index - 22), m.index + m[0].length + 12))) ev.push({ tipo: 'nivel', valor: num(m[1]) });
    else if ((m = f.match(new RegExp(`\\b(?:n[ií]vel|lvl|lv|level)\\s*${NUM}`, 'i')))) ev.push({ tipo: 'nivel', valor: num(m[1]) });
    else if ((m = f.match(new RegExp(`\\b(?:upei|subi|upou|subiu)\\s+${NUM}\\s*n[ií]veis`, 'i')))) ev.push({ tipo: 'nivel', delta: num(m[1]) });
    else if (/\b(subi|upei|upou|subiu)\s+(de\s+)?n[ií]vel\b|\b(upei|upou)\b(?!\s+(?:\d|um|uma|dois|tr[eê]s)\s*(?:pontos?|em|de|no|na))/i.test(f)) ev.push({ tipo: 'nivel', delta: 1 });

    // ---- atributos: "+3 força", "coloquei 3 (pontos) em força", "força +3", "força foi pra 520"
    const reAdd = new RegExp(`(?:\\+\\s*|\\b(?:coloquei|botei|pus|adicionei|investi|apliquei|joguei|distribu[ií]|aumentei|subi|colocou|botou|p[oô]s|aumentou)\\s+(?:mais\\s+)?)${NUM}\\s*(?:pontos?|pts?)?\\s*(?:de|em|no|na|n[ao]s?)?\\s*${ATTR_ANY}`, 'gi');
    while ((m = reAdd.exec(f))) { const a = attrOf(m[2]); if (a) ev.push({ tipo: 'atributo', attr: a[0], nome: a[1], delta: num(m[1]) }); }
    const rePos = new RegExp(`${ATTR_ANY}\\s*(?:\\+\\s*${NUM}|(?:subiu|aumentou|ganhou)\\s+(?:mais\\s+)?${NUM}(?!\\s*(?:pr|para))|(?:subiu|aumentou|foi|est[aá]|ficou|t[aá])\\s+(?:em\\s+|de\\s+\\d+\\s+)?(?:pr[ao]|para|em)?\\s*${NUM})`, 'gi');
    while ((m = rePos.exec(f))) { const a = attrOf(m[1]); if (!a) continue; const d = m[2] || m[3]; if (d) ev.push({ tipo: 'atributo', attr: a[0], nome: a[1], delta: num(d) }); else if (m[4]) ev.push({ tipo: 'atributo', attr: a[0], nome: a[1], valor: num(m[4]) }); }
    if (ev.some(e => e.tipo === 'atributo')) { const reE = new RegExp(`\\b(?:e|,)\\s*\\+?\\s*${NUM}\\s*(?:pontos?|pts?)?\\s*(?:de|em|no|na)\\s*${ATTR_ANY}`, 'gi'); while ((m = reE.exec(f))) { const a = attrOf(m[2]); if (a && !ev.some(e => e.attr === a[0])) ev.push({ tipo: 'atributo', attr: a[0], nome: a[1], delta: num(m[1]) }); } }
    // "aumentei força e físico" sem número
    if (!ev.some(e => e.tipo === 'atributo') && /\b(aumentei|subi|upei|coloquei|investi|melhorei)\b/i.test(f)) ATTR.forEach(a => { if (a[2].test(f)) ev.push({ tipo: 'atributo', attr: a[0], nome: a[1], delta: null }); });

    // ---- pontos grátis
    if ((m = f.match(new RegExp(`${NUM}\\s*pontos?\\s*(?:gr[aá]tis|livres?|para distribuir|sobrando|pra distribuir)`, 'i')))) ev.push({ tipo: 'pontos', valor: num(m[1]) });
    else if (/\b(sem|zero|nenhum)\s+pontos?\s*(gr[aá]tis|livres?)?\b|\bdistribu[ií] tudo\b/i.test(f)) ev.push({ tipo: 'pontos', valor: 0 });

    // ---- ouro e dinheiro
    const moeda = (txt) => /\bouro\b|\bgold\b|\bgemas?\b/i.test(txt) ? 'ouro' : 'dinheiro';
    const reSaldo = new RegExp(`\\b(?:tenho|t[oô] com|estou com|fiquei com|sobrou|sobraram|saldo(?: de| [eé])?|tem|est[aá] com|ficou com)\\s*(?:uns|umas|cerca de|quase)?\\s*\\$?\\s*${NUM}\\s*(?:\\$|reais|pila|de\\s+)?\\s*(ouro|gold|dinheiro|grana|reais|\\$|de grana)?`, 'gi');
    while ((m = reSaldo.exec(f))) { const v = num(m[1]); if (v == null || /pontos?|energia|n[ií]vel|honra/i.test(f.slice(m.index, m.index + m[0].length + 10))) continue; ev.push({ tipo: moeda(m[0] + ' ' + (m[2] || '')), valor: v }); }
    if (ev.some(e => (e.tipo === 'dinheiro' || e.tipo === 'ouro') && e.valor != null)) { const reE = new RegExp(`\\b(?:e|,)\\s*${NUM}\\s*(?:de\\s+)?(ouro|gold|dinheiro|grana)\\b`, 'gi'); while ((m = reE.exec(f))) { const t = moeda(m[2]); if (!ev.some(e => e.tipo === t)) ev.push({ tipo: t, valor: num(m[1]) }); } }
    const reGanho = new RegExp(`\\b(ganhei|recebi|faturei|juntei|lucrei|gastei|paguei|perdi|torrei|ganhou|gastou)\\s+(?:uns|umas|mais|cerca de)?\\s*\\$?\\s*${NUM}\\s*(?:de\\s+)?(ouro|gold|dinheiro|grana|reais|\\$|pila)?`, 'gi');
    while ((m = reGanho.exec(f))) { const v = num(m[2]); const resto = f.slice(m.index + m[0].length, m.index + m[0].length + 20); if (v == null || /^\s*(duelos?|lutas?|pontos?|n[ií]ve|vezes|de energia|energia|honra|xp)/i.test(resto) || /duelos?|lutas?/i.test(m[0]) || (!m[3] && /duelos?|lutas?/i.test(f))) continue; if (!m[3] && /^\s*(de )?\w/i.test(resto) && !/^\s*(hoje|agora|no|na|em|com|e\b|,)/i.test(resto)) continue; const neg = /gast|pag|perd|torr/i.test(m[1]); ev.push({ tipo: moeda(m[0]), delta: neg ? -v : v }); }

    // ---- energia
    if ((m = f.match(new RegExp(`(?:energia\\s*(?:est[aá]|t[aá]|em|com|:)?\\s*(?:em\\s+)?${NUM})|(?:${NUM}\\s*de\\s+energia)`, 'i')))) ev.push({ tipo: 'energia', valor: num(m[1] || m[2]) });

    // ---- honra
    if ((m = f.match(new RegExp(`honra\\s*(?:est[aá]|t[aá]|em|de|:)?\\s*(?:em\\s+)?${NUM}`, 'i')))) ev.push({ tipo: 'honra', valor: num(m[1]) });

    // ---- duelos
    if ((m = f.match(new RegExp(`\\b(?:ganhei|venci)\\s+${NUM}\\s*(?:duelos?|lutas?)`, 'i')))) ev.push({ tipo: 'duelos', vitorias: num(m[1]) });
    if ((m = f.match(new RegExp(`\\bperdi\\s+${NUM}\\s*(?:duelos?|lutas?)`, 'i')))) ev.push({ tipo: 'duelos', derrotas: num(m[1]) });
    if (ev.some(e => e.tipo === 'duelos' && e.vitorias != null) && !ev.some(e => e.derrotas != null) && (m = f.match(new RegExp(`\\be\\s+perdi\\s+${NUM}(?!\\s*(?:de|\\$|ouro|dinheiro))`, 'i')))) ev.push({ tipo: 'duelos', derrotas: num(m[1]) });
    const reVenci = /\b(?:venci|derrotei|matei|amassei|ganhei d[oa]|ganhei de|bati n[oa])\s+(?:o |a |do |da )?([A-Z][\w.\-]{1,24}|[\w.\-]*\d[\w.\-]*)/g;
    while ((m = reVenci.exec(frase))) if (!/^(duelo|luta|ouro|um|uma)/i.test(m[1])) ev.push({ tipo: 'duelo', rival: m[1], venceu: true });
    const rePerdi = /\bperdi\s+(?:pr[oa]|para o|para a|para|d[oa]|de)\s+([A-Z][\w.\-]{1,24}|[\w.\-]*\d[\w.\-]*)/g;
    while ((m = rePerdi.exec(frase))) ev.push({ tipo: 'duelo', rival: m[1], venceu: false });

    // ---- comida
    const reComi = /\b(?:comi|tomei|bebi|usei|ativei|comeu|tomou)\s+(?:um |uma |o |a )?((?:energ[eé]tico|caf[eé]|macarr[aã]o|cenoura|suco|barra|adrenalina clandestina|t[oô]nico|soro|sobrecarga)[\w\sçãéêíóú-]{0,25}?)(?=[,.;!]| e |$)/gi;
    while ((m = reComi.exec(f))) ev.push({ tipo: 'comida', item: limpa(m[1]) });

    // ---- itens novos / vendidos / equipados
    const reItem = /\b(ganhei|comprei|consegui|peguei|dropou|caiu|achei|tirei|recebi|ganhou|comprou|conseguiu|pegou)\s+(?:um |uma |o |a |mais um |mais uma |um novo |uma nova |o novo |a nova )?([^,.;!]+?)(?=[,.;!]|\s+e\s+(?:coloquei|botei|subi|tenho|t[oô]|ganhei|comprei|vendi|perdi|venci)|$)/gi;
    while ((m = reItem.exec(f))) {
      let it = limpa(m[2]);
      if (!it || new RegExp(`^${NUM}`, 'i').test(it) || /^(de |d[oa] )|duelos?|lutas?|pontos?|n[ií]vel|ouro$|dinheiro|grana|xp\b|honra|energia/i.test(it) || it.length > 40) continue;
      ev.push({ tipo: 'item', acao: /compr/i.test(m[1]) ? 'comprou' : 'ganhou', item: it.replace(/\s+(?:[eé]pic[oa]|lend[aá]ri[oa]|[uú]nic[oa]|comum|de ouro|dourad[oa])\b/gi, '').replace(/\s+(?:no|na|nos|nas|do|da|pelo|pela|em|com|hoje|agora|ontem)\b.*$/i, '').trim(), raridade: rarOf(it) });
    }
    const reVendi = /\b(vendi|troquei|descartei|vendeu)\s+(?:o |a |um |uma |meu |minha )?([^,.;!]+?)(?=[,.;!]|\s+(?:e|por|pra|para)\s+|$)/gi;
    while ((m = reVendi.exec(f))) ev.push({ tipo: 'venda', item: limpa(m[2]) });
    const reEquip = /\b(equipei|coloquei|botei|troquei pel[oa]|troquei pra|troquei para)\s+(?:o |a |um |uma )?([A-Z][^,.;!]{1,30}?)(?=[,.;!]| no | na | e |$)/g;
    while ((m = reEquip.exec(frase))) if (!attrOf(m[2])) ev.push({ tipo: 'equipou', item: limpa(m[2]), raridade: rarOf(m[2]) });

    // ---- objetivo
    if (/\b(quero|meu objetivo|foco|focar)\b.*\b(duelos?|pvp)\b/i.test(f)) ev.push({ tipo: 'objetivo', valor: 'duelos' });
    else if (/\b(quero|meu objetivo|foco|focar)\b.*\b(upar|subir|evolu)/i.test(f)) ev.push({ tipo: 'objetivo', valor: 'evolução' });
    else if (/\b(quero|meu objetivo|foco|focar)\b.*\b(ranking|top|honra)\b/i.test(f)) ev.push({ tipo: 'objetivo', valor: 'ranking' });
    return ev;
  }

  // divide em frases e em orações ligadas por "e"/"mas" quando mudam de assunto
  function ler(texto, ctx = {}) {
    const partes = String(texto || '').split(/(?<=[.!?;\n])\s+|\n+/).flatMap(s => s.split(/,\s+(?=(?:e\s+)?(?:o|a)\s+[A-Z])|\s+mas\s+|\s+j[aá]\s+(?=o|a)\s*/));
    const out = []; let ultimo = 'me';
    for (const p of partes) {
      const t = p.trim(); if (!t) continue;
      const q = sujeito(t, { ...ctx, ultimo }); ultimo = q;
      const evs = eventos(t);
      // remove duplicados (mesmo tipo e valores)
      const vist = new Set();
      evs.forEach(e => { const k = JSON.stringify(e); if (!vist.has(k)) { vist.add(k); out.push({ ...e, quem: q, frase: t }); } });
    }
    return out;
  }

  function descrever(e, ctx = {}) {
    const fmt = n => n == null ? '' : Number(n).toLocaleString('pt-BR');
    const sg = n => (n > 0 ? '+' : '') + fmt(n);
    const q = e.quem === 'ref' ? (ctx.ref || 'Referência') : e.quem === 'outro' ? 'Outra pessoa' : 'Você';
    switch (e.tipo) {
      case 'nivel': return `${q} · nível ${e.valor != null ? fmt(e.valor) : sg(e.delta || 1)}`;
      case 'atributo': return `${q} · ${e.nome} ${e.delta != null ? sg(e.delta) : e.valor != null ? '= ' + fmt(e.valor) : 'aumentou'}`;
      case 'pontos': return `${q} · ${fmt(e.valor)} pontos grátis`;
      case 'dinheiro': return `${q} · dinheiro ${e.valor != null ? '= ' + fmt(e.valor) + ' $' : sg(e.delta) + ' $'}`;
      case 'ouro': return `${q} · ouro ${e.valor != null ? '= ' + fmt(e.valor) : sg(e.delta)}`;
      case 'energia': return `${q} · energia ${fmt(e.valor)}`;
      case 'honra': return `${q} · honra ${fmt(e.valor)}`;
      case 'duelos': return `${q} · ${e.vitorias != null ? fmt(e.vitorias) + ' vitórias' : fmt(e.derrotas) + ' derrotas'} em duelos`;
      case 'duelo': return `${q} · ${e.venceu ? 'venceu' : 'perdeu para'} ${e.rival}`;
      case 'comida': return `${q} · comida ativa: ${e.item}`;
      case 'item': return `${q} · ${e.acao} ${e.item}${e.raridade ? ' (' + RAR_PT[e.raridade] + ')' : ''}`;
      case 'venda': return `${q} · vendeu ${e.item}`;
      case 'equipou': return `${q} · equipou ${e.item}`;
      case 'objetivo': return `${q} · objetivo: ${e.valor}`;
    }
    return q + ' · ' + e.tipo;
  }

  const API = { ler, descrever, num };
  if (typeof module !== 'undefined') module.exports = API; else root.Leitor = API;
})(typeof window !== 'undefined' ? window : globalThis);
