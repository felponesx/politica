/* ---------- ministros, tribunais e colegiados: uma bola por pessoa, com cartão, numa só paleta (não têm partido) ---------- */
const SEM_PARTIDO=["#3F72B5","#3D84DB","#77ABEC","#2E4F7F","#5E8FCB","#9FC1ED"];
function hemiIndicados(casa){let grupos=[],lista=[];
 if(casa==="ministros"){AREA_MIN.forEach((a,i)=>{const ms=MINISTROS.filter(m=>areaMin(m[0])===i);if(!ms.length)return;grupos.push([a[0],ms.length,SEM_PARTIDO[i%SEM_PARTIDO.length]]);
   ms.forEach(m=>lista.push({nome:m[1].replace(/ \(.*\)$/,""),cargo:m[0],foto:"wiki:"+m[1].replace(/ \(.*\)$/,""),sit:m[2]?"No cargo (out/2026)":"A confirmar",extra:[["Área",a[0]],["Indicação","Nomeado pelo Presidente da República"]]}))})}
 else{const c=COLEGIADOS[+casa.slice(1)],nc=NO_CARGO.find(x=>x.n===c.n);const pessoas=nc?nc.lista:[];let k=0;
  c.g.forEach((g,i)=>{const cor=SEM_PARTIDO[i%SEM_PARTIDO.length];grupos.push([g[0],g[1],cor]);for(let j=0;j<g[1];j++){const m=pessoas[k++];
   lista.push(m?{nome:m[0],cargo:m[1]||(m[0]==="Vaga aberta"?"Cadeira sem ocupante":"Ministro(a)"),foto:m[0]==="Vaga aberta"?null:"wiki:"+m[0],sit:m[0]==="Vaga aberta"?"Vaga":"No cargo",extra:[["Grupo",g[0]],["Origem",m[2]||""],["Órgão",c.n]]}:{nome:"Cadeira",cargo:g[0],sit:"",extra:[["Órgão",c.n]]})}})}
 const T=grupos.reduce((a,g)=>a+g[1],0);
 return{lista,html:hemiciclo(grupos,{w:320,h:170,dot:T<=12?12:T<=40?9:undefined}).replace(/<title>[^<]*<\/title>/g,"")+`<div class="hleg">${grupos.map(g=>`<span><i style="background:${g[2]}"></i>${esc(g[0])}<b>${g[1]}</b></span>`).join("")}</div>`}}

/* ---------- Notícias de política (feeds públicos dos veículos; o texto completo fica no site de cada um) ---------- */
function quandoNw(iso){if(!iso)return"";const d=new Date(iso),m=(Date.now()-d)/6e4;if(m<1)return"agora";if(m<60)return`há ${Math.round(m)} min`;if(m<1440)return`há ${Math.round(m/60)} h`;
 return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"short"})+" "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}
const normNw=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const limpaNw=t=>{let x=String(t||"").replace(/<!\[CDATA\[|\]\]>/g," ").replace(/<[^>]*$/,"");for(let k=0;k<2;k++){try{x=new DOMParser().parseFromString(x,"text/html").body.textContent||""}catch(e){x=x.replace(/<[^>]*>/g," ")}}
 return x.replace(/<[^>]*>?/g," ").replace(/https?:\/\/\S+/g,"").replace(/\s+/g," ").trim()};
/* matérias que chegaram com a acentuação perdida ("jur?dicas"): não dá para recuperar as letras, então não aparecem */
const quebradaNw=t=>/\uFFFD|\p{L}\?\p{L}|\p{L}\?\?\p{L}/u.test(t||"");
const NW_TEMAS=[["geral","Notícias em geral"],["economia","Notícias econômicas"],["juridico","Notícias jurídicas"],["executivo","Notícias do Executivo"],["legislativo","Notícias do Legislativo"]];
const NW_RE={economia:/\b(econom|inflacao|ipca|juros|selic|dolar|pib\b|orcamento|fiscal|imposto|tributari|haddad|banco central|bolsa|mercado|tarifa|divida|arrecad|salario minimo|desemprego|petrobras|receita federal|reajuste|precos?\b)/,
 juridico:/\b(stf|stj|tse\b|tribunal|supremo|justica|juiz|juiza|desembargad|pgr\b|cnj\b|oab\b|julgamento|condenad|inquerito|denuncia|habeas|moraes|barroso|toffoli|mendonca|gilmar|fux|dino|zanin|policia federal|ministerio publico|sentenca|prisao)/,
 executivo:/\b(lula|planalto|governo federal|presidente da republica|ministro|ministra|ministerio|decreto|governador|prefeit|casa civil|esplanada|medida provisoria|alckmin|bolsonaro|palacio)/,
 legislativo:/\b(camara dos deputados|senado|deputad|senador|congresso|plenario|pec\b|projeto de lei|cpi\b|comissao|relator|alcolumbre|hugo motta|lira|pacheco|votacao|parlament)/};
const NW_VEIC={economia:["InfoMoney","Exame"],juridico:["Consultor Jurídico (Conjur)","Migalhas","Conselho Nacional de Justiça"],legislativo:["Agência Câmara / TV Câmara","Agência Senado","Congresso em Foco"]};
function temasNw(n){const t=new Set(["geral"]);if(n.tema&&n.tema!=="geral")t.add(n.tema);const x=normNw(`${n.titulo} ${n.resumo||""}`);for(const[k,r]of Object.entries(NW_RE))if(r.test(x))t.add(k);for(const[k,l]of Object.entries(NW_VEIC))if(l.includes(n.veiculo))t.add(k);return t}
const vlogo=(v,h=22)=>`<span class="vlogo" data-vlogo="${esc(v)}" data-h="${h}" style="height:${h}px"><i style="width:${h}px;height:${h}px;font-size:${Math.round(h*.45)}px">${esc(v.replace(/[^\p{L}\s]/gu,"").trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase())}</i></span>`;
/* ===================== Escândalos de corrupção =====================
   Casos curados (app/dados/escandalos), cada informação com link da fonte. Situação jurídica com os termos exatos e a
   data; aviso de presunção de inocência em todas as telas. */
const ESC_SIT={"investigado":"inv","indiciado":"den","denunciado":"den","réu":"den","condenado":"con","condenado (recorre)":"con","pena cumprida":"con",
 "indultado":"con","cassado":"con","condenação anulada":"abs","absolvido":"abs","processo arquivado":"abs","prescrito":"abs","renunciou":"neu","exonerado":"neu","morreu":"neu"};
const escSit=s=>s?`<span class="tag esc-${ESC_SIT[s]||"neu"}">${esc(s[0].toUpperCase()+s.slice(1))}</span>`:'<span class="muted small">—</span>';
const escPrisao=p=>{const l=p.liberdade,s=p.situacao||"";if(!l)return{t:"Prisão: sem informação",c:"nd"};
 const F={"preso":["Preso","pre"],"prisão domiciliar":["Prisão domiciliar","dom"],"foragido":["Foragido","for"],"morreu":["Morreu","mor"]}[l];if(F)return{t:F[0]+(p.liberdade_outro_processo&&l!=="morreu"?" (outro processo)":""),c:F[1]};
 return{t:/^(investigado|indiciado|denunciado|réu|condenado \(recorre\))$/.test(s)?"Solto · responde ao processo":s==="pena cumprida"?"Solto · cumpriu a pena":s==="condenado"?"Solto · condenado":"Solto",c:"liv"}};
const escPrisaoTag=(p,cls="tag")=>{if(p.situacao==="morreu"&&(p.liberdade==="morreu"||!p.liberdade))return"";const x=escPrisao(p);return`<span class="${cls} lib-${x.c}" title="${esc((p.liberdade_detalhe||"")+(p.liberdade_data?` (${escData(p.liberdade_data)})`:""))}">${esc(x.t)}</span>`};
// valor sempre com a frase da fonte embaixo (ex.: "acusado de receber…"), para o número não parecer mais do que a fonte diz
const escVal=v=>!v?"—":`<a href="${esu(v.fonte)}" target="_blank" rel="noopener">${v.valor!=null?`<b>${brl(v.valor)}</b>`:"ver fonte"}</a>${v.texto?`<div class="small muted esc-vt">${esc(v.texto)}</div>`:""}`;
const escData=d=>{if(!d)return"";const m=String(d).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);if(!m)return esc(d);const M=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];return m[3]?`${+m[3]}/${M[+m[2]-1]}/${m[1]}`:m[2]?`${M[+m[2]-1]}/${m[1]}`:m[1]};
const escPer=p=>p&&p.inicio?(p.fim&&p.fim!==p.inicio?`${p.inicio}–${p.fim}`:p.fim?p.inicio:`desde ${p.inicio}`):"";
const escAviso=a=>`<div class="rbanner esc-aviso">${esc(a)}</div>`;
const PRM_IC={pessoas:["#8B5CF6",'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>'],
futebol:["#1BAF7A",'<circle cx="12" cy="12" r="9"/><path d="M12 8.2l3.2 2.3-1.2 3.8h-4l-1.2-3.8z"/><path d="M12 8.2V3.2M15.2 10.5l4.7-1.5M14 14.3l2.9 4M10 14.3l-2.9 4M8.8 10.5L4.1 9"/>'],
volei:["#F5A524",'<circle cx="12" cy="12" r="9"/><path d="M12 3c0 5-3 8-8.5 9M12 3c3 1 6 4 6.8 8M3.6 15.5c5 0 9 1.5 11 5M20.4 15c-3.4-2.5-7.4-2-10.4 0"/>'],
basquete:["#EB6834",'<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6c3 2.5 3 10.3 0 12.8M18.4 5.6c-3 2.5-3 10.3 0 12.8"/>'],
beisebol:["#5B6B8C",'<circle cx="12" cy="12" r="9"/><path d="M7 4.5c2.5 2.2 2.5 12.8 0 15M17 4.5c-2.5 2.2-2.5 12.8 0 15M5.5 8.5l2 .5M5.2 12h2.3M5.5 15.5l2-.5M18.5 8.5l-2 .5M18.8 12h-2.3M18.5 15.5l-2-.5"/>'],
olimpiadas:["#2F6FED",'<circle cx="12" cy="15" r="5.5"/><path d="M8.5 3l3 6.5M15.5 3l-3 6.5M10.5 14.5l1.5-1v5"/>'],
automobilismo:["#E5484D",'<path d="M3 16v-3.5l2-4a2 2 0 0 1 1.8-1.1h6.4a2 2 0 0 1 1.5.700L17 11h2.5A1.5 1.5 0 0 1 21 12.5V16"/><path d="M9.5 16h5"/><circle cx="7" cy="16.5" r="2"/><circle cx="17" cy="16.5" r="2"/>'],
tenis:["#84A92C",'<ellipse cx="9.5" cy="9.5" rx="5" ry="6.5" transform="rotate(-45 9.5 9.5)"/><path d="M13.5 13.5L20 20"/><circle cx="18" cy="6" r="2"/>'],
surfe:["#1FA3C9",'<path d="M3 11c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 3 3M3 16c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3 2.5 3 3 3M3 21c2.5 0 2.5-3 5-3s2.5 3 5 3 2.5-3 5-3"/>'],
handebol:["#8B5CF6",'<circle cx="12" cy="12" r="9"/><path d="M8 5.5l4 2.5 4-2.5M12 8v5M8 18.5l4-5.5 4 5.5"/>'],
"jogos-eletronicos":["#D6409F",'<path d="M7 8h10a4 4 0 0 1 4 4.2l-.6 3.6a2.5 2.5 0 0 1-4.2 1.3L14.5 15h-5l-1.700 2.1a2.5 2.5 0 0 1-4.2-1.3L3 12.2A4 4 0 0 1 7 8z"/><path d="M8 10.5v3M6.5 12h3"/><circle cx="15.5" cy="11.5" r=".6"/><circle cx="17.5" cy="13" r=".6"/>']};
const prmIco=(slug,sz=26)=>{const[c,d]=PRM_IC[slug]||["#2F6FED",'<circle cx="12" cy="12" r="9"/>'];return`<span class="prm-i" style="--c:${c}"><svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></span>`};
/* ---------- Ensino (IDEB, faculdades, escolas) ---------- */
const ENS_ETAPAS=[["iniciais","Fundamental 1 (1º ao 5º)"],["finais","Fundamental 2 (6º ao 9º)"],["medio","Médio (1º ao 3º)"]],ENS_COR={iniciais:"#2F6FED",finais:"#1BAF7A",medio:"#F5A524"};
const ENS_ABAS=[["geral","Visão geral"],["faculdades","Faculdades"],["escolas","Escolas"]];
const ensN1=v=>v==null?"—":(+v).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1});
const ensAnos=o=>Object.keys(o||{}).filter(a=>o[a]!=null).sort();
const ensUFSel=()=>UFS.slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(u=>`<option value="${u.uf}">${esc(u.nome)}</option>`).join("");
function ensVazio(){return`<div class="rbanner">Os dados do INEP (IDEB, IGC e escolas) ainda estão sendo coletados. Quando o robô terminar, esta aba se preenche sozinha.</div>`}
function ensFaculdades(D){const S=D.superior;if(!S||!(S.instituicoes||[]).length)return{html:ensVazio()};const L=S.instituicoes;let f={uf:"",cat:"",q:""};let FL={};
 const facLogo=x=>{const l=FL[String(x.codigo)];return l&&l.img?`<img class="fac-lg" src="${l.img}" alt="" loading="lazy" decoding="async" title="Logo: Wikipédia">`:""};
 const faixa=x=>x.faixa!=null?`<span class="prm-r" style="--c:${x.faixa>=4?"#1BAF7A":x.faixa===3?"#F5A524":"#E5484D"}">Faixa ${x.faixa}</span>`:"—";
 const lista=()=>{const q=snapNorm(f.q),l=L.filter(x=>(!f.uf||x.uf===f.uf)&&(!f.cat||x.categoria===f.cat)&&(!q||snapNorm(x.nome+" "+(x.sigla||"")+" "+(x.municipio||"")).includes(q))).sort((a,b)=>(b.igc??-1)-(a.igc??-1));
  $("#ensFL").innerHTML=`<p class="small muted" style="margin:0 0 8px">${nf(l.length)} instituições · IGC ${S.ano}</p>`+table([["Instituição",x=>`${facLogo(x)}<b>${esc(x.nome)}</b>${x.sigla?` <span class="small muted">${esc(x.sigla)}</span>`:""}`],["Estado",x=>x.uf&&UF[x.uf]?bandeiraImg(x.uf,"flag flag-sm")+" "+esc(x.uf):"—"],["Tipo",x=>esc(x.categoria||"—")],["IGC contínuo",x=>ensN1(x.igc),"n"],["Faixa",x=>faixa(x)]],l)};
 return{html:`<div class="panel mt"><h2>Melhores faculdades e universidades</h2><p class="small muted" style="margin:0 0 8px">Ranking pelo IGC (Índice Geral de Cursos) do INEP, de ${S.ano}: junta a qualidade dos cursos de graduação, mestrado e doutorado. Faixa 5 é a melhor; só valem instituições avaliadas.</p>
  <div class="filters"><select id="efU" data-pill="Estado"><option value="">Todos os estados</option>${ensUFSel()}</select><select id="efC" data-pill="Tipo"><option value="">Públicas e privadas</option>${[...new Set(L.map(x=>x.categoria).filter(Boolean))].map(c=>`<option>${esc(c)}</option>`).join("")}</select><input id="efQ" placeholder="Buscar instituição" style="flex:1;min-width:160px" autocomplete="off"></div><div id="ensFL"></div><p class="small muted" style="margin:10px 0 0">Fonte: INEP, Índice Geral de Cursos (IGC) ${S.ano}. O IGC é a nota da instituição, não de cada curso, e nenhuma nota é estimada.</p></div>`,
  mount(){lista();midiaGrupo("faculdades").then(G=>{FL=G||{};if(Object.keys(FL).length&&$("#ensFL"))lista()});$("#efU").onchange=e=>{f.uf=e.target.value;lista()};$("#efC").onchange=e=>{f.cat=e.target.value;lista()};$("#efQ").oninput=debounce(e=>{f.q=e.target.value.trim();lista()},200)}}}
function ensEscolas(D){const E=D.escolas;if(!E||!ENS_ETAPAS.some(([k])=>(E[k]||[]).length))return{html:ensVazio()};let f={etapa:"iniciais",uf:"",rede:"",q:"",ord:"d"};
 const lista=()=>{const q=snapNorm(f.q),cmp=(a,b)=>{const x=a.ideb,y=b.ideb;if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return f.ord==="a"?x-y:y-x};const L=(E[f.etapa]||[]).filter(x=>(!f.uf||x.uf===f.uf)&&(!f.rede||x.rede===f.rede)&&(!q||snapNorm(x.nome+" "+(x.municipio||"")).includes(q))).sort(cmp);
  $("#ensEL").innerHTML=`<p class="small muted" style="margin:0 0 8px">${nf(L.length)} escolas · IDEB ${E.ano||""}</p>`+table([["Escola",x=>`<b>${esc(x.nome)}</b><div class="small muted">${esc(x.municipio||"")}</div>`],["Estado",x=>x.uf&&UF[x.uf]?bandeiraImg(x.uf,"flag flag-sm")+" "+esc(x.uf):"—"],["Rede",x=>esc(x.rede||"—")],["IDEB",x=>ensN1(x.ideb),"n"]],L)};
 const redes=[...new Set(ENS_ETAPAS.flatMap(([k])=>(E[k]||[]).map(x=>x.rede)).filter(Boolean))];
 return{html:`<div class="panel mt"><h2>Melhores escolas do país</h2><p class="small muted" style="margin:0 0 8px">As escolas com maior IDEB em cada etapa (INEP): anos iniciais (fundamental 1), anos finais (fundamental 2) e ensino médio. Só entram escolas com nota divulgada.</p>
  <div class="pbar" style="margin-bottom:8px"><select id="eeE" data-pill="Etapa">${ENS_ETAPAS.map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join("")}</select></div>
  <div class="filters"><select id="eeO" data-pill="Ordem"><option value="d">Maior nota primeiro</option><option value="a">Menor nota primeiro</option></select><select id="eeU" data-pill="Estado"><option value="">Todos os estados</option>${ensUFSel()}</select><select id="eeR" data-pill="Rede"><option value="">Todas as redes</option>${redes.map(r=>`<option>${esc(r)}</option>`).join("")}</select><input id="eeQ" placeholder="Buscar escola ou cidade" style="flex:1;min-width:160px" autocomplete="off"></div><div id="ensEL"></div></div>`,
  mount(){lista();$("#eeE").onchange=e=>{f.etapa=e.target.value;lista()};$("#eeO").onchange=e=>{f.ord=e.target.value;lista()};$("#eeU").onchange=e=>{f.uf=e.target.value;lista()};$("#eeR").onchange=e=>{f.rede=e.target.value;lista()};$("#eeQ").oninput=debounce(e=>{f.q=e.target.value.trim();lista()},200)}}}

const ENS_REDE_COR={estadual:"#2F6FED",privada:"#1BAF7A",municipal:"#F5A524",federal:"#8B5CF6"};
const ENS_REDE_NOME={estadual:"Estadual",privada:"Privada",municipal:"Municipal",federal:"Federal"};
const REDES_ORDEM_ENS=["estadual","privada","municipal","federal"];
const ensNivelCor=k=>({fundamental_iniciais:ENS_COR.iniciais,fundamental_finais:ENS_COR.finais,medio:ENS_COR.medio,superior:"#8B5CF6"})[k]||ENS_COR.iniciais;
const ENS_NIVEL_TITULO={fundamental_iniciais:"Fundamental 1 (1º ao 5º)",fundamental_finais:"Fundamental 2 (6º ao 9º)",medio:"Médio (1º ao 3º)",superior:"Faculdade"};
const ensMatNome=o=>{let t=String(o.ocupacao||"").replace(/^Professor(a)?\s+(de\s+|do\s+|da\s+)?/i,"").replace(/\s*\(.*?\)\s*/g," ").replace(/\s+(do|no|na|em)\s+ensino\s+.*$/i,"").replace(/\s+/g," ").trim();return t.charAt(0).toUpperCase()+t.slice(1)};
const ensEtapaNome=k=>((ENS_ETAPAS.find(x=>x[0]===k)||[k,k])[1]).split(" (")[0];
const ensUFNome=u=>(UF[u]||{}).nome||u;
function ensIdeb(I,uf,etapa){
 const ref=uf?(I.ufs||{})[uf]:I.brasil;
 if(!ref)return`<div class="rbanner mt">Sem dados do IDEB deste estado.</div>`;
 const kp=ENS_ETAPAS.map(([k,t])=>{const o=ref[k]||{},an=ensAnos(o),u=an[an.length-1],p=an[0];if(!u)return"";
  const meta=uf?null:((I.metas&&I.metas[k])||{})[u];const ub=ensAnos(I.brasil[k]);const bano=ub[ub.length-1];const bra=uf&&bano?I.brasil[k][bano]:null;
  return`<div class="kpi" style="--c:${ENS_COR[k]}"><span>${esc(t)}</span><strong>${ensN1(o[u])}</strong><em>IDEB ${u}${bra!=null?` · Brasil ${bano} ${ensN1(bra)}`:""}${p&&p!==u?` · em ${p} era ${ensN1(o[p])}`:""}${meta!=null?` · meta ${ensN1(meta)}`:""}</em></div>`}).join("");
 const anos=[...new Set(ENS_ETAPAS.flatMap(([k])=>ensAnos(ref[k])))].sort();
 const series=ENS_ETAPAS.map(([k,t])=>({n:t,c:ENS_COR[k],v:anos.map(a=>(ref[k]||{})[a]??null)})).filter(x=>x.v.some(y=>y!=null));
 let h=`<div class="ens-kpi3 mt">${kp}</div><div class="panel mt"><h2>Evolução da nota (IDEB)${uf?" · "+esc(ensUFNome(uf)):" no Brasil"}</h2><p class="small muted" style="margin:0 0 8px">IDEB: nota de 0 a 10 que junta o aprendizado (Saeb) e a aprovação dos alunos. Medido a cada 2 anos.</p>${series.length?lineChart(series,anos,{h:260,fmt:ensN1,periodo:false}):""}</div>`;
 return h;
}
function ensPizzaRedes(base,ord,tot,titulo){
 const itens=ord.filter(r=>base[r]&&base[r].mat_total);
 if(!itens.length)return"";
 const pct=x=>(100*x/tot).toFixed(1).replace(".",",")+"%";
 let fatias="";
 if(itens.length===1){fatias=`<circle cx="60" cy="60" r="54" fill="${ENS_REDE_COR[itens[0]]}" stroke="var(--surface)" stroke-width="1.5"/>`}
 else{let a0=-Math.PI/2;itens.forEach(r=>{const v=base[r].mat_total,a1=a0+v/tot*Math.PI*2,L=a1-a0>Math.PI?1:0;const P=(a,rr)=>[60+rr*Math.cos(a),60+rr*Math.sin(a)];const[x0,y0]=P(a0,54),[x1,y1]=P(a1,54),[x2,y2]=P(a1,36),[x3,y3]=P(a0,36);fatias+=`<path d="M${x0} ${y0}A54 54 0 ${L} 1 ${x1} ${y1}L${x2} ${y2}A36 36 0 ${L} 0 ${x3} ${y3}Z" fill="${ENS_REDE_COR[r]}" stroke="var(--surface)" stroke-width="1.5"/>`;a0=a1})}
 const legenda=itens.map(r=>{const x=base[r];return`<div class="ens-leg"><div class="ens-leg-top"><i style="background:${ENS_REDE_COR[r]}"></i><b>${ENS_REDE_NOME[r]}</b><span>${pct(x.mat_total)}</span></div><div class="ens-leg-n">${nf(x.mat_total)} matrículas · ${nf(x.escolas)} escolas</div><small class="muted">Fundamental: ${nf(x.mat_fundamental)} matrículas e ${nf(x.doc_fundamental)} professores. Médio: ${nf(x.mat_medio)} matrículas e ${nf(x.doc_medio)} professores.</small></div>`}).join("");
 return`<div class="ens-pizza"><svg viewBox="0 0 120 120" class="ens-pizza-svg" role="img" aria-label="Matrículas por rede em ${esc(titulo)}">${fatias}<circle cx="60" cy="60" r="36" fill="var(--surface)"/><text x="60" y="58" text-anchor="middle" class="ens-pizza-c1">${(tot/1e6).toFixed(1).replace(".",",")} mi</text><text x="60" y="71" text-anchor="middle" class="ens-pizza-c2">matrículas</text></svg><div class="ens-pizza-leg">${legenda}</div></div><p class="small muted" style="margin:12px 0 0"><b>Como ler:</b> cada cor é uma rede de ensino. O tamanho da fatia mostra a parte dos alunos de ${esc(titulo)} que estudam nessa rede. O número no centro é o total de matrículas das quatro redes.</p>`;
}
function ensRedesBloco(R,uf,todos,lista){
 if(!R||!R.pais)return"";
 const ord=R.redes_ordem||REDES_ORDEM_ENS;
 const est=uf?(R.estados||[]).find(e=>e.uf===uf):null;
 const base=uf?(est?est.redes:null):R.pais;
 const titulo=uf?ensUFNome(uf):"Brasil";
 if(!base)return`<div class="panel mt"><h2>Redes de ensino · ${esc(titulo)}</h2><div class="rbanner">Sem dados das redes deste estado.</div></div>`;
 const tot=ord.reduce((a,r)=>a+((base[r]||{}).mat_total||0),0)||1;
 const pct=x=>(100*x/tot).toFixed(1).replace(".",",")+"%";
 const barras=ensPizzaRedes(base,ord,tot,titulo);
 const linhas=(R.estados||[]).map(e=>({uf:e.uf,...e.redes}));
 const mostra=todos?linhas:linhas.slice(0,3);
 const porEstado=uf?"":`<div class="panel mt"><h2>Redes em cada estado</h2><p class="small muted" style="margin:0 0 8px">Toque no estado para ver a ficha dele.</p>${mostra.map(x=>`<div class="ens-uf"><a href="#" class="ens-uf-n" data-ensuf="${x.uf}">${bandeiraImg(x.uf,"flag flag-sm")} ${esc(ensUFNome(x.uf))}</a><div class="ens-uf-m"><span><small>Escolas estaduais</small>${nf((x.estadual||{}).escolas)}</span><span><small>Matrículas estaduais</small>${nf((x.estadual||{}).mat_total)}</span><span><small>Matrículas privadas</small>${nf((x.privada||{}).mat_total)}</span><span><small>% na privada</small>${(()=>{const t=ord.reduce((k,r)=>k+((x[r]||{}).mat_total||0),0)||1;return(100*((x.privada||{}).mat_total||0)/t).toFixed(1).replace(".",",")+"%"})()}</span></div></div>`).join("")}${!todos&&linhas.length>3?`<button type="button" class="btn mt" data-ensmais="1">Ver todos (${linhas.length})</button>`:""}</div>`;
 if(lista)return porEstado;
 return`<div class="panel mt"><h2>Redes de ensino · ${esc(titulo)}</h2><p class="small muted" style="margin:0 0 10px">${esc(R.aviso||"")}</p>${barras}</div>${porEstado}`;
}
function ensCardProf(n){const c=ensNivelCor(n.chave);const unica=(n.ocupacoes||[]).length===1;
 const pc=x=>x.toFixed(1).replace(".",",")+"%";
 const itens=(n.ocupacoes||[]).map(o=>({nome:unica?"Todas as matérias (1º ao 5º ano)":ensMatNome(o),m:o.media,v:o.vinculos,p10:o.p10,p90:o.p90,pct:n.vinculos?100*o.vinculos/n.vinculos:0})).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
 const linhas=itens.map(x=>`<div class="ens-mat"><div class="ens-mat-top"><span class="ens-mat-n">${esc(x.nome)}</span><span class="ens-mat-v"><small>valor médio</small><b>${brlC(x.m)}</b></span></div><div class="ens-mat-info">${pc(x.pct)} · ${nf(x.v)} vínculos</div>${x.p10!=null&&x.p90!=null?`<div class="ens-mat-info">10% até ${brlC(x.p10)} · 10% acima de ${brlC(x.p90)}</div>`:""}</div>`).join("");
 return`<div class="ens-sal" style="--c:${c}"><span class="ens-sal-t">${esc(ENS_NIVEL_TITULO[n.chave]||n.nivel)}</span><small class="muted">Valor médio</small><b>${brlC(n.media)}</b><em class="small muted">${nf(n.vinculos)} vínculos</em>
  <details class="ens-det"><summary>Ver por matéria</summary>${linhas}</details></div>`}
function ensProfBloco(D){
 const N=(D&&D.niveis)||[];if(!N.length)return"";
 return`<div class="panel mt"><h2>Quanto ganha um professor (país)</h2><p class="small muted" style="margin:0 0 12px">${esc(D.aviso||"")} Estes valores são do país inteiro: a base usada não separa por estado.</p><div class="ens-sals">${N.map(ensCardProf).join("")}</div></div>`;
}
function ensFicha(R,uf){
 const est=R&&(R.estados||[]).find(e=>e.uf===uf);if(!est)return"";
 const ord=["estadual","municipal","federal","privada"];
 const soma=(red,c,rs)=>rs.reduce((a,r)=>a+(((red[r])||{})[c]||0),0);
 const E=est.redes,P=R.pais||{};
 const pc=(a,b)=>b?(100*a/b).toFixed(1).replace(".",",")+"%":"—";
 const pubs=["estadual","municipal","federal"];
 const tE=soma(E,"escolas",ord),pE=soma(E,"escolas",pubs),vE=soma(E,"escolas",["privada"]);
 const tB=soma(P,"escolas",ord),vB=soma(P,"escolas",["privada"]);
 const mE=soma(E,"mat_total",ord),mpE=soma(E,"mat_total",pubs),mvE=soma(E,"mat_total",["privada"]);
 const dfE=soma(E,"doc_fundamental",ord),dmE=soma(E,"doc_medio",ord);
 return`<div class="panel mt"><h2>Escolas em ${esc(ensUFNome(uf))}</h2>
  <div class="kpis mt"><div class="kpi"><span>Escolas</span><strong>${nf(tE)}</strong></div><div class="kpi"><span>Públicas</span><strong>${nf(pE)}</strong><em>${pc(pE,tE)} do total</em></div><div class="kpi"><span>Particulares</span><strong>${nf(vE)}</strong><em>${pc(vE,tE)} · Brasil ${pc(vB,tB)}</em></div><div class="kpi"><span>Matrículas</span><strong>${nf(mE)}</strong></div></div>
  <div class="kpis mt"><div class="kpi"><span>Matrículas públicas</span><strong>${nf(mpE)}</strong></div><div class="kpi"><span>Matrículas particulares</span><strong>${nf(mvE)}</strong></div><div class="kpi"><span>Professores no fundamental</span><strong>${nf(dfE)}</strong></div><div class="kpi"><span>Professores no médio</span><strong>${nf(dmE)}</strong></div></div>
  <p class="small muted mt">Públicas = estaduais, municipais e federais. Particulares = privadas. Quem dá aula em mais de uma etapa conta em cada uma. Salário de professor por estado: a base da RAIS que usamos não separa por estado; os valores de salário abaixo são do país.</p>
  <div id="ensGasto"></div></div>`;
}
function ensGastoEd(uf){
 apiGet("/gastos/funcao?esfera=E&uf="+uf).then(G=>{const box=$("#ensGasto");if(!box||!G)return;
  const f=(G.funcoes||[]).find(x=>/educa/i.test(x.funcao||""));const tot=G.total_liquidado||0;
  box.innerHTML=f&&tot?`<div class="kpis mt"><div class="kpi"><span>Gasto do estado em educação</span><strong>${brlC(f.liquidado)}</strong><em>${pc2(f.liquidado,tot)} do que o estado gastou · ${G.ano}</em></div></div><p class="small muted mt">Fonte: SICONFI, RREO Anexo 02 (despesa liquidada do estado por função).</p>`:""}).catch(()=>{});
}
const pc2=(a,b)=>(100*a/b).toFixed(1).replace(".",",")+"%";
function ensMapaPanel(I,etapa){
 const ufs=I.ufs||{},v={};
 Object.keys(ufs).forEach(u=>{const o=ufs[u][etapa]||{},a=ensAnos(o);if(a.length)v[u]=o[a[a.length-1]]});
 const anosE=[...new Set(Object.values(ufs).flatMap(o=>ensAnos(o[etapa])))].sort();
 const ua=anosE[anosE.length-1],tem=Object.keys(v).length>0;
 return`<div class="grid g2 mt"><div class="panel"><h2>Mapa do IDEB ${ua||""} · ${esc(ensEtapaNome(etapa))}</h2><div id="ensMap">${tem?mapaValores(v,ensN1,{escala:SCALE}):`<div class="rbanner">Sem dados desta etapa.</div>`}</div></div><div class="panel"><h2>Média dos estados</h2>${tem?listaUF(Object.keys(v).filter(u=>UF[u]).map(u=>({uf:u,k:v[u],r:ensN1(v[u])}))):""}</div></div>`;
}
const PISO_UNIAO={ano:2026,valor:5130.63,fonte:"Portaria MEC nº 82, de 29/01/2026 (piso do magistério, 40 horas semanais)",link:"https://abmes.org.br/legislacoes/detalhe/5385/portaria-mec-n-82"};
const ensUfBack=()=>`<div class="ufback"><button class="btn zback">‹ Voltar</button></div>`;
function ensSalarioUF(S,uf){
 const N=(S.prof&&S.prof.niveis)||[];
 const kp=N.map(n=>`<div class="kpi"><span>${esc(ENS_NIVEL_TITULO[n.chave]||n.nivel)}</span><strong>${brlC(n.media)}</strong><em>média no país</em></div>`).join("");
 return`<div class="panel mt"><h2>Salário dos professores</h2>
  <div class="kpis mt"><div class="kpi"><span>Referência da União (piso nacional)</span><strong>R$ ${PISO_UNIAO.valor.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}</strong><em>${PISO_UNIAO.ano} · 40 horas · <a href="${PISO_UNIAO.link}" target="_blank" rel="noopener">${esc(PISO_UNIAO.fonte)}</a></em></div></div>
  ${kp?`<div class="kpis mt">${kp}</div>`:""}
  <p class="small muted mt">${esc(UF[uf]?UF[uf].nome:uf)}: média dos professores do estado ainda não disponível. A RAIS que usamos traz só o país, então não estimamos. Os valores acima são do país inteiro.</p></div>`;
}
function ensUfHero(uf){
 const u=UF[uf]||{nome:uf,reg:""},b=geoBBox(uf),pad=Math.max(b.w,b.h)*.04;
 return`<div class="ufhero"><svg class="ufhero-svg" viewBox="${b.x-pad} ${b.y-pad} ${b.w+2*pad} ${b.h+2*pad}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path id="ufHeroPath" d="${GEO.p[uf]}" fill="${REGCOL[u.reg]||"#2F6FED"}" stroke="var(--surface)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg><div class="ufhero-t"><div class="small muted">Ensino</div><h1 class="h1flag">${bandeiraImg(uf,"flag flag-sm")}${esc(u.nome||uf)}</h1><p class="small">IDEB, escolas e redes do estado.</p></div></div>`;
}
function ensDetalheHtml(S,uf,etapa){
 return ensSalarioUF(S,uf)+(S.ideb&&S.ideb.brasil?ensIdeb(S.ideb,uf,etapa):"")+ensFicha(S.redes,uf)+ensRedesBloco(S.redes,uf,true)+`<div id="ensGasto"></div>`;
}
function ensZoomHtml(S,uf,etapa){return ensUfHero(uf)+ensDetalheHtml(S,uf,etapa)}
function ensCorpo(S,uf,etapa,todos){
 const I=S.ideb&&S.ideb.brasil?S.ideb:null;
 const main=I?ensIdeb(I,null,etapa)+(I.ufs?ensMapaPanel(I,etapa)+ensProfBloco(S.prof):""):ensVazio();
 let h=`<div id="ensCard"${uf?' class="stmode"':""}><div id="ensMain"${uf?' style="display:none"':""}>${main}</div><div id="ensHold"${uf?' style="display:block"':' style="display:none"'}>${uf&&I?ensUfBack()+ensZoomHtml(S,uf,etapa):""}</div></div>`;
 h+=`<div id="ensBR"${uf?' style="display:none"':""}>`+ensRedesBloco(S.redes,null,todos)+`<div class="panel mt"><h2>O que é o IDEB</h2><p class="small" style="margin:0">O Índice de Desenvolvimento da Educação Básica (INEP) vai de 0 a 10. Combina a nota dos alunos na prova do Saeb com a taxa de aprovação. Cada etapa tem a sua nota e a sua meta. Escolas públicas e privadas entram no cálculo do Brasil e dos estados.</p></div></div>`;
 const fontes=["IDEB (INEP)","Censo Escolar"+(S.redes&&S.redes.ano?" "+S.redes.ano:""),"RAIS 2024 (Ministério do Trabalho)"];
 return h+`<div class="rbanner mt small">Fontes: ${fontes.map(esc).join("; ")}. Nada aqui é estimado.</div>`+RSRC();
}
let ensTok=0;
function ensVisao(el,S,uf0){
 let uf=uf0||"",etapa="iniciais",todos=false;
 const cfg=()=>({card:"#ensCard",main:"#ensMain",holder:"#ensHold",map:"#ensMap",back:"‹ Voltar",
   render:u=>{const tk=++ensTok;return{html:ensUfHero(u)+'<div id="ensDet"></div>',mount:()=>setTimeout(()=>{if(tk!==ensTok)return;const d=$("#ensDet");if(!d)return;d.innerHTML=ensDetalheHtml(S,u,etapa);ensGastoEd(u);if(typeof pilulas==="function")pilulas()},640)}},
   onBack:()=>{uf="";sincroniza()}});
 const etapaVisivel=()=>{const e=$("#ensE");const w=e&&(e.closest(".pill-w")||e);if(w)w.style.display=uf?"none":"";const br=$("#ensBR");if(br)br.style.display=uf?"none":""};
 const sincroniza=()=>{const s=$("#ensU");if(s)s.value=uf;etapaVisivel()};
 const aberto=()=>{const c=$("#ensCard");return !!c&&c.classList.contains("stmode")};
 const vai=(u,pathEl)=>{
   ++ensTok;
   if(!u||!UF[u]){if(aberto())inlineZoomOut(cfg());uf="";sincroniza();return}
   const estava=aberto();
   if(estava)inlineZoomOut(cfg());
   uf=u;sincroniza();
   inlineZoomIn(cfg(),u,estava?null:pathEl);
 };
 const pinta=()=>{
  const ufs=S.ideb&&S.ideb.ufs?Object.keys(S.ideb.ufs).filter(u=>UF[u]).sort((a,b)=>UF[a].nome.localeCompare(UF[b].nome)):[];
  el.innerHTML=`<div class="pbar mt" id="ensSel"><select id="ensU" data-pill="Estado"><option value="">Brasil</option>${ufs.map(u=>`<option value="${u}"${u===uf?" selected":""}>${esc(UF[u].nome)}</option>`).join("")}</select><select id="ensE" data-pill="Etapa">${ENS_ETAPAS.map(([k,t])=>`<option value="${k}"${k===etapa?" selected":""}>${esc(t)}</option>`).join("")}</select></div><div id="ensB">${ensCorpo(S,uf,etapa,todos)}</div>`;
  $("#ensU").onchange=e=>vai(e.target.value);
  $("#ensE").onchange=e=>{etapa=e.target.value;pinta()};
  if(uf)ensGastoEd(uf);
  const mp=$("#ensMap");if(mp)bindMap(mp,null,null,(u,b)=>vai(u,b));
  const zb=el.querySelector("#ensHold .zback");if(zb)zb.onclick=()=>{if(aberto())inlineZoomOut(cfg());uf="";sincroniza()};
  if(typeof pilulas==="function")pilulas();
  etapaVisivel();
 };
 el.addEventListener("click",ev=>{
  const a=ev.target.closest("[data-ensuf]");if(a){ev.preventDefault();vai(a.dataset.ensuf||"");return}
  const m=ev.target.closest("[data-ensmais]");if(m){ev.preventDefault();todos=true;pinta();return}
  const l=ev.target.closest("#ensMain .fl-l");if(l){ev.preventDefault();vai((l.getAttribute("href")||"").split("/").pop());return}
 });
 pinta();
}
P.ensino=(aba,uf)=>{aba=ENS_ABAS.some(a=>a[0]===aba)?aba:"geral";uf=UF[uf]?uf:"";
 return{html:`<div class="ph"><div><h1>Ensino</h1><p>A nota das escolas, o salário dos professores e as melhores faculdades.</p></div></div><div class="tabs" id="ensTabs" style="margin-top:0">${ENS_ABAS.map(a=>`<a class="tabl ${a[0]===aba?"on":""}" href="#/ensino/${a[0]}">${a[1]}</a>`).join("")}</div><div id="ensV">${API.on?rload():`<div class="rbanner">O Ensino aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`}</div>`,
  mount(){if(!API.on)return;
   if(aba==="geral"){Promise.all([apiGet("/ensino"),apiGet("/ensino/professores").catch(()=>null),apiGet("/ensino/redes").catch(()=>null)]).then(([D,Pf,R])=>{const v=$("#ensV");if(!v)return;ensVisao(v,{ideb:D.ideb,prof:Pf,redes:R},uf)}).catch(e=>{const v=$("#ensV");if(v)v.innerHTML=e.status===404?ensVazio():rerro(e)});return}
   apiGet("/ensino").then(async D=>{if(aba==="faculdades"&&!(D.superior&&(D.superior.instituicoes||[]).length)){try{const g=await apiGet("/igc"),e=g.edicao;D=Object.assign({},D,{superior:{ano:e.ano,instituicoes:(e.lista||[]).map(x=>Object.assign({},x,{faixa:/^\d$/.test(x.faixa)?+x.faixa:null}))}})}catch(_){}}
   const v=$("#ensV");if(!v)return;const o=aba==="faculdades"?ensFaculdades(D):ensEscolas(D);
   v.innerHTML=o.html;if(o.mount)o.mount();if(typeof pilulas==="function")pilulas()}).catch(e=>{const v=$("#ensV");if(v)v.innerHTML=e.status===404?ensVazio():rerro(e)})}}};
// ===== Reforma tributária (16/12/2026): guia curado em GET /reforma-tributaria (app/reforma_tributaria.py, app/dados/reforma_tributaria.json). Todo item tem link de fonte oficial.
// O BRASIL+ não estima valores: as estimativas citadas são do governo e do TCU. O que não tem data oficial (split payment) fica em "pendências".
const RF_ABAS=[["visao","Visão geral"],["calculadora","Calculadora de impostos"],["aliquotas","Alíquotas (%)"],["calendario","Calendário"],["leis","Leis e normas"],["obrigacoes","Obrigações"],["impostos","Todos os impostos"]];
let RF_D=null;
const rfDados=()=>RF_D||(RF_D=apiGet("/reforma-tributaria").catch(e=>{RF_D=null;throw e}));
const rfFonte=(u,t)=>u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t||"Fonte oficial")}</a>`:"";
const rfData=d=>d?String(d).slice(0,10).split("-").reverse().join("/"):"";
const rfLinha=(nome,desc,fonte,lado,txtFonte)=>`<div class="imp-l"><div class="imp-n"><b>${nome}</b>${desc?`<p>${desc}</p>`:""}${fonte?`<span class="imp-lei">${rfFonte(fonte,txtFonte)}</span>`:""}</div>${lado?`<span class="imp-a">${lado}</span>`:""}</div>`;
const RF_SEM_API=`<div class="rbanner">A aba Reforma tributária aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`;
const RF_VAZIO=`<div class="rbanner">O guia da reforma tributária ainda não foi carregado neste servidor.</div>`;
const rfAviso=D=>`<p class="small muted" style="margin:0 0 12px">${esc(D.aviso)}</p>`;
function rfVisao(el,D){
 el.innerHTML=`<div class="panel">${rfAviso(D)}<div class="grid g3">${D.destaques.map(x=>`<div class="kpi"><span>${esc(x.rotulo)}</span><strong>${esc(x.valor)}</strong><em>${esc((d=>d[0].toUpperCase()+d.slice(1))(x.detalhe.split(/\.\s+(?=[A-Z])/)[0].replace(/\.$/,"")))}</em></div>`).join("")}</div>
 ${D.estimativas.map(x=>`<p class="small muted" style="margin:10px 0 0">${esc(x.texto)} ${rfFonte(x.fonte,"Fonte")}</p>`).join("")}</div>
 <div class="panel mt"><h2>O que sai e o que entra</h2><div class="imp-lista">${D.o_que_muda.map(x=>rfLinha(/[a-z]/i.test(x.sai)?`${esc(x.sai)} → ${esc(x.entra)}`:`Novo: ${esc(x.entra)}`,`${esc(x.detalhe)}<br><small class="muted">Quem cobra: ${esc(x.quem)}</small>`,x.fonte,esc(x.quando))).join("")}</div></div>
 <div class="panel mt"><h2>Como funciona</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.6">${D.como_funciona.map(x=>`<li>${esc(x.texto)} ${rfFonte(x.fonte,"Fonte")}</li>`).join("")}</ul></div>
 <div class="panel mt"><h2>O que ainda não está definido</h2><div class="imp-lista">${D.pendencias.map(x=>rfLinha(esc(x.titulo),esc(x.texto),x.fonte)).join("")}</div>
 <p class="small muted" style="margin:10px 0 0">A arrecadação real de CBS e IBS, quando for publicada, aparece em <a href="#/indicadores">Indicadores › Reforma tributária do consumo</a>.</p></div>`}
function rfAliquotas(el,D){
 const R=D.reducoes,S=D.imposto_seletivo,lista=a=>`<ul class="small" style="margin:6px 0 0;padding-left:18px;line-height:1.55">${a.map(i=>`<li>${esc(i)}</li>`).join("")}</ul>`;
 el.innerHTML=`<div class="panel"><h2>Alíquotas ano a ano <small>transição de 2026 a 2033</small></h2>${table([["Ano",r=>`<b>${esc(r.ano)}</b>`],["CBS (União)",r=>esc(r.cbs)],["IBS (estados e municípios)",r=>esc(r.ibs)],["Tributos que saem",r=>esc(r.antigos)],["Fonte",r=>rfFonte(r.fonte,"abrir")]],D.aliquotas_anos)}
 <p class="small muted" style="margin:10px 0 0">A alíquota de referência é a base de cálculo do imposto; o valor que cada produto paga muda com as reduções abaixo. A da CBS de 2027 já foi fixada pelo Senado (aguarda promulgação); as demais ainda serão.</p></div>
 ${R?`<div class="panel mt"><h2>Quem paga menos <small>reduções, alíquota zero e devolução</small></h2>
  <div class="grid g2"><div><h3 style="margin:0">${esc(R.reducao_60.titulo)}</h3>${lista(R.reducao_60.itens)}</div>
  <div><h3 style="margin:0">${esc(R.reducao_30.titulo)}</h3><p class="small muted" style="margin:4px 0 0">${esc(R.reducao_30.texto)}</p>${lista(R.reducao_30.itens)}</div></div>
  <h3 style="margin:16px 0 6px">${esc(R.zero.titulo)}</h3>${table([["Quem ou o quê",r=>esc(r[0])],["Onde está na lei",r=>esc(r[1]),"c"]],R.zero.itens)}
  <h3 style="margin:16px 0 0">${esc(R.cashback.titulo)}</h3><p class="small" style="margin:4px 0 0">${esc(R.cashback.texto)}</p>${lista(R.cashback.itens)}
  <h3 style="margin:16px 0 0">${esc(R.simples.titulo)}</h3><p class="small" style="margin:4px 0 0">${esc(R.simples.texto)}</p>
  <p style="margin:10px 0 0">${rfFonte(R.fonte,"Lei Complementar 214/2025 (texto oficial)")}</p></div>`:""}
 ${S?`<div class="panel mt"><h2>Imposto Seletivo em 2027 <small>MP 1.399/2026</small></h2><p class="small muted" style="margin:0 0 10px">${esc(S.intro)}</p>
  ${table([["Produto ou serviço",r=>esc(r[0])],["Alíquota",r=>`<b>${esc(r[1])}</b>`]],S.itens)}
  ${lista(S.excecoes)}<p class="small muted" style="margin:10px 0 0">${esc(S.geral)}</p>
  <p style="margin:10px 0 0">${rfFonte(S.fonte,"Medida Provisória 1.399/2026 (texto oficial)")} · ${rfFonte(S.fonte_noticia,"Agência Câmara")}</p></div>`:""}`}
function rfCalendario(el,D){
 const hoje=new Date().toISOString().slice(0,10);
 el.innerHTML=`<div class="panel"><h2>Linha do tempo <small>2023 a 2033</small></h2><div class="imp-lista">${D.calendario.map(x=>{const passou=x.data<=hoje;return rfLinha(esc(x.titulo),esc(x.detalhe),x.fonte,`${rfData(x.data)}<br><small>${passou?"já valeu":"a vir"}</small>`)}).join("")}</div></div>
 <div class="panel mt"><h2>Documentos fiscais com IBS e CBS <small>cronograma da Receita Federal</small></h2>${table([["Data",r=>rfData(r.data),"c"],["O que acontece",r=>esc(r.tipo)],["Documentos",r=>esc(r.documentos)]],D.documentos_fiscais)}
 <p class="small muted" style="margin:10px 0 0">${esc(D.documentos_nota)} ${rfFonte(D.documentos_fonte,"Cronograma oficial")}</p></div>`}
function rfLeis(el,D){
 el.innerHTML=`<div class="panel"><h2>Leis e normas da reforma</h2><div class="imp-lista">${D.leis.map(x=>rfLinha(`${esc(x.sigla)} <small class="muted">· ${esc(x.nome)}</small>`,esc(x.o_que),x.url,`${rfData(x.data)}<br><small>${esc(x.tipo)}</small>`,"Abrir o texto oficial")).join("")}</div></div>`}
function rfObrigacoes(el,D){
 el.innerHTML=`<div class="panel"><h2>O que é obrigatório <small>por tipo de contribuinte</small></h2>${rfAviso(D)}<div class="imp-lista">${D.obrigacoes.map(x=>rfLinha(esc(x.titulo),esc(x.detalhe),x.fonte,esc(x.quem))).join("")}</div></div>`}
function rfImpostos(el,D){
 const destino=n=>D.tributos.find(t=>n.startsWith(t.chave));
 const grupos=(typeof IMP_GRUPOS==="undefined"?[]:IMP_GRUPOS).filter(g=>!/^Reforma/.test(g[0]));
 el.innerHTML=`<div class="panel"><h2>Novos tributos</h2>${table([["Tributo",r=>`<b>${esc(r.nome)}</b>`],["Quem cobra",r=>esc(r.quem)],["Alíquota",r=>esc(r.aliquota)],["Fonte",r=>rfFonte(r.fonte,"abrir")]],D.novos)}</div>
 ${grupos.map(([g,l])=>`<div class="panel mt"><h2>${esc(g)}</h2><div class="imp-lista">${l.map(([n,desc,aliq,lei,url])=>{const t=destino(n);return rfLinha(esc(n),`${esc(desc)}${t?`<br><b>E a reforma?</b> ${esc(t.destino)}${t.quando?` <small class="muted">(${esc(t.quando)})</small>`:""} ${rfFonte(t.fonte,"fonte")}`:""}`,url,esc(aliq),esc(lei||"Fonte"))}).join("")}</div></div>`).join("")}
 <p class="small muted" style="margin:12px 0 0">Alíquotas de 2026 conferidas em 29/10/2026 (a lista completa também está em Indicadores › Impostos no Brasil, com o ICMS de cada estado). A coluna "E a reforma?" resume o destino de cada tributo na reforma do consumo.</p>`}
// ===== Calculadora de impostos (18/12/2026): regras em GET /tributos/calculadora (app/calculadora_tributos.py, app/dados/calculadora_tributos.json, scripts/gera_calculadora_tributos.py).
// O cálculo é feito aqui no navegador, ano a ano (2026 a 2033): MEI, CPF (nanoempreendedor), CPF com CNPJ (PFAE, desde 2027), Simples (tabelas da LC 123 e da LC 214) e lucro presumido.
// Valor não fixado em lei = "a fixar" (fora do total, que fica marcado como incompleto). Com o servidor no ar, a CBS e o IBS podem ser conferidos na calculadora oficial da Receita.
let CT_D=null;
const ctDados=()=>CT_D||(CT_D=apiGet("/tributos/calculadora").catch(e=>{CT_D=null;throw e}));
const ctPct=v=>v==null?"a fixar":(Math.round(v*100)/100).toLocaleString("pt-BR",{maximumFractionDigits:2})+"%";
const ctR=v=>v==null?"a fixar":v.toLocaleString("pt-BR",{style:"currency",currency:"BRL",minimumFractionDigits:2,maximumFractionDigits:2});
const ctNum=s=>{s=String(s||"").replace(/[^\d,.-]/g,"");if(/,/.test(s))s=s.replace(/\./g,"").replace(",",".");else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,"");const v=parseFloat(s);return isFinite(v)?v:0};
const ctFmtIn=v=>v?v.toLocaleString("pt-BR",{maximumFractionDigits:2}):"";
function ctQuando(data){const hoje=new Date();hoje.setHours(0,0,0,0);const d=new Date(data+"T00:00:00");const dias=Math.round((d-hoje)/864e5);
 if(dias<=0)return{t:"já vale",cls:"ct-ja"};if(dias<45)return{t:`daqui ${dias} ${dias===1?"dia":"dias"}`,cls:"ct-logo"};
 const meses=Math.round(dias/30.44);if(meses<12)return{t:`daqui ${meses} ${meses===1?"mês":"meses"}`,cls:"ct-logo"};
 const anos=Math.round(dias/365.25);return{t:`daqui ${anos} ${anos===1?"ano":"anos"}`,cls:"ct-dep"}}
const ctAno=(D,a)=>String(Math.min(Math.max(+a,+D.anos[0]),+D.anos[D.anos.length-1]));
function ctMeiLim(D,a,at){if(at&&at.mei==="caminhoneiro")return D.mei_caminhoneiro;const k=Object.keys(D.mei).filter(x=>+x<=+a).sort().pop();return D.mei[k]}
const ctIR=(D,base,rend)=>{const T=D.ir_mensal;let ir=0;for(const[ate,al,ded]of T.faixas){if(ate==null||base<=ate){ir=Math.max(0,base*al/100-ded);break}}
 const R=T.reducao;let red=0;if(rend<=R.ate)red=Math.min(ir,R.max);else if(rend<=R.faixa_ate)red=Math.max(0,Math.min(ir,R.a-R.b*rend));return Math.max(0,ir-red)};
// CBS e IBS no regime regular (pessoa física com CNPJ e lucro presumido)
function ctCbsIbs(D,a,at,fat,compras,L,av){const C=D.cbs_ibs[a],red=(at.red_cbs||0)/100,base=Math.max(0,fat-compras);
 const rot=red?` (alíquota ${at.red_cbs}% menor para esta atividade)`:"";
 if(C.teste){L.push({n:"CBS (teste)",p:0,v:0,nota:`${C.cbs}% destacado na nota, não recolhido em 2026`});L.push({n:"IBS (teste)",p:0,v:0,nota:`${C.ibs}% destacado na nota, não recolhido em 2026`});return}
 const cbs=C.cbs==null?null:C.cbs*(1-red),ibs=C.ibs==null?null:C.ibs*(1-red);
 L.push({n:"CBS (federal, no lugar de PIS e Cofins)",p:cbs==null?null:cbs*base/fat,v:cbs==null?null:cbs/100*base,nota:cbs==null?"alíquota ainda não fixada pelo Senado":`${ctPct(cbs)} sobre o faturamento menos o crédito das compras${rot}`});
 L.push({n:C.ibs_fracao?`IBS (estados e municípios, ${C.ibs_fracao}% do valor cheio)`:"IBS (estados e municípios)",p:ibs==null?null:ibs*base/fat,v:ibs==null?null:ibs/100*base,nota:ibs==null?"alíquota de referência ainda não fixada pelo Senado":`${ctPct(ibs)} sobre o faturamento menos o crédito das compras${rot}`});
 if(cbs==null||ibs==null)av.push("A CBS ou o IBS deste ano ainda não foram fixados: o total está incompleto.")}
function ctLocal(D,a,at,fat,compras,inp,L,dentroDAS){const fr=(D.icms_iss_fracao[a]??100)/100;if(!fr)return;
 const sufixo=fr<1?` (${Math.round(fr*100)}% do valor cheio na transição)`:"";
 if(at.local==="icms"){const al=inp.icms;L.push({n:"ICMS (estadual)",p:al*fr*Math.max(0,fat-compras)/fat,v:al/100*fr*Math.max(0,fat-compras),nota:`${ctPct(al)} sobre o faturamento menos o crédito das compras${sufixo} · estimativa`})}
 else{L.push({n:"ISS (municipal)",p:inp.iss*fr,v:inp.iss/100*fr*fat,nota:`${ctPct(inp.iss)} do faturamento${sufixo}`})}}
// ---- busca por profissão (texto livre): ocupações do MEI (Anexo XI da Resolução CGSN 140), atividades da CNAE (IBGE) e profissões comuns ligadas a uma CNAE.
// Sem IA paga: o texto é normalizado (sem acento, sem "sou"/"trabalho com"), cada palavra procura palavras parecidas (costureira = costureiro) e ganha quem casa tudo.
let CT_O=null;
const ctMeiCod={c:"comercio",s:"servicos",a:"ambos",k:"caminhoneiro","":null};
const ctNormB=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim();
const CT_PARADA=new Set("sou eu um uma o a os as de da do das dos e em no na com para por meu minha trabalho trabalha trabalhar atuo vivo faco fazer sobre".split(" "));
const ctOcup=()=>CT_O||(CT_O=apiGet("/tributos/ocupacoes").then(B=>B&&B.__gz?pqDescomprime(B.__gz):B).then(B=>{
 B.L=B.itens.map((r,i)=>({i,n:r[0],c:r[1],a:r[2],m:r[3],f:r[4],t:ctNormB(r[0]+" "+(r[5]||"")).split(" ").filter(w=>w.length>1)}));return B}).catch(e=>{CT_O=null;throw e}));
function ctPrefixo(x,y){let i=0;while(i<x.length&&i<y.length&&x[i]===y[i])i++;return i}
const CT_SIN={revendedor:"comerciante",revendedora:"comerciante",vendedor:"comerciante",vendedora:"comerciante",lojista:"comerciante",dono:"proprietario",dona:"proprietario",pintora:"pintor",cabeleireira:"cabeleireiro",manicure:"manicure",pedreira:"pedreiro",motorista:"motorista",fabricante:"fabricacao",produtor:"producao",produtora:"producao"};
function ctCasa(q,w){if(w===q)return 3;if(w.startsWith(q))return 2.5;if(w.length>=4&&q.startsWith(w))return 2;if(q.length>=4&&w.length>=4&&ctPrefixo(q,w)>=Math.max(5,Math.min(q.length,w.length)-3))return 2;return 0}
function ctBuscar(B,txt){
 const qs=ctNormB(txt).split(" ").filter(w=>w.length>1&&!CT_PARADA.has(w)).map(w=>CT_SIN[w]||w);if(!qs.length)return[];
 const bonus={m:1,p:.8,c:0},R=[];
 for(const o of B.L){let tot=0,ok=0;
  for(const q of qs){let m=0;for(const w of o.t){const v=ctCasa(q,w);if(v>m)m=v}if(m){ok++;tot+=m}}
  if(ok===qs.length||(qs.length>2&&ok>=qs.length-1))R.push({o,s:(ok===qs.length?10:0)+tot+bonus[o.f]-o.n.length/120+(ctNormB(o.n).startsWith(qs[0])?.5:0)})}
 return R.sort((x,y)=>y.s-x.s).slice(0,8).map(x=>x.o)}
function ctCalcular(D,inp){
 let a=ctAno(D,inp.ano),at=D.atividades.find(x=>x.id===inp.ativ)||D.atividades[0];
 if(inp.ocup)at=Object.assign({},at,{mei:ctMeiCod[inp.ocup.m||""]||null,nome:inp.ocup.n});
 const fat=Math.max(0,inp.fat),compras=Math.min(fat,Math.max(0,inp.compras)),folha=Math.max(0,inp.folha);
 const L=[],av=[],lim=[];let erro=null,fora=false,pula=false;
 if(!fat)return{L,av:["Informe o faturamento médio do mês."],lim,total:0,pct:0,erro:"sem faturamento"};
 const ano12=fat*12,sm=inp.sm;
 if(inp.perfil==="mei"){
  if(!at.mei)erro="Esta atividade não pode ser MEI (profissão regulamentada ou atividade fora da lista do MEI).";
  const M=ctMeiLim(D,a,at),cam=at.mei==="caminhoneiro",pi=cam?D.mei_das.inss_caminhoneiro:D.mei_das.inss;
  L.push({n:"INSS (aposentadoria)",v:sm*pi/100,nota:`${pi}% do salário mínimo (${ctR(sm)})`});
  const meiIcms=at.mei==="comercio"||at.mei==="ambos"||cam,meiIss=(at.mei==="servicos"||at.mei==="ambos")&&!cam;
  if(meiIcms)L.push({n:"ICMS (estadual)",v:D.mei_das.icms,nota:"valor fixo"});
  if(meiIss)L.push({n:"ISS (municipal)",v:D.mei_das.iss,nota:"valor fixo"});
  L.forEach(x=>x.p=x.v/fat*100);
  lim.push({n:cam?"Limite do MEI caminhoneiro":"Limite do MEI no ano",v:M.limite,uso:ano12,fonte:M.fonte,nota:M.nota});
  if(ano12>M.limite)fora=true;
  if(ano12>M.limite*1.2)av.push(`Faturamento de ${ctR(ano12)} no ano passa mais de 20% do limite: deixa de ser MEI desde janeiro (desenquadramento retroativo) e paga como empresa do Simples.`);
  else if(ano12>M.limite)av.push(`Faturamento de ${ctR(ano12)} no ano passa o limite de ${ctR(M.limite)} em até 20%: paga a diferença no Simples e deixa de ser MEI no ano seguinte.`);
  av.push("Com empregado, o MEI paga também 3% do salário dele de INSS e 8% de FGTS (não estão na conta).");
 }else if(inp.perfil==="nano"||inp.perfil==="pfae"){
  const M=ctMeiLim(D,a,null),limNano=M.limite/2,renda=Math.max(0,fat-compras);
  if(ano12>D.simples.limite){pula=true;av.push(`Com ${ctR(ano12)} por ano (acima do limite do Simples, ${ctR(D.simples.limite)}), a atividade deixa de ser prática como pessoa física: é o momento de abrir empresa (pessoa jurídica). Os números abaixo valem só como comparação, e a escolha automática não usa este tipo.`)}
  const inss=inp.inssPlano==="11"?sm*D.inss_ci.simplificado/100:Math.min(fat,D.inss_ci.teto)*D.inss_ci.aliquota/100;
  L.push({n:"INSS (aposentadoria)",p:inss/fat*100,v:inss,nota:inp.inssPlano==="11"?`11% do salário mínimo (plano simplificado)`:`20% do que recebe, até o teto de ${ctR(D.inss_ci.teto)}`});
  const ir=ctIR(D,Math.max(0,renda-inss),renda);
  L.push({n:"Imposto de renda (carnê-leão)",p:ir/fat*100,v:ir,nota:`tabela mensal sobre ${ctR(renda)} (recebido menos despesas), já com a redução da Lei 15.270`});
  L.push({n:"ISS do autônomo",p:null,v:null,fixo:true,nota:"valor fixo por ano, definido pelo município: não entra no total"});
  if(+a>=2027)lim.push({n:"Limite do nanoempreendedor (sem CBS e IBS)",v:limNano,uso:ano12,fonte:D.pfae.fonte,nota:"Metade do limite do MEI no ano (LC 214, art. 26)."});
  if(inp.perfil==="pfae"){
   if(+a<2027)av.push("O CNPJ da pessoa física (\"CNPJ técnico\") só começa em 1º/1/2027. Em 2026 a pessoa física não paga CBS nem IBS.");
   else ctCbsIbs(D,a,at,fat,compras,L,av);
   if(+a>=2027&&ano12<limNano)av.push(`Com ${ctR(ano12)} no ano, abaixo de ${ctR(limNano)}, a pessoa pode ser nanoempreendedor: não paga CBS nem IBS e não precisa do CNPJ.`);
  }else if(+a>=2027&&ano12>=limNano){fora=true;av.push(`Com ${ctR(ano12)} no ano, passa de ${ctR(limNano)}: deixa de ser nanoempreendedor, vira contribuinte da CBS e do IBS e precisa do CNPJ da pessoa física (escolha "CPF com CNPJ").`)}
 }else if(inp.perfil==="simples"){
  const S=D.simples,rbt=ano12;let anexo=at.anexo;
  if(anexo==="V/III"){const fr=rbt?folha*12/rbt*100:0;anexo=fr>=S.fator_r?"III":"V";av.push(`Fator R: folha (com pró-labore) = ${ctPct(fr)} do faturamento → Anexo ${anexo} (${S.fator_r}% ou mais vai para o III, que é mais barato).`)}
  lim.push({n:"Limite do Simples Nacional",v:S.limite,uso:rbt,fonte:S.fonte});
  if(rbt>S.limite)erro=`Faturamento de ${ctR(rbt)} no ano passa o limite do Simples (${ctR(S.limite)}).`;
  const T=D.simples_anexos.anos[a][anexo];let f=T.aliquotas.findIndex(x=>rbt<=x.ate);if(f<0)f=5;
  const fx=T.aliquotas[f],ef=f===0?fx.aliquota:(rbt*fx.aliquota/100-fx.deduzir)/rbt*100,rep=Object.assign({},T.reparticao[f]);
  // teto do ISS dentro do DAS: o que passa vai, proporcionalmente, para os outros tributos (nota das tabelas III e IV)
  if(rep.ISS&&T.iss_max&&ef*rep.ISS/100>T.iss_max){const issPct=T.iss_max/ef*100,sobra=rep.ISS-issPct,outros=Object.keys(rep).filter(k=>k!=="ISS"),soma=outros.reduce((s,k)=>s+rep[k],0);outros.forEach(k=>rep[k]+=sobra*rep[k]/soma);rep.ISS=issPct}
  const nomes={IRPJ:"IRPJ (imposto de renda da empresa)",CSLL:"CSLL",COFINS:"Cofins","PIS/Pasep":"PIS",CPP:"INSS da empresa (CPP)",ICMS:"ICMS (estadual)",ISS:at.local==="icms"?"ICMS (no lugar do ISS)":"ISS (municipal)",IPI:"IPI",CBS:"CBS (federal, no lugar de PIS e Cofins)",IBS:"IBS (estados e municípios)"};
  for(const[k,pc]of Object.entries(rep)){if(!pc)continue;const p=ef*pc/100;L.push({n:nomes[k]||k,p,v:p/100*fat,nota:`${ctPct(pc)} do DAS`,das:true})}
  av.push(`Anexo ${anexo}, ${f+1}ª faixa: alíquota nominal ${ctPct(fx.aliquota)}${fx.deduzir?`, menos ${ctR(fx.deduzir)} por ano`:""} → alíquota efetiva de ${ctPct(ef)} (faturamento dos últimos 12 meses estimado em ${ctR(rbt)}).`);
  if(f===5||rbt>S.sublimite){ctLocal(D,a,at,fat,compras,inp,L);av.push(`Acima de ${ctR(S.sublimite)} por ano, o ICMS e o ISS saem do DAS e são pagos pelas regras normais (estimativa).`)}
  if(anexo==="IV"){const v=folha*(D.presumido.folha.inss+D.presumido.folha.rat)/100;L.push({n:"INSS da empresa (fora do DAS)",p:v/fat*100,v,nota:`${D.presumido.folha.inss}% + RAT ${D.presumido.folha.rat}% sobre a folha de ${ctR(folha)}`});if(!folha)av.push("No Anexo IV o INSS da empresa é pago à parte sobre a folha: informe a folha para incluir.")}
 }else if(inp.perfil==="presumido"){ // lucro presumido
  const P=D.presumido,ac=P.acrescimo.filter(x=>x.desde<=`${a}-12-31`).pop(),exc=Math.max(0,fat-(ac?ac.acima_ano/12:Infinity));
  const bIR=fat*at.irpj/100+(ac?exc*at.irpj/100*ac.pct/100:0),bCS=fat*at.csll/100+(ac?exc*at.csll/100*ac.pct/100:0);
  const irpj=bIR*P.irpj/100+Math.max(0,bIR-P.adicional_acima_mes)*P.irpj_adicional/100,csll=bCS*P.csll/100;
  L.push({n:"IRPJ (imposto de renda da empresa)",p:irpj/fat*100,v:irpj,nota:`15% sobre o lucro presumido de ${ctPct(at.irpj)} do faturamento${bIR>P.adicional_acima_mes?", mais 10% do que passa de R$ 20 mil por mês":""}`});
  L.push({n:"CSLL",p:csll/fat*100,v:csll,nota:`9% sobre ${ctPct(at.csll)} do faturamento`});
  if(ac&&exc>0)av.push(`${ac.texto} Aqui entra sobre ${ctR(exc)} por mês.`);
  if(+a<2027){L.push({n:"PIS",p:P.pis,v:fat*P.pis/100,nota:"cumulativo"});L.push({n:"Cofins",p:P.cofins,v:fat*P.cofins/100,nota:"cumulativo"})}
  ctCbsIbs(D,a,at,fat,compras,L,av);ctLocal(D,a,at,fat,compras,inp,L);
  const F=P.folha,enc=F.inss+F.rat+F.terceiros;L.push({n:"Encargos da folha (INSS, RAT e terceiros)",p:folha*enc/100/fat*100,v:folha*enc/100,nota:`${ctPct(enc)} sobre a folha de ${ctR(folha)}`});
  if(!folha)av.push("Informe a folha de pagamento para incluir os encargos da empresa.");
  lim.push({n:"Limite do lucro presumido",v:P.limite,uso:ano12,fonte:P.fontes.limite});
  if(ano12>P.limite)erro=`Faturamento de ${ctR(ano12)} no ano passa o limite do lucro presumido (${ctR(P.limite)}): fica obrigado ao lucro real (escolha "Empresa no lucro real").`;
 }else if(inp.perfil==="real"){ // lucro real: IRPJ e CSLL sobre o lucro informado; PIS/Cofins não cumulativos (até 2026) ou CBS/IBS, tudo com crédito das compras
  const P=D.presumido,Rl=D.real,marg=Number(inp.margem)||0,lucro=Math.max(0,fat*marg/100),temLucro=marg!==0;
  const obrig=ano12>P.limite;
  if(+a<2027){const base=Math.max(0,fat-compras);
   L.push({n:"PIS (não cumulativo)",p:Rl.pis*base/fat,v:base*Rl.pis/100,nota:`${ctPct(Rl.pis)} sobre o faturamento menos o crédito das compras`});
   L.push({n:"Cofins (não cumulativa)",p:Rl.cofins*base/fat,v:base*Rl.cofins/100,nota:`${ctPct(Rl.cofins)} sobre o faturamento menos o crédito das compras`})}
  ctCbsIbs(D,a,at,fat,compras,L,av);ctLocal(D,a,at,fat,compras,inp,L);
  if(temLucro){const irpj=lucro*P.irpj/100+Math.max(0,lucro-P.adicional_acima_mes)*P.irpj_adicional/100,csll=lucro*P.csll/100;
   L.push({n:"IRPJ (imposto de renda da empresa)",p:irpj/fat*100,v:irpj,nota:`15% sobre o lucro de ${ctR(lucro)}${lucro>P.adicional_acima_mes?", mais 10% do que passa de R$ 20 mil por mês":""}`});
   L.push({n:"CSLL",p:csll/fat*100,v:csll,nota:`9% sobre o lucro de ${ctR(lucro)}`});
   if(marg<0)av.push("Com prejuízo no mês, o IRPJ e a CSLL do mês ficam zerados (o prejuízo pode ser compensado em lucros futuros, com limite de 30% do lucro de cada ano).")}
  else{L.push({n:"IRPJ (imposto de renda da empresa)",p:null,v:null,rot:"informe o lucro",nota:"depende do lucro da empresa: preencha o campo \"Lucro da empresa\""});L.push({n:"CSLL",p:null,v:null,rot:"informe o lucro",nota:"depende do lucro da empresa"})}
  const F=P.folha,enc=F.inss+F.rat+F.terceiros;L.push({n:"Encargos da folha (INSS, RAT e terceiros)",p:folha*enc/100/fat*100,v:folha*enc/100,nota:`${ctPct(enc)} sobre a folha de ${ctR(folha)}`});
  if(!folha)av.push("Informe a folha de pagamento (em Ajustar detalhes) para incluir os encargos da empresa.");
  if(!compras)av.push("Informe as compras do mês (em Ajustar detalhes): é delas que vem o crédito de PIS, Cofins, CBS, IBS e ICMS. Sem compras, o imposto sobre o faturamento sai cheio.");
  av.push("Só entra no crédito o que a lei permite (insumos, mercadoria para revenda, energia, aluguel, frete…); nem toda despesa dá crédito. "+(obrig?"Acima de R$ 78 milhões por ano o lucro real é obrigatório.":"Abaixo de R$ 78 milhões por ano é opcional, salvo bancos, seguradoras e outras atividades que a lei obriga."));
  lim.push({n:"Limite para optar pelo lucro presumido",v:P.limite,uso:ano12,fonte:P.fontes.limite,nota:"Acima disso, o lucro real é obrigatório."});
  pula=!temLucro&&!obrig}
 if(at.nota)av.push(at.nota);
 const conta=L.filter(x=>x.v!=null),total=conta.reduce((s,x)=>s+x.v,0);
 return{L,av,lim,total,pct:total/fat*100,erro,fora,pula,incompleto:L.some(x=>x.v==null&&!x.fixo),ano:a,ativ:at}}
const CT_PERFIS_TXT={nano:"CPF",pfae:"CPF com CNPJ",mei:"MEI",simples:"Simples",presumido:"Lucro presumido",real:"Lucro real"};
function ctLinhaTempo(D){const hoje=new Date().toISOString().slice(0,10);
 return`<div class="panel mt"><h2>O que muda e quando</h2><div class="ct-tl">${D.linha.map(x=>{const q=ctQuando(x.data);return`<div class="ct-tl-i ${x.data<=hoje?"ct-passou":""}"><span class="ct-tag ${q.cls}">${q.t}</span><b>${rfData(x.data)}</b><span>${esc(x.titulo)} ${rfFonte(x.fonte,"fonte")}</span></div>`}).join("")}</div>
 <h3 style="margin:16px 0 6px">Ainda sem data oficial</h3><div class="imp-lista">${D.sem_data.map(x=>rfLinha(esc(x.titulo),esc(x.texto),x.fonte,`<span class="ct-tag ct-sem">sem data</span>`)).join("")}</div></div>`}
function rfCalculadora(el,D){
 const anoHoje=new Date().getFullYear(),anoPad=String(Math.max(+D.ano_padrao,anoHoje));
 let st={auto:true,perfil:"simples",ativ:"construcao_mat",fat:55000,compras:0,folha:0,ano:ctAno(D,anoPad),uf:"SP",iss:5,icms:ICMS_UF.SP[0],sm:D.salario_minimo["2026"].valor,inssPlano:"20",margem:0};
 try{const s=JSON.parse(localStorage.getItem("ct_st")||"null");if(s&&D.atividades.some(a=>a.id===s.ativ))st=Object.assign(st,s,{ocup:s.ocup&&D.atividades.some(a=>a.id===s.ocup.a)?s.ocup:null,ano:ctAno(D,Math.max(+s.ano||0,+anoPad))})}catch(_){}
 const opt=(v,t,sel)=>`<option value="${esc(v)}"${String(v)===String(sel)?" selected":""}>${esc(t)}</option>`;
 const anoOpt=D.anos.filter(a=>+a>=anoHoje).map(a=>{const q=ctQuando(a+"-01-01");return opt(a,`${a}${+a===anoHoje?" (este ano)":` · entra ${q.t}`}`,st.ano)}).join("");
 el.innerHTML=`<div class="panel"><h2>Calculadora de impostos <small>quanto sai por mês, imposto por imposto</small></h2>
 <p class="small muted" style="margin:0 0 12px">${esc(D.aviso)}</p>
 <div class="ct-form ct-top">
  <div class="ct-f ct-f2 ct-busca"><span>Escreva a sua profissão ou o que a empresa faz</span>
   <input id="ctBusca" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="ctSug" placeholder="ex.: costureira, pedreiro, engenheiro civil, lava rápido, food truck…" value="">
   <ul id="ctSug" class="ct-sug" role="listbox" hidden></ul><div id="ctOcup" class="ct-ocup" aria-live="polite"></div></div>
  <label class="ct-f"><span>Faturamento médio por mês (R$)</span><input id="ctFat" inputmode="decimal" value="${ctFmtIn(st.fat)}" placeholder="ex.: 55.000"></label>
  <label class="ct-f" data-ctso="presumido real"><span>Lucro da empresa (% do faturamento)</span><input id="ctMarg" inputmode="decimal" value="${st.margem?String(st.margem).replace(".",","):""}" placeholder="ex.: 8"><em>o que sobra depois de todos os custos; no lucro real o imposto de renda depende dele (no presumido só serve para comparar)</em></label>
 </div>
 <div id="ctAuto" class="small ct-auto" aria-live="polite"></div>
 <details class="ct-adv" id="ctAdv"><summary>Ajustar detalhes <small class="muted">(tipo de empresa, ano, estado, compras, folha…)</small></summary>
 <div class="ct-perfis" role="radiogroup" aria-label="Tipo de contribuinte">${D.perfis.map(p=>`<button type="button" class="ct-pf${p.id===st.perfil?" on":""}" data-ctpf="${p.id}" role="radio" aria-checked="${p.id===st.perfil}"><b>${esc(p.nome)}</b><small>${esc(p.curto)}${p.desde?` · desde ${rfData(p.desde)}`:""}</small></button>`).join("")}</div>
 <p class="small" id="ctPfTxt" style="margin:10px 0 14px"></p>
 <div class="ct-form">
  <label class="ct-f ct-f2"><span>Ramo de atividade <small class="muted">(muda sozinho quando você escolhe a profissão; ou escolha aqui)</small></span><select id="ctAtiv" data-titulo="Atividade">${D.atividades.map(a=>opt(a.id,a.nome,st.ativ)).join("")}</select></label>
  <label class="ct-f"><span>Ano das regras</span><select id="ctAno" data-titulo="Ano">${anoOpt}</select></label>
  <label class="ct-f"><span>Compras e despesas do mês (R$)</span><input id="ctCompras" inputmode="decimal" value="${ctFmtIn(st.compras)}" placeholder="0"><em>dão crédito de ICMS, CBS e IBS; para o CPF, livro-caixa</em></label>
  <label class="ct-f" data-ctso="simples presumido real"><span>Folha de pagamento por mês (R$)</span><input id="ctFolha" inputmode="decimal" value="${ctFmtIn(st.folha)}" placeholder="0"><em>salários e pró-labore</em></label>
  <label class="ct-f" data-ctso="simples presumido real"><span>Estado (ICMS)</span><select id="ctUF" data-titulo="Estado">${UFS.slice().sort((x,y)=>x.nome.localeCompare(y.nome)).map(u=>opt(u.uf,`${u.nome} · ${ctPct(ICMS_UF[u.uf][0])}`,st.uf)).join("")}</select></label>
  <label class="ct-f" data-ctso="simples presumido real"><span>Alíquota do ICMS (%)</span><input id="ctIcms" inputmode="decimal" value="${ctFmtIn(st.icms)}"><em>a do estado já vem preenchida</em></label>
  <label class="ct-f" data-ctso="simples presumido real"><span>ISS do município (%)</span><input id="ctIss" inputmode="decimal" value="${ctFmtIn(st.iss)}"><em>de 2% a 5%; confira a sua cidade</em></label>
  <label class="ct-f" data-ctso="nano pfae"><span>INSS do autônomo</span><select id="ctInss" data-titulo="INSS">${opt("20","20% do que recebe (até o teto)",st.inssPlano)}${opt("11","11% do salário mínimo (plano simplificado)",st.inssPlano)}</select></label>
  <label class="ct-f" data-ctso="mei nano pfae"><span>Salário mínimo (R$)</span><input id="ctSm" inputmode="decimal" value="${ctFmtIn(st.sm)}"><em>2027 ainda sem decreto: troque quando sair</em></label>
 </div></details></div>
 <div id="ctRes" data-nocount></div><div id="ctComp" data-nocount></div>${ctLinhaTempo(D)}
 <div class="panel mt"><h2>De onde vêm as regras</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.7">
  <li>Simples Nacional: tabelas oficiais de 2026 (LC 123) e de 2027 a 2033 (Anexos XVIII a XXII da LC 214, que já trazem a CBS e o IBS dentro do DAS) ${rfFonte(D.simples_anexos.fontes["2027+"],"LC 214")} · ${rfFonte(D.simples_anexos.fontes["2026"],"LC 123")}</li>
  <li>MEI: ${esc(D.mei_das.texto)} ${rfFonte(D.mei_das.fonte,"Receita")} · limites ${rfFonte(D.mei["2027"].fonte,"LC 238/2026")}</li>
  <li>${esc(D.ir_mensal.reducao.texto)} ${rfFonte(D.ir_mensal.fonte,"Tabela da Receita")} · ${esc(D.ir_mensal.nota)}</li>
  <li>${esc(D.inss_ci.texto)} ${rfFonte(D.inss_ci.fonte,"INSS")}</li>
  <li>${esc(D.real.texto)} ${rfFonte(D.real.fontes.pis,"Lei 10.637 (PIS)")} · ${rfFonte(D.real.fontes.cofins,"Lei 10.833 (Cofins)")}</li>
  <li>${esc(D.presumido.folha.texto)} Presunção do lucro ${rfFonte(D.presumido.fontes.presuncao,"Lei 9.249")} · ${esc(D.presumido.acrescimo[1].texto)} ${rfFonte(D.presumido.acrescimo[1].fonte,"LC 239")}</li>
  <li>CBS e IBS: ${esc(D.cbs_ibs["2027"].texto)} ${rfFonte(D.cbs_ibs["2027"].fonte,"Senado")}</li>
  <li>${esc(D.receita_calculadora.texto)} ${rfFonte(D.receita_calculadora.regime_regular,"Código da Receita no GitHub")}</li></ul></div>`;
 const $c=id=>el.querySelector("#"+id);
 const ler=()=>{st.ativ=$c("ctAtiv").value;st.ano=$c("ctAno").value;st.fat=ctNum($c("ctFat").value);st.compras=ctNum($c("ctCompras").value);st.folha=ctNum($c("ctFolha").value);st.margem=ctNum($c("ctMarg").value);
  st.icms=ctNum($c("ctIcms").value);st.iss=Math.min(5,Math.max(0,ctNum($c("ctIss").value)));st.sm=ctNum($c("ctSm").value)||D.salario_minimo["2026"].valor;st.inssPlano=$c("ctInss").value;
  try{localStorage.setItem("ct_st",JSON.stringify(st))}catch(_){}};
 const pinta=()=>{
  el.querySelectorAll("[data-ctpf]").forEach(b=>{const on=b.dataset.ctpf===st.perfil;b.classList.toggle("on",on);b.setAttribute("aria-checked",on)});
  el.querySelectorAll("[data-ctso]").forEach(f=>f.style.display=f.dataset.ctso.split(" ").includes(st.perfil)?"":"none");
  const pf=D.perfis.find(p=>p.id===st.perfil);$c("ctPfTxt").innerHTML=`${esc(pf.texto)} ${rfFonte(pf.fonte,"fonte")}`;
  const pronto=!!(st.ocup||st.ramoManual);
  if(st.auto&&pronto){ // enquadramento automático: o de menor imposto entre os possíveis (fora do limite ou não permitido sai)
   const poss=D.perfis.map(p=>({p,R:ctCalcular(D,Object.assign({},st,{perfil:p.id}))})).filter(x=>!x.R.erro&&!x.R.fora&&!x.R.pula&&!(x.p.id==="pfae"&&+x.R.ano<2027));
   poss.sort((a,b)=>(a.R.incompleto-b.R.incompleto)||(a.R.total-b.R.total));
   if(poss.length)st.perfil=poss[0].p.id}
  el.querySelectorAll("[data-ctpf]").forEach(b=>{const on=b.dataset.ctpf===st.perfil;b.classList.toggle("on",on);b.setAttribute("aria-checked",on)});
  el.querySelectorAll("[data-ctso]").forEach(f=>f.style.display=f.dataset.ctso.split(" ").includes(st.perfil)?"":"none");
  const pf2=D.perfis.find(p=>p.id===st.perfil);$c("ctPfTxt").innerHTML=`${esc(pf2.texto)} ${rfFonte(pf2.fonte,"fonte")}`;
  $c("ctAuto").innerHTML=!pronto?"":st.auto?`Enquadramento escolhido sozinho: <b>${esc(pf2.nome)}</b>, o de menor imposto entre os possíveis para este faturamento. Quer outro? Abra "Ajustar detalhes".`:`Você escolheu <b>${esc(pf2.nome)}</b>. <a href="#" id="ctAutoOn">Voltar ao automático</a>`;
  const aOn=$c("ctAutoOn");if(aOn)aOn.onclick=e=>{e.preventDefault();st.auto=true;pinta()};
  if(!pronto){$c("ctRes").innerHTML=`<div class="panel mt"><p class="muted" style="margin:0">Escreva acima a sua profissão (ex.: "motorista de Uber", "costureira", "pedreiro") e quanto você ganha por mês. O resto é preenchido sozinho.</p></div>`;$c("ctComp").innerHTML="";return}
  const R=ctCalcular(D,st),q=ctQuando(R.ano+"-01-01"),futuro=+R.ano>anoHoje;
  const linhas=R.L.map(x=>`<tr><td><b>${esc(x.n)}</b><br><small class="muted">${esc(x.nota||"")}</small></td><td class="r">${x.p==null?(x.fixo?"—":(x.rot||"a fixar")):ctPct(x.p)}</td><td class="r"><b>${x.v==null?(x.fixo?"—":(x.rot||"a fixar")):ctR(x.v)}</b></td></tr>`).join("");
  const barras=R.L.filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  $c("ctRes").innerHTML=`<div class="panel mt"><h2>Resultado <small>${esc(CT_PERFIS_TXT[st.perfil])} · ${esc(R.ativ.nome)} · regras de ${R.ano}${futuro?` <span class="ct-tag ${q.cls}">entram ${q.t}</span>`:""}</small></h2>
   ${R.erro?`<div class="rbanner" style="margin:0 0 12px">${esc(R.erro)}</div>`:""}
   <div class="kpis ct-kpis"><div class="kpi"><span>Impostos por mês</span><strong data-nocount>${ctR(R.total)}</strong><em>${R.incompleto?"total incompleto: há tributo a fixar":"soma de todos"}</em></div>
   <div class="kpi"><span>Peso sobre o faturamento</span><strong data-nocount>${ctPct(R.pct)}</strong><em>de ${ctR(st.fat)} por mês</em></div>
   <div class="kpi"><span>Por ano</span><strong data-nocount>${ctR(R.total*12)}</strong><em>mantendo a média do mês</em></div></div>
   ${barras.length?`<div class="ct-barra" aria-hidden="true">${barras.map((x,i)=>`<span style="flex:${x.v};background:var(--p${(i%6)+1})" title="${esc(x.n)}: ${ctR(x.v)}"></span>`).join("")}</div>`:""}
   <div class="tw"><table class="ct-tab"><thead><tr><th>Imposto</th><th class="r">% do faturamento</th><th class="r">Por mês</th></tr></thead><tbody>${linhas}</tbody>
   <tfoot><tr><td><b>Total</b>${R.incompleto?`<br><small class="muted">sem os tributos "a fixar"</small>`:""}</td><td class="r"><b>${ctPct(R.pct)}</b></td><td class="r"><b>${ctR(R.total)}</b></td></tr></tfoot></table></div>
   ${R.lim.length?`<div class="ct-lims">${R.lim.map(l=>{const pc=Math.min(100,l.uso/l.v*100);return`<div class="ct-lim"><div><b>${esc(l.n)}</b>: ${ctR(l.v)} por ano ${rfFonte(l.fonte,"fonte")}${l.nota?`<br><small class="muted">${esc(l.nota)}</small>`:""}</div><div class="ct-lim-b"><span style="width:${pc}%;background:${l.uso>l.v?"#D9534F":"var(--blue)"}"></span></div><small class="muted">${l.uso>l.v?`passou ${ctR(l.uso-l.v)}`:`usa ${ctPct(l.uso/l.v*100)} · faltam ${ctR(l.v-l.uso)} no ano`}</small></div>`}).join("")}</div>`:""}
   ${R.av.length?`<ul class="small ct-av">${R.av.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
   ${API.on&&!API.snap&&(st.perfil==="pfae"||st.perfil==="presumido"||st.perfil==="real")&&R.ano==="2027"?`<div class="ct-rf"><button type="button" class="btn" id="ctRfBtn">Conferir a CBS e o IBS na calculadora oficial da Receita</button><div id="ctRfOut" class="small"></div></div>`:""}</div>`;
  // comparação entre os tipos possíveis
  const comp=D.perfis.map(p=>({p,R:ctCalcular(D,Object.assign({},st,{perfil:p.id}))})).filter(x=>!x.R.erro&&!x.R.fora&&!x.R.pula&&!(x.p.id==="pfae"&&+R.ano<2027));
  $c("ctComp").innerHTML=comp.length>1?`<div class="panel mt"><h2>Comparando os tipos <small>mesmo faturamento e atividade, regras de ${R.ano}</small></h2>
   ${table([["Tipo",r=>`<a href="#" data-ctpf="${r.p.id}">${esc(r.p.nome)}</a>${r.p.id===st.perfil?" <small class='muted'>(o escolhido)</small>":""}`],["Por mês",r=>`<b>${ctR(r.R.total)}</b>${r.R.incompleto?"*":""}`,"r"],["% do faturamento",r=>ctPct(r.R.pct),"r"]],comp.sort((a,b)=>a.R.total-b.R.total))}
   <p class="small muted" style="margin:8px 0 0">O lucro real só entra na comparação quando você informa o lucro (ou quando é obrigatório). Só aparecem os tipos possíveis para este faturamento e esta atividade (fora do limite do MEI ou do nanoempreendedor, eles saem da lista). * Total incompleto (há tributo ainda a fixar). Mudar de tipo tem outros custos e regras (contador, obrigações, limite de empregados).</p></div>`:"";
  const rb=$c("ctRfBtn");if(rb)rb.onclick=()=>ctReceita(D,st,R,$c("ctRfOut"));
 };
 el.addEventListener("click",ev=>{const b=ev.target.closest("[data-ctpf]");if(!b)return;ev.preventDefault();st.perfil=b.dataset.ctpf;st.auto=false;try{localStorage.setItem("ct_st",JSON.stringify(st))}catch(_){}pinta();if(b.tagName==="A")$c("ctRes").scrollIntoView({behavior:"smooth",block:"start"})});
 el.addEventListener("input",ev=>{if(ev.target.id==="ctBusca")return;if(ev.target.matches("input")){ler();pinta()}});
 el.addEventListener("change",ev=>{if(ev.target.id==="ctUF"){$c("ctIcms").value=ctFmtIn(ICMS_UF[ev.target.value][0])}if(ev.target.id==="ctBusca")return;if(ev.target.id==="ctAtiv"){st.ramoManual=true;if(st.ocup){st.ocup=null;ocupPinta()}}if(ev.target.matches("select,input")){ler();pinta()}});
 // busca por profissão
 const sug=$c("ctSug"),busca=$c("ctBusca");let achados=[],ativo=-1,B=null;
 const rotMei=m=>({c:"MEI: comércio",s:"MEI: serviço",a:"MEI: comércio e serviço",k:"MEI caminhoneiro"}[m]||"");
 const fonteTxt={m:"ocupação permitida ao MEI",c:"atividade da tabela CNAE",p:"profissão"};
 function ocupPinta(){const o=st.ocup,box=$c("ctOcup");
  if(!o){box.innerHTML="";return}
  const at=D.atividades.find(x=>x.id===o.a);
  box.innerHTML=`<div class="ct-chip"><div><b>${esc(o.n)}</b><br><small class="muted">CNAE ${esc(o.c.replace(/^(\d{4})(\d)(\d{2})$/,"$1-$2/$3"))} · calculado como <b>${esc(at?at.nome:o.a)}</b> · ${o.m?esc(rotMei(o.m)):"não pode ser MEI"}</small></div><button type="button" class="btn" id="ctOcupX" aria-label="Tirar a profissão escolhida">trocar</button></div>
   <small class="muted">${o.m?"A tabela do MEI (Receita) lista esta ocupação.":"Esta atividade não está entre as ocupações permitidas ao MEI."} O enquadramento no anexo do Simples é uma aproximação pelo CNAE; confirme com o contador.</small>`;
  $c("ctOcupX").onclick=()=>{st.ocup=null;busca.value="";ocupPinta();ler();pinta();busca.focus()}}
 const fecha=()=>{sug.hidden=true;busca.setAttribute("aria-expanded","false");ativo=-1};
 const escolhe=i=>{const o=achados[i];if(!o)return;st.ocup={n:o.n,c:o.c,a:o.a,m:o.m,f:o.f};$c("ctAtiv").value=o.a;busca.value="";fecha();ocupPinta();ler();pinta()};
 const mostra=()=>{if(!achados.length){sug.innerHTML=busca.value.trim()?`<li class="ct-sug-vazio">Não achei. Tente outra palavra (ex.: "pintor", "salão", "mecânico") ou escolha o ramo na lista abaixo.</li>`:"";sug.hidden=!busca.value.trim();return}
  sug.innerHTML=achados.map((o,i)=>`<li role="option" data-i="${i}" class="${i===ativo?"on":""}"><b>${esc(o.n)}</b><small>${esc(fonteTxt[o.f])}${o.m?" · "+esc(rotMei(o.m)):""} · CNAE ${esc(o.c.replace(/^(\d{4})(\d)(\d{2})$/,"$1-$2/$3"))}</small></li>`).join("");
  sug.hidden=false;busca.setAttribute("aria-expanded","true")};
 busca.addEventListener("input",async()=>{try{B=B||await ctOcup()}catch(e){sug.innerHTML=`<li class="ct-sug-vazio">A lista de profissões não carregou. Escolha o ramo na lista abaixo.</li>`;sug.hidden=false;return}
  achados=ctBuscar(B,busca.value);ativo=-1;mostra()});
 busca.addEventListener("keydown",ev=>{if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){if(!achados.length)return;ev.preventDefault();ativo=(ativo+(ev.key==="ArrowDown"?1:-1)+achados.length)%achados.length;mostra()}
  else if(ev.key==="Enter"){ev.preventDefault();escolhe(ativo>=0?ativo:0)}else if(ev.key==="Escape")fecha()});
 sug.addEventListener("mousedown",ev=>{const li=ev.target.closest("[data-i]");if(li){ev.preventDefault();escolhe(+li.dataset.i)}});
 busca.addEventListener("blur",()=>setTimeout(fecha,120));
 ocupPinta();pinta()}
async function ctReceita(D,st,R,out){
 const C=D.cbs_ibs[R.ano],red=(R.ativ.red_cbs||0)/100,base=Math.max(0,st.fat-Math.min(st.fat,st.compras));
 out.innerHTML="Consultando a calculadora da Receita…";
 const corpo={id:"0".repeat(32-String(Date.now()).length)+Date.now(),versao:"1.0.0",dhFatoGerador:`${R.ano}-03-10T10:00:00-03:00`,municipio:3550308,uf:"SP",
  itens:[{numero:1,nbs:"122011200",cst:"000",cClassTrib:"000001",baseCalculo:Math.round(base*100)/100,
   aliquotasNominais:{cbs:Math.round(C.cbs*(1-red)*10000)/10000,ibsEstadual:Math.round(C.ibs/2*(1-red)*10000)/10000,ibsMunicipal:Math.round(C.ibs/2*(1-red)*10000)/10000}}]};
 try{const r=await fetch(API.base+"/tributos/receita/regime-geral",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(corpo)});
  const j=await r.json();if(!r.ok)throw new Error(j.detail||r.status);const o=(((j.resposta||{}).objetos||[])[0]||{}).tribCalc;const g=o&&o.IBSCBS&&o.IBSCBS.gIBSCBS;
  if(!g)throw new Error((j.resposta&&j.resposta.detail)||"resposta sem cálculo");
  out.innerHTML=`<p style="margin:8px 0 0">A calculadora oficial calculou, sobre ${ctR(+g.vBC)}: <b>CBS ${ctR(+g.gCBS.vCBS)}</b> (${esc(g.gCBS.pCBS)}%) e <b>IBS ${ctR(+g.vIBS)}</b>. <span class="muted">Base de testes da Receita (${esc(j.fonte)}), com as alíquotas desta simulação.</span></p>`}
 catch(e){out.innerHTML=`<p style="margin:8px 0 0" class="muted">Não foi possível consultar a Receita agora (${esc(String(e.message||e))}).</p>`}}
P.reforma=(aba)=>{aba=RF_ABAS.some(a=>a[0]===aba)?aba:"visao";
 return{html:`<div class="ph"><div><h1>Reforma tributária</h1><p>O que muda nos impostos, quanto você vai pagar e quando cada mudança começa.</p></div></div><div class="tabs" id="rfTabs" style="margin-top:0">${RF_ABAS.map(a=>`<a class="tabl ${a[0]===aba?"on":""}" href="#/reforma/${a[0]}">${a[1]}</a>`).join("")}</div><div id="rfV">${API.on?rload():RF_SEM_API}</div>`,
  mount(){if(!API.on)return;(aba==="calculadora"?ctDados():rfDados()).then(D=>{const v=$("#rfV");if(!v)return;({calculadora:rfCalculadora,visao:rfVisao,aliquotas:rfAliquotas,calendario:rfCalendario,leis:rfLeis,obrigacoes:rfObrigacoes,impostos:rfImpostos})[aba](v,D);if(typeof pilulas==="function")pilulas()}).catch(e=>{const v=$("#rfV");if(v)v.innerHTML=e.status===404?RF_VAZIO:rerro(e)})}}};
// ===== Multas e penalidades (16/12/2026): multas que agências aplicam a empresas reguladas. Tudo vem de GET /multas/resumo e /multas/base (app/multas.py, scripts/multas.py:
// ANEEL, ANTT ferrovias, Banco Central e ANTT rodoviária). Só empresas (CNPJ). Valor é do tipo que a fonte diz (lançado, depois da decisão, pago) e NUNCA se soma entre fontes.
// Multa aplicada não é multa paga. Dado ausente = "não informado".
const ML_ABAS=[["visao","Visão geral"],["energia","Energia"],["ferrovias","Ferrovias"],["financeiro","Mercado financeiro"],["rodovias","Rodovias"],["aeroportos","Aeroportos"],["saude","Planos de saúde"],["combustiveis","Combustíveis"],["pesquisar","Pesquisar empresa"],["fontes","Fontes e limites"]];
const ML_SETOR={aneel:"Energia elétrica",ferro:"Ferrovias (concessões)",bcb:"Mercado financeiro",anac:"Aeroportos (concessionárias)",ans:"Planos de saúde (operadoras)",anp:"Combustíveis (postos e distribuidoras)"};
const ML_ABA_DE={aneel:"energia",ferro:"ferrovias",bcb:"financeiro",anac:"aeroportos",ans:"saude",anp:"combustiveis"};
let ML_R=null,ML_B=null;
const mlResumo=()=>ML_R||(ML_R=apiGet("/multas/resumo").catch(e=>{ML_R=null;throw e}));
function mlBase(){if(!ML_B)ML_B=apiGet("/multas/base").then(B=>B&&B.__gz?pqDescomprime(B.__gz):B).then(B=>{
  for(const f of["aneel","ferro","bcb","anac","ans","anp"]){const x=B[f];if(x.cols){x.linhas=x.cols[0].map((_,i)=>x.cols.map(c=>c[i]));delete x.cols}x.L=x.linhas.map(r=>{const o={};x.colunas.forEach((c,i)=>o[c]=r[i]);return o})}
  B.E=B.ents.map((e,i)=>({i,nome:e[0],cnpj:e[1],f:e[2],n:e[3],lanc:e[4],fin:e[5],pago:e[6],a0:e[7],a1:e[8],bq:null}));return B}).catch(e=>{ML_B=null;throw e});return ML_B}
const mlV=v=>v==null?"não informado":brl(v);
const mlData=d=>d?String(d).slice(0,10).split("-").reverse().join("/"):"não informada";
const mlCnpj=c=>c?c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,"$1.$2.$3/$4-$5"):"";
const mlPct=(a,b)=>a!=null&&b>0?Math.round(a/b*1000)/10:null;
const mlPctTxt=v=>v==null?"não informado":v.toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
const mlCap=s=>{s=String(s||"").toLowerCase();return s.charAt(0).toUpperCase()+s.slice(1)};
const mlPeriodo=e=>e.a0?(e.a0===e.a1?String(e.a0):`${e.a0}–${e.a1}`):"—";
const mlBusca=(e)=>e.bq||(e.bq=snapNorm(e.nome+" "+(e.cnpj||"")));
const ML_SEM_API=`<div class="rbanner">A aba Multas aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`;
const ML_VAZIO=`<div class="rbanner">Os dados de multas ainda estão sendo coletados. Quando o robô terminar, esta aba se preenche sozinha.</div>`;
const ML_AVISO=`<p class="small muted" style="margin:10px 0 0"><b>Aplicada não é paga.</b> A multa pode ser reduzida, cancelada ou estar na Justiça, e cada agência informa o pagamento de um jeito (ou não informa). Os valores de fontes diferentes não se somam. Aparecer aqui não indica, sozinho, irregularidade atual da empresa.</p>`;
const mlKpi=(t,v,e)=>`<div class="kpi"><span>${t}</span><strong>${v}</strong><em>${e||""}</em></div>`;
const mlLinkE=(e,txt)=>`<a href="#/multaempresa/${e.i}">${esc(txt||e.nome)}</a>`;
const mlSitFmt=s=>({"MULTA PAGA":"Multa paga","MULTA TRANSFERIDA PARA COBRANÇA":"Transferida para cobrança","PENALIDADE EXTINTA":"Penalidade extinta","NÃO HOUVE PENALIDADE":"Não houve penalidade","AGUARDANDO PAGAMENTO DA MULTA":"Aguardando pagamento","MULTA VENCIDA E NÃO PAGA":"Vencida e não paga","AGUARDANDO JULGAMENTO DE RECURSO PELA 2ª INSTÂNCIA":"Aguardando recurso (2ª instância)","PENALIDADE CUMPRIDA":"Penalidade cumprida","PENALIDADE ESTÁ EM CUMPRIMENTO":"Em cumprimento","PENALIDADE ESTÁ SUSPENSA":"Suspensa","MULTA ESTÁ EM RECEBIMENTO PARCELADO":"Parcelada","PENALIDADE ENCAMINHADA PARA A STN":"Encaminhada à STN"}[s]||mlCap(s));

function mlPainelFonte(titulo,sub,kpis,nota,aba){return`<div class="panel"><h2>${titulo} <small>${sub}</small></h2><div class="kpis kpis-c">${kpis.join("")}</div><p class="small muted" style="margin:10px 0">${nota}</p>${aba?`<a class="btn" href="#/multas/${aba}">Ver ${titulo.toLowerCase()}</a>`:""}</div>`}
function mlTopTab(lista){return lista.length?table([["Empresa",r=>`<a href="#/multaempresa/${r[0]}">${esc(r[1])}</a><br><small class="muted">${nf(r[3])} ${r[3]===1?"auto":"autos"}</small>`],["Lançado",r=>mlV(r[4]),"r"],["Depois da decisão",r=>mlV(r[5]),"r"]],lista):rvazio("Sem dados.")}

function mlVisao(el,D){
 const A=D.aneel,F=D.ferro,Bc=D.bcb,R=D.rod,T=D.top;
 const red=A.lancado_dos_com_valor_apos&&A.valor_apos!=null?mlPct(A.lancado_dos_com_valor_apos-A.valor_apos,A.lancado_dos_com_valor_apos):null;
 const pagoBcb=(Bc.por_situacao.find(s=>s[0]==="MULTA PAGA")||[])[2],cobr=(Bc.por_situacao.find(s=>s[0]==="MULTA TRANSFERIDA PARA COBRANÇA")||[]);
 const jud=(F.por_situacao.find(s=>s[0]==="JUDICIALIZADO")||[]);
 const sitB=Bc.por_situacao.filter(s=>s[2]).slice(0,7).map(s=>[`${mlSitFmt(s[0])} (${nf(s[1])})`,s[2]]);
 const sitF=F.por_situacao.filter(s=>s[2]).map(s=>[`${mlCap(s[0])} (${nf(s[1])})`,s[2]]);
 el.innerHTML=`<div class="grid g2">
  ${mlPainelFonte("Energia","ANEEL e agências estaduais",[mlKpi("Autos de infração",nf(A.autos),`${nf(A.empresas)} empresas`),mlKpi("Valor lançado",mlV(A.valor_lancado),"nos autos"),mlKpi("Depois da decisão",mlV(A.valor_apos),`em ${nf(A.com_valor_apos)} autos com decisão`)],red!=null?`Nos ${nf(A.com_valor_apos)} autos que já têm valor depois da decisão, o total lançado era ${mlV(A.lancado_dos_com_valor_apos)} e caiu ${mlPctTxt(red)}.`:"",ML_ABA_DE.aneel)}
  ${mlPainelFonte("Ferrovias","ANTT, concessões ferroviárias",[mlKpi("Autos de infração",nf(F.autos),`${nf(F.concessionarias)} concessionárias`),mlKpi("Multa na 1ª instância",mlV(F.valor_1a),`${nf(F.multas_1a)} multas`),mlKpi("Pago (registrado)",mlV(F.pago),`em ${nf(F.autos_pagos)} autos`)],`${nf(F.mudaram_2a)} multas (${mlV(F.valor_cancelado_2a)}) foram canceladas ou viraram advertência na 2ª instância. ${nf(jud[1]||0)} processos estão judicializados.`,ML_ABA_DE.ferro)}
 </div><div class="grid g2 mt">
  ${mlPainelFonte("Mercado financeiro","Banco Central, só empresas",[mlKpi("Processos",nf(Bc.processos),`${nf(Bc.empresas)} empresas`),mlKpi("Multas (valor final)",mlV(Bc.valor_final),`${nf(Bc.multas)} multas`),mlKpi("Multa paga",mlV(pagoBcb),`${mlPctTxt(mlPct(pagoBcb,Bc.valor_final))} do valor`)],cobr[2]?`${mlV(cobr[2])} em ${nf(cobr[1])} multas já foram transferidos para cobrança (dívida ativa).`:"",ML_ABA_DE.bcb)}
  ${mlPainelFonte("Rodovias","ANTT, passageiros e cargas",[mlKpi("Autos lavrados",nf(R.autos),`${R.anos[0]}–${R.anos[R.anos.length-1]}`),mlKpi("Passageiros",nf(Object.values(R.por_uf.passageiros).reduce((a,b)=>a+b,0)),"autos"),mlKpi("Cargas",nf(Object.values(R.por_uf.cargas).reduce((a,b)=>a+b,0)),"autos")],"Só contagem de autos por tipo de infração e estado: a fonte não traz empresa nem valor.","rodovias")}
 </div>
 <div class="grid g2 mt"><div class="panel"><h2>Banco Central: o que aconteceu com as multas <small>valor final por situação (nº de multas)</small></h2>${hbars(sitB,{fmt:brl})}<p class="small muted" style="margin:8px 0 0">"Multa paga" é a situação que o BC informa; o valor somado é o da multa final, não o valor recebido.</p></div>
  <div class="panel"><h2>Ferrovias: situação dos processos <small>valor depois do recurso, por situação (nº de autos)</small></h2>${hbars(sitF,{fmt:brl})}<p class="small muted" style="margin:8px 0 0">"Judicializado" = há ação na Justiça. O valor segue como registrado pela ANTT.</p></div></div>
 <div class="grid g3w mt"><div class="panel"><h2>Energia <small>maiores valores lançados</small></h2>${mlTopTab(T.aneel)}</div><div class="panel"><h2>Ferrovias <small>maiores valores lançados</small></h2>${mlTopTab(T.ferro)}</div><div class="panel"><h2>Mercado financeiro <small>maiores multas</small></h2>${mlTopTab(T.bcb)}</div></div>
 <div class="panel mt como-ler"><details><summary>Como ler estes números</summary><ul class="small" style="margin:0;padding-left:18px;line-height:1.6"><li>Cada agência publica um pedaço diferente: <b>valor lançado</b> no auto de infração (ANEEL e ANTT), <b>valor depois da decisão</b> (depois de recurso) e <b>pago</b> (só ANTT ferroviária informa o valor; o Banco Central informa a situação). Por isso os números de agências diferentes não se somam.</li>
  <li>Só empresas entram (CNPJ). A ANTT identifica a concessionária ferroviária pela sigla que ela mesma usa.</li><li>Multa de fiscalização ou por atraso aparece quando a agência registra: na ANEEL pela natureza da fiscalização (continuidade do serviço, prazos de obras, desempenho de usinas) e na ANTT pelo dispositivo do contrato infringido. Multas contratuais por atraso de obra pública não têm base aberta.</li>
  <li>Reportagens com base em auditoria do TCU dizem que as agências reguladoras federais recebem só uma pequena parte do que multam, por exemplo <a href="https://www.poder360.com.br/poder-economia/agencias-reguladoras-somam-mais-de-r-23-bi-em-multas-a-receber/" target="_blank" rel="noopener">Poder360</a> e <a href="https://agenciainfra.com/blog/agencias-reguladoras-arrecadam-menos-de-3-das-multas-emitidas-aponta-tcu/" target="_blank" rel="noopener">Agência iNFRA</a>. Este painel mostra o que cada agência publica e não substitui o levantamento do TCU.</li>
  <li>Dados de ${esc(mlData(D.gerado))}. Para empresas punidas por contratos com o governo, veja <a href="#/escandalos/empresas">Escândalos e crimes › Empresas punidas</a>; para multas ambientais, <a href="#/ambiente">Meio ambiente</a>.</li></ul></details></div>`}

function mlTabEmpresas(B,f,q){const t=snapNorm(q||"").split(/\s+/).filter(Boolean),l=B.E.filter(e=>e.f===f&&t.every(x=>mlBusca(e).includes(x))).sort((a,b)=>(b.lanc||0)-(a.lanc||0)||b.n-a.n);
 return{n:l.length,html:l.length?table([[f==="ferro"?"Concessionária (sigla)":"Empresa",r=>mlLinkE(r)+(r.cnpj?`<br><small class="muted">${mlCnpj(r.cnpj)}</small>`:"")],["Autos",r=>nf(r.n),"r"],[f==="bcb"?"Multa 1ª instância":"Valor lançado",r=>mlV(r.lanc),"r"],[f==="ferro"?"Depois do recurso":"Depois da decisão",r=>mlV(r.fin),"r"],["Pago",r=>r.pago==null?"—":mlV(r.pago),"r"],["Período",r=>mlPeriodo(r),"c"]],l):rvazio("Nenhuma empresa encontrada.")}}
function mlBuscaEmp(el,B,f,titulo){el.innerHTML=`<div class="panel mt"><h2>${titulo}</h2><div class="filters"><input id="mlQ" type="search" placeholder="Pesquisar por nome ou CNPJ" style="flex:1;min-width:220px" autocomplete="off"></div><p id="mlQn" class="small muted" style="margin:10px 0"></p><div id="mlTab"></div></div>`;
 const pinta=q=>{const r=mlTabEmpresas(B,f,q);$("#mlQn").textContent=`${nf(r.n)} ${f==="ferro"?"concessionárias":"empresas"}, ordenadas pelo valor lançado.`;$("#mlTab").innerHTML=r.html};pinta("");let tm=null;$("#mlQ").oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>pinta(e.target.value),200)}}
const mlAnoGraf=(lista,nome,fmt)=>{const a=lista.filter(x=>x[0]>=1990);return a.length>=2?lineChart([{n:nome,v:a.map(x=>x[2])}],a.map(x=>String(x[0])),{h:210,fmt:fmt||brl,datas:a.map(x=>String(x[0]))}):rvazio("Sem série suficiente.")};

function mlEnergia(el,B){const A=B.aneel.resumo,L=B.aneel.L,E=B.E;
 const maiores=L.filter(a=>a.valor_lancado!=null).sort((a,b)=>b.valor_lancado-a.valor_lancado).slice(0,15);
 el.innerHTML=`<div class="kpis kpis-c">${mlKpi("Autos de infração",nf(A.autos),`${nf(A.empresas)} empresas · ${A.por_ano.length?A.por_ano[0][0]+"–"+A.por_ano[A.por_ano.length-1][0]:""}`)}${mlKpi("Valor lançado",mlV(A.valor_lancado),`${nf(A.com_valor)} autos com valor`)}${mlKpi("Com decisão",nf(A.decididos),"1º grau ou Diretoria")}${mlKpi("Depois da decisão",mlV(A.valor_apos),`em ${nf(A.com_valor_apos)} autos (eram ${mlV(A.lancado_dos_com_valor_apos)})`)}</div>
  <div class="grid g2 mt"><div class="panel"><h2>Valor lançado por ano <small>pelo ano do auto</small></h2>${mlAnoGraf(A.por_ano,"Valor lançado")}</div>
   <div class="panel"><h2>Natureza da fiscalização <small>valor lançado (nº de autos)</small></h2>${hbars(A.por_natureza.slice(0,10).map(n=>[`${n[0].replace(/^\d\.\d\d\.\d\d - /,"")} (${nf(n[1])})`,n[2]]),{fmt:brl})}</div></div>
  <div class="grid g2 mt"><div class="panel"><h2>Quem aplicou <small>ANEEL e agências estaduais conveniadas</small></h2>${table([["Agência",r=>esc(r[0])],["Autos",r=>nf(r[1]),"r"],["Valor lançado",r=>mlV(r[2]),"r"]],A.por_agente)}</div>
   <div class="panel"><h2>Tipo de penalidade <small>nº de autos</small></h2>${hbars(A.por_tipo.map(t=>[t[0],t[1]]),{fmt:nf})}<p class="small muted" style="margin:8px 0 0">Prazos, continuidade do serviço (DIC/FIC), obras e desempenho de usinas aparecem como natureza da fiscalização.</p></div></div>
  <div class="panel mt"><h2>Maiores autos lançados <small>valor lançado e, quando há, depois da decisão</small></h2>${table([["Empresa",r=>mlLinkE(E[r.ent])],["Data",r=>mlData(r.data),"c"],["Natureza",r=>esc((B.naturezas[r.natureza]||"").replace(/^\d\.\d\d\.\d\d - /,""))],["Valor lançado",r=>mlV(r.valor_lancado),"r"],["Depois da decisão",r=>r.valor_apos==null?"—":mlV(r.valor_apos),"r"],["Decisão",r=>esc(B.decisoes[r.decisao]||(r.instancia?"decidido":"sem decisão"))]],maiores)}</div>
  <div id="mlEmp"></div>${ML_AVISO}`;mlBuscaEmp($("#mlEmp"),B,"aneel","Empresas")}

function mlFerrovias(el,B){const F=B.ferro.resumo,L=B.ferro.L,E=B.E;
 const maiores=L.filter(a=>a.valor_1a!=null).sort((a,b)=>b.valor_1a-a.valor_1a).slice(0,15);
 const sit=F.por_situacao.filter(s=>s[2]).map(s=>[`${mlCap(s[0])} (${nf(s[1])})`,s[2]]);
 el.innerHTML=`<div class="kpis kpis-c">${mlKpi("Autos de infração",nf(F.autos),`${nf(F.concessionarias)} concessionárias`)}${mlKpi("Multa na 1ª instância",mlV(F.valor_1a),`${nf(F.multas_1a)} multas`)}${mlKpi("Depois do recurso",mlV(F.valor_final),"valor mantido ou ainda em discussão")}${mlKpi("Pago (registrado)",mlV(F.pago),`${nf(F.autos_pagos)} autos · ${mlPctTxt(mlPct(F.pago,F.valor_final))} do valor`)}${mlKpi("Cancelado ou convertido",mlV(F.valor_cancelado_2a),`${nf(F.mudaram_2a)} multas na 2ª instância`)}</div>
  <div class="grid g2 mt"><div class="panel"><h2>Multa na 1ª instância por ano <small>pelo ano do auto</small></h2>${mlAnoGraf(F.por_ano,"1ª instância")}</div>
   <div class="panel"><h2>Situação dos processos <small>valor depois do recurso (nº de autos)</small></h2>${hbars(sit,{fmt:brl})}<p class="small muted" style="margin:8px 0 0">Judicializado = ação na Justiça; arquivado = processo encerrado (não quer dizer, sozinho, que foi pago).</p></div></div>
  <div class="panel mt"><h2>Maiores autos <small>multa na 1ª instância, na 2ª e pagamento</small></h2>${table([["Concessionária",r=>mlLinkE(E[r.ent])],["Data",r=>mlData(r.data),"c"],["Contrato infringido",r=>esc(r.dispositivo||"não informado")],["1ª instância",r=>mlV(r.valor_1a),"r"],["2ª instância",r=>r.valor_2a==null?"—":mlV(r.valor_2a),"r"],["Pago",r=>r.pago==null?"—":mlV(r.pago),"r"],["Situação",r=>esc(mlCap(r.situacao))]],maiores)}</div>
  <div id="mlEmp"></div>${ML_AVISO}`;mlBuscaEmp($("#mlEmp"),B,"ferro","Concessionárias")}

function mlFinanceiro(el,B){const Bc=B.bcb.resumo,L=B.bcb.L,E=B.E;
 const maiores=L.filter(a=>a.valor_final!=null).sort((a,b)=>b.valor_final-a.valor_final).slice(0,15);
 const sit=Bc.por_situacao.filter(s=>s[2]).slice(0,8).map(s=>[`${mlSitFmt(s[0])} (${nf(s[1])})`,s[2]]);
 const pagoV=(Bc.por_situacao.find(s=>s[0]==="MULTA PAGA")||[])[2];
 el.innerHTML=`<div class="kpis kpis-c">${mlKpi("Processos",nf(Bc.processos),`${nf(Bc.empresas)} empresas`)}${mlKpi("Multa na 1ª instância",mlV(Bc.valor_1a),`${nf(Bc.multas)} multas`)}${mlKpi("Valor final",mlV(Bc.valor_final),"depois do recurso, quando houve")}${mlKpi("Multa paga",mlV(pagoV),`${mlPctTxt(mlPct(pagoV,Bc.valor_final))} do valor final`)}${mlKpi("Com recurso",nf(Bc.com_recurso),mlPctTxt(mlPct(Bc.com_recurso,Bc.processos))+" dos processos")}</div>
  <div class="grid g2 mt"><div class="panel"><h2>Valor final por ano <small>pelo ano da decisão de 1ª instância</small></h2>${mlAnoGraf(Bc.por_ano,"Valor final")}</div>
   <div class="panel"><h2>Situação da multa <small>valor final (nº de multas)</small></h2>${hbars(sit,{fmt:brl})}<p class="small muted" style="margin:8px 0 0">O BC informa a situação, não o valor recebido. "Transferida para cobrança" quer dizer que a multa não foi paga no prazo e seguiu para a cobrança da dívida.</p></div></div>
  <div class="panel mt"><h2>Maiores multas <small>de pessoas jurídicas</small></h2>${table([["Empresa",r=>mlLinkE(E[r.ent])],["Decisão",r=>mlData(r.data),"c"],["1ª instância",r=>mlV(r.valor_1a),"r"],["2ª instância",r=>r.valor_2a==null?"—":mlV(r.valor_2a),"r"],["Valor final",r=>mlV(r.valor_final),"r"],["Situação",r=>esc(mlSitFmt(B.situacoes_bcb[r.situacao]))]],maiores)}</div>
  <div id="mlEmp"></div>${ML_AVISO}<p class="small muted">Só pessoas jurídicas entram nesta lista; processos contra pessoas físicas não são mostrados.</p>`;mlBuscaEmp($("#mlEmp"),B,"bcb","Empresas")}

function mlRodovias(el,D){const R=D.rod;let tipo="passageiros";
 const tipos={passageiros:"Transporte de passageiros",cargas:"Transporte de cargas"};
 el.innerHTML=`<div class="kpis kpis-c">${mlKpi("Autos lavrados",nf(R.autos),`${R.anos[0]}–${R.anos[R.anos.length-1]}`)}${mlKpi("Passageiros",nf(Object.values(R.por_uf.passageiros).reduce((a,b)=>a+b,0)),"interestadual e internacional")}${mlKpi("Cargas",nf(Object.values(R.por_uf.cargas).reduce((a,b)=>a+b,0)),"autos")}</div>
  <div class="panel mt"><div class="filters"><select id="mlRT" data-pill="Tipo" data-titulo="Tipo de transporte">${Object.entries(tipos).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></div><div id="mlRod" class="mt"></div></div>
  <div class="panel mt"><h2>Autos por ano <small>passageiros e cargas</small></h2>${(()=>{const an=Object.keys(R.por_ano);return an.length>=2?lineChart([{n:"Passageiros",v:an.map(a=>R.por_ano[a].passageiros||0)},{n:"Cargas",v:an.map(a=>R.por_ano[a].cargas||0)}],an,{h:220,fmt:nf,datas:an}):rvazio("Sem série suficiente.")})()}<p class="small muted" style="margin:8px 0 0">O número de autos varia muito de um ano para outro e pode refletir campanhas de fiscalização e mudanças no sistema da ANTT; compare anos com cautela. O último ano pode estar incompleto.</p></div>
  ${ML_AVISO}<p class="small muted">A fonte traz só a contagem de autos por tipo de infração, estado e mês: não há empresa nem valor, e o transportador pode ser empresa ou autônomo.</p>`;
 const pinta=()=>{const uf=R.por_uf[tipo],esc_=R.por_escopo[tipo];$("#mlRod").innerHTML=`<div class="grid g2"><div><h2 style="font-size:16px;margin:0 0 8px">Autos por estado <small>${tipos[tipo].toLowerCase()}</small></h2>${mapaValores(uf,n=>nf(n)+(n===1?" auto":" autos"))}</div>
   <div><h2 style="font-size:16px;margin:0 0 8px">Tipo de fiscalização</h2>${hbars(esc_.map(x=>[x[0],x[1]]),{fmt:nf})}<h2 style="font-size:16px;margin:16px 0 8px">Infrações mais autuadas</h2>${table([["Infração",r=>esc(r[0])],["Autos",r=>nf(r[1]),"r"]],R.top_infracoes[tipo])}</div></div>`;if(typeof pilulas==="function")pilulas()};
 $("#mlRT").onchange=e=>{tipo=e.target.value;pinta()};if(typeof pilulas==="function")pilulas();pinta()}

// ---- Aeroportos, planos de saúde e combustíveis (16/12/2026): mesmas regras das abas acima. Valor aplicado não é valor pago;
// as listas guardam o índice do texto (espécie, status, superintendência) e o nome vem do próprio arquivo (B.anac.naturezas, B.ans.status, B.anp.status...).
function mlSetor(el,B,f,c){const R=B[f].resumo,L=B[f].L;
 const maiores=L.filter(a=>a.valor!=null&&(!c.ok||c.ok(a,B))).sort((a,b)=>b.valor-a.valor).slice(0,15);
 const semLista=!L.length?`<p class="small muted">A lista de processos desta fonte não está nesta cópia. Com o servidor do BRASIL+ no ar, aparecem todos os processos e as empresas.</p>`:"";
 el.innerHTML=`<div class="kpis kpis-c">${c.kpis(R).join("")}</div>
  <div class="grid g2 mt"><div class="panel"><h2>${c.graf[0]} <small>${c.graf[1]}</small></h2>${mlAnoGraf(R.por_ano,c.graf[2])}</div>
  <div class="panel"><h2>${c.quadro[0]} <small>${c.quadro[1]}</small></h2>${c.quadroHtml(R)}</div></div>
  <div class="panel mt"><h2>${c.maiores[0]} <small>${c.maiores[1]}</small></h2>${L.length?table(c.colunas(B),maiores):semLista}</div>
  <div id="mlEmp"></div>${(typeof c.aviso==="function"?c.aviso(R):c.aviso)?`<p class="small muted" style="margin:10px 0 0">${esc(typeof c.aviso==="function"?c.aviso(R):c.aviso)}</p>`:""}${ML_AVISO}`;
 if(B.E.some(e=>e.f===f))mlBuscaEmp($("#mlEmp"),B,f,c.titEmp);else $("#mlEmp").innerHTML=`<div class="panel mt"><h2>${c.titEmp}</h2><p class="small muted">A lista de empresas desta fonte não está nesta cópia. Com o servidor do BRASIL+ no ar, aparece a lista completa.</p></div>`}
function mlAeroportos(el,B){mlSetor(el,B,"anac",{
 kpis:R=>[mlKpi("Processos",nf(R.processos),`${nf(R.concessionarias)} concessionárias`),mlKpi("Multadas",nf(R.multadas),`${nf(R.advertidas)} advertidas · ${nf(R.arquivadas)} arquivadas`),mlKpi("Valor das multas",mlV(R.valor),`em ${nf(R.com_valor)} processos com valor`)],
 graf:["Valor aplicado por ano","pela data da decisão","Valor aplicado"],
 quadro:["Espécie da decisão","nº de processos"],
 quadroHtml:R=>hbars(R.por_especie.map(x=>[mlCap(x[0]),x[1]]),{fmt:nf}),
 maiores:["Maiores multas","valor aplicado na decisão"],
 colunas:B=>[["Concessionária",r=>mlLinkE(B.E[r.ent])],["Data",r=>mlData(r.data),"c"],["Processo",r=>esc(r.processo||"—")],["Espécie",r=>esc(mlCap(B.anac.naturezas[r.especie]||"—")),"c"],["Valor aplicado",r=>mlV(r.valor),"r"]],
 titEmp:"Concessionárias",
 aviso:"Só concessionárias aeroportuárias de processos sancionadores. Advertência e arquivamento não têm multa. A base não traz o valor pago nem o CNPJ. Aparecer aqui não indica irregularidade atual."});}
function mlSaude(el,B){mlSetor(el,B,"ans",{
 kpis:R=>[mlKpi("Processos",nf(R.processos),`${nf(R.operadoras)} operadoras`),mlKpi("Valor aplicado",mlV(R.valor),"sem os processos arquivados"),mlKpi("Arquivados",nf((R.por_status.find(x=>x[0]==="Arquivado")||[0,0])[1]),"multas sem efeito, fora do total")],
 graf:["Valor aplicado por ano","pela data da decisão de 1ª instância","Valor aplicado"],
 quadro:["Situação do processo","nº de processos"],
 quadroHtml:R=>hbars(R.por_status.map(x=>[x[0],x[1]]),{fmt:nf}),
 maiores:["Maiores multas","valor aplicado, sem os arquivados"],
 ok:(a,B)=>B.ans.status[a.status]!=="Arquivado",
 colunas:B=>[["Operadora",r=>mlLinkE(B.E[r.ent])],["Data",r=>mlData(r.data),"c"],["Processo",r=>esc(r.processo||"—")],["Tipo",r=>esc(r.tipo_processo||"—")],["Situação",r=>esc(B.ans.status[r.status]||"—"),"c"],["Valor aplicado",r=>mlV(r.valor),"r"]],
 titEmp:"Operadoras",
 aviso:R=>R.aviso+" Arquivado = multa sem efeito, fora do total."});}
function mlCombustiveis(el,B){mlSetor(el,B,"anp",{
 kpis:R=>[mlKpi("Multas",nf(R.processos),`${nf(R.empresas)} empresas (com CNPJ)`),mlKpi("Valor das multas",mlV(R.valor),"valor da multa aplicada"),mlKpi("Pago (informado pela ANP)",mlV(R.pago),`em ${nf(R.com_pago)} processos`)],
 graf:["Valor da multa por ano","pelo vencimento do processo, como a ANP informa","Valor da multa"],
 quadro:["Situação do processo","nº de processos"],
 quadroHtml:R=>hbars(R.por_status.map(x=>[x[0],x[1]]),{fmt:nf}),
 maiores:["Maiores multas","valor da multa aplicada"],
 colunas:B=>[["Empresa",r=>mlLinkE(B.E[r.ent])],["Vencimento",r=>mlData(r.data),"c"],["Processo",r=>esc(r.processo||"—")],["Superintendência",r=>esc(B.anp.superintendencias[r.superintendencia]||"—"),"c"],["Situação",r=>esc(B.anp.status[r.status]||"—")],["Valor da multa",r=>mlV(r.valor),"r"],["Pago",r=>r.pago==null?"—":mlV(r.pago),"r"]],
 titEmp:"Empresas",
 aviso:"Só pessoas jurídicas (CNPJ); CPF fica de fora. Multa aplicada não é multa paga: a situação mostra se ela foi quitada, parcelada, enviada à dívida ativa ou ainda está em recurso."});}
function mlPesquisar(el,B){const f={q:"",s:"",o:"valor"};
 el.innerHTML=`<div class="panel"><div class="filters" style="flex-wrap:wrap"><input id="mpQ" type="search" placeholder="Pesquisar por nome ou CNPJ da empresa" style="flex:1;min-width:220px" autocomplete="off">
  <select id="mpS" data-pill="Setor" data-titulo="Setor"><option value="">Todos os setores</option>${Object.entries(ML_SETOR).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select>
  <select id="mpO" data-pill="Ordem" data-titulo="Ordem"><option value="valor">Maior valor lançado</option><option value="autos">Mais autos</option></select></div><p id="mpN" class="small muted" style="margin:10px 0"></p><div id="mpT"></div></div>${ML_AVISO}`;
 const pinta=()=>{const t=snapNorm(f.q).split(/\s+/).filter(Boolean),l=B.E.filter(e=>(!f.s||e.f===f.s)&&t.every(x=>mlBusca(e).includes(x))).sort(f.o==="autos"?(a,b)=>b.n-a.n:(a,b)=>(b.lanc||0)-(a.lanc||0)||b.n-a.n);
  $("#mpN").innerHTML=`<b>${nf(l.length)}</b> ${l.length===1?"empresa":"empresas"}${l.length>60?" (mostrando as 60 primeiras)":""}`;
  $("#mpT").innerHTML=l.length?table([["Empresa",r=>mlLinkE(r)+(r.cnpj?`<br><small class="muted">${mlCnpj(r.cnpj)}</small>`:"")],["Setor",r=>esc(ML_SETOR[r.f]),"c"],["Autos",r=>nf(r.n),"r"],["Valor lançado",r=>mlV(r.lanc),"r"],["Depois da decisão",r=>mlV(r.fin),"r"],["Pago",r=>r.pago==null?"—":mlV(r.pago),"r"]],l.slice(0,60)):rvazio("Nenhuma empresa encontrada. Só entram empresas que aparecem nas fontes ligadas.")};
 let tm=null;$("#mpQ").oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{f.q=e.target.value;pinta()},200)};$("#mpS").onchange=e=>{f.s=e.target.value;pinta()};$("#mpO").onchange=e=>{f.o=e.target.value;pinta()};if(typeof pilulas==="function")pilulas();pinta()}

function mlFontes(el,D){el.innerHTML=`<div class="grid g2">${D.fontes.map(f=>`<div class="panel"><h2>${esc(f.nome)}</h2><div class="facts" style="grid-template-columns:1fr 1fr"><div><span>Setor</span>${esc(f.setor)}</div><div><span>Quem publica</span>${esc(f.quem)}</div><div><span>O valor é</span>${esc(f.valor)}</div><div><span>A fonte traz</span>${esc(f.traz)}</div><div><span>A fonte não traz</span>${esc(f.nao_traz)}</div></div>
  <p class="small muted" style="margin:10px 0">${esc(f.aviso)}</p><a class="btn" href="${esc(f.url)}" target="_blank" rel="noopener">Abrir a fonte oficial</a></div>`).join("")}</div>
  <div class="panel mt"><h2>O que ainda não está aqui</h2>${table([["Fonte",r=>`<b>${esc(r.nome)}</b>`],["Situação",r=>esc(r.motivo)]],D.faltando)}</div>
  <div class="panel mt"><h2>Regras desta aba</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.6"><li>Só empresas (CNPJ de 14 dígitos); pessoas físicas nunca entram. A ANTT ferroviária identifica a concessionária pela sigla.</li><li>O valor é sempre do tipo que a fonte diz (lançado, depois da decisão, pago) e valores de fontes diferentes não se somam.</li><li>Valor que a fonte não informa aparece como "não informado", nunca como zero.</li><li>Multa aplicada não é multa paga: pode ter sido reduzida, cancelada ou estar na Justiça.</li><li>Aparecer numa lista de multas não indica, sozinho, irregularidade atual da empresa: a multa pode ser antiga e já resolvida.</li>${D.avisos&&D.avisos.length?`<li>Avisos da última coleta: ${D.avisos.map(esc).join("; ")}</li>`:""}</ul></div>`}

P.multas=(aba)=>{aba=ML_ABAS.some(a=>a[0]===aba)?aba:"visao";
 return{html:`<div class="ph"><div><h1>Multas e penalidades</h1><p>Multas do governo a empresas de energia, trens, bancos, estradas, aviação, planos de saúde e combustíveis.</p></div></div><div class="tabs" id="mlTabs" style="margin-top:0">${ML_ABAS.map(a=>`<a class="tabl ${a[0]===aba?"on":""}" href="#/multas/${a[0]}">${a[1]}</a>`).join("")}</div><div id="mlV">${API.on?rload():ML_SEM_API}</div>`,
  mount(){if(!API.on)return;const leve=aba==="visao"||aba==="rodovias"||aba==="fontes";
   (leve?mlResumo():mlBase()).then(D=>{const v=$("#mlV");if(!v)return;({visao:mlVisao,energia:mlEnergia,ferrovias:mlFerrovias,financeiro:mlFinanceiro,rodovias:mlRodovias,aeroportos:mlAeroportos,saude:mlSaude,combustiveis:mlCombustiveis,pesquisar:mlPesquisar,fontes:mlFontes})[aba](v,D);if(typeof pilulas==="function")pilulas()}).catch(e=>{const v=$("#mlV");if(v)v.innerHTML=e.status===404?ML_VAZIO:rerro(e)})}}};

const mlLinhasEmp=(B,e)=>B[e.f].L.filter(l=>l.ent===e.i);
P.multaempresa=(id)=>({html:`<div id="mlDet">${rload()}</div>`,mount(){mlBase().then(B=>{const box=$("#mlDet");if(!box)return;const e=B.E[+id];if(!e){box.innerHTML=rvazio("Empresa não encontrada.");return}
  const L=mlLinhasEmp(B,e),f=B.fontes.find(x=>x.id===e.f)||{},rot={aneel:["Valor lançado","Depois da decisão"],ferro:["Multa 1ª instância","Depois do recurso"],bcb:["Multa 1ª instância","Valor final"],anac:[null,"Valor aplicado"],ans:[null,"Valor aplicado (sem arquivados)"],anp:["Valor da multa",null]}[e.f];
  const colunas={aneel:[["Data",r=>mlData(r.data),"c"],["Natureza",r=>esc((B.naturezas[r.natureza]||"").replace(/^\d\.\d\d\.\d\d - /,""))],["Penalidade",r=>esc(r.tipo||"—")],["Valor lançado",r=>mlV(r.valor_lancado),"r"],["Depois da decisão",r=>r.valor_apos==null?"—":mlV(r.valor_apos),"r"],["Decisão",r=>esc(B.decisoes[r.decisao]||(r.instancia?"decidido":"sem decisão"))],["Quem aplicou",r=>esc(r.agente||"—"),"c"]],
   ferro:[["Data",r=>mlData(r.data),"c"],["Trecho",r=>esc(r.trecho||"—")],["Contrato infringido",r=>esc(r.dispositivo||"não informado")],["1ª instância",r=>`${esc(mlCap(r.decisao_1a))}${r.valor_1a!=null?"<br>"+mlV(r.valor_1a):""}`,"r"],["2ª instância",r=>`${esc(mlCap(r.decisao_2a))}${r.valor_2a!=null?"<br>"+mlV(r.valor_2a):""}`,"r"],["Pago",r=>r.pago==null?"—":mlV(r.pago),"r"],["Situação",r=>esc(mlCap(r.situacao))]],
   bcb:[["Decisão",r=>mlData(r.data),"c"],["Penalidade (1ª)",r=>esc(mlCap(r.tipo_1a))],["1ª instância",r=>mlV(r.valor_1a),"r"],["Recurso",r=>r.recurso?"Sim":"Não","c"],["2ª instância",r=>r.valor_2a==null?"—":mlV(r.valor_2a),"r"],["Valor final",r=>mlV(r.valor_final),"r"],["Situação",r=>esc(mlSitFmt(B.situacoes_bcb[r.situacao]))]],anac:[["Data",r=>mlData(r.data),"c"],["Processo",r=>esc(r.processo||"—")],["Notificação / auto",r=>esc(r.auto||"—")],["Espécie",r=>esc(mlCap(B.anac.naturezas[r.especie]||"—")),"c"],["Valor aplicado",r=>mlV(r.valor),"r"]],ans:[["Data",r=>mlData(r.data),"c"],["Processo",r=>esc(r.processo||"—")],["Tipo de processo",r=>esc(r.tipo_processo||"—")],["Penalidade",r=>esc(r.penalidade||"—")],["Situação",r=>esc(B.ans.status[r.status]||"—"),"c"],["Valor aplicado",r=>mlV(r.valor),"r"]],anp:[["Vencimento",r=>mlData(r.data),"c"],["Processo",r=>esc(r.processo||"—")],["Superintendência",r=>esc(B.anp.superintendencias[r.superintendencia]||"—"),"c"],["Situação",r=>esc(B.anp.status[r.status]||"—")],["Valor da multa",r=>mlV(r.valor),"r"],["Pago",r=>r.pago==null?"—":mlV(r.pago),"r"]]}[e.f];
  const ordem=L.slice().sort((a,b)=>String(b.data||"").localeCompare(String(a.data||"")));
  box.innerHTML=`<h1 style="font-size:22px;line-height:1.25;margin:0 0 8px">${esc(e.nome)}</h1><div class="chips" style="margin:0 0 12px"><span class="chip on">${esc(ML_SETOR[e.f])}</span>${e.cnpj?`<span class="chip">CNPJ ${mlCnpj(e.cnpj)}</span>`:`<span class="chip">${e.f==="ferro"?"Identificada pela sigla da ANTT":"Sem CNPJ na fonte"}</span>`}<span class="chip">${esc(mlPeriodo(e))}</span></div>
   <div class="kpis kpis-c">${mlKpi("Autos / processos",nf(e.n),"nesta fonte")}${rot[0]?mlKpi(rot[0],mlV(e.lanc),"somado, como a fonte informa"):""}${rot[1]?mlKpi(rot[1],mlV(e.fin),"só onde a fonte informa"):""}${e.pago!=null?mlKpi("Pago",mlV(e.pago),e.f==="bcb"?"multas com situação 'paga'":"valor de pagamento registrado"):""}</div>
   <div class="panel mt"><h2>Autos e processos <small>do mais recente ao mais antigo</small></h2>${ordem.length?table(colunas,ordem):`<p class="small muted">A lista de processos desta fonte não está nesta cópia. Com o servidor do BRASIL+ no ar, aparecem todos os processos.</p>`}</div>
   ${ML_AVISO}<p class="small muted" style="margin:6px 0 10px">Fonte: ${esc(f.nome||"")}. ${esc(f.aviso||"")}</p><a class="btn" href="${esc(f.url||"#")}" target="_blank" rel="noopener">Abrir a fonte oficial</a> <a class="btn" href="#/multas/${ML_ABA_DE[e.f]}">Ver o setor</a>`}).catch(e=>{const b=$("#mlDet");if(b)b.innerHTML=rerro(e)})}});

// ===== Roubos e furtos (17/12/2026): roubo e furto de veículo, de carga e de celular, por estado, município, mês, horário e rua. Tudo vem de GET /roubos/base (app/roubos.py; scripts/crimes_patrimonio.py): Sinesp (Brasil, por estado), SSP-SP (boletins: município, horário, local, rua) e ISP-RJ (município, celular, veículos recuperados).
// Regras: as bases NÃO se somam (recortes e definições diferentes). Celular só existe no Rio. Recuperados só no Rio. Modelo de carro ou celular não existe em base aberta. Dado ausente = "não informado", nunca zero.
const RB_ABAS=[["visao","Visão geral"],["temporadas","Temporadas"],["sp","São Paulo"],["rj","Rio de Janeiro"],["fontes","Fontes e limites"]];
const RB_NOTA="Roubo não é furto: o roubo usa violência ou ameaça. Os números são de registro de ocorrência, e nem toda vítima registra. Mais registro pode significar mais denúncia, não só mais crime. Estar num ranking não indica responsabilidade de quem vive ou circula ali.";
const RB_SEM_MODELO="Nenhuma base aberta traz a marca ou o modelo do carro ou do celular roubado: esta aba não ranqueia modelos.";
let RB_C=null;
const rbBase=()=>RB_C||(RB_C=apiGet("/roubos/base").then(B=>B&&B.__gz?pqDescomprime(B.__gz):B).catch(e=>{RB_C=null;throw e}));
const RB_MES=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const RB_HORA={"A NOITE":"À noite","DE MADRUGADA":"De madrugada","PELA MANHA":"Pela manhã","A TARDE":"À tarde","EM HORA INCERTA":"Hora incerta","NULL":"Sem informação"};
const rbCap=t=>String(t||"").toLowerCase().replace(/^./,c=>c.toUpperCase());
const rbAnosCompl=ks=>{const c={};ks.forEach(k=>{const a=k.slice(0,4);c[a]=(c[a]||0)+1});return Object.keys(c).filter(a=>c[a]===12).sort()};
const rbSoma=(meses,ano,i)=>Object.keys(meses).filter(k=>k.startsWith(ano)).reduce((s,k)=>s+((meses[k]||[])[i]||0),0);
/* o ano mais novo em destaque; os antigos em cinza, do mais claro ao mais escuro (antes duas linhas tinham a mesma cor) */
const RB_CINZA=["#D5DAE1","#C3CAD4","#A9B4C2","#8C99AB","#6F7E93"];
const rbSerie=(meses,anos)=>anos.map((a,i)=>({n:a,c:i===anos.length-1?"#2F6FED":RB_CINZA[Math.max(0,RB_CINZA.length-(anos.length-1)+i)],v:RB_MES.map((_,k)=>meses[a+"-"+String(k+1).padStart(2,"0")]||0)}));
const rbPct=v=>v==null?"—":(v>0?"+":"")+nfD(v,0)+"%";
// Índice sazonal: cada mês contra a média do próprio ano, média dos anos completos (+ = acima da média do ano)
function rbSazon(serie){const anos={};Object.keys(serie).forEach(k=>{const a=k.slice(0,4);(anos[a]=anos[a]||[]).push(k)});
  const comp=Object.keys(anos).filter(a=>anos[a].length===12).sort();const soma=Array(12).fill(0);
  comp.forEach(a=>{const v=RB_MES.map((_,k)=>serie[a+"-"+String(k+1).padStart(2,"0")]||0);const med=v.reduce((x,y)=>x+y,0)/12;if(med>0)v.forEach((x,k)=>soma[k]+=(x/med-1)*100)});
  return{anos:comp,pct:soma.map(x=>comp.length?x/comp.length:null)}}
function rbTemporada(titulo,serie,rotulo){const S=rbSazon(serie);if(!S.anos.length)return`<div class="panel"><h2>${titulo}</h2><p class="small muted">Sem ano completo nesta série.</p></div>`;
  const dez=S.pct[11],top=S.pct.map((v,k)=>[k,v]).sort((a,b)=>b[1]-a[1])[0],baixo=S.pct.map((v,k)=>[k,v]).sort((a,b)=>a[1]-b[1])[0];
  return`<div class="panel"><h2>${titulo} <small>${S.anos[0]} a ${S.anos[S.anos.length-1]} (${S.anos.length} anos completos)</small></h2>
   <p class="small" style="margin:0 0 10px">${rotulo}: em <b>Dezembro</b> fica <b>${rbPct(dez)}</b> da média do ano. Mês mais alto: <b>${RB_MES[top[0]]}</b> (${rbPct(top[1])}). Mês mais baixo: <b>${RB_MES[baixo[0]]}</b> (${rbPct(baixo[1])}).</p>
   ${table([["Mês",r=>r.m],["Em relação à média do ano",r=>rbPct(r.p),"r"]],RB_MES.map((m,k)=>({m,p:S.pct[k]})))}
   <p class="small muted" style="margin:8px 0 0">Mostra quando o registro sobe, não a causa (férias, feriados, dias da semana, fiscalização). Em anos com mudança de método, a comparação perde força.</p></div>`}
const rbAviso=()=>`<p class="small muted" style="margin:10px 0 0">${RB_NOTA} ${RB_SEM_MODELO}</p>`;
const rbPorCem=(v,p)=>p?v*1e5/p:null;
const RB_MIN_MUN=100; // município com menos de 100 registros no ano: a taxa é instável (uma cidade pequena pode virar o topo)
const rbN=v=>nf(Math.round(v));

function rbVisao(el,B){
  const ano=rbAnosCompl(Object.keys(B.brasil.uf_mes.SP||{})).pop();
  if(!ano){el.innerHTML=rvazio("Sem ano completo na base.");return}
  // só estados com os 12 meses do ano entram no total e no ranking (estado parcial não é zero)
  const ufs=Object.keys(B.brasil.uf_mes).filter(uf=>rbAnosCompl(Object.keys(B.brasil.uf_mes[uf])).includes(ano));
  const tot=i=>ufs.reduce((s,uf)=>s+rbSoma(B.brasil.uf_mes[uf],ano,i),0);
  const popBR=ufs.reduce((s,uf)=>s+(B.brasil.populacao_uf[uf]||0),0);
  const rank=ufs.map(uf=>[uf,rbPorCem(rbSoma(B.brasil.uf_mes[uf],ano,0),B.brasil.populacao_uf[uf])]).filter(x=>x[1]!=null).sort((a,b)=>b[1]-a[1]);
  const mesesBR={};ufs.forEach(uf=>Object.entries(B.brasil.uf_mes[uf]).forEach(([m,v])=>{mesesBR[m]=(mesesBR[m]||0)+(v[0]||0)}));
  const anos=rbAnosCompl(Object.keys(mesesBR)).filter(a=>a>="2019");
  el.innerHTML=`<div class="kpis kpis-c">${mlKpi("Roubos de veículo em "+ano,nf(tot(0)),`${nfD(rbPorCem(tot(0),popBR),0)} por 100 mil hab.`)}${mlKpi("Furtos de veículo em "+ano,nf(tot(1)),`${nfD(rbPorCem(tot(1),popBR),0)} por 100 mil hab.`)}${mlKpi("Roubos de carga em "+ano,nf(tot(2)),`${nfD(rbPorCem(tot(2),popBR),1)} por 100 mil hab.`)}</div>
   <div class="grid g2 mt"><div class="panel"><h2>Roubo de veículo por estado <small>${ano}, por 100 mil hab.</small></h2>${hbars(rank.map(([u,v])=>[UF[u]?UF[u].nome:u,v]),{fmt:v=>nfD(v,0)})}<p class="small muted" style="margin:8px 0 0">Fonte: Sinesp (por estado). Para veículo, a base não traz município. Estados sem os 12 meses de ${ano} ficam de fora.</p></div>
   <div class="panel"><h2>Roubo de veículo no Brasil <small>registros por mês, ano a ano</small></h2>${lineChart(rbSerie(mesesBR,anos),RB_MES,{h:240,fmt:rbN})}</div></div>
   <div class="panel mt"><h2>Veja também</h2><p class="small" style="margin:0"><a href="#/roubos/temporadas">Temporadas</a> mostra em que mês cada registro sobe. <a href="#/roubos/sp">São Paulo</a> tem município, horário e rua. <a href="#/roubos/rj">Rio de Janeiro</a> tem celular e veículos recuperados.</p></div>
   ${rbAviso()}`}

function rbTemporadas(el,B){
  const ufs=Object.keys(B.brasil.uf_mes),mesesBR={};ufs.forEach(uf=>Object.entries(B.brasil.uf_mes[uf]).forEach(([m,v])=>{mesesBR[m]=(mesesBR[m]||0)+(v[0]||0)}));
  const sp=Object.fromEntries(Object.entries(B.sp.total_mes).map(([m,v])=>[m,v[0]])),spOut=Object.fromEntries(Object.entries(B.sp.total_mes).map(([m,v])=>[m,v[B.cats.sp.indexOf("roubo_outros")]]));
  const rj={};Object.values(B.rj.mun_mes).forEach(mm=>Object.entries(mm).forEach(([m,v])=>{rj[m]=(rj[m]||0)+(v[B.cats.rj.indexOf("roubo_celular")]||0)}));
  el.innerHTML=`<p class="small muted" style="margin:0 0 10px">Em que meses cada crime sobe ou desce. A barra compara o mês com a média do ano: +10% quer dizer 10% acima do normal. Não é previsão.</p>
   <div class="grid g2">${rbTemporada("Roubo de veículo no Brasil",mesesBR,"Brasil (Sinesp, todos os estados)")}${rbTemporada("Roubo de veículo em São Paulo",sp,"São Paulo (SSP-SP)")}${rbTemporada("Roubo: outros em São Paulo (inclui celular)",spOut,"São Paulo (SSP-SP)")}${rbTemporada("Roubo de celular no Rio",rj,"Rio (ISP-RJ)")}</div>
   ${rbAviso()}`}

function rbSP(el,B){
  const C=B.cats.sp,ix=k=>C.indexOf(k),ano=rbAnosCompl(Object.keys(B.sp.total_mes)).pop();
  if(!ano){el.innerHTML=rvazio("Sem ano completo na base de São Paulo.");return}
  const soma=k=>Object.keys(B.sp.total_mes).filter(m=>m.startsWith(ano)).reduce((s,m)=>s+B.sp.total_mes[m][ix(k)],0);
  const popSP=Object.entries(B.populacao).filter(([c])=>c.startsWith("35")).reduce((s,[,p])=>s+p,0);
  const serieV={};Object.entries(B.sp.total_mes).forEach(([m,v])=>{serieV[m]=v[ix("roubo_veiculo")]});
  const munRank=Object.entries(B.sp.mun_mes).map(([c,meses])=>{const v=Object.keys(meses).filter(m=>m.startsWith(ano)).reduce((s,m)=>s+(meses[m][ix("roubo_veiculo")]||0),0),p=B.populacao[c]||0;return{nome:(B.nomes[c]||["—"])[0],v,por:rbPorCem(v,p)}}).filter(r=>r.por!=null&&r.v>=RB_MIN_MUN).sort((a,b)=>b.por-a.por);
  const todosH=Object.entries(B.sp.periodo.roubo_veiculo||{}),totH=todosH.reduce((s,x)=>s+x[1],0)||1,semH=(B.sp.periodo.roubo_veiculo||{}).NULL||0;
  const porHora=todosH.filter(x=>x[0]!=="NULL").sort((a,b)=>b[1]-a[1]),infH=totH-semH;
  const porLocal=Object.entries(B.sp.local.roubo_veiculo||{}).map(([k,v])=>[rbCap(k),v]);
  const ruas=(B.sp.ruas.roubo_veiculo||[]).map(([m,b,l,n])=>({m:rbCap(m),b:rbCap(b),l:rbCap(l),n}));
  el.innerHTML=`<div class="kpis kpis-c">${mlKpi("Roubos de veículo em "+ano,nf(soma("roubo_veiculo")),`${nfD(rbPorCem(soma("roubo_veiculo"),popSP),0)} por 100 mil hab.`)}${mlKpi("Furtos de veículo em "+ano,nf(soma("furto_veiculo")),`${nfD(rbPorCem(soma("furto_veiculo"),popSP),0)} por 100 mil hab.`)}${mlKpi("Roubos de carga em "+ano,nf(soma("roubo_carga")),"registros")}${mlKpi("Roubo: outros em "+ano,nf(soma("roubo_outros")),"inclui celular, que a SSP não separa")}</div>
   <div class="grid g2 mt"><div class="panel"><h2>Roubo de veículo, mês a mês <small>registros</small></h2>${lineChart(rbSerie(serieV,rbAnosCompl(Object.keys(serieV)).slice(-4)),RB_MES,{h:240,fmt:rbN})}</div>
   <div class="panel"><h2>Em que horário <small>roubo de veículo, 2022 a 2025</small></h2>${hbars(porHora.map(([k,v])=>[RB_HORA[k]||rbCap(k),v]),{fmt:v=>nf(v)+" ("+nfD(v*100/infH,0)+"%)"})}<p class="small muted" style="margin:8px 0 0"><b>Só ${nfD(infH*100/totH,0)}% dos boletins de roubo de veículo trazem o horário</b> (${nf(infH)} de ${nf(totH)}, 2022 a 2025). A porcentagem das barras é sobre os que informaram; os demais não entram aqui.</p></div></div>
   <div class="grid g2 mt"><div class="panel"><h2>Onde acontece <small>tipo de local, roubo de veículo</small></h2>${hbars(porLocal,{fmt:v=>nf(v)})}</div>
   <div class="panel"><h2>Municípios com mais roubo de veículo <small>${ano}, por 100 mil hab.</small></h2>${table([["Município",r=>esc(r.nome)],["Registros",r=>nf(r.v),"r"],["Por 100 mil",r=>nfD(r.por,0),"r"]],munRank)}</div></div>
   <div class="panel mt"><h2>Ruas com mais roubo de veículo <small>2022 a 2025, sem número de casa</small></h2>${table([["Município",r=>esc(r.m)],["Bairro",r=>esc(r.b)],["Rua",r=>esc(r.l)],["Registros",r=>nf(r.n),"r"]],ruas)}<p class="small muted" style="margin:8px 0 0">Local onde o boletim registra o fato, não o endereço da vítima nem de quem cometeu. Mostra onde o registro se concentra, não onde é perigoso para quem mora ali.</p></div>
   ${rbAviso()}`}

function rbRJ(el,B){
  const C=B.cats.rj,ix=k=>C.indexOf(k),meses={};
  Object.values(B.rj.mun_mes).forEach(mm=>Object.entries(mm).forEach(([m,v])=>{meses[m]=meses[m]||Array(C.length).fill(0);v.forEach((x,j)=>{meses[m][j]+=x})}));
  const ano=rbAnosCompl(Object.keys(meses)).pop();
  if(!ano){el.innerHTML=rvazio("Sem ano completo na base do Rio.");return}
  const soma=k=>rbSoma(meses,ano,ix(k)),popRJ=Object.entries(B.populacao).filter(([c])=>c.startsWith("33")).reduce((s,[,p])=>s+p,0);
  const serieC={};Object.entries(meses).forEach(([m,v])=>{serieC[m]=v[ix("roubo_celular")]});
  const rank=Object.entries(B.rj.mun_mes).map(([c,mm])=>{const v=Object.keys(mm).filter(m=>m.startsWith(ano)).reduce((s,m)=>s+(mm[m][ix("roubo_celular")]||0),0),p=B.populacao[c]||0;return{nome:(B.nomes[c]||["—"])[0],v,por:rbPorCem(v,p)}}).filter(r=>r.por!=null&&r.v>=RB_MIN_MUN).sort((a,b)=>b.por-a.por);
  const rv=soma("roubo_veiculo"),rec=soma("recuperacao_veiculos");
  el.innerHTML=`<div class="kpis kpis-c">${mlKpi("Roubos de celular em "+ano,nf(soma("roubo_celular")),`${nfD(rbPorCem(soma("roubo_celular"),popRJ),0)} por 100 mil hab.`)}${mlKpi("Furtos de celular em "+ano,nf(soma("furto_celular")),`${nfD(rbPorCem(soma("furto_celular"),popRJ),0)} por 100 mil hab.`)}${mlKpi("Roubos de veículo em "+ano,nf(rv),`${nfD(rbPorCem(rv,popRJ),0)} por 100 mil hab.`)}${mlKpi("Veículos recuperados em "+ano,nf(rec),rv?`${nfD(rec*100/rv,0)} para cada 100 roubos de veículo (não é o mesmo carro)`:"sem roubo de veículo no período")}</div>
   <div class="grid g2 mt"><div class="panel"><h2>Roubo de celular, mês a mês <small>registros</small></h2>${lineChart(rbSerie(serieC,rbAnosCompl(Object.keys(serieC)).slice(-4)),RB_MES,{h:240,fmt:rbN})}</div>
   <div class="panel"><h2>Municípios com mais roubo de celular <small>${ano}, por 100 mil hab.</small></h2>${table([["Município",r=>esc(r.nome)],["Registros",r=>nf(r.v),"r"],["Por 100 mil",r=>nfD(r.por,0),"r"]],rank)}</div></div>
   <div class="panel mt"><h2>Veículos recuperados <small>Rio, ${ano}</small></h2><p class="small" style="margin:0">Foram recuperados ${nf(rec)} veículos, contra ${nf(rv)} roubos de veículo no mesmo ano. São quantidades de registro: um carro roubado em um ano pode ser recuperado em outro, e nem todo recuperado foi roubado no mesmo período. Não há essa informação para São Paulo nem para os outros estados na base usada.</p></div>
   ${rbAviso()}`}

function rbFontes(el,B){
  const F=B.fontes,anos=a=>Array.isArray(a)?a.join(", "):a;
  el.innerHTML=`<div class="panel"><h2>De onde vem cada número</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.6">
   <li><b>${esc(F.sinesp.nome)}</b>. Anos com dado: ${esc(anos(F.sinesp.anos))}. Roubo e furto de veículo e roubo de carga, por estado e mês (abrangência estadual; Polícia Federal fica de fora). <a href="${esc(F.sinesp.url)}" target="_blank" rel="noopener">Abrir a fonte</a>.</li>
   <li><b>${esc(F.sp.nome)}</b>. Anos: ${esc(anos(F.sp.anos))}, ${nf(F.sp.linhas)} boletins lidos. Município, horário, tipo de local, bairro e rua. <a href="https://www.ssp.sp.gov.br/estatistica" target="_blank" rel="noopener">Abrir a fonte</a>.</li>
   <li><b>${esc(F.rj.nome)}</b>. Anos: ${esc(F.rj.anos)}. Município, celular e veículos recuperados. <a href="${esc(F.rj.url)}" target="_blank" rel="noopener">Abrir a fonte</a>.</li>
   <li><b>${esc(F.populacao.nome)}</b>. Usada para as taxas por 100 mil habitantes.</li></ul></div>
   <div class="panel mt"><h2>O que não existe em base aberta</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.6">
   <li>Marca e modelo de carro roubado ou furtado: não há base aberta com isso. Quem publica ranking desses modelos usa dados de seguradoras, e aqui isso não entra.</li>
   <li>Marca e modelo de celular: não há base aberta. O Sinesp e a SSP-SP não separam o celular por aparelho.</li>
   <li>Celular em São Paulo e nos outros estados: a SSP-SP e o Sinesp não separam celular. Só o Rio separa.</li>
   <li>Veículos recuperados fora do Rio: não há na base usada.</li>
   <li>Município no roubo de veículo do Sinesp: não vem (a base traz "não informado"), por isso o quadro de veículo é por estado.</li></ul></div>
   <div class="panel mt"><h2>Como os números são lidos</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.6">
   <li>Cada base tem o seu recorte. Os totais de uma não se somam aos de outra.</li>
   <li>Taxas por 100 mil habitantes usam a população do Censo 2022. Anos anteriores usam a mesma população.</li>
   <li>Ano sem os 12 meses fica fora das comparações e dos índices de temporada.</li>
   <li>Dado de ${esc(B.gerado_em?new Date(B.gerado_em).toLocaleDateString("pt-BR"):"data não informada")}.</li></ul>${rbAviso()}</div>`}

P.roubos=(aba)=>{aba=RB_ABAS.some(a=>a[0]===aba)?aba:"visao";
 return{html:`<div class="ph"><div><h1>Roubos e furtos</h1><p>Roubos de carro, de carga e de celular: quantos são, onde e em que época sobem.</p></div></div><div class="tabs" style="margin-top:0">${RB_ABAS.map(a=>`<a class="tabl ${a[0]===aba?"on":""}" href="#/roubos/${a[0]}">${a[1]}</a>`).join("")}</div><div id="rbV">${API.on?rload():`<div class="rbanner">A aba Roubos e furtos aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`}</div>`,
  mount(){if(!API.on)return;rbBase().then(B=>{const v=$("#rbV");if(!v)return;({visao:rbVisao,temporadas:rbTemporadas,sp:rbSP,rj:rbRJ,fontes:rbFontes})[aba](v,B);if(typeof pilulas==="function")pilulas()}).catch(e=>{const v=$("#rbV");if(v)v.innerHTML=e.status===404?`<div class="rbanner">Os dados de roubos e furtos ainda não foram gerados. Quando o robô terminar, esta aba se preenche sozinha.</div>`:rerro(e)})}}};

// ===== Artistas e famosos (25/11/2026): pessoas brasileiras por profissão. Tudo vem de GET /famosos/base (app/famosos.py, scripts/famosos.py: Wikidata + Deezer) e é filtrado no navegador.
// NÃO existe base aberta de horas ouvidas por artista: o ranking de música usa fãs no Deezer e seguidores com data. Seguidores de redes diferentes nunca se somam. Dado ausente = "não informado".
const FM_ABAS=[["musicos","Músicos"],["atores","Atores"],["dubladores","Dubladores"],["arquitetos","Arquitetos"],["engenheiros","Engenheiros"],["redes","Redes sociais"],["profissoes","Outras profissões"]];
const FM_GRUPO={musicos:"musico",atores:"ator",dubladores:"dublador",arquitetos:"arquiteto",engenheiros:"engenheiro",redes:"rede"};
const FM_REDE={yt:["YouTube","inscritos"],ig:["Instagram","seguidores"],x:["X","seguidores"],tt:["TikTok","seguidores"],fb:["Facebook","seguidores"],sp:["Spotify","seguidores"]};
const FM_LINK={ig:u=>`https://www.instagram.com/${encodeURIComponent(u)}/`,yt:u=>`https://www.youtube.com/channel/${encodeURIComponent(u)}`,x:u=>`https://x.com/${encodeURIComponent(u)}`,tt:u=>`https://www.tiktok.com/@${encodeURIComponent(u)}`,fb:u=>`https://www.facebook.com/${encodeURIComponent(u)}`,sp:u=>`https://open.spotify.com/artist/${encodeURIComponent(u)}`};
const FM_ORD={musicos:[["dz","Mais fãs no Deezer"],["ig","Mais seguidores no Instagram"],["yt","Mais inscritos no YouTube"],["sp","Mais seguidores no Spotify"],["s","Mais conhecidos (idiomas na Wikipédia)"],["az","Ordem alfabética"],["jov","Mais jovens"]],
 redes:[["ig","Mais seguidores no Instagram"],["yt","Mais inscritos no YouTube"],["tt","Mais seguidores no TikTok"],["x","Mais seguidores no X"],["s","Mais conhecidos (idiomas na Wikipédia)"],["az","Ordem alfabética"],["jov","Mais jovens"]],
 outros:[["s","Mais conhecidos (idiomas na Wikipédia)"],["ig","Mais seguidores no Instagram"],["yt","Mais inscritos no YouTube"],["az","Ordem alfabética"],["jov","Mais jovens"]]};
let FM_C=null;
function fmBase(){if(!FM_C)FM_C=apiGet("/famosos/base").then(B=>B&&B.__gz?pqDescomprime(B.__gz):B).then(B=>{B.P=B.p;B.M=new Map(B.p.map(p=>[p.q,p]));return B}).catch(e=>{FM_C=null;throw e});return FM_C}
const fmN=v=>v==null?"não informado":v>=1e6?(v/1e6).toLocaleString("pt-BR",{maximumFractionDigits:1})+" mi":v>=1e4?Math.round(v/1e3).toLocaleString("pt-BR")+" mil":nf(v);
const fmData=d=>d?String(d).slice(0,10).split("-").reverse().join("/"):"";
const fmUF=u=>u?(UF[u]?UF[u].nome:u):"";
const fmBusca=(p)=>p.bq||(p.bq=snapNorm([p.n,(p.oc||[]).join(" "),(p.ge||[]).join(" "),p.d||"",p.c||""].join(" ")));
const fmSEM_API=`<div class="rbanner">A aba Artistas e famosos aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`;
const fmVAZIO=`<div class="rbanner">Os dados de artistas e famosos ainda estão sendo coletados. Quando o robô terminar, esta aba se preenche sozinha.</div>`;
function fmMetrica(p,ord){
 if(ord==="s")return{v:p.s,rot:"idiomas na Wikipédia"};
 if(ord==="dz"&&p.dz)return{v:p.dz[0],rot:`fãs no Deezer · ${fmData(p.dz[1])}`};
 if(FM_REDE[ord]&&p.rs&&p.rs[ord])return{v:p.rs[ord][0],rot:`${FM_REDE[ord][1]} no ${FM_REDE[ord][0]} · ${fmData(p.rs[ord][1])}`};
 return null}
const fmOrdena=(l,ord)=>{const k=ord==="s"?p=>p.s:ord==="jov"?p=>p.a||0:p=>{const m=fmMetrica(p,ord);return m?m.v:-1};
 if(ord==="az")return l.slice().sort((a,b)=>a.n.localeCompare(b.n,"pt"));
 return l.slice().sort((a,b)=>k(b)-k(a)||b.s-a.s)};
const FM_FOTO={};
function fmFotoArq(n){if(!FM_FOTO[n])FM_FOTO[n]=apiGet("/famosos/fotos/"+n).catch(()=>({}));return FM_FOTO[n]}
/* foto quadrada (Wikimedia Commons, licença livre): o avatar com iniciais vira a foto quando o arquivo de fotos chega; o crédito fica no title, no perfil e em "Créditos das fotos" */
function fmFotosAplica(){const ns=new Set();document.querySelectorAll("[data-fq]:not([data-ok])").forEach(e=>ns.add(e.dataset.ft));
 ns.forEach(n=>fmFotoArq(n).then(F=>{document.querySelectorAll(`[data-fq][data-ft="${n}"]:not([data-ok])`).forEach(e=>{const f=F[e.dataset.fq];if(!f)return;e.dataset.ok="1";
  const S=F.__sprite;
  if(typeof f[0]==="number"&&S){/* cópia estática: uma folha de miniaturas; o quadrado mostra só a posição da pessoa (porcentagens: vale em qualquer tamanho) */
   const c=f[0]%S.cols,r=Math.floor(f[0]/S.cols);e.textContent="";
   e.style.backgroundImage=`url("${S.url}")`;e.style.backgroundSize=`${S.cols*100}% ${S.rows*100}%`;e.style.backgroundPosition=`${S.cols>1?c/(S.cols-1)*100:0}% ${S.rows>1?r/(S.rows-1)*100:0}%`;e.style.backgroundRepeat="no-repeat"}
  else e.innerHTML=`<img src="data:image/webp;base64,${f[0]}" alt="" decoding="async">`;
  e.classList.add("fm-foto");e.title=`Foto: ${f[1]||"autor não informado"} · ${f[2]} · Wikimedia Commons`;
  const c=e.parentElement&&e.parentElement.querySelector("#fmCredDet");if(c)c.innerHTML=fmCredito(f)})}))}
const fmCredito=f=>`Foto: ${esc(f[1]||"autor não informado")} · <a href="${esc(f[3]||"https://creativecommons.org")}" target="_blank" rel="noopener">${esc(f[2])}</a> · <a href="${esc(f[4])}" target="_blank" rel="noopener">Wikimedia Commons</a>`;
function fmAv(p,g){const h=hs(p.n)%360,i=p.n.split(/\s+/).filter(w=>/^\p{L}/u.test(w)).map(w=>w[0]).slice(0,2).join("").toUpperCase();
 return`<span class="fm-av${g?" fm-av-g":""}"${p.ft!=null?` data-fq="${p.q}" data-ft="${p.ft}"`:""} aria-hidden="true" style="background:hsl(${h} 70% 90%);color:hsl(${h} 45% 28%)">${esc(i)}</span>`}
const fmVida=p=>p.m?`${p.a||"?"} – ${p.m}`:p.a?`nasceu em ${p.a}`:"";
const fmUnicas=l=>l.filter((o,i)=>l.findIndex(x=>x[0]===o[0])===i);
const fmNomesObra=(l,n)=>fmUnicas(l).slice(0,n).map(o=>`<b>${esc(o[0])}</b>${o[1]?` <span class="muted">(${o[1]})</span>`:""}`).join(", ");
/* a linha de destaque depende da aba (a mesma pessoa pode ser músico e ator): dublador de quê, principais obras, mais conhecido por… Só o que o Wikidata registra */
function fmDestaque(p,grupo){const ob=p.ob||[];
 if(grupo==="dublador"){const v=ob.filter(o=>o[2]==="voz");return v.length?`Dublador de ${fmNomesObra(v,3)}`:`Dublador <span class="muted">· personagens não informados no Wikidata</span>`}
 if(grupo==="arquiteto"||grupo==="engenheiro"){const o=ob.filter(x=>x[2]==="projeto"||x[2]==="obra notável");return o.length?`Principais obras: ${fmNomesObra(o,2)}`:`<span class="muted">Obras não informadas no Wikidata</span>`}
 if(grupo==="musico"){const o=ob.filter(x=>x[2]==="música"||x[2]==="obra notável");return o.length?`Mais conhecido por: ${fmNomesObra(o,1)}`:""}
 if(grupo==="ator"){const o=ob.filter(x=>x[2]==="atuação");return o.length?`Mais conhecido por: ${fmNomesObra(o,2)}`:""}
 return ob.length?`Obra mais conhecida: ${fmNomesObra(ob,1)}`:""}
function fmCartao(p,ord,grupo){const m=fmMetrica(p,ord),loc=p.c&&p.u?`${p.c} (${p.u})`:fmUF(p.u)||p.c||"",dest=fmDestaque(p,grupo);
 return`<a class="fm-card" href="#/famoso/${p.q}">${fmAv(p)}<div class="fm-b"><div class="fm-t">${esc(p.n)}</div>
 <div class="fm-m">${[fmVida(p),loc].filter(Boolean).map(esc).join(" · ")}</div>
 <div class="fm-m">${esc((p.oc||[]).slice(0,3).join(" · "))}</div>
 ${p.ge&&p.ge.length?`<div class="fm-g">${p.ge.slice(0,4).map(g=>`<span class="chip">${esc(g)}</span>`).join("")}</div>`:""}
 ${dest?`<div class="fm-d">${dest}</div>`:""}</div>
 <div class="fm-v">${m?`<b>${fmN(m.v)}</b><small>${esc(m.rot)}</small>`:`<small>sem esse número na fonte</small>`}</div></a>`}
function fmContaPor(lista,chave){const o={};lista.forEach(p=>{(Array.isArray(chave(p))?chave(p):[chave(p)]).filter(Boolean).forEach(k=>{o[k]=(o[k]||0)+1})});return o}

/* "Créditos das fotos": quem aparece na lista atual e já tem foto carregada, com autor, licença (link) e a página do arquivo no Commons */
function fmCredPinta(l){const box=$("#fmCredT");if(!box)return;const com=l.filter(p=>p.ft!=null);
 const ns=[...new Set(com.map(p=>p.ft))];Promise.all(ns.map(n=>fmFotoArq(n))).then(Fs=>{const F=Object.assign({},...Fs),linhas=com.filter(p=>F[p.q]).map(p=>[p,F[p.q]]);
  const el=$("#fmCredT");if(!el)return;el.innerHTML=linhas.length?table([["Pessoa",r=>`<a href="#/famoso/${r[0].q}">${esc(r[0].n)}</a>`],["Autor da foto",r=>esc(r[1][1]||"não informado")],["Licença",r=>`<a href="${esc(r[1][3]||"https://creativecommons.org")}" target="_blank" rel="noopener">${esc(r[1][2])}</a>`,"c"],["Arquivo",r=>`<a href="${esc(r[1][4])}" target="_blank" rel="noopener">Commons</a>`,"c"]],linhas)+`<p class="small muted" style="margin:8px 0 0">Fotos do Wikimedia Commons, escolhidas pelo Wikidata como imagem principal da pessoa. ${nf(linhas.length)} de ${nf(l.length)} pessoas da lista têm foto; as outras aparecem com as iniciais.</p>`:`<p class="small muted" style="margin:0">Nenhuma foto nesta lista.</p>`})}
function fmTela(el,D,aba){
 const ehProf=aba==="profissoes",grupos=Object.entries(D.grupos).filter(([k])=>k.startsWith("prof:")).sort((a,b)=>b[1].n-a[1].n);
 const f={q:"",uf:"",ge:"",oc:"",vida:"",pr:grupos.length?grupos[0][0]:"",ord:""};
 const ordens=FM_ORD[aba]||FM_ORD.outros;f.ord=ordens[0][0];
 const base=()=>ehProf?D.P.filter(p=>p.g.includes(f.pr)):D.P.filter(p=>p.g.includes(FM_GRUPO[aba]));
 const op=(l,v,s)=>`<option value="${esc(v)}"${String(v)===String(s)?" selected":""}>${esc(l)}</option>`;
 const B0=base(),ehMus=aba==="musicos";
 const ufs=[...new Set(D.P.map(p=>p.u).filter(Boolean))].sort();
 el.innerHTML=`<div id="fmKp"></div><div class="grid g2 mt"><div class="panel"><h2 id="fmRankT">Ranking</h2><div id="fmRank"></div></div><div class="panel"><h2 id="fmCompT"></h2><div id="fmComp"></div></div></div>
  <div class="grid g2 mt" style="align-items:start"><div class="panel"><h2>De onde vêm <small>estado de nascimento, como registrado no Wikidata</small></h2><div id="fmMapa"></div></div><div class="panel como-ler"><details><summary>Como ler estes números</summary><ul class="small" style="margin:0;padding-left:18px;line-height:1.6">
   ${ehMus?`<li><b>Não existe base aberta de horas ouvidas por artista.</b> Spotify, YouTube Music e Apple Music não publicam esse número. O ranking usa os <b>fãs no Deezer</b> (a API pública do Deezer, ligada pela identidade do artista no Wikidata) e os seguidores que o Wikidata guarda, cada um com a data.</li>`:`<li>O ranking usa números que bases abertas publicam: seguidores guardados no Wikidata (cada um com a data) ou o número de idiomas em que a Wikipédia tem um artigo sobre a pessoa. <b>Não é ranking de talento nem de audiência total.</b></li>`}
   <li>Seguidores de redes diferentes não se somam: muita gente aparece em várias. O número é o do dia registrado, não o de hoje.</li>
   <li>O estado é o de <b>nascimento</b>, não o de moradia. Quem não tem local de nascimento no Wikidata fica de fora do mapa.</li>
   <li>O Wikidata é feito por voluntários e é incompleto: quem não aparece, ou aparece sem um dado, não deixou de existir. Dado que falta é "não informado", nunca zero.</li>
   <li>Fonte: <a href="https://www.wikidata.org" target="_blank" rel="noopener">Wikidata</a> (CC0)${ehMus?` e <a href="https://developers.deezer.com/api" target="_blank" rel="noopener">API do Deezer</a>`:""}. Atualizado em ${esc(fmData(D.gerado))}.</li></ul></details></div></div>
  <div class="panel mt"><div class="filters" id="fmF" style="flex-wrap:wrap"><input id="fmQ" type="search" placeholder="Pesquisar por nome, profissão, gênero ou cidade" style="flex:1;min-width:220px" autocomplete="off">
   ${ehProf?`<select id="fmPR" data-pill="Profissão" data-titulo="Profissão">${grupos.map(([k,v])=>op(`${v.nome} · ${nf(v.n)}`,k,f.pr)).join("")}</select>`:""}
   <select id="fmUF" data-pill="Estado" data-titulo="Estado de nascimento">${op("Todos os estados","",f.uf)}${ufs.map(u=>op(fmUF(u),u,f.uf)).join("")}</select>
   ${ehMus?`<select id="fmGE" data-pill="Gênero" data-titulo="Gênero musical"></select>`:`<select id="fmOC" data-pill="Ocupação" data-titulo="Ocupação"></select>`}
   <select id="fmVI" data-pill="Mostrar" data-titulo="Mostrar">${op("Vivos e falecidos","",f.vida)}${op("Só vivos","vivo",f.vida)}${op("Só falecidos","morto",f.vida)}</select>
   <select id="fmOR" data-pill="Ordem" data-titulo="Ordem">${ordens.map(o=>op(o[1],o[0],f.ord)).join("")}</select></div>
   <p id="fmRes" class="small" style="margin:10px 0"></p><div id="fmLista"></div>
   <details id="fmCred" class="small" style="margin-top:14px"><summary style="cursor:pointer"><b>Créditos das fotos</b> <span class="muted">· autor e licença de cada foto (Wikimedia Commons)</span></summary><div id="fmCredT" style="margin-top:8px"></div></details></div>`;
 const preencheFiltros=()=>{const b=base();
  if(ehMus){const g=Object.entries(fmContaPor(b,p=>p.ge)).sort((a,b)=>b[1]-a[1]).slice(0,40);$("#fmGE").innerHTML=op("Todos os gêneros","",f.ge)+g.map(([k,n])=>op(`${k} · ${nf(n)}`,k,f.ge)).join("")}
  else{const o=Object.entries(fmContaPor(b,p=>p.oc)).sort((a,c)=>c[1]-a[1]).slice(0,30);$("#fmOC").innerHTML=op("Todas as ocupações","",f.oc)+o.map(([k,n])=>op(`${k} · ${nf(n)}`,k,f.oc)).join("")}};
 const pinta=()=>{const b=base(),t=snapNorm(f.q).split(/\s+/).filter(Boolean);
  const l=b.filter(p=>(!f.uf||p.u===f.uf)&&(!f.ge||(p.ge||[]).includes(f.ge))&&(!f.oc||(p.oc||[]).includes(f.oc))&&(!f.vida||(f.vida==="vivo"?!p.m:!!p.m))&&t.every(x=>fmBusca(p).includes(x)));
  const ord=fmOrdena(l,f.ord),comNum=l.filter(p=>fmMetrica(p,f.ord)).length;
  $("#fmKp").innerHTML=`<div class="kpis kpis-c"><div class="kpi"><span>${ehProf?esc(D.grupos[f.pr].nome):esc(FM_ABAS.find(a=>a[0]===aba)[1])}</span><strong>${nf(b.length)}</strong><em>pessoas com registro no Wikidata</em></div>
   <div class="kpi"><span>Com estado de nascimento</span><strong>${nf(b.filter(p=>p.u).length)}</strong><em>aparecem no mapa</em></div>
   <div class="kpi"><span>${ehMus?"Com fãs no Deezer":"Com seguidores registrados"}</span><strong>${nf(b.filter(p=>ehMus?p.dz:p.rs).length)}</strong><em>${ehMus?"número lido na API do Deezer":"número e data no Wikidata"}</em></div></div>`;
  const topo=ord.filter(p=>fmMetrica(p,f.ord)).slice(0,10),metR=FM_REDE[f.ord];
  const rotOrd=(ordens.find(o=>o[0]===f.ord)||[])[1]||"";
  $("#fmRankT").innerHTML=`Ranking <small>${esc(rotOrd)}</small>`;
  $("#fmRank").innerHTML=topo.length?hbars(topo.map(p=>[p.n,fmMetrica(p,f.ord).v]),{fmt:fmN})+`<p class="small muted" style="margin:8px 0 0">${f.ord==="dz"?"Fãs no Deezer, lidos em "+esc(fmData(D.gerado))+".":f.ord==="s"?"Número de idiomas em que a Wikipédia tem um artigo sobre a pessoa: mede projeção, não audiência nem talento.":`Seguidores no ${metR?esc(metR[0]):"serviço"} como o Wikidata registra; a data de cada um fica no perfil.`} ${nf(comNum)} de ${nf(l.length)} pessoas da lista têm esse número.</p>`:rvazio(f.ord==="s"||f.ord==="az"||f.ord==="jov"?"Escolha uma ordem por fãs ou seguidores para ver o ranking.":"Nenhuma pessoa da lista tem esse número na fonte.");
  if(ehMus){const g=Object.entries(fmContaPor(l,p=>p.ge)).sort((a,b)=>b[1]-a[1]).slice(0,10),n=l.filter(p=>p.ge&&p.ge.length).length;
   $("#fmCompT").innerHTML=`Gêneros mais citados <small>${nf(n)} de ${nf(l.length)} músicos têm gênero no Wikidata</small>`;
   $("#fmComp").innerHTML=g.length?pbars(g.map(([k,c])=>[k,Math.round(c/n*1000)/10]))+`<p class="small muted" style="margin:8px 0 0">Um artista pode ter vários gêneros: por isso as barras não somam 100%.</p>`:rvazio("Sem gênero informado nesta lista.")}
  else{const o=Object.entries(fmContaPor(l,p=>p.oc)).sort((a,b)=>b[1]-a[1]).slice(0,10);
   $("#fmCompT").innerHTML=`Ocupações mais citadas <small>a mesma pessoa pode ter várias</small>`;
   $("#fmComp").innerHTML=o.length?hbars(o,{fmt:nf}):rvazio("Sem ocupação informada nesta lista.")}
  const porUF=fmContaPor(l,p=>p.u);$("#fmMapa").innerHTML=Object.keys(porUF).length?mapaValores(porUF,n=>nf(n)+(n===1?" pessoa":" pessoas")):rvazio("Sem estado de nascimento nesta lista.");
  $("#fmRes").innerHTML=`<b>${nf(l.length)}</b> ${l.length===1?"pessoa":"pessoas"}${f.uf?` nascidas em ${esc(fmUF(f.uf))}`:""}`;
  opLista($("#fmLista"),ord,p=>fmCartao(p,f.ord,ehProf?f.pr:FM_GRUPO[aba]),30,()=>{fmFotosAplica();fmCredPinta(l)})};
 const liga=(id,k,antes)=>{const e=$(id);if(e)e.onchange=()=>{f[k]=e.value;if(antes)antes();pinta()}};
 preencheFiltros();
 [["#fmUF","uf"],["#fmGE","ge"],["#fmOC","oc"],["#fmVI","vida"],["#fmOR","ord"]].forEach(([i,k])=>liga(i,k));
 liga("#fmPR","pr",()=>{f.ge="";f.oc="";preencheFiltros();if(typeof pilulas==="function")pilulas()});
 let tm=null;$("#fmQ").oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{f.q=e.target.value;pinta()},200)};
 if(typeof pilulas==="function")pilulas();pinta()}

P.famosos=(aba)=>{aba=FM_ABAS.some(a=>a[0]===aba)?aba:"musicos";
 return{html:`<div class="ph"><div><h1>Artistas e famosos</h1><p>Músicos, atores, dubladores e outros brasileiros conhecidos, por profissão e estado.</p></div></div><div class="tabs" id="fmTabs" style="margin-top:0">${FM_ABAS.map(a=>`<a class="tabl ${a[0]===aba?"on":""}" href="#/famosos/${a[0]}">${a[1]}</a>`).join("")}</div><div id="fmV">${API.on?rload():fmSEM_API}</div>`,
  mount(){if(!API.on)return;fmBase().then(D=>{const v=$("#fmV");if(!v)return;fmTela(v,D,aba);if(typeof pilulas==="function")pilulas()}).catch(e=>{const v=$("#fmV");if(v)v.innerHTML=e.status===404?fmVAZIO:rerro(e)})}}};

function fmObras(lista,vazio){return lista&&lista.length?`<ul class="fm-ob">${lista.map(o=>`<li><b>${esc(o[0])}</b>${o[1]?` <span class="muted">(${o[1]})</span>`:""} <span class="chip">${esc(o[2])}</span></li>`).join("")}</ul>`:`<p class="small muted" style="margin:0">${vazio}</p>`}
P.famoso=(q)=>({html:`<div id="fmDet">${rload()}</div>`,mount(){fmBase().then(D=>{const box=$("#fmDet");if(!box)return;const p=D.M.get(q);if(!p){box.innerHTML=rvazio("Pessoa não encontrada.");return}
  const lin=(t,v)=>v?`<div><span>${t}</span>${v}</div>`:"";
  const gr=p.g.map(g=>D.grupos[g]?D.grupos[g].nome:g);
  const redes=Object.entries(p.rs||{}).sort((a,b)=>b[1][0]-a[1][0]);
  const kp=[];
  if(p.dz)kp.push(`<div class="kpi"><span>Fãs no Deezer</span><strong>${fmN(p.dz[0])}</strong><em>lido em ${fmData(p.dz[1])}</em></div>`);
  redes.forEach(([r,v])=>kp.push(`<div class="kpi"><span>${FM_REDE[r][0]} · ${FM_REDE[r][1]}</span><strong>${fmN(v[0])}</strong><em>dado de ${fmData(v[1])}</em></div>`));
  kp.push(`<div class="kpi"><span>Projeção</span><strong>${p.s}</strong><em>${p.s===1?"idioma":"idiomas"} com artigo na Wikipédia</em></div>`);
  const links=[];
  if(p.wp)links.push(`<a class="btn" href="https://pt.wikipedia.org/wiki/${encodeURIComponent(p.wp.replace(/ /g,"_"))}" target="_blank" rel="noopener">Wikipédia</a>`);
  links.push(`<a class="btn" href="https://www.wikidata.org/wiki/${esc(p.q)}" target="_blank" rel="noopener">Wikidata</a>`);
  if(p.dz&&p.dz[2])links.push(`<a class="btn" href="https://www.deezer.com/artist/${encodeURIComponent(p.dz[2])}" target="_blank" rel="noopener">Deezer</a>`);
  Object.entries(p.ct||{}).forEach(([r,u])=>{if(FM_LINK[r])links.push(`<a class="btn" href="${FM_LINK[r](u)}" target="_blank" rel="noopener">${FM_REDE[r][0]}</a>`)});
  const tem=p.g.includes("ator")||p.g.includes("dublador"),mus=p.g.includes("musico"),arq=p.g.includes("arquiteto")||p.g.includes("engenheiro");
  const rotObra=mus?"Álbuns, singles e músicas":tem?"Trabalhos (filmes, séries, novelas)":arq?"Projetos":"Obras";
  box.innerHTML=`<div style="display:flex;gap:14px;align-items:center;margin:0 0 10px">${fmAv(p,true)}<div><h1 style="font-size:22px;line-height:1.25;margin:0">${esc(p.n)}</h1>${p.d?`<p class="small muted" style="margin:2px 0 0">${esc(p.d)}</p>`:""}${p.ft!=null?`<p id="fmCredDet" class="small muted" style="margin:4px 0 0"></p>`:""}</div></div>
   <div class="chips" style="margin:0 0 12px">${gr.map(g=>`<span class="chip on">${esc(g)}</span>`).join("")}${(p.oc||[]).slice(0,5).map(o=>`<span class="chip">${esc(o)}</span>`).join("")}${(p.ge||[]).map(g=>`<span class="chip">${esc(g)}</span>`).join("")}</div>
   <div class="kpis kpis-c">${kp.join("")}</div>
   <div class="facts" style="margin-top:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
    ${lin("Nascimento",p.a?`${p.a}`:"não informado")}${p.m?lin("Falecimento",`${p.m}`):""}
    ${lin("Naturalidade",p.c||p.u?esc([p.c,fmUF(p.u)].filter(Boolean).join(" · ")):"não informada")}
    ${lin("Gêneros",p.ge&&p.ge.length?p.ge.map(esc).join(", "):"não informado")}
    ${lin("Prêmios registrados",p.pr?`${p.pr[0]} no Wikidata${p.pr[1].length?` (entre eles: ${p.pr[1].map(esc).join("; ")})`:""}`:"nenhum registrado")}</div>
   <div class="grid g2 mt"><div class="panel"><h2>${rotObra} <small>mais conhecidos</small></h2>${fmObras(p.ob,"O Wikidata não registra obras desta pessoa.")}</div>
    <div class="panel"><h2>${rotObra} <small>mais recentes que o Wikidata registra</small></h2>${fmObras(p.ob2,"Sem obra com data registrada.")}</div></div>
   <p class="small muted" style="margin:14px 0 8px">Os números de seguidores são os que o Wikidata guarda, cada um com a data em que foi anotado; não são de hoje. ${p.dz?`Os fãs no Deezer foram lidos na API do Deezer em ${fmData(p.dz[1])}. `:""}Não existe fonte aberta de horas ouvidas. "Mais conhecidos" = obras com mais idiomas na Wikipédia; "mais recentes" depende do que os voluntários do Wikidata já cadastraram.</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap">${links.join("")}</div>`;fmFotosAplica()}).catch(e=>{const b=$("#fmDet");if(b)b.innerHTML=rerro(e)})}});

// ===== Pesquisas (25/11/2026): projetos de pesquisa financiados com dinheiro público. Tudo vem de GET /pesquisas/base (app/pesquisas.py, scripts/pesquisas.py) e é filtrado no navegador.
// Valor é sempre do tipo que a fonte diz (FAPEMIG: contratado; INT: pactuado) e os tipos nunca são somados no mesmo número. Dado ausente = "não informado".
const PQ_ABAS=[["visao","Visão geral"],["projetos","Projetos"],["instituicoes","Instituições"],["fontes","Fontes e limites"]];
const PQ_QUAIS=[["pesq","Pesquisas"],["emp","Empresas (subvenção da FINEP)"],["sede","Termos e programas da própria FAPEMIG"],["tudo","Tudo"]];
let PQ_C=null,PQ_PRE=null;
const pqDescomprime=b64=>gzAbre(b64);
function pqBase(){if(!PQ_C)PQ_C=apiGet("/pesquisas/base").then(B=>B&&B.__gz?pqDescomprime(B.__gz):B).then(B=>{if(B.cols){B.p=B.cols[0].map((_,i)=>B.cols.map(c=>c[i]));delete B.cols}
  const I=B.inst.map((x,i)=>({i,nome:x[0],sigla:x[1],uf:x[2],tipo:x[3]}));
  const L=B.p.map((p,id)=>{const f=B.fontes[p[0]];return{id,fid:f.id,tipo:f.tipo_valor,ano:p[1],proc:p[2],tit:p[3],pesq:p[4],ie:p[5],ig:p[6],area:p[7]==null?null:B.areas[p[7]],
    cham:p[8]==null?null:B.chamadas[p[8]],modal:p[9]==null?null:B.modalidades[p[9]],v:p[10],ini:p[11],fim:p[12],sede:p[13]===1,emp:p[13]===2,g:p[13]===1?"sede":p[13]===2?"emp":"pesq",ex:p[14],pago:p[15]==null?null:p[15],uf:I[p[5]].uf,bq:null}});
  return{B,I,L,F:B.fontes}}).catch(e=>{PQ_C=null;throw e});return PQ_C}
const pqBusca=(p,D)=>p.bq||(p.bq=snapNorm([p.tit,p.pesq,p.proc,D.I[p.ie].nome,D.I[p.ie].sigla,p.area].filter(Boolean).join(" ")));
const pqNome=i=>i.sigla&&i.sigla.toUpperCase()!==i.nome.toUpperCase()?`${i.nome} (${i.sigla})`:i.nome;
const pqPct=(a,b)=>b>0&&a!=null?Math.round(a/b*1000)/10:null;
const pqPctTxt=v=>v==null?"não informado":v.toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
const pqLib=(lista)=>{const c=lista.filter(p=>p.pago!=null);return{n:c.length,pago:c.reduce((a,p)=>a+p.pago,0),base:c.reduce((a,p)=>a+(p.v||0),0)}};
const pqData=d=>d?String(d).slice(0,10).split("-").reverse().join("/"):"não informado";
const pqVal=v=>v==null?"não informado":brlC(v);
const pqCurto=v=>v==null?"não informado":brl(v);
function pqSoma(lista,chave){const o={};lista.forEach(p=>{const k=chave(p),a=o[k]||(o[k]={n:0,valor:0,sem:0});a.n++;if(p.v==null)a.sem++;else a.valor+=p.v});return o}
const pqTipoTxt=t=>t==="pactuado"?"pactuado":t==="nd"?"valor não publicado":"contratado";
function pqFonteCurta(f){return f.nome.split(" — ")[0]}
const pqTotais=(lista,D)=>{const s=pqSoma(lista,p=>p.tipo);return Object.keys(s).filter(t=>t!=="nd").sort().map(t=>`<b>${pqCurto(s[t].valor)}</b> ${pqTipoTxt(t)}${s[t].sem?` <span class="muted">(${nf(s[t].sem)} sem valor informado)</span>`:""}`).join(" · ")};
const PQ_SEM_API=`<div class="rbanner">A aba Pesquisas aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`;
const PQ_VAZIO=`<div class="rbanner">Os dados de pesquisas ainda estão sendo coletados. Quando o robô terminar, esta aba se preenche sozinha.</div>`;
function pqCartao(p,D){const i=D.I[p.ie],meta=[p.pesq?esc(p.pesq):"pesquisador não informado",`<b>${esc(i.sigla||i.nome)}</b>${i.uf?" · "+i.uf:""}`,p.area?esc(p.area):"",p.ano?String(p.ano):""].filter(Boolean).join(" · ");
 return`<a class="pq-card" href="#/pesquisa/${p.id}"><div class="pq-t">${p.tit?esc(p.tit):"<i>Título não informado</i>"}</div><div class="pq-m">${meta}</div><div class="pq-v"><b>${pqCurto(p.v)}</b><small>${pqTipoTxt(p.tipo)}${p.sede?" · programa da FAPEMIG":""}${p.pago!=null&&p.v?` · liberado ${pqPctTxt(pqPct(p.pago,p.v))}`:""}</small></div></a>`}
function pqPorInst(D,lista){const m=new Map();lista.forEach(p=>{const a=m.get(p.ie)||{i:D.I[p.ie],n:0,valor:0,sem:0,anos:[],tipos:new Set()};a.n++;if(p.v==null)a.sem++;else a.valor+=p.v;if(p.ano)a.anos.push(p.ano);a.tipos.add(p.tipo);m.set(p.ie,a)});return[...m.values()]}
const pqPeriodo=a=>a.anos.length?(Math.min(...a.anos)===Math.max(...a.anos)?String(a.anos[0]):`${Math.min(...a.anos)}–${Math.max(...a.anos)}`):"—";

function pqVisao(el,D){
 const ativos=D.L.filter(p=>p.g==="pesq"),sede=D.L.filter(p=>p.sede),emp=D.L.filter(p=>p.emp),porF=pqSoma(ativos,p=>p.fid),insts=pqPorInst(D,ativos);
 const kp=`<div class="kpis kpis-c"><div class="kpi"><span>Projetos de pesquisa</span><strong>${nf(ativos.length)}</strong><em>nas fontes ligadas</em></div><div class="kpi"><span>Instituições que executam</span><strong>${nf(insts.length)}</strong><em>universidades, institutos, empresas</em></div>`+
  D.F.filter(f=>porF[f.id]).map(f=>{const s=porF[f.id],lb=f.tem_pago?pqLib(ativos.filter(p=>p.fid===f.id)):null;return`<div class="kpi"><span>${esc(pqFonteCurta(f))} · ${f.tipo_valor==="nd"?"valor não publicado":"valor "+pqTipoTxt(f.tipo_valor)}</span><strong>${f.tipo_valor==="nd"?nf(s.n)+" projetos":pqCurto(s.valor)}</strong><em>${f.tipo_valor==="nd"?"a fonte não publica valor":`${nf(s.n)} projetos${s.sem?` · ${nf(s.sem)} sem valor informado`:""}`}${lb&&lb.n?` · <b>${pqCurto(lb.pago)} já liberados (${pqPctTxt(pqPct(lb.pago,lb.base))})</b>`:""}</em></div>`}).join("")+`</div>`;
 const porUF={};ativos.forEach(p=>{if(p.uf)porUF[p.uf]=(porUF[p.uf]||0)+1});
 const semUF=UFS.filter(u=>!porUF[u.uf]).map(u=>u.nome);
 const fap=ativos.filter(p=>p.fid!=="int"&&p.ano&&p.v!=null),anos={};fap.forEach(p=>{anos[p.ano]=(anos[p.ano]||0)+p.v});
 const ak=Object.keys(anos).map(Number).filter(a=>a<=new Date().getFullYear()-1).sort((a,b)=>a-b);
 const areas={};ativos.filter(p=>p.fid==="fapemig"&&p.area&&p.v!=null).forEach(p=>{areas[p.area]=(areas[p.area]||0)+p.v});
 const topA=Object.entries(areas).sort((a,b)=>b[1]-a[1]).slice(0,10);
 const top=insts.slice().sort((a,b)=>b.valor-a.valor).slice(0,12);
 el.innerHTML=kp+`<div class="grid g2 mt"><div class="panel"><h2>Onde estão as pesquisas <small>projetos por estado da instituição que executa</small></h2><div id="pqMapa">${mapaValores(porUF,n=>nf(n)+(n===1?" projeto":" projetos"))}</div>
  <p class="small muted" style="margin:10px 0 0">Estado da instituição que executa o projeto, como consta no cadastro da fonte; o financiador pode ser de outro estado. <b>Sem dados nas fontes ligadas até agora:</b> ${semUF.length?semUF.map(esc).join(", "):"nenhum"}. A FINEP cobre o país todo; as fundações estaduais só entram uma a uma (hoje só a FAPEMIG, de Minas). Por isso o mapa mostra mais projetos onde há mais fontes, não necessariamente mais pesquisa (veja "Fontes e limites").</p></div>
  <div class="panel"><h2>Áreas que mais receberam <small>FAPEMIG, valor contratado (a FINEP e o INT não informam área)</small></h2>${topA.length?hbars(topA,{fmt:pqCurto}):rvazio("Sem áreas informadas.")}</div></div>
  <div class="grid g2 mt"><div class="panel"><h2>Valor contratado por ano <small>FAPEMIG e FINEP, por ano do projeto</small></h2>${ak.length>=2?lineChart([{n:"Contratado",v:ak.map(a=>anos[a])}],ak.map(String),{h:210,fmt:pqCurto,datas:ak.map(String)}):rvazio("Sem série suficiente.")}</div>
  <div class="panel"><h2>Quem mais recebeu <small>valor do tipo que a fonte informa</small></h2>${table([["Instituição",r=>`<a href="#/instituto/${r.i.i}">${esc(pqNome(r.i))}</a>`],["Estado",r=>esc(r.i.uf||"—"),"c"],["Projetos",r=>nf(r.n),"r"],["Valor",r=>`${pqCurto(r.valor)} <small class="muted">${[...r.tipos].map(pqTipoTxt).join("/")}</small>`,"r"]],top)}</div></div>
  <div class="panel mt"><p class="small muted" style="margin:0"><b>Como ler.</b> A FAPEMIG e a FINEP registram o valor <b>contratado</b>; o INT, o valor <b>pactuado</b> com o cliente; os tipos diferentes não são somados. Só a FINEP informa também quanto já foi <b>liberado</b> (pago) a cada projeto: o percentual liberado é "pago ÷ contratado" e não mede o andamento científico, que nenhuma fonte aberta informa.
  ${emp.length?` As ${nf(emp.length)} subvenções da FINEP a empresas (${pqTotais(emp,D)}) ficam em Projetos › Empresas.`:""}${sede.length?` Ficaram fora desta conta ${nf(sede.length)} termos e programas da própria FAPEMIG (${pqTotais(sede,D)}), que não são pesquisa de um pesquisador; aparecem em Projetos, marcados.`:""}</p></div>`}

function pqProjetos(el,D){
 const f=Object.assign({q:"",uf:"",area:"",ano:"",fonte:"",inst:"",st:"",quais:"pesq",ordem:"valor"},PQ_PRE||{});PQ_PRE=null;
 const ufs=[...new Set(D.L.map(p=>p.uf).filter(Boolean))].sort(),areas=[...new Set(D.L.map(p=>p.area).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt")),
  anos=[...new Set(D.L.map(p=>p.ano).filter(Boolean))].sort((a,b)=>b-a),sts=[...new Set(D.L.map(p=>p.ex&&p.ex.status).filter(Boolean))].sort(),pi=pqPorInst(D,D.L.filter(p=>p.g==="pesq")).sort((a,b)=>b.n-a.n);
 const op=(l,v,s)=>`<option value="${esc(v)}"${String(v)===String(s)?" selected":""}>${esc(l)}</option>`;
 el.innerHTML=`<div class="panel"><div class="filters" id="pqF" style="flex-wrap:wrap"><input id="pqQ" type="search" placeholder="Pesquisar por título, pesquisador ou instituição" value="${esc(f.q)}" style="flex:1;min-width:220px" autocomplete="off">
  <select id="pqUF" data-pill="Estado" data-titulo="Estado">${op("Todos os estados","",f.uf)}${ufs.map(u=>op(UF[u]?UF[u].nome:u,u,f.uf)).join("")}</select>
  <select id="pqIN" data-pill="Instituição" data-titulo="Instituição">${op("Todas as instituições","",f.inst)}${pi.map(a=>op(`${pqNome(a.i)} · ${nf(a.n)}`,a.i.i,f.inst)).join("")}</select>
  <select id="pqAR" data-pill="Área" data-titulo="Área">${op("Todas as áreas","",f.area)}${areas.map(a=>op(a,a,f.area)).join("")}</select>
  <select id="pqAN" data-pill="Ano" data-titulo="Ano do projeto">${op("Todos os anos","",f.ano)}${anos.map(a=>op(a,a,f.ano)).join("")}</select>
  <select id="pqST" data-pill="Situação" data-titulo="Situação do projeto (FINEP)">${op("Todas as situações","",f.st)}${sts.map(x=>op(x.charAt(0)+x.slice(1).toLowerCase(),x,f.st)).join("")}</select>
  <select id="pqFO" data-pill="Fonte" data-titulo="Fonte">${op("Todas as fontes","",f.fonte)}${D.F.map(x=>op(pqFonteCurta(x),x.id,f.fonte)).join("")}</select>
  <select id="pqQU" data-pill="Mostrar" data-titulo="Mostrar">${PQ_QUAIS.map(x=>op(x[1],x[0],f.quais)).join("")}</select>
  <select id="pqOR" data-pill="Ordem" data-titulo="Ordem">${op("Maior valor primeiro","valor",f.ordem)}${op("Mais recentes primeiro","ano",f.ordem)}</select></div>
  <p id="pqRes" class="small" style="margin:10px 0"></p><div id="pqLista"></div></div>`;
 const pinta=()=>{const t=snapNorm(f.q).split(/\s+/).filter(Boolean);
  const l=D.L.filter(p=>(f.quais==="tudo"||f.quais===p.g)&&(!f.uf||p.uf===f.uf)&&(!f.area||p.area===f.area)&&(!f.ano||String(p.ano)===String(f.ano))&&(!f.fonte||p.fid===f.fonte)&&(!f.st||(p.ex&&p.ex.status===f.st))&&(!f.inst||String(p.ie)===String(f.inst))&&t.every(x=>pqBusca(p,D).includes(x)))
   .sort(f.ordem==="ano"?(a,b)=>(b.ano||0)-(a.ano||0)||(b.v||0)-(a.v||0):(a,b)=>(b.v!=null)-(a.v!=null)||(b.v||0)-(a.v||0));
  const lb=pqLib(l);$("#pqRes").innerHTML=l.length?`<b>${nf(l.length)}</b> ${l.length===1?"projeto":"projetos"} · ${pqTotais(l,D)}${lb.n?` · <b>${pqCurto(lb.pago)}</b> liberados em ${nf(lb.n)} projetos da FINEP (${pqPctTxt(pqPct(lb.pago,lb.base))} do contratado deles)`:""}`:"";
  opLista($("#pqLista"),l,p=>pqCartao(p,D),30)};
 const liga=(id,k)=>{const e=$(id);if(e)e.onchange=()=>{f[k]=e.value;pinta()}};
 [["#pqUF","uf"],["#pqIN","inst"],["#pqAR","area"],["#pqAN","ano"],["#pqST","st"],["#pqFO","fonte"],["#pqQU","quais"],["#pqOR","ordem"]].forEach(([i,k])=>liga(i,k));
 let tm=null;$("#pqQ").oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{f.q=e.target.value;pinta()},200)};
 if(typeof pilulas==="function")pilulas();pinta()}

function pqInstituicoes(el,D){
 const ufs=[...new Set(D.I.map(i=>i.uf).filter(Boolean))].sort(),pl=D.L.filter(p=>p.g==="pesq"),todas=pqPorInst(D,pl);const lbs={};pl.forEach(p=>{if(p.pago!=null){const a=lbs[p.ie]||(lbs[p.ie]={n:0,pago:0,base:0});a.n++;a.pago+=p.pago;a.base+=p.v||0}});todas.forEach(a=>{a.lb=lbs[a.i.i]});let q="",uf="";
 el.innerHTML=`<div class="panel"><div class="filters"><input id="piQ" type="search" placeholder="Pesquisar instituição" style="flex:1;min-width:220px" autocomplete="off"><select id="piUF" data-pill="Estado" data-titulo="Estado"><option value="">Todos os estados</option>${ufs.map(u=>`<option value="${u}">${esc(UF[u]?UF[u].nome:u)}</option>`).join("")}</select></div><p id="piRes" class="small muted" style="margin:10px 0"></p><div id="piTab"></div></div>`;
 const pinta=()=>{const t=snapNorm(q).split(/\s+/).filter(Boolean),l=todas.filter(a=>(!uf||a.i.uf===uf)&&t.every(x=>snapNorm(a.i.nome+" "+(a.i.sigla||"")).includes(x))).sort((a,b)=>b.valor-a.valor);
  $("#piRes").textContent=`${nf(l.length)} instituições. Ordenadas pelo valor do tipo que a fonte informa (contratado ou pactuado); termos e programas da própria FAPEMIG ficam de fora.`;
  $("#piTab").innerHTML=l.length?table([["Instituição",r=>`<a href="#/instituto/${r.i.i}">${esc(pqNome(r.i))}</a>${r.i.tipo?`<br><small class="muted">${esc(r.i.tipo)}</small>`:""}`],["Estado",r=>esc(r.i.uf||"—"),"c"],["Projetos",r=>nf(r.n),"r"],["Valor",r=>`${pqCurto(r.valor)}<br><small class="muted">${[...r.tipos].map(pqTipoTxt).join("/")}${r.sem?` · ${nf(r.sem)} sem valor`:""}</small>`,"r"],["Liberado (FINEP)",r=>r.lb&&r.lb.n?`${pqPctTxt(pqPct(r.lb.pago,r.lb.base))}<br><small class="muted">${pqCurto(r.lb.pago)}</small>`:"—","r"],["Período",r=>pqPeriodo(r),"c"]],l):rvazio("Nenhuma instituição encontrada.")};
 $("#piQ").oninput=e=>{q=e.target.value;pinta()};$("#piUF").onchange=e=>{uf=e.target.value;pinta()};if(typeof pilulas==="function")pilulas();pinta()}

const PQ_FALTA=[["FINEP — crédito (reembolsável)","empréstimos a empresas","Ficam de fora: é financiamento a pagar, não dinheiro de pesquisa. A planilha da FINEP também tem a aba de desembolsos mês a mês (Liberacao.xlsx)."],
 ["CNPq","bolsas, auxílios e projetos","Os painéis são agregados (Tableau e Power BI), sem lista de projetos e pesquisadores; o endereço de dados abertos não abre."],
 ["FAPESP (SP)","projetos, pesquisador responsável e instituição sede","A Biblioteca Virtual é um site de consulta, sem arquivo para baixar, e não respondeu à consulta automática. É onde estaria, por exemplo, a pesquisa do Instituto Butantan e de outros institutos de São Paulo."],
 ["Outras fundações estaduais","FAPERGS, FACEPE, FUNCAP, FAPESB, FAPES, FAPESC e demais","Cada uma publica de um jeito; só editais e resultados em PDF ou páginas, sem base aberta de projetos. Os projetos que a FINEP financia por meio delas (Centelha e Tecnova) já estão aqui, em Empresas."],
 ["CAPES — custeio e capital (PROAP e PROEX)","recursos por programa de pós-graduação","Existem em dados abertos, mas são repasses a programas de pós-graduação de cada instituição, não projetos de pesquisa. Ainda não incluídos."],
 ["Pagamentos federais por instituição","Portal da Transparência e Transferegov","Os arquivos existem, mas são grandes e não dizem qual pesquisa foi paga; falta integrar para mostrar, por exemplo, o que o governo federal pagou ao Instituto Butantan."]];
function pqFontes(el,D){
 el.innerHTML=`<div class="grid g2">${D.F.map(f=>`<div class="panel"><h2>${esc(f.nome)}</h2><div class="facts" style="grid-template-columns:1fr 1fr"><div><span>Quem financia</span>${esc(f.financiador)}</div><div><span>Estado</span>${esc(f.uf)}</div><div><span>Tipo de valor</span>${pqTipoTxt(f.tipo_valor)}</div><div><span>Atualização</span>${esc(f.atualizacao)}</div><div><span>Registros lidos</span>${nf(f.linhas)}</div><div><span>Nome do pesquisador</span>${f.tem_pesquisador?"sim, publicado pela fonte":"a fonte não traz"}</div><div><span>Valor liberado (pago)</span>${f.tem_pago?"sim, por projeto":"a fonte não traz"}</div></div>
  <p class="small muted" style="margin:10px 0">${esc(f.aviso)}</p><a class="btn" href="${esc(f.url)}" target="_blank" rel="noopener">Abrir a fonte oficial</a></div>`).join("")}</div>
  <div class="panel mt"><h2>O que ainda não está aqui</h2><p class="small muted" style="margin:0 0 10px">Não existe base nacional única de pesquisas financiadas. Cada fonte abaixo foi investigada e só entra quando traz projeto, instituição e valor em dado aberto que o robô consegue ler.</p>
  ${table([["Fonte",r=>`<b>${esc(r[0])}</b>`],["O que teria",r=>esc(r[1])],["Situação",r=>esc(r[2])]],PQ_FALTA)}</div>
  <div class="panel mt"><h2>Regras desta aba</h2><ul class="small" style="margin:0;padding-left:18px;line-height:1.6"><li>Valor é sempre do tipo que a fonte diz (contratado ou pactuado). Só a FINEP informa também quanto já foi liberado; o percentual liberado é "pago ÷ contratado" e não mede o andamento nem o resultado da pesquisa, que nenhuma fonte aberta informa.</li><li>O nome do pesquisador aparece só quando a própria fonte o publica. Não há CPF, e-mail nem ligação com outras bases por nome parecido.</li><li>Dado que a fonte não traz aparece como "não informado". Nada é estimado.</li><li>Quem executa a pesquisa (universidade, instituto) é mostrado como instituição; a fundação de apoio que administra o dinheiro aparece como gestora.</li><li>Termos e programas da própria FAPEMIG (executora "SEDE") e as subvenções da FINEP a empresas ficam fora das contas e dos rankings de pesquisa e podem ser vistos à parte em Projetos.</li><li>A FAPERJ publica pesquisador, instituição, programa, título e área, mas não o valor; o estado RJ vem da regra da fundação (financia instituições sediadas no estado).</li></ul></div>`}

P.pesquisas=(aba)=>{aba=PQ_ABAS.some(a=>a[0]===aba)?aba:"visao";
 return{html:`<div class="ph"><div><h1>Pesquisas</h1><p>Pesquisas pagas com dinheiro público: o que estudam, quem faz e quanto custam.</p></div></div><div class="tabs" id="pqTabs" style="margin-top:0">${PQ_ABAS.map(a=>`<a class="tabl ${a[0]===aba?"on":""}" href="#/pesquisas/${a[0]}">${a[1]}</a>`).join("")}</div><div id="pqV">${API.on?rload():PQ_SEM_API}</div>`,
  mount(){if(!API.on)return;pqBase().then(D=>{const v=$("#pqV");if(!v)return;({visao:pqVisao,projetos:pqProjetos,instituicoes:pqInstituicoes,fontes:pqFontes})[aba](v,D);if(typeof pilulas==="function")pilulas()}).catch(e=>{const v=$("#pqV");if(v)v.innerHTML=e.status===404?PQ_VAZIO:rerro(e)})}}};

function pqPrazo(p){if(!p.ini||!p.fim)return"";const a=Date.parse(p.ini),b=Date.parse(p.fim),h=Date.now();if(!(b>a))return"";const pc=Math.max(0,Math.min(100,(h-a)/(b-a)*100));
 return`<div style="margin-top:6px">${pbars([["Prazo do contrato já decorrido",pc]])}<p class="small muted" style="margin:4px 0 0">Conta só as datas de início e término que a fonte informa. Não é o andamento da pesquisa nem quanto do dinheiro já foi pago.</p></div>`}
P.pesquisa=(id)=>({html:`<div id="pqDet">${rload()}</div>`,mount(){pqBase().then(D=>{const box=$("#pqDet");if(!box)return;const p=D.L[+id];if(!p){box.innerHTML=rvazio("Projeto não encontrado.");return}
  const i=D.I[p.ie],g=p.ig==null?null:D.I[p.ig],f=D.F.find(x=>x.id===p.fid),ex=p.ex||{};
  const lin=(t,v)=>v?`<div><span>${t}</span>${v}</div>`:"";
  box.innerHTML=`<h1 style="font-size:22px;line-height:1.25;margin:0 0 8px">${p.tit?esc(p.tit):"Título não informado pela fonte"}</h1>
   <div class="chips" style="margin:0 0 12px"><span class="chip on">${esc(pqFonteCurta(f))}</span><span class="chip">${p.tipo==="nd"?"valor não publicado":"valor "+pqTipoTxt(p.tipo)}</span>${p.sede?`<span class="chip">Termo ou programa da própria FAPEMIG</span>`:""}${p.emp?`<span class="chip">Empresa (subvenção da FINEP)</span>`:""}</div>
   <div class="kpis kpis-c"><div class="kpi"><span>${p.tipo==="nd"?"Valor":"Valor "+pqTipoTxt(p.tipo)}</span><strong>${pqVal(p.v)}</strong><em>${p.tipo==="nd"?"a FAPERJ não publica o valor dos auxílios":p.tipo==="pactuado"?"fixado em contrato com o cliente":f.id.startsWith("finep")?"parte da FINEP no contrato":"fixado em contrato com o pesquisador"}</em></div>${p.pago!=null?`<div class="kpi"><span>Já liberado pela FINEP</span><strong>${pqVal(p.pago)}</strong><em>${p.v?pqPctTxt(pqPct(p.pago,p.v))+" do valor contratado":"valor contratado não informado"}</em></div>`:""}</div>
   ${p.pago!=null&&p.v?`<div style="margin-top:10px">${pbars([["Já liberado do valor contratado",Math.min(100,pqPct(p.pago,p.v))]])}<p class="small muted" style="margin:4px 0 0">Liberado = soma do que a FINEP já repassou ao projeto${(m=>m?` (posição de ${m[1]})`:"")(/(\d{2}\/\d{2}\/\d{4})/.exec(f.atualizacao||""))}. Não é o andamento científico da pesquisa.${pqPct(p.pago,p.v)>100?" O liberado passa do contratado nesta fonte; mostramos como veio.":""}</p></div>`:""}
   <div class="facts" style="margin-top:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
    ${lin("Pesquisador responsável",p.pesq?esc(p.pesq):(f.tem_pesquisador?"não informado":"a fonte não informa quem pesquisa"))}
    ${lin("Instituição que executa",`<a href="#/instituto/${i.i}">${esc(pqNome(i))}</a>${i.tipo?` · ${esc(i.tipo)}`:""}`)}
    ${lin("Estado da instituição",i.uf?esc(UF[i.uf]?UF[i.uf].nome:i.uf):"não informado")}
    ${g?lin("Gestora do recurso (fundação de apoio)",`<a href="#/instituto/${g.i}">${esc(pqNome(g))}</a>`):""}
    ${lin("Área do conhecimento",p.area?esc(p.area):"não informada")}
    ${lin("Chamada ou edital",p.cham?esc(p.cham):"")}${lin("Modalidade",p.modal?esc(p.modal):"")}
    ${lin("Início",pqData(p.ini))}${lin("Término previsto",pqData(p.fim))}
    ${lin("Ano do projeto",p.ano?String(p.ano):"não informado")}
    ${lin("Quem financia",esc(f.financiador))}
    ${ex.cliente?lin("Cliente do contrato",esc(ex.cliente)):""}${ex.fonte_recurso?lin("Fonte do recurso",esc(ex.fonte_recurso)):""}
    ${ex.listado_em&&ex.listado_em.length?lin("Listado nos anos",ex.listado_em.slice().sort().join(", ")):""}
    ${ex.fap?lin("Fundação estadual parceira",esc(ex.fap)):""}${ex.valor_total!=null?lin("Valor total do projeto (FINEP + parceiros + empresa)",pqVal(ex.valor_total)):""}${ex.porte?lin("Porte da empresa",esc(ex.porte)):""}
    ${ex.status?lin("Situação do projeto",esc(ex.status.charAt(0)+ex.status.slice(1).toLowerCase())):""}${ex.municipio?lin("Município da instituição",esc(ex.municipio)):""}
    ${lin("Identificador na fonte",`<code>${esc(p.proc)}</code>`)}</div>
   ${pqPrazo(p)}
   ${ex.descricao||ex.resumo?`<h3 style="margin:16px 0 4px;font-size:15px">${ex.resumo?"Resumo (como publicado pela FINEP)":"Descrição (como escrita pela fonte)"}</h3><p class="small" style="margin:0">${esc(ex.resumo||ex.descricao)}</p>`:""}
   <p class="small muted" style="margin:16px 0 8px">${p.pago!=null?`A fonte informa o valor contratado, o quanto já foi liberado e as datas. Ela <b>não informa</b> o andamento científico da pesquisa.`:`A fonte informa o valor ${pqTipoTxt(p.tipo)} e as datas. Ela <b>não informa</b> quanto já foi pago nem o andamento científico da pesquisa.`}</p>
   ${p.fid==="faperj"?`<a class="btn" href="https://siteantigo.faperj.br/servicos/buscaprojetosinfaperj/busca_detalhe.phtml?atvnumero=${esc(String(p.proc).replace(/^FAPERJ-/,""))}" target="_blank" rel="noopener">Ver o resumo na FAPERJ</a> `:""}<a class="btn" href="${esc(f.url)}" target="_blank" rel="noopener">Abrir a fonte oficial (${esc(pqFonteCurta(f))})</a>`}).catch(e=>{const b=$("#pqDet");if(b)b.innerHTML=rerro(e)})}});

P.instituto=(id)=>({html:`<div id="pqIns">${rload()}</div>`,mount(){pqBase().then(D=>{const box=$("#pqIns");if(!box)return;const i=D.I[+id];if(!i){box.innerHTML=rvazio("Instituição não encontrada.");return}
  const meus=D.L.filter(p=>p.ie===i.i&&p.g==="pesq"),sede=D.L.filter(p=>p.ie===i.i&&p.sede),empr=D.L.filter(p=>p.ie===i.i&&p.emp),gest=D.L.filter(p=>p.ig===i.i&&p.g==="pesq");
  const porF=pqSoma(meus,p=>p.fid),anos={},areas={};
  meus.forEach(p=>{if(p.ano)anos[p.ano]=(anos[p.ano]||0)+(p.v||0);const a=p.area||"Não informada";areas[a]=(areas[a]||0)+(p.v||0)});
  const ak=Object.keys(anos).map(Number).sort((a,b)=>a-b),topA=Object.entries(areas).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const maiores=meus.slice().sort((a,b)=>(b.v!=null)-(a.v!=null)||(b.v||0)-(a.v||0)).slice(0,10);
  const kp=D.F.filter(f=>porF[f.id]).map(f=>{const s=porF[f.id],lb=f.tem_pago?pqLib(meus.filter(p=>p.fid===f.id)):null;return`<div class="kpi"><span>${esc(pqFonteCurta(f))} · valor ${pqTipoTxt(f.tipo_valor)}</span><strong>${pqCurto(s.valor)}</strong><em>${nf(s.n)} projetos${s.sem?` · ${nf(s.sem)} sem valor informado`:""}${lb&&lb.n?` · <b>${pqCurto(lb.pago)} liberados (${pqPctTxt(pqPct(lb.pago,lb.base))})</b>`:""}</em></div>`}).join("");
  box.innerHTML=`<h1 style="font-size:22px;margin:0 0 4px">${esc(pqNome(i))}</h1><p class="muted small" style="margin:0 0 12px">${[i.tipo,i.uf?(UF[i.uf]?UF[i.uf].nome:i.uf):""].filter(Boolean).map(esc).join(" · ")||"Tipo e estado não informados"}</p>
   ${meus.length?`<div class="kpis kpis-c">${kp}</div>`:rvazio("Esta instituição aparece só como gestora de recursos (fundação de apoio), não como executora de projetos.")}
   ${ak.length>=2?`<div class="panel mt"><h2>Valor por ano <small>do projeto</small></h2>${lineChart([{n:"Valor",v:ak.map(a=>anos[a])}],ak.map(String),{h:190,fmt:pqCurto,datas:ak.map(String)})}</div>`:""}
   ${topA.length?`<div class="panel mt"><h2>Áreas</h2>${hbars(topA,{fmt:pqCurto})}</div>`:""}
   ${maiores.length?`<div class="panel mt"><h2>Maiores projetos</h2>${maiores.map(p=>pqCartao(p,D)).join("")}<p style="margin:10px 0 0"><a class="btn" href="#/pesquisas/projetos" data-pqinst="${i.i}">Ver todos os ${nf(meus.length)} projetos</a></p></div>`:""}
   ${gest.length?`<p class="small muted" style="margin-top:12px">Como fundação de apoio, também administra o recurso de ${nf(gest.length)} projetos de outras instituições.</p>`:""}
   ${empr.length?`<p class="small muted" style="margin-top:8px">Há ainda ${nf(empr.length)} subvenções da FINEP a esta empresa (${pqTotais(empr,D)}), fora da conta acima.</p>`:""}${sede.length?`<p class="small muted" style="margin-top:8px">Há ainda ${nf(sede.length)} termos e programas da própria FAPEMIG (${pqTotais(sede,D)}), fora da conta acima.</p>`:""}
   <p class="small muted" style="margin-top:12px">${esc(D.B.aviso)}</p>`}).catch(e=>{const b=$("#pqIns");if(b)b.innerHTML=rerro(e)})}});
document.addEventListener("click",e=>{const a=e.target.closest("[data-pqinst]");if(a)PQ_PRE={inst:a.dataset.pqinst}},true);
// ===== Concursos e cursos · Eventos (12/11/2026): /concursos, /cursos, /eventos, /eventos-patrocinios (app/oportunidades.py)
const OP_ABAS=[["concursos","Concursos"],["cursos","Cursos gratuitos"]];
const opData=d=>d?String(d).slice(0,10).split("-").reverse().join("/"):"";
const opVazio=t=>`<div class="rbanner">Os dados ${t} ainda estão sendo coletados. Quando o robô terminar, esta aba se preenche sozinha.</div>`;
const opSemAPI=`<div class="rbanner">Aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`;
const opMais=(id,n,tot)=>tot>n?`<button class="btn oc-mais" data-opmais="${id}">Ver mais (${nf(tot-n)} restantes)</button>`:"";
function opLista(box,itens,card,passo=30,depois){let n=passo;const pinta=()=>{box.innerHTML=itens.length?itens.slice(0,n).map(card).join("")+opMais(box.id,n,itens.length):rvazio("Nada encontrado com esses filtros.");if(depois)depois(box);
  const b=box.querySelector("[data-opmais]");if(b)b.onclick=()=>{n+=passo;pinta()}};pinta()}
P.concursos=aba=>{aba=OP_ABAS.some(a=>a[0]===aba)?aba:"concursos";
 return{html:`<div class="ph"><div><h1>Concursos e cursos</h1><p>Concursos abertos e cursos de graça, direto das fontes oficiais.</p></div></div><div class="tabs" style="margin-top:0">${OP_ABAS.map(a=>`<a class="tabl ${a[0]===aba?"on":""}" href="#/concursos/${a[0]}">${a[1]}</a>`).join("")}</div><div id="opV">${API.on?rload():opSemAPI}</div>`,
  mount(){if(!API.on)return;const ehC=aba==="cursos";apiGet(ehC?"/cursos":"/concursos").then(D=>{const v=$("#opV");if(!v)return;const o=ehC?opCursos(D):opConcursos(D);v.innerHTML=o.html;o.mount();if(typeof pilulas==="function")pilulas()})
   .catch(e=>{const v=$("#opV");if(v)v.innerHTML=e.status===404?opVazio(ehC?"dos cursos":"dos concursos"):rerro(e)})}}};
/* a situação da inscrição é a de HOJE (a que vem gravada é a do dia da coleta e envelhece) */
const hojeISO=()=>new Date().toLocaleDateString("sv-SE");
const opSituHoje=x=>{const h=hojeISO(),i=x.inscricoes_inicio,f=x.inscricoes_fim;return f&&f<h?"inscrições encerradas":i&&i>h?"inscrições ainda não começaram":i&&f&&i<=h?"inscrições abertas":"ver edital"};
function opSitu(x){const s=x.situacao||"";const c=/abertas/.test(s)?"#1BAF7A":/encerradas/.test(s)?"#8A919E":/ainda/.test(s)?"#F5A524":"";return c?`<span class="prm-r" style="--c:${c}">${esc(s.charAt(0).toUpperCase()+s.slice(1))}</span>`:""}
const OP_ATOS=[["","Aberturas e seleções"],["convocacao","Convocações"],["nomeacao","Nomeações"],["homologacao","Resultados e homologações"],["retificacao","Retificações"],["prorrogacao","Prorrogações"]];
const OP_ESF={federal:"Federal",estadual:"Estadual",municipal:"Municipal"};
const chaveOrgao=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const ORG_ESTADO=/^(secretaria|policia|corpo de bombeiros|assembleia legislativa|defensoria|procuradoria|departamento|casa civil|companhia|agencia paulista|estado do|ministerio publico|imprensa oficial|detran)/;
const orgSlot=(nome,uf)=>`<span class="orglogo" data-org="${esc(nome||"")}" data-uf="${esc(uf||"")}"></span>`;
async function orgaosAplicar(){let[O,E]=await Promise.all([midiaGrupo("orgaos"),midiaGrupo("estados")]);O=O||{};E=E||{};const ks=Object.keys(O);
 document.querySelectorAll(".orglogo:not([data-ok])").forEach(el=>{el.dataset.ok=1;const nome=el.dataset.org||"",uf=el.dataset.uf||"",k=chaveOrgao(nome);
  let best=O[k]||null;if(!best){let bk="";for(const kk of ks)if(kk.length>=12&&k.startsWith(kk)&&kk.length>bk.length)bk=kk;if(bk)best=O[bk]}
  let img=best&&best.img,alt=best&&best.titulo;
  if(!img&&uf&&E[uf]&&(!k||ORG_ESTADO.test(k))){img=E[uf].img;alt=((UF[uf]||{}).nome||uf)+" (brasão do estado)"}
  if(img){el.innerHTML=`<img src="${img}" alt="${esc(alt||"")}" title="${esc(alt||"")}">`}
  else{const ini=(nome||uf||"?").replace(/[^\p{L}\s]/gu,"").trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase();el.innerHTML=`<i title="Sem logo encontrada">${esc(ini||"?")}</i>`}})}
const ATO_COR={abertura:"#2F6FED",processo_seletivo:"#1BAF7A",convocacao:"#8B5CF6",nomeacao:"#F5A524",homologacao:"#EB6834",retificacao:"#8A919E",prorrogacao:"#0EA5E9"};
const PAL_COR=["#2F6FED","#1BAF7A","#8B5CF6","#F5A524","#EB6834","#0EA5E9"];
const corDeNome=t=>PAL_COR[[...String(t||"")].reduce((a,c)=>a+c.charCodeAt(0),0)%PAL_COR.length];
function opConcCard(x){const f=[];if(x.vagas)f.push(["Vagas",nf(x.vagas)]);if(x.salario_inicial)f.push(["Salário inicial",brlC(x.salario_inicial)]);else if(x.salario_max)f.push(["Salário até",brlC(x.salario_max)]);
 if(x.inscricoes_fim)f.push(["Inscrições até",opData(x.inscricoes_fim)]);if(x.banca)f.push(["Banca",esc(x.banca)]);if(x.escolaridade)f.push(["Nível",esc(x.escolaridade.join(", "))]);
 const onde=x.municipio?`${esc(x.municipio)}/${esc(x.uf||"")}`:(x.uf?esc((UF[x.uf]||{}).nome||x.uf):(x.esfera==="federal"?"Órgão federal":""));
 const falta=(x.incompleto||[]).map(c=>({vagas:"vagas",salario_max:"salário",inscricoes_fim:"prazo de inscrição"})[c]).filter(Boolean);
 return`<div class="oc-card oc-conc" style="--c:${ATO_COR[x.ato||x.tipo]||"#2F6FED"}"><div class="oc-top"><span class="tag">${esc(x.ato_nome||x.tipo||"")}</span><span class="tag">${esc(x.area||"Outras áreas")}</span><span class="tag">${esc(OP_ESF[x.esfera]||x.esfera||"")}</span>${opSitu(x)}</div>
 <h3>${orgSlot(x.orgao,x.uf)}<span>${esc(x.orgao||x.titulo)}</span></h3><div class="small muted">${esc(x.titulo||"")}${x.vinculo&&x.vinculo!==x.orgao?` · ${esc(x.vinculo)}`:""}${onde?` · ${onde}`:""} · publicado em ${opData(x.publicado)}${x.coletado_em?` · lido em ${opData(x.coletado_em)}`:""}</div>
 ${f.length?`<div class="oc-facts">${f.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>`:""}
 ${x.cargos?`<div class="small oc-cargos"><b>Cargos:</b> ${x.cargos.map(esc).join(" · ")}</div>`:""}
 ${!f.length&&x.resumo?`<p class="small muted oc-res">${esc(x.resumo.slice(0,220))}…</p>`:""}
 ${falta.length?`<div class="small muted">Não estava escrito no texto lido: ${falta.join(", ")}. Confira no edital.</div>`:""}${x.trecho_apenas?`<div class="small muted">Só um trecho do diário foi lido.</div>`:""}
 <a class="oc-link" href="${esc(x.url)}" target="_blank" rel="noopener">Ver a publicação oficial ›</a> <span class="small muted">${esc(x.fonte||"")}</span></div>`}
const OP_ST={ok:["Coletando","#1BAF7A"],sem_coletor:["Sem coletor ainda","#8A919E"],indisponivel:["Fonte fora do ar","#F5A524"],erro:["Erro na coleta","#E5484D"]};
function opCobertura(C){if(!C||!C.estados)return"";const es=Object.entries(C.estados).sort((a,b)=>a[0].localeCompare(b[0])),m=C.municipios||{};
 const chip=s=>{const v=OP_ST[s]||[s||"—","#8A919E"];return`<span class="prm-r" style="--c:${v[1]}">${v[0]}</span>`};
 return`<details class="panel mt oc-cob"><summary><h2 style="display:inline">De onde vêm os concursos</h2> <span class="small muted">${nf(C.estados_com_coletor||0)} de 27 diários estaduais lidos · prefeituras: ${chip(m.status)}</span></summary>
  <p class="small muted">${esc(C.aviso||"")}</p>
  <p class="small"><b>Federal:</b> Diário Oficial da União. <b>Prefeituras:</b> Querido Diário ${chip(m.status)}${m.ultima_sucesso?` · última coleta boa em ${opData(m.ultima_sucesso)}`:" · ainda sem coleta boa"}${m.monitorados?` · ${nf(m.monitorados)} municípios monitorados`:""}${m.sem_cobertura!=null?` · ${nf(m.sem_cobertura)} sem cobertura`:""}${m.erro?` <span class="muted">(${esc(m.erro)})</span>`:""}</p>
  ${table([["Estado",([u])=>bandeiraImg(u,"flag flag-sm")+" "+esc(u)],["Diário",([,e])=>`<a href="${esc(e.url||"#")}" target="_blank" rel="noopener">${esc(e.diario||"")}</a>`],["Situação",([,e])=>chip(e.status)],["Última coleta boa",([,e])=>e.ultima_sucesso?opData(e.ultima_sucesso):"—"],["Observação",([,e])=>`<span class="small muted">${esc(e.motivo||e.erro||"")}</span>`]],es)}</details>`}
function opConcursos(D,ato=""){const L=(D.itens||[]).map(x=>({...x,situacao:opSituHoje(x)})),lido=D.coleta&&D.coleta.quando?opData(D.coleta.quando.slice(0,10)):"";let f={area:"",tipo:"",esf:"",uf:"",abertas:false,q:""};
 const areas=Object.keys(D.areas||{}),abertas=L.filter(x=>/abertas/.test(x.situacao||"")).length,ufs=Object.keys((D.cobertura||{}).estados||{}).sort().length?Object.keys(D.cobertura.estados).sort():[...new Set(L.map(x=>x.uf).filter(Boolean))].sort();
 const nAto=(D.atos||{});
 return{html:`<div class="kpis mt"><div class="kpi"><span>${ato?esc((OP_ATOS.find(a=>a[0]===ato)||["",""])[1]):"Editais de abertura e seleções"}</span><strong>${nf(D.total)}</strong><em>${lido?`lidos até ${lido}`:`últimos ${D.periodo_dias} dias`}</em></div><div class="kpi"><span>Com inscrição aberta hoje</span><strong>${nf(abertas)}</strong><em>só os que escrevem o prazo no edital</em></div><div class="kpi"><span>Convocações e nomeações</span><strong>${nf(((nAto.convocacao||{}).qtd||0)+((nAto.nomeacao||{}).qtd||0))}</strong><em>no mesmo período</em></div></div>
  <div class="panel mt"><h2>Concursos e seleções</h2><div class="filters"><select id="ocAto" data-pill="Mostrar">${OP_ATOS.map(([v,n])=>`<option value="${v}" ${v===ato?"selected":""}>${n}${v&&nAto[v]?` (${nf(nAto[v].qtd)})`:""}</option>`).join("")}</select><select id="ocE" data-pill="Esfera"><option value="">Federal, estadual e municipal</option>${Object.entries(OP_ESF).map(([v,n])=>`<option value="${v}">${n}</option>`).join("")}</select><select id="ocU" data-pill="Estado"><option value="">Todos os estados</option>${ufs.map(u=>{const st=((D.cobertura||{}).estados||{})[u];const sem=st&&st.status!=="ok";return `<option value="${u}">${esc((UF[u]||{}).nome||u)}${sem?" (sem coleta ainda)":""}</option>`}).join("")}</select><select id="ocA" data-pill="Área"><option value="">Todas as áreas</option>${areas.map(a=>`<option>${esc(a)}</option>`).join("")}</select>${ato?"":`<label class="small oc-chk"><input type="checkbox" id="ocAb"> Só inscrições abertas</label>`}<input id="ocQ" placeholder="Buscar órgão, cargo, cidade" style="flex:1;min-width:160px" autocomplete="off"></div>
  <p class="small muted" id="ocN" style="margin:6px 0"></p><div id="ocL" class="oc-lista"></div></div>
  ${opCobertura(D.cobertura)}<div class="rbanner mt small">${esc(D.aviso||"")}</div>`,
  mount(){const lista=()=>{const q=snapNorm(f.q),l=L.filter(x=>(!f.area||x.area===f.area)&&(!f.esf||x.esfera===f.esf)&&(!f.uf||x.uf===f.uf)&&(!f.abertas||/abertas/.test(x.situacao||""))&&(!q||snapNorm([x.orgao,x.titulo,x.vinculo,x.municipio,x.uf,(x.cargos||[]).join(" "),x.resumo].join(" ")).includes(q)));
    $("#ocN").textContent=`${nf(l.length)} de ${nf(L.length)}`;opLista($("#ocL"),l,opConcCard);orgaosAplicar()};lista();
   $("#ocAto").onchange=e=>{const v=e.target.value,box=$("#opV");box.innerHTML=rload();apiGet("/concursos"+(v?"?ato="+v:"")).then(D2=>{const o=opConcursos(D2,v);box.innerHTML=o.html;o.mount();if(typeof pilulas==="function")pilulas()}).catch(er=>{box.innerHTML=rerro(er)})};
   $("#ocA").onchange=e=>{f.area=e.target.value;lista()};$("#ocE").onchange=e=>{f.esf=e.target.value;lista()};$("#ocU").onchange=e=>{f.uf=e.target.value;lista()};
   const ab=$("#ocAb");if(ab)ab.onchange=e=>{f.abertas=e.target.checked;lista()};$("#ocQ").oninput=debounce(e=>{f.q=e.target.value.trim();lista()},200)}}}
function opCursoCard(x){const f=[];if(x.carga_horaria)f.push(`${nf(x.carga_horaria)} h`);if(x.modalidade)f.push(esc(x.modalidade));if(x.certificado)f.push("Com certificado");
 return`<div class="oc-card oc-curso oc-conc" style="--c:${corDeNome(x.ofertante)}"><div class="oc-top"><span class="tag">${esc(x.ofertante||"")}</span>${x.tema?`<span class="tag">${esc(x.tema)}</span>`:""}${x.inscricoes_abertas?`<span class="prm-r" style="--c:#1BAF7A">Inscrições abertas</span>`:""}</div>
 <h3>${orgSlot(x.ofertante)}<span>${esc(x.nome)}</span></h3>${x.quem_faz&&x.quem_faz!==x.ofertante?`<div class="small muted">Conteúdo: ${esc(x.quem_faz)}</div>`:""}${f.length?`<div class="small">${f.join(" · ")}</div>`:""}
 ${x.resumo?`<p class="small muted oc-res">${esc(x.resumo)}</p>`:""}<a class="oc-link" href="${esc(x.url)}" target="_blank" rel="noopener">Ver o curso e se inscrever ›</a></div>`}
function opCursos(D){const L=D.itens||[];let f={of:"",tema:"",q:""};const temas=Object.keys(D.temas||{}),ofs=Object.keys(D.ofertantes||{});
 return{html:`<div class="kpis mt"><div class="kpi"><span>Cursos gratuitos</span><strong>${nf(D.total)}</strong><em>online, para todo o país</em></div>${ofs.map(o=>`<div class="kpi"><span>${esc(o)}</span><strong>${nf(D.ofertantes[o])}</strong><em>cursos</em></div>`).join("")}</div>
  <div class="panel mt"><h2>Cursos gratuitos</h2><div class="filters"><select id="cuO" data-pill="Quem oferece"><option value="">Todos</option>${ofs.map(o=>`<option>${esc(o)}</option>`).join("")}</select><select id="cuT" data-pill="Tema"><option value="">Todos os temas</option>${temas.map(t=>`<option>${esc(t)}</option>`).join("")}</select><input id="cuQ" placeholder="Buscar curso" style="flex:1;min-width:160px" autocomplete="off"></div>
  <p class="small muted" id="cuN" style="margin:6px 0"></p><div id="cuL" class="oc-lista oc-grade"></div></div>
  <div class="panel mt"><h2>Onde mais procurar cursos gratuitos</h2><p class="small muted" style="margin:0 0 8px">Estes não publicam um catálogo aberto que dê para juntar aqui automaticamente.</p><div class="oc-onde">${(D.onde_procurar||[]).map(o=>`<a class="oc-card" href="${esc(o.url)}" target="_blank" rel="noopener"><h3>${orgSlot(o.nome)}<span>${esc(o.nome)} ›</span></h3><div class="small muted">${esc(o.obs)}</div></a>`).join("")}</div></div>
  <div class="rbanner mt small">${esc(D.aviso||"")}</div>`,
  mount(){const lista=()=>{const q=snapNorm(f.q),l=L.filter(x=>(!f.of||x.ofertante===f.of)&&(!f.tema||(x.tema||"Outros")===f.tema)&&(!q||snapNorm([x.nome,x.tema,x.quem_faz,x.resumo].join(" ")).includes(q)));
    $("#cuN").textContent=`${nf(l.length)} de ${nf(L.length)} cursos`;opLista($("#cuL"),l,opCursoCard,24);orgaosAplicar()};lista();
   $("#cuO").onchange=e=>{f.of=e.target.value;lista()};$("#cuT").onchange=e=>{f.tema=e.target.value;lista()};$("#cuQ").oninput=debounce(e=>{f.q=e.target.value.trim();lista()},200)}}}
// ---- Catástrofes e acidentes (tragédias marcantes, acidentes nas rodovias por estado, notícias de desastres)
const CAT_ABAS=[["tragedias","Tragédias marcantes"],["estados","Acidentes por estado"]];
const CAT_ROT={pedestre:"pedestre",motociclista:"motociclista",motorista_carro:"motorista de carro, caminhonete ou utilitário",caminhao_carreta:"caminhão ou carreta",onibus:"ônibus",bicicleta:"ciclista"};
const CAT_NOME={pedestre:"Pedestre",motociclista:"Motociclista (moto ou motoneta)",motorista_carro:"Motorista de carro, caminhonete ou utilitário",caminhao_carreta:"Caminhão ou carreta (condutor)",onibus:"Ônibus e micro-ônibus",bicicleta:"Ciclista"};
const catPct=v=>v==null?"sem dado":lacD(v,1)+"%";
const CAT_M=(()=>{const m={acidentes:["Acidentes no ano",e=>e.acidentes,v=>nf(v),"Acidentes com vítima nas rodovias federais, por estado"],
 pessoas:["Pessoas envolvidas",e=>e.pessoas,v=>nf(v),"Pessoas que estavam nos acidentes (condutores, passageiros, pedestres)"],
 feridos:["Pessoas feridas",e=>e.feridos,v=>nf(v),"Pessoas feridas (leves e graves) nos acidentes"],
 mortos:["Pessoas mortas",e=>e.mortos,v=>nf(v),"Pessoas mortas nos acidentes das rodovias federais, por estado"]};
 Object.keys(CAT_ROT).forEach(k=>{m[k]=["Com "+CAT_ROT[k],e=>e.categorias[k].pct,catPct,`% dos acidentes do estado em que há ${CAT_ROT[k]} envolvido`]});return m})();
const CAT_G=[["Quantidade","acidentes","pessoas","feridos","mortos"],["Quem estava envolvido (% dos acidentes do estado)",...Object.keys(CAT_ROT)]];
const CAT_COR_ENV={pedestre:"#E5484D",motociclista:"#F5A524",motorista_carro:"#2F6FED",caminhao_carreta:"#8B5CF6",onibus:"#1BAF7A",bicicleta:"#0EA5E9"};
const CAT_TIPO_COR={aviao:"#2F6FED",barragem:"#8B5CF6",chuva_deslizamento:"#1BAF7A",incendio:"#EB6834",rodovia:"#F5A524",desabamento:"#E5484D"};
const CAT_TIPO_NOME={aviao:"Avião",barragem:"Barragem",chuva_deslizamento:"Chuva e deslizamento",incendio:"Incêndio",rodovia:"Rodovia",desabamento:"Desabamento"};
const CAT_CENT={AC:[-9.2133,-70.4729],AM:[-4.1541,-64.6535],PA:[-3.9804,-53.0715],AP:[1.4475,-51.962],TO:[-10.1481,-48.3313],MA:[-5.0722,-45.2878],PI:[-7.3893,-42.9705],CE:[-5.0932,-39.6158],RN:[-5.8398,-36.6733],PB:[-7.121,-36.8325],PE:[-8.3252,-37.9977],AL:[-9.5137,-36.6248],SE:[-10.5838,-37.4438],BA:[-12.4753,-41.7212],MG:[-18.4562,-44.6734],ES:[-19.5752,-40.6685],RJ:[-22.1957,-42.6628],SP:[-22.2658,-48.729],PR:[-24.6359,-51.6166],SC:[-27.2474,-50.4747],RS:[-29.7865,-53.2452],MS:[-20.3273,-54.8456],MT:[-12.949,-55.9123],GO:[-16.0412,-49.6225],DF:[-15.7812,-47.7969],RO:[-10.9131,-62.842],RR:[2.0827,-61.3919]};
// projeção: latitude/longitude -> desenho do mapa. O desenho é uma transformação linear da latitude e longitude:
// ajustamos sobre o centroide de cada polígono desenhado (GEO.p) e o centro oficial do estado (CAT_CENT).
function catCentroPoligono(d){let A=0,cx=0,cy=0;d.split("M").filter(x=>x.trim()).forEach(rg=>{const pts=[...rg.matchAll(/(-?[\d.]+)\s+(-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]);
 for(let i=0;i<pts.length;i++){const [x0,y0]=pts[i],[x1,y1]=pts[(i+1)%pts.length],cr=x0*y1-x1*y0;A+=cr;cx+=(x0+x1)*cr;cy+=(y0+y1)*cr}});return[cx/(3*A),cy/(3*A)]}
function catAfim(){const pares=Object.entries(CAT_CENT).filter(([u])=>GEO.p[u]).map(([u,[la,lo]])=>{const [x,y]=catCentroPoligono(GEO.p[u]);return{la,lo,x,y}});
 const ajusta=ys=>{const A=[[0,0,0],[0,0,0],[0,0,0]],B=[0,0,0];pares.forEach((r,i)=>{const v=[r.lo,r.la,1];for(let p=0;p<3;p++){B[p]+=v[p]*ys[i];for(let q=0;q<3;q++)A[p][q]+=v[p]*v[q]}});
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const f=A[j][i]/A[i][i];for(let k=i;k<3;k++)A[j][k]-=f*A[i][k];B[j]-=f*B[i]}
  const w=[0,0,0];for(let i=2;i>=0;i--){let t=B[i];for(let k=i+1;k<3;k++)t-=A[i][k]*w[k];w[i]=t/A[i][i]}return w};
 const X=ajusta(pares.map(r=>r.x)),Y=ajusta(pares.map(r=>r.y));
 return(lo,la)=>[X[0]*lo+X[1]*la+X[2],Y[0]*lo+Y[1]*la+Y[2]]}
const CAT_VB_INI=()=>`-4 -4 ${GEO.w+8} ${GEO.h+8}`;
let CAT_POS={};
// pontos muito próximos (ex.: três tragédias em São Paulo) são afastados no desenho para poderem ser tocados
function catEspalha(pts,dmin){const p=pts.map(q=>({...q}));
 for(let it=0;it<80;it++){let mexeu=false;
  for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){let dx=p[j].x-p[i].x,dy=p[j].y-p[i].y,d=Math.hypot(dx,dy);
   if(d<dmin){if(d<.01){const a=(i*2.399+j)%6.283;dx=Math.cos(a);dy=Math.sin(a);d=1}
    const f=(dmin-d)/2/d;p[i].x-=dx*f;p[i].y-=dy*f;p[j].x+=dx*f;p[j].y+=dy*f;mexeu=true}}
  if(!mexeu)break}
 return p}
function catMapa(itens){const proj=catAfim();
 const base0=itens.filter(x=>x.lat!=null&&x.lon!=null).map(x=>{const [px,py]=proj(x.lon,x.lat);return{id:x.id,uf:x.uf,titulo:x.titulo,x:px,y:py}});
 const pts=catEspalha(base0,9);CAT_POS={};pts.forEach(q=>CAT_POS[q.id]=[q.x,q.y]);
 const pinos=pts.map(q=>`<g class="pin" data-id="${esc(q.id)}" data-uf="${esc(q.uf)}" tabindex="0" role="button" aria-label="${esc(q.titulo)}"><circle class="pulso" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="7.5"/><circle class="ponto" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="4.2"/><title>${esc(q.titulo)}</title></g>`).join("");
 const base=brMap(null,null,null,{fillFn:()=>"#D9DDE3",labels:false,legend:false});
 $("#catMapa").innerHTML=base.replace("</svg>",`<g class="pinos">${pinos}</g></svg>`);}
function catAnimaVB(svg,de,para,ms){const a=de||svg.getAttribute("viewBox").split(/\s+/).map(Number);
 if(semMov()||!svg.animate){svg.setAttribute("viewBox",para.join(" "));return}
 const t0=performance.now(),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
 const passo=now=>{const t=Math.min(1,(now-t0)/ms),k=ease(t);svg.setAttribute("viewBox",a.map((v,i)=>(v+(para[i]-v)*k).toFixed(2)).join(" "));if(t<1)requestAnimationFrame(passo)};
 requestAnimationFrame(passo)}
let CAT_LISTA=[];
// enquadra o estado inteiro (e os pontos dele) com uma margem; o formato da caixa acompanha o do estado
function catEnquadro(svg,uf){const pa=svg.querySelector('path.st[data-uf="'+uf+'"]');const bb=pa.getBBox();
 let x0=bb.x,y0=bb.y,x1=bb.x+bb.width,y1=bb.y+bb.height;
 svg.querySelectorAll('g.pin[data-uf="'+uf+'"] .ponto').forEach(c=>{const cx=+c.getAttribute("cx"),cy=+c.getAttribute("cy");x0=Math.min(x0,cx-8);x1=Math.max(x1,cx+8);y0=Math.min(y0,cy-8);y1=Math.max(y1,cy+8)});
 let w=x1-x0,h=y1-y0;const pad=Math.max(w,h)*.1;w+=2*pad;h+=2*pad;
 const cx=(x0+x1)/2,cy=(y0+y1)/2;const minW=70;if(w<minW){h=h*minW/w;w=minW}
 return[cx-w/2,cy-h/2,w,h]}
function catAbrir(id){const x=CAT_LISTA.find(i=>i.id===id);const svg=$("#catMapa svg.geo");if(!x||!svg)return;clearTimeout(CAT_T);
 const vb=catEnquadro(svg,x.uf);
 svg.classList.add("zoomed");svg.querySelectorAll("path.st").forEach(p=>p.classList.toggle("alvo",p.dataset.uf===x.uf));svg.querySelectorAll("g.pin").forEach(g=>{g.classList.toggle("alvo",g.dataset.id===x.id);g.classList.toggle("mesmo",g.dataset.uf===x.uf)});
 catAnimaVB(svg,null,vb,850);
 $("#catHist").innerHTML=catHistoria(x);
 $("#catFechar").onclick=catFechar;
 $("#catHist").onclick=e=>{const c=e.target.closest(".cat-chip");if(c)catAbrir(c.dataset.id)};
 $("#catHist").scrollIntoView({behavior:"smooth",block:"nearest"})}
let CAT_T=null;
function catFechar(){const svg=$("#catMapa svg.geo");if(svg){catAnimaVB(svg,null,CAT_VB_INI().split(" ").map(Number),700);clearTimeout(CAT_T);CAT_T=setTimeout(()=>{svg.classList.remove("zoomed");svg.querySelectorAll("path.alvo,g.pin.alvo").forEach(p=>p.classList.remove("alvo"));svg.querySelectorAll("g.pin.mesmo").forEach(g=>g.classList.remove("mesmo"))},semMov()?0:720)}$("#catHist").innerHTML=""}
function catHistoria(x){const im=x.imagem?`<img src="${esc(x.imagem)}" alt="${esc(x.titulo)}" loading="lazy">`:`<div class="cat-sem">Sem foto adequada disponível para esta tragédia.</div>`;
 const cred=x.credito_imagem?`<div class="small muted cat-cred">Foto: ${esc(x.credito_imagem.autor)} · ${esc(x.credito_imagem.licenca)} · <a href="${esc(x.credito_imagem.pagina)}" target="_blank" rel="noopener">Wikimedia Commons</a></div>`:"";
 const rep=x.repasse_federal?`<div class="cat-rep">Em ${x.repasse_federal.ano}, a União repassou <b>${brlC(x.repasse_federal.valor)}</b> para defesa civil em ${esc(x.uf)}. <span class="muted">Esse total inclui outros desastres do ano.</span></div>`:"";
 return`<div class="cat-hist"><button class="btn cat-fechar" id="catFechar">‹ Voltar ao mapa</button>
  <div class="cat-hgrid"><div class="cat-himg">${im}${cred}</div>
  <div class="cat-htxt"><div class="cat-meta"><span class="tag" style="--c:${CAT_TIPO_COR[x.tipo]||"#2F6FED"}">${esc(CAT_TIPO_NOME[x.tipo]||x.tipo)}</span><span class="small muted">${x.data_texto?esc(x.data_texto):opData(x.data)} · ${esc(x.local)} (${esc(x.uf)})</span></div>
  <h2>${esc(x.titulo)}</h2>
  <div class="cat-mort"><b>${nf(x.mortos)}</b><span>mortos</span></div><div class="small muted">${esc(x.mortos_nota||"")}</div>
  <p class="cat-texto">${esc(x.historia||x.resumo)}</p>
  ${rep}
  <div class="small">${x.historia_pagina?`<a href="${esc(x.historia_pagina)}" target="_blank" rel="noopener">Matéria completa na Wikipédia ›</a> · `:""}${x.fontes.map(q=>`<a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.nome)} ›</a>`).join(" · ")}</div>
  <div class="small muted" style="margin-top:6px">Ponto no mapa: ${esc(x.ponto||"")}</div>${catOutras(x)}</div></div></div>`}
function catOutras(x){const o=CAT_LISTA.filter(i=>i.uf===x.uf&&i.id!==x.id);if(!o.length)return"";return`<div class="cat-outras"><span class="small muted">Outras tragédias em ${esc((UF[x.uf]||{}).nome||x.uf)}:</span>${o.map(i=>`<button class="cat-chip" data-id="${esc(i.id)}">${esc(i.titulo)}</button>`).join("")}</div>`}
function catRepBloco(R){if(!R||R.erro)return"";const top=(R.estados||[]).slice(0,8);
 const anos=(R.anos||[]).map(y=>`<option value="${y}" ${y===R.ano?"selected":""}>${y}</option>`).join("");
 return`<div class="panel mt cat-rep-box"><div class="cat-lhead"><div><h2>Dinheiro federal para defesa civil</h2><p class="small muted" style="margin:4px 0 0">Quanto a União repassou a estados e municípios para ações de defesa civil. Não é o gasto do estado e não separa por desastre.</p></div><select id="catAnoD" data-pill="Ano">${anos}</select></div>
  <div class="kpis cat-kp mt"><div class="kpi" style="--k:#2F6FED"><span>Total repassado em ${R.ano}${R.parcial?" (em andamento)":""}</span><strong>${brlC(R.brasil)}</strong><em>${R.meses_coletados} de 12 meses coletados</em></div><div class="kpi" style="--k:#8B5CF6"><span>Doações da população</span><strong>sem base aberta</strong><em>não há dado oficial; não estimamos</em></div></div>
  <div class="mt">${hbars(top.map(e=>[(UF[e.uf]||{}).nome||e.uf,e.valor]))}</div><p class="small muted" style="margin:8px 0 0">Os 8 estados que mais receberam no ano.</p></div>`}
function catLigaAno(){const sel=$("#catAnoD");if(!sel)return;sel.onchange=e=>apiGet("/catastrofes/transferencias?ano="+e.target.value).then(N=>{const b=document.querySelector(".cat-rep-box");if(b)b.outerHTML=catRepBloco(N);catLigaAno()}).catch(()=>{})}
function catTragedias(v,D,R){CAT_LISTA=D.itens||[];let f={tipo:"",uf:"",per:"",q:""};
 const perOf=x=>{const y=+String(x.data||"").slice(0,4);return y<1950?"antes":y<2000?"1950":"2000"};
 const ufsCat=[...new Set(CAT_LISTA.map(x=>x.uf).filter(Boolean))].sort((a,b)=>((UF[a]||{}).nome||a).localeCompare((UF[b]||{}).nome||b));
 v.innerHTML=`<div class="panel cat-mapa-box"><div class="cat-mhead"><div><h2>Onde aconteceram</h2><p class="small muted" style="margin:4px 0 0">Toque em um ponto vermelho para ver o que aconteceu. Pontos muito próximos são afastados no desenho para poderem ser tocados; o local certo está em cada cartão.</p></div><span class="cat-leg"><i></i>tragédia marcante</span></div><div id="catMapa"></div><div id="catHist"></div></div>
  ${catRepBloco(R)}
  <div class="panel mt"><div class="cat-lhead"><h2>Todas as tragédias</h2><select id="catT" data-pill="Tipo"><option value="">Todos os tipos</option>${Object.entries(D.tipos||{}).map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join("")}</select></div>
  <div class="filters" style="margin:10px 0 4px"><input id="catQ" placeholder="Buscar por nome, cidade ou estado" style="flex:1;min-width:180px" autocomplete="off"><select id="catU" data-pill="Estado"><option value="">Todos os estados</option>${ufsCat.map(u=>`<option value="${u}">${esc((UF[u]||{}).nome||u)}</option>`).join("")}</select><select id="catP" data-pill="Período"><option value="">Qualquer período</option><option value="2000">2000 em diante</option><option value="1950">1950 a 1999</option><option value="antes">Antes de 1950</option></select></div>
  <p class="small muted" id="catN" style="margin:4px 0 10px"></p><div id="catL" class="cat-grid"></div></div>
  <div class="rbanner mt small">${esc(D.aviso||"")}</div>`;
 const cartao=x=>`<button class="cat-card" style="--c:${CAT_TIPO_COR[x.tipo]||"#2F6FED"}" data-id="${esc(x.id)}"><span class="cat-faixa"></span><span class="small muted">${x.data_texto?esc(x.data_texto):opData(x.data)} · ${esc(x.uf)}</span><b>${esc(x.titulo)}</b><span class="small muted">${esc(x.local)}</span><span class="cat-mini"><b>${nf(x.mortos)}</b> mortos</span></button>`;
 const lista=()=>{const q=snapNorm(f.q);const xs=CAT_LISTA.filter(x=>(!f.tipo||x.tipo===f.tipo)&&(!f.uf||x.uf===f.uf)&&(!f.per||perOf(x)===f.per)&&(!q||snapNorm(`${x.titulo} ${x.local||""} ${x.uf||""} ${x.resumo||""}`).includes(q)));$("#catN").textContent=`${nf(xs.length)} de ${nf(CAT_LISTA.length)}`;$("#catL").innerHTML=xs.length?xs.map(cartao).join(""):rvazio("Nada com esse filtro.")};
 $("#catT").onchange=e=>{f.tipo=e.target.value;lista()};$("#catU").onchange=e=>{f.uf=e.target.value;lista()};$("#catP").onchange=e=>{f.per=e.target.value;lista()};$("#catQ").oninput=debounce(e=>{f.q=e.target.value.trim();lista()},200);lista();
 catMapa(CAT_LISTA);
 $("#catMapa").onclick=e=>{const g=e.target.closest(".pin");if(g)catAbrir(g.dataset.id)};
 $("#catMapa").onkeydown=e=>{const g=e.target.closest(".pin");if(g&&e.key==="Enter")catAbrir(g.dataset.id)};
 v.onclick=e=>{const c=e.target.closest(".cat-card");if(c){$("#catMapa").scrollIntoView({behavior:"smooth",block:"center"});catAbrir(c.dataset.id)}};
 catLigaAno();if(typeof pilulas==="function")pilulas()}
P.catastrofes=(...a)=>{let aba=a[0]==="rodovias"?"estados":a[0];aba=CAT_ABAS.some(x=>x[0]===aba)?aba:"tragedias";const uf=a[1]&&UF[String(a[1]).toUpperCase()]?String(a[1]).toUpperCase():"";
 return{html:`<div class="ph"><div><h1>Catástrofes e acidentes</h1><p>As tragédias que marcaram o país e os acidentes nas estradas federais.</p></div></div>
  <div class="tabs" style="margin-top:0">${CAT_ABAS.map(([k,n])=>`<a class="tabl ${k===aba?"on":""}" href="#/catastrofes/${k}">${n}</a>`).join("")}</div><div id="catV">${API.on?rload():`<div class="rbanner">Esta tela aparece quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`}</div>`,
  mount(){if(!API.on)return;const erro=e=>{const b=$("#catV");if(b)b.innerHTML=e.status===404||/faz parte da cópia/.test(e.message||"")?lacVazio():rerro(e)};
   if(aba==="tragedias")Promise.all([apiGet("/catastrofes"),apiGet("/catastrofes/transferencias").catch(()=>null)]).then(([D,R])=>{const v=$("#catV");if(v)catTragedias(v,D,R)}).catch(erro);
   else apiGet("/catastrofes/rodovias").then(D=>{const v=$("#catV");if(v)catRodovias(v,D,uf)}).catch(erro)}}};
function catBarraEnv(k,c,ac){const pct=ac?(100*c.ocorrencias/ac):0;return`<div class="ac-env"><div class="ac-env-top"><span><i style="background:${CAT_COR_ENV[k]}"></i>${esc(CAT_NOME[k])}</span><b>${pct.toFixed(1).replace(".",",")}%</b></div><div class="ac-trilho"><div style="width:${Math.min(100,pct).toFixed(1)}%;background:${CAT_COR_ENV[k]}"></div></div><small class="muted">${nf(c.ocorrencias)} acidentes${c.mortos?` · ${nf(c.mortos)} mortos`:""}</small></div>`}
const catN=x=>nf(x||0);
const catP=(x,t)=>(100*x/Math.max(1,t)).toFixed(1).replace(".",",")+"%";
function catFicha(e,D){const ano=D.ano,ac=e.acidentes||0,p=e.pessoas||0,f=e.feridos||0,m=e.mortos||0,il=e.ilesos!=null?e.ilesos:Math.max(0,p-f-m);
 const lv=e.feridos_leves,gv=e.feridos_graves,tot=Math.max(1,p),ac2=((D.acumulado||{}).estados||{})[e.uf],an=(D.acumulado||{}).anos||[];
 return`<div class="panel mt ac-ficha"><div class="ac-head">${bandeiraImg(e.uf,"flag")}<div><h2>${esc((UF[e.uf]||{}).nome||e.uf)}</h2><p class="small muted" style="margin:2px 0 0">Acidentes nas rodovias federais em ${ano}</p></div></div>
  <div class="kpis mt ac-kp"><div class="kpi" style="--k:#2F6FED"><span>Acidentes</span><strong>${catN(ac)}</strong></div><div class="kpi" style="--k:#8B5CF6"><span>Pessoas envolvidas</span><strong>${catN(p)}</strong></div>
   <div class="kpi" style="--k:#F5A524"><span>Pessoas feridas (total)</span><strong>${catN(f)}</strong>${lv!=null?`<em>${catN(lv)} leves · ${catN(gv)} graves</em>`:""}</div><div class="kpi" style="--k:#E5484D"><span>Pessoas mortas</span><strong>${catN(m)}</strong></div></div>
  ${ac2?`<div class="ac-acum mt"><b>Em todos os anos coletados (${an[0]} a ${an[1]})</b><span>${catN(ac2.acidentes)} acidentes · ${catN(ac2.pessoas)} pessoas envolvidas · <b class="ac-fer">${catN(ac2.feridos)} pessoas feridas</b> · ${catN(ac2.mortos)} mortas</span></div>`:""}
  <div class="ac-destino mt"><div class="ac-destino-top"><b>O que aconteceu com as pessoas</b><span class="small muted">${catN(p)} pessoas no total</span></div>
   <div class="ac-barra"><i style="width:${(100*il/tot).toFixed(1)}%;background:#1BAF7A" title="Ilesas"></i><i style="width:${(100*f/tot).toFixed(1)}%;background:#F5A524" title="Feridas"></i><i style="width:${(100*m/tot).toFixed(1)}%;background:#E5484D" title="Mortas"></i></div>
   <div class="ac-legenda small"><span><i style="background:#1BAF7A"></i>Ilesas ${catN(il)} (${catP(il,p)})</span><span><i style="background:#F5A524"></i>Feridas ${catN(f)} (${catP(f,p)})</span><span><i style="background:#E5484D"></i>Mortas ${catN(m)} (${catP(m,p)})</span></div></div>
  <div class="ac-envs mt"><h3 style="margin:0 0 4px">Quem estava envolvido</h3><p class="small muted" style="margin:0 0 8px">Porcentagem sobre os ${catN(ac)} acidentes deste estado. Um acidente com moto e pedestre aparece nas duas linhas.</p>
   <div class="ac-grid">${Object.keys(CAT_ROT).map(k=>catBarraEnv(k,e.categorias[k],ac)).join("")}</div></div>
  <p class="mt"><button class="btn" id="acVolta">‹ Voltar para o mapa do país</button></p></div>`}
let CAT_TE=null;
// zoom no estado dentro do mapa por estado: o estado enquadra, o resto do país e dos painéis some e só volta com o país inteiro
function catEstadoZoom(uf,D,E){const v=$("#catV"),svg=$("#lcMap svg.geo"),pa=svg&&svg.querySelector('path[data-uf="'+uf+'"]');if(!pa||!E[uf])return;
 clearTimeout(CAT_TE);v.classList.add("ac-foco");svg.classList.add("zoomed");svg.querySelectorAll("path[data-uf]").forEach(q=>q.classList.toggle("alvo",q.dataset.uf===uf));
 const bb=pa.getBBox();let w=bb.width,h=bb.height;const pad=Math.max(w,h)*.1;w+=2*pad;h+=2*pad;if(w<70){h=h*70/w;w=70}
 catAnimaVB(svg,null,[bb.x+bb.width/2-w/2,bb.y+bb.height/2-h/2,w,h],850);
 const box=$("#acFichaBox");if(box){box.innerHTML=catFicha(E[uf],D);const bt=$("#acVolta");if(bt)bt.onclick=catEstadoVolta}
 try{history.replaceState(null,"","#/catastrofes/estados/"+uf)}catch(e){}
 const m=$("#lcMap");m&&m.scrollIntoView({behavior:"smooth",block:"center"})}
function catEstadoVolta(){const v=$("#catV"),svg=$("#lcMap svg.geo");if(!svg)return;
 catAnimaVB(svg,null,CAT_VB_INI().split(" ").map(Number),700);const box=$("#acFichaBox");if(box)box.innerHTML="";
 try{history.replaceState(null,"","#/catastrofes/estados")}catch(e){}
 CAT_TE=setTimeout(()=>{svg.classList.remove("zoomed");svg.querySelectorAll("path.alvo").forEach(q=>q.classList.remove("alvo"));v.classList.remove("ac-foco")},semMov()?0:720)}
function catRodovias(v,D,uf){if(D.erro){v.innerHTML=rvazio(D.erro);return}
 v.classList.remove("ac-foco");clearTimeout(CAT_TE);
 const E={};D.estados.forEach(e=>E[e.uf]=e);const b=D.brasil,p=b.pessoas||0,ac=(D.acumulado||{}),an=ac.anos||[];
 const kp=[lacKpi("Acidentes em "+D.ano+(D.parcial?" (ano em andamento)":""),catN(b.acidentes),"rodovias federais, PRF"),
  lacKpi("Pessoas envolvidas",catN(p),"condutores, passageiros e pedestres"),
  lacKpi("Pessoas feridas (total)",catN(b.feridos),`${catN(b.feridos_leves)} leves · ${catN(b.feridos_graves)} graves`),
  lacKpi("Pessoas mortas",catN(b.mortos),"nas rodovias federais"),
  ac.brasil?lacKpi(`Feridas em ${an[0]} a ${an[1]}`,catN(ac.brasil.feridos),`${catN(ac.brasil.mortos)} mortas no mesmo período`):""].join("");
 const anos=(D.anos||[]).map(y=>`<option value="${y}" ${y===D.ano?"selected":""}>${y}</option>`).join("");
 v.innerHTML=`<div class="filters" style="margin:0 0 8px"><select id="catAno" data-pill="Ano">${anos}</select></div>`;
 lacPainel(v,{E,M:CAT_M,G:CAT_G,rota:"catastrofes/estados",kpis:kp,depois:`<div id="acFichaBox" class="ac-fichabox"></div><div class="rbanner mt small ac-aviso">${esc(D.aviso)} Fonte: ${esc(D.fonte)}.</div>`});
 const mp=$("#lcMap");if(mp)mp.addEventListener("click",ev=>{const pa=ev.target.closest("path[data-uf]");if(pa&&E[pa.dataset.uf]){ev.stopPropagation();catEstadoZoom(pa.dataset.uf,D,E)}},true);
 if(uf&&E[uf])catEstadoZoom(uf,D,E);
 const sel=$("#catAno");if(sel)sel.onchange=e=>{const y=e.target.value;apiGet("/catastrofes/rodovias?ano="+y).then(N=>{const w=$("#catV");if(w)catRodovias(w,N,uf)}).catch(er=>{const w=$("#catV");if(w)w.innerHTML=rerro(er)})}}
// ---- Eventos
const evValor=x=>x.valor?`<span class="ev-valor">${brlC(x.valor)}</span>${x.valor_a_conferir?` <span class="small" style="color:#E5484D">a conferir</span>`:x.valor_tipo==="estimado"?` <span class="small muted">estimado</span>`:""}`:"—";
const evNome=x=>x.artista?`<b>${esc(x.artista)}</b>${x.evento?`<div class="small muted">${esc(x.evento)}</div>`:""}`:`<span class="small">${esc((x.objeto||"").slice(0,140))}${(x.objeto||"").length>140?"…":""}</span>${x.evento?`<div class="small muted">${esc(x.evento)}</div>`:""}`;
const EV_CAT={cache:"Cachê",palco:"Palco",som:"Som",iluminacao:"Iluminação",seguranca:"Segurança",estrutura:"Estrutura",producao:"Produção",varios:"Vários itens"};
const evCols=[["Contratação",x=>`${x.categoria&&x.categoria!=="cache"?`<span class="tag">${esc(EV_CAT[x.categoria]||x.categoria)}</span> `:""}${evNome(x)}${x.registro_precos?`<div class="small muted">ata de registro de preços (teto, fora da soma)</div>`:""}${x.possivel_duplicata?`<div class="small muted">possível republicação: fora da soma</div>`:""}`],["Cidade",x=>`${x.uf&&UF[x.uf]?bandeiraImg(x.uf,"flag flag-sm")+" ":""}${x.municipio?`${esc(x.municipio)}/${esc(x.uf||"")}`:esc(x.uf||"—")}`],["Data do show",x=>x.data_evento?opData(x.data_evento):"—"],["Quem paga",x=>esc(x.esfera==="municipal"?"Prefeitura":x.esfera==="estadual"?"Governo do estado":x.esfera==="federal"?"União":x.orgao||"—")],["Valor",evValor,"n"],["Contrato",x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener">PNCP ›</a>`]];
P.eventos=uf=>{uf=UF[uf]?uf:"";
 return{html:`<div class="ph"><div><h1>Eventos</h1><p>Shows e festas pagos com dinheiro público: quem toca, onde, quando e quanto custa.</p></div></div>
  <div class="filters">${UFSel("evUF","Todo o Brasil")}</div><div id="evV">${API.on?rload():opSemAPI}</div><div id="evP"></div>`,
  mount(){if(!API.on)return;const s=$("#evUF");if(s){s.value=uf;s.onchange=e=>{location.hash="#/eventos"+(e.target.value?"/"+e.target.value:"")}}
   apiGet("/eventos"+(uf?"?uf="+uf:"")).then(D=>(!uf&&(D.cidades_total||0)>(D.cidades||[]).length?evTodasCidades(D):D)).then(D=>{const v=$("#evV");if(!v)return;const o=uf?evEstado(D):evBrasil(D);v.innerHTML=o.html;o.mount&&o.mount();if(typeof pilulas==="function")pilulas()})
    .catch(e=>{const v=$("#evV");if(v)v.innerHTML=e.status===404?opVazio("dos eventos"):rerro(e)});
   apiGet("/eventos-patrocinios").then(D=>evPatro(uf?evPatroUF(D,uf):D)).catch(()=>{const p=$("#evP");if(p)p.innerHTML=""})}}};
// patrocínio de um estado: projetos do estado ou com local de realização nele; empresas somadas de novo
function evDifHtml(x){const c=+x.captado||0,a=+x.aprovado||0;if(!a)return"";
 const d=c-a,pc=(Math.abs(d)/a*100).toFixed(1).replace(".",",")+"%";
 if(d>0)return`<div class="pt-dif pt-dif-x"><span>Estourou</span><b>${brlC(d)}</b><em>${pc} a mais</em></div>`;
 if(d<0)return`<div class="pt-dif pt-dif-f"><span>Limite restante</span><b>${brlC(-d)}</b><em>${pc} do aprovado</em></div>`;
 return`<div class="pt-dif pt-dif-ok"><span>Igualou</span><b>R$ 0</b><em>0%</em></div>`}
function empCnpjMapa(D){const m={};(D.projetos||[]).forEach(pj=>(pj.patrocinadores||[]).forEach(s=>{if(s.cnpj&&s.nome&&!m[s.nome])m[s.nome]=String(s.cnpj).replace(/\D/g,"").slice(0,8)}));return m}
const iniciaisNome=n=>String(n||"").split(/\s+/).filter(w=>w.length>2&&!/^(S\.?A\.?|LTDA\.?|DE|DO|DA|E)$/i.test(w)).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"?";
function empLogosFill(root){const slots=[...root.querySelectorAll(".emp-slot")];if(!slots.length)return;
 const ini=el=>`<span class="emp-ini">${esc(iniciaisNome(el.dataset.n))}</span>`;
 midiaGrupo("empresas").then(G=>{G=G||{};slots.forEach(el=>{const l=el.dataset.c8?G[el.dataset.c8]:null;el.innerHTML=l&&l.img?`<img src="${esc(l.img)}" alt="" loading="lazy" decoding="async">`:ini(el)})}).catch(()=>slots.forEach(el=>{el.innerHTML=ini(el)}))}
function evPatroUF(D,uf){const pj=(D.projetos||[]).filter(p=>p.uf===uf||(p.locais||[]).some(l=>String(l).endsWith("/"+uf))),e={};
 pj.forEach(p=>(p.patrocinadores||[]).forEach(s=>{if(!s.cnpj)return;const x=e[s.nome]||(e[s.nome]={nome:s.nome,valor:0,projetos:0});x.valor+=s.valor||0;x.projetos++}));
 return Object.assign({},D,{uf,total:pj.length,captado_total:pj.reduce((a,p)=>a+(p.captado||0),0),projetos:pj,empresas:Object.values(e).sort((a,b)=>b.valor-a.valor).slice(0,40)})}
function evFrases(D){const cats=Object.values(D.por_categoria||{}),tot=cats.reduce((a,v)=>a+(v.valor_contratado||0),0)||1;
 const cache=cats.find(v=>/cach/i.test(v.nome||"")),vari=cats.find(v=>/v[aá]rios/i.test(v.nome||""));
 const fr=[];
 if(cache&&cache.valor_contratado)fr.push(`<b>${nf(Math.round(100*cache.valor_contratado/tot))}%</b> do valor contratado foi para cachês de artistas.`);
 if(cache&&cache.qtd)fr.push(`Cada cachê saiu, em média, por <b>${brlC(cache.valor_contratado/cache.qtd)}</b>.`);
 if(D.periodo&&D.total){const dias=Math.max(1,Math.round((new Date(D.periodo.ate)-new Date(D.periodo.de))/864e5)+1);fr.push(`Foram <b>${nf(D.total)}</b> contratações de eventos em <b>${nf(dias)}</b> dias: <b>quase ${nf(Math.round(D.total/dias))} contratos</b> por dia.`)}
 if(vari&&vari.valor_contratado)fr.push(`Contratos com vários itens somam <b>${brlC(vari.valor_contratado)}</b>. O valor não é dividido entre os itens, então não dá para saber quanto foi para cada um.`);
 if(!fr.length)return"";
 return`<div class="panel mt"><h2>O que isso significa</h2><ul class="ev-frases">${fr.map(f=>`<li>${f}</li>`).join("")}</ul><p class="small muted" style="margin:10px 0 0">Contas feitas sobre o valor homologado, sem repetir contratos.</p></div>`}
function evKpis(D,cid){const fs=D.fora_da_soma||{},pc=Object.entries(D.por_categoria||{}).sort((a,b)=>b[1].valor_contratado-a[1].valor_contratado),pe=D.pendencias||{};
 const fora=(fs.estimado_sem_homologacao||0)+(fs.registro_precos_teto||0)+(fs.possiveis_duplicatas||0)+(fs.valor_a_conferir||0);
 return`<div class="kpis ev-kpis mt"><div class="kpi" style="--k:#2F6FED"><span>Contratações de eventos</span><strong>${nf(D.total)}</strong><em>${D.periodo?`de ${opData(D.periodo.de)} a ${opData(D.periodo.ate)}`:""}</em></div><div class="kpi" style="--k:#1BAF7A"><span>Valor contratado</span><strong>${brl(D.valor_total)}</strong><em>só o homologado, sem repetir</em></div></div>
 ${pc.length>1?evFrases(D):""}
 <details class="ev-fora mt"><summary>Ver o que ficou de fora da soma${fora?` · ${brl(fora)}`:""}</summary>
 <p class="small muted" style="margin:0">${brl(fs.estimado_sem_homologacao||0)} só estimados (sem homologação). ${brl(fs.registro_precos_teto||0)} em atas de registro de preços (é o teto, não o gasto). ${brl(fs.possiveis_duplicatas||0)} em possíveis republicações do mesmo contrato${fs.valor_a_conferir?`. ${brl(fs.valor_a_conferir)} com valor a conferir (alto demais para o tipo de contrato; provável erro de digitação na fonte, mostrado sem correção)`:""}.${pe.abertas?` ${nf(pe.abertas)} página(s) do PNCP com defeito serão lidas de novo (${esc((pe.dias_com_falha||[]).map(opData).join(", "))}).`:""}</p></details>`}
// o Brasil traz só as 60 cidades que mais gastaram; as demais vêm de cada estado (lista completa)
function evTodasCidades(D){return Promise.all(UFS.map(u=>apiGet("/eventos?uf="+u.uf).then(x=>(x.cidades||[]).map(c=>({...c,uf:u.uf}))).catch(()=>[]))).then(listas=>{
 const todas=[].concat(...listas);if(todas.length<=(D.cidades||[]).length)return D;
 todas.sort((a,b)=>(b.valor||0)-(a.valor||0));return {...D,cidades:todas}})}
function evBusca(id,ph){return`<input id="${id}" class="ev-busca" type="search" placeholder="${esc(ph)}" autocomplete="off" aria-label="${esc(ph)}">`}
function evBrasil(D){const pu=Object.entries(D.por_uf||{}).filter(([,v])=>v.qtd);
 const pxFut=(D.proximos||[]).filter(x=>x.data_evento>=hojeISO()),PX=pxFut.length?pxFut:(D.proximos||[]).slice().sort((a,b)=>a.data_evento<b.data_evento?1:-1),CI=(D.cidades||[]).map((x,i)=>Object.assign({},x,{lugar:i+1}));
 const cidCols=[["Cidade",x=>`<span class="ev-cid"><span class="ev-lugar">${x.lugar}º</span>${x.uf&&UF[x.uf]?bandeiraImg(x.uf,"flag flag-sm"):""}<span>${esc(x.municipio)}/${esc(x.uf||"")}</span></span>`],["Shows",x=>nf(x.qtd),"n"],["Valor",x=>`<span class="ev-caixa">${brlC(x.valor)}</span>`,"n"]];
 return{html:evKpis(D,D.cidades_total??CI.length)+
  `${PX.length?`<div class="panel mt"><div class="ev-cab"><h2>${pxFut.length?"Próximos shows":"Últimos shows com data no contrato"}</h2>${evBusca("evQP","Buscar cidade, artista ou festa")}</div><p class="small muted" style="margin:0 0 8px">${pxFut.length?"Os que têm a data escrita no contrato, a partir de hoje.":`Contratos lidos até ${D.periodo?opData(D.periodo.ate):"a última coleta"}. Os shows com data marcada nessa leitura já aconteceram.`}</p><div id="evLP" class="ev-tab">${table(evCols,PX)}</div></div>`:""}
  <div class="panel mt"><h2>Maiores cachês</h2><div class="ev-tab">${table(evCols,D.maiores||[])}</div></div>
  <div class="g2 mt"><div class="panel"><h2>Por estado</h2><p class="small muted" style="margin:0 0 8px">Toque no estado no seletor acima para ver todos os shows e cidades.</p>${listaUF(pu.map(([u,v])=>({uf:u,k:v.valor,r:brl(v.valor)+` · ${nf(v.qtd)} shows`})))}</div>
  <div class="panel ev-cid-panel"><div class="ev-cab"><h2>Cidades que mais gastaram</h2>${evBusca("evQC","Buscar cidade ou UF")}</div><div id="evLC">${table(cidCols,CI)}</div></div></div>
`,
 mount(){
   const filtra=(L,q,campos)=>{const n=snapNorm(q);return n?L.filter(x=>snapNorm(campos(x).join(" ")).includes(n)):L};
   const pinta=(sel,L,q,campos,cols)=>{const el=$(sel);if(el)el.innerHTML=(filtra(L,q,campos)).length?table(cols,filtra(L,q,campos)):rvazio("Nada encontrado.")};
   const ip=$("#evQP"),ic=$("#evQC");
   if(ip)ip.oninput=debounce(e=>pinta("#evLP",PX,e.target.value.trim(),x=>[x.municipio,x.uf,x.artista,x.evento,x.objeto],evCols),200);
   if(ic)ic.oninput=debounce(e=>pinta("#evLC",CI,e.target.value.trim(),x=>[x.municipio,x.uf],cidCols),200);
 }}}
function evEstado(D){const L=D.itens||[];let q="";
 return{html:evKpis(D,(D.cidades||[]).length)+`<div class="panel mt"><h2>Cidades de ${esc((UF[D.uf]||{}).nome||D.uf)}</h2>${table([["Cidade",x=>esc(x.municipio)],["Shows",x=>nf(x.qtd),"n"],["Valor",x=>brlC(x.valor),"n"]],D.cidades||[])}</div>
  <div class="panel mt"><h2>Todos os shows</h2><div class="filters"><input id="evQ" placeholder="Buscar cidade, artista ou festa" style="flex:1;min-width:160px" autocomplete="off"></div><div id="evL" class="ev-tab"></div></div><div class="rbanner mt small">${esc(D.aviso||"")}</div>`,
  mount(){const pinta=()=>{const n=snapNorm(q),l=n?L.filter(x=>snapNorm([x.municipio,x.artista,x.evento,x.objeto].join(" ")).includes(n)):L;$("#evL").innerHTML=l.length?table(evCols,l):rvazio("Nada encontrado.")};pinta();$("#evQ").oninput=debounce(e=>{q=e.target.value.trim();pinta()},200)}}}
function evPatro(D){const p=$("#evP");if(!p)return;const pj=D.projetos||[];
 const cn8=s=>String(s||"").replace(/\D/g,"").slice(0,8);
 const emp=(D.empresas||[]).length?`<div class="panel mt"><h2>Empresas que mais patrocinaram</h2><p class="small muted" style="margin:0 0 8px">${esc(D.aviso||"")}</p>${table([["Empresa",x=>`<span class="emp-slot" data-c8="${esc(empCnpjMapa(D)[x.nome]||"")}" data-n="${esc(x.nome)}"></span>${esc(x.nome)}`],["Projetos",x=>nf(x.projetos),"n"],["Valor",x=>`<span class="pt-cap">${brlC(x.valor)}</span>`,"n"]],D.empresas)}</div>`:"";
 p.innerHTML=`${emp}<div class="panel mt"><h2>Projetos com a Lei Rouanet</h2><p class="small muted" style="margin:0 0 8px">Projetos culturais de música que captaram recursos pela Lei Rouanet (sistema SALIC), com o valor captado e o aprovado.</p>
  <div class="pt-leg"><span><i style="background:#1BAF7A"></i>Captado: entrou de fato</span><span><i style="background:#2F6FED"></i>Aprovado: teto autorizado</span><span><i style="background:#EB6834"></i>Limite restante</span><span><i style="background:#E5484D"></i>Estourou</span><span><i style="background:#8A919E"></i>Igualou</span></div>
  <div class="kpis"><div class="kpi"><span>Projetos de música com patrocínio</span><strong>${nf(D.total)}</strong></div><div class="kpi"><span>Valor captado</span><strong>${brl(D.captado_total)}</strong></div></div>
  <div class="oc-lista mt" id="evPL"></div></div>`;
 empLogosFill(p);
 opLista($("#evPL"),pj,x=>`<div class="oc-card"><div class="oc-top"><span class="tag">${esc(x.segmento||"Música")}</span>${x.inicio?`<span class="small muted">${opData(x.inicio)} a ${opData(x.fim)}</span>`:""}</div><h3>${esc(x.nome)}</h3>
  <div class="small muted pt-loc">${x.uf&&UF[x.uf]?bandeiraImg(x.uf,"flag flag-sm"):""}<span>${esc(x.municipio||"")}/${esc(x.uf||"")} · proponente: ${esc(x.proponente||"")}</span></div><div class="oc-facts pt-facts"><div><span>Captado</span><b><span class="pt-cap">${brlC(x.captado)}</span></b></div><div><span>Aprovado</span><b><span class="pt-apr">${brlC(x.aprovado)}</span></b></div>${evDifHtml(x)}</div>
  ${(x.patrocinadores||[]).length?`<div class="small oc-cargos"><b>Patrocinadores:</b> ${x.patrocinadores.map(s=>`<span class="oc-sp"><span class="emp-slot" data-c8="${esc(cn8(s.cnpj))}" data-n="${esc(s.nome)}"></span>${esc(s.nome)} (${brlC(s.valor)})</span>`).join(" · ")}</div>`:""}<a class="oc-link" href="${esc(x.url)}" target="_blank" rel="noopener">Ver no VerSalic ›</a></div>`,10,b=>empLogosFill(b))}
/* imagem do título: caminho em midia/ (servidor) ou data URI embutido na resposta /premios (cópia publicada, scripts/enxugar_artefato.py) */
const prmSrc=f=>/^data:/.test(f)?f:"midia/"+f;
P.premio=chave=>({html:`<div id="prmD">${rload()}</div>`,mount(){apiGet("/premios").then(d=>{const box=$("#prmD");if(!box)return;let C,G,E;
  for(const c of d.categorias)for(const g of c.grupos){const e=g.brasil.find(x=>x.chave===chave);if(e){C=c;G=g;E=e}}
  if(!E){box.innerHTML=rvazio("Título não encontrado.");return}
  const cor=/^(campe|ouro)/i.test(E.resultado)?"#F5A524":/^(vice|prata)/i.test(E.resultado)?"#8A94A6":/^bronze/i.test(E.resultado)?"#C47A3A":"#2F6FED",h=E.historia;
  const trilha=G.brasil.slice().sort((a,b)=>a.ano-b.ano);
  box.innerHTML=`<div class="prm-dh">${prmIco(C.slug,30)}<div><h1 style="margin:0">${esc(G.nome)} ${esc(E.ano)}</h1><div class="small muted">${esc(C.nome)}</div></div><span class="prm-r" style="--c:${cor};margin-left:auto">${esc(E.resultado)}</span></div>
  ${h&&h.imagem?`<img class="prm-img" src="${esc(prmSrc(h.imagem))}" alt="${esc(h.titulo)}" loading="lazy" onerror="this.remove()">`:""}
  <div class="kpis3 mt"><div class="kpi"><span>Ano</span><strong>${esc(E.ano)}</strong></div><div class="kpi"><span>Resultado</span><strong style="font-size:17px">${esc(E.resultado)}</strong></div><div class="kpi"><span>Quem / onde</span><strong style="font-size:15px">${esc(E.detalhe||"—")}</strong></div></div>
  <h3 class="seg-h">A história</h3>${h?`<p style="line-height:1.55;margin:0 0 8px">${esc(h.texto)}</p><p class="small muted" style="margin:0">Texto: Wikipédia, verbete <a href="${esu(h.pagina)}" target="_blank" rel="noopener">${esc(h.titulo)}</a> (CC BY-SA).</p>`:`<p class="small muted" style="margin:0">Ainda não há texto de história coletado para este título.</p>`}
  <h3 class="seg-h">Trajetória do Brasil: ${esc(G.nome)}</h3><div class="prm-trilha">${trilha.map(x=>`<a href="#/premio/${x.chave}" class="${x.chave===chave?"on":""}"><b>${esc(x.ano)}</b><span>${esc(x.resultado)}</span></a>`).join("")}</div>
  <p class="small muted" style="margin:12px 0 0">Fonte deste item: <a href="${esu(E.fonte||G.fonte)}" target="_blank" rel="noopener">${esc((E.fonte||G.fonte).replace(/^https?:\/\//,"").split("/")[0])}</a></p>`}).catch(e=>{const b=$("#prmD");if(b)b.innerHTML=rerro(e)})}});
P.premios=slug=>{let D=null;
 return{html:`<div class="ph"><div><h1>Prêmios</h1><p>Títulos e medalhas do Brasil, esporte por esporte, e brasileiros premiados.</p></div></div><div id="prmBox">${API.on?rload():`<div class="rbanner">Os prêmios aparecem quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`}</div>`,
 mount(){if(!API.on)return;apiGet("/premios").then(d=>{D=d;const box=$("#prmBox");if(!box)return;const cats=d.categorias,cur=cats.find(c=>c.slug===slug);
  const resCor=r=>/^(campe|ouro)/i.test(r)?"#F5A524":/^(vice|prata)/i.test(r)?"#8A94A6":/^bronze/i.test(r)?"#C47A3A":"#2F6FED";
  const cards=`<div class="panel"><div class="filters"><select id="prmSel" data-titulo="Esporte" data-pill="Esporte" data-sembusca><option value="">Todos os esportes</option>${cats.map(c=>`<option value="${c.slug}"${cur&&cur.slug===c.slug?" selected":""}>${esc(c.nome)}</option>`).join("")}</select></div></div>`;
  const partes=(t,n)=>{const fr=(t||"").split(/(?<=[.!?])\s+/).filter(Boolean),o=[],k=Math.ceil(fr.length/n)||1;for(let i=0;i<n;i++)o.push(fr.slice(i*k,(i+1)*k).join(" "));return o};
  const imgs=(h,E,n)=>{const l=[h&&h.imagem,...(E.imagens||[])].filter(Boolean).slice(0,n);return l.length?`<div class="prm-imgs n${l.length}">${l.map(f=>`<img src="${esc(prmSrc(f))}" alt="${esc(h?h.titulo:"")}" loading="lazy" onerror="this.remove()">`).join("")}</div>`:""};
  const pre=(E,G)=>`<div class="prm-pre"><span class="prm-r" style="--c:${resCor(E.resultado)}">${esc(E.resultado)}</span><span>${esc(E.ano)}${E.detalhe?" · "+esc(E.detalhe):""} · ${esc(G.nome)}</span></div>`;
  const rp=(t)=>t?`<p class="prm-p">${esc(t)}</p>`:"";
  const jog=E=>E.jogadores&&E.jogadores.length?`<h4 class="prm-sh">Jogadores</h4><div class="prm-jog">${E.jogadores.map(j=>`<span><b>${esc(j.nome)}</b>${j.funcao?`<small>${esc(j.funcao)}</small>`:""}</span>`).join("")}</div>${E.jogadores_fonte?`<p class="small muted" style="margin:6px 0 0">Fonte: <a href="${esc(E.jogadores_fonte)}" target="_blank" rel="noopener">${esc(E.jogadores_fonte.replace(/^https?:\/\//,"").split("/")[0])}</a></p>`:""}`:"";
  const tit=(E,G)=>(E.historia&&E.historia.titulo)||`${G.nome} ${E.ano}`;
  const fonteH=E=>E.historia?`<p class="small muted" style="margin:8px 0 0">Texto: <a href="${esc(E.historia.pagina)}" target="_blank" rel="noopener">Wikipédia</a> (CC BY-SA)</p>`:"";
  const recente=(E,G)=>{const h=E.historia,[a,b,c3]=partes(h&&h.texto,3);return`<article class="panel mt prm-rec"><div class="prm-tag">Premiação mais recente</div><h2 class="prm-tt">${esc(tit(E,G))}</h2>${rp(a)}${imgs(h,{},1).replace("prm-imgs","prm-imgs grande")}${rp(b)}${imgs(null,E,2)}${jog(E)}${rp(c3)}${pre(E,G)}${fonteH(E)}<a class="prm-ver" href="#/premio/${E.chave}">ver trajetória ›</a></article>`};
  const antiga=(E,G)=>{const h=E.historia;return`<article class="prm-ant"><h3 class="prm-tt">${esc(tit(E,G))}</h3>${imgs(h,E,1)}${rp(h&&h.texto).replace("prm-p","prm-p prm-4")}${pre(E,G)}<a class="prm-ver" href="#/premio/${E.chave}">ver mais ›</a></article>`};
  const quando=E=>{const t=(E.historia&&E.historia.texto)||"",m=t.slice(0,400).match(/\d{1,2}(?:º)? de [a-zç]+(?: de \d{4})? (?:a|até|à|e) \d{1,2}(?:º)? de [a-zç]+ de \d{4}/i);return m?m[0]:""};
  const inicio=cats=>{const todos=cats.flatMap(c=>c.grupos.flatMap(g=>g.brasil.map(e=>({C:c,G:g,E:e})))).sort((x,y)=>y.E.ano-x.E.ano||(y.E.historia?1:0)-(x.E.historia?1:0));
   const vistos=new Set(),mat=todos.filter(x=>x.E.historia&&!vistos.has(x.E.historia.titulo)&&vistos.add(x.E.historia.titulo)).slice(0,9),dat=todos.slice(0,12);
   return`<h3 class="seg-h">Conquistas mais recentes</h3>${mat.length?`<div class="prm-ants">${mat.map(x=>`<article class="prm-ant"><div class="prm-tag">${esc(x.C.nome)}</div>${antiga(x.E,x.G).replace('<article class="prm-ant">',"").replace(/<\/article>$/,"")}</article>`).join("")}</div>`:`<p class="small muted">As matérias aparecem quando a coleta da Wikipédia for feita.</p>`}
   <h3 class="seg-h">Datas das disputas recentes</h3><div class="panel">${table([["Campeonato",x=>esc(tit(x.E,x.G))],["Esporte",x=>esc(x.C.nome)],["Quando",x=>esc(quando(x.E)||String(x.E.ano))],["Brasil",x=>`<span class="prm-r" style="--c:${resCor(x.E.resultado)}">${esc(x.E.resultado)}</span>`]],dat,x=>"#/premio/"+x.E.chave)}<p class="small muted" style="margin:8px 0 0">Data completa só quando o texto da Wikipédia traz; senão, só o ano.</p></div>`};
  const det=c=>{const todos=c.grupos.flatMap(g=>g.brasil.map(e=>({E:e,G:g}))).sort((x,y)=>y.E.ano-x.E.ano);const [r,...ant]=todos;
   return`<div class="panel mt prm-h">${prmIco(c.slug,34)}<div><h2 style="margin:0">${esc(c.nome)}</h2><p class="small muted" style="margin:2px 0 0">${esc(c.resumo)}</p></div></div>`+(r?recente(r.E,r.G):"")+(ant.length?`<h3 class="seg-h">Premiações anteriores</h3><div class="prm-ants">${ant.slice(0,8).map(x=>antiga(x.E,x.G)).join("")}</div>`:"")+`<h3 class="seg-h">Todos os resultados</h3>`+c.grupos.map(g=>`<div class="panel mt"><h3 class="seg-h" style="margin-top:0">${esc(g.nome)}</h3>${g.descricao?`<p class="small muted" style="margin:0 0 8px">${esc(g.descricao)}</p>`:""}${g.brasil.length?table([["Ano",x=>x.ano],["Resultado",x=>`<span class="prm-r" style="--c:${resCor(x.resultado)}">${esc(x.resultado)}</span>`],["Quem / onde",x=>esc(x.detalhe||"—")+(x.historia?' <span class="prm-ver">ver história ›</span>':' <span class="prm-ver">ver ›</span>')]],g.brasil.slice().sort((a,b)=>b.ano-a.ano),x=>"#/premio/"+x.chave):`<p class="small muted" style="margin:0">Sem resultados listados.</p>`}<p class="small muted" style="margin:8px 0 0">Fonte: <a href="${esc(g.fonte)}" target="_blank" rel="noopener">${esc(g.fonte.replace(/^https?:\/\//,"").split("/")[0])}</a></p></div>`).join("")};
  box.innerHTML=cards+(cur?det(cur):inicio(cats))+`<p class="small muted" style="margin-top:14px">${esc(d.aviso)}</p>`;const ps=$("#prmSel");if(ps)ps.onchange=()=>{location.hash="#/premios"+(ps.value?"/"+ps.value:"")}}).catch(e=>{const b=$("#prmBox");if(b)b.innerHTML=rerro(e)})}}};
