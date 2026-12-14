// node parser.test.js  → confere o leitor com frases do jeito que as pessoas escrevem
const L = require('./parser.js');
const ctx = { me: 'alanspain', ref: 'Zyzz' };
const casos = [
  ['subi pro 50 hoje e coloquei 3 pontos em força', ['nivel=50', 'atributo:attack+3']],
  ['Coloquei +2 em físico e 1 em sorte', ['atributo:endurance+2', 'atributo:luck+1']],
  ['tenho 12 mil de dinheiro e 340 de ouro', ['dinheiro=12000', 'ouro=340']],
  ['ganhei uma M70 épica no evento', ['item:M70:EPIC']],
  ['comprei um Big House e vendi o Laptop', ['item:Big House', 'venda:Laptop']],
  ['venci o Matatudo duas vezes mas perdi pro Zyzz', ['duelo:Matatudo:true', 'duelo:Zyzz:false']],
  ['o Zyzz subiu pro 135', ['ref:nivel=135']],
  ['gastei 4.500 em pontos, tô com 3 pontos grátis', ['dinheiro-4500', 'pontos=3']],
  ['comi macarrão e tomei um energético de morango', ['comida:macarrão', 'comida:energético de morango']],
  ['minha força tá em 520 agora', ['atributo:attack=520']],
  ['energia em 180, honra 900', ['energia=180', 'honra=900']],
  ['ganhei 7 duelos e perdi 2', ['duelos+7', 'duelos-2']],
  ['ganhei 1,5k de ouro na roleta', ['ouro+1500']],
  ['quero focar em subir de nível', ['objetivo=evolução']],
];
const resumo = e => ({
  nivel: () => `nivel=${e.valor ?? '+' + e.delta}`, atributo: () => `atributo:${e.attr}${e.delta != null ? '+' + e.delta : '=' + e.valor}`,
  dinheiro: () => e.valor != null ? `dinheiro=${e.valor}` : `dinheiro${e.delta > 0 ? '+' : ''}${e.delta}`, ouro: () => e.valor != null ? `ouro=${e.valor}` : `ouro${e.delta > 0 ? '+' : ''}${e.delta}`,
  item: () => `item:${e.item}${e.raridade ? ':' + e.raridade : ''}`, venda: () => `venda:${e.item}`, duelo: () => `duelo:${e.rival}:${e.venceu}`,
  pontos: () => `pontos=${e.valor}`, comida: () => `comida:${e.item.toLowerCase()}`, energia: () => `energia=${e.valor}`, honra: () => `honra=${e.valor}`,
  duelos: () => e.vitorias != null ? `duelos+${e.vitorias}` : `duelos-${e.derrotas}`, objetivo: () => `objetivo=${e.valor}`, equipou: () => `equipou:${e.item}`,
}[e.tipo]?.() || e.tipo);
let ok = 0;
for (const [txt, esp] of casos) {
  const evs = L.ler(txt, ctx), got = evs.map(e => (e.quem === 'ref' ? 'ref:' : '') + resumo(e));
  const falta = esp.filter(x => !got.includes(x)), sobra = got.filter(x => !esp.includes(x));
  if (!falta.length && !sobra.length) { ok++; continue; }
  console.log(`✗ "${txt}"\n   esperado: ${esp.join(' | ')}\n   obtido:   ${got.join(' | ')}`);
}
console.log(`${ok}/${casos.length} frases certas`);
process.exitCode = ok === casos.length ? 0 : 1;
// conversa solta
const extra = [
  ['hoje eu upei, botei 6 pontos em físico, peguei um colete épico e tô com 30k', ['nivel=+1', 'atributo:endurance+6', 'dinheiro=30000', 'item:colete:EPIC']],
  ['minha sorte foi pra 300 e a tenacidade subiu 4', ['atributo:luck=300', 'atributo:toughness+4']],
  ['upei 2 níveis', ['nivel=+2']],
];
let ok2 = 0;
for (const [txt, esp] of extra) { const got = L.ler(txt, ctx).map(e => (e.quem === 'ref' ? 'ref:' : '') + resumo(e)); const bad = esp.filter(x => !got.includes(x)).length + got.filter(x => !esp.includes(x)).length; if (!bad) ok2++; else console.log(`✗ "${txt}"\n   esperado: ${esp.join(' | ')}\n   obtido:   ${got.join(' | ')}`); }
console.log(`${ok2}/${extra.length} frases de conversa certas`);
if (ok2 !== extra.length) process.exitCode = 1;
