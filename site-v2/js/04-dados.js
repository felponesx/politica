/* ---------- dados reais: servidor BRASIL+ (FastAPI) ----------
   Quando o site é aberto pelo próprio servidor (uvicorn app.main:app) ou quando um endereço é salvo em
   Fontes > Servidor de dados, as telas abaixo passam a usar os dados oficiais coletados:
   votações, parlamentares, projetos, legislação, contratos, fornecedores, obras, estados, fluxo federativo,
   eleições e busca. Sem servidor (ou sem dados coletados), cada tela volta para a demonstração. */
const API={base:null,on:false,checado:false,erro:""};
const lerApiSalva=()=>{try{return localStorage.getItem("bm-api")||""}catch(e){return""}};
const salvarApi=v=>{try{v?localStorage.setItem("bm-api",v):localStorage.removeItem("bm-api")}catch(e){}};
/* defesa na fronteira (auditoria 01/11/2026): tudo que chega da API ou da cópia dos dados passa por aqui antes de virar tela.
   Texto com "<letra" (início de tag HTML) troca o "<" pelo parecido "＜" e endereço que começa com javascript:/vbscript:/data:text/html
   fica vazio; assim um dado sujo vindo de uma fonte externa não vira código mesmo onde algum ponto da tela esqueça o esc().
   Cada objeto é percorrido uma vez só (WeakSet), mesmo que a cópia seja lida de novo. */
const DADO_OK=new WeakSet(),RE_TAG=/<[a-zA-Z\/!?]/,RE_URL_MAL=/^\s*(?:javascript|vbscript|data:text\/html)/i;
function dadoLimpo(v){if(typeof v==="string"){if(v.length>3&&(RE_URL_MAL.test(v)))return"";return RE_TAG.test(v)?v.replace(/<(?=[a-zA-Z\/!?])/g,"＜"):v}
 if(!v||typeof v!=="object"||DADO_OK.has(v))return v;DADO_OK.add(v);
 if(Array.isArray(v)){for(let i=0;i<v.length;i++){const x=v[i];if(typeof x==="string"||(x&&typeof x==="object"))v[i]=dadoLimpo(x)}return v}
 for(const k in v){const x=v[k];if(typeof x==="string"||(x&&typeof x==="object"))v[k]=dadoLimpo(x)}return v}
async function apiGet(p,o){const ov=window.ART_OVR?artOvr(p):undefined;if(ov!==undefined)return dadoLimpo(structuredClone(ov));return dadoLimpo(await apiGet0(p,o))}
async function apiGet0(p,{timeout=9000}={}){if(API.snap)return snapGet(p);const c=new AbortController();const t=setTimeout(()=>c.abort(),timeout);
 try{const r=await fetch(API.base+p,{signal:c.signal,headers:{Accept:"application/json"}});
  if(!r.ok){let m="";try{m=(await r.json()).detail||""}catch(e){}const er=new Error(m||("Erro "+r.status));er.status=r.status;throw er}
  if(!(r.headers.get("content-type")||"").includes("json"))throw new Error("O endereço não respondeu como a API do BRASIL+.");
  return await r.json()}finally{clearTimeout(t)}}
/* ---------- cópia estática dos dados oficiais (dados/*.json, gerada por scripts/exportar_snapshot.py) ----------
   Sem servidor, o site lê a cópia publicada ao lado da página. Cada resposta da API fica guardada pela consulta
   (caminho + parâmetros em ordem alfabética), em arquivos escolhidos pelo hash FNV-1a da consulta. As listas vêm
   completas (até um teto) e os filtros e a paginação são aplicados aqui, com as mesmas regras da API. */
const SNAP={m:null,cache:{}};
/* arquivos grandes vêm comprimidos: {"__z": gzip em base64}. Sem DecompressionStream (iPhone antigo), usa o descompressor em JavaScript abaixo. */
const snapAbre=async r=>{if(!r.ok)throw new Error("Erro "+r.status+" ao ler a cópia dos dados");const d=await r.json();return d&&d.__z?gzAbre(d.__z):d};
async function gzAbre(b64){const t=atob(b64),n=t.length,b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=t.charCodeAt(i);
 if(typeof DecompressionStream!=="undefined")return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
 return JSON.parse(new TextDecoder().decode(inflar(b)))}
/* DEFLATE (RFC 1951) dentro de gzip (RFC 1952) */
function inflar(b){let p=10,bit=0,buf=0;const fl=b[3];if(fl&4)p+=2+b[p]+(b[p+1]<<8);if(fl&8)while(b[p++]);if(fl&16)while(b[p++]);if(fl&2)p+=2;const N=b.length,tam=(b[N-4]|b[N-3]<<8|b[N-2]<<16|b[N-1]<<24)>>>0,o=new Uint8Array(tam);let w=0;
 const bits=k=>{while(bit<k){buf|=b[p++]<<bit;bit+=8}const v=buf&((1<<k)-1);buf>>>=k;bit-=k;return v};
 const arv=L=>{const c=new Uint16Array(16),s=new Uint16Array(L.length),q=new Uint16Array(16);L.forEach(x=>c[x]++);c[0]=0;for(let i=1;i<16;i++)q[i]=q[i-1]+c[i-1];L.forEach((x,i)=>{if(x)s[q[x]++]=i});return[c,s]};
 const sim=([c,s])=>{let code=0,first=0,idx=0;for(let l=1;l<16;l++){code|=bits(1);const n=c[l];if(code-n<first)return s[idx+code-first];idx+=n;first=(first+n)<<1;code<<=1}throw new Error("cópia comprimida com defeito")};
 const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DX=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],OR=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
 for(let fim=0;!fim;){fim=bits(1);const t=bits(2);if(t===0){buf=bit=0;const n=b[p]|b[p+1]<<8;p+=4;o.set(b.subarray(p,p+n),w);p+=n;w+=n;continue}
  let A,D;if(t===1){A=arv(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));D=arv(Array(30).fill(5))}
  else{const nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,c=Array(19).fill(0);for(let i=0;i<nc;i++)c[OR[i]]=bits(3);const T=arv(c),L=[];while(L.length<nl+nd){const s=sim(T);if(s<16)L.push(s);else{const v=s===16?L[L.length-1]:0;let r=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);while(r--)L.push(v)}}A=arv(L.slice(0,nl));D=arv(L.slice(nl))}
  for(;;){const s=sim(A);if(s<256)o[w++]=s;else if(s===256)break;else{const n=LB[s-257]+bits(LX[s-257]),d=sim(D),r=DB[d]+bits(DX[d]);for(let i=0;i<n;i++,w++)o[w]=o[w-r]}}}
 return o}
const snapChave=(cam,ps)=>{const k=Object.keys(ps).filter(x=>ps[x]!=="").sort();return cam+(k.length?"?"+k.map(x=>x+"="+ps[x]).join("&"):"")};
function snapHash(s){let h=0x811c9dc5;for(const ch of s){h^=ch.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}return h}
/* notícias: o robô rápido (noticias.yml) grava dados/noticias.json a cada 15 min; quando o arquivo existe, ele vale no lugar da cópia completa */
async function snapNoticias(){if(!SNAP.nw)SNAP.nw=fetch("dados/noticias.json?t="+Math.floor(Date.now()/60000)).then(r=>r.ok?r.json():null).then(d=>d&&Array.isArray(d.itens)?d:null).catch(()=>null);return SNAP.nw}
/* contadores: o robô rápido grava dados/contadores_externos.json (Impostômetro e Gasto Brasil); com leitura de menos de 12 h, vale sobre a conta própria */
async function snapContadores(base){try{const e=await fetch("dados/contadores_externos.json?t="+Math.floor(Date.now()/60000)).then(r=>r.ok?r.json():null);
 if(!e||!e.atualizado_em||Date.now()-new Date(e.atualizado_em)>12*3600e3)return base;
 return{...base,...(e.impostometro?{impostometro:{...(base&&base.impostometro||{}),...e.impostometro}}:{}),...(e.gastometro?{gastometro:{...(base&&base.gastometro||{}),...e.gastometro}}:{})}}catch(_){return base}}
async function snapLer(k){if(k==="/noticias"){const x=await snapNoticias();if(x)return x}
 if(k==="/contadores"){return snapContadores(await snapLer0(k))}return snapLer0(k)}
/* pacotes: as chaves pequenas que uma tela usa ficam juntas num arquivo só (dados/p/…), em vez de espalhadas em dezenas de partes de ~450 KB.
   manifest.pacotes = {"p/inicio.json":{chaves:[…], telas:["inicio"]?}}; sem "telas", vale em qualquer tela. A chave continua também na parte (s<N>). */
function snapMapaPacotes(m){const o={};for(const[arq,p]of Object.entries(m.pacotes||{}))for(const k of p.chaves||[])if(!o[k])o[k]={arquivo:arq,telas:p.telas||null};return o}
function snapPacote(arq){if(!SNAP.cache[arq])SNAP.cache[arq]=fetch("dados/"+arq).then(snapAbre).catch(e=>{delete SNAP.cache[arq];throw e});return SNAP.cache[arq]}
async function snapLer0(k){const pk=SNAP.pk&&SNAP.pk[k];
 if(pk&&(!pk.telas||k.startsWith("/malhas/")||pk.telas.includes((location.hash.replace(/^#\/?/,"").split("/")[0])||"inicio"))){try{const P=await snapPacote(pk.arquivo);if(P&&k in P)return snapSegue(P[k])}catch(e){}}
 const n=snapHash(k)%SNAP.m.shards;
 if(!SNAP.cache[n])SNAP.cache[n]=fetch("dados/s"+n+".json").then(snapAbre).catch(e=>{delete SNAP.cache[n];throw e});
 const v=(await SNAP.cache[n])[k];
 return snapSegue(v)}
// respostas grandes ficam num arquivo só delas (dados/g/…): só são baixadas quando a página pede (o marcador vem da parte ou do pacote)
function snapSegue(v){if(v&&typeof v==="object"&&v.__arquivo){const f=v.__arquivo;if(!SNAP.cache[f])SNAP.cache[f]=fetch("dados/"+f).then(snapAbre).catch(e=>{delete SNAP.cache[f];throw e});return SNAP.cache[f]}
 return v}
const snapNorm=t=>String(t??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
/* filtros das listas: "=campo" compara sem diferenciar maiúsculas; "~campo1,campo2" procura o texto em qualquer um */
const SNAP_FILTROS={"/parlamentares":{casa:"=casa",uf:"=uf",partido:"=partido",q:"~nome"},"/votacoes":{casa:"=casa",q:"~descricao,materia"},
 "/proposicoes":{casa:"=casa",tipos:"|sigla_tipo",ano:"=ano",desde:">data_apresentacao",tipo:"=sigla_tipo",q:"~ementa,sigla_tipo,numero",fase:"=fase"},"/legislacao":{tipo:"=tipo",ano:"=ano",esfera:"=esfera",uf:"=uf",q:"~ementa,numero"},
 "/contratos":{uf:"=uf",ano:"=ano",esfera:"=esfera",municipio:"=municipio",q:"~objeto,fornecedor,orgao,municipio,cnpj_fornecedor,cnpj_orgao,numero_controle"},"/obras":{uf:"=uf",situacao:"=situacao",tipo:"~tipo"},
 "/candidatos":{uf:"=uf",partido:"=partido",q:"~nome,nome_urna"},"/municipios":{uf:"=uf",q:"~nome",capag:"=capag"},
 "/empresas":{setor:"=setor",uf:"=uf",q:"~razao_social"},"/dividas/devedores":{uf:"=uf",q:"~nome,cnpj"},"/recuperacao-judicial":{uf:"=uf",situacao:"=situacao_cadastral",q:"~nome,nome_fantasia,documento"},"/noticias":{veiculo:"=veiculo",q:"~titulo,resumo"},despesas:{ano:"=ano"}};
/* ordenações feitas aqui (a cópia guarda a lista numa ordem só): valor = campo ordenado do maior para o menor */
const SNAP_ORDEM={"/municipios":{nome:null,populacao:"populacao",pib:"pib"}};
const snapFalta=(o="Esta consulta")=>Object.assign(new Error(`${o} não faz parte da cópia dos dados oficiais publicada com o site. Para consultar tudo, abra o site pelo servidor BRASIL+`),{status:404});
async function snapGet(p){const u=new URL(p,"https://copia.local");const cam=decodeURIComponent(u.pathname);const ps={};u.searchParams.forEach((v,k)=>{if(v!=="")ps[k]=v});
 if(cam==="/proposicoes"&&ps.casa==="congresso"){delete ps.casa;ps.tipos="PLN,MPV,PLV"}  // sessão conjunta: matérias do Congresso Nacional
 if(cam==="/busca")return snapBusca(ps);
 const bs=(SNAP.m.bases||{})[cam],kq=snapChave(cam,ps),np=Object.keys(ps).length;
 const direto=!bs||(SNAP.pk&&SNAP.pk[kq])||bs.some(b=>Object.keys(b).length===np&&Object.keys(b).every(k=>ps[k]===String(b[k])));
 let v=direto?await snapLer(kq):undefined;
 if(v===undefined||(v&&v.__completa)){const resto={...ps};delete resto.limit;delete resto.offset;let base=null;
  for(const b of(SNAP.m.bases||{})[cam]||[])if(Object.entries(b).every(([k,x])=>resto[k]===String(x))&&(!base||Object.keys(b).length>Object.keys(base).length))base=b;
  if(!base)throw snapFalta();
  const ord=SNAP_ORDEM[cam]&&!("ordenar" in base)&&resto.ordenar in SNAP_ORDEM[cam]?SNAP_ORDEM[cam][resto.ordenar]:undefined;
  const spec=SNAP_FILTROS[cam]||(/^\/parlamentares\/\d+\/despesas$/.test(cam)?SNAP_FILTROS.despesas:{});const filtros=Object.entries(resto).filter(([k])=>!(k in base)&&!(k==="ordenar"&&ord!==undefined));
  if(filtros.some(([k])=>!spec[k]))throw snapFalta("Este filtro");
  v=await snapLer(snapChave(cam,base));if(v===undefined)throw snapFalta();
  if(v.__status){const e=new Error(v.detail||("Erro "+v.__status));e.status=v.__status;throw e}
  let it=v.itens||[];
  for(const[k,x]of filtros){const op=spec[k][0],campos=spec[k].slice(1).split(","),alvo=op==="~"?snapNorm(x):String(x).toLowerCase();
   it=it.filter(o=>campos.some(c=>op==="~"?snapNorm(o[c]).includes(alvo):op===">"?String(o[c]||"")>=alvo:op==="|"?x.split(",").includes(String(o[c]??"")):String(o[c]??"").toLowerCase()===alvo))}
  if(ord)it=it.slice().sort((a,b)=>(b[ord]??-Infinity)-(a[ord]??-Infinity));
  const lim=+ps.limit||50,off=+ps.offset||0;const{itens,__completa,...meta}=v;return{...meta,total:it.length,itens:it.slice(off,off+lim)}}
 if(v&&v.__status){const e=new Error(v.detail||("Erro "+v.__status));e.status=v.__status;throw e}
 return v}
async function snapBusca(ps){const idx=await snapLer("/busca#indice")||{};const termos=snapNorm(ps.q||"").split(/\s+/).filter(Boolean);const lim=+ps.limite||8;const res={};
 const tipos=ps.tipos?ps.tipos.split(","):Object.keys(idx);
 for(const t of tipos){const linhas=idx[t]||[];const ach=[];for(const l of linhas){if(l[4]===undefined)l[4]=snapNorm(l[1]+" "+l[2]+" "+l[3]);if(termos.every(x=>l[4].includes(x))){ach.push({id:l[0],titulo:l[1],subtitulo:l[2]});if(ach.length>=lim)break}}
  if(ach.length)res[t]=ach}
 return{q:ps.q,resultados:res}}
const dataCopia=()=>SNAP.m&&SNAP.m.gerado_em?new Date(SNAP.m.gerado_em).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"}):"";
async function detectarAPI(){API.on=false;API.snap=false;API.erro="";const cand=[];const s=lerApiSalva();if(s&&s!=="demo")cand.push(s.replace(/\/+$/,""));
 if(s!=="demo"&&/^https?:$/.test(location.protocol)&&!/claude\.ai|claudeusercontent/.test(location.hostname))cand.push("");
 for(const b of cand){API.base=b;try{const r=await apiGet("/saude",{timeout:3000});if(r&&r.status==="ok"){API.on=true;break}}catch(e){API.erro=e.name==="AbortError"?"O servidor não respondeu a tempo.":e.message}}
 if(!API.on&&s!=="demo"&&/^https?:$/.test(location.protocol)){try{const r=await fetch("dados/manifest.json",{headers:{Accept:"application/json"}});
  if(r.ok){const m=await r.json();if(m&&m.versao&&m.shards){SNAP.m=m;SNAP.cache={};SNAP.pk=snapMapaPacotes(m);API.on=true;API.snap=true;API.base=""}}}catch(e){}}
 if(!API.on)API.base=null;API.checado=true;document.documentElement.classList.toggle("api-on",API.on);
 const b=$("#apiPill");if(b){b.hidden=false;b.classList.toggle("on",API.on);b.title=API.snap?"Cópia dos dados oficiais de "+dataCopia():API.on?"Dados oficiais do servidor BRASIL+":"Dados de demonstração";b.querySelector("span").textContent=API.on?"Dados oficiais":"Demonstração"}
 const df=$("#demoFaixa");if(df)df.hidden=API.on}

/* utilidades */
const RSRC=()=>`<div class="src"><a href="#/fontes">Fontes</a></div>`;
/* carregamento com esqueleto (skeleton): blocos que imitam o conteúdo, com brilho passando. Usado em todas as telas e nos mapas. */
const rload=(t="Carregando dados oficiais…")=>`<div class="rload sk" role="status" aria-busy="true"><span class="sr-only">${esc(t)}</span><div class="sk-linha sk-t"></div><div class="sk-linha sk-c"></div><div class="sk-grade"><div class="sk-bloco"></div><div class="sk-bloco"></div><div class="sk-bloco"></div></div><div class="sk-linha sk-p"></div><div class="sk-linha sk-p2"></div></div>`;
const rvazio=t=>`<p class="muted small" style="margin:0">${t}</p>`;
const rerro=e=>`<div class="rbanner warn">Não foi possível carregar: ${esc(e.message||e)}.</div>`;
const fdr=d=>d?fd(String(d).slice(0,10)):"—";
const brlR=v=>v==null?"—":brl(v);
const nfR=v=>v==null?"—":nf(v);
const CASAN={camara:"Câmara dos Deputados",senado:"Senado Federal"};
const casaN=c=>CASAN[c]||(c&&c.startsWith("al-")?(c==="al-df"?"Câmara Legislativa do DF":"Assembleia Legislativa ("+c.slice(3).toUpperCase()+")"):c);
const casaCurta=c=>c==="senado"?"Senado":c==="camara"?"Câmara":c&&c.startsWith("al-")?"Assembleia "+c.slice(3).toUpperCase():c;
const cargoParl=c=>c==="senado"?"Senador(a)":c==="camara"?"Deputado(a) federal":c==="al-df"?"Deputado(a) distrital":"Deputado(a) estadual";
const ESFN={F:"Federal",E:"Estadual",M:"Municipal"};
const qs=o=>{const p=Object.entries(o).filter(([,v])=>v!==""&&v!=null);return p.length?"?"+p.map(([k,v])=>k+"="+encodeURIComponent(v)).join("&"):""};
const RCOR=["#7DB2F0","#F69981","#8CDBB6","#F9CE75","#BC9AE9","#BCD77D","#EA9686","#8FD3C3","#DDE1E7","#EFA1CB"];
/* cores de referência de cada partido (o logo oficial vem de site/midia/logos.json) */
const PART_BAND={PT:["#C8102E","#FFFFFF","estrela"],PL:["#1A3D8F","#F4C300","h"],UNIAO:["#0B2D6B","#19A7CE","diag"],PP:["#1C5AA6","#5CB1F3","h"],
 MDB:["#007A3D","#F2C500","h"],PSD:["#0E6F4E","#F4C300","diag"],REPUBLICANOS:["#1C4E9C","#2E9E4F","diag"],PSDB:["#1660A8","#F6C200","circ"],
 PDT:["#D52B1E","#1D3E8A","h"],PSB:["#F7C600","#D32F2F","circ"],PSOL:["#D7262E","#F6C200","circ"],PODE:["#1E9E57","#0B5F8A","h"],
 AVANTE:["#F07D00","#1D4F91","diag"],PCDOB:["#C8102E","#F6C200","estrela"],PV:["#1E9E3A","#FFFFFF","circ"],CIDADANIA:["#D6247A","#1D4F91","circ"],
 NOVO:["#F26C21","#FFFFFF","h"],SOLIDARIEDADE:["#F58220","#1A3A8A","h"],PRD:["#1D3E8A","#2E9E4F","h3","#F4C300"],REDE:["#0F8C8C","#F7A600","circ"],
 AGIR:["#123B7A","#F28C00","diag"],MOBILIZA:["#0B7A4B","#1D4F91","diag"],DC:["#1D4F91","#F4C300","estrela"],PMB:["#7B2D8E","#F58CC6","h"],
 PSTU:["#C8102E","#111111","estrela"],PCO:["#B71C1C","#111111","h"],UP:["#D7262E","#F6C200","estrela"],PCB:["#C8102E","#F6C200","circ"],
 MISSAO:["#1B1B1B","#F2C200","diag"],PRTB:["#1E9E3A","#F4C300","h3","#1D3E8A"],PMN:["#D32F2F","#1D3E8A","h"],
 DEM:["#1D9A4A","#1D4F91","h"],PPS:["#D52B1E","#FFFFFF","h"],PROS:["#F28C00","#1D4F91","h"],PATRIOTA:["#0B7A4B","#F4C300","h"],PSC:["#1D9A4A","#1D4F91","h"]};
const ALIAS_PART={UNIAOBRASIL:"UNIAO",PODEMOS:"PODE",SD:"SOLIDARIEDADE",PCDOBR:"PCDOB",REPUBLICANO:"REPUBLICANOS",
 PRB:"REPUBLICANOS",PR:"PL",PMDB:"MDB",PFL:"DEM",PSDC:"DC",PTN:"PODE",PEN:"PATRIOTA"};
const normSig=s=>{const k=String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase().replace(/[^A-Z]/g,"");return ALIAS_PART[k]||k};
const bandDe=s=>PART_BAND[normSig(s)];
function bandPart(s,h=12){if(!s)return"";return`<i class="plg" data-plogo="${esc(s)}" style="background:${corSigla(s)};width:${h}px;height:${h}px"></i>`}
const corSigla=s=>{const b=bandDe(s);return b?(b[0]==="#FFFFFF"?b[1]:b[0]):RCOR[hs(String(s||"?"))%RCOR.length]};
const sigla=(s,big)=>s?`<span class="rsig${big?" big":""}" style="--c:${corSigla(s)}">${bandPart(s,big?13:11)}${esc(s)}</span>`:"";
const fotoR=(url,nome,sz=84)=>`<span class="rfoto ini" style="width:${sz}px;height:${sz}px"${url?` data-foto="${esc(url)}" data-nome="${esc(nome||"")}"`:""}>${esc(String(nome||"?").trim()[0]||"?")}</span>`;
const UFSel=(id,lab="Todos os estados")=>`<select id="${id}" data-titulo="Estado" data-pill="Estado"><option value="">${lab}</option>${UFS.slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(u=>`<option value="${u.uf}">${u.nome}</option>`).join("")}</select>`;
const VCOR={Sim:"var(--p2)","Não":"var(--p6)",Abstenção:"var(--p3)",Obstrução:"var(--p4)"};
const vcor=v=>VCOR[v]||"var(--line)";
function placarBar(pl){const it=Object.entries(pl||{}).sort((a,b)=>b[1]-a[1]);const T=it.reduce((a,b)=>a+b[1],0)||1;
 return`<div class="rstack">${it.map(([k,v])=>`<i style="width:${v/T*100}%;background:${vcor(k)}" title="${esc(k)}: ${v}"></i>`).join("")}</div><div class="rleg">${it.map(([k,v])=>`<span><i style="background:${vcor(k)}"></i>${esc(k)} <b>${nf(v)}</b></span>`).join("")}</div>`}
function mapaValores(vals,fmt,{sel,escala=SCALE}={}){const F=faixasDe(Object.values(vals));
 return brMap(null,sel,null,{fillFn:u=>corFaixa(F,vals[u.uf],escala),legend:false})+legFaixas(F,fmt,escala)}
/* dois gráficos lado a lado: os 5 maiores e os 5 menores. Os 3 primeiros de cada um em cor forte, os outros 2 na mesma
   cor mais apagada. "Primeiro" no gráfico dos menores é o menor valor. */
const COR_ALTO="#DC2626",COR_BAIXO="#16A34A";
function rankDuplo(vals,fmt,{alto="Maiores",baixo="Menores",corAlto=COR_ALTO,corBaixo=COR_BAIXO,attr="",href=u=>"#/uf/"+u,n=5,sub=null}={}){
 const o=UFS.filter(u=>vals[u.uf]!=null).sort((a,b)=>vals[b.uf]-vals[a.uf]);if(!o.length)return"";
 const graf=(t,lista,cor)=>{const mx=Math.max(...o.map(u=>Math.abs(vals[u.uf])))||1;
  return`<div class="rk"><h4 class="rk-t"><i style="background:${cor}"></i>${t}</h4>${lista.map((u,i)=>`<div class="rk-l${i<3?" rk-top":""}"><span class="rk-p">${i+1}º</span><a href="${href(u.uf)}"${attr?` ${attr}="${u.uf}"`:""}>${esc(u.nome)}</a>${sub&&sub(u.uf)?`<small class="rk-sub">${sub(u.uf)}</small>`:""}<div class="rk-b"><i style="width:${Math.max(3,Math.abs(vals[u.uf])/mx*100)}%;background:${cor};opacity:${i<3?1:.38}"></i></div><b>${fmt(vals[u.uf])}</b></div>`).join("")}</div>`};
 return`<div class="rk-duplo">${graf(alto,o.slice(0,n),corAlto)}${graf(baixo,o.slice(-n).reverse(),corBaixo)}</div>`}
/* gráficos em linha (evolução por ano): 5 maiores e 5 menores. As 3 primeiras linhas em cores vivas e grossas, as
   outras 2 finas e apagadas; o rótulo de cada linha fica no fim dela. "Primeiro" no gráfico dos menores é o menor valor. */
const LIN_ALTO=["#DC2626","#7C3AED","#F59E0B","#EC4899","#0EA5E9"],LIN_BAIXO=["#16A34A","#2563EB","#DB2777","#0D9488","#CA8A04"],LIN_AZUL=["#2F6FED","#7C3AED","#0EA5E9","#F59E0B","#EC4899"];
function linhasGraf(t,lista,serie,anos,cores,fmt,{attr,href,rot,vals}){
 const W=400,H=(window.matchMedia&&matchMedia("(min-width:1100px)").matches?136:220),L=46,Rp=34,T=12,B=26,pts=lista.map(u=>anos.map(a=>serie[u.uf]&&serie[u.uf][a]!=null?+serie[u.uf][a]:null));
 const tod=pts.flat().filter(v=>v!=null);if(!tod.length)return"";const mx=Math.max(...tod)*1.06||1,mn=Math.min(0,...tod);
 const x=i=>L+(anos.length<2?0:i*(W-L-Rp)/(anos.length-1)),y=v=>T+(1-(v-mn)/(mx-mn||1))*(H-T-B);
 let g="";for(let k=0;k<=3;k++){const v=mn+(mx-mn)*k/3;g+=`<line x1="${L}" x2="${W-Rp}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="lc-grade"/><text x="${L-6}" y="${(y(v)+3.5).toFixed(1)}" text-anchor="end" font-size="11.5" class="lc-eixo">${fmt(v)}</text>`}
 {let rs=anos.map(a=>String(rot(a)));const ini=anos.map((_,i)=>i).filter(i=>i===0||rs[i]!==rs[i-1]),area=W-L-Rp,cab=n=>Math.max(2,Math.floor(area/(n*5.9+7)));  // um rótulo por ano (o primeiro ponto de cada ano), nunca dois iguais
  // todos os anos quando cabem; se não, '15 (2 dígitos) e só então pula, contando do último ano para trás
  if(ini.length>cab(4)&&ini.every(i=>/^\d{4}$/.test(rs[i])))rs=rs.map(t=>/^\d{4}$/.test(t)?"'"+t.slice(2):t);
  const n=Math.max(...ini.map(i=>rs[i].length)),passo=Math.max(1,Math.ceil(ini.length/cab(n)));
  {let ult=1e9;const gap=n*5.9+6,keep=[];for(let k=ini.length-1;k>=0;k--){if((ini.length-1-k)%passo)continue;const px=x(ini[k]);if(ult-px<gap)continue;keep.push(k);ult=px}  // do último para trás; nunca dois rótulos encostados
   keep.forEach(k=>{const i=ini[k];g+=`<text x="${x(i).toFixed(1)}" y="${H-6}" text-anchor="${k===ini.length-1?"end":"middle"}" font-size="${rs[i][0]==="'"?10.5:11.5}" class="lc-eixo">${rs[i]}</text>`})}}
 const ordem=[...lista.keys()].reverse(),fim=[];
 ordem.forEach(k=>{const vs=pts[k],forte=k<3,c=cores[k];const d=vs.map((v,i)=>v==null?null:[x(i),y(v)]);let path="",ab=false;d.forEach(p=>{if(!p){ab=false;return}path+=(ab?"L":"M")+p[0].toFixed(1)+","+p[1].toFixed(1);ab=true});
  g+=`<path d="${path}" fill="none" stroke="${c}" stroke-width="${forte?2.8:1.6}" stroke-linejoin="round" stroke-linecap="round" opacity="${forte?1:.55}"/>`;
  {let ui=-1;d.forEach((p,i)=>{if(p)ui=i});if(ui>=0){const p=d[ui];g+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${forte?3.6:2.8}" fill="${c}" opacity="${forte?1:.7}"><title>${esc(lista[k].nome)} · ${rot(anos[ui])}: ${fmt(vs[ui])}</title></circle>`}}
  const ui=vs.map((v,i)=>v!=null?i:-1).filter(i=>i>=0).pop();if(ui!=null)fim.push({k,y:y(vs[ui]),x:x(ui)})});
 // siglas do fim das linhas: separadas por 13 px e sempre DENTRO da área do gráfico (antes, linhas que acabam juntas empurravam as siglas para baixo do eixo)
 fim.sort((a,b)=>a.y-b.y);{const yMin=T+4,yMax=H-B+2,gap=13;
  if(fim.length&&fim[0].y<yMin)fim[0].y=yMin;
  for(let i=1;i<fim.length;i++)if(fim[i].y-fim[i-1].y<gap)fim[i].y=fim[i-1].y+gap;
  if(fim.length&&fim[fim.length-1].y>yMax){fim[fim.length-1].y=yMax;for(let i=fim.length-2;i>=0;i--)if(fim[i+1].y-fim[i].y<gap)fim[i].y=fim[i+1].y-gap}}
 fim.forEach(f=>{g+=`<text x="${(f.x+6).toFixed(1)}" y="${(f.y+3.5).toFixed(1)}" font-size="12" font-weight="${f.k<3?700:500}" fill="${cores[f.k]}" opacity="${f.k<3?1:.75}">${lista[f.k].uf}</text>`});
 const leg=lista.map((u,k)=>`<div class="lr-l${k<3?" lr-top":""}"><span class="rk-p">${k+1}º</span><i style="background:${cores[k]};opacity:${k<3?1:.6}"></i><a href="${href(u.uf)}"${attr?` ${attr}="${u.uf}"`:""}>${esc(u.nome)}</a><b>${fmt(vals[u.uf])}</b></div>`).join("");
 return`<div class="rk"><h4 class="rk-t"><i style="background:${cores[0]}"></i>${t}</h4><div class="lr-w an-w" style="max-width:${Math.round(W*1.15)}px;--an-x:${(L/W*100).toFixed(1)}%"><svg class="lr-svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t)}: evolução por ano">${g}</svg></div><div class="lr-leg">${leg}</div></div>`}
// serie: {UF:{ano:valor}}; anos em ordem; vals: valor de hoje (escolhe os 5 maiores e os 5 menores). Sem 2 anos ou mais, volta às barras.
function linhasDuplo(serie,anos,vals,fmt,o={}){const{alto="Maiores",baixo="Menores",coresAlto=LIN_ALTO,coresBaixo=LIN_BAIXO,attr="",href=u=>"#/uf/"+u,rot=a=>a,n=5,nota=""}=o;
 const ok=UFS.filter(u=>vals[u.uf]!=null&&serie&&serie[u.uf]&&Object.keys(serie[u.uf]).length>=2);
 if(!anos||anos.length<2||ok.length<n*2)return rankDuplo(vals,fmt,{alto,baixo,corAlto:coresAlto[0],corBaixo:coresBaixo[0],attr,href,n,sub:o.sub});
 // a ordem e o número de cada linha são os do último ponto desenhado (antes a lista usava outra medida e não batia com o gráfico)
 const fv={};ok.forEach(u=>{const ks=anos.filter(a=>serie[u.uf][a]!=null);fv[u.uf]=serie[u.uf][ks[ks.length-1]]});ok.sort((a,b)=>fv[b.uf]-fv[a.uf]);
 const p={attr,href,rot,vals:fv},corpo=an=>`<div class="rk-duplo lr">${linhasGraf(alto,ok.slice(0,n),serie,an,coresAlto,fmt,p)}${linhasGraf(baixo,ok.slice(-n).reverse(),serie,an,coresBaixo,fmt,p)}</div>`;
 // botões de período (10 anos / 5 anos / Tudo) quando a série tem mais anos do que o corte
 const yr=anos.map(a=>parseInt(a,10)),u=yr[yr.length-1],ops=yr.some(isNaN)||new Set(yr).size<2?[]:[[10,"10 anos"],[5,"5 anos"],[1,"1 ano"]].filter(([m])=>yr.filter(y=>y>=u-m).length>=2);
 let chips="";if(ops.length){const id="ld"+(++LC_N);LD_REG.set(id,an=>corpo(an));LD_REG.set(id+"a",anos);
  chips=`<div class="seg sw lc-per" data-ldp="${id}" role="group" aria-label="Período do gráfico">${[...ops,[0,"Todos"]].map(([m,t])=>`<button type="button" data-m="${m}" class="${m?"":"on"}">${t}</button>`).join("")}</div>`;
  return`${chips}<div data-ld="${id}">${corpo(anos)}</div>${nota?`<p class="small muted" style="margin:6px 0 0">${nota}</p>`:""}`}
 return corpo(anos)+(nota?`<p class="small muted" style="margin:6px 0 0">${nota}</p>`:"")}
const LD_REG=new Map();
document.addEventListener("click",ev=>{const b=ev.target.closest("[data-ldp] button");if(!b)return;const w=b.parentElement,id=w.dataset.ldp,f=LD_REG.get(id),anos=LD_REG.get(id+"a"),el=document.querySelector(`[data-ld="${id}"]`);if(!f||!el)return;
 const m=+b.dataset.m,u=parseInt(anos[anos.length-1],10);w.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
 el.innerHTML=f(m?anos.filter(a=>parseInt(a,10)>=u-m):anos);if(typeof AN_IO!=="undefined"&&AN_IO)el.querySelectorAll(".lr-w").forEach(sv=>{sv.dataset.an=1;anJoga(sv)})});
// série por ano dos indicadores de segurança que têm histórico (Sinesp anual, Sisdepen semestral, Anuário)
function segHist(d,met){const h=d&&d.historico;if(!h)return null;const pop=uf=>gv(d.estados[uf],"populacao");const serie={};let anos=[],parcial=null;
 const k=met==="hom"?"homicidio_doloso":met==="detidos"?"mandados_cumpridos":met.startsWith("c_")?met.slice(2):null;
 if(k&&h.ocorrencias){anos=Object.keys(h.ocorrencias).sort();anos.forEach(a=>{const b=h.ocorrencias[a],m=b.meses||12;if(m<12)parcial=a;UFS.forEach(u=>{const v=gv(b,"estados",u.uf,k),pp=pop(u.uf);if(v==null||!pp)return;
   (serie[u.uf]=serie[u.uf]||{})[a]=met==="detidos"?v/(m*365/12):v*12/m/pp*1e5})})}
 else if(met==="presos"&&h.prisional){const sem={};Object.keys(h.prisional).sort().forEach(s=>sem[s.split("/")[0]]=s);anos=Object.keys(sem).sort();
  anos.forEach(a=>UFS.forEach(u=>{const v=gv(h.prisional[sem[a]],"estados",u.uf,"populacao"),pp=pop(u.uf);if(v!=null&&pp)(serie[u.uf]=serie[u.uf]||{})[a]=v/pp*1e5}))}
 else if(met==="mvi"&&h.violencia){anos=Object.keys(h.violencia).sort();anos.forEach(a=>UFS.forEach(u=>{const v=gv(h.violencia[a],"estados",u.uf,"taxa_mvi");if(v!=null)(serie[u.uf]=serie[u.uf]||{})[a]=v}))}
 else return null;
 return{serie,anos,rot:a=>a===parcial?a+"*":a,nota:(parcial?`* ${parcial}: ano ainda incompleto, valor proporcional a 12 meses. `:"")+(met==="detidos"||met==="mvi"?"":"Taxa por 100 mil habitantes calculada com a população atual (IBGE).")}}
// série por ano do retorno por R$ 1 e da dívida estadual (endpoint /historico-estados; só existe depois que o robô coleta os anos)
let HIST_UF=null;const histUF=()=>HIST_UF||(HIST_UF=apiGet("/historico-estados").catch(()=>null));
/* bloco padrão de dado que falta: diz o que falta, a fonte, o período e a limitação (ausência não é zero) */
function indisp({motivo="",fonte="",periodo="",ultima="",limite=""}={}){return`<div class="panel indisp"><b>Dado indisponível</b>${motivo?`<p>${motivo}</p>`:""}<dl>${[["Fonte",fonte],["Período de referência",periodo],["Última atualização conhecida",ultima],["Limitação",limite]].filter(x=>x[1]).map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join("")}</dl><p class="small muted">Falta de dado não significa valor zero nem irregularidade. Veja o que já tem dados em <a href="#/fontes">Fontes</a>.</p></div>`}
function demoComAviso(){}
function maisBtn(id){return`<div style="text-align:center;margin-top:12px"><button class="btn" id="${id}" type="button" hidden>Carregar mais</button></div>`}
/* lista paginada genérica */
function listaPaginada({url,alvo,mais,render,vazio,limite=50,aoCarregar}){let off=0,tot=0,itens=[];
 const pg=async(reset)=>{if(!$(alvo))return;if(reset){off=0;itens=[];$(alvo).innerHTML=rload()}
  try{const sep=url().includes("?")?"&":"?";const r=await apiGet(url()+sep+"limit="+limite+"&offset="+off);if(!$(alvo))return;tot=r.total;itens=itens.concat(r.itens);off+=r.itens.length;
   let h;TBL.todos=true;try{h=itens.length?render(itens,tot):rvazio(vazio)}finally{TBL.todos=false}$(alvo).innerHTML=h;if(off===r.itens.length)surgeSuave($(alvo));rowLinks();const b=$(mais);if(b)b.hidden=off>=tot;aoCarregar&&aoCarregar(itens,tot)}
  catch(e){const el=$(alvo);if(el)el.innerHTML=rerro(e)}};
 const b=$(mais);if(b)b.onclick=()=>pg(false);return pg}
const debounce=(f,ms=350)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}};

