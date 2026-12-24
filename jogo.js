'use strict';
// ---- ranks: XP mínimo de cada um dos 55 níveis
const TC={E:'#8aa4c6',D:'#3dffb0',C:'#5b9fff',B:'#b592ff',A:'#ff9a55',S:'#e8c55a'};
const RK=[['E','Iniciante Aprendiz Novato Estudante Guerreiro Lutador Veterano Especialista Expert Élite_E',[0,1e3,5e3,15e3,4e4,1e5,25e4,6e5,15e5,4e6]],
['D','Rastreador Explorador Buscador Investigador Descobridor Desbravador Pioneiro Vanguarda Sentinela Élite_D',[1e7,25e6,6e7,14e7,32e7,75e7,18e8,42e8,1e10,24e9]],
['C','Caçador Perseguidor Caçador_Hábil Predador Estrategista Comandante Capitão Major General Élite_C',[6e10,14e10,33e10,8e11,2e12,5e12,12e12,3e13,75e12,19e13]],
['B','Gladiador Campeão Herói Paladino Protetor Guardião Cruzado Arcanjo Serafim Élite_B',[5e14,12e14,3e15,8e15,2e16,5e16,13e16,34e16,9e17,24e17]],
['A','Mestre Arquimestre Lendário Mítico Imortal Semideus Titan Overlord Supremo Élite_A',[65e17,18e18,5e19,14e19,4e20,11e20,3e21,85e20,24e21,7e22]],
['S','Monarca Soberano Imperador Divino Monarca_das_Sombras',[2e23,6e23,2e24,7e24,25e24]]];
const BASE=RK.flatMap(([t,n,x])=>n.split(' ').map((m,i)=>({id:t+(i+1),tier:t,name:m.replace(/_/g,' '),color:TC[t],min:x[i]})));
const ranks=()=>BASE.map(r=>({...r,...S.game.ranks[r.id]}));
const DIFF0=[['easy','Fácil',615,59,'#3dffb0'],['normal','Normal',2715,255,'#5b9fff'],['hard','Difícil',9715,850,'#b592ff'],['extreme','Extrema',34000,2250,'#ff9a55'],['absurd','Absurda',68000,5500,'#e8c55a']];
const diffs=()=>DIFF0.map(d=>({id:d[0],label:d[1],xp:d[2],coins:d[3],color:d[4],...S.game.diffs[d[0]]}));
const diff=id=>diffs().find(d=>d.id===id)||diffs()[0];
const CATS=['Saúde','Estudo','Produtividade','Bem-estar','Outro'],SCATS=['Lazer','Comida','Compras','Experiência'];
const REP={d:'Diária',s:'Semanal',u:'Única'};
function normGame(){const g=S.game??={};g.name??='Caçador';g.baseXp??=0;g.baseCoins??=0;g.diffs??={};g.ranks??={};g.train={gym:'hard',run:'hard',hiit:'normal',...g.train};g.old??=[];
  g.missions??=[{id:'m1',title:'Ler 10 páginas de um livro',diff:'easy',rep:'d',dows:[],from:'2026-01-01',notes:''},{id:'m2',title:'Terminar o projeto da semana',diff:'hard',rep:'s',dows:[],from:'2026-01-01',notes:''}];
  g.good??=[['Beber água',100,'Saúde'],['Meditação',100,'Bem-estar'],['Leitura',150,'Estudo'],['Dormir 8h',120,'Saúde']].map((h,i)=>({id:'g'+i,name:h[0],xp:h[1],cat:h[2]}));
  g.bad??=[['Procrastinar',150,'Produtividade'],['Celular mais de 3h',100,'Bem-estar'],['Pular treino',200,'Saúde']].map((h,i)=>({id:'b'+i,name:h[0],xp:h[1],cat:h[2]}));
  g.shop??=[['Netflix 1 ep','🎬',300,'Lazer'],['Café especial','☕',150,'Comida'],['Jogo novo','🎮',2000,'Compras'],['Jantar fora','🍣',800,'Comida'],['Dia de folga','🏖️',5000,'Lazer'],['Comprar livro','📚',400,'Compras']].map((s,i)=>({id:'s'+i,name:s[0],icon:s[1],cost:s[2],cat:s[3]}))}
function fmtXP(n){const a=Math.abs(n);for(const[v,u]of[[1e24,'Sp'],[1e21,'Sx'],[1e18,'Qi'],[1e15,'Qa'],[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']])if(a>=v)return (n/v).toFixed(1).replace('.0','').replace('.',',')+u;return String(Math.round(n))}

// XP e moedas são a soma dos registros de cada dia: desfazer algo sempre devolve o valor exato
function hero(){let xp=S.game.baseXp,coins=S.game.baseCoins;for(const d of Object.values(S.led))for(const e of Object.values(d)){xp+=e.xp||0;coins+=e.coins||0}
  xp=Math.max(0,xp);const rs=ranks();let i=0;rs.forEach((r,j)=>{if(xp>=r.min)i=j});const rank=rs[i],next=rs[i+1];
  return{xp,coins,rank,next,rs,pct:next?clamp((xp-rank.min)/(next.min-rank.min)*100,0,100):100}}
function grant(k,key,e,quiet){const a=quiet?null:hero().rank.id;(S.led[k]??={})[key]={...e,ts:Date.now()};if(quiet)return;
  toast(`${e.xp>=0?'+':''}${fmtXP(e.xp)} XP${e.coins?` · ${e.coins>0?'+':''}${e.coins} ⬡`:''} — ${e.n}`,e.xp<0?'bad':'xp');const h=hero();
  if(h.rank.id!==a&&e.xp>0){const f=$('#flash');f.innerHTML=`<b style="color:${h.rank.color}">Rank ${h.rank.id}</b><span>${esc(h.rank.name)}</span>`;f.classList.remove('show');void f.offsetWidth;f.classList.add('show');beep(1046,.2,3)}}
function revoke(k,key,quiet){const e=S.led[k]?.[key];if(!e)return;delete S.led[k][key];if(!Object.keys(S.led[k]).length)delete S.led[k];if(!quiet)toast('Desfeito: '+e.n)}
const findKey=(key,ks)=>(ks||Object.keys(S.led)).find(k=>S.led[k]?.[key]);
const weekOf=k=>{const m=iso(monday(pd(k)));return DN.map((_,i)=>addI(m,i))};
const missDone=(m,k)=>findKey('m_'+m.id,m.rep==='d'?[k]:m.rep==='s'?weekOf(k):null);
function missOn(k){const t=today();return S.game.missions.filter(m=>{const dn=missDone(m,k);
  if(m.rep==='d')return dn||(m.from<=k&&(!m.dows?.length||m.dows.includes(dow(pd(k)))));
  if(m.rep==='s')return dn||m.from<=weekOf(k)[6];
  if(dn)return dn===k;return m.date?m.date===k||(k===t&&m.date<t):k===t})}
const evOn=(e,k)=>k>=e.date&&(!e.until||k<=e.until)&&(k===e.date||e.rep==='d'||(e.rep==='s'&&dow(pd(k))===dow(pd(e.date)))||(e.rep==='m'&&k.slice(8)===e.date.slice(8))||(e.rep==='a'&&k.slice(5)===e.date.slice(5)));
const eventsOn=k=>S.events.filter(e=>evOn(e,k)).sort((a,b)=>(a.time||'').localeCompare(b.time||''));

// ---- peças de lista
const row=(o)=>`<div class="it${o.done?' done':''}" style="--c:${o.c||'var(--blue)'}">${o.chk?`<button class="ckb" data-a="${o.chk}" data-v="${esc(o.id)}" data-k="${o.k||''}" role="checkbox" aria-checked="${!!o.done}" aria-label="${esc(o.t)}">${o.done?'✓':''}</button>`:`<span class="ico" aria-hidden="true">${o.ico||'•'}</span>`}<button class="itb" data-a="${o.tap}" data-v="${esc(o.id)}" data-k="${o.k||''}"><b>${esc(o.t)}</b>${o.m?`<small>${o.m}</small>`:''}</button>${o.ed?`<button class="ib" data-a="${o.ed}" data-v="${esc(o.id)}" data-k="${o.k||''}" aria-label="Editar ${esc(o.t)}">✎</button>`:''}</div>`;
const rw=d=>`<i class="xpc">+${fmtXP(d.xp)} XP</i><i class="coc">+${d.coins} ⬡</i>`;
const trRow=(x,k)=>row({t:(x.s.tag?x.s.tag+': ':'')+x.s.title,m:`${KIND[x.s.kind]} · ${x.p.d}/${x.p.t} ${rw(trainReward(x.s))}`,done:x.p.pct===1,c:`var(--${x.s.kind})`,ico:x.p.pct===1?'✓':'🏋️',tap:'trGo',id:x.s.id,k,ed:'trEd'});
const msRow=(m,k)=>{const d=diff(m.diff),late=m.date&&m.date<k&&!missDone(m,k);return row({t:m.title,m:`${REP[m.rep]}${m.date?' · '+fmt(pd(m.date)):''}${late?' · <u>atrasada</u>':''} ${rw(d)}`,done:!!missDone(m,k),c:d.color,chk:'ms',tap:'msEd',ed:'msEd',id:m.id,k})};
const evRow=(e,k)=>row({t:e.title,m:[e.time,{d:'todo dia',s:'toda semana',m:'todo mês',a:'todo ano'}[e.rep],esc(e.note||'')].filter(Boolean).join(' · '),c:'var(--ev)',ico:'📅',tap:'evEd',ed:'evEd',id:e.id,k});
const hbRow=(h,k,g)=>{const dn=!!S.led[k]?.[(g?'hg_':'hb_')+h.id];return row({t:h.name,m:`${esc(h.cat||'')} <i class="${g?'okc':'bac'}">${g?'+':'−'}${h.xp} XP</i>`,done:dn,c:g?'var(--ok)':'var(--bad)',chk:g?'hg':'hb',tap:g?'hgEd':'hbEd',ed:g?'hgEd':'hbEd',id:h.id,k})};

// ---- hoje
function vHoje(){const k=U.date,d=pd(k),h=hero(),tr=sessOn(k),ms=missOn(k),tk=tasksOn(k),ev=eventsOn(k),t=today();
  const tot=tr.length+ms.length+tk.length,dn=tr.filter(x=>x.p.pct===1).length+ms.filter(m=>missDone(m,k)).length+tk.filter(isDone).length,dx=Object.values(S.led[k]||{}).reduce((a,e)=>a+(e.xp||0),0);
  return `<button class="hero" data-a="hsub" data-v="perfil"><span class="av">${esc(h.rank.id)}</span><span class="hm"><b>${esc(S.game.name)}</b><small style="color:${h.rank.color}">${esc(h.rank.name)}</small><span class="xpb"><i style="width:${h.pct}%"></i></span><small>${h.next?`faltam ${fmtXP(h.next.min-h.xp)} XP para ${h.next.id}`:'rank máximo'}</small></span></button>
  <div class="wkhead"><button class="ic" data-a="dt" data-v="-1" aria-label="Dia anterior">‹</button><button class="mid" data-a="dt" data-v="0"><b>${k===t?'Hoje':DL[dow(d)]}</b><small>${k===t?DL[dow(d)]+', ':''}${fmt(d)} · ${dn} de ${tot} feitos · ${dx>=0?'+':''}${fmtXP(dx)} XP</small></button><button class="ic" data-a="dt" data-v="1" aria-label="Próximo dia">›</button></div>
  <div class="cols"><div>
  <div class="sec"><h2>Missões</h2><button class="pill" data-a="msNew" data-k="${k}">+ Missão</button></div>${tr.map(x=>trRow(x,k)).join('')}${ms.map(m=>msRow(m,k)).join('')}${tr.length+ms.length?'':'<p class="nil">Nenhuma missão neste dia.</p>'}
  ${ev.length||tk.length?`<div class="sec"><h2>Agenda</h2><button class="pill" data-a="evNew" data-k="${k}">+ Evento</button></div>${ev.map(e=>evRow(e,k)).join('')}${tk.map(p=>pgRow(p,k)).join('')}`:`<div class="btns"><button data-a="evNew" data-k="${k}">+ Evento</button></div>`}
  </div><div>
  <div class="sec"><h2>Bons hábitos</h2><button class="pill" data-a="hgEd">+ Hábito</button></div>${S.game.good.map(x=>hbRow(x,k,1)).join('')}
  <div class="sec"><h2>Maus hábitos</h2><button class="pill" data-a="hbEd">+ Hábito</button></div>${S.game.bad.map(x=>hbRow(x,k,0)).join('')}</div></div>`}
A.dt=v=>{U.date=+v?addI(U.date,+v):today()};
const future=k=>{if(k>today()){toast('Esse dia ainda não chegou','bad');return true}};
A.ms=(id,{k})=>{const m=S.game.missions.find(x=>x.id===id),dn=missDone(m,k);if(dn)revoke(dn,'m_'+id);else{if(future(k))return false;const d=diff(m.diff);grant(k,'m_'+id,{xp:d.xp,coins:d.coins,n:m.title,i:'⚔️'})}save()};
const habit=g=>(id,{k})=>{const key=(g?'hg_':'hb_')+id,h=(g?S.game.good:S.game.bad).find(x=>x.id===id);if(S.led[k]?.[key])revoke(k,key);else{if(future(k))return false;grant(k,key,{xp:g?h.xp:-h.xp,coins:g?Math.floor(h.xp/10):0,n:h.name,i:g?'✦':'⚠️'})}save()};
A.hg=habit(1);A.hb=habit(0);
A.trGo=(id,{k})=>{goDate(k);U.open=id;go({tab:'treino',sub:'semana'});return false};
A.trEd=(id,{k})=>{goDate(k);const r=sAt(U.wk,id);sessSheet(r.s,r.d);return false};
const dOpts=()=>diffs().map(d=>[d.id,`${d.label} (+${fmtXP(d.xp)} XP, ${d.coins} ⬡)`]);
function missSheet(m,k){const isNew=!m;m=m||{title:'',diff:'normal',rep:'d',dows:[],notes:'',date:''};
  sheet(isNew?'Nova missão':'Editar missão',[F('title','Nome','text',m.title),F('diff','Dificuldade','sel',m.diff,{opts:dOpts()}),F('rep','Tipo','sel',m.rep,{opts:Object.entries(REP)}),F('dows','Dias da missão diária (vazio = todos)','dows',m.dows||[]),F('date','Data da missão única (opcional)','date',m.date||(isNew&&k!==today()?k:'')),F('notes','Notas','area',m.notes)],v=>{
    if(!v.title){toast('Dê um nome à missão','bad');return false}if(v.rep!=='d')v.dows=[];if(v.rep!=='u')v.date='';
    if(isNew)S.game.missions.push({id:uid(),from:k&&k<today()?k:today(),...v});else Object.assign(m,v)},isNew?null:()=>{if(!confirm('Apagar a missão? O XP já ganho fica.'))return false;S.game.missions=S.game.missions.filter(x=>x!==m)})}
A.msNew=(v,{k})=>{missSheet(null,k);return false};A.msEd=id=>{missSheet(S.game.missions.find(m=>m.id===id));return false};
const habSheet=g=>id=>{const L=g?'good':'bad',h=S.game[L].find(x=>x.id===id);sheet((h?'Editar ':'Novo ')+(g?'bom':'mau')+' hábito',[F('name','Nome','text',h?.name),F('xp',g?'XP ganho':'XP perdido','num',h?.xp??100),F('cat','Categoria','sel',h?.cat||'Saúde',{opts:CATS.map(c=>[c,c])})],v=>{if(!v.name){toast('Dê um nome','bad');return false}v.xp=Math.abs(int(v.xp))||100;if(h)Object.assign(h,v);else S.game[L].push({id:uid(),...v})},h?()=>{if(!confirm('Apagar o hábito? O XP já contado fica.'))return false;S.game[L]=S.game[L].filter(x=>x!==h)}:null);return false};
A.hgEd=habSheet(1);A.hbEd=habSheet(0);
function evSheet(e,k){const n=!e;e=e||{title:'',date:k||today(),time:'',rep:'',until:'',note:''};sheet(n?'Novo evento':'Editar evento',[F('title','Nome','text',e.title),F('date','Data','date',e.date),F('time','Hora (opcional)','time',e.time),F('rep','Repetir','sel',e.rep,{opts:[['','Não repete'],['d','Todo dia'],['s','Toda semana'],['m','Todo mês'],['a','Todo ano']]}),F('until','Repetir até (opcional)','date',e.until),F('note','Nota','area',e.note)],v=>{if(!v.title||!v.date){toast('Preencha nome e data','bad');return false}if(n)S.events.push({id:uid(),...v});else Object.assign(e,v)},n?null:()=>{if(!confirm(e.rep?'Apagar o evento e todas as repetições?':'Apagar o evento?'))return false;S.events=S.events.filter(x=>x!==e)})}
A.evNew=(v,{k})=>{evSheet(null,k);return false};A.evEd=id=>{evSheet(S.events.find(e=>e.id===id));return false};

// ---- agenda
function dayItems(k){return[...sessOn(k).map(x=>({c:`var(--${x.s.kind})`,t:x.s.tag||x.s.title,d:x.p.pct===1})),...S.game.missions.filter(m=>m.rep==='u'&&(missDone(m,k)||m.date)===k).map(m=>({c:diff(m.diff).color,t:m.title,d:!!missDone(m,k)})),...eventsOn(k).map(e=>({c:'var(--ev)',t:e.title})),...datedOn(k).map(p=>({c:'var(--purple)',t:p.title||'Sem título',d:isDone(p)}))]}
function vCal(){const[y,m]=U.cm.split('-').map(Number),first=monday(new Date(y,m-1,1,12)),t=today(),k=U.date;let h=`<div class="wkhead"><button class="ic" data-a="cm" data-v="-1" aria-label="Mês anterior">‹</button><button class="mid" data-a="cm" data-v="0"><b>${MN[m-1]}</b><small>${y} · toque para voltar a hoje</small></button><button class="ic" data-a="cm" data-v="1" aria-label="Próximo mês">›</button></div>`;
  h+=S.plan?`<button class="startb" data-a="pEdit"><span>Início do treino</span><b>${fmt(start())}/${start().getFullYear()}</b><i>✎ mudar</i></button>`:`<div class="btns"><button class="pri" data-a="tab" data-v="treino">Adicionar plano de treino</button></div>`;
  h+=`<div class="cal"><span></span>${DN.map(n=>`<span class="ch">${n}</span>`).join('')}`;
  for(let r=0;r<6;r++){const mo=addD(first,r*7);if(r>3&&mo.getMonth()!==m-1)break;const w=S.plan?wkOfDate(mo):-1,ok=w>=0&&w<W().length;
    h+=ok?`<button class="cw" data-a="wSheet" data-v="${w}" aria-label="Editar semana ${w+1} do plano"><b>S${w+1}</b><i>✎</i></button>`:'<span></span>';
    for(let d=0;d<7;d++){const dt=addD(mo,d),kk=iso(dt),its=dayItems(kk);h+=`<button class="cd${dt.getMonth()!==m-1?' out':''}${kk===t?' today':''}${kk===k?' on':''}" data-a="cd" data-v="${kk}" aria-label="${dt.getDate()} de ${MN[dt.getMonth()]}, ${its.length} itens"><b>${dt.getDate()}</b><span class="cl">${its.slice(0,4).map(i=>`<i class="${i.d?'d':''}" style="--c:${i.c}"><s>${esc(i.t)}</s></i>`).join('')}</span></button>`}}
  h+=`</div><div class="leg"><i style="--c:var(--gym)">Força</i><i style="--c:var(--run)">Corrida</i><i style="--c:var(--hiit)">HIIT</i><i style="--c:var(--ev)">Evento</i><i style="--c:var(--purple)">Página</i></div>`;
  const tr=sessOn(k),ms=S.game.missions.filter(x=>x.rep==='u'&&(missDone(x,k)||x.date)===k),ev=eventsOn(k),pg=datedOn(k);
  h+=`<div class="sec"><h2>${DL[dow(pd(k))]} <small>${fmt(pd(k))}</small></h2><button class="pill" data-a="calDay">Abrir o dia</button></div>${tr.map(x=>trRow(x,k)).join('')}${ms.map(x=>msRow(x,k)).join('')}${ev.map(e=>evRow(e,k)).join('')}${pg.map(p=>pgRow(p,k)).join('')}${tr.length+ms.length+ev.length+pg.length?'':'<p class="nil">Nada marcado neste dia.</p>'}
  <div class="btns"><button data-a="evNew" data-k="${k}">+ Evento</button><button data-a="msNew" data-k="${k}">+ Missão</button><button data-a="pgNew" data-k="${k}">+ Página</button>${S.plan&&wkOfDate(pd(k))>=0&&wkOfDate(pd(k))<W().length?`<button data-a="calTr" data-k="${k}">+ Treino</button>`:''}</div>`;
  return h}
A.cm=v=>{if(+v){const[y,m]=U.cm.split('-').map(Number),d=new Date(y,m-1+ +v,1,12);U.cm=iso(d).slice(0,7);U.date=U.cm===today().slice(0,7)?today():iso(d)}else{U.date=today();U.cm=today().slice(0,7)}};
A.cd=v=>{U.date=v;U.cm=v.slice(0,7)};A.calDay=()=>{go({tab:'hoje'});return false};
A.calTr=(v,{k})=>{goDate(k);sessSheet(null,U.day);return false};
A.wSheet=v=>{const w=W()[+v];sheet('Semana '+(+v+1)+' do plano',[F('phase','Fase','text',w.phase),F('note','O que muda nesta semana','area',w.note),F('go','Depois de salvar','sel','',{opts:[['','Ficar no calendário'],['ed','Editar os treinos da semana'],['mv','Copiar, mover ou apagar a semana']]})],o=>{w.phase=o.phase;w.note=o.note;if(o.go==='ed'){U.wk=+v;U.day=0;autoOpen();go({tab:'treino',sub:'semana'});U.edit=true}if(o.go==='mv'){save();render();A.wMenu(v);return false}});return false};

// ---- herói
function vHeroi(){return subs('hs',U.hsub,[['perfil','Perfil'],['loja','Loja'],['ranks','Ranks'],['ajustes','Ajustes']])+{perfil:vPerfil,loja:vLoja,ranks:vRanks,ajustes:vAjustes}[U.hsub]()}
A.hs=v=>{go({hsub:v});return false};
function vPerfil(){const h=hero(),i=h.rs.findIndex(r=>r.id===h.rank.id),all=Object.entries(S.led).flatMap(([k,d])=>Object.entries(d).map(([key,e])=>({k,key,...e}))).sort((a,b)=>b.ts-a.ts);
  const wk=weekOf(today()),sum=ks=>ks.reduce((a,k)=>a+Object.values(S.led[k]||{}).reduce((x,e)=>x+(e.xp||0),0),0),pos=k=>Object.values(S.led[k]||{}).some(e=>e.xp>0);let st=0,c=today();if(!pos(c))c=addI(c,-1);while(pos(c)){st++;c=addI(c,-1)}
  return `<div class="card prf"><div class="hero"><span class="av">${esc(h.rank.id)}</span><span class="hm"><b>${esc(S.game.name)}</b><small style="color:${h.rank.color}">${esc(h.rank.name)}</small><span class="xpb"><i style="width:${h.pct}%"></i></span><small>${h.next?`faltam ${fmtXP(h.next.min-h.xp)} XP para ${h.next.id} · ${esc(h.next.name)}`:'Você chegou ao topo!'}</small></span></div>
  <div class="pips">${h.rs.slice(Math.max(0,i-2),i+7).map(r=>`<span class="${r.id===h.rank.id?'cur':h.xp>=r.min?'got':''}" style="--c:${r.color}"><b>${r.id}</b>${esc(r.name)}</span>`).join('')}</div><div class="btns"><button data-a="hEd">Editar nome, XP e moedas</button></div></div>
  <div class="stats"><div><b>${fmtXP(h.xp)}</b>XP total</div><div><b class="g">${h.coins.toLocaleString('pt-BR')}</b>Moedas</div><div><b>${fmtXP(sum(wk))}</b>XP na semana</div><div><b>${st}</b>${st===1?'Dia seguido':'Dias seguidos'}</div></div>
  <div class="card"><h3>Histórico</h3>${all.length||S.game.old.length?`<table>${all.slice(0,60).map(e=>`<tr><td>${e.i||''} ${esc(e.n)}<br><small>${fmt(pd(e.k))}</small></td><td>${e.xp?`<b class="${e.xp<0?'bac':'xpt'}">${e.xp>0?'+':''}${fmtXP(e.xp)}</b>`:''} ${e.coins?`<span class="g">${e.coins>0?'+':''}${e.coins} ⬡</span>`:''} <button class="ib" data-a="hisX" data-v="${esc(e.key)}" data-k="${e.k}" aria-label="Desfazer ${esc(e.n)}">↩</button></td></tr>`).join('')}${S.game.old.slice(0,Math.max(0,60-all.length)).map(e=>`<tr><td>${esc(e.icon)} ${esc(e.desc)}<br><small>${e.ts?fmt(new Date(e.ts)):''}</small></td><td>${e.xp?fmtXP(e.xp):''}</td></tr>`).join('')}</table>`:'<p class="soft">Conclua uma missão, hábito ou treino e ele aparece aqui.</p>'}</div>`}
A.hisX=(key,{k})=>{const e=S.led[k]?.[key];if(!e||!confirm(`Desfazer "${e.n}"?`))return false;
  if(key.startsWith('t_')){const sid=key.slice(2);if(S.log[k]?.[sid])S.log[k][sid].sets={}}
  if(key.startsWith('r_')){const p=S.pages[key.slice(2)];if(p)setDone(p,false)}revoke(k,key);save()};
A.hEd=()=>{const h=hero();sheet('Personagem',[F('name','Nome','text',S.game.name),F('xp','XP total','num',h.xp),F('coins','Moedas','num',h.coins)],v=>{S.game.name=v.name||'Caçador';const x=num(v.xp),c=int(v.coins);if(x>=0&&x!==h.xp)S.game.baseXp+=x-h.xp;if(c!==h.coins)S.game.baseCoins+=c-h.coins});return false};
function vLoja(){const c=hero().coins;return `<div class="sec"><h2>Loja <small class="g">${c.toLocaleString('pt-BR')} ⬡</small></h2><button class="pill" data-a="shEd">+ Recompensa</button></div><div class="shop">${S.game.shop.map(s=>`<div class="card${c<s.cost?' no':''}"><span class="em">${esc(s.icon)}</span><b>${esc(s.name)}</b><small>${esc(s.cat)}</small><span class="g">${s.cost.toLocaleString('pt-BR')} ⬡</span><div><button class="buy" data-a="buy" data-v="${s.id}"${c<s.cost?' disabled':''}>${c<s.cost?'Faltam '+(s.cost-c).toLocaleString('pt-BR'):'Resgatar'}</button><button class="ib" data-a="shEd" data-v="${s.id}" aria-label="Editar ${esc(s.name)}">✎</button></div></div>`).join('')}</div>`}
A.buy=id=>{const s=S.game.shop.find(x=>x.id===id);if(hero().coins<s.cost)return;grant(today(),'b_'+uid(),{xp:0,coins:-s.cost,n:'Resgatou '+s.name,i:s.icon},true);toast(`${s.icon} ${s.name} resgatado!`);save()};
A.shEd=id=>{const s=S.game.shop.find(x=>x.id===id);sheet(s?'Editar recompensa':'Nova recompensa',[F('name','Nome','text',s?.name),F('icon','Emoji','text',s?.icon||'🎁'),F('cost','Custo em moedas','num',s?.cost??500),F('cat','Categoria','sel',s?.cat||'Lazer',{opts:SCATS.map(c=>[c,c])})],v=>{if(!v.name){toast('Dê um nome','bad');return false}v.cost=Math.abs(int(v.cost))||1;v.icon=v.icon||'🎁';if(s)Object.assign(s,v);else S.game.shop.push({id:uid(),...v})},s?()=>{if(!confirm('Apagar a recompensa?'))return false;S.game.shop=S.game.shop.filter(x=>x!==s)}:null);return false};
function vRanks(){const h=hero();return `<div class="card"><h3>55 ranks</h3><p class="soft">Toque em um rank para mudar o nome ou o XP necessário.</p><div class="rk">${h.rs.map(r=>`<button data-a="rkEd" data-v="${r.id}" class="${r.id===h.rank.id?'cur':h.xp>=r.min?'':'lock'}" style="--c:${r.color}"><b>${r.id}</b><span>${esc(r.name)}</span><i>${fmtXP(r.min)} XP</i></button>`).join('')}</div></div>`}
A.rkEd=id=>{const rs=ranks(),i=rs.findIndex(r=>r.id===id),r=rs[i];sheet('Rank '+id,[F('name','Nome','text',r.name),...(i?[F('min','XP mínimo','num',r.min)]:[])],v=>{const m=i?num(v.min):0;if(i&&(!(m>rs[i-1].min)||(rs[i+1]&&m>=rs[i+1].min))){toast(`Use um valor entre ${fmtXP(rs[i-1].min)} e ${rs[i+1]?fmtXP(rs[i+1].min):'o infinito'}`,'bad');return false}S.game.ranks[id]={name:v.name||r.name,min:m}});return false};
function vAjustes(){return cloudCard()+`<div class="card"><h3>Recompensa por dificuldade</h3>${diffs().map(d=>`<div class="wrow"><div class="wt"><b style="color:${d.color}">${esc(d.label)}</b><small>${rw(d)}</small></div><button class="ib" data-a="dfEd" data-v="${d.id}" aria-label="Editar ${esc(d.label)}">✎</button></div>`).join('')}<h3 class="mt">Recompensa dos treinos</h3>${Object.entries(KIND).map(([k,n])=>`<label class="lad">${n}<select data-c="trd" data-v="${k}">${diffs().map(d=>`<option value="${d.id}"${S.game.train[k]===d.id?' selected':''}>${esc(d.label)} (+${fmtXP(d.xp)} XP)</option>`).join('')}</select></label>`).join('')}<p class="soft">Vale para o que você concluir daqui em diante. O XP já ganho não muda.</p></div>
  <div class="card"><h3>Dados</h3><p class="soft">O backup leva tudo: treino, jogo, agenda e páginas.</p><div class="btns"><button class="pri" data-a="expAll">Salvar backup</button><button data-a="pick">Abrir arquivo</button><button data-a="imp">Trazer do Próximo Nível antigo</button><button class="danger" data-a="reset">Apagar tudo deste aparelho</button></div></div>`}
A.dfEd=id=>{const d=diff(id);sheet('Dificuldade',[F('label','Nome','text',d.label),F('xp','XP','num',d.xp),F('coins','Moedas','num',d.coins)],v=>{S.game.diffs[id]={label:v.label||d.label,xp:Math.max(0,int(v.xp)),coins:Math.max(0,int(v.coins))}});return false};
C.trd=(v,d)=>{S.game.train[d.v]=v;save()};

// ---- importar o app antigo
function oldLocal(){try{const o=JSON.parse(localStorage.getItem('proximo-nivel-v3'));return o?.player?o:null}catch(e){return null}}
function importOld(o,auto){const g=S.game,t=today(),str=x=>String(x??'');g.name=str(o.player.name)||g.name;g.baseXp=+o.player.xp||0;g.baseCoins=+o.player.coins||0;
  const mark=(key,n)=>{(S.led[t]??={})[key]={xp:0,coins:0,n,i:'✓',ts:Date.now()}};
  if(o.missions)g.missions=o.missions.filter(m=>!(m.type==='Única'&&m.done)).map(m=>{if(m.done&&m.type==='Semanal')mark('m_'+m.id,str(m.title));return{id:str(m.id).replace(/\W/g,'')||uid(),title:str(m.title),diff:str(m.diff),rep:{'Diária':'d','Semanal':'s'}[m.type]||'u',dows:[],date:'',from:t,notes:str(m.notes)}});
  const hb=a=>a.map(h=>({id:str(h.id).replace(/\W/g,'')||uid(),name:str(h.name),xp:Math.abs(+h.xp)||100,cat:str(h.cat)}));if(o.habits?.good)g.good=hb(o.habits.good);if(o.habits?.bad)g.bad=hb(o.habits.bad);
  if(o.shop)g.shop=o.shop.map(s=>({id:str(s.id).replace(/\W/g,'')||uid(),name:str(s.name),icon:str(s.icon),cost:Math.abs(+s.cost)||1,cat:str(s.cat)}));
  g.old=(o.history||[]).slice(0,60).map(h=>({icon:str(h.icon),desc:str(h.desc),xp:+h.xp||0,ts:+h.ts||0}));g.imported=true;if(!auto)save();setTimeout(()=>toast('Trouxe seu personagem, missões, hábitos e loja do Próximo Nível'),300)}
A.imp=async()=>{let o=oldLocal();if(!o)try{o=await cloudOld()}catch(e){}if(!o){toast('Não achei dados do app antigo neste aparelho nem na nuvem','bad');return false}
  if(confirm(`Trazer "${o.player.name}" com ${fmtXP(+o.player.xp||0)} XP? Personagem, missões, hábitos e loja daqui serão trocados pelos do app antigo.`)){importOld(o);render()}return false};
