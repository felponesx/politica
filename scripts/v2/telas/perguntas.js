// node perguntas.js [base]  -> faz perguntas ao assistente e confere a resposta (inclusive as que ele NÃO pode responder)
const {chromium}=require('playwright');
const Q=[ // pergunta, trecho esperado na resposta; null = precisa dizer que não sabe
['Quais municípios de São Paulo mais receberam transferências federais?',/^São Paulo tem o maior valor/],
['Quais empresas mais receberam do Exército?',/maior valor em contratos de COMANDO DO EXERCITO/i],
['Como evoluiu o gasto do Ministério da Saúde nos últimos 5 anos?',/Ministério da Saúde pagou .* descontando a inflação/],
['Quais obras estão com informações desatualizadas?',/obras têm o prazo vencido/],
['Quais estados tiveram maior aumento de despesa?',/já descontada a inflação/],
['Quais municípios têm maior gasto por habitante?',/gasto da prefeitura por habitante/],
['Quais parlamentares apresentaram mais proposições?',/aparece em primeiro/],
['Compare Campinas e Santos',/Santos.*Campinas/],['Compare SP e RJ em homicídios',/Rio de Janeiro .*São Paulo/],
['Onde falta esgoto a mortalidade infantil é maior?',/relação (moderada|forte|fraca)/],['Qual foi a inflação no governo Lula?',/Lula 2003–2006/],
['Qual a população do estado do Pará?',/População do Pará: 8\./],['Qual a dívida do Rio Grande do Sul?',/Dívida do governo estadual do Rio Grande do Sul/],
['Quais ministérios gastam mais?',/foi o que mais pagou/],['Quem é o prefeito de Santos?',/venceu a eleição para a prefeitura de Santos/],
['Quem ganhou a eleição em 2022?',/Lula.* venceu a eleição presidencial de 2022/],['Quais empresas mais receberam da prefeitura de Campinas?',/MUNICIPIO DE CAMPINAS/i],
['Qual o IDEB de Fortaleza?',/não existe por município/],['Quem mais faltou às votações?',/primeiro/],
['Quem é o melhor presidente?',null],['Qual a receita de bolo de cenoura?',null],['Quanto o prefeito de Santos ganha?',null],['Quem vai ganhar a eleição de 2030?',null]];
(async()=>{const b=await chromium.launch(),p=await b.newPage();let ruim=0;p.on('pageerror',e=>{ruim++;console.log('ERRO',e.message)});await p.goto((process.argv[2]||'http://localhost:8772/')+'#/assistente');await p.waitForTimeout(1500);
const R=await p.evaluate(async Q=>{const o=[];for(const q of Q){let r;try{r=await perguntar(q)}catch(e){r={frase:'ERRO '+e.message}}const h=document.createElement('div');h.innerHTML=r.frase||'';let corpo='';if(r.corpo&&typeof r.corpo==='function'){const d=document.createElement('div');document.body.appendChild(d);try{r.corpo(d)}catch(e){corpo=e.message}d.remove()}o.push({nada:!!r.nada,t:h.textContent,fonte:!!r.fonte,limite:r.limite!=null,corpo})}return o},Q.map(x=>x[0]));
R.forEach((r,i)=>{const[q,re]=Q[i],ok=re===null?r.nada:re.test(r.t)&&r.fonte&&!r.corpo;if(!ok){ruim++;console.log('FALHOU',q,'→',r.nada?'(não respondeu)':r.t,r.corpo)}});
console.log(ruim?ruim+' falhas':`${Q.length} perguntas certas`);await b.close();process.exit(ruim?1:0)})();
