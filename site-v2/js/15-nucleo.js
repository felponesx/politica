/* ---------- V2 · núcleo dos módulos novos ----------
   Leitura dos arquivos dados/v2, formatos por unidade, gráficos e mapas, "sobre este dado" (procedência), exportação e acompanhamento.
   Regra única: null é "sem dado" e aparece assim; nunca vira zero, nunca é preenchido. */
const V2={mem:{}};
function v2Ler(nome){if(V2.mem[nome])return V2.mem[nome];
 const p=V2.mem[nome]=(async()=>{const r=await fetch("dados/v2/"+nome+".json");if(!r.ok)throw new Error(`arquivo de dados "${nome}" não encontrado (HTTP ${r.status})`);
  const d=await r.json();return d&&d.__gz?pqDescomprime(d.__gz):d})();
 p.catch(()=>{delete V2.mem[nome]});return p}
/* catálogo de indicadores: por id, com valores de estado (uf), país (br), série e municípios (carregados à parte) */
async function v2Ind(){if(V2.I)return V2.I;const d=await v2Ler("indicadores");d.por=Object.fromEntries(d.ind.map(i=>[i.id,i]));d.grupos=[...new Set(d.ind.map(i=>i.grupo))];return V2.I=d}
async function v2Mun(){if(V2.M)return V2.M;const d=await v2Ler("municipios");d.pos=Object.fromEntries(d.ibge.map((c,i)=>[c,i]));d.busca=d.nome.map(snapNorm);return V2.M=d}
const v2Norm=t=>snapNorm(t);

/* ---------- formatos ---------- */
const nDec=(v,d)=>(+v).toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
function v2F(v,i={},longo=false){if(v==null||Number.isNaN(+v))return SD;const a=Math.abs(v),un=i.un||"dec";
 if(un==="brl")return !longo&&a>=1e6?brl(v):"R$ "+nDec(v,i.dec??(a>=1000||a===0?0:2));
 if(un==="usd")return !longo&&a>=1e9?"US$ "+nDec(v/1e9,1)+" bi":!longo&&a>=1e6?"US$ "+nDec(v/1e6,1)+" mi":"US$ "+nDec(v,0);
 if(un==="pct")return nDec(v,i.dec??1)+"%";if(un==="int")return nDec(v,0);if(un==="km2")return nDec(v,a>=100?0:i.dec??1)+" km²";if(un==="idx")return nDec(v,i.dec??3);
 return nDec(v,i.dec??1)}
const v2Pct=(a,b)=>b?a/b*100:null;
const CLASSES={oficial:["Oficial","número como a fonte publica"],consolidado:["Consolidado","conta feita aqui sobre dados oficiais"],estimado:["Estimado","a fonte ou a conta usa estimativa"],historico:["Histórico","o dado mais novo que existe é antigo"],validacao:["Em validação","ainda não conferido com a fonte"],indisponivel:["Indisponível","a fonte não publica ou não respondeu"]};
const selo=c=>CLASSES[c]?`<span class="selo selo-${c}" title="${CLASSES[c][1]}">${CLASSES[c][0]}</span>`:"";
const dBR=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||"");return m?`${m[3]}/${m[2]}/${m[1]}`:d||SD};

/* "sobre este dado": o que é, período, fonte, método e limite, fechado por padrão */
function procede(i,extra=""){const L=[["O que é",esc(i.desc||"")],["Período",esc(i.periodo||SD)],["Fonte",i.link?`<a href="${esu(i.link)}" target="_blank" rel="noopener">${esc(i.fonte)}</a>`:esc(i.fonte||SD)],["Tipo do dado",`${selo(i.classe)} ${CLASSES[i.classe]?CLASSES[i.classe][1]:""}`],
  i.metodo&&["Como foi calculado",esc(i.metodo)],i.limite&&["Limite",esc(i.limite)],(i.n_uf||i.n_mun)&&["Cobertura",[i.n_uf&&`${i.n_uf} de 27 estados`,i.n_mun&&`${nf(i.n_mun)} de 5.571 municípios`].filter(Boolean).join(" e ")]].filter(Boolean);
 return`<details class="proc"><summary>Sobre este dado</summary><dl>${L.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>${extra}</details>`}
/* nomes que a fonte publica em maiúsculas viram leitura normal; siglas de até 3 letras sem vogal e as conhecidas ficam */
const NM_BX=new Set(["de","da","do","das","dos","e","em","a","o","para","com","na","no"]),NM_SG=/^(SA|S\.A\.?|S\/A|LTDA|ME|EPP|EIRELI|MEI|II|III|IV|VI|VII|VIII|XX|XXI|UF|SUS|UPA|UBS|IFTO|UTI|CME|BR|DF)$/;
const nomeB=t=>{t=String(t??"");if(t.length<4||t!==t.toUpperCase())return t;return t.toLowerCase().split(/(\s+|-|\()/).map((w,i)=>{const M=w.toUpperCase();return NM_SG.test(M)||(/^[A-Z]{2,4}$/.test(M)&&!/[AEIOU]/.test(M))?M==="LTDA"?"Ltda":M:i&&NM_BX.has(w)?w:w.charAt(0).toUpperCase()+w.slice(1)}).join("")};
/* nome do indicador no meio da frase: "PIB" e "Bolsa Família" ficam; "Gasto…" vira "gasto…" */
const min1=t=>/^[A-ZÀ-Ý]{2}|^\S+ [A-ZÀ-Ý][a-zà-ý]/.test(t)?t:t.charAt(0).toLowerCase()+t.slice(1);
const pl=(n,s,p)=>`${nf(n)} ${n===1?s:p}`;
const v2Cab=(t,sub,dir="")=>`<header class="cab"><div><h1>${t}</h1>${sub?`<p>${sub}</p>`:""}</div>${dir?`<div class="cab-d">${dir}</div>`:""}</header>`;
const v2Sec=(t,corpo,sub="",id="")=>`<section class="sec"${id?` id="${id}"`:""}>${t?`<div class="sec-h"><h2>${t}</h2>${sub?`<p>${sub}</p>`:""}</div>`:""}${corpo}</section>`;
const v2Num=(l,v,s="",h="")=>`<${h?`a href="${h}"`:"div"} class="num"><span>${l}</span><strong>${v}</strong>${s?`<small>${s}</small>`:""}</${h?"a":"div"}>`;
const v2Abas=(base,abas,sel)=>`<nav class="abas" aria-label="Seções desta página">${abas.map(([k,t])=>`<a href="#/${base}${k?"/"+k:""}"${k===sel?' class="on" aria-current="page"':""}>${t}</a>`).join("")}</nav>`;
const v2Carrega='<div class="v2load" role="status"><i></i><i></i><i></i><span>Carregando os dados…</span></div>';
/* estado de erro de um bloco: o resto da página continua funcionando */
const v2Erro=(e,oque="Este bloco")=>`<div class="v2vazio" role="alert"><b>${oque} não carregou</b><p>${esc(e&&e.message||e||"motivo desconhecido")}. O resto da página continua funcionando. <button type="button" class="lk" onclick="route()">Tentar de novo</button></p></div>`;
const v2Vazio=(t,d="")=>`<div class="v2vazio"><b>${t}</b>${d?`<p>${d}</p>`:""}</div>`;
/* preenche um bloco sem derrubar os outros */
function bloco(sel,fn,oque){const el=typeof sel==="string"?$(sel):sel;if(!el)return Promise.resolve();return Promise.resolve().then(()=>fn(el)).catch(e=>{console.warn(oque||sel,e);if(el.isConnected)el.innerHTML=v2Erro(e,oque)})}

/* ---------- gráficos ---------- */
const G6=["var(--g1)","var(--g2)","var(--g3)","var(--g4)","var(--g5)","var(--g6)"];
/* redesenha quando a largura muda (sem laço: só reage a largura diferente) */
function aoLargura(el,fn){let w=0;const f=()=>{const n=Math.round(el.clientWidth);if(!n||Math.abs(n-w)<2)return;w=n;fn(n)};f();if("ResizeObserver"in window){const ro=new ResizeObserver(()=>{if(!el.isConnected){ro.disconnect();return}f()});ro.observe(el)}}
function v2Passos(mn,mx,n=4){if(mn===mx){mx=mn+1}const b=(mx-mn)/n,p=10**Math.floor(Math.log10(b)),m=b/p,s=(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p,o=[];for(let v=Math.floor(mn/s)*s;v<=mx+s*.501;v+=s)o.push(+v.toPrecision(12));return o}
function v2Dica(el){let t=el.querySelector(":scope>.dica");if(!t){t=document.createElement("div");t.className="dica";t.hidden=true;el.appendChild(t)}return t}
function v2PosDica(t,el,x,y){t.hidden=false;const w=t.offsetWidth,W=el.clientWidth;t.style.left=Math.max(0,Math.min(W-w,x+14+w>W?x-w-14:x+14))+"px";t.style.top=Math.max(0,y)+"px"}
/* linhas no tempo: {x:[rótulos], series:[{nome,v:[…],cor}], un, dec, alt, zero}. Buraco na série = linha interrompida. */
function gLinhas(el,o){const S=o.series.filter(s=>s.v.some(v=>v!=null));if(!S.length){el.innerHTML=v2Vazio("Sem série histórica para mostrar");return}
 S.forEach((s,i)=>s.cor=s.cor||G6[i%6]);el.classList.add("gr");const H=o.alt||260,f=v=>v2F(v,o);
 el.innerHTML=`${S.length>1?`<div class="leg">${S.map(s=>`<span><i style="background:${s.cor}"></i>${esc(s.nome)}</span>`).join("")}</div>`:""}<div class="gr-c" tabindex="0" role="img" aria-label="${esc((o.nome||"Gráfico")+": "+S.map(s=>{const k=s.v.map((v,i)=>v==null?-1:i).filter(i=>i>=0),a=k[0],b=k[k.length-1];return`${s.nome||""} de ${f(s.v[a])} em ${o.x[a]} para ${f(s.v[b])} em ${o.x[b]}`}).join("; "))}"></div>
  <details class="verdados"><summary>Ver os números</summary><div class="tb"><table><thead><tr><th>Período</th>${S.map(s=>`<th class="n">${esc(s.nome||"Valor")}</th>`).join("")}</tr></thead><tbody>${o.x.map((x,i)=>`<tr><td>${esc(x)}</td>${S.map(s=>`<td class="n">${f(s.v[i])}</td>`).join("")}</tr>`).reverse().join("")}</tbody></table></div></details>`;
 const c=el.querySelector(".gr-c");
 aoLargura(c,W=>{const tudo=S.flatMap(s=>s.v.filter(v=>v!=null));let mn=Math.min(...tudo),mx=Math.max(...tudo);if(o.zero!==false&&mn>0&&mn<mx*.6||o.zero===true)mn=Math.min(0,mn);const T=v2Passos(mn,mx),y0=T[0],y1=T[T.length-1];
  const lb=T.map(f),ML=Math.min(W*.3,Math.max(...lb.map(t=>t.length))*6.6+10),MR=14,MT=10,MB=24,w=W-ML-MR,h=H-MT-MB,X=i=>ML+(o.x.length<2?w/2:i/(o.x.length-1)*w),Y=v=>MT+h-(v-y0)/(y1-y0)*h;
  const cada=Math.max(1,Math.ceil(o.x.length/Math.max(2,Math.floor(w/58)))),ult=o.x.length-1;
  c.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${T.map((t,i)=>`<line class="gd" x1="${ML}" x2="${W-MR}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${ML-8}" y="${Y(t)+4}" text-anchor="end">${lb[i]}</text>`).join("")}
   ${o.x.map((x,i)=>(ult-i)%cada===0?`<text x="${X(i)}" y="${H-6}" text-anchor="${i===ult?"end":i===0?"start":"middle"}">${esc(x)}</text>`:"").join("")}
   ${S.map(s=>{let d="",on=false;s.v.forEach((v,i)=>{if(v==null){on=false;return}d+=(on?"L":"M")+X(i).toFixed(1)+" "+Y(v).toFixed(1);on=true});const k=s.v.reduce((a,v,i)=>v==null?a:i,0);
     const so=s.v.map((v,i)=>v!=null&&s.v[i-1]==null&&s.v[i+1]==null?`<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="${s.cor}"/>`:"").join("");
     return`<path d="${d}" fill="none" stroke="${s.cor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${so}<circle cx="${X(k)}" cy="${Y(s.v[k])}" r="4" fill="${s.cor}" stroke="var(--surface)" stroke-width="2"/>`}).join("")}
   <line class="mira" y1="${MT}" y2="${MT+h}" hidden/></svg>`;
  const mira=c.querySelector(".mira"),t=v2Dica(c);let at=-1;
  const vai=i=>{i=Math.max(0,Math.min(ult,i));at=i;mira.removeAttribute("hidden");mira.setAttribute("x1",X(i));mira.setAttribute("x2",X(i));t.innerHTML=`<b>${esc(o.x[i])}</b>${S.map(s=>`<span><i style="background:${s.cor}"></i>${S.length>1?esc(s.nome)+" ":""}<em>${f(s.v[i])}</em></span>`).join("")}`;v2PosDica(t,c,X(i),MT)};
  const some=()=>{t.hidden=true;mira.setAttribute("hidden","");at=-1};
  c.onpointermove=c.onpointerdown=e=>{const r=c.getBoundingClientRect(),z=r.width/W||1;vai(Math.round(((e.clientX-r.left)/z-ML)/w*(o.x.length-1)))};c.onpointerleave=some;c.onblur=some;
  c.onkeydown=e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();vai(at<0?ult:at+(e.key==="ArrowRight"?1:-1))}}})}
/* barras horizontais: [{n:nome (html seguro), v, h:link, s:texto pequeno, dest}] — mesma cor para todas; o destaque é a que foi escolhida */
function gBarras(l,i={},o={}){const V=l.filter(x=>x.v!=null);if(!V.length)return v2Vazio("Sem dado para comparar");const mx=Math.max(...V.map(x=>Math.abs(x.v)))||1,neg=V.some(x=>x.v<0);
 return`<div class="bs${o.fino?" bs-f":""}">${l.map((x,k)=>`<${x.h?`a href="${x.h}"`:"div"} class="bs-l${x.dest?" dest":""}"${x.d?` title="${esc(x.d)}"`:""}><span class="bs-n">${o.pos?`<i>${k+1}</i>`:""}${x.n}${x.s?`<small>${x.s}</small>`:""}</span><span class="bs-t">${x.v==null?"":`<b style="width:${Math.max(.6,Math.abs(x.v)/mx*100)}%"${neg&&x.v<0?' class="neg"':x.cor?` style="background:${x.cor}"`:""}></b>`}</span><span class="bs-v">${x.f||v2F(x.v,i)}</span></${x.h?"a":"div"}>`).join("")}</div>`}
/* composição: uma barra de 100% dividida, com a lista dos pedaços (no lugar de pizza) */
function gParte(l,i={},o={}){const t=o.total||l.reduce((a,x)=>a+(x.v||0),0);if(!t)return v2Vazio("Sem dado para dividir");let P=l.filter(x=>x.v>0);const mais=P.slice(5);if(P.length>6)P=[...P.slice(0,5),{n:`Outros (${mais.length})`,v:mais.reduce((a,x)=>a+x.v,0),cor:"var(--g0)"}];
 P.forEach((x,k)=>x.cor=x.cor||G6[k]);return`<div class="pt"><div class="pt-b" role="img" aria-label="${esc(P.map(x=>`${String(x.n).replace(/<[^>]+>/g,"")}: ${nDec(x.v/t*100,1)}%`).join("; "))}">${P.map(x=>`<i style="flex:${x.v/t};background:${x.cor}" title="${esc(String(x.n).replace(/<[^>]+>/g,""))}: ${nDec(x.v/t*100,1)}%"></i>`).join("")}</div>
  <ul>${P.map(x=>`<li><i style="background:${x.cor}"></i><span>${x.n}</span><b>${nDec(x.v/t*100,1)}%</b>${o.soPct?"":`<em>${v2F(x.v,i)}</em>`}</li>`).join("")}</ul></div>`}
/* as roscas da versão anterior viram a barra dividida: comparar comprimento é mais fácil que comparar ângulo */
window.donut=items=>{const L=items.filter(x=>x[1]>0).map(x=>({n:esc(x[0]),v:x[1]})).sort((a,b)=>/^outr/i.test(a.n)-/^outr/i.test(b.n)||b.v-a.v);return gParte(L,{un:"dec"},{soPct:true})};
/* etapas do dinheiro: cada barra é o MESMO dinheiro em um momento diferente (nunca somadas) */
function gEtapas(l,i={un:"brl"}){const mx=Math.max(...l.map(x=>x.v||0))||1;return`<ol class="et">${l.map((x,k)=>{const a=k?l.slice(0,k).reverse().find(y=>y.v!=null):null,p=a&&x.v!=null&&!x.semPct?x.v/a.v*100:null;
  return`<li class="${x.v==null?"para":""}"><span class="et-n"><b>${x.n}</b><small>${x.d||""}</small></span><span class="et-t">${x.v==null?"":`<i style="width:${Math.max(.6,x.v/mx*100)}%"></i>`}</span><span class="et-v">${x.v==null?`<em>${x.falta||"o rastro para aqui"}</em>`:`<b>${v2F(x.v,i)}</b>${p!=null?`<small>${nDec(p,p>=99.95||p<.05?0:1)}% da etapa anterior</small>`:""}`}</span></li>`}).join("")}</ol>`}
/* dispersão: relação entre dois indicadores (não prova causa) */
function gPontos(el,o){const P=o.pontos.filter(p=>p.x!=null&&p.y!=null);if(P.length<3){el.innerHTML=v2Vazio("Dados insuficientes para comparar os dois indicadores");return}el.classList.add("gr");el.innerHTML=`<div class="gr-c"></div>`;const c=el.firstChild,H=o.alt||340;
 aoLargura(c,W=>{const ex=v=>[Math.min(...v),Math.max(...v)],tx=v2Passos(...ex(P.map(p=>p.x)),W<500?3:5),ty=v2Passos(...ex(P.map(p=>p.y)),4),fx=v=>v2F(v,o.ix),fy=v=>v2F(v,o.iy);
  const ML=Math.min(W*.3,Math.max(...ty.map(t=>fy(t).length))*6.6+10),MR=18,MT=12,MB=44,w=W-ML-MR,h=H-MT-MB,X=v=>ML+(v-tx[0])/(tx[tx.length-1]-tx[0])*w,Y=v=>MT+h-(v-ty[0])/(ty[ty.length-1]-ty[0])*h;
  c.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.ix.nome+" e "+o.iy.nome)} por ${P.length} pontos">${ty.map(t=>`<line class="gd" x1="${ML}" x2="${W-MR}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${ML-8}" y="${Y(t)+4}" text-anchor="end">${fy(t)}</text>`).join("")}${tx.map((t,i)=>`<text x="${X(t)}" y="${H-24}" text-anchor="${i?i===tx.length-1?"end":"middle":"start"}">${fx(t)}</text>`).join("")}
   <text class="ex" x="${ML+w/2}" y="${H-5}" text-anchor="middle">${esc(o.ix.nome)}</text>${P.map((p,i)=>`<circle data-i="${i}" cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${p.dest?7:P.length>300?3:5}" class="pto${p.dest?" dest":""}"/>`).join("")}${P.length<=30?P.map(p=>`<text class="pl" x="${X(p.x)+7}" y="${Y(p.y)-6}">${esc(p.r||p.n)}</text>`).join(""):""}</svg>`;
  const t=v2Dica(c),perto=e=>{const r=c.getBoundingClientRect(),z=r.width/W||1,mx=(e.clientX-r.left)/z,my=(e.clientY-r.top)/z;let b=null,bd=1e9;P.forEach(p=>{const d=(X(p.x)-mx)**2+(Y(p.y)-my)**2;if(d<bd){bd=d;b=p}});return bd<1600?b:null};
  c.onpointermove=e=>{const p=perto(e);if(!p){t.hidden=true;return}t.innerHTML=`<b>${esc(p.n)}</b><span>${esc(o.ix.nome)} <em>${fx(p.x)}</em></span><span>${esc(o.iy.nome)} <em>${fy(p.y)}</em></span>`;v2PosDica(t,c,X(p.x),Y(p.y)-20)};c.onpointerleave=()=>t.hidden=true;c.onclick=e=>{const p=perto(e);if(p&&p.h)location.hash=p.h.slice(1)}})}
/* correlação de Spearman (postos): só descreve se os dois sobem juntos */
function v2Rho(P){const q=P.filter(p=>p.x!=null&&p.y!=null),n=q.length;if(n<8)return null;const r=k=>{const s=q.map((p,i)=>[p[k],i]).sort((a,b)=>a[0]-b[0]),o=[];for(let i=0;i<n;){let j=i;while(j<n&&s[j][0]===s[i][0])j++;for(let z=i;z<j;z++)o[s[z][1]]=(i+j-1)/2;i=j}return o};
 const a=r("x"),b=r("y"),m=(n-1)/2;let c=0,d=0,e=0;for(let i=0;i<n;i++){c+=(a[i]-m)*(b[i]-m);d+=(a[i]-m)**2;e+=(b[i]-m)**2}return d&&e?c/Math.sqrt(d*e):null}

/* ---------- mapas: 5 faixas com o mesmo número de lugares; lugar sem dado fica riscado, nunca na cor do zero ---------- */
function v2Faixas(vals){const v=vals.filter(x=>x!=null).sort((a,b)=>a-b);if(!v.length)return null;const q=[...new Set([1,2,3,4].map(k=>v[Math.min(v.length-1,Math.floor(k*v.length/5))]))].filter(x=>x>v[0]);return{b:q,mn:v[0],mx:v[v.length-1],n:v.length}}
const v2Cor=(F,v,pior)=>{if(v==null||!F)return"url(#semdado)";let k=0;while(k<F.b.length&&v>=F.b[k])k++;const n=F.b.length+1,i=n===5?k:n===1?2:Math.round(k*4/(n-1));return`var(--${pior?"w":"s"}${i+1})`};
function v2Leg(F,i,falta){if(!F)return"";const e=[F.mn,...F.b],n=e.length;return`<ul class="mleg">${e.map((a,k)=>`<li><i style="background:${v2Cor(F,a,i.pior)}"></i>${n===1?v2F(a,i):k===n-1?v2F(a,i)+" ou mais":k===0?"menos de "+v2F(e[1],i):v2F(a,i)+" a "+v2F(e[k+1],i)}</li>`).join("")}${falta?`<li><i class="sd"></i>sem dado (${nf(falta)})</li>`:""}</ul>`}
const v2Hach='<defs><pattern id="semdado" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--sd1)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--sd2)" stroke-width="2"/></pattern></defs>';
function v2Liga(el,nome,i,vals,clique){const svg=el.querySelector("svg"),t=v2Dica(el);const mostra=p=>{const k=p.dataset.k;t.innerHTML=`<b>${esc(nome(k))}</b><span><em>${v2F(vals[k],i)}</em></span>`;const r=el.getBoundingClientRect(),q=p.getBoundingClientRect(),z=r.width/el.clientWidth||1;v2PosDica(t,el,(q.left+q.width/2-r.left)/z,(q.top-r.top)/z-8)};
 svg.addEventListener("pointerover",e=>{const p=e.target.closest("[data-k]");p?mostra(p):t.hidden=true});svg.addEventListener("pointerleave",()=>t.hidden=true);svg.addEventListener("focusin",e=>{const p=e.target.closest("[data-k]");p&&mostra(p)});
 if(clique){svg.addEventListener("click",e=>{const p=e.target.closest("[data-k]");p&&clique(p.dataset.k)});svg.addEventListener("keydown",e=>{const p=e.target.closest("[data-k]");if(p&&(e.key==="Enter"||e.key===" ")){e.preventDefault();clique(p.dataset.k)}})}}
function mapaUF(el,vals,i,o={}){const F=v2Faixas(UFS.map(u=>vals[u.uf])),falta=UFS.filter(u=>vals[u.uf]==null).length;
 el.innerHTML=`<svg class="mapa" viewBox="0 0 ${GEO.w} ${GEO.h}" role="group" aria-label="Mapa do Brasil por estado: ${esc(i.nome||"")}">${v2Hach}${UFS.map(u=>`<path d="${GEO.p[u.uf]}" data-k="${u.uf}" style="fill:${v2Cor(F,vals[u.uf],i.pior)}"${o.clique?' tabindex="0" role="button"':""} class="${o.sel===u.uf?"sel":""}" aria-label="${esc(u.nome)}: ${v2F(vals[u.uf],i)}"/>`).join("")}</svg>${o.semLeg?"":v2Leg(F,i,falta)}`;
 el.classList.add("mapa-c");v2Liga(el,k=>UF[k].nome,i,vals,o.clique)}
/* municípios de um estado: vals = {ibge: valor} */
async function mapaMun(el,uf,vals,i,o={}){el.innerHTML=v2Carrega;const [m,M]=await Promise.all([apiGet("/malhas/"+uf),v2Mun()]);if(!el.isConnected)return;const L=m.municipios,F=v2Faixas(L.map(x=>vals[x.codigo])),falta=L.filter(x=>vals[x.codigo]==null).length;
 el.innerHTML=`<svg class="mapa mun" viewBox="0 0 ${m.largura} ${m.altura}" role="group" aria-label="Mapa de ${esc(UF[uf].nome)} por município: ${esc(i.nome||"")}">${v2Hach}${L.map(x=>`<path d="${x.d}" data-k="${x.codigo}" style="fill:${v2Cor(F,vals[x.codigo],i.pior)}" class="${o.sel===x.codigo?"sel":""}"/>`).join("")}</svg>${v2Leg(F,i,falta)}`;
 el.classList.add("mapa-c");v2Liga(el,k=>M.nome[M.pos[k]]||k,i,vals,o.clique)}

/* ---------- exportar: CSV, planilha (.xlsx) e JSON com a procedência junto ---------- */
async function baixar(nome,conteudo,tipo){const blob=conteudo instanceof Blob?conteudo:new Blob([conteudo],{type:tipo});const dl=window.claude&&window.claude.use?await window.claude.use("downloads").catch(()=>null):null;
 if(dl){try{await dl.save({filename:nome,data:blob})}catch(e){if(e&&e.code!=="declined")toast(e.code==="rate_limited"?"Já há um download esperando confirmação.":"Download indisponível aqui.")}return}
 const url=URL.createObjectURL(blob),l=document.createElement("a");l.href=url;l.download=nome;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
/* texto que começa com = + - @ vira texto puro na planilha (evita fórmula escondida em dado de terceiros) */
const celTxt=v=>/^[=+\-@\t\r]/.test(v)&&!/^-?\d+([.,]\d+)?$/.test(v)?"'"+v:v;
function v2Csv(cols,lin){const c=v=>v==null?"":typeof v==="number"?String(v).replace(".",","):/[";\n]/.test(v=celTxt(String(v)))?`"${v.replace(/"/g,'""')}"`:v;return"\ufeff"+[cols,...lin].map(l=>l.map(c).join(";")).join("\r\n")}
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=0xffffffff;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return(c^0xffffffff)>>>0}})();
function v2Zip(arqs){const E=new TextEncoder(),P=[],D=[];let off=0;for(const[n,t]of arqs){const nb=E.encode(n),b=E.encode(t),crc=CRC(b),h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,33,true);h.setUint32(14,crc,true);h.setUint32(18,b.length,true);h.setUint32(22,b.length,true);h.setUint16(26,nb.length,true);
  const d=new DataView(new ArrayBuffer(46));d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,33,true);d.setUint32(16,crc,true);d.setUint32(20,b.length,true);d.setUint32(24,b.length,true);d.setUint16(28,nb.length,true);d.setUint32(42,off,true);
  P.push(new Uint8Array(h.buffer),nb,b);D.push(new Uint8Array(d.buffer),nb);off+=30+nb.length+b.length}
 const td=D.reduce((a,x)=>a+x.length,0),f=new DataView(new ArrayBuffer(22));f.setUint32(0,0x06054b50,true);f.setUint16(8,arqs.length,true);f.setUint16(10,arqs.length,true);f.setUint32(12,td,true);f.setUint32(16,off,true);return new Blob([...P,...D,new Uint8Array(f.buffer)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}
function v2Xlsx(cols,lin,sobre){const x=t=>String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 const cel=(v,b)=>v==null||v===""?"<c/>":typeof v==="number"&&isFinite(v)?`<c><v>${v}</v></c>`:`<c t="inlineStr"${b?' s="1"':""}><is><t xml:space="preserve">${x(v)}</t></is></c>`,fol=(L,cab)=>`<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cab?'<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>':""}<sheetFormatPr defaultColWidth="22"/><sheetData>${L.map((l,k)=>`<row>${l.map(v=>cel(v,cab&&!k)).join("")}</row>`).join("")}</sheetData></worksheet>`;
 const R="http://schemas.openxmlformats.org/officeDocument/2006/relationships",K="http://schemas.openxmlformats.org/package/2006/";
 return v2Zip([["[Content_Types].xml",`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="${K}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${[1,2].map(n=>`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
  ["_rels/.rels",`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${K}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ["xl/workbook.xml",`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="Dados" sheetId="1" r:id="rId1"/><sheet name="Fonte e método" sheetId="2" r:id="rId2"/></sheets></workbook>`],
  ["xl/_rels/workbook.xml.rels",`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${K}relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
  ["xl/styles.xml",`<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`],
  ["xl/worksheets/sheet1.xml",fol([cols,...lin],true)],["xl/worksheets/sheet2.xml",fol(sobre,false)]])}
/* botão "Exportar": fn() devolve {nome, cols, lin, sobre:[[rótulo,texto]…]} na hora do clique */
let EXP={},EXP_N=0;
function btExportar(fn){const k="x"+(++EXP_N);EXP[k]=fn;const vivos=Object.keys(EXP);if(vivos.length>40)delete EXP[vivos[0]];return`<details class="exp" data-x="${k}"><summary class="btn">Exportar</summary><div class="exp-m"><button type="button" data-f="xlsx">Planilha (.xlsx)</button><button type="button" data-f="csv">CSV</button><button type="button" data-f="json">JSON</button></div></details>`}
document.addEventListener("click",async e=>{const b=e.target.closest(".exp [data-f]");document.querySelectorAll(".exp[open]").forEach(d=>{if(!d.contains(e.target)||b)d.open=false});if(!b)return;const fn=EXP[b.closest(".exp").dataset.x];if(!fn)return toast("Recarregue a página e tente de novo.");
 try{const d=await fn(),S=[...(d.sobre||[]),["Exportado em",new Date().toLocaleString("pt-BR")],["Origem","BRASIL+ (dados públicos; confira sempre a fonte oficial)"]],f=b.dataset.f;
  if(f==="csv")await baixar(d.nome+".csv",v2Csv(d.cols,d.lin),"text/csv;charset=utf-8");
  else if(f==="json")await baixar(d.nome+".json",JSON.stringify({sobre:Object.fromEntries(S),colunas:d.cols,linhas:d.lin.map(l=>Object.fromEntries(d.cols.map((c,i)=>[c,l[i]??null])))},null,1),"application/json");
  else await baixar(d.nome+".xlsx",v2Xlsx(d.cols,d.lin,S))}catch(err){toast("Não foi possível gerar o arquivo: "+(err.message||err))}});
const sobreInd=i=>[["Indicador",i.nome],["O que é",i.desc],["Período",i.periodo],["Fonte",i.fonte],["Endereço da fonte",i.link],["Tipo do dado",CLASSES[i.classe]?CLASSES[i.classe][0]:""],["Como foi calculado",i.metodo||"valor publicado pela fonte"],["Limite",i.limite||""]];
const nomeArq=t=>"brasilmais-"+snapNorm(t).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

/* ---------- acompanhar: fica só neste aparelho (localStorage); guarda o valor visto para avisar quando mudar ---------- */
const ACOMP={k:"bm_acompanhar",ler(){try{return JSON.parse(localStorage.getItem(this.k)||"{}")||{}}catch(e){return this.m||{}}},gravar(d){this.m=d;try{localStorage.setItem(this.k,JSON.stringify(d))}catch(e){}}};
/* chave: "mun:3550308", "emp:12345678", "org:26000", "uf:SP", "ind:pib/SP"; foto: {rótulo: valor} do que é vigiado */
function btSeguir(chave,nome,rota,foto){const on=!!ACOMP.ler()[chave];return`<button type="button" class="btn seguir${on?" on":""}" aria-pressed="${on}" data-seg="${esc(chave)}" data-n="${esc(nome)}" data-r="${esc(rota)}" data-f="${esc(JSON.stringify(foto||{}))}">${on?"Acompanhando":"Acompanhar"}</button>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-seg]");if(!b)return;const d=ACOMP.ler(),k=b.dataset.seg,on=!d[k];if(on)d[k]={n:b.dataset.n,r:b.dataset.r,f:JSON.parse(b.dataset.f||"{}"),q:new Date().toISOString().slice(0,10)};else delete d[k];ACOMP.gravar(d);b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);if(!b.dataset.fixo)b.textContent=on?"Acompanhando":"Acompanhar";toast(on?"Adicionado a Acompanhar (fica só neste aparelho)":"Removido de Acompanhar")});

/* campo de busca com lista: fonte(q) → [{n (html), h, s}] */
function v2Busca(el,fonte,o={}){const inp=el.querySelector("input"),lst=el.querySelector(".bl");let at=-1;const f=debounce(async()=>{const q=inp.value.trim();if(q.length<(o.min||2)){lst.innerHTML="";lst.hidden=true;return}const r=await fonte(q);if(inp.value.trim()!==q)return;at=-1;
  lst.innerHTML=r.length?r.map((x,i)=>`<a href="${x.h||"#"}" role="option" data-i="${i}"><span>${x.n}</span><small>${x.s||""}</small></a>`).join(""):`<p>Nada encontrado para “${esc(q)}”.</p>`;lst.hidden=false;
  if(o.escolhe)lst.querySelectorAll("a").forEach(a=>a.onclick=e=>{e.preventDefault();lst.hidden=true;inp.value="";o.escolhe(r[a.dataset.i])})},120);
 inp.oninput=f;inp.onfocus=f;inp.onkeydown=e=>{const L=[...lst.querySelectorAll("a")];if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();at=Math.max(0,Math.min(L.length-1,at+(e.key==="ArrowDown"?1:-1)));L.forEach((a,i)=>a.classList.toggle("on",i===at));L[at]&&L[at].scrollIntoView({block:"nearest"})}else if(e.key==="Enter"&&L.length){e.preventDefault();L[Math.max(0,at)].click()}else if(e.key==="Escape"){lst.hidden=true}};
 document.addEventListener("click",function fora(e){if(!el.isConnected)return document.removeEventListener("click",fora);if(!el.contains(e.target))lst.hidden=true})}
const v2CampoBusca=(id,ph,rot)=>`<div class="busca" id="${id}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="${ph}" aria-label="${rot||ph}" autocomplete="off" enterkeyhint="search"><div class="bl" role="listbox" hidden></div></div>`;
/* municípios por nome (com a UF); os que começam igual vêm antes, depois os maiores */
async function buscaMun(q,n=8){const M=await v2Mun(),t=v2Norm(q),p=M.v.pop,o=[];M.busca.forEach((b,i)=>{const k=b.indexOf(t);if(k>=0)o.push([b===t?0:k===0?1:2,-(p[i]||0),i])});return o.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,n).map(([,,i])=>({i,c:M.ibge[i],n:esc(M.nome[i]),s:M.uf[i],h:"#/municipio/"+M.ibge[i]}))}
