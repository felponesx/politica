/* ---------- capa: os mesmos blocos do original, só com dados oficiais ----------
   Cada bloco diz em uma linha o que o número é. Enquanto o dado não chega, aparece "carregando", nunca um exemplo. */
const CAPA_MET={
 reg:["Regiões","Quanto os governos dos estados gastaram em cada região","#/gastos"],
 gasto:["Gasto do estado","Quanto o governo de cada estado gastou","#/gastos/estados"],
 pc:["Gasto por habitante","O gasto do governo do estado dividido pelas pessoas que moram nele","#/gastos/estados"],
 pop:["População","Quantas pessoas moram em cada estado","#/populacao"],
 vio:["Violência","Homicídios para cada 100 mil habitantes, em 12 meses","#/seguranca"],
 contratos:["Contratos","Contratos públicos publicados no portal nacional (PNCP)","#/empresas/contratos"],
 obras:["Obras","Obras com dinheiro federal lidas no cadastro (até 4 mil por estado; em 14 estados existem mais)","#/obras"],
 arr:["Impostos pagos","Tributos federais pagos em cada estado","#/arrecadacao"],
 ret:["Dinheiro que voltou","Quanto a União repassou ao governo de cada estado","#/arrecadacao"],
 dclr:["Dívida do estado","Quanto o governo de cada estado deve","#/dividas/estados"]};
Object.assign(METRICS,{gasto:["Gasto do governo do estado",u=>u.gasto||0,brl],pc:["Gasto por habitante",u=>u.pc||0,v=>"R$ "+nf(Math.round(v))],contratos:["Contratos públicos",u=>u.contratos||0,nf],obras:["Obras com dinheiro federal",u=>u.obras||0,nf],
 arr:["Tributos federais pagos",u=>u.arr||0,brl],ret:["Repasses da União",u=>u.ret||0,brl],dclr:["Dívida do governo do estado",u=>u.dcl||0,brl]});
let CAPA_ANO={};
/* estado a partir da localização do aparelho (a conta é feita aqui, nada é enviado) */
const GEOP={minx:-73.987573,maxy:5.270855,k:0.9692792424269445,sx:14.883704430982492};
function ufPorCoord(lat,lon){const x=(lon-GEOP.minx)*GEOP.k*GEOP.sx,y=(GEOP.maxy-lat)*GEOP.sx;
 const dentro=(pts)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const[xi,yi]=pts[i],[xj,yj]=pts[j];if(((yi>y)!==(yj>y))&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
 for(const u of UFS){for(const poly of GEO.p[u.uf].split("M").filter(Boolean)){const n=poly.replace(/Z/g,"").split("L").map(t=>t.trim().split(/\s+/).map(Number));if(dentro(n))return u.uf}}return null}
const capaReg=f=>Object.fromEntries(Object.keys(REG).map(r=>[r,UFS.filter(u=>u.reg===r).reduce((a,u)=>a+(f(u)||0),0)]));
function vbars(obj,fmt){const W=460,H=190,ks=Object.keys(REG),mx=Math.max(...ks.map(k=>obj[k]))||1,bw=58,gap=(W-bw*5)/5,pos=rankPos(ks.map(k=>[k,obj[k]]));
return`<div class="vb"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Comparação entre regiões">${ks.map((k,i)=>{const v=obj[k],h=v/mx*120,x=gap/2+i*(bw+gap),y=150-h;return`<rect class="vb-r" style="--d:${(i*.12).toFixed(2)}s" x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${rankCor(pos[i],ks.length)}"><title>${REG[k]}: ${fmt(v)}</title></rect><text class="vb-t" style="--d:${(.9+i*.12).toFixed(2)}s" x="${x+bw/2}" y="${y-7}" text-anchor="middle" font-size="11" fill="var(--ink2)"${pos[i]<3?' font-weight="600"':""}>${fmt(v)}</text><text x="${x+bw/2}" y="${H-12}" text-anchor="middle" font-size="11.5" fill="var(--ink)">${REG[k]}</text>`}).join("")}<line x1="0" x2="${W}" y1="150.5" y2="150.5" stroke="var(--line)"/></svg></div>`}
function ring(items,center,sub){const cp=coresPizza(items);items.forEach((it,k)=>it[2]=cp[k]);const tot=items.reduce((a,b)=>a+b[1],0)||1,r=50,C=2*Math.PI*r;let off=0;
const segs=items.map(it=>{const len=it[1]/tot*C,el=`<circle r="${r}" cx="64" cy="64" fill="none" stroke="${it[2]}" stroke-width="12" stroke-dasharray="${Math.max(0,len-2)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 64 64)"/>`;off+=len;return el}).join(""),mid="pzm"+(++LC_N);
return`<svg viewBox="0 0 128 128" width="140" height="140" style="flex:none" class="pz pz-svg" role="img" aria-label="${esc(items.map(x=>x[0]+": "+x[1]).join("; "))}"><mask id="${mid}"><circle cx="64" cy="64" r="${r}" fill="none" stroke="#fff" stroke-width="18" pathLength="1" class="an-l an-pz" transform="rotate(-90 64 64)"/></mask><circle r="${r}" cx="64" cy="64" fill="none" stroke="var(--line2)" stroke-width="12"/><g mask="url(#${mid})">${segs}</g><text x="64" y="66" text-anchor="middle" font-size="19" font-weight="600" fill="var(--navy)" class="an-f" style="--d:1.6s">${center}</text><text x="64" y="82" text-anchor="middle" font-size="8.5" fill="var(--muted)" class="an-f" style="--d:1.75s">${sub}</text></svg>`}
const capaCard=(icon,l,v,sub,href)=>`<a class="panel kc" href="${href}"><div class="ico">${hi(icon)}</div><div class="l">${l}</div><div class="v">${v}</div><div class="s">${sub}</div></a>`;
const capaMes=d=>{const m=/^(\d{4})-(\d{2})/.exec(d||"");return m?["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][m[2]-1]+"/"+m[1]:""};
/* contador: anda do número lido na fonte até agora, no ritmo que ela publica */
function capaMedidor(cls,t,sub){return`<div class="panel meter2 ${cls}"><div class="m-h"><span class="m-dot"></span><h2>${t}</h2><span class="small muted">desde 1º de janeiro</span></div><p class="m-oq">${sub}</p><div class="m-v" data-nocount>carregando…</div>
<div class="m-grid" data-nocount><div><span>Por segundo</span><b class="mS">—</b></div><div><span>Hoje</span><b class="mD">—</b></div><div><span>Por habitante no ano</span><b class="mP">—</b></div></div><div class="m-bar"></div><div class="m-leg"></div></div>`}
function capaLiga(el,o){if(!el)return;if(!o||!o.ao_vivo){el.querySelector(".m-v").textContent="sem leitura agora";return}
 const base=o.ao_vivo.base,tx=o.ao_vivo.taxa,q=new Date(o.ao_vivo.quando).getTime(),pop=UFS.reduce((a,u)=>a+(u.pop||0),0),v=el.querySelector(".m-v"),d=el.querySelector(".mD"),p=el.querySelector(".mP");
 el.querySelector(".mS").textContent=brl(tx);
 const anda=()=>{if(!el.isConnected)return;const t=Date.now(),n=base+tx*(t-q)/1000,h=new Date();h.setHours(0,0,0,0);v.textContent="R$ "+Math.floor(n).toLocaleString("pt-BR");d.textContent=brl(tx*(t-h)/1000);p.textContent=pop?"R$ "+nf(Math.round(n/pop)):"—";setTimeout(()=>requestAnimationFrame(anda),90)};anda();
 el.querySelector(".m-bar").innerHTML=stack(o.partes.map(x=>x[1]),o.partes.map(x=>x[0]),o.partes.map(x=>x[2]),8);
 el.querySelector(".m-leg").innerHTML=o.partes.map(x=>`<span><i style="background:${x[2]}"></i>${x[0]} ${x[1].toLocaleString("pt-BR",{maximumFractionDigits:1})}%</span>`).join("")}

P.inicio=()=>{let met="reg",reg="",cm="desp";const ano=new Date().getFullYear();
const CMP={desp:["Gasto dos estados",u=>u.gasto,brl,"Quanto os governos dos estados gastaram"],pc:["Por habitante",null,v=>"R$ "+nf(Math.round(v)),"O mesmo gasto dividido pelas pessoas que moram na região"],contratos:["Contratos",u=>u.contratos,nf,"Contratos públicos publicados no PNCP"],obras:["Obras",u=>u.obras,nf,"Obras com dinheiro federal lidas no cadastro (até 4 mil por estado)"]};
return{html:`<div class="home"><div class="hl">
<section class="hero2"><div><h1>Informação pública,<strong>de todos os lugares.</strong></h1><p>Explore, pesquise e acompanhe os dados públicos de todo o Brasil em um só lugar.</p></div>
<svg class="outline" viewBox="-4 -4 ${GEO.w+8} ${GEO.h+8}" width="150" aria-hidden="true"><path d="${GEO.o}"/></svg>
<div class="hstats"><a class="hstat" href="#/orgaos">${hi("orgaos")}<div>União<br><b>38</b> órgãos principais</div></a><a class="hstat" href="#/gastos/estados">${hi("mapa")}<div>Estados e DF<br><b>27</b> unidades</div></a><a class="hstat" href="#/populacao">${hi("pin")}<div>Municípios<br><b>5.571</b> cidades</div></a></div></section>

<div class="panel" id="hmapcard"><div id="hmapmain" class="zmain"><div class="hd"><div><h2>Mapa do Brasil</h2><p id="hmsub"></p></div><select id="hreg" class="cardfoot-sel" hidden><option value="">Brasil</option>${Object.entries(REG).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></div>
<div class="segj-grupos" style="margin-bottom:10px"><div class="segj-w"><span class="segj-l">Mostrar</span><div class="seg segj" id="hmet">${Object.entries(CAPA_MET).map(([k,m],i)=>`<button data-m="${k}" class="${i?"":"on"}"${k==="vio"?" hidden":""}>${m[0]}</button>`).join("")}</div></div></div>
<div class="mapwrap mapbig"><div id="hmap"></div><div id="hside" class="zside"></div></div>
<div class="cardfoot"><span class="small muted" id="hmleg"></span><a class="small" href="#/gastos" id="hmlink">Ver detalhes</a></div></div><div id="hstate" style="display:none"></div></div>
<div class="meters">${capaMedidor("imp","Impostômetro",`Quanto já foi pago de imposto no Brasil em ${ano}`)}${capaMedidor("gas","Gastômetro",`Quanto os governos já gastaram em ${ano}`)}</div>
<p class="small muted m-note" id="hmNota"><a href="#/fontes">Fontes</a></p>
<div class="kgrid kgrid4" id="hcards">${rload()}</div>
<div class="r1"><div class="panel"><div class="hd"><div><h2>Comparativo entre regiões</h2><p id="cmpsub"></p></div><a href="#/comparar">Comparar</a></div>
<div class="seg" id="cmpseg">${Object.entries(CMP).map(([k,v])=>`<button data-c="${k}" class="${k===cm?"on":""}">${v[0]}</button>`).join("")}</div><div id="cmpc"></div></div>
<div class="panel" id="hprop"><div class="hd"><div><h2>O que o Congresso está propondo</h2></div><a href="#/leis/projetos">Ver todos</a></div>${rload()}</div></div>
<div class="panel" id="hsegcard" hidden></div>
<div class="panel recent"><div class="hd"><div><h2>Vistos recentemente</h2><p id="rsub"></p></div><a href="#/pessoas">Ver todos</a></div><div class="rgrid" id="rgrid">${rload()}</div></div>
<div class="r1 rup"><div class="panel" id="hult"><div class="hd"><h2>Últimas atualizações</h2><a href="#/agora">Ver todas</a></div>${rload()}</div>
<div class="panel"><div class="hd"><div><h2>Imposto e retorno do seu estado</h2><p>O que foi pago em tributos federais e o que voltou</p></div><a href="#/arrecadacao">Ver todos</a></div>
<div class="hloc"><span id="hloc"></span><button type="button" class="btn" id="hlocBtn">${hi("pin")} Usar minha localização</button></div>
<select id="harr" aria-label="Estado" class="filters" style="border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--surface);width:100%;margin-bottom:12px">${UFS.slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(u=>`<option value="${u.uf}">${u.nome}</option>`).join("")}</select><div id="harrv"></div></div>
</div>
<div class="quick"><div class="panel learn"><b>De onde vêm os números do Brasil+</b><p>Tudo aqui sai de fontes públicas, com data e link. Veja como cada número é coletado.</p><a class="small" href="#/fontes">Ver as fontes</a></div></div>
</div></div>`,
mount(){
 /* mapa */
 const soma=f=>capaReg(f);
 const dm=()=>{const[n,oq,href]=CAPA_MET[met],an=["reg","gasto","pc"].includes(met)?CAPA_ANO.gasto:["arr","ret"].includes(met)?CAPA_ANO.fluxo:"";HOMEZ.sec={vio:"seguranca",gasto:"gastos",pc:"gastos",contratos:"contratos",obras:"obras",arr:"arrecadacao",ret:"arrecadacao",dclr:"dividas"}[met]||null;
  $("#hmsub").textContent=`${oq}${an?` em ${an}`:""}. Toque em um estado para abrir a ficha dele.`;$("#hmlink").setAttribute("href",href);
  XF("#hmap").innerHTML=brMap(met==="reg"?null:met,null,reg,met==="reg"?{byRegion:true}:{legend:false});bindMap($("#hmap"),null,null,(u,el)=>showStateInline(u,el));
  if(met==="reg"){const V=soma(u=>u.gasto),T=Object.values(V).reduce((a,b)=>a+b,0)||1;
   XF("#hside").innerHTML=Object.keys(REG).map(k=>`<div class="rl" data-reg="${k}" role="button" tabindex="0" style="cursor:pointer;opacity:${!reg||reg===k?1:.4}"><i style="background:${REGCOL[k]}"></i><span>${REG[k]}</span><b>${brl(V[k])}</b><span>${(V[k]/T*100).toLocaleString("pt-BR",{maximumFractionDigits:1})}%</span></div>`).join("");
   document.querySelectorAll("#hside .rl").forEach(r=>r.onclick=()=>{reg=reg===r.dataset.reg?"":r.dataset.reg;dm()});$("#hmleg").textContent=""}
  else{const[nm,f,fm]=METRICS[met];const rows=UFS.slice().sort((a,b)=>f(b)-f(a)).slice(0,8);
   XF("#hside").innerHTML=`<div class="small muted" style="margin-bottom:6px">Maiores valores</div>`+hbars(rows.map(u=>[u.nome,f(u),"#/uf/"+u.uf]),{fmt:fm});$("#hmleg").innerHTML=legFaixas(faixasDe(UFS.map(f)),fm)}};
 dm();document.querySelectorAll("#hmet button").forEach(b=>b.onclick=()=>{met=b.dataset.m;reg="";document.querySelectorAll("#hmet button").forEach(x=>x.classList.toggle("on",x===b));dm()});
 /* comparativo */
 const dc=()=>{const[n,f,fm,oq]=CMP[cm];const g=soma(u=>u.gasto),p=soma(u=>u.pop),o=cm==="pc"?Object.fromEntries(Object.keys(REG).map(r=>[r,p[r]?g[r]/p[r]:0])):soma(f);$("#cmpc").innerHTML=vbars(o,fm);$("#cmpsub").textContent=oq+(["desp","pc"].includes(cm)&&CAPA_ANO.gasto?` em ${CAPA_ANO.gasto}`:"")};dc();
 document.querySelectorAll("#cmpseg button").forEach(b=>b.onclick=()=>{cm=b.dataset.c;document.querySelectorAll("#cmpseg button").forEach(x=>x.classList.toggle("on",x===b));dc()});
 /* contadores */
 apiGet("/contadores").then(c=>{const i=c.impostometro,g=c.gastometro,P=i&&i.partes_pct||{},E=g&&g.por_esfera,T=E?Object.values(E).reduce((a,x)=>a+x,0):0;
  capaLiga($(".meter2.imp"),i&&{...i,partes:[["Federal",P.federal,"#2F6FED"],["Estados e municípios",P.estados_municipios,"#1BAF7A"]].filter(x=>x[1])});
  capaLiga($(".meter2.gas"),g&&{...g,partes:E?[["U","União","#EB6834"],["E","Estados","#F5A524"],["M","Municípios","#2F6FED"],["EM","Estados e municípios","#2F6FED"]].filter(x=>E[x[0]]).map(x=>[x[1],E[x[0]]/T*100,x[2]]):[]});
  const L=[i&&i.ao_vivo&&["Impostômetro (ACSP)",i.ao_vivo.quando],g&&g.ao_vivo&&["Gasto Brasil (CACB/ACSP)",g.ao_vivo.quando]].filter(Boolean),n=$("#hmNota");
  if(n&&L.length)n.innerHTML=`Estimativa ao vivo a partir do último número publicado: ${L.map(x=>`${x[0]}, ${new Date(x[1]).toLocaleDateString("pt-BR")}`).join("; ")}. <a href="#/fontes">Fontes</a>`}).catch(()=>document.querySelectorAll(".meter2 .m-v").forEach(e=>e.textContent="sem leitura agora"));
 /* quatro números */
 apiGet("/economia?nomes=ibovespa,ipca_mes,ipca_12m,selic,salario_minimo,balanca_saldo,balanca_export,balanca_import,pib_var_anual,dolar,desemprego").catch(()=>({series:{}})).then(e=>{const s=e.series||{},u=k=>s[k]&&s[k].ultimo,a=k=>s[k]&&s[k].doze_meses_antes,pc=v=>v.toLocaleString("pt-BR",{maximumFractionDigits:1})+"%",c=$("#hcards");if(!c)return;
  const era=k=>a(k)?` · era ${pc(a(k).valor)} um ano antes`:"";
  c.innerHTML=(u("ipca_12m")?capaCard("trend","Inflação em 12 meses",pc(u("ipca_12m").valor),`quanto os preços subiram até ${capaMes(u("ipca_12m").data)}${era("ipca_12m")}`,"#/indicadores"):"")+(u("desemprego")?capaCard("pessoas","Desemprego",pc(u("desemprego").valor),`quem procura trabalho e não acha, ${capaMes(u("desemprego").data)}${era("desemprego")}`,"#/social"):"")
   +capaCard("obras","Obras com dinheiro federal",nf(UFS.reduce((t,x)=>t+(x.obras||0),0)),"lidas no ObrasGov.br, até 4 mil por estado","#/obras")+capaCard("arrecadacao","Tributos federais pagos",brl(UFS.reduce((t,x)=>t+(x.arr||0),0)),`em ${CAPA_ANO.fluxo||""}, Receita Federal`,"#/arrecadacao")});
 /* propostas */
 snapOuApi("/inicio/proposicoes").then(R=>{const b=$("#hprop");if(!b)return;if(!R||!R.total)throw 0;const NT={PL:"Projetos de lei",REQ:"Requerimentos",RIC:"Pedidos de informação",PEC:"Mudanças na Constituição",PLP:"Leis complementares",PDL:"Decretos do Congresso",MPV:"Medidas provisórias",INC:"Indicações",PLN:"Projetos de orçamento"};
  const it=Object.entries(R.por_tipo).sort((x,y)=>y[1]-x[1]).slice(0,5).map(([k,n])=>[NT[k]||k,n,""]);const rg=ring(it,nf(R.total),"propostas");
  b.innerHTML=`<div class="hd"><div><h2>O que o Congresso está propondo</h2><p>As ${nf(R.total)} propostas mais recentes${R.data_min&&R.data_max?`, de ${fd(R.data_min.slice(0,10))} a ${fd(R.data_max.slice(0,10))}`:""}</p></div><a href="#/leis/projetos">Ver todas</a></div><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">${rg}<div style="flex:1;min-width:190px">${it.map(x=>`<div class="pl"><i style="background:${x[2]}"></i><span>${esc(x[0])}</span><b>${nf(x[1])}</b><span>${pct0(x[1]/R.total*100)}</span></div>`).join("")}</div></div>`}).catch(()=>{const b=$("#hprop");if(b)b.innerHTML=`<div class="hd"><h2>O que o Congresso está propondo</h2><a href="#/leis/projetos">Ver todas</a></div>${rvazio("Sem dados agora.")}`});
 /* segurança */
 segDados().then(d=>{const B=d.brasil||{},o=B.ocorrencias||{},p=B.prisional||{},ref=segRefs(d),n1=v=>v.toLocaleString("pt-BR",{maximumFractionDigits:1});let k=0;UFS.forEach(u=>{u.vio=gv(d.estados[u.uf],"ocorrencias","taxa_homicidio")??gv(d.estados[u.uf],"violencia","taxa_mvi");if(u.vio!=null)k++});
  const vb=document.querySelector('#hmet button[data-m="vio"]');if(vb&&k>=15)vb.hidden=false;const c=$("#hsegcard");if(!c)return;const kq=(t,v,e="")=>`<div class="kpi"><span>${t}</span><strong>${v}</strong>${e?`<em>${e}</em>`:""}</div>`;
  const K=[o.homicidios_por_dia!=null&&kq("Homicídios por dia",n1(o.homicidios_por_dia),`${n1(o.taxa_homicidio)} por 100 mil pessoas no ano`),p.populacao!=null&&kq("Pessoas presas",nf(p.populacao),`${n1(p.taxa_aprisionamento)} por 100 mil pessoas`),o.detidos_por_dia!=null&&kq("Presos por mandado, por dia",n1(o.detidos_por_dia)),gv(B,"efetivo","policiais_por_mil")!=null&&kq("Policiais",n1(B.efetivo.policiais_por_mil),"para cada mil pessoas")].filter(Boolean);
  if(!K.length)return;c.hidden=false;c.innerHTML=`<div class="hd"><div><h2>Segurança pública no Brasil</h2><p>${ref.ocorr?`Sinesp, ${ref.ocorr}`:""}${ref.prisional?`${ref.ocorr?"; ":""}presos: ${ref.prisional}`:""}</p></div><a href="#/seguranca">Ver tudo</a></div><div class="kpis kpis-c">${K.join("")}</div>`}).catch(()=>{});
 vistosInicio();capaUltimas();
 /* imposto e retorno do estado */
 const sel=$("#harr"),da=()=>{const uf=sel.value;$("#harrv").innerHTML=rload();apiGet(`/estados/${uf}/fluxo`).then(f=>{if(sel.value!==uf||!$("#harrv"))return;if(!f||f.status!=="ok"){$("#harrv").innerHTML=rvazio("Sem dados de arrecadação deste estado.");return}
   const ret=f.retornado||0,arr=f.arrecadado||0,r1=(f.retorno_por_real_arrecadado||0).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
   $("#harrv").innerHTML=`<p class="frase">De cada R$ 1 pago em tributos federais, voltaram <b>R$ ${r1}</b>.</p><div class="kpis3"><div class="kpi"><span>Pagou${CAPA_ANO.fluxo?" em "+CAPA_ANO.fluxo:""}</span><strong>${brl(arr)}</strong></div><div class="kpi"><span>Recebeu de volta</span><strong>${brl(ret)}</strong></div></div>`}).catch(e=>{if($("#harrv"))$("#harrv").innerHTML=rerro(e)})};
 const setUF=(uf,orig)=>{if(!UF[uf])return;sel.value=uf;da();$("#hloc").innerHTML=orig==="gps"?`${hi("pin")} Pela sua localização: <b>${UF[uf].nome}</b>`:orig==="salvo"?`Seu estado: <b>${UF[uf].nome}</b>`:"Escolha seu estado ou use a localização.";if(orig!=="padrao")try{localStorage.setItem("bm-uf",uf)}catch(e){}};
 let salvo=null;try{salvo=localStorage.getItem("bm-uf")}catch(e){}setUF(salvo||"SP",salvo?"salvo":"padrao");sel.onchange=()=>setUF(sel.value,"salvo");
 const localizar=()=>{if(!navigator.geolocation){$("#hloc").textContent="Este navegador não informa a localização. Escolha o estado.";return}$("#hloc").textContent="Buscando sua localização…";
  navigator.geolocation.getCurrentPosition(pos=>{const uf=ufPorCoord(pos.coords.latitude,pos.coords.longitude);if(uf)setUF(uf,"gps");else $("#hloc").textContent="Sua localização parece estar fora do Brasil. Escolha o estado."},()=>{$("#hloc").textContent="Não foi possível usar a localização. Escolha o estado na lista."},{timeout:9000,maximumAge:600000})};
 $("#hlocBtn").onclick=localizar}}};
P.mapa=()=>P.inicio();
/* resumo pronto que só existe na cópia dos dados; no servidor, conta a partir da lista */
const snapOuApi=async k=>API.snap?snapLer(k):todosItens("/proposicoes",4000).then(l=>{const c={};l.forEach(p=>c[p.sigla_tipo||"?"]=(c[p.sigla_tipo||"?"]||0)+1);const d=l.map(p=>p.data_apresentacao).filter(Boolean).sort();return{por_tipo:c,total:l.length,data_min:d[0]||null,data_max:d[d.length-1]||null}});
async function vistosInicio(){if(!$("#rgrid"))return;let l=vistosReais();const sub=l.length?"Deputados e senadores que você abriu por último":"Sugestões para começar: abra um perfil e ele aparece aqui";
 if(l.length<4){try{const[a,b]=await Promise.all([pessoasCasa("camara"),pessoasCasa("senado")]);const dia=new Date().toISOString().slice(0,10);
  const sug=[...a,...b].map(p=>[hs(dia+p.nome),p]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]).filter(p=>!l.some(v=>v.href===p.href));l=[...l,...sug].slice(0,4)}catch(e){}}
 if(!$("#rgrid"))return;$("#rsub").textContent=sub;$("#rgrid").innerHTML=l.slice(0,4).map(cardVistoReal).join("")||rvazio("Sem dados agora.")}
function capaUltimas(){const vz={itens:[]};Promise.all([apiGet("/votacoes?limit=2").catch(()=>vz),apiGet("/proposicoes?limit=1").catch(()=>vz),apiGet("/legislacao?limit=1").catch(()=>vz),apiGet("/contratos?ordenar=data&limit=1").catch(()=>vz)]).then(([v,p,n,ct])=>{const box=$("#hult");if(!box)return;
 const it=[...v.itens.map(x=>["projetos","Votação: "+(x.materia||"plenário"),(x.casa==="senado"?"Senado":"Câmara")+(x.resultado?" · "+x.resultado:""),x.data,"#/votacao/r"+x.id]),...p.itens.map(x=>["doc",`${x.sigla_tipo} ${x.numero}/${x.ano} apresentado`,String(x.ementa||"").slice(0,70),x.data_apresentacao,"#/projeto/r"+x.id]),
  ...n.itens.map(x=>["constituicao",rotNorma(x)+" publicada",String(x.ementa||"").slice(0,70),x.data,"#/norma/r"+x.id]),...ct.itens.map(x=>["contratos","Contrato publicado no PNCP",tit(String(x.orgao||x.objeto||"").slice(0,70)),x.data_assinatura||x.data_publicacao,"#/contrato/r"+x.id])].filter(x=>x[3]);
 box.innerHTML=`<div class="hd"><h2>Últimas atualizações</h2><a href="#/agora">Ver todas</a></div>`+(it.length?it.map(u=>`<a class="up" href="${u[4]}"><span class="q">${hi(u[0])}</span><div><b>${esc(u[1])}</b><span>${esc(u[2])}</span><span>${quando(u[3])}</span></div><svg class="ch" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="var(--muted)" stroke-width="1.8">${HI.chev}</svg></a>`).join(""):rvazio("Sem dados agora."))}).catch(()=>{})}
