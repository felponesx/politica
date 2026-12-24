/* ---------- partida do site ----------
   1. acha a fonte dos dados (servidor ou cópia estática); 2. põe os números oficiais dos estados; 3. desenha a tela.
   Sem fonte de dados nenhuma tela é montada: aparece "Dados indisponíveis" com o motivo, nunca um exemplo. */
async function ufReais(){try{const m=await apiGet("/mapa/estados");const E=m&&m.estados||{};
  CAPA_ANO=m&&m.anos||{};for(const u of UFS){const x=E[u.uf];if(!x)continue;u.pop=x.pop??null;u.gasto=x.gasto??null;u.pc=x.pc??null;u.contratos=x.contratos??null;u.obras=x.obras??null;u.arr=x.arr??null;u.ret=x.ret??null;u.dcl=x.divida??null}
 }catch(e){}}
const espera=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
function semFonte(){$("#view").innerHTML=`<div class="ph"><div><h1>Dados indisponíveis</h1><p>Não foi possível ler a cópia dos dados oficiais. Esta página não mostra números de exemplo no lugar deles.</p></div></div>
 <div class="panel"><p style="margin:0 0 12px">${API.erro?`Motivo: ${esc(API.erro)}`:"Verifique a conexão com a internet e tente de novo."}</p><button class="btn pri" id="tentarDeNovo">Tentar de novo</button></div>`;
 $("#tentarDeNovo").onclick=iniciarSite}
let SITE_LIGADO=false;
async function iniciarSite(){try{await detectarAPI()}catch(e){API.erro=e.message}
 window.API_ON=!!API.on;if(!API.on)return semFonte();
 if(API.snap){try{await artAdmIniciar();await Promise.all([artDadosAplicar(),artOvrAplicar()])}catch(e){console.warn("administração indisponível",e)}}
 await espera(ufReais(),4000);navAtualizar();
 if(!SITE_LIGADO){SITE_LIGADO=true;addEventListener("hashchange",()=>API.on?route():semFonte())}
 route()}
iniciarSite();
