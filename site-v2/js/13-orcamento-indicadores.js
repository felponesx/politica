/* ---------- Arrecadação e repasses › Cortes de gastos ---------- */
const ABAS_ORG=a=>`<div class="tabs" id="abasOrg" style="margin-top:0">${[["org","","Órgãos"],["cortes","cortes","Cortes de gastos"],["viagens","viagens","Viagens a serviço"],["fundos","fundos","Fundo eleitoral"]].map(([k,h,t])=>`<a class="tabl ${k===a?"on":""}" href="#/orgaos${h?"/"+h:""}">${t}</a>`).join("")}</div>`;
function telaCortes(){return{html:`<div id="ctrRes">${rload()}</div>`,
 mount(){apiGet("/cortes").then(D=>{const box=$("#ctrRes");if(!box)return;const anos=D.anos||[];if(!anos.length){box.innerHTML=rvazio("Os cortes ainda não foram coletados (coleta transparencia-orcamento).");return}
  const kp=(t,v,e="")=>`<div class="kpi"><span>${t}</span><strong>${v}</strong>${e?`<em>${e}</em>`:""}</div>`;
  box.innerHTML=`<div class="grid g2"><div class="panel"><h2>Quanto foi cortado em cada ano</h2><p class="small muted" style="margin:0 0 6px">Do orçamento federal aprovado, quanto ficou de fora quando o orçamento foi atualizado.</p>${anosChart(anos.map(a=>[a.ano,a.cortado]))}</div>
   <div class="panel"><h2>% do orçamento cortado em cada ano</h2>${anos.length>=2?lineChart([{n:"% cortado",v:anos.map(a=>a.percentual||0)}],anos.map(a=>String(a.ano)),{h:180,fmt:x=>x.toFixed(2).replace(".",",")+"%"}):rvazio("Precisa de mais de um ano.")}</div></div>
   <div class="panel mt"><div class="filters"><select id="ctrAno" data-pill="Ano">${anos.slice().reverse().map(a=>`<option>${a.ano}</option>`).join("")}</select></div><div id="ctrTab"></div><p class="small muted" style="margin:10px 0 0">${esc(D.nota)}</p></div>${RSRC()}`;
  const tabela=ano=>{const a=anos.find(x=>x.ano===+ano),l=D.itens[String(ano)]||[];if(!a)return;
   const top=l.slice(0,6).map(x=>[esc(x.nome),x.cortado]),resto=l.slice(6).reduce((t,x)=>t+x.cortado,0);if(resto>0)top.push(["Outros órgãos",resto]);
   $("#ctrTab").innerHTML=`<div class="kpis3" style="margin:12px 0">${kp("Aprovado",brl(a.inicial))}${kp("Atualizado",brl(a.atualizado))}${kp("Cortado",brl(a.cortado),a.percentual==null?"":pct0(a.percentual))}</div>
    <h3 class="seg-h">De quem foi cortado em ${a.ano}</h3>${top.length?donut(top):rvazio("Nenhum órgão teve o orçamento reduzido neste ano.")}
    <h3 class="seg-h">Órgão por órgão</h3>${l.length?`<div class="fl-box"><div class="fl-lista">${l.map((x,i)=>`<a class="fl-l${i>=10?" fl-x":""}"${i>=10?" hidden":""} href="#/orgao/r${x.codigo}"><span class="fl-n">${esc(x.nome)}</span><span class="fl-r">${brlR(x.cortado)}</span><span class="fl-s">${pct0(x.percentual_do_corte)} do total cortado em ${a.ano}</span></a>`).join("")}</div>${l.length>10?`<button type="button" class="btn fl-mais">Ver todos (${l.length})</button>`:""}</div>`:rvazio("Nenhum órgão teve o orçamento reduzido neste ano.")}`};
  tabela(anos[anos.length-1].ano);$("#ctrAno").onchange=e=>tabela(e.target.value)}).catch(e=>{const b=$("#ctrRes");if(b)b.innerHTML=e.status===404?rvazio("Os cortes ainda não foram coletados."):rerro(e)})}}}
{const _arr5=P.arrecadacao;P.arrecadacao=(t,...a)=>{if(t==="cortes"&&API.on){setTimeout(()=>location.replace("#/orgaos/cortes"),0);return{html:rload(),mount(){}}}return _arr5(t,...a)}}
{const _org5=P.orgaos;P.orgaos=(t,...a)=>{if(!API.on)return _org5(t,...a);
 if(t==="viagens"||t==="fundos"){const c=t==="viagens"?telaViagens():telaFundos();return{html:`<div class="ph"><div><h1>Órgãos</h1><p>${t==="viagens"?"Quanto o governo federal gasta com viagens de servidores, órgão por órgão.":"Quanto de dinheiro público cada partido recebeu para as campanhas."}</p></div></div>${ABAS_ORG(t)}${c.html}`,mount:c.mount}}
 if(t==="cortes"){const c=telaCortes();return{html:`<div class="ph"><div><h1>Órgãos</h1><p>Ministérios, tribunais, Congresso e demais órgãos federais: o que foi autorizado, pago e cortado.</p></div></div>${ABAS_ORG("cortes")}${c.html}`,mount:c.mount}}
 const r=_org5(t,...a);return{html:r.html,mount(){r.mount&&r.mount();const ph=document.querySelector("#view .ph");if(ph&&!document.getElementById("abasOrg"))ph.insertAdjacentHTML("afterend",ABAS_ORG("org"))}}}}
/* ---------- Indicadores (v2.1): bolsa, inflação, Selic, salário mínimo, balança comercial, PIB, dólar e desemprego — cada um com gráfico e tabela em linhas ---------- */
const nfD=(x,d=0)=>x.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
/* ---------- Indicadores › Impostos: alíquotas dos principais tributos (tabela curada, com a base legal de cada um) ---------- */
const ICMS_UF={AC:[19],AL:[20.5,"mais 1% do fundo de combate à pobreza (FECOEP); subiu de 19% para 20,5% em abril de 2026"],AP:[18],AM:[20],BA:[20.5],CE:[20],DF:[20],ES:[17],GO:[19],MA:[23],MT:[17],MS:[17],MG:[18],PA:[19],PB:[20],PR:[19.5],PE:[20.5],PI:[22.5],RJ:[22,"20% mais 2% do fundo de combate à pobreza (FECP)"],RN:[20],RS:[17],RO:[19.5],RR:[20],SC:[17],SP:[18],SE:[19,"mais 1% do fundo de combate à pobreza"],TO:[20]};
const IMP_GRUPOS=[
 ["Federais (pagos à União)",[
  ["Imposto de Renda, pessoa física","Tabela mensal de 2026: isento até R$ 2.428,80; 7,5% até R$ 2.826,65; 15% até R$ 3.751,05; 22,5% até R$ 4.664,68; 27,5% acima disso. Desde 2026, quem ganha até R$ 5.000 por mês não paga imposto (redutor), e há redução parcial até R$ 7.350.","27,5% (máxima)","Lei 15.270/2025","https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15270.htm"],
  ["INSS do empregado","Progressiva sobre o salário: 7,5% até R$ 1.621,00; 9% até R$ 2.902,84; 12% até R$ 4.354,27; 14% até o teto de R$ 8.475,55 (contribuição máxima de R$ 988,09).","7,5% a 14%","Portaria interministerial de reajuste de 2026 (Previdência e Fazenda)","https://www.gov.br/previdencia"],
  ["INSS da empresa (patronal)","Contribuição sobre a folha de pagamento, mais o seguro de acidente de trabalho (1% a 3%).","20% da folha","Lei 8.212/1991","https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm"],
  ["Imposto de Renda, empresas (IRPJ)","15% do lucro, mais 10% sobre a parte do lucro que passa de R$ 20 mil por mês.","15% + 10%","Lei 9.249/1995","https://www.planalto.gov.br/ccivil_03/leis/l9249.htm"],
  ["CSLL (contribuição sobre o lucro)","Cobrada das empresas sobre o lucro; alíquotas maiores para bancos e seguradoras.","9%","Lei 7.689/1988","https://www.planalto.gov.br/ccivil_03/leis/l7689.htm"],
  ["PIS e Cofins","Sobre o faturamento. Regime cumulativo: 0,65% + 3%. Regime não cumulativo: 1,65% + 7,6%.","3,65% ou 9,25%","Leis 9.718/1998, 10.637/2002 e 10.833/2003","https://www.planalto.gov.br/ccivil_03/leis/2003/l10.833.htm"],
  ["IPI (produtos industrializados)","Cada produto tem a sua alíquota na tabela TIPI.","0% a 330%","Decreto 11.158/2022 (TIPI)","https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/decreto/d11158.htm"],
  ["Simples Nacional (pequenas empresas)","Um só pagamento que junta vários tributos; a alíquota efetiva depende do setor e do faturamento.","4% a 33%","Lei Complementar 123/2006","https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"],
  ["IOF (crédito, câmbio, seguros)","A alíquota muda conforme a operação e é alterada por decreto do governo.","varia por operação","Decreto 6.306/2007","https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm"],
  ["ITR (propriedade rural)","Depende do tamanho do imóvel e do grau de uso da terra.","0,03% a 20%","Lei 9.393/1996","https://www.planalto.gov.br/ccivil_03/leis/l9393.htm"]]],
 ["Estaduais (pagos ao governo do estado)",[
  ["ICMS","O maior imposto dos estados, sobre a circulação de mercadorias e alguns serviços. A tabela abaixo traz a alíquota geral de cada estado; produtos como combustíveis, energia, bebidas e supérfluos têm alíquotas próprias.","17% a 23% (geral)","Lei Kandir (LC 87/1996) e a lei de cada estado","https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm"],
  ["IPVA","Sobre a propriedade de veículos; cada estado define a alíquota por tipo de veículo.","cerca de 1% a 4% do valor do veículo","Lei de cada estado",""],
  ["ITCMD (herança e doação)","Cada estado fixa a sua alíquota, que não pode passar do limite do Senado.","até 8%","Resolução 9/1992 do Senado Federal",""]]],
 ["Municipais (pagos à prefeitura)",[
  ["ISS (serviços)","Cada cidade define a alíquota dentro do limite nacional.","2% a 5%","Lei Complementar 116/2003","https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp116.htm"],
  ["IPTU (imóveis urbanos)","Cada cidade define a alíquota por tipo e valor do imóvel.","varia por cidade","Lei de cada município",""],
  ["ITBI (compra de imóveis)","Cada cidade define a alíquota; costuma ficar entre 2% e 3%.","cerca de 2% a 3%","Lei de cada município",""]]],
 ["Reforma tributária (em transição)",[
  ["CBS e IBS (novos tributos sobre o consumo)","Vão substituir PIS, Cofins, IPI, ICMS e ISS aos poucos. Em 2026 é só o teste: CBS de 0,9% e IBS de 0,1%, compensados nos tributos atuais. A troca completa vai até 2033.","0,9% + 0,1% em 2026","Emenda 132/2023 e Lei Complementar 214/2025","https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp214.htm"]]]];
function impostosHtml(){
 const icms=Object.entries(ICMS_UF).map(([uf,[v,n]])=>({uf,k:v,r:v.toLocaleString("pt-BR",{minimumFractionDigits:v%1?1:0})+"%",s:n||""}));
 const grupos=[...IMP_GRUPOS.map(([g,l])=>[g.replace(/ \(.*\)$/,""),g.match(/\((.*)\)/)?g.match(/\((.*)\)/)[1]:"",l]),["ICMS por estado","alíquota geral de 2026",null]];
 const linha=([n,d,a,lei,url])=>`<div class="imp-l"><div class="imp-n"><b>${n}</b><p>${d}</p>${lei?`<span class="imp-lei">${url?`<a href="${url}" target="_blank" rel="noopener">${lei}</a>`:lei}</span>`:""}</div><span class="imp-a">${a}</span></div>`;
 return`<div class="panel mt ind-p" id="indImp"><h2>Impostos no Brasil</h2><p class="small muted" style="margin:0 0 12px">Quanto se paga dos principais tributos, de quem cobra cada um e em que lei está a regra. Valores de 2026, conferidos em 29/10/2026. As alíquotas mudam por produto, serviço e cidade: para decidir algo importante, confira na lei ou na Secretaria da Fazenda.</p>
 <div class="seg sw imp-tabs" role="tablist">${grupos.map(([g],i)=>`<button type="button" data-imp="${i}" class="${i?"":"on"}" role="tab">${g}</button>`).join("")}</div>
 ${grupos.map(([g,sub,l],i)=>`<div class="imp-g" data-impg="${i}"${i?" hidden":""}><div class="imp-h"><h3>${g}</h3>${sub?`<span>${sub}</span>`:""}</div>${l?`<div class="imp-lista">${l.map(linha).join("")}</div>`:`${listaUF(icms)}<p class="small muted" style="margin:8px 0 0">Compilado de tabelas públicas de 2026 e das leis estaduais. Pode divergir por produto (combustíveis, energia, bebidas e supérfluos têm alíquotas próprias) e muda quando o estado altera a lei. Confirme na Secretaria da Fazenda do estado.</p>`}</div>`).join("")}</div>`}
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest(".imp-tabs button[data-imp]");if(!b)return;const raiz=b.closest("#indImp");raiz.querySelectorAll(".imp-tabs button").forEach(x=>x.classList.toggle("on",x===b));raiz.querySelectorAll("[data-impg]").forEach(g=>{g.hidden=g.dataset.impg!==b.dataset.imp})});
const IND_NOVOS=[
 {id:"ibovespa",t:"Bolsa brasileira (Ibovespa)",d:"Índice das ações mais negociadas da B3. Fechamento de cada mês, em pontos.",k:["ibovespa"],f:x=>nfD(x)+" pts",varp:true},
 {id:"inflacao",t:"Inflação (IPCA)",d:"Quanto os preços subiram. O IPCA é a inflação oficial, medida pelo IBGE.",k:["ipca_12m","ipca_mes"],f:x=>nfD(x,2)+"%",cols:["Acumulado em 12 meses","No mês"]},
 {id:"selic",t:"Taxa Selic",d:"Taxa básica de juros definida pelo Banco Central (meta ao ano). Valor no fim de cada mês.",k:["selic"],f:x=>nfD(x,2)+"% ao ano"},
 {id:"salario",t:"Salário mínimo",d:"Menor salário que uma empresa pode pagar por mês, em reais.",k:["salario_minimo"],f:x=>"R$ "+nfD(x,2),varp:true},
 {id:"balanca",t:"Balança comercial",d:"Exportações menos importações do país no mês, em US$ milhões. Positivo: o país vendeu mais do que comprou.",k:["balanca_saldo","balanca_export","balanca_import"],f:x=>"US$ "+nfD(x/1000,1)+" bi",cols:["Saldo","Exportações","Importações"],div:1},
 {id:"pib",t:"Crescimento do PIB",d:"Quanto a economia do país cresceu no ano, já descontada a inflação.",k:["pib_var_anual"],f:x=>nfD(x,2)+"%",anual:true},
 {id:"dolar",t:"Dólar",d:"Preço do dólar comercial em reais (fim de cada mês).",k:["dolar"],f:x=>"R$ "+nfD(x,2),varp:true},
 {id:"desemprego",t:"Desemprego",d:"Parte da força de trabalho que procura emprego e não encontra (PNAD Contínua, IBGE).",k:["desemprego"],f:x=>nfD(x,1)+"%"}];
function indNovosHtml(s){return IND_NOVOS.filter(c=>s[c.k[0]]&&s[c.k[0]].historico&&s[c.k[0]].historico.length>1).map(c=>{const m=s[c.k[0]],h=m.historico,u=m.ultimo,ant=h.length>1?h[h.length-2]:null;
  const lab=d=>c.anual?d.slice(0,4):mesAno(d+"-01");
  const linhas=h.slice().reverse().map((p,i,a)=>{const prev=a[i+1];const v=c.k.map(k=>{const sh=s[k]&&s[k].historico.find(q=>q.data===p.data);return sh?sh.valor:null});
   const vp=c.varp&&prev?(p.valor/prev.valor-1)*100:null;
   return`<div class="fl-l${i>=12?" fl-x":""}"${i>=12?" hidden":""}><span class="fl-n">${lab(p.data)}</span><span class="fl-r">${c.k.length>1&&!c.div?c.f(v[0]):c.f(v[0])}</span><span class="fl-s">${c.cols?c.cols.slice(1).map((n,j)=>`${n}: ${v[j+1]==null?"—":c.f(v[j+1])}`).join(" · "):""}${vp!=null?`${c.cols?" · ":""}${vp>=0?"+":"−"}${nfD(Math.abs(vp),2)}% no período anterior`:""}</span></div>`}).join("");
  return`<div class="panel mt ind-p"><h2>${c.t}</h2><p class="small muted" style="margin:0 0 8px">${c.d}</p><div class="kpis3"><div class="kpi"><span>Último valor</span><strong>${c.f(u.valor)}</strong><em>${lab(u.data)}</em></div>${ant?`<div class="kpi"><span>${c.anual?"Ano anterior":"Mês anterior"}</span><strong>${c.f(ant.valor)}</strong><em>${lab(ant.data)}</em></div>`:""}${m.doze_meses_antes?`<div class="kpi"><span>${c.anual?"Há 5 anos":"Há 1 ano"}</span><strong>${c.f(m.doze_meses_antes.valor)}</strong><em>${lab(m.doze_meses_antes.data)}</em></div>`:""}</div>
  <div class="mt">${serieChart(h,{fmt:x=>c.id==="ibovespa"?nfD(x/1000,0)+" mil":c.id==="balanca"?nfD(x/1000,0)+" bi":c.f(x).replace(/ ao ano| pts/,""),n:240})}</div>
  <h3 class="seg-h">Valores, do mais recente ao mais antigo</h3><div class="fl-box"><div class="fl-lista">${linhas}</div>${h.length>12?`<button type="button" class="btn fl-mais">Ver todos (${h.length})</button>`:""}</div></div>`}).join("")}
{const _ind5=P.indicadores;P.indicadores=(...a)=>{const r=_ind5(...a);if(!API.on)return r;
 return{html:r.html.replace('<div id="ecoReal"></div>','<div id="ecoReal"></div><div id="indNovos"></div>'),mount(){r.mount&&r.mount();const mover=()=>{const g=$("#inReal"),n=$("#indNovos");if(g&&n)g.after(n)};mover();setTimeout(mover,800);
  apiGet("/economia?nomes="+[...new Set(IND_NOVOS.flatMap(c=>c.k))].join(",")).then(e=>{const b=$("#indNovos");if(b)b.innerHTML=indNovosHtml(e.series||{})+impostosHtml()+'<div id="indEnergia"></div><div id="indAero"></div><div id="indRen"></div><div id="indIva"></div><div id="indTran"></div><div id="indTranMalha"></div>';apiGet("/energia-tarifas").then(D=>{const x=$("#indEnergia");if(x)x.innerHTML=energiaHtml(D)}).catch(()=>{});apiGet("/aeroportos").then(A=>{const x=$("#indAero");if(!x)return;const L=Object.entries(A.por_uf).filter(z=>UF[z[0]]).sort((u,v)=>v[1].total-u[1].total);x.innerHTML=`<div class="panel mt"><h2>Aeroportos e aeródromos públicos</h2><p class="small muted" style="margin:0 0 8px">${esc(A.aviso)}</p><div class="kpis kpis-c"><div class="kpi"><span>Aeródromos públicos</span><strong>${nf(A.total)}</strong></div><div class="kpi"><span>Com operação noturna</span><strong>${nf(A.noturno)}</strong></div></div>${table([["Estado",z=>esc(UF[z[0]].nome)],["Aeródromos",z=>nf(z[1].total),"n"],["Com operação noturna",z=>nf(z[1].noturno),"n"]],L)}<p class="small muted" style="margin:8px 0 0">Fonte: ${A.fontes.map(esc).join("; ")}${A.atualizado?". Atualizado em "+esc(A.atualizado):""}.</p></div>`}).catch(()=>{});apiGet("/renuncia-fiscal").then(R=>{const x=$("#indRen");if(!x)return;const F=Object.entries(R.funcoes).sort((u,v)=>v[1].total-u[1].total);x.innerHTML=`<div class="panel mt"><h2>Renúncia fiscal: quanto o governo deixa de arrecadar (${esc(R.ano_base)})</h2><p class="small muted" style="margin:0 0 8px">${esc(R.aviso)}</p><div class="kpis kpis-c"><div class="kpi"><span>Total estimado</span><strong>${brl(R.total_estimado)}</strong></div></div>${table([["Função do orçamento",z=>esc(z[0])],["Total",z=>brl(z[1].total),"n"],["Sudeste",z=>brl(z[1].sudeste||0),"n"],["Nordeste",z=>brl(z[1].nordeste||0),"n"],["Sul",z=>brl(z[1].sul||0),"n"],["Norte",z=>brl(z[1].norte||0),"n"],["Centro-Oeste",z=>brl(z[1].centro_oeste||0),"n"]],F)}<p class="small muted" style="margin:8px 0 0">Fonte: ${R.fontes.map(esc).join("; ")}.</p></div>`}).catch(()=>{});apiGet("/iva").then(V=>{const x=$("#indIva");if(!x)return;const m=V.monitor,ST={fonte_indisponivel:"Fonte temporariamente indisponível",aguardando_publicacao_oficial:"Aguardando publicação oficial",relatorio_encontrado:"Relatório encontrado",dados_coletados_validados:"Dados coletados e validados"};const bloco=(t,nome)=>{if(!t)return`<div class="kpi"><span>${nome}</span><strong>Sem conferência</strong></div>`;return`<div class="kpi"><span>${nome}</span><strong>${esc(ST[t.situacao]||t.situacao)}</strong></div>`};const pubs=t=>t&&t.publicacoes&&t.publicacoes.length?table([["Documento",z=>`<a href="${esc(z.url)}" target="_blank" rel="noopener">${esc(z.titulo.length>90?z.titulo.slice(0,90)+"…":z.titulo)}</a>`],["Competência",z=>esc(z.competencia||"—")],["Publicado em",z=>esc(z.publicado_em_mes||"—")],["Descoberto em",z=>esc(z.descoberto_em||"—")]],t.publicacoes):"";const nota=(t,nome)=>t?`<p class="small muted" style="margin:6px 0 0">${nome}: ${esc(t.mensagem)} Conferido em ${esc(String(t.checado_em).slice(0,10))}${t.ultima_competencia?"; última competência "+esc(t.ultima_competencia):""}. Última verificação: ${esc(String(t.ultima_verificacao||t.checado_em).replace("T"," ").slice(0,16))}.</p>`:"";x.innerHTML=`<div class="panel mt"><h2>${esc(V.titulo)}</h2><p class="small muted" style="margin:0 0 8px">${esc(V.aviso)}</p><div class="kpis kpis-c">${bloco(m&&m.cbs,"CBS (Receita Federal)")}${bloco(m&&m.ibs,"IBS (Comitê Gestor)")}</div><p style="margin:8px 0">${esc(V.situacao)}</p><h3 style="margin:14px 0 6px">CBS — relatórios da Receita Federal</h3>${pubs(m&&m.cbs)}${nota(m&&m.cbs,"CBS")}<h3 style="margin:14px 0 6px">IBS — relatórios do Comitê Gestor</h3>${pubs(m&&m.ibs)}${nota(m&&m.ibs,"IBS")}<h3 style="margin:14px 0 6px">Calendário previsto em lei</h3>${table([["Quando",z=>esc(z.periodo)],["O que muda",z=>esc(z.o_que)],["Fonte",z=>`<a href="${esc(z.fonte)}" target="_blank" rel="noopener">lei</a>`]],V.etapas)}<h3 style="margin:14px 0 6px">Quem cobra</h3>${table([["Tributo",z=>esc(z.tributo)],["Quem cobra",z=>esc(z.quem)],["Substitui",z=>esc(z.substitui)]],V.quem_cobra)}<p class="small muted" style="margin:8px 0 0">Onde olhar: ${V.onde_olhar.map(o=>`<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.nome)}</a>`).join("; ")}.</p></div>`}).catch(()=>{});apiGet("/transito/agora").then(T=>{const x=$("#indTran");if(!x||!T||!T.capitais||!T.capitais.length)return;const C=T.capitais,top=C[0],media=C.reduce((a,c)=>a+c.congestionamento_pct,0)/C.length,inc=C.reduce((a,c)=>a+(c.incidentes||0),0),hora=(m=>m?m[3]+"/"+m[2]+"/"+m[1]+" às "+m[4]:"")(/(\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d)/.exec(C.map(c=>c.medido_em).sort().pop()||""));const nome=c=>(UF[c.uf]?UF[c.uf].nome:c.uf);x.innerHTML=`<div class="panel mt"><h2>Trânsito nas capitais agora</h2><p class="small muted" style="margin:0 0 8px">${esc(T.aviso)}</p><div class="kpis kpis-c"><div class="kpi"><span>Mais congestionada agora</span><strong>${esc(top.capital)} (${nf(top.congestionamento_pct)}%)</strong></div><div class="kpi"><span>Congestionamento médio</span><strong>${nf(Math.round(media*10)/10)}%</strong></div><div class="kpi"><span>Incidentes registrados</span><strong>${nf(inc)}</strong></div><div class="kpi"><span>Medido em</span><strong>${esc(hora)}</strong></div></div>${table([["Capital",c=>esc(c.capital)+" · "+esc(c.uf)],["Velocidade agora",c=>nf(c.velocidade_media_kmh)+" km/h","n"],["Com a via livre",c=>nf(c.fluxo_livre_medio_kmh)+" km/h","n"],["Congestionamento",c=>nf(c.congestionamento_pct)+"%","n"],["Incidentes",c=>c.incidentes==null?"—":nf(c.incidentes),"n"],["Atraso somado",c=>c.atraso_total_s==null?"—":nf(Math.round(c.atraso_total_s/60))+" min","n"],["Amostra",c=>/centro/.test(c.amostra||"")?"1 ponto central":"vias da malha"]],C)}<p class="small muted" style="margin:8px 0 0">Congestionamento = quanto a velocidade de agora está abaixo da velocidade com a via livre (0% = sem trânsito). É uma medida de poucos pontos de cada cidade, não do trânsito inteiro. Fonte: ${T.fontes.map(esc).join("; ")}.</p></div>`}).catch(()=>{});apiGet("/transito/malha").then(M=>{const x=$("#indTranMalha");if(!x||!M||!M.capitais||!M.capitais.length)return;x.innerHTML=`<div class="panel mt"><h2>Quilômetros de ruas das capitais</h2><p class="small muted" style="margin:0 0 8px">${esc(M.aviso)}</p>${table([["Capital",c=>esc(c.capital)+" · "+esc(c.uf)],["Quilômetros de via",c=>nf(c.km_total)+" km","n"],["Trechos",c=>nf(c.trechos),"n"],["Ruas com nome",c=>nf(c.vias_nomeadas),"n"]],M.capitais)}<p class="small muted" style="margin:8px 0 0">Fonte: ${M.fontes.map(esc).join("; ")}.</p></div>`}).catch(()=>{})}).catch(()=>{const b=$("#indNovos");if(b)b.innerHTML=impostosHtml()})}}}}
const ABAS_ESC=a=>`<div class="tabs" id="abasEsc" style="margin-top:0">${[["esc","","Escândalos"],["crimes","crimes","Crimes de políticos"],["empresas","empresas","Empresas punidas"]].map(([k,h,t])=>`<a class="tabl ${k===a?"on":""}" href="#/escandalos${h?"/"+h:""}">${t}</a>`).join("")}</div>`;
function telaCrimes(){return{html:`<div id="crmL">${rload()}</div>`,mount(){apiGet("/crimes-politicos").then(d=>{const b=$("#crmL");if(!b)return;
 const L={"condenado":"Condenado","condenado (recorre)":"Condenado (cabe recurso)","indultado":"Condenado, pena perdoada (indulto)","pena cumprida":"Condenado, pena cumprida","investigado":"Investigado","indiciado":"Indiciado","denunciado":"Denunciado","réu":"Réu"};
 const cor={"condenado":"#E5484D","condenado (recorre)":"#F5A524","indultado":"#8B5CF6","pena cumprida":"#1BAF7A","investigado":"#5B6B8C","indiciado":"#D9822B","denunciado":"#8B5CF6","réu":"#E5484D"};
 const foro=d.foro||[],fora=d.foragidos||[];let grupo="c";
 const casos=Object.entries(d.por_caso||{}).sort((x,y)=>y[1]-x[1]);let caso="";
 const quando=x=>x?new Date(x+"T12:00:00").toLocaleDateString("pt-BR",{month:"short",year:"numeric"}):"";
 b.innerHTML=`<div class="panel"><h2>Políticos condenados nos grandes casos</h2><p class="small muted" style="margin:0 0 8px">Ex-deputados, ministros e outros agentes públicos com condenação registrada nos casos de corrupção da aba Escândalos. Quem é só investigado, réu ou foi absolvido não entra na lista de condenados; os senadores, deputados e governadores com foro privilegiado que são alvo de investigação aparecem na aba ao lado. Cada linha tem o link da fonte.</p>
  <div class="kpis3"><div class="kpi"><span>Condenados</span><strong>${nf(d.total)}</strong></div><div class="kpi"><span>Casos</span><strong>${nf(casos.length)}</strong></div><div class="kpi"><span>Cabe recurso</span><strong>${nf(d.itens.filter(x=>x.situacao==="condenado (recorre)").length)}</strong></div></div>
  <h3 class="seg-h">Por caso</h3>${donut(casos)}</div>
  <div class="panel mt">${(foro.length||fora.length)?`<div class="seg sw" id="crmG" role="tablist"><button type="button" data-g="c" class="on">Condenados <small>${nf(d.total)}</small></button><button type="button" data-g="f">Investigados com foro <small>${nf(foro.length)}</small></button>${fora.length?`<button type="button" data-g="g">Foragidos <small>${nf(fora.length)}</small></button>`:""}</div><p class="small muted" id="crmGn" style="margin:0 0 10px">Políticos condenados em decisão registrada nos casos curados. Quem é só investigado não está nesta lista.</p>`:""}<div class="filters"><select id="crmC" data-pill="Caso"><option value="">Todos os casos</option>${casos.map(([n])=>`<option>${esc(n)}</option>`).join("")}</select><input id="crmQ" placeholder="Buscar por nome ou cargo" style="flex:1;min-width:160px" autocomplete="off"></div><div id="crmT"></div>
  <p class="small muted" style="margin:10px 0 0">${esc(d.aviso)}</p></div>${RSRC()}`;
 const norm=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const listaFora=()=>{$("#crmT").innerHTML=`<div class="fl-lista">${fora.map(x=>{const nm=x.nome.replace(/\s*\(.*\)$/,"");return`<div class="fl-l cr-l" style="align-items:flex-start"><span class="arv-foto cr-foto" data-foto="esc:${esc(x.nome)}" data-nome="${esc(x.nome)}" style="width:48px;height:48px">${esc(iniciais(nm))}</span><span class="cr-c"><span class="cr-n">${esc(x.nome)}</span><span class="cr-m">${esc([x.cargo,x.partido,x.uf].filter(Boolean).join(" · "))}</span><span class="cr-m">${esc(x.detalhe||"")}</span><span class="cr-m" style="white-space:normal">${esc(x.status||"")}</span><span class="cr-m">${(x.fontes||[]).map(f=>`<a href="${esu(f[1])}" target="_blank" rel="noopener">${esc(f[0])}</a>`).join(" · ")}</span></span><span class="cr-foro" title="País onde está segundo a fonte">Em: ${esc(x.onde||"—")}</span><span class="cr-tag" style="--c:#E5484D"><i></i>Foragido(a)</span></div>`}).join("")}</div>${d.foragidos_nota?`<p class="small muted" style="margin:10px 0 0">${esc(d.foragidos_nota.texto)} <a href="${esu(d.foragidos_nota.fonte)}" target="_blank" rel="noopener">fonte</a></p>`:""}<p class="small muted" style="margin:8px 0 0">${esc(d.foragidos_aviso||"")}</p>`;if(typeof aplicarMidia==="function")aplicarMidia()};
 const lista=()=>{if(grupo==="g")return listaFora();const q=norm($("#crmQ").value),c=$("#crmC").value;const l=(grupo==="f"?foro:d.itens).filter(x=>(!c||x.caso===c)&&(!q||norm(x.nome+" "+(x.cargo||"")+" "+(x.partido||"")).includes(q)));
  $("#crmT").innerHTML=l.length?`<div class="fl-box"><div class="fl-lista">${l.map((x,i)=>{const nm=x.nome.replace(/\s*\(.*\)$/,"");return`<div class="fl-l cr-l${i>=10?" fl-x":""}"${i>=10?" hidden":""}><span class="arv-foto cr-foto" data-foto="esc:${esc(x.nome)}" data-nome="${esc(x.nome)}" style="width:48px;height:48px">${esc(iniciais(nm))}</span><span class="cr-c"><span class="cr-n"><a href="#/escandalo/${x.slug}">${esc(x.nome)}</a></span><span class="cr-m">${esc([x.cargo,x.partido].filter(Boolean).join(" · "))}</span><span class="cr-m">${esc(x.caso||"")}${x.data_situacao?` · ${quando(x.data_situacao)}`:""}${x.liberdade?` · ${esc(x.liberdade)}`:""} · <a href="${esu(x.fonte)}" target="_blank" rel="noopener">fonte</a></span></span>${x.foro?`<span class="cr-foro" title="Julgado pelo ${x.foro === "STF" ? "Supremo Tribunal Federal" : "Superior Tribunal de Justiça"} por causa do cargo">Foro: ${esc(x.foro)}</span>`:""}<span class="cr-tag" style="--c:${cor[x.situacao]||"#999"}"><i></i>${esc(L[x.situacao]||x.situacao)}</span></div>`}).join("")}</div>${l.length>10?`<button type="button" class="btn fl-mais">Ver todos (${l.length})</button>`:""}</div>`:rvazio("Ninguém com esses filtros.");if(typeof aplicarMidia==="function")aplicarMidia()};
 lista();$("#crmQ").oninput=debounce(lista,200);$("#crmC").onchange=lista;
 const gb=$("#crmG");if(gb)gb.querySelectorAll("button").forEach(x=>x.onclick=()=>{grupo=x.dataset.g;gb.querySelectorAll("button").forEach(y=>y.classList.toggle("on",y===x));const fl=document.querySelector("#crmL .filters");if(fl)fl.style.display=grupo==="g"?"none":"";
  $("#crmGn").textContent=grupo==="g"?"Deputados, ex-deputados e candidatos que estão fora do país ou com mandado de prisão em aberto, com decisão judicial. Cada pessoa tem o link da fonte e a situação na data indicada.":grupo==="f"?"Senadores, deputados federais e governadores que são alvo de investigação, indiciamento ou denúncia e, pelo cargo, só podem ser julgados no STF ou no STJ. Ninguém aqui foi condenado: investigado não é culpado, e a situação é a da fonte, na data indicada.":"Políticos condenados em decisão registrada nos casos curados. Quem é só investigado não está nesta lista.";
  const cs=[...new Set((grupo==="g"?[]:grupo==="f"?foro:d.itens).map(z=>z.caso))];$("#crmC").innerHTML='<option value="">Todos os casos</option>'+cs.map(n=>`<option>${esc(n)}</option>`).join("");$("#crmC").value="";lista()})}).catch(e=>{const b=$("#crmL");if(b)b.innerHTML=e.status===404?rvazio("Os crimes entram na próxima cópia dos dados."):rerro(e)})}}}
function telaPunidas(){return{html:`<div id="punL">${rload()}</div>`,mount(){Promise.all([apiGet("/sancoes"),apiGet("/sancoes/contratos?limit=40").catch(()=>null)]).then(([d,c])=>{const b=$("#punL");if(!b)return;
 const fmtC=x=>{const t=String(x||"");return t.length===14?t.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,"$1.$2.$3/$4-$5"):t};
 const dt=x=>x?new Date(x+"T12:00:00").toLocaleDateString("pt-BR",{month:"short",year:"numeric"}):"sem fim";
 const base=(d.data_base||{}).CEIS;const ac=d.acordos_leniencia||[];
 b.innerHTML=`<div class="panel"><h2>Empresas punidas pelo governo</h2><p class="small muted" style="margin:0 0 8px">Empresas que a Controladoria-Geral da União (CGU) proibiu de contratar com o poder público, multou pela Lei Anticorrupção ou com quem fez acordo de leniência. ${base?`Dados de ${new Date(base+"T12:00:00").toLocaleDateString("pt-BR")}.`:""}</p>
  <div class="kpis3"><div class="kpi"><span>Empresas nos cadastros</span><strong>${nf(d.empresas)}</strong><em>${nf(d.por_cadastro.CEIS)} no CEIS · ${nf(d.por_cadastro.CNEP)} no CNEP</em></div><div class="kpi"><span>Com sanção em vigor hoje</span><strong>${nf(d.vigentes)}</strong></div><div class="kpi"><span>Multas da Lei Anticorrupção</span><strong>${brl(d.multa_total_cnep)}</strong><em>${nf(ac.length)} acordos de leniência</em></div></div>
  ${d.ceis_por_categoria&&d.ceis_por_categoria.length?`<h3 class="seg-h">Tipos de sanção no CEIS</h3>${donut(d.ceis_por_categoria.map(x=>[x[0].replace(/\s*\(.*$/,"").slice(0,60),x[1]]))}`:""}</div>
  ${c&&c.itens.length?`<div class="panel mt"><h2>Punidas que têm contratos públicos</h2><p class="small muted" style="margin:0 0 8px">Empresas dos cadastros acima que também aparecem como fornecedoras nos contratos que coletamos (${nf(c.empresas_com_contrato)} empresas). "Durante a sanção" conta contratos assinados dentro do período de uma sanção, mas ela pode valer só para o órgão, a esfera ou o estado que a aplicou.</p>${table([["Empresa",x=>`<a href="#/fornecedor/${x.cnpj}"><b>${esc(x.nome||fmtC(x.cnpj))}</b></a><div class="small muted">${fmtC(x.cnpj)}</div>`],["Contratos",x=>nf(x.contratos),"n"],["Valor",x=>brl(x.valor_total),"n"],["Durante a sanção",x=>x.contratos_durante_sancao?nf(x.contratos_durante_sancao):"—","n"],["Situação",x=>x.vigente?'<span class="prm-r" style="--c:#E5484D">Sanção em vigor</span>':'<span class="prm-r" style="--c:#8A94A6">Encerrada</span>']],c.itens)}</div>`:""}
  ${d.maiores_multas.length?`<div class="panel mt"><h2>Maiores multas (Lei Anticorrupção)</h2>${table([["Empresa",x=>`<a href="#/fornecedor/${x.cnpj}"><b>${esc(x.nome)}</b></a><div class="small muted">${fmtC(x.cnpj)}</div>`],["Multas",x=>nf(x.n),"n"],["Valor",x=>brl(x.multa_total),"n"]],d.maiores_multas)}</div>`:""}
  ${ac.length?`<div class="panel mt"><h2>Acordos de leniência</h2><p class="small muted" style="margin:0 0 8px">A empresa admite o crime, colabora com as investigações e devolve o dinheiro; em troca, tem a punição reduzida. Fonte: CGU.</p>${table([["Empresa",x=>`<b>${esc(x.nome)}</b>${x.cnpj?`<div class="small muted">${fmtC(x.cnpj)}</div>`:""}`],["Início",x=>dt(x.inicio)],["Fim",x=>dt(x.fim)],["Situação",x=>esc(x.situacao||"—")]],ac)}</div>`:""}
  <p class="small muted" style="margin:10px 0 0">${esc(d.aviso)}</p>${RSRC()}`;apiGet("/tcu-inabilitados").then(t=>{const el=$("#punL");if(!el)return;const ufs=Object.entries(t.por_uf).filter(z=>UF[z[0]]).sort((u,v)=>v[1].total-u[1].total);el.insertAdjacentHTML("beforeend",`<div class="panel mt"><h2>Pessoas impedidas de ocupar cargo de confiança (TCU)</h2><p class="small muted" style="margin:0 0 8px">${esc(t.aviso)}</p><div class="kpis kpis-c"><div class="kpi"><span>Na lista do TCU</span><strong>${nf(t.total)}</strong></div>${t.ativos<t.total?`<div class="kpi"><span>Ainda no prazo da sanção</span><strong>${nf(t.ativos)}</strong></div>`:""}</div>${t.ativos>=t.total?`<p class="small muted" style="margin:6px 0 0">A lista pública do TCU traz só quem ainda está no prazo da sanção.</p>`:""}<h3 class="seg-h">Por estado</h3>${table([["Estado",z=>esc(UF[z[0]].nome)],["Na lista",z=>nf(z[1].total),"n"],["Ainda no prazo",z=>nf(z[1].ativos),"n"]],ufs)}<p class="small muted" style="margin:8px 0 0">Fonte: ${esc(t.fonte)}. Cópia de ${esc(t.referencia)}.</p></div>`)}).catch(()=>{});
 apiGet("/tcu-irregulares").then(t=>{const el=$("#punL");if(!el)return;const an=Object.keys(t.por_ano).sort().slice(-8);el.insertAdjacentHTML("beforeend",`<div class="panel mt"><h2>Contas julgadas irregulares pelo TCU</h2><p class="small muted" style="margin:0 0 8px">${esc(t.aviso)}</p><div class="kpis kpis-c"><div class="kpi"><span>Responsáveis na lista</span><strong>${nf(t.total)}</strong></div></div><h3 class="seg-h">Por ano do trânsito em julgado</h3>${table([["Ano",z=>z[0]],["Responsáveis",z=>nf(z[1]),"n"]],an.map(k=>[k,t.por_ano[k]]))}<h3 class="seg-h">Por estado</h3>${table([["Estado",z=>esc((UF[z[0]]||{}).nome||z[0])],["Responsáveis",z=>nf(z[1]),"n"]],Object.entries(t.por_uf).sort((u,v)=>v[1]-u[1]))}<p class="small muted" style="margin:8px 0 0">Fonte: ${t.fontes.map(esc).join("; ")}.</p></div>`)}).catch(()=>{});
 apiGet("/lista-suja").then(t=>{const el=$("#punL");if(!el)return;const an=Object.keys(t.por_ano).sort().slice(-8);el.insertAdjacentHTML("beforeend",`<div class="panel mt"><h2>Cadastro de Empregadores (trabalho análogo ao de escravo)</h2><p class="small muted" style="margin:0 0 8px">${esc(t.aviso)}</p><div class="kpis kpis-c"><div class="kpi"><span>Empregadores no cadastro</span><strong>${nf(t.total)}</strong></div><div class="kpi"><span>Trabalhadores envolvidos</span><strong>${nf(t.trabalhadores)}</strong></div></div><h3 class="seg-h">Por ano da ação fiscal</h3>${table([["Ano",z=>z[0]],["Empregadores",z=>nf(z[1].empregadores),"n"],["Trabalhadores",z=>nf(z[1].trabalhadores),"n"]],an.map(k=>[k,t.por_ano[k]]))}<h3 class="seg-h">Por estado</h3>${table([["Estado",z=>esc(UF[z[0]].nome)],["Empregadores",z=>nf(z[1].empregadores),"n"],["Trabalhadores",z=>nf(z[1].trabalhadores),"n"]],Object.entries(t.por_uf).filter(z=>UF[z[0]]).sort((u,v)=>v[1].empregadores-u[1].empregadores))}<p class="small muted" style="margin:8px 0 0">Fonte: ${t.fontes.map(esc).join("; ")}.</p></div>`)}).catch(()=>{});
 apiGet("/multas-ambientais").then(t=>{const el=$("#punL");if(!el)return;const anos=[...new Set(Object.values(t.por_uf_ano).flatMap(o=>Object.keys(o)))].sort(),ult=anos[anos.length-1],tot=Object.values(t.por_uf_ano).reduce((s,o)=>s+((o[ult]||{}).valor||0),0),aut=Object.values(t.por_uf_ano).reduce((s,o)=>s+((o[ult]||{}).autos||0),0);el.insertAdjacentHTML("beforeend",`<div class="panel mt"><h2>Multas ambientais do IBAMA (${esc(ult)})</h2><p class="small muted" style="margin:0 0 8px">${esc(t.aviso)}</p><div class="kpis kpis-c"><div class="kpi"><span>Autos de infração no ano</span><strong>${nf(aut)}</strong></div><div class="kpi"><span>Valor aplicado nas multas</span><strong>${brl(tot)}</strong></div></div>${table([["Estado",z=>esc(UF[z[0]].nome)],["Autos",z=>nf((z[1][ult]||{}).autos||0),"n"],["Valor aplicado",z=>brl((z[1][ult]||{}).valor||0),"n"]],Object.entries(t.por_uf_ano).filter(z=>UF[z[0]]).sort((u,v)=>((v[1][ult]||{}).valor||0)-((u[1][ult]||{}).valor||0)))}<p class="small muted" style="margin:8px 0 0">Fonte: ${t.fontes.map(esc).join("; ")}.</p></div>`)}).catch(()=>{})}).catch(e=>{const b=$("#punL");if(b)b.innerHTML=e.status===404?rvazio("As empresas punidas entram na próxima cópia dos dados."):rerro(e)})}}}
{const _esc6=P.escandalos;P.escandalos=(t,...a)=>{if(!API.on)return _esc6(t,...a);
 if(t==="empresas"){const c=telaPunidas();return{html:`<div class="ph"><div><h1>Escândalos e crimes</h1><p>Empresas punidas pela CGU: proibidas de contratar, multadas ou com acordo de leniência.</p></div></div>${ABAS_ESC("empresas")}${c.html}`,mount:c.mount}}
 if(t==="crimes"){const c=telaCrimes();return{html:`<div class="ph"><div><h1>Escândalos e crimes</h1><p>Casos de corrupção investigados no Brasil e os políticos condenados neles. Cada informação tem o link da fonte.</p></div></div>${ABAS_ESC("crimes")}${c.html}`,mount:c.mount}}
 const r=_esc6(t,...a);return{html:r.html,mount(){r.mount&&r.mount();const ph=document.querySelector("#view .ph");if(ph&&!document.getElementById("abasEsc"))ph.insertAdjacentHTML("afterend",ABAS_ESC("esc"))}}}}
aplicarPrefs();matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(prefs().tema==="auto")aplicarPrefs()});
/* ===== Administração dentro do Artifact (sem servidor) =====
   Só ativa para quem pode editar (canEdit). O que é alterado fica guardado no armazenamento do Artifact e é aplicado nas telas. */
window.ART_ADM=false;let ARTDB=null;let ART_ME={id:null,email:"",nome:"",dono:false},ART_ASSETS=null;window.ART_PERM=null;
const ART_PERM_TODAS={ver:{posts:true,banco:true,bots:true,instagram:true,atividade:true},alt:{posts:true,telas:true,listas:true,imagens:true,instagram:true}};
const artVer=k=>!!(window.ART_PERM&&window.ART_PERM.ver&&window.ART_PERM.ver[k]);
const artAlt=k=>!!(window.ART_PERM&&window.ART_PERM.alt&&window.ART_PERM.alt[k]);
const usarCap=n=>(window.claude&&window.claude.use)?window.claude.use(n).catch(()=>null):Promise.resolve(null);
async function artAdmIniciar(){try{const [u,d,as]=await Promise.all([usarCap("user"),usarCap("db"),usarCap("assets")]);if(!d||!u)return;
 const edit=await u.canEdit(),dono=await u.isOwner();if(!edit&&!dono)return;
 const me=await u.me();let perm=null;
 if(dono)perm=ART_PERM_TODAS;
 else if(me.email){const doc=await d.collection("acessos").doc(String(me.email).trim().toLowerCase()).get();if(doc.exists){const x=doc.data();if(x.ativo!==false&&x.perm)perm=x.perm}}
 if(!perm)return;
 ARTDB=d;ART_ASSETS=as;ART_ME={id:me.id,email:me.email||"",nome:me.name||"",dono};window.ART_PERM=perm;window.ART_ADM=true}catch(e){}}
const ART_CAT={noticia:"Notícia",premio:"Prêmio autoral",dados:"Dados",explicacao:"Explicação"};
const ART_ERR={too_large:"A imagem é grande demais.",unsupported_type:"Tipo de imagem não aceito.",quota_or_state:"O espaço de arquivos do Artifact acabou.",invalid_argument:"Não foi possível salvar. Confira os campos.",quota_exceeded:"Limite de itens atingido. Apague algum para criar outro.",resource_exhausted:"Muitas ações seguidas. Espere um pouco e tente de novo.",unavailable:"Serviço indisponível agora. Tente de novo em instantes.",revoked:"Seu acesso a esta área foi retirado."};
const artMsg=e=>(e&&ART_ERR[e.code])||"Não foi possível concluir. Tente de novo.";
async function artPubs(){const s=await ARTDB.collection("publicacoes").orderBy("atualizada_em","desc").limit(500).get();return s.docs.filter(d=>d.exists).map(d=>({id:d.id,...d.data()}))}
const ART_EPS=["/aeroportos", "/agora/eventos", "/alertas-mapbiomas/territorio", "/ambiente", "/assembleias", "/cartao-corporativo", "/coletas", "/contadores", "/contratos", "/contratos/:id", "/cortes", "/cpis", "/crimes-politicos", "/dividas/devedores", "/dividas/empresas", "/dividas/estados", "/dividas/familias-estados", "/dividas/municipios", "/economia", "/economia-empresas", "/eleicoes/:x/:x", "/eleicoes/:x/:x/cargos", "/eleicoes/:x/:x/mapa", "/eleicoes/:x/cargos", "/eleicoes/:x/estados", "/eleicoes/anos", "/eleicoes/candidato/:id", "/emendas", "/empresas/:id", "/energia-tarifas", "/ensino", "/escandalos", "/escandalos/:id", "/estados/:id", "/estados/:x/fluxo", "/estados/:x/resumo", "/faccoes", "/fluxo-federativo", "/fontes/status", "/fornecedores-cruzados", "/fornecedores/:id", "/fundos", "/gastos/entes", "/gastos/evolucao", "/gastos/funcao", "/historico-estados", "/igc", "/indicadores", "/indicadores-sociais", "/indicadores-sociais/nomes", "/iva", "/julgamentos", "/justica", "/legislacao", "/legislacao-resumo", "/legislacao/:id", "/lista-suja", "/malhas/:id", "/mapa/estados", "/multas-ambientais", "/municipios", "/municipios/:id", "/noticias", "/obras", "/obras-gestao", "/obras-gestao/lista", "/obras-resumo/:id", "/obras/:id", "/orgaos", "/orgaos/:id", "/parlamentares", "/parlamentares/:id", "/parlamentares/:x/atuacao", "/partidos/composicao", "/policias", "/policias/:id", "/premios", "/proposicoes", "/proposicoes/:id", "/recuperacao-judicial/resumo", "/reforma-tributaria", "/renuncia-fiscal", "/resumo-contratos", "/riscos", "/sancoes", "/sancoes/contratos", "/saneamento", "/saude", "/saude/municipios", "/saude/painel", "/seguranca", "/social", "/social/municipios", "/tcu-inabilitados", "/tcu-irregulares", "/trabalho", "/transito", "/transito/agora", "/transito/malha", "/viagens", "/votacoes", "/votacoes/:id"];
const ART_SEC=[
 ["inicio","Início",["/estados","/fluxo-federativo","/contadores","/mapa","/agora","/malhas","/municipios","/saneamento","/riscos"]],
 ["gastos","Gastos Públicos",["/gastos","/cartao-corporativo"]],
 ["arrecadacao","Arrecadação",["/historico-estados"]],
 ["dividas","Dívidas",["/dividas","/recuperacao-judicial","/emendas"]],
 ["orgaos","Órgãos",["/orgaos","/cortes","/viagens","/fundos","/servidores"]],
 ["pessoas","Candidatos e Indicações",["/parlamentares","/candidatos","/partidos","/assembleias","/faccoes"]],
 ["eleicoes","Eleições",["/eleicoes"]],
 ["seguranca","Segurança Pública",["/seguranca","/policias"]],
 ["catastrofes","Catástrofes e acidentes",["/catastrofes"]],
 ["saude","Saúde",["/saude"]],
 ["populacao","População",["/populacao"]],
 ["social","Social e Trabalho",["/social","/trabalho","/indicadores-sociais"]],
 ["ambiente","Meio ambiente",["/ambiente","/alertas-mapbiomas","/multas-ambientais"]],
 ["empresas","Empresas e Contratos",["/empresas","/contratos","/economia-empresas","/resumo-contratos","/fornecedores","/fornecedores-cruzados","/sancoes"]],
 ["obras","Obras",["/obras","/obras-gestao","/obras-resumo"]],
 ["leis","Leis e Projetos",["/proposicoes","/legislacao","/legislacao-resumo","/votacoes","/julgamentos","/justica","/cpis"]],
 ["escandalos","Escândalos e crimes",["/escandalos","/crimes-politicos","/lista-suja","/tcu-inabilitados","/tcu-irregulares"]],
 ["multas","Multas e penalidades",["/multas"]],
 ["roubos","Roubos e furtos",["/roubos/base","/roubos/resumo"]],
 ["reforma","Reforma tributária",["/reforma-tributaria"]],
 ["noticias","Notícias",["/noticias"]],
 ["ensino","Ensino",["/ensino","/igc"]],
 ["pesquisas","Pesquisas",["/pesquisas"]],
 ["famosos","Artistas e famosos",["/famosos"]],
 ["concursos","Concursos e cursos",["/concursos","/cursos"]],
 ["eventos","Eventos",["/eventos","/eventos-patrocinios"]],
 ["premios","Prêmios",["/premios"]],
 ["indicadores","Indicadores",["/indicadores","/economia","/aeroportos","/energia-tarifas","/iva","/renuncia-fiscal","/transito"]],
 ["relatorios","Relatórios e Dados",["/fontes","/coletas","/exportar","/ia","/busca"]],
 ["outros","Outros dados",[]]
];
function artSecDe(p){const s=ART_SEC.find(x=>x[2].some(q=>p===q||p.startsWith(q+"/")));return s?s[0]:"outros"}
const ART_NOMES={"/roubos/base":"Roubos e furtos","/roubos/resumo":"Roubos e furtos (resumo)","/aeroportos":"Aeroportos","/agora/eventos":"Agenda de hoje","/alertas-mapbiomas/territorio":"Alertas de desmatamento (MapBiomas)","/ambiente":"Meio ambiente por estado","/assembleias":"Assembleias legislativas","/cartao-corporativo":"Cartão corporativo","/contadores":"Impostômetro e gastômetro","/contratos":"Contratos públicos","/cortes":"Cortes de gastos","/cpis":"CPIs","/crimes-politicos":"Crimes de políticos","/dividas/devedores":"Maiores devedores","/dividas/empresas":"Dívidas das empresas","/dividas/estados":"Dívidas dos estados","/dividas/familias-estados":"Dívidas das famílias por estado","/dividas/municipios":"Dívidas das cidades","/economia":"Economia","/economia-empresas":"Economia das empresas","/eleicoes/anos":"Anos de eleição","/emendas":"Emendas parlamentares","/energia-tarifas":"Tarifas de energia","/ensino":"Ensino (IDEB)","/escandalos":"Escândalos","/faccoes":"Facções","/fluxo-federativo":"Fluxo federativo","/fundos":"Fundo eleitoral","/gastos/entes":"Gastos por ente","/gastos/evolucao":"Evolução dos gastos","/gastos/funcao":"Gastos por função","/historico-estados":"Histórico dos estados","/igc":"Faculdades (IGC)","/indicadores":"Indicadores","/indicadores-sociais":"Indicadores sociais","/iva":"Reforma tributária (IVA)","/julgamentos":"Julgamentos dos tribunais","/justica":"Fila dos tribunais","/legislacao":"Leis e normas","/lista-suja":"Lista suja do trabalho escravo","/mapa/estados":"Mapa dos estados","/multas-ambientais":"Multas ambientais","/municipios":"Municípios","/noticias":"Notícias","/obras":"Obras","/obras-gestao":"Andamento das obras","/orgaos":"Órgãos","/parlamentares":"Parlamentares","/partidos/composicao":"Composição dos partidos","/policias":"Polícias","/premios":"Prêmios","/proposicoes":"Projetos de lei","/recuperacao-judicial/resumo":"Recuperação judicial","/renuncia-fiscal":"Renúncia fiscal","/resumo-contratos":"Resumo dos contratos","/riscos":"Desastres e riscos","/sancoes":"Empresas punidas","/saneamento":"Saneamento","/saude":"Saúde (resumo)","/saude/municipios":"Saúde por município","/saude/painel":"Painel de saúde","/seguranca":"Segurança pública","/social":"Social por estado","/social/municipios":"Social por município","/tcu-inabilitados":"Inabilitados pelo TCU","/tcu-irregulares":"Contas irregulares (TCU)","/trabalho":"Trabalho e renda","/transito":"Trânsito","/transito/agora":"Trânsito agora","/transito/malha":"Malha viária","/viagens":"Viagens a serviço","/votacoes":"Votações","/estados/:id":"Ficha de um estado","/estados/:x/fluxo":"Fluxo federativo de um estado","/estados/:x/resumo":"Resumo de um estado","/malhas/:id":"Malha do mapa (um estado)","/municipios/:id":"Ficha de um município","/parlamentares/:id":"Perfil de um parlamentar","/parlamentares/:x/atuacao":"Atuação de um parlamentar","/eleicoes/:x/estados":"Eleição: resultado por estado","/eleicoes/:x/cargos":"Eleição: cargos do ano","/eleicoes/:x/:x":"Eleição de um estado","/eleicoes/:x/:x/cargos":"Eleição de um estado: cargos","/eleicoes/:x/:x/mapa":"Eleição de um estado: mapa","/eleicoes/candidato/:id":"Perfil de um candidato","/empresas/:id":"Ficha de uma empresa","/contratos/:id":"Ficha de um contrato","/fornecedores/:id":"Ficha de um fornecedor","/legislacao/:id":"Ficha de uma lei ou norma","/obras/:id":"Ficha de uma obra","/orgaos/:id":"Ficha de um órgão","/policias/:id":"Ficha de uma polícia","/proposicoes/:id":"Ficha de um projeto de lei","/votacoes/:id":"Ficha de uma votação","/escandalos/:id":"Ficha de um escândalo"};
function artNome(p){if(ART_NOMES[p])return ART_NOMES[p];const t=p.replace(/^\//,"").split("/").map(x=>x.startsWith(":")?"(escolha)":x.replace(/-/g," ")).join(" › ");return t.charAt(0).toUpperCase()+t.slice(1)}
const artRot=k=>{if(typeof k==="number")return "Coluna "+(k+1);const t=String(k).replace(/[_-]+/g," ").trim();return t.charAt(0).toUpperCase()+t.slice(1)};
const artTxt=(v,n)=>{const t=v==null?"":typeof v==="object"?JSON.stringify(v):String(v);return t.length>(n||90)?t.slice(0,n||90)+"…":t};
const artTipo=v=>v&&typeof v==="object"?"json":typeof v==="number"?"num":typeof v==="boolean"?"bool":"txt";
const artValTxt=v=>v==null?"":typeof v==="object"?JSON.stringify(v,null,1):String(v);
function artLeCampo(txt,tipo,nome,orig){
 if(tipo==="json"){if(txt.trim()==="")return{v:[]};try{return{v:JSON.parse(txt)}}catch(e){return{err:"O campo "+nome+" precisa estar em formato JSON válido."}}}
 if(tipo==="num"){if(txt.trim()==="")return{v:null};const n=Number(txt.replace(",","."));return Number.isNaN(n)?{err:"O campo "+nome+" precisa ser um número."}:{v:n}}
 if(tipo==="bool")return{v:txt.trim().toLowerCase()==="true"};
 if(orig===null&&txt==="")return{v:null};
 return{v:txt}}
const AD_CSS=`
.ad{display:grid;gap:18px;color:var(--ink)}
.ad a{text-decoration:none}
.ad-tabs{display:flex;gap:2px;overflow-x:auto;border-bottom:1px solid var(--line)}
.ad-tabs a{padding:11px 14px;color:var(--ink2);font-weight:500;white-space:nowrap;border-radius:8px 8px 0 0}
.ad-tabs a:hover{background:var(--soft)}
.ad-tabs a.on{color:var(--blue);font-weight:600;box-shadow:inset 0 -2px 0 var(--blue)}
.ad h2{margin:0;font-size:19px}
.ad h3{margin:0;font-size:15px}
.ad .mut{color:var(--muted);font-size:13px}
.ad-note{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:11px 14px;color:var(--ink2);font-size:13px}
.ad-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
.ad-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:6px;color:var(--ink);transition:border-color .15s,box-shadow .15s}
a.ad-card:hover{border-color:var(--blue);box-shadow:0 3px 14px rgba(47,85,151,.12)}
.ad-card p{margin:0;color:var(--ink2);font-size:13px}
.ad-card .go{margin-top:auto;padding-top:8px;color:var(--blue);font-weight:600;font-size:13px}
.ad-card .n{font-size:26px;font-weight:700;font-variant-numeric:tabular-nums}
.ad-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.ad-step{display:flex;gap:10px;align-items:flex-start;font-size:13px;color:var(--ink2)}
.ad-step>b{flex:0 0 26px;height:26px;border-radius:50%;background:var(--tint);color:var(--blue);display:grid;place-items:center;font-size:13px}
.ad-box{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:18px;display:grid;gap:14px}
.ad-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.ad-back{color:var(--blue);font-weight:500;font-size:13.5px}
.ad label{display:grid;gap:5px;font-size:13px;color:var(--ink2);font-weight:500;min-width:0}
.ad label small{color:var(--muted);font-weight:400}
.ad input,.ad select,.ad textarea{font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;width:100%;min-width:0}
.ad textarea{resize:vertical;line-height:1.45}
.ad input:focus,.ad select:focus,.ad textarea:focus{outline:2px solid var(--blue);outline-offset:1px;border-color:var(--blue)}
.ad .b{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:10px;padding:9px 16px;font:inherit;font-weight:600;font-size:13.5px;cursor:pointer;border:1px solid var(--line);background:var(--surface);color:var(--ink);white-space:nowrap}
.ad .b:hover{background:var(--soft)}
.ad .b.p{background:var(--blue);border-color:var(--blue);color:#fff}
.ad .b.p:hover{filter:brightness(1.08)}
.ad .b.d{color:#B42318;border-color:#F0C4BE}
.ad .b.s{padding:6px 12px;font-size:13px}
.ad .b[disabled]{opacity:.55;cursor:default}
.ad .l{background:none;border:0;padding:0;color:var(--blue);font:inherit;font-weight:500;cursor:pointer}
.ad-grid2{display:grid;gap:14px;grid-template-columns:1fr}
@media(min-width:720px){.ad-grid2{grid-template-columns:1fr 1fr}}
.ad-list{display:grid;gap:8px}
.ad-li{display:flex;justify-content:space-between;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.ad-li div{min-width:0}
.ad-li b{display:block;font-size:14px}
.ad-li small{color:var(--muted);font-size:12px;overflow-wrap:anywhere}
.ad-tag{display:inline-block;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:600;background:var(--tint);color:var(--ink2)}
.ad-tag.ok{background:#E3F4EC;color:#1E7A53}
.ad-tag.mod{background:#FFF1D6;color:#8A5300}
.ad-chips{display:flex;flex-wrap:wrap;gap:8px}
.ad-chip{border:1px solid var(--line);background:var(--surface);color:var(--ink2);border-radius:999px;padding:6px 14px;font:inherit;font-size:13px;cursor:pointer}
.ad-chip.on{background:var(--blue);border-color:var(--blue);color:#fff}
.ad-tw{overflow:auto;max-height:calc(100vh - 300px);min-height:200px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.ad-t{width:100%;border-collapse:collapse;font-size:12.5px}
.ad-t th{position:sticky;top:0;z-index:1;background:var(--soft);color:var(--ink2);font-weight:600;text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
.ad-t td{padding:6px 10px;border-bottom:1px solid var(--line2);vertical-align:middle;line-height:1.3}
.ad-t tr:last-child td{border-bottom:0}
.ad-t td.c{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-t td.a{white-space:nowrap;text-align:left}
.ad-crumbs{display:flex;flex-wrap:wrap;gap:4px;font-size:13px;color:var(--muted);margin-top:4px}
.ad-crumbs a{color:var(--blue)}
.ad-err{color:#B42318;font-size:13px;min-height:1em;margin:0}
.ad-bar{position:fixed;left:50%;transform:translate(-50%,160%);bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:30;background:var(--ink);color:var(--surface);border-radius:14px;padding:10px 12px 10px 16px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 28px rgba(0,0,0,.28);width:min(560px,calc(100vw - 32px));transition:transform .2s}
.ad-bar.on{transform:translate(-50%,0)}
.ad-bar span{flex:1;font-size:13px}
.ad-bar .b{border-color:transparent}
@media(max-width:900px){.ad-bar{bottom:calc(72px + env(safe-area-inset-bottom,0px))}}
.ad-toast{position:fixed;left:50%;transform:translate(-50%,-200%);top:calc(16px + env(safe-area-inset-top,0px));z-index:40;background:#1E7A53;color:#fff;border-radius:12px;padding:10px 18px;font-size:13.5px;font-weight:600;transition:transform .2s;box-shadow:0 6px 20px rgba(0,0,0,.2);max-width:calc(100vw - 32px)}
.ad-toast.on{transform:translate(-50%,0)}
details.ad-more summary{cursor:pointer;color:var(--blue);font-weight:500;font-size:13.5px}
@media(prefers-reduced-motion:reduce){.ad-bar,.ad-toast{transition:none}}
.ad [hidden]{display:none!important}
.ad .chk{display:flex;gap:8px;align-items:center;color:var(--ink);font-weight:400}
.ad .chk input{width:18px;height:18px;flex:0 0 auto}
.ad-fs{border:1px solid var(--line);border-radius:12px;padding:10px 14px;display:grid;gap:8px;min-width:0}
.ad-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.ad-grid3{display:grid;gap:12px;grid-template-columns:1fr}
@media(min-width:720px){.ad-grid3{grid-template-columns:repeat(3,1fr)}}
.ad-mes{display:grid;grid-template-columns:70px 1fr minmax(120px,auto);gap:10px;align-items:center;font-size:13px}
.ad-mbar{height:8px;border-radius:99px;background:var(--line2);overflow:hidden}
.ad-mbar i{display:block;height:100%;border-radius:99px;background:var(--blue)}
.ad-fs legend{padding:0 6px;color:var(--ink2);font-weight:600;font-size:13px}
.ad-ic{flex:0 0 auto;display:grid;place-items:center;width:38px;height:38px;border-radius:11px;background:var(--tint);color:var(--blue)}
.ad-ic.y{background:#FFF1B8;color:#7A5200}
.ad-ic svg,.ad-tabs svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ad-tabs svg{width:18px;height:18px}
.ad-tabs a{display:flex;align-items:center;gap:8px}
.ad-grp .ad-top h3{margin:0}
[data-theme="dark"] .ad-ic.y{background:#3A3217;color:#F5D77A}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .ad-ic.y{background:#3A3217;color:#F5D77A}}
`;
function artToast(t){const e=$("#adToast");if(!e)return;e.textContent=t;e.classList.add("on");clearTimeout(window.ART_TT);window.ART_TT=setTimeout(()=>e.classList.remove("on"),3800)}
/* ----- guardar e aplicar alterações ----- */
window.ART_OVR={};const ART_OVRDOCS={};
function artKey(p){const [c,q]=String(p).split("?");if(!q)return c;const ps=q.split("&").filter(Boolean).map(x=>x.split("=")).filter(a=>a[1]!==undefined&&a[1]!=="").map(a=>a[0]+"="+a[1]).sort();return c+(ps.length?"?"+ps.join("&"):"")}
function artOvr(p){return window.ART_OVR[artKey(p)]}
const artH=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(36)};
async function artOvrAplicar(){try{const db=await usarCap("db");if(!db)return;
 const snap=await Promise.race([db.collection("api").limit(1000).get(),new Promise(r=>setTimeout(()=>r(null),3000))]);if(!snap)return;
 const g={};snap.docs.forEach(d=>{if(!d.exists)return;const x=d.data();if(!x||typeof x.k!=="string")return;const e=(g[x.k]=g[x.k]||{n:x.n,p:[],ids:[]});e.p[x.i]=x.json;e.ids.push(d.id)});
 Object.entries(g).forEach(([k,v])=>{if(v.p.length===v.n&&v.p.every(s=>typeof s==="string")){try{window.ART_OVR[k]=JSON.parse(v.p.join(""));ART_OVRDOCS[k]=v.ids}catch(e){}}})}catch(e){}}
async function artOvrSalvar(key,data){const j=JSON.stringify(data);if(j.length>3000000){const e=new Error("grande");e.code="grande";throw e}
 const N=80000,n=Math.max(1,Math.ceil(j.length/N)),h=artH(key),velhos=(ART_OVRDOCS[key]||[]).slice(),ids=[];
 for(let i=0;i<n;i++){const id=h+"-"+i;ids.push(id);await ARTDB.collection("api").doc(id).set({k:key,i,n,json:j.slice(i*N,(i+1)*N),atualizada_em:new Date().toISOString()})}
 for(const id of velhos)if(!ids.includes(id))await ARTDB.collection("api").doc(id).delete();
 ART_OVRDOCS[key]=ids;window.ART_OVR[key]=JSON.parse(j)}
async function artOvrApagar(key){for(const id of (ART_OVRDOCS[key]||[]))await ARTDB.collection("api").doc(id).delete();delete ART_OVRDOCS[key];delete window.ART_OVR[key]}
const ART_DS=[
 {k:"normas",g:"Leis e Projetos",t:"Leis e normas",r:()=>typeof NORMAS==="undefined"?null:NORMAS},
 {k:"leis-federais",g:"Leis e Projetos",t:"Principais leis federais",c:["Grupo","Nome","Norma","Para que serve"],r:()=>typeof LEIS_FED==="undefined"?null:LEIS_FED},
 {k:"constituicao-resumo",g:"Constituição",t:"Resumo de cada artigo",c:["Artigo","Tema","Resumo"],r:()=>typeof CF_RESUMO==="undefined"?null:CF_RESUMO},
 {k:"constituicao-artigos",g:"Constituição",t:"Artigos principais",c:["Artigo","Tema","Resumo"],r:()=>typeof CF_ARTIGOS==="undefined"?null:CF_ARTIGOS},
 {k:"constituicao-titulos",g:"Constituição",t:"Títulos da Constituição",c:["Título","Nome","Artigos","Resumo","Subitens"],r:()=>typeof CF_TITULOS==="undefined"?null:CF_TITULOS},
 {k:"cargos",g:"Poderes e cargos",t:"Quem ocupa cada cargo",r:()=>typeof NO_CARGO==="undefined"?null:NO_CARGO},
 {k:"ministros",g:"Poderes e cargos",t:"Ministros de Estado",c:["Cargo","Nome","Ativo (1 sim, 0 não)"],r:()=>typeof MINISTROS==="undefined"?null:MINISTROS},
 {k:"colegiados",g:"Poderes e cargos",t:"Tribunais e colegiados",r:()=>typeof COLEGIADOS==="undefined"?null:COLEGIADOS},
 {k:"cargos-indicados",g:"Poderes e cargos",t:"Cargos de indicação",c:["Esfera","Poder","Cargo","Quem indica","Quem aprova","Mandato"],r:()=>typeof CARGOS_IND==="undefined"?null:CARGOS_IND},
 {k:"sigilos",g:"Transparência",t:"Sigilos",r:()=>typeof SIGILOS==="undefined"?null:SIGILOS},
 {k:"impostos",g:"Economia",t:"Impostos (grupos)",c:["Grupo","Itens"],r:()=>typeof IMP_GRUPOS==="undefined"?null:IMP_GRUPOS},
 {k:"unidades",g:"Segurança",t:"Unidades policiais",c:["UF","Corporação","Sigla","Nome","Descrição"],r:()=>typeof UNIDADES==="undefined"?null:UNIDADES}
];
async function artDadosAplicar(){try{const db=await usarCap("db");if(!db)return;
 const snap=await Promise.race([db.collection("dados").limit(100).get(),new Promise(r=>setTimeout(()=>r(null),3000))]);if(!snap)return;
 snap.docs.forEach(d=>{if(!d.exists)return;const ds=ART_DS.find(x=>x.k===d.id);if(!ds)return;const arr=ds.r();if(!Array.isArray(arr))return;
  try{const l=JSON.parse(d.data().json);if(Array.isArray(l)){ds.orig=ds.orig||JSON.parse(JSON.stringify(arr));arr.splice(0,arr.length,...l);ds.alt=true}}catch(e){}})}catch(e){}}
async function artDsSalvar(ds,linhas){await ARTDB.collection("dados").doc(ds.k).set({json:JSON.stringify(linhas),atualizada_em:new Date().toISOString()});const a=ds.r();if(Array.isArray(a)){ds.orig=ds.orig||JSON.parse(JSON.stringify(a));a.splice(0,a.length,...linhas)}ds.alt=true}
/* ----- editor único (serve para os dados das telas e para as listas do site) ----- */
function artGet(r,nav){let x=r;for(const k of nav)x=x==null?undefined:x[k];return x}
function artSpec(entry,ref,cols){
 if(Array.isArray(entry))return entry.map((v,i)=>({k:i,l:(cols&&cols[i])||artRot(i),v,t:artTipo(ref?ref[i]:v)}));
 if(entry&&typeof entry==="object")return Object.keys(entry).map(k=>({k,l:artRot(k),raw:k,v:entry[k],t:artTipo(ref?ref[k]:entry[k])}));
 return[{k:null,l:"Valor",v:entry,t:artTipo(ref!==undefined?ref:entry)}]}
function artFormHtml(T,x){const novo=T.edit==="novo";let entry,ref;
 if(Array.isArray(x)){const p=x[0];ref=p;entry=novo?(Array.isArray(p)?p.map(()=>""):(p&&typeof p==="object"?Object.fromEntries(Object.keys(p).map(k=>[k,""])):"")):x[T.edit]}else{entry=x}
 if(!novo)ref=undefined;
 const spec=artSpec(entry,ref,T.cols);T.spec=spec;T.entry=entry;
 const objeto=!Array.isArray(entry)&&entry&&typeof entry==="object";
 const extra=objeto?'<div class="ad-grid2"><label>Adicionar um campo novo (nome)<input name="nk" placeholder="opcional"></label><label>Valor do campo novo<input name="nv" placeholder="opcional"></label></div>':"";
 const tit=novo?"Nova linha":(T.edit==="campos"?"Editar campos":"Editar linha "+(T.edit+1));
 return `<form id="artForm" class="ad-box" novalidate><div class="ad-top"><h3>${tit}</h3><a href="#" id="artVolta" class="ad-back">‹ Cancelar</a></div><p class="mut" style="margin:0">Altere o que precisar e clique em <b>Concluir</b>. Depois clique em <b>Salvar alterações</b> para valer no site.</p>${spec.map((s,i)=>{const v=artValTxt(s.v);return `<label>${esc(String(s.l))}${s.raw&&s.raw!==s.l?` <small>(${esc(s.raw)})</small>`:""}${s.t==="json"?' <small>lista ou objeto em formato JSON</small>':""}<textarea name="f${i}" rows="${s.t==="json"?6:(v.length>110?4:2)}">${esc(v)}</textarea></label>`}).join("")}${extra}<p class="ad-err" id="artFErr" role="alert"></p><div class="ad-top"><div>${novo||T.edit==="campos"?"":'<button type="button" class="b d" id="artDel">Apagar esta linha</button>'}</div><button class="b p" type="submit">Concluir</button></div></form>`}
function artLinhasHtml(T,x){
 const ehObj=x.length&&x.every(r=>r&&typeof r==="object"&&!Array.isArray(r)),ehArr=x.length&&x.every(Array.isArray);let cols;
 if(ehObj){cols=[];x.slice(0,300).forEach(r=>Object.keys(r).forEach(k=>{if(!cols.includes(k))cols.push(k)}))}
 else if(ehArr){const n=Math.max(...x.slice(0,300).map(r=>r.length));cols=Array.from({length:n},(_,i)=>i)}
 else cols=[null];
 const mostra=cols.slice(0,6),q=(T.q||"").toLowerCase().trim(),lim=T.pag*100,cel=(r,c)=>c===null?r:(r==null?"":r[c]);
 const idx=x.map((_,i)=>i).filter(i=>!q||JSON.stringify(x[i]).toLowerCase().includes(q));
 const rot=c=>c===null?"Valor":(typeof c==="number"?((T.cols&&T.cols[c])||artRot(c)):artRot(c));
 return {cab:"<th></th>"+mostra.map(c=>`<th>${esc(rot(c))}</th>`).join(""),
  corpo:idx.slice(0,lim).map(i=>{const r=x[i];return `<tr><td class="a"><button class="l" type="button" data-ed="${i}">Editar</button>${r&&typeof r==="object"&&Object.values(r).some(v=>v&&typeof v==="object")?` · <button class="l" type="button" data-abrir="${i}">Ver itens ›</button>`:""}</td>${mostra.map(c=>`<td class="c">${esc(artTxt(cel(r,c)))}</td>`).join("")}</tr>`}).join("")||`<tr><td colspan="8" class="mut">${q?"Nada encontrado para esta busca.":"Nenhuma linha."}</td></tr>`,
  info:idx.length===x.length?`${x.length} linhas`:`${idx.length} de ${x.length} linhas`,mais:idx.length>lim}}
function artArrHtml(T,x){const L=artLinhasHtml(T,x);
 return `<div class="ad-top"><input id="adQ" type="search" placeholder="Buscar nesta lista…" value="${esc(T.q||"")}" style="max-width:320px"><button class="b p" id="artNovo" type="button">+ Adicionar linha</button></div><div class="mut" id="adInfo">${L.info}</div><div class="ad-tw"><table class="ad-t"><thead><tr id="adCab">${L.cab}</tr></thead><tbody id="adTb">${L.corpo}</tbody></table></div><div id="adMais">${L.mais?'<button class="b" id="artMais" type="button">Mostrar mais linhas</button>':""}</div>`}
function artObjHtml(T,x){const ks=Object.keys(x);
 return `<div class="ad-top"><span class="mut">${ks.length} campos</span><button class="b p" type="button" data-ed="campos">Editar campos</button></div><div class="ad-tw"><table class="ad-t"><thead><tr><th>Campo</th><th>Valor</th><th></th></tr></thead><tbody>${ks.map(k=>{const v=x[k],n=v&&typeof v==="object";return `<tr><td>${esc(artRot(k))} <small class="mut">${esc(k)}</small></td><td class="c">${esc(n?(Array.isArray(v)?"lista com "+v.length+" itens":"grupo com "+Object.keys(v).length+" campos"):artTxt(v))}</td><td class="a">${n?`<button class="l" type="button" data-abrir="${esc(JSON.stringify(k))}">Ver itens ›</button>`:""}</td></tr>`}).join("")}</tbody></table></div>`}
function artEditor(){const T=window.ART_T,box=$("#artEd");if(!T||!box)return;
 const x=artGet(T.ED,T.nav);
 const crumbs=[`<a href="#" data-n="-1">Início</a>`,...T.nav.map((k,i)=>`<a href="#" data-n="${i}">${esc(artRot(k))}</a>`)].join(" › ");
 let corpo;
 if(T.edit!==null)corpo=artFormHtml(T,x);
 else if(Array.isArray(x))corpo=artArrHtml(T,x);
 else if(x&&typeof x==="object")corpo=artObjHtml(T,x);
 else corpo=`<p>${esc(artValTxt(x))}</p>`;
 box.innerHTML=`<div class="ad-box"><div class="ad-top"><div style="display:flex;gap:12px;align-items:center">${adIc(T.ic||"relatorios")}<div><h2>${esc(T.titulo)}</h2><div class="ad-crumbs">${crumbs}</div></div></div><div>${T.custom?'<span class="ad-tag mod">Alterado</span> <button class="b s d" id="artRest" type="button">Voltar ao original</button>':'<span class="ad-tag">Original</span>'}</div></div>${T.ro?'<div class="ad-note">Você pode ver esta base, mas não tem permissão para alterar.</div>':""}${corpo}</div><div class="ad-bar${T.dirty?" on":""}" id="adBar" role="status"><span>Você tem alterações que ainda não foram salvas.</span><button class="b s" id="adDesc" type="button">Descartar</button><button class="b p s" id="artSalva" type="button">Salvar alterações</button></div>`;
 if(T.ro)box.querySelectorAll("#artNovo,#artRest").forEach(x=>x.remove());
 artWire();
 if(T.ro)box.querySelectorAll("[data-ed]").forEach(x=>{if(x.textContent==="Editar")x.textContent="Ver"});
 const f=$("#artForm");if(f)artWireForm(f,x)}
function artWire(){const T=window.ART_T,box=$("#artEd");
 box.querySelectorAll("[data-n]").forEach(a=>a.onclick=e=>{e.preventDefault();T.nav=T.nav.slice(0,+a.dataset.n+1);T.edit=null;T.pag=1;T.q="";artEditor()});
 artWireLinhas();
 const nv=$("#artNovo");if(nv)nv.onclick=()=>{T.edit="novo";artEditor()};
 box.querySelectorAll("[data-ed='campos']").forEach(a=>a.onclick=()=>{T.edit="campos";artEditor()});
 const q=$("#adQ");if(q)q.oninput=()=>{T.q=q.value;T.pag=1;artAtualizaLinhas()};
 $("#artSalva").onclick=async()=>{const bt=$("#artSalva");bt.disabled=true;try{await T.save();artLog("salvou alterações",T.titulo);T.dirty=false;T.custom=true;artEditor();artToast("Salvo. As telas do site já mostram os novos dados.")}catch(e){bt.disabled=false;artToast(e&&e.code==="grande"?"Ficou grande demais para guardar aqui (limite de 3 MB).":artMsg(e))}};
 $("#adDesc").onclick=()=>T.reabrir();
 const rs=$("#artRest");if(rs){let c=false;rs.onclick=async()=>{if(!c){c=true;rs.textContent="Confirmar: voltar ao original";return}rs.disabled=true;try{await T.restore();artLog("voltou ao original",T.titulo);T.reabrir();artToast("Voltou ao original.")}catch(e){rs.disabled=false;artToast(artMsg(e))}}}}
function artWireLinhas(){const T=window.ART_T,box=$("#artEd");
 box.querySelectorAll("[data-abrir]").forEach(a=>a.onclick=()=>{T.nav.push(JSON.parse(a.dataset.abrir));T.pag=1;T.q="";artEditor()});
 box.querySelectorAll("[data-ed]:not([data-ed='campos'])").forEach(a=>a.onclick=()=>{T.edit=JSON.parse(a.dataset.ed);artEditor()});
 const mais=$("#artMais");if(mais)mais.onclick=()=>{T.pag++;artAtualizaLinhas()}}
function artAtualizaLinhas(){const T=window.ART_T,x=artGet(T.ED,T.nav),L=artLinhasHtml(T,x);
 $("#adCab").innerHTML=L.cab;$("#adTb").innerHTML=L.corpo;const inf=document.createElement("div");inf.id="adInfo";inf.className="mut";inf.textContent=L.info;$("#adInfo").replaceWith(inf);$("#adMais").innerHTML=L.mais?'<button class="b" id="artMais" type="button">Mostrar mais linhas</button>':"";artWireLinhas()}
function artWireForm(f,x){const T=window.ART_T,err=$("#artFErr");
 if(T.ro){f.querySelectorAll("textarea,input").forEach(y=>{y.disabled=true});f.querySelectorAll("button[type=submit],#artDel").forEach(y=>y.remove())}
 $("#artVolta").onclick=e=>{e.preventDefault();T.edit=null;artEditor()};
 f.onsubmit=e=>{e.preventDefault();err.textContent="";const vals=[];
  for(let i=0;i<T.spec.length;i++){const s=T.spec[i],r=artLeCampo(f["f"+i].value,s.t,String(s.l),s.v);if(r.err){err.textContent=r.err;return}vals.push(r.v)}
  let ne;const en=T.entry;
  if(Array.isArray(en))ne=vals;else if(en&&typeof en==="object"){ne={};T.spec.forEach((s,i)=>{ne[s.k]=vals[i]});const nk=f.nk&&f.nk.value.trim();if(nk)ne[nk]=f.nv.value}else ne=vals[0];
  if(Array.isArray(x)){if(T.edit==="novo")x.push(ne);else x[T.edit]=ne}
  else{Object.keys(x).forEach(k=>{delete x[k]});Object.assign(x,ne)}
  T.edit=null;T.dirty=true;artEditor()};
 const del=$("#artDel");let c2=false;
 if(del)del.onclick=()=>{if(!c2){c2=true;del.textContent="Confirmar: apagar";return}x.splice(T.edit,1);T.edit=null;T.dirty=true;artEditor()}}
/* ----- banco de dados: cada base separada ----- */
const ART_GIC={"Leis e Projetos":"leis","Constituição":"constituicao","Poderes e cargos":"orgaos","Pessoas e empresas":"pessoas","Transparência":"escandalos","Economia":"indicadores","Segurança":"seguranca"};
const ART_CIC={noticia:"noticias",premio:"premios",dados:"indicadores",explicacao:"leis"};
const adIc=(k,y)=>`<span class="ad-ic${y?" y":""}">${svgI(I[k]?k:"relatorios")}</span>`;
async function artAbrir(path,sec){const box=$("#artEd");if(!box)return;box.innerHTML=rload();
 try{const d=await apiGet(path),key=artKey(path),clone=JSON.parse(JSON.stringify(d));
  window.ART_T={titulo:artNome(path.split("?")[0])+(path.includes("?")?" ("+path.split("?")[1]+")":""),ic:sec,ro:!artAlt("telas"),ED:clone,nav:[],edit:null,pag:1,q:"",dirty:false,custom:artOvr(path)!==undefined,
   save:()=>artOvrSalvar(key,window.ART_T.ED),restore:()=>artOvrApagar(key),reabrir:()=>artAbrir(path,sec)};
  artEditor();box.scrollIntoView({behavior:"smooth",block:"start"})}
 catch(e){box.innerHTML='<div class="ad-note">Este dado não está na cópia do sistema que veio com o site.</div>'}}
function artListaAbrir(ds){const box=$("#artEd");const a=ds.r();if(!Array.isArray(a)){box.innerHTML='<div class="ad-note">Esta lista não está disponível nesta versão.</div>';return}
 window.ART_T={titulo:ds.t,ic:ART_GIC[ds.g]||"relatorios",ro:!artAlt("listas"),ED:JSON.parse(JSON.stringify(a)),nav:[],edit:null,pag:1,q:"",dirty:false,custom:!!ds.alt,cols:ds.c,
  save:()=>artDsSalvar(ds,window.ART_T.ED),
  restore:async()=>{await ARTDB.collection("dados").doc(ds.k).delete();if(ds.orig){a.splice(0,a.length,...JSON.parse(JSON.stringify(ds.orig)))}ds.alt=false},
  reabrir:()=>artListaAbrir(ds)};
 artEditor()}
function artBancoMontar(b,sub){
 if(!sub){
  const tel=ART_SEC.map(([k,t])=>({k,t,l:ART_EPS.filter(p=>artSecDe(p)===k)})).filter(g=>g.l.length);
  const gl={};ART_DS.forEach(d=>{(gl[d.g]=gl[d.g]||[]).push(d)});
  const linha=(ic,id,nome,sub2,alt)=>`<div class="ad-li" data-q="${esc((nome+" "+sub2).toLowerCase())}"><div style="display:flex;gap:10px;align-items:center;min-width:0">${adIc(ic)}<div><b>${esc(nome)}</b><small>${esc(sub2)}</small></div></div><span>${alt?'<span class="ad-tag mod">Alterado</span> ':""}<a class="b s" href="#/admin/banco/${id}">Abrir</a></span></div>`;
  const grupo=(ic,titulo,n,corpo)=>`<div class="ad-box ad-grp"><div class="ad-top"><div style="display:flex;gap:10px;align-items:center">${adIc(ic,true)}<h3>${esc(titulo)}</h3></div><span class="mut">${n} ${n===1?"base":"bases"}</span></div><div class="ad-list">${corpo}</div></div>`;
  b.innerHTML=`<div style="display:flex;gap:12px;align-items:center">${adIc("banco",true)}<div><h2>Banco de dados</h2><p class="mut" style="margin:2px 0 0">Cada base fica separada. Escolha uma para ver, alterar, adicionar ou tirar informações.</p></div></div>
  <input id="adBusca" type="search" placeholder="Buscar uma base (ex.: saúde, ministros, eleições)…" style="max-width:440px">
  <h3>Telas do sistema</h3>
  ${tel.map(g=>grupo(g.k,g.t,g.l.length,g.l.map(p=>linha(g.k,encodeURIComponent(p),artNome(p),p,window.ART_OVR[p]!==undefined)).join(""))).join("")}
  <h3>Textos e listas do site</h3>
  ${Object.entries(gl).map(([g,ds])=>grupo(ART_GIC[g]||"relatorios",g,ds.length,ds.map(d=>{const a=d.r();return linha(ART_GIC[g]||"relatorios","lista-"+d.k,d.t,Array.isArray(a)?a.length+" linhas":"indisponível",!!d.alt)}).join(""))).join("")}
  <div class="ad-box"><div class="ad-top"><div style="display:flex;gap:10px;align-items:center">${adIc("banco")}<h3>Banco do servidor</h3></div><span class="ad-tag">Em breve</span></div><p class="mut" style="margin:0">Quando o banco de dados for ligado, cada tabela dele entra aqui como uma base separada, com as mesmas opções de ver, alterar, adicionar e tirar.</p></div>
  <details class="ad-more"><summary>Abrir outro endereço (por exemplo, de um estado ou ano)</summary><form id="adEnd" class="ad-box" novalidate style="margin-top:10px"><label>Endereço do dado<input name="ep" placeholder="/eleicoes/2022/SP/cargos"><small>Pode acrescentar filtros no fim, como ?uf=SP</small></label><p class="ad-err" id="adEndE"></p><div><button class="b p" type="submit">Abrir</button></div></form></details>`;
  const q=$("#adBusca");q.oninput=()=>{const t=q.value.toLowerCase().trim();b.querySelectorAll(".ad-grp").forEach(g=>{let n=0;g.querySelectorAll(".ad-li").forEach(li=>{const ok=!t||li.dataset.q.includes(t);li.hidden=!ok;if(ok)n++});g.hidden=!n})};
  b.querySelector("#adEnd").onsubmit=e=>{e.preventDefault();const p=e.target.ep.value.trim();if(!p.startsWith("/")){$("#adEndE").textContent="Informe um endereço que comece com /.";return}location.hash="#/admin/banco/"+encodeURIComponent(p)};
  return}
 let id;try{id=decodeURIComponent(sub)}catch(e){id=sub}
 b.innerHTML=`<div><a class="ad-back" href="#/admin/banco">‹ Banco de dados</a></div><div id="artEd"></div>`;
 const box=$("#artEd");
 if(id.startsWith("lista-")){const ds=ART_DS.find(x=>x.k===id.slice(6));if(ds)artListaAbrir(ds);else box.innerHTML='<div class="ad-note">Base não encontrada.</div>';return}
 if(id.startsWith("/")){
  if(id.includes(":")){box.innerHTML=`<form id="adEnd2" class="ad-box" novalidate><h3>Falta um valor</h3><p class="mut" style="margin:0">Troque :x pelo valor real (por exemplo o ano ou a sigla do estado) e clique em Abrir.</p><label>Endereço do dado<input name="ep" value="${esc(id)}"></label><p class="ad-err" id="adEndE2"></p><div><button class="b p" type="submit">Abrir</button></div></form>`;
   $("#adEnd2").onsubmit=e=>{e.preventDefault();const p=e.target.ep.value.trim();if(!p.startsWith("/")||p.includes(":")){$("#adEndE2").textContent="Informe um endereço sem :x.";return}location.hash="#/admin/banco/"+encodeURIComponent(p)};return}
  artAbrir(id,artSecDe(id.split("?")[0]));return}
 box.innerHTML='<div class="ad-note">Base não encontrada.</div>'}
/* ----- notícias e prêmios autorais ----- */
async function artVit(id,d){const ref=ARTDB.collection("vitrine").doc(id);
 if(d&&d.publicada)await ref.set({titulo:d.titulo,categoria:d.categoria,resumo:d.resumo,corpo:d.corpo,fonte:d.fonte,video:d.video,capa_id:d.capa_id||"",atualizada_em:d.atualizada_em});else await ref.delete()}
async function artVitrine(cat,sel,titulo){try{const db=await usarCap("db");const box=$(sel);if(!db||!box)return;
 const s=await db.collection("vitrine").orderBy("atualizada_em","desc").limit(50).get();
 const l=s.docs.filter(d=>d.exists&&d.data().categoria===cat).map(d=>d.data());if(!l.length)return;
 box.innerHTML=`<div class="panel mt"><h2>${esc(titulo)}</h2>${l.map(p=>`<details><summary><b>${esc(p.titulo)}</b>${p.resumo?" — "+esc(p.resumo):""}</summary>${p.capa_id?`<img src="/_blob/${esc(p.capa_id)}" alt="" style="max-width:100%;border-radius:10px;margin:8px 0">`:""}<div class="pub-corpo">${pubCorpo(p.corpo||"")}</div>${p.fonte?`<p class="muted small">Fonte: ${esc(p.fonte)}</p>`:""}${p.video?`<p class="small"><a href="${esc(p.video)}" target="_blank" rel="noopener noreferrer">Ver vídeo</a></p>`:""}</details>`).join("")}</div>`}catch(e){}}
function artPostsLista(b,pubs,ig){ig=ig||[];const igN=id=>{const n=ig.filter(x=>x.vinculos&&x.vinculos.texto===id).length;return n?`<span class="ad-tag">Instagram ${n}</span> `:""};
 const cat=window.ART_CATF||"todas",lista=cat==="todas"?pubs:pubs.filter(p=>p.categoria===cat),n=k=>k==="todas"?pubs.length:pubs.filter(p=>p.categoria===k).length;
 b.innerHTML=`<div class="ad-top"><div style="display:flex;gap:12px;align-items:center">${adIc("noticias",true)}<div><h2>Notícias</h2><p class="mut" style="margin:2px 0 0">Textos seus (notícias e prêmios autorais). Os publicados aparecem nas abas Notícias e Prêmios do site.</p></div></div>${artAlt("posts")?'<a class="b p" href="#/admin/posts/novo">+ Novo texto</a>':""}</div>
 <div class="ad-chips" role="group" aria-label="Tipo">${[["todas","Todos"],...Object.entries(ART_CAT)].map(([k,t])=>`<button type="button" class="ad-chip${cat===k?" on":""}" data-cat="${k}">${t} (${n(k)})</button>`).join("")}</div>
 <div class="ad-list">${lista.map(p=>`<div class="ad-li"><div style="display:flex;gap:10px;align-items:center;min-width:0">${adIc(ART_CIC[p.categoria]||"noticias")}<div><b>${esc(p.titulo||"(sem título)")}</b><small>${esc(ART_CAT[p.categoria]||p.categoria||"")}${p.atualizada_em?" · "+fdr(p.atualizada_em.slice(0,10)):""}</small></div></div><span>${p.publicada?'<span class="ad-tag ok">Publicado</span>':'<span class="ad-tag">Rascunho</span>'} ${igN(p.id)}<a class="b s" href="#/admin/posts/${esc(p.id)}">${artAlt("posts")?"Editar":"Ver"}</a></span></div>`).join("")||'<div class="ad-note">Nenhum texto aqui ainda. Clique em <b>+ Novo texto</b> para começar.</div>'}</div>`;
 b.querySelectorAll("[data-cat]").forEach(x=>x.onclick=()=>{window.ART_CATF=x.dataset.cat;route()});
 artNoticiasSite(b)}
async function artNoticiasSite(b){const box=document.createElement("div");box.className="ad-box mt";box.innerHTML=`<h3>Notícias que estão na aba Notícias do site</h3>${rload()}`;b.appendChild(box);
 if(!API.on){box.querySelector(".rload,.rload-box")&&(box.innerHTML=`<h3>Notícias que estão na aba Notícias do site</h3><p class="mut small">Aparecem quando o site estiver ligado ao servidor BRASIL+.</p>`);return}
 try{const t=await apiGet("/noticias?limit=60");const it=(t.itens||[]);
  box.innerHTML=`<h3>Notícias que estão na aba Notícias do site <small class="mut">${nf(it.length)}</small></h3><p class="mut small" style="margin:0 0 8px">Esta lista é do robô (feeds dos veículos). Para mudar um texto seu, use "+ Novo texto" acima.</p><div class="ad-list">${it.map(n=>`<div class="ad-li"><div style="min-width:0"><b>${esc(limpaNw(n.titulo||""))}</b><small>${esc(n.veiculo||"")}${n.data?" · "+fdr(String(n.data).slice(0,10)):""}</small></div><a class="b s" href="${esu(n.link||"#")}" target="_blank" rel="noopener">Abrir</a></div>`).join("")||'<div class="ad-note">Nenhuma notícia coletada ainda.</div>'}</div>`;
 }catch(e){box.innerHTML=`<h3>Notícias que estão na aba Notícias do site</h3>`+rerro(e)}}
function artPostEditor(b,p){const v=p||{titulo:"",categoria:"noticia",resumo:"",corpo:"",fonte:"",video:"",publicada:false};
 const imgBox=artAlt("imagens")&&ART_ASSETS?`<div class="ad-box" style="gap:8px"><b>Imagem de capa</b>${v.capa_id?`<img src="/_blob/${esc(v.capa_id)}" alt="" style="max-width:260px;border-radius:10px">`:""}<input type="file" name="foto" accept="image/jpeg,image/png,image/webp"><small class="mut">JPEG, PNG ou WebP, até 3 MB.${v.capa_id?" Escolha outro arquivo para trocar.":""}</small>${v.capa_id?'<label class="chk"><input type="checkbox" name="semfoto"> <span>Tirar a imagem atual</span></label>':""}</div>`:(v.capa_id?`<img src="/_blob/${esc(v.capa_id)}" alt="" style="max-width:260px;border-radius:10px">`:"");
 b.innerHTML=`<div><a class="ad-back" href="#/admin/posts">‹ Voltar</a></div><form class="ad-box" novalidate><h2>${p?"Editar texto":"Novo texto"}</h2>
 <div class="ad-grid2"><label>Título<input name="titulo" maxlength="200" value="${esc(v.titulo)}" placeholder="Ex.: Quanto cada estado recebeu em 2026"></label>
 <label>Onde vai aparecer<select name="categoria">${Object.entries(ART_CAT).map(([k,t])=>`<option value="${k}"${v.categoria===k?" selected":""}>${t}${k==="noticia"?" (aba Notícias)":k==="premio"?" (aba Prêmios)":""}</option>`).join("")}</select></label></div>
 <label>Resumo <small>aparece ao lado do título</small><input name="resumo" maxlength="400" value="${esc(v.resumo||"")}"></label>
 <label>Texto <small>uma linha em branco separa os parágrafos</small><textarea name="corpo" rows="12" maxlength="25000">${esc(v.corpo||"")}</textarea></label>
 ${imgBox}
 <div class="ad-grid2"><label>Fonte <small>opcional</small><input name="fonte" maxlength="300" value="${esc(v.fonte||"")}"></label>
 <label>Link de vídeo <small>YouTube ou Vimeo, opcional</small><input name="video" maxlength="300" value="${esc(v.video||"")}" placeholder="https://youtu.be/…"></label></div>
 <label style="grid-template-columns:auto 1fr;align-items:center;gap:10px;color:var(--ink)"><input type="checkbox" name="publicada" style="width:18px;height:18px"${v.publicada?" checked":""}><span><b>Publicar no site</b><br><small>Desligado = rascunho, só você vê.</small></span></label>
 <p class="ad-err" role="alert"></p>
 <div class="ad-top"><div>${p?'<button type="button" class="b d" id="adApaga">Apagar este texto</button>':""}</div><button class="b p" type="submit">Salvar</button></div></form>`;
 const f=b.querySelector("form"),err=b.querySelector(".ad-err"),bt=f.querySelector("button[type=submit]");
 if(!artAlt("posts")){f.querySelectorAll("input,textarea,select").forEach(y=>{y.disabled=true});bt.remove();const a0=b.querySelector("#adApaga");if(a0)a0.remove()}
 f.onsubmit=async e=>{e.preventDefault();err.textContent="";
  const d={titulo:f.titulo.value.trim(),categoria:f.categoria.value,resumo:f.resumo.value.trim(),corpo:f.corpo.value,fonte:f.fonte.value.trim(),video:f.video.value.trim(),publicada:f.publicada.checked,atualizada_em:new Date().toISOString()};
  if(!d.titulo){err.textContent="Informe o título.";return}
  if(d.video&&!/^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//.test(d.video)){err.textContent="O vídeo precisa ser um link https do YouTube ou do Vimeo.";return}
  bt.disabled=true;
  try{d.capa_id=v.capa_id||"";const arq=f.foto&&f.foto.files[0];
   if(arq){if(!/^image\/(jpeg|png|webp)$/.test(arq.type)){err.textContent="A imagem precisa ser JPEG, PNG ou WebP.";bt.disabled=false;return}if(arq.size>3*1024*1024){err.textContent="A imagem precisa ter até 3 MB.";bt.disabled=false;return}const up=await ART_ASSETS.upload(arq);d.capa_id=up.id;artLog("inseriu imagem",d.titulo,arq.name)}
   if(f.semfoto&&f.semfoto.checked)d.capa_id="";
   let id;if(p){id=p.id;await ARTDB.collection("publicacoes").doc(id).set(d)}else{const r=await ARTDB.collection("publicacoes").add(d);id=r.id}
   await artVit(id,d);artLog(p?"editou texto":"criou texto",d.titulo,d.publicada?"publicado":"rascunho");artToast(d.publicada?"Salvo e publicado no site.":"Salvo como rascunho.");location.hash="#/admin/posts"}
  catch(er){err.textContent=artMsg(er);bt.disabled=false}};
 const ap=b.querySelector("#adApaga");let c=false;
 if(ap)ap.onclick=async()=>{if(!c){c=true;ap.textContent="Confirmar: apagar";return}
  ap.disabled=true;try{await ARTDB.collection("publicacoes").doc(p.id).delete();await artVit(p.id,null);artLog("apagou texto",p.titulo);artToast("Texto apagado.");location.hash="#/admin/posts"}
  catch(er){err.textContent=artMsg(er);ap.disabled=false;c=false;ap.textContent="Apagar este texto"}}}
/* ----- controle de atividade: quem fez o quê e quem tem acesso ----- */
async function artLog(acao,onde,detalhe){try{if(!ARTDB)return;await ARTDB.collection("atividade").add({quando:new Date().toISOString(),quem:ART_ME.id||"",email:ART_ME.email||"",acao,onde:onde||"",detalhe:detalhe||""})}catch(e){}}
const ART_ROT_VER=[["posts","Notícias e prêmios"],["banco","Banco de dados"],["bots","Bots (captura de dados)"],["instagram","Instagram"],["atividade","Controle de atividade"]];
const ART_ROT_ALT=[["posts","Criar e editar notícias e prêmios"],["telas","Alterar dados das telas"],["listas","Alterar textos e listas do site"],["imagens","Inserir imagens"],["instagram","Alterar a movimentação do Instagram"]];
const artQuando=i=>{try{return new Date(i).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"})}catch(e){return i||""}};
function artResumoPerm(pm){const v=ART_ROT_VER.filter(([k])=>pm&&pm.ver&&pm.ver[k]).map(x=>x[1]),a=ART_ROT_ALT.filter(([k])=>pm&&pm.alt&&pm.alt[k]).map(x=>x[1]);
 return `Vê: ${v.join(", ")||"nada"} · Altera: ${a.join(", ")||"nada"}`}
async function artAtividade(b){
 const db=ARTDB,dono=ART_ME.dono;
 const [ativ,acc]=await Promise.all([db.collection("atividade").orderBy("quando","desc").limit(500).get(),db.collection("acessos").get()]);
 const logs=ativ.docs.filter(d=>d.exists).map(d=>({id:d.id,...d.data()}));
 const pessoas=acc.docs.filter(d=>d.exists).map(d=>({id:d.id,...d.data()})).sort((x,y)=>String(x.email).localeCompare(String(y.email)));
 let nomes={};try{const u=await usarCap("user"),ids=[...new Set(logs.map(l=>l.quem).filter(Boolean))];if(u&&ids.length)nomes=await u.profiles(ids)}catch(e){}
 const nomeDe=l=>(nomes[l.quem]&&nomes[l.quem].name)||l.email||"Alguém";
 const nz=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const dataBr=i=>{try{return new Date(i).toLocaleDateString("pt-BR")}catch(e){return""}};
 const dataLonga=i=>{try{return new Date(i).toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric"})}catch(e){return""}};
 const qDe=l=>nz([nomeDe(l),l.email,l.acao,l.onde,l.detalhe,artQuando(l.quando),dataBr(l.quando),dataLonga(l.quando),String(l.quando||"").slice(0,10)].join(" "));
 const quem=[...new Set(logs.map(nomeDe))].sort();
 const chk=(g,k,t)=>`<label class="chk"><input type="checkbox" name="${g}-${k}"> <span>${esc(t)}</span></label>`;
 b.innerHTML=`<div style="display:flex;gap:12px;align-items:center">${adIc("atividade",true)}<div><h2>Controle de atividade</h2><p class="mut" style="margin:2px 0 0">Veja quem alterou o quê e escolha quem pode ver e alterar a administração.</p></div></div>
 <div class="ad-box"><div class="ad-top"><h3>Atividade recente</h3><span class="mut" id="adLogN"></span></div><input id="adBuscaLog" type="search" placeholder="Buscar por pessoa, o que fez, onde ou data (ex.: Ana, apagou, Saúde, 07/11, hoje)" autocomplete="off">
  <div class="ad-tw" style="max-height:340px"><table class="ad-t"><thead><tr><th>Quando</th><th>Quem</th><th>O que fez</th><th>Onde</th></tr></thead><tbody id="adLog">${logs.map(l=>`<tr data-q="${esc(qDe(l))}"><td>${esc(artQuando(l.quando))}</td><td>${esc(nomeDe(l))}</td><td>${esc(l.acao||"")}</td><td class="c">${esc(l.onde||"")}${l.detalhe?` <small class="mut">${esc(l.detalhe)}</small>`:""}</td></tr>`).join("")||'<tr><td colspan="4" class="mut">Nenhuma atividade registrada ainda. Cada alteração feita na administração aparece aqui.</td></tr>'}<tr id="adLogVazio" hidden><td colspan="4" class="mut">Nada encontrado para esta busca.</td></tr></tbody></table></div></div>
 <div class="ad-box"><h3>Pessoas com acesso</h3><div class="ad-list">
  <div class="ad-li"><div><b>${esc(dono?(ART_ME.nome||ART_ME.email||"Você"):"Dono do Artifact")}</b><small>Dono · vê e altera tudo</small></div><span class="ad-tag ok">Dono</span></div>
  ${pessoas.map(x=>`<div class="ad-li"><div><b>${esc(x.email)}</b><small>${esc(artResumoPerm(x.perm))}</small></div><span>${x.ativo===false?'<span class="ad-tag">Pausado</span>':'<span class="ad-tag ok">Ativo</span>'}${dono?` <button class="b s" type="button" data-ed-acc="${esc(x.id)}">Editar</button> <button class="b s" type="button" data-pausa="${esc(x.id)}">${x.ativo===false?"Reativar":"Pausar"}</button> <button class="b s d" type="button" data-rem="${esc(x.id)}">Remover</button>`:""}</span></div>`).join("")}
  ${pessoas.length?"":'<div class="ad-note">Ninguém foi adicionado ainda.</div>'}</div></div>
 ${dono?`<form id="adAcesso" class="ad-box" novalidate><h3 id="adAcTit">Adicionar pessoa como administrador</h3>
  <label>E-mail da pessoa<input name="email" type="email" placeholder="nome@exemplo.com" autocomplete="off"></label>
  <div class="ad-grid2"><fieldset class="ad-fs"><legend>Pode ver</legend>${ART_ROT_VER.map(([k,t])=>chk("ver",k,t)).join("")}</fieldset><fieldset class="ad-fs"><legend>Pode alterar</legend>${ART_ROT_ALT.map(([k,t])=>chk("alt",k,t)).join("")}</fieldset></div>
  <div class="ad-chips"><button type="button" class="ad-chip" data-pre="ver">Só ver tudo</button><button type="button" class="ad-chip" data-pre="tudo">Ver e alterar tudo</button><button type="button" class="ad-chip" data-pre="nada">Limpar</button></div>
  <div class="ad-note"><b>Para a pessoa abrir o painel</b>, compartilhe este Artifact com o mesmo e-mail como <b>Editor</b>, no botão Compartilhar do Artifact. Aqui você escolhe o que ela vê e altera dentro da administração; essas regras valem na tela de administração.</div>
  <p class="ad-err" id="adAcErr" role="alert"></p><div class="ad-top"><span></span><button class="b p" type="submit">Salvar acesso</button></div></form>`:""}`;
 const linhas=[...b.querySelectorAll("#adLog tr[data-q]")],cont=$("#adLogN"),bl=$("#adBuscaLog");
 const dia=d=>d.toLocaleDateString("pt-BR");
 const filtra=()=>{const hoje=new Date(),ont=new Date(Date.now()-864e5);
  const tk=nz(bl.value).split(/\s+/).filter(Boolean).map(t=>t==="hoje"?dia(hoje):t==="ontem"?dia(ont):t);
  let n=0;linhas.forEach(tr=>{const ok=tk.every(t=>tr.dataset.q.includes(t));tr.hidden=!ok;if(ok)n++});
  const v=$("#adLogVazio");if(v)v.hidden=!(linhas.length&&!n);
  cont.textContent=linhas.length?(tk.length?n+" de "+linhas.length+" registros":linhas.length+" registros"):""};
 if(bl){bl.oninput=filtra;filtra()}
 const f=$("#adAcesso");if(!f)return;
 const marca=(ver,alt)=>{ART_ROT_VER.forEach(([k])=>{f["ver-"+k].checked=!!ver[k]});ART_ROT_ALT.forEach(([k])=>{f["alt-"+k].checked=!!alt[k]})};
 const todos=o=>Object.fromEntries(o.map(([k])=>[k,true]));
 b.querySelectorAll("[data-pre]").forEach(x=>x.onclick=()=>{const p=x.dataset.pre;marca(p==="nada"?{}:todos(ART_ROT_VER),p==="tudo"?todos(ART_ROT_ALT):{})});
 b.querySelectorAll("[data-ed-acc]").forEach(x=>x.onclick=()=>{const q=pessoas.find(y=>y.id===x.dataset.edAcc);if(!q)return;f.email.value=q.email;f.email.readOnly=true;marca((q.perm&&q.perm.ver)||{},(q.perm&&q.perm.alt)||{});$("#adAcTit").textContent="Editar permissões de "+q.email;f.scrollIntoView({behavior:"smooth",block:"center"})});
 b.querySelectorAll("[data-pausa]").forEach(x=>x.onclick=async()=>{const q=pessoas.find(y=>y.id===x.dataset.pausa);if(!q)return;x.disabled=true;try{await db.collection("acessos").doc(q.id).set({...q,id:undefined,ativo:q.ativo===false,atualizado_em:new Date().toISOString()});artLog(q.ativo===false?"reativou acesso":"pausou acesso",q.email);artToast(q.ativo===false?"Acesso reativado.":"Acesso pausado.");route()}catch(e){x.disabled=false;artToast(artMsg(e))}});
 b.querySelectorAll("[data-rem]").forEach(x=>{let c=false;x.onclick=async()=>{const q=pessoas.find(y=>y.id===x.dataset.rem);if(!q)return;if(!c){c=true;x.textContent="Confirmar: remover";return}x.disabled=true;try{await db.collection("acessos").doc(q.id).delete();artLog("removeu acesso",q.email);artToast("Acesso removido.");route()}catch(e){x.disabled=false;artToast(artMsg(e))}}});
 f.onsubmit=async e=>{e.preventDefault();const err=$("#adAcErr");err.textContent="";
  const email=f.email.value.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[a-z0-9._@+-]+$/.test(email)){err.textContent="Digite um e-mail válido (letras, números, ponto, + ou -).";return}
  const ver={},alt={};ART_ROT_VER.forEach(([k])=>{if(f["ver-"+k].checked)ver[k]=true});ART_ROT_ALT.forEach(([k])=>{if(f["alt-"+k].checked)alt[k]=true});
  if(alt.posts||alt.imagens)ver.posts=true;if(alt.telas||alt.listas)ver.banco=true;if(alt.instagram)ver.instagram=true;
  if(!Object.keys(ver).length){err.textContent="Escolha pelo menos uma coisa que a pessoa pode ver.";return}
  const bt=f.querySelector("button[type=submit]");bt.disabled=true;
  try{const ex=pessoas.find(y=>y.id===email);await db.collection("acessos").doc(email).set({email,perm:{ver,alt},ativo:ex?ex.ativo!==false:true,criado_em:(ex&&ex.criado_em)||new Date().toISOString(),atualizado_em:new Date().toISOString(),por:ART_ME.id||""});
   artLog(ex?"alterou permissões":"liberou acesso",email,artResumoPerm({ver,alt}));artToast("Acesso salvo.");route()}
  catch(er){err.textContent=artMsg(er);bt.disabled=false}}}
/* ----- Instagram: movimentação das postagens e vínculo com o sistema ----- */
const IG_TIPOS={post:"Post",reel:"Reel",story:"Story",carrossel:"Carrossel"};
const artNz=t=>String(t||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const igNum=v=>{const n=Number(String(v==null?"":v).replace(/\./g,"").replace(",","."));return Number.isFinite(n)?n:0};
const igOk=u=>!u||/^https:\/\/(www\.)?instagram\.com\//.test(u);
const igBases=()=>[...ART_EPS.map(p=>({id:p,nome:artNome(p)})),...ART_DS.map(d=>({id:"lista-"+d.k,nome:d.t+" (lista do site)"}))];
const igMet=[["curtidas","Curtidas"],["comentarios","Comentários"],["compartilhamentos","Compartilhamentos"],["salvos","Salvos"],["alcance","Alcance"]];
async function artInstagram(b,sub){
 const db=ARTDB,alt=artAlt("instagram");
 const [cfgD,igS,pubs]=await Promise.all([db.collection("config").doc("instagram").get(),db.collection("instagram").orderBy("data","desc").limit(500).get(),artPubs()]);
 const cfg=cfgD.exists?cfgD.data():{};
 const igs=igS.docs.filter(d=>d.exists).map(d=>({id:d.id,...d.data()}));
 if(sub==="novo")return igEditor(b,null,pubs,cfg);
 if(sub==="importar")return igImportar(b,igs);
 if(sub){const x=igs.find(y=>y.id===sub);return x?igEditor(b,x,pubs,cfg):(b.innerHTML=rvazio("Esta postagem não existe mais."))}
 igPainel(b,igs,pubs,cfg,alt)}
function igPainel(b,igs,pubs,cfg,alt){
 const pubd=igs.filter(x=>x.status!=="planejada"),plan=igs.length-pubd.length;
 const soma=k=>pubd.reduce((a,x)=>a+igNum(x.metricas&&x.metricas[k]),0);
 const meses=[],hoje=new Date();for(let i=5;i>=0;i--){const d=new Date(hoje.getFullYear(),hoje.getMonth()-i,1);meses.push({k:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"),t:d.toLocaleDateString("pt-BR",{month:"short",year:"2-digit"}),n:0,c:0})}
 pubd.forEach(x=>{const m=meses.find(y=>y.k===String(x.data||"").slice(0,7));if(m){m.n++;m.c+=igNum(x.metricas&&x.metricas.curtidas)}});
 const mx=Math.max(1,...meses.map(m=>m.c));
 const tit=id=>{const p=pubs.find(y=>y.id===id);return p?p.titulo:""};
 const linha=x=>{const m=x.metricas||{},v=x.vinculos||{},tx=v.texto?tit(v.texto):"",nb=(v.bases||[]).length;
  const q=artNz([x.legenda,IG_TIPOS[x.tipo],x.data,tx,x.perfil].join(" "));
  return `<div class="ad-li" data-q="${esc(q)}" data-st="${x.status==="planejada"?"planejada":"publicada"}"><div style="display:flex;gap:10px;align-items:center;min-width:0">${adIc("instagram")}<div><b>${esc(artTxt(x.legenda||"(sem legenda)",70))}</b><small>${esc(IG_TIPOS[x.tipo]||"Post")} · ${x.data?esc(fdr(String(x.data).slice(0,10))):"sem data"} · ${igNum(m.curtidas)} curtidas · ${igNum(m.comentarios)} comentários · alcance ${igNum(m.alcance)}${tx?" · texto: "+esc(artTxt(tx,40)):""}${nb?" · "+nb+" base"+(nb>1?"s":""):""}</small></div></div><span>${x.status==="planejada"?'<span class="ad-tag mod">Planejada</span>':'<span class="ad-tag ok">Publicada</span>'} <a class="b s" href="#/admin/instagram/${esc(x.id)}">${alt?"Abrir":"Ver"}</a></span></div>`};
 const st0=window.ART_IGF||"todas";
 b.innerHTML=`<div class="ad-top"><div style="display:flex;gap:12px;align-items:center">${adIc("instagram",true)}<div><h2>Instagram</h2><p class="mut" style="margin:2px 0 0">Movimentação das postagens e ligação com os textos e as bases do sistema.</p></div></div>${alt?'<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="b" href="#/admin/instagram/importar">Importar planilha</a><a class="b p" href="#/admin/instagram/novo">+ Nova postagem</a></div>':""}</div>
 <div class="ad-box"><div class="ad-top"><div><h3>Perfil</h3><p class="mut" style="margin:2px 0 0">${cfg.perfil?esc(cfg.perfil)+(cfg.url&&igOk(cfg.url)?` · <a href="${esc(cfg.url)}" target="_blank" rel="noopener noreferrer">Abrir no Instagram</a>`:""):"Nenhum perfil definido ainda."}</p></div></div>${alt?`<details class="ad-more"><summary>${cfg.perfil?"Alterar perfil":"Definir perfil"}</summary><form id="igCfg" novalidate style="display:grid;gap:10px;margin-top:10px"><div class="ad-grid2"><label>Nome do perfil<input name="perfil" placeholder="@brasilmais" value="${esc(cfg.perfil||"")}"></label><label>Endereço do perfil<input name="url" placeholder="https://www.instagram.com/brasilmais/" value="${esc(cfg.url||"")}"></label></div><p class="ad-err" id="igCfgE"></p><div><button class="b p" type="submit">Salvar perfil</button></div></form></details>`:""}</div>
 <div class="ad-kpis"><div class="ad-card"><span class="mut">Publicadas</span><span class="n">${nf(pubd.length)}</span></div><div class="ad-card"><span class="mut">Planejadas</span><span class="n">${nf(plan)}</span></div><div class="ad-card"><span class="mut">Curtidas</span><span class="n">${nf(soma("curtidas"))}</span></div><div class="ad-card"><span class="mut">Comentários</span><span class="n">${nf(soma("comentarios"))}</span></div><div class="ad-card"><span class="mut">Alcance somado</span><span class="n">${nf(soma("alcance"))}</span></div></div>
 <div class="ad-box"><h3>Movimento dos últimos 6 meses</h3>${meses.map(m=>`<div class="ad-mes"><span>${esc(m.t)}</span><span class="ad-mbar"><i style="width:${Math.round(m.c/mx*100)}%"></i></span><span class="mut">${m.n} ${m.n===1?"postagem":"postagens"} · ${nf(m.c)} curtidas</span></div>`).join("")}</div>
 <div class="ad-box"><div class="ad-top"><h3>Postagens</h3><span class="mut" id="igCont"></span></div>
  <div class="ad-chips" role="group" aria-label="Situação">${[["todas","Todas"],["publicada","Publicadas"],["planejada","Planejadas"]].map(([k,t])=>`<button type="button" class="ad-chip${st0===k?" on":""}" data-igst="${k}">${t}</button>`).join("")}</div>
  <input id="igBusca" type="search" placeholder="Buscar por legenda, tipo, texto ligado ou data" autocomplete="off">
  <div class="ad-list" id="igLista">${igs.map(linha).join("")}<div class="ad-note" id="igVazio" ${igs.length?"hidden":""}>${igs.length?"Nada encontrado.":"Nenhuma postagem registrada ainda. Clique em <b>+ Nova postagem</b> ou <b>Importar planilha</b>."}</div></div></div>
 <div class="ad-note"><b>Como entram os dados:</b> o Artifact não consegue ler o Instagram sozinho. Registre as postagens aqui ou importe a planilha de desempenho que o Instagram (Meta Business Suite) exporta. Quando o servidor do BRASIL+ estiver no ar, a coleta automática pode preencher esta aba.</div>`;
 const rows=[...b.querySelectorAll("#igLista .ad-li")],vz=$("#igVazio"),ct=$("#igCont"),bq=$("#igBusca");
 const aplica=()=>{const t=artNz(bq.value).split(/\s+/).filter(Boolean),st=window.ART_IGF||"todas";let n=0;
  rows.forEach(r=>{const ok=(st==="todas"||r.dataset.st===st)&&t.every(w=>r.dataset.q.includes(w));r.hidden=!ok;if(ok)n++});
  if(rows.length){vz.hidden=!!n;vz.textContent="Nada encontrado."}ct.textContent=rows.length?(n===rows.length?rows.length+" postagens":n+" de "+rows.length):""};
 bq.oninput=aplica;
 b.querySelectorAll("[data-igst]").forEach(x=>x.onclick=()=>{window.ART_IGF=x.dataset.igst;b.querySelectorAll("[data-igst]").forEach(y=>y.classList.toggle("on",y===x));aplica()});
 aplica();
 const fc=$("#igCfg");if(fc)fc.onsubmit=async e=>{e.preventDefault();const err=$("#igCfgE");err.textContent="";const u=fc.url.value.trim();
  if(!igOk(u)){err.textContent="O endereço precisa começar com https://www.instagram.com/";return}
  try{await ARTDB.collection("config").doc("instagram").set({perfil:fc.perfil.value.trim(),url:u,atualizada_em:new Date().toISOString()});artLog("definiu o perfil do Instagram",fc.perfil.value.trim());artToast("Perfil salvo.");route()}catch(er){err.textContent=artMsg(er)}}}
function igEditor(b,x,pubs,cfg){
 const alt=artAlt("instagram"),v=x||{tipo:"post",status:"planejada",data:"",link:"",legenda:"",metricas:{},vinculos:{texto:"",bases:[]},capa_id:""};
 const m=v.metricas||{},vin=v.vinculos||{};let bases=[...(vin.bases||[])];
 const BA=igBases(),nomeBase=id=>(BA.find(y=>y.id===id)||{nome:id}).nome;
 const imgBox=artAlt("imagens")&&ART_ASSETS?`<label>Imagem da postagem <small>JPEG, PNG ou WebP, até 3 MB</small><input type="file" name="foto" accept="image/jpeg,image/png,image/webp"></label>`:"";
 b.innerHTML=`<div><a class="ad-back" href="#/admin/instagram">‹ Instagram</a></div><form class="ad-box" novalidate><h2>${x?"Postagem do Instagram":"Nova postagem"}</h2>
 <div class="ad-grid2"><label>Tipo<select name="tipo">${Object.entries(IG_TIPOS).map(([k,t])=>`<option value="${k}"${v.tipo===k?" selected":""}>${t}</option>`).join("")}</select></label><label>Situação<select name="status"><option value="planejada"${v.status!=="publicada"?" selected":""}>Planejada</option><option value="publicada"${v.status==="publicada"?" selected":""}>Publicada</option></select></label></div>
 <div class="ad-grid2"><label>Data da postagem<input type="date" name="data" value="${esc(String(v.data||"").slice(0,10))}"></label><label>Link da postagem <small>opcional</small><input name="link" placeholder="https://www.instagram.com/p/..." value="${esc(v.link||"")}"></label></div>
 <label>Legenda <small>texto da postagem</small><textarea name="legenda" rows="6" maxlength="2200">${esc(v.legenda||"")}</textarea></label>
 <div><button type="button" class="b s" id="igCopia">Copiar legenda</button></div>
 ${v.capa_id?`<img src="/_blob/${esc(v.capa_id)}" alt="" style="max-width:240px;border-radius:10px">`:""}${imgBox}
 <div class="ad-box" style="gap:10px"><h3>Desempenho</h3><div class="ad-grid3">${igMet.map(([k,t])=>`<label>${t}<input type="number" min="0" name="m-${k}" value="${igNum(m[k])||""}" placeholder="0"></label>`).join("")}</div></div>
 <div class="ad-box" style="gap:10px"><h3>Ligação com o sistema</h3>
  <label>Texto do site <small>notícia ou prêmio ligado a esta postagem</small><select name="vtexto"><option value="">— nenhum —</option>${pubs.map(p=>`<option value="${esc(p.id)}"${vin.texto===p.id?" selected":""}>${esc(p.titulo||"(sem título)")} (${esc(ART_CAT[p.categoria]||"")})</option>`).join("")}</select></label>
  <label>Bases do banco de dados <small>dados do sistema que a postagem usa</small></label>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><select id="igBase" style="flex:1;min-width:200px"><option value="">Escolha uma base…</option>${BA.map(y=>`<option value="${esc(y.id)}">${esc(y.nome)}</option>`).join("")}</select><button type="button" class="b" id="igAdd">Adicionar</button></div>
  <div class="ad-chips" id="igChips"></div></div>
 <p class="ad-err" role="alert"></p>
 <div class="ad-top"><div>${x?'<button type="button" class="b d" id="igDel">Apagar esta postagem</button>':""}</div><button class="b p" type="submit">Salvar</button></div></form>`;
 const f=b.querySelector("form"),err=b.querySelector(".ad-err"),bt=f.querySelector("button[type=submit]"),chips=$("#igChips");
 const desenha=()=>{chips.innerHTML=bases.map((id,i)=>`<span class="ad-chip">${esc(nomeBase(id))} <button type="button" class="l" data-x="${i}" aria-label="Tirar">×</button></span>`).join("")||'<span class="mut" style="font-size:13px">Nenhuma base ligada.</span>';
  chips.querySelectorAll("[data-x]").forEach(y=>y.onclick=()=>{bases.splice(+y.dataset.x,1);desenha()})};
 desenha();
 $("#igAdd").onclick=()=>{const s=$("#igBase");if(s.value&&!bases.includes(s.value)){bases.push(s.value);desenha()}s.value=""};
 $("#igCopia").onclick=()=>{const t=f.legenda.value;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>artToast("Legenda copiada.")).catch(()=>{f.legenda.select()});else f.legenda.select()};
 if(!alt){f.querySelectorAll("input,textarea,select,button").forEach(y=>{if(y.id!=="igCopia")y.disabled=true});bt.remove();const dl=$("#igDel");if(dl)dl.remove()}
 f.onsubmit=async e=>{e.preventDefault();err.textContent="";
  const link=f.link.value.trim();if(!igOk(link)){err.textContent="O link precisa começar com https://www.instagram.com/";return}
  const d={tipo:f.tipo.value,status:f.status.value,data:f.data.value||"",link,legenda:f.legenda.value.trim(),perfil:cfg.perfil||v.perfil||"",
   metricas:Object.fromEntries(igMet.map(([k])=>[k,igNum(f["m-"+k].value)])),vinculos:{texto:f.vtexto.value,bases},capa_id:v.capa_id||"",
   criado_em:v.criado_em||new Date().toISOString(),atualizada_em:new Date().toISOString()};
  bt.disabled=true;
  try{const arq=f.foto&&f.foto.files[0];
   if(arq){if(!/^image\/(jpeg|png|webp)$/.test(arq.type)){err.textContent="A imagem precisa ser JPEG, PNG ou WebP.";bt.disabled=false;return}if(arq.size>3*1024*1024){err.textContent="A imagem precisa ter até 3 MB.";bt.disabled=false;return}const up=await ART_ASSETS.upload(arq);d.capa_id=up.id;artLog("inseriu imagem",artTxt(d.legenda||"Postagem do Instagram",40),arq.name)}
   if(x)await ARTDB.collection("instagram").doc(x.id).set(d);else await ARTDB.collection("instagram").add(d);
   artLog(x?"editou postagem do Instagram":"registrou postagem do Instagram",artTxt(d.legenda||"(sem legenda)",50),d.status);
   artToast("Postagem salva.");location.hash="#/admin/instagram"}
  catch(er){err.textContent=artMsg(er);bt.disabled=false}};
 const dl=$("#igDel");let c=false;
 if(dl)dl.onclick=async()=>{if(!c){c=true;dl.textContent="Confirmar: apagar";return}dl.disabled=true;try{await ARTDB.collection("instagram").doc(x.id).delete();artLog("apagou postagem do Instagram",artTxt(v.legenda||"(sem legenda)",50));artToast("Postagem apagada.");location.hash="#/admin/instagram"}catch(er){err.textContent=artMsg(er);dl.disabled=false;c=false;dl.textContent="Apagar esta postagem"}}}
function igCsv(t){const l1=t.split(/\r?\n/)[0]||"",sep=(l1.match(/;/g)||[]).length>(l1.match(/,/g)||[]).length?";":",";
 const rows=[];let r=[],c="",q=false;
 for(let i=0;i<t.length;i++){const ch=t[i];
  if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
  else if(ch==='"')q=true;else if(ch===sep){r.push(c);c=""}
  else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&t[i+1]==="\n")i++;r.push(c);c="";if(r.some(x=>x!==""))rows.push(r);r=[]}
  else c+=ch}
 if(c!==""||r.length){r.push(c);if(r.some(x=>x!==""))rows.push(r)}
 return rows}
const IG_COL={data:["data","data de publicacao","data da publicacao","horario de publicacao","publish time","date"],tipo:["tipo","tipo de publicacao","tipo de post","post type"],legenda:["legenda","descricao","description","titulo","caption"],link:["link","link permanente","permalink","url","post url"],curtidas:["curtidas","likes","reacoes","reactions"],comentarios:["comentarios","comments"],compartilhamentos:["compartilhamentos","shares"],salvos:["salvamentos","salvos","saves"],alcance:["alcance","reach"]};
function igData(t){t=String(t||"").trim();if(!t)return"";let m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[1]+"-"+m[2]+"-"+m[3];
 m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");
 const d=new Date(t);return isNaN(d)?"":d.toISOString().slice(0,10)}
function igLinhas(txt){const rows=igCsv(txt);if(rows.length<2)return {erro:"Não encontrei linhas de dados. A primeira linha precisa ser o cabeçalho."};
 const cab=rows[0].map(artNz),idx={};Object.entries(IG_COL).forEach(([k,nomes])=>{const i=cab.findIndex(h=>nomes.includes(h.trim()));if(i>=0)idx[k]=i});
 if(idx.link===undefined&&idx.legenda===undefined)return {erro:"Não achei as colunas de link ou legenda. Colunas aceitas: data, tipo, legenda (ou descrição), link (ou link permanente), curtidas, comentários, compartilhamentos, salvamentos, alcance."};
 const get=(r,k)=>idx[k]===undefined?"":r[idx[k]];
 const itens=rows.slice(1).map(r=>{const t=artNz(get(r,"tipo"));
  const tipo=/reel/.test(t)?"reel":/stor/.test(t)?"story":/carrossel|carousel|album/.test(t)?"carrossel":"post";
  const link=String(get(r,"link")).trim(),legenda=String(get(r,"legenda")).trim(),data=igData(get(r,"data"));
  return {tipo,link:igOk(link)?link:"",legenda,data,metricas:{curtidas:igNum(get(r,"curtidas")),comentarios:igNum(get(r,"comentarios")),compartilhamentos:igNum(get(r,"compartilhamentos")),salvos:igNum(get(r,"salvos")),alcance:igNum(get(r,"alcance"))}}}).filter(x=>x.link||x.legenda);
 return {itens,cols:Object.keys(idx)}}
function igImportar(b,igs){
 const alt=artAlt("instagram");
 b.innerHTML=`<div><a class="ad-back" href="#/admin/instagram">‹ Instagram</a></div><div class="ad-box"><div style="display:flex;gap:12px;align-items:center">${adIc("instagram",true)}<div><h2>Importar planilha do Instagram</h2><p class="mut" style="margin:2px 0 0">Use a planilha de desempenho das publicações exportada pelo Instagram (Meta Business Suite), em formato CSV.</p></div></div>
 ${alt?`<label>Arquivo CSV<input type="file" id="igArq" accept=".csv,text/csv,text/plain"></label><label>ou cole o conteúdo aqui<textarea id="igTxt" rows="6" placeholder="data;tipo;legenda;link;curtidas;comentarios;alcance"></textarea></label><div><button type="button" class="b" id="igLer">Ler planilha</button></div><div id="igPrev"></div>`:'<div class="ad-note">Você não tem permissão para importar.</div>'}
 <div class="ad-note">Colunas aceitas (em português ou inglês): data, tipo, legenda (ou descrição), link (ou link permanente), curtidas, comentários, compartilhamentos, salvamentos, alcance. Postagens com o mesmo link são atualizadas, sem duplicar, e mantêm as ligações que você já fez.</div></div>`;
 if(!alt)return;
 let pronto=null;const prev=$("#igPrev");
 $("#igArq").onchange=async e=>{const a=e.target.files[0];if(a){if(a.size>3*1024*1024){prev.innerHTML='<p class="ad-err">O arquivo precisa ter até 3 MB.</p>';return}$("#igTxt").value=await a.text()}};
 $("#igLer").onclick=()=>{pronto=null;const r=igLinhas($("#igTxt").value);
  if(r.erro){prev.innerHTML=`<p class="ad-err">${esc(r.erro)}</p>`;return}
  if(!r.itens.length){prev.innerHTML='<p class="ad-err">Nenhuma postagem reconhecida.</p>';return}
  pronto=r.itens.slice(0,500);
  prev.innerHTML=`<div class="ad-note">${pronto.length} postagens reconhecidas${r.itens.length>500?" (as 500 primeiras)":""}. Colunas usadas: ${esc(r.cols.join(", "))}.</div><div class="ad-tw" style="max-height:260px"><table class="ad-t"><thead><tr><th>Data</th><th>Tipo</th><th>Legenda</th><th>Curtidas</th></tr></thead><tbody>${pronto.slice(0,8).map(x=>`<tr><td>${esc(x.data||"—")}</td><td>${esc(IG_TIPOS[x.tipo])}</td><td class="c">${esc(artTxt(x.legenda,60))}</td><td>${nf(x.metricas.curtidas)}</td></tr>`).join("")}</tbody></table></div><p class="ad-err" id="igImpE"></p><div><button class="b p" type="button" id="igImp">Importar ${pronto.length} postagens</button></div>`;
  $("#igImp").onclick=async()=>{const bt=$("#igImp"),er=$("#igImpE");bt.disabled=true;let novas=0,atual=0;
   try{for(const x of pronto){const id="i"+artH(x.link||(x.legenda+"|"+x.data)),ex=igs.find(y=>y.id===id);
     await ARTDB.collection("instagram").doc(id).set({...(ex||{vinculos:{texto:"",bases:[]},capa_id:"",criado_em:new Date().toISOString()}),tipo:x.tipo,status:"publicada",data:x.data,link:x.link,legenda:x.legenda,metricas:x.metricas,atualizada_em:new Date().toISOString()});ex?atual++:novas++}
    artLog("importou planilha do Instagram",novas+" novas, "+atual+" atualizadas");artToast("Importado: "+novas+" novas e "+atual+" atualizadas.");location.hash="#/admin/instagram"}
   catch(e2){er.textContent=artMsg(e2)+" (importadas até aqui: "+(novas+atual)+")";bt.disabled=false}}}}
/* ----- início da administração e estrutura ----- */
async function artHome(b){let pubs=[];try{pubs=await artPubs()}catch(e){}
 let ativ=[],prf=null,nIg=null;try{ativ=(await ARTDB.collection("atividade").orderBy("quando","desc").limit(8).get()).docs.filter(d=>d.exists).map(d=>({id:d.id,...d.data()}))}catch(e){}
 try{prf=await apiGet("/profissoes")}catch(e){}
 if(artVer("instagram")){try{nIg=(await ARTDB.collection("instagram").limit(500).get()).docs.filter(d=>d.exists).length}catch(e){}}
 const pub=pubs.filter(p=>p.publicada).length,telas=Object.keys(window.ART_OVR),listas=ART_DS.filter(d=>d.alt);
 const itens=[...telas.map(k=>{const p=k.split("?")[0];return {ic:artSecDe(p),t:artNome(p),sub:k,h:"#/admin/banco/"+encodeURIComponent(k)}}),...listas.map(d=>({ic:ART_GIC[d.g]||"relatorios",t:d.t,sub:"Lista do site",h:"#/admin/banco/lista-"+d.k}))];
 b.innerHTML=`<div style="display:flex;gap:12px;align-items:center">${adIc("admin",true)}<div><h2>Gestão</h2><p class="mut" style="margin:2px 0 0">Resumo de tudo o que acontece no sistema. Escolha uma área abaixo para mexer. Tudo o que você alterar já aparece nas telas do site.</p></div></div>
 <div class="ad-cards">
  <a class="ad-card" href="#/admin/posts/novo">${adIc("noticias",true)}<h3>Publicar notícia ou prêmio</h3><p>Escreva um texto seu e publique nas abas Notícias ou Prêmios do site.</p><span class="go">Escrever ›</span></a>
  <a class="ad-card" href="#/admin/banco">${adIc("banco",true)}<h3>Banco de dados</h3><p>Todas as bases separadas: telas do site e listas. Veja, altere, adicione ou tire informações.</p><span class="go">Abrir o banco ›</span></a>${artVer("instagram")?`<a class="ad-card" href="#/admin/instagram">${adIc("instagram",true)}<h3>Movimentação do Instagram</h3><p>Postagens, curtidas e alcance, ligados aos textos e às bases do sistema.</p><span class="go">Abrir ›</span></a>`:""}
 </div>
 <div class="ad-box"><h3>Como funciona</h3><div class="ad-steps"><div class="ad-step"><b>1</b><span>Escolha o que quer mexer.</span></div><div class="ad-step"><b>2</b><span>Altere, adicione ou apague linhas na tabela.</span></div><div class="ad-step"><b>3</b><span>Clique em <b>Salvar alterações</b>. Para desfazer, use <b>Voltar ao original</b>.</span></div></div></div>
 <div class="ad-cards">
  <div class="ad-card"><span class="mut">Textos publicados</span><span class="n">${nf(pub)}</span><p>${nf(pubs.length-pub)} em rascunho</p></div>
  <div class="ad-card"><span class="mut">Bases de telas alteradas</span><span class="n">${nf(telas.length)}</span></div>
  <div class="ad-card"><span class="mut">Listas alteradas</span><span class="n">${nf(listas.length)}</span></div>
 </div>
 <div class="ad-cards">
  <div class="ad-card"><span class="mut">Salários por profissão</span><span class="n">${prf&&prf.disponivel?nf(prf.total_profissoes):"—"}</span><p>${prf&&prf.disponivel?"profissões · RAIS "+esc(prf.ano_referencia):"Ainda sem dados publicados"}</p></div>
  ${nIg!==null?`<div class="ad-card"><span class="mut">Postagens do Instagram</span><span class="n">${nf(nIg)}</span></div>`:""}
  <div class="ad-card"><span class="mut">Últimas ações registradas</span><span class="n">${nf(ativ.length)}</span><p>${ativ.length?"Veja abaixo":"Nada registrado ainda"}</p></div>
 </div>
 ${ativ.length?`<div class="ad-box"><h3>Movimentação recente</h3><div class="ad-list">${ativ.map(l=>`<div class="ad-li"><div style="min-width:0"><b>${esc(l.acao||"Ação")}</b><small>${esc(artQuando(l.quando))} · ${esc(l.email||"alguém")}${l.onde?" · "+esc(l.onde):""}</small></div></div>`).join("")}</div><div style="margin-top:10px"><a class="b s" href="#/admin/atividade">Ver todo o controle de atividade ›</a></div></div>`:""}
 ${itens.length?`<div class="ad-box"><h3>O que você já alterou</h3><div class="ad-list">${itens.map(i=>`<div class="ad-li"><div style="display:flex;gap:10px;align-items:center;min-width:0">${adIc(i.ic)}<div><b>${esc(i.t)}</b><small>${esc(i.sub)}</small></div></div><a class="b s" href="${i.h}">Abrir</a></div>`).join("")}</div></div>`:""}`}

/* ----- Bots: cada coleta automática do banco (fica em Administração › Bots) ----- */
async function artBots(b){
 if(API.snap){b.innerHTML=`<div class="ad-box"><h3>Bots de captura</h3><p class="mut small">Esta versão usa uma cópia pronta dos dados, sem robôs rodando por trás. A data e a situação de cada fonte estão em <a href="#/fontes">Fontes e qualidade</a>. O painel dos bots funciona quando o site está ligado ao servidor BRASIL+.</p></div>`;return}
 if(!API.on){b.innerHTML=`<div class="ad-box"><h3>Bots de captura</h3><p class="mut small">Aqui aparece, para cada coleta automática, se ela está funcionando, parada ou com erro. Fica disponível quando o banco estiver ligado ao servidor BRASIL+.</p></div>`;return}
 b.innerHTML=`<div class="ad-box"><h3>Situação das fontes</h3><p class="mut small">Mostra se a última coleta de cada fonte oficial funcionou e há quanto tempo. "Funcionando": deu certo nos últimos 30 dias. "Parado": deu certo, mas faz mais de 30 dias. "Com erro": a última tentativa falhou (o dado anterior continua no site; nada é inventado).</p></div>${rload()}`;
 try{
  const [F,C]=await Promise.all([apiGet("/fontes/status"),apiGet("/coletas?limit=40")]);
  const sit=d=>{if(d.ultimo_status==="rodando")return["Rodando agora","sit-ex"];
    if(d.situacao==="nunca_coletada")return["Nunca rodou",""];
    if(d.situacao==="falhando")return["Com erro","sit-ap"];
    if(d.situacao==="sem_coleta_boa")return["Sem coleta boa",""];
    return (d.horas_desde_ok!=null&&d.horas_desde_ok>720)?["Parado","sit-ap"]:["Funcionando","sit-ex"]};
  const ord={"Com erro":0,"Parado":1,"Sem coleta boa":2,"Nunca rodou":3,"Rodando agora":4,"Funcionando":5};
  const linhas=F.fontes.map(d=>({...d,_s:sit(d)[0],_c:sit(d)[1]})).sort((x,y)=>(ord[x._s]??9)-(ord[y._s]??9));
  const cont=k=>linhas.filter(x=>x._s===k).length;
  const dt=v=>v?fdr(String(v).slice(0,10)):"—";
  const ativas=C.filter(c=>c.status==="rodando").length;
  b.innerHTML=`<div class="kpis"><div class="kpi"><span>Funcionando</span><strong>${nf(cont("Funcionando"))}</strong></div><div class="kpi"><span>Parados</span><strong>${nf(cont("Parado"))}</strong></div><div class="kpi"><span>Com erro</span><strong>${nf(cont("Com erro"))}</strong></div><div class="kpi"><span>Nunca rodaram</span><strong>${nf(cont("Nunca rodou"))}</strong></div></div>
  <p class="small muted" style="margin:8px 0">${ativas?nf(ativas)+" rodando agora. ":""}Total de bots: ${nf(linhas.length)}. ${esc(F.aviso||"")}</p>
  <div class="panel mt"><h2>Situação de cada bot</h2>${table([["Bot",x=>`<b>${esc(x.tarefa)}</b>`],["Situação",x=>`<span class="tag ${x._c}">${x._s}</span>`],["Última coleta boa",x=>dt(x.ultima_ok)],["Registros na última boa",x=>x.itens_ultima_ok!=null?nf(x.itens_ultima_ok):"—","n"],["Falhas recentes",x=>nf(x.falhas_recentes||0),"n"],["Último erro",x=>x.ultimo_erro?esc(x.ultimo_erro):"—"]],linhas)}</div>
  <div class="panel mt"><h2>Últimas execuções</h2>${table([["Bot",x=>`<b>${esc(x.fonte)}</b> · ${esc(x.tarefa)}`],["Situação",x=>`<span class="tag ${x.status==="ok"?"sit-ex":x.status==="rodando"?"sit-ex":"sit-ap"}">${esc(x.status)}</span>`],["Início",x=>x.inicio?fdr(String(x.inicio).slice(0,10)):"—"],["Registros",x=>nf(x.itens||0),"n"],["Erro",x=>x.erro?esc(x.erro):"—"]],C)}</div>`;
 }catch(e){b.innerHTML=rerro(e)}
}
const ART_ABAS=[["resumo","Gestão","inicio"],["bots","Bots","bots"],["posts","Notícias","noticias"],["banco","Banco de dados","banco"],["instagram","Instagram","instagram"],["atividade","Controle de atividade","atividade"]];
async function artAdmMontar(aba,sub){const c=$("#admC");if(!c)return;
 if(aba==="telas"||aba==="dados"||aba==="servidor"){aba="banco";sub=undefined}
 c.innerHTML=`<style>${AD_CSS}</style><div class="ad">${aba!=="resumo"?`<a class="b s" href="#/admin/resumo" style="align-self:flex-start;margin-bottom:8px">‹ Gestão · início da administração</a>`:""}<nav class="ad-tabs" aria-label="Seções da administração">${ART_ABAS.filter(x=>x[0]==="resumo"||artVer(x[0])).map(([k,t,ic])=>`<a class="${k===aba?"on":""}" href="#/admin/${k}">${svgI(ic)}<span>${t}</span></a>`).join("")}</nav><div class="ad" id="admCorpo">${rload()}</div></div><div id="adToast" class="ad-toast" role="status" aria-live="polite"></div>`;
 const b=$("#admCorpo");
 try{
  if(aba!=="resumo"&&!artVer(aba)){b.innerHTML='<div class="ad-note">Você não tem permissão para ver esta área.</div>';return}
  if(aba==="atividade")return artAtividade(b);
  if(aba==="bots")return artBots(b);
  if(aba==="instagram")return artInstagram(b,sub);
  if(aba==="banco")return artBancoMontar(b,sub);
  if(aba==="posts"){const pubs=await artPubs();
   if(sub==="novo")return artPostEditor(b,null);
   if(sub){const p=pubs.find(x=>x.id===sub);return p?artPostEditor(b,p):(b.innerHTML=rvazio("Este texto não existe mais."))}
   let ig=[];if(artVer("instagram")){try{ig=(await ARTDB.collection("instagram").limit(500).get()).docs.filter(d=>d.exists).map(d=>({id:d.id,...d.data()}))}catch(e){}}
   return artPostsLista(b,pubs,ig)}
  return artHome(b)}
 catch(e){b.innerHTML=rerro(e)}}
const _pn=P.noticias,_pp=P.premios;
P.noticias=(...a)=>{const r=_pn(...a);return{...r,html:'<div id="artVitN"></div>'+r.html,mount(){artVitrine("noticia","#artVitN","Notícias do BRASIL+");return r.mount&&r.mount()}}};
P.premios=(...a)=>{const r=_pp(...a);return{...r,html:'<div id="artVitP"></div>'+r.html,mount(){artVitrine("premio","#artVitP","Prêmios autorais do BRASIL+");return r.mount&&r.mount()}}};
