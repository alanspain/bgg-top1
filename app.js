// ================= DADOS DA WIKI =================
const CL={
 "Tático":{cor:"var(--c-tactician)",ico:"💥",tag:"O canhão • maior dano",vida:2,dano:20.7,esq:7.1,prot:10,fraco:"espingarda",forte:"fuzil de assalto",teste:"+2 Físico e +1 Força",tip:"Se já aguenta a luta e falta pouco para vencer, teste inverter."},
 "Vilão":{cor:"var(--c-rogue)",ico:"⚖️",tag:"O equilibrado • maior esquiva",vida:3.85,dano:8.65,esq:10.1,prot:25,fraco:"fuzil de assalto",forte:"espingarda sniper",teste:"+1 Força e +1 Físico; o 3º no que mais ajuda",tip:"Falta sobreviver: Físico. Falta encerrar antes: Força."},
 "Atacador":{cor:"var(--c-bully)",ico:"🛡️",tag:"O tanque • maior Vida e proteção",vida:4.4,dano:5.1,esq:9.1,prot:50,fraco:"espingarda sniper",forte:"espingarda",teste:"+2 Força e +1 Físico",tip:"Se Força não reduz os turnos, compare Físico ou Sorte."}};
const XPT=[[1,0,5,5],[2,5,6,12.8],[3,11,13,20.6],[4,24,24,28.3],[5,48,42,36.1],[6,90,66,43.9],[7,156,97,51.7],[8,253,136,59.4],[9,389,180,67.2],[10,569,238,75],[11,807,308,77],[12,1115,389,79],[13,1504,481,81],[14,1985,587,83],[15,2572,705,85],[16,3277,839,87],[17,4116,988,89],[18,5104,1151,91],[19,6255,1330,93],[20,7585,1528,95],[25,17546,2784,105],[30,34781,4551,115],[35,61988,6900,125],[40,102218,9901,135],[45,158862,13621,145],[50,235643,18122,155],[60,466091,29727,175],[70,829613,45204,195],[80,1367068,65024,215],[90,2123959,89645,235],[100,3150303,119511,255],[110,4500512,155058,305.6],[120,6233302,196707,350],[150,14377078,362424,483.3],[200,42273785,798421,705.6],[250,97684003,1475581,927.8],[300,193795269,2439670,1150],[400,572020363,5403597,1594.4],[500,1326097733,10028280,2038.9]];
const GRID=[["4×4",1],["5×4",1],["6×4",4],["6×5",7],["7×5",11],["8×5",16],["8×6",22],["9×6",29],["10×6",37],["10×7",46],["11×7",56],["12×7",67],["12×8",79]];
const xpBonus=l=>l<=30?1.15:l<=60?1.10:l<=100?1.05:l<=200?1.03:1;
function interp(l,ix){let a=XPT[0],b=XPT[XPT.length-1];for(let i=0;i<XPT.length-1;i++)if(l>=XPT[i][0]&&l<=XPT[i+1][0]){a=XPT[i];b=XPT[i+1];break}if(l>=b[0])return b[ix];const t=(l-a[0])/((b[0]-a[0])||1);return a[ix]+(b[ix]-a[ix])*t}
const toNext=l=>interp(l,2), enPerLv=l=>interp(l,3), xpPerEn=l=>toNext(l)/enPerLv(l);

// ================= ESTADO =================
let S=JSON.parse(localStorage.getItem('bgg')||'{}');S.f=S.f||{};S.ref=S.ref||{};S.days=S.days||[];S.rv=S.rv||{};S.chk=S.chk||{};
const save=()=>{localStorage.setItem('bgg',JSON.stringify(S));hdr()};
const $=id=>document.getElementById(id);const N=v=>+String(v||0).replace(/\./g,'').replace(',','.')||0;
const fmt=(n,d=0)=>(+n).toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:d});
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),2200)}
function hdr(){document.documentElement.style.setProperty('--cc',CL[S.cls]?.cor||'var(--win-red)');$('hClass').textContent=S.cls||'sem classe';$('hLv').textContent='Nív. '+(S.f.lv||'—');$('hCoins').textContent='$ '+(S.f.coins?fmt(S.f.coins):'—');navMarks()}
function anim(el,to,d=0){const s=performance.now();const f=t=>{const p=Math.min(1,(t-s)/700);el.textContent=fmt(to*(1-Math.pow(1-p,3)),d);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function kpis(id,arr){$(id).innerHTML=arr.map((k,i)=>`<div class="kpi" style="animation:in .5s ${i*.07}s both"><small>${k[0]}</small><b data-v="${k[1]}" data-d="${k[3]||0}">${typeof k[1]=='number'?'0':k[1]}</b><i>${k[2]||''}</i></div>`).join('');$(id).querySelectorAll('b').forEach(b=>{const v=b.dataset.v;if(!isNaN(v)&&v!=='')anim(b,+v,+b.dataset.d)})}

// ================= NAV =================
const MODS=[["classe","Classe"],["ficha","Ficha"],["ref","Referência"],["pontos","Pontos"],["comparar","Comparar"],["chance","Chance"],["evo","Evolução"],["missoes","Missões"],["bi","Inteligência"],["resumo","Resumo"]];
$('nav').innerHTML=MODS.map((m,i)=>`<button data-m="${m[0]}"><span class="n">${String(i+1).padStart(2,'0')}</span>${m[1]}</button>`).join('');
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.m)};
function navMarks(){const done={classe:!!S.cls,ficha:!!S.f.lv,ref:!!S.ref.lv,pontos:!!S.ptsDone,comparar:!!S.cmpDone,chance:!!S.rv.lv,evo:S.days.length>0,missoes:!!S.misDone,bi:!!S.f.lv,resumo:false};document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('ok',done[b.dataset.m]))}
function go(m){document.querySelectorAll('.mod').forEach(x=>x.classList.toggle('on',x.id=='m-'+m));document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.m==m));S.last=m;save();window.scrollTo({top:0,behavior:'smooth'});({ficha:renderFicha,ref:renderRef,pontos:prefillPts,comparar:cmpKpis,chance:prefillRv,evo:renderEvo,missoes:calcMis,bi:renderBI,resumo:renderRes})[m]?.()}

// ================= CLASSE =================
function renderCls(){$('cls').innerHTML=Object.entries(CL).map(([n,c],i)=>`<div class="cl ${S.cls==n?'sel':''}" data-onclick="pickClass('${n}')" style="--cc:${c.cor};animation:in .5s ${i*.1}s both"><div class="hd"><span class="ico">${c.ico}</span><h3>${i+1}. ${n}</h3><div class="tag">${c.tag}</div></div><div class="bd">
<div class="sm">Fator de Vida ×${c.vida}</div><div class="bar"><span data-w="${c.vida/4.4*100}"></span></div>
<div class="sm">Dano por nível ${c.dano}</div><div class="bar"><span data-w="${c.dano/20.7*100}"></span></div>
<div class="sm">Esquiva ${c.esq}%</div><div class="bar"><span data-w="${c.esq/10.1*100}"></span></div>
<div class="sm">Proteção ${c.prot}%</div><div class="bar"><span data-w="${c.prot/50*100}"></span></div>
<p class="sm">Sofre +15% de <b>${c.fraco}</b>; toma −15% de <b>${c.forte}</b>.</p></div></div>`).join('');setTimeout(()=>document.querySelectorAll('.cl .bar span').forEach(s=>s.style.width=s.dataset.w+'%'),80)}
function pickClass(n){S.cls=n;S.f.cls=n;save();renderCls();toast('Classe: '+n);setTimeout(()=>go('ficha'),600)}

// ================= OCR =================
const FIELDS=[["lv","Nível"],["str","Força de ataque"],["phy","Físico"],["luck","Sorte"],["tough","Tenacidade"],["dmg","Dano"],["hp","Vida"],["crit","Golpe crítico %"],["res","Resistência %"],["coins","Moedas"],["free","Pontos grátis"],["gold","Ouro"],["energy","Energia"],["honor","Honra"]];
const KEYS={lv:/n[ií]vel|level|lv/i,str:/for[çc]a|ataque|attack/i,phy:/f[ií]sico|physi/i,luck:/sorte|luck/i,tough:/tenac|tough/i,dmg:/dano|damage/i,hp:/vida|life|hp|health/i,crit:/cr[ií]tic/i,res:/resist/i,coins:/moeda|dinheiro|money|\$/i,free:/gr[aá]tis|livre|free/i,gold:/ouro|gold/i,energy:/energia|energy/i,honor:/honra|honor/i};
function parseOCR(txt){const out={};txt.split(/\n/).forEach(line=>{const m=line.match(/(\d[\d.,]*)\s*%?/g);if(!m)return;for(const k in KEYS){if(out[k]==null&&KEYS[k].test(line)){out[k]=N(m[m.length-1].replace('%',''));break}}});return out}
function setupDrop(dz,fi,pg,im,cb){const d=$(dz),f=$(fi);const run=file=>{if(!file)return;const url=URL.createObjectURL(file);$(im).innerHTML=`<img src="${url}">`;if(!window.Tesseract){cb(null,'Leitor indisponível (sem internet?). Preencha à mão.');return}$(pg).style.display='block';Tesseract.recognize(file,'por+eng',{logger:m=>{if(m.progress!=null)$(pg).firstElementChild.style.width=m.progress*100+'%'}}).then(r=>{$(pg).style.display='none';cb(parseOCR(r.data.text),r.data.text)}).catch(()=>cb(null,'Não consegui ler. Preencha à mão.'))};
 f.onchange=()=>run(f.files[0]);d.ondragover=e=>{e.preventDefault();d.classList.add('hv')};d.ondragleave=()=>d.classList.remove('hv');d.ondrop=e=>{e.preventDefault();d.classList.remove('hv');run(e.dataTransfer.files[0])};
 document.addEventListener('paste',e=>{if(!$(dz).closest('.mod').classList.contains('on'))return;const it=[...e.clipboardData.items].find(i=>i.type.startsWith('image'));if(it)run(it.getAsFile())})}

// ================= FICHA =================
const derive=f=>{const c=CL[f.cls||S.cls];if(!c||!f.lv)return{};return{hp:f.phy?Math.ceil(f.phy*(f.lv+1)*c.vida):null,crit:f.luck?Math.min(50,f.luck/(40.38*f.lv)*100):null,res:f.tough?Math.min(40,f.tough/(44.27*f.lv)*100):null}};
function formHTML(pref,obj,list){return list.map(([k,l])=>`<div><label>${l}</label><input id="${pref+k}" value="${obj[k]??''}" placeholder="desconhecido"></div>`).join('')}
function renderFicha(){$('fForm').innerHTML=formHTML('ff_',S.f,FIELDS)+`<div><label>Objetivo</label><select id="ff_goal">${['duelos','evolução','ranking','equilíbrio'].map(o=>`<option ${S.f.goal==o?'selected':''}>${o}</option>`).join('')}</select></div><div><label>Reserva de moedas</label><input id="ff_reserve" value="${S.f.reserve||0}"></div><div style="grid-column:1/-1"><label>Itens equipados e bônus</label><input id="ff_items" value="${S.f.items||''}"></div>`;
 const f=S.f,d=derive(f),c=CL[S.cls]||{};
 kpis('kFicha',[["Vida calculada",d.hp||'—',f.hp?(Math.abs(d.hp-f.hp)<2?'confere com a ficha':'ficha: '+fmt(f.hp)+' (itens/comida)'):'Físico×(nív+1)×fator'],["Crítico base",d.crit!=null?d.crit:'—','Sorte ÷ (40,38×nível), máx. 50%',1],["Resist. crítico",d.res!=null?d.res:'—','Tenacidade ÷ (44,27×nível), máx. 40%',1],["Pontos possíveis",f.lv?(N(f.free)+Math.floor(Math.max(0,N(f.coins)-N(f.reserve))/1500)):'—','grátis + moedas÷1.500'],["XP p/ próximo nível",f.lv?Math.round(toNext(f.lv)):'—','tabela da wiki']]);
 const g=GRID.filter(x=>x[1]<=(f.lv||0)).pop()||GRID[0],gn=GRID.find(x=>x[1]>(f.lv||0));
 $('sheetView').innerHTML=`<div class="ava">${c.ico||'🕴️'}<span class="lv">NÍV. ${f.lv||'?'}</span></div><div><h3 style="font-size:30px;color:var(--gold2)">${S.cls||'Escolha a classe'} <span class="sm">${c.tag||''}</span></h3>
 <div class="attr" style="margin:10px 0">${[['Força de ataque','str'],['Físico','phy'],['Sorte','luck'],['Tenacidade','tough']].map(a=>`<div class="at"><span>${a[0]}</span><b>${f[a[1]]?fmt(f[a[1]]):'—'}</b></div>`).join('')}
 ${[['Dano','dmg'],['Vida','hp'],['Crítico','crit','%'],['Resistência','res','%']].map(a=>`<div class="at d"><span>${a[0]}</span><b>${f[a[1]]!=null&&f[a[1]]!==''?fmt(f[a[1]],a[2]?1:0)+(a[2]||''):'—'}</b></div>`).join('')}</div>
 <p class="sm">💰 ${f.coins?fmt(f.coins):'—'} $ · 🥇 ${f.gold?fmt(f.gold):'—'} ouro · ⚡ ${f.energy||'—'}/200 · 🎖️ honra ${f.honor||'—'} · Grade ${g[0]}${gn?` (próxima ${gn[0]} no nível ${gn[1]})`:''}</p></div>`}
function readForm(pref,list){const o={};list.forEach(([k])=>{const v=$(pref+k).value.trim();o[k]=v===''?null:N(v)});return o}
function saveFicha(){Object.assign(S.f,readForm('ff_',FIELDS));S.f.goal=$('ff_goal').value;S.f.reserve=N($('ff_reserve').value);S.f.items=$('ff_items').value;S.f.cls=S.cls;const d=derive(S.f);['hp','crit','res'].forEach(k=>{if(S.f[k]==null&&d[k]!=null)S.f[k]=+d[k].toFixed(1)});save();renderFicha();toast('Ficha salva')}
setupDrop('drop1','f1','pg1','im1',(o,t)=>{if(!o){$('ocr1').textContent=t;return}const n=Object.keys(o).length;Object.entries(o).forEach(([k,v])=>{const e=$('ff_'+k);if(e){e.value=v;e.style.borderColor='var(--gold)'}});$('ocr1').textContent=n?`Reconheci ${n} campo(s), marcados em dourado. Confira antes de salvar.`:'Não reconheci campos. Preencha à mão.'});

// ================= REFERENCIA =================
const RF=[["name","Nome"],["lv","Nível"],["str","Força"],["phy","Físico"],["luck","Sorte"],["tough","Tenacidade"],["dmg","Dano"],["hp","Vida"]];
function renderRef(){$('rForm').innerHTML=RF.map(([k,l])=>`<div><label>${l}</label><input id="rf_${k}" value="${S.ref[k]??''}"></div>`).join('');compareRef()}
function saveRef(){RF.forEach(([k])=>{const v=$('rf_'+k).value;S.ref[k]=k=='name'?v:(v===''?null:N(v))});save();compareRef();toast('Referência salva')}
setupDrop('drop2','f2','pg2','im2',o=>{if(o)Object.entries(o).forEach(([k,v])=>{const e=$('rf_'+(k=='str'?'str':k));if(e)e.value=v})});
function compareRef(){const f=S.f,r=S.ref;if(!r.lv||!f.lv){kpis('kRef',[["Status","—","preencha sua ficha e a do referência"]]);return}
 const A=['str','phy','luck','tough'],L={str:'Força',phy:'Físico',luck:'Sorte',tough:'Tenacidade'};
 const ps=(o,k)=>o[k]/(o.lv),sm=o=>A.reduce((s,k)=>s+(o[k]||0),0);
 const gap=A.map(k=>({k,me:f[k]||0,rf:r[k]||0,pm:(f[k]||0)/f.lv,pr:(r[k]||0)/r.lv,shM:(f[k]||0)/sm(f),shR:(r[k]||0)/sm(r)}));
 const falta=gap.reduce((s,g)=>s+Math.max(0,g.pr*f.lv-g.me),0);
 kpis('kRef',[["Pontos totais",sm(f),'referência: '+fmt(sm(r))],["Pontos por nível",sm(f)/f.lv,'referência: '+fmt(sm(r)/r.lv,1),1],["Pontos p/ empatar no seu nível",Math.ceil(falta),'≈ '+fmt(Math.ceil(falta)*1500)+' $'],["Diferença de nível",r.lv-f.lv,r.lv>f.lv?`golpe dele em você ×${(1-(r.lv-f.lv)/((r.lv-f.lv)+50)).toFixed(2)}?`:'']]);
 const cv=$('cvRef'),x=cv.getContext('2d');cv.width=cv.clientWidth*2;cv.height=520;x.scale(2,2);const W=cv.clientWidth,bw=W/4;x.font='12px Inter';
 gap.forEach((g,i)=>{const mx=Math.max(...gap.map(q=>Math.max(q.shM,q.shR)))||1;[[g.shM,'#ea5244',-14],[g.shR,'#4f4943',2]].forEach(([v,c,o])=>{const h=v/mx*190;x.fillStyle=c;x.fillRect(i*bw+bw/2+o,230-h,12,h)});x.fillStyle='#8a7f75';x.fillText(L[g.k],i*bw+bw/2-24,250)});
 x.fillStyle='#ea5244';x.fillText('■ você',8,14);x.fillStyle='#4f4943';x.fillText('■ referência',70,14);
 const pri=gap.map(g=>({...g,d:g.pr*f.lv-g.me})).sort((a,b)=>b.d-a.d)[0];
 $('refOut').innerHTML=`<div class="verdict"><b>Próximo foco:</b> ${L[pri.k]}. No seu nível, a proporção do referência daria ${fmt(pri.pr*f.lv)}; você tem ${fmt(pri.me)} (faltam ${fmt(Math.max(0,pri.d))}).</div><table><tr><th>Atributo</th><th class="r">Você</th><th class="r">Ref.</th><th class="r">Seu %</th><th class="r">Ref. %</th></tr>${gap.map(g=>`<tr><td>${L[g.k]}</td><td class="r">${fmt(g.me)}</td><td class="r">${fmt(g.rf)}</td><td class="r">${fmt(g.shM*100,1)}%</td><td class="r">${fmt(g.shR*100,1)}%</td></tr>`).join('')}</table>${r.lv&&f.lv&&S.cls?'':''}`}

// ================= PONTOS =================
function prefillPts(){if(S.f.free!=null)$('pFree').value=S.f.free;if(S.f.coins!=null)$('pCoins').value=S.f.coins;$('pRes').value=S.f.reserve||0;calcPts(true)}
function calcPts(silent){const fr=N($('pFree').value),co=N($('pCoins').value),re=N($('pRes').value),cs=N($('pCost').value)||1500,c=CL[S.cls];
 const disp=Math.max(0,co-re),buy=Math.floor(disp/cs),tot=fr+buy,sobra=disp-buy*cs;
 kpis('kPts',[["Pontos grátis",fr],["Pontos comprados",buy,'custo '+fmt(buy*cs)+' $'],["Total a distribuir",tot],["Sobra",sobra,'$'],["Falta p/ +1 ponto",cs-sobra,'$']]);
 if(!c||!tot){$('ptsOut').textContent=c?'Sem pontos para distribuir agora.':'Escolha a classe primeiro.';return}
 const split=(w)=>{const s=w.reduce((a,b)=>a+b,0);const r=w.map(v=>Math.floor(tot*v/s));let k=tot-r.reduce((a,b)=>a+b,0);for(let i=0;k>0;i=(i+1)%4,k--)r[i]++;return r};
 const opts={"Tático":[[1,2,0,0],[2,1,0,0]],"Vilão":[[1,1,0,0],[1,2,0,0]],"Atacador":[[2,1,0,0],[1,1,1,0]]}[S.cls];
 const f=S.f,lv=f.lv||1;
 const row=(nm,w)=>{const r=split(w);const phy=(f.phy||0)+r[1],hp=Math.ceil(phy*(lv+1)*c.vida),cr=Math.min(50,((f.luck||0)+r[2])/(40.38*lv)*100);return`<tr><td><b>${nm}</b></td><td class="r">+${r[0]}</td><td class="r">+${r[1]}</td><td class="r">+${r[2]}</td><td class="r">+${r[3]}</td><td class="r">${f.phy?fmt(hp):'—'}</td><td class="r">${f.luck?fmt(cr,1)+'%':'—'}</td></tr>`};
 $('ptsOut').innerHTML=`<table><tr><th>Opção</th><th class="r">Força</th><th class="r">Físico</th><th class="r">Sorte</th><th class="r">Ten.</th><th class="r">Vida</th><th class="r">Crít.</th></tr>${row('A',opts[0])}${row('B',opts[1])}</table>
 <div class="verdict"><b>Teste inicial (${S.cls}):</b> ${c.teste}. ${c.tip}<br>Use primeiro os ${fr} grátis, depois compre ${buy}. Teste Sorte se o crítico decide a luta e Tenacidade se os críticos que você recebe são o problema. Rode as duas no módulo Chance.</div>`;
 if(!silent){S.ptsDone=1;save()}}

// ================= SIMULADOR (apêndice do guia) =================
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function chance(eu,rv,inicio=50,lutas=10000,seed=1){const R=rng(seed);const P={"Tático":[.10,.071],"Vilão":[.25,.101],"Atacador":[.50,.091]};
 const golpe=(a,b)=>{const[pr,es]=P[b.c];const ac=1-es,cr=Math.min(1,Math.max(0,a.cr/100*(1-b.r/100))),esc=50/(50+Math.max(0,b.l-a.l)),n=a.d*(1-pr)*esc;return[ac,cr,Math.max(2,n),Math.max(2,n*2)]};
 const at=[golpe(eu,rv),golpe(rv,eu)];let w=0;
 for(let k=0;k<lutas;k++){const v=[eu.v,rv.v];let i=R()<inicio/100?0:1;for(let t=0;t<2000;t++){const[a,c,n,g]=at[i];if(R()<a)v[1-i]-=R()<c?g:n;if(v[1-i]<=0){if(i==0)w++;break}i=1-i;if(t==1999&&v[0]>v[1])w++}}
 return 100*w/lutas}
const me=(f=S.f)=>({c:S.cls,l:f.lv,d:f.dmg,v:f.hp,cr:f.crit||0,r:f.res||0});

// ================= CHANCE =================
function prefillRv(){const r=S.rv;[['rvN','n'],['rvC','c'],['rvL','l'],['rvD','d'],['rvV','v'],['rvCr','cr'],['rvR','r'],['rvI','i'],['rvW','w'],['rvT','t']].forEach(([id,k])=>{if(r[k]!=null)$(id).value=r[k]})}
setupDrop('drop3','f3','pg3','im3',o=>{if(!o)return;const m={lv:'rvL',dmg:'rvD',hp:'rvV',crit:'rvCr',res:'rvR'};for(const k in m)if(o[k]!=null)$(m[k]).value=o[k]});
function setGauge(p){$('gArc').style.strokeDashoffset=477.5*(1-p/100);anim($('gVal'),p);setTimeout(()=>$('gVal').textContent=Math.round(p)+'%',720)}
function runChance(){const f=S.f;S.rv={n:$('rvN').value,c:$('rvC').value,l:N($('rvL').value),d:N($('rvD').value),v:N($('rvV').value),cr:N($('rvCr').value),r:N($('rvR').value),i:N($('rvI').value),w:N($('rvW').value),t:N($('rvT').value)};save();
 if(!S.cls||!f.lv||!f.dmg||!f.hp){$('chOut').innerHTML='<div class="verdict"><b>Chance ainda indeterminada.</b> Falta classe, nível, Dano ou Vida na sua ficha.</div>';return}
 const r=S.rv;if(!r.l||!r.d||!r.v){$('chOut').innerHTML='<div class="verdict"><b>Chance ainda indeterminada.</b> Falta nível, Dano ou Vida do rival.</div>';return}
 $('chOut').innerHTML='<p class="sm">Simulando…</p>';
 setTimeout(()=>{const p=chance(me(),r,r.i),p2=chance(me(),r,r.i,10000,7);setGauge(p);
  const hist=r.t?`<p>Histórico real: <b>${fmt(r.w/r.t*100,1)}%</b> (${r.w}/${r.t} lutas${r.t<20?', amostra pequena':''}).</p>`:'';
  const tie=Math.abs(p-p2)>1.5?'<span class="pill nt">varia entre sementes: empate técnico</span>':'';
  const pp=Math.round(p);const adv=pp>=60?'<span class="pill up">favorito</span>':pp>=45?'<span class="pill nt">equilibrado</span>':'<span class="pill dn">desvantagem</span>';
  const link=`https://badgamegangster.com/wiki/pt/calculators/duel/`;
  $('chOut').innerHTML=`<div class="verdict"><b>${pp>=50?'Vale enfrentar':'Melhor escolher outro duelo'}</b> ${adv} ${tie}<br>Estimativa aproximada: ${fmt(p,1)}% de vitória em 10.000 lutas (semente 1; semente 7: ${fmt(p2,1)}%). Valores padrão: acerto 100% antes da esquiva, crítico 2×, sem consumíveis, fúria e cura.</div>${hist}
  <p class="sm">A sua classe ${S.cls} sofre +15% de ${CL[S.cls].fraco}. Se o rival usa essa arma, a chance real tende a ser menor. Confirme no <a href="${link}" target="_blank">simulador oficial</a>.</p>`},30)}

// ================= COMPARAR =================
function cmpKpis(){kpis('kCmp',[["Saldo inicial",S.f.coins||0,'$'],["Custo por ponto",1500,'$'],["Rival",S.rv.n||(S.rv.l?'definido':'espelhos'),'']])}
function applyD(f,d,extra){const g=Object.assign({},f);g.str=(f.str||0)+d[0];g.phy=(f.phy||0)+d[1];g.luck=(f.luck||0)+d[2];g.tough=(f.tough||0)+d[3];
 if(extra)g[extra[0]]+=extra[1];const c=CL[S.cls];
 // dano escala com Força (Golpe = 0,055×Força×arma); ajustamos proporcionalmente
 g.dmg=f.str?f.dmg*g.str/f.str:f.dmg;g.hp=f.phy?Math.ceil(f.hp*g.phy/f.phy):f.hp;g.crit=f.luck?Math.min(50,(f.crit||0)*g.luck/f.luck):f.crit;g.res=f.tough?Math.min(40,(f.res||0)*g.tough/f.tough):f.res;return g}
function runCmp(){const f=S.f;if(!S.cls||!f.lv||!f.dmg||!f.hp||!f.str||!f.phy){$('cmpOut').innerHTML='<div class="verdict"><b>Faltam dados.</b> Preencha nível, Força, Físico, Dano e Vida na ficha.</div>';return}
 const A=['aF','aP','aS','aT'].map(i=>N($(i).value)),B=['bF','bP','bS','bT'].map(i=>N($(i).value)),aV=N($('aV').value),bV=N($('bV').value),bC=N($('bC').value),s0=N(f.coins)-N(f.reserve);
 const at={Físico:'phy',Força:'str',Sorte:'luck',Tenacidade:'tough'}[$('cmpAttr').value],ri=$('cmpSell').checked;
 // base sem nenhum dos dois: a ficha atual já inclui A
 const base=applyD(f,A.map(v=>-v));const own=bC==0;
 const pts=s=>Math.floor(Math.max(0,s)/1500);
 const sc=[];const add=(n,d,saldo,ok=true)=>{if(!ok)return;const p=ri?pts(saldo)-pts(s0-(own?0:bC)):0;sc.push({n,g:applyD(base,d,p>0?[at,p]:null),saldo,p})};
 add('A • Manter atual',A,s0);
 add('B • Equipar candidato',B,s0-(own?0:bC));
 add('C • Usar A e vender B',A,s0-(own?0:bC)+bV,true);
 add('D • Usar B e vender A',B,s0-(own?0:bC)+aV);
 if(!own)add('E • Não comprar B: investir em pontos',A,s0+0);
 const rivals=S.rv.l?[{n:S.rv.n||'Rival',...S.rv}]:Object.keys(CL).map(c=>({n:'Espelho '+c,c,l:f.lv,d:f.dmg*(CL[c].dano/CL[S.cls].dano),v:Math.ceil(f.phy*(f.lv+1)*CL[c].vida),cr:f.crit||0,r:f.res||0}));
 if(!own){sc[sc.length-1].p=pts(s0)-pts(s0-bC);if(sc[sc.length-1].p>0)sc[sc.length-1].g=applyD(base,A,[at,sc[sc.length-1].p])}
 sc.forEach(o=>{o.w=rivals.map(r=>chance(me(o.g),r,r.i||50,4000,1));o.avg=o.w.reduce((a,b)=>a+b,0)/o.w.length});
 const ref=sc[0].avg,best=sc.reduce((a,b)=>b.avg>a.avg+0.5||(Math.abs(b.avg-a.avg)<=.5&&b.saldo>a.saldo)?b:a);
 $('cmpOut').innerHTML=`<div class="verdict"><b>Minha escolha — ${best.n}</b><br>Motivo: ${fmt(best.avg-ref,1)} p.p. sobre manter A${rivals.length>1?' (média contra as 3 classes)':' contra '+rivals[0].n}, saldo final ${fmt(best.saldo)} $. ${best.p?`A venda acrescenta ${best.p} ponto(s) de ${$('cmpAttr').value}.`:''}</div>
 <table><tr><th>Opção</th><th class="r">Dano</th><th class="r">Vida</th><th class="r">Crít.</th><th class="r">Res.</th>${rivals.map(r=>`<th class="r">${r.n}</th>`).join('')}<th class="r">Variação</th><th class="r">Saldo</th></tr>
 ${sc.map(o=>`<tr class="${o==best?'best':''}"><td>${o.n}${o.p?` <span class="pill up">+${o.p} pts</span>`:''}</td><td class="r">${fmt(o.g.dmg)}</td><td class="r">${fmt(o.g.hp)}</td><td class="r">${fmt(o.g.crit||0,1)}%</td><td class="r">${fmt(o.g.res||0,1)}%</td>${o.w.map(w=>`<td class="r">${fmt(w,1)}%</td>`).join('')}<td class="r">${o==sc[0]?'Referência':`<span class="pill ${o.avg-ref>0.5?'up':o.avg-ref<-0.5?'dn':'nt'}">${o.avg-ref>=0?'+':''}${fmt(o.avg-ref,1)} p.p.</span>`}</td><td class="r">${fmt(o.saldo)}</td></tr>`).join('')}</table>
 <p class="sm" style="margin-top:8px">Estimativa simplificada, 4.000 lutas por cenário, semente 1. Dano estimado proporcional à Força; confirme a troca no <a href="https://badgamegangster.com/wiki/pt/calculators/items/" target="_blank">comparador de itens</a> e no simulador oficial. Verifique se B cabe na grade. Diferenciar: qual item usar ≠ se vale enfrentar o rival agora.</p>`;S.cmpDone=1;save()}

// ================= EVOLUÇÃO =================
const today=()=>{const d=new Date(Date.now()-3*3600e3);if(d.getUTCHours()>=21)d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)};
function addDay(){const o={d:$('eD').value||today(),l:N($('eL').value),x:N($('eX').value),m:N($('eM').value),o:N($('eO').value),h:N($('eH').value),w:N($('eW').value),lo:N($('eLo').value)};
 S.days=S.days.filter(z=>z.d!=o.d);S.days.push(o);S.days.sort((a,b)=>a.d<b.d?-1:1);if(o.l)S.f.lv=o.l;if(o.m)S.f.coins=o.m;if(o.o)S.f.gold=o.o;if(o.h)S.f.honor=o.h;save();renderEvo();toast('Dia registrado')}
const CHK=[["Calendário diário (pular volta ao dia 1)"],["Ficha da roleta"],["Proteção rodando (até 24 h = 24.000 $)"],["Gastar energia antes de encher (200)"],["Duelos até o teto de 20.000 $"],["Missões do Passe"],["Comprar pontos com a sobra"],["Registrar o dia aqui"]];
function renderEvo(){$('eD').value=today();const D=S.days,t=today();S.chk[t]=S.chk[t]||[];
 $('chk').innerHTML=CHK.map((c,i)=>`<label style="display:flex;gap:8px;align-items:center;font-size:14px;color:var(--tx)"><input type="checkbox" style="width:auto" ${S.chk[t][i]?'checked':''} data-onchange="setChk('${t}',${i})"> ${c[0]}</label>`).join('');
 renderEvoK();drawEvo();
 $('evoTbl').innerHTML=D.length?`<table><tr><th>Dia</th><th class="r">Nív.</th><th class="r">XP</th><th class="r">Moedas</th><th class="r">Ouro</th><th class="r">Honra</th><th class="r">V/D</th></tr>${D.slice().reverse().map(z=>`<tr><td>${z.d.split('-').reverse().join('/')}</td><td class="r">${z.l||'—'}</td><td class="r">${fmt(z.x)}</td><td class="r">${fmt(z.m)}</td><td class="r">${fmt(z.o)}</td><td class="r">${fmt(z.h)}</td><td class="r">${z.w}/${z.lo}</td></tr>`).join('')}</table>`:'<p class="sm">Nenhum dia registrado ainda.</p>'}
function renderEvoK(){const D=S.days,n=D.length,t=today(),c=(S.chk[t]||[]).filter(Boolean).length;
 let streak=0;for(let i=n-1;i>=0;i--){const ex=new Date(t);ex.setDate(ex.getDate()-(n-1-i));if(D[i].d==ex.toISOString().slice(0,10)||(i==n-1&&streak==0))streak++;else break}
 const a=D[n-2],b=D[n-1];const dx=a&&b?b.x-a.x:0,dm=a&&b?b.m-a.m:0;const W=D.reduce((s,z)=>s+z.w,0),L=D.reduce((s,z)=>s+z.lo,0);
 const lv=b?.l||S.f.lv,eta=lv&&dx>0?Math.ceil(toNext(lv)/dx):null;
 kpis('kEvo',[["Dias registrados",n],["Sequência",streak,'dias seguidos'],["XP no último dia",dx,a?'':'precisa de 2 registros'],["Δ moedas",dm,'último dia'],["Vitória acumulada",W+L?W/(W+L)*100:'—',`${W}V / ${L}D`,1],["Próximo nível em",eta??'—','dias no ritmo atual'],["Checklist",c+'/'+CHK.length,'hoje']])}
function drawEvo(){const cv=$('cvEvo'),x=cv.getContext('2d'),W=cv.clientWidth,H=240;cv.width=W*2;cv.height=H*2;x.scale(2,2);x.clearRect(0,0,W,H);const k=$('eSer').value;
 const v=S.days.map(z=>k=='wr'?(z.w+z.lo?z.w/(z.w+z.lo)*100:0):z[k]);if(v.length<2){x.fillStyle='#8a7f75';x.font='13px Inter';x.fillText('Registre ao menos 2 dias para ver a curva.',16,H/2);return}
 const mn=Math.min(...v),mx=Math.max(...v)||1,px=i=>30+i*(W-50)/(v.length-1),py=y=>H-24-(y-mn)/((mx-mn)||1)*(H-50);
 x.strokeStyle='#e8ddd2';for(let g=0;g<4;g++){x.beginPath();x.moveTo(30,24+g*(H-48)/3);x.lineTo(W-10,24+g*(H-48)/3);x.stroke()}
 let p=0;const step=()=>{p=Math.min(1,p+.04);x.clearRect(29,0,W,H-20);const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(234,82,68,.3)');gr.addColorStop(1,'rgba(234,82,68,0)');const m=Math.max(1,Math.floor((v.length-1)*p));
  x.beginPath();x.moveTo(px(0),H-24);for(let i=0;i<=m;i++)x.lineTo(px(i),py(v[i]));x.lineTo(px(m),H-24);x.fillStyle=gr;x.fill();
  x.beginPath();for(let i=0;i<=m;i++)i?x.lineTo(px(i),py(v[i])):x.moveTo(px(i),py(v[i]));x.strokeStyle='#ea5244';x.lineWidth=2.5;x.stroke();
  for(let i=0;i<=m;i++){x.beginPath();x.arc(px(i),py(v[i]),3.5,0,7);x.fillStyle='#ea5244';x.fill()}
  x.fillStyle='#8a7f75';x.font='11px Inter';x.fillText(fmt(mx),2,py(mx)+4);x.fillText(fmt(mn),2,py(mn));if(p<1)requestAnimationFrame(step)};step()}
function exportJSON(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='bgg-top1-'+today()+'.json';a.click()}
$('impF').onchange=e=>{const r=new FileReader();r.onload=()=>{try{S=JSON.parse(r.result);save();location.reload()}catch{toast('Arquivo inválido')}};r.readAsText(e.target.files[0])};

// ================= MISSÕES =================
function calcMis(){const lv=S.f.lv||1,beb=Math.min(10,N($('mBeb').value)),fo=$('mFoc').value,ve=+$('mVei').value,tr=Math.min(24,N($('mTr').value));
 const en=144+beb*20,eff=en/(1-ve),xpE=xpPerEn(lv)*xpBonus(lv)/1.0,fx=fo=='x'?1.25:fo=='d'?.75:1,fm=fo=='d'?1.25:fo=='x'?.75:1;
 const xp=eff*xpE*fx,mo=eff*235*fm+tr*1000,days=toNext(lv)/xp;
 kpis('kMis',[["Energia útil/dia",eff,beb?`144 + ${beb*20} de bebidas${ve?' + veículo':''}`:'só recarga'],["XP por energia",xpE,'nível '+lv,1],["XP/dia",xp],["Moedas/dia",mo,`missões${tr?' + proteção':''}`],["Pontos/dia comprados",Math.floor(mo/1500),'moedas ÷ 1.500'],["Dias p/ subir",days,'ritmo do plano',1],["Ouro gasto/dia",beb*125,'bebidas']]);S.misDone=1;save()}
setupDrop('drop4','f4','pg4','im4',(o,t)=>{if(!t){return}const nums=[...String(t).matchAll(/(\d[\d.]*)\s*(xp|\$|energia|min)/gi)].map(m=>m[0]);$('misOut').innerHTML=nums.length?`Valores lidos: ${nums.join(' · ')}<br>Regra do guia: para fortalecer a conta antes de subir, escolha a de mais <b>moedas por XP</b>; para subir rápido, a de mais <b>XP por energia</b>.`:'Não li valores. Compare manualmente: $/energia, XP/energia, tempo (1 min por energia) e itens.'});

// ================= BI =================
function renderBI(){const f=S.f,lv=f.lv||1,c=CL[S.cls];
 const srcs=[["Missões (144 energia)",144*235],["Proteção 24 h",24000],["Teto de duelos",20000],["Calendário (média)",(1000+1500+1500)/7],["Roleta (esperado)",.30*2000]];
 const tot=srcs.reduce((s,a)=>s+a[1],0);
 kpis('kBi',[["Teto diário grátis",tot,'$ somando as fontes'],["= pontos/dia",Math.floor(tot/1500),'a 1.500 $'],["Pontos/nível (grátis)",3,'+125 ouro'],["Ouro do nível",125,'por nível'],["Duelo pago",125,'ouro, honra ×0,6']]);
 // grafico
 const cv=$('cvBi'),x=cv.getContext('2d'),W=cv.clientWidth,H=240;cv.width=W*2;cv.height=H*2;x.scale(2,2);const mx=Math.max(...srcs.map(s=>s[1]));
 srcs.forEach((s,i)=>{const y=14+i*44;x.fillStyle='#8a7f75';x.font='12px Inter';x.fillText(s[0],0,y);let p=0;const a=()=>{p=Math.min(1,p+.05);x.clearRect(0,y+5,W,20);const gr=x.createLinearGradient(0,0,W,0);gr.addColorStop(0,'#a7740a');gr.addColorStop(1,'#ea5244');x.fillStyle=gr;x.fillRect(0,y+6,(W-90)*s[1]/mx*p,16);x.fillStyle='#3a3028';x.fillText(fmt(s[1]*p)+' $',(W-90)*s[1]/mx*p+6,y+19);if(p<1)requestAnimationFrame(a)};setTimeout(a,i*120)});
 $('biSrc').textContent='Missões a 235 $ por energia; a recarga de 144/dia é o principal motor. A proteção é dinheiro passivo: não deixe o turno parado.';
 // ouro
 const xpE=xpPerEn(lv)*xpBonus(lv);
 const G=[["Bebida (20 energia)",125,`${fmt(20*235)} $ + ${fmt(20*xpE)} XP`,(20*235)/125],["Missão na hora",125,'só tempo, sem recurso','0'],["Trocar estoque",125,'nova chance de item','0'],["Ladrão de carteiras",500,'+2.000 $/dia × 7 = 14.000 $',14000/500],["Contador",500,'10% de salvar o dinheiro na derrota','—'],["Espião",675,'+1 ataque/dia por rival','—'],["Grade antecipada",750,'mais espaço antes do nível','—'],["Ponto via ouro→$ (venda)",0,'arma de ouro vende por metade','—']];
 $('biGold').innerHTML=`<table><tr><th>Uso</th><th class="r">Ouro</th><th>Retorno</th><th class="r">$ por ouro</th></tr>${G.map(g=>`<tr><td>${g[0]}</td><td class="r">${fmt(g[1])}</td><td class="sm">${g[2]}</td><td class="r">${typeof g[3]=='number'?fmt(g[3],1):g[3]}</td></tr>`).join('')}</table><p class="sm" style="margin-top:6px">O Ladrão de carteiras só compensa se você já bate o teto de 20.000 $ em duelos. A bebida vale mais quanto maior o XP por energia do seu nível.</p>`;
 // insights
 const I=[];const add=(e,t)=>I.push(`<div class="ins" style="animation-delay:${I.length*.1}s"><span class="e">${e}</span><div>${t}</div></div>`);
 if(!f.lv)add('📋','Preencha a ficha para eu cruzar seus números com a economia do jogo.');
 else{
  const pts=N(f.free)+Math.floor(Math.max(0,N(f.coins)-N(f.reserve))/1500);
  if(pts>0)add('💰',`Você tem <b>${pts} pontos</b> parados entre grátis e moedas. Ponto parado não ganha duelo: distribua no módulo Pontos.`);
  const sum=(f.str||0)+(f.phy||0)+(f.luck||0)+(f.tough||0),exp=3*lv;
  if(sum)add('📈',`Você tem <b>${fmt(sum/lv,1)} pontos por nível</b>. Só com os grátis seriam 3. ${sum/lv<6?'Está perto do mínimo: priorize moedas para comprar pontos.':'Bom ritmo de compra; o próximo salto vem de equipamento.'}`);
  if(f.crit!=null&&f.crit>=49)add('🎯','Seu crítico base está no teto de 50%. Sorte extra só vale por bônus de item; teste Força ou Físico.');
  if(f.res!=null&&f.res>=39)add('🛡️','Resistência a críticos no teto de 40%. Pare de pôr Tenacidade.');
  if(f.luck&&f.crit==null){}
  if(c)add(c.ico,`Como ${S.cls}, evite rivais com <b>${c.fraco}</b> (+15% contra você) e procure quem usa <b>${c.forte}</b>.`);
  if(lv>=35)add('⚠️','A partir do nível 35, vencer alguém 10+ níveis abaixo não paga dinheiro. Escolha rivais próximos.');
  if(f.honor!=null)add('🎖️',`Honra ${fmt(f.honor)}: cai 2% por dia (≈ ${fmt(f.honor*.02)}). Vencer quem está acima no ranking de honra paga 6% da honra dele.`);
  if(lv<30)add('🚀','Até o nível 30 você recebe 115% de XP. Subir agora rende mais; depois cai para 110%.');
  if(lv>=10)add('⏱️','Missão na hora custa 125 ouro e não dá recurso extra. Gaste ouro em bebida (energia = XP + moedas).');
  const g=GRID.find(x=>x[1]>lv);if(g&&g[1]-lv<=4)add('🔲',`A grade ${g[0]} chega de graça no nível ${g[1]}. Comprar antes custa 750 ouro: só vale se um item decisivo não cabe.`);
  add('📅','O dia vira às 21h de Brasília: calendário, roleta, limites de duelo e queda de honra. Faça o checklist antes disso.');
  add('🎟️','Passe: cerca de 750 pontos de missão por pacote (dias 1, 8, 15 e 22). Duelos e energia gasta contam para ele.');
  if(S.ref.lv)add('🏆',`Referência ${S.ref.name||''} (nível ${S.ref.lv}) mostrada no módulo 3: copie a proporção, não o total.`);
  if(S.days.length>1){const a=S.days[S.days.length-2],b=S.days[S.days.length-1];add('📊',`Último dia: ${b.x-a.x>=0?'+':''}${fmt(b.x-a.x)} XP e ${b.m-a.m>=0?'+':''}${fmt(b.m-a.m)} $. Teto grátis estimado: ${fmt(tot)} $/dia.`)}
 }
 $('biIns').innerHTML=I.join('')}

// ================= RESUMO =================
function renderRes(){const f=S.f,d=S.days[S.days.length-1];$('resTxt').value=`RESUMO • Projeto Top 1 (${new Date().toLocaleDateString('pt-BR')})
Classe e nível = ${S.cls||'?'} ${f.lv||'?'}
Objetivo = ${f.goal||'?'}
Força | Físico | Sorte | Tenacidade = ${[f.str,f.phy,f.luck,f.tough].map(v=>v??'?').join(' | ')}
Dano | Vida | Crítico % | Resistência % = ${[f.dmg,f.hp,f.crit,f.res].map(v=>v??'?').join(' | ')}
Moedas | Pontos grátis = ${f.coins??'?'} | ${f.free??'?'}
Ouro | Energia | Reserva = ${f.gold??'?'} | ${f.energy??'?'} | ${f.reserve||0}
Honra = ${f.honor??'?'}
Itens e bônus = ${f.items||'—'}
Referência = ${S.ref.name||'—'} nív. ${S.ref.lv||'—'} (${[S.ref.str,S.ref.phy,S.ref.luck,S.ref.tough].map(v=>v??'?').join('/')})
Rival = ${S.rv.n||'—'} ${S.rv.c||''} nív. ${S.rv.l||'—'} • histórico ${S.rv.w||0}/${S.rv.t||0}
Dias registrados = ${S.days.length}${d?` • último ${d.d}: nív. ${d.l}, ${d.x} XP, ${d.m} $`:''}
Pendências = conferir valores previstos na ficha real do jogo.`}
function copyRes(){navigator.clipboard.writeText($('resTxt').value);toast('Resumo copiado')}

// ================= INIT =================
renderCls();hdr();go(S.last||(S.cls?'ficha':'classe'));

// ===== despacho sem script inline (compatível com CSP script-src self) =====
function resetAll(){if(confirm("Apagar todos os dados deste navegador?")){localStorage.removeItem("bgg");location.reload()}}
function clickEl(id){$(id).click()}
function setChk(t,i,el){S.chk[t][i]=el.checked;save();renderEvoK()}
function dispatch(ev){return e=>{const el=e.target.closest("[data-on"+ev+"]");if(!el)return;const m=el.getAttribute("data-on"+ev).match(/^(\w+)\((.*)\)$/);if(!m||typeof window[m[1]]!="function")return;
 const args=m[2]?m[2].split(",").map(a=>a.trim().replace(/^'|'$/g,"")).map(a=>/^\d+$/.test(a)?+a:a):[];window[m[1]](...args,...(m[1]=="setChk"?[el]:[]))}}
document.addEventListener("click",dispatch("click"));document.addEventListener("change",dispatch("change"));
