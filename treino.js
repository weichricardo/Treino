'use strict';
const KIND={gym:'Força',run:'Corrida',hiit:'HIIT'};
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const dur=s=>s<60?s+' s':s%60?mmss(s)+' min':s/60+' min';
const W=()=>S.plan?S.plan.weeks:[],start=()=>pd(S.plan.start);
const wkOfDate=d=>Math.round((monday(d)-start())/6048e5);
const dateOf=(wk,day)=>addD(start(),wk*7+day);
function goToday(){const w=wkOfDate(new Date()),n=W().length;U.wk=clamp(w,0,n-1);U.day=w<0?0:w>=n?6:dow(new Date());autoOpen()}
function goDate(k){const w=wkOfDate(pd(k));if(w<0||w>=W().length)return false;U.wk=w;U.day=dow(pd(k));autoOpen();return true}
function autoOpen(){const ss=W()[U.wk].days[U.day],s=ss.find(s=>prog(U.wk,U.day,s).pct<1)||ss[0];U.open=s?s.id:null}
// treinos de uma data
function sessOn(k){if(!S.plan)return[];const w=wkOfDate(pd(k)),d=dow(pd(k));if(w<0||w>=W().length)return[];return W()[w].days[d].map(s=>({s,wk:w,day:d,p:prog(w,d,s)}))}

const lname=v=>v?v[0].toLowerCase()+v.slice(1):'';
function bname(b){const L=b.ladder&&S.ladders[b.ladder];if(!L)return b.name.replace('[variação]','').trim();const v=L.steps[clamp(S.steps[b.ladder]??0,0,L.steps.length-1)]||'';return b.name.includes('[variação]')?b.name.replace(/(^|\s)\[variação\]/,(m,p)=>p+(p?lname(v):v)):b.name+' ('+lname(v)+')'}
function phases(b){const P=[],tot=b.segs.reduce((a,g)=>a+g[0],0);let c=0;
  if(b.warm)P.push(['Aquecimento · Z1',b.warm,0]);
  b.segs.forEach(g=>{for(let r=0;r<g[0];r++){c++;P.push([(b.cycle?.length?b.cycle[(c-1)%b.cycle.length]:b.on||'Ligado')+'  '+c+'/'+tot,g[1],1]);if(g[2]&&c<tot)P.push([b.off||'Descanso',g[2],0])}});
  if(b.cool)P.push(['Desaquecimento · Z1',b.cool,0]);return P}
const ivTotal=b=>phases(b).reduce((a,p)=>a+p[1],0);
const segTxt=b=>b.segs.map(g=>g[0]>1?`${g[0]} × (${dur(g[1])} ${b.cycle?'de exercício':'correndo'}${g[2]?' + '+dur(g[2])+(b.cycle?' de intervalo':' caminhando'):''})`:dur(g[1])+(b.cycle?'':' correndo')+(g[2]?' + '+dur(g[2]):'')).join(' + ');
const bcount=b=>b.type==='interval'?1:b.sets;
const sessMin=s=>s.blocks.reduce((a,b)=>a+(b.type==='interval'?ivTotal(b)/60:b.sets*(0.75+(b.rest||0)/60)),0);
function prog(wk,day,s){const lg=S.log[iso(dateOf(wk,day))]?.[s.id];let t=0,d=0;for(const b of s.blocks){const n=bcount(b);t+=n;const a=lg?.sets?.[b.id]||[];for(let i=0;i<n;i++)if(a[i])d++}return{t,d,pct:t?d/t:0}}
function wkPct(wk){let t=0,d=0;W()[wk].days.forEach((ss,i)=>ss.forEach(s=>{const p=prog(wk,i,s);t+=p.t;d+=p.d}));return t?d/t:0}
function runMin(w){let m=0;w.days.forEach(ss=>ss.forEach(s=>{if(s.kind==='run')s.blocks.forEach(b=>{if(b.type==='interval')m+=b.segs.reduce((a,g)=>a+g[0]*g[1],0)/60})}));return Math.round(m)}
function lastKg(date,sid,bid,i){const ks=Object.keys(S.log).filter(k=>k<date).sort().reverse();for(const k of ks){const v=S.log[k][sid]?.kg?.[bid]?.[i];if(v)return v}return ''}
const vurl=v=>/^https?:/.test(v)?v:'https://www.youtube.com/watch?v='+v;
const vid=v=>{v=(v||'').trim();const m=v.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/);return m?m[1]:v};
function ring(p){const r=22,c=2*Math.PI*r;return `<span class="ring"><svg width="52" height="52"><circle cx="26" cy="26" r="${r}" fill="none" stroke="var(--line)" stroke-width="5"/>${p.pct?`<circle cx="26" cy="26" r="${r}" fill="none" stroke="${p.pct===1?'var(--ok)':'var(--k)'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c*p.pct} ${c}"/>`:''}</svg><b>${p.pct===1?'✓':p.d+'/'+p.t}</b></span>`}
const prof=b=>`<div class="prof" aria-hidden="true">${phases(b).map(p=>`<span class="${p[2]?'z':''}" style="flex:${p[1]} 1 0"></span>`).join('')}</div>`;

// XP do treino: entra quando a sessão fecha, sai se desmarcar
function trainReward(s){const d=diff(s.diff||S.game.train[s.kind]||'hard');return{xp:d.xp,coins:d.coins,n:(s.tag?s.tag+': ':'')+s.title,i:'🏋️'}}
function syncTrain(wk,day,s,quiet){const k=iso(dateOf(wk,day)),key='t_'+s.id,has=S.led[k]?.[key],full=prog(wk,day,s).pct===1;
  if(full&&!has)grant(k,key,trainReward(s),quiet);else if(!full&&has)revoke(k,key,quiet)}
function backfill(){for(const k of Object.keys(S.log))for(const x of sessOn(k))if(x.p.pct===1&&!S.led[k]?.['t_'+x.s.id])grant(k,'t_'+x.s.id,trainReward(x.s),true)}

// ---- telas
function vTreino(){if(!S.plan)return `<div class="card hello"><h2>Seu plano de treino</h2><p class="soft">Abra o arquivo do plano (plano-treino.json) ou monte um do zero.</p><div class="btns"><button class="pri" data-a="pick">Abrir arquivo do plano</button><button data-a="blank">Começar do zero</button></div></div>`;
  return subs('sub',U.sub,[['semana','Semana'],['plano','Plano'],['prog','Progresso']])+(U.sub==='plano'?vPlano():U.sub==='prog'?vProg():vSem())}
function vSem(){const w=W()[U.wk],N=W().length,d0=dateOf(U.wk,0),t=today(),ss=w.days[U.day];
  let h=`<div class="wkhead"><button class="ic" data-a="wk" data-v="-1" aria-label="Semana anterior">‹</button><button class="mid" data-a="wEdit" data-v="${U.wk}"><b>Semana ${U.wk+1}<span> de ${N}</span></b><small>${esc(w.phase)} · ${fmt(d0)} a ${fmt(addD(d0,6))} ✎</small></button><button class="ic" data-a="wk" data-v="1" aria-label="Próxima semana">›</button></div>`;
  h+='<div class="days">'+DN.map((n,i)=>{const s2=w.days[i],dt=dateOf(U.wk,i),done=s2.length&&s2.every(s=>prog(U.wk,i,s).pct===1);
    return `<button class="dchip${i===U.day?' on':''}${iso(dt)===t?' today':''}${done?' done':''}" data-a="day" data-v="${i}" aria-label="${DL[i]} ${fmt(dt)}"><span>${n}</span><b>${dt.getDate()}</b><i>${s2.map(s=>`<em class="k-${s.kind}"></em>`).join('')||'<em class="k-off"></em>'}</i></button>`}).join('')+'</div>';
  if(w.note)h+=`<details class="note"><summary>O que muda nesta semana</summary><p>${esc(w.note).replace(/\n/g,'<br>')}</p></details>`;
  h+=`<div class="sec"><h2>${DL[U.day]} <small>${fmt(dateOf(U.wk,U.day))}</small></h2><span><button class="pill" data-a="wToday">Hoje</button> <button class="pill${U.edit?' on':''}" data-a="edit">${U.edit?'Concluir':'Editar'}</button></span></div>`;
  if(U.edit)h+=`<label class="fwd"><input type="checkbox" data-c="fwd"${S.fwd?' checked':''}>Mudanças valem também para as semanas seguintes</label>`;
  if(!ss.length)h+=`<div class="empty"><b>Dia livre</b><p>Descanso ou caminhada leve.</p></div>`;
  h+=ss.map(vSess).join('');
  if(U.edit||!ss.length)h+=`<button class="add" data-a="addSess">+ Adicionar treino neste dia</button>`;
  return h}
function vSess(s){const p=prog(U.wk,U.day,s),open=U.open===s.id||U.edit,lg=S.log[iso(dateOf(U.wk,U.day))]?.[s.id],r=trainReward(s);
  let h=`<section class="sess k-${s.kind}${p.pct===1?' fin':''}"><button class="shead" data-a="open" data-v="${s.id}" aria-expanded="${open}"><span class="tag">${esc(s.tag||KIND[s.kind])}</span><h3>${esc(s.title)}</h3><small>${s.blocks.length} ${s.blocks.length===1?'bloco':'blocos'} · cerca de ${Math.max(1,Math.round(sessMin(s)))} min · <span class="rx">+${fmtXP(r.xp)} XP</span></small>${ring(p)}</button>`;
  if(!open)return h+'</section>';
  if(U.edit)h+=`<div class="tools"><button data-a="eSess" data-s="${s.id}">Editar sessão</button><button data-a="dSess" data-s="${s.id}" class="danger">Apagar sessão</button></div>`;
  h+=s.blocks.map(b=>vBlock(s,b,lg)).join('');
  if(!s.blocks.length&&!U.edit)h+=`<div class="blk"><p class="meta">Sessão vazia. Toque em Editar para adicionar exercícios.</p></div>`;
  if(U.edit)h+=`<div class="tools"><button data-a="addB" data-s="${s.id}">+ Exercício</button><button data-a="addI" data-s="${s.id}">+ Intervalos / cronômetro</button></div>`;
  return h+'</section>'}
function vBlock(s,b,lg){const done=lg?.sets?.[b.id]||[],kg=lg?.kg?.[b.id]||[],date=iso(dateOf(U.wk,U.day)),ids=`data-s="${s.id}" data-b="${b.id}"`,meta=[];
  if(b.type==='interval'){meta.push(esc(segTxt(b)));meta.push('total '+dur(ivTotal(b)))}else{if(b.info)meta.push(esc(b.info));if(b.rest)meta.push('descanso '+b.rest+' s')}
  let h=`<div class="blk"><div class="bt"><h4>${b.type==='sets'&&b.sets>1?b.sets+' × ':''}${esc(bname(b))}</h4>`;
  if(U.edit)h+=`<div class="bed"><button ${ids} data-a="mv" data-v="-1" aria-label="Subir">↑</button><button ${ids} data-a="mv" data-v="1" aria-label="Descer">↓</button><button ${ids} data-a="eB" aria-label="Editar">✎</button><button ${ids} data-a="dB" class="danger" aria-label="Apagar">✕</button></div>`;
  h+=`</div><p class="meta">${meta.join(' · ')}${b.video?` · <a href="${esc(vurl(b.video))}" target="_blank" rel="noopener">vídeo</a>`:''}</p>`;
  const L=b.ladder&&S.ladders[b.ladder];
  if(L){const cur=clamp(S.steps[b.ladder]??0,0,L.steps.length-1);h+=`<label class="lad">Degrau <select data-c="step" data-v="${b.ladder}">${L.steps.map((o,i)=>`<option value="${i}"${i===cur?' selected':''}>${i+1}. ${esc(o)}</option>`).join('')}</select></label>`}
  if(b.type==='interval')h+=prof(b)+`<div class="row"><button class="go" ${ids} data-a="timer">▶ Iniciar cronômetro</button><button class="set${done[0]?' on':''}" ${ids} data-i="0" data-a="set" aria-pressed="${!!done[0]}" aria-label="Marcar feito">✓</button></div>`;
  else h+='<div class="sets">'+Array.from({length:b.sets},(_,i)=>`<button class="set${done[i]?' on':''}" ${ids} data-i="${i}" data-a="set" aria-pressed="${!!done[i]}" aria-label="${b.sets>1?'Série '+(i+1):'Feito'}">${b.sets>1?i+1:'✓'}</button>`).join('')+'</div>';
  if(b.loads?.length)h+='<div class="kgs">'+b.loads.map((n,i)=>`<label>${esc(n)}<input inputmode="decimal" maxlength="7" ${ids} data-i="${i}" data-c="kg" value="${esc(kg[i]??'')}" placeholder="${esc(lastKg(date,s.id,b.id,i))}">${esc(b.unit||'')}</label>`).join('')+'</div>';
  return h+'</div>'}
function vPlano(){const cw=wkOfDate(new Date());
  let h=`<div class="card"><h3>${esc(S.plan.name)}</h3><p class="soft">Começa em ${fmt(start())}/${start().getFullYear()} · ${W().length} semanas</p><div class="btns"><button class="pri" data-a="pEdit">Editar nome e início</button></div></div>`;
  h+=`<div class="card"><h3>Semanas</h3>`+W().map((w,i)=>{const n=w.days.reduce((a,d)=>a+d.length,0);return `<div class="wrow${i===cw?' cur':''}"><button class="wt" data-a="wGo" data-v="${i}"><b>Semana ${i+1} · ${esc(w.phase)}</b><small>${fmt(dateOf(i,0))} · ${n} treinos · ${runMin(w)} min correndo · ${Math.round(wkPct(i)*100)}% feito</small></button><button class="ib" data-a="wEdit" data-v="${i}" aria-label="Editar semana ${i+1}">✎</button><button class="ib" data-a="wMenu" data-v="${i}" aria-label="Copiar, mover ou apagar a semana ${i+1}">⋯</button></div>`}).join('')+`<div class="btns"><button class="pri" data-a="wAdd">+ Nova semana (cópia da última)</button></div></div>`;
  h+=`<div class="card"><h3>Degraus e variações</h3><p class="soft">Escadas de dificuldade. Um exercício ligado a uma escada mostra o degrau escolhido.</p>`+Object.entries(S.ladders).map(([k,L])=>{const c=clamp(S.steps[k]??0,0,L.steps.length-1);return `<div class="wrow"><div class="wt"><b>${esc(L.name)}</b><small>Degrau ${c+1} de ${L.steps.length}: ${esc(L.steps[c]||'')}</small></div><button class="ib" data-a="lEdit" data-v="${k}" aria-label="Editar">✎</button></div>`}).join('')+`<div class="btns"><button data-a="lEdit" data-v="">+ Nova escada</button></div></div>`;
  return h+`<div class="card"><h3>Arquivo do plano</h3><div class="btns"><button data-a="expPlan">Exportar plano</button><button data-a="pick">Trocar plano</button></div></div>`}
const pesoList=()=>Object.keys(S.peso).sort().map(k=>[k,num(S.peso[k])]).filter(x=>x[1]>25);
function pesoMsg(){const ws=pesoList();if(!ws.length)return 'Anote o peso toda semana. Se ele não subir em 3 semanas, o app avisa.';
  const[lk,lv]=ws[ws.length-1],old=ws.filter(x=>pd(x[0])<=addD(pd(lk),-21)).pop();let t=`Proteína: cerca de ${Math.round(lv*1.6)} g por dia (1,6 g por kg).`;
  if(old){const d=lv-old[1],n=Math.round((pd(lk)-pd(old[0]))/6048e5);t=(d<=0.2?`Seu peso não subiu em ${n} semanas: aumente um pouco as porções. `:`Você ganhou ${d.toFixed(1).replace('.',',')} kg em ${n} semanas. `)+t}return t}
function vProg(){const mk=iso(monday(new Date())),ws=pesoList(),cw=wkOfDate(new Date()),br=v=>String(v).replace('.',',');
  let h=`<div class="card"><h3>Peso corporal</h3><label class="lad">Nesta semana <input data-c="peso" data-v="${mk}" inputmode="decimal" maxlength="5" value="${esc(S.peso[mk]??'')}"> kg</label><p class="soft">Pese em jejum, no mesmo dia da semana.</p>`;
  if(ws.length>1){const vs=ws.map(x=>x[1]),mn=Math.min(...vs)-.5,mx=Math.max(...vs)+.5,X=i=>8+i*(284/(ws.length-1)),Y=v=>92-(v-mn)/(mx-mn)*80;
    h+=`<svg viewBox="0 0 300 100" class="line" role="img" aria-label="Peso por semana, de ${br(ws[0][1])} a ${br(vs[vs.length-1])} kg"><polyline points="${ws.map((x,i)=>X(i)+','+Y(x[1])).join(' ')}"/>${ws.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x[1])}" r="3.5"/>`).join('')}</svg>`}
  if(ws.length)h+=`<details class="note"><summary>Editar pesos anotados</summary>${ws.map(x=>`<label class="lad">Semana de ${fmt(pd(x[0]))} <input data-c="peso" data-v="${x[0]}" inputmode="decimal" maxlength="5" value="${esc(S.peso[x[0]])}"> kg</label>`).join('')}</details>`;
  h+=`<p>${esc(pesoMsg())}</p></div><div class="card"><h3>Semanas cumpridas</h3><div class="bars">${W().map((w,i)=>{const p=wkPct(i);return `<div class="${i===cw?'cur':''}" title="Semana ${i+1}: ${Math.round(p*100)}%"><span style="height:${Math.max(3,p*70)}px;opacity:${p?1:.35}"></span>${i+1}</div>`}).join('')}</div></div>`;
  const hist={};for(const d of Object.keys(S.log).sort()){const wk=wkOfDate(pd(d));if(wk<0||wk>=W().length)continue;
    for(const[sid,e]of Object.entries(S.log[d]))for(const[bid,arr]of Object.entries(e.kg||{})){let b;W()[wk].days.forEach(ss=>ss.forEach(s=>{if(s.id===sid)b=s.blocks.find(x=>x.id===bid)||b}));
      (arr||[]).forEach((v,i)=>{if(!v||!b)return;const n=(b.loads[i]||'Registro')+(b.unit?' ('+b.unit+')':'');(hist[n]??=[]).push(v)})}}
  const he=Object.entries(hist);
  h+=`<div class="card"><h3>Cargas e marcas</h3>${he.length?`<table>${he.map(([n,v])=>`<tr><td>${esc(n)}</td><td>${esc(v[0])}${v.length>1?' → <b>'+esc(v[v.length-1])+'</b>':''}</td></tr>`).join('')}</table>`:'<p class="soft">Anote as cargas nos exercícios. Aqui aparece a primeira e a última de cada um.</p>'}</div>`;
  const fc=+S.fc||197,Z=[['Z1','Muito leve',.5,.6],['Z2','Leve, conversa',.6,.7],['Z3','Moderado',.7,.8],['Z4','Forte',.8,.9],['Z5','Máximo',.9,1]];
  return h+`<div class="card"><h3>Batimentos por zona</h3><label class="lad">FC máxima <input data-c="fc" inputmode="numeric" maxlength="3" value="${esc(S.fc)}"> bpm</label><table>${Z.map(z=>`<tr><td><b>${z[0]}</b> ${z[1]}</td><td>${Math.round(fc*z[2])}–${Math.round(fc*z[3])}</td></tr>`).join('')}</table><p class="soft">Corra em Z3 e caminhe em Z1. Dor no peito, tontura ou falta de ar fora do normal: pare e procure um médico.</p></div>`}

// ---- edição
const sAt=(wk,sid)=>{const w=W()[wk];for(let d=0;d<7;d++){const s=w.days[d].find(x=>x.id===sid);if(s)return{s,d}}return null};
function each(sid,fn){for(let w=U.wk;w<(S.fwd?W().length:U.wk+1);w++){const r=sAt(w,sid);if(r)fn(r.s,w,r.d)}}
function moveLog(a,b,sid){if(a===b)return;const e=S.log[a]?.[sid],l=S.led[a]?.['t_'+sid];if(e){(S.log[b]??={})[sid]=e;delete S.log[a][sid]}if(l){(S.led[b]??={})['t_'+sid]=l;delete S.led[a]['t_'+sid]}}
// muda a ordem/datas das semanas levando junto o que foi marcado em cada uma
function carry(fn){const pack=new Map();W().forEach((w,i)=>pack.set(w,DN.map((_,d)=>{const k=iso(dateOf(i,d)),o={log:S.log[k]||{},led:{}};delete S.log[k];for(const x in S.led[k]||{})if(x.startsWith('t_')){o.led[x]=S.led[k][x];delete S.led[k][x]}return o})));
  fn();W().forEach((w,i)=>pack.get(w)?.forEach((o,d)=>{const k=iso(dateOf(i,d));if(Object.keys(o.log).length)S.log[k]={...S.log[k],...o.log};if(Object.keys(o.led).length)S.led[k]={...S.led[k],...o.led}}))}
const fwdF=()=>F('fwd','Valer também nas semanas seguintes','check',S.fwd);
function sessSheet(s,day){const isNew=!s;s=s||{title:'',tag:'',kind:'gym',diff:''};
  sheet(isNew?'Novo treino':'Editar treino',[F('title','Nome','text',s.title),F('tag','Etiqueta (ex.: Treino A)','text',s.tag),F('kind','Tipo','sel',s.kind,{opts:Object.entries(KIND)}),F('day','Dia da semana '+(U.wk+1),'sel',day,{opts:DL.map((n,i)=>[i,n+' '+fmt(dateOf(U.wk,i))])}),F('diff','Recompensa','sel',s.diff||'',{opts:[['','Padrão do tipo'],...diffs().map(d=>[d.id,`${d.label} (+${fmtXP(d.xp)} XP)`])]}),fwdF()],v=>{
    if(!v.title){toast('Dê um nome ao treino','bad');return false}S.fwd=v.fwd;const to=+v.day;
    if(isNew){const n={id:uid(),title:v.title,tag:v.tag,kind:v.kind,diff:v.diff,blocks:[]};for(let w=U.wk;w<(S.fwd?W().length:U.wk+1);w++)W()[w].days[to].push(clone(n));U.open=n.id;U.day=to;U.edit=true;U.tab='treino';U.sub='semana';return}
    each(s.id,(x,w,d)=>{Object.assign(x,{title:v.title,tag:v.tag,kind:v.kind,diff:v.diff});if(d!==to){const D=W()[w].days;D[d]=D[d].filter(y=>y!==x);D[to].push(x);moveLog(iso(dateOf(w,d)),iso(dateOf(w,to)),x.id)}});
    U.day=to;U.open=s.id},isNew?null:()=>delSess(s.id))}
function delSess(sid){const s=sAt(U.wk,sid).s;if(!confirm(`Apagar "${s.title}"${S.fwd?' desta e das próximas semanas':' só desta semana'}?`))return false;each(sid,(x,w,d)=>{W()[w].days[d]=W()[w].days[d].filter(y=>y!==x)})}
function blockSheet(sid,b,type){const isNew=!b;b=b||(type==='interval'?{type,name:'Intervalado',segs:[[6,60,60]],warm:300,cool:300,on:'Correndo · Z3',off:'Caminhando · Z1',loads:[],unit:'',video:''}:{type:'sets',name:'',info:'',sets:3,rest:60,video:'',loads:[],unit:'kg',ladder:''});
  const lads=[['','Nenhuma'],...Object.entries(S.ladders).map(([k,L])=>[k,L.name])];
  const fs=b.type==='interval'?[F('name','Nome','text',b.name),F('segs','Trechos: repetições, tempo ligado e pausa, em segundos','segs',b.segs),F('warm','Aquecimento (min)','num',b.warm/60),F('cool','Desaquecimento (min)','num',b.cool/60),F('on','Nome do trecho ligado','text',b.on),F('off','Nome da pausa','text',b.off),F('cycle','Exercícios em sequência, um por linha (opcional)','area',(b.cycle||[]).join('\n')),F('video','Vídeo (link do YouTube)','text',b.video),F('loads','Campos para anotar, separados por vírgula (ex.: Tempo)','text',(b.loads||[]).join(', ')),F('unit','Unidade','text',b.unit)]
    :[F('name','Exercício','text',b.name),F('h','Repetições vão no nome, como "12 agachamento". Escreva [variação] onde deve aparecer o degrau da escada.','hint'),F('sets','Séries','num',b.sets),F('rest','Descanso (s)','num',b.rest),F('info','Observação (ex.: Bi-set)','text',b.info),F('ladder','Escada de degraus','sel',b.ladder||'',{opts:lads}),F('video','Vídeo (link do YouTube)','text',b.video),F('loads','Campos de carga, separados por vírgula','text',(b.loads||[]).join(', ')),F('unit','Unidade (kg, reps, s...)','text',b.unit)];
  if(!isNew)fs.push(F('h2',b.type==='interval'?'Os trechos mudam só nesta semana, para manter a progressão das outras.':'O número de séries muda só nesta semana, para manter a progressão das outras.','hint'));
  sheet(isNew?(b.type==='interval'?'Novo cronômetro':'Novo exercício'):'Editar exercício',[...fs,fwdF()],v=>{
    if(!v.name){toast('Dê um nome','bad');return false}
    const o={name:v.name,video:vid(v.video),loads:v.loads?v.loads.split(',').map(x=>x.trim()).filter(Boolean):[],unit:v.unit};
    if(b.type==='interval'){if(!v.segs.length){toast('Adicione pelo menos um trecho','bad');return false}Object.assign(o,{warm:Math.round(num(v.warm)*60)||0,cool:Math.round(num(v.cool)*60)||0,on:v.on,off:v.off,cycle:v.cycle?lines(v.cycle):undefined})}
    else Object.assign(o,{info:v.info,rest:Math.max(0,int(v.rest)),ladder:v.ladder});
    S.fwd=v.fwd;const own=b.type==='interval'?{segs:v.segs}:{sets:clamp(int(v.sets)||1,1,20)};
    if(isNew){const nb={id:uid(),type:b.type,...o,...own};each(sid,x=>x.blocks.push(clone(nb)));return}
    each(sid,(x,w)=>{const y=x.blocks.find(z=>z.id===b.id);if(y)Object.assign(y,clone(o),w===U.wk?own:{})})},isNew?null:()=>delBlock(sid,b.id))}
function delBlock(sid,bid){const b=sAt(U.wk,sid).s.blocks.find(x=>x.id===bid);if(!confirm(`Apagar "${bname(b)}"${S.fwd?' desta e das próximas semanas':''}?`))return false;each(sid,x=>{x.blocks=x.blocks.filter(y=>y.id!==bid)})}
const planSheet=()=>sheet('Plano de treino',[F('name','Nome do plano','text',S.plan.name),F('start','A primeira semana começa em','date',S.plan.start),F('h','A data vai para a segunda-feira daquela semana, e todas as semanas acompanham.','hint'),F('mv','Mover junto o que já marquei (use se a data estava errada)','check',false)],v=>{if(!v.start){toast('Escolha a data','bad');return false}S.plan.name=v.name||'Meu treino';const n=iso(monday(pd(v.start)));if(n===S.plan.start)return;if(v.mv)carry(()=>S.plan.start=n);else S.plan.start=n;goToday()});
const emptyWeek=p=>({phase:p,note:'',days:[[],[],[],[],[],[],[]]});
A.sub=v=>{go({sub:v});return false};
A.wToday=()=>goToday();
A.wk=v=>{U.wk=clamp(U.wk+ +v,0,W().length-1);autoOpen()};A.day=v=>{U.day=+v;autoOpen()};A.edit=()=>{U.edit=!U.edit};
A.open=v=>{if(U.edit)return false;U.open=U.open===v?null:v};
A.set=(v,{s:sid,b:bid,i})=>{const k=iso(dateOf(U.wk,U.day)),e=(S.log[k]??={})[sid]??={sets:{},kg:{}},arr=(e.sets[bid]??=[]);arr[+i]=!arr[+i];for(let j=0;j<arr.length;j++)arr[j]=!!arr[j];
  const s=sAt(U.wk,sid).s,b=s.blocks.find(x=>x.id===bid);if(arr[+i]){buzz(30);if(b.type==='sets'&&b.rest&&prog(U.wk,U.day,s).pct<1)startRest(b.rest)}syncTrain(U.wk,U.day,s);save()};
A.timer=(v,{s,b})=>{openTimer(s,b);return false};
A.addSess=()=>{sessSheet(null,U.day);return false};A.eSess=(v,{s})=>{const r=sAt(U.wk,s);sessSheet(r.s,r.d);return false};
A.dSess=(v,{s})=>{if(delSess(s)===false)return false;save()};
A.addB=(v,{s})=>{blockSheet(s,null,'sets');return false};A.addI=(v,{s})=>{blockSheet(s,null,'interval');return false};
A.eB=(v,{s,b})=>{blockSheet(s,sAt(U.wk,s).s.blocks.find(x=>x.id===b));return false};A.dB=(v,{s,b})=>{if(delBlock(s,b)===false)return false;save()};
A.mv=(v,{s,b})=>{each(s,x=>{const i=x.blocks.findIndex(y=>y.id===b),j=i+ +v;if(i<0||j<0||j>=x.blocks.length)return;[x.blocks[i],x.blocks[j]]=[x.blocks[j],x.blocks[i]]});save()};
A.pEdit=()=>{planSheet();return false};
A.wGo=v=>{U.wk=+v;U.day=0;autoOpen();go({sub:'semana'});return false};
A.wEdit=v=>{const w=W()[+v];sheet('Semana '+(+v+1),[F('phase','Fase','text',w.phase),F('note','O que muda nesta semana','area',w.note)],o=>{w.phase=o.phase;w.note=o.note});return false};
A.wMenu=v=>{const i=+v,ws=W();sheet('Semana '+(i+1),[F('op','O que fazer','sel','dup',{opts:[['dup','Duplicar (cópia logo depois)'],['blank','Colocar uma semana vazia antes'],['up','Trocar com a semana anterior'],['down','Trocar com a semana seguinte'],['del','Apagar semana']]}),F('h','As marcações acompanham cada semana quando ela muda de lugar.','hint')],o=>{
    if(o.op==='del'){if(ws.length<2){toast('O plano precisa de pelo menos uma semana','bad');return false}if(!confirm(`Apagar a semana ${i+1}?${wkPct(i)?' O que você marcou nela e o XP desses treinos também somem.':''}`))return false}
    carry(()=>{if(o.op==='dup')ws.splice(i+1,0,clone(ws[i]));if(o.op==='blank')ws.splice(i,0,emptyWeek('Pausa'));if(o.op==='up'&&i>0)[ws[i-1],ws[i]]=[ws[i],ws[i-1]];if(o.op==='down'&&i<ws.length-1)[ws[i+1],ws[i]]=[ws[i],ws[i+1]];if(o.op==='del')ws.splice(i,1)});
    U.wk=clamp(U.wk,0,ws.length-1);autoOpen()});return false};
A.wAdd=()=>{W().push(clone(W()[W().length-1]));save();toast('Semana '+W().length+' criada')};
A.lEdit=k=>{const L=k?S.ladders[k]:{name:'',steps:[]};sheet(k?'Editar escada':'Nova escada',[F('name','Nome','text',L.name),F('steps','Degraus, do mais fácil ao mais difícil, um por linha','area',L.steps.join('\n'))],v=>{const st=lines(v.steps);if(!v.name||!st.length){toast('Preencha nome e degraus','bad');return false}const key=k||uid();S.ladders[key]={name:v.name,steps:st};S.steps[key]=clamp(S.steps[key]??0,0,st.length-1)},
  k?()=>{if(!confirm('Apagar a escada "'+L.name+'"?'))return false;delete S.ladders[k];delete S.steps[k];W().forEach(w=>w.days.forEach(d=>d.forEach(s=>s.blocks.forEach(b=>{if(b.ladder===k)b.ladder=''}))))}:null);return false};
A.expPlan=()=>{share({type:'treino-hibrido-plano',v:1,plan:S.plan,ladders:S.ladders,steps:S.steps},'plano-treino.json');return false};
A.blank=()=>{S.plan={name:'Meu treino',start:iso(monday(new Date())),weeks:[emptyWeek('Semana 1')]};save();goToday();U.sub='semana';U.edit=true};
C.fwd=(v,d,el)=>{S.fwd=el.checked;save();return false};
C.step=(v,d)=>{S.steps[d.v]=+v;save()};
C.kg=(v,{s,b,i})=>{const e=(S.log[iso(dateOf(U.wk,U.day))]??={})[s]??={sets:{},kg:{}},a=(e.kg[b]??=[]);a[+i]=v.trim();for(let j=0;j<a.length;j++)a[j]??='';save();return false};
C.peso=(v,d)=>{if(v.trim())S.peso[d.v]=v.trim();else delete S.peso[d.v];save()};
C.fc=v=>{S.fc=clamp(parseInt(v)||197,120,230);save()};

// ---- cronômetros
let T=null,R=null,ac=null,wl=null,tick=null;
function beep(f=880,d=.12,n=1){try{ac??=new AudioContext();ac.resume?.();for(let i=0;i<n;i++){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*(d+.08);o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.4,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.02)}}catch(e){}}
const buzz=p=>{try{navigator.vibrate?.(p)}catch(e){}};
async function lock(on){try{if(on&&!wl&&navigator.wakeLock)wl=await navigator.wakeLock.request('screen');if(!on&&wl){await wl.release();wl=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&T&&!T.fin){wl=null;lock(true)}});
function run(){if(!tick)tick=setInterval(()=>{if(T)drawT();if(R)drawR();if(!T&&!R){clearInterval(tick);tick=null}},200)}
function startRest(sec){R={end:Date.now()+sec*1000,last:null};const e=$('#rest');e.hidden=false;e.classList.remove('end');run();drawR()}
function drawR(){const left=(R.end-Date.now())/1000,e=$('#rest');
  if(left<=0){if(!R.done){R.done=1;beep(990,.18,2);buzz([300,120,300]);e.classList.add('end');e.innerHTML='<b>Bora!</b><button data-a="rx">Fechar</button>';const me=R;setTimeout(()=>{if(R===me){R=null;e.hidden=true}},3500)}return}
  const s=Math.ceil(left);if(s!==R.last){R.last=s;if(s<=3)beep(660,.08);e.innerHTML=`<span>Descanso</span><b>${mmss(left)}</b><button data-a="r15">+15</button><button data-a="rx" aria-label="Fechar">✕</button>`}}
A.r15=()=>{R.end+=15000;R.last=null;drawR();return false};A.rx=()=>{R=null;$('#rest').hidden=true;return false};
function openTimer(sid,bid){const s=sAt(U.wk,sid).s,b=s.blocks.find(x=>x.id===bid);A.rx();T={sid,bid,day:U.day,wk:U.wk,b,kind:s.kind,P:phases(b),t0:Date.now(),pa:null,last:-1,idx:-1};
  T.tot=T.P.reduce((a,p)=>a+p[1],0);beep(880,.05);lock(true);$('#timer').showModal();run();drawT()}
const tEl=()=>(T.pa??Date.now())-T.t0;
function tAt(el){let a=0;for(let i=0;i<T.P.length;i++){if(el<(a+T.P[i][1])*1000)return[i,a];a+=T.P[i][1]}return[T.P.length,a]}
function drawT(){const el=tEl(),[i,a]=tAt(el),e=$('#timer');
  if(i>=T.P.length){if(T.fin)return;T.fin=1;beep(1046,.25,3);buzz([400,150,400,150,400]);lock(false);
    const k=iso(dateOf(T.wk,T.day)),en=(S.log[k]??={})[T.sid]??={sets:{},kg:{}};(en.sets[T.bid]??=[])[0]=true;syncTrain(T.wk,T.day,sAt(T.wk,T.sid).s);save();
    e.className='';e.innerHTML=`<div class="mid"><div class="big ok">✓</div><div class="ph">Concluído!</div><p class="nx">${mmss(T.tot)} de treino</p></div><button class="tmain" data-a="tclose">Fechar</button>`;return}
  const p=T.P[i],left=p[1]-(el/1000-a),s=Math.ceil(left);
  if(i!==T.idx){if(T.idx>=0){beep(p[2]?1046:740,.3);buzz(p[2]?[250,100,250]:[500])}T.idx=i;T.html=0}else if(s!==T.last&&s<=3&&s>0&&!T.pa)beep(660,.08);
  T.last=s;const nx=T.P[i+1];e.className=(p[2]?'on1':'')+' k-'+T.kind;
  if(!T.html){T.html=1;e.innerHTML=`<div class="th"><span>${esc(T.b.name)}</span><span id="tl"></span></div><div class="bar"><span id="tb"></span></div><div class="mid"><div class="ph">${esc(p[0])}</div><div class="big" id="tn"></div><p class="nx">${nx?'Depois: '+esc(nx[0])+' · '+dur(nx[1]):'Último trecho'}</p></div><div class="ctl"><button data-a="tprev">⏮ Voltar</button><button class="tmain" data-a="tpause">${T.pa?'▶ Continuar':'❚❚ Pausar'}</button><button data-a="tnext">Pular ⏭</button></div><button class="tend" data-a="tclose">Encerrar</button>`}
  $('#tn').textContent=mmss(left);$('#tl').textContent='falta '+mmss(T.tot-el/1000);$('#tb').style.width=el/10/T.tot+'%'}
function tJump(d){const el=tEl(),[i,a]=tAt(el);let j=clamp(i+d,0,T.P.length);if(d<0&&el/1000-a>3)j=i;let st=0;for(let k=0;k<j;k++)st+=T.P[k][1];T.t0=(T.pa??Date.now())-st*1000;T.last=-1;drawT()}
function closeTimer(){if(!T)return;if(!T.fin&&tEl()>15000&&!confirm('Encerrar o cronômetro?'))return;T=null;lock(false);$('#timer').close();render()}
$('#timer').addEventListener('cancel',e=>{e.preventDefault();closeTimer()});
$('#timer').addEventListener('close',()=>{if(T){T=null;lock(false);render()}});
A.tpause=()=>{if(T.pa){T.t0+=Date.now()-T.pa;T.pa=null}else T.pa=Date.now();T.html=0;drawT();return false};
A.tnext=()=>{tJump(1);return false};A.tprev=()=>{tJump(-1);return false};A.tclose=()=>{closeTimer();return false};
