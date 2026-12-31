/* Offline copy of the app, and taps on notifications. */
const CACHE='isense-v3',FILES=['./','index.html','style.css','data.js','chart.js','app.js','alarm.js','start.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/badge-96.png'];
addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>skipWaiting())));
/* Other apps on the same github.io address have their own caches: clear only ours. */
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('isense-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 const own=u.origin===location.origin,font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!own&&!font)return;
 const put=x=>{if(x.ok||x.type==='opaque'){const c=x.clone();e.waitUntil(caches.open(CACHE).then(k=>k.put(r,c)))}return x};
 /* App files: newest first, saved copy when offline. Fonts: saved copy first. */
 e.respondWith(own?fetch(r).then(put).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==='navigate'?caches.match('index.html'):Response.error()))):caches.match(r).then(x=>x||fetch(r).then(put)))});
addEventListener('notificationclick',e=>{
 e.notification.close();const setup=(e.notification.data||{}).setup||'one';
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async w=>{const c=w.find(x=>x.url.startsWith(registration.scope));
  if(c){await c.focus();c.postMessage({open:'alerts',setup})}else await clients.openWindow('./?alerts#'+setup)}))});
