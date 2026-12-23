/* ---------- Saúde: UBS e Mais Médicos, leitos, UTI, médicos e mortalidade infantil (Ministério da Saúde) e gasto em saúde (SICONFI); /saude/painel e /saude/municipios ---------- */
const sauD1=v=>v==null?"—":Number(v).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1});
const sauD2=v=>v==null?"—":Number(v).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const sauR=v=>v==null?"—":"R$ "+Math.round(v).toLocaleString("pt-BR");
const SAU_G=[["Atenção básica","ubs","mm","mmp"],["Hospitais e leitos","leitos","leitosus","pctsus","uti"],["Médicos","medicos"],["Mortalidade infantil","tmi"],["Causas de morte","mortes","mcor","mcan","mext","mresp"],["Internações do SUS","intmil","intvalor","intlet"],["Dengue","dengue"],["Vacinação (cobertura)","vpenta","vpolio","vtri","vbcg","vfa"],["Gasto em saúde","gasto","pct","minpct"]];
const SAU_M={
 ubs:["UBS por 100 mil habitantes",e=>e.ubs_por_100mil,sauD1,"As UBS são a porta de entrada do SUS. Mais unidades por habitante não quer dizer melhor atendimento: conte também as equipes e os médicos."],
 mm:["Mais Médicos por 100 mil habitantes",e=>e.mm_por_100mil,sauD1,"Vagas ocupadas do Programa Mais Médicos para cada 100 mil habitantes. São só os médicos do programa, não todos os do SUS."],
 mmp:["Vagas do Mais Médicos ocupadas",e=>e.mm_pct_ocupadas,v=>sauD1(v)+"%","Quanto das vagas do programa no estado está preenchida. O que sobra é vaga aberta."],
 leitos:["Leitos de internação por mil habitantes",e=>e.leitos_por_mil,sauD2,"Leitos de hospital (clínicos, cirúrgicos, obstétricos, pediátricos e outros), públicos e privados, por mil habitantes. A OMS costuma citar 3 por mil como régua; não mede a qualidade."],
 leitosus:["Leitos do SUS por mil habitantes",e=>e.leitos_sus_por_mil,sauD2,"Só os leitos que atendem o SUS, por mil habitantes. É o que está à disposição de quem não tem plano de saúde."],
 pctsus:["Leitos que atendem o SUS",e=>e.pct_leitos_sus,v=>sauD1(v)+"%","Quanto dos leitos do estado atende o SUS. Onde é baixo, boa parte da estrutura é só privada."],
 uti:["Leitos de UTI por 100 mil habitantes",e=>e.uti_por_100mil,sauD1,"UTI adulto, pediátrica, neonatal, de queimados e coronariana (sem as unidades intermediárias), por 100 mil habitantes, públicas e privadas."],
 medicos:["Médicos por mil habitantes",e=>e.medicos_por_mil,sauD2,"Médicos cadastrados no CNES por mil habitantes. Quem tem duas especialidades pode contar duas vezes; os médicos se concentram nas capitais."],
 tmi:["Mortalidade infantil (por mil nascidos vivos)",e=>e.tmi,sauD1,"Bebês que morreram antes de 1 ano para cada mil nascidos vivos, pela residência da mãe. Menor é melhor. Estados pequenos oscilam de um ano para o outro."],
 mortes:["Mortes por 100 mil habitantes (todas as causas)",e=>e.mortes_por_100mil,sauD1,"Óbitos de moradores do estado no último ano fechado, por 100 mil habitantes. Taxa bruta: estados com mais idosos têm taxa maior sem que a saúde seja pior."],
 mcor:["Mortes por doenças do coração e da circulação (por 100 mil)",e=>e.mortes_coracao_100mil,sauD1,"Infarto, derrame e outras doenças do aparelho circulatório, por 100 mil habitantes. Taxa bruta, sem ajuste pela idade."],
 mcan:["Mortes por câncer (por 100 mil)",e=>e.mortes_cancer_100mil,sauD1,"Tumores (capítulo II da CID-10), por 100 mil habitantes. Taxa bruta, sem ajuste pela idade."],
 mext:["Mortes por causas externas (por 100 mil)",e=>e.mortes_externas_100mil,sauD1,"Acidentes de trânsito, quedas, afogamentos, homicídios, suicídios e outras mortes violentas, por 100 mil habitantes."],
 mresp:["Mortes por doenças respiratórias (por 100 mil)",e=>e.mortes_respiratorias_100mil,sauD1,"Pneumonia, doenças crônicas do pulmão e outras do aparelho respiratório, por 100 mil habitantes."],
 intmil:["Internações do SUS por mil habitantes",e=>e.internacoes_por_mil,sauD1,"Internações pagas pelo SUS (AIH aprovadas) no último ano completo, pela residência do paciente. Mais internações pode ser mais acesso ou mais doença: a conta sozinha não diz qual."],
 intvalor:["Valor médio de cada internação do SUS",e=>e.internacoes_valor_medio,sauR,"Quanto o SUS pagou, em média, por internação (serviços hospitalares e profissionais). Varia com o tipo de caso atendido."],
 intlet:["Mortes entre os internados do SUS",e=>e.internacoes_letalidade,v=>sauD1(v)+"%","Parte das internações que terminou em óbito no hospital. Hospitais de casos graves têm taxa maior; não mede qualidade sozinha."],
 dengue:["Casos prováveis de dengue por 100 mil habitantes",e=>e.dengue_por_100mil,v=>Math.round(v).toLocaleString("pt-BR"),"Casos prováveis (sem os descartados) no último ano fechado. Varia muito de um ano para o outro, com o clima e as epidemias."],
 gasto:["Gasto do estado em saúde por habitante",e=>e.gasto_saude_por_hab,sauR,"Despesa liquidada do governo do estado na função Saúde, dividida pela população. Não inclui o que as prefeituras e a União gastam no estado."],
 pct:["Saúde no gasto do estado",e=>e.pct_do_gasto,v=>sauD1(v)+"%","Quanto da despesa liquidada do governo do estado foi para a função Saúde."],
 minpct:["Impostos aplicados em saúde (mínimo da Constituição)",e=>e.saude_minimo_pct,v=>sauD1(v)+"%","Parte da receita de impostos que o governo do estado aplicou em saúde, pelo demonstrativo que ele mesmo entrega ao Tesouro (RREO Anexo 14). O mínimo é 12% para estados e 15% para prefeituras (LC 141/2012)."],
 ...Object.fromEntries([["vpenta","Penta","Pentavalente (difteria, tétano, coqueluche, hepatite B e meningite por Hib), 3 doses no 1º ano"],["vpolio","Poliomielite","Vacina contra a paralisia infantil, 3 doses no 1º ano"],["vtri","Tríplice Viral D1","Sarampo, caxumba e rubéola, 1ª dose com 1 ano"],["vbcg","BCG","Tuberculose, dose ao nascer"],["vfa","Febre Amarela","Febre amarela, nas áreas com recomendação"]].map(([k,n,t])=>[k,["Cobertura vacinal: "+n.replace(/ D1$/," (1ª dose)"),e=>e.vacinacao&&e.vacinacao[n],v=>sauD1(v)+"%",t+". Cobertura oficial do Programa Nacional de Imunizações no último ano com dado aberto (2022): de 2023 em diante o Ministério só publica em painel, sem arquivo aberto, e nada é estimado aqui. Pode passar de 100% (vacinados de fora, estimativa de população)."]]))};
const SAU_VAC=[["Penta","Penta"],["Poliomielite","Poliomielite"],["Tríplice Viral D1","Tríplice viral (1ª dose)"],["BCG","BCG"],["Hepatite B","Hepatite B"],["Febre Amarela","Febre amarela"],["Pneumocócica","Pneumocócica"],["Meningococo C","Meningococo C"],["Rotavírus Humano","Rotavírus"],["Hepatite A","Hepatite A"],["Tríplice Viral D2","Tríplice viral (2ª dose)"]];
const SAU_ST={ok:"coletado",parcial:"coletado em parte",falhou:"a última coleta falhou (fica o dado anterior)",rodando:"coletando agora",nunca_coletada:"ainda não coletado"};
function saudeFontes(F){if(!F)return"";const nomes={leitos:"Leitos por município",vacinacao:"Cobertura vacinal",minimo:"Mínimo constitucional em saúde"};
 return`<div class="small muted" style="margin:8px 0 0;line-height:1.5">${Object.entries(F).map(([k,f])=>`<div><b>${nomes[k]||k}:</b> ${esc(f.fonte)}${f.periodo?` · período ${esc(f.periodo.length===7?f.periodo.slice(5)+"/"+f.periodo.slice(0,4):f.periodo)}`:""}${f.periodo_indisponivel?` (${esc(f.periodo_indisponivel)}: sem dado aberto)`:""} · ${SAU_ST[f.status]||esc(f.status)}${f.atualizado_em?` em ${fdr(f.atualizado_em.slice(0,10))}`:""} · <a href="${esc(f.link)}" target="_blank" rel="noopener">fonte original</a></div>`).join("")}</div>`}
function saudeVacBr(){return`<div class="panel mt" id="saVac"><div class="hd"><div><h2>Cobertura vacinal no Brasil <small>% do público-alvo vacinado</small></h2><p class="small muted" style="margin:2px 0 0">Cobertura oficial do Programa Nacional de Imunizações (TabNet/DATASUS). A meta do Ministério costuma ser 90% a 95%, conforme a vacina.</p></div><div class="filters" style="margin:0"><select id="saVacV" data-titulo="Vacina" data-pill>${SAU_VAC.map(([k,t])=>`<option value="${k}">${t}</option>`).join("")}</select></div></div><div id="saVacG">${rload()}</div></div>`}
function saudeVacMonta(uf){const g=$("#saVacG");if(!g)return;apiGet("/saude/vacinacao").then(V=>{const sel=$("#saVacV");
  const des=()=>{const k=sel.value,b=V.brasil[k]||{},e=uf?(V.estados[uf]||{})[k]||{}:null,a=Object.keys(b).filter(x=>/^\d{4}$/.test(x)).sort();
   if(a.length<2){g.innerHTML=rvazio("Sem série desta vacina.");return}
   const ser=uf?[{n:UF[uf].nome,v:a.map(x=>e[x]??null)},{n:"Brasil",v:a.map(x=>b[x])}]:[{n:"Brasil",v:a.map(x=>b[x])}];
   g.innerHTML=lineChart(ser,a,{h:200,fmt:v=>sauD1(v)+"%"})+`<p class="small muted" style="margin:6px 0 0">${a[a.length-1]}: ${uf&&e[a[a.length-1]]!=null?esc(UF[uf].nome)+" "+sauD1(e[a[a.length-1]])+"% · ":""}Brasil ${sauD1(b[a[a.length-1]])}%. ${esc(V.aviso||"")}</p>`};
  sel.onchange=des;des();if(typeof pilulas==="function")pilulas()}).catch(()=>{const p=$("#saVac");if(p)p.remove()})}
function saudeMinBr(B){const m=B.saude_minimo_municipios;if(!m)return"";
 return saudeKpi(`Prefeituras: mínimo em saúde${B.saude_minimo_ano_municipios?` (${B.saude_minimo_ano_municipios})`:""}`,`${nf(m.cumpriram)} cumpriram`,`de ${nf(m.entregaram)} com o dado no SICONFI${m.a_conferir?` · ${nf(m.a_conferir)} a conferir (valor impossível)`:""}${m.sem_dado?` · ${nf(m.sem_dado)} sem dado (não é 0%)`:""}`)}
function saudeKpi(t,v,s){return`<div class="kpi"><span>${t}</span><strong>${v}</strong>${s?`<em>${s}</em>`:""}</div>`}
function saudeFim(D){return`<div class="panel mt"><h2>Resumo</h2><p class="small muted" style="margin:0">Dados oficiais, com fonte e período indicados ao lado. Taxas por 100 mil habitantes, sem ajuste por idade. Nada é estimado.</p></div>`}
function saudeTmiBr(B){const s=B.tmi_serie;if(!s)return"";const a=Object.keys(s).sort();if(a.length<2)return"";
 const pre=B.tmi_preliminar&&Object.keys(B.tmi_preliminar).sort().pop();
 return`<div class="panel mt"><h2>Mortalidade infantil no Brasil <small>por mil nascidos vivos</small></h2>${lineChart([{n:"Brasil",v:a.map(x=>s[x])}],a,{h:200,fmt:v=>sauD1(v)})}<p class="small muted" style="margin:6px 0 0">${a[a.length-1]}: ${sauD2(s[a[a.length-1]])}.${pre?` Em ${pre} (dados ainda preliminares): ${sauD2(B.tmi_preliminar[pre].taxa)}.`:""}</p></div>`}
function saudeCausas(e,titulo){const c=e.mortes_causas;if(!c||!c.length)return"";
 return`<div class="panel mt"><h2>${titulo} <small>${nf(e.mortes)} mortes em ${e.mortes_ano}</small></h2>${hbars(c.slice(0,6).map(x=>[x.nome,x.mortes]),{fmt:nf})}<p class="small muted" style="margin:6px 0 0">${c.slice(0,3).map(x=>`${esc(x.nome)}: ${sauD1(x.pct)}% das mortes (${sauD1(x.por_100mil)} por 100 mil)`).join(" · ")}.${e.mortes_mal_definidas_pct>=5?` ${sauD1(e.mortes_mal_definidas_pct)}% das mortes ficaram com causa mal definida.`:""}</p></div>`}
function saudeDengue(e,titulo,B){const s=e.dengue_serie;if(!s)return"";const a=Object.keys(s).sort();if(a.length<2)return"";const pa=e.dengue_parcial||{},pk=Object.keys(pa).sort().pop();
 return`<div class="panel mt"><h2>${titulo} <small>casos prováveis por ano</small></h2>${lineChart([{n:"Casos",v:a.map(x=>s[x])}],a,{h:200,fmt:v=>nf(Math.round(v))})}<p class="small muted" style="margin:6px 0 0">${a[a.length-1]}: ${nf(s[a[a.length-1]])} casos${e.dengue_por_100mil!=null?` (${Math.round(e.dengue_por_100mil).toLocaleString("pt-BR")} por 100 mil hab.)`:""}.${pk?` ${pk} ainda em andamento: ${nf(pa[pk])} até agora.`:""}</p></div>`}
function saudeInt(e){if(e.internacoes==null)return"";
 return`<div class="kpis kpis-c" style="margin-top:8px">${[saudeKpi("Internações pagas pelo SUS",nf(e.internacoes),`em ${e.internacoes_ano} · ${sauD1(e.internacoes_por_mil)} por mil hab.`),
  saudeKpi("Valor pago pelo SUS",brl(e.internacoes_valor),`${sauR(e.internacoes_valor_medio)} por internação`),
  saudeKpi("Permanência média",`${sauD1(e.internacoes_dias_medios)} dias`,`${sauD1(e.internacoes_letalidade)}% terminaram em óbito`)].join("")}</div>`}
function saudeBrasil(v,D){const B=D.brasil,E=D.estados;let m=SAU_G.flatMap(g=>g.slice(1)).find(k=>Object.values(E).some(e=>SAU_M[k][1](e)!=null))||"ubs";
 const kp=[B.ubs!=null?saudeKpi("UBS no país",nf(B.ubs),`${sauD1(B.ubs_por_100mil)} por 100 mil habitantes`):"",
  B.leitos!=null?saudeKpi("Leitos de internação",nf(B.leitos),`${sauD2(B.leitos_por_mil)} por mil hab. · ${sauD1(B.pct_leitos_sus)}% atendem o SUS`):"",
  B.uti!=null?saudeKpi("Leitos de UTI",nf(B.uti),`${sauD1(B.uti_por_100mil)} por 100 mil hab. · ${sauD1(B.pct_uti_sus)}% do SUS`):"",
  B.medicos!=null?saudeKpi("Médicos cadastrados",nf(B.medicos),`${sauD2(B.medicos_por_mil)} por mil habitantes`):"",
  B.tmi!=null?saudeKpi("Mortalidade infantil",`${sauD1(B.tmi)}`,`por mil nascidos vivos em ${B.tmi_ano}`):"",
  B.mm_ocupadas!=null?saudeKpi("Mais Médicos: vagas ocupadas",nf(B.mm_ocupadas),`${sauD1(B.mm_pct_ocupadas)}% das ${nf(B.mm_vagas)} vagas${B.mm_data?` · ${fdr(B.mm_data)}`:""}`):"",
  B.municipios_sem_ubs!=null?saudeKpi("Municípios sem UBS cadastrada",nf(B.municipios_sem_ubs),`de ${nf(B.municipios)} municípios`):"",
  B.gasto_uniao_saude!=null?saudeKpi(`União gastou em saúde${D.ano_gasto?` em ${D.ano_gasto}`:""}`,brl(B.gasto_uniao_saude),`${sauR(B.gasto_uniao_saude_por_hab)} por habitante`):"",
  B.gasto_estados_saude!=null?saudeKpi("Governos estaduais, em saúde",brl(B.gasto_estados_saude),`${sauR(B.gasto_estados_saude_por_hab)} por habitante`):"",
  B.vacinacao&&B.vacinacao.Penta!=null?saudeKpi("Cobertura da vacina Penta",sauD1(B.vacinacao.Penta)+"%",`em ${B.vacinacao_ano}, último ano com dado aberto`):"",saudeMinBr(B)].filter(Boolean).join("");
 const ops=SAU_G.map(g=>`<optgroup label="${g[0]}">${g.slice(1).filter(k=>Object.values(E).some(e=>SAU_M[k][1](e)!=null)).map(k=>`<option value="${k}">${SAU_M[k][0]}</option>`).join("")}</optgroup>`).join("");
 v.innerHTML=`<div class="kpis kpis-c">${kp}</div><div class="panel mt"><div class="hd"><div><h2 id="saT"></h2><p class="small muted" id="saN" style="margin:2px 0 0"></p></div><div class="filters" style="margin:0"><select id="saM" data-titulo="Mostrar" data-pill>${ops}</select></div></div>
  <div class="grid g2" style="align-items:start;margin-top:10px"><div id="saMap"></div><div id="saRk"></div></div></div>${saudeTmiBr(B)}${saudeInt(B)}${saudeCausas(B,"De que os brasileiros morrem")}${saudeDengue(B,"Dengue no Brasil",B)}${B.vacinacao?saudeVacBr():""}${saudeFim(D)}`;
 const des=()=>{const x=SAU_M[m],vals={};UFS.forEach(u=>{const e=E[u.uf],val=e&&x[1](e);if(val!=null)vals[u.uf]=val});
  $("#saT").textContent=x[0];$("#saN").textContent=x[3];
  $("#saMap").innerHTML=Object.keys(vals).length?mapaValores(vals,x[2]):rvazio("Sem dados desta medida ainda.");bindMap($("#saMap"),null,null,u=>{location.hash="#/saude/"+u});
  const href=u=>"#/saude/"+u;
  if(m==="tmi"){const serie={},anos=new Set();UFS.forEach(u=>{const s=E[u.uf]&&E[u.uf].tmi_serie;if(s){serie[u.uf]=s;Object.keys(s).forEach(a=>anos.add(a))}});
   $("#saRk").innerHTML=linhasDuplo(serie,[...anos].sort(),vals,x[2],{href,alto:"Mais mortes de bebês",baixo:"Menos mortes de bebês",nota:"Mortes de menores de 1 ano por mil nascidos vivos, ano a ano."})}
  else $("#saRk").innerHTML=rankDuplo(vals,x[2],{href,corAlto:"#2F6FED",corBaixo:"#7C8CA8"});
  };
 des();if(typeof pilulas==="function")pilulas();$("#saM").onchange=e=>{m=e.target.value;des()};saudeVacMonta("")}
function saudeUF(v,D,uf){const e=D.estados[uf]||{},B=D.brasil,n=UF[uf].nome;
 const cmp=(a,b,f)=>a==null||b==null?"":`<em>Brasil: ${f(b)}</em>`;
 const kp=[e.ubs!=null?saudeKpi("UBS",nf(e.ubs),`${sauD1(e.ubs_por_100mil)} por 100 mil hab. ${cmp(e.ubs_por_100mil,B.ubs_por_100mil,sauD1)}`):"",
  e.leitos!=null?saudeKpi("Leitos de internação",nf(e.leitos),`${sauD2(e.leitos_por_mil)} por mil hab. ${cmp(e.leitos_por_mil,B.leitos_por_mil,sauD2)} · ${sauD1(e.pct_leitos_sus)}% atendem o SUS`):"",
  e.uti!=null?saudeKpi("Leitos de UTI",nf(e.uti),`${sauD1(e.uti_por_100mil)} por 100 mil hab. ${cmp(e.uti_por_100mil,B.uti_por_100mil,sauD1)}`):"",
  e.medicos!=null?saudeKpi("Médicos cadastrados",nf(e.medicos),`${sauD2(e.medicos_por_mil)} por mil hab. ${cmp(e.medicos_por_mil,B.medicos_por_mil,sauD2)}`):"",
  e.tmi!=null?saudeKpi("Mortalidade infantil",sauD1(e.tmi),`por mil nascidos vivos em ${e.tmi_ano} ${cmp(e.tmi,B.tmi,sauD1)}`):"",
  e.municipios_sem_ubs!=null?saudeKpi("Municípios sem UBS cadastrada",nf(e.municipios_sem_ubs),`de ${nf(e.municipios)}`):"",
  e.mm_ocupadas!=null?saudeKpi("Mais Médicos: vagas ocupadas",nf(e.mm_ocupadas),`${sauD1(e.mm_pct_ocupadas)}% das ${nf(e.mm_vagas)} vagas`):"",
  e.gasto_saude!=null?saudeKpi(`Governo do estado em saúde${D.ano_gasto?` (${D.ano_gasto})`:""}`,brl(e.gasto_saude),`${e.gasto_saude_por_hab!=null?sauR(e.gasto_saude_por_hab)+" por habitante · ":""}${sauD1(e.pct_do_gasto)}% do gasto do estado`):"",
  e.saude_minimo_suspeito?saudeKpi("Impostos aplicados em saúde","a conferir",`o estado declarou ${sauD1(e.saude_minimo_declarado)}%, fora do possível (provável erro de digitação na fonte)`):"",
  e.saude_minimo_pct!=null?saudeKpi(`Impostos aplicados em saúde${B.saude_minimo_ano?` (${B.saude_minimo_ano})`:""}`,sauD1(e.saude_minimo_pct)+"%",`mínimo da Constituição: ${sauD1(e.saude_minimo_exigido)}% · ${e.saude_minimo_cumpriu?"cumpriu":"não cumpriu"}`):"",
  e.vacinacao&&e.vacinacao.Penta!=null?saudeKpi("Cobertura da vacina Penta",sauD1(e.vacinacao.Penta)+"%",`em ${e.vacinacao_ano} ${cmp(e.vacinacao.Penta,B.vacinacao&&B.vacinacao.Penta,v=>sauD1(v)+"%")}`):""].filter(Boolean).join("");
 const sr=e.tmi_serie,bs=B.tmi_serie,an=sr?Object.keys(sr).filter(a=>bs&&bs[a]!=null).sort():[];
 const graf=an.length>=2?`<div class="panel mt"><h2>Mortalidade infantil: ${esc(n)} e Brasil <small>por mil nascidos vivos</small></h2>${lineChart([{n,v:an.map(a=>sr[a])},{n:"Brasil",v:an.map(a=>bs[a])}],an,{h:200,fmt:v=>sauD1(v)})}<p class="small muted" style="margin:6px 0 0">Estados pequenos oscilam muito de um ano para o outro; olhe a tendência, não um ano só.</p></div>`:"";
 v.innerHTML=`<div class="crumb"><a href="#/saude">Saúde</a> / ${esc(n)}</div><div class="kpis kpis-c" style="margin-top:8px">${kp||rvazio("Ainda não há dados de saúde deste estado.")}</div>${graf}${saudeInt(e)}${saudeCausas(e,"De que morrem em "+esc(n))}${saudeDengue(e,"Dengue em "+esc(n),B)}${e.vacinacao?saudeVacBr():""}
  <div class="panel mt"><h2>Municípios de ${esc(n)}</h2><p class="small muted" style="margin:0 0 8px">UBS, Mais Médicos, leitos cadastrados, cobertura vacinal e quanto dos impostos a prefeitura aplicou em saúde. "Sem dado" é falta de informação na fonte; 0 é zero de verdade.</p><div id="saMun">${rload()}</div></div>
  <p class="small" style="margin:10px 0 0"><a class="btn" href="#/uf/${uf}">Abrir a ficha completa de ${esc(n)}</a></p>${saudeFim(D)}`;
 apiGet("/saude/municipios?uf="+uf+"&limit=500").then(r=>{const b=$("#saMun");if(!b)return;
  const F=r.fontes||{},sd=`<span class="muted">sem dado</span>`,its=r.itens||[];
  const col=[["Município",x=>esc(x.nome)],["População",x=>x.populacao?nf(x.populacao):"—","n"]];
  if(its.some(x=>x.ubs!=null))col.push(["UBS",x=>x.ubs==null?sd:nf(x.ubs),"n"],["UBS por 10 mil hab.",x=>x.ubs_por_10mil==null?sd:sauD1(x.ubs_por_10mil),"n"]);
  if(its.some(x=>x.mm_vagas!=null))col.push(["Mais Médicos (vagas)",x=>x.mm_vagas==null?"—":nf(x.mm_ocupadas)+" de "+nf(x.mm_vagas),"n"]);
  if(its.some(x=>x.leitos!=null))col.push(["Leitos (SUS)",x=>x.leitos==null?sd:nf(x.leitos)+(x.leitos?` <small class="muted">(${nf(x.leitos_sus)})</small>`:""),"n"],["Leitos por mil hab.",x=>x.leitos_por_mil==null?sd:sauD2(x.leitos_por_mil),"n"],["UTI",x=>x.leitos_uti==null?sd:nf(x.leitos_uti),"n"]);
  if(its.some(x=>x.vacinacao))col.push([`Penta${F.vacinacao&&F.vacinacao.periodo?" ("+F.vacinacao.periodo+")":""}`,x=>x.vacinacao&&x.vacinacao.Penta!=null?sauD1(x.vacinacao.Penta)+"%":sd,"n"]);
  if(its.some(x=>x.saude_minimo_pct!=null))col.push([`Impostos em saúde${F.minimo&&F.minimo.periodo?" ("+F.minimo.periodo+")":""}`,x=>x.saude_minimo_pct==null?sd:x.saude_minimo_suspeito?`<span class="muted" title="Declarado: ${sauD1(x.saude_minimo_pct)}% — fora do possível, provável erro de digitação na fonte">a conferir</span>`:`<span style="color:${x.saude_minimo_cumpriu?"var(--ok,#1BAF7A)":"#D92D20"}">${sauD1(x.saude_minimo_pct)}%</span>`,"n"]);
  b.innerHTML=table(col,its)+saudeFontes(F)}).catch(e=>{const b=$("#saMun");if(b)b.innerHTML=rerro(e)});
 saudeVacMonta(uf)}
P.saude=a=>{const uf=a&&UF[String(a).toUpperCase()]?String(a).toUpperCase():"";
 return{html:`<div class="ph"><div><h1>Saúde</h1><p>Unidades de saúde, leitos, UTI, médicos, mortalidade infantil e quanto os governos gastam em saúde, no país e em cada estado.</p></div></div><div id="saV">${API.on?rload():`<div class="rbanner">A Saúde aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`}</div>`,
 mount(){if(!API.on)return;apiGet("/saude/painel").then(D=>{const v=$("#saV");if(!v)return;uf?saudeUF(v,D,uf):saudeBrasil(v,D)}).catch(e=>{const v=$("#saV");if(v)v.innerHTML=e.status===404||/faz parte da cópia/.test(e.message||"")?rvazio("Os dados de saúde ainda estão sendo coletados. Quando o robô terminar, esta tela se preenche sozinha."):rerro(e)})}}};
/* ---------- Social e Trabalho, Meio ambiente, viagens a serviço, fundo eleitoral e tarifa de energia ---------- */
const lacN=v=>v==null?"—":Number(v).toLocaleString("pt-BR",{maximumFractionDigits:0}),lacD=(v,d=1)=>v==null?"—":Number(v).toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
const lacR=v=>v==null?"—":"R$ "+Math.round(v).toLocaleString("pt-BR"),lacKm=v=>v==null?"—":lacN(v)+" km²";
const lacTri=c=>/^\d{6}$/.test(c)?`${c.slice(0,4)} T${Math.ceil(+c.slice(4)/3)}`:c;
const lacKpi=(t,v,s)=>`<div class="kpi"><span>${t}</span><strong>${v}</strong>${s?`<em>${s}</em>`:""}</div>`;
const lacVazio=m=>rvazio(m||"Os dados ainda estão sendo coletados. Quando o robô terminar, esta tela se preenche sozinha.");
/* painel por estado: seletor de medida, mapa, maiores/menores e lista; M = {chave:[título,(e)=>valor,formato,explicação,(e)=>série opcional]}, G = grupos do seletor */
function lacPainel(v,{E,M,G,rota,kpis,antes="",depois="",ini,mun=false,munVal=null,kpiCls="",munSem="sem corte raso mapeado"}){let m=ini||Object.keys(M)[0];
 const ops=G.map(g=>`<optgroup label="${g[0]}">${g.slice(1).filter(k=>Object.values(E).some(e=>M[k][1](e)!=null)).map(k=>`<option value="${k}">${M[k][0]}</option>`).join("")}</optgroup>`).join("");
 v.innerHTML=`${kpis?`<div class="kpis kpis-c ${kpiCls}">${kpis}</div>`:""}${antes}<div class="panel mt"><div class="hd"><div><h2 id="lcT"></h2><p class="small muted" id="lcN" style="margin:2px 0 0"></p></div><div class="filters" style="margin:0"><select id="lcM" data-titulo="Mostrar" data-pill>${ops}</select></div></div>
  <div class="grid g2" style="align-items:start;margin-top:10px"><div id="lcMap"${mun?' class="lc-visual"':""}></div><div id="lcRk"></div></div></div><div class="panel mt"><h2>Todos os estados</h2><div id="lcLs"></div></div>${depois}`;
 const des=()=>{const x=M[m],vals={};UFS.forEach(u=>{const e=E[u.uf],val=e&&x[1](e);if(val!=null)vals[u.uf]=val});
  $("#lcT").textContent=x[0];$("#lcN").textContent=x[3];
  $("#lcMap").innerHTML=Object.keys(vals).length?mapaValores(vals,x[2],x[5]?{escala:x[5]}:{}):rvazio("Sem dados desta medida ainda.");
  if(mun){if(Object.keys(vals).length){const F=faixasDe(Object.values(vals)),esc2=x[5]||SCALE,cx=$("#lcMap"),mm=m,fmtL=x[2];
   // com o valor de cada município (munVal), cada um é pintado pelo próprio número e a legenda passa a ser a dos municípios; sem isso, cada um fica na cor do seu estado
   quandoPerto(cx,async()=>{let mv=null;if(munVal){try{mv=await munVal(mm)}catch(e){}}
    if(!mv)return munCamada(cx,u=>corFaixa(F,vals[u],esc2));
    const F2=faixasDe(Object.values(mv));
    const ok=await munCamada(cx,(uf,c)=>mv[c]!=null?corFaixa(F2,mv[c],esc2):"var(--mapa-vazio)");
    const lg=ok&&cx.querySelector(".leg-faixas");if(lg){lg.outerHTML=legFaixas(F2,v=>v<1?lacD(v,2)+" km²":v<10?lacD(v,1)+" km²":fmtL(v),esc2).replace("</div>",`<span><i style="background:var(--mapa-vazio)"></i>${munSem}</span></div>`);cx.dataset.munval=1}})}}
  else bindMap($("#lcMap"),null,null,u=>{location.hash="#/"+rota+"/"+u});
  const href=u=>"#/"+rota+"/"+u,serie={},anos=new Set();
  if(x[4])UFS.forEach(u=>{const s=E[u.uf]&&x[4](E[u.uf]);if(s){serie[u.uf]=s;Object.keys(s).forEach(a=>anos.add(a))}});
  $("#lcRk").innerHTML=anos.size>=2?linhasDuplo(serie,[...anos].sort(),vals,x[2],{href,rot:x[6]||(a=>a)}):rankDuplo(vals,x[2],{href,corAlto:x[7]||"#2F6FED",corBaixo:"#7C8CA8"});
  $("#lcLs").innerHTML=listaUF(Object.entries(vals).map(([u,k])=>({uf:u,k,r:x[2](k)}))).replace(/href="#\/uf\//g,`href="#/${rota}/`)};
 des();if(typeof pilulas==="function")pilulas();$("#lcM").onchange=e=>{m=e.target.value;des()}}
const lacFim=(D,...mais)=>`<div class="panel mt"><h2>Resumo</h2><p class="small muted" style="margin:0">Dados oficiais, com fonte e período indicados ao lado. Taxas por 100 mil habitantes, sem ajuste por idade. Nada é estimado.</p></div>`;
function lacTela(nome,desc,rota,pegar,montar,uf){return{html:`<div class="ph"><div><h1>${nome}</h1><p>${desc}</p></div></div><div id="lcV">${API.on?rload():`<div class="rbanner">Esta tela aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`}</div>`,
 mount(){if(!API.on)return;Promise.all(pegar()).then(D=>{const v=$("#lcV");if(v)montar(v,D,uf)}).catch(e=>{const v=$("#lcV");if(v)v.innerHTML=e.status===404||/faz parte da cópia/.test(e.message||"")?lacVazio():rerro(e)})}}}
