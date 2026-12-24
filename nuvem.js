'use strict';
// Sincronização: o app sempre funciona pelo aparelho; a nuvem é uma cópia dividida em partes.
// Cada parte (plano, jogo, cada página, cada dia) tem a hora da última mudança, e vale a mais nova.
const FB={apiKey:'AIzaSyDyehAVMT_Gn8mORGKbQchRyk6RV-FU4CQ',authDomain:'sistema-ricardo.firebaseapp.com',projectId:'sistema-ricardo',storageBucket:'sistema-ricardo.firebasestorage.app',messagingSenderId:'21383814498',appId:'1:21383814498:web:a1ffa932383c0cb00a603b'};
const cloud={st:'off',msg:'só neste aparelho',user:null,ready:false,col:null,stop:null};
let Y;try{Y=JSON.parse(localStorage.getItem('pn-sync'))}catch(e){}
Y=Y||{on:false,uid:'',base:{},lt:{}};
const keepY=()=>{try{localStorage.setItem('pn-sync',JSON.stringify(Y))}catch(e){}};
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length};
function setSt(st,msg){cloud.st=st;cloud.msg=msg;const d=$('#dot');if(d){d.className='d-'+st;d.setAttribute('aria-label','Sincronização: '+msg)}const c=$('#ccard');if(c)c.outerHTML=cloudCard()}

function parts(){const o={corpo:{peso:S.peso,fc:S.fc},jogo:S.game,eventos:S.events};if(S.plan)o.plano={plan:S.plan,ladders:S.ladders,steps:S.steps};
  for(const id in S.pages)o['pg_'+id]=S.pages[id];for(const k of new Set([...Object.keys(S.log),...Object.keys(S.led)])){const log=S.log[k]||{},led=S.led[k]||{};if(Object.keys(log).length||Object.keys(led).length)o['d_'+k]={log,led}}return o}
function apply(k,v){if(k==='plano'){if(v)Object.assign(S,{plan:v.plan,ladders:v.ladders||{},steps:v.steps||{}})}else if(k==='corpo'){if(v){S.peso=v.peso||{};S.fc=v.fc||197}}else if(k==='jogo'){if(v){S.game=v;normGame()}}else if(k==='eventos')S.events=v||[];
  else if(k.startsWith('pg_')){const id=k.slice(3);if(v)S.pages[id]=v;else delete S.pages[id]}
  else if(k.startsWith('d_')){const d=k.slice(2);delete S.log[d];delete S.led[d];if(v){if(Object.keys(v.log||{}).length)S.log[d]=v.log;if(Object.keys(v.led||{}).length)S.led[d]=v.led}}}
const texts=()=>{const p=parts(),o={};for(const k in p)o[k]=JSON.stringify(p[k]);for(const k in Y.base)o[k]??='null';return o};
let cT=null;
function cloudSoon(){if(!cloud.user)return;clearTimeout(cT);cT=setTimeout(push,1200)}
async function push(){if(!cloud.ready||!cloud.user)return;const o=texts(),now=Date.now(),jobs=[];
  for(const k in o){const h=hash(o[k]);if(h===Y.base[k])continue;if(Y.lt[k]?.h!==h)Y.lt[k]={h,t:now};jobs.push([k,o[k],h,Y.lt[k].t])}
  keepY();if(!jobs.length){setSt('ok','em dia');return}setSt('wait','enviando');
  try{for(const[k,j,h,t]of jobs){await cloud.col.doc(k).set({j,t});Y.base[k]=h;if(Y.lt[k]?.h===h)delete Y.lt[k];keepY()}setSt('ok','em dia')}catch(e){fail(e)}}
function fail(e){console.warn('nuvem',e?.code||e);const den=/permission/.test(e?.code||'');cloud.ready=!den&&cloud.ready;setSt(den?'rules':'err',den?'faltam as regras do Firebase':'sem conexão; salvo no aparelho')}
// recebe [{k,j,t}] da nuvem e junta com o que há aqui
function pull(list){const o=texts();let ch=false,lost=false;
  for(const{k,j,t}of list){if(typeof j!=='string')continue;const h=hash(j);if(h===Y.base[k])continue;const mine=o[k],mh=mine===undefined?null:hash(mine),dirty=mh!==null&&mh!==(Y.base[k]??null);let v;try{v=JSON.parse(j)}catch(e){continue}
    if(mh===h){Y.base[k]=h;delete Y.lt[k];continue}
    if(dirty&&k.startsWith('d_')&&v&&mine!=='null'){const m=JSON.parse(mine),newer=(Y.lt[k]?.t||0)>t,mix=(a,b)=>newer?{...b,...a}:{...a,...b};v={log:mix(m.log,v.log||{}),led:mix(m.led,v.led||{})};apply(k,v);Y.base[k]=h;Y.lt[k]={h:hash(JSON.stringify(parts()[k]??null)),t:Date.now()};ch=true;continue}
    if(dirty&&Y.base[k]!==undefined&&(Y.lt[k]?.t??Date.now())>t){Y.base[k]=h;continue}
    if(dirty&&!lost){lost=true;try{localStorage.setItem('pn-antes-sync',JSON.stringify(S))}catch(e){}}
    apply(k,v);const now=parts()[k];Y.base[k]=now===undefined&&j==='null'?h:hash(JSON.stringify(now??null));delete Y.lt[k];ch=true}
  keepY();if(ch){clearTimeout(saveT);saveT=null;localStorage.setItem(KEY,JSON.stringify(S));if(S.plan&&(U.wk>=W().length||!W()[U.wk]))goToday();calmRender()}return ch}
function calmRender(){const a=document.activeElement;if($('dialog[open]')||a?.matches?.('input,textarea,select')){clearTimeout(calmRender.t);calmRender.t=setTimeout(calmRender,1500)}else render()}

const SDK=v=>'https://www.gstatic.com/firebasejs/10.12.2/firebase-'+v+'-compat.js';
const loadS=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('sem internet'))};document.head.append(s)});
let sdkP=null;const sdk=()=>sdkP??=(async()=>{await loadS(SDK('app'));await Promise.all([loadS(SDK('auth')),loadS(SDK('firestore'))]);if(!firebase.apps.length)firebase.initializeApp(FB)})().catch(e=>{sdkP=null;throw e});
// o banco está aberto para quem não fez login? (404 ou 200 sem login = aberto)
async function isOpen(uid){const r=await fetch(`https://firestore.googleapis.com/v1/projects/${FB.projectId}/databases/(default)/documents/nivel/${uid}?key=${FB.apiKey}`,{cache:'no-store'});return r.status!==403&&r.status!==401}
async function connect(u){cloud.user=u;cloud.ready=false;cloud.stop?.();cloud.stop=null;if(Y.uid!==u.uid){Y={on:true,uid:u.uid,base:{},lt:{}};keepY()}setSt('wait','conectando');
  try{if(await isOpen(u.uid)){setSt('open','banco aberto: cole as regras');return}}catch(e){setSt('err','sem conexão; salvo no aparelho');return}
  cloud.col=firebase.firestore().collection('nivel').doc(u.uid).collection('partes');listen()}
function listen(){cloud.stop=cloud.col.onSnapshot({includeMetadataChanges:true},s=>{pull(s.docChanges().filter(c=>c.type!=='removed'&&!c.doc.metadata.hasPendingWrites).map(c=>({k:c.doc.id,...c.doc.data()})));if(!s.metadata.fromCache&&!cloud.ready){cloud.ready=true;push();offerOld()}},fail)}
async function cloudOld(){await sdk();const d=await firebase.firestore().collection('usuarios').doc('ricardo').get();const o=d.data();return o?.player?o:null}
async function offerOld(){if(S.game.imported)return;try{const o=await cloudOld();if(o&&!S.game.imported&&confirm(`Achei seu personagem "${o.player.name}" com ${fmtXP(+o.player.xp||0)} XP no Próximo Nível. Trazer para cá?`)){importOld(o);render()}else if(o){S.game.imported=true;save()}}catch(e){}}
async function cloudBoot(){if(!Y.on)return;setSt('wait','conectando');try{await sdk();firebase.auth().onAuthStateChanged(u=>{if(u)connect(u);else{cloud.user=null;setSt('off','só neste aparelho')}})}catch(e){setSt('err','sem conexão; salvo no aparelho')}}
addEventListener('online',()=>{if(!Y.on)return;if(cloud.user&&!cloud.ready)connect(cloud.user);else if(!cloud.user)cloudBoot();else push()});
A.login=async()=>{setSt('wait','abrindo o login');try{await sdk();const r=await firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider());Y.on=true;keepY();await connect(r.user)}catch(e){console.warn('login',e?.code||e);const c=e?.code||'';setSt('off',{'auth/operation-not-allowed':'ative o login do Google no Firebase','auth/configuration-not-found':'ative o login do Google no Firebase','auth/unauthorized-domain':'autorize o domínio '+location.hostname+' no Firebase','auth/popup-closed-by-user':'login cancelado','auth/popup-blocked':'o navegador bloqueou a janela de login'}[c]||'não consegui entrar')}return false};
A.logout=async()=>{if(!confirm('Sair da conta? Seus dados continuam neste aparelho, mas param de sincronizar.'))return false;cloud.stop?.();cloud.stop=null;cloud.ready=false;cloud.user=null;Y.on=false;keepY();try{await firebase.auth().signOut()}catch(e){}setSt('off','só neste aparelho');return false};
A.recheck=()=>{if(cloud.user)connect(cloud.user);return false};
const rules=u=>`rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /{document=**} {\n      allow read, write: if request.auth != null\n        && request.auth.uid == '${u}';\n    }\n  }\n}`;
A.copyR=async()=>{try{await navigator.clipboard.writeText(rules(cloud.user.uid));toast('Regras copiadas')}catch(e){toast('Selecione o texto e copie','bad')}return false};
function cloudCard(){const u=cloud.user,st=cloud.st,fix=u&&(st==='open'||st==='rules');return `<div class="card" id="ccard"><h3>Sincronização</h3><p><i class="sd d-${st}"></i> ${esc(cloud.msg[0].toUpperCase()+cloud.msg.slice(1))}${u?` · ${esc(u.email||'conta Google')}`:''}</p>
  ${fix?`<p class="soft">${st==='open'?'Hoje qualquer pessoa consegue ler e apagar o seu banco, então ainda não enviei nada.':'O banco recusou o acesso da sua conta.'} Copie as regras abaixo e cole no <a href="https://console.firebase.google.com/project/${FB.projectId}/firestore/rules" target="_blank" rel="noopener">painel do Firebase</a>, trocando tudo o que estiver lá. Depois toque em Publicar e volte aqui.</p><pre>${esc(rules(u.uid))}</pre><div class="btns"><button class="pri" data-a="copyR">Copiar regras</button><button data-a="recheck">Já publiquei, verificar</button></div>`:u?'':'<p class="soft">Entre com o Google para ter os mesmos dados no celular e no computador. Sem login, tudo fica só neste aparelho.</p>'}
  <div class="btns">${u?'<button data-a="logout">Sair da conta</button>':'<button class="pri" data-a="login">Entrar com Google</button>'}</div></div>`}
