// O endereço é dividido com outros apps do mesmo dono: só mexe nos próprios caches (treino-*).
const C='treino-v2',F=['./','index.html','app.css','core.js','treino.js','jogo.js','paginas.js','nuvem.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('treino-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  const put=x=>{if(x.ok||x.type==='opaque'){const c=x.clone();e.waitUntil(caches.open(C).then(k=>k.put(r,c)))}return x};
  // app: rede primeiro, para pegar atualizações; cache quando está sem internet
  if(u.origin===location.origin){e.respondWith(fetch(r,{cache:'no-cache'}).then(put).catch(()=>caches.open(C).then(async c=>await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?c.match('index.html'):Response.error()))));return}
  // letras e biblioteca do Firebase: versão fixa, cache primeiro
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'||(u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')))e.respondWith(caches.open(C).then(async c=>await c.match(r)||fetch(r).then(put)))});
