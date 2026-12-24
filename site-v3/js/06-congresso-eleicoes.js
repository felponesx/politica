/* ---------- roteador ---------- */

/* ===================== v0.5: só dados reais quando há servidor ou cópia dos dados ===================== */
const PARTIDO_NOME={PL:"Partido Liberal",PT:"Partido dos Trabalhadores","UNIÃO":"União Brasil",PSD:"Partido Social Democrático",PP:"Progressistas",REPUBLICANOS:"Republicanos",MDB:"Movimento Democrático Brasileiro",PODE:"Podemos",PSDB:"Partido da Social Democracia Brasileira",PSB:"Partido Socialista Brasileiro",PSOL:"Partido Socialismo e Liberdade",PCdoB:"Partido Comunista do Brasil",PDT:"Partido Democrático Trabalhista",PV:"Partido Verde",AVANTE:"Avante",NOVO:"Partido Novo",SOLIDARIEDADE:"Solidariedade",REDE:"Rede Sustentabilidade",PRD:"Partido Renovação Democrática",CIDADANIA:"Cidadania",DC:"Democracia Cristã",AGIR:"Agir",PMB:"Partido da Mulher Brasileira",MOBILIZA:"Mobiliza",PRTB:"Partido Renovador Trabalhista Brasileiro",PCB:"Partido Comunista Brasileiro",PCO:"Partido da Causa Operária",PSTU:"Partido Socialista dos Trabalhadores Unificado",UP:"Unidade Popular","MISSÃO":"Partido Missão"};
const tit=s=>String(s||"").toLowerCase().replace(/(^|[\s\-'(])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/ (Da|De|Do|Das|Dos|E) /g,m=>m.toLowerCase());
const V5={comp:null,listas:{},fechar:null};
function compReal(){return V5.comp||(V5.comp=apiGet("/partidos/composicao").then(c=>{COMP_REAL=c||{};return COMP_REAL}).catch(()=>({})))}
/* lista inteira de uma rota paginada (na cópia dos dados, a mesma base é lida uma vez só) */
function todosItens(url,teto=6000){if(V5.listas[url])return V5.listas[url];
 return V5.listas[url]=(async()=>{const sep=url.includes("?")?"&":"?";let off=0,out=[];
  for(;;){const r=await apiGet(url+sep+"limit=500&offset="+off);const it=r.itens||[];out=out.concat(it);off+=it.length;if(!it.length||off>=(r.total||0)||off>=teto)break}return out})().catch(e=>{delete V5.listas[url];throw e})}
const PESSOAS_CASA={camara:"/parlamentares?casa=camara",senado:"/parlamentares?casa=senado",assembleia:"/candidatos?cargo=DEPUTADO ESTADUAL,DEPUTADO DISTRITAL&eleitos=true",
 governador:"/candidatos?cargo=GOVERNADOR&eleitos=true",prefeito:"/candidatos?cargo=PREFEITO&eleitos=true",presidente:"/candidatos?cargo=PRESIDENTE&eleitos=true"};
function pessoaDe(x){if(x.casa)return{nome:x.nome,partido:x.partido||"Sem partido",uf:x.uf,foto:x.foto_url,cargo:cargoParl(x.casa),href:"#/parlamentar/"+x.id,sit:x.em_exercicio===false?"Fora do exercício":"Em exercício",ativo:x.em_exercicio!==false};
 const n=tit(x.nome_urna||x.nome);return{nome:n,completo:tit(x.nome),partido:x.partido||"Sem partido",uf:x.uf==="BR"?null:x.uf,cargo:CARGON(x.cargo)+(x.cargo==="PREFEITO"&&x.unidade?" de "+tit(x.unidade):""),
  href:x.parlamentar_id?"#/parlamentar/"+x.parlamentar_id:x.sq_candidato?(typeof ELCAND!=="undefined"&&(ELCAND[x.sq_candidato]=ELCAND[x.sq_candidato]||{sq_candidato:x.sq_candidato,nome:x.nome_urna||x.nome,partido:x.partido,cargo:x.cargo,ano:x.ano,uf:x.uf,unidade:x.unidade,situacao:x.resultado,numero:x.numero}),"#/candidato/"+encodeURIComponent(x.sq_candidato)):null,sit:"Eleito(a) em "+x.ano,ativo:true,ocupacao:x.ocupacao,instrucao:x.instrucao,foto:x.sq_candidato?"tse:"+x.sq_candidato:null}}
async function pessoasCasa(casa){const u=PESSOAS_CASA[casa];if(!u)return[];return(await todosItens(u)).map(pessoaDe).filter(p=>p.ativo)}
const iniFoto=(n,sz=48)=>`<span class="rfoto ini" style="width:${sz}px;height:${sz}px">${esc(iniciais(n||"?"))}</span>`;

/* ---------- hemiciclo em que cada bola é uma pessoa ---------- */
function hemiPessoas(pessoas,{w=320,h=170,ordem=[]}={}){const g={};pessoas.forEach(p=>(g[p.partido]=g[p.partido]||[]).push(p));
 const pos=s=>{const i=ordem.indexOf(s);return i<0?999:i};
 const siglas=Object.keys(g).sort((a,b)=>pos(a)-pos(b)||g[b].length-g[a].length||a.localeCompare(b));
 const lista=siglas.flatMap(s=>g[s].sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR")));const N=lista.length;
 const svg=hemiciclo(siglas.map(s=>[s,g[s].length,corSigla(s)]),{w,h,dot:N<=12?12:N<=40?9:undefined}).replace(/<title>[^<]*<\/title>/g,"");
 return{lista,html:`<div class="hp-w"><div class="hp-i">`+svg+`<div class="hleg">${siglas.slice(0,14).map(s=>`<span>${bandPart(s,12)||`<i style="background:${corSigla(s)}"></i>`}${esc(s)}<b>${g[s].length}</b></span>`).join("")}${siglas.length>14?`<span class="muted">+${siglas.length-14} partidos</span>`:""}</div></div></div>`}}
const ehMouse=()=>matchMedia("(hover:hover) and (pointer:fine)").matches;
function dicaHemi(){return`<p class="small muted hemi-dica">${ehMouse()?"Passe o mouse em uma bola para ver quem é; clique para abrir o perfil.":"Toque em uma bola para ver quem é; toque de novo para abrir o perfil."} Cada bola leva o logo oficial do partido (Wikimedia Commons) quando ele existe.</p>`}
function cartaoHemi(p){const pn=PARTIDO_NOME[p.partido];const l=(a,b)=>b?`<div class="ht-l"><span>${a}</span><b>${b}</b></div>`:"";
 return`<div class="ht-top">${p.foto?fotoR(p.foto,p.nome,48):iniFoto(p.nome)}<div><b>${esc(p.nome)}</b><span>${esc(p.cargo)}</span></div></div>
 ${l("Partido",`${sigla(p.partido)}${pn?`<small>${esc(pn)}</small>`:""}`)}${p.extra?"":l("Estado",p.uf&&UF[p.uf]?bandeiraImg(p.uf,"flag flag-sm")+esc(UF[p.uf].nome):"Brasil")}${l("Situação",esc(p.sit||""))}
 ${(p.extra||[]).map(([a,b])=>l(a,esc(b))).join("")}${p.completo&&p.completo!==p.nome?l("Nome completo",esc(p.completo)):""}${l("Profissão",p.ocupacao?esc(tit(p.ocupacao)):"")}${l("Escolaridade",p.instrucao?esc(tit(p.instrucao)):"")}
 <em>${p.href?(ehMouse()?"Clique para abrir o perfil completo":"Toque de novo para abrir o perfil"):p.extra?"Fonte: portais oficiais e Diário Oficial (out/2026)":"Dados da candidatura eleita (TSE)"}</em>`}
function dicaFlutuante(){let t=$("#hemiTip");if(!t){t=document.createElement("div");t.id="hemiTip";t.className="hemi-tip";t.setAttribute("role","tooltip");document.body.appendChild(t)}return t}
function posDica(t,x,y){const r=t.getBoundingClientRect();let l=x+18,tp=y+18;if(l+r.width>innerWidth-8)l=x-r.width-18;if(l<8)l=8;if(tp+r.height>innerHeight-8)tp=Math.max(8,y-r.height-18);t.style.left=l+"px";t.style.top=tp+"px"}
function fecharDica(){V5.fechar&&V5.fechar()}
addEventListener("scroll",fecharDica,{passive:true});addEventListener("hashchange",fecharDica);
/* passa o mouse: a bola cresce (cópia por cima das outras) e aparece o cartão da pessoa */
function agitaHemi(svg){if(semMov()||svg.dataset.agita)return;svg.dataset.agita=1;const cs=[...svg.querySelectorAll("circle[data-i]")].map(c=>({c,x:+c.getAttribute("cx"),y:+c.getAttribute("cy")}));let t=null,lx=null,ly=null;
 const calma=()=>cs.forEach(o=>{if(o.m){o.c.style.transform="";o.m=0}});
 svg.addEventListener("mousemove",e=>{if(!ehMouse())return;const r=svg.getBoundingClientRect(),vb=svg.viewBox.baseVal,k=vb.width/r.width;const x=(e.clientX-r.left)*k,y=(e.clientY-r.top)*k;
  const vel=lx==null?0:Math.min(1,Math.hypot(x-lx,y-ly)/6);lx=x;ly=y;const R=vb.width*.12;
  cs.forEach(o=>{const dx=o.x-x,dy=o.y-y,d=Math.hypot(dx,dy);if(d<R&&d>.5){const f=(1-d/R)*(1.2+3.5*vel);o.c.style.transform=`translate(${(dx/d*f).toFixed(2)}px,${(dy/d*f).toFixed(2)}px)`;o.m=1}else if(o.m){o.c.style.transform="";o.m=0}});
  clearTimeout(t);t=setTimeout(calma,160)});
 svg.addEventListener("mouseleave",()=>{clearTimeout(t);calma();lx=ly=null})}
function ligarHemiciclo(box,lista){const svg=box&&box.querySelector("svg.hemi");if(!svg||!lista.length)return;svg.classList.add("hemi-viva");agitaHemi(svg);
 const tip=dicaFlutuante();let at=null,big=null;
 const fora=()=>{at=null;if(big)big.remove();big=null;tip.classList.remove("on");svg.classList.remove("hemi-foco")};
 const ver=(c,x,y)=>{const p=lista[+c.dataset.i];if(!p)return;if(at!==c){fecharDica();V5.fechar=fora;at=c;big=c.cloneNode(false);big.removeAttribute("data-i");big.style.transform="";big.style.transition="none";big.setAttribute("class","hemi-big");
   big.setAttribute("r",Math.max(6,+c.getAttribute("r")*2.4).toFixed(1));svg.appendChild(big);svg.classList.add("hemi-foco");tip.innerHTML=cartaoHemi(p);tip.classList.add("on")}posDica(tip,x,y)};
 svg.addEventListener("mousemove",e=>{if(!ehMouse())return;const c=e.target.closest&&e.target.closest("circle[data-i]");if(c)ver(c,e.clientX,e.clientY);else if(at)posDica(tip,e.clientX,e.clientY)});
 svg.addEventListener("mouseleave",()=>{if(ehMouse())fora()});
 svg.addEventListener("click",e=>{const c=e.target.closest&&e.target.closest("circle[data-i]");if(!c)return;const p=lista[+c.dataset.i];if(!p)return;
  if(ehMouse()||at===c){if(p.href){fora();location.hash=p.href}}else{const r=c.getBoundingClientRect();ver(c,r.left+r.width/2,r.top+r.height/2)}})}
/* hemiciclo da casa escolhida em "Candidatos e Indicações": uma bola por pessoa */
async function hemiReal(casa){const box=$("#hemiMini");if(!box||!PESSOAS_CASA[casa])return;
 try{const[ps,c]=await Promise.all([pessoasCasa(casa),compReal()]);if(!ps.length||!$("#hemiMini")||($("#pcasa")&&$("#pcasa").value!==casa))return;
  const h=hemiPessoas(ps,{ordem:c&&c[casa]?Object.keys(c[casa].partidos):[]});box.innerHTML=h.html+dicaHemi();ligarHemiciclo(box,h.lista)}catch(e){}}

/* ---------- mapa dos partidos com as cadeiras reais de cada estado ---------- */
const ufsDe=c=>c&&c.por_uf?Object.keys(c.por_uf).filter(u=>UF[u]):[];
function lider(o){return Object.entries(o||{}).sort((a,b)=>b[1]-a[1])[0]||[null,0]}
function mapaPartidosReal(c,foco){const svg=brMap(null,null,null,{fillFn:()=>"var(--mapa-vazio)",legend:false,labels:false});
 const tot=u=>Object.values(c.por_uf[u]||{}).reduce((a,b)=>a+b,0);const val=u=>foco===-1?tot(u):((c.por_uf[u]||{})[foco]||0);
 const maxT=Math.max(1,...UFS.map(u=>val(u.uf)));let b="";
 UFS.forEach(u=>{const n=val(u.uf);if(!n)return;const s=foco===-1?lider(c.por_uf[u.uf])[0]:foco;const r=6+Math.sqrt(n/maxT)*(maxT<=3?6:16);const[cx,cy]=GEO.c[u.uf];
  b+=`<g class="bub" data-uf="${u.uf}" transform="translate(${cx} ${cy-2})"><g class="bub-in"><circle r="${r.toFixed(1)}" fill="${corSigla(s)}" stroke="#fff" stroke-width="1.6"/><text y="3" text-anchor="middle" font-size="${Math.max(6,Math.min(9.5,r*.62)).toFixed(1)}" font-weight="700" fill="#1D2330">${esc(String(s).slice(0,6))}</text>${n>1?`<text class="bub-n" y="${(r+10).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700">${n}</text>`:""}</g></g>`});
 return svg.replace("</svg>",`<g class="bubs">${b}</g></svg>`)}
function cartaoBolha(uf,casa,c,ps){const o=c.por_uf[uf]||{};const T=Object.values(o).reduce((a,b)=>a+b,0);const daUF=(ps||[]).filter(p=>p.uf===uf);
 return`<div class="ht-top">${bandeiraImg(uf,"flag")}<div><b>${esc(UF[uf].nome)}</b><span>${nf(T)} ${CASAS[casa]&&CASAS[casa].exec?(casa==="prefeito"?"prefeituras":"cargo"):"cadeiras"} · ${esc(CASAS[casa]?CASAS[casa].n:"")}</span></div></div>
 <div class="ht-part">${Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([s,n])=>`<span>${sigla(s)}<b>${n}</b></span>`).join("")}</div>
 ${daUF.length&&daUF.length<=40?`<div class="ht-nomes">${daUF.slice(0,10).map(p=>`<div><b>${esc(p.nome)}</b><small>${esc(p.partido)}</small></div>`).join("")}${daUF.length>10?`<small class="muted">e mais ${daUF.length-10}</small>`:""}</div>`:""}
 <em>Clique para ver o estado</em>`}
async function mapaReal(casa,c,foco,PZ){const nome=CASAS[casa]?CASAS[casa].n:casa;$("#pmapT").textContent=`Mapa dos partidos: ${nome}${foco!==-1?", "+foco:""}`;
 $("#pmap").innerHTML=mapaPartidosReal(c,foco);bindMap($("#pmap"),null,null,(u,el)=>inlineZoomIn(PZ,u,el));
 const tp=Object.entries(c.partidos),T=tp.reduce((a,x)=>a+x[1],0);
 $("#pmapside").innerHTML=foco===-1?`<div class="small muted" style="margin-bottom:6px">${nf(T)} ${CASAS[casa].exec?(casa==="prefeito"?"prefeituras":"governadores"):"cadeiras"} no total${c.ano?` (eleição de ${c.ano})`:""}</div><div class="hleg">${tp.slice(0,14).map(([s,n])=>`<span>${bandPart(s,12)||`<i style="background:${corSigla(s)}"></i>`}${esc(s)}<b>${n}</b><em>${pct(n/T*100)}</em></span>`).join("")}</div><p class="small muted" style="margin:8px 0 0">${casa==="governador"?"Em cada estado aparece o partido do governador.":"Em cada estado aparece o partido com mais "+(casa==="prefeito"?"prefeituras":"cadeiras")+"; o número é o total do estado."} Passe o mouse numa bola para ver os nomes.</p>`
  :`<div class="pdest"><i style="background:${corSigla(foco)}"></i><div><span>${sigla(foco)} ${esc(PARTIDO_NOME[foco]||"")}</span><b>${nf(c.partidos[foco]||0)}</b><small>de ${nf(T)} (${pct((c.partidos[foco]||0)/T*100)})</small></div></div><div class="small muted" style="margin:12px 0 4px">Estados com mais cadeiras</div>${ufsDe(c).map(u=>[u,(c.por_uf[u]||{})[foco]||0]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([u,n])=>`<div class="ptop"><span>${bandeiraImg(u,"flag flag-sm")}${UF[u].nome}</span><b>${n}</b></div>`).join("")}`;
 const svg=$("#pmap svg");if(!svg)return;let ps=[];pessoasCasa(casa).then(l=>ps=l).catch(()=>{});const tip=dicaFlutuante();let at=null;
 const fora=()=>{if(at)at.classList.remove("on");at=null;tip.classList.remove("on")};
 svg.querySelectorAll(".bub").forEach(g=>{g.addEventListener("mouseenter",e=>{if(!ehMouse())return;fecharDica();V5.fechar=fora;at=g;g.classList.add("on");g.parentNode.appendChild(g);tip.innerHTML=cartaoBolha(g.dataset.uf,casa,c,ps);tip.classList.add("on");posDica(tip,e.clientX,e.clientY)});
  g.addEventListener("mousemove",e=>{if(at===g)posDica(tip,e.clientX,e.clientY)});g.addEventListener("mouseleave",fora);
  g.addEventListener("click",()=>{fora();inlineZoomIn(PZ,g.dataset.uf,svg.querySelector(`path[data-uf="${g.dataset.uf}"]`))})})}
/* estado aberto no mapa dos partidos: cada casa com as cadeiras do estado e as pessoas */
function partidosEstadoReal(uf,casa,foco){const u=UF[uf],b=geoBBox(uf),pad=Math.max(b.w,b.h)*.04;const C=COMP_REAL||{};
 const casas=["camara","senado","assembleia","governador","prefeito"].filter(k=>C[k]&&C[k].por_uf&&C[k].por_uf[uf]);
 const cor=foco!==-1?corSigla(foco):(C[casa]&&C[casa].por_uf&&C[casa].por_uf[uf]?corSigla(lider(C[casa].por_uf[uf])[0]):REGCOL[u.reg]);
 const nomeK=k=>({camara:"Câmara dos Deputados",senado:"Senado Federal",assembleia:uf==="DF"?"Câmara Legislativa":"Assembleia Legislativa",governador:"Governo do estado",prefeito:"Prefeituras"})[k];
 return{html:`<div class="ufhero"><svg class="ufhero-svg" viewBox="${b.x-pad} ${b.y-pad} ${b.w+2*pad} ${b.h+2*pad}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path id="ufHeroPath" d="${GEO.p[uf]}" fill="${cor}" stroke="var(--surface)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg><div class="ufhero-t"><div class="small muted">Divisão dos partidos</div><h1 class="h1flag">${bandeiraImg(uf,"flag flag-sm")}${u.nome}</h1><p>${foco!==-1?`${sigla(foco)} tem ${nf(((C[casa]||{}).por_uf||{})[uf]?.[foco]||0)} ${CASAS[casa].un} no estado (${CASAS[casa].curto.toLowerCase()}).`:"Cadeiras por partido no Congresso, na Assembleia, no governo do estado e nas prefeituras."}</p></div></div>
 <div class="ufrest"><div class="grid g3 casas">${casas.map(k=>{const o=C[k].por_uf[uf],T=Object.values(o).reduce((a,x)=>a+x,0);return`<div class="panel ${k===casa?"casa-on":""}"><h2>${nomeK(k)} <small>${nf(T)} ${k==="prefeito"?"prefeituras":k==="governador"?"cargo":T===1?"cadeira":"cadeiras"}</small></h2><div class="pe-hemi" data-k="${k}">${hemiciclo(Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([s,n])=>[s,n,corSigla(s)]),{w:300,h:150,dot:T<=12?11:undefined}).replace(/<title>[^<]*<\/title>/g,"")}<div class="hleg">${Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([s,n])=>`<span>${bandPart(s,12)||`<i style="background:${corSigla(s)}"></i>`}${esc(s)}<b>${n}</b></span>`).join("")}</div></div></div>`}).join("")}</div>
 <div class="panel mt"><h2>Quem representa ${esc(u.nome)}: ${esc(CASA_LISTA[casa]||"")}</h2><div id="peLista">${rload()}</div></div>
 <p class="small muted" style="margin-top:12px">Câmara e Senado: mandatos em exercício. Assembleia, governo e prefeituras: eleitos na última eleição (TSE).</p>${RSRC("Câmara dos Deputados, Senado Federal e TSE")}</div>`,
 mount(){casas.forEach(k=>{if(!PESSOAS_CASA[k]||k==="prefeito"&&(NMUN[uf]||0)>400)return;pessoasCasa(k).then(ps=>{const box=document.querySelector(`.pe-hemi[data-k="${k}"]`);if(!box)return;const l=ps.filter(p=>p.uf===uf);if(!l.length)return;
   const h=hemiPessoas(l,{w:300,h:150,ordem:Object.entries(C[k].por_uf[uf]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])});box.innerHTML=h.html;ligarHemiciclo(box,h.lista)}).catch(()=>{})});
  pessoasCasa(casa).then(ps=>{const box=$("#peLista");if(!box)return;const l=ps.filter(p=>p.uf===uf).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
   box.innerHTML=l.length?`<div class="grid g3">${l.slice(0,300).map(p=>`<${p.href?`a href="${p.href}"`:"div"} class="pcard2 ${p.href?"":"indc2"}">${p.foto?fotoR(p.foto,p.nome,52):iniFoto(p.nome,52)}<div style="min-width:0"><b>${esc(p.nome)}</b><div class="small muted">${esc(p.cargo)}</div><div style="margin-top:4px"><span class="tag sit-ex">${esc(p.sit)}</span> ${sigla(p.partido)}</div></div></${p.href?"a":"div"}>`).join("")}</div>${l.length>300?`<p class="small muted">Mostrando 300 de ${nf(l.length)}.</p>`:""}`:rvazio("Sem nomes coletados para este estado.")}).catch(e=>{const box=$("#peLista");if(box)box.innerHTML=rerro(e)})}}}

/* ---------- Candidatos e Indicações: filtros de partido com os partidos reais ---------- */
{const _p5=P.pessoas;P.pessoas=(...a)=>{const r=_p5(...a);if(!API.on)return r;return{html:r.html,mount(){r.mount&&r.mount();
 compReal().then(c=>{const sel=$("#ppt");if(!sel)return;const todos=new Set();Object.values(c||{}).forEach(k=>k&&k.partidos&&Object.keys(k.partidos).forEach(p=>{if(p&&p!=="?"&&p!=="S/PARTIDO")todos.add(p)}));if(!todos.size)return;
  const v=sel.value;sel.innerHTML=`<option value="">Todos os partidos</option>${[...todos].sort((a,b)=>a.localeCompare(b)).map(p=>`<option value="${esc(p)}">${esc(p)}${PARTIDO_NOME[p]?" — "+esc(PARTIDO_NOME[p]):""}</option>`).join("")}`;sel.value=v})}}}}

/* ---------- Início: vistos recentemente com pessoas reais ---------- */
function vistosReais(){try{return JSON.parse(localStorage.getItem("bm-vistos-r")||"[]")}catch(e){return[]}}
function cardVistoReal(p){return`<a class="rcard" href="${p.href}"><div class="rtop">${p.foto?fotoR(p.foto,p.nome,52):iniFoto(p.nome,52)}<div style="min-width:0"><b>${esc(p.nome)}</b><span>${esc(p.cargo)}</span><span>${esc(p.partido||"")}${p.uf?", "+esc(p.uf):""}</span></div></div><span class="tag sit-ex">${esc(p.sit||"Em exercício")}</span><div class="rlinks"><span>Gastos</span><span>Votações</span><span>Projetos</span></div></a>`}

{const _pl5=P.parlamentar;P.parlamentar=(id,...r)=>{const o=_pl5(id,...r);if(!API.on)return o;return{html:o.html,mount(){o.mount&&o.mount();
 apiGet("/parlamentares/"+id).then(d=>{if(!d||!d.perfil)return;const p=pessoaDe(d.perfil);try{const v=vistosReais().filter(x=>x.href!==p.href);v.unshift(p);localStorage.setItem("bm-vistos-r",JSON.stringify(v.slice(0,8)))}catch(e){}}).catch(()=>{})}}}}

/* ---------- página do estado: sem os blocos de demonstração; representantes reais ---------- */
{const _u5=P.uf;const DEMO_UF=["resumo","arrecadacao","gastos","dividas","pessoas","contratos","obras","projetos","orgaos","riscos","cidades"];
 P.uf=(id,g)=>{const r=_u5(id,g);if(!API.on)return r;const u=UF[id]||UF.SP;
 const html=r.html.replace('<button class="chip on" data-s="oficial">Dados oficiais</button>','<button class="chip on" data-s="oficial">Dados oficiais</button><button class="chip" data-s="representantes">Representantes</button>')
  .replace('<section id="s-municipios"',`<section id="s-representantes" class="ufsec"><h2 class="ufsec-h">Representantes</h2><div id="ufRep">${rload()}</div></section><section id="s-municipios"`);
 return{html,mount(){r.mount&&r.mount();
  DEMO_UF.forEach(k=>{const s=document.getElementById("s-"+k),c=document.querySelector(`#ufnav .chip[data-s="${k}"]`);if(s)s.hidden=true;if(c){c.hidden=true;c.dataset.s="oficial"}});
  document.querySelectorAll("#view .src").forEach(e=>{if(/demonstrativ/i.test(e.textContent))e.hidden=true});
  representantesUF(u.uf)}}}}
async function representantesUF(uf){const box=$("#ufRep");if(!box)return;
 try{const[cam,sen,gov,pre,al]=await Promise.all([pessoasCasa("camara"),pessoasCasa("senado"),pessoasCasa("governador").catch(()=>[]),pessoasCasa("prefeito").catch(()=>[]),pessoasCasa("assembleia").catch(()=>[])]);if(!$("#ufRep"))return;
  const daUF=l=>l.filter(p=>p.uf===uf);const nome=(a,b)=>a.nome.localeCompare(b.nome);const cd=daUF(cam).sort(nome),sd=daUF(sen),gd=daUF(gov),ad=daUF(al).sort(nome);
  const nrm=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();const cap=nrm(UF[uf].cap);
  const pd=daUF(pre).sort((a,b)=>(nrm(b.cargo).endsWith(" "+cap)?1:0)-(nrm(a.cargo).endsWith(" "+cap)?1:0)||a.cargo.localeCompare(b.cargo));
  const card=p=>`<${p.href?`a href="${p.href}"`:"div"} class="xcard">${p.foto?fotoR(p.foto,p.nome,40):iniFoto(p.nome,40)}<span><b>${esc(p.nome)}</b><small>${esc(p.cargo)}</small></span>${sigla(p.partido)}</${p.href?"a":"div"}>`;
  const mk=l=>l.length?hemiPessoas(l,{w:440,h:225}):null;
  const BANC=[["c","Deputados federais",cd,`${cd.length} na Câmara dos Deputados`],["a",uf==="DF"?"Deputados distritais":"Deputados estaduais",ad,`${ad.length} na ${uf==="DF"?"Câmara Legislativa":"Assembleia Legislativa"}`],
   ["p","Prefeitos",pd,`${nf(pd.length)} prefeituras${pd[0]&&nrm(pd[0].cargo).endsWith(" "+cap)?"; o da capital está entre elas":""}`]];
  const H={};BANC.forEach(b=>H[b[0]]=mk(b[2]));
  const gov1=gd[0];
  box.innerHTML=`<div class="hier">
   <div class="hier-topo">
    <div class="hier-gov">${gov1?gd.map(p=>`<${p.href?`a href="${p.href}"`:"div"} class="xcard xcard-gov">${p.foto?fotoR(p.foto,p.nome,40):iniFoto(p.nome,40)}<span><b>${esc(p.nome)}</b><small>Governador${p.sit?" · "+esc(p.sit):""}</small></span>${sigla(p.partido)}</${p.href?"a":"div"}>`).join(""):rvazio("Governador ainda não coletado.")}</div>
   </div>
    <div class="hier-sen"><div class="small muted" style="margin:0 0 6px;text-align:center">Senadores · ${sd.length} no Senado Federal</div>${sd.length?`<div class="xgrid xgrid3">${sd.map(card).join("")}</div>`:rvazio("Sem dados.")}</div>
   </div>
   <div class="hier-n"><div class="hier-h"><h3>Bancada de representantes</h3><p class="small muted">Escolha qual bancada ver</p></div>
    <div class="seg" id="ufRepSel">${BANC.map((b,i)=>`<button type="button" data-b="${b[0]}" class="${i?"":"on"}">${b[1]}</button>`).join("")}</div>
    <div class="hier-c"><div id="ufRepH"></div></div></div>
  </div>${dicaHemi()}${RSRC("TSE (governador, prefeitos e deputados estaduais eleitos), Câmara dos Deputados e Senado Federal")}`;
  const mostra=k=>{const b=BANC.find(x=>x[0]===k),h=H[k];document.querySelectorAll("#ufRepSel button").forEach(x=>x.classList.toggle("on",x.dataset.b===k));
   XF("#ufRepH").innerHTML=`<h4 class="hier-sub" style="margin-top:0">${b[1]} <small class="muted">${b[3]}</small></h4>${h?`<div id="ufRepHm">${h.html}</div><div class="rep-ver"><button type="button" class="btn" id="ufRepBtn" aria-expanded="false">Ver ${b[1].toLowerCase()} (${nf(b[2].length)})</button></div><div id="ufRepL" hidden><input id="ufRepLq" placeholder="Buscar pelo nome, cidade ou partido" autocomplete="off" class="hier-busca"><div class="xgrid" id="ufRepLg"></div><div id="ufRepLm"></div></div>`:rvazio(k==="p"?"Prefeitos ainda não coletados.":"Sem dados.")}`;
   setTimeout(()=>{if(!h||!$("#ufRepHm"))return;ligarHemiciclo($("#ufRepHm"),h.lista);
    let mostraN=24;const arr=b[2];const des=()=>{const q=nrm($("#ufRepLq").value.trim());const l=arr.filter(p=>!q||nrm(p.nome+" "+p.cargo+" "+p.partido).includes(q));
     $("#ufRepLg").innerHTML=l.slice(0,mostraN).map(card).join("")||rvazio("Ninguém com esse nome.");
     $("#ufRepLm").innerHTML=l.length>mostraN?`<button class="btn" type="button" style="margin-top:10px">Ver mais (${nf(l.length-mostraN)})</button>`:"";const m=$("#ufRepLm button");if(m)m.onclick=()=>{mostraN+=48;des()}};
    $("#ufRepBtn").onclick=e=>{const L=$("#ufRepL"),abre=L.hidden;L.hidden=!abre;e.currentTarget.setAttribute("aria-expanded",abre);e.currentTarget.textContent=(abre?"Esconder a lista de ":"Ver ")+b[1].toLowerCase()+(abre?"":` (${nf(arr.length)})`);if(abre){mostraN=24;des();surgeSuave(L)}};
    $("#ufRepLq").oninput=debounce(()=>{mostraN=24;des()},150)},30)};
  document.querySelectorAll("#ufRepSel button").forEach(x=>x.onclick=()=>mostra(x.dataset.b));mostra("c")}
 catch(e){box.innerHTML=rerro(e)}}

/* ---------- demonstração fora quando há dados oficiais; busca só com dados oficiais ---------- */
recolherDemo=function(){const v=$("#view");if(!v)return;const ph=[...v.children].find(e=>e.classList.contains("ph"));if(!ph||ph.dataset.sd)return;
 let n=ph.nextElementSibling;const fora=[];while(n){fora.push(n);n=n.nextElementSibling}fora.forEach(e=>e.remove());v.prepend(ph);ph.dataset.sd="1";ph.querySelectorAll(".demo").forEach(e=>e.remove());
 v.querySelectorAll("p.small.muted").forEach(p=>{if(/painel de demonstração/.test(p.textContent))p.remove()});v.classList.remove("sd")};
{renderSearch=function(q){if(!API.on){$("#sRes").innerHTML=`<p class="muted" style="padding:12px 10px">Busca indisponível: os dados ainda não carregaram.</p>`;return}
 if(!q.trim()){$("#sRes").innerHTML=`<div class="sgroup">Sugestões</div>${["São Paulo","Saúde","Educação","Bahia","Reforma tributária"].map(s=>`<a class="sitem" href="#" data-sq="${s}">${s}<small>buscar</small></a>`).join("")}`;
  document.querySelectorAll("[data-sq]").forEach(a=>a.onclick=e=>{e.preventDefault();$("#sInput").value=a.dataset.sq;renderSearch(a.dataset.sq)});return}
 const ufs=UFS.filter(u=>{const n=t=>t.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();return n(u.nome).includes(n(q))||n(u.cap).includes(n(q))||u.uf.toLowerCase()===q.trim().toLowerCase()});
 $("#sRes").innerHTML=(ufs.length?`<div class="sgroup">Estados</div>${ufs.slice(0,5).map(u=>`<a class="sitem" href="#/uf/${u.uf}">${u.nome}<small>Capital ${u.cap}</small></a>`).join("")}`:"")+`<div id="sOfic">${q.trim().length>=2?rload("Buscando nos dados oficiais…"):""}</div>`;
 document.querySelectorAll("#sRes a[href^='#/']").forEach(a=>a.onclick=()=>closeSearch());
 if(q.trim().length<2)return;const n=++buscaSeq;
 setTimeout(()=>{if(n!==buscaSeq)return;apiGet("/busca"+qs({q:q.trim(),limite:5}),{timeout:6000}).then(r=>{if(n!==buscaSeq||!$("#sOfic"))return;const g=Object.entries(r.resultados||{});
  $("#sOfic").innerHTML=g.length?g.map(([t,it])=>`<div class="sgroup">${BLINK[t]?BLINK[t][0]:t}</div>${it.map(i=>`<a class="sitem" href="${BLINK[t]?BLINK[t][1](i):"#"}">${esc(i.titulo||"")}<small>${esc(String(i.subtitulo||"").slice(0,90))}</small></a>`).join("")}`).join(""):`<p class="muted" style="padding:12px 10px">Nada encontrado para “${esc(q)}”.</p>`;
  $("#sOfic").querySelectorAll("a.sitem").forEach(a=>a.addEventListener("click",()=>closeSearch()))}).catch(e=>{if($("#sOfic"))$("#sOfic").innerHTML=`<p class="muted" style="padding:12px 10px">Busca indisponível: ${esc(e.message||e)}</p>`})},250)}}

/* ---------- Eleições: o mapa do país primeiro; clicar num estado aproxima e mostra só os candidatos de lá ---------- */
/* cor do partido para mapas de votação: nunca preto, branco ou cinza (troca por uma cor da paleta) */
function corPart(p){let c=bandDe(p)?corSigla(p):"#888888";const n=parseInt(c.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);
 if(mx<70||mn>215||mx-mn<28)c=ELCOR[hs(String(p||"?"))%ELCOR.length];return c}
// cor viva do partido (a da logo); abaixo de 60% dos votos fica só um pouco mais clara, nunca em tom pastel
const corVoto=(cor,p)=>p>=60||!/^#[0-9a-f]{6}$/i.test(cor)?cor:misturaBranco(cor,Math.min(.15,(60-p)/40*.15));
const ELCOR=["#4F86C6","#EB492B","#45A27C","#E2A93B","#8E6CC2","#3FA9B8","#D3678F","#8C9A52"];
const MAJ=["PRESIDENTE","GOVERNADOR","SENADOR","PREFEITO"];
const ELCAND={};
/* candidatos eleitos e mais votados: foto, nome, votos e partido em cartões compactos (igual às outras listas) */
function elCands(L,cargo){if(!L||!L.length)return rvazio("Nenhum candidato nesta eleição.");
 return `<div class="fl-box"><div class="el-lista">${L.map((c,i)=>{const sq=c.sq_candidato;const dest=sq?"#/candidato/"+sq:"#";const pc=c.percentual!=null?Number(c.percentual).toLocaleString("pt-BR")+"%":"";
  return `<a class="el-c${i>=10?" fl-x":""}"${i>=10?" hidden":""} href="${dest}">${sq?fotoR("tse:"+sq,c.nome,46):avIni(c.nome)}<span class="el-n">${esc(tit(c.nome))}${c.numero?` <small class="muted" style="font-weight:500">${esc(c.numero)}</small>`:""}</span><span class="el-v">${nf(c.votos)}</span><span class="el-s">${sigla(c.partido)}${pc?" · "+pc:""}${cargo==="PREFEITO"&&c.unidade?" · "+esc(tit(c.unidade)):""}${c.situacao?" · "+esc(tit(c.situacao)):""}</span></a>`}).join("")}</div>${L.length>10?`<button type="button" class="btn fl-mais">Ver todos (${L.length})</button>`:""}</div>`}
const lcand=(c,ano,cargo)=>{if(!c||!c.sq_candidato)return esc(tit((c&&c.nome)||""));ELCAND[c.sq_candidato]={...c,ano:c.ano||ano,cargo:c.cargo||cargo};return`<a class="clk" href="#/candidato/${encodeURIComponent(c.sq_candidato)}">${esc(tit(c.nome))}</a>`};
const ELN={PRESIDENTE:"Presidente",GOVERNADOR:"Governador",SENADOR:"Senador","DEPUTADO FEDERAL":"Deputado federal","DEPUTADO ESTADUAL":"Deputado estadual","DEPUTADO DISTRITAL":"Deputado distrital",PREFEITO:"Prefeito",VEREADOR:"Vereador"};
const pctN=v=>(v||0).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1})+"%";
/* resumo por estado: rota própria; se a cópia dos dados ainda não a tiver, monta com o resultado de cada estado */
async function estadosEleicao(ano,cargo,turno){try{return await apiGet(`/eleicoes/${ano}/estados`+qs({cargo,turno}))}catch(e){
 const res=await Promise.all(UFS.map(u=>apiGet(`/eleicoes/${ano}/${u.uf}`+qs({cargo,turno})).then(d=>[u.uf,d]).catch(()=>null)));const est={};
 res.filter(Boolean).forEach(([uf,d])=>{const T=d.votos_validos_nominais||1;est[uf]={votos_validos_nominais:T,candidatos:d.mais_votados.slice(0,8).map(c=>({...c,eleito:/^ELEITO/.test(c.situacao||"")})),
  partidos:Object.entries(d.por_partido).map(([p,o])=>({partido:p,votos:o.votos,eleitos:o.eleitos,percentual:o.percentual})).sort((a,b)=>b.votos-a.votos).slice(0,8),eleitos:(d.eleitos_total??d.eleitos.length)}});
 if(!Object.keys(est).length)throw e;const soma={};Object.values(est).forEach(s=>s.partidos.forEach(p=>{const a=soma[p.partido]=soma[p.partido]||{partido:p.partido,votos:0,eleitos:0};a.votos+=p.votos;a.eleitos+=p.eleitos}));
 const T=Object.values(est).reduce((a,s)=>a+s.votos_validos_nominais,0);
 return{ano,cargo,turno,brasil:{votos_validos_nominais:T,candidatos:[],partidos:Object.values(soma).sort((a,b)=>b.votos-a.votos).slice(0,12).map(p=>({...p,percentual:Math.round(p.votos/T*1e4)/100})),eleitos:Object.values(est).reduce((a,s)=>a+s.eleitos,0)},estados:est}}}
async function cargosEleicao(ano){try{const c=await apiGet(`/eleicoes/${ano}/cargos`);if(c.length)return c}catch(e){}
 const l=await Promise.all(["BR","SP","DF"].map(u=>apiGet(`/eleicoes/${ano}/${u}/cargos`).catch(()=>[])));const s=new Set(l.flat());return Object.keys(ELN).filter(c=>s.has(c))}

P.eleicoes=(...a)=>{if(!API.on)return _eleicoes(...a);let f={ano:null,cargo:null,turno:"f",modo:"cand",mapa:"venc",cand:""},dados=null,cores={},anos=[],TN={};
/* turno "f" = resultado final: em cada lugar vale o último turno que houve (TN[uf] = 1 ou 2) */
const tn=uf=>f.turno==="f"?(TN[uf||"BR"]||1):f.turno,rotT=()=>f.turno==="f"?`resultado de ${f.ano}`:`${f.turno}º turno de ${f.ano}`,temT2=()=>["PRESIDENTE","GOVERNADOR","PREFEITO"].includes(f.cargo);
return{html:`<div class="ph"><div><h1>Eleições</h1><p>Quem ganhou, em cada estado e em cada cidade. Toque em um estado para ver os candidatos de lá.</p></div></div>
<div class="panel" id="elcard"><div id="elmain" class="zmain"><div class="el-ctl"><div class="segj-w"><span class="segj-l">Ano</span><div class="seg segj" id="elanos"></div></div><div class="segj-w"><span class="segj-l">Cargo</span><div class="seg segj" id="elcargos"></div></div><div class="segj-w" id="elturnosW"><span class="segj-l">Resultado</span><div class="seg segj" id="elturnos"><button data-t="f" class="on">Final</button><button data-t="1">1º turno</button><button data-t="2">2º turno</button></div></div></div>
<div class="el-ctl" id="elmodos" style="margin-top:10px"></div>
<div class="hd" style="margin-top:12px"><div><h2 id="elT">Carregando…</h2><p id="elSub"></p></div></div>
<div class="mapwrap mapbig"><div id="elmap">${rload()}</div><div class="zside" id="elside"></div></div><div id="elreg" class="elreg"></div></div><div id="elstate" style="display:none"></div></div>
<div class="panel mt" id="elbr"></div>${RSRC("Tribunal Superior Eleitoral (votação nominal por município e zona)")}`,
mount(){const ELZ={card:"#elcard",main:"#elmain",holder:"#elstate",map:"#elmap",back:"‹ Voltar ao mapa do Brasil",render:uf=>estadoEleicao(uf)};
 /* mapa do estado com as cidades: os dados vêm ANTES do voo, o estado voa já dividido e colorido e pousa no mesmo desenho */
 let ELMUN=null,munOcup=false;
 const munChave=uf=>`${f.ano}|${f.cargo}|${tn(uf)}|${uf}`;
 const munEstado=uf=>{if(!ELMUN||ELMUN.k!==munChave(uf))return null;const b=geoBBox(uf),pad=Math.max(b.w,b.h)*.04,{m,v}=ELMUN;
  const por={},cont={};v.forEach(x=>{if(x.codigo_ibge)por[x.codigo_ibge]=x;const p=x.vencedor&&x.vencedor.partido;if(p)cont[p]=(cont[p]||0)+1});
  const paths=m.ms.map(c=>{const x=por[c.codigo],p=x&&x.vencedor&&x.vencedor.partido,cr=p?corVoto(corPart(p),x.vencedor.percentual):"#E3E7ED";
   return`<path d="${c.d}" fill="${cr}" data-c="${c.codigo}"><title>${esc(x?x.municipio+": "+tit(x.vencedor.nome)+" ("+p+") "+pctN(x.vencedor.percentual):"Sem dados")}</title></path>`}).join("");
  const W=b.w+2*pad,H=b.h+2*pad;
  return{por,
   svg:`<svg class="ufhero-svg mun" viewBox="${b.x-pad} ${b.y-pad} ${W} ${H}" style="aspect-ratio:${W.toFixed(3)}/${H.toFixed(3)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Quem venceu em cada município"><g class="uf-mun" transform="${m.t}">${paths}</g><path id="ufHeroPath" d="${GEO.p[uf]}" fill="none" stroke="var(--surface)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`,
   sob:`<div class="panel mun-sob"><h2>Quem venceu em cada município</h2><div class="hleg" style="justify-content:flex-start">${Object.entries(cont).sort((a,b)=>b[1]-a[1]).map(([p,n])=>`<span><i style="background:${corPart(p)};width:10px;height:10px;border-radius:50%;display:inline-block"></i>${bandPart(p,12)}${esc(p)}<b>${nf(n)}</b></span>`).join("")}</div><div class="mun-busca"><input id="munQ" class="mun-q" type="search" placeholder="Pesquisar cidade pelo nome" autocomplete="off" aria-label="Pesquisar cidade"><div id="munRes" class="mun-res"></div></div><div class="mun-info" id="elmunInfo">Toque em uma cidade no mapa ou pesquise o nome para ver os votos.</div><p class="small muted" style="margin:6px 0 0">Cor do partido de quem venceu (a mesma da logo); um pouco mais clara quando ficou abaixo de 60% dos votos. Fonte: TSE e malhas do IBGE.</p></div>`}};
 const ligaMun=MU=>{const svg=document.querySelector("#elstate .ufhero-svg.mun"),dv=$("#elmunInfo");if(!svg||!dv)return;const cds=(dados&&dados.brasil&&dados.brasil.candidatos)||[];
  /* pesquisa de cidade: mostra as cidades que batem com o nome e abre a escolhida como se fosse tocada no mapa */
  const q=$("#munQ"),res=$("#munRes");
  if(q&&res){const nm=t=>String(t||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
   const todas=Object.entries(MU.por).map(([c,x])=>({c,n:x.municipio||"",k:nm(x.municipio)}));
   const abre=c=>{const pa=svg.querySelector(`path[data-c="${c}"]`);if(pa)pa.dispatchEvent(new MouseEvent("click",{bubbles:true}));res.innerHTML="";q.value="";};
   q.addEventListener("input",()=>{const t=nm(q.value.trim());if(t.length<2){res.innerHTML="";return}
    const r=todas.filter(x=>x.k.includes(t)).sort((a,b)=>a.k.indexOf(t)-b.k.indexOf(t)||a.n.localeCompare(b.n,"pt-BR")).slice(0,8);
    res.innerHTML=r.length?r.map(x=>`<button type="button" class="mun-r" data-c="${esc(x.c)}">${esc(tit(x.n))}</button>`).join(""):'<p class="small muted" style="margin:6px 0 0">Nenhuma cidade com esse nome neste estado.</p>'});
   res.addEventListener("click",e=>{const b=e.target.closest("button[data-c]");if(b)abre(b.dataset.c)});
   q.addEventListener("keydown",e=>{if(e.key==="Enter"){const b=res.querySelector("button[data-c]");if(b)abre(b.dataset.c)}});
  }
  const achar=sq=>cds.find(x=>x.sq_candidato===sq)||{};
  svg.addEventListener("click",e=>{const p=e.target.closest("path[data-c]"),x=p&&MU.por[p.dataset.c];if(!x)return;
   svg.querySelectorAll("path.on").forEach(q=>q.classList.remove("on"));p.classList.add("on");p.parentNode.appendChild(p);
   const lin=(c,pct)=>{const part=c.partido||achar(c.sq_candidato).partido||"",nome=c.nome||achar(c.sq_candidato).nome||"";
    return`<div class="ht-bar"><span>${esc(tit(nome))} <small>${esc(part)}</small></span><b>${nf(Math.round((x.total||0)*pct/100))} · ${pctN(pct)}</b><i style="width:${Math.min(100,pct)}%;background:${corPart(part)}"></i></div>`};
   dv.innerHTML=`<b>${esc(x.municipio)}</b> <span class="muted">${nf(x.total)} votos válidos</span>${lin(x.vencedor,x.vencedor.percentual)}${x.segundo?lin(x.segundo,x.segundo.percentual):""}`;
   const r=dv.getBoundingClientRect();if(r.top>innerHeight-90||r.bottom<70)dv.scrollIntoView({block:"nearest",behavior:"smooth"})})};
 const zoomEl=async(u,el)=>{if(!dados||!dados.estados[u]||munOcup)return;
  if(MAJ.includes(f.cargo)&&!(ELMUN&&ELMUN.k===munChave(u))){munOcup=true;document.body.classList.add("mun-busca");
   try{const r=await Promise.race([Promise.all([malhaUF(u),apiGet(`/eleicoes/${f.ano}/${u}/mapa`+qs({cargo:f.cargo,turno:tn(u)}))]),new Promise((_,rej)=>setTimeout(()=>rej(new Error("demorou")),4000))]);
    if(r[0]&&r[0].ms&&r[0].ms.length&&Array.isArray(r[1])&&r[1].length)ELMUN={k:munChave(u),m:r[0],v:r[1]}}catch(e){}
   finally{munOcup=false;document.body.classList.remove("mun-busca")}}
  if(!$("#elmap"))return;
  if(!el||!el.isConnected)el=$(`#elmap path.st[data-uf="${u}"]`)||$(`#elmap path[data-uf="${u}"]`);
  inlineZoomIn(ELZ,u,el)};
 const chave=()=>f.modo==="cand";
 const corDe=k=>cores[k]||"#B9C0CA";
 const forte=corVoto;
 const venc=s=>s?(chave()?(s.candidatos[0]?[s.candidatos[0].sq_candidato,s.candidatos[0].percentual,s.candidatos[0]]:null):MAJ.includes(f.cargo)&&s.candidatos&&s.candidatos[0]?[s.candidatos[0].partido,s.candidatos[0].percentual,s.candidatos[0]]:(s.partidos[0]?[s.partidos[0].partido,s.partidos[0].percentual,s.partidos[0]]:null)):null;
 const nomeK=x=>chave()?`${lcand(x,f.ano,f.cargo)} <small>${bandPart(x.partido,10)} ${esc(x.partido||"")}</small>`:`${sigla(x.partido)}`;
 const desenhar=()=>{const d=dados;if(!d||!$("#elmap"))return;const br=d.brasil;
  // modo: presidente compara candidatos; os demais cargos comparam partidos (cada estado tem seus candidatos)
  const lista=chave()?br.candidatos:br.partidos;cores={};
  if(chave()){const usadas=new Set();lista.forEach((x,i)=>{let c=corPart(x.partido);if(usadas.has(c))c=ELCOR.find(e=>!usadas.has(e))||ELCOR[i%ELCOR.length];usadas.add(c);cores[x.sq_candidato]=c})}
  else{const todos=new Set(lista.map(x=>x.partido));Object.values(d.estados).forEach(s=>{s.partidos.forEach(x=>todos.add(x.partido));(s.candidatos||[]).forEach(x=>todos.add(x.partido))});todos.forEach(p=>cores[p]=corPart(p))}
  $("#elT").textContent=`${ELN[f.cargo]||tit(f.cargo)} · ${rotT()}`;
  const seg=br.candidatos.filter(c=>/2º TURNO/.test(c.situacao||"")),p1=br.candidatos[0],p2=br.candidatos[1],ganhou=p1&&(/^ELEITO/.test(p1.situacao||"")||tn()===2);
  $("#elSub").classList.add("frase");
  $("#elSub").innerHTML=chave()?(ganhou?`<b>${esc(tit(p1.nome))}</b> (${esc(p1.partido||"")}) venceu${tn()===1?" já no 1º turno":""} com <b>${pctN(p1.percentual)}</b> dos votos válidos${p2?`; ${esc(tit(p2.nome))} (${esc(p2.partido||"")}) teve ${pctN(p2.percentual)}`:""}.`
    :seg.length>1?`Ninguém passou de 50%: <b>${seg.map(c=>esc(tit(c.nome))).join("</b> e <b>")}</b> foram ao 2º turno.`:`${nf(br.votos_validos_nominais)} votos válidos.`)
   :f.cargo==="GOVERNADOR"&&f.turno==="f"?(n2=>`O mapa mostra quem venceu em cada estado, na cor do partido.${n2?` Em <b>${n2} estados</b> a decisão foi no 2º turno.`:""}`)(Object.values(TN).filter(x=>x===2).length)
   :`${MAJ.includes(f.cargo)?"O mapa mostra quem venceu em cada estado, na cor do partido.":"O mapa mostra o partido mais votado em cada estado."} ${br.eleitos?`<b>${nf(br.eleitos)}</b> eleitos no país.`:""}`;
  // modos do mapa (candidatos): quem venceu, % de um candidato ou diferença entre os 2 primeiros; cada estado com cor própria
  const cands=br.candidatos||[],temModos=chave()&&cands.length>=2,mBox=$("#elmodos");if(!temModos)f.mapa="venc";
  const A=cands[0],B=cands[1],selC=f.cand&&cands.some(c=>c.sq_candidato===f.cand)?f.cand:(A&&A.sq_candidato);
  if(mBox){mBox.innerHTML=temModos?`<div class="segj-w"><span class="segj-l">Mostrar</span><div class="seg segj" id="elmodo">${[["venc","Quem venceu"],["pct","% de um candidato"],["dif","Diferença entre os 2 primeiros"]].map(([k,t])=>`<button data-m="${k}" class="${f.mapa===k?"on":""}">${t}</button>`).join("")}</div></div>${f.mapa==="pct"?`<div class="segj-w"><span class="segj-l">Candidato</span><div class="seg segj" id="elcand">${cands.slice(0,6).map(c=>`<button data-sq="${esc(c.sq_candidato)}" class="${selC===c.sq_candidato?"on":""}">${esc(tit(c.nome))}</button>`).join("")}</div></div>`:""}`:"";
   mBox.querySelectorAll("#elmodo button").forEach(b=>b.onclick=()=>{f.mapa=b.dataset.m;desenhar()});mBox.querySelectorAll("#elcand button").forEach(b=>b.onclick=()=>{f.cand=b.dataset.sq;desenhar()})}
  const pctDe=(s,sq)=>{const x=s&&(s.candidatos||[]).find(c=>c.sq_candidato===sq);return x?x.percentual:null};let fillEl,legEl="";
  if(f.mapa==="pct"){const cor=corDe(selC),vs=UFS.map(u=>pctDe(d.estados[u.uf],selC)).filter(v=>v!=null),mn=Math.floor(Math.min(...vs)),mx=Math.ceil(Math.max(...vs));
   const tons=[.82,.62,.42,.22,0].map(t=>misturaBranco(cor,t)),cl=v=>tons[Math.min(4,Math.floor((v-mn)/(mx-mn+1e-9)*5))];
   fillEl=u=>{const v=pctDe(d.estados[u.uf],selC);return v==null?"var(--mapa-vazio)":cl(v)};
   legEl=`<div class="legend leg-faixas"><b>${esc(tit((cands.find(c=>c.sq_candidato===selC)||{}).nome||""))}</b>${tons.map((c,k)=>`<span><i style="background:${c}"></i>${pctN(mn+(mx-mn)*k/5)} a ${pctN(mn+(mx-mn)*(k+1)/5)}</span>`).join("")}</div>`}
  else if(f.mapa==="dif"){const cA=corDe(A.sq_candidato),cB=corDe(B.sq_candidato),NEU="#E4E7EC";
   const cl=dv=>{const a=Math.abs(dv);return a<2?NEU:misturaBranco(dv>0?cA:cB,a<10?.62:a<20?.35:0)};
   fillEl=u=>{const s=d.estados[u.uf],a=pctDe(s,A.sq_candidato),b=pctDe(s,B.sq_candidato);return a==null||b==null?"var(--mapa-vazio)":cl(a-b)};
   const nA=esc(tit(A.nome)),nB=esc(tit(B.nome)),sw=(c,t)=>`<span><i style="background:${c}"></i>${t}</span>`;
   legEl=`<div class="legend leg-faixas">${sw(cB,nB+": 20 pontos ou mais")}${sw(misturaBranco(cB,.25),"10 a 20")}${sw(misturaBranco(cB,.48),"2 a 10")}${sw(NEU,"empate (menos de 2)")}${sw(misturaBranco(cA,.48),"2 a 10")}${sw(misturaBranco(cA,.25),"10 a 20")}${sw(cA,nA+": 20 pontos ou mais")}</div>`}
  else fillEl=u=>{const v=venc(d.estados[u.uf]);return v?forte(corDe(v[0]),v[1]):"var(--mapa-vazio)"};
  XF("#elmap").innerHTML=brMap(null,null,null,{fillFn:fillEl,legend:false})+legEl;
  if(chave()&&f.cargo==="PRESIDENTE"&&f.ano>=2018){const em=$("#elmap");if(em&&!f._visto){f._visto=1;em.classList.add("mun-espera");clearTimeout(em._me);em._me=setTimeout(()=>em.classList.remove("mun-espera"),15000)}
   camadaMunPais({f,turno:tn(),corDe,forte,cands,modo:f.mapa==="venc"?"venc":"outro",onZoom:(u,el)=>zoomEl(u,el)}).catch(()=>{}).finally(()=>{const e2=$("#elmap");if(e2)e2.classList.remove("mun-espera")})}
  bindMap($("#elmap"),null,null,(u,el)=>zoomEl(u,el));
  // dica ao passar o mouse em cada estado
  const tip=dicaFlutuante();$("#elmap").querySelectorAll("path[data-uf]").forEach(p=>{const t=p.querySelector("title");if(t)t.remove();
   p.addEventListener("mouseenter",e=>{if(!ehMouse())return;const s=d.estados[p.dataset.uf];fecharDica();V5.fechar=()=>tip.classList.remove("on");
    tip.innerHTML=`<div class="ht-top">${bandeiraImg(p.dataset.uf,"flag")}<div><b>${esc(UF[p.dataset.uf].nome)}</b><span>${s?nf(s.votos_validos_nominais)+" votos válidos":"Sem resultados"}</span></div></div>${s?(chave()||(s.candidatos||[]).length?(s.candidatos||[]):s.partidos).slice(0,5).map(x=>`<div class="ht-bar"><span>${x.nome?`${esc(tit(x.nome))} <small>${bandPart(x.partido,10)} ${esc(x.partido||"")}</small>`:nomeK(x)}</span><b>${pctN(x.percentual)}</b><i style="width:${Math.min(100,x.percentual*(chave()||MAJ.includes(f.cargo)?1:4))}%;background:${corDe(chave()?x.sq_candidato:x.partido)}"></i></div>`).join(""):""}<em>Clique para ver o estado</em>`;tip.classList.add("on");posDica(tip,e.clientX,e.clientY)});
   p.addEventListener("mousemove",e=>{if(tip.classList.contains("on"))posDica(tip,e.clientX,e.clientY)});p.addEventListener("mouseleave",()=>tip.classList.remove("on"))});
  // lado: resultado do país
  if(!chave()&&MAJ.includes(f.cargo)){const linhas=UFS.filter(u=>d.estados[u.uf]&&(d.estados[u.uf].candidatos||[])[0]).map(u=>({uf:u.uf,c:d.estados[u.uf].candidatos[0]})).sort((a,b)=>UF[a.uf].nome.localeCompare(UF[b.uf].nome));
   XF("#elside").innerHTML=`<div class="small muted" style="margin-bottom:8px">${f.cargo==="PREFEITO"?"Mais votado em cada estado (soma das cidades)":"Mais votado em cada estado"}</div><div class="el-venc">${linhas.map(r=>`<div class="elrow"><i style="background:${forte(corDe(r.c.partido),r.c.percentual)}"></i><span><small class="muted">${r.uf}</small> ${lcand({...r.c,uf:r.uf},f.ano,f.cargo)} <small>${bandPart(r.c.partido,10)} ${esc(r.c.partido||"")}</small>${/^ELEITO/.test(r.c.situacao||"")?' <em class="tag sit-ex">eleito</em>':/2º TURNO/.test(r.c.situacao||"")?' <em class="tag">2º turno</em>':""}</span><b>${pctN(r.c.percentual)}</b></div>`).join("")}</div><p class="small muted" style="margin:10px 0 0">Cor do partido de quem venceu (a mesma da logo); um pouco mais clara quando ficou abaixo de 60% dos votos.</p>`}
  else XF("#elside").innerHTML=`<div class="small muted" style="margin-bottom:8px">Brasil${chave()?"":" · votos por partido"}</div>${lista.slice(0,8).map(x=>{const k=chave()?x.sq_candidato:x.partido;return`<div class="elrow"><i style="background:${corDe(k)}"></i><span>${nomeK(x)}${x.eleito||/^ELEITO/.test(x.situacao||"")?' <em class="tag sit-ex">eleito</em>':/2º TURNO/.test(x.situacao||"")?' <em class="tag">2º turno</em>':""}</span><b>${pctN(x.percentual)}</b><div class="bar"><i style="width:${Math.min(100,x.percentual)}%;background:${corDe(k)}"></i></div></div>`}).join("")}
   <p class="small muted" style="margin:10px 0 0">${f.mapa==="pct"?"Quanto mais forte a cor, maior o percentual do candidato no estado.":f.mapa==="dif"?"Cada estado na cor de quem ficou na frente entre os dois primeiros; quanto mais forte, maior a diferença em pontos percentuais.":"Cor do partido de quem venceu (a mesma da logo); um pouco mais clara quando ficou abaixo de 60% dos votos."}${!chave()&&!MAJ.includes(f.cargo)?" Toque em um estado para ver os nomes dos candidatos eleitos.":""}</p>`;
  // regiões
  const regs=Object.keys(REG).map(r=>{const us=UFS.filter(u=>u.reg===r&&d.estados[u.uf]);const soma={};let T=0;us.forEach(u=>{const s=d.estados[u.uf];T+=s.votos_validos_nominais;(chave()?s.candidatos:s.partidos).forEach(x=>{const k=chave()?x.sq_candidato:x.partido;const a=soma[k]=soma[k]||{x,votos:0};a.votos+=x.votos})});
   const top=Object.entries(soma).sort((a,b)=>b[1].votos-a[1].votos).slice(0,3);return{r,T,top,ganhou:us.filter(u=>{const v=venc(d.estados[u.uf]);return v&&top[0]&&v[0]===top[0][0]}).length,n:us.length}}).filter(x=>x.T);
  XF("#elreg").innerHTML=`<h3 class="rh3" style="margin-top:16px">Por região</h3><div class="grid g5 elregs">${regs.map(g=>`<div class="elregc"><b>${REG[g.r]}</b>${g.top.map(([k,o])=>`<div class="elrow sm"><i style="background:${corDe(k)}"></i><span>${nomeK(o.x)}</span><b>${pctN(o.votos/g.T*100)}</b></div>`).join("")}<small class="muted">${chave()?`venceu em ${g.ganhou} de ${g.n} estados`:`mais votado em ${g.ganhou} de ${g.n} estados`}</small></div>`).join("")}</div>`;
  // abaixo do mapa: tabela do país
  XF("#elbr").innerHTML=chave()?`<h2>Resultado no país <small>${ELN[f.cargo]} · ${rotT()}</small></h2>${elCands(br.candidatos,f.cargo)}`
   :(MAJ.includes(f.cargo)&&f.cargo!=="PREFEITO"?`<h2>${f.cargo==="SENADOR"?"Senadores mais votados":"Governadores mais votados"} em cada estado <small>${rotT()}</small></h2>${table([["Estado",r=>`<a href="#/uf/${r.uf}">${esc(UF[r.uf].nome)}</a>`],["Candidato",r=>`<b style="font-weight:600">${lcand({...r.c,uf:r.uf},f.ano,f.cargo)}</b>`],["Partido",r=>sigla(r.c.partido)],["Votos",r=>`${nf(r.c.votos)} <span class="small muted">${pctN(r.c.percentual)}</span>`,"n"]],UFS.filter(u=>d.estados[u.uf]&&d.estados[u.uf].candidatos&&d.estados[u.uf].candidatos[0]).map(u=>({uf:u.uf,c:d.estados[u.uf].candidatos[0]})))}<p class="small muted">Toque no nome para abrir o perfil. Em cada estado, os nomes de todos os candidatos aparecem ao tocar no mapa.</p><div style="height:22px"></div>`:"")+`<h2>Votos por partido no país <small>${ELN[f.cargo]} · ${f.turno==="f"&&f.cargo==="GOVERNADOR"?"votos do 1º turno e eleitos nos dois turnos de ":""}${f.ano}</small></h2>${table([["Partido",x=>`${sigla(x.partido)} <span class="small muted">${esc(PARTIDO_NOME[x.partido]||"")}</span>`],["Votos",x=>`${nf(x.votos)} <span class="small muted">${pctN(x.percentual)}</span>`,"n"],["Eleitos",x=>nf(x.eleitos||0),"n"]],br.partidos)}<p class="small muted">Votos nominais nos candidatos de cada partido, somados nos estados.</p>`};
 /* resultado final: presidente = 2º turno, se houve; governador = em cada estado, o turno que decidiu */
 const resultado=async()=>{if(f.turno!=="f"||!temT2()||f.cargo==="PREFEITO")return estadosEleicao(f.ano,f.cargo,tn());
  const[um,dois]=await Promise.all([estadosEleicao(f.ano,f.cargo,1),estadosEleicao(f.ano,f.cargo,2).catch(e=>{if(e.status===404||/faz parte da cópia/.test(e.message||""))return null;throw e})]);
  if(!dois)return um;if(f.cargo==="PRESIDENTE"){TN={BR:2};UFS.forEach(u=>TN[u.uf]=2);return dois}
  const est={...um.estados};Object.entries(dois.estados).forEach(([uf,s])=>{est[uf]=s;TN[uf]=2});
  const mais={};dois.brasil.partidos.forEach(p=>mais[p.partido]=p.eleitos||0);
  return{...um,estados:est,brasil:{...um.brasil,eleitos:(um.brasil.eleitos||0)+(dois.brasil.eleitos||0),partidos:um.brasil.partidos.map(p=>({...p,eleitos:(p.eleitos||0)+(mais[p.partido]||0)}))}}};
 const carregar=async()=>{$("#elturnosW").hidden=!temT2();$('#elturnos [data-t="f"]').hidden=f.cargo==="PREFEITO";if(f.cargo==="PREFEITO"?f.turno==="f":!temT2()&&f.turno!=="f")f.turno=f.cargo==="PREFEITO"?1:"f";document.querySelectorAll("#elturnos button").forEach(x=>x.classList.toggle("on",x.dataset.t===String(f.turno)));
  if(!$("#elmap svg")){$("#elmap").innerHTML=rload();$("#elside").innerHTML="";$("#elreg").innerHTML="";$("#elbr").innerHTML=""}
  const pedido=f._p=(f._p||0)+1;TN={};
  try{const d=await resultado();if(f._p!==pedido)return;dados=d;f.modo=f.cargo==="PRESIDENTE"&&dados.brasil.candidatos.length?"cand":"part";desenhar()}
  catch(e){if(f._p!==pedido)return;dados=null;$("#elT").textContent=`${ELN[f.cargo]||f.cargo} · ${rotT()}`;$("#elSub").textContent="";XF("#elmap").innerHTML=rvazio(e.status===404?(f.turno===2?"Não houve 2º turno para este cargo, ou o resultado ainda não foi publicado pelo TSE.":"Resultado ainda não coletado."):esc(e.message||e))}};
 const segs=async()=>{const cs=(await cargosEleicao(f.ano)).filter(c=>c!=="VEREADOR");if(!cs.length){XF("#elmap").innerHTML=rvazio("Sem resultados coletados para "+f.ano+".");return}
  if(!cs.includes(f.cargo))f.cargo=cs[0];$("#elcargos").innerHTML=cs.map(c=>`<button data-c="${esc(c)}" class="${c===f.cargo?"on":""}">${esc(ELN[c]||tit(c))}</button>`).join("");
  document.querySelectorAll("#elcargos button").forEach(b=>b.onclick=()=>{f.cargo=b.dataset.c;document.querySelectorAll("#elcargos button").forEach(x=>x.classList.toggle("on",x===b));carregar()});carregar()};
 /* estado aberto: só os candidatos e o mapa das cidades daquele estado */
 const estadoEleicao=uf=>{const u=UF[uf],b=geoBBox(uf),pad=Math.max(b.w,b.h)*.04;const s=dados&&dados.estados[uf];const v=venc(s);const c0=s&&MAJ.includes(f.cargo)?s.candidatos[0]:null;const MU=munEstado(uf);
  return{html:`<div class="ufhero">${MU?MU.svg:`<svg class="ufhero-svg" viewBox="${b.x-pad} ${b.y-pad} ${b.w+2*pad} ${b.h+2*pad}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path id="ufHeroPath" d="${GEO.p[uf]}" fill="${v?forte(corDe(v[0]),v[1]):REGCOL[u.reg]}" stroke="var(--surface)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`}<div class="ufhero-t"><div class="small muted">${ELN[f.cargo]||f.cargo} · ${f.turno==="f"&&temT2()?`resultado de ${f.ano}${tn(uf)===2?", decidido no 2º turno":""}`:rotT()}</div><h1 class="h1flag">${bandeiraImg(uf,"flag flag-sm")}${u.nome}</h1><p>${s?`${nf(s.votos_validos_nominais)} votos válidos nominais.${c0?` Mais votado: <b>${esc(tit(c0.nome))}</b> (${esc(c0.partido||"")}), ${pctN(c0.percentual)}.`:v?` Partido mais votado: <b>${esc(v[0])}</b> (${pctN(v[1])}).`:""}`:"Sem resultados."}</p></div></div>
  <div class="ufrest"><div id="elmapa">${MU?MU.sob:""}</div><div id="elufres">${rload()}</div></div>`,
  mount(){if(MU)ligaMun(MU);if(MAJ.includes(f.cargo)&&!MU){const esconde=()=>{const hs=document.querySelector("#elstate .ufhero-svg");if(!hs)return;if(document.querySelector(".zoomfx")){setTimeout(esconde,30);return}hs.style.display="none"};esconde()}
  apiGet(`/eleicoes/${f.ano}/${uf}`+qs({cargo:f.cargo,turno:tn(uf)})).then(d=>{const box=$("#elufres");if(!box)return;const pp=Object.entries(d.por_partido);const L=(d.eleitos_total??d.eleitos.length)&&!MAJ.includes(f.cargo)?d.eleitos:d.mais_votados;
    box.innerHTML=`<div class="kpis kpis-c"><div class="kpi"><span>Votos válidos nominais</span><strong>${nf(d.votos_validos_nominais)}</strong></div><div class="kpi"><span>${MAJ.includes(f.cargo)?"Candidatos":"Eleitos"}</span><strong>${MAJ.includes(f.cargo)?nf(d.mais_votados.length):nf((d.eleitos_total??d.eleitos.length))}</strong></div><div class="kpi"><span>Partidos com votos</span><strong>${pp.length}</strong></div></div>
    <div class="grid g2 mt"><div class="panel"><h2>${MAJ.includes(f.cargo)?"Candidatos neste estado":(d.eleitos_total??d.eleitos.length)?"Eleitos neste estado":"Mais votados neste estado"}</h2>${L.slice(0,MAJ.includes(f.cargo)?20:80).map(c=>`<div class="elrow"><i style="background:${chave()?corDe(c.sq_candidato):corSigla(c.partido)}"></i><span><b style="font-weight:600">${lcand({...c,uf},f.ano,f.cargo)}</b> ${sigla(c.partido)}${f.cargo==="PREFEITO"&&c.unidade?` <small>${esc(tit(c.unidade))}</small>`:""}${/^ELEITO/.test(c.situacao||"")?' <em class="tag sit-ex">eleito</em>':/2º TURNO/.test(c.situacao||"")?' <em class="tag">2º turno</em>':""}</span><b>${pctN(c.percentual)}</b><div class="bar"><i style="width:${Math.min(100,c.percentual*(MAJ.includes(f.cargo)?1:4))}%;background:${chave()?corDe(c.sq_candidato):corSigla(c.partido)}"></i></div><small class="muted">${nf(c.votos)} votos</small></div>`).join("")}</div></div></div>`;
    
    if(MAJ.includes(f.cargo)&&!MU)mapaMunicipal({ano:f.ano,uf,cargo:f.cargo,turno:tn(uf),nomes:(dados&&dados.brasil&&dados.brasil.candidatos)||[]})}).catch(e=>{const box=$("#elufres");if(box)box.innerHTML=e.status===404?rvazio("Sem resultados deste cargo neste estado."):rerro(e)})}}};
 apiGet("/eleicoes/anos").then(l=>{anos=l||[];if(!anos.length){demoComAviso(_eleicoes,a,"Nenhum resultado do TSE coletado ainda.");return}f.ano=anos[0];
  $("#elanos").innerHTML=anos.map(x=>`<button data-a="${x}" class="${x===f.ano?"on":""}">${x}</button>`).join("");
  document.querySelectorAll("#elanos button").forEach(b=>b.onclick=()=>{f.ano=+b.dataset.a;f.turno="f";document.querySelectorAll("#elanos button").forEach(x=>x.classList.toggle("on",x===b));segs()});
  segs()}).catch(e=>{$("#elmap").innerHTML=rerro(e)});
 document.querySelectorAll("#elturnos button").forEach(b=>b.onclick=()=>{f.turno=b.dataset.t==="f"?"f":+b.dataset.t;carregar()})}}};

/* ---------- perfil de candidato (quem disputou a eleição, eleito ou não) ---------- */
/* andamento das obras de quem governa (presidente, governador, prefeito): % concluído, o que falta, atraso */
const OBR_CARGOS={PRESIDENTE:"o país",GOVERNADOR:"o estado",PREFEITO:"a cidade"};
const normNome=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().trim();
function obrasGestaoDe(cargo,uf,unidade){const c=normNome(cargo);
 if(c==="PRESIDENTE")return apiGet("/obras-gestao?escopo=pais");
 if(c==="GOVERNADOR"&&uf&&uf!=="BR")return apiGet("/obras-gestao?escopo=uf&uf="+uf);
 if(c==="PREFEITO"&&uf&&unidade)return apiGet("/obras-gestao?escopo=municipios&uf="+uf).then(r=>{const m=(r.municipios||{})[normNome(unidade)];if(!m)throw new Error("sem obras federais cadastradas para esta prefeitura");return m});
 return Promise.reject(new Error("sem dados"))}
const obrasEleito=(cargo,ano,sit)=>{const c=normNome(cargo);return OBR_CARGOS[c]&&/^eleito/i.test(String(sit||"").trim())&&(c==="PREFEITO"?+ano>=2024:+ano>=2022)};
function obrasResumoHtml(g){const f=v=>v==null?"—":nf(v);
 return`<div class="kpis kpis-c"><div class="kpi"><span>Obras acompanhadas</span><strong>${f(g.total)}</strong><em>${brl(g.valor_total)} previstos</em></div>
 <div class="kpi"><span>Concluído</span><strong>${g.pct_concluido==null?"—":pct(g.pct_concluido)}</strong><em>das obras${g.pct_concluido_valor!=null?` · ${pct(g.pct_concluido_valor)} do valor`:""}</em></div>
 <div class="kpi"><span>Falta fazer</span><strong>${f(g.falta.obras)} obras</strong><em>${brl(g.falta.valor)}</em></div>
 <div class="kpi"><span>Em atraso</span><strong>${f(g.atraso.obras)}</strong><em>${g.atraso.dias_medio!=null?`${g.atraso.pct_das_abertas!=null?pct(g.atraso.pct_das_abertas)+" das que faltam · ":""}atraso médio de ${nf(g.atraso.dias_medio)} dias`:"nenhuma com prazo vencido"}</em></div></div>`}
function obrasGestaoHtml(g,quem){const f=v=>v==null?"—":nf(v);
 return obrasResumoHtml(g)+`<div class="mt"><div><h3 class="seg-h" style="margin-top:0">Datas e prazos</h3><div class="facts"><div><span>Com prazo ainda no futuro</span>${f(g.no_prazo)} obras</div><div><span>Próximo término previsto</span>${g.proximo_termino?fdr(g.proximo_termino):"—"}</div><div><span>Maior atraso</span>${g.atraso.dias_maior!=null&&g.atraso.dias_maior<20000?`${nf(g.atraso.dias_maior)} dias (${(g.atraso.dias_maior/365).toLocaleString("pt-BR",{maximumFractionDigits:1})} anos)`:"—"}</div><div><span>Valor das obras atrasadas</span>${brl(g.atraso.valor)}</div><div><span>Sem data de término informada</span>${f(g.sem_data_prevista)} obras</div></div></div></div>
  <p class="small muted" style="margin:10px 0 0">${esc(g.aviso)} Dados de ${fdr(g.data)}. <a href="#/fontes">Fontes</a>. Não existe base aberta que acompanhe o plano de governo promessa por promessa.</p>`}
/* o que o candidato propõe: trechos do plano de governo registrado no TSE (site/midia/propostas.json, scripts/propostas_resumo.py) */
let PROP=null;const propostasDe=sq=>(PROP||(PROP=midiaJSON("propostas.json").then(x=>x||{}))).then(P=>P[String(sq)]||null);
const PROP_ROT={seguranca:"Segurança",transporte:"Transporte e mobilidade",economia:"Economia e emprego",saude:"Saúde",educacao:"Educação",social:"Assistência e moradia",ambiente:"Meio ambiente"};
function propostasHtml(p,nome){const cab=`<h2>O que propõe <small>plano de governo registrado no TSE${p.ano?" em "+p.ano:""}</small></h2>`;
 if(!p.legivel)return cab+`<p class="small muted" style="margin:0">O plano registrado é um documento digitalizado (imagem) ou muito curto, sem texto para resumir. Ele está no site do TSE (DivulgaCandContas).</p>`;
 const T=Object.keys(PROP_ROT).filter(k=>(p.temas||{})[k]&&p.temas[k].length);if(!T.length)return cab+`<p class="small muted" style="margin:0">Não achei trechos sobre segurança, transporte, economia, saúde ou educação neste plano.</p>`;
 return cab+`<div class="grid g2">${T.map(k=>`<div><h3 class="seg-h" style="margin-top:0">${PROP_ROT[k]}</h3><ul class="prop-ul">${p.temas[k].slice(0,2).map(x=>`<li>${esc(x.length>210?x.slice(0,207).replace(/\s+\S*$/,"")+"…":x)}</li>`).join("")}</ul></div>`).join("")}</div>
  <p class="small muted" style="margin:10px 0 0">Resumo por trechos do próprio plano (${nf(p.paginas||0)} páginas), escolhidos automaticamente por assunto; não é avaliação e não confirma que algo foi cumprido. Fonte: TSE, Proposta de governo (dados abertos).</p>`}
/* obras de quem governa: percentuais de entrega + lista de todas as obras (começaram × não começaram, no prazo × atrasadas) */
const OB_CAT={concluida:["Concluída","ok"],execucao:["Em andamento",""],parada:["Parada","warn"],nao_iniciada:["Não começou",""],sem_situacao:["Sem situação",""],cancelada:["Cancelada",""]};
const OB_HOJE=()=>new Date().toISOString().slice(0,10);
function obrasEntregaHtml(g){const S=Object.fromEntries(g.situacoes.map(x=>[x.chave,x]));const q=k=>(S[k]||{}).quantidade||0;
 const validas=g.total-q("cancelada");if(!validas)return"";const P=n=>100*n/validas;
 const aberta=g.falta.obras,noprazo=g.no_prazo,atras=g.atraso.obras,sem=g.sem_data_prevista;
 const comecou=q("concluida")+q("execucao")+q("parada"),naoC=q("nao_iniciada"),semSit=q("sem_situacao");
 return`<div class="grid g2 mt"><div><h3 class="seg-h" style="margin-top:0">O que já foi entregue e o que falta <small>% das ${nf(validas)} obras (sem as canceladas)</small></h3>
  ${pbars([[`Entregues (${nf(q("concluida"))})`,P(q("concluida"))],[`Faltam entregar (${nf(aberta)})`,P(aberta)]])}
  <h3 class="seg-h">Do que falta entregar <small>${nf(aberta)} obras</small></h3>
  ${pbars([[`No prazo (${nf(noprazo)})`,aberta?100*noprazo/aberta:0],[`Atrasadas (${nf(atras)})`,aberta?100*atras/aberta:0],[`Sem prazo (${nf(sem)})`,aberta?100*sem/aberta:0]])}</div>
  <div><h3 class="seg-h" style="margin-top:0">O que começou e o que não começou <small>% das ${nf(validas)} obras</small></h3>
  ${pbars([[`Já começaram (${nf(comecou)})`,P(comecou)],[`Não começaram (${nf(naoC)})`,P(naoC)],...(semSit?[[`Sem situação (${nf(semSit)})`,P(semSit)]]:[])])}
  <h3 class="seg-h">Das que começaram <small>${nf(comecou)} obras</small></h3>
  ${pbars([[`Concluídas (${nf(q("concluida"))})`,comecou?100*q("concluida")/comecou:0],[`Em andamento (${nf(q("execucao"))})`,comecou?100*q("execucao")/comecou:0],[`Paradas (${nf(q("parada"))})`,comecou?100*q("parada")/comecou:0]])}</div></div>`}
/* categorias das obras (metrô, estradas, ruas...): pelo tipo do ObrasGov e pelas palavras do nome; a primeira que combinar vale */
const OB_GRUPOS=[["metro","Metrô e trens",/metr[oô]\b|\bvlt\b|\btrens?\b|ferrovi|monotrilho|\bbrt\b|mobilidade urbana|corredor de [oô]nibus/],
 ["estradas","Estradas e pontes",/rodovi|estrada|\b(br|sp|rj|mg|rs|pr|sc|ba|go|mt|ms|pa|am|ce|pe|ma|to|ro|ac|ap|rr|pi|rn|pb|al|se|es|df)[- ]?\d{2,3}\b|ponte\b|viaduto|duplica[cç]|contorno|travessia/],
 ["saneamento","Água, esgoto e drenagem",/saneamento|esgot|[aá]gua|abastecimento|barragem|adutora|drenagem|inunda|contenção|conten[cç][aã]o de encostas|tratamento de/],
 ["ruas","Ruas e pavimentação",/pavimenta|asfalt|\bruas?\b|\bvias?\b|urbaniza|cal[cç]ad|infraestrutura urbana|requalifica[cç]/],
 ["saude","Saúde",/sa[uú]de|hospital|\bubs\b|\bupa\b|policl[ií]nica|posto de sa/],
 ["educacao","Escolas e educação",/escola|educa[cç]|creche|ensino|universidade|instituto federal|campus|pr[eé]-escola/],
 ["habitacao","Moradia",/habita[cç]|moradia|residencial|minha casa|casas\b/],
 ["portos","Portos e aeroportos",/porto\b|portu|aeroporto|hidrovia|terminal|dragagem/],
 ["energia","Energia",/energia|transmiss|usina|subesta|el[eé]trica|ilumina[cç]/],
 ["seguranca","Segurança e prédios públicos",/delegacia|pres[ií]dio|penitenci|quartel|f[oó]rum|pol[ií]cia|bombeiro|cadeia|sede d[aeo]/],
 ["esporte","Esporte, cultura e lazer",/esporte|quadra|gin[aá]sio|est[aá]dio|cultura|teatro|museu|pra[cç]a|parque|lazer|orla/]];
const OB_OUTRAS=["outras","Outras obras"];
const grupoObra=r=>{if(r._g)return r._g;const t=normNome(`${r.tipo_obra||""} ${r.nome||""}`).toLowerCase();const g=OB_GRUPOS.find(x=>x[2].test(t));return r._g=g?g[0]:OB_OUTRAS[0]};
const grupoNome=k=>(OB_GRUPOS.find(x=>x[0]===k)||OB_OUTRAS)[1];
function obrasListaHtml(){return`<h3 class="seg-h">Obras <small>escolha o tipo, o andamento e o prazo, ou pesquise pelo nome</small></h3>
 <div class="seg" id="obF0"></div><div class="seg" id="obF1"></div><div class="seg" id="obF2"></div>
 <div class="filters" style="margin:8px 0">
 <select id="obF3" data-titulo="Ordenar"><option value="valor">Maior valor</option><option value="atraso">Mais atrasadas</option><option value="prazo">Prazo mais próximo</option></select>
 <input id="obF4" type="search" placeholder="Pesquisar obra (ex.: metrô, escola, BR-101, ponte…)" autocomplete="off" style="flex:1;min-width:180px"></div><div id="obUF"></div><div id="obL">${rload()}</div>`}
function obrasLista(ctx){const hoje=OB_HOJE();let L=[],f={c:"todas",a:"todas",p:"todas",o:"valor",q:""};
 const norm=t=>String(t||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
 const dias=r=>r.fim&&r.fim<hoje&&!["concluida","cancelada"].includes(r.cat)?Math.round((new Date(hoje)-new Date(r.fim))/864e5):0;
 const aberta=r=>!["concluida","cancelada"].includes(r.cat);
 const okA=r=>f.a==="todas"||(f.a==="comecou"?["concluida","execucao","parada"].includes(r.cat):f.a==="nao"?r.cat==="nao_iniciada":r.cat===f.a);
 const okP=r=>f.p==="todas"||(f.p==="prazo"?aberta(r)&&r.fim&&r.fim>=hoje:f.p==="atraso"?dias(r)>0:aberta(r)&&!r.fim);
 const okC=r=>f.c==="todas"||grupoObra(r)===f.c;
 const okQ=r=>!f.q||norm(r.nome+" "+r.executor+" "+(r.tipo_obra||"")+" "+grupoNome(grupoObra(r))).includes(norm(f.q));
 const botoes=(id,ops,k)=>{const el=$(id);if(!el)return;el.innerHTML=ops.map(([v,t,n])=>`<button type="button" data-v="${v}" class="${f[k]===v?"on":""}">${t}${n!=null?` <small>${nf(n)}</small>`:""}</button>`).join("")};
 const des=()=>{const C=(fn,base)=>(base||L).filter(fn).length,cats={};L.filter(r=>okA(r)&&okP(r)&&okQ(r)).forEach(r=>{const g=grupoObra(r);cats[g]=(cats[g]||0)+1});
  const gs=[...OB_GRUPOS.map(x=>x[0]),OB_OUTRAS[0]].filter(k=>cats[k]);
  botoes("#obF0",[["todas","Todos os tipos",Object.values(cats).reduce((a,x)=>a+x,0)],...gs.map(k=>[k,grupoNome(k),cats[k]])],"c");
  const B=L.filter(r=>okC(r)&&okQ(r));
  botoes("#obF1",[["todas","Todas",B.length],["comecou","Já começaram",C(r=>["concluida","execucao","parada"].includes(r.cat),B)],["nao","Não começaram",C(r=>r.cat==="nao_iniciada",B)],["execucao","Em andamento",C(r=>r.cat==="execucao",B)],["parada","Paradas",C(r=>r.cat==="parada",B)],["concluida","Concluídas",C(r=>r.cat==="concluida",B)],["cancelada","Canceladas",C(r=>r.cat==="cancelada",B)]],"a");
  botoes("#obF2",[["todas","Todos os prazos",null],["prazo","No prazo",C(r=>aberta(r)&&r.fim&&r.fim>=hoje,B)],["atraso","Atrasadas",C(r=>dias(r)>0,B)],["sem","Sem prazo informado",C(r=>aberta(r)&&!r.fim,B)]],"p");
  document.querySelectorAll("#obF0 button,#obF1 button,#obF2 button").forEach(b=>b.onclick=()=>{f[b.parentElement.id==="obF0"?"c":b.parentElement.id==="obF1"?"a":"p"]=b.dataset.v;des()});
  let rows=L.filter(r=>okC(r)&&okA(r)&&okP(r)&&okQ(r));rows=f.o==="atraso"?rows.sort((a,b)=>dias(b)-dias(a)):f.o==="prazo"?rows.filter(r=>r.fim).sort((a,b)=>a.fim<b.fim?-1:1).concat(rows.filter(r=>!r.fim)):rows.sort((a,b)=>b.valor-a.valor);
  const soma=rows.reduce((s,r)=>s+r.valor,0);
  $("#obL").innerHTML=`<p class="small muted" style="margin:0 0 8px"><b>${nf(rows.length)}</b> obras · ${brl(soma)} previstos${rows.length>=L.length?"":` · de ${nf(L.length)} no total`}</p>`+(rows.length?table([["Obra",r=>`<a href="#/obra/${r.id}" class="rclamp">${esc(r.nome)}</a><div class="small muted">${esc(grupoNome(grupoObra(r)))} · ${esc(tit(r.executor||""))}</div>`],
   ["Situação",r=>`<span class="tag">${OB_CAT[r.cat][0]}</span>`],["Prazo previsto",r=>r.fim?fdr(r.fim):"—","n"],["Atraso",r=>dias(r)?`${nf(dias(r))} dias`:(aberta(r)&&r.fim?"no prazo":"—"),"n"],["Valor",r=>r.suspeito?'<span class="tag" title="Valor cadastrado alto demais para esse tipo de obra; fora das somas">a conferir</span>':brl(r.valor),"n"]],rows,r=>"#/obra/"+r.id):rvazio("Nenhuma obra com esses filtros."))};
 const carrega=uf=>{$("#obL").innerHTML=rload();return apiGet("/obras-gestao/lista?uf="+uf).then(d=>{const c=d.campos;let l=d.itens.map(a=>Object.fromEntries(c.map((k,i)=>[k,a[i]])));
   const cg=normNome(ctx.cargo);if(cg==="GOVERNADOR")l=l.filter(r=>r.tipo==="E");else if(cg==="PREFEITO")l=l.filter(r=>r.municipio===normNome(ctx.unidade));L=l;des()}).catch(()=>{$("#obL").innerHTML=rvazio("A lista de obras deste estado ainda não foi coletada.")})};
 $("#obF3").onchange=e=>{f.o=e.target.value;des()};$("#obF4").oninput=debounce(e=>{f.q=e.target.value.trim();des()},200);
 if(normNome(ctx.cargo)==="PRESIDENTE"){$("#obUF").innerHTML=`<div class="filters" style="margin:0 0 8px"><select id="obUFs" data-titulo="Estado" data-pill="Estado">${UFS.map(u=>`<option value="${u.uf}">${esc(u.nome)}</option>`).join("")}</select></div><p class="small muted" style="margin:0 0 8px">O país tem ${nf(ctx.total||0)} obras: escolha o estado para ver as dele.</p>`;
  $("#obUFs").onchange=e=>carrega(e.target.value);carrega(UFS[0].uf)}
 else carrega(ctx.uf)}
function obrasTelaHtml(g,ctx){return obrasGestaoHtml(g)+`<div id="obT2">${obrasListaHtml()}</div>`}
function obrasTelaMount(g,ctx){const P=$("#obrasT");if(P){const k=P.querySelector(".kpis");if(k)k.insertAdjacentHTML("afterend",obrasEntregaHtml(g))}obrasLista({...ctx,total:g.total})}
P.candidato=(sq)=>({html:`<div class="crumb"><a href="#/eleicoes">Eleições</a> / Candidato</div><div id="rcd">${rload()}</div>`,
 mount(){const id=decodeURIComponent(sq||"");
  const desenha=(d,parcial)=>{const c=ELCAND[id]||{};const nome=d.nome||c.nome||"Candidato",part=d.partido||c.partido,cargo=d.cargo||c.cargo,ano=d.ano||c.ano,uf=d.uf||c.uf;
   const turnos=d.turnos||(c.votos!=null?[{turno:c.turno||1,votos:c.votos,situacao:c.situacao,percentual:c.percentual}]:[]);const fin=d.financas,mun=d.municipios_top||[];
   const TABS={Resumo:()=>`<div class="grid g2"><div class="panel"><h2>Candidatura</h2><div class="facts"><div><span>Cargo</span>${esc(ELN[cargo]||tit(cargo||"—"))}</div><div><span>Eleição</span>${esc(ano||"—")}</div><div><span>Estado</span>${esc(uf&&UF[uf]?UF[uf].nome:(uf==="BR"?"Brasil":(uf||"—")))}</div>${d.unidade||c.unidade?`<div><span>Cidade</span>${esc(tit(d.unidade||c.unidade))}</div>`:""}<div><span>Partido</span>${esc(part||"—")}</div>${c.numero?`<div><span>Número</span>${esc(c.numero)}</div>`:""}</div></div>
     <div class="panel"><h2>Votação</h2>${turnos.length?table([["Turno",t=>t.turno+"º"],["Votos",t=>nfR(t.votos),"n"],...(turnos[0].percentual!=null?[["%",t=>pctN(t.percentual),"n"]]:[]),["Resultado",t=>esc(tit(t.situacao||"—"))]],turnos):rvazio("Votos não disponíveis.")}</div></div>`,
    "Votos por cidade":()=>`<div class="panel">${mun.length?`<h2>Cidades com mais votos</h2>${hbars(mun.slice(0,15).map(m=>[tit(m.municipio),m.votos]),{fmt:nf})}`:rvazio("Votos por cidade não disponíveis para este candidato.")}</div>`,
    "Patrimônio e campanha":()=>`<div class="panel">${fin?`<div class="kpis kpis-c"><div class="kpi"><span>Patrimônio declarado</span><strong>${brlR(fin.patrimonio)}</strong></div><div class="kpi"><span>Arrecadou na campanha</span><strong>${brlR(fin.receitas)}</strong></div><div class="kpi"><span>Gastou na campanha</span><strong>${brlR(fin.despesas)}</strong></div></div>
      <div class="grid g2 mt">${fin.bens_por_tipo?`<div><h3 class="rh3">Bens declarados</h3>${hbars(Object.entries(fin.bens_por_tipo).sort((x,y)=>y[1]-x[1]).slice(0,6))}</div>`:""}${fin.receitas_por_fonte?`<div><h3 class="rh3">De onde veio o dinheiro</h3>${hbars(Object.entries(fin.receitas_por_fonte).sort((x,y)=>y[1]-x[1]).slice(0,6))}</div>`:""}${fin.despesas_por_tipo?`<div><h3 class="rh3">Em que foi gasto</h3>${hbars(Object.entries(fin.despesas_por_tipo).sort((x,y)=>y[1]-x[1]).slice(0,6))}</div>`:""}</div>`:rvazio("Bens e contas de campanha não disponíveis para esta candidatura.")}</div>`};
   {const R0=TABS.Resumo;TABS.Resumo=()=>R0()+`<div class="panel mt" id="propR" hidden></div>`}
   const obrasOk=obrasEleito(cargo,ano,turnos.length?turnos[turnos.length-1].situacao:"");
   if(obrasOk){TABS["Obras e projetos"]=()=>`<div class="panel"><h2>Obras e projetos de ${esc(tit(nome))} <small>${esc(ELN[cargo]||tit(cargo||""))}</small></h2><div id="obrasT">${rload()}</div></div>`;
    const R=TABS.Resumo;TABS.Resumo=()=>R()+`<div class="panel mt"><div class="hd"><div><h2>Andamento das obras</h2><p>O que já foi concluído, o que falta e o que está atrasado em ${OBR_CARGOS[normNome(cargo)]}.</p></div><a href="#" id="obrasVer">Ver detalhes ›</a></div><div id="obrasR">${rload()}</div></div>`}
   let tab="Resumo";$("#rcd").innerHTML=`<div class="pcard keep">${fotoR("tse:"+id,nome,92)}<div style="flex:1;min-width:0">${sigla(part,1)}<h1>${esc(tit(nome))}</h1><div class="muted pline">${esc(ELN[cargo]||tit(cargo||""))}${ano?" "+esc(ano):""}${uf&&UF[uf]?". "+esc(UF[uf].nome):""}${turnos.length?`. ${esc(tit(turnos[turnos.length-1].situacao||""))}`:""}.</div>${iaBotao(tit(nome))}</div></div>
    <div class="tabs keep" id="tabs">${Object.keys(TABS).map(x=>`<button class="${x===tab?"on":""}">${x}</button>`).join("")}</div><div id="tabc"></div>${parcial?`<p class="small muted">Só os dados da lista estão disponíveis; o perfil completo aparece quando o site estiver ligado ao servidor BRASIL+ ou à cópia completa dos dados.</p>`:""}${RSRC("Tribunal Superior Eleitoral")}`;
   let OBG=null;const obg=()=>OBG||(OBG=obrasGestaoDe(cargo,uf,d.unidade||c.unidade));
   const troca=t=>{tab=t;document.querySelectorAll("#tabs button").forEach(x=>x.classList.toggle("on",x.textContent===t));des()};
   const des=()=>{$("#tabc").innerHTML=TABS[tab]();rowLinks();
    if(tab==="Resumo")propostasDe(id).then(p=>{const e=$("#propR");if(!e||!p)return;e.innerHTML=propostasHtml(p,nome);e.hidden=false}).catch(()=>{});
    if(obrasOk&&tab==="Resumo")obg().then(g=>{const e=$("#obrasR");if(e)e.innerHTML=obrasResumoHtml(g)}).catch(x=>{const e=$("#obrasR");if(e)e.innerHTML=rvazio(/sem /.test(x.message)?x.message:"Andamento das obras ainda não coletado.")});
    if(obrasOk&&tab==="Resumo"){const v=$("#obrasVer");if(v)v.onclick=e=>{e.preventDefault();troca("Obras e projetos")}}
    if(obrasOk&&tab==="Obras e projetos")obg().then(g=>{const e=$("#obrasT");if(e){e.innerHTML=obrasTelaHtml(g);obrasTelaMount(g,{cargo,uf,unidade:d.unidade||c.unidade})}}).catch(x=>{const e=$("#obrasT");if(e)e.innerHTML=rvazio(/sem /.test(x.message)?"Nenhuma obra com dinheiro federal cadastrada no ObrasGov para este governo.":"Andamento das obras ainda não coletado.")})};
   des();document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>troca(b.textContent))};
  apiGet("/eleicoes/candidato/"+encodeURIComponent(id)).then(d=>desenha(d,false)).catch(e=>{if(ELCAND[id])desenha({},true);else $("#rcd").innerHTML=rerro(e)})}});

/* lista compacta por estado (v2.0): nome, valor grande, linha pequena; ordem maior→menor/menor→maior e "Ver todos" */
function listaUF(rows,desc=true,n=10){const l=rows.slice().sort((a,b)=>desc?b.k-a.k:a.k-b.k);
 return`<div class="fl-box" data-n="${n}"><div class="fl-ord"><div class="seg sw" role="group" aria-label="Ordem da lista"><button type="button" class="ord-btn on" data-o="d"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>Maiores</button><button type="button" class="ord-btn" data-o="a"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>Menores</button></div></div><div class="fl-lista">${l.map((e,i)=>`<a class="fl-l${i>=n?" fl-x":""}"${i>=n?" hidden":""} data-k="${e.k}" href="#/uf/${e.uf}"><span class="fl-n">${bandeiraImg(e.uf,"flag flag-sm")}${esc(UF[e.uf]?UF[e.uf].nome:e.uf)}</span><span class="fl-r">${e.r}</span>${e.s?`<span class="fl-s">${e.s}</span>`:""}</a>`).join("")}</div>${l.length>n?`<button type="button" class="btn fl-mais">Ver todos (${l.length})</button>`:""}</div>`}
document.addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest(".fl-box .fl-mais,.fl-box .ord-btn");if(!t)return;const box=t.closest(".fl-box");
 if(t.classList.contains("fl-mais")){box.dataset.todos="1";box.querySelectorAll(".fl-x").forEach(x=>x.hidden=false);t.remove();return}
 if(t.classList.contains("on"))return;t.parentElement.querySelectorAll(".ord-btn").forEach(x=>x.classList.toggle("on",x===t));
 const desc=t.dataset.o==="d",lista=box.querySelector(".fl-lista");
 [...lista.children].sort((a,b)=>desc?b.dataset.k-a.dataset.k:a.dataset.k-b.dataset.k).forEach((x,i)=>{lista.appendChild(x);const n=Number(box.dataset.n)||10;const oculto=i>=n&&!box.dataset.todos;x.hidden=oculto;x.classList.toggle("fl-x",i>=n)})});
/* CAPAG em palavras e cores, do verde ao vermelho (a nota A, B, C ou D do Tesouro fica só na explicação) */
const CAPAGN={A:["Forte","#1BAF7A"],B:["Boa","#8CCB3F"],C:["Fraca","#F5A524"],D:["Ruim","#E5484D"]};
const capagNiv=k=>{const c=String(k||"").trim().toUpperCase()[0];return CAPAGN[c]?c:null};
const capagPorNivel=o=>{const r={A:0,B:0,C:0,D:0};Object.entries(o||{}).forEach(([k,n])=>{const c=capagNiv(k);if(c)r[c]+=n});return r};
const capagChip=(c,n)=>`<span class="cp-pill" style="--c:${CAPAGN[c][1]};--t:${c==="A"||c==="D"?"#fff":"#1D2939"}">CAPAG ${c}${n!=null?` <b>${nf(n)}</b>`:""}</span>`;
const capagMedia=o=>{const p=capagPorNivel(o),n=p.A+p.B+p.C+p.D,m=n?(p.A*4+p.B*3+p.C*2+p.D)/n:0;return m>=3.5?"A":m>=2.5?"B":m>=1.5?"C":"D"};  // nota média das cidades do estado
const capagExplica=`<div class="panel mt"><h2>O que é a CAPAG</h2><p style="margin:0 0 10px">É a nota que o Tesouro Nacional dá à saúde das contas de cada prefeitura: quanto ela deve, quanto sobra do que arrecada e se tem dinheiro em caixa. Quanto melhor a nota, mais fácil a prefeitura conseguir empréstimo com garantia da União.</p><div class="cp-leg">${["A","B","C","D"].map(c=>capagChip(c)).join("")}</div><p class="small muted" style="margin:8px 0 0">Do verde (A, contas em dia) ao vermelho (D, contas apertadas). Cidades sem nota não enviaram os dados.</p></div>`;
/* ---------- Dívidas: um quadro por tipo; cada um abre a tela daquela dívida ---------- */
const DIV_TIPOS=[["publica","Dívida pública","Governo federal, estados e municípios somados (dívida bruta do governo geral)."],["estados","Dívida dos estados","O que cada governo estadual deve, segundo o próprio estado ao Tesouro."],["municipios","Saúde fiscal das cidades","Nota de capacidade de pagamento (CAPAG) de cada prefeitura."],["familias","Dívida das famílias","Quanto da renda das famílias está comprometida com dívidas e a inadimplência."],["empresas","Dívida das empresas","Endividamento, recuperação judicial e falência das empresas, com pesquisa por nome ou CNPJ."],["emendas","Emendas parlamentares","Verbas do orçamento que deputados, senadores e bancadas indicam para obras e serviços."]];
const ECO_DIV="/economia?nomes=divida_bruta_pib,divida_liquida_pib,juros_nominais_pib,endividamento_familias,inadimplencia_pf,inadimplencia_pj";
const mesAno=d=>{const m=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];return d?m[+d.slice(5,7)-1]+"/"+d.slice(0,4):""};
const varPP=(s)=>s&&s.doze_meses_antes?(s.ultimo.valor-s.doze_meses_antes.valor):null;
const txtVar=v=>v==null?"":Math.abs(v)<.05?"praticamente igual a um ano antes":`${v>0?"alta":"queda"} de ${Math.abs(v).toLocaleString("pt-BR",{maximumFractionDigits:1})} ${Math.abs(v)>=2?"pontos percentuais":"ponto percentual"} em 12 meses`;
async function dadosDividas(){const[e,es,mu,rj,fa,em]=await Promise.all([apiGet(ECO_DIV).catch(()=>({series:{}})),apiGet("/dividas/estados").catch(()=>null),apiGet("/dividas/municipios").catch(()=>null),
 apiGet("/recuperacao-judicial/resumo").catch(()=>null),apiGet("/recuperacao-judicial/resumo?tipo=falencia").catch(()=>null),apiGet("/emendas").catch(()=>null)]);return{s:e.series||{},fonteEco:e.fonte,es,mu,rj,fa,em}}
/* emendas parlamentares: o arquivo traz o estado por extenso (e "Múltiplo", "Nacional"…); aqui vira a sigla */
const emUF=nome=>{const n=String(nome||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();return(UFS.find(u=>u.nome.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()===n)||{}).uf};
const emAno=em=>{const a=(em&&em.anos||[]).filter(x=>x.pago>0);return a.length?a[a.length-1]:null};
const emPorUF=(em,ano)=>{const o={},d=em&&em.detalhe[String(ano)];if(d)Object.entries(d.ufs||{}).forEach(([k,v])=>{const u=emUF(k);if(u)o[u]=(o[u]||0)+v.pago});return o}
const capagTot=mu=>{const t={};if(mu&&mu.por_uf)Object.values(mu.por_uf).forEach(o=>Object.entries(o).forEach(([k,n])=>t[k]=(t[k]||0)+n));return t};
const capagBoa=t=>Object.entries(t).filter(([k])=>/^[AB]/.test(k)).reduce((a,x)=>a+x[1],0),capagNota=t=>Object.entries(t).filter(([k])=>/^[ABCD]/.test(k)).reduce((a,x)=>a+x[1],0);
function govEstados(es){const o={};(es&&es.estados||[]).forEach(e=>{const g=e.governo_estadual;if(g&&g.consolidada)o[e.uf]={c:g.consolidada.valor,l:g.consolidada_liquida?g.consolidada_liquida.valor:null,ano:g.ano,ref:g.consolidada.referencia}});return o}
function quadroDivida(k,D){const s=D.s;const q=(v,e,extra="")=>`<a class="dvq" href="#/dividas/${k}"><span class="dvq-t">${DIV_TIPOS.find(x=>x[0]===k)[1]}</span><strong>${v}</strong><em>${e}</em>${extra}<span class="dvq-a">Ver resumo ›</span></a>`;
 if(k==="publica")return s.divida_bruta_pib?q(pctF(s.divida_bruta_pib.ultimo.valor)+" do PIB",`dívida bruta, ${mesAno(s.divida_bruta_pib.ultimo.data)}`,`<small>${txtVar(varPP(s.divida_bruta_pib))}</small>`):"";
 if(k==="estados"){const g=govEstados(D.es),v=Object.values(g);return v.length?q(brl(v.reduce((a,x)=>a+x.c,0)),`${v.length} governos estaduais, ${v[0].ano}`):""}
 if(k==="municipios"){const t=capagTot(D.mu),n=capagNota(t);return n?q(pct(capagBoa(t)/n*100),"das cidades com contas boas ou fortes",`<small>${nf(n)} cidades avaliadas</small>`):""}
 if(k==="familias")return s.endividamento_familias?q(pctF(s.endividamento_familias.ultimo.valor)+" da renda",`dívidas das famílias com bancos, ${mesAno(s.endividamento_familias.ultimo.data)}`,s.inadimplencia_pf?`<small>inadimplência: ${pctF(s.inadimplencia_pf.ultimo.valor)}</small>`:""):"";
 if(k==="emendas"){const a=emAno(D.em);return a?q(brl(a.pago),`pagos em emendas parlamentares, ${a.ano}`,`<small>${nf(a.emendas)} emendas · empenhado ${brl(a.empenhado)}</small>`):""}
 if(k==="empresas")return s.inadimplencia_pj||D.rj?q(D.rj?nf(D.rj.ativas):pctF(s.inadimplencia_pj.ultimo.valor),D.rj?"empresas ativas em recuperação judicial":"de inadimplência nos empréstimos",s.inadimplencia_pj&&D.rj?`<small>inadimplência: ${pctF(s.inadimplencia_pj.ultimo.valor)}</small>`:""):"";return""}
const _divDemo=P.dividas;
P.dividas=(t,sub)=>{if(!API.on){const ok=["pais","estados","pessoas","empresas"];return _divDemo(ok.includes(t)?t:undefined)}
 const tipo=DIV_TIPOS.some(x=>x[0]===t)?t:null;
 return{html:`<div class="ph"><div><h1>${tipo?`<a class="dv-volta" href="#/dividas" aria-label="Voltar para todas as dívidas">‹</a>`+DIV_TIPOS.find(x=>x[0]===tipo)[1]:"Dívidas"}</h1><p>${tipo?esc(DIV_TIPOS.find(x=>x[0]===tipo)[2]):"Quanto devem o governo, os estados, as cidades, as famílias e as empresas. Toque em um quadro para ver o resumo."}</p></div></div><div id="dvT" class="${tipo?"dv-abre":""}">${rload()}</div>`,
 mount(){dadosDividas().then(D=>{const box=$("#dvT");if(!box)return;
  if(!tipo){const qs5=DIV_TIPOS.map(([k])=>quadroDivida(k,D)).filter(Boolean);box.innerHTML=qs5.length?`<div class="dvqs">${qs5.join("")}</div>${RSRC("Banco Central (SGS), Tesouro Nacional (SICONFI e CAPAG) e Receita Federal (CNPJ)")}`:rvazio("Nenhuma fonte de dívidas coletada ainda.");return}
  box.innerHTML=TELA_DIV[tipo](D,sub);TELA_DIV[tipo].mount&&TELA_DIV[tipo].mount(D,sub);rowLinks()}).catch(e=>{const b=$("#dvT");if(b)b.innerHTML=rerro(e)})}}};
const kpiS=(t,s,f=pctF,curto=0)=>s?`<div class="kpi"><span>${t}</span><strong>${f(s.ultimo.valor)}</strong><em>${mesAno(s.ultimo.data)}${s.doze_meses_antes&&!curto?` · há 1 ano: ${f(s.doze_meses_antes.valor)}`:""}</em></div>`:"";
const resumoBox=html=>`<div class="panel dvres"><h2>Resumo</h2>${html}</div>`;
const famEstados=D=>{const f=D.scr&&D.scr.estados;if(!f)return"";const ls=Object.entries(f).filter(([u,o])=>UF[u]&&o.pf&&o.pf.inadimplencia!=null).map(([u,o])=>({uf:u,k:o.pf.inadimplencia,r:pctF(o.pf.inadimplencia),s:`dívida das pessoas: ${brl(o.pf.carteira)}${o.pf.inadimplida!=null?` · atrasada: ${brl(o.pf.inadimplida)}`:""}`}));
 if(!ls.length)return"";return`<div class="panel mt"><h2>Todos os estados</h2><p class="small muted" style="margin:0 0 8px">Inadimplência das pessoas (atraso de mais de 90 dias) e quanto as famílias devem aos bancos em cada estado${D.scr.referencia?`, ${esc(D.scr.referencia)}`:""}.</p>${listaUF(ls)}</div>`};
const TELA_DIV={
 publica:D=>{const s=D.s,b=s.divida_bruta_pib,l=s.divida_liquida_pib,j=s.juros_nominais_pib;if(!b)return rvazio("Séries do Banco Central ainda não coletadas.");
  return resumoBox(`<p>União, estados e municípios devem juntos <b>R$ ${nf(Math.round(b.ultimo.valor))}</b> para cada <b>R$ 100</b> que o país produz em um ano (${txtVar(varPP(b))}).</p><p class="small muted" style="margin:0 0 10px">Bruta: tudo o que o governo deve. Líquida: a bruta menos o que ele tem a receber e guardado. PIB: tudo o que o país produz em um ano.</p>`)+
  `<div class="kpis3 mt">${kpiS("Bruta (% do PIB)",b,pctF,1)}${kpiS("Líquida (% do PIB)",l,pctF,1)}${kpiS("Juros em 12 meses",j,pctF,1)}</div>
  <div class="grid g2 g3w mt"><div class="panel"><h2>Dívida bruta, % do PIB</h2>${serieChart(b.historico,{fmt:x=>x.toFixed(0)+"%",n:120})}</div>${l?`<div class="panel"><h2>Dívida líquida, % do PIB</h2>${serieChart(l.historico,{fmt:x=>x.toFixed(0)+"%",n:120})}</div>`:""}${j?`<div class="panel"><h2>Juros nominais em 12 meses, % do PIB</h2>${serieChart(j.historico,{fmt:x=>x.toFixed(1)+"%",n:120})}</div>`:""}</div>${RSRC("Banco Central do Brasil, séries 13762, 4513 e 5727 do SGS")}`},
 estados:D=>{const g=govEstados(D.es),ufs=Object.keys(g);if(!ufs.length)return rvazio("Dívida dos estados ainda não coletada (SICONFI).");
  const tot=ufs.reduce((a,u)=>a+g[u].c,0),ord=ufs.sort((a,b)=>g[b].c-g[a].c),neg=ufs.filter(u=>g[u].l!=null&&g[u].l<0),top3=ord.slice(0,3);
  return resumoBox(`<p>Os ${ufs.length} governos estaduais somavam <b>${brl(tot)}</b> em dívida consolidada (${esc(g[ord[0]].ref||"")} de ${g[ord[0]].ano}). Os três maiores devedores — ${top3.map(u=>`${UF[u].nome} (${brl(g[u].c)})`).join(", ")} — concentram ${pct(top3.reduce((a,u)=>a+g[u].c,0)/tot*100)} do total.${neg.length?` ${neg.length} ${neg.length===1?"estado tem":"estados têm"} dívida líquida negativa (mais dinheiro em caixa e a receber do que dívidas).`:""}</p><p class="small muted" style="margin:0">Dívida consolidada: empréstimos, financiamentos e parcelamentos com prazo maior que um ano. Líquida: descontado o dinheiro em caixa e os créditos. O limite da Lei de Responsabilidade Fiscal é de duas vezes a receita corrente líquida.</p>`)+
  `<div class="panel mt"><h2>Todos os estados</h2>${listaUF(ufs.map(u=>({uf:u,k:g[u].c,r:brl(g[u].c),s:g[u].l!=null?`descontando o caixa: ${brl(g[u].l)}`:""})))}</div>${RSRC("Tesouro Nacional, SICONFI (Relatório de Gestão Fiscal, Anexo 2)")}`},
 municipios:D=>{const mu=D.mu;const t=capagTot(mu),n=capagNota(t);if(!n)return rvazio("CAPAG ainda não coletada.");const ufs=Object.keys(mu.por_uf).filter(u=>UF[u]);
  const niv=capagPorNivel(t),tot=niv.A+niv.B+niv.C+niv.D,sem=Object.values(t).reduce((a,x)=>a+x,0)-tot;
  const boa=u=>{const o=capagPorNivel(mu.por_uf[u]),nn=o.A+o.B+o.C+o.D;return nn?(o.A+o.B)/nn*100:null};
  const r=ufs.map(u=>[u,boa(u)]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]);
  return resumoBox(`<p>Das ${nf(tot)} prefeituras com nota, <b>${pct((niv.A+niv.B)/tot*100)}</b> têm contas boas ou fortes. <b>${nf(niv.C+niv.D)}</b> estão com contas fracas ou ruins. Melhor situação: ${r.slice(0,3).map(([u,v])=>`${UF[u].nome} (${pct(v)})`).join(", ")}. Pior: ${r.slice(-3).reverse().map(([u,v])=>`${UF[u].nome} (${pct(v)})`).join(", ")}.</p>`)+capagExplica+
  `  <div class="panel mt"><h2>Todos os estados</h2><p class="small muted" style="margin:0 0 8px">A nota média das cidades de cada estado, ordenada pela porcentagem de cidades com contas boas ou fortes.</p>${listaUF(r.map(([u,v])=>({uf:u,k:v,r:pct(v),s:`${capagChip(capagMedia(mu.por_uf[u]))} <span class="small muted">média das cidades</span>`})))}</div>${RSRC("Tesouro Nacional, Capacidade de Pagamento (CAPAG) dos municípios")}`},
 emendas:D=>{const em=D.em,A=emAno(em);if(!A)return rvazio("Emendas parlamentares ainda não coletadas (coleta transparencia-emendas).");const d=em.detalhe[String(A.ano)],ant=(em.anos||[]).filter(x=>x.ano<A.ano).pop();
  const top=d.tipos.slice(0,5).map(x=>[x.nome,x.empenhado]),fn=d.funcoes.slice(0,8).map(x=>[x.nome,x.empenhado]);
  const tot=d.tipos.reduce((t,x)=>t+x.empenhado,0),k=(t,v,e="")=>`<div class="kpi"><span>${t}</span><strong>${v}</strong>${e?`<em>${e}</em>`:""}</div>`;
  return resumoBox(`<p>Em <b>${A.ano}</b> o Congresso indicou <b>${brl(d.empenhado)}</b> em emendas parlamentares (${nf(d.emendas)} emendas) e <b>${brl(d.pago)}</b> já foram pagos.${ant?` Em ${ant.ano}, foram ${brl(ant.empenhado)} indicados e ${brl(ant.pago)} pagos.`:""}</p><p class="small muted" style="margin:0">Emenda é o dinheiro do orçamento da União que deputados, senadores, bancadas e comissões indicam para obras e serviços. Empenhado: reservado para pagar. Pago: já saiu (inclui restos a pagar de anos anteriores pagos agora).</p>`)+
  `<div class="kpis kpis-c mt">${k("Indicado (empenhado) em "+A.ano,brl(d.empenhado))}${k("Pago em "+A.ano,brl(d.pago),d.empenhado?pctR(d.pago,d.empenhado)+" do indicado":"")}${k("Número de emendas",nf(d.emendas))}</div>
  <div class="grid g2 g3w mt"><div class="panel"><h2>Quanto foi pago por ano</h2>${anosChart(em.anos.map(x=>[x.ano,x.pago]))}</div><div class="panel"><h2>Quem indicou, em ${A.ano}</h2>${top.length?donut(top):rvazio("Sem dados.")}</div><div class="panel"><h2>Para quê, em ${A.ano}</h2>${fn.length?hbars(fn,{fmt:brlR}):rvazio("Sem dados.")}</div></div>
  <div class="panel mt"><h2>Quem mais indicou, em ${A.ano}</h2>${d.autores.length?table([["Autor",x=>esc(tit(x.nome))],["Indicado",x=>brlR(x.empenhado),"n"],["Pago",x=>brlR(x.pago),"n"]],d.autores):rvazio("Sem dados.")}<p class="small muted" style="margin:8px 0 0">${esc(em.nota)}</p></div>${RSRC("Portal da Transparência (CGU), Emendas Parlamentares")}`},
 familias:D=>{const s=D.s,e=s.endividamento_familias,i=s.inadimplencia_pf;if(!e&&!i)return rvazio("Séries do Banco Central ainda não coletadas.");
  return resumoBox(`<p>${e?`As dívidas das famílias com bancos e financeiras equivalem a <b>${pctF(e.ultimo.valor)} da renda</b> de um ano (${mesAno(e.ultimo.data)}), ${txtVar(varPP(e))}.`:""}${i?` A <b>inadimplência</b> das pessoas — empréstimos com atraso de mais de 90 dias — está em <b>${pctF(i.ultimo.valor)}</b> da carteira de crédito, ${txtVar(varPP(i))}.`:""}</p><p class="small muted" style="margin:0">Endividamento: saldo das dívidas no sistema financeiro dividido pela renda das famílias nos 12 meses anteriores. Inadimplência: parcela do crédito às pessoas com parcelas atrasadas há mais de 90 dias.</p>`)+
  `<div class="kpis kpis-c mt">${kpiS("Endividamento das famílias (% da renda)",e)}${kpiS("Inadimplência das pessoas",i)}</div><div class="grid g2 mt">${e?`<div class="panel"><h2>Endividamento das famílias, % da renda</h2>${serieChart(e.historico,{fmt:x=>x.toFixed(0)+"%",n:120})}</div>`:""}${i?`<div class="panel"><h2>Inadimplência das pessoas, % da carteira</h2>${serieChart(i.historico,{fmt:x=>x.toFixed(1)+"%",n:120})}</div>`:""}</div>${famEstados(D)}${RSRC("Banco Central do Brasil, séries 29037 e 21084 do SGS")}`},
 empresas:D=>`<div id="dvE">${rload()}</div>`,
};
TELA_DIV.empresas.mount=D=>telaEmpresasDiv(D);
/* Dívidas › Empresas › Resumo: o essencial das três abas (endividamento, recuperação judicial e falência) em poucos números */
/* Dívidas › Empresas › Endividamento (v1.8): empresas ativas por porte × dívida ativa da União (PGFN), recuperação judicial e
   falência; ranking das que mais devem e das grandes que menos devem, com logo e resumo (Wikipédia) ou a atividade do CNPJ */
const empLogo=(e,sz=44)=>`<span class="emp-logo" data-elogo="${e.cnpj_basico}" style="width:${sz}px;height:${sz}px">${esc(iniciais((e.nome||"?").replace(/\b(S\.?\s?A|LTDA|EIRELI)\b\.?/gi,"").trim()||"?"))}</span>`;
const empTags=e=>`${e.recuperacao_judicial?'<span class="tag esc-den">Recuperação judicial</span>':""}${e.falida?'<span class="tag esc-con">Falida</span>':""}${e.ativa===false?'<span class="tag">Não está ativa</span>':""}`;
const fornLogo=(cnpj,nome,sz=28)=>empLogo({cnpj_basico:String(cnpj||"").replace(/\D/g,"").slice(0,8),nome},sz);
function empCard(e,k,tipo){return`<div class="emp-card"><span class="emp-pos">${k+1}º</span>${empLogo(e)}<div class="emp-tx">${e._chips||""}<b>${esc(e.nome||"Empresa "+e.cnpj_basico)}</b>
 <div class="small muted">${[e.porte,e.uf,e.atividade].filter(Boolean).map(esc).join(" · ")}</div><div class="small emp-res" data-eres="${e.cnpj_basico}"></div><div class="emp-tags">${empTags(e)}</div></div>
 <div class="emp-v">${tipo==="capital"?`<strong>${e.capital_social?brl(e.capital_social):"—"}</strong><span class="small muted">capital social · deve à União: ${e.divida_uniao?brl(e.divida_uniao):"nada"}</span>`:`<strong>${e.divida_uniao?brl(e.divida_uniao):"Nada"}</strong><span class="small muted">${tipo==="cap"&&e.capital_social?`capital ${brl(e.capital_social)}`:"devido à União"}</span>`}</div></div>`}
const compEmp=(l,v)=>l.length?`<div class="fl-lista">${l.map(e=>`<div class="fl-l"><span class="fl-n">${empLogo(e,24)}${esc(e.nome||"Empresa "+e.cnpj_basico)}</span><span class="fl-r">${v(e)}</span><span class="fl-s">${[e.porte,e.uf,e.atividade].filter(Boolean).map(esc).join(" · ")}${empTags(e)?" · "+empTags(e):""}</span></div>`).join("")}</div>`:rvazio("Sem dados.");
function telaEmpresasDiv(D){const box=$("#dvE");if(!box)return;apiGet("/dividas/empresas").then(E=>{const P=E.por_porte||{},T=E.todas||{},ps=Object.keys(P);
 const pc=(a,b)=>b?a/b*100:0,kp=(t,v,e="")=>`<div class="kpi"><span>${t}</span><strong>${v}</strong>${e?`<em>${e}</em>`:""}</div>`;
 const mais=(E.maiores_devedoras||[]).slice(0,10),grandes=(E.maiores_empresas||[]).slice().sort((a,b)=>(a.divida_uniao||0)-(b.divida_uniao||0)||(b.capital_social||0)-(a.capital_social||0)).slice(0,10);
 const rjn=D.rj?D.rj.ativas:T.recuperacao_judicial,fan=D.fa?D.fa.ativas:T.falidas,inad=D.s&&D.s.inadimplencia_pj;
 box.innerHTML=`<div class="panel dvres"><h2>Resumo</h2><p>Das <b>${nf(T.total)}</b> empresas ativas do país, <b>${pct(pc(T.com_divida,T.total))}</b> devem à União (<b>${brl(T.divida_total)}</b> no total, ${esc(E.pgfn_referencia||"")}). <b>${nf(rjn)}</b> estão em recuperação judicial e <b>${nf(fan)}</b> em falência.${inad?` Nos bancos, <b>${pctF(inad.ultimo.valor)}</b> dos empréstimos às empresas estão atrasados há mais de 90 dias (${mesAno(inad.ultimo.data)}).`:""}</p><p class="small muted" style="margin:0">Recuperação judicial: a Justiça dá prazo para a empresa renegociar as dívidas e seguir funcionando (não é irregularidade). Falência: a empresa não consegue pagar e seus bens são vendidos para quitar os credores.</p></div>
 <div class="kpis3 mt">${kp("Devem à União",pct(pc(T.com_divida,T.total)),nf(T.com_divida)+" empresas")}${kp("Em recuperação",nf(rjn))}${kp("Em falência",nf(fan))}</div>
 <div class="grid g2 mt"><div class="panel"><h2>Quantas empresas existem, por porte</h2>${donut(ps.map(p=>[p,P[p].total]))}</div>
 </div>
 ${D.rj||D.fa?`<div class="panel mt"><h2>Recuperação judicial e falência</h2><p class="small muted" style="margin:0 0 8px">Empresas ainda ativas no CNPJ com essa situação, por porte, e a inadimplência das empresas com os bancos.</p><div class="grid g2 g3w">${D.rj?`<div><h3 class="seg-h" style="margin-top:0">Em recuperação, por porte</h3>${donut(Object.entries(D.rj.por_porte||{}),"rj")}</div>`:""}${D.fa?`<div><h3 class="seg-h" style="margin-top:0">Em falência, por porte</h3>${donut(Object.entries(D.fa.por_porte||{}),"fa")}</div>`:""}${resumoEmpresas(D,true)}</div>
 <h3 class="seg-h">Por estado</h3>${listaUF(Object.entries((D.rj&&D.rj.por_uf)||{}).filter(([u])=>UF[u]).map(([u,n])=>({uf:u,k:n,r:nf(n),s:`em recuperação${D.fa&&D.fa.por_uf&&D.fa.por_uf[u]!=null?` · ${nf(D.fa.por_uf[u])} em falência`:""}`})))}</div>`:""}
 <p class="small muted">${esc(E.nota||"")} ${esc(E.aviso||"")} Logos e resumos: Wikipédia, quando o verbete é da mesma empresa; sem verbete, aparece a atividade principal registrada no CNPJ.</p>${D.rj||D.fa?"":resumoEmpresas(D)}${RSRC(E.fonte||"Receita Federal e PGFN")}`;
 rowLinks()}).catch(()=>{box.innerHTML=rvazio("O cruzamento das empresas com a dívida ativa ainda está sendo coletado pelo robô (coleta receita-empresas-porte).")})}
function resumoEmpresas(D,dentro){const i=D.s.inadimplencia_pj;if(!i)return"";
 if(dentro)return`<div><h3 class="seg-h" style="margin-top:0">Empresas com parcelas atrasadas</h3><p class="small" style="margin:0 0 4px">Inadimplência (atraso acima de 90 dias): <b>${pctF(i.ultimo.valor)}</b> da carteira de crédito (${mesAno(i.ultimo.data)}), ${txtVar(varPP(i))}.</p>${serieChart(i.historico,{fmt:x=>x.toFixed(1)+"%",n:120})}<p class="small muted" style="margin:6px 0 0">Fonte: Banco Central (série 21083 do SGS).</p></div>`;
 return`<div class="panel mt"><h2>Empresas com parcelas atrasadas</h2><p>A <b>inadimplência das empresas</b> — empréstimos com atraso de mais de 90 dias — está em <b>${pctF(i.ultimo.valor)}</b> da carteira de crédito (${mesAno(i.ultimo.data)}), ${txtVar(varPP(i))}.</p>${serieChart(i.historico,{fmt:x=>x.toFixed(1)+"%",n:120})}<p class="small muted" style="margin:6px 0 0">Fonte: Banco Central (série 21083 do SGS).</p></div>`}
/* ---------- Fontes: aviso de demonstração só sem dados oficiais ---------- */
{const _f5=P.fontes;P.fontes=(...a)=>{const r=_f5(...a);if(!API.on)return r;return{html:r.html.replace(/<b style="font-weight:600">Esta é uma versão de demonstração\.<\/b>[^<]*/,`<b style="font-weight:600">Dados oficiais.</b> As telas mostram só dados coletados das fontes públicas listadas abaixo, com a data de cada coleta. Onde uma fonte ainda não foi coletada, a tela avisa em vez de mostrar números de exemplo.`),mount:r.mount}}}
/* arrecadação e indicadores: a parte de demonstração fica escondida até confirmar os dados oficiais (e sai) */
["arrecadacao","indicadores"].forEach(k=>{const _o=P[k];P[k]=(...a)=>{const r=_o(...a);if(!API.on)return r;return{html:r.html,mount(){const v=$("#view");v.classList.add("sd");r.mount&&r.mount();setTimeout(()=>v.classList.remove("sd"),5400)}}}});
addEventListener("hashchange",()=>{const v=$("#view");v&&v.classList.remove("sd")});

/* ---------- Início: todos os blocos com dados oficiais ---------- */

/* data informada pela fonte que cai no futuro (ex.: contrato do PNCP "assinado" em 2027): provável erro de digitação; mostra a data e avisa */
const dataFutura=d=>!!d&&String(d).slice(0,10)>new Date().toISOString().slice(0,10);
const dataContrato=d=>!d?"—":dataFutura(d)?`${fdr(d)} <span class="tag dt-conf" title="A data informada pela fonte está no futuro: provável erro de digitação no PNCP">data a conferir</span>`:fdr(d);
const quando=d=>{if(!d)return"";const x=new Date(String(d).slice(0,10)+"T12:00:00"),h=new Date();const dias=Math.round((h-x)/864e5);return dias<0?fd(String(d).slice(0,10)):dias===0?"hoje":dias===1?"ontem":dias<8?`há ${dias} dias`:fd(String(d).slice(0,10))};

/* ---------- sem fonte coletada: aviso claro em vez de números de exemplo ---------- */
demoComAviso=function(fn,args,msg){const r=fn(...args),t=(r.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)||[,""])[1],s=(r.html.match(/<div class="ph"><div><h1[^>]*>[\s\S]*?<\/h1><p>([\s\S]*?)<\/p>/)||[,""])[1];
 $("#view").innerHTML=`<div class="ph"><div><h1>${t}</h1>${s?`<p>${s}</p>`:""}</div></div>${indisp({motivo:msg})}`};
/* Relatórios na cópia dos dados: cada lista vira CSV no próprio navegador */
const REL_NOMES={"/parlamentares":"Parlamentares (Câmara, Senado e Assembleias)","/votacoes":"Votações do Congresso","/proposicoes":"Proposições apresentadas","/legislacao":"Leis e normas federais","/contratos":"Contratos publicados no PNCP","/obras":"Obras com recursos federais","/candidatos":"Candidatos eleitos (TSE)","/municipios":"Municípios: população, PIB e CAPAG","/empresas":"Fornecedores com cadastro na Receita","/dividas/devedores":"Maiores devedores da União (PGFN)","/recuperacao-judicial":"Empresas em recuperação judicial e falências"};
// colunas de cada arquivo: só as que interessam, em ordem de leitura e com nome em português (o resto, como id interno, fica de fora)
const REL_COLS={"/parlamentares":[["nome","Nome"],["partido","Partido"],["uf","UF"],["casa","Casa"],["em_exercicio","Em exercício"],["email","E-mail"]],
 "/votacoes":[["data","Data"],["casa","Casa"],["orgao","Órgão"],["descricao","Descrição"],["resultado","Resultado"],["secreta","Votação secreta"]],
 "/proposicoes":[["sigla_tipo","Tipo"],["numero","Número"],["ano","Ano"],["casa","Casa"],["ementa","Ementa"],["situacao","Situação"],["data_apresentacao","Data de apresentação"]],
 "/legislacao":[["tipo","Tipo"],["numero","Número"],["ano","Ano"],["data","Data"],["ementa","Ementa"],["esfera","Esfera"],["uf","UF"],["url_texto","Link do texto"]],
 "/contratos":[["data_assinatura","Data de assinatura"],["orgao","Órgão"],["esfera","Esfera"],["uf","UF"],["municipio","Município"],["fornecedor","Fornecedor"],["cnpj_fornecedor","CNPJ do fornecedor"],["objeto","Objeto"],["valor","Valor (R$)"],["vigencia_fim","Fim da vigência"],["numero_controle","Número de controle"],["cnpj_orgao","CNPJ do órgão"]],
 "/obras":[["nome","Obra"],["uf","UF"],["situacao","Situação"],["tipo","Tipo"],["executor","Executor"],["valor_previsto","Valor previsto (R$)"],["valor_federal","Valor federal (R$)"],["inicio_previsto","Início previsto"],["fim_previsto","Fim previsto"],["natureza","Natureza"],["especie","Espécie"],["descricao","Descrição"]],
 "/candidatos":[["ano","Ano"],["nome","Nome"],["nome_urna","Nome de urna"],["partido","Partido"],["cargo","Cargo"],["uf","UF"],["unidade","Unidade"],["resultado","Resultado"],["situacao_candidatura","Situação da candidatura"],["numero","Número"],["genero","Gênero"],["instrucao","Instrução"],["ocupacao","Ocupação"]],
 "/municipios":[["nome","Cidade"],["uf","UF"],["codigo_ibge","Código IBGE"],["populacao","População"],["populacao_ano","Ano da população"],["pib","PIB (R$)"],["pib_ano","Ano do PIB"],["capag","Nota CAPAG"],["microrregiao","Microrregião"]],
 "/empresas":[["razao_social","Razão social"],["nome_fantasia","Nome fantasia"],["documento","CNPJ"],["uf","UF"],["municipio","Município"],["setor","Setor"],["cnae_descricao","Atividade"],["situacao","Situação"],["socios","Sócios"],["total_contratos","Total em contratos públicos (R$)"]],
 "/recuperacao-judicial":[["razao_social","Razão social"],["nome_fantasia","Nome fantasia"],["documento","CNPJ"],["tipo","Situação"],["uf","UF"],["municipio","Município"],["porte","Porte"],["capital_social","Capital social (R$)"],["cnae_descricao","Atividade"],["data_situacao_especial","Data da situação"],["situacao_cadastral","Situação no CNPJ"]]};
const REL_GRUPOS=[["Congresso e leis","Quem são os parlamentares, o que votaram, os projetos e as leis.",["/parlamentares","/votacoes","/proposicoes","/legislacao"]],["Eleições","Quem foi eleito (TSE).",["/candidatos"]],
 ["Contratos, obras e empresas","Para quem o governo paga e o que ele constrói.",["/contratos","/obras","/empresas"]],["Dívidas e empresas em crise","Quem deve à União e quem está em recuperação judicial ou faliu.",["/dividas/devedores","/recuperacao-judicial"]],["Cidades","População, PIB e saúde fiscal de cada município.",["/municipios"]]];
const REL_TXT={F:"Federal",E:"Estadual",M:"Municipal",camara:"Câmara dos Deputados",senado:"Senado Federal"};
function csvDe(itens,cam){const bonito=k=>k.replace(/_/g," ").replace(/^./,x=>x.toUpperCase());
 let cols=(REL_COLS[cam]||[]).filter(([k])=>itens.some(o=>o[k]!=null));
 if(!cols.length){const ks=[...new Set(itens.flatMap(o=>Object.keys(o).filter(k=>(o[k]==null||typeof o[k]!=="object")&&!/^(id|registro_id|id_externo|atualizado_em|normalizado_em)$/.test(k))))];cols=ks.map(k=>[k,bonito(k)])}
 const v=x=>{if(x==null)return"";if(typeof x==="boolean")return x?"Sim":"Não";if(typeof x==="number")return Number.isInteger(x)?String(x):x.toFixed(2).replace(".",",");
  x=String(x);if(/^\d{4}-\d{2}-\d{2}/.test(x))return x.slice(8,10)+"/"+x.slice(5,7)+"/"+x.slice(0,4);return REL_TXT[x]||x},
  c=x=>{x=v(x).replace(/\s+/g," ").trim();return/[;"]/.test(x)?`"${x.replace(/"/g,'""')}"`:x};
 return"\ufeff"+cols.map(([,t])=>t).join(";")+"\n"+itens.map(o=>cols.map(([k])=>c(o[k])).join(";")).join("\n")}
const REL_FILTRO={ordenar:{valor:"maiores valores",data:"mais recentes"},eleitos:{true:"só eleitos"},tipo:null};
const relRotulo=b=>{const l=Object.entries(b).map(([k,v])=>k==="ordenar"?(REL_FILTRO.ordenar[v]||v):k==="eleitos"?(v==="true"||v===true?"só eleitos":""):k==="tipo"?({recuperacao_judicial:"Recuperação judicial",falencia:"Falências"}[v]||v):k==="cargo"?String(v).split(",").map(c=>tit(c.trim())).join(" e ").replace("Deputado Estadual e Deputado Distrital","Deputados estaduais e distritais"):k==="casa"?(REL_TXT[v]||v):k==="situacao"?v:`${k}: ${v}`).filter(Boolean);return l.join(" · ")||"Todas (as mais recentes da cópia)"};
const relArquivo=(cam,b)=>"brasilplus_"+(REL_NOMES[cam]||cam).split("(")[0].normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/-$/,"")+(Object.keys(b).length?"_"+relRotulo(b).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/-$/,""):"")+".csv";
{const _r5=P.relatorios;P.relatorios=(...a)=>{if(!(API.on&&API.snap))return _r5(...a);const m=SNAP.m||{},bases=[];
 Object.entries(m.bases||{}).forEach(([cam,bs])=>{if(!REL_NOMES[cam])return;bs.forEach(b=>{const k=snapChave(cam,b),t=(m.totais||{})[k];bases.push({cam,b,k,n:t?t.na_copia:null,tot:t?t.no_banco:null,rot:relRotulo(b)})})});
 const grupos=REL_GRUPOS.map(([t,d,cs])=>[t,d,bases.filter(x=>cs.includes(x.cam)&&x.n!==0).sort((x,y)=>cs.indexOf(x.cam)-cs.indexOf(y.cam))]).filter(g=>g[2].length);
 return{html:`<div class="ph"><div><h1>Relatórios e Dados</h1><p>Baixe os dados em planilha, prontos para abrir no Excel.</p></div></div>
 <div class="panel"><div class="filters" style="margin:0"><input id="relq" placeholder="Procurar um arquivo (ex.: contratos, obras, eleitos)" style="flex:1;min-width:200px" autocomplete="off"></div></div>
 ${grupos.map(([t,d,l])=>`<div class="panel mt rel-g"><h2>${esc(t)}</h2><p class="small muted" style="margin:0 0 6px">${esc(d)}</p>${l.map(x=>`<div class="rel-l" data-t="${esc(snapNorm(REL_NOMES[x.cam]+" "+x.rot))}"><div class="rel-n"><b>${esc(REL_NOMES[x.cam])}</b><small>${esc(x.rot)}</small></div><span class="rel-q">${x.n==null?"":nf(x.n)+(x.n===1?" linha":" linhas")+(x.tot&&x.tot>x.n?` (de ${nf(x.tot)})`:"")}</span><button class="btn" type="button" data-csv="${esc(x.k)}" data-cam="${esc(x.cam)}" data-b='${esc(JSON.stringify(x.b))}'>Baixar</button></div>`).join("")}</div>`).join("")}
 <p class="small muted" style="margin:10px 0 0">Cópia gerada em ${esc(dataCopia())}. Separador ponto e vírgula, acentos em UTF-8. Listas grandes têm na cópia uma parte das linhas; pelo servidor BRASIL+ saem completas.</p>`,
 mount(){$("#relq").oninput=e=>{const q=snapNorm(e.target.value.trim());document.querySelectorAll(".rel-l").forEach(l=>l.hidden=!!q&&!l.dataset.t.includes(q));document.querySelectorAll(".rel-g").forEach(g=>g.hidden=![...g.querySelectorAll(".rel-l")].some(l=>!l.hidden))};
  document.querySelectorAll("#view [data-csv]").forEach(b=>b.onclick=async()=>{b.disabled=true;try{const v=await snapLer(b.dataset.csv);const it=(v&&v.itens)||[];
   const nome=relArquivo(b.dataset.cam,JSON.parse(b.dataset.b||"{}")),blob=new Blob([csvDe(it,b.dataset.cam)],{type:"text/csv;charset=utf-8"});
   // dentro do visualizador do claude.ai o download passa pela confirmação dele; fora dele, link comum
   const dl=window.claude&&window.claude.use?await window.claude.use("downloads").catch(()=>null):null;
   if(dl){try{await dl.save({filename:nome,data:blob})}catch(e){if(e&&e.code!=="declined")toast(e.code==="rate_limited"?"Já há um download esperando confirmação.":"Download indisponível aqui.")}}
   else{const url=URL.createObjectURL(blob);const l=document.createElement("a");l.href=url;l.download=nome;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}}
  catch(e){toast("Não foi possível gerar o arquivo: "+(e.message||e))}b.disabled=false})}}}}

/* Relatórios e Dados: situação das fontes e uso da pesquisa na internet da IA (limites e custo estimado) */
{const _r6=P.relatorios;P.relatorios=(...a)=>{const r=_r6(...a);const m0=r.mount;
 return{html:r.html+`<div class="panel mt" id="iaUsoPainel" hidden><h2>Uso da pesquisa na internet (IA)</h2><div id="iaUsoCorpo" class="small muted">Carregando…</div></div>`,
 mount(){m0&&m0();
  /* a situação das fontes agora fica na Administração › Bots */
  if(document.getElementById("fsPainel"))apiGet("/fontes/status").then(d=>{const ordem={falhando:0,sem_coleta_boa:1,ok:2,nunca_coletada:3};const f=[...(d.fontes||[])].sort((x,y)=>(ordem[x.situacao]??9)-(ordem[y.situacao]??9)||x.tarefa.localeCompare(y.tarefa)),rs=d.resumo||{};const rot={ok:"Funcionando",falhando:"Última coleta falhou",sem_coleta_boa:"Sem coleta boa ainda",nunca_coletada:"Ainda não coletada"};
   const cor={ok:"#1BAF7A",falhando:"#EB6834",sem_coleta_boa:"#F5A524",nunca_coletada:"#98A2B3"};
   $("#fsCorpo").innerHTML=`<div class="kpis" style="margin-bottom:10px">${Object.keys(rot).map(k=>`<div class="kpi"><span><i style="font-style:normal;color:${cor[k]}">●</i> ${rot[k]}</span><strong>${nf(rs[k]||0)}</strong></div>`).join("")}</div>`+
    table([["Fonte",x=>esc(x.tarefa)],["Situação",x=>`<span style="color:${cor[x.situacao]}">●</span> ${esc(rot[x.situacao]||x.situacao)}`],["Última coleta boa",x=>x.ultima_ok?x.ultima_ok.replace("T"," "):"—"],["Idade",x=>x.horas_desde_ok==null?"—":x.horas_desde_ok<48?nf(Math.round(x.horas_desde_ok))+" h":nf(Math.round(x.horas_desde_ok/24))+" dias","n"],["Itens",x=>x.itens_ultima_ok==null?"—":nf(x.itens_ultima_ok),"n"]],f)+`<p class="small muted" style="margin:8px 0 0">${esc(d.aviso||"")}</p>`}).catch(()=>{$("#fsPainel").hidden=true});
  if(API.on&&!API.snap)apiGet("/ia/uso?dias=14").then(d=>{if(!d||!d.disponivel)return;$("#iaUsoPainel").hidden=false;const l=d.limites||{};
   $("#iaUsoCorpo").innerHTML=`<div class="kpis"><div class="kpi"><span>Gasto estimado hoje</span><strong>US$ ${(d.gasto_hoje_usd||0).toFixed(2).replace(".",",")}</strong></div><div class="kpi"><span>Teto por dia</span><strong>${d.orcamento_dia_usd?"US$ "+d.orcamento_dia_usd.toFixed(2).replace(".",","):"sem teto"}</strong></div><div class="kpi"><span>Por pessoa</span><strong>${nf(l.por_ip_minuto)}/min · ${nf(l.por_ip_dia)}/dia</strong></div></div>`+
    (d.dias&&d.dias.length?table([["Dia",x=>x.dia],["Chamadas",x=>nf(x.chamadas),"n"],["Erros",x=>nf(x.erros),"n"],["Barradas pelo limite",x=>nf(x.bloqueadas),"n"],["Custo estimado",x=>"US$ "+x.custo_usd.toFixed(2).replace(".",","),"n"]],d.dias):'<p class="small muted">Ainda sem uso registrado.</p>')+`<p class="small muted" style="margin:8px 0 0">${esc(d.aviso||"")}</p>`}).catch(()=>{})}}}}


/* ---------- ficha do estado: as eleições gerais mais recentes (no original o botão "Eleições" não levava a lugar nenhum) ---------- */
{const _u6=P.uf;P.uf=(id,g)=>{const r=_u6(id,g);if(!API.on)return r;return{html:r.html,mount(){const x=r.mount&&r.mount();eleicoesUF((UF[id]||UF.SP).uf);return x}}}}
async function eleicoesUF(uf){const box=$("#ufEl");if(!box)return;
 try{const ano=((await apiGet("/eleicoes/anos"))||[]).find(a=>a%4===2);if(!ano)throw 0;
  const le=(cargo,t)=>apiGet(`/eleicoes/${ano}/${uf}?cargo=${cargo}&turno=${t}`).catch(()=>null);
  const [p2,p1,g2,g1,s1]=await Promise.all([le("PRESIDENTE",2),le("PRESIDENTE",1),le("GOVERNADOR",2),le("GOVERNADOR",1),le("SENADOR",1)]);
  const tem=x=>x&&(x.mais_votados||[]).some(c=>c.votos),el=$("#ufEl");if(!el)return;
  const bloco=(t,d,n,sub)=>{if(!tem(d))return"";const l=d.mais_votados.slice(0,n);l.forEach(c=>{ELCAND[c.sq_candidato]={...c,uf,ano,cargo:d.cargo}});
   return`<div class="panel uel"><h3>${t} <small>${sub}</small></h3>${l.map(c=>`<a class="uel-l" href="#/candidato/${esc(c.sq_candidato)}"><span class="uel-n"><b>${esc(tit(c.nome))}</b> ${sigla(c.partido)}${/^ELEITO/.test(c.situacao||"")?' <em class="tag sit-ex">eleito</em>':""}</span><span class="bar"><i style="width:${Math.min(100,c.percentual||0)}%;background:${corPart(c.partido)}"></i></span><b class="uel-v">${pctN(c.percentual)}</b></a>`).join("")}</div>`};
  const pr=tem(p2)?p2:p1,go=tem(g2)?g2:g1,qual=x=>x===p2||x===g2?"2º turno":"1º turno";
  const h=bloco("Presidente",pr,tem(p2)?2:3,`votos do estado, ${qual(pr)} de ${ano}`)+bloco("Governador",go,tem(g2)?2:3,`${qual(go)} de ${ano}`)+bloco("Senadores",s1,Math.max(3,(s1&&s1.eleitos_total||0)+1),`os mais votados em ${ano}`);
  const v=tem(go)&&(go.eleitos||[])[0],pv=tem(pr)&&pr.mais_votados[0];
  el.innerHTML=h?`<p class="frase">${pv?`Para presidente, o mais votado no estado foi <b>${esc(tit(pv.nome))}</b> (${esc(pv.partido||"")}).`:""}${v?` Para governador, venceu <b>${esc(tit(v.nome))}</b> (${esc(v.partido||"")}).`:""}</p><div class="uel-g">${h}</div><p style="margin:10px 0 0"><a href="#/eleicoes">Ver todos os cargos, os anos anteriores e o mapa por cidade ›</a></p>`:rvazio("Os resultados deste estado ainda não foram coletados.")}
 catch(e){const el=$("#ufEl");if(el)el.innerHTML=rvazio("Os resultados das eleições não puderam ser lidos agora.")}}
