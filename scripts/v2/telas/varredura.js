// node crawl.js <base> <pc|cel> <espera ms> rota...  -> procura demonstração, NaN, undefined, erros e transbordo
const {chromium,devices}=require('playwright');
(async()=>{const [,,base,modo,espera,...rotas]=process.argv;const N=4;
const b=await chromium.launch();const fila=rotas.slice();const res=[];
await Promise.all(Array.from({length:N},async()=>{const ctx=await b.newContext(modo==='cel'?{...devices['iPhone 13'],deviceScaleFactor:1}:{viewport:{width:1440,height:900}});
 const p=await ctx.newPage();let errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|Failed to load/.test(m.text()))errs.push('console: '+m.text())});
 await p.goto(base+'#/inicio');await p.waitForTimeout(1500);
 while(fila.length){const r=fila.shift();errs=[];
  try{await p.evaluate(x=>{location.hash='#/'+x},r);await p.waitForTimeout(150);
   // texto da primeira pintura (antes de os dados chegarem) e do estado final
   const pega=()=>p.evaluate(()=>{const t=(document.querySelector('#pop')&&document.querySelector('#popOv').classList.contains('open')?document.querySelector('#popB').innerText:'')+' '+document.querySelector('#view').innerText;
     return {t,ov:document.documentElement.scrollWidth-innerWidth}});
   const a=await pega();await p.waitForTimeout(+espera);const f=await pega();
   const re=/\bNaN\b|undefined|\bnull\b|\[object|Partido [A-E]\b|João da Silva|Maria Aparecida Souza|Construtora Horizonte|MedSul|demonstrativ|demonstraç|fictíci|Infinity/g;
   const m=[...new Set((a.t.match(re)||[]).map(x=>'1ª:'+x).concat((f.t.match(re)||[]).map(x=>'fim:'+x)))];
   res.push({r,erros:[...new Set(errs)].slice(0,3),ov:f.ov,achou:m.slice(0,8),n:f.t.trim().length,vazio:/Dados? (oficiais )?indispon|não faz parte da cópia|Não foi possível carregar|Rode a coleta/i.test(f.t)});
  }catch(e){res.push({r,erros:['QUEBROU '+e.message.slice(0,120)]})}}
 await ctx.close()}));
await b.close();res.sort((x,y)=>rotas.indexOf(x.r)-rotas.indexOf(y.r));
let ok=0;for(const x of res){if(x.erros.length||x.ov>0||(x.achou||[]).length||x.n<120||x.vazio)console.log(x.r,'|',JSON.stringify(x));else ok++}
console.log('rotas',res.length,'limpas',ok)})();
