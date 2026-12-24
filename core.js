'use strict';
// ---- utilidades
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const DN=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'],DL=['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'];
const MN=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const uid=()=>Math.random().toString(36).slice(2,10),clone=o=>JSON.parse(JSON.stringify(o));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const addD=(d,n)=>{d=new Date(d);d.setDate(d.getDate()+n);return d};
const addI=(s,n)=>iso(addD(pd(s),n));
const dow=d=>(d.getDay()+6)%7;
const monday=d=>{d=new Date(d);d.setHours(12,0,0,0);return addD(d,-dow(d))};
const today=()=>iso(new Date());
const fmt=d=>d.getDate()+'/'+(d.getMonth()+1);
const num=v=>parseFloat(String(v).replace(/\s/g,'').replace(',','.'));
const int=v=>Math.round(num(v))||0;
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
const lines=v=>v.split('\n').map(x=>x.trim()).filter(Boolean);

// ---- estado
const KEY='treino-hibrido';
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
S=S||{};
function norm(){S.log??={};S.led??={};S.peso??={};S.fc??=197;S.ladders??={};S.steps??={};S.fwd??=true;S.events??=[];normGame();normPages()}
const U={tab:'hoje',sub:'semana',hsub:'perfil',date:today(),cm:today().slice(0,7),wk:0,day:0,open:null,edit:false,page:null,q:''};
let saveT=null;
function save(){clearTimeout(saveT);saveT=null;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Não consegui salvar: memória cheia. Faça um backup.','bad')}cloudSoon()}
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(save,400)}
addEventListener('pagehide',()=>{if(saveT)save()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveT)save()});

function toast(t,k='ok'){const e=document.createElement('div');e.className='toast t-'+k;e.setAttribute('role','status');e.textContent=t;
  const box=document.querySelector('dialog[open]')||document.body;$$('.toast').forEach(x=>x.remove());box.append(e);setTimeout(()=>e.remove(),2800)}

// ---- navegação
const TABS=[['hoje','Hoje','<path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.500-7-4.500-7-9V7z"/><path d="M9 12l2 2 4-4"/>'],['cal','Agenda','<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>'],['treino','Treino','<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>'],['pag','Páginas','<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'],['heroi','Herói','<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>']];
const snap=()=>({tab:U.tab,sub:U.sub,hsub:U.hsub,page:U.page});
function go(p){Object.assign(U,p);U.edit=false;history.pushState({u:snap()},'');render();scrollTo(0,0)}
addEventListener('popstate',e=>{if(e.state?.u){Object.assign(U,e.state.u);render()}});
const VIEWS={hoje:()=>vHoje(),cal:()=>vCal(),treino:()=>vTreino(),pag:()=>vPag(),heroi:()=>vHeroi()};
function head(){const h=hero(),r=h.rank;
  $('#head').innerHTML=`<button class="logo" data-a="tab" data-v="hoje">Próximo <em>Nível</em></button><div class="hr"><span class="chip xp">${fmtXP(h.xp)} XP</span><button class="chip coin" data-a="hsub" data-v="loja">${h.coins.toLocaleString('pt-BR')} ⬡</button><button class="hrank" data-a="hsub" data-v="ranks" style="--c:${r.color}" aria-label="Rank ${r.id}">${r.id}</button><button id="dot" class="d-${cloud.st}" data-a="hsub" data-v="ajustes" aria-label="Sincronização: ${esc(cloud.msg)}"><i></i></button></div>`;
  $('#nav').innerHTML=TABS.map(t=>`<button data-a="tab" data-v="${t[0]}"${U.tab===t[0]?' class="on" aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${t[2]}</svg>${t[1]}</button>`).join('')}
function render(){head();$('#bar').hidden=true;$('#slash').hidden=true;document.body.classList.remove('writing');const m=$('#main');m.className='v-'+U.tab;m.innerHTML=VIEWS[U.tab]();if(U.tab==='pag')afterPage()}
const subs=(act,cur,list)=>`<div class="subs">${list.map(l=>`<button data-a="${act}" data-v="${l[0]}"${cur===l[0]?' class="on"':''}>${l[1]}</button>`).join('')}</div>`;

// ---- folha de edição
function F(k,label,type,value,more){return{k,label,type,value,...more}}
const segRow=g=>`<div class="segrow"><label><span>Vezes</span><input inputmode="numeric" value="${g[0]}"></label><label><span>Ligado (s)</span><input inputmode="numeric" value="${g[1]}"></label><label><span>Pausa (s)</span><input inputmode="numeric" value="${g[2]}"></label><button type="button" data-x="rm" aria-label="Remover trecho">✕</button></div>`;
const optRow=o=>`<div class="optrow" data-id="${esc(o.id)}"><input aria-label="Opção" value="${esc(o.n)}"><button type="button" data-x="up" aria-label="Subir">↑</button><button type="button" data-x="rm" aria-label="Remover opção">✕</button></div>`;
function field(f){const v=esc(f.value??'');
  if(f.type==='hint')return `<p class="hint">${f.label}</p>`;
  if(f.type==='area')return `<label>${f.label}<textarea name="${f.k}">${v}</textarea></label>`;
  if(f.type==='sel')return `<label>${f.label}<select name="${f.k}">${f.opts.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(f.value)?' selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;
  if(f.type==='check')return `<label class="ck"><input type="checkbox" name="${f.k}"${f.value?' checked':''}>${f.label}</label>`;
  if(f.type==='dows')return `<fieldset data-dows="${f.k}"><legend>${f.label}</legend><div class="dows">${DN.map((n,i)=>`<label><input type="checkbox" value="${i}"${f.value.includes(i)?' checked':''}><span>${n}</span></label>`).join('')}</div></fieldset>`;
  if(f.type==='segs')return `<div data-rows="segs"><p class="hint">${f.label}</p><div class="rows">${f.value.map(segRow).join('')}</div><button type="button" class="pill" data-x="addseg">+ Trecho</button></div>`;
  if(f.type==='opts')return `<div data-rows="opts"><p class="hint">${f.label}</p><div class="rows">${f.value.map(optRow).join('')}</div><button type="button" class="pill" data-x="addopt">+ Opção</button></div>`;
  return `<label>${f.label}<input name="${f.k}" value="${v}" autocomplete="off" ${{num:'inputmode="decimal"',date:'type="date"',time:'type="time"'}[f.type]||''}></label>`}
let sheetO=null;
// onDel: mostra o botão Apagar; onSave devolve false para manter a folha aberta
function sheet(title,fields,onSave,onDel){const d=$('#sheet'),f=d.firstElementChild;sheetO={fields,onSave,onDel};
  f.innerHTML=`<h3>${esc(title)}</h3>`+fields.map(field).join('')+`<div class="sbtn">${onDel?'<button type="button" class="danger" data-x="del">Apagar</button>':''}<button type="button" data-x="cancel">Cancelar</button><button type="submit" class="pri">Salvar</button></div>`;
  if(!d.open)d.showModal();f.scrollTop=0;if(matchMedia('(pointer:coarse)').matches)document.activeElement?.blur()}
function closeSheet(){sheetO=null;$('#sheet').close()}
$('#sheet').addEventListener('submit',e=>{e.preventDefault();if(!sheetO)return;const f=e.target,v={},o=sheetO;
  for(const fd of o.fields){if(fd.type==='hint')continue;
    if(fd.type==='segs')v[fd.k]=[...f.querySelectorAll('.segrow')].map(r=>[...r.querySelectorAll('input')].map(i=>Math.max(0,int(i.value)))).filter(g=>g[0]>0&&g[1]>0);
    else if(fd.type==='opts')v[fd.k]=[...f.querySelectorAll('.optrow')].map(r=>({id:r.dataset.id,n:r.querySelector('input').value.trim()})).filter(x=>x.n);
    else if(fd.type==='dows')v[fd.k]=[...f.querySelectorAll(`[data-dows="${fd.k}"] input:checked`)].map(i=>+i.value);
    else{const el=f.elements[fd.k];v[fd.k]=fd.type==='check'?el.checked:el.value.trim()}}
  if(o.onSave(v)===false)return;if(sheetO===o)closeSheet();save();render()});
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')return closeSheet();const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,row=b.closest('.segrow,.optrow');
  if(x==='cancel')closeSheet();
  if(x==='del'){const o=sheetO;if(o.onDel()===false)return;if(sheetO===o)closeSheet();save();render()}
  if(x==='addseg')b.previousElementSibling.insertAdjacentHTML('beforeend',segRow([1,60,60]));
  if(x==='addopt'){b.previousElementSibling.insertAdjacentHTML('beforeend',optRow({id:uid(),n:''}));b.previousElementSibling.lastElementChild.querySelector('input').focus()}
  if(x==='rm')row.remove();if(x==='up'&&row.previousElementSibling)row.previousElementSibling.before(row)});

// ---- eventos: A = toques, C = campos alterados. Devolver false evita redesenhar.
const A={},C={};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const f=A[el.dataset.a];if(f&&f(el.dataset.v,el.dataset,el)!==false)render()});
document.addEventListener('change',e=>{const f=C[e.target.dataset?.c];if(f&&f(e.target.value,e.target.dataset,e.target)!==false)render()});
A.tab=v=>{if(v==='hoje'){U.date=today()}if(v==='pag')U.page=null;if(v==='treino'&&S.plan)goToday();go({tab:v});return false};
A.hsub=v=>{go({tab:'heroi',hsub:v});return false};

// ---- arquivos
async function share(obj,name){const blob=new Blob([JSON.stringify(obj)],{type:'application/json'}),file=new File([blob],name,{type:'application/json'});
  if(matchMedia('(pointer:coarse)').matches)try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:name});return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
$('#file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let d;try{d=JSON.parse(await f.text())}catch(x){toast('Arquivo inválido','bad');return}
  if(d.type==='treino-hibrido-backup'&&d.data){if(!confirm('Restaurar o backup? O que está no app agora será substituído.'))return;S=d.data;norm();backfill()}
  else if(d.type==='treino-hibrido-plano'&&d.plan?.weeks?.length){if(S.plan&&!confirm('Trocar o plano? O que você marcou continua salvo.'))return;S.plan=d.plan;S.ladders=d.ladders||{};S.steps=d.steps||{};goToday()}
  else{toast('Esse arquivo não é um plano nem um backup do app','bad');return}
  save();render();toast('Pronto!')});
A.pick=()=>{$('#file').click();return false};
A.expAll=()=>{share({type:'treino-hibrido-backup',v:2,date:today(),data:S},'backup-proximo-nivel-'+today()+'.json');return false};
A.reset=()=>{if(cloud.user){toast('Saia da conta antes, para não apagar também na nuvem','bad');return false}if(!confirm('Apagar tudo deste aparelho: plano, marcações, páginas e jogo? Faça um backup antes.'))return false;clearTimeout(saveT);localStorage.removeItem(KEY);localStorage.removeItem('pn-sync');location.reload();return false};

function boot(){norm();if(S.plan){goToday();backfill()}
  const h=location.hash.slice(1);if(TABS.some(t=>t[0]===h))U.tab=h;
  history.replaceState({u:snap()},'',location.pathname);
  if(!S.game.imported&&oldLocal())importOld(oldLocal(),true);
  save();render();cloudBoot();navigator.storage?.persist?.();
  if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
  let last=today();setInterval(()=>{if(today()!==last){if(U.date===last)U.date=today();last=today();if(!document.activeElement?.matches('input,textarea,select')&&!$('dialog[open]'))render()}},30000);
  stars()}
function stars(){const cv=$('#bg'),x=cv.getContext('2d');if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;let w,h;const rs=()=>{w=cv.width=innerWidth;h=cv.height=innerHeight};rs();addEventListener('resize',rs);
  const P=Array.from({length:36},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.4+.4,v:Math.random()*.15+.04,a:Math.random()*.5+.1,c:Math.random()>.6?'#3d8fff':'#2a4a7a'}));
  setInterval(()=>{if(document.hidden||$('dialog[open]'))return;x.clearRect(0,0,w,h);for(const p of P){p.y-=p.v*2;if(p.y<0){p.y=h;p.x=Math.random()*w}x.globalAlpha=p.a;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}},66)}
