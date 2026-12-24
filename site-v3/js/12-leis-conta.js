/* ---------- Leis e Projetos: Constituição, leis e projetos numa área só (as telas antigas viram abas; o que se repetia saiu) ---------- */
const LEIS_ABAS=[["projetos","Projetos e leis"],["tribunais","Julgamentos dos tribunais"],["cpis","CPIs"],["constituicao","Constituição"],["como","Como uma lei nasce"]];
const LEIS_DESC={projetos:"O que o Congresso vai votar, o que já votou (com o placar) e as leis que já estão em vigor.",
 cpis:"As Comissões Parlamentares de Inquérito da Câmara e do Senado: quando começaram, se ainda estão ativas e o que investigam.",tribunais:"Julgamentos de grande repercussão do STF, com o placar dos ministros e a fonte de cada um.",constituicao:"A Constituição de 1988 explicada: títulos, artigos mais consultados e emendas.",como:"Como um projeto vira lei, da ideia à sanção."};
const _PROJ_IN=P.projetos,_LEG_IN=P.legislacao,_CONST_IN=P.constituicao;
const FASES_P=[["a_votar","Para votar"],["em_votacao","Em votação agora"],["votado","Já votados"],["leis","Leis em vigor"]];
function semCabecalho(o,{tabsConst}={}){const t=document.createElement("template");t.innerHTML=o.html;const ph=t.content.querySelector(".ph");if(ph)ph.remove();
 if(tabsConst){const x=t.content.querySelector("#cftabs");if(x)x.remove()}return{html:t.innerHTML,mount:o.mount}}
function placarProj(pl){if(!pl)return"";const quando=pl.data?` em ${fdr(pl.data)}`:"";const res=pl.resultado?`<b>${esc(pl.resultado)}</b>${quando}`:(quando?`Votado${quando}`:"Votado");
 if(pl.sim==null)return`<div class="pj-p"><div class="pj-pt"><span>${res}</span><span class="muted">${pl.secreta?"votação secreta: só o resultado oficial":"placar não disponível"}</span></div></div>`;
 const t=(pl.sim||0)+(pl.nao||0)+(pl.abstencao||0)+(pl.obstrucao||0)||1,w=n=>(n/t*100).toFixed(1);
 return`<div class="pj-p"><div class="pj-pt"><span>${res}</span></div><div class="pj-bar" role="img" aria-label="A favor ${pl.sim}, contra ${pl.nao}, abstenções ${pl.abstencao}"><i class="s" style="width:${w(pl.sim)}%"></i><i class="n" style="width:${w(pl.nao)}%"></i><i class="a" style="width:${w((pl.abstencao||0)+(pl.obstrucao||0))}%"></i></div>
  <div class="pj-pt"><span><em class="s"></em>A favor <b>${nf(pl.sim)}</b></span><span><em class="n"></em>Contra <b>${nf(pl.nao)}</b></span><span><em class="a"></em>Abstenções <b>${nf((pl.abstencao||0)+(pl.obstrucao||0))}</b></span></div></div>`}
const pautaVale=()=>!API.snap||(SNAP.m&&String(SNAP.m.gerado_em||"").slice(0,10)===new Date().toISOString().slice(0,10));
function votadoInfo(p){const pl=p.placar,t=[];if(p.virou_lei)t.push('<span class="sit-p sit-ok">Virou lei</span>');
 if(pl){const ap=/aprov/i.test(pl.resultado||"");t.push(`<span class="sit-p ${ap?"sit-go":"sit-off"}">${ap?"Aprovado":esc(pl.resultado||"Votado")}${pl.data?" em "+fdr(pl.data):""}</span>`)}
 return t.length?`<div class="pj-tags">${t.join("")}</div>`:""}
const PRIO={alta:["Prioridade alta","#E5484D"],media:["Prioridade média","#F5A524"],baixa:["Prioridade baixa","#1BAF7A"]};
const prioTag=(k,reg)=>PRIO[k]?`<div class="pj-t"><span class="sit-p pj-prio" style="--c:${PRIO[k][1]}" title="${esc(reg||"Medida provisória: tranca a pauta")}">${PRIO[k][0]}</span></div>`:"";
/* votação das leis por pessoas com conta (login próprio no servidor BRASIL+): 3 barras embaixo do resumo.
   Só aparece com o servidor no ar (na cópia estática não há onde guardar votos). Não é votação oficial. */
const VL_OPC=[["aprovo","Aprovo"],["nao_aprovo","Não aprovo"],["indeferido","Indeferido"]];
const vlHtml=id=>API.on&&!API.snap?`<div class="vlw" data-vl="${esc(id)}"><p class="vln">Carregando a votação…</p></div>`:"";
const vlUrl=p=>(API.base||"")+p;
async function vlConta(forca){if(!forca&&VL_CONTA!==undefined)return VL_CONTA;try{const r=await fetch(vlUrl("/contas/eu"),{headers:{Accept:"application/json"},credentials:"same-origin"});const d=r.ok?await r.json():{};VL_CONTA=d.conta||null;window.VL_ADMIN=!!d.admin||!!window.ART_ADM}catch(e){VL_CONTA=null;window.VL_ADMIN=!!window.ART_ADM}navAtualizar();return VL_CONTA}
let VL_CONTA;
function vlPinta(el,d){const pc=o=>d.total?Math.round(100*o/d.total):0;const eu=VL_CONTA;
 el.innerHTML=`<div class="vlh"><span>Votação de quem tem conta</span><b>${nf(d.total)} ${d.total===1?"voto":"votos"}</b></div>`+VL_OPC.map(([k,t])=>{const n=d.contagem[k]||0;return`<button type="button" class="vlr${d.meu_voto===k?" on":""}" data-op="${k}" aria-pressed="${d.meu_voto===k?"true":"false"}"><span class="vlt">${t}</span><span class="vlk"><i style="width:${pc(n)}%"></i></span><span class="vlp">${pc(n)}%</span></button>`}).join("")+
 `<p class="vln">${eu?`${d.meu_voto?"Seu voto: <b>"+VL_OPC.find(x=>x[0]===d.meu_voto)[1]+"</b>. Toque em outra opção para mudar.":"Toque em uma opção para votar."} ${eu&&eu.papel==="admin"?' · <a href="#" class="vladm">Painel do administrador</a>':""} <a href="#" class="vlsair">Sair</a>`:`<a href="#" class="vlentrar">Entre ou crie sua conta</a> para votar. Cada conta tem um voto por lei.`}</p>`}
async function vlAtualizar(){const els=[...document.querySelectorAll(".vlw")];if(!els.length)return;await vlConta();
 const ids=[...new Set(els.map(e=>e.dataset.vl))].join(",");
 try{const r=await fetch(vlUrl("/votos-leis?ids="+ids),{headers:{Accept:"application/json"},credentials:"same-origin"});if(!r.ok)throw 0;const d=await r.json();els.forEach(e=>{const x=d.leis[e.dataset.vl];if(x)vlPinta(e,x);else e.remove()})}catch(_){els.forEach(e=>e.remove())}}
let VL_IO=null;
function vlObservar(){if(VL_IO)return;let t=null;VL_IO=new MutationObserver(ms=>{if(!ms.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&(n.matches?.(".vlw")||n.querySelector?.(".vlw")))))return;clearTimeout(t);t=setTimeout(vlAtualizar,80)});VL_IO.observe(document.body,{childList:true,subtree:true})}
function vlModal(){let m=document.getElementById("vlM");if(m)return m;m=document.createElement("div");m.id="vlM";m.className="vlm";m.hidden=true;
 m.innerHTML=`<div class="vlm-p vl2" role="dialog" aria-modal="true" aria-labelledby="vlMT">
 <div class="vl2-top"><img class="vl2-logo" alt="" src="${esc((document.querySelector('link[rel=icon]')||{}).href||"")}">
  <div class="vl2-tit"><h2 id="vlMT">Entrar no BRASIL+</h2><p class="vl2-sub">Acesse para votar nas leis e acompanhar seus temas.</p></div>
  <button type="button" class="vlm-x" aria-label="Fechar">×</button></div>
 <div class="vl2-aviso" hidden>Para entrar ou criar conta, o BRASIL+ precisa estar no ar no servidor. Esta cópia do site é só para leitura.</div>
 <div class="vlm-tabs vl2-tabs" role="tablist"><button type="button" role="tab" data-m="entrar" class="on">Entrar</button><button type="button" role="tab" data-m="criar">Criar conta</button></div>
 <div class="vlm-gbox vl2-g" hidden><div id="vlGoogle"></div><p class="vln vlm-ou"><span>ou com e-mail e senha</span></p></div>
 <form class="vlm-f vl2-f" novalidate>
  <label class="vlm-cred">E-mail<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="voce@exemplo.com"></label>
  <label class="vlm-cred">Senha<span class="vl2-campo"><input name="senha" type="password" autocomplete="current-password" required minlength="8" maxlength="128" placeholder="Mínimo de 8 caracteres"><button type="button" class="vl2-olho" aria-label="Mostrar senha">Mostrar</button></span></label>
  <label class="vlm-cred vlm-criar">Repita a senha<span class="vl2-campo"><input name="senha2" type="password" autocomplete="new-password" minlength="8" maxlength="128" placeholder="Digite a mesma senha"><button type="button" class="vl2-olho" aria-label="Mostrar senha">Mostrar</button></span></label>
  <div class="vlm-c" hidden>
   <p class="vl2-bloco">Pedimos só o necessário: nome, e-mail, senha e CPF. Você pode completar o resto depois, em <b>Minha conta</b>.</p>
   <label class="vlm-nome">Nome completo<input name="nome" autocomplete="name" maxlength="120" placeholder="Nome e sobrenome"></label>
   <label>CPF<input name="cpf" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="000.000.000-00"></label>
   <p class="vl2-nota">O CPF não aparece no site e não é guardado em texto: só um código, para impedir duas contas com o mesmo CPF. Isso não confirma sua identidade.</p>
  </div>
  <label class="vlm-ok vl2-termos"><input type="checkbox" name="aceito"><span>Li e aceito os <a href="#/fontes">termos de uso e de privacidade</a>. Entendo que o BRASIL+ <b>não tem partido político</b> nem ligação com governo ou candidato, e que os dados são captados de sites oficiais e abertos ao público.</span></label>
  <p class="vlm-e vl2-erro" role="alert"></p>
  <button type="submit" class="btn vlm-s vl2-enviar">Entrar</button>
  <p class="vl2-rodape">A votação nas leis é uma enquete de pessoas inscritas. Não é votação oficial do Congresso.</p>
 </form></div>`;
 document.body.appendChild(m);
 m.querySelector(".vl2-aviso").hidden=!!API.on;
 m.querySelectorAll(".vl2-campo").forEach(c=>{const olho=c.querySelector(".vl2-olho"),campo=c.querySelector("input");if(!olho||!campo)return;olho.onclick=()=>{const v=campo.type==="password";campo.type=v?"text":"password";olho.textContent=v?"Ocultar":"Mostrar";olho.setAttribute("aria-label",v?"Ocultar senha":"Mostrar senha")}});
 const cpfEl=m.querySelector("[name=cpf]");cpfEl.addEventListener("input",()=>{const d=cpfEl.value.replace(/\D/g,"").slice(0,11);cpfEl.value=d.replace(/^(\d{3})(\d)/,"$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/,"$1.$2.$3").replace(/\.(\d{3})(\d)/,".$1-$2")});
 const modo=x=>{m.dataset.modo=x;m.querySelector(".vl2-termos").hidden=x==="entrar";m.querySelector(".vl2-sub").textContent=x==="criar"?"Crie sua conta em um minuto para votar nas leis.":x==="googlecpf"?"Falta só o CPF para concluir seu cadastro.":"Acesse para votar nas leis e acompanhar seus temas.";m.querySelectorAll("[data-m]").forEach(b=>{b.classList.toggle("on",b.dataset.m===x);b.setAttribute("aria-selected",b.dataset.m===x?"true":"false")});m.querySelector(".vlm-c").hidden=x!=="criar"&&x!=="googlecpf";m.querySelector(".vlm-s").textContent=x==="criar"?"Criar conta":x==="googlecpf"?"Concluir cadastro":"Entrar";m.querySelectorAll(".vlm-cred,.vlm-nome").forEach(l=>l.hidden=x==="googlecpf");m.querySelectorAll(".vlm-criar").forEach(l=>l.hidden=x!=="criar");m.querySelector(".vlm-tabs").hidden=x==="googlecpf";m.querySelector(".vlm-gbox").hidden=x==="googlecpf"||!m.querySelector("#vlGoogle").childElementCount;m.querySelector(".vlm-e").textContent="";m.querySelector("[name=senha]").autocomplete=x==="criar"?"new-password":"current-password"};
 m.modo=modo;m.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>modo(b.dataset.m));
 m.querySelector(".vlm-x").onclick=()=>{m.hidden=true};m.onclick=e=>{if(e.target===m)m.hidden=true};
 m.querySelector("form").onsubmit=async e=>{e.preventDefault();const f=e.target,x=m.dataset.modo||"entrar",err=m.querySelector(".vlm-e"),bt=m.querySelector(".vlm-s");err.textContent="";
  if(x==="criar"&&f.senha.value!==f.senha2.value){err.textContent="As senhas não são iguais. Digite a mesma senha nos dois campos.";return}
  if(x!=="googlecpf"&&f.email.value.trim().toLowerCase()!=="admin"&&!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(f.email.value.trim())){err.textContent="Digite um e-mail válido, por exemplo: nome@gmail.com";return}
  let corpo={email:f.email.value.trim(),senha:f.senha.value};if(x==="criar"){corpo.nome=f.nome.value.trim();corpo.cpf=f.cpf.value.trim();corpo.aceito_termos=!!f.aceito.checked}
  if(x==="googlecpf"){corpo={credential:m.gcred,cpf:f.cpf.value.trim(),aceito_termos:!!f.aceito.checked}}
  bt.disabled=true;try{const r=await fetch(vlUrl(x==="criar"?"/contas":x==="googlecpf"?"/contas/google":"/contas/entrar"),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},credentials:"same-origin",body:JSON.stringify(corpo)});
   if(!r.ok){let t=null;try{const d=await r.json();if(typeof d.detail==="string")t=d.detail}catch(_){}err.textContent=t||(r.status===404||r.status===405||r.status===0?"Não encontramos o servidor do BRASIL+ neste endereço. Abra o site pelo link do servidor para entrar.":"O servidor respondeu com erro ("+r.status+"). Tente de novo em instantes.");return}
   f.senha.value="";f.senha2&&(f.senha2.value="");f.cpf&&(f.cpf.value="");m.hidden=true;await vlConta(true);await vlAtualizar()}catch(_){err.textContent="Sem conexão com o servidor. Tente de novo."}finally{bt.disabled=false}};
 modo("entrar");vlGoogleBotao(m);return m}
/* Entrar com o Google: o botão oficial (Google Identity Services) só aparece se o servidor tiver GOOGLE_CLIENT_ID */
let VL_GOOGLE=null;
async function vlGoogleCred(resp){const m=vlModal(),err=m.querySelector(".vlm-e");err.textContent="";
 try{const r=await fetch(vlUrl("/contas/google"),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},credentials:"same-origin",body:JSON.stringify({credential:resp.credential})});
  if(r.status===409){const d=await r.json().catch(()=>({}));if(d.precisa_cadastro){m.gcred=resp.credential;m.querySelector("[name=nome]").value=d.nome||"";m.modo("googlecpf");m.hidden=false;setTimeout(()=>m.querySelector("[name=cpf]").focus(),30);return}}
  if(!r.ok){let t="Não foi possível entrar com o Google.";try{t=(await r.json()).detail||t}catch(_){}err.textContent=t;return}
  m.hidden=true;await vlConta(true);await vlAtualizar()}catch(_){err.textContent="Sem conexão com o servidor. Tente de novo."}}
async function vlGoogleBotao(m){
 if(VL_GOOGLE===null)VL_GOOGLE=(async()=>{try{const c=await fetch(vlUrl("/contas/google-config"),{headers:{Accept:"application/json"}}).then(r=>r.ok?r.json():{});if(!c.client_id)return false;
   await new Promise((ok,no)=>{if(window.google&&google.accounts)return ok();const sc=document.createElement("script");sc.src="https://accounts.google.com/gsi/client";sc.async=true;sc.onload=ok;sc.onerror=no;document.head.appendChild(sc)});
   google.accounts.id.initialize({client_id:c.client_id,callback:vlGoogleCred,ux_mode:"popup",locale:"pt-BR"});return true}catch(_){return false}})();
 if(!(await VL_GOOGLE))return;const el=m.querySelector("#vlGoogle");if(!el.childElementCount)google.accounts.id.renderButton(el,{type:"standard",theme:"outline",size:"large",text:"continue_with",shape:"pill",width:300,locale:"pt-BR"});
 m.querySelector(".vlm-gbox").hidden=m.dataset.modo==="googlecpf"}
/* área do administrador: só aparece para contas com papel "admin" (definido pelo servidor) */
function vlAdmin(){let m=document.getElementById("vlAdm");if(!m){m=document.createElement("div");m.id="vlAdm";m.className="vlm";m.hidden=true;
 m.innerHTML=`<div class="vlm-p vlm-wide" role="dialog" aria-modal="true" aria-labelledby="vlAdmT"><div class="vlm-h"><h2 id="vlAdmT">Painel do administrador</h2><button type="button" class="vlm-x" aria-label="Fechar">×</button></div><div class="vlm-adm">Carregando…</div></div>`;
 document.body.appendChild(m);m.querySelector(".vlm-x").onclick=()=>{m.hidden=true};m.onclick=e=>{if(e.target===m)m.hidden=true}}
 m.hidden=false;const box=m.querySelector(".vlm-adm");box.textContent="Carregando…";
 fetch(vlUrl("/admin/resumo"),{headers:{Accept:"application/json"},credentials:"same-origin"}).then(r=>{if(!r.ok)throw new Error(r.status===403?"Esta área é só para administradores.":"Não foi possível carregar agora.");return r.json()}).then(d=>{
  box.innerHTML=`<div class="kpis"><div class="kpi"><span>Contas</span><strong>${nf(d.contas)}</strong></div><div class="kpi"><span>Administradores</span><strong>${nf(d.administradores)}</strong></div><div class="kpi"><span>Entram com Google</span><strong>${nf(d.com_google)}</strong></div><div class="kpi"><span>Votos nas leis</span><strong>${nf(d.votos_total)}</strong></div></div>`+
   table([["Nome",c=>esc(c.nome)],["E-mail",c=>esc(c.email)],["Papel",c=>c.papel==="admin"?"Admin":"Pessoa"],["Entra com",c=>c.entra_com==="google"?"Google":"Senha"],["Criada em",c=>c.criada_em?fdr(c.criada_em.slice(0,10)):"—"]],d.ultimas_contas)+
   `<p class="small muted" style="margin-top:10px">Votos por opção: ${esc(JSON.stringify(d.votos_por_opcao))}. Dados das contas: só para administração.</p>`}).catch(e=>{box.textContent=e.message})}
/* ---------- Minha conta: ícone na barra de cima, dados do perfil (todos opcionais, salvos no servidor) ---------- */
const PERF_INTERESSES=[["saude","Saúde"],["educacao","Educação"],["seguranca","Segurança pública"],["economia","Economia e impostos"],["meio_ambiente","Meio ambiente"],["transporte","Transporte"],["moradia","Moradia"],["trabalho","Trabalho e renda"],["direitos","Direitos humanos"],["politica","Política e eleições"]];
const PERF_UFS="AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
async function perfilCarregar(){try{const r=await fetch(vlUrl("/contas/eu"),{headers:{Accept:"application/json"},credentials:"same-origin"});return r.ok?await r.json():{conta:null}}catch(_){return{conta:null}}}
function perfilModal(){let m=document.getElementById("vlPerf");if(m)return m;m=document.createElement("div");m.id="vlPerf";m.className="vlm";m.hidden=true;
 m.innerHTML=`<div class="vlm-p vlm-wide pf-p" role="dialog" aria-modal="true" aria-labelledby="vlPT">
  <div class="pf-cab"><div class="pf-av" aria-hidden="true"></div><div class="pf-id"><h2 id="vlPT" class="pf-nome"></h2><p class="pf-mail"></p></div><span class="pf-papel" hidden>Administrador</span><button type="button" class="vlm-x" aria-label="Fechar">×</button></div>
  <form class="pf-form" novalidate>
   <section class="pf-sec"><h3>Entrada e segurança</h3>
    <div class="pf-linha"><div><b>Conta Google</b><p class="pf-goog"></p></div><span class="pf-gstat"></span></div>
    <div class="pf-linha"><div><b>Senha</b><p class="pf-sen"></p></div><span class="pf-gstat pf-ok2">Cadastrada</span></div>
    <p class="pf-cpf">Seu CPF fica guardado só como código: não aparece aqui nem no site.</p></section>
   <section class="pf-sec"><h3>Dados pessoais</h3>
    <div class="pf-grade"><label>Nome completo<input name="nome" maxlength="120" autocomplete="name"></label>
    <label>Data de nascimento<input name="nasc" type="date"></label>
    <label>Estado<select name="uf"><option value="">Escolha</option>${PERF_UFS.map(u=>`<option>${u}</option>`).join("")}</select></label>
    <label>Cidade<input name="cidade" maxlength="80"></label></div></section>
   <section class="pf-sec"><h3>Temas que você acompanha</h3><p class="muted small">Ajuda a mostrar o que é do seu interesse. Você pode mudar quando quiser.</p>
    <div class="pf-temas">${PERF_INTERESSES.map(([k,t])=>`<label class="pf-tema"><input type="checkbox" name="int" value="${k}"><span>${t}</span></label>`).join("")}</div></section>
   <p class="pf-priv small muted">Estes dados são opcionais, não são vendidos nem enviados a terceiros, e servem só para personalizar o que você vê no BRASIL+.</p>
   <p class="vlm-e" role="alert"></p><p class="pf-ok small" hidden>Alterações salvas.</p>
   <div class="pf-acoes"><div class="pf-links"></div><button type="submit" class="btn vlm-s">Salvar alterações</button></div>
  </form></div>`;
 document.body.appendChild(m);m.querySelector(".vlm-x").onclick=()=>{m.hidden=true};m.onclick=e=>{if(e.target===m)m.hidden=true};
 m.querySelector("form").onsubmit=async e=>{e.preventDefault();const f=e.target,err=m.querySelector(".vlm-e"),ok=m.querySelector(".pf-ok");err.textContent="";ok.hidden=true;
  const corpo={nome:f.nome.value.trim(),data_nascimento:f.nasc.value||null,uf:f.uf.value||"",cidade:f.cidade.value.trim(),interesses:[...f.querySelectorAll("[name=int]:checked")].map(x=>x.value)};
  const bt=m.querySelector(".vlm-s");bt.disabled=true;
  try{const r=await fetch(vlUrl("/contas/perfil"),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},credentials:"same-origin",body:JSON.stringify(corpo)});
   if(!r.ok){let t="Não foi possível salvar.";try{t=(await r.json()).detail||t}catch(_){}err.textContent=t;return}
   VL_CONTA=(await r.json()).conta;m.querySelector(".pf-nome").textContent=VL_CONTA.nome;ok.hidden=false;await vlAtualizar()}catch(_){err.textContent="Sem conexão com o servidor. Tente de novo."}finally{bt.disabled=false}};
 return m}
async function perfilAbrir(){const d=await perfilCarregar();if(!d.conta){vlAbrirLogin("entrar");return}
 const m=perfilModal(),p=d.perfil||{},c=d.conta,ini=(c.nome||"?").split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase();
 m.querySelector(".pf-av").textContent=ini;m.querySelector(".pf-nome").textContent=c.nome;m.querySelector(".pf-mail").textContent=c.email;
 m.querySelector(".pf-papel").hidden=!d.admin;
 m.querySelector(".pf-goog").textContent=c.tem_google?"Conectada. Você entra com o Google.":"Não conectada. Entre com o Google na tela de entrar para vincular.";
 m.querySelector(".pf-gstat").textContent=c.tem_google?"Conectada":"Não conectada";m.querySelector(".pf-gstat").className="pf-gstat"+(c.tem_google?" on":"");
 m.querySelector(".pf-sen").textContent=c.tem_senha?"Use e-mail e senha para entrar sem o Google.":"Esta conta entra só com o Google.";
 const f=m.querySelector("form");f.nome.value=c.nome||"";f.nasc.value=p.data_nascimento||"";f.uf.value=p.uf||"";f.cidade.value=p.cidade||"";
 f.querySelectorAll("[name=int]").forEach(x=>x.checked=(p.interesses||[]).includes(x.value));
 m.querySelector(".pf-links").innerHTML=(d.admin?'<a href="#/admin" class="pf-adm" onclick="document.getElementById(\'vlPerf\').hidden=true">Área do administrador</a> · ':"")+'<a href="#" class="vlsair">Sair</a>';
 m.querySelector(".pf-ok").hidden=true;m.querySelector(".vlm-e").textContent="";m.hidden=false}
document.getElementById("btnConta")?.addEventListener("click",e=>{e.preventDefault();perfilAbrir()});
setTimeout(()=>vlConta(true),900);
function vlAnimaEntrada(m){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;const p=m.querySelector(".vl2"),b=document.getElementById("btnConta");if(!p||!b)return;
 const rb=b.getBoundingClientRect(),rp=p.getBoundingClientRect();if(!rb.width||!rp.width)return;
 const dx=(rb.left+rb.width/2)-(rp.left+rp.width/2),dy=(rb.top+rb.height/2)-(rp.top+rp.height/2);
 p.animate([{transform:`translate(${dx}px,${dy}px) scale(.08)`,filter:"blur(10px)",opacity:0},{transform:"translate(0,0) scale(1)",filter:"blur(0)",opacity:1}],{duration:720,easing:"cubic-bezier(.7,0,.2,1)"});
 m.animate([{opacity:0},{opacity:1}],{duration:380,easing:"ease-out"})}
function vlAbrirLogin(modo="entrar"){const m=vlModal();m.modo(modo);const abrindo=m.hidden;m.hidden=false;if(abrindo)vlAnimaEntrada(m);setTimeout(()=>m.querySelector("[name=email]").focus(),30)}
document.addEventListener("click",async e=>{const sair=e.target.closest(".vlsair"),ent=e.target.closest(".vlentrar"),adm=e.target.closest(".vladm");
 if(adm){e.preventDefault();vlAdmin();return}
 if(sair){e.preventDefault();await fetch(vlUrl("/contas/sair"),{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:"{}"});VL_CONTA=null;await vlAtualizar();return}
 if(ent){e.preventDefault();vlAbrirLogin("entrar");return}
 const b=e.target.closest(".vlr");if(!b)return;e.preventDefault();e.stopPropagation();const box=b.closest(".vlw"),id=box.dataset.vl;
 if(!(await vlConta())){vlAbrirLogin("entrar");return}
 try{const r=await fetch(vlUrl("/proposicoes/"+encodeURIComponent(id)+"/voto-lei"),{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},credentials:"same-origin",body:JSON.stringify({opcao:b.dataset.op})});
  if(r.status===401){VL_CONTA=null;vlAbrirLogin("entrar");return}
  if(!r.ok){let t="Não foi possível registrar o voto.";try{t=(await r.json()).detail||t}catch(_){}box.querySelector(".vln").textContent=t;return}
  await vlAtualizar()}catch(_){box.querySelector(".vln").textContent="Sem conexão com o servidor. Tente de novo."}});
vlObservar();
/* votações do parlamentar: tabela de votos (usada na aba e ao trocar a quantidade) */
function votosTabela(L){return L.length?`<div class="vot-t">`+table([["Data",x=>fdr(x.votacao.data)],["Votação",x=>{const tm=x.proposicao?temaProjeto(x.proposicao):"";return `<a href="#/votacao/r${x.votacao.id}">${tm?`<b style="font-weight:600">${esc(tm)}</b><br><small class="muted">${esc(x.votacao.materia||x.votacao.descricao||"Votação")}</small>`:esc(x.votacao.materia||x.votacao.descricao||"Votação")}</a>`}],["Voto",x=>`<span class="tag" style="background:${vcor(x.voto)}">${esc(x.voto)}</span>`],["Resultado",x=>esc(x.votacao.resultado||"—")]],L,x=>"#/votacao/r"+x.votacao.id)+`</div>`:rvazio("Nenhum voto nominal coletado para este parlamentar.")}
document.addEventListener("change",async e=>{const sel=e.target.closest&&e.target.closest("#rpVN");if(!sel)return;const box=$("#rpVL");if(!box)return;box.innerHTML=rload();
 try{const d=await apiGet("/parlamentares/"+sel.dataset.pid+"?votos="+sel.value);box.innerHTML=votosTabela(d.ultimos_votos)}catch(err){box.innerHTML=rerro(err)}});
/* título simples do projeto: tema achado por palavras-chave no texto oficial (automático; o texto oficial vale) */
const TEMAS_PROJ=[[/viol[êe]ncia (contra a |dom[ée]stica |de g[êe]nero )?mulher|feminic[íi]dio|Maria da Penha/i,"da violência contra a mulher"],[/maioridade penal/i,"da maioridade penal"],[/crime organizado|fac[çc][õo]es|mil[íi]cia/i,"do crime organizado"],[/radiodifus[ãa]o|permiss[ãa]o.{0,60}(r[áa]dio|televis)|concess[ãa]o.{0,60}(r[áa]dio|televis)/i,"da permissão de rádio e TV"],[/^Aprova o texto d[oa] (Protocolo|Acordo|Conven[çc][ãa]o|Tratado)/i,"do acordo internacional"],[/seguran[çc]a p[úu]blica/i,"da segurança pública"],[/armas? de fogo|desarmamento|armamento/i,"das armas de fogo"],[/previd[êe]ncia|aposentadoria/i,"da aposentadoria"],[/sal[áa]rio m[íi]nimo/i,"do salário mínimo"],[/imposto|tribut[áa]ri/i,"dos impostos"],[/meio ambiente|desmatamento|ambiental/i,"do meio ambiente"],[/educa[çc][ãa]o|ensino|escola/i,"da educação"],[/\bSUS\b|sa[úu]de/i,"da saúde"],[/elei[çc][õo]es|eleitoral/i,"das eleições"],[/anistia/i,"da anistia"],[/crian[çc]a|adolescente/i,"das crianças e adolescentes"],[/drogas|entorpecente/i,"das drogas"],[/corrup[çc][ãa]o|improbidade/i,"da corrupção"],[/trabalh|emprego|\bCLT\b/i,"do trabalho"]];
const PREF_EM=/^(Aprova|Altera|Dispõe sobre|Institui|Autoriza|Concede|Cria|Revoga|Estabelece|Regulamenta|Acrescenta|Dá nova redação a)\s+(o |a |os |as |um |uma )?(ato |texto |projeto |decreto )?(que |do |da |de )?/i;
const temaProjeto=p=>{if(!p.ementa)return"";const sg=p.sigla_tipo||p.sigla||"";const t=TEMAS_PROJ.find(([re])=>re.test(p.ementa));if(t)return `${sg} ${t[1]}`.trim();
 let cru=p.ementa.replace(PREF_EM,"");if(/^(art\.?|arts\.?|o art|a art)/i.test(cru)){const m=p.ementa.match(/ sobre (.{6,})/i);if(m)cru=m[1]}const base=cru.split(/ para | ao | à | aos | às |,|;| e dá /)[0].split(/\s+/).slice(0,8).join(" ").replace(/\.$/,"");return base?`${sg} · ${base.charAt(0).toUpperCase()+base.slice(1)}`.trim():""};
/* "Senador A (X/AC), Senador B (Y/RJ), …" → o primeiro e quantos mais (a lista inteira fica na ficha do projeto) */
function autorCurto(n){const l=String(n||"").split(/,\s*(?=(?:Senador|Deputad|Comiss))/);return l.length>2?`${l[0]} e mais ${l.length-1}`:l.join(" e ")}
function cartaoProjeto(p){const num=`${p.sigla_tipo||""} ${p.numero||""}`.trim()+(p.ano?`/${p.ano}`:"");const au=p.autor;
 const autor=au?`${esc(autorCurto(au.nome))}${au.partido?` (${esc(au.partido)}${au.uf?"-"+esc(au.uf):""})`:""}${au.outros?` +${au.outros}`:""}`:"";
 const hoje=!pautaVale()?"":p.na_pauta==="em_andamento"?'<span class="sit-p sit-vote">Em votação agora</span>':p.na_pauta==="convocada"?'<span class="sit-p sit-wait">Na pauta de hoje</span>':"";
 return`<div class="pj-w"><a class="pj-c" href="#/projeto/r${p.id}"><div class="pj-h"><div style="min-width:0"><div class="pj-n">${esc(num)}</div>
  <div class="pj-s">${autor?`Autor: ${autor}`:"Autor não informado"}${p.relator?`<br>Relator: ${esc(p.relator)}`:""}</div></div>
  <div class="pj-d"><div>${esc(casaN(p.casa)||"")}</div><div>${p.data_apresentacao?fdr(p.data_apresentacao):""}</div><div class="pj-t">${hoje||sitProjTag(p.situacao)}</div>${prioTag(p.prioridade,p.regime)}</div></div>
  ${temaProjeto(p)?`<div class="pj-tema">${esc(temaProjeto(p))}</div>`:""}<p class="pj-r">${esc(p.ementa||"Sem resumo.")}</p>${votadoInfo(p)}</a>${vlHtml(p.id)}</div>`}
/* seletor de ano em calendário de anos (sem data) */
function anoPickHtml(id,rot="Todos os anos",de=1985){const ate=new Date().getFullYear();
 return`<div class="ap" id="${id}"><button type="button" class="ap-b" aria-haspopup="true" aria-expanded="false"><span>${rot}</span></button><div class="ap-p" hidden><button type="button" class="ap-t on" data-y="">${rot}</button>${Array.from({length:ate-de+1},(_,i)=>ate-i).map(y=>`<button type="button" data-y="${y}">${y}</button>`).join("")}</div></div>`}
function anoPickMount(id,cb,rot="Todos os anos"){const w=$("#"+id);if(!w)return;const b=w.querySelector(".ap-b"),p=w.querySelector(".ap-p");
 w.pick=y=>{y=y==null?"":String(y);b.firstElementChild.textContent=y||rot;p.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x.dataset.y===y))};
 b.onclick=e=>{e.stopPropagation();const abre=p.hidden;document.querySelectorAll(".ap-p").forEach(x=>x.hidden=true);p.hidden=!abre;b.setAttribute("aria-expanded",String(abre));if(abre){p.style.left="0";p.style.right="auto";const r=p.getBoundingClientRect();if(r.right>innerWidth-8){p.style.left="auto";p.style.right="0"}const r2=p.getBoundingClientRect();if(r2.left<8){p.style.right="auto";p.style.left=(8-r2.left+(parseFloat(getComputedStyle(p).left)||0))+"px"}const on=p.querySelector(".on");if(on&&on.dataset.y)p.scrollTop=on.offsetTop-60}};
 p.onclick=e=>{const t=e.target.closest("button[data-y]");if(!t)return;w.pick(t.dataset.y);p.hidden=true;b.setAttribute("aria-expanded","false");cb(t.dataset.y)}}
document.addEventListener("click",e=>{if(!e.target.closest(".ap"))document.querySelectorAll(".ap-p").forEach(x=>x.hidden=true)});
const TIPOL={LEI:"Lei",LCP:"Lei Complementar",EMC:"Emenda Constitucional"};
function cartaoLei(n){const num=`${TIPOL[n.tipo]||n.tipo} ${n.numero||""}${n.ano?"/"+n.ano:""}`.trim();const o=n.origem;
 return`<a class="pj-c" href="#/norma/r${n.id}"><div class="pj-h"><div style="min-width:0"><div class="pj-n">${esc(num)}</div>
  <div class="pj-s">${n.data?`${n.tipo==="EMC"?"Promulgada":"Sancionada"} em ${fdr(n.data)}`:"Data não informada"}${o?`<br>Veio do projeto ${esc(`${o.sigla_tipo} ${o.numero}/${o.ano}`)} (${esc(casaN(o.casa)||"")})`:""}</div></div></div>
  <p class="pj-r">${esc(n.ementa||"Sem resumo.")}</p>${n.placar?placarProj(n.placar):'<div class="pj-p"><div class="pj-pt"><span class="muted">Placar da votação não disponível nos dados coletados.</span></div></div>'}</a>`}
function telaLeis(){return{html:`<div class="panel"><div class="filters"><input id="lgq" placeholder="Pesquisar lei por assunto, palavra-chave ou número" style="flex:1;min-width:180px" autocomplete="off">${anoPickHtml("lga")}<select id="lgt" data-titulo="Tipo"><option value="">Todos os tipos</option><option value="LEI">Leis</option><option value="LCP">Leis complementares</option><option value="EMC">Emendas constitucionais</option></select></div>
 <div id="lgl" class="pj">${rload()}</div>${maisBtn("lgm")}${RSRC("Senado Federal (base de normas federais) e Câmara dos Deputados")}</div>`,
 mount(){const f={q:"",tipo:"",ano:"",leis:"true"};
  const pg=listaPaginada({url:()=>"/legislacao"+qs(f),alvo:"#lgl",mais:"#lgm",vazio:"Nenhuma lei com esses filtros (ou ainda não coletada).",
   render:(it,tot)=>`<p class="small muted" style="margin:0 0 10px">${nf(tot)} ${tot===1?"lei":"leis"}</p><div class="pj">${it.map(cartaoLei).join("")}</div>`});
  anoPickMount("lga",y=>{f.ano=y;pg(true)});
  // o seletor de ano mostra quantas leis foram aprovadas em cada ano
  apiGet("/legislacao-resumo").then(r=>{const por={};r.forEach(x=>{if(x.ano&&["LEI","LCP","EMC"].includes(x.tipo))por[x.ano]=(por[x.ano]||0)+x.quantidade});const anos=Object.keys(por).sort().reverse(),w=$("#lga");if(!w||!anos.length)return;
   const pp=w.querySelector(".ap-p");pp.classList.add("ap-c");pp.innerHTML=`<button type="button" class="ap-t" data-y="">Todos os anos</button>`+anos.map(y=>`<button type="button" data-y="${y}"><b>${y}</b><small>${nf(por[y])} ${por[y]===1?"lei":"leis"}</small></button>`).join("");w.pick(f.ano)}).catch(()=>{});
  const re=debounce(()=>pg(true));$("#lgq").oninput=e=>{f.q=e.target.value.trim();re()};$("#lgt").onchange=e=>{f.tipo=e.target.value;pg(true)};pg(true)}}}
function telaProjetos(){const ativas=()=>FASES_P.filter(f=>f[0]!=="em_votacao"||pautaVale());
 return{html:`<div class="seg pj-fases" id="pjf">${ativas().map(f=>`<button type="button" data-f="${f[0]}" class="${f[0]==="a_votar"?"on":""}">${f[1]}<small></small></button>`).join("")}</div><div id="pjbox" class="mt"></div>`,
 mount(){const leis=telaLeis();let f={q:"",casa:"",ano:"",fase:"a_votar",prioridade:""},pg=null;
  const lista=()=>{$("#pjbox").innerHTML=`<div class="panel"><div class="filters"><input id="prq" placeholder="Palavra do resumo ou número" style="flex:1;min-width:180px" autocomplete="off" value="${esu(f.q)}"><select id="prc" data-titulo="Casa" data-pill="Casa"><option value="">Todas</option><option value="camara">Câmara dos Deputados</option><option value="senado">Senado Federal</option><option value="congresso">Congresso Nacional (sessão conjunta)</option></select><select id="prp" data-titulo="Prioridade" data-pill="Prioridade"><option value="">Todas</option><option value="alta">Prioridade alta (urgência)</option><option value="media">Prioridade média</option><option value="baixa">Prioridade baixa (ordinária)</option></select>${anoPickHtml("pra")}</div>
    <div id="prl" class="pj">${rload()}</div>${maisBtn("prm")}${RSRC("Câmara dos Deputados e Senado Federal")}</div>`;
   $("#prc").value=f.casa;$("#prp").value=f.prioridade||"";$("#prp").onchange=e=>{f.prioridade=e.target.value;pg(true)};anoPickMount("pra",y=>{f.ano=y;pg(true)});$("#pra").pick(f.ano);
   pg=listaPaginada({url:()=>"/proposicoes"+qs(f),alvo:"#prl",mais:"#prm",vazio:"Nenhum projeto nesta lista com esses filtros (ou ainda não coletado).",
    render:(it,tot)=>`<p class="small muted" style="margin:0 0 10px">${nf(tot)} ${tot===1?"projeto":"projetos"}</p><div class="pj">${it.map(cartaoProjeto).join("")}</div>`});
   const re=debounce(()=>pg(true));$("#prq").oninput=e=>{f.q=e.target.value.trim();re()};
   $("#prc").onchange=e=>{f.casa=e.target.value;pg(true)};
   pg(true)};
  const contar=()=>ativas().forEach(([k])=>{if(k==="leis")return;const b=document.querySelector(`#pjf button[data-f="${k}"] small`);if(!b)return;const q={...f,fase:k};
   apiGet("/proposicoes"+qs(q)+(qs(q)?"&":"?")+"limit=1").then(r=>{b.textContent=nf(r.total);if(k==="em_votacao"&&!r.total&&f.fase!==k)b.parentElement.hidden=true}).catch(()=>{b.textContent=""})});
  const abrir=k=>{document.querySelectorAll("#pjf button").forEach(x=>x.classList.toggle("on",x.dataset.f===k));
   if(k==="leis"){$("#pjbox").innerHTML=leis.html;leis.mount();return}
   f.fase=k;lista()};
  document.querySelectorAll("#pjf button").forEach(b=>b.onclick=()=>abrir(b.dataset.f));
  abrir("a_votar");contar()}}}
function telaCpis(){return{html:`<div id="cpiL">${API.on?rload():`<div class="rbanner">As CPIs aparecem quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`}</div>`,
 mount(){if(!API.on)return;apiGet("/cpis").then(d=>{const b=$("#cpiL");if(!b)return;
  const dt=v=>v?fdr(v):"—",st=x=>x.fim?"Encerrada":(x.situacao||"—");
  b.innerHTML=`<div class="panel"><h2>CPIs e CPMIs</h2><p class="small muted" style="margin:0 0 8px">${esc(d.aviso)}</p>${table([["CPI",x=>`<b>${esc(x.nome||x.sigla||"")}</b><div class="small muted">${x.casa==="senado"?"Senado":"Câmara"}${x.sigla?" · "+esc(x.sigla):""}</div>`],["Começou",x=>dt(x.inicio||x.instalacao)],["Terminou",x=>dt(x.fim)],["Situação",x=>esc(st(x))],["Página",x=>x.site?`<a href="${esu(x.site)}" target="_blank" rel="noopener">abrir</a>`:"—"]],d.itens)}<p class="small muted" style="margin:8px 0 0">Fonte: ${d.fontes.map(esc).join("; ")}.</p></div>`}).catch(e=>{const b=$("#cpiL");if(b)b.innerHTML=e.status===404?rvazio("As CPIs entram na próxima cópia dos dados."):rerro(e)})}}}
const VT_CURTO={acompanhou:"Acompanhou",relator:"Relator",relator_acordao:"Voto vencedor",vencido:"Vencido",vencido_parte:"Vencido em parte",participou_unanime:"Unânime",participou:"Participou",ausente:"Ausente",impedido:"Impedido",nao_participou:"Não participou"};
const VT_COR={acompanhou:"#2F6FED",relator:"#1D2939",relator_acordao:"#1D2939",vencido:"#D92D20",vencido_parte:"#EB6834",participou_unanime:"#7C8CA8",participou:"#98A2B3",ausente:"#98A2B3",impedido:"#98A2B3",nao_participou:"#98A2B3"};
function votosTrib(){const box=$("#trbV");if(!box)return;apiGet("/votos-tribunais").then(V=>{const b=$("#trbV");if(!b)return;const S=V.stj,T=V.tse,P=V.posicoes||{};let h="";
 const mes=v=>v?v.slice(4,6)+"/"+v.slice(0,4):"";const st={ok:"coletado",parcial:"coletado em parte",falhou:"a última coleta falhou (fica o dado anterior)",nunca_coletada:"ainda não coletado"};
 const fonte=x=>`<p class="small muted" style="margin:8px 0 0">Fonte: <a href="${esu(x.link)}" target="_blank" rel="noopener">${esc(x.fonte)}</a> · ${st[x.status]||esc(x.status)}${x.atualizado_em?` em ${fdr(x.atualizado_em.slice(0,10))}`:""}.</p>`;
 if(S){const pm=S.acordaos?S.por_maioria/S.acordaos*100:0;
  h+=`<div class="panel mt"><h2>STJ: como votou cada ministro <small>pela certidão de cada acórdão</small></h2><div class="kpis kpis-c">${[["Acórdãos lidos",nf(S.acordaos),S.publicados?`publicados de ${mes(S.publicados[0])} a ${mes(S.publicados[1])}`:""],["Decididos por unanimidade",nf(S.unanimes),`${sauD1(100-pm)}% dos acórdãos`],["Decididos por maioria",nf(S.por_maioria),`${sauD1(pm)}%: algum ministro ficou vencido`]].map(([t,v,x])=>`<div class="kpi"><span>${t}</span><strong>${v}</strong>${x?`<em>${x}</em>`:""}</div>`).join("")}</div>
  <p class="small muted" style="margin:10px 0">${esc(V.aviso)}</p>${table([["Ministro",x=>`<b>${esc(x.nome)}</b><div class="small muted">${Object.entries(x.orgaos).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([o])=>esc(o)).join(" · ")}</div>`],["Votos registrados",x=>nf(x.votos_registrados),"n"],["Relatou",x=>nf(x.relator),"n"],["Ficou vencido",x=>x.vencido?`${nf(x.vencido)} <small class="muted">(${sauD2(x.pct_vencido)}%)</small>`:"0","n"],["Ausente",x=>nf(x.ausente),"n"],["Impedido ou suspeito",x=>nf(x.impedido),"n"],["Não participou",x=>nf(x.nao_participou),"n"]],S.ministros)}
  <p class="small muted" style="margin:8px 0 0">"Votos registrados" soma as vezes em que a certidão diz que o ministro relatou, votou com o relator (ou com o voto vencedor), ficou vencido ou participou de decisão unânime.</p>${fonte(S)}</div>`;
  const D=S.decisoes_por_maioria||[];
  if(D.length)h+=`<div class="panel mt"><h2>Decisões por maioria mais recentes <small>${nf(S.total_por_maioria)} no período</small></h2><p class="small muted" style="margin:0 0 10px">O resultado é do colegiado; abaixo, a posição que a certidão atribui a cada ministro. Cinza: não votou ou a certidão não descreve o voto.</p><div class="pj" id="vtL"></div>${maisBtn("vtM")}</div>`;
 }
 if(T)h+=`<div class="panel mt"><h2>TSE: voto de cada ministro <small>não disponível</small></h2><div class="rbanner" style="margin:0 0 10px">${esc(T.motivo)}</div><p class="small muted" style="margin:0 0 8px">O que existe em dado aberto é quem relatou cada decisão. Processos da eleição de ${T.ano_eleicao} julgados no próprio TSE, por quem relatou ao menos um acórdão:</p>${table([["Ministro relator",x=>esc(tit(x.nome))],["Acórdãos (colegiado)",x=>nf(x.acordaos),"n"],["Decisões individuais",x=>nf(x.monocraticas),"n"],["Despachos",x=>nf(x.despachos),"n"],["Última decisão",x=>x.ultima?fdr(x.ultima):"—"]],T.relatores)}${fonte(T)}</div>`;
 b.innerHTML=h;
 if(S&&(S.decisoes_por_maioria||[]).length){const D=S.decisoes_por_maioria;let q=12;
  const card=x=>`<div class="pj-c" style="cursor:default"><div class="pj-h"><div style="min-width:0"><div class="pj-n" style="font-size:16px">${esc(x.classe||"")} ${esc(x.numero||"")}</div><div class="pj-s">${esc(x.orgao)}${x.relator?` · relator: ${esc(tit(x.relator))}`:""}</div></div><div class="pj-d"><div>${x.data?fdr(x.data):""}</div><div>por maioria</div></div></div>${x.dispositivo?`<p class="pj-r" style="margin:6px 0">${esc(x.dispositivo.charAt(0).toUpperCase()+x.dispositivo.slice(1))}</p>`:""}<div style="display:flex;flex-wrap:wrap;gap:4px">${x.posicoes.map(p=>`<span class="et-chip" style="background:transparent;border:1px solid ${VT_COR[p.posicao]||"#98A2B3"};color:${VT_COR[p.posicao]||"var(--ink2)"}" title="${esc(P[p.posicao]||p.posicao)}">${esc(p.ministro)} · ${esc(VT_CURTO[p.posicao]||p.posicao)}</span>`).join("")}</div>${x.ementa?`<p class="small muted" style="margin:8px 0 0">${esc(x.ementa.slice(0,220))}…</p>`:""}</div>`;
  const pinta=()=>{$("#vtL").innerHTML=D.slice(0,q).map(card).join("");const m=$("#vtM");if(m){m.hidden=q>=D.length;m.onclick=()=>{q+=12;pinta()}}};pinta()}
}).catch(()=>{})}
function telaTribunais(){return{html:`<div id="trbL">${API.on?rload():`<div class="rbanner">Os julgamentos aparecem quando o site está ligado ao servidor BRASIL+ ou à cópia dos dados oficiais.</div>`}</div><div id="trbV"></div>`,
 mount(){if(!API.on)return;votosTrib();apiGet("/justica").then(j=>{const el=$("#trbL");if(!el)return;const T=Object.entries(j.tribunais).map(([sg,t])=>{const an=Object.keys(t.anos).sort(),u=an.filter(y=>t.anos[y].tc!=null).pop();return u?{sg,just:t.justica,ano:u,...t.anos[u]}:null}).filter(Boolean);if(!T.length)return;const ano=Math.max(...T.map(x=>+x.ano)),L=T.filter(x=>+x.ano===ano);el.insertAdjacentHTML("afterend",`<div class="panel mt"><h2>Fila dos tribunais (Justiça em Números, ${ano})</h2><p class="small muted" style="margin:0 0 8px">${esc(j.aviso)}</p>${table([["Tribunal",x=>`<b>${esc(x.sg)}</b><div class="small muted">${esc(x.just)}</div>`],["Casos novos",x=>x.cn!=null?nf(x.cn):"—","n"],["Pendentes",x=>x.cp!=null?nf(x.cp):"—","n"],["Baixados",x=>x.tbaix!=null?nf(x.tbaix):"—","n"],["Congestionamento",x=>pct(x.tc<=1?x.tc*100:x.tc),"n"],["Magistrados",x=>x.mag!=null?nf(x.mag):"—","n"]],L.sort((u,v)=>v.tc-u.tc))}<p class="small muted" style="margin:8px 0 0">Fonte: ${esc(j.fonte)}.</p></div>`)}).catch(()=>{});apiGet("/julgamentos").then(d=>{const b=$("#trbL");if(!b)return;
  const barra=x=>{if(x.unanime)return`<div class="pj-p"><div class="pj-pt"><span><b>Decisão unânime</b></span><span class="muted">sem contagem de votos na fonte</span></div></div>`;
   const t=(x.favor||0)+(x.contra||0)||1;return`<div class="pj-p"><div class="pj-bar" role="img" aria-label="${x.favor} a ${x.contra}"><i class="s" style="width:${x.favor/t*100}%"></i><i class="n" style="width:${x.contra/t*100}%"></i></div><div class="pj-pt"><span><em class="s"></em>Maioria <b>${x.favor}</b></span><span><em class="n"></em>Vencidos <b>${x.contra}</b></span>${x.vencidos?`<span class="muted">Contra: ${esc(x.vencidos)}</span>`:""}</div></div>`};
  const qd=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?fdr(v):/^\d{4}-\d{2}$/.test(v)?new Date(v+"-15T12:00:00").toLocaleDateString("pt-BR",{month:"long",year:"numeric"}):v;
  b.innerHTML=`<div class="pj">${d.itens.map(x=>`<div class="pj-c" style="cursor:default"><div class="pj-h"><div style="min-width:0"><div class="pj-n" style="font-size:18px">${esc(x.nome)}</div><div class="pj-s">${esc(x.processo)}</div></div><div class="pj-d"><div>${esc(x.tribunal)} · ${esc(x.orgao)}</div><div>${esc(qd(x.data))}</div></div></div><p class="pj-r">${esc(x.resultado)}</p>${barra(x)}<p class="small muted" style="margin:8px 0 0">Fonte: <a href="${esu(x.fonte)}" target="_blank" rel="noopener">${esc(x.fonte_nome)}</a></p></div>`).join("")}</div><p class="small muted" style="margin:12px 0 0">${esc(d.aviso)}</p>`}).catch(e=>{const b=$("#trbL");if(b)b.innerHTML=rerro(e)})}}}
P.leis=(aba,...r)=>{aba=LEIS_ABAS.some(a=>a[0]===aba)?aba:"projetos";let o;
 if(aba==="projetos")o=API.on?telaProjetos():semCabecalho(_PROJ_IN());
 else if(aba==="tribunais")o=telaTribunais();
 else if(aba==="cpis")o=telaCpis();
 else o=semCabecalho(_CONST_IN(aba==="constituicao"?"federal":aba),{tabsConst:true});
 return{html:`<div class="ph"><div><h1>Leis e Projetos</h1><p>${esc(LEIS_DESC[aba])}</p></div></div><div class="tabs" id="lstabs" style="margin-top:0">${LEIS_ABAS.map(a=>`<a class="tabl ${a[0]===aba?"on":""}" href="#/leis/${a[0]}">${a[1]}</a>`).join("")}</div><div id="lsv">${o.html}</div>`,mount:o.mount}};
/* endereços antigos continuam funcionando e levam para a aba certa */
const irLeis=(a)=>({html:"",mount(){history.replaceState(null,"","#/leis/"+a);route()}});
P.projetos=()=>irLeis("projetos");P.legislacao=()=>irLeis("projetos");
P.constituicao=(t)=>irLeis({federal:"constituicao",estados:"constituicao",leis:"projetos",como:"como"}[t]||"constituicao");

