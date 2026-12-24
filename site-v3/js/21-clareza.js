/* ===== V3 · bater o olho e entender =====
   1) uma frase com o principal de cada categoria, montada com os mesmos dados da tela (sem o dado, sem a frase);
   2) explicação longa aparece em duas linhas, com "ler mais". Avisos de presunção de inocência e de "não indica irregularidade" nunca encolhem. */
const FRASE=(()=>{
 const b=x=>`<b>${x}</b>`,mi=x=>nfD(x/1e6,1)+" milhões",pc=(x,d=0)=>nfD(Math.abs(x),d)+"%",soma=(l,f)=>l.reduce((s,x)=>s+(f(x)||0),0);
 const seta=(v,ref)=>v==null||!isFinite(v)?"":v<0?`, ${b(pc(v)+" a menos")} que ${ref}`:v>0?`, ${b(pc(v)+" a mais")} que ${ref}`:"";
 return{
 arrecadacao:async a=>{if(a&&a!=="mapa")return;const f=await apiGet("/fluxo-federativo"),L=Object.values(f.estados),p=soma(L,x=>x.arrecadado),v=soma(L,x=>x.retornado);if(!p||!v)return;
  return`De cada ${b("R$ 100")} de impostos federais pagos nos estados em ${f.ano}, ${b("R$ "+Math.round(v/p*100))} voltaram para os governos estaduais e as prefeituras.`},
 orgaos:async a=>{if(a)return;const o=await apiGet("/orgaos");if(!o.total_pago||!o.total_orcamento)return;
  return`Em ${o.ano}, o governo federal já pagou ${b(brl(o.total_pago))} dos ${b(brl(o.total_orcamento))} que pode gastar (${pc(o.total_pago/o.total_orcamento*100)}).`},
 seguranca:async()=>{const s=(await apiGet("/seguranca")).brasil||{},v=s.violencia,p=s.prisional;if(!v||!v.mvi)return;
  return`Em ${v.ano}, ${b(nf(v.mvi)+" pessoas")} morreram de forma violenta no Brasil, ${b(nf(Math.round(v.mvi/365))+" por dia")}${v.variacao_mvi!=null?seta(v.variacao_mvi,"no ano anterior"):""}.${p&&p.populacao_celas&&p.vagas?` As cadeias têm ${b(nf(p.populacao_celas)+" presos")} para ${b(nf(p.vagas)+" vagas")}.`:""}`},
 roubos:async a=>{if(a&&a!=="visao")return;const r=await apiGet("/roubos/resumo"),v=soma(Object.values(r.brasil.por_uf),x=>x.n.roubo_veiculo);if(!v||Object.keys(r.brasil.por_uf).length<27)return;
  return`Em ${r.ano}, foram ${b(nf(v)+" roubos de veículo")} no Brasil: ${b("um a cada "+Math.round(525600/v)+" minutos")}. Furto (sem ameaça nem violência) é ainda mais comum.`},
 catastrofes:async a=>{if(a&&a!=="tragedias")return;const L=(await apiGet("/catastrofes")).itens||[],m=L.filter(x=>x.mortos).sort((x,y)=>y.mortos-x.mortos)[0];if(!m)return;
  return`São ${b(L.length+" tragédias")}. A que mais matou foi: ${b(esc(m.titulo))}, com ${b(nf(m.mortos)+" mortos")}.`},
 saude:async a=>{if(a)return;const s=(await apiGet("/saude/painel")).brasil||{};if(!s.medicos_por_mil||!s.leitos_por_mil)return;
  return`Para cada mil habitantes, o Brasil tem ${b(nfD(s.medicos_por_mil,1)+" médicos")} e ${b(nfD(s.leitos_por_mil,1)+" leitos")} de hospital.${s.pct_leitos_sus?` De cada 100 leitos, ${b(Math.round(s.pct_leitos_sus)+" atendem pelo SUS")}.`:""}`},
 populacao:async a=>{if(a)return;const p=(await apiGet("/populacao")).brasil;if(!p||!p.total)return;
  return`O Brasil tem ${b(nf(Math.round(p.total/1e6))+" milhões")} de habitantes. De cada 100, ${b(Math.round(p.parda_pct)+" se declaram pardos")}, ${b(Math.round(p.branca_pct)+" brancos")} e ${b(Math.round(p.preta_pct)+" pretos")}.`},
 social:async a=>{if(a)return;const s=(await apiGet("/social")).brasil||{},f=s.bolsa,c=s.bpc;if(!f||!f.beneficiarios)return;const m=f.mes?mesAno(f.mes.slice(0,4)+"-"+f.mes.slice(4,6)+"-01"):"";
  return`${m?`Em ${m}, o`:"O"} Bolsa Família fez ${b(mi(f.beneficiarios)+" de pagamentos")}, de ${b("R$ "+nf(Math.round(f.valor_medio)))} em média.${c&&c.beneficiarios?` O BPC, para idosos e pessoas com deficiência de baixa renda, chegou a ${b(mi(c.beneficiarios))}.`:""}`},
 profissoes:async()=>{const d=await apiGet("/profissoes"),L=(d&&d.profissoes||[]).filter(x=>x.media&&x.vinculos),v=soma(L,x=>x.vinculos);if(!v)return;const c=[...L].sort((x,y)=>y.vinculos-x.vinculos)[0];
  return`Em ${d.ano_referencia}, quem tinha emprego com registro ganhava ${b("R$ "+nf(Math.round(soma(L,x=>x.media*x.vinculos)/v)))} por mês, em média. A profissão com mais gente é ${b(esc(c.nome.toLowerCase()))}: ${b("R$ "+nf(Math.round(c.media)))}.`},
 ambiente:async a=>{if(a&&a!=="desmatamento")return;const D=ambCompleto(await apiGet("/ambiente")),k=Object.keys(D.brasil||{}).sort(),u=k[k.length-1],n=k[k.length-2];if(!u)return;
  return`O Brasil perdeu ${b(nf(Math.round(D.brasil[u]))+" km²")} de vegetação nativa em ${u}${n&&D.brasil[n]?seta((D.brasil[u]/D.brasil[n]-1)*100,"em "+n):""}.`},
 empresas:async a=>{if(a)return;const t=(await apiGet("/dividas/empresas")).todas;if(!t||!t.total)return;
  return`O Brasil tem ${b(nf(Math.round(t.total/1e6))+" milhões")} de empresas abertas. ${b(nfD(t.com_divida/t.total*100,1)+"%")} delas devem impostos ou outras contas à União.`},
 obras:async()=>{const o=await apiGet("/obras-gestao?escopo=pais"),at=o.atraso&&(o.atraso.quantidade||o.atraso.obras||o.atraso.total);if(!o.total||o.pct_concluido==null)return;
  return`De cada 100 obras com dinheiro federal no cadastro, ${b(Math.round(o.pct_concluido)+" estão prontas")}${at?` e ${b(Math.round(at/o.total*100)+" passaram do prazo")} sem terminar`:""}.`},
 escandalos:async a=>{if(a)return;const e=await apiGet("/escandalos"),c=await apiGet("/crimes-politicos").catch(()=>null);if(!e.total)return;
  return`São ${b(e.total+" casos")} investigados${c&&c.total?`, com ${b(c.total+" condenações")} de políticos`:""}. Quem é só investigado não é culpado.`},
 multas:async a=>{if(a&&a!=="visao")return;const m=await apiGet("/multas/resumo"),l=[["postos e distribuidoras de combustível",m.anp],["planos de saúde",m.ans],["empresas de energia",m.aneel&&{valor:m.aneel.valor_lancado}]].filter(x=>x[1]&&x[1].valor);if(l.length<2)return;
  return`As agências aplicaram ${l.map((x,i)=>(i?i===l.length-1?" e ":", ":"")+b(brl(x[1].valor))+(i?" a ":" em multas a ")+x[0]).join("")}.${m.anp&&m.anp.pago?` Multa aplicada não é multa paga: das de combustível, entraram ${b(brl(m.anp.pago))}.`:""}`},
 reforma:async a=>{if(a&&a!=="visao")return;const d=((await apiGet("/reforma-tributaria")).destaques||[]).find(x=>/CBS em 2027/.test(x.rotulo));if(!d)return;
  return`Em 2027, o PIS e a Cofins acabam e entra a ${b("CBS, de "+esc(d.valor))}. O ICMS e o ISS diminuem de 2029 a 2032 e acabam em 2033, trocados pelo ${b("IBS")}.`},
 premios:async a=>{if(a)return;const c=((await apiGet("/premios")).categorias||[]),n=soma(c,x=>x.total);return n?`São ${b(nf(n)+" conquistas")} de brasileiros em ${b(c.length+" categorias")}. Escolha o esporte ou toque em uma delas para ver a história.`:""},
 ensino:async a=>{if(a&&a!=="geral")return;const i=((await apiGet("/ensino")).ideb||{}).brasil;if(!i||!i.iniciais)return;const u=Object.keys(i.iniciais).sort().pop(),n=x=>i[x]&&i[x][u]!=null?b(nfD(i[x][u],1)):"";if(!n("finais")||!n("medio"))return;
  const p0=Object.keys(i.medio).sort()[0];return`${["iniciais","finais","medio"].every(x=>i[x][p0]<i[x][u])?`A nota das escolas subiu desde ${p0}, mas`:"Na nota das escolas,"} o ensino médio ainda é o ponto mais fraco: ${n("medio")} de 10 (IDEB de ${u}).`},
 pesquisas:async a=>{if(a&&a!=="visao")return;const p=await apiGet("/pesquisas/resumo");if(!p.projetos)return;return`São ${b(nf(p.projetos)+" projetos")} feitos por ${b(nf(p.instituicoes)+" instituições")} de todo o país.`},
 concursos:async a=>{if(a==="cursos"){const c=await apiGet("/cursos");return c.total?`São ${b(nf(c.total)+" cursos de graça")}, com o link para a inscrição.`:""}const c=await apiGet("/concursos"),q=x=>c.atos&&c.atos[x]&&c.atos[x].qtd||0,n=q("abertura")+q("processo_seletivo");
  const ab=(c.itens||[]).filter(x=>opSituHoje(x)==="inscrições abertas").length,q2=c.coleta&&c.coleta.quando?opData(c.coleta.quando.slice(0,10)):"";
  return n?`São ${b(nf(n)+" editais de abertura")}${q2?`, lidos nos diários oficiais até ${q2}`:""}${ab?`. ${b(ab+" têm")} inscrição aberta hoje`:""}.`:""},
 famosos:async a=>{if(a&&a!=="musicos")return;const f=await apiGet("/famosos/resumo");return f.total?`São ${b(nf(f.total)+" brasileiros")}. Toque em uma pessoa para ver a história e os trabalhos dela.`:""},
 indicadores:async()=>{const s=(await apiGet("/economia?nomes=ibovespa,ipca_mes,ipca_12m,selic,salario_minimo,balanca_saldo,balanca_export,balanca_import,pib_var_anual,dolar,desemprego")).series||{},v=k=>s[k]&&s[k].ultimo&&s[k].ultimo.valor;if(v("ipca_12m")==null)return;
  return`Os preços subiram ${b(nfD(v("ipca_12m"),1)+"%")} em 12 meses.${v("selic")!=null?` Os juros (Selic) estão em ${b(nfD(v("selic"),2)+"% ao ano")}`:""}${v("desemprego")!=null?`, o desemprego em ${b(nfD(v("desemprego"),1)+"%")}`:""}${v("dolar")!=null?` e o dólar a ${b("R$ "+nfD(v("dolar"),2))}`:""}.`}}})();
let fraseVez=0;
async function fraseTela(h){const[k,...a]=h.split("/"),f=FRASE[k],vez=++fraseVez;if(!f||!API.on)return;
 let t="";try{t=await f(...a)}catch(e){}if(!t)return;
 // algumas telas refazem o conteúdo quando o dado chega: a frase é recolocada se tiver sumido
 const por=()=>{if(vez!==fraseVez||document.querySelector("#view .fr-tela"))return;const ph=document.querySelector("#view .ph");if(!ph)return;const el=document.createElement("p");el.className="frase fr-tela";el.innerHTML=t.replace(/R\$ (?=\d)/g,"R$\u00a0").replace(/(\d) (?=(?:mil|mi|bi|tri|km²)\b)/g,"$1\u00a0");ph.after(el);requestAnimationFrame(()=>el.classList.add("on"))};
 por();[250,900,2200].forEach(ms=>setTimeout(por,ms))}
{const _rr=renderRoute;renderRoute=h=>{_rr(h);fraseTela(h)}}

/* explicações longas: duas linhas e "ler mais" */
(()=>{
 const NUNCA=/inoc[eê]n|irregularidade|não é culpad|não prova|não é acusaç|presunç|não indica/i,SEL="p.small.muted,p.muted.small,p.mut,p.nota,.small.muted";
 const ver=()=>{t=0;document.querySelectorAll(SEL.split(",").flatMap(s=>["#view "+s,"#popB "+s]).join(",")).forEach(p=>{
  if(p.dataset.lm||p.tagName!=="P"||!p.offsetHeight||p.closest("details,.lm-nao"))return;
  p.dataset.lm=1;if(p.textContent.length<190||NUNCA.test(p.textContent)||p.querySelector("button,input,select,ul,table"))return;
  const lh=parseFloat(getComputedStyle(p).lineHeight)||20;if(p.offsetHeight<lh*3.4)return;
  p.classList.add("lm");const b=document.createElement("button");b.type="button";b.className="lm-b";b.textContent="ler mais";b.setAttribute("aria-expanded","false");
  b.onclick=()=>{const ab=p.classList.toggle("lm");b.textContent=ab?"ler mais":"ler menos";b.setAttribute("aria-expanded",String(!ab))};p.after(b)})};
 let t=0;const pede=()=>{if(!t)t=setTimeout(ver,180)};
 new MutationObserver(pede).observe(document.body,{childList:true,subtree:true});addEventListener("resize",pede);pede()})();
