/* ---------- V2 · início ----------
   Uma leitura rápida do país: busca, números com data, contadores (leitura registrada × estimativa de agora), mapa com painel do estado,
   o que aconteceu no Congresso, notícias e pontos a conferir. Cada bloco carrega sozinho: se um falhar, os outros ficam. */
const v2Dec=a=>{try{return decodeURIComponent(a||"")}catch(e){return a||""}};
const mesNome=x=>{const m=/^(\d{4})-(\d{2})/.exec(x||"");return m?`${["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][m[2]-1]}/${m[1]}`:x};
/* posição do estado num indicador (1 = maior valor) */
function v2Pos(vals,k){const v=vals[k];if(v==null)return null;const n=Object.values(vals).filter(x=>x!=null);return{p:n.filter(x=>x>v).length+1,n:n.length}}

const INI_IND=["pib_hab","renda","desemprego","gasto_est_hab","transf_hab","homicidio_doloso","tmi","ideb_iniciais","agua","esgoto","desmat","divida_hab","bolsa","pop"];
const INI_SER=[["ipca_12m","Inflação em 12 meses"],["desemprego","Desemprego"],["selic_meta","Taxa Selic"],["pib_12m","PIB em 12 meses"],["pib_real_anual","Crescimento do PIB"],["divida_bruta_pib","Dívida do governo (% do PIB)"],["resultado_primario_12m_pib","Contas públicas (% do PIB)"],["salario_minimo","Salário mínimo"]];
P.inicio=()=>({html:`${v2Cab("O Brasil em dados públicos","Números oficiais com fonte, período e data. Procure uma cidade, um político, uma empresa ou um órgão, ou comece pelo mapa.")}
 <div class="ini-b">${v2CampoBusca("iniQ","Cidade, estado, político, empresa, órgão ou indicador","Buscar no site inteiro")}
  <div class="ini-a"><a href="#/assistente">Perguntar aos dados</a><a href="#/dinheiro">Seguir o dinheiro</a><a href="#/investigar">Investigar uma empresa</a><a href="#/comparar">Comparar lugares</a><button type="button" class="lk" id="iniLoc">Ver o meu estado</button></div></div>
 <div id="iniSeg"></div>
 ${v2Sec("O país agora",`<div id="iniNums">${v2Carrega}</div>`,"O dado mais novo de cada série oficial. A data está embaixo de cada número.")}
 ${v2Sec("Impostos e gastos do ano",`<div id="iniVivo">${v2Carrega}</div>`)}
 ${v2Sec("Estados",`<div class="esc-l"><label>Indicador<select id="iniInd"></select></label></div><div class="l2"><div id="iniMapa">${v2Carrega}</div><div id="iniUF" class="tela-uf" aria-live="polite"></div></div>`,"Toque num estado para ver o resumo dele.")}
 <section class="sec l2 ig"><div><div class="sec-h"><h2>No Congresso</h2></div><div id="iniCong">${v2Carrega}</div></div><div><div class="sec-h"><h2>Notícias</h2></div><div id="iniNot">${v2Carrega}</div></div></section>
 ${v2Sec("Pontos a conferir",`<div id="iniConf">${v2Carrega}</div>`,"Registros que fogem do esperado e merecem uma olhada na fonte. São avisos automáticos de conferência, não acusações.")}
 <div id="iniVistos"></div>`,
 mount(){v2Busca($("#iniQ"),v2Tudo);iniLocal();iniAcompanha();
  bloco("#iniNums",iniNums,"O resumo do país");bloco("#iniVivo",iniVivo,"Os contadores");bloco("#iniMapa",iniMapa,"O mapa");bloco("#iniCong",iniCongresso,"O Congresso");
  bloco("#iniNot",iniNoticias,"As notícias");bloco("#iniConf",iniConferir,"A lista de conferência");iniVistos()}});

/* variação contra 12 meses antes (ou ano anterior nas séries anuais) */
function serAntes(s){const n=s.x.length-1;if(s.per==="anual")return[n-1,"no ano anterior"];const u=s.x[n],alvo=`${+u.slice(0,4)-1}${u.slice(4)}`,i=s.x.indexOf(alvo);return[i,"um ano antes"]}
async function iniNums(el){const d=await v2Ler("series");
 el.innerHTML=`<div class="nums n4">${INI_SER.map(([k,n])=>{const s=d.s[k];if(!s)return"";const i=s.v.length-1,[a,q]=serAntes(s);return v2Num(n,v2F(s.v[i],s),`${s.per==="anual"?s.x[i]:s.per==="diaria"?dBR(s.ultimo):mesNome(s.x[i])}${a>=0&&s.v[a]!=null?` · era ${v2F(s.v[a],s)} ${q}`:""}`,"#/serie/"+k)}).join("")}</div>
 <p class="nota">Fonte: Banco Central (séries do SGS, com dados do IBGE e do Tesouro), lidas em ${dBR(d.gerado_em)}. Toque num número para ver a história da série.</p>`}

/* contadores: a leitura registrada fica separada da estimativa que corre */
let VIVO=null;
async function iniVivo(el){const c=(await v2Ler("series")).contadores,G=[["imposto","Impostos pagos em"],["gasto","Gastos dos governos em"]],hoje=new Date();
 const linha=([k,t])=>{const x=c[k],outro=hoje.getFullYear()!==x.ano;return`<div class="num"><span>${t} ${x.ano}</span><strong data-nocount data-viva="${k}">${outro?v2F(x.base,{un:"brl"}):"…"}</strong>
  <small>${outro?"Última leitura do ano":"<b>Estimativa de agora.</b> Última leitura registrada"}: ${brl(x.base)} em ${new Date(x.quando).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}</small></div>`};
 el.innerHTML=`<div class="vivo l2 ig"><div>${linha(G[0])}<div class="vivo-b">${gParte([{n:"União",v:c.imposto.federal_pct},{n:"Estados e municípios",v:100-c.imposto.federal_pct,cor:"var(--g3)"}],{un:"pct"},{total:100}).replace(/<em>.*?<\/em>/g,"")}</div></div><div>${linha(G[1])}<div class="vivo-b">${gParte([{n:"União",v:c.gasto.uniao},{n:"Estados e municípios",v:c.gasto.outros,cor:"var(--g3)"}],{un:"brl"})}</div></div></div>
 <details class="proc"><summary>Como a estimativa é feita</summary><dl>${["imposto","gasto"].map(k=>{const x=c[k];return`<div><dt><a href="${esu(x.link)}" target="_blank" rel="noopener">${esc(x.fonte)}</a></dt><dd>${esc(x.nota)} Entre uma leitura e outra, o número anda no ritmo publicado pela fonte: ${v2F(x.taxa,{un:"brl",dec:0},true)} por segundo.</dd></div>`}).join("")}<div><dt>Atenção</dt><dd>Imposto e gasto têm critérios próprios. A diferença entre os dois não é o déficit do governo.</dd></div></dl></details>`;
 clearInterval(VIVO);const tic=()=>{const E=el.querySelectorAll("[data-viva]");if(!el.isConnected||!E.length)return clearInterval(VIVO);E.forEach(n=>{const x=c[n.dataset.viva];if(new Date().getFullYear()===x.ano)n.textContent="R$ "+Math.floor(x.base+(Date.now()-new Date(x.quando))/1000*x.taxa).toLocaleString("pt-BR")})};
 tic();VIVO=setInterval(tic,semMov()?10000:1000)}

let INI_K="pib_hab",INI_U=null;
async function iniMapa(el){const I=await v2Ind(),s=$("#iniInd"),op=INI_IND.filter(k=>I.por[k]);s.innerHTML=I.grupos.map(g=>{const L=I.ind.filter(i=>i.grupo===g&&I.uf[i.id]&&op.includes(i.id));return L.length?`<optgroup label="${esc(g)}">${L.map(i=>`<option value="${i.id}"${i.id===INI_K?" selected":""}>${esc(i.nome)}</option>`).join("")}</optgroup>`:""}).join("");
 const abre=u=>{INI_U=u;el.querySelectorAll("path[data-k]").forEach(p=>p.classList.toggle("sel",p.dataset.k===u));iniPainel(I,u)};
 const des=()=>{const i=I.por[INI_K];mapaUF(el,I.uf[INI_K],i,{clique:u=>{abre(u);if(innerWidth<1000)$("#iniUF").scrollIntoView({behavior:semMov()?"auto":"smooth",block:"start"})},sel:INI_U});iniPainel(I,INI_U)};
 s.onchange=()=>{INI_K=s.value;des()};des()}
/* sem estado escolhido: os extremos do indicador; com estado: o resumo dele */
function iniPainel(I,u){const el=$("#iniUF");if(!el)return;const i=I.por[INI_K],V=I.uf[INI_K];
 if(!u){const L=UFS.filter(x=>V[x.uf]!=null).sort((a,b)=>V[b.uf]-V[a.uf]),b=x=>({n:esc(x.nome),v:V[x.uf],h:"#/uf/"+x.uf});
  el.innerHTML=`<h3>${esc(i.nome)}</h3><p class="nota" style="margin:0 0 12px">${esc(i.desc)} ${esc(i.periodo)}.${I.br[INI_K]!=null?` No Brasil: <b>${v2F(I.br[INI_K],i)}</b>.`:""}</p>${gBarras([...L.slice(0,5),...L.slice(-3)].map(b),i,{fino:true})}<p class="nota">Os 5 maiores e os 3 menores. <a href="#/mapa/BR/${INI_K}">Ver todos os estados</a></p>${procede(i)}`;return}
 const N=INI_IND.filter(k=>I.uf[k]&&I.uf[k][u]!=null).slice(0,8);
 el.innerHTML=`<div class="cab" style="margin:0 0 14px"><div><h1 style="font-size:23px">${bandeiraImg(u,"band")} ${esc(UF[u].nome)}</h1><p style="margin-top:4px">Capital: ${esc(UF[u].cap)}</p></div>${btSeguir("uf:"+u,UF[u].nome,"#/uf/"+u)}</div>
  <div class="lin">${N.map(k=>{const x=I.por[k],p=v2Pos(I.uf[k],u);return`<a href="#/mapa/BR/${k}"><span>${esc(x.nome)}<small>${esc(x.periodo)}${p?` · ${p.p}º maior de ${p.n}`:""}</small></span><b class="v">${v2F(I.uf[k][u],x)}</b></a>`}).join("")}</div>
  <div class="ini-a" style="margin-top:14px"><a href="#/uf/${u}">Ficha completa</a><a href="#/mapa/${u}">Municípios no mapa</a><a href="#/comparar/uf/${u}">Comparar</a><button type="button" class="lk" id="iniFecha">Voltar ao Brasil</button></div>`;
 $("#iniFecha").onclick=()=>{INI_U=null;document.querySelectorAll("#iniMapa path.sel").forEach(p=>p.classList.remove("sel"));iniPainel(I,null)}}

async function iniCongresso(el){const [v,p]=await Promise.all([apiGet("/votacoes?limit=2").then(()=>apiGet("/votacoes")),apiGet("/inicio/proposicoes").catch(()=>null)]);const nm={PL:"projetos de lei",PLP:"projetos de lei complementar",PEC:"propostas de emenda à Constituição",MPV:"medidas provisórias"};
 const L=(v.itens||[]).filter(x=>(x.descricao||"").length>12).slice(0,5);
 el.innerHTML=`<div class="lin">${L.map(x=>`<a href="#/votacao/${x.id}"><span>${esc((x.materia||x.descricao||"").slice(0,150))}<small>${dBR(x.data)} · ${x.casa==="senado"?"Senado":"Câmara"}${x.resultado?" · "+esc(x.resultado):""}</small></span></a>`).join("")}</div>
 ${p?`<p class="nota">Apresentados de ${dBR(p.data_min)} a ${dBR(p.data_max)}, na base: ${["PL","PLP","PEC","MPV"].map(k=>`${nf(p.por_tipo[k])} ${nm[k]}`).join(", ")}.</p>`:""}<p class="nota"><a href="#/leis">Projetos e votações</a></p>`}
async function iniNoticias(el){const d=await apiGet("/noticias?limit=60");const L=(Array.isArray(d)?d:d.itens||[]).slice(0,6);if(!L.length){el.innerHTML=v2Vazio("Sem notícias nesta cópia");return}
 el.innerHTML=`<div class="lin">${L.map(n=>`<a href="${esu(n.url)}" target="_blank" rel="noopener"><span>${esc(n.titulo)}<small>${esc(n.fonte||n.veiculo||"")}${n.publicado_em?" · "+new Date(n.publicado_em).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):""}</small></span></a>`).join("")}</div><p class="nota"><a href="#/noticias">Todas as notícias</a></p>`}
async function iniConferir(el){const d=await v2Ler("conferencia"),N={};d.alertas.forEach(a=>N[a.t]=(N[a.t]||0)+1);
 el.innerHTML=`<div class="nums">${Object.keys(d.regras).filter(k=>N[k]).map(k=>v2Num(esc(d.regras[k][0]),nf(N[k]),"","#/conferir/"+k)).join("")}</div>`}
/* acompanhados: mostra o que mudou desde a última visita */
function iniAcompanha(){const d=ACOMP.ler(),k=Object.keys(d);if(!k.length)return;$("#iniSeg").innerHTML=v2Sec("Você acompanha",`<div class="fichas">${k.slice(0,10).map(x=>`<a class="ficha" style="padding-right:12px" href="${esu(d[x].r)}">${esc(d[x].n)}</a>`).join("")}</div><p class="nota"><a href="#/acompanhar">Ver o que mudou</a></p>`)}
function iniVistos(){const v=vistosReais().slice(0,4);if(v.length)$("#iniVistos").innerHTML=v2Sec("Vistos recentemente",`<div class="lin">${v.map(p=>`<a href="${esu(p.href)}"><span>${esc(p.nome)}<small>${esc(p.cargo||"")}</small></span></a>`).join("")}</div>`)}
/* localização: só depois de tocar no botão; a posição não sai do aparelho */
function iniLocal(){$("#iniLoc").onclick=()=>{if(!navigator.geolocation)return toast("Este navegador não informa a localização.");navigator.geolocation.getCurrentPosition(p=>{const u=v2UFde(p.coords.latitude,p.coords.longitude);if(!u)return toast("Você parece estar fora do Brasil.");INI_U=u;v2Ind().then(I=>{const m=$("#iniMapa");m&&m.querySelectorAll("path[data-k]").forEach(x=>x.classList.toggle("sel",x.dataset.k===u));iniPainel(I,u);$("#iniUF").scrollIntoView({behavior:semMov()?"auto":"smooth",block:"center"})})},()=>toast("Localização não autorizada. Escolha o estado no mapa."),{timeout:8000,maximumAge:36e5})}}
const V2GEO={minx:-73.987573,maxy:5.270855,k:.9692792424269445,sx:14.883704430982492};
function v2UFde(lat,lon){const x=(lon-V2GEO.minx)*V2GEO.k*V2GEO.sx,y=(V2GEO.maxy-lat)*V2GEO.sx,den=P=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if(yi>y!==yj>y&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
 for(const u of UFS)for(const g of GEO.p[u.uf].split("M").filter(Boolean))if(den(g.replace(/Z/g,"").split("L").map(t=>t.trim().split(/\s+/).map(Number))))return u.uf;return null}

/* uma série nacional: valor, gráfico, explicação */
P.serie=k=>({html:`<div id="serT">${v2Carrega}</div>`,mount(){bloco("#serT",async el=>{const d=await v2Ler("series"),s=d.s[k];if(!s){el.innerHTML=v2Vazio("Série não encontrada");return}const n=s.v.length-1,V=s.v,mx=V.reduce((a,v,i)=>v>V[a]?i:a,0),mn=V.reduce((a,v,i)=>v<V[a]?i:a,0),f=v=>v2F(v,s),q=i=>s.per==="anual"?s.x[i]:mesNome(s.x[i]);
  let per=s.per==="anual"?0:10;const corte=()=>per?Math.max(0,s.x.findIndex(x=>+x.slice(0,4)>=+s.x[n].slice(0,4)-per)):0;
  el.innerHTML=`${v2Cab(esc(s.nome),esc(s.desc),btSeguir("serie:"+k,s.nome,"#/serie/"+k,{[s.nome]:V[n]})+btExportar(()=>({nome:nomeArq(s.nome),cols:["Período",s.nome],lin:s.x.map((x,i)=>[x,V[i]]),sobre:[["Fonte",s.fonte],["Endereço",s.link],["Lido em",dBR(d.gerado_em)]]})))}
   <div class="nums">${v2Num("Último valor",f(V[n]),s.per==="diaria"?dBR(s.ultimo):q(n))}${v2Num("Maior da série",f(V[mx]),q(mx))}${v2Num("Menor da série",f(V[mn]),q(mn))}</div>
   ${v2Sec("Evolução",`<div class="esc-l"><div class="sw2" role="group" aria-label="Período">${[[5,"5 anos"],[10,"10 anos"],[0,"Tudo"]].map(([v,t])=>`<button type="button" data-p="${v}" aria-pressed="${v===per}">${t}</button>`).join("")}</div></div><div id="serG"></div>`)}
   ${procede({desc:s.desc,periodo:`${q(0)} a ${q(n)}`,fonte:s.fonte,link:s.link,classe:"oficial",metodo:s.per==="diaria"?"Série diária; o gráfico usa o último valor de cada mês.":""})}`;
  const des=()=>{const c=corte();gLinhas($("#serG"),{x:s.x.slice(c).map((x,i)=>s.per==="anual"?x:mesNome(x)),series:[{nome:s.nome,v:V.slice(c)}],un:s.un,nome:s.nome,alt:300})};des();
  el.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{per=+b.dataset.p;el.querySelectorAll("[data-p]").forEach(x=>x.setAttribute("aria-pressed",x===b));des()})},"A série")}});
