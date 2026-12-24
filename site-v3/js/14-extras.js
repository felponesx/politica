/* dica inteligente nas tabelas: ao passar sobre uma célula cortada, mostra o texto inteiro e o nome da coluna.
   Contagem animada: os números dos cartões de resumo sobem até o valor final quando entram na tela. Tabelas e textos aparecem prontos. */
(()=>{
 const tip=document.createElement("div");tip.id="smtt";tip.setAttribute("role","tooltip");document.body.appendChild(tip);
 const cortada=el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1;
 const colunaDe=td=>{const t=td.closest("table");if(!t)return"";const i=td.cellIndex;const th=t.tHead&&t.tHead.rows[0]&&t.tHead.rows[0].cells[i];return th?th.textContent.trim():""};
 const mostra=(td,x,y)=>{const texto=td.textContent.replace(/\s+/g," ").trim();if(!texto)return;
  const alvo=td.firstElementChild&&td.firstElementChild.matches("a,span,div")&&cortada(td.firstElementChild)?td.firstElementChild:td;
  if(!cortada(alvo))return;const col=colunaDe(td);
  tip.innerHTML=(col?`<small>${col.replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c]))}</small>`:"")+texto.replace(/[<>&]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;"}[c]));
  tip.classList.add("on");pos(x,y)};
 const pos=(x,y)=>{const w=tip.offsetWidth,h=tip.offsetHeight;let L=x+14,T=y+18;if(L+w>innerWidth-8)L=innerWidth-w-8;if(T+h>innerHeight-8)T=y-h-12;tip.style.left=Math.max(8,L)+"px";tip.style.top=Math.max(8,T)+"px"};
 document.addEventListener("mouseover",e=>{const td=e.target.closest&&e.target.closest("td");if(td&&td.closest("table"))mostra(td,e.clientX,e.clientY);else tip.classList.remove("on")});
 document.addEventListener("mousemove",e=>{if(tip.classList.contains("on"))pos(e.clientX,e.clientY)});
 document.addEventListener("mouseout",e=>{const td=e.target.closest&&e.target.closest("td");if(td)tip.classList.remove("on")});
 document.addEventListener("scroll",()=>tip.classList.remove("on"),true);
 const reduz=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const SEL="#view .kpi>strong,#view .kc .v,#view .facts>div>b,#popB .kpi>strong";
 const ano=t=>/^\d{4}$/.test(t)&&+t>=1900&&+t<=2100;
 /* só o que começa com número (ou R$ número) e é curto; sem CPF/CNPJ/documentos, datas, horas nem anos */
 const cabe=t=>t.length<=40&&/^\s*(R\$\s*)?[-+−]?\d/.test(t)&&!/\d{11,}/.test(t)&&!/\d{2}\.\d{3}\.\d{3}[\/]\d{4}-\d{2}|\d{3}\.\d{3}\.\d{3}-\d{2}/.test(t);
 const folha=el=>!el.children.length&&!el.closest("[data-nocount],select,option,script,style,svg,textarea")&&cabe(el.textContent.trim());
 const parse=t=>{const m=t.match(/-?\d[\d.]*(?:,\d+)?/);if(!m)return null;const num=m[0];if(/[\/:]/.test(t)||ano(num))return null;
  const dec=(num.split(",")[1]||"").length;const v=parseFloat(num.replace(/\./g,"").replace(",","."));if(!isFinite(v))return null;return{m,dec,v}};
 const fmt=(v,dec)=>v.toLocaleString("pt-BR",{minimumFractionDigits:dec,maximumFractionDigits:dec});
 const anima=el=>{if(el.dataset.cu)return;el.dataset.cu=1;const txt=el.textContent;const p=parse(txt);if(!p||reduz||Math.abs(p.v)<2)return;
  const dur=700,t0=performance.now(),de=0,para=p.v;
  const passo=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3),v=de+(para-de)*e;
   el.textContent=txt.slice(0,p.m.index)+fmt(v,p.dec)+txt.slice(p.m.index+p.m[0].length);if(k<1)requestAnimationFrame(passo);else el.textContent=txt};
  requestAnimationFrame(passo)};
 const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){anima(en.target);io.unobserve(en.target)}}),{threshold:.35});
 const observa=el=>{if(!el.dataset.cu&&folha(el))io.observe(el)};
 const procura=raiz=>{if(raiz.nodeType!==1&&raiz.nodeType!==9)return;if(raiz.matches&&raiz.matches(SEL))observa(raiz);(raiz.querySelectorAll?raiz:document).querySelectorAll(SEL).forEach(observa)};
 new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)procura(n)}))).observe(document.body,{childList:true,subtree:true});
 procura(document);


})();

/* barra de seleção que desliza: a pílula branca anda até o botão escolhido, também quando a tela é refeita */
(()=>{
 const MEM={};const reduz=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const chave=el=>[...el.children].filter(b=>b.tagName==="BUTTON").map(b=>b.textContent.trim()).join("|");
 const ponha=(ind,b,anim)=>{ind.style.transition=anim?"":"none";ind.style.transform="translateX("+b.offsetLeft+"px)";ind.style.width=b.offsetWidth+"px"};
 const ajusta=el=>{
  if(!el.isConnected||el.offsetWidth===0)return;
  const vis=[...el.children].filter(b=>b.tagName==="BUTTON"&&b.offsetParent!==null);
  const on=vis.findIndex(b=>b.classList.contains("on"));
  let ind=el.querySelector(":scope>.seg-ind");
  if(vis.length<2||on<0||vis.some(b=>b.offsetTop!==vis[0].offsetTop)){el.classList.remove("seg-anima");if(ind)ind.remove();return}
  if(!ind){ind=document.createElement("i");ind.className="seg-ind";ind.setAttribute("aria-hidden","true");el.insertBefore(ind,el.firstChild)}
  /* lê a cor final: sem transição, senão o navegador devolve o meio do efeito (transparente) */
  const btn=vis[on],trans=btn.style.transition;btn.style.transition="none";
  el.classList.remove("seg-anima");
  const cs=getComputedStyle(btn);
  ind.style.background=cs.backgroundColor;ind.style.boxShadow=cs.boxShadow;ind.style.borderRadius=cs.borderRadius;
  el.classList.add("seg-anima");btn.style.transition=trans;
  const k=chave(el),ant=MEM[k],alvo=vis[on];
  if(ant!==undefined&&ant!==on&&ant<vis.length&&!reduz){ponha(ind,vis[ant],false);void ind.offsetWidth;ponha(ind,alvo,true)}
  else ponha(ind,alvo,false);
  MEM[k]=on;
 };
 const fila=new Set();let agendado=false;
 const agenda=el=>{fila.add(el);if(agendado)return;agendado=true;requestAnimationFrame(()=>{agendado=false;[...fila].forEach(e=>ajusta(e));fila.clear();mo.takeRecords()})};
 const do_=n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches(".seg.sw"))agenda(n);if(n.querySelectorAll)n.querySelectorAll(".seg.sw").forEach(agenda)};
 const mo=new MutationObserver(ms=>ms.forEach(m=>{
  const e=m.target.nodeType===1?m.target.closest(".seg.sw"):(m.target.parentElement&&m.target.parentElement.closest(".seg.sw"));
  if(e)agenda(e);
  m.addedNodes.forEach(do_);
 }));
 mo.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
 new MutationObserver(()=>document.querySelectorAll(".seg.sw").forEach(agenda)).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
 addEventListener("resize",()=>document.querySelectorAll(".seg.sw").forEach(agenda));
 document.querySelectorAll(".seg.sw").forEach(agenda);
})();

/* dólar no cabeçalho: quanto o real perdeu ou ganhou frente ao dólar nos últimos 12 meses (série do Banco Central) */
(()=>{let memo=null;const dt=d=>new Date(d.length===7?d+"-01":d);
 const carrega=()=>{if(memo)return memo;memo=apiGet("/economia?nomes=ipca_12m,selic,desemprego,dolar,pib_12m").then(e=>{const h=e.series&&e.series.dolar&&e.series.dolar.historico;if(!h||h.length<2)return;const u=h[h.length-1];const alvo=dt(u.data);alvo.setFullYear(alvo.getFullYear()-1);let ref=null;for(const q of h){if(dt(q.data)<=alvo)ref=q}if(!ref)ref=h[0];const pct=(u.valor/ref.valor-1)*100;const el=document.getElementById("dolarPill");if(!el)return;const f=(v,d)=>v.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});el.hidden=false;el.innerHTML=`<b>Dólar</b> R$ ${f(u.valor,2)} <span class="dp-txt ${pct>0?"dp-baixa":"dp-alta"}">${pct>0?"o real perdeu":"o real ganhou"} ${f(Math.abs(pct),1)}% em 12 meses</span>`;el.title="Dólar comercial. Comparado com "+ref.data+". Fonte: Banco Central (SGS)."}).catch(()=>{memo=null});return memo};
 setTimeout(carrega,800);
})();

