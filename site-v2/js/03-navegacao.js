/* ---------- busca global ---------- */
function renderSearch(){} // definida em 06-congresso-eleicoes.js, com os dados oficiais
const TRAVA={chaves:new Set(),y:0};
function travar(chave,on){const antes=TRAVA.chaves.size;on?TRAVA.chaves.add(chave):TRAVA.chaves.delete(chave);const b=document.body,d=TRAVA.chaves.size;
 if(!antes&&d){TRAVA.y=scrollY;Object.assign(b.style,{position:"fixed",top:-TRAVA.y+"px",left:"0",right:"0",width:"100%"})}
 else if(antes&&!d){Object.assign(b.style,{position:"",top:"",left:"",right:"",width:""});scrollTo({top:TRAVA.y,behavior:"instant"})}}
function ancorarBusca(){const g=$("#openSearch"),ov=$("#searchOv");if(ehCel()||!g||!g.offsetParent){ov.style.removeProperty("--sx");return}const r=g.getBoundingClientRect(),top=$(".top").getBoundingClientRect().bottom;const w=Math.min(Math.max(r.width,560),innerWidth-r.left-16);ov.style.setProperty("--sx",r.left+"px");ov.style.setProperty("--sw",w+"px");ov.style.setProperty("--st",(r.bottom+6)+"px");ov.style.setProperty("--sov",top+"px")}
addEventListener("resize",()=>{if($("#searchOv").classList.contains("open"))ancorarBusca()});
function openSearch(q=""){closeAll();ancorarBusca();travar("busca",true);$("#searchOv").classList.add("open");$("#openSearch").classList.add("ativo");const i=$("#sInput");i.value=q;renderSearch(q);setTimeout(()=>i.focus(),30)}
function closeSearch(){if(!$("#searchOv").classList.contains("open"))return;$("#searchOv").classList.remove("open");$("#openSearch").classList.remove("ativo");travar("busca",false)}
$("#sClose").onclick=()=>closeSearch();
$("#sInput").oninput=e=>renderSearch(e.target.value);
$("#searchOv").onclick=e=>{if(e.target.id==="searchOv")closeSearch()};
$("#openSearch").onclick=()=>openSearch();$("#openSearch").onkeydown=e=>{if(e.key==="Enter")openSearch()};
$("#bSearch").onclick=()=>openSearch();
document.addEventListener("keydown",e=>{if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k")||e.key==="/"&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();openSearch()}if(e.key==="Escape"){if($("#searchOv").classList.contains("open"))closeSearch();else if($("#popOv").classList.contains("open"))closePop();else closeAll()}});

/* ---------- tema e menu móvel ---------- */
function closeAll(){$("#sheet").classList.remove("open");$("#sheetOv").classList.remove("open");travar("menu",false)}
function toggleTheme(){const q=prefs();q.tema=document.documentElement.dataset.theme==="dark"?"claro":"escuro";salvarPrefs(q)}

/* troca de tema: o sol vira lua (o recorte desliza e os raios somem) e as cores da tela mudam devagar */
function tmEstado(b,lua){const svg=b.querySelector(".tm-svg");if(!svg)return;const rec=svg.querySelector(".tm-recorte"),raios=svg.querySelector(".tm-raios");
 rec.setAttribute("cx",lua?17:26);rec.setAttribute("cy",lua?7:4);raios.style.opacity=lua?0:1;svg.style.transition="none";svg.style.transform=`rotate(${lua?-180:0}deg)`}
function tmAnima(b,lua){const svg=b.querySelector(".tm-svg");if(!svg)return;const rec=svg.querySelector(".tm-recorte"),raios=svg.querySelector(".tm-raios");
 const [x0,y0,x1,y1]=lua?[26,4,17,7]:[17,7,26,4];const t0=performance.now(),D=900;
 svg.style.transition="transform .9s cubic-bezier(.4,0,.2,1)";svg.style.transform=`rotate(${lua?-180:0}deg)`;
 const f=t=>{const k=Math.min(1,(t-t0)/D),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;rec.setAttribute("cx",x0+(x1-x0)*e);rec.setAttribute("cy",y0+(y1-y0)*e);raios.style.opacity=lua?1-e:e;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
let TM_FIM=null;
function temaComAnimacao(){const h=document.documentElement,b=document.getElementById("btnTheme");const vaiEscuro=h.dataset.theme!=="dark";
 if(semMov()){toggleTheme();return}
 window.TM_ANIM=true;clearTimeout(TM_FIM);h.classList.add("tema-troca");if(b)tmAnima(b,vaiEscuro);toggleTheme();
 TM_FIM=setTimeout(()=>{h.classList.remove("tema-troca");window.TM_ANIM=false;if(b)tmEstado(b,h.dataset.theme==="dark")},950)}
$("#btnTheme").onclick=temaComAnimacao;
$("#bMore").onclick=()=>{closeSearch();closeAll();$("#sheet").classList.add("open");$("#sheetOv").classList.add("open");travar("menu",true)};
$("#sheetOv").onclick=closeAll;$("#sheetX").onclick=closeAll;$("#sheet").addEventListener("click",e=>{if(e.target.closest("a"))closeAll()});

/* ---------- janelas flutuantes ---------- */
const DETAIL={multaempresa:"Empresa e multas",famoso:"Artista ou famoso",pesquisa:"Pesquisa",instituto:"Instituição",indicado:"Indicado",pessoa:"Pessoa",orgao:"Órgão",empresa:"Empresa",contrato:"Contrato",obra:"Obra",projeto:"Projeto",votacao:"Votação",norma:"Norma",premio:"Título"};
let popStack=[];
function popTitle(path,k){const h=$("#popB h1");return`${DETAIL[k]}: <b>${h?esc(h.textContent):""}</b>`}
function openPop(path,push=true){const[k,...args]=path.split("/");if(!DETAIL[k]||!P[k])return false;
 if(push&&popStack[popStack.length-1]!==path)popStack.push(path);
 const ov=$("#popOv"),wasOpen=ov.classList.contains("open");
 const r=P[k](...args);$("#popB").innerHTML=r.html;ov.classList.add("open");travar("pop",true);
 if(!wasOpen){$("#pop").style.translate="";}
 r.mount&&r.mount();
 $("#popB").querySelectorAll("[data-open-search]").forEach(el=>el.onclick=()=>openSearch());
 $("#popT").innerHTML=popTitle(path,k);const pt=$("#popB");if(pt){const ob=new MutationObserver(()=>{if(pt.querySelector("h1")&&$("#popOv").classList.contains("open")){$("#popT").innerHTML=popTitle(path,k);ob.disconnect()}});ob.observe(pt,{childList:true,subtree:true})}$("#popFull").setAttribute("href","#/"+path);
 $("#popBack").style.visibility=popStack.length>1?"visible":"hidden";$("#popB").scrollTop=0;
 if(!wasOpen)setTimeout(()=>$("#popX").focus(),20);return true}
function closePop(){const ov=$("#popOv");if(!ov.classList.contains("open"))return;ov.classList.remove("open");$("#popB").innerHTML="";popStack=[];travar("pop",false)}
$("#popX").onclick=closePop;
$("#popBack").onclick=()=>{popStack.pop();const last=popStack[popStack.length-1];last?openPop(last,false):closePop()};
$("#popFull").onclick=()=>{const h=$("#popFull").getAttribute("href");closePop();if(location.hash===h)route()};
$("#popOv").addEventListener("mousedown",e=>{if(e.target.id==="popOv")closePop()});
document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#/"]');if(!a||a.hasAttribute("data-full"))return;const path=a.getAttribute("href").slice(2);if(a.closest("[data-zinline]"))return;if(/^uf\/[A-Z]{2}$/.test(path)&&CURSEC&&!$("#hmapcard")){e.preventDefault();closePop();location.hash="#/"+path+"/"+CURSEC;return}if(path.startsWith("uf/")&&$("#hmapcard")){e.preventDefault();closePop();closeSearch();closeAll();showStateInline(path.split("/")[1]);return}if(DETAIL[path.split("/")[0]]){e.preventDefault();closeSearch();closeAll();openPop(path)}},true);
(function(){const h=$("#popH"),pop=$("#pop");let sx,sy,ox=0,oy=0,on=false;
 h.addEventListener("pointerdown",e=>{if(innerWidth<=760||e.target.closest("button,a"))return;on=true;h.classList.add("drag");const t=(pop.style.translate||"0px 0px").split(" ");ox=parseFloat(t[0])||0;oy=parseFloat(t[1])||0;sx=e.clientX;sy=e.clientY;h.setPointerCapture(e.pointerId)});
 h.addEventListener("pointermove",e=>{if(!on)return;pop.style.translate=`${ox+e.clientX-sx}px ${oy+e.clientY-sy}px`});
 const end=()=>{on=false;h.classList.remove("drag")};h.addEventListener("pointerup",end);h.addEventListener("pointercancel",end)})();

/* ---------- seletor em janela no celular ---------- */
const ehCel=()=>matchMedia("(max-width:760px)").matches;
let pkSel=null;
const TITULOS={hreg:"Região",ereg2:"Região",harr:"Estado",areg:"Região",aord:"Ordenar por",citySel:"Cidade",ca:"Primeiro item",cb:"Segundo item",pcg:"Cargo",puf:"Estado",emuf:"Estado",cu:"Estado",cc:"Categoria",cs:"Situação",ntp:"Tipo de norma",nes:"Esfera",nst:"Situação",oe:"Esfera",mm:"Indicador"};
function rotuloSelect(sel){const l=sel.getAttribute("aria-label")||sel.dataset.titulo||TITULOS[sel.id];if(l)return l;const t=(sel.options[0]||{}).text||"";const m=t.match(/^Tod[oa]s (?:os |as )?(.+)$/i);if(m)return m[1][0].toUpperCase()+m[1].slice(1);const o=sel.options[0];return o&&o.value===""?o.text.replace(/…$/,""):"Selecionar"}
function abrirPicker(sel){pkSel=sel;$("#pkT").textContent=rotuloSelect(sel);const muitos=sel.options.length>10&&!sel.hasAttribute("data-sembusca");$("#pkQ").style.display=muitos?"":"none";$("#pkQ").value="";desenharPicker("");$("#pkOv").classList.add("open");travar("picker",true);
 const at=$("#pkL").querySelector(".on");at&&at.scrollIntoView({block:"center"})}
function desenharPicker(q){const n=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();let html="",grupo=null;
 [...pkSel.options].forEach((o,i)=>{if(o.disabled&&o.value!=="")return;if(q&&!n(o.text).includes(n(q)))return;const g=o.parentElement.tagName==="OPTGROUP"?o.parentElement.label:null;if(g&&g!==grupo){html+=`<div class="pk-g">${esc(g)}</div>`;grupo=g}
  const bf=UF[o.value]&&o.value.length===2?bandeiraImg(o.value,"flag flag-sm"):"",ehP=/partido/i.test(pkSel.dataset.titulo||"")&&o.value!==""&&!/^(Tod|Mais votado|Sem partido)/i.test(o.text),lg=ehP?`<i class="pk-lg" data-ps="${esc(o.text.split(" — ")[0].trim())}"></i>`:"";
  html+=`<button type="button" data-i="${i}" class="${o.selected?"on":""}">${bf||lg?`<span class="pk-m">${bf}${lg}</span>`:""}<span class="pk-t">${esc(o.text)}</span>${o.selected?'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m5 12 5 5 9-10"/></svg>':""}</button>`});
 $("#pkL").innerHTML=html||'<p class="muted small" style="padding:12px">Nada encontrado.</p>';
 if($("#pkL").querySelector("[data-ps]"))midiaLogos(["partidos"]).then(L=>{$("#pkL").querySelectorAll("[data-ps]").forEach(el=>{const l=logoPart(L,el.dataset.ps);if(l&&l.img&&!el.firstChild)el.appendChild(imgLogo(l,22,el.dataset.ps))})}).catch(()=>{});
 $("#pkL").querySelectorAll("button").forEach(b=>b.onclick=()=>{pkSel.selectedIndex=+b.dataset.i;pkSel.dispatchEvent(new Event("change",{bubbles:true}));fecharPicker()})}
function fecharPicker(){if(!$("#pkOv").classList.contains("open"))return;$("#pkOv").classList.remove("open");travar("picker",false);pkSel=null}
$("#pkQ").oninput=e=>desenharPicker(e.target.value);$("#pkX").onclick=fecharPicker;$("#pkOv").addEventListener("click",e=>{if(e.target.id==="pkOv")fecharPicker()});
const pegaSelect=e=>{if(!ehCel())return;const s=e.target.closest&&e.target.closest("select");if(!s||s.disabled||s.closest(".pk"))return;e.preventDefault();e.stopPropagation();s.blur();abrirPicker(s)};
document.addEventListener("mousedown",pegaSelect,true);document.addEventListener("touchend",pegaSelect,{capture:true,passive:false});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#pkOv").classList.contains("open")){e.stopPropagation();fecharPicker()}},true);
/* altura do topo para os elementos fixos */
function medirTopo(){const t=document.querySelector(".top");t&&document.documentElement.style.setProperty("--toph",t.offsetHeight+"px")}
addEventListener("resize",medirTopo);medirTopo();

/* ---------- vistos recentemente e localização ---------- */

function vistos(){try{return JSON.parse(localStorage.getItem("bm-vistos")||"[]")}catch(e){return[]}}

/* ---------- preferências (ficam só neste navegador) ---------- */
const PREF_PADRAO={tema:"claro"};
function prefs(){let p={};try{p=JSON.parse(localStorage.getItem("bm-prefs")||"{}");if(!localStorage.getItem("bm-prefs")&&localStorage.getItem("bm-theme")==="dark")p.tema="escuro"}catch(e){}return{...PREF_PADRAO,...p}}
function salvarPrefs(p){try{localStorage.setItem("bm-prefs",JSON.stringify(p))}catch(e){}aplicarPrefs()}
const ICO_TEMA='<svg class="tm-svg" viewBox="0 0 24 24"><defs><mask id="tmMascara"><rect x="-4" y="-4" width="32" height="32" fill="#fff"/><circle class="tm-recorte" cx="26" cy="4" r="6.6" fill="#000"/></mask></defs><circle class="tm-sol" cx="12" cy="12" r="4.6" mask="url(#tmMascara)"/><g class="tm-raios" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>';
function aplicarPrefs(){const p=prefs(),r=document.documentElement;const esc=p.tema==="escuro"||(p.tema==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);r.dataset.theme=esc?"dark":"light";r.classList.remove("fonte-grande","sem-animacao");
 const b=document.getElementById("btnTheme");if(b){const t=esc?"Ativar o modo claro":"Ativar o modo escuro";if(!b.querySelector(".tm-svg"))b.innerHTML=ICO_TEMA;if(!window.TM_ANIM)tmEstado(b,esc);b.setAttribute("aria-label",t);b.title=t}}
const semMov=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const iniciais=n=>{const w=n.trim().split(/\s+/);return(w[0][0]+(w.length>1?w[w.length-1][0]:"")).toUpperCase()};

/* confirmação dentro da página (o confirm() do navegador é bloqueado em páginas incorporadas) */
function confirmar(texto,sim="Confirmar"){return new Promise(ok=>{const d=document.createElement("dialog");d.className="conf";d.innerHTML=`<p>${esc(texto)}</p><div class="cab-d"><button type="button" class="btn" value="nao">Cancelar</button><button type="button" class="btn pri" value="sim">${esc(sim)}</button></div>`;
 d.onclick=e=>{const b=e.target.closest("button");if(b){d.close(b.value)}else if(e.target===d)d.close("nao")};d.onclose=()=>{ok(d.returnValue==="sim");d.remove()};document.body.appendChild(d);d.showModal()})}

/* ---------- partidos: logos, cadeiras, hemiciclo, mapa de bolhas e indicações ---------- */

/* número de municípios (IBGE) e cadeiras de cada casa (Constituição, arts. 27, 45 e 46) */
const NMUN={SP:645,MG:853,RS:497,BA:417,PR:399,SC:295,GO:246,PI:224,PB:223,MA:217,PE:184,CE:184,RN:167,PA:144,MT:141,TO:139,AL:102,RJ:92,MS:79,ES:78,SE:75,AM:62,RO:52,AC:22,AP:16,RR:15,DF:0};
const CASAS={camara:{n:"Câmara dos Deputados",curto:"Câmara",tot:u=>BANC[u.uf]||8,un:"cadeiras"},senado:{n:"Senado Federal",curto:"Senado",tot:()=>3,un:"cadeiras"},assembleia:{n:"Assembleias Legislativas",curto:"Assembleias",tot:u=>{const d=BANC[u.uf]||8;return d<=12?d*3:36+(d-12)},un:"cadeiras"},
 presidente:{n:"Presidência da República",curto:"Presidência",tot:u=>u.uf==="DF"?1:0,un:"cargo",exec:true},governador:{n:"Governadores",curto:"Governadores",tot:()=>1,un:"governador",exec:true},prefeito:{n:"Prefeitos",curto:"Prefeituras",tot:u=>NMUN[u.uf],un:"prefeituras",exec:true}};
function hemiciclo(grupos,{w=300,h=160,dot}={}){const N=grupos.reduce((a,g)=>a+g[1],0);if(!N)return"";
 const rows=N<=12?1:N<=40?3:N<=100?5:N<=300?8:N<=600?11:N<=1500?16:30;const R0=rows===1?1:.38;const rs=Array.from({length:rows},(_,i)=>rows===1?1:R0+(1-R0)*i/(rows-1));
 const soma=rs.reduce((a,b)=>a+b,0);let cap=rs.map(r=>Math.max(1,Math.round(N*r/soma)));cap[rows-1]+=N-cap.reduce((a,b)=>a+b,0);
 const espa=Rx=>Math.min(...rs.map((r,i)=>cap[i]>1?Math.PI*r*Rx/(cap[i]-1):Rx),rows>1?(1-R0)*Rx/(rows-1):Rx);
 let R=Math.min(w/2-4,h-6),dr=dot||Math.max(1.1,Math.min(9,espa(R)*.42));
 for(let k=0;k<3;k++){R=Math.min(w/2-dr-3,h-2*dr-6);if(!dot)dr=Math.max(1.1,Math.min(9,espa(R)*.42));else dr=Math.min(dot,Math.max(2,espa(R)*.48))}
 const cx=w/2,cy=h-dr-3;const pts=[];
 rs.forEach((r,i)=>{const n=cap[i];for(let j=0;j<n;j++){const a=n===1?Math.PI/2:Math.PI*(1-(j)/(n-1));pts.push({a,r,x:cx+Math.cos(a)*r*R,y:cy-Math.sin(a)*r*R})}});
 pts.sort((p,q)=>q.a-p.a||p.r-q.r);

 let k=0,out="";grupos.forEach(g=>{for(let j=0;j<g[1];j++){const p=pts[k++];if(!p)continue;out+=`<circle data-i="${k-1}" data-p="${esc(g[0])}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${dr.toFixed(1)}" fill="${g[2]}"><title>${esc(g[0])}</title></circle>`}});
 return`<svg class="hemi" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Composição: ${N} cadeiras"><defs></defs>${out}<text x="${cx}" y="${cy-(rows===1?R*.28:2)}" text-anchor="middle" font-size="${Math.max(13,R*.2)}" font-weight="700" fill="var(--ink)">${nf(N)}</text></svg>`}

/* ---------- indicações ---------- */
const COLEGIADOS=[
 {n:"Supremo Tribunal Federal (STF)",g:[["Indicados pelo Presidente da República e aprovados pelo Senado",11,"#7DB2F0"]],r:"11 ministros. Ficam no cargo até os 75 anos."},
 {n:"Superior Tribunal de Justiça (STJ)",g:[["Juízes dos Tribunais Regionais Federais",11,"#7DB2F0"],["Desembargadores dos Tribunais de Justiça",11,"#8CDBB6"],["Advogados e membros do Ministério Público",11,"#F9CE75"]],r:"33 ministros, nomeados pelo Presidente a partir de lista do STJ, com aprovação do Senado."},
 {n:"Tribunal Superior Eleitoral (TSE)",g:[["Ministros do STF",3,"#7DB2F0"],["Ministros do STJ",2,"#8CDBB6"],["Juristas nomeados pelo Presidente (lista do STF)",2,"#F9CE75"]],r:"7 membros, com mandato de 2 anos."},
 {n:"Tribunal de Contas da União (TCU)",g:[["Escolhidos pelo Congresso Nacional",6,"#8CDBB6"],["Indicado pelo Presidente (livre escolha)",1,"#7DB2F0"],["Indicados pelo Presidente entre auditores e procuradores do TCU",2,"#BC9AE9"]],r:"9 ministros. Os indicados pelo Presidente passam pelo Senado."},
 {n:"Superior Tribunal Militar (STM)",g:[["Exército",4,"#8CDBB6"],["Marinha",3,"#7DB2F0"],["Aeronáutica",3,"#BC9AE9"],["Civis",5,"#F9CE75"]],r:"15 ministros, nomeados pelo Presidente com aprovação do Senado."},
 {n:"Diretoria do Banco Central",g:[["Presidente do BC",1,"#F69981"],["Diretores",8,"#7DB2F0"]],r:"Indicados pelo Presidente e aprovados pelo Senado, com mandatos fixos de 4 anos."}];
const CARGOS_IND=[
 ["Federal","Judiciário","Ministro do STF","Presidente da República","Senado (maioria absoluta)","Até os 75 anos"],
 ["Federal","Judiciário","Ministro do STJ","Presidente, a partir de lista do STJ","Senado","Até os 75 anos"],
 ["Federal","Judiciário","Ministro do STM","Presidente da República","Senado","Até os 75 anos"],
 ["Federal","Judiciário","Ministro jurista do TSE","Presidente, a partir de lista do STF","Não passa pelo Senado","2 anos, renovável uma vez"],
 ["Federal","Controle","Ministro do TCU","Congresso Nacional (6) ou Presidente (3)","Senado, para os indicados pelo Presidente","Até os 75 anos"],
 ["Federal","Controle","Procurador-Geral da República","Presidente, entre membros do Ministério Público da União","Senado","2 anos, com recondução"],
 ["Federal","Executivo","Ministro de Estado","Presidente da República","Livre nomeação","Sem mandato fixo"],
 ["Federal","Executivo","Advogado-Geral da União","Presidente da República","Livre nomeação","Sem mandato fixo"],
 ["Federal","Autarquias","Presidente e diretores do Banco Central","Presidente da República","Senado","4 anos"],
 ["Federal","Autarquias","Diretores de agências reguladoras","Presidente da República","Senado","5 anos"],
 ["Federal","Executivo","Embaixador (chefe de missão)","Presidente da República","Senado","Sem mandato fixo"],
 ["Federal","Estatais","Presidentes de empresas estatais","Governo, pelo conselho de administração","Requisitos da Lei das Estatais","Conforme o estatuto"],
 ["Estadual","Executivo","Secretário estadual","Governador","Livre nomeação","Sem mandato fixo"],
 ["Estadual","Controle","Conselheiro do Tribunal de Contas do Estado","Assembleia Legislativa (4) ou Governador (3)","Assembleia Legislativa","Até os 75 anos"],
 ["Estadual","Controle","Procurador-Geral de Justiça","Governador, a partir de lista tríplice do Ministério Público","Conforme a Constituição do estado","2 anos, com recondução"],
 ["Estadual","Judiciário","Desembargador pelo quinto constitucional","Governador, a partir de lista do Tribunal de Justiça","Não passa pela Assembleia","Até os 75 anos"],
 ["Estadual","Estatais","Presidentes de estatais estaduais","Governador","Conselho de administração","Conforme o estatuto"],
 ["Municipal","Executivo","Secretário municipal","Prefeito","Livre nomeação","Sem mandato fixo"],
 ["Municipal","Executivo","Subprefeito ou administrador regional","Prefeito","Livre nomeação","Sem mandato fixo"],
 ["Municipal","Estatais","Presidentes de empresas e autarquias municipais","Prefeito","Conforme a lei municipal","Conforme o estatuto"]];

/* ---------- quem está no cargo (fontes oficiais, consulta em out/2026) ---------- */
const NO_CARGO=[
 {n:"Supremo Tribunal Federal (STF)",fonte:"Portal do STF, composição atual",obs:"10 ministros em exercício e 1 vaga aberta desde a aposentadoria de Luís Roberto Barroso, em 2025.",lista:[
  ["Edson Fachin","Presidente","Indicado por Dilma Rousseff, 2015"],["Alexandre de Moraes","Vice-presidente","Indicado por Michel Temer, 2017"],["Gilmar Mendes","Decano","Indicado por Fernando Henrique Cardoso, 2002"],
  ["Cármen Lúcia","","Indicada por Luiz Inácio Lula da Silva, 2006"],["Dias Toffoli","","Indicado por Luiz Inácio Lula da Silva, 2009"],["Luiz Fux","","Indicado por Dilma Rousseff, 2011"],
  ["Nunes Marques","","Indicado por Jair Bolsonaro, 2020"],["André Mendonça","","Indicado por Jair Bolsonaro, 2021"],["Cristiano Zanin","","Indicado por Luiz Inácio Lula da Silva, 2023"],
  ["Flávio Dino","","Indicado por Luiz Inácio Lula da Silva, 2024"],["Vaga aberta","","Aguarda indicação do Presidente e aprovação do Senado"]]},
 {n:"Tribunal de Contas da União (TCU)",fonte:"Portal do TCU, autoridades",obs:"9 ministros. A presidência é renovada a cada ano pelo próprio plenário.",lista:[
  ["Vital do Rêgo Filho","Presidente",""],["Jorge Oliveira","Vice-presidente",""],["Walton Alencar Rodrigues","",""],["Benjamin Zymler","",""],["Augusto Nardes","",""],
  ["Antonio Anastasia","",""],["Jhonatan de Jesus","",""],["Odair Cunha","",""],["Rodrigo Pacheco","",""]]},
 {n:"Tribunal Superior Eleitoral (TSE)",fonte:"Portal do TSE, composição da Corte",obs:"7 ministros efetivos, com mandatos de 2 anos.",lista:[
  ["Nunes Marques","Presidente","Vem do STF"],["André Mendonça","Vice-presidente","Vem do STF"],["Dias Toffoli","","Vem do STF"],["Ricardo Villas Bôas Cueva","Corregedor-geral","Vem do STJ"],
  ["Sebastião Reis Júnior","","Vem do STJ"],["Floriano de Azevedo Marques Neto","","Jurista"],["Estela Aranha","","Jurista"]]},
 {n:"Superior Tribunal de Justiça (STJ)",fonte:"Portal do STJ (presidência, out/2026) e composição divulgada em ago/2025",obs:"33 ministros. Luis Felipe Salomão preside o tribunal no biênio 2026-2028.",lista:[["Luis Felipe Salomão", "Presidente", ""],["Mauro Campbell Marques", "Vice-presidente", ""],["Herman Benjamin", "Ministro", ""],["Nancy Andrighi", "Ministra", ""],["João Otávio de Noronha", "Ministro", ""],["Humberto Martins", "Ministro", ""],["Maria Thereza de Assis Moura", "Ministra", ""],["Og Fernandes", "Ministro", ""],["Benedito Gonçalves", "Ministro", ""],["Raul Araújo", "Ministro", ""],["Maria Isabel Gallotti", "Ministra", ""],["Antonio Carlos Ferreira", "Ministro", ""],["Ricardo Villas Bôas Cueva", "Ministro", ""],["Sebastião Reis Júnior", "Ministro", ""],["Marco Buzzi", "Ministro", ""],["Marco Aurélio Bellizze", "Ministro", ""],["Sérgio Kukina", "Ministro", ""],["Moura Ribeiro", "Ministro", ""],["Regina Helena Costa", "Ministra", ""],["Rogerio Schietti", "Ministro", ""],["Gurgel de Faria", "Ministro", ""],["Reynaldo Soares da Fonseca", "Ministro", ""],["Ribeiro Dantas", "Ministro", ""],["Antonio Saldanha Palheiro", "Ministro", ""],["Joel Ilan Paciornik", "Ministro", ""],["Francisco Falcão", "Ministro", ""],["Messod Azulay Neto", "Ministro", ""],["Paulo Sérgio Domingues", "Ministro", ""],["Teodoro Silva Santos", "Ministro", "Posse em 2023, vaga de desembargador"],["José Afrânio Vilela", "Ministro", "Posse em 2023, vaga de desembargador"],["Daniela Teixeira", "Ministra", "Posse em 2023, vaga da advocacia"],["Carlos Pires Brandão", "Ministro", "Posse em 2025, vaga de juiz de TRF"],["Marluce Caldas", "Ministra", "Posse em 2025, vaga do Ministério Público"]]},
 {n:"Superior Tribunal Militar (STM)",fonte:"Composição divulgada em jan/2026 (Correio Braziliense) e verbetes do STM",obs:"15 ministros: 4 do Exército, 3 da Marinha, 3 da Aeronáutica e 5 civis.",lista:[["Maria Elizabeth Rocha", "Presidente", "Civil · indicada por Luiz Inácio Lula da Silva, 2007"],["Francisco Joseli Parente Camelo", "Vice-presidente", "Aeronáutica · indicado por Dilma Rousseff, 2015"],["Artur Vidigal de Oliveira", "Ministro", "Civil (advocacia) · indicado por Luiz Inácio Lula da Silva, 2010"],["José Barroso Filho", "Ministro", "Civil · indicado por Dilma Rousseff, 2014"],["Péricles Aurélio Lima de Queiroz", "Ministro", "Civil (Ministério Público Militar) · indicado por Dilma Rousseff, 2016"],["Carlos Vuyk de Aquino", "Ministro", "Aeronáutica · indicado por Michel Temer, 2018"],["Leonardo Puntel", "Ministro", "Marinha · indicado por Jair Bolsonaro, 2020"],["Celso Luiz Nazareth", "Ministro", "Marinha · indicado por Jair Bolsonaro, 2020"],["Carlos Augusto Amaral Oliveira", "Ministro", "Aeronáutica · indicado por Jair Bolsonaro, 2020"],["Cláudio Portugal de Viveiros", "Ministro", "Marinha · indicado por Jair Bolsonaro, 2021"],["Lourival Carvalho Silva", "Ministro", "Exército · indicado por Jair Bolsonaro, 2022"],["Guido Amin Naves", "Ministro", "Exército · indicado por Luiz Inácio Lula da Silva, 2025"],["Verônica Sterman", "Ministra", "Civil (advocacia) · indicada por Luiz Inácio Lula da Silva, 2025"],["Anisio David de Oliveira Junior", "Ministro", "Exército · indicado por Luiz Inácio Lula da Silva, 2025"],["Flavio Marcus Lancia Barbosa", "Ministro", "Exército · indicado por Luiz Inácio Lula da Silva, 2025"]]},
 {n:"Diretoria do Banco Central",fonte:"Banco Central e imprensa (Brazil Journal, abr/2026)",obs:"Presidente e 8 diretores. Duas diretorias estão vagas desde janeiro de 2026.",lista:[["Gabriel Galípolo", "Presidente", "Mandato até 2028"],["Nilton David", "Diretor de Política Monetária", ""],["Ailton de Aquino Santos", "Diretor de Fiscalização", ""],["Gilneu Vivan", "Diretor de Regulação", "Responde também, interinamente, por Organização do Sistema Financeiro"],["Izabela Moreira Correa", "Diretora de Relacionamento, Cidadania e Supervisão de Conduta", ""],["Paulo Picchetti", "Diretor de Assuntos Internacionais e de Gestão de Riscos Corporativos", "Responde também, interinamente, por Política Econômica"],["Rodrigo Alves Teixeira", "Diretor de Administração", ""],["Vaga aberta", "Diretoria de Política Econômica", "Vaga desde janeiro de 2026; o indicado precisa ser aprovado pelo Senado"],["Vaga aberta", "Diretoria de Organização do Sistema Financeiro e Resolução", "Vaga desde janeiro de 2026; o indicado precisa ser aprovado pelo Senado"]]}];
/* ---------- foto ilustrativa do candidato com logo do partido ---------- */

P.pessoas=(v)=>{const c=candList(v==="indicacoes"?"ministros":undefined);
return{html:`<div class="ph"><div><h1>Candidatos e Indicações</h1><p>Em um só lugar: quem é eleito pelo voto e quem chega ao cargo por indicação.</p></div></div>
<div id="pessoas-lista">${c.html.replace(/^<div class="ph">[\s\S]*?<\/p><\/div><\/div>\n?/,"")}</div>`,mount(){c.mount&&c.mount()}}};
P.indicacoes=()=>P.pessoas("indicacoes");
/* ---------- ministros de Estado (levantamento out/2026; "ok:false" = último dado público anterior a 2026, a confirmar) ---------- */
const MINISTROS=[
 ["Ministra-chefe da Casa Civil","Miriam Belchior",1],["Ministro da Fazenda","Dario Durigan",1],["Ministro do Planejamento e Orçamento","Bruno Moretti",1],
 ["Ministro do Desenvolvimento, Indústria, Comércio e Serviços","Márcio Elias Rosa",1],["Ministro da Justiça e Segurança Pública","Wellington Lima e Silva",1],
 ["Ministro das Relações Exteriores","Mauro Vieira",1],["Ministro da Educação","Leonardo Barchini",1],["Ministro da Saúde","Alexandre Padilha",1],
 ["Ministro da Previdência Social","Wolney Queiroz",1],["Ministro da Agricultura e Pecuária","André de Paula",1],["Ministra do Desenvolvimento Agrário","Fernanda Machiaveli",1],
 ["Ministro da Pesca e Aquicultura","Rivetla Edipo Araujo Cruz",1],["Ministro do Meio Ambiente e Mudança do Clima","João Paulo Capobianco",1],
 ["Ministro dos Transportes","George Santoro",1],["Ministro de Portos e Aeroportos","Tomé Franca",1],["Ministro das Cidades","Antônio Vladimir Lima",1],
 ["Ministro da Integração e Desenvolvimento Regional","Valder Ribeiro de Moura",0],["Ministro de Minas e Energia","Alexandre Silveira",1],
 ["Ministra dos Direitos Humanos e da Cidadania","Janine Mello dos Santos",1],["Ministra da Igualdade Racial","Rachel Barros de Oliveira",1],
 ["Ministro dos Povos Indígenas","Eloy Terena",1],["Ministro do Esporte","Paulo Henrique Perna",1],
 ["Ministro do Empreendedorismo, da Microempresa e da Empresa de Pequeno Porte","Paulo Henrique Rodrigues Pereira",1],
 ["Ministro da Secretaria de Relações Institucionais","José Guimarães",1],["Ministro da Secretaria-Geral da Presidência","Guilherme Boulos",1],
 ["Ministro da Secretaria de Comunicação Social","Sidônio Palmeira",1],["Advogado-Geral da União","Jorge Messias",1],
 ["Ministro do Desenvolvimento e Assistência Social","Wellington Dias (licenciado em abr/2026)",0],
 ["Ministro da Defesa","José Múcio",0],["Ministro das Comunicações","Frederico Siqueira Filho",0],["Ministra da Cultura","Margareth Menezes",0],
 ["Ministra da Ciência, Tecnologia e Inovação","Luciana Santos",0],["Ministro do Trabalho e Emprego","Luiz Marinho",0],
 ["Ministra da Gestão e da Inovação em Serviços Públicos","Esther Dweck",0],["Ministra das Mulheres","Márcia Lopes",0],["Ministro do Turismo","Gustavo Feliciano",0],
 ["Ministro da Controladoria-Geral da União","Vinícius Marques de Carvalho",0],["Ministro do Gabinete de Segurança Institucional","Marcos Antonio Amaro",0]];
const AREA_MIN=[["Governo e articulação","#7DB2F0",/Casa Civil|Relações Institucionais|Secretaria-Geral|Comunicação Social|Advogado|Controladoria|Segurança Institucional|Relações Exteriores|Justiça|Defesa/],
 ["Economia e finanças","#F9CE75",/Fazenda|Planejamento|Indústria|Empreendedorismo|Previdência|Trabalho|Gestão|Turismo/],
 ["Social","#F69981",/Educação|Saúde|Direitos Humanos|Igualdade Racial|Povos Indígenas|Mulheres|Assistência Social|Esporte|Cultura/],
 ["Infraestrutura e território","#8CDBB6",/Transportes|Portos|Cidades|Integração|Minas e Energia|Comunicações|Ciência/],
 ["Meio ambiente e campo","#BC9AE9",/Meio Ambiente|Agricultura|Agrário|Pesca/]];
function areaMin(c){return AREA_MIN.findIndex(a=>a[2].test(c))}
function pastaCurta(c){if(/^Advogado-Geral/.test(c))return"AGU";return c.replace(/^(Ministra-chefe|Ministr[oa])\s(da|do|das|dos|de)\s/,"").replace(/^Secretaria(-Geral)?\s(da|de)\s/,(t,g)=>g?"Secretaria-Geral da ":"").replace(/^Controladoria-Geral da União$/,"CGU").replace(/^Gabinete de Segurança Institucional$/,"GSI").replace(/, da Microempresa e da Empresa de Pequeno Porte$/,"").replace(/ e da Inovação em Serviços Públicos$/," e Inovação")}
