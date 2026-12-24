'use strict';
const BT={p:'Texto',h1:'Título grande',h2:'Título médio',h3:'Título pequeno',ul:'Lista',ol:'Lista numerada',todo:'Caixa de marcar',tog:'Lista que abre',quote:'Citação',call:'Destaque',code:'Código',div:'Linha divisória'};
const CT={text:'Texto',num:'Número',date:'Data',sel:'Seleção',check:'Caixa de marcar',url:'Link'};
const OC=['#8aa4c6','#5b9fff','#3dffb0','#e8c55a','#ff9a55','#b592ff','#ff7d92'];
const EM=['📄','📝','📚','📌','✅','🎯','💡','🧠','🏋️','🏃','🍎','💰','🎬','🎮','🎧','✈️','🏠','❤️','🔥','⭐'];
const bk=(t,x,m)=>({id:uid(),t,x:x||'',i:0,...m});
function normPages(){if(S.pages)return;const t=Date.now(),b=(id,ty,x,m)=>({id,t:ty,x,i:0,...m});S.pages={
  inicio:{id:'inicio',title:'Como usar as páginas',icon:'💡',parent:'',ts:t,blocks:[b('a1','p','Toque em qualquer linha para editar. Enter cria a próxima.'),b('a2','todo','Digite / no começo de uma linha para escolher o tipo'),b('a3','todo','Ou use atalhos: # título, - lista, [] caixa, > citação'),b('a4','todo','Coloque uma data na página para ela aparecer na agenda')]},
  tarefas:{id:'tarefas',title:'Tarefas',icon:'✅',parent:'',ts:t+1,kind:'db',view:'board',grp:'st',xp:'easy',cols:[{id:'st',n:'Situação',t:'sel',o:[{id:'o1',n:'A fazer'},{id:'o2',n:'Fazendo'},{id:'o3',n:'Feito'}]},{id:'dt',n:'Data',t:'date'}]}}}
const P=id=>S.pages[id],live=()=>Object.values(S.pages).filter(p=>!gone(p));
function gone(p){for(let i=0;p&&i<20;i++){if(p.del)return true;if(!p.parent)return false;p=P(p.parent);if(!p)return true}return false}
const kids=id=>live().filter(p=>(p.parent||'')===id).sort((a,b)=>(a.o??a.ts)-(b.o??b.ts));
const dbOf=p=>{const d=P(p?.parent);return d?.kind==='db'?d:null};
const pname=p=>p.title||'Sem título';
const picon=p=>p.icon||(p.kind==='db'?(p.view==='board'?'🗂️':'📊'):'📄');
// tarefa feita = última opção do quadro, ou a primeira caixa de marcar
const grpCol=d=>d.cols.find(c=>c.id===d.grp&&c.t==='sel')||d.cols.find(c=>c.t==='sel');
const doneCol=d=>d.cols.find(c=>c.t==='check')||grpCol(d);
function isDone(p){const d=dbOf(p);if(!d)return !!p.done;const c=doneCol(d),v=p.v?.[c?.id];return !c?false:c.t==='check'?!!v:!!v&&v===c.o?.[c.o.length-1]?.id}
function setDone(p,on){const d=dbOf(p);if(!d){p.done=on;return}const c=doneCol(d);if(!c)return;(p.v??={})[c.id]=c.t==='check'?on:(on?c.o[c.o.length-1]?.id:c.o[0]?.id)}
function syncRow(p){const d=dbOf(p),key='r_'+p.id,k=findKey(key),dn=isDone(p);if(!dn&&k)revoke(k,key);if(dn&&!k&&d?.xp){const f=diff(d.xp);grant(today(),key,{xp:f.xp,coins:f.coins,n:pname(p),i:'✅'})}}
const pdates=p=>{const d=dbOf(p);return[p.date,...(d?d.cols.filter(c=>c.t==='date').map(c=>p.v?.[c.id]):[])].filter(Boolean)};
const datedOn=k=>live().filter(p=>pdates(p).includes(k));
const canDone=p=>{const d=dbOf(p);return d&&doneCol(d)};
const tasksOn=k=>k===today()?live().filter(p=>pdates(p).includes(k)||(canDone(p)&&!isDone(p)&&pdates(p).some(x=>x<k))):datedOn(k);
const pgRow=(p,k)=>{const d=dbOf(p),ds=pdates(p),late=canDone(p)&&!isDone(p)&&ds.length&&ds.every(x=>x<k);return row({t:pname(p),m:[d?esc(pname(d)):'Página',late?'<u>atrasada desde '+fmt(pd(ds[0]))+'</u>':'',d?.xp&&canDone(p)?rw(diff(d.xp)):''].filter(Boolean).join(' · '),done:isDone(p),c:'var(--purple)',chk:canDone(p)?'pgDn':'',ico:esc(picon(p)),tap:'pg',id:p.id})};
A.pgDn=id=>{const p=P(id);setDone(p,!isDone(p));syncRow(p);save()};
A.pg=id=>{go({tab:'pag',page:id,q:''});return false};

// ---- lista de páginas
function vPag(){const p=U.page&&P(U.page);if(p&&!gone(p))return vPage(p);U.page=null;const q=U.q.trim().toLowerCase();
  return `<div class="sec"><h2>Páginas</h2><button class="pill on" data-a="pgNew">+ Nova</button></div><input class="srch" type="search" placeholder="Buscar em tudo" aria-label="Buscar em todas as páginas" value="${esc(U.q)}" id="srch"><div id="plist">${pList(q)}</div>`}
function pList(q){if(q){const r=live().filter(p=>(pname(p)+' '+(p.blocks||[]).map(b=>b.x).join(' ')+' '+Object.values(p.v||{}).join(' ')).toLowerCase().includes(q));return r.length?r.slice(0,50).map(p=>pLine(p,0)).join(''):'<p class="nil">Nada encontrado.</p>'}
  const tree=(id,l)=>kids(id).map(p=>pLine(p,l)+(p.kind==='db'||l>3?'':tree(p.id,l+1))).join('');const del=Object.values(S.pages).filter(p=>p.del);
  return (tree('',0)||'<p class="nil">Crie sua primeira página.</p>')+(del.length?`<details class="note"><summary>Lixeira (${del.length})</summary>${del.map(p=>`<div class="wrow"><div class="wt"><b>${esc(picon(p))} ${esc(pname(p))}</b></div><button class="ib" data-a="pgBack" data-v="${p.id}" aria-label="Restaurar">↩</button><button class="ib danger" data-a="pgKill" data-v="${p.id}" aria-label="Apagar de vez">✕</button></div>`).join('')}</details>`:'')}
const pLine=(p,l)=>`<div class="pl" style="--l:${l}"><button class="plb" data-a="pg" data-v="${p.id}"><span>${esc(picon(p))}</span><b>${esc(pname(p))}</b>${p.kind==='db'?`<small>${kids(p.id).length}</small>`:''}</button><button class="ib" data-a="pgSet" data-v="${p.id}" aria-label="Opções de ${esc(pname(p))}">⋯</button></div>`;
document.addEventListener('input',e=>{if(e.target.id==='srch'){U.q=e.target.value;$('#plist').innerHTML=pList(U.q.trim().toLowerCase())}});
function newPage(o){const p={id:uid(),title:'',icon:'',parent:'',ts:Date.now(),blocks:[bk('p')],...o};S.pages[p.id]=p;return p}
A.pgNew=(v,{k})=>{sheet('Nova página',[F('title','Nome','text',''),F('kind','Tipo','sel','p',{opts:[['p','Página com blocos'],['table','Tabela'],['board','Quadro de tarefas']]}),F('date','Data na agenda (opcional)','date',k||'')],o=>{const par=v&&P(v)?v:'';
    const p=newPage({title:o.title,parent:par,date:o.date});if(o.kind!=='p'){delete p.blocks;Object.assign(p,{kind:'db',view:o.kind,xp:o.kind==='board'?'easy':''});p.cols=o.kind==='board'?[{id:'st',n:'Situação',t:'sel',o:['A fazer','Fazendo','Feito'].map(n=>({id:uid(),n}))},{id:'dt',n:'Data',t:'date'}]:[{id:uid(),n:'Texto',t:'text'},{id:uid(),n:'Data',t:'date'}];p.grp=o.kind==='board'?'st':''}
    go({tab:'pag',page:p.id})});return false};
const under=(id,a)=>{for(let p=P(id),i=0;p&&i<20;i++){if(p.id===a)return true;p=P(p.parent)}return false};
A.pgSet=id=>{const p=P(id),d=dbOf(p),fs=[F('title','Nome','text',p.title),F('icon','Ícone (emoji)','text',p.icon),F('eh','Sugestões: '+EM.join(' '),'hint')];
  if(!d)fs.push(F('date','Data na agenda','date',p.date||''));
  if(p.kind==='db')fs.push(F('view','Mostrar como','sel',p.view,{opts:[['table','Tabela'],['board','Quadro']]}),F('grp','Colunas do quadro vêm de','sel',grpCol(p)?.id||'',{opts:[...p.cols.filter(c=>c.t==='sel').map(c=>[c.id,c.n]),...(p.cols.some(c=>c.t==='sel')?[]:[['','Criar uma coluna Situação']])]}),F('sort','Ordenar por','sel',p.sort||'',{opts:[['','Ordem de criação'],['title','Nome'],...p.cols.map(c=>[c.id,c.n])]}),F('desc','Ordem inversa','check',p.desc),F('xp','XP ao concluir um item','sel',p.xp||'',{opts:[['','Não dá XP'],...dOpts()]}));
  fs.push(F('parent','Fica dentro de','sel',p.parent||'',{opts:[['','Nenhuma (página principal)'],...live().filter(x=>!under(x.id,p.id)&&!dbOf(x)).map(x=>[x.id,pname(x)])]}),F('op','Também','sel','',{opts:[['','Nada'],['dup','Duplicar'],['up','Subir na lista'],['dn','Descer na lista']]}));
  sheet('Opções',fs,v=>{Object.assign(p,{title:v.title,icon:[...v.icon].slice(0,4).join('')});if(!d)p.date=v.date;
    if(p.kind==='db'){Object.assign(p,{view:v.view,grp:v.grp,sort:v.sort,desc:v.desc,xp:v.xp});if(v.view==='board'&&!grpCol(p)){const c={id:uid(),n:'Situação',t:'sel',o:['A fazer','Fazendo','Feito'].map(n=>({id:uid(),n}))};p.cols.push(c);p.grp=c.id}}
    if(v.parent!==(p.parent||'')){p.parent=v.parent;if(P(v.parent)?.kind==='db')p.v??={}}
    if(v.op==='dup')dupPage(p,p.parent,' (cópia)');if(v.op==='up'||v.op==='dn')shift(p,v.op==='up'?-1:1)},()=>{if(!confirm(`Mandar "${pname(p)}" para a lixeira?`))return false;p.del=Date.now();if(U.page&&under(U.page,p.id))U.page=P(p.parent)&&!gone(P(p.parent))?p.parent:null});return false};
function dupPage(p,par,suf){const ks=kids(p.id),n=clone(p);n.id=uid();n.parent=par;n.title=p.title+(suf||'');n.ts=Date.now();delete n.o;S.pages[n.id]=n;ks.forEach((c,i)=>{const m=dupPage(c,n.id);m.o=i+1});return n}
function shift(p,d){const L=kids(p.parent||''),i=L.indexOf(p),j=i+d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];L.forEach((x,n)=>x.o=n+1)}
A.pgBack=id=>{const p=P(id);delete p.del;if(p.parent&&!P(p.parent))p.parent='';save()};
A.pgKill=id=>{if(!confirm('Apagar de vez? Não dá para recuperar.'))return false;const all=Object.keys(S.pages).filter(x=>under(x,id));all.forEach(x=>delete S.pages[x]);save()};

// ---- página aberta
function vPage(p){const up=[];for(let q=P(p.parent),i=0;q&&i<10;i++){up.unshift(q);q=P(q.parent)}const d=dbOf(p);
  return `<div class="crumb"><button data-a="pgHome">Páginas</button>${up.map(q=>`<i>/</i><button data-a="pg" data-v="${q.id}">${esc(pname(q))}</button>`).join('')}</div>
  <div class="ph1"><button class="pic" data-a="pgSet" data-v="${p.id}" aria-label="Mudar ícone">${esc(picon(p))}</button><textarea id="ptitle" rows="1" placeholder="Sem título" aria-label="Título da página">${esc(p.title)}</textarea><button class="ib" data-a="pgSet" data-v="${p.id}" aria-label="Opções da página">⋯</button></div>
  ${d?`<div class="props">${d.cols.map(c=>`<label><span>${esc(c.n)}</span>${cell(p,c)}</label>`).join('')}</div>`:p.date?`<button class="pill" data-a="pgSet" data-v="${p.id}">📅 ${fmt(pd(p.date))}</button>`:''}
  ${p.kind==='db'?vDb(p):`<div id="bls">${blocks(p)}</div><button class="addl" data-a="blAdd">+ Escrever aqui</button><div class="subp">${kids(p.id).map(c=>pLine(c,0)).join('')}<button class="addl" data-a="pgNew" data-v="${p.id}">+ Subpágina, tabela ou quadro</button></div>`}`}
A.pgHome=()=>{go({page:null});return false};
function afterPage(){$$('#ptitle,.bl textarea').forEach(size)}
function size(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}
const inl=x=>esc(x).replace(/&#96;|`/g,'`').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/(^|\s)_([^_]+)_(?=\s|$|[.,;!?])/g,'$1<em>$2</em>').replace(/https?:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
const rich=b=>b.t!=='code'&&/\*\*[^*]+\*\*|`[^`]+`|(^|\s)_[^_]+_|https?:\/\/\S/.test(b.x);
function blocks(p){let h='',n={},hide=-1;for(const b of p.blocks){if(hide>=0){if(b.i>hide)continue;hide=-1}
    n[b.i]=b.t==='ol'?(n[b.i]||0)+1:0;for(const k in n)if(+k>b.i)n[k]=0;if(b.t==='tog'&&!b.open)hide=b.i;h+=vBl(b,n[b.i])}return h}
function vBl(b,n){const lead={ul:'<span class="ld">•</span>',ol:`<span class="ld">${n}.</span>`,todo:`<button class="ld ckb" data-a="blCk" data-v="${b.id}" role="checkbox" aria-checked="${!!b.d}" aria-label="Marcar">${b.d?'✓':''}</button>`,tog:`<button class="ld tg${b.open?' op':''}" data-a="blTg" data-v="${b.id}" aria-expanded="${!!b.open}" aria-label="Abrir ou fechar">▸</button>`,call:'<span class="ld">💡</span>'}[b.t]||'';
  const body=b.t==='div'?`<hr tabindex="0" data-hr>`:rich(b)&&U.ed!==b.id?`<div class="rt" data-rt>${inl(b.x)}</div>`:`<textarea rows="1" aria-label="${BT[b.t]}" placeholder="${b.t==='p'?'':BT[b.t]}">${esc(b.x)}</textarea>`;
  return `<div class="bl t-${b.t}${b.d?' dn':''}" data-id="${b.id}" style="--i:${b.i}">${lead}${body}<button class="hd" data-a="blMenu" data-v="${b.id}" aria-label="Opções do bloco">⋮</button></div>`}
const cur=()=>P(U.page),bi=id=>cur().blocks.findIndex(b=>b.id===id);
function redraw(id,pos){U.ed=id||null;$('#bls').innerHTML=blocks(cur());$$('.bl textarea').forEach(size);if(id){const t=$(`.bl[data-id="${id}"] textarea`);if(t){t.focus();pos??=t.value.length;t.setSelectionRange(pos,pos)}else{const o=$(`.bl[data-id="${id}"] hr`);o?.focus()}}saveSoon()}
const MD=[[/^###\s/,'h3'],[/^##\s/,'h2'],[/^#\s/,'h1'],[/^\[x\]\s/i,'todo',1],[/^(- )?\[ ?\]\s/,'todo'],[/^[-*]\s/,'ul'],[/^1[.)]\s/,'ol'],[/^>\s/,'quote'],[/^```/,'code']];
function md(b,s){if(b.t!=='p')return 0;for(const[r,t,d]of MD){const m=s.match(r);if(m){b.t=t;if(d)b.d=true;b.x=s.slice(m[0].length);return m[0].length}}if(/^---+$/.test(s)){b.t='div';b.x='';return -1}return 0}
const LIST=['ul','ol','todo','tog','call','quote'];
document.addEventListener('input',e=>{const t=e.target;if(t.id==='ptitle'){if(t.value.includes('\n')){t.value=t.value.replace(/\n/g,'');if(cur().blocks){if(!cur().blocks.length)cur().blocks.push(bk('p'));redraw(cur().blocks[0].id,0)}}cur().title=t.value;size(t);saveSoon();return}
  const el=t.closest?.('.bl');if(!el||!cur())return;const bs=cur().blocks,i=bi(el.dataset.id),b=bs[i];if(!b)return;let v=t.value;
  if(v.includes('\n')&&b.t!=='code'){$('#slash').hidden=true;const pos=t.selectionStart,pt=v.split('\n');
    if(b.t!=='p'&&v==='\n'){b.t='p';b.x='';redraw(b.id,0);return}
    b.x=pt[0];const nt=['ul','ol','todo'].includes(b.t)?b.t:'p',ni=b.t==='tog'&&b.open?b.i+1:b.i,add=pt.slice(1).map(x=>{const n=bk(nt,x,{i:ni});if(pt.length>2||nt==='p'){const w=n.t;if(w!=='p'){n.t='p';if(!md(n,x)){n.t=w}}else md(n,x)}return n});
    let at=i+1;if(b.t==='tog'&&!b.open)while(bs[at]&&bs[at].i>b.i)at++;bs.splice(at,0,...add);const l=add[add.length-1];redraw(l.id,add.length===1?0:l.x.length);return}
  b.x=v;const c=md(b,v);if(c===-1){const n=bk('p','',{i:b.i});bs.splice(i+1,0,n);redraw(n.id,0);return}if(c){redraw(b.id,Math.max(0,t.selectionStart-c));return}
  size(t);slash(b,el);saveSoon()});
function slash(b,el){const s=$('#slash');if(!/^\/[\p{L} ]*$/u.test(b.x)||b.t==='code'){s.hidden=true;return}const nz=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),q=nz(b.x.slice(1)),L=Object.entries(BT).filter(([,n])=>nz(n).includes(q));if(!L.length){s.hidden=true;return}
  s.innerHTML=L.map(([k,n])=>`<button data-a="slT" data-v="${k}" data-b="${b.id}">${n}</button>`).join('');s.hidden=false;const r=el.getBoundingClientRect(),h=s.offsetHeight;s.style.left=clamp(r.left+24,8,Math.max(8,innerWidth-s.offsetWidth-8))+'px';s.style.top=(r.bottom+h>innerHeight-60?Math.max(8,r.top-h-4):r.bottom+4)+'px'}
function setT(b,t){b.t=t;if(t==='div')b.x='';if(t==='tog')b.open=true}
A.slT=(t,{b:id})=>{const bs=cur().blocks,i=bi(id),b=bs[i];b.x='';setT(b,t);$('#slash').hidden=true;if(t==='div'){const n=bk('p');bs.splice(i+1,0,n);redraw(n.id)}else redraw(id);return false};
function back(b,i){const bs=cur().blocks;if(b.t!=='p')b.t='p';else if(b.i>0)b.i--;else{const q=bs[i-1];if(!q){if(!b.x&&bs.length>1){bs.splice(i,1);redraw(bs[0].id,0)}return}if(q.t==='div'){bs.splice(i-1,1);redraw(b.id,0);return}const l=q.x.length;q.x+=b.x;bs.splice(i,1);redraw(q.id,l);return}redraw(b.id,0)}
document.addEventListener('keydown',e=>{const el=e.target.closest?.('.bl');if(!el||!cur()?.blocks)return;const t=e.target,i=bi(el.dataset.id),b=cur().blocks[i];if(!b)return;
  if(t.matches('hr')){if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();cur().blocks.splice(i,1);redraw(cur().blocks[Math.max(0,i-1)]?.id)}return}if(!t.matches('textarea'))return;
  const z=t.selectionStart===0&&t.selectionEnd===0;
  if(e.key==='Backspace'&&z){e.preventDefault();back(b,i)}
  else if(e.key==='Tab'){e.preventDefault();ind(b,e.shiftKey?-1:1);redraw(b.id,t.selectionStart)}
  else if(e.key==='Enter'&&!$('#slash').hidden){e.preventDefault();$('#slash button').click()}
  else if(e.key==='Escape')$('#slash').hidden=true;
  else if((e.key==='ArrowUp'&&z)||(e.key==='ArrowDown'&&t.selectionStart===t.value.length)){const L=$$('.bl'),n=L[L.indexOf(el)+(e.key==='ArrowUp'?-1:1)];if(n){e.preventDefault();n.querySelector('hr')?n.querySelector('hr').focus():redraw(n.dataset.id,e.key==='ArrowUp'?undefined:0)}}});
// teclado do Android não informa a tecla apagar no keydown
document.addEventListener('beforeinput',e=>{const el=e.target.closest?.('.bl');if(!el||e.inputType!=='deleteContentBackward'||e.target.selectionStart||e.target.selectionEnd)return;e.preventDefault();const i=bi(el.dataset.id);if(i>=0)back(cur().blocks[i],i)});
const ind=(b,d)=>{const i=bi(b.id),q=cur().blocks[i-1];b.i=clamp(b.i+d,0,q?Math.min(5,q.i+1):0)};
document.addEventListener('focusin',e=>{const el=e.target.closest?.('.bl');if(!el||!e.target.matches('textarea,hr'))return;U.ed=el.dataset.id;const b=cur().blocks[bi(U.ed)];if(!b)return;document.body.classList.add('writing');const B=$('#bar');B.hidden=false;
  B.innerHTML=`<select data-c="blT" aria-label="Tipo do bloco">${Object.entries(BT).map(([k,n])=>`<option value="${k}"${k===b.t?' selected':''}>${n}</option>`).join('')}</select><button data-a="blOp" data-v="todo" aria-label="Caixa de marcar">☑</button><button data-a="blOp" data-v="ul" aria-label="Lista">•</button><button data-a="blOp" data-v="b" aria-label="Negrito"><b>B</b></button><button data-a="blOp" data-v="out" aria-label="Diminuir recuo">⇤</button><button data-a="blOp" data-v="in" aria-label="Aumentar recuo">⇥</button><button data-a="blOp" data-v="up" aria-label="Mover para cima">↑</button><button data-a="blOp" data-v="dn" aria-label="Mover para baixo">↓</button><button data-a="blOp" data-v="del" class="danger" aria-label="Apagar bloco">✕</button>`});
$('#bar').addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});$('#slash').addEventListener('pointerdown',e=>e.preventDefault());
document.addEventListener('focusout',()=>setTimeout(()=>{const a=document.activeElement;if(a?.closest?.('.bl,#bar,#slash'))return;if($('#bar').hidden)return;$('#bar').hidden=true;$('#slash').hidden=true;document.body.classList.remove('writing');if(U.ed&&$('#bls')&&cur()?.blocks){U.ed=null;$('#bls').innerHTML=blocks(cur());$$('.bl textarea').forEach(size)}},120));
document.addEventListener('click',e=>{const r=e.target.closest('[data-rt]');if(r&&!e.target.closest('a'))redraw(r.parentElement.dataset.id)});
// o bloco e tudo que está recuado embaixo dele andam juntos
const span=i=>{const bs=cur().blocks;let n=1;while(bs[i+n]&&bs[i+n].i>bs[i].i)n++;return n};
function mvBl(i,d){const bs=cur().blocks,n=span(i);if(d<0){let j=i-1;if(j<0)return;while(j>0&&bs[j].i>bs[i].i)j--;const g=bs.splice(i,n);bs.splice(j,0,...g)}else{if(!bs[i+n])return;const m=span(i+n),g=bs.splice(i,n);bs.splice(i+m,0,...g)}bs.forEach((b,k)=>b.i=Math.min(b.i,k?bs[k-1].i+1:0))}
A.blOp=op=>{const bs=cur().blocks,i=bi(U.ed),b=bs[i];if(!b)return false;const t=$(`.bl[data-id="${b.id}"] textarea`);let pos=t?.selectionStart;
  if(op==='b'&&t){const a=t.selectionStart,z=t.selectionEnd;b.x=b.x.slice(0,a)+'**'+b.x.slice(a,z)+'**'+b.x.slice(z);pos=z+(a===z?2:4)}
  if(op==='todo'||op==='ul')setT(b,b.t===op?'p':op);if(op==='in')ind(b,1);if(op==='out')ind(b,-1);if(op==='up')mvBl(i,-1);if(op==='dn')mvBl(i,1);
  if(op==='del'){bs.splice(i,1);redraw(bs[Math.max(0,i-1)]?.id);if(!bs.length)render();return false}redraw(b.id,pos);return false};
C.blT=v=>{const b=cur().blocks[bi(U.ed)];if(b){setT(b,v);redraw(b.id)}return false};
A.blAdd=()=>{const bs=cur().blocks,l=bs[bs.length-1];if(l&&l.t==='p'&&!l.x){l.i=0;redraw(l.id)}else{const n=bk('p');bs.push(n);redraw(n.id)}return false};
A.blCk=id=>{const b=cur().blocks[bi(id)];b.d=!b.d;save()};A.blTg=id=>{const b=cur().blocks[bi(id)];b.open=!b.open;save()};
A.blMenu=id=>{const p=cur(),i=bi(id),b=p.blocks[i];U.ed=null;sheet('Bloco',[F('t','Tipo','sel',b.t,{opts:Object.entries(BT)}),F('x','Texto','area',b.x),F('op','Também','sel','',{opts:[['','Nada'],['up','Mover para cima'],['dn','Mover para baixo'],['dup','Duplicar'],['pg','Transformar em subpágina']]})],v=>{b.x=b.t==='code'||v.t==='code'?v.x:v.x.replace(/\n+/g,' ');if(v.t!==b.t)setT(b,v.t);
    if(v.op==='up')mvBl(i,-1);if(v.op==='dn')mvBl(i,1);if(v.op==='dup'){const n=span(i);p.blocks.splice(i+n,0,...p.blocks.slice(i,i+n).map(x=>({...x,id:uid()})))}
    if(v.op==='pg'){const g=p.blocks.splice(i,span(i));newPage({title:b.x,parent:p.id,blocks:g.slice(1).map(x=>({...x,i:x.i-b.i-1})).concat(g.length>1?[]:[bk('p')])})}},()=>{p.blocks.splice(i,1)});return false};

// ---- tabelas e quadros
const optv=(c,v)=>{const i=(c.o||[]).findIndex(o=>o.id===v);return i<0?null:{...c.o[i],c:OC[i%OC.length]}};
function cell(p,c){const v=p.v?.[c.id],a=`data-c="cell" data-p="${p.id}" data-v="${c.id}" aria-label="${esc(c.n)}"`;
  if(c.t==='check')return `<input type="checkbox" ${a}${v?' checked':''}>`;
  if(c.t==='sel'){const o=optv(c,v);return `<select ${a} style="--c:${o?o.c:'transparent'}"><option value="">—</option>${(c.o||[]).map(x=>`<option value="${esc(x.id)}"${x.id===v?' selected':''}>${esc(x.n)}</option>`).join('')}</select>`}
  const inp=`<input ${a} value="${esc(v??'')}" ${{num:'inputmode="decimal" class="n"',date:'type="date"',url:'inputmode="url"'}[c.t]||''}>`;return c.t==='url'&&/^https?:\/\//.test(v||'')?`<span class="lk">${inp}<a href="${esc(v)}" target="_blank" rel="noopener" aria-label="Abrir link">↗</a></span>`:inp}
function rows(d){const L=kids(d.id);if(!d.sort)return L;const c=d.cols.find(x=>x.id===d.sort),val=p=>{if(!c)return pname(p).toLowerCase();const v=p.v?.[c.id];return c.t==='num'?(num(v)||0):c.t==='sel'?(c.o||[]).findIndex(o=>o.id===v):c.t==='check'?+!!v:c.t==='date'?(v||'9999'):String(v||'').toLowerCase()};
  return L.sort((a,b)=>{const x=val(a),y=val(b);return (x<y?-1:x>y?1:0)*(d.desc?-1:1)})}
function vDb(d){const f=U.flt||'',can=doneCol(d),L=rows(d).filter(p=>!f||!can||(f==='d')===isDone(p));
  let h=`<div class="dbt"><button class="pill${d.view==='table'?' on':''}" data-a="dbV" data-v="table">Tabela</button><button class="pill${d.view==='board'?' on':''}" data-a="dbV" data-v="board">Quadro</button>${can?`<select data-c="flt" aria-label="Filtrar"><option value="">Tudo</option><option value="a"${f==='a'?' selected':''}>Abertas</option><option value="d"${f==='d'?' selected':''}>Feitas</option></select>`:''}</div>`;
  if(d.view==='board'&&grpCol(d)){const c=grpCol(d),G=[...(c.o||[]).map((o,i)=>({...o,c:OC[i%OC.length]})),{id:'',n:'Sem '+c.n.toLowerCase(),c:'#6a85a8'}],by=o=>L.filter(p=>(optv(c,p.v?.[c.id])?.id||'')===o.id);
    return h+`<div class="board">${G.map((o,gi)=>{const R=by(o);if(!o.id&&!R.length)return '';return `<div class="bc" data-drop="${o.id}" style="--c:${o.c}"><h4>${esc(o.n)} <small>${R.length}</small></h4>${R.map(p=>`<div class="bk" draggable="true" data-pid="${p.id}"><button class="bkt" data-a="pg" data-v="${p.id}"><b>${esc(pname(p))}</b>${d.cols.filter(x=>x!==c&&p.v?.[x.id]).map(x=>`<small>${esc(x.n)}: ${esc(shown(x,p.v[x.id]))}</small>`).join('')}</button><span>${gi>0?`<button data-a="bkM" data-v="${G[gi-1].id}" data-p="${p.id}" aria-label="Mover para ${esc(G[gi-1].n)}">‹</button>`:''}${gi<G.length-2?`<button data-a="bkM" data-v="${G[gi+1].id}" data-p="${p.id}" aria-label="Mover para ${esc(G[gi+1].n)}">›</button>`:''}</span></div>`).join('')}<button class="addl" data-a="rowNew" data-v="${o.id}">+ Novo</button></div>`}).join('')}<button class="bc addc" data-a="colEd" data-v="${c.id}">Editar colunas</button></div>`}
  return h+`<div class="tw"><table class="db"><thead><tr><th>Nome</th>${d.cols.map(c=>`<th><button data-a="colEd" data-v="${c.id}">${esc(c.n)} ✎</button></th>`).join('')}<th><button data-a="colEd" data-v="" aria-label="Nova coluna">+ Coluna</button></th></tr></thead><tbody>${L.map(p=>`<tr><td><span class="nm"><input data-c="rowT" data-p="${p.id}" value="${esc(p.title)}" placeholder="Sem título" aria-label="Nome"><button data-a="pg" data-v="${p.id}" aria-label="Abrir ${esc(pname(p))}">↗</button></span></td>${d.cols.map(c=>`<td>${cell(p,c)}</td>`).join('')}<td><button class="danger" data-a="rowX" data-v="${p.id}" aria-label="Apagar ${esc(pname(p))}">✕</button></td></tr>`).join('')}</tbody></table></div><button class="addl" data-a="rowNew" data-v="">+ Nova linha</button>`}
const shown=(c,v)=>c.t==='sel'?optv(c,v)?.n||'':c.t==='date'?fmt(pd(v)):c.t==='check'?'sim':v;
A.dbV=v=>{const d=cur();if(v==='board'&&!grpCol(d)){const c={id:uid(),n:'Situação',t:'sel',o:['A fazer','Fazendo','Feito'].map(n=>({id:uid(),n}))};d.cols.push(c);d.grp=c.id}d.view=v;save()};
C.flt=v=>{U.flt=v};
C.cell=(v,d,el)=>{const p=P(d.p),db=dbOf(p),c=db.cols.find(x=>x.id===d.v);(p.v??={})[c.id]=c.t==='check'?el.checked:v.trim();syncRow(p);save();if(c.t==='text'||c.t==='num'){return false}};
C.rowT=(v,d)=>{P(d.p).title=v.trim();save();return false};
A.rowNew=v=>{const d=cur(),c=grpCol(d);const p=newPage({parent:d.id,v:{}});if(v&&c)p.v[c.id]=v;if(d.view==='board'){sheet('Novo item',[F('title','Nome','text',''),...d.cols.filter(x=>x.t==='date').map(x=>F('d_'+x.id,x.n,'date',''))],o=>{p.title=o.title;for(const k in o)if(k.startsWith('d_')&&o[k])p.v[k.slice(2)]=o[k];S.pages[p.id]=p;syncRow(p)});delete S.pages[p.id];return false}
  save();render();$(`[data-c="rowT"][data-p="${p.id}"]`)?.focus();return false};
A.rowX=id=>{const p=P(id);p.del=Date.now();save();toast('Foi para a lixeira')};
function bkMove(pid,to){const d=cur(),p=P(pid),c=grpCol(d);(p.v??={})[c.id]=to;syncRow(p);save()}
A.bkM=(v,{p})=>bkMove(p,v);
document.addEventListener('dragstart',e=>{const k=e.target.closest?.('.bk');if(k)e.dataTransfer.setData('text/x-pn',k.dataset.pid)});
document.addEventListener('dragover',e=>{if(e.target.closest?.('[data-drop]')&&e.dataTransfer.types.includes('text/x-pn'))e.preventDefault()});
document.addEventListener('drop',e=>{const c=e.target.closest?.('[data-drop]'),id=e.dataTransfer?.getData('text/x-pn');if(c&&P(id)){e.preventDefault();bkMove(id,c.dataset.drop);render()}});
A.colEd=id=>{const d=cur(),c=d.cols.find(x=>x.id===id);sheet(c?'Editar coluna':'Nova coluna',[F('n','Nome','text',c?.n),F('t','Tipo','sel',c?.t||'text',{opts:Object.entries(CT)}),F('o','Opções, para o tipo Seleção. A última conta como "feito".','opts',c?.o||[]),...(c?[F('mv','Posição','sel','',{opts:[['','Manter'],['-1','Mover para a esquerda'],['1','Mover para a direita']]})]:[])],v=>{if(!v.n){toast('Dê um nome à coluna','bad');return false}
    const o={n:v.n,t:v.t,o:v.t==='sel'?v.o:undefined};if(!c){d.cols.push({id:uid(),...o});return}Object.assign(c,o);if(v.mv){const i=d.cols.indexOf(c),j=i+ +v.mv;if(d.cols[j])[d.cols[i],d.cols[j]]=[d.cols[j],d.cols[i]]}},c?()=>{if(!confirm(`Apagar a coluna "${c.n}" e o que está nela?`))return false;d.cols=d.cols.filter(x=>x!==c);kids(d.id).forEach(p=>{if(p.v)delete p.v[c.id]});if(d.view==='board'&&!grpCol(d))d.view='table'}:null);return false};
