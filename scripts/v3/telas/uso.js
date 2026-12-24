// Testes de uso da V3 num navegador de verdade.  node scripts/v3/telas/uso.js <endereço da V3> [endereço do original]
const {chromium,devices}=require('playwright');
const [,,base,orig]=process.argv;const saida=[];
const ok=(n,c,extra='')=>saida.push([!!c,n,extra]);
(async()=>{const b=await chromium.launch();
const nova=async(modo,arq=base)=>{const c=await b.newContext(modo==='cel'?{...devices['iPhone 13']}:{viewport:{width:1440,height:900}});const p=await c.newPage();p.erros=[];p.on('pageerror',e=>p.erros.push(e.message));await p.goto(arq+'#/inicio');await p.waitForTimeout(2500);
 p.vai=async(r,ms=2200)=>{await p.evaluate(x=>{location.hash='#/'+x},r);await p.waitForTimeout(ms)};p.txt=s=>p.evaluate(x=>(document.querySelector(x)||{}).innerText||'',s);
 // seletor em pílula: troca o valor do <select> como a tela faz
 p.sel=async(s,v,ms=1800)=>{await p.evaluate(([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},[s,v]);await p.waitForTimeout(ms)};return p};
const T=[
async()=>{const p=await nova('pc');const m=()=>[...document.querySelectorAll('.nav a[data-k]')].map(a=>a.textContent.trim());const novo=await p.evaluate(m);
 if(orig){const o=await nova('pc',orig),v=await o.evaluate(m);ok('menu igual ao do original',JSON.stringify(novo)===JSON.stringify(v),`${novo.length} itens`)}
 ok('mapa do Início com 27 estados',await p.evaluate(()=>document.querySelectorAll('#view svg.geo path.st').length)>=27);
 const a=await p.evaluate(()=>document.querySelector('.meter2 strong,.m-v,[data-meter]')?.innerText);await p.waitForTimeout(1600);const c=await p.evaluate(()=>document.querySelector('.meter2 strong,.m-v,[data-meter]')?.innerText);ok('impostômetro anda',a&&a!==c,`${a} → ${c}`);
 await p.evaluate(()=>{const e=[...document.querySelectorAll('#view svg.geo path.st')].find(x=>x.dataset.uf==='SP')||document.querySelector('#view svg.geo path.st');e.dispatchEvent(new MouseEvent('click',{bubbles:true}))});await p.waitForTimeout(3500);
 ok('tocar no estado abre a ficha',/São Paulo|habitantes/.test(await p.evaluate(()=>document.body.innerText)));ok('sem erro no Início',!p.erros.length,p.erros.join('|'))},
async()=>{const p=await nova('pc');await p.vai('eleicoes',3500);ok('Eleições abre no resultado final',/venceu com/.test(await p.txt('#elSub')),await p.txt('#elSub'));
 await p.vai('gastos',2500);const f1=await p.txt('.frase');ok('Gastos tem frase',/De cada R\$ 100/.test(f1),f1.slice(0,90));
 await p.vai('concursos',2500);const n=await p.txt('#ocN');await p.evaluate(()=>{const c=document.querySelector('#ocAb');c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(600);
 ok('filtro de inscrições abertas usa a data de hoje',(await p.txt('#ocN'))!==n,`${n} → ${await p.txt('#ocN')}`);
 await p.sel('#ocAto','convocacao');ok('Convocações',/\d+ de \d+/.test(await p.txt('#ocN')),await p.txt('#ocN'));ok('sem erro (eleições, gastos, concursos)',!p.erros.length,p.erros.join('|'))},
async()=>{const p=await nova('pc');await p.vai('profissoes',2500);const h=()=>p.evaluate(()=>{const e=document.querySelector('.lm-b');return e?[e.textContent,e.previousElementSibling.offsetHeight]:null});const a=await h();await p.evaluate(()=>document.querySelector('.lm-b').click());const c=await h();
 ok('"ler mais" abre o texto inteiro',a&&c&&c[1]>a[1]&&c[0]==='ler menos',JSON.stringify([a,c]));
 await p.fill('#prfQ','enfermeiro');await p.waitForTimeout(600);ok('busca de profissão',/Enfermeiro/i.test(await p.txt('#prfLista')));
 await p.vai('escandalos',2500);await p.evaluate(()=>document.querySelector('.esc-card').click());await p.waitForTimeout(2500);ok('caso abre',/Caso Banco Master/.test(await p.txt('body')));
 await p.vai('famosos',3500);const fam=await p.evaluate(()=>{const a=document.querySelector('#view a[href^="#/famoso/"],#view [data-href^="#/famoso/"]');return a&&(a.getAttribute('href')||a.dataset.href)});await p.vai((fam||'').slice(2),2500);ok('pessoa famosa abre',(await p.txt('body')).length>300&&!/não encontrad/.test(await p.txt('#popB')),fam);ok('sem erro (profissões, escândalos, famosos)',!p.erros.length,p.erros.join('|'))},
async()=>{const p=await nova('pc');await p.vai('reforma/calculadora',2500);const campo=await p.evaluate(()=>{const i=[...document.querySelectorAll('#view input')].map(x=>x.id);return i});ok('calculadora tem os campos',campo.length>=2,campo.join(','));
 await p.vai('leis',2500);ok('autor curto nos projetos',/e mais \d+/.test(await p.txt('#pjbox')));const t1=await p.txt('#pjbox');await p.fill('#prq','saúde');await p.waitForTimeout(1200);ok('busca de projeto',(await p.txt('#pjbox'))!==t1);
 await p.keyboard.press('Control+k');await p.waitForTimeout(500);await p.keyboard.type('Tarcísio',{delay:20});await p.waitForTimeout(1500);ok('pesquisa do topo acha pessoa',/Tarcísio/i.test(await p.txt('body')));await p.keyboard.press('Escape');
 const tema=()=>p.evaluate(()=>document.documentElement.dataset.theme||'claro');const a=await tema();await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/tema|escuro|claro/i.test((x.getAttribute('aria-label')||'')+x.title));b&&b.click()});await p.waitForTimeout(500);ok('tema troca',a!==await tema(),`${a} → ${await tema()}`);ok('sem erro (reforma, leis, pesquisa)',!p.erros.length,p.erros.join('|'))},
async()=>{const p=await nova('cel');await p.evaluate(()=>{const b=[...document.querySelectorAll('.bnav a,.bnav button')].find(x=>/Mais/.test(x.textContent));b.click()});await p.waitForTimeout(700);ok('celular: "Mais" abre o menu',/Arrecadação/.test(await p.evaluate(()=>[...document.querySelectorAll('.side,.menu,.sheet,.nav')].filter(e=>{const r=e.getBoundingClientRect();return r.width>100&&r.left<390&&r.right>50}).map(e=>e.innerText).join(' '))));
 await p.vai('uf/SP',4000);const ue=await p.evaluate(()=>(document.querySelector('#ufEl')||{}).textContent||'');ok('celular: eleições na ficha do estado',/mais votado no estado/.test(ue),ue.slice(0,80));
 await p.vai('catastrofes/estados',3500);ok('celular: acidentes por estado',!/ainda/.test(await p.txt('#view'))&&(await p.txt('#view')).length>400);
 await p.vai('pesquisas/projetos',4000);ok('celular: projetos de pesquisa',(await p.txt('#view')).length>600);
 await p.vai('pessoas',3500);ok('513 deputados no cargo',/513 pessoas no cargo/.test(await p.txt('#view')));ok('sem erro no celular',!p.erros.length,p.erros.join('|'))}];
await Promise.all(T.map(t=>t().catch(e=>ok('QUEBROU',false,e.message.slice(0,200)))));await b.close();
for(const[c,n,x]of saida)console.log(c?'ok ':'FALHOU',n,x?'· '+x.replace(/\s+/g,' ').slice(0,170):'');const f=saida.filter(x=>!x[0]).length;console.log(`${saida.length-f} de ${saida.length} passaram`);process.exit(f?1:0)})();
